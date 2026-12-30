import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FilterNavigation } from 'ish-core/models/filter-navigation/filter-navigation.model';
import { Filter } from 'ish-core/models/filter/filter.model';
import { findAllCustomElements } from 'ish-core/utils/dev/html-query-utils';

import { FilterNavigationSidebarComponent } from './filter-navigation-sidebar.component';

describe('Filter Navigation Sidebar Component', () => {
  let component: FilterNavigationSidebarComponent;
  let fixture: ComponentFixture<FilterNavigationSidebarComponent>;
  let element: HTMLElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(FilterNavigationSidebarComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement;
    fixture.componentRef.setInput('filterNavigation', undefined);
  });

  it('should be created', () => {
    expect(component).toBeTruthy();
    expect(element).toBeTruthy();
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should not display anything when filter is not set', () => {
    fixture.detectChanges();
    expect(findAllCustomElements(element)).toBeEmpty();
  });

  it('should display filter-dropdown if facet with displayType dropdown is present', () => {
    fixture.componentRef.setInput('filterNavigation', {
      filter: [{ selectionType: 'single', displayType: 'dropdown' } as Filter],
    } as FilterNavigation);

    fixture.detectChanges();
    expect(findAllCustomElements(element)).toEqual(['ish-filter-collapsible', 'ish-filter-dropdown']);
  });

  it('should display filter-text if facet with displayType text_clear is present', () => {
    fixture.componentRef.setInput('filterNavigation', {
      filter: [{ displayType: 'text_clear' } as Filter],
    } as FilterNavigation);

    fixture.detectChanges();
    expect(findAllCustomElements(element)).toEqual(['ish-filter-collapsible', 'ish-filter-text']);
  });

  it('should display filter-swatch-images if facet with displayType swatch is present', () => {
    fixture.componentRef.setInput('filterNavigation', {
      filter: [{ displayType: 'swatch' } as Filter],
    } as FilterNavigation);

    fixture.detectChanges();
    expect(findAllCustomElements(element)).toEqual(['ish-filter-collapsible', 'ish-filter-swatch-images']);
  });

  it('should display filter-text if facet has no displayType set', () => {
    fixture.componentRef.setInput('filterNavigation', { filter: [{} as Filter] } as FilterNavigation);

    fixture.detectChanges();
    expect(findAllCustomElements(element)).toEqual(['ish-filter-collapsible', 'ish-filter-text']);
  });

  it('should display filter-text if facet has a typo in the displayType', () => {
    fixture.componentRef.setInput('filterNavigation', {
      filter: [{ displayType: 'typo' } as Filter],
    } as FilterNavigation);

    fixture.detectChanges();
    expect(findAllCustomElements(element)).toEqual(['ish-filter-collapsible', 'ish-filter-text']);
  });
});
