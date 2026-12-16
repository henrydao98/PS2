/* Checks that answers run against the WebGIS layers without opening a map. */
import { contains, distToPolygon, fmtDist, loadLayer, type Feature, type LngLat } from './geo';

export interface TreeCheck {
  protected: boolean;
  name: string | null;
  cityscape?: string;
  green?: string;
  rows: number;
  closest?: string;
  note: string;
}

/** Is this address in an area where trees are protected (protected cityscape or urban green network)? */
export async function checkProtectedTrees(at: LngLat): Promise<TreeCheck> {
  const [cs, green, trees, nb] = await Promise.all([
    loadLayer<{ name: string; kind: string }>('cityscapes'),
    loadLayer<{ name?: string }>('green'),
    loadLayer<{ street?: string }>('trees'),
    loadLayer<{ name: string }>('neighbourhoods'),
  ]);
  const c = cs.features.find((f) => contains(f as Feature, at));
  const g = green.features.find((f) => contains(f as Feature, at));
  const inCity = nb.features.some((f) => contains(f as Feature, at));
  const near = trees.features
    .map((f) => ({ f, d: distToPolygon(f as Feature, at) }))
    .filter((x) => x.d < 80)
    .sort((a, b) => a.d - b.d);
  const cityscape = c?.properties.name.replace('Protected cityscape ', '');
  const gname = g?.properties.name;
  const prot = !!c || !!g;
  const name = cityscape ? `protected cityscape ${cityscape}` : gname ? `urban green network, ${gname}` : null;
  const closest = near[0] ? `${near[0].f.properties.street ?? 'tree row'}, ${fmtDist(near[0].d)}` : undefined;
  const note = !inCity
    ? 'Outside Den Haag — the rules of that municipality apply'
    : `${prot ? `Protected area: ${name}` : 'Not a protected area'}${near.length ? ` · ${near.length} protected tree row${near.length > 1 ? 's' : ''} within 80 m` : ''}`;
  return { protected: prot, name, cityscape, green: gname, rows: near.length, closest, note };
}

/** The name of a protected area in the screen language. */
export function areaNameIn(name: string, lang: 'en' | 'nl') {
  return lang === 'nl' ? name.replace(/^protected cityscape /, 'beschermd stadsgezicht ').replace(/^urban green network, /, 'stedelijke groenstructuur, ') : name;
}
