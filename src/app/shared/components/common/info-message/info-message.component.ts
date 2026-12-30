import { ChangeDetectionStrategy, Component, OnChanges, input } from '@angular/core';

import { MessageFacade } from 'ish-core/facades/message.facade';

/**
 * The Info Message Component displays an info message as inline message or as toast.
 *
 * @example
 * <ish-info-message message="quote.error.not_started" [toast]="false" />
 */
@Component({
  selector: 'ish-info-message',
  standalone: false,
  templateUrl: './info-message.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InfoMessageComponent implements OnChanges {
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
      this.messageFacade.info({
        message,
      });
    }
  }
}
