import * as THREE from 'three';
import { DEC, FN } from '../constants';
import {
  FLOOR_ZFIGHT_CLEARANCE,
  GROUND_STEP_MAT,
  SURFACE_OVERLAY_MAT,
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
function addLowPolyMossCluster(
  mf: ReturnType<typeof createLocalMatFactory>,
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
function addLowPolyRubbleCluster(
  mf: ReturnType<typeof createLocalMatFactory>,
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
      { roughness: 0.9, flatShading: true, tex: 'stone' },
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

  // Recessed dark inner sub-foundation core kept strictly below top slab so it never Z-fights
  const coreH = Math.max(0.008, h * 0.60);
  mkMesh(
    gBox(Math.max(0.02, w - 0.1), coreH, Math.max(0.02, d - 0.1)),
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
      addLowPolyRubbleCluster(mf, pg, cx + sx * 0.015, 0, cz + sz * 0.015, 0.036, 2);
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
    { roughness: 0.94, tex: 'stone' },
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
  if (!isWood && !skipCenterCracks && wear >= 0.55) {
    for (let k = 0; k < 2; k++) {
      const crk = mkMesh(
        gBox(0.14, 0.006, 0.012),
        CRACK_COL,
        rnd(-hw * 0.5, hw * 0.5),
        baseY + FLOOR_ZFIGHT_CLEARANCE,
        rnd(-hd * 0.5, hd * 0.5),
        pg,
        0,
        { roughness: 0.95, tex: 'none', ...SURFACE_OVERLAY_MAT },
        mf
      );
      crk.rotation.y = rnd(0, 3.14);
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
 * Faceted low-poly tree (grounded stump + cut face + multi-branch angular canopy) & spirit crystal outcrop.
 */
export function buildResourceNode(t: number): THREE.Group {
  const g = new THREE.Group();
  const mf = createLocalMatFactory();
  if (t === 1) {
    // 🪨 Ancient Cracked & Moss-Covered Spirit Stone Outcrop (หินโบราณแตกร้าว มีตะไคร่และเศษหินร่วง)
    g.rotation.y = rnd(0, Math.PI * 2);
    const d1 = gDodeca(rnd(0.27, 0.33), 0);
    const d2 = gDodeca(rnd(0.17, 0.22), 0);
    const d3 = gDodeca(rnd(0.13, 0.17), 0);
    const d4 = gDodeca(rnd(0.1, 0.14), 0);
    const r1 = mkMesh(d1, pick([0x767063, 0x6a6458, 0x827b6d]), 0, 0.19, 0, g, 0, { roughness: 0.92, metalness: 0.04, flatShading: true, tex: 'stone' }, mf);
    r1.scale.set(rnd(0.95, 1.16), rnd(0.74, 0.98), rnd(0.88, 1.1));
    r1.rotation.set(rnd(-0.15, 0.15), rnd(0, 3), rnd(-0.15, 0.15));
    const r2 = mkMesh(d2, pick([0x5e584d, 0x676054]), rnd(0.22, 0.28), 0.13, rnd(0.14, 0.22), g, 0, { roughness: 0.94, metalness: 0.04, flatShading: true, tex: 'stone' }, mf);
    r2.rotation.set(rnd(0.1, 0.5), rnd(0.3, 1.2), rnd(0.1, 0.4));
    const r3 = mkMesh(d3, 0x7e7769, rnd(-0.26, -0.18), 0.1, rnd(-0.2, -0.14), g, 0, { roughness: 0.9, flatShading: true, tex: 'stone' }, mf);
    r3.rotation.set(rnd(-0.3, 0.2), rnd(0.2, 1), rnd(0.2, 0.6));
    const r4 = mkMesh(d4, 0x575146, rnd(-0.12, 0.1), 0.075, rnd(-0.28, -0.2), g, 0, { roughness: 0.92, flatShading: true, tex: 'stone' }, mf);
    r4.rotation.set(rnd(-0.2, 0.3), rnd(0, 2), rnd(-0.2, 0.2));

    // Deep fracture fissure seams etched into the weathered boulder
    for (let k = 0; k < 2; k++) {
      const crk = mkMesh(
        gBox(0.24, 0.016, 0.022),
        0x1d1712,
        rnd(-0.04, 0.04),
        0.24 + k * 0.05,
        rnd(-0.08, 0.08),
        g,
        0,
        { roughness: 0.98, tex: 'none' },
        mf
      );
      crk.rotation.set(rnd(-0.3, 0.3), k * 1.1 + rnd(-0.3, 0.3), rnd(-0.5, 0.5));
    }

    // Ancient mineral spirit crystal shards emerging from split rock
    const c1 = mkMesh(gCone(rnd(0.065, 0.088), rnd(0.22, 0.3), 5), 0x5cc8e0, rnd(-0.14, -0.09), 0.36, rnd(0.06, 0.12), g, 0x156886, { roughness: 0.2, metalness: 0.24, clearcoat: 0.7 }, mf);
    c1.rotation.z = rnd(0.18, 0.36);
    const c2 = mkMesh(gCone(rnd(0.045, 0.064), rnd(0.16, 0.22), 5), 0x8de0f0, rnd(0.09, 0.14), 0.33, rnd(-0.12, -0.06), g, 0x1a7492, { roughness: 0.2, metalness: 0.24, clearcoat: 0.7 }, mf);
    c2.rotation.z = -rnd(0.16, 0.34);
    const c3 = mkMesh(gCone(rnd(0.034, 0.048), rnd(0.11, 0.16), 5), 0x46b0cc, 0.02, 0.37, 0.12, g, 0x0e5872, { roughness: 0.22, metalness: 0.2 }, mf);
    c3.rotation.x = 0.28;

    // Creeping moss patches & fallen chipped rubble shards around base
    addLowPolyMossCluster(mf, g, -0.17, 0.04, 0.2, 0.95);
    addLowPolyMossCluster(mf, g, 0.14, 0.19, -0.08, 0.72);
    addLowPolyRubbleCluster(mf, g, 0.2, 0, -0.18, 0.06, 3);
    addLowPolyRubbleCluster(mf, g, -0.18, 0, 0.24, 0.05, 2);
  } else if (t === 3) {
    // 🟤 Ancient Eroded Spirit-Earth Pit with cracked soil, collapsed timber shoring & broken stakes (บ่อดินโบราณผุพัง)
    g.rotation.y = rnd(0, Math.PI * 2);
    const rim = mkMesh(gCyl(0.31, 0.35, 0.045, 7), 0x5c3e24, 0, 0.022, 0, g, 0, { roughness: 0.96, flatShading: true, tex: 'none' }, mf);
    rim.scale.set(1.08, 1, 0.92);
    const m1 = mkMesh(gDodeca(0.24, 0), 0x704b2a, -0.02, 0.13, 0.01, g, 0, { roughness: 0.95, flatShading: true }, mf);
    m1.scale.set(1.2, 0.68, 1.1);
    const m2 = mkMesh(gDodeca(0.15, 0), 0x805733, 0.15, 0.095, 0.12, g, 0, { roughness: 0.94, flatShading: true }, mf);
    m2.scale.set(1.05, 0.62, 0.95);
    const m3 = mkMesh(gDodeca(0.13, 0), 0x5c3b1e, -0.17, 0.085, -0.12, g, 0, { roughness: 0.96, flatShading: true }, mf);
    m3.scale.set(1.1, 0.58, 1.0);

    // Dry cracked earth fissures across the loam mound
    for (let k = 0; k < 2; k++) {
      const fissure = mkMesh(gBox(0.2, 0.012, 0.014), 0x2a1a0e, rnd(-0.04, 0.04), 0.18 + k * 0.02, rnd(-0.05, 0.05), g, 0, { roughness: 0.98, tex: 'none' }, mf);
      fissure.rotation.set(rnd(-0.2, 0.2), k * 1.3, rnd(-0.25, 0.25));
    }

    // Scattered earth clods & weathered stone chips
    for (const [cx, cy, cz, cr, col] of [
      [0.24, 0.055, -0.1, 0.055, 0x684425],
      [-0.22, 0.048, 0.16, 0.05, 0x7b522e],
      [0.04, 0.23, -0.02, 0.08, 0x885c36],
    ] as [number, number, number, number, number][]) {
      const clod = mkMesh(gDodeca(cr, 0), col, cx, cy, cz, g, 0, { roughness: 0.95, flatShading: true }, mf);
      clod.scale.set(1.1, 0.68, 1.0);
    }

    // Crooked rotted wooden retaining boards & snapped/leaning boundary stakes
    const board = mkMesh(gBox(0.24, 0.05, 0.022), pick(WEATHER_WOOD_COLS), 0.02, 0.036, -0.25, g, 0, { roughness: 0.94, tex: 'wood' }, mf);
    board.rotation.y = 0.24;
    board.rotation.z = -0.09;
    const fallenBoard = mkMesh(gBox(0.18, 0.016, 0.036), pick(WEATHER_WOOD_COLS), -0.16, 0.014, 0.23, g, 0, { roughness: 0.94, tex: 'wood' }, mf);
    fallenBoard.rotation.y = -0.62;
    const stake1 = mkMesh(gCyl(0.015, 0.021, 0.23, 5), 0x4a2d17, -0.22, 0.11, -0.03, g, 0, { roughness: 0.92, tex: 'wood' }, mf);
    stake1.rotation.z = 0.24;
    // Snapped short stake with exposed pale splinter tip
    const stake2 = mkMesh(gCyl(0.017, 0.021, 0.11, 5), 0x3f2614, 0.23, 0.052, 0.16, g, 0, { roughness: 0.94, tex: 'wood' }, mf);
    stake2.rotation.z = -0.16;
    mkMesh(gCone(0.014, 0.024, 4), 0xc49f6c, 0.238, 0.11, 0.16, g, 0, { roughness: 0.88, tex: 'wood' }, mf).rotation.z = -0.16;

    addLowPolyMossCluster(mf, g, 0.19, 0.028, 0.2, 0.78);
    addLowPolyRubbleCluster(mf, g, -0.22, 0, -0.2, 0.05, 2);
  } else if (t === 4) {
    // 💧 Ancient Weathered Stone Spirit Well with chipped curb, leaning timber posts, rope bucket & dilapidated roof (บ่อน้ำโบราณผุพัง)
    g.rotation.y = rnd(0, Math.PI * 2);
    const wellWear = 0.86;
    const darkWood = 0x4a2d17;
    addBrokenCylPlinth(mf, g, 0.36, 0.055, 0x8f8776, 0, -0.005, 0, wellWear, 8);

    // Chipped octagonal masonry curbing stones (leaving broken gaps along rim)
    for (let k = 0; k < 8; k++) {
      if (k === 2 || k === 6) continue; // missing/collapsed curb blocks
      const a = (k / 8) * Math.PI * 2;
      const isChipped = k === 1 || k === 5;
      const blockH = isChipped ? 0.058 : 0.095;
      const curb = mkMesh(
        gBox(0.155, blockH, 0.085),
        k & 1 ? pick(WEATHER_STONE_COLS) : 0xa39a87,
        Math.cos(a) * 0.265,
        0.045 + blockH * 0.5,
        Math.sin(a) * 0.265,
        g,
        0,
        { roughness: 0.92, flatShading: true, tex: 'stone' },
        mf
      );
      curb.rotation.y = -a + Math.PI / 2;
      if (isChipped) curb.rotation.z = 0.14;
    }

    // Glowing azure spring water pool + faint ripple
    mkMesh(gCyl(0.24, 0.24, 0.068, 8), 0x35b8e8, 0, 0.072, 0, g, 0x106a94, { roughness: 0.16, metalness: 0.16, clearcoat: 0.85 }, mf);
    const ripple = mkMesh(gTorus(0.115, 0.012, 4, 8), 0xb8eeff, 0, 0.108, 0, g, 0x44bbe8, { roughness: 0.22 }, mf);
    ripple.rotation.x = Math.PI / 2;

    // Two weathered timber support posts (one leaning), crooked windlass beam, rope & wooden bucket
    for (const sx of [-0.25, 0.25]) {
      addAncientPillar(mf, g, sx, 0.045, 0, 0.39, 0.022, darkWood, wellWear);
    }
    const windlass = mkMesh(gCyl(0.018, 0.02, 0.58, 5), 0x5c391e, 0, 0.405, 0, g, 0, { roughness: 0.9, tex: 'wood' }, mf);
    windlass.rotation.z = Math.PI / 2 + 0.045;
    // Rope hanging straight down from windlass to tilted wooden water bucket above pool rim
    mkMesh(gCyl(0.004, 0.004, 0.19, 4), 0xb5955a, 0.03, 0.31, 0, g, 0, { roughness: 0.92, tex: 'none' }, mf);
    const bucket = mkMesh(gCyl(0.042, 0.034, 0.065, 6), 0x6b4426, 0.03, 0.195, 0, g, 0, { roughness: 0.9, tex: 'wood' }, mf);
    bucket.rotation.z = 0.12;
    mkMesh(gCyl(0.036, 0.036, 0.01, 6), 0x3ec8f8, 0.028, 0.224, 0, g, 0x157ca6, { roughness: 0.18 }, mf);

    // Dilapidated ancient shingled canopy roof resting directly on the posts
    addAncientRoof(mf, g, 0.56, 0.34, 0.145, 0.425, 0x33495c, darkWood, false, 0, 0, wellWear);

    // Moss, rubble chips & small ancient crystal beside weathered curb
    addPlinthWeathering(mf, g, 0.64, 0.64, 0.045, 0, 0, wellWear, false);
    addLowPolyMossCluster(mf, g, -0.26, 0.048, 0.18, 0.72);
    mkMesh(gOcta(0.036, 0), 0x66d4ee, 0.27, 0.095, 0.17, g, 0x156886, { roughness: 0.2 }, mf);
  } else {
    // 🌳 Ancient Gnarled & Weathered Spirit Tree (ต้นไม้วิญญาณโบราณ — เปลือกแตก กิ่งหัก มีตะไคร่เกาะ)
    g.rotation.y = rnd(0, Math.PI * 2);
    const lean = rnd(-0.08, 0.08);
    const sScale = rnd(0.88, 1.14);
    const yScale = rnd(0.86, 1.16);
    g.scale.set(sScale, yScale, sScale);

    // Grounded gnarled pentagonal stump (stays visible after chopping)
    const stump = grp(g, 0, 0, 0);
    mkMesh(gCyl(0.072, 0.145, 0.155, 5), 0x452d1a, 0, 0.076, 0, stump, 0, { roughness: 0.92, tex: 'wood' }, mf);
    for (let r = 0; r < 4; r++) {
      const ra = (r / 4) * Math.PI * 2 + rnd(-0.22, 0.22);
      const root = mkMesh(
        gBox(0.052, 0.044, 0.118),
        0x3b2413,
        Math.sin(ra) * 0.102,
        0.02,
        Math.cos(ra) * 0.102,
        stump,
        0,
        { roughness: 0.94, tex: 'wood' },
        mf
      );
      root.rotation.y = ra;
      root.rotation.x = 0.28;
    }
    addLowPolyMossCluster(mf, stump, 0.11, 0.015, -0.07, 0.85);
    addLowPolyMossCluster(mf, stump, -0.09, 0.015, 0.08, 0.68);
    // Fallen dry twig / splintered bark beside stump
    const fallenTwig = mkMesh(gCyl(0.01, 0.014, 0.15, 4), 0x3b2413, -0.14, 0.012, -0.1, stump, 0, { roughness: 0.94, tex: 'wood' }, mf);
    fallenTwig.rotation.z = Math.PI / 2 - 0.08;
    fallenTwig.rotation.y = 0.7;

    const cutCap = grp(stump, 0, 0.154, 0);
    mkMesh(gCyl(0.066, 0.066, 0.01, 5), 0xc5a26c, 0, 0, 0, cutCap, 0, { roughness: 0.88, tex: 'wood' }, mf);
    mkMesh(gCyl(0.042, 0.042, 0.012, 5), 0xd8bc88, 0, 0.001, 0, cutCap, 0, { roughness: 0.84, tex: 'none' }, mf);
    cutCap.visible = false;

    // Upper gnarled trunk, snapped deadwood bough & weathered sage-green canopy pivoted at stump cut line
    const upper = grp(g, 0, 0.145, 0);
    const barkCol = pick(WEATHER_WOOD_COLS);
    const tr1 = mkMesh(gCyl(0.054, 0.072, 0.42, 5), barkCol, 0, 0.175, 0, upper, 0, { roughness: 0.92, tex: 'wood' }, mf);
    tr1.rotation.z = lean + 0.055;
    // Vertical bark crack strip + moss cushion on trunk
    mkMesh(gBox(0.012, 0.2, 0.014), 0x1f140c, 0.052, 0.17, 0.02, upper, 0, { roughness: 0.98, tex: 'none' }, mf).rotation.z = lean + 0.05;
    addLowPolyMossCluster(mf, upper, -0.042, 0.11, 0.03, 0.62);

    const tr2 = mkMesh(gCyl(0.035, 0.054, 0.38, 5), barkCol, -0.015, 0.515, 0.01, upper, 0, { roughness: 0.92, tex: 'wood' }, mf);
    tr2.rotation.z = -lean - 0.06;
    const brR = mkMesh(gCyl(0.02, 0.032, 0.25, 5), barkCol, 0.09, 0.41, 0.03, upper, 0, { roughness: 0.92, tex: 'wood' }, mf);
    brR.rotation.z = -0.68;
    const brL = mkMesh(gCyl(0.018, 0.028, 0.22, 5), barkCol, -0.085, 0.54, -0.03, upper, 0, { roughness: 0.92, tex: 'wood' }, mf);
    brL.rotation.z = 0.64;
    // Snapped bare deadwood limb stub with pale splintered tip
    const brDead = mkMesh(gCyl(0.014, 0.024, 0.16, 4), 0x3b2413, 0.065, 0.27, -0.045, upper, 0, { roughness: 0.94, tex: 'wood' }, mf);
    brDead.rotation.z = -0.92;
    brDead.rotation.y = 0.4;
    const deadTip = mkMesh(gCone(0.012, 0.024, 4), 0xb89668, 0.132, 0.312, -0.072, upper, 0, { roughness: 0.88, tex: 'wood' }, mf);
    deadTip.rotation.z = -0.92;

    const pad = (x: number, y: number, z: number, r: number, col: number) => {
      const m = mkMesh(gIco(r, 0), col, x + rnd(-0.025, 0.025), y + rnd(-0.015, 0.015), z + rnd(-0.025, 0.025), upper, 0, { roughness: 0.88 }, mf);
      m.scale.set(rnd(1.06, 1.28), rnd(0.54, 0.7), rnd(1.04, 1.24));
      m.rotation.set(rnd(-0.2, 0.2), rnd(0, Math.PI), rnd(-0.2, 0.2));
      return m;
    };
    pad(0.19, 0.505, 0.05, rnd(0.17, 0.21), pick([0x3b6e39, 0x457941]));
    pad(-0.17, 0.635, -0.05, rnd(0.19, 0.23), pick([0x325e31, 0x3e6f3b]));
    pad(0.01, 0.805, 0.01, rnd(0.24, 0.29), pick([0x477d42, 0x52884b]));
    pad(-0.01, 0.995, -0.01, rnd(0.17, 0.2), pick([0x5a8d4f, 0x677a42]));
    pad(0.08, 0.72, -0.15, rnd(0.14, 0.17), pick([0x4c6838, 0x3d6e39]));
    // Subtle aged amber/jade spirit resin crystals
    for (let k = 0; k < 2; k++) {
      const dew = mkMesh(
        gOcta(0.03, 0),
        k === 0 ? 0xd8b458 : 0x72c8b0,
        k === 0 ? rnd(0.14, 0.19) : rnd(-0.17, -0.11),
        rnd(0.52, 0.65),
        k === 0 ? rnd(0.08, 0.13) : rnd(-0.11, -0.06),
        upper,
        k === 0 ? 0x6e4f10 : 0x1c5848,
        {},
        mf
      );
      dew.castShadow = false;
    }

    g.userData.tree = { stump, upper, cutCap, baseScale: [sScale, yScale, sScale] };
  }
  markSolidCasters(g);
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
  const baseBlk = mkMesh(gBox(0.076, 0.044, 0.076), pick(STONE_BASE_COLS), 0, 0.02, 0, tg, 0, { tex: 'stone' }, mf);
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
  offsetZ = 0,
  wear = 0.65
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

  // Upturned low-poly Xianxia flying corner eave tips (1 corner tip shortened/drooping on worn roofs)
  const tipCol = goldTrim ? GOLD_TRIM : col;
  const tipEm = goldTrim ? 0x443008 : 0;
  const brokenTipCorner = wear >= 0.48 ? (maybe() ? 0 : 1) : -1;
  let tipIdx = 0;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const isBrokenTip = tipIdx === brokenTipCorner;
      tipIdx++;
      if (isBrokenTip && maybe(0.55)) {
        // Chipped/shortened roof corner tip flush along eave slope (no protruding wood block)
        const stub = mkMesh(
          gCone(0.022, 0.048, 4),
          tipCol,
          sx * (ew * 0.46),
          slopeBase + 0.008,
          sz * (ed * 0.46),
          rg,
          tipEm,
          { roughness: 0.58, tex: goldTrim ? 'none' : 'roof' },
          mf
        );
        stub.rotation.z = -sx * 1.15;
        stub.rotation.x = sz * 1.1;
        continue;
      }
      const tip = mkMesh(
        gCone(0.032, isBrokenTip ? 0.075 : 0.11, 4),
        tipCol,
        sx * (ew * 0.48),
        slopeBase + (isBrokenTip ? 0.014 : 0.026),
        sz * (ed * 0.48),
        rg,
        tipEm,
        { roughness: 0.5, tex: goldTrim ? 'none' : 'roof' },
        mf
      );
      tip.rotation.z = -sx * (isBrokenTip ? 1.15 : 0.78);
      tip.rotation.x = sz * (isBrokenTip ? 1.1 : 0.78);
    }
  }

  // Faceted tile ribs strictly within the top ridge span so they never protrude past pyramidal/hip edges
  const ridgeHalf = Math.max(0, (ew - ed) * 0.42);
  if (ridgeHalf > 0.04) {
    const ribN = ridgeHalf > 0.11 ? 3 : 2;
    const spanX = ridgeHalf * 1.44;
    const slopeLen = Math.hypot(ed * 0.5, rh);
    const slopeAng = Math.atan2(rh, ed * 0.5);
    const ribCol = goldTrim ? 0x8c6828 : 0x2c3e52;
    for (let k = 0; k < ribN; k++) {
      const rx = ((k / (ribN - 1)) - 0.5) * spanX;
      for (const sz of [-1, 1]) {
        const rib = mkMesh(
          gBox(0.016, 0.012, slopeLen * 0.84),
          ribCol,
          rx,
          slopeBase + rh * 0.5 + 0.002,
          sz * (ed * 0.25),
          rg,
          0,
          { tex: 'roof' },
          mf
        );
        rib.rotation.x = sz * slopeAng;
      }
    }
  }

  // Ridge beam with upturned dragon-horn end finials (one finial chipped/crooked when worn)
  const ridgeLen = Math.max(0.12, (ew - ed) * 0.78 + 0.08);
  const ridgeCol = goldTrim ? GOLD_TRIM : 0xebe0ca;
  const ridgeEm = goldTrim ? 0x443008 : 0;
  mkMesh(gBox(ridgeLen, 0.034, 0.042), ridgeCol, 0, slopeBase + rh + 0.006, 0, rg, ridgeEm, {}, mf);
  if (ridgeLen > 0.16) {
    for (const s of [-1, 1]) {
      if (wear >= 0.55 && s > 0 && maybe(0.5)) continue; // chipped off horn
      const horn = mkMesh(gCone(0.024, 0.068, 4), ridgeCol, s * (ridgeLen * 0.5), slopeBase + rh + 0.036, 0, rg, ridgeEm, {}, mf);
      horn.rotation.z = -s * (wear >= 0.5 && s < 0 ? 0.48 : 0.28);
    }
  }

  // Subtle low-poly roof weathering: weathered shingles & moss seated flush inside the slope trapezoid
  if (wear > 0.15) {
    const slopeAng = Math.atan2(rh, ed * 0.5);
    const ny = Math.cos(slopeAng);
    const nz = Math.sin(slopeAng);
    const tilePatches = wear >= 0.6 ? 2 : 1;
    for (let k = 0; k < tilePatches; k++) {
      const sz = k & 1 ? -1 : 1;
      const frac = rnd(0.24, 0.52);
      const faceHalfW = ridgeHalf + (ew * 0.5 - ridgeHalf) * (1 - frac);
      const maxTx = Math.max(0, faceHalfW - 0.07);
      if (maxTx < 0.015) continue;
      const tx = rnd(-maxTx, maxTx);
      const ty = slopeBase + rh * frac + ny * 0.003;
      const tz = sz * ((ed * 0.5) * (1 - frac) + nz * 0.003);
      const tile = mkMesh(
        gBox(rnd(0.05, 0.075), 0.008, rnd(0.05, 0.072)),
        pick(WEATHER_STONE_COLS),
        tx,
        ty,
        tz,
        rg,
        0,
        { roughness: 0.9, tex: 'roof' },
        mf
      );
      tile.rotation.x = sz * slopeAng + rnd(-0.04, 0.04);
      tile.rotation.y = rnd(-0.1, 0.1);
    }
    const mossCount = wear >= 0.55 ? 2 : 1;
    for (let mIdx = 0; mIdx < mossCount; mIdx++) {
      const sz = mIdx === 0 ? 1 : -1;
      const frac = rnd(0.14, 0.3);
      const faceHalfW = ridgeHalf + (ew * 0.5 - ridgeHalf) * (1 - frac);
      const maxMx = Math.max(0, faceHalfW - 0.05);
      const mx = maxMx > 0.01 ? rnd(-maxMx, maxMx) : 0;
      const my = slopeBase + rh * frac;
      addLowPolyMossCluster(
        mf,
        rg,
        mx,
        my,
        sz * (ed * 0.5) * (1 - frac),
        0.72 + wear * 0.24
      );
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
 * Hexagonal timber or carved limestone pillar with chipped plinth, notched/cracked shaft,
 * wooden splint bands, moss & chipped/tilted capital.
 */
function addAncientPillar(
  mf: ReturnType<typeof createLocalMatFactory>,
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
  const lean = mkMesh(
    gBox(reach + 0.044, 0.02, awningD * (wear >= 0.55 ? 0.86 : 0.96)),
    roofCol,
    wallX + side * (reach * 0.52),
    baseY + awningH + 0.01,
    wallZ + (wear >= 0.55 ? rnd(-0.02, 0.02) : 0),
    g,
    0,
    { roughness: 0.68, tex: 'roof' },
    mf
  );
  lean.rotation.z = -side * (wear >= 0.5 ? 0.34 : 0.28);
  if (wear >= 0.5) lean.rotation.x = rnd(-0.07, 0.07);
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
    // Watering bucket prop at front corner
    cy(0.045, 0.074, woodCol, -0.34, baseY, 0.35, 0, 6);
    cy(0.038, 0.012, 0x48c8ff, -0.34, baseY + 0.076, 0.35, 0x106088, 6);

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
    addBrokenPlinth(mf, body, stallW, stallH + 0.004, 0.2, woodCol, 0, baseY - 0.004, stallZ, wear, true);
    const stallTop = bx(stallW + 0.04, 0.022, 0.24, 0x8a5e34, 0, baseY + stallH, stallZ);
    stallTop.rotation.z = rnd(-0.025, 0.025);
    // Goods displayed on counter: spirit pelts, monster horn & coin pouch
    bx(0.12, 0.055, 0.1, 0xa84030, -0.2, baseY + stallH + 0.022, stallZ);
    m(gCone(0.036, 0.11, 5), 0xf4e6c0, 0.2, baseY + stallH + 0.07, stallZ).rotation.z = -0.35;
    bx(0.11, 0.06, 0.09, 0xd8b46e, 0.02, baseY + stallH + 0.022, stallZ);

    if (tr === 1) {
      for (let k = 0; k < 5; k++) {
        const px = -0.28 + k * 0.14;
        const r = bx(0.124, 0.026, 0.56, k & 1 ? 0xd8ccb4 : pick(WARM_ROOF_COLS), px, baseY + 0.42, 0.04);
        r.rotation.x = 0.24 + (k === 2 ? 0.07 : 0);
      }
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

    // Clean stone entrance stair at front
    addWeatheredStairStep(mf, body, 0.44, 0.062, 0.11, 0xb5ac98, 0, -0.004, 0.498, smithWear);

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
      addAncientRoof(mf, wing, 0.36, 0.74, 0.125, 0, rCol, eaveCol, tr >= 2, 0, 0, 0.1);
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
    const rf = addAncientRoof(mf, body, 0.34, 0.62, 0.165, centerRoofY, rCol, 0x4a2d17, tr >= 3, 0, -0.01, 0.08);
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
    // ⛺ Ancient Open-Front Bamboo & Hemp Camp Shelters (ค่ายพักศิษย์โบราณ — กระโจมผ้าใบหยาบ กองไฟหม้อแขวน เสาธงเก่า ไม่ลอย)
    const campWear = Math.max(0.8, wear);
    addBrokenCylPlinth(mf, body, 0.46, 0.042, 0x8a7d5d, 0, -0.01, 0, campWear, 8);
    addPlinthWeathering(mf, body, 0.84, 0.84, 0.032, 0, 0, campWear, true);

    for (const s of [-1, 1] as const) {
      const tg = grp(body, s * 0.23, 0.032, -0.14);
      tg.rotation.z = s * rnd(0.025, 0.055);
      tg.rotation.y = rnd(-0.07, 0.07);
      const hempCol = s < 0 ? 0xa38e6a : 0x917c5a;
      const trimCol = s < 0 ? 0x6b3524 : 0x2c4254;
      const patchCol = s < 0 ? 0x592b1d : 0x223442;

      // Grounded bamboo/timber sleeping pallet + rolled blanket tucked INSIDE shelter
      const mat = mkMesh(gBox(0.15, 0.022, 0.26), trimCol, 0, 0.012, 0.02, tg, 0, { roughness: 0.94 }, mf);
      mat.rotation.y = s * rnd(0.04, 0.12);
      const roll = mkMesh(gCyl(0.026, 0.026, 0.12, 6), hempCol, 0, 0.034, -0.07, tg, 0, { roughness: 0.9 }, mf);
      roll.rotation.z = Math.PI / 2 + rnd(-0.12, 0.12);

      // Sloped weathered hemp-cloth canopy panels resting on A-frame timber poles
      for (const q of [-1, 1] as const) {
        const isTornPanel = s > 0 && q > 0;
        if (isTornPanel) {
          const pFront = mkMesh(gBox(0.02, 0.29, 0.17), hempCol, q * 0.088, 0.14, 0.1, tg, 0, { roughness: 0.94 }, mf);
          pFront.rotation.z = q * 0.56;
          const pBack = mkMesh(gBox(0.02, 0.26, 0.14), patchCol, q * 0.095, 0.125, -0.11, tg, 0, { roughness: 0.95 }, mf);
          pBack.rotation.z = q * 0.46;
          const rib = mkMesh(gBox(0.013, 0.28, 0.015), pick(WEATHER_WOOD_COLS), q * 0.082, 0.14, 0, tg, 0, { tex: 'wood' }, mf);
          rib.rotation.z = q * 0.48;
        } else {
          const p = mkMesh(gBox(0.02, 0.31, 0.38), hempCol, q * 0.092, 0.145, 0, tg, 0, { roughness: 0.94 }, mf);
          p.rotation.z = q * 0.52;
          const border = mkMesh(gBox(0.022, 0.055, 0.382), trimCol, q * 0.155, 0.032, 0, tg, 0, { roughness: 0.92 }, mf);
          border.rotation.z = q * 0.52;
          if (s < 0 && q < 0) {
            const patch = mkMesh(gBox(0.012, 0.11, 0.12), patchCol, q * 0.1, 0.16, -0.04, tg, 0, { roughness: 0.95 }, mf);
            patch.rotation.z = q * 0.52;
          }
        }
        // Crooked front tie-back entrance flaps
        if (!(s < 0 && q > 0)) {
          const flap = mkMesh(gBox(0.032, 0.13, 0.018), trimCol, q * 0.068, 0.08, 0.185, tg, 0, { roughness: 0.92 }, mf);
          flap.rotation.z = q * rnd(0.14, 0.28);
        }
      }

      // Closed weathered rear cloth curtain so back of camp shelter is solid, not hollow
      mkMesh(gBox(0.19, 0.18, 0.014), patchCol, 0, 0.095, -0.182, tg, 0, { roughness: 0.95 }, mf);

      // Timber ridge beam & front/back A-frame support stakes driven into dais
      const ridge = mkMesh(gCyl(0.016, 0.017, 0.42, 6), pick(WEATHER_WOOD_COLS), 0, 0.278, 0, tg, 0, { tex: 'wood' }, mf);
      ridge.rotation.x = Math.PI / 2 + s * 0.035;
      for (const pz of [-0.185, 0.185]) {
        const tp = mkMesh(gCyl(0.012, 0.014, 0.285, 5), pick(WEATHER_WOOD_COLS), 0, 0.142, pz, tg, 0, { tex: 'wood' }, mf);
        if (pz > 0) tp.rotation.z = s * 0.075;
      }
      addLowPolyMossCluster(mf, body, s * 0.34, 0.032, -0.32, 0.72);
    }

    // Chipped campfire stone ring + firewood embers
    for (let k = 0; k < 7; k++) {
      if (k === 3) continue;
      const a = (k / 7) * 6.283;
      const stone = sp(
        rnd(0.028, 0.038),
        pick(WEATHER_STONE_COLS),
        Math.cos(a) * rnd(0.092, 0.115),
        0.044,
        0.27 + Math.sin(a) * rnd(0.092, 0.115)
      );
      stone.scale.y = 0.65;
      stone.rotation.set(rnd(-0.2, 0.2), rnd(0, 2), rnd(-0.2, 0.2));
    }

    // Grounded crossed wooden tripod + iron suspension hook + hanging cauldron (no floating pot!)
    const fireZ = 0.27;
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + k * 0.12;
      const pole = m(
        gCyl(0.008, 0.01, k === 1 ? 0.27 : 0.29, 4),
        pick(WEATHER_WOOD_COLS),
        Math.cos(a) * 0.068,
        0.138,
        fireZ + Math.sin(a) * 0.068
      );
      pole.rotation.z = Math.cos(a) * 0.44;
      pole.rotation.x = -Math.sin(a) * 0.44;
    }
    // Iron hook rod connecting tripod apex (y=0.25) straight down to cauldron (y=0.168)
    m(gCyl(0.004, 0.004, 0.088, 4), 0x26282e, 0, 0.208, fireZ);
    const pot = m(gIco(0.048, 0), 0x2f333a, 0, 0.165, fireZ);
    pot.scale.set(1.08, 0.84, 1.08);
    pot.rotation.z = 0.12;
    const f1 = m(gCone(0.062, 0.145, 5), 0xff7a1a, 0, 0.105, fireZ, 0xff5500);
    const f2 = m(gCone(0.032, 0.092, 5), 0xffd23a, 0, 0.09, fireZ, 0xffaa00);

    // Twin weathered camp banners — leaning poles with horizontal crossbars holding tattered cloth directly
    for (const s of [-1, 1] as const) {
      const isShort = s > 0;
      const bH = isShort ? 0.37 : 0.46;
      const px = s * 0.38;
      const pz = -0.37;
      const pole = cy(0.014, bH, pick(WEATHER_WOOD_COLS), px, 0.028, pz);
      pole.rotation.z = s * 0.065;
      const bar = bx(0.022, 0.022, 0.16, BRONZE_WARM, px + s * 0.01, bH - 0.005, pz + 0.065, 0x332206);
      bar.rotation.z = s * 0.065;
      const bCol = s < 0 ? 0x6b3524 : 0x2c4254;
      const cloth = bx(0.018, isShort ? 0.11 : 0.13, 0.135, bCol, px + s * 0.012, bH - (isShort ? 0.125 : 0.145), pz + 0.072);
      cloth.rotation.z = s * 0.07;
      addLowPolyRubbleCluster(mf, body, px, 0.028, pz, 0.035, 2);
    }
    root.userData.an = (_dt: number, tm: number) => {
      f1.scale.y = 0.85 + Math.sin(tm * 13) * 0.18;
      f2.scale.y = 0.9 + Math.sin(tm * 17 + 1) * 0.2;
    };
  } else if (t === 29 || t === 30 || t === 41 || t === 42 || t === 43 || t === 44 || t === 45) {
    // 🥋 6-Lineage + Novice Martial Training Courtyards (weathered/ruined at low level, progressively restored when upgraded)
    const worn = wear >= 0.48;
    const floorCol =
      t === 41 ? 0x9aa48a : t === 42 ? 0x89a3bd : t === 43 ? 0x9fb8aa : t === 44 ? 0xb39c70 : t === 45 ? 0x968c7a : 0xaf9f7c;
    const bannerCol =
      t === 29
        ? worn
          ? 0x94332d
          : 0xc83a32
        : t === 41
        ? worn
          ? 0x327846
          : 0x389c54
        : t === 42
        ? worn
          ? 0x2f6299
          : 0x347cc8
        : t === 43
        ? worn
          ? 0x9e4577
          : 0xd8589e
        : t === 44
        ? worn
          ? 0x326e7d
          : 0x3d8fa2
        : t === 45
        ? worn
          ? 0x9e7428
          : 0xd8a848
        : worn
        ? 0xa36924
        : 0xd88824;
    addBrokenCylPlinth(mf, body, 0.46, 0.04, floorCol, 0, -0.01, 0, wear, 8);
    // Perimeter fence posts: several broken low stumps, crooked lean, plus partial snapped wooden rails
    const postPositions: [number, number, boolean][] = [];
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * 6.283;
      const px = Math.cos(a) * 0.41;
      const pz = Math.sin(a) * 0.41;
      const isStump = worn && (k === 1 || k === 4 || k === 6);
      const ph = isStump ? rnd(0.038, 0.062) : k % 4 === 1 ? 0.072 : 0.1;
      const pPost = cy(0.02, ph, isStump ? pick(WEATHER_WOOD_COLS) : woodCol, px, 0.028, pz, 0, 5);
      pPost.rotation.z = rnd(-0.11, 0.11);
      pPost.rotation.x = rnd(-0.08, 0.08);
      if (isStump && maybe(0.75)) addLowPolyMossCluster(mf, body, px, 0.028, pz, 0.52);
      postPositions.push([px, pz, isStump]);
    }
    if (worn) {
      // Partial broken wooden rails spanning only a couple unbroken post pairs
      for (const [aIdx, bIdx] of [
        [2, 3],
        [7, 0],
      ]) {
        const [ax, az] = postPositions[aIdx];
        const [bxp, bzp] = postPositions[bIdx];
        const len = Math.hypot(bxp - ax, bzp - az) * (aIdx === 7 ? 0.66 : 0.92);
        const rail = mkMesh(
          gBox(len, 0.016, 0.016),
          pick(WEATHER_WOOD_COLS),
          (ax + bxp) * 0.5,
          0.082,
          (az + bzp) * 0.5,
          body,
          0,
          { tex: 'wood' },
          mf
        );
        rail.rotation.y = -Math.atan2(bzp - az, bxp - ax);
        rail.rotation.z = aIdx === 7 ? -0.16 : rnd(-0.05, 0.05);
      }
    }

    const dg = grp(body, 0, 0.03, -0.15);
    const baseTiltZ = worn ? rnd(-0.07, 0.07) : 0;
    const baseTiltX = worn ? rnd(-0.04, 0.04) : 0;
    if (worn) dg.rotation.x = baseTiltX;
    let orbAnim: THREE.Mesh | null = null;
    let ringAnim: THREE.Mesh | null = null;

    if (t === 44) {
      // 🥋 Novice Training Arena: Weathered leaning straw dummy + broken-rail bamboo sword rack + chipped stance stone
      mkMesh(gCyl(0.11, 0.13, 0.05, 8), worn ? pick(WEATHER_STONE_COLS) : 0x8a9198, 0, 0.025, 0, dg, 0, { tex: 'stone' }, mf);
      mkMesh(gCyl(0.038, 0.044, 0.56, 6), worn ? pick(WEATHER_WOOD_COLS) : 0x7d5029, 0, 0.28, 0, dg, 0, { tex: 'wood' }, mf);
      mkMesh(gCyl(0.095, 0.102, 0.25, 7), worn ? 0xb59856 : 0xd8b86a, 0, 0.34, 0, dg, 0, { roughness: 0.92, tex: 'none' }, mf);
      const sash = mkMesh(gCyl(0.1, 0.1, 0.035, 7), worn ? 0x94362c : 0xc84032, 0, 0.33, 0, dg, 0, { roughness: 0.9 }, mf);
      if (worn) sash.rotation.z = 0.08;
      const arm = mkMesh(gBox(worn ? 0.27 : 0.32, 0.034, 0.034), worn ? pick(WEATHER_WOOD_COLS) : 0x7d5029, worn ? -0.02 : 0, 0.41, 0.01, dg, 0, { tex: 'wood' }, mf);
      if (worn) arm.rotation.z = -0.09;
      const head = mkMesh(gCyl(0.072, 0.078, 0.12, 7), worn ? 0xb59856 : 0xd8b86a, 0, 0.53, 0, dg, 0, { roughness: 0.92, tex: 'none' }, mf);
      if (worn) head.rotation.z = 0.1;
      // Chipped stepping stone + mossy tuft + crooked bamboo rack (1 blade missing, 2 tilted)
      const stepStone = bx(0.13, 0.028, 0.13, worn ? pick(WEATHER_STONE_COLS) : 0x8c939b, -0.25, 0.028, 0.16);
      if (worn) {
        stepStone.rotation.y = 0.22;
        addLowPolyMossCluster(mf, body, -0.22, 0.03, 0.2, 0.65);
      }
      for (const s of [-1, 1] as const) {
        const rp = bx(0.026, worn && s > 0 ? 0.24 : 0.28, 0.026, worn ? pick(WEATHER_WOOD_COLS) : 0x6b4426, 0.29 + s * 0.09, 0.028, -0.34);
        if (worn) rp.rotation.z = s * 0.06;
      }
      const rackBar = bx(0.24, 0.026, 0.026, worn ? pick(WEATHER_WOOD_COLS) : 0x6b4426, 0.29, worn ? 0.245 : 0.26, -0.34);
      if (worn) rackBar.rotation.z = -0.09;
      for (let k = 0; k < 3; k++) {
        if (worn && k === 1) continue;
        const b = bx(0.018, 0.21, 0.014, worn ? 0xb29a68 : 0xd8be82, 0.22 + k * 0.07, 0.045, -0.318);
        if (worn) b.rotation.z = k === 0 ? 0.14 : -0.11;
      }
    } else if (t === 29) {
      // ⚔️ Sword Lineage Arena: Weathered leaning Wing Chun wooden dummy + broken arm peg + rusty/tilted sword rack
      mkMesh(gCyl(0.044, 0.048, 0.54, 6), worn ? pick(WEATHER_WOOD_COLS) : 0x8f5d32, 0, 0.27, 0, dg, 0, { tex: 'wood' }, mf);
      mkMesh(gCyl(0.082, 0.088, 0.26, 6), worn ? 0xa3854d : 0xc4a25e, 0, 0.36, 0, dg, 0, { roughness: 0.9 }, mf);
      const topBar = mkMesh(gBox(0.38, 0.038, 0.038), worn ? pick(WEATHER_WOOD_COLS) : 0x6b4426, 0, 0.44, 0.05, dg, 0, { tex: 'wood' }, mf);
      if (worn) topBar.rotation.z = 0.07;
      const pegL = mkMesh(gCyl(0.018, 0.022, worn ? 0.13 : 0.2, 5), 0x6b4426, -0.09, 0.38, 0.09, dg, 0, { tex: 'wood' }, mf);
      pegL.rotation.x = 1.05;
      if (worn) pegL.rotation.z = 0.15;
      mkMesh(gCyl(0.018, 0.022, 0.2, 5), 0x6b4426, 0.09, 0.38, 0.11, dg, 0, { tex: 'wood' }, mf).rotation.x = 1.05;
      const head = mkMesh(gBox(0.11, 0.12, 0.11), worn ? 0xa3854d : 0xc4a25e, 0, 0.58, 0, dg, 0, { roughness: 0.9 }, mf);
      if (worn) head.rotation.y = 0.16;
      const pad = bx(0.1, 0.03, 0.1, worn ? pick(WEATHER_STONE_COLS) : 0x707882, -0.26, 0.03, 0.15);
      if (worn) pad.rotation.y = -0.18;
      for (const s of [-1, 1] as const) {
        const rp = bx(0.03, worn && s < 0 ? 0.27 : 0.32, 0.03, worn ? pick(WEATHER_WOOD_COLS) : 0x6b4426, 0.3 + s * 0.1, 0.028, -0.35);
        if (worn) rp.rotation.z = s * 0.05;
      }
      const rBar = bx(0.26, 0.03, 0.03, worn ? pick(WEATHER_WOOD_COLS) : 0x6b4426, 0.3, worn ? 0.275 : 0.29, -0.35);
      if (worn) rBar.rotation.z = 0.08;
      for (let k = 0; k < 3; k++) {
        if (worn && k === 2) continue;
        const bl = bx(0.022, 0.23, 0.014, worn ? 0x9aa4ab : 0xcfd8dc, 0.23 + k * 0.07, 0.05, -0.325);
        const gd = bx(0.05, 0.015, 0.02, worn ? BRONZE_WARM : GOLD_TRIM, 0.23 + k * 0.07, 0.22, -0.325, 0x443008);
        if (worn) {
          bl.rotation.z = k === 0 ? -0.12 : 0.09;
          gd.rotation.z = bl.rotation.z;
        }
      }
    } else if (t === 41) {
      // 🛡️ Body/Physique Arena: Cracked weathered granite strike pillar + crooked stone barbell + tilted bronze shield
      mkMesh(gBox(0.22, 0.08, 0.22), worn ? pick(WEATHER_STONE_COLS) : 0x8e959c, 0, 0.04, 0, dg, 0, { tex: 'stone' }, mf);
      mkMesh(gCyl(0.11, 0.13, 0.44, 6), worn ? 0x6c685e : 0x788088, 0, 0.28, 0, dg, 0, { tex: 'stone' }, mf);
      if (worn) {
        // Dark surface crack & chipped corner stone on strike pillar
        const crk = mkMesh(gBox(0.014, 0.22, 0.014), CRACK_COL, 0.085, 0.26, 0.085, dg, 0, { tex: 'none' }, mf);
        crk.rotation.z = 0.26;
        addLowPolyMossCluster(mf, dg, -0.09, 0.08, 0.08, 0.6);
      }
      const bRing = mkMesh(gTorus(0.122, 0.016, 4, 8), worn ? BRONZE_WARM : GOLD_TRIM, 0, 0.38, 0, dg, 0x553d08, {}, mf);
      bRing.rotation.x = Math.PI / 2 + (worn ? 0.14 : 0);
      mkMesh(gOcta(0.055, 0), worn ? 0x3fa358 : 0x50d070, 0, 0.56, 0, dg, 0x166e34, {}, mf);
      const bar = bx(0.24, 0.024, 0.024, worn ? pick(WEATHER_WOOD_COLS) : 0x4f3018, 0.22, 0.06, 0.24);
      if (worn) bar.rotation.z = -0.14;
      for (const s of [-1, 1] as const) {
        const wt = cy(worn && s > 0 ? 0.044 : 0.055, 0.055, worn ? pick(WEATHER_STONE_COLS) : 0x606870, 0.22 + s * 0.1, s < 0 && worn ? 0.038 : 0.03, 0.24, 0, 6);
        if (worn && s > 0) wt.rotation.z = 0.22;
      }
      const shield = cy(0.11, 0.022, worn ? 0x9c7634 : 0xc9963b, -0.25, 0.085, 0.22, 0x443008, 6);
      shield.rotation.z = Math.PI / 2 + (worn ? 0.26 : 0);
      if (worn) shield.rotation.y = 0.3;
    } else if (t === 42) {
      // 🔮 Element Lineage Arena: Chipped arcane rune dais + one snapped obelisk & dimmed crystal
      mkMesh(gCyl(0.22, 0.25, 0.06, 8), worn ? 0x33475c : 0x3b5978, 0, 0.03, 0, dg, 0x102840, { tex: 'stone' }, mf);
      mkMesh(gCyl(0.13, 0.16, 0.22, 6), worn ? pick(WEATHER_STONE_COLS) : 0xeae0ca, 0, 0.17, 0, dg, 0, { tex: 'stone' }, mf);
      if (worn) {
        const crk = mkMesh(gBox(0.014, 0.14, 0.014), CRACK_COL, 0.11, 0.16, 0.08, dg, 0, { tex: 'none' }, mf);
        crk.rotation.z = -0.24;
        addLowPolyMossCluster(mf, dg, -0.15, 0.06, 0.12, 0.65);
      }
      orbAnim = mkMesh(gOcta(worn ? 0.082 : 0.095, 0), 0x4aa8ff, 0, 0.45, 0, dg, 0x1870d0, { roughness: 0.15 }, mf);
      ringAnim = mkMesh(gTorus(0.16, 0.014, 4, 8), 0x80e8ff, 0, 0.45, 0, dg, 0x2090d0, {}, mf);
      ringAnim.rotation.x = Math.PI * 0.38;
      for (const s of [-1, 1] as const) {
        const isBrokenOb = worn && s > 0;
        const obH = isBrokenOb ? 0.15 : 0.26;
        const ob = cy(0.025, obH, isBrokenOb ? pick(WEATHER_STONE_COLS) : 0xd4cbb6, s * 0.26, 0.028, 0.05, 0, 6);
        if (worn) ob.rotation.z = s * 0.09;
        if (!isBrokenOb) {
          m(gOcta(0.038, 0), s < 0 ? 0xff7030 : 0x58e0ff, s * 0.26, 0.32, 0.05, s < 0 ? 0xcc3800 : 0x1090c0);
        } else {
          // Fallen broken stone shard + dim crystal on the ground
          addLowPolyRubbleCluster(mf, body, s * 0.29, 0.03, 0.09, 0.035, 2);
          m(gOcta(0.028, 0), 0x4aa8cc, s * 0.31, 0.05, 0.11, 0x104a66).rotation.z = 0.85;
        }
      }
    } else if (t === 43) {
      // 💊 Alchemy Arena: Chipped pedestal + patinated bronze cauldron + crooked herb table & tipped gourd
      mkMesh(gCyl(0.18, 0.2, 0.06, 6), worn ? pick(WEATHER_STONE_COLS) : 0xd4cbb6, 0, 0.03, 0, dg, 0, { tex: 'stone' }, mf);
      const caul = mkMesh(gCauldron(0.74), worn ? 0x8f6b32 : BRONZE_WARM, 0, 0.06, 0, dg, 0x3a2406, { roughness: worn ? 0.55 : 0.34, metalness: 0.65 }, mf);
      if (worn) caul.rotation.z = -0.05;
      mkMesh(gCyl(0.105, 0.105, 0.022, 8), 0x54e89a, 0, 0.24, 0, dg, 0x167844, {}, mf);
      orbAnim = mkMesh(gOcta(0.062, 0), 0xff8ad8, 0, 0.42, 0, dg, 0xd04098, { roughness: 0.18 }, mf);
      const tbl = bx(0.16, 0.11, 0.11, worn ? pick(WEATHER_WOOD_COLS) : woodCol, 0.26, 0.03, 0.2);
      const grd = m(gGourd(0.24), worn ? 0x45806a : 0x56a88a, 0.26, 0.145, 0.2);
      if (worn) {
        tbl.rotation.z = 0.11;
        tbl.rotation.y = -0.14;
        grd.rotation.z = 0.42;
        addLowPolyMossCluster(mf, dg, -0.14, 0.03, 0.1, 0.65);
      }
    } else if (t === 45) {
      // 🔧 Artisan Workshop & Mechanical Arena: Riveted clockwork target-bot + spinning flywheel gear + vintage test launcher bench
      const ironCol = worn ? 0x5c6166 : 0x727a84;
      const brassCol = worn ? BRONZE_WARM : GOLD_TRIM;
      // Heavy iron & brass pedestal
      mkMesh(gCyl(0.14, 0.16, 0.055, 8), worn ? pick(WEATHER_STONE_COLS) : 0x626970, 0, 0.028, 0, dg, 0, { tex: 'stone' }, mf);
      mkMesh(gCyl(0.045, 0.055, 0.2, 6), brassCol, 0, 0.13, 0, dg, 0x3b2606, { metalness: 0.65, roughness: 0.45 }, mf);
      // Automaton torso with riveted chest plate
      const torso = mkMesh(gCyl(0.095, 0.105, 0.22, 8), ironCol, 0, 0.3, 0, dg, 0, { metalness: 0.55, roughness: 0.52 }, mf);
      if (worn) torso.rotation.z = -0.05;
      mkMesh(gBox(0.12, 0.12, 0.045), brassCol, 0, 0.31, 0.075, dg, 0x3b2606, { metalness: 0.68, roughness: 0.42 }, mf);
      // Spinning clockwork flywheel gear on chest/back
      ringAnim = mkMesh(gTorus(0.082, 0.014, 4, 8), brassCol, 0, 0.31, -0.095, dg, 0x442c08, { metalness: 0.72, roughness: 0.38 }, mf);
      // Stubby mechanical arms
      for (const s of [-1, 1] as const) {
        const arm = mkMesh(
          gBox(0.045, 0.15, 0.045),
          ironCol,
          s * 0.13,
          0.3,
          0.015,
          dg,
          0,
          { metalness: 0.52, roughness: 0.5 },
          mf
        );
        arm.rotation.z = s * (worn ? 0.36 : 0.24);
        arm.rotation.x = -0.22;
      }
      // Riveted automaton head + glowing cyan optic eye
      const head = mkMesh(gBox(0.125, 0.105, 0.115), ironCol, 0, 0.46, 0, dg, 0, { metalness: 0.58, roughness: 0.46 }, mf);
      if (worn) head.rotation.z = 0.08;
      mkMesh(gBox(0.076, 0.03, 0.025), 0x44f0ff, 0, 0.465, 0.056, dg, 0x10a8cc, { roughness: 0.18 }, mf);
      // Copper antenna rod & floating spark crystal
      const ant = mkMesh(gCyl(0.008, 0.01, 0.1, 5), brassCol, 0, 0.54, 0, dg, 0x3b2606, { metalness: 0.7 }, mf);
      if (worn) ant.rotation.z = -0.14;
      orbAnim = mkMesh(gOcta(0.036, 0), 0x62f2ff, 0, 0.62, 0, dg, 0x1098cc, { roughness: 0.18 }, mf);

      // Side workbench + miniature vintage mortar/launcher barrel + spare brass cog
      const bench = bx(0.18, 0.095, 0.12, worn ? pick(WEATHER_WOOD_COLS) : woodCol, 0.26, 0.03, 0.2);
      const barrel = mkMesh(
        gCyl(0.032, 0.044, 0.16, 7),
        brassCol,
        0.26,
        0.15,
        0.19,
        body,
        0x3b2606,
        { metalness: 0.68, roughness: 0.4 },
        mf
      );
      barrel.rotation.x = -0.82;
      barrel.rotation.z = 0.36;
      const spareCog = mkMesh(
        gTorus(0.072, 0.016, 4, 8),
        brassCol,
        -0.25,
        0.095,
        0.17,
        body,
        0x3b2606,
        { metalness: 0.65, roughness: 0.48 },
        mf
      );
      spareCog.rotation.y = 0.32;
      spareCog.rotation.x = worn ? 0.34 : 0.18;
      if (worn) {
        bench.rotation.z = 0.09;
        addLowPolyMossCluster(mf, body, -0.22, 0.03, 0.21, 0.6);
      }
    } else {
      // 🏹 Formation/Archery Arena: Crooked stand legs, faded target, drooping arrow & tilted quiver
      for (const q of [-1, 1] as const) {
        const leg = mkMesh(gCyl(0.015, 0.015, worn && q > 0 ? 0.44 : 0.48, 5), worn ? pick(WEATHER_WOOD_COLS) : 0x6b4426, q * 0.12, 0.22, -0.06, dg, 0, { tex: 'wood' }, mf);
        leg.rotation.z = q * (worn ? 0.32 : 0.25);
      }
      const d = mkMesh(gCyl(0.21, 0.21, 0.032, 8), worn ? 0xcfc4ac : 0xf0e6d2, 0, 0.42, 0, dg, 0, { roughness: 0.9 }, mf);
      d.rotation.x = Math.PI / 2;
      for (const [r, c, zOff] of [
        [0.155, worn ? 0x8f3428 : 0xb83a2a, 0.021],
        [0.105, worn ? 0xcfc4ac : 0xf0e6d2, 0.028],
        [0.055, worn ? 0xb5913c : 0xe5b84b, 0.035],
      ] as [number, number, number][]) {
        const ring = mkMesh(gCyl(r, r, 0.008, 8), c, 0, 0.42, zOff, dg, 0, undefined, mf);
        ring.rotation.x = Math.PI / 2;
      }
      for (const [ax, ay, droop] of [
        [0.02, 0.43, false],
        [-0.06, 0.38, true],
      ] as [number, number, boolean][]) {
        const ar = mkMesh(gCyl(0.006, 0.006, 0.14, 4), 0x6b4426, ax, ay, 0.09, dg, 0, undefined, mf);
        ar.rotation.x = Math.PI / 2 - (worn && droop ? -0.42 : 0.15);
        mkMesh(gBox(0.022, 0.022, 0.026), worn && droop ? 0x9e342a : 0xe84838, ax, ay + (worn && droop ? -0.02 : 0.01), 0.155, dg, 0, undefined, mf);
      }
      const quiv = cy(0.062, 0.16, worn ? pick(WEATHER_WOOD_COLS) : 0x784e2d, 0.32, 0.028, -0.32);
      if (worn) quiv.rotation.z = 0.24;
      const arrCount = worn ? 3 : 5;
      for (let k = 0; k < arrCount; k++) {
        const qa = cy(0.006, 0.2, 0x6b4426, 0.295 + k * 0.018, 0.165, -0.32);
        if (worn) qa.rotation.z = 0.24 + (k - 1) * 0.08;
      }
    }
    // Weathered corner banner pole & torn/ragged cloth anchored directly to pole
    const bPoleH = worn ? 0.43 : 0.5;
    const bPole = cy(0.014, bPoleH, worn ? pick(WEATHER_WOOD_COLS) : 0x5c391e, -0.34, 0.028, -0.34);
    const bCloth = bx(0.02, worn ? 0.11 : 0.14, worn ? 0.15 : 0.17, bannerCol, -0.34, worn ? 0.33 : 0.38, -0.27);
    const bTop = bx(0.024, 0.024, worn ? 0.165 : 0.19, worn ? BRONZE_WARM : GOLD_TRIM, -0.34, worn ? 0.42 : 0.49, -0.27, 0x332206);
    if (worn) {
      bPole.rotation.z = -0.09;
      bPole.rotation.x = 0.06;
      bCloth.rotation.z = -0.09;
      bCloth.rotation.x = 0.08;
      bTop.rotation.z = -0.09;
      addLowPolyMossCluster(mf, body, -0.34, 0.028, -0.34, 0.7);
    }
    addPlinthWeathering(mf, body, 0.82, 0.82, 0.03, 0, 0, wear * 0.9, false);
    root.userData.an = (dt: number, tm: number) => {
      if (orbAnim) {
        orbAnim.rotation.y = tm * 1.5;
        orbAnim.position.y = (t === 45 ? 0.62 : t === 42 ? 0.45 : 0.42) + Math.sin(tm * 2.4) * 0.03;
      }
      if (ringAnim) ringAnim.rotation.z = tm * 1.3;
      if (root.userData.hit > 0) {
        root.userData.hit -= dt;
        dg.rotation.z = baseTiltZ + Math.sin(tm * 18) * 0.12 * Math.min(1, root.userData.hit * 4);
      } else {
        dg.rotation.z = baseTiltZ + (dg.rotation.z - baseTiltZ) * 0.9;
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
    cy(0.2 + 0.04 * l, 0.04, 0x35b8e8, 0, h - 0.002, 0, 0x0a4a66, 8);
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

    // Cracked & mossy ancient stone dais + chipped entry threshold (clear of stepping stones)
    addBrokenPlinth(mf, body, plat, bH + 0.012, plat, 0x9b9280, 0, -0.01, 0, storeWear, false);
    addWeatheredStairStep(mf, body, 0.3, 0.038, 0.08, 0xb3aa98, 0, -0.01, plat * 0.5 + 0.042, storeWear);
    addPlinthWeathering(mf, body, plat, plat, bH, 0, 0, storeWear, false, true);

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
        // ⛲ Decorative Two-Tier Courtyard Fountain with splash crystals
        addBrokenCylPlinth(mf, body, 0.39, 0.12, 0xb5ac98, 0, bH - 0.004, 0, 0.78, 8);
        cy(0.33, 0.04, 0x4fc3f7, 0, bH + 0.11, 0, 0x1a6a99, 8);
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

  const w = 0.78 + (houseLv >= 3 ? 0.04 : 0);
  const d = 0.74 + (houseLv >= 3 ? 0.04 : 0);
  const plinthH = 0.042 + (houseLv - 1) * 0.008;
  const deckY = -0.008 + plinthH;

  // 1. Open-air raised terrace plinth + front entry step
  addBrokenPlinth(mf, body, w, plinthH, d, cfg.deckCol, 0, -0.008, 0, 0.08, cfg.isWoodDeck);
  mkMesh(
    gBox(0.32, 0.02, 0.11),
    cfg.isWoodDeck ? 0xc8bfa8 : cfg.deckCol,
    0,
    0.006,
    d * 0.5 + 0.045,
    body,
    0,
    { roughness: 0.85, tex: 'stone' },
    mf
  );

  // Subtle corner garden tufts at outer back corners so front & sides stay cleanly open
  addGardenBorder(mf, body, w * 0.96, d * 0.9, 0, 0, -0.14, ln >= 2 || ln === -1 || houseLv >= 2);

  // 2. 4 open corner pillars + upper tie beams (no side/front walls -> completely airy open-air)
  const px = 0.325 + (houseLv >= 3 ? 0.015 : 0);
  const pz = 0.285 + (houseLv >= 3 ? 0.015 : 0);
  const pH = 0.43 + (houseLv - 1) * 0.025;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addAncientPillar(mf, body, sx * px, deckY, sz * pz, pH, cfg.pillarR, cfg.pillarCol, 0.05);
      if (cfg.goldTrim || houseLv >= 3) {
        mkMesh(
          gCyl(cfg.pillarR * 1.25, cfg.pillarR * 1.25, 0.018, 6),
          GOLD_TRIM,
          sx * px,
          deckY + pH - 0.04,
          sz * pz,
          body,
          0x443008,
          { roughness: 0.35, metalness: 0.45 },
          mf
        );
      }
    }
  }

  // Open upper timber eaves frame connecting pillars
  mkMesh(gBox(px * 2 + 0.02, 0.022, 0.026), cfg.trimWood, 0, deckY + pH - 0.015, pz, body, 0, { tex: 'wood' }, mf);
  mkMesh(gBox(px * 2 + 0.02, 0.022, 0.026), cfg.trimWood, 0, deckY + pH - 0.015, -pz, body, 0, { tex: 'wood' }, mf);
  mkMesh(gBox(0.026, 0.022, pz * 2 + 0.02), cfg.trimWood, -px, deckY + pH - 0.015, 0, body, 0, { tex: 'wood' }, mf);
  mkMesh(gBox(0.026, 0.022, pz * 2 + 0.02), cfg.trimWood, px, deckY + pH - 0.015, 0, body, 0, { tex: 'wood' }, mf);

  // Low waist-high open balustrade ONLY on the back edge (-Z) so front and both sides are wide open
  const railZ = -pz - 0.005;
  mkMesh(gBox(px * 2 - 0.04, 0.016, 0.022), cfg.trimWood, 0, deckY + 0.145, railZ, body, 0, { tex: 'wood' }, mf);
  mkMesh(gBox(px * 2 - 0.04, 0.014, 0.018), cfg.trimWood, 0, deckY + 0.028, railZ, body, 0, { tex: 'wood' }, mf);
  for (let k = -2; k <= 2; k++) {
    mkMesh(gBox(0.014, 0.115, 0.014), cfg.pillarCol, k * 0.11, deckY + 0.086, railZ, body, 0, { tex: 'wood' }, mf);
  }

  // 3. Elevated Xianxia pavilion roof + warm hanging corner lantern(s)
  const roofMeta = addAncientRoof(
    mf,
    body,
    w - 0.02,
    d - 0.02,
    0.19 + (houseLv >= 3 ? 0.025 : 0),
    deckY + pH,
    cfg.roofCol,
    cfg.trimWood,
    cfg.goldTrim || houseLv >= 3,
    0,
    0,
    0.05
  );
  addHangingLantern(mf, body, px - 0.02, deckY + pH - 0.01, pz + 0.03, 0.72, cfg.lanternCol);
  if (houseLv >= 2) {
    addHangingLantern(mf, body, -px + 0.02, deckY + pH - 0.01, pz + 0.03, 0.72, cfg.lanternCol);
    addCozyWallProps(mf, body, px + 0.03, 0, -0.06, 'planter', cfg.trimWood);
  }
  if (houseLv >= 3) {
    // Upper double-eave ridge finial & corner wind-bells
    for (const sx of [-1, 1]) {
      mkMesh(
        gCone(0.014, 0.028, 4),
        BRONZE_WARM,
        sx * (px + 0.075),
        deckY + pH - 0.01,
        pz + 0.075,
        body,
        0x332206,
        { roughness: 0.4, metalness: 0.5 },
        mf
      );
      mkMesh(
        gOcta(0.024, 0),
        GOLD_TRIM,
        sx * (w * 0.24),
        roofMeta.ridgeY + 0.022,
        0,
        body,
        0x553d08,
        { roughness: 0.3, metalness: 0.6 },
        mf
      );
    }
  }
  if (houseLv >= 4) {
    // Twin front stone lantern posts & glowing spirit floor seal
    addLanternPost(mf, body, -px - 0.035, 0, d * 0.5 + 0.04, 0.22, 0.04);
    addLanternPost(mf, body, px + 0.035, 0, d * 0.5 + 0.04, 0.22, 0.04);
    const seal = mkMesh(
      gTorus(0.145, 0.008, 5, 16),
      cfg.lanternCol,
      0,
      deckY + 0.006,
      0.04,
      body,
      cfg.lanternCol,
      { roughness: 0.25 },
      mf
    );
    seal.rotation.x = Math.PI * 0.5;
  }

  // 4. Shared cozy open-air interior: left sleeping cot + front-right low tea/study table + cushion
  // Bed / sleeping mat on left side
  const bedX = -0.155;
  const bedZ = -0.05;
  mkMesh(gBox(0.24, 0.036, 0.36), cfg.trimWood, bedX, deckY + 0.018, bedZ, body, 0, { tex: 'wood' }, mf);
  mkMesh(gBox(0.21, 0.022, 0.33), cfg.bedMat, bedX, deckY + 0.044, bedZ, body, 0, { roughness: 0.85 }, mf);
  mkMesh(gBox(0.215, 0.018, 0.21), cfg.bedBlanket, bedX, deckY + 0.056, bedZ + 0.055, body, 0, { roughness: 0.88 }, mf);
  mkMesh(gBox(0.14, 0.026, 0.065), 0xf4ecd8, bedX, deckY + 0.062, bedZ - 0.105, body, 0, { roughness: 0.82 }, mf);

  // Low wooden tea/study table + floor cushion on front-right
  const tblX = 0.11;
  const tblZ = 0.125;
  mkMesh(gBox(0.2, 0.016, 0.14), cfg.trimWood, tblX, deckY + 0.064, tblZ, body, 0, { tex: 'wood' }, mf);
  for (const lx of [-0.075, 0.075]) {
    for (const lz of [-0.05, 0.05]) {
      mkMesh(gBox(0.016, 0.056, 0.016), cfg.trimWood, tblX + lx, deckY + 0.028, tblZ + lz, body, 0, { tex: 'wood' }, mf);
    }
  }
  mkMesh(gCyl(0.068, 0.074, 0.022, 8), cfg.cushionCol, tblX - 0.095, deckY + 0.011, tblZ + 0.02, body, 0, { roughness: 0.85 }, mf);
  // Small teapot & cup on table
  mkMesh(gCyl(0.02, 0.024, 0.028, 7), ln === 3 ? 0x3b8e64 : 0xd9cdb6, tblX + 0.03, deckY + 0.084, tblZ - 0.01, body, 0, { roughness: 0.4 }, mf);
  mkMesh(gCyl(0.01, 0.008, 0.016, 6), 0xf3ead4, tblX - 0.03, deckY + 0.08, tblZ + 0.02, body, 0, { roughness: 0.4 }, mf);

  // 5. Lineage-specific architectural accents & signature interactive props (right-back & corners)
  if (ln === 0) {
    // Sword: Upright twin-sword rack + whetstone + crimson banner accent
    const rx = 0.16;
    const rz = -0.15;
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
    // Body: Granite barbell + kettlebell + bronze buckler on back rail + glowing corner ember brazier
    const bx = 0.165;
    const bz = -0.145;
    mkMesh(gBox(0.19, 0.014, 0.014), 0x3b3d42, bx, deckY + 0.036, bz, body, 0, { roughness: 0.45, metalness: 0.6 }, mf);
    for (const sx of [-0.082, 0.082]) {
      mkMesh(gCyl(0.038, 0.038, 0.026, 7), 0x6f6a60, bx + sx, deckY + 0.038, bz, body, 0, { tex: 'stone' }, mf).rotation.z = Math.PI * 0.5;
    }
    mkMesh(gDodeca(0.032, 0), 0x484b52, bx - 0.03, deckY + 0.03, bz + 0.09, body, 0, { roughness: 0.5, metalness: 0.4 }, mf);
    const shield = mkMesh(gCyl(0.072, 0.072, 0.018, 8), BRONZE_WARM, 0, deckY + 0.105, railZ + 0.02, body, 0x382008, { roughness: 0.38, metalness: 0.5 }, mf);
    shield.rotation.x = Math.PI * 0.5;
    // Front-left warm iron brazier
    const brX = -px + 0.06;
    const brZ = pz - 0.04;
    mkMesh(gCyl(0.045, 0.034, 0.065, 6), 0x3b3532, brX, deckY + 0.032, brZ, body, 0, { roughness: 0.7 }, mf);
    const ember = mkMesh(gOcta(0.032, 0), 0xff6b22, brX, deckY + 0.078, brZ, body, 0xff4500, { roughness: 0.35 }, mf);
    root.userData.an = (_dt: number, tm: number) => {
      ember.scale.setScalar(0.88 + Math.sin(tm * 9.5) * 0.14);
    };
  } else if (ln === 2) {
    // Element: Carved lotus pedestal with levitating glowing elemental crystal
    const cx = 0.16;
    const cz = -0.14;
    mkMesh(gCyl(0.055, 0.068, 0.075, 8), 0xd8d2c4, cx, deckY + 0.038, cz, body, 0, { tex: 'stone' }, mf);
    mkMesh(gCyl(0.066, 0.05, 0.02, 8), GOLD_TRIM, cx, deckY + 0.085, cz, body, 0x443008, { roughness: 0.35 }, mf);
    const crystalBaseY = deckY + 0.165;
    const crystal = mkMesh(gOcta(0.048, 0), 0x4ee6ff, cx, crystalBaseY, cz, body, 0x1694c8, { roughness: 0.25, metalness: 0.2 }, mf);
    crystal.scale.set(0.75, 1.45, 0.75);
    root.userData.an = (dt: number, tm: number) => {
      crystal.rotation.y += dt * 1.35;
      crystal.position.y = crystalBaseY + Math.sin(tm * 2.6) * 0.022;
    };
  } else if (ln === 3) {
    // Alchemy: Miniature glowing bronze cauldron + herb shelf & jade gourds
    const ax = 0.155;
    const az = -0.135;
    mkMesh(gCauldron(0.32), BRONZE_WARM, ax, deckY + 0.032, az, body, 0x3b2408, { roughness: 0.4, metalness: 0.5 }, mf);
    const herbFlame = mkMesh(gOcta(0.032, 0), 0x45f088, ax, deckY + 0.025, az, body, 0x1fc460, { roughness: 0.35 }, mf);
    // Herb shelf with two jade medicine gourds
    mkMesh(gBox(0.16, 0.016, 0.055), 0x5c391e, 0.0, deckY + 0.12, railZ + 0.035, body, 0, { tex: 'wood' }, mf);
    mkMesh(gGourd(0.22), 0x329c68, -0.04, deckY + 0.128, railZ + 0.035, body, 0x0b3a22, { roughness: 0.35 }, mf);
    mkMesh(gGourd(0.18), 0x42b87e, 0.035, deckY + 0.128, railZ + 0.035, body, 0x0b3a22, { roughness: 0.35 }, mf);
    root.userData.an = (_dt: number, tm: number) => {
      herbFlame.scale.y = 0.85 + Math.sin(tm * 8.2) * 0.2;
    };
  } else if (ln === 4) {
    // Formation: Inlaid golden Bagua center rune disc + floating spinning formation halo ring
    mkMesh(gCyl(0.11, 0.11, 0.008, 8), GOLD_TRIM, 0.02, deckY + 0.004, -0.02, body, 0x443008, { roughness: 0.35, metalness: 0.5 }, mf);
    mkMesh(gCyl(0.078, 0.078, 0.01, 8), 0x263259, 0.02, deckY + 0.006, -0.02, body, 0x101830, { roughness: 0.6 }, mf);
    const fx = 0.165;
    const fz = -0.145;
    mkMesh(gCyl(0.046, 0.056, 0.075, 8), 0x36436e, fx, deckY + 0.038, fz, body, 0, { tex: 'stone' }, mf);
    const ringBaseY = deckY + 0.165;
    const halo = mkMesh(gTorus(0.052, 0.009, 6, 8), GOLD_TRIM, fx, ringBaseY, fz, body, 0x805e12, { roughness: 0.3, metalness: 0.65 }, mf);
    halo.rotation.x = 0.55;
    const orb = mkMesh(gOcta(0.022, 0), 0x7cb8ff, fx, ringBaseY, fz, body, 0x3478e8, { roughness: 0.25 }, mf);
    root.userData.an = (dt: number, tm: number) => {
      halo.rotation.z += dt * 1.4;
      halo.rotation.y += dt * 0.7;
      halo.position.y = ringBaseY + Math.sin(tm * 2.2) * 0.015;
      orb.position.y = ringBaseY + Math.sin(tm * 2.2) * 0.015;
      orb.rotation.y -= dt * 1.8;
    };
  } else if (ln === 5) {
    // Steward / Craft: Artisan workbench + spinning brass cog & copper roof chimney finial
    const wx = 0.16;
    const wz = -0.14;
    mkMesh(gBox(0.18, 0.078, 0.11), 0x5c391e, wx, deckY + 0.039, wz, body, 0, { tex: 'wood' }, mf);
    mkMesh(gBox(0.2, 0.016, 0.125), 0x784e2d, wx, deckY + 0.084, wz, body, 0, { tex: 'wood' }, mf);
    const cog = grp(body, wx - 0.02, deckY + 0.135, wz);
    mkMesh(gCyl(0.04, 0.04, 0.014, 8), BRONZE_WARM, 0, 0, 0, cog, 0x3d2808, { roughness: 0.35, metalness: 0.65 }, mf).rotation.x = Math.PI * 0.5;
    mkMesh(gBox(0.098, 0.016, 0.016), GOLD_TRIM, 0, 0, 0, cog, 0x3d2808, { roughness: 0.35, metalness: 0.65 }, mf);
    mkMesh(gBox(0.016, 0.098, 0.014), GOLD_TRIM, 0, 0, 0, cog, 0x3d2808, { roughness: 0.35, metalness: 0.65 }, mf);
    // Warm artisan core lamp
    mkMesh(gCyl(0.018, 0.022, 0.036, 6), 0xffc45c, wx + 0.055, deckY + 0.11, wz + 0.01, body, 0xd87410, { roughness: 0.3 }, mf);
    // Small copper chimney vent atop roof
    mkMesh(gCyl(0.026, 0.032, 0.085, 6), 0xb05834, 0.16, deckY + pH + 0.145, -0.1, body, 0, { roughness: 0.55 }, mf);
    root.userData.an = (dt: number) => {
      cog.rotation.z += dt * 1.1;
    };
  } else {
    // Novice (-1): Leaning bamboo quarterstaff, water jug & bamboo sprout planter
    const staff = mkMesh(gCyl(0.008, 0.01, 0.34, 5), 0x7c5a32, px - 0.05, deckY + 0.165, -pz + 0.045, body, 0, { tex: 'wood' }, mf);
    staff.rotation.z = 0.16;
    staff.rotation.x = -0.08;
    mkMesh(gGourd(0.22), 0xc49c62, tblX + 0.06, deckY, tblZ - 0.13, body, 0, { roughness: 0.6 }, mf);
    mkMesh(gCyl(0.036, 0.028, 0.052, 6), 0x7d654b, -px + 0.05, deckY + 0.026, pz - 0.04, body, 0, { tex: 'stone' }, mf);
    mkMesh(gCyl(0.008, 0.009, 0.16, 5), 0x5c8f42, -px + 0.05, deckY + 0.11, pz - 0.04, body, 0, {}, mf);
    mkMesh(gCone(0.028, 0.06, 5), 0x4f9a44, -px + 0.05, deckY + 0.19, pz - 0.04, body, 0, {}, mf);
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
    if (m.userData?.noHit || mat.transparent || mat.polygonOffset || (mat.emissiveIntensity ?? 0) > 0.5) {
      m.castShadow = false;
    } else {
      m.castShadow = true;
    }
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

  return g;
}
