/**
 * Turning what someone typed into the words a listing is likely written with.
 *
 * Arabic is written several ways for the same word: the alef carries a hamza or
 * not, the teh marbuta is often typed as a heh, the alef maqsura as a yeh, and
 * people add diacritics or a tatweel. A shopper types عجل and the listing says
 * عجلة, or the other way round. Normalising both sides to one spelling is what
 * makes those meet, and it is also what makes a typo land.
 */

const ARABIC_MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
const COMBINING = /[\u0300-\u036F]/g;
const PUNCTUATION = /[^\p{L}\p{N}]+/gu;

/** One spelling per word, lower case, no marks, no punctuation. */
export function normalize(value: string): string {
  let text = (value || "").normalize("NFKD").replace(COMBINING, "").toLowerCase();
  text = text.replace(ARABIC_MARKS, "");
  text = text
    .replace(/[\u0623\u0625\u0622\u0671]/g, "\u0627") // أ إ آ ٱ → ا
    .replace(/\u0649/g, "\u064A") // ى → ي
    .replace(/\u0629/g, "\u0647") // ة → ه
    .replace(/\u0624/g, "\u0648") // ؤ → و
    .replace(/\u0626/g, "\u064A"); // ئ → ي
  text = text.replace(PUNCTUATION, " ").trim();
  return text
    .split(" ")
    .map((word) => (word.length > 3 ? word.replace(/^ال/, "") : word))
    .filter(Boolean)
    .join(" ");
}

/** The words of a normalised string. */
export function tokensOf(value: string): string[] {
  const text = normalize(value);
  return text ? text.split(" ") : [];
}

/** Words that carry no product meaning on their own. */
const STOPWORDS = new Set([
  "في", "من", "علي", "على", "عن", "مع", "و", "او", "ال", "the", "a", "an", "of", "for", "and", "or", "in", "with", "to",
]);

export function queryTokens(query: string): string[] {
  return tokensOf(query).filter((token) => token.length > 0 && !STOPWORDS.has(token));
}

/** Levenshtein distance, capped: only ever used to forgive one or two letters. */
export function editDistance(a: string, b: string, cap = 2): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > cap) return cap + 1;
  const previous = new Array<number>(b.length + 1);
  const current = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j += 1) previous[j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    current[0] = i;
    let rowBest = current[0];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost);
      if (current[j] < rowBest) rowBest = current[j];
    }
    if (rowBest > cap) return cap + 1;
    for (let j = 0; j <= b.length; j += 1) previous[j] = current[j];
  }
  return previous[b.length];
}
