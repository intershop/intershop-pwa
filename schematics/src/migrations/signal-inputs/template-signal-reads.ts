import {
  AST,
  Binary,
  Call,
  ImplicitReceiver,
  LiteralMap,
  PropertyRead,
  RecursiveAstVisitor,
  ThisReceiver,
} from '@angular/compiler';

export const ASSIGNMENT_OPERATORS = ['=', '+=', '-=', '*=', '/=', '%=', '**=', '&&=', '||=', '??='];

/**
 * Collects the template positions where reads of signal members need a call: `x` → `x()`. Names that resolve to
 * template variables, references or `@let` declarations, reads that are already calls and writes are excluded,
 * writes are reported.
 */
export class TemplateSignalReadsVisitor extends RecursiveAstVisitor {
  readonly insertions = new Map<number, string>();
  private readonly ignored = new Set<AST>();

  constructor(
    private readonly signalMembers: Set<string>,
    private readonly isTemplateEntity: (ast: AST) => boolean,
    private readonly report: (message: string) => void
  ) {
    super();
  }

  override visitCall(ast: Call, context: unknown) {
    this.ignored.add(ast.receiver);
    super.visitCall(ast, context);
  }

  // shorthand properties like `{ group }` are expanded to `{ group: group() }`
  override visitLiteralMap(ast: LiteralMap, context: unknown) {
    ast.keys.forEach((key, index) => {
      const value = ast.values[index];
      if (key.kind === 'property' && key.isShorthandInitialized && this.isMemberRead(value)) {
        this.ignored.add(value);
        this.insertions.set(value.sourceSpan.end, `: ${value.name}()`);
      }
    });
    super.visitLiteralMap(ast, context);
  }

  override visitBinary(ast: Binary, context: unknown) {
    if (ASSIGNMENT_OPERATORS.includes(ast.operation) && this.isMemberRead(ast.left)) {
      this.ignored.add(ast.left);
      this.report(`'${ast.left.name}' is written in the template, it is a signal now`);
    }
    super.visitBinary(ast, context);
  }

  override visitPropertyRead(ast: PropertyRead, context: unknown) {
    if (!this.ignored.has(ast) && this.isMemberRead(ast)) {
      this.insertions.set(ast.sourceSpan.end, '()');
    }
    super.visitPropertyRead(ast, context);
  }

  private isMemberRead(ast: AST): ast is PropertyRead {
    return (
      ast instanceof PropertyRead &&
      (ast.receiver instanceof ImplicitReceiver || ast.receiver instanceof ThisReceiver) &&
      this.signalMembers.has(ast.name) &&
      !this.isTemplateEntity(ast)
    );
  }
}
