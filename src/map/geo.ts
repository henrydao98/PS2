/* Loading the open-data layers and answering "what applies at this point?". */

export type LngLat = [number, number];
type Ring = LngLat[];
type PolyCoords = Ring[];

export interface Feature<P = Record<string, unknown>> {
  type: 'Feature';
  id?: number | string;
  geometry: { type: 'Point'; coordinates: LngLat } | { type: 'Polygon'; coordinates: PolyCoords } | { type: 'MultiPolygon'; coordinates: PolyCoords[] } | { type: 'LineString'; coordinates: LngLat[] };
  properties: P;
}
export interface Collection<P = Record<string, unknown>> {
  type: 'FeatureCollection';
  features: Feature<P>[];
}

const cache = new Map<string, Promise<Collection>>();

export function loadLayer<P = Record<string, unknown>>(file: string): Promise<Collection<P>> {
  if (!cache.has(file)) {
    const p = fetch(`/data/geo/${file}.json`).then((r) => {
      if (!r.ok) throw new Error(`Could not load ${file}`);
      return r.json() as Promise<Collection>;
    });
    p.catch(() => cache.delete(file));
    cache.set(file, p);
  }
  return cache.get(file)! as Promise<Collection<P>>;
}

/* ---- geometry ---------------------------------------------------------- */
function inRing(pt: LngLat, ring: Ring) {
  const [x, y] = pt;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function polys(f: Feature): PolyCoords[] {
  const g = f.geometry;
  if (g.type === 'Polygon') return [g.coordinates];
  if (g.type === 'MultiPolygon') return g.coordinates;
  return [];
}

export function contains(f: Feature, pt: LngLat) {
  return polys(f).some((p) => inRing(pt, p[0]) && !p.slice(1).some((h) => inRing(pt, h)));
}

const K = Math.cos((52.08 * Math.PI) / 180);
/** Distance in metres (good enough inside one city). */
export function meters(a: LngLat, b: LngLat) {
  return Math.hypot((a[0] - b[0]) * 111320 * K, (a[1] - b[1]) * 110540);
}

function segDist(p: LngLat, a: LngLat, b: LngLat) {
  const ax = a[0] * K, ay = a[1], bx = b[0] * K, by = b[1], px = p[0] * K, py = p[1];
  const dx = bx - ax, dy = by - ay;
  const t = dx || dy ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy)) * 110540;
}

/** Metres from a point to a polygon (0 inside). */
export function distToPolygon(f: Feature, pt: LngLat) {
  if (contains(f, pt)) return 0;
  let best = Infinity;
  for (const p of polys(f)) for (const ring of p) for (let i = 1; i < ring.length; i++) best = Math.min(best, segDist(pt, ring[i - 1], ring[i]));
  return best;
}

export function featureCenter(f: Feature): LngLat {
  const g = f.geometry;
  if (g.type === 'Point') return g.coordinates;
  const ring = polys(f).map((p) => p[0]).sort((a, b) => b.length - a.length)[0] ?? [];
  let x = 0, y = 0;
  ring.forEach((c) => ((x += c[0]), (y += c[1])));
  return [x / ring.length, y / ring.length];
}

export function bbox(f: Feature): [LngLat, LngLat] {
  const pts: LngLat[] = f.geometry.type === 'Point' ? [f.geometry.coordinates] : f.geometry.type === 'LineString' ? f.geometry.coordinates : polys(f).flatMap((p) => p[0]);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  pts.forEach(([x, y]) => ((minX = Math.min(minX, x)), (minY = Math.min(minY, y)), (maxX = Math.max(maxX, x)), (maxY = Math.max(maxY, y))));
  return [[minX, minY], [maxX, maxY]];
}

export const fmtDist = (m: number) => (m < 950 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace('.0', '')} km`);

/* ---- address search (PDOK Locatieserver, open, no key) -------------------- */
export interface AddressHit { id: string; label: string; type: string }

export async function suggestAddress(q: string, signal?: AbortSignal): Promise<AddressHit[]> {
  if (q.trim().length < 3) return [];
  const url = `https://api.pdok.nl/bzk/locatieserver/search/v3_1/suggest?q=${encodeURIComponent(q)}&fq=gemeentenaam:%22's-Gravenhage%22&fq=type:(adres OR weg OR postcode)&rows=6`;
  const r = await fetch(url, { signal });
  const j = await r.json();
  return (j.response?.docs ?? []).map((d: { id: string; weergavenaam: string; type: string }) => ({ id: d.id, label: d.weergavenaam.replace(/,? *'s-Gravenhage$/, ''), type: d.type }));
}

export async function lookupAddress(id: string): Promise<LngLat | null> {
  const r = await fetch(`https://api.pdok.nl/bzk/locatieserver/search/v3_1/lookup?id=${encodeURIComponent(id)}&fl=centroide_ll`);
  const j = await r.json();
  const wkt: string | undefined = j.response?.docs?.[0]?.centroide_ll;
  const m = wkt?.match(/POINT\(([\d.]+) ([\d.]+)\)/);
  return m ? [parseFloat(m[1]), parseFloat(m[2])] : null;
}

/** Nearest address to a point (PDOK reverse geocoder). */
export async function reverseGeocode(pt: LngLat): Promise<string | null> {
  try {
    const r = await fetch(`https://api.pdok.nl/bzk/locatieserver/search/v3_1/reverse?lat=${pt[1]}&lon=${pt[0]}&rows=1&type=adres`);
    const j = await r.json();
    const d = j.response?.docs?.[0];
    if (!d || d.afstand > 60) return null;
    return String(d.weergavenaam).replace(/,? *'s-Gravenhage$/, '');
  } catch {
    return null;
  }
}

/* Addresses used in the demo scripts work without the address service, so a demo never depends on the network. */
const KNOWN: Record<string, { label: string; at: LngLat }> = {
  'statenlaan 84': { label: 'Statenlaan 84', at: [4.27399, 52.09337] },
  'voorbeeldstraat 1': { label: 'Statenlaan 84', at: [4.27399, 52.09337] },
};

/** A demo address, written in any common way: "Statenlaan 84, Den Haag", "statenlaan 84 2582GS". */
export function knownAddress(q: string) {
  const k = q
    .toLowerCase()
    .replace(/[,.]/g, ' ')
    .replace(/\b(den haag|'?s-gravenhage|the hague)\b/g, ' ')
    .replace(/\b\d{4}\s?[a-z]{2}\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return KNOWN[k] ?? KNOWN[k.replace(/, .*$/, '')] ?? null;
}

/** Geocode free text to the best Den Haag match. */
export async function geocode(q: string): Promise<{ label: string; at: LngLat } | null> {
  const known = knownAddress(q);
  if (known) return known;
  const hits = await suggestAddress(q);
  if (!hits.length) return null;
  const at = await lookupAddress(hits[0].id);
  return at ? { label: hits[0].label, at } : null;
}

/* ---- groundwater: inverse distance weighting over the municipal wells --- */
export interface WellProps { id: string; street?: string; gw: number; low: number; high: number; n: number; last: string; lastGw: number; surface?: number; depth?: number }

export async function groundwaterAt(pt: LngLat) {
  const wells = await loadLayer<WellProps>('wells');
  const near = wells.features
    .map((f) => ({ f, d: meters(pt, f.geometry.coordinates as LngLat) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, 8);
  let wg = 0, ws = 0, gw = 0, surf = 0, wsurf = 0;
  near.forEach(({ f, d }) => {
    const w = 1 / Math.max(d, 15) ** 2;
    gw += w * f.properties.gw;
    wg += w;
    if (f.properties.surface !== undefined) {
      surf += w * f.properties.surface;
      wsurf += w;
    }
    ws += w;
  });
  const level = gw / wg;
  const surface = wsurf ? surf / wsurf : level + 1.2;
  return {
    level: Math.round(level * 100) / 100,
    surface: Math.round(surface * 100) / 100,
    depth: Math.max(0.2, Math.round((surface - level) * 100) / 100),
    nearest: near[0] ? { ...near[0].f.properties, dist: near[0].d } : null,
    used: near.length,
    weight: ws,
  };
}

/* ---- "What applies here" ---------------------------------------------- */
export interface ReportRow {
  id: string;
  group: 'area' | 'rules' | 'heritage' | 'soil' | 'nearby';
  label: string;
  value: string;
  sub?: string;
  layer?: string;
  demo?: boolean;
  ok?: boolean; // true = good news / no restriction
  link?: { label: string; to: string };
}

const pointIn = <P,>(c: Collection<P>, pt: LngLat) => c.features.find((f) => contains(f as Feature, pt)) as Feature<P> | undefined;

export async function reportAt(pt: LngLat): Promise<ReportRow[]> {
  const [nb, pp, paid, norms, waste, fire, cam, env, cs, arch, green, trees, geo, places, mons] = await Promise.all([
    loadLayer<{ name: string; wijk: string; district: string }>('neighbourhoods'),
    loadLayer<{ code: string; name: string; hours?: string }>('parking-permit'),
    loadLayer<{ code: string; name: string; hours?: string }>('parking-paid'),
    loadLayer<{ name: string; norm: string; zone: string }>('parking-norms'),
    loadLayer<{ bulky: string; residual: string; name: string }>('waste-areas'),
    loadLayer<{ name: string }>('fireworks'),
    loadLayer<{ name: string }>('camera'),
    loadLayer<{ name: string }>('environmental-zone'),
    loadLayer<{ name: string; kind: string }>('cityscapes'),
    loadLayer<{ kind: string }>('archaeology'),
    loadLayer<{ name?: string; kind?: string }>('green'),
    loadLayer<{ street?: string; status?: string }>('trees'),
    loadLayer<{ unit: string; legend: string }>('geology'),
    loadLayer<{ cat: string; name: string; address?: string }>('places'),
    loadLayer<{ kind: string; nr?: string; name?: string }>('monuments'),
  ]);
  const rows: ReportRow[] = [];
  const b = pointIn(nb, pt);
  if (!b) {
    rows.push({ id: 'outside', group: 'area', label: 'Municipality', value: 'Outside Den Haag', sub: 'Rules of the neighbouring municipality apply.' });
    return rows;
  }
  rows.push({ id: 'nb', group: 'area', label: 'Neighbourhood', value: b.properties.name, sub: `${b.properties.wijk} · district ${b.properties.district}`, layer: 'neighbourhoods' });

  const p1 = pointIn(pp, pt);
  rows.push(
    p1
      ? { id: 'pp', group: 'rules', label: 'Parking permit area', value: `${p1.properties.code} · ${p1.properties.name}`, sub: p1.properties.hours, layer: 'parking-permit', link: { label: 'Parking permit', to: '/search?q=parking%20permit' } }
      : { id: 'pp', group: 'rules', label: 'Parking permit area', value: 'Not in a permit area', sub: 'Free parking for residents', ok: true, layer: 'parking-permit' },
  );
  const p2 = pointIn(paid, pt);
  if (p2) rows.push({ id: 'paid', group: 'rules', label: 'Paid parking for visitors', value: `${p2.properties.code} · ${p2.properties.name}`, sub: p2.properties.hours, layer: 'parking-paid' });
  const n = pointIn(norms, pt);
  if (n) rows.push({ id: 'norm', group: 'rules', label: 'Parking norm', value: n.properties.zone + ' · ' + n.properties.norm, layer: 'parking-norms', demo: true });
  const w = pointIn(waste, pt);
  if (w) rows.push({ id: 'waste', group: 'rules', label: 'Bulky waste pickup day', value: w.properties.bulky, sub: w.properties.residual, layer: 'waste-areas', demo: true, link: { label: 'Book a pickup', to: '/result/bulky-pickup' } });
  rows.push(pointIn(env, pt) ? { id: 'env', group: 'rules', label: 'Environmental zone', value: 'Inside the zone', sub: 'Older diesel vehicles not allowed', layer: 'environmental-zone' } : { id: 'env', group: 'rules', label: 'Environmental zone', value: 'Outside', ok: true, layer: 'environmental-zone' });
  rows.push(pointIn(fire, pt) ? { id: 'fire', group: 'rules', label: 'Fireworks', value: 'Fireworks-free zone', layer: 'fireworks', demo: true } : { id: 'fire', group: 'rules', label: 'Fireworks', value: 'Not a fireworks-free zone', ok: true, layer: 'fireworks', demo: true });
  if (pointIn(cam, pt)) rows.push({ id: 'cam', group: 'rules', label: 'Camera surveillance', value: 'Yes, municipal cameras', layer: 'camera', demo: true });

  const c = pointIn(cs, pt);
  rows.push(c ? { id: 'cs', group: 'heritage', label: 'Protected cityscape', value: c.properties.name.replace('Protected cityscape ', ''), sub: `${c.properties.kind} · stricter rules for building and trees`, layer: 'cityscapes' } : { id: 'cs', group: 'heritage', label: 'Protected cityscape', value: 'No', ok: true, layer: 'cityscapes' });
  const nearMon = mons.features.filter((f) => meters(pt, f.geometry.coordinates as LngLat) < 60);
  if (nearMon.length) rows.push({ id: 'mon', group: 'heritage', label: 'Monuments within 60 m', value: String(nearMon.length), sub: nearMon.slice(0, 2).map((m) => `${m.properties.kind} ${m.properties.nr ?? ''}`.trim()).join(' · '), layer: 'monuments' });
  const a = pointIn(arch, pt);
  rows.push(a ? { id: 'arch', group: 'heritage', label: 'Archaeology', value: a.properties.kind, sub: 'Research needed before digging deeper than 50 cm', layer: 'archaeology' } : { id: 'arch', group: 'heritage', label: 'Archaeology', value: 'No known value', ok: true, layer: 'archaeology' });
  const g = pointIn(green, pt);
  if (g) rows.push({ id: 'green', group: 'heritage', label: 'Urban green network', value: g.properties.name ?? 'Green area', sub: 'Trees protected from 10 cm', layer: 'green' });
  const t = trees.features.map((f) => ({ f, d: distToPolygon(f as Feature, pt) })).filter((x) => x.d < 80).sort((x, y) => x.d - y.d);
  rows.push(
    t.length
      ? { id: 'trees', group: 'heritage', label: 'Protected trees nearby', value: `${t.length} tree row${t.length > 1 ? 's' : ''} within 80 m`, sub: t[0].f.properties.street ? `Closest: ${t[0].f.properties.street}, ${fmtDist(t[0].d)}` : undefined, layer: 'trees', link: { label: 'Cutting down a tree', to: '/search?q=chop%20down%20a%20tree%20in%20my%20garden' } }
      : { id: 'trees', group: 'heritage', label: 'Protected trees nearby', value: 'None within 80 m', ok: true, layer: 'trees' },
  );

  const unit = pointIn(geo, pt);
  const gw = await groundwaterAt(pt);
  rows.push({ id: 'soil', group: 'soil', label: 'Soil', value: unit ? describeUnit(unit.properties.legend) : 'Built-up area, not mapped', sub: unit ? `Geological unit ${unit.properties.unit}` : undefined, layer: 'geology' });
  rows.push({ id: 'gw', group: 'soil', label: 'Groundwater', value: `about ${gw.depth.toFixed(1).replace('.', ',')} m below street`, sub: `${gw.level.toFixed(2)} m NAP · street ${gw.surface.toFixed(2)} m NAP · from ${gw.used} wells`, layer: 'wells' });

  const near = (cat: string) =>
    places.features
      .filter((f) => f.properties.cat === cat)
      .map((f) => ({ f, d: meters(pt, f.geometry.coordinates as LngLat) }))
      .sort((x, y) => x.d - y.d)[0];
  const NEAR: [string, string][] = [
    ['office', 'District office'],
    ['library', 'Library'],
    ['dropoff', 'Waste drop-off point'],
    ['pool', 'Swimming pool'],
    ['toilet', 'Public toilet'],
    ['hospital', 'Hospital'],
  ];
  NEAR.forEach(([cat, label]) => {
    const x = near(cat);
    if (x) rows.push({ id: `near-${cat}`, group: 'nearby', label, value: x.f.properties.name, sub: fmtDist(x.d), layer: cat });
  });
  return rows;
}

/* ---- geology legend → plain words ------------------------------------- */
const UNIT_WORDS: [RegExp, string][] = [
  [/Den Haag/, 'dune sand'],
  [/Zandvoort/, 'beach sand'],
  [/Walcheren/, 'clay'],
  [/Hollandveen/, 'peat'],
  [/Wormer/, 'clay and sand'],
  [/Ypenburg/, 'tidal clay'],
  [/Voorburg/, 'old beach-ridge sand'],
  [/Rijswijk/, 'old beach-ridge sand'],
  [/Gantel/, 'stream deposits'],
  [/Echteld/, 'river clay'],
];

export function describeUnit(legend: string) {
  const parts = legend.split(/ op /i).map((p) => {
    const hit = UNIT_WORDS.find(([re]) => re.test(p));
    return hit ? hit[1] : null;
  });
  const words = parts.filter((p, i) => p && parts.indexOf(p) === i) as string[];
  if (!words.length) return 'Sand and clay';
  const s = words.slice(0, 3).join(' on ');
  return s[0].toUpperCase() + s.slice(1);
}

/* ---- the caller's address, remembered for the rest of the call -------------------------------
   Typed once (in a question, a map answer or the address check), it fills in on the next answer
   that needs it. Kept in this browser tab only, for 30 minutes. */
const CALLER_KEY = 'dejavu.caller.v1';
const CALLER_TTL = 30 * 60 * 1000;
export type CallerAt = { label: string; at: LngLat };

export function readCaller(): CallerAt | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(CALLER_KEY) || 'null') as (CallerAt & { t: number }) | null;
    return v && Date.now() - v.t < CALLER_TTL && Array.isArray(v.at) ? { label: v.label, at: v.at } : null;
  } catch {
    return null;
  }
}

export function writeCaller(c: CallerAt | null) {
  try {
    if (c) sessionStorage.setItem(CALLER_KEY, JSON.stringify({ ...c, t: Date.now() }));
    else sessionStorage.removeItem(CALLER_KEY);
  } catch {
    /* private mode */
  }
}
