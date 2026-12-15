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

/** Minimum vertical clearance and polygonOffset presets to prevent floor/stair Z-fighting. */
export const FLOOR_ZFIGHT_CLEARANCE = 0.006;

export const GROUND_STEP_MAT: Pick<MatOpts, 'polygonOffset' | 'polygonOffsetFactor' | 'polygonOffsetUnits'> = {
  polygonOffset: true,
  polygonOffsetFactor: -1,
  polygonOffsetUnits: -1,
};

export const SURFACE_OVERLAY_MAT: Pick<MatOpts, 'polygonOffset' | 'polygonOffsetFactor' | 'polygonOffsetUnits'> = {
  polygonOffset: true,
  polygonOffsetFactor: -2,
  polygonOffsetUnits: -2,
};

const sharedMats = new Map<string, THREE.MeshStandardMaterial>();
const clonedMaps = new Set<THREE.CanvasTexture>();
let maxAnisotropy = 8;

export function setMaxAnisotropy(val: number): void {
  maxAnisotropy = Math.max(1, Math.min(8, val));
  texCache.forEach(({ map }) => {
    map.anisotropy = maxAnisotropy;
    map.needsUpdate = true;
  });
  clonedMaps.forEach((map) => {
    map.anisotropy = maxAnisotropy;
    map.needsUpdate = true;
  });
}

export function registerProceduralTexture(tex: THREE.CanvasTexture, isColor = true): THREE.CanvasTexture {
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  clonedMaps.add(tex);
  return tex;
}

export function isSharedTexture(tex: THREE.Texture | null | undefined): boolean {
  if (!tex) return false;
  if (tex === sharedShadowTex) return true;
  if (clonedMaps.has(tex as THREE.CanvasTexture)) return true;
  for (const pair of texCache.values()) {
    if (pair.map === tex) return true;
  }
  return false;
}

const MAT_TEX_SLOTS = [
  'map',
  'alphaMap',
  'emissiveMap',
  'roughnessMap',
  'metalnessMap',
  'bumpMap',
  'normalMap',
  'envMap',
] as const;

export function disposeNonSharedSubtree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const anyObj = obj as THREE.Mesh & THREE.Sprite & THREE.Line & THREE.Points;
    const geo = anyObj.geometry;
    if (geo && !geo.userData?.sharedGeo) {
      geo.dispose();
    }
    const rawMat = anyObj.material;
    if (!rawMat) return;
    const mats = Array.isArray(rawMat) ? rawMat : [rawMat];
    for (const mat of mats) {
      if (!mat || mat.userData?.sharedMat) continue;
      const rec = mat as unknown as Record<string, unknown>;
      for (const slot of MAT_TEX_SLOTS) {
        const tex = rec[slot] as THREE.Texture | undefined;
        if (tex && tex.isTexture && !isSharedTexture(tex)) {
          tex.dispose();
        }
      }
      mat.dispose();
    }
  });
}

export function restoreMaterialsAfterContextLoss(): void {
  texCache.forEach(({ map }) => {
    map.anisotropy = maxAnisotropy;
    map.needsUpdate = true;
  });
  clonedMaps.forEach((map) => {
    map.anisotropy = maxAnisotropy;
    map.needsUpdate = true;
  });
  if (sharedShadowTex) {
    sharedShadowTex.needsUpdate = true;
  }
  sharedMats.forEach((mat) => {
    mat.needsUpdate = true;
  });
  if (sharedShadowMat) {
    sharedShadowMat.needsUpdate = true;
  }
}

interface TexPair {
  map: THREE.CanvasTexture;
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

  const size = 512;
  const sc = size / 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const rand = seededNoise(
    kind === 'grass' ? 101 : kind === 'stone' ? 202 : kind === 'wood' ? 303 : 404
  );

  if (kind === 'grass') {
    ctx.fillStyle = '#e5ecd8';
    ctx.fillRect(0, 0, size, size);

    // Soft dappled meadow patches
    for (let i = 0; i < 48; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = (18 + rand() * 38) * sc;
      const tone = rand() < 0.5 ? 'rgba(182,205,158,0.34)' : 'rgba(250,254,238,0.28)';
      for (const ox of [-size, 0, size]) {
        for (const oy of [-size, 0, size]) {
          const g = ctx.createRadialGradient(x + ox, y + oy, 2 * sc, x + ox, y + oy, r);
          g.addColorStop(0, tone);
          g.addColorStop(1, 'rgba(230,235,220,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // Fine crisp grass blades & sunlit clover flecks
    for (let i = 0; i < 940; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const h = (4 + rand() * 7.5) * sc;
      const lean = (rand() - 0.5) * 4 * sc;
      ctx.strokeStyle = rand() < 0.52 ? 'rgba(148,176,124,0.54)' : 'rgba(253,255,244,0.46)';
      ctx.lineWidth = 1.18 * sc;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + lean, y - h);
      ctx.stroke();
    }
  } else if (kind === 'stone') {
    ctx.fillStyle = '#ebe6dc';
    ctx.fillRect(0, 0, size, size);

    // Clean dressed ashlar stone courses
    for (let row = 0; row < 6; row++) {
      const y = (row / 6) * size;
      ctx.fillStyle = 'rgba(130,122,108,0.18)';
      ctx.fillRect(0, y, size, 2 * sc);
      const off = (row % 2) * 32 * sc;
      for (let col = 0; col < 4; col++) {
        const x = (col * 64 * sc + off) % size;
        ctx.fillStyle = 'rgba(130,122,108,0.15)';
        ctx.fillRect(x, y, 2 * sc, size / 6);
      }
    }
    // Crisp mineral speckles
    for (let i = 0; i < 280; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = (1.4 + rand() * 3.0) * sc;
      ctx.fillStyle = rand() < 0.5 ? 'rgba(170,162,148,0.15)' : 'rgba(255,252,244,0.19)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'wood') {
    ctx.fillStyle = '#e6d6c3';
    ctx.fillRect(0, 0, size, size);

    // Clean planed timber planks & gentle grain
    for (let p = 0; p < 5; p++) {
      const px = (p / 5) * size;
      ctx.fillStyle = `rgba(${210 + Math.floor(rand() * 24)},${192 + Math.floor(rand() * 22)},${170 + Math.floor(rand() * 20)},0.3)`;
      ctx.fillRect(px, 0, size / 5 - 2 * sc, size);
      ctx.fillStyle = 'rgba(95,64,38,0.24)';
      ctx.fillRect(px, 0, 2 * sc, size);
    }
    for (let i = 0; i < 180; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const len = (28 + rand() * 64) * sc;
      ctx.strokeStyle = rand() < 0.55 ? 'rgba(120,84,50,0.15)' : 'rgba(255,244,230,0.19)';
      ctx.lineWidth = (0.9 + rand() * 0.9) * sc;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rand() - 0.5) * 2 * sc, y + len);
      ctx.stroke();
    }
  } else {
    // 'roof' — clean glazed overlapping ceramic/slate roof tiles
    ctx.fillStyle = '#e2dfd6';
    ctx.fillRect(0, 0, size, size);

    const rows = 8;
    const cols = 8;
    const rh = size / rows;
    const cw = size / cols;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      const off = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * cw + off;
        const v = 212 + Math.floor(rand() * 26);
        ctx.fillStyle = `rgb(${v},${v},${v - 2})`;
        ctx.fillRect(x + 1 * sc, y + 1 * sc, cw - 2 * sc, rh - 2 * sc);

        // Subtle sunlit glazed edge & shadow line under each tile course
        ctx.fillStyle = 'rgba(255,253,246,0.22)';
        ctx.fillRect(x + 1.5 * sc, y + 1.2 * sc, cw - 3 * sc, 2.0 * sc);
        ctx.fillStyle = 'rgba(48,44,40,0.3)';
        ctx.fillRect(x, y + rh - 2.6 * sc, cw, 2.6 * sc);
      }
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.anisotropy = maxAnisotropy;
  map.needsUpdate = true;

  const pair = { map };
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
    return { roughness: 0.24, metalness: 0.22, emissiveIntensity: 0.88 };
  }
  // Gold / brass / bronze accents
  if (
    c === 0xffd23a ||
    c === 0xf2c94c ||
    c === 0xe5b84b ||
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
    return { roughness: 0.28, metalness: 0.82, emissiveIntensity: 0 };
  }
  // Steel / silver / wrought iron
  if (c === 0xcfd8dc || c === 0xb0b8c8 || c === 0xaab4bc || c === 0x8c949c || c === 0xaaaaaa) {
    return { roughness: 0.28, metalness: 0.85, emissiveIntensity: 0 };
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
    return { roughness: 0.45, metalness: 0.68, emissiveIntensity: 0 };
  }
  // Glazed ceramic / slate / terracotta roofs
  if (
    c === 0x3b5978 ||
    c === 0x334d68 ||
    c === 0x446688 ||
    c === 0x9c4835 ||
    c === 0x8a3e2d ||
    c === 0xab543f ||
    c === 0x2f7d5c ||
    c === 0x286e50 ||
    c === 0x388c68 ||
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
    return { roughness: 0.54, metalness: 0.08, emissiveIntensity: 0, clearcoat: 0.36, tex: 'roof' };
  }
  if (c === 0x3ac0ff || c === 0x4fc3f7 || c === 0x66e0ff || c === 0x3ec6ff) {
    return { roughness: 0.14, metalness: 0.2, emissiveIntensity: 0, clearcoat: 0.82 };
  }
  // Warm planed timber / cedar wood
  if (
    c === 0x6b4426 ||
    c === 0x5c391e ||
    c === 0x784e2d ||
    c === 0x4f3018 ||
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
    return { roughness: 0.78, metalness: 0.03, emissiveIntensity: 0, tex: 'wood' };
  }
  // Clean limestone / ivory plaster
  if (
    c === 0xf5ecd8 ||
    c === 0xf0e6d2 ||
    c === 0xeae0ca ||
    c === 0xf8f1e2 ||
    c === 0xbeb5a1 ||
    c === 0xb5ac98 ||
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
    return { roughness: 0.84, metalness: 0.03, emissiveIntensity: 0, tex: 'stone' };
  }
  return { roughness: 0.76, metalness: 0.04, emissiveIntensity: 0 };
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
  const flatShading = opts.flatShading ?? true;
  const clearcoat = opts.clearcoat ?? inf.clearcoat ?? 0;

  const texKind = opts.tex === 'none' ? undefined : opts.tex ?? inf.tex;
  let map: THREE.Texture | undefined;

  if (texKind) {
    const pair = getSurfaceTextures(texKind);
    if (opts.texRepeat && opts.texRepeat !== 1) {
      const cloned = pair.map.clone();
      cloned.repeat.set(opts.texRepeat, opts.texRepeat);
      cloned.anisotropy = maxAnisotropy;
      cloned.minFilter = THREE.LinearMipmapLinearFilter;
      cloned.magFilter = THREE.LinearFilter;
      cloned.needsUpdate = true;
      clonedMaps.add(cloned);
      map = cloned;
    } else {
      map = pair.map;
    }
  }

  const common: THREE.MeshStandardMaterialParameters = {
    color: c,
    emissive: e,
    emissiveIntensity,
    roughness: clearcoat > 0 ? Math.max(0.08, roughness * (1 - clearcoat * 0.28)) : roughness,
    metalness: clearcoat > 0 ? Math.min(0.95, metalness + clearcoat * 0.08) : metalness,
    transparent,
    opacity,
    side,
    depthWrite,
    polygonOffset,
    polygonOffsetFactor,
    polygonOffsetUnits,
    flatShading,
    ...(map ? { map } : {}),
  };
  return new THREE.MeshStandardMaterial(common);
}

function matKey(c: number, e: number, opts: MatOpts): string {
  const inf = inferPbr(c, e);
  const cc = opts.clearcoat ?? inf.clearcoat ?? 0;
  const baseR = opts.roughness ?? inf.roughness;
  const baseM = opts.metalness ?? inf.metalness;
  const r = (cc > 0 ? Math.max(0.08, baseR * (1 - cc * 0.28)) : baseR).toFixed(2);
  const m = (cc > 0 ? Math.min(0.95, baseM + cc * 0.08) : baseM).toFixed(2);
  const t = opts.transparent ? 1 : 0;
  const o = (opts.opacity ?? 1).toFixed(2);
  const s = opts.side ?? THREE.FrontSide;
  const dw = (opts.depthWrite ?? !opts.transparent) ? 1 : 0;
  const po = opts.polygonOffset ? 1 : 0;
  const pof = opts.polygonOffsetFactor ?? 0;
  const pou = opts.polygonOffsetUnits ?? 0;
  const fs = (opts.flatShading ?? true) ? 1 : 0;
  const tx = opts.tex === 'none' ? 'none' : opts.tex ?? inf.tex ?? '';
  const tr = opts.texRepeat ?? 1;
  return `${c}|${e}|${r}|${m}|${t}|${o}|${s}|${dw}|${po}|${pof}|${pou}|${fs}|${tx}|${tr}`;
}

export function pbrMat(c: number, e = 0, opts: MatOpts = {}): THREE.MeshStandardMaterial {
  if (!opts.unique) {
    const key = matKey(c, e, opts);
    const cached = sharedMats.get(key);
    if (cached) return cached;
    const m = buildStdMaterial(c, e, opts);
    m.userData.sharedMat = true;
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

function regGeo<T extends THREE.BufferGeometry>(key: string, g: T): T {
  g.userData.sharedGeo = true;
  geoCache.set(key, g);
  return g;
}

export function gBox(w: number, h: number, d: number): THREE.BoxGeometry {
  const key = `B|${w.toFixed(4)}|${h.toFixed(4)}|${d.toFixed(4)}`;
  let g = geoCache.get(key) as THREE.BoxGeometry | undefined;
  if (!g) {
    g = regGeo(key, new THREE.BoxGeometry(w, h, d));
  }
  return g;
}

export function gCyl(rTop: number, rBot: number, h: number, s = 6, open = false): THREE.CylinderGeometry {
  const seg = Math.max(3, Math.min(12, s));
  const key = `C|${rTop.toFixed(4)}|${rBot.toFixed(4)}|${h.toFixed(4)}|${seg}|${open ? 1 : 0}`;
  let g = geoCache.get(key) as THREE.CylinderGeometry | undefined;
  if (!g) {
    g = regGeo(key, new THREE.CylinderGeometry(rTop, rBot, h, seg, 1, open));
  }
  return g;
}

export function gCone(r: number, h: number, s = 5, open = false): THREE.ConeGeometry {
  const seg = Math.max(3, Math.min(6, s));
  const key = `K|${r.toFixed(4)}|${h.toFixed(4)}|${seg}|${open ? 1 : 0}`;
  let g = geoCache.get(key) as THREE.ConeGeometry | undefined;
  if (!g) {
    g = regGeo(key, new THREE.ConeGeometry(r, h, seg, 1, open));
  }
  return g;
}

export function gIco(r: number, detail = 0): THREE.IcosahedronGeometry {
  const key = `ICO|${r.toFixed(4)}|${detail}`;
  let g = geoCache.get(key) as THREE.IcosahedronGeometry | undefined;
  if (!g) {
    g = regGeo(key, new THREE.IcosahedronGeometry(r, detail));
  }
  return g;
}

export function gDodeca(r: number, detail = 0): THREE.DodecahedronGeometry {
  const key = `DOD|${r.toFixed(4)}|${detail}`;
  let g = geoCache.get(key) as THREE.DodecahedronGeometry | undefined;
  if (!g) {
    g = regGeo(key, new THREE.DodecahedronGeometry(r, detail));
  }
  return g;
}

export function gOcta(r: number, detail = 0): THREE.OctahedronGeometry {
  const key = `OCT|${r.toFixed(4)}|${detail}`;
  let g = geoCache.get(key) as THREE.OctahedronGeometry | undefined;
  if (!g) {
    g = regGeo(key, new THREE.OctahedronGeometry(r, detail));
  }
  return g;
}

export function gSph(r: number, _w = 6, _h = 5): THREE.BufferGeometry {
  return gIco(r, 0);
}

export function gTorus(r: number, tube: number, rs = 4, ts = 10, arc = Math.PI * 2): THREE.TorusGeometry {
  const rSeg = Math.max(3, Math.min(5, rs));
  const tSeg = Math.max(6, Math.min(12, ts));
  const key = `T|${r.toFixed(4)}|${tube.toFixed(4)}|${rSeg}|${tSeg}|${arc.toFixed(4)}`;
  let g = geoCache.get(key) as THREE.TorusGeometry | undefined;
  if (!g) {
    g = regGeo(key, new THREE.TorusGeometry(r, tube, rSeg, tSeg, arc));
  }
  return g;
}

/**
 * Crisp low-poly faceted hipped / pyramidal roof.
 * Origin sits at y = 0 at the eave plane and rises cleanly to y = h at the ridge.
 */
export function gAncientRoof(w: number, d: number, h: number): THREE.BufferGeometry {
  const key = `ARLP|${w.toFixed(3)}|${d.toFixed(3)}|${h.toFixed(3)}`;
  const hit = geoCache.get(key);
  if (hit) return hit;

  const hw = w * 0.5;
  const hd = d * 0.5;
  const lip = 0.018;
  const ridgeHalf = Math.max(0, (w - d) * 0.42);

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pushTri = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    uv0: [number, number],
    uv1: [number, number],
    uv2: [number, number]
  ) => {
    const base = positions.length / 3;
    positions.push(...p0, ...p1, ...p2);
    uvs.push(...uv0, ...uv1, ...uv2);
    indices.push(base, base + 1, base + 2);
  };

  const addQuad = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number],
    uScale = 1,
    vScale = 1
  ) => {
    const base = positions.length / 3;
    positions.push(...p0, ...p1, ...p2, ...p3);
    uvs.push(0, 0, uScale, 0, uScale, vScale, 0, vScale);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };

  const fl: [number, number, number] = [-hw, 0, hd];
  const fr: [number, number, number] = [hw, 0, hd];
  const br: [number, number, number] = [hw, 0, -hd];
  const bl: [number, number, number] = [-hw, 0, -hd];

  if (ridgeHalf > 0.008) {
    const rl: [number, number, number] = [-ridgeHalf, h, 0];
    const rr: [number, number, number] = [ridgeHalf, h, 0];
    // Front & back trapezoidal slopes
    addQuad(fl, fr, rr, rl, 2.0, 1.6);
    addQuad(br, bl, rl, rr, 2.0, 1.6);
    // Left & right hip triangles
    pushTri(fr, br, rr, [0, 0], [1.4, 0], [0.7, 1.4]);
    pushTri(bl, fl, rl, [0, 0], [1.4, 0], [0.7, 1.4]);
  } else {
    const apex: [number, number, number] = [0, h, 0];
    pushTri(fl, fr, apex, [0, 0], [1.6, 0], [0.8, 1.6]);
    pushTri(fr, br, apex, [0, 0], [1.6, 0], [0.8, 1.6]);
    pushTri(br, bl, apex, [0, 0], [1.6, 0], [0.8, 1.6]);
    pushTri(bl, fl, apex, [0, 0], [1.6, 0], [0.8, 1.6]);
  }

  // Closed vertical eave fascia rim around all 4 edges (y: 0 down to -lip)
  addQuad([-hw, 0, hd], [-hw, -lip, hd], [hw, -lip, hd], [hw, 0, hd]);
  addQuad([hw, 0, -hd], [hw, -lip, -hd], [-hw, -lip, -hd], [-hw, 0, -hd]);
  addQuad([hw, 0, hd], [hw, -lip, hd], [hw, -lip, -hd], [hw, 0, -hd]);
  addQuad([-hw, 0, -hd], [-hw, -lip, -hd], [-hw, -lip, hd], [-hw, 0, hd]);
  addQuad([-hw, -lip, -hd], [hw, -lip, -hd], [hw, -lip, hd], [-hw, -lip, hd]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return regGeo(key, geo);
}

/**
 * Low-poly ancient hipped/pyramidal roof with real 3D fractured holes, notched eave edges,
 * and warped/sunken roof tiles around leaks.
 */
export function gBrokenAncientRoof(w: number, d: number, h: number, variant = 0): THREE.BufferGeometry {
  const vId = ((variant % 4) + 4) % 4;
  const key = `BARLP|${w.toFixed(3)}|${d.toFixed(3)}|${h.toFixed(3)}|${vId}`;
  const hit = geoCache.get(key);
  if (hit) return hit;

  const hw = w * 0.5;
  const hd = d * 0.5;
  const lip = 0.018;
  const ridgeHalf = Math.max(0, (w - d) * 0.42);
  const pointApex = ridgeHalf <= 0.008;
  const rHalf = pointApex ? 0 : ridgeHalf;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pushTri = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    uv0: [number, number],
    uv1: [number, number],
    uv2: [number, number]
  ) => {
    const base = positions.length / 3;
    positions.push(...p0, ...p1, ...p2);
    uvs.push(...uv0, ...uv1, ...uv2);
    indices.push(base, base + 1, base + 2);
  };

  const addQuad = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number],
    uv0: [number, number],
    uv1: [number, number],
    uv2: [number, number],
    uv3: [number, number]
  ) => {
    const base = positions.length / 3;
    positions.push(...p0, ...p1, ...p2, ...p3);
    uvs.push(...uv0, ...uv1, ...uv2, ...uv3);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };

  // Subtle hole layouts (only 2 small single-cell holes per roof so the silhouette stays proud)
  const holeSets: Set<string>[] = [
    new Set(['0:2:1', '2:1:1']),
    new Set(['0:1:1', '1:3:1']),
    new Set(['0:3:1', '3:2:1']),
    new Set(['0:1:1', '2:2:1']),
  ];
  const holes = holeSets[vId];

  const sagCornerX = vId === 0 || vId === 3 ? 1 : -1;
  const sagCornerZ = vId === 0 || vId === 1 ? 1 : -1;
  const warpVertex = (
    x: number,
    y: number,
    z: number,
    vFrac: number
  ): [number, number, number] => {
    let wx = x;
    let wy = y;
    let wz = z;
    if (
      vFrac < 0.05 &&
      Math.sign(x || 1) === sagCornerX &&
      Math.sign(z || 1) === sagCornerZ &&
      Math.abs(x) > hw * 0.72
    ) {
      wy -= Math.min(0.01, h * 0.06);
    } else if (vFrac > 0.25 && vFrac < 0.85) {
      const n = Math.sin(x * 13.7 + z * 9.3 + vId * 2.1);
      if (n > 0.35) {
        wy -= Math.min(0.008, h * 0.05) * (n - 0.35);
      }
    }
    return [wx, wy, wz];
  };

  const lerp3 = (
    a: [number, number, number],
    b: [number, number, number],
    t: number
  ): [number, number, number] => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];

  const fl: [number, number, number] = [-hw, 0, hd];
  const fr: [number, number, number] = [hw, 0, hd];
  const br: [number, number, number] = [hw, 0, -hd];
  const bl: [number, number, number] = [-hw, 0, -hd];
  const rl: [number, number, number] = [-rHalf, h, 0];
  const rr: [number, number, number] = [rHalf, h, 0];

  const faces: {
    idx: number;
    nu: number;
    nv: number;
    b0: [number, number, number];
    b1: [number, number, number];
    t0: [number, number, number];
    t1: [number, number, number];
    isTriTop: boolean;
    uScale: number;
    vScale: number;
  }[] = [
    { idx: 0, nu: 5, nv: 3, b0: fl, b1: fr, t0: rl, t1: rr, isTriTop: pointApex, uScale: 2.0, vScale: 1.6 },
    { idx: 1, nu: 5, nv: 3, b0: br, b1: bl, t0: rr, t1: rl, isTriTop: pointApex, uScale: 2.0, vScale: 1.6 },
    { idx: 2, nu: 4, nv: 3, b0: fr, b1: br, t0: rr, t1: rr, isTriTop: true, uScale: 1.4, vScale: 1.4 },
    { idx: 3, nu: 4, nv: 3, b0: bl, b1: fl, t0: rl, t1: rl, isTriTop: true, uScale: 1.4, vScale: 1.4 },
  ];

  for (const f of faces) {
    const grid: [number, number, number][][] = [];
    for (let iv = 0; iv <= f.nv; iv++) {
      const vFrac = iv / f.nv;
      const row: [number, number, number][] = [];
      for (let iu = 0; iu <= f.nu; iu++) {
        const uFrac = iu / f.nu;
        const botPt = lerp3(f.b0, f.b1, uFrac);
        const topPt = lerp3(f.t0, f.t1, uFrac);
        const p = lerp3(botPt, topPt, vFrac);
        row.push(warpVertex(p[0], p[1], p[2], vFrac));
      }
      grid.push(row);
    }

    for (let iv = 0; iv < f.nv; iv++) {
      const v0 = (iv / f.nv) * f.vScale;
      const v1 = ((iv + 1) / f.nv) * f.vScale;
      for (let iu = 0; iu < f.nu; iu++) {
        if (holes.has(`${f.idx}:${iu}:${iv}`)) continue;
        const u0 = (iu / f.nu) * f.uScale;
        const u1 = ((iu + 1) / f.nu) * f.uScale;
        const p00 = grid[iv][iu];
        const p10 = grid[iv][iu + 1];
        const p11 = grid[iv + 1][iu + 1];
        const p01 = grid[iv + 1][iu];
        if (f.isTriTop && iv === f.nv - 1) {
          pushTri(p00, p10, p01, [u0, v0], [u1, v0], [(u0 + u1) * 0.5, v1]);
        } else {
          addQuad(p00, p10, p11, p01, [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
        }
      }
    }

    // Eave fascia rim along intact bottom cells (broken eave cells leave a real jagged bite)
    for (let iu = 0; iu < f.nu; iu++) {
      if (holes.has(`${f.idx}:${iu}:0`)) continue;
      const p0 = grid[0][iu];
      const p1 = grid[0][iu + 1];
      addQuad(
        p0,
        [p0[0], p0[1] - lip, p0[2]],
        [p1[0], p1[1] - lip, p1[2]],
        p1,
        [0, 0],
        [0, 0.2],
        [0.5, 0.2],
        [0.5, 0]
      );
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return regGeo(key, geo);
}

/**
 * Faceted hexagonal Bronze Alchemy Cauldron via LatheGeometry.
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
  const g = new THREE.LatheGeometry(pts, 6);
  g.computeVertexNormals();
  return regGeo(key, g);
}

/**
 * Faceted hexagonal ceramic amphora / potion gourd via LatheGeometry.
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
  const g = new THREE.LatheGeometry(pts, 6);
  g.computeVertexNormals();
  return regGeo(key, g);
}

/**
 * Faceted tapered box / trapezoidal frustum prism centered at (0, 0, 0).
 * Great for sculpted torsos, flared robes, sleeves, coat-tails, capes, and boots.
 */
export function gTaperedBox(
  wTop: number,
  dTop: number,
  wBot: number,
  dBot: number,
  h: number,
  zOffTop = 0,
  zOffBot = 0
): THREE.BufferGeometry {
  const key = `TB|${wTop.toFixed(4)}|${dTop.toFixed(4)}|${wBot.toFixed(4)}|${dBot.toFixed(4)}|${h.toFixed(4)}|${zOffTop.toFixed(4)}|${zOffBot.toFixed(4)}`;
  const hit = geoCache.get(key);
  if (hit) return hit;

  const hy = h * 0.5;
  const hwt = wTop * 0.5;
  const hdt = dTop * 0.5;
  const hwb = wBot * 0.5;
  const hdb = dBot * 0.5;

  const tfl: [number, number, number] = [-hwt, hy, hdt + zOffTop];
  const tfr: [number, number, number] = [hwt, hy, hdt + zOffTop];
  const tbr: [number, number, number] = [hwt, hy, -hdt + zOffTop];
  const tbl: [number, number, number] = [-hwt, hy, -hdt + zOffTop];

  const bfl: [number, number, number] = [-hwb, -hy, hdb + zOffBot];
  const bfr: [number, number, number] = [hwb, -hy, hdb + zOffBot];
  const bbr: [number, number, number] = [hwb, -hy, -hdb + zOffBot];
  const bbl: [number, number, number] = [-hwb, -hy, -hdb + zOffBot];

  const pos: number[] = [];
  const pushTri = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number]
  ) => {
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };
  const pushQuad = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number]
  ) => {
    pushTri(p0, p1, p2);
    pushTri(p0, p2, p3);
  };

  pushQuad(bfl, bfr, tfr, tfl); // front +Z
  pushQuad(bbr, bbl, tbl, tbr); // back -Z
  pushQuad(bfr, bbr, tbr, tfr); // right +X
  pushQuad(bbl, bfl, tfl, tbl); // left -X
  pushQuad(tfl, tfr, tbr, tbl); // top +Y
  pushQuad(bbl, bbr, bfr, bfl); // bottom -Y

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return regGeo(key, geo);
}

/**
 * Sculpted 6-sided chiseled low-poly chibi head with sharp tapered chin, crisp angular
 * cheekbones, flat front facial facet (for clean eyes/brows/mouth), and faceted cranium.
 */
export function gLowPolyHead(
  w: number,
  h: number,
  d: number,
  slimChin = 0.56
): THREE.BufferGeometry {
  const key = `LPH6|${w.toFixed(4)}|${h.toFixed(4)}|${d.toFixed(4)}|${slimChin.toFixed(3)}`;
  const hit = geoCache.get(key);
  if (hit) return hit;

  // Ordered CCW from top (+Y) view: flat front face (-34..+34), crisp angled cheeks/temples
  const deg = [-146, -92, -34, 34, 92, 146];
  const angs = deg.map((v) => (v * Math.PI) / 180);

  const rings = [
    { y: -h * 0.44, rx: w * 0.5 * slimChin, rz: d * 0.5 * 0.54, zc: d * 0.045 },
    { y: -h * 0.04, rx: w * 0.5, rz: d * 0.5 * 0.96, zc: d * 0.01 },
    { y: h * 0.4, rx: w * 0.5 * 0.78, rz: d * 0.5 * 0.8, zc: -d * 0.015 },
  ];

  const ringPts: [number, number, number][][] = rings.map((r) =>
    angs.map((a) => [Math.sin(a) * r.rx, r.y, Math.cos(a) * r.rz + r.zc])
  );
  const botCenter: [number, number, number] = [0, -h * 0.5, d * 0.055];
  const topCenter: [number, number, number] = [0, h * 0.5, -d * 0.015];

  const pos: number[] = [];
  const pushTri = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number]
  ) => {
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };

  const n = angs.length;
  for (let r = 0; r < ringPts.length - 1; r++) {
    const lo = ringPts[r];
    const hi = ringPts[r + 1];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      pushTri(lo[i], lo[j], hi[j]);
      pushTri(lo[i], hi[j], hi[i]);
    }
  }

  const botRing = ringPts[0];
  const topRing = ringPts[ringPts.length - 1];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    pushTri(botCenter, botRing[j], botRing[i]);
    pushTri(topCenter, topRing[i], topRing[j]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return regGeo(key, geo);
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
  m.castShadow = false;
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

  ctx.font = '700 58px "Noto Serif Thai", "Noto Sans Thai", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#140802';
  ctx.lineWidth = 10;
  ctx.strokeText(text, c.width / 2, c.height / 2);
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
  g.addColorStop(0, 'rgba(18, 12, 6, 0.30)');
  g.addColorStop(0.55, 'rgba(18, 12, 6, 0.16)');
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
  sharedShadowMat.userData.sharedMat = true;
  return sharedShadowMat;
}

const shadowGeo = new THREE.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2);
shadowGeo.userData.sharedGeo = true;

export function createBlobShadow(scale = 1): THREE.Mesh {
  const m = new THREE.Mesh(shadowGeo, getSoftShadowMaterial());
  m.position.y = 0.014;
  m.scale.setScalar(scale);
  m.castShadow = false;
  m.receiveShadow = false;
  m.renderOrder = 1;
  m.userData.noHit = true;
  return m;
}
