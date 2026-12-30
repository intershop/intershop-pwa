import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Inject, OnInit, Optional, input } from '@angular/core';
import { QueryParamsHandling, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Observable, combineLatest, of } from 'rxjs';
import { map } from 'rxjs/operators';

import { ProductContextFacade } from 'ish-core/facades/product-context.facade';
import { Image, ImageLoading } from 'ish-core/models/image/image.model';

/**
 * The Product Image Component renders the product image
 * for the given imageType and imageView or the according defaults.
 *
 * @example
 * <ish-product-image imageType="M" [link]="true" />
 */
@Component({
  selector: 'ish-product-image',
  imports: [CommonModule, RouterLink, TranslatePipe],
  templateUrl: './product-image.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductImageComponent implements OnInit {
  /**
   * The image type (size), i.e. 'S' for the small image.
   */
  readonly imageType = input.required<string>();
  /**
   * The image view, e.g. 'front', 'back'.
   */
  readonly imageView = input<string>(undefined);
  /**
   * If true, a product link is generated around the component or the given link target is taken
   */
  readonly link = input(false);
  readonly linkTarget = input<string>(undefined);

  readonly queryParamsHandling = input<QueryParamsHandling>('');
  /**
   * A custom alt text for the img tag.
   */
  readonly altText = input<string>(undefined);
  /**
   * The image loading strategy.
   */
  readonly loading = input<ImageLoading>('lazy');

  productURL$: Observable<string>;
  productImage$: Observable<Image>;
  defaultAltText$: Observable<string>;

  computedQueryParamsHandling: QueryParamsHandling;

  constructor(
    private translateService: TranslateService,
    private context: ProductContextFacade,
    @Optional() @Inject('PRODUCT_QUERY_PARAMS_HANDLING') private queryParamsHandlingInjector: QueryParamsHandling
  ) {}

  ngOnInit() {
    this.productURL$ = this.context.select('productURL');
    this.productImage$ = this.context.getProductImage$(this.imageType(), this.imageView());

    const imageView = this.imageView();
    this.defaultAltText$ = combineLatest([
      this.context.select('product').pipe(map(product => product?.name || product?.sku || '')),
      this.translateService.get('product.image.text.alttext'),
      of(imageView && `${imageView} ${this.imageType()}`),
    ]).pipe(map(parts => parts.filter(x => !!x).join(' ')));

    this.computedQueryParamsHandling = this.queryParamsHandlingInjector ?? this.queryParamsHandling();
  }
}
