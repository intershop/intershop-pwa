import { ChangeDetectionStrategy, ChangeDetectorRef, Component, effect, untracked, viewChildren } from '@angular/core';
import { FieldArrayType } from '@ngx-formly/core';
import { debounceTime } from 'rxjs/operators';

import { ProductContextDirective } from 'ish-core/directives/product-context.directive';
import { ProductContextFacade } from 'ish-core/facades/product-context.facade';

/**
 * The Quick Order Repeat Component provides a formly field element, which displays a field array of n elements depending on the according model.
 * Each line displays a form field for the sku and for the according quantity.
 * The component handles adding and removing of elements to the according formly model.
 * The component controls the product contexts for a proper behavior between entered product sku and its quantity field.
 */
@Component({
  selector: 'ish-quickorder-repeat-field',
  standalone: false,
  templateUrl: './quickorder-repeat-field.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuickorderRepeatFieldComponent extends FieldArrayType {
  private readonly contexts = viewChildren(ProductContextDirective, { read: ProductContextFacade });

  constructor(private cdRef: ChangeDetectorRef) {
    super();
    // wire up the product contexts whenever rows are rendered or removed
    effect(() => {
      const contexts = this.contexts();
      untracked(() => this.updateContexts(contexts));
    });
  }

  addMultipleRows(rows: number) {
    for (let i = 0; i < rows; i++) {
      this.add(this.model.length, { sku: '', quantity: 1 });
    }
  }

  removeRow(index: number) {
    this.remove(index);
  }

  /**
   * Set the form control field to the according product context and handle its behavior.
   */
  private updateContexts(contexts: readonly ProductContextFacade[]) {
    contexts.forEach((context, index) => {
      const field = this.field.fieldGroup[index].fieldGroup[0];

      // only wire up rows that are not connected yet to avoid duplicate subscriptions
      if (field.props.productContext === context) {
        return;
      }

      // expose the product context to the field so its configured validators can access it
      field.props.productContext = context;
      context.connect('sku', field.formControl.valueChanges.pipe(debounceTime(500)));
    });
    this.cdRef.markForCheck();
  }
}
