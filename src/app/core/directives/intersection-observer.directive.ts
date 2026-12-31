import { DestroyRef, Directive, ElementRef, OnInit, inject, input, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { IntersectionStatus, fromIntersectionObserver } from './utils/intersection-observer';

/**
 * detect visibility status of components via IntersectionObserver
 *
 * taken from: https://blog.bitsrc.io/angular-maximizing-performance-with-the-intersection-observer-api-23d81312f178
 */
@Directive({
  selector: '[ishIntersectionObserver]',
  standalone: false,
})
export class IntersectionObserverDirective implements OnInit {
  readonly intersectionDebounce = input(0);
  readonly intersectionRootMargin = input('0px');
  readonly intersectionRoot = input<HTMLElement>(undefined);
  readonly intersectionThreshold = input<number | number[]>(undefined);

  readonly visibilityChange = output<IntersectionStatus>();

  private destroyRef = inject(DestroyRef);

  constructor(private element: ElementRef) {}

  ngOnInit() {
    if (!SSR) {
      const element = this.element.nativeElement;
      const config = {
        root: this.intersectionRoot(),
        rootMargin: this.intersectionRootMargin(),
        threshold: this.intersectionThreshold(),
      };

      fromIntersectionObserver(element, config, this.intersectionDebounce())
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(status => {
          this.visibilityChange.emit(status);
        });
    }
  }
}
