import { ChangeDetectionStrategy, Component, OnChanges, input } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { FormlyFieldConfig } from '@ngx-formly/core';

import { AppFacade } from 'ish-core/facades/app.facade';
import { ProductContextFacade } from 'ish-core/facades/product-context.facade';

import { ProductNotification } from '../../models/product-notification/product-notification.model';

/**
 * The Product Notification Form Component includes the form to edit the notification.
 * It is shown within the product notification dialog component.
 *
 * The form shows fields either for the price or the stock notification.
 * Each of these two types has to support two cases:
 * - A product notification is not available and has to be created. There are no radio buttons.
 * - A product notification is available and it can be edited or deleted. In this case,
 *   there are radio buttons used to either delete the notification or to edit it.
 *
 * @example
 * <ish-product-notification-edit-form
 *   [form]="productNotificationForm"
 *   [productNotification]="productNotification$ | async"
 *   [userEmail]="userEmail$ | async"
 * />
 */
@Component({
  selector: 'ish-product-notification-edit-form',
  standalone: false,
  templateUrl: './product-notification-edit-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductNotificationEditFormComponent implements OnChanges {
  readonly form = input.required<FormGroup>();
  readonly productNotification = input<ProductNotification>(undefined);
  readonly userEmail = input<string>(undefined);

  model: {
    alertType?: string;
    email: string;
    priceValue: number;
    productNotificationId?: string;
  };

  fields: FormlyFieldConfig[];

  constructor(
    private appFacade: AppFacade,
    private context: ProductContextFacade
  ) {}

  ngOnChanges() {
    const userEmail = this.userEmail();
    if (userEmail && this.form()) {
      const inStock = this.context.get('inventory', 'inStock');
      const productPrices = this.context.get('prices');

      // fill the form values in the form model, this.productNotification can be "undefined" if no notification exists
      const productNotification = this.productNotification();
      this.model = productNotification
        ? {
            alertType: productNotification.type,
            email: productNotification.notificationMailAddress,
            priceValue: productNotification.price?.value,
            productNotificationId: productNotification.id,
          }
        : {
            alertType: undefined,
            email: userEmail,
            priceValue: productPrices?.salePrice?.value || 99.99,
          };

      // differentiate form with or without a product notification
      const productNotificationValue = this.productNotification();
      this.fields = productNotificationValue
        ? this.getFieldsForProductNotification(productNotificationValue, inStock)
        : this.getFieldsForNoProductNotification(inStock);
    }
  }

  /** get form fields if a product notification is available */
  // visible-for-testing
  getFieldsForProductNotification(productNotification: ProductNotification, inStock: boolean): FormlyFieldConfig[] {
    return [
      {
        key: 'alertType',
        type: 'ish-radio-field',
        props: {
          label: 'product.notification.edit.form.no_notification.label',
          fieldClass: 'ps-0',
          value: 'delete',
        },
      },
      {
        key: 'productNotificationId',
      },
      ...(productNotification?.type === 'price' || inStock ? this.getPriceConfigForProductNotification() : []),
      ...(productNotification?.type === 'stock' || !inStock ? this.getStockConfigForProductNotification() : []),
      ...this.getEmailConfig(),
    ];
  }

  /** wrap form fields in fieldset if a product notification is not available because there are no radio buttons */
  // visible-for-testing
  getFieldsForNoProductNotification(inStock: boolean): FormlyFieldConfig[] {
    return [
      {
        key: 'alertType',
        props: {
          value: '',
        },
      },
      {
        type: 'ish-fieldset-field',
        props: {
          legend: inStock
            ? 'product.notification.edit.form.price_notification.label'
            : 'product.notification.edit.form.instock_notification.label',
          legendClass: 'row mb-3',
        },
        fieldGroup: [...(inStock ? this.getPriceConfig() : []), ...this.getEmailConfig()],
      },
    ];
  }

  // get the fields for the price notification
  private getPriceConfigForProductNotification(): FormlyFieldConfig[] {
    return [
      {
        key: 'alertType',
        type: 'ish-radio-field',
        props: {
          label: 'product.notification.edit.form.price_notification.label',
          fieldClass: 'ps-0',
          value: 'price',
        },
      },
      ...this.getPriceConfig(),
    ];
  }

  // get the fields for the stock notification
  private getStockConfigForProductNotification(): FormlyFieldConfig[] {
    return [
      {
        key: 'alertType',
        type: 'ish-radio-field',
        props: {
          label: 'product.notification.edit.form.instock_notification.label',
          fieldClass: 'ps-0',
          value: 'stock',
        },
      },
    ];
  }

  // get only the price field
  private getPriceConfig(): FormlyFieldConfig[] {
    return [
      {
        key: 'priceValue',
        type: 'ish-text-input-field',
        props: {
          postWrappers: [{ wrapper: 'input-addon', index: -1 }],
          label: 'product.notification.edit.form.price.label',
          required: true,
          hideRequiredMarker: true,
          addonLeft: {
            text: this.appFacade.currencySymbol$(),
          },
          mask: 'separator.2',
        },
        validation: {
          messages: {
            required: 'product.notification.edit.form.price.error.required',
          },
        },
      },
    ];
  }

  // get only the email field
  private getEmailConfig(): FormlyFieldConfig[] {
    return [
      {
        key: 'email',
        type: 'ish-email-field',
        props: {
          label: 'product.notification.edit.form.email.label',
          required: true,
          hideRequiredMarker: true,
        },
      },
    ];
  }
}
