import { Directive, ElementRef, OnChanges, Renderer2, SimpleChanges, input } from '@angular/core';

/**
 * Directive to handle PayPal card field error display.
 * Toggles visibility of error messages and adds validation styling to labels.
 *
 * @example
 * <div id="my-label">Label</div>
 * <small [ishPaypalError]="hasError" labelId="my-label">Error message</small>
 */
@Directive({
  selector: '[ishPaypalError]',
  standalone: false,
})
export class PaypalErrorDirective implements OnChanges {
  /** When true, shows the error message and marks the label as invalid */
  readonly hasError = input(false, { alias: 'ishPaypalError' });

  /** ID of the associated label element to toggle validation-error class */
  readonly labelId = input.required<string>();

  constructor(
    private elementRef: ElementRef<HTMLElement>,
    private renderer: Renderer2
  ) {}

  ngOnChanges(changes: SimpleChanges<PaypalErrorDirective>): void {
    if (changes.hasError) {
      this.updateErrorState(this.hasError());
    }
  }

  /**
   * Updates the error visibility and label styling based on error state.
   */
  private updateErrorState(showError: boolean): void {
    const errorElement = this.elementRef.nativeElement;
    const labelId = this.labelId();
    const labelElement = labelId ? document.getElementById(labelId) : undefined;

    if (showError) {
      this.renderer.removeClass(errorElement, 'hide-validation-error');
      if (labelElement) {
        this.renderer.addClass(labelElement, 'validation-error');
      }
    } else {
      this.renderer.addClass(errorElement, 'hide-validation-error');
      if (labelElement) {
        this.renderer.removeClass(labelElement, 'validation-error');
      }
    }
  }
}
