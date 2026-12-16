import maplibregl, { type Map as MLMap } from 'maplibre-gl';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { IconExternal } from '../components/Icons';
import { useLang } from '../lib/i18n';
import { addIcons, addMask, createMap, setSelection, showLayer } from './engine';
import type { LngLat } from './geo';
import { layerById } from './layers';
import { Swatch } from './Swatch';
import './map.css';

export interface MiniMapProps {
  layers: string[];
  center: LngLat;
  zoom: number;
  pin?: { at: LngLat; label?: string };
  height?: number;
  caption?: string;
  /** Extra emphasis on one feature (GeoJSON). */
  highlight?: GeoJSON.Feature | null;
  badge?: string;
}

/** A small, live map inside an answer. Same layers and look as the WebGIS, one click away from it. */
export default function MiniMap({ layers, center, zoom, pin, height = 320, caption, highlight, badge }: MiniMapProps) {
  const { t, lang } = useLang();
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!el.current) return;
    const map = createMap(el.current, { center, zoom });
    map.scrollZoom.disable();
    map.on('load', async () => {
      addIcons(map);
      await addMask(map);
      setReady(true);
    });
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    layers.forEach((id) => showLayer(map, id, true));
  }, [layers, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    map.easeTo({ center, zoom, duration: 600 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center[0], center[1], zoom, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    setSelection(map, highlight ?? null);
  }, [highlight, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !pin) return;
    const m = document.createElement('div');
    m.className = 'gis-pin';
    m.innerHTML = '<svg width="30" height="38" viewBox="0 0 36 46" aria-hidden="true"><path d="M18 45s15-14.2 15-27A15 15 0 0 0 3 18c0 12.8 15 27 15 27z" fill="#3b7d47" stroke="#fff" stroke-width="2.5"/><circle cx="18" cy="18" r="6" fill="#ffd500"/></svg>';
    if (pin.label) m.title = pin.label;
    const mk = new maplibregl.Marker({ element: m, anchor: 'bottom' }).setLngLat(pin.at).addTo(map);
    return () => {
      mk.remove();
    };
  }, [pin?.at[0], pin?.at[1], pin?.label]); // eslint-disable-line react-hooks/exhaustive-deps

  const at = pin?.at ?? center;
  const href = `/map?layers=${layers.join(',')}&at=${at[0].toFixed(5)},${at[1].toFixed(5)}&z=${(pin ? Math.max(zoom, 16) : zoom).toFixed(1)}${pin ? `&pin=1${pin.label ? `&label=${encodeURIComponent(pin.label)}` : ''}` : ''}`;
  const defs = layers.map((id) => layerById(id)).filter(Boolean);

  return (
    <figure style={{ margin: 0 }}>
      <div className="minimap" style={{ height }}>
        <div ref={el} className="minimap__map" />
        {badge && <span className="minimap__badge">{badge}</span>}
        <div className="minimap__bar">
          <div className="minimap__legend">
            {defs.map((d) => (
              <span key={d!.id}>
                <Swatch def={d!} small />
                {lang === 'nl' ? d!.nl : d!.label}
                {d!.demo && <span className="gis__demo">{t('demo')}</span>}
              </span>
            ))}
          </div>
          <Link to={href} className="minimap__open">
            {t('Open in WebGIS')} <IconExternal size={14} />
          </Link>
        </div>
      </div>
      {caption && <figcaption className="minimap__caption">{caption}</figcaption>}
    </figure>
  );
}
