import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslatePipe, provideTranslateService } from '@ngx-translate/core';
import { MockDirective, MockPipe } from 'ng-mocks';

import { IdentityProviderCapabilityDirective } from 'ish-core/directives/identity-provider-capability.directive';
import { ServerHtmlDirective } from 'ish-core/directives/server-html.directive';
import { IdentityProviderModule } from 'ish-core/identity-provider.module';
import { User } from 'ish-core/models/user/user.model';
import { ServerSettingPipe } from 'ish-core/pipes/server-setting.pipe';

import { AccountProfileComponent } from './account-profile.component';

describe('Account Profile Component', () => {
  let component: AccountProfileComponent;
  let fixture: ComponentFixture<AccountProfileComponent>;
  let element: HTMLElement;

  const user = { firstName: 'Patricia', lastName: 'Miller', email: 'patricia@test.intershop.de' } as User;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [
        AccountProfileComponent,
        IdentityProviderCapabilityDirective,
        MockDirective(ServerHtmlDirective),
        MockPipe(ServerSettingPipe, () => true),
      ],
      imports: [IdentityProviderModule.forTesting(), TranslatePipe],
      providers: [provideTranslateService()],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(AccountProfileComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement;
    fixture.componentRef.setInput('user', user);
  });

  it('should be created', () => {
    expect(component).toBeTruthy();
    expect(element).toBeTruthy();
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should display customer data and edit links after creation', () => {
    fixture.detectChanges();
    expect(element.querySelector('[data-testing-id="email-field"]').innerHTML).toBe('patricia@test.intershop.de');
    expect(element.querySelector('[data-testing-id="edit-email"]')).toBeTruthy();
    expect(element.querySelector('[data-testing-id="edit-password"]')).toBeTruthy();
    expect(element.querySelector('[data-testing-id="edit-user"]')).toBeTruthy();

    expect(element.querySelector('[data-testing-id="company-info"]')).toBeFalsy();
    expect(element.querySelector('[data-testing-id="edit-company"]')).toBeFalsy();
  });

  it('should display newsletter subscription status when the newsletter feature is enabled', () => {
    fixture.detectChanges();

    expect(element.querySelector('[data-testing-id="newsletter-info"]')).toBeTruthy();
  });
});
