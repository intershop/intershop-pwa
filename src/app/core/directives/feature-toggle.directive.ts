import { ChangeDetectorRef, Directive, TemplateRef, ViewContainerRef, input } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { combineLatest, of } from 'rxjs';
import { distinctUntilChanged, switchMap } from 'rxjs/operators';

import { FeatureToggleService, FeatureToggleType } from 'ish-core/feature-toggle.module';

/**
 * Structural directive.
 * Used on an element, this element will only be rendered if the specified feature *is enabled*.
 *
 * For the negated case see {@link NotFeatureToggleDirective}.
 * For the corresponding pipe see {@link FeatureTogglePipe}.
 *
 * @example
 * <div *ishFeature="'quoting'; else disabledTemplate">
 *   Only visible when quoting is enabled.
 * </div>
 * <ng-template #disabledTemplate>
 *   <div>Quoting is disabled.</div>
 * </ng-template>
 */
@Directive({
  selector: '[ishFeature]',
  standalone: false,
})
export class FeatureToggleDirective {
  readonly ishFeature = input<'always' | 'never' | FeatureToggleType>();
  readonly ishFeatureElse = input<TemplateRef<unknown>>();

  constructor(
    private templateRef: TemplateRef<unknown>,
    private viewContainer: ViewContainerRef,
    private featureToggle: FeatureToggleService,
    private cdRef: ChangeDetectorRef
  ) {
    combineLatest([
      toObservable(this.ishFeature).pipe(
        switchMap(feature => (feature ? this.featureToggle.enabled$(feature) : of(false))),
        distinctUntilChanged()
      ),
      toObservable(this.ishFeatureElse),
    ])
      .pipe(takeUntilDestroyed())
      .subscribe(([enabled, otherTemplateRef]) => {
        this.viewContainer.clear();
        if (enabled) {
          this.viewContainer.createEmbeddedView(this.templateRef);
        } else if (otherTemplateRef) {
          this.viewContainer.createEmbeddedView(otherTemplateRef);
        }
        this.cdRef.markForCheck();
      });
  }
}
