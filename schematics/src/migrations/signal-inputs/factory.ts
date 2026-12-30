import { Rule, Tree, chain, externalSchematic, noop } from '@angular-devkit/schematics';
import { getWorkspace } from '@schematics/angular/utility/workspace';
import { dirname, join } from 'path';
import { SignalInputsMigration as Options } from 'schemas/migrations/signal-inputs/schema';

import { applyLintFix } from '../../utils/lint-fix';
import { logMigrationStart } from '../../utils/log-migration';

import { migrateSpecInputWrites } from './spec-inputs';

const TEMPORARY_TSCONFIG = 'tsconfig.signal-inputs-migration.json';

// theme overrides like `foo.component.b2c.ts`, the theme segment must not contain a dot
const OVERRIDE_FILE_REGEX = /\.(component|directive|pipe)\.[^.]+\.ts$/;

/**
 * Finds TypeScript theme overrides, i.e. files next to an existing standard file named `<name>.<theme>.ts`.
 */
async function findTsOverrides(host: Tree): Promise<string[]> {
  const workspace = await getWorkspace(host);
  const sourceRoots = new Set(
    [...workspace.projects.values()].map(project => project.sourceRoot ?? project.root).filter(Boolean)
  );
  const overrides: string[] = [];
  for (const sourceRoot of sourceRoots) {
    host.getDir(`/${sourceRoot}`).visit(filePath => {
      if (
        !filePath.includes('/node_modules/') &&
        !filePath.endsWith('.spec.ts') &&
        OVERRIDE_FILE_REGEX.test(filePath) &&
        host.exists(filePath.replace(/\.[^.]+\.ts$/, '.ts'))
      ) {
        overrides.push(filePath.substring(1));
      }
    });
  }
  return overrides;
}

/**
 * Angular's migrations analyze the `tsConfig`s of all `build` and `test` targets. During the migration, the workspace
 * configuration contains a single temporary `test` target instead, whose tsconfig covers all sources and specs:
 * - specs are analyzed, so their references are migrated and inputs written by specs are not migrated
 * - TypeScript theme overrides are excluded, they share the template of the standard component, which would
 *   otherwise be migrated twice (`x()()`)
 * - every source file is analyzed only once
 */
function addTemporaryAnalysisTarget(originalAngularJson: string): Rule {
  return async host => {
    const overrides = await findTsOverrides(host);
    const base = host.exists('/tsconfig.all.json')
      ? { extends: './tsconfig.all.json' }
      : { extends: './tsconfig.json', include: ['src/**/*.ts', 'projects/**/*.ts'] };
    host.create(`/${TEMPORARY_TSCONFIG}`, JSON.stringify({ ...base, exclude: overrides }, undefined, 2));

    const angularJson = JSON.parse(originalAngularJson);
    const projects = Object.values<{ architect?: Record<string, unknown> }>(angularJson.projects);
    projects.forEach(project => {
      delete project.architect?.build;
      delete project.architect?.test;
    });
    projects[0].architect = {
      ...projects[0].architect,
      test: { builder: '@angular-devkit/architect:true', options: { tsConfig: TEMPORARY_TSCONFIG } },
    };
    host.overwrite('/angular.json', JSON.stringify(angularJson, undefined, 2));
  };
}

function removeTemporaryAnalysisTarget(originalAngularJson: string): Rule {
  return host => {
    host.overwrite('/angular.json', originalAngularJson);
    host.delete(`/${TEMPORARY_TSCONFIG}`);
  };
}

/**
 * Migrates `@Input`, `@Output` and view/content queries of components and directives to `input()`, `output()` and
 * signal queries by delegating to Angular's `signals` migration (normal mode, skipped declarations get a TODO).
 * Before, specs set inputs of the tested component via `setInput()` instead of assigning them.
 *
 * Can be limited to a directory with the `path` option; `specsOnly` only rewrites the specs.
 */
export function migrateSignalInputs(options: Options): Rule {
  const collectionPath = join(dirname(require.resolve('@angular/core/package.json')), 'schematics', 'collection.json');
  return chain([
    logMigrationStart('signal-inputs'),
    migrateSpecInputWrites(options.path),
    options.specsOnly
      ? noop()
      : host => {
          const originalAngularJson = host.readText('/angular.json');
          return chain([
            addTemporaryAnalysisTarget(originalAngularJson),
            externalSchematic(collectionPath, 'signals', {
              migrations: ['inputs', 'outputs', 'queries'],
              path: options.path ?? './',
              analysisDir: './',
              bestEffortMode: false,
              insertTodos: true,
            }),
            removeTemporaryAnalysisTarget(originalAngularJson),
          ]);
        },
    applyLintFix(),
  ]);
}
