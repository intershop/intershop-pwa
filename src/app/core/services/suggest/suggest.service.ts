import { HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';

import { SuggestionData } from 'ish-core/models/suggestions/suggestions.interface';
import { SuggestionsMapper } from 'ish-core/models/suggestions/suggestions.mapper';
import { Suggestions } from 'ish-core/models/suggestions/suggestions.model';
import { SuggestionsServiceInterface } from 'ish-core/service-provider/suggestions.service-provider';
import { ApiService, unpackEnvelope } from 'ish-core/services/api/api.service';

/**
 * The Suggest Service handles the interaction with the 'suggest' REST API.
 */
@Injectable({ providedIn: 'root' })
export class SuggestService implements SuggestionsServiceInterface {
  // Maximum number of suggestions to request from the Sparque API.
  private readonly maxNumberOfRequestedSuggestions = '8';

  constructor(private apiService: ApiService) {}

  /**
   * Returns a list of suggested search terms matching the given search term.
   *
   * @param searchTerm  The search term to get suggestions for.
   * @returns           Suggestions containing search terms, brands, category references, and product SKUs.
   */
  searchSuggestions(searchTerm: string): Observable<{ suggestions: Suggestions }> {
    const params = new HttpParams().set('SearchTerm', searchTerm).set('amount', this.maxNumberOfRequestedSuggestions);
    return this.apiService.get('suggest', { params }).pipe(
      unpackEnvelope<SuggestionData>(),
      map(suggestTerms => SuggestionsMapper.fromData(suggestTerms)),
      map(suggestions => ({ suggestions }))
    );
  }
}
