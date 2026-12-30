import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * The Info Box Component renders the parent's outlet html in a box.
 * If an edit routerLink is given a link is displayed to route to an edit page
 *
 * @example
 * <ish-info-box editRouterLink="/checkout/address" heading="checkout.widget.billing-address.heading" >
 *  <ish-address [address]="basket.invoiceToAddress" />
 * </ish-info-box>
 */
@Component({
  selector: 'ish-info-box',
  standalone: false,
  templateUrl: './info-box.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InfoBoxComponent {
  /**
   * Translation key of the box title (or a title text).
   */
  readonly heading = input<string>(undefined);

  /**
   * Router link for Editing the displayed data. If a routerLink is given a link is displayed to route to an edit page
   */
  readonly editRouterLink = input<string>(undefined);

  /**
   * Additional css classes to be passed to the infobox div
   */
  readonly cssClass = input<string>(undefined);
}
