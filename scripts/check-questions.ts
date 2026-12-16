/* Runs every EXPO question through the search and checks it opens the expected screen.
   Also checks that every answer, map and flow the search can open exists, and that every
   suggestion and example link in the app still leads somewhere.

     npm run check:questions            check
     npm run check:questions -- --write also write docs/EXPO-QUESTIONS.md            */

import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ANSWERS, docById, MOST_ASKED, SUGGESTIONS } from '../src/data/content';
import { EXPO_QUESTIONS, type Ctx } from '../src/data/expoQuestions';
import { FLOWS } from '../src/data/flows';
import { MAP_ANSWERS } from '../src/data/mapAnswers';
import { QUERY_SUGGESTIONS } from '../src/data/searchSuggestions';
import { ADDRESS_NEXT, ADDRESS_TOPICS } from '../src/data/address';
import { ABBR_CARE_RELATED, ABBR_NEXT, GLOSSARY } from '../src/data/glossary';
import { HELP_TOPICS } from '../src/data/help';
import { GUIDE } from '../src/data/tours';
import { askHelp } from '../src/lib/helpBot';
import { SCENARIOS } from '../src/data/scenarios';
import { resolve, type Resolution } from '../src/lib/search';

const WASTE_TOPICS = ['Household waste', 'Bulky waste', 'Garden waste', 'Hazardous waste', 'Drop-off points'];

export function sig(r: Resolution): string {
  switch (r.kind) {
    case 'answer':
    case 'flow':
    case 'map':
      return `${r.kind}:${r.id}`;
    case 'results':
      return `results:${r.term.toLowerCase()}`;
    case 'topics':
      // "afval", "rubbish" and "waste" open the same broad-word page
      return `topics:${r.docs.length && r.docs.every((d) => WASTE_TOPICS.includes(d.topic)) ? 'waste' : r.term.toLowerCase()}`;
    case 'nomatch':
      return `nomatch:${r.mode}${r.suggestions[0] ? `:${r.suggestions[0].word}` : ''}`;
    case 'abbr':
      return `abbr:${r.codes.join(',')}`;
    case 'translate':
      return `translate:${r.topic ?? 'none'}`;
    default:
      return r.kind;
  }
}

const fails: string[] = [];
let checks = 0;
const CTXS: (Ctx | null)[] = [null, 'tree', 'waste', 'care'];

/* 1 · every phrasing opens the expected screen */
for (const g of EXPO_QUESTIONS) {
  for (const q of g.questions) {
    checks++;
    const got = sig(resolve(q, g.ctx ?? null));
    if (got !== g.expect) fails.push(`S${g.scenario} · ${g.moment}\n    “${q}”${g.ctx ? ` (after ${g.ctx})` : ''}\n    expected ${g.expect}, got ${got}`);
    // A question that names its topic must not change with what was asked before it.
    if (!g.ctx && !g.expect.startsWith('translate:none')) {
      for (const c of CTXS.slice(1)) {
        checks++;
        const other = sig(resolve(q, c));
        if (other !== g.expect) fails.push(`S${g.scenario} · ${g.moment}\n    “${q}” after a ${c} answer\n    expected ${g.expect}, got ${other}`);
      }
    }
  }
}

/* 2 · everything the search can open exists */
const exists = (r: Resolution) =>
  r.kind === 'answer' ? !!ANSWERS[r.id] : r.kind === 'map' ? !!MAP_ANSWERS[r.id] : r.kind === 'flow' ? !!FLOWS[r.id] : r.kind === 'results' || r.kind === 'topics' ? r.docs.length > 0 : true;

const links = new Set<string>();
SUGGESTIONS.forEach((s) => [s.en, s.nl, s.to].forEach((x) => x && !x.startsWith('/') && links.add(x)));
MOST_ASKED.forEach((m) => [m.to].forEach((x) => !x.startsWith('/') && links.add(x)));
QUERY_SUGGESTIONS.forEach((s) => [s.en, s.nl, s.to].forEach((x) => x && !x.startsWith('/') && links.add(x)));
Object.values(ANSWERS).forEach((a) => [...a.related, ...(a.nl?.related ?? [])].forEach((r) => !r.to.startsWith('/') && links.add(r.to)));
Object.values(MAP_ANSWERS).forEach((a) => a.related.forEach((r) => !r.to.startsWith('/') && links.add(r.to)));
Object.values(FLOWS).forEach((f) => f.often.forEach((r) => !r.to.startsWith('/') && links.add(r.to)));
HELP_TOPICS.forEach((h) => h.actions?.forEach((a) => a.to.startsWith('/search?q=') && links.add(decodeURIComponent(a.to.slice('/search?q='.length)))));
EXPO_QUESTIONS.forEach((g) => g.questions.forEach((q) => links.add(q)));
[...ABBR_CARE_RELATED.en, ...ABBR_CARE_RELATED.nl, ...Object.values(ABBR_NEXT).flatMap((n) => [n.en, n.nl])].forEach((r) => !r.to.startsWith('/') && links.add(r.to));
[...ADDRESS_TOPICS.en, ...ADDRESS_TOPICS.nl, ...Object.values(ADDRESS_NEXT).flatMap((n) => [...n.en, ...n.nl])].forEach((r) => links.add(r.to));

for (const q of links) {
  for (const c of CTXS) {
    checks++;
    const r = resolve(q, c);
    if (!exists(r)) fails.push(`“${q}”${c ? ` (after ${c})` : ''} opens ${sig(r)}, which does not exist`);
  }
}

/* 2b · the Dutch-words page: each topic's links open that topic's answer, in both languages */
const TOPIC_OF: Record<Ctx, (s: string) => boolean> = {
  care: (s) => s === 'answer:wmo-help',
  tree: (s) => s === 'flow:tree',
  waste: (s) => s === 'answer:bulky-pickup',
};
for (const g of Object.values(GLOSSARY)) {
  for (const c of CTXS) {
    checks += 3;
    for (const q of [g.queryEn, g.queryNl]) if (!TOPIC_OF[g.topic](sig(resolve(q, c)))) fails.push(`glossary ${g.topic}: “${q}”${c ? ` (after ${c})` : ''} opens ${sig(resolve(q, c))}`);
    const ask = sig(resolve(g.ask, c));
    if (ask !== `translate:${g.topic}`) fails.push(`glossary ${g.topic}: “${g.ask}”${c ? ` (after ${c})` : ''} opens ${ask}`);
  }
}
for (const [code, n] of Object.entries(ABBR_NEXT)) for (const r of [n.en, n.nl]) if (r.to.startsWith('/result/') && !docById(r.to.slice(8))) fails.push(`abbreviation ${code}: link ${r.to} not found`);

/* 2c · demo scenarios: each step's link is found by its own step, so the guide moves on */
for (const sc of SCENARIOS) {
  sc.steps.forEach((st, i) => {
    if (!st.to) return;
    checks++;
    const u = new URL(st.to, 'http://x');
    if (u.pathname === '/search') {
      const r = resolve(u.searchParams.get('q') ?? '', null);
      if (!exists(r)) fails.push(`scenario ${sc.n} step ${i + 1}: opens ${sig(r)}, which does not exist`);
    }
    if (st.match && !st.match(u.pathname, u.searchParams, 'en')) fails.push(`scenario ${sc.n} step ${i + 1}: its own link (${st.to}) does not match the step`);
    // A later step must not claim this step's screen, or the guide skips ahead.
    sc.steps.slice(i + 1).forEach((later, j) => {
      if (later.match?.(u.pathname, u.searchParams, 'en') && !(u.pathname === '/' || later.to === st.to))
        fails.push(`scenario ${sc.n} step ${i + 1}: step ${i + j + 2} also matches ${st.to}`);
    });
  });
}

/* 2d · the help assistant finds the right topic for every example, in either screen language */
for (const h of HELP_TOPICS) {
  for (const ex of h.examples) {
    for (const lang of ['en', 'nl'] as const) {
      checks++;
      const r = askHelp(ex, lang);
      const got = r.kind === 'topic' ? r.topic.id : r.kind;
      if (got !== h.id) fails.push(`help: “${ex}” finds ${got}, expected ${h.id}`);
    }
  }
  for (const id of h.related ?? []) if (!HELP_TOPICS.some((x) => x.id === id)) fails.push(`help ${h.id}: related topic ${id} not found`);
  for (const a of h.actions ?? []) {
    checks++;
    if (a.to.startsWith('/search?q=')) {
      const q = decodeURIComponent(a.to.slice('/search?q='.length));
      const got = sig(resolve(q, null));
      if (a.expect && got !== a.expect) fails.push(`help ${h.id}: “${q}” opens ${got}, expected ${a.expect}`);
    } else if (a.to.startsWith('/result/') && !docById(a.to.slice(8))) fails.push(`help ${h.id}: ${a.to} not found`);
  }
}

/* 2e · every element a tip or “Show me” points at exists in the code */
const srcText = (() => {
  const out: string[] = [];
  const walk = (d: string) =>
    readdirSync(d).forEach((f) => {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (p.endsWith('.tsx')) out.push(readFileSync(p, 'utf8'));
    });
  walk(join(process.cwd(), 'src'));
  return out.join('\n');
})();
const targets = new Set([...GUIDE.map((s) => s.target), ...HELP_TOPICS.flatMap((h) => (h.actions ?? []).map((a) => a.point).filter((x): x is string => !!x))]);
for (const tg of targets) {
  checks++;
  const placed =
    srcText.includes(`data-tour="${tg}"`) ||
    srcText.includes(`tour="${tg}"`) ||
    srcText.split('\n').some((l) => /\btour\b|data-tour/.test(l) && l.includes(`'${tg}'`));
  if (!placed) fails.push(`tip target “${tg}” is not on any screen (no data-tour="${tg}")`);
}

/* 2f · every step of the tour opens a page that has its element */
const SHOWS: Record<string, (r: Resolution) => boolean> = {
  matched: (r) => r.kind === 'flow' && !!r.via,
  factors: (r) => r.kind === 'flow',
  'caller-address': (r) => r.kind === 'map',
  followup: (r) => !!r.followUp,
  didyoumean: (r) => r.kind === 'nomatch' && r.mode === 'didyoumean' && r.suggestions.length > 0,
  'dont-guess': (r) => r.kind === 'nomatch',
  conflict: (r) => r.kind === 'answer' && !!ANSWERS[r.id]?.conflict,
  'abbr-answer': (r) => r.kind === 'abbr',
};
GUIDE.forEach((st, i) => {
  if (!st.to?.startsWith('/search?q=')) return;
  checks++;
  const q = decodeURIComponent(st.to.slice('/search?q='.length));
  const r = resolve(q, st.ctx ?? null);
  const ok = SHOWS[st.target];
  if (!ok) fails.push(`tour step ${i + 1} (${st.target}): no rule for which page shows it`);
  else if (!ok(r)) fails.push(`tour step ${i + 1}: “${q}”${st.ctx ? ` after ${st.ctx}` : ''} opens ${sig(r)}, which has no “${st.target}”`);
});
HELP_TOPICS.forEach((h) =>
  (h.actions ?? []).forEach((a) => {
    checks++;
    if (a.to.startsWith('#') && a.to !== '#tour') fails.push(`help ${h.id}: action “${a.to}” is not known (only #tour)`);
  }),
);

/* 3 · answers have what the page needs */
for (const a of Object.values(ANSWERS)) {
  checks++;
  if (!a.official.headline || !a.simple.headline || !a.related.length) fails.push(`answer ${a.id} is missing a headline, a simple version or related questions`);
  if (a.ruleChange?.earlierId && !docById(a.ruleChange.earlierId)) fails.push(`answer ${a.id}: earlier version ${a.ruleChange.earlierId} not found`);
  if (!docById(a.procedureId)) fails.push(`answer ${a.id}: procedure ${a.procedureId} not found`);
  [...a.related, ...(a.nl?.related ?? [])].forEach((r) => r.to.startsWith('/result/') && !docById(r.to.slice(8)) && fails.push(`answer ${a.id}: link ${r.to} not found`));
}

const total = EXPO_QUESTIONS.reduce((n, g) => n + g.questions.length, 0);
if (fails.length) {
  console.error(`\n✗ ${fails.length} problem${fails.length > 1 ? 's' : ''} (${checks} checks)\n`);
  fails.forEach((f) => console.error(`  ${f}\n`));
  process.exit(1);
}
console.log(`✓ ${total} EXPO questions in ${EXPO_QUESTIONS.length} groups, ${links.size} links · ${checks} checks passed`);

/* 4 · the list, for people */
if (process.argv.includes('--write')) {
  const out: string[] = [
    '# EXPO questions',
    '',
    'Every way we expect a visitor to type what the caller says in the three EXPO scenarios (FigJam → *EXPO SCRIPT*).',
    'Generated from `src/data/expoQuestions.ts` by `npm run check:questions -- --write`, which also checks that each one opens the screen below.',
    '',
    '“After …” marks a follow-up: typed right after an answer on that topic, so it can leave the topic out. The answer then says it was read as a follow-up.',
    '',
  ];
  const titles = { 1: 'Scenario 1 · A tree in the garden', 2: 'Scenario 2 · Clearing out mum’s flat', 3: 'Scenario 3 · Help for dad' } as const;
  for (const n of [1, 2, 3] as const) {
    out.push(`## ${titles[n]}`, '');
    for (const g of EXPO_QUESTIONS.filter((x) => x.scenario === n)) {
      out.push(`### ${g.moment}${g.ctx ? ` · after a ${g.ctx} answer` : ''}`, '');
      if (g.says) out.push(`> ${g.says}`, '');
      out.push(`**Opens:** ${g.screen} · \`${g.expect}\``, '');
      g.questions.forEach((q) => out.push(`- ${q}`));
      out.push('');
    }
  }
  out.push(`---`, '', `${total} phrasings in ${EXPO_QUESTIONS.length} groups.`, '');
  mkdirSync(join(process.cwd(), 'docs'), { recursive: true });
  writeFileSync(join(process.cwd(), 'docs', 'EXPO-QUESTIONS.md'), out.join('\n'));
  console.log('  wrote docs/EXPO-QUESTIONS.md');
}
