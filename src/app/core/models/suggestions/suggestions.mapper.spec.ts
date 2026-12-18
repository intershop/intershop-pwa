import { SuggestionsMapper } from './suggestions.mapper';

describe('Suggestions Mapper', () => {
  describe('fromData', () => {
    it('should exclude products, categories, and brands from keywords', () => {
      expect(
        SuggestionsMapper.fromData([
          {
            term: 'first',
            suggestType: 'product',
            product: {
              attributes: [
                { name: 'other', value: 'ignored' },
                { name: 'sku', value: 'sku-1' },
              ],
            },
          },
          { term: 'keyword only' },
          { term: '/Cameras/Webcams', suggestType: 'category', reference: '577@catalog' },
          { term: 'Acer', suggestType: 'brand', hitCount: 13 },
          { term: 'second', suggestType: 'product', product: { attributes: [{ name: 'sku', value: 'sku-2' }] } },
        ])
      ).toEqual({
        keywords: [{ keyword: 'keyword only' }],
        brands: [{ brandName: 'Acer', totalCount: 13 }],
        categories: ['577@catalog'],
        products: ['sku-1', 'sku-2'],
      });
    });

    it('should ignore product data for suggestions without the product type', () => {
      expect(
        SuggestionsMapper.fromData([
          { term: 'brand', suggestType: 'brand', product: { attributes: [{ name: 'sku', value: 'brand-sku' }] } },
          { term: 'unspecified', product: { attributes: [] } },
          { term: 'product without data', suggestType: 'product' },
        ])
      ).toEqual({
        keywords: [{ keyword: 'unspecified' }],
        brands: [{ brandName: 'brand', totalCount: undefined }],
        categories: [],
        products: [],
      });
    });

    it('should map only brand suggestions with their hit counts', () => {
      expect(
        SuggestionsMapper.fromData([
          { term: 'Acer', suggestType: 'brand', hitCount: 13 },
          { term: 'Other', hitCount: 7 },
          { term: 'Empty', suggestType: 'brand', hitCount: 0 },
        ]).brands
      ).toEqual([
        { brandName: 'Acer', totalCount: 13 },
        { brandName: 'Empty', totalCount: 0 },
      ]);
    });

    it('should map category references in response order', () => {
      expect(
        SuggestionsMapper.fromData([
          { term: '/Cameras/Webcams', suggestType: 'category', reference: '577@catalog' },
          { term: 'Brand', suggestType: 'brand', reference: 'not-a-category' },
          { term: '/Cameras/Lenses', suggestType: 'category', reference: '578@catalog' },
        ]).categories
      ).toEqual(['577@catalog', '578@catalog']);
    });

    it('should map content suggestions to page links without changing keyword order', () => {
      expect(
        SuggestionsMapper.fromData([
          { term: 'Ordering' },
          {
            term: 'Ordering, Shipping and Payment',
            suggestType: 'content',
            reference: 'page.helpdesk.orderingShippingPayment',
          },
          { term: 'Payment' },
        ]).keywords
      ).toEqual([
        { keyword: 'Ordering' },
        { keyword: 'Ordering, Shipping and Payment', contentPageId: 'page.helpdesk.orderingShippingPayment' },
        { keyword: 'Payment' },
      ]);
    });

    it('should reject content without a page reference', () => {
      expect(() => SuggestionsMapper.fromData([{ term: 'Ordering', suggestType: 'content' }])).toThrow(
        'cannot map suggested content without page reference'
      );
    });

    it('should reject a category without a reference', () => {
      expect(() => SuggestionsMapper.fromData([{ term: '/Cameras', suggestType: 'category' }])).toThrow(
        'cannot map suggested category without reference'
      );
    });

    it('should return empty arrays for an empty response', () => {
      expect(SuggestionsMapper.fromData([])).toEqual({ keywords: [], brands: [], categories: [], products: [] });
    });

    it('should reject a product without a valid SKU', () => {
      expect(() =>
        SuggestionsMapper.fromData([{ term: 'product', suggestType: 'product', product: { attributes: [] } }])
      ).toThrow('cannot map suggested product without SKU');
    });
  });
});
