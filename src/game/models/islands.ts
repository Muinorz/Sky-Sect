import * as THREE from 'three';
import { ZCOLS } from '../constants';
import { gBox, gCone, gCyl, gDodeca, gIco, gOcta, gTorus, grp, mkMesh, pbrMat } from '../materials';
import type { TileCoord } from '../../types/game';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(a: T[]): T => a[(Math.random() * a.length) | 0];

/**
 * Sky Sect main island tile:
 * - Overlapping 12-sided sculpted meadow turf discs (radius 0.72 -> zero pinholes, smooth organic curved island perimeter!)
 * - Layered earth & craggy rock cliff underside + draping cliffside emerald vines
 * - Subtle mossy flagstones, wildflowers, grass tufts & pebbles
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
  const h = rnd(0.95, 1.95);
  g.position.set(x, up ? rnd(-6, -3) : 0, z);
  scene.add(g);
  if (up) rising.push(g);

  const dist = Math.hypot(x, z);
  const meadowPalette = [0x6e9f48, 0x77a84f, 0x679642, 0x7eb056, 0x6c9b46];
  const grassCol = meadowPalette[Math.abs((i * 7 + j * 13) % meadowPalette.length)];
  const stepIdx = (((i % 3) + 3) % 3) * 3 + (((j % 3) + 3) % 3);
  const microStep = -0.024 + stepIdx * 0.003;
  const yaw = ((Math.abs(i * 11 + j * 5) % 6) / 6) * Math.PI * 0.5;

  // Crisp hexagonal low-poly meadow turf cap (top sits cleanly in [-0.024 .. 0])
  const topCap = mkMesh(
    gCyl(0.72, 0.67, 0.14, 6),
    grassCol,
    0,
    -0.07 + microStep,
    0,
    g,
    0,
    {
      roughness: 0.86,
      metalness: 0.02,
      tex: 'grass',
      texRepeat: 1.4,
    }
  );
  topCap.rotation.y = yaw;
  topCap.castShadow = false;

  // Rich earth stratum directly beneath turf
  const soilCol = (i + j) & 1 ? 0x6e543b : 0x634b34;
  const soil = mkMesh(
    gCyl(0.66, 0.52, 0.28, 6),
    soilCol,
    0,
    -0.27 + microStep,
    0,
    g,
    0,
    {
      roughness: 0.9,
      metalness: 0.02,
      tex: 'stone',
    }
  );
  soil.rotation.y = yaw + 0.3;
  soil.castShadow = false;

  // Faceted pentagonal cliff spire underneath
  const rockCol = (i * 3 + j) & 1 ? 0x7a654f : 0x6b5844;
  const skirtTopJitter = rnd(0.01, 0.05);
  const skirt = mkMesh(
    gCyl(0.56, 0.18, h, 5),
    rockCol,
    rnd(-0.04, 0.04),
    -0.38 - skirtTopJitter - h / 2,
    rnd(-0.04, 0.04),
    g,
    0,
    {
      roughness: 0.92,
      metalness: 0.03,
      flatShading: true,
      tex: 'stone',
    }
  );
  skirt.rotation.y = rnd(0, Math.PI * 2);
  skirt.castShadow = false;

  // Angular cliff rock outcrops & hanging vines strictly along outer underside rims (below turf y=0)
  if (dist > 3.2 && Math.random() < 0.45) {
    const outAngle = Math.atan2(z, x);
    const ox = Math.cos(outAngle) * rnd(0.32, 0.46);
    const oz = Math.sin(outAngle) * rnd(0.32, 0.46);
    const rkR = rnd(0.14, 0.21);
    const rkSy = rnd(0.85, 1.15);
    const rockChunk = mkMesh(
      gDodeca(rkR, 0),
      pick([0x786754, 0x6b5c4a, 0x857460]),
      ox,
      -0.44 - rkR * rkSy * 0.4,
      oz,
      g,
      0,
      { roughness: 0.92, flatShading: true, tex: 'stone' }
    );
    rockChunk.scale.set(rnd(0.85, 1.15), rkSy, rnd(0.85, 1.15));
    rockChunk.rotation.set(rnd(-0.25, 0.25), rnd(0, 3), rnd(-0.25, 0.25));
    rockChunk.castShadow = false;

    if (Math.random() < 0.45) {
      const vineLen = rnd(0.32, 0.72);
      const vine = mkMesh(
        gCyl(0.022, 0.008, vineLen, 4),
        pick([0x4a8c3f, 0x5c9e4c, 0x3e7a35]),
        ox * 1.12 + rnd(-0.06, 0.06),
        -0.18 - vineLen / 2,
        oz * 1.12 + rnd(-0.06, 0.06),
        g,
        0,
        { roughness: 0.85, tex: 'none' }
      );
      vine.rotation.z = rnd(-0.06, 0.06);
      vine.castShadow = false;
    }
  }

  // Faceted surface details (stepping flagstones, wildflowers, low-poly moss, flat pebbles) in a toggleable group
  const props = new THREE.Group();
  g.add(props);
  const mi = ((i % 3) + 3) % 3;
  const mj = ((j % 3) + 3) % 3;
  const onStreet = mi === 0 || mj === 0;
  const roll = Math.random();
  if (onStreet) {
    const stoneCols = [0xc4bba6, 0xb6ad98, 0xcfc6b2];
    if (mi === 0 && mj === 0) {
      // Crossroads intersection plaza slab
      const hub = mkMesh(
        gCyl(0.24, 0.26, 0.014, 8),
        0xcbc2ae,
        0,
        0.006,
        0,
        props,
        0,
        { roughness: 0.88, tex: 'stone' }
      );
      hub.castShadow = false;
      for (const [sx, sz] of [
        [0.32, 0],
        [-0.32, 0],
        [0, 0.32],
        [0, -0.32],
      ]) {
        const arm = mkMesh(gBox(0.18, 0.012, 0.18), pick(stoneCols), sx, 0.002, sz, props, 0, { roughness: 0.9, tex: 'stone' });
        arm.castShadow = false;
      }
    } else {
      // Linear walkway stepping stones along the street axis
      for (let s = -1; s <= 1; s++) {
        const px = mi === 0 ? (s & 1) * 0.04 : s * 0.3;
        const pz = mj === 0 ? (s & 1) * 0.04 : s * 0.3;
        const st = mkMesh(
          gBox(mi === 0 ? 0.3 : 0.24, 0.012, mj === 0 ? 0.3 : 0.24),
          pick(stoneCols),
          px,
          0.004 + (s + 1) * 0.0025,
          pz,
          props,
          0,
          { roughness: 0.9, tex: 'stone' }
        );
        st.rotation.y = (s * 0.08) + ((i + j) & 1 ? 0.04 : -0.04);
        st.castShadow = false;
      }
    }
  } else if (roll < 0.42) {
    const px = rnd(-0.32, 0.32);
    const pz = rnd(-0.32, 0.32);
    if (roll < 0.16) {
      const stem = mkMesh(gCyl(0.008, 0.01, rnd(0.032, 0.05), 4), 0x3f9648, px, 0.018, pz, props, 0, { tex: 'none' });
      stem.rotation.z = rnd(-0.18, 0.18);
      stem.castShadow = false;
      const pet = mkMesh(
        gOcta(rnd(0.024, 0.036), 0),
        pick([0xffe07a, 0xf6a8bf, 0xfaf6ec, 0xb8e6ff]),
        px,
        0.042,
        pz,
        props,
        0x221a10,
        { tex: 'none' }
      );
      pet.scale.set(rnd(0.9, 1.2), 0.55, rnd(0.9, 1.2));
      pet.castShadow = false;
    } else if (roll < 0.30) {
      const r = rnd(0.055, 0.105);
      const moss = mkMesh(
        gIco(r, 0),
        pick([0x5a9e48, 0x69af54, 0x4b8c3f]),
        px,
        r * 0.18,
        pz,
        props,
        0,
        { roughness: 0.88, tex: 'grass' }
      );
      moss.scale.set(rnd(1.0, 1.4), 0.3, rnd(0.9, 1.3));
      moss.rotation.y = rnd(0, Math.PI);
      moss.castShadow = false;
    } else {
      const r = rnd(0.036, 0.068);
      const peb = mkMesh(
        gDodeca(r, 0),
        pick([0x8e877a, 0x7c766a]),
        px,
        r * 0.22,
        pz,
        props,
        0,
        { roughness: 0.92, flatShading: true, tex: 'stone' }
      );
      peb.scale.set(rnd(0.9, 1.3), 0.32, rnd(0.8, 1.15));
      peb.rotation.set(rnd(-0.12, 0.12), rnd(0, 3), rnd(-0.12, 0.12));
      peb.castShadow = false;
    }
  }

  return { i, j, x, z, props };
}

export function buildIslandCore(scene: THREE.Scene) {
  // Sculpted craggy floating mountain root beneath the Sky Sect (replaces single smooth cone)
  const coneGroup = new THREE.Group();
  coneGroup.position.set(0, -0.45, 0);
  scene.add(coneGroup);

  const rockMatOpts = { roughness: 0.92, metalness: 0.04, flatShading: true, tex: 'stone' as const };

  // Upper rocky collar terrace hugging the tile loam layer
  const upperCollar = mkMesh(gCyl(4.3, 3.65, 1.25, 8, true), 0x755d45, 0, -0.62, 0, coneGroup, 0, rockMatOpts);
  upperCollar.castShadow = false;

  // Clustered faceted stone spires forming an irregular craggy floating peak upside-down
  const coreSpires: [number, number, number, number, number, number][] = [
    [0, -2.75, 0, 2.35, 5.4, 0x6f5740],
    [1.35, -1.9, 0.95, 1.55, 3.8, 0x7a6148],
    [-1.4, -2.05, 0.8, 1.5, 4.0, 0x66503b],
    [0.85, -1.95, -1.45, 1.45, 3.9, 0x6d5640],
    [-1.15, -1.85, -1.25, 1.6, 3.7, 0x775e46],
    [0.2, -3.55, 0.15, 1.15, 3.6, 0x5c4734],
  ];
  for (const [cx, cy, cz, cr, ch, col] of coreSpires) {
    const sp = mkMesh(gCone(cr, ch, 5, true), col, cx, cy, cz, coneGroup, 0, rockMatOpts);
    sp.rotation.x = Math.PI + rnd(-0.06, 0.06);
    sp.rotation.y = rnd(0, Math.PI * 2);
    sp.rotation.z = rnd(-0.06, 0.06);
    sp.castShadow = false;
  }

  // Faceted rock buttresses & glowing spirit-vein shards embedded in cliff ribs
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2 + rnd(-0.1, 0.1);
    const rad = 2.4 + (k % 3) * 0.65;
    const sh = 1.9 + (k % 4) * 0.58;
    const spur = mkMesh(
      gCone(0.82 + (k % 3) * 0.22, sh, 5, true),
      pick([0x765e46, 0x69523c, 0x826950]),
      Math.cos(a) * rad,
      -sh / 2 + rnd(-0.05, 0.05),
      Math.sin(a) * rad,
      coneGroup,
      0,
      rockMatOpts
    );
    spur.rotation.x = Math.PI + rnd(-0.08, 0.08);
    spur.rotation.y = rnd(0, Math.PI);
    spur.castShadow = false;

    if (k % 4 === 0) {
      const bR = rnd(0.32, 0.46);
      const boulder = mkMesh(
        gDodeca(bR, 0),
        0x705a44,
        Math.cos(a + 0.14) * (rad + 0.45),
        rnd(-1.65, -1.15),
        Math.sin(a + 0.14) * (rad + 0.45),
        coneGroup,
        0,
        rockMatOpts
      );
      boulder.scale.set(1.05, 1.15, 1.0);
      boulder.castShadow = false;
    }
  }

  // Floating spirit crystal cluster + orbiting mossy sky-islets beneath the core
  const spire = new THREE.Group();
  scene.add(spire);
  const crystals: [number, number, number, number, number][] = [
    [0, -5.85, 0, 2.05, 0.54],
    [0.54, -5.28, 0.24, 1.04, 0.25],
    [-0.48, -5.34, -0.22, 0.96, 0.23],
    [0.2, -5.12, -0.46, 0.8, 0.19],
    [-0.22, -5.1, 0.42, 0.76, 0.18],
  ];
  for (const [x, y, z, h, r] of crystals) {
    const c = mkMesh(gCone(r, h, 5), 0x6ee6ff, x, y, z, spire, 0x1a82a6, {
      roughness: 0.14,
      metalness: 0.25,
      emissiveIntensity: 0.9,
      clearcoat: 0.85,
      tex: 'none',
    });
    c.rotation.x = Math.PI;
    c.castShadow = false;
  }

  // Scenic satellite floating mossy islets with low-poly pines & stone lanterns
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + 0.42;
    const rad = 5.4 + (k % 2) * 1.15;
    const yy = -1.65 - (k % 3) * 0.55;
    const ix = Math.cos(a) * rad;
    const iz = Math.sin(a) * rad;
    const islet = grp(spire, ix, yy, iz);

    const crag = mkMesh(gCone(0.48 + (k % 3) * 0.1, 1.25 + (k % 2) * 0.4, 5), 0x745d46, 0, -0.35, 0, islet, 0, rockMatOpts);
    crag.rotation.x = Math.PI;
    crag.castShadow = false;

    const turf = mkMesh(gCyl(0.46 + (k % 3) * 0.08, 0.4, 0.14, 6), 0x6a9b47, 0, 0.3, 0, islet, 0, {
      roughness: 0.86,
      tex: 'grass',
    });
    turf.castShadow = false;

    if (k % 2 === 0) {
      // Miniature low-poly pine
      const trunk = mkMesh(gCyl(0.03, 0.048, 0.32, 5), 0x563922, -0.06, 0.5, 0.04, islet, 0, { tex: 'wood' });
      trunk.rotation.z = 0.08;
      trunk.castShadow = false;
      const crown1 = mkMesh(gCone(0.24, 0.3, 5), 0x3b7a44, -0.08, 0.7, 0.04, islet, 0, { tex: 'grass' });
      crown1.castShadow = false;
      const crown2 = mkMesh(gCone(0.18, 0.26, 5), 0x489152, -0.08, 0.86, 0.04, islet, 0, { tex: 'grass' });
      crown2.castShadow = false;
    } else {
      // Tiny angular stone lantern
      mkMesh(gBox(0.08, 0.14, 0.08), 0xa89f8c, 0.05, 0.42, 0, islet, 0, { tex: 'stone' }).castShadow = false;
      mkMesh(gOcta(0.036, 0), 0xffcf6e, 0.05, 0.52, 0, islet, 0xff9a20, { tex: 'none' }).castShadow = false;
      mkMesh(gCone(0.08, 0.06, 4), 0x5c5346, 0.05, 0.57, 0, islet, 0, { tex: 'stone' }).castShadow = false;
    }
  }

  // Distant multi-peaked misty floating low-poly Xianxia mountains framing the horizon
  const peakCoords: [number, number, number, number, number][] = [
    [-21, -7.5, -5, 11.5, 4.2],
    [22, -8.0, -4, 12.5, 4.4],
    [-24, -6.2, -19, 13.0, 4.6],
    [24, -6.5, -20, 12.0, 4.3],
    [-19, -9.2, 13, 9.5, 3.6],
    [20, -8.8, 12, 10.2, 3.8],
    [-15, -7.8, -36, 11.0, 4.0],
    [16, -7.2, -35, 11.8, 4.1],
  ];
  for (const [px, py, pz, ph, pr] of peakCoords) {
    const pk = grp(scene, px, py, pz);
    const body = mkMesh(gCone(pr, ph, 5), 0x70848c, 0, ph * 0.2, 0, pk, 0, {
      roughness: 0.92,
      flatShading: true,
      tex: 'stone',
    });
    body.castShadow = false;
    body.receiveShadow = false;

    const twin = mkMesh(gCone(pr * 0.65, ph * 0.72, 5), 0x7c9098, pr * 0.52, ph * 0.08, pr * 0.25, pk, 0, {
      roughness: 0.92,
      flatShading: true,
      tex: 'stone',
    });
    twin.castShadow = false;

    const root = mkMesh(gCone(pr * 0.96, ph * 0.58, 5), 0x5e6d75, 0, -ph * 0.55, 0, pk, 0, {
      roughness: 0.94,
      flatShading: true,
      tex: 'stone',
    });
    root.rotation.x = Math.PI;
    root.castShadow = false;

    const foliage = mkMesh(gIco(pr * 0.26, 0), 0x457458, pr * 0.12, ph * 0.48, 0, pk, 0, { tex: 'grass' });
    foliage.scale.set(1.3, 0.55, 1.1);
    foliage.castShadow = false;
  }

  // Crisp faceted low-poly sky clouds drifting around & beneath the islands
  const clouds: THREE.Group[] = [];
  for (let i = 0; i < 16; i++) {
    const g = new THREE.Group();
    const puffs = 5 + (i % 3);
    for (let k = 0; k < puffs; k++) {
      const m = mkMesh(
        gIco(rnd(0.65, 1.25), 0),
        0xfdfbf6,
        (k - puffs / 2) * rnd(0.55, 0.8),
        rnd(-0.08, 0.28),
        rnd(-0.48, 0.48),
        g,
        0x929ea8,
        { roughness: 0.95, metalness: 0, emissiveIntensity: 0.3, flatShading: true, tex: 'none' }
      );
      m.scale.set(rnd(1.0, 1.35), rnd(0.45, 0.62), rnd(0.9, 1.2));
      m.rotation.set(rnd(0, 0.3), rnd(0, Math.PI), rnd(0, 0.3));
      m.castShadow = false;
      m.receiveShadow = false;
    }
    g.position.set(rnd(-24, 24), rnd(-8.4, -3.2), rnd(-30, 16));
    scene.add(g);
    clouds.push(g);
  }

  return { coneGroup, spire, clouds };
}

export function buildFountainAndRiver(scene: THREE.Scene, FX: number, FZ: number) {
  // Ancient mossy carved octagonal limestone spirit fountain (weathered & chipped to match ruined structures)
  mkMesh(gCyl(0.62, 0.66, 0.08, 8), 0x7c7462, FX, 0.025, FZ, scene, 0, {
    roughness: 0.9,
    metalness: 0.04,
    tex: 'stone',
  });
  mkMesh(gCyl(0.51, 0.55, 0.065, 8), 0x9c9480, FX, 0.082, FZ, scene, 0, {
    roughness: 0.88,
    metalness: 0.04,
    tex: 'stone',
  });
  const wCols = [0x8c8474, 0x766e60, 0x615a4f];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
    const px = FX + Math.cos(a) * 0.48;
    const pz = FZ + Math.sin(a) * 0.48;
    const isBroken = k === 1 || k === 4 || k === 6;
    const postH = isBroken ? 0.055 : 0.11;
    const post = mkMesh(
      gCyl(0.024, 0.028, postH, 6),
      isBroken ? pick(wCols) : 0xb3a994,
      px,
      0.068 + postH * 0.5,
      pz,
      scene,
      0,
      { roughness: 0.9, tex: 'stone' }
    );
    post.rotation.z = rnd(-0.09, 0.09);
    post.rotation.x = rnd(-0.07, 0.07);
    if (!isBroken) {
      mkMesh(gOcta(0.026, 0), 0x9b927f, px, 0.184, pz, scene, 0, { tex: 'stone' });
    } else {
      // Fallen rubble shard & creeping moss patch beside broken balustrade post
      const shard = mkMesh(gDodeca(0.026, 0), pick(wCols), FX + Math.cos(a) * 0.56, 0.036, FZ + Math.sin(a) * 0.56, scene, 0, {
        roughness: 0.92,
        flatShading: true,
        tex: 'stone',
      });
      shard.scale.set(1.2, 0.65, 0.95);
      shard.rotation.set(0.3, k, 0.2);
      const moss = mkMesh(gIco(0.042, 0), pick([0x3d7236, 0x4b8540]), FX + Math.cos(a) * 0.53, 0.072, FZ + Math.sin(a) * 0.53, scene, 0, {
        roughness: 0.92,
        tex: 'none',
      });
      moss.scale.set(1.2, 0.45, 1.1);
    }
  }

  const pool = mkMesh(gCyl(0.42, 0.42, 0.03, 8), 0x3ac0ff, FX, 0.106, FZ, scene, 0x0d6890, {
    roughness: 0.1,
    metalness: 0.22,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.9,
    tex: 'none',
  });
  pool.castShadow = false;
  pool.renderOrder = 1;

  // Low-poly lily pads & geometric lotus flowers
  for (const [lx, lz, sc] of [
    [0.2, 0.16, 1],
    [-0.18, -0.15, 0.82],
  ]) {
    const pad = mkMesh(gCyl(0.09 * sc, 0.09 * sc, 0.01, 6), 0x3ea855, FX + lx, 0.134, FZ + lz, scene, 0, {
      tex: 'none',
    });
    pad.castShadow = false;
    const lotus = mkMesh(gOcta(0.04 * sc, 0), 0xffb5cb, FX + lx, 0.155, FZ + lz, scene, 0x662238, {
      tex: 'none',
    });
    lotus.scale.y = 0.68;
    lotus.castShadow = false;
  }

  mkMesh(gCyl(0.11, 0.15, 0.14, 8), 0xb7ae9b, FX, 0.15, FZ, scene, 0, { tex: 'stone' });
  const crystal = mkMesh(
    gOcta(0.19, 0),
    0x82eeff,
    FX,
    0.4,
    FZ,
    scene,
    0x2094be,
    { roughness: 0.1, metalness: 0.3, clearcoat: 0.9, emissiveIntensity: 0.95, tex: 'none' }
  );
  const ring = mkMesh(
    gTorus(0.3, 0.018, 4, 8),
    0x8e7444,
    FX,
    0.26,
    FZ,
    scene,
    0x553d10,
    { roughness: 0.3, metalness: 0.8, tex: 'none' }
  );
  ring.rotation.x = Math.PI / 2;

  const str = mkMesh(
    gBox(1.75, 0.03, 0.36),
    0x3ec6ff,
    FX - 0.9,
    0.026,
    FZ,
    scene,
    0x0c5b80,
    {
      roughness: 0.12,
      metalness: 0.2,
      clearcoat: 0.85,
      transparent: true,
      opacity: 0.88,
      tex: 'none',
    }
  );
  str.receiveShadow = true;
  str.castShadow = false;
  str.renderOrder = 1;

  // Angular low-poly stones bordering the spirit stream
  for (const s of [-1, 1]) {
    for (let k = 0; k < 7; k++) {
      const bx = FX - 0.16 - k * 0.29 + rnd(-0.04, 0.04);
      const bank = mkMesh(
        gDodeca(rnd(0.065, 0.115), 0),
        pick([0x8b8476, 0x7a7365, 0x627854]),
        bx,
        0.022,
        FZ + s * (0.2 + rnd(-0.02, 0.03)),
        scene,
        0,
        { roughness: 0.88, flatShading: true, tex: 'stone' }
      );
      bank.scale.set(rnd(1.2, 1.7), 0.5, rnd(0.75, 1.05));
      bank.castShadow = false;
    }
  }

  // Multi-layered waterfall ribbon + geometric splash prisms
  const fall = mkMesh(
    gBox(0.07, 1.75, 0.36),
    0x82dcff,
    FX - 1.8,
    -0.82,
    FZ,
    scene,
    0x1b7496,
    { roughness: 0.16, metalness: 0.12, transparent: true, opacity: 0.86, tex: 'none' }
  );
  fall.castShadow = false;
  fall.renderOrder = 2;

  const drops: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const d = mkMesh(
      gOcta(rnd(0.045, 0.08), 0),
      0xf4fcff,
      FX - 1.85,
      -i * 0.18,
      FZ + rnd(-0.14, 0.14),
      scene,
      0x5599bb,
      { roughness: 0.2, metalness: 0.05, tex: 'none' }
    );
    d.castShadow = false;
    drops.push(d);
  }

  return { str, fall, drops, crystal, ring };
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
  mist: THREE.Group;
  puffs: MistPuff[];
  coreMats: THREE.MeshStandardMaterial[];
  mistAmt: number;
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
 * - Spacious sculpted floating plateaus per tier (radius ~5.6) connected by floating stone causeways
 * - Unreached tiers (zi >= unlockedCount) are enveloped under swirling multi-layer 3D mist clouds
 * - Endless northern sea of horizon mist shifts dynamically ahead of the frontier so progression never ends in empty void
 */
export function createMonsterArchipelago(scene: THREE.Scene): MonsterIslandHandle {
  const root = grp(scene, 0, 0, 0) as THREE.Group & { au?: THREE.Mesh };
  const colliders: IslandCollider[] = [];
  const zones: MonsterZoneVisual[] = [];

  const plateauTiles: [number, number][] = [];
  for (let i = -5; i <= 5; i++) {
    for (let j = -5; j <= 5; j++) {
      if (Math.hypot(i, j) <= 5.45) plateauTiles.push([i, j]);
    }
  }

  // Shared geometries & materials for software-WebGL efficiency
  const topGeo = gCyl(0.72, 0.66, 0.16, 6);
  const midGeo = gCyl(0.66, 0.52, 0.34, 6);
  const dirtGeo = gCyl(0.56, 0.2, 1.0, 5);
  const topBaseMat = pbrMat(0xffffff, 0, { roughness: 0.85, metalness: 0.04, flatShading: true, tex: 'grass', texRepeat: 1.3 });
  const midBaseMat = pbrMat(0xffffff, 0, { roughness: 0.9, metalness: 0.03, flatShading: true, tex: 'stone' });
  const dirtBaseMat = pbrMat(0xffffff, 0, { roughness: 0.92, metalness: 0.04, flatShading: true, tex: 'stone' });
  const abyssRockOpts = { roughness: 0.92, metalness: 0.04, flatShading: true, tex: 'stone' as const };

  // Endless northern sea of billowing mist clouds beyond the frontier
  const horizonGroup = grp(root, 0, 0, -52);
  const horizonPuffs: MistPuff[] = [];
  const horizonMat = pbrMat(0xd0e0ec, 0x7b96ad, {
    roughness: 0.96,
    metalness: 0,
    emissiveIntensity: 0.42,
    flatShading: true,
    tex: 'none',
  });
  const horizonWispMat = pbrMat(0xe6eff6, 0x9ab4c8, {
    roughness: 0.96,
    metalness: 0,
    emissiveIntensity: 0.46,
    flatShading: true,
    transparent: true,
    opacity: 0.64,
    depthWrite: false,
    tex: 'none',
  });
  for (let h = 0; h < 34; h++) {
    const row = Math.floor(h / 7);
    const col = h % 7;
    const bx = (col - 3) * 9.5 + (row & 1 ? 4.4 : 0) + rnd(-1.8, 1.8);
    const bz = -row * 8.5 + rnd(-2.0, 2.0);
    const by = -0.2 + row * 0.45 + rnd(-0.6, 1.1);
    const rad = rnd(3.2, 5.4);
    const isWisp = h % 3 === 0;
    const mesh = new THREE.Mesh(gIco(rad, 0), isWisp ? horizonWispMat : horizonMat);
    mesh.position.set(bx, by, bz);
    const sx = rnd(1.45, 2.25);
    const sy = rnd(0.42, 0.72);
    const sz = rnd(1.25, 1.85);
    mesh.scale.set(sx, sy, sz);
    mesh.rotation.set(rnd(-0.1, 0.1), rnd(0, Math.PI), rnd(-0.1, 0.1));
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    if (isWisp) mesh.renderOrder = 10 + h;
    horizonGroup.add(mesh);
    horizonPuffs.push({
      mesh,
      bx,
      by,
      bz,
      phase: rnd(0, Math.PI * 2),
      spd: rnd(0.28, 0.55),
      ampX: rnd(0.6, 1.4),
      ampY: rnd(0.14, 0.34),
      sx,
      sy,
      sz,
    });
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
      const edgeMix = Math.max(0, Math.min(1, (dist - 3.0) / 2.5));
      const toneJitter = 0.91 + ((Math.abs(i * 11 + j * 17 + zi * 5) % 7) / 6) * 0.14;
      cTmp.copy(zCol).lerp(rimTint, edgeMix * 0.55).multiplyScalar(toneJitter);
      cMidTmp.copy(cTmp).lerp(darkEarth, 0.68);

      const h = 1.05 + (((Math.abs(i * 13 + j * 7 + zi * 3) % 10) / 9) * 1.35);
      const stepIdx = (((i % 3) + 3) % 3) * 3 + (((j % 3) + 3) % 3);
      const topStep = -0.024 + stepIdx * 0.003;
      q4.setFromAxisAngle(yAxis, ((Math.abs(i * 5 + j * 9) % 6) / 6) * 0.42);
      sVec.set(1, 1, 1);
      pVec.set(i, cy - 0.08 + topStep, j);
      m4.compose(pVec, q4, sVec);
      top.setMatrixAt(k, m4);
      top.setColorAt(k, cTmp);

      pVec.set(i, cy - 0.32 + topStep, j);
      m4.compose(pVec, q4, sVec);
      mid.setMatrixAt(k, m4);
      mid.setColorAt(k, cMidTmp);

      q4.setFromAxisAngle(yAxis, ((i * 19 + j * 23) & 7) * 0.78);
      sVec.set(1, h, 1);
      pVec.set(i, cy - 0.46 - h / 2, j);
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

    // Sculpted basalt cliff collar & deep jagged abyssal spires beneath each plateau
    const collar = mkMesh(gCyl(5.55, 4.45, 1.45, 8, true), 0x624e3d, 0, cy - 1.05, 0, plateau, 0, abyssRockOpts);
    collar.castShadow = false;

    const spireSpecs: [number, number, number, number, number, number][] = [
      [0, cy - 4.4, 0, 3.35, 7.6, 0x564334],
      [1.8, cy - 3.3, 1.5, 2.05, 5.4, 0x634e3d],
      [-1.9, cy - 3.5, 1.3, 2.0, 5.7, 0x503e30],
      [1.4, cy - 3.4, -1.8, 1.95, 5.2, 0x5c4938],
      [-1.7, cy - 3.2, -1.6, 2.1, 5.1, 0x544233],
    ];
    for (const [sx, sy, sz, sr, sh, col] of spireSpecs) {
      const sp = mkMesh(gCone(sr, sh, 5, true), col, sx, sy, sz, plateau, 0, abyssRockOpts);
      sp.rotation.x = Math.PI + rnd(-0.04, 0.04);
      sp.rotation.y = rnd(0, Math.PI * 2);
      sp.castShadow = false;
    }

    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2 + 0.15;
      const rad = 3.7 + (k % 3) * 0.55;
      const sh = 2.1 + (k % 3) * 0.75;
      const rib = mkMesh(
        gCone(1.0 + (k % 2) * 0.28, sh, 5, true),
        k & 1 ? 0x594636 : 0x675240,
        Math.cos(a) * rad,
        cy - 0.55 - sh / 2,
        Math.sin(a) * rad,
        plateau,
        0,
        abyssRockOpts
      );
      rib.rotation.x = Math.PI;
      rib.rotation.y = a;
      rib.castShadow = false;
    }

    // Glowing Demon Core Crystal suspended beneath the plateau spire
    const coreCrystal = mkMesh(
      gCone(0.82, 2.1, 5),
      zoneColor,
      0,
      cy - 8.6,
      0,
      plateau,
      zoneColor,
      { roughness: 0.16, metalness: 0.3, clearcoat: 0.8, emissiveIntensity: 0.65, tex: 'none' }
    );
    coreCrystal.rotation.x = Math.PI;
    coreCrystal.castShadow = false;

    // Subtle carved martial arena ring on plateau floor
    const arenaRing = mkMesh(
      gTorus(4.78, 0.055, 4, 16),
      0x5a5146,
      0,
      cy + 0.015,
      0,
      plateau,
      zoneColor,
      { roughness: 0.72, emissiveIntensity: 0.22, tex: 'stone' }
    );
    arenaRing.rotation.x = Math.PI / 2;
    arenaRing.castShadow = false;
    arenaRing.receiveShadow = true;

    // Zone-themed shrines & ancient pillars around the outer rim (r ~ 4.4, clear of battle arena center)
    const themeIdx = zi % 4;
    const shrineAngles = [0.65, 2.55, -1.85];
    shrineAngles.forEach((ang, sIdx) => {
      const ox = Math.cos(ang) * 4.45;
      const oz = Math.sin(ang) * 4.45;
      if (sIdx === 0) {
        colliders.push({ x: cx + ox, z: cz + oz, r: 0.6 });
        const pil = grp(plateau, ox, cy, oz);
        mkMesh(gBox(0.76, 0.16, 0.76), 0x625d56, 0, 0.08, 0, pil, 0, { tex: 'stone' });
        mkMesh(gBox(0.56, 0.09, 0.56), 0x4f4941, 0.03, 0.18, -0.02, pil, 0, { tex: 'stone' }).rotation.y = 0.08;
        // Cracked rubble & moss tufts around shrine pedestal
        for (let r = 0; r < 4; r++) {
          const ra = r * 1.65 + 0.3;
          const rb = mkMesh(
            gDodeca(0.085 + (r % 2) * 0.035, 0),
            r & 1 ? 0x4b463f : 0x665e54,
            Math.cos(ra) * 0.42,
            0.05,
            Math.sin(ra) * 0.42,
            pil,
            0,
            { flatShading: true, tex: 'stone' }
          );
          rb.scale.set(1.2, 0.55, 0.95);
          rb.rotation.set(0.2 * r, ra, 0.15);
        }
        const moss = mkMesh(gIco(0.11, 0), 0x3b5834, -0.3, 0.16, 0.24, pil, 0, { tex: 'none' });
        moss.scale.set(1.3, 0.4, 1.1);
        mkMesh(gCyl(0.055, 0.075, 0.36, 6), 0x3b3b42, -0.48, 0.18, 0, pil, 0, { tex: 'none' });
        mkMesh(gOcta(0.07, 0), zoneColor, -0.48, 0.44, 0, pil, zoneColor, { tex: 'none' });
        if (themeIdx === 0) {
          mkMesh(gCone(0.28, 0.98, 5), 0xc4f2ff, 0, 0.64, 0, pil, 0x3a9ec0, { roughness: 0.18, clearcoat: 0.8, tex: 'none' });
        } else if (themeIdx === 1) {
          for (const s of [-1, 1]) mkMesh(gBox(0.14, 0.74, 0.16), 0x546858, s * 0.22, 0.52, 0, pil, 0, { tex: 'stone' });
          const lintel = mkMesh(gBox(0.68, 0.14, 0.22), 0x627466, 0, 0.93, 0, pil, 0, { tex: 'stone' });
          lintel.rotation.z = -0.07;
          mkMesh(gOcta(0.12, 0), zoneColor, 0, 0.65, 0, pil, zoneColor, { tex: 'none' });
        } else if (themeIdx === 2) {
          mkMesh(gCone(0.32, 1.15, 5), 0x2c2026, 0, 0.7, 0, pil, 0, { flatShading: true, tex: 'stone' });
          mkMesh(gOcta(0.18, 0), zoneColor, 0, 1.32, 0, pil, zoneColor, { tex: 'none' });
        } else {
          mkMesh(gBox(0.38, 1.08, 0.38), 0x351a4c, 0, 0.7, 0, pil, 0x200a35, { tex: 'stone' });
          mkMesh(gCone(0.24, 0.54, 4), zoneColor, 0, 1.46, 0, pil, zoneColor, { roughness: 0.2, metalness: 0.3, tex: 'none' });
          const halo = mkMesh(gTorus(0.38, 0.025, 4, 8), 0xffd23a, 0, 1.28, 0, pil, 0xaa8000, { tex: 'none' });
          halo.rotation.x = Math.PI / 2;
        }
      } else {
        colliders.push({ x: cx + ox, z: cz + oz, r: 0.46 });
        const ruin = grp(plateau, ox, cy, oz);
        // Cracked multi-step pedestal
        mkMesh(gBox(0.58, 0.12, 0.58), 0x524c44, 0, 0.06, 0, ruin, 0, { tex: 'stone' });
        mkMesh(gBox(0.42, 0.08, 0.38), 0x615a50, -0.03, 0.15, 0.02, ruin, 0, { tex: 'stone' }).rotation.y = 0.14;
        // Fractured lower & upper shifted column drums with jagged broken top
        const colBase = mkMesh(gCyl(0.16, 0.18, 0.46, 6), 0x666057, 0, 0.4, 0, ruin, 0, { tex: 'stone' });
        colBase.rotation.z = sIdx === 1 ? 0.05 : -0.06;
        const colTop = mkMesh(gCyl(0.11, 0.15, 0.36 + sIdx * 0.14, 6), 0x5c564e, 0.02, 0.78 + sIdx * 0.06, -0.01, ruin, 0, { tex: 'stone' });
        colTop.rotation.set(0.08, 0.3, sIdx === 1 ? -0.14 : 0.12);
        const capChip = mkMesh(gDodeca(0.11, 0), 0x6e685e, 0.03, 0.98 + sIdx * 0.12, 0, ruin, 0, { flatShading: true, tex: 'stone' });
        capChip.scale.set(1.1, 0.7, 0.9);
        // Fallen broken column drum & cracked stone slab on ground
        const fallenDrum = mkMesh(gCyl(0.12, 0.13, 0.34, 6), 0x58524a, 0.34, 0.11, 0.24, ruin, 0, { tex: 'stone' });
        fallenDrum.rotation.set(Math.PI * 0.46, 0.4, 0.52);
        const fallenSlab = mkMesh(gBox(0.24, 0.07, 0.16), 0x4b463e, -0.32, 0.04, 0.22, ruin, 0, { tex: 'stone' });
        fallenSlab.rotation.set(0.16, -0.5, 0.22);
        // Moss cushions & glowing fissure crystal peeking from broken stone
        const mossPatch = mkMesh(gIco(0.1, 0), 0x3b5834, -0.18, 0.14, -0.16, ruin, 0, { tex: 'none' });
        mossPatch.scale.set(1.3, 0.45, 1.1);
        mkMesh(gOcta(0.11, 0), zoneColor, 0.02, 1.18 + sIdx * 0.12, 0, ruin, zoneColor, { tex: 'none' });
      }
    });

    // Floating stepping-stone sky causeway connecting previous plateau (or Sky Sect on zi=0)
    const fromP = prevCenter || [0, 0.1, -9.2];
    const vx = fromP[0] - cx;
    const vy = fromP[1] - cy;
    const vz = fromP[2] - cz;
    const dist = Math.hypot(vx, vz) || 1;
    const ux = vx / dist;
    const uz = vz / dist;
    const startEdge = 5.4;
    const endEdge = prevCenter ? 5.4 : 0.6;
    const span = Math.max(2.0, dist - startEdge - endEdge);
    const steps = Math.max(3, Math.floor(span / 1.8));
    for (let s = 1; s <= steps; s++) {
      const f = s / (steps + 1);
      const dAlong = startEdge + span * f;
      const sideSway = Math.sin(s * 1.4 + zi) * 0.35;
      const sx = ux * dAlong - uz * sideSway;
      const sz = uz * dAlong + ux * sideSway;
      const sy = cy + vy * ((dAlong) / dist) - 0.1 + Math.sin(s * 1.1) * 0.08;
      const stone = grp(plateau, sx, sy, sz);
      const stTop = mkMesh(gCyl(0.54, 0.44, 0.16, 6), 0x6c655c, 0, 0, 0, stone, 0, { tex: 'stone' });
      stTop.rotation.y = s * 0.5;
      const stRoot = mkMesh(gCone(0.46, 0.85, 5), 0x4f4034, 0, -0.48, 0, stone, 0, abyssRockOpts);
      stRoot.rotation.x = Math.PI;
      if (s % 2 === 1) {
        mkMesh(gOcta(0.08, 0), zoneColor, 0.32, 0.22, 0, stone, zoneColor, { tex: 'none' });
      }
    }

    plateau.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = false;
        o.receiveShadow = true;
      }
    });

    // Dense 3D Low-Poly Mist Veil covering this plateau until unlocked
    const mist = grp(root, cx, cy, cz);
    const puffs: MistPuff[] = [];
    const coreMistMat = pbrMat(0xd4e2ec, 0x7b95ab, {
      roughness: 0.96,
      metalness: 0,
      emissiveIntensity: 0.45,
      flatShading: true,
      tex: 'none',
      unique: true,
    });
    const wispMistMat = pbrMat(0xeef6fc, 0x9cb8cc, {
      roughness: 0.95,
      metalness: 0,
      emissiveIntensity: 0.52,
      flatShading: true,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      tex: 'none',
      unique: true,
    });

    // Inner dense mist canopy hiding the plateau & monsters completely
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2 + (k % 2) * 0.2;
      const r = k < 4 ? k * 0.65 : k < 10 ? 2.8 + (k % 3) * 0.55 : 4.7 + (k % 2) * 0.7;
      const bx = Math.cos(a) * r;
      const bz = Math.sin(a) * r;
      const by = k < 4 ? 1.35 + (k % 2) * 0.45 : k < 10 ? 0.95 + (k % 3) * 0.35 : 0.45 + (k % 2) * 0.35;
      const rad = k < 4 ? 2.55 : k < 10 ? 2.15 : 1.75;
      const mesh = new THREE.Mesh(gIco(rad, 0), coreMistMat);
      mesh.position.set(bx, by, bz);
      const sx = rnd(1.15, 1.55);
      const sy = rnd(0.55, 0.82);
      const sz = rnd(1.15, 1.5);
      mesh.scale.set(sx, sy, sz);
      mesh.rotation.set(rnd(-0.15, 0.15), rnd(0, Math.PI), rnd(-0.15, 0.15));
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.renderOrder = 20 + k;
      mist.add(mesh);
      puffs.push({
        mesh,
        bx,
        by,
        bz,
        phase: k * 0.85,
        spd: rnd(0.45, 0.85),
        ampX: rnd(0.25, 0.55),
        ampY: rnd(0.08, 0.2),
        sx,
        sy,
        sz,
      });
    }
    // Outer swirling translucent mist wisps
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + 0.35;
      const r = 5.1 + (k % 2) * 1.1;
      const bx = Math.cos(a) * r;
      const bz = Math.sin(a) * r;
      const by = 0.7 + (k % 3) * 0.55;
      const mesh = new THREE.Mesh(gIco(rnd(1.5, 2.2), 0), wispMistMat);
      mesh.position.set(bx, by, bz);
      const sx = rnd(1.2, 1.6);
      const sy = rnd(0.45, 0.68);
      const sz = rnd(1.1, 1.45);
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
        phase: k * 1.1 + 2.0,
        spd: rnd(0.55, 1.05),
        ampX: rnd(0.4, 0.85),
        ampY: rnd(0.12, 0.26),
        sx,
        sy,
        sz,
      });
    }

    // Center dark misty whirl signifier floating softly above shrouded zones
    const mistRing = mkMesh(
      gTorus(2.2, 0.11, 4, 12),
      0xaac6dc,
      0,
      2.35,
      0,
      mist,
      0x587896,
      { roughness: 0.7, transparent: true, opacity: 0.55, depthWrite: false, tex: 'none', unique: true }
    );
    mistRing.rotation.x = Math.PI / 2;
    mistRing.renderOrder = 60;

    zones[zi] = {
      zi,
      center: [cx, cy, cz],
      plateau,
      mist,
      puffs,
      coreMats: [coreMistMat, wispMistMat, mistRing.material as THREE.MeshStandardMaterial],
      mistAmt: 1,
    };
  };

  const updateMist = (dt: number, time: number, unlockedCount: number, furthestZ: number) => {
    // Shift endless horizon mist smoothly beyond furthest frontier plateau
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

      const coreMat = zv.coreMats[0];
      const wantTrans = zv.mistAmt < 0.985;
      if (coreMat.transparent !== wantTrans) {
        coreMat.transparent = wantTrans;
        coreMat.depthWrite = !wantTrans;
        coreMat.needsUpdate = true;
      }
      coreMat.opacity = wantTrans ? 0.95 * zv.mistAmt : 1;
      zv.coreMats[1].opacity = 0.68 * zv.mistAmt;
      zv.coreMats[2].opacity = 0.55 * zv.mistAmt;

      const puffScale = Math.max(0.05, zv.mistAmt);
      for (const p of zv.puffs) {
        p.mesh.position.x = p.bx * revealSpread + Math.sin(time * p.spd + p.phase) * p.ampX;
        p.mesh.position.y = p.by + Math.cos(time * p.spd * 0.85 + p.phase) * p.ampY;
        p.mesh.position.z = p.bz * revealSpread + Math.cos(time * p.spd * 0.6 + p.phase) * p.ampX * 0.5;
        p.mesh.scale.set(p.sx * puffScale, p.sy * puffScale, p.sz * puffScale);
      }
    }
  };

  return { group: root, colliders, zones, ensureZone, updateMist };
}
