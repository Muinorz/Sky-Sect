import * as THREE from 'three';
import {
  FLOOR_ZFIGHT_CLEARANCE,
  GROUND_STEP_MAT,
  SURFACE_OVERLAY_MAT,
  gBox,
  gCone,
  gCyl,
  gDodeca,
  gIco,
  gOcta,
  gTorus,
  grp,
  mkMesh,
  pbrMat,
  registerProceduralTexture,
} from '../materials';
import {
  addAncientPillar,
  addAncientRoof,
  addLowPolyMossCluster,
  addLowPolyRubbleCluster,
} from './buildings';
import { batchStaticMeshes } from '../meshBatch';
import type { TileCoord } from '../../types/game';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(a: T[]): T => a[(Math.random() * a.length) | 0];

const DISTANT_ROCK_COLS = [0x607384, 0x6c8090, 0x546777];

export interface AbyssMistHandle {
  group: THREE.Group;
  update: (camX: number, camZ: number, time: number, wonMix: number, flameMix: number) => void;
}

function createMistTexture(seed: number, kind: 'base' | 'veil'): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  let s = seed >>> 0;
  const rand = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = t + Math.imul(t ^ (t >>> 7), 61 | t) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  if (kind === 'base') {
    ctx.fillStyle = '#aeb6c0';
    ctx.fillRect(0, 0, size, size);
    const puffs = 26;
    for (let i = 0; i < puffs; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 90 + rand() * 130;
      const bright = rand() > 0.42;
      const centerCol = bright ? 'rgba(248, 252, 255, 0.24)' : 'rgba(130, 140, 154, 0.22)';
      const edgeCol = bright ? 'rgba(248, 252, 255, 0)' : 'rgba(130, 140, 154, 0)';
      for (const ox of [-size, 0, size]) {
        for (const oy of [-size, 0, size]) {
          const g = ctx.createRadialGradient(x + ox, y + oy, r * 0.1, x + ox, y + oy, r);
          g.addColorStop(0, centerCol);
          g.addColorStop(0.6, edgeCol);
          g.addColorStop(1, edgeCol);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  } else {
    ctx.clearRect(0, 0, size, size);
    const puffs = 28;
    for (let i = 0; i < puffs; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 75 + rand() * 125;
      const alpha = (0.12 + rand() * 0.14).toFixed(3);
      for (const ox of [-size, 0, size]) {
        for (const oy of [-size, 0, size]) {
          const g = ctx.createRadialGradient(x + ox, y + oy, r * 0.08, x + ox, y + oy, r);
          g.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
          g.addColorStop(0.55, `rgba(255, 255, 255, ${(Number(alpha) * 0.35).toFixed(3)})`);
          g.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function addDistantPeak(
  parent: THREE.Object3D,
  px: number,
  py: number,
  pz: number,
  ph: number,
  pr: number,
  variant: number
) {
  const pk = grp(parent, px, py, pz);
  const rockCol = DISTANT_ROCK_COLS[variant % DISTANT_ROCK_COLS.length];
  const twinCol = DISTANT_ROCK_COLS[(variant + 1) % DISTANT_ROCK_COLS.length];
  const rootCol = 0x475664;

  // Serene Shan Shui distant mountain silhouette veiled in atmospheric mist
  const body = mkMesh(gCone(pr, ph, 7), rockCol, 0, ph * 0.2, 0, pk, 0x16222c, {
    roughness: 0.94,
    metalness: 0.01,
    emissiveIntensity: 0.14,
    flatShading: false,
    tex: 'none',
  });
  body.rotation.y = variant * 0.65;
  body.castShadow = false;
  body.receiveShadow = false;

  // Secondary twin peak
  const twinX = pr * 0.56 * (variant & 1 ? -1 : 1);
  const twinZ = pr * 0.24;
  const twin = mkMesh(gCone(pr * 0.62, ph * 0.72, 6), twinCol, twinX, ph * 0.08, twinZ, pk, 0x16222c, {
    roughness: 0.94,
    metalness: 0.01,
    emissiveIntensity: 0.14,
    flatShading: false,
    tex: 'none',
  });
  twin.rotation.y = variant * 1.1;
  twin.castShadow = false;
  twin.receiveShadow = false;

  // Tapered underside root descending into the Dark Mist abyss
  const root = mkMesh(gCone(pr * 0.94, ph * 0.58, 6), rootCol, 0, -ph * 0.54, 0, pk, 0, {
    roughness: 0.96,
    metalness: 0.01,
    flatShading: false,
    tex: 'none',
  });
  root.rotation.x = Math.PI;
  root.castShadow = false;
  root.receiveShadow = false;

  // Soft smooth-shaded mist collar hugging the peak waist
  for (let c = 0; c < 2; c++) {
    const ca = c * 2.8 + variant * 0.7;
    const puff = mkMesh(
      gIco(pr * rnd(0.42, 0.56), 1),
      0xc2d3de,
      Math.cos(ca) * pr * 0.76,
      -ph * 0.14 + c * 0.26,
      Math.sin(ca) * pr * 0.76,
      pk,
      0x768d9e,
      {
        roughness: 0.98,
        emissiveIntensity: 0.28,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
        flatShading: false,
        tex: 'none',
      }
    );
    puff.scale.set(1.55, 0.42, 1.3);
    puff.rotation.y = ca;
    puff.castShadow = false;
    puff.receiveShadow = false;
  }
}

export function freezeStaticSubtree(obj: THREE.Object3D, freezeRoot = true): void {
  obj.updateMatrixWorld(true);
  obj.traverse((ch) => {
    if (ch === obj && !freezeRoot) return;
    ch.matrixAutoUpdate = false;
    ch.updateMatrix();
  });
}

export interface SectTileInstancerHandle {
  group: THREE.Group;
  addTile: (i: number, j: number, up: boolean) => TileCoord;
  updateRising: (dt: number) => void;
  setVisible: (vis: boolean) => void;
}

const _tiPos = new THREE.Vector3();
const _tiQuat = new THREE.Quaternion();
const _tiEuler = new THREE.Euler();
const _tiScale = new THREE.Vector3(1, 1, 1);
const _tiZeroScale = new THREE.Vector3(0, 0, 0);
const _tiMat4 = new THREE.Matrix4();
const _tiYAxis = new THREE.Vector3(0, 1, 0);
const _tiCol = new THREE.Color();

interface TilePropInstanceEntry {
  bucket: number;
  slot: number;
  lx: number;
  ly: number;
  lz: number;
  rx: number;
  ry: number;
  rz: number;
  sx: number;
  sy: number;
  sz: number;
}

/**
 * Batched InstancedMesh terrain + surface prop renderer for Sky Sect main island tiles.
 * Collapses ~240..840 hex strata AND ~450..900 individual flagstone/flower/pebble props
 * down to 10 total draw calls while preserving exact visuals, per-tile hiding under buildings,
 * and rising expansion animation.
 */
export function createSectTileInstancer(scene: THREE.Scene): SectTileInstancerHandle {
  const MAX_TILES = 640;
  const group = new THREE.Group();
  scene.add(group);

  const topMat = pbrMat(0xffffff, 0, {
    roughness: 0.86,
    metalness: 0.02,
    tex: 'grass',
    texRepeat: 1.4,
    unique: true,
  });
  const soilMat = pbrMat(0xffffff, 0, {
    roughness: 0.9,
    metalness: 0.02,
    tex: 'stone',
    unique: true,
  });
  const rockMat = pbrMat(0xffffff, 0, {
    roughness: 0.92,
    metalness: 0.03,
    flatShading: true,
    tex: 'stone',
    unique: true,
  });

  const topInst = new THREE.InstancedMesh(gCyl(0.72, 0.67, 0.16, 6), topMat, MAX_TILES);
  const soilInst = new THREE.InstancedMesh(gCyl(0.66, 0.52, 0.24, 6), soilMat, MAX_TILES);
  const rockInst = new THREE.InstancedMesh(gCyl(0.58, 0.42, 0.3, 6), rockMat, MAX_TILES);
  topInst.count = soilInst.count = rockInst.count = 0;
  topInst.castShadow = soilInst.castShadow = rockInst.castShadow = false;
  topInst.receiveShadow = soilInst.receiveShadow = rockInst.receiveShadow = true;
  topInst.frustumCulled = soilInst.frustumCulled = rockInst.frustumCulled = false;
  topInst.matrixAutoUpdate = soilInst.matrixAutoUpdate = rockInst.matrixAutoUpdate = false;
  topInst.updateMatrix();
  soilInst.updateMatrix();
  rockInst.updateMatrix();
  group.add(topInst, soilInst, rockInst);

  // 7 shared InstancedMeshes for all surface props across all tiles
  const mkPropInst = (
    geo: THREE.BufferGeometry,
    mat: THREE.MeshStandardMaterial,
    cap: number,
    receiveShadow: boolean
  ): THREE.InstancedMesh => {
    const im = new THREE.InstancedMesh(geo, mat, cap);
    im.count = 0;
    im.castShadow = false;
    im.receiveShadow = receiveShadow;
    im.frustumCulled = false;
    im.matrixAutoUpdate = false;
    im.updateMatrix();
    group.add(im);
    return im;
  };

  const propInsts: THREE.InstancedMesh[] = [
    // 0: street hub cylinder
    mkPropInst(
      gCyl(0.21, 0.225, 0.014, 8),
      pbrMat(0xffffff, 0, { roughness: 0.88, tex: 'stone', ...GROUND_STEP_MAT, unique: true }),
      140,
      true
    ),
    // 1: street flagstones & hub arms (unit box in X/Z, height 0.01)
    mkPropInst(
      gBox(1, 0.01, 1),
      pbrMat(0xffffff, 0, { roughness: 0.9, tex: 'stone', ...GROUND_STEP_MAT, unique: true }),
      1400,
      true
    ),
    // 2: glazed ceramic roof chips & shards (unit box in X/Z, height 0.008)
    mkPropInst(
      gBox(1, 0.008, 1),
      pbrMat(0xffffff, 0, { roughness: 0.77, tex: 'roof', ...GROUND_STEP_MAT, unique: true }),
      420,
      false
    ),
    // 3: wildflower stems (unit height cylinder)
    mkPropInst(
      gCyl(0.008, 0.01, 1, 4),
      pbrMat(0xffffff, 0, { tex: 'none', unique: true }),
      220,
      false
    ),
    // 4: wildflower petals (unit radius octahedron)
    mkPropInst(
      gOcta(1, 0),
      pbrMat(0xffffff, 0x221a10, { tex: 'none', unique: true }),
      220,
      false
    ),
    // 5: meadow moss cushions (unit radius icosahedron)
    mkPropInst(
      gIco(1, 0),
      pbrMat(0xffffff, 0, { roughness: 0.88, tex: 'grass', unique: true }),
      240,
      false
    ),
    // 6: smooth stone pebbles (unit radius dodecahedron)
    mkPropInst(
      gDodeca(1, 0),
      pbrMat(0xffffff, 0, { roughness: 0.92, flatShading: true, tex: 'stone', unique: true }),
      240,
      false
    ),
  ];
  const propCaps = [140, 1400, 420, 220, 220, 240, 240];
  const propCounts = [0, 0, 0, 0, 0, 0, 0];

  const writePropEntry = (
    e: TilePropInstanceEntry,
    tileX: number,
    tileY: number,
    tileZ: number,
    microStep: number,
    visible: boolean
  ) => {
    const im = propInsts[e.bucket];
    if (!visible) {
      _tiPos.set(tileX, -50, tileZ);
      _tiQuat.identity();
      _tiMat4.compose(_tiPos, _tiQuat, _tiZeroScale);
    } else {
      _tiPos.set(tileX + e.lx, tileY + microStep + e.ly, tileZ + e.lz);
      _tiEuler.set(e.rx, e.ry, e.rz);
      _tiQuat.setFromEuler(_tiEuler);
      _tiScale.set(e.sx, e.sy, e.sz);
      _tiMat4.compose(_tiPos, _tiQuat, _tiScale);
    }
    im.setMatrixAt(e.slot, _tiMat4);
    im.instanceMatrix.needsUpdate = true;
  };

  const pushProp = (
    entries: TilePropInstanceEntry[],
    bucket: number,
    colHex: number,
    lx: number,
    ly: number,
    lz: number,
    rx: number,
    ry: number,
    rz: number,
    sx: number,
    sy: number,
    sz: number,
    tileX: number,
    tileY: number,
    tileZ: number,
    microStep: number
  ) => {
    const slot = propCounts[bucket];
    if (slot >= propCaps[bucket]) return;
    propCounts[bucket] = slot + 1;
    const im = propInsts[bucket];
    im.count = propCounts[bucket];
    _tiCol.setHex(colHex);
    im.setColorAt(slot, _tiCol);
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    const entry: TilePropInstanceEntry = { bucket, slot, lx, ly, lz, rx, ry, rz, sx, sy, sz };
    entries.push(entry);
    writePropEntry(entry, tileX, tileY, tileZ, microStep, true);
  };

  let count = 0;
  const meadowPalette = [0x6e9f48, 0x77a84f, 0x679642, 0x7eb056, 0x6c9b46];
  const risingTiles: {
    slot: number;
    x: number;
    z: number;
    microStep: number;
    yaw: number;
    y: number;
    entries: TilePropInstanceEntry[];
    isVisible: () => boolean;
    setY: (ny: number) => void;
  }[] = [];

  const writeTileMatrices = (slot: number, x: number, y: number, z: number, microStep: number, yaw: number) => {
    _tiScale.set(1, 1, 1);
    _tiQuat.setFromAxisAngle(_tiYAxis, yaw);
    _tiPos.set(x, y - 0.08 + microStep, z);
    _tiMat4.compose(_tiPos, _tiQuat, _tiScale);
    topInst.setMatrixAt(slot, _tiMat4);

    _tiQuat.setFromAxisAngle(_tiYAxis, yaw + 0.3);
    _tiPos.set(x, y - 0.26 + microStep, z);
    _tiMat4.compose(_tiPos, _tiQuat, _tiScale);
    soilInst.setMatrixAt(slot, _tiMat4);

    _tiQuat.setFromAxisAngle(_tiYAxis, yaw + 0.5);
    _tiPos.set(x, y - 0.51 + microStep, z);
    _tiMat4.compose(_tiPos, _tiQuat, _tiScale);
    rockInst.setMatrixAt(slot, _tiMat4);
  };

  const addTile = (i: number, j: number, up: boolean): TileCoord => {
    const x = i - 3.5;
    const z = j - 3.5;
    const y0 = up ? rnd(-6, -3) : 0;
    const grassCol = meadowPalette[Math.abs((i * 7 + j * 13) % meadowPalette.length)];
    const soilCol = (i + j) & 1 ? 0x6e543b : 0x634b34;
    const rockCol = (i * 3 + j) & 1 ? 0x7a654f : 0x6b5844;
    const stepIdx = (((i % 3) + 3) % 3) * 3 + (((j % 3) + 3) % 3);
    const microStep = -0.062 + stepIdx * 0.0055;
    const yaw = ((Math.abs(i * 11 + j * 5) % 6) / 6) * Math.PI * 0.5;

    const entries: TilePropInstanceEntry[] = [];
    const mi = ((i % 3) + 3) % 3;
    const mj = ((j % 3) + 3) % 3;
    const onStreet = mi === 0 || mj === 0;
    const roll = Math.random();
    if (onStreet) {
      const stoneCols = [0xc4bba6, 0xb6ad98, 0xcfc6b2];
      if (mi === 0 && mj === 0) {
        pushProp(entries, 0, 0xcbc2ae, 0, 0.008, 0, 0, 0, 0, 1, 1, 1, x, y0, z, microStep);
        for (const [sx, sz] of [
          [0.34, 0],
          [-0.34, 0],
          [0, 0.34],
          [0, -0.34],
        ]) {
          pushProp(entries, 1, pick(stoneCols), sx, 0.006, sz, 0, 0, 0, 0.17, 1, 0.17, x, y0, z, microStep);
        }
      } else {
        for (let s = -1; s <= 1; s++) {
          const px = mi === 0 ? (s & 1) * 0.04 : s * 0.31;
          const pz = mj === 0 ? (s & 1) * 0.04 : s * 0.31;
          const ry = s * 0.08 + ((i + j) & 1 ? 0.04 : -0.04);
          pushProp(
            entries,
            1,
            pick(stoneCols),
            px,
            0.006 + (s + 1) * 0.003,
            pz,
            0,
            ry,
            0,
            mi === 0 ? 0.24 : 0.22,
            1,
            mj === 0 ? 0.24 : 0.22,
            x,
            y0,
            z,
            microStep
          );
        }
      }
      if (roll < 0.16) {
        pushProp(
          entries,
          2,
          pick([0x3b5978, 0x8a3e2d, 0x2f7d5c]),
          mi === 0 ? rnd(-0.26, 0.26) : rnd(-0.18, 0.18),
          0.006,
          mj === 0 ? rnd(-0.26, 0.26) : rnd(-0.18, 0.18),
          0,
          rnd(0, 3.14),
          0,
          0.046,
          1,
          0.036,
          x,
          y0,
          z,
          microStep
        );
      }
    } else if (roll < 0.5) {
      const px = rnd(-0.32, 0.32);
      const pz = rnd(-0.32, 0.32);
      if (roll < 0.15) {
        const stemH = rnd(0.032, 0.05);
        pushProp(entries, 3, 0x3f9648, px, 0.018, pz, 0, 0, rnd(-0.18, 0.18), 1, stemH, 1, x, y0, z, microStep);
        const petR = rnd(0.024, 0.036);
        pushProp(
          entries,
          4,
          pick([0xffe07a, 0xf6a8bf, 0xfaf6ec, 0xb8e6ff]),
          px,
          0.042,
          pz,
          0,
          0,
          0,
          petR * rnd(0.9, 1.2),
          petR * 0.55,
          petR * rnd(0.9, 1.2),
          x,
          y0,
          z,
          microStep
        );
      } else if (roll < 0.28) {
        const r = rnd(0.055, 0.105);
        pushProp(
          entries,
          5,
          pick([0x5a9e48, 0x69af54, 0x4b8c3f]),
          px,
          r * 0.18,
          pz,
          0,
          rnd(0, Math.PI),
          0,
          r * rnd(1.0, 1.4),
          r * 0.3,
          r * rnd(0.9, 1.3),
          x,
          y0,
          z,
          microStep
        );
      } else if (roll < 0.38) {
        const r = rnd(0.036, 0.068);
        pushProp(
          entries,
          6,
          pick([0x8e877a, 0x7c766a]),
          px,
          r * 0.22,
          pz,
          rnd(-0.12, 0.12),
          rnd(0, 3),
          rnd(-0.12, 0.12),
          r * rnd(0.9, 1.3),
          r * 0.32,
          r * rnd(0.8, 1.15),
          x,
          y0,
          z,
          microStep
        );
      } else {
        const shardCols = [0x3b5978, 0x9c4835, 0x2f7d5c, 0x4c5864];
        for (let sIdx = 0; sIdx < 2; sIdx++) {
          pushProp(
            entries,
            2,
            pick(shardCols),
            px + (sIdx === 0 ? 0 : rnd(-0.08, 0.08)),
            0.004,
            pz + (sIdx === 0 ? 0 : rnd(-0.08, 0.08)),
            rnd(-0.08, 0.08),
            rnd(0, 3.14),
            rnd(-0.08, 0.08),
            rnd(0.038, 0.058),
            1,
            rnd(0.028, 0.044),
            x,
            y0,
            z,
            microStep
          );
        }
      }
    }

    // Lightweight detached handle (never added to scene graph) whose .visible toggles this tile's instanced props
    let propsVis = true;
    let curTileY = y0;
    const props = new THREE.Group();
    Object.defineProperty(props, 'visible', {
      configurable: true,
      enumerable: true,
      get: () => propsVis,
      set: (nextVis: boolean) => {
        const nv = Boolean(nextVis);
        if (nv === propsVis) return;
        propsVis = nv;
        for (let k = 0; k < entries.length; k++) {
          writePropEntry(entries[k], x, curTileY, z, microStep, propsVis);
        }
      },
    });

    if (count < MAX_TILES) {
      const slot = count++;
      topInst.count = soilInst.count = rockInst.count = count;
      writeTileMatrices(slot, x, y0, z, microStep, yaw);
      _tiCol.setHex(grassCol);
      topInst.setColorAt(slot, _tiCol);
      _tiCol.setHex(soilCol);
      soilInst.setColorAt(slot, _tiCol);
      _tiCol.setHex(rockCol);
      rockInst.setColorAt(slot, _tiCol);
      topInst.instanceMatrix.needsUpdate = true;
      soilInst.instanceMatrix.needsUpdate = true;
      rockInst.instanceMatrix.needsUpdate = true;
      if (topInst.instanceColor) topInst.instanceColor.needsUpdate = true;
      if (soilInst.instanceColor) soilInst.instanceColor.needsUpdate = true;
      if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
      if (up) {
        risingTiles.push({
          slot,
          x,
          z,
          microStep,
          yaw,
          y: y0,
          entries,
          isVisible: () => propsVis,
          setY: (ny: number) => {
            curTileY = ny;
          },
        });
      }
    }

    return { i, j, x, z, props };
  };

  const updateRising = (dt: number) => {
    if (risingTiles.length === 0) return;
    for (let k = risingTiles.length - 1; k >= 0; k--) {
      const rt = risingTiles[k];
      rt.y = Math.min(0, rt.y + dt * (1 - rt.y * 1.5));
      rt.setY(rt.y);
      writeTileMatrices(rt.slot, rt.x, rt.y, rt.z, rt.microStep, rt.yaw);
      if (rt.isVisible()) {
        for (let ei = 0; ei < rt.entries.length; ei++) {
          writePropEntry(rt.entries[ei], rt.x, rt.y, rt.z, rt.microStep, true);
        }
      }
      if (rt.y >= 0) {
        risingTiles.splice(k, 1);
      }
    }
    topInst.instanceMatrix.needsUpdate = true;
    soilInst.instanceMatrix.needsUpdate = true;
    rockInst.instanceMatrix.needsUpdate = true;
  };

  const setVisible = (vis: boolean) => {
    group.visible = vis;
  };

  return { group, addTile, updateRising, setVisible };
}

/**
 * Sky Sect main island tile:
 * - Crisp hexagonal low-poly meadow turf cap, earth stratum, and shallow beveled rock base
 * - Non-overlapping vertical bounds ([-0.634 .. 0]) so the island rock core underneath never Z-fights
 * - Surface stepping flagstones, wildflowers, moss cushions & pebbles in a toggleable group
 */
export function buildTileMesh(
  scene: THREE.Scene,
  i: number,
  j: number,
  up: boolean,
  rising: THREE.Group[]
): TileCoord {
  const x = i - 3.5;
  const z = j - 3.5;
  const g = new THREE.Group();
  g.position.set(x, up ? rnd(-6, -3) : 0, z);
  scene.add(g);
  if (up) rising.push(g);

  const meadowPalette = [0x6e9f48, 0x77a84f, 0x679642, 0x7eb056, 0x6c9b46];
  const grassCol = meadowPalette[Math.abs((i * 7 + j * 13) % meadowPalette.length)];
  const stepIdx = (((i % 3) + 3) % 3) * 3 + (((j % 3) + 3) % 3);
  const microStep = -0.062 + stepIdx * 0.0055;
  const yaw = ((Math.abs(i * 11 + j * 5) % 6) / 6) * Math.PI * 0.5;

  const topCap = mkMesh(gCyl(0.72, 0.67, 0.16, 6), grassCol, 0, -0.08 + microStep, 0, g, 0, {
    roughness: 0.86,
    metalness: 0.02,
    tex: 'grass',
    texRepeat: 1.4,
  });
  topCap.rotation.y = yaw;
  topCap.castShadow = false;

  const soilCol = (i + j) & 1 ? 0x6e543b : 0x634b34;
  const soil = mkMesh(gCyl(0.66, 0.52, 0.24, 6), soilCol, 0, -0.26 + microStep, 0, g, 0, {
    roughness: 0.9,
    metalness: 0.02,
    tex: 'stone',
  });
  soil.rotation.y = yaw + 0.3;
  soil.castShadow = false;

  const rockCol = (i * 3 + j) & 1 ? 0x7a654f : 0x6b5844;
  const rockBase = mkMesh(gCyl(0.58, 0.42, 0.3, 6), rockCol, 0, -0.51 + microStep, 0, g, 0, {
    roughness: 0.92,
    metalness: 0.03,
    flatShading: true,
    tex: 'stone',
  });
  rockBase.rotation.y = yaw + 0.5;
  rockBase.castShadow = false;

  const props = new THREE.Group();
  props.position.y = microStep;
  g.add(props);
  batchStaticMeshes(g, { skip: [props] });
  if (!up) freezeStaticSubtree(g, true);
  return { i, j, x, z, props, root: g };
}



/**
 * Static faceted energy crystal cluster embedded inside an island's underside rock tip
 * so roughly half of the crystal emerges downward with zero spinning rings or per-frame churn.
 */
function buildEmbeddedCrystalCore(
  parent: THREE.Group,
  color: number,
  emissive: number,
  scale = 1,
  shardColor = color,
  unique = false
): THREE.MeshStandardMaterial[] {
  const mainOpts = {
    roughness: 0.16,
    metalness: 0.24,
    emissiveIntensity: 0.88,
    flatShading: true,
    tex: 'none' as const,
    unique,
  };
  const shardOpts = {
    roughness: 0.18,
    metalness: 0.2,
    emissiveIntensity: 0.78,
    flatShading: true,
    tex: 'none' as const,
    unique,
  };

  // Primary crystal shaft: upper half seated inside the rock cone, lower half jutting downward
  const main = mkMesh(
    gCone(0.56 * scale, 1.9 * scale, 6),
    color,
    0,
    -0.28 * scale,
    0,
    parent,
    emissive,
    mainOpts
  );
  main.rotation.x = Math.PI;
  main.castShadow = false;

  // 3 asymmetric crystal shards sprouting diagonally out of the surrounding rock face
  const shards: [number, number, number, number, number, number][] = [
    [0.15, 1.18, 0.26, 0.38, 0.42, 0.08],
    [2.32, 1.02, 0.22, -0.34, 0.44, -0.14],
    [4.42, 0.92, 0.2, 0.12, 0.46, 0.36],
  ];
  const mats: THREE.MeshStandardMaterial[] = [main.material as THREE.MeshStandardMaterial];
  for (const [ang, h, r, tiltX, offR, tiltZ] of shards) {
    const sh = mkMesh(
      gCone(r * scale, h * scale, 5),
      shardColor,
      Math.cos(ang) * offR * scale,
      -0.08 * scale,
      Math.sin(ang) * offR * scale,
      parent,
      emissive,
      shardOpts
    );
    sh.rotation.set(Math.PI + tiltX, ang, tiltZ);
    sh.castShadow = false;
    mats.push(sh.material as THREE.MeshStandardMaterial);
  }
  return mats;
}

export function buildIslandCore(scene: THREE.Scene) {
  // Clean sculpted low-poly floating rock root starting seamlessly inside rockBase bottom (-0.648)
  const coneGroup = new THREE.Group();
  coneGroup.position.set(0, -0.648, 0);
  scene.add(coneGroup);

  const rockMatOpts = { roughness: 0.92, metalness: 0.04, flatShading: true, tex: 'stone' as const };

  // Upper rocky collar tucked neatly under the outer island rim (local y in [-0.95 .. 0])
  const upperCollar = mkMesh(gCyl(3.85, 3.05, 0.95, 8), 0x755d45, 0, -0.475, 0, coneGroup, 0, rockMatOpts);
  upperCollar.castShadow = false;

  // Main tapered central rock spire (local y in [-4.70 .. -0.60])
  const mainSpire = mkMesh(gCone(3.15, 4.1, 6), 0x6b543e, 0, -2.65, 0, coneGroup, 0, rockMatOpts);
  mainSpire.rotation.x = Math.PI;
  mainSpire.castShadow = false;

  // 4 clean faceted flanking rock buttresses blending into the underside core
  const flankAngles = [0.35, 1.95, 3.5, 5.05];
  flankAngles.forEach((ang, idx) => {
    const r = 2.02 + (idx & 1) * 0.12;
    const h = 2.55 + (idx & 1) * 0.32;
    const flank = mkMesh(
      gCone(1.38, h, 5),
      idx & 1 ? 0x7a6249 : 0x644f3a,
      Math.cos(ang) * r,
      -0.45 - h * 0.5,
      Math.sin(ang) * r,
      coneGroup,
      0,
      rockMatOpts
    );
    flank.rotation.x = Math.PI;
    flank.rotation.y = ang;
    flank.castShadow = false;
  });

  // Static embedded energy crystal cluster growing halfway out of the rock tip (zero spinning rings/lag)
  const spire = new THREE.Group();
  spire.position.set(0, -0.648 - 4.18, 0);
  scene.add(spire);
  buildEmbeddedCrystalCore(spire, 0x6beeff, 0x1690be, 1.16, 0x9cf8ff);

  // 4 clean distant floating pine sky-islets well outside Stage 4 perimeter (r ~ 11.6..13.2)
  const isletsGroup = new THREE.Group();
  scene.add(isletsGroup);
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + 0.52;
    const rad = 11.8 + (k & 1) * 1.4;
    const yy = -1.35 - (k % 2) * 0.45;
    const islet = grp(isletsGroup, Math.cos(a) * rad, yy, Math.sin(a) * rad);

    const crag = mkMesh(gCone(0.56, 1.35, 5), 0x745d46, 0, -0.38, 0, islet, 0, rockMatOpts);
    crag.rotation.x = Math.PI;
    crag.castShadow = false;

    const turf = mkMesh(gCyl(0.52, 0.44, 0.14, 6), 0x6a9b47, 0, 0.3, 0, islet, 0, {
      roughness: 0.86,
      tex: 'grass',
    });
    turf.castShadow = false;

    const trunk = mkMesh(gCyl(0.03, 0.048, 0.3, 5), 0x563922, 0, 0.48, 0, islet, 0, { tex: 'wood' });
    trunk.castShadow = false;
    const crown1 = mkMesh(gCone(0.24, 0.3, 5), 0x3b7a44, 0, 0.68, 0, islet, 0, { tex: 'grass' });
    crown1.castShadow = false;
    const crown2 = mkMesh(gCone(0.17, 0.24, 5), 0x489152, 0, 0.84, 0, islet, 0, { tex: 'grass' });
    crown2.castShadow = false;
  }

  // Distant misty Shan Shui peaks rising above the Dark Mist sea
  const peakCoords: [number, number, number, number, number, number][] = [
    [-28, -9.2, -5, 12.2, 4.4, 0],
    [29, -9.5, -4, 13.0, 4.6, 1],
    [-31, -8.2, -20, 13.5, 4.8, 2],
    [31, -8.5, -21, 12.6, 4.5, 3],
    [-24, -10.4, 16, 10.2, 3.8, 1],
    [25, -10.0, 15, 10.8, 4.0, 0],
    [-19, -9.2, -40, 11.8, 4.2, 3],
    [20, -8.8, -39, 12.4, 4.3, 2],
    [-10, -10.8, 24.5, 9.5, 3.5, 2],
    [12, -10.4, 23.5, 10.0, 3.7, 3],
    [-34, -8.6, -34, 12.8, 4.5, 0],
    [34, -8.4, -33, 13.2, 4.6, 1],
  ];
  const peaksGroup = grp(scene, 0, 0, 0);
  for (const [px, py, pz, ph, pr, variant] of peakCoords) {
    addDistantPeak(peaksGroup, px, py, pz, ph, pr, variant);
  }
  batchStaticMeshes(peaksGroup);
  freezeStaticSubtree(peaksGroup, true);
  batchStaticMeshes(coneGroup);
  batchStaticMeshes(spire);
  batchStaticMeshes(isletsGroup);

  // Soft, calm low-contrast mist banks drifting gently along the outer lower rim
  const clouds: THREE.Group[] = [];
  for (let i = 0; i < 8; i++) {
    const g = new THREE.Group();
    const puffs = 3 + (i % 2);
    for (let k = 0; k < puffs; k++) {
      const m = mkMesh(
        gIco(rnd(1.15, 1.85), 1),
        0xc0d0da,
        (k - puffs / 2) * rnd(0.85, 1.15),
        rnd(-0.08, 0.18),
        rnd(-0.52, 0.52),
        g,
        0x718596,
        {
          roughness: 0.98,
          metalness: 0,
          emissiveIntensity: 0.28,
          flatShading: false,
          transparent: true,
          opacity: 0.28,
          depthWrite: false,
          tex: 'none',
        }
      );
      m.scale.set(rnd(1.25, 1.65), rnd(0.36, 0.48), rnd(1.05, 1.35));
      m.rotation.set(0, rnd(0, Math.PI), 0);
      m.castShadow = false;
      m.receiveShadow = false;
    }
    const ringAng = (i / 8) * Math.PI * 2 + 0.4;
    const ringRad = 15 + (i % 3) * 4.5;
    g.position.set(Math.cos(ringAng) * ringRad, rnd(-7.8, -5.0), Math.sin(ringAng) * ringRad - 6);
    batchStaticMeshes(g);
    scene.add(g);
    clouds.push(g);
  }

  // Deep Dark Mist Sea ("หมอกทมิฬ") blanketing the world below all floating islands
  const abyssGroup = grp(scene, 0, 0, 0);
  const planeSize = 320;
  const baseRepeat = 3.2;
  const veilRepeat = 2.4;

  const baseTex = createMistTexture(77, 'base');
  baseTex.repeat.set(baseRepeat, baseRepeat);
  const baseMat = new THREE.MeshBasicMaterial({
    map: baseTex,
    color: 0x1e2838,
    fog: true,
    depthWrite: true,
  });
  const baseGeo = new THREE.PlaneGeometry(planeSize, planeSize);
  const basePlane = new THREE.Mesh(baseGeo, baseMat);
  basePlane.rotation.x = -Math.PI / 2;
  basePlane.position.set(0, -16.8, 0);
  basePlane.renderOrder = -20;
  abyssGroup.add(basePlane);

  const veilTex = createMistTexture(137, 'veil');
  veilTex.repeat.set(veilRepeat, veilRepeat);
  const veilMat = new THREE.MeshBasicMaterial({
    map: veilTex,
    color: 0x3b4d64,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    fog: true,
  });
  const veilGeo = new THREE.PlaneGeometry(planeSize, planeSize);
  const veilPlane = new THREE.Mesh(veilGeo, veilMat);
  veilPlane.rotation.x = -Math.PI / 2;
  veilPlane.position.set(0, -14.2, 0);
  veilPlane.renderOrder = -10;
  abyssGroup.add(veilPlane);

  const cBaseDark = new THREE.Color(0x1d2636);
  const cBaseFlame = new THREE.Color(0x2a2232);
  const cBaseDawn = new THREE.Color(0x6e8b9f);
  const cVeilDark = new THREE.Color(0x3a4b61);
  const cVeilFlame = new THREE.Color(0x564352);
  const cVeilDawn = new THREE.Color(0xc9dae4);
  const cTmpA = new THREE.Color();

  const abyssMist: AbyssMistHandle = {
    group: abyssGroup,
    update: (camX: number, camZ: number, time: number, wonMix: number, flameMix: number) => {
      basePlane.position.x = camX;
      basePlane.position.z = camZ;
      veilPlane.position.x = camX;
      veilPlane.position.z = camZ;

      const baseScale = baseRepeat / planeSize;
      baseTex.offset.set(camX * baseScale + time * 0.0024, -camZ * baseScale + time * 0.0014);

      const veilScale = veilRepeat / planeSize;
      veilTex.offset.set(camX * veilScale - time * 0.0032, -camZ * veilScale + time * 0.002);

      cTmpA.copy(cBaseDark).lerp(cBaseFlame, flameMix);
      baseMat.color.copy(cTmpA).lerp(cBaseDawn, wonMix);

      cTmpA.copy(cVeilDark).lerp(cVeilFlame, flameMix);
      veilMat.color.copy(cTmpA).lerp(cVeilDawn, wonMix);
      veilMat.opacity = 0.42 + wonMix * 0.1;
    },
  };

  return { coneGroup, spire, isletsGroup, clouds, abyssMist };
}

function createDeterministicRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = t + Math.imul(t ^ (t >>> 7), 61 | t) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createRiverStreamTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const rand = createDeterministicRand(711);

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, 'rgba(235, 252, 255, 0.92)');
  grad.addColorStop(0.09, 'rgba(130, 228, 255, 0.88)');
  grad.addColorStop(0.28, 'rgba(42, 190, 240, 0.86)');
  grad.addColorStop(0.5, 'rgba(72, 224, 255, 0.90)');
  grad.addColorStop(0.72, 'rgba(42, 190, 240, 0.86)');
  grad.addColorStop(0.91, 'rgba(130, 228, 255, 0.88)');
  grad.addColorStop(1.0, 'rgba(235, 252, 255, 0.92)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Seamless flowing current ribbons along X
  for (let i = 0; i < 34; i++) {
    const x = rand() * w;
    const y = 10 + rand() * (h - 20);
    const len = 36 + rand() * 68;
    const lw = 1.2 + rand() * 2.6;
    const bright = rand() > 0.4;
    ctx.strokeStyle = bright ? 'rgba(238, 253, 255, 0.42)' : 'rgba(18, 128, 178, 0.24)';
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    for (const ox of [-w, 0, w]) {
      ctx.beginPath();
      ctx.moveTo(x + ox, y);
      ctx.quadraticCurveTo(x + ox + len * 0.5, y + (rand() - 0.5) * 6, x + ox + len, y);
      ctx.stroke();
    }
  }

  // Crisp aerated foam wisps near canal edges
  for (let i = 0; i < 24; i++) {
    const x = rand() * w;
    const y = rand() > 0.5 ? 4 + rand() * 10 : h - 14 + rand() * 10;
    const len = 14 + rand() * 34;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.4 + rand() * 1.4;
    for (const ox of [-w, 0, w]) {
      ctx.beginPath();
      ctx.moveTo(x + ox, y);
      ctx.lineTo(x + ox + len, y + (rand() - 0.5) * 2.5);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return registerProceduralTexture(tex, true);
}

function createStoneCurbTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 64;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const rand = createDeterministicRand(823);

  ctx.fillStyle = '#ddd6c7';
  ctx.fillRect(0, 0, w, h);

  const blocks = 6;
  const bw = w / blocks;
  for (let i = 0; i < blocks; i++) {
    const shade = 205 + Math.floor(rand() * 26);
    ctx.fillStyle = `rgb(${shade}, ${shade - 5}, ${shade - 14})`;
    ctx.fillRect(i * bw + 1, 2, bw - 2, h - 4);
    ctx.fillStyle = 'rgba(72, 66, 56, 0.34)';
    ctx.fillRect(i * bw, 0, 2, h);
  }
  for (let i = 0; i < 65; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 1 + rand() * 2.4;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,252,245,0.22)' : 'rgba(92,86,74,0.18)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return registerProceduralTexture(tex, true);
}

function createCascadeCoreTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const rand = createDeterministicRand(937);

  const bg = ctx.createLinearGradient(0, 0, w, 0);
  bg.addColorStop(0.0, 'rgba(42, 184, 232, 0.85)');
  bg.addColorStop(0.2, 'rgba(64, 212, 250, 0.92)');
  bg.addColorStop(0.5, 'rgba(104, 234, 255, 0.95)');
  bg.addColorStop(0.8, 'rgba(64, 212, 250, 0.92)');
  bg.addColorStop(1.0, 'rgba(42, 184, 232, 0.85)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Seamless vertical silky water ribbons
  for (let i = 0; i < 42; i++) {
    const x = 10 + rand() * (w - 20);
    const y = rand() * h;
    const len = 48 + rand() * 110;
    const lw = 2.2 + rand() * 5.2;
    const col = rand() > 0.35 ? 'rgba(210, 249, 255, 0.32)' : 'rgba(22, 136, 184, 0.25)';
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    for (const oy of [-h, 0, h]) {
      ctx.beginPath();
      ctx.moveTo(x, y + oy);
      ctx.lineTo(x + (rand() - 0.5) * 4, y + oy + len);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return registerProceduralTexture(tex, true);
}

function createCascadeFoamTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const rand = createDeterministicRand(1049);

  ctx.clearRect(0, 0, w, h);

  // Soft cyan-white translucent veil streaks
  for (let i = 0; i < 38; i++) {
    const x = 12 + rand() * (w - 24);
    const y = rand() * h;
    const len = 56 + rand() * 120;
    ctx.strokeStyle = `rgba(220, 248, 255, ${(0.24 + rand() * 0.26).toFixed(2)})`;
    ctx.lineWidth = 3 + rand() * 5;
    ctx.lineCap = 'round';
    for (const oy of [-h, 0, h]) {
      ctx.beginPath();
      ctx.moveTo(x, y + oy);
      ctx.lineTo(x, y + oy + len);
      ctx.stroke();
    }
  }

  // Crisp frothy white spray ribbons
  for (let i = 0; i < 52; i++) {
    const x = 14 + rand() * (w - 28);
    const y = rand() * h;
    const len = 24 + rand() * 68;
    ctx.strokeStyle = `rgba(255, 255, 255, ${(0.48 + rand() * 0.44).toFixed(2)})`;
    ctx.lineWidth = 1.2 + rand() * 2.4;
    ctx.lineCap = 'round';
    for (const oy of [-h, 0, h]) {
      ctx.beginPath();
      ctx.moveTo(x, y + oy);
      ctx.lineTo(x + (rand() - 0.5) * 3, y + oy + len);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return registerProceduralTexture(tex, true);
}

function createCascadeAlphaMask(): THREE.CanvasTexture {
  const w = 128;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const smoothstep = (e0: number, e1: number, x: number) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };

  for (let py = 0; py < h; py++) {
    const vTop = py / (h - 1); // 0 = top crest, 1 = bottom plunge
    const topFade = 0.68 + 0.32 * smoothstep(0.0, 0.08, vTop);
    const botFade = 1.0 - smoothstep(0.68, 1.0, vTop);
    const vAlpha = topFade * botFade;

    for (let px = 0; px < w; px++) {
      const u = px / (w - 1);
      const sideFade = smoothstep(0.0, 0.14, u) * smoothstep(1.0, 0.86, u);
      const a = Math.round(255 * vAlpha * sideFade);
      const idx = (py * w + px) * 4;
      img.data[idx] = a;
      img.data[idx + 1] = a;
      img.data[idx + 2] = a;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return registerProceduralTexture(tex, false);
}

function createSoftMistPuffTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const lobes: [number, number, number, number][] = [
    [64, 66, 52, 0.56],
    [48, 60, 36, 0.36],
    [82, 62, 34, 0.34],
    [64, 48, 32, 0.3],
  ];
  for (const [cx, cy, r, a] of lobes) {
    const g = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
    g.addColorStop(0, `rgba(245, 253, 255, ${a})`);
    g.addColorStop(0.55, `rgba(210, 244, 255, ${(a * 0.45).toFixed(3)})`);
    g.addColorStop(1, 'rgba(200, 240, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return registerProceduralTexture(tex, true);
}

function evalWaterfallCurve(t: number): { x: number; y: number } {
  if (t <= 0.14) {
    const u = t / 0.14;
    return {
      x: 0.14 * (1 - u) - 0.05 * u,
      y: 0.044 - 0.053 * u * u,
    };
  }
  const s = (t - 0.14) / 0.86;
  return {
    x: -0.05 - 0.35 * Math.pow(s, 0.72) - 0.09 * s,
    y: -0.009 - 2.34 * Math.pow(s, 1.36),
  };
}

function createWaterfallSheetGeo(
  halfWidthTop: number,
  halfWidthBot: number,
  outwardOffset = 0,
  segW = 8,
  segH = 14
): THREE.BufferGeometry {
  const pos: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let row = 0; row <= segH; row++) {
    const t = row / segH; // 0 = top crest, 1 = bottom plunge
    const pt = evalWaterfallCurve(t);
    const halfW = halfWidthTop + (halfWidthBot - halfWidthTop) * t;
    const vUv = 1 - t;

    for (let col = 0; col <= segW; col++) {
      const u = col / segW;
      const uNorm = u * 2 - 1; // -1 .. +1
      const bow = (1 - uNorm * uNorm) * (0.022 + 0.026 * t);
      const x = pt.x - outwardOffset - bow;
      const y = pt.y;
      const z = uNorm * halfW;
      pos.push(x, y, z);
      uvs.push(u, vUv);
    }
  }

  const stride = segW + 1;
  for (let row = 0; row < segH; row++) {
    for (let col = 0; col < segW; col++) {
      const a = row * stride + col;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createUnitRiverPlaneGeo(widthZ: number, segX = 6): THREE.BufferGeometry {
  // Spans x in [-1, 0], y = 0, z in [-widthZ/2, +widthZ/2]
  // u = 0 at fountain (x = 0) -> u = 1 at cliff lip (x = -1)
  const pos: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const hw = widthZ * 0.5;

  for (let i = 0; i <= segX; i++) {
    const u = i / segX;
    const x = -u;
    for (let j = 0; j <= 1; j++) {
      const v = j;
      const z = (v - 0.5) * 2 * hw;
      pos.push(x, 0, z);
      uvs.push(u, v);
    }
  }
  for (let i = 0; i < segX; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, c, b);
    indices.push(b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createUnitCurbBoxGeo(height: number, widthZ: number): THREE.BufferGeometry {
  // Box spanning x in [-1, 0], centered at y=0, z=0 with clean UVs along x
  const geo = new THREE.BoxGeometry(1, height, widthZ);
  geo.translate(-0.5, 0, 0);
  return geo;
}

function createSpillwaySheetGeo(widthZ: number, segX = 8): THREE.BufferGeometry {
  // Smooth cascade apron from pool rim (x = 0.01, y = 0.152) down into river surface (x = -0.25, y = 0.046)
  const pos: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const hw = widthZ * 0.5;

  for (let i = 0; i <= segX; i++) {
    const t = i / segX; // 0 = top crest at pool, 1 = bottom splash into river
    const x = 0.01 - t * 0.26;
    const smoothT = t * t * (3 - 2 * t);
    const y = 0.152 - smoothT * 0.106;
    const vUv = 1 - t;
    for (let j = 0; j <= 1; j++) {
      const u = j;
      const z = (u - 0.5) * 2 * hw;
      pos.push(x, y, z);
      uvs.push(u, vUv);
    }
  }
  for (let i = 0; i < segX; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, c, b);
    indices.push(b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export interface QinggongLaunchPadHandle {
  group: THREE.Group;
  setPose: (x: number, z: number, yaw: number) => void;
  triggerPulse: () => void;
  update: (dt: number, time: number, active: boolean) => void;
}

export function buildQinggongLaunchPad(scene: THREE.Scene): QinggongLaunchPadHandle {
  const group = new THREE.Group();
  scene.add(group);

  const stoneBase = mkMesh(gCyl(0.46, 0.52, 0.044, 8), 0x6c6556, 0, 0.004, 0, group, 0, {
    roughness: 0.92,
    metalness: 0.04,
    tex: 'stone',
  });
  stoneBase.receiveShadow = true;
  stoneBase.castShadow = false;

  const jadeDais = mkMesh(gCyl(0.38, 0.42, 0.022, 8), 0x7c9b8d, 0, 0.033, 0, group, 0x0b2620, {
    roughness: 0.65,
    metalness: 0.14,
    emissiveIntensity: 0.16,
    tex: 'stone',
  });
  jadeDais.receiveShadow = true;
  jadeDais.castShadow = false;

  // Forward cliff-edge cantilever lip pointing toward +Z (Eternal Island direction)
  const noseLip = mkMesh(gBox(0.34, 0.024, 0.24), 0x86a899, 0, 0.03, 0.34, group, 0x0d2d25, {
    roughness: 0.62,
    metalness: 0.14,
    emissiveIntensity: 0.18,
    tex: 'stone',
  });
  noseLip.receiveShadow = true;
  noseLip.castShadow = false;

  const noseUnder = mkMesh(gCone(0.22, 0.34, 5), 0x5c5549, 0, -0.14, 0.31, group, 0, {
    roughness: 0.94,
    tex: 'stone',
  });
  noseUnder.rotation.x = Math.PI;
  noseUnder.castShadow = false;

  const outerRuneMat = new THREE.MeshBasicMaterial({
    color: 0x56f0d8,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const outerRune = new THREE.Mesh(new THREE.RingGeometry(0.26, 0.305, 24), outerRuneMat);
  outerRune.rotation.x = -Math.PI / 2;
  outerRune.position.y = 0.045 + FLOOR_ZFIGHT_CLEARANCE * 0.4;
  outerRune.renderOrder = 2;
  group.add(outerRune);

  const innerRuneMat = new THREE.MeshBasicMaterial({
    color: 0xb6fff4,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const innerRune = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.14, 16), innerRuneMat);
  innerRune.rotation.x = -Math.PI / 2;
  innerRune.position.y = 0.046 + FLOOR_ZFIGHT_CLEARANCE * 0.5;
  innerRune.renderOrder = 2;
  group.add(innerRune);

  // Directional qinggong wind-chevron inlay pointing toward +Z
  for (const [cz, len] of [
    [0.19, 0.11],
    [0.32, 0.09],
  ] as const) {
    for (const sgn of [-1, 1]) {
      const bar = mkMesh(gBox(0.024, 0.008, len), 0x7efce8, sgn * 0.042, 0.047, cz, group, 0x22caa8, {
        roughness: 0.25,
        emissiveIntensity: 0.9,
        tex: 'none',
        ...SURFACE_OVERLAY_MAT,
      });
      bar.rotation.y = sgn * 0.62;
      bar.castShadow = false;
    }
  }

  // Two flanking stone & jade spirit lanterns on the back corners of the dais
  const orbs: THREE.Mesh[] = [];
  const orbMats: THREE.MeshStandardMaterial[] = [];
  for (const sgn of [-1, 1]) {
    const px = sgn * 0.34;
    const pz = -0.15;
    mkMesh(gCyl(0.045, 0.056, 0.06, 6), 0x756d5c, px, 0.068, pz, group, 0, {
      roughness: 0.9,
      tex: 'stone',
    });
    mkMesh(gCyl(0.028, 0.036, 0.19, 6), 0xb0a792, px, 0.185, pz, group, 0, {
      roughness: 0.88,
      tex: 'stone',
    });
    const orb = mkMesh(gOcta(0.044, 0), 0x7dfce8, px, 0.325, pz, group, 0x19b89e, {
      roughness: 0.15,
      emissiveIntensity: 0.9,
      tex: 'none',
    });
    orb.castShadow = false;
    orbs.push(orb);
    orbMats.push(orb.material as THREE.MeshStandardMaterial);
  }

  // Subtle floating wind-halo ring above the launch pad
  const windHaloMat = new THREE.MeshBasicMaterial({
    color: 0x9cf8ee,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const windHalo = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.36, 24), windHaloMat);
  windHalo.rotation.x = -Math.PI / 2;
  windHalo.position.y = 0.08;
  group.add(windHalo);

  batchStaticMeshes(group, { skip: [outerRune, innerRune, windHalo, ...orbs] });

  let pulseT = 0;

  return {
    group,
    setPose: (x: number, z: number, yaw: number) => {
      group.position.set(x, 0, z);
      group.rotation.y = yaw;
    },
    triggerPulse: () => {
      pulseT = 1.0;
    },
    update: (dt: number, time: number, active: boolean) => {
      if (pulseT > 0) pulseT = Math.max(0, pulseT - dt * 1.35);
      const boost = pulseT * 0.65 + (active ? 0.28 : 0);
      outerRuneMat.opacity = Math.min(0.96, 0.56 + boost * 0.45 + Math.sin(time * 2.6) * 0.08);
      innerRuneMat.opacity = Math.min(0.95, 0.44 + boost * 0.5 + Math.cos(time * 3.2) * 0.08);
      innerRune.rotation.z = time * (active || pulseT > 0 ? 1.8 : 0.55);

      const haloPhase = (time * (active || pulseT > 0 ? 1.45 : 0.6)) % 1;
      windHalo.position.y = 0.06 + haloPhase * (active || pulseT > 0 ? 0.52 : 0.24);
      windHalo.scale.setScalar(0.86 + haloPhase * 0.34 + pulseT * 0.24);
      windHaloMat.opacity = (1 - haloPhase) * (0.2 + boost * 0.55);

      for (let i = 0; i < orbs.length; i++) {
        orbs[i].position.y = 0.325 + Math.sin(time * 3.1 + i * Math.PI) * 0.025;
        orbs[i].rotation.y = time * 1.4 + i;
        orbMats[i].emissiveIntensity = 0.8 + boost * 1.2 + Math.sin(time * 4.2 + i) * 0.14;
      }
    },
  };
}

export interface FountainRiverHandle {
  group: THREE.Group;
  crystal: THREE.Mesh;
  ring: THREE.Mesh;
  setSpan: (streamStartX: number, lipX: number) => void;
  update: (dt: number, time: number) => void;
}

export function buildFountainAndRiver(scene: THREE.Scene, FX: number, FZ: number): FountainRiverHandle {
  const group = new THREE.Group();
  scene.add(group);

  // Wide stepped octagonal Jade Spirit Plaza seated cleanly above island tile caps (<= -0.014) and below river bed (0.020)
  const plazaBase = mkMesh(gCyl(1.48, 1.54, 0.024, 8), 0x6f6858, FX, -0.006, FZ, group, 0, {
    roughness: 0.92,
    metalness: 0.04,
    tex: 'stone',
  });
  plazaBase.receiveShadow = true;
  plazaBase.castShadow = false;

  const plazaTerrace = mkMesh(gCyl(1.38, 1.44, 0.014, 8), 0x8d8573, FX, 0.009, FZ, group, 0, {
    roughness: 0.88,
    metalness: 0.05,
    tex: 'stone',
  });
  plazaTerrace.receiveShadow = true;
  plazaTerrace.castShadow = false;

  // A few small fallen ceramic tile chips resting lightly along the outer Fountain Plaza edge
  for (const [ang, dist, col] of [
    [0.65, 1.18, 0x3b5978],
    [2.15, 1.22, 0x8a3e2d],
    [-1.12, 1.2, 0x2f7d5c],
  ] as const) {
    const tx = FX + Math.cos(ang) * dist;
    const tz = FZ + Math.sin(ang) * dist;
    const chip = mkMesh(gBox(0.052, 0.008, 0.038), col, tx, 0.02, tz, group, 0, {
      roughness: 0.78,
      tex: 'roof',
      ...GROUND_STEP_MAT,
    });
    chip.rotation.y = ang + 0.5;
    chip.castShadow = false;
  }

  // Embedded multi-ritual Dao & spirit rune arcs seated above plazaTerrace top (y=0.016), open along -X river channel
  const outerRune = mkMesh(gTorus(1.14, 0.011, 4, 28, Math.PI * 1.72), 0xb8964c, FX, 0.016 + FLOOR_ZFIGHT_CLEARANCE * 0.5, FZ, group, 0x3b2c0c, {
    roughness: 0.35,
    metalness: 0.65,
    tex: 'none',
    ...SURFACE_OVERLAY_MAT,
  });
  outerRune.rotation.x = Math.PI / 2;
  outerRune.rotation.z = Math.PI * 1.14;
  outerRune.castShadow = false;

  const midRune = mkMesh(gTorus(0.76, 0.01, 4, 22, Math.PI * 1.62), 0x4fd2be, FX, 0.016 + FLOOR_ZFIGHT_CLEARANCE * 0.6, FZ, group, 0x104c46, {
    roughness: 0.25,
    metalness: 0.45,
    tex: 'none',
    ...SURFACE_OVERLAY_MAT,
  });
  midRune.rotation.x = Math.PI / 2;
  midRune.rotation.z = Math.PI * 1.19;
  midRune.castShadow = false;

  // 4 Spirit Jade Pillars on NE/SE/NW/SW plaza corners (clear of N/S/E cardinal ceremony/heal lanes & -X river)
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const px = FX + Math.cos(a) * 1.24;
    const pz = FZ + Math.sin(a) * 1.24;
    mkMesh(gCyl(0.055, 0.068, 0.06, 6), 0x7c7462, px, 0.046, pz, group, 0, { roughness: 0.9, tex: 'stone' });
    mkMesh(gCyl(0.032, 0.04, 0.2, 6), 0xb6ad98, px, 0.166, pz, group, 0, { roughness: 0.88, tex: 'stone' });
    const lantern = mkMesh(gOcta(0.042, 0), 0x62f2d2, px, 0.306, pz, group, 0x168872, {
      roughness: 0.18,
      emissiveIntensity: 0.85,
      tex: 'none',
    });
    lantern.castShadow = false;
  }

  // Central carved Spirit Qi Fountain basin: lower plinth, recessed wet-stone floor (top=0.116), and 7 perimeter stone curb walls + -X spillway notch
  const lowerBasin = mkMesh(gCyl(0.56, 0.6, 0.07, 8), 0x7c7462, FX, 0.048, FZ, group, 0, {
    roughness: 0.9,
    metalness: 0.04,
    tex: 'stone',
  });
  lowerBasin.rotation.y = Math.PI / 8;

  const basinFloor = mkMesh(gCyl(0.49, 0.53, 0.036, 8), 0x2b4554, FX, 0.098, FZ, group, 0, {
    roughness: 0.9,
    metalness: 0.06,
    tex: 'stone',
  });
  basinFloor.rotation.y = Math.PI / 8;

  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const isSpillwaySide = k === 4; // -X side where water flows out over the weir
    if (isSpillwaySide) {
      // Lowered spillway stone sill strictly beneath water overflow crest (top = 0.128 vs water 0.150)
      const sill = mkMesh(gBox(0.076, 0.036, 0.35), 0x8d8573, FX + Math.cos(a) * 0.452, 0.11, FZ + Math.sin(a) * 0.452, group, 0, {
        roughness: 0.88,
        tex: 'stone',
      });
      sill.rotation.y = -a;
    } else {
      const curb = mkMesh(gBox(0.078, 0.056, 0.36), 0xa49b87, FX + Math.cos(a) * 0.452, 0.142, FZ + Math.sin(a) * 0.452, group, 0, {
        roughness: 0.86,
        metalness: 0.04,
        tex: 'stone',
      });
      curb.rotation.y = -a;
    }
  }
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
    const px = FX + Math.cos(a) * 0.46;
    const pz = FZ + Math.sin(a) * 0.46;
    mkMesh(gCyl(0.022, 0.026, 0.1, 6), 0xb3a994, px, 0.15, pz, group, 0, { roughness: 0.9, tex: 'stone' });
    mkMesh(gOcta(0.024, 0), 0x9b927f, px, 0.208, pz, group, 0, { tex: 'stone' });
  }

  // Opaque depth-writing glossy spirit water (top = 0.150, +0.034 clear above stone basinFloor top = 0.116; receiveShadow=false prevents shadow acne)
  const pool = mkMesh(gCyl(0.415, 0.415, 0.028, 8), 0x44c8ff, FX, 0.136, FZ, group, 0x12789e, {
    roughness: 0.08,
    metalness: 0.24,
    clearcoat: 0.95,
    emissiveIntensity: 0.58,
    flatShading: false,
    tex: 'none',
  });
  pool.rotation.y = Math.PI / 8;
  pool.castShadow = false;
  pool.receiveShadow = false;

  const poolRippleRing = new THREE.Mesh(
    new THREE.RingGeometry(0.18, 0.22, 24),
    new THREE.MeshBasicMaterial({
      color: 0xcff8ff,
      transparent: true,
      opacity: 0.45,
      side: THREE.FrontSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  poolRippleRing.rotation.x = -Math.PI / 2;
  poolRippleRing.position.set(FX, 0.153, FZ);
  poolRippleRing.renderOrder = 2;
  group.add(poolRippleRing);

  for (const [lx, lz, sc] of [
    [0.19, 0.15, 1],
    [-0.17, -0.14, 0.82],
  ]) {
    // Bottom of pad sits inside water (0.146..0.160) so there is zero coplanar contact with pool top (0.150)
    const pad = mkMesh(gCyl(0.088 * sc, 0.088 * sc, 0.014, 6), 0x3ea855, FX + lx, 0.153, FZ + lz, group, 0, {
      tex: 'none',
    });
    pad.castShadow = false;
    const lotus = mkMesh(gOcta(0.038 * sc, 0), 0xffb5cb, FX + lx, 0.175, FZ + lz, group, 0x662238, {
      tex: 'none',
    });
    lotus.scale.y = 0.68;
    lotus.castShadow = false;
  }

  const centerPedestal = mkMesh(gCyl(0.11, 0.15, 0.14, 8), 0xb7ae9b, FX, 0.17, FZ, group, 0, { tex: 'stone' });
  centerPedestal.rotation.y = Math.PI / 8;
  const crystal = mkMesh(gOcta(0.19, 0), 0x82eeff, FX, 0.42, FZ, group, 0x2094be, {
    roughness: 0.1,
    metalness: 0.3,
    clearcoat: 0.9,
    emissiveIntensity: 0.95,
    tex: 'none',
  });
  const ring = mkMesh(gTorus(0.3, 0.018, 4, 8), 0x8e7444, FX, 0.28, FZ, group, 0x553d10, {
    roughness: 0.3,
    metalness: 0.8,
    tex: 'none',
  });
  ring.rotation.x = Math.PI / 2;

  // Carved Jade Fountain Spillway Weir connecting raised pool (y=0.150) cleanly into river canal (y=0.044)
  const weirGroup = grp(group, FX - 0.4, 0, FZ);
  mkMesh(gBox(0.18, 0.078, 0.4), 0x7c7462, -0.09, 0.056, 0, weirGroup, 0, {
    roughness: 0.88,
    tex: 'stone',
  });
  for (const s of [-1, 1]) {
    mkMesh(gBox(0.24, 0.095, 0.068), 0xa49b87, -0.1, 0.074, s * 0.205, weirGroup, 0, {
      roughness: 0.86,
      tex: 'stone',
    });
    mkMesh(gOcta(0.026, 0), 0x62f2d2, -0.04, 0.14, s * 0.205, weirGroup, 0x168872, {
      roughness: 0.2,
      emissiveIntensity: 0.7,
      tex: 'none',
    });
  }
  const weirCascadeTex = createCascadeCoreTexture();
  weirCascadeTex.repeat.set(1, 0.6);
  const weirChute = new THREE.Mesh(
    createSpillwaySheetGeo(0.34, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: weirCascadeTex,
      emissive: 0x1688b4,
      emissiveIntensity: 0.52,
      roughness: 0.08,
      metalness: 0.24,
      envMapIntensity: 1.38,
      side: THREE.FrontSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  weirChute.castShadow = false;
  weirChute.receiveShadow = false;
  weirGroup.add(weirChute);

  const weirFoamRoll = mkMesh(gCyl(0.026, 0.03, 0.34, 8), 0xecfbff, -0.22, 0.05, 0, weirGroup, 0x78d8ff, {
    roughness: 0.25,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    tex: 'none',
  });
  weirFoamRoll.rotation.x = Math.PI / 2;
  weirFoamRoll.receiveShadow = false;
  weirFoamRoll.renderOrder = 2;

  // Adaptive Dressed Stone Canal & Flowing River Surface (anchored at FX - 0.56 extending toward -X)
  const riverGroup = grp(group, FX - 0.56, 0, FZ);
  const riverTex = createRiverStreamTexture();
  const curbTex = createStoneCurbTexture();

  // Stone riverBed top sits at y = 0.020 (+0.004 above plazaTerrace top = 0.016 with polygonOffset clearance)
  const riverBed = mkMesh(createUnitRiverPlaneGeo(0.42, 2), 0x253e48, 0, 0.02, 0, riverGroup, 0, {
    roughness: 0.92,
    metalness: 0.05,
    flatShading: false,
    tex: 'none',
    ...GROUND_STEP_MAT,
  });
  riverBed.receiveShadow = true;
  riverBed.castShadow = false;

  const curbGeo = createUnitCurbBoxGeo(0.064, 0.058);
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0x9b9484,
    map: curbTex,
    roughness: 0.86,
    metalness: 0.04,
  });
  const curbL = new THREE.Mesh(curbGeo, curbMat);
  curbL.position.set(0, 0.036, -0.22);
  curbL.receiveShadow = true;
  curbL.castShadow = false;
  riverGroup.add(curbL);

  const curbR = new THREE.Mesh(curbGeo, curbMat);
  curbR.position.set(0, 0.036, 0.22);
  curbR.receiveShadow = true;
  curbR.castShadow = false;
  riverGroup.add(curbR);

  // River water surface sits cleanly at y = 0.044 (+0.024 above riverBed 0.020, +0.028 above plazaTerrace 0.016)
  const riverMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: riverTex,
    emissive: 0x0e6b92,
    emissiveIntensity: 0.56,
    roughness: 0.08,
    metalness: 0.24,
    envMapIntensity: 1.38,
    side: THREE.FrontSide,
  });
  const str = new THREE.Mesh(createUnitRiverPlaneGeo(0.38, 6), riverMat);
  str.position.set(0, 0.044, 0);
  str.receiveShadow = false;
  str.castShadow = false;
  riverGroup.add(str);

  // Neat deterministic stone & moss bank accents toggled cleanly along active stream span
  const bankAccents: { offsetX: number; mesh: THREE.Mesh }[] = [];
  const bankRand = createDeterministicRand(515);
  for (let k = 0; k < 20; k++) {
    const offX = 0.24 + k * 0.42;
    for (const s of [-1, 1]) {
      const col = bankRand() > 0.72 ? 0x5c804e : bankRand() > 0.4 ? 0x867e6e : 0x746d5f;
      const stone = mkMesh(
        gDodeca(0.046 + bankRand() * 0.026, 0),
        col,
        -offX + (bankRand() - 0.5) * 0.05,
        0.028,
        s * (0.265 + (bankRand() - 0.5) * 0.02),
        riverGroup,
        0,
        { roughness: 0.9, flatShading: true, tex: 'stone' }
      );
      stone.scale.set(1.1 + bankRand() * 0.45, 0.52, 0.78 + bankRand() * 0.3);
      stone.rotation.y = bankRand() * Math.PI;
      stone.castShadow = false;
      bankAccents.push({ offsetX: offX, mesh: stone });
    }
  }

  // Sculpted Cliff Spillway & Curved Multi-Layer Waterfall (origin sits at cliff lip x = lipX, y = 0, z = FZ)
  const waterfallGroup = grp(group, FX - 2.0, 0, FZ);

  // Basalt Cliff Headwall & Mossy Spillway Chute cradling water cleanly off the outer island rim
  const cliffSpillFloor = mkMesh(gBox(0.36, 0.06, 0.46), 0x5c554a, 0.14, -0.008, 0, waterfallGroup, 0, {
    roughness: 0.92,
    tex: 'stone',
  });
  cliffSpillFloor.castShadow = false;

  const cliffBacking = mkMesh(gBox(0.28, 0.54, 0.62), 0x615040, 0.17, -0.30, 0, waterfallGroup, 0, {
    roughness: 0.94,
    flatShading: true,
    tex: 'stone',
  });
  cliffBacking.castShadow = false;

  const cliffUnderTap = mkMesh(gCyl(0.32, 0.18, 0.42, 6), 0x564638, 0.19, -0.62, 0, waterfallGroup, 0, {
    roughness: 0.94,
    flatShading: true,
    tex: 'stone',
  });
  cliffUnderTap.scale.set(0.75, 1, 1.05);
  cliffUnderTap.castShadow = false;

  // Flanking mossy cliff crags framing left and right sides of the spillway mouth
  const cliffCrags: [number, number, number, number, number, number][] = [
    [0.08, 0.03, -0.27, 0.14, 0.9, 0x6f6759],
    [0.08, 0.03, 0.27, 0.14, 0.9, 0x766e60],
    [0.14, -0.14, -0.28, 0.16, 1.35, 0x5d5041],
    [0.14, -0.14, 0.28, 0.16, 1.35, 0x5d5041],
    [0.02, 0.045, -0.23, 0.085, 0.58, 0x588c46],
    [0.02, 0.045, 0.23, 0.085, 0.58, 0x588c46],
  ];
  for (const [cx, cy, cz, r, sy, col] of cliffCrags) {
    const crag = mkMesh(gDodeca(r, 0), col, cx, cy, cz, waterfallGroup, 0, {
      roughness: 0.92,
      flatShading: true,
      tex: col === 0x588c46 ? 'grass' : 'stone',
    });
    crag.scale.set(1.15, sy, 0.95);
    crag.rotation.set(0.15, cz * 2.1, -0.12);
    crag.castShadow = false;
  }

  // Layered Curved Water Curtains
  const cascadeCoreTex = createCascadeCoreTexture();
  cascadeCoreTex.repeat.set(1, 2.2);
  const cascadeFoamTex = createCascadeFoamTexture();
  cascadeFoamTex.repeat.set(1, 2.6);
  const cascadeAlpha = createCascadeAlphaMask();

  const fallCoreMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: cascadeCoreTex,
    alphaMap: cascadeAlpha,
    emissive: 0x1680b0,
    emissiveIntensity: 0.48,
    roughness: 0.1,
    metalness: 0.22,
    envMapIntensity: 1.35,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const fallCore = new THREE.Mesh(createWaterfallSheetGeo(0.185, 0.24, 0, 8, 14), fallCoreMat);
  fallCore.castShadow = false;
  fallCore.renderOrder = 2;
  waterfallGroup.add(fallCore);

  const fallFoamMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: cascadeFoamTex,
    alphaMap: cascadeAlpha,
    emissive: 0x72d4ff,
    emissiveIntensity: 0.3,
    roughness: 0.24,
    metalness: 0.05,
    transparent: true,
    opacity: 0.94,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const fallFoam = new THREE.Mesh(createWaterfallSheetGeo(0.19, 0.255, 0.022, 8, 14), fallFoamMat);
  fallFoam.castShadow = false;
  fallFoam.renderOrder = 3;
  waterfallGroup.add(fallFoam);

  // Two slender flanking sub-streams inside the cliff cheeks for natural tiered width
  const sideGeo = createWaterfallSheetGeo(0.052, 0.075, -0.018, 4, 10);
  const sideMat = fallCoreMat.clone();
  sideMat.opacity = 0.72;
  for (const s of [-1, 1]) {
    const sideRibbon = new THREE.Mesh(sideGeo, sideMat);
    sideRibbon.position.set(0.015, -0.012, s * 0.16);
    sideRibbon.renderOrder = 1;
    waterfallGroup.add(sideRibbon);
  }

  // Rolling white-water crest foam at the waterfall lip
  const crestFoam = mkMesh(gCyl(0.038, 0.044, 0.36, 8), 0xf0fbff, -0.03, 0.034, 0, waterfallGroup, 0x80dcff, {
    roughness: 0.26,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    tex: 'none',
  });
  crestFoam.rotation.x = Math.PI / 2;
  crestFoam.receiveShadow = false;
  crestFoam.renderOrder = 4;

  // Soft swirling mist & spray cloud at the bottom plunge (y ~ -2.18) so water dissolves gracefully
  const mistTex = createSoftMistPuffTexture();
  const mistPuffs: {
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    bx: number;
    by: number;
    bz: number;
    phase: number;
    baseScale: number;
  }[] = [];
  const puffGeo = new THREE.PlaneGeometry(0.68, 0.56);
  const endPt = evalWaterfallCurve(0.95);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rad = i < 4 ? 0.11 : 0.24;
    const bx = endPt.x + Math.cos(a) * rad * 0.8;
    const by = endPt.y + 0.08 + (i % 3) * 0.09;
    const bz = Math.sin(a) * rad * 1.1;
    const mat = new THREE.MeshBasicMaterial({
      map: mistTex,
      color: 0xe6f8ff,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(puffGeo, mat);
    m.position.set(bx, by, bz);
    m.rotation.y = a + Math.PI / 4;
    m.rotation.x = -0.14;
    m.renderOrder = 4;
    waterfallGroup.add(m);
    mistPuffs.push({ mesh: m, mat, bx, by, bz, phase: i * 0.82, baseScale: 0.78 + (i % 3) * 0.16 });
  }

  // Two subtle horizontal spray ripple halos pulsing at the plunge base
  const sprayRings: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[] = [];
  const sprayRingGeo = new THREE.RingGeometry(0.18, 0.34, 20);
  for (let r = 0; r < 2; r++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xdff7ff,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const rm = new THREE.Mesh(sprayRingGeo, mat);
    rm.rotation.x = -Math.PI / 2;
    rm.position.set(endPt.x, endPt.y + 0.04, 0);
    rm.renderOrder = 4;
    waterfallGroup.add(rm);
    sprayRings.push({ mesh: rm, mat, phase: r * 0.5 });
  }

  // Sleek parabolic falling water-streak droplets following the exact curved cascade path
  const dropStates: { mesh: THREE.Mesh; phase: number; spd: number; zOff: number; xOff: number; baseSc: number }[] = [];
  const dropGeo = gOcta(0.036, 0);
  for (let i = 0; i < 14; i++) {
    const phase = i / 14;
    const zOff = ((i * 37) % 100) / 100 * 0.34 - 0.17;
    const xOff = -0.028 - ((i * 19) % 10) * 0.003;
    const sc = 0.72 + (i % 4) * 0.15;
    const d = mkMesh(dropGeo, 0xf2fbff, 0, 0, zOff, waterfallGroup, 0x6ecaff, {
      roughness: 0.16,
      metalness: 0.05,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      tex: 'none',
    });
    d.castShadow = false;
    d.renderOrder = 4;
    dropStates.push({
      mesh: d,
      phase,
      spd: 0.56 + (i % 5) * 0.06,
      zOff,
      xOff,
      baseSc: sc,
    });
  }

  let curSpanLen = 1.5;

  const setSpan = (streamStartX: number, lipX: number) => {
    const len = Math.max(0.45, streamStartX - lipX);
    curSpanLen = len;
    riverGroup.position.set(streamStartX, 0, FZ);
    waterfallGroup.position.set(lipX, 0, FZ);

    // Stretch canal from fountain weir (streamStartX) cleanly into the cliff spillway (+0.14 overlap)
    const canalLen = len + 0.14;
    riverBed.scale.x = canalLen;
    curbL.scale.x = canalLen;
    curbR.scale.x = canalLen;
    str.scale.x = canalLen;

    riverTex.repeat.set(Math.max(0.8, canalLen * 1.1), 1);
    curbTex.repeat.set(Math.max(1.0, canalLen * 2.1), 1);

    for (let k = 0; k < bankAccents.length; k++) {
      const ba = bankAccents[k];
      ba.mesh.visible = ba.offsetX < len - 0.14;
    }
  };

  const update = (dt: number, time: number) => {
    // Scroll river flow along -X (u=0 fountain -> u=1 cliff)
    riverTex.offset.x = (riverTex.offset.x - dt * Math.min(0.95, 1.15 / Math.max(0.8, curSpanLen))) % 1;

    // Scroll waterfall curtains downward (uv.y = 1 at top -> 0 at bottom: +offset.y moves downward)
    cascadeCoreTex.offset.y = (cascadeCoreTex.offset.y + dt * 1.25) % 1;
    cascadeFoamTex.offset.y = (cascadeFoamTex.offset.y + dt * 1.95) % 1;
    weirCascadeTex.offset.y = (weirCascadeTex.offset.y + dt * 1.45) % 1;

    // Fountain pool pulse & weir crest shimmer
    const rPulse = (time * 0.65) % 1;
    const rSc = 0.65 + rPulse * 0.9;
    poolRippleRing.scale.set(rSc, rSc, 1);
    (poolRippleRing.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - rPulse) * 0.42);

    const crestBeat = 1 + Math.sin(time * 7.5) * 0.12;
    crestFoam.scale.set(crestBeat, 1, 1 + Math.cos(time * 6.4) * 0.08);
    weirFoamRoll.scale.set(1 + Math.sin(time * 8.2) * 0.1, 1, 1);

    // Plunge mist billowing & expanding spray rings
    for (let i = 0; i < mistPuffs.length; i++) {
      const mp = mistPuffs[i];
      const cyc = (time * 0.42 + mp.phase) % 1;
      const sc = mp.baseScale * (0.85 + cyc * 0.55);
      mp.mesh.position.set(mp.bx - cyc * 0.14, mp.by + Math.sin(time * 1.8 + mp.phase) * 0.05 + cyc * 0.12, mp.bz);
      mp.mesh.scale.set(sc * 1.15, sc * 0.9, 1);
      mp.mat.opacity = 0.44 * Math.sin(cyc * Math.PI);
    }
    for (let r = 0; r < sprayRings.length; r++) {
      const sr = sprayRings[r];
      const cyc = (time * 0.72 + sr.phase) % 1;
      const sc = 0.6 + cyc * 1.35;
      sr.mesh.scale.set(sc, sc, 1);
      sr.mat.opacity = 0.42 * (1 - cyc);
    }

    // Parabolic droplets hugging the curved waterfall arc
    for (let i = 0; i < dropStates.length; i++) {
      const ds = dropStates[i];
      ds.phase = (ds.phase + dt * ds.spd) % 1;
      const pt = evalWaterfallCurve(ds.phase);
      const env = Math.sin(ds.phase * Math.PI);
      const s = ds.baseSc * Math.max(0.15, env);
      ds.mesh.position.set(pt.x + ds.xOff, pt.y, ds.zOff * (1 + ds.phase * 0.25));
      ds.mesh.scale.set(s * 0.55, s * (1.35 + ds.phase * 0.95), s * 0.55);
    }
  };

  batchStaticMeshes(group, {
    skip: [crystal, ring, poolRippleRing, weirFoamRoll, riverGroup, waterfallGroup],
  });

  return { group, crystal, ring, setSpan, update };
}

export interface IslandCollider {
  x: number;
  z: number;
  r: number;
}

interface MistPuff {
  mesh: THREE.Mesh;
  bx: number;
  by: number;
  bz: number;
  phase: number;
  spd: number;
  ampX: number;
  ampY: number;
  sx: number;
  sy: number;
  sz: number;
}

export interface MonsterZoneVisual {
  zi: number;
  center: [number, number, number];
  plateau: THREE.Group;
  core: THREE.Group;
  coreBaseY: number;
  mist: THREE.Group;
  puffs: MistPuff[];
  coreMats: THREE.MeshStandardMaterial[];
  mistAmt: number;
  lastMistAmt?: number;
}

export interface MonsterIslandHandle {
  group: THREE.Group & { au?: THREE.Mesh };
  colliders: IslandCollider[];
  zones: MonsterZoneVisual[];
  ensureZone: (zi: number, center: number[], prevCenter: number[] | null, zoneColor: number) => void;
  updateMist: (dt: number, time: number, unlockedCount: number, furthestZ: number) => void;
}

/**
 * Grand Endless Monster Archipelago:
 * - Spacious sculpted floating plateaus per tier (radius ~5.6) connected by clean floating stone causeways
 * - Zero overlapping underside rock strata + refined zone Power Core crystal beneath each island
 * - Unreached tiers (zi >= unlockedCount) are enveloped under swirling multi-layer 3D mist clouds
 */
export function createMonsterArchipelago(scene: THREE.Scene): MonsterIslandHandle {
  const root = grp(scene, 0, 0, 0) as THREE.Group & { au?: THREE.Mesh };
  const colliders: IslandCollider[] = [];
  const zones: MonsterZoneVisual[] = [];

  const plateauTiles: [number, number][] = [];
  for (let i = -6; i <= 6; i++) {
    for (let j = -6; j <= 6; j++) {
      if (Math.hypot(i, j) <= 6.25) plateauTiles.push([i, j]);
    }
  }

  // Shared geometries & materials for high-FPS WebGL rendering
  const topGeo = gCyl(0.72, 0.66, 0.16, 6);
  const midGeo = gCyl(0.66, 0.52, 0.26, 6);
  const dirtGeo = gCyl(0.56, 0.4, 0.28, 6);
  const topBaseMat = pbrMat(0xffffff, 0, { roughness: 0.85, metalness: 0.04, flatShading: true, tex: 'grass', texRepeat: 1.3 });
  const midBaseMat = pbrMat(0xffffff, 0, { roughness: 0.9, metalness: 0.03, flatShading: true, tex: 'stone' });
  const dirtBaseMat = pbrMat(0xffffff, 0, { roughness: 0.92, metalness: 0.04, flatShading: true, tex: 'stone' });
  const abyssRockOpts = { roughness: 0.92, metalness: 0.04, flatShading: true, tex: 'stone' as const };

  // Tranquil northern sea of mist beyond the frontier
  const horizonGroup = grp(root, 0, 0, -56);
  const horizonPuffs: MistPuff[] = [];
  const horizonMat = pbrMat(0xb6c7d4, 0x6b8294, {
    roughness: 0.98,
    metalness: 0,
    emissiveIntensity: 0.36,
    flatShading: false,
    transparent: true,
    opacity: 0.66,
    depthWrite: false,
    tex: 'none',
  });
  const horizonWispMat = pbrMat(0xcad8e2, 0x8299ab, {
    roughness: 0.98,
    metalness: 0,
    emissiveIntensity: 0.4,
    flatShading: false,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    tex: 'none',
  });
  for (let h = 0; h < 16; h++) {
    const row = Math.floor(h / 4);
    const col = h % 4;
    const bx = (col - 1.5) * 14.5 + (row & 1 ? 6.2 : 0) + rnd(-2.0, 2.0);
    const bz = -row * 10.5 + rnd(-2.0, 2.0);
    const by = -1.6 + row * 0.4 + rnd(-0.5, 0.8);
    const rad = rnd(4.2, 6.4);
    const isWisp = h % 2 === 0;
    const mesh = new THREE.Mesh(gIco(rad, 1), isWisp ? horizonWispMat : horizonMat);
    mesh.position.set(bx, by, bz);
    const sx = rnd(1.55, 2.35);
    const sy = rnd(0.36, 0.56);
    const sz = rnd(1.35, 1.95);
    mesh.scale.set(sx, sy, sz);
    mesh.rotation.set(0, rnd(0, Math.PI), 0);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.renderOrder = 8 + h;
    horizonGroup.add(mesh);
    horizonPuffs.push({
      mesh,
      bx,
      by,
      bz,
      phase: rnd(0, Math.PI * 2),
      spd: rnd(0.08, 0.15),
      ampX: rnd(0.16, 0.34),
      ampY: rnd(0.04, 0.09),
      sx,
      sy,
      sz,
    });
  }

  // Distant floating peaks emerging calmly from the northern mist
  const horizPeaks: [number, number, number, number, number, number][] = [
    [-25, -6.2, -18, 11.6, 4.0, 0],
    [-11, -6.8, -30, 13.0, 4.3, 1],
    [13, -6.4, -28, 12.4, 4.2, 2],
    [26, -6.0, -19, 11.2, 3.9, 3],
  ];
  for (const [hx, hy, hz, hh, hr, hv] of horizPeaks) {
    addDistantPeak(horizonGroup, hx, hy, hz, hh, hr, hv);
  }

  const m4 = new THREE.Matrix4();
  const q4 = new THREE.Quaternion();
  const sVec = new THREE.Vector3();
  const pVec = new THREE.Vector3();
  const yAxis = new THREE.Vector3(0, 1, 0);
  const cTmp = new THREE.Color();
  const cMidTmp = new THREE.Color();
  const darkEarth = new THREE.Color(0x42362c);
  const d1 = new THREE.Color(0x665242);
  const d2 = new THREE.Color(0x554437);

  const ensureZone = (zi: number, center: number[], prevCenter: number[] | null, zoneColor: number) => {
    if (zones[zi]) return;

    const cx = center[0];
    const cy = center[1];
    const cz = center[2];
    const plateau = grp(root, cx, 0, cz);

    // Zone terrain palette tinted by zoneColor blended with dark mineral earth
    const zCol = new THREE.Color(zoneColor);
    const rimTint = new THREE.Color(zoneColor).lerp(new THREE.Color(0x4c4036), 0.42);
    const nTiles = plateauTiles.length;
    const top = new THREE.InstancedMesh(topGeo, topBaseMat, nTiles);
    const mid = new THREE.InstancedMesh(midGeo, midBaseMat, nTiles);
    const dirt = new THREE.InstancedMesh(dirtGeo, dirtBaseMat, nTiles);

    plateauTiles.forEach(([i, j], k) => {
      const dist = Math.hypot(i, j);
      const edgeMix = Math.max(0, Math.min(1, (dist - 3.6) / 2.65));
      const toneJitter = 0.91 + ((Math.abs(i * 11 + j * 17 + zi * 5) % 7) / 6) * 0.14;
      cTmp.copy(zCol).lerp(rimTint, edgeMix * 0.55).multiplyScalar(toneJitter);
      cMidTmp.copy(cTmp).lerp(darkEarth, 0.68);

      const stepIdx = (((i % 3) + 3) % 3) * 3 + (((j % 3) + 3) % 3);
      const topStep = -0.04 + stepIdx * 0.005;
      q4.setFromAxisAngle(yAxis, ((Math.abs(i * 5 + j * 9) % 6) / 6) * 0.42);
      sVec.set(1, 1, 1);

      pVec.set(i, cy - 0.08 + topStep, j);
      m4.compose(pVec, q4, sVec);
      top.setMatrixAt(k, m4);
      top.setColorAt(k, cTmp);

      pVec.set(i, cy - 0.29 + topStep, j);
      m4.compose(pVec, q4, sVec);
      mid.setMatrixAt(k, m4);
      mid.setColorAt(k, cMidTmp);

      q4.setFromAxisAngle(yAxis, ((i * 19 + j * 23) & 7) * 0.78);
      pVec.set(i, cy - 0.54 + topStep, j);
      m4.compose(pVec, q4, sVec);
      dirt.setMatrixAt(k, m4);
      dirt.setColorAt(k, (i + j) & 1 ? d1 : d2);
    });

    top.instanceMatrix.needsUpdate = true;
    mid.instanceMatrix.needsUpdate = true;
    dirt.instanceMatrix.needsUpdate = true;
    if (top.instanceColor) top.instanceColor.needsUpdate = true;
    if (mid.instanceColor) mid.instanceColor.needsUpdate = true;
    if (dirt.instanceColor) dirt.instanceColor.needsUpdate = true;
    top.receiveShadow = mid.receiveShadow = true;
    top.castShadow = mid.castShadow = dirt.castShadow = false;
    top.frustumCulled = mid.frustumCulled = dirt.frustumCulled = false;
    plateau.add(top, mid, dirt);

    // Clean basalt cliff collar & sculpted abyssal rock root tucked seamlessly at cy - 0.660
    const collar = mkMesh(gCyl(5.82, 4.45, 1.25, 8), 0x624e3d, 0, cy - 1.285, 0, plateau, 0, abyssRockOpts);
    collar.castShadow = false;

    const mainRoot = mkMesh(gCone(4.15, 5.2, 6), 0x564334, 0, cy - 4.1, 0, plateau, 0, abyssRockOpts);
    mainRoot.rotation.x = Math.PI;
    mainRoot.castShadow = false;

    const flankSpecs: [number, number, number, number, number][] = [
      [1.95, 1.75, 1.85, 3.3, 0x634e3d],
      [-2.0, 1.55, 1.9, 3.5, 0x503e30],
      [1.65, -1.95, 1.8, 3.2, 0x5c4938],
      [-1.85, -1.8, 1.9, 3.4, 0x544233],
    ];
    for (const [fx, fz, fr, fh, col] of flankSpecs) {
      const sp = mkMesh(gCone(fr, fh, 5), col, fx, cy - 1.25 - fh * 0.5, fz, plateau, 0, abyssRockOpts);
      sp.rotation.x = Math.PI;
      sp.rotation.y = Math.atan2(fz, fx);
      sp.castShadow = false;
    }

    // Static energy crystal cluster embedded inside rock tip (rock tip is at cy - 6.40)
    const coreBaseY = cy - 5.95;
    const zoneCore = grp(plateau, 0, coreBaseY, 0);
    buildEmbeddedCrystalCore(zoneCore, zoneColor, zoneColor, 1.0);

    // Clean distant floating peak beyond deeper frontier plateaus (zi >= 2)
    if (zi >= 2 && zi % 2 === 0) {
      const flankSign = (zi / 2) & 1 ? -1 : 1;
      addDistantPeak(root, flankSign * 24, cy - 7.4, cz - 3, 12.2, 4.2, (zi + 1) % 4);
    }

    // Subtle carved martial arena ring on plateau floor
    const arenaRing = mkMesh(gTorus(5.52, 0.055, 4, 16), 0x5a5146, 0, cy + 0.015, 0, plateau, zoneColor, {
      roughness: 0.72,
      emissiveIntensity: 0.22,
      tex: 'stone',
    });
    arenaRing.rotation.x = Math.PI / 2;
    arenaRing.castShadow = false;
    arenaRing.receiveShadow = true;

    for (const [tx, tz, rot, col] of [
      [-3.5, -2.7, 0.45, 0x3b5978],
      [3.7, 2.5, -0.65, 0x4c5864],
      [-3.1, 3.5, 0.92, 0x8a3e2d],
    ] as const) {
      const sh = mkMesh(gBox(0.085, 0.012, 0.062), col, tx, cy + 0.012, tz, plateau, 0, {
        roughness: 0.8,
        tex: 'roof',
        ...GROUND_STEP_MAT,
      });
      sh.rotation.y = rot;
      sh.castShadow = false;
    }

    // Zone-themed shrines & clean obelisks around the outer rim (r ~ 5.2, clear of battle arena center)
    const themeIdx = zi % 4;
    const shrineAngles = [0.65, 2.55, -1.85];
    shrineAngles.forEach((ang, sIdx) => {
      const ox = Math.cos(ang) * 5.2;
      const oz = Math.sin(ang) * 5.2;
      if (sIdx === 0) {
        colliders.push({ x: cx + ox, z: cz + oz, r: 0.6 });
        const pil = grp(plateau, ox, cy, oz);
        mkMesh(gBox(0.76, 0.16, 0.76), 0x625d56, 0, 0.08, 0, pil, 0, { tex: 'stone' });
        mkMesh(gBox(0.56, 0.09, 0.56), 0x4f4941, 0, 0.18, 0, pil, 0, { tex: 'stone' });
        mkMesh(gCyl(0.055, 0.075, 0.36, 6), 0x3b3b42, -0.48, 0.18, 0, pil, 0, { tex: 'none' });
        mkMesh(gOcta(0.07, 0), zoneColor, -0.48, 0.44, 0, pil, zoneColor, { tex: 'none' });
        if (themeIdx === 0) {
          mkMesh(gCone(0.28, 0.98, 5), 0xc4f2ff, 0, 0.64, 0, pil, 0x3a9ec0, {
            roughness: 0.18,
            clearcoat: 0.8,
            tex: 'none',
          });
        } else if (themeIdx === 1) {
          for (const s of [-1, 1]) mkMesh(gBox(0.14, 0.74, 0.16), 0x546858, s * 0.22, 0.52, 0, pil, 0, { tex: 'stone' });
          mkMesh(gBox(0.68, 0.14, 0.22), 0x627466, 0, 0.93, 0, pil, 0, { tex: 'stone' });
          mkMesh(gOcta(0.12, 0), zoneColor, 0, 0.65, 0, pil, zoneColor, { tex: 'none' });
        } else if (themeIdx === 2) {
          mkMesh(gCone(0.32, 1.15, 5), 0x2c2026, 0, 0.7, 0, pil, 0, { flatShading: true, tex: 'stone' });
          mkMesh(gOcta(0.18, 0), zoneColor, 0, 1.32, 0, pil, zoneColor, { tex: 'none' });
        } else {
          mkMesh(gBox(0.38, 1.08, 0.38), 0x351a4c, 0, 0.7, 0, pil, 0x200a35, { tex: 'stone' });
          mkMesh(gCone(0.24, 0.54, 4), zoneColor, 0, 1.46, 0, pil, zoneColor, {
            roughness: 0.2,
            metalness: 0.3,
            tex: 'none',
          });
          const halo = mkMesh(gTorus(0.38, 0.025, 4, 8), 0xffd23a, 0, 1.28, 0, pil, 0xaa8000, { tex: 'none' });
          halo.rotation.x = Math.PI / 2;
        }
      } else {
        colliders.push({ x: cx + ox, z: cz + oz, r: 0.46 });
        const obelisk = grp(plateau, ox, cy, oz);
        mkMesh(gBox(0.56, 0.12, 0.56), 0x524c44, 0, 0.06, 0, obelisk, 0, { tex: 'stone' });
        mkMesh(gBox(0.42, 0.08, 0.42), 0x615a50, 0, 0.15, 0, obelisk, 0, { tex: 'stone' });
        mkMesh(gCyl(0.12, 0.17, 0.72 + sIdx * 0.12, 6), 0x666057, 0, 0.55 + sIdx * 0.06, 0, obelisk, 0, {
          tex: 'stone',
        });
        mkMesh(gOcta(0.11, 0), zoneColor, 0, 1.04 + sIdx * 0.12, 0, obelisk, zoneColor, { tex: 'none' });
      }
    });

    // Clean floating stepping-stone sky causeway connecting previous plateau (or Sky Sect on zi=0)
    const fromP = prevCenter || [0, 0.1, -9.2];
    const vx = fromP[0] - cx;
    const vy = fromP[1] - cy;
    const vz = fromP[2] - cz;
    const dist = Math.hypot(vx, vz) || 1;
    const ux = vx / dist;
    const uz = vz / dist;
    const startEdge = 6.1;
    const endEdge = prevCenter ? 6.1 : 0.6;
    const span = Math.max(2.0, dist - startEdge - endEdge);
    const steps = Math.max(3, Math.floor(span / 1.8));
    for (let s = 1; s <= steps; s++) {
      const f = s / (steps + 1);
      const dAlong = startEdge + span * f;
      const sideSway = Math.sin(s * 1.4 + zi) * 0.35;
      const sx = ux * dAlong - uz * sideSway;
      const sz = uz * dAlong + ux * sideSway;
      const sy = cy + vy * (dAlong / dist) - 0.1 + Math.sin(s * 1.1) * 0.08;
      const stone = grp(plateau, sx, sy, sz);
      mkMesh(gCyl(0.56, 0.44, 0.16, 6), 0x6c655c, 0, 0, 0, stone, 0, { tex: 'stone' });
      const stRoot = mkMesh(gCone(0.46, 0.84, 5), 0x4f4034, 0, -0.49, 0, stone, 0, abyssRockOpts);
      stRoot.rotation.x = Math.PI;
      const paver = mkMesh(gBox(0.46, 0.045, 0.34), 0x7d7569, 0.02, 0.09, 0, stone, 0, abyssRockOpts);
      paver.rotation.y = s * 0.4 + 0.2;
      if (s & 1) {
        const sideSign = s % 4 === 1 ? 1 : -1;
        mkMesh(gOcta(0.08, 0), zoneColor, sideSign * 0.32, 0.22, 0, stone, zoneColor, { tex: 'none' });
      }
    }

    plateau.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = false;
        o.receiveShadow = true;
      }
    });
    freezeStaticSubtree(plateau, true);

    // Soft Billowing Mist Veil covering this plateau until unlocked
    const mist = grp(root, cx, cy, cz);
    const puffs: MistPuff[] = [];
    const coreMistMat = pbrMat(0xc8d8e4, 0x738da3, {
      roughness: 0.98,
      metalness: 0,
      emissiveIntensity: 0.4,
      flatShading: false,
      tex: 'none',
      unique: true,
    });
    const wispMistMat = pbrMat(0xdfebf4, 0x92aec4, {
      roughness: 0.98,
      metalness: 0,
      emissiveIntensity: 0.45,
      flatShading: false,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      tex: 'none',
      unique: true,
    });

    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + (k % 2) * 0.25;
      const r = k < 2 ? k * 0.9 : 2.9 + (k % 2) * 1.1;
      const bx = Math.cos(a) * r;
      const bz = Math.sin(a) * r;
      const by = k < 2 ? 1.4 + (k % 2) * 0.35 : 0.85 + (k % 2) * 0.35;
      const rad = k < 2 ? 3.1 : 2.6;
      const mesh = new THREE.Mesh(gIco(rad, 1), coreMistMat);
      mesh.position.set(bx, by, bz);
      const sx = rnd(1.3, 1.6);
      const sy = rnd(0.54, 0.76);
      const sz = rnd(1.3, 1.55);
      mesh.scale.set(sx, sy, sz);
      mesh.rotation.set(0, rnd(0, Math.PI), 0);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.renderOrder = 20 + k;
      mist.add(mesh);
      puffs.push({
        mesh,
        bx,
        by,
        bz,
        phase: k * 1.05,
        spd: rnd(0.2, 0.36),
        ampX: rnd(0.14, 0.26),
        ampY: rnd(0.04, 0.09),
        sx,
        sy,
        sz,
      });
    }
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.4;
      const r = 4.9 + (k % 2) * 0.9;
      const bx = Math.cos(a) * r;
      const bz = Math.sin(a) * r;
      const by = 0.75 + (k % 2) * 0.45;
      const mesh = new THREE.Mesh(gIco(rnd(1.9, 2.5), 1), wispMistMat);
      mesh.position.set(bx, by, bz);
      const sx = rnd(1.35, 1.65);
      const sy = rnd(0.46, 0.64);
      const sz = rnd(1.25, 1.5);
      mesh.scale.set(sx, sy, sz);
      mesh.rotation.y = a;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.renderOrder = 40 + k;
      mist.add(mesh);
      puffs.push({
        mesh,
        bx,
        by,
        bz,
        phase: k * 1.55 + 2.0,
        spd: rnd(0.22, 0.4),
        ampX: rnd(0.18, 0.32),
        ampY: rnd(0.05, 0.11),
        sx,
        sy,
        sz,
      });
    }

    batchStaticMeshes(plateau, { skip: [zoneCore, mist] });

    zones[zi] = {
      zi,
      center: [cx, cy, cz],
      plateau,
      core: zoneCore,
      coreBaseY,
      mist,
      puffs,
      coreMats: [coreMistMat, wispMistMat],
      mistAmt: 1,
    };
  };

  const updateMist = (dt: number, time: number, unlockedCount: number, furthestZ: number) => {
    const targetHorizZ = furthestZ - 8;
    horizonGroup.position.z += (targetHorizZ - horizonGroup.position.z) * Math.min(1, dt * 3);
    for (const p of horizonPuffs) {
      p.mesh.position.x = p.bx + Math.sin(time * p.spd + p.phase) * p.ampX;
      p.mesh.position.y = p.by + Math.cos(time * p.spd * 0.7 + p.phase) * p.ampY;
    }

    for (const zv of zones) {
      if (!zv) continue;
      const locked = zv.zi >= unlockedCount;
      const target = locked ? 1 : 0;
      zv.mistAmt += (target - zv.mistAmt) * Math.min(1, dt * (locked ? 4 : 2.6));
      if (zv.mistAmt < 0.015 && !locked) {
        zv.mist.visible = false;
        continue;
      }
      zv.mist.visible = true;
      const revealSpread = 1 + (1 - zv.mistAmt) * 0.85;
      const riseY = (1 - zv.mistAmt) * 2.2;
      zv.mist.position.set(zv.center[0], zv.center[1] + riseY, zv.center[2]);
      zv.mist.rotation.y = time * 0.05 * (zv.zi & 1 ? -1 : 1);

      const prevAmt = zv.lastMistAmt ?? -1;
      const amtChanged = Math.abs(zv.mistAmt - prevAmt) > 0.002;
      if (amtChanged) {
        zv.lastMistAmt = zv.mistAmt;
        const coreMat = zv.coreMats[0];
        const wantTrans = zv.mistAmt < 0.985;
        if (coreMat.transparent !== wantTrans) {
          coreMat.transparent = wantTrans;
          coreMat.depthWrite = !wantTrans;
          coreMat.needsUpdate = true;
        }
        coreMat.opacity = wantTrans ? 0.95 * zv.mistAmt : 1;
        zv.coreMats[1].opacity = 0.68 * zv.mistAmt;
      }

      const puffScale = Math.max(0.05, zv.mistAmt);
      for (let pi = 0; pi < zv.puffs.length; pi++) {
        const p = zv.puffs[pi];
        p.mesh.position.x = p.bx * revealSpread + Math.sin(time * p.spd + p.phase) * p.ampX;
        p.mesh.position.y = p.by + Math.cos(time * p.spd * 0.85 + p.phase) * p.ampY;
        p.mesh.position.z = p.bz * revealSpread + Math.cos(time * p.spd * 0.6 + p.phase) * p.ampX * 0.5;
        if (amtChanged) {
          p.mesh.scale.set(p.sx * puffScale, p.sy * puffScale, p.sz * puffScale);
        }
      }
    }
  };

  return { group: root, colliders, zones, ensureZone, updateMist };
}

export interface EternalArenaIslandHandle {
  group: THREE.Group;
  position: [number, number, number];
  arenaHalf: number;
  getSurfaceY: () => number;
  update: (time: number, bestFloor: number, activeRun: boolean, realmColorHex?: number) => void;
}

export type EndlessTowerPagodaHandle = EternalArenaIslandHandle;

export function createEternalArenaIsland(scene: THREE.Scene): EternalArenaIslandHandle {
  const pos: [number, number, number] = [18.2, 0.55, -2.6];
  const root = grp(scene, pos[0], pos[1], pos[2]);

  const stoneRockOpts = {
    roughness: 0.94,
    metalness: 0.04,
    flatShading: true,
    tex: 'stone' as const,
  };
  const rustedIronOpts = {
    roughness: 0.62,
    metalness: 0.68,
    flatShading: true,
    tex: 'none' as const,
  };
  const mossRockOpts = {
    roughness: 0.92,
    metalness: 0.02,
    flatShading: true,
    tex: 'grass' as const,
    texRepeat: 1.5,
  };

  // Ancient weathered basalt & dark moss floating plateau matching Monster Islands scale
  const rimSlab = mkMesh(gBox(11.0, 0.28, 11.0), 0x45493a, 0, -0.02, 0, root, 0x10130e, mossRockOpts);
  rimSlab.receiveShadow = true;
  rimSlab.castShadow = false;
  // Cracked, shifted lower stone strata with uneven erosion
  const s1 = mkMesh(gBox(10.3, 0.3, 10.2), 0x4a433b, -0.08, -0.3, 0.06, root, 0, stoneRockOpts);
  s1.rotation.y = 0.03;
  const s2 = mkMesh(gBox(9.1, 0.38, 9.2), 0x3b352f, 0.1, -0.62, -0.05, root, 0, stoneRockOpts);
  s2.rotation.y = -0.04;
  mkMesh(gCyl(4.85, 2.8, 0.86, 7), 0x35312e, 0, -1.12, 0, root, 0, stoneRockOpts);
  const underSpike = mkMesh(gCone(2.95, 3.6, 6), 0x2d2927, 0, -3.1, 0, root, 0x140f0c, stoneRockOpts);
  underSpike.rotation.x = Math.PI;
  underSpike.rotation.y = 0.4;

  // Jagged crumbling rock buttresses & hanging shards beneath the ruined island
  const flankSpecs: [number, number, number, number, number, number][] = [
    [3.3, 2.2, 1.5, 2.55, 0x463e37, 0.12],
    [-3.35, 2.45, 1.4, 2.85, 0x38322d, -0.1],
    [3.05, -3.05, 1.25, 2.15, 0x423a33, 0.08],
    [-3.15, -2.75, 1.55, 2.75, 0x332e2a, -0.14],
    [0.2, 3.7, 1.1, 1.75, 0x3f3831, 0.06],
  ];
  for (const [fx, fz, fr, fh, col, tilt] of flankSpecs) {
    const crag = mkMesh(gCone(fr, fh, 5), col, fx, -0.95 - fh * 0.42, fz, root, 0, stoneRockOpts);
    crag.rotation.set(Math.PI + tilt, Math.atan2(fz, fx), -tilt * 0.6);
    crag.castShadow = false;
  }

  // Orbiting fractured stone debris chunks floating strictly outside corners and rune halo
  const debrisChunks: { mesh: THREE.Mesh; ang: number; rad: number; baseY: number; spd: number }[] = [];
  for (let d = 0; d < 10; d++) {
    const ang = (d / 10) * Math.PI * 2 + 0.25;
    const rad = 8.95 + (d % 3) * 0.4;
    const baseY = -0.78 + (d % 4) * 0.36;
    const size = 0.19 + (d % 3) * 0.06;
    const chunk = mkMesh(
      gDodeca(size, 0),
      d % 2 === 0 ? 0x463f38 : 0x34312d,
      Math.cos(ang) * rad,
      baseY,
      Math.sin(ang) * rad,
      root,
      0,
      stoneRockOpts
    );
    chunk.scale.set(1.25, 0.75 + (d % 2) * 0.35, 1.0);
    chunk.rotation.set(d * 0.7, d * 1.1, d * 0.5);
    chunk.castShadow = false;
    debrisChunks.push({ mesh: chunk, ang, rad, baseY, spd: 0.08 + (d % 3) * 0.03 });
  }

  // Static energy crystal cluster embedded halfway inside the broken underside rock tip
  const coreGroup = grp(root, 0, -4.45, 0);
  const coreMats = buildEmbeddedCrystalCore(coreGroup, 0xff8c3a, 0xd44b18, 1.05, 0xffaa55, true);

  // Broken mossy stepping stones drifting WSW toward the main island
  const bridgeSteps: [number, number, number, number, number][] = [
    [-5.95, -0.06, 0.28, 0.56, 0.08],
    [-6.58, -0.14, 0.46, 0.48, -0.11],
    [-7.15, -0.22, 0.64, 0.42, 0.12],
  ];
  const stepRunes: THREE.Mesh[] = [];
  for (let s = 0; s < bridgeSteps.length; s++) {
    const [bx, by, bz, br, tilt] = bridgeSteps[s];
    const st = grp(root, bx, by, bz);
    st.rotation.set(tilt * 0.6, s * 0.7, tilt);
    mkMesh(gCyl(br, br * 0.72, 0.2, 5), 0x4b443b, 0, 0, 0, st, 0, stoneRockOpts);
    const rt = mkMesh(gCone(br * 0.68, 0.82, 5), 0x332e29, 0, -0.48, 0, st, 0, stoneRockOpts);
    rt.rotation.x = Math.PI;
    mkMesh(gBox(br * 0.85, 0.05, br * 0.68), 0x5c574d, 0.04, 0.11, -0.02, st, 0, stoneRockOpts);
    const rune = mkMesh(gOcta(0.075, 0), 0xffa64d, 0.05, 0.25, br * 0.44, st, 0xd4561c, {
      emissiveIntensity: 0.75,
      tex: 'none',
      unique: true,
    });
    stepRunes.push(rune);
  }

  // Stepped Weathered Stone Terrace (cleanly separated vertical strata to prevent Z-fighting)
  const terrace1 = mkMesh(gBox(10.2, 0.18, 10.2), 0x544e44, 0, 0.16, 0, root, 0, stoneRockOpts);
  terrace1.receiveShadow = true;
  const terrace2 = mkMesh(gBox(9.4, 0.11, 9.4), 0x464139, 0, 0.275, 0, root, 0, stoneRockOpts);
  terrace2.receiveShadow = true;

  // Recessed ancient cracked ash-slate fighting mat (8.6 x 8.6, top at 0.350)
  const arenaFloor = mkMesh(gBox(8.6, 0.024, 8.6), 0x242220, 0, 0.338, 0, root, 0x0b0a09, {
    roughness: 0.92,
    metalness: 0.06,
    flatShading: true,
    tex: 'stone',
    unique: true,
  });
  arenaFloor.receiveShadow = true;

  // Weathered chipped flagstone slabs with subtle random settle tilts & mossy crack gaps (top ~0.364..0.372)
  const tilePalette = [0x3d3a34, 0x35332d, 0x433f37, 0x383a31];
  for (let gx = 0; gx < 4; gx++) {
    for (let gz = 0; gz < 4; gz++) {
      const ix = -3.05 + gx * 2.03;
      const iz = -3.05 + gz * 2.03;
      const hash = (gx * 13 + gz * 7) % 11;
      const chipped = hash === 3 || hash === 8;
      const sx = chipped ? 1.76 : 1.9;
      const sz = hash === 5 ? 1.72 : 1.88;
      const tile = mkMesh(
        gBox(sx, 0.012, sz),
        tilePalette[(gx + gz * 3) % tilePalette.length],
        ix + ((hash % 3) - 1) * 0.03,
        0.358 + (hash === 2 ? -0.002 : hash === 6 ? 0.002 : 0),
        iz + (((gx + gz) % 3) - 1) * 0.03,
        root,
        0,
        stoneRockOpts
      );
      tile.rotation.set(
        hash === 2 ? 0.012 : hash === 9 ? -0.01 : 0,
        ((hash % 5) - 2) * 0.015,
        hash === 6 ? 0.012 : 0
      );
      tile.receiveShadow = true;
      tile.castShadow = false;
    }
  }

  // Moss patches & fallen rubble clumps along the outer corners (clear of combat center)
  const mossSpots: [number, number, number, number][] = [
    [-3.95, -3.72, 0.55, 0.44],
    [3.88, -3.82, 0.62, 0.38],
    [-3.85, 3.9, 0.5, 0.46],
    [3.95, 3.68, 0.56, 0.42],
    [-4.06, 0.75, 0.38, 0.54],
    [4.04, -0.65, 0.4, 0.52],
  ];
  for (const [mx, mz, sx, sz] of mossSpots) {
    const patch = mkMesh(gBox(sx, 0.014, sz), 0x3b4e30, mx, 0.368, mz, root, 0, mossRockOpts);
    patch.rotation.y = mx * 0.6 + mz * 0.4;
    patch.castShadow = false;
    patch.receiveShadow = true;
  }

  const rubbleSpots: [number, number, number][] = [
    [-3.92, -2.8, 0.16],
    [3.75, -3.15, 0.19],
    [4.0, 2.75, 0.17],
    [-3.78, 3.05, 0.15],
    [2.65, 4.15, 0.18],
    [-2.8, -4.12, 0.17],
  ];
  for (let i = 0; i < rubbleSpots.length; i++) {
    const [rx, rz, rr] = rubbleSpots[i];
    const rock = mkMesh(gDodeca(rr, 0), i & 1 ? 0x565047 : 0x454038, rx, 0.37 + rr * 0.42, rz, root, 0, stoneRockOpts);
    rock.scale.set(1.25, 0.68, 0.92);
    rock.rotation.set(i * 0.4, i * 1.1, i * 0.3);
    rock.castShadow = false;
  }

  // Crumbled, gap-toothed stone border rails (broken segments & leaning chunks)
  const borderHalf = 4.38;
  const railSegments: [number, number, number, number, number, number, number][] = [
    // [x, z, w, h, d, rotY, rotZ]
    [-2.8, -borderHalf, 2.75, 0.16, 0.24, 0.02, 0.03],
    [2.75, -borderHalf, 2.65, 0.16, 0.24, -0.04, -0.05],
    [-2.62, borderHalf, 2.95, 0.14, 0.24, -0.03, 0.02],
    [2.55, borderHalf, 2.38, 0.12, 0.24, 0.06, -0.06],
    [-borderHalf, -2.48, 0.24, 0.15, 2.85, 0.03, 0],
    [-borderHalf, 2.6, 0.24, 0.12, 2.65, -0.05, 0],
    [borderHalf, -2.25, 0.24, 0.16, 3.1, -0.02, 0],
    [borderHalf, 2.82, 0.24, 0.11, 2.15, 0.06, 0],
  ];
  for (const [rx, rz, rw, rh, rd, ry, rzz] of railSegments) {
    const seg = mkMesh(gBox(rw, rh, rd), 0x564f45, rx, 0.345 + rh * 0.5, rz, root, 0, stoneRockOpts);
    seg.rotation.set(0, ry, rzz);
    seg.castShadow = false;
    seg.receiveShadow = true;
  }

  // Dim ancient etched battle rune lines across the worn floor (raised cleanly above tilted flagstones)
  const crackLineOpts = { emissiveIntensity: 0.42, roughness: 0.65, metalness: 0.18, tex: 'none' as const };
  mkMesh(gBox(6.8, 0.004, 0.046), 0x7c4a2e, 0, 0.374, 0, root, 0x9c461c, crackLineOpts);
  mkMesh(gBox(0.046, 0.004, 6.8), 0x7c4a2e, 0, 0.377, 0, root, 0x9c461c, crackLineOpts);

  // Flush cracked center Martial Seal ring & fractured octagonal inner seal (top <= 0.392, below surface 0.398)
  const centerRing = mkMesh(gTorus(1.75, 0.02, 4, 24), 0xc46b38, 0, 0.376, 0, root, 0xb84a18, {
    emissiveIntensity: 0.52,
    roughness: 0.55,
    metalness: 0.25,
    tex: 'none',
    unique: true,
  });
  centerRing.rotation.x = Math.PI / 2;
  const innerSqRing = mkMesh(gTorus(1.0, 0.015, 4, 8), 0x8f6b46, 0, 0.378, 0, root, 0x8a4218, {
    emissiveIntensity: 0.46,
    roughness: 0.58,
    metalness: 0.35,
    tex: 'none',
    unique: true,
  });
  innerSqRing.rotation.x = Math.PI / 2;

  // Worn cracked entrance steps on South & West sides
  for (let st = 0; st < 2; st++) {
    const sStep = mkMesh(gBox(2.35 - st * 0.22, 0.11, 0.32), 0x524b41, 0, 0.14 + st * 0.1, 4.95 - st * 0.25, root, 0, stoneRockOpts);
    sStep.rotation.z = st === 0 ? -0.02 : 0.015;
    const wStep = mkMesh(gBox(0.32, 0.11, 2.2 - st * 0.22), 0x524b41, -4.95 + st * 0.25, 0.14 + st * 0.1, 0, root, 0, stoneRockOpts);
    wStep.rotation.x = st === 0 ? 0.02 : -0.015;
  }

  // 4 Ruined Crumbling Corner Pillars with Dark-Iron Monster Soul Braziers (asymmetric heights & lean)
  const cornerOrbs: THREE.Mesh[] = [];
  const orbBaseY: number[] = [];
  const corners: [number, number, number, number, number][] = [
    // [x, z, pillarH, tiltX, tiltZ]
    [-4.65, -4.65, 1.24, 0.05, 0.07],
    [4.65, -4.65, 1.02, -0.04, -0.08],
    [-4.65, 4.65, 0.88, 0.06, -0.05],
    [4.65, 4.65, 1.18, -0.05, 0.04],
  ];
  for (let i = 0; i < corners.length; i++) {
    const [cx, cz, ph, tx, tz] = corners[i];
    const pil = grp(root, cx, 0.34, cz);
    mkMesh(gBox(0.68, 0.28, 0.68), 0x4f4940, 0, 0.12, 0, pil, 0, stoneRockOpts).castShadow = true;
    const shaft = grp(pil, 0, 0.24, 0);
    shaft.rotation.set(tx, i * 0.4, tz);
    mkMesh(gCyl(0.18, 0.25, ph, 6), i % 2 === 0 ? 0x433e37 : 0x3b3d35, 0, ph * 0.5, 0, shaft, 0, stoneRockOpts).castShadow = true;
    // Iron collar & jagged brazier bowl
    mkMesh(gCyl(0.28, 0.18, 0.14, 6), 0x342f2c, 0, ph + 0.08, 0, shaft, 0, rustedIronOpts).castShadow = true;
    const bowl = mkMesh(gTorus(0.24, 0.036, 4, 6), 0x52453a, 0, ph + 0.16, 0, shaft, 0, rustedIronOpts);
    bowl.rotation.x = Math.PI / 2;
    bowl.castShadow = true;
    // Flickering soul-fire flame diamond inside brazier
    const flame = mkMesh(gOcta(0.15, 0), 0xff8c3a, 0, ph + 0.32, 0, shaft, 0xe85a1c, {
      emissiveIntensity: 1.05,
      roughness: 0.25,
      tex: 'none',
      unique: true,
    });
    flame.scale.set(0.88, 1.38, 0.88);
    cornerOrbs.push(flame);
    orbBaseY.push(ph + 0.32);
  }
  // Fallen broken pillar drum resting beside SW corner ruin
  const fallen = mkMesh(gCyl(0.16, 0.18, 0.42, 6), 0x4c463d, -3.85, 0.5, 4.65, root, 0, stoneRockOpts);
  fallen.rotation.set(Math.PI / 2 - 0.12, 0.5, 0.25);
  fallen.castShadow = true;

  // Ancient Crumbled North Monster-Style Gate Archway & Fractured Rune Monolith Stele
  const northZ = -4.92;
  mkMesh(gBox(3.55, 0.26, 0.78), 0x443e36, 0, 0.44, northZ, root, 0, stoneRockOpts).castShadow = true;
  // Mossy base cushions on gate
  mkMesh(gBox(0.85, 0.08, 0.42), 0x3b4e30, -1.25, 0.58, northZ + 0.22, root, 0, mossRockOpts);
  mkMesh(gBox(0.75, 0.07, 0.38), 0x3b4e30, 1.18, 0.58, northZ + 0.2, root, 0, mossRockOpts);

  // Asymmetric eroded dark stone monolith pillars (left taller, right slightly fractured shorter)
  const leftPil = grp(root, -1.24, 0.56, northZ);
  leftPil.rotation.z = -0.04;
  mkMesh(gBox(0.46, 2.28, 0.46), 0x3f3a34, 0, 1.14, 0, leftPil, 0, stoneRockOpts).castShadow = true;
  mkMesh(gBox(0.54, 0.18, 0.54), 0x524b41, 0, 2.28, 0, leftPil, 0, stoneRockOpts).castShadow = true;
  // Carved monster fang horn on left cap
  const hornL = mkMesh(gCone(0.12, 0.48, 5), 0x2c2826, -0.1, 2.58, 0, leftPil, 0, stoneRockOpts);
  hornL.rotation.z = 0.34;
  hornL.castShadow = true;

  const rightPil = grp(root, 1.24, 0.56, northZ);
  rightPil.rotation.z = 0.055;
  mkMesh(gBox(0.46, 1.98, 0.46), 0x3a3630, 0, 0.99, 0, rightPil, 0, stoneRockOpts).castShadow = true;
  mkMesh(gBox(0.52, 0.16, 0.52), 0x4c463d, 0, 1.98, 0, rightPil, 0, stoneRockOpts).castShadow = true;
  const hornR = mkMesh(gCone(0.11, 0.36, 5), 0x2c2826, 0.12, 2.2, 0, rightPil, 0, stoneRockOpts);
  hornR.rotation.z = -0.45;
  hornR.castShadow = true;

  // Heavy fractured stone lintel slab resting slightly crooked atop the monoliths
  const lintel = mkMesh(gBox(2.95, 0.34, 0.52), 0x4a433a, -0.14, 2.74, northZ, root, 0, stoneRockOpts);
  lintel.rotation.z = -0.095;
  lintel.castShadow = true;
  // Jagged iron crest spikes along the crooked lintel
  for (const sx of [-1.05, -0.35, 0.32, 0.85]) {
    const spike = mkMesh(gCone(0.08, 0.34 + (sx === -0.35 ? 0.14 : 0), 4), 0x38312b, sx, 2.98 - sx * 0.09, northZ, root, 0, rustedIronOpts);
    spike.rotation.z = -0.095;
    spike.castShadow = true;
  }

  // Cracked Ancient Rune Monolith Stele centered inside the ruined archway
  const steleBody = mkMesh(gBox(1.16, 1.52, 0.22), 0x2f2d2a, 0, 1.32, northZ - 0.05, root, 0x100c0a, stoneRockOpts);
  steleBody.rotation.z = 0.03;
  steleBody.castShadow = true;
  // Glowing rune fissure carved vertically into the stele
  const steleCore = mkMesh(gBox(0.24, 1.06, 0.25), 0xff8c3a, 0.02, 1.34, northZ - 0.05, root, 0xd4501c, {
    emissiveIntensity: 0.72,
    roughness: 0.42,
    tex: 'none',
    unique: true,
  });
  steleCore.rotation.z = 0.03;

  // Fractured Outer Rune Arc segments drifting cleanly outside the island corners and stepping stones
  const haloGroup = grp(root, 0, -0.18, 0);
  const haloMats: THREE.MeshStandardMaterial[] = [];
  for (let s = 0; s < 5; s++) {
    const arc = mkMesh(
      gTorus(8.35, 0.048, 4, 10, Math.PI * 0.24),
      0xd47838,
      0,
      0,
      0,
      haloGroup,
      0x993e14,
      {
        emissiveIntensity: 0.56,
        roughness: 0.5,
        metalness: 0.35,
        tex: 'none',
        unique: true,
      }
    );
    arc.rotation.x = Math.PI / 2;
    arc.rotation.z = (s / 5) * Math.PI * 2 + 0.15;
    haloMats.push(arc.material as THREE.MeshStandardMaterial);
  }

  const ringMat = centerRing.material as THREE.MeshStandardMaterial;
  const innerSqMat = innerSqRing.material as THREE.MeshStandardMaterial;
  const steleMat = steleCore.material as THREE.MeshStandardMaterial;
  const orbMats = cornerOrbs.map((o) => o.material as THREE.MeshStandardMaterial);
  const stepRuneMats = stepRunes.map((r) => r.material as THREE.MeshStandardMaterial);

  batchStaticMeshes(root, {
    skip: [
      coreGroup,
      centerRing,
      innerSqRing,
      haloGroup,
      steleCore,
      ...cornerOrbs,
      ...stepRunes,
      ...debrisChunks.map((d) => d.mesh),
    ],
  });

  let currentSurfaceY = pos[1] + 0.398;
  let lastCoreAccent = -1;
  let lastCoreEmissive = -1;
  let lastArenaActive: boolean | null = null;

  const update = (time: number, bestFloor: number, activeRun: boolean, realmColorHex?: number) => {
    const bob = Math.sin(time * 1.05) * 0.045;
    root.position.y = pos[1] + bob;
    currentSurfaceY = root.position.y + 0.398;

    const speedMul = activeRun ? 2.0 : bestFloor > 0 ? 1.1 : 0.72;
    centerRing.rotation.z = time * 0.18 * speedMul;
    innerSqRing.rotation.z = -time * 0.14 * speedMul;
    haloGroup.rotation.y = -time * 0.09 * speedMul;

    for (let d = 0; d < debrisChunks.length; d++) {
      const ch = debrisChunks[d];
      const a = ch.ang + time * ch.spd * (d & 1 ? 1 : -1);
      ch.mesh.position.set(
        Math.cos(a) * ch.rad,
        ch.baseY + Math.sin(time * 1.3 + d) * 0.1,
        Math.sin(a) * ch.rad
      );
      ch.mesh.rotation.y += 0.008;
    }

    const baseAccent = realmColorHex != null && activeRun ? realmColorHex : 0xff8c3a;
    const baseEmissive = realmColorHex != null && activeRun ? realmColorHex : 0xb84618;
    const styleChanged =
      lastCoreAccent !== baseAccent ||
      lastCoreEmissive !== baseEmissive ||
      lastArenaActive !== activeRun;

    if (styleChanged) {
      lastCoreAccent = baseAccent;
      lastCoreEmissive = baseEmissive;
      lastArenaActive = activeRun;
      ringMat.color.setHex(activeRun ? baseAccent : 0xc46b38);
      ringMat.emissive.setHex(baseEmissive);
      innerSqMat.color.setHex(activeRun ? baseAccent : 0x8f6b46);
      innerSqMat.emissive.setHex(baseEmissive);
      steleMat.color.setHex(baseAccent);
      steleMat.emissive.setHex(baseEmissive);
      for (let i = 0; i < coreMats.length; i++) {
        coreMats[i].color.setHex(baseAccent);
        coreMats[i].emissive.setHex(baseEmissive);
        coreMats[i].emissiveIntensity = activeRun ? 1.05 : 0.82;
      }
      for (let i = 0; i < haloMats.length; i++) {
        haloMats[i].color.setHex(activeRun ? baseAccent : 0xc0723c);
        haloMats[i].emissive.setHex(baseEmissive);
        if (!activeRun) haloMats[i].emissiveIntensity = 0.42;
      }
      for (let i = 0; i < cornerOrbs.length; i++) {
        orbMats[i].color.setHex(baseAccent);
        orbMats[i].emissive.setHex(baseEmissive);
      }
      for (let i = 0; i < stepRuneMats.length; i++) {
        stepRuneMats[i].color.setHex(baseAccent);
        stepRuneMats[i].emissive.setHex(baseEmissive);
      }
      if (!activeRun) {
        ringMat.emissiveIntensity = 0.44;
        innerSqMat.emissiveIntensity = 0.36;
        steleMat.emissiveIntensity = 0.62;
      }
    }

    if (activeRun) {
      ringMat.emissiveIntensity = 0.92 + Math.sin(time * 4.0) * 0.18;
      innerSqMat.emissiveIntensity = 0.85 + Math.cos(time * 3.6) * 0.15;
      steleMat.emissiveIntensity = 1.05 + Math.sin(time * 3.2) * 0.22;
      for (let i = 0; i < haloMats.length; i++) {
        haloMats[i].emissiveIntensity = 0.85 + Math.sin(time * 2.5 + i) * 0.15;
      }
    }

    for (let i = 0; i < cornerOrbs.length; i++) {
      const flick = 0.88 + Math.sin(time * 7.5 + i * 2.1) * 0.16;
      cornerOrbs[i].rotation.y = time * 1.4 + i;
      cornerOrbs[i].position.y = orbBaseY[i] + Math.sin(time * 3.8 + i * 1.4) * 0.035;
      cornerOrbs[i].scale.set(0.88, 1.32 * flick, 0.88);
      orbMats[i].emissiveIntensity = activeRun ? 1.25 + flick * 0.35 : 0.85 * flick;
    }

    for (let i = 0; i < stepRuneMats.length; i++) {
      stepRuneMats[i].emissiveIntensity = 0.5 + Math.sin(time * 2.2 + i) * 0.2;
    }
  };

  return {
    group: root,
    position: pos,
    arenaHalf: 4.15,
    getSurfaceY: () => currentSurfaceY,
    update,
  };
}

export const createEndlessTowerPagoda = createEternalArenaIsland;

export interface TrainingYardHandle {
  group: THREE.Group;
  yardCenterX: number;
  yardCenterZ: number;
  setPlacement: (southLeapZ: number, yardCenterZ: number) => void;
  update: (dt: number, time: number) => void;
  setVisible: (vis: boolean) => void;
}

/**
 * Bridge-free Floating Celestial Bagua Sword-Formation Training Arena ("ลานค่ายกลกระบี่สวรรค์แปดทิศ"):
 * - Hovering closely beside the active South rim across an open sky gap (no bridge)
 * - Connected via Twin Cloud-Step Qinggong Seals (main island South rim <-> arena North threshold)
 * - Features rotating golden Bagua & cyan Taiji inlay rings, 4 floating giant Immortal Spirit Swords at corners,
 *   and spacious flat jade-stone footing for 2..14 training dummies
 */
export function buildTrainingYardPlatform(scene: THREE.Scene): TrainingYardHandle {
  let yardCenterZ = 8.5;
  const yardCenterX = 0;
  const group = grp(scene, 0, 0, 0);

  const stoneOpts = { roughness: 0.9, metalness: 0.04, flatShading: true, tex: 'stone' as const };
  const obsidianOpts = { roughness: 0.78, metalness: 0.14, flatShading: true, tex: 'stone' as const };
  const woodOpts = { roughness: 0.88, metalness: 0.02, tex: 'wood' as const };

  const yardGroup = grp(group, yardCenterX, 0, yardCenterZ);

  // Obsidian basalt base slab (x in [-4.1, +4.1], local z in [-2.55, +2.55]) + chamfered corner wings
  const terrace = mkMesh(gBox(8.2, 0.24, 5.1), 0x4b535e, 0, -0.1, 0, yardGroup, 0, obsidianOpts);
  terrace.receiveShadow = true;
  terrace.castShadow = false;

  // Pale jade & carved travertine martial floor (flat top y = 0.028 for zero foot clipping)
  const matFloor = mkMesh(gBox(7.84, 0.016, 4.76), 0x99b3a6, 0, 0.02, 0, yardGroup, 0x0a1c17, {
    roughness: 0.78,
    metalness: 0.08,
    emissiveIntensity: 0.08,
    tex: 'stone',
    ...GROUND_STEP_MAT,
  });
  matFloor.receiveShadow = true;
  matFloor.castShadow = false;

  // Rotating Celestial Bagua Formation Rings inlaid cleanly above floor (no Z-fighting)
  const baguaOuterGroup = grp(yardGroup, 0, 0.03 + FLOOR_ZFIGHT_CLEARANCE * 0.4, 0);
  const outerGoldRing = mkMesh(gTorus(1.88, 0.022, 4, 32), 0xd4ad52, 0, 0, 0, baguaOuterGroup, 0x624610, {
    roughness: 0.3,
    metalness: 0.65,
    emissiveIntensity: 0.45,
    tex: 'none',
    ...SURFACE_OVERLAY_MAT,
  });
  outerGoldRing.rotation.x = Math.PI / 2;
  outerGoldRing.castShadow = false;

  for (let k = 0; k < 8; k++) {
    const ang = (k / 8) * Math.PI * 2;
    const tx = Math.sin(ang) * 2.12;
    const tz = Math.cos(ang) * 2.12;
    const bar = mkMesh(gBox(0.32, 0.008, 0.045), 0xe6c366, tx, 0, tz, baguaOuterGroup, 0x6e4d12, {
      roughness: 0.28,
      metalness: 0.65,
      emissiveIntensity: 0.5,
      tex: 'none',
      ...SURFACE_OVERLAY_MAT,
    });
    bar.rotation.y = ang;
    bar.castShadow = false;
  }

  const baguaInnerGroup = grp(yardGroup, 0, 0.031 + FLOOR_ZFIGHT_CLEARANCE * 0.6, 0);
  const innerCyanRing = mkMesh(gTorus(1.16, 0.016, 4, 24), 0x56f0d8, 0, 0, 0, baguaInnerGroup, 0x12786a, {
    roughness: 0.24,
    metalness: 0.45,
    emissiveIntensity: 0.75,
    tex: 'none',
    ...SURFACE_OVERLAY_MAT,
  });
  innerCyanRing.rotation.x = Math.PI / 2;
  innerCyanRing.castShadow = false;

  const coreSealMat = new THREE.MeshBasicMaterial({
    color: 0x6efbe4,
    transparent: true,
    opacity: 0.36,
    side: THREE.FrontSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const coreSealRing = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.56, 24), coreSealMat);
  coreSealRing.rotation.x = -Math.PI / 2;
  coreSealRing.position.y = 0.032 + FLOOR_ZFIGHT_CLEARANCE * 0.8;
  coreSealRing.renderOrder = 2;
  yardGroup.add(coreSealRing);

  // Low carved obsidian perimeter curbs (opening North center x in [-1.05, +1.05] for Cloud-Step arrivals)
  mkMesh(gBox(8.08, 0.075, 0.14), 0x454d58, 0, 0.052, 2.48, yardGroup, 0, obsidianOpts).receiveShadow = true;
  mkMesh(gBox(0.14, 0.075, 5.0), 0x454d58, -4.02, 0.052, 0, yardGroup, 0, obsidianOpts).receiveShadow = true;
  mkMesh(gBox(0.14, 0.075, 5.0), 0x454d58, 4.02, 0.052, 0, yardGroup, 0, obsidianOpts).receiveShadow = true;
  mkMesh(gBox(2.96, 0.075, 0.14), 0x454d58, -2.56, 0.052, -2.48, yardGroup, 0, obsidianOpts).receiveShadow = true;
  mkMesh(gBox(2.96, 0.075, 0.14), 0x454d58, 2.56, 0.052, -2.48, yardGroup, 0, obsidianOpts).receiveShadow = true;

  // A few small fallen roof-tile shards resting lightly near the Training Yard pavilions
  for (const [sx, sz, rot, col] of [
    [-3.48, 0.24, 0.52, 0x334d68],
    [3.46, -0.28, -0.68, 0x334d68],
    [-1.42, -2.02, 0.35, 0x2f4860],
    [1.54, -2.04, -0.44, 0x2f4860],
    [0.24, 2.08, 0.72, 0x2f4860],
    [-0.36, 2.04, -0.28, 0x4c5864],
  ] as const) {
    const sh = mkMesh(gBox(0.054, 0.008, 0.04), col, sx, 0.032, sz, yardGroup, 0, {
      roughness: 0.78,
      tex: 'roof',
      ...GROUND_STEP_MAT,
    });
    sh.rotation.y = rot;
    sh.castShadow = false;
  }

  // 4 Corner Floating Giant Immortal Spirit Swords ("กระบี่ยักษ์ลอยฟ้า") above cracked rune plinths
  const swordCorners: [number, number, number][] = [
    [-3.68, -2.14, 0],
    [3.68, -2.14, 1.55],
    [-3.68, 2.14, 3.1],
    [3.68, 2.14, 4.65],
  ];
  const floatingSwords: { grp: THREE.Group; halo: THREE.Mesh; baseY: number; phase: number }[] = [];
  for (const [sx, sz, phase] of swordCorners) {
    const plinth = mkMesh(gCyl(0.28, 0.34, 0.044, 8), 0x3b434e, sx, 0.04, sz, yardGroup, 0, obsidianOpts);
    plinth.receiveShadow = true;
    plinth.rotation.z = (sx > 0 ? -1 : 1) * 0.025;
    addLowPolyMossCluster(undefined, yardGroup, sx * 0.96, 0.03, sz * 0.94, 0.85);
    addLowPolyRubbleCluster(undefined, yardGroup, sx * 0.92, 0.028, sz * 0.98, 0.08, 3);

    const runePad = mkMesh(gTorus(0.22, 0.012, 4, 16), 0x5ff6df, sx, 0.066, sz, yardGroup, 0x168872, {
      roughness: 0.25,
      emissiveIntensity: 0.85,
      tex: 'none',
      ...SURFACE_OVERLAY_MAT,
    });
    runePad.rotation.x = Math.PI / 2;
    runePad.castShadow = false;

    const baseY = 1.05;
    const swGrp = grp(yardGroup, sx, baseY, sz);
    swGrp.rotation.x = sz > 0 ? -0.09 : 0.09;
    swGrp.rotation.z = sx > 0 ? 0.09 : -0.09;

    // Blade + pointed tip + central qi spine
    const blade = mkMesh(gBox(0.105, 1.18, 0.03), 0x8efcf0, 0, 0.08, 0, swGrp, 0x1ebea8, {
      roughness: 0.18,
      metalness: 0.6,
      emissiveIntensity: 0.65,
      tex: 'none',
    });
    blade.castShadow = false;
    const tip = mkMesh(gCone(0.074, 0.24, 4), 0xb8fff6, 0, -0.62, 0, swGrp, 0x32d6bd, {
      roughness: 0.16,
      metalness: 0.65,
      emissiveIntensity: 0.72,
      tex: 'none',
    });
    tip.rotation.x = Math.PI;
    tip.rotation.y = Math.PI / 4;
    tip.castShadow = false;
    mkMesh(gBox(0.028, 1.05, 0.044), 0xf5d678, 0, 0.1, 0, swGrp, 0x9b7016, {
      roughness: 0.25,
      metalness: 0.78,
      emissiveIntensity: 0.42,
      tex: 'none',
    }).castShadow = false;

    // Ornate gold crossguard + hilt + spirit crystal pommel
    mkMesh(gBox(0.32, 0.058, 0.072), 0xe6be56, 0, 0.68, 0, swGrp, 0x725010, {
      roughness: 0.26,
      metalness: 0.82,
      emissiveIntensity: 0.35,
      tex: 'none',
    }).castShadow = false;
    mkMesh(gCyl(0.026, 0.03, 0.24, 8), 0x3e2514, 0, 0.82, 0, swGrp, 0, woodOpts).castShadow = false;
    mkMesh(gOcta(0.052, 0), 0x62f7e2, 0, 0.97, 0, swGrp, 0x1aa890, {
      roughness: 0.14,
      emissiveIntensity: 0.95,
      tex: 'none',
    }).castShadow = false;

    const halo = mkMesh(gTorus(0.22, 0.011, 4, 20), 0xffd56b, 0, 0.68, 0, swGrp, 0xa87616, {
      roughness: 0.22,
      metalness: 0.7,
      emissiveIntensity: 0.72,
      tex: 'none',
    });
    halo.rotation.x = Math.PI / 2;
    halo.castShadow = false;
    floatingSwords.push({ grp: swGrp, halo, baseY, phase });
  }

  // East & West Dilapidated Weapon-Rack Pavilions ("ศาลาเก็บศาสตราวุธโบราณผุพัง") with broken/holed roofs
  for (const sx of [-1, 1] as const) {
    const rx = sx * 3.86;
    const baseSlab = mkMesh(gBox(0.42, 0.042, 1.02), 0x5c5548, rx, 0.044, 0, yardGroup, 0, stoneOpts);
    baseSlab.receiveShadow = true;
    for (const px of [-1, 1] as const) {
      for (const pz of [-1, 1] as const) {
        addAncientPillar(undefined, yardGroup, rx + px * 0.14, 0.04, pz * 0.42, 0.54, 0.022, 0x54331a, 0.86);
      }
    }
    // Battered weapon rack + leaning practice spears & iron blades inside
    mkMesh(gBox(0.12, 0.038, 0.72), 0x4d3018, rx, 0.078, 0, yardGroup, 0, woodOpts);
    for (const sz of [-0.28, 0.28]) {
      const post = mkMesh(gBox(0.038, 0.36, 0.038), 0x54331a, rx, 0.26, sz, yardGroup, 0, woodOpts);
      post.rotation.z = sz > 0 ? 0.05 : -0.04;
    }
    const cross = mkMesh(gBox(0.044, 0.034, 0.68), 0x6b4426, rx, 0.41, 0, yardGroup, 0, woodOpts);
    cross.rotation.x = sx * 0.04;
    for (let wi = -1; wi <= 1; wi++) {
      const wp = mkMesh(gCyl(0.011, 0.014, 0.48, 5), wi === 0 ? 0x8ea0b2 : 0x6e4728, rx - sx * 0.02, 0.32, wi * 0.18, yardGroup, 0, woodOpts);
      wp.rotation.z = sx * 0.18;
      wp.rotation.x = wi * 0.08;
    }
    // Fractured, holed, leaking Xianxia tile roof overhead + damp water puddle stain beneath
    addAncientRoof(undefined, yardGroup, 0.42, 1.04, 0.2, 0.57, 0x334d68, 0x472a14, false, rx, 0, 0.9);
    const leakPad = mkMesh(gBox(0.24, 0.005, 0.36), 0x262d2a, rx - sx * 0.12, 0.032, 0.12, yardGroup, 0, {
      roughness: 0.95,
      tex: 'none',
      ...SURFACE_OVERLAY_MAT,
    });
    leakPad.rotation.y = sx * 0.22;
    addLowPolyMossCluster(undefined, yardGroup, rx - sx * 0.18, 0.03, -0.46, 0.85);
    addLowPolyRubbleCluster(undefined, yardGroup, rx - sx * 0.2, 0.03, 0.48, 0.06, 3);
  }

  // Twin North Flanking Ruined Martial Gate Towers ("ซุ้มประตูค่ายกลเก่าผุพัง") flanking the Cloud-Step seal
  for (const sx of [-1, 1] as const) {
    const gx = sx * 1.48;
    const gz = -2.38;
    mkMesh(gBox(0.46, 0.045, 0.42), 0x524b40, gx, 0.044, gz, yardGroup, 0, stoneOpts).receiveShadow = true;
    for (const px of [-1, 1] as const) {
      for (const pz of [-1, 1] as const) {
        addAncientPillar(undefined, yardGroup, gx + px * 0.15, 0.04, gz + pz * 0.13, 0.56, 0.022, 0x4f3018, 0.88);
      }
    }
    // Ancient stone brazier pedestal between pillars
    mkMesh(gCyl(0.075, 0.095, 0.16, 6), 0x6f685a, gx, 0.14, gz, yardGroup, 0, stoneOpts);
    mkMesh(gOcta(0.04, 0), 0x58ecd6, gx, 0.25, gz, yardGroup, 0x189c88, { roughness: 0.2, emissiveIntensity: 0.85, tex: 'none' });
    addAncientRoof(undefined, yardGroup, 0.46, 0.42, 0.18, 0.59, 0x2f4860, 0x472a14, true, gx, gz, 0.88);
    addLowPolyMossCluster(undefined, yardGroup, gx - sx * 0.16, 0.03, gz + 0.2, 0.78);
    addLowPolyRubbleCluster(undefined, yardGroup, gx + sx * 0.18, 0.03, gz + 0.18, 0.06, 2);
  }

  // South Rim Compact Ancient Ruined Martial Pavilion ("ศาลาศิลายุทธโบราณผุพัง") along outer South curb
  {
    const sz = 2.44;
    mkMesh(gBox(1.26, 0.044, 0.42), 0x554e42, 0, 0.044, sz, yardGroup, 0, stoneOpts).receiveShadow = true;
    for (const px of [-1, 1] as const) {
      for (const pz of [-1, 1] as const) {
        addAncientPillar(undefined, yardGroup, px * 0.55, 0.04, sz + pz * 0.14, 0.46, 0.022, 0x4f3018, 0.9);
      }
    }
    // Cracked martial stele & battered bronze war drum inside
    const stele = mkMesh(gBox(0.22, 0.3, 0.065), 0x7e7667, 0.24, 0.2, sz, yardGroup, 0, stoneOpts);
    stele.rotation.z = -0.05;
    mkMesh(gBox(0.022, 0.18, 0.072), 0x4de6cf, 0.24, 0.21, sz, yardGroup, 0x168c7a, {
      roughness: 0.25,
      emissiveIntensity: 0.7,
      tex: 'none',
    });
    const drumStand = mkMesh(gBox(0.18, 0.08, 0.14), 0x4b2d16, -0.26, 0.1, sz, yardGroup, 0, woodOpts);
    drumStand.rotation.y = 0.22;
    const drum = mkMesh(gCyl(0.085, 0.085, 0.14, 8), 0x8f3a26, -0.26, 0.19, sz, yardGroup, 0, { roughness: 0.78, tex: 'wood' });
    drum.rotation.z = Math.PI * 0.5;
    drum.rotation.y = 0.22;
    addAncientRoof(undefined, yardGroup, 1.24, 0.42, 0.18, 0.49, 0x2f4860, 0x472a14, true, 0, sz, 0.92);
    mkMesh(gBox(0.32, 0.005, 0.18), 0x242a27, -0.14, 0.031, sz - 0.24, yardGroup, 0, {
      roughness: 0.95,
      tex: 'none',
      ...SURFACE_OVERLAY_MAT,
    }).castShadow = false;
    addLowPolyMossCluster(undefined, yardGroup, 0.48, 0.03, sz - 0.18, 0.8);
    addLowPolyRubbleCluster(undefined, yardGroup, -0.52, 0.03, sz - 0.2, 0.06, 3);
  }

  // Sculpted floating basalt rock keel & spinning formation halo beneath the arena
  const rockUnder = grp(yardGroup, 0, -0.22, 0);
  mkMesh(gBox(7.75, 0.62, 4.7), 0x5b5149, 0, -0.31, 0, rockUnder, 0, stoneOpts).castShadow = false;
  const mainRoot = mkMesh(gCone(3.35, 3.65, 6), 0x4f453e, 0, -2.15, 0, rockUnder, 0, stoneOpts);
  mainRoot.rotation.x = Math.PI;
  mainRoot.castShadow = false;

  const buttresses: [number, number, number, number][] = [
    [-2.35, -1.05, 1.3, 2.05],
    [2.35, -1.05, 1.3, 2.05],
    [-2.15, 1.05, 1.2, 1.95],
    [2.15, 1.05, 1.2, 1.95],
  ];
  for (const [bx, bz, br, bh] of buttresses) {
    const sp = mkMesh(gCone(br, bh, 5), 0x574c44, bx, -0.42 - bh * 0.5, bz, rockUnder, 0, stoneOpts);
    sp.rotation.x = Math.PI;
    sp.rotation.y = Math.atan2(bz, bx);
    sp.castShadow = false;
  }

  const crystalTip = grp(rockUnder, 0, -3.55, 0);
  buildEmbeddedCrystalCore(crystalTip, 0x6beeff, 0x1690be, 0.88, 0x9cf8ff);

  const underHalo = mkMesh(gTorus(2.85, 0.025, 4, 32), 0x52ebd5, 0, -0.78, 0, rockUnder, 0x13786b, {
    roughness: 0.25,
    emissiveIntensity: 0.65,
    tex: 'none',
  });
  underHalo.rotation.x = Math.PI / 2;
  underHalo.castShadow = false;

  // Twin Cloud-Step Qinggong Seals ("แท่นก้าวเมฆา"): one on Main Island South edge, one on Arena North edge
  const sealOrbs: { mesh: THREE.Mesh; baseY: number; phase: number }[] = [];
  const sealRings: THREE.Mesh[] = [];
  const buildCloudStepSeal = (parent: THREE.Group, facingSouth: boolean) => {
    const sGrp = grp(parent, 0, 0, 0);
    const base = mkMesh(gCyl(0.46, 0.52, 0.036, 8), 0x4c5460, 0, 0.008, 0, sGrp, 0, obsidianOpts);
    base.receiveShadow = true;
    base.castShadow = false;

    const dais = mkMesh(gCyl(0.39, 0.42, 0.018, 8), 0x7da497, 0, 0.032, 0, sGrp, 0x0b2c24, {
      roughness: 0.58,
      metalness: 0.16,
      emissiveIntensity: 0.2,
      tex: 'stone',
      ...GROUND_STEP_MAT,
    });
    dais.receiveShadow = true;
    dais.castShadow = false;

    const outerMat = new THREE.MeshBasicMaterial({
      color: 0x56f0d8,
      transparent: true,
      opacity: 0.78,
      side: THREE.FrontSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const outerRing = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.33, 24), outerMat);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.043 + FLOOR_ZFIGHT_CLEARANCE * 0.5;
    outerRing.renderOrder = 2;
    sGrp.add(outerRing);
    sealRings.push(outerRing);

    const innerMat = new THREE.MeshBasicMaterial({
      color: 0xffdc72,
      transparent: true,
      opacity: 0.7,
      side: THREE.FrontSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const innerRing = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.175, 16), innerMat);
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.044 + FLOOR_ZFIGHT_CLEARANCE * 0.7;
    innerRing.renderOrder = 2;
    sGrp.add(innerRing);
    sealRings.push(innerRing);

    const dirSign = facingSouth ? 1 : -1;
    for (const cz of [0.16 * dirSign, 0.28 * dirSign]) {
      for (const sgn of [-1, 1] as const) {
        const chev = mkMesh(gBox(0.022, 0.008, 0.1), 0x7efce8, sgn * 0.042, 0.045, cz, sGrp, 0x22caa8, {
          roughness: 0.25,
          emissiveIntensity: 0.9,
          tex: 'none',
          ...SURFACE_OVERLAY_MAT,
        });
        chev.rotation.y = sgn * dirSign * 0.62;
        chev.castShadow = false;
      }
    }

    for (const sgn of [-1, 1] as const) {
      const px = sgn * 0.42;
      mkMesh(gCyl(0.045, 0.056, 0.05, 6), 0x454d58, px, 0.055, 0, sGrp, 0, obsidianOpts);
      mkMesh(gCyl(0.026, 0.034, 0.2, 6), 0xa8b5ad, px, 0.175, 0, sGrp, 0, stoneOpts);
      const orb = mkMesh(gOcta(0.044, 0), 0x7dfce8, px, 0.32, 0, sGrp, 0x19b89e, {
        roughness: 0.15,
        emissiveIntensity: 0.95,
        tex: 'none',
      });
      orb.castShadow = false;
      sealOrbs.push({ mesh: orb, baseY: 0.32, phase: (facingSouth ? 0 : 1.7) + sgn * 0.8 });
    }
    return sGrp;
  };

  const mainLeapSeal = buildCloudStepSeal(group, true);
  mainLeapSeal.position.set(0, 0, 4.72);
  const yardLeapSeal = buildCloudStepSeal(yardGroup, false);
  yardLeapSeal.position.set(0, 0, -1.98);

  // Decorative floating jade-spirit stepping motes drifting softly in the open sky gap below floor level
  const gapGroup = grp(group, 0, 0, 0);
  const gapMotes: { mesh: THREE.Object3D; baseY: number; phase: number }[] = [];
  for (const [mx, my, mz, r, phase] of [
    [-0.55, -0.14, -0.22, 0.16, 0.4],
    [0.0, -0.18, 0.02, 0.2, 1.3],
    [0.58, -0.12, 0.24, 0.15, 2.2],
  ] as const) {
    const stoneChip = mkMesh(gDodeca(r, 0), 0x5c6b78, mx, my, mz, gapGroup, 0, obsidianOpts);
    stoneChip.scale.set(1.2, 0.45, 1.2);
    stoneChip.castShadow = false;
    const runeTop = mkMesh(gOcta(r * 0.32, 0), 0x78fae6, mx, my + 0.12, mz, gapGroup, 0x19b89e, {
      roughness: 0.18,
      emissiveIntensity: 0.9,
      tex: 'none',
    });
    runeTop.castShadow = false;
    gapMotes.push({ mesh: stoneChip, baseY: my, phase });
    gapMotes.push({ mesh: runeTop, baseY: my + 0.12, phase: phase + 0.6 });
  }

  batchStaticMeshes(yardGroup, {
    skip: [
      baguaOuterGroup,
      baguaInnerGroup,
      coreSealRing,
      underHalo,
      yardLeapSeal,
      ...floatingSwords.map((s) => s.grp),
      ...sealRings,
      ...sealOrbs.map((s) => s.mesh),
    ],
  });
  batchStaticMeshes(mainLeapSeal, {
    skip: [...sealRings, ...sealOrbs.map((s) => s.mesh)],
  });
  batchStaticMeshes(yardLeapSeal, {
    skip: [...sealRings, ...sealOrbs.map((s) => s.mesh)],
  });

  const handle: TrainingYardHandle = {
    group,
    yardCenterX,
    yardCenterZ,
    setPlacement: (southLeapZ: number, nextYardCenterZ: number) => {
      yardCenterZ = nextYardCenterZ;
      handle.yardCenterZ = nextYardCenterZ;
      yardGroup.position.z = nextYardCenterZ;
      mainLeapSeal.position.z = southLeapZ;
      gapGroup.position.z = (southLeapZ + (nextYardCenterZ - 1.98)) * 0.5;
    },
    update: (_dt: number, time: number) => {
      baguaOuterGroup.rotation.y = time * 0.18;
      baguaInnerGroup.rotation.y = -time * 0.32;
      coreSealRing.rotation.z = time * 0.45;
      underHalo.rotation.z = time * 0.24;
      for (let i = 0; i < floatingSwords.length; i++) {
        const sw = floatingSwords[i];
        sw.grp.position.y = sw.baseY + Math.sin(time * 1.9 + sw.phase) * 0.085;
        sw.grp.rotation.y = time * 0.45 + sw.phase;
        sw.halo.rotation.z = time * 1.6 * (i % 2 === 0 ? 1 : -1);
      }
      for (const sr of sealRings) {
        sr.rotation.z = time * 0.9;
      }
      for (const so of sealOrbs) {
        so.mesh.position.y = so.baseY + Math.sin(time * 2.8 + so.phase) * 0.032;
        so.mesh.rotation.y = time * 1.4;
      }
      for (const gm of gapMotes) {
        gm.mesh.position.y = gm.baseY + Math.sin(time * 2.1 + gm.phase) * 0.045;
        gm.mesh.rotation.y = time * 0.7 + gm.phase;
      }
    },
    setVisible: (vis: boolean) => {
      group.visible = vis;
    },
  };

  handle.setPlacement(4.72, yardCenterZ);
  return handle;
}




