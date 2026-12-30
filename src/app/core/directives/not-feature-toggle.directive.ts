import { ChangeDetectorRef, Directive, TemplateRef, ViewContainerRef, input } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { of } from 'rxjs';
import { distinctUntilChanged, map, switchMap } from 'rxjs/operators';

import { FeatureToggleService, FeatureToggleType } from 'ish-core/feature-toggle.module';

/**
 * Structural directive.
 * Used on an element, this element will only be rendered if the specified feature *is not enabled*.
 *
 * For the negated case see {@link FeatureToggleDirective}.
 *
 * @example
 * <div *ishNotFeature="'quoting'">
 *   Only visible when quoting is NOT enabled by configuration.
 * </div>
 */
@Directive({
  selector: '[ishNotFeature]',
  standalone: false,
})
export class NotFeatureToggleDirective {
  readonly ishNotFeature = input<'always' | 'never' | FeatureToggleType>();

  constructor(
    private templateRef: TemplateRef<unknown>,
    private viewContainer: ViewContainerRef,
    private featureToggle: FeatureToggleService,
    private cdRef: ChangeDetectorRef
  ) {
    toObservable(this.ishNotFeature)
      .pipe(
        switchMap(val => (val ? this.featureToggle.enabled$(val) : of(false))),
        map(value => !value),
        distinctUntilChanged(),
        takeUntilDestroyed()
      )
      .subscribe(disabled => {
        if (disabled) {
          this.viewContainer.createEmbeddedView(this.templateRef);
        } else {
          this.viewContainer.clear();
        }
        this.cdRef.markForCheck();
      });
  }
}
