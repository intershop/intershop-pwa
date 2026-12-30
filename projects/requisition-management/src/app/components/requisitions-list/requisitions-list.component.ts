import { ChangeDetectionStrategy, Component, input, viewChild } from '@angular/core';

import { RequisitionManagementFacade } from '../../facades/requisition-management.facade';
import { Requisition, RequisitionStatus } from '../../models/requisition/requisition.model';
import { RequisitionRejectDialogComponent } from '../requisition-reject-dialog/requisition-reject-dialog.component';

export type RequisitionColumnsType =
  | 'actions'
  | 'approvalDate'
  | 'approver'
  | 'buyer'
  | 'creationDate'
  | 'lineItems'
  | 'orderNo'
  | 'orderNoSimple'
  | 'orderTotal'
  | 'rejectionDate'
  | 'requisitionNo';
@Component({
  selector: 'ish-requisitions-list',
  standalone: false,
  templateUrl: './requisitions-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RequisitionsListComponent {
  /**
   * The requisitions to be listed
   */
  readonly requisitions = input<Requisition[]>(undefined);
  readonly status = input<RequisitionStatus>('PENDING');
  readonly columnsToDisplay = input<RequisitionColumnsType[]>(undefined);

  readonly rejectDialog = viewChild<RequisitionRejectDialogComponent>('rejectDialog');

  private selectedRequisitionId: string;

  constructor(private requisitionManagementFacade: RequisitionManagementFacade) {}

  approveRequisition(requisitionId: string) {
    this.requisitionManagementFacade.updateRequisitionStatusFromList$(requisitionId, 'APPROVED');
  }

  openRejectDialog(requisitionId: string) {
    this.selectedRequisitionId = requisitionId;
    this.rejectDialog().show();
  }

  rejectRequisition(comment: string) {
    if (!this.selectedRequisitionId) {
      return;
    }
    this.requisitionManagementFacade.updateRequisitionStatusFromList$(this.selectedRequisitionId, 'REJECTED', comment);
    this.selectedRequisitionId = undefined;
  }
}
