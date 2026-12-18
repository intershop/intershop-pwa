import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';

import { SuggestKeywordsComponent } from './suggest-keywords.component';

describe('Suggest Keywords Component', () => {
  let component: SuggestKeywordsComponent;
  let fixture: ComponentFixture<SuggestKeywordsComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [provideRouter([]), provideTranslateService()],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(SuggestKeywordsComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement;

    component.keywords = [{ keyword: 'Test1' }, { keyword: 'Test2' }, { keyword: 'Test3' }];
    component.maxAutoSuggests = 2;
  });

  it('should be created', () => {
    expect(component).toBeTruthy();
    expect(element).toBeTruthy();
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should display the correct number of suggestions', () => {
    fixture.detectChanges();
    expect(element.querySelectorAll('button')).toHaveLength(2);
  });

  it('should display keyword names correctly', () => {
    fixture.detectChanges();
    const keywordElements = element.querySelectorAll('ul li button');
    expect(keywordElements[0].textContent).toContain('Test1');
    expect(keywordElements[1].textContent).toContain('Test2');
  });

  it('should navigate to a suggested content page and emit a route change', () => {
    component.keywords = [{ keyword: 'Ordering, Shipping and Payment', contentPageId: 'page.helpdesk.ordering' }];
    const navigate = jest.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const routeChange = jest.spyOn(component.routeChange, 'emit');
    const submitSearch = jest.spyOn(component.submitSearch, 'emit');
    fixture.detectChanges();

    const link = element.querySelector('a');
    expect(link.getAttribute('href')).toBe('/page/page.helpdesk.ordering');
    expect(link.textContent).toContain('Ordering, Shipping and Payment');
    link.click();

    expect(navigate).toHaveBeenCalledTimes(1);
    expect(routeChange).toHaveBeenCalledTimes(1);
    expect(submitSearch).not.toHaveBeenCalled();
  });

  it('should submit ordinary keyword suggestions as searches', () => {
    const submitSearch = jest.spyOn(component.submitSearch, 'emit');
    fixture.detectChanges();

    element.querySelector('button').click();

    expect(submitSearch).toHaveBeenCalledWith('Test1');
  });
});
