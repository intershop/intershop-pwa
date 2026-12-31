import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, Inject, OnChanges, SimpleChanges, input } from '@angular/core';

import { DeviceType } from 'ish-core/models/viewtype/viewtype.types';

type CollapsibleComponent = 'minibasket' | 'navbar' | 'search';

/**
 * The Header Component displays the page header.
 *
 * It uses the {@link LoginStatusComponent} for rendering the users login status.
 * It uses the {@link ProductCompareStatusComponent} for rendering the product compare button and count.
 * It uses the {@link MobileBasketComponent} for rendering the mobile basket button and basket item count.
 * It uses the {@link LanguageSwitchComponent} for rendering the language selection dropdown.
 * It uses the {@link SearchBoxComponent} for rendering the search box.
 * It uses the {@link HeaderNavigationComponent} for rendering the pages main navigation.
 * It uses the {@link MiniBasketComponent} for rendering mini basket on desktop sized viewports.
 *
 * @example
 * <ish-header />
 */
@Component({
  selector: 'ish-header-default',
  standalone: false,
  templateUrl: './header-default.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeaderDefaultComponent implements OnChanges {
  readonly isSticky = input(false);
  readonly deviceType = input<DeviceType>(undefined);
  // not-dead-code
  readonly reset = input<unknown>(undefined);

  private activeComponent: CollapsibleComponent = 'search';

  constructor(@Inject(DOCUMENT) private document: Document) {}

  ngOnChanges(changes: SimpleChanges<HeaderDefaultComponent>) {
    if (changes.reset) {
      this.activeComponent = 'search';
    }
    this.toggleSpecialStatusOfSearch();
  }

  get showSearch() {
    return (
      this.activeComponent === 'search' &&
      // always show for sticky header
      (this.deviceType() === 'mobile' || this.isSticky())
    );
  }

  get showNavBar() {
    const deviceType = this.deviceType();
    return (
      this.activeComponent === 'navbar' ||
      // always show for desktop
      deviceType === 'desktop' ||
      // always show for tablet on top
      (deviceType === 'tablet' && !this.isSticky())
    );
  }

  get showDesktopLogoLink() {
    const deviceType = this.deviceType();
    return (!this.isSticky() && deviceType === 'tablet') || deviceType === 'desktop';
  }

  get showMobileLogoLink() {
    const deviceType = this.deviceType();
    return (this.isSticky() && deviceType !== 'desktop') || deviceType === 'mobile';
  }

  private toggleSpecialStatusOfSearch() {
    // deactivate search when switching to sticky header
    const isSticky = this.isSticky();
    if (isSticky && this.activeComponent === 'search') {
      this.activeComponent = undefined;
    }
    // activate search when scrolling to top and no other is active
    if (!isSticky && !this.activeComponent) {
      this.activeComponent = 'search';
    }
  }

  toggle(component: CollapsibleComponent) {
    if (this.activeComponent === component) {
      // activate search bar when on top and no other is active
      this.activeComponent = !this.isSticky() ? 'search' : undefined;
    } else {
      this.activeComponent = component;

      if (component === 'search') {
        this.focusSearch();
      }
    }
  }

  // scroll to the top and set focus to search input
  scrollTopAndFocusSearch() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const checkInterval = setInterval(() => {
      if (window.scrollY === 0) {
        // wait until page has scrolled to top
        clearInterval(checkInterval);
        this.focusSearch();
      }
    }, 500);
  }

  private focusSearch() {
    this.document.getElementById('header-search-input').focus();
  }
}
