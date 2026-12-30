import { ChangeDetectionStrategy, Component, OnInit, input, output, viewChild } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { FormlyFieldConfig } from '@ngx-formly/core';

import { ModalDialogComponent } from 'ish-shared/components/common/modal-dialog/modal-dialog.component';
import { SpecialValidators } from 'ish-shared/forms/validators/special-validators';

import { WishlistSharing } from '../../models/wishlist-sharing/wishlist-sharing.model';
import { Wishlist } from '../../models/wishlist/wishlist.model';

/**
 * The Wishlist Sharing Dialog shows the modal to share a wishlist.
 *
 * @example
 * <ish-wishlist-sharing-dialog
    [wishlist]="wishlist"
    (submitWishlistSharing)="shareWishlist(wishlist.id)" />
 */
@Component({
  selector: 'ish-wishlist-sharing-dialog',
  standalone: false,
  templateUrl: './wishlist-sharing-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WishlistSharingDialogComponent implements OnInit {
  /**
   * Wishlist that should be shared
   */
  readonly wishlist = input.required<Wishlist>();

  /**
   * Emits the data of the wishlist sharing.
   */
  readonly submitWishlistSharing = output<WishlistSharing>();

  wishListForm = new FormGroup({});
  fields: FormlyFieldConfig[];

  primaryButton = 'account.wishlists.wishlist_sharing_form.send_button.text';
  modalHeader = 'account.wishlists.wishlist_sharing_form.heading';

  readonly modalDialog = viewChild<ModalDialogComponent<unknown>>('modal');

  ngOnInit() {
    this.fields = [
      {
        key: 'friendEmails',
        type: 'ish-text-input-field',
        props: {
          postWrappers: [{ wrapper: 'description', index: -1 }],
          required: true,
          label: 'account.wishlists.wishlist_sharing_form.friend_mails.label',
          customDescription: {
            key: 'account.wishlists.wishlist_sharing_form.friend_mails.description',
          },
          hideRequiredMarker: false,
          maxLength: 256,
        },
        validators: {
          validation: [SpecialValidators.noHtmlTags, SpecialValidators.emailList],
        },
        validation: {
          messages: {
            required: 'account.wishlists.wishlist_sharing_form.friend_mails.error.required',
            emailList: 'account.wishlists.wishlist_sharing_form.friend_mails.error.emailList',
            noHtmlTags: 'account.name.error.forbidden.html.chars',
          },
        },
      },
      {
        key: 'personalMessage',
        type: 'ish-textarea-field',
        props: {
          required: false,
          label: 'account.wishlists.wishlist_sharing_form.personal_message.label',
          maxLength: 30000,
        },
      },
    ];
  }

  /** Emits the wishlist sharing data, when the form was valid. */
  submitWishlistForm() {
    if (this.wishListForm.valid) {
      this.submitWishlistSharing.emit({
        recipients: this.wishListForm.get('friendEmails').value,
        message: this.wishListForm.get('personalMessage').value,
      });

      const modalDialog = this.modalDialog();
      if (modalDialog) {
        modalDialog.hide();
      }
    }
  }

  /** Opens the modal. */
  show() {
    this.wishListForm.reset();
    this.modalDialog().show();
  }
}
