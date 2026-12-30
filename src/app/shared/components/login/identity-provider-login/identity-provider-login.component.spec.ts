import { Location } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { instance, mock, when } from 'ts-mockito';

import { AccountFacade } from 'ish-core/facades/account.facade';
import { IdentityProviderFactory } from 'ish-core/identity-provider/identity-provider.factory';
import { Auth0SignInComponent } from 'ish-shared/components/login/auth0-sign-in/auth0-sign-in.component';
import { LoginFormComponent } from 'ish-shared/components/login/login-form/login-form.component';

import { IdentityProviderLoginComponent } from './identity-provider-login.component';

describe('Identity Provider Login Component', () => {
  let fixture: ComponentFixture<IdentityProviderLoginComponent>;
  let identityProviderFactory: IdentityProviderFactory;

  beforeEach(async () => {
    identityProviderFactory = mock(IdentityProviderFactory);
    await TestBed.configureTestingModule({
      declarations: [Auth0SignInComponent, IdentityProviderLoginComponent, LoginFormComponent],
      providers: [
        { provide: AccountFacade, useFactory: () => instance(mock(AccountFacade)) },
        { provide: IdentityProviderFactory, useFactory: () => instance(identityProviderFactory) },
        { provide: Location, useFactory: () => instance(mock(Location)) },
      ],
    })
      .overrideComponent(Auth0SignInComponent, { set: { template: '' } })
      .overrideComponent(LoginFormComponent, { set: { template: '' } })
      .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(IdentityProviderLoginComponent);
    fixture.componentRef.setInput('labelClass', 'label-class');
    fixture.componentRef.setInput('inputClass', 'input-class');
    fixture.componentRef.setInput('forgotPasswordClass', 'forgot-password-class');
    fixture.componentRef.setInput('signInClass', 'sign-in-class');
  });

  it('should be created', () => {
    expect(fixture.componentInstance).toBeTruthy();
    expect(fixture.nativeElement).toBeTruthy();
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should pass the classes to the login form', () => {
    fixture.detectChanges();

    const loginForm: LoginFormComponent = fixture.debugElement.query(
      By.directive(LoginFormComponent)
    ).componentInstance;
    expect([
      loginForm.labelClass(),
      loginForm.inputClass(),
      loginForm.forgotPasswordClass(),
      loginForm.signInClass(),
    ]).toEqual(['label-class', 'input-class', 'forgot-password-class', 'sign-in-class']);
  });

  it('should pass the sign in class to the Auth0 sign in', () => {
    when(identityProviderFactory.getType()).thenReturn('auth0');
    fixture.detectChanges();

    const auth0SignIn: Auth0SignInComponent = fixture.debugElement.query(
      By.directive(Auth0SignInComponent)
    ).componentInstance;
    expect(auth0SignIn.signInClass()).toEqual('sign-in-class');
  });
});
