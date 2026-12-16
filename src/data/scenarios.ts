/* The three final demo scenarios. Each step says what the agent does, which feature it shows,
   and where it happens — the guide moves on by itself when the screen gets there. */

export interface Step {
  title: string;
  detail?: string;
  feature: string;
  to?: string;
  /** True when the current screen is this step. */
  match?: (path: string, search: URLSearchParams, lang: string) => boolean;
}

export interface Scenario {
  id: string;
  n: number;
  title: string;
  caller: string;
  /** The caller's opening line (EXPO script). */
  quote: string;
  /** What the agent "repeats" into the microphone during the demo. */
  say?: string;
  lang?: 'en' | 'nl';
  /** "If they ask you": what the caller answers when the agent asks for details. */
  details: { ask: string; answer: string }[];
  /** If the visitor gets stuck, the caller says this. */
  hint: string;
  /** How the caller ends the call. */
  end?: string;
  steps: Step[];
}

const q = (s: URLSearchParams) => (s.get('q') ?? '').toLowerCase();
const search = (p: string) => p === '/search';
const ask = (text: string) => `/search?q=${encodeURIComponent(text)}`;

export const SCENARIOS: Scenario[] = [
  {
    id: 'tree',
    n: 1,
    title: 'The tree in the garden',
    caller: 'Resident, owner of a house',
    quote: '“Hi, I have a big tree in my garden and it blocks all the light. I want to chop it down. Can I just do that?”',
    say: 'Hi, I have a big tree in my garden and it blocks all the light. I want to chop it down. Can I just do that?',
    details: [
      { ask: 'Address', answer: 'Statenlaan 84' },
      { ask: 'Front or back garden', answer: 'The back garden' },
      { ask: 'How thick is the trunk', answer: 'About 15 centimetres' },
      { ask: 'Owner or tenant', answer: 'It’s my own house' },
    ],
    hint: '“I just want to know if I’m allowed to chop down a tree in my garden.”',
    end: '“Okay, so I apply for the permit first. Thank you!”',
    steps: [
      { title: 'Click the microphone and repeat what the caller says, or type it', feature: 'Voice input', to: '/', match: (p) => p === '/' },
      {
        title: '“Chop it down” is matched to the official word: kapvergunning',
        detail: 'Their word → the official term (tree felling permit). “Narrow this answer” opens.',
        feature: 'Their word → official word',
        to: ask('Hi, I have a big tree in my garden and it blocks all the light. I want to chop it down. Can I just do that?'),
        match: (p, s) => search(p) && /tree|boom|chop|kap/.test(q(s)) && !/neighbour|buurman|replant|herplant|street|straat|apply|aanvra/.test(q(s)),
      },
      {
        title: 'Ask for the details and fill them in on the left',
        detail: 'Statenlaan 84 (the WebGIS finds protected cityscape Statenkwartier) · back garden · about 15 cm · own house → a permit is needed, from 10 cm here.',
        feature: 'Narrow this answer · WebGIS check',
      },
      {
        title: '“My neighbour didn’t need anything” → the rules changed on 1 January 2024 → Open earlier version',
        feature: 'New rule + earlier version',
        to: ask('My neighbour cut down his tree a few years ago and he didn’t need anything'),
        match: (p, s) => (search(p) && /neighbour|buurman|rules change|regels veranderd/.test(q(s))) || p === '/result/tree-felling-2023',
      },
      {
        title: '“You said I have to replant. What does that mean?” → herplantplicht',
        detail: 'A new tree within 12 months. Also: click the underlined term in the answer.',
        feature: 'Difficult term · follow-up',
        to: ask('You said I have to replant. What does that mean?'),
        match: (p, s) => search(p) && /replant|herplant/.test(q(s)),
      },
      {
        title: '“Only my house, or the whole street?” → answered on a map → Open in WebGIS',
        detail: 'The protection is for the whole area. The address from step 3 is filled in.',
        feature: 'Answer on a map · follow-up',
        to: ask('Is it only my house that is protected, or the whole street?'),
        match: (p, s) => search(p) && /street|straat|only my house|alleen mijn huis/.test(q(s)),
      },
      {
        title: 'Open the WebGIS at the address: what applies here, in 2D and 3D',
        feature: 'WebGIS (2D / 3D)',
        to: '/map?layers=cityscapes,green,trees&at=4.27399,52.09337&z=16.5&pin=1&label=Statenlaan%2084',
        match: (p) => p === '/map',
      },
      {
        title: '“Okay, so I apply for the permit first” → how to apply',
        feature: 'Follow-up in context',
        to: ask('Okay, so I apply for the permit first?'),
        match: (p, s) => search(p) && /apply|aanvra/.test(q(s)),
      },
    ],
  },
  {
    id: 'flat',
    n: 2,
    title: 'Clearing out mum’s flat',
    caller: 'Daughter of a resident',
    quote: '“Hi, my mum just moved to a care home and I’m clearing out her flat. There is a lot of old furniture. What can I do with it?”',
    details: [
      { ask: 'Address of the flat', answer: 'Statenlaan 84' },
      { ask: 'What is it', answer: 'A sofa, a bed with a mattress, two cupboards and a fridge' },
      { ask: 'How much', answer: 'About a small van full' },
      { ask: 'Does your mum live in Den Haag', answer: 'Yes, she did, until last month' },
    ],
    hint: '“It’s mostly big things, like a sofa and cupboards. Is that bulky waste?”',
    steps: [
      {
        title: 'Type it in the caller’s words → no match → “Did you mean”: waste',
        feature: 'No match → Did you mean',
        to: ask('my mum moved to a care home and I am clearing out her flat, lots of old furniture'),
        match: (p, s) => search(p) && /furniture|flat|meubel|care home|verzorgingshuis/.test(q(s)) && !/pick|ophal|fridge|koelkast/.test(q(s)),
      },
      {
        title: 'Pick “waste” → a broad word → choose Bulky waste from the topics',
        feature: 'Broad word → topics',
        to: ask('waste'),
        match: (p, s) => search(p) && ['waste', 'afval', 'rubbish'].includes(q(s)),
      },
      {
        title: 'The official word is grofvuil → the results for bulky waste',
        detail: 'Stuck? The caller says the hint below.',
        feature: 'Official word',
        to: ask('grofvuil'),
        match: (p, s) => search(p) && /grofvuil|bulky/.test(q(s)) && !/pick|ophal|day|dag|when|wanneer/.test(q(s)),
      },
      {
        title: '“Can the municipality pick it up? And when?” → free, up to 2 m³, on a fixed day',
        detail: 'At the end of the month the first free day can be 2 to 3 weeks away. Narrow this answer: a small van full is more than 2 m³.',
        feature: 'Question → direct answer · Narrow',
        to: ask('Can the municipality come and pick it up? And when?'),
        match: (p, s) => search(p) && /pick|ophal|collect/.test(q(s)),
      },
      {
        title: '“Too late. Where is the closest place?” → the 3 drop-off points on a map',
        detail: 'Fill in Statenlaan 84: the closest is Afvalbrengstation Uitenhagestraat, 2.7 km. Switch to 3D in the WebGIS.',
        feature: 'Answer on a map · follow-up',
        to: ask('That is too late. Can I bring it somewhere myself? Where is the closest place?'),
        match: (p, s) => search(p) && /closest|nearest|drop|bring|dichtst|brengen/.test(q(s)),
      },
      {
        title: '“And her old fridge, can that go there too?” → nothing is written down → report it',
        feature: 'Report missing information',
        to: ask('And her old fridge, can that go there too?'),
        match: (p, s) => search(p) && /fridge|koelkast/.test(q(s)),
      },
      { title: 'Check the report in My reports', feature: 'My reports', to: '/reports', match: (p) => p === '/reports' },
    ],
  },
  {
    id: 'dad',
    n: 3,
    title: 'Help for dad',
    caller: 'Daughter or son of an older resident',
    quote: '“Hello, I’m calling about my dad. He is 82 and he can’t get up the stairs anymore. Can he get a stairlift, or some help at home?”',
    say: 'Hello, I’m calling about my dad. He is 82 and he can’t get up the stairs anymore. Can he get a stairlift, or some help at home?',
    details: [
      { ask: 'Does he live in Den Haag', answer: 'Yes, he has lived here all his life' },
      { ask: 'Can family help every day', answer: 'No. I live in Groningen, so I can’t come every day' },
      { ask: 'Who is calling', answer: 'His daughter (or son)' },
    ],
    hint: '“I heard there is something called Wmo. Is that for this?”',
    end: '“Great, then I would like to report it for him.”',
    steps: [
      {
        title: 'Ask the question → direct answer: yes, through the Wmo. No map: it is about a person',
        feature: 'Question → direct answer',
        to: ask('Hello, I’m calling about my dad. He is 82 and he can’t get up the stairs anymore. Can he get a stairlift, or some help at home?'),
        match: (p, s) => search(p) && /stair|trap|help at home|hulp thuis|wmo/.test(q(s)) && !/mean|betekent|cak/.test(q(s)),
      },
      {
        title: 'Ask for the details → Narrow this answer',
        detail: 'Lives in Den Haag · family can’t help every day · his daughter calls.',
        feature: 'Narrow this answer',
      },
      {
        title: '“A keukentafelgesprek? What is that?” → the term explained · Make it simpler',
        feature: 'Difficult term · Make it simpler',
        to: ask('A keukentafelgesprek? What is that?'),
        match: (p, s) => search(p) && /keukentafel|kitchen/.test(q(s)),
      },
      {
        title: '“Who is the CAK? And Wmo?” → the abbreviations in plain words',
        feature: 'Abbreviations',
        to: ask('And who is the CAK? You also said Wmo. What do those mean?'),
        match: (p, s) => (search(p) && /\bcak\b|c-a-k|c\.a\.k/.test(q(s))) || p === '/abbreviations',
      },
      {
        title: '“How much will he have to pay per month?” → two sources disagree → say the newest, report the conflict',
        detail: '€21.80 (Kennisbank, 2026) and €20.60 (website, 2024).',
        feature: 'Two sources clashing · Report',
        to: ask('How much will he have to pay per month?'),
        match: (p, s) => search(p) && /pay|cost|kost|betal|per month|per maand/.test(q(s)),
      },
      {
        title: '“Can I arrange this for him?” → People usually ask this next',
        detail: 'Yes: a family member can make the report.',
        feature: 'People usually ask this next',
        to: ask('Can I arrange this for him, or does he have to call himself?'),
        match: (p, s) => search(p) && /arrange|for him|regel|voor hem|himself/.test(q(s)),
      },
      {
        title: '“My dad only reads Dutch. What is this called in Dutch?” → the Dutch words, then the screen in Dutch',
        feature: 'Translate',
        to: ask('My dad only reads Dutch. What is this called in Dutch?'),
        match: (p, s, l) => (search(p) && /dutch|nederlands/.test(q(s))) || l === 'nl',
      },
    ],
  },
];

export const scenarioById = (id: string) => SCENARIOS.find((s) => s.id === id);

/** Coverage check from the scenario sheet: feature × scenario. */
export const COVERAGE: [string, number[]][] = [
  ['Voice input', [1]],
  ['Their word → official word', [1]],
  ['Narrow this answer', [1, 2, 3]],
  ['WebGIS check at the address', [1, 2]],
  ['New rule + earlier version', [1]],
  ['Difficult term', [1, 3]],
  ['Follow-up in context', [1, 2, 3]],
  ['Answer on a map', [1, 2]],
  ['WebGIS (2D / 3D)', [1, 2]],
  ['No match → Did you mean', [2]],
  ['Broad word → topics', [2]],
  ['Official word', [2]],
  ['Question → direct answer', [2, 3]],
  ['Report', [2, 3]],
  ['My reports', [2]],
  ['Make it simpler', [3]],
  ['Abbreviations', [3]],
  ['Two sources clashing', [3]],
  ['People usually ask this next', [3]],
  ['Translate', [3]],
];
