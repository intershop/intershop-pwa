import { Rule, SchematicContext, Tree, chain } from '@angular-devkit/schematics';
import { getWorkspace } from '@schematics/angular/utility/workspace';
import { Node, SourceFile, SyntaxKind } from 'ts-morph';

import { applyLintFix } from '../../utils/lint-fix';
import { logMigrationStart } from '../../utils/log-migration';
import { createTsMorphProject } from '../../utils/ts-morph';

// cspell:ignore xmark

/**
 * Bootstrap Icons replacing the Font Awesome solid icons, following the choices of the Intershop PWA 10.0.0 migration.
 * Font Awesome 6 aliases of the Font Awesome 5 names are included.
 */
const SOLID_ICONS: Record<string, string> = {
  'address-book': 'journal',
  'angle-down': 'chevron-down',
  'angle-left': 'chevron-left',
  'angle-right': 'chevron-right',
  'angle-up': 'chevron-up',
  'arrow-alt-circle-right': 'arrow-right-circle-fill',
  'arrow-right': 'arrow-right',
  'arrows-alt': 'arrows-move',
  'balance-scale': 'arrow-left-right',
  ban: 'ban',
  bars: 'list',
  briefcase: 'briefcase-fill',
  'calendar-day': 'calendar-event-fill',
  'cart-shopping': 'cart-fill',
  check: 'check-lg',
  'check-circle': 'check-circle',
  'chevron-down': 'chevron-down',
  'chevron-left': 'chevron-left',
  'chevron-right': 'chevron-right',
  'chevron-up': 'chevron-up',
  'circle-arrow-right': 'arrow-right-circle-fill',
  'circle-check': 'check-circle',
  'circle-info': 'info-circle-fill',
  'circle-play': 'play-circle',
  'circle-question': 'question-circle',
  'circle-xmark': 'x-circle-fill',
  cog: 'gear-fill',
  cogs: 'gear-wide-connected',
  'earth-americas': 'globe-americas',
  envelope: 'envelope-fill',
  'exclamation-triangle': 'exclamation-triangle-fill',
  eye: 'eye-fill',
  'eye-slash': 'eye-slash-fill',
  'fast-forward': 'fast-forward-fill',
  fax: 'printer-fill',
  'forward-fast': 'fast-forward-fill',
  gear: 'gear-fill',
  gears: 'gear-wide-connected',
  'globe-americas': 'globe-americas',
  heart: 'heart-fill',
  home: 'house-fill',
  house: 'house-fill',
  inbox: 'inbox-fill',
  'info-circle': 'info-circle-fill',
  list: 'list-ul',
  'list-alt': 'card-list',
  'location-dot': 'geo-alt-fill',
  'magnifying-glass': 'search',
  'map-marker-alt': 'geo-alt-fill',
  minus: 'dash',
  pause: 'pause-fill',
  pen: 'pencil-fill',
  pencil: 'pencil-fill',
  'pencil-alt': 'pencil-fill',
  phone: 'telephone-fill',
  'play-circle': 'play-circle',
  plus: 'plus',
  print: 'printer-fill',
  'question-circle': 'question-circle',
  'rectangle-list': 'card-list',
  repeat: 'arrow-repeat',
  'right-from-bracket': 'box-arrow-right',
  'rotate-left': 'arrow-counterclockwise',
  'scale-balanced': 'arrow-left-right',
  search: 'search',
  'share-alt': 'share-fill',
  'share-nodes': 'share-fill',
  'shopping-cart': 'cart-fill',
  'sign-out-alt': 'box-arrow-right',
  spinner: 'arrow-clockwise',
  star: 'star-fill',
  'star-half': 'star-half',
  'table-cells': 'grid-3x3-gap-fill',
  th: 'grid-3x3-gap-fill',
  times: 'x',
  'times-circle': 'x-circle-fill',
  trash: 'trash-fill',
  'trash-alt': 'trash-fill',
  'trash-can': 'trash-fill',
  'triangle-exclamation': 'exclamation-triangle-fill',
  undo: 'arrow-counterclockwise',
  'up-down-left-right': 'arrows-move',
  user: 'person-fill',
  'user-check': 'person-check-fill',
  xmark: 'x',
};

/**
 * Font Awesome regular icons are outlined, so they map to the Bootstrap Icon without the `-fill` suffix.
 */
function bootstrapIconName(prefix: string, name: string): string {
  const solid = SOLID_ICONS[name];
  return prefix === 'far' ? solid?.replace(/-fill$/, '') : solid;
}

/**
 * Font Awesome inputs of `<fa-icon>` without an equivalent on the Bootstrap Icon `<i>` element.
 */
const FA_ICON_INPUTS = [
  'a11yRole',
  'animation',
  'border',
  'classes',
  'fixedWidth',
  'flip',
  'icon',
  'inverse',
  'mask',
  'pull',
  'rotate',
  'size',
  'spin',
  'styles',
  'symbol',
  'transform',
];

// `<fa-icon ... />` or `<fa-icon ...></fa-icon>`; quoted attribute values may contain `>`
const FA_ICON_ELEMENT = /<fa-icon((?:\s+[^\s=/>]+(?:\s*=\s*(?:"[^"]*"|'[^']*'))?)*)\s*(?:\/>|>\s*<\/fa-icon\s*>)/g;

const ATTRIBUTE = /([^\s=/>]+)(?:\s*=\s*("[^"]*"|'[^']*'))?/g;

const ICON_ARRAY = /^\[\s*(['"])(fa[rs])\1\s*,\s*(['"])([\w-]+)\3\s*\]$/;

// Icon definitions as used in modal dialog options, e.g. `icon: ['fas', 'triangle-exclamation']`
const ICON_PROPERTY = /\bicon(\s*:\s*)\[\s*(['"])(fa[rs])\2\s*,\s*(['"])([\w-]+)\4\s*\]/g;

const FONT_AWESOME_MODULES = ['@fortawesome/angular-fontawesome', '@fortawesome/fontawesome-svg-core'];

const REMOVED_DECLARATIONS = ['FaIconComponent', 'FontAwesomeModule', 'IconModule'];

type Warn = (message: string) => void;

function migrateFaIconElement(element: string, attributeText: string, warn: Warn): string {
  const attributes = [...attributeText.matchAll(ATTRIBUTE)].map(([, name, value]) => ({
    name,
    value: value?.slice(1, -1),
    input: name.replace(/^\[(.*)\]$/, '$1'),
  }));

  const icon = attributes.find(attribute => attribute.name === '[icon]');
  const iconArray = icon && ICON_ARRAY.exec(icon.value?.trim() ?? '');
  const iconName = iconArray && bootstrapIconName(iconArray[2], iconArray[4]);
  if (!iconName) {
    warn(`could not migrate ${element.replace(/\s+/g, ' ')}`);
    return element;
  }

  const classes = ['bi', `bi-${iconName}`];
  const remaining: string[] = [];
  for (const { name, value, input } of attributes) {
    if (name === 'class') {
      classes.push(value);
    } else if (name === '[spin]' && !['true', 'false'].includes(value)) {
      // `spin-icon` is the PWA animation class for spinning Bootstrap Icons
      remaining.push(`[class.spin-icon]="${value}"`);
    } else if (input === 'spin' && value !== 'false') {
      classes.push('spin-icon');
    } else if (!FA_ICON_INPUTS.includes(input)) {
      remaining.push(value === undefined ? name : `${name}="${value}"`);
    }
  }

  return `<i ${[`class="${classes.join(' ')}"`, ...remaining].join(' ')}></i>`;
}

/**
 * Replaces static `<fa-icon>` elements and Font Awesome icon definitions of modal dialog options.
 */
function migrateTemplate(content: string, warn: Warn): string {
  return content
    .replace(FA_ICON_ELEMENT, (element, attributeText: string) => migrateFaIconElement(element, attributeText, warn))
    .replace(
      ICON_PROPERTY,
      (property, separator: string, _quote: string, prefix: string, _nameQuote: string, name: string) => {
        const iconName = bootstrapIconName(prefix, name);
        if (!iconName) {
          warn(`could not migrate ${property}`);
          return property;
        }
        return `icon${separator}'${iconName}'`;
      }
    );
}

/**
 * Removes a reference from an `imports`, `declarations` or `exports` array, including `MockComponent(...)` entries.
 */
function removeArrayElementReference(reference: Node): void {
  const parent = reference.getParent();
  const element = Node.isCallExpression(parent) ? parent : reference;
  const array = element.getParent();
  if (Node.isArrayLiteralExpression(array)) {
    array.removeElement(array.getElements().findIndex(arrayElement => arrayElement === element));
  }
}

function findReferences(sourceFile: SourceFile, name: string): Node[] {
  return sourceFile
    .getDescendantsOfKind(SyntaxKind.Identifier)
    .filter(identifier => identifier.getText() === name && !Node.isImportSpecifier(identifier.getParent()));
}

/**
 * Migrates Font Awesome usages in TypeScript: inline templates, modal dialog options, account navigation items,
 * `IconProp` types, and the `IconModule`, `FontAwesomeModule` and `FaIconComponent` declarations.
 */
function migrateSourceFile(sourceFile: SourceFile, warn: Warn): void {
  sourceFile.replaceWithText(migrateTemplate(sourceFile.getFullText(), warn));

  sourceFile
    .getDescendantsOfKind(SyntaxKind.PropertyAssignment)
    .filter(property => property.getName() === 'faIcon')
    .forEach(property => {
      const initializer = property.getInitializer();
      const iconName = Node.isStringLiteral(initializer) && bootstrapIconName('fas', initializer.getLiteralValue());
      if (iconName) {
        property.replaceWithText(`icon: 'bi-${iconName}'`);
      } else {
        warn(`could not migrate ${property.getText()}`);
      }
    });

  sourceFile
    .getImportDeclarations()
    .filter(
      declaration =>
        FONT_AWESOME_MODULES.includes(declaration.getModuleSpecifierValue()) ||
        declaration.getModuleSpecifierValue().endsWith('/icon.module')
    )
    .forEach(declaration => {
      declaration.getNamedImports().forEach(namedImport => {
        const name = namedImport.getName();
        findReferences(sourceFile, name).forEach(reference => {
          if (name === 'IconProp' && Node.isTypeReference(reference.getParent())) {
            reference.getParent().replaceWithText('string');
          } else if (REMOVED_DECLARATIONS.includes(name)) {
            removeArrayElementReference(reference);
          }
        });

        if (!findReferences(sourceFile, name).length) {
          namedImport.remove();
        }
      });

      if (
        !declaration.getNamedImports().length &&
        !declaration.getDefaultImport() &&
        !declaration.getNamespaceImport()
      ) {
        declaration.remove();
      }
    });
}

/**
 * Migrates custom code from Font Awesome icons to Bootstrap Icons, as introduced with Intershop PWA 10.0.0.
 *
 * Static `<fa-icon>` elements become `<i class="bi bi-...">` elements, Font Awesome icon definitions of account
 * navigation items (`faIcon`) and modal dialog options become Bootstrap Icon names, and `IconModule`,
 * `FontAwesomeModule` and `FaIconComponent` are removed from imports, declarations and test beds.
 * Dynamic icon bindings, unknown icons and remaining Font Awesome references are reported for a manual review.
 */
export function migrateBootstrapIcons(): Rule {
  return chain([
    logMigrationStart('bootstrap-icons'),
    async (host: Tree, context: SchematicContext) => {
      const workspace = await getWorkspace(host);
      const tsProject = createTsMorphProject(host);

      const sourceRoots = new Set(
        [...workspace.projects.values()].map(project => project.sourceRoot ?? project.root).filter(Boolean)
      );

      for (const sourceRoot of sourceRoots) {
        host.getDir(`/${sourceRoot}`).visit(filePath => {
          const isTemplate = filePath.endsWith('.html');
          const isScript = filePath.endsWith('.ts') && !filePath.endsWith('.d.ts');
          const content = (isTemplate || isScript) && host.read(filePath)?.toString();
          if (!content || !/fa-?icon|fortawesome|IconModule|['"]fa[rs]['"]/i.test(content)) {
            return;
          }

          const warn: Warn = message => context.logger.warn(`${filePath}: ${message}`);

          // The PWA 10.0.0 migration deletes the icon module, a customized one is obsolete as well
          if (filePath.endsWith('/icon.module.ts')) {
            warn('is no longer needed with Bootstrap Icons, remove it');
            return;
          }

          let migrated: string;
          if (isTemplate) {
            migrated = migrateTemplate(content, warn);
          } else {
            const sourceFile = tsProject.getSourceFile(filePath) ?? tsProject.addSourceFileAtPath(filePath);
            migrateSourceFile(sourceFile, warn);
            migrated = sourceFile.getFullText();
          }

          if (migrated !== content) {
            host.overwrite(filePath, migrated);
          }
          if (/<fa-icon|@fortawesome|\bIconModule\b/.test(migrated)) {
            warn('still references Font Awesome, migrate the remaining usages manually');
          }
        });
      }
    },
    applyLintFix(),
  ]);
}
