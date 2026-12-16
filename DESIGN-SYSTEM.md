# WEGWIJS — Design system

Source: Figma `PS2-prototype` → page **main (sprint3)**, plus the FigJam usability test (customer-service agents).
Live reference: `/design-system` route in the app. Tokens: `src/styles/tokens.css`.

## Spirit (from the research)

Agents use WEGWIJS **during a live call**. The page must feel *clean, calm and official* ("a bit like the real
municipality site, so it feels official"), show **where every answer comes from** ("I trust it because it showed all
the sources"), and never leave them stuck. Motion is quiet and fast — it guides the eye, never delays an answer.

## 8px grid

All spacing, component sizes and line-heights are multiples of 8. A **4px half-step** (`--space-0-5`) is allowed only
for optical gaps inside compact controls (icon ↔ label, badge padding). Layout never uses it.

| Token | px |
|---|---|
| `--space-1` … `--space-12` | 8 · 16 · 24 · 32 · 40 · 48 · 64 · 80 · 96 |
| Controls | 32 (sm) · 40 (md) · 48 (lg) · 72 (search) · 56 (FAB) |
| Layout | header 64 · breadcrumb 48 · container 1200 · aside 288 · drawer 416 |

### Corrected from Figma

| Where | Figma | Now |
|---|---|---|
| Header height | 68–69px | 64px |
| Breadcrumb band | 44–45px | 48px |
| Crest | 40 × 36 | 40 × 40 |
| Nav gap | 28px | 32px |
| Card padding (reports / sources) | 19 / 15 / 13px | 24 / 16px |
| Search button | 111 × 52 | auto × 48 |
| Chip inset | 15 / 9px | 16px, height 32 |
| Most-asked row inset | 20 / 14px | 24 / 16px, min-height 64 |
| Line-heights | 15, 17, 18, 21, 23, 26, 27 | 16, 24, 32, 40, 48 |
| Small text | 11–12px | 14px minimum for meta & sources |
| Narrow panel | 300px, 16.67px insets | 304px, 16px insets |

## Type — Inter (self-hosted)

| Class | Size / LH / weight |
|---|---|
| `.t-display` | 40/48 · 700 |
| `.t-headline` | 28/40 · 600 |
| `.t-title` | 24/32 · 600 |
| `.t-subtitle` | 20/32 · 600 |
| `.t-lead` | 18/32 |
| `.t-body` | 16/24 |
| `.t-meta` | 14/24 |
| `.t-overline` | 12/16 · 600 · caps |

## Colour

Primary green `#3b7d47` (hover `#2f6b3a`), crest/accent yellow `#ffd500`, link blue `#3a6ea5`, ink `#141414 / #1f1f1f / #666`,
borders `#e6e3dd`, quiet surface `#f5f4f0`. Source badges: Kennisbank (red tint), denhaag.nl (blue), WebGIS (green),
MS Teams (violet), External (sand). All text pairs meet WCAG AA.

## Motion

| Pattern | Spec |
|---|---|
| Appear | opacity 0→1, y 16→0, 400ms, `cubic-bezier(0.22,1,0.36,1)` |
| Stagger | 48ms per item (32ms for chips) |
| Re-rank (narrowing) | shared layout, 480ms |
| Card hover | lift 2px + shadow-2 + darker border |
| Row hover | accent bar grows to full height, chevron +4px |
| Link hover | underline draws left → right, 200ms |
| Press | scale 0.98 |
| Toggle / tabs | spring thumb (520 / 40) |
| Reduced motion | fades only |

## Research findings → design changes

| Finding (FigJam) | Change |
|---|---|
| T1: "Most asked" item and a chip did nothing / result couldn't open | Every list item, chip and result card is a working link; every result has a detail page |
| T3: three controls for the official wording | One segmented toggle only; simple mode shows a quiet note, no extra link |
| T4: "don't know what to say to the caller" | Conflict box includes **What to say to the caller** script + one-click report |
| T5: no-answer text hard to read | One clear box: "Don't guess", a script to read out, team contact, report button |
| T6: "why is My reports in the footer?" | **My reports** in the main navigation with an open-count badge |
| Q4: source line / report link too small | Meta and source text 14px minimum |
| Q5: "got lost when I clicked and nothing happened" | No dead ends: placeholders give feedback (toast), 404 leads back to search |
