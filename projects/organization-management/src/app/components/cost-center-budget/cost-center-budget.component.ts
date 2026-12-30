import { ChangeDetectionStrategy, Component, OnChanges, SimpleChanges, input } from '@angular/core';

import { CostCenter } from 'ish-core/models/cost-center/cost-center.model';

@Component({
  selector: 'ish-cost-center-budget',
  standalone: false,
  templateUrl: './cost-center-budget.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CostCenterBudgetComponent implements OnChanges {
  readonly costCenter = input.required<CostCenter>();
  readonly progressBarClass = input<string>(undefined);

  spentBudgetPercentage: number;
  remainingBudgetPercentage: number;

  ngOnChanges(changes: SimpleChanges<CostCenterBudgetComponent>) {
    if (changes.costCenter) {
      this.calculate();
    }
  }

  private calculate() {
    const costCenter = this.costCenter();
    if (costCenter) {
      this.spentBudgetPercentage =
        costCenter.budget.value === 0 ? 0 : costCenter.spentBudget?.value / costCenter.budget.value;
      this.remainingBudgetPercentage =
        costCenter.budget.value === 0 ? 0 : costCenter.remainingBudget.value / costCenter.budget.value;
    }
  }

  get progressBarWidth() {
    return Math.min(this.spentBudgetPercentage, 1);
  }
}
