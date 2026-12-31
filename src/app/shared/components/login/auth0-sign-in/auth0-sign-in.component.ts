import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'ish-auth0-sign-in',
  standalone: false,
  templateUrl: './auth0-sign-in.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Auth0SignInComponent {
  readonly signInClass = input<string>(undefined);

  constructor(private location: Location) {}

  get returnUrl() {
    return this.location.path();
  }
}
