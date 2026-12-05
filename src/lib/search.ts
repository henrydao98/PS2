import { DOCS, type Doc } from '../data/content';

export type Resolution =
  | { kind: 'answer'; id: string }
  | { kind: 'flow'; id: string }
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
    return { kind: 'topics', term: raw, docs: docsBy(['dormer', 'apply-parking-permit', 'events-permit', 'terrace-permit', 'environmental-permit', 'housing-permit', 'conversion-permit']) };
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
