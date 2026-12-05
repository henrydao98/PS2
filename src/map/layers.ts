/* The WebGIS layer catalogue.
   Grouped the way the team decided a map is used (see "when to use a map and how"):
   areas where a rule applies · places · zones and background layers · permits with a location.
   `demo` layers use real geometry with an example rule — the app labels them as demo data. */

export type GroupId = 'rules' | 'places' | 'zones' | 'permits';

export interface LegendItem {
  label: string;
  color: string;
  shape?: 'fill' | 'line' | 'dot' | 'hatch';
}

export interface LayerDef {
  id: string;
  group: GroupId;
  label: string;
  nl: string;
  file: string; // public/data/geo/<file>.json
  kind: 'fill' | 'point' | 'place';
  color: string;
  /** For point files shared by several layers (places, permits). */
  filter?: [string, string];
  legend?: LegendItem[];
  source: string;
  demo?: boolean;
  /** One sentence for the info popover. */
  about: string;
  /** Search that opens the matching answer in Déjà vu. */
  answer?: { label: string; to: string };
  minzoom?: number;
}

export const GROUPS: { id: GroupId; label: string; nl: string; about: string }[] = [
  { id: 'rules', label: 'Areas where a rule applies', nl: 'Gebieden waar een regel geldt', about: 'Click inside an area to see which rule applies there.' },
  { id: 'places', label: 'Places', nl: 'Plekken', about: 'Municipal facilities and other places callers ask for.' },
  { id: 'zones', label: 'Zones and background layers', nl: 'Zones en achtergrondlagen', about: 'Districts, soil and groundwater, heritage, archaeology and protected green.' },
  { id: 'permits', label: 'Permits with a location', nl: 'Vergunningen met een locatie', about: 'Granted permits from the municipal register, shown where they apply.' },
];

const GEM = 'Gemeente Den Haag open data';
const OSM = 'OpenStreetMap';

export const LAYERS: LayerDef[] = [
  /* ---- Areas where a rule applies -------------------------------------- */
  {
    id: 'parking-permit',
    group: 'rules',
    label: 'Parking permit areas',
    nl: 'Parkeervergunninggebieden',
    file: 'parking-permit',
    kind: 'fill',
    color: '#3a6ea5',
    source: GEM,
    about: 'Residents need a parking permit to park inside these areas during the hours shown.',
    answer: { label: 'Parking permit', to: '/search?q=parking%20permit' },
  },
  {
    id: 'parking-paid',
    group: 'rules',
    label: 'Paid parking for visitors',
    nl: 'Betaald parkeren bezoekers',
    file: 'parking-paid',
    kind: 'fill',
    color: '#5b8fc7',
    source: GEM,
    about: 'Visitors pay per hour here. Hours and exceptions per area.',
    answer: { label: 'Visitor parking pass', to: '/result/visitor-pass' },
  },
  {
    id: 'parking-norms',
    group: 'rules',
    label: 'Parking norms',
    nl: 'Parkeernormen',
    file: 'parking-norms',
    kind: 'fill',
    color: '#7a6bb0',
    source: GEM,
    demo: true,
    legend: [
      { label: 'A · centre', color: '#7a6bb0' },
      { label: 'B · inner ring', color: '#a597d6' },
      { label: 'C · outer area', color: '#d3cbef' },
    ],
    about: 'How many parking places a new building must provide per home.',
  },
  {
    id: 'waste-areas',
    group: 'rules',
    label: 'Waste collection areas',
    nl: 'Afvalinzamelgebieden',
    file: 'waste-areas',
    kind: 'fill',
    color: '#8a6d3b',
    source: GEM,
    demo: true,
    legend: [
      { label: 'Mon', color: '#c9a66b' },
      { label: 'Tue', color: '#9ab87a' },
      { label: 'Wed', color: '#7fb3c8' },
      { label: 'Thu', color: '#c48da8' },
      { label: 'Fri', color: '#b0a07a' },
    ],
    about: 'The fixed bulky waste pickup day and how residual waste is collected.',
    answer: { label: 'Book a bulky waste pickup', to: '/result/bulky-pickup' },
  },
  {
    id: 'fireworks',
    group: 'rules',
    label: 'Fireworks-free zone',
    nl: 'Vuurwerkvrije zone',
    file: 'fireworks',
    kind: 'fill',
    color: '#c0392b',
    source: GEM,
    demo: true,
    about: 'No fireworks at any time, also not on New Year’s Eve.',
  },
  {
    id: 'camera',
    group: 'rules',
    label: 'Camera surveillance areas',
    nl: 'Cameratoezicht',
    file: 'camera',
    kind: 'fill',
    color: '#6d4fa3',
    source: GEM,
    demo: true,
    about: 'Public space watched by municipal cameras, decided by the mayor.',
  },
  {
    id: 'environmental-zone',
    group: 'rules',
    label: 'Environmental zone',
    nl: 'Milieuzone',
    file: 'environmental-zone',
    kind: 'fill',
    color: '#d9822b',
    source: GEM,
    about: 'Older diesel cars, vans and trucks may not drive here.',
  },
  {
    id: 'dog-areas',
    group: 'rules',
    label: 'Dog rules',
    nl: 'Hondenregels',
    file: 'dog-areas',
    kind: 'fill',
    color: '#b5523b',
    source: GEM,
    legend: [
      { label: 'No dogs', color: '#b5523b' },
      { label: 'Dogs off the lead', color: '#4a8f56' },
      { label: 'Beach: limited', color: '#d9a23a' },
    ],
    about: 'Where dogs are not allowed, and where they may run off the lead.',
    minzoom: 12,
  },
  {
    id: 'neighbourhoods',
    group: 'rules',
    label: 'Neighbourhoods',
    nl: 'Buurten',
    file: 'neighbourhoods',
    kind: 'fill',
    color: '#4d4d4d',
    source: GEM,
    about: 'The 114 neighbourhoods (buurten) the municipality uses for its rules and services.',
  },

  /* ---- Places ------------------------------------------------------------- */
  { id: 'townhall', group: 'places', label: 'Town hall', nl: 'Stadhuis', file: 'places', kind: 'place', filter: ['cat', 'townhall'], color: '#1f4527', source: OSM, about: 'City Hall at Spui 70, also the central desk.' },
  { id: 'office', group: 'places', label: 'District offices', nl: 'Stadsdeelkantoren', file: 'places', kind: 'place', filter: ['cat', 'office'], color: '#2f6b3a', source: GEM, about: 'One office per district for passports, registering and more.' },
  { id: 'work', group: 'places', label: 'Work squares', nl: 'Werkpleinen', file: 'places', kind: 'place', filter: ['cat', 'work'], color: '#4a8f56', source: OSM, about: 'Help with finding work and with benefits.' },
  { id: 'library', group: 'places', label: 'Libraries', nl: 'Bibliotheken', file: 'places', kind: 'place', filter: ['cat', 'library'], color: '#3a6ea5', source: GEM, about: 'Public libraries, including the Centrale Bibliotheek.' },
  { id: 'pool', group: 'places', label: 'Swimming pools', nl: 'Zwembaden', file: 'places', kind: 'place', filter: ['cat', 'pool'], color: '#2a8cbf', source: GEM, about: 'Municipal swimming pools.' },
  { id: 'garage', group: 'places', label: 'Parking garages', nl: 'Parkeergarages', file: 'places', kind: 'place', filter: ['cat', 'garage'], color: '#2c5a8c', source: OSM, about: 'Public parking garages.' },
  { id: 'toilet', group: 'places', label: 'Public toilets', nl: 'Openbare toiletten', file: 'places', kind: 'place', filter: ['cat', 'toilet'], color: '#6b7c8f', source: GEM, about: 'Public toilets, with opening hours and wheelchair access.' },
  { id: 'hospital', group: 'places', label: 'Hospitals', nl: 'Ziekenhuizen', file: 'places', kind: 'place', filter: ['cat', 'hospital'], color: '#c0392b', source: OSM, about: 'Hospitals and clinics.' },
  { id: 'ggd', group: 'places', label: 'GGD', nl: 'GGD', file: 'places', kind: 'place', filter: ['cat', 'ggd'], color: '#9a3a2f', source: OSM, about: 'GGD Haaglanden, public health service.' },
  {
    id: 'dropoff',
    group: 'places',
    label: 'Waste drop-off points',
    nl: 'Afvalbrengstations',
    file: 'places',
    kind: 'place',
    filter: ['cat', 'dropoff'],
    color: '#8a6d3b',
    source: OSM,
    about: 'Bring bulky and hazardous waste yourself, free for residents.',
    answer: { label: 'Bring bulky waste yourself', to: '/result/bulky-dropoff' },
  },

  /* ---- Zones and background layers ------------------------------------- */
  { id: 'districts', group: 'zones', label: 'Districts', nl: 'Stadsdelen', file: 'districts', kind: 'fill', color: '#1f4527', source: GEM, about: 'The 8 districts (stadsdelen).' },
  {
    id: 'geology',
    group: 'zones',
    label: 'Soil: top layers',
    nl: 'Bodem: bovenlagen',
    file: 'geology',
    kind: 'fill',
    color: '#c9a24a',
    source: GEM,
    legend: [
      { label: 'Sand (dunes, beach ridges)', color: '#e9cf7d' },
      { label: 'Clay', color: '#8fae6a' },
      { label: 'Peat', color: '#8a6243' },
    ],
    about: 'Geological map of the top layers. Switch to 3D and click to look below ground.',
  },
  {
    id: 'wells',
    group: 'zones',
    label: 'Groundwater wells',
    nl: 'Grondwaterpeilbuizen',
    file: 'wells',
    kind: 'point',
    color: '#2a7ab8',
    source: GEM,
    legend: [
      { label: 'Water < 1 m below street', color: '#1d5f99' },
      { label: '1 – 2 m', color: '#4a90c8' },
      { label: '> 2 m', color: '#a9cbe6' },
    ],
    about: 'Municipal groundwater wells with the measured water level (m NAP).',
    minzoom: 11,
  },
  {
    id: 'cityscapes',
    group: 'zones',
    label: 'Protected cityscapes',
    nl: 'Beschermde stadsgezichten',
    file: 'cityscapes',
    kind: 'fill',
    color: '#a0522d',
    source: GEM,
    legend: [
      { label: 'National', color: '#a0522d', shape: 'hatch' },
      { label: 'Municipal', color: '#c98a5a', shape: 'hatch' },
    ],
    about: 'Protected cityscapes. Stricter rules for building and for trees.',
  },
  {
    id: 'monuments',
    group: 'zones',
    label: 'Monuments',
    nl: 'Monumenten',
    file: 'monuments',
    kind: 'point',
    color: '#7b4a2a',
    source: 'RCE · Gemeente Den Haag',
    legend: [
      { label: 'National monument', color: '#7b4a2a', shape: 'dot' },
      { label: 'Municipal monument', color: '#c98a5a', shape: 'dot' },
    ],
    about: 'National (rijks) and municipal monuments.',
    minzoom: 12,
  },
  {
    id: 'archaeology',
    group: 'zones',
    label: 'Archaeology',
    nl: 'Archeologie',
    file: 'archaeology',
    kind: 'fill',
    color: '#9b6b9e',
    source: GEM,
    about: 'Zones with archaeological value. Digging deeper than 50 cm needs research first.',
  },
  {
    id: 'green',
    group: 'zones',
    label: 'Urban green network (SGH)',
    nl: 'Stedelijke Groene Hoofdstructuur',
    file: 'green',
    kind: 'fill',
    color: '#6aa84f',
    source: GEM,
    about: 'Parks and green areas of the urban green network. Trees here are protected from 10 cm.',
  },
  {
    id: 'trees',
    group: 'zones',
    label: 'Protected trees',
    nl: 'Beschermde bomen',
    file: 'trees',
    kind: 'fill',
    color: '#1f6b2f',
    source: GEM,
    legend: [
      { label: 'Protected tree row', color: '#1f6b2f' },
      { label: 'Planned', color: '#8cc084' },
      { label: 'Bottleneck', color: '#d9822b' },
    ],
    about: 'The main tree structure (hoofdboomstructuur): protected rows of trees along streets and water.',
    answer: { label: 'Cutting down a tree', to: '/search?q=chop%20down%20a%20tree%20in%20my%20garden' },
  },

  /* ---- Permits with a location ------------------------------------------- */
  { id: 'night', group: 'permits', label: 'Night exemptions', nl: 'Nachtontheffingen', file: 'permits', kind: 'point', filter: ['type', 'night'], color: '#3b3f8f', source: GEM, about: 'Permission to stay open after closing time, once or permanently.', minzoom: 11 },
  { id: 'business', group: 'permits', label: 'Business activity permits', nl: 'Exploitatievergunningen', file: 'permits', kind: 'point', filter: ['type', 'business'], color: '#b8860b', source: GEM, about: 'Exploitatievergunning for cafés, restaurants and other businesses.', minzoom: 11 },
  { id: 'horeca', group: 'permits', label: 'Horeca permits', nl: 'Drank- en horecavergunningen', file: 'permits', kind: 'point', filter: ['type', 'horeca'], color: '#c2185b', source: GEM, about: 'Permits to serve alcohol (Alcoholwet).', minzoom: 11 },
];

export const layerById = (id: string) => LAYERS.find((l) => l.id === id);

/** Colour per surface lithology class used by the geology layer and the 3D soil view. */
export const LITHO: Record<string, { color: string; label: string; nl: string }> = {
  fill: { color: '#a39e95', label: 'Made ground', nl: 'Ophooglaag' },
  dune: { color: '#ecd27e', label: 'Dune sand', nl: 'Duinzand' },
  sand: { color: '#e3bf5b', label: 'Sand', nl: 'Zand' },
  clay: { color: '#7f9f5f', label: 'Clay', nl: 'Klei' },
  sandyclay: { color: '#a4b46a', label: 'Clay and sand', nl: 'Klei en zand' },
  peat: { color: '#7a5235', label: 'Peat', nl: 'Veen' },
  pleistocene: { color: '#d49a3c', label: 'Pleistocene sand', nl: 'Pleistoceen zand' },
};
