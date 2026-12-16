/* Onboarding: one welcome card, then one guided tour, all at once, before the first call.
   The tour walks through the features the three EXPO scenarios use, on real screens: each step
   opens an example search (`to`) and points at an element with `data-tour="<target>"`.
   A step whose element is not on the screen (for example the header language switch on a phone)
   is skipped. Nothing shows by itself later, during a call. */

import type { Ctx } from './expoQuestions';

export type L = { en: string; nl: string };

export interface TourStep {
  target: string;
  title: L;
  body: L;
  /** Open this page first. The tour returns to where it started when it ends. */
  to?: string;
  /** The topic of the call before this step, for a step that shows a follow-up question. */
  ctx?: Ctx;
}

const search = (q: string) => `/search?q=${encodeURIComponent(q)}`;

export const GUIDE: TourStep[] = [
  /* -- Asking -- */
  {
    to: '/',
    target: 'search',
    title: { en: 'Type what the caller says', nl: 'Typ wat de beller zegt' },
    body: {
      en: 'In their own words, a whole question or one word. You don’t need to know the official term.',
      nl: 'In hun eigen woorden, een hele vraag of één woord. U hoeft het officiële woord niet te kennen.',
    },
  },
  {
    to: '/',
    target: 'mic',
    title: { en: 'Or say it', nl: 'Of spreek het in' },
    body: {
      en: 'Click the microphone and repeat the question. Click again to stop. The audio is not saved.',
      nl: 'Klik op de microfoon en herhaal de vraag. Klik nog eens om te stoppen. Het geluid wordt niet bewaard.',
    },
  },

  /* -- Scenario 1 · a tree in the garden -- */
  {
    to: search('I want to chop down the tree in my garden'),
    target: 'matched',
    title: { en: 'Their words → the official word', nl: 'Hun woorden → het officiële woord' },
    body: {
      en: '“Chop down the tree” was matched to kapvergunning, the tree felling permit. Now you know what to look for.',
      nl: '“De boom omhakken” is gekoppeld aan kapvergunning. Nu weet u waar u naar zoekt.',
    },
  },
  {
    to: search('I want to chop down the tree in my garden'),
    target: 'factors',
    title: { en: 'Narrow it to the caller', nl: 'Verfijn het naar de beller' },
    body: {
      en: 'The answer depends on their situation. Tick what they tell you; skip what they don’t know. An address is checked in the WebGIS.',
      nl: 'Het antwoord hangt af van hun situatie. Vink aan wat ze vertellen; sla over wat ze niet weten. Een adres wordt gecontroleerd in de WebGIS.',
    },
  },
  {
    to: search('is the whole street protected?'),
    target: 'caller-address',
    title: { en: 'A question about a place: a map', nl: 'Een vraag over een plek: een kaart' },
    body: {
      en: 'Type the caller’s address once. The map shows what applies there and what is closest. “Open in WebGIS” shows it in 2D or 3D.',
      nl: 'Typ het adres van de beller één keer. De kaart laat zien wat daar geldt en wat het dichtstbij is. “Openen in WebGIS” toont het in 2D of 3D.',
    },
  },
  {
    to: search('my neighbour didn’t need a permit'),
    ctx: 'tree',
    target: 'followup',
    title: { en: 'Short follow-up questions', nl: 'Korte vervolgvragen' },
    body: {
      en: 'The next question is read in the context of the call: here, the tree. Not right? “Search it on its own”.',
      nl: 'De volgende vraag wordt gelezen binnen het gesprek: hier de boom. Klopt het niet? “Zoek de vraag los”.',
    },
  },

  /* -- Scenario 2 · clearing out mum’s flat -- */
  {
    to: search('my mum moved to a care home, what can I do with her furniture?'),
    target: 'didyoumean',
    title: { en: 'No exact match? Did you mean', nl: 'Geen precieze match? Bedoelde u' },
    body: {
      en: 'You get the closest official words. Pick one, or ask the caller a bit more.',
      nl: 'U krijgt de officiële woorden die het dichtst in de buurt komen. Kies er een, of vraag de beller iets meer.',
    },
  },
  {
    to: search('and her old fridge?'),
    target: 'dont-guess',
    title: { en: 'Nothing written down? Don’t guess', nl: 'Niets vastgelegd? Niet gokken' },
    body: {
      en: 'Say these words to the caller, then report the gap in one click. The team that owns it writes the answer.',
      nl: 'Zeg deze woorden tegen de beller en meld het gat met één klik. Het team dat erover gaat schrijft het antwoord.',
    },
  },

  /* -- Scenario 3 · help for dad -- */
  {
    to: search('how much per month?'),
    ctx: 'care',
    target: 'conflict',
    title: { en: 'Two sources disagree', nl: 'Twee bronnen zijn het oneens' },
    body: {
      en: 'Both are shown, with the words to say to the caller. Underlined words explain themselves when you click them.',
      nl: 'Beide worden getoond, met de woorden voor de beller. Onderstreepte woorden leggen zichzelf uit als u erop klikt.',
    },
  },
  {
    to: search('who is the CAK?'),
    target: 'abbr-answer',
    title: { en: 'Abbreviations, explained', nl: 'Afkortingen, uitgelegd' },
    body: {
      en: 'Ask “What does Wmo mean?” or “Who is the CAK?”: the full name, plain words and what to say to the caller.',
      nl: 'Vraag “Wat betekent Wmo?” of “Wie is het CAK?”: de volledige naam, gewone woorden en wat u tegen de beller zegt.',
    },
  },
  {
    target: 'lang',
    title: { en: 'Dutch or English', nl: 'Nederlands of Engels' },
    body: {
      en: 'Switch the whole screen, answers included. To give the caller the Dutch words, ask “What is this called in Dutch?”.',
      nl: 'Wissel het hele scherm, ook de antwoorden. Voor de Engelse woorden vraagt u “Hoe heet dit in het Engels?”.',
    },
  },

  /* -- Always there -- */
  {
    target: 'nav-reports',
    title: { en: 'My reports', nl: 'Mijn meldingen' },
    body: {
      en: 'Everything you reported, and how far it is.',
      nl: 'Alles wat u heeft gemeld, en hoe ver het is.',
    },
  },
  {
    target: 'help',
    title: { en: 'Forgot something?', nl: 'Iets vergeten?' },
    body: {
      en: 'Ask the help assistant, any time. You can take this tour again there.',
      nl: 'Vraag het de hulpassistent, op elk moment. Daar kunt u deze rondleiding opnieuw doen.',
    },
  },
];

/* ---- the welcome: one card before the tour ---------------------------------------------------- */
export const WELCOME = {
  title: { en: 'Welcome to WEGWIJS', nl: 'Welkom bij WEGWIJS' },
  body: {
    en: 'The knowledge search for the KCC. Find the right answer while the caller is still on the line.',
    nl: 'De kenniszoeker voor het KCC. Vind het juiste antwoord terwijl de beller nog aan de lijn is.',
  },
  points: [
    { en: 'One answer, from a checked source', nl: 'Eén antwoord, uit een gecontroleerde bron' },
    { en: 'The words to say to the caller', nl: 'De woorden om tegen de beller te zeggen' },
    { en: 'A short tour now, so nothing gets in your way during a call', nl: 'Nu een korte rondleiding, zodat er tijdens een gesprek niets in de weg zit' },
  ],
} satisfies { title: L; body: L; points: L[] };
