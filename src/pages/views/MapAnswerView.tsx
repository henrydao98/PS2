import { motion } from 'motion/react';
import { lazy, Suspense, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { IconChevron, IconPin } from '../../components/Icons';
import { EASE, Reveal } from '../../components/Motion';
import { RelatedPanel, SourceBadge } from '../../components/ui';
import { EXAMPLE_ADDRESS } from '../../data/content';
import type { MapAnswer } from '../../data/mapAnswers';
import { pick, useLang } from '../../lib/i18n';
import { contains, featureCenter, fmtDist, geocode, loadLayer, lookupAddress, meters, suggestAddress, type AddressHit, type Feature, type LngLat } from '../../map/geo';
import { layerById } from '../../map/layers';

const MiniMap = lazy(() => import('../../map/MiniMap'));

interface Row { id: string; name: string; sub?: string; at: LngLat; dist?: number; feature: Feature; extra?: string }

/* "A question about a place or an area is answered on a map." */
export default function MapAnswerView({ a, query }: { a: MapAnswer; query: string }) {
  const { lang, t } = useLang();
  const [rows, setRows] = useState<Row[]>([]);
  const [caller, setCaller] = useState<{ label: string; at: LngLat } | null>(null);
  const [focus, setFocus] = useState<Row | null>(null);
  const [inside, setInside] = useState<{ yes: boolean; name?: string } | null>(null);

  const main = layerById(a.layers[0])!;
  const listDefs = a.kind === 'places' ? a.layers.map((id) => layerById(id)!).filter((d) => d.kind === 'place') : [main];

  useEffect(() => {
    let live = true;
    Promise.all(listDefs.map((d) => loadLayer(d.file).then((c) => ({ d, c })))).then((all) => {
      if (!live) return;
      const out: Row[] = [];
      all.forEach(({ d, c }) =>
        c.features
          .filter((f) => !d.filter || (f.properties as Record<string, unknown>)[d.filter[0]] === d.filter[1])
          .forEach((f, i) => {
            const p = f.properties as Record<string, string>;
            const name = (p.name ?? d.label).replace('Protected cityscape ', '').replace('Fireworks-free zone ', '').replace('Camera surveillance ', '');
            const sub = a.kind === 'places' ? [p.address, p.hours, p.wheelchair === 'ja' ? t('wheelchair accessible') : undefined].filter(Boolean).join(' · ') : p.kind ?? p.buurt;
            out.push({ id: `${d.id}-${i}`, name, sub, at: featureCenter(f), feature: f });
          }),
      );
      setRows(out);
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a.id]);

  const sorted = useMemo(() => {
    if (!caller) return rows;
    return rows.map((r) => ({ ...r, dist: meters(caller.at, r.at) })).sort((x, y) => x.dist! - y.dist!);
  }, [rows, caller]);

  useEffect(() => {
    if (!caller || a.kind !== 'areas') return setInside(null);
    const hit = rows.find((r) => contains(r.feature, caller.at));
    setInside(hit ? { yes: true, name: hit.name } : { yes: false });
  }, [caller, rows, a.kind]);

  const headline = pick(lang, a.headline, a.nl?.headline);
  const body = pick(lang, a.body, a.nl?.body);
  const shown = a.kind === 'places' ? sorted.slice(0, caller ? 6 : 8) : sorted;
  const nearest = caller && a.kind === 'places' ? sorted[0] : null;
  const center: LngLat = focus?.at ?? (nearest ? [(nearest.at[0] + caller!.at[0]) / 2, (nearest.at[1] + caller!.at[1]) / 2] : caller?.at ?? a.center);
  const zoom = focus ? 15.5 : nearest ? Math.max(11.4, 15.3 - Math.log2(Math.max(200, nearest.dist!) / 200)) : caller ? 14.5 : a.zoom;
  const hl = focus ? ({ type: 'Feature', properties: {}, geometry: focus.feature.geometry } as GeoJSON.Feature) : null;

  return (
    <div className="grid-answer" style={{ marginTop: 'var(--space-3)' }}>
      <div className="stack-3">
        <Reveal delay={0.04} className="stack-2">
          <span className="t-overline t-overline--green row">
            <IconPin size={16} /> {t('Answer on the map')}
          </span>
          <motion.h1 className="t-headline" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE, delay: 0.08 }}>
            {headline}
          </motion.h1>
          <p className="t-lead">{body}</p>
        </Reveal>

        <Reveal delay={0.1}>
          <CallerAddress value={caller} onChange={(c) => (setCaller(c), setFocus(null))} />
        </Reveal>

        {a.kind === 'areas' && inside && caller && (
          <motion.div className={`callout ${inside.yes ? 'callout--warning' : 'callout--ok'}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: EASE }}>
            <p className="callout__title">
              {caller.label} {t(inside.yes ? a.inside! : a.outside!)}
              {inside.yes && inside.name ? ` ${inside.name}` : ''}.
            </p>
            {a.demo && <p className="t-meta">{t('Demo data: real areas, example rule.')}</p>}
          </motion.div>
        )}

        {a.kind === 'soil' && (
          <div className="card card--quiet stack-1">
            <p className="t-strong">{t('Look underground in 3D')}</p>
            <p className="t-meta">{t('Opens the WebGIS in 3D with a cut-away of the soil at the address: layers, groundwater level and the nearest well.')}</p>
            <div className="row" style={{ gap: 'var(--space-2)' }}>
              <Link className="btn btn--primary btn--sm" to={`/map?soil=1&at=${(caller?.at ?? EXAMPLE_ADDRESS.lngLat).join(',')}&z=17.5&mode=3d`}>
                {caller ? `${t('Look underground at')} ${caller.label}` : t('Look underground at the example address')}
              </Link>
            </div>
          </div>
        )}

        <Reveal delay={0.14}>
          <Suspense fallback={<div className="minimap" style={{ height: 400 }} />}>
            <MiniMap layers={a.layers} center={center} zoom={zoom} pin={caller ? { at: caller.at, label: caller.label } : undefined} highlight={hl} height={400} />
          </Suspense>
        </Reveal>

        {a.kind !== 'soil' && (
          <Reveal delay={0.18}>
            <div className="stack-1">
              <p className="t-overline">
                {a.kind === 'places' ? (caller ? t('Closest to the caller') : `${rows.length} ${t('places')}`) : `${rows.length} ${t('areas')}`}
              </p>
              <ul className="place-list">
                {shown.map((r, i) => (
                  <li key={r.id}>
                    <button type="button" className={`place-row${focus?.id === r.id ? ' is-focus' : ''}`} onClick={() => setFocus(focus?.id === r.id ? null : r)}>
                      <span className="place-row__n" style={{ background: main.color }}>
                        {i + 1}
                      </span>
                      <span className="place-row__txt">
                        <strong>{r.name}</strong>
                        {r.sub && <small>{r.sub}</small>}
                      </span>
                      {r.dist !== undefined && <span className="place-row__d">{fmtDist(r.dist)}</span>}
                    </button>
                  </li>
                ))}
              </ul>
              {a.kind === 'places' && rows.length > shown.length && (
                <Link className="link-arrow" to={`/map?layers=${a.layers.join(',')}`}>
                  {t('See all')} {rows.length} {t('in the WebGIS')} <IconChevron />
                </Link>
              )}
            </div>
          </Reveal>
        )}

        <Reveal delay={0.2}>
          <div className="card source-box">
            <div className="source-box__top">
              <SourceBadge source={{ kind: 'gis', label: 'WebGIS' }} />
              <span className="t-meta" style={{ color: 'var(--ink-600)' }}>
                {a.layers.map((id) => pick(lang, layerById(id)!.label, layerById(id)!.nl)).join(' · ')} · {main.source}
                {a.demo ? ` · ${t('demo data')}` : ''}
              </span>
            </div>
          </div>
        </Reveal>
      </div>
      <div>
        <RelatedPanel title={t('People usually ask this next')} items={a.related} footerQuery={query} />
      </div>
    </div>
  );
}

/** The caller's address: PDOK suggestions, or the demo example. */
export function CallerAddress({ value, onChange }: { value: { label: string; at: LngLat } | null; onChange: (v: { label: string; at: LngLat } | null) => void }) {
  const { t } = useLang();
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<AddressHit[]>([]);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (q.trim().length < 3 || q === value?.label) return setHits([]);
    const ac = new AbortController();
    const h = setTimeout(() => suggestAddress(q, ac.signal).then(setHits).catch(() => {}), 200);
    return () => {
      clearTimeout(h);
      ac.abort();
    };
  }, [q, value?.label]);
  const pickHit = async (h: AddressHit) => {
    setHits([]);
    setQ(h.label);
    const at = await lookupAddress(h.id).catch(() => null);
    if (at) onChange({ label: h.label, at });
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!q.trim()) return;
    const g = await geocode(q).catch(() => null);
    if (g) {
      setQ(g.label);
      setHits([]);
      onChange(g);
    } else setErr(t('Address not found in Den Haag.'));
  };
  return (
    <form className="caller-addr" onSubmit={submit}>
      <label htmlFor="caller-addr" className="t-strong">
        {t('Caller’s address')} <span className="t-meta">· {t('optional')}</span>
      </label>
      <div className="caller-addr__row">
        <div style={{ position: 'relative', flex: 1 }}>
          <input id="caller-addr" className="text-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Statenlaan 84" autoComplete="off" />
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
        <button type="submit" className="btn btn--primary btn--sm">
          {t('Check')}
        </button>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => (setQ(EXAMPLE_ADDRESS.label), onChange({ label: EXAMPLE_ADDRESS.label, at: EXAMPLE_ADDRESS.lngLat }))}>
          {t('Use example')}
        </button>
        {value && (
          <button type="button" className="link" style={{ fontSize: 'var(--text-sm)' }} onClick={() => (setQ(''), onChange(null))}>
            {t('Clear')}
          </button>
        )}
      </div>
      {err && <p className="t-meta" style={{ color: 'var(--red-700)' }}>{err}</p>}
    </form>
  );
}
