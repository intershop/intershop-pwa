import { Rule, SchematicContext, Tree } from '@angular-devkit/schematics';
import { getWorkspace } from '@schematics/angular/utility/workspace';
import { posix } from 'path';
import { BinaryExpression, ClassDeclaration, Node, Project, SourceFile, SyntaxKind } from 'ts-morph';

interface InputInfo {
  alias: string;
  required: boolean;
}

/**
 * Collects the decorator inputs (`@Input()` properties and setters) of component classes, including inputs of base
 * classes that are declared in the same file or imported via relative paths.
 */
class InputResolver {
  private sourceFiles = new Map<string, SourceFile>();

  constructor(
    private host: Tree,
    private project: Project
  ) {}

  getSourceFile(path: string): SourceFile | undefined {
    if (!this.sourceFiles.has(path)) {
      this.sourceFiles.set(
        path,
        this.host.exists(path)
          ? this.project.createSourceFile(path, this.host.readText(path), { overwrite: true })
          : undefined
      );
    }
    return this.sourceFiles.get(path);
  }

  findClass(fromFile: SourceFile, className: string): ClassDeclaration | undefined {
    const localClass = fromFile.getClass(className);
    if (localClass) {
      return localClass;
    }
    for (const importDeclaration of fromFile.getImportDeclarations()) {
      const namedImport = importDeclaration
        .getNamedImports()
        .find(specifier => (specifier.getAliasNode()?.getText() ?? specifier.getName()) === className);
      const moduleSpecifier = importDeclaration.getModuleSpecifierValue();
      if (namedImport && moduleSpecifier.startsWith('.')) {
        const path = posix.join(posix.dirname(fromFile.getFilePath()), `${moduleSpecifier}.ts`);
        return this.getSourceFile(path)?.getClass(namedImport.getName());
      }
    }
    return;
  }

  getInputs(classDeclaration: ClassDeclaration): Map<string, InputInfo> {
    const baseClassName = classDeclaration.getExtends()?.getExpression().getText();
    const baseClass = baseClassName && this.findClass(classDeclaration.getSourceFile(), baseClassName);
    const inputs = new Map(baseClass ? this.getInputs(baseClass) : []);

    for (const member of [...classDeclaration.getProperties(), ...classDeclaration.getSetAccessors()]) {
      const decorator = member.getDecorator('Input');
      if (!decorator) {
        continue;
      }
      const [argument] = decorator.getArguments();
      let alias = member.getName();
      let required = false;
      if (Node.isStringLiteral(argument)) {
        alias = argument.getLiteralValue();
      } else if (Node.isObjectLiteralExpression(argument)) {
        const aliasProperty = argument.getProperty('alias');
        const aliasValue = Node.isPropertyAssignment(aliasProperty) ? aliasProperty.getInitializer() : undefined;
        if (Node.isStringLiteral(aliasValue)) {
          alias = aliasValue.getLiteralValue();
        }
        const requiredProperty = argument.getProperty('required');
        required =
          Node.isPropertyAssignment(requiredProperty) && requiredProperty.getInitializer()?.getText() === 'true';
      }
      inputs.set(member.getName(), { alias, required });
    }
    return inputs;
  }
}

interface ComponentUnderTest {
  fixture: string;
  inputs: Map<string, InputInfo>;
}

/**
 * Determines the tested component classes and their fixtures: `fixture: ComponentFixture<X>` and
 * `component = fixture.componentInstance` (assignment or variable initializer).
 */
function findComponentsUnderTest(sourceFile: SourceFile, resolver: InputResolver) {
  const fixtureClasses = new Map<string, string>();
  for (const declaration of sourceFile.getDescendantsOfKind(SyntaxKind.VariableDeclaration)) {
    const match = /^ComponentFixture<\s*([\w$]+)/.exec(declaration.getTypeNode()?.getText() ?? '');
    if (match) {
      fixtureClasses.set(declaration.getName(), match[1]);
    }
  }

  const fixtures = new Map<string, ComponentUnderTest>();
  for (const [fixture, className] of fixtureClasses) {
    const classDeclaration = resolver.findClass(sourceFile, className);
    if (classDeclaration) {
      fixtures.set(fixture, { fixture, inputs: resolver.getInputs(classDeclaration) });
    }
  }

  const components = new Map<string, ComponentUnderTest>();
  const componentInstance = /^([\w$]+)\.componentInstance$/;
  for (const node of [
    ...sourceFile.getDescendantsOfKind(SyntaxKind.BinaryExpression).filter(isAssignment),
    ...sourceFile.getDescendantsOfKind(SyntaxKind.VariableDeclaration),
  ]) {
    const [target, value] = Node.isBinaryExpression(node)
      ? [node.getLeft(), node.getRight()]
      : [node.getNameNode(), node.getInitializer()];
    const fixture = componentInstance.exec(value?.getText() ?? '')?.[1];
    if (Node.isIdentifier(target) && fixtures.has(fixture)) {
      components.set(target.getText(), fixtures.get(fixture));
    }
  }
  return { fixtures, components };
}

function isAssignment(node: BinaryExpression) {
  return node.getOperatorToken().getKind() === SyntaxKind.EqualsToken;
}

/**
 * The fixture variable must be declared in a scope enclosing the assignment.
 */
function isFixtureInScope(sourceFile: SourceFile, fixture: string, node: Node) {
  const ancestors = node.getAncestors();
  return sourceFile
    .getDescendantsOfKind(SyntaxKind.VariableDeclaration)
    .filter(declaration => declaration.getName() === fixture)
    .some(declaration =>
      ancestors.includes(
        declaration.getFirstAncestor(ancestor => Node.isBlock(ancestor) || Node.isSourceFile(ancestor))
      )
    );
}

/**
 * Only standalone assignments can be replaced with a `setInput()` call: statements and arrow function bodies.
 */
function isReplaceable(assignment: BinaryExpression) {
  let parent = assignment.getParent();
  while (Node.isParenthesizedExpression(parent)) {
    parent = parent.getParent();
  }
  return Node.isExpressionStatement(parent) || Node.isArrowFunction(parent);
}

/**
 * Self-assignments like `component.x = component.x as T` only narrow the type for the following statements.
 */
function isSelfAssignment(assignment: BinaryExpression) {
  let value = assignment.getRight();
  while (Node.isAsExpression(value) || Node.isParenthesizedExpression(value) || Node.isNonNullExpression(value)) {
    value = value.getExpression();
  }
  return value.getText() === assignment.getLeft().getText();
}

const DETECT_CHANGES = (fixture: string) => new RegExp(`\\b${fixture}\\.detectChanges\\(`);

const SET_INPUT = (fixture: string) => new RegExp(`\\b${fixture}\\.componentRef\\.setInput\\(`);

/**
 * Removes `component.ngOnChanges()` if inputs were set via `setInput()` since the last change detection and the next
 * statement runs change detection, which calls `ngOnChanges` itself.
 */
function removeRedundantNgOnChanges(sourceFile: SourceFile, components: Map<string, ComponentUnderTest>) {
  const statements = sourceFile
    .getDescendantsOfKind(SyntaxKind.ExpressionStatement)
    .filter(statement => /^([\w$]+)\.ngOnChanges\(\);$/.test(statement.getText()));

  for (const statement of statements.reverse()) {
    const component = components.get(statement.getText().split('.')[0]);
    const next = statement.getNextSibling();
    if (!component || !next || !DETECT_CHANGES(component.fixture).test(next.getText())) {
      continue;
    }
    for (const previous of statement.getPreviousSiblings()) {
      if (DETECT_CHANGES(component.fixture).test(previous.getText())) {
        break;
      }
      if (SET_INPUT(component.fixture).test(previous.getText())) {
        statement.remove();
        break;
      }
    }
  }
}

function migrateSpec(
  sourceFile: SourceFile,
  resolver: InputResolver,
  report: (node: Node, message: string) => void
): void {
  const { fixtures, components } = findComponentsUnderTest(sourceFile, resolver);
  if (!components.size && !fixtures.size) {
    return;
  }

  const assignments = sourceFile
    .getDescendantsOfKind(SyntaxKind.BinaryExpression)
    .filter(isAssignment)
    .map(assignment => {
      const target = assignment.getLeft();
      if (!Node.isPropertyAccessExpression(target)) {
        return;
      }
      const owner = target.getExpression().getText();
      const component = components.get(owner) ?? fixtures.get(/^([\w$]+)\.componentInstance$/.exec(owner)?.[1] ?? '');
      const input = component?.inputs.get(target.getName());
      return input && { assignment, component, input };
    })
    .filter(Boolean);

  for (const { assignment, component, input } of assignments.reverse()) {
    if (assignment.wasForgotten()) {
      continue;
    }
    if (!isReplaceable(assignment)) {
      report(assignment, `input '${input.alias}' is written inside an expression, set it with setInput()`);
    } else if (isSelfAssignment(assignment)) {
      report(assignment, `input '${input.alias}' is assigned to itself (type narrowing?), use a local variable`);
    } else if (!isFixtureInScope(sourceFile, component.fixture, assignment)) {
      report(assignment, `input '${input.alias}' is written outside the scope of '${component.fixture}'`);
    } else {
      assignment.replaceWithText(
        `${component.fixture}.componentRef.setInput('${input.alias}', ${assignment.getRight().getText()})`
      );
    }
  }

  removeRedundantNgOnChanges(sourceFile, components);

  const text = sourceFile.getFullText();
  for (const component of new Set([...fixtures.values()])) {
    for (const input of component.inputs.values()) {
      if (input.required && !text.includes(`setInput('${input.alias}'`)) {
        report(sourceFile, `required input '${input.alias}' is never set, reading it will throw NG0950`);
      }
    }
  }
}

/**
 * Rewrites assignments to decorator inputs of the tested component in specs (`component.x = value`) to
 * `fixture.componentRef.setInput('x', value)`. This works for decorator and signal inputs alike, so specs keep
 * working and do not prevent the migration of the inputs they set. Cases that cannot be rewritten are reported.
 */
export function migrateSpecInputWrites(path: string): Rule {
  return async (host: Tree, context: SchematicContext) => {
    const workspace = await getWorkspace(host);
    const prefix = posix.join('/', path ?? '');
    const resolver = new InputResolver(host, new Project({ useInMemoryFileSystem: true }));
    const sourceRoots = new Set(
      [...workspace.projects.values()].map(project => project.sourceRoot ?? project.root).filter(Boolean)
    );

    let rewritten = 0;
    for (const sourceRoot of sourceRoots) {
      host.getDir(`/${sourceRoot}`).visit(filePath => {
        if (!filePath.endsWith('.spec.ts') || !filePath.startsWith(prefix) || filePath.includes('/node_modules/')) {
          return;
        }
        const content = host.readText(filePath);
        if (!content.includes('ComponentFixture<')) {
          return;
        }
        const sourceFile = resolver.getSourceFile(filePath);
        migrateSpec(sourceFile, resolver, (node, message) =>
          context.logger.warn(`${filePath.substring(1)}:${node.getStartLineNumber()}: ${message}`)
        );
        if (sourceFile.getFullText() !== content) {
          host.overwrite(filePath, sourceFile.getFullText());
          rewritten++;
        }
      });
    }
    context.logger.info(`Specs: set inputs via setInput() in ${rewritten} file(s).`);
  };
}
