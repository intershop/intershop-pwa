import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { TranslatePipe, provideTranslateService } from '@ngx-translate/core';
import { MockComponent, MockDirective } from 'ng-mocks';
import { BehaviorSubject, of } from 'rxjs';
import { instance, mock, verify, when } from 'ts-mockito';

import { ScrollDirective } from 'ish-core/directives/scroll.directive';
import { ServerHtmlDirective } from 'ish-core/directives/server-html.directive';
import { AccountFacade } from 'ish-core/facades/account.facade';
import { CheckoutFacade } from 'ish-core/facades/checkout.facade';
import { FeatureToggleModule } from 'ish-core/feature-toggle.module';
import { BasketView } from 'ish-core/models/basket/basket.model';
import { PaymentMethod } from 'ish-core/models/payment-method/payment-method.model';
import { Payment } from 'ish-core/models/payment/payment.model';
import { User } from 'ish-core/models/user/user.model';
import { makeHttpError } from 'ish-core/utils/dev/api-service-utils';
import { BasketMockData } from 'ish-core/utils/dev/basket-mock-data';
import { BasketApprovalInfoComponent } from 'ish-shared/components/basket/basket-approval-info/basket-approval-info.component';
import { BasketBuyerComponent } from 'ish-shared/components/basket/basket-buyer/basket-buyer.component';
import { BasketCostCenterViewComponent } from 'ish-shared/components/basket/basket-cost-center-view/basket-cost-center-view.component';
import { BasketCostSummaryComponent } from 'ish-shared/components/basket/basket-cost-summary/basket-cost-summary.component';
import { BasketErrorMessageComponent } from 'ish-shared/components/basket/basket-error-message/basket-error-message.component';
import { BasketPromotionCodeComponent } from 'ish-shared/components/basket/basket-promotion-code/basket-promotion-code.component';
import { BasketValidationResultsComponent } from 'ish-shared/components/basket/basket-validation-results/basket-validation-results.component';
import { BasketCustomFieldsViewComponent } from 'ish-shared/components/checkout/basket-custom-fields-view/basket-custom-fields-view.component';
import { InfoBoxComponent } from 'ish-shared/components/common/info-box/info-box.component';
import { LoadingComponent } from 'ish-shared/components/common/loading/loading.component';
import { ModalDialogLinkComponent } from 'ish-shared/components/common/modal-dialog-link/modal-dialog-link.component';
import { SkipContentLinkComponent } from 'ish-shared/components/common/skip-content-link/skip-content-link.component';
import { LineItemListComponent } from 'ish-shared/components/line-item/line-item-list/line-item-list.component';
import { PaymentPaypalComponent } from 'ish-shared/components/payment/payment-paypal/payment-paypal.component';

import { CheckoutAddressPageComponent } from '../../checkout-address/checkout-address-page.component';
import { CheckoutPaymentPageComponent } from '../../checkout-payment/checkout-payment-page.component';
import { CheckoutReviewSubmitComponent } from '../../checkout-review/checkout-review-submit/checkout-review-submit.component';
import { CheckoutShippingPageComponent } from '../../checkout-shipping/checkout-shipping-page.component';

import { OnePageCheckoutComponent } from './one-page-checkout.component';

describe('One Page Checkout Component', () => {
  let component: OnePageCheckoutComponent;
  let fixture: ComponentFixture<OnePageCheckoutComponent>;
  let element: HTMLElement;
  let checkoutFacade: CheckoutFacade;
  let accountFacade: AccountFacade;
  let basket$: BehaviorSubject<BasketView>;
  let paymentMethods$: BehaviorSubject<PaymentMethod[]>;
  let queryParamMap$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;

  const basket = BasketMockData.getBasket() as BasketView;

  const redirectPayment = {
    ...basket.payment,
    capabilities: ['RedirectBeforeCheckout'],
    redirectRequired: true,
    paymentInstrument: { id: 'PI' },
  } as Payment;

  function submitOrder() {
    fixture.debugElement.query(By.directive(CheckoutReviewSubmitComponent)).triggerEventHandler('createOrder');
    fixture.detectChanges();
  }

  beforeEach(async () => {
    basket$ = new BehaviorSubject(basket);
    paymentMethods$ = new BehaviorSubject<PaymentMethod[]>([]);
    queryParamMap$ = new BehaviorSubject(convertToParamMap({}));

    checkoutFacade = mock(CheckoutFacade);
    when(checkoutFacade.basket$).thenReturn(basket$);
    when(checkoutFacade.basketError$).thenReturn(of(undefined));
    when(checkoutFacade.basketOrOrdersError$).thenReturn(of(undefined));
    when(checkoutFacade.basketLoading$).thenReturn(of(false));
    when(checkoutFacade.eligiblePaymentMethodsNoFetch$).thenReturn(paymentMethods$);

    accountFacade = mock(AccountFacade);
    when(accountFacade.user$).thenReturn(of({} as User));

    await TestBed.configureTestingModule({
      declarations: [
        MockComponent(BasketApprovalInfoComponent),
        MockComponent(BasketBuyerComponent),
        MockComponent(BasketCostCenterViewComponent),
        MockComponent(BasketCostSummaryComponent),
        MockComponent(BasketCustomFieldsViewComponent),
        MockComponent(BasketErrorMessageComponent),
        MockComponent(BasketPromotionCodeComponent),
        MockComponent(BasketValidationResultsComponent),
        MockComponent(CheckoutAddressPageComponent),
        MockComponent(CheckoutPaymentPageComponent),
        MockComponent(CheckoutReviewSubmitComponent),
        MockComponent(CheckoutShippingPageComponent),
        MockComponent(InfoBoxComponent),
        MockComponent(LineItemListComponent),
        MockComponent(LoadingComponent),
        MockComponent(ModalDialogLinkComponent),
        MockComponent(PaymentPaypalComponent),
        MockComponent(SkipContentLinkComponent),
        MockDirective(ScrollDirective),
        MockDirective(ServerHtmlDirective),
        OnePageCheckoutComponent,
      ],
      imports: [FeatureToggleModule.forTesting(), TranslatePipe],
      providers: [
        { provide: AccountFacade, useFactory: () => instance(accountFacade) },
        { provide: ActivatedRoute, useValue: { queryParamMap: queryParamMap$ } },
        { provide: CheckoutFacade, useFactory: () => instance(checkoutFacade) },
        provideTranslateService(),
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(OnePageCheckoutComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement;
  });

  it('should be created', () => {
    expect(component).toBeTruthy();
    expect(element).toBeTruthy();
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should display all checkout steps if the basket is complete', () => {
    fixture.detectChanges();

    expect(element.querySelector('ish-checkout-address-page')).toBeTruthy();
    expect(element.querySelector('ish-checkout-shipping-page')).toBeTruthy();
    expect(element.querySelector('ish-checkout-payment-page')).toBeTruthy();
    expect(element.querySelector('ish-line-item-list')).toBeTruthy();
    expect(element.querySelector('ish-checkout-review-submit')).toBeTruthy();
  });

  it('should display only the addresses step without submit for anonymous users without addresses', () => {
    when(accountFacade.user$).thenReturn(of(undefined));
    basket$.next({ ...basket, invoiceToAddress: undefined, commonShipToAddress: undefined });
    fixture.detectChanges();

    expect(element.querySelector('ish-checkout-address-page')).toBeTruthy();
    expect(element.querySelector('ish-checkout-shipping-page')).toBeFalsy();
    expect(element.querySelector('ish-checkout-payment-page')).toBeFalsy();
    expect(element.querySelector('ish-checkout-review-submit')).toBeFalsy();
  });

  it('should not display the payment step without a shipping method', () => {
    basket$.next({ ...basket, commonShippingMethod: undefined });
    fixture.detectChanges();

    expect(element.querySelector('ish-checkout-shipping-page')).toBeTruthy();
    expect(element.querySelector('ish-checkout-payment-page')).toBeFalsy();
  });

  it('should display an error if the order could not be created', () => {
    when(checkoutFacade.basketOrOrdersError$).thenReturn(of(makeHttpError({ status: 400 })));
    fixture.detectChanges();

    expect(element.querySelector('ish-basket-error-message')).toBeTruthy();
  });

  describe('submit', () => {
    it('should submit the order if the basket is complete', () => {
      fixture.detectChanges();
      submitOrder();

      verify(checkoutFacade.submitOrder()).once();
      expect(element.querySelector('[role="alert"]')).toBeFalsy();
    });

    it('should display a message instead of submitting the order if the addresses are missing', () => {
      basket$.next({ ...basket, invoiceToAddress: undefined });
      fixture.detectChanges();
      submitOrder();

      verify(checkoutFacade.submitOrder()).never();
      expect(element.querySelector('[role="alert"]').textContent).toContain('checkout.addresses.no_Selection.error');
    });

    it('should display a message instead of submitting the order if the shipping method is missing', () => {
      basket$.next({ ...basket, commonShippingMethod: undefined });
      fixture.detectChanges();
      submitOrder();

      verify(checkoutFacade.submitOrder()).never();
      expect(element.querySelector('[role="alert"]').textContent).toContain(
        'checkout.shipping_method.no_Selection.error'
      );
    });
  });

  describe('payment', () => {
    it('should start the payment redirect before the order can be submitted', () => {
      basket$.next({ ...basket, payment: redirectPayment });
      fixture.detectChanges();

      expect(element.querySelector('ish-checkout-review-submit')).toBeFalsy();
      element.querySelector<HTMLButtonElement>('[data-testing-id="payment-redirect-button"]').click();
      verify(checkoutFacade.startRedirectBeforeCheckout()).once();

      basket$.next({ ...basket, payment: { ...redirectPayment, redirectRequired: false } });
      fixture.detectChanges();
      expect(element.querySelector('ish-checkout-review-submit')).toBeTruthy();
    });

    it('should display the PayPal button if a PayPal approval is required', () => {
      paymentMethods$.next([{ id: 'PI' } as PaymentMethod]);
      basket$.next({
        ...basket,
        payment: { ...redirectPayment, capabilities: ['PaypalCheckout', 'RedirectBeforeCheckout'] },
      });
      fixture.detectChanges();

      expect(element.querySelector('ish-payment-paypal')).toBeTruthy();
      expect(element.querySelector('[data-testing-id="payment-redirect-button"]')).toBeFalsy();
      expect(element.querySelector('ish-checkout-review-submit')).toBeFalsy();
    });

    it('should pass only the currently selected wallet payment method to the submit component', () => {
      const wallet = { id: 'PI', capabilities: ['PaypalAlternativeWallet'] } as PaymentMethod;
      paymentMethods$.next([wallet]);
      basket$.next({ ...basket, payment: { ...redirectPayment, capabilities: [], redirectRequired: false } });
      fixture.detectChanges();

      const submit = fixture.debugElement.query(By.directive(CheckoutReviewSubmitComponent)).componentInstance;
      expect(submit.paypalPaymentMethod).toEqual(wallet);

      basket$.next({
        ...basket,
        payment: { ...redirectPayment, paymentInstrument: { id: 'OTHER' }, capabilities: [] },
      });
      fixture.detectChanges();
      expect(submit.paypalPaymentMethod).toBeUndefined();
    });

    it('should scroll to the payment step after a cancelled redirect', fakeAsync(() => {
      const values: boolean[] = [];
      fixture.detectChanges();
      component.scrollToPayment$.subscribe(value => values.push(value));

      queryParamMap$.next(convertToParamMap({ redirect: 'cancel' }));
      tick(500);

      expect(values).toEqual([false, false, true]);
    }));
  });

  describe('basket changes', () => {
    beforeEach(() => fixture.detectChanges());

    it('should not reload eligible methods initially or on irrelevant changes', () => {
      basket$.next({ ...basket, messageToMerchant: 'test' });

      verify(checkoutFacade.loadEligibleShippingMethods()).never();
      verify(checkoutFacade.loadEligiblePaymentMethods()).never();
    });

    it('should reload eligible shipping and payment methods if the shipping address changes', () => {
      basket$.next({ ...basket, commonShipToAddress: { ...basket.commonShipToAddress, id: 'new' } });

      verify(checkoutFacade.loadEligibleShippingMethods()).once();
      verify(checkoutFacade.loadEligiblePaymentMethods()).once();
    });

    it('should reload only eligible payment methods if the shipping method changes', () => {
      basket$.next({ ...basket, commonShippingMethod: { ...basket.commonShippingMethod, id: 'new' } });

      verify(checkoutFacade.loadEligibleShippingMethods()).never();
      verify(checkoutFacade.loadEligiblePaymentMethods()).once();
    });
  });
});
