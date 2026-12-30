import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterModule, provideRouter } from '@angular/router';
import { TranslatePipe, provideTranslateService } from '@ngx-translate/core';

import { InfoBoxComponent } from './info-box.component';

describe('Info Box Component', () => {
  let component: InfoBoxComponent;
  let fixture: ComponentFixture<InfoBoxComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterModule, TranslatePipe],
      providers: [provideRouter([]), provideTranslateService()],
      declarations: [InfoBoxComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(InfoBoxComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement;
  });

  it('should be created', () => {
    expect(component).toBeTruthy();
    expect(element).toBeTruthy();
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should not display an edit link if no editRouterLink is given', () => {
    fixture.componentRef.setInput('editRouterLink', undefined);
    fixture.detectChanges();
    expect(element.querySelector('[title]')).toBeFalsy();
  });

  it('should display an edit link if editRouterLink is given', () => {
    fixture.componentRef.setInput('editRouterLink', '/checkout/address');
    fixture.detectChanges();
    expect(element.querySelector('[title]')).toBeTruthy();
  });

  it('should display a title for the given heading', () => {
    fixture.componentRef.setInput('heading', 'Title');
    fixture.detectChanges();
    expect(element.textContent).toEqual('Title');
  });
});
