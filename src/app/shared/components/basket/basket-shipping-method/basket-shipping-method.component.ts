import { ChangeDetectionStrategy, Component, OnChanges, input } from '@angular/core';
import { Requisition } from 'requisition-management';

import { Basket } from 'ish-core/models/basket/basket.model';
import { Order } from 'ish-core/models/order/order.model';

@Component({
  selector: 'ish-basket-shipping-method',
  standalone: false,
  templateUrl: './basket-shipping-method.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BasketShippingMethodComponent implements OnChanges {
  readonly data = input.required<Basket | Order | Requisition>();

  desiredDeliveryDate: string;

  ngOnChanges(): void {
    this.desiredDeliveryDate = this.data().attributes?.find(attr => attr.name === 'desiredDeliveryDate')
      ?.value as string;
  }
}
