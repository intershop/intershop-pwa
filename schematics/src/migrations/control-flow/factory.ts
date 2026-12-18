import { Rule, chain, externalSchematic } from '@angular-devkit/schematics';

import { angularCoreCollectionPath } from '../../utils/angular-core-schematics';
import { applyLintFix } from '../../utils/lint-fix';
import { logMigrationStart } from '../../utils/log-migration';

/**
 * Delegates to Angular's `control-flow` migration, which converts `*ngIf`, `*ngFor` and `*ngSwitch` to the
 * `@if`, `@for` and `@switch` blocks the Intershop PWA uses since version 10.0.0.
 *
 * Like `explicit-standalone-flag`, Angular's migration never runs against a project's custom code, because the PWA
 * delivers Angular upgrades as committed source. Theme override templates, which Angular's migration skips, are
 * handled by the `control-flow-override-templates` migration.
 */
export function migrateControlFlow(): Rule {
  return chain([
    logMigrationStart('control-flow'),
    externalSchematic(angularCoreCollectionPath('schematics'), 'control-flow-migration', {}),
    applyLintFix(),
  ]);
}
