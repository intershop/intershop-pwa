import { SchematicTestRunner, UnitTestTree } from '@angular-devkit/schematics/testing';
import { lastValueFrom } from 'rxjs';

import { createApplication, createSchematicRunner } from '../../utils/testHelper';

describe('Factory', () => {
  const migrationRunner = new SchematicTestRunner('migrations', require.resolve('../migrations.json'));
  let appTree: UnitTestTree;

  beforeEach(async () => {
    appTree = await lastValueFrom(createApplication(createSchematicRunner()));
  });

  it('should migrate inputs, outputs and queries and their template references', async () => {
    appTree.create(
      '/src/app/foo/foo.component.ts',
      `import { Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';

@Component({ selector: 'ish-foo', templateUrl: './foo.component.html', standalone: false })
export class FooComponent {
  @Input() name: string;
  @Output() readonly selected = new EventEmitter<string>();
  @ViewChild('box') box: ElementRef;

  select() {
    this.selected.emit(this.name);
    this.box.nativeElement.focus();
  }
}
`
    );
    appTree.create('/src/app/foo/foo.component.html', `<div #box (click)="select()">{{ name }}</div>\n`);

    const tree = await migrationRunner.runSchematic('signal-inputs', {}, appTree);

    expect(tree.readContent('/src/app/foo/foo.component.ts')).toMatchInlineSnapshot(`
      "import { Component, ElementRef, input, output, viewChild } from '@angular/core';

      @Component({ selector: 'ish-foo', templateUrl: './foo.component.html', standalone: false })
      export class FooComponent {
        readonly name = input<string>();
        readonly selected = output<string>();
        readonly box = viewChild<ElementRef>('box');

        select() {
          this.selected.emit(this.name());
          this.box().nativeElement.focus();
        }
      }
      "
    `);
    expect(tree.readContent('/src/app/foo/foo.component.html')).toMatchInlineSnapshot(`
      "<div #box (click)="select()">{{ name() }}</div>
      "
    `);
  });

  describe('with a component and its spec', () => {
    beforeEach(() => {
      appTree.create(
        '/src/app/bar/bar.component.ts',
        `import { Component, Input } from '@angular/core';

@Component({ selector: 'ish-bar', templateUrl: './bar.component.html', standalone: false })
export class BarComponent {
  @Input() title: string;
  @Input() subtitle: string;
}
`
      );
      appTree.create('/src/app/bar/bar.component.html', `<h1>{{ title }}</h1><h2>{{ subtitle }}</h2>\n`);
      appTree.create(
        '/src/app/bar/bar.component.spec.ts',
        `import { BarComponent } from './bar.component';

describe('BarComponent', () => {
  let component: BarComponent;

  it('should have a title', () => {
    component.subtitle = 'written';
    expect(component.title).toBeUndefined();
  });
});
`
      );
    });

    it('should analyze specs: rewrite reads and skip inputs written by specs', async () => {
      const tree = await migrationRunner.runSchematic('signal-inputs', {}, appTree);

      expect(tree.readContent('/src/app/bar/bar.component.ts')).toMatchInlineSnapshot(`
        "import { Component, Input, input } from '@angular/core';

        @Component({ selector: 'ish-bar', templateUrl: './bar.component.html', standalone: false })
        export class BarComponent {
          readonly title = input<string>();
          // TODO: Skipped for migration because:
          //  Your application code writes to the input. This prevents migration.
          @Input() subtitle: string;
        }
        "
      `);
      expect(tree.readContent('/src/app/bar/bar.component.spec.ts')).toContain(
        'expect(component.title()).toBeUndefined()'
      );
    });

    it('should not migrate components outside of the given path', async () => {
      const tree = await migrationRunner.runSchematic('signal-inputs', { path: 'src/app/other' }, appTree);

      expect(tree.readContent('/src/app/bar/bar.component.ts')).toContain('@Input() title: string;');
    });

    it('should restore angular.json and remove the temporary tsconfig', async () => {
      const angularJson = appTree.readContent('/angular.json');

      const tree = await migrationRunner.runSchematic('signal-inputs', {}, appTree);

      expect(tree.readContent('/angular.json')).toEqual(angularJson);
      expect(tree.exists('/tsconfig.signal-inputs-migration.json')).toBeFalse();
    });

    it('should analyze specs and restore angular.json if a test target exists', async () => {
      const angularJson = JSON.parse(appTree.readContent('/angular.json'));
      angularJson.projects.bar.architect.test = { builder: 'some-builder', options: { tsConfig: 'tsconfig.app.json' } };
      appTree.overwrite('/angular.json', JSON.stringify(angularJson, undefined, 2));
      const original = appTree.readContent('/angular.json');

      const tree = await migrationRunner.runSchematic('signal-inputs', {}, appTree);

      expect(tree.readContent('/src/app/bar/bar.component.spec.ts')).toContain('component.title()');
      expect(tree.readContent('/angular.json')).toEqual(original);
    });

    it('should not touch the shared template twice if a TypeScript theme override exists', async () => {
      appTree.create('/src/app/bar/bar.component.b2c.ts', appTree.readContent('/src/app/bar/bar.component.ts'));

      const tree = await migrationRunner.runSchematic('signal-inputs', {}, appTree);

      expect(tree.readContent('/src/app/bar/bar.component.html')).toMatchInlineSnapshot(`
        "<h1>{{ title() }}</h1><h2>{{ subtitle }}</h2>
        "
      `);
      expect(tree.readContent('/src/app/bar/bar.component.b2c.ts')).toContain('readonly title = input<string>();');
      expect(tree.readContent('/src/app/bar/bar.component.b2c.ts')).toContain('@Input() subtitle: string;');
    });
  });

  it('should insert one TODO for declarations that cannot be migrated', async () => {
    appTree.create(
      '/src/app/baz/baz.component.ts',
      `import { Component, ElementRef, ViewChild } from '@angular/core';

@Component({ selector: 'ish-baz', template: '<div #box></div>', standalone: false })
export class BazComponent {
  @ViewChild('box') set box(box: ElementRef) {
    box.nativeElement.focus();
  }
}
`
    );

    const tree = await migrationRunner.runSchematic('signal-inputs', {}, appTree);

    expect(tree.readContent('/src/app/baz/baz.component.ts').match(/TODO: Skipped for migration/g)).toHaveLength(1);
  });

  it('should migrate inputs narrowed in templates only in best effort mode', async () => {
    appTree.create(
      '/src/app/qux/qux.component.ts',
      `import { Component, Input } from '@angular/core';

@Component({ selector: 'ish-qux', template: '@if (name) { {{ name.length }} }', standalone: false })
export class QuxComponent {
  @Input() name: string;
}
`
    );

    const bestEffortTree = await migrationRunner.runSchematic(
      'signal-inputs',
      { bestEffortMode: true },
      new UnitTestTree(appTree.branch())
    );
    const normalTree = await migrationRunner.runSchematic('signal-inputs', {}, appTree);

    expect(normalTree.readContent('/src/app/qux/qux.component.ts')).toContain('@Input() name: string;');
    expect(bestEffortTree.readContent('/src/app/qux/qux.component.ts')).toContain('readonly name = input<string>();');
    expect(bestEffortTree.readContent('/src/app/qux/qux.component.ts')).toContain(
      `template: '@if (name()) { {{ name().length }} }'`
    );
  });
});
