import { CdkTableModule } from '@angular/cdk/table';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterModule, provideRouter } from '@angular/router';
import { TranslatePipe, TranslateService, provideTranslateService } from '@ngx-translate/core';
import { MockComponent, MockPipe } from 'ng-mocks';
import { anything, instance, mock, verify, when } from 'ts-mockito';

import { PricePipe } from 'ish-core/models/price/price.pipe';

import { RequisitionManagementFacade } from '../../facades/requisition-management.facade';
import { Requisition } from '../../models/requisition/requisition.model';
import { RequisitionRejectDialogComponent } from '../requisition-reject-dialog/requisition-reject-dialog.component';

import { RequisitionsListComponent } from './requisitions-list.component';

describe('Requisitions List Component', () => {
  let component: RequisitionsListComponent;
  let fixture: ComponentFixture<RequisitionsListComponent>;
  let element: HTMLElement;
  let translate: TranslateService;
  let facade: RequisitionManagementFacade;

  const requisitions = [
    {
      id: '0123',
      requisitionNo: '0001',
      orderNo: '10001',
      approval: {
        approvalDate: 76543627,
      },
      email: 'pmiller@test.intershop.de',
      user: { firstName: 'Patricia', lastName: 'Miller' },
      totals: {},
    },
    {
      id: '0124',
      requisitionNo: '0002',
      orderNo: '10002',
      approval: {
        approvalDate: 76543628,
      },
      email: 'pmiller@test.intershop.de',
      user: { firstName: 'Patricia', lastName: 'Miller' },
      totals: {},
    },
  ] as Requisition[];

  beforeEach(async () => {
    facade = mock(RequisitionManagementFacade);
    await TestBed.configureTestingModule({
      imports: [CdkTableModule, RouterModule, TranslatePipe],
      declarations: [MockComponent(RequisitionRejectDialogComponent), MockPipe(PricePipe), RequisitionsListComponent],
      providers: [
        { provide: RequisitionManagementFacade, useFactory: () => instance(facade) },
        provideRouter([]),
        provideTranslateService(),
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(RequisitionsListComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement;
    translate = TestBed.inject(TranslateService);
    translate.setFallbackLang('en');
    translate.use('en');
    translate.setTranslation('en', {
      'account.approvallist.items': '{{0}} items',
    });

    when(facade.updateRequisitionStatusFromList$(anything(), anything())).thenReturn(undefined);
    when(facade.updateRequisitionStatusFromList$(anything(), anything(), anything())).thenReturn(undefined);
  });

  it('should be created', () => {
    expect(component).toBeTruthy();
    expect(element).toBeTruthy();
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should display empty list text if there are no requisitions', () => {
    fixture.componentRef.setInput('requisitions', []);
    fixture.detectChanges();
    expect(element.querySelector('[data-testing-id=emptyList]')).toBeTruthy();
  });

  it('should display a list of requisitions if there are requisitions', () => {
    fixture.componentRef.setInput('requisitions', requisitions);
    fixture.componentRef.setInput('columnsToDisplay', ['requisitionNo', 'orderTotal']);
    fixture.detectChanges();

    expect(element.querySelector('[data-testing-id=requisition-list]')).toBeTruthy();
    expect(element.querySelectorAll('[data-testing-id=requisition-list] td')).toHaveLength(4);
  });

  it('should display list counter if there are requisitions', () => {
    fixture.componentRef.setInput('requisitions', requisitions);
    fixture.componentRef.setInput('columnsToDisplay', ['requisitionNo', 'orderTotal']);
    fixture.detectChanges();

    expect(element.querySelector('[data-testing-id=list-counter]')).toBeTruthy();
  });

  it('should display no table columns if nothing is configured', () => {
    fixture.componentRef.setInput('requisitions', requisitions);
    fixture.componentRef.setInput('columnsToDisplay', []);
    fixture.detectChanges();

    expect(element.querySelector('[data-testing-id=th-requisition-no]')).toBeFalsy();
    expect(element.querySelector('[data-testing-id=th-order-no]')).toBeFalsy();
    expect(element.querySelector('[data-testing-id=th-creation-date]')).toBeFalsy();
    expect(element.querySelector('[data-testing-id=th-approver]')).toBeFalsy();
    expect(element.querySelector('[data-testing-id=th-buyer]')).toBeFalsy();
    expect(element.querySelector('[data-testing-id=th-approval-date]')).toBeFalsy();
    expect(element.querySelector('[data-testing-id=th-rejection-date]')).toBeFalsy();
    expect(element.querySelector('[data-testing-id=th-line-items]')).toBeFalsy();
    expect(element.querySelector('[data-testing-id=th-order-total]')).toBeFalsy();
  });

  it('should display table columns if they are configured', () => {
    fixture.componentRef.setInput('requisitions', requisitions);
    fixture.componentRef.setInput('columnsToDisplay', [
      'requisitionNo',
      'orderNo',
      'creationDate',
      'approver',
      'buyer',
      'approvalDate',
      'rejectionDate',
      'lineItems',
      'orderTotal',
      'actions',
    ]);
    fixture.detectChanges();

    expect(element.querySelector('[data-testing-id=th-requisition-no]')).toBeTruthy();
    expect(element.querySelector('[data-testing-id=th-order-no]')).toBeTruthy();
    expect(element.querySelector('[data-testing-id=th-creation-date]')).toBeTruthy();
    expect(element.querySelector('[data-testing-id=th-approver]')).toBeTruthy();
    expect(element.querySelector('[data-testing-id=th-buyer]')).toBeTruthy();
    expect(element.querySelector('[data-testing-id=th-approval-date]')).toBeTruthy();
    expect(element.querySelector('[data-testing-id=th-rejection-date]')).toBeTruthy();
    expect(element.querySelector('[data-testing-id=th-line-items]')).toBeTruthy();
    expect(element.querySelector('[data-testing-id=th-order-total]')).toBeTruthy();
    expect(element.querySelector('[data-testing-id=th-actions]')).toBeTruthy();
  });

  it('should approve a requisition using the facade', () => {
    fixture.componentRef.setInput('requisitions', requisitions);
    fixture.detectChanges();
    component.approveRequisition('0001');

    verify(facade.updateRequisitionStatusFromList$('0001', 'APPROVED')).once();
  });

  it('should reject a requisition using the facade with comment', () => {
    const rejectDialogMock = mock(RequisitionRejectDialogComponent);
    fixture.componentRef.setInput('requisitions', requisitions);
    component.rejectDialog = instance(rejectDialogMock);
    fixture.detectChanges();
    component.openRejectDialog('0001');
    component.rejectRequisition('Not needed');

    verify(facade.updateRequisitionStatusFromList$('0001', 'REJECTED', 'Not needed')).once();
  });

  it('should open the reject dialog for a requisition', () => {
    const dialogMock = mock(RequisitionRejectDialogComponent);
    component.rejectDialog = instance(dialogMock);
    fixture.componentRef.setInput('requisitions', requisitions);
    component.openRejectDialog('0001');

    verify(dialogMock.show()).once();
  });
});
