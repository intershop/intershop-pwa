import {
  ChangeDetectionStrategy,
  Component,
  OnChanges,
  OnInit,
  SimpleChanges,
  input,
  output,
  viewChild,
} from '@angular/core';
import { FormGroup, FormGroupDirective } from '@angular/forms';
import { Observable } from 'rxjs';
import { map, withLatestFrom } from 'rxjs/operators';

import { AccountFacade } from 'ish-core/facades/account.facade';
import { FeatureToggleService } from 'ish-core/feature-toggle.module';
import { Address } from 'ish-core/models/address/address.model';

/**
 * The Customer Address Form Component renders an address form with apply/cancel buttons so that the user can create or edit an address.
 * When the user submits the form the new/changed address will be sent to the parent component.
 *
 * @example
 * <ish-customer-address-form
      [address]="basket.invoiceToAddress"
      [resetForm]="resetForm"
      (save)="createCustomerInvoiceAddress($event)"
      (cancel)="cancelCreateCustomerInvoiceAddress()"
   />
 */
@Component({
  selector: 'ish-formly-customer-address-form',
  standalone: false,
  templateUrl: './formly-customer-address-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormlyCustomerAddressFormComponent implements OnInit, OnChanges {
  readonly address = input<Partial<Address>>(undefined);
  // not-dead-code
  readonly resetForm = input(false);
  // display address extension form fields
  readonly extension = input(false);

  readonly save = output<Address>();
  readonly cancelForm = output();

  form: FormGroup;
  extensionForm: FormGroup = new FormGroup({});

  extensionModel: { email: string };

  businessCustomer$: Observable<boolean>;

  readonly addressForm = viewChild<FormGroupDirective>('addressForm');

  constructor(
    private accountFacade: AccountFacade,
    private featureToggleService: FeatureToggleService
  ) {}

  get buttonLabel() {
    return Object.keys(this.address() ?? {}).length > 0
      ? 'account.addresses.update_address.button.label'
      : 'account.addresses.create_address.button.label';
  }

  ngOnInit() {
    this.businessCustomer$ = this.accountFacade.isBusinessCustomer$.pipe(
      withLatestFrom(this.accountFacade.isLoggedIn$),
      map(([isBusinessCustomer, isLoggedIn]) =>
        isBusinessCustomer || isLoggedIn
          ? isBusinessCustomer
          : this.featureToggleService.enabled('businessCustomerRegistration')
      )
    );

    // create form for creating a new address
    this.form = new FormGroup({
      address: new FormGroup({}),
      additionalAddressAttributes: this.extensionForm,
    });
  }

  /**
   * Trigger reset form from parent.
   */
  ngOnChanges(c: SimpleChanges<FormlyCustomerAddressFormComponent>) {
    this.doResetForm(c.resetForm?.currentValue);

    const address = this.address();
    this.extensionModel = address ? { email: address.email } : undefined;
  }

  private doResetForm(resetForm: boolean) {
    if (resetForm && this.form) {
      this.addressForm().resetForm();
      this.form.reset();
    }
  }

  submitForm() {
    if (this.form.invalid) {
      this.form.get('address')?.updateValueAndValidity();
      this.extensionForm.updateValueAndValidity();
      return;
    }

    // build address from form data and send it to the parent
    let formAddress: Address = this.form.value.address;
    const address = this.address();
    if (address) {
      // update form values in the original address
      formAddress = { ...address, mainDivisionCode: '', ...formAddress };
    }
    if (this.extension()) {
      formAddress = { ...formAddress, email: this.extensionForm.get('email')?.value };
    }
    this.save.emit(formAddress);
  }

  emitCancelForm() {
    this.cancelForm.emit();
  }
}
