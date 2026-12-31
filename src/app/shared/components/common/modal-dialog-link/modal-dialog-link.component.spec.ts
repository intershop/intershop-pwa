import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslatePipe, provideTranslateService } from '@ngx-translate/core';
import { MockComponent } from 'ng-mocks';

import { ModalDialogComponent } from 'ish-shared/components/common/modal-dialog/modal-dialog.component';

import { ModalDialogLinkComponent } from './modal-dialog-link.component';

describe('Modal Dialog Link Component', () => {
  let component: ModalDialogLinkComponent;
  let fixture: ComponentFixture<ModalDialogLinkComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [MockComponent(ModalDialogComponent), ModalDialogLinkComponent],
      imports: [TranslatePipe],
      providers: [provideTranslateService()],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ModalDialogLinkComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement;
    fixture.componentRef.setInput('linkText', 'link');
  });

  it('should be created', () => {
    expect(component).toBeTruthy();
    expect(element).toBeTruthy();
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should render a link and a dialog after creation', () => {
    fixture.componentRef.setInput('linkText', 'testLink');
    fixture.componentRef.setInput('options', { titleText: 'Dialog Title' });

    expect(() => fixture.detectChanges()).not.toThrow();
    expect(element.textContent).toContain('testLink');
    expect(element.querySelector('ish-modal-dialog')).toBeTruthy();
  });
});
