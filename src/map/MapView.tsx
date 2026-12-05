import maplibregl, { type Map as MLMap, type MapGeoJSONFeature, type MapMouseEvent } from 'maplibre-gl';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { IconArrowLeft, IconCheck, IconChevron, IconChevronDown, IconClose, IconCopy, IconPin, IconSearch } from '../components/Icons';
import { EXAMPLE_ADDRESS } from '../data/content';
import { useLang } from '../lib/i18n';
import { useStore } from '../lib/store';
import { addIcons, addMask, defOfMl, featureRows, featureTitle, hitIds, HOME, layerData, set3D, setBasemap, setSelection, showLayer, toGeo } from './engine';
import { bbox, fmtDist, loadLayer, lookupAddress, reportAt, reverseGeocode, suggestAddress, type AddressHit, type LngLat, type ReportRow } from './geo';
import { GROUPS, LAYERS, LITHO, layerById, type LayerDef } from './layers';
import { Swatch } from './Swatch';
import { soilColumnAt, type SoilColumn } from './soil';
import { SoilPit } from './SoilPit';
import { makeStyle, type Basemap } from './style';
import './map.css';

/* ==========================================================================
   WebGIS — "a question about a place or an area is answered on a map".
   2D for areas and places (flat data), 3D for what has depth: buildings and,
   when you look underground, soil layers and groundwater.
   ========================================================================== */

interface Hit { def: LayerDef; props: Record<string, unknown>; feature: MapGeoJSONFeature }
type Panel =
  | { kind: 'home' }
  | { kind: 'point'; at: LngLat; label?: string | null; rows?: ReportRow[]; hits: Hit[]; focus?: Hit }
  | { kind: 'soil'; at?: LngLat; column?: SoilColumn; loading?: boolean; label?: string | null };

const QUICK = ['dropoff', 'office', 'library', 'toilet', 'pool', 'garage', 'hospital'];
const KEYWORDS: [RegExp, string[]][] = [
  [/waste|afval|grofvuil|bulky|rubbish|vuil/i, ['waste-areas', 'dropoff']],
  [/park|auto|car/i, ['parking-permit', 'parking-paid', 'garage']],
  [/tree|boom|bomen|kap/i, ['trees', 'green', 'cityscapes']],
  [/soil|bodem|ground|grond|water|peat|veen|clay|klei/i, ['geology', 'wells']],
  [/heritage|monument|erfgoed|histor/i, ['monuments', 'cityscapes', 'archaeology']],
  [/dog|hond/i, ['dog-areas']],
  [/firework|vuurwerk/i, ['fireworks']],
  [/camera/i, ['camera']],
  [/cafe|café|horeca|bar|restaurant|night|nacht|alcohol/i, ['horeca', 'night', 'business']],
  [/neighbour|buurt|wijk|district|stadsdeel/i, ['neighbourhoods', 'districts']],
  [/diesel|milieu|environment/i, ['environmental-zone']],
];

function readParams() {
  const p = new URLSearchParams(window.location.search);
  const num = (k: string) => (p.get(k) !== null ? Number(p.get(k)) : undefined);
  const at = p.get('at')?.split(',').map(Number) as LngLat | undefined;
  return {
    layers: p.get('layers')?.split(',').filter((id) => layerById(id)) ?? ['districts'],
    at: at && at.length === 2 && at.every(Number.isFinite) ? at : undefined,
    z: num('z'),
    mode: p.get('mode') === '3d' ? '3d' : '2d',
    soil: p.get('soil') === '1',
    base: (p.get('base') === 'aerial' ? 'aerial' : 'map') as Basemap,
    q: p.get('q') ?? '',
    label: p.get('label') ?? undefined,
  };
}

export default function MapView() {
  const { lang, t } = useLang();
  const { showToast } = useStore();
  const init = useMemo(readParams, []);
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState<string[]>(init.layers);
  const [basemap, setBase] = useState<Basemap>(init.base);
  const [is3d, setIs3d] = useState(init.mode === '3d' || init.soil);
  const [soilMode, setSoilMode] = useState(init.soil);
  const [panel, setPanel] = useState<Panel>(init.soil ? { kind: 'soil' } : { kind: 'home' });
  const [open, setOpen] = useState(true);
  const [bearing, setBearing] = useState(0);
  const [tip, setTip] = useState<{ x: number; y: number; text: string; sub?: string } | null>(null);
  const marker = useRef<maplibregl.Marker | null>(null);
  const pit = useRef<SoilPit | null>(null);
  const labelsEl = useRef<HTMLDivElement>(null);
  const [exag, setExag] = useState(1.6);
  const [hl, setHl] = useState<number | null>(null);
  const activeRef = useRef(active);
  activeRef.current = active;
  const soilRef = useRef(soilMode);
  soilRef.current = soilMode;

  const L = (d: { label: string; nl: string }) => (lang === 'nl' ? d.nl : d.label);

  /* ---- create the map ------------------------------------------------------ */
  useEffect(() => {
    if (!el.current) return;
    const map = new maplibregl.Map({
      container: el.current,
      style: makeStyle(),
      center: init.at ?? HOME.center,
      zoom: init.z ?? (init.at ? 16 : HOME.zoom),
      pitch: init.mode === '3d' || init.soil ? 58 : 0,
      bearing: init.mode === '3d' || init.soil ? -18 : 0,
      maxPitch: 78,
      minZoom: 9.5,
      maxZoom: 19.5,
      maxBounds: [[3.9, 51.88], [4.7, 52.26]],
      attributionControl: { compact: true },
      canvasContextAttributes: { antialias: true },
      fadeDuration: 150,
    });
    mapRef.current = map;
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric', maxWidth: 96 }), 'bottom-right');
    map.on('load', async () => {
      addIcons(map);
      await addMask(map);
      setBasemap(map, init.base);
      set3D(map, init.mode === '3d' || init.soil, init.base === 'aerial', false);
      setReady(true);
    });
    map.on('rotate', () => setBearing(map.getBearing()));
    (window as unknown as { __map?: MLMap }).__map = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---- layers on/off --------------------------------------------------------- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    LAYERS.forEach((d) => showLayer(map, d.id, active.includes(d.id)));
  }, [active, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    setBasemap(map, basemap);
    set3D(map, is3d, basemap === 'aerial', false);
    if (pit.current) {
      map.setLayoutProperty('building-3d', 'visibility', 'none');
      if (basemap !== 'aerial') map.setLayoutProperty('building-flat', 'visibility', 'visible');
    }
  }, [basemap, ready, is3d]);

  /* ---- keep the address bar in step (shareable link) -------------------------- */
  const syncUrl = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const c = map.getCenter();
    const p = new URLSearchParams();
    if (activeRef.current.length) p.set('layers', activeRef.current.join(','));
    p.set('at', `${c.lng.toFixed(5)},${c.lat.toFixed(5)}`);
    p.set('z', map.getZoom().toFixed(1));
    if (map.getPitch() > 5) p.set('mode', '3d');
    if (soilRef.current) p.set('soil', '1');
    if (basemap === 'aerial') p.set('base', 'aerial');
    window.history.replaceState(window.history.state, '', `/map?${p.toString()}`);
  }, [basemap]);
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.on('moveend', syncUrl);
    return () => {
      map.off('moveend', syncUrl);
    };
  }, [syncUrl]);
  useEffect(syncUrl, [active, soilMode, syncUrl]);

  /* ---- panel padding so the centre is the visible centre ---------------------- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const wide = window.innerWidth > 760;
    map.easeTo({ padding: { left: wide && open ? 424 : 0, top: 0, right: 0, bottom: !wide && open ? window.innerHeight * 0.42 : 0 }, duration: 300 });
  }, [open, ready]);

  /* ---- pin -------------------------------------------------------------------- */
  const putPin = useCallback((at: LngLat | null) => {
    const map = mapRef.current;
    if (!map) return;
    if (!at) {
      marker.current?.remove();
      marker.current = null;
      return;
    }
    if (!marker.current) {
      const m = document.createElement('div');
      m.className = 'gis-pin';
      m.innerHTML = '<svg width="36" height="46" viewBox="0 0 36 46" aria-hidden="true"><path d="M18 45s15-14.2 15-27A15 15 0 0 0 3 18c0 12.8 15 27 15 27z" fill="#3b7d47" stroke="#fff" stroke-width="2.5"/><circle cx="18" cy="18" r="6" fill="#ffd500"/></svg>';
      marker.current = new maplibregl.Marker({ element: m, anchor: 'bottom' }).setLngLat(at).addTo(map);
    } else marker.current.setLngLat(at);
  }, []);

  /* ---- what applies at a point ------------------------------------------------ */
  const inspect = useCallback(
    async (at: LngLat, hits: Hit[] = [], fly = false, label?: string) => {
      const map = mapRef.current;
      if (!map) return;
      putPin(at);
      setOpen(true);
      const focus = hits[0];
      setSelection(map, focus ? toGeo(focus.feature) : null);
      setPanel({ kind: 'point', at, hits, focus, label });
      if (fly) map.flyTo({ center: at, zoom: Math.max(map.getZoom(), 16), duration: 1400, essential: true });
      const [rows, addr] = await Promise.all([reportAt(at), label ? Promise.resolve(label) : reverseGeocode(at)]);
      setPanel((p) => (p.kind === 'point' && p.at === at ? { ...p, rows, label: addr } : p));
    },
    [putPin],
  );

  /* ---- underground --------------------------------------------------------------- */
  const removePit = useCallback(() => {
    const map = mapRef.current;
    if (map?.getLayer('soil-pit')) map.removeLayer('soil-pit');
    pit.current = null;
    if (labelsEl.current) labelsEl.current.innerHTML = '';
    if (map?.getLayer('building-3d')) set3D(map, map.getPitch() > 5, basemap === 'aerial', false);
  }, [basemap]);

  const drawLabels = useCallback(() => {
    const p = pit.current;
    const box = labelsEl.current;
    const map = mapRef.current;
    if (!p || !box || !map) return;
    const labels = p.labels(map.getBearing());
    const seen = new Set<string>();
    // project, then push layer labels apart so neighbours never overlap
    const placed = labels.map((l) => ({ l, xy: p.project(l.local) }));
    let lastY = -Infinity;
    placed
      .filter((x) => x.l.kind === 'layer' && x.xy)
      .sort((a, b) => a.xy![1] - b.xy![1])
      .forEach((x) => {
        if (x.xy![1] < lastY + 36) x.xy = [x.xy![0], lastY + 36];
        lastY = x.xy![1];
      });
    placed.forEach(({ l, xy }) => {
      seen.add(l.key);
      let n = box.querySelector<HTMLDivElement>(`[data-k="${l.key}"]`);
      if (!n) {
        n = document.createElement('div');
        n.dataset.k = l.key;
        n.className = `pitlab pitlab--${l.kind}`;
        n.innerHTML = `<span class="pitlab__t"></span>${l.sub !== undefined ? '<span class="pitlab__s"></span>' : ''}`;
        box.appendChild(n);
      }
      (n.firstChild as HTMLElement).textContent = l.text;
      if (l.sub !== undefined && n.childNodes[1]) (n.childNodes[1] as HTMLElement).textContent = l.sub;
      if (!xy) n.style.display = 'none';
      else {
        n.style.display = '';
        n.style.transform = `translate(${xy[0].toFixed(1)}px, ${xy[1].toFixed(1)}px)`;
      }
    });
    box.querySelectorAll<HTMLDivElement>('[data-k]').forEach((n) => !seen.has(n.dataset.k!) && n.remove());
  }, []);

  const dig = useCallback(
    async (at: LngLat) => {
      const map = mapRef.current;
      if (!map) return;
      removePit();
      putPin(null);
      setSelection(map, null);
      setOpen(true);
      setPanel({ kind: 'soil', at, loading: true });
      const [column, label] = await Promise.all([soilColumnAt(at), reverseGeocode(at)]);
      if (!soilRef.current) return;
      const p = new SoilPit({ column, exaggeration: exag, size: 110 }, drawLabels);
      pit.current = p;
      map.addLayer(p);
      // flat footprints while digging, so nothing stands in front of the pit
      map.setLayoutProperty('building-3d', 'visibility', 'none');
      if (basemap !== 'aerial') map.setLayoutProperty('building-flat', 'visibility', 'visible');
      setPanel({ kind: 'soil', at, column, label });
      map.flyTo({ center: at, zoom: 17.75, pitch: 57, bearing: Math.abs(map.getBearing()) > 5 ? map.getBearing() : -28, duration: 1800, essential: true });
    },
    [drawLabels, exag, putPin, removePit, basemap],
  );

  useEffect(() => {
    pit.current?.setExaggeration(exag);
  }, [exag]);
  useEffect(() => {
    pit.current?.setHighlight(hl);
  }, [hl]);

  const startSoil = useCallback(
    (at?: LngLat) => {
      setSoilMode(true);
      soilRef.current = true;
      setIs3d(true);
      setActive((a) => (a.includes('wells') ? a : [...a, 'wells']));
      const map = mapRef.current;
      if (map && !at) map.easeTo({ pitch: 58, bearing: map.getBearing() || -18, zoom: Math.max(map.getZoom(), 15), duration: 1000 });
      if (at) dig(at);
      else setPanel({ kind: 'soil' });
    },
    [dig],
  );
  const stopSoil = useCallback(() => {
    setSoilMode(false);
    soilRef.current = false;
    removePit();
    setPanel({ kind: 'home' });
  }, [removePit]);

  /* ---- first view from the link (?at=…&soil=1) --------------------------------- */
  useEffect(() => {
    if (!ready) return;
    if (init.soil && init.at) dig(init.at);
    else if (init.at && new URLSearchParams(window.location.search).has('pin')) inspect(init.at, [], false, init.label);
    if (init.q) setQuery(init.q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  /* ---- mouse ---------------------------------------------------------------- */
  const hovered = useRef<{ src: string; id: number | string } | null>(null);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const visibleHit = () => activeRef.current.flatMap((id) => hitIds(layerById(id)!)).filter((id) => map.getLayer(id));
    const clearHover = () => {
      if (hovered.current) map.setFeatureState({ source: hovered.current.src, id: hovered.current.id }, { hover: false });
      hovered.current = null;
    };
    const move = (e: MapMouseEvent) => {
      if (soilRef.current) {
        map.getCanvas().style.cursor = 'crosshair';
        setTip(null);
        return;
      }
      const fs = map.queryRenderedFeatures(e.point, { layers: visibleHit() });
      clearHover();
      const f = fs[0];
      if (!f) {
        map.getCanvas().style.cursor = '';
        setTip(null);
        return;
      }
      map.getCanvas().style.cursor = 'pointer';
      if (f.id !== undefined) {
        hovered.current = { src: f.source, id: f.id };
        map.setFeatureState({ source: f.source, id: f.id }, { hover: true });
      }
      const def = defOfMl(f.layer.id)!;
      const p = f.properties as Record<string, unknown>;
      const text = p.point_count ? `${p.point_count} × ${L(def)}` : featureTitle(def, p);
      setTip({ x: e.point.x, y: e.point.y, text, sub: p.point_count ? t('Click to zoom in') : L(def) });
    };
    const leave = () => {
      clearHover();
      setTip(null);
    };
    const click = async (e: MapMouseEvent) => {
      const at: LngLat = [e.lngLat.lng, e.lngLat.lat];
      if (soilRef.current) {
        dig(at);
        return;
      }
      const fs = map.queryRenderedFeatures(e.point, { layers: visibleHit() });
      const cl = fs.find((f) => (f.properties as { point_count?: number }).point_count);
      if (cl) {
        const z = await (map.getSource(cl.source) as maplibregl.GeoJSONSource).getClusterExpansionZoom((cl.properties as { cluster_id: number }).cluster_id);
        map.easeTo({ center: (cl.geometry as GeoJSON.Point).coordinates as LngLat, zoom: z + 0.3 });
        return;
      }
      const seen = new Set<string>();
      const hits: Hit[] = [];
      fs.forEach((f) => {
        const def = defOfMl(f.layer.id);
        if (!def) return;
        const key = `${def.id}:${f.id}`;
        if (seen.has(key)) return;
        seen.add(key);
        hits.push({ def, props: f.properties as Record<string, unknown>, feature: f });
      });
      const place = hits.find((h) => h.def.kind === 'place' || h.def.kind === 'point');
      const pinAt = place ? ((place.feature.geometry as GeoJSON.Point).coordinates as LngLat) : at;
      if (place) hits.sort((a, b) => (a === place ? -1 : b === place ? 1 : 0));
      inspect(pinAt, hits.slice(0, 6), false, place?.def.kind === 'place' ? ((place.props.address as string) || (place.props.name as string)) : undefined);
    };
    map.on('mousemove', move);
    map.on('mouseout', leave);
    map.on('click', click);
    return () => {
      map.off('mousemove', move);
      map.off('mouseout', leave);
      map.off('click', click);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, dig, inspect, lang]);

  /* ---- layer helpers ---------------------------------------------------------- */
  const toggle = (id: string, on?: boolean) => setActive((a) => ((on ?? !a.includes(id)) ? (a.includes(id) ? a : [...a, id]) : a.filter((x) => x !== id)));

  const fitLayer = async (id: string) => {
    const map = mapRef.current;
    const def = layerById(id);
    if (!map || !def) return;
    toggle(id, true);
    const data = await layerData(def);
    if (!data.features.length) return;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    data.features.forEach((f) => {
      const [[a, b], [c, d]] = bbox(f);
      minX = Math.min(minX, a);
      minY = Math.min(minY, b);
      maxX = Math.max(maxX, c);
      maxY = Math.max(maxY, d);
    });
    map.fitBounds([[minX, minY], [maxX, maxY]], { padding: 64, maxZoom: data.features.length === 1 ? 15.5 : 14, duration: 1100 });
  };

  /* ---- search ------------------------------------------------------------------ */
  const [query, setQuery] = useState('');
  const [addr, setAddr] = useState<AddressHit[]>([]);
  const [places, setPlaces] = useState<{ name: string; cat: string; at: LngLat; address?: string }[]>([]);
  const [focusSearch, setFocusSearch] = useState(false);
  useEffect(() => {
    loadLayer<{ name: string; cat: string; address?: string }>('places').then((c) =>
      setPlaces(c.features.map((f) => ({ name: f.properties.name, cat: f.properties.cat, address: f.properties.address, at: f.geometry.coordinates as LngLat }))),
    );
  }, []);
  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) {
      setAddr([]);
      return;
    }
    const ac = new AbortController();
    const h = setTimeout(() => suggestAddress(q, ac.signal).then(setAddr).catch(() => {}), 180);
    return () => {
      clearTimeout(h);
      ac.abort();
    };
  }, [query]);

  const layerHits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const ids = new Set<string>();
    LAYERS.forEach((d) => (d.label.toLowerCase().includes(q) || d.nl.toLowerCase().includes(q)) && ids.add(d.id));
    KEYWORDS.forEach(([re, list]) => re.test(q) && list.forEach((i) => ids.add(i)));
    return [...ids].slice(0, 4).map((i) => layerById(i)!);
  }, [query]);
  const placeHits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return places.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 4);
  }, [query, places]);

  const goAddress = async (h: AddressHit) => {
    setFocusSearch(false);
    setQuery(h.label);
    const at = await lookupAddress(h.id);
    if (!at) return;
    if (soilMode) {
      mapRef.current?.flyTo({ center: at, zoom: 17, duration: 1200 });
      dig(at);
    } else inspect(at, [], true, h.label);
  };
  const goPlace = (p: { name: string; cat: string; at: LngLat; address?: string }) => {
    setFocusSearch(false);
    setQuery(p.name);
    const def = LAYERS.find((d) => d.filter?.[1] === p.cat);
    if (def) toggle(def.id, true);
    const map = mapRef.current;
    if (!map) return;
    map.flyTo({ center: p.at, zoom: 16.5, duration: 1300 });
    const fake = { geometry: { type: 'Point', coordinates: p.at }, properties: { ...p } } as unknown as MapGeoJSONFeature;
    inspect(p.at, def ? [{ def, props: { name: p.name, address: p.address, cat: p.cat }, feature: fake }] : [], false, p.address || p.name);
    // enrich with the full properties once the layer is drawn
    if (def)
      layerData(def).then((c) => {
        const f = c.features.find((x) => (x.properties as { name?: string }).name === p.name);
        if (f) setPanel((pp) => (pp.kind === 'point' && pp.focus?.def.id === def.id ? { ...pp, focus: { ...pp.focus, props: f.properties as Record<string, unknown> }, hits: [{ ...pp.focus, props: f.properties as Record<string, unknown> }] } : pp));
      });
  };
  const submit = () => {
    if (addr[0]) goAddress(addr[0]);
    else if (placeHits[0]) goPlace(placeHits[0]);
    else if (layerHits[0]) {
      fitLayer(layerHits[0].id);
      setFocusSearch(false);
    }
  };

  const zoomBy = (d: number) => mapRef.current?.easeTo({ zoom: (mapRef.current?.getZoom() ?? 12) + d, duration: 250 });
  const north = () => mapRef.current?.easeTo({ bearing: 0, duration: 500 });
  const setMode = (three: boolean) => {
    const map = mapRef.current;
    if (!map) return;
    if (!three && soilMode) stopSoil();
    setIs3d(three);
    set3D(map, three, basemap === 'aerial', true);
  };

  const backHome = () => {
    putPin(null);
    if (mapRef.current) setSelection(mapRef.current, null);
    setPanel({ kind: 'home' });
  };

  const showSearch = focusSearch && query.trim().length >= 2 && (addr.length || placeHits.length || layerHits.length);

  return (
    <div className={`gis${open ? '' : ' gis--closed'}`}>
      <div ref={el} className="gis__map" aria-label={t('Interactive map of Den Haag')} role="region" />
      <div ref={labelsEl} className="gis__pitlabels" aria-hidden="true" />

      {/* ---- left panel ---- */}
      <aside className="gis__panel" aria-label={t('Map panel')}>
        <div className="gis__search">
          <form
            className="gis__searchbox"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <IconSearch size={20} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setFocusSearch(true)}
              onBlur={() => setTimeout(() => setFocusSearch(false), 180)}
              placeholder={soilMode ? t('Address to look underground…') : t('Search an address, place or layer')}
              aria-label={t('Search the map')}
              autoComplete="off"
            />
            {query && (
              <button type="button" className="gis__iconbtn" aria-label={t('Clear')} onClick={() => setQuery('')}>
                <IconClose size={16} />
              </button>
            )}
            <button type="button" className="gis__iconbtn gis__panel-toggle" aria-label={open ? t('Hide panel') : t('Show panel')} onClick={() => setOpen((o) => !o)}>
              <IconChevronDown size={18} style={{ transform: open ? 'rotate(180deg)' : undefined }} />
            </button>
          </form>
          <AnimatePresence>
            {showSearch ? (
              <motion.div className="gis__suggest" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.14 }}>
                {layerHits.length > 0 && <div className="gis__suggest-h">{t('Layers')}</div>}
                {layerHits.map((d) => (
                  <button key={d.id} type="button" className="gis__suggest-row" onMouseDown={(e) => e.preventDefault()} onClick={() => (fitLayer(d.id), setFocusSearch(false))}>
                    <Swatch def={d} />
                    <span>
                      <strong>{L(d)}</strong>
                      <small>{t('Show on the map')}</small>
                    </span>
                  </button>
                ))}
                {placeHits.length > 0 && <div className="gis__suggest-h">{t('Places')}</div>}
                {placeHits.map((p) => (
                  <button key={p.name} type="button" className="gis__suggest-row" onMouseDown={(e) => e.preventDefault()} onClick={() => goPlace(p)}>
                    <Swatch def={LAYERS.find((d) => d.filter?.[1] === p.cat)!} />
                    <span>
                      <strong>{p.name}</strong>
                      {p.address && <small>{p.address}</small>}
                    </span>
                  </button>
                ))}
                {addr.length > 0 && <div className="gis__suggest-h">{t('Addresses')} · PDOK</div>}
                {addr.map((a) => (
                  <button key={a.id} type="button" className="gis__suggest-row" onMouseDown={(e) => e.preventDefault()} onClick={() => goAddress(a)}>
                    <span className="gis__suggest-ic">
                      <IconPin size={16} />
                    </span>
                    <span>
                      <strong>{a.label}</strong>
                      <small>{a.type === 'weg' ? t('Street') : a.type === 'postcode' ? t('Postcode') : t('Address')}</small>
                    </span>
                  </button>
                ))}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        <div className="gis__body">
          <AnimatePresence mode="wait" initial={false}>
            {panel.kind === 'home' && (
              <Pane key="home">
                <HomePane
                  active={active}
                  toggle={toggle}
                  fitLayer={fitLayer}
                  onSoil={() => startSoil()}
                  onExample={() => inspect(EXAMPLE_ADDRESS.lngLat, [], true, EXAMPLE_ADDRESS.label)}
                />
              </Pane>
            )}
            {panel.kind === 'point' && (
              <Pane key={`pt-${panel.at.join()}`}>
                <PointPane
                  panel={panel}
                  active={active}
                  toggle={toggle}
                  onBack={backHome}
                  onSoil={() => startSoil(panel.at)}
                  onCopy={(text) => {
                    navigator.clipboard?.writeText(text);
                    showToast({ text: t('Summary copied. Paste it in the call notes.') });
                  }}
                />
              </Pane>
            )}
            {panel.kind === 'soil' && (
              <Pane key={`soil-${panel.at?.join() ?? 'pick'}`}>
                <SoilPane panel={panel} exag={exag} setExag={setExag} hl={hl} setHl={setHl} onClose={stopSoil} onExample={() => dig(EXAMPLE_ADDRESS.lngLat)} />
              </Pane>
            )}
          </AnimatePresence>
        </div>
      </aside>

      {/* ---- quick chips ---- */}
      {!soilMode && (
        <div className="gis__chips" role="toolbar" aria-label={t('Show places')}>
          {QUICK.map((id) => {
            const d = layerById(id)!;
            const on = active.includes(id);
            return (
              <button key={id} type="button" className="gis__chip" aria-pressed={on} onClick={() => (on ? toggle(id, false) : fitLayer(id))}>
                <Swatch def={d} small />
                {L(d)}
              </button>
            );
          })}
        </div>
      )}

      {soilMode && panel.kind === 'soil' && !panel.at && (
        <div className="gis__hint" role="status">
          <span className="gis__hint-dot" />
          {t('Click anywhere in Den Haag to look underground')}
        </div>
      )}

      {/* ---- basemap switch ---- */}
      <button type="button" className={`gis__basemap gis__basemap--${basemap === 'map' ? 'aerial' : 'map'}`} onClick={() => setBase((b) => (b === 'map' ? 'aerial' : 'map'))} aria-label={basemap === 'map' ? t('Aerial photo') : t('Map')}>
        <span className="gis__basemap-img" />
        <span className="gis__basemap-l">{basemap === 'map' ? t('Aerial') : t('Map')}</span>
      </button>

      {/* ---- view controls ---- */}
      <div className="gis__controls">
        <div className="gis__seg" role="group" aria-label={t('2D or 3D')}>
          <button type="button" aria-pressed={!is3d} onClick={() => setMode(false)}>
            2D
          </button>
          <button type="button" aria-pressed={is3d} onClick={() => setMode(true)}>
            3D
          </button>
        </div>
        <button type="button" className={`gis__ctl gis__ctl--soil${soilMode ? ' is-on' : ''}`} aria-pressed={soilMode} onClick={() => (soilMode ? stopSoil() : startSoil())} title={t('Look underground: soil layers and groundwater')}>
          <SoilIcon />
          <span>{t('Underground')}</span>
        </button>
        <div className="gis__stack">
          <button type="button" className="gis__ctl" onClick={() => zoomBy(1)} aria-label={t('Zoom in')}>
            +
          </button>
          <button type="button" className="gis__ctl" onClick={() => zoomBy(-1)} aria-label={t('Zoom out')}>
            −
          </button>
        </div>
        <button type="button" className="gis__ctl" onClick={north} aria-label={t('Point north')} title={t('Point north')}>
          <svg width="18" height="18" viewBox="0 0 24 24" style={{ transform: `rotate(${-bearing}deg)` }} aria-hidden="true">
            <path d="M12 2l4 10h-8z" fill="#c0392b" />
            <path d="M12 22l-4-10h8z" fill="#9a9387" />
          </svg>
        </button>
      </div>

      {/* ---- hover tooltip ---- */}
      {tip && (
        <div className="gis__tip" style={{ transform: `translate(${tip.x + 14}px, ${tip.y + 14}px)` }}>
          <strong>{tip.text}</strong>
          {tip.sub && <small>{tip.sub}</small>}
        </div>
      )}

      {!ready && (
        <div className="gis__loading" role="status">
          <span className="gis__spinner" /> {t('Loading the map…')}
        </div>
      )}
    </div>
  );
}

/* ==========================================================================
   Panel panes
   ========================================================================== */
function Pane({ children }: { children: ReactNode }) {
  return (
    <motion.div className="gis__pane" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12 }} transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.div>
  );
}

function HomePane({ active, toggle, fitLayer, onSoil, onExample }: { active: string[]; toggle: (id: string, on?: boolean) => void; fitLayer: (id: string) => void; onSoil: () => void; onExample: () => void }) {
  const { lang, t } = useLang();
  const [openG, setOpenG] = useState<Record<string, boolean>>({ rules: true, places: false, zones: true, permits: false });
  const [info, setInfo] = useState<string | null>(null);
  return (
    <>
      <div className="gis__intro">
        <p className="gis__overline">WebGIS · Den Haag</p>
        <h1 className="gis__title">{t('What applies at this spot?')}</h1>
        <p className="gis__lead">{t('Click anywhere on the map, or search an address. You get the rules for that spot, the places nearby and what is underground.')}</p>
        <div className="gis__intro-actions">
          <button type="button" className="gis__btn gis__btn--primary" onClick={onExample}>
            <IconPin size={16} /> {t('Try the example address')}
          </button>
          <button type="button" className="gis__btn" onClick={onSoil}>
            <SoilIcon /> {t('Look underground')}
          </button>
        </div>
      </div>

      <div className="gis__groups">
        {GROUPS.map((g) => {
          const defs = LAYERS.filter((l) => l.group === g.id);
          const n = defs.filter((d) => active.includes(d.id)).length;
          return (
            <section key={g.id} className="gis__group">
              <button type="button" className="gis__group-h" aria-expanded={!!openG[g.id]} onClick={() => setOpenG((o) => ({ ...o, [g.id]: !o[g.id] }))}>
                <span>
                  <strong>{lang === 'nl' ? g.nl : g.label}</strong>
                  <small>{t(g.about)}</small>
                </span>
                {n > 0 && <span className="gis__count">{n}</span>}
                <IconChevronDown size={18} className="gis__caret" />
              </button>
              <AnimatePresence initial={false}>
                {openG[g.id] && (
                  <motion.ul className="gis__layers" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}>
                    {defs.map((d) => {
                      const on = active.includes(d.id);
                      return (
                        <li key={d.id} className={`gis__layer${on ? ' is-on' : ''}`}>
                          <div className="gis__layer-row">
                            <label className="gis__switch">
                              <input type="checkbox" checked={on} onChange={() => toggle(d.id)} />
                              <span className="gis__switch-ui" aria-hidden="true" />
                              <Swatch def={d} />
                              <span className="gis__layer-name">{lang === 'nl' ? d.nl : d.label}</span>
                              {d.demo && <span className="gis__demo">{t('demo data')}</span>}
                            </label>
                            <button type="button" className="gis__iconbtn" aria-label={`${t('About')} ${d.label}`} aria-expanded={info === d.id} onClick={() => setInfo((i) => (i === d.id ? null : d.id))}>
                              <span className="gis__i">i</span>
                            </button>
                          </div>
                          {(on && d.legend) || info === d.id ? (
                            <div className="gis__layer-more">
                              {on && d.legend && (
                                <ul className="gis__legend">
                                  {d.legend.map((li) => (
                                    <li key={li.label}>
                                      <span className={`swatch${li.shape === 'dot' ? ' swatch--dot' : ''}${li.shape === 'hatch' ? ' swatch--hatch' : ''}`} style={{ background: li.shape === 'hatch' ? undefined : li.color, color: li.color }} />
                                      {t(li.label)}
                                    </li>
                                  ))}
                                </ul>
                              )}
                              {info === d.id && (
                                <div className="gis__about">
                                  <p>{t(d.about)}</p>
                                  <p className="gis__src">
                                    {t('Source')}: {d.source}
                                    {d.demo ? ` · ${t('real areas, example rule (demo)')}` : ''}
                                  </p>
                                  <div className="gis__about-actions">
                                    <button type="button" className="gis__link" onClick={() => fitLayer(d.id)}>
                                      {t('Zoom to layer')}
                                    </button>
                                    {d.answer && (
                                      <Link className="gis__link" to={d.answer.to}>
                                        {t(d.answer.label)} <IconChevron size={14} />
                                      </Link>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          ) : null}
                        </li>
                      );
                    })}
                  </motion.ul>
                )}
              </AnimatePresence>
            </section>
          );
        })}
      </div>

      <div className="gis__note">
        <strong>{t('When the map helps')}</strong>
        <p>{t('Use the map when the question is about a place or an area — not about a person’s situation. Areas and places are flat, so they are shown in 2D. Soil and groundwater have depth, so they get 3D.')}</p>
      </div>
    </>
  );
}

const GROUP_LABEL: Record<ReportRow['group'], string> = {
  area: 'Where',
  rules: 'Rules at this spot',
  heritage: 'Heritage, trees and green',
  soil: 'Soil and groundwater',
  nearby: 'Nearby',
};

function PointPane({ panel, active, toggle, onBack, onSoil, onCopy }: { panel: Extract<Panel, { kind: 'point' }>; active: string[]; toggle: (id: string, on?: boolean) => void; onBack: () => void; onSoil: () => void; onCopy: (text: string) => void }) {
  const { t, lang } = useLang();
  const rows = panel.rows;
  const groups = (['area', 'rules', 'heritage', 'soil', 'nearby'] as const).map((g) => ({ g, rows: rows?.filter((r) => r.group === g) ?? [] }));
  const copy = () => {
    if (!rows) return;
    const lines = [`${panel.label ?? panel.at.map((n) => n.toFixed(5)).join(', ')}`, ...rows.filter((r) => r.group !== 'nearby').map((r) => `- ${r.label}: ${r.value}${r.sub ? ` (${r.sub})` : ''}${r.demo ? ' [demo]' : ''}`)];
    onCopy(lines.join('\n'));
  };
  return (
    <>
      <button type="button" className="gis__back" onClick={onBack}>
        <IconArrowLeft size={16} /> {t('Layers')}
      </button>
      <div className="gis__place">
        <p className="gis__overline">{t('Selected spot')}</p>
        <h2 className="gis__title gis__title--sm">{panel.label === undefined ? <span className="gis__shimmer" style={{ width: 200 }} /> : panel.label ?? `${panel.at[1].toFixed(5)}, ${panel.at[0].toFixed(5)}`}</h2>
        <p className="gis__coords">
          {panel.at[1].toFixed(5)}° N, {panel.at[0].toFixed(5)}° E
        </p>
        <div className="gis__intro-actions">
          <button type="button" className="gis__btn gis__btn--primary" onClick={onSoil}>
            <SoilIcon /> {t('Look underground here')}
          </button>
          <button type="button" className="gis__btn" onClick={copy} disabled={!rows}>
            <IconCopy size={16} /> {t('Copy summary')}
          </button>
        </div>
      </div>

      {panel.hits.length > 0 && (
        <section className="gis__sect">
          <h3 className="gis__sect-h">{t('On this spot')}</h3>
          {panel.hits.map((h, i) => (
            <article key={`${h.def.id}-${i}`} className={`gis__feat${i === 0 ? ' is-focus' : ''}`}>
              <header>
                <Swatch def={h.def} />
                <span>
                  <strong>{featureTitle(h.def, h.props)}</strong>
                  <small>
                    {lang === 'nl' ? h.def.nl : h.def.label}
                    {h.def.demo ? ` · ${t('demo data')}` : ''}
                  </small>
                </span>
              </header>
              {i === 0 && (
                <dl>
                  {featureRows(h.def, h.props).map(([k, v]) => (
                    <div key={k}>
                      <dt>{t(k)}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {i === 0 && h.def.answer && (
                <Link className="gis__link" to={h.def.answer.to}>
                  {t(h.def.answer.label)} <IconChevron size={14} />
                </Link>
              )}
            </article>
          ))}
        </section>
      )}

      {groups.map(({ g, rows: rs }) =>
        !rows ? null : rs.length ? (
          <section key={g} className="gis__sect">
            <h3 className="gis__sect-h">{t(GROUP_LABEL[g])}</h3>
            <ul className="gis__rows">
              {rs.map((r) => {
                const lay = r.layer ? layerById(r.layer) : undefined;
                const on = r.layer ? active.includes(r.layer) : false;
                return (
                  <li key={r.id} className={`gis__row${r.ok ? ' is-ok' : ''}`}>
                    <span className="gis__row-ic" aria-hidden="true">
                      {r.ok ? <IconCheck size={14} /> : lay ? <Swatch def={lay} small /> : <span className="swatch" />}
                    </span>
                    <span className="gis__row-txt">
                      <small>
                        {t(r.label)}
                        {r.demo && <span className="gis__demo">{t('demo')}</span>}
                      </small>
                      <strong>{r.value}</strong>
                      {r.sub && <em>{r.sub}</em>}
                      {r.link && (
                        <Link className="gis__link" to={r.link.to}>
                          {t(r.link.label)} <IconChevron size={14} />
                        </Link>
                      )}
                    </span>
                    {lay && (
                      <button type="button" className={`gis__eye${on ? ' is-on' : ''}`} onClick={() => toggle(lay.id)} aria-pressed={on} title={on ? t('Hide layer') : t('Show layer')}>
                        <Eye on={on} />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null,
      )}
      {!rows && (
        <div className="gis__sect">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="gis__skel">
              <span className="gis__shimmer" style={{ width: 90 }} />
              <span className="gis__shimmer" style={{ width: 220 }} />
            </div>
          ))}
        </div>
      )}
      {rows && <p className="gis__foot">{t('Rules marked “demo” use real areas with an example rule. Everything else comes from the municipal open data, PDOK and OpenStreetMap.')}</p>}
    </>
  );
}

function SoilPane({ panel, exag, setExag, hl, setHl, onClose, onExample }: { panel: Extract<Panel, { kind: 'soil' }>; exag: number; setExag: (n: number) => void; hl: number | null; setHl: (n: number | null) => void; onClose: () => void; onExample: () => void }) {
  const { t, lang } = useLang();
  const c = panel.column;
  return (
    <>
      <button type="button" className="gis__back" onClick={onClose}>
        <IconArrowLeft size={16} /> {t('Back to the map')}
      </button>
      <div className="gis__place">
        <p className="gis__overline">{t('Underground · 3D')}</p>
        <h2 className="gis__title gis__title--sm">{!panel.at ? t('Pick a spot') : panel.loading ? t('Digging…') : panel.label ?? t('Soil and groundwater here')}</h2>
        {!panel.at && (
          <>
            <p className="gis__lead">{t('Click a spot on the map. You see the soil layers down to about 24 metres below sea level (NAP), and how deep the groundwater is.')}</p>
            <button type="button" className="gis__btn gis__btn--primary" onClick={onExample}>
              <IconPin size={16} /> {t('Use the example address')}
            </button>
          </>
        )}
      </div>
      {c && (
        <>
          <div className="soil__facts">
            <div>
              <small>{t('Groundwater')}</small>
              <strong>
                {c.gwDepth.toFixed(1).replace('.', lang === 'nl' ? ',' : '.')} m
              </strong>
              <em>{t('below the street')}</em>
            </div>
            <div>
              <small>{t('Street level')}</small>
              <strong>
                {c.surface > 0 ? '+' : ''}
                {c.surface.toFixed(1)} m
              </strong>
              <em>NAP</em>
            </div>
            <div>
              <small>{t('Top layer')}</small>
              <strong>{LITHO[c.layers[1]?.key ?? 'sand'].label}</strong>
              <em>{c.layers[1]?.formation}</em>
            </div>
          </div>
          <SoilColumnChart column={c} hl={hl} setHl={setHl} />
          <div className="soil__exag">
            <span>{t('Depth stretched')}</span>
            <div className="gis__seg gis__seg--sm" role="group" aria-label={t('Depth stretched')}>
              {[1, 1.6, 3].map((v) => (
                <button key={v} type="button" aria-pressed={exag === v} onClick={() => setExag(v)}>
                  ×{v}
                </button>
              ))}
            </div>
          </div>
          {c.well && (
            <section className="gis__sect">
              <h3 className="gis__sect-h">{t('Nearest groundwater well')}</h3>
              <dl className="gis__dl">
                <div>
                  <dt>{t('Well')}</dt>
                  <dd>
                    {c.well.id}
                    {c.well.street ? ` · ${c.well.street}` : ''} · {fmtDist(c.well.dist)}
                  </dd>
                </div>
                <div>
                  <dt>{t('Lowest – highest')}</dt>
                  <dd>
                    {c.well.low.toFixed(2)} {t('to')} {c.well.high.toFixed(2)} m NAP
                  </dd>
                </div>
                <div>
                  <dt>{t('Measurements')}</dt>
                  <dd>
                    {c.well.n} · {t('last')} {c.well.last}
                  </dd>
                </div>
              </dl>
            </section>
          )}
          <p className="gis__foot">
            {t('Indicative, not a borehole. Built from the municipal geological map (top layers), typical thicknesses of the deeper layers and the groundwater measured in the municipal wells nearby.')}
            {c.legend ? ` ${t('Geological map')}: “${c.legend}”.` : ''}
          </p>
        </>
      )}
      {panel.loading && (
        <div className="gis__sect">
          {[0, 1, 2].map((i) => (
            <div key={i} className="gis__skel">
              <span className="gis__shimmer" style={{ width: 240 }} />
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function SoilColumnChart({ column, hl, setHl }: { column: SoilColumn; hl: number | null; setHl: (n: number | null) => void }) {
  const { t } = useLang();
  const H = 320;
  const top = column.surface + 0.5;
  const bottom = column.base;
  const y = (nap: number) => ((top - nap) / (top - bottom)) * H;
  const ticks: number[] = [];
  for (let n = Math.ceil(bottom / 4) * 4; n <= top; n += 4) ticks.push(n);
  return (
    <figure className="soil__chart" aria-label={t('Soil column')}>
      <svg viewBox={`0 0 336 ${H + 8}`} width="100%" role="img">
        {ticks.map((n) => (
          <g key={n}>
            <line x1={40} x2={124} y1={y(n) + 4} y2={y(n) + 4} stroke="#e6e3dd" />
            <text x={34} y={y(n) + 8} textAnchor="end" fontSize="11" fill="#666">
              {n > 0 ? '+' : ''}
              {n}
            </text>
          </g>
        ))}
        {column.layers.map((l, k) => {
          const y0 = y(l.top) + 4;
          const h = Math.max(1, y(l.bottom) - y(l.top));
          const dim = hl !== null && hl !== k;
          return (
            <g key={k} onMouseEnter={() => setHl(k)} onMouseLeave={() => setHl(null)} style={{ cursor: 'default' }}>
              <rect x={44} y={y0} width={76} height={h} fill={LITHO[l.key]?.color ?? '#ccc'} opacity={dim ? 0.35 : 1} stroke="rgba(0,0,0,0.12)" />
              {l.key === 'peat' && <rect x={44} y={y0} width={76} height={h} fill="url(#peatpat)" opacity={dim ? 0.2 : 0.5} />}
              {h >= 14 && (
                <text x={132} y={y0 + h / 2 + 4} fontSize="12" fill={dim ? '#999' : '#1f1f1f'} fontWeight={hl === k ? 700 : 500}>
                  {l.name.replace(/ \(.*\)/, '')}
                  <tspan fill="#666" fontWeight={400}>{` · ${l.formation}`}</tspan>
                </text>
              )}
            </g>
          );
        })}
        <defs>
          <pattern id="peatpat" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
            <line x1="0" y1="0" x2="0" y2="6" stroke="#3d2a1a" strokeWidth="1.2" />
          </pattern>
        </defs>
        <line x1={38} x2={128} y1={y(column.groundwater) + 4} y2={y(column.groundwater) + 4} stroke="#2a7ab8" strokeWidth="2.5" strokeDasharray="5 3" />
        <text x={132} y={y(column.groundwater) + 8} fontSize="12" fill="#2a7ab8" fontWeight={700}>
          {t('Groundwater')} {column.groundwater.toFixed(1)} m
        </text>
        <line x1={40} x2={124} y1={y(column.surface) + 4} y2={y(column.surface) + 4} stroke="#141414" strokeWidth="2" />
      </svg>
      <figcaption>{t('m NAP (Amsterdam Ordnance Datum). Hover a layer to light it up in 3D.')}</figcaption>
    </figure>
  );
}

function SoilIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M3 7h18" />
      <path d="M3 12h18" strokeDasharray="2 3" />
      <path d="M3 17h18" />
      <path d="M12 3v4" />
    </svg>
  );
}

function Eye({ on }: { on: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      {!on && <path d="M4 4l16 16" />}
    </svg>
  );
}

