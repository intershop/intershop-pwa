import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Order } from 'ish-core/models/order/order.model';

export type OrderColumnsType =
  'buyer' | 'creationDate' | 'destination' | 'lineItems' | 'orderNo' | 'orderNoWithLink' | 'orderTotal' | 'status';

/**
 * The Order List Component displays the orders provided as input parameter.
 *
 * @example
 * <ish-order-list
 *   [columnsToDisplay]="['creationDate', 'orderNoWithLink', 'lineItems', 'status', 'orderTotal']"
 *   [loading]="loading$ | async"
 *   [orders]="orders$ | async"
 * />
 */
@Component({
  selector: 'ish-order-list',
  standalone: false,
  templateUrl: './order-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderListComponent {
  /**
   * The columns to be displayed.
   */
  readonly columnsToDisplay = input.required<OrderColumnsType[]>();

  /**
   * The orders to be displayed.
   */
  readonly orders = input.required<Partial<Order>[]>();

  readonly noOrdersMessageKey = input('account.orderlist.no_orders_message');

  readonly loading = input<boolean>(undefined);
}
