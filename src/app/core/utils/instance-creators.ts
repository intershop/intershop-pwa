import { DestroyRef, Injector } from '@angular/core';
import { OAuthService, OAuthStorage } from 'angular-oauth2-oidc';

export class InstanceCreators {
  static getOAuthServiceInstance(parent: Injector, storageFactory?: () => OAuthStorage): OAuthService {
    const injector = Injector.create({
      providers: [
        ...(storageFactory ? [{ provide: OAuthStorage, useFactory: storageFactory }] : []),
        { provide: OAuthService },
      ],
      parent,
    });
    // a created injector is not destroyed with its parent, but the OAuthService has to clear its token timers,
    // e.g. when the application is destroyed by a hot module replacement in development
    parent.get(DestroyRef, undefined, { optional: true })?.onDestroy(() => injector.destroy());
    return injector.get(OAuthService);
  }
}
