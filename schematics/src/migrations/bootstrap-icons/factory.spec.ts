import { SchematicTestRunner, UnitTestTree } from '@angular-devkit/schematics/testing';
import { lastValueFrom } from 'rxjs';

import { createApplication, createSchematicRunner } from '../../utils/testHelper';

describe('Factory', () => {
  const migrationRunner = new SchematicTestRunner('migrations', require.resolve('../migrations.json'));
  const warnings: string[] = [];
  migrationRunner.logger.forEach(entry => {
    if (entry.level === 'warn') {
      warnings.push(entry.message);
    }
  });
  let appTree: UnitTestTree;

  beforeEach(async () => {
    appTree = await lastValueFrom(createApplication(createSchematicRunner()));
    warnings.length = 0;
  });

  async function migrate(files: Record<string, string>): Promise<UnitTestTree> {
    Object.entries(files).forEach(([path, content]) => appTree.create(path, content));
    return migrationRunner.runSchematic('bootstrap-icons', {}, appTree);
  }

  it('should replace static fa-icon elements and keep their classes and other attributes', async () => {
    const tree = await migrate({
      '/src/app/foo.component.html': `<fa-icon [icon]="['fas', 'print']" />
<fa-icon class="header-icon" [icon]="['fas', 'balance-scale']" [fixedWidth]="true" title="Compare"></fa-icon>
<fa-icon *ngIf="loading" [icon]="['fas', 'spinner']" [spin]="true" />
<fa-icon [icon]="['far', 'heart']" [spin]="busy" />`,
    });

    expect(tree.readContent('/src/app/foo.component.html')).toMatchInlineSnapshot(`
      "<i class="bi bi-printer-fill"></i>
      <i class="bi bi-arrow-left-right header-icon" title="Compare"></i>
      <i class="bi bi-arrow-clockwise spin-icon" *ngIf="loading"></i>
      <i class="bi bi-heart" [class.spin-icon]="busy"></i>"
    `);
    expect(warnings).toBeEmpty();
  });

  it('should keep and report dynamic icon bindings and unknown icons', async () => {
    const template = `<fa-icon [icon]="item.faIcon" />
<fa-icon [icon]="['fas', 'unknown-icon']" />`;
    const tree = await migrate({ '/src/app/foo.component.html': template });

    expect(tree.readContent('/src/app/foo.component.html')).toEqual(template);
    expect(warnings).toEqual([
      `/src/app/foo.component.html: could not migrate <fa-icon [icon]="item.faIcon" />`,
      `/src/app/foo.component.html: could not migrate <fa-icon [icon]="['fas', 'unknown-icon']" />`,
      '/src/app/foo.component.html: still references Font Awesome, migrate the remaining usages manually',
    ]);
  });

  it('should migrate icon definitions of account navigation items and modal dialog options', async () => {
    const tree = await migrate({
      '/src/app/account-navigation.items.ts': `export const navigationItems = [
  { routerLink: '/account/orders', faIcon: 'cart-shopping' },
];
`,
      '/src/app/foo.component.html': `<ish-modal-dialog [options]="{ titleText: 'Title', icon: ['fas', 'triangle-exclamation'] }" />`,
    });

    expect(tree.readContent('/src/app/account-navigation.items.ts')).toContain(
      `{ routerLink: '/account/orders', icon: 'bi-cart-fill' }`
    );
    expect(tree.readContent('/src/app/foo.component.html')).toContain(`icon: 'exclamation-triangle-fill'`);
  });

  it('should remove Font Awesome modules, components and types from custom code', async () => {
    const tree = await migrate({
      '/src/app/foo.module.ts': `import { NgModule } from '@angular/core';
import { IconModule } from 'ish-core/icon.module';
import { SharedModule } from 'ish-shared/shared.module';

@NgModule({ imports: [IconModule, SharedModule], exports: [IconModule] })
export class FooModule {}
`,
      '/src/app/foo.component.spec.ts': `import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { MockComponent } from 'ng-mocks';

TestBed.configureTestingModule({ declarations: [FooComponent, MockComponent(FaIconComponent)] });
`,
      '/src/app/foo.model.ts': `import { IconProp } from '@fortawesome/fontawesome-svg-core';

export interface Foo {
  icon?: IconProp;
}
`,
    });

    expect(tree.readContent('/src/app/foo.module.ts')).toMatchInlineSnapshot(`
      "import { NgModule } from '@angular/core';
      import { SharedModule } from 'ish-shared/shared.module';

      @NgModule({ imports: [SharedModule], exports: [] })
      export class FooModule {}
      "
    `);
    expect(tree.readContent('/src/app/foo.component.spec.ts')).toMatchInlineSnapshot(`
      "import { MockComponent } from 'ng-mocks';

      TestBed.configureTestingModule({ declarations: [FooComponent] });
      "
    `);
    expect(tree.readContent('/src/app/foo.model.ts')).toMatchInlineSnapshot(`
      "export interface Foo {
        icon?: string;
      }
      "
    `);
    expect(warnings).toBeEmpty();
  });
});
