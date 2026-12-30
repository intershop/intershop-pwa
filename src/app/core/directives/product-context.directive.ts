import { Directive, Input, OnInit, Optional, SkipSelf, input } from '@angular/core';
import { outputFromObservable } from '@angular/core/rxjs-interop';
import { ReplaySubject, combineLatest, debounceTime, distinctUntilChanged, pairwise, startWith } from 'rxjs';

import {
  ProductContext,
  ProductContextDisplayProperties,
  ProductContextFacade,
} from 'ish-core/facades/product-context.facade';
import { ProductCompletenessLevel, SkuQuantityType } from 'ish-core/models/product/product.model';

declare type IdType = number | string;

@Directive({
  selector: '[ishProductContext]',
  standalone: false,
  providers: [ProductContextFacade],
  exportAs: 'ishProductContext',
})
export class ProductContextDirective implements OnInit {
  readonly completeness = input<ProductCompletenessLevel>(ProductCompletenessLevel.List);
  readonly skuChange = outputFromObservable(this.context.select('sku'));
  readonly quantityChange = outputFromObservable(this.context.select('quantity'));

  private propIndex$ = new ReplaySubject<IdType>(1);

  constructor(
    @SkipSelf() @Optional() parentContext: ProductContextFacade,
    private context: ProductContextFacade
  ) {
    if (parentContext) {
      const removeFromParent = (parent: ProductContext['children'], id: IdType) => {
        delete parent[id];
      };

      const addToParent = (parent: ProductContext['children'], id: IdType, childContext: ProductContext) => {
        parent[id] = childContext;
      };

      const isId = (id: IdType): boolean => id !== undefined;

      parentContext.connect(
        'children',
        combineLatest([
          this.propIndex$.pipe(startWith(undefined), distinctUntilChanged(), pairwise()),
          this.context.select().pipe(debounceTime(0)),
        ]),
        (parent, [[prevId, currId], childContext]) => {
          let newChildren: ProductContext['children'];

          // remove previous entry if ID changed
          if (childContext.propagateActive && isId(prevId) && prevId !== currId) {
            newChildren = { ...parent.children };
            removeFromParent(newChildren, prevId);
          }

          // propagate current entry
          if (isId(currId)) {
            newChildren ??= { ...parent.children };
            if (childContext.propagateActive) {
              addToParent(newChildren, currId, childContext);
            } else {
              removeFromParent(newChildren, currId);
            }
          }

          return newChildren ?? parent.children;
        }
      );
    }
  }

  // TODO: Skipped for migration because:
  //  Accessor inputs cannot be migrated as they are too complex.
  @Input()
  set log(log: boolean) {
    this.context.log(log);
  }

  // TODO: Skipped for migration because:
  //  Accessor inputs cannot be migrated as they are too complex.
  @Input()
  set sku(sku: string) {
    this.context.set('sku', () => sku);
  }

  // TODO: Skipped for migration because:
  //  Accessor inputs cannot be migrated as they are too complex.
  @Input()
  set categoryId(categoryId: string) {
    this.context.set('categoryId', () => categoryId);
  }

  // TODO: Skipped for migration because:
  //  Accessor inputs cannot be migrated as they are too complex.
  @Input()
  set quantity(quantity: number) {
    this.context.set('quantity', () => quantity);
  }

  // TODO: Skipped for migration because:
  //  Accessor inputs cannot be migrated as they are too complex.
  @Input()
  set allowZeroQuantity(allowZeroQuantity: boolean) {
    this.context.set('allowZeroQuantity', () => allowZeroQuantity);
  }

  // TODO: Skipped for migration because:
  //  Accessor inputs cannot be migrated as they are too complex.
  @Input()
  set propagateActive(propagateActive: boolean) {
    this.context.set('propagateActive', () => propagateActive);
  }

  // TODO: Skipped for migration because:
  //  Accessor inputs cannot be migrated as they are too complex.
  @Input()
  set propagateIndex(index: number | string) {
    this.propIndex$.next(index);
  }

  // TODO: Skipped for migration because:
  //  Accessor inputs cannot be migrated as they are too complex.
  @Input()
  set parts(parts: SkuQuantityType[]) {
    this.context.set('parts', () => parts);
  }

  // TODO: Skipped for migration because:
  //  Accessor inputs cannot be migrated as they are too complex.
  @Input()
  set configuration(config: Partial<ProductContextDisplayProperties>) {
    this.context.config = config;
  }

  ngOnInit() {
    if (this.completeness()) {
      this.context.set('requiredCompletenessLevel', () => this.completeness());
    }
  }
}
