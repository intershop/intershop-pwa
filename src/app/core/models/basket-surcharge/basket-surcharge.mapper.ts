import { PriceItemMapper } from 'ish-core/models/price-item/price-item.mapper';

import { BasketSurchargeData } from './basket-surcharge.interface';
import { BasketSurcharge } from './basket-surcharge.model';

export class BasketSurchargeMapper {
  static fromData(data: BasketSurchargeData): BasketSurcharge {
    return {
      amount: PriceItemMapper.fromPriceItem(data.amount),
      description: data.description,
      displayName: data.name,
    };
  }
}
