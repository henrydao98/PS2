import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { lazy, Suspense, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { IconArrowRight, IconCheck, IconCheckCircle, IconChevron, IconClock, IconPin } from '../../components/Icons';
import { EASE, Reveal } from '../../components/Motion';
import RichText from '../../components/RichText';
import { RelatedPanel, Segmented, SourceBadge } from '../../components/ui';
import { docById, EXAMPLE_ADDRESS } from '../../data/content';
import type { Factor, Flow } from '../../data/flows';
import { useLang } from '../../lib/i18n';
import { useStore } from '../../lib/store';
import { checkProtectedTrees, type TreeCheck } from '../../map/checks';
import { geocode, knownAddress, lookupAddress, readCaller, suggestAddress, writeCaller, type AddressHit, type LngLat } from '../../map/geo';

const MiniMap = lazy(() => import('../../map/MiniMap'));

interface AddrState {
  label: string;
  at?: LngLat;
  checking?: boolean;
  check?: TreeCheck;
  error?: string;
}

/* Guided narrowing (frames 1.01 → 3.12): tick a factor, answer it, the row
   collapses into a chip and the results on the right re-rank.
   An address can be checked in the WebGIS (scenario 1: is the tree in a protected area?). */
export default function NarrowView({ flow, query, via, term }: { flow: Flow; query: string; via?: string; term?: string }) {
  const [sel, setSel] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<string | null>(null);
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const [mode, setMode] = useState<'simple' | 'official'>('official');
  const [addr, setAddr] = useState<AddrState | null>(null);
  const { openReport } = useStore();
  const { t } = useLang();

  const result = useMemo(() => flow.resolve(sel), [flow, sel]);
  const factorIds = flow.factors.map((f) => f.id);
  const filled = Object.keys(sel).filter((k) => factorIds.includes(k)).length;
  const total = flow.factors.length;

  const ordered = useMemo(() => {
    const fits = result.fits.filter((id, i, a) => a.indexOf(id) === i && flow.docs.includes(id));
    return { fits, rest: flow.docs.filter((d) => !fits.includes(d)) };
  }, [result, flow]);

  const choose = (f: Factor, v: string) => {
    setSel((s) => ({ ...s, [f.id]: v }));
    setTicked((x) => ({ ...x, [f.id]: true }));
    setOpen(null);
  };

  /* An address: find it (PDOK), then ask the WebGIS whether trees are protected there. */
  const chooseAddress = async (f: Factor, label: string, at?: LngLat | null) => {
    choose(f, label);
    setAddr({ label, at: at ?? undefined, checking: true });
    let pt = at ?? null;
    if (!pt) {
      const g = await geocode(label).catch(() => null);
      pt = g?.at ?? null;
    }
    if (!pt) {
      setAddr({ label, error: t('Address not found in Den Haag. Check the spelling, or use the example.') });
      setSel((s) => omit(omit(s, 'protected'), 'protectedName'));
      return;
    }
    writeCaller({ label, at: pt });
    if (f.check === 'trees') {
      const check = await checkProtectedTrees(pt).catch(() => null);
      if (!check) {
        setAddr({ label, error: t('The WebGIS could not be reached. Check the map later, or ask if the house is in a protected area.') });
        setSel((s) => omit(omit(s, 'protected'), 'protectedName'));
        return;
      }
      setAddr({ label, at: pt, check });
      setSel((s) => ({ ...s, protected: check.protected ? 'yes' : 'no', ...(check.name ? { protectedName: check.name } : {}) }));
    } else setAddr({ label, at: pt });
  };

  const toggle = (f: Factor) => {
    if (ticked[f.id]) {
      setTicked((x) => ({ ...x, [f.id]: false }));
      setSel((s) => {
        let n = omit(s, f.id);
        if (f.kind === 'address') n = omit(omit(n, 'protected'), 'protectedName');
        return n;
      });
      if (f.kind === 'address') setAddr(null);
      setOpen(null);
    } else {
      setTicked((x) => ({ ...x, [f.id]: true }));
      setOpen(f.id);
    }
  };
  const clear = () => {
    setSel({});
    setTicked({});
    setOpen(null);
    setAddr(null);
  };

  const basedOn = flow.factors.filter((f) => sel[f.id]).map((f) => (f.short ? f.short(sel[f.id]) : sel[f.id]));
  if (addr?.check) basedOn.splice(1, 0, addr.check.protected ? t('Protected area') : t('Not protected'));
  const count = ordered.fits.length + ordered.rest.length;
  const src = result.answer?.sourceId ? docById(result.answer.sourceId) : undefined;

  return (
    <>
      <Reveal delay={0.04}>
        <p className="row t-meta" style={{ marginTop: 'var(--space-2)', color: 'var(--ink-600)' }}>
          {count} {t('results for')} “{query}” <span aria-hidden>·</span> <span style={{ color: 'var(--color-primary)', fontWeight: 600 }}>{t('searched')} {flow.sources} {t('sources')}</span>
        </p>
      </Reveal>

      {via && term && (
        <Reveal delay={0.06}>
          <div className="matched" role="note" data-tour="matched">
            <span className="matched__their">“{via}”</span>
            <IconArrowRight size={16} />
            <span>
              {t('Matched to the official word')} <strong>{term}</strong>
            </span>
          </div>
        </Reveal>
      )}

      <div className="grid-narrow">
        {/* ---- Left: narrow panel ---- */}
        <Reveal delay={0.08} as="aside">
          <div className="narrow" aria-label={t('Narrow this answer')} data-tour="factors">
            <div className="narrow__head">
              <div className="row row--between">
                <span className="t-strong">{t('Narrow this answer')}</span>
                <span className="t-meta">
                  {filled} {t('of')} {total} {t('filled')}
                </span>
              </div>
              <p className="t-meta">{t('Fill in what you know. You can skip the rest.')}</p>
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
                note={f.kind === 'address' && sel[f.id] ? (addr?.checking ? t('Checking in the WebGIS…') : addr?.error ?? addr?.check?.note ?? flow.addressNote(sel[f.id])) : undefined}
                noteKind={addr?.error ? 'warn' : addr?.check?.protected ? 'prot' : 'ok'}
                onToggle={() => toggle(f)}
                onOpen={() => setOpen(open === f.id ? null : f.id)}
                onChoose={(v) => choose(f, v)}
                onAddress={(label, at) => chooseAddress(f, label, at)}
              />
            ))}
            <div className="narrow__foot">
              <div className="row" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="link link--green" onClick={clear} disabled={!filled} style={{ fontSize: 'var(--text-sm)', opacity: filled ? 1 : 0.48 }}>
                  {t('Clear all')}
                </button>
              </div>
            </div>
          </div>
        </Reveal>

        {/* ---- Middle: answer + ranked results ---- */}
        <div data-tour="narrow-results">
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
                  <span className="t-overline t-overline--green">{t('Direct answer')}</span>
                  <Segmented label={`Wording-${flow.id}`} value={mode} onChange={setMode} options={[{ value: 'simple', label: t('Make it simpler') }, { value: 'official', label: t('Official wording') }]} />
                </div>
                <h1 className="t-headline">{mode === 'simple' ? result.answer.simpleHeadline : result.answer.headline}</h1>
                <p className="t-lead">
                  <RichText text={mode === 'simple' ? result.answer.simpleBody : result.answer.body} />
                </p>
                {result.answer.ruleChange && (
                  <div className="callout">
                    <p className="callout__title">
                      <IconClock /> {result.answer.ruleChange.title}
                    </p>
                    <p style={{ marginTop: 'var(--space-1)' }}>{result.answer.ruleChange.text}</p>
                    <div className="row" style={{ marginTop: 'var(--space-1)', gap: 'var(--space-2)' }}>
                      {result.answer.ruleChange.earlierId && (
                        <Link className="link" to={`/result/${result.answer.ruleChange.earlierId}`}>
                          {t('Open earlier version')}
                        </Link>
                      )}
                      <span className="t-meta">{result.answer.ruleChange.by}</span>
                    </div>
                  </div>
                )}
                <div className="based-on">
                  <span className="t-meta">{t('Based on')}</span>
                  {basedOn.map((b) => (
                    <span key={b} className="tag tag--muted" style={{ textTransform: 'none', letterSpacing: 0, fontWeight: 500, fontSize: 'var(--text-sm)' }}>
                      {b}
                    </span>
                  ))}
                </div>
                {src && (
                  <div className="card source-box">
                    <div className="source-box__top">
                      <SourceBadge source={src.source} />
                      <span className="t-meta" style={{ color: 'var(--ink-600)' }}>
                        {src.path}
                      </span>
                    </div>
                    <div className="source-box__bottom">
                      <span className="meta-item">
                        <IconClock /> {t('Last updated')} {src.updated}
                      </span>
                      <span className="meta-item meta-item--ok">
                        <IconCheckCircle /> {t('Checked against')} {flow.sources} {t('sources')}
                      </span>
                    </div>
                    <Link to={`/result/${src.id}`} className="link-arrow" style={{ marginTop: 'var(--space-1)' }}>
                      {t('Open the source')}: {src.title} <IconChevron />
                    </Link>
                  </div>
                )}
                <div className="row" style={{ gap: 'var(--space-3)' }}>
                  {!src && (
                    <span className="meta-item meta-item--ok">
                      <IconCheckCircle /> {t('Checked against')} {flow.sources} {t('sources')}
                    </span>
                  )}
                  <button type="button" className="link" style={{ fontSize: 'var(--text-sm)' }} onClick={() => openReport({ title: t('This answer does not fit the situation'), query })}>
                    {t('Something wrong? Report it')}
                  </button>
                </div>
              </motion.section>
            )}
          </AnimatePresence>

          {addr?.at && flow.factors.some((f) => f.check === 'trees') && (
            <Reveal delay={0.04}>
              <section className="stack-1" style={{ marginBottom: 'var(--space-4)' }} aria-label={t('WebGIS check')}>
                <div className="row row--between">
                  <span className="t-overline t-overline--green row">
                    <IconPin size={16} /> {t('WebGIS check')} · {addr.label}
                  </span>
                  {addr.check && <span className={`tag ${addr.check.protected ? 'tag--warn' : 'tag--ok'}`}>{addr.check.protected ? t('Protected area') : t('Not protected')}</span>}
                </div>
                <Suspense fallback={<div className="minimap" style={{ height: 280 }} />}>
                  <MiniMap
                    layers={['trees', 'green', 'cityscapes']}
                    center={addr.at}
                    zoom={15.6}
                    pin={{ at: addr.at, label: addr.label }}
                    height={280}
                    badge={addr.check ? (addr.check.protected ? `● ${addr.check.name}` : t('No protection here')) : t('Checking…')}
                    caption={addr.check?.closest ? `${t('Closest protected tree row')}: ${addr.check.closest}.` : undefined}
                  />
                </Suspense>
              </section>
            </Reveal>
          )}


          <LayoutGroup>
            <div className="stack-2">
              {ordered.fits.length > 0 && (
                <motion.p layout="position" className="t-overline t-overline--green">
                  {t('Fits this situation')}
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
                    {i === ordered.fits.length && ordered.fits.length > 0 && (
                      <p className="t-overline" style={{ margin: 'var(--space-2) 0' }}>
                        {t('Also related')}
                      </p>
                    )}
                    <Link to={`/result/${d.id}`} className="card card--interactive" style={fits ? { borderColor: 'var(--color-primary)', boxShadow: 'inset 4px 0 0 var(--color-primary)' } : undefined}>
                      {d.status === 'outdated' && (
                        <div className="row result__tag">
                          <span className="tag tag--warn">{t('Outdated')}</span>
                        </div>
                      )}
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
          <RelatedPanel title={t('Often needed with this')} items={flow.often} footer="Add what you were looking for." footerQuery={query} />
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
  noteKind,
  onToggle,
  onOpen,
  onChoose,
  onAddress,
}: {
  f: Factor;
  value?: string;
  ticked: boolean;
  open: boolean;
  note?: string;
  noteKind?: 'ok' | 'prot' | 'warn';
  onToggle: () => void;
  onOpen: () => void;
  onChoose: (v: string) => void;
  onAddress: (label: string, at?: LngLat | null) => void;
}) {
  const { t } = useLang();
  const [addr, setAddr] = useState(value || '');
  const [hits, setHits] = useState<AddressHit[]>([]);
  // An address the caller gave earlier in this call (e.g. on a map answer).
  const [earlier] = useState(() => (f.kind === 'address' ? readCaller() : null));
  useEffect(() => {
    if (f.kind !== 'address' || addr.trim().length < 3 || addr === value) {
      setHits([]);
      return;
    }
    const ac = new AbortController();
    const h = setTimeout(() => suggestAddress(addr, ac.signal).then(setHits).catch(() => {}), 200);
    return () => {
      clearTimeout(h);
      ac.abort();
    };
  }, [addr, f.kind, value]);

  const submitAddr = (e: FormEvent) => {
    e.preventDefault();
    if (!addr.trim()) return;
    const known = knownAddress(addr);
    if (known) {
      setAddr(known.label);
      onAddress(known.label, known.at);
    } else onAddress(addr.trim());
  };
  const pickHit = async (h: AddressHit) => {
    setAddr(h.label);
    setHits([]);
    const at = await lookupAddress(h.id).catch(() => null);
    onAddress(h.label, at);
  };

  return (
    <div className="factor">
      <div className="factor__head" style={{ cursor: 'default' }}>
        <button type="button" className={`checkbox${ticked ? ' is-on' : ''}`} role="checkbox" aria-checked={ticked} aria-label={f.label} onClick={onToggle}>
          <IconCheck size={16} />
        </button>
        <button type="button" onClick={ticked ? onOpen : onToggle} style={{ textAlign: 'left' }} aria-expanded={open}>
          <span className="factor__label" style={{ display: 'block' }}>
            {t(f.label)}
            {f.optional && <span className="t-meta"> · {t('optional')}</span>}
          </span>
          {!value && <span className="factor__hint">{t(f.hint)}</span>}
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
            title={`${value} — ${t('click to change')}`}
          >
            {f.short ? f.short(value) : value}
          </motion.button>
        ) : (
          <span />
        )}
        {note && !open && (
          <span className={`factor__value factor__note factor__note--${noteKind ?? 'ok'}`}>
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
                    {t('Street and number')}
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input id={`addr-${f.id}`} className="text-input" value={addr} onChange={(e) => setAddr(e.target.value)} placeholder="Statenlaan 84" autoFocus autoComplete="off" />
                    {hits.length > 0 && (
                      <ul className="addr-suggest" role="listbox">
                        {hits.map((h) => (
                          <li key={h.id}>
                            <button type="button" role="option" aria-selected={false} onClick={() => pickHit(h)}>
                              <IconPin size={16} /> {h.label}
                            </button>
                          </li>
                        ))}
                        <li className="addr-suggest__src">PDOK Locatieserver</li>
                      </ul>
                    )}
                  </div>
                  <div className="row">
                    <button type="submit" className="btn btn--primary btn--sm">
                      {t('Check address')}
                    </button>
                    {earlier && earlier.label !== value ? (
                      <button type="button" className="btn btn--ghost btn--sm" onClick={() => (setAddr(earlier.label), onAddress(earlier.label, earlier.at))}>
                        {t('Use')} {earlier.label}
                      </button>
                    ) : (
                      <button type="button" className="btn btn--ghost btn--sm" onClick={() => (setAddr(EXAMPLE_ADDRESS.label), onAddress(EXAMPLE_ADDRESS.label, EXAMPLE_ADDRESS.lngLat))}>
                        {t('Use example')}
                      </button>
                    )}
                  </div>
                  {earlier && earlier.label !== value && <p className="t-meta">{t('The caller gave this address earlier in the call.')}</p>}
                  {f.check === 'trees' && <p className="t-meta">{t('The WebGIS checks protected cityscapes, the urban green network and protected tree rows.')}</p>}
                </form>
              ) : (
                <div role="radiogroup" aria-label={f.label}>
                  {f.options!.map((o) => (
                    <button key={o} type="button" role="radio" aria-checked={value === o} className={`option${value === o ? ' is-selected' : ''}`} onClick={() => onChoose(o)}>
                      <span className="radio" aria-hidden />
                      {t(o)}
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

function omit(o: Record<string, string>, k: string) {
  const n = { ...o };
  delete n[k];
  return n;
}
