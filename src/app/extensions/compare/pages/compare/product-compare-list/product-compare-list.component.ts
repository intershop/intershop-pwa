import { ChangeDetectionStrategy, Component, OnInit, input } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { Observable, combineLatest } from 'rxjs';
import { map, switchMap, tap } from 'rxjs/operators';

import { ShoppingFacade } from 'ish-core/facades/shopping.facade';
import { AttributeHelper } from 'ish-core/models/attribute/attribute.helper';
import { ProductView } from 'ish-core/models/product-view/product-view.model';
import { ProductCompletenessLevel, ProductHelper } from 'ish-core/models/product/product.model';

import { CompareFacade } from '../../../facades/compare.facade';

/**
 * The Product Compare List Component
 *
 * Displays a table of products to be compared with paging handled by the {@link ProductComparePagingComponent}.
 *
 * @example
 * <ish-product-compare-list [compareProducts]="compareProducts$ | async" />
 */
@Component({
  selector: 'ish-product-compare-list',
  standalone: false,
  templateUrl: './product-compare-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductCompareListComponent implements OnInit {
  /**
   * The list of products to compare
   */
  readonly compareProducts = input<string[]>();

  /**
   * The maximum number of products to be compared on one page
   */
  readonly itemsPerPage = input(3);

  private compareProductSKUs$ = toObservable(this.compareProducts);
  compareProducts$: Observable<ProductView[]>;
  commonAttributeNames$: Observable<string[]>;

  currentPage = 1;

  getAttributeByAttributeName = AttributeHelper.getAttributeByAttributeName;

  getProductWithoutCommonAttributes = ProductHelper.getProductWithoutCommonAttributes;

  constructor(
    private shoppingFacade: ShoppingFacade,
    private compareFacade: CompareFacade
  ) {}

  ngOnInit() {
    this.compareProducts$ = this.compareProductSKUs$.pipe(
      tap(skus => {
        // decrease the current page value if the current page would be empty because of removing a product from compare
        if ((this.currentPage - 1) * this.itemsPerPage() >= skus.length) {
          this.currentPage = this.currentPage - 1;
        }
      }),
      switchMap(skus =>
        combineLatest(skus.map(sku => this.shoppingFacade.product$(sku, ProductCompletenessLevel.Detail)))
      )
    );
    this.commonAttributeNames$ = this.compareProducts$.pipe(map(ProductHelper.getCommonAttributeNames));
  }

  /**
   * Changes the current page and sets the according compare products to be visible.
   *
   * @param pageNumber The page number to set the current page to
   */
  changeCurrentPage(pageNumber: number) {
    this.currentPage = pageNumber;
  }

  get start(): number {
    return (this.currentPage - 1) * this.itemsPerPage();
  }

  get end(): number {
    return this.currentPage * this.itemsPerPage();
  }

  /**
   * Remove the product with the given SKU from the compare list.
   *
   * @param sku The SKU of the product to remove
   */
  removeFromCompare(sku: string) {
    this.compareFacade.removeProductFromCompare(sku);
  }
}
