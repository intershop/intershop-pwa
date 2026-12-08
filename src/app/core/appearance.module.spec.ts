import { ApplicationRef } from '@angular/core';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ToastrService } from 'ngx-toastr';

import { AppearanceModule } from './appearance.module';

describe('Appearance Module', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppearanceModule],
    }).compileComponents();
  });

  it('should show and dismiss a toast without the legacy animation engine', fakeAsync(() => {
    const toastr = TestBed.inject(ToastrService);
    const app = TestBed.inject(ApplicationRef);

    toastr.success('Test message');
    tick();
    app.tick();
    expect(document.querySelector('.toast-message')?.textContent).toContain('Test message');

    tick(3000);
    tick(300);
    app.tick();
    expect(document.querySelector('.toast-message')).toBeNull();
  }));
});
