import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { Observable, map, shareReplay } from 'rxjs';

import { ProductContextFacade } from 'ish-core/facades/product-context.facade';
import { AttributeGroupTypes, GeoAttributes } from 'ish-core/models/attribute-group/attribute-group.types';
import { AttributeHelper } from 'ish-core/models/attribute/attribute.helper';
import { Attribute } from 'ish-core/models/attribute/attribute.model';
import { ProductHelper } from 'ish-core/models/product/product.helper';
import { GenerateLazyComponent } from 'ish-core/utils/module-loader/generate-lazy-component.decorator';

import { GeoHelper } from '../../models/geo/geo.helper';
import { FaqEntry, SchemaHowTo } from '../../models/geo/geo.model';

type ProductGeoType = 'faq' | 'howto';

@Component({
  selector: 'ish-product-geo',
  standalone: false,
  templateUrl: './product-geo.component.html',
  styleUrls: ['./product-geo.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
@GenerateLazyComponent()
export class ProductGeoComponent implements OnInit {
  readonly type = input.required<ProductGeoType>();

  faq$: Observable<FaqEntry[]>;
  howTo$: Observable<SchemaHowTo | undefined>;

  private context = inject(ProductContextFacade);

  ngOnInit() {
    const type = this.type();
    if (type === 'faq') {
      this.faq$ = this.context.select('product').pipe(
        map(
          product =>
            ProductHelper.getAttributesOfGroup(product, AttributeGroupTypes.ProductGeoAttributes) as Attribute<string>[]
        ),
        map(geo => AttributeHelper.getAttributeByAttributeName(geo, GeoAttributes.GeoFaq)?.value as string),
        map(geoFaq => GeoHelper.parseFaq(geoFaq)),
        shareReplay(1)
      );
    } else if (type === 'howto') {
      this.howTo$ = this.context.select('product').pipe(
        map(
          product =>
            ProductHelper.getAttributesOfGroup(product, AttributeGroupTypes.ProductGeoAttributes) as Attribute<string>[]
        ),
        map(geo => AttributeHelper.getAttributeByAttributeName(geo, GeoAttributes.GeoHowTo)?.value as string),
        map(geoHowTo => GeoHelper.parseGeoAttribute<SchemaHowTo>(geoHowTo)),
        shareReplay(1)
      );
    }
  }
}
