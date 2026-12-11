import * as THREE from 'three';

export type SurfaceTexKind = 'grass' | 'roof' | 'wood' | 'stone';

export interface MatOpts {
  roughness?: number;
  metalness?: number;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
  side?: THREE.Side;
  depthWrite?: boolean;
  polygonOffset?: boolean;
  polygonOffsetFactor?: number;
  polygonOffsetUnits?: number;
  flatShading?: boolean;
  unique?: boolean;
  tex?: SurfaceTexKind | 'none';
  texRepeat?: number;
  bumpScale?: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
}

const sharedMats = new Map<string, THREE.MeshStandardMaterial>();
let maxAnisotropy = 4;

export function setMaxAnisotropy(val: number): void {
  maxAnisotropy = Math.max(1, val);
  texCache.forEach(({ map, bump }) => {
    map.anisotropy = maxAnisotropy;
    if (bump) bump.anisotropy = maxAnisotropy;
  });
}

interface TexPair {
  map: THREE.CanvasTexture;
  bump?: THREE.CanvasTexture;
}

const texCache = new Map<SurfaceTexKind, TexPair>();

function seededNoise(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = t + Math.imul(t ^ (t >>> 7), 61 | t) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getSurfaceTextures(kind: SurfaceTexKind): TexPair {
  const hit = texCache.get(kind);
  if (hit) return hit;

  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bctx = b.getContext('2d')!;

  const rand = seededNoise(
    kind === 'grass' ? 101 : kind === 'stone' ? 202 : kind === 'wood' ? 303 : 404
  );

  if (kind === 'grass') {
    ctx.fillStyle = '#e4ead8';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, size, size);

    // Soft dappled meadow patches
    for (let i = 0; i < 42; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 18 + rand() * 36;
      const tone = rand() < 0.5 ? 'rgba(195,212,175,0.28)' : 'rgba(248,252,238,0.24)';
      for (const ox of [-size, 0, size]) {
        for (const oy of [-size, 0, size]) {
          const g = ctx.createRadialGradient(x + ox, y + oy, 2, x + ox, y + oy, r);
          g.addColorStop(0, tone);
          g.addColorStop(1, 'rgba(230,235,220,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // Fine grass blades & clover flecks
    for (let i = 0; i < 650; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const h = 4 + rand() * 7;
      const lean = (rand() - 0.5) * 4;
      ctx.strokeStyle = rand() < 0.5 ? 'rgba(165,186,142,0.45)' : 'rgba(252,255,244,0.4)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + lean, y - h);
      ctx.stroke();

      const bv = Math.floor(110 + rand() * 50);
      bctx.strokeStyle = `rgb(${bv},${bv},${bv})`;
      bctx.lineWidth = 1.2;
      bctx.beginPath();
      bctx.moveTo(x, y);
      bctx.lineTo(x + lean, y - h);
      bctx.stroke();
    }
  } else if (kind === 'stone') {
    ctx.fillStyle = '#dad6cd';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#888888';
    bctx.fillRect(0, 0, size, size);

    // Subtle stone block courses & mineral mottling
    for (let row = 0; row < 6; row++) {
      const y = (row / 6) * size;
      ctx.fillStyle = 'rgba(95,88,78,0.2)';
      ctx.fillRect(0, y, size, 2);
      bctx.fillStyle = '#484848';
      bctx.fillRect(0, y, size, 3);
      const off = (row % 2) * 32;
      for (let col = 0; col < 4; col++) {
        const x = (col * 64 + off + rand() * 6) % size;
        ctx.fillStyle = 'rgba(90,84,74,0.18)';
        ctx.fillRect(x, y, 2, size / 6);
        bctx.fillStyle = '#4a4a4a';
        bctx.fillRect(x, y, 2, size / 6);
      }
    }
    // Weathering stains, lichen & pitted pores
    for (let i = 0; i < 420; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 1.5 + rand() * 5;
      const v = rand();
      ctx.fillStyle =
        v < 0.35
          ? 'rgba(110,104,92,0.22)'
          : v < 0.52
          ? 'rgba(128,142,102,0.18)'
          : 'rgba(248,244,235,0.18)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      const bv = v < 0.4 ? 95 : 155;
      bctx.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
      bctx.beginPath();
      bctx.arc(x, y, r * 0.8, 0, Math.PI * 2);
      bctx.fill();
    }
    // Hairline cracks
    for (let i = 0; i < 16; i++) {
      let cx = rand() * size;
      let cy = rand() * size;
      ctx.strokeStyle = 'rgba(65,58,48,0.34)';
      ctx.lineWidth = 1.1;
      bctx.strokeStyle = 'rgba(42,42,42,0.55)';
      bctx.lineWidth = 1.5;
      ctx.beginPath();
      bctx.beginPath();
      ctx.moveTo(cx, cy);
      bctx.moveTo(cx, cy);
      for (let s = 0; s < 5; s++) {
        cx += (rand() - 0.5) * 26;
        cy += 6 + rand() * 14;
        ctx.lineTo(cx, cy);
        bctx.lineTo(cx, cy);
      }
      ctx.stroke();
      bctx.stroke();
    }
  } else if (kind === 'wood') {
    ctx.fillStyle = '#d6c8b8';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#848484';
    bctx.fillRect(0, 0, size, size);

    // Aged split planks & wood grain streaks
    for (let p = 0; p < 5; p++) {
      const px = (p / 5) * size;
      ctx.fillStyle = `rgba(${180 + Math.floor(rand() * 35)},${165 + Math.floor(rand() * 30)},${150 + Math.floor(rand() * 25)},0.35)`;
      ctx.fillRect(px, 0, size / 5 - 2, size);
      ctx.fillStyle = 'rgba(55,38,22,0.38)';
      ctx.fillRect(px, 0, 2.2, size);
      bctx.fillStyle = '#404040';
      bctx.fillRect(px, 0, 2.5, size);
    }
    for (let i = 0; i < 180; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const len = 24 + rand() * 70;
      ctx.strokeStyle = rand() < 0.65 ? 'rgba(80,55,32,0.22)' : 'rgba(242,230,214,0.18)';
      ctx.lineWidth = 1 + rand() * 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rand() - 0.5) * 4, y + len);
      ctx.stroke();

      const bv = rand() < 0.5 ? 105 : 152;
      bctx.strokeStyle = `rgba(${bv},${bv},${bv},0.35)`;
      bctx.lineWidth = 1.1;
      bctx.beginPath();
      bctx.moveTo(x, y);
      bctx.lineTo(x, y + len);
      bctx.stroke();
    }
    // Wood knots & damp rot stains
    for (let i = 0; i < 12; i++) {
      const kx = rand() * size;
      const ky = rand() * size;
      ctx.strokeStyle = 'rgba(60,40,22,0.3)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(kx, ky, 4 + rand() * 4, 8 + rand() * 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    // 'roof' — weathered overlapping old shingles with moss & chipped tiles
    ctx.fillStyle = '#cfc9be';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, size, size);

    const rows = 8;
    const cols = 8;
    const rh = size / rows;
    const cw = size / cols;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      const off = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * cw + off;
        const missing = rand() < 0.1;
        const v = missing ? 112 : 184 + Math.floor(rand() * 42);
        ctx.fillStyle = `rgb(${v},${v - 2},${v - 6})`;
        ctx.fillRect(x + 1, y + 1, cw - 2, rh - 2);

        const bv = missing ? 64 : 138 + Math.floor(rand() * 34);
        bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bctx.fillRect(x + 1, y + 1, cw - 2, rh - 3);

        // Dark overlap shadow at bottom of shingle row
        ctx.fillStyle = 'rgba(42,38,34,0.34)';
        ctx.fillRect(x, y + rh - 3, cw, 3);
        bctx.fillStyle = '#484848';
        bctx.fillRect(x, y + rh - 3, cw, 3);

        // Occasional moss blotch on old shingles
        if (rand() < 0.24) {
          ctx.fillStyle = 'rgba(116,144,92,0.3)';
          ctx.beginPath();
          ctx.arc(x + cw * 0.5, y + rh * 0.65, cw * 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;
  map.needsUpdate = true;

  const bump = new THREE.CanvasTexture(b);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.anisotropy = maxAnisotropy;
  bump.needsUpdate = true;

  const pair = { map, bump };
  texCache.set(kind, pair);
  return pair;
}

function inferPbr(
  c: number,
  e: number
): {
  roughness: number;
  metalness: number;
  emissiveIntensity: number;
  clearcoat?: number;
  tex?: SurfaceTexKind;
} {
  if (e > 0) {
    return { roughness: 0.28, metalness: 0.2, emissiveIntensity: 0.78 };
  }
  // Gold / brass / bronze accents
  if (
    c === 0xffd23a ||
    c === 0xf2c94c ||
    c === 0xd9a85c ||
    c === 0xc9a35a ||
    c === 0xffd08a ||
    c === 0xffe066 ||
    c === 0xd9b860 ||
    c === 0xd99f26 ||
    c === 0xd4a024 ||
    c === 0x8e7444 ||
    c === 0x76623a ||
    c === 0x7d683e ||
    c === 0x685734
  ) {
    return { roughness: 0.4, metalness: 0.72, emissiveIntensity: 0 };
  }
  // Steel / silver / wrought iron
  if (c === 0xcfd8dc || c === 0xb0b8c8 || c === 0xaab4bc || c === 0x8c949c || c === 0xaaaaaa) {
    return { roughness: 0.32, metalness: 0.82, emissiveIntensity: 0 };
  }
  if (
    c === 0x2d2d33 ||
    c === 0x3a3a42 ||
    c === 0x222233 ||
    c === 0x555560 ||
    c === 0x2d2d34 ||
    c === 0x3b3b44 ||
    c === 0x4a403a ||
    c === 0x343238
  ) {
    return { roughness: 0.48, metalness: 0.68, emissiveIntensity: 0 };
  }
  // Ancient weathered slate / terracotta / shingle roofs
  if (
    c === 0x4b535e ||
    c === 0x3e4652 ||
    c === 0x56606d ||
    c === 0x444c56 ||
    c === 0x3d444c ||
    c === 0x464d54 ||
    c === 0x444b54 ||
    c === 0x3b424b ||
    c === 0x4e555e ||
    c === 0x383e46 ||
    c === 0x8e523a ||
    c === 0x9c5b40 ||
    c === 0x734b33 ||
    c === 0x7e5b38 ||
    c === 0x624833 ||
    c === 0x764936 ||
    c === 0x694230 ||
    c === 0x6f5138 ||
    c === 0x533b29 ||
    c === 0x6b4332 ||
    c === 0x5c3c2c ||
    c === 0x6f4a32 ||
    c === 0x4d6858 ||
    c === 0x3e5c4e ||
    c === 0x5b7460 ||
    c === 0x465d4b ||
    c === 0x3a5141 ||
    c === 0x526952 ||
    c === 0x415648 ||
    c === 0x4d5f4e ||
    c === 0x7c5a38 ||
    c === 0x5c4430 ||
    c === 0x45454e
  ) {
    return { roughness: 0.82, metalness: 0.03, emissiveIntensity: 0, tex: 'roof' };
  }
  if (c === 0x3ac0ff || c === 0x4fc3f7 || c === 0x66e0ff || c === 0x3ec6ff) {
    return { roughness: 0.14, metalness: 0.2, emissiveIntensity: 0, clearcoat: 0.82 };
  }
  // Aged timber / wood
  if (
    c === 0x6b4a2a ||
    c === 0x7a4a22 ||
    c === 0x8a5a2b ||
    c === 0x8d5a2b ||
    c === 0xa9713a ||
    c === 0xb07a3c ||
    c === 0x4a2f1a ||
    c === 0x5c2e14 ||
    c === 0x6b472a ||
    c === 0x5a3a20 ||
    c === 0x7a4e2c ||
    c === 0x5c3c22 ||
    c === 0x4f321b ||
    c === 0x4f3622 ||
    c === 0x432e1d ||
    c === 0x5b422b ||
    c === 0x3a281a ||
    c === 0x634b35 ||
    c === 0x543a24 ||
    c === 0x47301d ||
    c === 0x63472d ||
    c === 0x3d2918 ||
    c === 0x5c4632 ||
    c === 0x362415
  ) {
    return { roughness: 0.86, metalness: 0.02, emissiveIntensity: 0, tex: 'wood' };
  }
  // Weathered limestone / stone / crumbling plaster
  if (
    c === 0xcbc2ae ||
    c === 0xded6c4 ||
    c === 0xe6decb ||
    c === 0xa39d90 ||
    c === 0x7e786a ||
    c === 0x8f8778 ||
    c === 0xd9d4c4 ||
    c === 0x8a8070 ||
    c === 0xe2dac8 ||
    c === 0xd8cfbc ||
    c === 0xeae2d0 ||
    c === 0xebe4d4 ||
    c === 0xf7f0e2 ||
    c === 0xc4bca8 ||
    c === 0xd8d0be ||
    c === 0xb7ae9b ||
    c === 0xa89f8c ||
    c === 0x9c9380 ||
    c === 0xc2b8a3 ||
    c === 0xc9c0ab ||
    c === 0xbdb49f ||
    c === 0xd4cbb6 ||
    c === 0xb2a994 ||
    c === 0xc2b9a5 ||
    c === 0x8f8878 ||
    c === 0x827b6d ||
    c === 0x756f62 ||
    c === 0x999180 ||
    c === 0x6b6559 ||
    c === 0x6e6659 ||
    c === 0x5c554a ||
    c === 0x7c7263 ||
    c === 0x8e8676 ||
    c === 0x6f685a ||
    c === 0x5e584c ||
    c === 0x7a7364 ||
    c === 0x9b9384 ||
    c === 0xa8a08e
  ) {
    return { roughness: 0.9, metalness: 0.03, emissiveIntensity: 0, tex: 'stone' };
  }
  return { roughness: 0.78, metalness: 0.04, emissiveIntensity: 0 };
}

function buildStdMaterial(c: number, e: number, opts: MatOpts): THREE.MeshStandardMaterial {
  const inf = inferPbr(c, e);
  const roughness = opts.roughness ?? inf.roughness;
  const metalness = opts.metalness ?? inf.metalness;
  const emissiveIntensity = opts.emissiveIntensity ?? inf.emissiveIntensity;
  const transparent = opts.transparent ?? false;
  const opacity = opts.opacity ?? 1;
  const side = opts.side ?? THREE.FrontSide;
  const depthWrite = opts.depthWrite ?? !transparent;
  const polygonOffset = opts.polygonOffset ?? false;
  const polygonOffsetFactor = opts.polygonOffsetFactor ?? 0;
  const polygonOffsetUnits = opts.polygonOffsetUnits ?? 0;
  const flatShading = opts.flatShading ?? false;
  const clearcoat = opts.clearcoat ?? inf.clearcoat ?? 0;

  const texKind = opts.tex === 'none' ? undefined : opts.tex ?? inf.tex;
  let map: THREE.Texture | undefined;
  let bumpMap: THREE.Texture | undefined;
  let bumpScale = 0;

  if (texKind) {
    const pair = getSurfaceTextures(texKind);
    if (opts.texRepeat && opts.texRepeat !== 1) {
      map = pair.map.clone();
      map.repeat.set(opts.texRepeat, opts.texRepeat);
      map.needsUpdate = true;
      if (pair.bump) {
        bumpMap = pair.bump.clone();
        bumpMap.repeat.set(opts.texRepeat, opts.texRepeat);
        bumpMap.needsUpdate = true;
      }
    } else {
      map = pair.map;
      bumpMap = pair.bump;
    }
    bumpScale =
      opts.bumpScale ??
      (texKind === 'stone' ? 0.028 : texKind === 'roof' ? 0.024 : texKind === 'wood' ? 0.02 : 0.012);
  }

  const common: THREE.MeshStandardMaterialParameters = {
    color: c,
    emissive: e,
    emissiveIntensity,
    roughness,
    metalness,
    transparent,
    opacity,
    side,
    depthWrite,
    polygonOffset,
    polygonOffsetFactor,
    polygonOffsetUnits,
    flatShading,
    ...(map ? { map } : {}),
    ...(bumpMap ? { bumpMap, bumpScale } : {}),
  };
  if (clearcoat > 0) {
    return new THREE.MeshPhysicalMaterial({
      ...common,
      clearcoat,
      clearcoatRoughness: opts.clearcoatRoughness ?? 0.24,
    });
  }
  return new THREE.MeshStandardMaterial(common);
}

function matKey(c: number, e: number, opts: MatOpts): string {
  const inf = inferPbr(c, e);
  const r = (opts.roughness ?? inf.roughness).toFixed(2);
  const m = (opts.metalness ?? inf.metalness).toFixed(2);
  const t = opts.transparent ? 1 : 0;
  const o = (opts.opacity ?? 1).toFixed(2);
  const s = opts.side ?? THREE.FrontSide;
  const dw = (opts.depthWrite ?? !opts.transparent) ? 1 : 0;
  const po = opts.polygonOffset ? 1 : 0;
  const pof = opts.polygonOffsetFactor ?? 0;
  const fs = opts.flatShading ? 1 : 0;
  const cc = (opts.clearcoat ?? inf.clearcoat ?? 0).toFixed(2);
  const tx = opts.tex === 'none' ? 'none' : opts.tex ?? inf.tex ?? '';
  const tr = opts.texRepeat ?? 1;
  return `${c}|${e}|${r}|${m}|${t}|${o}|${s}|${dw}|${po}|${pof}|${fs}|${cc}|${tx}|${tr}`;
}

export function pbrMat(c: number, e = 0, opts: MatOpts = {}): THREE.MeshStandardMaterial {
  if (!opts.unique) {
    const key = matKey(c, e, opts);
    const cached = sharedMats.get(key);
    if (cached) return cached;
    const m = buildStdMaterial(c, e, opts);
    sharedMats.set(key, m);
    return m;
  }
  return buildStdMaterial(c, e, opts);
}

export function createLocalMatFactory() {
  const local = new Map<string, THREE.MeshStandardMaterial>();
  return (c: number, e = 0, opts: MatOpts = {}): THREE.MeshStandardMaterial => {
    const key = matKey(c, e, opts);
    const hit = local.get(key);
    if (hit && !opts.unique) return hit;
    const m = buildStdMaterial(c, e, opts);
    if (!opts.unique) local.set(key, m);
    return m;
  };
}

// Geometry helpers
const geoCache = new Map<string, THREE.BufferGeometry>();

export function gBox(w: number, h: number, d: number): THREE.BoxGeometry {
  const key = `B|${w.toFixed(4)}|${h.toFixed(4)}|${d.toFixed(4)}`;
  let g = geoCache.get(key) as THREE.BoxGeometry | undefined;
  if (!g) {
    g = new THREE.BoxGeometry(w, h, d);
    geoCache.set(key, g);
  }
  return g;
}

export function gCyl(rTop: number, rBot: number, h: number, s = 10, open = false): THREE.CylinderGeometry {
  const key = `C|${rTop.toFixed(4)}|${rBot.toFixed(4)}|${h.toFixed(4)}|${s}|${open ? 1 : 0}`;
  let g = geoCache.get(key) as THREE.CylinderGeometry | undefined;
  if (!g) {
    g = new THREE.CylinderGeometry(rTop, rBot, h, s, 1, open);
    geoCache.set(key, g);
  }
  return g;
}

export function gCone(r: number, h: number, s = 8, open = false): THREE.ConeGeometry {
  const key = `K|${r.toFixed(4)}|${h.toFixed(4)}|${s}|${open ? 1 : 0}`;
  let g = geoCache.get(key) as THREE.ConeGeometry | undefined;
  if (!g) {
    g = new THREE.ConeGeometry(r, h, s, 1, open);
    geoCache.set(key, g);
  }
  return g;
}

export function gSph(r: number, w = 14, h = 10): THREE.SphereGeometry {
  const key = `S|${r.toFixed(4)}|${w}|${h}`;
  let g = geoCache.get(key) as THREE.SphereGeometry | undefined;
  if (!g) {
    g = new THREE.SphereGeometry(r, w, h);
    geoCache.set(key, g);
  }
  return g;
}

export function gTorus(r: number, tube: number, rs = 8, ts = 28, arc = Math.PI * 2): THREE.TorusGeometry {
  const key = `T|${r.toFixed(4)}|${tube.toFixed(4)}|${rs}|${ts}|${arc.toFixed(4)}`;
  let g = geoCache.get(key) as THREE.TorusGeometry | undefined;
  if (!g) {
    g = new THREE.TorusGeometry(r, tube, rs, ts, arc);
    geoCache.set(key, g);
  }
  return g;
}

/**
 * Classic Ancient pitched hipped / gabled roof (no upturned Chinese corners).
 * Origin sits at y = 0 at the eave plane and rises cleanly to y = h at the ridge.
 */
export function gAncientRoof(w: number, d: number, h: number): THREE.BufferGeometry {
  const key = `AR2|${w.toFixed(3)}|${d.toFixed(3)}|${h.toFixed(3)}`;
  const hit = geoCache.get(key);
  if (hit) return hit;

  const seg = 6;
  const hw = w * 0.5;
  const hd = d * 0.5;
  const lip = 0.016;
  const ridgeHalf = Math.max(0, (w - d) * 0.42);

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iz = 0; iz <= seg; iz++) {
    const vz = iz / seg;
    const nz = vz * 2 - 1;
    for (let ix = 0; ix <= seg; ix++) {
      const vx = ix / seg;
      const nx = vx * 2 - 1;

      const x = nx * hw;
      const z = nz * hd;

      const dxRidge = Math.max(0, Math.abs(x) - ridgeHalf);
      const dxMax = Math.max(0.001, hw - ridgeHalf);
      const rNorm = Math.min(1, Math.max(dxRidge / dxMax, Math.abs(nz)));
      const y = h * Math.max(0, 1 - rNorm);

      positions.push(x, y, z);
      uvs.push(vx * 2.2, rNorm * 1.8);
    }
  }

  for (let iz = 0; iz < seg; iz++) {
    for (let ix = 0; ix < seg; ix++) {
      const a = iz * (seg + 1) + ix;
      const b = a + 1;
      const c = a + (seg + 1);
      const dIdx = c + 1;
      indices.push(a, c, b, b, c, dIdx);
    }
  }

  // Closed vertical eave fascia rim around all 4 edges (y: 0 down to -lip)
  const addQuad = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number]
  ) => {
    const base = positions.length / 3;
    positions.push(...p0, ...p1, ...p2, ...p3);
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };

  addQuad([-hw, 0, hd], [-hw, -lip, hd], [hw, -lip, hd], [hw, 0, hd]); // +Z front
  addQuad([hw, 0, -hd], [hw, -lip, -hd], [-hw, -lip, -hd], [-hw, 0, -hd]); // -Z back
  addQuad([hw, 0, hd], [hw, -lip, hd], [hw, -lip, -hd], [hw, 0, -hd]); // +X right
  addQuad([-hw, 0, -hd], [-hw, -lip, -hd], [-hw, -lip, hd], [-hw, 0, hd]); // -X left
  addQuad([-hw, -lip, -hd], [hw, -lip, -hd], [hw, -lip, hd], [-hw, -lip, hd]); // -Y soffit cap

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geoCache.set(key, geo);
  return geo;
}

/**
 * Ancient Bronze Alchemy Cauldron via LatheGeometry.
 */
export function gCauldron(scale = 1): THREE.LatheGeometry {
  const key = `CLD|${scale.toFixed(3)}`;
  const hit = geoCache.get(key) as THREE.LatheGeometry | undefined;
  if (hit) return hit;

  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.11 * scale, 0.01 * scale),
    new THREE.Vector2(0.19 * scale, 0.07 * scale),
    new THREE.Vector2(0.21 * scale, 0.14 * scale),
    new THREE.Vector2(0.16 * scale, 0.21 * scale),
    new THREE.Vector2(0.19 * scale, 0.24 * scale),
    new THREE.Vector2(0.14 * scale, 0.24 * scale),
    new THREE.Vector2(0.13 * scale, 0.19 * scale),
    new THREE.Vector2(0.0, 0.18 * scale),
  ];
  const g = new THREE.LatheGeometry(pts, 16);
  g.computeVertexNormals();
  geoCache.set(key, g);
  return g;
}

/**
 * Classical sculpted ceramic amphora / potion gourd via LatheGeometry.
 */
export function gGourd(scale = 1): THREE.LatheGeometry {
  const key = `GRD|${scale.toFixed(3)}`;
  const hit = geoCache.get(key) as THREE.LatheGeometry | undefined;
  if (hit) return hit;

  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.08 * scale, 0.02 * scale),
    new THREE.Vector2(0.11 * scale, 0.08 * scale),
    new THREE.Vector2(0.055 * scale, 0.15 * scale),
    new THREE.Vector2(0.078 * scale, 0.21 * scale),
    new THREE.Vector2(0.042 * scale, 0.27 * scale),
    new THREE.Vector2(0.024 * scale, 0.3 * scale),
    new THREE.Vector2(0.0, 0.3 * scale),
  ];
  const g = new THREE.LatheGeometry(pts, 14);
  g.computeVertexNormals();
  geoCache.set(key, g);
  return g;
}

export function mkMesh(
  geo: THREE.BufferGeometry,
  c: number,
  x = 0,
  y = 0,
  z = 0,
  parent?: THREE.Object3D | null,
  e = 0,
  opts?: MatOpts,
  matFactory?: (c: number, e?: number, opts?: MatOpts) => THREE.MeshStandardMaterial
): THREE.Mesh {
  const m = new THREE.Mesh(geo, matFactory ? matFactory(c, e, opts) : pbrMat(c, e, opts));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}

export function grp(p: THREE.Object3D, x = 0, y = 0, z = 0): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  p.add(g);
  return g;
}

export function dimColor(c: number): number {
  return (c >> 1) & 0x7f7f7f;
}

export function createLabelSprite(text: string, widthScale: number): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 144;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);

  const rx = 16;
  const ry = 14;
  const rw = c.width - 32;
  const rh = c.height - 28;
  const rad = 24;
  ctx.beginPath();
  ctx.moveTo(rx + rad, ry);
  ctx.lineTo(rx + rw - rad, ry);
  ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + rad);
  ctx.lineTo(rx + rw, ry + rh - rad);
  ctx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - rad, ry + rh);
  ctx.lineTo(rx + rad, ry + rh);
  ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - rad);
  ctx.lineTo(rx, ry + rad);
  ctx.quadraticCurveTo(rx, ry, rx + rad, ry);
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, ry, 0, ry + rh);
  grad.addColorStop(0, 'rgba(68, 42, 22, 0.94)');
  grad.addColorStop(1, 'rgba(38, 22, 11, 0.95)');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = '#f2c663';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.font = '700 58px "Noto Serif Thai", "Noto Sans Thai", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillText(text, c.width / 2, c.height / 2 + 3);
  ctx.fillStyle = '#faf0d7';
  ctx.fillText(text, c.width / 2, c.height / 2);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  sprite.scale.set(widthScale, (widthScale * c.height) / c.width, 1);
  return sprite;
}

let sharedShadowTex: THREE.CanvasTexture | null = null;
let sharedShadowMat: THREE.MeshBasicMaterial | null = null;

export function getSoftShadowMaterial(): THREE.MeshBasicMaterial {
  if (sharedShadowMat) return sharedShadowMat;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  g.addColorStop(0, 'rgba(18, 12, 6, 0.42)');
  g.addColorStop(0.55, 'rgba(18, 12, 6, 0.22)');
  g.addColorStop(1, 'rgba(18, 12, 6, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);

  sharedShadowTex = new THREE.CanvasTexture(c);
  sharedShadowTex.colorSpace = THREE.SRGBColorSpace;
  sharedShadowMat = new THREE.MeshBasicMaterial({
    map: sharedShadowTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  return sharedShadowMat;
}

const shadowGeo = new THREE.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2);

export function createBlobShadow(scale = 1): THREE.Mesh {
  const m = new THREE.Mesh(shadowGeo, getSoftShadowMaterial());
  m.position.y = 0.014;
  m.scale.setScalar(scale);
  m.castShadow = false;
  m.receiveShadow = false;
  m.renderOrder = 1;
  return m;
}
