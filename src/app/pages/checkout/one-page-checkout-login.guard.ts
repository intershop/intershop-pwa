import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';

import { FeatureToggleService } from 'ish-core/feature-toggle.module';
import { authGuard } from 'ish-core/guards/auth.guard';

/**
 * Sends anonymous users of B2B applications to the login page before the one page checkout is displayed.
 * After the login they are routed back to the checkout.
 */
export function onePageCheckoutLoginGuard(route: ActivatedRouteSnapshot, state: RouterStateSnapshot) {
  return inject(FeatureToggleService).enabled('businessCustomerRegistration') ? authGuard(route, state) : true;
}
