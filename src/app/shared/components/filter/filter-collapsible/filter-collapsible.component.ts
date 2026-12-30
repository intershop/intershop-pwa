import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

import { Filter } from 'ish-core/models/filter/filter.model';

@Component({
  selector: 'ish-filter-collapsible',
  standalone: false,
  templateUrl: './filter-collapsible.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FilterCollapsibleComponent {
  readonly filterElement = input.required<Filter>();
  readonly collapsed = model<boolean>();

  toggle() {
    this.collapsed.update(collapsed => !collapsed);
  }
}
