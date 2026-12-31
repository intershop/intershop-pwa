import { ChangeDetectionStrategy, Component, OnInit, input } from '@angular/core';
import { Observable, map, shareReplay, startWith } from 'rxjs';

import { ProductContextFacade } from 'ish-core/facades/product-context.facade';
import { SupplierStock } from 'ish-core/models/product-inventory/product-inventory.model';

enum StockLevel {
  low = 1,
  medium = 50,
  high = 100,
}

@Component({
  selector: 'ish-product-inventory',
  standalone: false,
  templateUrl: './product-inventory.component.html',
  styleUrls: ['./product-inventory.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductInventoryComponent implements OnInit {
  readonly displayType = input<'default' | 'extended'>('default');

  visible$: Observable<boolean>;
  available$: Observable<boolean>;
  availableStock$: Observable<number>;
  supplierStock$: Observable<SupplierStock[]>;

  constructor(private context: ProductContextFacade) {}

  ngOnInit() {
    this.visible$ = this.context.select('displayProperties', 'inventory');
    this.available$ = this.context.select('inventory', 'inStock').pipe(startWith(true), shareReplay(1));
    this.availableStock$ = this.context
      .select('inventory', 'availableStock')
      .pipe(map(stock => (stock > 0 ? stock : 0)));
    if (this.displayType() === 'extended') {
      this.supplierStock$ = this.context
        .select('inventory', 'supplierStock')
        .pipe(map(stocks => [...(stocks ?? [])].sort((a, b) => a.displayName.localeCompare(b.displayName))));
    }
  }

  getStockLevel(count?: number): string {
    return count >= StockLevel.high
      ? 'high'
      : count >= StockLevel.medium
        ? 'medium'
        : count >= StockLevel.low
          ? 'low'
          : 'none';
  }
}
