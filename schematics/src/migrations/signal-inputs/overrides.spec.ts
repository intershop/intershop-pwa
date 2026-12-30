import { logging } from '@angular-devkit/core';
import { SchematicTestRunner, UnitTestTree } from '@angular-devkit/schematics/testing';
import { lastValueFrom } from 'rxjs';

import { createApplication, createSchematicRunner } from '../../utils/testHelper';

const COMPONENT = `import { Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';

@Component({ selector: 'ish-foo', templateUrl: './foo.component.html', standalone: false })
export class FooComponent {
  @Input() product: { name: string; skus: string[] };
  /** the name */
  @Input() name: string;
  @Output() readonly selected = new EventEmitter<string>();
  @ViewChild('box') box: ElementRef;
  open = false;

  select() {
    this.selected.emit(this.name);
    this.box.nativeElement.focus();
  }
}
`;

const TEMPLATE = `<div #box (click)="select()" [title]="name">{{ name }} {{ product?.name }}</div>
@if (product; as current) {
  <span>{{ current.name }}</span>
}
@for (name of product.skus; track name) {
  <span>{{ name }}</span>
}
<ng-template let-product><span>{{ product }}</span></ng-template>
@let label = name + '!';
<p [class.open]="open">{{ label }} {{ this.name }}</p>
<ng-container *ngTemplateOutlet="details; context: { name, other: product }" />
<ng-template #details let-name="name">{{ name }}</ng-template>
`;

describe('Overrides', () => {
  const schematicRunner = createSchematicRunner();
  const migrationRunner = new SchematicTestRunner('migrations', require.resolve('../migrations.json'));
  const warn = jest.spyOn(logging.Logger.prototype, 'warn');
  const warnings = () => warn.mock.calls.map(([message]) => message);
  let appTree: UnitTestTree;

  beforeEach(async () => {
    appTree = await lastValueFrom(createApplication(schematicRunner));
    appTree.create('/src/app/foo/foo.component.ts', COMPONENT);
    appTree.create('/src/app/foo/foo.component.html', TEMPLATE);
    warn.mockClear();
  });

  async function createOverride(options: { html?: boolean; ts?: boolean }) {
    appTree = await schematicRunner.runSchematic(
      'override',
      { project: 'bar', from: 'foo/foo.component.ts', theme: 'b2c', ...options },
      appTree
    );
  }

  // formatting is normalized by Prettier after the migration
  const classPart = (content: string) => content.substring(content.indexOf('@Component')).replace(/\s+/g, ' ');

  it('should migrate template and TypeScript overrides like the standard component', async () => {
    await createOverride({ html: true, ts: true });

    const tree = await migrationRunner.runSchematic('signal-inputs', {}, appTree);

    expect(tree.readContent('/src/app/foo/foo.component.html')).toMatchInlineSnapshot(`
      "<div #box (click)="select()" [title]="name()">{{ name() }} {{ product()?.name }}</div>
      @if (product(); as current) {
        <span>{{ current.name }}</span>
      }
      @for (name of product().skus; track name) {
        <span>{{ name }}</span>
      }
      <ng-template let-product><span>{{ product }}</span></ng-template>
      @let label = name() + '!';
      <p [class.open]="open">{{ label }} {{ this.name() }}</p>
      <ng-container *ngTemplateOutlet="details; context: { name: name(), other: product() }" />
      <ng-template #details let-name="name">{{ name }}</ng-template>
      "
    `);
    expect(tree.readContent('/src/app/foo/foo.component.b2c.html')).toEqual(
      `OVERRIDE\n${tree.readContent('/src/app/foo/foo.component.html')}`
    );
    expect(classPart(tree.readContent('/src/app/foo/foo.component.b2c.ts'))).toEqual(
      classPart(tree.readContent('/src/app/foo/foo.component.ts'))
    );
    expect(tree.readContent('/src/app/foo/foo.component.b2c.ts')).toMatch(
      /^import \{[^}]*\binput\b[^}]*\boutput\b[^}]*\bviewChild\b[^}]*\} from '@angular\/core';/
    );
    expect(warnings()).toBeEmpty();
  });

  it('should not change already migrated overrides again', async () => {
    await createOverride({ html: true, ts: true });
    const migrated = await migrationRunner.runSchematic('signal-inputs', {}, appTree);
    const template = migrated.readContent('/src/app/foo/foo.component.b2c.html');
    const component = migrated.readContent('/src/app/foo/foo.component.b2c.ts');

    const tree = await migrationRunner.runSchematic('signal-inputs', {}, migrated);

    expect(tree.readContent('/src/app/foo/foo.component.b2c.html')).toEqual(template);
    expect(tree.readContent('/src/app/foo/foo.component.b2c.ts')).toEqual(component);
  });

  it('should migrate a TypeScript override with its own themed template', async () => {
    await createOverride({ html: true, ts: true });
    appTree.overwrite(
      '/src/app/foo/foo.component.b2c.ts',
      appTree
        .readContent('/src/app/foo/foo.component.b2c.ts')
        .replace('./foo.component.html', './foo.component.b2c.html')
    );

    const tree = await migrationRunner.runSchematic('signal-inputs', {}, appTree);

    expect(tree.readContent('/src/app/foo/foo.component.b2c.html')).toEqual(
      `OVERRIDE\n${tree.readContent('/src/app/foo/foo.component.html')}`
    );
    expect(tree.readContent('/src/app/foo/foo.component.b2c.ts')).toContain("templateUrl: './foo.component.b2c.html'");
    expect(tree.readContent('/src/app/foo/foo.component.b2c.ts')).toContain('this.selected.emit(this.name());');
  });

  it('should report writes to signal members in overrides', async () => {
    await createOverride({ html: true, ts: true });
    appTree.overwrite(
      '/src/app/foo/foo.component.b2c.html',
      `<button (click)="name = 'clicked'">{{ name }}</button>\n`
    );
    appTree.overwrite(
      '/src/app/foo/foo.component.b2c.ts',
      appTree.readContent('/src/app/foo/foo.component.b2c.ts').replace('select() {', "select() {\n    this.name = 'x';")
    );

    const tree = await migrationRunner.runSchematic('signal-inputs', {}, appTree);

    expect(tree.readContent('/src/app/foo/foo.component.b2c.html')).toEqual(
      `<button (click)="name = 'clicked'">{{ name() }}</button>\n`
    );
    expect(tree.readContent('/src/app/foo/foo.component.b2c.ts')).toContain("this.name = 'x';");
    expect(warnings()).toEqual([
      expect.stringMatching(/foo\.component\.b2c\.ts:\d+: 'name' is written, it is a signal now/),
      "src/app/foo/foo.component.b2c.html: 'name' is written in the template, it is a signal now",
    ]);
  });

  it('should migrate inline templates of TypeScript overrides', async () => {
    appTree.create(
      '/src/app/foo/inline.component.ts',
      `import { Component, Input } from '@angular/core';

@Component({ selector: 'ish-inline', template: '<span [title]="name">{{ name }}</span>', standalone: false })
export class InlineComponent {
  @Input() name: string;
}
`
    );
    appTree = await schematicRunner.runSchematic(
      'override',
      { project: 'bar', from: 'foo/inline.component.ts', theme: 'b2c', ts: true },
      appTree
    );

    const tree = await migrationRunner.runSchematic('signal-inputs', {}, appTree);

    expect(classPart(tree.readContent('/src/app/foo/inline.component.b2c.ts'))).toEqual(
      classPart(tree.readContent('/src/app/foo/inline.component.ts'))
    );
    expect(tree.readContent('/src/app/foo/inline.component.b2c.ts')).toContain(
      `template: '<span [title]="name()">{{ name() }}</span>'`
    );
  });

  it('should migrate TypeScript overrides of directives', async () => {
    appTree.create(
      '/src/app/foo/foo.directive.ts',
      `import { Directive, Input } from '@angular/core';

@Directive({ selector: '[ishFoo]', standalone: false })
export class FooDirective {
  @Input('ishFoo') value: string;

  log() {
    console.log(this.value);
  }
}
`
    );
    appTree = await schematicRunner.runSchematic(
      'override',
      { project: 'bar', from: 'foo/foo.directive.ts', theme: 'b2c', ts: true },
      appTree
    );

    const tree = await migrationRunner.runSchematic('signal-inputs', {}, appTree);

    expect(tree.readContent('/src/app/foo/foo.directive.b2c.ts')).toMatch(
      /readonly value = input<string>\(undefined, \{ alias: ["']ishFoo["'] \}\);/
    );
    expect(tree.readContent('/src/app/foo/foo.directive.b2c.ts')).toContain('console.log(this.value());');
  });

  it('should read inputs once before narrowing like the standard component', async () => {
    appTree.create(
      '/src/app/foo/hoist.component.ts',
      `import { Component, Input } from '@angular/core';

@Component({ selector: 'ish-hoist', template: '', standalone: false })
export class HoistComponent {
  @Input() target: HTMLElement | 'parent';
  @Input() label: string;

  scroll() {
    if (this.target instanceof HTMLElement) {
      this.target.scrollTop = 0;
    }
  }

  compare(label: string) {
    return this.label === label || this.label.startsWith(label);
  }

  single() {
    setTimeout(() => {
      console.log(this.label?.length, this.label);
    });
    return this.target;
  }
}
`
    );
    appTree = await schematicRunner.runSchematic(
      'override',
      { project: 'bar', from: 'foo/hoist.component.ts', theme: 'b2c', ts: true },
      appTree
    );

    const tree = await migrationRunner.runSchematic('signal-inputs', {}, appTree);

    expect(classPart(tree.readContent('/src/app/foo/hoist.component.b2c.ts'))).toEqual(
      classPart(tree.readContent('/src/app/foo/hoist.component.ts'))
    );
  });

  it('should not touch overrides outside of the given path', async () => {
    await createOverride({ html: true });

    const tree = await migrationRunner.runSchematic('signal-inputs', { path: 'src/app/other' }, appTree);

    expect(tree.readContent('/src/app/foo/foo.component.b2c.html')).toEqual(`OVERRIDE\n${TEMPLATE}`);
  });
});
