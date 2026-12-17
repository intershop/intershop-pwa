import { HttpEvent, HttpHandler, HttpRequest } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, Router } from '@angular/router';
import { Store, select } from '@ngrx/store';
import { Observable, noop } from 'rxjs';
import { filter, map, switchMap, take, tap, withLatestFrom } from 'rxjs/operators';

import { AccountFacade } from 'ish-core/facades/account.facade';
import { CheckoutStep } from 'ish-core/models/checkout-step/checkout-step.type';
import { TokenService } from 'ish-core/services/token/token.service';
import { selectQueryParam, selectRouteData } from 'ish-core/store/core/router';
import { ApiTokenService } from 'ish-core/utils/api-token/api-token.service';

import { IdentityProvider, TriggerReturnType } from './identity-provider.interface';

@Injectable({ providedIn: 'root' })
export class ICMIdentityProvider implements IdentityProvider {
  private initialized = false;

  constructor(
    private router: Router,
    private store: Store,
    private apiTokenService: ApiTokenService,
    private accountFacade: AccountFacade,
    private tokenService: TokenService
  ) {}

  getCapabilities() {
    return {
      editPassword: true,
      editEmail: true,
      editProfile: true,
    };
  }

  init() {
    this.initialized = true;
    this.apiTokenService.restore$().subscribe(noop);

    this.apiTokenService
      .getCookieVanishes$()
      .pipe(
        withLatestFrom(
          this.accountFacade.isLoggedIn$,
          this.store.pipe(select(selectRouteData<CheckoutStep>('checkoutStep')))
        )
      )
      .subscribe(([, isLoggedIn, checkoutStep]) => {
        this.accountFacade.logoutUser({ revokeApiToken: false });
        void this.routeAfterSessionLoss(isLoggedIn, checkoutStep);
      });
  }

  private async routeAfterSessionLoss(isLoggedIn: boolean, checkoutStep: CheckoutStep) {
    let returnUrl = this.router.url;

    // the logout removes the basket, so the checkout restarts from the cart,
    // which is opened before the login dialog, since the dialog keeps the current page open
    if (checkoutStep >= CheckoutStep.Addresses && checkoutStep < CheckoutStep.Receipt) {
      returnUrl = '/basket';
      await this.router.navigate([returnUrl]);
    }

    // only a lost login session requires a new login, an anonymous user continues with a new anonymous session
    if (isLoggedIn) {
      this.router.navigate(['/login'], { queryParams: { returnUrl, messageKey: 'session_timeout' } });
    }
  }

  triggerLogin(): TriggerReturnType {
    return true;
  }

  triggerLogout(): TriggerReturnType {
    if (this.initialized) {
      // revoke current token
      this.accountFacade.logoutUser();
    } else {
      // on a directly opened /logout route the guard is triggered before the delayed init(),
      // the session of the apiToken cookie is not restored, so it is discarded without revoking its tokens
      this.apiTokenService.discardApiToken();
      // clean up the remaining session data, e.g. the basket-id of a punchout or co-browse session
      this.accountFacade.logoutUser({ revokeApiToken: false });
    }
    return this.accountFacade.isLoggedIn$.pipe(
      // wait until the user is logged out before you go to homepage to prevent unnecessary REST calls
      filter(loggedIn => !loggedIn),
      take(1),
      tap(() => this.tokenService.logOut()), // remove token from storage when user is logged out
      switchMap(() =>
        this.store.pipe(
          select(selectQueryParam('returnUrl')),
          map(returnUrl => returnUrl || '/home'),
          map(returnUrl => this.router.parseUrl(returnUrl))
        )
      )
    );
  }

  triggerRegister(): TriggerReturnType {
    return true;
  }

  triggerInvite(route: ActivatedRouteSnapshot): TriggerReturnType {
    return this.router.createUrlTree(['forgotPassword', 'updatePassword'], {
      queryParams: { uid: route.queryParams.uid, Hash: route.queryParams.Hash },
    });
  }

  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    return this.apiTokenService.intercept(req, next);
  }
}
