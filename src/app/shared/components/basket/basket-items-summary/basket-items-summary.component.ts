import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { BasketView } from 'ish-core/models/basket/basket.model';

@Component({
  selector: 'ish-basket-items-summary',
  standalone: false,
  templateUrl: './basket-items-summary.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BasketItemsSummaryComponent {
  readonly basket = input.required<BasketView>();

  // visible-for-testing
  isCollapsed = true;
  private collapsedItemsCount = 3;

  toggleCollapse() {
    this.isCollapsed = !this.isCollapsed;
  }

  /**
   * the first (collapsedItemsCount) items are always visible, the other ones only if the summary list is expanded
   */
  isItemVisible(index: number): boolean {
    return index < this.collapsedItemsCount || !this.isCollapsed;
  }

  /**
   * the show all link is visible if the list is collapsed and there are more items to show
   */
  isShowAllLinkVisible(): boolean {
    return this.basket().lineItems.length > this.collapsedItemsCount && this.isCollapsed;
  }

  /**
   * the hide link is visible if the list is expanded and there are more items than collapsedItemsCount
   */
  isHideLinkVisible(): boolean {
    return this.basket().lineItems.length > this.collapsedItemsCount && !this.isCollapsed;
  }
}
