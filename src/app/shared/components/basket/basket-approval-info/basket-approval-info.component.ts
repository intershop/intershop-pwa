import { ChangeDetectionStrategy, Component, input, viewChild } from '@angular/core';

import { BasketApproval } from 'ish-core/models/basket-approval/basket-approval.model';
import { ModalDialogLinkComponent } from 'ish-shared/components/common/modal-dialog-link/modal-dialog-link.component';

/**
 * Displays the basket approval info (link with modal)
 *
 */
@Component({
  selector: 'ish-basket-approval-info',
  standalone: false,
  templateUrl: './basket-approval-info.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BasketApprovalInfoComponent {
  readonly approval = input.required<BasketApproval>();

  readonly modalComponent = viewChild(ModalDialogLinkComponent);

  /**
   * Callback function to hide modal dialog (used with ishServerHtml). - is needed for closing the dialog after the user clicks a message link
   */
  get callbackHideDialogModal() {
    return () => {
      this.modalComponent().hide();
    };
  }
}
