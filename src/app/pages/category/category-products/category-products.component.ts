import { ViewportScroller } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnChanges, OnInit, input } from '@angular/core';

import { CategoryView } from 'ish-core/models/category-view/category-view.model';
import { DeviceType } from 'ish-core/models/viewtype/viewtype.types';

@Component({
  selector: 'ish-category-products',
  standalone: false,
  templateUrl: './category-products.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoryProductsComponent implements OnInit, OnChanges {
  /**
   * The the category leading to the displayed result.
   */
  readonly category = input.required<CategoryView>();
  readonly deviceType = input<DeviceType>(undefined);

  isCollapsed = false;

  constructor(private scroller: ViewportScroller) {}

  ngOnInit() {
    this.isCollapsed = this.deviceType() === 'mobile';
  }

  ngOnChanges() {
    this.scroller.scrollToPosition([0, 0]);
    this.isCollapsed = this.deviceType() === 'mobile';
  }

  toggle() {
    this.isCollapsed = !this.isCollapsed;
    this.scroller.scrollToPosition([0, 0]);
  }
}
