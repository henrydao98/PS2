import { DOCS, type Doc } from '../data/content';

export type Resolution =
  | { kind: 'answer'; id: string }
  | { kind: 'flow'; id: string; via?: string; term?: string }
  | { kind: 'map'; id: string }
  | { kind: 'results'; term: string; docs: Doc[]; sources: number; via?: string }
  | { kind: 'topics'; term: string; docs: Doc[] }
  | { kind: 'nomatch'; term: string; mode: 'didyoumean' | 'nothing-written'; suggestions: Suggestion[]; asked: Asked[]; team?: string }
  | { kind: 'empty' };

export interface Suggestion { word: string; desc: string; to: string }
export interface Asked { q: string; meta: string; to: string }

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[?!.,“”"']/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const has = (q: string, ...words: string[]) => words.some((w) => q.includes(w));
/** Whole-word match, for short words that hide inside others ("fell" in "felling"). */
const hasWord = (q: string, ...words: string[]) => words.some((w) => new RegExp(`(^|\\s)${w}(\\s|$)`).test(q));

const WASTE_DOCS = ['household-waste', 'waste-fine', 'bulky-pickup', 'bulky-kb', 'house-clearance', 'garden-waste', 'hazardous-waste', 'bulky-dropoff', 'dropoff-points'];

const PARKING_IDS = [
  'apply-parking-permit',
  'handling-parking-application',
  'parking-permit-cost',
  'paid-parking-zones',
  'rivierenbuurt',
  'visitor-pass',
  'object-parking-fine',
];

export function resolve(raw: string): Resolution {
  const q = norm(raw);
  if (!q) return { kind: 'empty' };

  // Scenario 3 · help at home through the Wmo
  if (
    has(q, 'stairs', 'stairlift', 'traplift', 'help at home', 'hulp thuis', 'household help', 'huishoudelijke hulp', 'lives alone', 'woont alleen', 'de trap', 'can the municipality help', 'kan de gemeente helpen') ||
    hasWord(q, 'wmo', 'fell')
  ) {
    return { kind: 'answer', id: 'wmo-help' };
  }

  // Scenario 1 · their words for a tree felling permit → guided narrowing
  const tree = has(q, 'tree', 'boom', 'bomen');
  if (has(q, 'kapvergunning', 'tree felling', 'felling permit')) return { kind: 'flow', id: 'tree' };
  if (tree && has(q, 'protected', 'beschermd', 'map', 'kaart', 'where')) return { kind: 'results', term: 'beschermde bomen', docs: docsBy(['protected-trees-map', 'tree-felling', 'tree-kb']), sources: 6 };
  if (tree && has(q, 'chop', 'cut', 'remove', 'kappen', 'kap ', 'weghalen', 'rooien', 'down', 'get rid', 'felling') ) {
    return { kind: 'flow', id: 'tree', via: 'chop down a tree', term: 'kapvergunning (tree felling permit)' };
  }

  // Questions about a place or an area → answer on a map
  if (has(q, 'drop-off', 'dropoff', 'drop off', 'afvalbrengstation', 'brengstation', 'recycling centre', 'recycling center')) return { kind: 'map', id: 'dropoff' };
  if (has(q, 'library', 'bibliotheek')) return { kind: 'map', id: 'library' };
  if (has(q, 'toilet', ' wc')) return { kind: 'map', id: 'toilet' };
  if (has(q, 'swimming', 'zwembad', 'pool')) return { kind: 'map', id: 'pool' };
  if (has(q, 'district office', 'stadsdeelkantoor', 'town hall', 'city hall', 'stadhuis')) return { kind: 'map', id: 'office' };
  if (has(q, 'hospital', 'ziekenhuis', 'ggd')) return { kind: 'map', id: 'hospital' };
  if (has(q, 'parking garage', 'parkeergarage', 'car park')) return { kind: 'map', id: 'garage' };
  if (has(q, 'pickup day', 'pick-up day', 'ophaaldag grofvuil', 'collection area', 'inzamelgebied') || (has(q, 'which day', 'what day', 'when', 'welke dag', 'wanneer') && has(q, 'bulky', 'grofvuil', 'waste', 'afval'))) return { kind: 'map', id: 'wasteareas' };
  if (has(q, 'parking norm', 'parkeernorm')) return { kind: 'map', id: 'norms' };
  if (has(q, 'parking zone', 'parkeerzone', 'permit area', 'vergunninggebied', 'which parking area')) return { kind: 'map', id: 'parkingzones' };
  if ((has(q, 'neighbourhood', 'neighborhood', 'which district') || hasWord(q, 'buurt', 'wijk', 'stadsdeel')) && !has(q, 'office', 'kantoor')) return { kind: 'map', id: 'neighbourhood' };
  if (has(q, 'fireworks', 'vuurwerk')) return { kind: 'map', id: 'fireworks' };
  if (has(q, 'camera')) return { kind: 'map', id: 'camera' };
  if (has(q, 'monument', 'heritage', 'erfgoed', 'stadsgezicht', 'archaeolog', 'archeolog')) return { kind: 'map', id: 'heritage' };
  if (has(q, 'werkplein', 'work square', 'find a job', 'find work', 'looking for work', 'werk zoeken')) return { kind: 'map', id: 'work' };
  if (has(q, 'horeca', 'night exemption', 'nachtontheffing', 'exploitatievergunning', 'business activity permit', 'alcohol', 'open late', 'langer open', 'closing time', 'sluitingstijd', 'terrace', 'terras')) return { kind: 'map', id: 'permits' };
  if (has(q, 'groundwater', 'grondwater', 'soil', 'bodem', 'underground', 'ondergrond')) return { kind: 'map', id: 'soil' };

  // Scenario 2 · clearing out a flat
  if (has(q, 'fridge', 'koelkast', 'freezer', 'vriezer', 'witgoed', 'washing machine')) {
    return {
      kind: 'nomatch',
      term: raw,
      mode: 'nothing-written',
      suggestions: [],
      asked: [{ q: 'How do I book a bulky waste pickup?', meta: 'Answered · Bulky waste · updated 3 November 2026', to: '/result/bulky-pickup' }],
      team: 'Team Afval · ext. 4520 · Mon–Fri 8–17',
    };
  }
  if (has(q, 'furniture', 'meubel', 'take away', 'clear out', 'clearing out', 'leeghalen', 'spullen ophalen') && !has(q, 'bulky', 'grofvuil')) {
    return {
      kind: 'nomatch',
      term: raw,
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
    };
  }
  if (['waste', 'afval', 'rubbish', 'garbage', 'trash', 'vuil'].includes(q)) {
    return { kind: 'topics', term: raw, docs: docsBy(WASTE_DOCS) };
  }
  if (has(q, 'grofvuil', 'grof vuil', 'bulky', 'sofa', 'mattress', 'matras')) {
    return { kind: 'results', term: 'grofvuil', docs: docsBy(['bulky-pickup', 'bulky-dropoff', 'bulky-kb', 'dropoff-points', 'house-clearance']), sources: 6 };
  }
  if (has(q, 'huisvuil', 'collection day', 'ophaaldag', 'wheelie bin', 'minicontainer')) {
    return { kind: 'results', term: 'huisvuil', docs: docsBy(['household-waste', 'waste-fine', 'bulky-pickup']), sources: 6 };
  }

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
