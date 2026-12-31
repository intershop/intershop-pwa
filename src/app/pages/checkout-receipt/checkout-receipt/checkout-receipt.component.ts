import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Basket } from 'ish-core/models/basket/basket.model';
import { Order } from 'ish-core/models/order/order.model';
import { RecurringOrder } from 'ish-core/models/recurring-order/recurring-order.model';

@Component({
  selector: 'ish-checkout-receipt',
  standalone: false,
  templateUrl: './checkout-receipt.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckoutReceiptComponent {
  readonly order = input.required<Basket | Order | RecurringOrder>();

  hasCustomFields(): boolean {
    const order = this.order();
    return order?.customFields && Object.keys(order.customFields).length > 0;
  }
}
