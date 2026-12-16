import { motion } from 'motion/react';
import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { IconPin } from '../../components/Icons';
import { EASE, Reveal, Stagger } from '../../components/Motion';
import { RelatedPanel, ResultCard, SourceBadge } from '../../components/ui';
import { DOCS, EXAMPLE_ADDRESS, type Doc } from '../../data/content';
import type { MapAnswer } from '../../data/mapAnswers';
import { pick, useLang } from '../../lib/i18n';
import { contains, geocode, loadLayer, lookupAddress, readCaller, suggestAddress, writeCaller, type AddressHit, type Feature, type LngLat } from '../../map/geo';
import { placeIn, type Place } from '../../map/resultLayers';
import { areaNameIn, checkProtectedTrees } from '../../map/checks';
import { layerById } from '../../map/layers';

const MiniMap = lazy(() => import('../../map/MiniMap'));
const ResultsMap = lazy(() => import('../../map/ResultsMap'));

/** How an area is named in "Statenlaan 84 is inside …". */
function areaName(p: Record<string, string>, fallback: string) {
  const name = (p.name ?? fallback).replace('Protected cityscape ', '').replace('Fireworks-free zone ', '').replace('Camera surveillance ', '');
  if (p.bulky) return `${name} · bulky waste on ${p.bulky}`;
  if (p.norm) return `${name}`;
  if (p.wijk) return `${name} (${p.wijk}${p.district ? `, ${p.district}` : ''})`;
  if (p.code && p.hours) return `${p.code} · ${p.hours}`;
  return name;
}

/* "A question about a place or an area is answered on a map": the map is the main view, the data
   on it is listed below, and the caller's address is checked against it. */
export default function MapAnswerView({ a, query }: { a: MapAnswer; query: string }) {
  const { lang, t } = useLang();
  // The address the caller gave earlier in this call, if any.
  const [caller, setCallerState] = useState<{ label: string; at: LngLat } | null>(() => readCaller());
  const setCaller = (c: { label: string; at: LngLat } | null) => {
    setCallerState(c);
    writeCaller(c);
  };
  const [inside, setInside] = useState<{ yes: boolean; name?: string; note?: string } | null>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const main = layerById(a.layers[0])!;

  useEffect(() => {
    let live = true;
    setPlace(null);
    placeIn(query).then((p) => live && setPlace(p));
    return () => {
      live = false;
    };
  }, [query]);

  useEffect(() => {
    if (!caller || a.kind !== 'areas') return setInside(null);
    let live = true;
    if (a.check === 'trees') {
      setInside(null);
      checkProtectedTrees(caller.at)
        .then((c) => live && setInside({ yes: c.protected, name: c.name ? areaNameIn(c.name, lang) : undefined, note: c.rows ? `${c.rows} ${t(c.rows > 1 ? 'protected tree rows within 80 m' : 'protected tree row within 80 m')}${c.closest ? ` · ${t('closest')}: ${c.closest}` : ''}` : undefined }))
        .catch(() => live && setInside(null));
      return () => {
        live = false;
      };
    }
    loadLayer(main.file)
      .then((c) => {
        if (!live) return;
        const hit = c.features.filter((f) => !main.filter || (f.properties as Record<string, unknown>)[main.filter[0]] === main.filter[1]).find((f) => contains(f as Feature, caller.at));
        setInside(hit ? { yes: true, name: areaName(hit.properties as Record<string, string>, main.label) } : { yes: false });
      })
      .catch(() => live && setInside(null));
    return () => {
      live = false;
    };
  }, [caller, a.id, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  const headline = pick(lang, a.headline, a.nl?.headline);
  const body = pick(lang, a.body, a.nl?.body);

  return (
    <div className={`grid-answer${a.kind !== 'soil' ? ' grid-answer--map' : ''}`} style={{ marginTop: 'var(--space-3)' }}>
      <div className="stack-3" style={{ minWidth: 0 }}>
        <Reveal delay={0.04} className="stack-2" tour="map-head">
          <span className="t-overline t-overline--green row">
            <IconPin size={16} /> {t('Answer on the map')}
          </span>
          <motion.h1 className="t-headline" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE, delay: 0.08 }}>
            {headline}
          </motion.h1>
          <p className="t-lead">{body}</p>
        </Reveal>

        <Reveal delay={0.1}>
          <CallerAddress value={caller} onChange={setCaller} />
        </Reveal>

        {a.kind === 'areas' && inside && caller && (
          <motion.div className={`callout ${inside.yes ? 'callout--warning' : 'callout--ok'}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: EASE }}>
            <p className="callout__title">
              {caller.label} {t(inside.yes ? a.inside! : a.outside!)}
              {inside.yes && inside.name ? `${a.check ? ':' : ''} ${inside.name}` : ''}.
            </p>
            {inside.note && <p className="t-meta">{inside.note}</p>}
            {a.demo && <p className="t-meta">{t('Demo data: real areas, example rule.')}</p>}
          </motion.div>
        )}

        {a.kind === 'soil' ? (
          <>
            <div className="card card--quiet stack-1">
              <p className="t-strong">{t('Look underground in 3D')}</p>
              <p className="t-meta">{t('Opens the WebGIS in 3D with a cut-away of the soil at the address: layers, groundwater level and the nearest well.')}</p>
              <div className="row" style={{ gap: 'var(--space-2)' }}>
                <Link className="btn btn--primary btn--sm" to={`/map?soil=1&at=${(caller?.at ?? EXAMPLE_ADDRESS.lngLat).join(',')}&z=17.5&mode=3d`}>
                  {caller ? `${t('Look underground at')} ${caller.label}` : t('Look underground at the example address')}
                </Link>
              </div>
            </div>
            <Reveal delay={0.14}>
              <Suspense fallback={<div className="minimap" style={{ height: 400 }} />}>
                <MiniMap layers={a.layers} center={caller?.at ?? a.center} zoom={caller ? 14.5 : a.zoom} pin={caller ? { at: caller.at, label: caller.label } : undefined} height={400} />
              </Suspense>
            </Reveal>
          </>
        ) : (
          <Reveal delay={0.14} tour="map">
            <Suspense fallback={<div className="rmap__frame" />}>
              <ResultsMap layers={a.layers} place={place} onClearPlace={() => setPlace(null)} point={caller} />
            </Suspense>
          </Reveal>
        )}

        {a.docs && a.docs.length > 0 && (
          <div className="stack-2">
            <p className="t-overline">
              {a.docs.length} {a.docs.length === 1 ? t('result') : t('results')}
            </p>
            <Stagger className="stack-2" delay={0.18}>
              {a.docs
                .map((id) => DOCS.find((d) => d.id === id))
                .filter((d): d is Doc => !!d)
                .map((d) => (
                  <ResultCard key={d.id} doc={d} />
                ))}
            </Stagger>
          </div>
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
        <RelatedPanel compact={a.kind !== 'soil'} title={t('People usually ask this next')} items={a.related} footerQuery={query} />
      </div>
    </div>
  );
}

/** The caller's address: PDOK suggestions, or the demo example. */
export function CallerAddress({ value, onChange }: { value: { label: string; at: LngLat } | null; onChange: (v: { label: string; at: LngLat } | null) => void }) {
  const { t } = useLang();
  const [q, setQ] = useState(value?.label ?? '');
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
    <form className="caller-addr" onSubmit={submit} data-tour="caller-address">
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
