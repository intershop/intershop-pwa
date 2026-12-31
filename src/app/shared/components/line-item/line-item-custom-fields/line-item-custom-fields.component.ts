import { ChangeDetectionStrategy, Component, OnInit, computed, input } from '@angular/core';
import { RxState } from '@rx-angular/state';
import { combineLatest, map } from 'rxjs';

import { CheckoutFacade } from 'ish-core/facades/checkout.facade';
import { CustomFields, CustomFieldsComponentInput } from 'ish-core/models/custom-field/custom-field.model';

/**
 * The Line Item Custom Fields Component displays the custom fields of a line item.
 */
@Component({
  selector: 'ish-line-item-custom-fields',
  standalone: false,
  templateUrl: './line-item-custom-fields.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LineItemCustomFieldsComponent
  extends RxState<{
    fields: CustomFieldsComponentInput[];
    customFields: CustomFields;
    editable: boolean;
  }>
  implements OnInit
{
  readonly lineItem = input.required<{ customFields?: CustomFields }>();
  readonly editable = input<boolean>();

  constructor(private checkoutFacade: CheckoutFacade) {
    super();
    this.connect(
      'customFields',
      computed(() => this.lineItem().customFields || {})
    );
    this.connect('editable', this.editable);
  }

  ngOnInit(): void {
    this.connect(
      'fields',
      combineLatest([this.select('customFields'), this.checkoutFacade.customFieldsForScope$('BasketLineItem')]).pipe(
        map(([customFields, definitions]) =>
          definitions.map(({ name, editable }) => ({
            name,
            editable,
            value: customFields[name],
          }))
        )
      )
    );
  }
}
