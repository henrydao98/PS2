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
