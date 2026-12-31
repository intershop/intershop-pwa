import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { ContentPageletView } from 'ish-core/models/content-view/content-view.model';

/**
 * The Content Slot Component renders the assigned sub pagelets
 * of the identified 'slot' of the given 'pagelet'.
 * By default it is just using the {@link ContentPageletComponent}
 * to render each sub pagelet.
 * If more specific HTML or functionality is needed for the rendering
 * the 'wrapper' flag needs to be used to use the provided HTML for rendering.
 *
 * @example
 * ```html
 * <ish-content-slot [slot]="'app_pwa:slot.pagelet2-Slot'" [pagelet]="pagelet" />
 *
 * <ish-content-slot slot="app_pwa:slot.pagelet2-Slot" [pagelet]="pagelet" [wrapper]="true">
 *   @for (slotPagelet of slotPagelets; track slotPagelet) {
 *     <div><ish-content-pagelet [pageletId]="slotPagelet" /></div>
 *   }
 * </ish-content-slot>
 * ```
 */
@Component({
  selector: 'ish-content-slot',
  standalone: false,
  templateUrl: './content-slot.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContentSlotComponent {
  /**
   * The DefinitionQualifiedName of the slot that should be rendered.
   */
  readonly slot = input.required<string>();
  /**
   * The parent Pagelet that contains the slot.
   */
  readonly pagelet = input<ContentPageletView>(undefined);
  /**
   * An optional flag that controls the rendering of the pagelets with the wrapped HTML content.
   */
  readonly wrapper = input<boolean>(undefined);
}
