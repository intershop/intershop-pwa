import { ChangeDetectionStrategy, Component, OnInit, input } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { Requisition } from 'requisition-management';
import { Observable, combineLatest, map } from 'rxjs';

import { CheckoutFacade } from 'ish-core/facades/checkout.facade';
import { Basket } from 'ish-core/models/basket/basket.model';
import { CustomFields, CustomFieldsComponentInput } from 'ish-core/models/custom-field/custom-field.model';
import { Order } from 'ish-core/models/order/order.model';
import { RecurringOrder } from 'ish-core/models/recurring-order/recurring-order.model';

/**
 * Component for displaying the custom fields of the basket/order. It is intended to be used in the additional information widget on checkout/order pages.
 */
@Component({
  selector: 'ish-basket-custom-fields-view',
  standalone: false,
  templateUrl: './basket-custom-fields-view.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BasketCustomFieldsViewComponent implements OnInit {
  readonly data = input.required<Basket | Order | RecurringOrder | Requisition>();

  private customFields$ = toObservable(this.data).pipe(map((data): CustomFields => data.customFields || {}));
  fields$: Observable<CustomFieldsComponentInput[]>;
  visible$: Observable<boolean>;

  constructor(private checkoutFacade: CheckoutFacade) {}

  ngOnInit(): void {
    this.fields$ = combineLatest([this.customFields$, this.checkoutFacade.customFieldsForScope$('Basket')]).pipe(
      map(([customFields, customFieldsForScope]) =>
        customFieldsForScope.map(({ name, editable }) => ({ name, value: customFields[name], editable }))
      )
    );

    this.visible$ = this.fields$.pipe(map(fields => fields.some(field => field.value)));
  }
}
