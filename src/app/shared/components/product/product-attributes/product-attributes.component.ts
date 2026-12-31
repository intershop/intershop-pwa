import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { ProductView } from 'ish-core/models/product-view/product-view.model';

@Component({
  selector: 'ish-product-attributes',
  standalone: false,
  templateUrl: './product-attributes.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductAttributesComponent {
  readonly product = input.required<ProductView>();
  readonly multipleValuesSeparator = input(', ');
}
