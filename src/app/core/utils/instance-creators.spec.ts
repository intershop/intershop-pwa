import { EnvironmentInjector, createEnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OAuthModule } from 'angular-oauth2-oidc';

import { InstanceCreators } from './instance-creators';

describe('Instance Creators', () => {
  describe('getOAuthServiceInstance', () => {
    let parent: EnvironmentInjector;

    beforeEach(() => {
      TestBed.configureTestingModule({
        imports: [OAuthModule.forRoot()],
      });
      parent = createEnvironmentInjector([], TestBed.inject(EnvironmentInjector));
    });

    it('should destroy the OAuthService with its parent injector to clear its token timers', () => {
      const oAuthService = InstanceCreators.getOAuthServiceInstance(parent);
      const destroySpy = jest.spyOn(oAuthService, 'ngOnDestroy');

      parent.destroy();

      expect(destroySpy).toHaveBeenCalledOnce();
    });
  });
});
