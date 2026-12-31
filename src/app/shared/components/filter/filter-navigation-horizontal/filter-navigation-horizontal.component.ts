import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { FilterNavigation } from 'ish-core/models/filter-navigation/filter-navigation.model';
import { URLFormParams } from 'ish-core/utils/url-form-params';

@Component({
  selector: 'ish-filter-navigation-horizontal',
  standalone: false,
  templateUrl: './filter-navigation-horizontal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FilterNavigationHorizontalComponent {
  readonly filterNavigation = input.required<FilterNavigation>();
  readonly applyFilter = output<{
    searchParameter: URLFormParams;
  }>();
}
