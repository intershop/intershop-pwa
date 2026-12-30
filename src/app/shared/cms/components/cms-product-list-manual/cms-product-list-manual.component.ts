import { ChangeDetectionStrategy, Component, OnChanges, input } from '@angular/core';

import { ContentPageletView } from 'ish-core/models/content-view/content-view.model';
import { CMSComponent } from 'ish-shared/cms/models/cms-component/cms-component.model';

@Component({
  selector: 'ish-cms-product-list-manual',
  standalone: false,
  templateUrl: './cms-product-list-manual.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CMSProductListManualComponent implements CMSComponent, OnChanges {
  readonly pagelet = input.required<ContentPageletView>();

  productSKUs: string[] = [];

  ngOnChanges() {
    const pagelet = this.pagelet();
    this.productSKUs = pagelet.hasParam('Products')
      ? pagelet.configParam<string[]>('Products').map(product => product.split('@')[0])
      : [];
  }
}
