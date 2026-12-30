import { ChangeDetectionStrategy, Component, OnInit, input } from '@angular/core';
import { Observable } from 'rxjs';

import { ProductContextFacade } from 'ish-core/facades/product-context.facade';

@Component({
  selector: 'ish-product-quantity-label',
  standalone: false,
  templateUrl: './product-quantity-label.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductQuantityLabelComponent implements OnInit {
  readonly for = input('');
  readonly translationKey = input('product.quantity.label');

  visible$: Observable<boolean>;

  constructor(private context: ProductContextFacade) {}

  ngOnInit() {
    this.visible$ = this.context.select('displayProperties', 'quantity');
  }
}
