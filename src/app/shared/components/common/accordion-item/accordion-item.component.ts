import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { v4 as uuid } from 'uuid';

@Component({
  selector: 'ish-accordion-item',
  standalone: false,
  templateUrl: './accordion-item.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccordionItemComponent {
  readonly heading = input<string>(undefined);
  readonly dataTestingId = input<string>(undefined);

  isCollapsed = true;

  accordionId = uuid();

  toggleCollapse() {
    this.isCollapsed = !this.isCollapsed;
  }
}
