import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NgbPopover } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe, provideTranslateService } from '@ngx-translate/core';
import { MockDirective } from 'ng-mocks';

import { BasketMockData } from 'ish-core/utils/dev/basket-mock-data';

import { BasketSurchargeDetailsComponent } from './basket-surcharge-details.component';

describe('Basket Surcharge Details Component', () => {
  let component: BasketSurchargeDetailsComponent;
  let fixture: ComponentFixture<BasketSurchargeDetailsComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [BasketSurchargeDetailsComponent],
      imports: [MockDirective(NgbPopover), TranslatePipe],
      providers: [provideTranslateService()],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(BasketSurchargeDetailsComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement;
    fixture.componentRef.setInput('surcharge', BasketMockData.getTotals().itemSurchargeTotalsByType[0]);
  });

  it('should be created', () => {
    expect(component).toBeTruthy();
    expect(element).toBeTruthy();
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should display an info icon button if the surcharge has a description', () => {
    fixture.detectChanges();

    const button = element.querySelector('button.details-tooltip');
    expect(button.getAttribute('aria-label')).toEqual('shopping_cart.detail.text');
    expect(button.querySelector('i.bi-info-circle-fill')).toBeTruthy();
  });

  it('should display nothing if the surcharge has no description', () => {
    fixture.componentRef.setInput('surcharge', { ...component.surcharge(), description: undefined });
    fixture.detectChanges();

    expect(element.innerHTML).not.toContain('button');
  });
});
