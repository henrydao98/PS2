import { HELP_TOPICS, type HelpTopic } from '../data/help';

/* The help assistant. It runs in the browser, needs no network and gives the same answer every
   time: the question is matched against the words of each help topic (English and Dutch).
   Words that belong to one topic count more than words that many topics share. */

export type Reply =
  | { kind: 'topic'; topic: HelpTopic; also?: HelpTopic; lang: 'en' | 'nl' }
  | { kind: 'hello' | 'thanks' | 'about'; lang: 'en' | 'nl' }
  | { kind: 'unknown'; suggestions: HelpTopic[]; lang: 'en' | 'nl' };

const STOP_EN = 'a an the i me my we our you your he she it its they them is are was were be been am do does did doing done how what whats where wheres when why which who whom can could should would will shall may might must to of in on at for with and or but if then than this that these those there here about from by as so not no yes please just get got use using used want wanted need needed way thing something anything someone some any one into out up down very really also only all more most much many again still even there s t m ll ve re d'.split(' ');
const STOP_NL = 'de het een ik mij me mijn je jij jou u uw hij zij ze wij we ons onze is zijn was waren ben bent doe doet deed hoe wat waar wanneer waarom welk welke wie kan kun kunt kunnen moet moeten mag mogen zou zouden wil wilt willen naar van in op aan voor met en of maar als dan dit dat deze die er hier over uit door om te niet geen ja graag even iets dan nog al ook wel heel erg toch eens alleen gewoon'.split(' ');
const STOP = new Set([...STOP_EN, ...STOP_NL]);
const NL_HINT = new Set(['hoe', 'wat', 'waar', 'ik', 'het', 'een', 'de', 'kan', 'mijn', 'wordt', 'zijn', 'niet', 'iets', 'welke', 'waarom', 'zie', 'vind', 'staat', 'deze', 'pagina', 'dit', 'betekent', 'werkt']);
const EN_HINT = new Set(['how', 'what', 'where', 'i', 'the', 'a', 'can', 'my', 'is', 'are', 'not', 'do', 'does', 'which', 'why', 'see', 'find', 'this', 'page', 'mean', 'work']);

export const normHelp = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’‘'`]/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** A rough stem, the same for the question and the keys, so “reports” finds “report” and
    “meldingen” finds “melding”. Repeated until nothing changes, so every form ends the same. */
function stem(w: string) {
  let x = w;
  for (let i = 0; i < 3; i++) {
    const before = x;
    if (/(sses|shes|ches|xes)$/.test(x)) x = x.slice(0, -2);
    else if (x.length > 3 && x.endsWith('s') && !x.endsWith('ss')) x = x.slice(0, -1);
    if (x.length > 5 && x.endsWith('ing')) x = x.slice(0, -3);
    else if (x.length > 5 && x.endsWith('en')) x = x.slice(0, -2);
    if (x === before) break;
  }
  return x;
}

const words = (s: string) => normHelp(s).split(' ').filter(Boolean);
const content = (s: string) => words(s).filter((w) => !STOP.has(w)).map(stem);

interface Index {
  topic: HelpTopic;
  /** Keys of two words or more, matched as a whole. */
  phrases: string[];
  /** One-word keys. */
  single: Set<string>;
  /** The words inside the phrases and the title: they count a little on their own. */
  weak: Set<string>;
}

const INDEX: Index[] = HELP_TOPICS.map((topic) => {
  const phrases: string[] = [];
  const single = new Set<string>();
  const weak = new Set<string>();
  for (const k of topic.keys) {
    const n = normHelp(k);
    if (n.includes(' ')) {
      phrases.push(n);
      content(k).forEach((w) => weak.add(w));
    } else content(k).forEach((w) => single.add(w));
  }
  [...content(topic.title.en), ...content(topic.title.nl)].forEach((w) => weak.add(w));
  single.forEach((w) => weak.delete(w));
  return { topic, phrases, single, weak };
});

/* How many topics share a word: a word in one topic says more than a word in five. */
const SPREAD = new Map<string, number>();
INDEX.forEach((ix) => ix.single.forEach((w) => SPREAD.set(w, (SPREAD.get(w) ?? 0) + 1)));
const WEAK_SPREAD = new Map<string, number>();
INDEX.forEach((ix) => ix.weak.forEach((w) => WEAK_SPREAD.set(w, (WEAK_SPREAD.get(w) ?? 0) + 1)));

function score(ix: Index, q: string, toks: Set<string>) {
  let s = 0;
  const padded = ` ${q} `;
  for (const p of ix.phrases) if (padded.includes(` ${p} `)) s += 2 + p.split(' ').length;
  for (const w of toks) {
    if (ix.single.has(w)) s += 2 / (SPREAD.get(w) ?? 1);
    else if (ix.weak.has(w)) s += 0.5 / (WEAK_SPREAD.get(w) ?? 1);
  }
  return s;
}

function langOf(q: string, fallback: 'en' | 'nl'): 'en' | 'nl' {
  const ws = words(q);
  const nl = ws.filter((w) => NL_HINT.has(w)).length;
  const en = ws.filter((w) => EN_HINT.has(w)).length;
  return nl > en ? 'nl' : en > nl ? 'en' : fallback;
}

const HELLO = /^(hi|hello|hey|hallo|hoi|goedemorgen|goedemiddag|goedenavond|good morning|good afternoon|dag)\b/;
const THANKS = /\b(thanks|thank you|thx|cheers|bedankt|dank je|dank u|dankjewel|dankuwel|top|great|perfect|super)\b/;
const ABOUT = /\b(who are you|what can you do|what are you|wie ben je|wat kun je|wat kan je|help me|helpen)\b|^help$/;

export function askHelp(raw: string, uiLang: 'en' | 'nl'): Reply {
  const q = normHelp(raw);
  const lang = langOf(raw, uiLang);
  if (!q) return { kind: 'about', lang };
  const toks = new Set(content(raw));
  const ranked = INDEX.map((ix) => ({ ix, s: score(ix, q, toks) }))
    .filter((r) => r.s > 0)
    .sort((a, b) => b.s - a.s);
  const best = ranked[0];

  // A greeting or thanks on its own, without a real question in it.
  if (!best || best.s < 1.5) {
    if (THANKS.test(q) && toks.size <= 3) return { kind: 'thanks', lang };
    if (HELLO.test(q) && toks.size <= 2) return { kind: 'hello', lang };
    if (ABOUT.test(q)) return { kind: 'about', lang };
  }
  if (!best || best.s < 1.5) {
    const suggestions = ranked.slice(0, 3).map((r) => r.ix.topic);
    return { kind: 'unknown', suggestions, lang };
  }
  const second = ranked[1];
  const also = second && second.s >= best.s * 0.75 && second.s >= 1.5 ? second.ix.topic : undefined;
  return { kind: 'topic', topic: best.ix.topic, also, lang };
}
