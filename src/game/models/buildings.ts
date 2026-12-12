import * as THREE from 'three';
import { DEC, FN } from '../constants';
import {
  createLocalMatFactory,
  gAncientRoof,
  gBox,
  gCauldron,
  gCone,
  gCyl,
  gDodeca,
  gGourd,
  gIco,
  gOcta,
  gTorus,
  grp,
  mkMesh,
  type MatOpts,
} from '../materials';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(a: T[]): T => a[(Math.random() * a.length) | 0];
const maybe = (p = 0.5) => Math.random() < p;

const STONE_WALL_COLS = [0xf5ecd8, 0xf0e6d2, 0xeae0ca, 0xf8f1e2];
const STONE_BASE_COLS = [0xcbc2ae, 0xbeb5a1, 0xd4cbb6, 0xb5ac98];
const WOOD_COLS = [0x6b4426, 0x5c391e, 0x784e2d, 0x4f3018];
const SLATE_ROOF_COLS = [0x3b5978, 0x334d68, 0x446688];
const WARM_ROOF_COLS = [0x9c4835, 0x8a3e2d, 0xab543f];
const JADE_ROOF_COLS = [0x2f7d5c, 0x286e50, 0x388c68];
const LEAF_COLS = [0x478d42, 0x56a14d, 0x3e7d3a, 0x62ad56];
const FLOWER_COLS = [0xffb7c5, 0xffe07a, 0xfaf6ec, 0xa8e6ff];
const GOLD_TRIM = 0xe5b84b;
const BRONZE_WARM = 0xc9963b;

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
 * Faceted low-poly corner flower clusters & foliage tufts along clean building plinths.
 */
function addGardenBorder(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  w: number,
  d: number,
  baseY: number,
  ox = 0,
  oz = 0,
  withFlowers = true
) {
  for (const sx of [-1, 1]) {
    const bx = ox + sx * (w * 0.5 + 0.05);
    const bz = oz + d * 0.31;
    const bush = mkMesh(
      gIco(0.05, 0),
      pick(LEAF_COLS),
      bx,
      baseY + 0.024,
      bz,
      g,
      0,
      { roughness: 0.86, tex: 'none' },
      mf
    );
    bush.scale.set(1.18, 0.72, 1.15);
    bush.rotation.y = sx * 0.55;
    const bush2 = mkMesh(
      gIco(0.034, 0),
      pick(LEAF_COLS),
      bx - sx * 0.014,
      baseY + 0.02,
      bz - 0.042,
      g,
      0,
      { roughness: 0.88, tex: 'none' },
      mf
    );
    bush2.scale.set(1.05, 0.68, 1.05);
    if (withFlowers) {
      for (let f = 0; f < 2; f++) {
        mkMesh(
          gOcta(0.017, 0),
          pick(FLOWER_COLS),
          bx + sx * (f === 0 ? 0.014 : -0.01),
          baseY + (f === 0 ? 0.054 : 0.046),
          bz + (f === 0 ? 0.014 : -0.026),
          g,
          0x332210,
          { tex: 'none' },
          mf
        );
      }
    }
  }
}

/**
 * Crisp low-poly hanging crimson/gold lantern under eaves or porches.
 */
function addHangingLantern(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  scale = 1,
  col = 0xe84838
) {
  const lg = grp(g, x, y, z);
  lg.scale.setScalar(scale);
  mkMesh(gCyl(0.005, 0.005, 0.032, 4), 0x4f3018, 0, -0.016, 0, lg, 0, { tex: 'wood' }, mf);
  mkMesh(gBox(0.034, 0.01, 0.034), GOLD_TRIM, 0, -0.035, 0, lg, 0x443008, {}, mf);
  mkMesh(gCyl(0.024, 0.024, 0.048, 6), col, 0, -0.062, 0, lg, 0xc83a14, { roughness: 0.3 }, mf);
  mkMesh(gBox(0.032, 0.009, 0.032), GOLD_TRIM, 0, -0.088, 0, lg, 0x443008, {}, mf);
  mkMesh(gCone(0.008, 0.026, 4), 0xd9382a, 0, -0.104, 0, lg, 0x661008, {}, mf).rotation.x = Math.PI;
}

/**
 * Faceted low-poly double-panel timber door with carved frame, brass knockers & lintel plaque.
 */
function addTimberDoor(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  x: number,
  baseY: number,
  z: number,
  w = 0.14,
  h = 0.2,
  gold = false
) {
  const dg = grp(g, x, baseY, z);
  // Threshold step & side jamb posts
  mkMesh(gBox(w + 0.05, 0.018, 0.045), 0xd4cbb6, 0, 0.008, 0.015, dg, 0, { tex: 'stone' }, mf);
  for (const s of [-1, 1]) {
    mkMesh(gBox(0.018, h + 0.016, 0.026), 0x4f3018, s * (w / 2 + 0.006), h / 2 + 0.008, 0.006, dg, 0, { tex: 'wood' }, mf);
  }
  mkMesh(gBox(w + 0.036, 0.024, 0.03), gold ? GOLD_TRIM : 0x4f3018, 0, h + 0.016, 0.008, dg, gold ? 0x443008 : 0, {}, mf);

  // Twin recessed wooden leaves with vertical stiles & brass knockers
  for (const s of [-1, 1]) {
    mkMesh(gBox(w * 0.46, h - 0.01, 0.014), 0x6b4426, s * (w * 0.245), h / 2 + 0.006, 0.004, dg, 0, { tex: 'wood' }, mf);
    mkMesh(gBox(w * 0.34, h * 0.36, 0.008), 0x56341b, s * (w * 0.245), h * 0.68, 0.012, dg, 0, { tex: 'wood' }, mf);
    mkMesh(gOcta(0.011, 0), GOLD_TRIM, s * 0.018, h * 0.48, 0.017, dg, 0x553d08, {}, mf);
  }
  if (gold) {
    mkMesh(gBox(w * 0.72, 0.032, 0.02), 0x264466, 0, h + 0.046, 0.012, dg, 0, { tex: 'wood' }, mf);
    mkMesh(gBox(w * 0.56, 0.016, 0.008), GOLD_TRIM, 0, h + 0.046, 0.022, dg, 0x664400, {}, mf);
  }
}

/**
 * Faceted low-poly tree (grounded stump + cut face + multi-branch angular canopy) & spirit crystal outcrop.
 */
export function buildResourceNode(t: number): THREE.Group {
  const g = new THREE.Group();
  const mf = createLocalMatFactory();
  if (t === 1) {
    g.rotation.y = rnd(0, Math.PI * 2);
    const d1 = gDodeca(rnd(0.27, 0.33), 0);
    const d2 = gDodeca(rnd(0.17, 0.22), 0);
    const d3 = gDodeca(rnd(0.13, 0.17), 0);
    const d4 = gDodeca(rnd(0.1, 0.14), 0);
    const r1 = mkMesh(d1, pick([0x848b92, 0x777e85, 0x8d949b]), 0, 0.2, 0, g, 0, { roughness: 0.86, metalness: 0.05, flatShading: true, tex: 'stone' }, mf);
    r1.scale.set(rnd(0.95, 1.16), rnd(0.75, 1.0), rnd(0.88, 1.1));
    r1.rotation.set(rnd(-0.15, 0.15), rnd(0, 3), rnd(-0.15, 0.15));
    const r2 = mkMesh(d2, pick([0x6c737a, 0x747b82]), rnd(0.22, 0.28), 0.14, rnd(0.14, 0.22), g, 0, { roughness: 0.88, metalness: 0.05, flatShading: true, tex: 'stone' }, mf);
    r2.rotation.set(rnd(0.1, 0.5), rnd(0.3, 1.2), rnd(0.1, 0.4));
    const r3 = mkMesh(d3, 0x91989e, rnd(-0.26, -0.18), 0.11, rnd(-0.2, -0.14), g, 0, { roughness: 0.85, flatShading: true, tex: 'stone' }, mf);
    r3.rotation.set(rnd(-0.3, 0.2), rnd(0.2, 1), rnd(0.2, 0.6));
    const r4 = mkMesh(d4, 0x686f76, rnd(-0.12, 0.1), 0.08, rnd(-0.28, -0.2), g, 0, { roughness: 0.88, flatShading: true, tex: 'stone' }, mf);
    r4.rotation.set(rnd(-0.2, 0.3), rnd(0, 2), rnd(-0.2, 0.2));

    // Clustered glowing spirit crystal shards
    const c1 = mkMesh(gCone(rnd(0.068, 0.092), rnd(0.24, 0.32), 5), 0x7aeaff, rnd(-0.14, -0.09), 0.38, rnd(0.06, 0.12), g, 0x1a82a6, { roughness: 0.12, metalness: 0.24, clearcoat: 0.85 }, mf);
    c1.rotation.z = rnd(0.18, 0.36);
    const c2 = mkMesh(gCone(rnd(0.048, 0.068), rnd(0.18, 0.24), 5), 0xb8f6ff, rnd(0.09, 0.14), 0.35, rnd(-0.12, -0.06), g, 0x2492b5, { roughness: 0.12, metalness: 0.24, clearcoat: 0.85 }, mf);
    c2.rotation.z = -rnd(0.16, 0.34);
    const c3 = mkMesh(gCone(rnd(0.036, 0.05), rnd(0.12, 0.17), 5), 0x52d4ff, 0.02, 0.39, 0.12, g, 0x107090, { roughness: 0.14, metalness: 0.22 }, mf);
    c3.rotation.x = 0.28;
    const moss = mkMesh(gIco(rnd(0.085, 0.11), 0), pick(LEAF_COLS), -0.18, 0.055, 0.22, g, 0, {}, mf);
    moss.scale.set(1.25, 0.42, 1.1);
    mkMesh(gOcta(0.024, 0), pick(FLOWER_COLS), -0.18, 0.09, 0.24, g, 0x222210, {}, mf);
  } else if (t === 3) {
    // Rich clay & loam spirit-earth mound with clods, pebbles, and wooden excavation stake
    g.rotation.y = rnd(0, Math.PI * 2);
    const baseRim = mkMesh(gCyl(0.32, 0.36, 0.06, 8), 0x6e4a2b, 0, 0.03, 0, g, 0, { roughness: 0.94, flatShading: true, tex: 'none' }, mf);
    baseRim.scale.set(1.06, 1, 0.96);
    const m1 = mkMesh(gDodeca(0.24, 0), 0x8a5c34, -0.02, 0.14, 0.01, g, 0, { roughness: 0.92, flatShading: true }, mf);
    m1.scale.set(1.22, 0.72, 1.12);
    const m2 = mkMesh(gDodeca(0.15, 0), 0x9c6b3f, 0.15, 0.1, 0.12, g, 0, { roughness: 0.9, flatShading: true }, mf);
    m2.scale.set(1.05, 0.65, 0.95);
    const m3 = mkMesh(gDodeca(0.13, 0), 0x734926, -0.17, 0.09, -0.12, g, 0, { roughness: 0.94, flatShading: true }, mf);
    m3.scale.set(1.1, 0.62, 1.0);
    // Scattered earth clods & golden loam flecks
    for (const [cx, cy, cz, cr, col] of [
      [0.24, 0.06, -0.1, 0.055, 0x7d532d],
      [-0.22, 0.05, 0.16, 0.05, 0x96673d],
      [0.04, 0.25, -0.02, 0.085, 0xa37348],
    ] as [number, number, number, number, number][]) {
      const clod = mkMesh(gDodeca(cr, 0), col, cx, cy, cz, g, 0, { roughness: 0.92, flatShading: true }, mf);
      clod.scale.set(1.1, 0.72, 1.0);
    }
    // Small wooden boundary stake + grass tuft
    mkMesh(gCyl(0.018, 0.022, 0.24, 5), 0x5c391e, -0.22, 0.12, -0.02, g, 0, { tex: 'wood' }, mf).rotation.z = 0.14;
    mkMesh(gIco(0.065, 0), pick(LEAF_COLS), 0.2, 0.06, 0.2, g, 0, { roughness: 0.86 }, mf).scale.set(1.1, 0.5, 1.1);
  } else if (t === 4) {
    // Carved stone spirit-water well / spring pool with glowing azure water & bamboo dipper
    g.rotation.y = rnd(0, Math.PI * 2);
    mkMesh(gCyl(0.36, 0.39, 0.05, 9), 0x9c9584, 0, 0.025, 0, g, 0, { roughness: 0.88, tex: 'stone' }, mf);
    mkMesh(gTorus(0.27, 0.068, 5, 9), 0xbab3a0, 0, 0.11, 0, g, 0, { roughness: 0.84, flatShading: true, tex: 'stone' }, mf).rotation.x = Math.PI / 2;
    mkMesh(gCyl(0.245, 0.245, 0.075, 9), 0x3ec8f8, 0, 0.085, 0, g, 0x1680b0, { roughness: 0.14, metalness: 0.16, clearcoat: 0.9 }, mf);
    const ripple = mkMesh(gTorus(0.12, 0.014, 4, 8), 0xccf4ff, 0, 0.125, 0, g, 0x50d0ff, { roughness: 0.2 }, mf);
    ripple.rotation.x = Math.PI / 2;
    // Wooden crossbeam & hanging bucket/ladle post
    for (const sx of [-0.26, 0.26]) {
      mkMesh(gCyl(0.022, 0.026, 0.42, 5), 0x6b4426, sx, 0.24, 0, g, 0, { tex: 'wood' }, mf);
    }
    mkMesh(gCyl(0.02, 0.02, 0.6, 5), 0x784e2d, 0, 0.43, 0, g, 0, { tex: 'wood' }, mf).rotation.z = Math.PI / 2;
    mkMesh(gBox(0.36, 0.03, 0.16), 0x3b5978, 0, 0.47, 0, g, 0, { tex: 'roof' }, mf);
    // Small glowing crystal by spring rim
    mkMesh(gOcta(0.04, 0), 0x7aeaff, 0.28, 0.12, 0.18, g, 0x1a82a6, { roughness: 0.14 }, mf);
  } else {
    g.rotation.y = rnd(0, Math.PI * 2);
    const lean = rnd(-0.06, 0.06);
    const sScale = rnd(0.88, 1.14);
    const yScale = rnd(0.86, 1.16);
    g.scale.set(sScale, yScale, sScale);

    // Grounded pentagonal stump (stays visible after chopping)
    const stump = grp(g, 0, 0, 0);
    mkMesh(gCyl(0.072, 0.142, 0.155, 5), 0x5c3c22, 0, 0.076, 0, stump, 0, { roughness: 0.86, tex: 'wood' }, mf);
    for (let r = 0; r < 4; r++) {
      const ra = (r / 4) * Math.PI * 2 + rnd(-0.22, 0.22);
      const root = mkMesh(
        gBox(0.052, 0.044, 0.115),
        0x4f321b,
        Math.sin(ra) * 0.102,
        0.02,
        Math.cos(ra) * 0.102,
        stump,
        0,
        { roughness: 0.88, tex: 'wood' },
        mf
      );
      root.rotation.y = ra;
      root.rotation.x = 0.28;
    }
    mkMesh(gIco(0.048, 0), pick(LEAF_COLS), 0.11, 0.03, -0.07, stump, 0, { roughness: 0.86 }, mf).scale.set(1.2, 0.5, 1.1);
    const cutCap = grp(stump, 0, 0.154, 0);
    mkMesh(gCyl(0.066, 0.066, 0.01, 5), 0xdcb87e, 0, 0, 0, cutCap, 0, { roughness: 0.82, tex: 'wood' }, mf);
    mkMesh(gCyl(0.042, 0.042, 0.012, 5), 0xedd29e, 0, 0.001, 0, cutCap, 0, { roughness: 0.78, tex: 'none' }, mf);
    cutCap.visible = false;

    // Upper trunk & forked limbs + multi-cluster faceted foliage pivoted at stump cut line
    const upper = grp(g, 0, 0.145, 0);
    const barkCol = pick(WOOD_COLS);
    const tr1 = mkMesh(gCyl(0.054, 0.07, 0.42, 5), barkCol, 0, 0.175, 0, upper, 0, { roughness: 0.86, tex: 'wood' }, mf);
    tr1.rotation.z = lean + 0.04;
    const tr2 = mkMesh(gCyl(0.036, 0.054, 0.38, 5), barkCol, -0.015, 0.515, 0.01, upper, 0, { roughness: 0.86, tex: 'wood' }, mf);
    tr2.rotation.z = -lean - 0.05;
    const brR = mkMesh(gCyl(0.02, 0.032, 0.25, 5), barkCol, 0.09, 0.41, 0.03, upper, 0, { roughness: 0.86, tex: 'wood' }, mf);
    brR.rotation.z = -0.68;
    const brL = mkMesh(gCyl(0.018, 0.028, 0.22, 5), barkCol, -0.085, 0.54, -0.03, upper, 0, { roughness: 0.86, tex: 'wood' }, mf);
    brL.rotation.z = 0.64;

    const pad = (x: number, y: number, z: number, r: number, col: number) => {
      const m = mkMesh(gIco(r, 0), col, x + rnd(-0.025, 0.025), y + rnd(-0.015, 0.015), z + rnd(-0.025, 0.025), upper, 0, { roughness: 0.8 }, mf);
      m.scale.set(rnd(1.08, 1.3), rnd(0.58, 0.74), rnd(1.06, 1.26));
      m.rotation.set(rnd(-0.2, 0.2), rnd(0, Math.PI), rnd(-0.2, 0.2));
      return m;
    };
    pad(0.19, 0.505, 0.05, rnd(0.18, 0.22), pick([0x338b40, 0x3b9647]));
    pad(-0.17, 0.635, -0.05, rnd(0.2, 0.24), pick([0x2e803a, 0x388f44]));
    pad(0.01, 0.805, 0.01, rnd(0.25, 0.3), pick([0x3ea04d, 0x46ac54]));
    pad(-0.01, 0.995, -0.01, rnd(0.18, 0.21), pick([0x4db85c, 0x58c466]));
    pad(0.08, 0.72, -0.15, rnd(0.15, 0.18), pick([0x379042, 0x43a24c]));
    for (let k = 0; k < 2; k++) {
      const dew = mkMesh(
        gOcta(0.036, 0),
        k === 0 ? 0xffe68a : 0xffb8d0,
        k === 0 ? rnd(0.14, 0.2) : rnd(-0.18, -0.12),
        rnd(0.52, 0.66),
        k === 0 ? rnd(0.08, 0.14) : rnd(-0.12, -0.06),
        upper,
        k === 0 ? 0xd4961a : 0x993055,
        {},
        mf
      );
      dew.castShadow = false;
    }

    g.userData.tree = { stump, upper, cutCap, baseScale: [sScale, yScale, sScale] };
  }
  return g;
}

/**
 * Stylized low-poly Xianxia ground stockpile for wood (0), stone (1), and herbs/grain (2).
 */
export function buildResourcePileMesh(t: number): THREE.Group {
  const g = new THREE.Group();
  const mf = createLocalMatFactory();
  const layers: THREE.Object3D[] = [];

  if (t === 0) {
    // Stacked timber logs on twin dark-wood sleeper beams with cream cut-wood end faces
    for (const sz of [-0.11, 0.11]) {
      mkMesh(gBox(0.28, 0.022, 0.036), 0x4f321b, 0, 0.011, sz, g, 0, { roughness: 0.88, tex: 'wood' }, mf);
    }
    const logSlots: [number, number, number, number][] = [
      [-0.088, 0.06, 0, 0x7a4c28],
      [0, 0.06, 0.01, 0x8c5930],
      [0.088, 0.06, -0.01, 0x6b4122],
      [-0.044, 0.132, 0.008, 0x82512a],
      [0.044, 0.132, -0.006, 0x734624],
      [0, 0.204, 0, 0x8f5d32],
    ];
    for (const [lx, ly, lz, bark] of logSlots) {
      const logGrp = grp(g, lx, ly, lz);
      const cyl = mkMesh(gCyl(0.042, 0.044, 0.34, 6), bark, 0, 0, 0, logGrp, 0, { roughness: 0.84, tex: 'wood' }, mf);
      cyl.rotation.x = Math.PI / 2;
      const cap = mkMesh(gCyl(0.031, 0.031, 0.348, 6), 0xe6c38c, 0, 0, 0, logGrp, 0, { roughness: 0.78, tex: 'none' }, mf);
      cap.rotation.x = Math.PI / 2;
      layers.push(logGrp);
    }
    // Hemp binding strap & extra angled log on top
    const strap = mkMesh(gBox(0.24, 0.016, 0.026), 0xc8a055, 0, 0.105, 0, g, 0, { roughness: 0.8 }, mf);
    layers.push(strap);
  } else if (t === 1) {
    // Low-poly spirit-stone boulder heap with glowing crystal shards
    mkMesh(gCyl(0.24, 0.27, 0.02, 7), 0x6c665a, 0, 0.01, 0, g, 0, { roughness: 0.9, tex: 'stone' }, mf);
    const rockSpecs: [number, number, number, number, number, [number, number, number]][] = [
      [-0.08, 0.09, 0.05, 0.13, 0x848b92, [1.15, 0.78, 1.0]],
      [0.1, 0.085, 0.04, 0.115, 0x727980, [1.05, 0.82, 0.95]],
      [0.0, 0.09, -0.09, 0.12, 0x939aa1, [1.1, 0.8, 1.05]],
      [-0.02, 0.17, 0.0, 0.115, 0x7c838a, [1.05, 0.85, 0.95]],
      [0.05, 0.22, -0.02, 0.082, 0x9aa2a9, [1.0, 0.85, 1.0]],
    ];
    for (const [rx, ry, rz, rad, col, sc] of rockSpecs) {
      const r = mkMesh(gDodeca(rad, 0), col, rx, ry, rz, g, 0, { roughness: 0.86, metalness: 0.05, flatShading: true, tex: 'stone' }, mf);
      r.scale.set(sc[0], sc[1], sc[2]);
      r.rotation.set(rx * 2.1, rz * 3.1, ry * 1.4);
      layers.push(r);
    }
    const c1 = mkMesh(
      gCone(0.038, 0.14, 5),
      0x7aeaff,
      -0.06,
      0.22,
      0.03,
      g,
      0x1a82a6,
      { roughness: 0.14, metalness: 0.22, clearcoat: 0.8 },
      mf
    );
    c1.rotation.z = 0.28;
    const c2 = mkMesh(
      gCone(0.028, 0.105, 5),
      0xb8f6ff,
      0.06,
      0.21,
      0.02,
      g,
      0x2492b5,
      { roughness: 0.14, metalness: 0.22, clearcoat: 0.8 },
      mf
    );
    c2.rotation.z = -0.24;
    layers.push(c1, c2);
  } else if (t === 3) {
    // Timber earth bin & tied burlap soil sacks
    mkMesh(gBox(0.38, 0.04, 0.36), 0x5c391e, 0, 0.02, 0, g, 0, { roughness: 0.88, tex: 'wood' }, mf);
    for (const sx of [-0.18, 0.18]) {
      mkMesh(gBox(0.026, 0.11, 0.34), 0x6b4426, sx, 0.065, 0, g, 0, { roughness: 0.86, tex: 'wood' }, mf);
    }
    const dirtCore = mkMesh(gDodeca(0.16, 0), 0x8a5c34, 0, 0.1, 0, g, 0, { roughness: 0.92, flatShading: true }, mf);
    dirtCore.scale.set(1.15, 0.65, 1.05);
    layers.push(dirtCore);
    const sacks: [number, number, number][] = [
      [-0.08, 0.12, 0.06],
      [0.08, 0.12, -0.05],
      [0.0, 0.21, 0.0],
    ];
    for (const [sx, sy, sz] of sacks) {
      const sack = grp(g, sx, sy, sz);
      mkMesh(gCyl(0.055, 0.075, 0.12, 6), 0xb89660, 0, 0, 0, sack, 0, { roughness: 0.9 }, mf);
      mkMesh(gCone(0.042, 0.045, 6), 0xc8a46e, 0, 0.072, 0, sack, 0, { roughness: 0.9 }, mf);
      layers.push(sack);
    }
  } else if (t === 4) {
    // Wooden water stand with banded cedar buckets & glazed blue water jars
    mkMesh(gBox(0.4, 0.03, 0.34), 0x6b4426, 0, 0.015, 0, g, 0, { roughness: 0.86, tex: 'wood' }, mf);
    const specs: [number, number, number, boolean][] = [
      [-0.095, 0.03, 0.06, false],
      [0.095, 0.03, 0.06, false],
      [0.0, 0.03, -0.08, true],
      [0.0, 0.16, 0.04, false],
    ];
    for (const [bx, by, bz, isJar] of specs) {
      const item = grp(g, bx, by, bz);
      if (isJar) {
        mkMesh(gCyl(0.055, 0.085, 0.16, 7), 0x3b6e9c, 0, 0.08, 0, item, 0x103050, { roughness: 0.35 }, mf);
        mkMesh(gCyl(0.062, 0.048, 0.04, 7), 0x4b82b2, 0, 0.165, 0, item, 0x144068, { roughness: 0.3 }, mf);
        mkMesh(gCyl(0.044, 0.044, 0.012, 7), 0x4ad2ff, 0, 0.18, 0, item, 0x1a9ad0, { roughness: 0.14 }, mf);
      } else {
        mkMesh(gCyl(0.075, 0.06, 0.125, 7), 0x9c6b38, 0, 0.062, 0, item, 0, { roughness: 0.82, tex: 'wood' }, mf);
        mkMesh(gCyl(0.078, 0.078, 0.016, 7), 0x4b535c, 0, 0.085, 0, item, 0, { roughness: 0.5 }, mf);
        mkMesh(gCyl(0.064, 0.064, 0.014, 7), 0x48d2ff, 0, 0.118, 0, item, 0x1896c8, { roughness: 0.12 }, mf);
      }
      layers.push(item);
    }
  } else {
    // Woven bamboo harvest basket with golden grain / spirit herbs
    mkMesh(gCyl(0.16, 0.12, 0.15, 8), 0xb88642, 0, 0.075, 0, g, 0, { roughness: 0.85, tex: 'wood' }, mf);
    mkMesh(gCyl(0.168, 0.162, 0.024, 8), 0x8a5e28, 0, 0.148, 0, g, 0, { roughness: 0.85, tex: 'wood' }, mf);
    const mound = mkMesh(gIco(0.14, 0), 0xf2c94c, 0, 0.155, 0, g, 0x705210, { roughness: 0.68 }, mf);
    mound.scale.set(1.0, 0.58, 1.0);
    const leaf = mkMesh(gIco(0.075, 0), 0x74cf5e, 0.05, 0.19, 0.04, g, 0, { roughness: 0.78 }, mf);
    leaf.scale.set(1.1, 0.6, 1.1);
    layers.push(mound, leaf);
  }

  g.userData.layers = layers;
  return g;
}

/**
 * Crisp square low-poly Xianxia lantern post.
 */
function addLanternPost(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  h: number
) {
  const tg = grp(g, x, y, z);
  mkMesh(gBox(0.076, 0.044, 0.076), pick(STONE_BASE_COLS), 0, 0.02, 0, tg, 0, { tex: 'stone' }, mf);
  mkMesh(gCyl(0.016, 0.02, h, 4), 0x5c391e, 0, 0.042 + h / 2, 0, tg, 0, { tex: 'wood' }, mf).rotation.y = Math.PI / 4;
  mkMesh(gBox(0.072, 0.016, 0.072), GOLD_TRIM, 0, 0.042 + h + 0.008, 0, tg, 0x553d08, {}, mf);
  mkMesh(gBox(0.048, 0.054, 0.048), 0xffcf6e, 0, 0.042 + h + 0.042, 0, tg, 0xff9a20, { roughness: 0.25 }, mf);
  mkMesh(gCone(0.06, 0.04, 4), 0x3b5978, 0, 0.042 + h + 0.082, 0, tg, 0, { tex: 'roof' }, mf).rotation.y = Math.PI / 4;
  mkMesh(gOcta(0.014, 0), GOLD_TRIM, 0, 0.042 + h + 0.106, 0, tg, 0x553d08, {}, mf);
}

/**
 * Neat, symmetrical carved stone terrace balustrade with lotus finial caps.
 */
function addStoneBalustrade(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  halfW: number,
  halfD: number,
  y: number,
  frontGap = 0.28
) {
  const postCol = 0xf0e6d2;
  const railCol = 0xcbc2ae;
  const capCol = 0xeae0ca;
  const postW = 0.048;
  const spanD = Math.max(0.05, halfD * 2 - postW - 0.004);
  const backW = Math.max(0.05, halfW * 2 - postW - 0.004);
  const ph = 0.125;

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      mkMesh(gBox(postW, ph, postW), postCol, sx * halfW, y + ph / 2 - 0.002, sz * halfD, g, 0, { tex: 'stone' }, mf);
      mkMesh(gBox(postW + 0.014, 0.018, postW + 0.014), capCol, sx * halfW, y + ph + 0.007, sz * halfD, g, 0, { tex: 'stone' }, mf);
      mkMesh(gOcta(0.016, 0), GOLD_TRIM, sx * halfW, y + ph + 0.025, sz * halfD, g, 0x443008, {}, mf);
    }
    mkMesh(gBox(0.022, 0.022, spanD), railCol, sx * halfW, y + 0.088, 0, g, 0, { tex: 'stone' }, mf);
    mkMesh(gBox(0.018, 0.032, spanD), railCol, sx * halfW, y + 0.032, 0, g, 0, { tex: 'stone' }, mf);

    const segLen = halfW - frontGap / 2 - postW - 0.004;
    if (segLen > 0.04) {
      mkMesh(
        gBox(segLen, 0.022, 0.022),
        railCol,
        sx * (frontGap / 2 + postW / 2 + segLen / 2),
        y + 0.088,
        halfD,
        g,
        0,
        { tex: 'stone' },
        mf
      );
      mkMesh(gBox(0.044, ph, 0.044), postCol, sx * (frontGap / 2), y + ph / 2 - 0.002, halfD, g, 0, { tex: 'stone' }, mf);
      mkMesh(gBox(0.054, 0.018, 0.054), capCol, sx * (frontGap / 2), y + ph + 0.007, halfD, g, 0, { tex: 'stone' }, mf);
      mkMesh(gOcta(0.016, 0), GOLD_TRIM, sx * (frontGap / 2), y + ph + 0.025, halfD, g, 0x443008, {}, mf);
    }
  }
  mkMesh(gBox(backW, 0.022, 0.022), railCol, 0, y + 0.088, -halfD, g, 0, { tex: 'stone' }, mf);
  mkMesh(gBox(backW, 0.032, 0.018), railCol, 0, y + 0.032, -halfD, g, 0, { tex: 'stone' }, mf);
}

/**
 * Ornate low-poly Xianxia roof with dougong eaves brackets, upturned flying wing tips, ridge beam & finials.
 */
function addAncientRoof(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  w: number,
  d: number,
  h: number,
  y: number,
  col: number,
  trimWood = 0x5c391e,
  goldTrim = false,
  offsetX = 0,
  offsetZ = 0
): RoofMetrics {
  const rg = grp(g, offsetX, y, offsetZ);
  const rh = h;
  const ew = w + 0.14;
  const ed = d + 0.14;

  // Fascia, bracket beam & carved dougong corbels
  mkMesh(gBox(w + 0.04, 0.03, d + 0.04), trimWood, 0, 0.012, 0, rg, 0, { roughness: 0.78, tex: 'wood' }, mf);
  mkMesh(gBox(ew * 0.88, 0.024, ed * 0.88), trimWood, 0, 0.036, 0, rg, 0, { roughness: 0.78, tex: 'wood' }, mf);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      mkMesh(gBox(0.034, 0.024, 0.034), trimWood, sx * (w * 0.44), 0.018, sz * (d * 0.44), rg, 0, { tex: 'wood' }, mf);
    }
  }

  let slopeBase = 0.056;
  if (goldTrim) {
    mkMesh(gBox(ew * 0.9, 0.015, ed * 0.9), GOLD_TRIM, 0, 0.051, 0, rg, 0x443008, {}, mf);
    slopeBase = 0.066;
  }

  mkMesh(
    gAncientRoof(ew, ed, rh),
    col,
    0,
    slopeBase,
    0,
    rg,
    0,
    { roughness: 0.58, metalness: 0.06, clearcoat: 0.24, tex: 'roof' },
    mf
  );

  // Upturned low-poly Xianxia flying corner eave tips
  const tipCol = goldTrim ? GOLD_TRIM : col;
  const tipEm = goldTrim ? 0x443008 : 0;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const tip = mkMesh(
        gCone(0.032, 0.11, 4),
        tipCol,
        sx * (ew * 0.48),
        slopeBase + 0.026,
        sz * (ed * 0.48),
        rg,
        tipEm,
        { roughness: 0.5, tex: goldTrim ? 'none' : 'roof' },
        mf
      );
      tip.rotation.z = -sx * 0.78;
      tip.rotation.x = sz * 0.78;
    }
  }

  // Faceted tile ribs down front/back slopes
  const ribN = ew > 0.68 ? 3 : 2;
  for (let k = 0; k < ribN; k++) {
    const rx = ((k / (ribN - 1)) - 0.5) * (ew * 0.62);
    for (const sz of [-1, 1]) {
      const slopeLen = Math.hypot(ed * 0.46, rh);
      const rib = mkMesh(
        gBox(0.018, 0.016, slopeLen * 0.85),
        goldTrim ? 0x5c391e : 0x2c3e52,
        rx,
        slopeBase + rh * 0.52,
        sz * (ed * 0.24),
        rg,
        0,
        { tex: 'roof' },
        mf
      );
      rib.rotation.x = sz * Math.atan2(rh, ed * 0.46);
    }
  }

  // Ridge beam with upturned dragon-horn end finials
  const ridgeLen = Math.max(0.12, (ew - ed) * 0.78 + 0.08);
  const ridgeCol = goldTrim ? GOLD_TRIM : 0xebe0ca;
  const ridgeEm = goldTrim ? 0x443008 : 0;
  mkMesh(gBox(ridgeLen, 0.034, 0.042), ridgeCol, 0, slopeBase + rh + 0.006, 0, rg, ridgeEm, {}, mf);
  if (ridgeLen > 0.16) {
    for (const s of [-1, 1]) {
      const horn = mkMesh(gCone(0.024, 0.068, 4), ridgeCol, s * (ridgeLen * 0.5), slopeBase + rh + 0.036, 0, rg, ridgeEm, {}, mf);
      horn.rotation.z = -s * 0.28;
    }
  }

  return {
    ridgeY: y + slopeBase + rh,
    topY: y + slopeBase + rh + 0.025,
    ew,
    ed,
    rh,
  };
}

/**
 * Clean straight hexagonal timber or carved limestone pillar on stone plinth.
 */
function addAncientPillar(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  h: number,
  r = 0.024,
  col = 0x6b4426
) {
  const pg = grp(g, x, y, z);
  const baseH = 0.036;
  const capH = 0.026;
  const shaftH = Math.max(0.05, h - baseH - capH);
  mkMesh(gBox(r * 2.5, baseH + 0.004, r * 2.5), 0xcbc2ae, 0, baseH / 2 - 0.002, 0, pg, 0, { tex: 'stone' }, mf);
  mkMesh(gCyl(r, r * 1.04, shaftH + 0.006, 6), col, 0, baseH + shaftH / 2, 0, pg, 0, { roughness: 0.78 }, mf);
  mkMesh(gBox(r * 2.4, capH + 0.004, r * 2.4), 0xcbc2ae, 0, h - capH / 2 + 0.002, 0, pg, 0, { tex: 'stone' }, mf);
}

/**
 * Warm glowing paper-lattice timber window with sill & header bar.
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
  mkMesh(gBox(w + 0.026, h + 0.026, 0.015), 0x5c391e, 0, 0, 0.004, wg, 0, { tex: 'wood' }, mf);
  mkMesh(gBox(w + 0.034, 0.016, 0.024), 0x4f3018, 0, -h / 2 - 0.012, 0.008, wg, 0, { tex: 'wood' }, mf);
  mkMesh(gBox(w, h, 0.012), 0xffe4a0, 0, 0, 0.011, wg, 0x9a6418, { roughness: 0.35 }, mf);
  mkMesh(gBox(0.011, h, 0.01), 0x5c391e, 0, 0, 0.017, wg, 0, { tex: 'wood' }, mf);
  mkMesh(gBox(w, 0.011, 0.01), 0x5c391e, 0, 0, 0.019, wg, 0, { tex: 'wood' }, mf);
}

/**
 * Neat level porch awning with hanging lantern.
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
  const pz1 = wallZ - awningD * 0.4;
  const pz2 = wallZ + awningD * 0.4;
  mkMesh(gCyl(0.013, 0.014, awningH + 0.006, 6), woodCol, postX, baseY + awningH / 2 - 0.002, pz1, g, 0, { tex: 'wood' }, mf);
  mkMesh(gCyl(0.013, 0.014, awningH + 0.006, 6), woodCol, postX, baseY + awningH / 2 - 0.002, pz2, g, 0, { tex: 'wood' }, mf);
  const lean = mkMesh(
    gBox(reach + 0.044, 0.02, awningD * 0.96),
    roofCol,
    wallX + side * (reach * 0.52),
    baseY + awningH + 0.01,
    wallZ,
    g,
    0,
    { roughness: 0.62, tex: 'roof' },
    mf
  );
  lean.rotation.z = -side * 0.28;
  addHangingLantern(mf, g, postX, baseY + awningH - 0.005, wallZ, 0.72);
}

/**
 * Neat stacked firewood or cheerful flower planter box.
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
    mkMesh(gBox(0.13, 0.012, 0.13), woodCol, x, baseY + 0.006, z, g, 0, { tex: 'wood' }, mf);
    for (let row = 0; row < 2; row++) {
      const n = row === 0 ? 3 : 2;
      for (let k = 0; k < n; k++) {
        const lx = x + (k - (n - 1) / 2) * 0.036;
        const ly = baseY + 0.024 + row * 0.03;
        const log = mkMesh(gCyl(0.017, 0.018, 0.11, 6), pick(WOOD_COLS), lx, ly, z, g, 0, { roughness: 0.84, tex: 'wood' }, mf);
        log.rotation.x = Math.PI / 2;
      }
    }
  } else {
    mkMesh(gBox(0.16, 0.044, 0.08), woodCol, x, baseY + 0.02, z, g, 0, { tex: 'wood' }, mf);
    mkMesh(gBox(0.145, 0.01, 0.065), 0x4d3422, x, baseY + 0.04, z, g, 0, {}, mf);
    for (const s of [-0.042, 0, 0.042]) {
      mkMesh(gIco(0.026, 0), pick(LEAF_COLS), x + s, baseY + 0.052, z, g, 0, {}, mf);
      if (s !== 0) {
        mkMesh(gOcta(0.016, 0), pick(FLOWER_COLS), x + s, baseY + 0.072, z, g, 0x332210, {}, mf);
      }
    }
  }
}

/**
 * Faceted low-poly Guardian Stone Lion statue flanking grand Sect entrances.
 */
function addGuardianLion(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  sx: number
) {
  const lg = grp(g, x, y, z);
  lg.rotation.y = sx * 0.25;
  mkMesh(gBox(0.085, 0.032, 0.105), 0xd4cbb6, 0, 0.016, 0, lg, 0, { tex: 'stone' }, mf);
  mkMesh(gBox(0.06, 0.065, 0.078), 0xeae0ca, 0, 0.062, -0.005, lg, 0, { tex: 'stone' }, mf);
  mkMesh(gDodeca(0.04, 0), 0xf0e6d2, 0, 0.115, 0.018, lg, 0, { tex: 'stone' }, mf);
  mkMesh(gIco(0.028, 0), 0xcbc2ae, 0, 0.11, -0.01, lg, 0, { tex: 'stone' }, mf);
  mkMesh(gOcta(0.014, 0), GOLD_TRIM, 0, 0.056, 0.04, lg, 0x553d08, {}, mf);
}

/**
 * Majestic Clean Xianxia Sanctuary Sect Hall
 */
export function buildSectHall(): THREE.Group {
  const hall = new THREE.Group();
  const mf = createLocalMatFactory();
  const m = (geo: THREE.BufferGeometry, c: number, x: number, y: number, z: number, e = 0, opts?: MatOpts) =>
    mkMesh(geo, c, x, y, z, hall, e, opts, mf);

  // Three-step carved white limestone dais + stairs & guardian lions
  m(gBox(1.18, 0.06, 1.16), 0xbeb5a1, 0, 0.02, 0);
  m(gBox(1.04, 0.055, 1.02), 0xd4cbb6, 0, 0.077, 0);
  m(gBox(0.92, 0.05, 0.9), 0xf0e6d2, 0, 0.13, 0);
  m(gBox(0.42, 0.052, 0.22), 0xd4cbb6, 0, 0.016, 0.68);
  m(gBox(0.34, 0.052, 0.16), 0xf0e6d2, 0, 0.07, 0.57);
  addStoneBalustrade(mf, hall, 0.44, 0.43, 0.155, 0.34);
  for (const sx of [-1, 1]) {
    addGuardianLion(mf, hall, sx * 0.23, 0.048, 0.65, sx);
  }

  // Main ivory plaster & warm cedar hall body with timber framing beams
  m(gBox(0.74, 0.44, 0.6), 0xf5ecd8, 0, 0.375, -0.02);
  m(gBox(0.76, 0.075, 0.62), 0xbeb5a1, 0, 0.19, -0.02);
  m(gBox(0.755, 0.024, 0.615), 0x5c391e, 0, 0.49, -0.02, 0, { tex: 'wood' });
  addGardenBorder(mf, hall, 0.74, 0.6, 0.155, 0, -0.02, true);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addAncientPillar(mf, hall, sx * 0.415, 0.155, sz * 0.34 - 0.02, 0.44, 0.025, 0x6b4426);
    }
    addAncientPillar(mf, hall, sx * 0.19, 0.155, 0.33, 0.44, 0.023, 0xf0e6d2);
    addTimberWindow(mf, hall, sx * 0.25, 0.38, 0.28, 0.12, 0.15);
    addTimberWindow(mf, hall, sx * 0.37, 0.38, -0.02, 0.15, 0.15, sx > 0 ? Math.PI / 2 : -Math.PI / 2);
    addHangingLantern(mf, hall, sx * 0.36, 0.58, 0.35, 0.9);
  }

  // Ornate cedar double-door + golden sect crest & hanging couplet scrolls
  addTimberDoor(mf, hall, 0, 0.155, 0.282, 0.2, 0.27, true);
  m(gCyl(0.058, 0.058, 0.022, 6), GOLD_TRIM, 0, 0.525, 0.305, 0x553d08).rotation.x = Math.PI / 2;
  m(gOcta(0.024, 0), 0x50e8ff, 0, 0.525, 0.32, 0x1090b0);

  const r1 = addAncientRoof(mf, hall, 0.88, 0.72, 0.23, 0.595, 0x3b5978, 0x5c391e, true, 0, -0.02);

  // Upper clerestory pavilion with timber balcony
  const pedY = r1.topY - 0.008;
  m(gBox(0.58, 0.04, 0.52), 0xd4cbb6, 0, pedY + 0.02, -0.02);
  addStoneBalustrade(mf, hall, 0.27, 0.24, pedY + 0.04, 0.14);
  const belY = pedY + 0.04;
  m(gBox(0.48, 0.26, 0.42), 0xf8f1e2, 0, belY + 0.13, -0.02);

  for (const sx of [-1, 1]) {
    addAncientPillar(mf, hall, sx * 0.265, belY, 0.205, 0.26, 0.02, 0x6b4426);
    addTimberWindow(mf, hall, sx * 0.12, belY + 0.13, 0.19, 0.095, 0.12);
    addHangingLantern(mf, hall, sx * 0.22, belY + 0.25, 0.23, 0.72);
  }
  const r2 = addAncientRoof(mf, hall, 0.58, 0.52, 0.26, belY + 0.26, 0x334d68, 0x5c391e, true, 0, -0.02);

  // Golden jewel spire
  m(gCyl(0.02, 0.052, 0.16, 6), GOLD_TRIM, 0, r2.ridgeY + 0.075, -0.02, 0x553d08);
  m(gOcta(0.056, 0), GOLD_TRIM, 0, r2.ridgeY + 0.18, -0.02, 0x775508);

  // Bronze incense censer with glowing ember crystal
  m(gCauldron(0.48), BRONZE_WARM, 0, 0.153, 0.4, 0, { roughness: 0.36, metalness: 0.76 });
  m(gOcta(0.036, 0), 0xffaa3a, 0, 0.255, 0.4, 0xd86600);

  // Ceremonial jade banners & lantern posts
  for (const s2 of [-1, 1]) {
    const bh = 0.74;
    m(gCyl(0.015, 0.018, bh, 5), 0x5c391e, s2 * 0.5, bh / 2 + 0.05, 0.48);
    m(gBox(0.12, 0.25, 0.014), 0x2f7d5c, s2 * 0.578, bh - 0.13, 0.48);
    m(gBox(0.05, 0.16, 0.024), GOLD_TRIM, s2 * 0.578, bh - 0.13, 0.48, 0x553d08);
    m(gBox(0.13, 0.034, 0.02), GOLD_TRIM, s2 * 0.578, bh + 0.005, 0.48, 0x443008);
    addLanternPost(mf, hall, s2 * 0.32, 0.155, 0.38, 0.28);
  }
  return hall;
}

/**
 * Graceful Low-Poly Open-Air Xianxia Tea Pavilion with hanging lanterns, stools, tea set & side tea brazier.
 */
export function buildTavern(): THREE.Group {
  const g = new THREE.Group();
  const mf = createLocalMatFactory();
  const m = (geo: THREE.BufferGeometry, c: number, x: number, y: number, z: number, e = 0, opts?: MatOpts) =>
    mkMesh(geo, c, x, y, z, g, e, opts, mf);

  m(gBox(0.96, 0.07, 0.96), 0xcbc2ae, 0, 0.025, 0);
  m(gBox(0.86, 0.05, 0.86), 0xf0e6d2, 0, 0.085, 0);
  m(gBox(0.32, 0.036, 0.14), 0xd4cbb6, 0, 0.052, 0.51);
  addStoneBalustrade(mf, g, 0.4, 0.4, 0.11, 0.28);

  for (const a of [-0.33, 0.33]) {
    for (const c of [-0.33, 0.33]) {
      addAncientPillar(mf, g, a, 0.11, c, 0.5, 0.026, 0x6b4426);
      addHangingLantern(mf, g, a * 1.08, 0.59, c * 1.08, 0.78);
    }
  }
  m(gBox(0.62, 0.04, 0.04), 0x5c391e, 0, 0.58, 0.33);
  m(gBox(0.62, 0.04, 0.04), 0x5c391e, 0, 0.58, -0.33);

  const r1 = addAncientRoof(mf, g, 0.8, 0.8, 0.2, 0.61, 0x9c4835, 0x5c391e, true, 0, 0);
  const r2 = addAncientRoof(mf, g, 0.46, 0.46, 0.18, r1.topY - 0.01, 0x8a3e2d, 0x5c391e, true, 0, 0);
  m(gCyl(0.018, 0.034, 0.08, 6), GOLD_TRIM, 0, r2.topY + 0.035, 0, 0x443008);
  m(gOcta(0.048, 0), GOLD_TRIM, 0, r2.topY + 0.095, 0, 0x553d08);
  addLanternPost(mf, g, 0.34, 0.11, 0.42, 0.27);
  addLanternPost(mf, g, -0.34, 0.11, 0.42, 0.27);

  // Hexagonal tea table, 4 wooden stools, teapot & porcelain tea cups
  m(gCyl(0.18, 0.14, 0.13, 6), 0x6b4426, 0, 0.173, 0);
  m(gCyl(0.21, 0.21, 0.024, 6), 0x784e2d, 0, 0.249, 0);
  m(gGourd(0.32), 0x8a4e32, 0, 0.26, 0, 0, { roughness: 0.42 });
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + 0.35;
    m(gCyl(0.018, 0.016, 0.026, 6), 0xf5ecd8, Math.cos(a) * 0.12, 0.274, Math.sin(a) * 0.12);
    m(gCyl(0.056, 0.046, 0.085, 6), 0x5c391e, Math.cos(a) * 0.26, 0.152, Math.sin(a) * 0.26);
  }
  // Small glowing charcoal tea stove in corner
  m(gCyl(0.068, 0.074, 0.1, 6), 0x555560, -0.24, 0.16, -0.22, 0, { tex: 'stone' });
  m(gOcta(0.028, 0), 0xff8a2a, -0.24, 0.215, -0.22, 0xcc4a10);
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
  const cy = (r: number, h: number, c: number, x: number, y: number, z: number, e = 0, n = 6, opts?: MatOpts) =>
    m(gCyl(r, r, h, n), c, x, y + h / 2, z, e, opts);
  const sp = (r: number, c: number, x: number, y: number, z: number, e = 0) =>
    m(gIco(r, 0), c, x, y, z, e);

  const plinthCol = pick(STONE_BASE_COLS);
  const wallCol = pick(STONE_WALL_COLS);
  const woodCol = pick(WOOD_COLS);
  const baseW = 0.88;
  const baseD = 0.88;
  const baseY = 0.06;
  bx(baseW, baseY + 0.01, baseD, plinthCol, 0, -0.01, 0);

  if (t === 35) {
    // 🌿 Luminous Spirit Herb Garden with terraced stone planter, trellised arch & spirit lotuses
    const bedW = 0.68;
    const bedD = 0.68;
    const soilH = 0.055;
    bx(bedW, soilH + 0.004, bedD, 0x4d3422, 0, baseY - 0.004, 0);
    for (let f = -1; f <= 1; f++) {
      bx(bedW * 0.84, 0.016, 0.08, 0x5c3e28, 0, baseY + soilH - 0.004, f * 0.18);
    }

    const curbThick = 0.044;
    const curbH = 0.092;
    const sideCurbD = bedD - curbThick - 0.002;
    for (const s of [-1, 1]) {
      bx(bedW + curbThick, curbH + 0.004, curbThick, 0xd4cbb6, 0, baseY - 0.004, s * (bedD / 2));
      bx(curbThick, curbH + 0.004, sideCurbD, 0xd4cbb6, s * (bedW / 2), baseY - 0.004, 0);
    }

    // Timber trellis fence posts + connecting rails
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        bx(0.038, 0.18 + tr * 0.015, 0.038, woodCol, sx * (bedW / 2 + 0.045), baseY - 0.004, sz * (bedD / 2 + 0.045));
        m(gOcta(0.018, 0), GOLD_TRIM, sx * (bedW / 2 + 0.045), baseY + 0.195 + tr * 0.015, sz * (bedD / 2 + 0.045), 0x443008);
      }
      bx(0.016, 0.016, bedD + 0.09, woodCol, sx * (bedW / 2 + 0.045), baseY + 0.12, 0);
    }
    // Watering bucket prop at front corner
    cy(0.045, 0.08, woodCol, -0.34, baseY, 0.35, 0, 6);
    cy(0.036, 0.012, 0x48c8ff, -0.34, baseY + 0.072, 0.35, 0x106088, 6);

    const herbs: [THREE.Object3D, THREE.Mesh, number, number][] = [];
    const placedHerbs: FootprintCircle[] = [];
    const targetCount = 8;
    let tries = 80;
    while (herbs.length < targetCount && tries-- > 0) {
      const r = rnd(0.052, 0.072);
      const hx = rnd(-bedW * 0.34, bedW * 0.34);
      const hz = rnd(-bedD * 0.34, bedD * 0.34);
      if (placedHerbs.some((p) => Math.hypot(hx - p.x, hz - p.z) < r + p.r + 0.028)) continue;
      placedHerbs.push({ x: hx, z: hz, r });

      const h = rnd(0.11, 0.16) + 0.036 * tr;
      const leafCol = tr >= 4 ? 0x54f0b8 : pick([0x32cf92, 0x44bc6e, 0x2fb37c]);
      const hg = grp(body, hx, baseY + soilH - 0.004, hz);
      mkMesh(gCone(r, h, 5), leafCol, 0, h / 2, 0, hg, 0x0a5a40, {}, mf);
      for (const ang of [0, 2.1, 4.2]) {
        const lf = mkMesh(gBox(0.024, 0.012, 0.07), leafCol, Math.cos(ang) * 0.035, 0.028, Math.sin(ang) * 0.035, hg, 0x0a5a40, {}, mf);
        lf.rotation.y = -ang;
        lf.rotation.x = -0.35;
      }
      const orbCol = tr >= 4 ? 0xffe884 : 0xc0f8ff;
      const orbEm = tr >= 4 ? 0xd09a20 : 0x4fc8e0;
      const q = m(gOcta(0.032 + 0.004 * tr, 0), orbCol, hx, baseY + soilH + h + 0.03, hz, orbEm);
      herbs.push([hg, q, herbs.length * 1.4, h]);
    }

    if (tr >= 2) {
      const postZ = -bedD / 2 - 0.055;
      for (const s of [-1, 1]) addAncientPillar(mf, body, s * 0.2, baseY, postZ, 0.36, 0.022, woodCol);
      addAncientRoof(mf, body, 0.52, 0.2, 0.13, baseY + 0.36, pick(JADE_ROOF_COLS), 0x5c391e, tr >= 3, 0, postZ);
      addHangingLantern(mf, body, 0, baseY + 0.36, postZ + 0.06, 0.72);
    }
    if (tr >= 3) {
      addLanternPost(mf, body, 0.36, baseY, 0.36, 0.22);
    }

    let halo: THREE.Mesh | null = null;
    if (tr >= 4) {
      halo = m(gTorus(0.36, 0.018, 4, 10), GOLD_TRIM, 0, baseY + 0.58, 0, 0x664400);
      halo.rotation.x = Math.PI / 2;
      halo.castShadow = false;
    }
    root.userData.an = (_dt: number, tm: number) => {
      herbs.forEach(([p, q, i, h]) => {
        p.rotation.z = Math.sin(tm * 1.8 + i) * 0.08;
        q.position.y = baseY + soilH + h + 0.03 + Math.sin(tm * 2.2 + i) * 0.022;
        q.rotation.y = tm * 1.2 + i;
      });
      if (halo) halo.rotation.z = tm * 0.9;
    };
  } else if (t === 36) {
    // 🦴 Beast Market & Guild Pavilion with goods crates, signboard, scales & horn display
    const stallW = 0.72;
    const stallH = 0.2;
    const stallZ = 0.22;
    bx(stallW, stallH + 0.004, 0.2, woodCol, 0, baseY - 0.004, stallZ);
    bx(stallW + 0.04, 0.022, 0.24, 0x8a5e34, 0, baseY + stallH, stallZ);
    // Goods displayed on counter: spirit pelts, monster horn & coin pouch
    bx(0.12, 0.055, 0.1, 0xa84030, -0.2, baseY + stallH + 0.022, stallZ);
    m(gCone(0.036, 0.11, 5), 0xf4e6c0, 0.2, baseY + stallH + 0.07, stallZ).rotation.z = -0.35;
    bx(0.11, 0.06, 0.09, 0xd8b46e, 0.02, baseY + stallH + 0.022, stallZ);

    if (tr === 1) {
      for (let k = 0; k < 5; k++) {
        const px = -0.28 + k * 0.14;
        const r = bx(0.124, 0.026, 0.52, k & 1 ? 0xf5ecd8 : pick(WARM_ROOF_COLS), px, baseY + 0.45, 0.04);
        r.rotation.x = 0.28;
      }
      for (const s of [-1, 1]) addAncientPillar(mf, body, s * 0.33, baseY, 0.33, 0.46, 0.022, woodCol);
      addCozyWallProps(mf, body, -0.22, baseY, -0.2, 'planter', woodCol);
      // Side supply crate
      bx(0.16, 0.12, 0.16, 0x784e2d, 0.22, baseY - 0.004, -0.18);
    } else {
      const wallW = 0.66;
      const wallH = 0.36 + tr * 0.05;
      const wallD = 0.44;
      const oz = -0.13;
      const rCol = tr >= 4 ? pick(SLATE_ROOF_COLS) : pick(WARM_ROOF_COLS);
      bx(wallW, wallH + 0.004, wallD, wallCol, 0, baseY - 0.004, oz);
      addGardenBorder(mf, body, wallW, wallD, baseY, 0, oz, true);
      for (const sx of [-1, 1]) {
        addAncientPillar(mf, body, sx * (wallW / 2 + 0.032), baseY, oz + wallD / 2 + 0.028, wallH, 0.022, woodCol);
        addTimberWindow(mf, body, sx * 0.17, baseY + wallH * 0.58, oz + wallD / 2, 0.1, 0.12);
        addHangingLantern(mf, body, sx * 0.27, baseY + wallH - 0.01, oz + wallD / 2 + 0.06, 0.72);
      }
      addAncientRoof(mf, body, wallW + 0.05, wallD + 0.06, 0.25, baseY + wallH, rCol, 0x5c391e, tr >= 3, 0, oz);
      // Hanging Guild Signboard on corner post
      cy(0.012, 0.44, woodCol, -0.37, baseY, 0.36, 0, 4);
      bx(0.09, 0.15, 0.016, 0x9c3224, -0.31, baseY + 0.32, 0.36, 0x330804);
      bx(0.05, 0.09, 0.02, GOLD_TRIM, -0.31, baseY + 0.32, 0.36, 0x553d08);
      addLanternPost(mf, body, 0.36, baseY, 0.36, 0.24);
    }
    if (tr >= 3) {
      bx(0.18, 0.1, 0.12, GOLD_TRIM, 0, baseY + stallH + 0.018, stallZ, 0x443008);
    }
    if (tr >= 4) {
      const ingot = m(gOcta(0.13, 0), 0xffd23a, 0, baseY + 1.12, 0, 0x775500);
      root.userData.an = (_dt: number, tm: number) => {
        ingot.rotation.y = tm * 1.4;
        ingot.position.y = baseY + 1.12 + Math.sin(tm * 2) * 0.05;
      };
    }
  } else if (t === 37) {
    // ⚗️ Symmetrical Jade Alchemy Pavilion with ember brazier, scroll stand & floating pills
    const baseR = 0.42;
    const stepH = 0.068;
    const platY = baseY + stepH;
    cy(baseR, stepH + 0.004, plinthCol, 0, baseY - 0.004, 0, 0, 8);
    cy(baseR * 0.88, 0.018, 0xf0e6d2, 0, platY - 0.01, 0, 0, 8);

    const colN = tr >= 3 ? 6 : 4;
    const h = 0.48 + 0.08 * tr;
    for (let k = 0; k < colN; k++) {
      const a = (k / colN) * Math.PI * 2 + Math.PI / colN;
      const pr = baseR * 0.78;
      addAncientPillar(mf, body, Math.cos(a) * pr, platY, Math.sin(a) * pr, h, 0.023, tr >= 3 ? 0xf0e6d2 : woodCol);
    }
    const roofCol = pick(JADE_ROOF_COLS);
    const r1 = addAncientRoof(mf, body, baseR * 1.84, baseR * 1.84, 0.24, platY + h, roofCol, 0x5c391e, tr >= 3, 0, 0);
    for (const sx of [-1, 1]) {
      addHangingLantern(mf, body, sx * 0.28, platY + h - 0.01, 0.28, 0.72, 0x56d892);
    }
    if (tr >= 3) {
      const pedY = r1.topY - 0.006;
      cy(0.26, 0.032, 0xd4cbb6, 0, pedY, 0, 0, 8);
      const drumY = pedY + 0.032;
      const drumH = 0.14;
      cy(0.22, drumH + 0.004, wallCol, 0, drumY - 0.002, 0, 0, 8);
      const r2 = addAncientRoof(mf, body, 0.44, 0.44, 0.17, drumY + drumH, pick(JADE_ROOF_COLS), 0x5c391e, true, 0, 0);
      m(gOcta(0.048, 0), GOLD_TRIM, 0, r2.topY + 0.038, 0, 0x443008);
    }
    // Glowing charcoal rune ring beneath cauldron + mortar table prop
    cy(0.16, 0.025, 0x3b2a22, 0, platY, 0, 0, 6);
    m(gOcta(0.045, 0), 0xff7020, 0, platY + 0.02, 0, 0xe04800);
    m(gCauldron(0.84), BRONZE_WARM, 0, platY + 0.04, 0, 0, { roughness: 0.36, metalness: 0.76 });
    cy(0.125, 0.024, 0x54e89a, 0, platY + 0.233, 0, 0x1a7848, 8);
    // Side alchemy scroll & bottle rack
    bx(0.14, 0.11, 0.08, woodCol, -0.32, baseY - 0.002, 0.3);
    m(gGourd(0.18), 0x56a88a, -0.32, baseY + 0.108, 0.3);
    const bs = [0, 1, 2, 3].map(() => m(gOcta(0.036, 0), 0x98f4be, 0, platY + 0.28, 0, 0x1e6e44));
    let daoRing: THREE.Mesh | null = null;
    if (tr >= 4) {
      daoRing = m(gTorus(0.43, 0.02, 4, 10), 0x6ce8ac, 0, platY + 0.26, 0, 0x1e8a52);
      daoRing.rotation.x = Math.PI / 2;
      daoRing.castShadow = false;
    }
    root.userData.an = (_dt: number, tm: number) => {
      bs.forEach((b, i) => {
        const q = (tm * 0.55 + i / bs.length) % 1;
        b.position.set(Math.sin(i * 2 + tm * 1.5) * 0.075, platY + 0.26 + q * 0.44, Math.cos(i * 2 + tm) * 0.075);
        b.scale.setScalar(1 - q * 0.55);
        b.rotation.y = tm * 2 + i;
      });
      if (daoRing) daoRing.rotation.z = tm * 1.25;
    };
  } else if (t === 38) {
    // 🔨 Stone & Timber Smithy Forge with glowing furnace, anvil + red-hot sword, quench tub & weapon rack
    const bw = 0.54;
    const bh = 0.36 + 0.05 * tr;
    const bd = 0.44;
    const ox = -0.06;
    const oz = -0.11;
    const rCol = tr >= 4 ? pick(WARM_ROOF_COLS) : pick(SLATE_ROOF_COLS);
    bx(bw, bh + 0.004, bd, 0xd4cbb6, ox, baseY - 0.004, oz);
    for (const sx of [-1, 1]) {
      bx(0.04, bh, 0.04, woodCol, ox + sx * (bw / 2 - 0.01), baseY - 0.002, oz + bd / 2 - 0.01);
    }
    const rf = addAncientRoof(mf, body, bw + 0.05, bd + 0.05, 0.22, baseY + bh, rCol, 0x5c391e, tr >= 4, ox, oz);
    addCozyWallProps(mf, body, ox + bw / 2 + 0.07, baseY, oz + 0.04, 'logs', woodCol);

    // Stepped stone forge chimney
    const chW = 0.13;
    const cx = ox + bw * 0.24;
    const cz = oz - bd / 2 - chW * 0.48;
    const totalChH = (rf.topY - baseY) + 0.18;
    bx(chW + 0.03, 0.16, chW + 0.03, 0x62626d, cx, baseY - 0.004, cz);
    bx(chW, totalChH + 0.004, chW, 0x555560, cx, baseY - 0.004, cz);
    bx(chW + 0.026, 0.024, chW + 0.026, 0x8f8878, cx, baseY + totalChH, cz);

    // Arch-framed glowing furnace mouth
    bx(0.24, 0.18, 0.024, 0x3b3b44, ox, baseY + 0.035, oz + bd / 2 + 0.002);
    const gl = bx(0.18, 0.13, 0.022, 0xff8a2a, ox, baseY + 0.045, oz + bd / 2 + 0.008, 0xcc4a10);

    // Heavy horned anvil + glowing red-hot blade + smith hammer
    const anvilX = -0.25;
    bx(0.15, 0.095, 0.1, 0x3a3a42, anvilX, baseY - 0.004, 0.28);
    bx(0.22, 0.046, 0.105, 0x45454e, anvilX, baseY + 0.091, 0.28);
    m(gCone(0.034, 0.09, 4), 0x45454e, anvilX - 0.14, baseY + 0.114, 0.28).rotation.z = Math.PI / 2;
    bx(0.16, 0.012, 0.03, 0xff9a38, anvilX, baseY + 0.14, 0.28, 0xe05010);
    bx(0.04, 0.025, 0.12, woodCol, anvilX + 0.09, baseY + 0.145, 0.3, 0, { tex: 'wood' });

    // Water quench tub
    const tubH = 0.15;
    cy(0.082, tubH + 0.004, woodCol, 0.29, baseY - 0.004, 0.27);
    cy(0.086, 0.016, 0x555e68, 0.29, baseY + 0.08, 0.27, 0, 6);
    cy(0.068, 0.014, 0x3ac0ff, 0.29, baseY + tubH - 0.002, 0.27, 0x0a5a80, 6);

    // Stocked weapon rack with distinct blades & crossguards
    for (const sx of [-0.07, 0.17]) bx(0.024, 0.22, 0.024, woodCol, sx, baseY, 0.3);
    bx(0.26, 0.026, 0.026, woodCol, 0.05, baseY + 0.19, 0.3);
    const bCount = Math.min(4, tr + 1);
    for (let k = 0; k < bCount; k++) {
      const bxPos = -0.03 + k * 0.055;
      bx(0.024, 0.19, 0.014, 0xcfd8dc, bxPos, baseY + 0.01, 0.324);
      bx(0.048, 0.014, 0.02, GOLD_TRIM, bxPos, baseY + 0.16, 0.324, 0x443008);
    }
    const sm = [0, 1, 2].map(() => sp(0.05, 0xe8eef4, cx, baseY + totalChH + 0.12, cz));
    let swordHalo: THREE.Group | null = null;
    if (tr >= 4) {
      swordHalo = grp(body, 0, rf.topY + 0.35, 0);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2;
        mkMesh(gBox(0.034, 0.3, 0.016), GOLD_TRIM, Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36, swordHalo, 0x664400, {}, mf);
      }
    }
    root.userData.an = (_dt: number, tm: number) => {
      const mGl = gl.material as THREE.MeshStandardMaterial;
      mGl.emissive.setHex(0xe8621a);
      mGl.emissiveIntensity = 0.75 + 0.35 * Math.sin(tm * 5);
      sm.forEach((s, i) => {
        const q = (tm * 0.4 + i / 3) % 1;
        s.position.set(cx + q * 0.1, baseY + totalChH + 0.08 + q * 0.42, cz);
        s.scale.setScalar(0.55 + q * 1.1);
      });
      if (swordHalo) swordHalo.rotation.y = tm * 1.35;
    };
  } else if (t === 39) {
    // 🏥 Serene White & Jade Healer Sanctuary with medicine cabinet porch, herb racks & jade gourds
    const w = 0.62;
    const h = 0.39 + 0.055 * tr;
    const d = 0.46;
    const oz = -0.05;
    const rCol = pick(JADE_ROOF_COLS);
    bx(w, h + 0.004, d, 0xf8f1e2, 0, baseY - 0.004, oz);
    addGardenBorder(mf, body, w, d, baseY, 0, oz, true);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addAncientPillar(mf, body, sx * (w / 2 + 0.032), baseY, oz + sz * (d / 2 + 0.032), h, 0.022, woodCol);
      }
      addTimberWindow(mf, body, sx * 0.18, baseY + h * 0.52, oz + d / 2, 0.095, 0.12);
      addHangingLantern(mf, body, sx * 0.24, baseY + h - 0.01, oz + d / 2 + 0.05, 0.72, 0x56e088);
    }
    const r1 = addAncientRoof(mf, body, w + 0.06, d + 0.06, 0.22, baseY + h, rCol, 0x5c391e, tr >= 4, 0, oz);

    if (tr >= 3) {
      const upperPedY = r1.topY - 0.006;
      bx(0.46, 0.032, 0.4, 0xd4cbb6, 0, upperPedY, oz);
      const upperY = upperPedY + 0.032;
      const upperH = 0.21;
      bx(0.4, upperH + 0.004, 0.34, 0xf8f1e2, 0, upperY - 0.002, oz);
      addAncientRoof(mf, body, 0.46, 0.4, 0.18, upperY + upperH, pick(JADE_ROOF_COLS), 0x5c391e, tr >= 4, 0, oz);
    }

    addTimberDoor(mf, body, 0, baseY, oz + d / 2, 0.14, 0.21, false);
    bx(0.15, 0.042, 0.018, 0x38c978, 0, baseY + h * 0.76, oz + d / 2 + 0.008, 0x166e3a);
    bx(0.042, 0.15, 0.022, 0x38c978, 0, baseY + h * 0.76, oz + d / 2 + 0.012, 0x166e3a);

    // Side apothecary herb drying rack & giant carved jade gourd
    addCozyWallProps(mf, body, 0.23, baseY, 0.3, 'planter', woodCol);
    bx(0.14, 0.14, 0.08, 0x6b4426, 0.23, baseY, -0.34);
    m(gGourd(0.36), 0x56a88a, -0.23, baseY - 0.002, 0.3, 0, { roughness: 0.38 });
    if (tr >= 2) {
      addLanternPost(mf, body, -0.36, baseY, 0.35, 0.24);
      addLanternPost(mf, body, 0.36, baseY, 0.35, 0.24);
    }
    const orbs: THREE.Mesh[] = [];
    if (tr >= 3) {
      for (const s of [-1, 1]) orbs.push(m(gOcta(0.055, 0), 0x66ff99, s * 0.3, baseY + 0.26, 0.34, 0x1a8a4a));
      root.userData.an = (_dt: number, tm: number) => {
        orbs.forEach((o, k) => {
          o.position.y = baseY + 0.26 + Math.sin(tm * 2.5 + k * 2) * 0.055;
          o.rotation.y = tm * 1.4 + k;
        });
      };
    }
  } else {
    // 🛏 Tiered Disciple Pagoda Quarters with wrap-around balcony decks, corner bells & courtyard mat
    const floors = tr;
    let curY = baseY;
    let curW = 0.6;
    let curD = 0.5;
    const roofCol = tr >= 4 ? pick(SLATE_ROOF_COLS) : pick(WARM_ROOF_COLS);
    for (let fl = 0; fl < floors; fl++) {
      const fh = 0.25;
      bx(curW, fh + 0.004, curD, wallCol, 0, curY - 0.004, 0);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addAncientPillar(mf, body, sx * (curW / 2 + 0.028), curY, sz * (curD / 2 + 0.028), fh, 0.018, woodCol);
        }
      }
      if (fl === 0) {
        addTimberDoor(mf, body, 0, curY, curD / 2, 0.14, 0.185, tr >= 3);
        addCozySideAwning(mf, body, curW / 2, 1, curY, 0, curD * 0.56, fh * 0.72, woodCol, roofCol, 0.085);
        // Front courtyard meditation mat & low table
        cy(0.085, 0.02, 0xc84838, -0.22, baseY, 0.34, 0, 6);
        bx(0.11, 0.05, 0.09, woodCol, 0.22, baseY, 0.34);
      }
      for (const k of [-1, 1]) {
        addTimberWindow(mf, body, k * curW * 0.28, curY + fh * 0.52, curD / 2, 0.08, 0.095);
      }
      const isTop = fl === floors - 1;
      const roofH = isTop ? 0.24 : 0.075;
      const rf = addAncientRoof(mf, body, curW + 0.04, curD + 0.04, roofH, curY + fh, roofCol, 0x5c391e, tr >= 3, 0, 0);

      // Tiny gold wind-bells hanging at front roof corners
      for (const sx of [-1, 1]) {
        m(gCone(0.014, 0.026, 4), GOLD_TRIM, sx * ((curW + 0.16) * 0.47), curY + fh + 0.028, (curD + 0.16) * 0.47, 0x443008);
      }

      if (isTop) {
        m(gCyl(0.015, 0.03, 0.11, 6), GOLD_TRIM, 0, rf.topY + 0.045, 0, 0x443008);
        m(gOcta(0.044, 0), GOLD_TRIM, 0, rf.topY + 0.125, 0, 0x664408);
      } else {
        const nextW = curW * 0.8;
        const nextD = curD * 0.82;
        const deckY = rf.topY - 0.004;
        bx(nextW + 0.06, 0.032, nextD + 0.06, 0x5c391e, 0, deckY, 0);
        // Balcony rail posts on upper deck
        for (const sx of [-1, 1]) {
          bx(0.016, 0.045, nextD + 0.05, woodCol, sx * (nextW * 0.5 + 0.022), deckY + 0.03, 0);
        }
        curY = deckY + 0.032;
        curW = nextW;
        curD = nextD;
      }
    }
    if (tr >= 2) {
      addLanternPost(mf, body, -0.37, baseY, 0.37, 0.25);
      addLanternPost(mf, body, 0.37, baseY, 0.37, 0.25);
    }
    if (tr >= 4) {
      const qiRing = m(gTorus(0.36, 0.018, 4, 10), 0x70e8ff, 0, curY + 0.7, 0, 0x2090d0);
      qiRing.rotation.x = Math.PI / 2;
      const cry = m(new THREE.OctahedronGeometry(0.105, 0), 0x80f0ff, 0, curY + 0.74, 0, 0x20a0e0);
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
  const cy = (r: number, h: number, c: number, x: number, y: number, z: number, e = 0, n = 6) =>
    m(gCyl(r, r, h, n), c, x, y + h / 2, z, e);
  const sp = (r: number, c: number, x: number, y: number, z: number, e = 0) =>
    m(gIco(r, 0), c, x, y, z, e);
  const hb = 0.28 + 0.055 * l;
  const woodCol = pick(WOOD_COLS);

  if (t === 28) {
    // ⛺ Twin Camp Tents with ridge poles, folded flaps, supply packs & tripod cooking pot
    cy(0.46, 0.04, 0x9b8c68, 0, -0.01, 0, 0, 8);
    for (const s of [-1, 1]) {
      const tg = grp(body, s * 0.23, 0.032, -0.17);
      const col = s < 0 ? 0xa85828 : 0x3b6380;
      for (const q of [-1, 1]) {
        const p = mkMesh(gBox(0.024, 0.31, 0.4), col, q * 0.092, 0.145, 0, tg, 0, {}, mf);
        p.rotation.z = q * 0.5;
        mkMesh(gBox(0.035, 0.16, 0.022), 0xf0e2c4, q * 0.06, 0.09, 0.195, tg, 0, {}, mf);
      }
      mkMesh(gCyl(0.018, 0.018, 0.46, 6), 0x5c391e, 0, 0.29, 0, tg, 0, undefined, mf).rotation.x = Math.PI / 2;
      bx(0.14, 0.028, 0.22, s < 0 ? 0x803a2a : 0x32526e, s * 0.23, 0.03, 0.18);
      // Rolled blanket & backpack beside sleeping mat
      cy(0.032, 0.12, 0xd8c8a0, s * 0.23, 0.05, 0.09).rotation.z = Math.PI / 2;
    }
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * 6.283;
      sp(0.036, 0xcbc2ae, Math.cos(a) * 0.1, 0.046, 0.28 + Math.sin(a) * 0.1).scale.y = 0.7;
    }
    // Tripod sticks + hanging iron cooking pot over campfire
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      const pole = m(gCyl(0.008, 0.01, 0.28, 4), 0x4f3018, Math.cos(a) * 0.075, 0.14, 0.28 + Math.sin(a) * 0.075);
      pole.rotation.z = Math.cos(a) * 0.4;
      pole.rotation.x = -Math.sin(a) * 0.4;
    }
    m(gIco(0.052, 0), 0x32363d, 0, 0.195, 0.28);
    const f1 = m(gCone(0.066, 0.16, 5), 0xff7a1a, 0, 0.12, 0.28, 0xff5500);
    const f2 = m(gCone(0.034, 0.1, 5), 0xffd23a, 0, 0.1, 0.28, 0xffaa00);
    cy(0.014, 0.48, 0x5c391e, -0.39, 0.026, -0.39);
    bx(0.02, 0.13, 0.17, 0xa85828, -0.39, 0.37, -0.29);
    cy(0.014, 0.48, 0x5c391e, 0.39, 0.026, -0.39);
    bx(0.02, 0.13, 0.17, 0x3b6380, 0.39, 0.37, -0.29);
    root.userData.an = (_dt: number, tm: number) => {
      f1.scale.y = 0.85 + Math.sin(tm * 13) * 0.18;
      f2.scale.y = 0.9 + Math.sin(tm * 17 + 1) * 0.2;
    };
  } else if (t === 29 || t === 30 || t === 41 || t === 42 || t === 43 || t === 44) {
    // 🥋 5-Lineage + Novice Martial Training Courtyards with perimeter posts, targets, racks & impact animations
    const floorCol =
      t === 41 ? 0xaeb89d : t === 42 ? 0x9cb8d4 : t === 43 ? 0xb4cfc0 : t === 44 ? 0xcab384 : 0xc4b58e;
    const bannerCol =
      t === 29 ? 0xc83a32 : t === 41 ? 0x389c54 : t === 42 ? 0x347cc8 : t === 43 ? 0xd8589e : t === 44 ? 0x3d8fa2 : 0xd88824;
    cy(0.46, 0.04, floorCol, 0, -0.01, 0, 0, 8);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * 6.283;
      cy(0.02, 0.095, woodCol, Math.cos(a) * 0.41, 0.028, Math.sin(a) * 0.41, 0, 5);
    }
    const dg = grp(body, 0, 0.03, -0.15);
    let orbAnim: THREE.Mesh | null = null;
    let ringAnim: THREE.Mesh | null = null;

    if (t === 44) {
      // 🥋 Novice Training Arena: Straw-bound practice dummy + bamboo sword rack + stone stance pad
      mkMesh(gCyl(0.11, 0.13, 0.05, 8), 0x8a9198, 0, 0.025, 0, dg, 0, { tex: 'stone' }, mf);
      mkMesh(gCyl(0.038, 0.044, 0.56, 6), 0x7d5029, 0, 0.28, 0, dg, 0, undefined, mf);
      mkMesh(gCyl(0.095, 0.102, 0.25, 7), 0xd8b86a, 0, 0.34, 0, dg, 0, { tex: 'none' }, mf);
      mkMesh(gCyl(0.1, 0.1, 0.035, 7), 0xc84032, 0, 0.33, 0, dg, 0, { roughness: 0.85 }, mf);
      mkMesh(gBox(0.32, 0.034, 0.034), 0x7d5029, 0, 0.41, 0.01, dg, 0, undefined, mf);
      mkMesh(gCyl(0.072, 0.078, 0.12, 7), 0xd8b86a, 0, 0.53, 0, dg, 0, { tex: 'none' }, mf);
      // Bamboo practice weapon rack & stepping stone
      bx(0.13, 0.03, 0.13, 0x8c939b, -0.25, 0.03, 0.16);
      for (const s of [-1, 1]) bx(0.026, 0.28, 0.026, 0x6b4426, 0.29 + s * 0.09, 0.028, -0.34);
      bx(0.24, 0.026, 0.026, 0x6b4426, 0.29, 0.26, -0.34);
      for (let k = 0; k < 3; k++) {
        bx(0.018, 0.22, 0.014, 0xd8be82, 0.22 + k * 0.07, 0.045, -0.318);
      }
    } else if (t === 29) {
      // ⚔️ Sword Lineage Arena: Wing Chun wooden dummy + sandbag + sword rack
      mkMesh(gCyl(0.044, 0.048, 0.54, 6), 0x8f5d32, 0, 0.27, 0, dg, 0, undefined, mf);
      mkMesh(gCyl(0.082, 0.088, 0.26, 6), 0xc4a25e, 0, 0.36, 0, dg, 0, undefined, mf);
      mkMesh(gBox(0.38, 0.038, 0.038), 0x6b4426, 0, 0.44, 0.05, dg, 0, undefined, mf);
      mkMesh(gCyl(0.018, 0.022, 0.2, 5), 0x6b4426, -0.09, 0.38, 0.11, dg, 0, undefined, mf).rotation.x = 1.05;
      mkMesh(gCyl(0.018, 0.022, 0.2, 5), 0x6b4426, 0.09, 0.38, 0.11, dg, 0, undefined, mf).rotation.x = 1.05;
      mkMesh(gBox(0.11, 0.12, 0.11), 0xc4a25e, 0, 0.58, 0, dg, 0, undefined, mf);
      bx(0.1, 0.03, 0.1, 0x707882, -0.26, 0.03, 0.15);
      for (const s of [-1, 1]) bx(0.03, 0.32, 0.03, 0x6b4426, 0.3 + s * 0.1, 0.028, -0.35);
      bx(0.26, 0.03, 0.03, 0x6b4426, 0.3, 0.29, -0.35);
      for (let k = 0; k < 3; k++) {
        bx(0.022, 0.24, 0.014, 0xcfd8dc, 0.23 + k * 0.07, 0.05, -0.325);
        bx(0.05, 0.015, 0.02, GOLD_TRIM, 0.23 + k * 0.07, 0.23, -0.325, 0x443008);
      }
    } else if (t === 41) {
      // 🛡️ Body/Physique Lineage Arena: Reinforced granite strike pillar + stone dumbbells + bronze bell rack
      mkMesh(gBox(0.22, 0.08, 0.22), 0x8e959c, 0, 0.04, 0, dg, 0, { tex: 'stone' }, mf);
      mkMesh(gCyl(0.11, 0.13, 0.44, 6), 0x788088, 0, 0.28, 0, dg, 0, { tex: 'stone' }, mf);
      mkMesh(gTorus(0.122, 0.016, 4, 8), GOLD_TRIM, 0, 0.38, 0, dg, 0x553d08, {}, mf).rotation.x = Math.PI / 2;
      mkMesh(gOcta(0.055, 0), 0x50d070, 0, 0.56, 0, dg, 0x166e34, {}, mf);
      // Heavy stone barbell + shield stand
      bx(0.24, 0.024, 0.024, 0x4f3018, 0.22, 0.06, 0.24);
      for (const s of [-1, 1]) cy(0.055, 0.055, 0x606870, 0.22 + s * 0.1, 0.03, 0.24, 0, 6);
      // Halberd/Shield stand
      cy(0.11, 0.022, 0xc9963b, -0.25, 0.09, 0.22, 0x443008, 6).rotation.z = Math.PI / 2;
    } else if (t === 42) {
      // 🔮 Element Lineage Arena: Inscribed arcane rune dais + floating elemental crystal spire
      mkMesh(gCyl(0.22, 0.25, 0.06, 8), 0x3b5978, 0, 0.03, 0, dg, 0x102840, { tex: 'stone' }, mf);
      mkMesh(gCyl(0.13, 0.16, 0.22, 6), 0xeae0ca, 0, 0.17, 0, dg, 0, { tex: 'stone' }, mf);
      orbAnim = mkMesh(gOcta(0.095, 0), 0x4aa8ff, 0, 0.45, 0, dg, 0x1870d0, { roughness: 0.15 }, mf);
      ringAnim = mkMesh(gTorus(0.16, 0.014, 4, 8), 0x80e8ff, 0, 0.45, 0, dg, 0x2090d0, {}, mf);
      ringAnim.rotation.x = Math.PI * 0.38;
      for (const s of [-1, 1]) {
        cy(0.025, 0.26, 0xd4cbb6, s * 0.26, 0.028, 0.05, 0, 6);
        m(gOcta(0.038, 0), s < 0 ? 0xff7030 : 0x58e0ff, s * 0.26, 0.32, 0.05, s < 0 ? 0xcc3800 : 0x1090c0);
      }
    } else if (t === 43) {
      // 💊 Alchemy Lineage Arena: Spirit alchemy cauldron pedestal + herb mortar table + healing lotus crystal
      mkMesh(gCyl(0.18, 0.2, 0.06, 6), 0xd4cbb6, 0, 0.03, 0, dg, 0, { tex: 'stone' }, mf);
      mkMesh(gCauldron(0.74), BRONZE_WARM, 0, 0.06, 0, dg, 0x3a2406, { roughness: 0.34, metalness: 0.72 }, mf);
      mkMesh(gCyl(0.105, 0.105, 0.022, 8), 0x54e89a, 0, 0.24, 0, dg, 0x167844, {}, mf);
      orbAnim = mkMesh(gOcta(0.062, 0), 0xff8ad8, 0, 0.42, 0, dg, 0xd04098, { roughness: 0.18 }, mf);
      // Side mortar table & spirit gourd
      bx(0.16, 0.12, 0.11, woodCol, 0.26, 0.03, 0.2);
      m(gGourd(0.24), 0x56a88a, 0.26, 0.15, 0.2);
    } else {
      // 🏹 Formation/Archery Lineage Arena: Bullseye archery target with arrows + quiver & spirit turret stand
      for (const q of [-1, 1]) {
        const leg = mkMesh(gCyl(0.015, 0.015, 0.48, 5), 0x6b4426, q * 0.12, 0.22, -0.06, dg, 0, undefined, mf);
        leg.rotation.z = q * 0.25;
      }
      const d = mkMesh(gCyl(0.21, 0.21, 0.032, 8), 0xf0e6d2, 0, 0.42, 0, dg, 0, undefined, mf);
      d.rotation.x = Math.PI / 2;
      for (const [r, c, zOff] of [
        [0.155, 0xb83a2a, 0.021],
        [0.105, 0xf0e6d2, 0.028],
        [0.055, 0xe5b84b, 0.035],
      ] as [number, number, number][]) {
        const ring = mkMesh(gCyl(r, r, 0.008, 8), c, 0, 0.42, zOff, dg, 0, undefined, mf);
        ring.rotation.x = Math.PI / 2;
      }
      for (const [ax, ay] of [
        [0.02, 0.43],
        [-0.06, 0.38],
      ]) {
        const ar = mkMesh(gCyl(0.006, 0.006, 0.14, 4), 0x6b4426, ax, ay, 0.09, dg, 0, undefined, mf);
        ar.rotation.x = Math.PI / 2 - 0.15;
        mkMesh(gBox(0.022, 0.022, 0.026), 0xe84838, ax, ay + 0.01, 0.155, dg, 0, undefined, mf);
      }
      cy(0.062, 0.17, 0x784e2d, 0.32, 0.028, -0.32);
      for (let k = 0; k < 5; k++) cy(0.006, 0.21, 0x6b4426, 0.29 + k * 0.015, 0.17, -0.32);
    }
    cy(0.014, 0.5, 0x5c391e, -0.34, 0.028, -0.34);
    bx(0.02, 0.14, 0.17, bannerCol, -0.34, 0.38, -0.24);
    bx(0.024, 0.028, 0.18, GOLD_TRIM, -0.34, 0.5, -0.24, 0x443008);
    root.userData.an = (dt: number, tm: number) => {
      if (orbAnim) {
        orbAnim.rotation.y = tm * 1.5;
        orbAnim.position.y = (t === 42 ? 0.45 : 0.42) + Math.sin(tm * 2.4) * 0.03;
      }
      if (ringAnim) ringAnim.rotation.z = tm * 1.3;
      if (root.userData.hit > 0) {
        root.userData.hit -= dt;
        dg.rotation.z = Math.sin(tm * 18) * 0.12 * Math.min(1, root.userData.hit * 4);
      } else {
        dg.rotation.z *= 0.9;
      }
    };
  } else if (t === 26) {
    // 🌉 Graceful Arched Timber Bridge with lotus baluster posts & stone bank abutments
    for (const sz of [-1, 1]) {
      bx(0.62, 0.06, 0.12, 0xd4cbb6, 0, 0.0, sz * 0.46);
    }
    for (let k = -3; k <= 3; k++) {
      const zPos = k * 0.135;
      const archY = 0.08 + Math.cos((k / 3.5) * (Math.PI / 2)) * 0.11;
      const plank = bx(0.5, 0.032, 0.108, woodCol, 0, archY, zPos);
      plank.rotation.x = -(k / 3.5) * 0.24;
      for (const s of [-1, 1]) {
        cy(0.021, 0.18, woodCol, s * 0.27, archY, zPos, 0, 6);
        if (k === -3 || k === 3) {
          m(gOcta(0.028, 0), GOLD_TRIM, s * 0.27, archY + 0.195, zPos, 0x443008);
        }
      }
    }
    for (const s of [-1, 1]) {
      const archRail = m(gTorus(0.46, 0.02, 4, 10, Math.PI * 0.62), woodCol, s * 0.27, -0.15, 0);
      archRail.rotation.y = Math.PI / 2;
      archRail.rotation.z = Math.PI * 0.175;
    }
  } else if (t === 31) {
    // 🔮 Five-Element Spirit Altar with inlaid rune deck, carved elemental pillars & dual rings
    const bH = 0.05;
    bx(0.88, bH + 0.01, 0.88, 0xcbc2ae, 0, -0.01, 0);
    cy(0.43, 0.065, 0xb5ac98, 0, bH - 0.002, 0, 0, 8);
    cy(0.28, 0.04, 0xf0e6d2, 0, bH + 0.06, 0, 0, 8);
    cy(0.18, 0.016, 0x4488cc, 0, bH + 0.095, 0, 0x184a78, 8);
    const cr = m(new THREE.OctahedronGeometry(0.145, 0), 0x80e0ff, 0, 0.47, 0, 0x3aa0ff, { roughness: 0.14, clearcoat: 0.8 });
    const ring = m(gTorus(0.23, 0.016, 4, 10), GOLD_TRIM, 0, 0.47, 0, 0x443008);
    ring.rotation.x = Math.PI * 0.35;
    const ring2 = m(gTorus(0.18, 0.012, 4, 8), 0x70e8ff, 0, 0.47, 0, 0x2080b0);
    ring2.rotation.y = Math.PI * 0.35;
    [0xe05050, 0xd8dee6, 0x4aa0ff, 0x50d070, 0xf0a030].forEach((c, k) => {
      const a = (k / 5) * 6.283;
      const ph = 0.21 + 0.025 * l;
      const rad = 0.35;
      addAncientPillar(mf, body, Math.sin(a) * rad, bH + 0.058, Math.cos(a) * rad, ph, 0.028, 0xeae0ca);
      m(gOcta(0.042, 0), c, Math.sin(a) * rad, bH + 0.06 + ph + 0.045, Math.cos(a) * rad, c);
    });
    root.userData.an = (_dt: number, tm: number) => {
      cr.rotation.y = tm * 1.4;
      cr.position.y = 0.47 + Math.sin(tm * 2.2) * 0.035;
      ring.rotation.z = -tm * 1.1;
      ring2.rotation.x = tm * 1.4;
    };
  } else if (t === 32) {
    // 🧪 Apothecary Cottage with timber framing, shuttered windows, herb rack & bubbling cauldron
    const bH = 0.05;
    bx(0.88, bH + 0.01, 0.88, 0xcbc2ae, 0, -0.01, 0);
    const cw = 0.56;
    const cd = 0.44;
    const cx = -0.07;
    const cz = -0.08;
    bx(cw, hb + 0.004, cd, 0xf5ecd8, cx, bH - 0.004, cz);
    for (const sx of [-1, 1]) addAncientPillar(mf, body, cx + sx * (cw / 2 + 0.03), bH, cz + cd / 2 + 0.025, hb, 0.02, woodCol);
    addAncientRoof(mf, body, cw + 0.06, cd + 0.06, 0.22, bH + hb, pick(JADE_ROOF_COLS), 0x5c391e, l >= 3, cx, cz);
    addCozyWallProps(mf, body, cx - cw / 2 - 0.06, bH, cz + 0.04, 'planter', woodCol);
    addTimberDoor(mf, body, cx - 0.08, bH, cz + cd / 2, 0.12, 0.17);
    addTimberWindow(mf, body, cx + 0.13, bH + hb * 0.56, cz + cd / 2, 0.1, 0.11);
    m(gCauldron(0.62), BRONZE_WARM, 0.27, bH + 0.024, 0.23, 0, { roughness: 0.36, metalness: 0.76 });
    m(gOcta(0.032, 0), 0xff7020, 0.27, bH + 0.018, 0.23, 0xd04000);
    cy(0.088, 0.02, 0x5ac46e, 0.27, bH + 0.162, 0.23, 0x227834, 8);
    addLanternPost(mf, body, -0.35, bH, 0.35, 0.22);
  } else if (t === 33) {
    // 📜 Archive Pagoda Watchtower with wrap-around balconies, corner wind-bells & scroll racks
    const bH = 0.055;
    bx(0.88, bH + 0.01, 0.88, 0xcbc2ae, 0, -0.01, 0);
    let topY = bH;
    const tiers = 2 + l;
    for (let k = 0; k < tiers; k++) {
      const w = 0.54 - k * 0.07;
      const fh = 0.2;
      bx(w, fh + 0.004, w, 0xf5ecd8, 0, topY - 0.004, 0);
      for (const sx of [-1, 1]) {
        addAncientPillar(mf, body, sx * (w / 2 + 0.028), topY, w / 2 + 0.028, fh, 0.017, woodCol);
      }
      if (k === 0) {
        addTimberDoor(mf, body, 0, topY, w / 2, 0.12, 0.155);
      } else {
        addTimberWindow(mf, body, 0, topY + fh * 0.52, w / 2, w * 0.36, 0.085);
      }
      const isTop = k === tiers - 1;
      const rf = addAncientRoof(mf, body, w + 0.04, w + 0.04, isTop ? 0.15 : 0.085, topY + fh, pick(SLATE_ROOF_COLS), 0x5c391e, l >= 3, 0, 0);
      if (!isTop) {
        const deckY = rf.topY - 0.004;
        const nextW = 0.54 - (k + 1) * 0.07;
        bx(nextW + 0.05, 0.03, nextW + 0.05, 0x5c391e, 0, deckY, 0);
        topY = deckY + 0.03;
      } else {
        topY = rf.topY;
      }
    }
    m(gOcta(0.05, 0), GOLD_TRIM, 0, topY + 0.038, 0, 0x443008);
    addLanternPost(mf, body, 0.34, bH, 0.34, 0.24);
  } else if (t === 34) {
    // 🛶 Timber Sky Pier with mooring bollards & cargo barrels + Floating Ornate Xianxia Sky-Caravel
    const bH = 0.055;
    bx(0.88, bH + 0.01, 0.88, woodCol, 0, -0.01, 0);
    // Plank deck lines + cargo crates & mooring bollard
    for (let k = -3; k <= 3; k++) {
      bx(0.84, 0.008, 0.08, 0x7a5230, 0, bH + 0.004, k * 0.115);
    }
    bx(0.14, 0.12, 0.14, 0x8a5e34, -0.28, bH, 0.28);
    cy(0.048, 0.1, 0x6b4426, -0.14, bH, 0.33, 0, 6);
    for (const x of [-0.38, 0.38]) {
      for (const z of [-0.38, 0.38]) {
        cy(0.028, 0.18, woodCol, x, bH - 0.004, z, 0, 6);
        m(gOcta(0.022, 0), GOLD_TRIM, x, bH + 0.185, z, 0x443008);
      }
    }
    addLanternPost(mf, body, 0.32, bH, 0.34, 0.32);

    const boat = grp(body, -0.02, 0.74, 0);
    mkMesh(gBox(0.46, 0.11, 0.24), 0x784e2d, 0, 0, 0, boat, 0, { tex: 'wood' }, mf);
    mkMesh(gBox(0.48, 0.026, 0.26), GOLD_TRIM, 0, 0.055, 0, boat, 0x443008, {}, mf);
    mkMesh(gCone(0.12, 0.22, 4), 0x5c391e, 0.33, 0.04, 0, boat, 0, { tex: 'wood' }, mf).rotation.z = -Math.PI / 2;
    mkMesh(gOcta(0.05, 0), 0x5eeeff, 0.45, 0.085, 0, boat, 0x1090b0, {}, mf);
    // Side spirit-thruster wing fins
    for (const sz of [-1, 1]) {
      const fin = mkMesh(gBox(0.14, 0.018, 0.12), 0x4aa8ff, -0.05, 0.01, sz * 0.17, boat, 0x106090, {}, mf);
      fin.rotation.x = sz * 0.3;
    }
    // Stern pavilion cabin + ribbed junk sail mast
    mkMesh(gBox(0.17, 0.13, 0.18), 0xf5ecd8, -0.11, 0.115, 0, boat, 0, { tex: 'stone' }, mf);
    addAncientRoof(mf, boat, 0.21, 0.22, 0.09, 0.18, pick(SLATE_ROOF_COLS), 0x5c391e, true, -0.11, 0);
    mkMesh(gCyl(0.014, 0.016, 0.46, 5), 0x5c391e, 0.09, 0.28, 0, boat, 0, { tex: 'wood' }, mf);
    mkMesh(gBox(0.016, 0.28, 0.24), 0xfff3d8, 0.11, 0.32, 0, boat, 0x775522, {}, mf);
    for (const ry of [0.23, 0.32, 0.41]) {
      mkMesh(gBox(0.024, 0.012, 0.255), 0x5c391e, 0.11, ry, 0, boat, 0, { tex: 'wood' }, mf);
    }
    root.userData.an = (_dt: number, tm: number) => {
      boat.position.y = 0.74 + Math.sin(tm * 1.6) * 0.05;
      boat.rotation.z = Math.sin(tm * 1.1) * 0.055;
    };
  } else if (t === 0) {
    // 🌾 Spirit Rice/Wheat Plot with wooden irrigation trough & scarecrow/spirit crystal stake
    bx(0.86, 0.09, 0.86, woodCol, 0, -0.01, 0);
    bx(0.76, 0.02, 0.76, 0x4d3422, 0, 0.072, 0);
    for (let k = -1; k < 2; k++) {
      bx(0.68, 0.1 + 0.08 * l, 0.15, l > 2 ? 0xe5c45c : pick([0x4ca652, 0x5bb25c]), 0, 0.08, k * 0.25);
    }
    cy(0.012, 0.28, woodCol, 0.34, 0.08, 0.34, 0, 4);
    m(gOcta(0.026, 0), 0xffe066, 0.34, 0.37, 0.34, 0x886600);
  } else if (t === 1) {
    // ⛲ Spirit Well with wooden windlass roof over glowing spring
    const h = 0.3;
    cy(0.29 + 0.04 * l, h + 0.01, 0xd4cbb6, 0, -0.01, 0, 0, 8);
    cy(0.2 + 0.04 * l, 0.04, 0x3ac0ff, 0, h - 0.002, 0, 0x0a4a66, 8);
    for (const sx of [-1, 1]) addAncientPillar(mf, body, sx * 0.24, h, 0, 0.28, 0.016, woodCol);
    addAncientRoof(mf, body, 0.56, 0.26, 0.14, h + 0.28, pick(SLATE_ROOF_COLS), 0x5c391e, l >= 3, 0, 0);
    addGardenBorder(mf, body, 0.56, 0.56, 0, 0, 0, true);
  } else if (t === 3) {
    const bH = 0.06;
    const h = 0.42 + 0.11 * l;
    const w = 0.66;
    const d = 0.66;
    bx(0.84, bH + 0.01, 0.84, 0xcbc2ae, 0, -0.01, 0);
    bx(w, h + 0.004, d, 0xf5ecd8, 0, bH - 0.004, 0);
    for (const sx of [-1, 1]) {
      addAncientPillar(mf, body, sx * (w / 2 + 0.028), bH, d / 2 + 0.028, h, 0.02, woodCol);
      addTimberWindow(mf, body, sx * 0.19, bH + h * 0.54, d / 2, 0.1, 0.12);
    }
    addTimberDoor(mf, body, 0, bH, d / 2, 0.14, 0.2, l >= 3);
    addGardenBorder(mf, body, w, d, bH, 0, 0, true);
    addAncientRoof(mf, body, w + 0.05, d + 0.05, 0.26, bH + h, pick(WARM_ROOF_COLS), 0x5c391e, l >= 3, 0, 0);
  } else if (t === 4) {
    // 📦 Compact Starter Warehouse (scales larger as upgraded) holding timber, stones, crates & spirit water in one spot
    const tier = Math.min(3, Math.max(0, l - 1));
    const bH = 0.055;
    const plat = 0.74 + tier * 0.05;
    const w = 0.46 + tier * 0.065;
    const h = 0.28 + tier * 0.085;
    const d = 0.4 + tier * 0.05;
    const rCol = pick(WARM_ROOF_COLS);
    bx(plat, bH + 0.01, plat, woodCol, 0, -0.01, 0);
    bx(w, h + 0.004, d, [0xb0844e, 0x9c7242, 0x8a6646, 0x768290][tier], 0, bH - 0.004, 0);
    addAncientRoof(mf, body, w + 0.05, d + 0.05, 0.17 + tier * 0.02, bH + h, rCol, 0x5c391e, tier >= 2, 0, 0);
    addCozyWallProps(mf, body, -w / 2 - 0.055, bH, 0.04, 'logs', woodCol);
    // Stacked crate, water jar & spirit-stone cluster neatly beside warehouse
    const rx = w / 2 + 0.062;
    bx(0.11, 0.095, 0.1, 0x8a5e34, rx, bH - 0.002, 0.1);
    bx(0.075, 0.065, 0.075, 0xa87540, rx - 0.01, bH + 0.09, 0.09);
    const st1 = m(gDodeca(0.056, 0), 0x848b92, rx, bH + 0.046, -0.05, 0, { roughness: 0.86, flatShading: true, tex: 'stone' });
    st1.scale.set(1.12, 0.78, 1.0);
    m(gCone(0.018, 0.065, 5), 0x7aeaff, rx, bH + 0.092, -0.05, 0x1a82a6, { roughness: 0.15 }).rotation.z = 0.25;
    cy(0.046, 0.09, 0x3b6e9c, -w / 2 - 0.055, bH, -0.11, 0x103050, 6);
    cy(0.036, 0.014, 0x4ad2ff, -w / 2 - 0.055, bH + 0.086, -0.11, 0x1a9ad0, 6);
    addTimberDoor(mf, body, 0, bH, d / 2, 0.18 + tier * 0.015, h * 0.7, tier >= 2);
  } else if (t === 2) {
    const bH = 0.06;
    const h = [0.48, 0.66, 0.82, 1.45][l - 1];
    const w = 0.52 + 0.03 * l;
    const d = 0.5 + 0.03 * l;
    const rCol = l >= 3 ? pick(SLATE_ROOF_COLS) : pick(WARM_ROOF_COLS);
    bx(Math.max(w + 0.2, 0.84), bH + 0.01, Math.max(d + 0.12, 0.78), l === 3 ? 0xcbc2ae : woodCol, 0, -0.01, 0);
    bx(w, h + 0.004, d, 0xf5ecd8, 0, bH - 0.004, 0);
    addGardenBorder(mf, body, w, d, bH, 0, 0, true);
    addAncientRoof(mf, body, w, d, 0.26, bH + h, rCol, 0x5c391e, l >= 3, 0, 0);
    addCozySideAwning(mf, body, w / 2, 1, bH, 0, d * 0.6, Math.min(0.32, h * 0.65), woodCol, rCol, 0.085);
    addTimberDoor(mf, body, 0, bH, d / 2, 0.13, 0.19, l >= 3);
    addTimberWindow(mf, body, 0, bH + h * 0.66, d / 2, 0.11, 0.12);
  } else {
    const bH = 0.045;
    bx(0.84, bH + 0.01, 0.84, 0xcbc2ae, 0, -0.01, 0);
    if (DEC.includes(t)) {
      if (t === 12) {
        // 🌸 Lush Sakura Tree with forked trunk, stone lantern & blooming petals
        body.rotation.y = rnd(0, Math.PI * 2);
        cy(0.068, 0.35, 0x6b4426, 0, bH - 0.004, 0, 0, 6);
        const br = m(gCyl(0.04, 0.055, 0.28, 5), 0x6b4426, 0.06, bH + 0.38, 0);
        br.rotation.z = -0.34;
        const br2 = m(gCyl(0.032, 0.045, 0.24, 5), 0x6b4426, -0.07, bH + 0.34, -0.03);
        br2.rotation.z = 0.42;
        for (const [x, y, z, r] of [
          [0, 0.72, 0, 0.3],
          [0.2, 0.61, 0.08, 0.21],
          [-0.2, 0.64, -0.05, 0.22],
          [0.05, 0.88, 0.05, 0.19],
        ]) {
          const fl = sp(r, pick([0xffb7c5, 0xffcde0, 0xffa8c0]), x, y, z, 0x552030);
          fl.scale.set(1.15, 0.72, 1.15);
        }
        addLanternPost(mf, body, 0.24, bH, 0.22, 0.18);
      } else if (t === 21) {
        // ⛲ Decorative Two-Tier Courtyard Fountain with splash crystals
        cy(0.39, 0.12, 0xeae0ca, 0, bH - 0.004, 0, 0, 8);
        cy(0.33, 0.04, 0x4fc3f7, 0, bH + 0.11, 0, 0x1a6a99, 8);
        cy(0.065, 0.28, 0xf0e6d2, 0, bH + 0.14, 0, 0, 6);
        cy(0.16, 0.04, 0xeae0ca, 0, bH + 0.28, 0, 0, 8);
        m(gOcta(0.08, 0), 0xbfefff, 0, bH + 0.47, 0, 0x4488aa);
      } else if (t === 25) {
        // 🔥 Cozy Hearth Fire Pit with logs, stones & sitting benches
        for (let k = 0; k < 7; k++) {
          const a = k * 0.9;
          sp(0.052, 0xcbc2ae, Math.sin(a) * 0.2, bH + 0.02, Math.cos(a) * 0.2);
        }
        for (const sz of [-1, 1]) bx(0.28, 0.055, 0.08, woodCol, 0, bH, sz * 0.34);
        const f1 = m(gCone(0.11, 0.3, 5), 0xff7a1a, 0, bH + 0.17, 0, 0xff5500);
        const f2 = m(gCone(0.06, 0.18, 5), 0xffd23a, 0, bH + 0.13, 0, 0xffaa00);
        root.userData.an = (_dt: number, tm: number) => {
          f1.scale.y = 0.85 + Math.sin(tm * 13) * 0.18;
          f2.scale.y = 0.9 + Math.sin(tm * 16 + 1) * 0.2;
        };
      } else {
        const bw = 0.52;
        const bd = 0.52;
        const bh = 0.34;
        bx(bw, bh + 0.004, bd, 0xf5ecd8, 0, bH - 0.004, 0);
        addTimberDoor(mf, body, 0, bH, bd / 2, 0.13, 0.18);
        addGardenBorder(mf, body, bw, bd, bH, 0, 0, true);
        addAncientRoof(mf, body, bw + 0.04, bd + 0.04, 0.22, bH + bh, pick(WARM_ROOF_COLS), 0x5c391e, false, 0, 0);
      }
    } else {
      const bw = 0.58;
      const bd = 0.48;
      const rCol = pick(WARM_ROOF_COLS);
      bx(bw, hb + 0.004, bd, 0xf5ecd8, 0, bH - 0.004, 0);
      addGardenBorder(mf, body, bw, bd, bH, 0, 0, true);
      addAncientRoof(mf, body, bw + 0.04, bd + 0.04, 0.22, bH + hb, rCol, 0x5c391e, l >= 4, 0, 0);
      if (maybe(0.65)) addCozyWallProps(mf, body, -bw / 2 - 0.06, bH, 0.04, 'planter', woodCol);
      addTimberDoor(mf, body, -0.06, bH, bd / 2, 0.14, 0.18, l >= 4);
      addTimberWindow(mf, body, 0.16, bH + hb * 0.56, bd / 2, 0.09, 0.11);
    }
  }
}

export function buildBuildingMesh(t: number, l: number): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);

  const mf = createLocalMatFactory();
  if (t >= 35 && t <= 40) {
    buildCoreSectBuilding(t, l, body, g, mf);
  } else {
    buildTownOrLegacyBuilding(t, l, body, g, mf);
  }

  // Neat pentagonal stepping stones in front of functional buildings
  if (FN(t)) {
    for (let k = 0; k < 2; k++) {
      const st = mkMesh(
        gCyl(0.062, 0.068, 0.018, 5),
        0xd4cbb6,
        k & 1 ? 0.045 : -0.045,
        0.006,
        0.54 + k * 0.15,
        g,
        0,
        { roughness: 0.84, tex: 'stone' },
        mf
      );
      st.castShadow = false;
    }
  }

  if (DEC.includes(t)) {
    for (let k = 0; k < 3; k++) {
      const x = rnd(-0.38, 0.38);
      const z = rnd(-0.38, 0.38);
      if (Math.abs(x) < 0.34 && Math.abs(z) < 0.34) continue;
      mkMesh(gCone(0.024, 0.065, 5), pick(LEAF_COLS), x, 0.034, z, g, 0, {}, mf);
    }
  }

  return g;
}
