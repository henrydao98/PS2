import type { Related } from './content';
import type { Ctx } from './expoQuestions';

/* "What is this called in Dutch?" — for callers who pass the information on to someone who only
   reads Dutch. Per topic: the words the agent will need, one ready sentence to read out or send,
   and the search that opens the same answer with the screen in Dutch. */

export interface GlossaryWord {
  en: string;
  nl: string;
  /** Short explanation, in English and Dutch. */
  note?: { en: string; nl: string };
}

export interface Glossary {
  topic: Ctx;
  title: { en: string; nl: string };
  words: GlossaryWord[];
  /** A sentence the agent can read out or send. `nl` is the one to give the caller. */
  sentence: { nl: string; en: string };
  /** The same answer, asked in Dutch (opened with the screen switched to Dutch). */
  queryNl: string;
  /** The same answer, asked in English. */
  queryEn: string;
  /** How to ask for this page on its own. */
  ask: string;
}

export const GLOSSARY: Record<Ctx, Glossary> = {
  care: {
    topic: 'care',
    title: { en: 'Help at home (Wmo)', nl: 'Hulp thuis (Wmo)' },
    words: [
      { en: 'help at home', nl: 'hulp thuis', note: { en: 'The general words people use.', nl: 'De gewone woorden die mensen gebruiken.' } },
      { en: 'Social Support Act', nl: 'Wmo (Wet maatschappelijke ondersteuning)', note: { en: 'The law the help comes from. In Dutch people just say “de Wmo”.', nl: 'De wet waar de hulp uit komt. Mensen zeggen gewoon “de Wmo”.' } },
      { en: 'stairlift', nl: 'traplift' },
      { en: 'household help', nl: 'hulp bij het huishouden' },
      { en: 'request for help (the report)', nl: 'melding (Wmo-melding)', note: { en: 'The first step: telling the municipality that help is needed.', nl: 'De eerste stap: de gemeente laten weten dat hulp nodig is.' } },
      { en: 'kitchen-table conversation', nl: 'keukentafelgesprek', note: { en: 'The talk at home about what help is needed.', nl: 'Het gesprek thuis over welke hulp nodig is.' } },
      { en: 'personal contribution', nl: 'eigen bijdrage', note: { en: 'The amount per month, collected by the CAK.', nl: 'Het bedrag per maand, geïnd door het CAK.' } },
    ],
    sentence: {
      nl: 'Via de Wmo kan de gemeente hulp geven zodat u thuis kunt blijven wonen, bijvoorbeeld een traplift of hulp bij het huishouden. Eerst wordt er een melding gedaan bij de gemeente; dat mag ook een familielid doen. Daarna komt er iemand bij u thuis voor een keukentafelgesprek. Voor de meeste hulp betaalt u een eigen bijdrage per maand via het CAK.',
      en: 'Through the Wmo the municipality can give help so you can keep living at home, for example a stairlift or household help. First a report is made to the municipality; a family member may do this. Then someone comes to your home for a kitchen-table conversation. For most help you pay a personal contribution per month through the CAK.',
    },
    queryNl: 'hulp thuis voor mijn vader',
    queryEn: 'help at home for my father',
    ask: 'what is help at home called in dutch?',
  },
  tree: {
    topic: 'tree',
    title: { en: 'Cutting down a tree', nl: 'Een boom kappen' },
    words: [
      { en: 'to cut down a tree', nl: 'een boom kappen' },
      { en: 'tree felling permit', nl: 'kapvergunning', note: { en: 'Officially an environmental permit for felling (omgevingsvergunning).', nl: 'Officieel een omgevingsvergunning voor het kappen.' } },
      { en: 'duty to replant', nl: 'herplantplicht', note: { en: 'Plant a new tree within 12 months after felling.', nl: 'Binnen 12 maanden na het kappen een nieuwe boom planten.' } },
      { en: 'protected cityscape', nl: 'beschermd stadsgezicht' },
      { en: 'trunk thickness', nl: 'stamdiameter', note: { en: 'Measured at 1.30 m above the ground.', nl: 'Gemeten op 1,30 m boven de grond.' } },
      { en: 'back garden', nl: 'achtertuin' },
    ],
    sentence: {
      nl: 'Voor het kappen van een boom in uw tuin heeft u meestal een kapvergunning nodig. In een beschermd stadsgezicht geldt dat al vanaf een stam van 10 cm. Na het kappen plant u binnen 12 maanden een nieuwe boom (herplantplicht).',
      en: 'To cut down a tree in your garden you usually need a tree felling permit. In a protected cityscape this already applies from a trunk of 10 cm. After felling you plant a new tree within 12 months (duty to replant).',
    },
    queryNl: 'mag ik een boom kappen in mijn tuin?',
    queryEn: 'can I cut down a tree in my garden?',
    ask: 'what is a tree felling permit called in dutch?',
  },
  waste: {
    topic: 'waste',
    title: { en: 'Bulky waste', nl: 'Grofvuil' },
    words: [
      { en: 'bulky waste', nl: 'grofvuil', note: { en: 'Furniture, mattresses and other big things.', nl: 'Meubels, matrassen en andere grote spullen.' } },
      { en: 'have bulky waste picked up', nl: 'grofvuil laten ophalen' },
      { en: 'waste drop-off point', nl: 'afvalbrengstation' },
      { en: 'pickup day', nl: 'ophaaldag' },
      { en: 'fridge', nl: 'koelkast' },
      { en: 'household waste', nl: 'huisvuil' },
    ],
    sentence: {
      nl: 'De gemeente haalt grofvuil gratis op, tot 2 m³ per keer, op de vaste ophaaldag. Aan het eind van de maand kan dat 2 tot 3 weken duren. U kunt het ook zelf naar een afvalbrengstation brengen.',
      en: 'The municipality picks up bulky waste for free, up to 2 m³ each time, on the fixed pickup day. At the end of the month this can take 2 to 3 weeks. You can also bring it to a waste drop-off point yourself.',
    },
    queryNl: 'grofvuil laten ophalen',
    queryEn: 'can the municipality pick up old furniture?',
    ask: 'what is bulky waste called in dutch?',
  },
};

/* ---- abbreviations asked on the search page ("Who is the CAK?") ------------------------------- */

/** Care abbreviations: asking about one keeps the conversation on help at home. */
export const CARE_CODES = ['Wmo', 'CAK', 'Wlz', 'PGB', 'CIZ', 'ZIN', 'SVB', 'HHT'];

/** Where to go next for one abbreviation. */
export const ABBR_NEXT: Record<string, { en: Related; nl: Related }> = {
  Wmo: { en: { q: 'What help can he get at home?', to: 'help at home for my father' }, nl: { q: 'Welke hulp kan hij thuis krijgen?', to: 'hulp thuis voor mijn vader' } },
  CAK: { en: { q: 'What is the letter from the CAK about?', to: '/result/cak' }, nl: { q: 'Waar gaat de brief van het CAK over?', to: '/result/cak' } },
};

/** Plain Dutch, for the abbreviations callers ask about most. */
export const ABBR_PLAIN_NL: Record<string, string> = {
  Wmo: 'De wet waarmee de gemeente mensen helpt om thuis te blijven wonen, bijvoorbeeld met een traplift, hulp bij het huishouden of vervoer.',
  CAK: 'Het landelijke kantoor dat de eigen bijdrage voor Wmo-hulp berekent en int. Het CAK stuurt de brieven over het bedrag.',
  Wlz: 'De wet voor mensen die de hele dag zorg of toezicht nodig hebben, bijvoorbeeld in een verpleeghuis. Dit regelt de gemeente niet.',
  PGB: 'Geld om de hulp zelf te regelen, in plaats van hulp die de gemeente regelt.',
  BRP: 'Het register van wie op welk adres woont.',
  CIZ: 'Beslist wie langdurige zorg (Wlz) krijgt, bijvoorbeeld een plek in een verpleeghuis.',
  VTH: 'Het team en het proces dat vergunningen geeft, controleert of mensen zich aan de regels houden, en optreedt als dat niet zo is.',
};

/** Next questions after a care abbreviation, in the order of the EXPO script. */
export const ABBR_CARE_RELATED: { en: Related[]; nl: Related[] } = {
  en: [
    { q: 'How much will he have to pay per month?', to: 'how much will he have to pay per month?', hint: 'most looked at next' },
    { q: 'Can I arrange this for him?', to: 'can I arrange this for him?' },
    { q: 'What is the kitchen-table conversation?', to: 'what is a keukentafelgesprek?' },
  ],
  nl: [
    { q: 'Hoeveel moet hij per maand betalen?', to: 'hoeveel moet hij per maand betalen?', hint: 'hierna vaak bekeken' },
    { q: 'Mag ik dit voor hem regelen?', to: 'mag ik dit voor hem regelen?' },
    { q: 'Wat is een keukentafelgesprek?', to: 'wat is een keukentafelgesprek?' },
  ],
};
