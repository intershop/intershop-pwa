import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { VariationOptionGroup } from 'ish-core/models/product-variation/variation-option-group.model';

@Component({
  selector: 'ish-product-variation-select-swatch',
  standalone: false,
  templateUrl: './product-variation-select-swatch.component.html',
  styleUrls: ['./product-variation-select-swatch.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductVariationSelectSwatchComponent {
  readonly group = input.required<VariationOptionGroup>();

  readonly changeOption = output<{
    group: string;
    value: string;
  }>();

  optionChange(group: string, value: string) {
    this.changeOption.emit({ group, value });
  }
}
