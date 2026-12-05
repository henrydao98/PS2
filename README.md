# Déjà vu — KCC knowledge search (prototype)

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

## Demo scenarios (sprint 3)

Open **/demo** for the three final scenarios (tree in the garden · clearing out mum's flat · help for dad).
"Start scenario" resets the demo state and opens a small guide that follows the screen.
During a scenario the microphone uses a scripted transcript, so the demo never depends on the room's mic.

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
