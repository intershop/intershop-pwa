import { Directive, TemplateRef, ViewContainerRef, effect, input, untracked } from '@angular/core';

import { IdentityProviderFactory } from 'ish-core/identity-provider/identity-provider.factory';
import { IdentityProviderCapabilities } from 'ish-core/identity-provider/identity-provider.interface';

@Directive({
  selector: '[ishIdentityProviderCapability]',
  standalone: false,
})
export class IdentityProviderCapabilityDirective {
  readonly ishIdentityProviderCapability = input<keyof IdentityProviderCapabilities>();

  constructor(
    private templateRef: TemplateRef<unknown>,
    private viewContainer: ViewContainerRef,
    private identityProviderFactory: IdentityProviderFactory
  ) {
    effect(() => {
      const enabled = this.identityProviderFactory.getInstance().getCapabilities()[
        this.ishIdentityProviderCapability()
      ];

      untracked(() => {
        this.viewContainer.clear();
        if (enabled) {
          this.viewContainer.createEmbeddedView(this.templateRef);
        }
      });
    });
  }
}
