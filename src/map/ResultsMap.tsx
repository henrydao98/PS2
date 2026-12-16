import maplibregl, { type GeoJSONSource, type Map as MLMap, type MapMouseEvent } from 'maplibre-gl';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { IconChevron, IconClose, IconExternal, IconPin } from '../components/Icons';
import { EASE } from '../components/Motion';
import type { Doc } from '../data/content';
import { pick, useLang } from '../lib/i18n';
import { addIcons, addMask, createMap, featureRows, featureTitle, firstSymbol, hitIds, HOME, layerData, set3D, setSelection, showLayer, toGeo } from './engine';
import { bbox, contains, distToPolygon, featureCenter, fmtDist, meters, type Feature, type LngLat } from './geo';
import { layerById, type LayerDef } from './layers';
import type { Place } from './resultLayers';
import { TOPIC_LAYERS } from './resultLayers';
import { Swatch } from './Swatch';
import './map.css';

interface Row {
  key: string;
  def: LayerDef;
  idx: number;
  f: Feature;
  title: string;
  sub: string;
  at: LngLat;
  dist?: number;
}

interface Props {
  layers: string[];
  place: Place | null;
  onClearPlace: () => void;
  /** The caller's address: pinned, nearest first, and the area it lies in opens by itself. */
  point?: { at: LngLat; label: string } | null;
  docs?: Doc[];
  topics?: string[];
  topic?: string;
  onTopic?: (t: string) => void;
  height?: number;
}

const PER_LAYER = 5;
/** A long layer (thousands of permits) lists this many; the rest is in the WebGIS. */
const MAX_ROWS = 60;

/* The WebGIS next to the search results: the map is the main view, the data on it is listed below,
   and it follows the topic filter on the left (and can set it). */
export default function ResultsMap({ layers, place, onClearPlace, point = null, docs = [], topics = [], topic = 'All', onTopic = () => {}, height }: Props) {
  const { t, lang } = useLang();
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const [ready, setReady] = useState(false);
  const [off, setOff] = useState<string[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [sel, setSel] = useState<Row | null>(null);
  const [open, setOpen] = useState<string[]>([]);
  const [three, setThree] = useState(false);
  const rowsRef = useRef<Row[]>([]);
  rowsRef.current = rows;

  const defs = useMemo(() => layers.map((id) => layerById(id)).filter((d): d is LayerDef => !!d), [layers]);
  const visible = useMemo(() => defs.filter((d) => !off.includes(d.id)), [defs, off]);
  const visibleRef = useRef(visible);
  visibleRef.current = visible;

  /* ---- the map -------------------------------------------------------------- */
  useEffect(() => {
    if (!el.current) return;
    const map = createMap(el.current, { center: HOME.center, zoom: HOME.zoom });
    map.scrollZoom.disable();
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
    map.on('load', async () => {
      addIcons(map);
      await addMask(map);
      map.addSource('focus', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'focus-line', type: 'line', source: 'focus', paint: { 'line-color': '#1f4527', 'line-width': 3, 'line-opacity': 0.9 } }, firstSymbol(map));
      setReady(true);
    });
    const hits = () => visibleRef.current.flatMap((d) => hitIds(d)).filter((id) => map.getLayer(id));
    const onMove = (e: MapMouseEvent) => {
      const ids = hits();
      map.getCanvas().style.cursor = ids.length && map.queryRenderedFeatures(e.point, { layers: ids }).length ? 'pointer' : '';
    };
    const onClick = (e: MapMouseEvent) => {
      const ids = hits();
      if (!ids.length) return;
      const f = map.queryRenderedFeatures(e.point, { layers: ids })[0];
      if (!f) return setSel(null);
      if (f.layer.id.endsWith('-cluster')) {
        map.easeTo({ center: e.lngLat, zoom: map.getZoom() + 2, duration: 500 });
        return;
      }
      const def = layerById(f.layer.id.replace(/-(fill|sym|pt)$/, ''));
      if (!def) return;
      const idx = Number(f.id);
      const known = rowsRef.current.find((r) => r.def.id === def.id && r.idx === idx);
      const geo = toGeo(f) as unknown as Feature;
      setSel(known ?? makeRow(def, idx, geo, null));
    };
    map.on('mousemove', onMove);
    map.on('click', onClick);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // layers follow the topic filter
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const all = Object.values(TOPIC_LAYERS).flat();
    [...new Set([...all, ...layers])].forEach((id) => {
      const on = layers.includes(id) && !off.includes(id);
      if (on || map.getSource(`d-${id}`)) showLayer(map, id, on);
    });
  }, [layers, off, ready]);

  // the data on the map, listed (inside the named place when there is one)
  useEffect(() => {
    let live = true;
    Promise.all(
      visible.map(async (def) => {
        const c = await layerData(def);
        return c.features.map((f, idx) => makeRow(def, idx, f, point ? null : place)).filter((r): r is Row => !!r);
      }),
    ).then((groups) => {
      if (!live) return;
      const ref = point?.at ?? place?.center ?? HOME.center;
      const dist = (r: Row) => (r.def.kind === 'fill' ? (point ? distToPolygon(r.f, point.at) : undefined) : meters(ref, r.at));
      const all = groups.flatMap((g) => g.map((r) => ({ ...r, dist: dist(r) })).sort((a, b) => (a.dist ?? 0) - (b.dist ?? 0)));
      setRows(all);
    });
    return () => {
      live = false;
    };
  }, [visible, place, point?.at[0], point?.at[1]]); // eslint-disable-line react-hooks/exhaustive-deps

  // the caller's address as a pin
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !point) return;
    const m = document.createElement('div');
    m.className = 'gis-pin';
    m.title = point.label;
    m.innerHTML = '<svg width="30" height="38" viewBox="0 0 36 46" aria-hidden="true"><path d="M18 45s15-14.2 15-27A15 15 0 0 0 3 18c0 12.8 15 27 15 27z" fill="#3b7d47" stroke="#fff" stroke-width="2.5"/><circle cx="18" cy="18" r="6" fill="#ffd500"/></svg>';
    const mk = new maplibregl.Marker({ element: m, anchor: 'bottom' }).setLngLat(point.at).addTo(map);
    return () => {
      mk.remove();
    };
  }, [point?.at[0], point?.at[1], point?.label, ready]); // eslint-disable-line react-hooks/exhaustive-deps

  // the view: the named place, or what the main layer shows
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const wide = (el.current?.clientWidth ?? 0) > 720;
    const pad = wide ? { top: 56, bottom: 56, left: 330, right: 56 } : 40;
    (map.getSource('focus') as GeoJSONSource).setData({ type: 'FeatureCollection', features: place && !point ? [place.feature as unknown as GeoJSON.Feature] : [] });
    if (point) {
      const near = rows.find((r) => r.def.kind !== 'fill');
      const inArea = rows.some((r) => r.def.kind === 'fill' && r.dist === 0);
      if (near && !inArea) {
        const b = new maplibregl.LngLatBounds(point.at, point.at).extend(near.at);
        map.fitBounds(b, { padding: pad, duration: 900, maxZoom: 15.5 });
      } else map.flyTo({ center: point.at, zoom: 14.2, duration: 900 });
      return;
    }
    if (place) {
      map.fitBounds(bbox(place.feature), { padding: pad, duration: 900, maxZoom: 15 });
      return;
    }
    const pts = rows.filter((r) => r.def.kind !== 'fill');
    if (pts.length && pts.length <= 40) {
      const b = new maplibregl.LngLatBounds(pts[0].at, pts[0].at);
      pts.forEach((r) => b.extend(r.at));
      map.fitBounds(b, { padding: 72, duration: 900, maxZoom: 13.5 });
    } else map.easeTo({ center: HOME.center, zoom: HOME.zoom, duration: 900 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place, ready, rows.length > 0 && rows[0].key, point?.at[0], point?.at[1]]);

  // at the caller's address or in a named place: open the rule that applies there
  // (e.g. the pickup day in Scheveningen), or the nearest place
  useEffect(() => {
    if (point) {
      const area = rows.find((r) => r.def.kind === 'fill' && r.dist === 0);
      return setSel(area ?? rows.find((r) => r.def.kind !== 'fill') ?? null);
    }
    if (!place) return setSel(null);
    const area = rows.find((r) => r.def.kind === 'fill' && contains(r.f, place.center));
    setSel(area ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place, rows.length > 0 && rows[0].key, point?.at[0], point?.at[1]]);

  // drop the selection when its layer goes away
  useEffect(() => {
    if (sel && !visible.some((d) => d.id === sel.def.id)) setSel(null);
  }, [visible, sel]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    setSelection(map, sel ? (sel.f as unknown as GeoJSON.Feature) : null);
  }, [sel, ready]);

  const firstView = useRef(true);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    if (firstView.current) {
      firstView.current = false; // 2D at the start: no camera move, or it would cancel the first fit
      return;
    }
    set3D(map, three, false);
  }, [three, ready]);

  const focusRow = (r: Row) => {
    setSel(r);
    const map = mapRef.current;
    if (!map) return;
    if (r.def.kind === 'fill') map.fitBounds(bbox(r.f), { padding: 64, duration: 800, maxZoom: 15.5 });
    else map.flyTo({ center: r.at, zoom: Math.max(map.getZoom(), 14.8), duration: 800 });
    el.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const related = sel ? docs.filter((d) => d.map?.layers.includes(sel.def.id) || TOPIC_LAYERS[d.topic]?.includes(sel.def.id)).slice(0, 1) : [];
  // the most specific topic for the clicked layer, e.g. a drop-off point → "Drop-off points"
  const cands = sel ? topics.filter((tp) => TOPIC_LAYERS[tp]?.includes(sel.def.id)).sort((a, b) => TOPIC_LAYERS[a].length - TOPIC_LAYERS[b].length) : [];
  const selTopic = topics.length > 1 && cands.length && !cands.includes(topic) ? cands[0] : undefined;
  const ctr = point?.at ?? place?.center ?? mapRef.current?.getCenter().toArray();
  const zoom = point ? 16 : place ? 13.5 : Number((mapRef.current?.getZoom() ?? HOME.zoom).toFixed(1));
  const href = `/map?layers=${visible.map((d) => d.id).join(',')}${ctr ? `&at=${ctr[0].toFixed(5)},${ctr[1].toFixed(5)}&z=${zoom}` : ''}${point ? `&pin=1&label=${encodeURIComponent(point.label)}` : ''}${three ? '&mode=3d' : ''}`;
  const groups = defs.map((d) => ({ def: d, rows: rows.filter((r) => r.def.id === d.id) })).filter((g) => !off.includes(g.def.id));
  const label = (d: LayerDef) => pick(lang, d.label, d.nl);

  return (
    <section className="rmap" aria-label={t('Map')}>
      <div className="rmap__frame" style={height ? { height } : undefined}>
        <div ref={el} className="rmap__map" />
        <div className="rmap__top">
          {place && !point && (
            <span className="rmap__place">
              <IconPin size={14} /> {place.name}
              <button type="button" aria-label={t('Show all of Den Haag')} onClick={onClearPlace}>
                <IconClose size={14} />
              </button>
            </span>
          )}
          {defs.map((d) => {
            const on = !off.includes(d.id);
            return (
              <button key={d.id} type="button" className={`rmap__chip${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => setOff((o) => (on ? [...o, d.id] : o.filter((x) => x !== d.id)))}>
                <Swatch def={d} small />
                {label(d)}
                {d.demo && <span className="gis__demo">{t('demo')}</span>}
              </button>
            );
          })}
        </div>
        <div className="rmap__tools">
          <div className="rmap__seg" role="group" aria-label="2D / 3D">
            <button type="button" aria-pressed={!three} onClick={() => setThree(false)}>
              2D
            </button>
            <button type="button" aria-pressed={three} onClick={() => setThree(true)}>
              3D
            </button>
          </div>
          <Link to={href} className="minimap__open">
            {t('Open in WebGIS')} <IconExternal size={14} />
          </Link>
        </div>
      </div>
      <AnimatePresence>
        {sel && (
          <motion.div key={sel.key} className="rmap__card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.24, ease: EASE }}>
            <div className="rmap__card-head">
              <Swatch def={sel.def} small />
              <span className="t-overline">{label(sel.def)}</span>
              <button type="button" className="icon-btn" aria-label={t('Close')} onClick={() => setSel(null)}>
                <IconClose size={16} />
              </button>
            </div>
            <p className="rmap__card-title">{sel.title}</p>
            <dl className="rmap__rows">
              {featureRows(sel.def, sel.f.properties as Record<string, unknown>)
                .slice(0, 4)
                .map(([k, v]) => (
                  <div key={k}>
                    <dt>{t(k)}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
            </dl>
            {sel.def.demo && <p className="t-meta">{t('Demo data: real areas, example rule.')}</p>}
            {(related.length > 0 || selTopic) && (
              <div className="rmap__card-links">
                {related.map((d) => (
                  <Link key={d.id} to={`/result/${d.id}`} className="link-arrow">
                    {d.title} <IconChevron />
                  </Link>
                ))}
                {selTopic && (
                  <button type="button" className="btn btn--secondary btn--sm" onClick={() => onTopic(selTopic)}>
                    {t('Show only')} {t(selTopic)}
                  </button>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="rdata">
        {groups.map(({ def, rows: rs }) => {
          if (!rs.length) return null;
          const all = open.includes(def.id);
          const shown = all ? rs.slice(0, MAX_ROWS) : rs.slice(0, PER_LAYER);
          return (
            <div key={def.id} className="rdata__group">
              <p className="rdata__head">
                <Swatch def={def} small />
                <strong>{label(def)}</strong>
                <span className="t-meta">
                  {rs.length}
                  {place && !point ? ` ${t('in')} ${place.name}` : ''}
                </span>
                <span className="t-meta rdata__src">{def.source}</span>
              </p>
              <ul>
                {shown.map((r) => (
                  <li key={r.key}>
                    <button type="button" className={`rdata__row${sel?.key === r.key ? ' is-sel' : ''}`} onClick={() => focusRow(r)}>
                      <span className="rdata__txt">
                        <strong>{r.title}</strong>
                        {r.sub && <small>{r.sub}</small>}
                      </span>
                      {r.dist !== undefined && (place || point) && <span className="rdata__d">{r.dist === 0 && r.def.kind === 'fill' ? t('here') : fmtDist(r.dist)}</span>}
                      <IconChevron className="chev" />
                    </button>
                  </li>
                ))}
              </ul>
              {rs.length > PER_LAYER && (
                <button type="button" className="link rdata__more" onClick={() => setOpen((o) => (all ? o.filter((x) => x !== def.id) : [...o, def.id]))}>
                  {all ? t('Show fewer') : rs.length > MAX_ROWS ? `${t('Show')} ${MAX_ROWS} ${t('of')} ${rs.length}` : `${t('Show all')} ${rs.length}`}
                </button>
              )}
              {all && rs.length > MAX_ROWS && (
                <Link to={href} className="link rdata__more">
                  {t('All')} {rs.length} {t('in the WebGIS')}
                </Link>
              )}
            </div>
          );
        })}
        {place && !point && groups.every((g) => !g.rows.length) && <p className="t-meta">{t('Nothing on these layers in')} {place.name}.</p>}
      </div>
    </section>
  );
}

function makeRow(def: LayerDef, idx: number, f: Feature, place: Place | null): Row | null {
  const at = featureCenter(f);
  if (place) {
    const inside = def.kind === 'fill' ? contains(f, place.center) || contains(place.feature, at) : contains(place.feature, at);
    if (!inside) return null;
  }
  const p = f.properties as Record<string, unknown>;
  const rows = featureRows(def, p);
  const sub =
    def.kind === 'place'
      ? [p.address, p.hours, p.district].filter(Boolean).join(' · ')
      : rows
          .slice(0, 2)
          .map(([, v]) => v)
          .join(' · ');
  return { key: `${def.id}:${idx}`, def, idx, f, title: featureTitle(def, p), sub: String(sub), at };
}
