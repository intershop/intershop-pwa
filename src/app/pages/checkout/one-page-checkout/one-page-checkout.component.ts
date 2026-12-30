import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { isEqual } from 'lodash-es';
import { Observable, combineLatest, of } from 'rxjs';
import { debounceTime, distinctUntilChanged, filter, map, pairwise, startWith, switchMap, take } from 'rxjs/operators';

import { AccountFacade } from 'ish-core/facades/account.facade';
import { CheckoutFacade } from 'ish-core/facades/checkout.facade';
import { BasketView } from 'ish-core/models/basket/basket.model';
import { HttpError } from 'ish-core/models/http-error/http-error.model';
import { PaymentMethod } from 'ish-core/models/payment-method/payment-method.model';
import { User } from 'ish-core/models/user/user.model';
import { whenFalsy } from 'ish-core/utils/operators';

/**
 * Displays all checkout steps (addresses, shipping, payment, review) on a single page.
 * Used instead of the separate checkout pages if the feature toggle 'onePageCheckout' is enabled.
 */
@Component({
  selector: 'ish-one-page-checkout',
  standalone: false,
  templateUrl: './one-page-checkout.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OnePageCheckoutComponent implements OnInit {
  basket$: Observable<BasketView>;
  basketError$: Observable<HttpError>;
  basketOrOrdersError$: Observable<HttpError>;
  addressesError$: Observable<HttpError>;
  basketLoading$: Observable<boolean>;
  addressesLoading$: Observable<boolean>;
  orderLoading$: Observable<boolean>;
  currentUser$: Observable<User>;

  /** PayPal method that has to be approved before the order can be submitted */
  paypalRedirectMethod$: Observable<PaymentMethod>;
  /** PayPal alternative wallet method (Google Pay, Apple Pay) that replaces the submit button */
  paypalWalletMethod$: Observable<PaymentMethod>;
  /** true if the user returned from a cancelled or failed payment redirect */
  scrollToPayment$: Observable<boolean>;

  submitted = false;

  private destroyRef = inject(DestroyRef);

  constructor(
    private checkoutFacade: CheckoutFacade,
    private accountFacade: AccountFacade,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    this.basket$ = this.checkoutFacade.basket$;
    this.basketError$ = this.checkoutFacade.basketError$;
    this.basketOrOrdersError$ = this.checkoutFacade.basketOrOrdersError$;
    this.addressesError$ = this.accountFacade.addressesError$;
    this.basketLoading$ = this.checkoutFacade.basketLoading$;
    this.addressesLoading$ = this.accountFacade.addressesLoading$;
    this.orderLoading$ = this.accountFacade.ordersLoading$;
    this.currentUser$ = this.accountFacade.user$;

    this.paypalRedirectMethod$ = this.selectedPaymentMethod$(
      (method, basket) =>
        this.isPaymentRedirectRequired(basket) &&
        basket.payment.capabilities.includes('PaypalCheckout') &&
        method.id.includes(basket.payment.paymentInstrument.id)
    );
    this.paypalWalletMethod$ = this.selectedPaymentMethod$(
      (method, basket) =>
        method.id === basket.payment.paymentInstrument.id && method.capabilities?.includes('PaypalAlternativeWallet')
    );

    this.scrollToPayment$ = this.route.queryParamMap.pipe(
      map(params => ['cancel', 'failure', 'unavailable'].includes(params.get('redirect'))),
      switchMap(redirectFailed =>
        redirectFailed
          ? this.basketLoading$.pipe(
              // wait until the content above the payment section is loaded
              debounceTime(500),
              whenFalsy(),
              take(1),
              map(() => true),
              startWith(false)
            )
          : of(false)
      )
    );

    // the sections load their eligible methods initially, later basket changes require a reload
    this.onBasketChange(
      basket => this.hasAddresses(basket),
      basket => this.getShippingRelevantData(basket),
      () => this.checkoutFacade.loadEligibleShippingMethods()
    );
    this.onBasketChange(
      basket => this.hasShippingMethod(basket),
      basket => [...this.getShippingRelevantData(basket), basket.invoiceToAddress, basket.commonShippingMethod.id],
      () => this.checkoutFacade.loadEligiblePaymentMethods()
    );
  }

  hasAddresses(basket: BasketView): boolean {
    return !!basket?.invoiceToAddress && !!basket.commonShipToAddress;
  }

  hasShippingMethod(basket: BasketView): boolean {
    return this.hasAddresses(basket) && !!basket.commonShippingMethod;
  }

  hasCustomFields(basket: BasketView): boolean {
    return !!basket.customFields && Object.keys(basket.customFields).length > 0;
  }

  isPaymentRedirectRequired(basket: BasketView): boolean {
    return !!basket.payment?.capabilities?.includes('RedirectBeforeCheckout') && basket.payment.redirectRequired;
  }

  /**
   * does a hard redirect to the payment provider, the order can be submitted after returning
   */
  startPaymentRedirect(basket: BasketView) {
    this.submitted = true;
    if (this.hasShippingMethod(basket)) {
      this.checkoutFacade.startRedirectBeforeCheckout();
    }
  }

  /**
   * validates the basket, creates an order and routes to receipt page in case of success
   */
  createOrder(basket: BasketView) {
    this.submitted = true;
    if (this.hasShippingMethod(basket)) {
      this.checkoutFacade.submitOrder();
    }
  }

  private getShippingRelevantData(basket: BasketView): unknown[] {
    return [basket.id, basket.commonShipToAddress, basket.totals?.itemTotal, basket.totals?.valueRebatesTotal];
  }

  private selectedPaymentMethod$(
    isSelected: (method: PaymentMethod, basket: BasketView) => boolean
  ): Observable<PaymentMethod> {
    return combineLatest([this.basket$, this.checkoutFacade.eligiblePaymentMethodsNoFetch$]).pipe(
      map(([basket, methods]) =>
        basket?.payment?.paymentInstrument ? methods?.find(method => isSelected(method, basket)) : undefined
      ),
      distinctUntilChanged(isEqual)
    );
  }

  /**
   * calls the callback if the relevant basket data changes while the corresponding section is displayed
   */
  private onBasketChange(
    isDisplayed: (basket: BasketView) => boolean,
    getRelevantData: (basket: BasketView) => unknown[],
    callback: () => void
  ) {
    this.basket$
      .pipe(
        map(basket => (isDisplayed(basket) ? getRelevantData(basket) : undefined)),
        distinctUntilChanged(isEqual),
        pairwise(),
        filter(([previous, current]) => !!previous && !!current),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(callback);
  }
}
