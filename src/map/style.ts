import type { FilterSpecification, StyleSpecification } from 'maplibre-gl';

/* A calm basemap in the WEGWIJS palette (sand, soft green, quiet blue), drawn from open
   OpenStreetMap vector tiles (OpenFreeMap, no key). The aerial photo is the national
   PDOK Luchtfoto (free, no key). Both live in one style; `setBasemap` toggles them. */

export type Basemap = 'map' | 'aerial';

const FONT = ['Noto Sans Regular'];
const FONT_B = ['Noto Sans Bold'];
const FONT_I = ['Noto Sans Italic'];

/** Layers that belong to the drawn map (hidden on aerial). */
export const VECTOR_BASE = ['bg', 'landcover-grass', 'landcover-wood', 'landcover-sand', 'landuse-res', 'park', 'water', 'waterway', 'building-flat', 'rail', 'road-path', 'road-minor-case', 'road-minor', 'road-major-case', 'road-major', 'road-motorway-case', 'road-motorway'];
/** Layers drawn on top of the aerial photo (labels). */
export const LABELS = ['label-water', 'label-road', 'label-place-small', 'label-place', 'label-housenumber'];

export function makeStyle(): StyleSpecification {
  return {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {
      osm: { type: 'vector', url: 'https://tiles.openfreemap.org/planet', attribution: '© OpenStreetMap · OpenFreeMap' },
      aerial: {
        type: 'raster',
        tiles: ['https://service.pdok.nl/hwh/luchtfotorgb/wmts/v1_0/Actueel_orthoHR/EPSG:3857/{z}/{x}/{y}.jpeg'],
        tileSize: 256,
        maxzoom: 19,
        attribution: 'Luchtfoto © PDOK / Beeldmateriaal Nederland',
      },
    },
    sky: {
      'sky-color': '#cfe2f2',
      'horizon-color': '#f3f1ec',
      'fog-color': '#f3f1ec',
      'sky-horizon-blend': 0.6,
      'horizon-fog-blend': 0.8,
      'fog-ground-blend': 0.85,
    },
    light: { anchor: 'viewport', color: '#ffffff', intensity: 0.32, position: [1.4, 200, 35] },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': '#f3f1ec' } },
      { id: 'aerial', type: 'raster', source: 'aerial', layout: { visibility: 'none' }, paint: { 'raster-fade-duration': 200 } },
      { id: 'landcover-grass', type: 'fill', source: 'osm', 'source-layer': 'landcover', filter: ['in', ['get', 'class'], ['literal', ['grass', 'farmland']]], paint: { 'fill-color': '#e3ebd9', 'fill-opacity': 0.9 } },
      { id: 'landcover-wood', type: 'fill', source: 'osm', 'source-layer': 'landcover', filter: ['==', ['get', 'class'], 'wood'], paint: { 'fill-color': '#d2e1c6' } },
      { id: 'landcover-sand', type: 'fill', source: 'osm', 'source-layer': 'landcover', filter: ['==', ['get', 'class'], 'sand'], paint: { 'fill-color': '#f2e8cc' } },
      { id: 'landuse-res', type: 'fill', source: 'osm', 'source-layer': 'landuse', filter: ['in', ['get', 'class'], ['literal', ['residential', 'suburb', 'neighbourhood']]], paint: { 'fill-color': '#eeebe4', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 10, 0.8, 15, 0.3] } },
      { id: 'park', type: 'fill', source: 'osm', 'source-layer': 'park', paint: { 'fill-color': '#d9e7cf', 'fill-outline-color': '#c8dabb' } },
      { id: 'water', type: 'fill', source: 'osm', 'source-layer': 'water', paint: { 'fill-color': '#bcd5e8' } },
      { id: 'waterway', type: 'line', source: 'osm', 'source-layer': 'waterway', paint: { 'line-color': '#bcd5e8', 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 0.5, 18, 4] } },
      {
        id: 'building-flat',
        type: 'fill',
        source: 'osm',
        'source-layer': 'building',
        minzoom: 13,
        paint: { 'fill-color': '#e2ddd3', 'fill-outline-color': '#d3ccbf', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 13, 0, 14, 1] },
      },
      { id: 'rail', type: 'line', source: 'osm', 'source-layer': 'transportation', filter: ['==', ['get', 'class'], 'rail'], paint: { 'line-color': '#c4beb2', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 0.6, 17, 2], 'line-dasharray': [3, 2] } },
      { id: 'road-path', type: 'line', source: 'osm', 'source-layer': 'transportation', minzoom: 14, filter: ['in', ['get', 'class'], ['literal', ['path', 'track']]], paint: { 'line-color': '#d6cfc1', 'line-width': 1, 'line-dasharray': [2, 1.5] } },
      roadCase('road-minor-case', ['minor', 'service'], 13, '#e2ddd3', [13, 1.5, 18, 14]),
      roadFill('road-minor', ['minor', 'service'], 13, '#ffffff', [13, 0.8, 18, 12]),
      roadCase('road-major-case', ['primary', 'secondary', 'tertiary', 'trunk'], 8, '#d9d2c4', [8, 1, 18, 22]),
      roadFill('road-major', ['primary', 'secondary', 'tertiary', 'trunk'], 8, '#ffffff', [8, 0.6, 18, 19]),
      roadCase('road-motorway-case', ['motorway'], 6, '#d7b46a', [6, 1, 18, 24]),
      roadFill('road-motorway', ['motorway'], 6, '#f6dc9a', [6, 0.8, 18, 21]),
      {
        id: 'building-3d',
        type: 'fill-extrusion',
        source: 'osm',
        'source-layer': 'building',
        minzoom: 13,
        layout: { visibility: 'none' },
        paint: {
          'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 6], 0, '#ece8e0', 20, '#e1dbd0', 60, '#d3ccbf', 120, '#c4bcae'],
          'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 13, 0, 14.5, ['coalesce', ['get', 'render_height'], 6]],
          'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
          'fill-extrusion-opacity': 0.92,
          'fill-extrusion-vertical-gradient': true,
        },
      },
      { id: 'label-water', type: 'symbol', source: 'osm', 'source-layer': 'water_name', layout: { 'text-field': ['get', 'name'], 'text-font': FONT_I, 'text-size': 12 }, paint: { 'text-color': '#4f7ea6', 'text-halo-color': 'rgba(255,255,255,0.7)', 'text-halo-width': 1 } },
      {
        id: 'label-road',
        type: 'symbol',
        source: 'osm',
        'source-layer': 'transportation_name',
        minzoom: 13,
        layout: { 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-font': FONT, 'text-size': ['interpolate', ['linear'], ['zoom'], 13, 10, 18, 13], 'text-letter-spacing': 0.02 },
        paint: { 'text-color': '#6b655b', 'text-halo-color': '#ffffff', 'text-halo-width': 1.4 },
      },
      {
        id: 'label-housenumber',
        type: 'symbol',
        source: 'osm',
        'source-layer': 'housenumber',
        minzoom: 17.5,
        layout: { 'text-field': ['get', 'housenumber'], 'text-font': FONT, 'text-size': 10 },
        paint: { 'text-color': '#9a9387', 'text-halo-color': '#ffffff', 'text-halo-width': 1 },
      },
      {
        id: 'label-place-small',
        type: 'symbol',
        source: 'osm',
        'source-layer': 'place',
        minzoom: 12,
        filter: ['in', ['get', 'class'], ['literal', ['suburb', 'quarter', 'neighbourhood']]],
        layout: { 'text-field': ['get', 'name'], 'text-font': FONT_B, 'text-size': ['interpolate', ['linear'], ['zoom'], 12, 10, 16, 13], 'text-transform': 'uppercase', 'text-letter-spacing': 0.08, 'text-max-width': 8 },
        paint: { 'text-color': '#8a8478', 'text-halo-color': 'rgba(255,255,255,0.85)', 'text-halo-width': 1.4 },
      },
      {
        id: 'label-place',
        type: 'symbol',
        source: 'osm',
        'source-layer': 'place',
        filter: ['in', ['get', 'class'], ['literal', ['city', 'town', 'village']]],
        layout: { 'text-field': ['get', 'name'], 'text-font': FONT_B, 'text-size': ['interpolate', ['linear'], ['zoom'], 8, 12, 13, 18] },
        paint: { 'text-color': '#3d3a35', 'text-halo-color': 'rgba(255,255,255,0.9)', 'text-halo-width': 1.6 },
      },
    ],
  };
}

function roadCase(id: string, classes: string[], minzoom: number, color: string, w: number[]) {
  return {
    id,
    type: 'line' as const,
    source: 'osm',
    'source-layer': 'transportation',
    minzoom,
    filter: ['in', ['get', 'class'], ['literal', classes]] as unknown as FilterSpecification,
    layout: { 'line-cap': 'round' as const, 'line-join': 'round' as const },
    paint: { 'line-color': color, 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], ...w] as unknown as number },
  };
}
function roadFill(id: string, classes: string[], minzoom: number, color: string, w: number[]) {
  return roadCase(id, classes, minzoom, color, w);
}


/** Text colours that work on the aerial photo. */
export function labelPaint(aerial: boolean) {
  return {
    'label-road': aerial ? ['#ffffff', 'rgba(0,0,0,0.75)'] : ['#6b655b', '#ffffff'],
    'label-place-small': aerial ? ['#ffffff', 'rgba(0,0,0,0.7)'] : ['#8a8478', 'rgba(255,255,255,0.85)'],
    'label-place': aerial ? ['#ffffff', 'rgba(0,0,0,0.75)'] : ['#3d3a35', 'rgba(255,255,255,0.9)'],
    'label-water': aerial ? ['#d9ecff', 'rgba(0,0,0,0.6)'] : ['#4f7ea6', 'rgba(255,255,255,0.7)'],
    'label-housenumber': aerial ? ['#ffffff', 'rgba(0,0,0,0.7)'] : ['#9a9387', '#ffffff'],
  } as Record<string, [string, string]>;
}
