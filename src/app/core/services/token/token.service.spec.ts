import { TestBed } from '@angular/core/testing';
import { OAuthService, OAuthSuccessEvent, TokenResponse } from 'angular-oauth2-oidc';
import { firstValueFrom, of } from 'rxjs';
import { anyString, anything, capture, instance, mock, spy, verify, when } from 'ts-mockito';

import { ApiService } from 'ish-core/services/api/api.service';
import { ApiTokenService } from 'ish-core/utils/api-token/api-token.service';
import { InstanceCreators } from 'ish-core/utils/instance-creators';

import { TokenService } from './token.service';

describe('Token Service', () => {
  let tokenService: TokenService;
  const apiService = mock(ApiService);
  const oAuthService = mock(OAuthService);
  const apiTokenService = mock(ApiTokenService);
  const instanceCreators = spy(InstanceCreators);

  when(apiService.constructUrlForPath('token', anything())).thenReturn(of('https://icm-test-url.com/token'));

  when(oAuthService.fetchTokenUsingGrant(anyString(), anything(), anything())).thenReturn(
    firstValueFrom(of({ access_token: 'access-token', expires_in: 123456 } as TokenResponse))
  );
  when(oAuthService.refreshToken()).thenResolve();
  when(oAuthService.getAccessToken()).thenReturn('access-token');
  when(oAuthService.getAccessTokenExpiration()).thenReturn(123456);
  when(oAuthService.configure(anything())).thenResolve();
  when(oAuthService.events).thenReturn(of(undefined));

  when(instanceCreators.getOAuthServiceInstance(anything(), anything())).thenReturn(instance(oAuthService));

  const createTokenService = () => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ApiService,
          useFactory: () => instance(apiService),
        },
        { provide: ApiTokenService, useFactory: () => instance(apiTokenService) },
      ],
    }).compileComponents();

    tokenService = TestBed.inject(TokenService);
  };

  beforeEach(() => {
    when(oAuthService.events).thenReturn(of(undefined));
    createTokenService();
  });

  describe('constructor', () => {
    it('should configure oAuthService', () => {
      verify(oAuthService.configure(anything())).once();
    });
  });

  describe('apiToken cookie', () => {
    it('should set the apiToken with its refresh token and the cookie expiry of the refresh token', () => {
      TestBed.resetTestingModule();
      when(oAuthService.events).thenReturn(of(new OAuthSuccessEvent('token_received')));
      when(oAuthService.getRefreshToken()).thenReturn('refresh-token');
      when(oAuthService.getCustomTokenResponseProperty('refresh_expires_in')).thenReturn(3600);
      const before = Date.now();

      createTokenService();

      verify(apiTokenService.setApiToken('access-token', anything(), 'refresh-token')).once();
      const [, options] = capture(apiTokenService.setApiToken).last();
      expect(options.expires.getTime()).toBeWithin(before + 3600000, Date.now() + 3600001);
    });
  });

  describe('fetchToken', () => {
    it('should call the fetchTokenUsingGrant method', done => {
      tokenService.fetchToken('anonymous').subscribe(() => {
        verify(oAuthService.fetchTokenUsingGrant(anyString(), anything(), anything())).once();
        done();
      });
    });
  });
});
