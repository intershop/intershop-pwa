import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormlyFieldConfig, FormlyModule as FormlyBaseModule } from '@ngx-formly/core';
import { of } from 'rxjs';
import { instance, mock, when } from 'ts-mockito';

import { AppFacade } from 'ish-core/facades/app.facade';
import { Country } from 'ish-core/models/country/country.model';
import {
  ADDRESS_FORM_CONFIGURATION,
  AddressFormConfigurationProvider,
} from 'ish-shared/formly-address-forms/configurations/address-form-configuration.provider';
import { AddressFormConfiguration } from 'ish-shared/formly-address-forms/configurations/address-form.configuration';
import { FormlyTestingExampleComponent } from 'ish-shared/formly/dev/testing/formly-testing-example/formly-testing-example.component';

import { FormlyAddressFormComponent } from './formly-address-form.component';

const configurations: Record<string, FormlyFieldConfig[]> = {
  default: [
    {
      key: 'firstName',
      type: 'ish-text-input-field',
      props: {
        label: 'default input',
        required: true,
      },
    },
  ],
  exampleCountry: [
    {
      key: 'firstName',
      type: 'ish-text-input-field',
      props: {
        label: 'example input',
        required: true,
      },
    },
    {
      key: 'lastName',
      type: 'ish-text-input-field',
      props: {
        label: 'last name',
      },
    },
  ],
  b2b: [
    {
      key: 'companyName1',
      type: 'ish-text-input-field',
      props: {
        label: 'example input',
        required: true,
      },
    },
  ],
  email: [
    {
      key: 'email',
      type: 'ish-text-input-field',
      props: {
        label: 'email',
      },
    },
  ],
};

const models = {
  default: {
    firstName: '',
  },
  exampleCountry: {
    firstName: '',
    lastName: '',
  },
  b2b: {
    companyName1: '',
  },
};

class AddressFormDefaultConfigurationMock extends AddressFormConfiguration {
  countryCode = 'default';

  getModel() {
    if (this.businessCustomer) {
      return this.email ? { ...models.b2b, email: '' } : models.b2b;
    }
    return models.default;
  }

  getFieldConfiguration() {
    if (this.businessCustomer) {
      return this.email ? [...configurations.b2b, ...configurations.email] : configurations.b2b;
    }
    return configurations.default;
  }
}

class AddressFormExampleConfigurationMock extends AddressFormConfiguration {
  countryCode = 'exampleCountry';

  getModel() {
    return models.exampleCountry;
  }

  getFieldConfiguration() {
    return configurations.exampleCountry;
  }
}

describe('Formly Address Form Component', () => {
  let component: FormlyAddressFormComponent;
  let fixture: ComponentFixture<FormlyAddressFormComponent>;
  let element: HTMLElement;
  const appFacade = mock(AppFacade);

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [FormlyAddressFormComponent],
      imports: [
        FormlyBaseModule.forRoot({
          types: [
            {
              name: 'ish-text-input-field',
              component: FormlyTestingExampleComponent,
            },
            {
              name: 'ish-search-select-field',
              component: FormlyTestingExampleComponent,
            },
          ],
        }),
      ],
      providers: [
        { provide: ADDRESS_FORM_CONFIGURATION, useClass: AddressFormDefaultConfigurationMock, multi: true },
        { provide: ADDRESS_FORM_CONFIGURATION, useClass: AddressFormExampleConfigurationMock, multi: true },
        { provide: AppFacade, useFactory: () => instance(appFacade) },
        AddressFormConfigurationProvider,
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(FormlyAddressFormComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement;
    fixture.componentRef.setInput('parentForm', undefined);

    when(appFacade.countries$()).thenReturn(
      of([
        { countryCode: 'default', name: 'default' },
        { countryCode: 'exampleCountry', name: 'exampleCountry' },
      ] as Country[])
    );
  });

  it('should be created', () => {
    fixture.detectChanges();

    expect(component).toBeTruthy();
    expect(element).toBeTruthy();
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should always start with default configuration and render correctly', () => {
    fixture.detectChanges();

    expect(element.querySelector('[data-testing-id="countryCode"]')).toBeTruthy();
    expect(element.querySelector('[data-testing-id="firstName"]')).toBeTruthy();
  });

  it('should switch to exampleCountry form on country change', async () => {
    fixture.detectChanges();
    // wait for the asynchronous formly build notification, otherwise the zone does not become stable to emit the model change
    await fixture.whenStable();

    component.addressForm.get('countryCode').setValue('exampleCountry');
    component.addressForm.get('countryCode').markAsDirty();
    // trigger two change detection cycles: one to have formly read the changed form and load the configuration. Another to apply the updated configuration in the DOM
    fixture.detectChanges();
    fixture.detectChanges();
    expect(element.querySelector('[data-testing-id="countryCode"]')).toBeTruthy();
    expect(component.addressModel.countryCode).toEqual('exampleCountry');
    expect(element.querySelector('[data-testing-id="firstName"]')).toBeTruthy();
    expect(element.querySelector('[data-testing-id="lastName"]')).toBeTruthy();
  });

  it('should display b2b config if businessCustomer flag is true', () => {
    fixture.componentRef.setInput('businessCustomer', true);
    fixture.detectChanges();
    expect(element.querySelector('[data-testing-id="companyName1"')).toBeTruthy();
  });

  it('should display email field if businessCustomer and email flags are true', () => {
    fixture.componentRef.setInput('businessCustomer', true);
    fixture.componentRef.setInput('email', true);
    fixture.detectChanges();
    expect(element.querySelector('[data-testing-id="email"]')).toBeTruthy();
  });

  it('should not display email field if email flag is false', () => {
    fixture.componentRef.setInput('businessCustomer', true);
    fixture.componentRef.setInput('email', false);
    fixture.detectChanges();
    expect(element.querySelector('[data-testing-id="email"]')).toBeFalsy();
  });

  it('should not display email field if businessCustomer flag is false', () => {
    fixture.componentRef.setInput('businessCustomer', false);
    fixture.componentRef.setInput('email', true);
    fixture.detectChanges();
    expect(element.querySelector('[data-testing-id="email"]')).toBeFalsy();
  });
});
