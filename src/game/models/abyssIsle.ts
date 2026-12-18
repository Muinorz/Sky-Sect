import * as THREE from 'three';
import type { AbyssMonsterKind, AbyssPhaseId } from '../../types/game';
import {
  ABYSS_CHEST_SLOTS,
  ABYSS_ISLE_POS,
  ABYSS_ISLE_SURFACE_Y,
  ABYSS_OBELISK_LOCAL,
  getAbyssPhaseDef,
} from '../abyss';
import { registerProceduralTexture, SURFACE_OVERLAY_MAT } from '../materials';
import { applyMonsterVisualFade } from '../monsterLifecycleAnim';

// Module-scope reusable scratch objects (zero per-frame GC allocations)
const _dummy = new THREE.Object3D();
const _colA = new THREE.Color();
const _colB = new THREE.Color();
const _up = new THREE.Vector3(0, 1, 0);
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _quat = new THREE.Quaternion();

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let cachedFloorTex: THREE.CanvasTexture | null = null;
let cachedFloorEmissive: THREE.CanvasTexture | null = null;

function createEclipseFloorTextures(): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
  if (cachedFloorTex && cachedFloorEmissive) {
    return { map: cachedFloorTex, emissiveMap: cachedFloorEmissive };
  }
  const size = 1024;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const rand = seededRand(907731);

  const cMap = document.createElement('canvas');
  cMap.width = size;
  cMap.height = size;
  const ctx = cMap.getContext('2d')!;

  const cEm = document.createElement('canvas');
  cEm.width = size;
  cEm.height = size;
  const ectx = cEm.getContext('2d')!;
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);

  // Rich volcanic obsidian-slate base gradient (readable twilight contrast, not crushed black)
  const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.5);
  bg.addColorStop(0.0, '#362d42');
  bg.addColorStop(0.24, '#2a2434');
  bg.addColorStop(0.58, '#23222d');
  bg.addColorStop(0.86, '#1c1d26');
  bg.addColorStop(1.0, '#14151c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Concentric carved stone flagstones
  const ringRadii = [92, 165, 245, 330, 415, 488];
  for (let ri = 0; ri < ringRadii.length; ri++) {
    const r = ringRadii[ri];
    ctx.strokeStyle = 'rgba(10, 10, 16, 0.72)';
    ctx.lineWidth = ri === 0 || ri === 2 ? 5 : 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(148, 138, 172, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 3, 0, Math.PI * 2);
    ctx.stroke();

    const segs = 12 + ri * 8;
    const prevR = ri === 0 ? 36 : ringRadii[ri - 1];
    for (let si = 0; si < segs; si++) {
      const a = (si / segs) * Math.PI * 2 + (ri % 2) * (Math.PI / segs);
      ctx.strokeStyle = 'rgba(12, 11, 18, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * prevR, cy + Math.sin(a) * prevR);
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.stroke();
    }
  }

  // Subtle weathered stone speckles & ash patches
  for (let i = 0; i < 1600; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * (size * 0.49);
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    const rad = 1.2 + rand() * 3.8;
    ctx.fillStyle = rand() < 0.5 ? 'rgba(205, 198, 224, 0.06)' : 'rgba(10, 8, 14, 0.14)';
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glowing arcane rune rings (drawn to emissiveMap in crisp white so material.emissive tints cleanly by phase!)
  const drawRuneRing = (r: number, lineW: number, alpha: number, glyphs: number) => {
    ctx.strokeStyle = `rgba(218, 184, 118, ${(alpha * 0.55).toFixed(2)})`;
    ctx.lineWidth = lineW + 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ectx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
    ectx.lineWidth = lineW;
    ectx.beginPath();
    ectx.arc(cx, cy, r, 0, Math.PI * 2);
    ectx.stroke();

    for (let g = 0; g < glyphs; g++) {
      const a = (g / glyphs) * Math.PI * 2;
      const gx = cx + Math.cos(a) * (r + 12);
      const gy = cy + Math.sin(a) * (r + 12);
      ectx.save();
      ectx.translate(gx, gy);
      ectx.rotate(a + Math.PI / 2);
      ectx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.85).toFixed(2)})`;
      ectx.lineWidth = 2;
      // Stylized trigram / ancient talisman glyph
      ectx.beginPath();
      ectx.moveTo(-6, -5);
      ectx.lineTo(6, -5);
      if (g % 2 === 0) {
        ectx.moveTo(-6, 0);
        ectx.lineTo(-1.5, 0);
        ectx.moveTo(1.5, 0);
        ectx.lineTo(6, 0);
      } else {
        ectx.moveTo(-6, 0);
        ectx.lineTo(6, 0);
      }
      ectx.moveTo(-4, 5);
      ectx.lineTo(4, 5);
      ectx.stroke();
      ectx.restore();
    }
  };

  drawRuneRing(116, 4.0, 0.9, 16);
  drawRuneRing(202, 2.5, 0.55, 24);
  drawRuneRing(342, 3.6, 0.78, 36);
  drawRuneRing(446, 2.6, 0.52, 0);

  // 3 primary glowing ley-line causeways connecting center altar to the 3 Eclipse Obelisks
  const obAngles = [-Math.PI / 6, (-5 * Math.PI) / 6, Math.PI / 2];
  for (const ang of obAngles) {
    const x0 = cx + Math.cos(ang) * 86;
    const y0 = cy + Math.sin(ang) * 86;
    const x1 = cx + Math.cos(ang) * 342;
    const y1 = cy + Math.sin(ang) * 342;

    // Gold-inlaid causeway borders
    const nx = -Math.sin(ang);
    const ny = Math.cos(ang);
    ctx.strokeStyle = 'rgba(202, 164, 96, 0.42)';
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    ctx.strokeStyle = '#2d2638';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    ectx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ectx.lineWidth = 6;
    ectx.beginPath();
    ectx.moveTo(x0, y0);
    ectx.lineTo(x1, y1);
    ectx.stroke();

    // Parallel thin runes
    for (const side of [-1, 1]) {
      ectx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
      ectx.lineWidth = 2;
      ectx.beginPath();
      ectx.moveTo(x0 + nx * side * 12, y0 + ny * side * 12);
      ectx.lineTo(x1 + nx * side * 12, y1 + ny * side * 12);
      ectx.stroke();
    }

    // Obelisk sigil pad
    ectx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ectx.lineWidth = 4;
    ectx.beginPath();
    ectx.arc(x1, y1, 44, 0, Math.PI * 2);
    ectx.stroke();
  }

  // Jagged branching volcanic/void fissures radiating across the plateau
  for (let fi = 0; fi < 14; fi++) {
    let ang = (fi / 14) * Math.PI * 2 + (rand() - 0.5) * 0.25;
    let px = cx + Math.cos(ang) * (102 + rand() * 35);
    let py = cy + Math.sin(ang) * (102 + rand() * 35);
    ectx.beginPath();
    ectx.moveTo(px, py);
    ctx.beginPath();
    ctx.moveTo(px, py);
    const steps = 6 + Math.floor(rand() * 5);
    for (let s = 0; s < steps; s++) {
      ang += (rand() - 0.5) * 0.55;
      const len = 34 + rand() * 44;
      px += Math.cos(ang) * len;
      py += Math.sin(ang) * len;
      ectx.lineTo(px, py);
      ctx.lineTo(px, py);
    }
    ctx.strokeStyle = 'rgba(12, 8, 16, 0.88)';
    ctx.lineWidth = 6.5;
    ctx.stroke();

    ectx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ectx.lineWidth = 2.4;
    ectx.stroke();
  }

  cachedFloorTex = registerProceduralTexture(new THREE.CanvasTexture(cMap), true);
  cachedFloorEmissive = registerProceduralTexture(new THREE.CanvasTexture(cEm), false);
  return { map: cachedFloorTex, emissiveMap: cachedFloorEmissive };
}

export interface ObeliskVisual {
  id: number;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  crystal: THREE.Mesh;
  ring: THREE.Mesh;
  beam: THREE.Mesh;
  tether: THREE.Mesh;
  crystalMat: THREE.MeshStandardMaterial;
  beamMat: THREE.MeshBasicMaterial;
  tetherMat: THREE.MeshBasicMaterial;
  padMat: THREE.MeshStandardMaterial;
  localX: number;
  localZ: number;
}

export interface ChestVisual {
  slotIdx: number;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  diamond: THREE.Mesh;
  glowMat: THREE.MeshStandardMaterial;
  auraMat: THREE.MeshBasicMaterial;
}

export interface EclipseIsleHandle {
  group: THREE.Group;
  position: readonly [number, number, number];
  surfaceY: number;
  obelisks: ObeliskVisual[];
  chests: ChestVisual[];
  altarHitMesh: THREE.Mesh;
  clickTargets: THREE.Object3D[];
  update: (
    dt: number,
    time: number,
    phase: AbyssPhaseId,
    obeliskLit: boolean[],
    activeChestSlots: Set<number>,
    bossAlive: boolean,
    isPerfLow: boolean
  ) => void;
  dispose: () => void;
}

interface FloatingRock {
  mesh: THREE.Mesh;
  ang: number;
  rad: number;
  baseY: number;
  spd: number;
  bobAmp: number;
  bobSpd: number;
  rx: number;
  ry: number;
}

export function createEclipseIsle(scene: THREE.Scene): EclipseIsleHandle {
  const root = new THREE.Group();
  root.name = 'eclipse_isle_root';
  root.position.set(ABYSS_ISLE_POS[0], ABYSS_ISLE_POS[1], ABYSS_ISLE_POS[2]);
  root.visible = false;
  scene.add(root);

  const rand = seededRand(441982);
  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const trackG = <T extends THREE.BufferGeometry>(g: T): T => {
    ownedGeos.push(g);
    return g;
  };
  const trackM = <T extends THREE.Material>(m: T): T => {
    ownedMats.push(m);
    return m;
  };

  // Shared PBR materials with calibrated roughness/metalness contrast
  const { map: floorMap, emissiveMap: floorEm } = createEclipseFloorTextures();
  const matObsidian = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x262430,
      roughness: 0.84,
      metalness: 0.16,
      flatShading: true,
    })
  );
  const matObsidianDark = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x181722,
      roughness: 0.9,
      metalness: 0.1,
      flatShading: true,
    })
  );
  const matSlate = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x353144,
      roughness: 0.78,
      metalness: 0.18,
      flatShading: true,
    })
  );
  const matGold = trackM(
    new THREE.MeshStandardMaterial({
      color: 0xc99c4a,
      roughness: 0.34,
      metalness: 0.84,
      flatShading: true,
    })
  );
  const matIron = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x3d3b4a,
      roughness: 0.46,
      metalness: 0.74,
      flatShading: true,
    })
  );
  const matFloor = trackM(
    new THREE.MeshStandardMaterial({
      map: floorMap,
      emissive: new THREE.Color(0x38d9c0),
      emissiveMap: floorEm,
      emissiveIntensity: 0.75,
      roughness: 0.72,
      metalness: 0.18,
    })
  );
  const matAccentEm = trackM(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(0x38d9c0),
      emissiveIntensity: 1.35,
      roughness: 0.25,
      metalness: 0.15,
    })
  );
  const matCrystalInst = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x9b87c7,
      emissive: new THREE.Color(0x38d9c0),
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.3,
      flatShading: true,
    })
  );
  const matEmber = trackM(
    new THREE.MeshBasicMaterial({
      color: 0x7ef2e0,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const matCorona = trackM(
    new THREE.MeshBasicMaterial({
      color: 0x38d9c0,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const matVoidCore = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x09080f,
      roughness: 0.18,
      metalness: 0.65,
      emissive: new THREE.Color(0x1b102c),
      emissiveIntensity: 0.55,
    })
  );

  // 1. GRAND STEPPED FLOATING PLATEAU (playable radius ~16.0, massive dramatic underside spire)
  const topDisc = new THREE.Mesh(trackG(new THREE.CircleGeometry(16.2, 40)), matFloor);
  topDisc.rotation.x = -Math.PI / 2;
  topDisc.position.y = 0.14;
  topDisc.receiveShadow = true;
  root.add(topDisc);

  const rimCyl = new THREE.Mesh(trackG(new THREE.CylinderGeometry(16.65, 16.05, 0.55, 16)), matObsidian);
  rimCyl.position.y = -0.16;
  rimCyl.receiveShadow = true;
  root.add(rimCyl);

  const goldTrimRing = new THREE.Mesh(
    trackG(new THREE.TorusGeometry(16.25, 0.14, 6, 32)),
    matGold
  );
  goldTrimRing.rotation.x = Math.PI / 2;
  goldTrimRing.position.y = 0.14;
  root.add(goldTrimRing);

  // Lower carved strata tiers
  const tier1 = new THREE.Mesh(trackG(new THREE.CylinderGeometry(15.2, 11.8, 2.2, 12)), matSlate);
  tier1.position.y = -1.5;
  tier1.rotation.y = 0.18;
  root.add(tier1);

  const tier2 = new THREE.Mesh(trackG(new THREE.CylinderGeometry(11.4, 6.2, 3.8, 9)), matObsidian);
  tier2.position.y = -4.4;
  tier2.rotation.y = -0.25;
  root.add(tier2);

  // Massive inverted jagged abyssal spire cone
  const mainSpire = new THREE.Mesh(trackG(new THREE.ConeGeometry(6.4, 13.5, 7)), matObsidianDark);
  mainSpire.rotation.x = Math.PI;
  mainSpire.rotation.y = 0.5;
  mainSpire.position.y = -12.8;
  root.add(mainSpire);

  // Flanking jagged downward crags beneath the island
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + (rand() - 0.5) * 0.22;
    const rad = 7.8 + rand() * 3.8;
    const h = 5.5 + rand() * 5.2;
    const r = 1.9 + rand() * 1.4;
    const crag = new THREE.Mesh(
      trackG(new THREE.ConeGeometry(r, h, 5)),
      i % 2 === 0 ? matObsidian : matObsidianDark
    );
    crag.position.set(Math.cos(a) * rad, -2.4 - h * 0.42, Math.sin(a) * rad);
    crag.rotation.set(Math.PI + (rand() - 0.5) * 0.22, a, (rand() - 0.5) * 0.22);
    root.add(crag);
  }

  // Glowing underside rift-core cluster
  const underCore = new THREE.Mesh(trackG(new THREE.OctahedronGeometry(1.75, 0)), matAccentEm);
  underCore.position.y = -18.2;
  underCore.scale.set(1, 1.8, 1);
  root.add(underCore);

  // 2. INSTANCED HEXAGONAL BASALT COLUMNS RINGING THE CLIFF EDGE (56 pillars)
  const basaltCount = 56;
  const basaltGeo = trackG(new THREE.CylinderGeometry(0.62, 0.72, 1.0, 6));
  const basaltInst = new THREE.InstancedMesh(basaltGeo, matObsidian, basaltCount);
  basaltInst.castShadow = false;
  basaltInst.receiveShadow = true;
  for (let i = 0; i < basaltCount; i++) {
    const a = (i / basaltCount) * Math.PI * 2;
    // Leave clean gaps at the 4 diagonal gates & south approach
    const isTall = i % 7 === 0 || i % 7 === 1;
    const rad = 16.55 + (i % 3) * 0.48;
    const h = isTall ? 2.4 + rand() * 2.6 : 1.0 + rand() * 1.65;
    _dummy.position.set(Math.cos(a) * rad, 0.14 + h * 0.22 - 0.55, Math.sin(a) * rad);
    _dummy.rotation.set((rand() - 0.5) * 0.16, a, (rand() - 0.5) * 0.16);
    _dummy.scale.set(0.75 + rand() * 0.55, h, 0.75 + rand() * 0.55);
    _dummy.updateMatrix();
    basaltInst.setMatrixAt(i, _dummy.matrix);
  }
  basaltInst.instanceMatrix.needsUpdate = true;
  root.add(basaltInst);

  // 3. INSTANCED GLOWING RIFT CRYSTALS AROUND OUTER OUTCROPS (36 shards)
  const crystalCount = 36;
  const crystalGeo = trackG(new THREE.ConeGeometry(0.28, 1.45, 5));
  crystalGeo.translate(0, 0.72, 0);
  const crystalInst = new THREE.InstancedMesh(crystalGeo, matCrystalInst, crystalCount);
  crystalInst.castShadow = false;
  for (let i = 0; i < crystalCount; i++) {
    const cluster = Math.floor(i / 3);
    const baseA = (cluster / 12) * Math.PI * 2 + 0.15;
    const a = baseA + (rand() - 0.5) * 0.12;
    const rad = 14.9 + rand() * 1.4;
    const sc = 0.65 + rand() * 1.25;
    _dummy.position.set(Math.cos(a) * rad, 0.1, Math.sin(a) * rad);
    const tiltOut = 0.22 + rand() * 0.35;
    _dummy.rotation.set(Math.sin(a) * tiltOut, a, -Math.cos(a) * tiltOut);
    _dummy.scale.set(sc * 0.8, sc, sc * 0.8);
    _dummy.updateMatrix();
    crystalInst.setMatrixAt(i, _dummy.matrix);
  }
  crystalInst.instanceMatrix.needsUpdate = true;
  root.add(crystalInst);

  // 4. 4 FIERCE DRAGON-FANG RUNED BASTION GATES AT OUTER RIM
  const gateAngles = [Math.PI / 4, (3 * Math.PI) / 4, (-3 * Math.PI) / 4, -Math.PI / 4];
  const fangGeo = trackG(new THREE.ConeGeometry(0.65, 5.2, 5));
  const collarGeo = trackG(new THREE.CylinderGeometry(0.74, 0.82, 0.28, 6));
  const runeGemGeo = trackG(new THREE.OctahedronGeometry(0.32, 0));
  for (const ang of gateAngles) {
    const gate = new THREE.Group();
    gate.position.set(Math.cos(ang) * 15.2, 0.14, Math.sin(ang) * 15.2);
    gate.rotation.y = -ang + Math.PI / 2;
    for (const side of [-1, 1]) {
      const fang = new THREE.Mesh(fangGeo, matSlate);
      fang.position.set(side * 1.65, 2.3, 0);
      fang.rotation.z = side * -0.24;
      fang.rotation.x = 0.12;
      gate.add(fang);

      const collar = new THREE.Mesh(collarGeo, matGold);
      collar.position.set(side * 1.38, 1.35, 0);
      collar.rotation.z = side * -0.24;
      gate.add(collar);
    }
    const floatingGem = new THREE.Mesh(runeGemGeo, matAccentEm);
    floatingGem.position.set(0, 4.1, 0);
    floatingGem.scale.set(1, 1.5, 1);
    gate.add(floatingGem);
    root.add(gate);
  }

  // 5. CENTRAL ECLIPSE ALTAR (stepped octagonal dais + 4 leaning spires + orbiting astrolabe overhead)
  const altarGrp = new THREE.Group();
  altarGrp.position.y = 0.14;
  root.add(altarGrp);

  const dais1 = new THREE.Mesh(trackG(new THREE.CylinderGeometry(3.25, 3.65, 0.22, 8)), matSlate);
  dais1.position.y = 0.11;
  dais1.receiveShadow = true;
  altarGrp.add(dais1);

  const dais2 = new THREE.Mesh(trackG(new THREE.CylinderGeometry(2.45, 2.75, 0.18, 8)), matObsidian);
  dais2.position.y = 0.31;
  dais2.receiveShadow = true;
  altarGrp.add(dais2);

  const daisGold = new THREE.Mesh(trackG(new THREE.TorusGeometry(2.55, 0.08, 6, 8)), matGold);
  daisGold.rotation.x = Math.PI / 2;
  daisGold.rotation.z = Math.PI / 8;
  daisGold.position.y = 0.4;
  altarGrp.add(daisGold);

  const vortexDisc = new THREE.Mesh(
    trackG(new THREE.RingGeometry(0.45, 2.15, 24)),
    trackM(
      new THREE.MeshBasicMaterial({
        color: 0x38d9c0,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        ...SURFACE_OVERLAY_MAT,
      })
    )
  );
  vortexDisc.rotation.x = -Math.PI / 2;
  vortexDisc.position.y = 0.42;
  altarGrp.add(vortexDisc);

  const altarSpireGeo = trackG(new THREE.ConeGeometry(0.32, 3.4, 5));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const sp = new THREE.Mesh(altarSpireGeo, matIron);
    sp.position.set(Math.cos(a) * 2.85, 1.55, Math.sin(a) * 2.85);
    sp.rotation.set(-Math.sin(a) * 0.22, a, Math.cos(a) * 0.22);
    altarGrp.add(sp);

    const tip = new THREE.Mesh(runeGemGeo, matAccentEm);
    tip.scale.setScalar(0.55);
    tip.position.set(Math.cos(a) * 3.15, 3.25, Math.sin(a) * 3.15);
    altarGrp.add(tip);
  }

  // Invisible hit collider for clicking the central altar
  const altarHitMesh = new THREE.Mesh(
    trackG(new THREE.CylinderGeometry(2.9, 3.2, 2.8, 8)),
    trackM(new THREE.MeshBasicMaterial({ visible: false }))
  );
  altarHitMesh.position.y = 1.4;
  altarHitMesh.userData.abyssClick = { kind: 'altar' };
  altarGrp.add(altarHitMesh);

  // Colossal hovering Eclipsed Sun & 3 counter-rotating Celestial Astrolabe Rings (high above y=7.6)
  const eclipseCrown = new THREE.Group();
  eclipseCrown.position.y = 7.6;
  root.add(eclipseCrown);

  const sunCore = new THREE.Mesh(trackG(new THREE.SphereGeometry(1.18, 24, 18)), matVoidCore);
  eclipseCrown.add(sunCore);

  const coronaRing = new THREE.Mesh(trackG(new THREE.RingGeometry(1.16, 1.78, 32)), matCorona);
  eclipseCrown.add(coronaRing);

  const astroRing1 = new THREE.Mesh(trackG(new THREE.TorusGeometry(2.35, 0.08, 6, 36)), matGold);
  const astroRing2 = new THREE.Mesh(trackG(new THREE.TorusGeometry(3.15, 0.06, 6, 40)), matIron);
  const astroRing3 = new THREE.Mesh(trackG(new THREE.TorusGeometry(3.95, 0.055, 6, 44)), matGold);
  eclipseCrown.add(astroRing1, astroRing2, astroRing3);

  // 8 orbiting spike-nodes on outer astrolabe ring
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const node = new THREE.Mesh(runeGemGeo, i % 2 === 0 ? matAccentEm : matGold);
    node.scale.setScalar(i % 2 === 0 ? 0.6 : 0.45);
    node.position.set(Math.cos(a) * 3.95, Math.sin(a) * 3.95, 0);
    astroRing3.add(node);
  }

  // Soft single local accent light on the altar (only rendered while Eclipse Isle is visible)
  const altarLight = new THREE.PointLight(0x38d9c0, 3.2, 34, 1.35);
  altarLight.position.set(0, 4.8, 0);
  root.add(altarLight);

  // 6. 3 INTERACTIVE ECLIPSE OBELISKS
  const obelisks: ObeliskVisual[] = [];
  const clickTargets: THREE.Object3D[] = [altarHitMesh];
  const obBaseGeo = trackG(new THREE.CylinderGeometry(1.15, 1.48, 0.36, 6));
  const obShaftGeo = trackG(new THREE.CylinderGeometry(0.42, 0.72, 3.5, 4));
  const obBandGeo = trackG(new THREE.CylinderGeometry(0.56, 0.64, 0.2, 4));
  const obCryGeo = trackG(new THREE.OctahedronGeometry(0.46, 0));
  const obRingGeo = trackG(new THREE.TorusGeometry(0.88, 0.055, 6, 18));
  const obBeamGeo = trackG(new THREE.CylinderGeometry(0.28, 0.78, 22, 10, 1, true));
  obBeamGeo.translate(0, 11, 0);
  const tetherGeo = trackG(new THREE.CylinderGeometry(0.08, 0.08, 1, 6, 1, true));
  tetherGeo.translate(0, 0.5, 0);
  const obPadGeo = trackG(new THREE.RingGeometry(1.42, 1.88, 24));
  const obHitGeo = trackG(new THREE.CylinderGeometry(1.6, 1.8, 5.4, 8));

  for (const spec of ABYSS_OBELISK_LOCAL) {
    const og = new THREE.Group();
    og.position.set(spec.x, 0.14, spec.z);
    og.rotation.y = Math.atan2(-spec.x, -spec.z);
    root.add(og);

    const base = new THREE.Mesh(obBaseGeo, matSlate);
    base.position.y = 0.18;
    og.add(base);

    const shaft = new THREE.Mesh(obShaftGeo, matObsidianDark);
    shaft.position.y = 2.05;
    shaft.rotation.y = Math.PI / 4;
    og.add(shaft);

    const band1 = new THREE.Mesh(obBandGeo, matGold);
    band1.position.y = 1.45;
    band1.rotation.y = Math.PI / 4;
    const band2 = new THREE.Mesh(obBandGeo, matGold);
    band2.position.y = 2.85;
    band2.rotation.y = Math.PI / 4;
    band2.scale.setScalar(0.82);
    og.add(band1, band2);

    const crystalMat = trackM(
      new THREE.MeshStandardMaterial({
        color: 0x64748b,
        emissive: new THREE.Color(0x334155),
        emissiveIntensity: 0.45,
        roughness: 0.2,
        metalness: 0.35,
        flatShading: true,
      })
    );
    const crystal = new THREE.Mesh(obCryGeo, crystalMat);
    crystal.position.y = 4.65;
    crystal.scale.set(0.85, 1.45, 0.85);
    og.add(crystal);

    const ring = new THREE.Mesh(obRingGeo, matGold);
    ring.position.y = 4.65;
    og.add(ring);

    const padMat = trackM(
      new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        emissive: new THREE.Color(0x475569),
        emissiveIntensity: 0.6,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.8,
        ...SURFACE_OVERLAY_MAT,
      })
    );
    const pad = new THREE.Mesh(obPadGeo, padMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.04;
    og.add(pad);

    const beamMat = trackM(
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const beam = new THREE.Mesh(obBeamGeo, beamMat);
    beam.position.y = 4.2;
    beam.visible = false;
    og.add(beam);

    // Energy tether from obelisk crystal tip to hovering eclipsed sun
    const tetherMat = trackM(
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const tether = new THREE.Mesh(tetherGeo, tetherMat);
    _vA.set(spec.x, 4.8, spec.z);
    _vB.set(0, 7.6, 0);
    _dir.subVectors(_vB, _vA);
    const dist = _dir.length();
    _dir.normalize();
    _quat.setFromUnitVectors(_up, _dir);
    tether.position.copy(_vA);
    tether.quaternion.copy(_quat);
    tether.scale.set(1, dist, 1);
    tether.visible = false;
    root.add(tether);

    const hitMesh = new THREE.Mesh(obHitGeo, trackM(new THREE.MeshBasicMaterial({ visible: false })));
    hitMesh.position.y = 2.6;
    hitMesh.userData.abyssClick = { kind: 'obelisk', id: spec.id };
    og.add(hitMesh);
    clickTargets.push(hitMesh);

    obelisks.push({
      id: spec.id,
      group: og,
      hitMesh,
      crystal,
      ring,
      beam,
      tether,
      crystalMat,
      beamMat,
      tetherMat,
      padMat,
      localX: spec.x,
      localZ: spec.z,
    });
  }

  // 7. 6 MYSTERIOUS RIFT CHEST VISUALS (toggled visible per active slot)
  const chests: ChestVisual[] = [];
  const chestBodyGeo = trackG(new THREE.BoxGeometry(0.95, 0.56, 0.64));
  const chestLidGeo = trackG(new THREE.CylinderGeometry(0.32, 0.32, 0.96, 8, 1, false, 0, Math.PI));
  chestLidGeo.rotateZ(Math.PI / 2);
  const chestBandGeo = trackG(new THREE.BoxGeometry(0.12, 0.6, 0.68));
  const chestDiamondGeo = trackG(new THREE.OctahedronGeometry(0.24, 0));
  const chestAuraGeo = trackG(new THREE.RingGeometry(0.58, 1.08, 18));
  const chestHitGeo = trackG(new THREE.CylinderGeometry(1.05, 1.05, 2.2, 8));

  for (let si = 0; si < ABYSS_CHEST_SLOTS.length; si++) {
    const [cx, cz] = ABYSS_CHEST_SLOTS[si];
    const cg = new THREE.Group();
    cg.position.set(cx, 0.14, cz);
    cg.rotation.y = Math.atan2(-cx, -cz);
    cg.visible = false;
    root.add(cg);

    const glowMat = trackM(
      new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        emissive: new THREE.Color(0xf59e0b),
        emissiveIntensity: 1.5,
        roughness: 0.2,
        metalness: 0.35,
      })
    );
    const auraMat = trackM(
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.58,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );

    const body = new THREE.Mesh(chestBodyGeo, matObsidianDark);
    body.position.y = 0.28;
    cg.add(body);

    const lid = new THREE.Mesh(chestLidGeo, matSlate);
    lid.position.y = 0.56;
    cg.add(lid);

    for (const bx of [-0.32, 0.32]) {
      const band = new THREE.Mesh(chestBandGeo, matGold);
      band.position.set(bx, 0.3, 0);
      cg.add(band);
    }

    const clasp = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.18, 0.2, 0.12)), glowMat);
    clasp.position.set(0, 0.52, 0.34);
    cg.add(clasp);

    const diamond = new THREE.Mesh(chestDiamondGeo, glowMat);
    diamond.position.y = 1.48;
    diamond.scale.set(0.8, 1.35, 0.8);
    cg.add(diamond);

    const aura = new THREE.Mesh(chestAuraGeo, auraMat);
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.04;
    cg.add(aura);

    const hitMesh = new THREE.Mesh(chestHitGeo, trackM(new THREE.MeshBasicMaterial({ visible: false })));
    hitMesh.position.y = 1.0;
    hitMesh.userData.abyssClick = { kind: 'chest', slotIdx: si };
    cg.add(hitMesh);
    clickTargets.push(hitMesh);

    chests.push({ slotIdx: si, group: cg, hitMesh, diamond, glowMat, auraMat });
  }

  // 8. ORBITING OUTER FLOATING MEGALITHS (12 dramatic fractured islets)
  const floatingRocks: FloatingRock[] = [];
  const rockGeo = trackG(new THREE.DodecahedronGeometry(1.0, 0));
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2 + (rand() - 0.5) * 0.2;
    const rad = 20.4 + rand() * 5.2;
    const baseY = -1.6 + rand() * 5.2;
    const sc = 0.75 + rand() * 1.35;
    const mesh = new THREE.Mesh(rockGeo, i % 2 === 0 ? matObsidian : matSlate);
    mesh.scale.set(sc * 1.25, sc * (0.7 + rand() * 0.9), sc * 0.95);
    mesh.position.set(Math.cos(ang) * rad, baseY, Math.sin(ang) * rad);
    mesh.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    root.add(mesh);
    floatingRocks.push({
      mesh,
      ang,
      rad,
      baseY,
      spd: (i % 2 === 0 ? 1 : -1) * (0.04 + rand() * 0.04),
      bobAmp: 0.32 + rand() * 0.45,
      bobSpd: 0.6 + rand() * 0.7,
      rx: mesh.rotation.x,
      ry: mesh.rotation.y,
    });
  }

  // 9. INSTANCED RISING ASH / EMBER MOTES (64 particles)
  const emberCount = 64;
  const emberGeo = trackG(new THREE.OctahedronGeometry(0.11, 0));
  const emberInst = new THREE.InstancedMesh(emberGeo, matEmber, emberCount);
  emberInst.frustumCulled = false;
  const emberSeeds: { x: number; z: number; yOff: number; spd: number; sc: number; drift: number }[] = [];
  for (let i = 0; i < emberCount; i++) {
    const a = rand() * Math.PI * 2;
    const r = 1.5 + Math.sqrt(rand()) * 17.5;
    emberSeeds.push({
      x: Math.cos(a) * r,
      z: Math.sin(a) * r,
      yOff: rand() * 12,
      spd: 0.55 + rand() * 0.95,
      sc: 0.55 + rand() * 1.05,
      drift: 0.4 + rand() * 0.9,
    });
  }
  root.add(emberInst);

  let curAccent = new THREE.Color(0x38d9c0);
  let emberSkip = 0;

  const update: EclipseIsleHandle['update'] = (
    dt,
    time,
    phase,
    obeliskLit,
    activeChestSlots,
    bossAlive,
    isPerfLow
  ) => {
    const phDef = getAbyssPhaseDef(phase);
    _colA.setHex(bossAlive ? 0xfbbf24 : phDef.accentHex);
    const lerpK = 1 - Math.exp(-Math.min(0.1, dt) * 2.8);
    curAccent.lerp(_colA, lerpK);

    const pulse = 0.5 + 0.5 * Math.sin(time * (bossAlive ? 3.8 : 2.1));
    matFloor.emissive.copy(curAccent);
    matFloor.emissiveIntensity = (bossAlive ? 1.05 : 0.68) + pulse * 0.28;
    matAccentEm.emissive.copy(curAccent);
    matAccentEm.emissiveIntensity = 1.15 + pulse * 0.55;
    matCrystalInst.emissive.copy(curAccent);
    matCrystalInst.emissiveIntensity = 0.65 + pulse * 0.45;
    matCorona.color.copy(curAccent);
    matCorona.opacity = (bossAlive ? 0.8 : 0.5) + pulse * 0.22;
    matEmber.color.copy(curAccent);
    altarLight.color.copy(curAccent);
    altarLight.intensity = (bossAlive ? 4.4 : 2.9) + pulse * 0.9;

    const vortexMat = vortexDisc.material as THREE.MeshBasicMaterial;
    vortexMat.color.copy(curAccent);
    vortexDisc.rotation.z = time * (bossAlive ? 1.2 : 0.45);

    // Rotate overhead Eclipse Astrolabe
    const ringSpd = bossAlive ? 2.1 : 1.0;
    eclipseCrown.position.y = 7.6 + Math.sin(time * 0.9) * 0.35;
    astroRing1.rotation.set(time * 0.55 * ringSpd, time * 0.35 * ringSpd, 0.4);
    astroRing2.rotation.set(-time * 0.38 * ringSpd, time * 0.62 * ringSpd, -0.5);
    astroRing3.rotation.set(0.55 + Math.sin(time * 0.4) * 0.2, -time * 0.28 * ringSpd, time * 0.22 * ringSpd);
    coronaRing.rotation.set(0.35, time * 0.4, 0);
    const crownScale = bossAlive ? 1.14 + pulse * 0.08 : 1.0;
    eclipseCrown.scale.setScalar(crownScale);

    underCore.rotation.y = time * 0.6;

    // Update 3 Obelisks
    for (let i = 0; i < obelisks.length; i++) {
      const ob = obelisks[i];
      const lit = !!obeliskLit[i];
      ob.crystal.position.y = 4.65 + Math.sin(time * (lit ? 3.2 : 1.4) + i * 2.1) * (lit ? 0.22 : 0.1);
      ob.crystal.rotation.y = time * (lit ? 2.0 : 0.55) + i;
      ob.ring.rotation.set(Math.PI / 2 + Math.sin(time * 1.1 + i) * 0.4, time * (lit ? 1.6 : 0.4), 0);
      ob.ring.position.y = ob.crystal.position.y;
      if (lit) {
        _colB.setHex(bossAlive ? 0xf43f5e : 0xfbbf24);
        ob.crystalMat.color.setHex(0xfef3c7);
        ob.crystalMat.emissive.copy(_colB);
        ob.crystalMat.emissiveIntensity = 1.65 + pulse * 0.5;
        ob.padMat.emissive.copy(_colB);
        ob.padMat.emissiveIntensity = 1.4 + pulse * 0.4;
        ob.beam.visible = true;
        ob.beamMat.color.copy(_colB);
        ob.beamMat.opacity = 0.22 + pulse * 0.14;
        ob.tether.visible = true;
        ob.tetherMat.color.copy(_colB);
        ob.tetherMat.opacity = 0.34 + pulse * 0.2;
      } else {
        ob.crystalMat.color.setHex(0x64748b);
        ob.crystalMat.emissive.copy(curAccent);
        ob.crystalMat.emissiveIntensity = 0.3 + pulse * 0.25;
        ob.padMat.emissive.copy(curAccent);
        ob.padMat.emissiveIntensity = 0.55 + pulse * 0.35;
        ob.beam.visible = false;
        ob.tether.visible = false;
      }
    }

    // Update Rift Chests
    for (let i = 0; i < chests.length; i++) {
      const ch = chests[i];
      const active = activeChestSlots.has(i);
      ch.group.visible = active;
      if (!active) continue;
      ch.diamond.position.y = 1.48 + Math.sin(time * 3.0 + i) * 0.18;
      ch.diamond.rotation.y = time * 1.8 + i;
      ch.glowMat.emissiveIntensity = 1.25 + pulse * 0.65;
      ch.auraMat.opacity = 0.42 + pulse * 0.28;
    }

    // Update orbiting outer rocks
    for (let i = 0; i < floatingRocks.length; i++) {
      const fr = floatingRocks[i];
      const a = fr.ang + time * fr.spd;
      fr.mesh.position.set(
        Math.cos(a) * fr.rad,
        fr.baseY + Math.sin(time * fr.bobSpd + i) * fr.bobAmp,
        Math.sin(a) * fr.rad
      );
      fr.mesh.rotation.y = fr.ry + time * 0.12;
    }

    // Update rising ember motes (throttled on low perf tier)
    emberSkip++;
    if (!isPerfLow || (emberSkip & 1) === 0) {
      for (let i = 0; i < emberCount; i++) {
        const es = emberSeeds[i];
        const y = ((es.yOff + time * es.spd) % 12.5) + 0.3;
        const fade = y < 1.5 ? y / 1.5 : y > 10.5 ? (12.8 - y) / 2.3 : 1;
        const sc = Math.max(0.01, es.sc * fade);
        _dummy.position.set(
          es.x + Math.sin(time * es.drift + i) * 0.45,
          y,
          es.z + Math.cos(time * es.drift * 0.8 + i) * 0.45
        );
        _dummy.rotation.set(time + i, time * 1.3, 0);
        _dummy.scale.setScalar(sc);
        _dummy.updateMatrix();
        emberInst.setMatrixAt(i, _dummy.matrix);
      }
      emberInst.instanceMatrix.needsUpdate = true;
    }
  };

  const dispose = () => {
    scene.remove(root);
    for (const g of ownedGeos) g.dispose();
    for (const m of ownedMats) m.dispose();
  };

  return {
    group: root,
    position: ABYSS_ISLE_POS,
    surfaceY: ABYSS_ISLE_SURFACE_Y,
    obelisks,
    chests,
    altarHitMesh,
    clickTargets,
    update,
    dispose,
  };
}

// ============================================================================
// 5 UNIQUE COMPOSITE 3D MONSTER BUILDERS (bottom-center pivot y = 0)
// ============================================================================

export interface AbyssMonsterFadeMat {
  mat: THREE.Material;
  isShadow: boolean;
  isGlow?: boolean;
}

export interface AbyssMonsterRig {
  kind: AbyssMonsterKind;
  root: THREE.Group;
  body: THREE.Group;
  core?: THREE.Object3D;
  wings?: [THREE.Object3D, THREE.Object3D];
  arms?: [THREE.Object3D, THREE.Object3D];
  legs?: THREE.Object3D[];
  tail?: THREE.Object3D;
  orbitGroup?: THREE.Object3D;
  shieldGroup?: THREE.Object3D;
  lantern?: THREE.Object3D;
  halo?: THREE.Object3D;
  groundRing?: THREE.Object3D;
  statusAura?: THREE.Mesh;
  statusAuraMat?: THREE.MeshBasicMaterial;
  glowMat: THREE.MeshStandardMaterial;
  baseGlowHex: number;
  fadeMats: AbyssMonsterFadeMat[];
}

const monsterSharedGeos: Record<string, THREE.BufferGeometry> = {};
function mg(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  if (!monsterSharedGeos[key]) {
    const g = make();
    g.userData.sharedGeo = true;
    monsterSharedGeos[key] = g;
  }
  return monsterSharedGeos[key];
}

export function buildAbyssMonsterMesh(
  kind: AbyssMonsterKind,
  accentHex: number,
  isEliteOrBrutal = false
): { root: THREE.Group; rig: AbyssMonsterRig } {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const darkMat = new THREE.MeshStandardMaterial({
    color: isEliteOrBrutal ? 0x1b1524 : 0x24222f,
    roughness: 0.72,
    metalness: 0.28,
    flatShading: true,
  });
  const plateMat = new THREE.MeshStandardMaterial({
    color: isEliteOrBrutal ? 0x3a2038 : 0x3a364c,
    roughness: 0.45,
    metalness: 0.62,
    flatShading: true,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: isEliteOrBrutal ? 0xe5b85c : 0xc29342,
    roughness: 0.3,
    metalness: 0.86,
    flatShading: true,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 1.55,
    roughness: 0.18,
    metalness: 0.2,
  });
  const shieldMat = new THREE.MeshBasicMaterial({
    color: accentHex,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x050408,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });

  // Soft contact shadow ring
  const shadow = new THREE.Mesh(
    mg('ab_shad', () => new THREE.CircleGeometry(0.46, 16)),
    shadowMat
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  root.add(shadow);

  const registerFadeMat = (mat: THREE.Material, isShadow = false, isGlow = false): AbyssMonsterFadeMat => {
    mat.userData.baseOp = mat.opacity;
    mat.userData.baseTr = mat.transparent;
    mat.userData.baseDw = mat.depthWrite;
    const std = mat as THREE.MeshStandardMaterial;
    if (std.emissive) {
      mat.userData.baseEmHex = std.emissive.getHex();
      mat.userData.baseEmInt = std.emissiveIntensity ?? 1;
    }
    return { mat, isShadow, isGlow };
  };

  const statusAuraMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.68,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const fadeMats: AbyssMonsterFadeMat[] = [
    registerFadeMat(darkMat, false, false),
    registerFadeMat(plateMat, false, false),
    registerFadeMat(goldMat, false, false),
    registerFadeMat(glowMat, false, true),
    registerFadeMat(shieldMat, true, false),
    registerFadeMat(shadowMat, true, false),
    registerFadeMat(statusAuraMat, true, false),
  ];

  const statusAura = new THREE.Mesh(
    mg('ab_status_ring', () => new THREE.RingGeometry(0.56, 0.78, 22)),
    statusAuraMat
  );
  statusAura.rotation.x = -Math.PI / 2;
  statusAura.position.y = 0.045;
  statusAura.visible = false;
  if (kind === 'eclipse_sovereign') {
    statusAura.scale.setScalar(1.72);
  }
  root.add(statusAura);

  const rig: AbyssMonsterRig = {
    kind,
    root,
    body,
    statusAura,
    statusAuraMat,
    glowMat,
    baseGlowHex: accentHex,
    fadeMats,
  };

  if (kind === 'eclipse_hound') {
    // Fierce crouched obsidian wolf-stalker with jagged dorsal spines & bladed tail
    const torso = new THREE.Mesh(mg('eh_torso', () => new THREE.BoxGeometry(0.42, 0.34, 0.84)), darkMat);
    torso.position.set(0, 0.5, 0);
    body.add(torso);

    const chest = new THREE.Mesh(mg('eh_chest', () => new THREE.DodecahedronGeometry(0.28, 0)), plateMat);
    chest.position.set(0, 0.52, 0.26);
    chest.scale.set(0.92, 0.88, 0.9);
    body.add(chest);

    const head = new THREE.Group();
    head.position.set(0, 0.64, 0.48);
    const skull = new THREE.Mesh(mg('eh_skull', () => new THREE.ConeGeometry(0.2, 0.46, 5)), plateMat);
    skull.rotation.x = Math.PI / 2 + 0.15;
    head.add(skull);
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(mg('eh_horn', () => new THREE.ConeGeometry(0.055, 0.28, 4)), goldMat);
      horn.position.set(s * 0.12, 0.14, -0.08);
      horn.rotation.set(-0.55, 0, s * -0.35);
      head.add(horn);
      const eye = new THREE.Mesh(mg('eh_eye', () => new THREE.BoxGeometry(0.06, 0.035, 0.06)), glowMat);
      eye.position.set(s * 0.08, 0.05, 0.08);
      head.add(eye);
    }
    body.add(head);

    // 4 dorsal glowing obsidian spines
    for (let i = 0; i < 4; i++) {
      const sp = new THREE.Mesh(
        mg('eh_spine', () => new THREE.ConeGeometry(0.06, 0.24, 4)),
        i % 2 === 0 ? glowMat : goldMat
      );
      sp.position.set(0, 0.72 - i * 0.02, 0.22 - i * 0.18);
      sp.rotation.x = -0.38;
      body.add(sp);
    }

    // 4 articulated legs
    const legGeo = mg('eh_leg', () => {
      const g = new THREE.BoxGeometry(0.11, 0.44, 0.13);
      g.translate(0, -0.22, 0);
      return g;
    });
    const legs: THREE.Object3D[] = [];
    const legCoords: [number, number][] = [
      [-0.18, 0.28],
      [0.18, 0.28],
      [-0.18, -0.28],
      [0.18, -0.28],
    ];
    for (const [lx, lz] of legCoords) {
      const leg = new THREE.Mesh(legGeo, darkMat);
      leg.position.set(lx, 0.44, lz);
      body.add(leg);
      legs.push(leg);
    }
    rig.legs = legs;

    // Bladed whip tail
    const tail = new THREE.Group();
    tail.position.set(0, 0.54, -0.42);
    const tBlade = new THREE.Mesh(mg('eh_tail', () => new THREE.ConeGeometry(0.08, 0.54, 4)), glowMat);
    tBlade.rotation.x = -Math.PI / 2 - 0.35;
    tBlade.position.set(0, 0.12, -0.22);
    tail.add(tBlade);
    body.add(tail);
    rig.tail = tail;
    shadow.scale.set(0.95, 1.35, 1);
  } else if (kind === 'runic_sentinel') {
    // Floating segmented ancient monolith guardian with orbiting stone shields & blade arms
    const lower = new THREE.Mesh(mg('rs_low', () => new THREE.ConeGeometry(0.32, 0.48, 6)), darkMat);
    lower.rotation.x = Math.PI;
    lower.position.y = 0.56;
    body.add(lower);

    const core = new THREE.Mesh(mg('rs_core', () => new THREE.OctahedronGeometry(0.24, 0)), glowMat);
    core.position.y = 1.02;
    body.add(core);
    rig.core = core;

    const upper = new THREE.Mesh(mg('rs_up', () => new THREE.CylinderGeometry(0.42, 0.28, 0.44, 6)), plateMat);
    upper.position.y = 1.34;
    body.add(upper);

    const helm = new THREE.Mesh(mg('rs_helm', () => new THREE.CylinderGeometry(0.2, 0.26, 0.32, 6)), goldMat);
    helm.position.y = 1.72;
    body.add(helm);

    const visor = new THREE.Mesh(mg('rs_vis', () => new THREE.BoxGeometry(0.28, 0.08, 0.1)), glowMat);
    visor.position.set(0, 1.72, 0.19);
    body.add(visor);

    const arms: [THREE.Object3D, THREE.Object3D] = [new THREE.Group(), new THREE.Group()];
    for (let s = 0; s < 2; s++) {
      const sign = s === 0 ? -1 : 1;
      const ag = arms[s];
      ag.position.set(sign * 0.62, 1.32, 0);
      const pauldron = new THREE.Mesh(mg('rs_paul', () => new THREE.BoxGeometry(0.26, 0.26, 0.3)), plateMat);
      ag.add(pauldron);
      const blade = new THREE.Mesh(mg('rs_bld', () => new THREE.BoxGeometry(0.14, 0.72, 0.22)), goldMat);
      blade.position.set(sign * 0.06, -0.44, 0.12);
      blade.rotation.x = 0.25;
      ag.add(blade);
      const edge = new THREE.Mesh(mg('rs_edge', () => new THREE.BoxGeometry(0.05, 0.66, 0.08)), glowMat);
      edge.position.set(sign * 0.06, -0.44, 0.22);
      edge.rotation.x = 0.25;
      ag.add(edge);
      body.add(ag);
    }
    rig.arms = arms;

    // 3 orbiting stone shield plates
    const orbit = new THREE.Group();
    orbit.position.y = 1.05;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const sh = new THREE.Mesh(mg('rs_sh', () => new THREE.BoxGeometry(0.32, 0.44, 0.08)), plateMat);
      sh.position.set(Math.cos(a) * 0.84, 0, Math.sin(a) * 0.84);
      sh.rotation.y = -a + Math.PI / 2;
      orbit.add(sh);
    }
    body.add(orbit);
    rig.orbitGroup = orbit;

    const shieldDome = new THREE.Mesh(mg('ab_sdome', () => new THREE.IcosahedronGeometry(0.96, 1)), shieldMat);
    shieldDome.position.y = 1.05;
    shieldDome.visible = false;
    body.add(shieldDome);
    rig.shieldGroup = shieldDome;
    shadow.scale.setScalar(1.25);
  } else if (kind === 'lantern_wraith') {
    // Tall draped spectral-gold mystic carrying a swinging iron soul-lantern
    const robe = new THREE.Mesh(mg('lw_robe', () => new THREE.ConeGeometry(0.42, 1.38, 7)), darkMat);
    robe.position.y = 0.96;
    body.add(robe);

    const mantle = new THREE.Mesh(mg('lw_mant', () => new THREE.CylinderGeometry(0.24, 0.44, 0.42, 7)), plateMat);
    mantle.position.y = 1.38;
    body.add(mantle);

    const head = new THREE.Mesh(mg('lw_head', () => new THREE.OctahedronGeometry(0.2, 0)), glowMat);
    head.position.y = 1.78;
    head.scale.set(0.85, 1.2, 0.85);
    body.add(head);

    // Crescent crown
    const crown = new THREE.Mesh(mg('lw_crn', () => new THREE.TorusGeometry(0.26, 0.045, 5, 12, Math.PI * 1.3)), goldMat);
    crown.position.set(0, 1.98, -0.02);
    crown.rotation.z = Math.PI * 0.85;
    body.add(crown);

    // Floating staff + swinging glowing lantern
    const lanternArm = new THREE.Group();
    lanternArm.position.set(0.56, 1.32, 0.14);
    const staff = new THREE.Mesh(mg('lw_stf', () => new THREE.CylinderGeometry(0.035, 0.04, 1.7, 5)), goldMat);
    lanternArm.add(staff);
    const lantern = new THREE.Mesh(mg('lw_lnt', () => new THREE.OctahedronGeometry(0.18, 0)), glowMat);
    lantern.position.set(0.14, 0.62, 0.12);
    lantern.scale.set(0.9, 1.3, 0.9);
    lanternArm.add(lantern);
    body.add(lanternArm);
    rig.lantern = lanternArm;

    // 2 orbiting soul wisps
    const orbit = new THREE.Group();
    orbit.position.y = 1.25;
    for (let i = 0; i < 2; i++) {
      const wisp = new THREE.Mesh(mg('lw_wisp', () => new THREE.OctahedronGeometry(0.09, 0)), glowMat);
      wisp.position.set(Math.cos(i * Math.PI) * 0.66, 0.15, Math.sin(i * Math.PI) * 0.66);
      orbit.add(wisp);
    }
    body.add(orbit);
    rig.orbitGroup = orbit;
    shadow.scale.setScalar(1.0);
  } else if (kind === 'ember_wyvern') {
    // Fierce hovering winged obsidian-crimson drake with articulated swept wings
    const torso = new THREE.Mesh(mg('ew_tor', () => new THREE.ConeGeometry(0.28, 0.98, 6)), darkMat);
    torso.rotation.x = Math.PI / 2 - 0.18;
    torso.position.set(0, 1.28, 0);
    body.add(torso);

    const furnace = new THREE.Mesh(mg('ew_core', () => new THREE.OctahedronGeometry(0.2, 0)), glowMat);
    furnace.position.set(0, 1.24, 0.2);
    body.add(furnace);
    rig.core = furnace;

    const head = new THREE.Mesh(mg('ew_hd', () => new THREE.ConeGeometry(0.2, 0.52, 5)), plateMat);
    head.rotation.x = Math.PI / 2 + 0.1;
    head.position.set(0, 1.48, 0.56);
    body.add(head);

    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(mg('ew_hrn', () => new THREE.ConeGeometry(0.055, 0.36, 4)), goldMat);
      horn.position.set(s * 0.13, 1.66, 0.42);
      horn.rotation.set(-0.65, 0, s * -0.4);
      body.add(horn);
    }

    const wingGeo = mg('ew_wing', () => {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.lineTo(0.88, 0.32);
      shape.lineTo(1.18, -0.08);
      shape.lineTo(0.68, -0.22);
      shape.lineTo(0.32, -0.42);
      shape.closePath();
      const g = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false });
      g.rotateX(Math.PI / 2);
      return g;
    });
    const wingL = new THREE.Group();
    wingL.position.set(-0.22, 1.38, 0.1);
    const wMeshL = new THREE.Mesh(wingGeo, plateMat);
    wMeshL.scale.x = -1;
    wingL.add(wMeshL);
    const wingTipL = new THREE.Mesh(mg('ew_wtip', () => new THREE.ConeGeometry(0.07, 0.4, 4)), glowMat);
    wingTipL.position.set(-0.98, 0, 0.05);
    wingTipL.rotation.z = Math.PI / 2;
    wingL.add(wingTipL);

    const wingR = new THREE.Group();
    wingR.position.set(0.22, 1.38, 0.1);
    const wMeshR = new THREE.Mesh(wingGeo, plateMat);
    wingR.add(wMeshR);
    const wingTipR = new THREE.Mesh(mg('ew_wtip', () => new THREE.ConeGeometry(0.07, 0.4, 4)), glowMat);
    wingTipR.position.set(0.98, 0, 0.05);
    wingTipR.rotation.z = -Math.PI / 2;
    wingR.add(wingTipR);
    body.add(wingL, wingR);
    rig.wings = [wingL, wingR];

    const tail = new THREE.Mesh(mg('ew_tail', () => new THREE.ConeGeometry(0.11, 0.85, 5)), darkMat);
    tail.rotation.x = -Math.PI / 2 - 0.18;
    tail.position.set(0, 1.18, -0.78);
    body.add(tail);
    rig.tail = tail;
    shadow.scale.set(1.35, 1.15, 1);
  } else {
    // COLOSSAL ECLIPSE SOVEREIGN BOSS (imperial dark-gold warlord with 8-blade halo & twin crescent greatswords)
    const cloak = new THREE.Mesh(mg('es_clk', () => new THREE.CylinderGeometry(0.32, 0.62, 1.25, 8, 1, true)), darkMat);
    cloak.material.side = THREE.DoubleSide;
    cloak.position.y = 0.88;
    body.add(cloak);

    const torso = new THREE.Mesh(mg('es_tor', () => new THREE.CylinderGeometry(0.48, 0.34, 0.78, 8)), plateMat);
    torso.position.y = 1.62;
    body.add(torso);

    const core = new THREE.Mesh(mg('es_core', () => new THREE.SphereGeometry(0.22, 14, 12)), glowMat);
    core.position.set(0, 1.68, 0.32);
    body.add(core);
    rig.core = core;

    const chestRing = new THREE.Mesh(mg('es_crng', () => new THREE.TorusGeometry(0.28, 0.04, 5, 16)), goldMat);
    chestRing.position.set(0, 1.68, 0.32);
    body.add(chestRing);

    const head = new THREE.Mesh(mg('es_hd', () => new THREE.OctahedronGeometry(0.24, 0)), darkMat);
    head.position.y = 2.24;
    body.add(head);

    const crownRing = new THREE.Mesh(mg('es_crn', () => new THREE.CylinderGeometry(0.3, 0.22, 0.22, 6, 1, true)), goldMat);
    crownRing.material.side = THREE.DoubleSide;
    crownRing.position.y = 2.42;
    body.add(crownRing);

    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(mg('es_hrn', () => new THREE.ConeGeometry(0.075, 0.56, 4)), goldMat);
      horn.position.set(s * 0.26, 2.62, 0);
      horn.rotation.z = s * -0.42;
      body.add(horn);

      const eye = new THREE.Mesh(mg('es_eye', () => new THREE.BoxGeometry(0.08, 0.04, 0.08)), glowMat);
      eye.position.set(s * 0.09, 2.24, 0.2);
      body.add(eye);
    }

    // Floating 8-blade obsidian & gold sovereign halo behind shoulders
    const halo = new THREE.Group();
    halo.position.set(0, 1.88, -0.34);
    const haloRing = new THREE.Mesh(mg('es_hring', () => new THREE.TorusGeometry(0.95, 0.045, 6, 24)), goldMat);
    halo.add(haloRing);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const blade = new THREE.Mesh(
        mg('es_hblk', () => new THREE.ConeGeometry(0.085, 0.52, 4)),
        i % 2 === 0 ? glowMat : goldMat
      );
      blade.position.set(Math.cos(a) * 1.12, Math.sin(a) * 1.12, 0);
      blade.rotation.z = a - Math.PI / 2;
      halo.add(blade);
    }
    body.add(halo);
    rig.halo = halo;

    // Twin colossal floating crescent greatswords
    const swordGeo = mg('es_swd', () => {
      const s = new THREE.Shape();
      s.moveTo(0, -0.2);
      s.lineTo(0.14, 0.05);
      s.lineTo(0.09, 1.32);
      s.lineTo(0, 1.62);
      s.lineTo(-0.09, 1.32);
      s.lineTo(-0.14, 0.05);
      s.closePath();
      return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false });
    });
    const arms: [THREE.Object3D, THREE.Object3D] = [new THREE.Group(), new THREE.Group()];
    for (let s = 0; s < 2; s++) {
      const sign = s === 0 ? -1 : 1;
      const ag = arms[s];
      ag.position.set(sign * 0.92, 1.65, 0.12);
      const pauldron = new THREE.Mesh(mg('es_pld', () => new THREE.ConeGeometry(0.32, 0.42, 5)), goldMat);
      pauldron.rotation.z = sign * -0.5;
      ag.add(pauldron);
      const sw = new THREE.Mesh(swordGeo, s === 0 ? glowMat : goldMat);
      sw.position.set(sign * 0.18, -0.25, 0.2);
      sw.rotation.set(0.35, 0, sign * 0.22);
      ag.add(sw);
      body.add(ag);
    }
    rig.arms = arms;

    // Rotating glowing sovereign rune ring on the ground
    const gRingMat = new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    fadeMats.push(registerFadeMat(gRingMat, true, false));
    const gRing = new THREE.Mesh(
      mg('es_grng', () => new THREE.RingGeometry(0.95, 1.28, 28)),
      gRingMat
    );
    gRing.rotation.x = -Math.PI / 2;
    gRing.position.y = 0.03;
    root.add(gRing);
    rig.groundRing = gRing;

    const shieldDome = new THREE.Mesh(mg('ab_sdome', () => new THREE.IcosahedronGeometry(0.96, 1)), shieldMat);
    shieldDome.position.y = 1.45;
    shieldDome.scale.setScalar(1.42);
    shieldDome.visible = false;
    body.add(shieldDome);
    rig.shieldGroup = shieldDome;
    shadow.scale.setScalar(2.1);
  }

  return { root, rig };
}

export function setAbyssMonsterVisualFade(
  rig: AbyssMonsterRig,
  opacityMul: number,
  emissiveHex?: number,
  emissiveBoost = 0
): void {
  applyMonsterVisualFade(rig.root, opacityMul, emissiveHex, emissiveBoost, rig.fadeMats);
}

export function animateAbyssMonster(
  rig: AbyssMonsterRig,
  time: number,
  seed: number,
  moveSpeed: number,
  atkSwing: number,
  hurtT: number,
  shieldActive: boolean,
  stunT = 0,
  statusHex = 0
): void {
  const stunned = stunT > 0;
  const t = time + seed;
  const moving = !stunned && moveSpeed > 0.15;
  const swing = !stunned && atkSwing > 0 ? Math.sin(Math.min(1, atkSwing) * Math.PI) : 0;

  if (hurtT > 0) {
    rig.glowMat.emissive.setHex(0xffffff);
    rig.glowMat.emissiveIntensity = 2.6;
  } else if (stunned) {
    rig.glowMat.emissive.setHex(0xfacc15);
    rig.glowMat.emissiveIntensity = 0.85 + 0.42 * Math.sin(time * 9.0 + seed);
  } else if (statusHex !== 0) {
    rig.glowMat.emissive.setHex(rig.baseGlowHex).lerp(_colA.setHex(statusHex), 0.48);
    rig.glowMat.emissiveIntensity = 1.45 + 0.35 * Math.sin(t * 3.0);
  } else {
    rig.glowMat.emissive.setHex(rig.baseGlowHex);
    rig.glowMat.emissiveIntensity = 1.35 + 0.35 * Math.sin(t * 3.0);
  }

  if (rig.statusAura && rig.statusAuraMat) {
    const auraHex = stunned ? 0xfacc15 : statusHex;
    if (auraHex !== 0) {
      rig.statusAura.visible = true;
      rig.statusAuraMat.color.setHex(auraHex);
      rig.statusAuraMat.opacity = 0.48 + 0.24 * Math.sin(time * 5.2 + seed);
      rig.statusAura.rotation.z = time * (stunned ? 2.6 : 1.35);
      const baseAuraScale = rig.kind === 'eclipse_sovereign' ? 1.72 : 1.0;
      rig.statusAura.scale.setScalar(baseAuraScale * (1 + 0.07 * Math.sin(time * 4.4 + seed)));
    } else {
      rig.statusAura.visible = false;
    }
  }

  if (rig.shieldGroup) {
    rig.shieldGroup.visible = shieldActive;
    if (shieldActive) rig.shieldGroup.rotation.y = t * 1.4;
  }

  let baseY = 0;
  let baseRotX = 0;

  if (rig.kind === 'eclipse_hound') {
    const legFreq = Math.max(5.5, Math.min(8.8, moveSpeed * 4.5));
    const stride = moving ? Math.sin(t * legFreq) * 0.58 : Math.sin(t * 2.2) * 0.06;
    if (rig.legs) {
      rig.legs[0].rotation.x = stride;
      rig.legs[1].rotation.x = -stride;
      rig.legs[2].rotation.x = -stride;
      rig.legs[3].rotation.x = stride;
    }
    baseY = (moving ? Math.abs(Math.sin(t * legFreq)) * 0.09 : 0) + swing * 0.16;
    baseRotX = swing * 0.28;
    if (rig.tail) rig.tail.rotation.y = Math.sin(t * 5.2) * 0.36;
  } else if (rig.kind === 'runic_sentinel') {
    baseY = Math.sin(t * 2.4) * 0.14;
    if (rig.core) rig.core.rotation.set(t * 1.2, t * 2.1, 0);
    if (rig.orbitGroup) rig.orbitGroup.rotation.y = t * (shieldActive ? 3.2 : 1.15);
    if (rig.arms) {
      rig.arms[0].rotation.x = -swing * 1.15 + Math.sin(t * 2) * 0.12;
      rig.arms[1].rotation.x = -swing * 1.15 - Math.sin(t * 2) * 0.12;
    }
  } else if (rig.kind === 'lantern_wraith') {
    baseY = Math.sin(t * 2.1) * 0.18;
    baseRotX = moving ? 0.1 : 0;
    if (rig.lantern) rig.lantern.rotation.z = Math.sin(t * 3.1) * 0.22 - swing * 0.55;
    if (rig.orbitGroup) rig.orbitGroup.rotation.y = -t * 1.8;
  } else if (rig.kind === 'ember_wyvern') {
    baseY = Math.sin(t * 3.8) * 0.22;
    baseRotX = swing * 0.35 + (moving ? 0.12 : 0);
    const flap = Math.sin(t * (moving ? 7.4 : 5.0)) * 0.54;
    if (rig.wings) {
      rig.wings[0].rotation.z = flap;
      rig.wings[1].rotation.z = -flap;
    }
    if (rig.tail) rig.tail.rotation.y = Math.sin(t * 4.2) * 0.28;
  } else {
    // Eclipse Sovereign
    baseY = Math.sin(t * 1.7) * 0.22;
    if (rig.halo) rig.halo.rotation.z = t * 0.85;
    if (rig.core) rig.core.scale.setScalar(1 + Math.sin(t * 3.8) * 0.12);
    if (rig.groundRing) rig.groundRing.rotation.z = -t * 0.9;
    if (rig.arms) {
      rig.arms[0].rotation.x = -swing * 1.35 + Math.sin(t * 1.9) * 0.16;
      rig.arms[1].rotation.x = -swing * 1.05 - Math.sin(t * 1.9) * 0.16;
    }
  }

  // Physical hurt flinch + squash recoil & dazed stun wobble (parity with Raid/Tower)
  let rotZ = 0;
  let sx = 1;
  let sy = 1;
  let sz = 1;
  if (stunned) {
    rotZ = Math.sin(time * 9.5 + seed) * 0.14;
    baseRotX += 0.12;
    baseY -= 0.06;
  }
  if (hurtT > 0) {
    const hp = Math.sin(Math.min(1, hurtT / 0.16) * Math.PI);
    baseRotX -= 0.18 * hp;
    baseY -= 0.04 * hp;
    sx += 0.08 * hp;
    sy -= 0.1 * hp;
    sz += 0.08 * hp;
  }

  rig.body.position.y = baseY;
  rig.body.rotation.set(baseRotX, 0, rotZ);
  rig.body.scale.set(sx, sy, sz);
}
