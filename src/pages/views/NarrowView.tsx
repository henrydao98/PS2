import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { IconCheck, IconCheckCircle, IconClock } from '../../components/Icons';
import { EASE, Reveal } from '../../components/Motion';
import { RelatedPanel, Segmented, SourceBadge } from '../../components/ui';
import { docById } from '../../data/content';
import type { Factor, Flow } from '../../data/flows';
import { useStore } from '../../lib/store';

/* Guided narrowing (frames 1.01 → 3.12): tick a factor, answer it, the row
   collapses into a chip and the results on the right re-rank. */
export default function NarrowView({ flow, query }: { flow: Flow; query: string }) {
  const [sel, setSel] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<string | null>(null);
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const [mode, setMode] = useState<'simple' | 'official'>('official');
  const { openReport } = useStore();

  const result = useMemo(() => flow.resolve(sel), [flow, sel]);
  const filled = Object.keys(sel).length;
  const total = flow.factors.length;

  const ordered = useMemo(() => {
    const fits = result.fits.filter((id, i, a) => a.indexOf(id) === i && flow.docs.includes(id));
    return { fits, rest: flow.docs.filter((d) => !fits.includes(d)) };
  }, [result, flow]);

  const choose = (f: Factor, v: string) => {
    setSel((s) => ({ ...s, [f.id]: v }));
    setTicked((t) => ({ ...t, [f.id]: true }));
    setOpen(null);
  };
  const toggle = (f: Factor) => {
    if (ticked[f.id]) {
      // un-tick clears the value
      setTicked((t) => ({ ...t, [f.id]: false }));
      setSel((s) => {
        const n = { ...s };
        delete n[f.id];
        return n;
      });
      setOpen(null);
    } else {
      setTicked((t) => ({ ...t, [f.id]: true }));
      setOpen(f.id);
    }
  };
  const clear = () => {
    setSel({});
    setTicked({});
    setOpen(null);
  };

  const basedOn = flow.factors.filter((f) => sel[f.id]).map((f) => (f.short ? f.short(sel[f.id]) : sel[f.id]));
  const count = ordered.fits.length + ordered.rest.length;

  return (
    <>
      <Reveal delay={0.04}>
        <p className="row t-meta" style={{ marginTop: 'var(--space-2)', color: 'var(--ink-600)' }}>
          {count} results for “{query}” <span aria-hidden>·</span> <span style={{ color: 'var(--color-primary)', fontWeight: 600 }}>searched {flow.sources} sources</span>
        </p>
      </Reveal>

      <div className="grid-narrow">
        {/* ---- Left: narrow panel ---- */}
        <Reveal delay={0.08} as="aside">
          <div className="narrow" aria-label="Narrow this answer">
            <div className="narrow__head">
              <div className="row row--between">
                <span className="t-strong">Narrow this answer</span>
                <span className="t-meta">
                  {filled} of {total} filled
                </span>
              </div>
              <p className="t-meta">Fill in what you know. You can skip the rest.</p>
              <div className="progress" aria-hidden>
                <div className="progress__bar" style={{ width: `${(filled / total) * 100}%` }} />
              </div>
            </div>
            {flow.factors.map((f) => (
              <FactorRow
                key={f.id}
                f={f}
                value={sel[f.id]}
                ticked={!!ticked[f.id]}
                open={open === f.id}
                note={f.kind === 'address' && sel[f.id] ? flow.addressNote(sel[f.id]) : undefined}
                onToggle={() => toggle(f)}
                onOpen={() => setOpen(open === f.id ? null : f.id)}
                onChoose={(v) => choose(f, v)}
              />
            ))}
            <div className="narrow__foot">
              <p className="t-meta">{flow.notAsked}</p>
              <div className="row row--between" style={{ marginTop: 'var(--space-1)' }}>
                <span className="t-meta">Nothing is saved.</span>
                <button type="button" className="link link--green" onClick={clear} disabled={!filled} style={{ fontSize: 'var(--text-sm)', opacity: filled ? 1 : 0.48 }}>
                  Clear all
                </button>
              </div>
            </div>
          </div>
        </Reveal>

        {/* ---- Middle: answer + ranked results ---- */}
        <div>
          <AnimatePresence mode="popLayout">
            {result.answer && (
              <motion.section
                key={result.answer.headline}
                className="stack-2"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.4, ease: EASE }}
                style={{ marginBottom: 'var(--space-4)' }}
              >
                <div className="answer__head">
                  <span className="t-overline t-overline--green">Direct answer</span>
                  <Segmented label={`Wording-${flow.id}`} value={mode} onChange={setMode} options={[{ value: 'simple', label: 'Simpler' }, { value: 'official', label: 'Official wording' }]} />
                </div>
                <h1 className="t-headline">{mode === 'simple' ? result.answer.simpleHeadline : result.answer.headline}</h1>
                <p className="t-lead">{mode === 'simple' ? result.answer.simpleBody : result.answer.body}</p>
                {result.answer.ruleChange && (
                  <div className="callout">
                    <p className="callout__title">
                      <IconClock /> {result.answer.ruleChange.title}
                    </p>
                    <p style={{ marginTop: 'var(--space-1)' }}>{result.answer.ruleChange.text}</p>
                    <p className="t-meta" style={{ marginTop: 'var(--space-1)' }}>
                      {result.answer.ruleChange.by}
                    </p>
                  </div>
                )}
                <div className="based-on">
                  <span className="t-meta">Based on</span>
                  {basedOn.map((b) => (
                    <span key={b} className="tag tag--muted" style={{ textTransform: 'none', letterSpacing: 0, fontWeight: 500, fontSize: 'var(--text-sm)' }}>
                      {b}
                    </span>
                  ))}
                </div>
                <div className="row" style={{ gap: 'var(--space-3)' }}>
                  <span className="meta-item meta-item--ok">
                    <IconCheckCircle /> Checked against {flow.sources} sources
                  </span>
                  <button type="button" className="link" style={{ fontSize: 'var(--text-sm)' }} onClick={() => openReport({ title: 'This answer does not fit the situation', query })}>
                    Something wrong? Report it
                  </button>
                </div>
              </motion.section>
            )}
          </AnimatePresence>

          {!result.answer && filled === 0 && (
            <Reveal delay={0.12}>
              <p className="t-meta" style={{ marginBottom: 'var(--space-2)' }}>
                General results. Tick what you know on the left to get a direct answer.
              </p>
            </Reveal>
          )}

          <LayoutGroup>
            <div className="stack-2">
              {ordered.fits.length > 0 && (
                <motion.p layout="position" className="t-overline t-overline--green">
                  Fits this situation
                </motion.p>
              )}
              {[...ordered.fits, ...ordered.rest].map((id, i) => {
                const d = docById(id)!;
                const fits = i < ordered.fits.length;
                return (
                  <motion.div
                    key={id}
                    layout
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ layout: { duration: 0.48, ease: EASE }, opacity: { duration: 0.32, delay: 0.12 + i * 0.048 }, y: { duration: 0.4, ease: EASE, delay: 0.12 + i * 0.048 } }}
                  >
                    {i === ordered.fits.length && ordered.fits.length > 0 && <p className="t-overline" style={{ margin: 'var(--space-2) 0' }}>Also related</p>}
                    <Link to={`/result/${d.id}`} className="card card--interactive" style={fits ? { borderColor: 'var(--color-primary)', boxShadow: 'inset 4px 0 0 var(--color-primary)' } : undefined}>
                      <h3 className="result__title">{d.title}</h3>
                      <div className="result__source">
                        <SourceBadge source={d.source} />
                        <span className="result__path">{d.path}</span>
                      </div>
                      <p className="result__desc">{d.desc}</p>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          </LayoutGroup>
        </div>

        {/* ---- Right ---- */}
        <div>
          <RelatedPanel title="Often needed with this" items={flow.often} footer="Add what you were looking for." footerQuery={query} />
        </div>
      </div>
    </>
  );
}

function FactorRow({
  f,
  value,
  ticked,
  open,
  note,
  onToggle,
  onOpen,
  onChoose,
}: {
  f: Factor;
  value?: string;
  ticked: boolean;
  open: boolean;
  note?: string;
  onToggle: () => void;
  onOpen: () => void;
  onChoose: (v: string) => void;
}) {
  const [addr, setAddr] = useState(value || '');
  const submitAddr = (e: FormEvent) => {
    e.preventDefault();
    if (addr.trim()) onChoose(addr.trim());
  };

  return (
    <div className="factor">
      <div className="factor__head" style={{ cursor: 'default' }}>
        <button type="button" className={`checkbox${ticked ? ' is-on' : ''}`} role="checkbox" aria-checked={ticked} aria-label={f.label} onClick={onToggle}>
          <IconCheck size={16} />
        </button>
        <button type="button" onClick={ticked ? onOpen : onToggle} style={{ textAlign: 'left' }} aria-expanded={open}>
          <span className="factor__label" style={{ display: 'block' }}>
            {f.label}
            {f.optional && <span className="t-meta"> · optional</span>}
          </span>
          {!value && <span className="factor__hint">{f.hint}</span>}
        </button>
        {value && !open ? (
          <motion.button
            type="button"
            onClick={onOpen}
            className="chip chip--active"
            style={{ height: 'var(--space-3)', paddingInline: 'var(--space-1)', fontSize: 'var(--text-xs)', maxWidth: 136, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.24, ease: EASE }}
            title={`${value} — click to change`}
          >
            {f.short ? f.short(value) : value}
          </motion.button>
        ) : (
          <span />
        )}
        {note && !open && (
          <span className="factor__value t-meta" style={{ color: 'var(--color-primary)' }}>
            ↳ {note}
          </span>
        )}
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.32, ease: EASE }} style={{ overflow: 'hidden' }}>
            <div className="factor__body">
              {f.kind === 'address' ? (
                <form onSubmit={submitAddr} className="stack-1">
                  <label htmlFor={`addr-${f.id}`} className="t-meta">
                    Street and number
                  </label>
                  <input id={`addr-${f.id}`} className="text-input" value={addr} onChange={(e) => setAddr(e.target.value)} placeholder="Voorbeeldstraat 1" autoFocus />
                  <div className="row">
                    <button type="submit" className="btn btn--primary btn--sm">
                      Use address
                    </button>
                    <button type="button" className="btn btn--ghost btn--sm" onClick={() => onChoose('Voorbeeldstraat 1')}>
                      Use example
                    </button>
                  </div>
                </form>
              ) : (
                <div role="radiogroup" aria-label={f.label}>
                  {f.options!.map((o) => (
                    <button key={o} type="button" role="radio" aria-checked={value === o} className={`option${value === o ? ' is-selected' : ''}`} onClick={() => onChoose(o)}>
                      <span className="radio" aria-hidden />
                      {o}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

