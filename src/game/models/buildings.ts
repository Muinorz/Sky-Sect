import * as THREE from 'three';
import { DEC, FN } from '../constants';
import type { BedSlotMeta } from '../../types/game';
import {
  FLOOR_ZFIGHT_CLEARANCE,
  GROUND_STEP_MAT,
  SURFACE_OVERLAY_MAT,
  createLocalMatFactory,
  gAncientRoof,
  gBrokenAncientRoof,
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
import { batchStaticMeshes, markNoBatch } from '../meshBatch';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(a: T[]): T => a[(Math.random() * a.length) | 0];
const maybe = (p = 0.5) => Math.random() < p;
const dimColor = (hex: number, factor: number): number => {
  const r = Math.max(0, Math.min(255, Math.round(((hex >> 16) & 0xff) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(((hex >> 8) & 0xff) * factor)));
  const b = Math.max(0, Math.min(255, Math.round((hex & 0xff) * factor)));
  return (r << 16) | (g << 8) | b;
};

const STONE_WALL_COLS = [0xf5ecd8, 0xf0e6d2, 0xeae0ca, 0xf8f1e2];
const STONE_BASE_COLS = [0xcbc2ae, 0xbeb5a1, 0xd4cbb6, 0xb5ac98];
const WOOD_COLS = [0x6b4426, 0x5c391e, 0x784e2d, 0x4f3018];
const SLATE_ROOF_COLS = [0x3b5978, 0x334d68, 0x446688];
const WARM_ROOF_COLS = [0x9c4835, 0x8a3e2d, 0xab543f];
const JADE_ROOF_COLS = [0x2f7d5c, 0x286e50, 0x388c68];
const LEAF_COLS = [0x478d42, 0x56a14d, 0x3e7d3a, 0x62ad56];
const FLOWER_COLS = [0xffb7c5, 0xffe07a, 0xfaf6ec, 0xa8e6ff];
const WEATHER_STONE_COLS = [0x8c8474, 0x766e60, 0x615a4f, 0x9e9582];
const MOSS_COLS = [0x3d7236, 0x4b8540, 0x32602c, 0x5c964c];
const WEATHER_WOOD_COLS = [0x472a14, 0x3a2210, 0x56341a];
const CRACK_COL = 0x3b3228;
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
 * Low-poly creeping moss & lichen cushion cluster.
 */
export function addLowPolyMossCluster(
  mf: ReturnType<typeof createLocalMatFactory> | undefined,
  g: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  scale = 1
) {
  const mg = grp(g, x, y, z);
  mg.scale.setScalar(scale);
  const c1 = mkMesh(gIco(0.036, 0), pick(MOSS_COLS), 0, 0.012, 0, mg, 0, { roughness: 0.92, tex: 'none' }, mf);
  c1.scale.set(1.25, 0.48, 1.08);
  c1.rotation.y = rnd(0, 3.14);
  const c2 = mkMesh(gIco(0.024, 0), pick(MOSS_COLS), 0.026, 0.01, -0.018, mg, 0, { roughness: 0.94, tex: 'none' }, mf);
  c2.scale.set(1.05, 0.42, 1.15);
  c2.rotation.y = rnd(0, 3.14);
}

/**
 * Low-poly chipped stone rubble shards & fallen masonry chips.
 */
export function addLowPolyRubbleCluster(
  mf: ReturnType<typeof createLocalMatFactory> | undefined,
  g: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  spread = 0.055,
  count = 3
) {
  for (let k = 0; k < count; k++) {
    const ox = x + rnd(-spread, spread);
    const oz = z + rnd(-spread, spread);
    const sz = rnd(0.018, 0.034);
    const shard = mkMesh(
      k & 1 ? gDodeca(sz, 0) : gBox(sz * 1.4, sz * 0.72, sz * 1.1),
      pick(WEATHER_STONE_COLS),
      ox,
      y + sz * 0.34,
      oz,
      g,
      0,
      { roughness: 0.9, flatShading: true, tex: 'stone', ...GROUND_STEP_MAT },
      mf
    );
    shard.rotation.set(rnd(-0.35, 0.35), rnd(0, 3.14), rnd(-0.35, 0.35));
    shard.scale.set(rnd(0.85, 1.3), rnd(0.55, 0.95), rnd(0.8, 1.25));
  }
}

/**
 * Builds a low-poly masonry/plaster wall with a dark recessed structural core and real 3D broken/missing
 * outer shell segments, jagged brick teeth, exposed timber lath ribs, and deep corner/mid-wall breaches.
 */
function addBrokenWall(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  wallCol: number,
  ox = 0,
  baseY = 0,
  oz = 0,
  wear = 0.72
) {
  const wg = grp(g, ox, baseY, oz);
  const shell = Math.min(0.036, Math.min(w, d) * 0.14);
  const cw = Math.max(0.058, w - shell * 2 - 0.002);
  const cd = Math.max(0.058, d - shell * 2 - 0.002);
  const fullH = h + 0.002;
  const frontFullH = h + 0.001;

  // Inner dark stone/interior shadow core revealed wherever outer wall plaster breaks away
  mkMesh(
    gBox(cw, Math.max(0.05, h - 0.016), cd),
    0x221a14,
    0,
    (h - 0.016) * 0.5 - 0.002,
    0,
    wg,
    0,
    { roughness: 0.96, tex: 'none' },
    mf
  );
  // Top cap under eaves (recessed slightly below side/front walls to avoid top-edge coplanar shimmer)
  mkMesh(gBox(cw, 0.012, cd), wallCol, 0, h - 0.009, 0, wg, 0, { roughness: 0.9 }, mf);

  const sxBreach: -1 | 1 = maybe() ? 1 : -1;
  const wallBox = (bw: number, bh: number, bd: number, col: number, x: number, yBottom: number, z: number) => {
    if (bw <= 0.004 || bh <= 0.004 || bd <= 0.004) return;
    mkMesh(gBox(bw, bh, bd), col, x, yBottom + bh * 0.5, z, wg, 0, { roughness: 0.9 }, mf);
  };

  // Helper to populate a broken wall void with exposed timber laths, stepped brick teeth & fallen shards
  const populateBreachCavity = (
    x: number,
    yStart: number,
    yEnd: number,
    z: number,
    axis: 'x' | 'z',
    dirSign: -1 | 1,
    span: number
  ) => {
    const gapH = yEnd - yStart;
    if (gapH < 0.04) return;
    // Exposed wooden lath studs inside the broken plaster cavity
    const studCount = gapH >= 0.11 ? 2 : 1;
    for (let i = 0; i < studCount; i++) {
      const off = studCount === 1 ? 0 : (i === 0 ? -0.26 : 0.24) * span;
      const sxPos = axis === 'x' ? x - dirSign * (shell * 0.55) : x + off;
      const szPos = axis === 'z' ? z - dirSign * (shell * 0.55) : z + off;
      const stud = mkMesh(
        gBox(axis === 'x' ? 0.014 : 0.02, gapH * 0.92, axis === 'z' ? 0.014 : 0.02),
        pick(WEATHER_WOOD_COLS),
        sxPos,
        yStart + gapH * 0.46,
        szPos,
        wg,
        0,
        { roughness: 0.94, tex: 'wood' },
        mf
      );
      stud.rotation[axis === 'x' ? 'x' : 'z'] = rnd(-0.08, 0.08);
    }
    // Jagged stepped stone/brick teeth jutting out along the broken edge
    const teeth = 3;
    for (let k = 0; k < teeth; k++) {
      const ty = yStart + gapH * (0.12 + k * 0.3);
      const tOff = (k - 1) * span * 0.28 + rnd(-0.01, 0.01);
      const tx = axis === 'x' ? x - dirSign * (shell * 0.35) : x + tOff;
      const tz = axis === 'z' ? z - dirSign * (shell * 0.35) : z + tOff;
      const tooth = mkMesh(
        gBox(
          axis === 'x' ? shell * 0.72 : Math.min(0.055, span * 0.46),
          0.026,
          axis === 'z' ? shell * 0.72 : Math.min(0.055, span * 0.46)
        ),
        pick(WEATHER_STONE_COLS),
        tx,
        ty,
        tz,
        wg,
        0,
        { roughness: 0.92, flatShading: true, tex: 'stone' },
        mf
      );
      tooth.rotation.y = rnd(-0.14, 0.14);
    }
    // Fallen rubble right underneath the broken wall section
    const rx = axis === 'x' ? x + dirSign * 0.024 : x;
    const rz = axis === 'z' ? z + dirSign * 0.024 : z;
    addLowPolyRubbleCluster(mf, wg, rx, -0.004, rz, 0.045, wear >= 0.72 ? 3 : 2);
  };

  // 1. Left & Right outer slabs (span full depth d)
  for (const sx of [-1, 1] as const) {
    const slabX = sx * (w * 0.5 - shell * 0.5);
    const isPrimary = sx === sxBreach;
    if (wear >= 0.52 || (isPrimary && wear >= 0.36)) {
      // Split side slab into 3 Z segments: back, mid, front
      const backD = d * 0.33;
      const midD = d * 0.34;
      const frontD = d - backD - midD;
      const backZ = -d * 0.5 + backD * 0.5;
      const midZ = -d * 0.5 + backD + midD * 0.5;
      const frontZ = d * 0.5 - frontD * 0.5;

      // Back segment intact
      wallBox(shell, fullH, backD, wallCol, slabX, -0.004, backZ);

      if (isPrimary) {
        // Primary side: front corner caved in above stub + stepped upper lintel remnant on some walls
        wallBox(shell, fullH, midD, wallCol, slabX, -0.004, midZ);
        const stubH = h * (wear >= 0.68 ? rnd(0.28, 0.44) : rnd(0.56, 0.72));
        wallBox(shell, stubH + 0.004, frontD, wallCol, slabX, -0.004, frontZ);
        populateBreachCavity(slabX, stubH, h - 0.02, frontZ, 'x', sx, frontD);
      } else {
        // Opposite side: mid-wall breach cavity (leaves front corner intact, breaks middle wall)
        wallBox(shell, fullH, frontD, wallCol, slabX, -0.004, frontZ);
        if (wear >= 0.6) {
          const midStubH = h * rnd(0.32, 0.5);
          const hasTopRem = maybe(0.55);
          const topRemH = hasTopRem ? h * 0.14 : 0;
          wallBox(shell, midStubH + 0.004, midD, wallCol, slabX, -0.004, midZ);
          if (hasTopRem) {
            wallBox(shell, topRemH, midD * 0.75, wallCol, slabX, h - topRemH, midZ);
          }
          populateBreachCavity(slabX, midStubH, h - (hasTopRem ? topRemH : 0.02), midZ, 'x', sx, midD);
        } else {
          wallBox(shell, fullH, midD, wallCol, slabX, -0.004, midZ);
        }
      }
    } else {
      wallBox(shell, fullH, d, wallCol, slabX, -0.004, 0);
    }
  }

  // 2. Front (+Z) & Back (-Z) outer slabs (span cw inside side slabs, stepped 0.001 lower in height)
  for (const sz of [-1, 1] as const) {
    const slabZ = sz * (d * 0.5 - shell * 0.5);
    if (sz === 1) {
      // Front face: keep central ±0.37*w window/door zone intact, crack/break outer corner on sxBreach side
      const safeHalf = Math.min(cw * 0.49, w * 0.37);
      const wingW = Math.max(0, cw * 0.5 - safeHalf);
      if (wingW > 0.012 && wear >= 0.5) {
        const crackGap = wear >= 0.65 ? 0.011 : 0.006;
        // Intact opposite wing + center
        const mainSpan = cw - wingW - crackGap;
        const mainCenterX = -sxBreach * ((wingW + crackGap) * 0.5);
        wallBox(mainSpan, frontFullH, shell, wallCol, mainCenterX, -0.004, slabZ);

        // Breached front corner wing (meets broken primary side-corner!)
        const wingX = sxBreach * (cw * 0.5 - wingW * 0.5);
        const stubH = h * (wear >= 0.68 ? rnd(0.28, 0.45) : rnd(0.52, 0.68));
        wallBox(wingW, stubH + 0.004, shell, wallCol, wingX, -0.004, slabZ);
        populateBreachCavity(wingX, stubH, h - 0.015, slabZ, 'z', 1, Math.max(wingW, 0.06));
      } else {
        wallBox(cw, frontFullH, shell, wallCol, 0, -0.004, slabZ);
      }
    } else {
      // Back face: large structural split/breach when worn
      if (wear >= 0.54) {
        const leftW = cw * 0.34;
        const midW = cw * 0.34;
        const rightW = cw - leftW - midW;
        const midX = -cw * 0.5 + leftW + midW * 0.5;
        wallBox(leftW, frontFullH, shell, wallCol, -cw * 0.5 + leftW * 0.5, -0.004, slabZ);
        wallBox(rightW, frontFullH, shell, wallCol, cw * 0.5 - rightW * 0.5, -0.004, slabZ);
        const backStubH = h * rnd(0.32, 0.54);
        wallBox(midW, backStubH + 0.004, shell, wallCol, midX, -0.004, slabZ);
        populateBreachCavity(midX, backStubH, h - 0.02, slabZ, 'z', -1, midW);
      } else {
        wallBox(cw, frontFullH, shell, wallCol, 0, -0.004, slabZ);
      }
    }
  }
}

/**
 * Builds a low-poly rectangular foundation plinth or terrace dais that is physically split by deep
 * 3D crack trenches, chipped/missing stepped corner masonry, sunken tilted edge slabs & dark soil core.
 */
function addBrokenPlinth(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  col: number,
  ox = 0,
  baseY = 0,
  oz = 0,
  wear = 0.72,
  isWood = false
) {
  const pg = grp(g, ox, baseY, oz);
  const darkCoreCol = isWood ? 0x2a1c10 : 0x271f17;
  const edgeMatCol = isWood ? pick(WEATHER_WOOD_COLS) : pick(WEATHER_STONE_COLS);

  // Recessed dark inner sub-foundation core kept strictly inside perimeter rim & below top slab so it never Z-fights
  const coreRim = Math.min(0.11, Math.min(w, d) * 0.14);
  const coreH = Math.max(0.008, h * 0.60);
  mkMesh(
    gBox(Math.max(0.02, w - coreRim * 2 - 0.02), coreH, Math.max(0.02, d - coreRim * 2 - 0.02)),
    darkCoreCol,
    0,
    coreH * 0.5 + 0.001,
    0,
    pg,
    0,
    { roughness: 0.96, tex: 'none' },
    mf
  );

  if (isWood) {
    // Timber deck built of individual planks where several edge boards are snapped shorter or tilted
    const plankCount = Math.max(4, Math.round(d / 0.14));
    const plankD = d / plankCount;
    for (let i = 0; i < plankCount; i++) {
      const pz = -d * 0.5 + plankD * (i + 0.5);
      const isBroken = wear >= 0.45 && (i === 0 || i === plankCount - 1 || maybe(0.32));
      const trimW = isBroken ? w * rnd(0.76, 0.9) : w;
      const shiftX = isBroken ? (maybe() ? -1 : 1) * (w - trimW) * 0.5 : 0;
      const pMesh = mkMesh(
        gBox(trimW - 0.008, Math.max(0.008, h - 0.004), Math.max(0.012, plankD - 0.012)),
        i % 3 === 0 ? pick(WEATHER_WOOD_COLS) : col,
        shiftX,
        h * 0.5 + (i & 1 ? 0.001 : 0),
        pz,
        pg,
        0,
        { roughness: 0.88, tex: 'wood' },
        mf
      );
      if (isBroken) {
        pMesh.rotation.z = rnd(-0.018, 0.018);
        pMesh.rotation.y = rnd(-0.022, 0.022);
      }
    }
    return;
  }

  // Central solid inner slab: strictly clear of darkCore top & capped at <= h - 0.003 so stacked tiers never intersect
  const rim = Math.min(0.11, Math.min(w, d) * 0.14);
  const innerW = Math.max(0.02, w - rim * 2 - 0.01);
  const innerD = Math.max(0.02, d - rim * 2 - 0.01);
  const gap = wear >= 0.5 ? 0.012 : 0.006;
  const halfInnerW = Math.max(0.01, (innerW - gap) * 0.5);
  const innerH = Math.max(0.008, h - 0.011);
  for (const sx of [-1, 1] as const) {
    const isTilted = wear >= 0.6 && sx > 0;
    const slab = mkMesh(
      gBox(halfInnerW, innerH, innerD),
      col,
      sx * (halfInnerW * 0.5 + gap * 0.5),
      innerH * 0.5 + (isTilted ? 0.006 : 0.007),
      0,
      pg,
      0,
      { roughness: 0.88, tex: 'stone' },
      mf
    );
    if (isTilted) {
      slab.rotation.z = -0.004;
    }
  }

  // Perimeter stone curb blocks (front/back & left/right + 4 corners) capped strictly at h (never protruding above tier top)
  const brokenCornerA = maybe() ? 0 : 1;
  const brokenCornerB = maybe() ? 2 : 3;
  const corners: [number, number][] = [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ];
  const cornerH = h;
  for (let idx = 0; idx < 4; idx++) {
    const [sx, sz] = corners[idx];
    const cx = sx * (w * 0.5 - rim * 0.5);
    const cz = sz * (d * 0.5 - rim * 0.5);
    const isBroken = wear >= 0.45 && (idx === brokenCornerA || idx === brokenCornerB || maybe(0.35));
    if (isBroken) {
      const stubH = h * rnd(0.38, 0.62);
      const stub = mkMesh(
        gBox(rim * 0.8, stubH, rim * 0.8),
        edgeMatCol,
        cx - sx * (rim * 0.08),
        stubH * 0.5 + 0.001,
        cz - sz * (rim * 0.08),
        pg,
        0,
        { roughness: 0.92, flatShading: true, tex: 'stone' },
        mf
      );
      stub.rotation.set(rnd(-0.05, 0.05), rnd(-0.18, 0.18), rnd(-0.05, 0.05));
      addLowPolyRubbleCluster(mf, pg, cx + sx * 0.015, 0.006, cz + sz * 0.015, 0.032, 2);
      if (maybe(0.65)) addLowPolyMossCluster(mf, pg, cx, stubH, cz, 0.72);
    } else {
      const blk = mkMesh(gBox(rim - 0.006, cornerH, rim - 0.006), col, cx, cornerH * 0.5, cz, pg, 0, { roughness: 0.88, tex: 'stone' }, mf);
      blk.rotation.y = rnd(-0.04, 0.04);
    }
  }

  // Front/Back & Left/Right edge masonry runs split into uneven stone slabs with distinct micro-heights (<= h - 0.001)
  for (const sz of [-1, 1] as const) {
    const ez = sz * (d * 0.5 - rim * 0.5);
    const segs = 3;
    const segW = innerW / segs;
    for (let k = 0; k < segs; k++) {
      const ex = -innerW * 0.5 + segW * (k + 0.5);
      const isChipped = wear >= 0.5 && k === 1 && maybe(0.6);
      const sh = isChipped ? h * rnd(0.64, 0.8) : Math.max(0.012, h - (k === 1 ? 0.004 : 0.002));
      const edge = mkMesh(
        gBox(Math.max(0.01, segW - 0.014), sh, Math.max(0.01, rim - 0.008)),
        isChipped ? edgeMatCol : col,
        ex,
        sh * 0.5,
        ez,
        pg,
        0,
        { roughness: 0.9, tex: 'stone' },
        mf
      );
      if (isChipped) edge.rotation.x = sz * rnd(0.025, 0.06);
    }
  }
  for (const sx of [-1, 1] as const) {
    const ex = sx * (w * 0.5 - rim * 0.5);
    const segs = 3;
    const segD = innerD / segs;
    for (let k = 0; k < segs; k++) {
      const ez = -innerD * 0.5 + segD * (k + 0.5);
      const isChipped = wear >= 0.5 && k === 1 && maybe(0.65);
      const sh = isChipped ? h * rnd(0.62, 0.8) : Math.max(0.012, h - (k === 1 ? 0.005 : 0.003));
      const edge = mkMesh(
        gBox(Math.max(0.01, rim - 0.008), sh, Math.max(0.01, segD - 0.014)),
        isChipped ? edgeMatCol : col,
        ex,
        sh * 0.5,
        ez,
        pg,
        0,
        { roughness: 0.9, tex: 'stone' },
        mf
      );
      if (isChipped) edge.rotation.z = -sx * rnd(0.025, 0.06);
    }
  }
}

/**
 * Clean non-overlapping low-poly stone stair step:
 * riser ends strictly below tread bottom (+0.003 clearance) so slight tread tilts never slice
 * through the riser face and create diagonal Z-fighting bands.
 */
function addWeatheredStairStep(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  col: number,
  ox = 0,
  baseY = 0,
  oz = 0,
  wear = 0.78
) {
  const sg = grp(g, ox, baseY, oz);
  const treadH = Math.min(0.02, h * 0.42);
  const riserGap = 0.003;
  const riserH = Math.max(0.01, h - treadH - riserGap);
  // Solid recessed riser block kept strictly below tread lowest corner
  mkMesh(
    gBox(Math.max(0.04, w - 0.028), riserH, Math.max(0.03, d - 0.018)),
    0x6e6658,
    0,
    riserH * 0.5,
    0,
    sg,
    0,
    { roughness: 0.94, tex: 'stone', ...GROUND_STEP_MAT },
    mf
  );
  // Two split tread slabs seated cleanly above riser top with zero grazing face intersection
  const splitGap = wear >= 0.5 ? 0.012 : 0.006;
  const halfW = (w - splitGap) * 0.5;
  for (const sx of [-1, 1] as const) {
    const isWornSide = wear >= 0.5 && sx > 0;
    const slabW = isWornSide ? halfW * 0.92 : halfW;
    const slabH = isWornSide ? treadH - 0.002 : treadH;
    const slabY = riserH + riserGap + slabH * 0.5 + (isWornSide ? 0.001 : 0);
    const slab = mkMesh(
      gBox(slabW, slabH, d),
      isWornSide ? pick(WEATHER_STONE_COLS) : col,
      sx * (halfW * 0.5 + splitGap * 0.5),
      slabY,
      0,
      sg,
      0,
      { roughness: 0.88, tex: 'stone', ...GROUND_STEP_MAT },
      mf
    );
    if (isWornSide) {
      slab.rotation.z = -0.007;
      slab.rotation.x = 0.006;
    }
  }
  if (wear >= 0.6) {
    addLowPolyRubbleCluster(mf, sg, w * 0.46, 0, d * 0.42, 0.024, 2);
  }
}

/**
 * Builds a low-poly circular/polygonal stone dais with cracked radial fissures and chipped/broken rim blocks.
 */
function addBrokenCylPlinth(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  r: number,
  h: number,
  col: number,
  ox = 0,
  baseY = 0,
  oz = 0,
  wear = 0.72,
  segs = 8
) {
  const pg = grp(g, ox, baseY, oz);
  const rimThick = r * 0.22;
  const innerTopR = Math.max(0.04, r - rimThick - 0.012);
  const innerBotR = Math.max(0.04, r - rimThick - 0.006);
  const centerH = Math.max(0.01, h - 0.006);
  // Dark sub-stone core + recessed central stone platform cleanly inside outer rim wedges
  mkMesh(gCyl(r * 0.82, r * 0.84, Math.max(0.01, h * 0.64), segs), 0x271f17, 0, h * 0.32 + 0.001, 0, pg, 0, { roughness: 0.96, tex: 'none' }, mf);
  mkMesh(gCyl(innerTopR, innerBotR, centerH, segs), col, 0, centerH * 0.5 + 0.002, 0, pg, 0, { roughness: 0.88, tex: 'stone' }, mf);

  // Segmented outer stone rim wedges around circumference — 2-3 segments broken lower or missing
  const arcLen = (Math.PI * 2 * r * 0.84) / segs;
  for (let k = 0; k < segs; k++) {
    const a = (k / segs) * Math.PI * 2;
    const isBroken = wear >= 0.45 && (k % 3 === 0 || maybe(0.3));
    const segH = isBroken ? h * rnd(0.42, 0.68) : h;
    const blk = mkMesh(
      gBox(rimThick, segH, arcLen * 0.84),
      isBroken ? pick(WEATHER_STONE_COLS) : col,
      Math.cos(a) * (r - rimThick * 0.5),
      segH * 0.5,
      Math.sin(a) * (r - rimThick * 0.5),
      pg,
      0,
      { roughness: 0.9, flatShading: true, tex: 'stone' },
      mf
    );
    blk.rotation.y = -a + (isBroken ? rnd(-0.08, 0.08) : 0);
    if (isBroken) {
      blk.rotation.z = rnd(-0.05, 0.05);
      if (maybe(0.65)) {
        addLowPolyRubbleCluster(mf, pg, Math.cos(a) * (r + 0.02), 0, Math.sin(a) * (r + 0.02), 0.03, 2);
      }
    }
  }

  // Deep radial surface cracks across the central disc with polygonOffset clearance
  if (wear >= 0.4) {
    for (let k = 0; k < 2; k++) {
      const crk = mkMesh(
        gBox(innerTopR * 1.15, 0.006, 0.013),
        0x1d1610,
        rnd(-innerTopR * 0.2, innerTopR * 0.2),
        centerH + 0.002 + FLOOR_ZFIGHT_CLEARANCE * 0.5,
        rnd(-innerTopR * 0.2, innerTopR * 0.2),
        pg,
        0,
        { roughness: 0.96, tex: 'none', ...SURFACE_OVERLAY_MAT },
        mf
      );
      crk.rotation.y = rnd(0, Math.PI);
    }
  }
}

/**
 * Low-poly weathered details on walled buildings: chipped plinth blocks, cracked plaster/stone patches,
 * deep zig-zag wall fissures, crooked repair planks & climbing faceted moss/vines.
 */
function addWallWeathering(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  baseY: number,
  ox = 0,
  oz = 0,
  wear = 0.8
) {
  const wg = grp(g, ox, 0, oz);
  const hw = w * 0.5;
  const hd = d * 0.5;

  // Helper: multi-segment 3D zig-zag crack fissure + peeled plaster edge bricks
  const addZigZagCrack = (cx: number, cy: number, cz: number, normalAxis: 'x' | 'z', normalDir: -1 | 1, crackH: number) => {
    const segs = 3;
    const segLen = crackH / segs;
    for (let s = 0; s < segs; s++) {
      const sy = cy + (s - 1) * (segLen * 0.78);
      const zig = (s % 2 === 0 ? 1 : -1) * 0.011;
      const sx = normalAxis === 'x' ? cx + normalDir * 0.003 : cx + zig;
      const sz = normalAxis === 'z' ? cz + normalDir * 0.003 : cz + zig;
      const crk = mkMesh(
        gBox(normalAxis === 'x' ? 0.007 : 0.014, segLen * 1.15, normalAxis === 'z' ? 0.007 : 0.014),
        0x1d1610,
        sx,
        sy,
        sz,
        wg,
        0,
        { roughness: 0.96, tex: 'none' },
        mf
      );
      const tilt = (s % 2 === 0 ? 1 : -1) * rnd(0.32, 0.58);
      if (normalAxis === 'x') crk.rotation.x = tilt;
      else crk.rotation.z = tilt;

      // Chipped plaster / exposed brick tooth right beside the fissure
      if (s === 1 && wear >= 0.45) {
        const brick = mkMesh(
          gBox(
            normalAxis === 'x' ? 0.009 : 0.044,
            0.026,
            normalAxis === 'z' ? 0.009 : 0.044
          ),
          pick(WEATHER_STONE_COLS),
          sx + (normalAxis === 'z' ? 0.024 : normalDir * 0.002),
          sy + 0.01,
          sz + (normalAxis === 'x' ? 0.024 : normalDir * 0.002),
          wg,
          0,
          { roughness: 0.92, tex: 'stone' },
          mf
        );
        brick.rotation[normalAxis === 'x' ? 'x' : 'z'] = rnd(-0.18, 0.18);
      }
    }
  };

  // 1. Chipped plinth corners & fallen stone rubble shards
  const cornerCount = wear >= 0.7 ? 4 : 2;
  const corners: [number, number][] = [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ];
  for (let i = 0; i < cornerCount; i++) {
    const [sx, sz] = corners[(i + (Math.random() < 0.5 ? 0 : 1)) % 4];
    const cx = sx * (hw + 0.025);
    const cz = sz * (hd + 0.025);
    addLowPolyRubbleCluster(mf, wg, cx, baseY - 0.01, cz, 0.04, wear >= 0.75 ? 3 : 2);
    if (maybe(0.65 + wear * 0.25)) {
      addLowPolyMossCluster(mf, wg, cx - sx * 0.02, baseY - 0.004, cz - sz * 0.015, 0.8 + wear * 0.35);
    }
    const chip = mkMesh(
      gBox(0.055, 0.042, 0.052),
      pick(WEATHER_STONE_COLS),
      sx * (hw - 0.012),
      baseY + 0.016,
      sz * (hd - 0.012),
      wg,
      0,
      { roughness: 0.9, flatShading: true, tex: 'stone' },
      mf
    );
    chip.rotation.y = rnd(-0.22, 0.22);
    chip.rotation.z = sx * rnd(0.04, 0.14);
  }

  // 2. Exposed masonry / weathered plaster patches & zig-zag side wall cracks
  const patchSides: (-1 | 1)[] = wear >= 0.5 ? [-1, 1] : [maybe() ? -1 : 1];
  for (const sx of patchSides) {
    const px = sx * (hw + 0.005);
    const py = baseY + h * rnd(0.28, 0.64);
    const pz = rnd(-hd * 0.36, hd * 0.36);
    const brick1 = mkMesh(
      gBox(0.008, 0.046, 0.088),
      pick(WEATHER_STONE_COLS),
      px,
      py,
      pz,
      wg,
      0,
      { roughness: 0.92, tex: 'stone' },
      mf
    );
    brick1.rotation.x = rnd(-0.08, 0.08);
    mkMesh(
      gBox(0.007, 0.032, 0.054),
      pick(WEATHER_STONE_COLS),
      px + sx * 0.001,
      py + 0.036,
      pz + 0.018,
      wg,
      0,
      { roughness: 0.92, tex: 'stone' },
      mf
    );
    addZigZagCrack(px, py - 0.015, pz - 0.045, 'x', sx, Math.min(0.18, h * 0.48));
  }

  // Front/back zig-zag cracks & exposed masonry chunks
  if (wear >= 0.36) {
    for (const sz of [-1, 1] as const) {
      const fz = sz * (hd + 0.005);
      const fx = sz > 0 ? pick([-hw * 0.68, hw * 0.68]) : rnd(-hw * 0.42, hw * 0.42);
      const fy = baseY + h * rnd(0.28, 0.66);
      addZigZagCrack(fx, fy, fz, 'z', sz, Math.min(0.16, h * 0.42));
      if (wear >= 0.65) {
        mkMesh(
          gBox(0.074, 0.038, 0.008),
          pick(WEATHER_STONE_COLS),
          fx + (fx > 0 ? -0.022 : 0.022),
          baseY + 0.034,
          fz,
          wg,
          0,
          { roughness: 0.92, tex: 'stone' },
          mf
        );
      }
    }
  }

  // 3. Climbing low-poly vine & moss tendrils on wall corner
  if (wear >= 0.52) {
    const vx = (maybe() ? -1 : 1) * (hw + 0.008);
    const vz = -hd * rnd(0.25, 0.75);
    const steps = wear >= 0.8 ? 4 : 3;
    for (let s = 0; s < steps; s++) {
      const leaf = mkMesh(
        gIco(0.026 - s * 0.003, 0),
        pick(MOSS_COLS),
        vx,
        baseY + 0.04 + s * (h * 0.16),
        vz + Math.sin(s * 1.4) * 0.028,
        wg,
        0,
        { roughness: 0.9, tex: 'none' },
        mf
      );
      leaf.scale.set(0.55, 1.1, 1.25);
    }
  }

  // 4. Crooked aged timber repair board nailed over damaged wall
  if (wear >= 0.7) {
    const side = maybe() ? -1 : 1;
    const plank = mkMesh(
      gBox(0.012, 0.032, Math.min(0.18, d * 0.42)),
      pick(WEATHER_WOOD_COLS),
      side * (hw + 0.005),
      baseY + h * 0.38,
      rnd(-hd * 0.2, hd * 0.2),
      wg,
      0,
      { roughness: 0.92, tex: 'wood' },
      mf
    );
    plank.rotation.x = rnd(-0.26, 0.26);
  }
}

/**
 * Low-poly weathering for open platforms, training grounds, shrines, piers & farms.
 */
function addPlinthWeathering(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  w: number,
  d: number,
  baseY: number,
  ox = 0,
  oz = 0,
  wear = 0.75,
  isWood = false,
  skipCenterCracks = false
) {
  const pg = grp(g, ox, 0, oz);
  const hw = w * 0.46;
  const hd = d * 0.46;
  const pts: [number, number][] = [
    [-hw, hd],
    [hw, hd],
    [-hw, -hd],
    [hw, -hd],
  ];
  for (let i = 0; i < pts.length; i++) {
    if (i > 1 && wear < 0.65) continue;
    const [px, pz] = pts[i];
    if (isWood) {
      const spl = mkMesh(
        gBox(0.09, 0.014, 0.032),
        pick(WEATHER_WOOD_COLS),
        px * 0.88,
        baseY + 0.004,
        pz * 0.88,
        pg,
        0,
        { roughness: 0.92, tex: 'wood' },
        mf
      );
      spl.rotation.y = rnd(-0.4, 0.4);
      spl.rotation.z = rnd(-0.08, 0.08);
    } else {
      addLowPolyRubbleCluster(mf, pg, px, baseY - 0.006, pz, 0.04, wear >= 0.75 ? 3 : 2);
    }
    if (maybe(0.7)) {
      addLowPolyMossCluster(mf, pg, px * 0.92, baseY, pz * 0.92, 0.75 + wear * 0.3);
    }
  }
  if (!skipCenterCracks && wear >= 0.4) {
    const shardCols = [0x3b5978, 0x8a3e2d, 0x4c5864];
    for (let k = 0; k < 2; k++) {
      const shard = mkMesh(
        gBox(rnd(0.036, 0.056), 0.009, rnd(0.028, 0.044)),
        pick(shardCols),
        rnd(-hw * 0.72, hw * 0.72),
        baseY + 0.005,
        k === 0 ? hd * 0.84 : -hd * 0.84,
        pg,
        0,
        { roughness: 0.78, tex: 'roof', ...GROUND_STEP_MAT },
        mf
      );
      shard.rotation.y = rnd(0, 3.14);
      shard.rotation.z = rnd(-0.08, 0.08);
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
 * Faceted low-poly double-panel timber door with recessed dark interior void, warped jamb/lintel,
 * ajar/unsealed crooked leaves, and broken missing plank slats when weathered.
 */
function addTimberDoor(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  x: number,
  baseY: number,
  z: number,
  w = 0.14,
  h = 0.2,
  gold = false,
  wear = 0.72
) {
  const dg = grp(g, x, baseY, z);
  const brokenSide: -1 | 1 = maybe() ? 1 : -1;

  // Dark doorway void behind the leaves so ajar gaps and broken planks clearly show inside shadow
  mkMesh(gBox(w * 0.94, h - 0.004, 0.018), 0x15100c, 0, h * 0.5 + 0.006, -0.004, dg, 0, { roughness: 0.98, tex: 'none' }, mf);

  // Threshold step (chipped corner when weathered)
  mkMesh(gBox(w + 0.05, 0.018, 0.045), 0xd4cbb6, 0, 0.008, 0.015, dg, 0, { tex: 'stone' }, mf);
  if (wear >= 0.52) {
    const stepChip = mkMesh(
      gBox(0.034, 0.018, 0.028),
      pick(WEATHER_STONE_COLS),
      brokenSide * (w * 0.45),
      0.009,
      0.038,
      dg,
      0,
      { roughness: 0.92, tex: 'stone' },
      mf
    );
    stepChip.rotation.y = rnd(-0.4, 0.4);
  }

  // Side jamb posts (one jamb tilts slightly when worn)
  for (const s of [-1, 1] as const) {
    const jamb = mkMesh(
      gBox(0.018, h + 0.016, 0.026),
      0x4f3018,
      s * (w / 2 + 0.006),
      h / 2 + 0.008,
      0.006,
      dg,
      0,
      { tex: 'wood' },
      mf
    );
    if (wear >= 0.62 && s === brokenSide) {
      jamb.rotation.z = s * rnd(0.035, 0.075);
    }
  }

  // Lintel beam (warped/tilted on worn doors)
  const lintel = mkMesh(
    gBox(w + 0.036, 0.024, 0.03),
    gold ? GOLD_TRIM : 0x4f3018,
    0,
    h + 0.016,
    0.008,
    dg,
    gold ? 0x443008 : 0,
    {},
    mf
  );
  if (wear >= 0.5) {
    lintel.rotation.z = -brokenSide * (0.025 + wear * 0.045);
  }

  // Hinged twin wooden leaves from outer frame edges so they sit visibly unsealed/ajar & sagging
  const leafW = w * 0.46;
  const leafH = h - 0.01;
  for (const s of [-1, 1] as const) {
    const isBrokenLeaf = s === brokenSide && wear >= 0.55;
    const hinge = grp(dg, s * (w * 0.47), 0.006, 0.006);
    const leafCenterX = -s * (leafW * 0.5);

    if (wear >= 0.35) {
      if (isBrokenLeaf) {
        // Broken leaf swung crookedly ajar and sagging off its top hinge
        hinge.rotation.y = s * rnd(0.42, 0.72);
        hinge.rotation.z = s * rnd(0.11, 0.19);
        hinge.rotation.x = rnd(-0.07, 0.06);
      } else {
        // Other leaf also fails to close flush: ajar gap & slight twist
        hinge.rotation.y = s * rnd(0.18, 0.34);
        hinge.rotation.z = s * rnd(0.025, 0.06);
      }
    }

    if (isBrokenLeaf) {
      // Split broken door leaf into jagged uneven plank slats with a missing upper/mid plank hole
      const slatW = leafW * 0.44;
      // Outer hinge-side plank (mostly intact, splintered top)
      mkMesh(
        gBox(slatW, leafH * 0.9, 0.014),
        0x6b4426,
        leafCenterX + s * (leafW * 0.25),
        leafH * 0.45,
        0,
        hinge,
        0,
        { tex: 'wood' },
        mf
      );
      // Inner plank broken off halfway, exposing dark interior gap above it
      const brokenPlankH = leafH * rnd(0.42, 0.58);
      mkMesh(
        gBox(slatW * 0.92, brokenPlankH, 0.014),
        pick(WEATHER_WOOD_COLS),
        leafCenterX - s * (leafW * 0.23),
        brokenPlankH * 0.5,
        0.001,
        hinge,
        0,
        { tex: 'wood' },
        mf
      );
      // Crooked cross-batten brace hanging askew across the splintered leaf
      const brace = mkMesh(
        gBox(leafW * 0.94, 0.018, 0.012),
        0x4f3018,
        leafCenterX,
        leafH * 0.36,
        0.01,
        hinge,
        0,
        { tex: 'wood' },
        mf
      );
      brace.rotation.z = s * rnd(0.22, 0.42);
      // Crooked brass knocker clinging to lower plank
      mkMesh(gOcta(0.01, 0), GOLD_TRIM, leafCenterX - s * (leafW * 0.2), leafH * 0.32, 0.014, hinge, 0x553d08, {}, mf);
    } else {
      mkMesh(gBox(leafW, leafH, 0.014), 0x6b4426, leafCenterX, leafH * 0.5, 0, hinge, 0, { tex: 'wood' }, mf);
      mkMesh(
        gBox(w * 0.34, h * 0.36, 0.008),
        0x56341b,
        leafCenterX,
        h * 0.68 - 0.006,
        0.008,
        hinge,
        0,
        { tex: 'wood' },
        mf
      );
      mkMesh(
        gOcta(0.011, 0),
        GOLD_TRIM,
        leafCenterX - s * (leafW * 0.32),
        h * 0.48 - 0.006,
        0.013,
        hinge,
        0x553d08,
        {},
        mf
      );
    }
  }

  // Fallen broken wooden door plank shard on the stone threshold when heavily worn
  if (wear >= 0.58) {
    const shard = mkMesh(
      gBox(w * 0.38, 0.011, 0.028),
      pick(WEATHER_WOOD_COLS),
      brokenSide * (w * 0.16),
      0.019,
      0.048,
      dg,
      0,
      { roughness: 0.92, tex: 'wood' },
      mf
    );
    shard.rotation.y = rnd(-0.65, 0.65);
    shard.rotation.z = rnd(-0.08, 0.08);
  }

  if (gold) {
    const plaque = mkMesh(gBox(w * 0.72, 0.032, 0.02), 0x264466, 0, h + 0.046, 0.012, dg, 0, { tex: 'wood' }, mf);
    const plaqueTrim = mkMesh(gBox(w * 0.56, 0.016, 0.008), GOLD_TRIM, 0, h + 0.046, 0.022, dg, 0x664400, {}, mf);
    if (wear >= 0.5) {
      plaque.rotation.z = brokenSide * 0.03;
      plaqueTrim.rotation.z = brokenSide * 0.03;
    }
  }
}

/**
 * Weathered lean-to shed roof built from individual aged planks/shingles over exposed timber purlins
 * and rafters, with real 3D broken-through holes, sagging snapped plank stubs, a notched rotted eave,
 * crooked repair battens, water-leak stains, and creeping moss.
 */
function addBrokenShedRoof(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  w: number,
  d: number,
  thick: number,
  x: number,
  y: number,
  z: number,
  tiltX: number,
  tiltZ: number,
  col: number,
  beamCol: number,
  texKind: 'wood' | 'roof' = 'wood'
): void {
  const rg = grp(g, x, y, z);
  rg.rotation.set(tiltX, 0, tiltZ);

  const variant = (Math.random() * 4) | 0;
  const hd = d * 0.5;
  const plankCount = w >= 0.54 ? 6 : 4;
  const pitch = w / plankCount;
  const plankW = pitch - 0.011;

  // Exposed dark cross-purlins directly beneath the planks (visible through every roof hole)
  const purlinH = 0.016;
  const purlinD = 0.018;
  const purlinY = -thick * 0.5 - purlinH * 0.5 - 0.002;
  const rafterCol = pick(WEATHER_WOOD_COLS);
  for (const [idx, zFrac] of [
    [0, -0.38],
    [1, 0.0],
    [2, 0.38],
  ] as const) {
    const purlin = mkMesh(
      gBox(w - 0.05, purlinH, purlinD),
      idx === 1 ? rafterCol : beamCol,
      0,
      purlinY - (idx === 1 ? 0.002 : 0),
      d * zFrac,
      rg,
      0,
      { roughness: 0.94, tex: 'wood' },
      mf
    );
    if (idx === 1) {
      purlin.rotation.z = variant % 2 === 0 ? 0.024 : -0.024;
    }
  }

  // Longitudinal rafters seated strictly below purlins (zero coplanar intersection)
  const rafterH = 0.014;
  const rafterY = purlinY - purlinH * 0.5 - rafterH * 0.5 - 0.002;
  const rafterCount = plankCount >= 6 ? 3 : 2;
  const rafterSpan = w - 0.14;
  for (let i = 0; i < rafterCount; i++) {
    const rx = (i / (rafterCount - 1) - 0.5) * rafterSpan;
    const rafter = mkMesh(
      gBox(0.016, rafterH, d - 0.07),
      rafterCol,
      rx,
      rafterY,
      0,
      rg,
      0,
      { roughness: 0.94, tex: 'wood' },
      mf
    );
    if (i === (variant % rafterCount)) {
      rafter.rotation.x = 0.022;
      rafter.position.y -= 0.003;
    }
  }

  // Guaranteed staggered jagged hole pair + 1 rotted/notched eave edge plank per shed
  const layouts6: { holeA: number; holeB: number; notch: number; notchEnd: -1 | 1; shift: number }[] = [
    { holeA: 1, holeB: 2, notch: 5, notchEnd: 1, shift: -0.04 },
    { holeA: 3, holeB: 4, notch: 0, notchEnd: -1, shift: 0.04 },
    { holeA: 2, holeB: 3, notch: 0, notchEnd: 1, shift: -0.03 },
    { holeA: 4, holeB: 3, notch: 5, notchEnd: -1, shift: 0.03 },
  ];
  const layouts4: { holeA: number; holeB: number; notch: number; notchEnd: -1 | 1; shift: number }[] = [
    { holeA: 1, holeB: 2, notch: 3, notchEnd: 1, shift: -0.03 },
    { holeA: 2, holeB: 1, notch: 0, notchEnd: -1, shift: 0.03 },
    { holeA: 1, holeB: 2, notch: 0, notchEnd: 1, shift: 0.02 },
    { holeA: 2, holeB: 1, notch: 3, notchEnd: -1, shift: -0.02 },
  ];
  const layout = (plankCount >= 6 ? layouts6 : layouts4)[variant];
  const skewIdx = (layout.holeA + 2) % plankCount;
  const shardPalette = texKind === 'roof' ? WEATHER_STONE_COLS : WEATHER_WOOD_COLS;

  const plankOpts: MatOpts = { roughness: texKind === 'roof' ? 0.84 : 0.92, tex: texKind };
  const addPlankSeg = (
    px: number,
    zMin: number,
    zMax: number,
    segCol: number,
    sagY = 0,
    rx = 0,
    ry = 0,
    rz = 0,
    wScale = 1
  ) => {
    const len = zMax - zMin;
    if (len < 0.045) return;
    const pm = mkMesh(
      gBox(plankW * wScale, thick, len),
      segCol,
      px,
      sagY,
      (zMin + zMax) * 0.5,
      rg,
      0,
      plankOpts,
      mf
    );
    pm.rotation.set(rx, ry, rz);
  };

  for (let k = 0; k < plankCount; k++) {
    const px = -w * 0.5 + pitch * (k + 0.5);
    const shade = k % 3 === 0 ? dimColor(col, 0.86) : k % 3 === 1 ? col : dimColor(col, 0.94);

    if (k === layout.holeA || k === layout.holeB) {
      const isPrimary = k === layout.holeA;
      const centerZ = d * (layout.shift + (isPrimary ? 0.0 : -0.06));
      const gapHalf = d * (isPrimary ? rnd(0.19, 0.24) : rnd(0.11, 0.16));
      const zGapStart = Math.max(-hd + d * 0.14, centerZ - gapHalf);
      const zGapEnd = Math.min(hd - d * 0.14, centerZ + gapHalf);
      const rotCol = isPrimary ? dimColor(col, 0.72) : pick(shardPalette);

      // Back stub: broken front tip tilts slightly downward into the hole
      addPlankSeg(
        px,
        -hd,
        zGapStart,
        isPrimary ? rotCol : shade,
        -0.004,
        rnd(0.06, 0.105),
        rnd(-0.025, 0.025),
        rnd(-0.025, 0.025),
        0.95
      );
      // Front stub: broken back tip tilts slightly downward into the hole
      addPlankSeg(
        px,
        zGapEnd,
        hd,
        isPrimary ? shade : rotCol,
        -0.005,
        -rnd(0.065, 0.11),
        rnd(-0.025, 0.025),
        rnd(-0.03, 0.03),
        0.93
      );

      // Jagged splintered stub clinging to the broken edge of the primary hole
      if (isPrimary) {
        const splinter = mkMesh(
          gBox(plankW * 0.34, thick * 0.55, d * 0.12),
          pick(shardPalette),
          px + (k < plankCount / 2 ? -1 : 1) * (plankW * 0.24),
          -thick * 0.28,
          zGapStart + d * 0.04,
          rg,
          0,
          plankOpts,
          mf
        );
        splinter.rotation.set(0.28, rnd(-0.18, 0.18), rnd(-0.14, 0.14));
      }
      continue;
    }

    if (k === layout.notch) {
      // Rotted-off eave corner bite exposing the purlin end underneath
      const bite = d * rnd(0.21, 0.28);
      const zMin = layout.notchEnd < 0 ? -hd + bite : -hd;
      const zMax = layout.notchEnd > 0 ? hd - bite : hd;
      addPlankSeg(
        px,
        zMin,
        zMax,
        dimColor(col, 0.8),
        -0.002,
        layout.notchEnd * 0.025,
        rnd(-0.02, 0.02),
        (k === 0 ? -1 : 1) * 0.035,
        0.96
      );
      continue;
    }

    if (k === skewIdx) {
      addPlankSeg(px, -hd + 0.008, hd - 0.006, dimColor(col, 0.82), 0.002, rnd(-0.015, 0.018), rnd(-0.028, 0.028), rnd(-0.035, 0.035), 0.98);
      continue;
    }

    addPlankSeg(px, -hd, hd, shade, k & 1 ? 0.001 : -0.001, 0, rnd(-0.012, 0.012), 0, 1);
  }

  // Split weathered cross-batten strip along the upper back edge (leaves a broken gap in the middle)
  const battenY = thick * 0.5 + 0.006;
  const battenL = mkMesh(
    gBox(w * 0.34, 0.011, 0.022),
    beamCol,
    -w * 0.28,
    battenY,
    -hd + 0.032,
    rg,
    0,
    { roughness: 0.94, tex: 'wood' },
    mf
  );
  battenL.rotation.y = variant % 2 === 0 ? 0.04 : -0.03;
  const battenR = mkMesh(
    gBox(w * 0.28, 0.011, 0.02),
    rafterCol,
    w * 0.26,
    battenY,
    -hd + 0.036,
    rg,
    0,
    { roughness: 0.94, tex: 'wood' },
    mf
  );
  battenR.rotation.y = variant % 2 === 0 ? -0.08 : 0.07;

  // Loose crooked plank/shingle shard & dark water-leak rot stain beside the broken hole
  const holeX = -w * 0.5 + pitch * (layout.holeA + 0.5);
  const shard = mkMesh(
    gBox(plankW * 0.58, 0.008, Math.min(0.095, d * 0.16)),
    pick(shardPalette),
    holeX + (layout.holeA < plankCount / 2 ? -pitch * 0.55 : pitch * 0.55),
    thick * 0.5 + 0.005,
    d * (layout.shift - 0.2),
    rg,
    0,
    plankOpts,
    mf
  );
  shard.rotation.set(0.06, variant % 2 === 0 ? 0.42 : -0.38, -0.08);

  const leak = mkMesh(
    gBox(plankW * 0.52, 0.004, Math.min(0.11, d * 0.2)),
    0x231c15,
    holeX,
    thick * 0.5 + 0.002,
    hd - d * 0.12,
    rg,
    0,
    { roughness: 0.96, tex: 'none', ...SURFACE_OVERLAY_MAT },
    mf
  );
  leak.rotation.y = rnd(-0.08, 0.08);

  // Creeping moss clusters clinging to intact damp planks along upper/opposite edge
  const mossIdxA = layout.notch === 0 ? plankCount - 1 : 0;
  const mossX1 = -w * 0.5 + pitch * (mossIdxA + 0.5);
  addLowPolyMossCluster(mf, rg, mossX1, thick * 0.5 - 0.002, -hd + d * 0.18, 0.62);
  addLowPolyMossCluster(
    mf,
    rg,
    holeX + (layout.holeB > layout.holeA ? pitch : -pitch),
    thick * 0.5 - 0.002,
    d * (layout.shift + 0.26),
    0.48
  );
}

/**
 * Faceted low-poly tree (grounded stump + cut face + multi-branch angular canopy) & spirit crystal outcrop.
 */
export function buildResourceNode(t: number): THREE.Group {
  const g = new THREE.Group();
  const mf = createLocalMatFactory();
  const darkWood = 0x4a2d17;
  const weatheredShedRoof = pick([0x6b4530, 0x5c3c2a, 0x4b535e]);
  const shedRoofTex: 'wood' | 'roof' = weatheredShedRoof === 0x4b535e ? 'roof' : 'wood';
  g.rotation.y = rnd(0, Math.PI * 2);

  if (t === 1) {
    // 🪨 โรงผลิตหินเก่า (Old Weathered Stone Quarry & Cutter Shed)
    addBrokenPlinth(mf, g, 0.68, 0.052, 0.64, 0x7b7365, 0, -0.002, 0, 0.88, false);
    for (const [px, pz, ph] of [
      [-0.27, -0.24, 0.43],
      [0.27, -0.24, 0.43],
      [-0.27, 0.24, 0.34],
      [0.27, 0.24, 0.34],
    ] as [number, number, number][]) {
      addAncientPillar(mf, g, px, 0.048, pz, ph, 0.021, darkWood, 0.86);
    }
    addBrokenShedRoof(mf, g, 0.64, 0.58, 0.024, 0, 0.448, 0, 0.185, -0.028, weatheredShedRoof, darkWood, shedRoofTex);
    // Wooden hoist beam + stone cutting table & chisel
    mkMesh(gBox(0.56, 0.022, 0.024), darkWood, 0, 0.41, -0.23, g, 0, { roughness: 0.92, tex: 'wood' }, mf);
    mkMesh(gBox(0.24, 0.11, 0.18), 0x676054, -0.1, 0.105, -0.04, g, 0, { roughness: 0.94, flatShading: true, tex: 'stone' }, mf);
    mkMesh(gBox(0.024, 0.16, 0.024), 0x8e969e, -0.1, 0.23, -0.04, g, 0, { roughness: 0.6, metalness: 0.45 }, mf).rotation.z = 0.32;
    mkMesh(gCyl(0.008, 0.008, 0.14, 5), 0x3b2413, 0.02, 0.17, 0.05, g, 0, { roughness: 0.9, tex: 'wood' }, mf).rotation.z = 1.3;

    // Quarried stone & crystal output stack (shrinks when harvested)
    const stockGrp = grp(g, 0.14, 0.05, 0.06);
    mkMesh(gBox(0.18, 0.02, 0.18), pick(WEATHER_WOOD_COLS), 0, 0.01, 0, stockGrp, 0, { roughness: 0.92, tex: 'wood' }, mf);
    const b1 = mkMesh(gDodeca(0.09, 0), 0x767063, -0.03, 0.085, 0.01, stockGrp, 0, { roughness: 0.92, flatShading: true, tex: 'stone' }, mf);
    b1.scale.set(1.15, 0.78, 1.0);
    mkMesh(gBox(0.09, 0.075, 0.09), 0x8a8375, 0.05, 0.058, -0.03, stockGrp, 0, { roughness: 0.9, flatShading: true, tex: 'stone' }, mf);
    mkMesh(gCone(0.036, 0.13, 5), 0x5cc8e0, -0.02, 0.165, 0.01, stockGrp, 0x156886, { roughness: 0.22, metalness: 0.22 }, mf).rotation.z = 0.22;

    addLowPolyMossCluster(mf, g, -0.25, 0.05, 0.23, 0.85);
    addLowPolyRubbleCluster(mf, g, 0.24, 0, -0.24, 0.05, 3);
    const fallenShard = mkMesh(gBox(0.095, 0.01, 0.048), dimColor(weatheredShedRoof, 0.78), -0.18, 0.056, 0.26, g, 0, { roughness: 0.92, tex: shedRoofTex }, mf);
    fallenShard.rotation.set(0.05, 0.62, -0.08);
    markNoBatch(stockGrp);
    batchStaticMeshes(stockGrp);
    g.userData.factory = { stockGrp };
  } else if (t === 3) {
    // 🟤 โรงผลิตดินเก่า (Old Clay Pit & Brick Molding Shed)
    addBrokenPlinth(mf, g, 0.68, 0.046, 0.62, 0x624227, 0, -0.002, 0, 0.9, true);
    for (const [px, pz, ph] of [
      [-0.26, -0.22, 0.4],
      [0.26, -0.22, 0.4],
      [-0.26, 0.22, 0.31],
      [0.26, 0.22, 0.31],
    ] as [number, number, number][]) {
      addAncientPillar(mf, g, px, 0.044, pz, ph, 0.02, darkWood, 0.88);
    }
    addBrokenShedRoof(mf, g, 0.62, 0.56, 0.024, 0, 0.414, 0, 0.2, 0.028, 0x6d5034, darkWood, 'wood');
    // Mud trough + wooden brick mold bench
    mkMesh(gBox(0.24, 0.075, 0.17), 0x4f331d, -0.11, 0.082, -0.05, g, 0, { roughness: 0.94, tex: 'wood' }, mf);
    mkMesh(gBox(0.2, 0.02, 0.13), 0x7f5531, -0.11, 0.115, -0.05, g, 0, { roughness: 0.95, tex: 'none' }, mf);
    // Leaning rusty shovel
    const shv = mkMesh(gCyl(0.011, 0.013, 0.24, 5), 0x5c391e, 0.22, 0.16, -0.16, g, 0, { roughness: 0.9, tex: 'wood' }, mf);
    shv.rotation.z = -0.24;

    // Clay sacks & sun-dried mud mound stock (shrinks when harvested)
    const stockGrp = grp(g, 0.12, 0.045, 0.08);
    const mud = mkMesh(gDodeca(0.11, 0), 0x7b522e, -0.03, 0.06, 0.02, stockGrp, 0, { roughness: 0.95, flatShading: true }, mf);
    mud.scale.set(1.15, 0.65, 1.0);
    const sack = mkMesh(gCyl(0.042, 0.048, 0.11, 6), 0xb89660, 0.07, 0.055, -0.03, stockGrp, 0, { roughness: 0.92 }, mf);
    sack.rotation.z = 0.1;
    mkMesh(gBox(0.08, 0.035, 0.048), 0x9c5b3b, -0.06, 0.02, -0.07, stockGrp, 0, { roughness: 0.9 }, mf);
    mkMesh(gBox(0.08, 0.035, 0.048), 0x8f5032, -0.05, 0.055, -0.07, stockGrp, 0, { roughness: 0.9 }, mf);

    addLowPolyMossCluster(mf, g, -0.24, 0.045, 0.2, 0.8);
    addLowPolyRubbleCluster(mf, g, 0.22, 0, 0.21, 0.045, 2);
    const fallenShard = mkMesh(gBox(0.09, 0.01, 0.044), 0x563e27, 0.04, 0.051, -0.23, g, 0, { roughness: 0.94, tex: 'wood' }, mf);
    fallenShard.rotation.set(-0.04, -0.54, 0.07);
    markNoBatch(stockGrp);
    batchStaticMeshes(stockGrp);
    g.userData.factory = { stockGrp };
  } else if (t === 4) {
    // 💧 โรงผลิตน้ำเก่า (Old Waterworks & Wooden Waterwheel Shed)
    const wellWear = 0.86;
    addBrokenPlinth(mf, g, 0.68, 0.052, 0.64, 0x8a8270, 0, -0.002, 0, wellWear, false);
    // Stone catch basin with azure water
    mkMesh(gBox(0.38, 0.085, 0.34), 0x6f685a, -0.09, 0.09, -0.06, g, 0, { roughness: 0.92, flatShading: true, tex: 'stone' }, mf);
    const pool = mkMesh(gBox(0.3, 0.04, 0.26), 0x35b8e8, -0.09, 0.12, -0.06, g, 0x106a94, { roughness: 0.16, metalness: 0.16, clearcoat: 0.8 }, mf);
    pool.receiveShadow = false;
    // Bamboo aqueduct chute + timber A-frame trestle
    const chute = mkMesh(gBox(0.32, 0.032, 0.072), 0x6b7c3e, -0.08, 0.29, -0.08, g, 0, { roughness: 0.86, tex: 'wood' }, mf);
    chute.rotation.z = -0.22;
    for (const sx of [-0.24, 0.08]) {
      addAncientPillar(mf, g, sx, 0.05, -0.22, 0.36, 0.02, darkWood, wellWear);
      addAncientPillar(mf, g, sx, 0.05, 0.12, 0.32, 0.02, darkWood, wellWear);
    }
    addBrokenShedRoof(mf, g, 0.42, 0.42, 0.022, -0.08, 0.405, -0.05, 0.12, -0.022, 0x33495c, darkWood, 'roof');

    // Rustic rotating wooden waterwheel on side
    const wheel = grp(g, 0.12, 0.21, -0.05);
    const rim = mkMesh(gTorus(0.115, 0.015, 4, 8), 0x5c391e, 0, 0, 0, wheel, 0, { roughness: 0.92, tex: 'wood' }, mf);
    rim.rotation.y = Math.PI / 2;
    for (let k = 0; k < 4; k++) {
      const sp = mkMesh(gBox(0.018, 0.22, 0.026), 0x4a2d17, 0, 0, 0, wheel, 0, { roughness: 0.92, tex: 'wood' }, mf);
      sp.rotation.x = (k / 4) * Math.PI;
    }

    // Stored water barrels & jars (shrinks when harvested)
    const stockGrp = grp(g, 0.18, 0.05, 0.16);
    const barrel = mkMesh(gCyl(0.058, 0.052, 0.125, 7), 0x6b4426, -0.03, 0.062, 0, stockGrp, 0, { roughness: 0.9, tex: 'wood' }, mf);
    barrel.rotation.z = 0.05;
    mkMesh(gCyl(0.05, 0.05, 0.012, 7), 0x42bce8, -0.032, 0.126, 0, stockGrp, 0x157ca6, { roughness: 0.18 }, mf);
    mkMesh(gCyl(0.04, 0.034, 0.088, 6), 0x355c7d, 0.065, 0.044, -0.04, stockGrp, 0x0e2840, { roughness: 0.55 }, mf);

    addLowPolyMossCluster(mf, g, -0.24, 0.05, 0.21, 0.72);
    const fallenShard = mkMesh(gBox(0.072, 0.009, 0.046), 0x293b4a, -0.06, 0.056, 0.24, g, 0, { roughness: 0.88, tex: 'roof' }, mf);
    fallenShard.rotation.set(0.04, 0.48, 0.06);
    markNoBatch(stockGrp, wheel);
    batchStaticMeshes(stockGrp);
    batchStaticMeshes(wheel);
    g.userData.factory = { stockGrp, wheel };
  } else {
    // 🪵 โรงผลิตไม้เก่า (Old Weathered Sawmill & Timber Shed)
    addBrokenPlinth(mf, g, 0.68, 0.048, 0.62, 0x6d5840, 0, -0.002, 0, 0.88, true);
    for (const [px, pz, ph] of [
      [-0.26, -0.22, 0.42],
      [0.26, -0.22, 0.42],
      [-0.26, 0.22, 0.33],
      [0.26, 0.22, 0.33],
    ] as [number, number, number][]) {
      addAncientPillar(mf, g, px, 0.046, pz, ph, 0.021, darkWood, 0.86);
    }
    addBrokenShedRoof(mf, g, 0.64, 0.56, 0.024, 0, 0.436, 0, 0.2, 0.022, weatheredShedRoof, darkWood, shedRoofTex);

    // Sawhorse workbench & tarnished iron saw blade
    mkMesh(gBox(0.32, 0.03, 0.16), 0x6e4726, -0.09, 0.165, -0.04, g, 0, { roughness: 0.92, tex: 'wood' }, mf);
    for (const lx of [-0.21, 0.03]) {
      mkMesh(gBox(0.028, 0.13, 0.13), darkWood, lx, 0.1, -0.04, g, 0, { roughness: 0.92, tex: 'wood' }, mf);
    }
    const sawBlade = mkMesh(gCyl(0.078, 0.078, 0.012, 8), 0x9aa4ae, -0.08, 0.2, -0.04, g, 0, { roughness: 0.45, metalness: 0.65 }, mf);
    sawBlade.rotation.z = Math.PI / 2;

    // Cut timber logs & planks output stack (shrinks when harvested)
    const stockGrp = grp(g, 0.15, 0.048, 0.08);
    for (const [ox, oy, oz] of [
      [0, 0.035, 0],
      [-0.075, 0.035, 0.02],
      [-0.038, 0.095, 0.01],
    ] as [number, number, number][]) {
      const log = mkMesh(gCyl(0.038, 0.04, 0.22, 6), 0x6e4726, ox, oy, oz, stockGrp, 0, { roughness: 0.92, tex: 'wood' }, mf);
      log.rotation.x = Math.PI / 2;
      const core = mkMesh(gCyl(0.028, 0.028, 0.226, 6), 0xd8b882, ox, oy, oz, stockGrp, 0, { roughness: 0.86, tex: 'none' }, mf);
      core.rotation.x = Math.PI / 2;
    }

    addLowPolyMossCluster(mf, g, -0.25, 0.048, 0.2, 0.78);
    addLowPolyRubbleCluster(mf, g, 0.23, 0, -0.22, 0.04, 2);
    const fallenShard = mkMesh(gBox(0.092, 0.01, 0.046), dimColor(weatheredShedRoof, 0.78), -0.14, 0.053, 0.24, g, 0, { roughness: 0.92, tex: shedRoofTex }, mf);
    fallenShard.rotation.set(0.04, -0.66, 0.06);
    markNoBatch(stockGrp);
    batchStaticMeshes(stockGrp);
    g.userData.factory = { stockGrp };
  }
  markSolidCasters(g);
  batchStaticMeshes(g);
  return g;
}

/**
 * Stylized low-poly ancient weathered ground stockpile for wood (0), stone (1), dirt (3), water (4), and herbs/grain (2).
 */
export function buildResourcePileMesh(t: number): THREE.Group {
  const g = new THREE.Group();
  const mf = createLocalMatFactory();
  const layers: THREE.Object3D[] = [];

  if (t === 0) {
    // Stacked aged timber logs on dark weathered sleeper beams
    for (const sz of [-0.11, 0.11]) {
      mkMesh(gBox(0.28, 0.022, 0.036), 0x3b2413, 0, 0.011, sz, g, 0, { roughness: 0.92, tex: 'wood' }, mf);
    }
    const logSlots: [number, number, number, number][] = [
      [-0.088, 0.06, 0, 0x5c391e],
      [0, 0.06, 0.01, 0x6b4426],
      [0.088, 0.06, -0.01, 0x4f3018],
      [-0.044, 0.132, 0.008, 0x613c20],
      [0.044, 0.132, -0.006, 0x54331a],
      [0, 0.204, 0, 0x6e4728],
    ];
    for (const [lx, ly, lz, bark] of logSlots) {
      const logGrp = grp(g, lx, ly, lz);
      const cyl = mkMesh(gCyl(0.042, 0.044, 0.34, 6), bark, 0, 0, 0, logGrp, 0, { roughness: 0.9, tex: 'wood' }, mf);
      cyl.rotation.x = Math.PI / 2;
      const cap = mkMesh(gCyl(0.031, 0.031, 0.348, 6), 0xc7a570, 0, 0, 0, logGrp, 0, { roughness: 0.84, tex: 'none' }, mf);
      cap.rotation.x = Math.PI / 2;
      layers.push(logGrp);
    }
    const strap = mkMesh(gBox(0.24, 0.016, 0.026), 0x9c7b40, 0, 0.105, 0, g, 0, { roughness: 0.88 }, mf);
    layers.push(strap);
  } else if (t === 1) {
    // Weathered mossy spirit-stone boulder heap with crystal shards
    mkMesh(gCyl(0.24, 0.27, 0.02, 7), 0x5d574c, 0, 0.01, 0, g, 0, { roughness: 0.94, tex: 'stone' }, mf);
    const rockSpecs: [number, number, number, number, number, [number, number, number]][] = [
      [-0.08, 0.09, 0.05, 0.13, 0x767063, [1.15, 0.78, 1.0]],
      [0.1, 0.085, 0.04, 0.115, 0x635d52, [1.05, 0.82, 0.95]],
      [0.0, 0.09, -0.09, 0.12, 0x827b6d, [1.1, 0.8, 1.05]],
      [-0.02, 0.17, 0.0, 0.115, 0x6e685c, [1.05, 0.85, 0.95]],
      [0.05, 0.22, -0.02, 0.082, 0x888174, [1.0, 0.85, 1.0]],
    ];
    for (const [rx, ry, rz, rad, col, sc] of rockSpecs) {
      const r = mkMesh(gDodeca(rad, 0), col, rx, ry, rz, g, 0, { roughness: 0.92, metalness: 0.04, flatShading: true, tex: 'stone' }, mf);
      r.scale.set(sc[0], sc[1], sc[2]);
      r.rotation.set(rx * 2.1, rz * 3.1, ry * 1.4);
      layers.push(r);
    }
    const c1 = mkMesh(
      gCone(0.036, 0.135, 5),
      0x5cc8e0,
      -0.06,
      0.21,
      0.03,
      g,
      0x156886,
      { roughness: 0.2, metalness: 0.2, clearcoat: 0.7 },
      mf
    );
    c1.rotation.z = 0.28;
    const c2 = mkMesh(
      gCone(0.026, 0.1, 5),
      0x8de0f0,
      0.06,
      0.2,
      0.02,
      g,
      0x1a7492,
      { roughness: 0.2, metalness: 0.2, clearcoat: 0.7 },
      mf
    );
    c2.rotation.z = -0.24;
    layers.push(c1, c2);
  } else if (t === 3) {
    // Weathered timber earth bin & patched burlap soil sacks
    mkMesh(gBox(0.38, 0.04, 0.36), 0x4a2d17, 0, 0.02, 0, g, 0, { roughness: 0.92, tex: 'wood' }, mf);
    for (const sx of [-0.18, 0.18]) {
      const side = mkMesh(gBox(0.026, 0.1, 0.34), 0x5c391e, sx, 0.06, 0, g, 0, { roughness: 0.9, tex: 'wood' }, mf);
      if (sx > 0) side.rotation.z = -0.06;
    }
    const dirtCore = mkMesh(gDodeca(0.16, 0), 0x704b2a, 0, 0.1, 0, g, 0, { roughness: 0.95, flatShading: true }, mf);
    dirtCore.scale.set(1.15, 0.65, 1.05);
    layers.push(dirtCore);
    const sacks: [number, number, number][] = [
      [-0.08, 0.12, 0.06],
      [0.08, 0.12, -0.05],
      [0.0, 0.21, 0.0],
    ];
    for (const [sx, sy, sz] of sacks) {
      const sack = grp(g, sx, sy, sz);
      mkMesh(gCyl(0.055, 0.075, 0.12, 6), 0x9c7d4e, 0, 0, 0, sack, 0, { roughness: 0.94 }, mf);
      mkMesh(gCone(0.042, 0.045, 6), 0xa88a5a, 0, 0.072, 0, sack, 0, { roughness: 0.94 }, mf);
      layers.push(sack);
    }
  } else if (t === 4) {
    // Weathered wooden water stand with worn cedar buckets & earthenware water jars
    mkMesh(gBox(0.4, 0.03, 0.34), 0x4f3018, 0, 0.015, 0, g, 0, { roughness: 0.92, tex: 'wood' }, mf);
    const specs: [number, number, number, boolean][] = [
      [-0.095, 0.03, 0.06, false],
      [0.095, 0.03, 0.06, false],
      [0.0, 0.03, -0.08, true],
      [0.0, 0.16, 0.04, false],
    ];
    for (const [bx, by, bz, isJar] of specs) {
      const item = grp(g, bx, by, bz);
      if (isJar) {
        mkMesh(gCyl(0.055, 0.085, 0.16, 7), 0x355c7d, 0, 0.08, 0, item, 0x0e2840, { roughness: 0.48 }, mf);
        mkMesh(gCyl(0.062, 0.048, 0.036, 7), 0x3f6c91, 0, 0.162, 0, item, 0x103050, { roughness: 0.42 }, mf);
        mkMesh(gCyl(0.046, 0.046, 0.014, 7), 0x42bce8, 0, 0.182, 0, item, 0x157ca6, { roughness: 0.18 }, mf);
      } else {
        mkMesh(gCyl(0.075, 0.06, 0.115, 7), 0x7a5029, 0, 0.058, 0, item, 0, { roughness: 0.88, tex: 'wood' }, mf);
        mkMesh(gCyl(0.078, 0.078, 0.016, 7), 0x3d434a, 0, 0.082, 0, item, 0, { roughness: 0.6 }, mf);
        mkMesh(gCyl(0.064, 0.064, 0.016, 7), 0x42bce8, 0, 0.118, 0, item, 0x157ca6, { roughness: 0.16 }, mf);
      }
      layers.push(item);
    }
  } else {
    // Woven bamboo harvest basket with golden grain / spirit herbs
    mkMesh(gCyl(0.16, 0.12, 0.15, 8), 0x9c7036, 0, 0.075, 0, g, 0, { roughness: 0.9, tex: 'wood' }, mf);
    mkMesh(gCyl(0.168, 0.162, 0.024, 8), 0x6b471e, 0, 0.148, 0, g, 0, { roughness: 0.9, tex: 'wood' }, mf);
    const mound = mkMesh(gIco(0.14, 0), 0xd8b14c, 0, 0.155, 0, g, 0x5c420c, { roughness: 0.78 }, mf);
    mound.scale.set(1.0, 0.58, 1.0);
    const leaf = mkMesh(gIco(0.075, 0), 0x569648, 0.05, 0.19, 0.04, g, 0, { roughness: 0.86 }, mf);
    leaf.scale.set(1.1, 0.6, 1.1);
    layers.push(mound, leaf);
  }

  g.userData.layers = layers;
  return g;
}

/**
 * Crisp square low-poly Xianxia lantern post with weathered leaning stone base & tilted cap.
 */
function addLanternPost(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  h: number,
  wear = 0.7
) {
  const tg = grp(g, x, y, z);
  const baseBlk = mkMesh(gBox(0.076, 0.044, 0.076), pick(STONE_BASE_COLS), 0, 0.022, 0, tg, 0, { tex: 'stone', ...GROUND_STEP_MAT }, mf);
  if (wear >= 0.45) {
    baseBlk.rotation.y = rnd(-0.18, 0.18);
    tg.rotation.z = rnd(-0.045, 0.045);
    tg.rotation.x = rnd(-0.035, 0.035);
  }
  mkMesh(gCyl(0.016, 0.02, h, 4), 0x5c391e, 0, 0.042 + h / 2, 0, tg, 0, { tex: 'wood' }, mf).rotation.y = Math.PI / 4;
  mkMesh(gBox(0.072, 0.016, 0.072), GOLD_TRIM, 0, 0.042 + h + 0.008, 0, tg, 0x553d08, {}, mf);
  mkMesh(gBox(0.048, 0.054, 0.048), 0xffcf6e, 0, 0.042 + h + 0.042, 0, tg, 0xff9a20, { roughness: 0.25 }, mf);
  const roofCap = mkMesh(gCone(0.06, 0.04, 4), 0x3b5978, 0, 0.042 + h + 0.082, 0, tg, 0, { tex: 'roof' }, mf);
  roofCap.rotation.y = Math.PI / 4;
  if (wear >= 0.5) roofCap.rotation.z = rnd(-0.1, 0.1);
  mkMesh(gOcta(0.014, 0), GOLD_TRIM, 0, 0.042 + h + 0.106, 0, tg, 0x553d08, {}, mf);
}

/**
 * Carved stone terrace balustrade with chipped posts, missing/snapped rail bars & leaning finials.
 */
function addStoneBalustrade(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  halfW: number,
  halfD: number,
  y: number,
  frontGap = 0.28,
  wear = 0.68
) {
  const postCol = 0xf0e6d2;
  const railCol = 0xcbc2ae;
  const capCol = 0xeae0ca;
  const postW = 0.048;
  const spanD = Math.max(0.05, halfD * 2 - postW - 0.004);
  const backW = Math.max(0.05, halfW * 2 - postW - 0.004);
  const ph = 0.125;

  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      const chipped = wear >= 0.45 && maybe(0.45);
      const curPh = chipped ? ph * rnd(0.55, 0.78) : ph;
      const post = mkMesh(
        gBox(postW, curPh, postW),
        chipped ? pick(WEATHER_STONE_COLS) : postCol,
        sx * halfW,
        y + curPh / 2 - 0.002,
        sz * halfD,
        g,
        0,
        { tex: 'stone' },
        mf
      );
      if (wear >= 0.45) {
        post.rotation.z = rnd(-0.07, 0.07);
      }
      if (!chipped) {
        mkMesh(gBox(postW + 0.014, 0.018, postW + 0.014), capCol, sx * halfW, y + curPh + 0.007, sz * halfD, g, 0, { tex: 'stone' }, mf);
        if (maybe(0.65)) {
          mkMesh(gOcta(0.016, 0), GOLD_TRIM, sx * halfW, y + curPh + 0.025, sz * halfD, g, 0x443008, {}, mf);
        }
      }
    }
    // Side rail: split or snap one section on worn terraces
    if (wear >= 0.5 && sx > 0 && maybe(0.75)) {
      const stubRail = mkMesh(gBox(0.022, 0.022, spanD * 0.42), railCol, sx * halfW, y + 0.082, -spanD * 0.25, g, 0, { tex: 'stone' }, mf);
      stubRail.rotation.x = 0.08;
      mkMesh(gBox(0.018, 0.032, spanD * 0.65), railCol, sx * halfW, y + 0.032, 0.04, g, 0, { tex: 'stone' }, mf);
    } else {
      mkMesh(gBox(0.022, 0.022, spanD), railCol, sx * halfW, y + 0.088, 0, g, 0, { tex: 'stone' }, mf);
      mkMesh(gBox(0.018, 0.032, spanD), railCol, sx * halfW, y + 0.032, 0, g, 0, { tex: 'stone' }, mf);
    }

    const segLen = halfW - frontGap / 2 - postW - 0.004;
    if (segLen > 0.04) {
      const breakFront = wear >= 0.5 && sx < 0;
      const fRail = mkMesh(
        gBox(breakFront ? segLen * 0.58 : segLen, 0.022, 0.022),
        railCol,
        sx * (frontGap / 2 + postW / 2 + (breakFront ? segLen * 0.7 : segLen / 2)),
        y + (breakFront ? 0.078 : 0.088),
        halfD,
        g,
        0,
        { tex: 'stone' },
        mf
      );
      if (breakFront) fRail.rotation.z = -0.14;
      const fPostH = breakFront ? ph * 0.68 : ph;
      mkMesh(
        gBox(0.044, fPostH, 0.044),
        breakFront ? pick(WEATHER_STONE_COLS) : postCol,
        sx * (frontGap / 2),
        y + fPostH / 2 - 0.002,
        halfD,
        g,
        0,
        { tex: 'stone' },
        mf
      );
      if (!breakFront) {
        mkMesh(gBox(0.054, 0.018, 0.054), capCol, sx * (frontGap / 2), y + ph + 0.007, halfD, g, 0, { tex: 'stone' }, mf);
        mkMesh(gOcta(0.016, 0), GOLD_TRIM, sx * (frontGap / 2), y + ph + 0.025, halfD, g, 0x443008, {}, mf);
      }
    }
  }
  const backSeg = wear >= 0.55 ? backW * 0.68 : backW;
  mkMesh(gBox(backSeg, 0.022, 0.022), railCol, wear >= 0.55 ? -backW * 0.12 : 0, y + 0.088, -halfD, g, 0, { tex: 'stone' }, mf);
  mkMesh(gBox(backW, 0.032, 0.018), railCol, 0, y + 0.032, -halfD, g, 0, { tex: 'stone' }, mf);
}

/**
 * Ornate low-poly Xianxia roof with dougong eaves brackets, upturned flying wing tips, ridge beam & finials,
 * plus weathered missing corner tips, crooked shingles, dark holes & moss.
 */
export function addAncientRoof(
  mf: ReturnType<typeof createLocalMatFactory> | undefined,
  g: THREE.Object3D,
  w: number,
  d: number,
  h: number,
  y: number,
  col: number,
  trimWood = 0x5c391e,
  goldTrim = false,
  offsetX = 0,
  offsetZ = 0,
  wear = 0.78
): RoofMetrics {
  const rg = grp(g, offsetX, y, offsetZ);
  const rh = h;
  const ew = w + 0.14;
  const ed = d + 0.14;
  const roofWear = Math.max(0.72, wear);
  const roofVar = (Math.random() * 4) | 0;

  // Hollow perimeter eave frame beams (keeps center attic open so the small roof hole visibly shows rafters)
  const addHollowRing = (
    rw: number,
    rd: number,
    ry: number,
    barH: number,
    barT: number,
    matCol: number,
    em = 0,
    isWood = true
  ) => {
    const opts: MatOpts = isWood
      ? { roughness: 0.84, tex: 'wood' }
      : { roughness: 0.45, metalness: 0.45 };
    const halfD = rd * 0.5 - barT * 0.5;
    const halfW = rw * 0.5 - barT * 0.5;
    mkMesh(gBox(rw * 0.96, barH, barT), matCol, 0, ry, halfD, rg, em, opts, mf);
    mkMesh(gBox(rw * 0.96, barH, barT), matCol, 0, ry, -halfD, rg, em, opts, mf);
    const sideLen = Math.max(0.02, rd - barT * 2);
    mkMesh(gBox(barT, barH, sideLen), matCol, -halfW, ry, 0, rg, em, opts, mf);
    mkMesh(gBox(barT, barH, sideLen), matCol, halfW, ry, 0, rg, em, opts, mf);
  };

  addHollowRing(w + 0.04, d + 0.04, 0.014, 0.028, 0.032, trimWood);
  addHollowRing(ew * 0.88, ed * 0.88, 0.036, 0.022, 0.034, trimWood);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      mkMesh(gBox(0.034, 0.024, 0.034), trimWood, sx * (w * 0.44), 0.018, sz * (d * 0.44), rg, 0, { tex: 'wood' }, mf);
    }
  }

  let slopeBase = 0.056;
  if (goldTrim) {
    addHollowRing(ew * 0.9, ed * 0.9, 0.051, 0.014, 0.026, BRONZE_WARM, 0x332206, false);
    slopeBase = 0.066;
  }

  // Main low-poly roof shell with 1-2 small holes (DoubleSide reveals rafters inside)
  const roofGeo = roofWear > 0.25 ? gBrokenAncientRoof(ew, ed, rh, roofVar) : gAncientRoof(ew, ed, rh);
  mkMesh(
    roofGeo,
    col,
    0,
    slopeBase,
    0,
    rg,
    0,
    { roughness: 0.64, metalness: 0.05, clearcoat: 0.16, side: THREE.DoubleSide, tex: 'roof' },
    mf
  );

  // Exposed dark timber roof rafters & ridge purlin beneath the roof shell (subtle crack under the small hole)
  const ridgeHalf = Math.max(0, (ew - ed) * 0.42);
  const rafterCol = pick(WEATHER_WOOD_COLS);
  const purlinLen = Math.max(0.1, ridgeHalf * 2 + ew * 0.18);
  mkMesh(
    gBox(purlinLen, 0.018, 0.02),
    rafterCol,
    0,
    slopeBase + rh - 0.02,
    0,
    rg,
    0,
    { roughness: 0.92, tex: 'wood' },
    mf
  );

  const rSlopeLen = Math.hypot(ed * 0.48, rh);
  const rSlopeAng = Math.atan2(rh, ed * 0.48);
  const rafterCount = ew > 0.65 ? 3 : 2;
  const rafterSpan = Math.max(0.08, (ridgeHalf > 0.03 ? ridgeHalf * 1.65 : ew * 0.38));
  const brokenRafterIdx = roofVar === 1 ? 0 : roofVar === 2 ? rafterCount - 1 : Math.floor(rafterCount * 0.5);
  for (let i = 0; i < rafterCount; i++) {
    const rx = ((i / (rafterCount - 1)) - 0.5) * rafterSpan;
    for (const sz of [-1, 1] as const) {
      const rafter = mkMesh(
        gBox(0.015, 0.014, rSlopeLen * 0.9),
        rafterCol,
        rx,
        slopeBase + rh * 0.5 - 0.016,
        sz * (ed * 0.24),
        rg,
        0,
        { roughness: 0.92, tex: 'wood' },
        mf
      );
      rafter.rotation.x = sz * rSlopeAng;
      if (sz === 1 && i === brokenRafterIdx) {
        rafter.rotation.z = 0.08;
        rafter.position.y -= 0.006;
      }
    }
  }

  // Upturned Xianxia corner tips: 3 proud intact horns, 1 slightly chipped/shortened horn
  const tipCol = goldTrim ? BRONZE_WARM : col;
  const tipEm = goldTrim ? 0x2b1e05 : 0;
  const chippedCorner = roofVar % 4;
  let tipIdx = 0;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const idx = tipIdx++;
      const isChipped = idx === chippedCorner;
      const tip = mkMesh(
        gCone(isChipped ? 0.024 : 0.03, isChipped ? 0.062 : 0.105, 4),
        tipCol,
        sx * (ew * 0.48),
        slopeBase + (isChipped ? 0.012 : 0.022),
        sz * (ed * 0.48),
        rg,
        tipEm,
        { roughness: 0.56, tex: goldTrim ? 'none' : 'roof' },
        mf
      );
      tip.rotation.z = -sx * (isChipped ? 0.96 : 0.78);
      tip.rotation.x = sz * (isChipped ? 0.92 : 0.78);
    }
  }

  // Faceted tile ribs strictly within intact top spans (1 slightly chipped rib over the small hole)
  if (ridgeHalf > 0.04) {
    const ribN = ridgeHalf > 0.11 ? 3 : 2;
    const spanX = ridgeHalf * 1.44;
    const slopeLen = Math.hypot(ed * 0.5, rh);
    const slopeAng = Math.atan2(rh, ed * 0.5);
    const ribCol = goldTrim ? 0x765824 : 0x2c3a48;
    for (let k = 0; k < ribN; k++) {
      const rx = (k / (ribN - 1) - 0.5) * spanX;
      for (const sz of [-1, 1]) {
        const isChippedRib = sz === 1 && k === (roofVar % ribN);
        const rib = mkMesh(
          gBox(0.016, 0.012, slopeLen * (isChippedRib ? 0.62 : 0.84)),
          ribCol,
          rx,
          slopeBase + rh * (isChippedRib ? 0.62 : 0.5) + 0.002,
          sz * (ed * (isChippedRib ? 0.19 : 0.25)),
          rg,
          0,
          { tex: 'roof' },
          mf
        );
        rib.rotation.x = sz * slopeAng;
      }
    }
  }

  // Mostly intact ridge beam with subtle weathering tilt + 2 horns (1 slightly skewed)
  const ridgeLen = Math.max(0.12, (ew - ed) * 0.78 + 0.08);
  const ridgeCol = goldTrim ? BRONZE_WARM : 0xcdc2ae;
  const ridgeEm = goldTrim ? 0x2e2005 : 0;
  const ridgeMesh = mkMesh(gBox(ridgeLen, 0.03, 0.04), ridgeCol, 0, slopeBase + rh + 0.002, 0, rg, ridgeEm, { tex: 'stone' }, mf);
  ridgeMesh.rotation.z = roofVar % 2 === 0 ? 0.016 : -0.016;
  if (ridgeLen > 0.16) {
    for (const s of [-1, 1]) {
      const isSkewed = (s > 0 && roofVar % 2 === 0) || (s < 0 && roofVar % 2 === 1);
      const horn = mkMesh(
        gCone(0.022, isSkewed ? 0.048 : 0.062, 4),
        ridgeCol,
        s * (ridgeLen * 0.48),
        slopeBase + rh + (isSkewed ? 0.026 : 0.032),
        0,
        rg,
        ridgeEm,
        {},
        mf
      );
      horn.rotation.z = -s * (isSkewed ? 0.58 : 0.44);
    }
  }

  // Subtle broken tile chip, light water-leak stain & small moss tuft beside the small roof hole
  const slopeAng = Math.atan2(rh, ed * 0.5);
  const ny = Math.cos(slopeAng);
  const nz = Math.sin(slopeAng);
  const holeU = roofVar === 0 ? 0.5 : roofVar === 1 ? 0.3 : roofVar === 2 ? 0.7 : 0.3;
  const holeV = 0.5;
  const hw = ew * 0.5;
  const hx = (-hw + ew * holeU) * (1 - holeV) + (-ridgeHalf + ridgeHalf * 2 * holeU) * holeV;
  const hy = slopeBase + rh * holeV;
  const hz = (ed * 0.5) * (1 - holeV);

  const rfScale = Math.max(0.55, Math.min(1.05, Math.min(ew, ed) / 0.75));
  const shard = mkMesh(
    gBox(0.046 * rfScale, 0.008, 0.038 * rfScale),
    pick(WEATHER_STONE_COLS),
    hx + 0.038 * rfScale,
    hy + ny * 0.003 - 0.003,
    hz + nz * 0.003,
    rg,
    0,
    { roughness: 0.92, tex: 'roof' },
    mf
  );
  shard.rotation.x = slopeAng + 0.18;
  shard.rotation.y = 0.24;
  shard.rotation.z = -0.16;

  // Light damp leak streak below the small roof hole
  const leakV = 0.28;
  const lx = (-hw + ew * holeU) * (1 - leakV) + (-ridgeHalf + ridgeHalf * 2 * holeU) * leakV;
  const ly = slopeBase + rh * leakV + ny * 0.004;
  const lz = (ed * 0.5) * (1 - leakV) + nz * 0.004;
  const leak = mkMesh(
    gBox(0.038 * rfScale, 0.004, Math.min(0.1, ed * 0.18)),
    0x25201a,
    lx,
    ly,
    lz,
    rg,
    0,
    { roughness: 0.96, tex: 'none', ...SURFACE_OVERLAY_MAT },
    mf
  );
  leak.rotation.x = slopeAng;

  // Small creeping moss tuft at the back slope edge
  const mV = 0.22;
  const mU = 0.68;
  const mx = (-hw + ew * mU) * (1 - mV) + (-ridgeHalf + ridgeHalf * 2 * mU) * mV;
  const my = slopeBase + rh * mV;
  addLowPolyMossCluster(mf, rg, mx, my, -(ed * 0.5) * (1 - mV), 0.65);

  return {
    ridgeY: y + slopeBase + rh,
    topY: y + slopeBase + rh + 0.025,
    ew,
    ed,
    rh,
  };
}

/**
 * Hexagonal timber or carved limestone pillar with chipped plinth, notched/cracked shaft,
 * wooden splint bands, moss & chipped/tilted capital.
 */
export function addAncientPillar(
  mf: ReturnType<typeof createLocalMatFactory> | undefined,
  g: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  h: number,
  r = 0.024,
  col = 0x6b4426,
  wear = 0.72
) {
  const pg = grp(g, x, y, z);
  const baseH = 0.036;
  const capH = 0.026;
  const shaftH = Math.max(0.05, h - baseH - capH);

  // Chipped/skewed stone plinth base
  const plinth = mkMesh(gBox(r * 2.5, baseH + 0.004, r * 2.5), 0xcbc2ae, 0, baseH / 2 - 0.002, 0, pg, 0, { tex: 'stone' }, mf);
  if (wear >= 0.45) {
    plinth.rotation.y = rnd(-0.22, 0.22);
    plinth.rotation.z = rnd(-0.07, 0.07);
    // Chipped corner stone piece & moss tuft at pillar foot
    const chip = mkMesh(
      gBox(r * 1.15, baseH * 0.78, r * 1.1),
      pick(WEATHER_STONE_COLS),
      r * 0.9,
      baseH * 0.36,
      r * 0.9,
      pg,
      0,
      { roughness: 0.92, tex: 'stone' },
      mf
    );
    chip.rotation.y = rnd(0, 1.4);
    if (maybe(0.6)) addLowPolyMossCluster(mf, pg, -r * 0.7, 0.004, r * 0.7, 0.55);
  }

  if (wear >= 0.45) {
    // Split pillar shaft into lower + crooked/notched upper half with inner dark core exposed
    const midY = baseH + shaftH * rnd(0.42, 0.6);
    const lowH = midY - baseH;
    const upH = Math.max(0.02, shaftH - lowH - 0.016);
    mkMesh(gCyl(r * 0.96, r * 1.04, lowH, 6), col, 0, baseH + lowH * 0.5, 0, pg, 0, { roughness: 0.84 }, mf);
    // Exposed thin dark inner core connecting through the notch/crack gap
    mkMesh(gCyl(r * 0.56, r * 0.58, 0.032, 5), 0x221810, 0, midY + 0.008, 0, pg, 0, { roughness: 0.96, tex: 'none' }, mf);
    const upperShaft = mkMesh(
      gCyl(r * 0.98, r * 0.94, upH + 0.006, 6),
      col,
      rnd(-0.004, 0.004),
      midY + 0.016 + upH * 0.5,
      rnd(-0.004, 0.004),
      pg,
      0,
      { roughness: 0.84 },
      mf
    );
    upperShaft.rotation.z = rnd(-0.04, 0.04);
    upperShaft.rotation.x = rnd(-0.03, 0.03);
    // Rough wooden splint/band or jagged stone crack wedge around damaged section
    if (maybe(0.55)) {
      const band = mkMesh(
        gBox(r * 2.15, 0.028, r * 2.15),
        pick(WEATHER_WOOD_COLS),
        0,
        midY + 0.008,
        0,
        pg,
        0,
        { roughness: 0.92, tex: 'wood' },
        mf
      );
      band.rotation.z = rnd(-0.14, 0.14);
    }
    pg.rotation.z = rnd(-0.038, 0.038);
    pg.rotation.x = rnd(-0.03, 0.03);
  } else {
    mkMesh(gCyl(r, r * 1.04, shaftH + 0.006, 6), col, 0, baseH + shaftH / 2, 0, pg, 0, { roughness: 0.78 }, mf);
  }

  // Chipped/tilted capital block (half-broken on worn pillars)
  const capW = wear >= 0.52 && maybe(0.5) ? r * 1.65 : r * 2.4;
  const cap = mkMesh(
    gBox(capW, capH + 0.004, r * 2.2),
    wear >= 0.55 ? pick(WEATHER_STONE_COLS) : 0xcbc2ae,
    wear >= 0.52 ? rnd(-r * 0.2, r * 0.2) : 0,
    h - capH / 2 + 0.002,
    0,
    pg,
    0,
    { tex: 'stone' },
    mf
  );
  if (wear >= 0.45) {
    cap.rotation.z = rnd(-0.09, 0.09);
    cap.rotation.y = rnd(-0.2, 0.2);
  }
}

/**
 * Weathered paper-lattice timber window with dark recessed interior void, torn/missing pane quadrants,
 * crooked/broken lattice crossbars, slanted sill & nailed repair plank.
 */
function addTimberWindow(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  w = 0.12,
  h = 0.15,
  rotY = 0,
  wear = 0.72
) {
  const wg = grp(g, x, y, z);
  wg.rotation.y = rotY;
  const brokenSide: -1 | 1 = maybe() ? 1 : -1;

  // Slightly crooked overall frame
  if (wear >= 0.4) {
    wg.rotation.z = brokenSide * rnd(0.03, 0.085);
  }

  // Outer timber frame & dark interior window void cleanly layered in Z
  mkMesh(gBox(w + 0.026, h + 0.026, 0.012), 0x5c391e, 0, 0, 0.005, wg, 0, { tex: 'wood' }, mf);
  mkMesh(gBox(w * 0.96, h * 0.94, 0.008), 0x16110d, 0, 0, 0.014, wg, 0, { roughness: 0.98, tex: 'none' }, mf);

  // Chipped/broken window sill bar (shorter or sagging on one end)
  const sillW = wear >= 0.5 ? w * 0.76 : w + 0.034;
  const sill = mkMesh(
    gBox(sillW, 0.016, 0.026),
    0x4f3018,
    wear >= 0.5 ? -brokenSide * (w * 0.12) : 0,
    -h / 2 - 0.012,
    0.014,
    wg,
    0,
    { tex: 'wood' },
    mf
  );
  if (wear >= 0.45) sill.rotation.z = brokenSide * rnd(0.05, 0.14);

  // Split paper pane into 2x2 quadrants so torn/broken holes clearly reveal the dark interior
  const qw = w * 0.45;
  const qh = h * 0.44;
  const tornCount = wear >= 0.65 ? 2 : 1;
  const tornA = brokenSide > 0 ? 1 : 0; // top-right or top-left
  const tornB = brokenSide > 0 ? 2 : 3; // diagonal bottom opposite
  let qIdx = 0;
  for (const qy of [1, -1]) {
    for (const qx of [-1, 1]) {
      const isTorn = wear >= 0.42 && (qIdx === tornA || (tornCount >= 2 && qIdx === tornB));
      qIdx++;
      const px = qx * (w * 0.24);
      const py = qy * (h * 0.24);
      if (isTorn) {
        // Jagged torn paper remnant clinging in outer corner of the broken pane
        const remnant = mkMesh(
          gBox(qw * 0.55, qh * 0.4, 0.005),
          0xd8c28a,
          px + qx * (qw * 0.2),
          py + qy * (qh * 0.24),
          0.021,
          wg,
          0x4a3210,
          { roughness: 0.7 },
          mf
        );
        remnant.rotation.z = rnd(-0.35, 0.35);
      } else {
        // Dimmer aged paper quadrant
        mkMesh(gBox(qw, qh, 0.006), 0xffe4a0, px, py, 0.021, wg, 0x8a5814, { roughness: 0.42 }, mf);
      }
    }
  }

  // Lattice crossbars — skewed/snapped when worn
  const vBarH = wear >= 0.55 ? h * 0.74 : h;
  const vBar = mkMesh(
    gBox(0.011, vBarH, 0.008),
    0x5c391e,
    0,
    wear >= 0.55 ? h * 0.1 : 0,
    0.027,
    wg,
    0,
    { tex: 'wood' },
    mf
  );
  if (wear >= 0.45) vBar.rotation.z = brokenSide * rnd(0.06, 0.16);

  const hBarW = wear >= 0.52 ? w * 0.72 : w;
  const hBar = mkMesh(
    gBox(hBarW, 0.011, 0.008),
    0x5c391e,
    wear >= 0.52 ? -brokenSide * (w * 0.13) : 0,
    0,
    0.031,
    wg,
    0,
    { tex: 'wood' },
    mf
  );
  if (wear >= 0.45) hBar.rotation.z = -brokenSide * rnd(0.08, 0.22);

  // Crooked wooden repair board nailed diagonally across damaged window
  if (wear >= 0.58) {
    const board = mkMesh(
      gBox(w * 1.08, 0.022, 0.009),
      pick(WEATHER_WOOD_COLS),
      0,
      rnd(-h * 0.12, h * 0.12),
      0.037,
      wg,
      0,
      { roughness: 0.92, tex: 'wood' },
      mf
    );
    board.rotation.z = brokenSide * rnd(0.32, 0.58);
  }
}

/**
 * Weathered porch awning with slightly crooked posts, cracked/chipped eave board & hanging lantern.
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
  reach = 0.095,
  wear = 0.72
) {
  const postX = wallX + side * reach;
  const pz1 = wallZ - awningD * 0.4;
  const pz2 = wallZ + awningD * 0.4;
  const p1 = mkMesh(gCyl(0.013, 0.014, awningH + 0.006, 6), woodCol, postX, baseY + awningH / 2 - 0.002, pz1, g, 0, { tex: 'wood' }, mf);
  const p2 = mkMesh(gCyl(0.013, 0.014, awningH + 0.006, 6), woodCol, postX, baseY + awningH / 2 - 0.002, pz2, g, 0, { tex: 'wood' }, mf);
  if (wear >= 0.45) {
    p1.rotation.z = rnd(-0.06, 0.06);
    p2.rotation.x = rnd(-0.07, 0.07);
  }
  // Slightly chipped side awning roof (mostly intact with 1 cracked end plank & small moss tuft)
  const mainAwning = mkMesh(
    gBox(reach + 0.044, 0.018, awningD * 0.74),
    roofCol,
    wallX + side * (reach * 0.52),
    baseY + awningH + 0.008,
    wallZ - awningD * 0.1,
    g,
    0,
    { roughness: 0.78, tex: 'roof' },
    mf
  );
  mainAwning.rotation.z = -side * 0.34;
  const chipBoard = mkMesh(
    gBox(reach + 0.036, 0.018, awningD * 0.18),
    pick(WEATHER_STONE_COLS),
    wallX + side * (reach * 0.5),
    baseY + awningH + 0.003,
    wallZ + awningD * 0.38,
    g,
    0,
    { roughness: 0.88, tex: 'roof' },
    mf
  );
  chipBoard.rotation.z = -side * 0.39;
  chipBoard.rotation.x = 0.06;
  addLowPolyMossCluster(mf, g, wallX + side * (reach * 0.5), baseY + awningH + 0.015, wallZ - awningD * 0.28, 0.5);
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
 * Faceted low-poly Guardian Stone Lion statue flanking ancient Sect entrances (weathered & chipped).
 */
function addGuardianLion(
  mf: ReturnType<typeof createLocalMatFactory>,
  g: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  sx: number,
  wear = 0.85
) {
  const lg = grp(g, x, y, z);
  lg.rotation.y = sx * 0.25 + (wear >= 0.65 ? rnd(-0.08, 0.08) : 0);
  const isChipped = wear >= 0.65 && sx > 0;
  if (isChipped) {
    lg.rotation.z = -0.085;
    lg.rotation.x = 0.04;
  }
  const baseCol = wear >= 0.6 ? 0x9b9280 : 0xd4cbb6;
  const bodyCol = wear >= 0.6 ? 0xb5ac98 : 0xeae0ca;
  const headCol = isChipped ? pick(WEATHER_STONE_COLS) : wear >= 0.6 ? 0xc2b9a5 : 0xf0e6d2;
  mkMesh(gBox(0.085, 0.032, 0.105), baseCol, 0, 0.016, 0, lg, 0, { tex: 'stone' }, mf);
  mkMesh(gBox(0.06, 0.065, 0.078), bodyCol, 0, 0.062, -0.005, lg, 0, { tex: 'stone' }, mf);
  const head = mkMesh(gDodeca(isChipped ? 0.034 : 0.04, 0), headCol, 0, isChipped ? 0.11 : 0.115, 0.018, lg, 0, { tex: 'stone' }, mf);
  if (isChipped) head.rotation.z = 0.24;
  mkMesh(gIco(0.028, 0), pick(WEATHER_STONE_COLS), 0, 0.11, -0.01, lg, 0, { tex: 'stone' }, mf);
  if (!isChipped) {
    mkMesh(gOcta(0.013, 0), wear >= 0.6 ? BRONZE_WARM : GOLD_TRIM, 0, 0.056, 0.04, lg, 0x3a2606, {}, mf);
  } else {
    addLowPolyMossCluster(mf, lg, -0.025, 0.03, 0.03, 0.58);
    addLowPolyRubbleCluster(mf, lg, 0.03, 0, 0.04, 0.03, 2);
  }
}

/**
 * Ancient Weathered & Dilapidated Xianxia Sect Hall (ตำหนักใหญ่สำนักโบราณ)
 */
export function buildSectHall(): THREE.Group {
  const hall = new THREE.Group();
  const mf = createLocalMatFactory();
  const m = (geo: THREE.BufferGeometry, c: number, x: number, y: number, z: number, e = 0, opts?: MatOpts) =>
    mkMesh(geo, c, x, y, z, hall, e, opts, mf);

  const hallWear = 0.88;
  const upperWear = 0.84;
  const darkWood = 0x4a2d17;

  // Three-step aged limestone dais (strictly non-overlapping tiers + clear front stairs & lion pedestals)
  addBrokenPlinth(mf, hall, 1.18, 0.054, 1.16, 0x8f8776, 0, -0.004, 0, hallWear, false);
  addBrokenPlinth(mf, hall, 1.04, 0.052, 1.02, 0xa39a87, 0, 0.052, 0, 0.85, false);
  addBrokenPlinth(mf, hall, 0.92, 0.049, 0.9, 0xb5ac98, 0, 0.106, 0, 0.82, false);
  addWeatheredStairStep(mf, hall, 0.36, 0.108, 0.11, 0xb5ac98, 0, -0.004, 0.642, 0.82);
  addWeatheredStairStep(mf, hall, 0.44, 0.054, 0.11, 0xa39a87, 0, -0.004, 0.76, 0.85);
  addStoneBalustrade(mf, hall, 0.44, 0.43, 0.155, 0.34, hallWear);
  for (const sx of [-1, 1]) {
    m(gBox(0.11, 0.058, 0.13), 0x8f8776, sx * 0.285, 0.025, 0.648, 0, { roughness: 0.9, tex: 'stone' });
    addGuardianLion(mf, hall, sx * 0.285, 0.054, 0.648, sx, hallWear);
  }

  // Main aged sandstone-plaster & dark weathered timber hall body with exposed breaches & fractured trim
  addBrokenWall(mf, hall, 0.74, 0.44, 0.6, 0xd8ccb4, 0, 0.155, -0.02, hallWear);
  // Broken lower stone skirting segments (leaves corners & central breaches open so fractures stay visible)
  for (const sx of [-1, 1] as const) {
    const sk = m(gBox(0.21, 0.052, 0.024), pick(WEATHER_STONE_COLS), sx * 0.21, 0.18, 0.285, 0, { tex: 'stone' });
    if (sx > 0) sk.rotation.z = -0.045;
    const beam = m(gBox(0.24, 0.022, 0.024), pick(WEATHER_WOOD_COLS), sx * 0.22, 0.49, 0.282, 0, { tex: 'wood' });
    if (sx < 0) beam.rotation.z = 0.035;
  }
  // Wild mossy boulders & creeping overgrowth at dais corners instead of manicured flowers
  for (const sx of [-1, 1]) {
    addLowPolyMossCluster(mf, hall, sx * 0.41, 0.155, 0.22, 0.92);
    addLowPolyRubbleCluster(mf, hall, sx * 0.45, 0.155, -0.24, 0.05, 3);
  }

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addAncientPillar(mf, hall, sx * 0.415, 0.155, sz * 0.34 - 0.02, 0.44, 0.025, darkWood, hallWear);
    }
    addAncientPillar(mf, hall, sx * 0.19, 0.155, 0.33, 0.44, 0.023, 0xa39a87, hallWear);
    addTimberWindow(mf, hall, sx * 0.25, 0.38, 0.285, 0.12, 0.15, 0, hallWear);
    addTimberWindow(mf, hall, sx * 0.375, 0.38, -0.02, 0.15, 0.15, sx > 0 ? Math.PI / 2 : -Math.PI / 2, hallWear);
    if (sx < 0) {
      addHangingLantern(mf, hall, sx * 0.36, 0.58, 0.35, 0.86, 0xc84030);
    } else {
      // Snapped empty lantern bracket rod on right eave
      m(gCyl(0.005, 0.005, 0.036, 4), darkWood, sx * 0.36, 0.562, 0.35, 0, { tex: 'wood' }).rotation.z = 0.32;
    }
  }

  // Aged sagging double-door + crooked tarnished bronze sect crest
  addTimberDoor(mf, hall, 0, 0.155, 0.287, 0.2, 0.27, true, hallWear);
  const crest = m(gCyl(0.056, 0.056, 0.022, 6), BRONZE_WARM, 0, 0.525, 0.308, 0x332206, { roughness: 0.62, metalness: 0.55 });
  crest.rotation.x = Math.PI / 2;
  crest.rotation.z = -0.09;
  m(gOcta(0.021, 0), 0x3b8ea0, 0, 0.525, 0.322, 0x0d3846, { roughness: 0.42 });

  const r1 = addAncientRoof(mf, hall, 0.88, 0.72, 0.165, 0.595, 0x2f465c, darkWood, false, 0, -0.02, hallWear);
  addWallWeathering(mf, hall, 0.74, 0.44, 0.6, 0.155, 0, -0.02, hallWear);
  addPlinthWeathering(mf, hall, 1.16, 1.14, 0.05, 0, 0, hallWear, false, true);

  // Upper clerestory pavilion seated solidly into lower roof slope (collar core prevents any floating gap)
  const pedY = r1.ridgeY - 0.072;
  m(gBox(0.54, 0.12, 0.48), 0x261e17, 0, pedY - 0.038, -0.02, 0, { roughness: 0.96, tex: 'none' });
  addBrokenPlinth(mf, hall, 0.58, 0.045, 0.52, 0xa39a87, 0, pedY, -0.02, upperWear, false);
  addStoneBalustrade(mf, hall, 0.27, 0.24, pedY + 0.045, 0.14, upperWear);
  const belY = pedY + 0.045;
  addBrokenWall(mf, hall, 0.48, 0.26, 0.42, 0xddd1ba, 0, belY, -0.02, upperWear);
  addWallWeathering(mf, hall, 0.48, 0.26, 0.42, belY, 0, -0.02, upperWear);

  for (const sx of [-1, 1]) {
    addAncientPillar(mf, hall, sx * 0.265, belY, 0.205, 0.26, 0.02, darkWood, upperWear);
    addTimberWindow(mf, hall, sx * 0.12, belY + 0.13, 0.195, 0.095, 0.12, 0, upperWear);
    if (sx > 0) {
      addHangingLantern(mf, hall, sx * 0.22, belY + 0.25, 0.23, 0.68, 0xb8382a);
    }
  }
  const r2 = addAncientRoof(mf, hall, 0.58, 0.52, 0.24, belY + 0.26, 0x283c50, darkWood, false, 0, -0.02, upperWear);

  // Crooked tarnished-bronze finial spire (slightly leaning with weathered crown)
  const spireBase = m(gCyl(0.019, 0.05, 0.15, 6), BRONZE_WARM, 0, r2.ridgeY + 0.072, -0.02, 0x332206, { roughness: 0.58, metalness: 0.6 });
  spireBase.rotation.z = 0.085;
  const spireOrb = m(gOcta(0.048, 0), 0x9e7a34, -0.012, r2.ridgeY + 0.168, -0.02, 0x332206, { roughness: 0.5, metalness: 0.55 });
  spireOrb.rotation.z = 0.12;

  // Keep the front stair-to-doorway walkway completely clear (moss tucked beside outer porch edge)
  addLowPolyMossCluster(mf, hall, -0.26, 0.155, 0.39, 0.58);

  // Tattered leaning ceremonial banners & weathered lantern posts
  for (const s2 of [-1, 1]) {
    const isBrokenBanner = s2 > 0;
    const bh = isBrokenBanner ? 0.62 : 0.7;
    const pole = m(gCyl(0.015, 0.018, bh, 5), pick(WEATHER_WOOD_COLS), s2 * 0.54, bh / 2 + 0.05, 0.53, 0, { tex: 'wood' });
    pole.rotation.z = isBrokenBanner ? -0.085 : 0.042;
    const clothH = isBrokenBanner ? 0.17 : 0.21;
    const cloth = m(gBox(0.115, clothH, 0.014), isBrokenBanner ? 0x204d3a : 0x275b45, s2 * 0.602, bh - (isBrokenBanner ? 0.11 : 0.125), 0.53);
    cloth.rotation.z = isBrokenBanner ? -0.095 : 0.05;
    const trim = m(gBox(0.048, clothH * 0.62, 0.022), BRONZE_WARM, s2 * 0.602, bh - (isBrokenBanner ? 0.11 : 0.125), 0.53, 0x332206);
    trim.rotation.z = cloth.rotation.z;
    const bar = m(gBox(0.145, 0.03, 0.02), BRONZE_WARM, s2 * 0.598, bh + 0.004, 0.53, 0x332206);
    bar.rotation.z = isBrokenBanner ? -0.08 : 0.04;
    addLowPolyMossCluster(mf, hall, s2 * 0.54, 0.05, 0.53, 0.65);
    addLanternPost(mf, hall, s2 * 0.32, 0.155, 0.38, 0.28, hallWear);
  }
  markSolidCasters(hall);
  batchStaticMeshes(hall);
  return hall;
}

/**
 * Weathered Open-Air Ancient Xianxia Tea Pavilion with grounded dual-tier roof, lanterns & tea stove.
 */
export function buildTavern(): THREE.Group {
  const g = new THREE.Group();
  const mf = createLocalMatFactory();
  const m = (geo: THREE.BufferGeometry, c: number, x: number, y: number, z: number, e = 0, opts?: MatOpts) =>
    mkMesh(geo, c, x, y, z, g, e, opts, mf);
  const tavWear = 0.82;

  addBrokenPlinth(mf, g, 0.96, 0.062, 0.96, 0x9b9280, 0, -0.004, 0, tavWear, false);
  addBrokenPlinth(mf, g, 0.86, 0.05, 0.86, 0xb5ac98, 0, 0.06, 0, 0.78, false);
  addWeatheredStairStep(mf, g, 0.32, 0.064, 0.11, 0xa39a87, 0, -0.004, 0.545, 0.78);
  addStoneBalustrade(mf, g, 0.4, 0.4, 0.11, 0.28, tavWear);

  for (const a of [-0.33, 0.33]) {
    for (const c of [-0.33, 0.33]) {
      addAncientPillar(mf, g, a, 0.11, c, 0.5, 0.026, 0x4a2d17, tavWear);
      addHangingLantern(mf, g, a * 1.08, 0.59, c * 1.08, 0.78, 0xc84030);
    }
  }
  m(gBox(0.62, 0.04, 0.04), 0x4a2d17, 0, 0.58, 0.33);
  m(gBox(0.62, 0.04, 0.04), 0x4a2d17, 0, 0.58, -0.33);

  const r1 = addAncientRoof(mf, g, 0.8, 0.8, 0.17, 0.61, 0x7c3a2b, 0x4a2d17, false, 0, 0, tavWear);
  // Dark timber clerestory collar bridging lower roof r1 cleanly into upper canopy r2 (no floating gap)
  m(gBox(0.38, 0.12, 0.38), 0x2a1d14, 0, r1.ridgeY - 0.06, 0, 0, { tex: 'wood' });
  const r2 = addAncientRoof(mf, g, 0.46, 0.46, 0.17, r1.ridgeY - 0.05, 0x6b3124, 0x4a2d17, false, 0, 0, 0.76);
  addPlinthWeathering(mf, g, 0.94, 0.94, 0.06, 0, 0, tavWear, false, true);
  const tavFinial = m(gCyl(0.017, 0.032, 0.075, 6), BRONZE_WARM, 0, r2.ridgeY + 0.03, 0, 0x332206, { roughness: 0.58, metalness: 0.55 });
  tavFinial.rotation.z = -0.05;
  m(gOcta(0.044, 0), 0x9e7a34, 0, r2.ridgeY + 0.085, 0, 0x332206);
  addLanternPost(mf, g, 0.34, 0.11, 0.42, 0.27, tavWear);
  addLanternPost(mf, g, -0.34, 0.11, 0.42, 0.27, tavWear);

  // Hexagonal tea table, 4 wooden stools, teapot & porcelain tea cups
  m(gCyl(0.18, 0.14, 0.13, 6), 0x6b4426, 0, 0.173, 0);
  m(gCyl(0.21, 0.21, 0.024, 6), 0x784e2d, 0, 0.249, 0);
  m(gGourd(0.32), 0x8a4e32, 0, 0.26, 0, 0, { roughness: 0.42 });
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + 0.35;
    m(gCyl(0.018, 0.016, 0.026, 6), 0xf5ecd8, Math.cos(a) * 0.12, 0.274, Math.sin(a) * 0.12);
    const stool = m(
      gCyl(0.056, 0.046, 0.085, 6),
      k === 3 ? pick(WEATHER_WOOD_COLS) : 0x5c391e,
      Math.cos(a) * 0.26,
      0.152,
      Math.sin(a) * 0.26
    );
    if (k === 1) stool.rotation.z = 0.18;
    if (k === 3) {
      stool.rotation.x = -0.24;
      stool.position.y = 0.145;
    }
  }
  // Small glowing charcoal tea stove in corner (chipped/weathered stone body)
  const stove = m(gCyl(0.068, 0.074, 0.1, 6), pick(WEATHER_STONE_COLS), -0.24, 0.16, -0.22, 0, { tex: 'stone' });
  stove.rotation.z = -0.06;
  m(gOcta(0.028, 0), 0xff8a2a, -0.24, 0.215, -0.22, 0xcc4a10);
  addLowPolyMossCluster(mf, g, -0.3, 0.11, -0.26, 0.65);
  markSolidCasters(g);
  batchStaticMeshes(g);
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

  const plinthCol = pick([0x9b9280, 0xa89f8d, 0x8f8776]);
  const wallCol = pick([0xd8ccb4, 0xddd1ba, 0xd4c7ae]);
  const woodCol = pick([0x4a2d17, 0x56341a, 0x422814]);
  const baseW = 0.88;
  const baseD = 0.88;
  const baseY = 0.06;
  const wear = t === 38 ? 0.14 : Math.max(0.72, 1.04 - tr * 0.09);
  addBrokenPlinth(mf, body, baseW, baseY + 0.004, baseD, plinthCol, 0, -0.004, 0, wear, false);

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
      const fbLen = s > 0 ? bedW * 0.82 : bedW + curbThick;
      const fb = bx(fbLen, curbH + 0.004, curbThick, 0xd4cbb6, s > 0 ? -0.04 : 0, baseY - 0.004, s * (bedD / 2));
      if (s > 0) fb.rotation.z = -0.025;
      const sc = bx(curbThick, s < 0 ? curbH * 0.72 : curbH + 0.004, sideCurbD, s < 0 ? pick(WEATHER_STONE_COLS) : 0xd4cbb6, s * (bedW / 2), baseY - 0.004, 0);
      if (s < 0) sc.rotation.x = 0.04;
    }

    // Timber trellis fence posts + connecting rails (slightly weathered/crooked)
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const tp = bx(0.038, 0.18 + tr * 0.015, 0.038, woodCol, sx * (bedW / 2 + 0.045), baseY - 0.004, sz * (bedD / 2 + 0.045));
        tp.rotation.z = rnd(-0.05, 0.05);
        m(gOcta(0.018, 0), GOLD_TRIM, sx * (bedW / 2 + 0.045), baseY + 0.195 + tr * 0.015, sz * (bedD / 2 + 0.045), 0x443008);
      }
      const rail = bx(0.016, 0.016, bedD + 0.09, woodCol, sx * (bedW / 2 + 0.045), baseY + 0.12, 0);
      if (sx > 0) rail.rotation.x = 0.06;
    }
    // Watering bucket & woven vegetable harvest basket at front corners
    cy(0.045, 0.074, woodCol, -0.34, baseY, 0.35, 0, 6);
    cy(0.038, 0.012, 0x48c8ff, -0.34, baseY + 0.076, 0.35, 0x106088, 6);
    cy(0.052, 0.068, 0xb88b4a, 0.34, baseY, 0.34, 0, 7);
    m(gIco(0.038, 0), 0x58b848, 0.33, baseY + 0.072, 0.34);
    m(gIco(0.03, 0), 0x84d858, 0.36, baseY + 0.07, 0.35);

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
      const leafCol = tr >= 4 ? 0x54f0b8 : pick([0x46b848, 0x52c458, 0x3aa34c]);
      const hg = grp(body, hx, baseY + soilH - 0.004, hz);
      // Leafy vegetable rosette + center sprout
      mkMesh(gIco(r * 0.88, 0), leafCol, 0, 0.036, 0, hg, 0x0a4a2a, {}, mf);
      mkMesh(gCone(r * 0.68, h, 5), leafCol, 0, h / 2, 0, hg, 0x0a5a40, {}, mf);
      for (const ang of [0, 2.1, 4.2]) {
        const lf = mkMesh(gBox(0.028, 0.012, 0.075), leafCol, Math.cos(ang) * 0.038, 0.03, Math.sin(ang) * 0.038, hg, 0x0a5a40, {}, mf);
        lf.rotation.y = -ang;
        lf.rotation.x = -0.35;
      }
      const orbCol = tr >= 4 ? 0xffe884 : 0xa8f498;
      const orbEm = tr >= 4 ? 0xd09a20 : 0x3aa640;
      const q = m(gOcta(0.028 + 0.004 * tr, 0), orbCol, hx, baseY + soilH + h + 0.025, hz, orbEm);
      herbs.push([hg, q, herbs.length * 1.4, h]);
    }

    addPlinthWeathering(mf, body, bedW + 0.08, bedD + 0.08, baseY, 0, 0, wear, false);
    if (tr >= 2) {
      const postZ = -bedD / 2 - 0.055;
      for (const s of [-1, 1]) addAncientPillar(mf, body, s * 0.2, baseY, postZ, 0.36, 0.022, woodCol, wear);
      addAncientRoof(mf, body, 0.52, 0.2, 0.13, baseY + 0.36, pick(JADE_ROOF_COLS), 0x5c391e, tr >= 3, 0, postZ, wear);
      addHangingLantern(mf, body, 0, baseY + 0.36, postZ + 0.06, 0.72);
    }
    if (tr >= 3) {
      addLanternPost(mf, body, 0.36, baseY, 0.36, 0.22, wear);
    }

    let halo: THREE.Mesh | null = null;
    if (tr >= 4) {
      halo = m(gTorus(0.36, 0.018, 4, 10), GOLD_TRIM, 0, baseY + 0.58, 0, 0x664400);
      halo.rotation.x = Math.PI / 2;
      halo.castShadow = false;
    }
    herbs.forEach(([p, q]) => markNoBatch(p, q));
    markNoBatch(halo);
    root.userData.an = (_dt: number, tm: number) => {
      herbs.forEach(([p, q, i, h]) => {
        p.rotation.z = Math.sin(tm * 1.8 + i) * 0.08;
        q.position.y = baseY + soilH + h + 0.025 + Math.sin(tm * 2.2 + i) * 0.02;
        q.rotation.y = tm * 1.2 + i;
      });
      if (halo) halo.rotation.z = tm * 0.9;
    };
  } else if (t === 36) {
    // 🏪 5-Category Market Pavilion (อาหาร · สิ่งก่อสร้าง · ของใช้ · อาวุธ · ชุด)
    const stallW = 0.76;
    const stallH = 0.2;
    const stallZ = 0.22;
    addBrokenPlinth(mf, body, stallW, stallH + 0.004, 0.22, woodCol, 0, baseY - 0.004, stallZ, wear, true);
    const stallTop = bx(stallW + 0.04, 0.022, 0.25, 0x8a5e34, 0, baseY + stallH, stallZ);
    stallTop.rotation.z = rnd(-0.02, 0.02);
    // 5 Category goods lined across the stall counter:
    // 1. Food: bamboo steamer basket + buns
    cy(0.046, 0.044, 0xc89e5a, -0.27, baseY + stallH + 0.012, stallZ, 0, 7);
    m(gIco(0.024, 0), 0xfff0d0, -0.27, baseY + stallH + 0.062, stallZ);
    // 2. Build materials: stacked clay bricks
    bx(0.075, 0.032, 0.048, 0xa85838, -0.14, baseY + stallH + 0.014, stallZ);
    bx(0.075, 0.032, 0.048, 0x924a2e, -0.14, baseY + stallH + 0.046, stallZ);
    // 3. Utility: glazed clay water jar
    cy(0.032, 0.062, 0x3b6e8c, -0.01, baseY + stallH + 0.012, stallZ, 0, 6);
    // 4. Weapons: mini blade & staff display
    bx(0.022, 0.11, 0.022, 0xb8c4d0, 0.12, baseY + stallH + 0.055, stallZ, 0, { metalness: 0.55 }).rotation.z = 0.32;
    // 5. Armor/Clothes: folded colorful cloth & tunic stack
    bx(0.11, 0.038, 0.09, 0x6b5aa8, 0.25, baseY + stallH + 0.014, stallZ);
    bx(0.095, 0.028, 0.08, 0xd8a848, 0.25, baseY + stallH + 0.048, stallZ);
    // Colorful 5-category pennants along front eave
    const flagCols = [0xf2b866, 0xd49a6a, 0x80c8ff, 0xff9070, 0xa896ff];
    for (let f = 0; f < 5; f++) {
      bx(0.046, 0.058, 0.012, flagCols[f], -0.24 + f * 0.12, baseY + 0.35, 0.32);
    }

    if (tr === 1) {
      // Shed roof with just 1 small missing plank gap & slight tilt
      bx(0.68, 0.018, 0.02, pick(WEATHER_WOOD_COLS), 0, baseY + 0.41, 0.06, 0, { tex: 'wood' });
      for (let k = 0; k < 5; k++) {
        const px = -0.28 + k * 0.14;
        const pCol = k & 1 ? 0xc5b89e : pick(WARM_ROOF_COLS);
        if (k === 1) {
          // Single plank with small middle gap
          const backStub = bx(0.118, 0.024, 0.25, pCol, px, baseY + 0.455, -0.11);
          backStub.rotation.x = 0.24;
          const frontStub = bx(0.114, 0.024, 0.19, pCol, px, baseY + 0.375, 0.21);
          frontStub.rotation.x = 0.27;
          continue;
        }
        const r = bx(0.12, 0.024, 0.56, pCol, px, baseY + 0.42, 0.04);
        r.rotation.x = 0.24 + (k === 3 ? 0.04 : 0);
      }
      addLowPolyMossCluster(mf, body, -0.14, baseY + 0.47, -0.15, 0.55);
      // Front AND back timber posts + rear tie-beam so the market shed roof is grounded on all 4 corners
      for (const s of [-1, 1]) {
        addAncientPillar(mf, body, s * 0.33, baseY, 0.31, 0.38, 0.022, woodCol, wear);
        addAncientPillar(mf, body, s * 0.33, baseY, -0.22, 0.48, 0.022, woodCol, wear);
      }
      bx(0.7, 0.024, 0.024, woodCol, 0, baseY + 0.465, -0.22, 0, { tex: 'wood' });
      addLowPolyMossCluster(mf, body, -0.22, baseY, -0.2, 0.75);
      // Side supply crate
      bx(0.16, 0.12, 0.16, pick(WEATHER_WOOD_COLS), 0.22, baseY - 0.004, -0.18).rotation.y = 0.14;
      addPlinthWeathering(mf, body, 0.78, 0.78, baseY, 0, 0, wear, true);
    } else {
      const wallW = 0.66;
      const wallH = 0.36 + tr * 0.05;
      const wallD = 0.44;
      const oz = -0.13;
      const rCol = tr >= 4 ? pick(SLATE_ROOF_COLS) : pick(WARM_ROOF_COLS);
      addBrokenWall(mf, body, wallW, wallH, wallD, wallCol, 0, baseY, oz, wear);
      addGardenBorder(mf, body, wallW, wallD, baseY, 0, oz, false);
      for (const sx of [-1, 1]) {
        addAncientPillar(mf, body, sx * (wallW / 2 + 0.032), baseY, oz + wallD / 2 + 0.028, wallH, 0.022, woodCol, wear);
        addTimberWindow(mf, body, sx * 0.17, baseY + wallH * 0.58, oz + wallD / 2, 0.1, 0.12, 0, wear);
        addHangingLantern(mf, body, sx * 0.27, baseY + wallH - 0.01, oz + wallD / 2 + 0.06, 0.72, 0xc84030);
      }
      addAncientRoof(mf, body, wallW + 0.05, wallD + 0.06, 0.25, baseY + wallH, rCol, 0x5c391e, tr >= 3, 0, oz, wear);
      addWallWeathering(mf, body, wallW, wallH, wallD, baseY, 0, oz, wear);
      // Hanging Guild Signboard connected directly to corner post via crossbar
      cy(0.012, 0.44, woodCol, -0.37, baseY, 0.36, 0, 4);
      bx(0.1, 0.016, 0.016, woodCol, -0.32, baseY + 0.4, 0.36, 0, { tex: 'wood' });
      bx(0.09, 0.15, 0.016, 0x8a2e22, -0.31, baseY + 0.25, 0.36, 0x260804);
      bx(0.05, 0.09, 0.02, BRONZE_WARM, -0.31, baseY + 0.25, 0.36, 0x332206);
      addLanternPost(mf, body, 0.36, baseY, 0.36, 0.24, wear);
    }
    if (tr >= 3) {
      bx(0.18, 0.1, 0.12, BRONZE_WARM, 0, baseY + stallH + 0.018, stallZ, 0x332206);
    }
    if (tr >= 4) {
      const ingot = m(gOcta(0.13, 0), 0xffd23a, 0, baseY + 1.12, 0, 0x775500);
      markNoBatch(ingot);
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
    addBrokenCylPlinth(mf, body, baseR, stepH + 0.004, plinthCol, 0, baseY - 0.004, 0, wear, 8);
    addBrokenCylPlinth(mf, body, baseR * 0.84, 0.014, 0xc9bfa8, 0, platY - 0.002, 0, wear * 0.85, 8);

    const colN = tr >= 3 ? 6 : 4;
    const h = 0.48 + 0.08 * tr;
    for (let k = 0; k < colN; k++) {
      const a = (k / colN) * Math.PI * 2 + Math.PI / colN;
      const pr = baseR * 0.78;
      addAncientPillar(mf, body, Math.cos(a) * pr, platY, Math.sin(a) * pr, h, 0.023, tr >= 3 ? 0xb5ac98 : woodCol, wear);
    }
    const roofCol = pick(JADE_ROOF_COLS);
    const r1 = addAncientRoof(mf, body, baseR * 1.84, baseR * 1.84, 0.18, platY + h, roofCol, 0x4a2d17, tr >= 3, 0, 0, wear);
    addPlinthWeathering(mf, body, baseR * 1.9, baseR * 1.9, baseY, 0, 0, wear, false);
    for (const sx of [-1, 1]) {
      addHangingLantern(mf, body, sx * 0.28, platY + h - 0.01, 0.28, 0.72, 0x56d892);
    }
    if (tr >= 3) {
      const pedY = r1.ridgeY - 0.075;
      cy(0.24, 0.11, 0x2a1f18, 0, pedY - 0.08, 0, 0, 8);
      addBrokenCylPlinth(mf, body, 0.26, 0.032, 0xb5ac98, 0, pedY, 0, wear * 0.85, 8);
      const drumY = pedY + 0.032;
      const drumH = 0.14;
      addBrokenCylPlinth(mf, body, 0.22, drumH + 0.004, wallCol, 0, drumY - 0.002, 0, wear * 0.85, 8);
      const r2 = addAncientRoof(mf, body, 0.44, 0.44, 0.16, drumY + drumH, pick(JADE_ROOF_COLS), 0x4a2d17, false, 0, 0, wear * 0.85);
      m(gOcta(0.044, 0), BRONZE_WARM, 0, r2.ridgeY + 0.032, 0, 0x332206);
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
    bs.forEach((b) => markNoBatch(b));
    markNoBatch(daoRing);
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
    // 🔨 Tidy Open-Air Xianxia Twin-Winged Blacksmith Pavilion (NO walls):
    // Left station = Weapon Forge (ที่ตีอาวุธ) | Right station = Armor Forge (ตีชุด) | Novel split butterfly + clerestory roof
    const smithWear = 0.12;
    const pillarH = 0.39 + 0.045 * tr;
    const rCol = tr >= 4 ? pick(WARM_ROOF_COLS) : pick(SLATE_ROOF_COLS);
    const eaveCol = 0x5c391e;

    // Clean stone entrance stair at front (separated cleanly from plinth & ground tiles)
    addWeatheredStairStep(mf, body, 0.44, 0.062, 0.11, 0xb5ac98, 0, 0.002, 0.502, smithWear);

    // 4 neat open-air corner pillars & perimeter tie-beams (no enclosing walls)
    for (const sx of [-1, 1] as const) {
      for (const sz of [-1, 1] as const) {
        addAncientPillar(mf, body, sx * 0.36, baseY, sz * 0.34, pillarH, 0.023, woodCol, smithWear);
      }
      // Side top tie beams
      bx(0.03, 0.032, 0.7, woodCol, sx * 0.36, baseY + pillarH - 0.026, 0, 0, { tex: 'wood' });
    }
    // Front and back lintel tie beams bridging the pillars
    bx(0.74, 0.032, 0.03, woodCol, 0, baseY + pillarH - 0.026, 0.34, 0, { tex: 'wood' });
    bx(0.74, 0.032, 0.03, woodCol, 0, baseY + pillarH - 0.026, -0.34, 0, { tex: 'wood' });

    // Shared Rear Open Stone Forge Hearth + Glowing Smelting Furnace + Central Chimney Spine
    const cx = 0;
    const cz = -0.25;
    bx(0.32, 0.14, 0.2, 0x62626d, cx, baseY, cz, 0, { tex: 'stone' });
    bx(0.28, 0.03, 0.22, 0x8f8878, cx, baseY + 0.138, cz, 0, { tex: 'stone' });
    // Arched stone mouth & pulsing embers visible between left/right stations
    bx(0.2, 0.1, 0.032, 0x3b3b44, cx, baseY + 0.02, cz + 0.1);
    const gl = bx(0.145, 0.072, 0.026, 0xff8a2a, cx, baseY + 0.028, cz + 0.112, 0xe04800);

    // Novel Xianxia Roof: Twin symmetrical swept winged side canopies + elevated central clerestory forge ridge
    const wingY = baseY + pillarH - 0.015;
    for (const sx of [-1, 1] as const) {
      const wing = grp(body, sx * 0.26, wingY, 0.01);
      wing.rotation.z = -sx * 0.15;
      addAncientRoof(mf, wing, 0.36, 0.74, 0.125, 0, rCol, eaveCol, tr >= 2, 0, 0, 0.78);
      addHangingLantern(mf, body, sx * 0.36, baseY + pillarH - 0.02, 0.35, 0.12, 0xc84030);
    }

    // Elevated central clerestory lantern roof over open vent struts
    const clereBaseY = wingY + 0.05;
    const clereGapH = 0.085;
    for (const sx of [-1, 1] as const) {
      for (const sz of [-1, 1] as const) {
        bx(0.024, clereGapH + 0.02, 0.024, woodCol, sx * 0.14, clereBaseY - 0.01, sz * 0.24, 0, { tex: 'wood' });
      }
    }
    const centerRoofY = clereBaseY + clereGapH;
    const rf = addAncientRoof(mf, body, 0.34, 0.62, 0.165, centerRoofY, rCol, 0x4a2d17, tr >= 3, 0, -0.01, 0.76);
    if (tr >= 2) {
      bx(0.04, 0.036, 0.04, BRONZE_WARM, 0, rf.ridgeY + 0.02, -0.01, 0x332206);
    }

    // Central stone chimney flue rising cleanly through rear of clerestory ridge
    const totalChH = (rf.topY - baseY) + 0.1;
    bx(0.11, totalChH - 0.12, 0.11, 0x555560, cx, baseY + 0.14, cz, 0, { tex: 'stone' });
    bx(0.14, 0.022, 0.14, 0x8f8878, cx, baseY + totalChH + 0.02, cz, 0, { tex: 'stone' });
    bx(0.085, 0.022, 0.085, BRONZE_WARM, cx, baseY + totalChH + 0.042, cz, 0x332206);

    // ===== LEFT STATION: Weapon Forge (ที่ตีอาวุธ) =====
    const anvilX = -0.22;
    const anvilZ = 0.09;
    cy(0.06, 0.082, woodCol, anvilX, baseY, anvilZ, 0, 6, { tex: 'wood' });
    bx(0.11, 0.034, 0.082, 0x3a3a42, anvilX, baseY + 0.08, anvilZ);
    bx(0.16, 0.038, 0.086, 0x45454e, anvilX, baseY + 0.112, anvilZ);
    m(gCone(0.026, 0.072, 4), 0x45454e, anvilX - 0.1, baseY + 0.131, anvilZ).rotation.z = Math.PI / 2;
    // Glowing forged sword blank + smith hammer
    bx(0.13, 0.01, 0.024, 0xff9a38, anvilX, baseY + 0.15, anvilZ, 0xe05010);
    bx(0.032, 0.02, 0.095, woodCol, anvilX + 0.065, baseY + 0.152, anvilZ + 0.02, 0, { tex: 'wood' });

    // Water quench tub at front-left
    const tubH = 0.125;
    cy(0.072, tubH, woodCol, -0.32, baseY, 0.27, 0, 6, { tex: 'wood' });
    cy(0.076, 0.014, 0x555e68, -0.32, baseY + 0.068, 0.27, 0, 6);
    cy(0.06, 0.012, 0x3ac0ff, -0.32, baseY + tubH, 0.27, 0x0a5a80, 6);

    // Tidy upright weapon rack beside left station
    for (const rx of [-0.17, -0.03]) {
      bx(0.02, 0.2, 0.02, woodCol, rx, baseY, 0.29, 0, { tex: 'wood' });
    }
    bx(0.18, 0.022, 0.022, woodCol, -0.1, baseY + 0.175, 0.29, 0, { tex: 'wood' });
    const bCount = Math.min(3, tr + 1);
    for (let k = 0; k < bCount; k++) {
      const bxPos = -0.145 + k * 0.045;
      bx(0.018, 0.17, 0.01, 0xcfd8dc, bxPos, baseY + 0.01, 0.302);
      bx(0.04, 0.012, 0.016, BRONZE_WARM, bxPos, baseY + 0.145, 0.302, 0x332206);
    }

    // ===== RIGHT STATION: Armor Forge (ตีชุด) =====
    const benchX = 0.22;
    const benchZ = 0.08;
    bx(0.16, 0.095, 0.12, 0x7b7264, benchX, baseY, benchZ, 0, { tex: 'stone' });
    bx(0.18, 0.022, 0.14, 0x45454e, benchX, baseY + 0.095, benchZ);
    // Glowing hot forged armor chestplate shell on bench + shaping mallet
    bx(0.105, 0.018, 0.095, 0xff9234, benchX - 0.015, baseY + 0.117, benchZ, 0xd84c10);
    bx(0.028, 0.02, 0.085, woodCol, benchX + 0.06, baseY + 0.118, benchZ + 0.015, 0, { tex: 'wood' });

    // Armor mannequin stand showcasing sculpted Xianxia breastplate, pauldrons & helm
    const manX = 0.23;
    const manZ = 0.28;
    cy(0.045, 0.02, 0x6b4426, manX, baseY, manZ, 0, 6, { tex: 'wood' });
    bx(0.022, 0.22, 0.022, woodCol, manX, baseY + 0.015, manZ, 0, { tex: 'wood' });
    bx(0.135, 0.02, 0.022, woodCol, manX, baseY + 0.18, manZ, 0, { tex: 'wood' });
    const plateCol = tr >= 3 ? 0x3b5978 : 0x4b5563;
    bx(0.092, 0.11, 0.056, plateCol, manX, baseY + 0.085, manZ);
    bx(0.098, 0.018, 0.062, BRONZE_WARM, manX, baseY + 0.105, manZ, 0x332206);
    for (const px of [-1, 1] as const) {
      bx(0.034, 0.036, 0.05, BRONZE_WARM, manX + px * 0.058, baseY + 0.165, manZ, 0x332206);
    }
    m(gCone(0.034, 0.048, 6), plateCol, manX, baseY + 0.238, manZ);
    if (tr >= 2) {
      m(gOcta(0.016, 0), GOLD_TRIM, manX, baseY + 0.266, manZ, 0x443008);
    }

    // Neat ingot & armor leather rack at outer right
    bx(0.085, 0.085, 0.13, woodCol, 0.34, baseY, -0.05, 0, { tex: 'wood' });
    bx(0.058, 0.02, 0.042, 0xb0b8c8, 0.34, baseY + 0.085, -0.08);
    bx(0.058, 0.02, 0.042, BRONZE_WARM, 0.34, baseY + 0.085, -0.02, 0x332206);

    const sm = [0, 1, 2].map(() => sp(0.044, 0xe8eef4, cx, baseY + totalChH + 0.12, cz));
    let swordHalo: THREE.Group | null = null;
    if (tr >= 4) {
      swordHalo = grp(body, 0, rf.topY + 0.32, 0);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2;
        if (k % 2 === 0) {
          mkMesh(gBox(0.032, 0.26, 0.015), GOLD_TRIM, Math.cos(a) * 0.34, 0, Math.sin(a) * 0.34, swordHalo, 0x664400, {}, mf);
        } else {
          mkMesh(gBox(0.085, 0.11, 0.022), GOLD_TRIM, Math.cos(a) * 0.34, 0, Math.sin(a) * 0.34, swordHalo, 0x664400, {}, mf);
        }
      }
    }
    markNoBatch(gl, swordHalo, ...sm);
    if (swordHalo) batchStaticMeshes(swordHalo);
    root.userData.an = (_dt: number, tm: number) => {
      const mGl = gl.material as THREE.MeshStandardMaterial;
      mGl.emissive.setHex(0xe8621a);
      mGl.emissiveIntensity = 0.75 + 0.35 * Math.sin(tm * 5);
      sm.forEach((s, i) => {
        const q = (tm * 0.4 + i / 3) % 1;
        s.position.set(cx + q * 0.08, baseY + totalChH + 0.08 + q * 0.38, cz);
        s.scale.setScalar(0.5 + q * 1.0);
      });
      if (swordHalo) swordHalo.rotation.y = tm * 1.35;
    };
  } else if (t === 39) {
    // 🏥 Weathered Jade Healer Sanctuary with medicine cabinet porch, herb racks & jade gourds
    const w = 0.62;
    const h = 0.39 + 0.055 * tr;
    const d = 0.46;
    const oz = -0.05;
    const rCol = pick(JADE_ROOF_COLS);
    addBrokenWall(mf, body, w, h, d, wallCol, 0, baseY, oz, wear);
    addGardenBorder(mf, body, w, d, baseY, 0, oz, false);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addAncientPillar(mf, body, sx * (w / 2 + 0.032), baseY, oz + sz * (d / 2 + 0.032), h, 0.022, woodCol, wear);
      }
      addTimberWindow(mf, body, sx * 0.18, baseY + h * 0.52, oz + d / 2, 0.095, 0.12, 0, wear);
      addHangingLantern(mf, body, sx * 0.24, baseY + h - 0.01, oz + d / 2 + 0.05, 0.72, 0x56e088);
    }
    const r1 = addAncientRoof(mf, body, w + 0.06, d + 0.06, 0.165, baseY + h, rCol, 0x4a2d17, false, 0, oz, wear);
    addWallWeathering(mf, body, w, h, d, baseY, 0, oz, wear);

    if (tr >= 3) {
      const upperPedY = r1.ridgeY - 0.072;
      bx(0.42, 0.11, 0.36, 0x261e17, 0, upperPedY - 0.09, oz, 0, { roughness: 0.96, tex: 'none' });
      addBrokenPlinth(mf, body, 0.46, 0.032, 0.4, 0xa39a87, 0, upperPedY, oz, wear * 0.9, false);
      const upperY = upperPedY + 0.032;
      const upperH = 0.21;
      addBrokenWall(mf, body, 0.4, upperH, 0.34, wallCol, 0, upperY, oz, wear * 0.9);
      addAncientRoof(mf, body, 0.46, 0.4, 0.16, upperY + upperH, pick(JADE_ROOF_COLS), 0x4a2d17, false, 0, oz, wear * 0.88);
    }

    addTimberDoor(mf, body, 0, baseY, oz + d / 2, 0.14, 0.21, false, wear);
    bx(0.15, 0.042, 0.018, 0x38c978, 0, baseY + h * 0.76, oz + d / 2 + 0.008, 0x166e3a);
    bx(0.042, 0.15, 0.022, 0x38c978, 0, baseY + h * 0.76, oz + d / 2 + 0.012, 0x166e3a);

    // Side apothecary herb drying rack & giant carved jade gourd
    addCozyWallProps(mf, body, 0.23, baseY, 0.3, 'planter', woodCol);
    bx(0.14, 0.14, 0.08, 0x6b4426, 0.23, baseY, -0.34);
    m(gGourd(0.36), 0x56a88a, -0.23, baseY - 0.002, 0.3, 0, { roughness: 0.38 });
    if (tr >= 2) {
      addLanternPost(mf, body, -0.36, baseY, 0.35, 0.24, wear);
      addLanternPost(mf, body, 0.36, baseY, 0.35, 0.24, wear);
    }
    const orbs: THREE.Mesh[] = [];
    if (tr >= 3) {
      for (const s of [-1, 1]) orbs.push(m(gOcta(0.055, 0), 0x66ff99, s * 0.3, baseY + 0.26, 0.34, 0x1a8a4a));
      markNoBatch(...orbs);
      root.userData.an = (_dt: number, tm: number) => {
        orbs.forEach((o, k) => {
          o.position.y = baseY + 0.26 + Math.sin(tm * 2.5 + k * 2) * 0.055;
          o.rotation.y = tm * 1.4 + k;
        });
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
  const woodCol = pick([0x4a2d17, 0x56341a, 0x422814]);
  const wear = Math.max(0.72, 1.02 - Math.min(4, l) * 0.08);

  if (t === 28) {
    // 🏚️ Ancient Ruined Xianxia Villager Dormitory (หอพักชาวบ้านโบราณผุพัง — ไม้เก่าคร่ำคร่า ผนังร้าว มีมอสเกาะ หลังคาแหว่งเท่ๆ และเตียงนอนเรียงเปิดโล่ง)
    const dormWear = 0.82;
    const w = 0.92;
    const d = 0.86;
    const plinthH = 0.046;
    const plinthBaseY = -0.002;
    const deckY = plinthBaseY + plinthH;
    const trimWood = 0x3b2414;
    const beamWood = 0x4d311b;
    const agedPlaster = 0xc5b89d;
    const rCol = pick([0x434852, 0x52453c, 0x3c4a46]);
    const tarnishBronze = 0x6c572f;

    // 1. Cracked ancient courtyard plinth + raised plank deck + cleanly separated entry stone step + corner moss/rubble
    addBrokenPlinth(mf, body, w, plinthH, d, 0x8f8877, 0, plinthBaseY, 0, dormWear, false);
    mkMesh(gBox(w - 0.06, 0.01, d - 0.06), 0x5c3e26, 0, deckY + 0.006, 0, body, 0, { roughness: 0.92, tex: 'wood' }, mf);
    // Crooked weathered overlay floorboards & dark floor seam cracks seated cleanly on top of deck
    for (const [fx, fz, fw, fd, ry] of [
      [-0.24, 0.18, 0.22, 0.06, 0.06],
      [0.18, -0.1, 0.2, 0.055, -0.05],
      [-0.02, 0.25, 0.26, 0.05, 0.03],
    ] as [number, number, number, number, number][]) {
      const pBoard = mkMesh(
        gBox(fw, 0.005, fd),
        pick(WEATHER_WOOD_COLS),
        fx,
        deckY + 0.0135,
        fz,
        body,
        0,
        { roughness: 0.94, tex: 'wood', ...GROUND_STEP_MAT },
        mf
      );
      pBoard.rotation.y = ry;
    }
    addPlinthWeathering(mf, body, w, d, deckY + 0.012, 0, 0, dormWear, true, true);
    addWeatheredStairStep(mf, body, 0.42, 0.038, 0.105, 0x9e9582, 0, 0.002, d * 0.5 + 0.062, dormWear);
    addGardenBorder(mf, body, w, d, 0.006, 0, -0.14, true);

    // 2. Six ancient weathered timber pillars with split cores, tarnished bronze collars & crooked eaves beams
    const px = 0.4;
    const pz = 0.365;
    const pH = 0.44;
    for (const sx of [-1, 1] as const) {
      for (const sz of [-1, 0, 1] as const) {
        addAncientPillar(mf, body, sx * px, deckY, sz * pz, pH, sz === 0 ? 0.02 : 0.023, beamWood, dormWear);
        mkMesh(
          gCyl(0.027, 0.029, 0.016, 6),
          tarnishBronze,
          sx * px,
          deckY + pH - 0.038,
          sz * pz,
          body,
          0,
          { roughness: 0.62, metalness: 0.35 },
          mf
        );
      }
      const sideBeam = mkMesh(gBox(0.028, 0.026, pz * 2 + 0.03), trimWood, sx * px, deckY + pH - 0.014, 0, body, 0, { roughness: 0.9, tex: 'wood' }, mf);
      if (sx < 0) sideBeam.rotation.x = 0.022;
    }
    const frontBeam = mkMesh(gBox(px * 2 + 0.03, 0.026, 0.028), trimWood, 0, deckY + pH - 0.015, pz, body, 0, { roughness: 0.9, tex: 'wood' }, mf);
    frontBeam.rotation.z = -0.018;
    mkMesh(gBox(px * 2 + 0.03, 0.026, 0.028), trimWood, 0, deckY + pH - 0.014, -pz, body, 0, { roughness: 0.9, tex: 'wood' }, mf);

    // 3. Cracked ancient rear & half-side walls with exposed brick, torn-paper windows & broken front-wing railings
    const wallH = pH - 0.024;
    mkMesh(gBox(px * 2 - 0.02, wallH, 0.032), agedPlaster, 0, deckY + wallH * 0.5, -pz, body, 0, { roughness: 0.95 }, mf);
    mkMesh(gBox(px * 2 - 0.02, 0.032, 0.038), trimWood, 0, deckY + 0.016, -pz, body, 0, { roughness: 0.9, tex: 'wood' }, mf);
    addWallWeathering(mf, body, px * 2 - 0.02, wallH, 0.036, deckY, 0, -pz, dormWear);
    addTimberWindow(mf, body, -0.18, deckY + wallH * 0.56, -pz - 0.008, 0.115, 0.115, Math.PI, dormWear);
    addTimberWindow(mf, body, 0.18, deckY + wallH * 0.56, -pz - 0.008, 0.115, 0.115, Math.PI, dormWear);

    for (const sx of [-1, 1] as const) {
      mkMesh(gBox(0.03, wallH, 0.38), agedPlaster, sx * px, deckY + wallH * 0.5, -pz * 0.45, body, 0, { roughness: 0.95 }, mf);
      addWallWeathering(mf, body, 0.032, wallH, 0.36, deckY, sx * px, -pz * 0.45, dormWear * 0.95);
      addTimberWindow(mf, body, sx * px + sx * 0.008, deckY + wallH * 0.56, -pz * 0.45, 0.1, 0.11, sx > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, dormWear);
      // Weathered front-side partial balustrade (left intact/crooked, right partially broken/missing rail)
      if (sx < 0) {
        const railSide = mkMesh(gBox(0.022, 0.115, 0.28), trimWood, sx * px, deckY + 0.064, pz * 0.55, body, 0, { roughness: 0.92, tex: 'wood' }, mf);
        railSide.rotation.x = 0.04;
      } else {
        mkMesh(gBox(0.022, 0.095, 0.14), pick(WEATHER_WOOD_COLS), sx * px, deckY + 0.052, pz * 0.36, body, 0, { roughness: 0.94, tex: 'wood' }, mf).rotation.z = 0.09;
      }
      // Small front-wing corner rail leaving full central entrance wide open for all 3 beds
      const wingRail = mkMesh(gBox(0.09, 0.016, 0.02), trimWood, sx * (px - 0.045), deckY + 0.125, pz, body, 0, { roughness: 0.9, tex: 'wood' }, mf);
      if (sx > 0) wingRail.rotation.z = -0.14;
    }

    // 4. Ancient mossy swept-eave roof + crooked upper ridge gable + askew warm lantern + snapped lantern cord
    const rf = addAncientRoof(mf, body, w + 0.04, d + 0.02, 0.2, deckY + pH, rCol, trimWood, false, 0, 0, dormWear);
    const ventY = rf.ridgeY - 0.042;
    const ventBox = mkMesh(gBox(0.36, 0.055, 0.22), trimWood, 0, ventY + 0.025, 0, body, 0, { roughness: 0.9, tex: 'wood' }, mf);
    ventBox.rotation.z = 0.025;
    const rfTop = addAncientRoof(mf, body, 0.44, 0.28, 0.1, ventY + 0.052, rCol, trimWood, false, 0, 0, dormWear * 0.9);
    const finial = mkMesh(gCyl(0.014, 0.026, 0.05, 6), tarnishBronze, 0, rfTop.ridgeY + 0.02, 0, body, 0, { roughness: 0.65, metalness: 0.4 }, mf);
    finial.rotation.z = -0.12;

    // Crooked weathered dormitory plaque + one warm glowing lantern (left) & snapped cord stub (right)
    const plaque = mkMesh(gBox(0.21, 0.048, 0.02), 0x2f1e11, 0, deckY + pH - 0.032, pz + 0.018, body, 0, { roughness: 0.92, tex: 'wood' }, mf);
    plaque.rotation.z = -0.075;
    const plaqueTrim = mkMesh(gBox(0.15, 0.022, 0.008), tarnishBronze, 0, deckY + pH - 0.032, pz + 0.028, body, 0x221806, { roughness: 0.55, metalness: 0.4 }, mf);
    plaqueTrim.rotation.z = -0.075;
    const lGlows: THREE.Mesh[] = [];
    addHangingLantern(mf, body, -(px - 0.04), deckY + pH - 0.012, pz + 0.034, 0.74, 0xffaa3e);
    const bulb = mkMesh(gOcta(0.018, 0), 0xffcc68, -(px - 0.04), deckY + pH - 0.056, pz + 0.034, body, 0xff8c1a, { roughness: 0.22 }, mf);
    bulb.castShadow = false;
    lGlows.push(bulb);
    // Snapped dangling bracket cord on the right eave
    const brokenCord = mkMesh(gCyl(0.005, 0.005, 0.042, 4), trimWood, px - 0.04, deckY + pH - 0.028, pz + 0.032, body, 0, { tex: 'wood' }, mf);
    brokenCord.rotation.z = 0.28;

    // 5. Three full-length ancient carved wooden cots aligned open-front so tired villagers walk straight in & sleep on them
    const bunkSpecs: [number, number][] = [
      [-0.26, 0x455c50],
      [0, 0x78402e],
      [0.26, 0x3b4d66],
    ];
    const bedSlots: BedSlotMeta[] = [];
    const bzPos = 0.01;
    const bunkLen = 0.68;
    const pillowLz = -0.256;
    for (const [bxPos, blanketCol] of bunkSpecs) {
      // Aged timber frame + slightly worn headboard & footboard posts seated cleanly above deckY + 0.011
      mkMesh(gBox(0.195, 0.036, bunkLen), beamWood, bxPos, deckY + 0.029, bzPos, body, 0, { roughness: 0.9, tex: 'wood' }, mf);
      mkMesh(gBox(0.202, 0.068, 0.022), trimWood, bxPos, deckY + 0.059, bzPos - bunkLen * 0.5 + 0.012, body, 0, { roughness: 0.9, tex: 'wood' }, mf);
      mkMesh(gBox(0.202, 0.044, 0.018), trimWood, bxPos, deckY + 0.047, bzPos + bunkLen * 0.5 - 0.01, body, 0, { roughness: 0.9, tex: 'wood' }, mf);
      // Woven straw sleeping mat + faded patched quilt + plump pillow
      mkMesh(gBox(0.172, 0.018, bunkLen - 0.045), 0xa8925e, bxPos, deckY + 0.055, bzPos, body, 0, { roughness: 0.9 }, mf);
      mkMesh(gBox(0.176, 0.016, 0.39), blanketCol, bxPos, deckY + 0.065, bzPos + 0.095, body, 0, { roughness: 0.9 }, mf);
      mkMesh(gBox(0.128, 0.024, 0.072), 0xded4bc, bxPos, deckY + 0.071, pillowLz, body, 0, { roughness: 0.85 }, mf);

      bedSlots.push({
        lx: bxPos,
        lz: bzPos,
        pillowLz,
        footInnerLz: bzPos + bunkLen * 0.5 - 0.019,
        topY: deckY + 0.075,
        entryLx: bxPos,
        entryLz: d * 0.5 + 0.19,
        bedYawLocal: 0,
      });
    }
    root.userData.bedSlots = bedSlots;

    // 6. Outer weathered props tucked cleanly outside the plinth with non-overlapping ground clearance
    const crX = w * 0.5 + 0.055;
    const crZ = d * 0.5 - 0.13;
    const crate = mkMesh(
      gBox(0.09, 0.064, 0.08),
      pick(WEATHER_WOOD_COLS),
      crX,
      0.034,
      crZ,
      body,
      0,
      { roughness: 0.92, tex: 'wood', ...GROUND_STEP_MAT },
      mf
    );
    crate.rotation.y = 0.28;
    const hat = mkMesh(gCone(0.062, 0.032, 7), 0xb09352, crX, 0.082, crZ, body, 0, { roughness: 0.92 }, mf);
    hat.rotation.z = -0.18;

    // Mossy ancient stone lantern at front-left courtyard corner clear of plinth & front step
    addLanternPost(mf, body, -(w * 0.5 + 0.046), 0.004, d * 0.5 + 0.048, 0.22, dormWear);

    markSolidCasters(root);
    markNoBatch(...lGlows);
    root.userData.an = (_dt: number, tm: number) => {
      lGlows.forEach((b, idx) => {
        const sc = 0.9 + Math.sin(tm * 3.6 + idx * 1.4) * 0.12;
        b.scale.setScalar(sc);
      });
    };
  } else if (t === 29 || t === 30 || t === 41 || t === 42 || t === 43 || t === 44 || t === 45) {
    // 🥋 Unified Martial Training Dummy (หุ่นเป้าฝึกมาตรฐานเดียวทุกสาย — วางบนลานฝึกใหญ่ข้างเกาะ)
    const dg = grp(body, 0, 0.025, 0);

    // Compact octagonal stone base plinth seated flush on the training yard flagstones
    mkMesh(gCyl(0.24, 0.27, 0.042, 8), 0x8f8776, 0, 0.021, 0, dg, 0, { roughness: 0.9, tex: 'stone' }, mf);
    mkMesh(gCyl(0.14, 0.17, 0.036, 8), 0xaba290, 0, 0.056, 0, dg, 0, { roughness: 0.88, tex: 'stone' }, mf);

    // Core hardwood stake
    mkMesh(gCyl(0.044, 0.05, 0.62, 6), 0x6b4426, 0, 0.34, 0, dg, 0, { roughness: 0.88, tex: 'wood' }, mf);

    // Bound woven-straw & padded leather chest torso
    mkMesh(gCyl(0.112, 0.122, 0.29, 8), 0xd4b468, 0, 0.39, 0, dg, 0, { roughness: 0.92, tex: 'none' }, mf);
    // Crimson/gold target chest sash & bullseye center seal
    mkMesh(gCyl(0.118, 0.118, 0.042, 8), 0xb8382c, 0, 0.38, 0, dg, 0, { roughness: 0.86 }, mf);
    const bull = mkMesh(gCyl(0.048, 0.048, 0.014, 8), GOLD_TRIM, 0, 0.44, 0.114, dg, 0x443008, { roughness: 0.35, metalness: 0.45 }, mf);
    bull.rotation.x = Math.PI * 0.5;

    // Horizontal hardwood sparring cross-arms with padded strike cuffs (slightly battle-tilted)
    const armBar = mkMesh(gBox(0.38, 0.038, 0.038), 0x5c391e, 0, 0.47, 0.01, dg, 0, { tex: 'wood' }, mf);
    armBar.rotation.z = rnd(-0.07, 0.07);
    for (const sx of [-1, 1] as const) {
      mkMesh(gCyl(0.032, 0.032, 0.055, 6), 0xc8a45a, sx * 0.165, 0.47, 0.01, dg, 0, { roughness: 0.9 }, mf).rotation.z =
        Math.PI * 0.5;
    }

    // Wrapped straw target head + crimson headband + crooked wooden cap
    mkMesh(gCyl(0.082, 0.088, 0.135, 8), 0xcfb168, 0, 0.605, 0, dg, 0, { roughness: 0.92, tex: 'none' }, mf);
    mkMesh(gCyl(0.086, 0.086, 0.024, 8), 0xa83228, 0, 0.625, 0, dg, 0, { roughness: 0.85 }, mf);
    const dummyCap = mkMesh(gCyl(0.068, 0.082, 0.028, 8), 0x684222, 0, 0.68, 0, dg, 0, { tex: 'wood' }, mf);
    dummyCap.rotation.z = rnd(-0.08, 0.08);

    // Subtle cracked stone stance peg, rubble chips & moss tuft beside ancient plinth
    mkMesh(gBox(0.11, 0.018, 0.08), 0x706858, 0, 0.01, 0.25, body, 0, { roughness: 0.92, tex: 'stone' }, mf);
    addLowPolyRubbleCluster(mf, body, -0.17, 0.024, 0.15, 0.04, 2);
    addLowPolyMossCluster(mf, body, 0.16, 0.024, -0.14, 0.52);

    markNoBatch(dg);
    batchStaticMeshes(dg);
    root.userData.an = (dt: number, tm: number) => {
      if (root.userData.hit > 0) {
        root.userData.hit -= dt;
        const amp = Math.min(1, root.userData.hit * 4);
        dg.rotation.z = Math.sin(tm * 22) * 0.13 * amp;
        dg.rotation.x = Math.cos(tm * 18) * 0.07 * amp;
      } else {
        dg.rotation.z *= 0.88;
        dg.rotation.x *= 0.88;
      }
    };
  } else if (t === 26) {
    // 🌉 Arched Timber Bridge with weathered stone bank abutments, uneven planks & crooked posts
    for (const sz of [-1, 1]) {
      addBrokenPlinth(mf, body, 0.62, 0.06, 0.12, 0xd4cbb6, 0, 0.0, sz * 0.46, wear, false);
    }
    for (let k = -3; k <= 3; k++) {
      const zPos = k * 0.135;
      const archY = 0.08 + Math.cos((k / 3.5) * (Math.PI / 2)) * 0.11;
      const pW = k === 1 ? 0.41 : 0.5;
      const plank = bx(pW, 0.032, 0.104, k === 1 ? pick(WEATHER_WOOD_COLS) : woodCol, k === 1 ? -0.03 : 0, archY, zPos);
      plank.rotation.x = -(k / 3.5) * 0.24 + (k === -1 ? 0.07 : 0);
      if (k === 1 || k === -2) plank.rotation.z = rnd(-0.06, 0.06);
      for (const s of [-1, 1]) {
        const bp = cy(0.021, k === 1 && s > 0 ? 0.12 : 0.18, woodCol, s * 0.27, archY, zPos, 0, 6);
        bp.rotation.z = rnd(-0.06, 0.06);
        if (k === -3 || k === 3) {
          m(gOcta(0.028, 0), GOLD_TRIM, s * 0.27, archY + 0.195, zPos, 0x443008);
        }
      }
    }
    for (const s of [-1, 1]) {
      const archRail = m(gTorus(0.46, 0.02, 4, 10, Math.PI * (s > 0 ? 0.46 : 0.62)), woodCol, s * 0.27, -0.15, 0);
      archRail.rotation.y = Math.PI / 2;
      archRail.rotation.z = Math.PI * 0.175;
    }
    addPlinthWeathering(mf, body, 0.62, 0.94, 0.058, 0, 0, wear, true);
  } else if (t === 31) {
    // 🔮 Five-Element Spirit Altar with inlaid rune deck, carved elemental pillars & dual rings
    const bH = 0.05;
    addBrokenPlinth(mf, body, 0.88, bH + 0.01, 0.88, 0xcbc2ae, 0, -0.01, 0, wear, false);
    addPlinthWeathering(mf, body, 0.84, 0.84, bH, 0, 0, wear, false, true);
    addBrokenCylPlinth(mf, body, 0.43, 0.065, 0xb5ac98, 0, bH - 0.003, 0, wear, 8);
    addBrokenCylPlinth(mf, body, 0.28, 0.042, 0xf0e6d2, 0, bH + 0.058, 0, wear * 0.85, 8);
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
      addAncientPillar(mf, body, Math.sin(a) * rad, bH + 0.058, Math.cos(a) * rad, ph, 0.028, 0xeae0ca, wear);
      m(gOcta(0.042, 0), c, Math.sin(a) * rad, bH + 0.06 + ph + 0.045, Math.cos(a) * rad, c);
    });
    markNoBatch(cr, ring, ring2);
    root.userData.an = (_dt: number, tm: number) => {
      cr.rotation.y = tm * 1.4;
      cr.position.y = 0.47 + Math.sin(tm * 2.2) * 0.035;
      ring.rotation.z = -tm * 1.1;
      ring2.rotation.x = tm * 1.4;
    };
  } else if (t === 32) {
    // 🧪 Apothecary Cottage with weathered timber framing, shuttered windows, herb rack & bubbling cauldron
    const bH = 0.05;
    addBrokenPlinth(mf, body, 0.88, bH + 0.01, 0.88, 0xa39a87, 0, -0.01, 0, wear, false);
    const cw = 0.56;
    const cd = 0.44;
    const cx = -0.07;
    const cz = -0.08;
    addBrokenWall(mf, body, cw, hb, cd, 0xd8ccb4, cx, bH, cz, wear);
    for (const sx of [-1, 1]) addAncientPillar(mf, body, cx + sx * (cw / 2 + 0.03), bH, cz + cd / 2 + 0.025, hb, 0.02, woodCol, wear);
    addAncientRoof(mf, body, cw + 0.06, cd + 0.06, 0.22, bH + hb, pick(JADE_ROOF_COLS), 0x4a2d17, false, cx, cz, wear);
    addWallWeathering(mf, body, cw, hb, cd, bH, cx, cz, wear);
    addCozyWallProps(mf, body, cx - cw / 2 - 0.06, bH, cz + 0.04, 'planter', woodCol);
    addTimberDoor(mf, body, cx - 0.08, bH, cz + cd / 2, 0.12, 0.17, false, wear);
    addTimberWindow(mf, body, cx + 0.13, bH + hb * 0.56, cz + cd / 2, 0.1, 0.11, 0, wear);
    m(gCauldron(0.62), BRONZE_WARM, 0.27, bH + 0.024, 0.23, 0, { roughness: 0.48, metalness: 0.65 });
    m(gOcta(0.032, 0), 0xff7020, 0.27, bH + 0.018, 0.23, 0xd04000);
    cy(0.088, 0.02, 0x5ac46e, 0.27, bH + 0.162, 0.23, 0x227834, 8);
    addLanternPost(mf, body, -0.35, bH, 0.35, 0.22, wear);
  } else if (t === 33) {
    // 📜 Archive Pagoda Watchtower with grounded wrap-around balconies & weathered timber
    const bH = 0.055;
    addBrokenPlinth(mf, body, 0.88, bH + 0.01, 0.88, 0xa39a87, 0, -0.01, 0, wear, false);
    addPlinthWeathering(mf, body, 0.82, 0.82, bH, 0, 0, wear, false);
    let topY = bH;
    const tiers = 2 + l;
    for (let k = 0; k < tiers; k++) {
      const w = 0.54 - k * 0.07;
      const fh = 0.2;
      const tierWear = wear * (k === 0 ? 1 : 0.92);
      addBrokenWall(mf, body, w, fh, w, 0xd8ccb4, 0, topY, 0, tierWear);
      for (const sx of [-1, 1]) {
        addAncientPillar(mf, body, sx * (w / 2 + 0.028), topY, w / 2 + 0.028, fh, 0.017, woodCol, tierWear);
      }
      if (k === 0) {
        addTimberDoor(mf, body, 0, topY, w / 2, 0.12, 0.155, false, wear);
      } else {
        addTimberWindow(mf, body, 0, topY + fh * 0.52, w / 2, w * 0.36, 0.085, 0, tierWear);
      }
      const isTop = k === tiers - 1;
      const rf = addAncientRoof(mf, body, w + 0.04, w + 0.04, isTop ? 0.15 : 0.085, topY + fh, pick(SLATE_ROOF_COLS), 0x4a2d17, false, 0, 0, tierWear);
      addWallWeathering(mf, body, w, fh, w, topY, 0, 0, tierWear);
      if (!isTop) {
        const deckY = rf.ridgeY - 0.042;
        const nextW = 0.54 - (k + 1) * 0.07;
        bx(nextW * 0.9, 0.072, nextW * 0.9, 0x2a1d14, 0, deckY - 0.055, 0, 0, { tex: 'wood' });
        addBrokenPlinth(mf, body, nextW + 0.05, 0.03, nextW + 0.05, 0x4a2d17, 0, deckY, 0, tierWear, true);
        topY = deckY + 0.03;
      } else {
        topY = rf.ridgeY;
      }
    }
    m(gOcta(0.046, 0), BRONZE_WARM, 0, topY + 0.032, 0, 0x332206);
    addLanternPost(mf, body, 0.34, bH, 0.34, 0.24, wear);
  } else if (t === 34) {
    // 🛶 Timber Sky Pier with mooring bollards & cargo barrels + Floating Ornate Xianxia Sky-Caravel
    const bH = 0.055;
    addBrokenPlinth(mf, body, 0.88, bH + 0.01, 0.88, woodCol, 0, -0.01, 0, wear, true);
    // Plank deck lines + uneven/snapped deck planks & mooring bollards
    for (let k = -3; k <= 3; k++) {
      const len = k === 2 || k === -3 ? 0.7 : 0.84;
      const dp = bx(len, 0.008, 0.08, k === 2 ? pick(WEATHER_WOOD_COLS) : 0x7a5230, k === 2 ? -0.05 : 0, bH + 0.004, k * 0.115);
      if (k === 2 || k === -1) dp.rotation.y = rnd(-0.04, 0.04);
    }
    addPlinthWeathering(mf, body, 0.82, 0.82, bH + 0.006, 0, 0, wear, true);
    bx(0.14, 0.12, 0.14, 0x8a5e34, -0.28, bH, 0.28);
    cy(0.048, 0.1, 0x6b4426, -0.14, bH, 0.33, 0, 6);
    for (const x of [-0.38, 0.38]) {
      for (const z of [-0.38, 0.38]) {
        const bp = cy(0.028, 0.18, woodCol, x, bH - 0.004, z, 0, 6);
        bp.rotation.z = rnd(-0.06, 0.06);
        m(gOcta(0.022, 0), GOLD_TRIM, x, bH + 0.185, z, 0x443008);
      }
    }
    addLanternPost(mf, body, 0.32, bH, 0.34, 0.32, wear);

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
    addAncientRoof(mf, boat, 0.21, 0.22, 0.09, 0.18, pick(SLATE_ROOF_COLS), 0x5c391e, true, -0.11, 0, 0.5);
    mkMesh(gCyl(0.014, 0.016, 0.46, 5), 0x5c391e, 0.09, 0.28, 0, boat, 0, { tex: 'wood' }, mf);
    mkMesh(gBox(0.016, 0.28, 0.24), 0xfff3d8, 0.11, 0.32, 0, boat, 0x775522, {}, mf);
    for (const ry of [0.23, 0.32, 0.41]) {
      mkMesh(gBox(0.024, 0.012, 0.255), 0x5c391e, 0.11, ry, 0, boat, 0, { tex: 'wood' }, mf);
    }
    markNoBatch(boat);
    batchStaticMeshes(boat);
    root.userData.an = (_dt: number, tm: number) => {
      boat.position.y = 0.74 + Math.sin(tm * 1.6) * 0.05;
      boat.rotation.z = Math.sin(tm * 1.1) * 0.055;
    };
  } else if (t === 0) {
    // 🌾 Spirit Rice/Wheat Plot with wooden irrigation trough & scarecrow/spirit crystal stake
    addBrokenPlinth(mf, body, 0.86, 0.09, 0.86, woodCol, 0, -0.01, 0, wear, true);
    bx(0.76, 0.02, 0.76, 0x4d3422, 0, 0.072, 0);
    addPlinthWeathering(mf, body, 0.84, 0.84, 0.078, 0, 0, wear, true);
    for (let k = -1; k < 2; k++) {
      bx(0.68, 0.1 + 0.08 * l, 0.15, l > 2 ? 0xe5c45c : pick([0x4ca652, 0x5bb25c]), 0, 0.08, k * 0.25);
    }
    cy(0.012, 0.28, woodCol, 0.34, 0.08, 0.34, 0, 4);
    m(gOcta(0.026, 0), 0xffe066, 0.34, 0.37, 0.34, 0x886600);
  } else if (t === 1) {
    // ⛲ Ancient Weathered Spirit Well with crooked wooden windlass roof over glowing spring
    const h = 0.3;
    const wellWear = Math.max(0.76, wear);
    addBrokenCylPlinth(mf, body, 0.29 + 0.04 * l, h + 0.01, 0x9b9280, 0, -0.01, 0, wellWear, 8);
    const wellWater = cy(0.2 + 0.03 * l, 0.04, 0x35b8e8, 0, h, 0, 0x0a4a66, 8);
    wellWater.receiveShadow = false;
    for (const sx of [-1, 1]) addAncientPillar(mf, body, sx * 0.24, h, 0, 0.28, 0.018, 0x4a2d17, wellWear);
    const windlass = cy(0.014, 0.52, 0x5c391e, 0, h + 0.24, 0, 0, 5);
    windlass.rotation.z = Math.PI / 2 + 0.04;
    addAncientRoof(mf, body, 0.56, 0.28, 0.14, h + 0.27, 0x33495c, 0x4a2d17, false, 0, 0, wellWear);
    addPlinthWeathering(mf, body, 0.56, 0.56, 0.02, 0, 0, wellWear, false);
    addGardenBorder(mf, body, 0.56, 0.56, 0, 0, 0, false);
  } else if (t === 3) {
    const bH = 0.06;
    const h = 0.42 + 0.11 * l;
    const w = 0.66;
    const d = 0.66;
    addBrokenPlinth(mf, body, 0.84, bH + 0.01, 0.84, 0xa39a87, 0, -0.01, 0, wear, false);
    addBrokenWall(mf, body, w, h, d, 0xd8ccb4, 0, bH, 0, wear);
    for (const sx of [-1, 1]) {
      addAncientPillar(mf, body, sx * (w / 2 + 0.028), bH, d / 2 + 0.028, h, 0.02, woodCol, wear);
      addTimberWindow(mf, body, sx * 0.19, bH + h * 0.54, d / 2, 0.1, 0.12, 0, wear);
    }
    addTimberDoor(mf, body, 0, bH, d / 2, 0.14, 0.2, l >= 3, wear);
    addGardenBorder(mf, body, w, d, bH, 0, 0, false);
    addAncientRoof(mf, body, w + 0.05, d + 0.05, 0.26, bH + h, pick(WARM_ROOF_COLS), 0x4a2d17, false, 0, 0, wear);
    addWallWeathering(mf, body, w, h, d, bH, 0, 0, wear);
  } else if (t === 4) {
    // 📦 Open-Air Ancient Dilapidated Storehouse Pavilion (หอคลังโบราณ — เปิดโล่งเห็นเสบียงภายใน ชัดเจน ไม่ลอย)
    const tier = Math.min(3, Math.max(0, l - 1));
    const storeWear = Math.max(0.76, 0.96 - tier * 0.045);
    const darkWood = 0x4a2d17;
    const bH = 0.058;
    const plat = 0.82 + tier * 0.035;
    const w = 0.58 + tier * 0.045;
    const h = 0.3 + tier * 0.045;
    const d = 0.5 + tier * 0.035;
    const rCol = tier >= 2 ? pick([0x32495e, 0x2c4054]) : pick([0x7a3b2a, 0x6e3526]);

    // Cracked & mossy ancient stone dais + chipped entry threshold (clear of ground tiles & stepping stones)
    addBrokenPlinth(mf, body, plat, bH + 0.004, plat, 0x9b9280, 0, -0.002, 0, storeWear, false);
    addWeatheredStairStep(mf, body, 0.3, 0.038, 0.08, 0xb3aa98, 0, 0.002, plat * 0.5 + 0.048, storeWear);
    addPlinthWeathering(mf, body, plat, plat, bH + 0.002, 0, 0, storeWear, false, true);

    // Open-air heavy timber pillars & top tie-beams (no enclosing walls!)
    const px = w * 0.48;
    const pz = d * 0.48;
    for (const sx of [-1, 1] as const) {
      for (const sz of [-1, 1] as const) {
        addAncientPillar(mf, body, sx * px, bH, sz * pz, h, 0.023, darkWood, storeWear);
      }
      if (tier >= 2) {
        addAncientPillar(mf, body, sx * px, bH, 0, h, 0.02, darkWood, storeWear);
      }
      // Side tie-beams under roof eaves
      const sideBeam = bx(0.028, 0.028, d + 0.04, pick(WEATHER_WOOD_COLS), sx * px, bH + h - 0.028, 0, 0, { tex: 'wood' });
      if (sx > 0) sideBeam.rotation.x = 0.022;
      // Low broken stone/wood side curb only (keeps pavilion wide open)
      const lowCurb = bx(0.032, 0.048, d * 0.62, pick(WEATHER_STONE_COLS), sx * px, bH - 0.002, -d * 0.12, 0, { tex: 'stone' });
      if (sx < 0) lowCurb.rotation.x = -0.04;
    }
    for (const sz of [-1, 1] as const) {
      bx(w + 0.04, 0.028, 0.028, darkWood, 0, bH + h - 0.028, sz * pz, 0, { tex: 'wood' });
    }
    // Low broken rear parapet + weathered open wooden storage shelf at back only
    bx(w * 0.78, 0.055, 0.036, 0x8f8776, -w * 0.05, bH - 0.002, -pz, 0, { tex: 'stone' });
    const shelfPlank = bx(w * 0.62, 0.016, 0.09, pick(WEATHER_WOOD_COLS), 0, bH + 0.125, -pz + 0.06, 0, { tex: 'wood' });
    shelfPlank.rotation.z = -0.03;
    for (const sx of [-1, 1] as const) {
      bx(0.02, 0.13, 0.02, darkWood, sx * (w * 0.26), bH, -pz + 0.06, 0, { tex: 'wood' });
    }

    // Crooked hanging lantern at front-left pillar + weathered wooden storehouse plaque under front eave
    addHangingLantern(mf, body, -px - 0.018, bH + h - 0.015, pz + 0.025, 0.7, 0xc84030);
    const sign = bx(0.16, 0.04, 0.018, 0x3b2616, 0, bH + h - 0.035, pz + 0.02, 0, { tex: 'wood' });
    sign.rotation.z = 0.05;
    bx(0.11, 0.02, 0.008, BRONZE_WARM, 0, bH + h - 0.015, pz + 0.03, 0x332206).rotation.z = 0.05;

    // Grounded ancient tiled roof resting directly on pillar tie-beams (zero floating upper tier!)
    const rf = addAncientRoof(mf, body, w + 0.08, d + 0.08, 0.19 + tier * 0.015, bH + h, rCol, darkWood, false, 0, 0, storeWear);

    // At tier >= 2, add a grounded stone lantern post on the dais & tarnished ridge finial embedded directly into rf.ridgeY
    if (tier >= 2) {
      const finial = m(gCyl(0.014, 0.028, 0.075, 6), BRONZE_WARM, 0, rf.ridgeY + 0.028, 0, 0x332206, { roughness: 0.58, metalness: 0.55 });
      finial.rotation.z = -0.06;
      addLanternPost(mf, body, -plat * 0.39, bH, plat * 0.39, 0.2, storeWear);
    }

    // Stored provisions clearly visible inside the open-air pavilion:
    // 1. Back-left: stacked timber logs + weathered wooden supply crate
    addCozyWallProps(mf, body, -w * 0.22, bH, -d * 0.14, 'logs', darkWood);
    const inCrate = bx(0.092, 0.076, 0.084, pick(WEATHER_WOOD_COLS), -w * 0.2, bH - 0.002, d * 0.12);
    inCrate.rotation.y = 0.24;

    // 2. Back-right: spirit-stone ore pile with glowing crystal shard
    const st1 = m(gDodeca(0.056, 0), 0x7c838a, w * 0.22, bH + 0.044, -d * 0.14, 0, { roughness: 0.88, flatShading: true, tex: 'stone' });
    st1.scale.set(1.14, 0.78, 1.0);
    m(gCone(0.018, 0.064, 5), 0x62d6ef, w * 0.22, bH + 0.09, -d * 0.14, 0x166d8c, { roughness: 0.22 }).rotation.z = 0.25;

    // 3. Shelf & center-back: tied burlap earth/grain sacks
    const sack1 = cy(0.036, 0.074, 0xa88652, 0.02, bH, -d * 0.06, 0, 6);
    sack1.rotation.z = 0.12;
    m(gCone(0.026, 0.032, 6), 0xb89660, 0.012, bH + 0.086, -d * 0.06);
    const shelfJar = cy(0.024, 0.048, 0x7a5030, -0.06, bH + 0.135, -pz + 0.06, 0, 6);
    shelfJar.rotation.z = -0.08;

    // 4. Front-right inside: woven bamboo grain basket + crooked crate
    const basket = cy(0.048, 0.062, 0x9e7136, w * 0.21, bH, d * 0.15, 0, 7);
    basket.rotation.z = -0.06;
    const grain = sp(0.04, 0xd8b14c, w * 0.21, bH + 0.062, d * 0.15);
    grain.scale.set(1.0, 0.56, 1.0);

    // 5. Front-left corner & perimeter weathering: glazed earthenware water urn, moss & chipped rubble
    const jar = cy(0.044, 0.078, 0x355c7d, -w * 0.34, bH, d * 0.3, 0x0e2840, 6);
    jar.rotation.z = 0.085;
    cy(0.036, 0.014, 0x42bce8, -w * 0.34, bH + 0.08, d * 0.3, 0x157ca6, 6);
    // 6. Central-front Processing Workbench & Steaming Clay Pot (โต๊ะแปรรูปในโรงคลัง)
    bx(0.22, 0.095, 0.13, 0x6b4426, -0.02, bH, d * 0.08, 0, { tex: 'wood' });
    bx(0.24, 0.02, 0.15, 0x8a5e34, -0.02, bH + 0.095, d * 0.08, 0, { tex: 'wood' });
    cy(0.038, 0.056, 0x4b535e, -0.07, bH + 0.11, d * 0.08, 0, 7);
    bx(0.058, 0.036, 0.05, 0x707882, 0.04, bH + 0.11, d * 0.08, 0, { metalness: 0.45 });
    addLowPolyMossCluster(mf, body, w * 0.38, bH, d * 0.34, 0.72);
    addLowPolyRubbleCluster(mf, body, plat * 0.34, bH, -plat * 0.34, 0.04, 3);
  } else if (t === 2) {
    const bH = 0.06;
    const h = [0.48, 0.66, 0.82, 1.45][l - 1];
    const w = 0.52 + 0.03 * l;
    const d = 0.5 + 0.03 * l;
    const rCol = l >= 3 ? pick(SLATE_ROOF_COLS) : pick(WARM_ROOF_COLS);
    addBrokenPlinth(mf, body, Math.max(w + 0.2, 0.84), bH + 0.01, Math.max(d + 0.12, 0.78), l === 3 ? 0xa39a87 : woodCol, 0, -0.01, 0, wear, l !== 3);
    addBrokenWall(mf, body, w, h, d, 0xd8ccb4, 0, bH, 0, wear);
    addGardenBorder(mf, body, w, d, bH, 0, 0, false);
    addAncientRoof(mf, body, w, d, 0.26, bH + h, rCol, 0x4a2d17, false, 0, 0, wear);
    addWallWeathering(mf, body, w, h, d, bH, 0, 0, wear);
    addCozySideAwning(mf, body, w / 2, 1, bH, 0, d * 0.6, Math.min(0.32, h * 0.65), woodCol, rCol, 0.085, wear);
    addTimberDoor(mf, body, 0, bH, d / 2, 0.13, 0.19, l >= 3, wear);
    addTimberWindow(mf, body, 0, bH + h * 0.66, d / 2, 0.11, 0.12, 0, wear);
  } else {
    const bH = 0.045;
    addBrokenPlinth(mf, body, 0.84, bH + 0.01, 0.84, 0xa39a87, 0, -0.01, 0, wear, false);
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
        addLanternPost(mf, body, 0.24, bH, 0.22, 0.18, 0.78);
      } else if (t === 21) {
        // ⛲ Decorative Two-Tier Courtyard Fountain with splash crystals (water cleanly recessed inside rim & +0.03 above plinth disc)
        addBrokenCylPlinth(mf, body, 0.39, 0.12, 0xb5ac98, 0, bH - 0.004, 0, 0.78, 8);
        const cfPool = cy(0.285, 0.04, 0x4fc3f7, 0, bH + 0.122, 0, 0x1a6a99, 8);
        cfPool.receiveShadow = false;
        cy(0.065, 0.28, 0xc9bfa8, 0, bH + 0.14, 0, 0, 6);
        addBrokenCylPlinth(mf, body, 0.16, 0.04, 0xb5ac98, 0, bH + 0.28, 0, 0.72, 8);
        m(gOcta(0.08, 0), 0xbfefff, 0, bH + 0.47, 0, 0x4488aa);
        addPlinthWeathering(mf, body, 0.78, 0.78, bH, 0, 0, 0.78, false);
      } else if (t === 25) {
        // 🔥 Cozy Hearth Fire Pit with logs, stones & sitting benches
        for (let k = 0; k < 7; k++) {
          const a = k * 0.9;
          sp(0.052, pick(WEATHER_STONE_COLS), Math.sin(a) * 0.2, bH + 0.02, Math.cos(a) * 0.2);
        }
        for (const sz of [-1, 1]) bx(0.28, 0.055, 0.08, woodCol, 0, bH, sz * 0.34);
        const f1 = m(gCone(0.11, 0.3, 5), 0xff7a1a, 0, bH + 0.17, 0, 0xff5500);
        const f2 = m(gCone(0.06, 0.18, 5), 0xffd23a, 0, bH + 0.13, 0, 0xffaa00);
        markNoBatch(f1, f2);
        root.userData.an = (_dt: number, tm: number) => {
          f1.scale.y = 0.85 + Math.sin(tm * 13) * 0.18;
          f2.scale.y = 0.9 + Math.sin(tm * 16 + 1) * 0.2;
        };
      } else {
        const bw = 0.52;
        const bd = 0.52;
        const bh = 0.34;
        addBrokenWall(mf, body, bw, bh, bd, 0xd8ccb4, 0, bH, 0, 0.8);
        addTimberDoor(mf, body, 0, bH, bd / 2, 0.13, 0.18, false, 0.8);
        addGardenBorder(mf, body, bw, bd, bH, 0, 0, false);
        addAncientRoof(mf, body, bw + 0.04, bd + 0.04, 0.22, bH + bh, pick(WARM_ROOF_COLS), 0x4a2d17, false, 0, 0, 0.8);
        addWallWeathering(mf, body, bw, bh, bd, bH, 0, 0, 0.8);
      }
    } else {
      const bw = 0.58;
      const bd = 0.48;
      const rCol = pick(WARM_ROOF_COLS);
      addBrokenWall(mf, body, bw, hb, bd, 0xd8ccb4, 0, bH, 0, wear);
      addGardenBorder(mf, body, bw, bd, bH, 0, 0, false);
      addAncientRoof(mf, body, bw + 0.04, bd + 0.04, 0.22, bH + hb, rCol, 0x4a2d17, false, 0, 0, wear);
      addWallWeathering(mf, body, bw, hb, bd, bH, 0, 0, wear);
      if (maybe(0.65)) addCozyWallProps(mf, body, -bw / 2 - 0.06, bH, 0.04, 'planter', woodCol);
      addTimberDoor(mf, body, -0.06, bH, bd / 2, 0.14, 0.18, l >= 4, wear);
      addTimberWindow(mf, body, 0.16, bH + hb * 0.56, bd / 2, 0.09, 0.11, 0, wear);
    }
  }
}

function buildDiscipleHouseMesh(
  ln: number,
  lv: number,
  body: THREE.Group,
  root: THREE.Group,
  mf: ReturnType<typeof createLocalMatFactory>
) {
  const houseLv = Math.max(1, Math.min(5, Math.round(lv || 1)));
  // Palette & structural parameters per lineage (-1 = novice, 0..5 = lineages)
  const cfg = (() => {
    switch (ln) {
      case 0: // Sword
        return {
          deckCol: 0xb8ad9a,
          isWoodDeck: false,
          pillarCol: 0x8e2420,
          pillarR: 0.021,
          roofCol: 0x2c3e50,
          trimWood: 0x4b1d18,
          goldTrim: true,
          bedMat: 0x9e2c26,
          bedBlanket: 0x3b4859,
          cushionCol: 0xc2382e,
          lanternCol: 0xff5a3c,
        };
      case 1: // Body
        return {
          deckCol: 0x8f887b,
          isWoodDeck: false,
          pillarCol: 0x54331d,
          pillarR: 0.025,
          roofCol: 0x9c552b,
          trimWood: 0x422612,
          goldTrim: false,
          bedMat: 0x6b4228,
          bedBlanket: 0x8f5d38,
          cushionCol: 0xa65f30,
          lanternCol: 0xff8a30,
        };
      case 2: // Element
        return {
          deckCol: 0xdcd7ca,
          isWoodDeck: false,
          pillarCol: 0x4d8c8a,
          pillarR: 0.02,
          roofCol: 0x267e8c,
          trimWood: 0x2a5458,
          goldTrim: true,
          bedMat: 0x4ea6c8,
          bedBlanket: 0x80d4ec,
          cushionCol: 0x368eb8,
          lanternCol: 0x48dcff,
        };
      case 3: // Alchemy
        return {
          deckCol: 0x9a6d43,
          isWoodDeck: true,
          pillarCol: 0x2e7d5b,
          pillarR: 0.021,
          roofCol: 0x286e50,
          trimWood: 0x2b5038,
          goldTrim: true,
          bedMat: 0x459268,
          bedBlanket: 0x76b888,
          cushionCol: 0x397a54,
          lanternCol: 0x4be884,
        };
      case 4: // Formation
        return {
          deckCol: 0x494f63,
          isWoodDeck: false,
          pillarCol: 0x2c3c68,
          pillarR: 0.02,
          roofCol: 0x28365c,
          trimWood: 0x1e2845,
          goldTrim: true,
          bedMat: 0x3e4d82,
          bedBlanket: 0x5d72b5,
          cushionCol: 0x485896,
          lanternCol: 0x88b4ff,
        };
      case 5: // Steward / Craft
        return {
          deckCol: 0x8d5e34,
          isWoodDeck: true,
          pillarCol: 0x4f3018,
          pillarR: 0.022,
          roofCol: 0xa64b2e,
          trimWood: 0x4a2a14,
          goldTrim: true,
          bedMat: 0xc27b38,
          bedBlanket: 0xd99b52,
          cushionCol: 0xb56d2c,
          lanternCol: 0xffb84d,
        };
      case 6: // Heavy Blade (สายดาบยักษ์)
        return {
          deckCol: 0x6b605c,
          isWoodDeck: false,
          pillarCol: 0x5c2018,
          pillarR: 0.026,
          roofCol: 0x70261e,
          trimWood: 0x3b1812,
          goldTrim: true,
          bedMat: 0x8a2c22,
          bedBlanket: 0x4a3836,
          cushionCol: 0xb53c2e,
          lanternCol: 0xff6e38,
        };
      case 7: // Spear (สายทวน)
        return {
          deckCol: 0xb8c0c8,
          isWoodDeck: false,
          pillarCol: 0x2f5a78,
          pillarR: 0.021,
          roofCol: 0x264b68,
          trimWood: 0x243b4c,
          goldTrim: true,
          bedMat: 0x3a6f92,
          bedBlanket: 0x88b4cc,
          cushionCol: 0x4d88ad,
          lanternCol: 0x70c8ff,
        };
      case 8: // Repeater (สายปืนกล)
        return {
          deckCol: 0x826c52,
          isWoodDeck: true,
          pillarCol: 0x7a5426,
          pillarR: 0.021,
          roofCol: 0x4c5864,
          trimWood: 0x422d16,
          goldTrim: true,
          bedMat: 0xa66a2e,
          bedBlanket: 0x5c6874,
          cushionCol: 0xc47e36,
          lanternCol: 0xffc642,
        };
      case 9: // Taoist (สายนักพรต)
        return {
          deckCol: 0x90809c,
          isWoodDeck: false,
          pillarCol: 0x5e347a,
          pillarR: 0.02,
          roofCol: 0x462866,
          trimWood: 0x321c48,
          goldTrim: true,
          bedMat: 0x744496,
          bedBlanket: 0xb48ad4,
          cushionCol: 0x8a58ad,
          lanternCol: 0xd69eff,
        };
      case 10: // Aura Fist (สายหมัดปราณ)
        return {
          deckCol: 0x9c8266,
          isWoodDeck: false,
          pillarCol: 0x964c1a,
          pillarR: 0.024,
          roofCol: 0xb05a1c,
          trimWood: 0x4c280e,
          goldTrim: true,
          bedMat: 0xc86d24,
          bedBlanket: 0xe69f4c,
          cushionCol: 0xd87a2e,
          lanternCol: 0xffa630,
        };
      case 11: // Shadow (สายเงา)
        return {
          deckCol: 0x3c3e4c,
          isWoodDeck: false,
          pillarCol: 0x262436,
          pillarR: 0.019,
          roofCol: 0x201e30,
          trimWood: 0x161422,
          goldTrim: false,
          bedMat: 0x38324c,
          bedBlanket: 0x584e74,
          cushionCol: 0x483f62,
          lanternCol: 0xa876ff,
        };
      case 12: // Emerald Titan (สายยักษ์มรกต)
        return {
          deckCol: 0x5e7c64,
          isWoodDeck: false,
          pillarCol: 0x2c7844,
          pillarR: 0.026,
          roofCol: 0x462a68,
          trimWood: 0x264e32,
          goldTrim: false,
          bedMat: 0x389c56,
          bedBlanket: 0x6ee88c,
          cushionCol: 0x523478,
          lanternCol: 0x4dff88,
        };
      default: // -1 Novice
        return {
          deckCol: 0x9b7448,
          isWoodDeck: true,
          pillarCol: 0x6b8e4e,
          pillarR: 0.019,
          roofCol: 0x86613d,
          trimWood: 0x5c3e20,
          goldTrim: false,
          bedMat: 0xcab276,
          bedBlanket: 0x6b9484,
          cushionCol: 0x7aa078,
          lanternCol: 0xffc66b,
        };
    }
  })();

  const w = 0.88 + (houseLv >= 3 ? 0.04 : 0);
  const d = 0.86 + (houseLv >= 3 ? 0.04 : 0);
  const plinthH = 0.044 + (houseLv - 1) * 0.008;
  const plinthBaseY = -0.002;
  const deckY = plinthBaseY + plinthH;
  const ruinWear = Math.max(0.56, 0.84 - (houseLv - 1) * 0.06);
  const agedDeckCol = dimColor(cfg.deckCol, 0.78);
  const agedPillarCol = dimColor(cfg.pillarCol, 0.84);
  const agedRoofCol = dimColor(cfg.roofCol, 0.82);
  const agedTrimCol = dimColor(cfg.trimWood, 0.8);
  const tarnishBronze = 0x765e32;

  // 1. Cracked ancient terrace plinth + weathered stone front step + corner moss & rubble
  addBrokenPlinth(mf, body, w, plinthH, d, agedDeckCol, 0, plinthBaseY, 0, ruinWear, cfg.isWoodDeck);
  if (cfg.isWoodDeck) {
    for (const [fx, fz, fw, fd, ry] of [
      [-0.16, 0.22, 0.22, 0.055, 0.05],
      [0.14, -0.12, 0.2, 0.05, -0.06],
    ] as [number, number, number, number, number][]) {
      const pBoard = mkMesh(
        gBox(fw, 0.006, fd),
        pick(WEATHER_WOOD_COLS),
        fx,
        deckY + 0.004,
        fz,
        body,
        0,
        { roughness: 0.94, tex: 'wood', ...GROUND_STEP_MAT },
        mf
      );
      pBoard.rotation.y = ry;
    }
  }
  addPlinthWeathering(mf, body, w, d, deckY + 0.004, 0, 0, ruinWear, cfg.isWoodDeck, true);
  addWeatheredStairStep(mf, body, 0.36, 0.036, 0.105, cfg.isWoodDeck ? 0x998e7b : agedDeckCol, 0, 0.002, d * 0.5 + 0.06, ruinWear);

  // Subtle corner garden tufts at outer back corners so front & sides stay cleanly open
  addGardenBorder(mf, body, w, d, 0.006, 0, -0.14, true);

  // 2. 4 weathered corner pillars + darkened eaves beams (front & sides remain open for bed entry)
  const px = 0.365 + (houseLv >= 3 ? 0.015 : 0);
  const pz = 0.345 + (houseLv >= 3 ? 0.015 : 0);
  const pH = 0.435 + (houseLv - 1) * 0.025;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addAncientPillar(mf, body, sx * px, deckY, sz * pz, pH, cfg.pillarR, agedPillarCol, ruinWear);
      if (cfg.goldTrim || houseLv >= 3) {
        mkMesh(
          gCyl(cfg.pillarR * 1.25, cfg.pillarR * 1.25, 0.018, 6),
          houseLv >= 4 ? GOLD_TRIM : tarnishBronze,
          sx * px,
          deckY + pH - 0.04,
          sz * pz,
          body,
          0x2e2106,
          { roughness: 0.5, metalness: 0.45 },
          mf
        );
      }
    }
  }

  // Weathered upper timber eaves beams (subtle ancient sag on front lintel)
  const frontEave = mkMesh(gBox(px * 2 + 0.02, 0.022, 0.026), agedTrimCol, 0, deckY + pH - 0.015, pz, body, 0, { roughness: 0.9, tex: 'wood' }, mf);
  frontEave.rotation.z = 0.016;
  mkMesh(gBox(px * 2 + 0.02, 0.022, 0.026), agedTrimCol, 0, deckY + pH - 0.015, -pz, body, 0, { roughness: 0.9, tex: 'wood' }, mf);
  mkMesh(gBox(0.026, 0.022, pz * 2 + 0.02), agedTrimCol, -px, deckY + pH - 0.015, 0, body, 0, { roughness: 0.9, tex: 'wood' }, mf);
  mkMesh(gBox(0.026, 0.022, pz * 2 + 0.02), agedTrimCol, px, deckY + pH - 0.015, 0, body, 0, { roughness: 0.9, tex: 'wood' }, mf);

  // Weathered low rear balustrade ONLY on back edge (-Z): broken top rail, tilted slats & creeping moss
  const railZ = -pz - 0.005;
  const topRail = mkMesh(gBox(px * 2 - 0.06, 0.016, 0.022), agedTrimCol, -0.02, deckY + 0.145, railZ, body, 0, { roughness: 0.92, tex: 'wood' }, mf);
  topRail.rotation.z = -0.032;
  mkMesh(gBox(px * 2 - 0.04, 0.014, 0.018), agedTrimCol, 0, deckY + 0.028, railZ, body, 0, { roughness: 0.92, tex: 'wood' }, mf);
  for (let k = -2; k <= 2; k++) {
    if (k === 1 && ruinWear >= 0.65) continue; // missing ancient balustrade slat
    const slat = mkMesh(gBox(0.014, k === -1 ? 0.092 : 0.115, 0.014), agedPillarCol, k * 0.115, deckY + (k === -1 ? 0.075 : 0.086), railZ, body, 0, { roughness: 0.9, tex: 'wood' }, mf);
    if (k === -1 || k === 2) slat.rotation.z = k * 0.09;
  }
  addLowPolyMossCluster(mf, body, -px * 0.6, deckY + 0.035, railZ - 0.008, 0.72);

  // 3. Elevated ancient mossy Xianxia roof + lineage glow lantern(s)
  const roofMeta = addAncientRoof(
    mf,
    body,
    w - 0.01,
    d - 0.01,
    0.195 + (houseLv >= 3 ? 0.025 : 0),
    deckY + pH,
    agedRoofCol,
    agedTrimCol,
    cfg.goldTrim || houseLv >= 3,
    0,
    0,
    ruinWear
  );
  addHangingLantern(mf, body, px - 0.02, deckY + pH - 0.01, pz + 0.03, 0.72, cfg.lanternCol);
  if (houseLv >= 2) {
    addHangingLantern(mf, body, -px + 0.02, deckY + pH - 0.01, pz + 0.03, 0.72, cfg.lanternCol);
    addCozyWallProps(mf, body, px - 0.02, deckY + 0.002, -0.16, 'planter', agedTrimCol);
  }
  if (houseLv >= 3) {
    for (const sx of [-1, 1]) {
      mkMesh(
        gCone(0.014, 0.028, 4),
        tarnishBronze,
        sx * (px + 0.075),
        deckY + pH - 0.01,
        pz + 0.075,
        body,
        0x2a1c06,
        { roughness: 0.5, metalness: 0.45 },
        mf
      );
      mkMesh(
        gOcta(0.024, 0),
        houseLv >= 4 ? GOLD_TRIM : tarnishBronze,
        sx * (w * 0.24),
        roofMeta.ridgeY + 0.022,
        0,
        body,
        0x443008,
        { roughness: 0.4, metalness: 0.55 },
        mf
      );
    }
  }
  if (houseLv >= 4) {
    addLanternPost(mf, body, -(w * 0.5 + 0.042), 0.004, d * 0.5 + 0.046, 0.22, ruinWear);
    addLanternPost(mf, body, w * 0.5 + 0.042, 0.004, d * 0.5 + 0.046, 0.22, ruinWear);
    const seal = mkMesh(
      gTorus(0.145, 0.008, 5, 16),
      cfg.lanternCol,
      0,
      deckY + 0.006,
      0.04,
      body,
      cfg.lanternCol,
      { roughness: 0.3 },
      mf
    );
    seal.rotation.x = Math.PI * 0.5;
  }

  // 4. Open-air ancient carved bed on left veranda + weathered tea/study table on front-right
  const bedX = -0.185;
  const bedZ = 0.01;
  const bedW = 0.25;
  const bedLen = 0.68;
  const pillowLz = -0.252;
  mkMesh(gBox(bedW, 0.036, bedLen), agedTrimCol, bedX, deckY + 0.018, bedZ, body, 0, { roughness: 0.9, tex: 'wood' }, mf);
  mkMesh(gBox(bedW + 0.01, 0.068, 0.024), agedTrimCol, bedX, deckY + 0.048, bedZ - bedLen * 0.5 + 0.014, body, 0, { roughness: 0.9, tex: 'wood' }, mf);
  mkMesh(gBox(bedW + 0.01, 0.042, 0.02), agedTrimCol, bedX, deckY + 0.036, bedZ + bedLen * 0.5 - 0.012, body, 0, { roughness: 0.9, tex: 'wood' }, mf);
  mkMesh(gBox(bedW - 0.032, 0.022, bedLen - 0.044), dimColor(cfg.bedMat, 0.85), bedX, deckY + 0.045, bedZ, body, 0, { roughness: 0.88 }, mf);
  mkMesh(gBox(bedW - 0.026, 0.018, 0.38), dimColor(cfg.bedBlanket, 0.85), bedX, deckY + 0.058, bedZ + 0.095, body, 0, { roughness: 0.9 }, mf);
  mkMesh(gBox(0.154, 0.026, 0.074), 0xe2d8c0, bedX, deckY + 0.064, pillowLz, body, 0, { roughness: 0.84 }, mf);

  root.userData.bedSlots = [
    {
      lx: bedX,
      lz: bedZ,
      pillowLz,
      footInnerLz: bedZ + bedLen * 0.5 - 0.022,
      topY: deckY + 0.068,
      entryLx: bedX,
      entryLz: d * 0.5 + 0.19,
      bedYawLocal: 0,
    },
  ] satisfies BedSlotMeta[];

  // Low weathered wooden tea/study table + floor cushion on front-right (clear of left bed approach)
  const tblX = 0.165;
  const tblZ = 0.145;
  mkMesh(gBox(0.19, 0.016, 0.135), agedTrimCol, tblX, deckY + 0.064, tblZ, body, 0, { roughness: 0.9, tex: 'wood' }, mf);
  for (const lx of [-0.072, 0.072]) {
    for (const lz of [-0.048, 0.048]) {
      mkMesh(gBox(0.016, 0.056, 0.016), agedTrimCol, tblX + lx, deckY + 0.028, tblZ + lz, body, 0, { roughness: 0.9, tex: 'wood' }, mf);
    }
  }
  mkMesh(gCyl(0.064, 0.07, 0.022, 8), dimColor(cfg.cushionCol, 0.88), tblX - 0.09, deckY + 0.011, tblZ + 0.02, body, 0, { roughness: 0.88 }, mf);
  mkMesh(gCyl(0.02, 0.024, 0.028, 7), ln === 3 ? 0x3b8e64 : 0xc5b8a0, tblX + 0.028, deckY + 0.084, tblZ - 0.01, body, 0, { roughness: 0.45 }, mf);
  mkMesh(gCyl(0.01, 0.008, 0.016, 6), 0xe8dec6, tblX - 0.028, deckY + 0.08, tblZ + 0.02, body, 0, { roughness: 0.45 }, mf);

  // 5. Lineage-specific architectural accents & signature interactive props (right-back & corners)
  if (ln === 0) {
    const rx = 0.17;
    const rz = -0.17;
    mkMesh(gBox(0.18, 0.018, 0.05), 0x4b1d18, rx, deckY + 0.009, rz, body, 0, { tex: 'wood' }, mf);
    for (const sx of [-0.065, 0.065]) {
      mkMesh(gBox(0.016, 0.17, 0.02), 0x4b1d18, rx + sx, deckY + 0.09, rz, body, 0, { tex: 'wood' }, mf);
    }
    mkMesh(gBox(0.16, 0.014, 0.018), 0x4b1d18, rx, deckY + 0.145, rz, body, 0, { tex: 'wood' }, mf);
    for (let k = 0; k < 2; k++) {
      const bz = rz + (k === 0 ? -0.008 : 0.012);
      const by = deckY + (k === 0 ? 0.115 : 0.155);
      mkMesh(gBox(0.22, 0.01, 0.014), 0xd8e4f0, rx - 0.015, by, bz, body, 0x162436, { roughness: 0.25, metalness: 0.72 }, mf);
      mkMesh(gBox(0.012, 0.038, 0.022), GOLD_TRIM, rx + 0.095, by, bz, body, 0x443008, { roughness: 0.35, metalness: 0.5 }, mf);
      mkMesh(gCyl(0.008, 0.008, 0.042, 5), 0x8e2420, rx + 0.12, by, bz, body, 0, {}, mf).rotation.z = Math.PI * 0.5;
    }
    mkMesh(gBox(0.07, 0.028, 0.045), 0x5c626e, tblX + 0.08, deckY + 0.014, tblZ - 0.13, body, 0, { tex: 'stone' }, mf);
  } else if (ln === 1) {
    const bx = 0.17;
    const bz = -0.165;
    mkMesh(gBox(0.19, 0.014, 0.014), 0x3b3d42, bx, deckY + 0.036, bz, body, 0, { roughness: 0.45, metalness: 0.6 }, mf);
    for (const sx of [-0.082, 0.082]) {
      mkMesh(gCyl(0.038, 0.038, 0.026, 7), 0x6f6a60, bx + sx, deckY + 0.038, bz, body, 0, { tex: 'stone' }, mf).rotation.z = Math.PI * 0.5;
    }
    mkMesh(gDodeca(0.032, 0), 0x484b52, bx - 0.03, deckY + 0.03, bz + 0.09, body, 0, { roughness: 0.5, metalness: 0.4 }, mf);
    const shield = mkMesh(gCyl(0.072, 0.072, 0.018, 8), tarnishBronze, 0.04, deckY + 0.105, railZ + 0.02, body, 0x382008, { roughness: 0.42, metalness: 0.5 }, mf);
    shield.rotation.x = Math.PI * 0.5;
    // Front-right warm iron brazier (outside bed path)
    const brX = px - 0.05;
    const brZ = pz - 0.05;
    mkMesh(gCyl(0.045, 0.034, 0.065, 6), 0x3b3532, brX, deckY + 0.032, brZ, body, 0, { roughness: 0.7 }, mf);
    const ember = mkMesh(gOcta(0.032, 0), 0xff6b22, brX, deckY + 0.078, brZ, body, 0xff4500, { roughness: 0.35 }, mf);
    markNoBatch(ember);
    root.userData.an = (_dt: number, tm: number) => {
      ember.scale.setScalar(0.88 + Math.sin(tm * 9.5) * 0.14);
    };
  } else if (ln === 2) {
    const cx = 0.17;
    const cz = -0.16;
    mkMesh(gCyl(0.055, 0.068, 0.075, 8), 0xaba494, cx, deckY + 0.038, cz, body, 0, { tex: 'stone' }, mf);
    mkMesh(gCyl(0.066, 0.05, 0.02, 8), tarnishBronze, cx, deckY + 0.085, cz, body, 0x443008, { roughness: 0.4 }, mf);
    const crystalBaseY = deckY + 0.165;
    const crystal = mkMesh(gOcta(0.048, 0), 0x4ee6ff, cx, crystalBaseY, cz, body, 0x1694c8, { roughness: 0.25, metalness: 0.2 }, mf);
    crystal.scale.set(0.75, 1.45, 0.75);
    markNoBatch(crystal);
    root.userData.an = (dt: number, tm: number) => {
      crystal.rotation.y += dt * 1.35;
      crystal.position.y = crystalBaseY + Math.sin(tm * 2.6) * 0.022;
    };
  } else if (ln === 3) {
    const ax = 0.17;
    const az = -0.155;
    mkMesh(gCauldron(0.32), tarnishBronze, ax, deckY + 0.032, az, body, 0x3b2408, { roughness: 0.45, metalness: 0.48 }, mf);
    const herbFlame = mkMesh(gOcta(0.032, 0), 0x45f088, ax, deckY + 0.025, az, body, 0x1fc460, { roughness: 0.35 }, mf);
    mkMesh(gBox(0.16, 0.016, 0.055), 0x4d301a, 0.04, deckY + 0.12, railZ + 0.035, body, 0, { tex: 'wood' }, mf);
    mkMesh(gGourd(0.22), 0x329c68, 0.0, deckY + 0.128, railZ + 0.035, body, 0x0b3a22, { roughness: 0.35 }, mf);
    mkMesh(gGourd(0.18), 0x42b87e, 0.075, deckY + 0.128, railZ + 0.035, body, 0x0b3a22, { roughness: 0.35 }, mf);
    markNoBatch(herbFlame);
    root.userData.an = (_dt: number, tm: number) => {
      herbFlame.scale.y = 0.85 + Math.sin(tm * 8.2) * 0.2;
    };
  } else if (ln === 4) {
    mkMesh(gCyl(0.11, 0.11, 0.008, 8), tarnishBronze, 0.05, deckY + 0.004, -0.02, body, 0x443008, { roughness: 0.4, metalness: 0.5 }, mf);
    mkMesh(gCyl(0.078, 0.078, 0.01, 8), 0x263259, 0.05, deckY + 0.006, -0.02, body, 0x101830, { roughness: 0.6 }, mf);
    const fx = 0.17;
    const fz = -0.165;
    mkMesh(gCyl(0.046, 0.056, 0.075, 8), 0x36436e, fx, deckY + 0.038, fz, body, 0, { tex: 'stone' }, mf);
    const ringBaseY = deckY + 0.165;
    const halo = mkMesh(gTorus(0.052, 0.009, 6, 8), GOLD_TRIM, fx, ringBaseY, fz, body, 0x805e12, { roughness: 0.3, metalness: 0.65 }, mf);
    halo.rotation.x = 0.55;
    const orb = mkMesh(gOcta(0.022, 0), 0x7cb8ff, fx, ringBaseY, fz, body, 0x3478e8, { roughness: 0.25 }, mf);
    markNoBatch(halo, orb);
    root.userData.an = (dt: number, tm: number) => {
      halo.rotation.z += dt * 1.4;
      halo.rotation.y += dt * 0.7;
      halo.position.y = ringBaseY + Math.sin(tm * 2.2) * 0.015;
      orb.position.y = ringBaseY + Math.sin(tm * 2.2) * 0.015;
      orb.rotation.y -= dt * 1.8;
    };
  } else if (ln === 5) {
    const wx = 0.17;
    const wz = -0.16;
    mkMesh(gBox(0.18, 0.078, 0.11), 0x4f3018, wx, deckY + 0.039, wz, body, 0, { tex: 'wood' }, mf);
    mkMesh(gBox(0.2, 0.016, 0.125), 0x6b4528, wx, deckY + 0.084, wz, body, 0, { tex: 'wood' }, mf);
    const cog = grp(body, wx - 0.02, deckY + 0.135, wz);
    mkMesh(gCyl(0.04, 0.04, 0.014, 8), tarnishBronze, 0, 0, 0, cog, 0x3d2808, { roughness: 0.4, metalness: 0.6 }, mf).rotation.x = Math.PI * 0.5;
    mkMesh(gBox(0.098, 0.016, 0.016), GOLD_TRIM, 0, 0, 0, cog, 0x3d2808, { roughness: 0.35, metalness: 0.65 }, mf);
    mkMesh(gBox(0.016, 0.098, 0.014), GOLD_TRIM, 0, 0, 0, cog, 0x3d2808, { roughness: 0.35, metalness: 0.65 }, mf);
    mkMesh(gCyl(0.018, 0.022, 0.036, 6), 0xffc45c, wx + 0.055, deckY + 0.11, wz + 0.01, body, 0xd87410, { roughness: 0.3 }, mf);
    mkMesh(gCyl(0.026, 0.032, 0.085, 6), 0x8a482c, 0.16, deckY + pH + 0.145, -0.1, body, 0, { roughness: 0.6 }, mf);
    markNoBatch(cog);
    batchStaticMeshes(cog);
    root.userData.an = (dt: number) => {
      cog.rotation.z += dt * 1.1;
    };
  } else if (ln === 6) {
    const rx = 0.17;
    const rz = -0.16;
    mkMesh(gBox(0.18, 0.026, 0.07), 0x3b1812, rx, deckY + 0.013, rz, body, 0, { tex: 'wood' }, mf);
    mkMesh(gBox(0.044, 0.24, 0.014), 0xc8d2dc, rx, deckY + 0.14, rz, body, 0x1a1e24, { roughness: 0.28, metalness: 0.72 }, mf).rotation.z = 0.12;
    mkMesh(gBox(0.08, 0.014, 0.024), GOLD_TRIM, rx - 0.02, deckY + 0.07, rz, body, 0x443008, { metalness: 0.6 }, mf).rotation.z = 0.12;
    mkMesh(gBox(0.075, 0.045, 0.055), 0x464a52, px - 0.05, deckY + 0.022, pz - 0.05, body, 0, { metalness: 0.55 }, mf);
  } else if (ln === 7) {
    const rx = 0.17;
    const rz = -0.16;
    mkMesh(gBox(0.14, 0.02, 0.06), 0x243b4c, rx, deckY + 0.01, rz, body, 0, { tex: 'wood' }, mf);
    mkMesh(gCyl(0.008, 0.008, 0.34, 6), 0x5c391e, rx - 0.03, deckY + 0.18, rz, body, 0, { tex: 'wood' }, mf).rotation.z = -0.08;
    mkMesh(gCone(0.02, 0.07, 4), 0xdbeeff, rx - 0.016, deckY + 0.36, rz, body, 0x2a6ea8, { roughness: 0.2, metalness: 0.75 }, mf).rotation.z = -0.08;
    mkMesh(gCyl(0.008, 0.008, 0.3, 6), 0x5c391e, rx + 0.035, deckY + 0.16, rz, body, 0, { tex: 'wood' }, mf).rotation.z = 0.08;
    mkMesh(gCone(0.018, 0.06, 4), GOLD_TRIM, rx + 0.023, deckY + 0.32, rz, body, 0x443008, { metalness: 0.7 }, mf).rotation.z = 0.08;
  } else if (ln === 8) {
    const wx = 0.17;
    const wz = -0.16;
    mkMesh(gBox(0.18, 0.065, 0.1), 0x422d16, wx, deckY + 0.032, wz, body, 0, { tex: 'wood' }, mf);
    const barrel = mkMesh(gCyl(0.016, 0.022, 0.14, 6), GOLD_TRIM, wx, deckY + 0.095, wz, body, 0x442c08, { metalness: 0.65 }, mf);
    barrel.rotation.x = Math.PI * 0.42;
    const gear = mkMesh(gTorus(0.036, 0.008, 4, 8), tarnishBronze, wx - 0.06, deckY + 0.11, wz, body, 0x3d2808, { metalness: 0.65 }, mf);
    markNoBatch(gear);
    root.userData.an = (dt: number) => {
      gear.rotation.z += dt * 1.6;
    };
  } else if (ln === 9) {
    const tx = 0.17;
    const tz = -0.16;
    mkMesh(gCyl(0.058, 0.068, 0.08, 8), 0x462866, tx, deckY + 0.04, tz, body, 0, { tex: 'stone' }, mf);
    const talY = deckY + 0.15;
    const charm = mkMesh(gBox(0.032, 0.075, 0.008), 0xf8e27a, tx, talY, tz, body, 0xd49622, { roughness: 0.3 }, mf);
    markNoBatch(charm);
    root.userData.an = (dt: number, tm: number) => {
      charm.rotation.y += dt * 1.4;
      charm.position.y = talY + Math.sin(tm * 2.5) * 0.018;
    };
  } else if (ln === 10) {
    const fx = 0.17;
    const fz = -0.16;
    mkMesh(gCyl(0.048, 0.056, 0.24, 7), 0x5c391e, fx, deckY + 0.12, fz, body, 0, { tex: 'wood' }, mf);
    mkMesh(gCyl(0.054, 0.054, 0.04, 7), 0xd8a848, fx, deckY + 0.16, fz, body, 0x553008, { metalness: 0.5 }, mf);
    const orb = mkMesh(gOcta(0.03, 0), 0xff9e38, px - 0.05, deckY + 0.08, pz - 0.05, body, 0xff5410, { roughness: 0.25 }, mf);
    markNoBatch(orb);
    root.userData.an = (_dt: number, tm: number) => {
      orb.scale.setScalar(0.88 + Math.sin(tm * 9) * 0.14);
    };
  } else if (ln === 11) {
    const sx = 0.17;
    const sz = -0.16;
    mkMesh(gBox(0.14, 0.02, 0.05), 0x201e30, sx, deckY + 0.01, sz, body, 0, { tex: 'wood' }, mf);
    for (const dx of [-0.035, 0.035]) {
      const dg = mkMesh(gBox(0.014, 0.13, 0.012), 0x8068b8, sx + dx, deckY + 0.085, sz, body, 0x3b1870, { metalness: 0.65 }, mf);
      dg.rotation.z = dx * 3.5;
    }
    const orb = mkMesh(gOcta(0.028, 0), 0xb87cff, sx, deckY + 0.17, sz, body, 0x7628e8, { roughness: 0.2 }, mf);
    markNoBatch(orb);
    root.userData.an = (dt: number, tm: number) => {
      orb.rotation.y -= dt * 1.8;
      orb.position.y = deckY + 0.17 + Math.sin(tm * 3) * 0.015;
    };
  } else {
    const staff = mkMesh(gCyl(0.008, 0.01, 0.34, 5), 0x6b4b2a, px - 0.05, deckY + 0.165, -pz + 0.045, body, 0, { tex: 'wood' }, mf);
    staff.rotation.z = 0.16;
    staff.rotation.x = -0.08;
    mkMesh(gGourd(0.22), 0xb08a52, tblX + 0.06, deckY, tblZ - 0.13, body, 0, { roughness: 0.65 }, mf);
    mkMesh(gCyl(0.036, 0.028, 0.052, 6), 0x6c5842, px - 0.04, deckY + 0.026, pz - 0.04, body, 0, { tex: 'stone' }, mf);
    mkMesh(gCyl(0.008, 0.009, 0.16, 5), 0x4f7a3a, px - 0.04, deckY + 0.11, pz - 0.04, body, 0, {}, mf);
    mkMesh(gCone(0.028, 0.06, 5), 0x44853b, px - 0.04, deckY + 0.19, pz - 0.04, body, 0, {}, mf);
  }

  // Lv.5 apex spirit spire + levitating halo jewel above ridge (chaining any existing lineage animation)
  if (houseLv >= 5) {
    const spireY = roofMeta.ridgeY + 0.03;
    mkMesh(
      gCyl(0.014, 0.028, 0.08, 6),
      GOLD_TRIM,
      0,
      spireY + 0.03,
      0,
      body,
      0x5a420a,
      { roughness: 0.3, metalness: 0.65 },
      mf
    );
    const apexRing = mkMesh(
      gTorus(0.115, 0.01, 5, 14),
      GOLD_TRIM,
      0,
      spireY + 0.135,
      0,
      body,
      0x7a580e,
      { roughness: 0.25, metalness: 0.65 },
      mf
    );
    apexRing.rotation.x = Math.PI * 0.42;
    const apexOrb = mkMesh(
      gOcta(0.042, 0),
      cfg.lanternCol,
      0,
      spireY + 0.14,
      0,
      body,
      cfg.lanternCol,
      { roughness: 0.2 },
      mf
    );
    markNoBatch(apexRing, apexOrb);
    const prevAn = root.userData.an as ((dt: number, tm: number) => void) | undefined;
    root.userData.an = (dt: number, tm: number) => {
      if (prevAn) prevAn(dt, tm);
      apexRing.rotation.z = tm * 1.2;
      apexOrb.rotation.y = -tm * 1.5;
      apexOrb.position.y = spireY + 0.14 + Math.sin(tm * 2.5) * 0.024;
    };
  }
}

function markSolidCasters(root: THREE.Object3D): void {
  root.traverse((o) => {
    if (!(o as THREE.Mesh).isMesh) return;
    const m = o as THREE.Mesh;
    const mat = m.material as THREE.MeshStandardMaterial | undefined;
    if (!mat) return;
    if (
      m.userData?.noHit ||
      m.userData?.noShadow ||
      mat.transparent ||
      mat.polygonOffset ||
      (mat.emissiveIntensity ?? 0) > 0.5
    ) {
      m.castShadow = false;
      return;
    }
    if (!m.geometry.boundingSphere) {
      m.geometry.computeBoundingSphere();
    }
    const maxScale = Math.max(Math.abs(m.scale.x), Math.abs(m.scale.y), Math.abs(m.scale.z));
    const r = (m.geometry.boundingSphere?.radius ?? 0) * maxScale;
    m.castShadow = r >= 0.14;
  });
}

export function buildBuildingMesh(t: number, l: number, houseLn = -1): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);

  const mf = createLocalMatFactory();
  if (t === 46) {
    buildDiscipleHouseMesh(houseLn, l, body, g, mf);
    markSolidCasters(g);
    batchStaticMeshes(g);
    return g;
  }
  if (t >= 35 && t <= 39) {
    buildCoreSectBuilding(t, l, body, g, mf);
  } else {
    buildTownOrLegacyBuilding(t, l, body, g, mf);
  }

  // Weathered crooked stepping stones in front of functional buildings (offset + polygonOffset prevents floor flicker)
  if (FN(t)) {
    for (let k = 0; k < 2; k++) {
      const st = mkMesh(
        gCyl(0.062, 0.068, 0.016, 5),
        k === 1 ? pick(WEATHER_STONE_COLS) : 0xd4cbb6,
        k & 1 ? 0.045 : -0.045,
        0.009,
        0.62 + k * 0.15,
        g,
        0,
        { roughness: 0.9, tex: 'stone', ...GROUND_STEP_MAT },
        mf
      );
      st.rotation.y = rnd(-0.4, 0.4);
      st.rotation.z = rnd(-0.04, 0.04);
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

  markSolidCasters(g);
  batchStaticMeshes(g);
  return g;
}
