import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslatePipe, provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { capture, instance, mock, when } from 'ts-mockito';

import { ProductContextFacade } from 'ish-core/facades/product-context.facade';
import { findAllDataTestingIDs } from 'ish-core/utils/dev/html-query-utils';

import { ProductQuantityComponent } from './product-quantity.component';

describe('Product Quantity Component', () => {
  let component: ProductQuantityComponent;
  let fixture: ComponentFixture<ProductQuantityComponent>;
  let element: HTMLElement;
  let context: ProductContextFacade;

  beforeEach(async () => {
    context = mock(ProductContextFacade);
    when(context.select('displayProperties', 'quantity')).thenReturn(of(true));
    when(context.select('quantity')).thenReturn(of(2));
    when(context.select('minQuantity')).thenReturn(of(2));
    when(context.select('maxQuantity')).thenReturn(of(6));
    when(context.select('stepQuantity')).thenReturn(of(2));
    when(context.select('allowZeroQuantity')).thenReturn(of(false));
    const hasQuantityError$ = of(false);
    when(context.select('hasQuantityError')).thenReturn(hasQuantityError$);

    await TestBed.configureTestingModule({
      imports: [TranslatePipe],
      declarations: [ProductQuantityComponent],
      providers: [{ provide: ProductContextFacade, useFactory: () => instance(context) }, provideTranslateService()],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ProductQuantityComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement;
    fixture.componentRef.setInput('elementId', 'ASDF');
  });

  it('should be created', () => {
    expect(component).toBeTruthy();
    expect(element).toBeTruthy();
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should not render when display is false', () => {
    when(context.select('displayProperties', 'quantity')).thenReturn(of(false));
    fixture.detectChanges();
    expect(element).toMatchInlineSnapshot(`N/A`);
  });

  it('should display counter input when type is not selected', () => {
    fixture.detectChanges();
    expect(findAllDataTestingIDs(fixture)).toMatchInlineSnapshot(`
      [
        "decrease-quantity-ASDF",
        "increase-quantity-ASDF",
        "quantity",
      ]
    `);

    expect(element.querySelector('input')).toMatchInlineSnapshot(`
      <input
        data-testing-id="quantity"
        pattern="[0-9]*"
        type="number"
        class="form-control text-center"
        id="ASDF"
        max="6"
        min="2"
        step="2"
        aria-label="product.quantity.aria_label"
      />
    `);
  });

  it('should display number input when type is input', () => {
    fixture.componentRef.setInput('type', 'input');

    fixture.detectChanges();
    expect(findAllDataTestingIDs(fixture)).toMatchInlineSnapshot(`
      [
        "quantity",
      ]
    `);
    expect(element.querySelector('input[data-testing-id="quantity"]').getAttribute('type')).toContain('number');
  });

  it('should display select when type is select', () => {
    fixture.componentRef.setInput('type', 'select');

    fixture.detectChanges();
    expect(findAllDataTestingIDs(fixture)).toMatchInlineSnapshot(`
      [
        "quantity",
      ]
    `);
    expect(element.querySelector('select')).toMatchInlineSnapshot(`
      <select
        data-testing-id="quantity"
        class="form-control"
        id="ASDF"
        aria-label="product.quantity.aria_label"
      >
        <option value="2">2</option>
        <option value="4">4</option>
        <option value="6">6</option>
      </select>
    `);
  });

  describe('with allowed zero quantity', () => {
    const capturedQuantity = () => {
      const [key, fn] = capture(context.set).last() as unknown as [string, () => number];
      return key === 'quantity' ? fn() : undefined;
    };

    beforeEach(() => {
      when(context.select('allowZeroQuantity')).thenReturn(of(true));
      when(context.select('quantity')).thenReturn(of(3));
      when(context.select('minQuantity')).thenReturn(of(3));
      when(context.select('stepQuantity')).thenReturn(of(1));
      when(context.get('minQuantity')).thenReturn(3);
      when(context.get('maxQuantity')).thenReturn(6);
      when(context.get('stepQuantity')).thenReturn(1);
    });

    it('should accept 0 as lowest input value', () => {
      fixture.detectChanges();
      expect(element.querySelector('input').getAttribute('min')).toEqual('0');
    });

    it('should offer 0 as additional select option', () => {
      fixture.componentRef.setInput('type', 'select');
      fixture.detectChanges();
      expect(Array.from(element.querySelectorAll('option')).map(option => option.value)).toEqual([
        '0',
        '3',
        '4',
        '5',
        '6',
      ]);
    });

    it('should not allow decreasing below the min order quantity', () => {
      fixture.detectChanges();
      expect(
        element.querySelector<HTMLButtonElement>('[data-testing-id="decrease-quantity-ASDF"]').disabled
      ).toBeTrue();
    });

    it('should increase from 0 to the min order quantity', () => {
      when(context.get('quantity')).thenReturn(0);
      component.increase();
      expect(capturedQuantity()).toEqual(3);
    });
  });
});
