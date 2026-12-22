import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { ReplaySubject, Subject, of } from 'rxjs';
import { instance, mock, when } from 'ts-mockito';

import { ShoppingFacade } from 'ish-core/facades/shopping.facade';
import { Suggestions } from 'ish-core/models/suggestions/suggestions.model';

import { SearchBoxComponent } from './search-box.component';

describe('Search Box Component', () => {
  let component: SearchBoxComponent;
  let fixture: ComponentFixture<SearchBoxComponent>;
  let element: HTMLElement;
  let searchResults$: Subject<Suggestions>;
  let searchTerm$: Subject<string>;
  let recentSearchTerms$: ReplaySubject<string[]>;

  beforeEach(async () => {
    const shoppingFacade = mock(ShoppingFacade);

    when(shoppingFacade.suggestResults$).thenReturn(() => searchResults$);
    when(shoppingFacade.searchTerm$).thenReturn(searchTerm$);
    recentSearchTerms$ = new ReplaySubject<string[]>(1);
    when(shoppingFacade.recentSearchTerms$).thenReturn(recentSearchTerms$);
    when(shoppingFacade.searchSuggestLoading$).thenReturn(of(false));

    searchResults$ = new ReplaySubject(1);
    searchTerm$ = new ReplaySubject(1);
    searchResults$.next(undefined);
    searchTerm$.next(undefined);

    await TestBed.configureTestingModule({
      providers: [
        { provide: ShoppingFacade, useFactory: () => instance(shoppingFacade) },
        provideRouter([]),
        provideTranslateService(),
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(SearchBoxComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement;

    // activate
    component.searchBoxFocus = true;
    component.configuration = { maxAutoSuggests: 4, autoSuggest: true };
  });

  it('should be created', () => {
    expect(component).toBeTruthy();
    expect(element).toBeTruthy();
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should update the expanded state only for the search box width transition', () => {
    const searchBox = element.querySelector<HTMLElement>('.search');
    const input = element.querySelector<HTMLInputElement>('.searchTerm');
    Object.defineProperty(searchBox, 'offsetWidth', { configurable: true, value: 100 });
    Object.defineProperty(input, 'offsetWidth', { configurable: true, value: 150 });
    fixture.detectChanges();

    const transition = new Event('transitionend', { bubbles: true });
    Object.defineProperty(transition, 'propertyName', { value: 'width' });
    searchBox.dispatchEvent(transition);
    expect(component.searchBoxScaledUp).toBeTrue();

    Object.defineProperty(input, 'offsetWidth', { configurable: true, value: 100 });
    input.dispatchEvent(transition);
    expect(component.searchBoxScaledUp).toBeTrue();

    const opacityTransition = new Event('transitionend', { bubbles: true });
    Object.defineProperty(opacityTransition, 'propertyName', { value: 'opacity' });
    searchBox.dispatchEvent(opacityTransition);
    expect(component.searchBoxScaledUp).toBeTrue();

    searchBox.dispatchEvent(transition);
    expect(component.searchBoxScaledUp).toBeFalse();
  });

  it('should preserve the expanded state on focus and clear it on blur', () => {
    component.searchBoxScaledUp = true;

    component.handleFocus(true);
    expect(component.searchBoxFocus).toBeTrue();
    expect(component.searchBoxScaledUp).toBeTrue();

    component.handleFocus(false);
    expect(component.searchBoxFocus).toBeFalse();
    expect(component.searchBoxScaledUp).toBeFalse();
  });

  it('should set the mobile viewport height on the search box, not the document', fakeAsync(() => {
    const rootHeight = document.documentElement.style.getPropertyValue('--viewport-remaining-height');
    component.deviceType = 'mobile';
    component.handleFocus(true);
    fixture.detectChanges();

    const searchBox = element.querySelector<HTMLElement>('.search');
    tick(299);
    fixture.detectChanges();
    expect(searchBox.style.getPropertyValue('--viewport-remaining-height')).toBeEmpty();

    tick(1);
    fixture.detectChanges();
    const height = window.visualViewport?.height || window.innerHeight;
    expect(searchBox.style.getPropertyValue('--viewport-remaining-height')).toBe(`${height}px`);
    expect(document.documentElement.style.getPropertyValue('--viewport-remaining-height')).toBe(rootHeight);
  }));

  it.each(['click', 'focusin'])('should close on %s outside the search box, but not inside', eventType => {
    component.inputSearchTerms$.next('camera');
    fixture.detectChanges();
    component.searchBoxScaledUp = true;

    element.querySelector('.searchTerm').dispatchEvent(new Event(eventType, { bubbles: true }));
    expect(component.searchBoxFocus).toBeTrue();
    expect(component.searchBoxScaledUp).toBeTrue();

    element.querySelector('.search-suggest-backdrop').dispatchEvent(new Event(eventType, { bubbles: true }));
    expect(component.searchBoxFocus).toBeFalse();
    expect(component.searchBoxScaledUp).toBeFalse();
    expect(element.querySelector<HTMLInputElement>('.searchTerm').value).toBe('camera');
  });

  describe('with no results', () => {
    beforeEach(() => {
      searchResults$.next(undefined);
    });

    describe('suggestion panel states', () => {
      it.each([
        { results: undefined, term: 'cam', noResults: false, recent: true, keywords: false, live: false },
        { results: { keywords: [] }, term: 'cam', noResults: true, recent: true, keywords: false, live: true },
        { results: { keywords: [] }, term: 'ca', noResults: false, recent: true, keywords: false, live: true },
        {
          results: { keywords: [{ keyword: 'Camera' }] },
          term: 'cam',
          noResults: false,
          recent: false,
          keywords: true,
          live: false,
        },
      ])('should preserve panel behavior for $results and input $term', state => {
        searchResults$.next(state.results);
        recentSearchTerms$.next(['Previous search']);
        component.inputSearchTerms$.next(state.term);
        fixture.detectChanges();

        const panel = element.querySelector('.search-suggest-container');
        expect(panel?.getAttribute('aria-live') ?? undefined).toBe(state.live ? 'polite' : undefined);
        expect(!!panel?.querySelector('p')).toBe(state.noResults);
        expect(!!panel?.querySelector('ish-suggest-search-terms')).toBe(state.recent);
        expect(!!panel?.querySelector('ish-suggest-keywords')).toBe(state.keywords);
      });

      it('should hide suggestions and recent searches when auto suggest is disabled', () => {
        component.configuration = { autoSuggest: false };
        recentSearchTerms$.next(['Previous search']);
        component.inputSearchTerms$.next('cam');
        searchResults$.next({ keywords: [{ keyword: 'Camera' }] });
        fixture.detectChanges();

        expect(element.querySelector('.search-suggest-container')).toBeNull();
      });
    });

    it('should show no results when no suggestions are found', () => {
      fixture.detectChanges();

      const ul = element.querySelector('.search-suggest-terms ul');
      expect(ul).toBeFalsy();
    });
  });

  describe('with results', () => {
    beforeEach(() => {
      searchResults$.next({
        keywords: [{ keyword: 'Cameras' }, { keyword: 'Camcorders' }],
        products: [],
        categories: [],
        brands: [],
        contentSuggestions: [],
      } as Suggestions);
    });

    it('should show results when suggestions are available', () => {
      component.searchBoxFocus = true;
      component.inputSearchTerms$.next('cam');
      fixture.detectChanges();

      expect(element.querySelector('ish-suggest-keywords')).toBeTruthy();
    });

    it('should show no results when suggestions are available', () => {
      component.searchBoxFocus = false;
      fixture.detectChanges();

      expect(element.querySelector('.search-suggest-container')).toBeFalsy();
    });

    it('should show results when input is 3 or more characters', () => {
      component.searchBoxFocus = true;
      component.inputSearchTerms$.next('cam');
      fixture.detectChanges();

      const ul = fixture.nativeElement.querySelector('.search-suggest-terms ul');
      expect(ul.querySelectorAll('li')).toHaveLength(2);
    });

    it('should display all supplied category suggestions', () => {
      searchResults$.next({ keywords: [], products: [], brands: [], categories: ['1', '2', '3', '4', '5'] });
      component.inputSearchTerms$.next('cam');
      fixture.detectChanges();

      expect(element.querySelectorAll('ish-suggest-categories-tile')).toHaveLength(5);
    });

    it('should reset the input when a content suggestion is selected', () => {
      searchResults$.next({
        keywords: [{ keyword: 'Help', contentPageId: 'page.helpdesk' }],
        products: [],
        brands: [],
        categories: [],
      });
      component.inputSearchTerms$.next('help');
      const resetInput = jest.spyOn(component, 'resetInput');
      const navigate = jest.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
      fixture.detectChanges();

      element.querySelector<HTMLAnchorElement>('ish-suggest-keywords a').click();

      expect(resetInput).toHaveBeenCalledTimes(1);
      expect(navigate).toHaveBeenCalledTimes(1);
    });
  });

  describe('with inputs', () => {
    it('should show searchTerm when on search page', () => {
      component.searchBoxFocus = true;
      component.inputSearchTerms$.next('search');

      fixture.detectChanges();
      const input = element.querySelector('input');
      expect(input.value).toContain('search');
    });

    it('should show button text when buttonText is set', () => {
      component.configuration = { buttonText: 'buttonTextInput' };

      fixture.detectChanges();
      const button = element.querySelector('.btn-search');
      expect(button.textContent).toContain('buttonTextInput');
    });

    it('should not override the visible button text with an aria-label when buttonText is set', () => {
      component.configuration = { buttonText: 'buttonTextInput' };

      fixture.detectChanges();
      const button = element.querySelector('.btn-search');
      expect(button.getAttribute('aria-label')).toBeNull();
      expect(button.getAttribute('title')).toBeNull();
    });

    it('should label the icon-only search button with an aria-label when no buttonText is set', () => {
      component.configuration = { autoSuggest: true };

      fixture.detectChanges();
      const button = element.querySelector('.btn-search');
      expect(button.querySelector('i')).toBeTruthy();
      expect(button.getAttribute('aria-label')).toEqual('search.searchbox.button.title');
      expect(button.getAttribute('title')).toEqual('search.searchbox.button.title');
    });

    it('should show placeholder text when placeholder is set', () => {
      component.configuration = { placeholder: 'placeholderInput' };

      fixture.detectChanges();
      const inputElement = element.querySelector('.searchTerm');
      expect(inputElement.getAttribute('placeholder')).toBe('placeholderInput');
    });
  });
});
