import { ChangeDetectionStrategy, Component, OnInit, input } from '@angular/core';
import { Observable } from 'rxjs';

import { ShoppingFacade } from 'ish-core/facades/shopping.facade';
import { ViewType } from 'ish-core/models/viewtype/viewtype.types';

/**
 * The Product List Component displays a list of products.
 *
 * @example
 * <ish-product-list
 *               [categoryId]="selectedCategoryId$ | async"
 *               [products]="products$ | async"
 *               [viewType]="viewType$ | async"
 * />
 */
@Component({
  selector: 'ish-product-list',
  standalone: false,
  templateUrl: './product-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductListComponent implements OnInit {
  readonly products = input.required<string[]>();
  readonly categoryId = input<string>(undefined);
  readonly viewType = input<ViewType>('grid');

  listingLoading$: Observable<boolean>;

  constructor(private shoppingFacade: ShoppingFacade) {}

  ngOnInit(): void {
    this.listingLoading$ = this.shoppingFacade.productListingLoading$;
  }

  get isList() {
    return this.viewType() === 'list';
  }

  get isGrid() {
    return !this.isList;
  }
}
