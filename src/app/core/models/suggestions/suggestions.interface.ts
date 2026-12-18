import { Attribute } from 'ish-core/models/attribute/attribute.model';

export interface SuggestionData {
  term: string;
  suggestType?: 'brand' | 'category' | 'content' | 'product';
  hitCount?: number;
  reference?: string;
  product?: {
    attributes: Attribute[];
  };
}
