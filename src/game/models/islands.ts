import * as THREE from 'three';
import { ZCOLS } from '../constants';
import { gBox, gCone, gCyl, gSph, gTorus, grp, mkMesh, pbrMat } from '../materials';
import type { TileCoord } from '../../types/game';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(a: T[]): T => a[(Math.random() * a.length) | 0];

/**
 * Sky Sect main island tile:
 * - Seamless meadow turf top cap (`1.0 x 1.0`) with soft organic grass variations
 * - Overlapping sculpted 7-sided rocky underside columns (diameter > 1.0 so ZERO gaps)
 * - Natural asymmetric clusters of moss, wildflowers, clover & stepping stones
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
  const h = rnd(0.85, 1.75);
  g.position.set(x, up ? rnd(-6, -3) : 0, z);
  scene.add(g);
  if (up) rising.push(g);

  const dist = Math.hypot(x, z);
  const meadowPalette = [0x7aa44e, 0x749e49, 0x7fa953, 0x709946];
  const grassCol = meadowPalette[Math.abs((i * 7 + j * 13) % meadowPalette.length)];
  const tileStep = ((Math.abs(i * 7 + j * 13)) % 4) * 0.0025;
  // Slightly staggered grass tops & inset boundaries prevent tile-edge Z-fighting
  mkMesh(gBox(0.999, 0.16, 0.999), grassCol, 0, -0.08 + tileStep, 0, g, 0, {
    roughness: 0.86,
    metalness: 0.02,
    tex: 'grass',
  });

  const soilCol = (i + j) & 1 ? 0x745a3e : 0x6d5338;
  mkMesh(gBox(0.996, 0.36, 0.996), soilCol, 0, -0.335, 0, g, 0, {
    roughness: 0.9,
    metalness: 0.02,
    tex: 'stone',
  });

  // Interlocking sculpted rocky cliff skirt underneath with staggered top planes so zero coplanar Z-fighting
  const rockCol = (i * 3 + j) & 1 ? 0x82694d : 0x755d43;
  const skirtTopJitter = rnd(0.01, 0.055);
  const skirt = mkMesh(
    gCyl(0.74, 0.44, h, 7),
    rockCol,
    rnd(-0.04, 0.04),
    -0.46 - skirtTopJitter - h / 2,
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

  // Natural loose surface details (asymmetric tufts, stepping pebbles, wildflowers)
  const roll = Math.random();
  if (dist < 2.3 && roll < 0.34) {
    const count = 1 + ((Math.random() * 2) | 0);
    for (let s = 0; s < count; s++) {
      const sx = rnd(-0.34, 0.34);
      const sz = rnd(-0.34, 0.34);
      const st = mkMesh(
        gCyl(rnd(0.08, 0.15), rnd(0.09, 0.16), 0.022, 6),
        pick([0xc4bca8, 0xb6ae9a, 0xa8a08e]),
        sx,
        0.008,
        sz,
        g,
        0,
        { roughness: 0.88, tex: 'stone' }
      );
      st.rotation.y = rnd(0, Math.PI);
      st.scale.set(rnd(0.85, 1.2), 1, rnd(0.75, 1.12));
      st.castShadow = false;
    }
  } else if (roll < 0.32) {
    const px = rnd(-0.38, 0.38);
    const pz = rnd(-0.38, 0.38);
    if (roll < 0.11) {
      const stem = mkMesh(gCyl(0.01, 0.013, rnd(0.045, 0.075), 5), 0x3b9444, px, 0.028, pz, g, 0, { tex: 'none' });
      stem.rotation.z = rnd(-0.18, 0.18);
      stem.castShadow = false;
      const pet = mkMesh(
        gSph(rnd(0.03, 0.045), 7, 5),
        pick([0xffe07a, 0xf6a8bf, 0xfaf6ec, 0xb8e6ff]),
        px,
        0.062,
        pz,
        g,
        0x221a10,
        { tex: 'none' }
      );
      pet.scale.set(rnd(0.9, 1.2), 0.62, rnd(0.9, 1.2));
      pet.castShadow = false;
    } else if (roll < 0.22) {
      const r = rnd(0.05, 0.11);
      const moss = mkMesh(
        gSph(r, 8, 5),
        pick([0x5a9e48, 0x67ad54, 0x4b8c3f]),
        px,
        r * 0.3,
        pz,
        g,
        0,
        { roughness: 0.88, tex: 'grass' }
      );
      moss.scale.set(rnd(1.0, 1.45), 0.42, rnd(0.9, 1.35));
      moss.rotation.y = rnd(0, Math.PI);
      moss.castShadow = false;
    } else {
      const r = rnd(0.038, 0.075);
      const peb = mkMesh(
        new THREE.DodecahedronGeometry(r, 0),
        pick([0x969084, 0x827c70]),
        px,
        r * 0.38,
        pz,
        g,
        0,
        { roughness: 0.9, flatShading: true, tex: 'stone' }
      );
      peb.scale.set(rnd(0.9, 1.35), 0.52, rnd(0.8, 1.2));
      peb.rotation.set(rnd(-0.2, 0.2), rnd(0, 3), rnd(-0.2, 0.2));
      peb.castShadow = false;
    }
  }

  return { i, j, x, z };
}

export function buildIslandCore(scene: THREE.Scene) {
  // Anchored at y = -0.45 so the flat top of mainCone sits flush inside the tile loam layer (-0.16..-0.52) with ZERO gap!
  const coneGroup = new THREE.Group();
  coneGroup.position.set(0, -0.45, 0);
  scene.add(coneGroup);

  const rockMatOpts = { roughness: 0.92, metalness: 0.04, flatShading: true, tex: 'stone' as const };
  const mainCone = mkMesh(gCone(4.45, 5.2, 16, true), 0x7b6044, 0, -2.6, 0, coneGroup, 0, rockMatOpts);
  mainCone.rotation.x = Math.PI;
  mainCone.castShadow = false;

  const collar = mkMesh(gCone(4.15, 3.2, 12, true), 0x6b5239, 0, -1.64, 0, coneGroup, 0, rockMatOpts);
  collar.rotation.x = Math.PI;
  collar.rotation.y = 0.35;
  collar.castShadow = false;

  // Rugged irregular cliff ribs hugging the underside & rim seamlessly (open top cap to avoid coplanar Z-fighting)
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2 + rnd(-0.08, 0.08);
    const rad = 2.6 + (k % 3) * 0.55;
    const sh = 2.2 + (k % 3) * 0.7;
    const spur = mkMesh(
      gCone(0.95 + (k % 2) * 0.25, sh, 6, true),
      k & 1 ? 0x745a40 : 0x685038,
      Math.cos(a) * rad,
      -sh / 2 + rnd(-0.02, 0.02),
      Math.sin(a) * rad,
      coneGroup,
      0,
      rockMatOpts
    );
    spur.rotation.x = Math.PI;
    spur.rotation.y = rnd(0, Math.PI);
    spur.castShadow = false;
  }

  // Floating spirit crystal cluster beneath the core
  const spire = new THREE.Group();
  scene.add(spire);
  const crystals: [number, number, number, number, number][] = [
    [0, -5.85, 0, 1.95, 0.52],
    [0.54, -5.3, 0.24, 1.0, 0.25],
    [-0.48, -5.35, -0.22, 0.94, 0.23],
    [0.2, -5.15, -0.46, 0.78, 0.19],
    [-0.22, -5.12, 0.42, 0.74, 0.18],
  ];
  for (const [x, y, z, h, r] of crystals) {
    const c = mkMesh(gCone(r, h, 6), 0x6ee6ff, x, y, z, spire, 0x1a82a6, {
      roughness: 0.14,
      metalness: 0.25,
      emissiveIntensity: 0.9,
      clearcoat: 0.85,
      tex: 'none',
    });
    c.rotation.x = Math.PI;
    c.castShadow = false;
  }

  // Orbiting satellite mossy sky-stones
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2 + 0.35;
    const rad = 4.65 + (k % 2) * 0.75;
    const yy = -2.1 - (k % 3) * 0.45;
    const sh = mkMesh(
      gCone(0.36 + (k % 3) * 0.08, 1.02 + (k % 2) * 0.32, 6),
      0x7d6245,
      Math.cos(a) * rad,
      yy,
      Math.sin(a) * rad,
      spire,
      0,
      rockMatOpts
    );
    sh.rotation.x = Math.PI;
    sh.castShadow = false;
    const cap = mkMesh(
      gCyl(0.32 + (k % 3) * 0.06, 0.29, 0.12, 7),
      0x6f9648,
      Math.cos(a) * rad,
      yy + 0.49 + (k % 2) * 0.16,
      Math.sin(a) * rad,
      spire,
      0,
      { tex: 'grass' }
    );
    cap.castShadow = false;
  }

  // Distant misty floating rocky mountain peaks framing the horizon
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
    const body = mkMesh(gCone(pr, ph, 7), 0x74858c, 0, ph * 0.2, 0, pk, 0, {
      roughness: 0.92,
      flatShading: true,
      tex: 'stone',
    });
    body.castShadow = false;
    body.receiveShadow = false;

    const root = mkMesh(gCone(pr * 0.92, ph * 0.55, 7), 0x627078, 0, -ph * 0.55, 0, pk, 0, {
      roughness: 0.94,
      flatShading: true,
      tex: 'stone',
    });
    root.rotation.x = Math.PI;
    root.castShadow = false;

    const pine = mkMesh(gCone(pr * 0.22, 1.4, 6), 0x3b6e52, pr * 0.15, ph * 0.58, 0, pk, 0, { tex: 'none' });
    pine.castShadow = false;
  }

  // Soft billowing sky clouds drifting around & beneath the islands
  const clouds: THREE.Group[] = [];
  for (let i = 0; i < 14; i++) {
    const g = new THREE.Group();
    for (let k = 0; k < 5; k++) {
      const m = mkMesh(
        gSph(rnd(0.62, 1.18), 10, 8),
        0xfdfbf6,
        k * 0.7 - 1.4,
        rnd(0, 0.24),
        rnd(-0.36, 0.36),
        g,
        0x8a9298,
        { roughness: 0.94, metalness: 0, emissiveIntensity: 0.28, tex: 'none' }
      );
      m.scale.y = 0.58;
      m.castShadow = false;
      m.receiveShadow = false;
    }
    g.position.set(rnd(-22, 22), rnd(-8.2, -3.6), rnd(-28, 16));
    scene.add(g);
    clouds.push(g);
  }

  return { coneGroup, spire, clouds };
}

export function buildFountainAndRiver(scene: THREE.Scene, FX: number, FZ: number) {
  // Ancient carved octagonal limestone spirit fountain (sunk -0.01 into turf)
  mkMesh(gCyl(0.6, 0.64, 0.07, 8), 0xc4bca8, FX, 0.025, FZ, scene, 0, {
    roughness: 0.78,
    metalness: 0.05,
    tex: 'stone',
  });
  mkMesh(gCyl(0.5, 0.54, 0.06, 8), 0xded8c8, FX, 0.08, FZ, scene, 0, {
    roughness: 0.74,
    metalness: 0.05,
    tex: 'stone',
  });
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
    const px = FX + Math.cos(a) * 0.47;
    const pz = FZ + Math.sin(a) * 0.47;
    mkMesh(gCyl(0.024, 0.028, 0.11, 8), 0xebe4d4, px, 0.12, pz, scene, 0, { tex: 'stone' });
    mkMesh(gSph(0.024, 7, 5), 0xf4eee0, px, 0.184, pz, scene, 0, { tex: 'stone' });
  }

  mkMesh(gCyl(0.41, 0.41, 0.03, 16), 0x3ac0ff, FX, 0.105, FZ, scene, 0x0d6890, {
    roughness: 0.1,
    metalness: 0.22,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.9,
    tex: 'none',
  });

  const pad = mkMesh(gCyl(0.09, 0.09, 0.01, 10), 0x3ea855, FX + 0.22, 0.135, FZ + 0.16, scene, 0, {
    tex: 'none',
  });
  pad.castShadow = false;
  const lotus = mkMesh(gSph(0.04, 8, 6), 0xffb5cb, FX + 0.22, 0.156, FZ + 0.16, scene, 0x662238, {
    tex: 'none',
  });
  lotus.scale.y = 0.68;
  lotus.castShadow = false;

  mkMesh(gCyl(0.11, 0.15, 0.14, 8), 0xebe4d4, FX, 0.15, FZ, scene, 0, { tex: 'stone' });
  const crystal = mkMesh(
    new THREE.OctahedronGeometry(0.19, 0),
    0x82eeff,
    FX,
    0.4,
    FZ,
    scene,
    0x2094be,
    { roughness: 0.1, metalness: 0.3, clearcoat: 0.9, emissiveIntensity: 0.95, tex: 'none' }
  );
  const ring = mkMesh(
    gTorus(0.3, 0.018, 6, 28),
    0xd9a85c,
    FX,
    0.26,
    FZ,
    scene,
    0x8a6410,
    { roughness: 0.24, metalness: 0.84, tex: 'none' }
  );
  ring.rotation.x = Math.PI / 2;

  const str = mkMesh(
    gBox(1.75, 0.03, 0.34),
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

  for (const s of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      const bx = FX - 0.14 - k * 0.31 + rnd(-0.04, 0.04);
      const bank = mkMesh(
        gSph(rnd(0.06, 0.105), 7, 5),
        pick([0x9d9688, 0x8c8576, 0x738462]),
        bx,
        0.022,
        FZ + s * (0.19 + rnd(-0.02, 0.025)),
        scene,
        0,
        { roughness: 0.86, tex: 'stone' }
      );
      bank.scale.set(rnd(1.2, 1.7), 0.5, rnd(0.75, 1.05));
      bank.castShadow = false;
    }
  }

  const fall = mkMesh(
    gBox(0.06, 1.65, 0.34),
    0x82dcff,
    FX - 1.8,
    -0.78,
    FZ,
    scene,
    0x1b7496,
    { roughness: 0.16, metalness: 0.12, transparent: true, opacity: 0.86, tex: 'none' }
  );
  fall.castShadow = false;

  const drops: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const d = mkMesh(
      gBox(0.075, 0.15, 0.075),
      0xf2fcff,
      FX - 1.85,
      -i * 0.2,
      FZ + rnd(-0.12, 0.12),
      scene,
      0x5599bb,
      { roughness: 0.2, metalness: 0.05, tex: 'none' }
    );
    d.castShadow = false;
    drops.push(d);
  }

  return { str, fall, drops, crystal, ring };
}

/**
 * Monster Island:
 * - Solid interlocking sculpted rocky cliff underside (zero gaps!)
 * - Organic zone-blended surface + scattered weathered boulders & stone monolith shrines
 */
export function buildMonsterIsland(
  scene: THREE.Scene,
  MC: number[],
  ZP: (i: number) => number[]
): THREE.Group & { au?: THREE.Mesh } {
  const MG = grp(scene, MC[0], 0, MC[2]) as THREE.Group & { au?: THREE.Mesh };
  const tiles: [number, number][] = [];
  for (let i = -9; i <= 9; i++) {
    for (let j = -9; j <= 9; j++) {
      if (Math.hypot(i, j) <= 8.6) tiles.push([i, j]);
    }
  }

  const n = tiles.length;
  const top = new THREE.InstancedMesh(
    gBox(0.999, 0.18, 0.999),
    pbrMat(0xffffff, 0, { roughness: 0.84, metalness: 0.04, tex: 'stone' }),
    n
  );
  const mid = new THREE.InstancedMesh(
    gBox(0.996, 0.36, 0.996),
    pbrMat(0xffffff, 0, { roughness: 0.9, metalness: 0.03, tex: 'stone' }),
    n
  );
  // Interlocking 7-sided tapered cliff rock pillars (radius 0.76 -> diameter 1.52 > 1.0, ZERO gaps underneath!)
  const dirt = new THREE.InstancedMesh(
    gCyl(0.76, 0.44, 1, 7),
    pbrMat(0xffffff, 0, { roughness: 0.92, metalness: 0.04, flatShading: true, tex: 'stone' }),
    n
  );

  const zCols = ZCOLS.map((c) => new THREE.Color(c));
  const d1 = new THREE.Color(0x886c4d);
  const d2 = new THREE.Color(0x785e41);

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const sVec = new THREE.Vector3();
  const pVec = new THREE.Vector3();
  const yAxis = new THREE.Vector3(0, 1, 0);
  const cTmp = new THREE.Color();
  const cMidTmp = new THREE.Color();
  const darkEarth = new THREE.Color(0x574636);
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
    const toneJitter = 0.94 + (((Math.abs(i * 11 + j * 17) % 7) / 6) * 0.1);
    cTmp.setRGB((rAcc / wSum) * toneJitter, (gAcc / wSum) * toneJitter, (bAcc / wSum) * toneJitter);
    cMidTmp.copy(cTmp).lerp(darkEarth, 0.65);

    const h = 0.95 + Math.random() * 1.25;
    const topStep = (Math.abs(i * 7 + j * 13) % 4) * 0.003;
    m.makeTranslation(i, y0 - 0.09 + topStep, j);
    top.setMatrixAt(k, m);
    top.setColorAt(k, cTmp);

    m.makeTranslation(i, y0 - 0.345, j);
    mid.setMatrixAt(k, m);
    mid.setColorAt(k, cMidTmp);

    q.setFromAxisAngle(yAxis, Math.random() * Math.PI * 2);
    sVec.set(1, h, 1);
    pVec.set(i + rnd(-0.04, 0.04), y0 - 0.47 - rnd(0.01, 0.055) - h / 2, j + rnd(-0.04, 0.04));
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

  // Main central underside cone raised cleanly up into the soil layer (top at y0 - 0.45, radius 8.8) -> ZERO gaps!
  const cn = new THREE.Mesh(
    gCone(8.8, 9.4, 20, true),
    pbrMat(0x7c6145, 0, { roughness: 0.92, metalness: 0.03, flatShading: true, tex: 'stone' })
  );
  cn.position.y = y0 - 5.15;
  cn.rotation.x = Math.PI;
  MG.add(cn);

  const abyssCore = mkMesh(
    gCone(1.15, 2.7, 6),
    0xb040ff,
    0,
    y0 - 10.6,
    0,
    MG,
    0x5a189a,
    { roughness: 0.16, metalness: 0.3, clearcoat: 0.8, tex: 'none' }
  );
  abyssCore.rotation.x = Math.PI;

  // Loose organic weathered rocks scattered naturally across Monster Island
  for (let k = 0; k < 26; k++) {
    const a = rnd(0, Math.PI * 2);
    const rad = rnd(1.8, 7.6);
    const rx = Math.cos(a) * rad;
    const rz = Math.sin(a) * rad;
    const r = rnd(0.08, 0.22);
    const rk = mkMesh(
      new THREE.DodecahedronGeometry(r, 0),
      pick([0x747068, 0x66625a, 0x827c72]),
      rx,
      y0 + r * 0.34,
      rz,
      MG,
      0,
      { roughness: 0.9, flatShading: true, tex: 'stone' }
    );
    rk.scale.set(rnd(0.9, 1.4), rnd(0.5, 0.8), rnd(0.85, 1.25));
    rk.rotation.set(rnd(-0.2, 0.2), rnd(0, 3), rnd(-0.2, 0.2));
  }

  // Ancient weathered stone monolith shrines & iron braziers
  const zoneMarkers: [number, number, number][] = [
    [0, 7.4, 0],
    [7.4, 0, 1],
    [-7.4, 0, 2],
    [0, -7.4, 3],
  ];
  for (const [ox, oz, zi] of zoneMarkers) {
    const zc = ZCOLS[zi];
    const pil = grp(MG, ox, y0, oz);
    mkMesh(gBox(0.72, 0.18, 0.72), 0x646068, 0, 0.08, 0, pil, 0, { tex: 'stone' });
    mkMesh(gCyl(0.06, 0.08, 0.38, 8), 0x45454e, -0.48, 0.19, 0, pil, 0, { tex: 'none' });
    mkMesh(gCyl(0.11, 0.06, 0.1, 8), 0x35353c, -0.48, 0.42, 0, pil, 0, { tex: 'none' });
    mkMesh(gSph(0.065, 8, 6), zc, -0.48, 0.5, 0, pil, zc, { tex: 'none' });

    if (zi === 0) {
      mkMesh(gCone(0.28, 0.98, 6), 0xc4f2ff, 0, 0.64, 0, pil, 0x3a9ec0, { roughness: 0.18, clearcoat: 0.8, tex: 'none' });
      mkMesh(gCone(0.15, 0.56, 5), 0xffffff, 0.22, 0.42, 0.12, pil, 0x40a0c0, { tex: 'none' }).rotation.z = -0.3;
    } else if (zi === 1) {
      for (const s of [-1, 1]) mkMesh(gBox(0.14, 0.72, 0.16), 0x5c7260, s * 0.22, 0.52, 0, pil, 0, { tex: 'stone' });
      mkMesh(gBox(0.68, 0.15, 0.22), 0x687e6c, 0, 0.94, 0, pil, 0, { tex: 'stone' });
      mkMesh(gSph(0.1, 8, 6), 0x60f0b0, 0, 0.65, 0, pil, 0x20a070, { tex: 'none' });
    } else if (zi === 2) {
      mkMesh(gCone(0.32, 1.18, 5), 0x2c2026, 0, 0.72, 0, pil, 0, { flatShading: true, tex: 'stone' });
      mkMesh(gSph(0.16, 8, 6), 0xff7020, 0, 1.35, 0, pil, 0xff4500, { tex: 'none' });
    } else {
      mkMesh(gBox(0.38, 1.1, 0.38), 0x351a4c, 0, 0.7, 0, pil, 0x200a35, { tex: 'stone' });
      mkMesh(gCone(0.24, 0.54, 4), zc, 0, 1.48, 0, pil, zc, { roughness: 0.2, metalness: 0.3, tex: 'none' });
      const halo = mkMesh(gTorus(0.38, 0.025, 6, 20), 0xffd23a, 0, 1.3, 0, pil, 0xaa8000, { tex: 'none' });
      halo.rotation.x = Math.PI / 2;
    }
  }

  MG.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = false;
      o.receiveShadow = true;
    }
  });

  return MG;
}
