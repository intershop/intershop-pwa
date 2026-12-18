import { APP_BASE_HREF, Location } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { TranslatePipe, TranslateService, provideTranslateService } from '@ngx-translate/core';
import { instance, mock, when } from 'ts-mockito';

import { AppFacade } from 'ish-core/facades/app.facade';

import { ServerHtmlDirective } from './server-html.directive';

describe('Server Html Directive', () => {
  describe('transforming links', () => {
    let element: HTMLElement;

    beforeEach(() => {
      const appFacade = mock(AppFacade);
      when(appFacade.icmBaseUrl).thenReturn('http://example.org');

      @Component({
        standalone: false,
        template: ` <div [ishServerHtml]="html"></div> `,
        changeDetection: ChangeDetectionStrategy.OnPush,
      })
      class TestComponent {
        html = `<div><a href="product://8182790134362@inSPIRED-inTRONICS">Product</a></div>
        <div><a href="http://google.de">Google</a></div>
        <div><a href="route://basket">Basket</a></div>
        <div><a href="/INTERSHOP/static/WFS/channel/test.pdf">Relative Pdf link</a></div>`;
      }

      TestBed.configureTestingModule({
        declarations: [ServerHtmlDirective, TestComponent],
        providers: [
          { provide: APP_BASE_HREF, useValue: '/' },
          { provide: AppFacade, useFactory: () => instance(appFacade) },
        ],
      }).compileComponents();

      const fixture = TestBed.createComponent(TestComponent);
      fixture.detectChanges();
      element = fixture.nativeElement;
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
    let element: HTMLElement;

    beforeEach(() => {
      @Component({
        standalone: false,
        template: ` <div [ishServerHtml]="html"></div> `,
        changeDetection: ChangeDetectionStrategy.OnPush,
      })
      class TestComponent {
        html = `<img src="https://./?[ismediaobject]isfile://inSPIRED-Site/inTRONICS_Business/inSPIRED/en_US/logo.png|/INTERSHOP/static/WFS/inSPIRED-Site/inTRONICS_Business/inSPIRED/en_US/logo.png[/ismediaobject]" alt="logo" width="100" height="100"/>
          <img src="/INTERSHOP/static/WFS/inSPIRED-Site/inTRONICS_Business/inSPIRED/en_US/logo.png" alt="logo" width="100" height="100"/>`;
      }

      const appFacade = mock(AppFacade);
      when(appFacade.icmBaseUrl).thenReturn('http://example.org');

      TestBed.configureTestingModule({
        declarations: [ServerHtmlDirective, TestComponent],
        providers: [
          { provide: APP_BASE_HREF, useValue: '/' },
          { provide: AppFacade, useFactory: () => instance(appFacade) },
        ],
      }).compileComponents();

      const fixture = TestBed.createComponent(TestComponent);
      fixture.detectChanges();
      element = fixture.nativeElement;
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
    let element: HTMLElement;

    beforeEach(() => {
      @Component({
        standalone: false,
        template: ` <div [ishServerHtml]="html"></div> `,
        changeDetection: ChangeDetectionStrategy.OnPush,
      })
      class TestComponent {
        html = `<img src="https://google.de/logo.png" alt="LOGO" />`;
      }

      TestBed.configureTestingModule({
        declarations: [ServerHtmlDirective, TestComponent],
        providers: [
          { provide: APP_BASE_HREF, useValue: '/' },
          { provide: AppFacade, useFactory: () => instance(mock(AppFacade)) },
        ],
      }).compileComponents();

      const fixture = TestBed.createComponent(TestComponent);
      fixture.detectChanges();
      element = fixture.nativeElement;
    });

    it('should transform the given media object source to the correct source', () => {
      expect(element).toMatchInlineSnapshot(`<div><img src="https://google.de/logo.png" alt="LOGO" /></div>`);
    });
  });

  describe('with links in translations', () => {
    let element: HTMLElement;
    let location: Location;

    beforeEach(() => {
      @Component({
        standalone: false,
        template: ` <div [ishServerHtml]="'get.help.at' | translate: { '0': 'page://page.helpdesk' }"></div> `,
        changeDetection: ChangeDetectionStrategy.OnPush,
      })
      class TestComponent {}

      TestBed.configureTestingModule({
        declarations: [ServerHtmlDirective, TestComponent],
        imports: [TranslatePipe],
        providers: [
          { provide: APP_BASE_HREF, useValue: '/' },
          { provide: AppFacade, useFactory: () => instance(mock(AppFacade)) },
          provideRouter([{ path: '**', component: TestComponent }]),
          provideTranslateService(),
        ],
      }).compileComponents();

      const translate = TestBed.inject(TranslateService);
      translate.use('en');
      translate.set('get.help.at', 'Get help at <a href="{{0}}">our HelpDesk</a>. We are there for you!');

      const fixture = TestBed.createComponent(TestComponent);
      fixture.detectChanges();
      element = fixture.nativeElement;
      location = TestBed.inject(Location);
    });

    it('should transform the links within translated input to routing links', () => {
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

  describe('with links in translations and baseHref', () => {
    let element: HTMLElement;
    let location: Location;

    beforeEach(() => {
      @Component({
        standalone: false,
        template: ` <div [ishServerHtml]="'get.help.at' | translate: { '0': 'page://page.helpdesk' }"></div> `,
        changeDetection: ChangeDetectionStrategy.OnPush,
      })
      class TestComponent {}

      TestBed.configureTestingModule({
        declarations: [ServerHtmlDirective, TestComponent],
        imports: [TranslatePipe],
        providers: [
          { provide: APP_BASE_HREF, useValue: '/americas' },
          { provide: AppFacade, useFactory: () => instance(mock(AppFacade)) },
          provideRouter([{ path: '**', component: TestComponent }]),
          provideTranslateService(),
        ],
      }).compileComponents();

      const translate = TestBed.inject(TranslateService);
      translate.use('en');
      translate.set('get.help.at', 'Get help at <a href="{{0}}">our HelpDesk</a>. We are there for you!');

      const fixture = TestBed.createComponent(TestComponent);
      fixture.detectChanges();
      element = fixture.nativeElement;
      location = TestBed.inject(Location);
    });

    it('should transform the links within translated input to routing links', () => {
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
    let element: HTMLElement;
    let customCallback: jest.Mock;

    const clickLink = (selector: string) => {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true });
      element.querySelector(selector).dispatchEvent(event);
      return event;
    };

    beforeEach(() => {
      customCallback = jest.fn();

      @Component({
        standalone: false,
        template: ` <div [callbacks]="callbacks" [ishServerHtml]="html"></div> `,
        changeDetection: ChangeDetectionStrategy.OnPush,
      })
      class TestComponent {
        html = `<a id="back" callback="navigateBack">Back</a>
          <a id="reload" callback="reloadPage">Reload</a>
          <a id="custom" callback="custom">Custom</a>`;
        callbacks = { custom: customCallback, reloadPage: customCallback };
      }

      TestBed.configureTestingModule({
        declarations: [ServerHtmlDirective, TestComponent],
        providers: [
          { provide: APP_BASE_HREF, useValue: '/' },
          { provide: AppFacade, useFactory: () => instance(mock(AppFacade)) },
        ],
      }).compileComponents();

      const fixture = TestBed.createComponent(TestComponent);
      fixture.detectChanges();
      element = fixture.nativeElement;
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
    let fixture: ComponentFixture<unknown>;
    let host: HTMLElement;
    let serverNode: Node;

    const createWithServerContent = (serverHtml: string, clientHtml: string) => {
      @Component({
        standalone: false,
        template: ` <div [ishServerHtml]="html"></div> `,
        changeDetection: ChangeDetectionStrategy.OnPush,
      })
      class TestComponent {
        html = clientHtml;
      }

      TestBed.configureTestingModule({
        declarations: [ServerHtmlDirective, TestComponent],
        providers: [
          { provide: APP_BASE_HREF, useValue: '/' },
          { provide: AppFacade, useFactory: () => instance(mock(AppFacade)) },
        ],
      }).compileComponents();

      fixture = TestBed.createComponent(TestComponent);
      host = fixture.debugElement.query(By.directive(ServerHtmlDirective)).nativeElement;
      // simulate the DOM nodes delivered by SSR before hydration
      host.innerHTML = serverHtml;
      serverNode = host.firstChild;
      fixture.detectChanges();
    };

    it('should keep the server rendered nodes if the text content is unchanged', () => {
      createWithServerContent('<a href="/basket">Basket</a>', '<a href="route://basket">Basket</a>');

      expect(host.firstChild).toBe(serverNode);
      expect(host.innerHTML).toMatchInlineSnapshot(`"<a href="/basket">Basket</a>"`);
    });

    it('should replace the server rendered nodes if the text content differs', () => {
      createWithServerContent('<span>Prices include VAT</span>', '<span>Prices exclude VAT</span>');

      expect(host.firstChild).not.toBe(serverNode);
      expect(host.textContent).toEqual('Prices exclude VAT');
    });
  });
});
