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
  const microStep = -0.04 + stepIdx * 0.005;
  const yaw = ((Math.abs(i * 11 + j * 5) % 6) / 6) * Math.PI * 0.5;

  // Crisp hexagonal low-poly meadow turf cap
  const topCap = mkMesh(gCyl(0.72, 0.67, 0.14, 6), grassCol, 0, -0.07 + microStep, 0, g, 0, {
    roughness: 0.86,
    metalness: 0.02,
    tex: 'grass',
    texRepeat: 1.4,
  });
  topCap.rotation.y = yaw;
  topCap.castShadow = false;

  // Rich earth stratum directly beneath turf
  const soilCol = (i + j) & 1 ? 0x6e543b : 0x634b34;
  const soil = mkMesh(gCyl(0.66, 0.52, 0.24, 6), soilCol, 0, -0.25 + microStep, 0, g, 0, {
    roughness: 0.9,
    metalness: 0.02,
    tex: 'stone',
  });
  soil.rotation.y = yaw + 0.3;
  soil.castShadow = false;

  // Clean shallow beveled rock cliff edge beneath soil (overlaps collar top -0.648 seamlessly)
  const rockCol = (i * 3 + j) & 1 ? 0x7a654f : 0x6b5844;
  const rockBase = mkMesh(gCyl(0.58, 0.42, 0.3, 6), rockCol, 0, -0.51 + microStep, 0, g, 0, {
    roughness: 0.92,
    metalness: 0.03,
    flatShading: true,
    tex: 'stone',
  });
  rockBase.rotation.y = yaw + 0.5;
  rockBase.castShadow = false;

  // Faceted surface details (stepping flagstones, wildflowers, low-poly moss, flat pebbles) seated flush on this tile's topCap
  const props = new THREE.Group();
  props.position.y = microStep;
  g.add(props);
  const mi = ((i % 3) + 3) % 3;
  const mj = ((j % 3) + 3) % 3;
  const onStreet = mi === 0 || mj === 0;
  const roll = Math.random();
  if (onStreet) {
    const stoneCols = [0xc4bba6, 0xb6ad98, 0xcfc6b2];
    if (mi === 0 && mj === 0) {
      const hub = mkMesh(gCyl(0.21, 0.225, 0.016, 8), 0xcbc2ae, 0, 0.01, 0, props, 0, {
        roughness: 0.88,
        tex: 'stone',
      });
      hub.castShadow = false;
      for (const [sx, sz] of [
        [0.34, 0],
        [-0.34, 0],
        [0, 0.34],
        [0, -0.34],
      ]) {
        const arm = mkMesh(gBox(0.17, 0.012, 0.17), pick(stoneCols), sx, 0.008, sz, props, 0, {
          roughness: 0.9,
          tex: 'stone',
        });
        arm.castShadow = false;
      }
    } else {
      for (let s = -1; s <= 1; s++) {
        const px = mi === 0 ? (s & 1) * 0.04 : s * 0.31;
        const pz = mj === 0 ? (s & 1) * 0.04 : s * 0.31;
        const st = mkMesh(
          gBox(mi === 0 ? 0.24 : 0.22, 0.012, mj === 0 ? 0.24 : 0.22),
          pick(stoneCols),
          px,
          0.008 + (s + 1) * 0.004,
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

  return { coneGroup, spire, isletsGroup, clouds, abyssMist };
}

export function buildFountainAndRiver(scene: THREE.Scene, FX: number, FZ: number) {
  const group = new THREE.Group();
  scene.add(group);

  // Wide stepped octagonal Jade Spirit Plaza (walkable outer terrace r ~0.62..1.45, pool at center)
  const plazaBase = mkMesh(gCyl(1.48, 1.54, 0.03, 8), 0x6f6858, FX, 0.005, FZ, group, 0, {
    roughness: 0.92,
    metalness: 0.04,
    tex: 'stone',
  });
  plazaBase.receiveShadow = true;
  plazaBase.castShadow = false;

  const plazaTerrace = mkMesh(gCyl(1.38, 1.44, 0.022, 8), 0x8d8573, FX, 0.021, FZ, group, 0, {
    roughness: 0.88,
    metalness: 0.05,
    tex: 'stone',
  });
  plazaTerrace.receiveShadow = true;
  plazaTerrace.castShadow = false;

  // Embedded multi-ritual Dao & spirit rune rings carved into the jade plaza floor
  const outerRune = mkMesh(gTorus(1.14, 0.014, 4, 32), 0xb8964c, FX, 0.025, FZ, group, 0x3b2c0c, {
    roughness: 0.35,
    metalness: 0.65,
    tex: 'none',
  });
  outerRune.rotation.x = Math.PI / 2;
  outerRune.castShadow = false;

  const midRune = mkMesh(gTorus(0.76, 0.012, 4, 24), 0x4fd2be, FX, 0.026, FZ, group, 0x104c46, {
    roughness: 0.25,
    metalness: 0.45,
    tex: 'none',
  });
  midRune.rotation.x = Math.PI / 2;
  midRune.castShadow = false;

  // 4 Spirit Jade Pillars on NE/SE/NW/SW plaza corners (clear of N/S/E cardinal ceremony/heal lanes & -X river)
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const px = FX + Math.cos(a) * 1.24;
    const pz = FZ + Math.sin(a) * 1.24;
    mkMesh(gCyl(0.055, 0.068, 0.06, 6), 0x7c7462, px, 0.056, pz, group, 0, { roughness: 0.9, tex: 'stone' });
    mkMesh(gCyl(0.032, 0.04, 0.2, 6), 0xb6ad98, px, 0.176, pz, group, 0, { roughness: 0.88, tex: 'stone' });
    const lantern = mkMesh(gOcta(0.042, 0), 0x62f2d2, px, 0.316, pz, group, 0x168872, {
      roughness: 0.18,
      emissiveIntensity: 0.85,
      tex: 'none',
    });
    lantern.castShadow = false;
  }

  // Central carved Spirit Qi Fountain basin
  mkMesh(gCyl(0.56, 0.6, 0.075, 8), 0x7c7462, FX, 0.055, FZ, group, 0, {
    roughness: 0.9,
    metalness: 0.04,
    tex: 'stone',
  });
  mkMesh(gCyl(0.49, 0.53, 0.06, 8), 0xa49b87, FX, 0.105, FZ, group, 0, {
    roughness: 0.88,
    metalness: 0.04,
    tex: 'stone',
  });
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
    const px = FX + Math.cos(a) * 0.46;
    const pz = FZ + Math.sin(a) * 0.46;
    mkMesh(gCyl(0.022, 0.026, 0.1, 6), 0xb3a994, px, 0.142, pz, group, 0, { roughness: 0.9, tex: 'stone' });
    mkMesh(gOcta(0.024, 0), 0x9b927f, px, 0.2, pz, group, 0, { tex: 'stone' });
  }

  const pool = mkMesh(gCyl(0.41, 0.41, 0.03, 8), 0x3ac0ff, FX, 0.128, FZ, group, 0x0d6890, {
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
    [0.19, 0.15, 1],
    [-0.17, -0.14, 0.82],
  ]) {
    const pad = mkMesh(gCyl(0.088 * sc, 0.088 * sc, 0.01, 6), 0x3ea855, FX + lx, 0.152, FZ + lz, group, 0, {
      tex: 'none',
    });
    pad.castShadow = false;
    const lotus = mkMesh(gOcta(0.038 * sc, 0), 0xffb5cb, FX + lx, 0.172, FZ + lz, group, 0x662238, {
      tex: 'none',
    });
    lotus.scale.y = 0.68;
    lotus.castShadow = false;
  }

  mkMesh(gCyl(0.11, 0.15, 0.14, 8), 0xb7ae9b, FX, 0.17, FZ, group, 0, { tex: 'stone' });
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

  const str = mkMesh(gBox(1.46, 0.016, 0.36), 0x3ec6ff, FX - 1.29, 0.048, FZ, group, 0x0c5b80, {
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
    for (let k = 0; k < 6; k++) {
      const bx = FX - 0.58 - k * 0.27 + rnd(-0.04, 0.04);
      const bank = mkMesh(
        gDodeca(rnd(0.065, 0.115), 0),
        pick([0x8b8476, 0x7a7365, 0x627854]),
        bx,
        0.036,
        FZ + s * (0.21 + rnd(-0.02, 0.03)),
        group,
        0,
        { roughness: 0.88, flatShading: true, tex: 'stone' }
      );
      bank.scale.set(rnd(1.2, 1.7), 0.5, rnd(0.75, 1.05));
      bank.castShadow = false;
    }
  }

  const fall = mkMesh(gBox(0.07, 1.75, 0.36), 0x82dcff, FX - 1.8, -0.82, FZ, group, 0x1b7496, {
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
    const d = mkMesh(gOcta(rnd(0.045, 0.08), 0), 0xf4fcff, FX - 1.85, -i * 0.18, FZ + rnd(-0.14, 0.14), group, 0x5599bb, {
      roughness: 0.2,
      metalness: 0.05,
      tex: 'none',
    });
    d.castShadow = false;
    drops.push(d);
  }

  return { group, str, fall, drops, crystal, ring };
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
        zv.coreMats[2].opacity = 0.55 * zv.mistAmt;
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
  const pos: [number, number, number] = [13.8, 0.9, -5.8];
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

  // Ancient weathered basalt & dark moss floating plateau matching Monster Islands style
  const rimSlab = mkMesh(gBox(7.85, 0.28, 7.85), 0x45493a, 0, -0.02, 0, root, 0x10130e, mossRockOpts);
  rimSlab.receiveShadow = true;
  rimSlab.castShadow = false;
  // Cracked, shifted lower stone strata with uneven erosion
  const s1 = mkMesh(gBox(7.35, 0.3, 7.25), 0x4a433b, -0.08, -0.3, 0.06, root, 0, stoneRockOpts);
  s1.rotation.y = 0.03;
  const s2 = mkMesh(gBox(6.45, 0.38, 6.55), 0x3b352f, 0.1, -0.62, -0.05, root, 0, stoneRockOpts);
  s2.rotation.y = -0.04;
  mkMesh(gCyl(3.55, 2.05, 0.86, 7), 0x35312e, 0, -1.12, 0, root, 0, stoneRockOpts);
  const underSpike = mkMesh(gCone(2.15, 3.25, 6), 0x2d2927, 0, -2.92, 0, root, 0x140f0c, stoneRockOpts);
  underSpike.rotation.x = Math.PI;
  underSpike.rotation.y = 0.4;

  // Jagged crumbling rock buttresses & hanging shards beneath the ruined island
  const flankSpecs: [number, number, number, number, number, number][] = [
    [2.35, 1.55, 1.25, 2.35, 0x463e37, 0.12],
    [-2.4, 1.75, 1.18, 2.65, 0x38322d, -0.1],
    [2.15, -2.15, 1.05, 1.95, 0x423a33, 0.08],
    [-2.25, -1.95, 1.32, 2.55, 0x332e2a, -0.14],
    [0.15, 2.65, 0.88, 1.55, 0x3f3831, 0.06],
  ];
  for (const [fx, fz, fr, fh, col, tilt] of flankSpecs) {
    const crag = mkMesh(gCone(fr, fh, 5), col, fx, -0.95 - fh * 0.42, fz, root, 0, stoneRockOpts);
    crag.rotation.set(Math.PI + tilt, Math.atan2(fz, fx), -tilt * 0.6);
    crag.castShadow = false;
  }

  // Orbiting fractured stone debris chunks floating around the ruined chasm edge
  const debrisChunks: { mesh: THREE.Mesh; ang: number; rad: number; baseY: number; spd: number }[] = [];
  for (let d = 0; d < 10; d++) {
    const ang = (d / 10) * Math.PI * 2 + 0.25;
    const rad = 4.65 + (d % 3) * 0.55;
    const baseY = -0.75 + (d % 4) * 0.42;
    const size = 0.18 + (d % 3) * 0.08;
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

  // Static energy crystal cluster embedded halfway inside the broken underside rock tip (y = -4.545)
  const coreGroup = grp(root, 0, -4.12, 0);
  const coreMats = buildEmbeddedCrystalCore(coreGroup, 0xff8c3a, 0xd44b18, 0.96, 0xffaa55, true);

  // Broken mossy stepping stones drifting WSW toward the main island
  const bridgeSteps: [number, number, number, number, number][] = [
    [-4.9, -0.08, 0.6, 0.6, 0.08],
    [-6.25, -0.22, 1.18, 0.5, -0.11],
    [-7.55, -0.4, 1.72, 0.44, 0.12],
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

  // Stepped Weathered Stone Terrace (ancient worn battle arena: top surface y = 0.35 local)
  const terrace1 = mkMesh(gBox(7.25, 0.18, 7.25), 0x544e44, 0, 0.17, 0, root, 0, stoneRockOpts);
  terrace1.receiveShadow = true;
  const terrace2 = mkMesh(gBox(6.62, 0.13, 6.62), 0x464139, 0, 0.28, 0, root, 0, stoneRockOpts);
  terrace2.receiveShadow = true;

  // Recessed ancient cracked ash-slate fighting mat (5.92 x 5.92)
  const arenaFloor = mkMesh(gBox(5.92, 0.036, 5.92), 0x242220, 0, 0.324, 0, root, 0x0b0a09, {
    roughness: 0.92,
    metalness: 0.06,
    flatShading: true,
    tex: 'stone',
    unique: true,
  });
  arenaFloor.receiveShadow = true;

  // Weathered chipped flagstone slabs with subtle random settle tilts & mossy crack gaps
  const tilePalette = [0x3d3a34, 0x35332d, 0x433f37, 0x383a31];
  for (let gx = 0; gx < 4; gx++) {
    for (let gz = 0; gz < 4; gz++) {
      const ix = -2.1 + gx * 1.4;
      const iz = -2.1 + gz * 1.4;
      const hash = (gx * 13 + gz * 7) % 11;
      const chipped = hash === 3 || hash === 8;
      const sx = chipped ? 1.2 : 1.3;
      const sz = hash === 5 ? 1.18 : 1.29;
      const tile = mkMesh(
        gBox(sx, 0.014, sz),
        tilePalette[(gx + gz * 3) % tilePalette.length],
        ix + ((hash % 3) - 1) * 0.02,
        0.36 + (hash === 2 ? -0.002 : hash === 6 ? 0.002 : 0),
        iz + (((gx + gz) % 3) - 1) * 0.02,
        root,
        0,
        stoneRockOpts
      );
      tile.rotation.set(
        hash === 2 ? 0.014 : hash === 9 ? -0.012 : 0,
        ((hash % 5) - 2) * 0.015,
        hash === 6 ? 0.014 : 0
      );
      tile.receiveShadow = true;
      tile.castShadow = false;
    }
  }

  // Moss patches & fallen rubble clumps along the outer corners (clear of combat center)
  const mossSpots: [number, number, number, number][] = [
    [-2.72, -2.55, 0.42, 0.34],
    [2.65, -2.62, 0.48, 0.3],
    [-2.62, 2.68, 0.38, 0.36],
    [2.72, 2.52, 0.44, 0.32],
    [-2.8, 0.55, 0.28, 0.42],
    [2.78, -0.45, 0.3, 0.4],
  ];
  for (const [mx, mz, sx, sz] of mossSpots) {
    const patch = mkMesh(gBox(sx, 0.022, sz), 0x3b4e30, mx, 0.374, mz, root, 0, mossRockOpts);
    patch.rotation.y = mx * 0.6 + mz * 0.4;
    patch.castShadow = false;
    patch.receiveShadow = true;
  }

  const rubbleSpots: [number, number, number][] = [
    [-2.68, -1.92, 0.14],
    [2.56, -2.18, 0.17],
    [2.74, 1.88, 0.15],
    [-2.58, 2.1, 0.13],
    [1.82, 2.86, 0.16],
    [-1.92, -2.84, 0.15],
  ];
  for (let i = 0; i < rubbleSpots.length; i++) {
    const [rx, rz, rr] = rubbleSpots[i];
    const rock = mkMesh(gDodeca(rr, 0), i & 1 ? 0x565047 : 0x454038, rx, 0.37 + rr * 0.42, rz, root, 0, stoneRockOpts);
    rock.scale.set(1.25, 0.68, 0.92);
    rock.rotation.set(i * 0.4, i * 1.1, i * 0.3);
    rock.castShadow = false;
  }

  // Crumbled, gap-toothed stone border rails (broken segments & leaning chunks)
  const borderHalf = 3.0;
  const railSegments: [number, number, number, number, number, number, number][] = [
    // [x, z, w, h, d, rotY, rotZ]
    [-1.95, -borderHalf, 1.9, 0.16, 0.22, 0.02, 0.03],
    [1.92, -borderHalf, 1.85, 0.16, 0.22, -0.04, -0.05],
    [-1.8, borderHalf, 2.05, 0.14, 0.22, -0.03, 0.02],
    [1.75, borderHalf, 1.65, 0.12, 0.22, 0.06, -0.06],
    [-borderHalf, -1.7, 0.22, 0.15, 2.0, 0.03, 0],
    [-borderHalf, 1.8, 0.22, 0.12, 1.85, -0.05, 0],
    [borderHalf, -1.55, 0.22, 0.16, 2.2, -0.02, 0],
    [borderHalf, 1.95, 0.22, 0.11, 1.45, 0.06, 0],
  ];
  for (const [rx, rz, rw, rh, rd, ry, rzz] of railSegments) {
    const seg = mkMesh(gBox(rw, rh, rd), 0x564f45, rx, 0.345 + rh * 0.5, rz, root, 0, stoneRockOpts);
    seg.rotation.set(0, ry, rzz);
    seg.castShadow = false;
    seg.receiveShadow = true;
  }

  // Dim ancient etched battle rune lines across the worn floor (raised cleanly above tilted flagstones)
  const crackLineOpts = { emissiveIntensity: 0.42, roughness: 0.65, metalness: 0.18, tex: 'none' as const };
  mkMesh(gBox(4.7, 0.008, 0.042), 0x7c4a2e, 0, 0.382, 0, root, 0x9c461c, crackLineOpts);
  mkMesh(gBox(0.042, 0.008, 4.7), 0x7c4a2e, 0, 0.387, 0, root, 0x9c461c, crackLineOpts);

  // Flush cracked center Martial Seal ring & fractured octagonal inner seal
  const centerRing = mkMesh(gTorus(1.22, 0.042, 4, 24), 0xc46b38, 0, 0.385, 0, root, 0xb84a18, {
    emissiveIntensity: 0.52,
    roughness: 0.55,
    metalness: 0.25,
    tex: 'none',
    unique: true,
  });
  centerRing.rotation.x = Math.PI / 2;
  const innerSqRing = mkMesh(gTorus(0.7, 0.028, 4, 8), 0x8f6b46, 0, 0.39, 0, root, 0x8a4218, {
    emissiveIntensity: 0.46,
    roughness: 0.58,
    metalness: 0.35,
    tex: 'none',
    unique: true,
  });
  innerSqRing.rotation.x = Math.PI / 2;

  // Worn cracked entrance steps on South & West sides
  for (let st = 0; st < 2; st++) {
    const sStep = mkMesh(gBox(1.85 - st * 0.2, 0.11, 0.3), 0x524b41, 0, 0.14 + st * 0.1, 3.45 - st * 0.22, root, 0, stoneRockOpts);
    sStep.rotation.z = st === 0 ? -0.02 : 0.015;
    const wStep = mkMesh(gBox(0.3, 0.11, 1.7 - st * 0.2), 0x524b41, -3.45 + st * 0.22, 0.14 + st * 0.1, 0, root, 0, stoneRockOpts);
    wStep.rotation.x = st === 0 ? 0.02 : -0.015;
  }

  // 4 Ruined Crumbling Corner Pillars with Dark-Iron Monster Soul Braziers (asymmetric heights & lean)
  const cornerOrbs: THREE.Mesh[] = [];
  const orbBaseY: number[] = [];
  const corners: [number, number, number, number, number][] = [
    // [x, z, pillarH, tiltX, tiltZ]
    [-3.22, -3.22, 1.18, 0.05, 0.07],
    [3.22, -3.22, 0.96, -0.04, -0.08],
    [-3.22, 3.22, 0.82, 0.06, -0.05],
    [3.22, 3.22, 1.12, -0.05, 0.04],
  ];
  for (let i = 0; i < corners.length; i++) {
    const [cx, cz, ph, tx, tz] = corners[i];
    const pil = grp(root, cx, 0.34, cz);
    mkMesh(gBox(0.62, 0.28, 0.62), 0x4f4940, 0, 0.12, 0, pil, 0, stoneRockOpts);
    const shaft = grp(pil, 0, 0.24, 0);
    shaft.rotation.set(tx, i * 0.4, tz);
    mkMesh(gCyl(0.17, 0.23, ph, 6), i % 2 === 0 ? 0x433e37 : 0x3b3d35, 0, ph * 0.5, 0, shaft, 0, stoneRockOpts);
    // Iron collar & jagged brazier bowl
    mkMesh(gCyl(0.28, 0.18, 0.14, 6), 0x342f2c, 0, ph + 0.08, 0, shaft, 0, rustedIronOpts);
    const bowl = mkMesh(gTorus(0.24, 0.036, 4, 6), 0x52453a, 0, ph + 0.16, 0, shaft, 0, rustedIronOpts);
    bowl.rotation.x = Math.PI / 2;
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
  const fallen = mkMesh(gCyl(0.16, 0.18, 0.42, 6), 0x4c463d, -2.65, 0.5, 3.22, root, 0, stoneRockOpts);
  fallen.rotation.set(Math.PI / 2 - 0.12, 0.5, 0.25);

  // Ancient Crumbled North Monster-Style Gate Archway & Fractured Rune Monolith Stele
  const northZ = -3.44;
  mkMesh(gBox(3.55, 0.26, 0.78), 0x443e36, 0, 0.44, northZ, root, 0, stoneRockOpts);
  // Mossy base cushions on gate
  mkMesh(gBox(0.85, 0.08, 0.42), 0x3b4e30, -1.25, 0.58, northZ + 0.22, root, 0, mossRockOpts);
  mkMesh(gBox(0.75, 0.07, 0.38), 0x3b4e30, 1.18, 0.58, northZ + 0.2, root, 0, mossRockOpts);

  // Asymmetric eroded dark stone monolith pillars (left taller, right slightly fractured shorter)
  const leftPil = grp(root, -1.24, 0.56, northZ);
  leftPil.rotation.z = -0.04;
  mkMesh(gBox(0.46, 2.28, 0.46), 0x3f3a34, 0, 1.14, 0, leftPil, 0, stoneRockOpts);
  mkMesh(gBox(0.54, 0.18, 0.54), 0x524b41, 0, 2.28, 0, leftPil, 0, stoneRockOpts);
  // Carved monster fang horn on left cap
  const hornL = mkMesh(gCone(0.12, 0.48, 5), 0x2c2826, -0.1, 2.58, 0, leftPil, 0, stoneRockOpts);
  hornL.rotation.z = 0.34;

  const rightPil = grp(root, 1.24, 0.56, northZ);
  rightPil.rotation.z = 0.055;
  mkMesh(gBox(0.46, 1.98, 0.46), 0x3a3630, 0, 0.99, 0, rightPil, 0, stoneRockOpts);
  mkMesh(gBox(0.52, 0.16, 0.52), 0x4c463d, 0, 1.98, 0, rightPil, 0, stoneRockOpts);
  const hornR = mkMesh(gCone(0.11, 0.36, 5), 0x2c2826, 0.12, 2.2, 0, rightPil, 0, stoneRockOpts);
  hornR.rotation.z = -0.45;

  // Heavy fractured stone lintel slab resting slightly crooked atop the monoliths
  const lintel = mkMesh(gBox(2.95, 0.34, 0.52), 0x4a433a, -0.14, 2.74, northZ, root, 0, stoneRockOpts);
  lintel.rotation.z = -0.095;
  // Jagged iron crest spikes along the crooked lintel
  for (const sx of [-1.05, -0.35, 0.32, 0.85]) {
    const spike = mkMesh(gCone(0.08, 0.34 + (sx === -0.35 ? 0.14 : 0), 4), 0x38312b, sx, 2.98 - sx * 0.09, northZ, root, 0, rustedIronOpts);
    spike.rotation.z = -0.095;
  }

  // Cracked Ancient Rune Monolith Stele centered inside the ruined archway
  const steleBody = mkMesh(gBox(1.16, 1.52, 0.22), 0x2f2d2a, 0, 1.32, northZ - 0.05, root, 0x100c0a, stoneRockOpts);
  steleBody.rotation.z = 0.03;
  steleBody.castShadow = false;
  // Glowing rune fissure carved vertically into the stele
  const steleCore = mkMesh(gBox(0.24, 1.06, 0.25), 0xff8c3a, 0.02, 1.34, northZ - 0.05, root, 0xd4501c, {
    emissiveIntensity: 0.72,
    roughness: 0.42,
    tex: 'none',
    unique: true,
  });
  steleCore.rotation.z = 0.03;

  // Fractured Outer Rune Arc segments drifting around the perimeter (instead of a sleek continuous ring)
  const haloGroup = grp(root, 0, -0.04, 0);
  const haloMats: THREE.MeshStandardMaterial[] = [];
  for (let s = 0; s < 5; s++) {
    const arc = mkMesh(
      gTorus(5.05, 0.048, 4, 10, Math.PI * 0.24),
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

  let currentSurfaceY = pos[1] + 0.374;
  let lastCoreAccent = -1;
  let lastCoreEmissive = -1;
  let lastArenaActive: boolean | null = null;

  const update = (time: number, bestFloor: number, activeRun: boolean, realmColorHex?: number) => {
    const bob = Math.sin(time * 1.05) * 0.045;
    root.position.y = pos[1] + bob;
    currentSurfaceY = root.position.y + 0.374;

    const speedMul = activeRun ? 2.0 : bestFloor > 0 ? 1.1 : 0.72;
    centerRing.rotation.z = time * 0.18 * speedMul;
    innerSqRing.rotation.z = -time * 0.14 * speedMul;
    haloGroup.rotation.y = -time * 0.09 * speedMul;

    for (let d = 0; d < debrisChunks.length; d++) {
      const ch = debrisChunks[d];
      const a = ch.ang + time * ch.spd * (d & 1 ? 1 : -1);
      ch.mesh.position.set(
        Math.cos(a) * ch.rad,
        ch.baseY + Math.sin(time * 1.3 + d) * 0.12,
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
    arenaHalf: 2.68,
    getSurfaceY: () => currentSurfaceY,
    update,
  };
}

export const createEndlessTowerPagoda = createEternalArenaIsland;



