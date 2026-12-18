import { AttributeHelper } from 'ish-core/models/attribute/attribute.helper';

import { SuggestionData } from './suggestions.interface';
import { Suggestions } from './suggestions.model';

export class SuggestionsMapper {
  static fromData(suggestTerms: SuggestionData[]): Suggestions {
    return {
      keywords: SuggestionsMapper.mapKeywords(suggestTerms),
      brands: SuggestionsMapper.mapBrands(suggestTerms),
      categories: SuggestionsMapper.mapCategories(suggestTerms),
      products: SuggestionsMapper.mapProducts(suggestTerms),
    };
  }

  private static mapKeywords(suggestTerms: SuggestionData[]) {
    return suggestTerms
      .filter(term => term.suggestType !== 'product' && term.suggestType !== 'category' && term.suggestType !== 'brand')
      .map(term => {
        if (term.suggestType === 'content') {
          if (!term.reference) {
            throw new Error('cannot map suggested content without page reference');
          }
          return { keyword: term.term, contentPageId: term.reference };
        }
        return { keyword: term.term };
      });
  }

  private static mapBrands(suggestTerms: SuggestionData[]) {
    return suggestTerms
      .filter(term => term.suggestType === 'brand')
      .map(term => ({ brandName: term.term, totalCount: term.hitCount }));
  }

  private static mapCategories(suggestTerms: SuggestionData[]) {
    return suggestTerms.flatMap(term => {
      if (term.suggestType !== 'category') {
        return [];
      }
      if (!term.reference) {
        throw new Error('cannot map suggested category without reference');
      }
      return [term.reference];
    });
  }

  private static mapProducts(suggestTerms: SuggestionData[]) {
    return suggestTerms.flatMap(term => {
      if (term.suggestType !== 'product' || !term.product) {
        return [];
      }

      const sku = AttributeHelper.getAttributeValueByAttributeName<unknown>(term.product.attributes, 'sku');
      if (typeof sku !== 'string' || !sku) {
        throw new Error('cannot map suggested product without SKU');
      }
      return [sku];
    });
  }
}
