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

  it('should migrate structural directives in theme override templates', async () => {
    appTree.create(
      '/src/app/foo/foo.component.brand.html',
      `<div *ngIf="visible; else hidden">
  <span *ngFor="let item of items; trackBy: trackByFn">{{ item }}</span>
</div>
<ng-template #hidden><p>hidden</p></ng-template>
`
    );

    const tree = await migrationRunner.runSchematic('control-flow-override-templates', {}, appTree);

    expect(tree.readText('/src/app/foo/foo.component.brand.html')).toMatchInlineSnapshot(`
      "@if (visible) {
        <div>
          @for (item of items; track trackByFn($index, item)) {
            <span>{{ item }}</span>
          }
        </div>
      } @else {
        <p>hidden</p>
      }
      "
    `);
    expect(warnings).toBeEmpty();
  });

  it('should not touch templates referenced by components or override templates without structural directives', async () => {
    const base = `<div *ngIf="visible">base</div>\n`;
    const override = `<div>{{ value }}</div>\n`;
    appTree.create('/src/app/foo/foo.component.html', base);
    appTree.create('/src/app/foo/foo.component.brand.html', override);

    const tree = await migrationRunner.runSchematic('control-flow-override-templates', {}, appTree);

    expect(tree.readText('/src/app/foo/foo.component.html')).toEqual(base);
    expect(tree.readText('/src/app/foo/foo.component.brand.html')).toEqual(override);
  });
});
