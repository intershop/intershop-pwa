import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { HttpError } from 'ish-core/models/http-error/http-error.model';

import { PunchoutType } from '../../../models/punchout-user/punchout-user.model';

@Component({
  selector: 'ish-account-punchout-header',
  standalone: false,
  templateUrl: './account-punchout-header.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountPunchoutHeaderComponent {
  readonly selectedType = input.required<PunchoutType>();
  readonly punchoutTypes = input<PunchoutType[]>(undefined);
  readonly error = input<HttpError>(undefined);
}
