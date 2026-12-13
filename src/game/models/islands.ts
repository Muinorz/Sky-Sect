import * as THREE from 'three';
import { gBox, gCone, gCyl, gDodeca, gIco, gOcta, gTorus, grp, mkMesh, pbrMat } from '../materials';
import type { TileCoord } from '../../types/game';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(a: T[]): T => a[(Math.random() * a.length) | 0];

const DISTANT_ROCK_COLS = [0x586977, 0x647684, 0x4b5b69];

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
  const body = mkMesh(gCone(pr, ph, 7), rockCol, 0, ph * 0.2, 0, pk, 0, {
    roughness: 0.96,
    metalness: 0.01,
    flatShading: false,
    tex: 'none',
  });
  body.rotation.y = variant * 0.65;
  body.castShadow = false;
  body.receiveShadow = false;

  // Secondary twin peak
  const twinX = pr * 0.56 * (variant & 1 ? -1 : 1);
  const twinZ = pr * 0.24;
  const twin = mkMesh(gCone(pr * 0.62, ph * 0.72, 6), twinCol, twinX, ph * 0.08, twinZ, pk, 0, {
    roughness: 0.96,
    metalness: 0.01,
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
  const microStep = -0.024 + stepIdx * 0.003;
  const yaw = ((Math.abs(i * 11 + j * 5) % 6) / 6) * Math.PI * 0.5;

  // Crisp hexagonal low-poly meadow turf cap (spans [-0.164 .. 0])
  const topCap = mkMesh(gCyl(0.72, 0.67, 0.14, 6), grassCol, 0, -0.07 + microStep, 0, g, 0, {
    roughness: 0.86,
    metalness: 0.02,
    tex: 'grass',
    texRepeat: 1.4,
  });
  topCap.rotation.y = yaw;
  topCap.castShadow = false;

  // Rich earth stratum directly beneath turf (spans [-0.394 .. -0.13])
  const soilCol = (i + j) & 1 ? 0x6e543b : 0x634b34;
  const soil = mkMesh(gCyl(0.66, 0.52, 0.24, 6), soilCol, 0, -0.25 + microStep, 0, g, 0, {
    roughness: 0.9,
    metalness: 0.02,
    tex: 'stone',
  });
  soil.rotation.y = yaw + 0.3;
  soil.castShadow = false;

  // Clean shallow beveled rock cliff edge beneath soil (spans [-0.684 .. -0.360], overlaps collar top -0.648 seamlessly)
  const rockCol = (i * 3 + j) & 1 ? 0x7a654f : 0x6b5844;
  const rockBase = mkMesh(gCyl(0.58, 0.42, 0.3, 6), rockCol, 0, -0.51 + microStep, 0, g, 0, {
    roughness: 0.92,
    metalness: 0.03,
    flatShading: true,
    tex: 'stone',
  });
  rockBase.rotation.y = yaw + 0.5;
  rockBase.castShadow = false;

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
      const hub = mkMesh(gCyl(0.24, 0.26, 0.014, 8), 0xcbc2ae, 0, 0.006, 0, props, 0, {
        roughness: 0.88,
        tex: 'stone',
      });
      hub.castShadow = false;
      for (const [sx, sz] of [
        [0.32, 0],
        [-0.32, 0],
        [0, 0.32],
        [0, -0.32],
      ]) {
        const arm = mkMesh(gBox(0.18, 0.012, 0.18), pick(stoneCols), sx, 0.002, sz, props, 0, {
          roughness: 0.9,
          tex: 'stone',
        });
        arm.castShadow = false;
      }
    } else {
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
        st.rotation.y = s * 0.08 + ((i + j) & 1 ? 0.04 : -0.04);
        st.castShadow = false;
      }
    }
  } else if (roll < 0.42) {
    const px = rnd(-0.32, 0.32);
    const pz = rnd(-0.32, 0.32);
    if (roll < 0.16) {
      const stem = mkMesh(gCyl(0.008, 0.01, rnd(0.032, 0.05), 4), 0x3f9648, px, 0.018, pz, props, 0, {
        tex: 'none',
      });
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
    } else if (roll < 0.3) {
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
      const peb = mkMesh(gDodeca(r, 0), pick([0x8e877a, 0x7c766a]), px, r * 0.22, pz, props, 0, {
        roughness: 0.92,
        flatShading: true,
        tex: 'stone',
      });
      peb.scale.set(rnd(0.9, 1.3), 0.32, rnd(0.8, 1.15));
      peb.rotation.set(rnd(-0.12, 0.12), rnd(0, 3), rnd(-0.12, 0.12));
      peb.castShadow = false;
    }
  }

  return { i, j, x, z, props };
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

  // Refined Celestial Spirit Power Core hovering cleanly below the rock tip (zero clipping at any stage)
  const spire = new THREE.Group();
  spire.position.set(0, -6.18, 0);
  scene.add(spire);

  // Octagonal bronze-gold anchor crown above the crystal
  const crown = mkMesh(gCyl(0.32, 0.18, 0.16, 8), 0xd8a84a, 0, 0.58, 0, spire, 0x5c3e08, {
    roughness: 0.28,
    metalness: 0.78,
    tex: 'none',
  });
  crown.castShadow = false;

  const crownRim = mkMesh(gTorus(0.28, 0.025, 4, 8), 0xffe082, 0, 0.52, 0, spire, 0x7a5410, {
    roughness: 0.25,
    metalness: 0.8,
    tex: 'none',
  });
  crownRim.rotation.x = Math.PI * 0.5;
  crownRim.castShadow = false;

  // Double-terminated faceted jade-cyan Spirit Crystal
  const crystalMatOpts = {
    roughness: 0.12,
    metalness: 0.24,
    emissiveIntensity: 0.92,
    clearcoat: 0.9,
    flatShading: true,
    tex: 'none' as const,
  };
  const upperCap = mkMesh(gCone(0.42, 0.48, 6), 0x7bf2ff, 0, 0.24, 0, spire, 0x1ea4d4, crystalMatOpts);
  upperCap.castShadow = false;

  const lowerSpire = mkMesh(gCone(0.42, 1.32, 6), 0x7bf2ff, 0, -0.66, 0, spire, 0x1ea4d4, crystalMatOpts);
  lowerSpire.rotation.x = Math.PI;
  lowerSpire.castShadow = false;

  // 4 symmetrical orbiting satellite crystal prisms
  for (let i = 0; i < 4; i++) {
    const ang = i * Math.PI * 0.5 + Math.PI * 0.25;
    const sat = mkMesh(
      gCone(0.105, 0.54, 5),
      0x9ff8ff,
      Math.cos(ang) * 0.72,
      -0.14,
      Math.sin(ang) * 0.72,
      spire,
      0x22a8d8,
      { roughness: 0.15, metalness: 0.22, emissiveIntensity: 0.82, clearcoat: 0.85, flatShading: true, tex: 'none' }
    );
    sat.rotation.set(Math.PI, ang, 0);
    sat.rotateZ(0.16);
    sat.castShadow = false;
  }

  // Twin tilted celestial seal halo rings + cardinal crystal nodes
  const ringPivotA = new THREE.Group();
  ringPivotA.position.set(0, -0.08, 0);
  ringPivotA.rotation.set(0.28, 0, 0.14);
  spire.add(ringPivotA);

  const outerRing = mkMesh(gTorus(1.06, 0.032, 5, 20), 0xe6b856, 0, 0, 0, ringPivotA, 0x724c0c, {
    roughness: 0.26,
    metalness: 0.8,
    tex: 'none',
  });
  outerRing.rotation.x = Math.PI * 0.5;
  outerRing.castShadow = false;

  for (let i = 0; i < 4; i++) {
    const na = i * Math.PI * 0.5;
    const gem = mkMesh(
      gOcta(0.052, 0),
      0x8af6ff,
      Math.cos(na) * 1.06,
      0,
      Math.sin(na) * 1.06,
      ringPivotA,
      0x2bc6ef,
      { roughness: 0.14, emissiveIntensity: 0.95, tex: 'none' }
    );
    gem.castShadow = false;
  }

  const ringPivotB = new THREE.Group();
  ringPivotB.position.set(0, -0.08, 0);
  ringPivotB.rotation.set(-0.28, 0, -0.16);
  spire.add(ringPivotB);

  const innerRing = mkMesh(gTorus(0.78, 0.022, 5, 20), 0x8af8ff, 0, 0, 0, ringPivotB, 0x32ceff, {
    roughness: 0.18,
    metalness: 0.28,
    emissiveIntensity: 0.98,
    tex: 'none',
  });
  innerRing.rotation.x = Math.PI * 0.5;
  innerRing.castShadow = false;

  spire.userData.ringA = ringPivotA;
  spire.userData.ringB = ringPivotB;

  // 4 clean distant floating pine sky-islets well outside Stage 4 perimeter (r ~ 11.6..13.2)
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + 0.52;
    const rad = 11.8 + (k & 1) * 1.4;
    const yy = -1.35 - (k % 2) * 0.45;
    const islet = grp(scene, Math.cos(a) * rad, yy, Math.sin(a) * rad);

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
  for (const [px, py, pz, ph, pr, variant] of peakCoords) {
    addDistantPeak(scene, px, py, pz, ph, pr, variant);
  }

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

  return { coneGroup, spire, clouds, abyssMist };
}

export function buildFountainAndRiver(scene: THREE.Scene, FX: number, FZ: number) {
  // Clean octagonal carved limestone spirit fountain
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
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
    const px = FX + Math.cos(a) * 0.48;
    const pz = FZ + Math.sin(a) * 0.48;
    mkMesh(gCyl(0.024, 0.028, 0.11, 6), 0xb3a994, px, 0.123, pz, scene, 0, { roughness: 0.9, tex: 'stone' });
    mkMesh(gOcta(0.026, 0), 0x9b927f, px, 0.184, pz, scene, 0, { tex: 'stone' });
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
  const crystal = mkMesh(gOcta(0.19, 0), 0x82eeff, FX, 0.4, FZ, scene, 0x2094be, {
    roughness: 0.1,
    metalness: 0.3,
    clearcoat: 0.9,
    emissiveIntensity: 0.95,
    tex: 'none',
  });
  const ring = mkMesh(gTorus(0.3, 0.018, 4, 8), 0x8e7444, FX, 0.26, FZ, scene, 0x553d10, {
    roughness: 0.3,
    metalness: 0.8,
    tex: 'none',
  });
  ring.rotation.x = Math.PI / 2;

  const str = mkMesh(gBox(1.75, 0.03, 0.36), 0x3ec6ff, FX - 0.9, 0.026, FZ, scene, 0x0c5b80, {
    roughness: 0.12,
    metalness: 0.2,
    clearcoat: 0.85,
    transparent: true,
    opacity: 0.88,
    tex: 'none',
  });
  str.receiveShadow = true;
  str.castShadow = false;
  str.renderOrder = 1;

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

  const fall = mkMesh(gBox(0.07, 1.75, 0.36), 0x82dcff, FX - 1.8, -0.82, FZ, scene, 0x1b7496, {
    roughness: 0.16,
    metalness: 0.12,
    transparent: true,
    opacity: 0.86,
    tex: 'none',
  });
  fall.castShadow = false;
  fall.renderOrder = 2;

  const drops: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const d = mkMesh(gOcta(rnd(0.045, 0.08), 0), 0xf4fcff, FX - 1.85, -i * 0.18, FZ + rnd(-0.14, 0.14), scene, 0x5599bb, {
      roughness: 0.2,
      metalness: 0.05,
      tex: 'none',
    });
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
  core: THREE.Group;
  coreBaseY: number;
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
 * - Spacious sculpted floating plateaus per tier (radius ~5.6) connected by clean floating stone causeways
 * - Zero overlapping underside rock strata + refined zone Power Core crystal beneath each island
 * - Unreached tiers (zi >= unlockedCount) are enveloped under swirling multi-layer 3D mist clouds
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
      const edgeMix = Math.max(0, Math.min(1, (dist - 3.0) / 2.5));
      const toneJitter = 0.91 + ((Math.abs(i * 11 + j * 17 + zi * 5) % 7) / 6) * 0.14;
      cTmp.copy(zCol).lerp(rimTint, edgeMix * 0.55).multiplyScalar(toneJitter);
      cMidTmp.copy(cTmp).lerp(darkEarth, 0.68);

      const stepIdx = (((i % 3) + 3) % 3) * 3 + (((j % 3) + 3) % 3);
      const topStep = -0.024 + stepIdx * 0.003;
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
    const collar = mkMesh(gCyl(5.05, 3.85, 1.25, 8), 0x624e3d, 0, cy - 1.285, 0, plateau, 0, abyssRockOpts);
    collar.castShadow = false;

    const mainRoot = mkMesh(gCone(3.6, 4.9, 6), 0x564334, 0, cy - 3.95, 0, plateau, 0, abyssRockOpts);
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

    // Refined Zone Power Core floating cleanly below rock tip (rock tip is at cy - 6.40)
    const coreBaseY = cy - 7.18;
    const zoneCore = grp(plateau, 0, coreBaseY, 0);

    const bezel = mkMesh(gCyl(0.36, 0.2, 0.16, 8), 0x8e7444, 0, 0.52, 0, zoneCore, 0x3b2a08, {
      roughness: 0.3,
      metalness: 0.76,
      tex: 'none',
    });
    bezel.castShadow = false;

    const coreCrystalOpts = {
      roughness: 0.14,
      metalness: 0.28,
      clearcoat: 0.88,
      emissiveIntensity: 0.85,
      flatShading: true,
      tex: 'none' as const,
    };
    const coreTop = mkMesh(gCone(0.46, 0.44, 6), zoneColor, 0, 0.22, 0, zoneCore, zoneColor, coreCrystalOpts);
    coreTop.castShadow = false;

    const coreBot = mkMesh(gCone(0.46, 1.35, 6), zoneColor, 0, -0.675, 0, zoneCore, zoneColor, coreCrystalOpts);
    coreBot.rotation.x = Math.PI;
    coreBot.castShadow = false;

    const coreRingOuter = mkMesh(gTorus(1.02, 0.036, 5, 18), zoneColor, 0, -0.06, 0, zoneCore, zoneColor, {
      roughness: 0.22,
      metalness: 0.35,
      emissiveIntensity: 0.72,
      tex: 'none',
    });
    coreRingOuter.rotation.set(Math.PI * 0.5 + 0.26, 0, 0.14);
    coreRingOuter.castShadow = false;

    const coreRingInner = mkMesh(gTorus(0.74, 0.024, 4, 14), 0xb88b3a, 0, -0.06, 0, zoneCore, 0x4d3408, {
      roughness: 0.3,
      metalness: 0.78,
      tex: 'none',
    });
    coreRingInner.rotation.set(Math.PI * 0.5 - 0.24, 0, -0.14);
    coreRingInner.castShadow = false;

    // Clean distant floating peak beyond deeper frontier plateaus (zi >= 2)
    if (zi >= 2 && zi % 2 === 0) {
      const flankSign = (zi / 2) & 1 ? -1 : 1;
      addDistantPeak(root, flankSign * 24, cy - 7.4, cz - 3, 12.2, 4.2, (zi + 1) % 4);
    }

    // Subtle carved martial arena ring on plateau floor
    const arenaRing = mkMesh(gTorus(4.78, 0.055, 4, 16), 0x5a5146, 0, cy + 0.015, 0, plateau, zoneColor, {
      roughness: 0.72,
      emissiveIntensity: 0.22,
      tex: 'stone',
    });
    arenaRing.rotation.x = Math.PI / 2;
    arenaRing.castShadow = false;
    arenaRing.receiveShadow = true;

    // Zone-themed shrines & clean obelisks around the outer rim (r ~ 4.45, clear of battle arena center)
    const themeIdx = zi % 4;
    const shrineAngles = [0.65, 2.55, -1.85];
    shrineAngles.forEach((ang, sIdx) => {
      const ox = Math.cos(ang) * 4.45;
      const oz = Math.sin(ang) * 4.45;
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

    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2 + (k % 2) * 0.2;
      const r = k < 4 ? k * 0.65 : k < 8 ? 2.8 + (k % 3) * 0.55 : 4.7 + (k % 2) * 0.7;
      const bx = Math.cos(a) * r;
      const bz = Math.sin(a) * r;
      const by = k < 4 ? 1.35 + (k % 2) * 0.4 : k < 8 ? 0.95 + (k % 3) * 0.3 : 0.45 + (k % 2) * 0.3;
      const rad = k < 4 ? 2.6 : k < 8 ? 2.2 : 1.8;
      const mesh = new THREE.Mesh(gIco(rad, 1), coreMistMat);
      mesh.position.set(bx, by, bz);
      const sx = rnd(1.2, 1.55);
      const sy = rnd(0.5, 0.74);
      const sz = rnd(1.2, 1.5);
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
        phase: k * 0.85,
        spd: rnd(0.2, 0.38),
        ampX: rnd(0.14, 0.28),
        ampY: rnd(0.04, 0.1),
        sx,
        sy,
        sz,
      });
    }
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + 0.35;
      const r = 5.0 + (k % 2) * 1.0;
      const bx = Math.cos(a) * r;
      const bz = Math.sin(a) * r;
      const by = 0.7 + (k % 3) * 0.5;
      const mesh = new THREE.Mesh(gIco(rnd(1.6, 2.2), 1), wispMistMat);
      mesh.position.set(bx, by, bz);
      const sx = rnd(1.25, 1.6);
      const sy = rnd(0.42, 0.62);
      const sz = rnd(1.15, 1.45);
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
        spd: rnd(0.22, 0.42),
        ampX: rnd(0.18, 0.34),
        ampY: rnd(0.05, 0.12),
        sx,
        sy,
        sz,
      });
    }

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
      core: zoneCore,
      coreBaseY,
      mist,
      puffs,
      coreMats: [coreMistMat, wispMistMat, mistRing.material as THREE.MeshStandardMaterial],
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
      if (zv.zi <= unlockedCount) {
        zv.core.rotation.y = time * 0.4 + zv.zi * 0.8;
        zv.core.position.y = zv.coreBaseY + Math.sin(time * 1.6 + zv.zi * 1.1) * 0.08;
      }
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

export interface EternalArenaIslandHandle {
  group: THREE.Group;
  position: [number, number, number];
  arenaHalf: number;
  getSurfaceY: () => number;
  update: (time: number, bestFloor: number, activeRun: boolean, realmColorHex?: number) => void;
}

export type EndlessTowerPagodaHandle = EternalArenaIslandHandle;

export function createEternalArenaIsland(scene: THREE.Scene): EternalArenaIslandHandle {
  const pos: [number, number, number] = [13.8, 0.9, -5.8];
  const root = grp(scene, pos[0], pos[1], pos[2]);

  // Floating Sky Island rock strata & underside spire matching Sect & Monster islands
  mkMesh(gBox(6.8, 0.34, 6.8), 0x456b5e, 0, -0.04, 0, root, 0x162922, {
    roughness: 0.84,
    metalness: 0.06,
    flatShading: true,
    tex: 'stone',
  });
  mkMesh(gBox(6.1, 0.24, 6.1), 0x566470, 0, -0.32, 0, root, 0, {
    roughness: 0.9,
    metalness: 0.04,
    flatShading: true,
    tex: 'stone',
  });
  mkMesh(gCyl(3.35, 2.05, 0.68, 8), 0x4a5562, 0, -0.76, 0, root, 0, {
    roughness: 0.92,
    metalness: 0.04,
    flatShading: true,
    tex: 'stone',
  });
  const underSpike = mkMesh(gCone(2.05, 2.65, 6), 0x3b444f, 0, -2.35, 0, root, 0x14202c, {
    roughness: 0.93,
    metalness: 0.04,
    flatShading: true,
    tex: 'stone',
  });
  underSpike.rotation.x = Math.PI;

  // Hovering Spirit Power Core beneath the island
  const core = mkMesh(gOcta(0.42, 0), 0x6ef2ff, 0, -3.9, 0, root, 0x24d2f0, {
    emissiveIntensity: 1.0,
    roughness: 0.2,
    metalness: 0.25,
    tex: 'none',
    unique: true,
  });

  // Stepped Square Martial Terrace & Carved Square Battleground (top surface y = 0.34 local)
  mkMesh(gBox(6.35, 0.16, 6.35), 0xcfc4aa, 0, 0.19, 0, root, 0, {
    roughness: 0.78,
    metalness: 0.06,
    flatShading: true,
    tex: 'stone',
  });
  mkMesh(gBox(5.75, 0.12, 5.75), 0xe4dac2, 0, 0.28, 0, root, 0, {
    roughness: 0.72,
    metalness: 0.07,
    flatShading: true,
    tex: 'stone',
  });
  // Recessed dark slate-jade square fighting mat
  const arenaFloor = mkMesh(gBox(5.15, 0.03, 5.15), 0x2f3d4a, 0, 0.335, 0, root, 0x101c26, {
    roughness: 0.82,
    metalness: 0.1,
    flatShading: true,
    tex: 'stone',
    unique: true,
  });
  arenaFloor.receiveShadow = true;

  // Golden-jade square border rails enclosing the battle arena
  const railMatOpts = {
    emissiveIntensity: 0.48,
    roughness: 0.35,
    metalness: 0.58,
    tex: 'none' as const,
  };
  const borderHalf = 2.62;
  mkMesh(gBox(5.38, 0.06, 0.12), 0xd8b154, 0, 0.355, -borderHalf, root, 0x6b4b12, railMatOpts);
  mkMesh(gBox(5.38, 0.06, 0.12), 0xd8b154, 0, 0.355, borderHalf, root, 0x6b4b12, railMatOpts);
  mkMesh(gBox(0.12, 0.06, 5.38), 0xd8b154, -borderHalf, 0.355, 0, root, 0x6b4b12, railMatOpts);
  mkMesh(gBox(0.12, 0.06, 5.38), 0xd8b154, borderHalf, 0.355, 0, root, 0x6b4b12, railMatOpts);

  // Flush center Martial Array rune ring & cross lines on the arena floor
  const centerRing = mkMesh(gTorus(1.18, 0.032, 4, 28), 0x66e8d4, 0, 0.356, 0, root, 0x28caa8, {
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.35,
    tex: 'none',
    unique: true,
  });
  centerRing.rotation.x = Math.PI / 2;
  mkMesh(gBox(2.2, 0.012, 0.045), 0x52c8b8, 0, 0.354, 0, root, 0x1a786c, {
    emissiveIntensity: 0.45,
    roughness: 0.4,
    tex: 'none',
  });
  mkMesh(gBox(0.045, 0.012, 2.2), 0x52c8b8, 0, 0.354, 0, root, 0x1a786c, {
    emissiveIntensity: 0.45,
    roughness: 0.4,
    tex: 'none',
  });

  // 4 Corner Jade Guard Pillars & Glowing Spirit Lanterns
  const cornerOrbs: THREE.Mesh[] = [];
  const corners: [number, number][] = [
    [-2.88, -2.88],
    [2.88, -2.88],
    [-2.88, 2.88],
    [2.88, 2.88],
  ];
  for (const [cx, cz] of corners) {
    mkMesh(gBox(0.46, 0.26, 0.46), 0x8d8370, cx, 0.42, cz, root, 0, { roughness: 0.85, tex: 'stone' });
    mkMesh(gCyl(0.13, 0.16, 0.92, 6), 0x3b6e5e, cx, 0.98, cz, root, 0x0f241e, {
      roughness: 0.72,
      metalness: 0.1,
      tex: 'stone',
    });
    mkMesh(gBox(0.32, 0.1, 0.32), 0xe0b653, cx, 1.47, cz, root, 0x5c410d, {
      roughness: 0.35,
      metalness: 0.65,
      tex: 'none',
    });
    const lantern = mkMesh(gOcta(0.16, 0), 0x7effdc, cx, 1.72, cz, root, 0x34e8b4, {
      emissiveIntensity: 0.95,
      roughness: 0.2,
      tex: 'none',
      unique: true,
    });
    cornerOrbs.push(lantern);
  }

  // Carved Stone Stele on North edge (back of arena)
  mkMesh(gBox(1.55, 0.22, 0.42), 0x867e6d, 0, 0.42, -3.12, root, 0, { roughness: 0.86, tex: 'stone' });
  mkMesh(gBox(1.1, 1.25, 0.22), 0x455360, 0, 1.12, -3.14, root, 0x172430, { roughness: 0.82, tex: 'stone' });
  mkMesh(gBox(0.76, 0.88, 0.25), 0x5ef0d0, 0, 1.14, -3.14, root, 0x26bfa0, {
    emissiveIntensity: 0.55,
    roughness: 0.35,
    tex: 'none',
  });
  mkMesh(gBox(1.38, 0.18, 0.34), 0x2d6050, 0, 1.82, -3.14, root, 0x102820, { roughness: 0.65, tex: 'none' });

  // Outer Floating Celestial Halo Ring around the Island
  const haloRing = mkMesh(gTorus(4.45, 0.048, 4, 36), 0x72ebff, 0, -0.02, 0, root, 0x26b4dc, {
    emissiveIntensity: 0.72,
    roughness: 0.28,
    metalness: 0.55,
    tex: 'none',
    unique: true,
  });
  haloRing.rotation.x = Math.PI / 2;

  const coreMat = core.material as THREE.MeshStandardMaterial;
  const ringMat = centerRing.material as THREE.MeshStandardMaterial;
  const haloMat = haloRing.material as THREE.MeshStandardMaterial;
  const orbMats = cornerOrbs.map((o) => o.material as THREE.MeshStandardMaterial);

  let currentSurfaceY = pos[1] + 0.35;

  const update = (time: number, bestFloor: number, activeRun: boolean, realmColorHex?: number) => {
    const bob = Math.sin(time * 1.15) * 0.045;
    root.position.y = pos[1] + bob;
    currentSurfaceY = root.position.y + 0.35;

    const speedMul = activeRun ? 2.2 : bestFloor > 0 ? 1.2 : 0.8;
    core.rotation.y = time * 0.9 * speedMul;
    core.position.y = -3.9 + Math.sin(time * 2.0) * 0.08;
    centerRing.rotation.z = time * 0.28 * speedMul;
    haloRing.rotation.z = -time * 0.16 * speedMul;

    if (realmColorHex != null && activeRun) {
      ringMat.color.setHex(realmColorHex);
      ringMat.emissive.setHex(realmColorHex);
      haloMat.color.setHex(realmColorHex);
      haloMat.emissive.setHex(realmColorHex);
    } else {
      ringMat.color.setHex(0x66e8d4);
      ringMat.emissive.setHex(0x28caa8);
      haloMat.color.setHex(0x72ebff);
      haloMat.emissive.setHex(0x26b4dc);
    }

    const pulse = 0.75 + Math.sin(time * 3.0) * 0.18 + (activeRun ? 0.55 : Math.min(0.35, bestFloor * 0.012));
    coreMat.emissiveIntensity = pulse;
    ringMat.emissiveIntensity = activeRun ? 0.95 + Math.sin(time * 4.2) * 0.2 : 0.52;
    haloMat.emissiveIntensity = activeRun ? 0.95 : 0.55 + Math.min(0.35, bestFloor * 0.01);

    for (let i = 0; i < cornerOrbs.length; i++) {
      cornerOrbs[i].rotation.y = time * 1.2 + i;
      cornerOrbs[i].position.y = 1.72 + Math.sin(time * 2.4 + i * 1.4) * 0.04;
      orbMats[i].emissiveIntensity = activeRun ? 1.35 + Math.sin(time * 4 + i) * 0.25 : 0.85;
    }
  };

  return {
    group: root,
    position: pos,
    arenaHalf: 2.35,
    getSurfaceY: () => currentSurfaceY,
    update,
  };
}

export const createEndlessTowerPagoda = createEternalArenaIsland;


