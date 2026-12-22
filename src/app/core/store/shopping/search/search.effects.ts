import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { concatLatestFrom } from '@ngrx/operators';
import { routerNavigatedAction } from '@ngrx/router-store';
import { Action, Store, select } from '@ngrx/store';
import { from } from 'rxjs';
import { concatMap, map, sample, switchMap, withLatestFrom } from 'rxjs/operators';

import { createCategoryView } from 'ish-core/models/category-view/category-view.model';
import { CategoryHelper } from 'ish-core/models/category/category.model';
import { ProductListingMapper } from 'ish-core/models/product-listing/product-listing.mapper';
import { generateProductUrl } from 'ish-core/routing/product/product.route';
import { ProductsServiceProvider } from 'ish-core/service-provider/products.service-provider';
import { SuggestionsServiceProvider } from 'ish-core/service-provider/suggestions.service-provider';
import { ofUrl, selectRouteParam } from 'ish-core/store/core/router';
import { personalizationStatusDetermined } from 'ish-core/store/customer/user';
import { getCategoryTree, loadCategoryByRef, loadCategorySuccess } from 'ish-core/store/shopping/categories';
import { loadFilterSuccess } from 'ish-core/store/shopping/filter';
import {
  getProductListingItemsPerPage,
  loadMoreProducts,
  setProductListingPages,
} from 'ish-core/store/shopping/product-listing';
import { loadProductSuccess } from 'ish-core/store/shopping/products';
import { HttpStatusCodeService } from 'ish-core/utils/http-status-code/http-status-code.service';
import {
  mapErrorToAction,
  mapToPayload,
  mapToPayloadProperty,
  useCombinedObservableOnAction,
  whenTruthy,
} from 'ish-core/utils/operators';

import {
  addSearchTermToSuggestion,
  searchProducts,
  searchProductsFail,
  suggestSearch,
  suggestSearchFail,
  suggestSearchSuccess,
} from './search.actions';

@Injectable()
export class SearchEffects {
  private readonly maxSuggestedCategories = 5;

  constructor(
    private actions$: Actions,
    private store: Store,
    private suggestionsServiceProvider: SuggestionsServiceProvider,
    private productsServiceProvider: ProductsServiceProvider,
    private httpStatusCodeService: HttpStatusCodeService,
    private productListingMapper: ProductListingMapper,
    private router: Router
  ) {}

  /**
   * Effect that listens for search route changes and triggers a search action.
   */
  triggerSearch$ = createEffect(() =>
    this.store.pipe(
      sample(
        this.actions$.pipe(
          useCombinedObservableOnAction(
            this.actions$.pipe(ofType(routerNavigatedAction)),
            personalizationStatusDetermined
          )
        )
      ),
      ofUrl(/^\/search.*/),
      withLatestFrom(this.store.pipe(select(selectRouteParam('searchTerm')))),
      map(([, searchTerm]) => searchTerm),
      whenTruthy(),
      concatMap(searchTerm => [
        addSearchTermToSuggestion({ searchTerm }),
        loadMoreProducts({ id: { type: 'search', value: searchTerm } }),
      ])
    )
  );

  searchProducts$ = createEffect(() =>
    this.actions$.pipe(
      useCombinedObservableOnAction(this.actions$.pipe(ofType(searchProducts)), personalizationStatusDetermined),
      whenTruthy(),
      mapToPayload(),
      map(payload => ({ ...payload, page: payload.page ? payload.page : 1 })),
      concatLatestFrom(() => this.store.pipe(select(getProductListingItemsPerPage('search')))),
      map(([payload, pageSize]) => ({ ...payload, amount: pageSize, offset: (payload.page - 1) * pageSize })),
      concatMap(({ searchTerm, amount, offset, sorting, page }) =>
        this.productsServiceProvider
          .get()
          .searchProducts({ searchTerm, amount, offset, sorting })
          .pipe(
            concatMap(({ total, products, sortableAttributes, filter }) => {
              // route to product detail page if only one product was found
              // replace the search URL in the history, so browser back does not return to the search page and trigger the redirect again
              if (total === 1) {
                this.router.navigate([generateProductUrl(products[0])], { replaceUrl: true });
              }
              // provide the data for the search result page
              const actions: Action[] = [
                ...products.map(product => loadProductSuccess({ product })),
                setProductListingPages(
                  this.productListingMapper.createPages(
                    products.map(p => p.sku),
                    'search',
                    searchTerm,
                    amount,
                    {
                      startPage: page,
                      sorting,
                      sortableAttributes,
                      itemCount: total,
                    }
                  )
                ),
              ];
              if (filter?.length) {
                actions.push(loadFilterSuccess({ filterNavigation: { filter } }));
              }
              return actions;
            }),
            mapErrorToAction(searchProductsFail)
          )
      )
    )
  );

  suggestSearch$ =
    !SSR &&
    createEffect(() =>
      this.actions$.pipe(
        ofType(suggestSearch),
        mapToPayloadProperty('searchTerm'),
        switchMap(searchTerm =>
          this.suggestionsServiceProvider
            .get()
            .searchSuggestions(searchTerm)
            .pipe(
              concatLatestFrom(() => this.store.pipe(select(getCategoryTree))),
              concatMap(([{ suggestions, categories, products }, categoryTree]) => {
                const limitedSuggestions = suggestions.categories
                  ? { ...suggestions, categories: suggestions.categories.slice(0, this.maxSuggestedCategories) }
                  : suggestions;
                const actions: Action[] = [suggestSearchSuccess({ suggestions: limitedSuggestions })];
                if (categories) {
                  actions.push(loadCategorySuccess({ categories }));
                } else if (limitedSuggestions.categories) {
                  // Without a supplied tree, category suggestions are ICM references.
                  [...new Set(limitedSuggestions.categories)]
                    .filter(ref => !CategoryHelper.isCategoryCompletelyLoaded(createCategoryView(categoryTree, ref)))
                    .forEach(categoryId => actions.push(loadCategoryByRef({ categoryId })));
                }
                if (products) {
                  products.map(product => actions.push(loadProductSuccess({ product })));
                }
                return actions;
              }),
              mapErrorToAction(suggestSearchFail)
            )
        )
      )
    );

  redirectIfSearchProductFail$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(searchProductsFail),
        concatMap(() => from(this.httpStatusCodeService.setStatus(404)))
      ),
    { dispatch: false }
  );
}
