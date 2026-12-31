import { ChangeDetectionStrategy, Component, Inject, OnInit, Optional, input } from '@angular/core';
import { QueryParamsHandling } from '@angular/router';
import { Observable } from 'rxjs';

import { ProductContextFacade } from 'ish-core/facades/product-context.facade';

@Component({
  selector: 'ish-product-name',
  standalone: false,
  templateUrl: './product-name.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductNameComponent implements OnInit {
  readonly link = input(true);
  readonly alternate = input<string>(undefined);
  readonly queryParamsHandling = input<QueryParamsHandling>('');

  productName$: Observable<string>;
  productURL$: Observable<string>;
  visible$: Observable<boolean>;

  computedQueryParamsHandling: QueryParamsHandling;

  constructor(
    private context: ProductContextFacade,
    @Optional() @Inject('PRODUCT_QUERY_PARAMS_HANDLING') private queryParamsHandlingInjector: QueryParamsHandling
  ) {}

  ngOnInit() {
    this.productName$ = this.context.select('product', 'name');
    this.productURL$ = this.context.select('productURL');
    this.visible$ = this.context.select('displayProperties', 'name');

    this.computedQueryParamsHandling = this.queryParamsHandlingInjector ?? this.queryParamsHandling();
  }
}
