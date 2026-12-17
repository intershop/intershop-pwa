import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { NgbCollapse } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe, provideTranslateService } from '@ngx-translate/core';
import { MockComponent, MockDirective } from 'ng-mocks';
import { EMPTY } from 'rxjs';
import { anything, instance, mock, verify, when } from 'ts-mockito';

import { CheckoutFacade } from 'ish-core/facades/checkout.facade';
import { ErrorMessageComponent } from 'ish-shared/components/common/error-message/error-message.component';

import { BasketPromotionCodeComponent } from './basket-promotion-code.component';

describe('Basket Promotion Code Component', () => {
  let component: BasketPromotionCodeComponent;
  let fixture: ComponentFixture<BasketPromotionCodeComponent>;
  let element: HTMLElement;
  let checkoutFacade: CheckoutFacade;

  beforeEach(async () => {
    checkoutFacade = mock(CheckoutFacade);
    when(checkoutFacade.basket$).thenReturn(EMPTY);

    await TestBed.configureTestingModule({
      imports: [MockDirective(NgbCollapse), ReactiveFormsModule, TranslatePipe],
      declarations: [BasketPromotionCodeComponent, MockComponent(ErrorMessageComponent)],
      providers: [{ provide: CheckoutFacade, useFactory: () => instance(checkoutFacade) }, provideTranslateService()],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(BasketPromotionCodeComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement;
    fixture.detectChanges();
  });

  it('should be created', () => {
    expect(component).toBeTruthy();
    expect(element).toBeTruthy();
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should display the link, input field and the apply button on component', () => {
    expect(element.querySelector('button[data-testing-id=promo-collapse-link]')).toBeTruthy();
    expect(element.querySelector('input')).toBeTruthy();
    expect(element.querySelector('button')).toBeTruthy();
  });

  describe('on enter key', () => {
    const pressEnter = () => element.querySelector('input').dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter' }));

    it('should not submit an empty promotion code', () => {
      pressEnter();

      verify(checkoutFacade.addPromotionCodeToBasket(anything())).never();
    });

    it('should submit an entered promotion code', () => {
      component.codeInput.setValue('PROMO');

      pressEnter();

      verify(checkoutFacade.addPromotionCodeToBasket('PROMO')).once();
    });
  });
});
