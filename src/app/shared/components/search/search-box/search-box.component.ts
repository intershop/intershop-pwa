import { AsyncPipe } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Input,
  OnDestroy,
  OnInit,
  ViewChild,
  afterNextRender,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Observable, ReplaySubject, map, shareReplay } from 'rxjs';

import { DirectivesModule } from 'ish-core/directives.module';
import { ShoppingFacade } from 'ish-core/facades/shopping.facade';
import { SearchBoxConfiguration } from 'ish-core/models/search-box-configuration/search-box-configuration.model';
import { Suggestions } from 'ish-core/models/suggestions/suggestions.model';
import { DeviceType } from 'ish-core/models/viewtype/viewtype.types';
import { SuggestBrandsComponent } from 'ish-shared/components/search/suggest-brands/suggest-brands.component';
import { SuggestCategoriesComponent } from 'ish-shared/components/search/suggest-categories/suggest-categories.component';
import { SuggestKeywordsComponent } from 'ish-shared/components/search/suggest-keywords/suggest-keywords.component';
import { SuggestProductsComponent } from 'ish-shared/components/search/suggest-products/suggest-products.component';
import { SuggestSearchTermsComponent } from 'ish-shared/components/search/suggest-search-terms/suggest-search-terms.component';

/** Manages the search input and suggestion panel. */
@Component({
  selector: 'ish-search-box',
  imports: [
    AsyncPipe,
    DirectivesModule,
    SuggestBrandsComponent,
    SuggestCategoriesComponent,
    SuggestKeywordsComponent,
    SuggestProductsComponent,
    SuggestSearchTermsComponent,
    TranslatePipe,
  ],
  templateUrl: './search-box.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(transitionend)': 'onTransitionEnd($event)',
    '(window:scroll)': 'onWindowScroll()',
    '(document:keydown.escape)': 'onEscape($event)',
  },
})
export class SearchBoxComponent implements OnInit, AfterViewInit, OnDestroy {
  @Input() configuration: SearchBoxConfiguration;
  @Input() deviceType: DeviceType;

  @ViewChild('searchBox') searchBox: ElementRef;
  @ViewChild('searchInput') searchInput: ElementRef;

  searchSuggestLoading$: Observable<boolean>;

  inputSearchTerms$ = new ReplaySubject<string>(1);
  suggestions$: Observable<Suggestions>;

  searchBoxResults$: Observable<boolean>;
  searchedTerms$: Observable<boolean>;
  hasMinimumCharCount$: Observable<boolean>;

  searchBoxFocus = false;
  searchBoxScaledUp = false;
  readonly viewportRemainingHeight = signal<string>(undefined);
  private searchBoxInitialWidth: number;
  private browserWindow: Window;
  private resizeTimeout: ReturnType<typeof setTimeout>;

  constructor(
    private shoppingFacade: ShoppingFacade,
    private router: Router
  ) {
    afterNextRender(() => {
      this.browserWindow = window;
      if (this.searchBoxFocus) {
        this.updateMobileSuggestLayerHeight();
      }
    });
  }

  get usedIcon(): string {
    return this.configuration?.icon || 'search';
  }

  ngOnInit() {
    this.searchSuggestLoading$ = this.shoppingFacade.searchSuggestLoading$;

    // suggests are triggered solely via stream
    this.suggestions$ = this.shoppingFacade
      .suggestResults$(this.inputSearchTerms$)
      .pipe(shareReplay(1)) as Observable<Suggestions>;

    this.searchBoxResults$ = this.suggestions$.pipe(
      map(
        results =>
          !!(
            results &&
            (results.keywords?.length ||
              results.categories?.length ||
              results.brands?.length ||
              results.products?.length)
          )
      ),
      shareReplay(1)
    );

    this.searchedTerms$ = this.shoppingFacade.recentSearchTerms$.pipe(
      map(terms => terms.length > 0),
      shareReplay(1)
    );

    this.hasMinimumCharCount$ = this.inputSearchTerms$.pipe(
      map(value => value.length > 2),
      shareReplay(1)
    );
  }

  ngAfterViewInit() {
    this.searchBoxInitialWidth = this.searchBox.nativeElement.offsetWidth;
  }

  ngOnDestroy() {
    clearTimeout(this.resizeTimeout);
  }

  // Show suggestions after the width transition has expanded the search box.
  onTransitionEnd(event: TransitionEvent) {
    if (event.propertyName === 'width' && event.target === this.searchBox.nativeElement) {
      this.searchBoxScaledUp = this.searchInput.nativeElement.offsetWidth > this.searchBoxInitialWidth;
    }
  }

  onWindowScroll() {
    if (this.searchBoxFocus) {
      this.blur();
    }
  }

  onEscape(event: Event) {
    if (this.searchBox.nativeElement.contains(event.target)) {
      event.preventDefault();
      this.resetInput();
    }
  }

  blur() {
    this.handleFocus(false);
    this.searchInput.nativeElement.blur();
  }

  handleFocus(scaleUp: boolean) {
    this.updateMobileSuggestLayerHeight();

    this.searchBoxFocus = scaleUp;
    if (!scaleUp) {
      this.searchBoxScaledUp = false;
    }
  }

  // Explicit focus is needed on iOS.
  setFocusOnSearchInput() {
    this.searchInput.nativeElement.focus();
  }

  handleInput(source: EventTarget) {
    const inputValue = (source as HTMLInputElement).value;
    this.inputSearchTerms$.next(inputValue);
    if (inputValue === '') {
      this.shoppingFacade.clearSuggestSearchSuggestions();
    }
  }

  resetInput(term?: string) {
    this.blur();
    this.inputSearchTerms$.next(term || '');
    this.shoppingFacade.clearSuggestSearchSuggestions();
  }

  handleResetButton(event: Event) {
    event.stopPropagation(); // important to prevent any other event listeners from firing
    this.inputSearchTerms$.next('');
    this.shoppingFacade.clearSuggestSearchSuggestions();
  }

  submitSearch(suggestedTerm: string) {
    if (!suggestedTerm) {
      this.setFocusOnSearchInput();
      return false;
    }

    this.inputSearchTerms$.next(suggestedTerm);

    this.router.navigate(['/search', suggestedTerm]);
    this.blur();
    return false; // prevent form submission
  }

  private updateMobileSuggestLayerHeight = () => {
    if (this.deviceType === 'mobile' && this.browserWindow) {
      clearTimeout(this.resizeTimeout);

      // timeout to wait for keyboard animation to finish
      this.resizeTimeout = setTimeout(() => {
        const remainingHeight = this.browserWindow.visualViewport?.height || this.browserWindow.innerHeight;
        this.viewportRemainingHeight.set(`${remainingHeight}px`);
      }, 300);
    }
  };
}
