import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { ReplaySubject } from 'rxjs';

import { SuggestBrandsComponent } from './suggest-brands.component';

describe('Suggest Brands Component', () => {
  let component: SuggestBrandsComponent;
  let fixture: ComponentFixture<SuggestBrandsComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [provideRouter([]), provideTranslateService()],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(SuggestBrandsComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement;

    fixture.componentRef.setInput('brands', [
      { brandName: 'Branda', totalCount: 10 },
      { brandName: 'Brandb', totalCount: 20 },
      { brandName: 'Brandc', totalCount: 30 },
    ]);
    fixture.componentRef.setInput('maxAutoSuggests', 2);
    fixture.componentRef.setInput('inputTerms$', new ReplaySubject<string>(1));
    component.inputTerms$().next('brand');
  });

  it('should be created', () => {
    expect(component).toBeTruthy();
    expect(element).toBeTruthy();
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should display the correct number of brand suggestions', () => {
    fixture.detectChanges();
    const brandElements = element.querySelectorAll('ul li');
    expect(brandElements).toHaveLength(2);
  });

  it('should display brand names correctly', () => {
    fixture.detectChanges();
    const brandElements = element.querySelectorAll('ul li a');
    expect(brandElements[0].textContent).toContain('Branda');
    expect(brandElements[1].textContent).toContain('Brandb');
  });
});
