import * as THREE from 'three';
import { DEC, FN } from '../constants';
import {
  createLocalMatFactory,
  gAncientRoof,
  gBox,
  gCauldron,
  gCone,
  gCyl,
  gGourd,
  gSph,
  gTorus,
  grp,
  mkMesh,
  type MatOpts,
} from '../materials';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(a: T[]): T => a[(Math.random() * a.length) | 0];
const maybe = (p = 0.5) => Math.random() < p;

const STONE_WALL_COLS = [0xeee6d3, 0xe4dcc9, 0xdad1be, 0xf2e9d6, 0xdfd6c2];
const STONE_BASE_COLS = [0xc4bca8, 0xb8b09c, 0x9b9384, 0xa8a08e, 0x8f8778];
const WOOD_COLS = [0x6b472a, 0x7a4e2c, 0x5c3c22, 0x8a5a32, 0x4f321b];
const SLATE_ROOF_COLS = [0x4b535e, 0x3e4652, 0x56606d, 0x444c56];
const WARM_ROOF_COLS = [0x8e523a, 0x9c5b40, 0x734b33, 0x7e5b38, 0x624833];
const MOSS_ROOF_COLS = [0x4d6858, 0x3e5c4e, 0x5b7460];

interface FootprintCircle {
  x: number;
  z: number;
  r: number;
}

interface RoofMetrics {
  ridgeY: number;
  topY: number;
  ew: number;
  ed: number;
  rh: number;
}

/**
 * Natural ancient oak/pine tree & moss-covered granite spirit rock outcrop.
 */
export function buildResourceNode(t: number): THREE.Group {
  const g = new THREE.Group();
  const mf = createLocalMatFactory();
  if (t === 1) {
    g.rotation.y = rnd(0, Math.PI * 2);
    const d1 = new THREE.DodecahedronGeometry(rnd(0.27, 0.34), 0);
    const d2 = new THREE.DodecahedronGeometry(rnd(0.16, 0.22), 0);
    const d3 = new THREE.DodecahedronGeometry(rnd(0.12, 0.17), 0);
    const r1 = mkMesh(d1, pick([0x848c94, 0x7a828a, 0x8f969e]), 0, 0.2, 0, g, 0, { roughness: 0.86, metalness: 0.06, flatShading: true }, mf);
    r1.scale.set(rnd(0.95, 1.2), rnd(0.72, 1.02), rnd(0.85, 1.12));
    r1.rotation.set(rnd(-0.2, 0.2), rnd(0, 3), rnd(-0.2, 0.2));
    const r2 = mkMesh(d2, pick([0x6b737c, 0x747c84]), rnd(0.22, 0.3), 0.14, rnd(0.14, 0.24), g, 0, { roughness: 0.88, metalness: 0.06, flatShading: true }, mf);
    r2.rotation.set(rnd(0.1, 0.6), rnd(0.3, 1.2), rnd(0.1, 0.5));
    const r3 = mkMesh(d3, 0x979ea6, rnd(-0.28, -0.2), 0.11, rnd(-0.22, -0.14), g, 0, { roughness: 0.84, flatShading: true }, mf);
    r3.rotation.set(rnd(-0.4, 0.2), rnd(0.2, 1), rnd(0.2, 0.7));
    const c1 = mkMesh(gCone(rnd(0.065, 0.09), rnd(0.22, 0.3), 6), 0x76e8ff, rnd(-0.15, -0.09), 0.37, rnd(0.06, 0.12), g, 0x1a7898, { roughness: 0.14, metalness: 0.22, clearcoat: 0.8 }, mf);
    c1.rotation.z = rnd(0.2, 0.42);
    const c2 = mkMesh(gCone(rnd(0.045, 0.065), rnd(0.16, 0.23), 6), 0xabf4ff, rnd(0.09, 0.15), 0.34, rnd(-0.12, -0.06), g, 0x2088a8, { roughness: 0.14, metalness: 0.22, clearcoat: 0.8 }, mf);
    c2.rotation.z = -rnd(0.18, 0.38);
    const moss = mkMesh(gSph(rnd(0.08, 0.11), 7, 5), pick([0x4b8f48, 0x5c9e52]), -0.18, 0.06, 0.24, g, 0, {}, mf);
    moss.scale.set(rnd(1.1, 1.4), 0.4, rnd(0.9, 1.2));
  } else {
    g.rotation.y = rnd(0, Math.PI * 2);
    const lean = rnd(-0.08, 0.08);
    const sScale = rnd(0.86, 1.16);
    g.scale.set(sScale, rnd(0.84, 1.18), sScale);
    mkMesh(gCyl(0.065, 0.135, 0.14, 8), 0x5c371c, 0, 0.065, 0, g, 0, { roughness: 0.88 }, mf);
    const tr1 = mkMesh(gCyl(0.052, 0.07, 0.42, 8), pick([0x6b4122, 0x5e381c]), 0, 0.32, 0, g, 0, { roughness: 0.88 }, mf);
    tr1.rotation.z = lean + 0.06;
    const tr2 = mkMesh(gCyl(0.036, 0.052, 0.38, 7), 0x6b4122, -0.02, 0.66, 0.01, g, 0, { roughness: 0.88 }, mf);
    tr2.rotation.z = -lean - 0.07;
    const pad = (x: number, y: number, z: number, r: number, col: number) => {
      const m = mkMesh(gSph(r, 10, 7), col, x + rnd(-0.04, 0.04), y + rnd(-0.02, 0.02), z + rnd(-0.04, 0.04), g, 0, { roughness: 0.82 }, mf);
      m.scale.set(rnd(1.05, 1.38), rnd(0.48, 0.7), rnd(1.0, 1.32));
      return m;
    };
    pad(0.19, 0.65, 0.05, rnd(0.19, 0.24), pick([0x2c7e38, 0x348c40]));
    pad(-0.17, 0.78, -0.06, rnd(0.21, 0.26), pick([0x287534, 0x31843d]));
    pad(0.02, 0.95, 0.02, rnd(0.26, 0.32), pick([0x359242, 0x3c9d4a]));
    pad(-0.02, 1.14, -0.01, rnd(0.17, 0.22), pick([0x42a852, 0x4db55d]));
    const dew = mkMesh(gSph(0.036, 7, 6), 0xffe484, rnd(0.14, 0.22), rnd(0.65, 0.76), rnd(0.08, 0.16), g, 0xcc8800, {}, mf);
    dew.castShadow = false;
  }
  return g;
}

/**
 * Classic ancient iron torch brazier on a weathered stone post.
 */
function addTorchBrazier(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  h: number
) {
  const tg = grp(g, x, y, z);
  const hh = h * rnd(0.88, 1.14);
  tg.rotation.z = rnd(-0.03, 0.03);
  tg.rotation.x = rnd(-0.025, 0.025);
  // Plinth sunk -0.004 into terrace so zero coplanar seam
  mkMesh(gBox(0.075, 0.054, 0.075), pick(STONE_BASE_COLS), 0, 0.023, 0, tg, 0, {}, mf);
  mkMesh(gCyl(0.016, 0.024, hh, 6), 0x3a3a42, 0, 0.05 + hh / 2, 0, tg, 0, {}, mf);
  mkMesh(gCyl(0.052, 0.025, 0.05, 8), 0x2d2d33, 0, 0.05 + hh + 0.025, 0, tg, 0, {}, mf);
  mkMesh(gSph(rnd(0.03, 0.04), 8, 6), 0xffb84d, 0, 0.05 + hh + 0.068, 0, tg, 0xff7714, { roughness: 0.25 }, mf);
}

/**
 * Carved stone terrace balustrade railing (strictly non-overlapping posts & inset rails).
 */
function addStoneBalustrade(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  halfW: number,
  halfD: number,
  y: number,
  frontGap = 0.28
) {
  const postCol = 0xd8d0be;
  const railCol = 0xcbc2ae;
  const postW = 0.05;
  const spanD = Math.max(0.05, halfD * 2 - postW - 0.004);
  const backW = Math.max(0.05, halfW * 2 - postW - 0.004);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const ph = 0.132;
      mkMesh(gBox(postW, ph + 0.006, postW), postCol, sx * halfW, y + ph / 2 - 0.003, sz * halfD, g, 0, {}, mf);
      mkMesh(gBox(postW + 0.012, 0.018, postW + 0.012), 0xe6decb, sx * halfW, y + ph + 0.009, sz * halfD, g, 0, {}, mf);
    }
    mkMesh(gBox(0.024, 0.024, spanD), railCol, sx * halfW, y + 0.095, 0, g, 0, {}, mf);
    mkMesh(gBox(0.018, 0.044, spanD), 0xb8b09c, sx * halfW, y + 0.04, 0, g, 0, {}, mf);

    const segLen = halfW - frontGap / 2 - postW - 0.004;
    if (segLen > 0.04) {
      mkMesh(gBox(segLen, 0.024, 0.024), railCol, sx * (frontGap / 2 + postW / 2 + segLen / 2), y + 0.095, halfD, g, 0, {}, mf);
      mkMesh(gBox(0.044, 0.131, 0.044), postCol, sx * (frontGap / 2), y + 0.0625 - 0.003, halfD, g, 0, {}, mf);
      mkMesh(gBox(0.054, 0.018, 0.054), 0xe6decb, sx * (frontGap / 2), y + 0.134, halfD, g, 0, {}, mf);
    }
  }
  mkMesh(gBox(backW, 0.024, 0.024), railCol, 0, y + 0.095, -halfD, g, 0, {}, mf);
  mkMesh(gBox(backW, 0.044, 0.018), 0xb8b09c, 0, y + 0.04, -halfD, g, 0, {}, mf);
}

/**
 * Classic Ancient pitched stone-slate / terracotta / cedar shingle roof.
 * Uses solid closed roof geometry (`gAncientRoof`) overhanging inset soffit/trim layers
 * with zero coplanar faces and returns exact vertical metrics so upper tiers never clip!
 */
function addAncientRoof(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  w: number,
  d: number,
  h: number,
  y: number,
  col: number,
  trimWood = 0x5a3a20,
  bronzeTrim = false,
  offsetX = 0,
  offsetZ = 0
): RoofMetrics {
  const rg = grp(g, offsetX, y, offsetZ);
  const rh = h * rnd(0.9, 1.15);
  const ew = w + rnd(0.12, 0.18);
  const ed = d + rnd(0.12, 0.18);

  // Layer 1: timber wall-plate fascia (y: -0.004 .. +0.028, cleanly seated into wall top)
  mkMesh(gBox(w + 0.04, 0.032, d + 0.04), trimWood, 0, 0.012, 0, rg, 0, { roughness: 0.68 }, mf);
  // Layer 2: inset eaves soffit (84% width so roof eaves project cleanly over it with zero grazing faces)
  mkMesh(gBox(ew * 0.84, 0.024, ed * 0.84), trimWood, 0, 0.036, 0, rg, 0, { roughness: 0.68 }, mf);

  let slopeBase = 0.058;
  if (bronzeTrim) {
    // Layer 3 (optional): inset bronze eaves trim (88% width, y: 0.045 .. 0.059)
    mkMesh(gBox(ew * 0.88, 0.014, ed * 0.88), 0xc9a35a, 0, 0.052, 0, rg, 0x443008, {}, mf);
    slopeBase = 0.068;
  }

  // Layer 4: solid closed pitched roof (bottom -0.016 lip wraps cleanly over trim with zero Z-fighting)
  mkMesh(
    gAncientRoof(ew, ed, rh),
    col,
    0,
    slopeBase,
    0,
    rg,
    0,
    { roughness: 0.72, metalness: 0.06 },
    mf
  );

  // Layer 5: stone or bronze ridge beam sitting solidly across the peak
  const ridgeLen = Math.max(0.1, (ew - ed) * 0.8 + 0.06);
  const ridgeCol = bronzeTrim ? 0xc9a35a : 0xb8b09e;
  const ridgeEm = bronzeTrim ? 0x443008 : 0;
  mkMesh(gBox(ridgeLen, 0.034, 0.044), ridgeCol, 0, slopeBase + rh + 0.006, 0, rg, ridgeEm, {}, mf);

  return {
    ridgeY: y + slopeBase + rh,
    topY: y + slopeBase + rh + 0.023,
    ew,
    ed,
    rh,
  };
}

/**
 * Weathered oak or limestone pillar on a carved square stone plinth.
 * Sinks bottom/top 0.004 into supporting slab/fascia so zero coplanar seams occur.
 */
function addAncientPillar(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  h: number,
  r = 0.026,
  col = 0x6b472a
) {
  const rr = r * rnd(0.9, 1.1);
  const baseH = 0.04;
  const capH = 0.028;
  const shaftH = Math.max(0.05, h - baseH - capH);
  mkMesh(gBox(rr * 2.5, baseH + 0.006, rr * 2.5), 0xc4bca8, x, y + baseH / 2 - 0.003, z, g, 0, {}, mf);
  mkMesh(gCyl(rr, rr * 1.06, shaftH + 0.008, 10), col, x, y + baseH + shaftH / 2, z, g, 0, { roughness: 0.68 }, mf);
  mkMesh(gBox(rr * 2.4, capH + 0.006, rr * 2.4), 0xc4bca8, x, y + h - capH / 2 + 0.003, z, g, 0, {}, mf);
}

/**
 * Warm glowing paned window framed in dark oak timber.
 * Frame sinks -0.004 into wall and every layer steps cleanly outward (+0.004) to prevent Z-fighting.
 */
function addTimberWindow(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  w = 0.12,
  h = 0.15,
  rotY = 0
) {
  const wg = grp(g, x, y, z);
  wg.rotation.y = rotY;
  const ww = w * rnd(0.9, 1.1);
  const hh = h * rnd(0.9, 1.1);
  mkMesh(gBox(ww + 0.026, hh + 0.026, 0.016), 0x4a2f1a, 0, 0, 0.004, wg, 0, {}, mf);
  mkMesh(gBox(ww, hh, 0.012), 0xffdfa0, 0, 0, 0.011, wg, 0xd88820, { roughness: 0.4 }, mf);
  mkMesh(gBox(0.012, hh, 0.01), 0x4a2f1a, 0, 0, 0.017, wg, 0, {}, mf);
  mkMesh(gBox(ww, 0.012, 0.01), 0x4a2f1a, 0, 0, 0.02, wg, 0, {}, mf);
}

/**
 * Cozy asymmetrical timber side awning / porch shelter tucked cleanly beside a building wall.
 */
function addCozySideAwning(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  wallX: number,
  side: -1 | 1,
  baseY: number,
  wallZ: number,
  awningD: number,
  awningH: number,
  woodCol: number,
  roofCol: number,
  reach = 0.095
) {
  const postX = wallX + side * reach;
  const pz1 = wallZ - awningD * 0.42;
  const pz2 = wallZ + awningD * 0.42;
  mkMesh(gCyl(0.013, 0.015, awningH + 0.008, 6), woodCol, postX, baseY + awningH / 2 - 0.002, pz1, g, 0, {}, mf);
  mkMesh(gCyl(0.013, 0.015, awningH + 0.008, 6), woodCol, postX, baseY + awningH / 2 - 0.002, pz2, g, 0, {}, mf);
  const lean = mkMesh(
    gBox(reach + 0.045, 0.024, awningD + 0.035),
    roofCol,
    wallX + side * (reach * 0.52),
    baseY + awningH + 0.016,
    wallZ,
    g,
    0,
    { roughness: 0.72 },
    mf
  );
  lean.rotation.z = -side * 0.22;
}

/**
 * Stacked split firewood logs or flowerpot shelf tucked against a cottage/smithy wall.
 */
function addCozyWallProps(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  x: number,
  baseY: number,
  z: number,
  kind: 'logs' | 'planter',
  woodCol: number
) {
  if (kind === 'logs') {
    for (let row = 0; row < 2; row++) {
      const n = row === 0 ? 3 : 2;
      for (let k = 0; k < n; k++) {
        const lx = x + (k - (n - 1) / 2) * 0.036;
        const ly = baseY + 0.018 + row * 0.03;
        const log = mkMesh(gCyl(0.017, 0.018, 0.11, 6), pick(WOOD_COLS), lx, ly, z, g, 0, { roughness: 0.8 }, mf);
        log.rotation.x = Math.PI / 2;
      }
    }
  } else {
    mkMesh(gBox(0.14, 0.042, 0.075), woodCol, x, baseY + 0.02, z, g, 0, {}, mf);
    for (const s of [-0.036, 0.036]) {
      mkMesh(gSph(0.026, 7, 5), pick([0x4da852, 0x3e9444]), x + s, baseY + 0.048, z, g, 0, {}, mf);
      mkMesh(gSph(0.014, 6, 5), pick([0xffb5c5, 0xffe07a, 0xfaf6ec]), x + s, baseY + 0.07, z, g, 0x2a1a10, {}, mf);
    }
  }
}

/**
 * Random scattered barrels, crates, amphorae, or stones placed ONLY in clear non-overlapping spots.
 */
function addMessyClutter(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  baseY: number,
  count: number,
  halfSpan: number,
  blocked: FootprintCircle[]
) {
  const placed: FootprintCircle[] = [...blocked];
  let attempts = count * 10;
  let added = 0;

  while (added < count && attempts-- > 0) {
    const r = rnd(0.046, 0.068);
    const x = rnd(-halfSpan + r, halfSpan - r);
    const z = rnd(-halfSpan + r, halfSpan - r);

    let hits = false;
    for (const c of placed) {
      if (Math.hypot(x - c.x, z - c.z) < r + c.r + 0.02) {
        hits = true;
        break;
      }
    }
    if (hits) continue;

    placed.push({ x, z, r });
    added++;

    const kind = (Math.random() * 4) | 0;
    if (kind === 0) {
      const bh = rnd(0.085, 0.13);
      const br = r * 0.76;
      mkMesh(gCyl(br * 0.88, br, bh + 0.006, 9), pick(WOOD_COLS), x, baseY + bh / 2 - 0.002, z, g, 0, { roughness: 0.75 }, mf);
    } else if (kind === 1) {
      const cw = r * 1.4;
      const ch = rnd(0.065, 0.105);
      const cr = mkMesh(gBox(cw, ch + 0.006, cw * rnd(0.85, 1.05)), pick(WOOD_COLS), x, baseY + ch / 2 - 0.002, z, g, 0, { roughness: 0.76 }, mf);
      cr.rotation.y = rnd(0, Math.PI);
    } else if (kind === 2) {
      const jar = mkMesh(gGourd(rnd(0.24, 0.34)), pick([0x8a4a2a, 0x5e6e58, 0xa8764c, 0x6f543c]), x, baseY - 0.002, z, g, 0, { roughness: 0.34, clearcoat: 0.35 }, mf);
      jar.rotation.y = rnd(0, Math.PI * 2);
    } else {
      const rk = mkMesh(new THREE.DodecahedronGeometry(r * 0.76, 0), pick(STONE_BASE_COLS), x, baseY + r * 0.32, z, g, 0, { flatShading: true }, mf);
      rk.scale.set(rnd(0.9, 1.25), rnd(0.55, 0.8), rnd(0.85, 1.2));
      rk.rotation.set(rnd(-0.2, 0.2), rnd(0, 3), rnd(-0.2, 0.2));
    }
  }
}

/**
 * Grand Ancient Citadel Sanctuary Hall (plain ancient stone & timber architecture)
 */
export function buildSectHall(): THREE.Group {
  const hall = new THREE.Group();
  const mf = createLocalMatFactory();
  const m = (geo: THREE.BufferGeometry, c: number, x: number, y: number, z: number, e = 0, opts?: MatOpts) =>
    mkMesh(geo, c, x, y, z, hall, e, opts, mf);

  // Three-step carved limestone dais (overlapping vertically so zero coplanar seams)
  m(gBox(1.18, 0.065, 1.16), 0xc4bca8, 0, 0.0225, 0); // -0.01 .. 0.055
  m(gBox(1.04, 0.06, 1.02), 0xd8d0be, 0, 0.08, 0); // 0.050 .. 0.110
  m(gBox(0.92, 0.05, 0.9), 0xe6decb, 0, 0.13, 0); // 0.105 .. 0.155
  // Front stairs stepped cleanly proud of dais edges
  m(gBox(0.42, 0.055, 0.2), 0xd8cfbc, 0, 0.0175, 0.67);
  m(gBox(0.34, 0.055, 0.16), 0xeae2d0, 0, 0.0725, 0.57);
  addStoneBalustrade(mf, hall, 0.44, 0.43, 0.155, 0.34);

  // Main limestone & oak-timbered hall body
  m(gBox(0.74, 0.445, 0.6), 0xebe3d0, 0, 0.3725, -0.02); // 0.150 .. 0.595
  m(gBox(0.76, 0.085, 0.62), 0x8f8778, 0, 0.1925, -0.02); // 0.150 .. 0.235
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addAncientPillar(mf, hall, sx * 0.415, 0.155, sz * 0.34 - 0.02, 0.44, 0.026, 0x6b472a);
    }
    addAncientPillar(mf, hall, sx * 0.19, 0.155, 0.33, 0.44, 0.024, 0xd8d0be);
    addTimberWindow(mf, hall, sx * 0.26, 0.38, 0.28, 0.12, 0.16);
    addTimberWindow(mf, hall, sx * 0.37, 0.38, -0.02, 0.15, 0.16, sx > 0 ? Math.PI / 2 : -Math.PI / 2);
  }

  // Heavy oak double doorway sunk cleanly into front wall + bronze crest shield
  m(gBox(0.2, 0.29, 0.024), 0x5a3a20, 0, 0.295, 0.288);
  m(gBox(0.24, 0.045, 0.034), 0x8f8778, 0, 0.455, 0.292);
  m(gCyl(0.058, 0.058, 0.022, 10), 0xc9a35a, 0, 0.515, 0.305, 0x553d00).rotation.x = Math.PI / 2;

  const r1 = addAncientRoof(mf, hall, 0.88, 0.72, 0.23, 0.595, 0x4b535e, 0x5a3a20, true, 0, -0.02);

  // Upper clerestory belfry seated cleanly on a stone pedestal above the lower roof ridge
  const pedY = r1.topY - 0.008;
  m(gBox(0.56, 0.042, 0.5), 0xd8d0be, 0, pedY + 0.021, -0.02);
  const belY = pedY + 0.042;
  m(gBox(0.48, 0.26, 0.42), 0xefe6d2, 0, belY + 0.13, -0.02);
  for (const sx of [-1, 1]) {
    addAncientPillar(mf, hall, sx * 0.265, belY, 0.205, 0.26, 0.02, 0x6b472a);
    addTimberWindow(mf, hall, sx * 0.12, belY + 0.13, 0.19, 0.095, 0.12);
  }
  const r2 = addAncientRoof(mf, hall, 0.56, 0.5, 0.26, belY + 0.26, 0x3e4652, 0x5a3a20, true, 0, -0.02);

  m(gCyl(0.022, 0.055, 0.17, 10), 0xc9a35a, 0, r2.ridgeY + 0.075, -0.02, 0x664400);
  m(gSph(0.055, 10, 8), 0xffd23a, 0, r2.ridgeY + 0.185, -0.02, 0x886600);

  m(gCauldron(0.45), 0x7a5c38, 0, 0.153, 0.4, 0, { roughness: 0.34, metalness: 0.78 });
  m(gSph(0.036, 8, 6), 0xff9a30, 0, 0.25, 0.4, 0xff6a00);

  for (const s2 of [-1, 1]) {
    const bh = rnd(0.7, 0.78);
    m(gCyl(0.016, 0.02, bh, 6), 0x4a2f1a, s2 * 0.5, bh / 2 + 0.052, 0.48);
    m(gBox(0.12, 0.25, 0.014), 0x3e5c7a, s2 * 0.58, bh - 0.12, 0.48);
    m(gBox(0.13, 0.038, 0.02), 0xc9a35a, s2 * 0.58, bh + 0.01, 0.48, 0x664400);
    addTorchBrazier(mf, hall, s2 * 0.32, 0.155, 0.38, rnd(0.28, 0.34));
  }
  addMessyClutter(mf, hall, 0.155, 2, 0.39, [
    { x: 0, z: -0.02, r: 0.48 },
    { x: 0, z: 0.4, r: 0.18 },
    { x: -0.32, z: 0.38, r: 0.12 },
    { x: 0.32, z: 0.38, r: 0.12 },
  ]);
  return hall;
}

/**
 * Rustic Ancient Stone & Timber Tavern Pavilion
 */
export function buildTavern(): THREE.Group {
  const g = new THREE.Group();
  const mf = createLocalMatFactory();
  const m = (geo: THREE.BufferGeometry, c: number, x: number, y: number, z: number, e = 0, opts?: MatOpts) =>
    mkMesh(geo, c, x, y, z, g, e, opts, mf);

  m(gBox(0.94, 0.075, 0.94), 0xc4bca8, 0, 0.0275, 0); // -0.01 .. 0.065
  m(gBox(0.84, 0.05, 0.84), 0xe2dac8, 0, 0.085, 0); // 0.060 .. 0.110
  addStoneBalustrade(mf, g, 0.39, 0.39, 0.11, 0.28);

  for (const a of [-0.33, 0.33]) {
    for (const c of [-0.33, 0.33]) {
      addAncientPillar(mf, g, a, 0.11, c, 0.5, 0.028, 0x6b472a);
    }
  }
  m(gBox(0.62, 0.042, 0.042), 0x5a3a20, 0, 0.58, 0.33);
  m(gBox(0.62, 0.042, 0.042), 0x5a3a20, 0, 0.58, -0.33);

  const rf = addAncientRoof(mf, g, 0.78, 0.78, 0.29, 0.61, 0x8e523a, 0x5a3a20, true);
  m(gSph(0.045, 8, 6), 0xc9a35a, 0, rf.topY + 0.03, 0, 0x664400);
  addTorchBrazier(mf, g, 0.33, 0.11, 0.4, 0.32);
  addTorchBrazier(mf, g, -0.33, 0.11, 0.4, 0.29);

  m(gCyl(0.18, 0.14, 0.13, 12), 0x7a4a22, 0, 0.173, 0);
  m(gCyl(0.2, 0.2, 0.022, 12), 0x8d5a2b, 0, 0.249, 0);
  m(gGourd(0.28), 0x8e5a3a, 0, 0.258, 0, 0, { roughness: 0.32, clearcoat: 0.4 });
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + rnd(0.2, 0.8);
    m(gCyl(0.018, 0.016, 0.026, 8), 0xd8c8a8, Math.cos(a) * 0.11, 0.273, Math.sin(a) * 0.11);
  }
  addMessyClutter(mf, g, 0.11, 3, 0.36, [
    { x: 0, z: 0, r: 0.26 },
    { x: 0.33, z: 0.33, r: 0.12 },
    { x: -0.33, z: 0.33, r: 0.12 },
    { x: 0.33, z: -0.33, r: 0.12 },
    { x: -0.33, z: -0.33, r: 0.12 },
  ]);
  return g;
}

function buildCoreSectBuilding(
  t: number,
  L: number,
  body: THREE.Group,
  root: THREE.Group,
  mf: ReturnType<typeof createLocalMatFactory>
) {
  const tr = L < 5 ? 1 : L < 10 ? 2 : L < 20 ? 3 : 4;
  const m = (geo: THREE.BufferGeometry, c: number, x: number, y: number, z: number, e = 0, opts?: MatOpts) =>
    mkMesh(geo, c, x, y, z, body, e, opts, mf);
  const bx = (w: number, h: number, d: number, c: number, x: number, y: number, z: number, e = 0, opts?: MatOpts) =>
    m(gBox(w, h, d), c, x, y + h / 2, z, e, opts);
  const cy = (r: number, h: number, c: number, x: number, y: number, z: number, e = 0, n = 10, opts?: MatOpts) =>
    m(gCyl(r, r, h, n), c, x, y + h / 2, z, e, opts);
  const sp = (r: number, c: number, x: number, y: number, z: number, e = 0) =>
    m(gSph(r, 12, 9), c, x, y, z, e);

  // Sunk -0.01 into turf so plinth bottom never shares y=0 with ground tiles
  const plinthCol = tr >= 3 ? pick([0xcbc2ae, 0xd8d0be, 0xb8b09c]) : pick(STONE_BASE_COLS);
  const wallCol = pick(STONE_WALL_COLS);
  const woodCol = pick(WOOD_COLS);
  const baseW = rnd(0.84, 0.9);
  const baseD = rnd(0.84, 0.9);
  const baseY = rnd(0.054, 0.068);
  bx(baseW, baseY + 0.01, baseD, plinthCol, 0, -0.01, 0);

  if (t === 35) {
    // 🌿 Spirit Herb Garden — cleanly framed stone bed, outer timber stakes & cozy side shed
    const bedW = rnd(0.66, 0.72);
    const bedD = rnd(0.66, 0.72);
    const soilH = 0.055;
    bx(bedW, soilH + 0.004, bedD, pick([0x4d3220, 0x5c3d28]), 0, baseY - 0.004, 0);

    const curbThick = 0.042;
    const curbH = rnd(0.075, 0.095);
    const sideCurbD = bedD - curbThick - 0.002;
    const curbCol = pick(STONE_BASE_COLS);
    for (const s of [-1, 1]) {
      bx(bedW + curbThick, curbH + 0.004, curbThick, curbCol, 0, baseY - 0.004, s * (bedD / 2));
      bx(curbThick, curbH + 0.004, sideCurbD, curbCol, s * (bedW / 2), baseY - 0.004, 0);
    }

    // Wooden fence stakes seated squarely ON the stone plinth outside the curb
    const stakeX = bedW / 2 + curbThick / 2 + 0.028;
    for (let p = 0; p < 4; p++) {
      const side = p < 2 ? -1 : 1;
      const sz = (p % 2 === 0 ? -1 : 1) * rnd(0.12, bedD * 0.4);
      const stk = bx(0.036, rnd(0.14, 0.24) + tr * 0.018, 0.036, woodCol, side * stakeX, baseY - 0.004, sz);
      stk.rotation.z = rnd(-0.06, 0.06);
    }

    const herbs: [THREE.Mesh, THREE.Mesh, number, number][] = [];
    const placedHerbs: FootprintCircle[] = [];
    const targetCount = 6 + ((Math.random() * 4) | 0);
    let tries = 60;
    while (herbs.length < targetCount && tries-- > 0) {
      const r = rnd(0.052, 0.08);
      const hx = rnd(-bedW * 0.34, bedW * 0.34);
      const hz = rnd(-bedD * 0.34, bedD * 0.34);
      if (placedHerbs.some((p) => Math.hypot(hx - p.x, hz - p.z) < r + p.r + 0.03)) continue;
      placedHerbs.push({ x: hx, z: hz, r });

      const h = rnd(0.1, 0.17) + 0.038 * tr;
      const leafCol = tr >= 4 ? pick([0x54f0b8, 0x42d89f]) : pick([0x2ec88e, 0x3eb468, 0x269f6f]);
      const p = m(gCone(r, h, 6), leafCol, hx, baseY + soilH + h / 2 - 0.004, hz, 0x0a5a40);
      p.rotation.z = rnd(-0.12, 0.12);
      const orbCol = tr >= 4 ? 0xffe884 : 0xc0f8ff;
      const orbEm = tr >= 4 ? 0xd09a20 : 0x4fc8e0;
      const q = sp(rnd(0.026, 0.04) + 0.005 * tr, orbCol, hx, baseY + soilH + h + 0.03, hz, orbEm);
      herbs.push([p, q, herbs.length * 1.4, h]);
    }

    if (tr >= 2) {
      const shedX = rnd(-0.14, 0.14);
      const postZ = -bedD / 2 - 0.055;
      for (const s of [-1, 1]) addAncientPillar(mf, body, shedX + s * 0.18, baseY, postZ, 0.35, 0.02, woodCol);
      addAncientRoof(mf, body, 0.48, 0.18, 0.12, baseY + 0.35, tr >= 4 ? pick(MOSS_ROOF_COLS) : pick(WARM_ROOF_COLS), 0x4a2f1a, tr >= 3, shedX, postZ);
    }
    if (tr >= 3) {
      addTorchBrazier(mf, body, -0.34, baseY, 0.38, 0.25);
      if (maybe(0.7)) addTorchBrazier(mf, body, 0.34, baseY, 0.35, 0.29);
    }

    let halo: THREE.Mesh | null = null;
    if (tr >= 4) {
      halo = m(gTorus(0.36, 0.018, 8, 28), 0xffd23a, 0, baseY + 0.58, 0, 0xaa8800);
      halo.rotation.x = Math.PI / 2;
      halo.castShadow = false;
    }
    root.userData.an = (_dt: number, tm: number) => {
      herbs.forEach(([p, q, i, h]) => {
        p.rotation.z = Math.sin(tm * 1.8 + i) * 0.1;
        q.position.y = baseY + soilH + h + 0.03 + Math.sin(tm * 2.2 + i) * 0.022;
      });
      if (halo) halo.rotation.z = tm * 0.9;
    };
  } else if (t === 36) {
    // 🦴 Beast Market & Merchant Guildhall (cozy asymmetrical canopy + seated stall chest)
    const stallW = rnd(0.62, 0.72);
    const stallH = rnd(0.18, 0.22);
    const stallZ = 0.2;
    bx(stallW, stallH + 0.004, 0.22, woodCol, 0, baseY - 0.004, stallZ);

    if (tr === 1) {
      const planks = 5;
      for (let k = 0; k < planks; k++) {
        const px = -0.28 + k * 0.14;
        const r = bx(0.118, 0.032, rnd(0.48, 0.55), k & 1 ? 0xf4ecd8 : pick(WARM_ROOF_COLS), px, baseY + 0.46 + (k & 1 ? 0.012 : 0), 0.04);
        r.rotation.x = 0.3;
      }
      for (const s of [-1, 1]) addAncientPillar(mf, body, s * 0.33, baseY, 0.33, 0.46, 0.022, woodCol);
      addMessyClutter(mf, body, baseY, 3, 0.38, [
        { x: 0, z: stallZ, r: 0.36 },
        { x: -0.33, z: 0.33, r: 0.1 },
        { x: 0.33, z: 0.33, r: 0.1 },
      ]);
    } else {
      const wallW = rnd(0.58, 0.68);
      const wallH = rnd(0.3, 0.37) + tr * 0.052;
      const wallD = rnd(0.4, 0.46);
      const ox = rnd(-0.04, 0.04);
      const oz = -0.12;
      const rCol = tr >= 4 ? pick(SLATE_ROOF_COLS) : pick(WARM_ROOF_COLS);
      bx(wallW, wallH + 0.004, wallD, tr >= 3 ? wallCol : pick([0xdcc49c, 0xd8cfbc]), ox, baseY - 0.004, oz);
      for (const sx of [-1, 1]) {
        addAncientPillar(mf, body, ox + sx * (wallW / 2 + 0.032), baseY, oz + wallD / 2 + 0.028, wallH, 0.022, woodCol);
        if (sx < 0 || maybe(0.7)) {
          addTimberWindow(mf, body, ox + sx * rnd(0.14, 0.2), baseY + wallH * rnd(0.5, 0.64), oz + wallD / 2, 0.1, 0.12);
        }
      }
      addAncientRoof(mf, body, wallW + 0.04, wallD + 0.06, rnd(0.22, 0.28), baseY + wallH, rCol, 0x5a3a20, tr >= 3, ox, oz);
      if (maybe(0.65)) {
        const side: -1 | 1 = ox > 0 ? -1 : 1;
        addCozySideAwning(mf, body, ox + side * (wallW / 2), side, baseY, oz, wallD * 0.72, wallH * 0.68, woodCol, rCol);
      }
      addTorchBrazier(mf, body, -0.35, baseY, 0.36, rnd(0.24, 0.3));
      if (maybe(0.7)) addTorchBrazier(mf, body, 0.35, baseY, 0.36, rnd(0.24, 0.3));
      addMessyClutter(mf, body, baseY, 2, 0.38, [
        { x: ox, z: oz, r: Math.max(wallW, wallD) * 0.65 },
        { x: 0, z: stallZ, r: 0.36 },
        { x: -0.35, z: 0.36, r: 0.12 },
        { x: 0.35, z: 0.36, r: 0.12 },
      ]);
    }
    if (tr >= 3) {
      const chest = bx(rnd(0.15, 0.21), 0.1, 0.12, 0xc9a35a, rnd(-0.08, 0.08), baseY + stallH - 0.002, stallZ, 0x553d00);
      chest.rotation.y = rnd(-0.18, 0.18);
    }
    if (tr >= 4) {
      const ingot = m(new THREE.OctahedronGeometry(0.14, 0), 0xffdc55, 0, baseY + 1.12, 0, 0xaa7700);
      root.userData.an = (_dt: number, tm: number) => {
        ingot.rotation.y = tm * 1.4;
        ingot.position.y = baseY + 1.12 + Math.sin(tm * 2) * 0.05;
      };
    }
  } else if (t === 37) {
    // ⚗️ Ancient Stone Rotunda Alchemy Hall (upper lantern drum seated strictly above lower roof)
    const baseR = rnd(0.38, 0.43);
    const stepH = rnd(0.06, 0.078);
    const platY = baseY + stepH;
    cy(baseR, stepH + 0.004, wallCol, 0, baseY - 0.004, 0, 0, pick([8, 10, 12]));
    const colN = tr >= 3 ? pick([5, 6]) : 4;
    const h = rnd(0.42, 0.5) + 0.085 * tr;
    for (let k = 0; k < colN; k++) {
      const a = (k / colN) * Math.PI * 2 + Math.PI / colN;
      const pr = baseR * 0.78;
      addAncientPillar(mf, body, Math.cos(a) * pr, platY, Math.sin(a) * pr, h, rnd(0.02, 0.026), tr >= 3 ? 0xd8d0be : woodCol);
    }
    const roofCol = tr >= 4 ? pick(MOSS_ROOF_COLS) : tr >= 2 ? pick(SLATE_ROOF_COLS) : pick(WARM_ROOF_COLS);
    const r1 = addAncientRoof(mf, body, baseR * 1.82, baseR * 1.82, rnd(0.22, 0.27), platY + h, roofCol, 0x4a2f1a, tr >= 3);
    if (tr >= 3) {
      // Stone collar pedestal + upper lantern drum seated cleanly above r1.topY (ZERO roof/drum intersection!)
      const pedY = r1.topY - 0.006;
      cy(0.26, 0.032, 0xd8d0be, 0, pedY, 0, 0, 8);
      const drumY = pedY + 0.032;
      const drumH = 0.14;
      cy(0.22, drumH + 0.004, wallCol, 0, drumY - 0.002, 0, 0, 8);
      const r2 = addAncientRoof(mf, body, 0.42, 0.42, 0.17, drumY + drumH, pick(MOSS_ROOF_COLS), 0x4a2f1a, true);
      sp(0.048, 0xc9a35a, 0, r2.topY + 0.038, 0, 0x664400);
    }
    m(gCauldron(rnd(0.78, 0.92)), 0x7a5c38, 0, platY + 0.035, 0, 0, { roughness: 0.32, metalness: 0.78 });
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      cy(0.02, 0.08, 0x5c4426, Math.cos(a) * 0.11, platY - 0.002, Math.sin(a) * 0.11, 0, 6);
    }
    cy(0.125, 0.024, 0x66ffaa, 0, platY + 0.228, 0, 0x22aa66, 12);
    const bs = [0, 1, 2, 3].map(() => sp(rnd(0.034, 0.046), 0xaaffcc, 0, platY + 0.28, 0, 0x228855));
    let daoRing: THREE.Mesh | null = null;
    if (tr >= 4) {
      daoRing = m(gTorus(0.43, 0.02, 8, 32), 0x7effc0, 0, platY + 0.26, 0, 0x22aa66);
      daoRing.rotation.x = Math.PI / 2;
      daoRing.castShadow = false;
    }
    root.userData.an = (_dt: number, tm: number) => {
      bs.forEach((b, i) => {
        const q = (tm * 0.55 + i / bs.length) % 1;
        b.position.set(Math.sin(i * 2 + tm * 1.5) * 0.075, platY + 0.26 + q * 0.44, Math.cos(i * 2 + tm) * 0.075);
        b.scale.setScalar(1 - q * 0.55);
      });
      if (daoRing) daoRing.rotation.z = tm * 1.25;
    };
  } else if (t === 38) {
    // 🔨 Ancient Stone Masonry Smithy & Forge (exterior stone chimney breast + cozy side shed)
    const bw = rnd(0.48, 0.54);
    const bh = rnd(0.32, 0.39) + 0.052 * tr;
    const bd = rnd(0.42, 0.48);
    const ox = rnd(-0.1, -0.05);
    const oz = -0.11;
    const rCol = tr >= 4 ? pick(WARM_ROOF_COLS) : pick(SLATE_ROOF_COLS);
    bx(bw, bh + 0.004, bd, tr >= 3 ? pick([0x686870, 0x5c5c64]) : pick([0x78746c, 0x6e6a62]), ox, baseY - 0.004, oz);
    const rf = addAncientRoof(mf, body, bw + 0.04, bd + 0.04, rnd(0.19, 0.24), baseY + bh, rCol, 0x4a2f1a, tr >= 4, ox, oz);

    // Optional side lean-to woodshed tucked neatly against right wall below main eave
    if (maybe(0.68)) {
      const wingW = 0.16;
      const wingH = bh * 0.62;
      const wingD = bd * 0.68;
      const wx = ox + bw / 2 + wingW / 2 + 0.006;
      bx(wingW, wingH + 0.004, wingD, pick(STONE_BASE_COLS), wx, baseY - 0.004, oz + 0.02);
      const shedRoof = bx(wingW + 0.036, 0.026, wingD + 0.036, pick(WARM_ROOF_COLS), wx + 0.015, baseY + wingH + 0.012, oz + 0.02);
      shedRoof.rotation.z = -0.16;
    } else {
      addCozyWallProps(mf, body, ox + bw / 2 + 0.07, baseY, oz + 0.04, 'logs', woodCol);
    }

    // Full-height exterior stone chimney breast rising cleanly along back-right corner past the eave
    const chW = rnd(0.11, 0.13);
    const cx = ox + bw * 0.24;
    const cz = oz - bd / 2 - chW * 0.48;
    const totalChH = (rf.topY - baseY) + rnd(0.14, 0.22);
    bx(chW, totalChH + 0.004, chW, 0x52525a, cx, baseY - 0.004, cz);
    bx(chW + 0.024, 0.024, chW + 0.024, 0x6c6c74, cx, baseY + totalChH, cz);

    const gl = bx(0.2, 0.14, 0.02, 0xff7a20, ox, baseY + 0.045, oz + bd / 2 + 0.006, 0xcc4a10);
    const anvilX = -0.25;
    bx(0.14, 0.095, 0.095, 0x2d2d34, anvilX, baseY - 0.004, 0.28);
    bx(0.21, 0.045, 0.1, 0x3b3b44, anvilX, baseY + 0.091, 0.28).rotation.y = rnd(-0.16, 0.16);
    const tubH = rnd(0.13, 0.165);
    cy(0.078, tubH + 0.004, woodCol, 0.29, baseY - 0.004, 0.27);
    cy(0.064, 0.014, 0x3ac0ff, 0.29, baseY + tubH - 0.002, 0.27, 0x0a5a80, 10);

    bx(0.24, 0.026, 0.026, woodCol, 0.05, baseY + 0.19, 0.3);
    const bCount = Math.min(4, tr + 1);
    for (let k = 0; k < bCount; k++) {
      bx(0.024, rnd(0.16, 0.22), 0.014, 0xcfd8dc, -0.02 + k * 0.055, baseY + 0.01, 0.324);
    }
    const sm = [0, 1, 2].map(() => sp(rnd(0.046, 0.064), 0xb8b8c2, cx, baseY + totalChH + 0.12, cz));
    let swordHalo: THREE.Group | null = null;
    if (tr >= 4) {
      swordHalo = grp(body, 0, rf.topY + 0.35, 0);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2;
        mkMesh(gBox(0.032, 0.3, 0.015), 0xffd23a, Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36, swordHalo, 0x996600, {}, mf);
      }
    }
    root.userData.an = (_dt: number, tm: number) => {
      (gl.material as THREE.MeshStandardMaterial).emissive.setHex(Math.sin(tm * 5) > 0 ? 0xcc4a10 : 0xf07224);
      sm.forEach((s, i) => {
        const q = (tm * 0.4 + i / 3) % 1;
        s.position.set(cx + q * 0.12, baseY + totalChH + 0.08 + q * 0.45, cz);
        s.scale.setScalar(0.55 + q * 1.15);
      });
      if (swordHalo) swordHalo.rotation.y = tm * 1.35;
    };
  } else if (t === 39) {
    // 🏥 Ancient Limestone Healer Sanctuary (upper floor cleanly above lower roof peak)
    const w = rnd(0.58, 0.66);
    const h = rnd(0.36, 0.43) + 0.058 * tr;
    const d = rnd(0.44, 0.5);
    const oz = -0.05;
    const rCol = tr >= 4 ? pick(MOSS_ROOF_COLS) : 0x4d6858;
    bx(w, h + 0.004, d, wallCol, 0, baseY - 0.004, oz);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addAncientPillar(mf, body, sx * (w / 2 + 0.034), baseY, oz + sz * (d / 2 + 0.034), h, 0.022, woodCol);
      }
      addTimberWindow(mf, body, sx * rnd(0.16, 0.2), baseY + h * rnd(0.46, 0.58), oz + d / 2, 0.095, 0.12);
    }
    const r1 = addAncientRoof(mf, body, w + 0.05, d + 0.05, rnd(0.2, 0.25), baseY + h, rCol, 0x4a2f1a, tr >= 4, 0, oz);

    if (tr >= 3) {
      const upperPedY = r1.topY - 0.006;
      bx(0.46, 0.032, 0.4, 0xd8d0be, 0, upperPedY, oz);
      const upperY = upperPedY + 0.032;
      const upperH = rnd(0.19, 0.24);
      bx(0.4, upperH + 0.004, 0.34, wallCol, 0, upperY - 0.002, oz);
      addAncientRoof(mf, body, 0.45, 0.39, 0.18, upperY + upperH, pick(MOSS_ROOF_COLS), 0x4a2f1a, tr >= 4, 0, oz);
    }

    // Staggered Z depths on door and healing cross so ZERO coplanar overlap
    bx(0.13, 0.2, 0.016, 0x5a3a20, 0, baseY - 0.002, oz + d / 2 + 0.004);
    bx(0.15, 0.042, 0.016, 0x3ddc84, 0, baseY + h * 0.74, oz + d / 2 + 0.008, 0x1a8a4a);
    bx(0.042, 0.15, 0.022, 0x3ddc84, 0, baseY + h * 0.74, oz + d / 2 + 0.012, 0x1a8a4a);

    if (maybe(0.65)) {
      addCozyWallProps(mf, body, 0.22, baseY, 0.3, 'planter', woodCol);
    }
    m(gGourd(rnd(0.3, 0.38)), 0x70b898, -0.22, baseY - 0.002, 0.3, 0, { roughness: 0.26, clearcoat: 0.4 });
    if (tr >= 2) {
      addTorchBrazier(mf, body, -0.35, baseY, 0.34, rnd(0.22, 0.27));
      if (maybe(0.75)) addTorchBrazier(mf, body, 0.35, baseY, 0.34, rnd(0.22, 0.27));
    }
    addMessyClutter(mf, body, baseY, 2, 0.38, [
      { x: 0, z: oz, r: Math.max(w, d) * 0.64 },
      { x: -0.22, z: 0.3, r: 0.12 },
      { x: 0.22, z: 0.3, r: 0.12 },
      { x: -0.35, z: 0.34, r: 0.1 },
      { x: 0.35, z: 0.34, r: 0.1 },
    ]);
    const orbs: THREE.Mesh[] = [];
    if (tr >= 3) {
      for (const s of [-1, 1]) orbs.push(sp(0.055, 0x66ff99, s * 0.3, baseY + 0.26, 0.34, 0x1a8a4a));
      root.userData.an = (_dt: number, tm: number) => {
        orbs.forEach((o, k) => {
          o.position.y = baseY + 0.26 + Math.sin(tm * 2.5 + k * 2) * 0.055;
        });
      };
    }
  } else {
    // 🛏 Ancient Half-Timbered Stone Keep / Disciple Quarters (t === 40)
    // Strictly tiered using exact RoofMetrics.topY so intermediate ridges NEVER pierce upper decks!
    const floors = tr;
    let curY = baseY;
    let curW = rnd(0.58, 0.64);
    let curD = rnd(0.48, 0.54);
    let ox = 0;
    let oz = 0;
    const roofCol = tr >= 4 ? pick(SLATE_ROOF_COLS) : pick(WARM_ROOF_COLS);
    for (let fl = 0; fl < floors; fl++) {
      const fh = rnd(0.23, 0.28);
      bx(curW, fh + 0.004, curD, pick(STONE_WALL_COLS), ox, curY - 0.004, oz);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addAncientPillar(mf, body, ox + sx * (curW / 2 + 0.03), curY, oz + sz * (curD / 2 + 0.03), fh, 0.018, woodCol);
        }
      }
      if (fl === 0) {
        const doorX = ox + rnd(-0.07, 0.07);
        bx(0.14, 0.185, 0.016, 0x4a2f1a, doorX, curY - 0.002, oz + curD / 2 + 0.004);
        if (maybe(0.6)) {
          const side: -1 | 1 = maybe() ? -1 : 1;
          addCozySideAwning(mf, body, ox + side * (curW / 2), side, curY, oz, curD * 0.52, fh * 0.72, woodCol, roofCol, 0.09);
        }
      }
      for (let k = -1; k <= 1; k++) {
        if (fl === 0 && k === 0) continue;
        if (maybe(0.75)) {
          addTimberWindow(mf, body, ox + k * curW * 0.28, curY + fh * rnd(0.46, 0.58), oz + curD / 2, 0.08, 0.095);
        }
      }
      const isTop = fl === floors - 1;
      const roofH = isTop ? rnd(0.22, 0.27) : 0.075;
      const rf = addAncientRoof(mf, body, curW + 0.04, curD + 0.04, roofH, curY + fh, roofCol, 0x5a3a20, tr >= 3, ox, oz);

      if (isTop) {
        m(gCyl(0.015, 0.032, 0.11, 8), 0xc9a35a, ox, rf.topY + 0.045, oz, 0x664400);
        sp(0.045, 0xffd23a, ox, rf.topY + 0.125, oz, 0x886600);
      } else {
        const nextW = curW * rnd(0.76, 0.84);
        const nextD = curD * rnd(0.78, 0.86);
        const deckY = rf.topY - 0.004;
        bx(nextW + 0.06, 0.035, nextD + 0.06, 0x5a3a20, ox, deckY, oz);
        const maxShiftX = (curW - nextW) * 0.35;
        const maxShiftZ = (curD - nextD) * 0.35;
        ox += rnd(-maxShiftX, maxShiftX);
        oz += rnd(-maxShiftZ, maxShiftZ);
        curY = deckY + 0.035;
        curW = nextW;
        curD = nextD;
      }
    }
    if (tr >= 2) {
      addTorchBrazier(mf, body, -0.36, baseY, 0.36, rnd(0.23, 0.29));
      if (maybe(0.7)) addTorchBrazier(mf, body, 0.36, baseY, 0.36, rnd(0.23, 0.29));
    }
    addMessyClutter(mf, body, baseY, 2, 0.38, [
      { x: 0, z: 0, r: 0.42 },
      { x: -0.36, z: 0.36, r: 0.12 },
      { x: 0.36, z: 0.36, r: 0.12 },
    ]);
    if (tr >= 4) {
      const qiRing = m(gTorus(0.36, 0.018, 8, 28), 0x70e8ff, ox, curY + 0.7, oz, 0x2090d0);
      qiRing.rotation.x = Math.PI / 2;
      const cry = m(new THREE.OctahedronGeometry(0.105, 0), 0x80f0ff, ox, curY + 0.74, oz, 0x20a0e0);
      root.userData.an = (_dt: number, tm: number) => {
        qiRing.rotation.z = tm * 1.1;
        cry.rotation.y = -tm * 1.6;
        cry.position.y = curY + 0.74 + Math.sin(tm * 2.4) * 0.04;
      };
    }
  }
}

function buildTownOrLegacyBuilding(
  t: number,
  l: number,
  body: THREE.Group,
  root: THREE.Group,
  mf: ReturnType<typeof createLocalMatFactory>
) {
  const m = (geo: THREE.BufferGeometry, c: number, x: number, y: number, z: number, e = 0, opts?: MatOpts) =>
    mkMesh(geo, c, x, y, z, body, e, opts, mf);
  const bx = (w: number, h: number, d: number, c: number, x: number, y: number, z: number, e = 0, opts?: MatOpts) =>
    m(gBox(w, h, d), c, x, y + h / 2, z, e, opts);
  const cy = (r: number, h: number, c: number, x: number, y: number, z: number, e = 0, n = 10) =>
    m(gCyl(r, r, h, n), c, x, y + h / 2, z, e);
  const sp = (r: number, c: number, x: number, y: number, z: number, e = 0) =>
    m(gSph(r, 10, 8), c, x, y, z, e);
  const hb = rnd(0.25, 0.33) + 0.055 * l;
  const woodCol = pick(WOOD_COLS);

  if (t === 28) {
    // ⛺ Ancient Field Camp
    cy(0.45, 0.04, 0x9a8458, 0, -0.01, 0, 0, 16); // -0.01 .. +0.030
    for (const s of [-1, 1]) {
      const tg = grp(body, s * rnd(0.22, 0.25), 0.032, rnd(-0.2, -0.15));
      tg.rotation.y = rnd(-0.14, 0.14);
      const col = s < 0 ? pick([0xb5651d, 0xa8561e]) : pick([0x486e8e, 0x527a68]);
      for (const q of [-1, 1]) {
        const p = mkMesh(gBox(0.024, 0.31, 0.4), col, q * 0.092, 0.145, 0, tg, 0, {}, mf);
        p.rotation.z = q * 0.5;
      }
      mkMesh(gCyl(0.018, 0.018, 0.44, 6), 0x4a2f1a, 0, 0.29, 0, tg, 0, undefined, mf).rotation.x = Math.PI / 2;
      bx(0.13, 0.028, 0.22, s < 0 ? 0x8a3a2a : 0x3a5a7a, s * 0.24, 0.03, 0.18).rotation.y = rnd(-0.12, 0.12);
    }
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * 6.283;
      sp(rnd(0.032, 0.042), pick(STONE_BASE_COLS), Math.cos(a) * 0.1, 0.046, 0.28 + Math.sin(a) * 0.1).scale.y = 0.7;
    }
    const f1 = m(gCone(0.066, 0.18, 6), 0xff7a1a, 0, 0.14, 0.28, 0xff5500);
    const f2 = m(gCone(0.034, 0.11, 6), 0xffd23a, 0, 0.12, 0.28, 0xffaa00);
    cy(0.014, rnd(0.46, 0.54), 0x4a2f1a, -0.39, 0.026, -0.39);
    bx(0.02, 0.13, 0.17, 0xb5651d, -0.39, 0.37, -0.29);
    cy(0.014, rnd(0.46, 0.54), 0x4a2f1a, 0.39, 0.026, -0.39);
    bx(0.02, 0.13, 0.17, 0x5a7a9a, 0.39, 0.37, -0.29);
    root.userData.an = (_dt: number, tm: number) => {
      f1.scale.y = 0.85 + Math.sin(tm * 13) * 0.18;
      f2.scale.y = 0.9 + Math.sin(tm * 17 + 1) * 0.2;
    };
  } else if (t === 29 || t === 30) {
    cy(0.45, 0.04, 0xcdb88a, 0, -0.01, 0, 0, 16);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * 6.283;
      const st = cy(rnd(0.016, 0.022), rnd(0.07, 0.1), pick(WOOD_COLS), Math.cos(a) * 0.41, 0.028, Math.sin(a) * 0.41, 0, 6);
      st.rotation.z = rnd(-0.08, 0.08);
    }
    const dg = grp(body, rnd(-0.04, 0.04), 0.03, -0.16);
    dg.rotation.y = rnd(-0.12, 0.12);
    if (t === 29) {
      mkMesh(gCyl(0.03, 0.03, 0.5, 6), 0x6b4a2a, 0, 0.25, 0, dg, 0, undefined, mf);
      mkMesh(gCyl(0.1, 0.1, 0.24, 8), 0xd9b860, 0, 0.36, 0, dg, 0, undefined, mf);
      mkMesh(gBox(0.42, 0.045, 0.045), 0x6b4a2a, 0, 0.42, 0, dg, 0, undefined, mf);
      mkMesh(gSph(0.085, 10, 8), 0xd9b860, 0, 0.57, 0, dg, 0, undefined, mf);
      for (const s of [-1, 1]) bx(0.03, 0.3, 0.03, 0x6b4a2a, 0.3 + s * 0.1, 0.028, -0.35);
      bx(0.26, 0.03, 0.03, 0x6b4a2a, 0.3, 0.28, -0.35);
      for (let k = 0; k < 3; k++) bx(0.022, rnd(0.22, 0.27), 0.014, 0xcfd8dc, 0.23 + k * 0.07, 0.05, -0.325);
    } else {
      for (const q of [-1, 1]) {
        const leg = mkMesh(gCyl(0.015, 0.015, 0.48, 6), 0x6b4a2a, q * 0.12, 0.22, -0.06, dg, 0, undefined, mf);
        leg.rotation.z = q * 0.25;
      }
      const d = mkMesh(gCyl(0.2, 0.2, 0.03, 16), 0xf2e6c8, 0, 0.42, 0, dg, 0, undefined, mf);
      d.rotation.x = Math.PI / 2;
      for (const [r, c, zOff] of [
        [0.15, 0xb03a2a, 0.012],
        [0.1, 0xf2e6c8, 0.02],
        [0.05, 0xd9a020, 0.028],
      ] as [number, number, number][]) {
        const ring = mkMesh(gCyl(r, r, 0.012, 16), c, 0, 0.42, zOff, dg, 0, undefined, mf);
        ring.rotation.x = Math.PI / 2;
      }
      cy(0.06, 0.16, 0x8a5a2b, 0.32, 0.028, -0.32);
      for (let k = 0; k < 5; k++) cy(0.006, 0.2, 0x6b4a2a, 0.29 + k * 0.015, 0.17, -0.32).rotation.z = rnd(-0.1, 0.1);
    }
    cy(0.014, rnd(0.46, 0.54), 0x4a2f1a, -0.34, 0.028, -0.34);
    bx(0.02, 0.14, 0.17, t === 29 ? 0xb5651d : 0x5a7a9a, -0.34, 0.38, -0.24);
    root.userData.an = (dt: number, tm: number) => {
      if (root.userData.hit > 0) {
        root.userData.hit -= dt;
        dg.rotation.z = Math.sin(tm * 16) * 0.1 * Math.min(1, root.userData.hit * 4);
      } else {
        dg.rotation.z *= 0.9;
      }
    };
  } else if (t === 26) {
    // 🌉 Arched Stone & Timber Bridge
    for (let k = -3; k <= 3; k++) {
      const zPos = k * 0.135;
      const archY = 0.08 + Math.cos((k / 3.5) * (Math.PI / 2)) * 0.11;
      const plank = bx(rnd(0.48, 0.52), 0.032, 0.105, pick([0xa86b32, 0x8f5826, 0x99612d]), rnd(-0.008, 0.008), archY, zPos);
      plank.rotation.x = -(k / 3.5) * 0.24;
      plank.rotation.y = rnd(-0.015, 0.015);
      for (const s of [-1, 1]) {
        cy(0.022, rnd(0.18, 0.21), woodCol, s * 0.27, archY, zPos, 0, 8);
        if (k === -3 || k === 0 || k === 3) {
          sp(0.03, 0xd8d0be, s * 0.27, archY + 0.21, zPos);
        }
      }
    }
    for (const s of [-1, 1]) {
      const archRail = m(gTorus(0.46, 0.02, 6, 18, Math.PI * 0.65), woodCol, s * 0.27, -0.15, 0);
      archRail.rotation.y = Math.PI / 2;
      archRail.rotation.z = Math.PI * 0.175;
    }
  } else if (t === 31) {
    // 🔮 Ancient Five-Element Stone Altar (pillars cleanly seated on outer octagon rim)
    const bH = 0.05;
    bx(0.86, bH + 0.01, 0.86, pick(STONE_BASE_COLS), 0, -0.01, 0);
    cy(0.42, 0.065, 0x8a8aa0, 0, bH - 0.002, 0, 0, 8);
    cy(0.27, 0.04, 0xb8b8cc, 0, bH + 0.06, 0, 0, 8);
    const cr = m(new THREE.OctahedronGeometry(0.14, 0), 0x80e0ff, 0, 0.45, 0, 0x3aa0ff, { roughness: 0.14, clearcoat: 0.8 });
    const ring = m(gTorus(0.23, 0.016, 6, 24), 0xc9a35a, 0, 0.45, 0, 0x664400);
    ring.rotation.x = Math.PI * 0.35;
    [0xe05050, 0x9aa0aa, 0x4aa0ff, 0x50d070, 0xf0a030].forEach((c, k) => {
      const a = (k / 5) * 6.283 + rnd(-0.06, 0.06);
      const ph = rnd(0.18, 0.26) + 0.03 * l;
      const rad = 0.35;
      bx(rnd(0.058, 0.072), ph + 0.004, rnd(0.058, 0.072), pick([0x706c64, 0x66625a, 0x807a70]), Math.sin(a) * rad, bH + 0.058, Math.cos(a) * rad);
      sp(rnd(0.034, 0.044), c, Math.sin(a) * rad, bH + 0.06 + ph + 0.038, Math.cos(a) * rad, c);
    });
    root.userData.an = (_dt: number, tm: number) => {
      cr.rotation.y = tm * 1.4;
      cr.position.y = 0.45 + Math.sin(tm * 2.2) * 0.035;
      ring.rotation.z = -tm * 1.1;
    };
  } else if (t === 32) {
    // 🧪 Ancient Apothecary Cottage
    const bH = 0.05;
    bx(0.86, bH + 0.01, 0.86, pick(STONE_BASE_COLS), 0, -0.01, 0);
    const cw = rnd(0.5, 0.58);
    const cd = rnd(0.4, 0.46);
    const cx = -0.07;
    const cz = -0.08;
    const rCol = pick(MOSS_ROOF_COLS);
    bx(cw, hb + 0.004, cd, pick(STONE_WALL_COLS), cx, bH - 0.004, cz);
    for (const sx of [-1, 1]) addAncientPillar(mf, body, cx + sx * (cw / 2 + 0.03), bH, cz + cd / 2 + 0.025, hb, 0.02, woodCol);
    addAncientRoof(mf, body, cw + 0.05, cd + 0.05, rnd(0.19, 0.25), bH + hb, rCol, 0x4a2f1a, l >= 3, cx, cz);
    if (maybe(0.6)) addCozyWallProps(mf, body, cx - cw / 2 - 0.06, bH, cz + 0.04, 'planter', woodCol);
    bx(0.12, 0.17, 0.016, 0x5a3a20, cx, bH - 0.002, cz + cd / 2 + 0.004);
    m(gCauldron(rnd(0.54, 0.68)), 0x45403a, 0.26, bH + 0.018, 0.23, 0, { roughness: 0.34, metalness: 0.78 });
    cy(0.088, 0.02, 0x6ad07a, 0.26, bH + 0.156, 0.23, 0x2a8a3a, 10);
    addMessyClutter(mf, body, bH, 2, 0.37, [
      { x: cx, z: cz, r: 0.4 },
      { x: 0.26, z: 0.23, r: 0.18 },
    ]);
  } else if (t === 33) {
    // 📜 Ancient Stone Archive Watchtower (decks strictly seated above rf.topY)
    const bH = 0.055;
    bx(0.88, bH + 0.01, 0.88, pick(STONE_BASE_COLS), 0, -0.01, 0);
    let ox = 0;
    let oz = 0;
    let topY = bH;
    const tiers = 2 + l;
    for (let k = 0; k < tiers; k++) {
      const w = 0.54 - k * 0.07;
      const fh = rnd(0.18, 0.22);
      bx(w, fh + 0.004, w, pick(STONE_WALL_COLS), ox, topY - 0.004, oz);
      for (const sx of [-1, 1]) {
        addAncientPillar(mf, body, ox + sx * (w / 2 + 0.028), topY, oz + w / 2 + 0.028, fh, 0.017, woodCol);
      }
      const isTop = k === tiers - 1;
      const rf = addAncientRoof(mf, body, w + 0.04, w + 0.04, isTop ? 0.14 : 0.085, topY + fh, pick(SLATE_ROOF_COLS), 0x5a3a20, l >= 3, ox, oz);
      if (!isTop) {
        const deckY = rf.topY - 0.004;
        const nextW = 0.54 - (k + 1) * 0.07;
        bx(nextW + 0.05, 0.03, nextW + 0.05, 0x5a3a20, ox, deckY, oz);
        const shift = (w - nextW) * 0.32;
        ox += rnd(-shift, shift);
        oz += rnd(-shift, shift);
        topY = deckY + 0.03;
      } else {
        topY = rf.topY;
      }
    }
    sp(0.048, 0xc9a35a, ox, topY + 0.035, oz, 0x664400);
  } else if (t === 34) {
    // 🛶 Timber Sky Pier & Classic Wooden Sky-Caravel
    const bH = 0.055;
    bx(0.88, bH + 0.01, 0.88, woodCol, 0, -0.01, 0);
    for (const x of [-0.38, 0.38]) {
      for (const z of [-0.38, 0.38]) {
        cy(rnd(0.025, 0.032), rnd(0.18, 0.25), woodCol, x, bH - 0.004, z, 0, 6);
      }
    }
    addTorchBrazier(mf, body, 0.3, bH, 0.34, rnd(0.32, 0.38));
    addMessyClutter(mf, body, bH, 2, 0.35, [
      { x: 0.3, z: 0.34, r: 0.12 },
      { x: 0, z: 0, r: 0.2 },
    ]);

    const boat = grp(body, -0.02, 0.72, 0);
    mkMesh(gBox(0.42, 0.1, 0.22), 0x8a5224, 0, 0, 0, boat, 0, {}, mf);
    mkMesh(gCone(0.11, 0.2, 4), 0x6b3e1a, 0.31, 0.04, 0, boat, 0, {}, mf).rotation.z = -Math.PI / 2;
    mkMesh(gSph(0.04, 8, 6), 0xc9a35a, 0.42, 0.08, 0, boat, 0x664400, {}, mf);
    mkMesh(gBox(0.16, 0.12, 0.16), 0xebe3d0, -0.1, 0.11, 0, boat, 0, {}, mf);
    addAncientRoof(mf, boat, 0.2, 0.2, 0.08, 0.165, pick(SLATE_ROOF_COLS), 0x5a3a20, true, -0.1, 0);
    mkMesh(gCyl(0.014, 0.016, 0.42, 6), 0x4a2f1a, 0.08, 0.26, 0, boat, 0, undefined, mf);
    mkMesh(gBox(0.018, 0.26, 0.22), 0xf6eed8, 0.1, 0.3, 0, boat, 0xaa8844, {}, mf);
    root.userData.an = (_dt: number, tm: number) => {
      boat.position.y = 0.72 + Math.sin(tm * 1.6) * 0.05;
      boat.rotation.z = Math.sin(tm * 1.1) * 0.055;
    };
  } else if (t === 0) {
    bx(0.86, 0.09, 0.86, woodCol, 0, -0.01, 0);
    for (let k = -1; k < 2; k++) {
      bx(rnd(0.6, 0.72), 0.1 + 0.08 * l + rnd(-0.02, 0.03), 0.15, l > 2 ? 0xf2c94c : pick([0x4caf50, 0x5cb85c]), rnd(-0.03, 0.03), 0.076, k * 0.26);
    }
  } else if (t === 1) {
    const h = rnd(0.26, 0.34);
    cy(0.28 + 0.04 * l, h + 0.01, pick(STONE_BASE_COLS), 0, -0.01, 0, 0, 12);
    cy(0.19 + 0.04 * l, 0.04, 0x3aa0ff, 0, h - 0.002, 0, 0x0a4a66, 12);
  } else if (t === 3) {
    const bH = 0.06;
    const h = rnd(0.38, 0.48) + 0.11 * l;
    const w = rnd(0.62, 0.7);
    const d = rnd(0.62, 0.7);
    bx(0.84, bH + 0.01, 0.84, pick(STONE_BASE_COLS), 0, -0.01, 0);
    bx(w, h + 0.004, d, pick(STONE_WALL_COLS), 0, bH - 0.004, 0);
    addAncientRoof(mf, body, w + 0.04, d + 0.04, rnd(0.24, 0.3), bH + h, pick(WARM_ROOF_COLS), 0x4a2f1a, l >= 3);
  } else if (t === 4) {
    const bH = 0.06;
    const w = rnd(0.58, 0.66) + 0.03 * l;
    const h = rnd(0.3, 0.38) + 0.09 * l;
    const d = rnd(0.5, 0.58);
    const rCol = pick(WARM_ROOF_COLS);
    bx(0.88, bH + 0.01, 0.88, woodCol, 0, -0.01, 0);
    bx(w, h + 0.004, d, [0xb98a52, 0xa9713a, 0x8d6a4a, 0x7a8794][l - 1], 0, bH - 0.004, 0);
    addAncientRoof(mf, body, w + 0.04, d + 0.04, rnd(0.18, 0.24), bH + h, rCol, 0x4a2f1a, false);
    if (maybe(0.55)) addCozyWallProps(mf, body, -w / 2 - 0.06, bH, 0.05, 'logs', woodCol);
    bx(0.22, h * 0.72, 0.016, 0x3a2410, rnd(-0.07, 0.07), bH - 0.002, d / 2 + 0.004);
  } else if (t === 2) {
    const bH = 0.06;
    const h = [0.48, 0.66, 0.82, 1.45][l - 1] * rnd(0.9, 1.12);
    const w = rnd(0.48, 0.55) + 0.03 * l;
    const d = rnd(0.46, 0.54) + 0.03 * l;
    const rCol = l >= 3 ? pick(SLATE_ROOF_COLS) : pick(WARM_ROOF_COLS);
    bx(Math.max(w + 0.2, 0.84), bH + 0.01, Math.max(d + 0.12, 0.78), l === 3 ? 0x8a8070 : woodCol, 0, -0.01, 0);
    bx(w, h + 0.004, d, pick(STONE_WALL_COLS), 0, bH - 0.004, 0);
    addAncientRoof(mf, body, w, d, rnd(0.24, 0.32), bH + h, rCol, 0x5a3a20, l >= 3);
    if (maybe(0.6)) addCozySideAwning(mf, body, w / 2, 1, bH, 0, d * 0.6, Math.min(0.32, h * 0.65), woodCol, rCol, 0.085);
    addTimberWindow(mf, body, rnd(-0.1, 0.1), bH + h * 0.55, d / 2, 0.11, 0.13);
  } else {
    const bH = 0.045;
    bx(0.84, bH + 0.01, 0.84, pick(STONE_BASE_COLS), 0, -0.01, 0);
    if (DEC.includes(t)) {
      if (t === 12) {
        body.rotation.y = rnd(0, Math.PI * 2);
        cy(0.065, rnd(0.3, 0.38), 0x6b4a2a, 0, bH - 0.004, 0, 0, 8);
        const br = m(gCyl(0.04, 0.055, 0.28, 7), 0x6b4a2a, 0.06, bH + 0.38, 0);
        br.rotation.z = -rnd(0.28, 0.42);
        for (const [x, y, z, r] of [
          [0, 0.72, 0, 0.3],
          [0.2, 0.61, 0.08, 0.21],
          [-0.2, 0.64, -0.05, 0.22],
          [0.05, 0.88, 0.05, 0.19],
        ]) {
          const fl = sp(r * rnd(0.88, 1.12), pick([0xffb7c5, 0xffa8b8]), x, y, z, 0x552030);
          fl.scale.set(1.15, 0.72, 1.15);
        }
      } else if (t === 21) {
        cy(0.38, 0.12, 0xcfd8dc, 0, bH - 0.004, 0, 0, 16);
        cy(0.32, 0.04, 0x4fc3f7, 0, bH + 0.11, 0, 0x1a6a99, 16);
        cy(0.06, 0.3, 0xcfd8dc, 0, bH + 0.15, 0);
        sp(0.075, 0xbfefff, 0, bH + 0.48, 0, 0x4488aa);
      } else if (t === 25) {
        for (let k = 0; k < 7; k++) {
          const a = k * 0.9;
          sp(rnd(0.045, 0.065), pick(STONE_BASE_COLS), Math.sin(a) * 0.2, bH + 0.02, Math.cos(a) * 0.2);
        }
        const f1 = m(gCone(0.11, 0.3, 6), 0xff7a1a, 0, bH + 0.17, 0, 0xff5500);
        root.userData.an = (_dt: number, tm: number) => {
          f1.scale.y = 0.85 + Math.sin(tm * 13) * 0.18;
        };
      } else {
        const bw = rnd(0.46, 0.56);
        const bd = rnd(0.46, 0.56);
        const bh = rnd(0.3, 0.38);
        bx(bw, bh + 0.004, bd, pick(STONE_WALL_COLS), 0, bH - 0.004, 0);
        addAncientRoof(mf, body, bw + 0.04, bd + 0.04, rnd(0.19, 0.25), bH + bh, pick(WARM_ROOF_COLS), 0x5a3a20, false);
      }
    } else {
      const bw = rnd(0.54, 0.64);
      const bd = rnd(0.44, 0.52);
      const rCol = pick(WARM_ROOF_COLS);
      bx(bw, hb + 0.004, bd, pick(STONE_WALL_COLS), 0, bH - 0.004, 0);
      addAncientRoof(mf, body, bw + 0.04, bd + 0.04, rnd(0.2, 0.26), bH + hb, rCol, 0x5a3a20, l >= 4);
      if (maybe(0.55)) addCozyWallProps(mf, body, -bw / 2 - 0.06, bH, 0.04, 'planter', woodCol);
      bx(0.14, 0.18, 0.016, 0x5a3a1a, rnd(-0.07, 0.07), bH - 0.002, bd / 2 + 0.004);
      addTimberWindow(mf, body, (maybe() ? 1 : -1) * rnd(0.13, 0.18), bH + hb * 0.56, bd / 2, 0.09, 0.11);
    }
  }
}

export function buildBuildingMesh(t: number, l: number): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);

  // Gentle organic yaw & footprint shift staying safely inside the 1.0x1.0 tile
  if (t !== 26) {
    body.rotation.y = rnd(-0.045, 0.045);
    body.position.set(rnd(-0.014, 0.014), 0, rnd(-0.014, 0.014));
  }

  const mf = createLocalMatFactory();
  if (t >= 35) {
    buildCoreSectBuilding(t, l, body, g, mf);
  } else {
    buildTownOrLegacyBuilding(t, l, body, g, mf);
  }

  if (FN(t)) {
    const stoneCount = 2 + ((Math.random() * 2) | 0);
    for (let k = 0; k < stoneCount; k++) {
      // Stepping stones sunk cleanly into turf (-0.004 .. +0.018), clear of 0.0075 tile height
      const st = mkMesh(
        gCyl(rnd(0.05, 0.072), rnd(0.056, 0.08), 0.022, 7),
        pick([0xd9d0bc, 0xc8bfab, 0xbab19d]),
        (k & 1 ? 0.045 : -0.04) + rnd(-0.025, 0.025),
        0.007,
        0.54 + k * 0.14 + rnd(-0.012, 0.012),
        g,
        0,
        { roughness: 0.86 },
        mf
      );
      st.rotation.y = rnd(0, Math.PI);
      st.castShadow = false;
    }
  }

  if (DEC.includes(t)) {
    for (let k = 0; k < 3; k++) {
      const x = rnd(-0.4, 0.4);
      const z = rnd(-0.4, 0.4);
      if (Math.abs(x) < 0.34 && Math.abs(z) < 0.34) continue;
      mkMesh(gCone(0.025, 0.07, 5), pick([0x3fae4a, 0x2f8f3a, 0x5ab33d]), x, 0.036, z, g, 0, {}, mf);
    }
  }

  return g;
}
