import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslatePipe } from '@ngx-translate/core';
import { MockPipe } from 'ng-mocks';
import { anything, capture, spy, verify } from 'ts-mockito';

import { ProductComparePagingComponent } from './product-compare-paging.component';

describe('Product Compare Paging Component', () => {
  let component: ProductComparePagingComponent;
  let fixture: ComponentFixture<ProductComparePagingComponent>;
  let element: HTMLElement;
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MockPipe(TranslatePipe)],
      declarations: [ProductComparePagingComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ProductComparePagingComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement;
    fixture.componentRef.setInput('totalItems', 5);
    fixture.componentRef.setInput('itemsPerPage', 2);
    fixture.componentRef.setInput('currentPage', 2);
  });

  it('should be created', () => {
    expect(component).toBeTruthy();
    expect(element).toBeTruthy();
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should trigger changePage event when click next and previous button', () => {
    const emitter = spy(component.changePage);

    component.changeToPage(1);

    verify(emitter.emit(anything())).once();
    const [arg] = capture(emitter.emit).last();
    expect(arg).toMatchInlineSnapshot(`1`);
  });

  it('should not show next button when current page equal to totalpages', () => {
    fixture.componentRef.setInput('currentPage', 3);
    fixture.detectChanges();
    expect(element.querySelector('.control-next')).toBeFalsy();
  });

  it('should not show previous button when current page equal to first page', () => {
    fixture.componentRef.setInput('currentPage', 1);
    fixture.detectChanges();
    expect(element.querySelector('.control-previous')).toBeFalsy();
  });
});
