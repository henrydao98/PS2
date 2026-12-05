import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

/* Two screen languages. The interface text is written in English and looked up in NL below.
   Content that has a Dutch version carries it itself (see `pick`). Anything without a
   translation simply stays English, so nothing ever shows a raw key. */

export type Lang = 'en' | 'nl';

const NL: Record<string, string> = {
  // header / footer
  Topics: 'Onderwerpen',
  Map: 'Kaart',
  Abbreviations: 'Afkortingen',
  'My reports': 'Mijn meldingen',
  'The municipality': 'De gemeente',
  'Déjà vu · KCC knowledge search': 'Déjà vu · KCC kenniszoeker',
  'Prototype knowledge search for the KCC customer service. Not an official website of the municipality.':
    'Prototype kenniszoeker voor de KCC-klantenservice. Geen officiële website van de gemeente.',
  'Design system': 'Ontwerpsysteem',
  'About this tool': 'Over deze tool',
  'Demo scenarios': 'Demoscenario’s',
  // home
  Home: 'Home',
  Search: 'Zoeken',
  'What are you looking for?': 'Waar zoekt u naar?',
  'Most asked today': 'Vandaag het meest gevraagd',
  // search bar
  'a question, or a word…': 'een vraag, of een woord…',
  'Listening…': 'Luistert…',
  'Search for a question or a word': 'Zoek een vraag of een woord',
  'Say it instead of typing': 'Inspreken in plaats van typen',
  'Stop listening': 'Stop met luisteren',
  Clear: 'Wissen',
  'Listening through your headset. Click stop to finish. Audio is not saved.':
    'Luistert via uw headset. Klik op stop om te eindigen. Geluid wordt niet bewaard.',
  'Nothing was heard. Check that the headset is connected and the browser may use the microphone — or type instead.':
    'Er is niets gehoord. Controleer of de headset is aangesloten en de browser de microfoon mag gebruiken — of typ de vraag.',
  'Say it instead of typing — click the microphone, click again to stop. Check the text before you search.':
    'Spreek het in — klik op de microfoon, klik nog eens om te stoppen. Controleer de tekst voordat u zoekt.',
  // answer
  'Direct answer': 'Direct antwoord',
  Simpler: 'Eenvoudiger',
  'Official wording': 'Officiële tekst',
  'Plain-language version. Switch to Official wording above if the caller needs the exact text.':
    'Versie in eenvoudige taal. Kies hierboven Officiële tekst als de beller de precieze tekst nodig heeft.',
  Conditions: 'Voorwaarden',
  'Open earlier version': 'Eerdere versie openen',
  'What to say to the caller': 'Wat u tegen de beller zegt',
  'Report this conflict': 'Meld deze tegenstrijdigheid',
  'The knowledge officers decide which source is right.': 'De kennisbeheerders bepalen welke bron klopt.',
  'Open the full procedure': 'Open de volledige procedure',
  'Something wrong or missing? Report it': 'Klopt er iets niet of mist er iets? Meld het',
  'People usually ask this next': 'Hierna vragen mensen meestal',
  'This answer helped the caller': 'Dit antwoord hielp de beller',
  'Narrow this answer': 'Antwoord verfijnen',
  'Fill in what you know. You can skip the rest. Nothing is saved.': 'Vul in wat u weet. De rest mag u overslaan. Er wordt niets bewaard.',
  'Clear all': 'Alles wissen',
  'Based on what you filled in.': 'Op basis van wat u invulde.',
  'Show the general answer': 'Toon het algemene antwoord',
  'Last updated': 'Laatst bijgewerkt',
  'Still current': 'Nog actueel',
  'Newest version shown': 'Nieuwste versie getoond',
  // abbreviations
  'Language tools: abbreviations': 'Taalhulp: afkortingen',
  'All abbreviations': 'Alle afkortingen',
  'Search for an abbreviation': 'Zoek een afkorting',
  'Dots, spaces and capitals do not matter.': 'Punten, spaties en hoofdletters maken niet uit.',
  'All departments': 'Alle afdelingen',
  'No abbreviation found.': 'Geen afkorting gevonden.',
  'Open the full list': 'Open de volledige lijst',
  // report modal
  'Report this': 'Meld dit',
  'Reports go to the knowledge officers, then to the team that owns the subject. You can follow it in My reports.':
    'Meldingen gaan naar de kennisbeheerders en daarna naar het team dat over het onderwerp gaat. U volgt het in Mijn meldingen.',
  'What is wrong or missing?': 'Wat klopt er niet of wat mist er?',
  'Anything the caller said that helps? (optional)': 'Zei de beller iets wat helpt? (optioneel)',
  'No names or personal details': 'Geen namen of persoonsgegevens',
  Cancel: 'Annuleren',
  'Send report': 'Melding versturen',
  // results / no match
  'Often needed with this': 'Vaak nodig hierbij',
  'All results': 'Alle resultaten',
  'Did you mean': 'Bedoelde u',
  'People have asked these': 'Dit hebben mensen gevraagd',
  'Still not it? Don’t guess.': 'Nog steeds niet? Ga niet gokken.',
  'Tell the caller': 'Zeg tegen de beller',
  // map
  'Search an address or a place': 'Zoek een adres of een plek',
  Layers: 'Kaartlagen',
  'What applies here': 'Wat geldt hier',
  'Areas where a rule applies': 'Gebieden waar een regel geldt',
  Places: 'Plekken',
  'Zones and background layers': 'Zones en achtergrondlagen',
  'Permits with a location': 'Vergunningen met een locatie',
  'Below ground': 'Onder de grond',
  // sprint 3 demo
  "Make it simpler": "Maak het eenvoudiger",
  "Wording": "Formulering",
  "of": "van",
  "filled": "ingevuld",
  "questions": "vragen",
  "Something wrong or missing in this answer": "Er klopt iets niet of mist iets in dit antwoord",
  "Thanks — this helps us rank answers.": "Bedankt — dit helpt ons antwoorden te ordenen.",
  "Add a question that is missing.": "Voeg een vraag toe die ontbreekt.",
  "Add what you were looking for.": "Voeg toe wat u zocht.",
  "Skip to content": "Naar de inhoud",
  "Report": "Melding",
  "sent. A knowledge officer picks it up.": "verstuurd. Een kennisbeheerder pakt het op.",
  "See My reports": "Bekijk Mijn meldingen",
  "Your search": "Uw zoekopdracht",
  "is added to the report.": "wordt aan de melding toegevoegd.",
  "not confirmed": "niet bevestigd",
  "municipality word": "gemeentewoord",
  "Also called": "Ook wel",
  "In other municipalities": "In andere gemeenten",
  "This helped": "Dit hielp",
  "Suggest a better wording": "Stel een betere formulering voor",
  "Better wording for": "Betere formulering voor",
  "Meaning of": "Betekenis van",
  "Difficult word — click for the meaning": "Moeilijk woord — klik voor de betekenis",
  "click to look it up": "klik om op te zoeken",
  "Look up this abbreviation": "Zoek deze afkorting op",
  "Thanks. We keep explanations that help.": "Bedankt. Uitleg die helpt houden we.",
  "Close": "Sluiten",
  "no match": "geen match",
  "results for": "resultaten voor",
  "searched": "doorzocht",
  "sources": "bronnen",
  "result": "resultaat",
  "results": "resultaten",
  "for": "voor",
  "SEARCHED AS": "GEZOCHT ALS",
  "Not what you meant?": "Niet wat u bedoelde?",
  "Also show outdated and not verified information": "Toon ook verouderde en niet-geverifieerde informatie",
  "is a broad word.": "is een breed woord.",
  "It is used in": "Het komt voor in",
  "topics. Pick the topic on the left that fits the question — each topic shows its official word.": "onderwerpen. Kies links het onderwerp dat bij de vraag past — elk onderwerp toont het officiële woord.",
  "Official word for this topic": "Officieel woord voor dit onderwerp",
  "Search for": "Zoek op",
  "People often search this instead": "Mensen zoeken vaak dit",
  "Matched to the official word": "Gekoppeld aan het officiële woord",
  "The answer depends on the situation. Narrow it down on the left.": "Het antwoord hangt af van de situatie. Verfijn het links.",
  "Fill in what you know. You can skip the rest.": "Vul in wat u weet. De rest mag u overslaan.",
  "Checking in the WebGIS…": "Controleren in de WebGIS…",
  "Nothing is saved.": "Er wordt niets bewaard.",
  "Based on": "Op basis van",
  "Checked against": "Gecontroleerd met",
  "Open the source": "Open de bron",
  "This answer does not fit the situation": "Dit antwoord past niet bij de situatie",
  "Something wrong? Report it": "Klopt er iets niet? Meld het",
  "WebGIS check": "WebGIS-controle",
  "Protected area": "Beschermd gebied",
  "Not protected": "Niet beschermd",
  "No protection here": "Hier geen bescherming",
  "Checking…": "Controleren…",
  "Closest protected tree row": "Dichtstbijzijnde beschermde bomenrij",
  "General results. Tick what you know on the left to get a direct answer.": "Algemene resultaten. Vink links aan wat u weet voor een direct antwoord.",
  "Fits this situation": "Past bij deze situatie",
  "Also related": "Ook gerelateerd",
  "Outdated": "Verouderd",
  "optional": "optioneel",
  "click to change": "klik om te wijzigen",
  "Street and number": "Straat en huisnummer",
  "Check address": "Adres controleren",
  "Use example": "Gebruik voorbeeld",
  "Check": "Controleer",
  "The WebGIS checks protected cityscapes, the urban green network and protected tree rows.": "De WebGIS controleert beschermde stadsgezichten, de groene hoofdstructuur en beschermde bomenrijen.",
  "Address not found in Den Haag. Check the spelling, or use the example.": "Adres niet gevonden in Den Haag. Controleer de spelling of gebruik het voorbeeld.",
  "Address not found in Den Haag.": "Adres niet gevonden in Den Haag.",
  "Address": "Adres",
  "Front or back garden": "Voor- of achtertuin",
  "How thick the trunk is": "Hoe dik de stam is",
  "Owner or tenant": "Eigenaar of huurder",
  "Answer on the map": "Antwoord op de kaart",
  "Caller’s address": "Adres van de beller",
  "Closest to the caller": "Het dichtst bij de beller",
  "places": "plekken",
  "areas": "gebieden",
  "See all": "Bekijk alle",
  "in the WebGIS": "in de WebGIS",
  "demo data": "demodata",
  "demo": "demo",
  "Look underground in 3D": "Kijk onder de grond in 3D",
  "Look underground at": "Kijk onder de grond bij",
  "Look underground at the example address": "Kijk onder de grond bij het voorbeeldadres",
  "Opens the WebGIS in 3D with a cut-away of the soil at the address: layers, groundwater level and the nearest well.": "Opent de WebGIS in 3D met een doorsnede van de bodem op het adres: lagen, grondwaterstand en de dichtstbijzijnde peilbuis.",
  "Demo data: real areas, example rule.": "Demodata: echte gebieden, voorbeeldregel.",
  "wheelchair accessible": "rolstoeltoegankelijk",
  "What it says": "Wat er staat",
  "Documents": "Documenten",
  "History": "Geschiedenis",
  "Back to results": "Terug naar de resultaten",
  "On the map": "Op de kaart",
  "See the": "Bekijk de",
  "documents": "documenten",
  "See the document": "Bekijk het document",
  "Caller asks something this page does not answer?": "Vraagt de beller iets waar deze pagina geen antwoord op geeft?",
  "Report missing information": "Meld ontbrekende informatie",
  "Missing information on": "Ontbrekende informatie op",
  "Something wrong on": "Er klopt iets niet op",
  "Not verified": "Niet geverifieerd",
  "Still the current decision": "Nog het geldende besluit",
  "Open in WebGIS": "Open in WebGIS",
  "Interactive map of Den Haag": "Interactieve kaart van Den Haag",
  "Map panel": "Kaartpaneel",
  "Address to look underground…": "Adres om onder de grond te kijken…",
  "Search an address, place or layer": "Zoek een adres, plek of kaartlaag",
  "Search the map": "Zoek op de kaart",
  "Hide panel": "Paneel verbergen",
  "Show panel": "Paneel tonen",
  "Show on the map": "Toon op de kaart",
  "Addresses": "Adressen",
  "Street": "Straat",
  "Postcode": "Postcode",
  "Show places": "Toon plekken",
  "Click anywhere in Den Haag to look underground": "Klik ergens in Den Haag om onder de grond te kijken",
  "Aerial photo": "Luchtfoto",
  "Aerial": "Luchtfoto",
  "2D or 3D": "2D of 3D",
  "Look underground: soil layers and groundwater": "Kijk onder de grond: bodemlagen en grondwater",
  "Underground": "Ondergrond",
  "Zoom in": "Inzoomen",
  "Zoom out": "Uitzoomen",
  "Point north": "Noorden boven",
  "Loading the map…": "Kaart laden…",
  "Click to zoom in": "Klik om in te zoomen",
  "Summary copied. Paste it in the call notes.": "Samenvatting gekopieerd. Plak het in de gespreksnotitie.",
  "What applies at this spot?": "Wat geldt op deze plek?",
  "Click anywhere on the map, or search an address. You get the rules for that spot, the places nearby and what is underground.": "Klik ergens op de kaart of zoek een adres. U ziet de regels voor die plek, wat er in de buurt is en wat er onder de grond zit.",
  "Try the example address": "Probeer het voorbeeldadres",
  "Look underground": "Kijk onder de grond",
  "About": "Over",
  "Source": "Bron",
  "real areas, example rule (demo)": "echte gebieden, voorbeeldregel (demo)",
  "Zoom to layer": "Zoom naar laag",
  "When the map helps": "Wanneer de kaart helpt",
  "Use the map when the question is about a place or an area — not about a person’s situation. Areas and places are flat, so they are shown in 2D. Soil and groundwater have depth, so they get 3D.": "Gebruik de kaart als de vraag over een plek of gebied gaat — niet over iemands situatie. Gebieden en plekken zijn plat, dus 2D. Bodem en grondwater hebben diepte, dus 3D.",
  "Where": "Waar",
  "Rules at this spot": "Regels op deze plek",
  "Heritage, trees and green": "Erfgoed, bomen en groen",
  "Soil and groundwater": "Bodem en grondwater",
  "Nearby": "In de buurt",
  "Selected spot": "Gekozen plek",
  "Look underground here": "Kijk hier onder de grond",
  "Copy summary": "Kopieer samenvatting",
  "On this spot": "Op deze plek",
  "Hide layer": "Verberg laag",
  "Show layer": "Toon laag",
  "Rules marked “demo” use real areas with an example rule. Everything else comes from the municipal open data, PDOK and OpenStreetMap.": "Regels met “demo” gebruiken echte gebieden met een voorbeeldregel. De rest komt uit de open data van de gemeente, PDOK en OpenStreetMap.",
  "Back to the map": "Terug naar de kaart",
  "Underground · 3D": "Ondergrond · 3D",
  "Pick a spot": "Kies een plek",
  "Digging…": "Graven…",
  "Soil and groundwater here": "Bodem en grondwater hier",
  "Click a spot on the map. You see the soil layers down to about 24 metres below sea level (NAP), and how deep the groundwater is.": "Klik op een plek op de kaart. U ziet de bodemlagen tot ongeveer 24 meter onder NAP en hoe diep het grondwater zit.",
  "Use the example address": "Gebruik het voorbeeldadres",
  "Groundwater": "Grondwater",
  "below the street": "onder de straat",
  "Street level": "Straatniveau",
  "Top layer": "Bovenste laag",
  "Depth stretched": "Diepte uitgerekt",
  "Nearest groundwater well": "Dichtstbijzijnde peilbuis",
  "Well": "Peilbuis",
  "Lowest – highest": "Laagste – hoogste",
  "to": "tot",
  "Measurements": "Metingen",
  "last": "laatste",
  "Indicative, not a borehole. Built from the municipal geological map (top layers), typical thicknesses of the deeper layers and the groundwater measured in the municipal wells nearby.": "Indicatief, geen boring. Opgebouwd uit de gemeentelijke geologische kaart (bovenlagen), gangbare diktes van de diepere lagen en het grondwater gemeten in de peilbuizen in de buurt.",
  "Geological map": "Geologische kaart",
  "Soil column": "Bodemkolom",
  "m NAP (Amsterdam Ordnance Datum). Hover a layer to light it up in 3D.": "m NAP (Normaal Amsterdams Peil). Wijs een laag aan om hem in 3D op te lichten.",
  "final demo": "einddemo",
  "Three calls, start to finish": "Drie gesprekken, van begin tot eind",
  "Start scenario": "Start scenario",
  "Restart": "Opnieuw",
  "Starts with the screen in Dutch": "Begint met het scherm in het Nederlands",
  "Coverage check": "Dekkingscheck",
  "Every feature is shown in at least one scenario.": "Elke functie komt in minstens één scenario voor.",
  "Feature": "Functie",
  "When to use a map, and how": "Wanneer een kaart, en hoe",
  "Open the WebGIS": "Open de WebGIS",
  "Look underground (3D)": "Kijk onder de grond (3D)",
  "Waste areas": "Afvalgebieden",
  "Permits in 3D": "Vergunningen in 3D",
};

interface LangCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (en: string) => string;
}

const Ctx = createContext<LangCtx | null>(null);
const KEY = 'dejavu.lang.v1';

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const v = localStorage.getItem(KEY);
      if (v === 'nl' || v === 'en') return v;
    } catch {
      /* ignore */
    }
    return 'en';
  });
  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(KEY, lang);
    } catch {
      /* ignore */
    }
  }, [lang]);
  const setLang = useCallback((l: Lang) => setLangState(l), []);
  const t = useCallback((en: string) => (lang === 'nl' ? NL[en] ?? en : en), [lang]);
  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLang() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useLang outside provider');
  return c;
}

/** Pick the Dutch variant of a piece of content when the screen is in Dutch and one exists. */
export function pick<T>(lang: Lang, en: T, nl?: T): T {
  return lang === 'nl' && nl !== undefined ? nl : en;
}
