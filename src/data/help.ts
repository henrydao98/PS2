import type { L } from './tours';

/* The help assistant's knowledge: how to use WEGWIJS, for someone who has not used it in a while.
   Each topic lists the words people use for it (English and Dutch) and `examples`: phrasings that
   must find this topic. `scripts/check-questions.ts` runs every example through the assistant. */

export interface HelpAction {
  label: L;
  /** A page, or `#tour` (take the tour again). */
  to: string;
  /** After opening the page, point at this element (`data-tour`). */
  point?: string;
  /** For a search link: what the search must open (checked). */
  expect?: string;
}

export interface HelpTopic {
  id: string;
  title: L;
  /** Words and phrases that point to this topic. Phrases of two words or more count more. */
  keys: string[];
  answer: L;
  steps?: { en: string[]; nl: string[] };
  actions?: HelpAction[];
  /** Other topics to offer next. */
  related?: string[];
  /** Phrasings that must find this topic. */
  examples: string[];
}

const S = (q: string) => `/search?q=${encodeURIComponent(q)}`;
const SHOW = { en: 'Show me', nl: 'Laat zien' };

export const HELP_TOPICS: HelpTopic[] = [
  {
    id: 'search',
    title: { en: 'Searching', nl: 'Zoeken' },
    keys: ['search', 'searching', 'search bar', 'find an answer', 'type', 'typing', 'where do i type', 'where do i start', 'start searching', 'zoeken', 'zoek', 'zoekbalk', 'opzoeken', 'typen', 'intypen', 'antwoord vinden'],
    answer: {
      en: 'Type the question the way the caller says it, or just one word, in the search bar. Press Enter. You don’t need the official term.',
      nl: 'Typ de vraag zoals de beller hem stelt, of één woord, in de zoekbalk. Druk op Enter. U hoeft het officiële woord niet te kennen.',
    },
    steps: {
      en: ['Click the search bar on the start page (or at the top of any answer).', 'Type the question or a word, for example “bulky waste”.', 'Press Enter, or pick a suggestion with the arrow keys.'],
      nl: ['Klik op de zoekbalk op de startpagina (of bovenaan een antwoord).', 'Typ de vraag of een woord, bijvoorbeeld “grofvuil”.', 'Druk op Enter, of kies een suggestie met de pijltjestoetsen.'],
    },
    actions: [{ label: SHOW, to: '/', point: 'search' }],
    related: ['official-word', 'voice', 'nomatch'],
    examples: ['how do I search?', 'where do I type the question?', 'hoe zoek ik iets op?', 'how do I find an answer', 'where do I start?'],
  },
  {
    id: 'voice',
    title: { en: 'Speaking instead of typing', nl: 'Inspreken in plaats van typen' },
    keys: ['microphone', 'mic', 'voice', 'voice search', 'speak', 'speaking', 'say it', 'dictate', 'headset', 'talk', 'microfoon', 'inspreken', 'spraak', 'praten', 'dicteren', 'spreek'],
    answer: {
      en: 'Click the microphone in the search bar and repeat the caller’s question through your headset. Click it again to stop. The tool does not save the audio.',
      nl: 'Klik op de microfoon in de zoekbalk en herhaal de vraag van de beller via uw headset. Klik nog eens om te stoppen. De tool bewaart het geluid niet.',
    },
    actions: [{ label: SHOW, to: '/', point: 'mic' }],
    related: ['search', 'privacy'],
    examples: ['how do I use the microphone?', 'can I speak instead of typing', 'werkt inspreken?', 'voice search', 'the mic does not work'],
  },
  {
    id: 'official-word',
    title: { en: 'The caller’s words and the official word', nl: 'De woorden van de beller en het officiële woord' },
    keys: ['official word', 'official term', 'official name', 'their words', 'own words', 'caller words', 'searched as', 'matched', 'different word', 'right word', 'officieel woord', 'officiële woord', 'officiële term', 'eigen woorden', 'gezocht als', 'gekoppeld', 'ander woord'],
    answer: {
      en: 'The caller’s words are matched to the official word, for example “chop down a tree” → kapvergunning. The line “Searched as” or “Matched to the official word” shows it. Not what you meant? “Not what you meant?” searches your own words.',
      nl: 'De woorden van de beller worden gekoppeld aan het officiële woord, bijvoorbeeld “boom omhakken” → kapvergunning. De regel “Gezocht als” of “Gekoppeld aan het officiële woord” laat het zien. Niet wat u bedoelde? “Niet wat u bedoelde?” zoekt op uw eigen woorden.',
    },
    actions: [{ label: { en: 'Try it', nl: 'Probeer het' }, to: S('can I chop down the tree in my garden?'), expect: 'flow:tree', point: 'matched' }],
    related: ['search', 'narrow'],
    examples: ['I don’t know the official word', 'what does searched as mean?', 'ik weet het officiële woord niet', 'why did it search for a different word?'],
  },
  {
    id: 'answer-types',
    title: { en: 'The kinds of answers', nl: 'De soorten antwoorden' },
    keys: ['kinds of answers', 'types of answers', 'different answers', 'different screens', 'result types', 'direct answer', 'soorten antwoorden', 'verschillende antwoorden', 'verschillende schermen', 'direct antwoord'],
    answer: {
      en: 'A clear question gets a direct answer. If it depends on the situation, you narrow it down. A broad word shows topics to pick from. A question about a place is answered on a map. Nothing found: the closest words, and what to say.',
      nl: 'Een duidelijke vraag krijgt een direct antwoord. Hangt het af van de situatie, dan verfijnt u het. Een breed woord toont onderwerpen om uit te kiezen. Een vraag over een plek wordt beantwoord op een kaart. Niets gevonden: de woorden die het dichtst in de buurt komen, en wat u zegt.',
    },
    related: ['narrow', 'map-answer', 'nomatch'],
    examples: ['why do I get different kinds of answers?', 'what does direct answer mean', 'welke soorten antwoorden zijn er?', 'what are the different screens'],
  },
  {
    id: 'narrow',
    title: { en: 'Narrow this answer', nl: 'Antwoord verfijnen' },
    keys: ['narrow', 'narrowing', 'filter', 'refine', 'depends', 'situation', 'caller details', 'details', 'fill in', 'factors', 'questions on the left', 'verfijnen', 'verfijn', 'filteren', 'situatie', 'invullen', 'gegevens beller', 'hangt af'],
    answer: {
      en: 'When the answer depends on the caller’s situation, “Narrow this answer” lists what to ask. Tick what the caller told you and pick the answer; skip what they don’t know. The answer changes to fit, and you can always go back to the general answer.',
      nl: 'Als het antwoord afhangt van de situatie van de beller, toont “Verfijn dit antwoord” wat u vraagt. Vink aan wat de beller vertelde en kies het antwoord; sla over wat ze niet weten. Het antwoord past zich aan, en u kunt altijd terug naar het algemene antwoord.',
    },
    steps: {
      en: ['Ask the caller the questions in the panel.', 'Tick a question and pick their answer.', 'Read out the answer that appears. “Clear all” starts again.'],
      nl: ['Stel de beller de vragen uit het paneel.', 'Vink een vraag aan en kies hun antwoord.', 'Lees het antwoord voor dat verschijnt. “Alles wissen” begint opnieuw.'],
    },
    actions: [{ label: { en: 'Try it', nl: 'Probeer het' }, to: S('can I chop down the tree in my garden?'), expect: 'flow:tree', point: 'factors' }],
    related: ['address', 'simpler'],
    examples: ['how do I narrow down an answer?', 'what is narrow this answer?', 'hoe verfijn ik het antwoord?', 'where do I fill in the caller details?', 'the answer depends on the situation'],
  },
  {
    id: 'simpler',
    title: { en: 'Make it simpler', nl: 'Maak het eenvoudiger' },
    keys: ['simpler', 'simple', 'plain', 'plain words', 'easy words', 'make it simpler', 'official wording', 'official text', 'too difficult', 'read out', 'does not understand', 'doesn t understand', 'understand', 'begrijpt', 'snapt', 'eenvoudiger', 'eenvoudig', 'simpel', 'makkelijker', 'gewone woorden', 'officiële tekst', 'te moeilijk', 'voorlezen'],
    answer: {
      en: 'Above every direct answer you can switch: “Make it simpler” gives plain words to read out, “Official wording” shows the exact text with the article and conditions.',
      nl: 'Boven elk direct antwoord kunt u wisselen: “Maak het eenvoudiger” geeft gewone woorden om voor te lezen, “Officiële tekst” toont de precieze tekst met het artikel en de voorwaarden.',
    },
    actions: [{ label: SHOW, to: S('help at home for my father'), expect: 'answer:wmo-help', point: 'wording' }],
    related: ['terms', 'source'],
    examples: ['how do I make the answer simpler?', 'the answer is too difficult for the caller', 'kan het eenvoudiger?', 'where is the official text?', 'the caller does not understand'],
  },
  {
    id: 'terms',
    title: { en: 'Difficult words', nl: 'Moeilijke woorden' },
    keys: ['difficult word', 'difficult words', 'underlined', 'underlined word', 'term', 'jargon', 'explain a word', 'meaning of a word', 'keukentafelgesprek', 'herplantplicht', 'moeilijk woord', 'moeilijke woorden', 'onderstreept', 'begrip', 'betekenis van een woord', 'uitleg'],
    answer: {
      en: 'An underlined word in an answer is explained when you click it. All difficult words are also under Language tools (the round button, bottom right) → Difficult words. Or search it: “what is a keukentafelgesprek?”.',
      nl: 'Een onderstreept woord in een antwoord wordt uitgelegd als u erop klikt. Alle moeilijke woorden staan ook onder Taalhulp (de ronde knop, rechtsonder) → Moeilijke woorden. Of zoek het: “wat is een keukentafelgesprek?”.',
    },
    actions: [
      { label: SHOW, to: '/', point: 'fab' },
      { label: { en: 'Try it', nl: 'Probeer het' }, to: S('what is a keukentafelgesprek?'), expect: 'answer:keukentafelgesprek' },
    ],
    related: ['abbreviations', 'simpler'],
    examples: ['what does an underlined word mean?', 'how do I look up a difficult word?', 'wat betekent een moeilijk woord?', 'explain jargon'],
  },
  {
    id: 'abbreviations',
    title: { en: 'Abbreviations', nl: 'Afkortingen' },
    keys: ['abbreviation', 'abbreviations', 'acronym', 'acronyms', 'short for', 'stands for', 'stand for', 'letters', 'afkorting', 'afkortingen', 'staat voor', 'letters'],
    answer: {
      en: 'Search “what does CAK mean?”, open Abbreviations in the top menu, or use Language tools → Abbreviations on any page. Dots and spaces don’t matter: c.a.k. finds CAK.',
      nl: 'Zoek “wat betekent CAK?”, open Afkortingen in het menu bovenaan, of gebruik Taalhulp → Afkortingen op elke pagina. Punten en spaties maken niet uit: c.a.k. vindt CAK.',
    },
    actions: [
      { label: { en: 'Open Abbreviations', nl: 'Open Afkortingen' }, to: '/abbreviations', point: 'abbr-search' },
      { label: { en: 'Try it', nl: 'Probeer het' }, to: S('what does CAK mean?'), expect: 'abbr:CAK' },
    ],
    related: ['terms', 'tools'],
    examples: ['how do I look up an abbreviation?', 'what does an acronym stand for', 'waar vind ik afkortingen?', 'acronym list'],
  },
  {
    id: 'followup',
    title: { en: 'Follow-up questions', nl: 'Vervolgvragen' },
    keys: ['follow up', 'follow-up', 'followup', 'context', 'previous question', 'previous answer', 'short question', 'read as', 'on its own', 'search it on its own', 'without context', 'same topic', 'wrong topic', 'answer about', 'still about', 'keeps answering', 'green line', 'groene regel', 'vervolgvraag', 'vorige vraag', 'vorig antwoord', 'losse vraag', 'los zoeken', 'zonder context'],
    answer: {
      en: 'A short next question (“How much per month?”) is read in the context of the call: the topic of the previous answer. A green line, “Read as a follow-up about …”, shows it. Not right? Click “Search it on its own”. The context is forgotten after 30 minutes.',
      nl: 'Een korte volgende vraag (“Hoeveel per maand?”) wordt gelezen binnen het gesprek: het onderwerp van het vorige antwoord. Een groene regel, “Gelezen als vervolgvraag over …”, laat het zien. Klopt het niet? Klik op “Zoek de vraag los”. Na 30 minuten wordt de context vergeten.',
    },
    related: ['search', 'address'],
    examples: ['why did it answer about the tree again?', 'what does read as a follow-up mean?', 'waarom gebruikt hij mijn vorige vraag?', 'how do I search without context?', 'what does the green line mean?'],
  },
  {
    id: 'address',
    title: { en: 'The caller’s address', nl: 'Het adres van de beller' },
    keys: ['address', 'addresses', 'street', 'house number', 'postcode', 'postal code', 'where the caller lives', 'check an address', 'statenlaan', 'adres', 'straat', 'huisnummer', 'woonadres', 'waar woont'],
    answer: {
      en: 'Type the address in the address field of a map answer or of “Narrow this answer” — or just in the search bar, for example “Statenlaan 84”. It is checked on the map and remembered for the rest of the call. “Use example” fills in a demo address.',
      nl: 'Typ het adres in het adresveld van een kaartantwoord of van “Verfijn dit antwoord” — of gewoon in de zoekbalk, bijvoorbeeld “Statenlaan 84”. Het wordt op de kaart gecontroleerd en onthouden voor de rest van het gesprek. “Gebruik voorbeeld” vult een demo-adres in.',
    },
    actions: [{ label: { en: 'Try it', nl: 'Probeer het' }, to: S('Statenlaan 84'), expect: 'address' }],
    related: ['map-answer', 'webgis'],
    examples: ['where do I enter the caller’s address?', 'how do I check an address?', 'waar vul ik het adres in?', 'does it remember the address?'],
  },
  {
    id: 'map-answer',
    title: { en: 'Answers on a map', nl: 'Antwoorden op een kaart' },
    keys: ['on a map', 'on the map', 'closest', 'nearest', 'nearby', 'distance', 'how far', 'drop-off point', 'why a map', 'see a map', 'answer on a map', 'map answer', 'dichtstbij', 'dichtstbijzijnde', 'in de buurt', 'afstand', 'op de kaart', 'waarom een kaart'],
    answer: {
      en: 'A question about a place or an area (“where is the nearest drop-off point?”) is answered on a map. Fill in the caller’s address: the closest place comes first, with the distance. “Open in WebGIS” shows all layers.',
      nl: 'Een vraag over een plek of een gebied (“waar is het dichtstbijzijnde afvalbrengstation?”) wordt beantwoord op een kaart. Vul het adres van de beller in: de dichtstbijzijnde plek staat bovenaan, met de afstand. “Open in WebGIS” toont alle lagen.',
    },
    actions: [{ label: { en: 'Try it', nl: 'Probeer het' }, to: S('where is the nearest waste drop-off point?'), expect: 'map:dropoff', point: 'caller-address' }],
    related: ['address', 'webgis'],
    examples: ['how do I find the nearest place?', 'why do I see a map?', 'hoe vind ik het dichtstbijzijnde afvalbrengstation?', 'how far is it for the caller'],
  },
  {
    id: 'webgis',
    title: { en: 'The WebGIS map', nl: 'De WebGIS-kaart' },
    keys: ['webgis', 'gis', 'map', 'the map', '3d', '2d', 'layers', 'layer', 'aerial', 'aerial photo', 'satellite', 'soil', 'groundwater', 'underground', 'what applies here', 'click on the map', 'kaart', 'kaartlaag', 'lagen', 'luchtfoto', 'bodem', 'grondwater', 'ondergrond', 'wat geldt hier'],
    answer: {
      en: 'Map in the top menu opens the WebGIS. Search an address or click anywhere: the panel shows what applies at that spot. Switch between 2D and 3D with the buttons on the map; 3D shows the buildings, and the soil under an address. The small square switches to the aerial photo.',
      nl: 'Kaart in het menu bovenaan opent de WebGIS. Zoek een adres of klik ergens: het paneel toont wat er op die plek geldt. Wissel tussen 2D en 3D met de knoppen op de kaart; 3D toont de gebouwen, en de bodem onder een adres. Het kleine vierkant schakelt naar de luchtfoto.',
    },
    actions: [{ label: { en: 'Open the WebGIS', nl: 'Open de WebGIS' }, to: '/map', point: 'gis-search' }],
    related: ['map-answer', 'address'],
    examples: ['how do I use the WebGIS?', 'how do I switch to 3D?', 'hoe zie ik de luchtfoto?', 'what applies at an address on the map?', 'how do I turn on a layer', 'hoe werkt de kaart?'],
  },
  {
    id: 'conflict',
    title: { en: 'When two sources disagree', nl: 'Als twee bronnen het oneens zijn' },
    keys: ['two sources', 'sources disagree', 'disagree', 'conflict', 'contradict', 'different amounts', 'different amount', 'amounts', 'amount', 'differ', 'which is right', 'which one is right', 'which source', 'source is right', 'clash', 'yellow box', 'verschil', 'geel kader', 'gele kader', 'twee bronnen', 'oneens', 'tegenstrijdig', 'verschillende bedragen', 'welke klopt', 'conflict'],
    answer: {
      en: 'Both sources are shown in a yellow box, with their dates. Say the newest one and that it is being checked — the words to say are in the box. Then click “Report this conflict”: the knowledge officers decide which is right.',
      nl: 'Beide bronnen staan in een geel kader, met hun datum. Noem de nieuwste en zeg dat het wordt gecontroleerd — de woorden staan in het kader. Klik dan op “Meld dit conflict”: de kennisbeheerders beslissen welke klopt.',
    },
    actions: [{ label: SHOW, to: S('how much will he have to pay per month?'), expect: 'answer:wmo-cost', point: 'conflict' }],
    related: ['report', 'source'],
    examples: ['two sources say something different', 'what if the amounts differ?', 'twee bronnen zeggen iets anders', 'which source is right?', 'what is the yellow box?'],
  },
  {
    id: 'earlier',
    title: { en: 'Rules that changed', nl: 'Regels die veranderd zijn' },
    keys: ['earlier version', 'old rule', 'old rules', 'older rule', 'rule changed', 'rules changed', 'previous version', 'old version', 'older version', 'history', 'outdated', 'old information', 'oude versie', 'eerdere versie', 'oude regel', 'oude regels', 'regel veranderd', 'geschiedenis', 'verouderd', 'oude informatie'],
    answer: {
      en: 'When a rule changed, the answer says so in a box with the date and “Open earlier version”. On a source page, History shows what changed and when. Outdated pages stay hidden in the results unless you tick “Also show outdated and not verified information”.',
      nl: 'Als een regel is veranderd, staat dat in een kader met de datum en “Open eerdere versie”. Op een bronpagina toont Geschiedenis wat er wanneer veranderde. Verouderde pagina’s blijven verborgen in de resultaten, tenzij u “Toon ook verouderde en niet-gecontroleerde informatie” aanvinkt.',
    },
    actions: [{ label: { en: 'Try it', nl: 'Probeer het' }, to: S('did the tree rules change?'), expect: 'answer:tree-rule-change' }],
    related: ['source', 'conflict'],
    examples: ['how do I see the old rule?', 'the caller heard an older rule', 'waar vind ik de eerdere versie?', 'show outdated information', 'where can I see the old version?'],
  },
  {
    id: 'report',
    title: { en: 'Reporting a mistake or missing information', nl: 'Een fout of ontbrekende informatie melden' },
    keys: ['report', 'report it', 'wrong', 'mistake', 'missing', 'error', 'incorrect', 'not correct', 'feedback', 'missing information', 'melden', 'meld', 'fout', 'ontbreekt', 'klopt niet', 'onjuist', 'ontbrekende informatie'],
    answer: {
      en: 'Under an answer, click “Something wrong or missing? Report it”. On a source page: “Report missing information”. With two sources: “Report this conflict”. Write one sentence and send it. You follow it in My reports.',
      nl: 'Klik onder een antwoord op “Klopt er iets niet of mist er iets? Meld het”. Op een bronpagina: “Meld ontbrekende informatie”. Bij twee bronnen: “Meld dit conflict”. Schrijf één zin en verstuur. U volgt het in Mijn meldingen.',
    },
    actions: [{ label: SHOW, to: S('help at home for my father'), expect: 'answer:wmo-help', point: 'report' }],
    related: ['my-reports', 'nomatch'],
    examples: ['how do I report a mistake?', 'information is missing', 'hoe meld ik een fout?', 'the answer is wrong'],
  },
  {
    id: 'my-reports',
    title: { en: 'My reports', nl: 'Mijn meldingen' },
    keys: ['my reports', 'my report', 'status', 'track', 'progress', 'where is my report', 'what happened', 'mijn meldingen', 'mijn melding', 'voortgang', 'waar is mijn melding'],
    answer: {
      en: 'My reports (top menu) lists what you reported and where it is: Submitted → Knowledge officers → Department → Changed. The number next to it shows how many are still open.',
      nl: 'Mijn meldingen (menu bovenaan) toont wat u heeft gemeld en waar het is: Ingediend → Kennisbeheerders → Afdeling → Aangepast. Het getal ernaast toont hoeveel er nog open staan.',
    },
    actions: [{ label: { en: 'Open My reports', nl: 'Open Mijn meldingen' }, to: '/reports', point: 'reports-list' }],
    related: ['report'],
    examples: ['where can I see my reports?', 'what happened to my report?', 'status van mijn melding', 'track my report'],
  },
  {
    id: 'nomatch',
    title: { en: 'When nothing is found', nl: 'Als er niets gevonden wordt' },
    keys: ['nothing found', 'no results', 'no result', 'no match', 'not found', 'cannot find', 'can t find', 'cant find', 'nothing', 'empty', 'niets gevonden', 'geen resultaat', 'geen resultaten', 'kan niet vinden', 'niks', 'niets'],
    answer: {
      en: 'Try the caller’s other words, or one key word. The page shows the closest official words (“Did you mean”) and what others asked. Still nothing? Don’t guess: tell the caller you will pass it on — the words are on the screen — and report it.',
      nl: 'Probeer andere woorden van de beller, of één kernwoord. De pagina toont de officiële woorden die het dichtst in de buurt komen (“Bedoelde u”) en wat anderen vroegen. Nog steeds niets? Niet gokken: zeg de beller dat u het doorgeeft — de woorden staan op het scherm — en meld het.',
    },
    actions: [{ label: { en: 'See an example', nl: 'Bekijk een voorbeeld' }, to: S('my mum moved to a care home and I am clearing out her flat, lots of old furniture'), expect: 'nomatch:didyoumean:waste', point: 'didyoumean' }],
    related: ['search', 'report'],
    examples: ['what if nothing is found?', 'I get no results', 'ik vind niks', 'no match', 'I can’t find the answer'],
  },
  {
    id: 'language',
    title: { en: 'Dutch or English', nl: 'Nederlands of Engels' },
    keys: ['dutch', 'english', 'language', 'translate', 'translation', 'switch language', 'in english', 'in dutch', 'nederlands', 'engels', 'taal', 'vertalen', 'vertaling', 'andere taal', 'in het engels', 'in het nederlands'],
    answer: {
      en: 'The language button in the top menu switches the whole screen between English and Dutch. For a caller who needs the Dutch words, search “what is this called in Dutch?” right after the answer: you get the words and a sentence to copy.',
      nl: 'De taalknop in het menu bovenaan zet het hele scherm in het Engels of Nederlands. Heeft de beller de Nederlandse woorden nodig? Zoek direct na het antwoord “hoe heet dit in het Nederlands?”: u krijgt de woorden en een zin om te kopiëren.',
    },
    actions: [{ label: SHOW, to: '/', point: 'lang' }],
    related: ['tools', 'abbreviations'],
    examples: ['how do I switch to Dutch?', 'can the screen be in English?', 'hoe zet ik het scherm in het Engels?', 'translate for the caller'],
  },
  {
    id: 'tools',
    title: { en: 'Language tools', nl: 'Taalhulp' },
    keys: ['language tools', 'round button', 'bottom right', 'floating button', 'tools', 'taalhulp', 'ronde knop', 'rechtsonder', 'knop rechtsonder'],
    answer: {
      en: 'The round button bottom right opens Language tools: Abbreviations, Difficult words, and the screen in the other language. It is on every page except the map.',
      nl: 'De ronde knop rechtsonder opent Taalhulp: Afkortingen, Moeilijke woorden, en het scherm in de andere taal. Hij staat op elke pagina behalve de kaart.',
    },
    actions: [{ label: SHOW, to: '/', point: 'fab' }],
    related: ['abbreviations', 'terms', 'language'],
    examples: ['what is the round button bottom right?', 'what are the language tools?', 'wat is de ronde knop rechtsonder?'],
  },
  {
    id: 'source',
    title: { en: 'Where the information comes from', nl: 'Waar de informatie vandaan komt' },
    keys: ['source', 'sources', 'where does it come from', 'come from', 'comes from', 'where from', 'komt vandaan', 'reliable', 'trust', 'verified', 'checked', 'last updated', 'up to date', 'kennisbank', 'teams', 'procedure', 'full procedure', 'bron', 'bronnen', 'waar komt', 'betrouwbaar', 'gecontroleerd', 'bijgewerkt', 'actueel', 'procedure'],
    answer: {
      en: 'Every answer and result shows its source label — website, Kennisbank, WebGIS, or a Teams channel (not checked) — with the team and the date it was last updated. “Open the full procedure” opens the source page.',
      nl: 'Elk antwoord en resultaat toont het label van de bron — website, Kennisbank, WebGIS, of een Teams-kanaal (niet gecontroleerd) — met het team en de datum van de laatste update. “Open de volledige procedure” opent de bronpagina.',
    },
    actions: [{ label: SHOW, to: S('help at home for my father'), expect: 'answer:wmo-help', point: 'source' }],
    related: ['earlier', 'conflict'],
    examples: ['where does the answer come from?', 'is this information up to date?', 'hoe betrouwbaar is dit?', 'when was it last updated?'],
  },
  {
    id: 'related',
    title: { en: 'The next question', nl: 'De volgende vraag' },
    keys: ['next question', 'people usually ask', 'usually ask', 'ask next', 'related', 'related questions', 'what else', 'volgende vraag', 'hierna', 'vaak gevraagd', 'gerelateerde vragen'],
    answer: {
      en: 'Next to an answer, “People usually ask this next” lists the questions callers often ask after this one. One click opens it.',
      nl: 'Naast een antwoord toont “Wat mensen hierna vaak vragen” de vragen die bellers hierna vaak stellen. Eén klik opent hem.',
    },
    actions: [{ label: SHOW, to: S('help at home for my father'), expect: 'answer:wmo-help', point: 'related' }],
    related: ['followup'],
    examples: ['what do people usually ask next?', 'where are the related questions?', 'welke vragen worden hierna vaak gesteld?'],
  },
  {
    id: 'most-asked',
    title: { en: 'Most asked today and recent searches', nl: 'Vandaag het meest gevraagd en recent gezocht' },
    keys: ['most asked', 'popular', 'today', 'trending', 'common questions', 'chips', 'under the search bar', 'onder de zoekbalk', 'recent searches', 'recent', 'history of searches', 'meest gevraagd', 'populair', 'vandaag', 'veel gevraagd', 'recent gezocht', 'recente zoekopdrachten'],
    answer: {
      en: 'The start page shows the questions asked most today; an arrow marks a question that is suddenly asked more. The buttons under the search bar are common starting points. Your recent searches appear when you click the search bar.',
      nl: 'De startpagina toont de vragen die vandaag het meest gesteld worden; een pijl markeert een vraag die opeens vaker gesteld wordt. De knoppen onder de zoekbalk zijn veelgebruikte startpunten. Uw recente zoekopdrachten verschijnen als u op de zoekbalk klikt.',
    },
    actions: [{ label: SHOW, to: '/', point: 'most-asked' }],
    related: ['search'],
    examples: ['what is most asked today?', 'where are the popular questions?', 'wat wordt vandaag het meest gevraagd?', 'where are my recent searches?', 'what are the chips under the search bar?'],
  },
  {
    id: 'topics',
    title: { en: 'Browsing by topic', nl: 'Bladeren per onderwerp' },
    keys: ['topics', 'topic', 'browse', 'categories', 'category', 'overview', 'all subjects', 'broad word', 'onderwerpen', 'onderwerp', 'bladeren', 'categorie', 'overzicht', 'breed woord'],
    answer: {
      en: 'Topics in the top menu lists all subjects. A broad word like “waste” also shows topics: pick the one that fits, each one shows its official word.',
      nl: 'Onderwerpen in het menu bovenaan toont alle onderwerpen. Een breed woord zoals “afval” toont ook onderwerpen: kies het onderwerp dat past, elk toont zijn officiële woord.',
    },
    actions: [
      { label: { en: 'Open Topics', nl: 'Open Onderwerpen' }, to: '/topics' },
      { label: { en: 'Try a broad word', nl: 'Probeer een breed woord' }, to: S('waste'), expect: 'topics:waste', point: 'facets' },
    ],
    related: ['search'],
    examples: ['can I browse by topic?', 'where is an overview of all subjects?', 'waar staan alle onderwerpen?', 'what is a broad word'],
  },
  {
    id: 'tour',
    title: { en: 'The tour', nl: 'De rondleiding' },
    keys: ['tour', 'tutorial', 'introduction', 'intro', 'onboarding', 'tips', 'tip', 'guide me', 'show me around', 'start again', 'again', 'how does it work', 'how does this work', 'turn off', 'switch off', 'tips off', 'forgot', 'forgotten', 'forget', 'how it works', 'how this works', 'rondleiding', 'introductie', 'opnieuw', 'hoe werkt het', 'hoe werkt dit', 'vergeten', 'tips uitzetten'],
    answer: {
      en: 'The tour shows everything you need for a call, all at once, in about a minute: each step opens an example and points at it. Nothing pops up by itself during a call. Skip it any time with “Skip tutorial” or Esc; it ends on the page where you started.',
      nl: 'De rondleiding laat in ongeveer een minuut alles zien wat u nodig heeft voor een gesprek: elke stap opent een voorbeeld en wijst het aan. Tijdens een gesprek verschijnt er niets vanzelf. Sla hem altijd over met “Rondleiding overslaan” of Esc; hij eindigt op de pagina waar u begon.',
    },
    actions: [{ label: { en: 'Take the tour again', nl: 'Rondleiding opnieuw' }, to: '#tour' }],
    related: ['search'],
    examples: ['how do I see the tour again?', 'show the introduction again', 'kan ik de rondleiding opnieuw zien?', 'turn off the tips', 'how does this work?', 'I forgot how this works'],
  },
  {
    id: 'privacy',
    title: { en: 'What is saved', nl: 'Wat er bewaard wordt' },
    keys: ['saved', 'save', 'stored', 'store', 'privacy', 'recorded', 'recording', 'personal data', 'gdpr', 'avg', 'delete', 'bewaard', 'opgeslagen', 'opslaan', 'persoonsgegevens', 'verwijderen', 'opgenomen'],
    answer: {
      en: 'The tool does not save the microphone audio. Your recent searches, language, reports and whether you took the tour are kept in this browser only. The caller’s address and the topic of the call are kept in this tab for 30 minutes. An address is looked up with the national address service (PDOK).',
      nl: 'De tool bewaart het geluid van de microfoon niet. Uw recente zoekopdrachten, taal, meldingen en of u de rondleiding deed blijven alleen in deze browser. Het adres van de beller en het onderwerp van het gesprek blijven 30 minuten in dit tabblad. Een adres wordt opgezocht via de landelijke adresservice (PDOK).',
    },
    related: ['voice', 'address'],
    examples: ['is anything saved?', 'is the audio recorded?', 'wordt er iets opgeslagen?', 'privacy'],
  },
  {
    id: 'demo',
    title: { en: 'Demo scenarios', nl: 'Demoscenario’s' },
    keys: ['demo', 'demos', 'scenario', 'scenarios', 'presentation', 'present', 'expo', 'presenter', 'demoscenario', 'presentatie'],
    answer: {
      en: 'Demo scenarios (link at the bottom of every page) has the three EXPO calls. Press Start: the demo is reset and a small guide follows along at the bottom left, with what the caller says if you ask.',
      nl: 'Demoscenario’s (link onderaan elke pagina) heeft de drie EXPO-gesprekken. Druk op Start: de demo wordt teruggezet en een kleine gids loopt mee linksonder, met wat de beller zegt als u iets vraagt.',
    },
    actions: [{ label: { en: 'Open the demo scenarios', nl: 'Open de demoscenario’s' }, to: '/demo' }],
    related: ['tour'],
    examples: ['where are the demo scenarios?', 'how do I start the expo demo?', 'waar zijn de demoscenario’s?'],
  },
  {
    id: 'keyboard',
    title: { en: 'Keyboard', nl: 'Toetsenbord' },
    keys: ['keyboard', 'shortcut', 'shortcuts', 'keys', 'arrow keys', 'escape', 'enter', 'without a mouse', 'toetsenbord', 'sneltoets', 'sneltoetsen', 'toetsen', 'pijltjestoetsen', 'zonder muis'],
    answer: {
      en: 'In the search bar: ↑ and ↓ pick a suggestion, Enter searches, Esc closes the suggestions. In the tour: ← and → move, Esc skips it. Tab moves through every button.',
      nl: 'In de zoekbalk: ↑ en ↓ kiezen een suggestie, Enter zoekt, Esc sluit de suggesties. In de rondleiding: ← en → bladeren, Esc slaat hem over. Tab gaat langs elke knop.',
    },
    related: ['search'],
    examples: ['are there keyboard shortcuts?', 'can I use the arrow keys?', 'sneltoetsen', 'can I work without a mouse?'],
  },
  {
    id: 'copy',
    title: { en: 'Copying text', nl: 'Tekst kopiëren' },
    keys: ['copy', 'copying', 'paste', 'clipboard', 'send the text', 'write it down', 'dutch sentence', 'copy the', 'kopieren', 'kopiëren', 'plakken', 'opschrijven'],
    answer: {
      en: 'An abbreviation has “Copy meaning”. After “what is this called in Dutch?” you get “Copy the Dutch sentence”, ready to paste in an e-mail or chat.',
      nl: 'Bij een afkorting staat “Kopieer betekenis”. Na “hoe heet dit in het Nederlands?” krijgt u “Kopieer de Nederlandse zin”, klaar om in een e-mail of chat te plakken.',
    },
    related: ['language', 'abbreviations'],
    examples: ['can I copy the text?', 'how do I copy the Dutch sentence?', 'kan ik de tekst kopiëren?'],
  },
];

export const helpById = (id: string) => HELP_TOPICS.find((h) => h.id === id);

/** Shown when the assistant opens, and after an answer it could not find. */
export const HELP_STARTERS = ['search', 'narrow', 'map-answer', 'report', 'abbreviations', 'tour'];
