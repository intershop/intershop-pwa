import { ChangeDetectionStrategy, Component, OnChanges, input } from '@angular/core';
import { Observable } from 'rxjs';

import { QuotingFacade } from '../../facades/quoting.facade';
import { QuoteStatus } from '../../models/quoting/quoting.model';

/**
 * The Quote State Component displays the current state of a quote.
 *
 * @example
 * <ish-quote-state [quoteId]="quote.id" />
 */
@Component({
  selector: 'ish-quote-state',
  standalone: false,
  templateUrl: './quote-state.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuoteStateComponent implements OnChanges {
  readonly quoteId = input.required<string>();

  state$: Observable<QuoteStatus>;

  constructor(private quotingFacade: QuotingFacade) {}

  ngOnChanges() {
    this.state$ = this.quotingFacade.state$(this.quoteId());
  }
}
