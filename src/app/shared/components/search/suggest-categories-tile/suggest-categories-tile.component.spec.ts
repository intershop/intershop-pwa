import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ReplaySubject, of } from 'rxjs';
import { instance, mock, when } from 'ts-mockito';

import { ShoppingFacade } from 'ish-core/facades/shopping.facade';
import { CategoryView } from 'ish-core/models/category-view/category-view.model';

import { SuggestCategoriesTileComponent } from './suggest-categories-tile.component';

describe('Suggest Categories Tile Component', () => {
  let component: SuggestCategoriesTileComponent;
  let fixture: ComponentFixture<SuggestCategoriesTileComponent>;
  let element: HTMLElement;
  const shoppingFacade = mock(ShoppingFacade);

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [{ provide: ShoppingFacade, useFactory: () => instance(shoppingFacade) }, provideRouter([])],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(SuggestCategoriesTileComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement;

    fixture.componentRef.setInput('categoryUniqueId', 'catA');
    fixture.componentRef.setInput('inputTerms$', new ReplaySubject<string>(1));
    component.inputTerms$().next('cat');

    when(shoppingFacade.category$('catA')).thenReturn(of({ uniqueId: 'catA', name: 'Category A' } as CategoryView));
  });

  it('should be created', () => {
    expect(component).toBeTruthy();
    expect(element).toBeTruthy();
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should display category names correctly', () => {
    fixture.detectChanges();
    const categoryElements = element.querySelectorAll('li a');
    expect(categoryElements[1].textContent).toMatchInlineSnapshot(`"Category A"`);
  });
});
