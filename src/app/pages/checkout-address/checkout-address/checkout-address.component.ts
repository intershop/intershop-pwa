import { ChangeDetectionStrategy, Component, OnInit, input, output } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';

import { CheckoutFacade } from 'ish-core/facades/checkout.facade';
import { Address } from 'ish-core/models/address/address.model';
import { Basket } from 'ish-core/models/basket/basket.model';
import { HttpError } from 'ish-core/models/http-error/http-error.model';

/**
 * The Checkout Address Component renders the checkout address page. On this page the user can change invoice and shipping address and create a new invoice or shipping address, respectively.
 */
@Component({
  selector: 'ish-checkout-address',
  standalone: false,
  templateUrl: './checkout-address.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckoutAddressComponent implements OnInit {
  readonly basket = input.required<Basket>();
  readonly error = input<HttpError>(undefined);

  readonly nextStep = output<void>();

  eligibleAddresses$: Observable<Address[]>;

  // visible-for-testing
  submitted = false;
  active: 'invoice' | 'shipping';

  constructor(private checkoutFacade: CheckoutFacade) {}

  ngOnInit(): void {
    this.eligibleAddresses$ = this.checkoutFacade.eligibleAddresses$().pipe(shareReplay(1));
  }

  /**
   * leads to next checkout page (checkout shipping)
   */
  goToNextStep() {
    this.submitted = true;
    if (!this.nextDisabled) {
      this.nextStep.emit();
    }
  }

  get nextDisabled() {
    const basket = this.basket();
    return basket && (!basket.invoiceToAddress || !basket.commonShipToAddress) && this.submitted;
  }

  invoiceCollapsed(value: boolean) {
    if (!value) {
      this.active = 'invoice';
    }
  }

  shippingCollapsed(value: boolean) {
    if (!value) {
      this.active = 'shipping';
    }
  }
}
