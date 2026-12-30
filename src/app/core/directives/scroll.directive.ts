import { DOCUMENT } from '@angular/common';
import { Directive, ElementRef, Inject, OnChanges, input } from '@angular/core';

/**
 * Structural directive.
 * Used on an element, the elements parent will scroll to it, when the given value is true
 *
 * @example
 * <div [ishScroll]="true" [scrollDuration]="500">
 *   Parent will scroll smoothly to this element within 500 milliseconds
 * </div>
 * or
 * <div [ishScroll]="true">
 *   Parent will scroll to this element instantly
 * </div>
 * or
 * <div [ishScroll]="false">
 *   Parent will not scroll to this element
 * </div>
 */
@Directive({
  selector: '[ishScroll]',
  standalone: false,
})
export class ScrollDirective implements OnChanges {
  constructor(
    private el: ElementRef,
    @Inject(DOCUMENT) private document: Document
  ) {}

  /**
   * Wether or not scrolling should happen
   */
  readonly ishScroll = input<boolean>(undefined);

  /**
   * Sets the duration for the scrolling in milliseconds.
   * If set to 0 scrolling happens instantly.
   */
  readonly scrollDuration = input(0);

  /**
   * Sets the scroll container
   * The scroll container must have a scroll bar.
   *
   * @usageNotes
   * Set it to "root" to use the window documentElement (default), "parent" to use the element's parent,
   * or pass in any HTMLElement that is a parent to the element.
   */
  readonly scrollContainer = input<'parent' | 'root' | HTMLElement>('root');

  /**
   * Sets spacing above the element in pixel.
   * If set, scrolling will target given amount of pixel above the element.
   * Set to 0 by default
   */
  readonly scrollSpacing = input(0);

  ngOnChanges() {
    if (this.ishScroll()) {
      this.scroll();
    }
  }

  private scroll() {
    const target: HTMLElement = this.el.nativeElement;
    const scrollContainer = this.scrollContainer();
    const container =
      scrollContainer === 'parent'
        ? target.parentElement
        : scrollContainer === 'root'
          ? this.document.documentElement
          : scrollContainer;

    // return if there is nothing to scroll
    if (!target.offsetParent) {
      return;
    }

    let offset: number;

    // for parent container, use simple offsetTop
    if (this.scrollContainer() === 'parent') {
      // calculate the offset from target to scrollContainer
      const targetRect = target.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();
      offset = targetRect.top - containerRect.top + container.scrollTop;
    } else {
      // for other containers, traverse the offsetParent chain
      offset = target.offsetTop;
      let tempTarget = target.offsetParent as HTMLElement;

      // traverse up the DOM tree until we reach the container
      while (tempTarget && !tempTarget.isSameNode(container) && !tempTarget.isSameNode(this.document.body)) {
        offset += tempTarget.offsetTop;
        tempTarget = tempTarget.offsetParent as HTMLElement;
      }
    }

    // apply spacing
    offset -= this.scrollSpacing();
    if (offset < 0) {
      offset = 0;
    }

    // scroll instantly if no duration is set
    if (!this.scrollDuration()) {
      container.scrollTop = offset;
      return;
    }

    // set values for animation
    let startTime: number;
    const initialScrollPosition = container.scrollTop;
    const scrollDifference = offset - initialScrollPosition;

    const step = (timestamp: number) => {
      // set start time at the beginning
      if (!startTime) {
        startTime = timestamp;
      }

      // get time passed
      const passed = timestamp - startTime;

      // exit animation when duration is reached or calculated difference is smaller than 0.5 pixel
      if (passed >= this.scrollDuration() || Math.abs(container.scrollTop - offset) <= 0.5) {
        container.scrollTop = offset;
        return;
      }

      // current progress of the animation based on timing
      const progress = passed / this.scrollDuration();

      // cubic ease-in-out function
      const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

      // set new scroll value based on current time progression
      container.scrollTop = initialScrollPosition + scrollDifference * ease(progress);

      // request next animation frame
      requestAnimationFrame(step);
    };

    // start animation by requesting animation frame
    requestAnimationFrame(step);
  }
}
