/* Which map layers belong to a set of search results, and which place in Den Haag a query names.
   Kept apart from the map code, so the results page can decide on a map without loading MapLibre. */

import type { Doc } from '../data/content';
import { TOPIC_INFO } from '../data/content';
import { contains, featureCenter, loadLayer, type Feature, type LngLat } from './geo';

/** Layers that answer the "where" part of a topic. */
export const TOPIC_LAYERS: Record<string, string[]> = {
  Waste: ['dropoff', 'waste-areas'],
  'Bulky waste': ['dropoff', 'waste-areas'],
  'Household waste': ['waste-areas'],
  'Garden waste': ['dropoff', 'waste-areas'],
  'Hazardous waste': ['dropoff'],
  'Drop-off points': ['dropoff'],
  Parking: ['garage', 'parking-permit', 'parking-paid'],
  Trees: ['trees', 'green', 'cityscapes'],
  Building: ['cityscapes', 'monuments'],
  Business: ['horeca', 'business', 'night'],
  Mobility: ['environmental-zone'],
  Safety: ['fireworks', 'camera'],
  Neighbourhoods: ['neighbourhoods', 'districts'],
  'City Hall': ['townhall', 'office'],
  Work: ['work'],
  Leisure: ['library', 'pool', 'toilet'],
  Health: ['hospital', 'ggd'],
  Heritage: ['monuments', 'cityscapes', 'archaeology'],
  Soil: ['wells', 'geology'],
};

const family = (topic: string) => TOPIC_INFO[topic]?.parent ?? topic;

/** The map layers for the results that are shown now. No map when the results are about too many things. */
export function layersFor(docs: Doc[]): string[] {
  if (!docs.length) return [];
  const fams = new Map<string, number>();
  docs.forEach((d) => fams.set(family(d.topic), (fams.get(family(d.topic)) ?? 0) + 1));
  const [main, n] = [...fams.entries()].sort((a, b) => b[1] - a[1])[0];
  if (n / docs.length < 0.6) return [];
  const out: string[] = [];
  docs
    .filter((d) => family(d.topic) === main)
    .forEach((d) => [...(TOPIC_LAYERS[d.topic] ?? []), ...(d.map?.layers ?? [])].forEach((l) => !out.includes(l) && out.push(l)));
  return out.slice(0, 4);
}

/** Topics (among the given ones) that a layer belongs to. */
export const topicsOfLayer = (layer: string, topics: string[]) => topics.filter((t) => TOPIC_LAYERS[t]?.includes(layer));

export interface Place {
  name: string;
  kind: 'district' | 'area' | 'neighbourhood';
  feature: Feature;
  center: LngLat;
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 -]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** A district, area (wijk) or neighbourhood named in the query, e.g. "scheveningen waste collection". */
export async function placeIn(query: string): Promise<Place | null> {
  const q = ` ${norm(query)} `;
  if (q.trim().length < 4) return null;
  const sets: [Place['kind'], string][] = [
    ['district', 'districts'],
    ['area', 'wijken'],
    ['neighbourhood', 'neighbourhoods'],
  ];
  for (const [kind, file] of sets) {
    const c = await loadLayer<{ name: string }>(file).catch(() => null);
    if (!c) continue;
    const hit = c.features
      .filter((f) => f.properties.name && norm(f.properties.name).length > 3 && q.includes(` ${norm(f.properties.name)} `))
      .sort((a, b) => b.properties.name.length - a.properties.name.length)[0];
    if (hit) {
      let center = featureCenter(hit);
      if (!contains(hit, center)) center = firstInside(hit) ?? center;
      return { name: hit.properties.name, kind, feature: hit, center };
    }
  }
  return null;
}

function firstInside(f: Feature): LngLat | null {
  const g = f.geometry;
  const ring = g.type === 'Polygon' ? g.coordinates[0] : g.type === 'MultiPolygon' ? g.coordinates[0][0] : null;
  if (!ring) return null;
  for (let i = 0; i < ring.length; i += Math.max(1, Math.floor(ring.length / 24))) {
    const j = (i + Math.floor(ring.length / 2)) % ring.length;
    const mid: LngLat = [(ring[i][0] + ring[j][0]) / 2, (ring[i][1] + ring[j][1]) / 2];
    if (contains(f, mid)) return mid;
  }
  return null;
}
