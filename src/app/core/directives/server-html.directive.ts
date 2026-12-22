import { APP_BASE_HREF, DOCUMENT } from '@angular/common';
import {
  AfterContentInit,
  AfterViewInit,
  Directive,
  ElementRef,
  Inject,
  Input,
  OnChanges,
  Renderer2,
  SimpleChanges,
  inject,
} from '@angular/core';
import { Router } from '@angular/router';

import { AppFacade } from 'ish-core/facades/app.facade';
import { hashString } from 'ish-core/utils/functions';
import { LinkParser } from 'ish-core/utils/link-parser';

const SERVER_HTML_HASH_ATTRIBUTE = 'data-server-html-hash';

@Directive({
  selector: '[ishServerHtml]',
  standalone: false,
  host: {
    '(click)': 'onClick($event)',
    '(keydown.enter)': 'onKeydown($event)',
    '(keydown.space)': 'onKeydown($event)',
  },
})
export class ServerHtmlDirective implements AfterContentInit, AfterViewInit, OnChanges {
  @Input() callbacks: Record<string, (event?: MouseEvent) => void>;

  private renderer = inject(Renderer2);
  private document = inject(DOCUMENT);

  /**
   * Callbacks available for every server HTML, e.g. <a callback="reloadPage">, as CSP-compliant replacement for 'javascript:' links.
   * Callbacks passed via the 'callbacks' input take precedence.
   */
  private readonly defaultCallbacks: Record<string, (event?: MouseEvent) => void> = {
    reloadPage: () => this.document.defaultView?.location.reload(),
    navigateBack: () => this.document.defaultView?.history.back(),
  };

  constructor(
    private router: Router,
    private elementRef: ElementRef,
    private appFacade: AppFacade,
    @Inject(APP_BASE_HREF) private baseHref: string
  ) {}

  @Input() set ishServerHtml(val: string) {
    const element = this.elementRef.nativeElement as HTMLElement;
    // insertAdjacentHTML converts the value to a string, so the hash has to be computed for the same string
    const html = `${val}`;

    if (SSR) {
      this.renderer.setAttribute(element, SERVER_HTML_HASH_ATTRIBUTE, hashString(html));
    } else if (element.hasAttribute(SERVER_HTML_HASH_ATTRIBUTE)) {
      // only the first value after SSR finds the attribute, because it is removed here
      const serverHash = element.getAttribute(SERVER_HTML_HASH_ATTRIBUTE);
      this.renderer.removeAttribute(element, SERVER_HTML_HASH_ATTRIBUTE);
      // Keep the DOM nodes produced by SSR so hydration does not turn unchanged HTML into a new LCP candidate.
      // Changed HTML is rendered again, because SSR renders without user context (e.g. customer type).
      if (serverHash === hashString(html)) {
        return;
      }
    }

    while (element.firstChild) {
      element.removeChild(element.firstChild);
    }
    element.insertAdjacentHTML('afterbegin', html);
  }

  ngOnChanges(changes: SimpleChanges<ServerHtmlDirective>): void {
    if (changes.ishServerHtml && !changes.ishServerHtml.firstChange) {
      this.patchElements();
    }
  }

  ngAfterContentInit() {
    this.patchElements();
  }

  private patchElements() {
    // use setAttribute here to bypass security check
    Array.from(this.elementRef.nativeElement.querySelectorAll('[href]')).forEach((element: HTMLElement) => {
      const href = element.getAttribute('href');

      this.renderer.setAttribute(
        element,
        'href',
        href.startsWith('/INTERSHOP/') ? this.transformMediaObjectSrc(href) : LinkParser.parseLink(href, this.baseHref)
      );
    });
    Array.from(this.elementRef.nativeElement.querySelectorAll('[src]')).forEach((element: HTMLElement) => {
      this.renderer.setAttribute(element, 'src', this.transformMediaObjectSrc(element.getAttribute('src')));
    });
    // callback links without href are not focusable by default
    Array.from(this.elementRef.nativeElement.querySelectorAll('a[callback]:not([href])')).forEach(
      (element: HTMLElement) => {
        if (!element.hasAttribute('role')) {
          this.renderer.setAttribute(element, 'role', 'button');
        }
        if (!element.hasAttribute('tabindex')) {
          this.renderer.setAttribute(element, 'tabindex', '0');
        }
      }
    );
  }

  private transformMediaObjectSrc(src: string) {
    const regex = /.*\[ismediaobject\](.*?)\[\/ismediaobject\].*/;
    if (regex.test(src)) {
      const [, ismediaobjectContent] = regex.exec(src);
      const mediaObjectSrc = ismediaobjectContent.split('|')[1];
      return this.appFacade.icmBaseUrl + mediaObjectSrc;
    } else if (src.startsWith('/INTERSHOP/')) {
      return this.appFacade.icmBaseUrl + src;
    } else {
      return src;
    }
  }

  ngAfterViewInit() {
    this.elementRef.nativeElement.removeAttribute('ng-reflect-ish-server-html');
  }

  // links without href do not provide native keyboard activation
  onKeydown(event: Event) {
    const target = event.target as HTMLElement;
    if (target.tagName === 'A' && target.hasAttribute('callback') && !target.hasAttribute('href')) {
      event.preventDefault();
      target.click();
    }
  }

  // eslint-disable-next-line complexity
  onClick(event: MouseEvent) {
    // go along path of click but not further up than self
    for (let el = event.target as HTMLElement; el && el !== this.elementRef.nativeElement; el = el.parentElement) {
      // anchors only
      if (el.tagName === 'A') {
        const href = el.getAttribute('href');
        const cb = el.getAttribute('callback');
        const callback = cb && (this.callbacks?.[cb] ?? this.defaultCallbacks[cb]);

        // handle links with callback functions, e.g. <a callback="availableCallbackFunction">
        if (typeof callback === 'function') {
          callback(event);
        }

        if (
          !href ||
          href.startsWith('http') ||
          href.startsWith('javascript:') ||
          el.getAttribute('target') === '_blank' ||
          el.getAttribute('target') === '_self'
        ) {
          // apply default link handling
          return;
        }

        const routeHref =
          this.baseHref !== '/' && href.startsWith(this.baseHref) ? href.substring(this.baseHref.length) : href;

        // handle fragment links / anchor navigation
        if (routeHref.startsWith('#')) {
          this.elementRef.nativeElement
            .querySelector(routeHref)
            ?.scrollIntoView({ block: 'start', behavior: 'smooth' });
        } else {
          // otherwise handle as routerLink
          this.router.navigateByUrl(routeHref);
        }

        // prevent default link handling
        event.preventDefault();
        return false;
      }
    }
  }
}
