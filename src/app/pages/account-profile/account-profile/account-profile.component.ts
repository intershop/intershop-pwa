import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { User } from 'ish-core/models/user/user.model';

@Component({
  selector: 'ish-account-profile',
  standalone: false,
  templateUrl: './account-profile.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountProfileComponent {
  readonly user = input.required<User>();

  readonly subscribedToNewsletter = input<boolean>(undefined);
}
