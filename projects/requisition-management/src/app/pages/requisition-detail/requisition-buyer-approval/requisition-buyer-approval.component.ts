import { ChangeDetectionStrategy, Component, OnChanges, input } from '@angular/core';

import { Price } from 'ish-core/models/price/price.model';

import { Requisition } from '../../../models/requisition/requisition.model';

/**
 * The buyer approval info box
 *
 */
@Component({
  selector: 'ish-requisition-buyer-approval',
  standalone: false,
  templateUrl: './requisition-buyer-approval.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RequisitionBuyerApprovalComponent implements OnChanges {
  readonly requisition = input.required<Requisition>();

  orderTotal: Price;
  spentPercentage: number;
  spentPercentageIncludingThisRequisition: number;
  leftPercentage: number;

  ngOnChanges() {
    this.calculate();
  }

  /**  calculates all displayed prices and percentages */
  // eslint-disable-next-line complexity
  private calculate() {
    const requisition = this.requisition();
    if (requisition) {
      this.orderTotal = {
        type: 'Money',
        value:
          requisition.userBudget?.budgetPriceType === 'gross'
            ? requisition.totals?.total?.gross
            : requisition.totals?.total?.net,
        currency: requisition.totals.total.currency,
      };

      this.spentPercentage =
        requisition.userBudget?.spentBudget?.value && requisition.userBudget.budget?.value
          ? requisition.userBudget.spentBudget.value / requisition.userBudget.budget.value
          : 0;
      this.leftPercentage = this.spentPercentage < 1 ? 1 - this.spentPercentage : 0;

      const spentBudgetIncludingThisOrder = requisition.userBudget?.spentBudgetIncludingThisRequisition;

      this.spentPercentageIncludingThisRequisition =
        spentBudgetIncludingThisOrder?.value && requisition.userBudget?.budget?.value
          ? spentBudgetIncludingThisOrder.value / requisition.userBudget?.budget.value
          : 0;
    }
  }
}
