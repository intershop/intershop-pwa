import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { TranslatePipe } from '@ngx-translate/core';
import { MockComponent, MockPipe } from 'ng-mocks';
import { NEVER, Observable, lastValueFrom, of } from 'rxjs';
import { capture, deepEqual, instance, mock, spy, verify, when } from 'ts-mockito';

import { ProductContextFacade } from 'ish-core/facades/product-context.facade';
import { ProductView } from 'ish-core/models/product-view/product-view.model';
import { ModalDialogComponent } from 'ish-shared/components/common/modal-dialog/modal-dialog.component';
import { LineItemEditDialogComponent } from 'ish-shared/components/line-item/line-item-edit-dialog/line-item-edit-dialog.component';

import { LineItemEditComponent } from './line-item-edit.component';

describe('Line Item Edit Component', () => {
  let component: LineItemEditComponent;
  let fixture: ComponentFixture<LineItemEditComponent>;
  let element: HTMLElement;
  let context: ProductContextFacade;

  beforeEach(async () => {
    context = mock(ProductContextFacade);
    when(context.select('product')).thenReturn(of({ type: 'VariationProduct', name: 'Product' } as ProductView));
    when(context.select('inventory')).thenReturn(NEVER);
    when(context.get('sku')).thenReturn('SKU');
    when(context.get('quantity')).thenReturn(2);

    await TestBed.configureTestingModule({
      declarations: [
        LineItemEditComponent,
        MockComponent(LineItemEditDialogComponent),
        MockComponent(ModalDialogComponent),
      ],
      imports: [MockPipe(TranslatePipe)],
      providers: [{ provide: ProductContextFacade, useFactory: () => instance(context) }],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(LineItemEditComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement;
    fixture.componentRef.setInput('itemId', 'ID');
  });

  it('should be created', () => {
    expect(component).toBeTruthy();
    expect(element).toBeTruthy();
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  describe('edit dialog', () => {
    let modalDialog: ModalDialogComponent<unknown>;

    beforeEach(() => {
      fixture.detectChanges();
      modalDialog = fixture.debugElement.query(By.directive(ModalDialogComponent)).componentInstance;
    });

    it('should update the line item once per save when the dialog is opened again', () => {
      const emitter = spy(component.updateItem);

      component.show();
      modalDialog.confirmed.emit(undefined);
      modalDialog.closed.emit(undefined);
      component.show();
      modalDialog.confirmed.emit(undefined);

      verify(emitter.emit(deepEqual({ itemId: 'ID', sku: 'SKU', quantity: 2 }))).twice();
    });

    it('should end the inventory subscription when the dialog is closed', async () => {
      component.show();
      const [inventory$] = capture(context.hold).last();
      const completed = lastValueFrom(inventory$ as Observable<unknown>, { defaultValue: 'completed' });

      modalDialog.closed.emit(undefined);

      await expect(completed).resolves.toBe('completed');
    });
  });
});
