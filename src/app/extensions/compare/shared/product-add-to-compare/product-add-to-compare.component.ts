import { ChangeDetectionStrategy, Component, OnInit, input } from '@angular/core';
import { Observable } from 'rxjs';

import { ProductContextFacade } from 'ish-core/facades/product-context.facade';
import { GenerateLazyComponent } from 'ish-core/utils/module-loader/generate-lazy-component.decorator';

import { CompareFacade } from '../../facades/compare.facade';

/**
 * The Product Add To Compare Component add and remove a product to the compare view.
 */
@Component({
  selector: 'ish-product-add-to-compare',
  standalone: false,
  templateUrl: './product-add-to-compare.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
@GenerateLazyComponent()
export class ProductAddToCompareComponent implements OnInit {
  readonly displayType = input<'button' | 'icon'>('button');
  readonly cssClass = input<string>(undefined);
  /**
   * hidden for screen readers
   */
  readonly ariaHidden = input(false);

  isInCompareList$: Observable<boolean>;
  visible$: Observable<boolean>;

  constructor(
    private context: ProductContextFacade,
    private compareFacade: CompareFacade
  ) {}

  ngOnInit() {
    this.isInCompareList$ = this.compareFacade.inCompareProducts$(this.context.select('sku'));
    this.visible$ = this.context.select('displayProperties', 'addToCompare');
  }

  toggleCompare() {
    this.compareFacade.toggleProductCompare(this.context.get('sku'));
  }
}
