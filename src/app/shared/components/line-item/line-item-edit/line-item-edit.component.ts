import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { outputToObservable } from '@angular/core/rxjs-interop';
import { Observable, takeUntil } from 'rxjs';

import { ProductContextFacade } from 'ish-core/facades/product-context.facade';
import { LineItemUpdate } from 'ish-core/models/line-item-update/line-item-update.model';
import { ProductView } from 'ish-core/models/product-view/product-view.model';
import { ModalDialogComponent } from 'ish-shared/components/common/modal-dialog/modal-dialog.component';

/**
 * The Line Item Edit Component displays an edit-link and edit-dialog.
 */
@Component({
  selector: 'ish-line-item-edit',
  standalone: false,
  templateUrl: './line-item-edit.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LineItemEditComponent implements OnInit {
  @ViewChild('modalDialog') modalDialogRef: ModalDialogComponent<unknown>;

  @Input({ required: true }) itemId: string;
  @Output() readonly updateItem = new EventEmitter<LineItemUpdate>();

  product$: Observable<ProductView>;

  constructor(private context: ProductContextFacade) {}

  ngOnInit() {
    this.product$ = this.context.select('product');
  }

  show() {
    this.modalDialogRef.show();

    // the line item component outlives the dialog, so the subscription ends when the dialog is closed
    this.context.hold(
      this.context.select('inventory').pipe(takeUntil(outputToObservable(this.modalDialogRef.closed))),
      inventory => {
        this.modalDialogRef.options().confirmDisabled = !inventory?.inStock;
      }
    );
  }

  confirm() {
    this.updateItem.emit({
      itemId: this.itemId,
      sku: this.context.get('sku'),
      quantity: this.context.get('quantity'),
    });
  }
}
