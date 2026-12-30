import { ChangeDetectionStrategy, Component, OnChanges, input, output, viewChild } from '@angular/core';
import { FormGroupDirective, UntypedFormGroup } from '@angular/forms';

import { CheckoutFacade } from 'ish-core/facades/checkout.facade';
import { Basket } from 'ish-core/models/basket/basket.model';
import { HttpError } from 'ish-core/models/http-error/http-error.model';
import { markAsDirtyRecursive } from 'ish-shared/forms/utils/form-utils';

/**
 * The Checkout Address Anonymous Component renders the initial checkout address page of an anonymous user. On this page the user can either login or checkout as guest by entering an invoice and (optionally) shipping address.
 * See also {@link CheckoutAddressPageContainerComponent}
 *
 * @example
 * <ish-checkout-address-anonymous
 *  [basket]="basket$ | async"
 *  [error]="(basketError$ | async) || (addressesError$ | async)"
 *  (createBasketAddress)="createBasketAddress($event)"
 * />
 */
@Component({
  selector: 'ish-checkout-address-anonymous',
  standalone: false,
  templateUrl: './checkout-address-anonymous.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckoutAddressAnonymousComponent implements OnChanges {
  readonly basket = input.required<Basket>();
  readonly error = input<HttpError>(undefined);

  readonly nextStep = output<void>();

  readonly addressForm = viewChild<FormGroupDirective>('addressForm');

  form = new UntypedFormGroup({});

  // visible-for-testing
  isAddressFormCollapsed = true;

  constructor(private checkoutFacade: CheckoutFacade) {}
  /**
    jumps to nextPage as soon as basket invoice and shipping addresses are set.
   */
  ngOnChanges() {
    if (this.isNextStepAvailable()) {
      this.nextStep.emit();
    }
  }

  /**
   * checks, if all data are available to jump to the next checkout step
   */
  private isNextStepAvailable() {
    const basket = this.basket();
    return basket?.invoiceToAddress && basket.commonShipToAddress;
  }

  isRecurringOrder() {
    return this.basket()?.recurrence;
  }

  showAddressForm() {
    this.isAddressFormCollapsed = false;
    // do not close address form immediately to show possible server errors
  }

  cancelAddressForm() {
    this.isAddressFormCollapsed = true;

    const addressForm = this.addressForm();
    addressForm.resetForm();
    addressForm.control.get('additionalAddressAttributes')?.reset();
    addressForm.control.get('shipOptions').setValue({
      shipOption: 'shipToInvoiceAddress',
    });
  }

  /**
   * submits address form and leads to next checkout page (checkout shipping)
   */
  submitAddressForm() {
    if (this.form.invalid) {
      markAsDirtyRecursive(this.form);
      return;
    }

    // submit address form
    const invoiceAddress = {
      ...this.form.get('invoiceAddress').value.address,
      email: this.form.get('additionalAddressAttributes').value.email,
    };

    const shippingAddress =
      this.form.get('shipOptions').value.shipOption === 'shipToInvoiceAddress'
        ? undefined
        : this.form.get('shippingAddress').value.address;

    if (this.form.get('additionalAddressAttributes').get('taxationID')) {
      if (this.form.get('additionalAddressAttributes').value.taxationID) {
        this.checkoutFacade.setBasketCustomAttribute({
          name: 'taxationID',
          value: this.form.get('additionalAddressAttributes').value.taxationID,
        });
      } else {
        this.checkoutFacade.deleteBasketCustomAttribute('taxationID');
      }
    }

    if (shippingAddress) {
      this.checkoutFacade.createBasketAddress(invoiceAddress, 'invoice');
      this.checkoutFacade.createBasketAddress(shippingAddress, 'shipping');
    } else {
      this.checkoutFacade.createBasketAddress(invoiceAddress, 'any');
    }
  }

  get isShippingAddressFormExpanded() {
    return this.form?.get('shipOptions').value.shipOption === 'shipToDifferentAddress';
  }
}
