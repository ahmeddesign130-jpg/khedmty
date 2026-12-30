import { editDistance, queryTokens, tokensOf } from "./normalize";
import { expandTerm } from "./lexicon";

/** The parts of a listing a shopper's words are looked for in. */
export type Searchable = {
  name: string;
  description?: string | null;
  extra?: string | null;
};

function scoreTerm(term: string, listingTokens: string[]): number {
  let best = 0;
  for (const token of listingTokens) {
    if (token === term) return 4;
    if (term.length >= 3 && token.startsWith(term)) best = Math.max(best, 3);
    else if (term.length >= 3 && token.includes(term)) best = Math.max(best, 2);
    else if (term.length >= 4 && editDistance(term, token, 1) <= 1) best = Math.max(best, 2);
  }
  return best;
}

/**
 * The items a query is about, best first.
 *
 * Every word of the query has to land somewhere in the item, so عجل ازرق does not
 * return every bicycle and every blue thing. The word may land in either
 * language, because each query word is expanded to the other language's word for
 * the same product before matching.
 */
export function rankByQuery<T extends Searchable>(items: T[], query: string): T[] {
  const queryWords = queryTokens(query);
  if (!queryWords.length) return items;
  const groups = queryWords.map(expandTerm);

  const scored = items.map((item) => {
    const listingTokens = Array.from(new Set(tokensOf([item.name, item.description ?? "", item.extra ?? ""].join(" "))));
    const nameTokens = Array.from(new Set(tokensOf(item.name)));
    let total = 0;
    for (const group of groups) {
      const best = group.reduce((max, term) => Math.max(max, scoreTerm(term, listingTokens)), 0);
      if (!best) return { item, score: 0 };
      total += best;
    }
    const nameHit = groups.some((group) => group.some((term) => scoreTerm(term, nameTokens) > 0));
    return { item, score: total + (nameHit ? 2 : 0) };
  });

  return scored
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item);
}
