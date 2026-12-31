import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/**
 * Displays the Copilot icon, title and subtitle, with an optional button that resets the chat.
 */
@Component({
  selector: 'ish-copilot-embedded-header',
  standalone: false,
  templateUrl: './copilot-embedded-header.component.html',
  styleUrls: ['./copilot-embedded-header.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CopilotEmbeddedHeaderComponent {
  readonly canReset = input(true);

  readonly resetChat = output<void>();
}
