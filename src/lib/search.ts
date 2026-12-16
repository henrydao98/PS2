import { ABBREVIATIONS, DOCS, type Doc } from '../data/content';
import type { Ctx } from '../data/expoQuestions';

export type { Ctx };

type Base =
  | { kind: 'answer'; id: string }
  | { kind: 'flow'; id: string; via?: string; term?: string }
  | { kind: 'map'; id: string }
  | { kind: 'results'; term: string; docs: Doc[]; sources: number; via?: string }
  | { kind: 'topics'; term: string; docs: Doc[] }
  | { kind: 'nomatch'; term: string; mode: 'didyoumean' | 'nothing-written'; suggestions: Suggestion[]; asked: Asked[]; team?: string }
  /** One or more abbreviations the caller asks about ("Who is the CAK?"). */
  | { kind: 'abbr'; codes: string[] }
  /** "What is this called in Dutch?": the words of the topic in the other language. */
  | { kind: 'translate'; topic: Ctx | null }
  /** A street and number: opens the WebGIS with what applies there. */
  | { kind: 'address'; query: string }
  | { kind: 'empty' };

/** `followUp` is set when the question only made sense as a follow-up on the topic before it. */
export type Resolution = Base & { followUp?: Ctx };

export interface Suggestion { word: string; desc: string; to: string }
export interface Asked { q: string; meta: string; to: string }

export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[?!.,;:“”"'’‘()]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const has = (q: string, ...words: string[]) => words.some((w) => q.includes(w));
/** Whole-word match, for short words that hide inside others ("fell" in "felling"). */
const hasWord = (q: string, ...words: string[]) => words.some((w) => new RegExp(`(^|\\s)${w}(\\s|$)`).test(q));

const WASTE_DOCS = ['household-waste', 'waste-fine', 'bulky-pickup', 'bulky-kb', 'house-clearance', 'garden-waste', 'hazardous-waste', 'bulky-dropoff', 'dropoff-points'];
const BULKY_DOCS = ['bulky-pickup', 'bulky-dropoff', 'bulky-kb', 'dropoff-points', 'house-clearance'];

const PARKING_IDS = [
  'apply-parking-permit',
  'handling-parking-application',
  'parking-permit-cost',
  'paid-parking-zones',
  'rivierenbuurt',
  'visitor-pass',
  'object-parking-fine',
];

/* ---- word groups ---------------------------------------------------------------------------- */
/* "tree" as a whole word: it hides in "street". */
const isTree = (q: string) => has(q, 'boom', 'bomen', 'kapvergunning', 'kap vergunning', 'felling') || hasWord(q, 'tree', 'trees', 'kappen', 'omhakken', 'rooien');
const WASTE_WORDS = ['trash', 'rubbish', 'garbage', 'junk', 'litter', 'waste', 'afval', 'vuilnis', 'troep', 'rommel'];
const isWasteWord = (q: string) => has(q, 'grofvuil', 'grof vuil', 'bulky', ...WASTE_WORDS);
/** The waste word the caller used, for "“trash” is a broad word". */
const wasteWordIn = (q: string) => WASTE_WORDS.find((w) => q.includes(w)) ?? 'waste';
/** Throwing things away, in any wording: "throw it out", "get rid of", "weggooien". */
const isDisposal = (q: string) =>
  has(q, 'get rid of', 'getting rid of', 'got rid of', 'throw away', 'throw out', 'clean out', 'cleaning out', 'clear out', 'clearing out', 'weg gooien', 'weg doen', 'kwijt', 'opruimen', 'ontruimen', 'afvoeren') ||
  hasWord(q, 'throw', 'throwing', 'toss', 'chuck', 'dispose', 'disposing', 'disposal', 'dump', 'dumping', 'weggooien', 'gooien', 'wegdoen', 'wegbrengen');
const isFurniture = (q: string) =>
  has(q, 'furniture', 'meubel', 'sofa', 'couch', 'oude bank', 'bank weg', 'bank kwijt', 'de bank ophalen', 'mattress', 'matras', 'cupboard', 'wardrobe', 'bankstel', 'big items', 'large items', 'big things', 'inboedel') || hasWord(q, 'bed', 'kast', 'kasten', 'stoelen', 'chairs', 'table', 'tafel');
const isFridge = (q: string) =>
  has(q, 'fridge', 'koelkast', 'freezer', 'vriezer', 'witgoed', 'white goods', 'washing machine', 'wasmachine', 'appliance', 'elektrische apparaten', 'dishwasher', 'vaatwasser');
const isCare = (q: string) =>
  has(q, 'stairs', 'stair lift', 'stairlift', 'traplift', 'help at home', 'hulp thuis', 'household help', 'huishoudelijke hulp', 'lives alone', 'woont alleen', 'de trap', 'can the municipality help', 'kan de gemeente helpen', 'support at home', 'care at home', 'zorg thuis', 'home adjustment', 'woonvoorziening', 'wheelchair', 'rolstoel', 'mobility scooter', 'scootmobiel', 'elderly', 'oude vader', 'oude moeder', 'can’t manage', 'cant manage', 'can not manage', 'manage at home', 'redt het niet') ||
  hasWord(q, 'wmo');
const isFamily = (q: string) => has(q, 'dad', 'father', 'vader', 'mum', 'mom', 'mother', 'moeder', 'parent', 'ouder', 'grandfather', 'grandmother', 'grandma', 'grandpa', 'opa', 'oma');
const isPerson = (q: string) => hasWord(q, 'he', 'him', 'his', 'hij', 'hem', 'she', 'her', 'zij') || has(q, 'dad', 'father', 'vader', 'mum', 'mom', 'mother', 'moeder', 'parent', 'ouder');

/* ---- abbreviations ---------------------------------------------------------------------------- */
const CODES = new Map(ABBREVIATIONS.map((a) => [a.code.toLowerCase(), a.code]));
const MEANING = ['mean', 'stand for', 'stands for', 'what is', 'what are', 'whats', 'who is', 'who are', 'wat is', 'wat zijn', 'wie is', 'betekent', 'betekenen', 'betekenis', 'afkorting', 'abbreviation', 'explain'];
const FILLER = new Set(['and', 'en', 'the', 'de', 'het', 'a', 'or', 'of', '&']);

/** Abbreviation codes in the query, in the order they are typed. "C-A-K" and "C.A.K." count as CAK. */
function codesIn(raw: string): { codes: string[]; onlyCodes: boolean } {
  const tokens = raw
    .toLowerCase()
    .replace(/\b([a-z])[.-](?=[a-z]\b)/g, '$1') // c-a-k → cak
    .replace(/[?!.,;:“”"'’‘()-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const codes: string[] = [];
  let other = 0;
  for (const t of tokens) {
    const c = CODES.get(t);
    if (c) {
      if (!codes.includes(c)) codes.push(c);
    } else if (!FILLER.has(t)) other++;
  }
  return { codes, onlyCodes: codes.length > 0 && other === 0 };
}

/* ---- addresses -------------------------------------------------------------------------------- */
const STREET = /(laan|straat|weg|kade|plein|gracht|plantsoen|dreef|singel|hof|park|steeg|pad|dijk|markt|baan|boulevard|dwarsweg|wal|kanaal|haven)$/;
/** "Statenlaan 84", "Laan van Meerdervoort 12a", "Hoefkade 112, Den Haag". */
export function looksLikeAddress(q: string): boolean {
  const m = q.match(/^([a-z][a-z .'-]*?)\s+(\d{1,4})\s?[a-z]?(\s*(den haag|s-gravenhage|\d{4}\s?[a-z]{2}))*$/);
  if (!m) return false;
  const street = m[1].trim();
  return STREET.test(street.split(' ').pop() ?? '') || street.startsWith('laan van ');
}

/* ---- the topic of a question, for "What is this called in Dutch?" ---------------------------- */
function topicWords(q: string): Ctx | null {
  if (isTree(q) || has(q, 'replant', 'herplant')) return 'tree';
  if (isWasteWord(q) || isFurniture(q) || isFridge(q) || has(q, 'drop-off', 'afvalbrengstation')) return 'waste';
  if (isCare(q) || has(q, 'keukentafel', 'melding', 'eigen bijdrage')) return 'care';
  return null;
}

/** The topic a resolution belongs to — it becomes the context for the next question. `keep` leaves the context as it was. */
export function topicOf(r: Resolution): Ctx | null | 'keep' {
  if (r.kind === 'translate' || r.kind === 'address' || r.kind === 'empty') return 'keep';
  if (r.kind === 'flow') return r.id === 'tree' ? 'tree' : null;
  if (r.kind === 'answer') {
    if (r.id.startsWith('tree') || r.id === 'herplantplicht') return 'tree';
    if (r.id.startsWith('bulky')) return 'waste';
    if (r.id.startsWith('wmo') || r.id === 'keukentafelgesprek') return 'care';
    return null;
  }
  if (r.kind === 'map') return r.id === 'protected' ? 'tree' : r.id === 'dropoff' || r.id === 'wasteareas' ? 'waste' : null;
  if (r.kind === 'abbr') return r.codes.some((c) => ['Wmo', 'CAK', 'Wlz', 'PGB', 'CIZ', 'ZIN', 'SVB', 'HHT'].includes(c)) ? 'care' : 'keep';
  if (r.kind === 'results' || r.kind === 'topics') {
    const waste = r.docs.length > 0 && r.docs.every((d) => WASTE_DOCS.includes(d.id) || d.topic === 'Drop-off points');
    return waste ? 'waste' : null;
  }
  if (r.kind === 'nomatch') return r.suggestions.some((s) => s.word === 'waste') || r.team?.startsWith('Team Afval') ? 'waste' : 'keep';
  return null;
}

/* ---- results that several rules share --------------------------------------------------------- */
const FLAT_CLEARING = (term: string): Base => ({
  kind: 'nomatch',
  term,
  mode: 'didyoumean',
  suggestions: [
    { word: 'waste', desc: 'all waste topics: bins, bulky waste, drop-off points', to: 'waste' },
    { word: 'moving house', desc: 'registering at a new address', to: '/result/register-tenant' },
    { word: 'second-hand shop', desc: 'good furniture collected for free, not by the municipality', to: '/result/house-clearance' },
  ],
  asked: [
    { q: 'Can I put an old cupboard next to the container?', meta: 'Answered · Household waste · updated 19 May 2026', to: '/result/waste-fine' },
    { q: 'Who empties a home after someone moves to a care home?', meta: 'Answered · External · updated 2 January 2026', to: '/result/house-clearance' },
    { q: 'Can my mother get help with the move?', meta: 'Answered · Care · updated 6 October 2026', to: '/result/wmo-support' },
  ],
});

const FRIDGE = (term: string): Base => ({
  kind: 'nomatch',
  term,
  mode: 'nothing-written',
  suggestions: [],
  asked: [
    { q: 'How do I book a bulky waste pickup?', meta: 'Answered · Bulky waste · updated 3 November 2026', to: '/result/bulky-pickup' },
    { q: 'What can I bring to a drop-off point?', meta: 'Answered · Drop-off points · updated 3 November 2026', to: '/result/bulky-dropoff' },
  ],
  team: 'Team Afval · ext. 4520 · Mon–Fri 8–17',
});

const TREE_FLOW = (raw: string, official: boolean): Base =>
  official ? { kind: 'flow', id: 'tree' } : { kind: 'flow', id: 'tree', via: shortVia(raw), term: 'kapvergunning (tree felling permit)' };

/** The caller's words, short enough for the "matched" strip. */
function shortVia(raw: string) {
  const s = raw.trim().replace(/\s+/g, ' ');
  return s.length > 64 ? `${s.slice(0, 61).trimEnd()}…` : s;
}

/* ---- the search ------------------------------------------------------------------------------- */
export function resolve(raw: string, ctx: Ctx | null = null): Resolution {
  const q = norm(raw);
  if (!q) return { kind: 'empty' };

  const direct = specific(raw, q);
  if (direct?.kind === 'translate' && !direct.topic && ctx) return { kind: 'translate', topic: ctx, followUp: ctx };
  if (direct) return direct;

  if (ctx) {
    const f = followUp(q, ctx);
    if (f) return { ...f, followUp: ctx };
  }
  // "Can I arrange this for him?" — without a topic before it, this is about making the Wmo report
  if (familyIntent(q) && isPerson(q)) return { kind: 'answer', id: 'wmo-family' };
  return fallback(raw, q);
}

/** Everything that can be recognised from the question alone. */
function specific(raw: string, q: string): Base | null {
  /* -- Language: "What is this called in Dutch?" -- */
  if (
    has(q, 'in dutch', 'into dutch', 'to dutch', 'dutch word', 'reads dutch', 'speaks dutch', 'in het nederlands', 'nederlandse woord', 'in english', 'into english', 'to english', 'english word', 'in het engels', 'engelse woord') ||
    hasWord(q, 'translate', 'translation', 'vertaal', 'vertalen', 'vertaling')
  ) {
    return { kind: 'translate', topic: topicWords(q) };
  }

  /* -- Abbreviations: "Who is the CAK?", "What does Wmo mean?", "BRP" -- */
  const ab = codesIn(raw);
  if (ab.codes.length) {
    const onlyWmo = ab.codes.length === 1 && ab.codes[0] === 'Wmo';
    const asked = has(q, ...MEANING) || (ab.onlyCodes && !onlyWmo) || (ab.codes.includes('CAK') && has(q, 'letter', 'brief'));
    if (asked && !(onlyWmo && !has(q, ...MEANING))) return { kind: 'abbr', codes: ab.codes };
  }

  /* -- An address on its own: open the WebGIS there -- */
  if (looksLikeAddress(q)) return { kind: 'address', query: raw.trim() };

  /* -- Scenario 1 · a tree in the garden -- */
  if (has(q, 'replant', 'herplant', 'replacement tree', 'plant a new', 'new tree after', 'new tree within', 'nieuwe boom')) return { kind: 'answer', id: 'herplantplicht' };
  const tree = isTree(q);
  if (tree && has(q, 'protected', 'beschermd', 'hoofdboomstructuur', 'monumental tree', 'monumentale boom')) return { kind: 'map', id: 'protected' };
  if (has(q, 'hoofdboomstructuur')) return { kind: 'map', id: 'protected' };
  if (!has(q, 'monument', 'heritage', 'erfgoed', 'stadsgezicht', 'cityscape') && has(q, 'protected', 'beschermd') && has(q, 'street', 'straat', 'house', 'huis', 'area', 'gebied', 'statenkwartier', 'address', 'adres', 'where', 'waar')) {
    return { kind: 'map', id: 'protected' };
  }
  if (tree) {
    if (has(q, 'neighbour', 'neighbor', 'buurman', 'buurvrouw', 'buren', 'bomenverordening', 'omgevingswet', 'environment act', 'environmental act', 'before 2024', 'voor 2024', 'old rules', 'oude regels', 'earlier version', 'eerdere versie', 'rules change', 'rules changed', 'rules for trees change', 'regels veranderd', 'veranderd', 'new tree rules', 'nieuwe regels')) {
      return { kind: 'answer', id: 'tree-rule-change' };
    }
    if (has(q, 'apply', 'aanvragen', 'aanvraag', 'hoe vraag', 'how long does', 'how long will', 'cost', 'kost', 'price', 'fee', 'leges')) return { kind: 'answer', id: 'tree-apply' };
    if (has(q, 'street tree', 'pavement', 'sidewalk', 'stoep', 'tiles', 'tegels', 'roots', 'wortels') && !has(q, 'chop', 'cut', 'kappen', 'remove', 'weghalen', 'fell')) {
      return { kind: 'results', term: 'boomwortels', docs: docsBy(['tree-roots-tiles', 'tree-felling', 'tree-kb']), sources: 6 };
    }
    return TREE_FLOW(raw, has(q, 'kapvergunning', 'kap vergunning') && q.split(' ').length <= 3);
  }

  /* -- Scenario 3 · help for dad (before waste: "my mum can’t do the stairs") -- */
  if (has(q, 'keukentafel', 'keuken tafel', 'kitchen table', 'kitchen-table', 'kitchentable', 'home visit', 'huisbezoek', 'come to his home', 'come to her home', 'comes to the house', 'come to the house', 'to the house to talk', 'someone come to', 'thuis langs')) {
    return { kind: 'answer', id: 'keukentafelgesprek' };
  }

  /* -- Scenario 2 · clearing out mum’s flat -- */
  const waste = isWasteWord(q);
  const furniture = isFurniture(q);
  if (isFridge(q) && !furniture && !has(q, 'which day', 'what day', 'welke dag')) return FRIDGE(raw);
  if (has(q, 'pickup day', 'pick-up day', 'ophaaldag grofvuil', 'collection area', 'inzamelgebied') || (has(q, 'which day', 'what day', 'welke dag') && (waste || furniture)) || (has(q, 'when', 'wanneer') && waste && !pickupIntent(q))) {
    return { kind: 'map', id: 'wasteareas' };
  }
  const bringMyself = has(q, 'bring it somewhere', 'somewhere myself', 'bring it myself', 'take it myself', 'bring it there myself', 'zelf wegbrengen', 'zelf brengen', 'zelf naartoe');
  if (bringMyself || (dropoffIntent(q) && (waste || furniture || has(q, 'drop-off', 'dropoff', 'drop off', 'afvalbrengstation', 'brengstation', 'recycling', 'milieustraat', 'dump', 'the tip')))) {
    return { kind: 'map', id: 'dropoff' };
  }
  if (pickupIntent(q) && (waste || furniture || has(q, 'municipality', 'gemeente', 'm3', 'm³', 'cubic')) && !has(q, 'passport', 'paspoort', 'id card', 'rijbewijs', 'parcel', 'pakket')) {
    return { kind: 'answer', id: 'bulky-pickup' };
  }
  if (
    !waste &&
    (has(q, 'furniture', 'meubel', 'take away', 'clear out', 'clearing out', 'clean out', 'cleaning out', 'clearance', 'leeghalen', 'leegruimen', 'leeg ruimen', 'spullen ophalen', 'inboedel', 'empty my', 'empty her', 'empty his', 'empty the', 'emptying', 'has to be empty', 'moet leeg', 'ontruimen') ||
      (has(q, 'care home', 'nursing home', 'verzorgingshuis', 'verpleeghuis', 'zorginstelling') && !isCare(q)) ||
      // "I want to throw everything away", "get rid of her stuff", "spullen weggooien"
      (isDisposal(q) && has(q, 'stuff', 'things', 'everything', 'all of it', 'belongings', 'old items', 'spullen', 'alles', 'dingen')) ||
      // "what do I do with all her things?", "we need to clear the flat", "alles moet weg"
      has(q, 'her things', 'his things', 'her stuff', 'his stuff', 'their stuff', 'lot of stuff', 'lots of stuff', 'all the stuff', 'clear the', 'clear her', 'clear his', 'empty out', 'moved out', 'alles moet weg', 'spullen weg', 'haar spullen', 'zijn spullen'))
  ) {
    return FLAT_CLEARING(raw);
  }
  if (['waste', 'afval', 'rubbish', 'garbage', 'trash', 'junk', 'vuil', 'vuilnis', 'the waste', 'het afval'].includes(q)) {
    return { kind: 'topics', term: raw, docs: docsBy(WASTE_DOCS) };
  }
  if (has(q, 'grofvuil', 'grof vuil', 'grofafval', 'grof afval', 'bulky') || furniture) {
    return { kind: 'results', term: 'grofvuil', docs: docsBy(BULKY_DOCS), sources: 6 };
  }
  if (has(q, 'huisvuil', 'collection day', 'ophaaldag', 'wheelie bin', 'minicontainer', 'kliko', 'rolcontainer') || ((hasWord(q, 'bin', 'bins', 'kliko') || (hasWord(q, 'container', 'containers') && has(q, 'empt', 'full', 'vol ', 'geleegd', 'collected', 'picked up'))) && !furniture)) {
    return { kind: 'results', term: 'huisvuil', docs: docsBy(['household-waste', 'waste-fine', 'bulky-pickup']), sources: 6 };
  }
  // Kinds of waste that have their own page
  const getRid = waste || isDisposal(q);
  if (has(q, 'garden waste', 'tuinafval', 'groenafval', 'snoeiafval') || (getRid && has(q, 'branches', 'takken', 'leaves', 'bladeren', 'hedge', 'heg ', 'grass', 'gras '))) {
    return { kind: 'results', term: 'groenafval', docs: docsBy(['garden-waste', 'dropoff-points', 'household-waste']), sources: 6 };
  }
  if (has(q, 'chemical waste', 'chemisch afval', 'hazardous waste', 'kca', 'old paint', 'oude verf', 'paint can', 'verfblik', 'batteries', 'batterijen') || (getRid && (has(q, 'chemical', 'chemisch', 'hazardous', 'paint', 'verf', 'batter', 'asbest', 'solvent', 'oplosmiddel') || hasWord(q, 'oil', 'olie')))) {
    return { kind: 'results', term: 'klein chemisch afval', docs: docsBy(['hazardous-waste', 'dropoff-points']), sources: 6 };
  }
  if ((waste || has(q, 'next to the container', 'naast de container')) && hasWord(q, 'fine', 'fined', 'boete', 'bekeuring')) {
    return { kind: 'results', term: 'afvalboete', docs: docsBy(['waste-fine', 'household-waste']), sources: 6 };
  }
  // A waste word in the caller's own sentence: "throw trash away", "I want to throw all the trash out"
  if (waste) return { kind: 'topics', term: wasteWordIn(q), docs: docsBy(WASTE_DOCS) };

  /* -- Scenario 3 · help for dad -- */
  const care = isCare(q);
  const costWords = has(q, 'cost', 'how much', 'pay', 'price', 'eigen bijdrage', 'personal contribution', 'contribution', 'bijdrage', 'betalen', 'kost', 'abonnementstarief', 'per month', 'per maand');
  if (costWords && (care || has(q, 'eigen bijdrage', 'personal contribution', 'contribution', 'bijdrage', 'abonnementstarief') || (isPerson(q) && has(q, 'per month', 'per maand', 'have to pay', 'moet hij', 'moet ze')))) {
    return { kind: 'answer', id: 'wmo-cost' };
  }
  if (familyIntent(q) && (care || has(q, 'melding', 'report', 'himself', 'herself', 'zelf bellen', 'apply', 'aanvragen'))) return { kind: 'answer', id: 'wmo-family' };
  if (care || (hasWord(q, 'fell', 'fallen', 'gevallen') && isPerson(q))) return { kind: 'answer', id: 'wmo-help' };
  // A parent who needs help, in any words: "my father is old and needs help", "care for my dad", "my dad is 82"
  if (isFamily(q) && (has(q, 'needs help', 'need help', 'needs care', 'needs support', 'help for', 'care for', 'looking after', 'look after', 'is old', 'getting old', 'too old', 'elderly', 'hulp nodig', 'hulp voor', 'zorg voor', 'zorg nodig', 'te oud', 'wordt oud', 'is oud') || /\b[6-9]\d\b/.test(q))) {
    return { kind: 'answer', id: 'wmo-help' };
  }

  return null;
}

function pickupIntent(q: string) {
  return (
    has(q, 'pick up', 'pick it up', 'picked up', 'pickup', 'pick-up', 'come and get', 'come get', 'ophalen', 'opgehaald', 'haalt', 'book a', 'afspraak', 'can they take', 'how much can', 'm3', 'm³', 'cubic', 'van full', 'small van') ||
    hasWord(q, 'book', 'collect', 'collects', 'collecting')
  );
}

function dropoffIntent(q: string) {
  return has(
    q,
    'drop-off',
    'dropoff',
    'drop off',
    'afvalbrengstation',
    'brengstation',
    'recycling',
    'milieustraat',
    'dump',
    'the tip',
    'wegbrengen',
    'zelf brengen',
    'bring it',
    'bring bulky',
    'bring my',
    'bring furniture',
    'bring the',
    'bring a',
    'take it to',
    'where can i take',
    'where can i bring',
    'somewhere myself',
    'nearest',
    'closest',
    'dichtstbij',
  );
}

function familyIntent(q: string) {
  const forPerson = has(q, 'for him', 'for her', 'for my father', 'for my dad', 'for my mother', 'for my mum', 'for my mom', 'for my parent', 'on his behalf', 'on her behalf', 'on behalf', 'voor hem', 'voor haar', 'voor mijn vader', 'voor mijn moeder');
  const act = has(q, 'arrange', 'report', 'apply', 'call', 'ring', 'sign up', 'melding', 'regelen', 'regel', 'aanvragen', 'aanmelden', 'bellen', 'do it', 'do this', 'doen', 'fill in', 'invullen');
  return (forPerson && act) || has(q, 'himself', 'herself', 'zelf bellen', 'wmo report', 'make the report', 'make a report', 'report it for', 'melding doen', 'melding maken', 'arrange this', 'arrange it');
}

/** Follow-ups that only make sense after an answer on the same topic. */
function followUp(q: string, ctx: Ctx): Base | null {
  if (ctx === 'tree') {
    if (has(q, 'neighbour', 'neighbor', 'buurman', 'buurvrouw', 'didnt need', 'did not need', 'didn’t need', 'niks nodig', 'niets nodig', 'geen vergunning nodig', 'rules change', 'rules changed', 'rules before', 'were the rules', 'regels')) {
      return { kind: 'answer', id: 'tree-rule-change' };
    }
    if (has(q, 'whole street', 'hele straat', 'only my house', 'alleen mijn huis', 'protected', 'beschermd', 'stadsgezicht', 'cityscape')) return { kind: 'map', id: 'protected' };
    if (has(q, 'apply', 'aanvragen', 'aanvraag', 'vraag ik', 'how long', 'hoe lang', 'cost', 'kost', 'price', 'prijs', 'how much', 'hoeveel', 'pay', 'betalen', 'fee', 'leges', 'free', 'gratis')) return { kind: 'answer', id: 'tree-apply' };
    if (has(q, 'garden', 'tuin', 'centimet', 'trunk', 'stam', 'owner', 'eigenaar', 'tenant', 'huurder', 'own house', 'eigen huis', 'thick', 'dik') || /\d+ ?cm/.test(q)) {
      return { kind: 'flow', id: 'tree' };
    }
    return null;
  }
  if (ctx === 'waste') {
    if (has(q, 'too late', 'te laat', 'sooner', 'faster', 'quicker', 'this month', 'deze maand', 'gone', 'weg moet', 'myself', 'zelf', 'closest', 'nearest', 'dichtstbij', 'bring', 'brengen', 'take it')) return { kind: 'map', id: 'dropoff' };
    // Cost: the pickup answer says it is free, up to 2 m³.
    if (has(q, 'cost', 'kost', 'price', 'prijs', 'how much', 'hoeveel', 'pay', 'betalen', 'free', 'gratis', 'fee')) return { kind: 'answer', id: 'bulky-pickup' };
    if (pickupIntent(q) || ['when', 'and when', 'wanneer', 'en wanneer'].includes(q) || has(q, 'for her', 'for my mum', 'for my mother', 'voor haar', 'voor mijn moeder', 'my mum does', 'my mother does', 'mijn moeder wel')) {
      return { kind: 'answer', id: 'bulky-pickup' };
    }
    return null;
  }
  // care
  if (has(q, 'cost', 'how much', 'pay', 'price', 'free', 'gratis', 'kost', 'betalen', 'per month', 'per maand')) return { kind: 'answer', id: 'wmo-cost' };
  if (familyIntent(q) || has(q, 'report it', 'do it for', 'call for', 'bellen voor')) return { kind: 'answer', id: 'wmo-family' };
  if (has(q, 'lived here', 'lives here', 'lives in den haag', 'woont in den haag', 'groningen', 'family', 'familie', 'neighbour', 'buren', 'daughter', 'dochter', 'son', 'zoon', 'can’t come', 'cant come')) {
    return { kind: 'answer', id: 'wmo-help' };
  }
  return null;
}

/** Everything else: places and areas, the earlier flows and answers, a loose match, or "did you mean". */
function fallback(raw: string, q: string): Resolution {
  // Questions about a place or an area → answer on a map
  if (has(q, 'library', 'bibliotheek')) return { kind: 'map', id: 'library' };
  if (has(q, 'toilet', ' wc')) return { kind: 'map', id: 'toilet' };
  if (has(q, 'swimming', 'zwembad', 'pool')) return { kind: 'map', id: 'pool' };
  if (has(q, 'district office', 'stadsdeelkantoor', 'town hall', 'city hall', 'stadhuis')) return { kind: 'map', id: 'office' };
  if (has(q, 'hospital', 'ziekenhuis', 'ggd')) return { kind: 'map', id: 'hospital' };
  if (has(q, 'parking garage', 'parkeergarage', 'car park')) return { kind: 'map', id: 'garage' };
  if (has(q, 'parking norm', 'parkeernorm')) return { kind: 'map', id: 'norms' };
  if (has(q, 'parking zone', 'parkeerzone', 'permit area', 'vergunninggebied', 'which parking area')) return { kind: 'map', id: 'parkingzones' };
  if ((has(q, 'neighbourhood', 'neighborhood', 'which district') || hasWord(q, 'buurt', 'wijk', 'stadsdeel')) && !has(q, 'office', 'kantoor')) return { kind: 'map', id: 'neighbourhood' };
  if (has(q, 'fireworks', 'vuurwerk')) return { kind: 'map', id: 'fireworks' };
  if (has(q, 'camera')) return { kind: 'map', id: 'camera' };
  if (has(q, 'monument', 'heritage', 'erfgoed', 'stadsgezicht', 'cityscape', 'archaeolog', 'archeolog')) return { kind: 'map', id: 'heritage' };
  if (has(q, 'werkplein', 'work square', 'find a job', 'find work', 'looking for work', 'werk zoeken')) return { kind: 'map', id: 'work' };
  if (has(q, 'horeca', 'night exemption', 'nachtontheffing', 'exploitatievergunning', 'business activity permit', 'alcohol', 'open late', 'langer open', 'closing time', 'sluitingstijd', 'terrace', 'terras')) return { kind: 'map', id: 'permits' };
  if (has(q, 'groundwater', 'grondwater', 'soil', 'bodem', 'underground', 'ondergrond')) return { kind: 'map', id: 'soil' };

  // Guided flows (frames 1.x, 2.x, 3.x)
  if (has(q, 'rent out a room', 'kamer verhuren', 'kamerbewoning', 'room rental')) return { kind: 'flow', id: 'room' };
  if (has(q, 'renting a home', 'housing permit', 'huisvestingsvergunning')) return { kind: 'flow', id: 'housing' };
  if (has(q, 'new address', 'moved', 'moving') && has(q, 'park')) return { kind: 'flow', id: 'parking' };

  // Direct answers
  if (has(q, 'dormer', 'dakkapel')) {
    if (has(q, 'height', 'high', 'hoogte', 'condition')) return { kind: 'answer', id: 'dormer-height' };
    return { kind: 'answer', id: 'dormer' };
  }
  if (has(q, 'second car', 'second permit', 'tweede auto', 'tweede vergunning', 'waiting list')) return { kind: 'answer', id: 'second-car' };
  if (has(q, 'objection', 'bezwaar') && !has(q, 'fine', 'naheffing')) return { kind: 'answer', id: 'objection' };

  // Nothing written down (0.5b)
  if (has(q, 'gehandicaptenparkeerplaats', 'bike shed', 'fietsenschuur')) {
    const bike = has(q, 'bike', 'fiets');
    return {
      kind: 'nomatch',
      term: raw,
      mode: 'nothing-written',
      suggestions: [],
      asked: bike
        ? [{ q: 'Do I need a permit for a shed in my back garden?', meta: 'Answered · Building · updated 12 August 2026', to: 'environmental permit' }]
        : [{ q: 'How long is a gehandicaptenparkeerplaats valid?', meta: 'Answered · Parking · updated 3 February 2026', to: '/result/disabled-parking' }],
      team: bike ? 'Team Bouwen · ext. 4310 · Mon–Fri 9–17' : 'Team Parkeren · ext. 4412 · Mon–Fri 9–17',
    };
  }

  // Word → matched from your words (0.4)
  if (has(q, 'car sticker', 'sticker for my street', 'parking sticker')) {
    return { kind: 'results', term: 'parkeervergunning', docs: [docsBy(['apply-parking-permit'])].flat(), sources: 6, via: raw };
  }

  // Word → official word, clean match (0.3)
  if (has(q, 'parking permit', 'parkeervergunning', 'resident permit')) {
    return { kind: 'results', term: 'parkeervergunning', docs: docsBy(PARKING_IDS), sources: 6 };
  }
  if (has(q, 'visitor', 'bezoekers')) return { kind: 'results', term: 'bezoekersparkeren', docs: docsBy(['visitor-pass', 'apply-parking-permit']), sources: 6 };
  if (has(q, 'parking fine', 'objecting to a parking fine', 'naheffing')) return { kind: 'results', term: 'naheffingsaanslag', docs: docsBy(['object-parking-fine', 'objection-time']), sources: 6 };
  if (has(q, 'environmental permit', 'omgevingsvergunning', 'listed monument')) return { kind: 'results', term: 'omgevingsvergunning', docs: docsBy(['environmental-permit', 'dormer']), sources: 6 };
  if (has(q, 'rent benefit', 'huurtoeslag', 'room cost')) return { kind: 'results', term: 'huurtoeslag', docs: docsBy(['rent-benefit', 'housing-permit']), sources: 4 };

  // Word lands in several topics (0.6)
  if (q === 'permit' || q === 'vergunning' || q === 'permits') {
    return { kind: 'topics', term: raw, docs: docsBy(['dormer', 'apply-parking-permit', 'events-permit', 'terrace-permit', 'environmental-permit', 'tree-felling', 'housing-permit', 'conversion-permit']) };
  }

  // Loose keyword match across all docs
  const words = q.split(' ').filter((w) => w.length > 3);
  const hits = DOCS.filter((d) => !d.status && words.some((w) => norm(d.title + ' ' + d.desc + ' ' + d.path).includes(w)));
  if (hits.length && !has(q, 'overnight', 'thing you need')) {
    return { kind: 'results', term: raw, docs: hits.slice(0, 8), sources: 6 };
  }

  // No match → did you mean (0.5)
  const parkingish = has(q, 'car', 'park', 'overnight', 'street', 'auto');
  return {
    kind: 'nomatch',
    term: raw,
    mode: 'didyoumean',
    suggestions: parkingish
      ? [
          { word: 'parking permit', desc: 'the permit residents need to park in their own paid parking zone', to: 'parking permit' },
          { word: 'resident parking zone', desc: 'the area where you need a permit to park', to: '/result/paid-parking-zones' },
          { word: 'visitor parking pass', desc: 'what residents use when guests come over', to: '/result/visitor-pass' },
        ]
      : [
          { word: 'permit', desc: 'all permits, grouped by topic', to: 'permit' },
          { word: 'environmental permit', desc: 'for building, renovating or demolishing', to: 'environmental permit' },
          { word: 'objection', desc: 'how long it takes and how to start one', to: 'how long does an objection take?' },
        ],
    asked: parkingish
      ? [
          { q: 'Can I leave my car on the street overnight without paying?', meta: 'Answered · Parking · updated 12 August 2026', to: '/result/rivierenbuurt' },
          { q: 'Do I need a permit to park in front of my own house?', meta: 'Answered · Parking · updated 4 July 2026', to: '/result/apply-parking-permit' },
          { q: 'My visitor got a fine at night. Can I object?', meta: 'Answered · Parking · updated 19 May 2026', to: '/result/object-parking-fine' },
        ]
      : [
          { q: 'Can a dormer be built without a permit?', meta: 'Answered · Building · updated 12 August 2026', to: 'can I put a dormer on the back of my roof?' },
          { q: 'How long does an objection take?', meta: 'Answered · Objections · updated 19 May 2026', to: 'how long does an objection take?' },
        ],
  };
}

function docsBy(ids: string[]): Doc[] {
  return ids.map((id) => DOCS.find((d) => d.id === id)!).filter(Boolean);
}

/** Extra items revealed by "Also show outdated and not verified information". */
export function hiddenFor(term: string): Doc[] {
  if (norm(term).includes('parkeer') || norm(term).includes('park')) {
    return DOCS.filter((d) => d.status && (d.topic === 'Parking' || d.topic === 'Mobility'));
  }
  return [];
}

/** Turn a "to" value into a link: absolute paths stay, plain text becomes a search. */
export const toHref = (to: string) => (to.startsWith('/') ? to : `/search?q=${encodeURIComponent(to)}`);

/* ---- conversation context: the topic of the last answer, for follow-up questions ------------- */
const CTX_KEY = 'dejavu.ctx.v1';
const CTX_TTL = 30 * 60 * 1000;

export function readCtx(): Ctx | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(CTX_KEY) || 'null') as { t: Ctx; at: number } | null;
    return v && Date.now() - v.at < CTX_TTL ? v.t : null;
  } catch {
    return null;
  }
}

export function writeCtx(t: Ctx | null) {
  try {
    if (t) sessionStorage.setItem(CTX_KEY, JSON.stringify({ t, at: Date.now() }));
    else sessionStorage.removeItem(CTX_KEY);
  } catch {
    /* private mode */
  }
}
