/* All copy below comes from the Figma prototype (sprint 3). Where a frame only
   had placeholder layer names, copy was written in the same calm, plain tone. */

export type SourceKind = 'kennisbank' | 'web' | 'gis' | 'external' | 'teams';

export interface Source {
  kind: SourceKind;
  label: string;
}

export const SRC = {
  web: { kind: 'web', label: 'denhaag.nl' } as Source,
  kb: { kind: 'kennisbank', label: 'Kennisbank' } as Source,
  gis: { kind: 'gis', label: 'WebGIS' } as Source,
  teams: { kind: 'teams', label: 'MS Teams' } as Source,
  ext: { kind: 'external', label: 'External' } as Source,
};

export type Topic = 'Building' | 'Parking' | 'Business' | 'Events' | 'Housing' | 'Mobility' | 'Objections';

export interface Doc {
  id: string;
  title: string;
  source: Source;
  path: string;
  desc: string;
  topic: Topic;
  status?: 'outdated' | 'unverified';
  meta?: string; // "Council decision 2023-114 · Municipal council"
  updated: string;
  body: string[];
  documents?: { type: string; title: string; meta: string }[];
  history?: { date: string; text: string }[];
  warning?: { title: string; text: string; linkTo?: string; linkLabel?: string };
}

export const DOCS: Doc[] = [
  {
    id: 'apply-parking-permit',
    title: 'Apply for or renew a resident parking permit',
    source: SRC.web,
    path: 'denhaag.nl › parkeren › parkeervergunning-aanvragen',
    desc: 'Do you live in a paid parking zone? With a parking permit you do not have to pay for parking every time.',
    topic: 'Parking',
    updated: '2 January 2026',
    body: [
      'Residents of a paid parking zone can apply for a resident parking permit online with DigiD. The car must be registered in the resident’s own name, or the resident must show a lease or company car contract.',
      'One permit per address is issued directly. Since 1 January 2026 a second permit at the same address goes on a waiting list.',
    ],
    documents: [
      { type: 'PDF', title: 'Parking regulation Den Haag 2026', meta: '18 pages · PDF · 2 January 2026' },
      { type: 'WEB', title: 'Online application form', meta: 'denhaag.nl · DigiD required' },
    ],
    history: [
      { date: '2 January 2026', text: 'Second permit now goes on a waiting list.' },
      { date: '14 March 2023', text: 'Rivierenbuurt added as paid parking zone.' },
    ],
  },
  {
    id: 'handling-parking-application',
    title: 'Handling a parking permit application',
    source: SRC.kb,
    path: 'KCC work instruction § 3.1',
    desc: 'Which checks to do before you send the caller to the online form.',
    topic: 'Parking',
    updated: '12 August 2026',
    body: [
      'Check three things before sending the caller to the online form: is the address in a paid parking zone, is the caller registered at that address, and whose name is the licence plate in.',
      'If one of the three is not right yet, the online form will refuse the application. Explain what is missing first.',
    ],
    documents: [{ type: 'DOC', title: 'KCC work instruction Parking', meta: '6 pages · Kennisbank · 12 August 2026' }],
    history: [{ date: '12 August 2026', text: 'Check for lease cars added.' }],
  },
  {
    id: 'parking-permit-cost',
    title: 'What a resident parking permit costs',
    source: SRC.web,
    path: 'denhaag.nl › parkeren › kosten-parkeervergunning',
    desc: 'Rates per zone, per year and per quarter, and what a second permit costs.',
    topic: 'Parking',
    updated: '2 January 2026',
    body: [
      'The price depends on the parking zone. Most zones are billed per quarter; you can stop the permit at the end of every quarter.',
      'A second permit at the same address costs more than the first and is only issued from the waiting list.',
    ],
    documents: [{ type: 'PDF', title: 'Parking rates 2026', meta: '2 pages · PDF · 2 January 2026' }],
  },
  {
    id: 'paid-parking-zones',
    title: 'Where the paid parking zones are',
    source: SRC.gis,
    path: 'WebGIS › Parkeren',
    desc: 'Shows which streets are in a paid parking zone, and where the charging points are.',
    topic: 'Parking',
    updated: '11 October 2026',
    body: ['An interactive map of all paid parking zones, their hours, and the public charging points in each zone.'],
    documents: [{ type: 'MAP', title: 'WebGIS layer: parking zones', meta: 'Updated weekly · 11 October 2026' }],
  },
  {
    id: 'rivierenbuurt',
    title: 'Paid parking introduced in Rivierenbuurt',
    source: SRC.kb,
    path: 'Council decision 2023-114 · decided on 14 March 2023',
    desc: 'From 1 July 2023 residents need a parking permit to park in Rivierenbuurt. Visitors pay per hour.',
    topic: 'Parking',
    meta: 'Council decision 2023-114 · decided on 14 March 2023 · Municipal council',
    updated: '14 March 2023',
    body: [
      'From 1 July 2023 residents need a parking permit to park in Rivierenbuurt. Visitors pay per hour, every day between 09:00 and 24:00. One permit per address is issued directly; a second permit goes on a waiting list.',
      'The zone covers the streets between Hoefkade, Parallelweg and the Laakhaven. Businesses apply through a separate business permit.',
    ],
    documents: [
      { type: 'PDF', title: 'Council decision 2023-114', meta: '4 pages · PDF · 14 March 2023' },
      { type: 'PDF', title: 'Parking pressure study Rivierenbuurt 2022', meta: '12 pages · PDF · 14 June 2022' },
      { type: 'PDF', title: 'Map of the new zone', meta: '1 page · PDF · 14 March 2023' },
    ],
    history: [
      { date: '14 March 2023', text: 'Decided by the municipal council.' },
      { date: '14 June 2022', text: 'Parking pressure study published.' },
    ],
  },
  {
    id: 'visitor-pass',
    title: 'Visitor parking pass',
    source: SRC.web,
    path: 'denhaag.nl › parkeren › bezoekersparkeren',
    desc: 'What residents use when guests come over. Guests park at a reduced hourly rate.',
    topic: 'Parking',
    updated: '2 January 2026',
    body: ['Residents in a paid parking zone get a visitor budget. Guests are signed in with the app or the website and pay a reduced hourly rate.'],
  },
  {
    id: 'object-parking-fine',
    title: 'Objecting to a parking fine',
    source: SRC.web,
    path: 'denhaag.nl › parkeren › bezwaar-naheffing',
    desc: 'How to object to a parking fine within 6 weeks.',
    topic: 'Parking',
    updated: '19 May 2026',
    body: ['An objection to a parking fine (naheffingsaanslag) must be made within 6 weeks of the date on the fine. It can be done online with DigiD.'],
  },
  {
    id: 'disabled-parking',
    title: 'Disabled parking card and space',
    source: SRC.web,
    path: 'denhaag.nl › parkeren › gehandicapten',
    desc: 'Dedicated spots and zone for disabled parking.',
    topic: 'Parking',
    updated: '3 February 2026',
    body: ['With a disabled parking card you may park in disabled spaces. A personal disabled parking space near the home can be requested separately.'],
  },
  {
    id: 'teams-parking-spaces',
    title: 'Parking spaces in Den Haag',
    source: SRC.teams,
    path: 'MS Teams › KCC Parkeren channel · posted by a colleague',
    desc: 'All marked parking spaces with their coordinates and type. Not verified.',
    topic: 'Parking',
    status: 'unverified',
    updated: 'Synced yesterday',
    body: [
      'All marked parking spaces in Den Haag with their coordinates, the type of space, and whether it is reserved for permit holders or charging.',
      'The file is rebuilt every week from the street inventory. Spaces that changed in the last week may not be in it yet.',
    ],
    documents: [{ type: 'CSV', title: 'parkeerplaatsen.csv', meta: 'CSV · 1.2 MB · updated 11 October 2026' }],
    warning: {
      title: 'You cannot derive rights from this data',
      text: 'This file was shared by a colleague and has not been checked.',
      linkTo: '/result/apply-parking-permit',
      linkLabel: 'The official answer is on the parking permit page',
    },
  },
  {
    id: 'parking-rates-2025',
    title: 'Parking rates 2025',
    source: SRC.web,
    path: 'denhaag.nl › archief › parkeertarieven-2025',
    desc: 'Old rates per zone. Replaced by the rates for 2026.',
    topic: 'Parking',
    status: 'outdated',
    updated: '3 January 2025',
    body: ['These were the rates in 2025. They have been replaced.'],
    warning: {
      title: 'Outdated: replaced on 2 January 2026',
      text: 'Do not give these rates to a caller.',
      linkTo: '/result/parking-permit-cost',
      linkLabel: 'See what a permit costs now',
    },
  },
  {
    id: 'charging-points',
    title: 'Public charging points per zone',
    source: SRC.gis,
    path: 'WebGIS › Mobiliteit › Laadpalen',
    desc: 'Traffic, charging points and parking pressure per neighbourhood.',
    topic: 'Mobility',
    status: 'unverified',
    updated: '11 October 2026',
    body: ['Shows where public charging points are and how busy parking is per neighbourhood.'],
  },
  {
    id: 'dormer',
    title: 'Dormer: when do you need a permit?',
    source: SRC.web,
    path: 'denhaag.nl › building › dormer',
    desc: 'A dormer on the rear roof is often permit-free. On the front roof you always need a permit.',
    topic: 'Building',
    updated: '12 August 2026',
    body: [
      'A dormer on the rear roof is permit-free (vergunningsvrij) when it is no higher than 1.75 m, stays at least 0.5 m from both side edges and at least 0.5 m below the ridge.',
      'A dormer on the front roof, or on a listed monument, always needs an environmental permit.',
    ],
    documents: [{ type: 'PDF', title: 'Environmental Permit Handbook § 4.2', meta: '3 pages · Kennisbank · 12 August 2026' }],
  },
  {
    id: 'events-permit',
    title: 'Organising an event: which permits do you need?',
    source: SRC.web,
    path: 'denhaag.nl › evenementen › vergunning',
    desc: 'For a street party, a festival or a market you apply at least 8 weeks in advance.',
    topic: 'Events',
    updated: '4 July 2026',
    body: ['Small street parties need a notification; bigger events need an event permit. Apply at least 8 weeks in advance.'],
  },
  {
    id: 'terrace-permit',
    title: 'Terrace permit for a café or restaurant',
    source: SRC.web,
    path: 'denhaag.nl › ondernemen › terrasvergunning',
    desc: 'A terrace on public ground needs a permit, with a drawing of the layout.',
    topic: 'Business',
    updated: '4 July 2026',
    body: ['A terrace on public ground needs a terrace permit. Send a drawing with the size and layout of the terrace.'],
  },
  {
    id: 'environmental-permit',
    title: 'Environmental permit (omgevingsvergunning)',
    source: SRC.web,
    path: 'denhaag.nl › bouwen › omgevingsvergunning',
    desc: 'For building, renovating or demolishing. Apply through the Omgevingsloket.',
    topic: 'Building',
    updated: '12 August 2026',
    body: ['Most building work that is not permit-free needs an environmental permit. The application goes through the national Omgevingsloket.'],
  },
  // Housing
  {
    id: 'kamerbewoning',
    title: 'Kamerbewoning: renting out a room in your own home',
    source: SRC.web,
    path: 'denhaag.nl › wonen › kamerbewoning',
    desc: 'When you may rent out a room without a permit.',
    topic: 'Housing',
    updated: '4 July 2026',
    body: ['An owner who lives in the home may rent out one room to one person without a permit. For more rooms or tenants, a conversion permit is needed.'],
  },
  {
    id: 'conversion-permit',
    title: 'Conversion permit for room rental (omzettingsvergunning)',
    source: SRC.web,
    path: 'denhaag.nl › wonen › omzettingsvergunning',
    desc: 'Converting a home into rooms for several tenants.',
    topic: 'Housing',
    updated: '4 July 2026',
    body: ['To rent out a home as separate rooms to several tenants, the owner needs a conversion permit (omzettingsvergunning).'],
  },
  {
    id: 'tourist-rental',
    title: 'Renting a room to tourists',
    source: SRC.web,
    path: 'denhaag.nl › wonen › toeristische-verhuur',
    desc: 'Registration and rules for short stays for tourists.',
    topic: 'Housing',
    updated: '4 July 2026',
    body: ['Renting to tourists needs a registration number and is allowed for a limited number of nights per year.'],
  },
  {
    id: 'room-rental-kb',
    title: 'Handling questions about room rental',
    source: SRC.kb,
    path: 'KCC work instruction · Housing',
    desc: 'Which questions to ask before passing the question on.',
    topic: 'Housing',
    updated: '12 August 2026',
    body: ['Ask who lives in the home, how many tenants there will be, and whether it is for a person or a business. Age, income and nationality do not matter.'],
  },
  {
    id: 'register-tenant',
    title: 'Registering a tenant at an address',
    source: SRC.web,
    path: 'denhaag.nl › verhuizen › inschrijven',
    desc: 'Shows how to register an address for a new tenant.',
    topic: 'Housing',
    updated: '4 July 2026',
    body: ['A new tenant registers at the address within 5 days after moving in, online with DigiD or at a city office.'],
  },
  {
    id: 'housing-permit',
    title: 'Housing permit (huisvestingsvergunning)',
    source: SRC.web,
    path: 'denhaag.nl › wonen › huisvestingsvergunning',
    desc: 'Which rental homes need a permit.',
    topic: 'Housing',
    updated: '2 January 2026',
    body: ['Rental homes with a basic rent up to €1,228.07 per month need a housing permit. Above that rent, no permit is needed.'],
  },
  {
    id: 'rent-benefit',
    title: 'Rent benefit (huurtoeslag)',
    source: SRC.ext,
    path: 'Dienst Toeslagen',
    desc: 'Help with the rent for people on a low income. Not through the municipality.',
    topic: 'Housing',
    updated: '2 January 2026',
    body: ['Rent benefit is arranged by Dienst Toeslagen, not by the municipality.'],
  },
  {
    id: 'home-seeker',
    title: 'Registering as a home seeker',
    source: SRC.ext,
    path: 'Woonnet Haaglanden',
    desc: 'Register to respond to social rental homes.',
    topic: 'Housing',
    updated: '2 January 2026',
    body: ['To respond to social rental homes, people register with Woonnet Haaglanden.'],
  },
  {
    id: 'housing-permit-kb',
    title: 'Handling questions about the housing permit',
    source: SRC.kb,
    path: 'KCC work instruction · Housing',
    desc: 'Which details you need to answer the question.',
    topic: 'Housing',
    updated: '12 August 2026',
    body: ['You only need the basic rent and whether the caller is allowed to live in the Netherlands. Work, health and nationality are not asked.'],
  },
  {
    id: 'objection-time',
    title: 'How long an objection takes',
    source: SRC.kb,
    path: 'KCC work instruction · Objections § 2',
    desc: 'The municipality decides within 6 weeks, or 12 weeks when an advisory committee is involved.',
    topic: 'Objections',
    updated: '19 May 2026',
    body: ['The municipality decides on an objection within 6 weeks. When an independent advisory committee hears the case, this is 12 weeks. Both can be extended once by 6 weeks.'],
  },
];

export const docById = (id: string) => DOCS.find((d) => d.id === id);

/* ---------------------------------------------------------------------------
   Direct answers
   ------------------------------------------------------------------------ */
export interface Related { q: string; to: string; hint?: string }

export interface Answer {
  id: string;
  crumb: string;
  official: { headline: string; body: string; conditions?: string[] };
  simple: { headline: string; body: string };
  source: { source: Source; ref: string; team: string };
  updated: string;
  current: string;
  procedureId: string;
  related: Related[];
  ruleChange?: { title: string; text: string; by: string };
  conflict?: {
    title: string;
    rows: { source: Source; value: string; updated: string; note: string; docId?: string }[];
    script: string;
  };
}

export const ANSWERS: Record<string, Answer> = {
  dormer: {
    id: 'dormer',
    crumb: 'dormer permit',
    official: {
      headline: 'A dormer on the rear roof does not need a permit, as long as it meets every condition in § 4.2.',
      body: 'Environmental Act, Annex II, Article 2: a dormer on the rear roof surface is [[vergunningsvrij]], when the height does not exceed 1.75 m, the distance to both side edges is at least 0.5 m, and the distance below the ridge is at least 0.5 m. If one condition is not met, an environmental permit is required.',
      conditions: ['Height no more than 1.75 m', 'At least 0.5 m from both side edges of the roof', 'At least 0.5 m below the ridge'],
    },
    simple: {
      headline: 'You do not need a permit for a dormer on the back of the roof, as long as it is not too big.',
      body: 'It must not be higher than 1.75 m. It must stay at least 0.5 m from the sides of the roof and 0.5 m below the top of the roof. If it is bigger than that, you do need a permit.',
    },
    source: { source: SRC.kb, ref: 'Environmental Permit Handbook § 4.2', team: 'Permits team' },
    updated: '12 August 2026',
    current: 'Still current',
    procedureId: 'dormer',
    related: [
      { q: 'What are the conditions exactly?', to: 'how high can a dormer be' },
      { q: 'What if the house is a listed monument?', to: 'environmental permit', hint: 'most looked at next' },
      { q: 'What does it cost if a permit is needed?', to: 'environmental permit' },
    ],
  },
  'dormer-height': {
    id: 'dormer-height',
    crumb: 'dormer height',
    official: {
      headline: 'A dormer on the rear roof does not need a permit, as long as it meets every condition.',
      body: 'The height may not exceed 1.75 m and it must be at least 0.5 m from the side edges and the ridge.',
    },
    simple: {
      headline: 'No permit is needed for a dormer at the back, if it is not too big.',
      body: 'It can be up to 1.75 m high. It must stay 0.5 m away from the sides and the top of the roof.',
    },
    source: { source: SRC.kb, ref: 'Environmental Permit Handbook § 4.2', team: 'Permits team' },
    updated: '12 August 2026',
    current: 'Newest version shown',
    procedureId: 'dormer',
    related: [
      { q: 'What are the conditions exactly?', to: 'can I put a dormer on the back of my roof?' },
      { q: 'What if the house is a listed monument?', to: 'environmental permit' },
      { q: 'What does it cost if a permit is needed?', to: 'environmental permit' },
    ],
    conflict: {
      title: 'Two sources disagree about the maximum height',
      rows: [
        { source: SRC.kb, value: 'max 1.75 m', updated: 'updated 12 Aug 2026', note: 'shown above' },
        { source: SRC.web, value: 'max 1.50 m', updated: 'updated 3 Mar 2024', note: 'Open this version', docId: 'dormer' },
      ],
      script:
        '“The rules for the height are being checked right now. The newest rule says up to 1.75 metres. I will report this, and we will confirm it with you. Before you build, check it with the permits team.”',
    },
  },
  'second-car': {
    id: 'second-car',
    crumb: 'second car permit',
    official: {
      headline: 'A second parking permit is no longer given directly. Since 1 January 2026 it goes on a waiting list.',
      body: 'Article 4.3 Parking regulation: per address one permit is issued directly. An application for each further permit at the same address is placed on the waiting list for the zone.',
    },
    simple: {
      headline: 'You cannot get a second parking permit right away. You go on a waiting list.',
      body: 'Since 1 January 2026 every address gets one permit straight away. For a second car you have to wait until it is your turn.',
    },
    source: { source: SRC.kb, ref: 'KCC work instruction Parking § 3.4', team: 'Parking team' },
    updated: '2 January 2026',
    current: 'Newest version shown',
    procedureId: 'apply-parking-permit',
    related: [
      { q: 'How long is the waiting list?', to: 'parking permit' },
      { q: 'What does a second permit cost?', to: 'parking permit', hint: 'most looked at next' },
      { q: 'Can a visitor pass be used instead?', to: 'visitor parking pass' },
    ],
    ruleChange: {
      title: 'This rule changed on 1 January 2026',
      text: 'Before that date a second permit was given directly. An application made before 1 January 2026 is still handled with the old rule.',
      by: 'Added by knowledge officer Susana · 2 Jan 2026',
    },
  },
  objection: {
    id: 'objection',
    crumb: 'objection',
    official: {
      headline: 'The municipality decides on an objection within 6 weeks, or 12 weeks with an advisory committee.',
      body: 'General Administrative Law Act, Article 7:10: the decision period is 6 weeks, or 12 weeks when an advisory committee is involved. The period can be extended once by 6 weeks; the caller gets a letter when that happens.',
    },
    simple: {
      headline: 'An objection usually takes 6 weeks. Sometimes 12 weeks.',
      body: 'If a committee looks at the objection, it takes 12 weeks. The municipality can ask for 6 extra weeks once. The caller then gets a letter.',
    },
    source: { source: SRC.kb, ref: 'KCC work instruction Objections § 2', team: 'Legal team' },
    updated: '19 May 2026',
    current: 'Still current',
    procedureId: 'objection-time',
    related: [
      { q: 'How do I object to a parking fine?', to: 'objecting to a parking fine' },
      { q: 'Can I see the status of my objection?', to: 'objection status', hint: 'most looked at next' },
      { q: 'What if the deadline has passed?', to: 'objection deadline passed' },
    ],
  },
};

/* Terms that can be explained on hover/click */
export const TERMS: Record<string, { word: string; plain: string; also: string[]; others: string[] }> = {
  vergunningsvrij: {
    word: 'vergunningsvrij',
    plain: 'They do not have to apply for anything. They can just build it, as long as they stay inside the rules.',
    also: ['without a permit', 'can I just build that', 'no paperwork needed'],
    others: ['Rotterdam: vergunningvrij bouwen', 'Utrecht: bouwen zonder omgevingsvergunning'],
  },
};

/* ---------------------------------------------------------------------------
   Home
   ------------------------------------------------------------------------ */
export const SUGGESTIONS = [
  'can I put a dormer on the back of my roof?',
  'how long does an objection take?',
  'parking permit',
  'car sticker for my street',
  'permit',
  'thing you need to leave your car overnight',
  'rent out a room',
];

export const MOST_ASKED = [
  { q: 'Can a dormer be built without a permit?', to: 'can I put a dormer on the back of my roof?' },
  { q: 'Can a second car get a parking permit?', to: 'can a second car get a parking permit?' },
  { q: 'How long does an objection take?', to: 'how long does an objection take?' },
];

/* ---------------------------------------------------------------------------
   Topics (for broad words like "permit")
   ------------------------------------------------------------------------ */
export const TOPIC_INFO: Record<string, { desc: string; count: number }> = {
  Building: { desc: 'dormer, extension, demolition', count: 41 },
  Parking: { desc: 'permits, zones, fines, visitor pass', count: 23 },
  Business: { desc: 'terrace, opening hours, signs', count: 18 },
  Events: { desc: 'festivals, street parties, markets', count: 12 },
  Housing: { desc: 'room rental, housing permit, registering', count: 9 },
  Mobility: { desc: 'traffic, charging points, parking pressure', count: 1 },
  Objections: { desc: 'deadlines, fines, decisions', count: 4 },
};

export const ELSEWHERE_PARKING = [
  { label: 'Parking zones in Den Haag', to: '/result/paid-parking-zones' },
  { label: 'Visitor parking pass', to: '/result/visitor-pass' },
  { label: 'Objecting to a parking fine', to: '/result/object-parking-fine' },
];

export const OFTEN_PARKING: Related[] = [
  { q: 'What does a parking permit cost?', to: '/result/parking-permit-cost' },
  { q: 'Visitor parking pass', to: '/result/visitor-pass', hint: 'most looked at next' },
  { q: 'Waiting time in this zone', to: 'can a second car get a parking permit?' },
];

/* ---------------------------------------------------------------------------
   Abbreviations
   ------------------------------------------------------------------------ */
export interface Abbr {
  code: string;
  dept: string;
  full: string;
  en?: string;
  plain?: string;
  example?: string;
  confirmed?: boolean;
}

export const ABBREVIATIONS: Abbr[] = [
  { code: 'AMZ', dept: 'Erfgoed', full: 'Archeologische Monumentenzorg', en: 'Archaeological heritage care', plain: 'The team that looks after archaeology in the ground before building starts.' },
  { code: 'BGT', dept: 'Geo-informatie', full: 'Basisregistratie Grootschalige Topografie', en: 'Large-scale topography register', plain: 'The detailed national map of streets, buildings, water and green.' },
  { code: 'CE', dept: 'Openbare ruimte', full: 'Conventionele Explosieven', en: 'Conventional explosives', plain: 'Old bombs and grenades from the war that may still be in the ground.' },
  { code: 'CJG', dept: 'Jeugd & Gezin', full: 'Centrum voor Jeugd en Gezin', en: 'Youth and family centre', plain: 'The place parents go with questions about raising children.' },
  { code: 'CVDH', dept: 'Vastgoed', full: 'Centrale vastgoedorganisatie Den Haag', en: 'Central real-estate organisation', plain: 'Manages the buildings the municipality owns.', confirmed: false },
  { code: 'HGA', dept: 'Archief', full: 'Haags Gemeentearchief', en: 'The Hague municipal archive', plain: 'Where old records of the city are kept and can be looked up.' },
  { code: 'IMGeo', dept: 'Geo-informatie', full: 'Informatiemodel Geografie', en: 'Geography information model', plain: 'The standard used to store map data.' },
  { code: 'NAP', dept: 'Geo-informatie', full: 'Normaal Amsterdams Peil', en: 'Amsterdam ordnance datum', plain: 'The reference height used for all heights in the Netherlands.' },
  { code: 'SGH', dept: 'Groen', full: 'Stedelijke Groene Hoofdstructuur', en: 'Urban green network', plain: 'The protected network of parks and green routes in the city.' },
  { code: 'SVH', dept: 'Wonen', full: 'Woningcorporatie of samenwerkingsverband (niet bevestigd)', en: 'Housing association or partnership', plain: 'Meaning not confirmed yet. Ask the housing team.', confirmed: false },
  {
    code: 'VTH',
    dept: 'Vergunningen',
    full: 'Vergunningverlening, Toezicht en Handhaving',
    en: 'Permits, supervision and enforcement',
    plain: 'The team and the process that grant permits, check that people follow the rules, and act when they don’t.',
    example: '“Melding over een verbouwing zonder vergunning: zet door naar VTH.”',
  },
  { code: 'Wmo', dept: 'Zorg & Welzijn', full: 'Wet maatschappelijke ondersteuning', en: 'Social Support Act', plain: 'The law that lets the municipality help people live at home, for example with care or aids.' },
];

/* ---------------------------------------------------------------------------
   Reports
   ------------------------------------------------------------------------ */
export const REPORT_STEPS = ['Submitted', 'Knowledge officers', 'Department', 'Changed'] as const;

export interface Report {
  id: number;
  title: string;
  sent: string;
  step: number; // index of current step (0..3); 3 = done
  who: string;
  query?: string;
}

export const SEED_REPORTS: Report[] = [
  { id: 2481, title: 'Dormer height: Kennisbank and denhaag.nl disagree', sent: 'sent today 15:42', step: 1, who: 'With the knowledge officers · usually answered within 2 working days', query: 'how high can a dormer be' },
  { id: 2417, title: 'Nothing written down about a bike shed in the front garden', sent: 'sent 3 Nov', step: 2, who: 'With the Permits team · Team Bouwen, ext. 4310' },
  { id: 2390, title: 'Parking rates page still showed 2025 prices', sent: 'sent 28 Oct', step: 3, who: 'Changed by the Parking team on 30 Oct · thank you' },
];
