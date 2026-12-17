import { TestBed } from '@angular/core/testing';
import { Router, UrlTree } from '@angular/router';
import { MockStore, provideMockStore } from '@ngrx/store/testing';
import { BehaviorSubject, Observable, Subject, of } from 'rxjs';
import { anything, deepEqual, instance, mock, resetCalls, verify, when } from 'ts-mockito';

import { AccountFacade } from 'ish-core/facades/account.facade';
import { CheckoutStep } from 'ish-core/models/checkout-step/checkout-step.type';
import { TokenService } from 'ish-core/services/token/token.service';
import { selectQueryParam } from 'ish-core/store/core/router';
import { ApiTokenService } from 'ish-core/utils/api-token/api-token.service';

import { ICMIdentityProvider } from './icm.identity-provider';

describe('Icm Identity Provider', () => {
  const apiTokenService = mock(ApiTokenService);
  const accountFacade = mock(AccountFacade);

  let icmIdentityProvider: ICMIdentityProvider;
  let store$: MockStore;
  let router: Router;
  let cookieVanishes$: Subject<'order' | 'user'>;
  let isLoggedIn$: BehaviorSubject<boolean>;

  beforeEach(() => {
    cookieVanishes$ = new Subject();
    isLoggedIn$ = new BehaviorSubject(false);
    TestBed.configureTestingModule({
      providers: [
        { provide: AccountFacade, useFactory: () => instance(accountFacade) },
        { provide: ApiTokenService, useFactory: () => instance(apiTokenService) },
        { provide: TokenService, useFactory: () => instance(mock(TokenService)) },
        provideMockStore(),
      ],
    }).compileComponents();

    icmIdentityProvider = TestBed.inject(ICMIdentityProvider);
    router = TestBed.inject(Router);
    store$ = TestBed.inject(MockStore);
  });

  beforeEach(() => {
    when(apiTokenService.restore$()).thenReturn(of(true));
    when(apiTokenService.getCookieVanishes$()).thenReturn(cookieVanishes$);
    when(accountFacade.isLoggedIn$).thenReturn(isLoggedIn$);

    resetCalls(apiTokenService);
    resetCalls(accountFacade);

    sessionStorage.clear();
  });

  describe('init', () => {
    it('should restore apiToken on startup', () => {
      icmIdentityProvider.init();
      verify(apiTokenService.restore$()).once();
      verify(apiTokenService.removeApiToken()).never();
    });
  });

  describe('cookie vanishes', () => {
    let routerSpy: jest.SpyInstance;

    beforeEach(() => {
      routerSpy = jest.spyOn(router, 'navigate').mockResolvedValue(true);
      icmIdentityProvider.init();
    });

    it('should log out the user and route to the login page when a logged in user loses the session', () => {
      isLoggedIn$.next(true);
      cookieVanishes$.next('user');

      verify(accountFacade.logoutUser(anything())).once();
      expect(routerSpy).toHaveBeenCalledWith(['/login'], {
        queryParams: { returnUrl: router.url, messageKey: 'session_timeout' },
      });
    });

    it('should not route to the login page when an anonymous user loses the session', () => {
      isLoggedIn$.next(false);
      cookieVanishes$.next('user');

      verify(accountFacade.logoutUser(anything())).once();
      expect(routerSpy).not.toHaveBeenCalled();
    });

    describe('during the checkout', () => {
      beforeEach(() => {
        store$.setState({ router: { state: { data: { checkoutStep: CheckoutStep.Shipping } } } });
      });

      it('should route an anonymous user to the cart page', async () => {
        isLoggedIn$.next(false);
        cookieVanishes$.next('user');
        await routerSpy.mock.results[0].value;

        verify(accountFacade.logoutUser(anything())).once();
        expect(routerSpy.mock.calls).toEqual([[['/basket']]]);
      });

      it('should route a logged in user to the cart page and then to the login with the cart as return url', async () => {
        isLoggedIn$.next(true);
        cookieVanishes$.next('user');
        await routerSpy.mock.results[0].value;

        expect(routerSpy.mock.calls).toEqual([
          [['/basket']],
          [['/login'], { queryParams: { returnUrl: '/basket', messageKey: 'session_timeout' } }],
        ]);
      });

      it('should not leave the receipt page', () => {
        store$.setState({ router: { state: { data: { checkoutStep: CheckoutStep.Receipt } } } });
        isLoggedIn$.next(false);
        cookieVanishes$.next('user');

        expect(routerSpy).not.toHaveBeenCalled();
      });
    });
  });

  describe('triggerLogout', () => {
    beforeEach(() => {
      when(accountFacade.isLoggedIn$).thenReturn(of(false));
      store$.overrideSelector(selectQueryParam(anything()), undefined);
    });

    // the guard of a directly opened /logout route is triggered before the delayed init()
    describe('before init', () => {
      it('should discard the session of the apiToken cookie instead of revoking it when /logout is opened directly', done => {
        (icmIdentityProvider.triggerLogout() as Observable<UrlTree>).subscribe(() => {
          verify(apiTokenService.discardApiToken()).once();
          verify(accountFacade.logoutUser(deepEqual({ revokeApiToken: false }))).once();
          verify(accountFacade.logoutUser()).never();
          done();
        });
      });
    });

    describe('after init', () => {
      beforeEach(() => {
        icmIdentityProvider.init();
      });

      it('should remove api token on logout', done => {
        const logoutTrigger$ = icmIdentityProvider.triggerLogout() as Observable<UrlTree>;

        logoutTrigger$.subscribe(() => {
          verify(accountFacade.logoutUser()).once();
          done();
        });
      });

      it('should return to home page', done => {
        const routerSpy = jest.spyOn(router, 'parseUrl');

        const logoutTrigger$ = icmIdentityProvider.triggerLogout() as Observable<UrlTree>;

        logoutTrigger$.subscribe(() => {
          expect(routerSpy).toHaveBeenCalledWith('/home');
          done();
        });
      });
    });
  });

  describe('triggerLogin', () => {
    beforeEach(() => {
      icmIdentityProvider.init();
    });

    it('should always return true without any further functionality', () => {
      expect(icmIdentityProvider.triggerLogin()).toBeTrue();
    });
  });
});
