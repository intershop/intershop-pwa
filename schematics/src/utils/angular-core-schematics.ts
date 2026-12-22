import { Rule, SchematicsException } from '@angular-devkit/schematics';
import { readFileSync } from 'fs';
import { createRequire } from 'module';
import { dirname, join } from 'path';

/**
 * Resolves a schematics collection of `@angular/core` installed next to the Intershop schematics.
 * Migration schematics for older PWA versions can then run with a newer Angular than the migrated project uses.
 */
export function angularCoreCollectionPath(collection: 'ng-update' | 'schematics'): string {
  const packageJsonPath = require.resolve('@angular/core/package.json');
  const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
  const relativePath = collection === 'schematics' ? packageJson.schematics : packageJson['ng-update'].migrations;
  return join(dirname(packageJsonPath), relativePath);
}

/**
 * Loads the rule factory of a schematic from an `@angular/core` collection by its name or alias.
 */
export function loadAngularCoreSchematic<T>(
  collection: 'ng-update' | 'schematics',
  name: string
): (options: T) => Rule {
  const collectionPath = angularCoreCollectionPath(collection);
  const { schematics } = JSON.parse(readFileSync(collectionPath, 'utf-8'));
  const entry = Object.entries<{ factory: string; aliases?: string[] }>(schematics).find(
    ([schematicName, { aliases }]) => schematicName === name || aliases?.includes(name)
  );
  if (!entry) {
    throw new SchematicsException(`Schematic "${name}" not found in ${collectionPath}.`);
  }
  const [, schematic] = entry;
  const [factoryPath, exportName = 'default'] = schematic.factory.split('#');
  return createRequire(collectionPath)(join(dirname(collectionPath), factoryPath))[exportName];
}
