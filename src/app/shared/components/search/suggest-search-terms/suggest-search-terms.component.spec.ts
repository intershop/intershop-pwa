import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { BehaviorSubject } from 'rxjs';
import { instance, mock, when } from 'ts-mockito';

import { ShoppingFacade } from 'ish-core/facades/shopping.facade';

import { SuggestSearchTermsComponent } from './suggest-search-terms.component';

describe('Suggest Search Terms Component', () => {
  let component: SuggestSearchTermsComponent;
  let fixture: ComponentFixture<SuggestSearchTermsComponent>;
  let element: HTMLElement;
  const shoppingFacade = mock(ShoppingFacade);
  const recentSearchTerms$ = new BehaviorSubject<string[]>([]);

  beforeEach(async () => {
    when(shoppingFacade.recentSearchTerms$).thenReturn(recentSearchTerms$);

    await TestBed.configureTestingModule({
      providers: [{ provide: ShoppingFacade, useFactory: () => instance(shoppingFacade) }, provideTranslateService()],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(SuggestSearchTermsComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement;

    fixture.componentRef.setInput('maxRecentlySearchedWords', 2);
    recentSearchTerms$.next(['Term1', 'Term2', 'Term3']);
  });

  it('should be created', () => {
    expect(component).toBeTruthy();
    expect(element).toBeTruthy();
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should display the correct number of saved terms', () => {
    fixture.detectChanges();
    expect(element.querySelectorAll('button')).toHaveLength(2);
  });

  it('should display saved term names correctly', () => {
    fixture.detectChanges();
    const savedTermElements = element.querySelectorAll('ul li button');
    expect(savedTermElements[0].textContent).toContain('Term1');
    expect(savedTermElements[1].textContent).toContain('Term2');
  });

  it('should display saved terms with markup as plain text', () => {
    recentSearchTerms$.next(['<img src=x onerror=alert(1)>']);
    component.inputTerms$().next('img');
    fixture.detectChanges();
    const button = element.querySelector('ul li button');
    expect(button.querySelector('img')).toBeNull();
    expect(button.textContent).toEqual('<img src=x onerror=alert(1)>');
    expect(button.querySelector('.searchTerm').textContent).toEqual('img');
  });
});
