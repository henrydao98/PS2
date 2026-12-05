import type { Related } from './content';

/* Questions about a place or an area are answered on a map ("when to use a map and how").
   Places → a list sorted by distance to the caller. Areas → "is this address inside?". */

export interface MapAnswer {
  id: string;
  crumb: string;
  kind: 'places' | 'areas' | 'soil';
  headline: string;
  body: string;
  nl?: { crumb: string; headline: string; body: string };
  /** Layers shown on the map; the first one is listed / checked. */
  layers: string[];
  center: [number, number];
  zoom: number;
  /** For areas: how to say the result. */
  inside?: string;
  outside?: string;
  related: Related[];
  demo?: boolean;
}

export const MAP_ANSWERS: Record<string, MapAnswer> = {
  dropoff: {
    id: 'dropoff',
    crumb: 'waste drop-off points',
    kind: 'places',
    headline: 'Den Haag has 3 waste drop-off points. Residents bring bulky and hazardous waste there for free.',
    body: 'Bring a valid ID and the municipal waste pass. Open Monday to Saturday. Up to 3 m³ per visit is free.',
    nl: { crumb: 'afvalbrengstations', headline: 'Den Haag heeft 3 afvalbrengstations. Inwoners brengen grofvuil en klein chemisch afval daar gratis.', body: 'Neem een geldig legitimatiebewijs en de afvalpas mee. Open van maandag tot en met zaterdag. Tot 3 m³ per bezoek is gratis.' },
    layers: ['dropoff', 'waste-areas'],
    center: [4.29, 52.06],
    zoom: 11.8,
    related: [
      { q: 'Book a bulky waste pickup instead', to: '/result/bulky-pickup', hint: 'most looked at next' },
      { q: 'Which waste can go to a drop-off point?', to: '/result/dropoff-points' },
      { q: 'Hazardous waste: where does it go?', to: '/result/hazardous-waste' },
    ],
  },
  library: {
    id: 'library',
    crumb: 'libraries',
    kind: 'places',
    headline: 'There are 18 public libraries in Den Haag. The Centrale Bibliotheek is at Spui 68, next to City Hall.',
    body: 'Membership is free for children up to 18. Opening hours differ per branch.',
    nl: { crumb: 'bibliotheken', headline: 'Er zijn 18 openbare bibliotheken in Den Haag. De Centrale Bibliotheek zit aan het Spui 68, naast het stadhuis.', body: 'Lidmaatschap is gratis tot 18 jaar. Openingstijden verschillen per vestiging.' },
    layers: ['library'],
    center: [4.3, 52.07],
    zoom: 11.8,
    related: [{ q: 'Digital help at the library (Digisterker)', to: 'library' }],
  },
  toilet: {
    id: 'toilet',
    crumb: 'public toilets',
    kind: 'places',
    headline: 'Den Haag has 69 public toilets. The list shows opening hours and whether they are wheelchair accessible.',
    body: 'Most toilets in the centre and at the beach are open 24/7. Some urinals are only open at weekends.',
    nl: { crumb: 'openbare toiletten', headline: 'Den Haag heeft 69 openbare toiletten. De lijst laat openingstijden en rolstoeltoegankelijkheid zien.', body: 'De meeste toiletten in het centrum en aan het strand zijn 24/7 open. Sommige plaszuilen zijn alleen in het weekend open.' },
    layers: ['toilet'],
    center: [4.3, 52.08],
    zoom: 12,
    related: [{ q: 'Report a dirty or broken toilet', to: '/reports' }],
  },
  pool: {
    id: 'pool',
    crumb: 'swimming pools',
    kind: 'places',
    headline: 'There are 6 municipal swimming pools in Den Haag.',
    body: 'Swimming lessons for children are booked per pool. Residents with a Ooievaarspas get a discount.',
    nl: { crumb: 'zwembaden', headline: 'Er zijn 6 gemeentelijke zwembaden in Den Haag.', body: 'Zwemles voor kinderen boekt u per zwembad. Met een Ooievaarspas krijgt u korting.' },
    layers: ['pool'],
    center: [4.29, 52.065],
    zoom: 11.6,
    related: [{ q: 'Discount with the Ooievaarspas', to: 'ooievaarspas' }],
  },
  office: {
    id: 'office',
    crumb: 'City Hall and district offices',
    kind: 'places',
    headline: 'City Hall is at Spui 70. Each of the 8 districts also has its own office for passports, ID cards and registering.',
    body: 'Most counters work by appointment only. Book online or call 14 070.',
    nl: { crumb: 'stadhuis en stadsdeelkantoren', headline: 'Het stadhuis is aan het Spui 70. Elk van de 8 stadsdelen heeft ook een eigen kantoor voor paspoorten, ID-kaarten en inschrijven.', body: 'De meeste balies werken alleen op afspraak. Maak online een afspraak of bel 14 070.' },
    layers: ['office', 'townhall', 'districts'],
    center: [4.3, 52.07],
    zoom: 11.4,
    related: [{ q: 'Make an appointment for a passport', to: 'passport' }],
  },
  hospital: {
    id: 'hospital',
    crumb: 'hospitals and GGD',
    kind: 'places',
    headline: 'Hospitals in Den Haag, and GGD Haaglanden for vaccinations and public health.',
    body: 'For an emergency the caller dials 112. For urgent care outside office hours: the GP out-of-hours service (huisartsenpost).',
    nl: { crumb: 'ziekenhuizen en GGD', headline: 'Ziekenhuizen in Den Haag, en GGD Haaglanden voor vaccinaties en publieke gezondheid.', body: 'Bij een noodgeval belt de beller 112. Voor spoed buiten kantoortijd: de huisartsenpost.' },
    layers: ['hospital', 'ggd'],
    center: [4.3, 52.07],
    zoom: 11.6,
    related: [{ q: 'Help at home after a hospital stay (Wmo)', to: '/result/wmo-support' }],
  },
  garage: {
    id: 'garage',
    crumb: 'parking garages',
    kind: 'places',
    headline: 'There are 29 public parking garages in Den Haag, most of them in the centre and in Scheveningen.',
    body: 'Residents with a parking permit can get a cheaper garage subscription in some garages.',
    nl: { crumb: 'parkeergarages', headline: 'Er zijn 29 openbare parkeergarages in Den Haag, de meeste in het centrum en in Scheveningen.', body: 'Bewoners met een parkeervergunning kunnen in sommige garages een goedkoper abonnement krijgen.' },
    layers: ['garage', 'parking-paid'],
    center: [4.3, 52.08],
    zoom: 12,
    related: [{ q: 'Parking permit areas', to: '/result/paid-parking-zones' }],
  },
  fireworks: {
    id: 'fireworks',
    crumb: 'fireworks-free zones',
    kind: 'areas',
    headline: 'Fireworks are not allowed in the fireworks-free zones, also not on New Year’s Eve.',
    body: 'Check the caller’s address to see if it is inside a zone. Outside the zones, consumer fireworks may only be set off on 31 December from 18:00 to 1 January 02:00.',
    nl: { crumb: 'vuurwerkvrije zones', headline: 'In de vuurwerkvrije zones mag geen vuurwerk worden afgestoken, ook niet op oudejaarsavond.', body: 'Controleer het adres van de beller om te zien of het in een zone ligt. Buiten de zones mag consumentenvuurwerk alleen op 31 december van 18.00 tot 1 januari 02.00 uur.' },
    layers: ['fireworks'],
    center: [4.29, 52.08],
    zoom: 11.6,
    inside: 'is inside the fireworks-free zone',
    outside: 'is not in a fireworks-free zone',
    demo: true,
    related: [{ q: 'Report fireworks nuisance', to: '/reports' }],
  },
  camera: {
    id: 'camera',
    crumb: 'camera surveillance',
    kind: 'areas',
    headline: 'The mayor decides where the municipality watches public space with cameras. These are the current areas.',
    body: 'Signs show where cameras are. Images are kept for 28 days, unless the police need them.',
    nl: { crumb: 'cameratoezicht', headline: 'De burgemeester bepaalt waar de gemeente de openbare ruimte met camera’s bekijkt. Dit zijn de huidige gebieden.', body: 'Borden laten zien waar camera’s hangen. Beelden worden 28 dagen bewaard, tenzij de politie ze nodig heeft.' },
    layers: ['camera'],
    center: [4.3, 52.07],
    zoom: 11.8,
    inside: 'is inside a camera surveillance area',
    outside: 'is not in a camera surveillance area',
    demo: true,
    related: [{ q: 'Ask to see camera images', to: 'camera images' }],
  },
  heritage: {
    id: 'heritage',
    crumb: 'monuments and protected cityscapes',
    kind: 'areas',
    headline: 'Den Haag has about 2,200 monuments and 20 protected cityscapes. Building, painting and cutting trees there have extra rules.',
    body: 'A monument needs a permit for almost every change, also inside. In a protected cityscape the outside of the building and the trees are protected.',
    nl: { crumb: 'monumenten en beschermde stadsgezichten', headline: 'Den Haag heeft zo’n 2.200 monumenten en 20 beschermde stadsgezichten. Bouwen, schilderen en bomen kappen hebben daar extra regels.', body: 'Voor een monument is voor bijna elke verandering een vergunning nodig, ook binnen. In een beschermd stadsgezicht zijn de buitenkant en de bomen beschermd.' },
    layers: ['cityscapes', 'monuments', 'archaeology'],
    center: [4.295, 52.08],
    zoom: 12.2,
    inside: 'is inside the protected cityscape',
    outside: 'is not in a protected cityscape',
    related: [
      { q: 'Do I need a permit for a dormer on a monument?', to: 'environmental permit' },
      { q: 'Cutting down a tree in a protected cityscape', to: 'chop down a tree in my garden' },
    ],
  },
  soil: {
    id: 'soil',
    crumb: 'soil and groundwater',
    kind: 'soil',
    headline: 'Soil and groundwater have depth, so they are shown in 3D: pick an address and look underground.',
    body: 'You see the soil layers down to about 24 m below NAP and how deep the groundwater is, measured in the nearest municipal wells. Useful for questions about wet basements, foundations and digging.',
    nl: { crumb: 'bodem en grondwater', headline: 'Bodem en grondwater hebben diepte, dus die ziet u in 3D: kies een adres en kijk onder de grond.', body: 'U ziet de bodemlagen tot ongeveer 24 m onder NAP en hoe diep het grondwater zit, gemeten in de dichtstbijzijnde peilbuizen. Handig bij vragen over natte kelders, funderingen en graven.' },
    layers: ['geology', 'wells'],
    center: [4.29, 52.075],
    zoom: 12,
    related: [{ q: 'Wet basement: who is responsible?', to: 'groundwater nuisance' }],
  },
};
