import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { NgbPopover } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe, provideTranslateService } from '@ngx-translate/core';
import { MockComponent, MockDirective } from 'ng-mocks';
import { EMPTY } from 'rxjs';
import { anything, deepEqual, instance, mock, spy, verify, when } from 'ts-mockito';

import { PaymentMethod } from 'ish-core/models/payment-method/payment-method.model';
import { ScriptLoaderService } from 'ish-core/utils/script-loader/script-loader.service';
import { FormControlFeedbackComponent } from 'ish-shared/forms/components/form-control-feedback/form-control-feedback.component';
import { ShowFormFeedbackDirective } from 'ish-shared/forms/directives/show-form-feedback.directive';

import { PaymentSaveCheckboxComponent } from '../formly/payment-save-checkbox/payment-save-checkbox.component';

import { PaymentCybersourceCreditcardComponent } from './payment-cybersource-creditcard.component';

describe('Payment Cybersource Creditcard Component', () => {
  let component: PaymentCybersourceCreditcardComponent;
  let fixture: ComponentFixture<PaymentCybersourceCreditcardComponent>;
  let element: HTMLElement;
  let scriptLoader: ScriptLoaderService;

  beforeEach(async () => {
    scriptLoader = mock(ScriptLoaderService);
    when(scriptLoader.load(anything(), anything())).thenReturn(EMPTY);

    await TestBed.configureTestingModule({
      declarations: [
        MockComponent(FormControlFeedbackComponent),
        MockComponent(PaymentSaveCheckboxComponent),
        MockDirective(ShowFormFeedbackDirective),
        PaymentCybersourceCreditcardComponent,
      ],
      imports: [MockDirective(NgbPopover), ReactiveFormsModule, TranslatePipe],
      providers: [
        { provide: ScriptLoaderService, useFactory: () => instance(scriptLoader) },
        provideTranslateService(),
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(PaymentCybersourceCreditcardComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement;

    component.paymentMethod = {
      id: 'CyberSource_CreditCard',
      saveAllowed: false,
    } as PaymentMethod;
  });

  it('should be created', () => {
    expect(component).toBeTruthy();
    expect(element).toBeTruthy();
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should emit cancel event when cancelNewPaymentInstrument is triggered', () => {
    fixture.detectChanges();

    const emitter = spy(component.cancelPayment);

    component.cancelNewPaymentInstrument();
    verify(emitter.emit()).once();
  });

  it('should emit submit event if submit call back returns with no error and parameter form is valid', () => {
    fixture.detectChanges();
    const emitter = spy(component.submitPayment);

    const payloadjson = {
      content: {
        paymentInformation: {
          card: {
            number: {
              maskedValue: '4111 1111 1111 1111',
              detectedCardTypes: '001',
            },
            expirationMonth: { value: '08' },
            expirationYear: { value: '2028' },
          },
        },
      },
      iss: 'test',
      exp: '123423',
      iat: 'test',
      jti: 'test',
    };
    const payload = window.btoa(JSON.stringify(payloadjson));

    component.cyberSourceCreditCardForm.controls.expirationMonth.setValue('08');
    component.cyberSourceCreditCardForm.controls.expirationYear.setValue('2028');
    component.expirationMonthVal = '08';
    component.expirationYearVal = '2028';
    component.submitCallback(undefined, 'header.' + `${payload}` + '.signature');

    verify(emitter.emit(anything())).once();
  });

  it('should not emit submit event if submit call back returns with no error and parameter form is invalid', () => {
    fixture.detectChanges();
    const emitter = spy(component.submitPayment);

    const payloadjson = {
      content: {
        paymentInformation: {
          card: {
            number: {
              maskedValue: '4111 1111 1111 1111',
              detectedCardTypes: '001',
            },
            expirationMonth: { value: '08' },
            expirationYear: { value: '2023' },
          },
        },
      },
      iss: 'test',
      exp: '123423',
      iat: 'test',
      jti: 'test',
    };
    const payload = window.btoa(JSON.stringify(payloadjson));

    component.expirationMonthVal = '08';
    component.expirationYearVal = '2023';
    component.submitCallback(undefined, 'header.' + `${payload}` + '.signature');

    verify(emitter.emit(anything())).never();
  });

  it('should show an error if submit call back returns with an error', () => {
    fixture.detectChanges();
    component.submitCallback({ details: [{ location: 'number', message: 'error in card number' }] }, undefined);

    expect(component.errorMessage.number.message).toEqual('checkout.credit_card.number.error.invalid');
  });

  describe('loadScript', () => {
    function activateWithClientLibrary(clientLibrary: string) {
      const payload = window.btoa(
        JSON.stringify({ ctx: [{ data: { clientLibrary, clientLibraryIntegrity: 'sha256-abc' } }] })
      );
      component.paymentMethod = {
        ...component.paymentMethod,
        hostedPaymentPageParameters: [{ name: 'flexkeyId', value: `header.${payload}.signature` }],
      };
      component.activated = true;
      component.ngOnChanges();
    }

    it('should load the client library from Cybersource with its integrity hash', () => {
      activateWithClientLibrary('https://flex.cybersource.com/microform/bundle/v2.0/flex-microform.min.js');

      verify(
        scriptLoader.load(
          'https://flex.cybersource.com/microform/bundle/v2.0/flex-microform.min.js',
          deepEqual({ type: 'module', integrity: 'sha256-abc' })
        )
      ).once();
      expect(component.errorMessage.general.message).toBeFalsy();
    });

    it('should not load a client library from another origin', () => {
      activateWithClientLibrary('https://flex.cybersource.com.example.com/flex-microform.min.js');

      verify(scriptLoader.load(anything(), anything())).never();
      expect(component.errorMessage.general.message).toEqual('checkout.credit_card.config.error.notFound');
    });
  });
});
