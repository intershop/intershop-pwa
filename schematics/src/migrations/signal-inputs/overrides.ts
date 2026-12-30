import { Rule, SchematicContext, Tree } from '@angular-devkit/schematics';
import { getWorkspace } from '@schematics/angular/utility/workspace';
import { posix } from 'path';
import {
  ClassDeclaration,
  Node,
  Project,
  PropertyAccessExpression,
  PropertyDeclaration,
  SourceFile,
  SyntaxKind,
} from 'ts-morph';

import { migrateTemplate } from './template';
import { ASSIGNMENT_OPERATORS } from './template-signal-reads';

type Report = (node: Node, message: string) => void;

// theme overrides like `foo.component.b2c.ts`, the theme segment must not contain a dot
const TS_OVERRIDE_REGEX = /\.(component|directive|pipe)\.[^.]+\.ts$/;

const HTML_OVERRIDE_REGEX = /\.component\.[^.]+\.html$/;

const SIGNAL_FACTORY_REGEX =
  /^((input|model|viewChild|viewChildren|contentChild|contentChildren)(\.required)?|computed|signal|linkedSignal|toSignal)$/;

const OUTPUT_FACTORY_REGEX = /^(output|outputFromObservable)$/;

// read-only signals, their value cannot change while a function runs
const HOISTABLE_FACTORY_REGEX = /^(input|viewChild|viewChildren|contentChild|contentChildren)(\.required)?$/;

const DECORATORS = ['ContentChild', 'ContentChildren', 'Input', 'Output', 'ViewChild', 'ViewChildren'];

const NARROWING_OPERATORS = ['instanceof', 'in', '===', '!==', '==', '!=', '&&', '||', '??'];

/**
 * Returns the standard file of a theme override (`foo.component.b2c.ts` → `foo.component.ts`).
 */
function standardFile(overridePath: string): string {
  return overridePath.replace(/\.[^.]+\.(ts|html)$/, '.ts');
}

/**
 * Finds theme overrides, i.e. files named `<name>.<theme>.ts` or `<name>.component.<theme>.html` next to an existing
 * standard TypeScript file.
 */
export async function findOverrides(host: Tree, kind: 'html' | 'ts', path = './'): Promise<string[]> {
  const workspace = await getWorkspace(host);
  const prefix = posix.join('/', path);
  const regex = kind === 'ts' ? TS_OVERRIDE_REGEX : HTML_OVERRIDE_REGEX;
  const sourceRoots = new Set(
    [...workspace.projects.values()].map(project => project.sourceRoot ?? project.root).filter(Boolean)
  );
  const overrides: string[] = [];
  for (const sourceRoot of sourceRoots) {
    host.getDir(`/${sourceRoot}`).visit(filePath => {
      if (
        filePath.startsWith(prefix) &&
        !filePath.includes('/node_modules/') &&
        !filePath.endsWith('.spec.ts') &&
        regex.test(filePath) &&
        host.exists(standardFile(filePath))
      ) {
        overrides.push(filePath);
      }
    });
  }
  return overrides;
}

function getArtifactClass(sourceFile: SourceFile): ClassDeclaration | undefined {
  return sourceFile
    .getClasses()
    .find(declaration => ['Component', 'Directive', 'Pipe'].some(name => declaration.getDecorator(name)));
}

function getFactoryName(member: PropertyDeclaration): string | undefined {
  const initializer = member.getInitializer();
  return Node.isCallExpression(initializer) ? initializer.getExpression().getText() : undefined;
}

/**
 * Signal members (inputs, models, queries, computed and writable signals) and outputs of the standard class.
 */
function getStandardMembers(standardClass: ClassDeclaration) {
  const signals = new Map<string, PropertyDeclaration>();
  const outputs = new Map<string, PropertyDeclaration>();
  for (const member of standardClass.getProperties()) {
    const factory = getFactoryName(member);
    if (factory && SIGNAL_FACTORY_REGEX.test(factory)) {
      signals.set(member.getName(), member);
    } else if (factory && OUTPUT_FACTORY_REGEX.test(factory)) {
      outputs.set(member.getName(), member);
    }
  }
  return { signals, outputs };
}

/**
 * Replaces decorator inputs, outputs and queries of a TypeScript theme override with the declarations of the migrated
 * standard class and calls the signal members in the class code. Missing imports are copied from the standard file.
 */
export function migrateTsOverride(override: SourceFile, standard: SourceFile, report: Report): void {
  const overrideClass = getArtifactClass(override);
  const standardClass = getArtifactClass(standard);
  if (!overrideClass || !standardClass) {
    return;
  }
  const { signals, outputs } = getStandardMembers(standardClass);

  const migratedSignals = new Set<string>();
  const copiedTexts: string[] = [];
  for (const [name, declaration] of [...signals, ...outputs]) {
    const accessor = overrideClass.getSetAccessor(name) ?? overrideClass.getGetAccessor(name);
    if (accessor && DECORATORS.some(decorator => accessor.getDecorator(decorator))) {
      report(accessor, `'${name}' is an accessor, migrate it like the standard component`);
      continue;
    }
    const member = overrideClass.getProperty(name);
    if (!member || !DECORATORS.some(decorator => member.getDecorator(decorator))) {
      continue;
    }
    member.replaceWithText(declaration.getText(true));
    copiedTexts.push(declaration.getText(true));
    if (signals.has(name)) {
      migratedSignals.add(name);
    }
  }

  addMissingImports(override, standard, copiedTexts.join('\n'));
  migrateInlineTemplate(overrideClass, migratedSignals, report);
  const hoistable = new Map(
    [...migratedSignals].map(name => [name, HOISTABLE_FACTORY_REGEX.test(getFactoryName(signals.get(name)))])
  );
  callSignalReads(overrideClass, hoistable, report);
}

function addMissingImports(override: SourceFile, standard: SourceFile, text: string) {
  const imported = new Set(
    override.getImportDeclarations().flatMap(declaration => declaration.getNamedImports().map(named => named.getName()))
  );
  for (const declaration of standard.getImportDeclarations()) {
    for (const namedImport of declaration.getNamedImports()) {
      const name = namedImport.getName();
      if (imported.has(name) || !new RegExp(`\\b${name}\\b`).test(text)) {
        continue;
      }
      const moduleSpecifier = declaration.getModuleSpecifierValue();
      const target =
        override.getImportDeclaration(moduleSpecifier) ??
        override.addImportDeclaration({ moduleSpecifier, namedImports: [] });
      target.addNamedImport(name);
      imported.add(name);
    }
  }
}

function migrateInlineTemplate(overrideClass: ClassDeclaration, signals: Set<string>, report: Report) {
  const [metadata] = overrideClass.getDecorator('Component')?.getArguments() ?? [];
  const template = Node.isObjectLiteralExpression(metadata) ? metadata.getProperty('template') : undefined;
  const literal = Node.isPropertyAssignment(template) ? template.getInitializer() : undefined;
  if (Node.isStringLiteral(literal) || Node.isNoSubstitutionTemplateLiteral(literal)) {
    const migrated = migrateTemplate(literal.getLiteralValue(), signals, message => report(literal, message));
    if (migrated !== literal.getLiteralValue()) {
      literal.setLiteralValue(migrated);
    }
  } else if (literal) {
    report(literal, 'inline template with substitutions, migrate it like the standard component');
  }
}

/**
 * Reads of signal members (`this.x`) grouped by the function they are read in. Calls and writes are excluded, writes
 * are reported.
 */
function collectSignalReads(overrideClass: ClassDeclaration, signals: Map<string, boolean>, report: Report) {
  const reads = new Map<Node, Map<string, PropertyAccessExpression[]>>();
  for (const access of overrideClass.getDescendantsOfKind(SyntaxKind.PropertyAccessExpression)) {
    if (access.getExpression().getKind() !== SyntaxKind.ThisKeyword || !signals.has(access.getName())) {
      continue;
    }
    const parent = access.getParent();
    if (Node.isCallExpression(parent) && parent.getExpression() === access) {
      continue;
    }
    if (
      Node.isBinaryExpression(parent) &&
      parent.getLeft() === access &&
      ASSIGNMENT_OPERATORS.includes(parent.getOperatorToken().getText())
    ) {
      report(access, `'${access.getName()}' is written, it is a signal now`);
      continue;
    }
    const scope = access.getFirstAncestor(Node.isFunctionLikeDeclaration) ?? overrideClass;
    const scopeReads = reads.get(scope) ?? new Map<string, PropertyAccessExpression[]>();
    reads.set(scope, scopeReads.set(access.getName(), [...(scopeReads.get(access.getName()) ?? []), access]));
  }
  return reads;
}

interface Edit {
  start: number;
  end: number;
  text: string;
}

function getReadEdits(scope: Node, name: string, accesses: PropertyAccessExpression[], hoistable: boolean): Edit[] {
  const statement =
    hoistable && accesses.length > 1 && accesses.some(isNarrowing) && findHoistingStatement(scope, accesses);
  if (!statement) {
    return accesses.map(access => ({ start: access.getEnd(), end: access.getEnd(), text: '()' }));
  }
  const variable = getUniqueName(scope, name);
  return [
    {
      start: statement.getStart(),
      end: statement.getStart(),
      text: `const ${variable} = this.${name}();\n${statement.getIndentationText()}`,
    },
    ...accesses.map(access => ({ start: access.getStart(), end: access.getEnd(), text: variable })),
  ];
}

/**
 * Calls the signal members in the class code: `this.x` → `this.x()`. Like Angular's migration, an input or query read
 * more than once in a function, among them for type narrowing (`if (x instanceof …)`, `Array.isArray(x)`, `x?.y`), is
 * read once into a local variable right before the first read, so the narrowing keeps working.
 */
function callSignalReads(overrideClass: ClassDeclaration, hoistable: Map<string, boolean>, report: Report) {
  const edits = [...collectSignalReads(overrideClass, hoistable, report)].flatMap(([scope, members]) =>
    [...members].flatMap(([name, accesses]) => getReadEdits(scope, name, accesses, hoistable.get(name)))
  );

  // apply from the end, at the same position replacements before insertions, so insertions end up in front
  const sourceFile = overrideClass.getSourceFile();
  const text = edits
    .sort((a, b) => b.start - a.start || b.end - a.end)
    .reduce(
      (content, edit) => content.slice(0, edit.start) + edit.text + content.slice(edit.end),
      sourceFile.getFullText()
    );
  sourceFile.replaceWithText(text);
}

function isConditionOf(node: Node, parent: Node): boolean {
  if (Node.isIfStatement(parent) || Node.isWhileStatement(parent) || Node.isDoStatement(parent)) {
    return parent.getExpression() === node;
  }
  return Node.isConditionalExpression(parent) && parent.getCondition() === node;
}

function isTypeCheck(parent: Node): boolean {
  return (
    Node.isTypeOfExpression(parent) ||
    (Node.isCallExpression(parent) && parent.getExpression().getText() === 'Array.isArray')
  );
}

function isOptionalChainBase(node: Node, parent: Node): boolean {
  return (
    (Node.isPropertyAccessExpression(parent) || Node.isElementAccessExpression(parent)) &&
    parent.hasQuestionDotToken() &&
    parent.getExpression() === node
  );
}

function isNarrowingOperand(node: Node, parent: Node): boolean {
  return (
    Node.isBinaryExpression(parent) &&
    ['&&', '||', 'instanceof'].includes(parent.getOperatorToken().getText()) &&
    parent.getLeft() === node
  );
}

function isPartOfCondition(parent: Node): boolean {
  return (
    Node.isParenthesizedExpression(parent) ||
    Node.isPrefixUnaryExpression(parent) ||
    (Node.isBinaryExpression(parent) && NARROWING_OPERATORS.includes(parent.getOperatorToken().getText()))
  );
}

/**
 * Whether a read is used for type narrowing: in the condition of `if`, `while` or `?:`, on the left side of `&&`/`||`,
 * with `instanceof`, `typeof` or `Array.isArray()`, or as base of optional chaining.
 */
function isNarrowing(access: Node): boolean {
  for (let node = access, parent = node.getParent(); parent; node = parent, parent = node.getParent()) {
    if (
      isConditionOf(node, parent) ||
      isTypeCheck(parent) ||
      isOptionalChainBase(node, parent) ||
      isNarrowingOperand(node, parent)
    ) {
      return true;
    }
    if (!isPartOfCondition(parent)) {
      return false;
    }
  }
  return false;
}

/**
 * The statement of the innermost block containing all reads that contains the first read.
 */
function findHoistingStatement(scope: Node, accesses: PropertyAccessExpression[]): Node | undefined {
  if (!Node.isFunctionLikeDeclaration(scope)) {
    return;
  }
  const [first] = accesses;
  const contains = (node: Node, access: Node) =>
    node.getStart() <= access.getStart() && access.getEnd() <= node.getEnd();
  const block = first
    .getAncestors()
    .filter(Node.isBlock)
    .find(candidate => contains(scope, candidate) && accesses.every(access => contains(candidate, access)));
  return block?.getStatements().find(statement => contains(statement, first));
}

function getUniqueName(scope: Node, name: string): string {
  const used = new Set(
    scope
      .getDescendantsOfKind(SyntaxKind.Identifier)
      .filter(identifier => {
        const parent = identifier.getParent();
        return !(Node.isPropertyAccessExpression(parent) && parent.getNameNode() === identifier);
      })
      .map(identifier => identifier.getText())
  );
  let candidate = name;
  for (let index = 1; used.has(candidate); index++) {
    candidate = `${name}Value${index > 1 ? index : ''}`;
  }
  return candidate;
}

/**
 * Migrates theme overrides of components whose standard file uses signal inputs, outputs and queries: TypeScript
 * overrides get the declarations of the standard class, templates call the signal members.
 */
export function migrateOverrides(path: string): Rule {
  return async (host: Tree, context: SchematicContext) => {
    const project = new Project({ useInMemoryFileSystem: true });
    const load = (filePath: string) => project.createSourceFile(filePath, host.readText(filePath), { overwrite: true });

    for (const filePath of await findOverrides(host, 'ts', path)) {
      const override = load(filePath);
      const original = override.getFullText();
      migrateTsOverride(override, load(standardFile(filePath)), (node, message) =>
        context.logger.warn(`${filePath.substring(1)}:${node.getStartLineNumber()}: ${message}`)
      );
      if (override.getFullText() !== original) {
        host.overwrite(filePath, override.getFullText());
      }
    }

    for (const filePath of await findOverrides(host, 'html', path)) {
      const standardClass = getArtifactClass(load(standardFile(filePath)));
      if (!standardClass) {
        continue;
      }
      const signals = new Set(getStandardMembers(standardClass).signals.keys());
      const template = host.readText(filePath);
      const migrated = migrateTemplate(template, signals, message =>
        context.logger.warn(`${filePath.substring(1)}: ${message}`)
      );
      if (migrated !== template) {
        host.overwrite(filePath, migrated);
      }
    }
  };
}
