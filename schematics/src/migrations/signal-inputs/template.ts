import {
  AST,
  ASTWithSource,
  BindingType,
  ParsedEventType,
  R3TargetBinder,
  SelectorMatcher,
  TmplAstBoundAttribute,
  TmplAstBoundEvent,
  TmplAstBoundText,
  TmplAstForLoopBlock,
  TmplAstIfBlockBranch,
  TmplAstLetDeclaration,
  TmplAstRecursiveVisitor,
  TmplAstSwitchBlock,
  TmplAstSwitchBlockCase,
  TmplAstTemplate,
  parseTemplate,
  tmplAstVisitAll,
} from '@angular/compiler';

import { TemplateSignalReadsVisitor } from './template-signal-reads';

/**
 * Visits all expressions of a template, except two-way bindings, which accept signals.
 */
class TemplateExpressionsVisitor extends TmplAstRecursiveVisitor {
  constructor(private readonly expressionVisitor: TemplateSignalReadsVisitor) {
    super();
  }

  override visitBoundText(text: TmplAstBoundText) {
    this.visitExpression(text.value);
  }

  override visitBoundAttribute(attribute: TmplAstBoundAttribute) {
    if (attribute.type !== BindingType.TwoWay) {
      this.visitExpression(attribute.value);
    }
  }

  override visitBoundEvent(event: TmplAstBoundEvent) {
    if (event.type !== ParsedEventType.TwoWay) {
      this.visitExpression(event.handler);
    }
  }

  // structural directive expressions like `*ngTemplateOutlet="details; context: ctx"`
  override visitTemplate(node: TmplAstTemplate) {
    tmplAstVisitAll(this, node.templateAttrs);
    super.visitTemplate(node);
  }

  override visitIfBlockBranch(branch: TmplAstIfBlockBranch) {
    this.visitExpression(branch.expression);
    super.visitIfBlockBranch(branch);
  }

  override visitForLoopBlock(block: TmplAstForLoopBlock) {
    this.visitExpression(block.expression);
    this.visitExpression(block.trackBy);
    super.visitForLoopBlock(block);
  }

  override visitSwitchBlock(block: TmplAstSwitchBlock) {
    this.visitExpression(block.expression);
    super.visitSwitchBlock(block);
  }

  override visitSwitchBlockCase(block: TmplAstSwitchBlockCase) {
    this.visitExpression(block.expression);
    super.visitSwitchBlockCase(block);
  }

  override visitLetDeclaration(declaration: TmplAstLetDeclaration) {
    this.visitExpression(declaration.value);
  }

  private visitExpression(ast: AST) {
    (ast instanceof ASTWithSource ? ast.ast : ast)?.visit(this.expressionVisitor);
  }
}

/**
 * Inserts `()` after reads of the given signal members in a template. Template variables, references and `@let`
 * declarations with the same name, reads that are already calls and two-way bindings are left unchanged. Writes are
 * reported.
 */
export function migrateTemplate(
  template: string,
  signalMembers: Set<string>,
  report: (message: string) => void
): string {
  const parsed = parseTemplate(template, 'override.html', { preserveWhitespaces: true });
  if (parsed.errors?.length) {
    report(`template cannot be parsed: ${parsed.errors[0].msg}`);
    return template;
  }
  const bound = new R3TargetBinder(new SelectorMatcher()).bind({ template: parsed.nodes });
  const reads = new TemplateSignalReadsVisitor(signalMembers, ast => !!bound.getExpressionTarget(ast), report);
  tmplAstVisitAll(new TemplateExpressionsVisitor(reads), parsed.nodes);

  return [...reads.insertions]
    .sort(([a], [b]) => b - a)
    .reduce((text, [position, insertion]) => `${text.slice(0, position)}${insertion}${text.slice(position)}`, template);
}
