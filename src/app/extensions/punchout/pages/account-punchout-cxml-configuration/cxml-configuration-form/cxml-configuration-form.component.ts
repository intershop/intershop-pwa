/* eslint-disable unicorn/no-null */
import { ChangeDetectionStrategy, Component, OnInit, input } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { FormlyFieldConfig } from '@ngx-formly/core';

import { PunchoutFacade } from '../../../facades/punchout.facade';
import { CxmlConfiguration } from '../../../models/cxml-configuration/cxml-configuration.model';

@Component({
  selector: 'ish-cxml-configuration-form',
  standalone: false,
  templateUrl: './cxml-configuration-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CxmlConfigurationFormComponent implements OnInit {
  readonly cxmlConfiguration = input.required<CxmlConfiguration[]>();

  form: FormGroup = new FormGroup({});
  model: Record<string, string>;
  fields: FormlyFieldConfig[];

  constructor(private punchoutFacade: PunchoutFacade) {}

  ngOnInit() {
    this.fields = this.getFields();
    this.model = this.getModel();
  }

  private getFields() {
    return this.cxmlConfiguration().map(cxmlConfig => ({
      fieldGroupClassName: 'row list-item-row mb-0',
      fieldGroup: [
        {
          key: cxmlConfig.name.replaceAll('.', ':'),
          type: cxmlConfig.inputType === 'text-long' ? 'ish-textarea-field' : 'ish-text-input-field',
          wrappers: ['cxml-help-text', 'form-field-horizontal', 'description'],
          className: 'list-item col-md-12',
          props: {
            rows: 3,
            label: cxmlConfig.name,
            labelNoTranslate: true,
            placeholder: cxmlConfig.defaultValue,
            helpText: cxmlConfig.description,
            customDescription: {
              key: 'account.punchout.cxml.configuration.default.description',
              args: { defaultValue: cxmlConfig.defaultValue },
            },
            fieldClass: 'col-sm-7 ps-md-0',
            labelClass: 'col-sm-5 me-sm-0 ps-5',
          },
        },
      ],
    }));
  }

  private getModel() {
    return this.cxmlConfiguration().reduce(
      (acc, config) => ({
        ...acc,
        [config.name.replaceAll('.', ':')]: config.value === config.defaultValue ? null : config.value,
      }),
      {}
    );
  }

  submitForm() {
    if (this.form.valid) {
      const updateData = Object.entries(this.form.value).map(([name, value]) => ({
        name: name.replaceAll(':', '.'),
        value: value ? value : null,
      }));

      this.updateConfiguration(updateData as CxmlConfiguration[]);
    }
  }

  private updateConfiguration(cxmlConfig: CxmlConfiguration[]) {
    this.punchoutFacade.updateCxmlConfiguration(cxmlConfig);
  }
}
