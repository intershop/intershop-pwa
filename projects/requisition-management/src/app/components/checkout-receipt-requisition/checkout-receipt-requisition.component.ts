import { ChangeDetectionStrategy, Component, OnInit, input } from '@angular/core';
import { Observable } from 'rxjs';

import { Basket } from 'ish-core/models/basket/basket.model';
import { GenerateLazyComponent } from 'ish-core/utils/module-loader/generate-lazy-component.decorator';

import { RequisitionManagementFacade } from '../../facades/requisition-management.facade';
import { Requisition } from '../../models/requisition/requisition.model';

@GenerateLazyComponent()
@Component({
  selector: 'ish-checkout-receipt-requisition',
  standalone: false,
  templateUrl: './checkout-receipt-requisition.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckoutReceiptRequisitionComponent implements OnInit {
  readonly basket = input.required<Basket>();

  requisition$: Observable<Requisition>;

  constructor(private requisitionManagementFacade: RequisitionManagementFacade) {}

  ngOnInit() {
    const basket = this.basket();
    if (basket) {
      this.requisition$ = this.requisitionManagementFacade.requisition$(basket.id);
    }
  }
}
