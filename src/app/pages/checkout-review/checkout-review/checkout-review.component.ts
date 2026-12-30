import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
} from '@angular/core';
import { Observable } from 'rxjs';

import { CheckoutFacade } from 'ish-core/facades/checkout.facade';
import { Basket } from 'ish-core/models/basket/basket.model';
import { HttpError } from 'ish-core/models/http-error/http-error.model';
import { PaymentMethod } from 'ish-core/models/payment-method/payment-method.model';

@Component({
  selector: 'ish-checkout-review',
  standalone: false,
  templateUrl: './checkout-review.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckoutReviewComponent implements OnInit, OnChanges {
  @Input({ required: true }) basket: Basket;
  @Input() error: HttpError;
  /** True while the order is being created; blocks further submits and shows a spinner on the submit button. */
  @Input() submitting: boolean;
  @Output() readonly createOrder = new EventEmitter<void>();

  paypalPaymentMethod$: Observable<PaymentMethod | undefined>;

  multipleBuckets = false;

  constructor(private checkoutFacade: CheckoutFacade) {}

  ngOnInit() {
    this.paypalPaymentMethod$ = this.checkoutFacade.getBasketPaypalPaymentMethod();
  }

  ngOnChanges(changes: SimpleChanges<CheckoutReviewComponent>) {
    if (changes.basket) {
      this.multipleBuckets = !this.basket?.commonShippingMethod || !this.basket?.commonShipToAddress;
    }
  }

  hasCustomFields(): boolean {
    return this.basket?.customFields && Object.keys(this.basket.customFields).length > 0;
  }
}
