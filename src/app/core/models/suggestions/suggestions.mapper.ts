import { AttributeHelper } from 'ish-core/models/attribute/attribute.helper';

import { SuggestionData } from './suggestions.interface';
import { Suggestions } from './suggestions.model';

export class SuggestionsMapper {
  static fromData(suggestTerms: SuggestionData[]): Suggestions {
    return {
      keywords: suggestTerms
        .filter(
          term => term.suggestType !== 'product' && term.suggestType !== 'category' && term.suggestType !== 'brand'
        )
        .map(term => ({
          keyword: term.term,
        })),
      brands: suggestTerms
        .filter(term => term.suggestType === 'brand')
        .map(term => ({ brandName: term.term, totalCount: term.hitCount })),
      categories: suggestTerms.flatMap(term => {
        if (term.suggestType !== 'category') {
          return [];
        }
        if (!term.reference) {
          throw new Error('cannot map suggested category without reference');
        }
        return [term.reference];
      }),
      products: suggestTerms.flatMap(term => {
        if (term.suggestType !== 'product' || !term.product) {
          return [];
        }

        const sku = AttributeHelper.getAttributeValueByAttributeName<unknown>(term.product.attributes, 'sku');
        if (typeof sku !== 'string' || !sku) {
          throw new Error('cannot map suggested product without SKU');
        }
        return [sku];
      }),
    };
  }
}
