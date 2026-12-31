import { ChangeDetectionStrategy, Component, DestroyRef, OnChanges, SimpleChanges, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { isEqual } from 'lodash-es';
import { Subscription } from 'rxjs';

import { CheckoutFacade } from 'ish-core/facades/checkout.facade';
import { ProductContextFacade } from 'ish-core/facades/product-context.facade';
import { LineItemUpdate } from 'ish-core/models/line-item-update/line-item-update.model';
import { LineItemView } from 'ish-core/models/line-item/line-item.model';
import { OrderLineItem } from 'ish-core/models/order/order.model';

@Component({
  selector: 'ish-line-item-list-element',
  standalone: false,
  templateUrl: './line-item-list-element.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LineItemListElementComponent implements OnChanges {
  readonly pli = input.required<Partial<LineItemView & OrderLineItem>>();
  readonly editable = input(true);
  readonly lineItemViewType = input<'availability' | 'simple'>(undefined);

  private updateSubscription: Subscription;
  private destroyRef = inject(DestroyRef);

  constructor(
    private context: ProductContextFacade,
    private checkoutFacade: CheckoutFacade
  ) {}

  ngOnChanges(changes: SimpleChanges<LineItemListElementComponent>): void {
    if (changes.pli) {
      if (this.updateSubscription) {
        // eslint-disable-next-line no-restricted-properties
        this.updateSubscription.unsubscribe();
      }

      this.updateSubscription = this.context
        .validDebouncedQuantityUpdate$()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(quantity => {
          this.checkoutFacade.updateBasketItem({ itemId: this.pli().id, quantity });
        });
    }
  }

  get oldPrice() {
    const pli = this.pli();
    return isEqual(pli.singleBasePrice, pli.undiscountedSingleBasePrice) ? undefined : pli.undiscountedSingleBasePrice;
  }

  onUpdateItem(update: LineItemUpdate) {
    this.checkoutFacade.updateBasketItem(update);
  }

  onDeleteItem(itemId: string) {
    this.checkoutFacade.deleteBasketItem(itemId);
  }
}
