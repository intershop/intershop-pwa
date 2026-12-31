import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { BasketSurcharge } from 'ish-core/models/basket-surcharge/basket-surcharge.model';

/**
 * Displays a 'Details' link that opens the description of a basket or line item surcharge in a popover.
 * Renders nothing if the surcharge has no description.
 *
 * @example
 * <ish-basket-surcharge-details [surcharge]="surcharge" />
 */
@Component({
  selector: 'ish-basket-surcharge-details',
  standalone: false,
  templateUrl: './basket-surcharge-details.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BasketSurchargeDetailsComponent {
  readonly surcharge = input.required<BasketSurcharge>();
}
