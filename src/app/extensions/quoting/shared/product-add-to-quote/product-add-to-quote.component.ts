import { ChangeDetectionStrategy, Component, OnInit, input } from '@angular/core';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';

import { ProductContextFacade } from 'ish-core/facades/product-context.facade';
import { ProductHelper } from 'ish-core/models/product/product.model';
import { GenerateLazyComponent } from 'ish-core/utils/module-loader/generate-lazy-component.decorator';

/**
 * The Product Add To Quote Component displays a button which adds a product to a Quote Request.
 * It provides two display types, text and icon.
 */
@Component({
  selector: 'ish-product-add-to-quote',
  standalone: false,
  templateUrl: './product-add-to-quote.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
@GenerateLazyComponent()
export class ProductAddToQuoteComponent implements OnInit {
  readonly displayType = input<'icon' | 'link'>('link');
  readonly cssClass = input<string>(undefined);
  /**
   * hidden for screen readers
   */
  readonly ariaHidden = input(false);

  disabled$: Observable<boolean>;
  visible$: Observable<boolean>;

  constructor(
    private router: Router,
    private context: ProductContextFacade
  ) {}

  ngOnInit() {
    this.disabled$ = this.context.select('hasQuantityError');
    this.visible$ = this.context.select('displayProperties', 'addToQuote');
  }

  addToQuote() {
    const product = this.context.get('product');
    const quantity = ProductHelper.isRetailSet(product) ? 1 : this.context.get('quantity');
    this.router.navigate(['/addProductToQuoteRequest'], {
      queryParams: { sku: this.context.get('sku'), quantity },
    });
  }
}
