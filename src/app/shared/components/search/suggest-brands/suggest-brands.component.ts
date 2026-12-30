import { AsyncPipe, SlicePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ReplaySubject } from 'rxjs';

import { Brand } from 'ish-core/models/brand/brand.model';
import { HighlightPipe } from 'ish-core/pipes/highlight.pipe';

@Component({
  selector: 'ish-suggest-brands',
  imports: [AsyncPipe, HighlightPipe, RouterLink, SlicePipe, TranslatePipe],
  templateUrl: './suggest-brands.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SuggestBrandsComponent {
  readonly brands = input<Brand[]>(undefined);
  readonly maxAutoSuggests = input<number>(undefined);
  readonly inputTerms$ = input(new ReplaySubject<string>(1));
  readonly routeChange = output<string>();

  handleInputFocus(brandName: string): void {
    this.routeChange.emit(brandName);
  }
}
