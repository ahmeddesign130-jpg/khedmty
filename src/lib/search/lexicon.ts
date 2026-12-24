import { normalize } from "./normalize";

/**
 * The same product, named in both languages.
 *
 * A listing carries one name, in whichever language the merchant typed it. So an
 * Arabic query cannot find "Bicycle 26 inch" by spelling alone: something has to
 * say that عجل and bicycle are the same thing. This is that list, and it is a
 * hand-written vocabulary, not translation. It covers the everyday goods a
 * marketplace sells; a word that is not here is matched in the language it was
 * typed in, and only there.
 *
 * Add a line when a shopper's word is missing. Each line is one concept, with the
 * words people use for it in Arabic and in English.
 */
const CONCEPTS: [string[], string[]][] = [
  [["عجل", "عجله", "عجلات", "دراجه", "دراجات", "بسكليت", "بسكلت", "فيلوسيكل"], ["bicycle", "bicycles", "bike", "bikes", "cycle", "cycling"]],
  [["عربيه", "عربيات", "سياره", "سيارات", "اوتوموبيل"], ["car", "cars", "automobile", "vehicle"]],
  [["موبايل", "تليفون", "هاتف", "جوال", "موبايلات"], ["phone", "phones", "mobile", "smartphone", "cellphone"]],
  [["لاب توب", "لابتوب", "كمبيوتر", "حاسوب", "كمبيوترات"], ["laptop", "laptops", "computer", "pc", "notebook"]],
  [["تلفزيون", "تليفزيون", "شاشه", "شاشات"], ["tv", "television", "screen", "monitor"]],
  [["ثلاجه", "تلاجه", "براد", "ثلاجات"], ["fridge", "refrigerator", "freezer"]],
  [["غساله", "غسالات"], ["washing", "washer", "laundry"]],
  [["تكييف", "مكيف", "مكيفات"], ["airconditioner", "conditioner", "ac"]],
  [["مروحه", "مراوح"], ["fan", "fans"]],
  [["دفايه", "سخان", "سخانات"], ["heater", "waterheater"]],
  [["خلاط", "خلاطات"], ["blender", "mixer"]],
  [["جزمه", "جزم", "حذاء", "احذيه", "كوتشي", "شوز"], ["shoe", "shoes", "sneaker", "sneakers", "footwear", "boots"]],
  [["هدوم", "ملابس", "لبس", "لبسنا"], ["clothes", "clothing", "apparel", "wear"]],
  [["تيشيرت", "تي شيرت", "قميص", "قمصان"], ["tshirt", "shirt", "shirts", "top"]],
  [["بنطلون", "بنطال", "جينز"], ["trousers", "pants", "jeans"]],
  [["شنطه", "شنط", "حقيبه", "حقائب"], ["bag", "bags", "handbag", "backpack"]],
  [["ساعه", "ساعات"], ["watch", "watches", "smartwatch"]],
  [["عطر", "عطور", "برفان"], ["perfume", "fragrance", "cologne"]],
  [["اثاث", "موبيليا", "عفش"], ["furniture"]],
  [["مطبخ", "مطابخ"], ["kitchen"]],
  [["مرتبه", "مراتب"], ["mattress", "mattresses"]],
  [["سجاده", "سجاد", "موكيت"], ["carpet", "rug", "carpets"]],
  [["كوره", "كرة", "كور"], ["ball", "balls", "football"]],
  [["لعبه", "لعب", "العاب"], ["toy", "toys", "game"]],
  [["كتاب", "كتب", "روايه"], ["book", "books", "novel"]],
  [["خوذه", "خوذات"], ["helmet", "helmets"]],
  [["كاوتش", "اطار", "اطارات", "تاير"], ["tire", "tires", "tyre", "tyres", "wheel"]],
  [["بيبي", "اطفال", "طفل", "رضاعه"], ["baby", "kids", "children", "infant"]],
  [["بقاله", "سوبر ماركت", "اكل", "طعام"], ["grocery", "groceries", "food", "supermarket"]],
  [["ادوات منزليه", "منزليه", "ادوات"], ["home", "household", "tools"]],
];

/** Every word of a concept, in both languages, normalised. */
const CONCEPT_TERMS: string[][] = CONCEPTS.map(([arabic, english]) =>
  Array.from(new Set([...arabic, ...english].map(normalize).filter(Boolean))),
);

const TERM_TO_CONCEPTS = new Map<string, number[]>();
CONCEPT_TERMS.forEach((terms, index) => {
  terms.forEach((term) => {
    const found = TERM_TO_CONCEPTS.get(term) || [];
    if (!found.includes(index)) found.push(index);
    TERM_TO_CONCEPTS.set(term, found);
  });
});

/**
 * The words to look for when someone types one word: the word itself, and the
 * same product in the other language.
 */
export function expandTerm(token: string): string[] {
  const key = normalize(token);
  if (!key) return [];
  const direct = TERM_TO_CONCEPTS.get(key);
  if (direct) return Array.from(new Set(direct.flatMap((index) => CONCEPT_TERMS[index])));
  // A word that is the start of a concept word (عجل for عجله) or one letter off
  // from it (بسكلت for بسكليت) still belongs to that concept.
  const loose = new Set<string>();
  TERM_TO_CONCEPTS.forEach((indexes, term) => {
    const close =
      (key.length >= 3 && term.startsWith(key)) ||
      (key.length >= 4 && term.startsWith(key.slice(0, -1))) ||
      (key.length >= 4 && editDistanceWithin(key, term, 1));
    if (close) indexes.forEach((index) => CONCEPT_TERMS[index].forEach((word) => loose.add(word)));
  });
  return loose.size ? Array.from(new Set([key, ...loose])) : [key];
}

function editDistanceWithin(a: string, b: string, cap: number): boolean {
  if (Math.abs(a.length - b.length) > cap) return false;
  let differences = 0;
  const length = Math.min(a.length, b.length);
  for (let i = 0; i < length; i += 1) if (a[i] !== b[i]) differences += 1;
  return differences <= cap && a.length === b.length;
}
