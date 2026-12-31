import { logging } from '@angular-devkit/core';
import { SchematicTestRunner, UnitTestTree } from '@angular-devkit/schematics/testing';
import { lastValueFrom } from 'rxjs';

import { createApplication, createSchematicRunner } from '../../utils/testHelper';

const COMPONENT = `import { Component, Input } from '@angular/core';

import { BaseComponent } from './base.component';

@Component({ selector: 'ish-foo', template: '', standalone: false })
export class FooComponent extends BaseComponent {
  @Input() name: string;
  @Input('aliasName') aliased: string;
  @Input({ alias: 'objectAlias', required: true }) requiredAliased: number;
  @Input() set setter(value: boolean) {}
  @Input({ required: true }) neverSet: string;
  notAnInput: string;
}
`;

const BASE_COMPONENT = `import { Directive, Input } from '@angular/core';

@Directive()
export class BaseComponent {
  @Input() inherited: string;
}
`;

describe('Spec Inputs', () => {
  const migrationRunner = new SchematicTestRunner('migrations', require.resolve('../migrations.json'));
  const warn = jest.spyOn(logging.Logger.prototype, 'warn');
  const warnings = () => warn.mock.calls.map(([message]) => message);
  let appTree: UnitTestTree;

  beforeEach(async () => {
    appTree = await lastValueFrom(createApplication(createSchematicRunner()));
    appTree.create('/src/app/foo/foo.component.ts', COMPONENT);
    appTree.create('/src/app/foo/base.component.ts', BASE_COMPONENT);
    warn.mockClear();
  });

  async function migrateSpec(spec: string): Promise<string> {
    appTree.create('/src/app/foo/foo.component.spec.ts', spec);
    const tree = await migrationRunner.runSchematic('signal-inputs', { specsOnly: true }, appTree);
    return tree.readContent('/src/app/foo/foo.component.spec.ts');
  }

  it('should set inputs of the tested component via setInput() with their public names', async () => {
    const spec = await migrateSpec(`import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FooComponent } from './foo.component';

describe('FooComponent', () => {
  let component: FooComponent;
  let fixture: ComponentFixture<FooComponent>;

  beforeEach(() => {
    fixture = TestBed.createComponent(FooComponent);
    component = fixture.componentInstance;
    component.requiredAliased = 1;
  });

  it('should render', () => {
    component.name = 'name';
    component.aliased = 'alias';
    component.setter = true;
    component.inherited = 'base';
    component.notAnInput = 'field';
    fixture.componentInstance.name = 'other';
    expect(component.name).toEqual('other');
  });
});
`);

    expect(spec).toMatchInlineSnapshot(`
      "import { ComponentFixture, TestBed } from '@angular/core/testing';

      import { FooComponent } from './foo.component';

      describe('FooComponent', () => {
        let component: FooComponent;
        let fixture: ComponentFixture<FooComponent>;

        beforeEach(() => {
          fixture = TestBed.createComponent(FooComponent);
          component = fixture.componentInstance;
          fixture.componentRef.setInput('objectAlias', 1);
        });

        it('should render', () => {
          fixture.componentRef.setInput('name', 'name');
          fixture.componentRef.setInput('aliasName', 'alias');
          fixture.componentRef.setInput('setter', true);
          fixture.componentRef.setInput('inherited', 'base');
          component.notAnInput = 'field';
          fixture.componentRef.setInput('name', 'other');
          expect(component.name).toEqual('other');
        });
      });
      "
    `);
  });

  it('should rewrite assignments in arrow function bodies and keep assignments used as values', async () => {
    const spec = await migrateSpec(`import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FooComponent } from './foo.component';

describe('FooComponent', () => {
  let fixture: ComponentFixture<FooComponent>;

  beforeEach(() => {
    fixture = TestBed.createComponent(FooComponent);
    const component = fixture.componentInstance;
    [1, 2].forEach(value => (component.requiredAliased = value));
    const name = (component.name = 'name');
  });
});
`);

    expect(spec).toContain("forEach(value => (fixture.componentRef.setInput('objectAlias', value)))");
    expect(spec).toContain("const name = (component.name = 'name');");
    expect(warnings()).toContainEqual(
      expect.stringMatching(/foo\.component\.spec\.ts:\d+: input 'name' is written inside an expression/)
    );
  });

  it('should report self-assignments used for type narrowing', async () => {
    const spec = await migrateSpec(`import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FooComponent } from './foo.component';

describe('FooComponent', () => {
  let component: FooComponent;
  let fixture: ComponentFixture<FooComponent>;

  it('should narrow', () => {
    component = fixture.componentInstance;
    component.name = component.name as 'narrowed';
  });
});
`);

    expect(spec).toContain("component.name = component.name as 'narrowed';");
    expect(warnings()).toContainEqual(expect.stringContaining("input 'name' is assigned to itself"));
  });

  it('should report inputs written outside the scope of the fixture', async () => {
    const spec = await migrateSpec(`import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FooComponent } from './foo.component';

let component: FooComponent;

function setName() {
  component.name = 'name';
}

describe('FooComponent', () => {
  let fixture: ComponentFixture<FooComponent>;

  beforeEach(() => {
    fixture = TestBed.createComponent(FooComponent);
    component = fixture.componentInstance;
    setName();
  });
});
`);

    expect(spec).toContain("component.name = 'name';");
    expect(warnings()).toContainEqual(
      expect.stringContaining("input 'name' is written outside the scope of 'fixture'")
    );
  });

  it('should report required inputs that are never set', async () => {
    await migrateSpec(`import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FooComponent } from './foo.component';

describe('FooComponent', () => {
  let fixture: ComponentFixture<FooComponent>;

  beforeEach(() => {
    fixture = TestBed.createComponent(FooComponent);
    fixture.componentInstance.requiredAliased = 1;
  });
});
`);

    expect(warnings()).toEqual([
      expect.stringMatching(/foo\.component\.spec\.ts:1: required input 'neverSet' is never set/),
    ]);
  });

  it('should remove ngOnChanges() calls that change detection makes redundant', async () => {
    const spec = await migrateSpec(`import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FooComponent } from './foo.component';

describe('FooComponent', () => {
  let component: FooComponent;
  let fixture: ComponentFixture<FooComponent>;

  beforeEach(() => {
    fixture = TestBed.createComponent(FooComponent);
    component = fixture.componentInstance;
  });

  it('should be redundant before change detection', () => {
    component.name = 'name';
    component.ngOnChanges();
    fixture.detectChanges();
  });

  it('should be kept if something is checked before change detection', () => {
    component.name = 'name';
    component.ngOnChanges();
    expect(component.name).toEqual('name');
    fixture.detectChanges();
  });

  it('should be kept if no input was set since the last change detection', () => {
    component.name = 'name';
    fixture.detectChanges();
    component.ngOnChanges();
    fixture.detectChanges();
  });
});
`);

    expect(spec).toMatchInlineSnapshot(`
      "import { ComponentFixture, TestBed } from '@angular/core/testing';

      import { FooComponent } from './foo.component';

      describe('FooComponent', () => {
        let component: FooComponent;
        let fixture: ComponentFixture<FooComponent>;

        beforeEach(() => {
          fixture = TestBed.createComponent(FooComponent);
          component = fixture.componentInstance;
        });

        it('should be redundant before change detection', () => {
          fixture.componentRef.setInput('name', 'name');
          fixture.detectChanges();
        });

        it('should be kept if something is checked before change detection', () => {
          fixture.componentRef.setInput('name', 'name');
          component.ngOnChanges();
          expect(component.name).toEqual('name');
          fixture.detectChanges();
        });

        it('should be kept if no input was set since the last change detection', () => {
          fixture.componentRef.setInput('name', 'name');
          fixture.detectChanges();
          component.ngOnChanges();
          fixture.detectChanges();
        });
      });
      "
    `);
  });

  it('should not touch specs of other directories', async () => {
    appTree.create(
      '/src/app/foo/foo.component.spec.ts',
      `import { ComponentFixture } from '@angular/core/testing';
import { FooComponent } from './foo.component';
let fixture: ComponentFixture<FooComponent>;
fixture.componentInstance.name = 'name';
`
    );

    const tree = await migrationRunner.runSchematic(
      'signal-inputs',
      { specsOnly: true, path: 'src/app/other' },
      appTree
    );

    expect(tree.readContent('/src/app/foo/foo.component.spec.ts')).toContain(
      "fixture.componentInstance.name = 'name';"
    );
  });
});
