import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { anyString, anything, capture, instance, mock, spy, verify, when } from 'ts-mockito';

import { Category, CategoryCompletenessLevel } from 'ish-core/models/category/category.model';
import { ProductsServiceProvider } from 'ish-core/service-provider/products.service-provider';
import {
  SuggestionsServiceInterface,
  SuggestionsServiceProvider,
} from 'ish-core/service-provider/suggestions.service-provider';
import { CategoriesService } from 'ish-core/services/categories/categories.service';
import { ProductsService } from 'ish-core/services/products/products.service';
import { CoreStoreModule } from 'ish-core/store/core/core-store.module';
import { CustomerStoreModule } from 'ish-core/store/customer/customer-store.module';
import { personalizationStatusDetermined } from 'ish-core/store/customer/user';
import { getCategory, loadCategorySuccess } from 'ish-core/store/shopping/categories';
import { CategoriesEffects } from 'ish-core/store/shopping/categories/categories.effects';
import { loadMoreProducts, setProductListingPageSize } from 'ish-core/store/shopping/product-listing';
import { ProductListingEffects } from 'ish-core/store/shopping/product-listing/product-listing.effects';
import { ShoppingStoreModule } from 'ish-core/store/shopping/shopping-store.module';
import { makeHttpError } from 'ish-core/utils/dev/api-service-utils';
import { StoreWithSnapshots, provideStoreSnapshots } from 'ish-core/utils/dev/ngrx-testing';
import { categoryTree } from 'ish-core/utils/dev/test-data-utils';
import { HttpStatusCodeService } from 'ish-core/utils/http-status-code/http-status-code.service';

import { searchProductsFail, suggestSearch } from './search.actions';
import { SearchEffects } from './search.effects';
import { getSuggestSearchResults } from './search.selectors';

describe('Search Effects', () => {
  let store$: StoreWithSnapshots;
  let effects: SearchEffects;
  let router: Router;
  let productsServiceMock: ProductsService;
  let suggestServiceMock: SuggestionsServiceInterface;
  let categoriesServiceMock: CategoriesService;
  let productsServiceProviderMock: ProductsServiceProvider;
  let suggestionsServiceProviderMock: SuggestionsServiceProvider;
  let httpStatusCodeService: HttpStatusCodeService;

  const suggests = { suggestions: { keywords: [{ keyword: 'Goods' }] } };

  beforeEach(() => {
    suggestServiceMock = mock<SuggestionsServiceInterface>();
    categoriesServiceMock = mock(CategoriesService);
    when(suggestServiceMock.searchSuggestions(anyString())).thenReturn(of(suggests));
    productsServiceMock = mock(ProductsService);
    productsServiceProviderMock = mock(ProductsServiceProvider);
    when(productsServiceProviderMock.get()).thenReturn(instance(productsServiceMock));
    when(productsServiceProviderMock.isSparqueSearchEnabled()).thenReturn(of(false));
    suggestionsServiceProviderMock = mock(SuggestionsServiceProvider);
    when(suggestionsServiceProviderMock.get()).thenReturn(instance(suggestServiceMock));
    const skus = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
    when(productsServiceMock.searchProducts(anything())).thenCall(
      (searchTerm: string, amount: number, _, offset: number) => {
        if (!searchTerm) {
          return throwError(() => makeHttpError({ message: 'ERROR' }));
        } else {
          const currentSlice = skus.slice(offset, amount + offset);
          return of({
            products: currentSlice.map(sku => ({ sku })),
            sortKeys: [],
            total: skus.length,
          });
        }
      }
    );

    TestBed.configureTestingModule({
      imports: [
        CoreStoreModule.forTesting(
          ['router', 'configuration'],
          [CategoriesEffects, ProductListingEffects, SearchEffects]
        ),
        CustomerStoreModule.forTesting('user'),
        ShoppingStoreModule.forTesting('productListing', 'categories', 'search'),
      ],
      providers: [
        { provide: CategoriesService, useFactory: () => instance(categoriesServiceMock) },
        { provide: ProductsServiceProvider, useFactory: () => instance(productsServiceProviderMock) },
        { provide: SuggestionsServiceProvider, useFactory: () => instance(suggestionsServiceProviderMock) },
        provideRouter([
          { path: 'error', children: [] },
          { path: 'home', children: [] },
          { path: 'search/:searchTerm', children: [] },
          { path: ':slug', children: [] },
        ]),
        provideStoreSnapshots(),
      ],
    });

    effects = TestBed.inject(SearchEffects);
    store$ = TestBed.inject(StoreWithSnapshots);
    router = TestBed.inject(Router);
    httpStatusCodeService = spy(TestBed.inject(HttpStatusCodeService));

    store$.dispatch(setProductListingPageSize({ itemsPerPage: 12 }));
    store$.dispatch(personalizationStatusDetermined());
  });

  describe('triggerSearch$', () => {
    it('should trigger actions if search URL is matched', fakeAsync(() => {
      router.navigateByUrl('/search/dummy');

      tick(200);

      expect(store$.actionsArray(/Load More Products/)).toMatchInlineSnapshot(`
        [Product Listing] Load More Products:
          id: {"type":"search","value":"dummy"}
        [Product Listing Internal] Load More Products For Params:
          id: {"type":"search","value":"dummy"}
          filters: undefined
          sorting: undefined
          page: undefined
      `);
    }));
  });

  describe('suggestSearch$', () => {
    it('should limit category suggestions and detail requests to the first five', fakeAsync(() => {
      const refs = ['1@catalog', '2@catalog', '3@catalog', '4@catalog', '5@catalog', '6@catalog'];
      when(suggestServiceMock.searchSuggestions(anyString())).thenReturn(of({ suggestions: { categories: refs } }));
      when(categoriesServiceMock.getCategory(anyString())).thenCall((ref: string) =>
        of(categoryTree([{ uniqueId: ref, categoryRef: ref, categoryPath: [ref] } as Category]))
      );

      store$.dispatch(suggestSearch({ searchTerm: 'cam' }));
      tick();

      expect(getSuggestSearchResults(store$.state).categories).toEqual(refs.slice(0, 5));
      verify(categoriesServiceMock.getCategory(anyString())).times(5);
      verify(categoriesServiceMock.getCategory(refs[5])).never();
    }));

    it('should load missing or incomplete suggested categories, once per reference', fakeAsync(() => {
      const partial = { uniqueId: 'partial', categoryRef: 'partial@catalog', categoryPath: ['partial'] } as Category;
      const complete = {
        ...partial,
        uniqueId: 'complete',
        categoryRef: 'complete@catalog',
        completenessLevel: CategoryCompletenessLevel.Max,
      };
      const missing = { ...partial, uniqueId: 'missing', categoryRef: 'missing@catalog' };
      const image = {
        effectiveUrl: '/webcams.jpg',
        name: 'front M',
        type: 'Image',
        typeID: 'M',
        viewID: 'front',
        imageActualHeight: 270,
        imageActualWidth: 270,
        primaryImage: true,
      };
      store$.dispatch(loadCategorySuccess({ categories: categoryTree([partial, complete]) }));
      when(suggestServiceMock.searchSuggestions(anyString())).thenReturn(
        of({
          suggestions: {
            categories: [partial.categoryRef, complete.categoryRef, missing.categoryRef, partial.categoryRef],
          },
        })
      );
      when(categoriesServiceMock.getCategory(partial.categoryRef)).thenReturn(
        of(categoryTree([{ ...partial, images: [image], completenessLevel: CategoryCompletenessLevel.Max }]))
      );
      when(categoriesServiceMock.getCategory(missing.categoryRef)).thenReturn(
        of(categoryTree([{ ...missing, completenessLevel: CategoryCompletenessLevel.Max }]))
      );

      store$.dispatch(suggestSearch({ searchTerm: 'cam' }));
      tick();

      verify(categoriesServiceMock.getCategory(partial.categoryRef)).once();
      verify(categoriesServiceMock.getCategory(missing.categoryRef)).once();
      verify(categoriesServiceMock.getCategory(complete.categoryRef)).never();
      expect(getCategory(missing.categoryRef)(store$.state).uniqueId).toBe('missing');
      expect(getCategory(partial.categoryRef)(store$.state).images[0].effectiveUrl).toBe('/webcams.jpg');
    }));

    it('should not load categories when the provider supplies its own category tree', fakeAsync(() => {
      const category = { uniqueId: 'sparque', categoryPath: ['sparque'], completenessLevel: 0 } as Category;
      const ids = ['sparque', 'two', 'three', 'four', 'five', 'six'];
      when(suggestServiceMock.searchSuggestions(anyString())).thenReturn(
        of({ suggestions: { categories: ids }, categories: categoryTree([category]) })
      );

      store$.dispatch(suggestSearch({ searchTerm: 'cam' }));
      tick();

      expect(getCategory('sparque')(store$.state).uniqueId).toBe('sparque');
      expect(getSuggestSearchResults(store$.state).categories).toEqual(ids.slice(0, 5));
      verify(categoriesServiceMock.getCategory(anyString())).never();
    }));

    it('should return search terms when available', fakeAsync(() => {
      const action = suggestSearch({ searchTerm: 'g' });
      store$.dispatch(action);

      verify(suggestServiceMock.searchSuggestions('g')).once();
    }));

    it('should not fire action when error is encountered at service level', fakeAsync(() => {
      when(suggestServiceMock.searchSuggestions(anyString())).thenReturn(
        throwError(() => makeHttpError({ message: 'ERROR' }))
      );

      store$.dispatch(suggestSearch({ searchTerm: 'good' }));
      tick(4000);

      effects.suggestSearch$.subscribe({ next: fail, error: fail });

      verify(suggestServiceMock.searchSuggestions('good')).once();
    }));

    it('should fire all necessary actions for suggest-search', fakeAsync(() => {
      store$.dispatch(suggestSearch({ searchTerm: 'good' }));
      tick(500); // debounceTime
      expect(store$.actionsArray(/\[Suggest Search/)).toMatchInlineSnapshot(`
        [Suggest Search] Load Search Suggestions:
          searchTerm: "good"
        [Suggest Search API] Return Search Suggestions:
          suggestions: {"keywords":[1]}
      `);

      // 2nd term to because distinctUntilChanged
      store$.dispatch(suggestSearch({ searchTerm: 'goo' }));
      tick(500);
      expect(store$.actionsArray(/\[Suggest Search/)).toMatchInlineSnapshot(`
        [Suggest Search] Load Search Suggestions:
          searchTerm: "good"
        [Suggest Search API] Return Search Suggestions:
          suggestions: {"keywords":[1]}
        [Suggest Search] Load Search Suggestions:
          searchTerm: "goo"
        [Suggest Search API] Return Search Suggestions:
          suggestions: {"keywords":[1]}
      `);

      // test cache: search->api->success & search->success->api->success
      store$.dispatch(suggestSearch({ searchTerm: 'good' }));
      tick(500);
      expect(store$.actionsArray(/\[Suggest Search/)).toMatchInlineSnapshot(`
        [Suggest Search] Load Search Suggestions:
          searchTerm: "good"
        [Suggest Search API] Return Search Suggestions:
          suggestions: {"keywords":[1]}
        [Suggest Search] Load Search Suggestions:
          searchTerm: "goo"
        [Suggest Search API] Return Search Suggestions:
          suggestions: {"keywords":[1]}
        [Suggest Search] Load Search Suggestions:
          searchTerm: "good"
        [Suggest Search API] Return Search Suggestions:
          suggestions: {"keywords":[1]}
      `);
    }));
  });

  describe('redirectIfSearchProductFail$', () => {
    it('should redirect if triggered', fakeAsync(() => {
      store$.dispatch(searchProductsFail({ error: makeHttpError({ status: 404 }) }));

      tick(4000);

      verify(httpStatusCodeService.setStatus(anything())).once();
      expect(capture(httpStatusCodeService.setStatus).last()).toMatchInlineSnapshot(`
        [
          404,
        ]
      `);
    }));
  });

  describe('searchProducts$', () => {
    it('should redirect to a single product on every search', fakeAsync(() => {
      when(productsServiceMock.searchProducts(anything())).thenReturn(
        of({
          products: [{ sku: '123', name: 'Product' }],
          sortableAttributes: [],
          total: 1,
          filter: [],
        })
      );

      router.navigateByUrl('/search/123');
      tick(500);

      expect(router.url).toBe('/product-prd123');

      router.navigateByUrl('/home');
      tick(500);
      router.navigateByUrl('/search/123');
      tick(500);

      expect(router.url).toBe('/product-prd123');
      verify(productsServiceMock.searchProducts(anything())).twice();
    }));

    it('should replace the search URL in the browser history when redirecting to a single product', fakeAsync(() => {
      const navigateSpy = jest.spyOn(router, 'navigate');
      when(productsServiceMock.searchProducts(anything())).thenReturn(
        of({
          products: [{ sku: '123', name: 'Product' }],
          sortableAttributes: [],
          total: 1,
          filter: [],
        })
      );

      router.navigateByUrl('/search/123');
      tick(500);

      expect(navigateSpy).toHaveBeenCalledWith(['/product-prd123'], { replaceUrl: true });
    }));

    it('should perform an additional search for given search term and trigger actions', fakeAsync(() => {
      const searchTerm = '123';
      router.navigate(['search', searchTerm]);
      tick(500);

      verify(productsServiceMock.searchProducts(anything())).once();
      expect(capture(productsServiceMock.searchProducts).last()).toMatchInlineSnapshot(`
        [
          {
            "amount": 12,
            "offset": 0,
            "searchTerm": "123",
            "sorting": undefined,
          },
        ]
      `);

      store$.dispatch(loadMoreProducts({ id: { type: 'search', value: searchTerm }, page: 2 }));
      tick(5);
      verify(productsServiceMock.searchProducts(anything())).times(2);

      expect(capture(productsServiceMock.searchProducts).last()).toMatchInlineSnapshot(`
        [
          {
            "amount": 12,
            "offset": 12,
            "searchTerm": "123",
            "sorting": undefined,
          },
        ]
      `);

      store$.dispatch(loadMoreProducts({ id: { type: 'search', value: searchTerm }, page: 3 }));
      tick(5);
      verify(productsServiceMock.searchProducts(anything())).times(3);
      expect(capture(productsServiceMock.searchProducts).last()).toMatchInlineSnapshot(`
        [
          {
            "amount": 12,
            "offset": 24,
            "searchTerm": "123",
            "sorting": undefined,
          },
        ]
      `);
    }));
  });
});
