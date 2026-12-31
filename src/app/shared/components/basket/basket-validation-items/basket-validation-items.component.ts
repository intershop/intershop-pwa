import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { LineItemView } from 'ish-core/models/line-item/line-item.model';

/**
 * Displays the basket validation result items, e.g. items that cannot be shipped to the basket shipping address.
 *
 * @example
 * <ish-basket-validation-items [lineItems]="undeliverableItems" (deleteItem)="deleteItem($event)" />
 */
@Component({
  selector: 'ish-basket-validation-items',
  standalone: false,
  templateUrl: './basket-validation-items.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BasketValidationItemsComponent {
  readonly lineItems = input.required<LineItemView[]>();
  readonly deleteItem = output<string>();

  /**
   * Throws deleteItem event when delete button was clicked.
   *
   * @param itemId The id of the item that should be deleted.
   */
  onDeleteItem(itemId: string) {
    this.deleteItem.emit(itemId);
  }
}
