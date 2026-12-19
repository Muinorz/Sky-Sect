import * as THREE from 'three';
import type {
  AvatarRig,
  DiscipleData,
  SkillSlotKey,
  VillagerEntity,
  WeaponAnimGroup,
} from '../types/game';
import { getTwoHandWeaponGripPoint, solveDiscipleLeftHandOnWeapon } from './armPose';
import { LN } from './constants';
import { MANUAL_DASH_DURATION, type WeaponSpecialChoreo } from './gear';
import { computeAvatarMinBodyY, createTacticianTurret } from './models/characters';
import {
  evalManualAirPose,
  evalManualDashPose,
  evalQinggongJump,
  lerp,
  type ManualControlState,
} from './world';

export interface ChargedComboStep {
  choreo: WeaponSpecialChoreo;
  moveId: number;
  durMul: number;
  dmgRatio: number;
  hop?: boolean;
}

export const CHARGED_COMBO_CHAINS: Record<WeaponSpecialChoreo, [ChargedComboStep[], ChargedComboStep[]]> = {
  cyclone: [
    [
      { choreo: 'flurry', moveId: 4, durMul: 0.68, dmgRatio: 0.42 },
      { choreo: 'cyclone', moveId: 4, durMul: 0.84, dmgRatio: 0.54, hop: true },
      { choreo: 'cleave', moveId: 2, durMul: 0.88, dmgRatio: 0.72, hop: true },
    ],
    [
      { choreo: 'pierce', moveId: 3, durMul: 0.65, dmgRatio: 0.4 },
      { choreo: 'cyclone', moveId: 4, durMul: 0.82, dmgRatio: 0.54, hop: true },
      { choreo: 'nova', moveId: 2, durMul: 0.86, dmgRatio: 0.74 },
    ],
  ],
  flurry: [
    [
      { choreo: 'pierce', moveId: 3, durMul: 0.64, dmgRatio: 0.4 },
      { choreo: 'flurry', moveId: 4, durMul: 0.78, dmgRatio: 0.54 },
      { choreo: 'cyclone', moveId: 4, durMul: 0.84, dmgRatio: 0.74, hop: true },
    ],
    [
      { choreo: 'flurry', moveId: 4, durMul: 0.68, dmgRatio: 0.42 },
      { choreo: 'cleave', moveId: 2, durMul: 0.74, dmgRatio: 0.52, hop: true },
      { choreo: 'pierce', moveId: 3, durMul: 0.8, dmgRatio: 0.74 },
    ],
  ],
  cleave: [
    [
      { choreo: 'flurry', moveId: 4, durMul: 0.68, dmgRatio: 0.4 },
      { choreo: 'pierce', moveId: 3, durMul: 0.7, dmgRatio: 0.52 },
      { choreo: 'cleave', moveId: 2, durMul: 0.88, dmgRatio: 0.76, hop: true },
    ],
    [
      { choreo: 'pierce', moveId: 3, durMul: 0.66, dmgRatio: 0.42 },
      { choreo: 'cyclone', moveId: 4, durMul: 0.82, dmgRatio: 0.54, hop: true },
      { choreo: 'cleave', moveId: 2, durMul: 0.88, dmgRatio: 0.72, hop: true },
    ],
  ],
  pierce: [
    [
      { choreo: 'barrage', moveId: 5, durMul: 0.64, dmgRatio: 0.4 },
      { choreo: 'flurry', moveId: 4, durMul: 0.68, dmgRatio: 0.52 },
      { choreo: 'pierce', moveId: 3, durMul: 0.82, dmgRatio: 0.76 },
    ],
    [
      { choreo: 'pierce', moveId: 3, durMul: 0.64, dmgRatio: 0.42 },
      { choreo: 'cyclone', moveId: 4, durMul: 0.78, dmgRatio: 0.54, hop: true },
      { choreo: 'nova', moveId: 2, durMul: 0.82, dmgRatio: 0.72 },
    ],
  ],
  barrage: [
    [
      { choreo: 'pierce', moveId: 3, durMul: 0.64, dmgRatio: 0.4 },
      { choreo: 'barrage', moveId: 5, durMul: 0.76, dmgRatio: 0.54 },
      { choreo: 'nova', moveId: 2, durMul: 0.84, dmgRatio: 0.74 },
    ],
    [
      { choreo: 'barrage', moveId: 5, durMul: 0.68, dmgRatio: 0.42 },
      { choreo: 'flurry', moveId: 4, durMul: 0.72, dmgRatio: 0.52 },
      { choreo: 'pierce', moveId: 3, durMul: 0.8, dmgRatio: 0.74 },
    ],
  ],
  nova: [
    [
      { choreo: 'flurry', moveId: 4, durMul: 0.66, dmgRatio: 0.4 },
      { choreo: 'barrage', moveId: 5, durMul: 0.74, dmgRatio: 0.54 },
      { choreo: 'nova', moveId: 2, durMul: 0.88, dmgRatio: 0.74 },
    ],
    [
      { choreo: 'pierce', moveId: 3, durMul: 0.64, dmgRatio: 0.4 },
      { choreo: 'cyclone', moveId: 4, durMul: 0.8, dmgRatio: 0.54, hop: true },
      { choreo: 'nova', moveId: 2, durMul: 0.86, dmgRatio: 0.74 },
    ],
  ],
  sanctuary: [
    [
      { choreo: 'barrage', moveId: 5, durMul: 0.68, dmgRatio: 0.4 },
      { choreo: 'cyclone', moveId: 4, durMul: 0.8, dmgRatio: 0.54, hop: true },
      { choreo: 'sanctuary', moveId: 2, durMul: 0.88, dmgRatio: 0.74 },
    ],
    [
      { choreo: 'flurry', moveId: 4, durMul: 0.68, dmgRatio: 0.42 },
      { choreo: 'nova', moveId: 2, durMul: 0.78, dmgRatio: 0.54 },
      { choreo: 'sanctuary', moveId: 2, durMul: 0.86, dmgRatio: 0.72 },
    ],
  ],
};

export function pickChargedComboChain(base: WeaponSpecialChoreo): ChargedComboStep[] {
  const pair = CHARGED_COMBO_CHAINS[base] || CHARGED_COMBO_CHAINS.flurry;
  return Math.random() < 0.5 ? pair[0] : pair[1];
}

export interface DisciplePoseState {
  lx: number;
  rx: number;
  a0: number;
  a1: number;
  wr: number;
  tw: number;
  ln: number;
  y: number;
  az0: number;
  az1: number;
  ay0: number;
  ay1: number;
  swy: number;
  swz: number;
  ea0: number;
  ea1: number;
  lz0: number;
  lz1: number;
}

export interface DodgePoseFx {
  latOffset: number;
  rollZ: number;
  capeFlare: number;
}

export interface CombatAvatarAnimInput {
  rig: AvatarRig;
  d: DiscipleData;
  pzHost: { pz?: number[] };
  time: number;
  dt: number;
  seedIdx: number;
  posX: number;
  posZ: number;
  baseScale?: number;
  hulkMul?: number;
  speed: number;
  moving: boolean;
  walkBlend: number;
  walkPhase: number;
  animGroup: WeaponAnimGroup;
  weaponStyle: string;
  defaultChoreo: WeaponSpecialChoreo;
  showWeapon: boolean;
  airHeight: number | null;
  idleMode?: 'meditate' | 'waiting' | 'guard' | 'walk_only';
  readyT?: number;
  landT?: number;
  jumpT?: number;
  jumpDur?: number;
  jumpType?: 'leap' | 'dodge' | 'slam';
  strafeDir?: number;
  isManual?: boolean;
  mc?: ManualControlState | null;
  crossLeap?: { t: number; du: number } | null;
  lpCoilT?: number;
  lpWalkEdge?: boolean;
  ghostT?: number;
  ghostDur?: number;
  swt?: number;
  swD?: number;
  moveId?: number;
  skillSlot?: SkillSlotKey | null;
  isCharged?: boolean;
  poseChoreo?: WeaponSpecialChoreo;
  guardT?: number;
  guardDur?: number;
  guardDeflectT?: number;
  chargeHold?: boolean;
  chargeT?: number;
  chargeDur?: number;
  inStrikeReach?: boolean;
  dodgeT?: number;
  dodgeDur?: number;
  dodgeDir?: number;
  hurtRollZ?: number;
  far?: boolean;
}

export interface CombatAvatarAnimResult {
  dodgeLatX: number;
  dodgeLatZ: number;
  isMeditating: boolean;
}

export function createPoseState(): DisciplePoseState {
  return {
    lx: 0,
    rx: 0,
    a0: 0,
    a1: 0,
    wr: 1.15,
    tw: 0,
    ln: 0,
    y: 0,
    az0: -0.12,
    az1: 0.12,
    ay0: 0,
    ay1: 0,
    swy: 0,
    swz: 0,
    ea0: -0.22,
    ea1: -0.32,
    lz0: 0,
    lz1: 0,
  };
}

const _hulkCol = new THREE.Color(0x34e86a);
const _tmpHulkCol = new THREE.Color();
const _ikPoseTmp = createPoseState();
const _qBuf = createPoseState();
const _qGuardBuf = createPoseState();
const _r18Buf = new Array<number>(18).fill(0);
const _dodgeFxScratch: DodgePoseFx = { latOffset: 0, rollZ: 0, capeFlare: 0 };
const _combatAnimOut: CombatAvatarAnimResult = { dodgeLatX: 0, dodgeLatZ: 0, isMeditating: false };

function ss(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function copyPoseState(dst: DisciplePoseState, src: DisciplePoseState): void {
  dst.lx = src.lx;
  dst.rx = src.rx;
  dst.a0 = src.a0;
  dst.a1 = src.a1;
  dst.wr = src.wr;
  dst.tw = src.tw;
  dst.ln = src.ln;
  dst.y = src.y;
  dst.az0 = src.az0;
  dst.az1 = src.az1;
  dst.ay0 = src.ay0;
  dst.ay1 = src.ay1;
  dst.swy = src.swy;
  dst.swz = src.swz;
  dst.ea0 = src.ea0;
  dst.ea1 = src.ea1;
  dst.lz0 = src.lz0;
  dst.lz1 = src.lz1;
}

function writePoseToArray18(p: DisciplePoseState, out: number[]): void {
  out[0] = p.lx;
  out[1] = p.rx;
  out[2] = p.a0;
  out[3] = p.a1;
  out[4] = p.wr;
  out[5] = p.tw;
  out[6] = p.ln;
  out[7] = p.y;
  out[8] = p.az0;
  out[9] = p.az1;
  out[10] = p.ay0;
  out[11] = p.ay1;
  out[12] = p.swy;
  out[13] = p.swz;
  out[14] = p.ea0;
  out[15] = p.ea1;
  out[16] = p.lz0;
  out[17] = p.lz1;
}

export function isSpinMove(
  ln: number,
  moveId: number,
  skillSlot?: SkillSlotKey | null,
  isCharged?: boolean,
  choreo?: WeaponSpecialChoreo
): boolean {
  if (isCharged) {
    return choreo === 'cyclone';
  }
  if (skillSlot) {
    return (
      (ln === 0 && (skillSlot === 's2' || skillSlot === 'ult')) ||
      (ln === 7 && skillSlot === 'ult') ||
      (ln === 11 && skillSlot === 'ult')
    );
  }
  return ln === 0 && moveId === 4;
}

export function hitPeakOf(
  id: number,
  animGroup: WeaponAnimGroup,
  ln = -1,
  skillSlot?: SkillSlotKey | null,
  isCharged?: boolean,
  choreo?: WeaponSpecialChoreo
): number {
  if (isCharged) {
    if (choreo === 'flurry' || choreo === 'barrage') return 0.36;
    if (choreo === 'cleave' || choreo === 'nova') return 0.5;
    if (choreo === 'cyclone') return 0.45;
    return 0.42;
  }
  if (skillSlot === 'ult') {
    if (ln === 0 || ln === 11) return 0.56;
    if (ln === 1 || ln === 7) return 0.48;
    if (ln === 2 || ln === 6 || ln === 12) return 0.54;
    if (ln === 3 || ln === 9) return 0.5;
    if (ln === 4 || ln === 8) return 0.46;
    if (ln === 5 || ln === 10) return 0.48;
  }
  if (skillSlot === 's2') {
    if (ln === 0 || ln === 11) return 0.48;
    if (ln === 1 || ln === 6 || ln === 7 || ln === 12) return 0.48;
    if (ln === 2 || ln === 3 || ln === 9) return 0.46;
    if (ln === 4 || ln === 8) return 0.42;
    if (ln === 5 || ln === 10) return 0.44;
  }
  if (skillSlot === 's1') {
    if (ln === 0 || ln === 4 || ln === 8 || ln === 11) return 0.36;
    if (ln === 5 || ln === 10) return 0.38;
    if (ln === 1 || ln === 6 || ln === 7 || ln === 12) return 0.44;
    return 0.4;
  }
  if (animGroup === 'bow' || animGroup === 'gauntlet' || animGroup === 'launcher') {
    if (id === 2 || id === 4 || id === 5) return 0.44;
    return 0.35;
  }
  if (animGroup === 'bot') {
    if (id === 2 || id === 4 || id === 5) return 0.42;
    return 0.36;
  }
  if (animGroup === 'wand') {
    if (id === 2 || id === 4) return 0.44;
    return 0.36;
  }
  if (animGroup === 'alchemy') {
    if (id === 2 || id === 4 || id === 5) return 0.46;
    return 0.42;
  }
  if (animGroup === 'hammer') {
    if (id === 2 || id === 4 || id === 5) return 0.52;
    return 0.48;
  }
  if (id === 3) return 0.38;
  if (id === 4) return 0.48;
  if (id === 2 || id === 5) return 0.5;
  return 0.45;
}

function tintSingleHulkMat(mat: THREE.Material, active: boolean): THREE.Material {
  if (!(mat instanceof THREE.MeshStandardMaterial)) return mat;
  const saved = mat.userData?.__origHulk as { col: number; em: number; emI: number } | undefined;
  if (!saved && mat.color.r < 0.08 && mat.color.g < 0.08 && mat.color.b < 0.08) {
    return mat;
  }
  if (active) {
    let targetMat = mat;
    if (targetMat.userData?.sharedMat) {
      targetMat = targetMat.clone();
      targetMat.userData = { ...targetMat.userData, sharedMat: false };
    }
    if (!targetMat.userData) targetMat.userData = {};
    if (!targetMat.userData.__origHulk) {
      targetMat.userData.__origHulk = {
        col: targetMat.color.getHex(),
        em: targetMat.emissive.getHex(),
        emI: targetMat.emissiveIntensity,
      };
    }
    const orig = targetMat.userData.__origHulk as { col: number; em: number; emI: number };
    _tmpHulkCol.setHex(orig.col).lerp(_hulkCol, 0.56);
    targetMat.color.copy(_tmpHulkCol);
    targetMat.emissive.setHex(0x147a32);
    targetMat.emissiveIntensity = Math.max(orig.emI, 0.34);
    return targetMat;
  }
  if (saved) {
    mat.color.setHex(saved.col);
    mat.emissive.setHex(saved.em);
    mat.emissiveIntensity = saved.emI;
  }
  return mat;
}

export function setHulkAvatarTint(rig: AvatarRig, active: boolean): void {
  if (Boolean(rig.hulkTintActive) === active) return;
  rig.hulkTintActive = active;
  rig.grp.traverse((obj) => {
    if (obj === rig.lod || obj === rig.bar || obj === rig.blob) return;
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    if (Array.isArray(mesh.material)) {
      for (let i = 0; i < mesh.material.length; i++) {
        mesh.material[i] = tintSingleHulkMat(mesh.material[i], active);
      }
    } else {
      mesh.material = tintSingleHulkMat(mesh.material, active);
    }
  });
}

function tintSingleStealthMat(mat: THREE.Material, active: boolean): THREE.Material {
  if (!(mat instanceof THREE.MeshStandardMaterial)) return mat;
  const saved = mat.userData?.__origStealth as
    | { opacity: number; transparent: boolean; depthWrite: boolean; em: number; emI: number }
    | undefined;
  if (active) {
    let targetMat = mat;
    if (targetMat.userData?.sharedMat) {
      targetMat = targetMat.clone();
      targetMat.userData = { ...targetMat.userData, sharedMat: false };
    }
    if (!targetMat.userData) targetMat.userData = {};
    if (!targetMat.userData.__origStealth) {
      targetMat.userData.__origStealth = {
        opacity: targetMat.opacity,
        transparent: targetMat.transparent,
        depthWrite: targetMat.depthWrite,
        em: targetMat.emissive.getHex(),
        emI: targetMat.emissiveIntensity,
      };
    }
    targetMat.transparent = true;
    targetMat.depthWrite = false;
    targetMat.opacity = Math.min(targetMat.opacity, 0.28);
    targetMat.emissive.setHex(0x4c1d95);
    targetMat.emissiveIntensity = Math.max(targetMat.emissiveIntensity, 0.42);
    targetMat.needsUpdate = true;
    return targetMat;
  }
  if (saved) {
    mat.opacity = saved.opacity;
    mat.transparent = saved.transparent;
    mat.depthWrite = saved.depthWrite;
    mat.emissive.setHex(saved.em);
    mat.emissiveIntensity = saved.emI;
    mat.needsUpdate = true;
    delete mat.userData.__origStealth;
  }
  return mat;
}

export function setStealthAvatarVisual(rig: AvatarRig, active: boolean): void {
  if (Boolean(rig.stealthTintActive) === active) return;
  rig.stealthTintActive = active;
  rig.grp.traverse((obj) => {
    if (obj === rig.lod || obj === rig.bar || obj === rig.blob) return;
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    if (Array.isArray(mesh.material)) {
      for (let i = 0; i < mesh.material.length; i++) {
        mesh.material[i] = tintSingleStealthMat(mesh.material[i], active);
      }
    } else {
      mesh.material = tintSingleStealthMat(mesh.material, active);
    }
  });
}

export function computeBlinkBehindPos(
  fromX: number,
  fromZ: number,
  targetX: number,
  targetZ: number,
  dist = 1.05
): { x: number; z: number; yaw: number } {
  const dx = targetX - fromX;
  const dz = targetZ - fromZ;
  const len = Math.hypot(dx, dz) || 1;
  const ux = dx / len;
  const uz = dz / len;
  const x = targetX + ux * dist;
  const z = targetZ + uz * dist;
  // Face straight back at the target's back
  const yaw = Math.atan2(targetX - x, targetZ - z);
  return { x, z, yaw };
}

function tintSingleBerserkMat(mat: THREE.Material, level: 0 | 1 | 2): THREE.Material {
  if (!(mat instanceof THREE.MeshStandardMaterial)) return mat;
  const saved = mat.userData?.__origBerserk as
    | { em: number; emI: number }
    | undefined;
  if (level > 0) {
    let targetMat = mat;
    if (targetMat.userData?.sharedMat) {
      targetMat = targetMat.clone();
      targetMat.userData = { ...targetMat.userData, sharedMat: false };
    }
    if (!targetMat.userData) targetMat.userData = {};
    if (!targetMat.userData.__origBerserk) {
      targetMat.userData.__origBerserk = {
        em: targetMat.emissive.getHex(),
        emI: targetMat.emissiveIntensity,
      };
    }
    targetMat.emissive.setHex(level === 2 ? 0xff4d1c : 0xb91c1c);
    targetMat.emissiveIntensity = Math.max(targetMat.emissiveIntensity, level === 2 ? 0.72 : 0.36);
    targetMat.needsUpdate = true;
    return targetMat;
  }
  if (saved) {
    mat.emissive.setHex(saved.em);
    mat.emissiveIntensity = saved.emI;
    mat.needsUpdate = true;
    delete mat.userData.__origBerserk;
  }
  return mat;
}

export function setBerserkAvatarVisual(rig: AvatarRig, level: 0 | 1 | 2): void {
  const prev: 0 | 1 | 2 = rig.berserkTintLevel ?? 0;
  if (prev === level) return;
  rig.berserkTintLevel = level;
  rig.grp.traverse((obj) => {
    if (obj === rig.lod || obj === rig.bar || obj === rig.blob) return;
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    if (Array.isArray(mesh.material)) {
      for (let i = 0; i < mesh.material.length; i++) {
        mesh.material[i] = tintSingleBerserkMat(mesh.material[i], level);
      }
    } else {
      mesh.material = tintSingleBerserkMat(mesh.material, level);
    }
  });
}

export function computeDashThroughPos(
  fromX: number,
  fromZ: number,
  targetX: number,
  targetZ: number,
  passDist = 1.65
): { x: number; z: number; yaw: number } {
  const dx = targetX - fromX;
  const dz = targetZ - fromZ;
  const len = Math.hypot(dx, dz) || 1;
  const ux = dx / len;
  const uz = dz / len;
  const x = targetX + ux * passDist;
  const z = targetZ + uz * passDist;
  const yaw = Math.atan2(targetX - x, targetZ - z);
  return { x, z, yaw };
}

function tintSingleReflectMat(mat: THREE.Material, active: boolean): THREE.Material {
  if (!(mat instanceof THREE.MeshStandardMaterial)) return mat;
  const saved = mat.userData?.__origReflect as { em: number; emI: number } | undefined;
  if (active) {
    let targetMat = mat;
    if (targetMat.userData?.sharedMat) {
      targetMat = targetMat.clone();
      targetMat.userData = { ...targetMat.userData, sharedMat: false };
    }
    if (!targetMat.userData) targetMat.userData = {};
    if (!targetMat.userData.__origReflect) {
      targetMat.userData.__origReflect = {
        em: targetMat.emissive.getHex(),
        emI: targetMat.emissiveIntensity,
      };
    }
    targetMat.emissive.setHex(0xfbbf24);
    targetMat.emissiveIntensity = Math.max(targetMat.emissiveIntensity, 0.44);
    targetMat.needsUpdate = true;
    return targetMat;
  }
  if (saved) {
    mat.emissive.setHex(saved.em);
    mat.emissiveIntensity = saved.emI;
    mat.needsUpdate = true;
    delete mat.userData.__origReflect;
  }
  return mat;
}

export function setReflectAvatarVisual(rig: AvatarRig, active: boolean): void {
  if (Boolean(rig.reflectTintActive) === active) return;
  rig.reflectTintActive = active;
  rig.grp.traverse((obj) => {
    if (obj === rig.lod || obj === rig.bar || obj === rig.blob) return;
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    if (Array.isArray(mesh.material)) {
      for (let i = 0; i < mesh.material.length; i++) {
        mesh.material[i] = tintSingleReflectMat(mesh.material[i], active);
      }
    } else {
      mesh.material = tintSingleReflectMat(mesh.material, active);
    }
  });
}

export function computeBackstepPos(
  fromX: number,
  fromZ: number,
  targetX: number,
  targetZ: number,
  backDist = 1.45
): { x: number; z: number; yaw: number } {
  const dx = fromX - targetX;
  const dz = fromZ - targetZ;
  const len = Math.hypot(dx, dz) || 1;
  const x = fromX + (dx / len) * backDist;
  const z = fromZ + (dz / len) * backDist;
  const yaw = Math.atan2(targetX - x, targetZ - z);
  return { x, z, yaw };
}

export function stepHulkRigVisual(v: VillagerEntity, rig: AvatarRig, dt: number, baseScale = 0.37): number {
  const active = (v.hulkFormT || 0) > 0 && !v.sx?.ko;
  const targetMul = active ? v.hulkScale || 1.52 : 1;
  const curMul = rig.hulkVisualMul ?? 1;
  let nextMul = curMul + (targetMul - curMul) * Math.min(1, dt * (active ? 10 : 7));
  if (Math.abs(nextMul - targetMul) < 0.004) nextMul = targetMul;
  rig.hulkVisualMul = nextMul;
  setHulkAvatarTint(rig, active);
  setStealthAvatarVisual(rig, (v.stealthT || 0) > 0 && !v.sx?.ko);
  setReflectAvatarVisual(rig, (v.reflectT || 0) > 0 && !v.sx?.ko);
  const d = v.sx;
  let berserkLv: 0 | 1 | 2 = 0;
  if (d && !d.ko && d.ln === 6) {
    const baseMaxHp = Math.max(1, d.s?.[0] || 1);
    if ((v.berserkImmuneT || 0) > 0) {
      berserkLv = 2;
    } else if (d.hp / baseMaxHp < 0.65) {
      berserkLv = 1;
    }
  }
  setBerserkAvatarVisual(rig, berserkLv);
  rig.grp.scale.setScalar(baseScale * nextMul);
  if (rig.lod) rig.lod.scale.setScalar(0.76 * nextMul);
  return nextMul;
}

export function guardPose(
  animGroup: WeaponAnimGroup,
  br: number,
  o: DisciplePoseState,
  ln = -1,
  weaponStyle?: string,
  shoulderX = 0.26
): void {
  o.ay0 = 0;
  o.ay1 = 0;
  o.swy = 0;
  o.swz = 0;
  o.ea0 = 0;
  o.ea1 = 0;
  if (animGroup === 'shield') {
    o.lx = -0.38;
    o.rx = 0.38;
    o.a0 = -0.66 + br * 0.04;
    o.a1 = -1.04 + br * 0.03;
    o.az0 = -0.22;
    o.az1 = -0.24;
    o.ay0 = 0.18;
    o.ay1 = 0.22;
    o.wr = 1.48;
    o.swy = 0.24;
    o.swz = 0.06;
    o.tw = 0.18;
    o.ln = 0.16;
    o.y = -0.065 + br * 0.012;
  } else if (animGroup === 'launcher') {
    o.lx = -0.38;
    o.rx = 0.38;
    o.a1 = -0.52 + br * 0.02;
    o.az1 = -0.82;
    o.ay1 = -0.2;
    o.wr = 0.58;
    o.swy = -0.26;
    o.swz = 0.42;
    o.tw = -0.22;
    o.ln = 0.14;
    o.y = -0.055 + br * 0.012;
    const grip = getTwoHandWeaponGripPoint(weaponStyle, animGroup) ?? [0, 0.16, 0.18];
    solveDiscipleLeftHandOnWeapon(o, shoulderX, grip[0], grip[1], grip[2]);
  } else if (animGroup === 'bot') {
    o.lx = -0.3;
    o.rx = 0.32;
    o.a0 = -0.82 - br * 0.03;
    o.a1 = -0.98 + br * 0.03;
    o.az0 = 0.34;
    o.az1 = 0.14;
    o.ay0 = -0.24;
    o.wr = 0.98;
    o.tw = -0.18;
    o.ln = 0.08;
    o.y = -0.03 + br * 0.016;
  } else if (animGroup === 'hammer') {
    const isPolearm = weaponStyle === 'halberd_sky' || weaponStyle === 'spear_azure';
    o.lx = ln === 1 ? -0.38 : -0.34;
    o.rx = ln === 1 ? 0.38 : 0.35;
    o.a1 = (isPolearm ? -0.84 : -0.88) + br * 0.03;
    o.ay1 = -0.18;
    o.az1 = isPolearm ? -0.66 : -0.68;
    o.wr = isPolearm ? 1.06 : 1.1;
    o.swy = 0.12;
    o.swz = isPolearm ? 0.66 : 0.64;
    o.tw = ln === 1 ? -0.24 : -0.18;
    o.ln = ln === 1 ? 0.16 : 0.12;
    o.y = (ln === 1 ? -0.055 : -0.04) + br * 0.013;
    const grip = getTwoHandWeaponGripPoint(weaponStyle, animGroup) ?? [0, 0.17, 0];
    solveDiscipleLeftHandOnWeapon(o, shoulderX, grip[0], grip[1], grip[2]);
  } else if (animGroup === 'gauntlet') {
    if (ln === 4) {
      o.lx = -0.36;
      o.rx = 0.36;
      o.a0 = -0.86 - br * 0.03;
      o.a1 = -1.08 + br * 0.03;
      o.az0 = 0.28;
      o.az1 = 0.16;
      o.wr = 0.04;
      o.tw = -0.34;
      o.ln = 0.2;
      o.y = -0.07 + br * 0.01;
    } else {
      o.lx = -0.32;
      o.rx = 0.32;
      o.a0 = -0.72 - br * 0.04;
      o.a1 = -0.86 + br * 0.04;
      o.az0 = -0.22;
      o.az1 = 0.24;
      o.wr = 0.12;
      o.tw = -0.14;
      o.ln = 0.12;
      o.y = -0.045 + br * 0.012;
    }
  } else if (animGroup === 'wand') {
    if (ln === 4) {
      o.lx = -0.34;
      o.rx = 0.36;
      o.a0 = -0.78 + br * 0.03;
      o.a1 = -1.02 + br * 0.03;
      o.az0 = 0.32;
      o.az1 = 0.14;
      o.ay0 = -0.26;
      o.wr = 1.48;
      o.tw = -0.34;
      o.ln = 0.18;
      o.y = -0.06 + br * 0.01;
    } else {
      o.lx = -0.2;
      o.rx = 0.22;
      o.a0 = -0.94 + br * 0.04;
      o.a1 = -0.88 + br * 0.04;
      o.az0 = 0.28;
      o.az1 = 0.18;
      o.wr = 1.44;
      o.tw = -0.22;
      o.ln = -0.02;
      o.y = 0.03 + br * 0.022;
    }
  } else if (animGroup === 'alchemy') {
    o.lx = -0.18;
    o.rx = 0.2;
    o.a0 = -0.56 - br * 0.04;
    o.a1 = -0.44 + br * 0.04;
    o.az0 = 0.34;
    o.az1 = 0.24;
    o.ay0 = -0.38;
    o.ay1 = -0.18;
    o.wr = 0.44;
    o.swy = 0.14;
    o.tw = -0.06;
    o.ln = 0.04;
    o.y = -0.01 + br * 0.016;
  } else if (animGroup === 'staff') {
    if (weaponStyle === 'staff_lotus' || weaponStyle === 'trident_abyss') {
      o.lx = -0.24;
      o.rx = 0.26;
      o.a1 = -0.96 + br * 0.03;
      o.ay1 = -0.06;
      o.az1 = -0.24;
      o.wr = 1.02;
      o.swy = 0.04;
      o.swz = 0.1;
      o.tw = -0.16;
      o.ln = -0.02;
      o.y = 0.03 + br * 0.022;
      solveDiscipleLeftHandOnWeapon(o, shoulderX, 0, 0.24, 0);
    } else {
      o.lx = -0.22;
      o.rx = 0.24;
      o.a0 = -0.96 - br * 0.04;
      o.a1 = -0.78 + br * 0.04;
      o.az0 = 0.32;
      o.az1 = 0.24;
      o.ay0 = 0.22;
      o.wr = 0.78;
      o.tw = -0.14;
      o.ln = -0.04;
      o.y = 0.035 + br * 0.022;
    }
  } else if (animGroup === 'bow') {
    if (weaponStyle === 'crossbow_dragon' || weaponStyle === 'cannon_repeater') {
      o.lx = -0.36;
      o.rx = 0.38;
      o.a1 = -0.92 + br * 0.02;
      o.az1 = -0.4;
      o.ay1 = -0.1;
      o.wr = 0.94;
      o.swy = -0.06;
      o.swz = 0.24;
      o.tw = -0.22;
      o.ln = 0.16;
      o.y = -0.065 + br * 0.01;
      solveDiscipleLeftHandOnWeapon(o, shoulderX, 0, 0.17, 0.17);
    } else {
      o.lx = -0.36;
      o.rx = 0.38;
      o.a1 = -1.26 + br * 0.02;
      o.az1 = -0.06;
      o.ay1 = 0;
      o.wr = 1.26;
      o.swy = 0;
      o.swz = -0.18;
      o.tw = -0.24;
      o.ln = 0.14;
      o.y = -0.06 + br * 0.01;
      const grip = getTwoHandWeaponGripPoint(weaponStyle, animGroup) ?? [0, 0.03, -0.18];
      solveDiscipleLeftHandOnWeapon(o, shoulderX, grip[0], grip[1], grip[2]);
    }
  } else if (animGroup === 'sword' || ln === 0 || ln === 6 || ln === 11) {
    if (
      weaponStyle === 'greatsword_dragon' ||
      weaponStyle === 'greatsword_colossus' ||
      weaponStyle === 'greatsword_abyss'
    ) {
      o.lx = -0.34;
      o.rx = 0.36;
      o.a1 = -1.12 + br * 0.03;
      o.az1 = -0.46;
      o.ay1 = -0.08;
      o.wr = 1.2;
      o.swy = 0.04;
      o.swz = -0.38;
      o.tw = -0.22;
      o.ln = 0.16;
      o.y = -0.055 + br * 0.014;
      solveDiscipleLeftHandOnWeapon(o, shoulderX, 0, -0.115, 0);
    } else {
      o.lx = -0.32;
      o.rx = 0.34;
      o.a0 = -0.22 + br * 0.03;
      o.a1 = -0.88 + br * 0.04;
      o.az0 = -0.46;
      o.az1 = 0.2;
      o.ay0 = -0.25;
      o.wr = 1.72;
      o.tw = -0.34;
      o.ln = 0.2;
      o.y = -0.055 + br * 0.014;
    }
  } else {
    o.lx = -0.2;
    o.rx = 0.22;
    o.a0 = -0.64 + br * 0.03;
    o.a1 = -0.66 + br * 0.03;
    o.az0 = 0.14;
    o.az1 = 0.14;
    o.wr = 1.48;
    o.tw = -0.06;
    o.ln = 0.06;
    o.y = -0.015 + br * 0.01;
  }

  const breath01 = br * 0.5 + 0.5;
  o.lx -= breath01 * 0.036;
  o.rx += breath01 * 0.028;
  o.ln += br * 0.026;
  o.tw += br * 0.026;
  const minFloorY = computeAvatarMinBodyY(o.ln, o.lx, o.rx);
  o.y = Math.max(o.y, minFloorY + 0.003) + breath01 * 0.014;
}

export function waitingReadyPose(
  animGroup: WeaponAnimGroup,
  time: number,
  seedIdx: number,
  o: DisciplePoseState,
  ln = -1,
  weaponStyle?: string,
  shoulderX = 0.26
): void {
  const breath = Math.sin(time * 2.5 + seedIdx * 1.3);
  const sway = Math.sin(time * 1.25 + seedIdx * 1.9);
  const flourish = Math.cos(time * 1.9 + seedIdx * 1.1);
  const weightShift = Math.sin(time * 1.1 + seedIdx * 1.7);
  const bounce = breath * 0.5 + 0.5;
  guardPose(animGroup, breath * 1.05, o, ln, weaponStyle, shoulderX);

  o.lx = -0.055 + weightShift * 0.045;
  o.rx = 0.055 - weightShift * 0.045;
  o.tw += sway * 0.16;
  o.ln = 0.03 + breath * 0.024;

  const twoHandedLocked =
    animGroup === 'hammer' ||
    animGroup === 'bow' ||
    animGroup === 'launcher' ||
    weaponStyle === 'staff_lotus' ||
    weaponStyle === 'trident_abyss' ||
    weaponStyle === 'greatsword_dragon' ||
    weaponStyle === 'greatsword_colossus' ||
    weaponStyle === 'greatsword_abyss';

  if (!twoHandedLocked) {
    o.a0 += sway * 0.08 + breath * 0.045;
    o.a1 += flourish * 0.07 - 0.04;
    o.ea0 = (o.ea0 || 0) - 0.14 + breath * 0.07;
    o.ea1 = (o.ea1 || 0) - 0.16 + flourish * 0.06;
    o.wr += sway * 0.07;
  } else {
    o.a1 += breath * 0.04;
    o.swz += sway * 0.04;
  }

  const minFloorY = computeAvatarMinBodyY(o.ln, o.lx, o.rx);
  o.y = minFloorY + 0.005 + bounce * 0.015;
}

export function defenseGuardPose(
  animGroup: WeaponAnimGroup,
  guardU: number,
  br: number,
  time: number,
  o: DisciplePoseState,
  ln = -1,
  deflectT = 0,
  weaponStyle?: string,
  shoulderX = 0.26
): void {
  const enter = ss(guardU / 0.14);
  const breathe = Math.sin(time * 5.2) * 0.022 + br * 0.012;
  const df = deflectT > 0 ? Math.sin(Math.min(1, deflectT / 0.28) * Math.PI) : 0;

  o.ay0 = o.ay0 ?? 0;
  o.ay1 = o.ay1 ?? 0;
  o.ea0 = o.ea0 ?? 0;
  o.ea1 = o.ea1 ?? 0;
  o.swy = o.swy ?? 0;
  o.swz = o.swz ?? 0;

  if (animGroup === 'shield') {
    o.lx = lerp(o.lx, -0.46, enter);
    o.rx = lerp(o.rx, 0.48, enter);
    o.y = lerp(o.y, -0.105 + breathe * 0.35, enter) - df * 0.03;
    o.tw = lerp(o.tw, 0.42, enter) - df * 0.26;
    o.ln = lerp(o.ln, 0.14, enter) - df * 0.22;
    o.a1 = lerp(o.a1, -1.18 + breathe * 0.8, enter) - df * 0.2;
    o.ea1 = 0;
    o.az1 = lerp(o.az1, -0.58, enter) + df * 0.28;
    o.ay1 = lerp(o.ay1, 0.34, enter);
    o.a0 = lerp(o.a0, -0.94 - breathe * 0.6, enter) - df * 0.14;
    o.ea0 = 0;
    o.az0 = lerp(o.az0, 0.42, enter);
    o.ay0 = lerp(o.ay0, 0.28, enter);
    o.wr = lerp(o.wr, 1.48, enter);
    o.swy = lerp(o.swy, 0.68, enter) - df * 0.22;
    o.swz = lerp(o.swz, 0.08, enter) + df * 0.18;
    return;
  }

  if (animGroup === 'staff' || animGroup === 'wand' || animGroup === 'alchemy') {
    if (weaponStyle === 'staff_lotus' || weaponStyle === 'trident_abyss') {
      const ik = _ikPoseTmp;
      ik.a1 = -0.92 + breathe * 0.5 - df * 0.14;
      ik.ea1 = 0;
      ik.ay1 = -0.2;
      ik.az1 = -0.66 - df * 0.1;
      ik.wr = 1.12;
      ik.swy = 0.14;
      ik.swz = 0.78 + df * 0.16;
      solveDiscipleLeftHandOnWeapon(ik, shoulderX, 0, 0.24, 0);
      o.lx = lerp(o.lx, -0.34, enter);
      o.rx = lerp(o.rx, 0.34, enter);
      o.y = lerp(o.y, 0.01 + Math.sin(time * 4.6) * 0.016, enter) + df * 0.03;
      o.tw = lerp(o.tw, -0.24, enter) + df * 0.28;
      o.ln = lerp(o.ln, -0.06, enter) - df * 0.18;
      o.a0 = lerp(o.a0, ik.a0, enter);
      o.a1 = lerp(o.a1, ik.a1, enter);
      o.az0 = lerp(o.az0, ik.az0, enter);
      o.az1 = lerp(o.az1, ik.az1, enter);
      o.ay0 = lerp(o.ay0, ik.ay0, enter);
      o.ay1 = lerp(o.ay1, ik.ay1, enter);
      o.ea0 = 0;
      o.ea1 = 0;
      o.wr = lerp(o.wr, ik.wr, enter);
      o.swy = lerp(o.swy, ik.swy, enter);
      o.swz = lerp(o.swz, ik.swz, enter);
      return;
    }
    o.lx = lerp(o.lx, -0.26, enter);
    o.rx = lerp(o.rx, 0.28, enter);
    o.y = lerp(o.y, 0.04 + Math.sin(time * 4.6) * 0.018, enter) + df * 0.04;
    o.tw = lerp(o.tw, -0.12, enter) + df * 0.22;
    o.ln = lerp(o.ln, -0.06, enter) - df * 0.18;
    o.a0 = lerp(o.a0, -1.04 + breathe * 0.9, enter) - df * 0.18;
    o.ea0 = 0;
    o.a1 = lerp(o.a1, -1.02 - breathe * 0.9, enter) - df * 0.18;
    o.ea1 = 0;
    o.az0 = lerp(o.az0, 0.42, enter) + df * 0.2;
    o.az1 = lerp(o.az1, -0.42, enter) - df * 0.2;
    o.ay0 = lerp(o.ay0, 0.36, enter);
    o.ay1 = lerp(o.ay1, -0.36, enter);
    o.wr = lerp(o.wr, 0.72, enter);
    o.swy = lerp(o.swy, -0.28, enter);
    o.swz = lerp(o.swz, 0.26, enter) + df * 0.25;
    return;
  }

  if (animGroup === 'bow' || animGroup === 'launcher' || animGroup === 'bot' || animGroup === 'gauntlet') {
    if (
      weaponStyle === 'crossbow_dragon' ||
      weaponStyle === 'cannon_repeater' ||
      animGroup === 'launcher' ||
      weaponStyle === 'bow_runic' ||
      animGroup === 'bow'
    ) {
      const ik = _ikPoseTmp;
      const isBow = animGroup === 'bow' && weaponStyle !== 'crossbow_dragon' && weaponStyle !== 'cannon_repeater';
      ik.a1 = (isBow ? -1.28 : -0.92) - breathe * 0.45 - df * 0.12;
      ik.ea1 = 0;
      ik.ay1 = isBow ? 0 : -0.1;
      ik.az1 = isBow ? -0.06 : -0.4;
      ik.wr = isBow ? 1.28 : 0.94;
      ik.swy = isBow ? 0 : -0.06;
      ik.swz = isBow ? -0.18 : 0.24 + df * 0.12;
      const grip =
        getTwoHandWeaponGripPoint(weaponStyle, animGroup) ?? (isBow ? [0, 0.03, -0.18] : [0, 0.16, 0.18]);
      solveDiscipleLeftHandOnWeapon(ik, shoulderX, grip[0], grip[1], grip[2]);
      o.lx = lerp(o.lx, -0.44, enter);
      o.rx = lerp(o.rx, 0.44, enter);
      o.y = lerp(o.y, -0.105 + breathe * 0.3, enter) - df * 0.025;
      o.tw = lerp(o.tw, -0.38, enter) + df * 0.34;
      o.ln = lerp(o.ln, 0.08, enter) - df * 0.24;
      o.a0 = lerp(o.a0, ik.a0, enter);
      o.a1 = lerp(o.a1, ik.a1, enter);
      o.az0 = lerp(o.az0, ik.az0, enter);
      o.az1 = lerp(o.az1, ik.az1, enter);
      o.ay0 = lerp(o.ay0, ik.ay0, enter);
      o.ay1 = lerp(o.ay1, ik.ay1, enter);
      o.ea0 = 0;
      o.ea1 = 0;
      o.wr = lerp(o.wr, ik.wr, enter);
      o.swy = lerp(o.swy, ik.swy, enter);
      o.swz = lerp(o.swz, ik.swz, enter);
      return;
    }
    o.lx = lerp(o.lx, -0.44, enter);
    o.rx = lerp(o.rx, 0.44, enter);
    o.y = lerp(o.y, -0.105 + breathe * 0.3, enter) - df * 0.025;
    o.tw = lerp(o.tw, -0.52, enter) + df * 0.34;
    o.ln = lerp(o.ln, 0.08, enter) - df * 0.24;
    o.a0 = lerp(o.a0, -1.04 + breathe * 0.7, enter) - df * 0.16;
    o.ea0 = 0;
    o.az0 = lerp(o.az0, -0.42, enter) + df * 0.26;
    o.ay0 = lerp(o.ay0, -0.24, enter);
    o.a1 = lerp(o.a1, -0.84 - breathe * 0.7, enter) - df * 0.14;
    o.ea1 = 0;
    o.az1 = lerp(o.az1, 0.34, enter) - df * 0.22;
    o.wr = animGroup === 'gauntlet' ? 0.14 : lerp(o.wr, 0.92, enter);
    o.swy = lerp(o.swy, -0.35, enter);
    o.swz = lerp(o.swz, 0.32, enter) + df * 0.28;
    return;
  }

  const twoHandMeleeGrip =
    weaponStyle === 'greatsword_dragon' ||
    weaponStyle === 'greatsword_colossus' ||
    weaponStyle === 'greatsword_abyss' ||
    weaponStyle === 'halberd_sky' ||
    weaponStyle === 'spear_azure' ||
    weaponStyle === 'axe_titan' ||
    weaponStyle === 'axe_colossus_jade' ||
    weaponStyle === 'hammer_thor' ||
    weaponStyle === 'hammer_monolith' ||
    weaponStyle === 'steward_mallet' ||
    weaponStyle === 'hammer_earth_anvil' ||
    weaponStyle === 'hammer_jade_chisel' ||
    animGroup === 'hammer'
      ? getTwoHandWeaponGripPoint(weaponStyle, animGroup)
      : null;
  if (twoHandMeleeGrip) {
    const ik = _ikPoseTmp;
    const isGreatsword =
      weaponStyle === 'greatsword_dragon' ||
      weaponStyle === 'greatsword_colossus' ||
      weaponStyle === 'greatsword_abyss';
    ik.a1 = (isGreatsword ? -1.36 : -0.94) + breathe * 0.5 - df * 0.14;
    ik.ea1 = 0;
    ik.ay1 = isGreatsword ? -0.14 : -0.18;
    ik.az1 = (isGreatsword ? -0.82 : -0.68) - df * 0.08;
    ik.wr = isGreatsword ? 1.46 : 1.14;
    ik.swy = isGreatsword ? -0.06 + df * 0.2 : 0.14 + df * 0.2;
    ik.swz = isGreatsword ? -0.54 - df * 0.14 : 0.76 + df * 0.16;
    solveDiscipleLeftHandOnWeapon(ik, shoulderX, twoHandMeleeGrip[0], twoHandMeleeGrip[1], twoHandMeleeGrip[2]);
    o.lx = lerp(o.lx, -0.44, enter);
    o.rx = lerp(o.rx, 0.44, enter);
    o.y = lerp(o.y, -0.095 + breathe * 0.35, enter) - df * 0.025;
    o.tw = lerp(o.tw, -0.38, enter) + df * 0.36;
    o.ln = lerp(o.ln, -0.05, enter) - df * 0.22;
    o.a0 = lerp(o.a0, ik.a0, enter);
    o.a1 = lerp(o.a1, ik.a1, enter);
    o.az0 = lerp(o.az0, ik.az0, enter);
    o.az1 = lerp(o.az1, ik.az1, enter);
    o.ay0 = lerp(o.ay0, ik.ay0, enter);
    o.ay1 = lerp(o.ay1, ik.ay1, enter);
    o.ea0 = 0;
    o.ea1 = 0;
    o.wr = lerp(o.wr, ik.wr, enter);
    o.swy = lerp(o.swy, ik.swy, enter);
    o.swz = lerp(o.swz, ik.swz, enter);
    return;
  }

  o.lx = lerp(o.lx, -0.44, enter);
  o.rx = lerp(o.rx, 0.44, enter);
  o.y = lerp(o.y, -0.095 + breathe * 0.35, enter) - df * 0.025;
  o.tw = lerp(o.tw, ln === 0 ? -0.46 : -0.38, enter) + df * 0.36;
  o.ln = lerp(o.ln, -0.05, enter) - df * 0.22;
  o.a1 = lerp(o.a1, -1.24 + breathe * 0.6, enter) - df * 0.2;
  o.ea1 = 0;
  o.az1 = lerp(o.az1, 0.56, enter) - df * 0.28;
  o.ay1 = lerp(o.ay1, -0.28, enter);
  o.a0 = lerp(o.a0, -0.96 - breathe * 0.6, enter) - df * 0.14;
  o.ea0 = 0;
  o.az0 = lerp(o.az0, -0.3, enter);
  o.ay0 = lerp(o.ay0, 0.24, enter);
  o.wr = lerp(o.wr, 1.85, enter);
  o.swy = lerp(o.swy, -0.78, enter) + df * 0.48;
  o.swz = lerp(o.swz, 0.58, enter) + df * 0.28;
}

export function applyDodgePoseOffset(
  dodgeT: number,
  dodgeDur: number,
  dodgeDir: number,
  o: DisciplePoseState,
  out: DodgePoseFx = _dodgeFxScratch
): DodgePoseFx {
  const u = 1 - Math.max(0, Math.min(1, dodgeT / Math.max(0.1, dodgeDur)));
  const env = Math.sin(u * Math.PI);
  const dir = dodgeDir >= 0 ? 1 : -1;
  o.tw += dir * 0.62 * env;
  o.ln = lerp(o.ln, -0.24, env * 0.85);
  o.y -= 0.075 * env;
  o.lx = lerp(o.lx, -0.58, env * 0.85);
  o.rx = lerp(o.rx, 0.44, env * 0.85);
  o.a0 = lerp(o.a0, -0.64, env * 0.78);
  o.a1 = lerp(o.a1, -0.52, env * 0.78);
  o.az0 = lerp(o.az0, -0.48, env * 0.78);
  o.az1 = lerp(o.az1, 0.48, env * 0.78);
  out.latOffset = dir * 0.34 * env;
  out.rollZ = -dir * 0.24 * env;
  out.capeFlare = 0.48 * env;
  return out;
}

export function chargePose(
  p: number,
  tClock: number,
  o: DisciplePoseState,
  animGroup: WeaponAnimGroup,
  ln: number,
  choreo: WeaponSpecialChoreo,
  weaponStyle?: string,
  shoulderX = 0.26
): void {
  const draw = ss(p / 0.26);
  const surge = ss((p - 0.22) / 0.58);
  const peak = ss((p - 0.78) / 0.22);
  const tremor = Math.sin(tClock * (14 + p * 30)) * (0.012 + p * 0.055);
  const pulse = Math.sin(tClock * 5.4) * 0.03;

  o.ay0 = o.ay0 ?? 0;
  o.ay1 = o.ay1 ?? 0;
  o.ea0 = 0;
  o.ea1 = 0;
  o.swy = o.swy ?? 0;
  o.swz = o.swz ?? 0;

  if (animGroup === 'staff' || animGroup === 'wand' || animGroup === 'alchemy') {
    if (weaponStyle === 'staff_lotus' || weaponStyle === 'trident_abyss') {
      o.lx = lerp(o.lx, -0.34, draw);
      o.rx = lerp(o.rx, 0.34, draw);
      o.y = lerp(0.02, 0.22, surge) + pulse + Math.abs(tremor) * 0.22;
      o.a1 = lerp(-0.84, -1.78, surge) - tremor * 0.45;
      o.ay1 = -0.18;
      o.az1 = lerp(-0.66, -0.44, surge);
      o.wr = lerp(1.06, 1.3, surge);
      o.swy = 0.12;
      o.swz = lerp(0.66, 0.44, surge);
      o.tw = Math.sin(tClock * 2.8) * 0.14 * surge + tremor * 0.3;
      o.ln = lerp(0.04, -0.2, surge);
      solveDiscipleLeftHandOnWeapon(o, shoulderX, 0, 0.24, 0);
      return;
    }
    o.lx = lerp(o.lx, -0.34, draw);
    o.rx = lerp(o.rx, 0.34, draw);
    o.y = lerp(0.02, 0.26, surge) + pulse + Math.abs(tremor) * 0.22;
    o.a0 = lerp(-0.78, -1.86, surge) + tremor * 0.7;
    o.a1 = lerp(-0.72, -1.9, surge) - tremor * 0.7;
    o.az0 = lerp(0.28, -0.58, surge);
    o.az1 = lerp(0.24, 0.58, surge);
    o.wr = lerp(0.75, 1.32, surge);
    o.tw = Math.sin(tClock * 2.8) * 0.16 * surge + tremor * 0.3;
    o.ln = lerp(0.06, -0.22, surge);
    return;
  }

  if (animGroup === 'bow' || animGroup === 'launcher' || animGroup === 'bot' || animGroup === 'gauntlet') {
    o.lx = lerp(o.lx, -0.45, draw);
    o.rx = lerp(o.rx, 0.45, draw);
    o.y = lerp(-0.04, -0.15, draw) + peak * 0.05 + Math.abs(tremor) * 0.18;
    if (weaponStyle === 'crossbow_dragon' || weaponStyle === 'cannon_repeater' || animGroup === 'launcher') {
      o.a1 = lerp(-0.92, -1.04, surge) + tremor * 0.4;
      o.ay1 = -0.1;
      o.az1 = -0.4;
      o.wr = lerp(0.94, 1.06, surge);
      o.swy = -0.06;
      o.swz = 0.24;
      o.tw = lerp(-0.22, -0.36, surge) + tremor * 0.35;
      o.ln = lerp(0.14, -0.1, surge);
      const grip = getTwoHandWeaponGripPoint(weaponStyle, animGroup) ?? [0, 0.16, 0.18];
      solveDiscipleLeftHandOnWeapon(o, shoulderX, grip[0], grip[1], grip[2]);
      return;
    }
    if (animGroup === 'bow' || weaponStyle === 'bow_runic') {
      o.a1 = lerp(-1.26, -1.36, surge) + tremor * 0.4;
      o.ay1 = 0;
      o.az1 = -0.06;
      o.wr = lerp(1.26, 1.36, surge);
      o.swy = 0;
      o.swz = -0.18;
      o.tw = lerp(-0.24, -0.36, surge) + tremor * 0.35;
      o.ln = lerp(0.14, -0.1, surge);
      const grip = getTwoHandWeaponGripPoint(weaponStyle, animGroup) ?? [0, 0.03, -0.18];
      solveDiscipleLeftHandOnWeapon(o, shoulderX, grip[0], grip[1], grip[2]);
      return;
    }
    o.a1 = lerp(-1.02, -1.28, surge) + tremor * 0.65;
    o.a0 = lerp(-0.9, -1.22, surge) - tremor * 0.45;
    o.wr = animGroup === 'gauntlet' ? 0.04 : 1.18;
    o.az0 = 0.34;
    o.az1 = 0.12;
    o.tw = lerp(-0.24, -0.5, surge) + tremor * 0.4;
    o.ln = lerp(0.16, -0.14, surge);
    return;
  }

  if (animGroup === 'shield') {
    o.lx = lerp(o.lx, -0.46, draw);
    o.rx = lerp(o.rx, 0.46, draw);
    o.y = lerp(-0.05, -0.16, draw) + peak * 0.04;
    o.a1 = lerp(-1.02, -1.34, surge) + tremor * 0.55;
    o.a0 = lerp(-0.64, -1.12, surge) - tremor * 0.4;
    o.az0 = lerp(-0.22, 0.28, surge);
    o.az1 = -0.28;
    o.wr = 1.44;
    o.tw = lerp(0.14, -0.24, surge) + tremor * 0.35;
    o.ln = lerp(0.18, -0.12, surge);
    return;
  }

  const twoHandChargeGrip =
    weaponStyle === 'greatsword_dragon' ||
    weaponStyle === 'greatsword_colossus' ||
    weaponStyle === 'greatsword_abyss' ||
    weaponStyle === 'halberd_sky' ||
    weaponStyle === 'spear_azure' ||
    weaponStyle === 'axe_titan' ||
    weaponStyle === 'axe_colossus_jade' ||
    weaponStyle === 'hammer_thor' ||
    weaponStyle === 'hammer_monolith' ||
    weaponStyle === 'steward_mallet' ||
    weaponStyle === 'hammer_earth_anvil' ||
    weaponStyle === 'hammer_jade_chisel' ||
    animGroup === 'hammer'
      ? getTwoHandWeaponGripPoint(weaponStyle, animGroup)
      : null;

  if (choreo === 'cleave' || twoHandChargeGrip) {
    o.lx = lerp(o.lx, -0.46, draw);
    o.rx = lerp(o.rx, 0.46, draw);
    const isGreatsword =
      weaponStyle === 'greatsword_dragon' ||
      weaponStyle === 'greatsword_colossus' ||
      weaponStyle === 'greatsword_abyss';
    if (choreo === 'cleave') {
      o.a1 = lerp(-0.98, -2.52, surge) + tremor * 0.55;
      o.wr = lerp(1.18, 1.24, surge);
      o.az1 = lerp(twoHandChargeGrip ? -0.68 : 0.18, -0.44, surge);
      o.ay1 = lerp(-0.16, -0.1, surge);
      o.swy = isGreatsword ? 0.04 : 0.12;
      o.swz = isGreatsword ? lerp(-0.46, -0.28, surge) : lerp(0.64, 0.42, surge);
      o.tw = tremor * 0.35;
      o.ln = lerp(0.14, -0.28, surge);
      o.y = lerp(-0.05, -0.12, draw) + peak * 0.16;
    } else {
      o.a1 = lerp(isGreatsword ? -1.36 : -0.88, isGreatsword ? -1.52 : -1.16, surge) + tremor * 0.4;
      o.az1 = lerp(isGreatsword ? -0.82 : -0.68, -0.6, surge);
      o.ay1 = isGreatsword ? -0.14 : -0.18;
      o.wr = isGreatsword ? 1.44 : 1.12;
      o.swy = isGreatsword ? 0.04 : 0.12;
      o.swz = isGreatsword ? lerp(-0.46, -0.36, surge) : lerp(0.64, 0.52, surge);
      o.tw = lerp(-0.22, -0.64, surge) + tremor * 0.45;
      o.ln = lerp(0.16, -0.14, surge);
      o.y = lerp(-0.05, -0.14, draw) + peak * 0.08 + Math.abs(tremor) * 0.2;
    }
    if (twoHandChargeGrip) {
      solveDiscipleLeftHandOnWeapon(
        o,
        shoulderX,
        twoHandChargeGrip[0],
        twoHandChargeGrip[1],
        twoHandChargeGrip[2]
      );
    } else {
      o.a0 = lerp(-0.68, -2.38, surge) - tremor * 0.55;
      o.az0 = lerp(0.12, 0.24, surge);
    }
    return;
  }

  o.lx = lerp(o.lx, -0.46, draw);
  o.rx = lerp(o.rx, 0.44, draw);
  o.tw = lerp(ln === 0 ? -0.34 : -0.18, -0.78, surge) + tremor * 0.55;
  o.a1 = lerp(-0.88, -1.2, surge) + tremor * 0.5;
  o.az1 = lerp(0.2, 0.56, surge);
  o.wr = lerp(1.68, 1.24, surge);
  o.a0 = lerp(-0.24, -1.04, surge) - tremor * 0.45;
  o.az0 = lerp(-0.42, 0.32, surge);
  o.ln = lerp(0.18, -0.14, surge);
  o.y = lerp(-0.05, -0.14, draw) + peak * 0.08 + Math.abs(tremor) * 0.2;
}

export function applyRigPose(rig: AvatarRig, Z: number[]): void {
  rig.leg[0].rotation.x = Z[0];
  rig.leg[1].rotation.x = Z[1];
  rig.leg[0].rotation.z = Z[16] || 0;
  rig.leg[1].rotation.z = Z[17] || 0;
  rig.arm[0].rotation.set(Z[2], Z[10] || 0, Z[8]);
  rig.arm[1].rotation.set(Z[3], Z[11] || 0, Z[9]);
  if (rig.forearm?.[0]) rig.forearm[0].rotation.set(Z[14] || 0, 0, 0);
  if (rig.forearm?.[1]) rig.forearm[1].rotation.set(Z[15] || 0, 0, 0);
  if (rig.sw) rig.sw.rotation.set(Z[4], Z[12] || 0, Z[13] || 0);
  if (rig.swL) rig.swL.rotation.set(Z[4] || 0, -(Z[12] || 0), -(Z[13] || 0));
  if (rig.body) {
    rig.body.rotation.set(Z[6], Z[5], 0);
    rig.body.position.y = Math.max(Z[7], computeAvatarMinBodyY(Z[6], Z[0], Z[1], !!rig.master));
  }
}

export function swp(
  id: number,
  p: number,
  o: DisciplePoseState,
  animGroup: WeaponAnimGroup,
  ln = -1,
  skillSlot?: SkillSlotKey | null,
  weaponStyle?: string,
  isCharged?: boolean,
  choreo?: WeaponSpecialChoreo,
  shoulderX = 0.26
): void {
  o.ea0 = 0;
  o.ea1 = 0;
  swpCore(id, p, o, animGroup, ln, skillSlot, weaponStyle, isCharged, choreo);

  const isSingleArmCastSkill =
    ln < 0 ||
    choreo === 'sanctuary' ||
    choreo === 'nova' ||
    (ln === 1 && skillSlot === 'ult') ||
    (ln === 2 && (skillSlot === 's2' || skillSlot === 'ult')) ||
    (ln === 3 && skillSlot === 'ult') ||
    (ln === 4 && skillSlot === 's2') ||
    (ln === 5 && skillSlot === 's2') ||
    (ln === 9 && (skillSlot === 's2' || skillSlot === 'ult'));

  if (isSingleArmCastSkill) {
    return;
  }

  const isUltCast = skillSlot === 'ult';

  if (
    weaponStyle === 'bow_runic' ||
    (animGroup === 'bow' && weaponStyle !== 'crossbow_dragon' && weaponStyle !== 'cannon_repeater')
  ) {
    o.a1 = Math.max(isUltCast ? -2.55 : -1.65, Math.min(isUltCast ? -0.78 : -1.05, o.a1 + 0.14));
    o.wr = -o.a1;
    o.az1 = -0.06;
    o.ay1 = 0;
    o.swy = 0;
    o.swz = -0.18;
    const grip = getTwoHandWeaponGripPoint(weaponStyle, animGroup) ?? [0, 0.03, -0.18];
    solveDiscipleLeftHandOnWeapon(o, shoulderX, grip[0], grip[1], grip[2]);
    return;
  }

  if (weaponStyle === 'crossbow_dragon' || weaponStyle === 'cannon_repeater' || animGroup === 'launcher') {
    o.a1 = Math.max(isUltCast ? -2.42 : -1.25, Math.min(isUltCast ? -0.52 : -0.68, o.a1 + 0.36));
    o.wr = -o.a1 + 0.02;
    o.az1 = Math.max(-0.56, Math.min(-0.26, (o.az1 || 0) * 0.25 - 0.36));
    o.ay1 = -0.1;
    o.swy = Math.max(isUltCast ? -0.45 : -0.25, Math.min(isUltCast ? 0.42 : 0.15, (o.swy || 0) * 0.3 - 0.06));
    o.swz = Math.max(0.08, Math.min(0.38, (o.swz || 0) * 0.25 + 0.22));
    const grip = getTwoHandWeaponGripPoint(weaponStyle, animGroup) ?? [0, 0.16, 0.18];
    solveDiscipleLeftHandOnWeapon(o, shoulderX, grip[0], grip[1], grip[2]);
    return;
  }

  const twoHandGrip =
    weaponStyle === 'greatsword_dragon' ||
    weaponStyle === 'greatsword_colossus' ||
    weaponStyle === 'greatsword_abyss' ||
    weaponStyle === 'halberd_sky' ||
    weaponStyle === 'spear_azure' ||
    weaponStyle === 'axe_titan' ||
    weaponStyle === 'axe_colossus_jade' ||
    weaponStyle === 'hammer_thor' ||
    weaponStyle === 'hammer_monolith' ||
    weaponStyle === 'steward_mallet' ||
    weaponStyle === 'hammer_earth_anvil' ||
    weaponStyle === 'hammer_jade_chisel' ||
    weaponStyle === 'trident_abyss' ||
    weaponStyle === 'staff_lotus' ||
    animGroup === 'hammer'
      ? getTwoHandWeaponGripPoint(weaponStyle, animGroup)
      : null;

  if (twoHandGrip) {
    const isGreatsword =
      weaponStyle === 'greatsword_dragon' ||
      weaponStyle === 'greatsword_colossus' ||
      weaponStyle === 'greatsword_abyss';
    const liftBlend = Math.max(0, Math.min(1, (-o.a1 - 1.2) / 1.4));
    const azLow = Math.max(-0.56, Math.min(-0.2, o.az1 * 0.22 - (isGreatsword ? 0.44 : 0.26)));
    const azHigh = Math.max(-0.46, Math.min(-0.18, o.az1 * 0.18 - 0.24));
    o.az1 = azLow + (azHigh - azLow) * liftBlend;
    o.ay1 = Math.max(-0.24, Math.min(0.1, (o.ay1 || 0) * 0.25 - 0.08));
    if (isGreatsword) {
      o.swy = Math.max(
        isUltCast ? -0.68 : -0.35,
        Math.min(isUltCast ? 0.68 : 0.35, (o.swy || 0) * (isUltCast ? 0.55 : 0.3))
      );
      o.swz = Math.max(
        isUltCast ? -0.88 : -0.62,
        Math.min(isUltCast ? 0.06 : -0.18, (o.swz || 0) * (isUltCast ? 0.5 : 0.28) - 0.36)
      );
    } else {
      o.swy = Math.max(
        isUltCast ? -0.58 : -0.25,
        Math.min(isUltCast ? 0.68 : 0.35, (o.swy || 0) * (isUltCast ? 0.55 : 0.3) + 0.04)
      );
      o.swz = Math.max(
        isUltCast ? -0.32 : -0.18,
        Math.min(isUltCast ? 0.52 : 0.32, (o.swz || 0) * (isUltCast ? 0.5 : 0.28) + 0.1)
      );
    }
    solveDiscipleLeftHandOnWeapon(o, shoulderX, twoHandGrip[0], twoHandGrip[1], twoHandGrip[2]);
    return;
  }
}

export function swpCore(
  id: number,
  p: number,
  o: DisciplePoseState,
  animGroup: WeaponAnimGroup,
  ln = -1,
  skillSlot?: SkillSlotKey | null,
  weaponStyle?: string,
  isCharged?: boolean,
  choreo?: WeaponSpecialChoreo
): void {
  const up = ss(p / 0.34);
  const go = ss((p - 0.34) / 0.24);
  const back = ss((p - 0.68) / 0.32);
  const hold = 1 - back;
  o.ay0 = o.ay0 ?? 0;
  o.ay1 = o.ay1 ?? 0;
  o.swy = o.swy ?? 0;
  o.swz = o.swz ?? 0;

  if (isCharged && choreo) {
    const isAimed =
      animGroup === 'bow' ||
      animGroup === 'launcher' ||
      animGroup === 'bot' ||
      animGroup === 'gauntlet';
    const isShield = animGroup === 'shield';
    if (choreo === 'cyclone') {
      const sp = ss(p / 0.9);
      const peak = Math.sin(sp * Math.PI);
      o.tw = sp * Math.PI * 2;
      o.a1 = lerp(isAimed ? -1.48 : -1.08, -1.54, peak);
      o.az1 = isShield ? -0.24 + peak * 0.45 : lerp(0.18, 0.98, peak);
      o.wr = animGroup === 'gauntlet' ? 0.04 : isAimed ? 1.52 : lerp(1.68, 2.52, peak);
      o.swy = isShield ? 0.24 + peak * 0.55 : 1.25 * peak;
      o.swz = 0.32 * peak;
      o.a0 = isAimed ? -1.32 : -1.18 * peak;
      o.az0 = isAimed ? 0.34 : -0.6 * peak;
      o.ln = 0.22 * peak;
      o.y = peak * (ln === 4 ? 0.14 : 0.38);
      o.lx = -0.46 * peak;
      o.rx = 0.46 * peak;
      return;
    }
    if (choreo === 'flurry') {
      const wave = Math.sin(p * Math.PI * 3.5);
      const env = Math.sin(p * Math.PI);
      o.tw = wave * 0.88;
      o.a1 = lerp(-1.12, -1.56, env);
      o.az1 = wave * 0.95;
      o.wr = 2.15;
      o.swy = wave * 1.15;
      o.swz = wave * 0.45;
      o.a0 = -0.48 - env * 0.52;
      o.az0 = -0.46 - wave * 0.32;
      o.ln = 0.28 * env;
      o.y = -0.06 * env + Math.abs(wave) * 0.08;
      o.lx = -0.52 * env;
      o.rx = 0.46 * env;
      return;
    }
    if (choreo === 'cleave') {
      const wind = ss(p / 0.4);
      const slam = ss((p - 0.4) / 0.22);
      o.a1 = p < 0.4 ? lerp(-1.0, -3.02, wind) : lerp(lerp(-3.02, -0.48, slam), -1.0, back);
      o.a0 = p < 0.4 ? lerp(-0.8, -2.75, wind) : lerp(lerp(-2.75, -0.52, slam), -0.8, back);
      o.wr = p < 0.4 ? lerp(1.48, 1.1, wind) : lerp(lerp(1.1, 2.75, slam), 1.48, back);
      o.az0 = p < 0.4 ? 0.2 : -0.22;
      o.az1 = p < 0.4 ? -0.14 : 0.08;
      o.ln = (p < 0.4 ? -0.3 * wind : 0.56 * slam) * hold;
      o.y = Math.sin(Math.min(1, p / 0.62) * Math.PI) * 0.54;
      o.lx = -0.54 * hold;
      o.rx = 0.48 * hold;
      return;
    }
    if (choreo === 'pierce') {
      const coil = ss(p / 0.26);
      const surge = ss((p - 0.26) / 0.22);
      if (isAimed) {
        const kick = p > 0.32 ? Math.sin(Math.min(1, (p - 0.32) / 0.3) * Math.PI) : 0;
        o.a1 = -1.52 - kick * 0.32;
        o.wr = animGroup === 'gauntlet' ? 0.02 : 1.52 + kick * 0.14;
        o.a0 = -1.36 - coil * 0.18 + kick * 0.22;
        o.az0 = animGroup === 'bow' ? 0.52 : 0.34;
        o.az1 = 0.1;
        o.tw = (-0.34 * coil + kick * 0.24) * hold;
        o.ln = (0.24 * coil - 0.34 * kick) * hold;
        o.y = (-0.12 * coil + 0.1 * kick) * hold;
      } else {
        o.a1 = lerp(-1.06, -1.56, surge) * hold + -1.06 * back;
        o.wr = lerp(1.62, 2.96, surge) * hold + 1.62 * back;
        o.a0 = lerp(-0.5, 0.54, surge) * hold;
        o.az0 = -0.5 * hold;
        o.az1 = -0.1 * surge * hold;
        o.tw = (p < 0.26 ? -0.52 * coil : lerp(-0.52, 0.44, surge)) * hold;
        o.ln = (p < 0.26 ? -0.14 * coil : lerp(-0.14, 0.58, surge)) * hold;
        o.y = -0.11 * surge * hold;
      }
      o.lx = -0.54 * hold;
      o.rx = 0.48 * hold;
      return;
    }
    if (choreo === 'barrage') {
      const env = Math.sin(p * Math.PI);
      const pulse = Math.abs(Math.sin(p * Math.PI * 5));
      const pan = Math.sin(p * Math.PI * 1.5) * 0.42;
      if (isAimed) {
        o.a1 = -1.52 - pulse * 0.22;
        o.wr = animGroup === 'gauntlet' ? 0.04 : 1.52 + pulse * 0.12;
        o.a0 = -1.36 - pulse * 0.16;
        o.az0 = animGroup === 'bow' ? 0.52 : 0.32;
        o.az1 = 0.1 + pan * 0.28;
        o.tw = -0.26 + pan;
        o.ln = (0.18 - pulse * 0.12) * env;
        o.y = -0.1 * env;
      } else {
        const wave = Math.sin(p * Math.PI * 4);
        o.tw = wave * 0.65;
        o.a1 = -1.36 - pulse * 0.3;
        o.az1 = wave * 0.68;
        o.wr = 1.62 + pulse * 0.35;
        o.a0 = -1.16 - pulse * 0.2;
        o.az0 = 0.26;
        o.ln = 0.16 * env;
        o.y = 0.06 * env;
      }
      o.lx = -0.44 * env;
      o.rx = 0.44 * env;
      return;
    }
    if (choreo === 'sanctuary') {
      const pray = ss(p / 0.34);
      const bloom = ss((p - 0.34) / 0.28);
      o.a0 = p < 0.34 ? lerp(-0.82, -1.32, pray) : lerp(lerp(-1.32, -2.42, bloom), -0.82, back);
      o.a1 = p < 0.34 ? lerp(-0.82, -1.32, pray) : lerp(lerp(-1.32, -2.42, bloom), -0.82, back);
      o.az0 = p < 0.34 ? 0.4 * pray : lerp(0.4, -0.74, bloom) * hold;
      o.az1 = p < 0.34 ? -0.4 * pray : lerp(-0.4, 0.74, bloom) * hold;
      o.wr = isAimed ? 1.48 : lerp(0.55, 1.32, bloom);
      o.ln = (p < 0.34 ? 0.16 * pray : lerp(0.16, -0.22, bloom)) * hold;
      o.y = (p < 0.34 ? -0.06 * pray : lerp(-0.06, 0.28, bloom)) * hold;
      o.lx = -0.34 * hold;
      o.rx = 0.34 * hold;
      return;
    }
    const gather = ss(p / 0.36);
    const erupt = ss((p - 0.36) / 0.26);
    if (isAimed) {
      const kick = p > 0.38 ? Math.sin(Math.min(1, (p - 0.38) / 0.32) * Math.PI) : 0;
      o.a1 = lerp(-1.46, -2.05, gather) - kick * 0.28;
      o.wr = lerp(1.46, 1.56, gather) + kick * 0.12;
      o.a0 = lerp(-1.26, -1.85, gather) + kick * 0.22;
      o.az0 = 0.38 * hold;
      o.az1 = 0.12;
      o.ln = (0.2 * gather - 0.34 * kick) * hold;
      o.y = (-0.12 * gather + 0.14 * kick) * hold;
    } else {
      o.a0 = p < 0.36 ? lerp(-0.95, -0.5, gather) : lerp(lerp(-0.5, -2.18, erupt), -0.95, back);
      o.a1 = p < 0.36 ? lerp(-1.05, -0.5, gather) : lerp(lerp(-0.5, -2.18, erupt), -1.05, back);
      o.az0 = p < 0.36 ? 0.36 * gather : lerp(0.36, -1.08, erupt) * hold;
      o.az1 = p < 0.36 ? -0.36 * gather : lerp(-0.36, 1.08, erupt) * hold;
      o.wr = isShield ? 1.44 : lerp(0.9, 1.7, erupt);
      o.ln = (p < 0.36 ? 0.26 * gather : lerp(0.26, -0.24, erupt)) * hold;
      o.y = Math.sin(Math.min(1, p / 0.72) * Math.PI) * 0.26;
    }
    o.lx = -0.46 * hold;
    o.rx = 0.46 * hold;
    return;
  }

  if (skillSlot && ln >= 0) {
    if (ln === 0) {
      if (skillSlot === 's1') {
        const coil = ss(p / 0.28);
        const stab = ss((p - 0.28) / 0.18);
        o.a1 = lerp(-1.04, -1.58, stab) * hold + -1.04 * back;
        o.wr = lerp(1.72, 3.08, stab) * hold + 1.72 * back;
        o.a0 = lerp(-0.32, 0.68, stab) * hold + -0.32 * back;
        o.az0 = -0.58 * hold;
        o.az1 = -0.14 * stab * hold;
        o.tw = (p < 0.28 ? -0.62 * coil : lerp(-0.62, 0.48, stab)) * hold;
        o.ln = (p < 0.28 ? -0.12 * coil : lerp(-0.12, 0.58, stab)) * hold;
        o.y = -0.12 * stab * hold;
        o.lx = -0.58 * hold;
        o.rx = 0.5 * hold;
        return;
      }
      if (skillSlot === 's2') {
        const wind = ss(p / 0.22);
        const sp = ss(Math.max(0, p - 0.18) / 0.74);
        const peak = Math.sin(sp * Math.PI);
        o.tw = p < 0.18 ? -0.45 * wind : sp * Math.PI * 2;
        o.a1 = lerp(-1.04, -1.52, peak);
        o.az1 = lerp(0.2, 1.05, peak);
        o.wr = lerp(1.72, 2.55, peak);
        o.swy = 1.22 * peak;
        o.swz = 0.32 * peak;
        o.a0 = -1.25 * peak;
        o.az0 = -0.65 * peak;
        o.ln = 0.2 * peak;
        o.y = peak * 0.46;
        o.lx = -0.48 * peak;
        o.rx = 0.48 * peak;
        return;
      }
      const rise = ss(p / 0.46);
      const cleave = ss((p - 0.48) / 0.22);
      o.a1 = p < 0.48 ? lerp(-1.04, -3.14, rise) : lerp(lerp(-3.14, -0.2, cleave), -1.04, back);
      o.a0 = p < 0.48 ? lerp(-0.32, -2.98, rise) : lerp(lerp(-2.98, -0.34, cleave), -0.32, back);
      o.wr = p < 0.48 ? lerp(1.72, 1.05, rise) : lerp(lerp(1.05, 3.08, cleave), 1.72, back);
      o.az0 = p < 0.48 ? 0.52 * rise : lerp(0.52, -0.28, cleave) * hold;
      o.az1 = p < 0.48 ? -0.34 * rise : lerp(-0.34, 0.24, cleave) * hold;
      o.tw = p < 0.48 ? rise * Math.PI * 2 : Math.PI * 2 + lerp(0, 0.52, cleave) * hold;
      o.ln = (p < 0.48 ? -0.45 * rise : lerp(-0.45, 0.78, cleave)) * hold;
      o.y = Math.sin(Math.min(1, p / 0.68) * Math.PI) * 0.92 - (p > 0.58 ? cleave * 0.18 * hold : 0);
      o.lx = -0.68 * hold;
      o.rx = 0.62 * hold;
      return;
    }

    if (ln === 1) {
      const isSh = animGroup === 'shield';
      const isGn = animGroup === 'gauntlet';
      if (skillSlot === 's1') {
        const chg = ss(p / 0.26);
        const ram = ss((p - 0.26) / 0.24);
        o.a1 = lerp(isSh ? -1.28 : -1.15, -1.54, ram) * hold + (isSh ? -1.28 : -1.04) * back;
        o.wr = isGn ? 0.04 : isSh ? 1.44 : lerp(1.4, 1.68, ram);
        o.ay1 = isSh ? 0.24 : 0;
        o.swy = isSh ? 0.12 : 0;
        o.az1 = isSh ? -0.34 : 0.12;
        o.a0 = lerp(-0.86, -0.35, ram) * hold;
        o.az0 = -0.32;
        o.tw = (p < 0.26 ? -0.4 * chg : lerp(-0.4, 0.48, ram)) * hold;
        o.ln = (p < 0.26 ? -0.14 * chg : lerp(-0.14, 0.56, ram)) * hold;
        o.y = -0.1 * ram * hold;
        o.lx = -0.56 * hold;
        o.rx = 0.44 * hold;
        return;
      }
      if (skillSlot === 's2') {
        const wind = ss(p / 0.26);
        const sweep = Math.sin(Math.max(0, Math.min(1, (p - 0.22) / 0.66)) * Math.PI * 1.45);
        const env = Math.sin(Math.min(1, p / 0.92) * Math.PI);
        o.tw = p < 0.22 ? -0.48 * wind : -sweep * 1.15;
        o.a1 = -1.48;
        o.wr = isGn ? 0.04 : isSh ? 1.48 : 1.75;
        o.az1 = isSh ? -0.24 + sweep * 0.55 : sweep * 0.85;
        o.swy = isSh ? 0.24 + sweep * 0.4 : sweep * 0.9;
        o.a0 = -1.12;
        o.az0 = -0.38 - sweep * 0.3;
        o.ln = p < 0.22 ? -0.18 * wind : 0.3 * env;
        o.y = -0.1 * env;
        o.lx = -0.52 * env;
        o.rx = 0.52 * env;
        return;
      }
      const brace = ss(p / 0.36);
      const roar = ss((p - 0.36) / 0.24);
      o.a0 = p < 0.36 ? lerp(-0.86, -0.28, brace) : lerp(lerp(-0.28, -2.42, roar), -0.86, back);
      o.a1 = p < 0.36 ? lerp(-1.24, -0.32, brace) : lerp(lerp(-0.32, -2.42, roar), -1.24, back);
      o.az0 = p < 0.36 ? 0.46 * brace : lerp(0.46, -1.48, roar) * hold;
      o.az1 = p < 0.36 ? -0.46 * brace : lerp(-0.46, 1.48, roar) * hold;
      o.wr = isGn ? 0.06 : isSh ? 1.42 : lerp(1.4, 1.04, roar);
      o.ay1 = isSh ? 0.28 : 0;
      o.swy = isSh ? 0.32 : 0;
      o.ln = (p < 0.36 ? 0.52 * brace : lerp(0.52, -0.46, roar)) * hold;
      o.y = (p < 0.36 ? -0.26 * brace : lerp(-0.26, 0.36, roar)) * hold;
      o.lx = -0.64 * hold;
      o.rx = 0.64 * hold;
      return;
    }

    if (ln === 2) {
      if (skillSlot === 's1') {
        const draw = ss(p / 0.3);
        const push = ss((p - 0.3) / 0.22);
        o.a0 = p < 0.3 ? lerp(-1.18, -0.52, draw) : lerp(lerp(-0.52, -1.64, push), -1.18, back);
        o.a1 = p < 0.3 ? lerp(-0.92, -0.52, draw) : lerp(lerp(-0.52, -1.64, push), -0.92, back);
        o.wr = lerp(0.9, 1.85, push) * hold + 0.9 * back;
        o.az0 = 0.25 * hold;
        o.az1 = -0.2 * hold;
        o.ln = (p < 0.3 ? -0.16 * draw : lerp(-0.16, 0.28, push)) * hold;
        o.y = 0.06 * push * hold;
        o.lx = -0.3 * hold;
        o.rx = 0.3 * hold;
        return;
      }
      if (skillSlot === 's2') {
        const sky = ss(p / 0.36);
        const strike = ss((p - 0.36) / 0.22);
        o.a1 = p < 0.36 ? lerp(-0.92, -2.88, sky) : lerp(lerp(-2.88, -1.85, strike), -0.92, back);
        o.wr = p < 0.36 ? 0.52 : lerp(0.52, 1.62, strike) * hold + 0.8 * back;
        o.a0 = lerp(-1.18, -1.52, strike) * hold + -1.18 * back;
        o.az0 = 0.14;
        o.az1 = -0.18 * hold;
        o.ln = (-0.22 * sky + 0.22 * strike) * hold;
        o.y = Math.sin(Math.min(1, p / 0.72) * Math.PI) * 0.26;
        o.lx = -0.26 * hold;
        o.rx = 0.26 * hold;
        return;
      }
      const fold = ss(p / 0.42);
      const burst = ss((p - 0.42) / 0.26);
      o.y = Math.sin(Math.min(1, p / 0.92) * Math.PI) * 0.78;
      o.a0 = p < 0.42 ? lerp(-1.18, -1.52, fold) : lerp(lerp(-1.52, -2.75, burst), -1.18, back);
      o.a1 = p < 0.42 ? lerp(-0.92, -1.52, fold) : lerp(lerp(-1.52, -2.96, burst), -0.92, back);
      o.az0 = p < 0.42 ? lerp(0.32, 0.62, fold) : lerp(0.62, -1.28, burst) * hold;
      o.az1 = p < 0.42 ? lerp(0.24, -0.62, fold) : lerp(-0.62, 1.28, burst) * hold;
      o.wr = p < 0.42 ? 0.52 : lerp(0.52, 1.48, burst) * hold + 0.78 * back;
      o.tw = Math.sin(p * Math.PI * 1.5) * 0.48 * hold;
      o.ln = (p < 0.42 ? 0.22 * fold : lerp(0.22, -0.42, burst)) * hold;
      o.lx = -0.58 * hold;
      o.rx = -0.58 * hold;
      return;
    }

    if (ln === 3) {
      if (skillSlot === 's1') {
        const tilt = ss((p - 0.26) / 0.24);
        o.a1 = lerp(-0.64, -1.44, tilt) * hold + -0.64 * back;
        o.wr = lerp(0.42, 1.94, tilt) * hold + 0.42 * back;
        o.swz = 0.48 * tilt * hold;
        o.a0 = lerp(-0.78, -1.36, tilt) * hold + -0.78 * back;
        o.az0 = -0.35 * tilt;
        o.ln = 0.2 * tilt * hold;
        o.y = Math.sin(p * Math.PI) * 0.06;
        o.lx = -0.24 * hold;
        o.rx = 0.24 * hold;
        return;
      }
      if (skillSlot === 's2') {
        const raise = ss(p / 0.32);
        const env = Math.sin(p * Math.PI);
        const sway = Math.sin(Math.max(0, p - 0.22) * Math.PI * 2);
        o.tw = sway * 0.82;
        o.a0 = p < 0.32 ? lerp(-0.78, -1.75, raise) : -1.28 * env - 0.78 * (1 - env);
        o.a1 = p < 0.32 ? lerp(-0.64, -2.28, raise) : -1.35 * env - 0.64 * (1 - env);
        o.az0 = -0.72 * env + sway * 0.25;
        o.az1 = 0.72 * env + sway * 0.25;
        o.wr = p < 0.32 ? 0.35 : 0.85 + env * 0.9;
        o.y = env * 0.16;
        o.ln = 0.1 * env;
        o.lx = sway * 0.28;
        o.rx = -sway * 0.28;
        return;
      }
      const pray = ss(p / 0.38);
      const bloom = ss((p - 0.38) / 0.26);
      o.a0 = p < 0.38 ? lerp(-0.78, -1.32, pray) : lerp(lerp(-1.32, -2.62, bloom), -0.78, back);
      o.a1 = p < 0.38 ? lerp(-0.64, -1.32, pray) : lerp(lerp(-1.32, -2.88, bloom), -0.64, back);
      o.az0 = p < 0.38 ? 0.54 * pray : lerp(0.54, -1.18, bloom) * hold;
      o.az1 = p < 0.38 ? -0.54 * pray : lerp(-0.54, 1.15, bloom) * hold;
      o.wr = p < 0.38 ? 0.38 : lerp(0.38, 2.55, bloom) * hold + 0.42 * back;
      o.tw = Math.sin(p * Math.PI * 1.4) * 0.38 * hold;
      o.ln = (p < 0.38 ? 0.24 * pray : lerp(0.24, -0.32, bloom)) * hold;
      o.y = (p < 0.38 ? -0.1 * pray : lerp(-0.1, 0.62, bloom)) * hold;
      o.lx = -0.46 * hold;
      o.rx = -0.46 * hold;
      return;
    }

    if (ln === 4) {
      const isBow = animGroup === 'bow';
      const isGn = animGroup === 'gauntlet';
      if (skillSlot === 's1') {
        const brace = ss(p / 0.24);
        const pulse = p > 0.22 ? Math.max(0, Math.sin((p - 0.22) * Math.PI * 3.8)) : 0;
        const env = Math.sin(p * Math.PI);
        o.a1 = (isBow ? -1.52 : -1.48) - pulse * 0.22;
        o.wr = isGn ? 0.04 : 1.52 + pulse * 0.1;
        o.a0 = isBow ? -1.38 + pulse * 0.14 : -1.44 - pulse * 0.18;
        o.az0 = isBow ? 0.52 : 0.24;
        o.az1 = 0.12;
        o.ay0 = isBow ? -0.38 : 0;
        o.ay1 = isBow ? 0.14 : 0;
        o.tw = -0.34 * env * brace;
        o.ln = (0.22 - pulse * 0.14) * env;
        o.y = -0.14 * env;
        o.lx = -0.48 * env;
        o.rx = 0.48 * env;
        return;
      }
      if (skillSlot === 's2') {
        const sweep = ss(p / 0.4);
        const snap = ss((p - 0.4) / 0.22);
        o.a1 = isBow ? -1.78 : -1.56;
        o.wr = isGn ? 0.04 : 1.48;
        o.a0 = p < 0.4 ? lerp(-1.2, -2.65, sweep) : lerp(lerp(-2.65, -1.45, snap), -1.2, back);
        o.az0 = p < 0.4 ? -0.62 * sweep : lerp(-0.62, 0.32, snap) * hold;
        o.tw = (p < 0.4 ? -0.45 * sweep : lerp(-0.45, 0.18, snap)) * hold;
        o.ln = (-0.16 * sweep + 0.22 * snap) * hold;
        o.y = -0.06 * hold;
        o.lx = -0.4 * hold;
        o.rx = 0.4 * hold;
        return;
      }
      const draw = ss(p / 0.42);
      const kick = p > 0.42 ? Math.sin(Math.min(1, (p - 0.42) / 0.32) * Math.PI) : 0;
      o.a1 = lerp(-1.5, -2.32, draw) - kick * 0.26;
      o.wr = isGn ? 0.02 : lerp(1.5, 2.24, draw) + kick * 0.22;
      o.a0 = isBow ? lerp(-1.38, -2.18, draw) + kick * 0.38 : lerp(-1.16, -1.96, draw) - kick * 0.24;
      o.az0 = isBow ? 0.64 : 0.28;
      o.az1 = 0.14;
      o.tw = lerp(-0.38, -0.88, draw) * hold + kick * 0.52;
      o.ln = (0.26 * draw - 0.52 * kick) * hold;
      o.y = Math.sin(Math.min(1, p / 0.86) * Math.PI) * 0.42 - 0.14 * draw * hold;
      o.lx = -0.62 * hold;
      o.rx = 0.62 * hold;
      return;
    }

    if (ln === 5) {
      const isBot = animGroup === 'bot';
      const isHam = animGroup === 'hammer';
      if (isHam) {
        const wind = ss(p / 0.36);
        const hit = ss((p - 0.36) / 0.22);
        o.a1 = p < 0.36 ? lerp(-0.84, -2.75, wind) : lerp(lerp(-2.75, -0.55, hit), -0.84, back);
        o.a0 = o.a1 * 0.88;
        o.wr = p < 0.36 ? 1.15 : lerp(1.15, 2.45, hit) * hold + 1.54 * back;
        o.ln = (p < 0.36 ? -0.25 * wind : 0.52 * hit) * hold;
        o.y = Math.sin(Math.min(1, p / 0.6) * Math.PI) * 0.35;
        o.lx = -0.48 * hold;
        o.rx = 0.48 * hold;
        return;
      }
      if (skillSlot === 's1') {
        const brace = ss(p / 0.26);
        const kick = p > 0.3 ? Math.sin(Math.min(1, (p - 0.3) / 0.28) * Math.PI) : 0;
        o.a1 = (isBot ? -1.42 : -1.5) - kick * 0.3;
        o.wr = (isBot ? 1.42 : 1.5) + kick * 0.14;
        o.a0 = lerp(-1.26, -1.48, brace) + kick * 0.22;
        o.az0 = 0.38 * hold;
        o.az1 = 0.08;
        o.ay0 = -0.32 * hold;
        o.tw = (-0.28 + kick * 0.2) * hold;
        o.ln = (0.22 * brace - 0.28 * kick) * hold;
        o.y = (-0.1 * brace + 0.06 * kick) * hold;
        o.lx = -0.44 * hold;
        o.rx = 0.42 * hold;
        return;
      }
      if (skillSlot === 's2') {
        const lift = ss(p / 0.36);
        const fire = p > 0.38 ? Math.sin(Math.min(1, (p - 0.38) / 0.26) * Math.PI) : 0;
        o.a1 = lerp(-1.42, -1.86, lift) - fire * 0.22;
        o.wr = lerp(1.42, 1.82, lift) + fire * 0.1;
        o.a0 =
          p < 0.36
            ? lerp(-1.1, -2.38, lift)
            : lerp(lerp(-2.38, -1.25, ss((p - 0.36) / 0.26)), -1.1, back);
        o.az0 = lerp(0.3, -0.42, lift) * hold;
        o.az1 = 0.1;
        o.tw = lerp(-0.22, 0.16, lift) * hold;
        o.ln = (-0.12 * lift + 0.18 * fire) * hold;
        o.y = Math.sin(Math.min(1, p / 0.66) * Math.PI) * 0.14;
        o.lx = -0.36 * hold;
        o.rx = 0.36 * hold;
        return;
      }
      const load = ss(p / 0.44);
      const blast = p > 0.44 ? Math.sin(Math.min(1, (p - 0.44) / 0.36) * Math.PI) : 0;
      o.a1 = lerp(-1.46, -2.28, load) - blast * 0.38;
      o.wr = lerp(1.46, 2.12, load) + blast * 0.24;
      o.a0 = lerp(-1.26, -2.04, load) + blast * 0.34;
      o.az0 = 0.46 * hold;
      o.az1 = 0.1;
      o.ay0 = -0.36 * hold;
      o.tw = lerp(-0.32, -0.64, load) * hold + blast * 0.42;
      o.ln = (0.38 * load - 0.56 * blast) * hold;
      o.y = (-0.24 * load + 0.32 * blast) * hold;
      o.lx = -0.64 * hold;
      o.rx = 0.6 * hold;
      return;
    }

    if (ln === 6) {
      if (skillSlot === 's1') {
        const wind = ss(p / 0.34);
        const chop = ss((p - 0.34) / 0.22);
        o.a1 = p < 0.34 ? lerp(-1.04, -2.92, wind) : lerp(lerp(-2.92, -0.45, chop), -1.04, back);
        o.a0 = o.a1 * 0.9;
        o.wr = p < 0.34 ? 1.24 : lerp(1.24, 2.65, chop) * hold + 1.54 * back;
        o.tw = (p < 0.34 ? -0.42 * wind : lerp(-0.42, 0.35, chop)) * hold;
        o.ln = (p < 0.34 ? -0.22 * wind : 0.48 * chop) * hold;
        o.y = Math.sin(Math.min(1, p / 0.62) * Math.PI) * 0.26;
        o.lx = -0.5 * hold;
        o.rx = 0.48 * hold;
        return;
      }
      if (skillSlot === 's2') {
        const wind = ss(p / 0.24);
        const sp = ss(Math.max(0, p - 0.2) / 0.72);
        const peak = Math.sin(sp * Math.PI);
        o.tw = p < 0.2 ? -0.55 * wind : sp * Math.PI * 1.95;
        o.a1 = lerp(-1.04, -1.62, peak);
        o.az1 = lerp(0.18, 0.92, peak);
        o.wr = lerp(1.62, 2.38, peak);
        o.swy = 1.15 * peak;
        o.a0 = -1.2 * peak;
        o.ln = 0.28 * peak;
        o.y = peak * 0.28;
        o.lx = -0.5 * peak;
        o.rx = 0.5 * peak;
        return;
      }
      const hoist = ss(p / 0.46);
      const smash = ss((p - 0.46) / 0.2);
      o.a1 = p < 0.46 ? lerp(-1.04, -3.14, hoist) : lerp(lerp(-3.14, -0.18, smash), -1.04, back);
      o.a0 = p < 0.46 ? lerp(-0.95, -2.95, hoist) : lerp(lerp(-2.95, -0.26, smash), -0.95, back);
      o.wr = p < 0.46 ? lerp(1.54, 1.04, hoist) : lerp(lerp(1.04, 3.04, smash), 1.54, back);
      o.swy = (p < 0.46 ? -0.52 * hoist : lerp(-0.52, 0.46, smash)) * hold;
      o.swz = (p < 0.46 ? -0.72 * hoist : lerp(-0.72, -0.1, smash)) * hold;
      o.tw = (p < 0.46 ? -0.72 * hoist : lerp(-0.72, 0.54, smash)) * hold;
      o.ln = (p < 0.46 ? -0.46 * hoist : lerp(-0.46, 0.82, smash)) * hold;
      o.y = Math.sin(Math.min(1, p / 0.62) * Math.PI) * 0.72 - (p >= 0.48 ? smash * 0.22 * hold : 0);
      o.lx = -0.66 * hold;
      o.rx = 0.64 * hold;
      return;
    }

    if (ln === 7) {
      if (skillSlot === 's1') {
        const coil = ss(p / 0.28);
        const lunge = ss((p - 0.28) / 0.2);
        o.a1 = lerp(-1.04, -1.58, lunge) * hold + -1.04 * back;
        o.wr = lerp(1.56, 2.98, lunge) * hold + 1.56 * back;
        o.a0 = lerp(-0.85, -1.36, lunge) * hold + -0.85 * back;
        o.tw = (p < 0.28 ? -0.52 * coil : lerp(-0.52, 0.44, lunge)) * hold;
        o.ln = (p < 0.28 ? -0.16 * coil : lerp(-0.16, 0.6, lunge)) * hold;
        o.y = -0.11 * lunge * hold;
        o.lx = -0.56 * hold;
        o.rx = 0.48 * hold;
        return;
      }
      if (skillSlot === 's2') {
        const wind = ss(p / 0.24);
        const peak = Math.sin(Math.min(1, p / 0.9) * Math.PI);
        const sweep = Math.sin(Math.max(0, p - 0.18) * Math.PI * 2.1);
        o.tw = p < 0.18 ? -0.5 * wind : sweep * 1.15;
        o.a1 = -1.48;
        o.wr = 1.85;
        o.swy = sweep * 0.95;
        o.a0 = -1.25;
        o.ln = 0.24 * peak;
        o.y = peak * 0.22;
        o.lx = -0.48 * peak;
        o.rx = 0.48 * peak;
        return;
      }
      const coil = ss(p / 0.42);
      const pierce = ss((p - 0.42) / 0.2);
      o.a1 = p < 0.42 ? lerp(-1.04, -0.78, coil) : lerp(lerp(-0.78, -1.68, pierce), -1.04, back);
      o.wr = p < 0.42 ? lerp(1.56, 1.02, coil) : lerp(lerp(1.02, 3.14, pierce), 1.56, back);
      o.a0 = p < 0.42 ? lerp(-0.85, -0.62, coil) : lerp(lerp(-0.62, -1.56, pierce), -0.85, back);
      o.tw = p < 0.42 ? coil * Math.PI * 2 : Math.PI * 2 + lerp(0, 0.72, pierce) * hold;
      o.ln = (p < 0.42 ? -0.32 * coil : lerp(-0.32, 0.85, pierce)) * hold;
      o.y = (p < 0.42 ? Math.sin((p / 0.42) * Math.PI) * 0.34 : Math.sin(Math.min(1, (p - 0.38) / 0.48) * Math.PI) * 0.58) * hold;
      o.lx = (p < 0.42 ? -0.48 * coil : -0.92) * hold;
      o.rx = (p < 0.42 ? 0.42 * coil : 0.76) * hold;
      return;
    }

    if (ln === 8) {
      if (skillSlot === 's1') {
        const lock = ss(p / 0.22);
        const pulse = p > 0.2 ? Math.max(0, Math.sin((p - 0.2) * Math.PI * 3.5)) : 0;
        const env = Math.sin(p * Math.PI);
        o.a1 = -1.5 - pulse * 0.24;
        o.wr = 1.5 + pulse * 0.14;
        o.a0 = -1.32 - pulse * 0.16;
        o.az0 = 0.36;
        o.ay0 = -0.28;
        o.tw = -0.28 * lock;
        o.ln = (0.2 * lock - pulse * 0.18) * env;
        o.y = -0.12 * env;
        o.lx = -0.46 * env;
        o.rx = 0.46 * env;
        return;
      }
      if (skillSlot === 's2') {
        const lock = ss(p / 0.22);
        const pulse = p > 0.2 ? Math.abs(Math.sin((p - 0.2) * Math.PI * 5.2)) : 0;
        const env = Math.sin(p * Math.PI);
        o.a1 = -1.52 - pulse * 0.22;
        o.wr = 1.52 + pulse * 0.14;
        o.a0 = -1.36 - pulse * 0.16;
        o.az0 = 0.36;
        o.ay0 = -0.28;
        o.tw = -0.24 * lock + Math.sin(Math.max(0, p - 0.18) * Math.PI * 2.2) * 0.72;
        o.ln = (0.18 - pulse * 0.2) * env;
        o.y = -0.1 * env;
        o.lx = -0.48 * env;
        o.rx = 0.48 * env;
        return;
      }
      const brace = ss(p / 0.28);
      const sweep = Math.sin(Math.max(0, p - 0.22) * Math.PI * 2.4);
      const burst = Math.abs(Math.sin(p * Math.PI * 7.5));
      const env = Math.sin(Math.min(1, p / 0.94) * Math.PI);
      o.a1 = lerp(-1.5, -2.14, brace) - burst * 0.28;
      o.wr = 1.56 + burst * 0.22;
      o.a0 = lerp(-1.32, -1.92, brace) - burst * 0.2;
      o.az0 = 0.44;
      o.ay0 = -0.34;
      o.tw = (-0.42 * brace + sweep * 0.88) * env;
      o.ln = (0.3 * brace - burst * 0.34) * env;
      o.y = Math.sin(Math.min(1, p / 0.9) * Math.PI) * 0.24 - 0.14 * env;
      o.lx = -0.62 * env;
      o.rx = 0.62 * env;
      return;
    }

    if (ln === 9) {
      const env = Math.sin(p * Math.PI);
      const raise = ss(p / 0.38);
      if (skillSlot === 's1') {
        const cast = ss((p - 0.26) / 0.24);
        o.a1 = lerp(-0.92, -1.66, cast) * hold + -0.92 * back;
        o.a0 = lerp(-1.12, -1.48, cast) * hold + -1.12 * back;
        o.wr = lerp(0.85, 1.88, cast) * hold + 0.85 * back;
        o.tw = (p < 0.26 ? -0.36 * ss(p / 0.26) : Math.sin(p * Math.PI * 2) * 0.5) * hold;
        o.y = env * 0.16;
        o.lx = -0.32 * hold;
        o.rx = 0.32 * hold;
        return;
      }
      if (skillSlot === 's2') {
        const cast = ss((p - 0.36) / 0.24);
        o.a0 = p < 0.36 ? lerp(-1.1, -2.5, raise) : lerp(lerp(-2.5, -1.4, cast), -1.1, back);
        o.a1 = o.a0;
        o.az0 = lerp(0.26, -0.78, env);
        o.az1 = lerp(0.2, 0.78, env);
        o.wr = lerp(0.8, 1.65, env);
        o.tw = Math.sin(p * Math.PI * 2.5) * 0.32 * env;
        o.y = env * 0.32;
        o.lx = -0.34 * hold;
        o.rx = 0.34 * hold;
        return;
      }
      const slam = ss((p - 0.44) / 0.22);
      o.a0 = p < 0.44 ? lerp(-1.1, -2.85, raise) : lerp(lerp(-2.85, -1.35, slam), -1.1, back);
      o.a1 = p < 0.44 ? lerp(-0.92, -2.85, raise) : lerp(lerp(-2.85, -1.12, slam), -0.92, back);
      o.az0 = p < 0.44 ? lerp(0.26, -1.12, raise) : lerp(-1.12, 0.24, slam) * hold;
      o.az1 = p < 0.44 ? lerp(0.2, 1.12, raise) : lerp(1.12, -0.18, slam) * hold;
      o.wr = p < 0.44 ? lerp(0.8, 1.38, raise) : lerp(lerp(1.38, 2.52, slam), 0.85, back);
      o.tw = Math.sin(p * Math.PI * 1.5) * 0.68 * hold;
      o.ln = (p < 0.44 ? -0.28 * raise : lerp(-0.28, 0.52, slam)) * hold;
      o.y = env * 0.72;
      o.lx = -0.54 * hold;
      o.rx = -0.54 * hold;
      return;
    }

    if (ln === 10) {
      if (skillSlot === 's1') {
        const coil = ss(p / 0.28);
        const punch = ss((p - 0.28) / 0.18);
        o.a1 = p < 0.28 ? lerp(-0.95, -0.58, coil) : lerp(lerp(-0.58, -1.78, punch), -0.95, back);
        o.a0 = p < 0.28 ? lerp(-0.95, -1.36, coil) : lerp(lerp(-1.36, -0.48, punch), -0.95, back);
        o.wr = 0.08;
        o.tw = (p < 0.28 ? -0.62 * coil : lerp(-0.62, 0.65, punch)) * hold;
        o.ln = (p < 0.28 ? -0.12 * coil : lerp(-0.12, 0.48, punch)) * hold;
        o.y = -0.1 * punch * hold;
        o.lx = -0.54 * hold;
        o.rx = 0.48 * hold;
        return;
      }
      if (skillSlot === 's2') {
        const brace = ss(p / 0.2);
        const env = Math.sin(p * Math.PI);
        const jab = p > 0.18 ? Math.sin((p - 0.18) * Math.PI * 6.5) : 0;
        o.a0 = -1.25 - jab * 0.44;
        o.a1 = -1.25 + jab * 0.44;
        o.wr = 0.08;
        o.tw = p < 0.18 ? -0.35 * brace : jab * 0.62;
        o.ln = 0.28 * env;
        o.y = -0.08 * env;
        o.lx = -0.48 * env;
        o.rx = 0.48 * env;
        return;
      }
      const coil = ss(p / 0.36);
      const pounce = ss((p - 0.36) / 0.24);
      o.a0 = p < 0.36 ? lerp(-0.9, -0.44, coil) : lerp(lerp(-0.44, -2.18, pounce), -0.9, back);
      o.a1 = p < 0.36 ? lerp(-0.9, -0.44, coil) : lerp(lerp(-0.44, -2.55, pounce), -0.9, back);
      o.az0 = p < 0.36 ? 0.44 * coil : lerp(0.44, -0.86, pounce) * hold;
      o.az1 = p < 0.36 ? -0.44 * coil : lerp(-0.44, 0.86, pounce) * hold;
      o.wr = 0.08;
      o.tw = (p < 0.36 ? -0.68 * coil : lerp(-0.68, 0.84, pounce)) * hold;
      o.ln = (p < 0.36 ? 0.45 * coil : lerp(0.45, 0.56, pounce)) * hold;
      o.y = (p < 0.36 ? -0.26 * coil : Math.sin(Math.min(1, (p - 0.3) / 0.56) * Math.PI) * 0.72) * hold;
      o.lx = (p < 0.36 ? -0.68 * coil : -0.84) * hold;
      o.rx = (p < 0.36 ? 0.68 * coil : 0.76) * hold;
      return;
    }

    if (ln === 11) {
      const sp = ss(p / 0.86);
      const peak = Math.sin(sp * Math.PI);
      if (skillSlot === 's1') {
        const coil = ss(p / 0.24);
        const stab = ss((p - 0.24) / 0.18);
        o.a1 = lerp(-1.04, -1.64, stab) * hold + -1.04 * back;
        o.a0 = lerp(-0.32, 0.64, stab) * hold + -0.32 * back;
        o.wr = lerp(1.72, 2.95, stab) * hold + 1.72 * back;
        o.tw = (p < 0.24 ? -0.56 * coil : lerp(-0.56, 0.64, stab)) * hold;
        o.ln = (p < 0.24 ? 0.15 * coil : 0.5 * stab) * hold;
        o.y = -0.14 * hold;
      } else if (skillSlot === 's2') {
        const wind = ss(p / 0.2);
        o.tw = p < 0.2 ? -0.5 * wind : sp * Math.PI * 2;
        o.a1 = lerp(-1.04, -1.55, peak);
        o.a0 = -1.2 * peak;
        o.az0 = -0.58 * peak;
        o.az1 = 0.85 * peak;
        o.wr = lerp(1.72, 2.45, peak);
        o.swy = 1.2 * peak;
        o.ln = 0.25 * peak;
        o.y = peak * 0.36;
      } else {
        const cross = ss((p - 0.46) / 0.22);
        o.tw = p < 0.46 ? ss(p / 0.46) * Math.PI * 4 : lerp(Math.PI * 4, Math.PI * 4 + 0.68, cross);
        o.a1 = p < 0.46 ? lerp(-1.04, -2.35, peak) : lerp(lerp(-2.35, -1.72, cross), -1.04, back);
        o.a0 = p < 0.46 ? lerp(-0.32, -2.18, peak) : lerp(lerp(-2.18, 0.88, cross), -0.32, back);
        o.az0 = p < 0.46 ? -0.82 * peak : lerp(-0.82, -0.96, cross) * hold;
        o.az1 = p < 0.46 ? 1.04 * peak : lerp(1.04, 0.96, cross) * hold;
        o.wr = p < 0.46 ? lerp(1.72, 2.58, peak) : lerp(lerp(2.58, 3.08, cross), 1.72, back);
        o.swy = 1.38 * peak;
        o.ln = (p < 0.46 ? 0.16 * peak : lerp(0.16, 0.68, cross)) * hold;
        o.y = p < 0.46 ? Math.sin((p / 0.46) * Math.PI * 0.5) * 0.88 : lerp(0.88, -0.14, cross) * hold;
      }
      o.lx = -0.62 * hold;
      o.rx = 0.58 * hold;
      return;
    }

    if (ln === 12) {
      if (skillSlot === 's1') {
        const raise = ss(p / 0.34);
        const smash = ss((p - 0.34) / 0.2);
        o.a0 = p < 0.34 ? lerp(-0.95, -2.55, raise) : lerp(lerp(-2.55, -0.55, smash), -0.95, back);
        o.a1 = o.a0;
        o.az0 = (p < 0.34 ? -0.45 * raise : 0.24 * smash) * hold;
        o.az1 = -o.az0;
        o.wr = 0.14;
        o.tw = (p < 0.34 ? -0.35 * raise : 0.42 * smash) * hold;
        o.ln = (p < 0.34 ? -0.25 * raise : 0.55 * smash) * hold;
        o.y = (p < 0.34 ? 0.16 * raise : -0.14 * smash) * hold;
      } else if (skillSlot === 's2') {
        const jump = ss(p / 0.4);
        const land = ss((p - 0.4) / 0.24);
        o.a0 = p < 0.4 ? lerp(-1.0, -2.85, jump) : lerp(lerp(-2.85, -0.32, land), -1.0, back);
        o.a1 = o.a0;
        o.az0 = (p < 0.4 ? -0.56 * jump : 0.18 * land) * hold;
        o.az1 = -o.az0;
        o.wr = 0.12;
        o.tw = 0;
        o.ln = (p < 0.4 ? -0.28 * jump : 0.64 * land) * hold;
        o.y = p < 0.4 ? Math.sin((p / 0.4) * Math.PI * 0.5) * 0.62 : lerp(0.62, -0.16, land) * hold;
      } else {
        const flex = ss(p / 0.34);
        const leap = ss((p - 0.34) / 0.18);
        const slam = ss((p - 0.52) / 0.18);
        if (p < 0.34) {
          o.a0 = lerp(-0.9, -1.55, flex);
          o.a1 = o.a0;
          o.az0 = 0.56 * flex;
          o.az1 = -o.az0;
          o.ln = 0.48 * flex;
          o.tw = -0.28 * flex;
          o.y = -0.32 * flex;
        } else if (p < 0.52) {
          o.a0 = lerp(-1.55, -3.05, leap);
          o.a1 = o.a0;
          o.az0 = lerp(0.56, -0.82, leap);
          o.az1 = -o.az0;
          o.ln = lerp(0.48, -0.38, leap);
          o.tw = lerp(-0.28, 0.16, leap);
          o.y = lerp(-0.32, 0.78, leap);
        } else {
          o.a0 = lerp(lerp(-3.05, -0.22, slam), -0.95, back);
          o.a1 = o.a0;
          o.az0 = lerp(-0.82, 0.24, slam) * hold;
          o.az1 = -o.az0;
          o.ln = lerp(-0.38, 0.76, slam) * hold;
          o.tw = lerp(0.16, 0.36, slam) * hold;
          o.y = lerp(0.78, -0.24, slam) * hold;
        }
        o.wr = 0.14;
      }
      o.lx = -0.68 * hold;
      o.rx = 0.66 * hold;
      return;
    }
  }

  if (animGroup === 'launcher') {
    const qUp = ss(p / 0.24);
    const rec = p > 0.32 ? Math.sin(Math.min(1, (p - 0.32) / 0.26) * Math.PI) : 0;
    if (id === 2) {
      const aim = Math.sin(Math.min(1, p / 0.68) * Math.PI);
      o.a1 = lerp(-1.46, -2.06, aim) - rec * 0.2;
      o.wr = lerp(1.46, 1.54, aim);
      o.a0 = lerp(-1.26, -1.76, aim);
      o.az0 = 0.4;
      o.ay0 = -0.32;
      o.ln = (-0.16 * aim - 0.14 * rec) * hold;
      o.tw = -0.26 * hold;
      o.y = -0.06 * aim;
    } else if (id === 4) {
      const sw = Math.sin(p * Math.PI * 1.5);
      o.tw = -0.26 + sw * 0.64;
      o.a1 = -1.48 - rec * 0.2;
      o.wr = 1.48;
      o.a0 = -1.28;
      o.az0 = 0.38;
      o.az1 = 0.1 + sw * 0.22;
      o.ay0 = -0.3;
      o.y = -0.09 * hold;
    } else if (id === 5) {
      const ch = ss(p / 0.38);
      const fire = p > 0.4 ? Math.sin(Math.min(1, (p - 0.4) / 0.34) * Math.PI) : 0;
      o.a1 = lerp(-1.46, -1.62, ch) - fire * 0.34;
      o.wr = lerp(1.46, 1.52, ch) + fire * 0.16;
      o.a0 = lerp(-1.26, -1.52, ch) + fire * 0.26;
      o.az0 = 0.42;
      o.ay0 = -0.34;
      o.tw = lerp(-0.26, -0.44, ch) * hold;
      o.ln = (0.2 * ch - 0.32 * fire) * hold;
      o.y = (-0.1 * ch + 0.12 * fire) * hold;
    } else {
      const crouch = id === 3 ? -0.1 : -0.05;
      o.a1 = -1.48 - rec * 0.28;
      o.wr = 1.48 + rec * 0.12;
      o.a0 = -1.28 - qUp * 0.16 + rec * 0.18;
      o.az0 = 0.38;
      o.az1 = id === 1 ? 0.2 : 0.08;
      o.ay0 = -0.32;
      o.tw = (-0.26 + (id === 1 ? 0.22 * qUp : 0)) * hold;
      o.ln = (0.18 - 0.22 * rec) * hold;
      o.y = crouch * hold;
    }
    o.lx = -0.4 * hold;
    o.rx = 0.4 * hold;
    return;
  }

  if (animGroup === 'bot') {
    const qUp = ss(p / 0.24);
    const fire = p > 0.32 ? Math.sin(Math.min(1, (p - 0.32) / 0.26) * Math.PI) : 0;
    if (id === 2) {
      const hop = Math.sin(Math.min(1, p / 0.62) * Math.PI);
      o.a1 = lerp(-1.32, -1.78, hop);
      o.wr = lerp(1.32, 1.78, hop);
      o.a0 = -1.22;
      o.az0 = 0.28;
      o.ln = (hop < 0.5 ? -0.1 : 0.24) * hop;
      o.y = hop * 0.18;
    } else if (id === 4) {
      const sw = Math.sin(p * Math.PI * 1.6);
      o.tw = -0.18 + sw * 0.65;
      o.a1 = -1.42 - fire * 0.16;
      o.wr = 1.42 + fire * 0.16;
      o.a0 = -1.12;
      o.az0 = 0.34;
      o.az1 = 0.12 + sw * 0.25;
      o.y = Math.abs(sw) * 0.08;
    } else if (id === 5) {
      const ch = ss(p / 0.38);
      const rel = p > 0.4 ? Math.sin(Math.min(1, (p - 0.4) / 0.34) * Math.PI) : 0;
      o.a1 = lerp(-1.32, -1.86, ch) - rel * 0.24;
      o.wr = lerp(1.32, 1.86, ch) + rel * 0.18;
      o.a0 = lerp(-1.04, -1.72, ch) * hold;
      o.az0 = lerp(0.34, -0.35, ch) * hold;
      o.ln = (-0.12 * ch + 0.24 * rel) * hold;
      o.y = rel * 0.16;
    } else {
      o.a1 = lerp(-1.32, -1.52, qUp) - fire * 0.16;
      o.wr = lerp(1.32, 1.52, qUp) + fire * 0.16;
      o.a0 = id === 3 ? lerp(-1.04, -1.58, qUp) : -1.08 + fire * 0.14;
      o.az0 = id === 3 ? 0.12 : 0.34;
      o.az1 = id === 1 ? -0.16 * qUp : 0.1;
      o.tw = (-0.18 + (id === 1 ? 0.24 * qUp : 0)) * hold;
      o.ln = (0.12 * qUp - 0.14 * fire) * hold;
    }
    o.lx = -0.34 * hold;
    o.rx = 0.34 * hold;
    return;
  }

  if (animGroup === 'bow') {
    const qUp = ss(p / 0.24);
    const rec = p > 0.34 ? Math.sin(Math.min(1, (p - 0.34) / 0.24) * Math.PI) : 0;
    if (id === 2) {
      const sky = Math.sin(Math.min(1, p / 0.72) * Math.PI);
      o.a1 = lerp(-1.52, -1.96, sky) - rec * 0.14;
      o.wr = lerp(1.52, 1.28, sky);
      o.a0 = lerp(-1.38, -1.78, sky);
      o.az0 = 0.52;
      o.az1 = 0.12;
      o.ln = -0.18 * sky;
      o.tw = -0.26 * hold;
      o.y = 0.04 * sky;
    } else if (id === 4) {
      const sw = Math.sin(p * Math.PI * 1.5);
      o.tw = -0.38 + sw * 0.55;
      o.a1 = -1.52 - rec * 0.18;
      o.wr = 1.52;
      o.a0 = -1.38;
      o.az0 = 0.5;
      o.az1 = 0.12 + sw * 0.2;
      o.y = -0.09 * hold;
    } else if (id === 5) {
      const ch = ss(p / 0.4);
      const fire = p > 0.42 ? Math.sin(Math.min(1, (p - 0.42) / 0.34) * Math.PI) : 0;
      o.a1 = lerp(-1.5, -1.42, ch) - fire * 0.3;
      o.wr = lerp(1.5, 1.44, ch) + fire * 0.12;
      o.a0 = lerp(-1.36, -1.58, ch) + fire * 0.22;
      o.az0 = 0.54;
      o.az1 = 0.12;
      o.tw = lerp(-0.28, -0.46, ch) * hold;
      o.ln = (0.16 * ch - 0.26 * fire) * hold;
      o.y = fire * 0.1;
    } else {
      const aimAngle = id === 1 ? 0.18 : 0;
      o.a1 = -1.52 - rec * 0.22;
      o.wr = 1.52 + rec * 0.08;
      o.a0 = -1.38 - qUp * 0.12 + rec * 0.14;
      o.az0 = 0.52;
      o.az1 = 0.12 + aimAngle * (1 - qUp * 0.5);
      o.ay0 = -0.38;
      o.ay1 = 0.14;
      o.tw = (-0.34 + (id === 1 ? 0.24 * qUp : 0)) * hold;
      o.ln = (0.18 - 0.18 * rec) * hold;
    }
    o.lx = -0.38 * hold;
    o.rx = 0.38 * hold;
    return;
  }

  if (animGroup === 'gauntlet') {
    const rec = p > 0.34 ? Math.sin(Math.min(1, (p - 0.34) / 0.24) * Math.PI) : 0;
    const isTac = ln === 4;
    if (id < 2) {
      const dir = id === 0 ? 1 : -1;
      o.a1 = lerp(isTac ? -1.42 : -1.24, -1.56, up) * hold - rec * 0.22 + -1.2 * back;
      o.wr = 0.04;
      o.az1 = lerp(0.22, -0.25 * dir, go) * hold + 0.22 * back;
      o.a0 = isTac ? -1.24 : lerp(-1.08, -0.55, up) * hold + -1.08 * back;
      o.az0 = isTac ? 0.24 : -0.24;
      o.tw = (isTac ? -0.34 : -0.22 * dir * up + 0.32 * dir * go) * hold;
      o.ln = (0.2 * go - 0.12 * rec) * hold;
    } else if (id === 2) {
      const wind = ss(p / 0.38);
      const smash = ss((p - 0.38) / 0.22);
      o.a1 = p < 0.38 ? lerp(-1.24, -2.85, wind) : lerp(lerp(-2.85, -0.78, smash), -1.24, back);
      o.wr = 0.08;
      o.a0 = p < 0.38 ? lerp(-1.08, -1.45, wind) : lerp(-0.65, -1.08, back);
      o.ln = (p < 0.38 ? -0.2 * wind : 0.5 * smash) * hold;
      o.y = Math.sin(Math.min(1, p / 0.58) * Math.PI) * (isTac ? 0.16 : 0.38);
    } else if (id === 3) {
      const thr = ss((p - 0.22) / 0.2);
      o.a1 = lerp(-1.24, -1.58, thr) * hold + -1.24 * back;
      o.wr = 0;
      o.a0 = lerp(-1.08, -0.3, thr) * hold;
      o.az0 = -0.35;
      o.az1 = 0.08;
      o.ln = (isTac ? 0.24 : 0.48) * thr * hold;
    } else {
      const ch = ss(p / 0.38);
      const fire = p > 0.4 ? Math.sin(Math.min(1, (p - 0.4) / 0.34) * Math.PI) : 0;
      o.a1 = lerp(-1.24, -1.56, ch) - fire * 0.18;
      o.a0 = lerp(-1.08, -1.56, ch) - fire * 0.18;
      o.wr = 0;
      o.az0 = -0.18;
      o.az1 = 0.18;
      o.ln = (0.14 * ch - 0.26 * fire) * hold;
      o.y = fire * 0.12;
    }
    o.lx = -0.36 * hold;
    o.rx = 0.36 * hold;
    return;
  }

  if (animGroup === 'wand') {
    const isTac = ln === 4;
    if (id < 2) {
      const dir = id === 0 ? 1 : -1;
      o.a1 = lerp(-1.08, -1.58, go) * hold + -1.08 * back;
      o.wr = lerp(1.48, 2.0, go) * hold + 1.48 * back;
      o.az1 = lerp(0.45 * dir, -0.42 * dir, go) * hold + 0.14 * back;
      o.a0 = isTac ? -1.05 : -1.24;
      o.az0 = isTac ? 0.32 : 0.24;
      o.tw = (isTac ? -0.32 : lerp(-0.24 * dir, 0.28 * dir, go)) * hold;
      o.ln = 0.18 * go * hold;
    } else if (id === 2) {
      o.a1 = p < 0.36 ? lerp(-1.08, -2.5, ss(p / 0.36)) : lerp(lerp(-2.5, -1.48, ss((p - 0.36) / 0.24)), -1.08, back);
      o.wr = lerp(1.4, 1.85, go) * hold + 1.5 * back;
      o.a0 = -1.25;
      o.y = Math.sin(Math.min(1, p / 0.55) * Math.PI) * (isTac ? 0.08 : 0.22);
    } else if (id === 3) {
      const thr = ss((p - 0.22) / 0.18);
      o.a1 = lerp(-1.08, -1.58, thr) * hold + -1.08 * back;
      o.wr = lerp(1.5, 1.68, thr) * hold + 1.5 * back;
      o.az1 = 0.06;
      o.ln = 0.28 * thr * hold;
    } else {
      const ch = ss(p / 0.36);
      const rel = ss((p - 0.36) / 0.28);
      o.a1 = lerp(-1.08, -2.55, ch) * (1 - rel * 0.35) * hold + -1.08 * back;
      o.wr = lerp(1.4, 1.85, rel);
      o.a0 = lerp(-0.8, -2.1, ch) * hold;
      o.ln = lerp(-0.22, 0.2, rel) * hold;
      o.y = Math.sin(Math.min(1, p / 0.68) * Math.PI) * (isTac ? 0.1 : 0.26);
    }
    o.lx = -0.34 * hold;
    o.rx = 0.34 * hold;
    return;
  }

  if (animGroup === 'hammer') {
    const isBody = ln === 1;
    if (id < 2) {
      const dir = id === 0 ? 1 : -1;
      const wind = ss(p / 0.34);
      const smash = ss((p - 0.34) / 0.24);
      o.a1 =
        p < 0.34
          ? lerp(-0.88, id === 0 ? -2.38 : -2.22, wind)
          : lerp(lerp(id === 0 ? -2.38 : -2.22, -0.64, smash), -0.88, back);
      o.wr =
        p < 0.34
          ? lerp(1.48, 1.16, wind)
          : lerp(lerp(1.16, 2.42, smash), 1.48, back);
      o.az1 =
        (p < 0.34 ? lerp(0.16, -0.22 * dir, wind) : lerp(-0.22 * dir, 0.24 * dir, smash)) * hold + 0.16 * back;
      o.tw = (p < 0.34 ? -0.34 * dir * wind : lerp(-0.34 * dir, 0.38 * dir, smash)) * hold;
      o.swy = dir * 0.14 * hold;
      o.swz = dir * 0.12 * hold;
      o.ln = (p < 0.34 ? -0.18 * wind : 0.36 * smash) * hold;
      o.a0 = isBody ? o.a1 * 0.62 : o.a1 * 0.88;
      o.az0 = isBody ? -0.24 : 0.34;
      o.y = Math.sin(Math.min(1, p / 0.62) * Math.PI) * (isBody ? 0.14 : 0.18);
    } else if (id === 2) {
      const wind = ss(p / 0.42);
      const smash = ss((p - 0.42) / 0.2);
      o.a1 = p < 0.42 ? lerp(-0.88, -2.95, wind) : lerp(lerp(-2.95, -0.52, smash), -0.88, back);
      o.wr = p < 0.42 ? lerp(1.48, 1.12, wind) : lerp(lerp(1.12, 2.55, smash), 1.48, back);
      o.ln = (p < 0.42 ? -0.3 * wind : 0.56 * smash) * hold;
      o.y = Math.sin(Math.min(1, p / 0.58) * Math.PI) * (isBody ? 0.34 : 0.46);
      o.a0 = isBody ? o.a1 * 0.58 : o.a1 * 0.9;
      o.az0 = isBody ? -0.22 : 0.34;
      o.az1 = isBody ? 0.08 : -0.18;
    } else if (id === 3) {
      const thr = ss((p - 0.24) / 0.2);
      o.a1 = lerp(-0.88, -1.56, thr) * hold + -0.88 * back;
      o.wr = lerp(1.48, 1.65, thr) * hold + 1.48 * back;
      o.ln = (p < 0.24 ? -0.18 * ss(p / 0.24) : lerp(-0.18, 0.56, thr)) * hold;
      o.tw = lerp(-0.35, 0.32, thr) * hold;
      o.a0 = lerp(-0.78, isBody ? -0.35 : -1.15, thr);
      o.az0 = isBody ? -0.3 : 0.32;
      o.az1 = 0.1;
    } else {
      const rise = ss((p - 0.28) / 0.28);
      o.a1 = p < 0.28 ? lerp(-0.88, 0.35, up) : lerp(lerp(0.35, -2.85, rise), -0.88, back);
      o.wr = p < 0.28 ? lerp(1.48, 2.1, up) : lerp(lerp(2.1, 1.25, rise), 1.48, back);
      o.ln = (p < 0.28 ? 0.25 * up : lerp(0.25, -0.24, rise)) * hold;
      o.a0 = isBody ? -0.85 : o.a1 * 0.9;
      o.y = Math.sin(Math.min(1, p / 0.68) * Math.PI) * 0.32;
    }
    o.lx = -0.5 * hold;
    o.rx = 0.46 * hold;
    return;
  }

  if (animGroup === 'alchemy') {
    if (id < 2) {
      const dir = id === 0 ? 1 : -1;
      o.a1 = lerp(-0.64, -1.24, go) * hold + -0.64 * back;
      o.wr = lerp(0.42, id === 0 ? 1.52 : 1.08, go) * hold + 0.42 * back;
      o.az1 = lerp(0.38 * dir, -0.32 * dir, go) * hold + 0.14 * back;
      o.a0 = lerp(-0.78, -1.16, go) * hold + -0.78 * back;
      o.az0 = lerp(-0.22, 0.28, go) * hold;
      o.tw = lerp(-0.24 * dir, 0.3 * dir, go) * hold;
      o.ln = 0.14 * go * hold;
      o.y = Math.sin(p * Math.PI) * 0.05;
    } else if (id === 2) {
      o.a1 = p < 0.36 ? lerp(-0.64, -2.08, ss(p / 0.36)) : lerp(lerp(-2.08, -1.12, ss((p - 0.36) / 0.26)), -0.64, back);
      o.wr = p < 0.36 ? lerp(0.42, 0.18, ss(p / 0.36)) : lerp(lerp(0.18, 1.85, ss((p - 0.36) / 0.26)), 0.42, back);
      o.a0 = p < 0.36 ? lerp(-0.78, -1.45, ss(p / 0.36)) : lerp(-0.92, -0.78, back);
      o.az0 = lerp(-0.18, 0.34, up) * hold;
      o.az1 = -0.18 * hold;
      o.ln = (p < 0.36 ? -0.12 * up : 0.22 * ss((p - 0.36) / 0.26)) * hold;
      o.y = Math.sin(Math.min(1, p / 0.56) * Math.PI) * 0.12;
    } else if (id === 3) {
      const thr = ss((p - 0.24) / 0.22);
      o.a1 = lerp(-0.64, -0.94, thr) * hold + -0.64 * back;
      o.wr = lerp(0.42, 0.88, thr) * hold + 0.42 * back;
      o.a0 = lerp(-0.78, -1.68, thr) * hold + -0.78 * back;
      o.az0 = 0.32 * thr;
      o.az1 = 0.28 * thr;
      o.tw = 0.42 * thr * hold;
      o.ln = 0.18 * thr * hold;
    } else {
      const ch = ss(p / 0.38);
      const rel = ss((p - 0.38) / 0.28);
      o.a1 = lerp(-0.64, -2.38, ch) * (1 - rel * 0.35) * hold + -0.64 * back;
      o.a0 = lerp(-0.78, -2.28, ch) * (1 - rel * 0.35) * hold + -0.78 * back;
      o.wr = lerp(0.42, 1.05, rel);
      o.az0 = lerp(0.16, -0.52, rel) * hold;
      o.az1 = lerp(0.14, 0.58, rel) * hold;
      o.ln = lerp(-0.18, 0.14, rel) * hold;
      o.y = Math.sin(Math.min(1, p / 0.7) * Math.PI) * 0.22;
    }
    o.lx = -0.28 * hold;
    o.rx = 0.28 * hold;
    return;
  }

  if (animGroup === 'staff') {
    if (id < 2) {
      const dir = id === 0 ? 1 : -1;
      o.a1 = lerp(-0.92, -1.62, go) * hold + -0.92 * back;
      o.wr = lerp(0.95, 1.95, go) * hold + 0.78 * back;
      o.az1 = lerp(0.55 * dir, -0.55 * dir, go) * hold + 0.24 * back;
      o.a0 = lerp(-1.18, -1.42, go) * hold + -1.18 * back;
      o.az0 = lerp(-0.2, 0.35, go) * hold;
      o.tw = lerp(-0.32 * dir, 0.42 * dir, go) * hold;
      o.ln = 0.18 * go * hold;
      o.y = 0.03 + Math.sin(p * Math.PI) * 0.07;
    } else if (id === 2) {
      o.a1 = p < 0.38 ? lerp(-0.92, -2.55, ss(p / 0.38)) : lerp(lerp(-2.55, -1.25, ss((p - 0.38) / 0.24)), -0.92, back);
      o.wr = p < 0.38 ? lerp(0.8, 0.55, ss(p / 0.38)) : lerp(lerp(0.55, 2.05, ss((p - 0.38) / 0.24)), 0.78, back);
      o.a0 = p < 0.38 ? lerp(-1.18, -2.15, ss(p / 0.38)) : -1.18;
      o.az0 = lerp(-0.15, 0.38, up) * hold;
      o.az1 = 0.16;
      o.ln = (p < 0.38 ? -0.22 * up : 0.28 * ss((p - 0.38) / 0.24)) * hold;
      o.y = 0.04 + Math.sin(Math.min(1, p / 0.55) * Math.PI) * 0.22;
    } else if (id === 3) {
      const thr = ss((p - 0.26) / 0.2);
      o.a1 = lerp(-1.05, -1.58, thr) * hold + -0.92 * back;
      o.wr = lerp(0.9, 1.72, thr) * hold + 0.78 * back;
      o.a0 = lerp(-1.18, -1.45, thr) * hold;
      o.az0 = 0.36 * thr;
      o.az1 = 0.1;
      o.tw = -0.22 * thr * hold;
      o.ln = 0.22 * thr * hold;
      o.y = 0.04;
    } else {
      const ch = ss(p / 0.38);
      const rel = ss((p - 0.38) / 0.28);
      o.a1 = lerp(-0.92, -2.65, ch) * (1 - rel * 0.45) * hold + -0.92 * back;
      o.a0 = lerp(-1.18, -2.55, ch) * (1 - rel * 0.42) * hold + -1.18 * back;
      o.wr = lerp(0.75, 1.25, rel);
      o.az0 = lerp(0.2, -0.45, rel) * hold;
      o.az1 = lerp(0.18, 0.55, rel) * hold;
      o.ln = lerp(-0.26, 0.18, rel) * hold;
      o.y = 0.05 + Math.sin(Math.min(1, p / 0.7) * Math.PI) * 0.3;
    }
    o.lx = -0.3 * hold;
    o.rx = 0.3 * hold;
    return;
  }

  if (animGroup === 'shield') {
    if (id < 2) {
      const dir = id === 0 ? 1 : -1;
      const sweep = p < 0.34 ? -0.75 * dir * up : lerp(-0.75 * dir, 0.92 * dir, go) * hold;
      o.tw = (p < 0.34 ? -0.58 * dir * up : lerp(-0.58 * dir, 0.78 * dir, go)) * hold + 0.18 * back;
      o.a1 = lerp(-1.28, -1.52, go) * hold + -1.28 * back;
      o.az1 = lerp(-0.26, sweep, 1 - back) + -0.26 * back;
      o.ay1 = 0.22;
      o.wr = lerp(1.38, 1.56, go) * hold + 1.38 * back;
      o.swy = (0.24 + dir * 0.42 * go) * hold + 0.24 * back;
      o.swz = 0.18 * dir * hold;
      o.ln = (0.3 * go + 0.12) * hold;
      o.a0 = lerp(-0.86, -1.18, go) * hold + -0.86 * back;
      o.az0 = -0.22;
      o.y = -0.07 * hold;
    } else if (id === 2) {
      const wind = ss(p / 0.38);
      const smash = ss((p - 0.38) / 0.22);
      o.a1 = p < 0.38 ? lerp(-1.28, -2.52, wind) : lerp(lerp(-2.52, -0.72, smash), -1.28, back);
      o.wr = p < 0.38 ? lerp(1.38, 1.05, wind) : lerp(lerp(1.05, 2.35, smash), 1.38, back);
      o.az1 = -0.24;
      o.swy = 0.18;
      o.ln = (p < 0.38 ? -0.22 * wind : 0.48 * smash) * hold;
      o.y = Math.sin(Math.min(1, p / 0.56) * Math.PI) * 0.26;
      o.a0 = lerp(-0.86, -1.35, wind) * hold;
      o.az0 = -0.18;
    } else if (id === 3) {
      const thr = ss((p - 0.22) / 0.2);
      o.a1 = lerp(-1.28, -1.52, thr) * hold + -1.28 * back;
      o.wr = lerp(1.38, 1.54, thr) * hold + 1.38 * back;
      o.az1 = -0.32 * hold - 0.26 * back;
      o.ay1 = 0.22;
      o.swy = 0.12;
      o.ln = (p < 0.22 ? -0.16 * ss(p / 0.22) : lerp(-0.16, 0.58, thr)) * hold;
      o.tw = lerp(-0.22, 0.24, thr) * hold;
      o.a0 = lerp(-0.86, -0.45, thr) * hold;
      o.az0 = -0.25;
      o.y = -0.08 * thr * hold;
    } else {
      const rise = ss((p - 0.3) / 0.28);
      o.a1 = p < 0.3 ? lerp(-1.1, -0.38, up) : lerp(lerp(-0.38, -2.42, rise), -1.28, back);
      o.wr = p < 0.3 ? lerp(1.4, 1.75, up) : lerp(lerp(1.75, 1.15, rise), 1.38, back);
      o.az1 = -0.26;
      o.swy = 0.18;
      o.ln = (p < 0.3 ? 0.28 * up : lerp(0.28, -0.2, rise)) * hold;
      o.tw = lerp(0.32, -0.22, rise) * hold;
      o.a0 = lerp(-0.7, -1.48, rise) * hold;
      o.az0 = -0.18;
      o.y = Math.sin(Math.min(1, p / 0.68) * Math.PI) * 0.22;
    }
    o.lx = -0.5 * hold;
    o.rx = 0.46 * hold;
    return;
  }

  if (ln < 0) {
    if (id < 2 || id === 4) {
      const dir = id === 1 ? -1 : 1;
      const sweep = p < 0.34 ? -0.65 * dir * up : lerp(-0.65 * dir, 0.72 * dir, go) * hold;
      o.tw = (p < 0.34 ? -0.42 * dir * up : lerp(-0.42 * dir, 0.52 * dir, go)) * hold;
      o.a1 = lerp(-1.1, -1.35, go) * hold + -0.86 * back;
      o.az1 = lerp(0.14, sweep, 1 - back) + 0.14 * back;
      o.wr = lerp(1.65, 1.5, go) * hold + 1.48 * back;
      o.swy = dir * 0.65 * hold;
      o.ln = 0.14 * go * hold;
      o.a0 = -0.82;
      o.az0 = 0.12;
      o.y = -0.02 * hold;
    } else if (id === 2) {
      const wind = ss(p / 0.38);
      const smash = ss((p - 0.38) / 0.24);
      o.a1 = p < 0.38 ? lerp(-0.86, -2.35, wind) : lerp(lerp(-2.35, -0.72, smash), -0.86, back);
      o.wr = p < 0.38 ? 1.25 : lerp(1.25, 2.2, smash) * hold + 1.48 * back;
      o.ln = (p < 0.38 ? -0.14 * wind : 0.32 * smash) * hold;
      o.y = Math.sin(Math.min(1, p / 0.56) * Math.PI) * 0.16;
      o.a0 = o.a1 * 0.75;
    } else if (id === 3) {
      const thr = ss((p - 0.26) / 0.2);
      o.a1 = lerp(-0.92, -1.48, thr) * hold + -0.86 * back;
      o.wr = lerp(1.55, 2.75, thr) * hold + 1.48 * back;
      o.ln = 0.28 * thr * hold;
      o.a0 = -0.78;
    } else {
      const rise = ss((p - 0.3) / 0.26);
      o.a1 = p < 0.3 ? lerp(-0.86, 0.22, up) : lerp(lerp(0.22, -2.18, rise), -0.86, back);
      o.wr = lerp(1.48, 1.85, rise) * hold + 1.48 * back;
      o.ln = (0.18 * up - 0.14 * rise) * hold;
      o.y = Math.sin(Math.min(1, p / 0.6) * Math.PI) * 0.12;
    }
    o.lx = -0.34 * hold;
    o.rx = 0.32 * hold;
    return;
  }

  const isKatana = weaponStyle === 'katana_crimson' || weaponStyle === 'dagger_shadow';
  const isGreatsword =
    weaponStyle === 'greatsword_dragon' ||
    weaponStyle === 'greatsword_colossus' ||
    weaponStyle === 'greatsword_abyss';
  const isTwinLotus = weaponStyle === 'sword_lotus_twin';
  const isHalberd = weaponStyle === 'halberd_sky' || weaponStyle === 'spear_azure';
  if (id < 2) {
    const dir = id === 0 ? 1 : -1;
    const sweep = p < 0.34 ? -0.98 * dir * up : lerp(-0.98 * dir, 1.12 * dir, go) * hold;
    o.tw = (p < 0.34 ? -0.82 * dir * up : lerp(-0.82 * dir, 0.98 * dir, go)) * hold;
    o.a1 = lerp(-1.42, -1.48, go) * hold + -1.04 * back;
    o.az1 = lerp(0.2, sweep * (isGreatsword ? 1.18 : 1), 1 - back) + 0.2 * back;
    o.wr = lerp(isKatana ? 2.45 : 2.2, isKatana ? 2.02 : 1.78, go) * hold + 1.72 * back;
    o.swy = dir * (isGreatsword ? 1.32 : 1.18) * hold;
    o.swz = 0.34 * dir * hold;
    o.ln = (0.26 * go + (isKatana ? 0.24 : 0.16)) * hold;
    o.a0 = isGreatsword ? o.a1 * 0.72 : isTwinLotus ? lerp(-0.5, -1.35, go) * hold : -0.32;
    o.az0 = isTwinLotus ? -0.68 * dir * go : -0.48;
    o.y = (isKatana ? -0.11 : -0.06) * hold;
  } else if (id === 2) {
    const wind = ss(p / 0.4);
    const smash = ss((p - 0.4) / 0.22);
    o.a1 = p < 0.4 ? lerp(-1.04, -2.9, wind) : lerp(lerp(-2.9, -0.56, smash), -1.04, back);
    o.wr = p < 0.4 ? lerp(1.72, 1.15, wind) : lerp(lerp(1.15, 2.78, smash), 1.72, back);
    o.ln = (p < 0.4 ? -0.28 * wind : 0.5 * smash) * hold;
    o.y = Math.sin(Math.min(1, p / 0.56) * Math.PI) * (isGreatsword ? 0.56 : 0.48);
    o.a0 = o.a1 * (isGreatsword ? 0.88 : 0.72);
    o.az0 = -0.24;
    o.az1 = 0.06;
  } else if (id === 3) {
    const thr = ss((p - 0.24) / 0.18);
    o.a1 = lerp(-1.15, -1.56, thr) * hold + -1.04 * back;
    o.wr = lerp(1.85, isHalberd ? 2.65 : 3.05, thr) * hold + 1.72 * back;
    o.ln = (p < 0.24 ? -0.18 * ss(p / 0.24) : lerp(-0.18, isHalberd ? 0.66 : 0.58, thr)) * hold;
    o.tw = lerp(-0.46, 0.38, thr) * hold;
    o.a0 = isHalberd ? lerp(-0.85, -1.35, thr) : lerp(-0.32, 0.55, thr);
    o.az0 = isHalberd ? 0.24 : -0.52;
    o.az1 = -0.12 * thr * hold;
    o.y = (isKatana ? -0.14 : -0.09) * thr * hold;
  } else if (id === 4) {
    const sp = ss(p / 0.88);
    const peak = Math.sin(sp * Math.PI);
    o.tw = sp * Math.PI * 2;
    o.a1 = lerp(-1.05, -1.52, peak);
    o.az1 = lerp(0.2, 0.92, peak);
    o.wr = lerp(1.72, 2.42, peak);
    o.swy = 1.2 * peak;
    o.swz = 0.28 * peak;
    o.ln = 0.2 * peak;
    o.a0 = -1.05;
    o.az0 = -0.55 * peak;
    o.y = peak * 0.32;
    o.lx = -0.44 * peak;
    o.rx = 0.44 * peak;
    return;
  } else {
    const rise = ss((p - 0.32) / 0.28);
    o.a1 = p < 0.32 ? lerp(-1.04, 0.48, up) : lerp(lerp(0.48, -2.8, rise), -1.04, back);
    o.wr = p < 0.32 ? lerp(1.72, 2.38, up) : lerp(lerp(2.38, 1.32, rise), 1.72, back);
    o.ln = (p < 0.32 ? 0.3 * up : lerp(0.3, -0.28, rise)) * hold;
    o.tw = lerp(0.48, -0.38, rise) * hold;
    o.a0 = isTwinLotus ? lerp(-0.38, -1.45, rise) : -0.38;
    o.az0 = -0.42;
    o.az1 = 0.12;
    o.y = Math.sin(Math.min(1, p / 0.68) * Math.PI) * 0.3;
  }
  o.lx = -0.52 * hold;
  o.rx = 0.46 * hold;
}

export function hideRigTurret(rig: AvatarRig | null | undefined): void {
  if (rig?.tur) {
    rig.tur.visible = false;
  }
}

export function syncTacticianTurret(
  scene: THREE.Scene,
  rig: AvatarRig,
  d: DiscipleData,
  x: number,
  surfaceY: number,
  z: number,
  tx: number,
  tz: number,
  visible: boolean,
  overdrive: boolean,
  dt: number,
  opts?: { scale?: number; offsetX?: number; offsetZ?: number; kickDist?: number; isTower?: boolean }
): THREE.Group | null {
  if (d.ln !== 4 || !visible) {
    if (rig.tur) rig.tur.visible = false;
    return null;
  }
  const scale = opts?.scale ?? 1;
  const offX = opts?.offsetX ?? -0.9 * scale;
  const offZ = opts?.offsetZ ?? 0.7 * scale;
  const kickDist = opts?.kickDist ?? 0.14 * Math.max(0.8, scale);
  const wantTower = !!opts?.isTower;
  if (!rig.tur) {
    rig.tur = createTacticianTurret(scale, d.eq?.weapon?.fxColor ?? LN[4].c);
    rig.tur.userData.isTower = wantTower;
    rig.tur.userData.turScale = scale;
    scene.add(rig.tur);
  } else if ((rig.tur.userData.turScale ?? 1) !== scale) {
    rig.tur.scale.setScalar(scale / (rig.tur.userData.turScale ?? 1));
    rig.tur.userData.isTower = wantTower;
    rig.tur.userData.turScale = scale;
  }
  rig.tur.visible = true;
  if ((rig.turRecoil || 0) > 0) {
    rig.turRecoil = Math.max(0, (rig.turRecoil || 0) - dt * 5);
  }
  const turBaseX = x + offX;
  const turBaseZ = z + offZ;
  const turYaw = Math.atan2(tx - turBaseX, tz - turBaseZ);
  const kick = (rig.turRecoil || 0) * kickDist;
  rig.tur.position.set(turBaseX - Math.sin(turYaw) * kick, surfaceY, turBaseZ - Math.cos(turYaw) * kick);
  rig.tur.rotation.y = turYaw;
  const halo = rig.tur.getObjectByName('turHalo');
  if (halo) {
    halo.rotation.y += dt * (overdrive ? 7.2 : 2.4);
  }
  return rig.tur;
}

export function stepCombatAvatarAnimation(inp: CombatAvatarAnimInput): CombatAvatarAnimResult {
  const {
    rig,
    pzHost,
    time,
    dt,
    seedIdx,
    posX,
    posZ,
    baseScale = 0.37,
    hulkMul = 1,
    speed,
    moving,
    walkBlend,
    walkPhase,
    animGroup,
    weaponStyle,
    defaultChoreo,
    showWeapon,
    airHeight,
    idleMode = 'guard',
    readyT = 0,
    landT = 0,
    jumpT = 0,
    jumpDur = 0.96,
    jumpType = 'leap',
    strafeDir = 1,
    isManual = false,
    mc,
    crossLeap,
    lpCoilT = 0,
    lpWalkEdge = false,
    ghostT = 0,
    ghostDur = 1.05,
    swt = 0,
    swD = 0.4,
    moveId = 0,
    skillSlot,
    isCharged = false,
    poseChoreo,
    guardT = 0,
    guardDur = 1.0,
    guardDeflectT = 0,
    chargeHold = false,
    chargeT = 0,
    chargeDur = 3.4,
    inStrikeReach = false,
    dodgeT = 0,
    dodgeDur = 0.38,
    dodgeDir = 1,
    hurtRollZ = 0,
    far = false,
  } = inp;

  const d = inp.d;
  const shoulderX = Math.abs(rig.arm[1]?.position.x || 0.26);
  const w = Math.sin(walkPhase) * walkBlend;
  const br = Math.sin(time * 3 + seedIdx * 2);

  const q = _qBuf;
  q.lx = w * 0.84;
  q.rx = -w * 0.84;
  q.a0 = lerp(-0.15 + br * 0.05, -w * 0.62, walkBlend);
  q.a1 = lerp(-0.35 + br * 0.07, -0.5 + w * 0.35, walkBlend);
  q.wr = 1.15;
  q.tw = 0;
  q.ln = 0.2 * walkBlend;
  q.y = lerp(Math.max(0, br * 0.008), -Math.abs(Math.sin(walkPhase)) * 0.014, walkBlend);
  q.az0 = -0.12;
  q.az1 = 0.12;
  q.ay0 = 0;
  q.ay1 = 0;
  q.swy = animGroup === 'shield' ? -Math.PI * 0.5 : 0;
  q.swz = 0;
  q.ea0 = lerp(-0.22, -0.44 - Math.max(0, -w) * 0.32, walkBlend);
  q.ea1 = lerp(-0.32, -0.46 - Math.max(0, w) * 0.32, walkBlend);
  q.lz0 = 0;
  q.lz1 = 0;

  let isMeditating = false;
  if (idleMode === 'meditate') {
    const medT = time * 1.75 + seedIdx * 1.45;
    const medS = Math.sin(medT);
    q.lx = -1.38;
    q.rx = -1.38;
    q.lz0 = -0.32;
    q.lz1 = 0.32;
    q.a0 = -0.74 + medS * 0.04;
    q.a1 = -0.72 + medS * 0.04;
    q.ea0 = -0.52;
    q.ea1 = -0.52;
    q.wr = 1.15;
    q.ln = 0.05 + medS * 0.018;
    q.tw = Math.sin(medT * 0.45) * 0.03;
    q.y = -0.15 + medS * 0.026;
    q.az0 = 0.3 + medS * 0.02;
    q.az1 = -0.26 - medS * 0.02;
    q.ay0 = 0.24;
    q.ay1 = -0.22;
    isMeditating = true;
  } else if (
    idleMode !== 'walk_only' &&
    !crossLeap &&
    swt <= 0 &&
    jumpT <= 0 &&
    (!isManual || showWeapon)
  ) {
    const runMix = lpWalkEdge && far ? 1 : Math.min(1, walkBlend * 1.15);
    if (runMix < 0.99) {
      copyPoseState(_qGuardBuf, q);
      if (idleMode === 'waiting') {
        waitingReadyPose(animGroup, time, seedIdx, _qGuardBuf, d.ln, weaponStyle, shoulderX);
      } else {
        guardPose(animGroup, br, _qGuardBuf, d.ln, weaponStyle, shoulderX);
        if (readyT > 0) {
          _qGuardBuf.a1 -= 0.14 * (1 - Math.min(1, readyT / 0.7));
        }
      }
      q.lx = lerp(_qGuardBuf.lx, q.lx, runMix);
      q.rx = lerp(_qGuardBuf.rx, q.rx, runMix);
      q.a0 = lerp(_qGuardBuf.a0, q.a0, runMix);
      q.a1 = lerp(_qGuardBuf.a1, q.a1, runMix);
      q.wr = lerp(_qGuardBuf.wr, q.wr, runMix);
      q.tw = lerp(_qGuardBuf.tw, q.tw, runMix);
      q.ln = lerp(_qGuardBuf.ln, q.ln, runMix);
      q.y = lerp(_qGuardBuf.y, q.y, runMix);
      q.az0 = lerp(_qGuardBuf.az0, q.az0, runMix);
      q.az1 = lerp(_qGuardBuf.az1, q.az1, runMix);
      q.ay0 = lerp(_qGuardBuf.ay0, q.ay0, runMix);
      q.ay1 = lerp(_qGuardBuf.ay1, q.ay1, runMix);
      q.swy = lerp(_qGuardBuf.swy, q.swy, runMix);
      q.swz = lerp(_qGuardBuf.swz, q.swz, runMix);
      q.ea0 = lerp(_qGuardBuf.ea0, q.ea0, runMix);
      q.ea1 = lerp(_qGuardBuf.ea1, q.ea1, runMix);
    }
  }

  if (landT > 0 && !crossLeap && jumpT <= 0) {
    const ld = Math.pow(Math.sin((Math.min(0.42, landT) / 0.42) * Math.PI * 0.5), 1.2);
    q.lx = lerp(q.lx, -0.44, ld * 0.72);
    q.rx = lerp(q.rx, -0.3, ld * 0.72);
    q.a0 = lerp(q.a0, -0.34, ld * 0.65);
    q.a1 = lerp(q.a1, 0.18, ld * 0.65);
    q.ln = lerp(q.ln, 0.24, ld * 0.7);
    q.y -= 0.072 * ld;
    q.az0 = lerp(q.az0, -0.28, ld * 0.7);
    q.az1 = lerp(q.az1, 0.28, ld * 0.7);
  }

  let qjCombatJump: ReturnType<typeof evalQinggongJump> | null = null;
  let manualAirRes: ReturnType<typeof evalManualAirPose> | null = null;
  let manualDashFx: { capeFlare: number } | null = null;

  if (isManual && mc && mc.dashT > 0 && swt <= 0 && !crossLeap) {
    const dU = Math.min(1, Math.max(0, 1 - mc.dashT / Math.max(0.05, mc.dashDur || MANUAL_DASH_DURATION)));
    manualDashFx = evalManualDashPose(dU, q);
  } else if (isManual && mc && (mc.jumpY > 0.005 || mc.jumpT > 0 || jumpT > 0) && !crossLeap) {
    manualAirRes = evalManualAirPose(
      {
        airTime: time,
        jumpCount: mc.jumpCount,
        jumpPhaseT: mc.jumpPhaseT,
        jumpVy: mc.jumpVy,
        gliding: mc.gliding,
        glideBlend: mc.glideBlend,
        mvI: moving || far || speed > 0.06 || Math.hypot(mc.moveX, mc.moveZ) > 0.06,
        applyArms: swt <= 0,
        glideBank: mc.glideBank,
        glideAirSpeed: mc.glideAirSpeed,
        glideOpenT: mc.glideOpenT,
      },
      q
    );
  } else if (jumpT > 0 && !crossLeap) {
    const jU = 1 - jumpT / Math.max(0.1, jumpDur || 0.96);
    qjCombatJump = evalQinggongJump(jU, jumpType === 'slam' ? 1.22 : 1.32);
    if (swt <= 0) {
      const crouchF = Math.max(qjCombatJump.prep * 0.85, qjCombatJump.land * 0.9);
      q.lx = lerp(q.lx, -0.44, crouchF);
      q.rx = lerp(q.rx, -0.3, crouchF);
      q.y +=
        -0.078 * qjCombatJump.prep -
        0.068 * qjCombatJump.land +
        qjCombatJump.floatSway * 0.022 * qjCombatJump.env;
      if (jumpType === 'dodge') {
        q.lx = lerp(q.lx, -0.68 + qjCombatJump.ascent * 0.2, qjCombatJump.env);
        q.rx = lerp(q.rx, 0.4 - qjCombatJump.ascent * 0.18, qjCombatJump.env);
        q.ln =
          lerp(q.ln, -0.2 + qjCombatJump.floatSway * 0.05, qjCombatJump.env) +
          0.16 * qjCombatJump.prep +
          0.14 * qjCombatJump.land;
        q.tw += qjCombatJump.env * Math.sin(jU * Math.PI) * 0.42 * strafeDir;
        q.a0 = lerp(q.a0, -0.84 + qjCombatJump.floatSway * 0.08, qjCombatJump.env);
        q.a1 = lerp(q.a1, -0.62 - qjCombatJump.floatSway * 0.06, qjCombatJump.env);
        q.az0 = lerp(q.az0, -0.42, qjCombatJump.env) - 0.18 * qjCombatJump.land;
        q.az1 = lerp(q.az1, 0.42, qjCombatJump.env) + 0.18 * qjCombatJump.land;
      } else if (jumpType === 'slam') {
        q.lx = lerp(q.lx, -0.82 + qjCombatJump.ascent * 0.24, qjCombatJump.env);
        q.rx = lerp(q.rx, 0.54 - qjCombatJump.ascent * 0.2, qjCombatJump.env);
        q.ln =
          lerp(q.ln, lerp(-0.14, 0.34, qjCombatJump.ascent), qjCombatJump.env) +
          0.18 * qjCombatJump.prep +
          0.16 * qjCombatJump.land;
        q.a0 = lerp(q.a0, -1.12, qjCombatJump.env);
        q.a1 = lerp(q.a1, -0.96, qjCombatJump.env);
        q.az0 = lerp(q.az0, -0.32, qjCombatJump.env) - 0.2 * qjCombatJump.land;
        q.az1 = lerp(q.az1, 0.32, qjCombatJump.env) + 0.2 * qjCombatJump.land;
      } else {
        q.lx = lerp(q.lx, -0.76 + qjCombatJump.ascent * 0.2, qjCombatJump.env);
        q.rx = lerp(q.rx, 0.48 - qjCombatJump.ascent * 0.18, qjCombatJump.env);
        q.ln =
          lerp(q.ln, 0.2 + qjCombatJump.floatSway * 0.05, qjCombatJump.env) +
          0.16 * qjCombatJump.prep +
          0.14 * qjCombatJump.land;
        q.a0 = lerp(q.a0, -0.86 + qjCombatJump.floatSway * 0.08, qjCombatJump.env);
        q.a1 = lerp(q.a1, -0.52 - qjCombatJump.floatSway * 0.06, qjCombatJump.env);
        q.az0 = lerp(q.az0, -0.36, qjCombatJump.env) - 0.18 * qjCombatJump.land;
        q.az1 = lerp(q.az1, 0.36, qjCombatJump.env) + 0.18 * qjCombatJump.land;
      }
    }
  }

  let lpBankZ = 0;
  if (lpWalkEdge && !far) {
    const ct = Math.max(0, Math.min(1, lpCoilT / 0.26));
    const coil = Math.sin(ct * Math.PI * 0.5);
    q.lx = lerp(q.lx, -0.58, coil);
    q.rx = lerp(q.rx, -0.44, coil);
    q.a0 = lerp(q.a0, -0.34, coil);
    q.a1 = lerp(q.a1, -0.26, coil);
    q.az0 = lerp(q.az0, -0.36, coil);
    q.az1 = lerp(q.az1, 0.36, coil);
    q.ln = lerp(q.ln, 0.32, coil);
    q.y = -0.11 * coil;
    q.tw = 0;
  } else if (crossLeap) {
    const u = Math.min(1, crossLeap.t / Math.max(0.1, crossLeap.du));
    const qjLp = evalQinggongJump(u, 1.52);
    if (u < 0.12) {
      const spr = ss(u / 0.12);
      q.lx = lerp(-0.56, -0.78, spr);
      q.rx = lerp(-0.42, 0.48, spr);
      q.a0 = lerp(-0.34, -0.92, spr);
      q.a1 = lerp(-0.26, -0.28, spr);
      q.wr = lerp(1.1, 0.45, spr);
      q.tw = 0;
      q.ln = lerp(0.32, 0.34, spr);
      q.y = lerp(-0.11, 0.02, spr);
      q.az0 = lerp(-0.34, -0.44, spr);
      q.az1 = lerp(0.32, 0.36, spr);
    } else if (u < 0.36) {
      const sp = ss((u - 0.12) / 0.24);
      q.lx = lerp(-0.78, -0.92, sp);
      q.rx = lerp(0.48, 0.68, sp);
      q.a0 = lerp(-0.92, -1.24, sp);
      q.a1 = lerp(-0.28, -0.38, sp);
      q.wr = lerp(0.45, 0.24, sp);
      q.tw = sp * Math.PI * 0.08;
      q.ln = lerp(0.34, 0.3, sp);
      q.y = lerp(0.02, 0.015, sp);
      q.az0 = lerp(-0.44, -0.52, sp);
      q.az1 = lerp(0.36, 0.42, sp);
      q.ay0 = lerp(0, 0.22, sp);
      q.ay1 = lerp(0, -0.38, sp);
      q.swz = lerp(0, -0.24, sp);
      lpBankZ = sp * 0.05;
    } else if (u < 0.8) {
      const sway = qjLp.floatSway;
      q.lx = -0.92 + qjLp.ascent * 0.18;
      q.rx = 0.68 - qjLp.ascent * 0.16;
      q.a0 = -1.24 + sway * 0.055;
      q.a1 = -0.38 - sway * 0.045;
      q.wr = 0.24;
      q.tw = sway * 0.12;
      q.ln = 0.3 + sway * 0.025;
      q.y = sway * 0.028;
      q.az0 = -0.52;
      q.az1 = 0.42;
      q.ay0 = 0.22;
      q.ay1 = -0.38;
      q.swz = -0.24;
      lpBankZ = sway * 0.095 * qjLp.env;
    } else {
      const e = ss((u - 0.8) / 0.2);
      q.lx = lerp(-0.74, -0.52, e);
      q.rx = lerp(0.52, -0.4, e);
      q.a0 = lerp(-1.24, -0.38, e);
      q.a1 = lerp(-0.38, 0.14, e);
      q.wr = lerp(0.24, 1.15, e);
      q.tw = 0;
      q.ln = lerp(0.3, 0.28, e);
      q.y = -0.12 * Math.sin(e * Math.PI * 0.88);
      q.az0 = lerp(-0.52, -0.34, e);
      q.az1 = lerp(0.42, 0.34, e);
      q.ay0 = lerp(0.22, 0, e);
      q.ay1 = lerp(-0.38, 0, e);
      q.swz = lerp(-0.24, 0, e);
    }
  }

  if (ghostT > 0 && !crossLeap) {
    const uGhost = 1 - Math.max(0, Math.min(1, ghostT / Math.max(0.1, ghostDur)));
    const qjV = evalQinggongJump(uGhost, 1.32);
    const crouchF = Math.max(qjV.prep * 0.85, qjV.land * 0.9);
    q.lx = lerp(q.lx, -0.4, crouchF);
    q.rx = lerp(q.rx, -0.28, crouchF);
    q.y += -0.065 * qjV.prep - 0.06 * qjV.land + qjV.floatSway * 0.02 * qjV.env;
    q.a0 = lerp(q.a0, -0.72 + qjV.floatSway * 0.08, qjV.env);
    q.a1 = lerp(q.a1, -0.34 - qjV.floatSway * 0.06, qjV.env);
    q.az0 = lerp(q.az0, -0.34, qjV.env) - 0.18 * qjV.land;
    q.az1 = lerp(q.az1, 0.34, qjV.env) + 0.18 * qjV.land;
    q.wr = lerp(q.wr, 1.45, qjV.env);
    q.lx = lerp(q.lx, -0.76 + qjV.ascent * 0.2, qjV.env);
    q.rx = lerp(q.rx, 0.5 - qjV.ascent * 0.2, qjV.env);
    q.ln = lerp(q.ln, 0.2 + qjV.floatSway * 0.04, qjV.env) + 0.14 * qjV.prep + 0.12 * qjV.land;
  }

  const grounded = jumpT <= 0 && (!isManual || !mc || mc.jumpY <= 0.005);
  const activeChoreo = poseChoreo ?? defaultChoreo;
  if (swt > 0) {
    const pp = 1 - swt / Math.max(0.08, swD || 0.4);
    const walkLxSw = q.lx;
    const walkRxSw = q.rx;
    swp(moveId, pp, q, animGroup, d.ln, skillSlot ?? undefined, weaponStyle, isCharged, activeChoreo, shoulderX);
    if (isManual && (moving || far || speed > 0.06) && grounded) {
      q.lx = walkLxSw;
      q.rx = walkRxSw;
    } else if ((qjCombatJump || manualAirRes) && !crossLeap) {
      q.y = Math.min(q.y, 0.06);
      if (skillSlot !== 'ult' && qjCombatJump) {
        q.lx = lerp(q.lx, Math.min(q.lx, -0.56), qjCombatJump.env);
        q.rx = lerp(q.rx, Math.max(q.rx, 0.42), qjCombatJump.env);
      }
    }
  } else if (guardT > 0 && !crossLeap) {
    const guardU = 1 - guardT / Math.max(0.2, guardDur || 1.0);
    const walkLx = q.lx;
    const walkRx = q.rx;
    defenseGuardPose(animGroup, guardU, br, time, q, d.ln, guardDeflectT, weaponStyle, shoulderX);
    if ((moving || far || speed > 0.06) && grounded) {
      q.lx = walkLx;
      q.rx = walkRx;
    }
  } else if (chargeHold && inStrikeReach && !crossLeap) {
    const pChg = Math.max(0, Math.min(1, chargeT / Math.max(0.1, chargeDur || 3.4)));
    chargePose(pChg, time, q, animGroup, d.ln, defaultChoreo, weaponStyle, shoulderX);
  }

  let dodgeFx: DodgePoseFx | null = null;
  if (dodgeT > 0 && !crossLeap) {
    dodgeFx = applyDodgePoseOffset(dodgeT, dodgeDur || 0.38, dodgeDir || 1, q, _dodgeFxScratch);
  }

  writePoseToArray18(q, _r18Buf);
  const Z = pzHost.pz && pzHost.pz.length === 18 ? pzHost.pz : (pzHost.pz = _r18Buf.slice());
  const spinning =
    !!crossLeap ||
    !!manualAirRes?.spinning ||
    (swt > 0 && isSpinMove(d.ln, moveId, skillSlot, isCharged, activeChoreo));
  if (!spinning) {
    while (Z[5] - _r18Buf[5] > Math.PI) Z[5] -= Math.PI * 2;
    while (Z[5] - _r18Buf[5] < -Math.PI) Z[5] += Math.PI * 2;
  }

  const rate =
    manualDashFx || dodgeT > 0
      ? 28
      : manualAirRes
      ? 22
      : swt > 0
      ? 22
      : guardT > 0
      ? 18
      : chargeHold
      ? 16
      : crossLeap
      ? 10
      : 14;
  const kz = 1 - Math.exp(-rate * dt);
  for (let j = 0; j < 18; j++) Z[j] += (_r18Buf[j] - Z[j]) * kz;

  if (dodgeFx && dodgeFx.latOffset !== 0) {
    const gyaw = rig.grp.rotation.y;
    const latX = Math.cos(gyaw) * dodgeFx.latOffset;
    const latZ = -Math.sin(gyaw) * dodgeFx.latOffset;
    rig.dodgeLatX = latX;
    rig.dodgeLatZ = latZ;
    rig.grp.position.x = posX + latX;
    rig.grp.position.z = posZ + latZ;
    _combatAnimOut.dodgeLatX = latX;
    _combatAnimOut.dodgeLatZ = latZ;
  } else {
    rig.dodgeLatX = 0;
    rig.dodgeLatZ = 0;
    _combatAnimOut.dodgeLatX = 0;
    _combatAnimOut.dodgeLatZ = 0;
  }

  rig.grp.rotation.x = 0;
  rig.grp.rotation.z =
    (rig.hurtT || 0) > 0 && hurtRollZ !== 0
      ? hurtRollZ
      : (rig.hurtT || 0) > 0
      ? Math.sin(time * 45) * 0.14
      : (dodgeFx ? dodgeFx.rollZ : 0) + lpBankZ + (manualAirRes?.rz ?? 0);

  if (rig.cp) {
    const isUltActive = swt > 0 && skillSlot === 'ult';
    const chgCp = chargeHold ? 0.24 + 0.22 * Math.min(1, chargeT / Math.max(0.1, chargeDur || 3.4)) : 0;
    const tgtCp = isUltActive
      ? 0.72
      : crossLeap
      ? 0.56
      : manualDashFx
      ? manualDashFx.capeFlare
      : manualAirRes
      ? manualAirRes.capeFlare
      : dodgeFx
      ? dodgeFx.capeFlare
      : jumpT > 0
      ? 0.4
      : guardT > 0
      ? 0.22 + (guardDeflectT > 0 ? 0.26 : 0)
      : chargeHold
      ? chgCp
      : far || moving
      ? 0.22
      : idleMode === 'waiting'
      ? 0.12
      : 0.05;
    rig.cpk = (rig.cpk || 0) + (tgtCp - (rig.cpk || 0)) * Math.min(1, dt * 6);
    const freq = isUltActive
      ? 8.5
      : crossLeap
      ? 6
      : chargeHold
      ? 7.2
      : far || moving
      ? 5.5
      : idleMode === 'waiting'
      ? 2.4
      : 1.5;
    const amp = isUltActive
      ? 0.11
      : crossLeap
      ? 0.09
      : chargeHold
      ? 0.055
      : far || moving || idleMode === 'waiting'
      ? 0.035
      : 0.015;
    rig.cp.rotation.x = 0.1 + rig.cpk + Math.sin(time * freq + seedIdx) * amp;
  }

  if (rig.blob) {
    if (airHeight !== null) {
      const hClamped = Math.max(0, airHeight);
      rig.blob.visible = true;
      rig.blob.position.y = 0.014 - hClamped / (baseScale * hulkMul);
      rig.blob.scale.setScalar(0.84 * Math.max(0.3, 1 - hClamped * 0.35));
    } else {
      rig.blob.visible = false;
    }
  }

  applyRigPose(rig, Z);
  _combatAnimOut.isMeditating = isMeditating;
  return _combatAnimOut;
}
