import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { IconCopy, IconSearch } from '../components/Icons';
import { EASE, Reveal } from '../components/Motion';
import { Breadcrumb } from '../components/ui';
import { ABBREVIATIONS } from '../data/content';
import { useStore } from '../lib/store';

const norm = (s: string) => s.toLowerCase().replace(/[.\s]/g, '');

export default function Abbreviations() {
  const [params] = useSearchParams();
  const initQ = params.get('q') ?? '';
  const initDept = params.get('dept') ?? 'All';
  const first = ABBREVIATIONS.find((a) => (initQ && norm(a.code) === norm(initQ)) || (!initQ && initDept !== 'All' && a.dept === initDept));
  const [q, setQ] = useState('');
  const [dept, setDept] = useState(ABBREVIATIONS.some((a) => a.dept === initDept) ? initDept : 'All');
  const [letter, setLetter] = useState('All');
  const [active, setActive] = useState(first?.code ?? 'VTH');
  const [recent, setRecent] = useState(first ? [first.code, 'VTH', 'NAP'] : ['VTH', 'NAP', 'BGT']);
  const { showToast, openReport } = useStore();

  const depts = useMemo(() => {
    const m = new Map<string, number>();
    ABBREVIATIONS.forEach((a) => m.set(a.dept, (m.get(a.dept) || 0) + 1));
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, []);
  const letters = useMemo(() => [...new Set(ABBREVIATIONS.map((a) => a.code[0].toUpperCase()))].sort(), []);

  const list = ABBREVIATIONS.filter(
    (a) =>
      (dept === 'All' || a.dept === dept) &&
      (letter === 'All' || a.code[0].toUpperCase() === letter) &&
      (!q || norm(a.code + a.full + (a.en || '')).includes(norm(q))),
  );
  const cur = ABBREVIATIONS.find((a) => a.code === active)!;

  const pick = (code: string) => {
    setActive(code);
    setRecent((r) => [code, ...r.filter((x) => x !== code)].slice(0, 3));
  };

  return (
    <>
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Abbreviations' }]} />
      <div className="page">
        <div className="container">
          <Reveal>
            <h1 className="t-display" style={{ marginTop: 'var(--space-3)' }}>
              What does that abbreviation mean?
            </h1>
            <p className="t-lead" style={{ marginTop: 'var(--space-1)', color: 'var(--ink-600)' }}>
              Search for the abbreviation, the full name or the English meaning.
            </p>
          </Reveal>
          <Reveal delay={0.06}>
            <form className="search" role="search" data-tour="abbr-search" style={{ marginTop: 'var(--space-3)' }} onSubmit={(e) => { e.preventDefault(); if (list[0]) pick(list[0].code); }}>
              <IconSearch className="search__icon" />
              <input className="search__input" aria-label="Search for an abbreviation" placeholder="For example vth, N.A.P. or archief" value={q} onChange={(e) => setQ(e.target.value)} />
              <button type="submit" className="btn btn--primary btn--lg">
                Search
              </button>
            </form>
            <div className="row" style={{ marginTop: 'var(--space-2)' }}>
              <span className="t-meta">Recently looked up:</span>
              {recent.map((r) => (
                <button key={r} className="chip chip--white" onClick={() => pick(r)} style={{ height: 'var(--space-3)', paddingInline: 'var(--space-1)', fontSize: 'var(--text-xs)' }}>
                  {r}
                </button>
              ))}
              <span className="t-meta">· Dots, spaces and capitals do not matter.</span>
            </div>
          </Reveal>

          <div className="abbr-grid" style={{ marginTop: 'var(--space-4)' }}>
            <Reveal delay={0.1} as="aside">
              <nav className="facets" aria-label="Departments" data-tour="abbr-depts">
                <button className={`facet${dept === 'All' ? ' is-active' : ''}`} onClick={() => setDept('All')}>
                  <span className="facet__name" style={{ paddingLeft: dept === 'All' ? 'var(--space-1)' : 0 }}>All departments</span>
                  <span className="facet__count">{ABBREVIATIONS.length}</span>
                </button>
                {depts.map(([d, n]) => (
                  <button key={d} className={`facet${dept === d ? ' is-active' : ''}`} onClick={() => setDept(d)}>
                    <span className="facet__name" style={{ fontWeight: 500, paddingLeft: dept === d ? 'var(--space-1)' : 0 }}>{d}</span>
                    <span className="facet__count">{n}</span>
                  </button>
                ))}
                <div className="facets__more">
                  <p className="t-overline">Not found?</p>
                  <button className="link" style={{ paddingInline: 'var(--space-2)', fontSize: 'var(--text-sm)' }} onClick={() => openReport({ title: `Request an abbreviation${q ? `: ${q}` : ''}` })}>
                    Request an abbreviation
                  </button>
                </div>
              </nav>
            </Reveal>

            <Reveal delay={0.14}>
              <div className="row row--between" style={{ marginBottom: 'var(--space-1)' }}>
                <span className="t-meta">{list.length} abbreviations</span>
                <div className="letters" role="group" aria-label="First letter">
                  {['All', ...letters].map((l) => (
                    <button key={l} className={`letter${letter === l ? ' is-active' : ''}`} onClick={() => setLetter(l)}>
                      {l}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ borderTop: 'var(--border-1)' }}>
                <AnimatePresence initial={false}>
                  {list.map((a) => (
                    <motion.button
                      key={a.code}
                      layout="position"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className={`abbr-row${active === a.code ? ' is-active' : ''}`}
                      onClick={() => pick(a.code)}
                    >
                      <span className="abbr-code">{a.code}</span>
                      <span>
                        <span style={{ display: 'block' }}>{a.full}</span>
                        <span className="t-meta">{a.dept}</span>
                      </span>
                      {a.confirmed === false ? <span className="tag tag--warn">not confirmed</span> : <span />}
                    </motion.button>
                  ))}
                </AnimatePresence>
                {list.length === 0 && <p className="empty t-meta">No abbreviation found. Try fewer letters, or request it.</p>}
              </div>
            </Reveal>

            <Reveal delay={0.18} as="aside">
              <AnimatePresence mode="wait">
                <motion.div key={cur.code} className="panel" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} transition={{ duration: 0.28, ease: EASE }} style={{ position: 'sticky', top: 'calc(var(--size-header) + var(--space-3))' }}>
                  <div style={{ padding: 'var(--space-3)' }} className="stack-2">
                    <p className="t-overline">Abbreviation · {cur.dept}</p>
                    <div>
                      <p className="t-display" style={{ fontSize: 'var(--text-3xl)', lineHeight: 'var(--lh-3xl)' }}>{cur.code}</p>
                      <p className="t-strong">{cur.en}</p>
                      <p className="t-meta">Dutch: {cur.full}</p>
                    </div>
                    <button
                      className="btn btn--ghost btn--sm"
                      onClick={() => {
                        navigator.clipboard?.writeText(`${cur.code}: ${cur.full}${cur.en ? ` (${cur.en})` : ''}`).catch(() => {});
                        showToast({ text: `Meaning of ${cur.code} copied.` });
                      }}
                    >
                      <IconCopy /> Copy meaning
                    </button>
                    {cur.plain && (
                      <div>
                        <p className="t-overline">In plain language</p>
                        <p style={{ marginTop: 'var(--space-0-5)' }}>{cur.plain}</p>
                      </div>
                    )}
                    {cur.example && (
                      <div>
                        <p className="t-overline">How it appears in an instruction</p>
                        <p style={{ marginTop: 'var(--space-0-5)', fontStyle: 'italic' }}>{cur.example}</p>
                      </div>
                    )}
                  </div>
                  <button className="panel__foot" onClick={() => openReport({ title: `Change to abbreviation ${cur.code}` })}>
                    Something not right? Suggest a change ›
                  </button>
                </motion.div>
              </AnimatePresence>
            </Reveal>
          </div>
        </div>
      </div>
    </>
  );
}
