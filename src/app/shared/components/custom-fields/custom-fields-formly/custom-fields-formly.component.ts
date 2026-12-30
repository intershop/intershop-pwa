import { ChangeDetectionStrategy, Component, OnChanges, OnInit, SimpleChanges, input } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { FormlyFieldConfig } from '@ngx-formly/core';
import { RxState } from '@rx-angular/state';
import { Observable, combineLatest, map, switchMap } from 'rxjs';

import { CheckoutFacade } from 'ish-core/facades/checkout.facade';
import { CustomFields, CustomFieldsComponentInput } from 'ish-core/models/custom-field/custom-field.model';
import { whenTruthy } from 'ish-core/utils/operators';

interface ComponentState {
  form: FormGroup;
  customFields: CustomFieldsComponentInput[];
  fields: FormlyFieldConfig[];
  model: CustomFields;
}

/**
 * The Custom Fields Formly Component displays the custom fields form using RxState functionality.
 */
@Component({
  selector: 'ish-custom-fields-formly',
  standalone: false,
  templateUrl: './custom-fields-formly.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomFieldsFormlyComponent extends RxState<ComponentState> implements OnInit, OnChanges {
  readonly form = input.required<ComponentState['form']>();
  readonly fields = input.required<ComponentState['customFields']>();
  readonly labelClass = input<string>(undefined);
  readonly fieldClass = input<string>(undefined);

  fields$: Observable<ComponentState['fields']>;
  model$: Observable<ComponentState['model']>;
  form$: Observable<ComponentState['form']>;

  constructor(private checkoutFacade: CheckoutFacade) {
    super();
    this.connect('form', this.form);
    this.connect('customFields', this.fields);
  }

  ngOnChanges(s: SimpleChanges<CustomFieldsFormlyComponent>): void {
    // reset model if the user has cancelled the form
    if (s.form?.currentValue && !s.form.firstChange) {
      this.setModel();
    }
  }

  ngOnInit(): void {
    this.form$ = this.select('form');

    this.connect(
      'fields',
      this.select('customFields').pipe(
        whenTruthy(),
        switchMap(fields =>
          combineLatest(
            fields.map(field =>
              this.checkoutFacade.customField$(field.name).pipe(
                map(definition => ({
                  key: field.name,
                  type: 'ish-text-input-field',
                  props: {
                    label: definition.displayName,
                    labelClass: this.labelClass(),
                    fieldClass: this.fieldClass(),
                  },
                }))
              )
            )
          )
        )
      )
    );
    this.fields$ = this.select('fields');

    this.setModel();
  }

  private setModel() {
    this.connect(
      'model',
      this.select('customFields').pipe(
        map(fields => fields.reduce((acc, field) => ({ ...acc, [field.name]: field.value }), {}))
      )
    );
    this.model$ = this.select('model');
  }
}
