import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Recurrence } from 'ish-core/models/recurrence/recurrence.model';

@Component({
  selector: 'ish-order-recurrence',
  standalone: false,
  templateUrl: './order-recurrence.component.html',
  styleUrls: ['./order-recurrence.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderRecurrenceComponent {
  readonly recurrence = input.required<Recurrence>();
  readonly labelCssClass = input<string>(undefined);
  readonly valueCssClass = input<string>(undefined);
}
