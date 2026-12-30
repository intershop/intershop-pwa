import { ChangeDetectionStrategy, Component, OnChanges, input } from '@angular/core';

import { Price } from 'ish-core/models/price/price.model';

import { UserBudget } from '../../models/user-budget/user-budget.model';

/**
 * displays the user budget and the appropriate budget bar
 */
@Component({
  selector: 'ish-user-budget',
  standalone: false,
  templateUrl: './user-budget.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserBudgetComponent implements OnChanges {
  readonly budget = input<UserBudget>(undefined);
  readonly progressBarClass = input<string>(undefined);

  usedBudget: Price;
  usedBudgetPercentage: number;
  remainingBudgetPercentage: number;

  ngOnChanges(): void {
    if (this.isBudgetDefined()) {
      this.calculate();
    }
  }

  private isBudgetDefined(): boolean {
    const budget = this.budget();
    return !!budget?.budget && !!budget?.remainingBudget;
  }

  private calculate() {
    this.usedBudget = this.budget().spentBudget;
    const budget = this.budget();
    this.usedBudgetPercentage = budget.budget.value === 0 ? 0 : this.usedBudget?.value / budget.budget.value;
    const budgetValue = this.budget();
    this.remainingBudgetPercentage =
      budgetValue.budget.value === 0 ? 0 : budgetValue.remainingBudget.value / budgetValue.budget.value;
  }
}
