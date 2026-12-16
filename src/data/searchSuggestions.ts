/* Suggestions under the search field: questions people ask, pages, and abbreviations.
   Every question here leads to a real answer, map or result list in the prototype. */

import { ABBREVIATIONS, DOCS, MOST_ASKED, SUGGESTIONS } from './content';

export interface QuerySuggestion {
  en: string;
  nl?: string;
  /** A query, or a path starting with "/". Defaults to the text itself. */
  to?: string;
}

const MORE: QuerySuggestion[] = [
  { en: 'which day is bulky waste picked up?', nl: 'welke dag wordt grofvuil opgehaald?' },
  { en: 'scheveningen waste collection' },
  { en: 'garden waste', nl: 'groenafval' },
  { en: 'small hazardous waste', nl: 'klein chemisch afval' },
  { en: 'fine for putting waste out at the wrong time', nl: 'boete afval verkeerde tijd' },
  { en: 'which parking zone am I in?', nl: 'in welke parkeerzone woon ik?' },
  { en: 'can a second car get a parking permit?', nl: 'krijgt een tweede auto een parkeervergunning?' },
  { en: 'visitor parking', nl: 'bezoekersparkeren' },
  { en: 'parking norm for a new building', nl: 'parkeernorm nieuwbouw' },
  { en: 'parking garage', nl: 'parkeergarage' },
  { en: 'where are the protected trees?', nl: 'waar staan de beschermde bomen?' },
  { en: 'can I set off fireworks here?', nl: 'mag ik hier vuurwerk afsteken?' },
  { en: 'where are the cameras?', nl: 'waar hangen de camera’s?' },
  { en: 'which neighbourhood is this address in?', nl: 'in welke buurt ligt dit adres?' },
  { en: 'where is the district office?', nl: 'waar is het stadsdeelkantoor?' },
  { en: 'werkplein' },
  { en: 'library', nl: 'bibliotheek' },
  { en: 'swimming pool', nl: 'zwembad' },
  { en: 'public toilet', nl: 'openbaar toilet' },
  { en: 'hospital', nl: 'ziekenhuis' },
  { en: 'groundwater', nl: 'grondwater' },
  { en: 'monument', nl: 'monument' },
  { en: 'archaeology', nl: 'archeologie' },
  { en: 'can this cafe stay open late?', nl: 'mag dit café langer open?' },
  { en: 'terrace permit', nl: 'terrasvergunning' },
  { en: 'organise an event', nl: 'evenement organiseren' },
  { en: 'help at home', nl: 'hulp thuis' },
  // EXPO script
  { en: 'can I cut down a tree in my garden?', nl: 'mag ik een boom kappen in mijn tuin?' },
  { en: 'did the tree rules change?', nl: 'zijn de regels voor bomen veranderd?' },
  { en: 'what is a duty to replant?', nl: 'wat is een herplantplicht?' },
  { en: 'is the whole street protected?', nl: 'is de hele straat beschermd?' },
  { en: 'how do I apply for a tree felling permit?', nl: 'hoe vraag ik een kapvergunning aan?' },
  { en: 'can the municipality pick up old furniture?', nl: 'kan de gemeente oude meubels ophalen?' },
  { en: 'where is the closest drop-off point?', nl: 'waar is het dichtstbijzijnde afvalbrengstation?' },
  { en: 'can my father get a stairlift?', nl: 'kan mijn vader een traplift krijgen?' },
  { en: 'what is a keukentafelgesprek?', nl: 'wat is een keukentafelgesprek?' },
  { en: 'how much is the personal contribution per month?', nl: 'hoeveel is de eigen bijdrage per maand?' },
  { en: 'can I make the report for my father?', nl: 'mag ik de melding doen voor mijn vader?' },
  { en: 'what does CAK mean?', nl: 'wat betekent CAK?' },
  { en: 'stairlift', nl: 'traplift' },
  { en: 'rent benefit', nl: 'huurtoeslag' },
  { en: 'housing permit', nl: 'huisvestingsvergunning' },
  { en: 'waste', nl: 'afval' },
];

export const QUERY_SUGGESTIONS: QuerySuggestion[] = (() => {
  const out: QuerySuggestion[] = [];
  const seen = new Set<string>();
  const add = (s: QuerySuggestion) => {
    const k = (s.to ?? s.en).toLowerCase().replace(/[?]/g, '').trim();
    if (seen.has(k)) return;
    seen.add(k);
    out.push(s);
  };
  SUGGESTIONS.forEach(add);
  MOST_ASKED.forEach((m) => add({ en: m.q, nl: m.nl, to: m.to }));
  MORE.forEach(add);
  return out;
})();

/** Shown when the field is empty. */
export const POPULAR = SUGGESTIONS.slice(0, 5);

export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** 0 = no match. Higher is better: every typed word must start a word in the text. */
function score(text: string, q: string): number {
  const t = ` ${norm(text)}`;
  const words = norm(q).split(' ').filter(Boolean);
  if (!words.length) return 0;
  let s = 0;
  for (const w of words) {
    const i = t.indexOf(` ${w}`);
    if (i < 0) return 0;
    s += 10 - Math.min(9, i / 6);
  }
  if (t.startsWith(` ${norm(q)}`)) s += 20;
  return s - t.length / 40;
}

/** Matched on the text that is shown, so the typed letters are always visible in it. */
export function suggestQueries(q: string, lang: 'en' | 'nl', max = 6): QuerySuggestion[] {
  return QUERY_SUGGESTIONS.map((s) => ({ s, v: score(lang === 'nl' && s.nl ? s.nl : s.en, q) }))
    .filter((x) => x.v > 0)
    .sort((a, b) => b.v - a.v)
    .slice(0, max)
    .map((x) => x.s);
}

export function suggestPages(q: string, max = 3) {
  if (norm(q).length < 3) return [];
  return DOCS.filter((d) => !d.status)
    .map((d) => ({ d, v: score(d.title, q) }))
    .filter((x) => x.v > 0)
    .sort((a, b) => b.v - a.v)
    .slice(0, max)
    .map((x) => x.d);
}

export function suggestAbbr(q: string, max = 2) {
  const n = norm(q).replace(/ /g, '');
  if (n.length < 2 || n.length > 6 || q.trim().includes(' ')) return [];
  return ABBREVIATIONS.filter((a) => norm(a.code).replace(/ /g, '').startsWith(n))
    .sort((a, b) => a.code.length - b.code.length)
    .slice(0, max);
}

/* Recent searches stay in this browser only. */
const KEY = 'ps2.recent';
export function recentSearches(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 4) : [];
  } catch {
    return [];
  }
}
export function rememberSearch(q: string) {
  const v = q.trim();
  if (!v) return;
  try {
    localStorage.setItem(KEY, JSON.stringify([v, ...recentSearches().filter((x) => x.toLowerCase() !== v.toLowerCase())].slice(0, 4)));
  } catch {
    /* private mode */
  }
}
export function forgetSearch(q: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify(recentSearches().filter((x) => x !== q)));
  } catch {
    /* ignore */
  }
}
