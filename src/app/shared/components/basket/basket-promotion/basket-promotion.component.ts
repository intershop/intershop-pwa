import { ChangeDetectionStrategy, Component, OnChanges, input } from '@angular/core';
import { Observable } from 'rxjs';

import { ShoppingFacade } from 'ish-core/facades/shopping.facade';
import { BasketRebate } from 'ish-core/models/basket-rebate/basket-rebate.model';
import { Promotion } from 'ish-core/models/promotion/promotion.model';

@Component({
  selector: 'ish-basket-promotion',
  standalone: false,
  templateUrl: './basket-promotion.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BasketPromotionComponent implements OnChanges {
  readonly rebate = input.required<BasketRebate>();

  promotion$: Observable<Promotion>;

  constructor(private shoppingFacade: ShoppingFacade) {}

  ngOnChanges() {
    const rebate = this.rebate();
    if (rebate?.promotionId) {
      this.promotion$ = this.shoppingFacade.promotion$(rebate.promotionId);
    }
  }
}
