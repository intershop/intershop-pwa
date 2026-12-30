import { ChangeDetectionStrategy, ChangeDetectorRef, Component, output } from '@angular/core';

@Component({
  selector: 'ish-login-modal',
  standalone: false,
  templateUrl: './login-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginModalComponent {
  // set by the login guard that opens the modal
  loginMessageKey: string;
  readonly closeModal = output<void>();

  constructor(private cdRef: ChangeDetectorRef) {}

  // not-dead-code
  detectChanges() {
    this.cdRef.detectChanges();
  }

  hide() {
    this.closeModal.emit();
  }
}
