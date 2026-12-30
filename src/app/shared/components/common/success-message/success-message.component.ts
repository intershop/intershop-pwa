import { ChangeDetectionStrategy, Component, OnChanges, input } from '@angular/core';

import { MessageFacade } from 'ish-core/facades/message.facade';

@Component({
  selector: 'ish-success-message',
  standalone: false,
  templateUrl: './success-message.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SuccessMessageComponent implements OnChanges {
  /**  key or message is accepted */
  readonly message = input.required<string>();
  readonly toast = input(true);

  constructor(private messageFacade: MessageFacade) {}

  ngOnChanges() {
    if (this.toast()) {
      this.displayToast();
    }
  }

  private displayToast() {
    const message = this.message();
    if (message) {
      this.messageFacade.success({
        message,
      });
    }
  }
}
