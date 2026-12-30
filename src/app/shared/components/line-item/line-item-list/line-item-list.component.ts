import { ChangeDetectionStrategy, Component, OnChanges, SimpleChanges, input } from '@angular/core';

import { LineItemView } from 'ish-core/models/line-item/line-item.model';
import { OrderLineItem } from 'ish-core/models/order/order.model';
import { Price } from 'ish-core/models/price/price.model';

/**
 * The Line Item List Component displays line items of orders and baskets.
 * It provides optional delete and edit functionality
 * It provides optional lineItemView (string 'simple')
 * It provides optional total cost output
 *
 * @example
 * <ish-line-item-list
 *   lineItemViewType="simple"  // simple = no edit-button, inventory, shipment
 *   [editable]="editable"
 *   [lineItems]="lineItems"
 *   [total]="total"
 * />
 */
@Component({
  selector: 'ish-line-item-list',
  standalone: false,
  templateUrl: './line-item-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LineItemListComponent implements OnChanges {
  readonly lineItems = input.required<Partial<LineItemView & OrderLineItem>[]>();
  readonly editable = input(true);
  readonly total = input<Price>(undefined);
  readonly lineItemViewType = input<'availability' | 'simple'>(undefined);
  /**
   * If pageSize > 0 only <pageSize> items are shown at once and a paging bar is shown below the line item list.
   */
  readonly pageSize = input(25);

  currentPage = 1;
  displayItems: Partial<LineItemView & OrderLineItem>[] = [];

  ngOnChanges(c: SimpleChanges<LineItemListComponent>) {
    if (c.lineItems) {
      this.goToPage(this.currentPage);
    }
  }

  get showPagingBar() {
    const pageSize = this.pageSize();
    return pageSize && this.lineItems()?.length > pageSize;
  }

  /**
   * Refresh items to display after changing the current page
   *
   * @param page current page
   */
  goToPage(page: number) {
    this.currentPage = page;

    const pageSize = this.pageSize();
    this.displayItems = pageSize ? this.lineItems().slice((page - 1) * pageSize, page * pageSize) : this.lineItems();
  }
}
