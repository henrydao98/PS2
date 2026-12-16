/* A cut-away pit in the 3D map: soil layers on the walls, the groundwater table inside.
   Rendered with three.js as a MapLibre custom layer that shares the map's WebGL context.
   An invisible "ground with a hole" writes depth first, so the pit is only visible through
   its opening — like looking into a real excavation. */

import maplibregl, { type CustomLayerInterface, type CustomRenderMethodInput, type Map as MLMap } from 'maplibre-gl';
import * as THREE from 'three';
import { LITHO } from './layers';
import { wobble, type SoilColumn } from './soil';

const LITHO_ID: Record<string, number> = { fill: 1, dune: 2, sand: 3, pleistocene: 3, clay: 4, sandyclay: 5, peat: 6 };

const vert = /* glsl */ `
  attribute vec3 aColor;
  attribute float litho;
  attribute float layer;
  varying vec3 vColor;
  varying vec3 vPos;
  varying float vLitho;
  varying float vLayer;
  void main() {
    vColor = aColor; vPos = position; vLitho = litho; vLayer = layer;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const frag = /* glsl */ `
  precision highp float;
  uniform float uWater;
  uniform float uHighlight;
  uniform float uOpacity;
  uniform float uTime;
  varying vec3 vColor;
  varying vec3 vPos;
  varying float vLitho;
  varying float vLayer;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  void main() {
    vec2 uv = vec2(vPos.x + vPos.y, vPos.z);
    float g;
    if (vLitho < 1.5) g = noise(uv * 2.2) * 0.16 + hash(floor(uv * 9.0)) * 0.06;          // made ground: rubble
    else if (vLitho < 3.5) g = hash(floor(uv * 34.0)) * 0.09 + noise(uv * 5.0) * 0.06;     // sand: speckles
    else if (vLitho < 4.5) g = noise(vec2(uv.x * 0.5, uv.y * 11.0)) * 0.10;               // clay: laminations
    else if (vLitho < 5.5) g = noise(vec2(uv.x * 0.8, uv.y * 7.0)) * 0.08 + hash(floor(uv * 20.0)) * 0.05;
    else g = noise(vec2(uv.x * 1.6, uv.y * 26.0)) * 0.22;                                  // peat: fibres
    vec3 c = vColor * (0.9 + g);
    c *= mix(1.0, 0.8, clamp(-vPos.z / 50.0, 0.0, 1.0));
    float wet = 1.0 - smoothstep(uWater - 0.05, uWater + 0.05, vPos.z);
    c = mix(c, c * vec3(0.8, 0.9, 1.06), wet * 0.4);
    float line = 1.0 - smoothstep(0.0, 0.12, abs(vPos.z - uWater));
    c = mix(c, vec3(0.55, 0.8, 1.0), line * (0.65 + 0.25 * sin(uTime * 2.0 + vPos.x * 0.3)));
    if (uHighlight >= 0.0 && abs(vLayer - uHighlight) > 0.5) c = mix(c, vec3(dot(c, vec3(0.3, 0.5, 0.2))), 0.55) * 0.82;
    gl_FragColor = vec4(c, uOpacity);
  }
`;

const waterFrag = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform float uOpacity;
  varying vec3 vPos;
  void main() {
    float r = sin(vPos.x * 0.35 + uTime * 1.4) * sin(vPos.y * 0.31 - uTime * 1.1);
    vec3 c = mix(vec3(0.3, 0.6, 0.88), vec3(0.62, 0.84, 0.98), 0.5 + 0.5 * r);
    gl_FragColor = vec4(c, uOpacity * (0.55 + 0.1 * r));
  }
`;
const waterVert = /* glsl */ `
  varying vec3 vPos;
  void main() { vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

export interface PitOptions {
  column: SoilColumn;
  size?: number; // metres
  exaggeration?: number;
}

export interface PitLabel {
  key: string;
  text: string;
  sub?: string;
  kind: 'layer' | 'tick' | 'water' | 'surface';
  local: [number, number, number];
}

export class SoilPit implements CustomLayerInterface {
  id = 'soil-pit';
  type = 'custom' as const;
  renderingMode = '3d' as const;

  private map?: MLMap;
  private renderer?: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.Camera();
  private group = new THREE.Group();
  private model = new THREE.Matrix4();
  private mvp = new THREE.Matrix4();
  private soilMat: THREE.ShaderMaterial;
  private waterMat: THREE.ShaderMaterial;
  private start = performance.now();
  private progress = 0;
  private column: SoilColumn;
  private half: number;
  private exag: number;
  private onFrame?: () => void;

  constructor(opts: PitOptions, onFrame?: () => void) {
    this.column = opts.column;
    this.half = (opts.size ?? 64) / 2;
    this.exag = opts.exaggeration ?? 1.6;
    this.onFrame = onFrame;
    this.soilMat = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      side: THREE.DoubleSide,
      transparent: true,
      uniforms: { uWater: { value: 0 }, uHighlight: { value: -1 }, uOpacity: { value: 1 }, uTime: { value: 0 } },
    });
    this.waterMat = new THREE.ShaderMaterial({
      vertexShader: waterVert,
      fragmentShader: waterFrag,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: { value: 0 }, uOpacity: { value: 0.32 } },
    });
  }

  /* ---- geometry ---------------------------------------------------------- */
  private z(nap: number) {
    return (nap - this.column.surface) * this.exag;
  }

  private build() {
    this.group.clear();
    const { layers } = this.column;
    const h = this.half;
    const N = 48;
    // boundaries per layer at a point: top of layer k, with a little natural variation
    const bounds = (x: number, y: number) => {
      const b = [this.z(layers[0].top)];
      layers.forEach((l, k) => {
        const isBase = k === layers.length - 1;
        const thick = l.top - l.bottom;
        const w = isBase ? 0 : wobble(x, y, k * 1.9 + 0.7) * Math.min(1, thick * 0.35);
        b.push(Math.min(b[k] - 0.15, this.z(l.bottom + w)));
      });
      return b;
    };

    const pos: number[] = [];
    const col: number[] = [];
    const lit: number[] = [];
    const lay: number[] = [];
    const idx: number[] = [];
    const lines: number[] = [];
    const tmp = new THREE.Color();
    const walls: { from: [number, number]; to: [number, number]; shade: number }[] = [
      { from: [-h, h], to: [h, h], shade: 1.0 }, // north
      { from: [h, h], to: [h, -h], shade: 0.9 }, // east
      { from: [h, -h], to: [-h, -h], shade: 0.8 }, // south
      { from: [-h, -h], to: [-h, h], shade: 0.94 }, // west
    ];
    walls.forEach((w) => {
      const samples: { x: number; y: number; b: number[] }[] = [];
      for (let i = 0; i <= N; i++) {
        const t = i / N;
        const x = w.from[0] + (w.to[0] - w.from[0]) * t;
        const y = w.from[1] + (w.to[1] - w.from[1]) * t;
        samples.push({ x, y, b: bounds(x, y) });
      }
      layers.forEach((l, k) => {
        tmp.set(LITHO[l.key]?.color ?? '#999').multiplyScalar(w.shade);
        const base = pos.length / 3;
        samples.forEach((s) => {
          pos.push(s.x, s.y, s.b[k], s.x, s.y, s.b[k + 1]);
          for (let r = 0; r < 2; r++) {
            col.push(tmp.r, tmp.g, tmp.b);
            lit.push(LITHO_ID[l.key] ?? 3);
            lay.push(k);
          }
        });
        for (let i = 0; i < N; i++) {
          const a = base + i * 2;
          idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
        if (k > 0) samples.forEach((s, i) => i > 0 && lines.push(samples[i - 1].x, samples[i - 1].y, samples[i - 1].b[k], s.x, s.y, s.b[k]));
      });
    });
    // floor
    const fb = pos.length / 3;
    const zb = this.z(this.column.base);
    tmp.set(LITHO.pleistocene.color).multiplyScalar(0.75);
    [[-h, -h], [h, -h], [h, h], [-h, h]].forEach(([x, y]) => {
      pos.push(x, y, zb);
      col.push(tmp.r, tmp.g, tmp.b);
      lit.push(3);
      lay.push(layers.length - 1);
    });
    idx.push(fb, fb + 1, fb + 2, fb, fb + 2, fb + 3);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
    geo.setAttribute('litho', new THREE.Float32BufferAttribute(lit, 1));
    geo.setAttribute('layer', new THREE.Float32BufferAttribute(lay, 1));
    geo.setIndex(idx);
    const soil = new THREE.Mesh(geo, this.soilMat);
    soil.renderOrder = 1;
    this.group.add(soil);

    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
    const ls = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x1f1a14, transparent: true, opacity: 0.4 }));
    ls.renderOrder = 2;
    this.group.add(ls);

    // groundwater table
    const zw = this.z(this.column.groundwater);
    this.soilMat.uniforms.uWater.value = zw;
    const wg = new THREE.PlaneGeometry(h * 2 - 0.2, h * 2 - 0.2, 24, 24);
    wg.translate(0, 0, zw);
    const water = new THREE.Mesh(wg, this.waterMat);
    water.renderOrder = 3;
    this.group.add(water);

    // rim: yellow edge (Den Haag accent) and a soft shadow collar on the ground
    const rim = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-h, -h, 0.05), new THREE.Vector3(h, -h, 0.05), new THREE.Vector3(h, h, 0.05), new THREE.Vector3(-h, h, 0.05), new THREE.Vector3(-h, -h, 0.05)]);
    const rimLine = new THREE.Line(rim, new THREE.LineBasicMaterial({ color: 0xffd500 }));
    rimLine.renderOrder = 4;
    this.group.add(rimLine);
    const collar = new THREE.BufferGeometry();
    const cp: number[] = [];
    const ca: number[] = [];
    const ci: number[] = [];
    const W = 7;
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    corners.forEach(([sx, sy], i) => {
      const [nx, ny] = corners[(i + 1) % 4];
      const b = cp.length / 3;
      cp.push(sx * h, sy * h, 0.03, nx * h, ny * h, 0.03, nx * (h + W), ny * (h + W), 0.03, sx * (h + W), sy * (h + W), 0.03);
      ca.push(0.32, 0.32, 0, 0);
      ci.push(b, b + 1, b + 2, b, b + 2, b + 3);
    });
    collar.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3));
    collar.setAttribute('alpha', new THREE.Float32BufferAttribute(ca, 1));
    collar.setIndex(ci);
    const collarMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: 'attribute float alpha; varying float vA; void main(){ vA = alpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'precision highp float; varying float vA; void main(){ gl_FragColor = vec4(0.08,0.07,0.05, vA); }',
    });
    const collarMesh = new THREE.Mesh(collar, collarMat);
    collarMesh.renderOrder = 0;
    this.scene.add(collarMesh);

    // depth ticks every 2 m NAP on all four corners
    const ticks: number[] = [];
    for (let nap = Math.ceil(this.column.base); nap <= Math.floor(this.column.surface); nap += 2) {
      const z = this.z(nap);
      corners.forEach(([sx, sy]) => ticks.push(sx * h, sy * h, z, sx * h - sx * 1.2, sy * h, z));
    }
    const tg = new THREE.BufferGeometry();
    tg.setAttribute('position', new THREE.Float32BufferAttribute(ticks, 3));
    this.group.add(new THREE.LineSegments(tg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })));
  }

  private buildOccluder() {
    const h = this.half;
    const R = 4000;
    const shape = new THREE.Shape([new THREE.Vector2(-R, -R), new THREE.Vector2(R, -R), new THREE.Vector2(R, R), new THREE.Vector2(-R, R)]);
    shape.holes.push(new THREE.Path([new THREE.Vector2(-h, -h), new THREE.Vector2(-h, h), new THREE.Vector2(h, h), new THREE.Vector2(h, -h)]));
    const occ = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, side: THREE.DoubleSide }));
    occ.renderOrder = -1;
    this.scene.add(occ);
  }

  /* ---- MapLibre custom layer ----------------------------------------------- */
  onAdd(map: MLMap, gl: WebGLRenderingContext | WebGL2RenderingContext) {
    this.map = map;
    const mc = maplibregl.MercatorCoordinate.fromLngLat(this.column.at, 0);
    const s = mc.meterInMercatorCoordinateUnits();
    this.model.makeTranslation(mc.x, mc.y, 0).scale(new THREE.Vector3(s, -s, s));
    this.buildOccluder();
    this.build();
    this.scene.add(this.group);
    this.scene.traverse((o) => (o.frustumCulled = false));
    this.renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl, antialias: true });
    this.renderer.autoClear = false;
    this.start = performance.now();
  }

  render(_gl: WebGLRenderingContext | WebGL2RenderingContext, options: CustomRenderMethodInput) {
    if (!this.renderer || !this.map) return;
    const t = (performance.now() - this.start) / 1000;
    // dig in: walls grow down over ~1.1 s (ease-out)
    const p = Math.min(1, t / 1.1);
    this.progress = 1 - Math.pow(1 - p, 3);
    this.group.scale.set(1, 1, Math.max(0.001, this.progress));
    this.group.updateMatrixWorld();
    this.soilMat.uniforms.uTime.value = t;
    this.waterMat.uniforms.uTime.value = t;
    this.waterMat.uniforms.uOpacity.value = 0.32 * this.progress;
    this.mvp.fromArray(options.defaultProjectionData.mainMatrix as unknown as number[]);
    this.camera.projectionMatrix = this.mvp.clone().multiply(this.model);
    this.renderer.resetState();
    this.renderer.clearDepth();
    this.renderer.render(this.scene, this.camera);
    this.onFrame?.();
    this.map.triggerRepaint();
  }

  onRemove() {
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
    });
  }

  /* ---- interaction ----------------------------------------------------------- */
  setHighlight(layer: number | null) {
    this.soilMat.uniforms.uHighlight.value = layer ?? -1;
    this.map?.triggerRepaint();
  }

  setExaggeration(e: number) {
    this.exag = e;
    this.build();
    this.group.traverse((o) => (o.frustumCulled = false));
    this.map?.triggerRepaint();
  }

  /** Screen position (CSS px) of a local point, or null when behind the camera. */
  project(local: [number, number, number]): [number, number] | null {
    if (!this.map) return null;
    const v = new THREE.Vector4(local[0], local[1], local[2] * this.progress, 1).applyMatrix4(this.camera.projectionMatrix);
    if (v.w <= 0) return null;
    const c = this.map.getCanvas();
    const w = c.clientWidth;
    const hh = c.clientHeight;
    return [((v.x / v.w + 1) / 2) * w, ((1 - v.y / v.w) / 2) * hh];
  }

  /** Labels for the wall that faces the camera (the far wall), plus NAP ticks on its left edge. */
  labels(bearing: number): PitLabel[] {
    const h = this.half;
    const b = (bearing * Math.PI) / 180;
    const f: [number, number] = [Math.sin(b), Math.cos(b)];
    const r: [number, number] = [Math.cos(b), -Math.sin(b)];
    const sides: [number, number][] = [[0, 1], [1, 0], [0, -1], [-1, 0]];
    const far = sides.reduce((best, s) => (s[0] * f[0] + s[1] * f[1] > best[0] * f[0] + best[1] * f[1] ? s : best));
    const corners: [number, number][] = [[-h, -h], [h, -h], [h, h], [-h, h]];
    const corner = corners.reduce((best, c) => (c[0] * f[0] + c[1] * f[1] - (c[0] * r[0] + c[1] * r[1]) > best[0] * f[0] + best[1] * f[1] - (best[0] * r[0] + best[1] * r[1]) ? c : best));
    const out: PitLabel[] = [];
    this.column.layers.forEach((l, k) => {
      const thick = l.top - l.bottom;
      if (thick < 0.9) return;
      const mid = this.z((l.top + l.bottom) / 2);
      out.push({ key: `l${k}`, kind: 'layer', text: l.name, sub: `${fmt(l.top)} to ${fmt(l.bottom)} m NAP`, local: [far[0] * h * 0.98, far[1] * h * 0.98, mid] });
    });
    for (let nap = Math.ceil(this.column.base / 4) * 4; nap <= this.column.surface; nap += 4) {
      out.push({ key: `t${nap}`, kind: 'tick', text: `${nap > 0 ? '+' : ''}${nap} m`, local: [corner[0], corner[1], this.z(nap)] });
    }
    out.push({ key: 'water', kind: 'water', text: `Groundwater ${fmt(this.column.groundwater)} m NAP`, sub: `${this.column.gwDepth.toFixed(1)} m below street`, local: [-far[0] * h * 0.2, -far[1] * h * 0.2, this.z(this.column.groundwater)] });
    return out;
  }
}

const fmt = (n: number) => `${n > 0 ? '+' : ''}${n.toFixed(1)}`;
