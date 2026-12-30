import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnInit, Output, Self, input } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { RxState } from '@rx-angular/state';
import { combineLatest } from 'rxjs';

import { CheckoutFacade } from 'ish-core/facades/checkout.facade';
import { ProductContextFacade } from 'ish-core/facades/product-context.facade';
import { CustomFieldsComponentInput } from 'ish-core/models/custom-field/custom-field.model';
import { LineItemUpdate } from 'ish-core/models/line-item-update/line-item-update.model';
import { LineItemView } from 'ish-core/models/line-item/line-item.model';

interface ComponentState {
  lineItem: Partial<Pick<LineItemView, 'customFields' | 'id' | 'productSKU'>>;
  visible: boolean;
  customFields: CustomFieldsComponentInput[];
  editMode: 'add' | 'edit'; // 'edit' for editable custom fields with existing values, else 'add' new values (relevant for translations)
}

/**
 * The Line Item Information Edit Component displays the basket line item attribute values. If editable it shows a link to add/edit these attributes.
 */
@Component({
  selector: 'ish-line-item-information-edit',
  standalone: false,
  templateUrl: './line-item-information-edit.component.html',
  providers: [ProductContextFacade],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LineItemInformationEditComponent extends RxState<ComponentState> implements OnInit {
  readonly lineItem = input.required<ComponentState['lineItem']>();
  @Input() editable = false;

  @Output() readonly updateItem = new EventEmitter<LineItemUpdate>();

  customFieldsForm = new FormGroup({});
  collapsed = true;

  constructor(
    @Self() private context: ProductContextFacade,
    private checkoutFacade: CheckoutFacade
  ) {
    super();
    this.connect('lineItem', this.lineItem);
    this.hold(this.select('lineItem'), () => this.resetContext());
  }

  ngOnInit() {
    this.connect(
      'visible',
      this.checkoutFacade.customFieldsForScope$('BasketLineItem'),
      (_, customFields) => customFields.length > 0
    );

    this.connect(
      'customFields',
      combineLatest([
        this.checkoutFacade.customFieldsForScope$('BasketLineItem'),
        this.select('lineItem', 'customFields'),
      ]),
      (_, [customFields, customFieldsData]) =>
        customFields.map(field => ({
          name: field.name,
          editable: field.editable,
          value: customFieldsData[field.name],
        }))
    );

    this.connect('editMode', this.select('lineItem', 'customFields'), (_, customFieldsData) =>
      Object.keys(customFieldsData).length > 0 ? 'edit' : 'add'
    );
  }

  getLineItemId() {
    return this.get('lineItem')?.id;
  }

  private resetContext() {
    const lineItem = this.get('lineItem');
    this.context.set({ sku: lineItem?.productSKU });
  }

  save() {
    const customFields = this.customFieldsForm.value;

    this.updateItem.emit({
      itemId: this.getLineItemId(),
      customFields: Object.keys(customFields).length > 0 ? customFields : undefined,
    });
    this.collapsed = true;
  }
  cancel() {
    this.collapsed = true;
    this.resetContext();
    this.customFieldsForm.reset();
  }
}
