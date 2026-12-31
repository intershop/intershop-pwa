import { ChangeDetectionStrategy, Component, OnInit, input } from '@angular/core';
import { Observable } from 'rxjs';

import { CheckoutFacade } from 'ish-core/facades/checkout.facade';
import { ShippingMethod } from 'ish-core/models/shipping-method/shipping-method.model';

@Component({
  selector: 'ish-shipping-info',
  standalone: false,
  templateUrl: './shipping-info.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShippingInfoComponent implements OnInit {
  readonly shippingMethodId = input.required<string>();

  shippingMethod$: Observable<ShippingMethod>;

  constructor(private checkoutFacade: CheckoutFacade) {}

  ngOnInit(): void {
    const shippingMethodId = this.shippingMethodId();
    if (shippingMethodId) {
      this.shippingMethod$ = this.checkoutFacade.shippingMethod$(shippingMethodId);
    }
  }
}
