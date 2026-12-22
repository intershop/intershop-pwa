import { normalize, virtualFs } from '@angular-devkit/core';
import { NodeJsSyncHost } from '@angular-devkit/core/node';
import { HostTree, Rule, SchematicContext, Tree, chain } from '@angular-devkit/schematics';
import { getWorkspace } from '@schematics/angular/utility/workspace';
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

import { loadAngularCoreSchematic } from '../../utils/angular-core-schematics';
import { applyLintFix } from '../../utils/lint-fix';
import { logMigrationStart } from '../../utils/log-migration';

// Matches theme override templates like `foo.component.brand.html`
const OVERRIDE_TEMPLATE_REGEX = /\.component\.[^.]+\.html$/;

const STRUCTURAL_DIRECTIVE_REGEX = /\*ng(If|For|Switch)|\[ngSwitch\]/;

/**
 * Migrates the given templates with Angular's control flow migration.
 *
 * Angular's migration only finds templates referenced by a component and reads the TypeScript configuration from
 * disk. Therefore, each template is migrated in a temporary workspace with a component that references it.
 */
async function migrateTemplates(
  templates: Map<string, string>,
  context: SchematicContext
): Promise<Map<string, string>> {
  const tempWorkspace = realpathSync(mkdtempSync(join(tmpdir(), 'ish-control-flow-')));
  const cwd = process.cwd();
  const paths = [...templates.keys()];
  const templateFile = (index: number) => `override${index}.component.html`;

  try {
    writeFileSync(
      join(tempWorkspace, 'angular.json'),
      JSON.stringify({
        version: 1,
        projects: {
          overrides: { root: '', architect: { build: { builder: '', options: { tsConfig: 'tsconfig.json' } } } },
        },
      })
    );
    writeFileSync(
      join(tempWorkspace, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: { noLib: true, noResolve: true },
        files: paths.map((_, index) => `override${index}.component.ts`),
      })
    );
    paths.forEach((path, index) => {
      writeFileSync(
        join(tempWorkspace, `override${index}.component.ts`),
        `@Component({ templateUrl: './${templateFile(index)}' })\nexport class Override${index} {}\n`
      );
      writeFileSync(join(tempWorkspace, templateFile(index)), templates.get(path));
    });

    const tree = new HostTree(new virtualFs.ScopedHost(new NodeJsSyncHost(), normalize(tempWorkspace)));
    const logger = {
      warn: (message: string) =>
        context.logger.warn(message.replace(/override(\d+)\.component\.html/g, (_, index) => paths[Number(index)])),
    };

    process.chdir(tempWorkspace);
    await loadAngularCoreSchematic<{ format: boolean }>('schematics', 'control-flow-migration')({ format: true })(
      tree,
      { logger } as unknown as SchematicContext
    );

    return new Map(paths.map((path, index) => [path, tree.readText(templateFile(index))]));
  } finally {
    process.chdir(cwd);
    rmSync(tempWorkspace, { recursive: true, force: true });
  }
}

/**
 * Runs Angular's control flow migration on theme override templates (e.g. `foo.component.brand.html`).
 *
 * Theme override templates are swapped in at build time via `fileReplacements`, so no component references them and
 * Angular's `control-flow` migration skips them. This migration closes that gap.
 */
export function migrateControlFlowOverrideTemplates(): Rule {
  return chain([
    logMigrationStart('control-flow-override-templates'),
    async (host: Tree, context: SchematicContext) => {
      const workspace = await getWorkspace(host);
      const sourceRoots = new Set(
        [...workspace.projects.values()].map(project => project.sourceRoot ?? project.root).filter(Boolean)
      );

      const templates = new Map<string, string>();
      for (const sourceRoot of sourceRoots) {
        host.getDir(`/${sourceRoot}`).visit(filePath => {
          const content = OVERRIDE_TEMPLATE_REGEX.test(filePath) && host.read(filePath)?.toString();
          if (content && STRUCTURAL_DIRECTIVE_REGEX.test(content)) {
            templates.set(filePath, content);
          }
        });
      }

      if (templates.size) {
        const migrated = await migrateTemplates(templates, context);
        migrated.forEach((content, path) => {
          if (content !== templates.get(path)) {
            host.overwrite(path, content);
          }
        });
      }
    },
    applyLintFix(),
  ]);
}
