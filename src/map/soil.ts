/* An indicative soil column for any point in Den Haag.
   Built from the municipal geological map (which units lie on top of each other), the street
   level and the groundwater level measured in the municipal wells. Thicknesses are typical
   values per unit, not a borehole — the app says so. */

import { contains, groundwaterAt, loadLayer, type LngLat } from './geo';
import { LITHO } from './layers';

export interface SoilLayer {
  key: string; // LITHO key
  name: string; // e.g. "Peat (Hollandveen)"
  formation: string;
  top: number; // m NAP
  bottom: number; // m NAP
}

export interface SoilColumn {
  at: LngLat;
  surface: number; // m NAP
  groundwater: number; // m NAP
  gwDepth: number;
  layers: SoilLayer[];
  base: number;
  unit?: string;
  legend?: string;
  well?: { id: string; street?: string; dist: number; n: number; last: string; low: number; high: number } | null;
}

interface UnitPart {
  key: keyof typeof LITHO;
  formation: string;
  label: string;
  thick: number;
}

const PARTS: [RegExp, UnitPart][] = [
  [/Den Haag dunner/, { key: 'dune', formation: 'Den Haag', label: 'Young dune sand', thick: 1.4 }],
  [/Den Haag/, { key: 'dune', formation: 'Den Haag', label: 'Young dune sand', thick: 3.2 }],
  [/Zandvoort|strand/, { key: 'sand', formation: 'Zandvoort', label: 'Beach and dune sand', thick: 9 }],
  [/Walcheren/, { key: 'clay', formation: 'Walcheren', label: 'Tidal clay', thick: 1.6 }],
  [/Hollandveen/, { key: 'peat', formation: 'Hollandveen', label: 'Peat', thick: 2.4 }],
  [/Ypenburg/, { key: 'clay', formation: 'Ypenburg', label: 'Tidal clay', thick: 1.8 }],
  [/Wormer/, { key: 'sandyclay', formation: 'Wormer', label: 'Marine clay and sand', thick: 0 }],
  [/Voorburg/, { key: 'sand', formation: 'Voorburg', label: 'Beach-ridge sand', thick: 3 }],
  [/Rijswijk/, { key: 'sand', formation: 'Rijswijk', label: 'Beach-ridge sand', thick: 0 }],
  [/Gantel/, { key: 'sandyclay', formation: 'Gantel', label: 'Stream deposits', thick: 3 }],
  [/Echteld/, { key: 'clay', formation: 'Echteld', label: 'River clay', thick: 2 }],
];

const BASE = -24;

/** Turn a legend such as "Walcheren op Hollandveen op Wormer, top zand onder 5m - NAP" into layers. */
export function columnFromLegend(legend: string | undefined, surface: number): SoilLayer[] {
  const layers: SoilLayer[] = [];
  let z = surface;
  const push = (key: string, name: string, formation: string, bottom: number) => {
    if (bottom >= z - 0.05) return;
    layers.push({ key, name, formation, top: z, bottom });
    z = bottom;
  };
  // Made ground: the raised top layer under streets and gardens.
  push('fill', 'Made ground', 'Ophooglaag', z - 0.7);

  const deepSandTop = legend && /boven 5m/.test(legend) ? -3.6 : legend && /onder 5m/.test(legend) ? -6.8 : -5.2;
  const parts = (legend ?? 'Den Haag dikker dan 2 m op Zandvoort')
    .replace(/,.*$/, '')
    .split(/ op /i)
    .map((p) => PARTS.find(([re]) => re.test(p))?.[1])
    .filter(Boolean) as UnitPart[];

  parts.forEach((p, i) => {
    const last = i === parts.length - 1;
    const name = `${p.label} (${p.formation})`;
    if (p.thick === 0 || last) {
      // fills down to the top of the deep sand
      push(p.key, name, p.formation, Math.min(z - 0.6, p.key === 'sand' || p.key === 'dune' ? Math.min(deepSandTop, z - p.thick) : deepSandTop));
    } else {
      push(p.key, name, p.formation, z - p.thick);
    }
  });
  // Holocene sand down to about -15, a thin basal peat, then Pleistocene sand.
  push('sand', 'Holocene sand (Naaldwijk)', 'Naaldwijk', Math.min(z - 0.5, -14.6));
  push('peat', 'Basal peat (Basisveen)', 'Basisveen', z - 0.35);
  push('pleistocene', 'Pleistocene river sand (Kreftenheye)', 'Kreftenheye', BASE);
  return layers;
}

export async function soilColumnAt(at: LngLat): Promise<SoilColumn> {
  const [geo, gw] = await Promise.all([loadLayer<{ unit: string; legend: string }>('geology'), groundwaterAt(at)]);
  const unit = geo.features.find((f) => contains(f, at));
  const surface = gw.surface;
  const layers = columnFromLegend(unit?.properties.legend, surface);
  const nearest = gw.nearest
    ? { id: gw.nearest.id, street: gw.nearest.street, dist: gw.nearest.dist, n: gw.nearest.n, last: gw.nearest.last, low: gw.nearest.low, high: gw.nearest.high }
    : null;
  return { at, surface, groundwater: gw.level, gwDepth: gw.depth, layers, base: BASE, unit: unit?.properties.unit, legend: unit?.properties.legend, well: nearest };
}

/** Small, smooth variation so layer boundaries in the 3D pit look natural (metres). */
export function wobble(x: number, y: number, seed: number) {
  return 0.22 * Math.sin(x * 0.11 + seed) + 0.16 * Math.sin(y * 0.09 + seed * 1.7) + 0.1 * Math.sin((x + y) * 0.23 + seed * 2.3);
}
