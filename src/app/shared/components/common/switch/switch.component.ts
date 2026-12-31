import { ChangeDetectionStrategy, Component, OnChanges, input, output } from '@angular/core';
import { v4 as uuid } from 'uuid';

@Component({
  selector: 'ish-switch',
  standalone: true,
  templateUrl: './switch.component.html',
  styleUrls: ['./switch.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
/**
 * The Switch Component is a reusable component that allows toggling between two states for a given object.
 * The bootstrap switch component is used to render the switch.
 *
 * @example
 * <ish-switch
 *   ariaLabel="{{'account.recurring_orders.table.switch.aria_label' | translate : { '0': recurringOrder.documentNo } }}"
 *   [active]="recurringOrder.active"
 *   [id]="recurringOrder.id"
 *   (toggleSwitch)="switchActiveStatus($event)"
 * />
 */
export class SwitchComponent implements OnChanges {
  // id is not required but can be used to identify the switch context
  readonly id = input<string>(uuid());
  readonly active = input(false);
  readonly labelActive = input('');
  readonly labelInactive = input('');
  readonly disabled = input(false);
  // ariaLabel can be used to provide a label for screen readers (translated text is accepted)
  readonly ariaLabel = input('');

  readonly toggleSwitch = output<{
    active: boolean;
    id: string;
  }>();

  activeState: boolean;

  ngOnChanges() {
    this.activeState = this.active();
  }

  toggleState() {
    this.activeState = !this.activeState;
    this.toggleSwitch.emit({ active: this.activeState, id: this.id() });
  }
}
