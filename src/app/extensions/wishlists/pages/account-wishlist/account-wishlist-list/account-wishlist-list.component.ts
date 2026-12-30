import { ChangeDetectionStrategy, Component, DestroyRef, OnChanges, inject, input, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslateService } from '@ngx-translate/core';
import { take } from 'rxjs/operators';

import { ModalDialogComponent } from 'ish-shared/components/common/modal-dialog/modal-dialog.component';

import { Wishlist } from '../../../models/wishlist/wishlist.model';

/**
 * The Account Wishlist List Component show the customer an overview list over his wishlists.
 *
 * @example
 * <ish-account-wishlist-list [wishlists]="wishlists" (deleteWishlist)="deleteWishlist($event)" />
 */
@Component({
  selector: 'ish-account-wishlist-list',
  standalone: false,
  templateUrl: './account-wishlist-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountWishlistListComponent implements OnChanges {
  /**
   * The list of wishlists of the customer.
   */
  readonly wishlists = input<Wishlist[]>(undefined);
  /**
   * Emits the id of the wishlist, which is to be deleted.
   */
  readonly deleteWishlist = output<string>();

  preferredWishlist: Wishlist;

  private destroyRef = inject(DestroyRef);

  constructor(private translate: TranslateService) {}

  ngOnChanges() {
    // determine preferred wishlist
    const wishlists = this.wishlists();
    this.preferredWishlist = wishlists?.length ? wishlists.find(wishlist => wishlist.preferred) : undefined;
  }

  /** Emits the id of the wishlist to delete. */
  delete(wishlistId: string) {
    this.deleteWishlist.emit(wishlistId);
  }

  /** Determine the heading of the delete modal and opens the modal. */
  openDeleteConfirmationDialog(wishlist: Wishlist, modal: ModalDialogComponent<string>) {
    this.translate
      .get('account.wishlists.delete_wishlist_dialog.header', { 0: wishlist.title })
      .pipe(take(1), takeUntilDestroyed(this.destroyRef))
      .subscribe(res => (modal.options().titleText = res));

    modal.show(wishlist.id);
  }
}
