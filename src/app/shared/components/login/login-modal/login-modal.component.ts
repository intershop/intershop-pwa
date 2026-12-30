import { ChangeDetectionStrategy, ChangeDetectorRef, Component, EventEmitter, Output } from '@angular/core';

@Component({
  selector: 'ish-login-modal',
  standalone: false,
  templateUrl: './login-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginModalComponent {
  // set by the login guard that opens the modal
  loginMessageKey: string;
  @Output() readonly closeModal = new EventEmitter<void>();

  constructor(private cdRef: ChangeDetectorRef) {}

  // not-dead-code
  detectChanges() {
    this.cdRef.detectChanges();
  }

  hide() {
    this.closeModal.emit();
  }
}
