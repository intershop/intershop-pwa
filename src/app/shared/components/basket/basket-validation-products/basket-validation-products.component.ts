import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { PriceItem } from 'ish-core/models/price-item/price-item.model';

/**
 * Displays the products that are not valid any more after basket validation and that has been removed from basket
 *
 * @example
 * <ish-basket-validation-products [items]="removedItems" />
 */
@Component({
  selector: 'ish-basket-validation-products',
  standalone: false,
  templateUrl: './basket-validation-products.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BasketValidationProductsComponent {
  readonly items = input.required<
    {
      message: string;
      productSKU: string;
      price: PriceItem;
    }[]
  >();
}
