import { APP_BASE_HREF } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  Input,
  OnChanges,
  ViewChild,
  afterNextRender,
  inject,
} from '@angular/core';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { map, tap } from 'rxjs/operators';

import { GenerateLazyComponent } from 'ish-core/utils/module-loader/generate-lazy-component.decorator';

import { AiSearchFacade } from '../../facades/ai-search.facade';
import { AiSearchAnswerHelper } from '../../models/ai-search-answer/ai-search-answer.helper';
import { AiSearchAnswerFailure } from '../../models/ai-search-answer/ai-search-answer.model';

// UC-001 BR-015: The error message and the timeout notice have texts of their own.
const FAILURE_MESSAGES: Record<AiSearchAnswerFailure, string> = {
  error: 'ai_search.answer.error',
  timeout: 'ai_search.answer.timeout',
};

interface AiSearchAnswerView {
  loading: boolean;
  html?: string;
  /** Comma-separated SKUs of the named products, passed to the Product Advisor. */
  skus?: string;
  /** Localization key of the error message or the timeout notice that replaces the placeholder. */
  failureMessage?: string;
}

/**
 * Displays the answer box with the AI answer to the search query above the product list of the search results page:
 * a placeholder while the AI answer is generated, then the shortened AI answer with "Read more", the AI-generated
 * notice, and the link to the Product Advisor, or the error message or the timeout notice instead of the AI answer.
 * Shows nothing when the search query has no AI answer.
 *
 * @example
 * <ish-ai-search-answer-box [searchQuery]="searchTerm" />
 */
@Component({
  selector: 'ish-ai-search-answer-box',
  standalone: false,
  templateUrl: './ai-search-answer-box.component.html',
  styleUrls: ['./ai-search-answer-box.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(click)': 'openNamedProduct($event)' },
})
@GenerateLazyComponent()
export class AiSearchAnswerBoxComponent implements OnChanges {
  @Input({ required: true }) searchQuery: string;

  answer$: Observable<AiSearchAnswerView>;
  expanded = false;
  truncated = false;

  private answerElement: HTMLElement;
  private resizeObserver: ResizeObserver;
  private destroyRef = inject(DestroyRef);
  private injector = inject(Injector);
  private router = inject(Router);
  private baseHref = inject(APP_BASE_HREF, { optional: true }) ?? '/';

  constructor(
    private aiSearchFacade: AiSearchFacade,
    private cd: ChangeDetectorRef
  ) {
    this.destroyRef.onDestroy(() => this.resizeObserver?.disconnect());
  }

  // UC-001 BR-006: The way to expand only when the AI answer is longer than the shortened text.
  @ViewChild('answerText') set answerText(element: ElementRef<HTMLElement>) {
    this.answerElement = element?.nativeElement;
    this.resizeObserver?.disconnect();
    this.resizeObserver = undefined;
    if (element) {
      // the AI answer appears inside @if, so it is measured once it is rendered
      afterNextRender(() => this.observeTruncation(element.nativeElement), { injector: this.injector });
    }
  }

  ngOnChanges() {
    this.expanded = false;
    this.answer$ = this.aiSearchFacade.answer$(this.searchQuery).pipe(
      // the AI answer is kept for the browser tab once it is shown
      tap(state => state?.answer && this.aiSearchFacade.keepAnswer(state.answer)),
      map(
        state =>
          state && {
            loading: state.loading,
            html: AiSearchAnswerHelper.toHtml(state.answer?.text, this.baseHref),
            skus: AiSearchAnswerHelper.namedProductSkus(state.answer?.text).join(','),
            failureMessage: FAILURE_MESSAGES[state.failure],
          }
      )
    );
  }

  /**
   * Opens the product detail page of a named product within the storefront; a click with a modifier key or another
   * mouse button keeps the browser's link handling, e.g. to open the page in a new tab.
   */
  // UC-001 BR-008: A named product links to its product detail page (A8).
  openNamedProduct(event: MouseEvent) {
    const link = (event.target as HTMLElement)?.closest?.('.ai-search-answer a[href]');
    if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
      return;
    }
    const href = link.getAttribute('href');
    event.preventDefault();
    this.router.navigateByUrl(
      this.baseHref !== '/' && href.startsWith(this.baseHref) ? href.substring(this.baseHref.length) : href
    );
  }

  expand() {
    this.expanded = true;
    this.truncated = false;
    // UC-001 NFR-006: "Read more" disappears, so the keyboard focus continues at the full AI answer.
    this.answerElement?.focus();
  }

  private observeTruncation(element: HTMLElement) {
    // the AI answer has been replaced or removed before it was rendered
    if (element !== this.answerElement) {
      return;
    }
    this.resizeObserver = new ResizeObserver(() => {
      const { scrollHeight, clientHeight } = element;
      const truncated = scrollHeight > clientHeight + 1;
      if (truncated !== this.truncated) {
        this.truncated = truncated;
        this.cd.markForCheck();
      }
    });
    this.resizeObserver.observe(element);
  }
}
