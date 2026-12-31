import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

import { AccountFacade } from 'ish-core/facades/account.facade';
import { RecurringOrder } from 'ish-core/models/recurring-order/recurring-order.model';
import { ModalDialogComponent } from 'ish-shared/components/common/modal-dialog/modal-dialog.component';

export type RecurringOrderColumnsType =
  | 'actions'
  | 'buyer'
  | 'creationDate'
  | 'frequency'
  | 'lastOrderDate'
  | 'nextOrderDate'
  | 'orderTotal'
  | 'recurringOrderNo';

@Component({
  selector: 'ish-recurring-order-list',
  standalone: false,
  templateUrl: './recurring-order-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecurringOrderListComponent {
  readonly recurringOrders = input.required<RecurringOrder[]>();
  readonly columnsToDisplay = input<RecurringOrderColumnsType[]>([
    'recurringOrderNo',
    'creationDate',
    'frequency',
    'lastOrderDate',
    'nextOrderDate',
    'orderTotal',
    'actions',
  ]);
  // decides whether the recurring orders of the customer or the logged-in user are returned
  // - context 'ADMIN' for the customer
  // - otherwise for the logged-in user
  readonly context = input<string>(undefined);

  constructor(
    private accountFacade: AccountFacade,
    private translate: TranslateService
  ) {}

  /** Emits the id of the recurring order to delete. */
  delete(recurringOrderId: string) {
    this.accountFacade.deleteRecurringOrder(recurringOrderId);
  }

  /** Emits id and active state to update the active state for the recurring order */
  switchActiveStatus(recurringOrder: { active: boolean; id: string }) {
    this.accountFacade.setActiveRecurringOrder(recurringOrder.id, recurringOrder.active);
  }

  /** Determine the heading of the delete modal and opens the modal. */
  openDeleteConfirmationDialog(recurringOrder: RecurringOrder, modal: ModalDialogComponent<string>) {
    modal.options().titleText = this.translate.instant('account.recurring_order.delete_dialog.header', {
      0: recurringOrder.documentNo,
    });
    modal.show(recurringOrder.id);
  }
}
