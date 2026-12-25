/** A match as the search holds it, before the ones to report are chosen. */
export interface Candidate {
  /** The position of the term in the list. */
  term: number;
  /** Offsets in the text as given. */
  from: number;
  to: number;
  edits: number;
  /** 1 for a match that is chosen only where no match ranked 0 is. */
  late?: number;
}
