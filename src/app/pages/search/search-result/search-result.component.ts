import { ViewportScroller } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnChanges, OnInit, SimpleChanges, input } from '@angular/core';

import { DeviceType } from 'ish-core/models/viewtype/viewtype.types';

/**
 * The Search Result Component displays a list of products as the result of a search and emits events for changing view type or sorting of the list.
 * It uses the {@link ProductListToolbarComponent} to provide list actions and {@link ProductListComponent} for the product list.
 *
 * @example
 * <ish-search-result [searchTerm]="searchTerm" />
 */
@Component({
  selector: 'ish-search-result',
  standalone: false,
  templateUrl: './search-result.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchResultComponent implements OnInit, OnChanges {
  /**
   * The the search term leading to the displayed result.
   */
  readonly searchTerm = input.required<string>();

  /**
   * The total number of product search results (optional, might be different from products.length if paging is applied).
   */
  readonly totalItems = input<number>(undefined);

  readonly deviceType = input<DeviceType>(undefined);

  isCollapsed = false;

  constructor(private scroller: ViewportScroller) {}

  ngOnInit() {
    this.isCollapsed = this.deviceType() === 'mobile';
  }

  ngOnChanges(changes: SimpleChanges<SearchResultComponent>) {
    this.scroller.scrollToPosition([0, 0]);
    if (changes.deviceType) {
      this.isCollapsed = this.deviceType() === 'mobile';
    }
  }

  toggle() {
    this.isCollapsed = !this.isCollapsed;
    this.scroller.scrollToPosition([0, 0]);
  }
}
