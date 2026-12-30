import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { CheckoutFacade } from 'ish-core/facades/checkout.facade';

@Component({
  selector: 'ish-clear-basket',
  standalone: false,
  templateUrl: './clear-basket.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClearBasketComponent {
  readonly cssClass = input<string>(undefined);

  constructor(private checkoutFacade: CheckoutFacade) {}

  clearBasket() {
    this.checkoutFacade.deleteBasketItems();
  }
}
