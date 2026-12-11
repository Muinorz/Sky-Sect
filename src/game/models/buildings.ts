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

const STONE_WALL_COLS = [0xc9c0ab, 0xbdb49f, 0xd4cbb6, 0xb2a994, 0xc2b9a5];
const STONE_BASE_COLS = [0x8f8878, 0x827b6d, 0x756f62, 0x999180, 0x6b6559];
const WOOD_COLS = [0x543a24, 0x47301d, 0x63472d, 0x3d2918, 0x5c4632];
const SLATE_ROOF_COLS = [0x444b54, 0x3b424b, 0x4e555e, 0x383e46];
const WARM_ROOF_COLS = [0x764936, 0x694230, 0x5c3c2b, 0x6f5138, 0x533b29];
const MOSS_ROOF_COLS = [0x465d4b, 0x3a5141, 0x526952];
const MOSS_COLS = [0x476d3c, 0x557d44, 0x3b5c33, 0x62854d];
const RUBBLE_COLS = [0x6e6659, 0x5c554a, 0x7c7263, 0x827b6d];
const BRONZE_OLD = 0x7d683e;
const BRONZE_DARK = 0x685734;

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
 * Overgrown moss clumps & climbing ivy vines along weathered walls/foundations.
 */
function addMossAndVines(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  w: number,
  d: number,
  baseY: number,
  h: number,
  ox = 0,
  oz = 0,
  intensity = 1
) {
  const mossCount = Math.max(2, Math.round(3 * intensity));
  for (let i = 0; i < mossCount; i++) {
    const side = i % 4;
    const mx =
      side === 0
        ? ox + (w * 0.5 + 0.008)
        : side === 1
        ? ox - (w * 0.5 + 0.008)
        : ox + rnd(-w * 0.36, w * 0.36);
    const mz =
      side === 2
        ? oz + (d * 0.5 + 0.008)
        : side === 3
        ? oz - (d * 0.5 + 0.008)
        : oz + rnd(-d * 0.36, d * 0.36);
    const ms = mkMesh(
      gSph(rnd(0.036, 0.058), 7, 5),
      pick(MOSS_COLS),
      mx,
      baseY + rnd(0.01, 0.03),
      mz,
      g,
      0,
      { roughness: 0.92, tex: 'none' },
      mf
    );
    ms.scale.set(rnd(1.1, 1.6), rnd(0.38, 0.62), rnd(1.0, 1.5));
  }

  // Climbing vine tendrils up one or two walls
  const vineWalls = intensity > 1.1 ? 2 : 1;
  for (let v = 0; v < vineWalls; v++) {
    const onFront = v === 0 ? maybe(0.45) : maybe(0.35);
    const sx = maybe() ? 1 : -1;
    const sz = maybe() ? 1 : -1;
    const vx = onFront ? ox + rnd(-w * 0.32, w * 0.32) : ox + sx * (w * 0.5 + 0.007);
    const vz = onFront ? oz + sz * (d * 0.5 + 0.007) : oz + rnd(-d * 0.3, d * 0.3);
    const vh = h * rnd(0.42, 0.86);
    const stem = mkMesh(
      gCyl(0.006, 0.009, vh, 5),
      0x344c28,
      vx,
      baseY + vh * 0.5,
      vz,
      g,
      0,
      { roughness: 0.9, tex: 'none' },
      mf
    );
    stem.rotation.z = rnd(-0.14, 0.14);
    const tufts = 2 + ((Math.random() * 3) | 0);
    for (let k = 0; k < tufts; k++) {
      const ly = baseY + vh * (0.2 + (k / tufts) * 0.72);
      const lf = mkMesh(
        gSph(rnd(0.022, 0.036), 6, 5),
        pick(MOSS_COLS),
        vx + rnd(-0.024, 0.024),
        ly,
        vz + rnd(-0.024, 0.024),
        g,
        0,
        { roughness: 0.9, tex: 'none' },
        mf
      );
      lf.scale.set(1.25, 0.72, 1.1);
    }
  }
}

/**
 * Peeling stucco scars exposing dark underlying stone + fallen masonry rubble at the base.
 */
function addWallDamageAndRubble(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  w: number,
  d: number,
  baseY: number,
  h: number,
  ox = 0,
  oz = 0,
  rubbleCount = 3
) {
  // 2–3 exposed dark masonry / cracked plaster scars on walls
  const scars = 2 + (maybe(0.55) ? 1 : 0);
  for (let i = 0; i < scars; i++) {
    const onZFace = i % 2 === 0;
    const dir = maybe() ? 1 : -1;
    const sw = rnd(0.075, Math.min(0.16, (onZFace ? w : d) * 0.34));
    const sh = rnd(0.055, Math.min(0.13, h * 0.38));
    const px = onZFace ? ox + rnd(-w * 0.28, w * 0.28) : ox + dir * (w * 0.5 + 0.002);
    const pz = onZFace ? oz + dir * (d * 0.5 + 0.002) : oz + rnd(-d * 0.28, d * 0.28);
    const py = baseY + rnd(0.05, Math.max(0.08, h - 0.07));
    const scar = mkMesh(
      gBox(onZFace ? sw : 0.014, sh, onZFace ? 0.014 : sw),
      pick(RUBBLE_COLS),
      px,
      py,
      pz,
      g,
      0,
      { roughness: 0.94, tex: 'stone' },
      mf
    );
    scar.rotation.z = onZFace ? rnd(-0.09, 0.09) : 0;
    scar.rotation.x = onZFace ? 0 : rnd(-0.09, 0.09);
  }

  // Fallen stones / crumbled mortar chunks around plinth edges
  for (let r = 0; r < rubbleCount; r++) {
    const side = r % 4;
    const rx =
      side < 2
        ? ox + (side === 0 ? 1 : -1) * (w * 0.5 + rnd(0.025, 0.085))
        : ox + rnd(-w * 0.36, w * 0.36);
    const rz =
      side >= 2
        ? oz + (side === 2 ? 1 : -1) * (d * 0.5 + rnd(0.025, 0.085))
        : oz + rnd(-d * 0.36, d * 0.36);
    const rock = mkMesh(
      new THREE.DodecahedronGeometry(rnd(0.024, 0.042), 0),
      pick(RUBBLE_COLS),
      rx,
      baseY + 0.014,
      rz,
      g,
      0,
      { flatShading: true, roughness: 0.92, tex: 'stone' },
      mf
    );
    rock.scale.set(rnd(0.9, 1.4), rnd(0.48, 0.78), rnd(0.85, 1.3));
    rock.rotation.set(rnd(-0.3, 0.3), rnd(0, 3), rnd(-0.3, 0.3));
  }
}

/**
 * Natural ancient gnarled pine/oak tree & moss-covered granite spirit rock outcrop.
 */
export function buildResourceNode(t: number): THREE.Group {
  const g = new THREE.Group();
  const mf = createLocalMatFactory();
  if (t === 1) {
    g.rotation.y = rnd(0, Math.PI * 2);
    const d1 = new THREE.DodecahedronGeometry(rnd(0.27, 0.34), 0);
    const d2 = new THREE.DodecahedronGeometry(rnd(0.16, 0.22), 0);
    const d3 = new THREE.DodecahedronGeometry(rnd(0.12, 0.17), 0);
    const r1 = mkMesh(d1, pick([0x7a8086, 0x6f767c, 0x84898f]), 0, 0.2, 0, g, 0, { roughness: 0.88, metalness: 0.05, flatShading: true, tex: 'stone' }, mf);
    r1.scale.set(rnd(0.95, 1.2), rnd(0.72, 1.02), rnd(0.85, 1.12));
    r1.rotation.set(rnd(-0.2, 0.2), rnd(0, 3), rnd(-0.2, 0.2));
    const r2 = mkMesh(d2, pick([0x646a70, 0x6c7278]), rnd(0.22, 0.3), 0.14, rnd(0.14, 0.24), g, 0, { roughness: 0.9, metalness: 0.05, flatShading: true, tex: 'stone' }, mf);
    r2.rotation.set(rnd(0.1, 0.6), rnd(0.3, 1.2), rnd(0.1, 0.5));
    const r3 = mkMesh(d3, 0x878d93, rnd(-0.28, -0.2), 0.11, rnd(-0.22, -0.14), g, 0, { roughness: 0.86, flatShading: true, tex: 'stone' }, mf);
    r3.rotation.set(rnd(-0.4, 0.2), rnd(0.2, 1), rnd(0.2, 0.7));
    const c1 = mkMesh(gCone(rnd(0.065, 0.09), rnd(0.22, 0.3), 6), 0x76e8ff, rnd(-0.15, -0.09), 0.37, rnd(0.06, 0.12), g, 0x1a7898, { roughness: 0.14, metalness: 0.22, clearcoat: 0.8 }, mf);
    c1.rotation.z = rnd(0.2, 0.42);
    const c2 = mkMesh(gCone(rnd(0.045, 0.065), rnd(0.16, 0.23), 6), 0xabf4ff, rnd(0.09, 0.15), 0.34, rnd(-0.12, -0.06), g, 0x2088a8, { roughness: 0.14, metalness: 0.22, clearcoat: 0.8 }, mf);
    c2.rotation.z = -rnd(0.18, 0.38);
    const moss = mkMesh(gSph(rnd(0.08, 0.11), 7, 5), pick(MOSS_COLS), -0.18, 0.06, 0.24, g, 0, {}, mf);
    moss.scale.set(rnd(1.1, 1.4), 0.4, rnd(0.9, 1.2));
  } else {
    g.rotation.y = rnd(0, Math.PI * 2);
    const lean = rnd(-0.08, 0.08);
    const sScale = rnd(0.86, 1.16);
    g.scale.set(sScale, rnd(0.84, 1.18), sScale);
    mkMesh(gCyl(0.065, 0.135, 0.14, 8), 0x52341c, 0, 0.065, 0, g, 0, { roughness: 0.9, tex: 'wood' }, mf);
    const tr1 = mkMesh(gCyl(0.052, 0.07, 0.42, 8), pick(WOOD_COLS), 0, 0.32, 0, g, 0, { roughness: 0.9, tex: 'wood' }, mf);
    tr1.rotation.z = lean + 0.06;
    const tr2 = mkMesh(gCyl(0.036, 0.052, 0.38, 7), pick(WOOD_COLS), -0.02, 0.66, 0.01, g, 0, { roughness: 0.9, tex: 'wood' }, mf);
    tr2.rotation.z = -lean - 0.07;
    const pad = (x: number, y: number, z: number, r: number, col: number) => {
      const m = mkMesh(gSph(r, 10, 7), col, x + rnd(-0.04, 0.04), y + rnd(-0.02, 0.02), z + rnd(-0.04, 0.04), g, 0, { roughness: 0.84 }, mf);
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
 * Weathered iron torch brazier on a leaning mossy stone post.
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
  tg.rotation.z = rnd(-0.065, 0.065);
  tg.rotation.x = rnd(-0.05, 0.05);
  mkMesh(gBox(0.075, 0.054, 0.075), pick(STONE_BASE_COLS), 0, 0.023, 0, tg, 0, { tex: 'stone' }, mf);
  mkMesh(gCyl(0.016, 0.024, hh, 6), 0x343238, 0, 0.05 + hh / 2, 0, tg, 0, {}, mf);
  mkMesh(gCyl(0.052, 0.025, 0.05, 8), 0x2d2d33, 0, 0.05 + hh + 0.025, 0, tg, 0, {}, mf);
  mkMesh(gSph(rnd(0.026, 0.036), 8, 6), 0xffa83d, 0, 0.05 + hh + 0.066, 0, tg, 0xd85e10, { roughness: 0.28 }, mf);
}

/**
 * Weathered, partially broken stone terrace balustrade with chipped posts & missing rail gaps.
 */
function addStoneBalustrade(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  halfW: number,
  halfD: number,
  y: number,
  frontGap = 0.28
) {
  const postCol = pick(STONE_WALL_COLS);
  const railCol = pick(STONE_BASE_COLS);
  const capCol = 0xc2b9a5;
  const postW = 0.05;
  const spanD = Math.max(0.05, halfD * 2 - postW - 0.004);
  const backW = Math.max(0.05, halfW * 2 - postW - 0.004);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const chipped = maybe(0.32);
      const ph = chipped ? rnd(0.075, 0.105) : 0.13;
      const post = mkMesh(
        gBox(postW, ph + 0.006, postW),
        postCol,
        sx * halfW,
        y + ph / 2 - 0.003,
        sz * halfD,
        g,
        0,
        { tex: 'stone' },
        mf
      );
      post.rotation.z = rnd(-0.07, 0.07);
      if (!chipped) {
        mkMesh(gBox(postW + 0.012, 0.018, postW + 0.012), capCol, sx * halfW, y + ph + 0.009, sz * halfD, g, 0, { tex: 'stone' }, mf);
      } else {
        const ms = mkMesh(gSph(0.024, 6, 5), pick(MOSS_COLS), sx * halfW, y + ph + 0.008, sz * halfD, g, 0, { tex: 'none' }, mf);
        ms.scale.set(1.2, 0.55, 1.1);
      }
    }

    // Broken or partial side rail (one gap or shortened broken rail)
    if (maybe(0.65)) {
      const segLenD = spanD * rnd(0.48, 0.72);
      const offZ = (maybe() ? 1 : -1) * (spanD - segLenD) * 0.45;
      const rail = mkMesh(gBox(0.024, 0.022, segLenD), railCol, sx * halfW, y + 0.092, offZ, g, 0, { tex: 'stone' }, mf);
      rail.rotation.x = rnd(-0.04, 0.04);
      mkMesh(gBox(0.018, 0.042, spanD * rnd(0.75, 0.96)), pick(RUBBLE_COLS), sx * halfW, y + 0.038, 0, g, 0, { tex: 'stone' }, mf);
    } else {
      // Lower curb crumbled remnant only
      mkMesh(gBox(0.022, 0.036, spanD * 0.44), pick(RUBBLE_COLS), sx * halfW, y + 0.018, -spanD * 0.22, g, 0, { tex: 'stone' }, mf);
    }

    const segLen = halfW - frontGap / 2 - postW - 0.004;
    if (segLen > 0.04) {
      if (maybe(0.7)) {
        mkMesh(
          gBox(segLen * rnd(0.7, 1), 0.022, 0.024),
          railCol,
          sx * (frontGap / 2 + postW / 2 + segLen / 2),
          y + 0.092,
          halfD,
          g,
          0,
          { tex: 'stone' },
          mf
        );
      }
      const fpH = maybe(0.28) ? rnd(0.08, 0.105) : 0.13;
      const fp = mkMesh(
        gBox(0.044, fpH, 0.044),
        postCol,
        sx * (frontGap / 2),
        y + fpH / 2 - 0.003,
        halfD,
        g,
        0,
        { tex: 'stone' },
        mf
      );
      fp.rotation.z = rnd(-0.06, 0.06);
      if (fpH > 0.12) {
        mkMesh(gBox(0.054, 0.018, 0.054), capCol, sx * (frontGap / 2), y + fpH + 0.003, halfD, g, 0, { tex: 'stone' }, mf);
      }
    }
  }
  mkMesh(gBox(backW * rnd(0.6, 0.95), 0.022, 0.024), railCol, rnd(-0.04, 0.04), y + 0.092, -halfD, g, 0, { tex: 'stone' }, mf);
  mkMesh(gBox(backW, 0.04, 0.018), pick(RUBBLE_COLS), 0, y + 0.036, -halfD, g, 0, { tex: 'stone' }, mf);
}

/**
 * Ancient pitched slate / terracotta / cedar roof with sagging warp, exposed dark rafters in broken patches,
 * slipped roof tiles, chipped ridge segments, and moss patches.
 * Preserves exact RoofMetrics return contract so upper tiers never clip!
 */
function addAncientRoof(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  w: number,
  d: number,
  h: number,
  y: number,
  col: number,
  trimWood = 0x47301d,
  bronzeTrim = false,
  offsetX = 0,
  offsetZ = 0,
  dilapidation = 1
): RoofMetrics {
  const rg = grp(g, offsetX, y, offsetZ);
  rg.rotation.z = rnd(-0.024, 0.024) * dilapidation;
  rg.rotation.x = rnd(-0.018, 0.018) * dilapidation;
  const rh = h * rnd(0.9, 1.12);
  const ew = w + rnd(0.12, 0.18);
  const ed = d + rnd(0.12, 0.18);

  // Wall-plate fascia & inset soffit
  mkMesh(gBox(w + 0.04, 0.032, d + 0.04), trimWood, 0, 0.012, 0, rg, 0, { roughness: 0.85, tex: 'wood' }, mf);
  mkMesh(gBox(ew * 0.84, 0.024, ed * 0.84), trimWood, 0, 0.036, 0, rg, 0, { roughness: 0.86, tex: 'wood' }, mf);

  let slopeBase = 0.058;
  if (bronzeTrim) {
    mkMesh(gBox(ew * 0.88, 0.014, ed * 0.88), BRONZE_OLD, 0, 0.052, 0, rg, 0x221a08, {}, mf);
    slopeBase = 0.068;
  }

  mkMesh(
    gAncientRoof(ew, ed, rh),
    col,
    0,
    slopeBase,
    0,
    rg,
    0,
    { roughness: 0.84, metalness: 0.03, tex: 'roof' },
    mf
  );

  // Broken roof shingle holes with dark cavity & exposed rotten rafters
  const holes = dilapidation > 0.4 ? (maybe(0.65) ? 2 : 1) : 0;
  for (let i = 0; i < holes; i++) {
    const sideZ = i === 0 ? 1 : -1;
    const patchW = Math.min(ew * 0.28, rnd(0.11, 0.18));
    const patchD = Math.min(ed * 0.24, rnd(0.08, 0.13));
    const px = rnd(-ew * 0.22, ew * 0.22);
    const pz = sideZ * ed * rnd(0.2, 0.3);
    const slopeNorm = Math.max(Math.abs(px) / Math.max(0.1, ew * 0.5), Math.abs(pz) / Math.max(0.1, ed * 0.5));
    const py = slopeBase + rh * Math.max(0.08, 1 - slopeNorm) + 0.004;
    const slopeAng = sideZ * Math.atan2(rh, ed * 0.5) * 0.85;

    const hole = grp(rg, px, py, pz);
    hole.rotation.x = slopeAng;
    // Dark roof cavity patch
    mkMesh(gBox(patchW, 0.012, patchD), 0x221912, 0, 0, 0, hole, 0, { roughness: 0.95, tex: 'wood' }, mf);
    // Exposed wooden rafters crossing the hole
    for (let r = -1; r <= 1; r++) {
      mkMesh(gBox(0.014, 0.016, patchD + 0.02), 0x362415, r * (patchW * 0.3), 0.008, 0, hole, 0, { roughness: 0.9, tex: 'wood' }, mf);
    }
    // Crooked dislodged tile slab near eave edge
    const looseTile = mkMesh(gBox(patchW * 0.48, 0.012, patchD * 0.45), col, rnd(-0.04, 0.04), 0.012, sideZ * 0.05, hole, 0, { tex: 'roof' }, mf);
    looseTile.rotation.y = rnd(-0.45, 0.45);
  }

  // Moss patches growing along old roof slopes
  if (dilapidation > 0.3) {
    const mCount = maybe(0.7) ? 2 : 1;
    for (let k = 0; k < mCount; k++) {
      const mx = rnd(-ew * 0.28, ew * 0.28);
      const mz = (k === 0 ? 1 : -1) * ed * rnd(0.24, 0.36);
      const rNorm = Math.min(0.92, Math.max(Math.abs(mx) / (ew * 0.5), Math.abs(mz) / (ed * 0.5)));
      const my = slopeBase + rh * (1 - rNorm) + 0.004;
      const moss = mkMesh(gSph(rnd(0.036, 0.056), 6, 5), pick(MOSS_COLS), mx, my, mz, rg, 0, { roughness: 0.92, tex: 'none' }, mf);
      moss.scale.set(rnd(1.2, 1.8), 0.34, rnd(1.0, 1.5));
    }
  }

  // Broken / gapped stone or tarnished bronze ridge beam across peak
  const ridgeLen = Math.max(0.1, (ew - ed) * 0.8 + 0.06);
  const ridgeCol = bronzeTrim ? BRONZE_OLD : 0x8f8878;
  const ridgeEm = bronzeTrim ? 0x221a08 : 0;
  if (ridgeLen > 0.22 && dilapidation > 0.5) {
    const seg1 = ridgeLen * rnd(0.4, 0.52);
    const seg2 = ridgeLen * rnd(0.26, 0.38);
    mkMesh(gBox(seg1, 0.032, 0.042), ridgeCol, -ridgeLen * 0.5 + seg1 * 0.5, slopeBase + rh + 0.005, 0, rg, ridgeEm, {}, mf);
    const b2 = mkMesh(gBox(seg2, 0.028, 0.04), ridgeCol, ridgeLen * 0.5 - seg2 * 0.5, slopeBase + rh + 0.003, 0, rg, ridgeEm, {}, mf);
    b2.rotation.z = rnd(-0.08, 0.08);
  } else {
    mkMesh(gBox(ridgeLen, 0.032, 0.042), ridgeCol, 0, slopeBase + rh + 0.005, 0, rg, ridgeEm, {}, mf);
  }

  return {
    ridgeY: y + slopeBase + rh,
    topY: y + slopeBase + rh + 0.023,
    ew,
    ed,
    rh,
  };
}

/**
 * Weathered oak or limestone pillar on a cracked stone plinth, with subtle lean & moss.
 */
function addAncientPillar(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  h: number,
  r = 0.026,
  col = 0x543a24
) {
  const pg = grp(g, x, y, z);
  pg.rotation.z = rnd(-0.032, 0.032);
  pg.rotation.x = rnd(-0.024, 0.024);
  const rr = r * rnd(0.88, 1.08);
  const baseH = 0.04;
  const capH = 0.028;
  const shaftH = Math.max(0.05, h - baseH - capH);
  mkMesh(gBox(rr * 2.5, baseH + 0.006, rr * 2.5), pick(STONE_BASE_COLS), 0, baseH / 2 - 0.003, 0, pg, 0, { tex: 'stone' }, mf);
  mkMesh(gCyl(rr, rr * 1.06, shaftH + 0.008, 10), col, 0, baseH + shaftH / 2, 0, pg, 0, { roughness: 0.86 }, mf);
  mkMesh(gBox(rr * 2.4, capH + 0.006, rr * 2.4), pick(STONE_BASE_COLS), 0, h - capH / 2 + 0.003, 0, pg, 0, { tex: 'stone' }, mf);
  if (maybe(0.45)) {
    const ms = mkMesh(gSph(rr * 0.9, 6, 4), pick(MOSS_COLS), rr * 0.8, baseH + 0.01, rr * 0.6, pg, 0, { tex: 'none' }, mf);
    ms.scale.set(1.2, 0.55, 1.1);
  }
}

/**
 * Weathered timber window: crooked frame, dim flickering or darkened broken pane, optional crooked shutter/board.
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
  wg.rotation.z = rnd(-0.075, 0.075);
  const ww = w * rnd(0.9, 1.08);
  const hh = h * rnd(0.9, 1.08);
  const darkBroken = maybe(0.46);
  mkMesh(gBox(ww + 0.026, hh + 0.026, 0.016), 0x3d2918, 0, 0, 0.004, wg, 0, { tex: 'wood' }, mf);
  mkMesh(
    gBox(ww, hh, 0.012),
    darkBroken ? 0x26211d : 0xd8a862,
    0,
    0,
    0.011,
    wg,
    darkBroken ? 0 : 0x704210,
    { roughness: darkBroken ? 0.88 : 0.45 },
    mf
  );
  mkMesh(gBox(0.012, hh, 0.01), 0x3d2918, 0, 0, 0.017, wg, 0, { tex: 'wood' }, mf);
  mkMesh(gBox(ww, 0.012, 0.01), 0x3d2918, 0, 0, 0.02, wg, 0, { tex: 'wood' }, mf);

  // Crooked wooden plank nailed across broken/old window
  if (darkBroken || maybe(0.42)) {
    const brd = mkMesh(gBox(ww + 0.04, 0.02, 0.012), pick(WOOD_COLS), 0, rnd(-hh * 0.18, hh * 0.18), 0.024, wg, 0, { tex: 'wood' }, mf);
    brd.rotation.z = rnd(-0.42, 0.42);
  }
}

/**
 * Sagging crooked timber side awning / porch shelter.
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
  const p1 = mkMesh(gCyl(0.013, 0.015, awningH + 0.008, 6), woodCol, postX, baseY + awningH / 2 - 0.002, pz1, g, 0, { tex: 'wood' }, mf);
  p1.rotation.z = rnd(-0.06, 0.06);
  if (maybe(0.78)) {
    const p2 = mkMesh(gCyl(0.013, 0.015, awningH + 0.008, 6), woodCol, postX, baseY + awningH / 2 - 0.002, pz2, g, 0, { tex: 'wood' }, mf);
    p2.rotation.x = rnd(-0.06, 0.06);
  }
  const lean = mkMesh(
    gBox(reach + 0.045, 0.022, awningD * rnd(0.84, 1.02)),
    roofCol,
    wallX + side * (reach * 0.52),
    baseY + awningH + 0.012,
    wallZ,
    g,
    0,
    { roughness: 0.86, tex: 'roof' },
    mf
  );
  lean.rotation.z = -side * rnd(0.24, 0.34);
  lean.rotation.x = rnd(-0.07, 0.07);
}

/**
 * Stacked split firewood logs or overgrown planter box tucked against a wall.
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
        const log = mkMesh(gCyl(0.017, 0.018, 0.11, 6), pick(WOOD_COLS), lx, ly, z, g, 0, { roughness: 0.88, tex: 'wood' }, mf);
        log.rotation.x = Math.PI / 2;
      }
    }
  } else {
    mkMesh(gBox(0.14, 0.042, 0.075), woodCol, x, baseY + 0.02, z, g, 0, { tex: 'wood' }, mf);
    for (const s of [-0.036, 0.036]) {
      mkMesh(gSph(0.026, 7, 5), pick(MOSS_COLS), x + s, baseY + 0.048, z, g, 0, {}, mf);
      mkMesh(gSph(0.013, 6, 5), pick([0xd9a8b2, 0xd8c27a, 0xcac2b4]), x + s, baseY + 0.068, z, g, 0, {}, mf);
    }
  }
}

/**
 * Random scattered old barrels, crates, cracked amphorae, or fallen stones.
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
      const bar = mkMesh(gCyl(br * 0.88, br, bh + 0.006, 9), pick(WOOD_COLS), x, baseY + bh / 2 - 0.002, z, g, 0, { roughness: 0.88, tex: 'wood' }, mf);
      bar.rotation.z = rnd(-0.12, 0.12);
    } else if (kind === 1) {
      const cw = r * 1.4;
      const ch = rnd(0.065, 0.105);
      const cr = mkMesh(gBox(cw, ch + 0.006, cw * rnd(0.85, 1.05)), pick(WOOD_COLS), x, baseY + ch / 2 - 0.002, z, g, 0, { roughness: 0.88, tex: 'wood' }, mf);
      cr.rotation.y = rnd(0, Math.PI);
      cr.rotation.z = rnd(-0.08, 0.08);
    } else if (kind === 2) {
      const jar = mkMesh(gGourd(rnd(0.24, 0.34)), pick([0x724934, 0x566450, 0x846448, 0x5c4a38]), x, baseY - 0.002, z, g, 0, { roughness: 0.56 }, mf);
      jar.rotation.y = rnd(0, Math.PI * 2);
      jar.rotation.z = maybe(0.35) ? rnd(0.25, 0.55) : 0;
    } else {
      const rk = mkMesh(new THREE.DodecahedronGeometry(r * 0.76, 0), pick(RUBBLE_COLS), x, baseY + r * 0.32, z, g, 0, { flatShading: true, tex: 'stone' }, mf);
      rk.scale.set(rnd(0.9, 1.25), rnd(0.55, 0.8), rnd(0.85, 1.2));
      rk.rotation.set(rnd(-0.2, 0.2), rnd(0, 3), rnd(-0.2, 0.2));
    }
  }
}

/**
 * Ancient Weathered & Dilapidated Citadel Sanctuary Hall
 */
export function buildSectHall(): THREE.Group {
  const hall = new THREE.Group();
  const mf = createLocalMatFactory();
  const m = (geo: THREE.BufferGeometry, c: number, x: number, y: number, z: number, e = 0, opts?: MatOpts) =>
    mkMesh(geo, c, x, y, z, hall, e, opts, mf);

  // Three-step aged cracked limestone dais
  m(gBox(1.18, 0.065, 1.16), 0x827b6d, 0, 0.0225, 0);
  m(gBox(1.04, 0.06, 1.02), 0x999180, 0, 0.08, 0);
  m(gBox(0.92, 0.05, 0.9), 0xb2a994, 0, 0.13, 0);
  // Chipped front stairs (slightly uneven)
  m(gBox(0.41, 0.055, 0.2), 0x999180, -0.01, 0.0175, 0.67);
  m(gBox(0.33, 0.055, 0.16), 0xbdb49f, 0.01, 0.0725, 0.57);
  addStoneBalustrade(mf, hall, 0.44, 0.43, 0.155, 0.34);

  // Main weathered limestone & aged timber hall body
  const wallCol = pick(STONE_WALL_COLS);
  m(gBox(0.74, 0.445, 0.6), wallCol, 0, 0.3725, -0.02);
  m(gBox(0.76, 0.085, 0.62), 0x6b6559, 0, 0.1925, -0.02);
  addWallDamageAndRubble(mf, hall, 0.74, 0.6, 0.155, 0.44, 0, -0.02, 4);
  addMossAndVines(mf, hall, 0.74, 0.6, 0.155, 0.44, 0, -0.02, 1.4);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addAncientPillar(mf, hall, sx * 0.415, 0.155, sz * 0.34 - 0.02, 0.44, 0.026, 0x47301d);
    }
    addAncientPillar(mf, hall, sx * 0.19, 0.155, 0.33, 0.44, 0.024, 0xa89f8c);
    addTimberWindow(mf, hall, sx * 0.26, 0.38, 0.28, 0.12, 0.16);
    addTimberWindow(mf, hall, sx * 0.37, 0.38, -0.02, 0.15, 0.16, sx > 0 ? Math.PI / 2 : -Math.PI / 2);
  }

  // Heavy weathered oak doorway + tarnished oxidized bronze crest
  m(gBox(0.2, 0.29, 0.024), 0x3d2918, 0, 0.295, 0.288);
  m(gBox(0.24, 0.045, 0.034), 0x6b6559, 0, 0.455, 0.292);
  m(gCyl(0.058, 0.058, 0.022, 10), BRONZE_OLD, 0, 0.515, 0.305, 0x221a08).rotation.x = Math.PI / 2;

  const r1 = addAncientRoof(mf, hall, 0.88, 0.72, 0.23, 0.595, 0x444b54, 0x47301d, true, 0, -0.02, 1.15);

  // Upper clerestory belfry
  const pedY = r1.topY - 0.008;
  m(gBox(0.56, 0.042, 0.5), 0x999180, 0, pedY + 0.021, -0.02);
  const belY = pedY + 0.042;
  m(gBox(0.48, 0.26, 0.42), 0xc2b9a5, 0, belY + 0.13, -0.02);
  addWallDamageAndRubble(mf, hall, 0.48, 0.42, belY, 0.26, 0, -0.02, 2);
  addMossAndVines(mf, hall, 0.48, 0.42, belY, 0.26, 0, -0.02, 1.0);

  for (const sx of [-1, 1]) {
    addAncientPillar(mf, hall, sx * 0.265, belY, 0.205, 0.26, 0.02, 0x47301d);
    addTimberWindow(mf, hall, sx * 0.12, belY + 0.13, 0.19, 0.095, 0.12);
  }
  const r2 = addAncientRoof(mf, hall, 0.56, 0.5, 0.26, belY + 0.26, 0x3b424b, 0x47301d, true, 0, -0.02, 1.1);

  const spire = m(gCyl(0.022, 0.055, 0.17, 10), BRONZE_OLD, 0, r2.ridgeY + 0.075, -0.02, 0x261c08);
  spire.rotation.z = 0.04;
  m(gSph(0.052, 10, 8), BRONZE_OLD, -0.006, r2.ridgeY + 0.18, -0.02, 0x443008);

  m(gCauldron(0.45), 0x5c4c38, 0, 0.153, 0.4, 0, { roughness: 0.46, metalness: 0.72 });
  m(gSph(0.032, 8, 6), 0xff8c2a, 0, 0.25, 0.4, 0xd85500);

  for (const s2 of [-1, 1]) {
    const bh = rnd(0.68, 0.76);
    const pole = m(gCyl(0.016, 0.02, bh, 6), 0x3d2918, s2 * 0.5, bh / 2 + 0.052, 0.48);
    pole.rotation.z = s2 * rnd(0.04, 0.09);
    const ban = m(gBox(0.11, 0.22, 0.014), 0x344a60, s2 * 0.58, bh - 0.12, 0.48);
    ban.rotation.z = s2 * 0.06;
    m(gBox(0.125, 0.036, 0.02), BRONZE_DARK, s2 * 0.58, bh + 0.005, 0.48, 0x2a2008);
    addTorchBrazier(mf, hall, s2 * 0.32, 0.155, 0.38, rnd(0.28, 0.34));
  }
  addMessyClutter(mf, hall, 0.155, 3, 0.39, [
    { x: 0, z: -0.02, r: 0.48 },
    { x: 0, z: 0.4, r: 0.18 },
    { x: -0.32, z: 0.38, r: 0.12 },
    { x: 0.32, z: 0.38, r: 0.12 },
  ]);
  return hall;
}

/**
 * Old Weathered & Dilapidated Stone & Timber Tavern Pavilion
 */
export function buildTavern(): THREE.Group {
  const g = new THREE.Group();
  const mf = createLocalMatFactory();
  const m = (geo: THREE.BufferGeometry, c: number, x: number, y: number, z: number, e = 0, opts?: MatOpts) =>
    mkMesh(geo, c, x, y, z, g, e, opts, mf);

  m(gBox(0.94, 0.075, 0.94), 0x827b6d, 0, 0.0275, 0);
  m(gBox(0.84, 0.05, 0.84), 0xbdb49f, 0, 0.085, 0);
  addStoneBalustrade(mf, g, 0.39, 0.39, 0.11, 0.28);
  addMossAndVines(mf, g, 0.84, 0.84, 0.06, 0.12, 0, 0, 1.0);

  for (const a of [-0.33, 0.33]) {
    for (const c of [-0.33, 0.33]) {
      addAncientPillar(mf, g, a, 0.11, c, 0.5, 0.028, 0x543a24);
    }
  }
  const beamF = m(gBox(0.62, 0.042, 0.042), 0x47301d, 0, 0.58, 0.33);
  beamF.rotation.z = rnd(-0.03, 0.03);
  m(gBox(0.62, 0.042, 0.042), 0x47301d, 0, 0.58, -0.33);

  const rf = addAncientRoof(mf, g, 0.78, 0.78, 0.29, 0.61, 0x764936, 0x47301d, true, 0, 0, 1.2);
  m(gSph(0.044, 8, 6), BRONZE_OLD, 0, rf.topY + 0.03, 0, 0x2a2008);
  addTorchBrazier(mf, g, 0.33, 0.11, 0.4, 0.32);
  addTorchBrazier(mf, g, -0.33, 0.11, 0.4, 0.29);

  m(gCyl(0.18, 0.14, 0.13, 12), 0x543a24, 0, 0.173, 0);
  m(gCyl(0.2, 0.2, 0.022, 12), 0x63472d, 0, 0.249, 0);
  m(gGourd(0.28), 0x724934, 0, 0.258, 0, 0, { roughness: 0.48 });
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + rnd(0.2, 0.8);
    m(gCyl(0.018, 0.016, 0.026, 8), 0xb8a888, Math.cos(a) * 0.11, 0.273, Math.sin(a) * 0.11);
  }
  addMessyClutter(mf, g, 0.11, 4, 0.36, [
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

  const plinthCol = pick(STONE_BASE_COLS);
  const wallCol = pick(STONE_WALL_COLS);
  const woodCol = pick(WOOD_COLS);
  const baseW = rnd(0.84, 0.9);
  const baseD = rnd(0.84, 0.9);
  const baseY = rnd(0.054, 0.068);
  bx(baseW, baseY + 0.01, baseD, plinthCol, 0, -0.01, 0);

  if (t === 35) {
    // 🌿 Overgrown Old Spirit Herb Garden with cracked curbs & crooked fence stakes
    const bedW = rnd(0.66, 0.72);
    const bedD = rnd(0.66, 0.72);
    const soilH = 0.055;
    bx(bedW, soilH + 0.004, bedD, pick([0x402a1a, 0x4d3422]), 0, baseY - 0.004, 0);

    const curbThick = 0.042;
    const curbH = rnd(0.075, 0.095);
    const sideCurbD = bedD - curbThick - 0.002;
    const curbCol = pick(STONE_BASE_COLS);
    for (const s of [-1, 1]) {
      const cFB = bx((bedW + curbThick) * (s > 0 ? 0.78 : 1), curbH + 0.004, curbThick, curbCol, s > 0 ? -0.05 : 0, baseY - 0.004, s * (bedD / 2));
      if (s > 0) cFB.rotation.y = 0.06;
      bx(curbThick, curbH + 0.004, sideCurbD * (s < 0 ? 0.85 : 1), curbCol, s * (bedW / 2), baseY - 0.004, 0);
    }
    addMossAndVines(mf, body, bedW, bedD, baseY, 0.12, 0, 0, 1.2);
    addWallDamageAndRubble(mf, body, bedW, bedD, baseY, 0.1, 0, 0, 3);

    const stakeX = bedW / 2 + curbThick / 2 + 0.028;
    for (let p = 0; p < 4; p++) {
      const side = p < 2 ? -1 : 1;
      const sz = (p % 2 === 0 ? -1 : 1) * rnd(0.12, bedD * 0.4);
      const stk = bx(0.036, rnd(0.1, 0.21) + tr * 0.015, 0.036, woodCol, side * stakeX, baseY - 0.004, sz);
      stk.rotation.z = rnd(-0.16, 0.16);
      stk.rotation.x = rnd(-0.08, 0.08);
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
      addAncientRoof(mf, body, 0.48, 0.18, 0.12, baseY + 0.35, pick(MOSS_ROOF_COLS), 0x3d2918, tr >= 3, shedX, postZ, 1.2);
    }
    if (tr >= 3) {
      addTorchBrazier(mf, body, -0.34, baseY, 0.38, 0.25);
      if (maybe(0.7)) addTorchBrazier(mf, body, 0.34, baseY, 0.35, 0.29);
    }

    let halo: THREE.Mesh | null = null;
    if (tr >= 4) {
      halo = m(gTorus(0.36, 0.018, 8, 28), BRONZE_OLD, 0, baseY + 0.58, 0, 0x664400);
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
    // 🦴 Weathered Old Beast Market & Guildhall
    const stallW = rnd(0.62, 0.72);
    const stallH = rnd(0.18, 0.22);
    const stallZ = 0.2;
    bx(stallW, stallH + 0.004, 0.22, woodCol, 0, baseY - 0.004, stallZ);

    if (tr === 1) {
      const planks = 5;
      for (let k = 0; k < planks; k++) {
        if (k === 2 && maybe(0.55)) continue; // Missing canopy plank!
        const px = -0.28 + k * 0.14;
        const r = bx(0.118, 0.028, rnd(0.45, 0.54), k & 1 ? 0xc2b9a5 : pick(WARM_ROOF_COLS), px, baseY + 0.45 + (k & 1 ? 0.012 : 0), 0.04);
        r.rotation.x = 0.3 + rnd(-0.06, 0.06);
        r.rotation.z = rnd(-0.06, 0.06);
      }
      for (const s of [-1, 1]) addAncientPillar(mf, body, s * 0.33, baseY, 0.33, 0.46, 0.022, woodCol);
      addMessyClutter(mf, body, baseY, 4, 0.38, [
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
      bx(wallW, wallH + 0.004, wallD, wallCol, ox, baseY - 0.004, oz);
      addWallDamageAndRubble(mf, body, wallW, wallD, baseY, wallH, ox, oz, 3);
      addMossAndVines(mf, body, wallW, wallD, baseY, wallH, ox, oz, 1.1);
      for (const sx of [-1, 1]) {
        addAncientPillar(mf, body, ox + sx * (wallW / 2 + 0.032), baseY, oz + wallD / 2 + 0.028, wallH, 0.022, woodCol);
        if (sx < 0 || maybe(0.7)) {
          addTimberWindow(mf, body, ox + sx * rnd(0.14, 0.2), baseY + wallH * rnd(0.5, 0.64), oz + wallD / 2, 0.1, 0.12);
        }
      }
      addAncientRoof(mf, body, wallW + 0.04, wallD + 0.06, rnd(0.22, 0.28), baseY + wallH, rCol, 0x47301d, tr >= 3, ox, oz, 1.15);
      if (maybe(0.65)) {
        const side: -1 | 1 = ox > 0 ? -1 : 1;
        addCozySideAwning(mf, body, ox + side * (wallW / 2), side, baseY, oz, wallD * 0.72, wallH * 0.68, woodCol, rCol);
      }
      addTorchBrazier(mf, body, -0.35, baseY, 0.36, rnd(0.24, 0.3));
      if (maybe(0.7)) addTorchBrazier(mf, body, 0.35, baseY, 0.36, rnd(0.24, 0.3));
      addMessyClutter(mf, body, baseY, 3, 0.38, [
        { x: ox, z: oz, r: Math.max(wallW, wallD) * 0.65 },
        { x: 0, z: stallZ, r: 0.36 },
        { x: -0.35, z: 0.36, r: 0.12 },
        { x: 0.35, z: 0.36, r: 0.12 },
      ]);
    }
    if (tr >= 3) {
      const chest = bx(rnd(0.15, 0.21), 0.1, 0.12, BRONZE_OLD, rnd(-0.08, 0.08), baseY + stallH - 0.002, stallZ, 0x2a2008);
      chest.rotation.y = rnd(-0.18, 0.18);
    }
    if (tr >= 4) {
      const ingot = m(new THREE.OctahedronGeometry(0.13, 0), 0xd4a024, 0, baseY + 1.12, 0, 0x775500);
      root.userData.an = (_dt: number, tm: number) => {
        ingot.rotation.y = tm * 1.4;
        ingot.position.y = baseY + 1.12 + Math.sin(tm * 2) * 0.05;
      };
    }
  } else if (t === 37) {
    // ⚗️ Ruined Ancient Stone Rotunda Alchemy Hall
    const baseR = rnd(0.38, 0.43);
    const stepH = rnd(0.06, 0.078);
    const platY = baseY + stepH;
    cy(baseR, stepH + 0.004, plinthCol, 0, baseY - 0.004, 0, 0, pick([8, 10, 12]));
    addMossAndVines(mf, body, baseR * 1.5, baseR * 1.5, baseY, stepH + 0.18, 0, 0, 1.1);
    addWallDamageAndRubble(mf, body, baseR * 1.6, baseR * 1.6, baseY, stepH, 0, 0, 3);

    const colN = tr >= 3 ? pick([5, 6]) : 4;
    const h = rnd(0.42, 0.5) + 0.085 * tr;
    for (let k = 0; k < colN; k++) {
      const a = (k / colN) * Math.PI * 2 + Math.PI / colN;
      const pr = baseR * 0.78;
      if (k === 1 && maybe(0.45)) {
        // Broken snapped stone pillar stump!
        addAncientPillar(mf, body, Math.cos(a) * pr, platY, Math.sin(a) * pr, h * 0.48, rnd(0.02, 0.026), 0x8f8878);
      } else {
        addAncientPillar(mf, body, Math.cos(a) * pr, platY, Math.sin(a) * pr, h, rnd(0.02, 0.026), tr >= 3 ? 0xb2a994 : woodCol);
      }
    }
    const roofCol = pick(MOSS_ROOF_COLS);
    const r1 = addAncientRoof(mf, body, baseR * 1.82, baseR * 1.82, rnd(0.22, 0.27), platY + h, roofCol, 0x3d2918, tr >= 3, 0, 0, 1.25);
    if (tr >= 3) {
      const pedY = r1.topY - 0.006;
      cy(0.26, 0.032, 0x999180, 0, pedY, 0, 0, 8);
      const drumY = pedY + 0.032;
      const drumH = 0.14;
      cy(0.22, drumH + 0.004, wallCol, 0, drumY - 0.002, 0, 0, 8);
      const r2 = addAncientRoof(mf, body, 0.42, 0.42, 0.17, drumY + drumH, pick(MOSS_ROOF_COLS), 0x3d2918, true, 0, 0, 1.1);
      sp(0.048, BRONZE_OLD, 0, r2.topY + 0.038, 0, 0x3a2a08);
    }
    m(gCauldron(rnd(0.78, 0.92)), 0x5c4c38, 0, platY + 0.035, 0, 0, { roughness: 0.48, metalness: 0.72 });
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      cy(0.02, 0.08, 0x47301d, Math.cos(a) * 0.11, platY - 0.002, Math.sin(a) * 0.11, 0, 6);
    }
    cy(0.125, 0.024, 0x54d892, 0, platY + 0.228, 0, 0x1a7848, 12);
    const bs = [0, 1, 2, 3].map(() => sp(rnd(0.034, 0.046), 0x98eab8, 0, platY + 0.28, 0, 0x1e6e44));
    let daoRing: THREE.Mesh | null = null;
    if (tr >= 4) {
      daoRing = m(gTorus(0.43, 0.02, 8, 32), 0x6ce8ac, 0, platY + 0.26, 0, 0x1e8a52);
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
    // 🔨 Soot-Stained Crumbling Masonry Smithy & Forge
    const bw = rnd(0.48, 0.54);
    const bh = rnd(0.32, 0.39) + 0.052 * tr;
    const bd = rnd(0.42, 0.48);
    const ox = rnd(-0.1, -0.05);
    const oz = -0.11;
    const rCol = tr >= 4 ? pick(WARM_ROOF_COLS) : pick(SLATE_ROOF_COLS);
    bx(bw, bh + 0.004, bd, pick([0x64625e, 0x5c5852, 0x706c64]), ox, baseY - 0.004, oz);
    addWallDamageAndRubble(mf, body, bw, bd, baseY, bh, ox, oz, 3);
    addMossAndVines(mf, body, bw, bd, baseY, bh, ox, oz, 0.9);
    const rf = addAncientRoof(mf, body, bw + 0.04, bd + 0.04, rnd(0.19, 0.24), baseY + bh, rCol, 0x3d2918, tr >= 4, ox, oz, 1.2);

    if (maybe(0.68)) {
      const wingW = 0.16;
      const wingH = bh * 0.62;
      const wingD = bd * 0.68;
      const wx = ox + bw / 2 + wingW / 2 + 0.006;
      bx(wingW, wingH + 0.004, wingD, pick(STONE_BASE_COLS), wx, baseY - 0.004, oz + 0.02);
      const shedRoof = bx(wingW + 0.036, 0.026, wingD + 0.036, pick(WARM_ROOF_COLS), wx + 0.015, baseY + wingH + 0.012, oz + 0.02);
      shedRoof.rotation.z = -0.2;
      shedRoof.rotation.x = rnd(-0.04, 0.04);
    } else {
      addCozyWallProps(mf, body, ox + bw / 2 + 0.07, baseY, oz + 0.04, 'logs', woodCol);
    }

    // Soot-darkened crooked chimney breast with chipped cap
    const chW = rnd(0.11, 0.13);
    const cx = ox + bw * 0.24;
    const cz = oz - bd / 2 - chW * 0.48;
    const totalChH = (rf.topY - baseY) + rnd(0.14, 0.22);
    const chm = bx(chW, totalChH + 0.004, chW, 0x454448, cx, baseY - 0.004, cz);
    chm.rotation.z = rnd(-0.03, 0.03);
    const cap = bx(chW + 0.024, 0.024, chW + 0.024, 0x5c5852, cx, baseY + totalChH, cz);
    cap.rotation.z = rnd(-0.06, 0.06);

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
      bx(0.024, rnd(0.16, 0.22), 0.014, 0xaab4bc, -0.02 + k * 0.055, baseY + 0.01, 0.324);
    }
    const sm = [0, 1, 2].map(() => sp(rnd(0.046, 0.064), 0xa8a8b2, cx, baseY + totalChH + 0.12, cz));
    let swordHalo: THREE.Group | null = null;
    if (tr >= 4) {
      swordHalo = grp(body, 0, rf.topY + 0.35, 0);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2;
        mkMesh(gBox(0.032, 0.3, 0.015), BRONZE_OLD, Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36, swordHalo, 0x664400, {}, mf);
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
    // 🏥 Overgrown Ancient Healer Sanctuary
    const w = rnd(0.58, 0.66);
    const h = rnd(0.36, 0.43) + 0.058 * tr;
    const d = rnd(0.44, 0.5);
    const oz = -0.05;
    const rCol = pick(MOSS_ROOF_COLS);
    bx(w, h + 0.004, d, wallCol, 0, baseY - 0.004, oz);
    addWallDamageAndRubble(mf, body, w, d, baseY, h, 0, oz, 3);
    addMossAndVines(mf, body, w, d, baseY, h, 0, oz, 1.3);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addAncientPillar(mf, body, sx * (w / 2 + 0.034), baseY, oz + sz * (d / 2 + 0.034), h, 0.022, woodCol);
      }
      addTimberWindow(mf, body, sx * rnd(0.16, 0.2), baseY + h * rnd(0.46, 0.58), oz + d / 2, 0.095, 0.12);
    }
    const r1 = addAncientRoof(mf, body, w + 0.05, d + 0.05, rnd(0.2, 0.25), baseY + h, rCol, 0x3d2918, tr >= 4, 0, oz, 1.2);

    if (tr >= 3) {
      const upperPedY = r1.topY - 0.006;
      bx(0.46, 0.032, 0.4, 0x999180, 0, upperPedY, oz);
      const upperY = upperPedY + 0.032;
      const upperH = rnd(0.19, 0.24);
      bx(0.4, upperH + 0.004, 0.34, wallCol, 0, upperY - 0.002, oz);
      addWallDamageAndRubble(mf, body, 0.4, 0.34, upperY, upperH, 0, oz, 1);
      addAncientRoof(mf, body, 0.45, 0.39, 0.18, upperY + upperH, pick(MOSS_ROOF_COLS), 0x3d2918, tr >= 4, 0, oz, 1.1);
    }

    bx(0.13, 0.2, 0.016, 0x3d2918, 0, baseY - 0.002, oz + d / 2 + 0.004);
    bx(0.15, 0.042, 0.016, 0x36b870, 0, baseY + h * 0.74, oz + d / 2 + 0.008, 0x166e3a);
    bx(0.042, 0.15, 0.022, 0x36b870, 0, baseY + h * 0.74, oz + d / 2 + 0.012, 0x166e3a);

    if (maybe(0.65)) {
      addCozyWallProps(mf, body, 0.22, baseY, 0.3, 'planter', woodCol);
    }
    m(gGourd(rnd(0.3, 0.38)), 0x5c947c, -0.22, baseY - 0.002, 0.3, 0, { roughness: 0.46 });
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
    // 🛏 Old Half-Timbered Weathered Keep / Disciple Quarters (t === 40)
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
      addWallDamageAndRubble(mf, body, curW, curD, curY, fh, ox, oz, fl === 0 ? 3 : 1);
      addMossAndVines(mf, body, curW, curD, curY, fh, ox, oz, fl === 0 ? 1.1 : 0.7);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addAncientPillar(mf, body, ox + sx * (curW / 2 + 0.03), curY, oz + sz * (curD / 2 + 0.03), fh, 0.018, woodCol);
        }
      }
      if (fl === 0) {
        const doorX = ox + rnd(-0.07, 0.07);
        const dr = bx(0.14, 0.185, 0.016, 0x3d2918, doorX, curY - 0.002, oz + curD / 2 + 0.004);
        dr.rotation.z = rnd(-0.04, 0.04);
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
      const rf = addAncientRoof(mf, body, curW + 0.04, curD + 0.04, roofH, curY + fh, roofCol, 0x47301d, tr >= 3, ox, oz, 1.15);

      if (isTop) {
        m(gCyl(0.015, 0.032, 0.11, 8), BRONZE_OLD, ox, rf.topY + 0.045, oz, 0x2a2008).rotation.z = rnd(-0.06, 0.06);
        sp(0.042, BRONZE_OLD, ox, rf.topY + 0.125, oz, 0x443008);
      } else {
        const nextW = curW * rnd(0.76, 0.84);
        const nextD = curD * rnd(0.78, 0.86);
        const deckY = rf.topY - 0.004;
        bx(nextW + 0.06, 0.035, nextD + 0.06, 0x47301d, ox, deckY, oz);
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
    addMessyClutter(mf, body, baseY, 3, 0.38, [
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
    // ⛺ Worn & Patched Field Camp
    cy(0.45, 0.04, 0x7d6b4a, 0, -0.01, 0, 0, 16);
    for (const s of [-1, 1]) {
      const tg = grp(body, s * rnd(0.22, 0.25), 0.032, rnd(-0.2, -0.15));
      tg.rotation.y = rnd(-0.18, 0.18);
      tg.rotation.z = rnd(-0.04, 0.04);
      const col = s < 0 ? pick([0x8c5024, 0x7e4620]) : pick([0x3c586e, 0x466254]);
      for (const q of [-1, 1]) {
        const p = mkMesh(gBox(0.024, 0.31, 0.4), col, q * 0.092, 0.145, 0, tg, 0, {}, mf);
        p.rotation.z = q * 0.5;
      }
      // Patch on weathered tent canvas
      mkMesh(gBox(0.03, 0.09, 0.11), 0x6b4f35, 0.092, 0.15, 0.04, tg, 0, {}, mf).rotation.z = 0.5;
      mkMesh(gCyl(0.018, 0.018, 0.44, 6), 0x3d2918, 0, 0.29, 0, tg, 0, undefined, mf).rotation.x = Math.PI / 2;
      bx(0.13, 0.028, 0.22, s < 0 ? 0x6e3226 : 0x324b64, s * 0.24, 0.03, 0.18).rotation.y = rnd(-0.12, 0.12);
    }
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * 6.283;
      sp(rnd(0.032, 0.042), pick(STONE_BASE_COLS), Math.cos(a) * 0.1, 0.046, 0.28 + Math.sin(a) * 0.1).scale.y = 0.7;
    }
    const f1 = m(gCone(0.066, 0.18, 6), 0xff7a1a, 0, 0.14, 0.28, 0xff5500);
    const f2 = m(gCone(0.034, 0.11, 6), 0xffd23a, 0, 0.12, 0.28, 0xffaa00);
    cy(0.014, rnd(0.44, 0.52), 0x3d2918, -0.39, 0.026, -0.39).rotation.z = 0.07;
    bx(0.02, 0.13, 0.17, 0x8c5024, -0.39, 0.37, -0.29);
    cy(0.014, rnd(0.44, 0.52), 0x3d2918, 0.39, 0.026, -0.39).rotation.z = -0.06;
    bx(0.02, 0.13, 0.17, 0x465d72, 0.39, 0.37, -0.29);
    root.userData.an = (_dt: number, tm: number) => {
      f1.scale.y = 0.85 + Math.sin(tm * 13) * 0.18;
      f2.scale.y = 0.9 + Math.sin(tm * 17 + 1) * 0.2;
    };
  } else if (t === 29 || t === 30) {
    cy(0.45, 0.04, 0x9b8c68, 0, -0.01, 0, 0, 16);
    for (let k = 0; k < 10; k++) {
      if (k === 3 || k === 7) continue; // Broken missing stakes
      const a = (k / 10) * 6.283;
      const st = cy(rnd(0.016, 0.022), rnd(0.06, 0.1), pick(WOOD_COLS), Math.cos(a) * 0.41, 0.028, Math.sin(a) * 0.41, 0, 6);
      st.rotation.z = rnd(-0.18, 0.18);
    }
    const dg = grp(body, rnd(-0.04, 0.04), 0.03, -0.16);
    dg.rotation.y = rnd(-0.14, 0.14);
    if (t === 29) {
      mkMesh(gCyl(0.03, 0.03, 0.5, 6), 0x543a24, 0, 0.25, 0, dg, 0, undefined, mf);
      mkMesh(gCyl(0.1, 0.1, 0.24, 8), 0xa88c4c, 0, 0.36, 0, dg, 0, undefined, mf);
      mkMesh(gBox(0.42, 0.045, 0.045), 0x543a24, 0, 0.42, 0, dg, 0, undefined, mf).rotation.z = 0.06;
      mkMesh(gSph(0.085, 10, 8), 0xa88c4c, 0, 0.57, 0, dg, 0, undefined, mf);
      for (const s of [-1, 1]) bx(0.03, 0.3, 0.03, 0x543a24, 0.3 + s * 0.1, 0.028, -0.35);
      bx(0.26, 0.03, 0.03, 0x543a24, 0.3, 0.28, -0.35);
      for (let k = 0; k < 3; k++) bx(0.022, rnd(0.22, 0.27), 0.014, 0xaab4bc, 0.23 + k * 0.07, 0.05, -0.325);
    } else {
      for (const q of [-1, 1]) {
        const leg = mkMesh(gCyl(0.015, 0.015, 0.48, 6), 0x543a24, q * 0.12, 0.22, -0.06, dg, 0, undefined, mf);
        leg.rotation.z = q * 0.25;
      }
      const d = mkMesh(gCyl(0.2, 0.2, 0.03, 16), 0xc2b9a5, 0, 0.42, 0, dg, 0, undefined, mf);
      d.rotation.x = Math.PI / 2;
      for (const [r, c, zOff] of [
        [0.15, 0x8a3224, 0.012],
        [0.1, 0xc2b9a5, 0.02],
        [0.05, 0xa87c1e, 0.028],
      ] as [number, number, number][]) {
        const ring = mkMesh(gCyl(r, r, 0.012, 16), c, 0, 0.42, zOff, dg, 0, undefined, mf);
        ring.rotation.x = Math.PI / 2;
      }
      cy(0.06, 0.16, 0x63472d, 0.32, 0.028, -0.32);
      for (let k = 0; k < 5; k++) cy(0.006, 0.2, 0x543a24, 0.29 + k * 0.015, 0.17, -0.32).rotation.z = rnd(-0.12, 0.12);
    }
    cy(0.014, rnd(0.46, 0.54), 0x3d2918, -0.34, 0.028, -0.34);
    bx(0.02, 0.14, 0.17, t === 29 ? 0x8c5024 : 0x465d72, -0.34, 0.38, -0.24);
    root.userData.an = (dt: number, tm: number) => {
      if (root.userData.hit > 0) {
        root.userData.hit -= dt;
        dg.rotation.z = Math.sin(tm * 16) * 0.1 * Math.min(1, root.userData.hit * 4);
      } else {
        dg.rotation.z *= 0.9;
      }
    };
  } else if (t === 26) {
    // 🌉 Old Weathered & Mossy Stone/Timber Bridge
    for (let k = -3; k <= 3; k++) {
      const zPos = k * 0.135;
      const archY = 0.08 + Math.cos((k / 3.5) * (Math.PI / 2)) * 0.11;
      const plank = bx(rnd(0.46, 0.52), 0.03, 0.102, pick(WOOD_COLS), rnd(-0.014, 0.014), archY, zPos);
      plank.rotation.x = -(k / 3.5) * 0.24;
      plank.rotation.y = rnd(-0.04, 0.04);
      plank.rotation.z = rnd(-0.025, 0.025);
      for (const s of [-1, 1]) {
        if (k === 1 && s === -1) continue; // Missing broken railing post
        const post = cy(0.022, rnd(0.15, 0.2), woodCol, s * 0.27, archY, zPos, 0, 8);
        post.rotation.z = rnd(-0.08, 0.08);
        if (k === -3 || k === 3) {
          sp(0.028, 0x999180, s * 0.27, archY + 0.2, zPos);
        }
      }
    }
    const archRail = m(gTorus(0.46, 0.02, 6, 18, Math.PI * 0.62), woodCol, 0.27, -0.15, 0);
    archRail.rotation.y = Math.PI / 2;
    archRail.rotation.z = Math.PI * 0.175;
    const moss = sp(0.04, pick(MOSS_COLS), -0.22, 0.2, 0.06);
    moss.scale.set(1.3, 0.45, 1.2);
  } else if (t === 31) {
    // 🔮 Ruined Ancient Five-Element Stone Altar
    const bH = 0.05;
    bx(0.86, bH + 0.01, 0.86, pick(STONE_BASE_COLS), 0, -0.01, 0);
    cy(0.42, 0.065, 0x6e6c78, 0, bH - 0.002, 0, 0, 8);
    cy(0.27, 0.04, 0x8f8c9a, 0, bH + 0.06, 0, 0, 8);
    addMossAndVines(mf, body, 0.68, 0.68, bH, 0.16, 0, 0, 1.3);
    addWallDamageAndRubble(mf, body, 0.72, 0.72, bH, 0.12, 0, 0, 4);
    const cr = m(new THREE.OctahedronGeometry(0.14, 0), 0x80e0ff, 0, 0.45, 0, 0x3aa0ff, { roughness: 0.14, clearcoat: 0.8 });
    const ring = m(gTorus(0.23, 0.016, 6, 24), BRONZE_OLD, 0, 0.45, 0, 0x443008);
    ring.rotation.x = Math.PI * 0.35;
    [0xe05050, 0x9aa0aa, 0x4aa0ff, 0x50d070, 0xf0a030].forEach((c, k) => {
      const a = (k / 5) * 6.283 + rnd(-0.08, 0.08);
      const broken = k === 1 || k === 3;
      const ph = (broken ? rnd(0.11, 0.15) : rnd(0.19, 0.26)) + 0.025 * l;
      const rad = 0.35;
      const pil = bx(rnd(0.058, 0.072), ph + 0.004, rnd(0.058, 0.072), pick(RUBBLE_COLS), Math.sin(a) * rad, bH + 0.058, Math.cos(a) * rad);
      pil.rotation.z = rnd(-0.1, 0.1);
      if (!broken) {
        sp(rnd(0.032, 0.042), c, Math.sin(a) * rad, bH + 0.06 + ph + 0.038, Math.cos(a) * rad, c);
      }
    });
    root.userData.an = (_dt: number, tm: number) => {
      cr.rotation.y = tm * 1.4;
      cr.position.y = 0.45 + Math.sin(tm * 2.2) * 0.035;
      ring.rotation.z = -tm * 1.1;
    };
  } else if (t === 32) {
    // 🧪 Old Moss-Covered Apothecary Cottage
    const bH = 0.05;
    bx(0.86, bH + 0.01, 0.86, pick(STONE_BASE_COLS), 0, -0.01, 0);
    const cw = rnd(0.5, 0.58);
    const cd = rnd(0.4, 0.46);
    const cx = -0.07;
    const cz = -0.08;
    const rCol = pick(MOSS_ROOF_COLS);
    bx(cw, hb + 0.004, cd, pick(STONE_WALL_COLS), cx, bH - 0.004, cz);
    addWallDamageAndRubble(mf, body, cw, cd, bH, hb, cx, cz, 3);
    addMossAndVines(mf, body, cw, cd, bH, hb, cx, cz, 1.2);
    for (const sx of [-1, 1]) addAncientPillar(mf, body, cx + sx * (cw / 2 + 0.03), bH, cz + cd / 2 + 0.025, hb, 0.02, woodCol);
    addAncientRoof(mf, body, cw + 0.05, cd + 0.05, rnd(0.19, 0.25), bH + hb, rCol, 0x3d2918, l >= 3, cx, cz, 1.25);
    if (maybe(0.6)) addCozyWallProps(mf, body, cx - cw / 2 - 0.06, bH, cz + 0.04, 'planter', woodCol);
    bx(0.12, 0.17, 0.016, 0x3d2918, cx, bH - 0.002, cz + cd / 2 + 0.004);
    m(gCauldron(rnd(0.54, 0.68)), 0x45403a, 0.26, bH + 0.018, 0.23, 0, { roughness: 0.45, metalness: 0.72 });
    cy(0.088, 0.02, 0x5ac46e, 0.26, bH + 0.156, 0.23, 0x227834, 10);
    addMessyClutter(mf, body, bH, 3, 0.37, [
      { x: cx, z: cz, r: 0.4 },
      { x: 0.26, z: 0.23, r: 0.18 },
    ]);
  } else if (t === 33) {
    // 📜 Crumbling Stone Archive Watchtower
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
      addWallDamageAndRubble(mf, body, w, w, topY, fh, ox, oz, k === 0 ? 3 : 1);
      addMossAndVines(mf, body, w, w, topY, fh, ox, oz, k === 0 ? 1.1 : 0.7);
      for (const sx of [-1, 1]) {
        addAncientPillar(mf, body, ox + sx * (w / 2 + 0.028), topY, oz + w / 2 + 0.028, fh, 0.017, woodCol);
      }
      const isTop = k === tiers - 1;
      const rf = addAncientRoof(mf, body, w + 0.04, w + 0.04, isTop ? 0.14 : 0.085, topY + fh, pick(SLATE_ROOF_COLS), 0x47301d, l >= 3, ox, oz, 1.15);
      if (!isTop) {
        const deckY = rf.topY - 0.004;
        const nextW = 0.54 - (k + 1) * 0.07;
        bx(nextW + 0.05, 0.03, nextW + 0.05, 0x47301d, ox, deckY, oz);
        const shift = (w - nextW) * 0.32;
        ox += rnd(-shift, shift);
        oz += rnd(-shift, shift);
        topY = deckY + 0.03;
      } else {
        topY = rf.topY;
      }
    }
    sp(0.046, BRONZE_OLD, ox, topY + 0.035, oz, 0x3a2a08);
  } else if (t === 34) {
    // 🛶 Rotting Timber Sky Pier & Weathered Wooden Sky-Caravel
    const bH = 0.055;
    bx(0.88, bH + 0.01, 0.88, woodCol, 0, -0.01, 0);
    for (const x of [-0.38, 0.38]) {
      for (const z of [-0.38, 0.38]) {
        const post = cy(rnd(0.025, 0.032), rnd(0.14, 0.24), woodCol, x, bH - 0.004, z, 0, 6);
        post.rotation.z = rnd(-0.08, 0.08);
      }
    }
    addMossAndVines(mf, body, 0.84, 0.84, 0.01, bH + 0.05, 0, 0, 1.0);
    addTorchBrazier(mf, body, 0.3, bH, 0.34, rnd(0.32, 0.38));
    addMessyClutter(mf, body, bH, 3, 0.35, [
      { x: 0.3, z: 0.34, r: 0.12 },
      { x: 0, z: 0, r: 0.2 },
    ]);

    const boat = grp(body, -0.02, 0.72, 0);
    mkMesh(gBox(0.42, 0.1, 0.22), 0x63472d, 0, 0, 0, boat, 0, { tex: 'wood' }, mf);
    mkMesh(gCone(0.11, 0.2, 4), 0x47301d, 0.31, 0.04, 0, boat, 0, { tex: 'wood' }, mf).rotation.z = -Math.PI / 2;
    mkMesh(gSph(0.04, 8, 6), BRONZE_OLD, 0.42, 0.08, 0, boat, 0x2a2008, {}, mf);
    mkMesh(gBox(0.16, 0.12, 0.16), 0xc2b9a5, -0.1, 0.11, 0, boat, 0, { tex: 'stone' }, mf);
    addAncientRoof(mf, boat, 0.2, 0.2, 0.08, 0.165, pick(SLATE_ROOF_COLS), 0x47301d, true, -0.1, 0, 0.9);
    mkMesh(gCyl(0.014, 0.016, 0.42, 6), 0x3d2918, 0.08, 0.26, 0, boat, 0, { tex: 'wood' }, mf);
    mkMesh(gBox(0.018, 0.26, 0.22), 0xd4cbb6, 0.1, 0.3, 0, boat, 0x554422, {}, mf);
    root.userData.an = (_dt: number, tm: number) => {
      boat.position.y = 0.72 + Math.sin(tm * 1.6) * 0.05;
      boat.rotation.z = Math.sin(tm * 1.1) * 0.055;
    };
  } else if (t === 0) {
    bx(0.86, 0.09, 0.86, woodCol, 0, -0.01, 0);
    for (let k = -1; k < 2; k++) {
      bx(rnd(0.6, 0.72), 0.1 + 0.08 * l + rnd(-0.02, 0.03), 0.15, l > 2 ? 0xd9b856 : pick([0x439048, 0x529c52]), rnd(-0.03, 0.03), 0.076, k * 0.26);
    }
  } else if (t === 1) {
    const h = rnd(0.26, 0.34);
    cy(0.28 + 0.04 * l, h + 0.01, pick(STONE_BASE_COLS), 0, -0.01, 0, 0, 12);
    cy(0.19 + 0.04 * l, 0.04, 0x3aa0ff, 0, h - 0.002, 0, 0x0a4a66, 12);
    addMossAndVines(mf, body, 0.56, 0.56, 0, h, 0, 0, 0.9);
  } else if (t === 3) {
    const bH = 0.06;
    const h = rnd(0.38, 0.48) + 0.11 * l;
    const w = rnd(0.62, 0.7);
    const d = rnd(0.62, 0.7);
    bx(0.84, bH + 0.01, 0.84, pick(STONE_BASE_COLS), 0, -0.01, 0);
    bx(w, h + 0.004, d, pick(STONE_WALL_COLS), 0, bH - 0.004, 0);
    addWallDamageAndRubble(mf, body, w, d, bH, h, 0, 0, 3);
    addMossAndVines(mf, body, w, d, bH, h, 0, 0, 1.1);
    addAncientRoof(mf, body, w + 0.04, d + 0.04, rnd(0.24, 0.3), bH + h, pick(WARM_ROOF_COLS), 0x3d2918, l >= 3, 0, 0, 1.2);
  } else if (t === 4) {
    const bH = 0.06;
    const w = rnd(0.58, 0.66) + 0.03 * l;
    const h = rnd(0.3, 0.38) + 0.09 * l;
    const d = rnd(0.5, 0.58);
    const rCol = pick(WARM_ROOF_COLS);
    bx(0.88, bH + 0.01, 0.88, woodCol, 0, -0.01, 0);
    bx(w, h + 0.004, d, [0x947044, 0x866138, 0x765a40, 0x6a727c][l - 1], 0, bH - 0.004, 0);
    addWallDamageAndRubble(mf, body, w, d, bH, h, 0, 0, 2);
    addMossAndVines(mf, body, w, d, bH, h, 0, 0, 0.9);
    addAncientRoof(mf, body, w + 0.04, d + 0.04, rnd(0.18, 0.24), bH + h, rCol, 0x3d2918, false, 0, 0, 1.15);
    if (maybe(0.55)) addCozyWallProps(mf, body, -w / 2 - 0.06, bH, 0.05, 'logs', woodCol);
    bx(0.22, h * 0.72, 0.016, 0x3a2410, rnd(-0.07, 0.07), bH - 0.002, d / 2 + 0.004);
  } else if (t === 2) {
    const bH = 0.06;
    const h = [0.48, 0.66, 0.82, 1.45][l - 1] * rnd(0.9, 1.12);
    const w = rnd(0.48, 0.55) + 0.03 * l;
    const d = rnd(0.46, 0.54) + 0.03 * l;
    const rCol = l >= 3 ? pick(SLATE_ROOF_COLS) : pick(WARM_ROOF_COLS);
    bx(Math.max(w + 0.2, 0.84), bH + 0.01, Math.max(d + 0.12, 0.78), l === 3 ? 0x756f62 : woodCol, 0, -0.01, 0);
    bx(w, h + 0.004, d, pick(STONE_WALL_COLS), 0, bH - 0.004, 0);
    addWallDamageAndRubble(mf, body, w, d, bH, h, 0, 0, 3);
    addMossAndVines(mf, body, w, d, bH, h, 0, 0, 1.1);
    addAncientRoof(mf, body, w, d, rnd(0.24, 0.32), bH + h, rCol, 0x47301d, l >= 3, 0, 0, 1.15);
    if (maybe(0.6)) addCozySideAwning(mf, body, w / 2, 1, bH, 0, d * 0.6, Math.min(0.32, h * 0.65), woodCol, rCol, 0.085);
    addTimberWindow(mf, body, rnd(-0.1, 0.1), bH + h * 0.55, d / 2, 0.11, 0.13);
  } else {
    const bH = 0.045;
    bx(0.84, bH + 0.01, 0.84, pick(STONE_BASE_COLS), 0, -0.01, 0);
    if (DEC.includes(t)) {
      if (t === 12) {
        body.rotation.y = rnd(0, Math.PI * 2);
        cy(0.065, rnd(0.3, 0.38), 0x543a24, 0, bH - 0.004, 0, 0, 8);
        const br = m(gCyl(0.04, 0.055, 0.28, 7), 0x543a24, 0.06, bH + 0.38, 0);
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
        cy(0.38, 0.12, 0x999180, 0, bH - 0.004, 0, 0, 16);
        cy(0.32, 0.04, 0x4fc3f7, 0, bH + 0.11, 0, 0x1a6a99, 16);
        cy(0.06, 0.3, 0xa8a08e, 0, bH + 0.15, 0);
        sp(0.075, 0xbfefff, 0, bH + 0.48, 0, 0x4488aa);
        addMossAndVines(mf, body, 0.7, 0.7, bH, 0.12, 0, 0, 0.9);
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
        addWallDamageAndRubble(mf, body, bw, bd, bH, bh, 0, 0, 2);
        addMossAndVines(mf, body, bw, bd, bH, bh, 0, 0, 0.9);
        addAncientRoof(mf, body, bw + 0.04, bd + 0.04, rnd(0.19, 0.25), bH + bh, pick(WARM_ROOF_COLS), 0x47301d, false, 0, 0, 1.15);
      }
    } else {
      const bw = rnd(0.54, 0.64);
      const bd = rnd(0.44, 0.52);
      const rCol = pick(WARM_ROOF_COLS);
      bx(bw, hb + 0.004, bd, pick(STONE_WALL_COLS), 0, bH - 0.004, 0);
      addWallDamageAndRubble(mf, body, bw, bd, bH, hb, 0, 0, 3);
      addMossAndVines(mf, body, bw, bd, bH, hb, 0, 0, 1.1);
      addAncientRoof(mf, body, bw + 0.04, bd + 0.04, rnd(0.2, 0.26), bH + hb, rCol, 0x47301d, l >= 4, 0, 0, 1.2);
      if (maybe(0.55)) addCozyWallProps(mf, body, -bw / 2 - 0.06, bH, 0.04, 'planter', woodCol);
      bx(0.14, 0.18, 0.016, 0x3d2918, rnd(-0.07, 0.07), bH - 0.002, bd / 2 + 0.004).rotation.z = rnd(-0.05, 0.05);
      addTimberWindow(mf, body, (maybe() ? 1 : -1) * rnd(0.13, 0.18), bH + hb * 0.56, bd / 2, 0.09, 0.11);
    }
  }
}

export function buildBuildingMesh(t: number, l: number): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);

  // Subtle organic yaw & aged foundation settle staying safely inside the 1.0x1.0 tile
  if (t !== 26) {
    body.rotation.y = rnd(-0.05, 0.05);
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
      const st = mkMesh(
        gCyl(rnd(0.05, 0.072), rnd(0.056, 0.08), 0.022, 7),
        pick(STONE_BASE_COLS),
        (k & 1 ? 0.045 : -0.04) + rnd(-0.025, 0.025),
        0.007,
        0.54 + k * 0.14 + rnd(-0.012, 0.012),
        g,
        0,
        { roughness: 0.9, tex: 'stone' },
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
      mkMesh(gCone(0.025, 0.07, 5), pick(MOSS_COLS), x, 0.036, z, g, 0, {}, mf);
    }
  }

  return g;
}
