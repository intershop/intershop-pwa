import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { UserBudget } from '../../../models/user-budget/user-budget.model';

/**
 * displays the user budget and the appropriate budget bar
 */
@Component({
  selector: 'ish-user-detail-budget',
  standalone: false,
  templateUrl: './user-detail-budget.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserDetailBudgetComponent {
  readonly budget = input.required<UserBudget>();
}
