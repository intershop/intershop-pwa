/**
 * The AI answer of AI Search to a search query, as Markdown text.
 */
export interface AiSearchAnswer {
  searchQuery: string;
  text: string;
}

/**
 * Why no AI answer is shown: AI Search reported an error, or the AI answer did not arrive within the answer timeout.
 */
export type AiSearchAnswerFailure = 'error' | 'timeout';
