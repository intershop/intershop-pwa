import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, UntypedFormGroup } from '@angular/forms';
import { FormlyModule } from '@ngx-formly/core';
import { TranslatePipe, provideTranslateService } from '@ngx-translate/core';
import { MockComponent, MockDirective, MockPipe } from 'ng-mocks';
import { of } from 'rxjs';
import { anything, instance, mock, spy, verify, when } from 'ts-mockito';

import { ServerHtmlDirective } from 'ish-core/directives/server-html.directive';
import { AppFacade } from 'ish-core/facades/app.facade';
import { PaymentMethod } from 'ish-core/models/payment-method/payment-method.model';
import { ServerSettingPipe } from 'ish-core/pipes/server-setting.pipe';
import { BasketMockData } from 'ish-core/utils/dev/basket-mock-data';
import { PaypalConfigService } from 'ish-core/utils/paypal/paypal-config/paypal-config.service';
import { PaymentPaypalComponent } from 'ish-shared/components/payment/payment-paypal/payment-paypal.component';

import { CheckoutReviewTacFieldComponent } from '../formly/checkout-review-tac-field/checkout-review-tac-field.component';

import { CheckoutReviewSubmitComponent } from './checkout-review-submit.component';

describe('Checkout Review Submit Component', () => {
  let component: CheckoutReviewSubmitComponent;
  let fixture: ComponentFixture<CheckoutReviewSubmitComponent>;
  let element: HTMLElement;
  let appFacade: AppFacade;

  beforeEach(async () => {
    appFacade = mock(AppFacade);
    when(appFacade.serverSetting$<boolean>('basket.termsAndConditions')).thenReturn(of(true));

    const paypalConfigService = mock(PaypalConfigService);
    when(paypalConfigService.getPaypalAdapterType(anything())).thenReturn('GooglePay');

    await TestBed.configureTestingModule({
      declarations: [
        CheckoutReviewSubmitComponent,
        CheckoutReviewTacFieldComponent,
        MockComponent(PaymentPaypalComponent),
        MockDirective(ServerHtmlDirective),
        MockPipe(ServerSettingPipe),
      ],
      imports: [
        FormlyModule.forRoot({
          types: [{ name: 'ish-checkout-review-tac-field', component: CheckoutReviewTacFieldComponent }],
        }),
        ReactiveFormsModule,
        TranslatePipe,
      ],
      providers: [
        { provide: AppFacade, useFactory: () => instance(appFacade) },
        { provide: PaypalConfigService, useFactory: () => instance(paypalConfigService) },
        provideTranslateService(),
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(CheckoutReviewSubmitComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement;
    component.basket = BasketMockData.getBasket();
  });

  it('should be created', () => {
    expect(component).toBeTruthy();
    expect(element).toBeTruthy();
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should emit an event if t&c are disabled', () => {
    when(appFacade.serverSetting$<boolean>('basket.termsAndConditions')).thenReturn(of(false));
    const emitter = spy(component.createOrder);

    fixture.detectChanges();
    component.submitOrder();
    verify(emitter.emit()).once();
  });

  it('should return empty fields array when t&c are disabled', done => {
    when(appFacade.serverSetting$<boolean>('basket.termsAndConditions')).thenReturn(of(false));

    fixture.detectChanges();

    component.fields$.subscribe(fields => {
      expect(fields).toBeEmpty();
      done();
    });
  });

  it('should emit an event if t&c checkbox is checked and t&c are enabled', () => {
    const emitter = spy(component.createOrder);

    fixture.detectChanges();
    (component.form as UntypedFormGroup).get('termsAndConditions').setValue('true');
    component.submitOrder();
    verify(emitter.emit()).once();
  });

  it('should not emit an event if t&c checkbox is empty and t&c are enabled', () => {
    const emitter = spy(component.createOrder);

    fixture.detectChanges();
    component.submitOrder();
    verify(emitter.emit()).never();
  });

  it.each(['blocked', 'submitting'] as const)('should not emit an event if %s is set', input => {
    when(appFacade.serverSetting$<boolean>('basket.termsAndConditions')).thenReturn(of(false));
    const emitter = spy(component.createOrder);
    component[input] = true;

    fixture.detectChanges();
    component.submitOrder();
    verify(emitter.emit()).never();
  });

  it('should return t&c fields when t&c are enabled', done => {
    fixture.detectChanges();

    component.fields$.subscribe(fields => {
      expect(fields).toHaveLength(1);
      expect(fields[0].type).toBe('ish-checkout-review-tac-field');
      done();
    });
  });

  it('should render a new PayPal component if the wallet payment method changes', () => {
    fixture.componentRef.setInput('paypalPaymentMethod', { id: 'GooglePay' } as PaymentMethod);
    fixture.detectChanges();
    const googlePay = element.querySelector('ish-payment-paypal');
    expect(googlePay).toBeTruthy();

    fixture.componentRef.setInput('paypalPaymentMethod', { id: 'ApplePay' } as PaymentMethod);
    fixture.detectChanges();
    expect(element.querySelector('ish-payment-paypal')).toBeTruthy();
    expect(element.querySelector('ish-payment-paypal')).not.toBe(googlePay);
  });
});
