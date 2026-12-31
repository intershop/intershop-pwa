import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Recurrence } from 'ish-core/models/recurrence/recurrence.model';

@Component({
  selector: 'ish-basket-recurrence-summary',
  standalone: false,
  templateUrl: './basket-recurrence-summary.component.html',
  styleUrls: ['./basket-recurrence-summary.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BasketRecurrenceSummaryComponent {
  readonly recurrence = input.required<Recurrence>();
}
