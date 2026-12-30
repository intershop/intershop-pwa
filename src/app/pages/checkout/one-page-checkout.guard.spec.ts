import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { FeatureToggleModule } from 'ish-core/feature-toggle.module';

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
        provideRouter([
          { matcher: matchOnePageCheckoutRoute, canMatch: [onePageCheckoutGuard], component: OnePageComponent },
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

  it('should route to the separate steps if the feature is disabled', async () => {
    FeatureToggleModule.switchTestingFeatures();
    expect(await harness.navigateByUrl('/address')).toBeInstanceOf(StepComponent);
  });
});
