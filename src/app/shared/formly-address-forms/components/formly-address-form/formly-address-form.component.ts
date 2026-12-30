import { ChangeDetectionStrategy, Component, OnChanges, OnInit, SimpleChanges, input } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { FormlyFieldConfig, FormlyFormOptions } from '@ngx-formly/core';
import { Observable } from 'rxjs';
import { filter, map, shareReplay, tap } from 'rxjs/operators';

import { AppFacade } from 'ish-core/facades/app.facade';
import { Address } from 'ish-core/models/address/address.model';
import { SelectOption } from 'ish-core/models/select-option/select-option.model';
import { AddressFormConfigurationProvider } from 'ish-shared/formly-address-forms/configurations/address-form-configuration.provider';

/**
 * Address Form Component that reconfigures itself when a new country is selected.
 * Gets field configurations from the `AddressFormConfigurationProvider`.
 *
 * @param parentForm - the parent FormGroup that the address form will belong to
 * @param businessCustomer - whether the address form is for a business customer
 * @param shortForm - whether the address form is in long or short format
 * @param email - whether the email field is part of this form (set to false when an external extension form handles it)
 * @param prefilledAddress - a collection of key-value pairs that will be used to prefill the form
 *
 * @example
 * <ish-formly-address-form
      [businessCustomer]="isBusinessCustomer$ | async"
      [parentForm]="formGroup"
      [shortForm]="true"
   />
 */
@Component({
  selector: 'ish-formly-address-form',
  standalone: false,
  templateUrl: './formly-address-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormlyAddressFormComponent implements OnInit, OnChanges {
  readonly parentForm = input.required<FormGroup>();
  readonly businessCustomer = input<boolean>(undefined);
  readonly shortForm = input<boolean>(undefined);
  readonly email = input(true);
  readonly prefilledAddress = input<Partial<Address>>(undefined);

  private countryCode = '';

  private countries$: Observable<SelectOption[]>;

  addressForm: FormGroup;
  addressModel: { [key: string]: unknown; countryCode: string };
  addressFields: FormlyFieldConfig[];
  addressOptions: FormlyFormOptions = {
    formState: {},
  };

  constructor(
    private appFacade: AppFacade,
    private afcProvider: AddressFormConfigurationProvider
  ) {}

  ngOnInit(): void {
    this.countries$ = this.appFacade.countries$()?.pipe(
      filter(countries => !!countries?.length),
      map(countries => countries?.map(country => ({ value: country.countryCode, label: country.name }))),
      tap(() => this.fillForm(this.prefilledAddress())),
      shareReplay(1)
    );
    this.initForm();
    this.parentForm()?.setControl('address', this.addressForm);
  }

  ngOnChanges(c: SimpleChanges<FormlyAddressFormComponent>) {
    if (c.prefilledAddress) {
      this.fillForm(c.prefilledAddress.currentValue);
    }
  }

  handleCountryChange(model: { countryCode: string }) {
    // extract old and new countryCode
    const prevCountryCode = this.countryCode;
    this.countryCode = model.countryCode;

    if (model.countryCode !== prevCountryCode) {
      const configuration = this.afcProvider.getConfiguration(
        model.countryCode,
        this.businessCustomer(),
        this.shortForm(),
        this.email()
      );

      // assign new form, model and fields
      this.addressForm = new FormGroup({
        countryCode: new FormControl(''),
      });
      this.addressModel = {
        countryCode: model.countryCode,
        ...configuration.getModel(this.addressModel),
      };

      this.addressFields = [this.createCountrySelectField()].concat(
        configuration.getFieldConfiguration(model.countryCode)
      );

      this.addressModel.countryCode = model.countryCode;
      this.addressForm.updateValueAndValidity();
      if (model.countryCode) {
        this.addressForm.get('countryCode').markAsDirty();
      }

      this.parentForm()?.setControl('address', this.addressForm);
    }
  }

  private createCountrySelectField(): FormlyFieldConfig {
    const countryFormFieldConfig = this.addressFields?.find(field => field.fieldGroup?.[0]?.key === 'countryCode');

    /* prevent re-initializing the country select field so the tab-focus doesn't get lost when selecting a country and the form is updated
   this also allows for a correct selection via the arrow keys when the select box dropdown isn't opened */
    return this.addressModel.countryCode !== undefined && countryFormFieldConfig
      ? countryFormFieldConfig
      : {
          fieldGroup: [
            {
              key: 'countryCode',
              type: 'ish-search-select-field',
              props: {
                required: true,
                label: 'account.address.country.label',
                forceRequiredStar: true,
                placeholder: 'account.option.select.text',
                options: this.countries$,
              },
              validation: {
                messages: {
                  required: 'account.address.country.error.default',
                },
              },
            },
          ],
        };
  }

  private initForm() {
    const configuration = this.afcProvider.getConfiguration(
      'default',
      this.businessCustomer(),
      this.shortForm(),
      this.email()
    );
    this.addressForm = new FormGroup({});
    this.addressModel = {
      countryCode: '',
      ...configuration.getModel(),
    };
    this.addressFields = [this.createCountrySelectField()].concat(configuration.getFieldConfiguration());
  }

  private fillForm(prefilledAddress: Partial<Address> = {}) {
    if (!this.addressForm) {
      return;
    }
    if (Object.keys(prefilledAddress).length === 0) {
      this.addressModel = {
        countryCode: '',
      };
    }

    this.addressModel.countryCode = prefilledAddress.countryCode;
    this.handleCountryChange(this.addressModel);
    this.addressModel = {
      countryCode: this.addressModel.countryCode,
      ...prefilledAddress,
    };
    this.addressForm.updateValueAndValidity();
  }
}
