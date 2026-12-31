import { ChangeDetectionStrategy, Component, Signal, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';

import { CheckoutFacade } from 'ish-core/facades/checkout.facade';
import { ShoppingFacade } from 'ish-core/facades/shopping.facade';
import { Order } from 'ish-core/models/order/order.model';

/**
 * The Order to Basket Component displays a button that adds the current order to the basket.
 *
 * @example
 * <ish-account-order-to-basket [order]="order" />
 */
@Component({
  selector: 'ish-account-order-to-basket',
  standalone: false,
  templateUrl: './account-order-to-basket.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountOrderToBasketComponent {
  readonly order = input.required<Order>();

  readonly cssClass = input<string>(undefined);

  displaySpinner: Signal<boolean>;
  private initialLoading = true;

  constructor(
    private checkoutFacade: CheckoutFacade,
    private shoppingFacade: ShoppingFacade
  ) {
    this.displaySpinner = toSignal(
      this.checkoutFacade.basketLoading$.pipe(map(loading => loading && !this.initialLoading)),
      { initialValue: false }
    );
  }

  addOrderToBasket() {
    this.initialLoading = false;
    this.order().lineItems.forEach(lineItem => {
      if (!lineItem.isFreeGift) {
        this.shoppingFacade.addProductToBasket(lineItem.productSKU, lineItem.quantity.value);
      }
    });
  }
}
