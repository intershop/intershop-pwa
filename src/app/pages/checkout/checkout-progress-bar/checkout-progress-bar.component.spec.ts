import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterModule, provideRouter } from '@angular/router';
import { TranslatePipe, provideTranslateService } from '@ngx-translate/core';

import { CheckoutProgressBarComponent } from './checkout-progress-bar.component';

describe('Checkout Progress Bar Component', () => {
  let component: CheckoutProgressBarComponent;
  let fixture: ComponentFixture<CheckoutProgressBarComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterModule, TranslatePipe],
      providers: [provideRouter([]), provideTranslateService()],
      declarations: [CheckoutProgressBarComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(CheckoutProgressBarComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement;
  });

  it('should be created', () => {
    expect(component).toBeTruthy();
    expect(element).toBeTruthy();
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should display 3 links (to address page, shipping page and payment page) if step = 4 (review)', () => {
    fixture.componentRef.setInput('step', 4);
    fixture.detectChanges();
    expect(element.querySelectorAll('li a')).toHaveLength(3);
  });

  it('should not display any links if basket step = 5 (receipt)', () => {
    fixture.componentRef.setInput('step', 5);
    fixture.detectChanges();
    expect(element.querySelectorAll('li a')).toHaveLength(0);
  });
});
