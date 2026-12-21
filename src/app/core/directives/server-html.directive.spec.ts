import { APP_BASE_HREF, Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { instance, mock, when } from 'ts-mockito';

import { AppFacade } from 'ish-core/facades/app.facade';
import { hashString } from 'ish-core/utils/functions';

import { ServerHtmlDirective } from './server-html.directive';

@Component({
  standalone: false,
  template: ` <div [callbacks]="callbacks" [ishServerHtml]="html()"></div> `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestComponent {
  html = signal('');
  callbacks: Record<string, () => void>;
}

describe('Server Html Directive', () => {
  let fixture: ComponentFixture<TestComponent>;
  let element: HTMLElement;
  let host: HTMLElement;

  beforeEach(async () => {
    const appFacade = mock(AppFacade);
    when(appFacade.icmBaseUrl).thenReturn('http://example.org');

    await TestBed.configureTestingModule({
      declarations: [ServerHtmlDirective, TestComponent],
      providers: [
        { provide: APP_BASE_HREF, useValue: '/' },
        { provide: AppFacade, useFactory: () => instance(appFacade) },
        provideRouter([{ path: '**', component: TestComponent }]),
      ],
    }).compileComponents();
  });

  // the input is applied with the first change detection
  const createComponent = (html: string) => {
    fixture = TestBed.createComponent(TestComponent);
    fixture.componentInstance.html.set(html);
    element = fixture.nativeElement;
    host = fixture.debugElement.query(By.directive(ServerHtmlDirective)).nativeElement;
  };

  describe('transforming links', () => {
    beforeEach(() => {
      createComponent(`<div><a href="product://8182790134362@inSPIRED-inTRONICS">Product</a></div>
        <div><a href="http://google.de">Google</a></div>
        <div><a href="route://basket">Basket</a></div>
        <div><a href="/INTERSHOP/static/WFS/channel/test.pdf">Relative Pdf link</a></div>`);
      fixture.detectChanges();
    });

    it('should transform the given links to routing links', () => {
      expect(element).toMatchInlineSnapshot(`
        <div>
          <div><a href="/product/8182790134362">Product</a></div>
          <div><a href="http://google.de">Google</a></div>
          <div><a href="/basket">Basket</a></div>
          <div>
            <a href="http://example.org/INTERSHOP/static/WFS/channel/test.pdf">Relative Pdf link</a>
          </div>
        </div>
      `);
    });
  });

  describe('transforming media objects', () => {
    beforeEach(() => {
      createComponent(`<img src="https://./?[ismediaobject]isfile://inSPIRED-Site/inTRONICS_Business/inSPIRED/en_US/logo.png|/INTERSHOP/static/WFS/inSPIRED-Site/inTRONICS_Business/inSPIRED/en_US/logo.png[/ismediaobject]" alt="logo" width="100" height="100"/>
          <img src="/INTERSHOP/static/WFS/inSPIRED-Site/inTRONICS_Business/inSPIRED/en_US/logo.png" alt="logo" width="100" height="100"/>`);
      fixture.detectChanges();
    });

    it('should transform the given media object source to the correct source', () => {
      expect(element).toMatchInlineSnapshot(`
        <div>
          <img
            src="http://example.org/INTERSHOP/static/WFS/inSPIRED-Site/inTRONICS_Business/inSPIRED/en_US/logo.png"
            alt="logo"
            width="100"
            height="100"
          />
          <img
            src="http://example.org/INTERSHOP/static/WFS/inSPIRED-Site/inTRONICS_Business/inSPIRED/en_US/logo.png"
            alt="logo"
            width="100"
            height="100"
          />
        </div>
      `);
    });
  });

  describe('transforming normal content', () => {
    beforeEach(() => {
      createComponent(`<img src="https://google.de/logo.png" alt="LOGO" />`);
      fixture.detectChanges();
    });

    it('should transform the given media object source to the correct source', () => {
      expect(element).toMatchInlineSnapshot(`<div><img src="https://google.de/logo.png" alt="LOGO" /></div>`);
    });
  });

  describe('with page links', () => {
    let location: Location;

    beforeEach(() => {
      createComponent('Get help at <a href="page://page.helpdesk">our HelpDesk</a>. We are there for you!');
      fixture.detectChanges();
      location = TestBed.inject(Location);
    });

    it('should transform page links to routing links', () => {
      expect(element).toMatchInlineSnapshot(
        `<div>Get help at <a href="/page/page.helpdesk">our HelpDesk</a>. We are there for you!</div>`
      );
    });

    it('should route to linked page via angular router', fakeAsync(() => {
      element.querySelector('a').click();

      tick(500);

      expect(location.path()).toMatchInlineSnapshot(`"/page/page.helpdesk"`);
    }));
  });

  describe('with page links and baseHref', () => {
    let location: Location;

    beforeEach(() => {
      TestBed.overrideProvider(APP_BASE_HREF, { useValue: '/americas' });
      createComponent('Get help at <a href="page://page.helpdesk">our HelpDesk</a>. We are there for you!');
      fixture.detectChanges();
      location = TestBed.inject(Location);
    });

    it('should transform page links to routing links', () => {
      expect(element).toMatchInlineSnapshot(`
        <div>
          Get help at <a href="/americas/page/page.helpdesk">our HelpDesk</a>. We are there for you!
        </div>
      `);
    });

    it('should route to linked page via angular router', fakeAsync(() => {
      element.querySelector('a').click();

      tick(500);

      expect(location.path()).toMatchInlineSnapshot(`"/page/page.helpdesk"`);
    }));
  });

  describe('with callbacks', () => {
    let customCallback: jest.Mock;

    const clickLink = (selector: string) => {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true });
      element.querySelector(selector).dispatchEvent(event);
      return event;
    };

    beforeEach(() => {
      customCallback = jest.fn();

      createComponent(`<a id="back" callback="navigateBack">Back</a>
          <a id="reload" callback="reloadPage">Reload</a>
          <a id="custom" callback="custom">Custom</a>`);
      fixture.componentInstance.callbacks = { custom: customCallback, reloadPage: customCallback };
      fixture.detectChanges();
    });

    it('should call the default navigateBack callback', () => {
      const back = jest.spyOn(window.history, 'back').mockImplementation(() => undefined);

      clickLink('#back');

      expect(back).toHaveBeenCalledTimes(1);
      back.mockRestore();
    });

    it('should prefer callbacks passed via input over default callbacks', () => {
      clickLink('#reload');

      expect(customCallback).toHaveBeenCalledTimes(1);
    });

    it('should call custom callbacks of links without href', () => {
      clickLink('#custom');

      expect(customCallback).toHaveBeenCalledTimes(1);
    });

    it('should make callback links without href focusable buttons', () => {
      const link = element.querySelector('#custom');

      expect(link.getAttribute('role')).toEqual('button');
      expect(link.getAttribute('tabindex')).toEqual('0');
    });

    it('should call callbacks of links without href when Enter is pressed', () => {
      element.querySelector('#custom').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

      expect(customCallback).toHaveBeenCalledTimes(1);
    });

    it('should call callbacks of links without href without scrolling when Space is pressed', () => {
      const event = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });

      element.querySelector('#custom').dispatchEvent(event);

      expect(customCallback).toHaveBeenCalledTimes(1);
      expect(event.defaultPrevented).toBeTrue();
    });
  });

  describe('with server rendered content', () => {
    let serverNode: Node;

    const hydrate = (clientHtml: string, server?: { dom: string; hash?: string }) => {
      createComponent(clientHtml);
      if (server) {
        // simulate the DOM nodes delivered by SSR before hydration
        host.innerHTML = server.dom;
        if (server.hash) {
          host.setAttribute('data-server-html-hash', server.hash);
        }
        serverNode = host.firstChild;
      }
      fixture.detectChanges();
    };

    describe.onSSREnvironment('during SSR', () => {
      it('should mark the host with the hash of the rendered HTML', () => {
        hydrate('<span>Server</span>');

        expect(host.getAttribute('data-server-html-hash')).toEqual(hashString('<span>Server</span>'));
        expect(host.innerHTML).toEqual('<span>Server</span>');
      });
    });

    it('should keep the server rendered nodes if the client renders the same HTML', () => {
      const html = '<a href="route://basket">Basket</a>';
      hydrate(html, { dom: '<a href="/basket">Basket</a>', hash: hashString(html) });

      expect(host.firstChild).toBe(serverNode);
      expect(host.innerHTML).toEqual('<a href="/basket">Basket</a>');
      expect(host.hasAttribute('data-server-html-hash')).toBeFalse();
    });

    it('should render later values after keeping the server rendered nodes', () => {
      const html = '<span>Server</span>';
      hydrate(html, { dom: html, hash: hashString(html) });

      fixture.componentInstance.html.set('<span>Client</span>');
      fixture.detectChanges();
      fixture.componentInstance.html.set(html);
      fixture.detectChanges();

      expect(host.innerHTML).toEqual(html);
    });

    it('should replace the server rendered nodes if the text differs', () => {
      hydrate('<span>Prices exclude VAT</span>', {
        dom: '<span>Prices include VAT</span>',
        hash: hashString('<span>Prices include VAT</span>'),
      });

      expect(host.firstChild).not.toBe(serverNode);
      expect(host.innerHTML).toEqual('<span>Prices exclude VAT</span>');
    });

    it('should replace the server rendered nodes if only the markup differs', () => {
      hydrate('<a href="route://account">Continue</a>', {
        dom: '<a href="/basket">Continue</a>',
        hash: hashString('<a href="route://basket">Continue</a>'),
      });

      expect(host.firstChild).not.toBe(serverNode);
      expect(host.innerHTML).toEqual('<a href="/account">Continue</a>');
    });

    it('should render the HTML if the existing nodes are not marked as server rendered', () => {
      hydrate('<span>Content</span>', { dom: '<span>Content</span>' });

      expect(host.firstChild).not.toBe(serverNode);
      expect(host.innerHTML).toEqual('<span>Content</span>');
    });
  });
});
