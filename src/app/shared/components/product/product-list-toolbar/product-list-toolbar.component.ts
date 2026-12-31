import { ChangeDetectionStrategy, Component, OnChanges, input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { SortableAttributesType } from 'ish-core/models/product-listing/product-listing.model';
import { SelectOption } from 'ish-core/models/select-option/select-option.model';
import { ViewType } from 'ish-core/models/viewtype/viewtype.types';

@Component({
  selector: 'ish-product-list-toolbar',
  standalone: false,
  templateUrl: './product-list-toolbar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductListToolbarComponent implements OnChanges {
  readonly sortableAttributes = input.required<SortableAttributesType[]>();
  readonly itemCount = input<number>(undefined);
  readonly viewType = input<ViewType>('grid');
  readonly sortBy = input('default');
  readonly currentPage = input<number>(undefined);
  readonly pageIndices = input<
    {
      value: number;
      display: string;
    }[]
  >(undefined);
  readonly fragmentOnRouting = input<string>(undefined);
  readonly isPaging = input(false);

  sortOptions: SelectOption[] = [];

  constructor(
    private router: Router,
    private activatedRoute: ActivatedRoute
  ) {}

  ngOnChanges() {
    this.sortOptions = this.mapSortableAttributesToSelectOptions(this.sortableAttributes());
  }

  changeSortBy(target: EventTarget) {
    const sorting = (target as HTMLDataElement).value;

    this.router.navigate([], {
      relativeTo: this.activatedRoute,
      queryParamsHandling: 'merge',
      queryParams: this.isPaging() ? { sorting, page: 1 } : { sorting },
      fragment: this.fragmentOnRouting(),
    });
  }

  private mapSortableAttributesToSelectOptions(sortableAttributes: SortableAttributesType[] = []): SelectOption[] {
    return sortableAttributes
      .filter(x => !!x)
      .map(sk => ({ value: sk.name, label: sk.displayName || sk.name }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }

  get listView() {
    return this.viewType() === 'list';
  }

  get gridView() {
    return !this.listView;
  }
}
