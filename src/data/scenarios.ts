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
  quote: string;
  /** What the agent "repeats" into the microphone during the demo. */
  say?: string;
  lang?: 'en' | 'nl';
  steps: Step[];
}

const q = (s: URLSearchParams) => (s.get('q') ?? '').toLowerCase();

export const SCENARIOS: Scenario[] = [
  {
    id: 'tree',
    n: 1,
    title: 'The tree in the garden',
    caller: 'Resident, owner of a house',
    quote: '“Hi, there’s a huge tree in my back garden and the roots are pushing up the tiles. Can I just chop it down myself?”',
    say: 'Can I just chop down the tree in my back garden?',
    steps: [
      { title: 'Click the microphone and repeat what the caller says', feature: 'Voice input', to: '/', match: (p) => p === '/' },
      {
        title: '“Chop down a tree” is matched to the official word: kapvergunning',
        detail: 'Their word → the official term (tree felling permit).',
        feature: '1.2.2 Their word',
        to: '/search?q=Can%20I%20just%20chop%20down%20the%20tree%20in%20my%20back%20garden%3F',
        match: (p, s) => p === '/search' && /tree|boom/.test(q(s)),
      },
      {
        title: 'The answer depends on the situation — narrow it down',
        detail: 'Address (the WebGIS checks for a protected area — use the example) · front or back garden · trunk thickness · owner or tenant.',
        feature: 'Filters',
      },
      { title: 'Answer: a permit is needed, plus a duty to replant → click “herplantplicht”', feature: 'Difficult term' },
      {
        title: 'The rules changed with the new Environment Act → Open earlier version',
        feature: 'New rule + earlier version',
        to: '/result/tree-felling-2023',
        match: (p) => p === '/result/tree-felling-2023',
      },
      {
        title: 'Open the source: the article, last updated date and the map of protected trees',
        feature: '2 Data detail',
        to: '/result/tree-felling',
        match: (p) => p === '/result/tree-felling',
      },
      {
        title: 'Bonus: open the WebGIS at the address — what applies here, in 2D and 3D',
        feature: 'WebGIS',
        to: '/map?layers=trees,green,cityscapes&at=4.27395,52.09335&z=16.5&pin=1&label=Voorbeeldstraat%201%2C%20Statenkwartier',
        match: (p) => p === '/map',
      },
    ],
  },
  {
    id: 'flat',
    n: 2,
    title: 'Clearing out mum’s flat',
    caller: 'Daughter of a resident',
    quote: '“My mum is moving into a care home… old sofa, mattress and a fridge. Does the municipality come and pick that up?”',
    steps: [
      {
        title: 'Type “take away furniture” → no match, but it shows questions others asked',
        feature: '1.3 No match',
        to: '/search?q=take%20away%20furniture',
        match: (p, s) => p === '/search' && /furniture|meubel/.test(q(s)),
      },
      {
        title: 'Try “waste” → too broad → pick Bulky waste from the topics on the left',
        feature: '1.2.3 Broad word → topics',
        to: '/search?q=waste',
        match: (p, s) => p === '/search' && ['waste', 'afval'].includes(q(s)),
      },
      {
        title: 'Learn the official word grofvuil → search it → how to book a pickup',
        feature: '1.2.1 Official word',
        to: '/search?q=grofvuil',
        match: (p, s) => p === '/search' && /grofvuil|bulky/.test(q(s)),
      },
      {
        title: 'Notice “Book a bulky waste pickup” in Most asked today — end of the month, everyone moves',
        feature: 'Most asked today',
        to: '/',
        match: (p) => p === '/',
      },
      {
        title: '“And the fridge?” — the page doesn’t say → Report missing information',
        feature: '3 Report',
        to: '/result/bulky-pickup',
        match: (p) => p === '/result/bulky-pickup',
      },
      {
        title: 'Bonus: “Where can she bring it herself?” → answered on a map, nearest first',
        feature: 'Map answer',
        to: '/search?q=where%20is%20the%20nearest%20waste%20drop-off%20point%3F',
        match: (p, s) => p === '/search' && /drop/.test(q(s)),
      },
    ],
  },
  {
    id: 'dad',
    n: 3,
    title: 'Help for dad',
    caller: 'Son of an older resident (English-speaking)',
    quote: '“Sorry, my Dutch isn’t good. My father is 82, lives alone, fell last week — he can’t do the stairs anymore. Can the municipality help? He also got a letter from something called C-A-K.”',
    say: 'My father is 82, lives alone and can’t do the stairs anymore. Can the municipality help?',
    lang: 'nl',
    steps: [
      { title: 'Switch the screen to English (top right)', feature: 'Translate', match: (_p, _s, l) => l === 'en' },
      {
        title: 'Ask the question → direct answer: help at home through the Wmo',
        feature: '1.1 Question → direct answer',
        to: '/search?q=My%20father%20is%2082%2C%20lives%20alone%20and%20can%E2%80%99t%20do%20the%20stairs%20anymore.%20Can%20the%20municipality%20help%3F',
        match: (p, s) => p === '/search' && /stairs|lives alone|wmo/.test(q(s)),
      },
      {
        title: 'Look up Wmo and CAK in the abbreviations quick search, then the full list under Zorg & Welzijn',
        detail: 'Click the underlined abbreviation in the answer.',
        feature: '4 Abbreviations',
        to: '/abbreviations?dept=Zorg%20%26%20Welzijn&q=CAK',
        match: (p) => p === '/abbreviations',
      },
      { title: 'The answer is full of official terms → Make it simpler', feature: 'Make it simpler' },
      { title: 'The personal contribution differs between two sources → both are shown → Report this conflict', feature: 'Two sources clashing · 3 Report' },
      { title: 'Check the report in My reports', feature: 'My reports', to: '/reports', match: (p) => p === '/reports' },
    ],
  },
];

export const scenarioById = (id: string) => SCENARIOS.find((s) => s.id === id);

/** Coverage check from the scenario sheet: feature × scenario. */
export const COVERAGE: [string, number[]][] = [
  ['Voice input', [1]],
  ['Most asked today', [2]],
  ['1.1 Question → direct answer', [3]],
  ['Filters', [1]],
  ['1.2.1 Official word', [2]],
  ['1.2.2 Their word', [1]],
  ['1.2.3 Broad word → topics', [2]],
  ['1.3 No match', [2]],
  ['2 Data detail', [1]],
  ['3 Report', [2, 3]],
  ['My reports', [3]],
  ['Two sources clashing', [3]],
  ['New rule + earlier version', [1]],
  ['4 Abbreviations', [3]],
  ['Translate', [3]],
  ['Make it simpler', [3]],
  ['Difficult term', [1]],
  ['WebGIS (2D / 3D)', [1, 2]],
];
