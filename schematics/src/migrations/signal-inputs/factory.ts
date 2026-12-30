import { Rule, chain, externalSchematic, noop } from '@angular-devkit/schematics';
import { dirname, join } from 'path';
import { SignalInputsMigration as Options } from 'schemas/migrations/signal-inputs/schema';

import { applyLintFix } from '../../utils/lint-fix';
import { logMigrationStart } from '../../utils/log-migration';

import { findOverrides, migrateOverrides } from './overrides';
import { migrateSpecInputWrites } from './spec-inputs';

const TEMPORARY_TSCONFIG = 'tsconfig.signal-inputs-migration.json';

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
    const overrides = (await findOverrides(host, 'ts')).map(override => override.substring(1));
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
 * signal queries by delegating to Angular's `signals` migration (skipped declarations get a TODO).
 * Before, specs set inputs of the tested component via `setInput()` instead of assigning them. Afterwards, theme
 * overrides are adapted to the migrated standard files.
 *
 * Can be limited to a directory with the `path` option; `specsOnly` only rewrites the specs; `bestEffortMode` also
 * migrates declarations that Angular skips by default, e.g. inputs narrowed in templates.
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
              bestEffortMode: options.bestEffortMode ?? false,
              insertTodos: true,
            }),
            removeTemporaryAnalysisTarget(originalAngularJson),
            migrateOverrides(options.path),
          ]);
        },
    applyLintFix(),
  ]);
}
