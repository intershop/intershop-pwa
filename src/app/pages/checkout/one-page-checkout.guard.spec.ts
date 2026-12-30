import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { MockStore, provideMockStore } from '@ngrx/store/testing';
import { instance, mock } from 'ts-mockito';

import { FeatureToggleModule } from 'ish-core/feature-toggle.module';
import { getUserAuthorized } from 'ish-core/store/customer/user';
import { CookiesService } from 'ish-core/utils/cookies/cookies.service';

import { onePageCheckoutLoginGuard } from './one-page-checkout-login.guard';
import { matchOnePageCheckoutRoute, onePageCheckoutGuard } from './one-page-checkout.guard';

@Component({ template: 'one page', changeDetection: ChangeDetectionStrategy.OnPush })
class OnePageComponent {}

@Component({ template: 'step', changeDetection: ChangeDetectionStrategy.OnPush })
class StepComponent {}

describe('One Page Checkout Guard', () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [FeatureToggleModule.forTesting('onePageCheckout')],
      providers: [
        { provide: CookiesService, useFactory: () => instance(mock(CookiesService)) },
        provideMockStore({ selectors: [{ selector: getUserAuthorized, value: false }] }),
        provideRouter([
          {
            matcher: matchOnePageCheckoutRoute,
            canMatch: [onePageCheckoutGuard],
            canActivate: [onePageCheckoutLoginGuard],
            component: OnePageComponent,
          },
          { path: '**', component: StepComponent },
        ]),
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  it.each(['/address', '/shipping', '/payment?redirect=cancel', '/review;lang=en_US?redirect=success'])(
    'should route %s to the one page checkout if the feature is enabled',
    async url => {
      expect(await harness.navigateByUrl(url)).toBeInstanceOf(OnePageComponent);
    }
  );

  it('should not route the receipt to the one page checkout', async () => {
    expect(await harness.navigateByUrl('/receipt')).toBeInstanceOf(StepComponent);
  });

  it('should keep the page when navigating between the checkout steps', async () => {
    const page = await harness.navigateByUrl('/address');
    expect(await harness.navigateByUrl('/payment?error=true')).toBe(page);
  });

  describe('B2B', () => {
    beforeEach(() => FeatureToggleModule.switchTestingFeatures('businessCustomerRegistration', 'onePageCheckout'));

    it('should send anonymous users to the login page and keep the checkout as return URL', async () => {
      expect(await harness.navigateByUrl('/review?redirect=success')).toBeInstanceOf(StepComponent);

      const url = TestBed.inject(Router).parseUrl(TestBed.inject(Router).url);
      expect(url.root.children.primary.segments[0].path).toBe('login');
      expect(url.queryParams.returnUrl).toBe('/review?redirect=success');
    });

    it('should route logged in users to the one page checkout', async () => {
      TestBed.inject(MockStore).overrideSelector(getUserAuthorized, true);

      expect(await harness.navigateByUrl('/address')).toBeInstanceOf(OnePageComponent);
    });
  });

  it('should route to the separate steps if the feature is disabled', async () => {
    FeatureToggleModule.switchTestingFeatures();
    expect(await harness.navigateByUrl('/address')).toBeInstanceOf(StepComponent);
  });
});
