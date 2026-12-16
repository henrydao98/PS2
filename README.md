# WEGWIJS — KCC knowledge search (prototype)

Web build of the Figma prototype *PS2 · main (sprint3)*. React 18 + Vite + TypeScript, `motion` for animation,
plain CSS with design tokens (see [DESIGN-SYSTEM.md](./DESIGN-SYSTEM.md)).

## Run

```bash
npm install
npm run dev
```

## Deploy to Vercel

```bash
npx vercel --prod
```

`vercel.json` rewrites every path to `index.html` so deep links like `/search?q=permit` work.

## Try these searches

| Search | Screen |
|---|---|
| `can I put a dormer on the back of my roof?` | Direct answer, difficult word, simpler wording, narrow |
| `how high can a dormer be` | Two sources disagree |
| `can a second car get a parking permit?` | Rule changed |
| `parking permit` | Word → official word, results, outdated / not verified |
| `car sticker for my street` | Matched from your words |
| `permit` | Word lands in several topics |
| `thing you need to leave your car overnight` | No match → did you mean |
| `tijdelijke gehandicaptenparkeerplaats verlengen` | Nothing written down |
| `rent out a room`, `permit renting a home`, `parking permit for my new address` | Guided narrowing flows |

Also: `/abbreviations`, `/reports`, `/topics`, `/design-system`, and the green button (bottom right) for the abbreviation drawer.

EXPO searches: `Hi, I have a big tree in my garden…`, `Statenlaan 84`, `is the whole street protected?`, `can the municipality pick up old furniture?`,
`where is the closest drop-off point?`, `what does CAK mean?`, `how much will he have to pay per month?`, `what is this called in Dutch?`.

## Demo scenarios (EXPO script)

Open **/demo** for the three EXPO calls (tree in the garden · clearing out mum's flat · help for dad), taken from
the FigJam section *EXPO SCRIPT*. Each card shows the opening line, what the caller answers when asked
("If they ask the caller"), the hint line and the closing line.
"Start scenario" resets the demo state and opens a small guide that follows the screen.
During a scenario the microphone uses a scripted transcript, so the demo never depends on the room's mic.
The demo address Statenlaan 84 works without the address service.

### Every way a visitor may type it

[`src/data/expoQuestions.ts`](./src/data/expoQuestions.ts) lists 414 phrasings (English and Dutch) for every moment
of the three calls, with the screen each must open. The readable list is [docs/EXPO-QUESTIONS.md](./docs/EXPO-QUESTIONS.md).

```bash
npm run check:questions            # every phrasing, link, suggestion, help answer and tip target
npm run check:questions -- --write # also rewrite docs/EXPO-QUESTIONS.md
```

### Follow-up questions

A short next question is read in the context of the call: after the Wmo answer, "How much per month?" opens the
personal contribution; after the tree answer, "And the whole street?" opens the protected-area map. A green line
says so, with "Search it on its own". The topic (and the caller's address, once given) is kept in the tab for 30 minutes.

## Onboarding and help

- **All at once, before the first call** — one welcome card on the first visit, then one guided tour (13 steps, about a
  minute) through the features the three EXPO scenarios use. Each step opens an example search and points at one part
  of the screen. "Skip tutorial" is on every step (and Esc). The tour ends on the page where it started and puts back
  the call memory, so the examples leave no trace. Nothing appears by itself later, so it never gets in the way during
  a call. Steps whose element is not on the screen (a header link on a phone) are skipped; on a phone the tip is a
  bottom sheet. Content: [`src/data/tours.ts`](./src/data/tours.ts); targets are `data-tour="…"` attributes.
- **Help** (header) — an assistant for "how does this work again?". It answers from
  [`src/data/help.ts`](./src/data/help.ts) (28 topics, English and Dutch) in the browser, without a network or an
  AI service, so it is fast and never makes anything up. "Show me" opens the page and points at the element. A question
  it does not know can be searched in the knowledge base. The panel can also start the tour again.

## WebGIS (/map)

A question about a place or an area is answered on a map.

- **2D** for areas and places: rule areas, municipal places, zones, permits with a location (22 layers).
- **3D** for what has depth: buildings, and **Underground** — click a spot to dig a cut-away pit that shows the soil
  layers (from the municipal geological map) and the groundwater level (interpolated from 5,237 municipal wells).
- Search addresses (PDOK Locatieserver), places and layers; click anywhere for "What applies here".
- Small live maps appear inside answers and source pages ("Open in WebGIS").

Data: Gemeente Den Haag open data, PDOK (CBS, RCE, Luchtfoto), OpenStreetMap via OpenFreeMap.
Layers marked *demo* use real areas with an example rule. Rebuild the data with
`python3 scripts/build-geo.py <raw-download-folder> public/data/geo`.

Stack: MapLibre GL (basemap + layers), three.js as a MapLibre custom layer (soil pit). Both load only on map pages.
