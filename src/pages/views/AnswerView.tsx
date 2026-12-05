import { AnimatePresence, motion } from 'motion/react';
import { Fragment, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { IconCheck, IconCheckCircle, IconChevron, IconChevronDown, IconClock, IconClose, IconPhone, IconWarning } from '../../components/Icons';
import { EASE, Item, Reveal, Stagger } from '../../components/Motion';
import { RelatedPanel, Segmented, SourceBadge } from '../../components/ui';
import { TERMS, type Answer } from '../../data/content';
import { useStore } from '../../lib/store';

/* Narrowing questions that sit on top of a direct answer ("Narrow this answer · n questions") */
type Narrow = { id: string; label: string; options: string[] }[];
const NARROW: Record<string, { questions: Narrow; override: (s: Record<string, string>) => { headline: string; body: string } | null }> = {
  dormer: {
    questions: [
      { id: 'roof', label: 'Which side of the roof?', options: ['Rear', 'Front or side', 'Doesn’t know'] },
      { id: 'monument', label: 'Is the house a listed monument?', options: ['No', 'Yes', 'Doesn’t know'] },
      { id: 'height', label: 'How high will it be?', options: ['Up to 1.75 m', 'Higher than 1.75 m', 'Doesn’t know'] },
      { id: 'kind', label: 'Private or business?', options: ['Private', 'Business'] },
    ],
    override: (s) => {
      if (s.monument === 'Yes') return { headline: 'A permit is needed: the house is a listed monument.', body: 'Any dormer on a listed monument needs an environmental permit, also on the rear roof. Refer the caller to the Permits team for the heritage check.' };
      if (s.roof === 'Front or side') return { headline: 'A permit is needed for a dormer on the front or side roof.', body: 'Only a dormer on the rear roof can be permit-free. On the front or side roof an environmental permit is always required.' };
      if (s.height === 'Higher than 1.75 m') return { headline: 'A permit is needed: the dormer is higher than 1.75 m.', body: 'Above 1.75 m the dormer is no longer permit-free. An environmental permit is required.' };
      return null;
    },
  },
  'dormer-height': { questions: [], override: () => null },
  'second-car': {
    questions: [
      { id: 'when', label: 'When was the application made?', options: ['Before 1 January 2026', 'On or after 1 January 2026', 'Not applied yet'] },
      { id: 'zone', label: 'Which zone?', options: ['Centrum', 'Rivierenbuurt', 'Other zone'] },
      { id: 'lease', label: 'Is the second car a lease car?', options: ['No', 'Yes'] },
      { id: 'disabled', label: 'Disabled parking card?', options: ['No', 'Has a card'] },
    ],
    override: (s) => {
      if (s.when === 'Before 1 January 2026') return { headline: 'This application is still handled with the old rule: the second permit is given directly.', body: 'Applications made before 1 January 2026 follow the rule that was valid then. No waiting list.' };
      if (s.disabled === 'Has a card') return { headline: 'With a disabled parking card, ask for a disabled parking space instead.', body: 'A disabled parking card holder can request a personal disabled parking space near the home. This is not on the second-permit waiting list.' };
      return null;
    },
  },
  objection: { questions: [], override: () => null },
};

export default function AnswerView({ answer, query }: { answer: Answer; query: string }) {
  const [mode, setMode] = useState<'simple' | 'official'>('official');
  const [narrowOpen, setNarrowOpen] = useState(false);
  const [sel, setSel] = useState<Record<string, string>>({});
  const { openReport, showToast } = useStore();
  const cfg = NARROW[answer.id];
  const override = cfg?.override(sel) ?? null;
  const filled = Object.keys(sel).length;

  const headline = override ? override.headline : mode === 'simple' ? answer.simple.headline : answer.official.headline;
  const body = override ? override.body : mode === 'simple' ? answer.simple.body : answer.official.body;

  return (
    <>
      {cfg && cfg.questions.length > 0 && (
        <Reveal delay={0.04}>
          <button type="button" className="narrow-bar" aria-expanded={narrowOpen} onClick={() => setNarrowOpen((v) => !v)}>
            <span>
              <span className="t-strong">Narrow this answer</span>
              <span className="t-meta">
                {' '}
                · {filled ? `${filled} of ${cfg.questions.length} filled` : `${cfg.questions.length} questions`}
              </span>
            </span>
            <IconChevronDown />
          </button>
          <AnimatePresence initial={false}>
            {narrowOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.32, ease: EASE }}
                style={{ overflow: 'hidden' }}
              >
                <div className="card" style={{ marginTop: 'var(--space-1)', display: 'grid', gap: 'var(--space-3)', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
                  {cfg.questions.map((qq) => (
                    <div key={qq.id}>
                      <p className="t-strong" style={{ marginBottom: 'var(--space-1)' }}>
                        {qq.label}
                      </p>
                      <div className="chips">
                        {qq.options.map((o) => (
                          <button
                            key={o}
                            type="button"
                            className={`chip chip--white${sel[qq.id] === o ? ' chip--active' : ''}`}
                            aria-pressed={sel[qq.id] === o}
                            onClick={() => setSel((s) => (s[qq.id] === o ? omit(s, qq.id) : { ...s, [qq.id]: o }))}
                          >
                            {sel[qq.id] === o && <IconCheck />}
                            {o}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                  <div className="row" style={{ gridColumn: '1 / -1' }}>
                    <span className="t-meta">Fill in what you know. You can skip the rest. Nothing is saved.</span>
                    {filled > 0 && (
                      <button type="button" className="link link--green" onClick={() => setSel({})}>
                        Clear all
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Reveal>
      )}

      <div className="grid-answer">
        <div className="stack-3">
          <Reveal delay={0.08} className="answer__head">
            <span className="t-overline t-overline--green">Direct answer</span>
            <Segmented
              label="Wording"
              value={mode}
              onChange={setMode}
              options={[
                { value: 'simple', label: 'Simpler' },
                { value: 'official', label: 'Official wording' },
              ]}
            />
          </Reveal>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={headline}
              className="stack-2"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: EASE }}
            >
              {/* Research (task 3): one control only. The simple version gets a quiet note, not a second toggle or link. */}
              {mode === 'simple' && !override && <p className="t-meta">Plain-language version. Switch to Official wording above if the caller needs the exact text.</p>}
              <motion.h1 className="t-headline" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE, delay: 0.08 }}>
                {headline}
              </motion.h1>
              <p className="t-lead answer__body">
                <RichText text={body} />
              </p>
              {override && (
                <p className="t-meta">
                  Based on what you filled in.{' '}
                  <button type="button" className="link link--green" onClick={() => setSel({})}>
                    Show the general answer
                  </button>
                </p>
              )}
            </motion.div>
          </AnimatePresence>

          {mode === 'official' && !override && answer.official.conditions && (
            <Reveal delay={0.16}>
              <div className="card card--quiet">
                <p className="t-overline">Conditions</p>
                <Stagger as="ul" className="checks stack-1 checks--spaced" delay={0.24}>
                  {answer.official.conditions.map((c) => (
                    <Item as="li" key={c}>
                      <IconCheck />
                      <span>{c}</span>
                    </Item>
                  ))}
                </Stagger>
              </div>
            </Reveal>
          )}

          {answer.ruleChange && !override && (
            <Reveal delay={0.16}>
              <div className="callout">
                <p className="callout__title">
                  <IconClock size={16} /> {answer.ruleChange.title}
                </p>
                <p style={{ marginTop: 'var(--space-1)' }}>{answer.ruleChange.text}</p>
                <div className="row" style={{ marginTop: 'var(--space-1)', gap: 'var(--space-2)' }}>
                  <Link className="link" to="/result/apply-parking-permit">
                    Open earlier version
                  </Link>
                  <span className="t-meta">{answer.ruleChange.by}</span>
                </div>
              </div>
            </Reveal>
          )}

          {answer.conflict && (
            <Reveal delay={0.16}>
              <div className="callout callout--warning">
                <p className="callout__title">
                  <IconWarning /> {answer.conflict.title}
                </p>
                <div className="stack-1" style={{ marginTop: 'var(--space-2)' }}>
                  {answer.conflict.rows.map((r) => (
                    <div key={r.value} className="row" style={{ gap: 'var(--space-2)' }}>
                      <SourceBadge source={r.source} />
                      <span className="t-strong">{r.value}</span>
                      <span className="t-meta">{r.updated}</span>
                      {r.docId ? (
                        <Link className="link" to={`/result/${r.docId}`} style={{ fontSize: 'var(--text-sm)' }}>
                          {r.note}
                        </Link>
                      ) : (
                        <span className="t-meta">· {r.note}</span>
                      )}
                    </div>
                  ))}
                </div>
                {/* Research (task 4): "don't know what to say to the caller" → give the words */}
                <div className="script">
                  <p className="t-overline t-overline--green row">
                    <IconPhone size={16} /> What to say to the caller
                  </p>
                  <p style={{ marginTop: 'var(--space-1)' }}>{answer.conflict.script}</p>
                </div>
                <div className="row" style={{ marginTop: 'var(--space-2)', gap: 'var(--space-2)' }}>
                  <button type="button" className="btn btn--primary btn--sm" onClick={() => openReport({ title: answer.conflict!.title, query })}>
                    Report this conflict
                  </button>
                  <span className="t-meta">The knowledge officers decide which source is right.</span>
                </div>
              </div>
            </Reveal>
          )}

          <Reveal delay={0.2}>
            <div className="card source-box">
              <div className="source-box__top">
                <SourceBadge source={answer.source.source} />
                <span className="t-meta" style={{ color: 'var(--ink-600)' }}>
                  {answer.source.ref} · {answer.source.team}
                </span>
              </div>
              <div className="source-box__bottom">
                <span className="meta-item">
                  <IconClock /> Last updated {answer.updated}
                </span>
                <span className="meta-item meta-item--ok">
                  <IconCheckCircle /> {answer.current}
                </span>
              </div>
              <Link to={`/result/${answer.procedureId}`} className="link-arrow" style={{ marginTop: 'var(--space-1)' }}>
                Open the full procedure <IconChevron />
              </Link>
            </div>
          </Reveal>
          <Reveal delay={0.24}>
            <button type="button" className="link" onClick={() => openReport({ title: 'Something wrong or missing in this answer', query })}>
              Something wrong or missing? Report it
            </button>
          </Reveal>
        </div>

        <div>
          <RelatedPanel title="People usually ask this next" items={answer.related} footerQuery={query} />
          <Reveal delay={0.3}>
            <button type="button" className="link" style={{ marginTop: 'var(--space-2)', fontSize: 'var(--text-sm)' }} onClick={() => showToast({ text: 'Thanks — this helps us rank answers.' })}>
              This answer helped the caller
            </button>
          </Reveal>
        </div>
      </div>
    </>
  );
}

function omit(o: Record<string, string>, k: string) {
  const n = { ...o };
  delete n[k];
  return n;
}

/* [[term]] markers become explainable words */
function RichText({ text }: { text: string }) {
  const parts = text.split(/(\[\[[^\]]+\]\])/g);
  return (
    <>
      {parts.map((p, i) => {
        const m = p.match(/^\[\[(.+)\]\]$/);
        if (m && TERMS[m[1]]) return <Term key={i} id={m[1]} />;
        return <Fragment key={i}>{p}</Fragment>;
      })}
    </>
  );
}

function Term({ id }: { id: string }) {
  const t = TERMS[id];
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const { showToast, openReport } = useStore();

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <span ref={ref} style={{ position: 'relative' }}>
      <button type="button" className="term" aria-expanded={open} onClick={() => setOpen((v) => !v)} title="Difficult word — click for the meaning" style={{ font: 'inherit' }}>
        {t.word}
      </button>
      <AnimatePresence>
        {open && (
          <motion.span
            role="dialog"
            aria-label={`Meaning of ${t.word}`}
            className="popover"
            style={{ left: 0, top: 'calc(100% + var(--space-1))', display: 'block' }}
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.24, ease: EASE }}
          >
            <span className="row row--between" style={{ display: 'flex' }}>
              <span className="t-subtitle">{t.word}</span>
              <span className="row">
                <span className="tag tag--outline">municipality word</span>
                <button type="button" className="icon-btn" aria-label="Close" onClick={() => setOpen(false)} style={{ width: 32, height: 32 }}>
                  <IconClose />
                </button>
              </span>
            </span>
            <span className="t-lead" style={{ display: 'block', marginTop: 'var(--space-1)', color: 'var(--color-text)' }}>
              {t.plain}
            </span>
            <span className="t-overline" style={{ display: 'block', marginTop: 'var(--space-2)' }}>
              Also called
            </span>
            <span className="chips" style={{ marginTop: 'var(--space-1)' }}>
              {t.also.map((a) => (
                <span key={a} className="chip chip--white" style={{ pointerEvents: 'none' }}>
                  {a}
                </span>
              ))}
            </span>
            <span className="t-overline" style={{ display: 'block', marginTop: 'var(--space-2)' }}>
              In other municipalities
            </span>
            <span className="t-meta" style={{ display: 'block', color: 'var(--color-text)' }}>
              {t.others.join(' · ')}
            </span>
            <span className="row" style={{ marginTop: 'var(--space-2)', gap: 'var(--space-1)' }}>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={() => {
                  setOpen(false);
                  showToast({ text: 'Thanks. We keep explanations that help.' });
                }}
              >
                This helped
              </button>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => {
                  setOpen(false);
                  openReport({ title: `Better wording for “${t.word}”` });
                }}
              >
                Suggest a better wording
              </button>
            </span>
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

