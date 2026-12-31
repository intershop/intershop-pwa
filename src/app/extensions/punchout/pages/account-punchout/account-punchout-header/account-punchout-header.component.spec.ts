import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterModule, provideRouter } from '@angular/router';
import { NgbNavModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe, TranslateService, provideTranslateService } from '@ngx-translate/core';
import { MockComponent } from 'ng-mocks';

import { ErrorMessageComponent } from 'ish-shared/components/common/error-message/error-message.component';
import { InfoMessageComponent } from 'ish-shared/components/common/info-message/info-message.component';

import { AccountPunchoutHeaderComponent } from './account-punchout-header.component';

describe('Account Punchout Header Component', () => {
  let component: AccountPunchoutHeaderComponent;
  let fixture: ComponentFixture<AccountPunchoutHeaderComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NgbNavModule, RouterModule, TranslatePipe],
      declarations: [
        AccountPunchoutHeaderComponent,
        MockComponent(ErrorMessageComponent),
        MockComponent(InfoMessageComponent),
      ],
      providers: [provideRouter([]), provideTranslateService()],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(AccountPunchoutHeaderComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement;

    fixture.componentRef.setInput('punchoutTypes', ['oci', 'cxml']);
    fixture.componentRef.setInput('selectedType', 'cxml');
    const translate = TestBed.inject(TranslateService);
    translate.setFallbackLang('en');
    translate.use('en');
    translate.set('account.punchout.type.text', '{{0}}');
  });

  it('should be created', () => {
    expect(component).toBeTruthy();
    expect(element).toBeTruthy();
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should display tabs for all punchoutTypes', () => {
    fixture.detectChanges();

    expect(element.querySelectorAll('.nav-tabs a.nav-link')).toHaveLength(2);
  });

  it('should display the selected type as active after init', () => {
    fixture.detectChanges();

    expect(element.querySelector('.nav-tabs .active').textContent).toMatchInlineSnapshot(`"cxml"`);
  });

  it('should not display tabs if there are less than 2 types', () => {
    fixture.componentRef.setInput('punchoutTypes', ['cxml']);
    fixture.detectChanges();

    expect(element.querySelector('.nav-tabs')).toBeFalsy();
  });

  it('should display an info message if there are no types-header', () => {
    fixture.componentRef.setInput('punchoutTypes', []);
    fixture.detectChanges();

    expect(element.querySelector('ish-info-message')).toBeTruthy();
    expect(element.querySelector('.nav-tabs')).toBeFalsy();
  });
});
