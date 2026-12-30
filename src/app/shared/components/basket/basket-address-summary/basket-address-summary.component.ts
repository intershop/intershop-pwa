import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Basket } from 'ish-core/models/basket/basket.model';

@Component({
  selector: 'ish-basket-address-summary',
  standalone: false,
  templateUrl: './basket-address-summary.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BasketAddressSummaryComponent {
  readonly basket = input.required<Basket>();
}
