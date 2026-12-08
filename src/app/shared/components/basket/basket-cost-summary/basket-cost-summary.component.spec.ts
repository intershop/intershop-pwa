import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { NgbPopover } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe, TranslateService, provideTranslateService } from '@ngx-translate/core';
import { MockComponent, MockDirective, MockPipe } from 'ng-mocks';
import { of } from 'rxjs';
import { instance, mock, when } from 'ts-mockito';

import { AccountFacade } from 'ish-core/facades/account.facade';
import { PricePipe } from 'ish-core/models/price/price.pipe';
import { ServerSettingPipe } from 'ish-core/pipes/server-setting.pipe';
import { BasketMockData } from 'ish-core/utils/dev/basket-mock-data';
import { PaymentPaypalComponent } from 'ish-shared/components/payment/payment-paypal/payment-paypal.component';

import { BasketCostSummaryComponent } from './basket-cost-summary.component';

describe('Basket Cost Summary Component', () => {
  let component: BasketCostSummaryComponent;
  let fixture: ComponentFixture<BasketCostSummaryComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    const accountFacade = mock(AccountFacade);
    when(accountFacade.userPriceDisplayType$).thenReturn(of('gross'));

    await TestBed.configureTestingModule({
      declarations: [
        BasketCostSummaryComponent,
        MockComponent(PaymentPaypalComponent),
        MockDirective(NgbPopover),
        MockPipe(ServerSettingPipe, () => true),
        PricePipe,
      ],
      imports: [TranslatePipe],
      providers: [{ provide: AccountFacade, useFactory: () => instance(accountFacade) }, provideTranslateService()],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(BasketCostSummaryComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement;
    component.totals = BasketMockData.getTotals();

    const translate = TestBed.inject(TranslateService);
    translate.use('en');
  });

  it('should be created', () => {
    expect(component).toBeTruthy();
    expect(element).toBeTruthy();
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should display mocked prices when rendered', fakeAsync(() => {
    fixture.detectChanges();
    tick(500);

    expect(element.textContent.replace(/^\s*[\r\n]*/gm, '')).toMatchInlineSnapshot(
      `"checkout.cart.subtotal.heading$141,796.98-$11.90checkout.order.shipping.labelproduct.price.na.text Battery Deposit Surcharge  shopping_cart.detail.text$595.00checkout.cart.payment_cost.label$3.57checkout.tax.TaxesLabel.TotalOrderVat$22,747.55checkout.order.total_cost.label$142,470.71"`
    );
  }));

  it('should not display estimated prices if estimated flag is not set', fakeAsync(() => {
    fixture.detectChanges();
    tick(500);

    expect(element.querySelector('.total-price').textContent.trim()).toEqual('checkout.order.total_cost.label');
  }));
  it('should display estimated prices if estimated flag is set', fakeAsync(() => {
    component.totals.isEstimated = true;
    fixture.detectChanges();
    tick(500);

    expect(element.querySelector('.total-price').textContent.trim()).toEqual('checkout.cart.estimated_total.label');
  }));

  it('should not display paymentCostsTotal when value is zero', fakeAsync(() => {
    component.totals = {
      ...BasketMockData.getTotals(),
      paymentCostsTotal: { type: 'PriceItem', currency: 'USD', gross: 0.0, net: 0.0 },
    };
    fixture.detectChanges();
    tick(500);

    expect(element.textContent).not.toContain('checkout.cart.payment_cost.label');
  }));

  it('should not display the surcharge details popover button if no surcharge description is provided', fakeAsync(() => {
    const totals = BasketMockData.getTotals();
    component.totals = {
      ...totals,
      itemSurchargeTotalsByType: totals.itemSurchargeTotalsByType.map(surcharge => ({
        ...surcharge,
        description: undefined as string,
      })),
    };
    fixture.detectChanges();
    tick(500);

    expect(element.textContent).toContain('Battery Deposit Surcharge');
    expect(element.querySelectorAll('.details-tooltip')).toHaveLength(0);
  }));
});
