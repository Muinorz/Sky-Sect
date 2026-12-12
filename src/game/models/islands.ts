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
  const microStep = (Math.abs(i * 7 + j * 13) % 5) * 0.0009;
  const yaw = ((Math.abs(i * 11 + j * 5) % 6) / 6) * Math.PI * 0.5;

  // Crisp hexagonal low-poly meadow turf cap (top sits at y ≈ 0)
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
        0.005,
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
        const arm = mkMesh(gBox(0.18, 0.012, 0.18), pick(stoneCols), sx, 0.004, sz, props, 0, { roughness: 0.9, tex: 'stone' });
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
          0.004,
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
  // Ancient mossy carved octagonal limestone spirit fountain (sunk cleanly into turf)
  mkMesh(gCyl(0.62, 0.66, 0.08, 8), 0x9c9480, FX, 0.025, FZ, scene, 0, {
    roughness: 0.86,
    metalness: 0.04,
    tex: 'stone',
  });
  mkMesh(gCyl(0.52, 0.56, 0.065, 8), 0xb7ae9b, FX, 0.082, FZ, scene, 0, {
    roughness: 0.84,
    metalness: 0.04,
    tex: 'stone',
  });
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
    const px = FX + Math.cos(a) * 0.48;
    const pz = FZ + Math.sin(a) * 0.48;
    mkMesh(gCyl(0.024, 0.028, 0.11, 6), 0xc2b8a3, px, 0.12, pz, scene, 0, { tex: 'stone' });
    mkMesh(gOcta(0.026, 0), 0xa89f8c, px, 0.184, pz, scene, 0, { tex: 'stone' });
  }

  mkMesh(gCyl(0.42, 0.42, 0.03, 8), 0x3ac0ff, FX, 0.106, FZ, scene, 0x0d6890, {
    roughness: 0.1,
    metalness: 0.22,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.9,
    tex: 'none',
  });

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
      { roughness: 0.2, metalness: 0.05, transparent: true, opacity: 0.85, tex: 'none' }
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

/**
 * Monster Island:
 * - Seamless organic rounded-disc terrain (zero Lego square stair corners!)
 * - Sculpted multi-spired abyssal basalt cliff underside with glowing spirit crystals
 * - Atmospheric ancient stone ruins, arches, lanterns & weathered boulders per zone
 */
export function buildMonsterIsland(
  scene: THREE.Scene,
  MC: number[],
  ZP: (i: number) => number[]
): THREE.Group & { au?: THREE.Mesh } {
  const MG = grp(scene, MC[0], 0, MC[2]) as THREE.Group & { au?: THREE.Mesh };
  const colliders: IslandCollider[] = [];
  const tiles: [number, number][] = [];
  for (let i = -9; i <= 9; i++) {
    for (let j = -9; j <= 9; j++) {
      if (Math.hypot(i, j) <= 8.6) tiles.push([i, j]);
    }
  }

  const n = tiles.length;
  // Hexagonal faceted terrain tiles
  const top = new THREE.InstancedMesh(
    gCyl(0.72, 0.66, 0.16, 6),
    pbrMat(0xffffff, 0, { roughness: 0.84, metalness: 0.04, flatShading: true, tex: 'grass', texRepeat: 1.3 }),
    n
  );
  const mid = new THREE.InstancedMesh(
    gCyl(0.66, 0.52, 0.32, 6),
    pbrMat(0xffffff, 0, { roughness: 0.9, metalness: 0.03, flatShading: true, tex: 'stone' }),
    n
  );
  const dirt = new THREE.InstancedMesh(
    gCyl(0.58, 0.22, 1, 5),
    pbrMat(0xffffff, 0, { roughness: 0.92, metalness: 0.04, flatShading: true, tex: 'stone' }),
    n
  );

  const zCols = ZCOLS.map((c) => new THREE.Color(c));
  const d1 = new THREE.Color(0x6b5848);
  const d2 = new THREE.Color(0x5b4a3c);

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const sVec = new THREE.Vector3();
  const pVec = new THREE.Vector3();
  const yAxis = new THREE.Vector3(0, 1, 0);
  const cTmp = new THREE.Color();
  const cMidTmp = new THREE.Color();
  const darkEarth = new THREE.Color(0x4a3d32);
  const y0 = MC[1];
  const zps = [0, 1, 2, 3].map(ZP);

  tiles.forEach(([i, j], k) => {
    const wx = MC[0] + i;
    const wz = MC[2] + j;
    let wSum = 0;
    let rAcc = 0;
    let gAcc = 0;
    let bAcc = 0;
    for (let zq = 0; zq < 4; zq++) {
      const d = Math.hypot(wx - zps[zq][0], wz - zps[zq][2]) + 1.2;
      const w = 1 / (d * d * d);
      wSum += w;
      rAcc += zCols[zq].r * w;
      gAcc += zCols[zq].g * w;
      bAcc += zCols[zq].b * w;
    }
    const toneJitter = 0.93 + (((Math.abs(i * 11 + j * 17) % 7) / 6) * 0.12);
    cTmp.setRGB((rAcc / wSum) * toneJitter, (gAcc / wSum) * toneJitter, (bAcc / wSum) * toneJitter);
    cMidTmp.copy(cTmp).lerp(darkEarth, 0.65);

    const h = 1.05 + Math.random() * 1.45;
    const topStep = (Math.abs(i * 7 + j * 13) % 5) * 0.0012;
    q.setFromAxisAngle(yAxis, ((Math.abs(i * 5 + j * 9) % 6) / 6) * 0.4);
    sVec.set(1, 1, 1);
    pVec.set(i, y0 - 0.08 + topStep, j);
    m.compose(pVec, q, sVec);
    top.setMatrixAt(k, m);
    top.setColorAt(k, cTmp);

    pVec.set(i, y0 - 0.31 + topStep, j);
    m.compose(pVec, q, sVec);
    mid.setMatrixAt(k, m);
    mid.setColorAt(k, cMidTmp);

    q.setFromAxisAngle(yAxis, Math.random() * Math.PI * 2);
    sVec.set(1, h, 1);
    pVec.set(i + rnd(-0.04, 0.04), y0 - 0.44 - rnd(0.01, 0.055) - h / 2, j + rnd(-0.04, 0.04));
    m.compose(pVec, q, sVec);
    dirt.setMatrixAt(k, m);
    dirt.setColorAt(k, (i * j) & 1 ? d1 : d2);
  });

  top.instanceMatrix.needsUpdate = true;
  mid.instanceMatrix.needsUpdate = true;
  dirt.instanceMatrix.needsUpdate = true;
  if (top.instanceColor) top.instanceColor.needsUpdate = true;
  if (mid.instanceColor) mid.instanceColor.needsUpdate = true;
  if (dirt.instanceColor) dirt.instanceColor.needsUpdate = true;

  top.receiveShadow = true;
  mid.receiveShadow = true;
  top.frustumCulled = mid.frustumCulled = dirt.frustumCulled = false;
  MG.add(top, mid, dirt);

  // Sculpted jagged abyssal cliff under-mass
  const abyssRockOpts = { roughness: 0.92, metalness: 0.04, flatShading: true, tex: 'stone' as const };
  const collar = mkMesh(gCyl(8.55, 7.2, 1.8, 8, true), 0x675240, 0, y0 - 1.25, 0, MG, 0, abyssRockOpts);
  collar.castShadow = false;

  const demonSpires: [number, number, number, number, number, number][] = [
    [0, y0 - 5.2, 0, 4.8, 9.2, 0x5c4838],
    [2.6, y0 - 4.0, 2.1, 3.1, 7.2, 0x685240],
    [-2.7, y0 - 4.2, 1.9, 3.0, 7.5, 0x564334],
    [2.2, y0 - 4.1, -2.5, 2.9, 7.0, 0x624e3c],
    [-2.4, y0 - 3.9, -2.3, 3.2, 6.8, 0x5b4737],
  ];
  for (const [sx, sy, sz, sr, sh, col] of demonSpires) {
    const sp = mkMesh(gCone(sr, sh, 5, true), col, sx, sy, sz, MG, 0, abyssRockOpts);
    sp.rotation.x = Math.PI + rnd(-0.05, 0.05);
    sp.rotation.y = rnd(0, Math.PI * 2);
  }

  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * Math.PI * 2;
    const rad = 5.4 + (k % 3) * 0.95;
    const sh = 2.8 + (k % 4) * 0.85;
    const rib = mkMesh(gCone(1.3 + (k % 2) * 0.35, sh, 5, true), k & 1 ? 0x5c4938 : 0x6b5542, Math.cos(a) * rad, y0 - 0.5 - sh / 2, Math.sin(a) * rad, MG, 0, abyssRockOpts);
    rib.rotation.x = Math.PI;
    rib.rotation.y = a;
  }

  const abyssCore = mkMesh(
    gCone(1.25, 2.9, 5),
    0xb040ff,
    0,
    y0 - 10.6,
    0,
    MG,
    0x5a189a,
    { roughness: 0.16, metalness: 0.3, clearcoat: 0.8, tex: 'none' }
  );
  abyssCore.rotation.x = Math.PI;

  // Orbiting shattered demon-rock satellites around Monster Island
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + 0.3;
    const rad = 9.7 + (k % 2) * 0.9;
    const yy = y0 - 1.4 - (k % 3) * 0.7;
    const chunk = mkMesh(
      gDodeca(0.45 + (k % 3) * 0.15, 0),
      0x5d4b3c,
      Math.cos(a) * rad,
      yy,
      Math.sin(a) * rad,
      MG,
      0,
      abyssRockOpts
    );
    chunk.scale.set(1.1, 1.5, 1.0);
    if (k % 2 === 0) {
      mkMesh(gCone(0.14, 0.45, 5), ZCOLS[k % 4], Math.cos(a) * rad, yy + 0.65, Math.sin(a) * rad, MG, ZCOLS[k % 4], {
        roughness: 0.2,
        tex: 'none',
      });
    }
  }

  // Low-poly zone shrines & angular crystal markers
  const zoneMarkers: [number, number, number][] = [
    [0, 7.4, 0],
    [7.4, 0, 1],
    [-7.4, 0, 2],
    [0, -7.4, 3],
  ];

  // Sparse flat ground pebbles strictly in outer open areas away from bosses & shrines
  for (let k = 0; k < 10; k++) {
    const a = rnd(0, Math.PI * 2);
    const rad = rnd(2.6, 7.2);
    const rx = Math.cos(a) * rad;
    const rz = Math.sin(a) * rad;
    const wx = MC[0] + rx;
    const wz = MC[2] + rz;
    if (zps.some((z) => Math.hypot(wx - z[0], wz - z[2]) < 1.85)) continue;
    if (zoneMarkers.some(([ox, oz]) => Math.hypot(rx - ox, rz - oz) < 1.45)) continue;
    const r = rnd(0.06, 0.12);
    const rk = mkMesh(
      gDodeca(r, 0),
      pick([0x6b675e, 0x5d5952, 0x787268]),
      rx,
      y0 + r * 0.14,
      rz,
      MG,
      0,
      { roughness: 0.92, flatShading: true, tex: 'stone' }
    );
    rk.scale.set(rnd(0.9, 1.25), rnd(0.22, 0.32), rnd(0.85, 1.2));
    rk.rotation.set(rnd(-0.08, 0.08), rnd(0, 3), rnd(-0.08, 0.08));
  }
  for (const [ox, oz, zi] of zoneMarkers) {
    colliders.push({ x: MC[0] + ox, z: MC[2] + oz, r: 0.62 });
    colliders.push({ x: MC[0] + ox - 0.5, z: MC[2] + oz, r: 0.28 });
    const zc = ZCOLS[zi];
    const pil = grp(MG, ox, y0, oz);
    mkMesh(gBox(0.76, 0.16, 0.76), 0x625d56, 0, 0.08, 0, pil, 0, { tex: 'stone' });
    mkMesh(gCyl(0.06, 0.08, 0.38, 6), 0x3b3b42, -0.5, 0.19, 0, pil, 0, { tex: 'none' });
    mkMesh(gCyl(0.11, 0.06, 0.1, 6), 0x2e2e34, -0.5, 0.42, 0, pil, 0, { tex: 'none' });
    mkMesh(gOcta(0.07, 0), zc, -0.5, 0.5, 0, pil, zc, { tex: 'none' });

    if (zi === 0) {
      mkMesh(gCone(0.28, 0.98, 5), 0xc4f2ff, 0, 0.64, 0, pil, 0x3a9ec0, { roughness: 0.18, clearcoat: 0.8, tex: 'none' });
      mkMesh(gCone(0.15, 0.56, 4), 0xffffff, 0.22, 0.42, 0.12, pil, 0x40a0c0, { tex: 'none' }).rotation.z = -0.3;
    } else if (zi === 1) {
      for (const s of [-1, 1]) mkMesh(gBox(0.14, 0.72, 0.16), 0x546858, s * 0.22, 0.52, 0, pil, 0, { tex: 'stone' });
      const lintel = mkMesh(gBox(0.68, 0.14, 0.22), 0x627466, 0, 0.93, 0, pil, 0, { tex: 'stone' });
      lintel.rotation.z = 0.04;
      mkMesh(gOcta(0.11, 0), 0x60f0b0, 0, 0.65, 0, pil, 0x20a070, { tex: 'none' });
    } else if (zi === 2) {
      mkMesh(gCone(0.32, 1.18, 5), 0x2c2026, 0, 0.72, 0, pil, 0, { flatShading: true, tex: 'stone' });
      mkMesh(gOcta(0.17, 0), 0xff7020, 0, 1.35, 0, pil, 0xff4500, { tex: 'none' });
    } else {
      mkMesh(gBox(0.38, 1.1, 0.38), 0x351a4c, 0, 0.7, 0, pil, 0x200a35, { tex: 'stone' });
      mkMesh(gCone(0.24, 0.54, 4), zc, 0, 1.48, 0, pil, zc, { roughness: 0.2, metalness: 0.3, tex: 'none' });
      const halo = mkMesh(gTorus(0.38, 0.025, 4, 8), 0xffd23a, 0, 1.3, 0, pil, 0xaa8000, { tex: 'none' });
      halo.rotation.x = Math.PI / 2;
    }
  }

  MG.userData.colliders = colliders;

  MG.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = false;
      o.receiveShadow = true;
    }
  });

  return MG;
}
