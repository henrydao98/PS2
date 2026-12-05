/* Drawing the catalogue layers on a MapLibre map. Shared by the full WebGIS and the
   small maps inside answers, so a layer always looks the same wherever it appears. */

import maplibregl, { type ExpressionSpecification, type GeoJSONSource, type Map as MLMap, type MapGeoJSONFeature } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { describeUnit, loadLayer, type Collection, type Feature, type LngLat } from './geo';
import { LAYERS, LITHO, layerById, type LayerDef } from './layers';
import { makeStyle, type Basemap, LABELS, labelPaint } from './style';

export const HOME = { center: [4.296, 52.072] as LngLat, zoom: 11.2 };
export const BOUNDS: [LngLat, LngLat] = [[3.9, 51.88], [4.7, 52.26]];

export function createMap(container: HTMLElement, opts: { center?: LngLat; zoom?: number; interactive?: boolean; pitch?: number; bearing?: number } = {}) {
  const map = new maplibregl.Map({
    container,
    style: makeStyle(),
    center: opts.center ?? HOME.center,
    zoom: opts.zoom ?? HOME.zoom,
    pitch: opts.pitch ?? 0,
    bearing: opts.bearing ?? 0,
    maxPitch: 78,
    minZoom: 9.5,
    maxZoom: 19.5,
    maxBounds: BOUNDS,
    interactive: opts.interactive ?? true,
    attributionControl: { compact: true },
    canvasContextAttributes: { antialias: true },
    fadeDuration: 150,
  });
  return map;
}

/* ---- basemap & 3D -------------------------------------------------------- */
export function setBasemap(map: MLMap, b: Basemap) {
  const aerial = b === 'aerial';
  map.setLayoutProperty('aerial', 'visibility', aerial ? 'visible' : 'none');
  ['landcover-grass', 'landcover-wood', 'landcover-sand', 'landuse-res', 'park', 'water', 'waterway', 'building-flat', 'rail', 'road-path', 'road-minor-case', 'road-minor', 'road-major-case', 'road-major', 'road-motorway-case', 'road-motorway'].forEach((id) => {
    if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', aerial ? 'none' : 'visible');
  });
  const lp = labelPaint(aerial);
  LABELS.forEach((id) => {
    if (!map.getLayer(id)) return;
    map.setPaintProperty(id, 'text-color', lp[id][0]);
    map.setPaintProperty(id, 'text-halo-color', lp[id][1]);
  });
  if (map.getLayer('mask')) map.setPaintProperty('mask', 'fill-opacity', aerial ? 0.45 : 0.62);
}

export function set3D(map: MLMap, on: boolean, aerial: boolean, animate = true) {
  map.setLayoutProperty('building-3d', 'visibility', on ? 'visible' : 'none');
  if (!aerial) map.setLayoutProperty('building-flat', 'visibility', on ? 'none' : 'visible');
  map.setPaintProperty('building-3d', 'fill-extrusion-opacity', aerial ? 0.75 : 0.92);
  if (!animate) return;
  if (on) map.easeTo({ pitch: 60, bearing: map.getBearing() || -18, zoom: Math.max(map.getZoom(), 15.2), duration: 1200 });
  else map.easeTo({ pitch: 0, bearing: 0, duration: 900 });
}

/* ---- the municipality: soft mask outside, line on the border ------------- */
export async function addMask(map: MLMap) {
  const b = await loadLayer('boundary');
  const f = b.features[0];
  const rings: LngLat[][] = [];
  if (f.geometry.type === 'MultiPolygon') f.geometry.coordinates.forEach((p) => rings.push(p[0]));
  else if (f.geometry.type === 'Polygon') rings.push(f.geometry.coordinates[0]);
  const world: LngLat[] = [[-20, 30], [40, 30], [40, 70], [-20, 70], [-20, 30]];
  if (map.getSource('mask')) return;
  map.addSource('mask', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [world, ...rings] } } });
  map.addSource('border', { type: 'geojson', data: b as GeoJSON.FeatureCollection });
  const before = firstSymbol(map);
  map.addLayer({ id: 'mask', type: 'fill', source: 'mask', paint: { 'fill-color': '#f3f1ec', 'fill-opacity': 0.62 } }, before);
  map.addLayer({ id: 'border', type: 'line', source: 'border', paint: { 'line-color': '#1f4527', 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1.2, 15, 2.5], 'line-opacity': 0.55, 'line-dasharray': [4, 2] } }, before);
}

export const firstSymbol = (map: MLMap) => map.getStyle().layers.find((l) => l.type === 'symbol')?.id;
/** Data layers sit below the 3D buildings and the labels. */
const beforeData = (map: MLMap) => (map.getLayer('building-3d') ? 'building-3d' : firstSymbol(map));

/* ---- icons --------------------------------------------------------------- */
const ICON_PATHS: Record<string, string> = {
  townhall: 'M4 20h16M5 10h14M12 4l8 5H4z M7 10v8M12 10v8M17 10v8',
  office: 'M5 20V5h10v15M15 9h4v11M8 8h1M11 8h1M8 12h1M11 12h1M8 16h1M11 16h1',
  work: 'M4 8h16v11H4z M9 8V5h6v3 M4 13h16',
  library: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4z M5 17a3 3 0 0 1 3-3h11',
  pool: 'M3 16c2 0 2-1.5 4.5-1.5S9.5 16 12 16s2-1.5 4.5-1.5S19 16 21 16 M3 20c2 0 2-1.5 4.5-1.5S9.5 20 12 20s2-1.5 4.5-1.5S19 20 21 20 M8 13V6a2 2 0 0 1 4 0 M16 13V5',
  ggd: 'M12 6v12M6 12h12',
  dropoff: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 11v6M14 11v6',
};
const ICON_TEXT: Record<string, string> = { garage: 'P', toilet: 'WC', hospital: 'H' };

function drawIcon(cat: string, color: string) {
  const r = 2; // pixel ratio
  const size = 30;
  const c = document.createElement('canvas');
  c.width = c.height = size * r;
  const g = c.getContext('2d')!;
  g.scale(r, r);
  const m = size / 2;
  // soft shadow
  g.beginPath();
  g.arc(m, m + 1.2, m - 2.2, 0, Math.PI * 2);
  g.fillStyle = 'rgba(20,20,20,0.22)';
  g.fill();
  g.beginPath();
  g.arc(m, m, m - 2.5, 0, Math.PI * 2);
  g.fillStyle = '#ffffff';
  g.fill();
  g.beginPath();
  g.arc(m, m, m - 4.5, 0, Math.PI * 2);
  g.fillStyle = color;
  g.fill();
  g.strokeStyle = '#ffffff';
  g.fillStyle = '#ffffff';
  if (ICON_TEXT[cat]) {
    const t = ICON_TEXT[cat];
    g.font = `700 ${t.length > 1 ? size * 0.3 : size * 0.42}px Inter, system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(t, m, m + 0.5);
  } else if (ICON_PATHS[cat]) {
    const s = (size - 13) / 24;
    g.save();
    g.translate(m - 12 * s, m - 12 * s);
    g.scale(s, s);
    g.lineWidth = 2.2;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.stroke(new Path2D(ICON_PATHS[cat]));
    g.restore();
  }
  return { width: size * r, height: size * r, data: new Uint8Array(g.getImageData(0, 0, size * r, size * r).data.buffer) };
}

function hatch(color: string) {
  const s = 12;
  const c = document.createElement('canvas');
  c.width = c.height = s * 2;
  const g = c.getContext('2d')!;
  g.scale(2, 2);
  g.strokeStyle = color;
  g.globalAlpha = 0.55;
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(-2, s + 2);
  g.lineTo(s + 2, -2);
  g.moveTo(-2, 2);
  g.lineTo(2, -2);
  g.moveTo(s - 2, s + 2);
  g.lineTo(s + 2, s - 2);
  g.stroke();
  return { width: s * 2, height: s * 2, data: new Uint8Array(g.getImageData(0, 0, s * 2, s * 2).data.buffer) };
}

export function addIcons(map: MLMap) {
  LAYERS.filter((l) => l.kind === 'place').forEach((l) => {
    const cat = l.filter![1];
    if (!map.hasImage(`pl-${cat}`)) map.addImage(`pl-${cat}`, drawIcon(cat, l.color), { pixelRatio: 2 });
  });
  [['hatch-national', '#a0522d'], ['hatch-municipal', '#c98a5a'], ['hatch-red', '#c0392b'], ['hatch-purple', '#6d4fa3']].forEach(([id, c]) => {
    if (!map.hasImage(id)) map.addImage(id, hatch(c), { pixelRatio: 2 });
  });
}

/* ---- data preparation ----------------------------------------------------- */
export function litho(legend?: string): string {
  if (!legend) return 'fill';
  const first = legend.split(/ op /i)[0];
  if (/Den Haag|Zandvoort|strand/.test(first)) return 'dune';
  if (/Hollandveen/.test(first)) return 'peat';
  if (/Wormer|Gantel/.test(first)) return 'sandyclay';
  if (/Voorburg|Rijswijk/.test(first)) return 'sand';
  if (/Walcheren|Ypenburg|Echteld/.test(first)) return 'clay';
  return 'sand';
}

/** The features of one catalogue layer (filtered from a shared file when needed). */
export async function layerData(def: LayerDef): Promise<Collection> {
  const c = await loadLayer(def.file);
  let feats = c.features;
  if (def.filter) feats = feats.filter((f) => (f.properties as Record<string, unknown>)[def.filter![0]] === def.filter![1]);
  if (def.id === 'geology') feats = feats.map((f) => ({ ...f, properties: { ...f.properties, litho: litho((f.properties as { legend?: string }).legend) } }));
  return { type: 'FeatureCollection', features: feats };
}

/* ---- styling per layer ----------------------------------------------------- */
const C = (e: unknown) => e as ExpressionSpecification;

function fillColor(def: LayerDef): string | ExpressionSpecification {
  switch (def.id) {
    case 'parking-norms':
      return C(['match', ['get', 'zone'], 'A', '#7a6bb0', 'B', '#a597d6', '#cfc6ee']);
    case 'waste-areas':
      return C(['match', ['get', 'bulky'], 'Monday', '#c9a66b', 'Tuesday', '#9ab87a', 'Wednesday', '#7fb3c8', 'Thursday', '#c48da8', '#b0a07a']);
    case 'dog-areas':
      return C(['match', ['get', 'kind'], 'honden het hele jaar door los', '#4a8f56', 'strand honden beperkt toegestaan', '#d9a23a', '#b5523b']);
    case 'geology':
      return C(['match', ['get', 'litho'], 'dune', '#e9cf7d', 'sand', '#e3bf5b', 'clay', '#8fae6a', 'sandyclay', '#a4b46a', 'peat', '#8a6243', '#cfcac0']);
    case 'cityscapes':
      return C(['match', ['get', 'kind'], 'National', '#a0522d', '#c98a5a']);
    case 'trees':
      return C(['match', ['get', 'status'], 'Planned', '#8cc084', 'Bottleneck', '#d9822b', '#1f6b2f']);
    default:
      return def.color;
  }
}

const FILL_OPACITY: Record<string, number> = { geology: 0.5, trees: 0.72, 'dog-areas': 0.42, green: 0.32, neighbourhoods: 0, districts: 0.03, 'waste-areas': 0.3, 'parking-norms': 0.3, archaeology: 0.22, 'environmental-zone': 0.14 };

const LABEL: Record<string, { field: ExpressionSpecification; minzoom: number; maxzoom?: number }> = {
  districts: { field: C(['upcase', ['get', 'name']]), minzoom: 10, maxzoom: 13 },
  neighbourhoods: { field: C(['get', 'name']), minzoom: 13 },
  'waste-areas': { field: C(['concat', 'Bulky waste · ', ['get', 'bulky']]), minzoom: 10.5 },
  'parking-norms': { field: C(['concat', 'Area ', ['get', 'zone'], ' · ', ['get', 'norm']]), minzoom: 10.5 },
  'parking-permit': { field: C(['get', 'code']), minzoom: 13 },
  'parking-paid': { field: C(['get', 'code']), minzoom: 13.5 },
  fireworks: { field: C(['literal', 'No fireworks']), minzoom: 13 },
  camera: { field: C(['literal', 'Cameras']), minzoom: 14 },
};

/** Every MapLibre layer id that belongs to one catalogue layer. */
export function mlIds(def: LayerDef) {
  if (def.kind === 'fill') return [`${def.id}-fill`, `${def.id}-line`, `${def.id}-label`];
  if (def.kind === 'place') return [`${def.id}-sym`];
  if (isClustered(def)) return [`${def.id}-cluster`, `${def.id}-count`, `${def.id}-pt`];
  return [`${def.id}-pt`];
}
/** The layers that react to hover and click. */
export function hitIds(def: LayerDef) {
  if (def.kind === 'fill') return [`${def.id}-fill`];
  if (def.kind === 'place') return [`${def.id}-sym`];
  if (isClustered(def)) return [`${def.id}-pt`, `${def.id}-cluster`];
  return [`${def.id}-pt`];
}
const isClustered = (def: LayerDef) => def.group === 'permits';

const pending = new Map<MLMap, Map<string, Promise<void>>>();

/** Add a catalogue layer (once) and set its visibility. */
export async function showLayer(map: MLMap, id: string, visible: boolean) {
  const def = layerById(id);
  if (!def) return;
  if (!map.getSource(`d-${id}`)) {
    if (!visible) return;
    let m = pending.get(map);
    if (!m) pending.set(map, (m = new Map()));
    if (!m.has(id)) m.set(id, addData(map, def));
    await m.get(id);
  }
  mlIds(def).forEach((l) => map.getLayer(l) && map.setLayoutProperty(l, 'visibility', visible ? 'visible' : 'none'));
}

async function addData(map: MLMap, def: LayerDef) {
  const data = await layerData(def);
  if (map.getSource(`d-${def.id}`)) return;
  const before = beforeData(map);
  const src = `d-${def.id}`;
  const clustered = isClustered(def);
  map.addSource(src, { type: 'geojson', data: data as GeoJSON.FeatureCollection, generateId: true, ...(clustered ? { cluster: true, clusterRadius: 42, clusterMaxZoom: 15 } : {}) });
  const vis = 'visible' as const;
  const hover = (a: number, b: number) => C(['case', ['boolean', ['feature-state', 'hover'], false], b, a]);

  if (def.kind === 'fill') {
    const op = FILL_OPACITY[def.id] ?? 0.2;
    const pattern = def.id === 'cityscapes' ? C(['match', ['get', 'kind'], 'National', 'hatch-national', 'hatch-municipal']) : def.id === 'fireworks' ? 'hatch-red' : def.id === 'camera' ? 'hatch-purple' : null;
    if (pattern) {
      map.addLayer({ id: `${def.id}-fill`, type: 'fill', source: src, layout: { visibility: vis }, paint: { 'fill-pattern': pattern as ExpressionSpecification, 'fill-opacity': hover(0.9, 1) } }, before);
    } else {
      map.addLayer({ id: `${def.id}-fill`, type: 'fill', source: src, layout: { visibility: vis }, paint: { 'fill-color': fillColor(def), 'fill-opacity': hover(op, Math.min(0.85, op + 0.14)) } }, before);
    }
    const thin = def.id === 'neighbourhoods' || def.id === 'dog-areas' || def.id === 'geology';
    map.addLayer(
      {
        id: `${def.id}-line`,
        type: 'line',
        source: src,
        layout: { visibility: vis, 'line-join': 'round' },
        paint: {
          'line-color': def.id === 'geology' ? 'rgba(90,70,40,0.35)' : fillColor(def),
          'line-width': def.id === 'districts' ? 2.2 : thin ? C(['interpolate', ['linear'], ['zoom'], 11, 0.4, 16, 1.2]) : C(['interpolate', ['linear'], ['zoom'], 10, 1, 16, 2.2]),
          'line-opacity': def.id === 'neighbourhoods' ? 0.55 : 0.9,
          ...(def.id === 'neighbourhoods' ? { 'line-dasharray': [3, 2] } : {}),
        },
      },
      before,
    );
    const lab = LABEL[def.id];
    if (lab) {
      map.addLayer({
        id: `${def.id}-label`,
        type: 'symbol',
        source: src,
        minzoom: lab.minzoom,
        ...(lab.maxzoom ? { maxzoom: lab.maxzoom } : {}),
        layout: { visibility: vis, 'text-field': lab.field, 'text-font': ['Noto Sans Bold'], 'text-size': def.id === 'districts' ? 13 : 11, 'text-letter-spacing': def.id === 'districts' ? 0.1 : 0.02, 'text-max-width': 9, 'symbol-placement': 'point' },
        paint: { 'text-color': def.id === 'districts' || def.id === 'neighbourhoods' ? '#1f4527' : '#3d3a35', 'text-halo-color': 'rgba(255,255,255,0.92)', 'text-halo-width': 1.6 },
      });
    }
  } else if (def.kind === 'place') {
    const cat = def.filter![1];
    map.addLayer({
      id: `${def.id}-sym`,
      type: 'symbol',
      source: src,
      layout: {
        visibility: vis,
        'icon-image': `pl-${cat}`,
        'icon-allow-overlap': true,
        'icon-size': C(['interpolate', ['linear'], ['zoom'], 10, 0.72, 14, 1]),
        'text-field': C(['step', ['zoom'], '', 13.5, ['get', 'name']]),
        'text-font': ['Noto Sans Bold'],
        'text-size': 11,
        'text-offset': [0, 1.35],
        'text-anchor': 'top',
        'text-optional': true,
        'text-max-width': 10,
        'symbol-sort-key': cat === 'townhall' ? 0 : cat === 'toilet' ? 5 : 2,
      },
      paint: { 'text-color': def.color, 'text-halo-color': '#ffffff', 'text-halo-width': 1.6, 'icon-opacity': ['interpolate', ['linear'], ['zoom'], 9.5, 0.85, 12, 1] },
    });
  } else {
    const color: string | ExpressionSpecification =
      def.id === 'wells'
        ? C(['step', ['coalesce', ['get', 'depth'], 1.5], '#1d5f99', 1, '#4a90c8', 2, '#a9cbe6'])
        : def.id === 'monuments'
          ? C(['match', ['get', 'kind'], 'National monument', '#7b4a2a', '#c98a5a'])
          : def.color;
    if (clustered) {
      map.addLayer({
        id: `${def.id}-cluster`,
        type: 'circle',
        source: src,
        filter: ['has', 'point_count'],
        layout: { visibility: vis },
        paint: {
          'circle-color': def.color,
          'circle-opacity': 0.82,
          'circle-radius': C(['step', ['get', 'point_count'], 12, 20, 16, 100, 21, 400, 27]),
          'circle-stroke-color': '#ffffff',
          'circle-stroke-width': 2,
        },
      }, before);
      map.addLayer({
        id: `${def.id}-count`,
        type: 'symbol',
        source: src,
        filter: ['has', 'point_count'],
        layout: { visibility: vis, 'text-field': C(['get', 'point_count_abbreviated']), 'text-font': ['Noto Sans Bold'], 'text-size': 11, 'text-allow-overlap': true },
        paint: { 'text-color': '#ffffff' },
      });
    }
    map.addLayer(
      {
        id: `${def.id}-pt`,
        type: 'circle',
        source: src,
        ...(clustered ? { filter: ['!', ['has', 'point_count']] } : {}),
        layout: { visibility: vis },
        paint: {
          'circle-color': color,
          'circle-radius': C(['interpolate', ['linear'], ['zoom'], 10, def.id === 'wells' ? 1.6 : 2.5, 14, def.id === 'wells' ? 3.5 : 5, 18, 8]),
          'circle-stroke-color': '#ffffff',
          'circle-stroke-width': C(['interpolate', ['linear'], ['zoom'], 11, 0.4, 15, 1.4]),
          'circle-opacity': hover(0.9, 1),
          'circle-stroke-opacity': 0.9,
        },
      },
      before,
    );
  }
}

/* ---- selection outline ------------------------------------------------------ */
export function ensureSelection(map: MLMap) {
  if (map.getSource('sel')) return;
  map.addSource('sel', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'sel-fill', type: 'fill', source: 'sel', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': '#ffd500', 'fill-opacity': 0.12 } }, firstSymbol(map));
  map.addLayer({ id: 'sel-case', type: 'line', source: 'sel', filter: ['!=', ['geometry-type'], 'Point'], paint: { 'line-color': '#141414', 'line-width': 4.5, 'line-opacity': 0.75 } }, firstSymbol(map));
  map.addLayer({ id: 'sel-line', type: 'line', source: 'sel', filter: ['!=', ['geometry-type'], 'Point'], paint: { 'line-color': '#ffd500', 'line-width': 2.5 } }, firstSymbol(map));
  map.addLayer({ id: 'sel-pt', type: 'circle', source: 'sel', filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-radius': 17, 'circle-color': 'rgba(255,213,0,0.18)', 'circle-stroke-color': '#ffd500', 'circle-stroke-width': 3 } });
}

export function setSelection(map: MLMap, f: GeoJSON.Feature | null) {
  ensureSelection(map);
  (map.getSource('sel') as GeoJSONSource).setData({ type: 'FeatureCollection', features: f ? [f] : [] });
}

/* ---- what a feature says --------------------------------------------------- */
export function defOfMl(layerId: string) {
  return layerById(layerId.replace(/-(fill|line|label|sym|pt|cluster|count)$/, ''));
}

const DOG: Record<string, string> = {
  'verboden voor honden': 'No dogs allowed',
  'honden het hele jaar door los': 'Dogs may run off the lead all year',
  'strand honden beperkt toegestaan': 'Beach: dogs allowed at set times',
  'strand verboden voor honden': 'Beach: no dogs',
};

export function featureTitle(def: LayerDef, p: Record<string, unknown>): string {
  const s = (k: string) => (p[k] === undefined || p[k] === null ? '' : String(p[k]));
  switch (def.id) {
    case 'parking-permit':
    case 'parking-paid':
      return `${s('code')} · ${s('name').split(' - ')[0]}`;
    case 'waste-areas':
      return `${s('name')} · bulky waste on ${s('bulky')}`;
    case 'dog-areas':
      return DOG[s('kind')] ?? s('kind');
    case 'geology':
      return describeUnit(s('legend'));
    case 'wells':
      return `Groundwater well ${s('id')}${p.street ? ' · ' + s('street') : ''}`;
    case 'monuments':
      return `${s('kind')}${p.nr ? ' ' + s('nr') : ''}`;
    case 'trees':
      return `Protected trees · ${s('street') || s('buurt')}`;
    case 'night':
    case 'business':
    case 'horeca':
      return `${s('label')}${p.address ? ' · ' + s('address') : ''}`;
    case 'parking-norms':
      return `Parking norm area ${s('zone')} · ${s('norm')}`;
    default:
      return s('name') || def.label;
  }
}

export function featureRows(def: LayerDef, p: Record<string, unknown>): [string, string][] {
  const rows: [string, string][] = [];
  const add = (label: string, v: unknown) => {
    if (v !== undefined && v !== null && v !== '') rows.push([label, String(v)]);
  };
  switch (def.id) {
    case 'parking-permit':
    case 'parking-paid':
      add('Area', p.code);
      add('Streets', p.name);
      add('Hours', p.hours);
      break;
    case 'waste-areas':
      add('Bulky waste pickup day', p.bulky);
      add('Residual waste', p.residual);
      add('District', p.district);
      break;
    case 'parking-norms':
      add('Norm', p.norm);
      add('District', p.district);
      break;
    case 'dog-areas':
      add('Rule', DOG[String(p.kind)] ?? p.kind);
      add('Place', p.name);
      add('Street', p.street);
      break;
    case 'geology':
      add('Top layers', describeUnit(String(p.legend ?? '')));
      add('Geological unit', p.unit);
      add('Legend (original)', p.legend);
      break;
    case 'wells':
      add('Street', p.street);
      add('Average level', `${Number(p.gw).toFixed(2)} m NAP`);
      add('Lowest – highest', `${Number(p.low).toFixed(2)} to ${Number(p.high).toFixed(2)} m NAP`);
      if (p.depth !== undefined) add('Below street', `${Number(p.depth).toFixed(1)} m`);
      add('Measurements', p.n);
      add('Last measured', p.last);
      break;
    case 'monuments':
      add('Kind', p.kind);
      add('Number', p.nr);
      add('Name', p.name);
      break;
    case 'trees':
      add('Street', p.street);
      add('Neighbourhood', p.buurt);
      add('Status', p.status);
      break;
    case 'night':
    case 'business':
    case 'horeca':
      add('Permit', p.detail);
      add('Address', p.address);
      add('Details', p.name);
      add('Granted', p.date);
      add('Number', p.nr);
      break;
    case 'neighbourhoods':
      add('Area (wijk)', p.wijk);
      add('District', p.district);
      break;
    case 'camera':
      add('Neighbourhood', p.buurt);
      add('Since', p.since);
      break;
    case 'fireworks':
      add('Neighbourhood', p.buurt);
      break;
    case 'cityscapes':
    case 'green':
    case 'archaeology':
      add('Kind', p.kind);
      break;
    default:
      if (def.kind === 'place') {
        add('Address', p.address);
        add('Opening hours', p.hours);
        if (p.wheelchair) add('Wheelchair access', p.wheelchair === 'ja' || p.wheelchair === 'yes' ? 'Yes' : p.wheelchair === 'nee' || p.wheelchair === 'no' ? 'No' : p.wheelchair);
        add('Neighbourhood', p.buurt);
        add('District', p.district);
      }
  }
  return rows;
}

export function toGeo(f: MapGeoJSONFeature | Feature): GeoJSON.Feature {
  return { type: 'Feature', properties: {}, geometry: f.geometry as GeoJSON.Geometry };
}

export { LITHO };
