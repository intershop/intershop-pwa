import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Order } from 'ish-core/models/order/order.model';

/**
 * The Order Page Component displays the details of an order.
 *
 * @example
 * <ish-order-page [order]="order" />
 */
@Component({
  selector: 'ish-account-order',
  standalone: false,
  templateUrl: './account-order.component.html',
  styleUrls: ['./account-order.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountOrderComponent {
  readonly order = input.required<Order>();

  hasCustomFields(): boolean {
    const order = this.order();
    return order?.customFields && Object.keys(order.customFields).length > 0;
  }
}
