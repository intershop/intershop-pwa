import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslatePipe, provideTranslateService } from '@ngx-translate/core';
import { anything, instance, mock, verify } from 'ts-mockito';

import { MessageFacade } from 'ish-core/facades/message.facade';

import { SuccessMessageComponent } from './success-message.component';

describe('Success Message Component', () => {
  let component: SuccessMessageComponent;
  let fixture: ComponentFixture<SuccessMessageComponent>;
  let element: HTMLElement;
  let messageFacade: MessageFacade;

  beforeEach(async () => {
    messageFacade = mock(MessageFacade);
    await TestBed.configureTestingModule({
      imports: [TranslatePipe],
      declarations: [SuccessMessageComponent],
      providers: [{ provide: MessageFacade, useFactory: () => instance(messageFacade) }, provideTranslateService()],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(SuccessMessageComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement;
    fixture.componentRef.setInput('message', undefined);
  });

  it('should be created', () => {
    expect(component).toBeTruthy();
    expect(element).toBeTruthy();
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should not render a message if no message occurs', () => {
    fixture.detectChanges();
    expect(element.querySelector('[role="alert"]')).toBeFalsy();
  });

  it('should render a message if a message occurs and toast is false', () => {
    fixture.componentRef.setInput('message', 'Test Message');
    fixture.componentRef.setInput('toast', false);
    fixture.detectChanges();
    expect(element.querySelector('[role="alert"]')).toBeTruthy();
  });

  it('should trigger success toast if a message occurs and toast is true', () => {
    fixture.componentRef.setInput('message', 'Test Message');
    fixture.componentRef.setInput('toast', true);
    fixture.detectChanges();
    verify(messageFacade.success(anything())).once();
  });
});
