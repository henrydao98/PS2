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

export type Topic =
  | 'Building'
  | 'Parking'
  | 'Business'
  | 'Events'
  | 'Housing'
  | 'Mobility'
  | 'Objections'
  | 'Trees'
  | 'Care'
  | 'Household waste'
  | 'Bulky waste'
  | 'Garden waste'
  | 'Hazardous waste'
  | 'Drop-off points'
  | 'Safety'
  | 'Neighbourhoods'
  | 'City Hall'
  | 'Work'
  | 'Leisure'
  | 'Health'
  | 'Heritage'
  | 'Soil';

/** A map shown with a document ("Data detail"): which WebGIS layers, where. */
export interface DocMap {
  layers: string[];
  center: [number, number];
  zoom: number;
  caption: string;
  pin?: string;
}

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
  map?: DocMap;
  /** Questions this page does not answer yet — used to nudge a report (research T5). */
  missing?: string;
}

/** Example address used in the demo (Statenkwartier, a protected cityscape with protected tree rows). */
/* Statenlaan 84 is the caller's address in the EXPO script; the coordinates are its PDOK centroid. */
export const EXAMPLE_ADDRESS = { label: 'Statenlaan 84', lngLat: [4.27399, 52.09337] as [number, number] };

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
    map: { layers: ['parking-permit', 'parking-paid'], center: [4.305, 52.08], zoom: 12.6, caption: 'Parking permit areas (solid) and paid parking areas for visitors (dashed). Click an area for its hours.' },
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
  /* ---- Trees (scenario 1) ------------------------------------------------ */
  {
    id: 'tree-felling',
    title: 'Cutting down a tree: when do you need a permit? (kapvergunning)',
    source: SRC.web,
    path: 'denhaag.nl › bomen › kapvergunning',
    desc: 'A tree with a trunk of 20 cm or more always needs a permit. In a protected area this starts at 10 cm. After felling there is usually a duty to replant.',
    topic: 'Trees',
    updated: '14 March 2026',
    body: [
      'Since 1 January 2024 the tree rules are part of the omgevingsplan (Environment Act). You need an environmental permit for felling (kapvergunning) for any tree with a trunk of 20 cm or more, measured at 1.30 m above the ground. This applies in front and back gardens.',
      'In a protected area — a protected cityscape, the urban green network (SGH) or along the main tree structure (hoofdboomstructuur) — the permit is needed from 10 cm. The WebGIS shows whether an address is in such an area.',
      'A permit usually comes with a duty to replant (herplantplicht): a new tree must be planted within 12 months, in the same garden or nearby. Only the owner of the land can apply. A tenant asks the owner first.',
      'Is the tree a danger right now? Then the owner may remove it straight away and must report it within 5 working days, with photos.',
    ],
    documents: [
      { type: 'PDF', title: 'Omgevingsplan Den Haag · chapter 8 Trees', meta: '14 pages · PDF · 1 January 2024' },
      { type: 'WEB', title: 'Online application: Omgevingsloket', meta: 'omgevingsloket.nl · DigiD required' },
      { type: 'MAP', title: 'WebGIS layer: protected trees and green', meta: 'Updated monthly · 2 November 2026' },
    ],
    history: [
      { date: '14 March 2026', text: 'Text about dangerous trees added.' },
      { date: '1 January 2024', text: 'Environment Act: tree rules moved from the Bomenverordening to the omgevingsplan. Back gardens no longer free up to 30 cm.' },
      { date: '12 June 2019', text: 'Bomenverordening 2019 adopted.' },
    ],
    map: { layers: ['trees', 'green', 'cityscapes'], center: [4.2735, 52.0925], zoom: 15.2, pin: 'Statenlaan 84', caption: 'Protected trees (main tree structure, dark green), the urban green network (light green) and protected cityscapes (hatched) around Statenlaan 84.' },
  },
  {
    id: 'tree-felling-2023',
    title: 'Cutting down a tree before 1 January 2024 (Bomenverordening)',
    source: SRC.web,
    path: 'denhaag.nl › archief › bomenverordening-2019',
    desc: 'Earlier version. A tree in a back garden outside a protected area was free up to a trunk of 30 cm.',
    topic: 'Trees',
    status: 'outdated',
    updated: '12 June 2019',
    body: [
      'Under the Bomenverordening 2019 a permit was needed for trees with a trunk of 20 cm or more in front gardens and public space. In back gardens outside a protected area the limit was 30 cm.',
      'There was no fixed duty to replant; the municipality could add it as a condition.',
      'Applications made before 1 January 2024 are still handled under these rules.',
    ],
    warning: {
      title: 'Earlier version: replaced on 1 January 2024',
      text: 'Only use this for applications made before 1 January 2024.',
      linkTo: '/result/tree-felling',
      linkLabel: 'See the current rules',
    },
  },
  {
    id: 'protected-trees-map',
    title: 'Where the protected trees are (hoofdboomstructuur)',
    source: SRC.gis,
    path: 'WebGIS › Groen › Hoofdboomstructuur',
    desc: 'The main tree structure, the urban green network and protected cityscapes. Shows if an address is in a protected area.',
    topic: 'Trees',
    updated: '2 November 2026',
    body: ['The map shows the rows of trees that belong to the main tree structure of the city, the parks and green areas of the urban green network (SGH), and the protected cityscapes. Inside these areas the stricter tree rules apply.'],
    documents: [{ type: 'MAP', title: 'WebGIS layer: protected trees', meta: 'Gemeente Den Haag open data · 374 tree rows' }],
    map: { layers: ['trees', 'green', 'cityscapes'], center: [4.29, 52.085], zoom: 13.2, caption: 'All 374 protected tree rows, the green network and the protected cityscapes.' },
  },
  {
    id: 'tree-kb',
    title: 'Handling a question about cutting down a tree',
    source: SRC.kb,
    path: 'KCC work instruction · Green § 4',
    desc: 'Ask four things: the address, front or back garden, how thick the trunk is, and who owns the land.',
    topic: 'Trees',
    updated: '9 September 2026',
    body: [
      'Ask for the address and check it in the WebGIS: is it in a protected cityscape, the green network or along the main tree structure? Then ask if the tree is in the front or back garden, how thick the trunk is at 1.30 m, and whether the caller owns the land.',
      'Tip: callers rarely know the diameter. Ask them to measure around the trunk: 63 cm around is about 20 cm thick.',
    ],
  },
  {
    id: 'replanting',
    title: 'Duty to replant after felling (herplantplicht)',
    source: SRC.web,
    path: 'denhaag.nl › bomen › herplanten',
    desc: 'A new tree within 12 months, in the same place or nearby. What counts as a new tree.',
    topic: 'Trees',
    updated: '14 March 2026',
    body: ['When the permit says so, a new tree must be planted within 12 months. It must be at least 2.5 m high when planted. If there is no room, the owner pays into the green fund instead.'],
  },
  {
    id: 'tree-roots-tiles',
    title: 'Roots of a street tree lifting the pavement',
    source: SRC.web,
    path: 'denhaag.nl › melden › openbare-ruimte',
    desc: 'Is it a tree in the street, not in the garden? Report it in the MijnDenHaag app. The municipality fixes it.',
    topic: 'Trees',
    updated: '4 July 2026',
    body: ['Trees in the street belong to the municipality. Report lifted tiles or roots through the MijnDenHaag app or on denhaag.nl. The caller must not cut roots of a street tree themselves.'],
  },

  /* ---- Waste (scenario 2) ------------------------------------------------- */
  {
    id: 'bulky-pickup',
    title: 'Book a bulky waste pickup (grofvuil ophalen)',
    source: SRC.web,
    path: 'denhaag.nl › afval › grofvuil-laten-ophalen',
    desc: 'Book online or call 14070. Pickup is free, up to 2 m³ each time, on the fixed day for your area.',
    topic: 'Bulky waste',
    updated: '3 November 2026',
    body: [
      'Residents book a bulky waste pickup online with DigiD, or by phone on 14070. The pickup is free, up to 2 m³ each time, and happens on the fixed pickup day for the collection area. Put the waste outside before 07:30 on that day, not the evening before.',
      'What can go: furniture (sofa, chairs, tables, cupboards), mattresses and bed bases, carpet and rugs, bicycles, garden furniture, and wood in pieces no longer than 1.5 m.',
      'At the end of the month it is often busy because many people move. The first free day can then be 2 to 3 weeks away. Bringing it to a drop-off point is always possible.',
    ],
    documents: [
      { type: 'WEB', title: 'Online booking form', meta: 'denhaag.nl · DigiD required' },
      { type: 'MAP', title: 'WebGIS layer: collection areas and pickup days', meta: 'Updated monthly' },
    ],
    history: [{ date: '3 November 2026', text: 'Maximum per pickup changed from 3 m³ to 2 m³.' }],
    map: { layers: ['waste-areas', 'dropoff'], center: [4.3, 52.07], zoom: 11.6, caption: 'Collection areas with their pickup day, and the 3 drop-off points.' },
    missing: 'Fridges, freezers and other electrical appliances are not mentioned on this page.',
  },
  {
    id: 'bulky-dropoff',
    title: 'Bring bulky waste to a drop-off point (afvalbrengstation)',
    source: SRC.web,
    path: 'denhaag.nl › afval › afvalbrengstations',
    desc: 'Free for residents with a Den Haag ID. Three drop-off points, open Monday to Saturday.',
    topic: 'Drop-off points',
    updated: '3 November 2026',
    body: ['Residents can bring bulky waste for free to one of the three drop-off points. Bring ID and proof of address. A van is allowed; a trailer longer than 3 m is not.'],
    map: { layers: ['dropoff'], center: [4.29, 52.06], zoom: 12, caption: 'The three drop-off points (afvalbrengstations) of Den Haag.' },
  },
  {
    id: 'dropoff-points',
    title: 'Where the waste drop-off points are',
    source: SRC.gis,
    path: 'WebGIS › Afval › Afvalbrengstations',
    desc: 'De Werf, Uitenhagestraat and Binckhorst, with opening hours.',
    topic: 'Drop-off points',
    updated: '11 October 2026',
    body: ['The map shows the three drop-off points with their opening hours and how to get there.'],
    map: { layers: ['dropoff', 'waste-areas'], center: [4.29, 52.06], zoom: 12, caption: 'Drop-off points and collection areas.' },
  },
  {
    id: 'bulky-kb',
    title: 'Handling a bulky waste question',
    source: SRC.kb,
    path: 'KCC work instruction · Waste § 2',
    desc: 'Book in the system while the caller is on the line. Check the collection area first.',
    topic: 'Bulky waste',
    updated: '3 November 2026',
    body: ['Look up the collection area of the address, then book the pickup in the system while the caller is on the line. Tell the caller the day and the 07:30 rule. A clearance after a move or death is still a normal pickup; for more than 2 m³ book twice.'],
  },
  {
    id: 'household-waste',
    title: 'Household waste and collection days (huisvuil)',
    source: SRC.web,
    path: 'denhaag.nl › afval › ophaaldagen',
    desc: 'Wheelie bins or underground containers, depending on the street. See the day for your address.',
    topic: 'Household waste',
    updated: '3 November 2026',
    body: ['In most streets residual waste goes in a wheelie bin (minicontainer) that is emptied every week. In the centre, Laak and Escamp many streets use underground containers.'],
    map: { layers: ['waste-areas'], center: [4.3, 52.07], zoom: 11.6, caption: 'Collection areas and how residual waste is collected.' },
  },
  {
    id: 'waste-fine',
    title: 'Fine for putting waste out at the wrong time',
    source: SRC.web,
    path: 'denhaag.nl › afval › boetes',
    desc: 'Bags next to a container or bulky waste outside without a booking can be fined.',
    topic: 'Household waste',
    updated: '19 May 2026',
    body: ['Waste next to a container, or bulky waste on the street without a booking, can lead to a fine. The caller can object within 6 weeks.'],
  },
  {
    id: 'garden-waste',
    title: 'Garden waste (groenafval)',
    source: SRC.web,
    path: 'denhaag.nl › afval › groenafval',
    desc: 'Small amounts in the green bin. Branches and large amounts to a drop-off point.',
    topic: 'Garden waste',
    updated: '4 July 2026',
    body: ['Leaves and small garden waste go in the green bin where there is one. Branches and large amounts go to a drop-off point. A cut-down tree is bulky garden waste.'],
  },
  {
    id: 'hazardous-waste',
    title: 'Small hazardous waste (klein chemisch afval)',
    source: SRC.web,
    path: 'denhaag.nl › afval › klein-chemisch-afval',
    desc: 'Paint, batteries, chemicals: only at a drop-off point, never with the bulky waste.',
    topic: 'Hazardous waste',
    updated: '4 July 2026',
    body: ['Paint, batteries, medicines and cleaning chemicals are hazardous waste. Bring them to a drop-off point in their own packaging.'],
  },
  {
    id: 'house-clearance',
    title: 'Clearing a home: second-hand shops and house clearance',
    source: SRC.ext,
    path: 'Kringloop Den Haag · Stichting Opruimhulp',
    desc: 'Good furniture can go to a second-hand shop that collects it for free. Not the municipality.',
    topic: 'Bulky waste',
    updated: '2 January 2026',
    body: ['Second-hand shops (kringloopwinkels) collect usable furniture for free. For a full clearance there are paid house clearance companies. This is not arranged by the municipality.'],
  },

  /* ---- Care (scenario 3) -------------------------------------------------- */
  {
    id: 'wmo-support',
    title: 'Support at home through the Wmo',
    source: SRC.web,
    path: 'denhaag.nl › zorg › wmo',
    desc: 'Help to keep living at home: stairlift, home adjustments, household help, transport.',
    topic: 'Care',
    updated: '6 October 2026',
    body: [
      'Through the Social Support Act (Wmo) the municipality helps people who can no longer manage at home by themselves. Examples are a stairlift or other home adjustment, help in the household, a wheelchair or transport.',
      'It starts with a report (melding) by phone or online. Within 6 weeks a Wmo consultant talks with the person, often at home: the kitchen-table talk (keukentafelgesprek). Family may join. Then the municipality decides.',
      'For most support a monthly personal contribution (eigen bijdrage) is charged by the CAK.',
    ],
    documents: [
      { type: 'WEB', title: 'Report a Wmo request online', meta: 'denhaag.nl · DigiD or by phone 14070' },
      { type: 'PDF', title: 'Verordening maatschappelijke ondersteuning Den Haag 2026', meta: '22 pages · PDF · 1 January 2026' },
    ],
    history: [{ date: '1 January 2026', text: 'New ordinance; personal contribution raised to €21.80.' }],
  },
  {
    id: 'wmo-kb',
    title: 'Handling a Wmo report (melding) by phone',
    source: SRC.kb,
    path: 'KCC work instruction · Zorg & Welzijn § 1',
    desc: 'Take the report on the phone. A family member may call for someone else.',
    topic: 'Care',
    updated: '6 October 2026',
    body: ['A child or other family member may make the report for someone else. Note the name, address and phone number of the person who needs help, and what is hard for them. The Wmo team calls back within 5 working days to plan the talk.'],
  },
  {
    id: 'wmo-contribution',
    title: 'Personal contribution for Wmo support (eigen bijdrage)',
    source: SRC.web,
    path: 'denhaag.nl › zorg › wmo › eigen-bijdrage',
    desc: 'A fixed amount per month, collected by the CAK. Not for everyone.',
    topic: 'Care',
    updated: '3 January 2024',
    body: ['For most Wmo support you pay a personal contribution of €20.60 per month. The CAK collects it. Some people pay nothing, for example with a low income and a home adjustment only.'],
  },
  {
    id: 'cak',
    title: 'Letters from the CAK',
    source: SRC.ext,
    path: 'CAK · hetcak.nl',
    desc: 'The CAK works out and collects the personal contribution. Questions about the letter go to the CAK.',
    topic: 'Care',
    updated: '2 January 2026',
    body: ['The CAK sends a letter with the amount and collects it every 4 weeks. Questions about the amount on the letter go to the CAK, not the municipality.'],
  },
  {
    id: 'stairlift',
    title: 'Stairlift and home adjustments (woonvoorziening)',
    source: SRC.web,
    path: 'denhaag.nl › zorg › wmo › woonvoorziening',
    desc: 'When a stairlift is possible, and when moving to a ground-floor home is advised instead.',
    topic: 'Care',
    updated: '6 October 2026',
    body: ['A stairlift is a home adjustment (woonvoorziening). Sometimes moving to a ground-floor home is the better solution; the consultant discusses this during the kitchen-table talk.'],
  },
  /* ---- Map examples: areas where a rule applies, places, zones, permits with a location ---- */
  {
    id: 'parking-norms',
    title: 'Parking norms for new buildings (Nota Parkeernormen)',
    source: SRC.web,
    path: 'denhaag.nl › bouwen › parkeernormen',
    desc: 'How many parking places a building plan must make per home: area A, B or C.',
    topic: 'Parking',
    updated: '2 June 2026',
    body: [
      'A new building or a change of use must have enough parking places on its own ground. The number per home is the parking norm. It is lowest in the centre (area A), higher in the inner ring (area B) and highest outside (area C).',
      'A project that cannot make enough places can ask for an exception, for example with shared cars or a garage subscription nearby.',
    ],
    map: { layers: ['parking-norms', 'garage'], center: [4.3, 52.07], zoom: 11.6, caption: 'Parking norm areas A, B and C (demo rule on real districts).' },
  },
  {
    id: 'parking-norm-kb',
    title: 'Handling a question about parking norms',
    source: SRC.kb,
    path: 'KCC work instruction · Building § 7',
    desc: 'Look up the norm area of the plan’s address. Questions about an exception go to the permits team.',
    topic: 'Parking',
    updated: '2 June 2026',
    body: ['Find the address of the building plan on the map and tell the caller the norm area. For an exception or a calculation, take the question and send it to the permits team.'],
  },
  {
    id: 'fireworks-zones',
    title: 'Fireworks-free zones (vuurwerkvrije zones)',
    source: SRC.web,
    path: 'denhaag.nl › veiligheid › vuurwerk',
    desc: 'No fireworks at any time in these zones, also not on New Year’s Eve. Fine: € 100.',
    topic: 'Safety',
    updated: '14 November 2026',
    body: [
      'In a fireworks-free zone nobody may set off fireworks, also not on 31 December. Outside the zones, consumer fireworks are allowed from 31 December 18:00 to 1 January 02:00.',
      'Enforcement officers check the zones on New Year’s Eve. The fine is € 100.',
    ],
    map: { layers: ['fireworks'], center: [4.29, 52.08], zoom: 11.6, caption: 'Fireworks-free zones (demo rule on real neighbourhoods).' },
  },
  {
    id: 'fireworks-nuisance',
    title: 'Report fireworks nuisance',
    source: SRC.web,
    path: 'denhaag.nl › melden › vuurwerkoverlast',
    desc: 'Report it online or on 14070. In an emergency: 112.',
    topic: 'Safety',
    updated: '14 November 2026',
    body: ['Residents report fireworks nuisance online or by phone. When people are in danger, they call 112.'],
  },
  {
    id: 'camera-areas',
    title: 'Camera surveillance in public space (cameratoezicht)',
    source: SRC.web,
    path: 'denhaag.nl › veiligheid › cameratoezicht',
    desc: 'The mayor decides where cameras watch. Signs show the area. Images are kept 28 days.',
    topic: 'Safety',
    updated: '9 September 2026',
    body: ['The mayor decides in which areas the municipality watches public space with cameras. Signs show where an area starts. The police watch the images live at busy times. Images are kept for 28 days, unless the police need them for an investigation.'],
    map: { layers: ['camera'], center: [4.3, 52.07], zoom: 11.8, caption: 'Camera surveillance areas (demo rule on real neighbourhoods).' },
  },
  {
    id: 'camera-images',
    title: 'Ask to see camera images of yourself',
    source: SRC.kb,
    path: 'KCC work instruction · Safety § 3',
    desc: 'A request under the privacy law (AVG). Send it within 28 days, with time and place.',
    topic: 'Safety',
    updated: '9 September 2026',
    body: ['Someone can ask to see images of themselves. They send a request with the date, time and place within 28 days. After 28 days the images are deleted.'],
  },
  {
    id: 'which-neighbourhood',
    title: 'Which neighbourhood and district an address is in',
    source: SRC.gis,
    path: 'WebGIS › Gebieden › Buurten',
    desc: '8 districts, 44 areas (wijken) and 114 neighbourhoods (buurten).',
    topic: 'Neighbourhoods',
    updated: '1 October 2026',
    body: ['The map shows the 8 districts (stadsdelen), the areas (wijken) and the neighbourhoods (buurten). Many services are arranged per district, for example the district office and the neighbourhood budget.'],
    map: { layers: ['neighbourhoods', 'districts'], center: [4.3, 52.07], zoom: 11.4, caption: 'Districts and neighbourhoods.' },
  },
  {
    id: 'neighbourhood-budget',
    title: 'Neighbourhood initiative budget (buurtbudget)',
    source: SRC.web,
    path: 'denhaag.nl › wonen › bewonersinitiatief',
    desc: 'Residents can ask up to € 5,000 for a plan in their own neighbourhood.',
    topic: 'Neighbourhoods',
    updated: '1 October 2026',
    body: ['Residents with a plan for their neighbourhood, like a street party or a green corner, can ask the district for up to € 5,000. The district office of their district handles the request.'],
  },
  {
    id: 'city-hall',
    title: 'City Hall (Stadhuis) at Spui 70',
    source: SRC.web,
    path: 'denhaag.nl › contact › stadhuis',
    desc: 'Passports, ID cards and registering, by appointment only. Open Monday to Friday.',
    topic: 'City Hall',
    updated: '20 October 2026',
    body: ['The central counter at City Hall works by appointment. Residents book online or call 14070. Bring an ID and, for a passport, a recent photo.'],
    map: { layers: ['townhall', 'office'], center: [4.3, 52.077], zoom: 12, caption: 'City Hall and the district offices.' },
  },
  {
    id: 'district-offices',
    title: 'District offices (stadsdeelkantoren)',
    source: SRC.gis,
    path: 'WebGIS › Voorzieningen › Stadsdeelkantoren',
    desc: 'One office in each of the 8 districts, with the same services as City Hall.',
    topic: 'City Hall',
    updated: '20 October 2026',
    body: ['Each district has its own office. Residents can go to any office, not only the one in their own district.'],
    map: { layers: ['office', 'districts'], center: [4.3, 52.07], zoom: 11.4, caption: 'The 8 district offices.' },
  },
  {
    id: 'werkplein',
    title: 'Work squares (werkpleinen): help with work and benefits',
    source: SRC.web,
    path: 'denhaag.nl › werk › werkplein',
    desc: 'Help finding a job, and questions about social assistance (bijstand). By appointment.',
    topic: 'Work',
    updated: '15 September 2026',
    body: ['At a work square residents get help finding work and with their benefit. Most visits are by appointment; the caller books through 14070.'],
    map: { layers: ['work'], center: [4.3, 52.07], zoom: 12, caption: 'The work squares of Den Haag.' },
  },
  {
    id: 'libraries',
    title: 'Public libraries and opening hours',
    source: SRC.web,
    path: 'bibliotheekdenhaag.nl › vestigingen',
    desc: '18 libraries. Free membership up to 18 years. Digital help (Digisterker) in many branches.',
    topic: 'Leisure',
    updated: '30 August 2026',
    body: ['Den Haag has 18 public libraries, with the Centrale Bibliotheek next to City Hall. Many branches give free help with DigiD and online forms.'],
    map: { layers: ['library'], center: [4.3, 52.07], zoom: 11.8, caption: 'All public libraries.' },
  },
  {
    id: 'swimming-pools',
    title: 'Municipal swimming pools',
    source: SRC.web,
    path: 'denhaag.nl › sport › zwembaden',
    desc: '6 pools. Swimming lessons per pool. Discount with the Ooievaarspas.',
    topic: 'Leisure',
    updated: '30 August 2026',
    body: ['Den Haag has 6 municipal pools. Swimming lessons for children are booked per pool. Residents with a Ooievaarspas get a discount.'],
    map: { layers: ['pool'], center: [4.29, 52.065], zoom: 11.6, caption: 'The municipal swimming pools.' },
  },
  {
    id: 'public-toilets',
    title: 'Public toilets',
    source: SRC.gis,
    path: 'WebGIS › Voorzieningen › Openbare toiletten',
    desc: '69 toilets, with opening hours and wheelchair access.',
    topic: 'Leisure',
    updated: '12 July 2026',
    body: ['The map shows the 69 public toilets with their opening hours and whether they are wheelchair accessible. A broken toilet is reported online.'],
    map: { layers: ['toilet'], center: [4.3, 52.08], zoom: 12, caption: 'Public toilets.' },
  },
  {
    id: 'parking-garages',
    title: 'Public parking garages',
    source: SRC.gis,
    path: 'WebGIS › Parkeren › Parkeergarages',
    desc: '29 garages. Residents with a permit can get a cheaper subscription in some.',
    topic: 'Parking',
    updated: '12 August 2026',
    body: ['Den Haag has 29 public parking garages, most in the centre and in Scheveningen. Some offer a cheaper subscription for residents on a waiting list for a permit.'],
    map: { layers: ['garage', 'parking-paid'], center: [4.3, 52.08], zoom: 12, caption: 'Parking garages and paid parking areas.' },
  },
  {
    id: 'ggd',
    title: 'GGD Haaglanden: vaccinations and public health',
    source: SRC.ext,
    path: 'ggdhaaglanden.nl',
    desc: 'Vaccinations, travel advice and youth health care. Westeinde 128.',
    topic: 'Health',
    updated: '5 October 2026',
    body: ['GGD Haaglanden is the public health service. It does vaccinations, travel advice and youth health care. It is not part of the municipality; give the caller their number.'],
    map: { layers: ['ggd', 'hospital'], center: [4.3, 52.07], zoom: 12, caption: 'GGD Haaglanden and the hospitals.' },
  },
  {
    id: 'hospitals',
    title: 'Hospitals and urgent care',
    source: SRC.kb,
    path: 'KCC work instruction · Care § 9',
    desc: 'Emergency: 112. Urgent care outside office hours: the GP out-of-hours service.',
    topic: 'Health',
    updated: '5 October 2026',
    body: ['In an emergency the caller dials 112. For urgent care outside office hours they call the GP out-of-hours service (huisartsenpost). The municipality does not give medical advice.'],
    map: { layers: ['hospital'], center: [4.3, 52.07], zoom: 11.6, caption: 'Hospitals in Den Haag.' },
  },
  {
    id: 'monument-permit',
    title: 'Changing a monument: when you need a permit',
    source: SRC.web,
    path: 'denhaag.nl › bouwen › monumenten',
    desc: 'A monument needs a permit for almost every change, also inside. Check the map first.',
    topic: 'Heritage',
    updated: '18 August 2026',
    body: ['For a national or municipal monument a permit is needed for almost every change, also inside and also for painting in another colour. In a protected cityscape the outside of buildings and the trees are protected.'],
    map: { layers: ['monuments', 'cityscapes'], center: [4.3, 52.08], zoom: 13, caption: 'Monuments and protected cityscapes.' },
  },
  {
    id: 'archaeology',
    title: 'Digging in an area with archaeological value',
    source: SRC.web,
    path: 'denhaag.nl › bouwen › archeologie',
    desc: 'Digging deeper than 50 cm over a large area needs research first.',
    topic: 'Heritage',
    updated: '18 August 2026',
    body: ['In an area with archaeological value or expectation, digging deeper than 50 cm over a large surface needs archaeological research before the permit. The map shows the areas.'],
    map: { layers: ['archaeology'], center: [4.29, 52.07], zoom: 12, caption: 'Areas with archaeological value and expectation.' },
  },
  {
    id: 'groundwater-nuisance',
    title: 'Wet basement or crawl space: groundwater nuisance',
    source: SRC.web,
    path: 'denhaag.nl › wonen › grondwateroverlast',
    desc: 'The owner keeps their own house dry. The municipality measures groundwater in 5,000 wells.',
    topic: 'Soil',
    updated: '22 September 2026',
    body: ['The owner of a house is responsible for a dry basement or crawl space. The municipality measures the groundwater level in more than 5,000 wells and helps when the level is too high in a whole street.'],
    map: { layers: ['wells', 'geology'], center: [4.29, 52.075], zoom: 13, caption: 'Groundwater wells and the top soil layers.' },
  },
  {
    id: 'soil-quality',
    title: 'Soil quality before building or digging',
    source: SRC.gis,
    path: 'WebGIS › Bodem › Bodemkwaliteitskaart',
    desc: 'Which soil can be reused where, and when soil research is needed.',
    topic: 'Soil',
    updated: '22 September 2026',
    body: ['The soil quality map shows how clean the soil is per zone, and where soil from digging can be reused. For building on suspect ground a soil report is needed.'],
    map: { layers: ['geology'], center: [4.29, 52.075], zoom: 12, caption: 'Top soil layers.' },
  },
  {
    id: 'night-exemption',
    title: 'Night exemption: staying open after closing time',
    source: SRC.web,
    path: 'denhaag.nl › ondernemen › nachtontheffing',
    desc: 'Once for an event, or permanently. The map shows the businesses that have one.',
    topic: 'Business',
    updated: '28 October 2026',
    body: ['A café or club that wants to stay open after the normal closing time needs a night exemption (nachtontheffing), once or permanently. Neighbours can see on the map which businesses have one.'],
    map: { layers: ['night'], center: [4.31, 52.078], zoom: 13, caption: 'Granted night exemptions.' },
  },
  {
    id: 'business-permit',
    title: 'Business activity permit (exploitatievergunning)',
    source: SRC.web,
    path: 'denhaag.nl › ondernemen › exploitatievergunning',
    desc: 'Needed for a café, restaurant, coffee shop or hotel. Takes up to 8 weeks.',
    topic: 'Business',
    updated: '28 October 2026',
    body: ['Who runs a café, restaurant or hotel needs a business activity permit. The municipality checks the owner and the manager (Bibob). The decision takes up to 8 weeks.'],
    map: { layers: ['business', 'horeca'], center: [4.31, 52.078], zoom: 13, caption: 'Granted business activity and horeca permits.' },
  },
  {
    id: 'alcohol-permit',
    title: 'Selling alcohol: horeca permit (Alcoholwet)',
    source: SRC.web,
    path: 'denhaag.nl › ondernemen › alcoholvergunning',
    desc: 'Needed to serve alcohol. The manager needs a certificate (SVH).',
    topic: 'Business',
    updated: '28 October 2026',
    body: ['Serving alcohol needs a permit under the Alcohol Act. At least one manager must be present with a certificate of social hygiene.'],
    map: { layers: ['horeca'], center: [4.31, 52.078], zoom: 13, caption: 'Granted horeca permits.' },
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
  /** `earlierId`: the document with the version that applied before ("Open earlier version"). */
  ruleChange?: { title: string; text: string; by: string; earlierId?: string };
  conflict?: {
    title: string;
    rows: { source: Source; value: string; updated: string; note: string; docId?: string }[];
    script: string;
  };
  /** Dutch version of the parts the caller hears (shown when the screen is in Dutch). */
  nl?: Pick<Answer, 'crumb' | 'official' | 'simple' | 'related'> & { conflict?: Answer['conflict']; current?: string; ruleChange?: Answer['ruleChange'] };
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
      earlierId: 'apply-parking-permit',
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
  'wmo-help': {
    id: 'wmo-help',
    crumb: 'help at home (Wmo)',
    official: {
      headline: 'Yes. Through the {{Wmo}} the municipality can provide support so he can keep living at home, such as a stairlift.',
      body: 'Social Support Act ({{Wmo}}) 2015, Article 2.3.2: after a [[melding]] the municipality investigates within 6 weeks, in a [[keukentafelgesprek]], which [[maatwerkvoorziening]] is needed, for example a [[woonvoorziening]] such as a stairlift, or household help. For most provisions an [[eigen-bijdrage]] is charged by the {{CAK}}.',
      conditions: ['Lives in Den Haag (registered in the BRP)', 'Cannot manage at home without help, also not with help from family or neighbours', 'The report can be made by a family member'],
    },
    simple: {
      headline: 'Yes, the municipality can help your father so he can stay at home.',
      body: 'For example with a stairlift or help in the house. First you call the municipality or fill in a form. Then someone comes to talk with him at home. He may have to pay a small amount every month.',
    },
    source: { source: SRC.kb, ref: 'KCC work instruction Zorg & Welzijn § 1.2', team: 'Wmo team' },
    updated: '6 October 2026',
    current: 'Still current',
    procedureId: 'wmo-support',
    related: [
      { q: 'Can I make the report for my father?', to: 'can I make the report for my father?', hint: 'most looked at next' },
      { q: 'What is the letter from the CAK about?', to: '/result/cak' },
      { q: 'Can he get a disabled parking card?', to: '/result/disabled-parking' },
    ],
    conflict: {
      title: 'Two sources disagree about the personal contribution',
      rows: [
        { source: SRC.kb, value: '€21.80 per month', updated: 'updated 6 Oct 2026', note: 'Kennisbank, 2026 amount' },
        { source: SRC.web, value: '€20.60 per month', updated: 'updated 3 Jan 2024', note: 'Open this version', docId: 'wmo-contribution' },
      ],
      script:
        '“He pays a small amount per month for most support. The amount is being checked right now — the newest information says €21.80 per month. The CAK will send a letter with the exact amount.”',
    },
    nl: {
      crumb: 'hulp thuis (Wmo)',
      official: {
        headline: 'Ja. Via de {{Wmo}} kan de gemeente ondersteuning geven zodat hij thuis kan blijven wonen, zoals een traplift.',
        body: 'Wet maatschappelijke ondersteuning ({{Wmo}}) 2015, artikel 2.3.2: na een [[melding]] onderzoekt de gemeente binnen 6 weken in een [[keukentafelgesprek]] welke [[maatwerkvoorziening]] nodig is, bijvoorbeeld een [[woonvoorziening]] zoals een traplift, of hulp bij het huishouden. Voor de meeste voorzieningen int het {{CAK}} een [[eigen-bijdrage]].',
        conditions: ['Woont in Den Haag (ingeschreven in de BRP)', 'Redt het thuis niet zonder hulp, ook niet met hulp van familie of buren', 'Een familielid mag de melding doen'],
      },
      simple: {
        headline: 'Ja, de gemeente kan uw vader helpen zodat hij thuis kan blijven wonen.',
        body: 'Bijvoorbeeld met een traplift of hulp in huis. Eerst belt u de gemeente of vult u een formulier in. Daarna komt iemand bij hem thuis praten. Hij betaalt misschien elke maand een klein bedrag.',
      },
      related: [
        { q: 'Mag ik de melding doen voor mijn vader?', to: 'mag ik de melding doen voor mijn vader?', hint: 'hierna vaak bekeken' },
        { q: 'Waar gaat de brief van het CAK over?', to: '/result/cak' },
        { q: 'Kan hij een gehandicaptenparkeerkaart krijgen?', to: '/result/disabled-parking' },
      ],
      conflict: {
        title: 'Twee bronnen zeggen iets anders over de eigen bijdrage',
        rows: [
          { source: SRC.kb, value: '€21,80 per maand', updated: 'bijgewerkt 6 okt 2026', note: 'Kennisbank, bedrag 2026' },
          { source: SRC.web, value: '€20,60 per maand', updated: 'bijgewerkt 3 jan 2024', note: 'Open deze versie', docId: 'wmo-contribution' },
        ],
        script: '“Voor de meeste hulp betaalt hij een klein bedrag per maand. Het bedrag wordt nu gecontroleerd — volgens de nieuwste informatie is het €21,80 per maand. Het CAK stuurt een brief met het precieze bedrag.”',
      },
      current: 'Nog actueel',
    },
  },

  /* ---- EXPO scenario 1 · a tree in the garden ------------------------------------------- */
  'tree-rule-change': {
    id: 'tree-rule-change',
    crumb: 'tree rules changed',
    official: {
      headline: 'The rules changed on 1 January 2024. What was free for the neighbour then can need a permit now.',
      body: 'With the Environment Act (Omgevingswet) the tree rules moved from the Bomenverordening 2019 to the omgevingsplan. Before 1 January 2024 a tree in a back garden outside a protected area was free up to a trunk of 30 cm. Now a [[kapvergunning]] is needed from 20 cm, and from 10 cm in a protected area. A tree that was cut down under the old rules was allowed then.',
      conditions: ['Before 1 January 2024: back garden free up to 30 cm', 'Now: a permit from 20 cm everywhere', 'Now: a permit from 10 cm in a protected area'],
    },
    simple: {
      headline: 'The rules changed in 2024. Your neighbour followed the old rules.',
      body: 'Before 2024 you could cut down a bigger tree in your back garden without asking. Since 1 January 2024 you need a permit sooner, and in a protected area even sooner.',
    },
    source: { source: SRC.kb, ref: 'KCC work instruction · Green § 4.3', team: 'Green team' },
    updated: '14 March 2026',
    current: 'Newest version shown',
    procedureId: 'tree-felling',
    ruleChange: {
      title: 'The rules changed on 1 January 2024',
      text: 'Applications made before 1 January 2024 still follow the Bomenverordening 2019. Open the earlier version to see what applied then.',
      by: 'Added by knowledge officer Susana · 3 Jan 2024',
      earlierId: 'tree-felling-2023',
    },
    related: [
      { q: 'What does the duty to replant mean?', to: 'what is herplantplicht?', hint: 'most looked at next' },
      { q: 'Is the whole street protected?', to: 'is the whole street protected?' },
      { q: 'How do I apply for the permit?', to: 'how do I apply for a tree felling permit?' },
    ],
    nl: {
      crumb: 'regels bomen veranderd',
      official: {
        headline: 'De regels zijn op 1 januari 2024 veranderd. Wat toen voor de buurman vrij was, kan nu een vergunning nodig hebben.',
        body: 'Met de Omgevingswet zijn de regels voor bomen van de Bomenverordening 2019 naar het omgevingsplan gegaan. Vóór 1 januari 2024 was een boom in een achtertuin buiten een beschermd gebied vrij tot een stam van 30 cm. Nu is een [[kapvergunning]] nodig vanaf 20 cm, en vanaf 10 cm in een beschermd gebied. Een boom die onder de oude regels is gekapt, mocht toen wel.',
        conditions: ['Vóór 1 januari 2024: achtertuin vrij tot 30 cm', 'Nu: overal een vergunning vanaf 20 cm', 'Nu: een vergunning vanaf 10 cm in een beschermd gebied'],
      },
      simple: {
        headline: 'De regels zijn in 2024 veranderd. Uw buurman volgde de oude regels.',
        body: 'Vóór 2024 mocht u een grotere boom in uw achtertuin kappen zonder te vragen. Sinds 1 januari 2024 heeft u sneller een vergunning nodig, en in een beschermd gebied nog sneller.',
      },
      current: 'Nieuwste versie',
      ruleChange: {
        title: 'De regels zijn veranderd op 1 januari 2024',
        text: 'Aanvragen van vóór 1 januari 2024 volgen nog de Bomenverordening 2019. Open de eerdere versie om te zien wat toen gold.',
        by: 'Toegevoegd door kennisbeheerder Susana · 3 jan 2024',
        earlierId: 'tree-felling-2023',
      },
      related: [
        { q: 'Wat betekent herplantplicht?', to: 'wat is herplantplicht?', hint: 'hierna vaak bekeken' },
        { q: 'Is de hele straat beschermd?', to: 'is de hele straat beschermd?' },
        { q: 'Hoe vraag ik de vergunning aan?', to: 'kapvergunning aanvragen' },
      ],
    },
  },
  herplantplicht: {
    id: 'herplantplicht',
    crumb: 'duty to replant (herplantplicht)',
    official: {
      headline: 'A duty to replant (herplantplicht) means: after felling, a new tree must be planted within 12 months.',
      body: 'The [[herplantplicht]] is a condition of the [[kapvergunning]]. The new tree goes in the same garden or nearby, and must be at least 2.5 m high when it is planted. If there is no room, the owner pays into the green fund (groenfonds) instead.',
      conditions: ['Within 12 months after felling', 'In the same garden or nearby', 'At least 2.5 m high when planted'],
    },
    simple: {
      headline: 'After cutting the tree down, you plant a new tree within a year.',
      body: 'The new tree can go in the same garden or close by. It must be at least 2.5 metres tall. No room for it? Then you pay into a fund for new trees instead.',
    },
    source: { source: SRC.web, ref: 'denhaag.nl › bomen › herplanten', team: 'Green team' },
    updated: '14 March 2026',
    current: 'Still current',
    procedureId: 'replanting',
    related: [
      { q: 'Did the tree rules change?', to: 'did the tree rules change?' },
      { q: 'How do I apply for the permit?', to: 'how do I apply for a tree felling permit?', hint: 'most looked at next' },
      { q: 'Where can the cut-down tree go?', to: '/result/garden-waste' },
    ],
    nl: {
      crumb: 'herplantplicht',
      official: {
        headline: 'Herplantplicht betekent: na het kappen moet binnen 12 maanden een nieuwe boom worden geplant.',
        body: 'De [[herplantplicht]] is een voorwaarde van de [[kapvergunning]]. De nieuwe boom komt in dezelfde tuin of in de buurt, en is bij het planten minstens 2,5 m hoog. Is er geen ruimte, dan betaalt de eigenaar in plaats daarvan aan het groenfonds.',
        conditions: ['Binnen 12 maanden na het kappen', 'In dezelfde tuin of in de buurt', 'Minstens 2,5 m hoog bij het planten'],
      },
      simple: {
        headline: 'Na het kappen plant u binnen een jaar een nieuwe boom.',
        body: 'De nieuwe boom mag in dezelfde tuin of dichtbij. Hij moet minstens 2,5 meter hoog zijn. Geen ruimte? Dan betaalt u aan een fonds voor nieuwe bomen.',
      },
      current: 'Nog actueel',
      related: [
        { q: 'Zijn de regels voor bomen veranderd?', to: 'zijn de regels voor bomen veranderd?' },
        { q: 'Hoe vraag ik de vergunning aan?', to: 'kapvergunning aanvragen', hint: 'hierna vaak bekeken' },
        { q: 'Waar kan de gekapte boom heen?', to: '/result/garden-waste' },
      ],
    },
  },
  'tree-apply': {
    id: 'tree-apply',
    crumb: 'apply for a tree felling permit',
    official: {
      headline: 'The owner applies for the kapvergunning online through the Omgevingsloket, with DigiD. The decision takes up to 8 weeks.',
      body: 'Apply before the tree is cut down. Add the address, a photo of the tree, the trunk size at 1.30 m and the reason. The municipality decides within 8 weeks; this can be extended once by 6 weeks. The fee (leges) is shown in the Omgevingsloket before the application is sent. After felling, the [[herplantplicht]] applies.',
      conditions: ['Only the owner of the land can apply', 'Apply before cutting the tree down', 'Photo, trunk size at 1.30 m and the reason'],
    },
    simple: {
      headline: 'First ask for the permit online. You get an answer within 8 weeks.',
      body: 'Do this before you cut the tree. You need DigiD, a photo of the tree and how thick the trunk is. Only cut it down when you have the permit.',
    },
    source: { source: SRC.web, ref: 'denhaag.nl › bomen › kapvergunning', team: 'Green team' },
    updated: '14 March 2026',
    current: 'Still current',
    procedureId: 'tree-felling',
    related: [
      { q: 'What does the duty to replant mean?', to: 'what is herplantplicht?' },
      { q: 'Is the tree a danger right now?', to: '/result/tree-felling', hint: 'most looked at next' },
      { q: 'Where can the cut-down tree go?', to: '/result/garden-waste' },
    ],
    nl: {
      crumb: 'kapvergunning aanvragen',
      official: {
        headline: 'De eigenaar vraagt de kapvergunning online aan via het Omgevingsloket, met DigiD. Het besluit duurt maximaal 8 weken.',
        body: 'Vraag de vergunning aan voordat de boom wordt gekapt. Voeg het adres toe, een foto van de boom, de stamdikte op 1,30 m en de reden. De gemeente beslist binnen 8 weken; dit kan één keer met 6 weken worden verlengd. De leges ziet u in het Omgevingsloket voordat u de aanvraag verstuurt. Na het kappen geldt de [[herplantplicht]].',
        conditions: ['Alleen de eigenaar van de grond kan aanvragen', 'Aanvragen vóór het kappen', 'Foto, stamdikte op 1,30 m en de reden'],
      },
      simple: {
        headline: 'Vraag eerst online de vergunning aan. U krijgt binnen 8 weken antwoord.',
        body: 'Doe dit voordat u de boom kapt. U heeft DigiD nodig, een foto van de boom en hoe dik de stam is. Kap de boom pas als u de vergunning heeft.',
      },
      current: 'Nog actueel',
      related: [
        { q: 'Wat betekent herplantplicht?', to: 'wat is herplantplicht?' },
        { q: 'Is de boom nu gevaarlijk?', to: '/result/tree-felling', hint: 'hierna vaak bekeken' },
        { q: 'Waar kan de gekapte boom heen?', to: '/result/garden-waste' },
      ],
    },
  },

  /* ---- EXPO scenario 2 · clearing out mum’s flat ----------------------------------------- */
  'bulky-pickup': {
    id: 'bulky-pickup',
    crumb: 'bulky waste pickup',
    official: {
      headline: 'Yes. The municipality picks up bulky waste for free, up to 2 m³ each time, on the fixed pickup day of the area.',
      body: 'Book the pickup online with DigiD or by phone on 14070 — you can book it while the caller is on the line. The waste goes outside before 07:30 on the pickup day, not the evening before. At the end of the month it is busy because many people move: the first free day can be 2 to 3 weeks away. Bringing it to a drop-off point is always possible.',
      conditions: ['The address is in Den Haag; family may book for the resident', 'Up to 2 m³ per pickup; for more, book twice', 'Booked in advance, outside before 07:30 on the day'],
    },
    simple: {
      headline: 'Yes, the municipality picks it up for free. You book a day first.',
      body: 'They take up to 2 cubic metres each time, on the fixed day for the street. At the end of the month you may wait 2 to 3 weeks. You can also bring it yourself.',
    },
    source: { source: SRC.web, ref: 'denhaag.nl › afval › grofvuil-laten-ophalen', team: 'Waste team' },
    updated: '3 November 2026',
    current: 'Still current',
    procedureId: 'bulky-pickup',
    related: [
      { q: 'Too late? Where is the nearest drop-off point?', to: 'where is the nearest waste drop-off point?', hint: 'most looked at next' },
      { q: 'Which day is the pickup at this address?', to: 'which day is bulky waste picked up?' },
      { q: 'And the fridge? Is that bulky waste too?', to: 'fridge' },
    ],
    nl: {
      crumb: 'grofvuil ophalen',
      official: {
        headline: 'Ja. De gemeente haalt grofvuil gratis op, tot 2 m³ per keer, op de vaste ophaaldag van het gebied.',
        body: 'Maak de afspraak online met DigiD of telefonisch via 14070 — dat kan terwijl de beller aan de lijn is. Het grofvuil staat vóór 07.30 uur op de ophaaldag buiten, niet de avond ervoor. Aan het eind van de maand is het druk omdat veel mensen verhuizen: de eerste vrije dag kan 2 tot 3 weken later zijn. Zelf wegbrengen naar een afvalbrengstation kan altijd.',
        conditions: ['Het adres is in Den Haag; familie mag voor de bewoner boeken', 'Tot 2 m³ per keer; voor meer twee keer boeken', 'Vooraf geboekt, vóór 07.30 uur buiten op de dag'],
      },
      simple: {
        headline: 'Ja, de gemeente haalt het gratis op. U maakt eerst een afspraak.',
        body: 'Ze nemen tot 2 kubieke meter per keer mee, op de vaste dag voor de straat. Aan het eind van de maand wacht u misschien 2 tot 3 weken. U kunt het ook zelf wegbrengen.',
      },
      current: 'Nog actueel',
      related: [
        { q: 'Te laat? Waar is het dichtstbijzijnde afvalbrengstation?', to: 'waar is het dichtstbijzijnde afvalbrengstation?', hint: 'hierna vaak bekeken' },
        { q: 'Welke dag wordt het opgehaald op dit adres?', to: 'welke dag wordt grofvuil opgehaald?' },
        { q: 'En de koelkast? Is dat ook grofvuil?', to: 'koelkast' },
      ],
    },
  },

  /* ---- EXPO scenario 3 · help for dad --------------------------------------------------- */
  keukentafelgesprek: {
    id: 'keukentafelgesprek',
    crumb: 'keukentafelgesprek',
    official: {
      headline: 'A keukentafelgesprek (kitchen-table talk) is a conversation at home with a Wmo consultant about what is hard and what would help.',
      body: 'After the [[melding]] the municipality plans the talk within 6 weeks, usually at the person’s home. The consultant asks what he can still do himself, what family or neighbours can do, and which support is needed, such as a [[woonvoorziening]]. A family member may join. After the talk he gets a written report, and then the decision.',
      conditions: ['Within 6 weeks after the report', 'Usually at home; family may join', 'Afterwards: a written report, then the decision'],
    },
    simple: {
      headline: 'Someone from the municipality comes to his home to talk about what help he needs.',
      body: 'This talk is called a keukentafelgesprek. You can be there too. Afterwards the municipality decides what help he gets.',
    },
    source: { source: SRC.kb, ref: 'KCC work instruction Zorg & Welzijn § 1.3', team: 'Wmo team' },
    updated: '6 October 2026',
    current: 'Still current',
    procedureId: 'wmo-support',
    related: [
      { q: 'Can I make the report for my father?', to: 'can I make the report for my father?', hint: 'most looked at next' },
      { q: 'How much will he pay per month?', to: 'how much will he have to pay per month?' },
      { q: 'What do CAK and Wmo mean?', to: 'what do CAK and Wmo mean?' },
    ],
    nl: {
      crumb: 'keukentafelgesprek',
      official: {
        headline: 'Een keukentafelgesprek is een gesprek thuis met een Wmo-consulent over wat moeilijk is en wat zou helpen.',
        body: 'Na de [[melding]] plant de gemeente het gesprek binnen 6 weken, meestal bij de persoon thuis. De consulent vraagt wat hij nog zelf kan, wat familie of buren kunnen doen en welke ondersteuning nodig is, zoals een [[woonvoorziening]]. Een familielid mag erbij zijn. Na het gesprek krijgt hij een verslag, en daarna het besluit.',
        conditions: ['Binnen 6 weken na de melding', 'Meestal thuis; familie mag erbij zijn', 'Daarna: een verslag, dan het besluit'],
      },
      simple: {
        headline: 'Iemand van de gemeente komt bij hem thuis praten over de hulp die hij nodig heeft.',
        body: 'Dit gesprek heet een keukentafelgesprek. U mag er ook bij zijn. Daarna beslist de gemeente welke hulp hij krijgt.',
      },
      current: 'Nog actueel',
      related: [
        { q: 'Mag ik de melding doen voor mijn vader?', to: 'mag ik de melding doen voor mijn vader?', hint: 'hierna vaak bekeken' },
        { q: 'Hoeveel betaalt hij per maand?', to: 'hoeveel moet hij per maand betalen?' },
        { q: 'Wat betekenen CAK en Wmo?', to: 'wat betekenen CAK en Wmo?' },
      ],
    },
  },
  'wmo-cost': {
    id: 'wmo-cost',
    crumb: 'personal contribution (Wmo)',
    official: {
      headline: 'For most Wmo support he pays a personal contribution (eigen bijdrage) per month. The {{CAK}} collects it.',
      body: 'The [[eigen-bijdrage]] is a fixed amount per month, whatever the support costs. Two sources give a different amount right now — see below. Some people pay nothing, for example with a low income and only a home adjustment. The {{CAK}} sends a letter with the exact amount.',
    },
    simple: {
      headline: 'He pays a small amount every month for the help. The exact amount is being checked.',
      body: 'The amount is the same every month. A letter from the CAK tells him how much. Some people do not have to pay.',
    },
    source: { source: SRC.kb, ref: 'KCC work instruction Zorg & Welzijn § 1.4', team: 'Wmo team' },
    updated: '6 October 2026',
    current: 'Newest version shown',
    procedureId: 'wmo-contribution',
    related: [
      { q: 'Who is the CAK?', to: 'who is the CAK?' },
      { q: 'Can I make the report for my father?', to: 'can I make the report for my father?', hint: 'most looked at next' },
      { q: 'What is a keukentafelgesprek?', to: 'what is a keukentafelgesprek?' },
    ],
    conflict: {
      title: 'Two sources disagree about the personal contribution',
      rows: [
        { source: SRC.kb, value: '€21.80 per month', updated: 'updated 6 Oct 2026', note: 'Kennisbank, 2026 amount' },
        { source: SRC.web, value: '€20.60 per month', updated: 'updated 3 Jan 2024', note: 'Open this version', docId: 'wmo-contribution' },
      ],
      script: '“He pays a small amount per month for most support. The amount is being checked right now — the newest information says €21.80 per month. The CAK will send a letter with the exact amount.”',
    },
    nl: {
      crumb: 'eigen bijdrage (Wmo)',
      official: {
        headline: 'Voor de meeste Wmo-ondersteuning betaalt hij een eigen bijdrage per maand. Het {{CAK}} int die.',
        body: 'De [[eigen-bijdrage]] is een vast bedrag per maand, wat de ondersteuning ook kost. Twee bronnen noemen nu een ander bedrag — zie hieronder. Sommige mensen betalen niets, bijvoorbeeld met een laag inkomen en alleen een woningaanpassing. Het {{CAK}} stuurt een brief met het precieze bedrag.',
      },
      simple: {
        headline: 'Hij betaalt elke maand een klein bedrag voor de hulp. Het precieze bedrag wordt gecontroleerd.',
        body: 'Het bedrag is elke maand hetzelfde. Een brief van het CAK zegt hoeveel. Sommige mensen hoeven niet te betalen.',
      },
      current: 'Nieuwste versie',
      related: [
        { q: 'Wie is het CAK?', to: 'wie is het CAK?' },
        { q: 'Mag ik de melding doen voor mijn vader?', to: 'mag ik de melding doen voor mijn vader?', hint: 'hierna vaak bekeken' },
        { q: 'Wat is een keukentafelgesprek?', to: 'wat is een keukentafelgesprek?' },
      ],
      conflict: {
        title: 'Twee bronnen zeggen iets anders over de eigen bijdrage',
        rows: [
          { source: SRC.kb, value: '€21,80 per maand', updated: 'bijgewerkt 6 okt 2026', note: 'Kennisbank, bedrag 2026' },
          { source: SRC.web, value: '€20,60 per maand', updated: 'bijgewerkt 3 jan 2024', note: 'Open deze versie', docId: 'wmo-contribution' },
        ],
        script: '“Voor de meeste hulp betaalt hij een klein bedrag per maand. Het bedrag wordt nu gecontroleerd — volgens de nieuwste informatie is het €21,80 per maand. Het CAK stuurt een brief met het precieze bedrag.”',
      },
    },
  },
  'wmo-family': {
    id: 'wmo-family',
    crumb: 'report for a family member (Wmo)',
    official: {
      headline: 'Yes. A family member may make the Wmo report (melding) for him. He does not have to call himself.',
      body: 'Take the [[melding]] on the phone now, or the family member does it online. Note the name, address and phone number of the person who needs help, and what is hard for him at home. The Wmo team calls back within 5 working days to plan the [[keukentafelgesprek]]. The family member can join the talk, also by phone or video.',
      conditions: ['Name, address and phone number of the person who needs help', 'What is hard for him at home', 'The family member’s phone number, to join the talk'],
    },
    simple: {
      headline: 'Yes, you can arrange it for your father. He does not have to call.',
      body: 'Tell us his name, his address and what is hard for him. Within 5 working days someone calls to plan a talk at his home. You can join that talk.',
    },
    source: { source: SRC.kb, ref: 'KCC work instruction Zorg & Welzijn § 1', team: 'Wmo team' },
    updated: '6 October 2026',
    current: 'Still current',
    procedureId: 'wmo-kb',
    related: [
      { q: 'What is a keukentafelgesprek?', to: 'what is a keukentafelgesprek?' },
      { q: 'How much will he pay per month?', to: 'how much will he have to pay per month?' },
      { q: 'What is this called in Dutch?', to: 'what is help at home called in Dutch?', hint: 'most looked at next' },
    ],
    nl: {
      crumb: 'melding voor een familielid (Wmo)',
      official: {
        headline: 'Ja. Een familielid mag de Wmo-melding voor hem doen. Hij hoeft niet zelf te bellen.',
        body: 'Neem de [[melding]] nu telefonisch aan, of het familielid doet het online. Noteer naam, adres en telefoonnummer van wie hulp nodig heeft, en wat thuis moeilijk is. Het Wmo-team belt binnen 5 werkdagen terug om het [[keukentafelgesprek]] te plannen. Het familielid kan bij het gesprek zijn, ook via telefoon of video.',
        conditions: ['Naam, adres en telefoonnummer van wie hulp nodig heeft', 'Wat thuis moeilijk is', 'Het telefoonnummer van het familielid, om mee te praten'],
      },
      simple: {
        headline: 'Ja, u kunt het voor uw vader regelen. Hij hoeft niet te bellen.',
        body: 'Geef zijn naam, zijn adres en wat moeilijk voor hem is. Binnen 5 werkdagen belt iemand om een gesprek bij hem thuis te plannen. U mag bij dat gesprek zijn.',
      },
      current: 'Nog actueel',
      related: [
        { q: 'Wat is een keukentafelgesprek?', to: 'wat is een keukentafelgesprek?' },
        { q: 'Hoeveel betaalt hij per maand?', to: 'hoeveel moet hij per maand betalen?' },
        { q: 'Hoe heet dit in het Engels?', to: 'hulp thuis in het Engels', hint: 'hierna vaak bekeken' },
      ],
    },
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
  herplantplicht: {
    word: 'herplantplicht',
    plain: 'After cutting down the tree, they must plant a new tree. Within 12 months, in the same garden or close by.',
    also: ['duty to replant', 'plant a new tree', 'replacement tree'],
    others: ['Amsterdam: herplantplicht', 'Utrecht: herplantverplichting'],
  },
  kapvergunning: {
    word: 'kapvergunning',
    plain: 'Permission from the municipality to cut down a tree. Officially it is an environmental permit for felling.',
    also: ['tree felling permit', 'permit to cut a tree', 'chop down a tree'],
    others: ['Rotterdam: omgevingsvergunning vellen', 'Utrecht: kapvergunning'],
  },
  melding: {
    word: 'melding',
    plain: 'The first step: telling the municipality that someone needs help. By phone or with a form.',
    also: ['report', 'asking for help', 'sign up'],
    others: ['Rotterdam: Wmo-melding', 'Utrecht: aanvraag Wmo'],
  },
  keukentafelgesprek: {
    word: 'keukentafelgesprek',
    plain: 'A talk at home with someone from the municipality, about what is hard and what would help. Family may join.',
    also: ['kitchen-table talk', 'home visit', 'intake talk'],
    others: ['Rotterdam: Wmo-gesprek', 'Amsterdam: onderzoeksgesprek'],
  },
  maatwerkvoorziening: {
    word: 'maatwerkvoorziening',
    plain: 'Help that is chosen for this one person, like a stairlift or household help.',
    also: ['custom support', 'personal help', 'care arranged for you'],
    others: ['Rotterdam: maatwerkvoorziening', 'Utrecht: individuele voorziening'],
  },
  woonvoorziening: {
    word: 'woonvoorziening',
    plain: 'A change to the home so someone can keep living there, like a stairlift or a ramp.',
    also: ['home adjustment', 'stairlift', 'adapting the house'],
    others: ['Rotterdam: woningaanpassing', 'Amsterdam: woonvoorziening'],
  },
  'eigen-bijdrage': {
    word: 'eigen bijdrage',
    plain: 'A small amount the person pays every month for the help. The CAK sends the letter and collects it.',
    also: ['personal contribution', 'what you pay yourself', 'monthly fee'],
    others: ['Landelijk: abonnementstarief Wmo'],
  },
};

/* ---------------------------------------------------------------------------
   Home
   ------------------------------------------------------------------------ */
export const SUGGESTIONS: { en: string; nl?: string; to?: string }[] = [
  { en: 'can I put a dormer on the back of my roof?', nl: 'mag ik een dakkapel op mijn achterdak?' },
  { en: 'chop down a tree in my garden', nl: 'boom in mijn tuin kappen' },
  { en: 'how long does an objection take?', nl: 'hoe lang duurt een bezwaar?' },
  { en: 'parking permit', nl: 'parkeervergunning' },
  { en: 'grofvuil' },
  { en: 'where is the nearest waste drop-off point?', nl: 'waar is het dichtstbijzijnde afvalbrengstation?' },
  { en: 'car sticker for my street' },
  { en: 'permit', nl: 'vergunning' },
  { en: 'rent out a room', nl: 'kamer verhuren' },
];

export interface MostAsked { q: string; nl?: string; to: string; trend?: string; trendNl?: string }

export const MOST_ASKED: MostAsked[] = [
  {
    q: 'How do I book a bulky waste pickup?',
    nl: 'Hoe laat ik grofvuil ophalen?',
    to: '/result/bulky-pickup',
    trend: 'Rising today · end of the month, many people move',
    trendNl: 'Stijgt vandaag · eind van de maand, veel mensen verhuizen',
  },
  { q: 'Can a dormer be built without a permit?', nl: 'Mag een dakkapel zonder vergunning?', to: 'can I put a dormer on the back of my roof?' },
  { q: 'Can a second car get a parking permit?', nl: 'Krijgt een tweede auto een parkeervergunning?', to: 'can a second car get a parking permit?' },
  { q: 'How long does an objection take?', nl: 'Hoe lang duurt een bezwaar?', to: 'how long does an objection take?' },
];

/* ---------------------------------------------------------------------------
   Topics (for broad words like "permit" or "waste")
   `word` is the official word agents can search with; `parent` groups sub-topics.
   ------------------------------------------------------------------------ */
export const TOPIC_INFO: Record<string, { desc: string; count: number; word?: string; parent?: string }> = {
  Building: { desc: 'dormer, extension, demolition', count: 41 },
  Parking: { desc: 'permits, zones, fines, visitor pass', count: 23 },
  Business: { desc: 'terrace, opening hours, signs', count: 18 },
  Events: { desc: 'festivals, street parties, markets', count: 12 },
  Housing: { desc: 'room rental, housing permit, registering', count: 9 },
  Mobility: { desc: 'traffic, charging points, parking pressure', count: 1 },
  Objections: { desc: 'deadlines, fines, decisions', count: 4 },
  Trees: { desc: 'cutting down a tree, replanting, protected trees', count: 6, word: 'kapvergunning' },
  Care: { desc: 'help at home, Wmo, personal contribution', count: 5, word: 'Wmo' },
  Waste: { desc: 'bins, bulky waste, drop-off points', count: 9, word: 'afval' },
  'Household waste': { desc: 'bins, containers, collection days', count: 2, word: 'huisvuil', parent: 'Waste' },
  'Bulky waste': { desc: 'sofa, mattress, cupboard, clearing a home', count: 3, word: 'grofvuil', parent: 'Waste' },
  'Garden waste': { desc: 'leaves, branches, green bin', count: 1, word: 'groenafval', parent: 'Waste' },
  'Hazardous waste': { desc: 'paint, batteries, chemicals', count: 1, word: 'klein chemisch afval', parent: 'Waste' },
  'Drop-off points': { desc: 'bring it yourself, opening hours', count: 2, word: 'afvalbrengstation', parent: 'Waste' },
  Safety: { desc: 'fireworks, cameras, nuisance', count: 4 },
  Neighbourhoods: { desc: 'districts, areas, neighbourhood budget', count: 2 },
  'City Hall': { desc: 'City Hall, district offices, appointments', count: 2 },
  Work: { desc: 'work squares, finding work, benefits', count: 1 },
  Leisure: { desc: 'libraries, pools, public toilets', count: 3 },
  Health: { desc: 'GGD, hospitals, urgent care', count: 2 },
  Heritage: { desc: 'monuments, cityscapes, archaeology', count: 2 },
  Soil: { desc: 'groundwater, wet basement, soil quality', count: 2 },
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
  {
    code: 'Wmo',
    dept: 'Zorg & Welzijn',
    full: 'Wet maatschappelijke ondersteuning',
    en: 'Social Support Act',
    plain: 'The law that lets the municipality help people live at home, for example with a stairlift, household help or transport.',
    example: '“Melding Wmo ontvangen, keukentafelgesprek plannen binnen 6 weken.”',
  },
  {
    code: 'CAK',
    dept: 'Zorg & Welzijn',
    full: 'Centraal Administratie Kantoor',
    en: 'Central Administration Office',
    plain: 'The national office that works out and collects the personal contribution for Wmo support. It sends the letters about the amount.',
    example: '“Eigen bijdrage wordt geïnd door het CAK, vragen over de brief naar het CAK.”',
  },
  { code: 'Wlz', dept: 'Zorg & Welzijn', full: 'Wet langdurige zorg', en: 'Long-term Care Act', plain: 'The law for people who need care or supervision all day, for example in a care home. Not arranged by the municipality.' },
  { code: 'PGB', dept: 'Zorg & Welzijn', full: 'Persoonsgebonden budget', en: 'Personal budget', plain: 'Money to arrange the help yourself, instead of help arranged by the municipality.' },
  { code: 'CIZ', dept: 'Zorg & Welzijn', full: 'Centrum Indicatiestelling Zorg', en: 'Care assessment centre', plain: 'Decides who can get long-term care (Wlz), for example a place in a care home.' },
  { code: 'ZIN', dept: 'Zorg & Welzijn', full: 'Zorg in natura', en: 'Care in kind', plain: 'Help that the municipality arranges with a care provider, instead of a personal budget.' },
  { code: 'SVB', dept: 'Zorg & Welzijn', full: 'Sociale Verzekeringsbank', en: 'Social Insurance Bank', plain: 'Pays out the personal budget (PGB) to the carers.' },
  { code: 'BRP', dept: 'Burgerzaken', full: 'Basisregistratie Personen', en: 'Personal Records Database', plain: 'The register of who lives at which address.' },
  { code: 'HHT', dept: 'Zorg & Welzijn', full: 'Huishoudelijke Hulp Toelage', en: 'Household help subsidy', plain: 'A cheaper household help scheme, without a Wmo assessment.', confirmed: false },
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
