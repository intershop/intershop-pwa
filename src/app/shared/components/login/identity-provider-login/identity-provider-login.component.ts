import { ChangeDetectionStrategy, Component, OnInit, ViewContainerRef, input, viewChild } from '@angular/core';

import { IdentityProviderFactory } from 'ish-core/identity-provider/identity-provider.factory';
import { Auth0SignInComponent } from 'ish-shared/components/login/auth0-sign-in/auth0-sign-in.component';
import { LoginFormComponent } from 'ish-shared/components/login/login-form/login-form.component';

@Component({
  selector: 'ish-identity-provider-login',
  standalone: false,
  templateUrl: './identity-provider-login.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IdentityProviderLoginComponent implements OnInit {
  readonly labelClass = input<string>(undefined);
  readonly inputClass = input<string>(undefined);
  readonly forgotPasswordClass = input<string>(undefined);
  readonly signInClass = input<string>(undefined);

  readonly anchor = viewChild('anchor', { read: ViewContainerRef });

  constructor(private identityProviderFactory: IdentityProviderFactory) {}

  ngOnInit() {
    switch (this.identityProviderFactory.getType()) {
      case 'auth0':
        this.anchor().createComponent(Auth0SignInComponent).setInput('signInClass', this.signInClass());
        break;

      default: {
        const componentRef = this.anchor().createComponent(LoginFormComponent);
        componentRef.setInput('labelClass', this.labelClass());
        componentRef.setInput('inputClass', this.inputClass());
        componentRef.setInput('forgotPasswordClass', this.forgotPasswordClass());
        componentRef.setInput('signInClass', this.signInClass());
        break;
      }
    }
  }
}
