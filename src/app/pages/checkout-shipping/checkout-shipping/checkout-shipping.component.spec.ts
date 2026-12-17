import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FORMLY_CONFIG, FieldWrapper } from '@ngx-formly/core';
import { BehaviorSubject, of } from 'rxjs';
import { anything, capture, instance, mock, verify, when } from 'ts-mockito';

import { CheckoutFacade } from 'ish-core/facades/checkout.facade';
import { BasketMockData } from 'ish-core/utils/dev/basket-mock-data';
import { FormlyTestingModule } from 'ish-shared/formly/dev/testing/formly-testing.module';

import { CheckoutShippingComponent } from './checkout-shipping.component';

@Component({
  // custom selector to prevent component ID collision
  selector: 'ish-dummy-shipping-wrapper',
  standalone: false,
  template: '<ng-template #fieldComponent />',
})
class DummyWrapperComponent extends FieldWrapper {}

describe('Checkout Shipping Component', () => {
  let component: CheckoutShippingComponent;
  let fixture: ComponentFixture<CheckoutShippingComponent>;
  let element: HTMLElement;
  let checkoutFacade: CheckoutFacade;

  beforeEach(async () => {
    checkoutFacade = mock(CheckoutFacade);
    await TestBed.configureTestingModule({
      declarations: [CheckoutShippingComponent],
      imports: [FormlyTestingModule],
      providers: [
        {
          provide: FORMLY_CONFIG,
          multi: true,
          useValue: {
            wrappers: [{ name: 'shipping-radio-wrapper', component: DummyWrapperComponent }],
          },
        },
        { provide: CheckoutFacade, useFactory: () => instance(checkoutFacade) },
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(CheckoutShippingComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement;

    when(checkoutFacade.basket$).thenReturn(of(BasketMockData.getBasket()));
    when(checkoutFacade.eligibleShippingMethodsNoFetch$).thenReturn(of([BasketMockData.getShippingMethod()]));
    when(checkoutFacade.getValidShippingMethod$()).thenReturn(of(BasketMockData.getBasket().commonShippingMethod.id));
  });

  it('should be created', () => {
    expect(component).toBeTruthy();
    expect(element).toBeTruthy();
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should render available shipping methods on page', () => {
    fixture.detectChanges();
    expect(element.querySelectorAll('formly-group formly-field')).toHaveLength(1);
  });

  it('should not fail when the shipping methods are removed on logout', () => {
    const shippingMethods$ = new BehaviorSubject([BasketMockData.getShippingMethod()]);
    when(checkoutFacade.eligibleShippingMethodsNoFetch$).thenReturn(shippingMethods$);
    fixture.detectChanges();

    shippingMethods$.next(undefined);

    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should throw updateShippingMethod event when the user changes payment selection', () => {
    fixture.detectChanges();

    component.shippingForm.get('shippingMethod').setValue('testShipping');

    verify(checkoutFacade.updateBasketShippingMethod(anything())).twice();
    const [arg] = capture(checkoutFacade.updateBasketShippingMethod).last();
    expect(arg).toMatchInlineSnapshot(`"testShipping"`);
  });

  it('should update basket if current shippingMethod is invalid', () => {
    when(checkoutFacade.getValidShippingMethod$()).thenReturn(of('other'));
    fixture.detectChanges();
    verify(checkoutFacade.updateBasketShippingMethod(anything())).twice();
    const [arg] = capture(checkoutFacade.updateBasketShippingMethod).last();
    expect(arg).toMatchInlineSnapshot(`"other"`);
  });
});
