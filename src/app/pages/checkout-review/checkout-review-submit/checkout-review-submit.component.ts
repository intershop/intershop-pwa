import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormGroup, Validators } from '@angular/forms';
import { FormlyFieldConfig, FormlyFormOptions } from '@ngx-formly/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { AppFacade } from 'ish-core/facades/app.facade';
import { Basket } from 'ish-core/models/basket/basket.model';
import { PaymentMethod } from 'ish-core/models/payment-method/payment-method.model';
import { PaypalAdapterTypes, PaypalConfigService } from 'ish-core/utils/paypal/paypal-config/paypal-config.service';

/**
 * Displays the terms and conditions checkbox and the button to submit the order.
 */
@Component({
  selector: 'ish-checkout-review-submit',
  standalone: false,
  templateUrl: './checkout-review-submit.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckoutReviewSubmitComponent implements OnInit {
  @Input({ required: true }) basket: Basket;
  /** Alternative wallet payment method (Google Pay, Apple Pay) that replaces the submit button. */
  @Input() paypalPaymentMethod: PaymentMethod;
  /** True if the order cannot be submitted in the current basket state. */
  @Input() blocked = false;
  /** True while the order is being created; blocks further submits and shows a spinner on the submit button. */
  @Input() submitting: boolean;
  @Output() readonly createOrder = new EventEmitter<void>();

  form = new FormGroup({});
  options: FormlyFormOptions = {};
  fields$: Observable<FormlyFieldConfig[]>;

  model = { termsAndConditions: false };

  constructor(
    private appFacade: AppFacade,
    private paypalConfigService: PaypalConfigService
  ) {}

  ngOnInit() {
    this.fields$ = this.appFacade
      .serverSetting$<boolean>('basket.termsAndConditions')
      .pipe(map(enabled => (enabled ? this.setFields() : [])));
  }

  /**
   * sends an event to submit order
   */
  submitOrder() {
    if (this.form.valid && !this.blocked && !this.submitting) {
      this.createOrder.emit();
    }
  }

  /**
   * Determine the PayPal adapter type based on payment method capabilities.
   */
  getPaypalAdapterType(method?: PaymentMethod): PaypalAdapterTypes {
    return this.paypalConfigService.getPaypalAdapterType(method);
  }

  private setFields() {
    return [
      {
        type: 'ish-checkout-review-tac-field',
        key: 'termsAndConditions',
        props: {
          required: true,
          validation: {
            show: true,
          },
        },
        validators: {
          validation: [Validators.pattern('true')],
        },
        validation: {
          messages: {
            pattern: 'checkout.tac.error.tip',
          },
        },
      },
    ];
  }
}
