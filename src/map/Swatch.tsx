import type { LayerDef } from './layers';

export function Swatch({ def, small }: { def: LayerDef; small?: boolean }) {
  const s = small ? 10 : 14;
  if (def.kind === 'place') return <span className="swatch swatch--place" style={{ background: def.color, width: s + 4, height: s + 4 }} />;
  if (def.kind === 'point') return <span className="swatch swatch--dot" style={{ background: def.color, width: s - 2, height: s - 2 }} />;
  return <span className="swatch" style={{ background: def.color, width: s, height: s }} />;
}
