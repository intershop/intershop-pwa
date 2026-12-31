import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  input,
  output,
  viewChild,
} from '@angular/core';

import { CopilotEmbeddedChoice } from '../../../models/copilot-embedded-choice/copilot-embedded-choice.model';

/**
 * Displays the answer options of a chatflow question as chips; multi-select options are sent together as one answer.
 */
@Component({
  selector: 'ish-copilot-embedded-choices',
  standalone: false,
  templateUrl: './copilot-embedded-choices.component.html',
  styleUrls: ['./copilot-embedded-choices.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CopilotEmbeddedChoicesComponent {
  readonly choices = input.required<CopilotEmbeddedChoice>();

  readonly answer = output<string>();

  private readonly choicesGroup = viewChild<ElementRef<HTMLElement>>('choicesGroup');

  /** Currently ticked options of a multi-select choice prompt. */
  readonly selectedOptions = new Set<string>();

  constructor() {
    // Necessary for a11y: focus ahead of the chips so the next Tab enters them.
    afterNextRender(() => this.choicesGroup().nativeElement.focus({ preventScroll: true }));
  }

  toggleOption(option: string) {
    if (this.selectedOptions.has(option)) {
      this.selectedOptions.delete(option);
    } else {
      this.selectedOptions.add(option);
    }
  }

  /** Sends the selected options as a single comma-separated answer. */
  submitSelectedOptions() {
    if (this.selectedOptions.size) {
      this.answer.emit([...this.selectedOptions].join(', '));
    }
  }
}
