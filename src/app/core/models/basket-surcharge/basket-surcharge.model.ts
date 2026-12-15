import { PriceItem } from 'ish-core/models/price-item/price-item.model';

export interface BasketSurcharge {
  amount: PriceItem;
  description?: string;
  displayName?: string;
}
