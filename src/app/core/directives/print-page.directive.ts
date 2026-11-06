import { DOCUMENT } from '@angular/common';
import { Directive, inject } from '@angular/core';

/**
 * Opens the browser print dialog when the host element is clicked.
 * CSP-compliant replacement for 'javascript:window.print()' links.
 *
 * @example
 * <a ishPrintPage role="button" tabindex="0">Print</a>
 */
@Directive({
  selector: '[ishPrintPage]',
  standalone: false,
  host: { '(click)': 'onClick($event)', '(keydown.enter)': 'onClick($event)', '(keydown.space)': 'onClick($event)' },
})
export class PrintPageDirective {
  private document = inject(DOCUMENT);

  onClick(event: Event) {
    event.preventDefault();
    this.document.defaultView?.print();
  }
}
