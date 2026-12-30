import { inject } from '@angular/core';
import { UrlMatchResult, UrlSegment } from '@angular/router';

import { FeatureToggleService } from 'ish-core/feature-toggle.module';

const checkoutStepPaths = ['address', 'shipping', 'payment', 'review'];

/**
 * Matches the URLs of all checkout steps that are part of the one page checkout.
 * The step URLs are kept because they are targets of basket validations and payment redirects.
 */
export function matchOnePageCheckoutRoute(segments: UrlSegment[]): UrlMatchResult {
  return segments.length === 1 && checkoutStepPaths.includes(segments[0].path) ? { consumed: segments } : undefined;
}

export function onePageCheckoutGuard(): boolean {
  return inject(FeatureToggleService).enabled('onePageCheckout');
}
