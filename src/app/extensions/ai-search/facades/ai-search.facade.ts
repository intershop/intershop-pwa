import { Injectable } from '@angular/core';
import { Store, select } from '@ngrx/store';
import { Observable } from 'rxjs';
import { distinctUntilChanged, map } from 'rxjs/operators';

import { AiSearchAnswer } from '../models/ai-search-answer/ai-search-answer.model';
import { AiSearchConfig } from '../models/ai-search-config/ai-search-config.model';
import { aiSearchAnswerActions, getAiSearchAnswerState } from '../store/ai-search-answer';
import { AiSearchAnswerState } from '../store/ai-search-answer/ai-search-answer.reducer';
import { getAiSearchConfig } from '../store/ai-search-config';

@Injectable({ providedIn: 'root' })
export class AiSearchFacade {
  constructor(private store: Store) {}

  configuration$: Observable<AiSearchConfig> = this.store.pipe(select(getAiSearchConfig));

  /**
   * The state of the AI answer to a search query: loading while it is generated, with the AI answer once it arrived,
   * or with the failure when AI Search reported an error or the AI answer did not arrive in time.
   * Emits `undefined` when the search query has no AI answer.
   *
   * @param searchQuery The search query of the search results page.
   */
  answer$(searchQuery: string): Observable<Pick<AiSearchAnswerState, 'answer' | 'failure' | 'loading'>> {
    return this.store.pipe(
      select(getAiSearchAnswerState),
      map(state =>
        state?.searchQuery === searchQuery && (state.loading || state.answer || state.failure)
          ? { loading: state.loading, answer: state.answer, failure: state.failure }
          : undefined
      ),
      distinctUntilChanged((a, b) => a?.loading === b?.loading && a?.answer === b?.answer && a?.failure === b?.failure)
    );
  }

  /**
   * Keeps the AI answer shown to the buyer for the browser tab.
   */
  keepAnswer(answer: AiSearchAnswer) {
    this.store.dispatch(aiSearchAnswerActions.keepAnswer({ answer }));
  }
}
