import * as THREE from 'three';
import {
  BUILDING_INFO,
  COST,
  COSTB,
  DEC,
  getWorkerCraftRank,
  HTF,
  N4,
  NM,
  rollVillagerIdentity,
  rollWorkerStats,
  SKILL_UNLOCK_LVS,
  ZN,
} from './constants';
import {
  getManualWalkSpeed,
  MANUAL_AIR_SPEED_MUL,
  MANUAL_ATTACK_WALK_MUL,
  MANUAL_DASH_DURATION,
  MANUAL_GATHER_WALK_MUL,
  MANUAL_GLIDE_MIN_SPEED_MUL,
  MANUAL_GLIDE_SPEED_MUL,
  MANUAL_GUARD_WALK_MUL,
  MANUAL_JUMP_DURATION,
  MANUAL_JUMP_HEIGHT,
  MANUAL_SKILL_WALK_MUL,
  evalManualDashSpeedMul,
} from './gear';
import {
  stepWeightedIsometricMovement,
  type ManualBufferedAction,
  type ManualCombatPhase,
} from './manualCombatPhysics';
import { gBox, gCyl, gDodeca, gIco, gSph, mkMesh } from './materials';
import { buildBuildingMesh, buildResourceNode, buildResourcePileMesh, buildTavern } from './models/buildings';
import { buildMerchantMesh, buildVillagerMesh, computeVillagerMinBodyY } from './models/characters';
import { FxSystem } from './models/fx';
import { BASE_SECT_DISCIPLE_CAP } from './sectLevel';
import type { SfxKey, SfxOptions } from './audio';
import {
  computeTwoHandCarryPose,
  computeTwoHandToolPose,
  getTwoHandToolRoll,
  type TwoHandToolPose,
} from './armPose';
export { computeTwoHandToolPose, getTwoHandToolRoll, type TwoHandToolPose };
import {
  type AbyssMistHandle,
  type FountainRiverHandle,
  type QinggongLaunchPadHandle,
  type SectTileInstancerHandle,
  type TrainingYardHandle,
  buildFountainAndRiver,
  buildIslandCore,
  buildQinggongLaunchPad,
  buildTrainingYardPlatform,
  createSectTileInstancer,
  freezeStaticSubtree,
} from './models/islands';
import type {
  BedSlotMeta,
  BuildingEntry,
  GhostPoint,
  GhostVector3,
  ResourceNode,
  TileCoord,
  VillagerEntity,
  VillagerProfile,
  WorkerSpecialtyId,
} from '../types/game';

export const lerp = (a: number, b: number, k: number) => a + (b - a) * Math.max(0, Math.min(1, k));
export const rnd = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T,>(a: T[]): T => a[(Math.random() * a.length) | 0];
export const turn = (o: THREE.Object3D, a: number, k: number) => {
  o.rotation.y += Math.atan2(Math.sin(a - o.rotation.y), Math.cos(a - o.rotation.y)) * Math.min(1, k);
};

const EMPTY_OBS: ObstacleBox[] = [];

export interface QinggongSample {
  arc: number;
  env: number;
  prep: number;
  land: number;
  ascent: number;
  floatSway: number;
}

const smooth01 = (t: number): number => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};

/**
 * Smooth C1-continuous Xianxia qinggong jump curve over normalized progress u in [0..1].
 * Blends pre-takeoff crouch coil -> buoyant apex float -> feather-soft touchdown cushion.
 */
export function evalQinggongJump(u: number, archPower = 1.32): QinggongSample {
  const c = Math.max(0, Math.min(1, u));
  const prep = c < 0.14 ? Math.pow(Math.sin((c / 0.14) * Math.PI), 1.25) : 0;
  const flightU = Math.max(0, Math.min(1, (c - 0.10) / 0.80));
  const sinF = Math.sin(flightU * Math.PI);
  const arc = flightU > 0 && flightU < 1 ? Math.pow(sinF, archPower) : 0;
  const envIn = smooth01(flightU / 0.22);
  const envOut = smooth01((1 - flightU) / 0.24);
  const env = flightU > 0 && flightU < 1 ? envIn * envOut : 0;
  const land = c > 0.84 ? Math.pow(Math.sin(((c - 0.84) / 0.16) * Math.PI), 1.18) : 0;
  const floatSway = Math.sin(flightU * Math.PI * 2) * sinF;
  return { arc, env, prep, land, ascent: flightU, floatSway };
}

export interface ManualMotionPoseTarget {
  lx: number;
  rx: number;
  lz0?: number;
  lz1?: number;
  a0: number;
  a1: number;
  az0?: number;
  az1?: number;
  ay0?: number;
  ay1?: number;
  ea0?: number;
  ea1?: number;
  ln: number;
  tw?: number;
  y: number;
  wr?: number;
  swz?: number;
}

const lerpPoseNum = (a: number, b: number, t: number): number => a + (b - a) * t;

/**
 * Athletic martial-arts burst lunge / sprint dash pose over normalized progress u in [0..1].
 */
export function evalManualDashPose(
  u: number,
  o: ManualMotionPoseTarget
): { capeFlare: number; wr: number; swz: number } {
  const t = Math.max(0, Math.min(1, u));
  const launch = smooth01(t / 0.14);
  const settle = smooth01((t - 0.62) / 0.38);
  const env = launch * (1 - settle);
  const strideDrive = launch * (1 - settle * 0.78);

  const lxTgt = lerpPoseNum(-0.92, -0.34, settle);
  const rxTgt = lerpPoseNum(0.84, -0.14, settle);
  o.lx = lerpPoseNum(o.lx, lxTgt, strideDrive);
  o.rx = lerpPoseNum(o.rx, rxTgt, strideDrive);
  o.lz0 = lerpPoseNum(o.lz0 ?? 0, -0.05 * env, env);
  o.lz1 = lerpPoseNum(o.lz1 ?? 0, 0.05 * env, env);

  o.ln = lerpPoseNum(o.ln, lerpPoseNum(0.46, 0.16, settle), launch);
  o.tw = lerpPoseNum(o.tw ?? 0, -0.38 * env, launch);
  o.y = lerpPoseNum(o.y, -0.095 * env, launch);

  // Left arm drives forward in runner guard; right weapon arm sweeps sleekly back
  o.a0 = lerpPoseNum(o.a0, lerpPoseNum(-1.02, -0.36, settle), launch);
  o.a1 = lerpPoseNum(o.a1, lerpPoseNum(0.62, -0.24, settle), launch);
  o.az0 = lerpPoseNum(o.az0 ?? -0.1, lerpPoseNum(-0.22, -0.12, settle), launch);
  o.az1 = lerpPoseNum(o.az1 ?? 0.1, lerpPoseNum(0.28, 0.14, settle), launch);
  o.ay0 = lerpPoseNum(o.ay0 ?? 0, 0.32 * env, launch);
  o.ay1 = lerpPoseNum(o.ay1 ?? 0, -0.22 * env, launch);
  o.ea0 = lerpPoseNum(o.ea0 ?? 0, -0.78 * env - 0.18 * settle, launch);
  o.ea1 = lerpPoseNum(o.ea1 ?? 0, -0.28 * env - 0.2 * settle, launch);

  const wr = lerpPoseNum(o.wr ?? 1.15, lerpPoseNum(0.42, 1.05, settle), launch);
  const swz = lerpPoseNum(o.swz ?? 0, -0.16 * env, launch);
  o.wr = wr;
  o.swz = swz;
  return {
    capeFlare: 0.2 + 0.44 * env,
    wr,
    swz,
  };
}

/**
 * Aerodynamic bank-to-turn glide steering with forward momentum, sweeping turns, and wing bank calculation.
 */
export function stepManualGlideVelocity(
  curVx: number,
  curVz: number,
  curYaw: number,
  moveX: number,
  moveZ: number,
  baseWalkSpd: number,
  glideSpeedMul: number,
  minSpeedMul: number,
  dt: number,
  mc: ManualControlState,
  out: { vx: number; vz: number; yaw: number }
): void {
  const jMag = Math.hypot(moveX, moveZ);
  const curSpd = Math.hypot(curVx, curVz);
  let heading = curSpd > 0.16 ? Math.atan2(curVx, curVz) : curYaw;

  if (jMag > 0.04) {
    const desYaw = Math.atan2(moveX, moveZ);
    let angDiff = desYaw - heading;
    while (angDiff > Math.PI) angDiff -= Math.PI * 2;
    while (angDiff < -Math.PI) angDiff += Math.PI * 2;
    const maxStep = 5.6 * dt;
    const step = Math.max(-maxStep, Math.min(maxStep, angDiff));
    heading += step;

    const targetBank = Math.max(-1, Math.min(1, -angDiff * 1.15));
    mc.glideBank += (targetBank - mc.glideBank) * (1 - Math.exp(-8.5 * dt));

    const turnDrag = 1 - Math.abs(mc.glideBank) * 0.12;
    const targetSpd = baseWalkSpd * glideSpeedMul * turnDrag;
    const tgtVx = Math.sin(heading) * targetSpd;
    const tgtVz = Math.cos(heading) * targetSpd;
    const kv = 1 - Math.exp(-7.2 * dt);
    out.vx = curVx + (tgtVx - curVx) * kv;
    out.vz = curVz + (tgtVz - curVz) * kv;
  } else {
    // Gliders retain gentle forward cruise momentum and smoothly level their wings
    mc.glideBank *= Math.exp(-6.5 * dt);
    const cruiseSpd = Math.max(curSpd * 0.96, baseWalkSpd * minSpeedMul);
    const tgtVx = Math.sin(heading) * cruiseSpd;
    const tgtVz = Math.cos(heading) * cruiseSpd;
    const kv = 1 - Math.exp(-3.4 * dt);
    out.vx = curVx + (tgtVx - curVx) * kv;
    out.vz = curVz + (tgtVz - curVz) * kv;
  }

  const nextSpd = Math.hypot(out.vx, out.vz);
  out.yaw = nextSpd > 0.08 ? Math.atan2(out.vx, out.vz) : heading;
  mc.glideAirSpeed = Math.min(1.4, nextSpd / Math.max(0.25, baseWalkSpd));
}

const _glideStepOut = { vx: 0, vz: 0, yaw: 0 };

/**
 * Stylish Xianxia jump, double-jump 360° vault, and aerodynamic banked crane-wing sky-glide pose.
 */
export function evalManualAirPose(
  opts: {
    airTime: number;
    jumpCount: number;
    jumpPhaseT: number;
    jumpVy: number;
    gliding: boolean;
    glideBlend: number;
    mvI: boolean;
    applyArms?: boolean;
    glideBank?: number;
    glideAirSpeed?: number;
    glideOpenT?: number;
  },
  o: ManualMotionPoseTarget
): { capeFlare: number; wr: number; swz: number; rz: number; spinning: boolean } {
  const {
    airTime,
    jumpCount,
    jumpPhaseT,
    jumpVy,
    gliding,
    glideBlend,
    mvI,
    applyArms = true,
    glideBank = 0,
    glideAirSpeed = mvI ? 1.0 : 0.62,
    glideOpenT = 1,
  } = opts;
  const gB = Math.max(0, Math.min(1, glideBlend));
  const spinDur = 0.4;
  const isDoubleSpin = jumpCount >= 2 && jumpPhaseT < spinDur && !gliding;
  const spinU = isDoubleSpin ? Math.max(0, Math.min(1, jumpPhaseT / spinDur)) : 1;
  const spinSmooth = smooth01(spinU);

  const takeU = Math.min(1, jumpPhaseT / 0.16);
  const riseRatio = Math.max(-1, Math.min(1, jumpVy / 5.4));
  const sway = Math.sin(airTime * 3.1);
  const wingWave = Math.sin(airTime * 3.8) * 0.065;

  // Base leaping pose (1st jump & post-spin descent)
  let tLx = riseRatio > 0 ? lerpPoseNum(-0.56, -0.88, riseRatio) : lerpPoseNum(-0.56, -0.44, -riseRatio);
  let tRx = riseRatio > 0 ? lerpPoseNum(0.32, 0.58, riseRatio) : lerpPoseNum(0.32, 0.2, -riseRatio);
  let tLz0 = -0.04;
  let tLz1 = 0.04;
  let tLn = riseRatio > 0 ? 0.26 : 0.14;
  let tTw = isDoubleSpin ? spinSmooth * Math.PI * 2 : 0;
  let tRz = isDoubleSpin ? Math.sin(spinU * Math.PI) * 0.16 : 0;
  let tY = riseRatio > 0 ? 0.02 * takeU : -0.015;
  let tA0 = riseRatio > 0 ? -1.04 : -0.68;
  let tA1 = riseRatio > 0 ? -0.34 : -0.46;
  let tAz0 = -0.36;
  let tAz1 = 0.36;
  let tAy0 = 0.14;
  let tAy1 = -0.18;
  let tEa0 = -0.34;
  let tEa1 = -0.26;
  let tWr = 0.88;
  let tSwz = -0.14;
  let capeFlare = 0.42;

  if (isDoubleSpin) {
    const fold = Math.sin(spinU * Math.PI);
    tLx = lerpPoseNum(tLx, -0.96, fold);
    tRx = lerpPoseNum(tRx, 0.48, fold);
    tLn = lerpPoseNum(tLn, 0.28, fold);
    tA0 = lerpPoseNum(tA0, -0.86, fold);
    tA1 = lerpPoseNum(tA1, -0.78, fold);
    tAz0 = lerpPoseNum(tAz0, -0.72, fold);
    tAz1 = lerpPoseNum(tAz1, 0.72, fold);
    capeFlare = lerpPoseNum(0.42, 0.66, fold);
  }

  // Blend smoothly into aerodynamic banked Xianxia Sky-Glide pose
  if (gB > 0.005) {
    const bank = Math.max(-1, Math.min(1, glideBank));
    const spdN = Math.max(0, Math.min(1.25, glideAirSpeed));
    const openFlare = glideOpenT < 0.28 ? Math.sin((glideOpenT / 0.28) * Math.PI) * 0.16 : 0;

    // Streamlined trailing legs in air slipstream (shifted subtly by bank angle)
    const gLx = 0.18 + spdN * 0.24 + sway * 0.048;
    const gRx = 0.42 + spdN * 0.26 - sway * 0.048;
    const gLz0 = -0.06 + bank * 0.12;
    const gLz1 = 0.06 + bank * 0.12;

    // Pitch responds to forward speed + opening air-catch flare; Roll banks into turns
    const gLn = 0.24 + spdN * 0.28 - openFlare + Math.sin(airTime * 2.5) * 0.025;
    const gRz = bank * 0.44 + Math.sin(airTime * 2.3) * 0.032;
    const gY = Math.sin(airTime * 3.4) * 0.024 + openFlare * 0.08;

    // Wide sleeve/wing spread: inside wing dips, outside wing lifts during banked turns
    const gA0 = -0.26 - spdN * 0.16 - bank * 0.18 + Math.sin(airTime * 2.8) * 0.032;
    const gA1 = -0.26 - spdN * 0.16 + bank * 0.18 - Math.sin(airTime * 2.8) * 0.032;
    const gAz0 = -1.22 - spdN * 0.1 + wingWave + bank * 0.22;
    const gAz1 = 1.22 + spdN * 0.1 - wingWave + bank * 0.22;
    const gAy0 = 0.26 + spdN * 0.08;
    const gAy1 = -0.26 - spdN * 0.08;
    const gEa0 = -0.18 - Math.max(0, -bank) * 0.14;
    const gEa1 = -0.18 - Math.max(0, bank) * 0.14;
    const gWr = 0.34;
    const gSwz = -0.32;

    tLx = lerpPoseNum(tLx, gLx, gB);
    tRx = lerpPoseNum(tRx, gRx, gB);
    tLz0 = lerpPoseNum(tLz0, gLz0, gB);
    tLz1 = lerpPoseNum(tLz1, gLz1, gB);
    tLn = lerpPoseNum(tLn, gLn, gB);
    tRz = lerpPoseNum(tRz, gRz, gB);
    tY = lerpPoseNum(tY, gY, gB);
    tA0 = lerpPoseNum(tA0, gA0, gB);
    tA1 = lerpPoseNum(tA1, gA1, gB);
    tAz0 = lerpPoseNum(tAz0, gAz0, gB);
    tAz1 = lerpPoseNum(tAz1, gAz1, gB);
    tAy0 = lerpPoseNum(tAy0, gAy0, gB);
    tAy1 = lerpPoseNum(tAy1, gAy1, gB);
    tEa0 = lerpPoseNum(tEa0, gEa0, gB);
    tEa1 = lerpPoseNum(tEa1, gEa1, gB);
    tWr = lerpPoseNum(tWr, gWr, gB);
    tSwz = lerpPoseNum(tSwz, gSwz, gB);
    capeFlare = lerpPoseNum(
      capeFlare,
      0.58 + spdN * 0.28 + Math.sin(airTime * (5.5 + spdN * 4.5)) * (0.06 + spdN * 0.035),
      gB
    );
  }

  o.lx = tLx;
  o.rx = tRx;
  o.lz0 = tLz0;
  o.lz1 = tLz1;
  o.y = tY;
  if (applyArms) {
    o.ln = tLn;
    o.tw = tTw;
    o.a0 = tA0;
    o.a1 = tA1;
    o.az0 = tAz0;
    o.az1 = tAz1;
    o.ay0 = tAy0;
    o.ay1 = tAy1;
    o.ea0 = tEa0;
    o.ea1 = tEa1;
    o.wr = tWr;
    o.swz = tSwz;
  }

  return {
    capeFlare,
    wr: tWr,
    swz: tSwz,
    rz: tRz,
    spinning: isDoubleSpin,
  };
}

/**
 * 4-beat weighted swing curve for two-handed gathering & building tools:
 * slow hoist -> apex hold -> gravity-accelerated slam -> impact stick & slow reset.
 */
export function evalHeavyTwoHandSwing(k: number): { u: number; s: number; r: number } {
  const c = ((k % 1) + 1) % 1;
  const u = smooth01(c / 0.5);
  const sRaw = Math.max(0, Math.min(1, (c - 0.62) / 0.1));
  const s = sRaw * sRaw;
  const r = smooth01((c - 0.82) / 0.18);
  return { u, s, r };
}

interface GroundPile {
  t: number;
  x: number;
  z: number;
  n: number;
  m: THREE.Group;
}

interface ObstacleBox {
  0: number;
  1: number;
  2: number;
  3: number;
}

export interface WorldCallbacks {
  toast: (msg: string) => void;
  pop: (x: number, z: number, text: string) => void;
  sfxBuild: () => void;
  sfx?: (key: SfxKey, wx?: number, wz?: number, opts?: SfxOptions) => void;
  getNbProposal: (
    canBuild: boolean,
    requestedType?: number
  ) => { t: number; L: number; b?: BuildingEntry; pay: () => void } | null;
  isAutoBuildEnabled: () => boolean;
  getIslandExpandGoal?: () => {
    stage: number;
    nextStage: number;
    title: string;
    cost: [number, number, number, number, number];
    needEs: number;
    haveEs: number;
    ready: boolean;
    needsStorage: boolean;
    readiness: number;
    deficits: Record<number, number>;
    pay: () => void;
    finish: () => void;
  } | null;
  getGatherPriority?: () => { deficits: Record<number, number> } | null;
  getFarmGrowthBonus?: () => number;
  getActiveWarehouseJobs?: () => {
    slotIdx: number;
    recipeName: string;
    icon: string;
    pct: number;
    remSec: number;
  }[];
  onBuildComplete?: (t?: number) => void;
  getRestFlag: () => boolean;
  getBuildSpeedBonus: () => number;
  getEconomySpeedBonus?: () => number;
  onExpandShadowFit: () => void;
  onDiscipleStep?: (v: VillagerEntity, p: THREE.Vector3, dt: number) => void;
  inRoutine?: (v: VillagerEntity) => boolean;
  onDiscipleChore?: (v: VillagerEntity, kind: 'gather' | 'deliver' | 'farm' | 'buildTick' | 'build', amount?: number, resourceType?: number) => void;
  clampManualBounds?: (p: { x: number; z: number }, vel?: { vx?: number; vz?: number }) => boolean;
}

export interface ManualCrossLeapState {
  t: number;
  du: number;
  sx: number;
  sy: number;
  sz: number;
  tx: number;
  ty: number;
  tz: number;
  arcH: number;
  yaw: number;
  destKind: 'sect' | 'tower' | 'raid';
  destIslIdx: number;
  crossBiome: boolean;
  label: string;
  windCd: number;
}

export interface ManualWarpCastState {
  t: number;
  du: number;
  dest: 'sect' | 'raid' | 'tower' | 'abyss';
  zoneIdx: number;
  label: string;
  icon: string;
  srcKind: 'sect' | 'raid' | 'tower' | 'abyss';
  sx: number;
  sy: number;
  sz: number;
  startY: number;
  yaw: number;
  rx: number;
  rz: number;
  swallowFx?: boolean;
}

export interface ManualControlState {
  active: boolean;
  vsIdx: number | null;
  moveX: number;
  moveZ: number;
  joyX: number;
  joyY: number;
  dashT: number;
  dashDur: number;
  dashCd: number;
  dashCdMax: number;
  dashVx: number;
  dashVz: number;
  jumpT: number;
  jumpDur: number;
  jumpH: number;
  jumpY: number;
  jumpVy: number;
  jumpCount: number;
  maxJumps: number;
  jumpPhaseT: number;
  worldY: number;
  lastSafeX: number;
  lastSafeY: number;
  lastSafeZ: number;
  lastSafeSt: 'home' | 'raid' | 'tower' | 'abyss';
  lastSafeIsl: number;
  glideHeld: boolean;
  gliding: boolean;
  glideBlend: number;
  glideBank: number;
  glideAirSpeed: number;
  glideOpenT: number;
  glideFxCd: number;
  reqAtkT: number;
  reqSkillIdx: number;
  reqSkillT: number;
  reqGuardT: number;
  sectSwingT: number;
  workActive: boolean;
  aimYaw: number | null;
  turnLagT: number;
  combatPhase: ManualCombatPhase;
  lateRecoveryCancel: boolean;
  hitstopT: number;
  hitstopMaxT: number;
  bufferedAction: ManualBufferedAction | null;
  bufferedSkillIdx: number;
  bufferT: number;
  crossLeap: ManualCrossLeapState | null;
  warpCast: ManualWarpCastState | null;
}

export class WorldState {
  public scene: THREE.Scene;
  public fx: FxSystem;
  public cb: WorldCallbacks;

  public tl: TileCoord[] = [];
  public land: Record<string, TileCoord> = {};
  public rising: THREE.Group[] = [];
  public stage = 0;
  public zoom = 1;

  public coneGroup: THREE.Group;
  public spire: THREE.Group;
  public isletsGroup: THREE.Group;
  public clouds: THREE.Group[];
  public abyssMist: AbyssMistHandle;
  public tileInstancer: SectTileInstancerHandle;
  public sectIslandVisible = true;

  public FT: [number, number];
  public FX: number;
  public FZ: number;
  public BT: [number, number];
  public BX: number;
  public BZ: number;
  public CP: [number, number];
  public TG0: [number, number];
  public TG1: [number, number];

  private frGroup: THREE.Group;
  private fountainRiver: FountainRiverHandle;
  public qinggongPad: QinggongLaunchPadHandle;
  public trainingYard: TrainingYardHandle;
  private padTileKey = '';
  private crystalMesh: THREE.Mesh;
  private crystalRing: THREE.Mesh;
  private lastDummyTarget = 2;
  public yardStartJ = 10;
  public southLeapZ = 4.72;
  public arenaPadZ = 6.52;
  public northRimZ = -4.5;
  public qinggongLaunchX = 4.7;
  public qinggongLaunchZ = -0.6;
  public yardCenterZ = 8.5;

  public grid: Record<string, BuildingEntry | 1> = {};
  public bl: BuildingEntry[] = [];
  public rq: { i: number; j: number; t: number }[] = [];
  public strm: Record<string, number> = {};
  public nodes: ResourceNode[] = [];
  public gp: GroundPile[] = [];
  public vs: VillagerEntity[] = [];

  public era = 0;
  public popN = 1;
  public totalPopCap = BASE_SECT_DISCIPLE_CAP;
  public eliteCap = BASE_SECT_DISCIPLE_CAP;
  public STO = 0;
  public capR = 90;
  public capP = 6;

  public wood = 0;
  public stone = 0;
  public dirt = 0;
  public water = 0;
  public food = 0;
  public tools = 1;
  public wave = 0;
  public wt = 90;
  public time = 0;
  public atime = 0;
  public shake = 0;

  public job: {
    x: number;
    z: number;
    c: [number, number];
    ht?: number;
    t?: number;
    lv?: number;
    title?: string;
    upgrade?: boolean;
    savedW?: number;
    pay?: () => void;
    fn: () => void;
    rb?: { i: number; j: number; t: number };
  } | null = null;
  public pt = 1;
  public spT = 0;
  public masterPos: THREE.Vector3 | null = null;
  public ceremonyZone: { x: number; z: number; r: number; actor?: unknown; actors?: Set<unknown> } | null = null;
  public merchantNpc: {
    m: THREE.Group;
    name: string;
    phase: 'portal_in' | 'walk_in' | 'browse' | 'walk_out' | 'portal_out';
    tx: number;
    tz: number;
    ex: number;
    ez: number;
    portalX: number;
    portalZ: number;
    portalYaw: number;
    lookX: number;
    lookZ: number;
    wph: number;
    wb: number;
    t: number;
    browseDur: number;
    browseElapsed: number;
    walkDist: number;
    jumpFxDone?: boolean;
    landFxDone?: boolean;
    vanished?: boolean;
    buyFxStep?: number;
    variantIdx: number;
    onArrived?: () => void;
  } | null = null;

  private TV: { x: number; z: number; g: THREE.Group } | false | null = null;
  private OBC: ObstacleBox[] = [];
  private obsGrid = new Map<number, ObstacleBox[]>();
  private actorGrid = new Map<number, number[]>();
  private obcDirty = true;
  private obcAge = 999;
  private OW: ObstacleBox[] = [];
  private SH: [number, number, number][];
  private _origRandom: () => number;
  public manualControl: ManualControlState = {
    active: false,
    vsIdx: null,
    moveX: 0,
    moveZ: 0,
    joyX: 0,
    joyY: 0,
    dashT: 0,
    dashDur: MANUAL_DASH_DURATION,
    dashCd: 0,
    dashCdMax: 1.8,
    dashVx: 0,
    dashVz: 0,
    jumpT: 0,
    jumpDur: MANUAL_JUMP_DURATION,
    jumpH: MANUAL_JUMP_HEIGHT,
    jumpY: 0,
    jumpVy: 0,
    jumpCount: 0,
    maxJumps: 2,
    jumpPhaseT: 0,
    worldY: 0,
    lastSafeX: 0,
    lastSafeY: 0,
    lastSafeZ: 0,
    lastSafeSt: 'home',
    lastSafeIsl: -1,
    glideHeld: false,
    gliding: false,
    glideBlend: 0,
    glideBank: 0,
    glideAirSpeed: 0,
    glideOpenT: 0,
    glideFxCd: 0,
    reqAtkT: 0,
    reqSkillIdx: -1,
    reqSkillT: 0,
    reqGuardT: 0,
    sectSwingT: 0,
    workActive: false,
    aimYaw: null,
    turnLagT: 0,
    combatPhase: 'idle',
    lateRecoveryCancel: false,
    hitstopT: 0,
    hitstopMaxT: 0,
    bufferedAction: null,
    bufferedSkillIdx: -1,
    bufferT: 0,
    crossLeap: null,
    warpCast: null,
  };

  private static hashCell(ix: number, iz: number): number {
    return ((ix + 1024) << 12) | ((iz + 1024) & 0xfff);
  }

  public markObstaclesDirty(): void {
    this.obcDirty = true;
  }

  constructor(scene: THREE.Scene, seed: number, fx: FxSystem, cb: WorldCallbacks) {
    this.scene = scene;
    this.fx = fx;
    this.cb = cb;
    this._origRandom = Math.random;

    // Seeded deterministic island layout
    let a = seed >>> 0;
    Math.random = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = t + Math.imul(t ^ (t >>> 7), 61 | t) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    try {
      const core = buildIslandCore(scene);
    this.coneGroup = core.coneGroup;
    this.spire = core.spire;
    this.isletsGroup = core.isletsGroup;
    this.clouds = core.clouds;
    this.abyssMist = core.abyssMist;
    freezeStaticSubtree(this.coneGroup, false);
    freezeStaticSubtree(this.spire, false);
    freezeStaticSubtree(this.isletsGroup, true);
    this.tileInstancer = createSectTileInstancer(scene);

    this.SH = [
      [pick([2, 3, 4]), rnd(0.05, 0.1), rnd(0, 6.28)],
      [pick([5, 6, 7]), rnd(0.03, 0.06), rnd(0, 6.28)],
      [pick([8, 9, 10]), rnd(0, 0.03), rnd(0, 6.28)],
    ];

    const mod3 = (n: number) => ((n % 3) + 3) % 3;
    const isSt = (i: number, j: number) => mod3(i) === 0 || mod3(j) === 0;
    const near1 = (p1: [number, number], p2: [number, number]) =>
      Math.abs(p1[0] - p2[0]) + Math.abs(p1[1] - p2[1]) <= 1;

    const cand: [number, number][] = [];
    for (let i = -3; i <= 10; i++) {
      for (let j = -3; j <= 10; j++) {
        const x = i - 3.5;
        const z = j - 3.5;
        if (Math.hypot(x, z) <= this.rad(Math.atan2(z, x))) cand.push([i, j]);
      }
    }
    let initSouthMaxJ = 8;
    for (const [ci, cj] of cand) {
      if (ci >= 0 && ci <= 7 && cj > initSouthMaxJ) initSouthMaxJ = cj;
    }
    const initSouthLeapZ = initSouthMaxJ - 3.5 + 0.22;
    const nearJumpSeal = (q: [number, number]) =>
      Math.hypot(q[0] - 3.5, q[1] - 3.5 - initSouthLeapZ) < 1.25;

    const take = (f: (c: [number, number]) => boolean) => {
      const list = cand.filter(f);
      const c = pick(list.length ? list : cand);
      const idx = cand.indexOf(c);
      if (idx >= 0) cand.splice(idx, 1);
      return c;
    };
    const takeBest = (...preds: ((c: [number, number]) => boolean)[]) => {
      for (const p of preds) {
        const list = cand.filter(p);
        if (list.length) {
          const c = pick(list);
          const idx = cand.indexOf(c);
          if (idx >= 0) cand.splice(idx, 1);
          return c;
        }
      }
      return take(() => true);
    };

    // Place Spirit Qi Fountain in West-Center courtyard and reserve its full 3x3 octagonal jade plaza
    this.FT = takeBest(
      (c) => c[0] === 1 && c[1] === 3,
      (c) => c[0] >= 1 && c[0] <= 2 && c[1] === 3,
      (c) => c[0] >= 1 && c[0] <= 2 && c[1] >= 1 && c[1] <= 6
    );
    this.FX = this.FT[0] - 3.5;
    this.FZ = this.FT[1] - 3.5;
    const inPlaza = (c: [number, number]) =>
      Math.abs(c[0] - this.FT[0]) <= 1 && Math.abs(c[1] - this.FT[1]) <= 1;
    for (let k = cand.length - 1; k >= 0; k--) {
      if (inPlaza(cand[k]) || (cand[k][1] === this.FT[1] && cand[k][0] <= this.FT[0])) {
        cand.splice(k, 1);
      }
    }

    // Place Sect Hall in NE Civic Courtyard across the central street intersection from the Fountain Plaza
    this.BT = takeBest(
      (c) => c[0] === 4 && c[1] === 2 && !inPlaza(c),
      (c) => !isSt(c[0], c[1]) && mod3(c[1]) === 2 && c[1] <= 2 && c[0] >= 4 && !inPlaza(c) && Math.hypot(c[0] - this.FT[0], c[1] - this.FT[1]) >= 2.8,
      (c) => !isSt(c[0], c[1]) && !inPlaza(c) && Math.hypot(c[0] - this.FT[0], c[1] - this.FT[1]) >= 2.6,
      (c) => !isSt(c[0], c[1]) && !inPlaza(c)
    );
    this.BX = this.BT[0] - 3.5;
    this.BZ = this.BT[1] - 3.5;

    // Place 4 outer perimeter resource nodes, well separated from each other, Plaza, Hall front, jump seals, and central blocks
    const nearFountainRim = (q: [number, number]) =>
      inPlaza(q) ||
      Math.hypot(q[0] - this.FT[0], q[1] - this.FT[1]) < 2.2 ||
      (q[1] === this.FT[1] && q[0] <= this.FT[0]);
    const pickedNodes: [number, number][] = [];
    const takeNode = () => {
      const c = takeBest(
        (q) =>
          !isSt(q[0], q[1]) &&
          !nearFountainRim(q) &&
          !nearJumpSeal(q) &&
          !(q[0] === this.BT[0] && q[1] === this.BT[1] + 1) &&
          !near1(q, this.BT) &&
          Math.hypot(q[0] - 3.5, q[1] - 3.5) >= 3.35 &&
          !(q[0] >= 4 && q[0] <= 5 && q[1] >= 4 && q[1] <= 5) &&
          pickedNodes.every((pn) => Math.hypot(q[0] - pn[0], q[1] - pn[1]) >= 2.6),
        (q) =>
          !isSt(q[0], q[1]) &&
          !nearFountainRim(q) &&
          !nearJumpSeal(q) &&
          !near1(q, this.BT) &&
          Math.hypot(q[0] - 3.5, q[1] - 3.5) >= 2.6 &&
          !(q[0] >= 4 && q[0] <= 5 && q[1] >= 4 && q[1] <= 5) &&
          pickedNodes.every((pn) => Math.hypot(q[0] - pn[0], q[1] - pn[1]) >= 1.8),
        (q) => !isSt(q[0], q[1]) && !nearFountainRim(q) && !nearJumpSeal(q) && Math.hypot(q[0] - 3.5, q[1] - 3.5) >= 2.1,
        (q) => !isSt(q[0], q[1]) && !nearFountainRim(q) && !nearJumpSeal(q),
        (q) => !nearFountainRim(q) && !nearJumpSeal(q) && q[0] !== 3 && q[1] !== 3
      );
      pickedNodes.push(c);
      return c;
    };
    const TR = [takeNode()];
    const RK = [takeNode()];
    const DT = [takeNode()];
    const WT = [takeNode()];

    this.trainingYard = buildTrainingYardPlatform(scene);
    this.grow(false);
    for (const [i, j] of [this.FT, this.BT, ...TR, ...RK, ...DT, ...WT]) {
      this.tile(i, j, false);
    }

    this.grid[`${this.FT[0]},${this.FT[1]}`] = 1;
    this.grid[`${this.BT[0]},${this.BT[1]}`] = 1;

    const fr = buildFountainAndRiver(scene, this.FX, this.FZ);
    this.fountainRiver = fr;
    this.frGroup = fr.group;
    this.crystalMesh = fr.crystal;
    this.crystalRing = fr.ring;
    this.qinggongPad = buildQinggongLaunchPad(scene);

    for (const c of TR) this.mkNode(c[0], c[1], 0);
    for (const c of RK) this.mkNode(c[0], c[1], 1);
    for (const c of DT) this.mkNode(c[0], c[1], 3);
    for (const c of WT) this.mkNode(c[0], c[1], 4);

    // Organize starter camp & training grounds in SE/East district cleanly outside the 3x3 Fountain Plaza
    const dc = (a1: [number, number], b1: [number, number]) => Math.hypot(a1[0] - b1[0], a1[1] - b1[1]);
    this.CP = takeBest(
      (c) => !isSt(c[0], c[1]) && !inPlaza(c) && !nearJumpSeal(c) && c[0] >= 4 && c[0] <= 5 && c[1] >= 4 && c[1] <= 5 && !near1(c, this.BT),
      (c) => !isSt(c[0], c[1]) && !inPlaza(c) && !nearJumpSeal(c) && c[0] >= 4 && c[1] >= 4 && !near1(c, this.BT),
      (c) => !isSt(c[0], c[1]) && !inPlaza(c) && !nearJumpSeal(c) && dc(c, [3.5, 3.5]) >= 1.0 && !near1(c, this.BT)
    );
    this.TG0 = takeBest(
      (c) => !isSt(c[0], c[1]) && !inPlaza(c) && !nearJumpSeal(c) && c[0] >= 4 && c[0] <= 5 && c[1] >= 4 && c[1] <= 5,
      (c) => !isSt(c[0], c[1]) && !inPlaza(c) && !nearJumpSeal(c) && c[0] >= 4 && c[1] >= 4,
      (c) => !isSt(c[0], c[1]) && !inPlaza(c) && !nearJumpSeal(c) && dc(c, this.CP) >= 1.0
    );
    this.TG1 = takeBest(
      (c) => !isSt(c[0], c[1]) && !inPlaza(c) && !nearJumpSeal(c) && c[0] >= 4 && c[0] <= 5 && c[1] >= 4 && c[1] <= 5,
      (c) => !isSt(c[0], c[1]) && !inPlaza(c) && !nearJumpSeal(c) && c[0] >= 4 && c[1] >= 4,
      (c) => !isSt(c[0], c[1]) && !inPlaza(c) && !nearJumpSeal(c) && dc(c, this.CP) >= 1.0 && dc(c, this.TG0) >= 1.0
    );

    this.flow();
    this.relocatePlazaConflicts();
    } finally {
      Math.random = this._origRandom;
    }
  }

  public isInFountainPlaza(i: number, j: number): boolean {
    return Math.abs(i - this.FT[0]) <= 1 && Math.abs(j - this.FT[1]) <= 1;
  }

  public isNearFountainPlaza(i: number, j: number, minDist = 2.2): boolean {
    return (
      this.isInFountainPlaza(i, j) ||
      Math.hypot(i - this.FT[0], j - this.FT[1]) < minDist ||
      (j === this.FT[1] && i <= this.FT[0])
    );
  }

  public isNearJumpPoint(i: number, j: number): boolean {
    const key = `${i},${j}`;
    if (this.padTileKey && key === this.padTileKey) return true;
    const x = i - 3.5;
    const z = j - 3.5;
    if (Math.hypot(x, z - this.southLeapZ) < 1.25) return true;
    if (this.land[key]?.isTrainZone && Math.hypot(x, z - this.arenaPadZ) < 1.25) return true;
    return false;
  }

  public rad(a: number): number {
    return [5.05, 6.05, 7.15, 8.25, 9.4][this.stage] * (1 + this.SH.reduce((s, q) => s + q[1] * Math.sin(q[0] * a + q[2]), 0));
  }

  public tile(i: number, j: number, up: boolean): void {
    const key = `${i},${j}`;
    const existing = this.land[key];
    if (existing) {
      if (!existing.isTrainZone) return;
      const idx = this.tl.indexOf(existing);
      if (idx >= 0) this.tl.splice(idx, 1);
      delete this.land[key];
    }
    const tc = this.tileInstancer.addTile(i, j, up);
    this.tl.push(tc);
    this.land[key] = tc;
    this.obcDirty = true;
  }

  private registerTrainTile(i: number, j: number): void {
    const key = `${i},${j}`;
    if (this.land[key]) return;
    const tc: TileCoord = { i, j, x: i - 3.5, z: j - 3.5, isTrainZone: true };
    this.tl.push(tc);
    this.land[key] = tc;
    this.obcDirty = true;
  }

  public setSectVisible(vis: boolean): void {
    if (this.sectIslandVisible === vis) return;
    this.sectIslandVisible = vis;
    this.coneGroup.visible = vis;
    this.spire.visible = vis;
    this.isletsGroup.visible = vis;
    this.frGroup.visible = vis;
    if (this.qinggongPad) this.qinggongPad.group.visible = vis;
    if (this.trainingYard) this.trainingYard.setVisible(vis);
    if (this.TV) this.TV.g.visible = vis;
    this.tileInstancer.setVisible(vis);
    for (const b of this.bl) {
      if (!b.dead) b.m.visible = vis;
    }
    for (const n of this.nodes) {
      n.m.visible = vis && n.hp > 0;
    }
    for (const o of this.gp) {
      o.m.visible = vis;
    }
    if (!vis) {
      for (const v of this.vs) {
        if (!v.hold) {
          v.m.visible = false;
          if (v.sc) v.sc.visible = false;
        }
      }
    } else {
      for (const v of this.vs) {
        if (!v.hold) {
          v.m.visible = true;
          if (v.sc) v.sc.visible = true;
        }
      }
    }
  }

  public grow(up: boolean): void {
    for (let i = -8; i < 16; i++) {
      for (let j = -8; j < 16; j++) {
        const x = i - 3.5;
        const z = j - 3.5;
        if (Math.hypot(x, z) <= this.rad(Math.atan2(z, x))) {
          this.tile(i, j, up);
        }
      }
    }
    let southMaxJ = 8;
    let northMinJ = 0;
    let foundNorth = false;
    for (const t of this.tl) {
      if (!t.isTrainZone && t.i >= 0 && t.i <= 7 && t.j > southMaxJ) {
        southMaxJ = t.j;
      }
      if (!t.isTrainZone && t.i >= 2 && t.i <= 5) {
        if (!foundNorth || t.j < northMinJ) {
          northMinJ = t.j;
          foundNorth = true;
        }
      }
    }
    this.northRimZ = (foundNorth ? northMinJ : -1) - 3.5;
    const newYardStartJ = southMaxJ + 2; // Guaranteed 1 full open sky row (southMaxJ + 1) between main rim & arena
    const newYardCenterZ = newYardStartJ + 2 - 3.5;
    const newSouthLeapZ = southMaxJ - 3.5 + 0.22;
    const newArenaPadZ = newYardCenterZ - 1.98;

    let hadOldYard = false;
    const oldVoidMidZ = this.yardStartJ - 4.5;
    const deltaJ = newYardStartJ - this.yardStartJ;
    for (let k = this.tl.length - 1; k >= 0; k--) {
      const t = this.tl[k];
      if (t.isTrainZone) {
        hadOldYard = true;
        this.tl.splice(k, 1);
        delete this.land[`${t.i},${t.j}`];
      }
    }
    if (hadOldYard && deltaJ !== 0) {
      for (const v of this.vs) {
        if (v.m.position.z >= oldVoidMidZ) v.m.position.z += deltaJ;
        if (v.tx != null && v.tz != null && v.tz >= oldVoidMidZ) v.tz += deltaJ;
        if (v.tr && v.tr.tz >= oldVoidMidZ) v.tr.tz += deltaJ;
        if (v.zt && v.zt.z >= oldVoidMidZ) v.zt.z += deltaJ;
      }
      if (this.masterPos && this.masterPos.z >= oldVoidMidZ) {
        this.masterPos.z += deltaJ;
      }
    }

    this.yardStartJ = newYardStartJ;
    this.yardCenterZ = newYardCenterZ;
    this.southLeapZ = newSouthLeapZ;
    this.arenaPadZ = newArenaPadZ;

    for (let i = 0; i <= 7; i++) {
      for (let j = this.yardStartJ; j <= this.yardStartJ + 4; j++) {
        this.registerTrainTile(i, j);
      }
    }
    this.trainingYard?.setPlacement(this.southLeapZ, this.yardCenterZ);
    this.obcDirty = true;
    if (up) {
      this.syncTrainingDummies(this.lastDummyTarget);
      this.syncQinggongPad();
    }
  }

  public onLand(x: number, z: number): TileCoord | undefined {
    return this.land[`${Math.round(x + 3.5)},${Math.round(z + 3.5)}`];
  }

  public hasBr(i: number, j: number): boolean {
    const g = this.grid[`${i},${j}`];
    return typeof g === 'object' && g !== null && g.t === 26;
  }

  public onRiver(x: number, z: number, pad = 0): boolean {
    if (Math.hypot(x - this.FX, z - this.FZ) < 0.46 + pad) return true;
    if (x > this.FX + 0.1 + pad || Math.abs(z - this.FZ) > 0.27 + pad) return false;
    const i = Math.round(x + 3.5);
    if (!this.land[`${i},${this.FT[1]}`]) return false;
    if (this.hasBr(i, this.FT[1]) && Math.abs(x - (i - 3.5)) < 0.38 - pad) return false;
    return true;
  }

  public flow(): void {
    const row = this.tl.filter((t) => t.j === this.FT[1] && t.x <= this.FX);
    const minTileX = row.length ? Math.min(...row.map((t) => t.x)) : this.FX - 1.5;
    const lipX = minTileX - 0.68;
    const streamStartX = this.FX - 0.56;
    this.fountainRiver.setSpan(streamStartX, lipX);
    for (const t of this.tl) {
      if (t.j === this.FT[1] && t.x <= this.FX) {
        this.strm[`${t.i},${t.j}`] = 1;
      }
    }
    this.syncQinggongPad();
    this.syncTileProps();
    this.obcDirty = true;
  }

  public getQinggongLaunchSpot(
    targetX = 18.2,
    targetZ = -2.6
  ): { tileI: number; tileJ: number; approachX: number; approachZ: number; launchX: number; launchZ: number; yaw: number } {
    const len = Math.hypot(targetX, targetZ) || 1;
    const dx = targetX / len;
    const dz = targetZ / len;
    let bestTile: TileCoord | null = null;
    let bestScore = -1e9;

    for (const t of this.tl) {
      const k = `${t.i},${t.j}`;
      if (t.isTrainZone || this.strm[k] || this.grid[k] || this.isInFountainPlaza(t.i, t.j)) continue;
      if (Math.hypot(t.x, t.z - this.southLeapZ) < 1.25) continue;
      if (!this.isWalkable(t.x, t.z, 0.14)) continue;
      const along = t.x * dx + t.z * dz;
      const perp = Math.abs(t.x * -dz + t.z * dx);
      if (along < 1.5 || perp > 2.2) continue;
      const sc = along - perp * 0.72;
      if (sc > bestScore) {
        bestScore = sc;
        bestTile = t;
      }
    }

    if (!bestTile) {
      const rimAng = Math.atan2(targetZ, targetX);
      const rimR = Math.max(3.6, this.rad(rimAng) - 0.62);
      const safe = this.nearestWalkable(Math.cos(rimAng) * rimR, Math.sin(rimAng) * rimR, 0.14) || this.spot();
      const ti = Math.round(safe.x + 3.5);
      const tj = Math.round(safe.z + 3.5);
      return {
        tileI: ti,
        tileJ: tj,
        approachX: safe.x,
        approachZ: safe.z,
        launchX: safe.x,
        launchZ: safe.z,
        yaw: Math.atan2(targetX - safe.x, targetZ - safe.z),
      };
    }

    const ax = bestTile.x + dx * 0.08;
    const az = bestTile.z + dz * 0.08;
    const lx = bestTile.x + dx * 0.22;
    const lz = bestTile.z + dz * 0.22;
    const approach = this.isWalkable(ax, az, 0.12) ? { x: ax, z: az } : { x: bestTile.x, z: bestTile.z };
    return {
      tileI: bestTile.i,
      tileJ: bestTile.j,
      approachX: approach.x,
      approachZ: approach.z,
      launchX: lx,
      launchZ: lz,
      yaw: Math.atan2(targetX - lx, targetZ - lz),
    };
  }

  public syncQinggongPad(targetX = 18.2, targetZ = -2.6): void {
    const spot = this.getQinggongLaunchSpot(targetX, targetZ);
    this.padTileKey = `${spot.tileI},${spot.tileJ}`;
    this.qinggongLaunchX = spot.launchX;
    this.qinggongLaunchZ = spot.launchZ;
    if (this.qinggongPad) {
      this.qinggongPad.setPose(spot.launchX, spot.launchZ, spot.yaw);
    }
  }

  public syncTileProps(): void {
    for (const t of this.tl) {
      if (!t.props) continue;
      const k = `${t.i},${t.j}`;
      const blocked =
        !!this.strm[k] ||
        !!this.grid[k] ||
        k === this.padTileKey ||
        this.isNearJumpPoint(t.i, t.j) ||
        this.isInFountainPlaza(t.i, t.j) ||
        Math.hypot(t.x - this.FX, t.z - this.FZ) < 1.85 ||
        Math.hypot(t.x - this.BX, t.z - this.BZ) < 1.25;
      t.props.visible = !blocked;
    }
  }

  public keep(p: THREE.Vector3, m = 0.16, ignoreRiver = false): void {
    const pa = p as THREE.Vector3 & { ghost?: number; ghostVoidLeap?: number };
    if ((pa.ghost || 0) > 0 && pa.ghostVoidLeap) {
      return;
    }
    let ti = Math.round(p.x + 3.5);
    let tj = Math.round(p.z + 3.5);
    if (!this.land[`${ti},${tj}`]) {
      let b: TileCoord | null = null;
      let bd = 1e9;
      for (const q of this.tl) {
        const d = Math.hypot(q.x - p.x, q.z - p.z);
        if (d < bd) {
          bd = d;
          b = q;
        }
      }
      if (!b) return;
      p.x = b.x + Math.max(-0.49, Math.min(0.49, p.x - b.x));
      p.z = b.z + Math.max(-0.49, Math.min(0.49, p.z - b.z));
      ti = b.i;
      tj = b.j;
    }
    const cx = ti - 3.5;
    const cz = tj - 3.5;
    const L = 0.5 - m;
    const has = (a: number, c: number) => this.land[`${ti + a},${tj + c}`];
    let dx = p.x - cx;
    let dz = p.z - cz;
    if (dx > L && !has(1, 0)) dx = L;
    if (dx < -L && !has(-1, 0)) dx = -L;
    if (dz > L && !has(0, 1)) dz = L;
    if (dz < -L && !has(0, -1)) dz = -L;
    for (const [a, c] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      if (!has(a, c) && has(a, 0) && has(0, c) && dx * a > L && dz * c > L) {
        if (dx * a < dz * c) dx = a * L;
        else dz = c * L;
      }
    }
    p.x = cx + dx;
    p.z = cz + dz;
    if (!ignoreRiver && this.onRiver(p.x, p.z)) {
      const up = this.FZ - 0.34;
      const dn = this.FZ + 0.34;
      const uOk = !!this.onLand(p.x, up) && !this.onRiver(p.x, up);
      const dOk = !!this.onLand(p.x, dn) && !this.onRiver(p.x, dn);
      if (uOk && (!dOk || Math.abs(p.z - up) <= Math.abs(p.z - dn))) p.z = up;
      else if (dOk) p.z = dn;
      else {
        const safe = this.nearestWalkable(p.x, p.z, Math.max(0.12, m));
        if (safe) {
          p.x = safe.x;
          p.z = safe.z;
        } else if (this.onLand(this.FX + 0.65, this.FZ) && !this.onRiver(this.FX + 0.65, this.FZ)) {
          p.x = this.FX + 0.65;
          p.z = this.FZ;
        }
      }
    }
  }

  public isWalkable(x: number, z: number, ra = 0.14, ignorePos?: { x: number; z: number }): boolean {
    const ti = Math.round(x + 3.5);
    const tj = Math.round(z + 3.5);
    if (!this.land[`${ti},${tj}`]) return false;
    const L = 0.34;
    const dx = x - (ti - 3.5);
    const dz = z - (tj - 3.5);
    if (dx > L && !this.land[`${ti + 1},${tj}`]) return false;
    if (dx < -L && !this.land[`${ti - 1},${tj}`]) return false;
    if (dz > L && !this.land[`${ti},${tj + 1}`]) return false;
    if (dz < -L && !this.land[`${ti},${tj - 1}`]) return false;
    for (const [a, c] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      if (!this.land[`${ti + a},${tj + c}`] && this.land[`${ti + a},${tj}`] && this.land[`${ti},${tj + c}`]) {
        if (dx * a > L && dz * c > L) return false;
      }
    }
    if (this.onRiver(x, z, ra + 0.03)) return false;
    const OB = this.queryObsNear(x, z);
    for (let i = 0; i < OB.length; i++) {
      const o = OB[i];
      const pad =
        ignorePos && Math.hypot(o[0] - ignorePos.x, o[1] - ignorePos.z) < 0.2 ? 0.04 : ra + 0.02;
      if (Math.abs(x - o[0]) < o[2] + pad && Math.abs(z - o[1]) < o[3] + pad) {
        return false;
      }
    }
    return true;
  }

  public isBlockedAt(x: number, z: number, ra = 0.12, ignoreBox?: { x: number; z: number } | null): boolean {
    if (!this.onLand(x, z)) return true;
    if (this.onRiver(x, z, ra * 0.45)) return true;
    const OB = this.queryObsNear(x, z);
    for (let i = 0; i < OB.length; i++) {
      const o = OB[i];
      if (ignoreBox && Math.hypot(o[0] - ignoreBox.x, o[1] - ignoreBox.z) < 0.25) continue;
      if (Math.abs(x - o[0]) < o[2] + ra && Math.abs(z - o[1]) < o[3] + ra) {
        return true;
      }
    }
    return false;
  }

  public nearestWalkable(x: number, z: number, ra = 0.12): { x: number; z: number } | null {
    if (this.isWalkable(x, z, ra)) return { x, z };
    for (let ring = 1; ring <= 6; ring++) {
      const r = ring * 0.32;
      const steps = ring <= 2 ? 12 : 16;
      for (let k = 0; k < steps; k++) {
        const a = (k / steps) * Math.PI * 2;
        const cx = x + Math.sin(a) * r;
        const cz = z + Math.cos(a) * r;
        if (this.isWalkable(cx, cz, ra)) return { x: cx, z: cz };
      }
    }
    return null;
  }

  private isSpotOccupied(sx: number, sz: number, owner?: VillagerEntity, minDist = 0.36): boolean {
    if (this.masterPos && Math.hypot(sx - this.masterPos.x, sz - this.masterPos.z) < Math.max(0.36, minDist)) return true;
    for (const u of this.vs) {
      if (u === owner || u.hold) continue;
      if (Math.hypot(sx - u.m.position.x, sz - u.m.position.z) < minDist) return true;
      if ((u.tx || u.tz) && Math.hypot(sx - u.tx, sz - u.tz) < minDist) return true;
      if (u.task?.q && Math.hypot(sx - u.task.q.x, sz - u.task.q.z) < minDist) return true;
      if (u.br && Math.hypot(sx - u.br.x, sz - u.br.z) < minDist) return true;
      if (u.pk && Math.hypot(sx - u.pk.x, sz - u.pk.z) < minDist) return true;
      if (u.tr && Math.hypot(sx - u.tr.tx, sz - u.tr.tz) < minDist) return true;
      if (u.zt && Math.hypot(sx - u.zt.x, sz - u.zt.z) < minDist) return true;
      const dst = u.sx?.rt?.dst;
      if (dst && Math.hypot(sx - dst.x, sz - dst.z) < minDist) return true;
    }
    return false;
  }

  private nearestPeerDist(sx: number, sz: number, owner?: VillagerEntity): number {
    let minD = this.masterPos ? Math.hypot(sx - this.masterPos.x, sz - this.masterPos.z) : 1e9;
    for (const u of this.vs) {
      if (u === owner || u.hold) continue;
      minD = Math.min(minD, Math.hypot(sx - u.m.position.x, sz - u.m.position.z));
      if (u.tx || u.tz) minD = Math.min(minD, Math.hypot(sx - u.tx, sz - u.tz));
      if (u.task?.q) minD = Math.min(minD, Math.hypot(sx - u.task.q.x, sz - u.task.q.z));
      if (u.br) minD = Math.min(minD, Math.hypot(sx - u.br.x, sz - u.br.z));
      if (u.pk) minD = Math.min(minD, Math.hypot(sx - u.pk.x, sz - u.pk.z));
      if (u.tr) minD = Math.min(minD, Math.hypot(sx - u.tr.tx, sz - u.tr.tz));
      const dst = u.sx?.rt?.dst;
      if (dst) minD = Math.min(minD, Math.hypot(sx - dst.x, sz - dst.z));
    }
    return minD;
  }

  public spot(): { x: number; z: number } {
    const f = this.tl.filter((t) => !t.isTrainZone && !this.grid[`${t.i},${t.j}`] && !this.strm[`${t.i},${t.j}`]);
    const pool = f.length ? f : this.tl.filter((t) => !t.isTrainZone);
    let best = { x: pool[0].x, z: pool[0].z };
    let bestSpace = -1;
    for (let k = 0; k < 14; k++) {
      const t = pick(pool);
      const sx = t.x + rnd(-0.22, 0.22);
      const sz = t.z + rnd(-0.22, 0.22);
      if (!this.isWalkable(sx, sz, 0.14)) continue;
      if (this.ceremonyZone && Math.hypot(sx - this.ceremonyZone.x, sz - this.ceremonyZone.z) < this.ceremonyZone.r + 0.15) continue;
      if (!this.isSpotOccupied(sx, sz, undefined, 0.42)) return { x: sx, z: sz };
      const sp = this.nearestPeerDist(sx, sz);
      if (sp > bestSpace) {
        bestSpace = sp;
        best = { x: sx, z: sz };
      }
    }
    if (bestSpace >= 0) return best;
    for (const t of pool) {
      if (
        this.isWalkable(t.x, t.z, 0.14) &&
        (!this.ceremonyZone || Math.hypot(t.x - this.ceremonyZone.x, t.z - this.ceremonyZone.z) >= this.ceremonyZone.r)
      ) {
        return { x: t.x, z: t.z };
      }
    }
    return best;
  }

  public getBuildingFrontYaw(
    x: number,
    z: number,
    b?: BuildingEntry | { x: number; z: number } | null
  ): number | null {
    if (b && 't' in b) {
      if (b.t === 26 || b.t === 12) return null;
      return b.t === 44 ? 0 : (b.in?.rotation.y ?? this.faceAngle(b.i, b.j));
    }
    const foundB = this.bl.find((it) => !it.dead && it.t !== 26 && it.t !== 12 && Math.hypot(it.x - x, it.z - z) < 0.25);
    if (foundB) {
      return foundB.t === 44 ? 0 : (foundB.in?.rotation.y ?? this.faceAngle(foundB.i, foundB.j));
    }
    if (this.TV && typeof this.TV === 'object' && Math.hypot(this.TV.x - x, this.TV.z - z) < 0.25) {
      return this.TV.g.rotation.y;
    }
    if (Math.hypot(x - this.BX, z - this.BZ) < 0.25) {
      return this.faceAngle(this.BT[0], this.BT[1]);
    }
    if (this.job && this.job.t !== -10 && Math.hypot(x - this.job.x, z - this.job.z) < 0.25) {
      const ti = Math.round(this.job.x + 3.5);
      const tj = Math.round(this.job.z + 3.5);
      return this.job.t === 44 ? 0 : this.faceAngle(ti, tj);
    }
    if (Math.hypot(x - this.FX, z - this.FZ) >= 0.4) {
      const ti = Math.round(x + 3.5);
      const tj = Math.round(z + 3.5);
      if (this.grid[`${ti},${tj}`] === 1) {
        return this.faceAngle(ti, tj);
      }
    }
    return null;
  }

  public buildingFrontSpot(
    x: number,
    z: number,
    p: { x: number; z: number },
    off: number,
    owner?: VillagerEntity,
    b?: BuildingEntry | { x: number; z: number } | null
  ): { x: number; z: number } {
    const yaw = this.getBuildingFrontYaw(x, z, b);
    if (yaw == null) {
      return this.sideSpot(x, z, p, off, owner);
    }
    const isTaken = (sx: number, sz: number): boolean => this.isSpotOccupied(sx, sz, owner, 0.26);
    const okSpot = (sx: number, sz: number): boolean =>
      this.isWalkable(sx, sz, 0.12, { x, z }) && !this.isBlockedAt(sx, sz, 0.12);
    const OB = this.queryObsNear(x, z);
    let minFrontR = off;
    for (let i = 0; i < OB.length; i++) {
      const o = OB[i];
      if (Math.hypot(o[0] - x, o[1] - z) < 0.22) {
        minFrontR = Math.max(minFrontR, Math.max(o[2], o[3]) + 0.13);
      }
    }
    if (Math.hypot(x - this.BX, z - this.BZ) < 0.25) {
      minFrontR = Math.max(minFrontR, 0.82);
    }

    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    const lx = Math.cos(yaw);
    const lz = -Math.sin(yaw);

    // 1) Row 1: directly in front of the building at close range, neat center-first lineup
    const row1Laterals = [0, -0.28, 0.28];
    let bestFallback: { x: number; z: number } | null = null;
    let bestFallbackClear = -1;

    for (const lat of row1Laterals) {
      const sx = x + fx * minFrontR + lx * lat;
      const sz = z + fz * minFrontR + lz * lat;
      if (!okSpot(sx, sz)) continue;
      if (!isTaken(sx, sz)) return { x: sx, z: sz };
      const clr = this.nearestPeerDist(sx, sz, owner);
      if (clr > bestFallbackClear) {
        bestFallbackClear = clr;
        bestFallback = { x: sx, z: sz };
      }
    }

    // 2) Row 2: second tidy front row slightly behind Row 1 if Row 1 is full
    const row2Dist = minFrontR + 0.21;
    const row2Laterals = [0, -0.24, 0.24, -0.44, 0.44];
    for (const lat of row2Laterals) {
      const sx = x + fx * row2Dist + lx * lat;
      const sz = z + fz * row2Dist + lz * lat;
      if (!okSpot(sx, sz)) continue;
      if (!isTaken(sx, sz)) return { x: sx, z: sz };
      const clr = this.nearestPeerDist(sx, sz, owner);
      if (clr > bestFallbackClear) {
        bestFallbackClear = clr;
        bestFallback = { x: sx, z: sz };
      }
    }

    // 3) Front hemisphere arc if straight-front tiles are blocked
    const arcAngles = [0.65, -0.65, 1.0, -1.0, 1.32, -1.32];
    for (const rOff of [minFrontR + 0.04, minFrontR + 0.22]) {
      for (const da of arcAngles) {
        const ang = yaw + da;
        const sx = x + Math.sin(ang) * rOff;
        const sz = z + Math.cos(ang) * rOff;
        if (!okSpot(sx, sz)) continue;
        if (!isTaken(sx, sz)) return { x: sx, z: sz };
        const clr = this.nearestPeerDist(sx, sz, owner);
        if (clr > bestFallbackClear) {
          bestFallbackClear = clr;
          bestFallback = { x: sx, z: sz };
        }
      }
    }

    if (bestFallback) return bestFallback;
    return this.sideSpot(x, z, p, minFrontR, owner);
  }

  public sideSpot(
    x: number,
    z: number,
    p: { x: number; z: number },
    off: number,
    owner?: VillagerEntity
  ): { x: number; z: number } {
    const isTaken = (sx: number, sz: number): boolean => this.isSpotOccupied(sx, sz, owner, 0.28);
    const okSpot = (sx: number, sz: number): boolean =>
      this.isWalkable(sx, sz, 0.12, { x, z }) && !this.isBlockedAt(sx, sz, 0.12);
    const OB = this.queryObsNear(x, z);
    let minTargetR = off;
    for (let i = 0; i < OB.length; i++) {
      const o = OB[i];
      if (Math.hypot(o[0] - x, o[1] - z) < 0.2) {
        minTargetR = Math.max(minTargetR, Math.max(o[2], o[3]) + 0.14);
      }
    }

    let best: { x: number; z: number } | null = null;
    let bestClearance = -1;
    let bestFree: { x: number; z: number } | null = null;
    let bdFree = 1e9;
    const i0 = Math.round(x + 3.5);
    const j0 = Math.round(z + 3.5);
    const ownerIdx = owner ? Math.max(0, this.vs.indexOf(owner)) : 0;

    for (const [a, c] of N4) {
      const i = i0 + a;
      const j = j0 + c;
      const k = `${i},${j}`;
      if (!this.land[k] || this.grid[k] || this.strm[k]) continue;
      const sx = x + a * minTargetR;
      const sz = z + c * minTargetR;
      if (!okSpot(sx, sz)) continue;
      const d = Math.hypot(sx - p.x, sz - p.z);
      if (!isTaken(sx, sz) && d < bdFree) {
        bdFree = d;
        bestFree = { x: sx, z: sz };
      }
      const clr = this.nearestPeerDist(sx, sz, owner);
      if (clr > bestClearance) {
        bestClearance = clr;
        best = { x: sx, z: sz };
      }
    }
    if (bestFree) return bestFree;

    // Try 3 radial rings around target so multiple workers/disciples stand side-by-side in genuinely walkable & unblocked spots
    for (let ring = 0; ring < 3; ring++) {
      const rOff = minTargetR + ring * 0.16;
      const slots = ring === 0 ? 8 : 12;
      const angShift = (ownerIdx % slots) * ((Math.PI * 2) / slots);
      for (let k = 0; k < slots; k++) {
        const ang = (k / slots) * Math.PI * 2 + angShift + (ring % 2 ? Math.PI / slots : 0);
        const sx = x + Math.sin(ang) * rOff;
        const sz = z + Math.cos(ang) * rOff;
        if (!okSpot(sx, sz)) continue;
        const d = Math.hypot(sx - p.x, sz - p.z);
        if (!isTaken(sx, sz) && d < bdFree) {
          bdFree = d;
          bestFree = { x: sx, z: sz };
        }
        const clr = this.nearestPeerDist(sx, sz, owner);
        if (clr > bestClearance) {
          bestClearance = clr;
          best = { x: sx, z: sz };
        }
      }
      if (bestFree) return bestFree;
    }

    if (best) return best;
    const fx = x + (x > 0 ? -minTargetR : minTargetR);
    const fz = z;
    return okSpot(fx, fz) ? { x: fx, z: fz } : this.nearestWalkable(x, z, 0.12) || this.spot();
  }

  public edgeSpot(): { x: number; z: number; a: number } | null {
    const c: { x: number; z: number; a: number }[] = [];
    for (const q of this.tl) {
      const k = `${q.i},${q.j}`;
      if (q.isTrainZone || this.grid[k] || this.strm[k]) continue;
      for (const [a, b] of N4) {
        if (!this.land[`${q.i + a},${q.j + b}`]) {
          c.push({ x: q.x + a * 0.2, z: q.z + b * 0.2, a: Math.atan2(a, b) });
        }
      }
    }
    return c.length ? pick(c) : null;
  }

  public nearSpot(x: number, z: number): { x: number; z: number } {
    let b: { x: number; z: number } | null = null;
    let bd = 1e9;
    for (let k = 0; k < 6; k++) {
      const c = this.spot();
      const d = Math.hypot(c.x - x, c.z - z) + rnd(0, 1.2);
      if (d < bd) {
        bd = d;
        b = c;
      }
    }
    return b || { x, z };
  }

  public pickNL(a: TileCoord[]): number {
    const outer: number[] = [];
    const block: number[] = [];
    const nonAxis: number[] = [];
    a.forEach((t, k) => {
      if (!this.street(t.i, t.j)) {
        block.push(k);
        if (Math.hypot(t.x, t.z) >= 2.6) outer.push(k);
      } else if (t.i !== 3 && t.j !== 3) {
        nonAxis.push(k);
      }
    });
    const pool = outer.length ? outer : block.length ? block : nonAxis;
    return pool.length ? pool[(Math.random() * pool.length) | 0] : (Math.random() * a.length) | 0;
  }

  public mkNode(i: number, j: number, t: number): void {
    if (this.isNearFountainPlaza(i, j) || this.strm[`${i},${j}`] || this.isNearJumpPoint(i, j)) {
      const safe = this.tl
        .filter(
          (tl) =>
            !tl.isTrainZone &&
            !this.isNearFountainPlaza(tl.i, tl.j) &&
            !this.isNearJumpPoint(tl.i, tl.j) &&
            !this.strm[`${tl.i},${tl.j}`] &&
            !this.grid[`${tl.i},${tl.j}`] &&
            !this.street(tl.i, tl.j)
        )
        .sort(
          (a, b) =>
            Math.hypot(a.i - i, a.j - j) - Math.hypot(b.i - i, b.j - j)
        );
      if (!safe.length) return;
      i = safe[0].i;
      j = safe[0].j;
    }
    const x = i - 3.5;
    const z = j - 3.5;
    this.grid[`${i},${j}`] = 1;
    const g = buildResourceNode(t);
    g.position.set(x, 0, z);
    this.scene.add(g);
    this.nodes.push({ x, z, t, m: g, hp: 3, re: 0, hit: 0, fa: Math.random() * 6.28 });
    this.relocatePilesNear(x, z);
    this.syncTileProps();
  }

  private nodeVis(n: ResourceNode): void {
    const m = n.m;
    const k = Math.max(0, n.hp) / 3;
    const fa = n.fa || 0;
    const factory = m.userData?.factory as
      | { stockGrp: THREE.Group; wheel?: THREE.Group }
      | undefined;

    if (factory) {
      m.visible = true;
      m.scale.set(1, 1, 1);
      if (n.hp > 0) {
        const wob =
          n.hit > 0
            ? Math.sin(n.hit * 40) * n.hit * (n.t === 0 ? 0.14 : n.t === 1 ? 0.12 : n.t === 3 ? 0.1 : 0.06)
            : 0;
        m.rotation.set(0, fa, wob);
        factory.stockGrp.visible = true;
        const sk = 0.42 + 0.58 * k;
        factory.stockGrp.scale.set(sk, sk, sk);
      } else {
        m.rotation.set(0, fa, 0);
        const rt = n.rt || 14;
        const rg = Math.max(0, Math.min(1, 1 - n.re / rt));
        if (rg > 0.08) {
          factory.stockGrp.visible = true;
          const s = 0.22 + 0.78 * rg;
          factory.stockGrp.scale.set(s, s, s);
        } else {
          factory.stockGrp.visible = false;
        }
      }
      return;
    }

    if (n.hp > 0) {
      m.scale.set(0.55 + 0.45 * k, 0.35 + 0.65 * k, 0.55 + 0.45 * k);
      m.visible = true;
      m.rotation.set(0, fa, Math.sin(n.hit * 36) * n.hit * 0.16);
      return;
    }
    const rt = n.rt || 40;
    const el = Math.max(0, rt - n.re);
    const rg = Math.max(0, Math.min(1, 1 - n.re / 14));
    const f = Math.min(1, el / 0.35);
    if (f < 1) {
      const s = Math.max(0.001, 1 - f);
      m.visible = true;
      m.scale.set(0.55 * s, 0.35 * s, 0.55 * s);
    } else if (rg > 0) {
      const s = 0.2 + 0.35 * rg;
      m.visible = true;
      m.scale.set(s, s * 0.7, s);
    } else {
      m.visible = false;
    }
    m.rotation.set(0, fa, 0);
  }

  public depot(from?: { x: number; z: number }, owner?: VillagerEntity): { x: number; z: number } | null {
    const depots = this.bl.filter((b) => b.t === 4 && !b.dead);
    if (!depots.length) return null;
    if (depots.length === 1 || !from) return { x: depots[0].x, z: depots[0].z };
    const busyAt = (b: BuildingEntry) =>
      this.vs.reduce((cnt, u) => {
        if (u === owner || u.hold) return cnt;
        if (u.task?.drop && u.task.q && Math.hypot(u.task.q.x - b.x, u.task.q.z - b.z) < 1.25) return cnt + 1;
        return cnt;
      }, 0);
    const chosen = depots.slice().sort((a, b) => {
      const scoreA = busyAt(a) * 3.5 + Math.hypot(a.x - from.x, a.z - from.z);
      const scoreB = busyAt(b) * 3.5 + Math.hypot(b.x - from.x, b.z - from.z);
      return scoreA - scoreB;
    })[0];
    return { x: chosen.x, z: chosen.z };
  }

  public clearPiles(): void {
    for (const o of this.gp) {
      if (this.sectIslandVisible) this.fx.burst(o.x, 0.3, o.z, 0xffe08a, 4, 0.8, 0.05);
      this.scene.remove(o.m);
    }
    this.gp.length = 0;
    this.OBC = [];
    this.obsGrid.clear();
  }

  public isCleanPileSpot(x: number, z: number, ignoreType?: number): boolean {
    if (this.onRiver(x, z, 0.28)) return false;
    const pad = 0.26;
    for (const [ox, oz] of [
      [0, 0],
      [-pad, -pad],
      [pad, -pad],
      [-pad, pad],
      [pad, pad],
    ]) {
      const ci = Math.round(x + ox + 3.5);
      const cj = Math.round(z + oz + 3.5);
      const ck = `${ci},${cj}`;
      if (
        !this.land[ck] ||
        this.street(ci, cj) ||
        this.strm[ck] ||
        this.grid[ck] ||
        this.isInFountainPlaza(ci, cj) ||
        this.isNearJumpPoint(ci, cj)
      ) {
        return false;
      }
    }
    if (Math.hypot(x - this.BX, z - this.BZ) < 0.85) return false;
    if (Math.hypot(x - this.FX, z - this.FZ) < 2.15) return false;
    if (Math.hypot(x, z - this.southLeapZ) < 1.15) return false;
    if (this.TV && typeof this.TV === 'object' && Math.hypot(x - this.TV.x, z - this.TV.z) < 0.72) return false;
    if (this.job && Math.hypot(x - this.job.x, z - this.job.z) < 0.72) return false;
    for (const b of this.bl) {
      if (b.t !== 26 && !b.dead && Math.hypot(x - b.x, z - b.z) < 0.72) return false;
    }
    for (const n of this.nodes) {
      if (n.m.visible && Math.hypot(x - n.x, z - n.z) < 0.56) return false;
    }
    for (const o of this.gp) {
      if (o.t !== ignoreType && Math.hypot(x - o.x, z - o.z) < 0.48) return false;
    }
    return true;
  }

  private relocatePilesNear(x: number, z: number): void {
    let moved = false;
    for (const o of this.gp) {
      if (Math.hypot(o.x - x, o.z - z) < 0.68 || !this.isCleanPileSpot(o.x, o.z, o.t)) {
        const next = this.campPileSpot(o.t);
        o.x = next.x;
        o.z = next.z;
        o.m.position.set(next.x, 0, next.z);
        moved = true;
      }
    }
    if (moved) {
      this.OBC = [];
      this.obsGrid.clear();
    }
  }

  public campPileSpot(t: number, from?: THREE.Vector3): { x: number; z: number } {
    const existing = this.gp.find((o) => o.t === t && this.isCleanPileSpot(o.x, o.z, t));
    if (existing) return { x: existing.x, z: existing.z };

    const grassTiles = this.tl
      .filter(
        (tl) =>
          !tl.isTrainZone &&
          !this.street(tl.i, tl.j) &&
          !this.grid[`${tl.i},${tl.j}`] &&
          !this.strm[`${tl.i},${tl.j}`] &&
          !this.isNearFountainPlaza(tl.i, tl.j, 2.15) &&
          !this.isNearJumpPoint(tl.i, tl.j)
      )
      .sort((a, b) => Math.hypot(a.x - this.BX, a.z - this.BZ) - Math.hypot(b.x - this.BX, b.z - this.BZ));

    // Prefer dedicated clean non-street grass tiles first, then clean corners inside nearby grass tiles
    for (const tl of grassTiles) {
      if (this.isCleanPileSpot(tl.x, tl.z, t)) return { x: tl.x, z: tl.z };
    }
    const subOffsets: [number, number][] = [
      [-0.18, -0.16],
      [0.18, -0.16],
      [-0.18, 0.16],
      [0.18, 0.16],
    ];
    for (const tl of grassTiles) {
      for (const [ox, oz] of subOffsets) {
        const px = tl.x + ox;
        const pz = tl.z + oz;
        if (this.isCleanPileSpot(px, pz, t)) return { x: px, z: pz };
      }
    }
    // Safe non-fountain fallback across all free non-river tiles before ever touching sideSpot
    const anyFree = this.tl
      .filter(
        (tl) =>
          !tl.isTrainZone &&
          !this.grid[`${tl.i},${tl.j}`] &&
          !this.strm[`${tl.i},${tl.j}`] &&
          !this.isNearFountainPlaza(tl.i, tl.j, 2.15) &&
          !this.isNearJumpPoint(tl.i, tl.j)
      )
      .sort((a, b) => Math.hypot(a.x - this.BX, a.z - this.BZ) - Math.hypot(b.x - this.BX, b.z - this.BZ));
    for (const tl of anyFree) {
      if (!this.onRiver(tl.x, tl.z, 0.24) && Math.hypot(tl.x - this.FX, tl.z - this.FZ) >= 2.15) {
        return { x: tl.x, z: tl.z };
      }
    }
    const fb = this.sideSpot(this.BX, this.BZ, from || { x: this.BX, z: this.BZ + 1 }, 0.92);
    if (!this.onRiver(fb.x, fb.z, 0.24) && Math.hypot(fb.x - this.FX, fb.z - this.FZ) >= 2.15) {
      return fb;
    }
    return anyFree[0] ? { x: anyFree[0].x, z: anyFree[0].z } : fb;
  }

  public groundPile(t: number, x: number, z: number): void {
    if (!this.isCleanPileSpot(x, z, t)) {
      const clean = this.campPileSpot(t);
      x = clean.x;
      z = clean.z;
    }
    if (this.onRiver(x, z, 0.2) || Math.hypot(x - this.FX, z - this.FZ) < 2.15) {
      return;
    }
    let g = this.gp.find((o) => o.t === t && Math.hypot(o.x - x, o.z - z) < 0.85);
    if (!g) {
      if (this.gp.length >= 18) {
        const o = this.gp.shift();
        if (o) this.scene.remove(o.m);
      }
      const m = buildResourcePileMesh(t);
      m.position.set(x, 0, z);
      m.rotation.y = t === 0 ? 0.25 : rnd(0, Math.PI * 2);
      this.scene.add(m);
      g = { t, x, z, n: 0, m };
      this.gp.push(g);
      this.OBC = [];
      this.obsGrid.clear();
    }
    g.n = Math.min(12, g.n + 1);
    const layers = (g.m.userData.layers as THREE.Object3D[] | undefined) || [];
    if (layers.length > 0) {
      const shownCount = Math.max(1, Math.min(layers.length, Math.ceil((g.n / 6) * layers.length)));
      for (let i = 0; i < layers.length; i++) {
        layers[i].visible = i < shownCount;
      }
    }
    const sc = 0.86 + Math.min(6, g.n) * 0.055;
    g.m.scale.setScalar(sc);
  }

  public setB(b: BuildingEntry, playSound = true): void {
    if (b.in) b.m.remove(b.in);
    if (b.bar) b.m.remove(b.bar);
    b.in = buildBuildingMesh(b.t, b.l, b.houseLn ?? -1);
    b.m.add(b.in);
    this.face(b);
    b.mh = b.hp = 120 * Math.min(b.l, 10) * (1 + this.wave * 0.08);
    b.bar = mkMesh(
      gBox(0.7, 0.07, 0.07),
      0x66ff66,
      0,
      b.t === 2 ? [0.85, 1.05, 1.25, 2.35][b.l - 1] : b.t >= 15 && b.t <= 20 ? 1.2 + 0.1 * b.l : 1,
      0,
      b.m,
      0x228822
    );
    b.bar.visible = false;
    b.pop = 0;
    if (playSound) this.cb.sfxBuild();
  }

  public addB(
    i: number,
    j: number,
    t: number,
    l: number,
    playSound = true,
    houseOpts?: { houseLn?: number; ownerName?: string }
  ): BuildingEntry | null {
    const key = `${i},${j}`;
    if (this.grid[key]) return null;
    if (t === 4) this.clearPiles();
    const b: BuildingEntry = {
      i,
      j,
      t,
      l,
      x: i - 3.5,
      z: j - 3.5,
      m: new THREE.Group(),
      mh: 120,
      hp: 120,
      pop: 0,
      ...(houseOpts?.houseLn != null ? { houseLn: houseOpts.houseLn } : {}),
      ...(houseOpts?.ownerName ? { ownerName: houseOpts.ownerName } : {}),
    };
    b.m.position.set(b.x, 0, b.z);
    this.scene.add(b.m);
    this.setB(b, playSound);
    this.bl.push(b);
    this.grid[key] = b;
    this.obcDirty = true;
    if (t !== 4) this.relocatePilesNear(b.x, b.z);
    this.syncTileProps();
    for (const o of this.bl) {
      if (o !== b && Math.abs(o.i - i) + Math.abs(o.j - j) === 1) this.face(o);
    }
    return b;
  }

  public addDiscipleHouse(
    i: number,
    j: number,
    ln: number,
    ownerName: string,
    playSound = true,
    lv = 1
  ): BuildingEntry | null {
    const key = `${i},${j}`;
    if (this.grid[key] === 1) {
      delete this.grid[key];
    }
    return this.addB(i, j, 46, Math.max(1, Math.min(5, lv)), playSound, { houseLn: ln, ownerName });
  }

  public upgradeDiscipleHouse(
    i: number,
    j: number,
    newLv: number,
    ln?: number,
    ownerName?: string
  ): BuildingEntry | null {
    const b = this.bl.find((x) => x.t === 46 && !x.dead && x.i === i && x.j === j);
    if (!b) return null;
    b.l = Math.max(1, Math.min(5, newLv));
    if (ln != null) b.houseLn = ln;
    if (ownerName) b.ownerName = ownerName;
    this.setB(b, true);
    return b;
  }

  public updateDiscipleHouseLineage(i: number, j: number, newLn: number, ownerName?: string): BuildingEntry | null {
    const b = this.bl.find((x) => x.t === 46 && !x.dead && x.i === i && x.j === j);
    if (!b) return null;
    b.houseLn = newLn;
    if (ownerName) b.ownerName = ownerName;
    this.setB(b, false);
    return b;
  }

  public removeDiscipleHouse(i: number, j: number): void {
    const idx = this.bl.findIndex((x) => x.t === 46 && x.i === i && x.j === j);
    if (idx < 0) return;
    const b = this.bl[idx];
    if (b.m.parent) this.scene.remove(b.m);
    this.bl.splice(idx, 1);
    this.obcDirty = true;
    const key = `${i},${j}`;
    if (this.grid[key] === b) {
      delete this.grid[key];
    }
    this.syncTileProps();
  }

  public spawnPersonalScaffold(i: number, j: number): THREE.Group {
    return this.fx.scaffold(i - 3.5, j - 3.5);
  }

  public removePersonalScaffold(v: VillagerEntity): void {
    if (v.hSc) {
      if (v.hSc.parent) this.scene.remove(v.hSc);
      this.fx.disposeObjectTree(v.hSc);
      v.hSc = null;
    }
    v._personalBuild = null;
  }

  public attachPersonalCarry(v: VillagerEntity, kind: 'wood' | 'stone'): void {
    this.clearPersonalCarry(v);
    const u = v.m?.userData;
    if (!u?.b) return;
    const carryMesh = new THREE.Group();
    carryMesh.position.set(0, 0.36, 0.19);
    if (kind === 'stone') {
      const rock = mkMesh(gDodeca(0.14, 0), 0x848b92, 0, 0, 0, carryMesh, 0, { roughness: 0.86, flatShading: true });
      rock.scale.set(1.1, 0.85, 0.95);
      mkMesh(gDodeca(0.055, 0), 0x7aeaff, 0.05, 0.07, 0.04, carryMesh, 0x1a82a6);
    } else {
      const bark = mkMesh(gCyl(0.078, 0.082, 0.42, 6), 0x7a4c28, 0, 0, 0, carryMesh, 0, { roughness: 0.84 });
      bark.rotation.z = Math.PI / 2;
      const cut = mkMesh(gCyl(0.06, 0.06, 0.436, 6), 0xe6c38c, 0, 0, 0, carryMesh, 0, { roughness: 0.78 });
      cut.rotation.z = Math.PI / 2;
    }
    if (v.av2) carryMesh.traverse((o) => o.layers.set(1));
    u.b.add(carryMesh);
    v.carry = { t: kind === 'stone' ? 1 : 0, y: 1, m: carryMesh };
  }

  public attachManualCarry(v: VillagerEntity, t: number, qty: number): void {
    this.clearPersonalCarry(v);
    const u = v.m?.userData;
    if (!u?.b) return;
    const carryMesh = new THREE.Group();
    carryMesh.position.set(0, 0.36, 0.19);
    if (t === 2) {
      mkMesh(gCyl(0.145, 0.11, 0.13, 8), 0x9c7036, 0, -0.02, 0, carryMesh, 0, { roughness: 0.9 });
      mkMesh(gCyl(0.152, 0.146, 0.022, 8), 0x6b471e, 0, 0.045, 0, carryMesh, 0, { roughness: 0.9 });
      const mound = mkMesh(gIco(0.125, 0), 0xebbf4d, 0, 0.055, 0, carryMesh, 0x5c420c, { roughness: 0.78 });
      mound.scale.set(1.0, 0.62, 1.0);
      mkMesh(gIco(0.068, 0), 0x56b458, 0.045, 0.088, 0.035, carryMesh, 0x164a14, { roughness: 0.82 });
    } else if (t === 1) {
      const rock = mkMesh(gDodeca(0.14, 0), 0x848b92, 0, 0, 0, carryMesh, 0, { roughness: 0.86, flatShading: true });
      rock.scale.set(1.1, 0.85, 0.95);
      mkMesh(gDodeca(0.055, 0), 0x7aeaff, 0.05, 0.07, 0.04, carryMesh, 0x1a82a6);
    } else if (t === 3) {
      const sack = mkMesh(gCyl(0.11, 0.14, 0.22, 6), 0xb89660, 0, 0, 0, carryMesh, 0, { roughness: 0.9 });
      sack.rotation.z = 0.08;
      mkMesh(gDodeca(0.09, 0), 0x8a5c34, 0, 0.1, 0, carryMesh, 0, { roughness: 0.92, flatShading: true });
    } else if (t === 4) {
      mkMesh(gCyl(0.13, 0.1, 0.19, 7), 0x9c6b38, 0, -0.01, 0, carryMesh, 0, { roughness: 0.82 });
      mkMesh(gCyl(0.134, 0.134, 0.024, 7), 0x4b535c, 0, 0.032, 0, carryMesh, 0, { roughness: 0.5 });
      mkMesh(gCyl(0.114, 0.114, 0.022, 7), 0x48d2ff, 0, 0.092, 0, carryMesh, 0x1896c8, { roughness: 0.14 });
    } else {
      const bark = mkMesh(gCyl(0.078, 0.082, 0.42, 6), 0x7a4c28, 0, 0, 0, carryMesh, 0, { roughness: 0.84 });
      bark.rotation.z = Math.PI / 2;
      const cut = mkMesh(gCyl(0.06, 0.06, 0.436, 6), 0xe6c38c, 0, 0, 0, carryMesh, 0, { roughness: 0.78 });
      cut.rotation.z = Math.PI / 2;
    }
    if (v.av2) carryMesh.traverse((o) => o.layers.set(1));
    u.b.add(carryMesh);
    v.carry =
      t === 2
        ? { t: 2, q: Math.max(1, qty), m: carryMesh }
        : { t, y: Math.max(1, qty), m: carryMesh };
  }

  public clearPersonalCarry(v: VillagerEntity): void {
    if (v.carry) {
      if (v.carry.m && v.m?.userData?.b) v.m.userData.b.remove(v.carry.m);
      v.carry = null;
    }
  }

  public findNearestGatherNode(p: THREE.Vector3, nType: 0 | 1): { x: number; z: number; node: ResourceNode | null } {
    const alive = this.nodes.filter((n) => n.t === nType && n.hp > 0);
    const pool = alive.length ? alive : this.nodes.filter((n) => n.t === nType);
    if (pool.length) {
      const sorted = pool
        .slice()
        .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
      return { x: sorted[0].x, z: sorted[0].z, node: sorted[0] };
    }
    const fb = this.spot();
    return { x: fb.x, z: fb.z, node: null };
  }

  public syncTrainingDummies(targetCount: number): void {
    const desired = Math.max(1, Math.min(14, Math.round(targetCount || 2)));
    this.lastDummyTarget = desired;

    // 14 staggered positions across the interior of the 8x5 Floating Bagua Sword Arena,
    // keeping both the perimeter walkway and North Cloud-Step arrival seal (i=3..4, j=yardStartJ) open.
    const j1 = this.yardStartJ + 1;
    const j2 = this.yardStartJ + 2;
    const j3 = this.yardStartJ + 3;
    const slots: [number, number][] = [
      [1, j1],
      [6, j1],
      [2, j2],
      [5, j2],
      [1, j3],
      [6, j3],
      [3, j2],
      [4, j2],
      [2, j1],
      [5, j1],
      [3, j3],
      [4, j3],
      [1, j2],
      [6, j2],
    ];
    const allowedSlots = slots.slice(0, desired);
    const allowedKeys = new Set(allowedSlots.map(([i, j]) => `${i},${j}`));

    // Purge any legacy per-lineage arenas or off-yard/excess dummies cleanly
    for (let k = this.bl.length - 1; k >= 0; k--) {
      const b = this.bl[k];
      const key = `${b.i},${b.j}`;
      const isLegacyArena = b.t === 29 || b.t === 30 || b.t === 41 || b.t === 42 || b.t === 43 || b.t === 45;
      const isOffSlotDummy = b.t === 44 && !allowedKeys.has(key);
      if (isLegacyArena || isOffSlotDummy) {
        b.dead = 1;
        if (b.m.parent) this.scene.remove(b.m);
        this.bl.splice(k, 1);
        if (this.grid[key] === b) delete this.grid[key];
        this.obcDirty = true;
      }
    }

    for (const [si, sj] of allowedSlots) {
      const key = `${si},${sj}`;
      if (!this.land[key]) this.registerTrainTile(si, sj);
      if (this.bl.some((b) => b.t === 44 && !b.dead && b.i === si && b.j === sj)) continue;
      if (this.grid[key]) continue;
      this.addB(si, sj, 44, 1, false);
    }
  }

  public ensureCamp(silent = false): void {
    let n = 0;
    const freePool = () =>
      this.tl
        .filter(
          (q) =>
            !q.isTrainZone &&
            !this.grid[`${q.i},${q.j}`] &&
            !this.strm[`${q.i},${q.j}`] &&
            !this.street(q.i, q.j) &&
            !this.isInFountainPlaza(q.i, q.j) &&
            !this.isNearJumpPoint(q.i, q.j) &&
            !(q.i === this.BT[0] && q.j === this.BT[1])
        )
        .map((q) => [q.i, q.j] as [number, number]);
    const fallbackPool = () =>
      this.tl
        .filter(
          (q) =>
            !q.isTrainZone &&
            !this.grid[`${q.i},${q.j}`] &&
            !this.strm[`${q.i},${q.j}`] &&
            !this.isInFountainPlaza(q.i, q.j) &&
            !this.isNearJumpPoint(q.i, q.j) &&
            !(q.i === this.BT[0] && q.j === this.BT[1])
        )
        .map((q) => [q.i, q.j] as [number, number]);

    if (!this.bl.some((b) => b.t === 28 && !b.dead)) {
      const c = this.CP;
      if (!this.grid[`${c[0]},${c[1]}`] && !this.street(c[0], c[1]) && !this.isInFountainPlaza(c[0], c[1])) {
        this.addB(c[0], c[1], 28, 1, false);
        n++;
      } else {
        const free = freePool();
        const fallback = fallbackPool();
        const pt = this.placeTile(28, free.length ? free : fallback);
        if (pt) {
          this.addB(pt[0], pt[1], 28, 1, false);
          n++;
        }
      }
    }

    // Place & sync uniform Training Dummies (t = 44) on the connected South Training Yard
    const prevDummyCount = this.bl.filter((b) => b.t === 44 && !b.dead).length;
    this.syncTrainingDummies(this.lastDummyTarget);
    if (this.bl.filter((b) => b.t === 44 && !b.dead).length > prevDummyCount) n++;

    // Starter small warehouse (t = 4) placed in the civic/econ district near Sect Hall, strictly outside the 3x3 Fountain Plaza
    if (!this.bl.some((b) => b.t === 4 && !b.dead)) {
      const nearDepotPool = this.tl
        .filter(
          (q) =>
            !q.isTrainZone &&
            !this.grid[`${q.i},${q.j}`] &&
            !this.strm[`${q.i},${q.j}`] &&
            !this.street(q.i, q.j) &&
            !this.isInFountainPlaza(q.i, q.j) &&
            !(q.i === this.BT[0] && q.j === this.BT[1]) &&
            !(q.i === this.BT[0] && q.j === this.BT[1] + 1)
        )
        .sort((a, b) => Math.hypot(a.x - this.BX, a.z - this.BZ) - Math.hypot(b.x - this.BX, b.z - this.BZ))
        .map((q) => [q.i, q.j] as [number, number]);
      const fallbackDepot = fallbackPool().sort(
        (a, b) => Math.hypot(a[0] - 3.5 - this.BX, a[1] - 3.5 - this.BZ) - Math.hypot(b[0] - 3.5 - this.BX, b[1] - 3.5 - this.BZ)
      );
      const depotPool = nearDepotPool.length ? nearDepotPool : fallbackDepot;
      if (depotPool.length) {
        const pt = depotPool[0];
        this.addB(pt[0], pt[1], 4, 1, false);
        n++;
      }
    }

    // Starter Blacksmith (t = 38) built from the start at Lv.1
    if (!this.bl.some((b) => b.t === 38 && !b.dead)) {
      const smithyFree = freePool().filter(([i, j]) => !(i === this.BT[0] && j === this.BT[1] + 1));
      const smithyFallback = fallbackPool().filter(([i, j]) => !(i === this.BT[0] && j === this.BT[1] + 1));
      const pt = this.placeTile(38, smithyFree.length ? smithyFree : smithyFallback);
      if (pt) {
        this.addB(pt[0], pt[1], 38, 1, false);
        n++;
      }
    }

    // Starter Vegetable & Herb Farm (t = 35) built from the start at Lv.1
    if (!this.bl.some((b) => b.t === 35 && !b.dead)) {
      const farmFree = freePool().filter(([i, j]) => !(i === this.BT[0] && j === this.BT[1] + 1));
      const farmFallback = fallbackPool().filter(([i, j]) => !(i === this.BT[0] && j === this.BT[1] + 1));
      const pt = this.placeTile(35, farmFree.length ? farmFree : farmFallback);
      if (pt) {
        this.addB(pt[0], pt[1], 35, 1, false);
        n++;
      }
    }

    // Starter 5-Category Market (t = 36) built from the start at Lv.1
    if (!this.bl.some((b) => b.t === 36 && !b.dead)) {
      const mktFree = freePool().filter(([i, j]) => !(i === this.BT[0] && j === this.BT[1] + 1));
      const mktFallback = fallbackPool().filter(([i, j]) => !(i === this.BT[0] && j === this.BT[1] + 1));
      const pt = this.placeTile(36, mktFree.length ? mktFree : mktFallback);
      if (pt) {
        this.addB(pt[0], pt[1], 36, 1, false);
        n++;
      }
    }

    if (n && !silent) this.cb.toast('🏘️ เรือนพัก 📦 คลังแปรรูป 🌱 แปลงผัก 🏪 ร้านค้า 5 หมวด และ 🔨 โรงหลอม พร้อมแล้ว!');
  }

  public tavern(): { x: number; z: number; g: THREE.Group } | null {
    if (this.TV !== null) return this.TV || null;
    let best: { i: number; j: number; x: number; z: number } | null = null;
    let bestScore = -1e9;
    for (let i = -1; i < 10; i++) {
      for (let j = -1; j < 10; j++) {
        const x = i - 3.5;
        const z = j - 3.5;
        const d = Math.hypot(x - this.BX, z - this.BZ);
        const df = Math.hypot(x - this.FX, z - this.FZ);
        const k = `${i},${j}`;
        if (
          d < 1.0 ||
          df < 1.95 ||
          d > 4.8 ||
          this.isInFountainPlaza(i, j) ||
          this.isNearJumpPoint(i, j) ||
          this.grid[k] ||
          this.strm[k] ||
          !this.onLand(x, z)
        ) {
          continue;
        }
        if (this.street(i, j)) continue;
        const hasStreet = N4.some(([a, e]) => this.walk(i + a, j + e) && this.street(i + a, j + e));
        const sc =
          (hasStreet ? 2.5 : 0) +
          (this.mod3(j) === 2 ? 1.2 : 0) +
          (j <= 2 ? 0.9 : -0.4) -
          d * 0.65;
        if (sc > bestScore) {
          bestScore = sc;
          best = { i, j, x, z };
        }
      }
    }
    if (!best) {
      this.TV = false;
      return null;
    }
    this.grid[`${best.i},${best.j}`] = 1;
    const g = buildTavern();
    g.position.set(best.x, 0, best.z);
    g.rotation.y = this.faceAngle(best.i, best.j);
    this.scene.add(g);
    this.TV = { x: best.x, z: best.z, g };
    this.relocatePilesNear(best.x, best.z);
    this.syncTileProps();
    for (const o of this.bl) {
      if (Math.abs(o.i - best.i) + Math.abs(o.j - best.j) === 1) this.face(o);
    }
    return this.TV;
  }

  public expand(
    gems: number,
    auto: boolean,
    onSpend: (w: number, s: number, dt: number, wa: number, g: number) => void
  ): boolean {
    const c = COST[this.stage];
    if (!c) {
      if (!auto) this.cb.toast('เกาะใหญ่สุดแล้ว');
      return false;
    }
    if (this.wood < c[0] || this.stone < c[1] || this.dirt < c[2] || this.water < c[3] || gems < c[4]) {
      if (!auto) this.cb.toast(`ขยายเกาะต้องใช้ 🪵${c[0]} 🪨${c[1]} 🟤${c[2]} 💧${c[3]} 🪙${c[4]}`);
      return false;
    }
    onSpend(c[0], c[1], c[2], c[3], c[4]);
    this.stage++;
    this.grow(true);
    this.flow();
    this.relocatePlazaConflicts();
    this.cb.onExpandShadowFit();
    this.ensureCamp(true);
    this.shake = 0.7;
    if (this.sectIslandVisible) this.fx.wave(0, 0, 0x66e0ff, 6 + this.stage * 1.5);
    this.cb.sfx?.('expand', 0, 0);
    this.cb.toast('🏝 ผลึกหัวใจดึงแผ่นดินใหม่ลอยขึ้นมา!');
    return true;
  }

  public addV(
    wk = 0,
    opts?: { name?: string; profile?: VillagerProfile; specialty?: WorkerSpecialtyId }
  ): VillagerEntity {
    const isWorker = wk === 1 ? 1 : 0;
    const workerCount = isWorker ? this.vs.filter((u) => u.wk === 1).length : this.vs.length;
    let name = opts?.name;
    let profile = opts?.profile;
    let rolledWStats: ReturnType<typeof rollWorkerStats> | null = null;
    if (isWorker) {
      if (!name || !profile) {
        const used = new Set(this.vs.filter((u) => u.wk === 1 && u.name).map((u) => u.name!));
        const iden = rollVillagerIdentity(used, workerCount);
        if (!name) name = iden.name;
        if (!profile) profile = iden.profile;
      }
      rolledWStats = rollWorkerStats(workerCount);
    }
    const specialty = opts?.specialty ?? rolledWStats?.wStats.specialty ?? 'novice';
    const { g, u } = buildVillagerMesh(isWorker, workerCount, specialty, profile);
    const sp0 = this.spot();
    g.userData = u;
    g.position.set(sp0.x, 0, sp0.z);
    this.scene.add(g);
    const v: VillagerEntity = {
      m: g,
      tx: g.position.x,
      tz: g.position.z,
      job: null,
      w: 0,
      n: 0,
      ph: rnd(0, 6),
      wk: isWorker,
      ...(isWorker
        ? {
            name,
            profile,
            wStats: rolledWStats?.wStats,
            stamina: rolledWStats?.maxStamina,
            maxStamina: rolledWStats?.maxStamina,
          }
        : {}),
    };
    this.vs.push(v);
    return v;
  }

  public isDiscipleWorker(v: VillagerEntity): boolean {
    if (v.wk === 1) return !v.hold;
    const d = v.sx;
    return !!d && d.st === 'home' && !d.ko && !d.dao && !d.as && (d.ln < 0 || d.ln === 5);
  }

  public isDiscipleSteward(v: VillagerEntity): boolean {
    return !v.wk && !!v.sx && v.sx.ln === 5;
  }

  public isDiscipleAvailableToGather(v: VillagerEntity): boolean {
    if (this.manualControl.active && this.manualControl.vsIdx != null && this.vs[this.manualControl.vsIdx] === v) {
      return false;
    }
    if (!this.isDiscipleWorker(v)) return false;
    if (v.wk === 1) {
      if (v.carry) return true;
      if (v.tired || v.tr || v.br || v.fe) return false;
      return true;
    }
    const d = v.sx;
    const isOnboarding = !!(d?.onboard && d.onboard.step !== 'done');
    const pendingCeremony = !!(d?.ceremony || v.ceremonyFinish || (d && d.lv >= 5 && d.ln < 0 && !isOnboarding));
    if (pendingCeremony || isOnboarding || d?.houseUp) return false;
    if (v.carry) return true;
    if (v.tr || v.br || v.fe) return false;
    const rt = d?.rt;
    if (rt && (rt.ph === 2 || rt.workMode === 'train')) return false;
    return true;
  }

  public isDiscipleAvailableToBuild(v: VillagerEntity): boolean {
    if (this.manualControl.active && this.manualControl.vsIdx != null && this.vs[this.manualControl.vsIdx] === v) {
      return false;
    }
    if (!this.isDiscipleWorker(v)) return false;
    if (v.wk === 1) {
      if (v.tired || v.job || v.carry || v.fe) return false;
      return true;
    }
    const d = v.sx;
    const isOnboarding = !!(d?.onboard && d.onboard.step !== 'done');
    const pendingCeremony = !!(d?.ceremony || v.ceremonyFinish || (d && d.lv >= 5 && d.ln < 0 && !isOnboarding));
    if (pendingCeremony || isOnboarding || d?.houseUp) return false;
    if (v.job || v.carry || v.fe) return false;
    if (d?.rt?.ph === 2 && v.br) return false;
    return true;
  }

  public getUnitBuildSpd(v: VillagerEntity): number {
    const econBonus = this.cb.getEconomySpeedBonus?.() ?? 0;
    if (v.wk === 1 && v.wStats) {
      const rankBonus =
        v.wStats.specialty === 'build'
          ? getWorkerCraftRank(v.wStats.expBuild || 0).spdBonus
          : 0;
      return (v.wStats.buildSpd || 1) * (1 + rankBonus + econBonus);
    }
    const d = v.sx;
    if (!d) return 1 + econBonus;
    if (d.ln === 5) return (1.25 + Math.min(0.35, Math.floor(Math.max(0, d.lv - 5) / 10) * 0.06)) * (1 + econBonus);
    if (d.ln < 0) return (0.95 + Math.min(0.25, d.lv * 0.025)) * (1 + econBonus);
    return 1 + econBonus;
  }

  public getUnitGatherSpd(v: VillagerEntity): number {
    const econBonus = this.cb.getEconomySpeedBonus?.() ?? 0;
    if (v.wk === 1 && v.wStats) {
      const sp = v.wStats.specialty;
      const relevantExp =
        sp === 'wood'
          ? v.wStats.expWood || 0
          : sp === 'mine'
          ? v.wStats.expMine || 0
          : sp === 'farm'
          ? v.wStats.expFarm || 0
          : 0;
      const rankBonus = getWorkerCraftRank(relevantExp).spdBonus;
      return (v.wStats.gatherSpd || 1) * (1 + rankBonus + econBonus);
    }
    const d = v.sx;
    if (!d) return 1 + econBonus;
    if (d.ln === 5) return (1.25 + Math.min(0.35, Math.floor(Math.max(0, d.lv - 5) / 10) * 0.06)) * (1 + econBonus);
    if (d.ln < 0) return (0.95 + Math.min(0.25, d.lv * 0.025)) * (1 + econBonus);
    return 1 + econBonus;
  }

  public getUnitMoveSpd(v: VillagerEntity): number {
    if (v.wk === 1 && v.wStats) {
      return v.wStats.baseMoveSpd ?? v.wStats.moveSpd ?? 1;
    }
    return 1;
  }

  public getUnitYieldBonus(v: VillagerEntity): number {
    if (v.wk === 1 && v.wStats) {
      const topExp = Math.max(
        v.wStats.expFarm || 0,
        v.wStats.expBuild || 0,
        v.wStats.expWood || 0,
        v.wStats.expMine || 0
      );
      return (v.wStats.yieldBonus || 0) + getWorkerCraftRank(topExp).yieldBonus;
    }
    const d = v.sx;
    if (!d) return 0;
    if (d.ln === 5) return d.lv >= SKILL_UNLOCK_LVS.ult ? 4 : d.lv >= SKILL_UNLOCK_LVS.s2 ? 3 : 2;
    if (d.ln < 0) return d.lv >= 5 ? 1 : 0;
    return 0;
  }

  public abortDiscipleWork(v: VillagerEntity): void {
    if (v.job) {
      const curW = v.job.savedW ?? v.w ?? 0;
      if (this.job && this.job === v.job) this.job.savedW = curW;
      if (v.sc) {
        if (!this.vs.some((u) => u !== v && u.sc === v.sc)) {
          this.scene.remove(v.sc);
          this.fx.disposeObjectTree(v.sc);
        }
        v.sc = null;
      }
      v.job = null;
    }
    if (v.carry) {
      if (v.carry.m && v.m?.userData?.b) v.m.userData.b.remove(v.carry.m);
      v.carry = null;
    }
    if (v.fe) {
      if (v.fe.m && v.m?.userData?.b) v.m.userData.b.remove(v.fe.m);
      v.fe = null;
    }
    v.tr = null;
    v.zt = null;
    v.zp = null;
    v.task = null;
    v.pk = null;
    v.proc = null;
    v.w = v.n = 0;
    v._workTool = '';
    v._personalBuild = null;
    v._personalGather = null;
    v._personalGatherBack = null;
    this.removePersonalScaffold(v);
  }

  public newV(
    wk = 0,
    opts?: { name?: string; profile?: VillagerProfile; specialty?: WorkerSpecialtyId }
  ): VillagerEntity {
    const v = this.addV(wk, opts);
    const p = v.m.position;
    const hs = this.bl.filter((b) => b.t === 2);
    const okPt = (x: number, z: number) => !!this.onLand(x, z) && !this.onRiver(x, z, 0.12);
    if (hs.length) {
      const b = pick(hs);
      const q = okPt(b.x + 0.65, b.z) ? { x: b.x + 0.65, z: b.z } : this.sideSpot(b.x, b.z, { x: b.x + 0.65, z: b.z }, 0.65);
      p.set(q.x, 0, q.z);
      if (this.sectIslandVisible) {
        this.fx.wave(p.x, p.z, 0xffe08a, 0.9);
        this.fx.burst(p.x, 0.5, p.z, 0xffe08a, 8, 1.2, 0.07);
      }
    } else {
      const q = okPt(this.BX + 0.78, this.BZ + 0.4)
        ? { x: this.BX + 0.78, z: this.BZ + 0.4 }
        : this.sideSpot(this.BX, this.BZ, { x: this.BX + 0.78, z: this.BZ + 0.4 }, 0.78);
      p.set(q.x, 0, q.z);
      if (this.sectIslandVisible) {
        this.fx.wave(p.x, p.z, 0xffe08a, 0.9);
        this.fx.burst(p.x, 0.5, p.z, 0xffe08a, 8, 1.2, 0.07);
      }
    }
    v.tx = p.x;
    v.tz = p.z;
    return v;
  }

  public walk(i: number, j: number, ex?: [number, number] | null): boolean {
    const k = `${i},${j}`;
    if (!this.land[k] || (i === this.FT[0] && j === this.FT[1])) return false;
    if (ex && ex[0] === i && ex[1] === j) return false;
    const g = this.grid[k];
    if (this.strm[k]) return typeof g === 'object' && g !== null && g.t === 26;
    return !g || (typeof g === 'object' && (g.t === 26 || DEC.includes(g.t)));
  }

  public comps(ex: [number, number] | null): { n: number; id: Record<string, number> } {
    const id: Record<string, number> = {};
    let n = 0;
    for (const t of this.tl) {
      const k = `${t.i},${t.j}`;
      if (id[k] != null || !this.walk(t.i, t.j, ex)) continue;
      n++;
      const q: [number, number][] = [[t.i, t.j]];
      id[k] = n;
      while (q.length) {
        const [a, b] = q.pop()!;
        for (const [x, y] of N4) {
          const kk = `${a + x},${b + y}`;
          if (id[kk] == null && this.walk(a + x, b + y, ex)) {
            id[kk] = n;
            q.push([a + x, b + y]);
          }
        }
      }
    }
    return { n, id };
  }

  public access(i: number, j: number, id: Record<string, number>): boolean {
    return N4.some(([a, e]) => id[`${i + a},${j + e}`] != null);
  }

  private mod3 = (n: number) => ((n % 3) + 3) % 3;

  private street = (i: number, j: number) => this.mod3(i) === 0 || this.mod3(j) === 0;

  private placeOld(t: number, free: [number, number][]): [number, number] | null {
    free = free.filter(
      (c) =>
        !this.isInFountainPlaza(c[0], c[1]) &&
        !(c[0] === this.BT[0] && c[1] === this.BT[1])
    );
    if (!free.length) return null;
    if (t === 26) {
      const validBridge = free.filter((c) => c[1] === this.FT[1] && c[0] <= this.FT[0] - 2);
      const onWay = validBridge.filter((c) => this.mod3(c[0]) === 0);
      return onWay.length ? pick(onWay) : validBridge.length ? pick(validBridge) : null;
    }
    const base = this.comps(null);
    const must: [number, number][] = [];
    for (const b of this.bl) if (b.t !== 26 && this.access(b.i, b.j, base.id)) must.push([b.i, b.j]);
    for (const nd of this.nodes) {
      const i = Math.round(nd.x + 3.5);
      const j = Math.round(nd.z + 3.5);
      if (this.access(i, j, base.id)) must.push([i, j]);
    }
    const big = !DEC.includes(t);
    let best: [number, number] | null = null;
    let bs = -1e9;
    for (const c of free) {
      const d = Math.hypot(c[0] - 3.5, c[1] - 3.5);
      let nb = 0;
      let acc = 0;
      for (const [a, e] of N4) {
        const i = c[0] + a;
        const j = c[1] + e;
        const q = this.grid[`${i},${j}`];
        if (typeof q === 'object' && q !== null && q.t !== 26) nb++;
        if (this.walk(i, j, c) && this.street(i, j)) acc++;
      }
      let q = Math.random() * 0.15;
      if ([2, 3, 4, 5, 15, 19, 21, 24].includes(t)) q -= d * 0.3;
      else if (t === 7 || t === 17) q += d * 0.3;
      else if (t === 0 || t === 20) q += nb * 0.3;
      if (this.street(c[0], c[1])) q -= big ? 12 : 8;
      q += Math.min(nb, 2) * 0.8 + (acc ? 1.2 : 0);
      if (q <= bs) continue;
      const r = this.comps(c);
      if (r.n > base.n) continue;
      if (!this.access(c[0], c[1], r.id)) continue;
      if (must.some(([i, j]) => !this.access(i, j, r.id))) continue;
      bs = q;
      best = c;
    }
    return best;
  }

  public placeTile(t: number, free: [number, number][]): [number, number] | null {
    free = free.filter(
      (c) =>
        !this.land[`${c[0]},${c[1]}`]?.isTrainZone &&
        !this.isInFountainPlaza(c[0], c[1]) &&
        !this.isNearJumpPoint(c[0], c[1]) &&
        !(c[0] === this.BT[0] && c[1] === this.BT[1]) &&
        `${c[0]},${c[1]}` !== this.padTileKey
    );
    if (!free.length) return null;
    if (t === 26) return this.placeOld(t, free);

    const nonStreet = free.filter((c) => !this.street(c[0], c[1]));
    const waySide = nonStreet.filter((c) =>
      N4.some(([a, e]) => this.walk(c[0] + a, c[1] + e, c) && this.street(c[0] + a, c[1] + e))
    );
    const pool = waySide.length ? waySide : nonStreet;
    if (!pool.length) return this.placeOld(t, free);

    const z = ZN.find((zz) => zz.t.includes(t)) || ZN[0];
    const isDecor = DEC.includes(t) && !z.t.includes(t);

    const scoreTile = (c: [number, number]): number => {
      const bx = Math.floor(c[0] / 3);
      const bz = Math.floor(c[1] / 3);
      let s = 0;
      for (const b of this.bl) {
        if (b.t === 26 || DEC.includes(b.t)) continue;
        const sameZone = z.t.includes(b.t);
        if (Math.floor(b.i / 3) === bx && Math.floor(b.j / 3) === bz) {
          s += isDecor ? 0.4 : sameZone ? 3.2 : -1.8;
        }
        if (Math.abs(b.i - c[0]) + Math.abs(b.j - c[1]) === 1) {
          s += isDecor ? 0.9 : sameZone ? 1.8 : 0.3;
        }
      }
      // Cluster plaza/civic structures near Sect Hall without crowding its entrance
      if (Math.floor(this.BT[0] / 3) === bx && Math.floor(this.BT[1] / 3) === bz) {
        s += z.n === 'plaza' ? 3.0 : -1.4;
      }
      if (c[0] === this.BT[0] && c[1] === this.BT[1] + 1) s -= 6;
      const dist = Math.hypot(c[0] - 3.5 - z.a[0], c[1] - 3.5 - z.a[1]);
      s -= (dist * 0.75) / z.w;
      if (this.mod3(c[1]) === 2) s += 0.35;
      s += Math.random() * 0.04;
      return s;
    };

    const scored = pool.map((c) => ({ c, s: scoreTile(c) })).sort((a, b) => b.s - a.s);

    const base = this.comps(null);
    const must: [number, number][] = [];
    for (const b of this.bl) if (b.t !== 26 && this.access(b.i, b.j, base.id)) must.push([b.i, b.j]);
    for (const nd of this.nodes) {
      const i = Math.round(nd.x + 3.5);
      const j = Math.round(nd.z + 3.5);
      if (this.access(i, j, base.id)) must.push([i, j]);
    }
    for (const { c } of scored) {
      const r = this.comps(c);
      if (r.n > base.n) continue;
      if (!this.access(c[0], c[1], r.id)) continue;
      if (must.some(([i, j]) => !this.access(i, j, r.id))) continue;
      return c;
    }
    return this.placeOld(t, free);
  }

  public placePersonalHouseTile(v: VillagerEntity): [number, number] | null {
    const reserved = new Set<string>();
    for (const u of this.vs) {
      if (u === v) continue;
      const ob = u.sx?.onboard;
      if ((ob?.step === 'gather' || ob?.step === 'house') && ob.hi != null && ob.hj != null) {
        reserved.add(`${ob.hi},${ob.hj}`);
      }
    }
    const rawFree = this.tl
      .filter((t) => {
        const key = `${t.i},${t.j}`;
        return (
          !t.isTrainZone &&
          !this.grid[key] &&
          !this.strm[key] &&
          !reserved.has(key) &&
          key !== this.padTileKey &&
          !this.isNearJumpPoint(t.i, t.j) &&
          !this.isInFountainPlaza(t.i, t.j) &&
          !(t.i === this.BT[0] && t.j === this.BT[1]) &&
          !(t.i === this.BT[0] && t.j === this.BT[1] + 1)
        );
      })
      .map((t) => [t.i, t.j] as [number, number]);
    if (!rawFree.length) return null;

    const nonStreet = rawFree.filter((c) => !this.street(c[0], c[1]));
    const waySide = nonStreet.filter((c) =>
      N4.some(([a, e]) => this.walk(c[0] + a, c[1] + e, c) && this.street(c[0] + a, c[1] + e))
    );
    const pool = waySide.length ? waySide : nonStreet.length ? nonStreet : rawFree;

    const scoreTile = (c: [number, number]): number => {
      let s = 0;
      const wx = c[0] - 3.5;
      const wz = c[1] - 3.5;
      if (this.street(c[0], c[1])) s -= 4.5;
      // Group nicely near existing personal houses & residential quarters, away from arenas & fountain plaza
      for (const b of this.bl) {
        if (b.dead) continue;
        const manhattan = Math.abs(b.i - c[0]) + Math.abs(b.j - c[1]);
        if (b.t === 46 || b.t === 28 || b.t === 27 || b.t === 39) {
          if (manhattan === 1) s += 2.6;
          else if (manhattan === 2) s += 1.4;
          else if (Math.hypot(b.x - wx, b.z - wz) < 3.2) s += 0.6;
        } else if (b.t >= 41 && b.t <= 45) {
          if (manhattan <= 1) s -= 1.0;
        }
      }
      // Slight preference toward south/west residential blocks
      if (c[1] >= 5) s += 0.85;
      const dHall = Math.hypot(wx - this.BX, wz - this.BZ);
      s -= Math.abs(dHall - 2.8) * 0.45;
      if (N4.some(([a, e]) => this.walk(c[0] + a, c[1] + e, c) && this.street(c[0] + a, c[1] + e))) {
        s += 1.2;
      }
      s += Math.random() * 0.15;
      return s;
    };

    const scored = pool.map((c) => ({ c, s: scoreTile(c) })).sort((a, b) => b.s - a.s);
    const base = this.comps(null);
    const must: [number, number][] = [];
    for (const b of this.bl) if (b.t !== 26 && this.access(b.i, b.j, base.id)) must.push([b.i, b.j]);
    for (const nd of this.nodes) {
      const i = Math.round(nd.x + 3.5);
      const j = Math.round(nd.z + 3.5);
      if (this.access(i, j, base.id)) must.push([i, j]);
    }
    for (const { c } of scored) {
      const r = this.comps(c);
      if (r.n > base.n) continue;
      if (!this.access(c[0], c[1], r.id)) continue;
      if (must.some(([i, j]) => !this.access(i, j, r.id))) continue;
      return c;
    }
    return scored[0]?.c || rawFree[0] || null;
  }

  public relocatePlazaConflicts(
    onHouseMoved?: (oldI: number, oldJ: number, newI: number, newJ: number) => void
  ): number {
    const conflicts = this.bl.filter(
      (b) =>
        !b.dead &&
        (this.isInFountainPlaza(b.i, b.j) ||
          (b.i === this.BT[0] && b.j === this.BT[1]) ||
          this.isNearJumpPoint(b.i, b.j))
    );
    let moved = 0;
    if (conflicts.length) {
      const dummyOwner = this.vs[0] || ({ m: { position: new THREE.Vector3() } } as VillagerEntity);
      for (const b of conflicts) {
        const oldI = b.i;
        const oldJ = b.j;
        const oldKey = `${oldI},${oldJ}`;
        if (b.m.parent) this.scene.remove(b.m);
        const idx = this.bl.indexOf(b);
        if (idx >= 0) this.bl.splice(idx, 1);
        if (this.grid[oldKey] === b) delete this.grid[oldKey];

        let dest: [number, number] | null = null;
        if (b.t === 46) {
          dest = this.placePersonalHouseTile(dummyOwner);
        } else {
          const free = this.tl
            .filter(
              (q) =>
                !q.isTrainZone &&
                !this.grid[`${q.i},${q.j}`] &&
                !this.strm[`${q.i},${q.j}`] &&
                !this.street(q.i, q.j) &&
                !this.isInFountainPlaza(q.i, q.j) &&
                !this.isNearJumpPoint(q.i, q.j)
            )
            .map((q) => [q.i, q.j] as [number, number]);
          const fallback = this.tl
            .filter(
              (q) =>
                !q.isTrainZone &&
                !this.grid[`${q.i},${q.j}`] &&
                !this.strm[`${q.i},${q.j}`] &&
                !this.isInFountainPlaza(q.i, q.j) &&
                !this.isNearJumpPoint(q.i, q.j)
            )
            .map((q) => [q.i, q.j] as [number, number]);
          dest = this.placeTile(b.t, free.length ? free : fallback);
        }
        if (dest) {
          const nb = this.addB(
            dest[0],
            dest[1],
            b.t,
            1,
            false,
            b.t === 46 ? { houseLn: b.houseLn, ownerName: b.ownerName } : undefined
          );
          if (nb && b.l > 1) {
            nb.l = b.l;
            this.setB(nb, false);
          }
          if (b.t === 46) {
            for (const v of this.vs) {
              if (v.sx?.house && v.sx.house.i === oldI && v.sx.house.j === oldJ) {
                v.sx.house.i = dest[0];
                v.sx.house.j = dest[1];
              }
            }
            onHouseMoved?.(oldI, oldJ, dest[0], dest[1]);
          }
          moved++;
        }
      }
    }
    for (const nd of this.nodes) {
      const ni = Math.round(nd.x + 3.5);
      const nj = Math.round(nd.z + 3.5);
      if (this.isNearFountainPlaza(ni, nj) || this.isNearJumpPoint(ni, nj)) {
        const safe = this.tl
          .filter(
            (tl) =>
              !tl.isTrainZone &&
              !this.isNearFountainPlaza(tl.i, tl.j) &&
              !this.isNearJumpPoint(tl.i, tl.j) &&
              !this.strm[`${tl.i},${tl.j}`] &&
              !this.grid[`${tl.i},${tl.j}`] &&
              !this.street(tl.i, tl.j)
          )
          .sort(
            (a, b) =>
              Math.hypot(a.i - ni, a.j - nj) - Math.hypot(b.i - ni, b.j - nj)
          );
        if (safe.length) {
          const oldKey = `${ni},${nj}`;
          if (this.grid[oldKey] === 1) delete this.grid[oldKey];
          const dest = safe[0];
          nd.x = dest.x;
          nd.z = dest.z;
          nd.m.position.set(dest.x, 0, dest.z);
          this.grid[`${dest.i},${dest.j}`] = 1;
          moved++;
        }
      }
    }
    this.relocatePilesNear(this.FX, this.FZ);
    this.relocatePilesNear(0, this.southLeapZ);
    this.syncTileProps();
    this.obcDirty = true;
    return moved;
  }

  public faceAngle(i: number, j: number): number {
    let bd: [number, number] | null = null;
    let bs = -1e9;
    for (const [a, e] of N4) {
      const ni = i + a;
      const nj = j + e;
      if (!this.walk(ni, nj)) continue;
      const isWay = this.street(ni, nj) ? 10 : 0;
      const orderPref = e === 1 ? 3.0 : a === 1 ? 2.0 : a === -1 ? 1.2 : 0.2;
      const opp = this.grid[`${i - a},${j - e}`];
      const backRow = typeof opp === 'object' && opp !== null && opp.t !== 26 ? 0.5 : 0;
      const sc = isWay + orderPref + backRow;
      if (sc > bs) {
        bs = sc;
        bd = [a, e];
      }
    }
    return bd ? Math.atan2(bd[0], bd[1]) : 0;
  }

  public face(b: BuildingEntry): void {
    if (b.t === 26 || b.t === 12 || !b.in) return;
    if (b.t === 44) {
      b.in.rotation.y = 0;
      return;
    }
    b.in.rotation.y = this.faceAngle(b.i, b.j);
  }

  public getActiveBuildProgress(): {
    t?: number;
    lv?: number;
    title: string;
    upgrade: boolean;
    pct: number;
    remSec: number;
    totalSec: number;
    x: number;
    z: number;
    builderName: string;
  } | null {
    if (!this.job) return null;
    const builders = this.vs.filter((v) => v.job === this.job);
    const bv = builders[0];
    const ht = this.job.ht || 6;
    const activeBuilders = builders.filter((u) => !u._mv && (u.look || 0) <= 0);
    const builderEffort = activeBuilders.length
      ? activeBuilders.reduce((sum, u, idx) => sum + this.getUnitBuildSpd(u) * (idx === 0 ? 1 : 0.6), 0)
      : bv
      ? this.getUnitBuildSpd(bv)
      : 1;
    const speedMult = (1 + (this.cb.getRestFlag() ? 0.5 : 0) + this.cb.getBuildSpeedBonus()) * builderEffort;
    const rate = 0.36 * speedMult;
    const wCur = Math.max(0, this.job.savedW ?? bv?.w ?? 0);
    const pct = Math.max(0, Math.min(100, Math.round((wCur / ht) * 100)));
    const totalSec = Math.max(1, ht / rate);
    const remSec = Math.max(0, (ht - wCur) / rate);
    const leadName = bv?.sx?.name || bv?.name || 'ช่างก่อสร้าง';
    return {
      t: this.job.t,
      lv: this.job.lv,
      title: this.job.title || 'สิ่งปลูกสร้าง',
      upgrade: !!this.job.upgrade,
      pct,
      remSec,
      totalSec,
      x: this.job.x,
      z: this.job.z,
      builderName: bv
        ? `${leadName}${builders.length > 1 ? ` (+${builders.length - 1} ช่วย)` : ''}`
        : 'รอช่างฟื้นพลัง',
    };
  }

  public getVillagerWorkProgress(v: VillagerEntity): {
    pct: number;
    remSec: number;
    label: string;
    color: string;
  } | null {
    if (v.sx?.houseUp) {
      const hu = v.sx.houseUp;
      if (hu.step === 'gather' && (hu.sub === 1 || hu.sub === 4)) {
        const dur = 1.65;
        const rate = 0.36 * this.getUnitGatherSpd(v);
        const curW = Math.max(0, hu.gw ?? 0);
        const ratio = Math.max(0, Math.min(1, curW / dur));
        const isWood = hu.sub === 1;
        return {
          pct: Math.round(ratio * 100),
          remSec: Math.max(0, (dur - curW) / rate),
          label: isWood ? `ตัดไม้อัปเรือน Lv.${hu.targetLv}` : `ขุดหินอัปเรือน Lv.${hu.targetLv}`,
          color: isWood ? '#72cf5a' : '#78c8f0',
        };
      }
      if (hu.step === 'build' && hu.sub === 1 && hu.ht) {
        const ht = hu.ht || 3.4;
        const speedMult = (1 + (this.cb.getRestFlag() ? 0.5 : 0) + this.cb.getBuildSpeedBonus()) * this.getUnitBuildSpd(v);
        const rate = 0.36 * speedMult;
        const curW = Math.max(0, hu.bw ?? 0);
        const ratio = Math.max(0, Math.min(1, curW / ht));
        return {
          pct: Math.round(ratio * 100),
          remSec: Math.max(0, (ht - curW) / rate),
          label: `อัปเรือน Lv.${hu.targetLv}`,
          color: '#f5b840',
        };
      }
    }
    if (v.sx?.onboard?.step === 'gather' && (v.sx.onboard.sub === 1 || v.sx.onboard.sub === 4)) {
      const ob = v.sx.onboard;
      const dur = 1.65;
      const rate = 0.36 * this.getUnitGatherSpd(v);
      const curW = Math.max(0, ob.gw ?? 0);
      const ratio = Math.max(0, Math.min(1, curW / dur));
      const isWood = ob.sub === 1;
      return {
        pct: Math.round(ratio * 100),
        remSec: Math.max(0, (dur - curW) / rate),
        label: isWood ? 'ตัดไม้สร้างเรือน' : 'ขุดหินสร้างเรือน',
        color: isWood ? '#72cf5a' : '#78c8f0',
      };
    }
    if (v.sx?.onboard?.step === 'house' && v.sx.onboard.sub === 1 && v.sx.onboard.ht) {
      const ob = v.sx.onboard;
      const ht = ob.ht || 4.2;
      const speedMult = (1 + (this.cb.getRestFlag() ? 0.5 : 0) + this.cb.getBuildSpeedBonus()) * this.getUnitBuildSpd(v);
      const rate = 0.36 * speedMult;
      const curW = Math.max(0, ob.bw ?? 0);
      const ratio = Math.max(0, Math.min(1, curW / ht));
      return {
        pct: Math.round(ratio * 100),
        remSec: Math.max(0, (ht - curW) / rate),
        label: 'สร้างเรือนส่วนตัว',
        color: '#f5b840',
      };
    }
    if (v.job && !v._mv && (v.look || 0) <= 0) {
      const ht = v.job.ht || 6;
      const activeBuilders = this.vs.filter((u) => u.job === v.job && !u._mv && (u.look || 0) <= 0);
      const effort = activeBuilders.length
        ? activeBuilders.reduce(
            (sum, u, idx) => sum + this.getUnitBuildSpd(u) * (idx === 0 ? 1 : 0.6),
            0
          )
        : this.getUnitBuildSpd(v);
      const rate = 0.36 * (1 + (this.cb.getRestFlag() ? 0.5 : 0) + this.cb.getBuildSpeedBonus()) * effort;
      const curW = Math.max(0, v.job.savedW ?? v.w ?? 0);
      const ratio = Math.max(0, Math.min(1, curW / ht));
      return {
        pct: Math.round(ratio * 100),
        remSec: Math.max(0, (ht - curW) / rate),
        label: v.job.t === -10 ? 'กำลังขยายเกาะ' : v.job.upgrade ? 'กำลังอัปเกรด' : 'กำลังสร้าง',
        color: '#f5b840',
      };
    }
    if (v.task && !v.task.drop && !v._mv && (v.look || 0) <= 0 && (v.w || 0) > 0) {
      const nType = v.task.n?.t ?? 0;
      const dur = nType === 2 || this.tools ? 2 : 3.5;
      const rate = 0.36 * this.getUnitGatherSpd(v);
      const ratio = Math.max(0, Math.min(1, (v.w || 0) / dur));
      const labels: Record<number, [string, string]> = {
        0: ['ตัดไม้', '#72cf5a'],
        1: ['ขุดหิน', '#78c8f0'],
        2: ['เก็บเกี่ยว', '#f2c94c'],
        3: ['ขุดดิน', '#c88c4e'],
        4: ['ตักน้ำ', '#4ad2ff'],
      };
      const [label, color] = labels[nType] || ['เก็บของ', '#80c8ff'];
      return {
        pct: Math.round(ratio * 100),
        remSec: Math.max(0, (dur - (v.w || 0)) / rate),
        label,
        color,
      };
    }
    if (v.proc && !v._mv && (v.look || 0) <= 0) {
      const jobs = this.cb.getActiveWarehouseJobs?.() || [];
      const activeJob = jobs.find((j) => j.slotIdx === v.proc!.slotIdx) ?? jobs[0];
      if (activeJob) {
        return {
          pct: activeJob.pct,
          remSec: activeJob.remSec,
          label: `แปรรูป: ${activeJob.recipeName}`,
          color: '#f5b840',
        };
      }
    }
    if (v.pk?.td && v.pk.t > 0) {
      const ratio = Math.max(0, Math.min(1, v.pk.t / 5));
      return {
        pct: Math.round(ratio * 100),
        remSec: Math.max(0, (5 - v.pk.t) / 0.36),
        label: 'ดูแลแปลงผัก',
        color: '#7cd96e',
      };
    }
    if (v.br && v.br.t > 0 && v.br.d > 0 && v.br.d < 100) {
      if (v.wk === 1 && v.tired) {
        const end = v.wStats?.endurance || 1;
        const maxSt = Math.max(60, Math.round(v.maxStamina || 100 * end));
        const targetSt = maxSt * 0.96;
        const curSt = Math.max(0, Math.min(targetSt, v.stamina ?? 0));
        const remSt = Math.max(0, targetSt - curSt);
        const recRate = 13.5 * end;
        return {
          pct: Math.round((curSt / Math.max(1, targetSt)) * 100),
          remSec: remSt / Math.max(1, recRate),
          label: v.br.k === 'sleep' ? '🛌 นอนพักฟื้น' : 'พักฟื้นแรง',
          color: '#8ec5ff',
        };
      }
      const ratio = Math.max(0, Math.min(1, v.br.t / v.br.d));
      return {
        pct: Math.round(ratio * 100),
        remSec: Math.max(0, (v.br.d - v.br.t) / 0.36),
        label: v.br.k === 'sleep' ? '🛌 นอนพักผ่อน' : v.tea || v.br.k === 'teachat' ? 'จิบชา' : 'พักผ่อน',
        color: '#c4b8e8',
      };
    }
    return null;
  }

  public plan(forceManual = false, requestedType?: number): boolean {
    if (this.job) return false;
    let j: WorldState['job'] = null;
    if (this.rq.length && requestedType == null) {
      const r = this.rq.shift()!;
      j = {
        x: r.i - 3.5,
        z: r.j - 3.5,
        t: r.t,
        lv: 1,
        title: BUILDING_INFO[r.t]?.n || 'สิ่งปลูกสร้าง',
        upgrade: false,
        fn: () => this.addB(r.i, r.j, r.t, 1),
        c: [3, 1],
        rb: r,
      };
    } else {
      if (!forceManual && !this.cb.isAutoBuildEnabled()) return false;
      let effectiveReqType = requestedType;
      if (!forceManual && effectiveReqType == null) {
        const expGoal = this.cb.getIslandExpandGoal?.();
        if (expGoal) {
          if (expGoal.ready) {
            j = {
              x: this.FX,
              z: this.FZ,
              c: [0, 0],
              ht: 4.5 + expGoal.stage * 1.2,
              t: -10,
              lv: expGoal.nextStage + 1,
              title: expGoal.title,
              upgrade: true,
              pay: expGoal.pay,
              fn: expGoal.finish,
            };
          } else if (expGoal.needsStorage) {
            // Upgrade/build Storage first when capR cannot hold the expansion cost
            effectiveReqType = 4;
          } else {
            // Save resources for island expansion instead of spending on other buildings
            return false;
          }
        }
      }
      if (!j) {
        const all = this.tl
          .filter((t) => !t.isTrainZone && !this.grid[`${t.i},${t.j}`])
          .map((t) => [t.i, t.j] as [number, number]);
        const free = all.filter((c) => !this.strm[`${c[0]},${c[1]}`]);
        const sfree = all.filter((c) => this.strm[`${c[0]},${c[1]}`]);
        const cnt = Array<number>(48).fill(0);
        for (const b of this.bl) cnt[b.t]++;
        const opts: { t: number; s: number; nb?: ReturnType<WorldCallbacks['getNbProposal']> }[] = [];
        const nb = this.cb.getNbProposal(free.length > 0, effectiveReqType);
        if (nb) opts.push({ t: -2, s: 3.0, nb });
        if (effectiveReqType == null && sfree.length && this.popN >= 3 && cnt[26] < 2 + (this.stage >> 1)) {
          opts.push({ t: 26, s: 1.3 / (1 + cnt[26]) });
        }
        opts.sort((a, b) => b.s - a.s);
        for (const o of opts) {
        let jj: WorldState['job'] = null;
        if (o.t === -2 && o.nb) {
          const n = o.nb;
          if (n.b) {
            const b = n.b;
            jj = {
              x: b.x,
              z: b.z,
              c: [0, 0],
              ht: HTF(n.t, n.L),
              t: n.t,
              lv: n.L,
              title: `${BUILDING_INFO[n.t]?.n || 'อาคารสำนัก'} Lv.${n.L}`,
              upgrade: true,
              pay: n.pay,
              fn: () => {
                if (!b.dead) {
                  b.l = n.L;
                  this.setB(b);
                  this.cb.pop(b.x, b.z, `⬆️Lv${n.L}`);
                }
              },
            };
          } else {
            const c = this.placeTile(n.t, free);
            if (!c) continue;
            jj = {
              x: c[0] - 3.5,
              z: c[1] - 3.5,
              c: [0, 0],
              ht: HTF(n.t, 1),
              t: n.t,
              lv: 1,
              title: `${BUILDING_INFO[n.t]?.n || 'อาคารสำนัก'} Lv.1`,
              upgrade: false,
              pay: n.pay,
              fn: () => {
                this.addB(c[0], c[1], n.t, 1);
                if (NM[n.t]) this.cb.toast(NM[n.t]);
              },
            };
          }
        } else {
          const c = this.placeTile(o.t, sfree);
          if (!c) continue;
          jj = {
            x: c[0] - 3.5,
            z: c[1] - 3.5,
            c: COSTB[o.t] || [4, 2],
            t: o.t,
            lv: 1,
            title: BUILDING_INFO[o.t]?.n || 'สิ่งปลูกสร้าง',
            upgrade: false,
            fn: () => {
              this.addB(c[0], c[1], o.t, 1);
              if (NM[o.t]) this.cb.toast(NM[o.t]);
            },
          };
        }
        if (jj && this.wood >= jj.c[0] && this.stone >= jj.c[1]) {
          j = jj;
          break;
        }
      }
      }
    }
    if (!j) return false;
    if (this.wood < j.c[0] || this.stone < j.c[1]) {
      if (j.rb) this.rq.unshift(j.rb);
      return false;
    }
    this.job = j;
    let bv: VillagerEntity | null = null;
    let bd = 1e9;
    for (const v of this.vs) {
      if (this.isDiscipleAvailableToBuild(v)) {
        const q = v.sx?.quest;
        const hasActiveQuest = !!(q && q.cur < q.target);
        const buildAffinity =
          (v.wk === 1 ? 12 : v.sx?.ln === 5 ? 6 : 0) -
          (v.tr ? 25 : 0) -
          (hasActiveQuest ? 15 : 0);
        const d = Math.hypot(v.m.position.x - j.x, v.m.position.z - j.z) - buildAffinity;
        if (d < bd) {
          bd = d;
          bv = v;
        }
      }
    }
    if (bv) {
      this.wood -= j.c[0];
      this.stone -= j.c[1];
      if (j.pay) j.pay();
      if (bv.br) this.brEnd(bv);
      if (bv.fe) {
        if (bv.fe.m && bv.m?.userData?.b) bv.m.userData.b.remove(bv.fe.m);
        bv.fe = null;
      }
      bv.tr = null;
      bv.zt = null;
      bv.zp = null;
      bv.pk = null;
      bv.task = null;
      bv.w = bv.n = 0;
      bv.job = j;
      bv.look = rnd(0.5, 1.2);
      bv.lk = null;
      const q =
        j.t === -10
          ? this.sideSpot(j.x, j.z, bv.m.position, 0.78, bv)
          : this.buildingFrontSpot(j.x, j.z, bv.m.position, 0.58, bv);
      bv.tx = q.x;
      bv.tz = q.z;
      bv.jt = 0;
      return true;
    } else {
      this.job = null;
      if (j.rb) this.rq.unshift(j.rb);
      return false;
    }
  }

  public obsList(): ObstacleBox[] {
    if (!this.obcDirty && this.obcAge < 0.35 && this.OBC.length > 0) {
      return this.OBC;
    }
    this.obcDirty = false;
    this.obcAge = 0;
    const O: ObstacleBox[] = [];
    this.OW = [[this.FX, this.FZ, 0.54, 0.54]];
    for (const t of this.tl) {
      const k = `${t.i},${t.j}`;
      if (!this.strm[k] || (t.i === this.FT[0] && t.j === this.FT[1])) continue;
      if (!this.hasBr(t.i, t.j)) this.OW.push([t.x, t.z, 0.5, 0.28]);
      else {
        if (!this.hasBr(t.i - 1, t.j)) this.OW.push([t.x - 0.46, t.z, 0.04, 0.28]);
        if (!this.hasBr(t.i + 1, t.j)) this.OW.push([t.x + 0.46, t.z, 0.04, 0.28]);
      }
    }
    for (const o of this.OW) O.push(o);
    for (const b of this.bl) {
      if (b.t === 26 || b.dead) continue;
      if (b.t === 44) {
        O.push([b.x, b.z, 0.24, 0.24]);
        continue;
      }
      if (b.t === 28 || b.t === 29 || b.t === 30 || (b.t >= 41 && b.t <= 45)) {
        O.push([b.x, b.z, 0.44, 0.44]);
        continue;
      }
      if (DEC.includes(b.t)) {
        const rad =
          b.t === 21 || b.t === 24
            ? 0.44
            : b.t === 25
            ? 0.38
            : b.t === 10 || b.t === 14 || b.t === 22 || b.t === 27
            ? 0.34
            : b.t === 12
            ? 0.28
            : 0.3;
        O.push([b.x, b.z, rad, rad]);
        continue;
      }
      if (b.t === 46) {
        O.push([b.x, b.z, 0.41, 0.41]);
        continue;
      }
      const bRad = b.t === 35 ? 0.39 : 0.46;
      O.push([b.x, b.z, bRad, bRad]);
    }
    if (this.TV && typeof this.TV === 'object') {
      O.push([this.TV.x, this.TV.z, 0.48, 0.48]);
    }
    for (const n of this.nodes) {
      if (n.m.visible && (n.hp > 0 || n.t === 0)) {
        const r = n.t === 0 ? 0.14 : 0.24;
        O.push([n.x, n.z, r, r]);
      }
    }
    for (const o of this.gp) {
      const sc = 0.86 + Math.min(6, o.n) * 0.055;
      const r = (o.t === 1 || o.t === 3 || o.t === 4 ? 0.27 : o.t === 0 ? 0.23 : 0.2) * sc;
      O.push([o.x, o.z, r, r]);
    }
    O.push([this.BX, this.BZ, 0.58, 0.58]);
    if (this.job) O.push([this.job.x, this.job.z, 0.44, 0.44]);
    for (const v of this.vs) {
      const ob = v.sx?.onboard;
      if ((ob?.step === 'gather' || ob?.step === 'house') && ob.hi != null && ob.hj != null) {
        O.push([ob.hi - 3.5, ob.hj - 3.5, 0.4, 0.4]);
      }
    }
    this.OBC = O;
    this.rebuildObsGrid();
    return O;
  }

  private rebuildObsGrid(): void {
    this.obsGrid.clear();
    const pad = 0.9;
    const invCell = 0.5;
    for (let idx = 0; idx < this.OBC.length; idx++) {
      const o = this.OBC[idx];
      const minIx = Math.floor((o[0] - o[2] - pad) * invCell);
      const maxIx = Math.floor((o[0] + o[2] + pad) * invCell);
      const minIz = Math.floor((o[1] - o[3] - pad) * invCell);
      const maxIz = Math.floor((o[1] + o[3] + pad) * invCell);
      for (let ix = minIx; ix <= maxIx; ix++) {
        for (let iz = minIz; iz <= maxIz; iz++) {
          const key = WorldState.hashCell(ix, iz);
          let bucket = this.obsGrid.get(key);
          if (!bucket) {
            bucket = [];
            this.obsGrid.set(key, bucket);
          }
          bucket.push(o);
        }
      }
    }
  }

  private queryObsNear(x: number, z: number): ObstacleBox[] {
    if (this.OBC.length === 0) {
      this.obsList();
    } else if (this.obsGrid.size === 0) {
      this.rebuildObsGrid();
    }
    const ix = Math.floor(x * 0.5);
    const iz = Math.floor(z * 0.5);
    return this.obsGrid.get(WorldState.hashCell(ix, iz)) || EMPTY_OBS;
  }

  private pushBox(a: THREE.Vector3, ra: number, o: ObstacleBox): void {
    const dx = a.x - o[0];
    const dz = a.z - o[1];
    const qx = Math.max(-o[2], Math.min(o[2], dx));
    const qz = Math.max(-o[3], Math.min(o[3], dz));
    const ex = dx - qx;
    const ez = dz - qz;
    const d = Math.hypot(ex, ez);
    if (d >= ra) return;
    if (d > 1e-4) {
      const k = (ra - d) / d;
      a.x += ex * k;
      a.z += ez * k;
    } else {
      const px = o[2] - Math.abs(dx);
      const pz = o[3] - Math.abs(dz);
      if (px < pz) a.x += (dx < 0 ? -1 : 1) * (px + ra);
      else a.z += (dz < 0 ? -1 : 1) * (pz + ra);
    }
  }

  private solid(p: THREE.Vector3, ra: number, OB: ObstacleBox[], ignoreBox?: { x: number; z: number } | null): void {
    for (let i = 0; i < OB.length; i++) {
      const o = OB[i];
      if (ignoreBox && Math.abs(o[0] - ignoreBox.x) < 0.05 && Math.abs(o[1] - ignoreBox.z) < 0.05) continue;
      const dx = p.x - o[0];
      const dz = p.z - o[1];
      const ex = o[2] + ra * 0.9;
      const ez = o[3] + ra * 0.9;
      if (Math.abs(dx) >= ex || Math.abs(dz) >= ez) continue;
      const rawCandidates: [number, number][] = [
        [o[0] + ex + 0.01, p.z],
        [o[0] - ex - 0.01, p.z],
        [p.x, o[1] + ez + 0.01],
        [p.x, o[1] - ez - 0.01],
      ];
      const safeLocal = this.nearestWalkable(p.x, p.z, Math.max(0.1, ra * 0.85));
      if (safeLocal) rawCandidates.push([safeLocal.x, safeLocal.z]);
      const c = rawCandidates.sort(
        (u, w) => Math.hypot(u[0] - p.x, u[1] - p.z) - Math.hypot(w[0] - p.x, w[1] - p.z)
      );
      let ok: [number, number] | null = null;
      for (const q of c) {
        if (!this.onLand(q[0], q[1]) || this.onRiver(q[0], q[1])) continue;
        const nearQ = this.queryObsNear(q[0], q[1]);
        if (nearQ.some((o2) => o2 !== o && Math.abs(q[0] - o2[0]) < o2[2] + ra * 0.9 && Math.abs(q[1] - o2[1]) < o2[3] + ra * 0.9)) {
          continue;
        }
        ok = q;
        break;
      }
      if (!ok) ok = c.find((q) => this.onLand(q[0], q[1]) && !this.onRiver(q[0], q[1])) || c.find((q) => this.onLand(q[0], q[1])) || c[0];
      p.x = ok[0];
      p.z = ok[1];
    }
  }

  public sepPoint(p: THREE.Vector3, ra = 0.14, avoidActors = false): void {
    if (this.OBC.length === 0) this.obsList();
    if (avoidActors) {
      for (let i = 0; i < this.vs.length; i++) {
        const v = this.vs[i];
        if (v.hold || (v.drop || 0) > 0) continue;
        const u = v.m.position;
        const dx = p.x - u.x;
        const dz = p.z - u.z;
        const d = Math.hypot(dx, dz);
        const minD = 0.36;
        if (d < minD) {
          if (d < 1e-4) {
            const ang = i * 2.1;
            p.x += Math.sin(ang) * minD * 0.35;
            p.z += Math.cos(ang) * minD * 0.35;
          } else {
            const push = Math.min(0.06, (minD - d) * 0.35);
            p.x += (dx / d) * push;
            p.z += (dz / d) * push;
          }
        }
      }
    }
    const OB = this.queryObsNear(p.x, p.z);
    for (let i = 0; i < OB.length; i++) this.pushBox(p, ra, OB[i]);
    this.keep(p, Math.max(0.14, ra));
    this.solid(p, ra, this.queryObsNear(p.x, p.z));
    if (this.onRiver(p.x, p.z)) this.keep(p, Math.max(0.14, ra));
  }

  public sepAll(): void {
    if (this.OBC.length === 0) this.obsList();
    const Ls: [THREE.Vector3 & { ghost?: number }, number, boolean, boolean, VillagerEntity][] = [];
    for (const v of this.vs) {
      if (!v.hold && !((v.drop || 0) > 0)) {
        const isEnteringBed = !!(v.br?.k === 'sleep' && v.br.entered);
        const isWorking =
          !v._mv ||
          isEnteringBed ||
          !!v.bedExit ||
          !!(v.job || (v.task && !v.task.drop) || v.tr || v.pk?.td || v.fe || v.proc);
        const isBedSleeping = !!(
          (v.br?.k === 'sleep' && v.br.t > 0) ||
          (v.bedExit && (v.bedExit.wakeT || 0) > 0)
        );
        Ls.push([
          v.m.position as THREE.Vector3 & { ghost?: number },
          0.12,
          isWorking,
          !!(v.ceremonyStill || v.ceremonyFinish || isBedSleeping),
          v,
        ]);
      }
    }

    // Build 1.0m spatial hash grid for O(N) pairwise separation checks
    this.actorGrid.forEach((bucket) => {
      bucket.length = 0;
    });
    for (let i = 0; i < Ls.length; i++) {
      const a = Ls[i][0];
      if ((a.ghost || 0) > 0) continue;
      const key = WorldState.hashCell(Math.floor(a.x), Math.floor(a.z));
      let bucket = this.actorGrid.get(key);
      if (!bucket) {
        bucket = [];
        this.actorGrid.set(key, bucket);
      }
      bucket.push(i);
    }

    // Gentle pairwise separation on Sect Island: stationary/working/ceremony/sleeping actors keep their spot, passersby glide around smoothly
    const minActorDist = 0.34;
    for (let i = 0; i < Ls.length; i++) {
      const [a, , aBusy, aStill, av] = Ls[i];
      if ((a.ghost || 0) > 0) continue;
      const cx = Math.floor(a.x);
      const cz = Math.floor(a.z);
      for (let gx = cx - 1; gx <= cx + 1; gx++) {
        for (let gz = cz - 1; gz <= cz + 1; gz++) {
          const bucket = this.actorGrid.get(WorldState.hashCell(gx, gz));
          if (!bucket || bucket.length === 0) continue;
          for (let bi = 0; bi < bucket.length; bi++) {
            const j = bucket[bi];
            if (j <= i) continue;
            const [b, , bBusy, bStill, bv] = Ls[j];
            if (aStill && bStill) continue;
            if (
              av.br?.k === 'sleep' &&
              bv.br?.k === 'sleep' &&
              av.br.bedB &&
              av.br.bedB === bv.br.bedB &&
              (av.br.entered || bv.br.entered)
            ) {
              continue;
            }
            const dx = a.x - b.x;
            const dz = a.z - b.z;
            const d = Math.hypot(dx, dz);
            const reqD = aBusy && bBusy ? 0.24 : minActorDist;
            if (d < reqD) {
              let nx: number;
              let nz: number;
              if (d < 1e-4) {
                const ang = (i * 2.3 + j * 1.7) % (Math.PI * 2);
                nx = Math.sin(ang);
                nz = Math.cos(ang);
              } else {
                nx = dx / d;
                nz = dz / d;
              }
              const gap = Math.min(0.08, (reqD - d) * 0.55);
              if (aStill && !bStill) {
                b.x -= nx * gap;
                b.z -= nz * gap;
              } else if (!aStill && bStill) {
                a.x += nx * gap;
                a.z += nz * gap;
              } else if (aBusy && !bBusy) {
                b.x -= nx * gap;
                b.z -= nz * gap;
              } else if (!aBusy && bBusy) {
                a.x += nx * gap;
                a.z += nz * gap;
              } else {
                const push = gap * (aBusy && bBusy ? 0.3 : 0.5);
                a.x += nx * push;
                a.z += nz * push;
                b.x -= nx * push;
                b.z -= nz * push;
              }
            }
          }
        }
      }
      if (!aBusy && !aStill && this.masterPos) {
        const dx = a.x - this.masterPos.x;
        const dz = a.z - this.masterPos.z;
        const d = Math.hypot(dx, dz);
        const minMasterDist = 0.36;
        if (d < minMasterDist) {
          if (d < 1e-4) {
            const ang = (i * 2.1) % (Math.PI * 2);
            a.x += Math.sin(ang) * 0.08;
            a.z += Math.cos(ang) * 0.08;
          } else {
            const push = Math.min(0.08, (minMasterDist - d) * 0.5);
            a.x += (dx / d) * push;
            a.z += (dz / d) * push;
          }
        }
      }
      if (
        !aStill &&
        this.ceremonyZone &&
        this.ceremonyZone.actor !== av &&
        !this.ceremonyZone.actors?.has(av)
      ) {
        const cz = this.ceremonyZone;
        const dx = a.x - cz.x;
        const dz = a.z - cz.z;
        const d = Math.hypot(dx, dz);
        if (d < cz.r) {
          const ang = d < 1e-4 ? (i * 2.1) % (Math.PI * 2) : Math.atan2(dx, dz);
          const push = Math.min(0.14, (cz.r - d) * 0.65);
          a.x += Math.sin(ang) * push;
          a.z += Math.cos(ang) * push;
        }
      }
    }

    for (let i = 0; i < Ls.length; i++) {
      const [a, ra, , aStill, av] = Ls[i];
      if (aStill) continue;
      const mcAll = this.manualControl;
      if (
        mcAll.active &&
        mcAll.vsIdx != null &&
        this.vs[mcAll.vsIdx] === av &&
        (mcAll.jumpY > 0.015 || mcAll.jumpT > 0)
      ) {
        continue;
      }
      if ((a.ghost || 0) > 0) {
        // Airborne actors vault freely over buildings, trees, fountain & river; only clamp to island edge
        this.keep(a, 0.12, true);
        continue;
      }
      const ignoreB =
        av.br?.k === 'sleep' && av.br.entered && av.br.bedB
          ? av.br.bedB
          : av.bedExit?.b ?? null;
      const nearObs = this.queryObsNear(a.x, a.z);
      for (let oi = 0; oi < nearObs.length; oi++) {
        const o = nearObs[oi];
        if (ignoreB && Math.abs(o[0] - ignoreB.x) < 0.05 && Math.abs(o[1] - ignoreB.z) < 0.05) continue;
        this.pushBox(a, ra, o);
      }
      this.keep(a, 0.16, false);
      this.solid(a, ra, this.queryObsNear(a.x, a.z), ignoreB);
      if (this.onRiver(a.x, a.z)) this.keep(a, 0.16, false);
    }
  }

  private crossRiverX(p: { x: number; z: number }, tx: number, tz: number, ra: number): number | null {
    const crossOpposite = (p.z - this.FZ) * (tz - this.FZ) < 0;
    const onApproach = Math.abs(p.z - this.FZ) < 0.45 && Math.abs(tz - this.FZ) > 0.25;
    if (!crossOpposite && !onApproach) return null;
    const denom = tz - p.z;
    const f = Math.abs(denom) > 1e-4 ? Math.max(0, Math.min(1, (this.FZ - p.z) / denom)) : 0.5;
    const xc = p.x + (tx - p.x) * f;
    if (!this.onRiver(xc, this.FZ, ra * 0.6)) return null;
    const cs: number[] = [];
    for (const b of this.bl) if (b.t === 26 && !b.dead) cs.push(b.x);
    for (let k = 1; k <= 4; k++) {
      const px = this.FX + k;
      if (this.onLand(px, this.FZ) && (!this.grid[`${this.FT[0] + k},${this.FT[1]}`] || this.hasBr(this.FT[0] + k, this.FT[1]))) {
        cs.push(px);
        break;
      }
    }
    if (!cs.length && this.onLand(this.FX + 0.85, this.FZ)) cs.push(this.FX + 0.85);
    let bx: number | null = null;
    let bd = 1e9;
    for (const x of cs) {
      const dd = Math.hypot(x - p.x, this.FZ - p.z) + Math.hypot(tx - x, tz - this.FZ);
      if (dd < bd) {
        bd = dd;
        bx = x;
      }
    }
    return bx;
  }

  private getTrainLeapWaypoint(
    p: { x: number; z: number },
    tx: number,
    tz: number
  ): [number, number] | null {
    const voidMidZ = this.yardStartJ - 4.5;
    const pYard = p.z >= voidMidZ;
    const tYard = tz >= voidMidZ;
    if (pYard === tYard) return null;

    const prefX = Math.max(-0.36, Math.min(0.36, (pYard ? tx : p.x) * 0.25));
    const sealZ = pYard ? this.arenaPadZ : this.southLeapZ;
    let laneX = prefX;
    if (!this.isWalkable(laneX, sealZ, 0.12)) {
      for (const cx of [0, -0.32, 0.32, -0.5, 0.5]) {
        if (this.isWalkable(cx, sealZ, 0.1)) {
          laneX = cx;
          break;
        }
      }
    }
    return [laneX, sealZ];
  }

  public tryTriggerTrainCloudStep(p: GhostPoint, tx: number, tz: number, windScale = 0.68): boolean {
    if ((p.ghost || 0) > 0) return false;
    const voidMidZ = this.yardStartJ - 4.5;
    const pYard = p.z >= voidMidZ;
    const tYard = tz >= voidMidZ;
    if (pYard === tYard) return false;

    const srcZ = pYard ? this.arenaPadZ : this.southLeapZ;
    if (Math.hypot(p.x, p.z - srcZ) > 0.62) return false;

    const landX = Math.max(-0.32, Math.min(0.32, (pYard ? tx : p.x) * 0.22));
    const landZ = tYard ? this.arenaPadZ : this.southLeapZ;
    const dist = Math.hypot(landX - p.x, landZ - p.z);
    const dur = Math.max(0.56, Math.min(0.76, dist / 2.5));

    p.ghostH = 0.72;
    p.ghostDur = dur;
    p.ghost = dur;
    p.ghostVoidLeap = 1;
    p.ghostLandX = landX;
    p.ghostLandZ = landZ;
    p.ghostExt = 0;
    p.windT = 0.08;
    p.anc = null;
    p.anT = 0;
    p.progT = 0;
    p.bestTargetD = null;
    p.stk = 0;
    p.anDetour = 0;

    if (this.sectIslandVisible) {
      this.fx.jumpWind(p.x, this.jy(p), p.z, 0x7ae8ff, windScale, 'takeoff');
      this.fx.burst(p.x, this.jy(p) + 0.16, p.z, 0x8ef5ff, 6, 0.9, 0.042);
    }
    this.cb.sfx?.('jump', p.x, p.z, { vol: 0.52, pitch: 1.12 });
    return true;
  }

  public steer(
    p: GhostPoint,
    ux: number,
    uz: number,
    ra: number,
    d: number,
    land: boolean,
    targetX?: number,
    targetZ?: number,
    dt = 0.016,
    actorSelf?: VillagerEntity
  ): [number, number] {
    let tx0 = targetX ?? p.x + ux * d;
    let tz0 = targetZ ?? p.z + uz * d;
    const trainWp = land ? this.getTrainLeapWaypoint(p, tx0, tz0) : null;
    if (trainWp) {
      tx0 = trainWp[0];
      tz0 = trainWp[1];
      const wdx = tx0 - p.x;
      const wdz = tz0 - p.z;
      const wd = Math.hypot(wdx, wdz);
      if (wd > 1e-4) {
        ux = wdx / wd;
        uz = wdz / wd;
        d = wd;
      }
    }
    const cx = this.crossRiverX(p, tx0, tz0, ra);
    if (cx != null) {
      const exitZ = this.FZ + (tz0 >= this.FZ ? 0.44 : -0.44);
      const dx = cx - p.x;
      const dz = Math.abs(p.x - cx) < 0.28 ? exitZ - p.z : this.FZ - p.z;
      const l = Math.hypot(dx, dz) || 1;
      ux = dx / l;
      uz = dz / l;
    }

    // Gentle tangential + repulsive steering around neighboring actors on Sect Island
    // Keep straight corridor alignment when entering/exiting a bed slot
    const inBedCorridor = !!((actorSelf?.br?.k === 'sleep' && actorSelf.br.entered) || actorSelf?.bedExit);
    if (d > 0.34 && !inBedCorridor) {
      let pax = 0;
      let paz = 0;
      const avoidR = 0.48;
      for (let i = 0; i < this.vs.length; i++) {
        const u = this.vs[i];
        if (u === actorSelf || u.hold || (u.drop || 0) > 0) continue;
        const up = u.m.position;
        if (Math.hypot(up.x - tx0, up.z - tz0) < 0.28) continue;
        const adx = p.x - up.x;
        const adz = p.z - up.z;
        const ad = Math.hypot(adx, adz);
        if (ad > 1e-4 && ad < avoidR) {
          const w = ((avoidR - ad) / avoidR) * (u._mv ? 0.55 : 0.9);
          const rx = adx / ad;
          const rz = adz / ad;
          // Push slightly outward + slide tangentially along the side matching current heading
          const side = ux * -rz + uz * rx >= 0 ? 1 : -1;
          pax += (rx * 0.65 - rz * side * 0.55) * w;
          paz += (rz * 0.65 + rx * side * 0.55) * w;
        }
      }
      if (actorSelf && this.masterPos && Math.hypot(this.masterPos.x - tx0, this.masterPos.z - tz0) >= 0.3) {
        const adx = p.x - this.masterPos.x;
        const adz = p.z - this.masterPos.z;
        const ad = Math.hypot(adx, adz);
        if (ad > 1e-4 && ad < 0.5) {
          const w = ((0.5 - ad) / 0.5) * 0.95;
          const rx = adx / ad;
          const rz = adz / ad;
          const side = ux * -rz + uz * rx >= 0 ? 1 : -1;
          pax += (rx * 0.65 - rz * side * 0.55) * w;
          paz += (rz * 0.65 + rx * side * 0.55) * w;
        }
      }
      if (
        actorSelf &&
        this.ceremonyZone &&
        this.ceremonyZone.actor !== actorSelf &&
        !this.ceremonyZone.actors?.has(actorSelf) &&
        !actorSelf.ceremonyStill
      ) {
        const cz = this.ceremonyZone;
        const adx = p.x - cz.x;
        const adz = p.z - cz.z;
        const ad = Math.hypot(adx, adz);
        const avoidZ = cz.r + 0.36;
        if (ad > 1e-4 && ad < avoidZ) {
          const w = ((avoidZ - ad) / avoidZ) * 1.45;
          const rx = adx / ad;
          const rz = adz / ad;
          const side = ux * -rz + uz * rx >= 0 ? 1 : -1;
          pax += (rx * 0.72 - rz * side * 0.8) * w;
          paz += (rz * 0.72 + rx * side * 0.8) * w;
        }
      }
      if (pax !== 0 || paz !== 0) {
        const ax = ux + pax;
        const az = uz + paz;
        const al = Math.hypot(ax, az);
        if (al > 1e-4) {
          ux = ax / al;
          uz = az / al;
        }
      }
    }

    const a0 = Math.atan2(ux, uz);
    const maxLook = ra + 0.6;
    const L = Math.min(maxLook, d < 1.0 ? Math.max(0.24, d * 0.88) : maxLook);
    if (p.ss == null) p.ss = Math.random() < 0.5 ? -1 : 1;
    const checkBuildings = !((p.ghost || 0) > 0);
    const ignoreBedB =
      actorSelf?.br?.k === 'sleep' && actorSelf.br.entered && actorSelf.br.bedB
        ? (actorSelf.br.bedB as BuildingEntry)
        : actorSelf?.bedExit?.b ?? null;
    const bk = (a: number) => {
      const sx = Math.sin(a);
      const sz = Math.cos(a);
      for (const distScale of [0.3, 0.64, 1]) {
        const x = p.x + sx * L * distScale;
        const z = p.z + sz * L * distScale;
        if (land && !this.onLand(x, z)) return true;
        if (this.onRiver(x, z, ra * 0.45)) return true;
        if (checkBuildings) {
          const OB = this.queryObsNear(x, z);
          for (let oi = 0; oi < OB.length; oi++) {
            const o = OB[oi];
            if (ignoreBedB && Math.abs(o[0] - ignoreBedB.x) < 0.05 && Math.abs(o[1] - ignoreBedB.z) < 0.05) {
              continue;
            }
            if (
              Math.abs(tx0 - o[0]) < o[2] + ra * 0.85 &&
              Math.abs(tz0 - o[1]) < o[3] + ra * 0.85 &&
              Math.hypot(p.x - tx0, p.z - tz0) <= Math.max(o[2], o[3]) + ra + 0.28
            ) {
              continue;
            }
            if (Math.abs(x - o[0]) < o[2] + ra && Math.abs(z - o[1]) < o[3] + ra) return true;
          }
        } else {
          for (const o of this.OW) if (Math.abs(x - o[0]) < o[2] + ra && Math.abs(z - o[1]) < o[3] + ra) return true;
        }
      }
      return false;
    };

    let a = a0;
    if (bk(a0)) {
      let bestAng: number | null = null;
      let bestScore = -1e9;
      // Score candidate detour rays across both sides so edge corners never trap actors in a wrong-way bias
      for (const m of [0.38, 0.76, 1.16, 1.56, 1.98, 2.45, 2.9]) {
        for (const sg of [p.ss, -p.ss]) {
          const candA = a0 + sg * m;
          if (!bk(candA)) {
            const sideBias = sg === p.ss ? 0.22 : 0;
            const sc = Math.cos(m) + sideBias - m * 0.22;
            if (sc > bestScore) {
              bestScore = sc;
              bestAng = candA;
            }
          }
        }
        if (bestAng !== null && m <= 0.78) break;
      }
      if (bestAng !== null) {
        const diff = Math.atan2(Math.sin(bestAng - a0), Math.cos(bestAng - a0));
        if (Math.abs(diff) > 0.2) p.ss = diff >= 0 ? 1 : -1;
        a = bestAng;
      } else {
        // Boxed in: choose probe direction with maximum clearance from nearest obstacle
        let bestClear = -1e9;
        for (let k = 0; k < 12; k++) {
          const ca = (k / 12) * Math.PI * 2;
          const px = p.x + Math.sin(ca) * 0.35;
          const pz = p.z + Math.cos(ca) * 0.35;
          if (land && !this.onLand(px, pz)) continue;
          if (this.onRiver(px, pz, ra * 0.35)) continue;
          let minGap = 1e9;
          const nearObs = this.queryObsNear(px, pz);
          for (let oi = 0; oi < nearObs.length; oi++) {
            const o = nearObs[oi];
            if (ignoreBedB && Math.abs(o[0] - ignoreBedB.x) < 0.05 && Math.abs(o[1] - ignoreBedB.z) < 0.05) continue;
            minGap = Math.min(minGap, Math.hypot(px - o[0], pz - o[1]) - Math.max(o[2], o[3]));
          }
          if (minGap > bestClear) {
            bestClear = minGap;
            a = ca;
          }
        }
      }
    }

    const tx = Math.sin(a);
    const tz = Math.cos(a);
    const rate = d < 0.3 ? 22 : 13;
    const kSmooth = 1 - Math.exp(-rate * Math.max(0.008, dt));
    p.sdx = p.sdx == null ? tx : p.sdx + (tx - p.sdx) * kSmooth;
    p.sdz = p.sdz == null ? tz : p.sdz + (tz - p.sdz) * kSmooth;
    const n = Math.hypot(p.sdx, p.sdz) || 1;
    return [p.sdx / n, p.sdz / n];
  }

  private getTileSurfaceY(x: number, z: number): number {
    const ti = Math.round(x + 3.5);
    const tj = Math.round(z + 3.5);
    const tile = this.land[`${ti},${tj}`];
    let tileTop = 0;
    if (tile) {
      if (tile.isTrainZone) {
        return 0.028;
      }
      const mi = ((ti % 3) + 3) % 3;
      const mj = ((tj % 3) + 3) % 3;
      const stepIdx = mi * 3 + mj;
      const microStep = -0.04 + stepIdx * 0.005;
      const hasStreetStones = !!(tile.props?.visible && (mi === 0 || mj === 0));
      tileTop = microStep + (hasStreetStones ? 0.018 : 0);
    }
    const rPlaza = Math.hypot(x - this.FX, z - this.FZ);
    if (rPlaza < 1.54 && !this.onRiver(x, z, 0)) {
      const plazaY =
        rPlaza <= 1.38
          ? 0.032
          : lerp(0.032, Math.max(0.02, tileTop), (rPlaza - 1.38) / 0.16);
      return Math.max(tileTop, plazaY);
    }
    return tileTop;
  }

  public jy(p: { x: number; z: number }): number {
    const d = Math.abs(p.z - this.FZ);
    if (d < 0.52) {
      const ti = Math.round(p.x + 3.5);
      if (this.hasBr(ti, this.FT[1]) && Math.abs(p.x - (ti - 3.5)) < 0.38) {
        if (d <= 0.41) {
          return 0.096 + Math.cos(Math.min(1, d / 0.4725) * (Math.PI / 2)) * 0.11;
        }
        const edgeBridgeY = 0.096 + Math.cos((0.41 / 0.4725) * (Math.PI / 2)) * 0.11;
        const u = Math.max(0, Math.min(1, (0.52 - d) / 0.11));
        const tileY = this.getTileSurfaceY(p.x, p.z);
        return tileY + (edgeBridgeY - tileY) * u;
      }
    }
    return this.getTileSurfaceY(p.x, p.z);
  }

  public getBuildingBedSpots(
    b: BuildingEntry,
    isVillager: boolean,
    actor?: VillagerEntity
  ): {
    idx: number;
    sleepX: number;
    sleepZ: number;
    entryX: number;
    entryZ: number;
    bedYaw: number;
    topY: number;
  }[] {
    if (!b || b.dead || !b.in) return [];
    const slots = (b.in.userData?.bedSlots || []) as BedSlotMeta[];
    if (!slots.length) return [];
    const yaw = b.in.rotation.y || 0;
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const gScale = isVillager
      ? typeof actor?.m?.userData?.baseScale === 'number'
        ? actor.m.userData.baseScale
        : 0.69
      : 0.37;
    const hScale = isVillager
      ? actor?.m?.userData?.b?.scale?.y || 1
      : actor?.sx?.look?.heightScale || 1;
    const crownH = isVillager ? 0.785 : 1.44;
    const bodySpan = gScale * hScale * crownH;
    return slots.map((sl, idx) => {
      const sleepLx = sl.lx;
      const targetCrownZ = sl.pillowLz - 0.022;
      const footLimit = (sl.footInnerLz ?? (b.t === 46 ? 0.328 : 0.331)) - 0.012;
      const sleepLz = Math.min(footLimit, targetCrownZ + bodySpan);
      return {
        idx,
        sleepX: b.x + sleepLx * c + sleepLz * s,
        sleepZ: b.z - sleepLx * s + sleepLz * c,
        entryX: b.x + sl.entryLx * c + sl.entryLz * s,
        entryZ: b.z - sl.entryLx * s + sl.entryLz * c,
        bedYaw: yaw + sl.bedYawLocal,
        topY: sl.topY,
      };
    });
  }

  public isBedSlotBusy(b: BuildingEntry, bedIdx: number, exclude?: VillagerEntity): boolean {
    return this.vs.some(
      (u) =>
        u !== exclude &&
        ((u.riftExit?.destSt === 'heal' &&
          u.riftExit.sleepBedB === b &&
          (u.riftExit.sleepBedIdx ?? 0) === bedIdx) ||
          (!u.hold &&
            ((u.br?.k === 'sleep' && u.br.bedB === b && u.br.bedIdx === bedIdx) ||
              (u.sx?.rt?.dst?.bedB === b && u.sx.rt.dst.bedIdx === bedIdx))))
    );
  }

  public vacateBedSlot(b: BuildingEntry, bedIdx: number, exclude?: VillagerEntity): void {
    for (const u of this.vs) {
      if (u === exclude || u.hold) continue;
      if (u.br?.k === 'sleep' && u.br.bedB === b && (u.br.bedIdx ?? 0) === bedIdx) {
        this.brEnd(u);
      }
      if (u.sx?.rt?.dst?.bedB === b && (u.sx.rt.dst.bedIdx ?? 0) === bedIdx) {
        u.sx.rt.dst = null;
      }
    }
  }

  public brEnd(v: VillagerEntity): void {
    const prev = v.br;
    v.br = null;
    v.w = v.n = 0;
    if (prev?.k === 'sleep' && prev.bedB && prev.entryX != null && prev.entryZ != null && !v.hold) {
      const p = v.m.position;
      if (Math.hypot(p.x - prev.bedB.x, p.z - prev.bedB.z) < 0.72) {
        const wasLying = (prev.t || 0) > 0.04;
        const wakeDur = wasLying ? 0.32 : 0;
        v.bedExit = {
          x: prev.entryX,
          z: prev.entryZ,
          b: prev.bedB,
          t: 2.6,
          wakeT: wakeDur,
          wakeDur,
          bedY: prev.bedY,
          bedYaw: prev.bedYaw,
        };
        v.tx = wakeDur > 0 ? p.x : prev.entryX;
        v.tz = wakeDur > 0 ? p.z : prev.entryZ;
        v._arrived = wakeDur > 0;
      }
    }
  }

  public assignFreeHouseBed(
    v: VillagerEntity,
    duration: number,
    preferHouses?: BuildingEntry[],
    allowOtherHouses = true
  ): boolean {
    const candidates: BuildingEntry[] = [];
    const seen = new Set<BuildingEntry>();
    const pushHouse = (b?: BuildingEntry | null) => {
      if (!b || b.dead || seen.has(b)) return;
      seen.add(b);
      candidates.push(b);
    };
    if (preferHouses) {
      for (const b of preferHouses) pushHouse(b);
    }
    for (const b of this.bl) {
      if (b.t === 28 && !b.dead) pushHouse(b);
    }
    if (allowOtherHouses) {
      for (const b of this.bl) {
        if (b.t === 46 && !b.dead) pushHouse(b);
      }
    }
    for (const house of candidates) {
      const bedSpots = this.getBuildingBedSpots(house, v.wk === 1, v);
      const freeBed = bedSpots.find((bs) => !this.isBedSlotBusy(house, bs.idx, v));
      if (freeBed) {
        v.br = {
          k: 'sleep',
          x: freeBed.entryX,
          z: freeBed.entryZ,
          entryX: freeBed.entryX,
          entryZ: freeBed.entryZ,
          bedX: freeBed.sleepX,
          bedZ: freeBed.sleepZ,
          bedYaw: freeBed.bedYaw,
          bedY: freeBed.topY,
          bedB: house,
          bedIdx: freeBed.idx,
          entered: false,
          hubX: house.x,
          hubZ: house.z,
          t: 0,
          d: duration,
          to: 18,
          o: (Math.random() * 5) | 0,
        };
        v.task = null;
        v.w = v.n = 0;
        return true;
      }
    }
    return false;
  }

  public brStart(v: VillagerEntity, p: THREE.Vector3, tiredRest = false): void {
    const clearSpot = (X: number, Z: number) =>
      this.onLand(X, Z) &&
      !this.onRiver(X, Z, 0.12) &&
      !this.queryObsNear(X, Z).some((o) => Math.abs(X - o[0]) < o[2] + 0.16 && Math.abs(Z - o[1]) < o[3] + 0.16);

    if (v.br && !v.job && v.tea) {
      v.tea = 0;
    }
    if (v.wk === 1 && tiredRest && this.assignFreeHouseBed(v, rnd(4.8, 7.2))) {
      return;
    }
    if (v.wk === 1 && !tiredRest && Math.random() < 0.45 && this.assignFreeHouseBed(v, rnd(3.8, 5.8))) {
      return;
    }
    const fr = this.vs.filter(
      (u) =>
        u !== v &&
        !u.br &&
        !u.pk &&
        !u.job &&
        !u.carry &&
        !u.hold &&
        !u.tr &&
        !u.fe &&
        !((u.drop || 0) > 0) &&
        (!u.sx || (u.sx.st === 'home' && !u.sx.dao && !u.sx.as && !u.sx.ko))
    );
    const op: [string, number][] = tiredRest
      ? [
          ['sit', 6],
          ['drink', 3],
          ['stretch', 2],
        ]
      : [
          ['sit', 3],
          ['drink', 3],
          ['stretch', 3],
          ['look', 2.5],
        ];
    if (!tiredRest && fr.length) op.push(['chat', 5]);
    if (this.food > 5) op.push(['eat', tiredRest ? 3.5 : 2]);
    if (!tiredRest && this.popN >= 3 && this.food > 15) op.push(['dance', 1.6]);
    let sm = 0;
    for (const q of op) sm += q[1];
    let r = Math.random() * sm;
    let k = 'sit';
    for (const q of op) {
      if ((r -= q[1]) <= 0) {
        k = q[0];
        break;
      }
    }
    if (k === 'chat') {
      const u = pick(fr);
      const a = u.m.position;
      const dx = a.x - p.x;
      const dz = a.z - p.z;
      const l = Math.hypot(dx, dz) || 1;
      const baseA = Math.atan2(dz / l, dx / l);
      const mx = (p.x + a.x) / 2;
      const mz = (p.z + a.z) / 2;
      const dd = rnd(7, 11);
      for (const off of [0, 0.78, -0.78, 1.57]) {
        const ux = Math.cos(baseA + off);
        const uz = Math.sin(baseA + off);
        const ax = mx - ux * 0.34;
        const az = mz - uz * 0.34;
        const bx = mx + ux * 0.34;
        const bz = mz + uz * 0.34;
        if (clearSpot(ax, az) && clearSpot(bx, bz)) {
          v.br = { k, x: ax, z: az, t: 0, d: dd, to: 12, p: u, o: 0 };
          u.br = { k, x: bx, z: bz, t: 0, d: dd, to: 12, p: v, o: 1 };
          u.task = null;
          u.w = u.n = 0;
          v.task = null;
          v.w = v.n = 0;
          return;
        }
      }
      k = 'look';
    }
    let x: number | undefined;
    let z: number | undefined;
    let hubX: number | undefined;
    let hubZ: number | undefined;
    let d = rnd(3.5, 6);
    if (v.wk === 1 && (tiredRest || (k === 'sit' && Math.random() < 0.5))) {
      if (this.assignFreeHouseBed(v, tiredRest ? rnd(4.8, 7.2) : rnd(3.8, 5.8))) {
        return;
      }
      const dorms = this.bl.filter((b) => (b.t === 28 || b.t === 46) && !b.dead);
      if (tiredRest && dorms.length) {
        const dorm = dorms[0];
        const fq = this.buildingFrontSpot(dorm.x, dorm.z, p, 0.58, v, dorm);
        if (clearSpot(fq.x, fq.z)) {
          x = fq.x;
          z = fq.z;
          hubX = dorm.x;
          hubZ = dorm.z;
          k = k === 'eat' ? 'eat' : 'sit';
          d = rnd(7, 11);
        } else {
          const baseAng = Math.atan2(p.x - dorm.x, p.z - dorm.z);
          const rings = [0.62, 0.78, 0.96];
          outerDorm: for (const dist of rings) {
            for (let s = 0; s < 12; s++) {
              const ang = baseAng + (s / 12) * Math.PI * 2;
              const qx = dorm.x + Math.sin(ang) * dist;
              const qz = dorm.z + Math.cos(ang) * dist;
              if (!clearSpot(qx, qz)) continue;
              const clash = this.vs.some(
                (u) => u !== v && u.br && Math.hypot(u.br.x - qx, u.br.z - qz) < 0.42
              );
              if (!clash) {
                x = qx;
                z = qz;
                hubX = dorm.x;
                hubZ = dorm.z;
                k = k === 'eat' ? 'eat' : 'sit';
                d = rnd(7, 11);
                break outerDorm;
              }
            }
          }
        }
      }
    }
    if (x === undefined || z === undefined) {
      if (k === 'drink') {
        const q = this.sideSpot(this.FX, this.FZ, p, 0.84, v);
        if (
          this.grid[`${Math.round(q.x + 3.5)},${Math.round(q.z + 3.5)}`] ||
          !this.onLand(q.x, q.z) ||
          this.onRiver(q.x, q.z, 0.08) ||
          (this.ceremonyZone && Math.hypot(q.x - this.ceremonyZone.x, q.z - this.ceremonyZone.z) < this.ceremonyZone.r + 0.1)
        ) {
          k = 'look';
          const w = this.spot();
          x = w.x;
          z = w.z;
        } else {
          x = q.x;
          z = q.z;
        }
      } else {
        const q = this.spot();
        x = q.x;
        z = q.z;
        if (k === 'sit' || k === 'eat') d = rnd(6, 10);
        if (k === 'dance') d = rnd(4, 6.5);
      }
    }
    v.br = { k, x, z, t: 0, d, to: 12, o: (Math.random() * 5) | 0, ...(hubX != null ? { hubX, hubZ } : {}) };
    v.task = null;
    v.w = v.n = 0;
  }

  private brPose(v: VillagerEntity, p: THREE.Vector3, dt: number) {
    const b = v.br;
    const o = {
      a0: 0,
      a1: 0,
      az0: 0,
      az1: 0,
      ay0: 0,
      ay1: 0,
      ea0: 0,
      ea1: 0,
      lz0: 0,
      lz1: 0,
      ln: 0,
      by: 0,
      rz: 0,
      hop: 0,
      sitL: 0,
      sw: 0,
    };
    if (!b) return o;
    const k = b.k;
    const adt = dt / 0.36;
    const cl = (x: number) => Math.max(0, Math.min(1, x));
    const ss = (x: number) => {
      x = cl(x);
      return x * x * (3 - 2 * x);
    };
    if (!(b.t > 0)) {
      b.t = 0.001;
      b.at = 0;
      b.yaw = b.hubX != null && b.hubZ != null ? Math.atan2(b.hubX - p.x, b.hubZ - p.z) : v.m.rotation.y;
      const ic: Record<string, string> = { sleep: '😴', sit: '🧘', eat: '🍞', stretch: '🥱', look: '👀', dance: '🎵', drink: '💧', chat: '💬', teachat: '🍵' };
      if (ic[k]) this.cb.pop(p.x, p.z, ic[k]);
    }
    b.t += dt;
    b.at = (b.at || 0) + adt;
    const t = b.t;
    const e = Math.min(ss(t / 0.2), ss((b.d - t) / 0.2));
    const br = Math.sin(this.atime * 2.2) * 0.02;
    if (t >= b.d) {
      if (v.wk === 1 && v.tired && (v.stamina || 0) < (v.maxStamina || 100) * 0.96) {
        b.d += 2.0;
      } else {
        if (k === 'chat' || k === 'drink' || k === 'teachat') {
          this.cb.pop(p.x, p.z, k === 'drink' ? '😋' : '😄');
        }
        this.brEnd(v);
        return o;
      }
    }
    if (k === 'sleep') {
      if (b.bedX != null && b.bedZ != null) {
        const settleK = Math.min(1, dt * 10);
        p.x = lerp(p.x, b.bedX, settleK);
        p.z = lerp(p.z, b.bedZ, settleK);
      }
      if (b.bedYaw != null) {
        turn(v.m, b.bedYaw, adt * 10);
      }
      const buildScale = v.m.userData?.b?.scale?.z || 1;
      const breath = Math.sin(this.atime * 1.9) * 0.006;
      o.ln = (-Math.PI * 0.5 + 0.085) * e;
      o.by = 0.064 * buildScale * e + breath * e;
      o.sitL = 0.11 * e;
      o.a0 = (-0.12 + breath * 1.6) * e;
      o.a1 = (-0.18 - breath * 1.6) * e;
      const zSlot = Math.floor(b.t / 4.2);
      if (zSlot > (b._zPop || 0)) {
        b._zPop = zSlot;
        this.cb.pop(p.x, p.z, '💤');
      }
    } else if (k === 'sit') {
      if (b.hubX != null && b.hubZ != null) {
        turn(v.m, Math.atan2(b.hubX - p.x, b.hubZ - p.z), adt * 7);
      }
      const breath = Math.sin(this.atime * 1.85 + (b.o || 0) * 1.35);
      // Serene lotus qi cultivation cycle: gentle Dantian mudra -> smooth chest-rise qi gather -> calm settle
      const cycle = ((b.at + (b.o || 0) * 1.15) % 6.8);
      const liftU =
        cycle > 3.2 && cycle < 6.2 && e > 0.85
          ? ss((cycle - 3.2) / 0.85) * ss((6.2 - cycle) / 0.95)
          : 0;
      o.by = (-0.205 + liftU * 0.014 + breath * 0.005) * e;
      o.sitL = -1.42 * e;
      o.lz0 = -0.31 * e;
      o.lz1 = 0.31 * e;
      o.ln = (0.068 - 0.042 * liftU + breath * 0.02) * e;
      o.a0 = (-0.78 - 0.34 * liftU + breath * 0.038) * e;
      o.a1 = (-0.78 - 0.34 * liftU + breath * 0.038) * e;
      o.ay0 = lerp(0.26, 0.14, liftU) * e;
      o.ay1 = -lerp(0.26, 0.14, liftU) * e;
      o.az0 = lerp(0.33, 0.22, liftU) * e;
      o.az1 = -lerp(0.33, 0.22, liftU) * e;
      o.ea0 = lerp(-0.54, -0.76, liftU) * e;
      o.ea1 = lerp(-0.54, -0.76, liftU) * e;
      if (this.sectIslandVisible && !v.wk && e > 0.85 && Math.random() < dt * (1.25 + liftU * 1.4)) {
        const ang = Math.random() * Math.PI * 2;
        const rad = 0.14 + Math.random() * 0.14;
        const wispCol = liftU > 0.35 ? 0xffe49a : 0x9ef5e2;
        this.fx.qiWisp(
          p.x + Math.cos(ang) * rad,
          p.y + 0.12 + liftU * 0.1,
          p.z + Math.sin(ang) * rad,
          wispCol,
          0.72,
          0.32
        );
      }
    } else if (k === 'eat') {
      if (b.hubX != null && b.hubZ != null) {
        turn(v.m, Math.atan2(b.hubX - p.x, b.hubZ - p.z), adt * 7);
      }
      o.by = -0.2 * e;
      o.sitL = -1.42 * e;
      o.lz0 = -0.15 * e;
      o.lz1 = 0.15 * e;
      o.ln = 0.14 * e + br;
      const q = Math.sin(this.atime * 4.5) * 0.5 + 0.5;
      o.a1 = -0.6 - 1.7 * q * e;
      o.a0 = -0.5 * e;
    } else if (k === 'teachat') {
      const peer = b.p as VillagerEntity | undefined;
      const peerAlive = !!(peer && peer.br && !peer.hold && !((peer.drop || 0) > 0));
      if (!peerAlive && b.p) {
        b.p = undefined;
      }
      if (peerAlive && peer) {
        const pp = peer.m.position;
        turn(v.m, Math.atan2(pp.x - p.x, pp.z - p.z), adt * 8);
      } else if (b.hubX != null && b.hubZ != null) {
        turn(v.m, Math.atan2(b.hubX - p.x, b.hubZ - p.z), adt * 7);
      }
      o.by = -0.2 * e;
      o.sitL = -1.45 * e;
      const slot = Math.floor(this.atime / 2.1 + b.o);
      const mode = ((slot % 3) + 3) % 3; // 0: talking/gesturing, 1: sipping tea, 2: nodding/listening
      if (mode === 0) {
        o.ln = (0.1 + Math.sin(this.atime * 7.5) * 0.05) * e;
        o.a0 = (-0.52 + Math.sin(this.atime * 7.2) * 0.34) * e;
        o.a1 = (-0.98 + Math.cos(this.atime * 6.6) * 0.42) * e;
        o.rz = Math.sin(this.atime * 4.2) * 0.05 * e;
      } else if (mode === 1) {
        const phase = ((this.atime / 2.1 + b.o) % 1);
        const sip = ss(phase / 0.28) * (1 - ss((phase - 0.68) / 0.32));
        o.ln = (0.14 - 0.05 * sip) * e + br;
        o.a0 = -0.62 * e;
        o.a1 = (-0.58 * (1 - sip) - 2.45 * sip + Math.sin(this.atime * 8) * 0.06 * sip) * e;
      } else {
        o.ln = (0.1 + Math.sin(this.atime * 5.2) * 0.08) * e;
        o.a0 = (-0.42 + Math.sin(this.atime * 3.2) * 0.14) * e;
        o.a1 = (-1.15 + Math.sin(this.atime * 3.8) * 0.18) * e;
      }
      if (b.ls !== slot) {
        b.ls = slot;
        if (Math.random() < 0.55) {
          this.cb.pop(p.x, p.z, mode === 1 ? '🍵' : peerAlive ? (mode === 0 ? '💬' : '😄') : pick(['🍵', '💬', '😊']));
        }
      }
    } else if (k === 'stretch') {
      if (b.hubX != null && b.hubZ != null) {
        turn(v.m, Math.atan2(b.hubX - p.x, b.hubZ - p.z), adt * 7);
      }
      const pr = t / b.d;
      const up = ss(pr / 0.2) * (1 - ss((pr - 0.45) / 0.12));
      const dn = ss((pr - 0.5) / 0.15) * (1 - ss((pr - 0.88) / 0.12));
      o.a0 = o.a1 = -3.0 * up - 0.15 * dn;
      o.ln = -0.28 * up + 1.0 * dn;
      o.rz = Math.sin(this.atime * 2.8) * 0.1 * up;
    } else if (k === 'look') {
      o.a1 = -2.2 * e;
      o.a0 = -0.12 * e;
      o.ln = 0.06 * e;
      const baseLookYaw = b.hubX != null && b.hubZ != null ? Math.atan2(b.hubX - p.x, b.hubZ - p.z) : (b.yaw ?? v.m.rotation.y);
      turn(v.m, baseLookYaw + Math.sin((b.at || 0) * 1.4) * (b.hubX != null ? 0.55 : 1.2) * e, adt * 12);
    } else if (k === 'dance') {
      const sn = Math.sin(this.atime * 9) * e;
      o.hop = Math.abs(Math.sin(this.atime * 9)) * 0.13 * e;
      o.a0 = -1.5 * e - sn * 1.1;
      o.a1 = -1.5 * e + sn * 1.1;
      o.rz = sn * 0.16;
      o.sw = sn * 0.7;
      v.m.rotation.y += adt * 3.2 * e;
    } else if (k === 'drink') {
      turn(v.m, Math.atan2(this.FX - p.x, this.FZ - p.z), adt * 8);
      const q = ss((t - b.d * 0.45) / 0.28);
      o.ln = 0.85 * e * (1 - 0.7 * q);
      o.a0 = o.a1 = (-1.0 * (1 - q) - 2.2 * q) * e;
      o.a1 += Math.sin(this.atime * 6) * 0.12 * (1 - q) * e;
      o.by = -0.05 * e * (1 - q);
    } else if (k === 'chat') {
      const u = b.p as VillagerEntity;
      if (!u || !u.br || u.br.p !== v) {
        this.cb.pop(p.x, p.z, '👋');
        this.brEnd(v);
        return o;
      }
      const pp = u.m.position;
      turn(v.m, Math.atan2(pp.x - p.x, pp.z - p.z), adt * 8);
      const talk = ((Math.floor(this.atime / 1.6) + b.o) & 1) === 0;
      if (talk) {
        o.a0 = -0.5 + Math.sin(this.atime * 8) * 0.3;
        o.a1 = -1.0 + Math.cos(this.atime * 7) * 0.45;
        o.ln = 0.07 + Math.sin(this.atime * 9) * 0.03;
        if (!b.lt) {
          b.lt = 1;
          if (Math.random() < 0.6) this.cb.pop(p.x, p.z, '💬');
        }
      } else {
        b.lt = 0;
        o.ln = 0.04 + Math.sin(this.atime * 4.5) * 0.05;
        o.a0 = -0.15;
        o.a1 = -1.5 + Math.sin(this.atime * 1.8) * 0.08;
      }
      if (t > b.d - 1) o.hop = Math.abs(Math.sin(this.atime * 12)) * 0.07;
    }
    return o;
  }

  private gather(v: VillagerEntity, p: THREE.Vector3): void {
    const canGather = this.isDiscipleAvailableToGather(v);
    if (!canGather) {
      v.task = null;
      return;
    }
    if (v.task?.drop && (v.task.dropT || 0) > 0) {
      return;
    }
    v.st = 0;
    if (v.carry) {
      const d = this.depot(p, v);
      if (d) {
        const reuseQ =
          v.task?.drop && v.task.q && Math.hypot(v.task.q.x - d.x, v.task.q.z - d.z) < 1.35
            ? v.task.q
            : null;
        const q = reuseQ || this.buildingFrontSpot(d.x, d.z, p, 0.59, v);
        v.task = { drop: 1, q };
        v.tx = q.x;
        v.tz = q.z;
      } else {
        const prev =
          v.task &&
          v.task.drop &&
          v.task.px != null &&
          v.task.pz != null &&
          this.isCleanPileSpot(v.task.px, v.task.pz, v.carry.t)
            ? { x: v.task.px, z: v.task.pz }
            : null;
        const ps = prev || this.campPileSpot(v.carry.t, p);
        if (!v.task || !v.task.drop || v.task.px !== ps.x || v.task.pz !== ps.z || !v.task.q) {
          const q = this.sideSpot(ps.x, ps.z, p, 0.54, v);
          v.task = { drop: 1, px: ps.x, pz: ps.z, q };
        }
        if (v.task.q) {
          v.tx = v.task.q.x;
          v.tz = v.task.q.z;
        }
      }
      return;
    }
    if (!v.task || v.task.drop || !v.task.n || v.task.n.hp <= 0 || (v.task.n.b && v.task.n.b.dead)) {
      const have = [this.wood, this.stone, this.food, this.dirt, this.water];
      const busyOnNode = (n: ResourceNode) =>
        this.vs.reduce((cnt, u) => {
          if (u === v || u.hold || !this.isDiscipleWorker(u) || !u.task || u.task.drop) return cnt;
          return u.task.n === n ? cnt + 1 : cnt;
        }, 0);
      const qKind = v.sx?.quest && v.sx.quest.cur < v.sx.quest.target ? v.sx.quest.kind : null;
      const questNeedType =
        qKind === 'wood' ? 0 : qKind === 'stone' ? 1 : qKind === 'herb' ? 2 : qKind === 'water' ? 4 : -1;
      const affinityBias = (nType: number): number => {
        if (v.wk === 1 && v.wStats) {
          const sp = v.wStats.specialty;
          if (sp === 'wood' && nType === 0) return -1.8;
          if (sp === 'mine' && (nType === 1 || nType === 3 || nType === 4)) return -1.8;
          if (sp === 'farm' && nType === 2) return -1.8;
          return 0;
        }
        const questMatch =
          nType === questNeedType ? -1000 : qKind === 'stone' && nType === 3 ? -650 : 0;
        return questMatch + (v.sx?.ln === 5 && nType === 2 ? -1.5 : 0);
      };
      const gatherPrio = this.cb.getGatherPriority?.();
      const prioDef = gatherPrio?.deficits;
      const prioBias = (nType: number): number => {
        const miss = prioDef?.[nType] ?? 0;
        return miss > 0 ? -500 - Math.min(200, miss * 2) : 0;
      };
      const allLiveNodes = this.nodes
        .concat(this.bl.filter((b) => b.node && !b.dead).map((b) => b.node!))
        .filter((n) => n.hp > 0);
      const preferredNodes = allLiveNodes.filter(
        (n) => n.t === 2 || n.t === questNeedType || (prioDef?.[n.t] ?? 0) > 0 || have[n.t] < this.capR
      );
      const list = (preferredNodes.length ? preferredNodes : allLiveNodes)
        .sort((a, b) => {
          const ba = busyOnNode(a);
          const bb = busyOnNode(b);
          const spreadA = (prioDef?.[a.t] ?? 0) > 0 ? ba * 18 : ba * 5;
          const spreadB = (prioDef?.[b.t] ?? 0) > 0 ? bb * 18 : bb * 5;
          const scoreA = have[a.t] + spreadA + affinityBias(a.t) + prioBias(a.t);
          const scoreB = have[b.t] + spreadB + affinityBias(b.t) + prioBias(b.t);
          if (scoreA !== scoreB) return scoreA - scoreB;
          return Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z);
        });
      v.task = list.length ? { n: list[0] } : null;
      if (!v.task) v.rest = 0;
      else {
        v.look = rnd(0.4, 1.0);
        v.lk = null;
      }
      v.w = v.n = 0;
    }
    if (v.task?.n) {
      const tn = v.task.n;
      const off = tn.b
        ? 0.52
        : tn.t === 0
        ? 0.31
        : tn.t === 3
        ? 0.38
        : tn.t === 4
        ? 0.39
        : 0.4;
      const q = v.task.q || (v.task.q = this.sideSpot(tn.x, tn.z, p, off, v));
      v.tx = q.x;
      v.tz = q.z;
    }
  }

  public freeDir(p: THREE.Vector3, gx: number, gz: number): number | null {
    const wp = this.getTrainLeapWaypoint(p, gx, gz);
    const aimX = wp ? wp[0] : gx;
    const aimZ = wp ? wp[1] : gz;
    const base = Math.atan2(aimX - p.x, aimZ - p.z);
    let best: number | null = null;
    let bs = 1e9;
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8;
      const x = p.x + Math.sin(a) * 0.72;
      const z = p.z + Math.cos(a) * 0.72;
      if (!this.onLand(x, z) || this.onRiver(x, z, 0.14)) continue;
      const O = this.queryObsNear(x, z);
      let ok = true;
      for (let oi = 0; oi < O.length; oi++) {
        const o = O[oi];
        if (Math.abs(x - o[0]) < o[2] + 0.18 && Math.abs(z - o[1]) < o[3] + 0.18) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      let df = Math.abs(a - base) % (Math.PI * 2);
      df = Math.min(df, Math.PI * 2 - df);
      if (df < 0.25) continue;
      if (df < bs) {
        bs = df;
        best = a;
      }
    }
    return best;
  }

  public vaultHeightAt(x: number, z: number, tx?: number, tz?: number): number {
    let maxH = 0.85;
    const pts: [number, number][] = [[x, z]];
    if (tx !== undefined && tz !== undefined) {
      const dx = tx - x;
      const dz = tz - z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.2) {
        const s1 = Math.min(dist, 0.85);
        pts.push([x + (dx / dist) * s1, z + (dz / dist) * s1]);
        if (dist > 1.0) {
          const s2 = Math.min(dist, 1.7);
          pts.push([x + (dx / dist) * s2, z + (dz / dist) * s2]);
        }
      }
    }
    for (const [px, pz] of pts) {
      for (const b of this.bl) {
        if (b.dead || b.t === 26) continue;
        if (Math.hypot(b.x - px, b.z - pz) < 1.35) {
          maxH = Math.max(maxH, this.bHeight(b));
        }
      }
      if (Math.hypot(this.BX - px, this.BZ - pz) < 1.45) maxH = Math.max(maxH, 2.0);
      if (this.TV && typeof this.TV === 'object' && Math.hypot(this.TV.x - px, this.TV.z - pz) < 1.35) {
        maxH = Math.max(maxH, 1.1);
      }
      for (const n of this.nodes) {
        if (n.m.visible && Math.hypot(n.x - px, n.z - pz) < 1.1) {
          maxH = Math.max(maxH, n.t === 0 ? 0.68 : 0.58);
        }
      }
    }
    return Math.min(3.8, maxH + 0.5);
  }

  public stuck(
    p: GhostPoint,
    mv: boolean,
    sp: number,
    dt: number,
    tx?: number,
    tz?: number,
    windScale = 0.62,
    actorSelf?: VillagerEntity
  ): void {
    const ignoreBedB =
      actorSelf?.br?.k === 'sleep' && actorSelf.br.entered && actorSelf.br.bedB
        ? actorSelf.br.bedB
        : actorSelf?.bedExit?.b ?? null;
    const ghostRem = p.ghost ?? 0;
    if (ghostRem > 0) {
      p.ghost = Math.max(0, ghostRem - dt);
      // Extend vault glide only when genuinely above an obstacle or river (exclude own active bed house so sleepers land cleanly)
      if (p.ghost <= 0.24 && this.isBlockedAt(p.x, p.z, 0.08, ignoreBedB) && (p.ghostExt || 0) < 2.0) {
        p.ghost = 0.24;
        p.ghostExt = (p.ghostExt || 0) + dt;
      }
      if (p.ghost <= 0) {
        p.ghostExt = 0;
        p.ghostVoidLeap = 0;
        p.ghostLandX = null;
        p.ghostLandZ = null;
        p.landT = 0.28;
        p.anc = { x: p.x, z: p.z };
        p.anT = 0;
        p.anDetour = 0;
        p.progT = 0;
        p.bestTargetD = null;
        p.lp = { x: p.x, z: p.z };
        p.st = 0;
        if (this.sectIslandVisible) {
          this.fx.jumpWind(p.x, this.jy(p), p.z, 0xeaf8ff, windScale * 0.9, 'land');
        }
      }
      return;
    }

    if (mv) {
      if (tx !== undefined && tz !== undefined && this.tryTriggerTrainCloudStep(p, tx, tz, windScale)) {
        return;
      }
      p.idle = 0;
      if (!p.anc || Math.hypot(p.x - p.anc.x, p.z - p.anc.z) > 0.72) {
        p.anc = { x: p.x, z: p.z };
        p.anT = 0;
        p.anDetour = 0;
      } else {
        p.anT = (p.anT || 0) + dt;
      }

      const wp = tx !== undefined && tz !== undefined ? this.getTrainLeapWaypoint(p, tx, tz) : null;
      const eTx = wp ? wp[0] : tx;
      const eTz = wp ? wp[1] : tz;
      const wpKey = wp ? `${wp[0].toFixed(1)},${wp[1].toFixed(1)}` : '';
      if (p.wpKey !== wpKey) {
        p.wpKey = wpKey;
        p.bestTargetD = null;
        p.progT = 0;
      }
      if (eTx !== undefined && eTz !== undefined) {
        const curD = Math.hypot(eTx - p.x, eTz - p.z);
        if (p.bestTargetD == null || curD < p.bestTargetD - 0.3 || curD > p.bestTargetD + 2.5) {
          p.bestTargetD = curD;
          p.progT = 0;
        } else {
          p.progT = (p.progT || 0) + dt;
        }
      } else {
        p.progT = 0;
        p.bestTargetD = null;
      }

      const trappedT = Math.max(p.anT || 0, (p.progT || 0) * 0.85);
      const targetD = eTx !== undefined && eTz !== undefined ? Math.hypot(eTx - p.x, eTz - p.z) : 999;
      const acrossRiver =
        tx !== undefined &&
        tz !== undefined &&
        (p.z - this.FZ) * (tz - this.FZ) < 0 &&
        this.onRiver((p.x + tx) * 0.5, this.FZ, 0.1);
      const nearSleepHouse = !!(
        actorSelf?.bedExit ||
        (actorSelf?.br?.k === 'sleep' &&
          actorSelf.br.bedB &&
          (actorSelf.br.entered || Math.hypot(p.x - actorSelf.br.bedB.x, p.z - actorSelf.br.bedB.z) < 2.3))
      );
      const allowVault = (targetD >= 1.35 && !nearSleepHouse) || acrossRiver;
      if (trappedT > 0.85 && !p.anDetour) {
        p.anDetour = 1;
        p.stk = 1;
      } else if (trappedT > 1.7) {
        if (!allowVault) {
          // Already close to target (e.g. queueing around a tree/rock/well): detour smoothly on ground, never jump into the sky
          p.stk = 1;
          p.anT = 0.6;
          p.progT = 0.6;
          p.anDetour = 0;
        } else {
          const vh = this.vaultHeightAt(p.x, p.z, tx, tz);
          const dur = Math.max(1.04, Math.min(1.62, 0.88 + vh * 0.22));
          p.ghostH = vh;
          p.ghostDur = dur;
          p.ghost = dur;
          p.ghostExt = 0;
          p.windT = 0.14;
          p.anc = null;
          p.anT = 0;
          p.progT = 0;
          p.bestTargetD = null;
          p.stk = 0;
          p.anDetour = 0;
          if (this.sectIslandVisible) {
            this.fx.jumpWind(p.x, this.jy(p), p.z, 0xeaf8ff, windScale, 'takeoff');
          }
          this.cb.sfx?.('jump', p.x, p.z, { vol: 0.55 });
          return;
        }
      }
    } else if ((p.idle = (p.idle || 0) + dt) > 1.2) {
      p.anc = null;
      p.anT = 0;
      p.anDetour = 0;
      p.progT = 0;
      p.bestTargetD = null;
    }
    if (!mv || !p.lp) {
      p.lp = { x: p.x, z: p.z };
      p.st = 0;
      return;
    }
    const nextSt = (p.st || 0) + dt;
    p.st = nextSt;
    if (nextSt >= 0.5) {
      if (Math.hypot(p.x - p.lp.x, p.z - p.lp.z) < sp * 0.14) {
        p.stk = 1;
      }
      p.lp = { x: p.x, z: p.z };
      p.st = 0;
    }
  }

  public updWorld(dt: number): void {
    this.obcAge += dt;
    this.tileInstancer.updateRising(dt);
    for (let i = this.rising.length - 1; i >= 0; i--) {
      const g = this.rising[i];
      g.position.y = Math.min(0, g.position.y + dt * (1 - g.position.y * 1.5));
      if (g.position.y >= 0) this.rising.splice(i, 1);
    }
    const zTarget = [1.08, 1.24, 1.42, 1.62, 1.82][this.stage];
    if (Math.abs(this.zoom - zTarget) > 0.003) {
      this.zoom += (zTarget - this.zoom) * Math.min(1, dt * 2);
      const cs = 1 + (this.zoom - 1) * 1.55;
      const hs = 1 + (this.zoom - 1) * 1.2;
      const coreScale = 0.96 + (this.zoom - 1) * 0.48;
      this.coneGroup.scale.set(cs, hs, cs);
      this.coneGroup.position.y = -0.648;
      this.spire.scale.setScalar(coreScale);
      this.spire.position.y = -0.648 - 4.18 * hs;
    }
    const vis = this.sectIslandVisible;
    if (vis) {

      // Gentle rotation of Spirit Crystal & ring
      this.crystalMesh.rotation.y += dt * 1.2;
      this.crystalMesh.position.y = 0.34 + Math.sin(this.time * 2.4) * 0.03;
      this.crystalRing.rotation.z -= dt * 0.8;

      this.fountainRiver.update(dt, this.time);
      this.trainingYard?.update(dt, this.time);
      const padBusy = this.vs.some(
        (v) => !v.wk && (!!v.towerJumpIn || (v.sx?.st === 'tower' && !!v.towerOnSect))
      );
      this.qinggongPad?.update(dt, this.time, padBusy);
    }

    const farmGrowthBonus = this.cb.getFarmGrowthBonus?.() ?? 1;
    for (const b of this.bl) {
      if ((b.t === 35 || b.t === 0) && !b.dead) {
        if (!b.node) {
          const baseY = b.t === 35 ? 0.42 : 0.95;
          const m = mkMesh(gSph(0.125, 8, 6), 0x7ae868, 0, baseY, 0, b.m, 0x2a661a);
          m.visible = false;
          b.node = { x: b.x, z: b.z, t: 2, hp: 0, re: 0, m, b, hit: 0 };
        }
        const bNode = b.node;
        b.ripe = (b.ripe || 0) + dt * farmGrowthBonus;
        const rT = Math.max(4.5, 10 - 1.4 * b.l);
        const topY = b.t === 35 ? 0.44 : 1.0;
        const growY = b.t === 35 ? 0.34 : 0.9;
        if (b.ripe > rT) {
          bNode.hp = 1;
          if (vis) {
            bNode.m.visible = true;
            bNode.m.scale.setScalar(1);
            bNode.m.position.y = topY + Math.sin(this.time * 4) * 0.05;
          }
        } else if (bNode.hp <= 0 && vis) {
          bNode.m.visible = b.ripe > 2.5;
          bNode.m.scale.setScalar(0.25 + 0.65 * Math.min(1, b.ripe / rT));
          bNode.m.position.y = growY;
        }
      }
    }
    for (const n of this.nodes) {
      const factory = n.m.userData?.factory as
        | { stockGrp: THREE.Group; wheel?: THREE.Group }
        | undefined;
      if (vis && n.t === 4 && factory?.wheel) {
        factory.wheel.rotation.x += dt * 1.4;
      }
      const wasHit = n.hit > 0;
      n.hit = Math.max(0, n.hit - dt);
      let respawned = false;
      if (n.hp <= 0 && (n.re -= dt) <= 0) {
        n.hp = 3;
        respawned = true;
        n.m.visible = vis;
        n.m.rotation.set(0, n.fa || 0, 0);
        if (vis) this.fx.burst(n.x, 0.4, n.z, 0x9be06a, 6, 1, 0.07);
      }
      if (vis && (respawned || wasHit || n.hp < 3 || !n.m.visible)) {
        this.nodeVis(n);
      }
    }
    this.stepMerchant(dt);
  }

  public stepVillagers(dt: number, adt: number): void {
    this.obsList();
    // Any available villager can build or co-assist active construction (up to 2 builders simultaneously)
    if (this.job) {
      let builderCount = 0;
      let bestCand: VillagerEntity | null = null;
      let bestScore = 1e9;
      for (let i = 0; i < this.vs.length; i++) {
        const u = this.vs[i];
        if (u.job === this.job) {
          builderCount++;
          continue;
        }
        if (this.isDiscipleAvailableToBuild(u)) {
          const aff = u.sx?.ln === 5 ? 3.5 : u.wk === 1 && u.wStats?.specialty === 'build' ? 2.5 : u.tr ? -5 : 0;
          const sc = Math.hypot(u.m.position.x - this.job.x, u.m.position.z - this.job.z) - aff;
          if (sc < bestScore) {
            bestScore = sc;
            bestCand = u;
          }
        }
      }
      if (builderCount < 2 && bestCand) {
        if (bestCand.br) this.brEnd(bestCand);
        bestCand.tr = null;
        bestCand.zt = null;
        bestCand.zp = null;
        bestCand.task = null;
        bestCand.pk = null;
        bestCand.fe = null;
        bestCand.proc = null;
        bestCand.job = this.job;
        bestCand.w = this.job.savedW || 0;
        bestCand.n = 0;
        bestCand.look = 0;
        const q =
          this.job.t === -10
            ? this.sideSpot(this.job.x, this.job.z, bestCand.m.position, 0.78, bestCand)
            : this.buildingFrontSpot(this.job.x, this.job.z, bestCand.m.position, 0.58, bestCand);
        bestCand.tx = q.x;
        bestCand.tz = q.z;
        bestCand.jt = 0;
      }
    }

    for (let vsIdx = 0; vsIdx < this.vs.length; vsIdx++) {
      const v = this.vs[vsIdx];
      const p = v.m.position as GhostVector3;
      if (v.hold) continue;
      if ((v.drop || 0) > 0) {
        v.drop = (v.drop || 0) - dt;
        p.y = (Math.max(0, v.drop) / 2.5) * 4;
        if (v.bal) v.bal.position.set(p.x, p.y + 1.4, p.z);
        if (v.drop <= 0) {
          if (this.sectIslandVisible) {
            this.fx.wave(p.x, p.z, 0xffffff, 0.9);
            this.fx.burst(p.x, 0.1, p.z, 0xcbb48a, 8, 1, 0.1);
          }
        }
        continue;
      }
      if (v.bal) {
        v.bal.position.y += dt * 2.5;
        if (v.bal.position.y > 12) {
          this.scene.remove(v.bal);
          v.bal = null;
        }
      }
      if (v.job) v.pk = null;
      if (v.br && (v.job || v.carry)) this.brEnd(v);

      if (v.wk === 1) {
        const end = Math.max(0.85, v.wStats?.endurance || 1);
        const maxSt = Math.max(60, Math.round(v.maxStamina || 100 * end));
        v.maxStamina = maxSt;
        if (typeof v.stamina !== 'number') v.stamina = maxSt;

        if (v.br && !v.job) {
          const inSleepBed = !!(v.br.k === 'sleep' && v.br.t > 0);
          const sleepHouse =
            v.br.k === 'sleep' && v.br.bedB
              ? v.br.bedB
              : this.bl.find((b) => (b.t === 28 || b.t === 46) && !b.dead);
          const atDorm = !!(inSleepBed || (sleepHouse && Math.hypot(p.x - sleepHouse.x, p.z - sleepHouse.z) < 1.65));
          const recRate = (v.br.t > 0 ? (inSleepBed ? 16.5 : 13.5) : 3.5) * end * (atDorm ? 1.35 : 1);
          v.stamina = Math.min(maxSt, v.stamina + dt * recRate);
          if (v.tired && v.stamina >= maxSt * 0.96 && (!inSleepBed || v.br.t >= 3.2)) {
            v.stamina = maxSt;
            v.tired = false;
            this.cb.pop(p.x, p.z, inSleepBed ? '🛌💪' : atDorm ? '🏘️💪' : '💪');
            if (v.br.t > 0) v.br.d = Math.min(v.br.d, v.br.t + 0.35);
          }
        } else if (v.job || (v.task && !v.task.drop) || v.carry || v.task?.drop || v.pk || v.fe || v.proc) {
          const activeWork = !v._mv && (v.look || 0) <= 0 && !v.carry && !v.task?.drop;
          const drain = (activeWork ? 4.8 : 2.4) / end;
          v.stamina = Math.max(0, v.stamina - drain * dt);
          if (v.stamina <= 0 && !v.tired) {
            v.stamina = 0;
            v.tired = true;
            this.cb.pop(p.x, p.z, '😮‍💨');
          }
        } else {
          v.stamina = Math.min(maxSt, v.stamina + dt * 4.5 * end);
          if (v.tired && v.stamina >= maxSt * 0.96) {
            v.stamina = maxSt;
            v.tired = false;
          }
        }

        if (v.tired && !v.carry && !v.br) {
          if (v.job) {
            const curJ = v.job;
            curJ.savedW = curJ.savedW ?? v.w ?? 0;
            if (v.sc) {
              if (!this.vs.some((u) => u !== v && u.sc === v.sc)) {
                this.scene.remove(v.sc);
                this.fx.disposeObjectTree(v.sc);
              }
              v.sc = null;
            }
            v.job = null;
            v.w = 0;
            v.n = 0;
          }
          v.task = null;
          v.pk = null;
          v.fe = null;
          v.proc = null;
          v.look = 0;
          v.lk = null;
          this.brStart(v, p, true);
        }
      }

      if (this.cb.onDiscipleStep) this.cb.onDiscipleStep(v, p, dt);
      const mc = this.manualControl;
      const manualWakeInput =
        Math.hypot(mc.moveX, mc.moveZ) > 0.08 ||
        mc.dashT > 0 ||
        mc.jumpT > 0 ||
        mc.reqAtkT > 0 ||
        mc.reqSkillT > 0 ||
        mc.reqGuardT > 0 ||
        !!mc.warpCast;
      const manualRestingInBed =
        !!v.sx &&
        v.sx.st === 'heal' &&
        (v.br?.k === 'sleep' || !!v.bedExit) &&
        !manualWakeInput;
      const isManualHero =
        mc.active &&
        mc.vsIdx === vsIdx &&
        !v.wk &&
        !!v.sx &&
        !v.sx.ko &&
        !manualRestingInBed &&
        !v.ceremonyStill &&
        !v.ceremonyFinish &&
        !v.sx.ceremony &&
        !v.sx.dao &&
        !v.sx.as;
      if (isManualHero) {
        if (v.br) this.brEnd(v);
        v.pk = null;
        v.task = null;
        v.job = null;
        v.fe = null;
        v.proc = null;
        v.zt = null;
        v.zp = null;
        v.tr = null;
        v.look = 0;
        v.lk = null;
        v.brT = 4;
        v.pkT = 4;
        v._workTool = '';
        const u = v.m.userData;
        if (this.sectIslandVisible) {
          if (u.tools) {
            for (const tk in u.tools) u.tools[tk].visible = false;
          } else if (u.hm) {
            u.hm.visible = false;
          }
          if (u.backTools) {
            for (const tk in u.backTools) u.backTools[tk].visible = false;
          }
          if (u.backStrap) u.backStrap.visible = false;
        }
        const inCombatHitstop = mc.hitstopT > 0 && !mc.workActive && !v.carry && (v.av2?.swt || 0) > 0.01;
        const moveDt = inCombatHitstop ? 0 : adt;
        const rawMag = Math.hypot(mc.moveX, mc.moveZ);
        const warpCasting = !!mc.warpCast;
        const dashActive = !mc.workActive && !warpCasting && !v.carry && mc.dashT > 0;
        const jumping = !mc.workActive && !warpCasting && !v.carry && (mc.jumpY > 0.005 || mc.jumpT > 0);
        const isGuarding = !mc.workActive && !warpCasting && !v.carry && ((v.guardT || 0) > 0 || (v.av2?.guardT || 0) > 0);
        const dashU = dashActive
          ? Math.min(1, Math.max(0, 1 - mc.dashT / Math.max(0.05, mc.dashDur || MANUAL_DASH_DURATION)))
          : 0;
        const dashSpeedMul = dashActive ? evalManualDashSpeedMul(dashU) : 1;
        const swRem = Math.max(v.av2?.swt || 0, mc.sectSwingT || 0, mc.workActive ? 0.15 : 0);
        const isGatherWorkSwinging =
          mc.workActive || (swRem > 0 && (!!v.av2?.sectWorkKind || mc.sectSwingT > 0));
        const isCombatSwinging = !isGatherWorkSwinging && (v.av2?.swt || 0) > 0.01;
        const isSkillSwinging =
          swRem > 0 &&
          !isGatherWorkSwinging &&
          (!!v.av2?.pendingSkill || ((v.atkMove?.t || 0) > 0 && !!v.atkMove?.skillSlot));
        const swingSlow = dashActive
          ? 1
          : isSkillSwinging
          ? MANUAL_SKILL_WALK_MUL
          : isGatherWorkSwinging
          ? MANUAL_GATHER_WALK_MUL
          : swRem > 0
          ? MANUAL_ATTACK_WALK_MUL
          : 1;
        const guardSlow = !dashActive && isGuarding ? MANUAL_GUARD_WALK_MUL : 1;
        const carrySlow = v.carry ? 0.84 : 1;
        const glideSpeedMul = mc.gliding ? MANUAL_GLIDE_SPEED_MUL : jumping ? MANUAL_AIR_SPEED_MUL : 1;
        const walkSpd = getManualWalkSpeed(v.sx!) * (isCombatSwinging ? 1 : swingSlow) * guardSlow * carrySlow * glideSpeedMul;
        const crossLeaping = !!mc.crossLeap;
        const workLocked = !!mc.workActive;
        let isPivoting = false;
        if (crossLeaping || workLocked || warpCasting) {
          v.vx = 0;
          v.vz = 0;
          mc.turnLagT = 0;
          v._mv = false;
          v._arrived = true;
          v.wb = 0;
        } else if (mc.gliding && !dashActive) {
          mc.turnLagT = 0;
          const baseGlideSpd = getManualWalkSpeed(v.sx!) * swingSlow * guardSlow * carrySlow;
          stepManualGlideVelocity(
            v.vx || 0,
            v.vz || 0,
            v.m.rotation.y,
            mc.moveX,
            mc.moveZ,
            baseGlideSpd,
            MANUAL_GLIDE_SPEED_MUL,
            MANUAL_GLIDE_MIN_SPEED_MUL,
            moveDt,
            mc,
            _glideStepOut
          );
          v.vx = _glideStepOut.vx;
          v.vz = _glideStepOut.vz;
          p.x += v.vx * moveDt;
          p.z += v.vz * moveDt;
          this.cb.clampManualBounds?.(p, v);
          v.tx = p.x;
          v.tz = p.z;
        } else if (dashActive) {
          mc.turnLagT = 0;
          mc.glideBank *= Math.exp(-9 * moveDt);
          const kvDash = 1 - Math.exp(-34 * moveDt);
          const tgtVx = mc.dashVx * dashSpeedMul;
          const tgtVz = mc.dashVz * dashSpeedMul;
          v.vx = (v.vx || 0) + (tgtVx - (v.vx || 0)) * kvDash;
          v.vz = (v.vz || 0) + (tgtVz - (v.vz || 0)) * kvDash;
          p.x += v.vx * moveDt;
          p.z += v.vz * moveDt;
          if (jumping) {
            this.cb.clampManualBounds?.(p, v);
          } else {
            this.sepPoint(p, 0.14, false);
          }
          v.tx = p.x;
          v.tz = p.z;
        } else {
          mc.glideBank *= Math.exp(-9 * moveDt);
          // Combat phase lock: Startup & Recovery lock steering/turning; Active glides with lunge impulse
          const combatPhaseNow = isCombatSwinging ? mc.combatPhase : 'idle';
          const inActiveLunge = isCombatSwinging && combatPhaseNow === 'active';
          const isCombatLocked = isCombatSwinging && combatPhaseNow !== 'active';
          const moved = stepWeightedIsometricMovement({
            vx: v.vx || 0,
            vz: v.vz || 0,
            inputX: inActiveLunge ? 0 : mc.moveX,
            inputZ: inActiveLunge ? 0 : mc.moveZ,
            maxSpeed: walkSpd,
            isAirborne: jumping,
            isCombatLocked,
            turnLagT: mc.turnLagT,
            dt: moveDt,
          });
          v.vx = moved.vx;
          v.vz = moved.vz;
          mc.turnLagT = moved.turnLagT;
          isPivoting = moved.pivoting;
          p.x += v.vx * moveDt;
          p.z += v.vz * moveDt;
          if (jumping) {
            this.cb.clampManualBounds?.(p, v);
          } else {
            this.sepPoint(p, 0.14, false);
          }
          v.tx = p.x;
          v.tz = p.z;
        }
        const moveSpd = Math.hypot(v.vx, v.vz);
        const mvI = moveSpd > 0.06 && !isCombatSwinging;
        v._mv = mvI;
        v._arrived = !mvI;
        v.m.rotation.x = 0;
        v.m.rotation.z = 0;
        if (!inCombatHitstop) {
          if (swRem > 0.01 && mc.aimYaw != null) {
            turn(v.m, mc.aimYaw, adt * (isCombatSwinging ? 26 : 22));
          } else if (isPivoting && rawMag > 0.04) {
            turn(v.m, Math.atan2(mc.moveX, mc.moveZ), adt * 20);
          } else if (moveSpd > 0.08 && swRem <= 0.01) {
            turn(v.m, Math.atan2(v.vx, v.vz), adt * (mc.gliding ? 7.5 : 16));
          }
        }
        let sw = 0;
        let wb = 0;
        if (jumping) {
          v.wb = (v.wb || 0) * Math.exp(-10 * adt);
        } else if (mvI) {
          v.wb =
            (v.wb || 0) +
            (Math.min(1, moveSpd / Math.max(0.3, walkSpd * 0.68)) - (v.wb || 0)) *
              (1 - Math.exp(-15 * adt));
          v.wph =
            (v.wph == null ? v.ph : v.wph) +
            adt * (6.8 * Math.max(0.45, moveSpd)) * (0.55 + 0.45 * (v.wb || 0));
          const ws = Math.sin(v.wph);
          sw = ws * (isGuarding ? 0.62 : 0.84) * (v.wb || 0);
          wb = 0;
        } else {
          v.wb = (v.wb || 0) * Math.exp(-14 * adt);
        }
        const idleBr = Math.sin(this.atime * 2.2 + v.ph) * 0.04;
        const poseTgt: ManualMotionPoseTarget = {
          lx: sw,
          rx: -sw,
          lz0: 0,
          lz1: 0,
          a0: mvI ? -sw : -0.14 + idleBr,
          a1: mvI ? sw : -0.18 - idleBr,
          az0: -0.08,
          az1: 0.08,
          ay0: 0,
          ay1: 0,
          ea0: -0.18,
          ea1: -0.22,
          ln: mvI ? 0.12 * (v.wb || 0) : 0,
          tw: 0,
          y: 0,
          wr: 1.15,
          swz: 0,
        };
        let targetRz = 0;
        let spinningAir = false;
        if (v.carry && !workLocked) {
          const carrySpan = v.carry.t === 0 ? 0.175 : 0.15;
          const carryPose = computeTwoHandCarryPose(mvI ? wb * 0.35 : 0, carrySpan, 0.185);
          poseTgt.a0 = carryPose.a0;
          poseTgt.a1 = carryPose.a1;
          poseTgt.az0 = carryPose.az0;
          poseTgt.az1 = carryPose.az1;
          poseTgt.ay0 = 0;
          poseTgt.ay1 = 0;
          poseTgt.ea0 = 0;
          poseTgt.ea1 = 0;
          poseTgt.ln = mvI ? 0.18 : 0.1;
          if (v.carry.m) {
            v.carry.m.position.set(0, 0.36, 0.19);
            v.carry.m.rotation.set(0, 0, 0);
            v.carry.m.scale.setScalar(1);
          }
        } else if (dashActive && swRem <= 0.04) {
          evalManualDashPose(dashU, poseTgt);
        } else if (jumping) {
          const airRes = evalManualAirPose(
            {
              airTime: this.atime,
              jumpCount: mc.jumpCount,
              jumpPhaseT: mc.jumpPhaseT,
              jumpVy: mc.jumpVy,
              gliding: mc.gliding,
              glideBlend: mc.glideBlend,
              mvI,
              applyArms: swRem <= 0.04,
              glideBank: mc.glideBank,
              glideAirSpeed: mc.glideAirSpeed,
              glideOpenT: mc.glideOpenT,
            },
            poseTgt
          );
          targetRz = airRes.rz;
          spinningAir = airRes.spinning;
        }
        const P_ =
          v.ps ||
          (v.ps = {
            a0: 0,
            a1: 0,
            az0: 0,
            az1: 0,
            ay0: 0,
            ay1: 0,
            ea0: 0,
            ea1: 0,
            toolRoll: 0,
            tw: 0,
            ln: 0,
            by: 0,
            rz: 0,
            lz0: 0,
            lz1: 0,
            hop: 0,
            sitL: 0,
            wb: 0,
            sw: 0,
          });
        const kk = 1 - Math.exp(-(dashActive ? 28 : jumping ? 22 : 20) * adt);
        if (!spinningAir) {
          const curTw = P_.tw || 0;
          const tTw = poseTgt.tw || 0;
          let wrapped = curTw;
          while (wrapped - tTw > Math.PI) wrapped -= Math.PI * 2;
          while (wrapped - tTw < -Math.PI) wrapped += Math.PI * 2;
          P_.tw = wrapped;
        }
        P_.sw = (P_.sw || 0) + (poseTgt.lx - (P_.sw || 0)) * kk;
        const nextRx = (P_.sitL || 0) + (poseTgt.rx - (P_.sitL || 0)) * kk;
        P_.sitL = nextRx;
        P_.a0 += (poseTgt.a0 - P_.a0) * kk;
        P_.a1 += (poseTgt.a1 - P_.a1) * kk;
        P_.az0 += ((poseTgt.az0 ?? -0.08) - (P_.az0 || 0)) * kk;
        P_.az1 += ((poseTgt.az1 ?? 0.08) - (P_.az1 || 0)) * kk;
        P_.ay0 += ((poseTgt.ay0 ?? 0) - (P_.ay0 || 0)) * kk;
        P_.ay1 += ((poseTgt.ay1 ?? 0) - (P_.ay1 || 0)) * kk;
        P_.ea0 = (P_.ea0 || 0) + ((poseTgt.ea0 ?? -0.18) - (P_.ea0 || 0)) * kk;
        P_.ea1 = (P_.ea1 || 0) + ((poseTgt.ea1 ?? -0.22) - (P_.ea1 || 0)) * kk;
        P_.toolRoll = (P_.toolRoll ?? 1.15) + ((poseTgt.wr ?? 1.15) - (P_.toolRoll ?? 1.15)) * kk;
        P_.tw = (P_.tw || 0) + ((poseTgt.tw ?? 0) - (P_.tw || 0)) * kk;
        P_.ln += (poseTgt.ln - P_.ln) * kk;
        P_.by += (poseTgt.y - P_.by) * kk;
        P_.rz += (targetRz - P_.rz) * kk;
        P_.lz0 += ((poseTgt.lz0 ?? 0) - (P_.lz0 || 0)) * kk;
        P_.lz1 += ((poseTgt.lz1 ?? 0) - (P_.lz1 || 0)) * kk;
        P_.hop += ((poseTgt.swz ?? 0) - P_.hop) * kk;
        P_.wb += (wb - P_.wb) * kk;
        if (!warpCasting && this.sectIslandVisible && u.leg && u.arm && u.b) {
          u.leg[0].rotation.x = P_.sw;
          u.leg[1].rotation.x = jumping || dashActive ? nextRx : -P_.sw;
          u.leg[0].rotation.z = P_.lz0 || 0;
          u.leg[1].rotation.z = P_.lz1 || 0;
          u.arm[0].rotation.set(P_.a0, P_.ay0 || 0, P_.az0 || 0);
          u.arm[1].rotation.set(P_.a1, P_.ay1 || 0, P_.az1 || 0);
          if (u.forearm?.[0]) u.forearm[0].rotation.set(P_.ea0 || 0, 0, 0);
          if (u.forearm?.[1]) u.forearm[1].rotation.set(P_.ea1 || 0, 0, 0);
          u.b.rotation.set(P_.ln, P_.tw || 0, P_.rz);
          u.b.position.y = Math.max(
            P_.by,
            computeVillagerMinBodyY(u.b.rotation.x, u.leg[0].rotation.x, u.leg[1].rotation.x)
          );
        }
        if (!warpCasting) {
          p.y = jumping ? mc.worldY : this.jy(p) + (v.daoFloatY || 0);
        }
        continue;
      }
      const inRtNow = this.cb.inRoutine ? this.cb.inRoutine(v) : false;
      const hasNonHerbQuest = !!(
        v.sx?.quest &&
        v.sx.quest.cur < v.sx.quest.target &&
        v.sx.quest.kind !== 'herb'
      );
      if (!v.br && !v.pk && !v.job && !v.carry && !v.task && !v.proc && this.tools && !((v.drop || 0) > 0) && !inRtNow && !hasNonHerbQuest) {
        v.pkT = (v.pkT == null ? rnd(8, 25) : v.pkT) - dt;
        if (v.pkT <= 0) {
          v.pkT = rnd(12, 22);
          if (this.isDiscipleAvailableToGather(v) && Math.random() < 0.75) {
            let bestFarm: BuildingEntry | null = null;
            let bestBusy = 1e9;
            let bestDist = 1e9;
            for (let bi = 0; bi < this.bl.length; bi++) {
              const fb = this.bl[bi];
              if (fb.t !== 35 || fb.dead) continue;
              let busy = 0;
              for (let ui = 0; ui < this.vs.length; ui++) {
                const u = this.vs[ui];
                if (u === v || u.hold || !u.pk) continue;
                if (Math.hypot(u.pk.x - fb.x, u.pk.z - fb.z) < 1.25) busy++;
              }
              const dist = Math.hypot(fb.x - p.x, fb.z - p.z);
              if (busy < bestBusy || (busy === bestBusy && dist < bestDist)) {
                bestBusy = busy;
                bestDist = dist;
                bestFarm = fb;
              }
            }
            if (bestFarm) {
              const q = this.buildingFrontSpot(bestFarm.x, bestFarm.z, p, 0.53, v, bestFarm);
              v.pk = { x: q.x, z: q.z, bx: bestFarm.x, bz: bestFarm.z, a: Math.atan2(bestFarm.x - q.x, bestFarm.z - q.z), t: 0, to: 14, sl: 0, td: 1, n: 0 };
              v.task = null;
              v.w = v.n = 0;
            }
          }
        }
      }

      if (v.bedExit) {
        v.st = 0;
        if ((v.bedExit.wakeT || 0) > 0) {
          v.bedExit.wakeT = Math.max(0, (v.bedExit.wakeT || 0) - dt);
          v.tx = p.x;
          v.tz = p.z;
          v._arrived = true;
        } else {
          v.bedExit.t -= dt;
          const distToExit = Math.hypot(p.x - v.bedExit.x, p.z - v.bedExit.z);
          if (v.bedExit.t <= 0 || distToExit < 0.12) {
            v.bedExit = null;
          } else {
            v.tx = v.bedExit.x;
            v.tz = v.bedExit.z;
          }
        }
      } else if (v.zt && !v.job) {
        v.tx = v.zt.x;
        v.tz = v.zt.z;
        v.st = 0;
      } else if (v.br && !v.job) {
        if (v.br.k === 'sleep' && v.br.bedB) {
          if (v.br.bedB.dead) {
            this.brEnd(v);
          } else {
            const liveSpots = this.getBuildingBedSpots(v.br.bedB, v.wk === 1, v);
            const live = liveSpots[v.br.bedIdx ?? 0];
            if (live) {
              v.br.entryX = live.entryX;
              v.br.entryZ = live.entryZ;
              v.br.bedX = live.sleepX;
              v.br.bedZ = live.sleepZ;
              v.br.bedYaw = live.bedYaw;
              v.br.bedY = live.topY;
            }
            if (!v.br.entered) {
              const ex = v.br.entryX ?? v.br.x;
              const ez = v.br.entryZ ?? v.br.z;
              v.br.x = ex;
              v.br.z = ez;
              if (!((p.ghost || 0) > 0) && Math.hypot(p.x - ex, p.z - ez) < 0.22) {
                v.br.entered = true;
                v.br.x = v.br.bedX ?? ex;
                v.br.z = v.br.bedZ ?? ez;
                v._arrived = false;
              }
            } else {
              v.br.x = v.br.bedX ?? v.br.x;
              v.br.z = v.br.bedZ ?? v.br.z;
            }
          }
        }
        if (v.br) {
          v.tx = v.br.x;
          v.tz = v.br.z;
          if (!(v.br.t > 0) && !v.br.entered && (v.br.to -= dt) <= 0) this.brEnd(v);
        }
      } else if (v.pk && !v.job) {
        v.tx = v.pk.x;
        v.tz = v.pk.z;
        if ((v.pk.to -= dt) <= 0) v.pk = null;
      } else if ((v.look || 0) > 0 && !v.carry && (v.job || v.task?.n)) {
        v.look = (v.look || 0) - dt;
        v.st = 0;
        const bx = v.job ? v.job.x : v.task!.n!.x;
        const bz = v.job ? v.job.z : v.task!.n!.z;
        if (!v.lk) {
          v.lk = this.nearSpot(bx, bz);
          v.lw = rnd(0.7, 1.6);
          if (Math.random() < 0.35) this.cb.pop(p.x, p.z, pick(['🤔', '👀', '🧐']));
        }
        if (Math.hypot(v.lk.x - p.x, v.lk.z - p.z) < 0.4 && (v.lw = (v.lw || 0) - dt) <= 0) v.lk = null;
        v.tx = v.lk ? v.lk.x : p.x;
        v.tz = v.lk ? v.lk.z : p.z;
        if ((v.look || 0) <= 0) {
          v.lk = null;
          if (v.job) {
            const q =
              v.job.t === -10
                ? this.sideSpot(v.job.x, v.job.z, p, 0.78, v)
                : this.buildingFrontSpot(v.job.x, v.job.z, p, 0.58, v);
            v.tx = q.x;
            v.tz = q.z;
            v.jt = 0;
          } else if (v.task && !v.task.drop) {
            v.task.q = null;
          }
        }
      } else if (!v.job) {
        const activeJobs = this.cb.getActiveWarehouseJobs?.() || [];
        const wh = activeJobs.length ? this.bl.find((b) => b.t === 4 && !b.dead) : undefined;
        if (v.proc) {
          if (
            !wh ||
            !activeJobs.length ||
            !this.isDiscipleAvailableToGather(v) ||
            v.carry ||
            v.task ||
            v.br ||
            v.pk ||
            v.zt ||
            v.tr ||
            v.fe
          ) {
            v.proc = null;
          } else {
            if (!activeJobs.some((j) => j.slotIdx === v.proc!.slotIdx)) {
              v.proc.slotIdx = activeJobs[0].slotIdx;
            }
            v.tx = v.proc.x;
            v.tz = v.proc.z;
            v.st = 0;
          }
        }
        if (!v.proc && wh && activeJobs.length && this.isDiscipleAvailableToGather(v) && !v.carry && !v.task && !v.br && !v.pk && !v.zt && !v.tr && !v.fe && (v.look || 0) <= 0) {
          const procWorkers = this.vs.filter((u) => !!u.proc);
          const targetWorkers = Math.min(3, Math.max(1, activeJobs.length));
          const gatherDeficits = this.cb.getGatherPriority?.()?.deficits;
          const needsRawUrgently = gatherDeficits && Object.values(gatherDeficits).some((x) => x > 0);
          if (procWorkers.length < targetWorkers && (!needsRawUrgently || procWorkers.length === 0)) {
            const jobSlot =
              activeJobs.find((j) => !procWorkers.some((u) => u.proc?.slotIdx === j.slotIdx)) || activeJobs[0];
            const q = this.buildingFrontSpot(wh.x, wh.z, p, 0.59, v, wh);
            v.proc = {
              slotIdx: jobSlot.slotIdx,
              x: q.x,
              z: q.z,
              bx: wh.x,
              bz: wh.z,
              a: Math.atan2(wh.x - q.x, wh.z - q.z),
              swp: 0,
              n: 0,
            };
            v.tx = q.x;
            v.tz = q.z;
            v.st = 0;
          }
        }
        if (!v.proc) {
          this.gather(v, p);
        }
      } else if ((v.jt = (v.jt || 0) + dt) > 16) {
        const q =
          v.job.t === -10
            ? this.sideSpot(v.job.x, v.job.z, p, 0.78, v)
            : this.buildingFrontSpot(v.job.x, v.job.z, p, 0.58, v);
        v.tx = q.x;
        v.tz = q.z;
        v._arrived = false;
        v.jt = 0;
        const jobDist = Math.hypot(v.tx - p.x, v.tz - p.z);
        if ((p.ghost || 0) <= 0 && jobDist >= 1.25) {
          const vh = this.vaultHeightAt(p.x, p.z, v.tx, v.tz);
          const dur = Math.max(1.04, Math.min(1.62, 0.88 + vh * 0.22));
          p.ghostH = vh;
          p.ghostDur = dur;
          p.ghost = dur;
          p.ghostExt = 0;
          p.windT = 0.14;
          if (this.sectIslandVisible) {
            this.fx.jumpWind(p.x, this.jy(p), p.z, 0xeaf8ff, 0.62, 'takeoff');
          }
          this.cb.sfx?.('jump', p.x, p.z, { vol: 0.52 });
        }
      }

      const dx = v.tx - p.x;
      const dz = v.tz - p.z;
      const d = Math.hypot(dx, dz);
      const inPostCombatPause = (v.postCombatPauseT || 0) > 0;
      const isIdlingOnly =
        !inPostCombatPause &&
        !v.job &&
        !v.task &&
        !v.br &&
        !v.pk &&
        !v.zt &&
        !v.tr &&
        !v.proc &&
        !v.ceremonyStill &&
        !v.ceremonyFinish;
      if (isIdlingOnly) {
        v.st = (v.st || 0) + dt;
        if (v.st > 1.8) {
          v.st = 0;
          if (Math.random() < 0.65) {
            this.brStart(v, p);
          } else {
            const s0 = this.spot();
            v.tx = s0.x;
            v.tz = s0.z;
            v._arrived = false;
          }
        }
      } else {
        v.st = 0;
      }

      const u = v.m.userData;
      v.sh = Math.max(0, (v.sh || 0) - dt);
      const inBedPrecision = !!(v.bedExit || (v.br?.k === 'sleep' && v.br.entered));
      const arR =
        inBedPrecision
          ? 0.08
          : (v.look || 0) > 0
          ? 0.24
          : v.job
          ? 0.14
          : v.task
          ? v.task.drop
            ? this.depot()
              ? 0.22
              : 0.24
            : 0.14
          : v.zt
          ? 0.14
          : v.pk?.td
          ? 0.14
          : v.proc
          ? 0.16
          : v.br || v.pk
          ? 0.16
          : 0.22;
      const stopR = inBedPrecision ? 0.11 : arR + 0.08;
      const isCeremonyLocked = !!(v.ceremonyStill || v.ceremonyFinish);
      const isAirborne = !isCeremonyLocked && (p.ghost || 0) > 0;
      const isDropping = !!(v.task?.drop && (v.task.dropT || 0) > 0 && !v.job);
      const isWakingOnBed = !!(v.bedExit && (v.bedExit.wakeT || 0) > 0);
      const stayStillInAction =
        isCeremonyLocked ||
        isWakingOnBed ||
        inPostCombatPause ||
        (!isAirborne &&
          (isDropping ||
            !!(v.br && v.br.t > 0 && !v.job) ||
            !!(v.tr && v.tr.t > 0 && !v.job) ||
            !!(v.pk && v.pk.t > 0 && !v.job)));
      if (stayStillInAction) {
        v._arrived = true;
      } else if (isAirborne) {
        v._arrived = false;
      } else if (d <= stopR) {
        v._arrived = true;
      } else if (d > stopR + (arR <= 0.15 ? 0.12 : 0.22)) {
        v._arrived = false;
      }
      const airborneIgnoreBox =
        v.br?.k === 'sleep' && v.br.entered && v.br.bedB
          ? v.br.bedB
          : v.bedExit?.b ?? null;
      const airborneBlocked = isAirborne && this.isBlockedAt(p.x, p.z, 0.09, airborneIgnoreBox);
      const mvI = (!stayStillInAction && !v._arrived && d > arR) || airborneBlocked;
      v._mv = mvI;

      // Approach stall guard: if walking toward a spot for > 8.5s without closing in, re-route cleanly
      if (mvI && !isCeremonyLocked) {
        if (v._approachD == null || d < v._approachD - 0.14) {
          v._approachD = d;
          v._approachT = 0;
        } else {
          v._approachT = (v._approachT || 0) + dt;
          if (v._approachT > 8.5) {
            v._approachT = 0;
            v._approachD = d;
            if (v.job) {
              const q =
                v.job.t === -10
                  ? this.sideSpot(v.job.x, v.job.z, p, 0.78, v)
                  : this.buildingFrontSpot(v.job.x, v.job.z, p, 0.58, v);
              v.tx = q.x;
              v.tz = q.z;
            } else if (v.task && !v.task.drop) {
              v.task.q = null;
              v.task = null;
            } else if (v.br) {
              this.brEnd(v);
            } else if (v.pk) {
              v.pk = null;
            } else if (v.tr) {
              v.tr = null;
              v.zt = null;
              v.zp = null;
              if (v.sx?.rt) v.sx.rt.dst = null;
              const s0 = this.spot();
              v.tx = s0.x;
              v.tz = s0.z;
            } else if (v.proc) {
              v.proc = null;
            } else if (!v.zt) {
              const s0 = this.spot();
              v.tx = s0.x;
              v.tz = s0.z;
            }
          }
        }
      } else {
        v._approachT = 0;
        v._approachD = d;
      }

      const atWorkSpot = !isAirborne && !mvI && !v.carry && !v.br && (v.look || 0) <= 0;
      const toolForNode = (t: number) => ['x', 'p', 'k', 's', 'u'][t] || '';
      const vTool = !atWorkSpot
        ? ''
        : v.job && d <= stopR + 0.14
        ? 'h'
        : v._personalBuild === 'work'
        ? 'h'
        : v._personalGather === 'wood'
        ? 'x'
        : v._personalGather === 'stone'
        ? 'p'
        : v.task && !v.task.drop && v.task.n && d <= stopR + 0.14
        ? toolForNode(v.task.n.t)
        : v.proc && d <= stopR + 0.16
        ? 'h'
        : v.pk?.td && d < 0.3
        ? 'w'
        : v.fe?.ph === 2
        ? 'w'
        : '';
      v._workTool = vTool;
      if (vTool === 'h' || vTool === 'x' || vTool === 'p' || vTool === 'k' || vTool === 'w' || vTool === 's' || vTool === 'u') {
        v._lastGatherTool = vTool;
      }
      const backTool = vTool
        ? ''
        : v.job || v._personalBuild === 'walk' || v.proc
        ? 'h'
        : v._personalGatherBack
        ? v._personalGatherBack
        : v.task
        ? v.task.drop
          ? v.carry
            ? toolForNode(v.carry.t)
            : ''
          : v.task.n
          ? toolForNode(v.task.n.t)
          : ''
        : v.pk?.td || v.fe
        ? 'w'
        : '';
      if (this.sectIslandVisible) {
        if (u.tools) {
          for (const tk in u.tools) {
            u.tools[tk].visible = tk === vTool;
          }
        } else if (u.hm) {
          u.hm.visible = !!vTool;
        }
        if (u.backTools) {
          for (const tk in u.backTools) {
            u.backTools[tk].visible = tk === backTool;
          }
        }
        if (u.backStrap) {
          u.backStrap.visible = !!backTool;
        }
      }
      this.stuck(p, mvI, 1.3, dt, v.tx, v.tz, 0.62, v);
      if (p.stk) {
        p.stk = 0;
        const inBedPath = !!((v.br?.k === 'sleep' && v.br.entered) || v.bedExit);
        if (!inBedPath && !this.isWalkable(v.tx, v.tz, 0.1)) {
          const safe = this.nearestWalkable(v.tx, v.tz, 0.12);
          if (safe) {
            v.tx = safe.x;
            v.tz = safe.z;
            if (v.tr) {
              v.tr.tx = safe.x;
              v.tr.tz = safe.z;
            }
            if (v.zt) {
              v.zt.x = safe.x;
              v.zt.z = safe.z;
            }
          }
        }
        if (!inBedPath) {
          v.fa = this.freeDir(p, v.tx, v.tz);
          v.sh = v.fa != null ? 0.95 : 0;
        }
        if (v.job) {
          const q =
            v.job.t === -10
              ? this.sideSpot(v.job.x, v.job.z, p, 0.78, v)
              : this.buildingFrontSpot(v.job.x, v.job.z, p, 0.58, v);
          v.tx = q.x;
          v.tz = q.z;
        } else if (!v.zt && !v.tr) {
          if (v.task && !v.task.drop) v.task.q = null;
          else if (v.proc) {
            const wh = this.bl.find((b) => b.t === 4 && !b.dead);
            if (wh) {
              const q = this.buildingFrontSpot(wh.x, wh.z, p, 0.59, v, wh);
              v.proc.x = q.x;
              v.proc.z = q.z;
              v.tx = q.x;
              v.tz = q.z;
            } else {
              v.proc = null;
            }
          } else if (!v.task && !v.br) {
            const s0 = this.spot();
            v.tx = s0.x;
            v.tz = s0.z;
          }
        }
      }

      let sw = 0,
        a0 = 0,
        a1 = 0,
        az0 = 0,
        az1 = 0,
        ay0 = 0,
        ay1 = 0,
        ea0 = 0,
        ea1 = 0,
        toolRoll = 0,
        tw = 0,
        ln = 0,
        by = 0,
        rz = 0,
        lz0 = 0,
        lz1 = 0,
        hop = 0,
        sitL = 0,
        wb = 0;
      if (!mvI || (d <= 1e-4 && !airborneBlocked)) {
        if (v.ceremonyStill || v.ceremonyFinish) {
          v.vx = 0;
          v.vz = 0;
          v.wb = 0;
        } else {
          const decay = Math.exp(-16 * adt);
          v.vx = (v.vx || 0) * decay;
          v.vz = (v.vz || 0) * decay;
          v.wb = (v.wb || 0) * Math.exp(-14 * adt);
        }
      }
      if (mvI && (d > 1e-4 || airborneBlocked)) {
        let curDx = dx;
        let curDz = dz;
        let curD = d;
        if (airborneBlocked && curD <= 0.25) {
          const safe = this.nearestWalkable(v.tx, v.tz, 0.14);
          if (safe) {
            v.tx = safe.x;
            v.tz = safe.z;
            curDx = v.tx - p.x;
            curDz = v.tz - p.z;
            curD = Math.hypot(curDx, curDz);
          }
        }
        const wkMv = this.getUnitMoveSpd(v);
        const baseSpd = (v.carry || v.zc ? 1.32 : 1.85) * wkMv * ((v.hb || 0) > 0 ? 1.35 : 1);
        const isVaulting = (p.ghost || 0) > 0;
        const pa = p as THREE.Vector3 & { ghostVoidLeap?: number; ghostLandX?: number; ghostLandZ?: number };
        const vs_ = isVaulting ? Math.max(baseSpd, pa.ghostVoidLeap ? 3.4 : 2.65) : baseSpd;
        v.vs_ = vs_;
        const useDetour = !isVaulting && (v.sh || 0) > 0 && v.fa != null && curD > 0.55;
        let aimDx = curDx;
        let aimDz = curDz;
        let aimD = curD;
        if (isVaulting && pa.ghostVoidLeap && pa.ghostLandX != null && pa.ghostLandZ != null) {
          const dLand = Math.hypot(pa.ghostLandX - p.x, pa.ghostLandZ - p.z);
          if (dLand > 0.22) {
            aimDx = pa.ghostLandX - p.x;
            aimDz = pa.ghostLandZ - p.z;
            aimD = dLand;
          } else {
            pa.ghostVoidLeap = 0;
          }
        }
        const dirX = useDetour ? Math.sin(v.fa!) : aimD > 1e-4 ? aimDx / aimD : Math.sin(v.m.rotation.y);
        const dirZ = useDetour ? Math.cos(v.fa!) : aimD > 1e-4 ? aimDz / aimD : Math.cos(v.m.rotation.y);
        let ux = dirX;
        let uz = dirZ;
        if (!isVaulting) {
          const steered = this.steer(p, dirX, dirZ, 0.12, curD, true, v.tx, v.tz, dt, v);
          ux = steered[0];
          uz = steered[1];
        } else {
          // Smooth flight straight toward destination while vaulting
          ux = dirX;
          uz = dirZ;
        }
        const kv = 1 - Math.exp(-(isVaulting ? 22 : 15) * adt);
        v.vx = (v.vx ?? ux * vs_) + (ux * vs_ - (v.vx ?? ux * vs_)) * kv;
        v.vz = (v.vz ?? uz * vs_) + (uz * vs_ - (v.vz ?? uz * vs_)) * kv;
        const stepX = v.vx * dt;
        const stepZ = v.vz * dt;
        const stepLen = Math.hypot(stepX, stepZ);
        if (stepLen > curD && curD > 1e-4 && !airborneBlocked && !pa.ghostVoidLeap) {
          p.x = v.tx;
          p.z = v.tz;
        } else {
          p.x += stepX;
          p.z += stepZ;
        }
        const moveSpd = Math.hypot(v.vx, v.vz);
        v.m.rotation.x = 0;
        v.m.rotation.z = 0;
        if (moveSpd > 0.12) {
          turn(v.m, Math.atan2(v.vx, v.vz), adt * 11);
        }
        v.wb = (v.wb || 0) + (Math.min(1, moveSpd / Math.max(0.4, vs_ * 0.68)) - (v.wb || 0)) * (1 - Math.exp(-15 * adt));
        v.wph = (v.wph == null ? v.ph : v.wph) + adt * (6.8 * Math.max(0.5, moveSpd)) * (0.55 + 0.45 * (v.wb || 0));
        const ws = Math.sin(v.wph);
        sw = ws * 0.80 * (v.wb || 0);
        a0 = -sw;
        a1 = sw;
        ln = 0.1 * (v.wb || 0);
        wb = 0;
        if (v.carry || v.zc) {
          const carrySpan = v.carry?.t === 0 ? 0.175 : 0.15;
          const carryPose = computeTwoHandCarryPose(wb * 0.35, carrySpan);
          a0 = carryPose.a0;
          a1 = carryPose.a1;
          az0 = carryPose.az0;
          az1 = carryPose.az1;
          ay0 = carryPose.ay0;
          ay1 = carryPose.ay1;
          ea0 = carryPose.ea0;
          ea1 = carryPose.ea1;
          ln = 0.18;
          sw *= 0.85;
        }
      } else if (isAirborne) {
        // Wait for airborne qinggong descent to finish touching down before any gathering/building/resting work begins
        v.vx = 0;
        v.vz = 0;
      } else if (v.bedExit && (v.bedExit.wakeT || 0) > 0) {
        // Standing smoothly up from lying on bed before walking straight out
        if ((v.ps?.ln ?? 0) > -0.75) {
          turn(v.m, Math.atan2(v.bedExit.x - p.x, v.bedExit.z - p.z), adt * 9);
        }
      } else if (v.zp && !v.job) {
        a0 = v.zp.a0;
        a1 = v.zp.a1;
        ln = v.zp.ln;
        az0 = v.zp.az0 || 0;
        az1 = v.zp.az1 || 0;
        ay0 = v.zp.ay0 || 0;
        ay1 = v.zp.ay1 || 0;
        ea0 = v.zp.ea0 || 0;
        ea1 = v.zp.ea1 || 0;
        toolRoll = v.zp.toolRoll || 0;
        tw = v.zp.tw || 0;
        by = v.zp.by || 0;
        sitL = v.zp.sitL || 0;
        lz0 = v.zp.lz0 || 0;
        lz1 = v.zp.lz1 || 0;
      } else if (v.br && !v.job) {
        const o = this.brPose(v, p, dt);
        a0 = o.a0;
        a1 = o.a1;
        az0 = o.az0 || 0;
        az1 = o.az1 || 0;
        ay0 = o.ay0 || 0;
        ay1 = o.ay1 || 0;
        ea0 = o.ea0 || 0;
        ea1 = o.ea1 || 0;
        lz0 = o.lz0 || 0;
        lz1 = o.lz1 || 0;
        ln = o.ln;
        by = o.by;
        rz = o.rz;
        hop = o.hop;
        sitL = o.sitL;
        sw = o.sw || 0;
      } else if (v.pk && v.pk.td && !v.job && d < 0.28) {
        const k = v.pk;
        if (k.t === 0) {
          k.t = 0.001;
          this.cb.pop(p.x, p.z, '🌿');
        }
        k.t += dt;
        const ka = k.a ?? v.m.rotation.y;
        turn(v.m, ka, adt * 10);
        // Deliberate, heavy two-handed hoe tilling rhythm with apex hold & planted stroke
        const cyc = (k.t * 0.92) % 1;
        const sweep = Math.sin(k.t * 1.45) * 0.13;
        const hw = evalHeavyTwoHandSwing(cyc);
        a1 = lerp(lerp(lerp(-0.82, -1.82, hw.u), -0.46, hw.s), -0.82, hw.r);
        ln = lerp(lerp(lerp(0.28, 0.08, hw.u), 0.52, hw.s), 0.28, hw.r);
        by = lerp(lerp(lerp(-0.02, 0.015, hw.u), -0.068, hw.s), -0.02, hw.r);
        const pose = computeTwoHandToolPose(a1, -0.24 + sweep * 0.22, -0.84, 0.13);
        a0 = pose.a0;
        az0 = pose.az0;
        az1 = pose.az1;
        ay0 = pose.ay0;
        ay1 = pose.ay1;
        ea0 = pose.ea0 || 0;
        ea1 = pose.ea1 || 0;
        toolRoll = pose.toolRoll || 0;
        tw = sweep + lerp(lerp(-0.06, -0.14, hw.u), lerp(0.1, -0.06, hw.r), hw.s);
        lz0 = -0.08;
        lz1 = 0.08;
        const hitN = Math.floor(k.t * 0.92 + 0.28);
        if (hitN > (k.n || 0)) {
          k.n = hitN;
          const tx = k.bx != null ? lerp(p.x, k.bx, 0.64) : p.x + Math.sin(ka) * 0.36;
          const tz = k.bz != null ? lerp(p.z, k.bz, 0.64) : p.z + Math.cos(ka) * 0.36;
          if (this.sectIslandVisible) {
            this.fx.farmTendFx(tx + sweep * 0.18, 0.16, tz, 'hoe');
          }
          this.cb.sfx?.('dig', tx, tz, { vol: 0.48, pitch: 0.92 });
        }
        if (k.t > 5) {
          v.pk = null;
          v.w = v.n = 0;
          v.rest = 0;
          if (v.sx || v.wk === 1) {
            this.cb.onDiscipleChore?.(v, 'farm', 1, 2);
          }
        }
      } else if (v.pk && !v.job && d < 0.5) {
        const k = v.pk;
        if (k.t === 0) {
          k.t = 0.001;
          this.cb.pop(p.x, p.z, '😮');
        }
        k.t += dt;
        const ka = k.a ?? v.m.rotation.y;
        turn(v.m, ka, adt * 8);
        const lean = Math.min(1, k.t / 0.25) * (k.t > 3.2 ? Math.max(0, 1 - (k.t - 3.2) / 0.2) : 1);
        ln = 0.78 * lean + Math.sin(this.atime * 2.5) * 0.04 * lean;
        a0 = a1 = -0.78 * lean - 0.1 + Math.sin(this.atime * 3) * 0.05;
        if (k.sl && k.t > 1.6 && k.t < 2.7) {
          if (k.sl === 1) {
            k.sl = 2;
            this.cb.pop(p.x, p.z, '😱');
            if (this.sectIslandVisible) {
              this.fx.burst(p.x + Math.sin(ka) * 0.4, 0, p.z + Math.cos(ka) * 0.4, 0x8a6a4a, 6, 0.7, 0.08);
            }
          }
          const w = Math.sin(this.atime * 26);
          a0 = w * 1.9;
          a1 = -w * 1.9;
          ln = 0.78 + Math.sin(this.atime * 15) * 0.3;
        }
        if (k.t > 3.6) {
          v.pk = null;
          v.w = v.n = 0;
          v.rest = 0;
        }
      } else if ((v.look || 0) > 0 && !v.carry && (v.job || v.task)) {
        rz = Math.sin(this.atime * 2.2 + v.ph) * 0.12;
        a0 = a1 = -0.25;
        ln = -0.05;
        turn(v.m, v.m.rotation.y + Math.sin(this.atime * 1.6 + v.ph) * 0.9, adt * 2.5);
      } else if (
        (v.job || v.task) &&
        !(v.task?.drop && (v.task.dropT || 0) > 0) &&
        d > (v.task && v.task.drop ? stopR + 0.14 : stopR + 0.12)
      ) {
        // approaching
      } else if (v.job) {
        const j = v.job;
        const HT = j.ht || 6;
        const jobBuilders = this.vs.filter((u) => u.job === j);
        const activeBuilders = jobBuilders.filter((u) => !u._mv && (u.look || 0) <= 0);
        const isLeadBuilder = (activeBuilders[0] || jobBuilders[0]) === v;
        turn(v.m, Math.atan2(j.x - p.x, j.z - p.z), adt * 12);
        if (!v.sc) {
          const sharedSc = jobBuilders.find((u) => u.sc)?.sc;
          v.sc = sharedSc || this.fx.scaffold(j.x, j.z);
          v.sc.visible = this.sectIslandVisible;
        }
        if (!v.w) v.swp = 0;
        v.swp = (v.swp || 0) + adt;
        const assistFactor = isLeadBuilder ? 1 : 0.6;
        const workAdd =
          dt *
          (1 + (this.cb.getRestFlag() ? 0.5 : 0) + this.cb.getBuildSpeedBonus()) *
          this.getUnitBuildSpd(v) *
          assistFactor;
        j.savedW = (j.savedW ?? v.w ?? 0) + workAdd;
        v.w = j.savedW;
        const phaseOffset = isLeadBuilder ? 0 : 0.48;
        const k = (v.swp * 1.05 + phaseOffset) % 1;
        const { u: u_, s: s_, r: r_ } = evalHeavyTwoHandSwing(k);
        // Heavy, solid two-handed carpenter mallet swing with apex hang and impact stick
        a1 = lerp(lerp(lerp(-0.72, -2.38, u_), -0.52, s_), -0.72, r_);
        const pose = computeTwoHandToolPose(a1, lerp(lerp(-0.26, -0.34, u_), -0.22, s_), -0.84, 0.11);
        a0 = pose.a0;
        az0 = pose.az0;
        az1 = pose.az1;
        ay0 = pose.ay0;
        ay1 = pose.ay1;
        ea0 = pose.ea0 || 0;
        ea1 = pose.ea1 || 0;
        toolRoll = pose.toolRoll || 0;
        tw = lerp(lerp(-0.04, -0.22, u_), lerp(0.16, -0.04, r_), s_);
        ln = lerp(lerp(0.08, -0.08, u_), lerp(0.38, 0.08, r_), s_);
        by = lerp(lerp(0, 0.015, u_), lerp(-0.052, 0, r_), s_);
        lz0 = -0.08;
        lz1 = 0.08;
        const n = Math.floor(v.swp * 1.05 + phaseOffset + 0.28);
        if (n > v.n) {
          v.n = n;
          if ((v.sx || v.wk === 1) && n % 3 === 0) {
            this.cb.onDiscipleChore?.(v, 'buildTick', 1);
          }
          const hCur = Math.min(1, v.w / HT);
          const hx = lerp(p.x, j.x, 0.45);
          const hz = lerp(p.z, j.z, 0.45);
          const hy = 0.22 + hCur * 0.42;
          if (this.sectIslandVisible) {
            this.fx.buildHammerFx(hx, hy, hz);
          }
          this.cb.sfx?.('build_tick', hx, hz, { vol: 0.58, pitch: 0.9 });
        }
        const q = v.sc.userData.p as THREE.Mesh;
        const h = Math.min(1, v.w / HT);
        q.scale.y = Math.max(0.01, h * 0.7);
        q.position.y = h * 0.35;
        if (j.savedW > HT) {
          for (const bWorker of jobBuilders) {
            if (bWorker.sc) {
              if (bWorker.sc.parent) {
                this.scene.remove(bWorker.sc);
                this.fx.disposeObjectTree(bWorker.sc);
              }
              bWorker.sc = null;
            }
            bWorker.job = null;
            bWorker.w = 0;
            bWorker.n = 0;
            bWorker.rest = 0;
            if (bWorker.sx || bWorker.wk === 1) {
              this.cb.onDiscipleChore?.(bWorker, 'build', 1);
            }
          }
          j.fn();
          if (this.sectIslandVisible) {
            this.fx.buildCompleteFx(j.x, j.z);
          }
          this.job = null;
          this.pt = Math.min(this.pt, 1.0);
          this.cb.onBuildComplete?.(j.t);
        }
      } else if (v.task) {
        if (v.task.drop) {
          const dtDrop = v.task;
          const DROP_DUR = 0.86;
          if (!dtDrop.dropT) {
            dtDrop.dropSpan = v.carry?.t === 0 ? 0.175 : 0.15;
            if (v.carry) dtDrop.dropKind = v.carry.t;
          }
          dtDrop.dropT = (dtDrop.dropT || 0) + adt;
          const dropU = Math.max(0, Math.min(1, dtDrop.dropT / DROP_DUR));
          const ssDrop = (x: number) => {
            const c = Math.max(0, Math.min(1, x));
            return c * c * (3 - 2 * c);
          };
          const d0Now = this.depot(p, v);
          const dropTarget =
            d0Now || (dtDrop.px != null && dtDrop.pz != null ? { x: dtDrop.px, z: dtDrop.pz } : null);
          if (dropTarget) {
            turn(v.m, Math.atan2(dropTarget.x - p.x, dropTarget.z - p.z), adt * 14);
          }

          const carrySpan = dtDrop.dropSpan ?? (v.carry?.t === 0 ? 0.175 : 0.15);
          if (dropU < 0.54) {
            const placeF = ssDrop(dropU / 0.5);
            const dropPose = computeTwoHandCarryPose(
              lerp(0, -0.115, placeF),
              carrySpan,
              lerp(0.185, 0.265, placeF)
            );
            a0 = dropPose.a0;
            a1 = dropPose.a1;
            az0 = dropPose.az0;
            az1 = dropPose.az1;
            ay0 = 0;
            ay1 = 0;
            ea0 = 0;
            ea1 = 0;
            ln = lerp(0.18, 0.5, placeF);
            by = lerp(0, -0.042, placeF);
            sitL = lerp(0, -0.32, placeF);
            lz0 = lerp(0, -0.075, placeF);
            lz1 = lerp(0, 0.075, placeF);
            if (v.carry?.m) {
              v.carry.m.position.set(0, lerp(0.36, 0.24, placeF), lerp(0.19, 0.275, placeF));
              v.carry.m.rotation.x = lerp(0, 0.18, placeF);
              const nestScale = dropU > 0.4 ? lerp(1, 0.86, ssDrop((dropU - 0.4) / 0.14)) : 1;
              v.carry.m.scale.setScalar(nestScale);
            }
          } else {
            if (!dtDrop.dropDone) {
              dtDrop.dropDone = true;
              const c = v.carry;
              const dropPx = dtDrop.px;
              const dropPz = dtDrop.pz;
              if (c) {
                const qty = c.t === 2 ? (c.q ?? 0) : (c.y ?? 0);
                const maxCap = this.capR || 100;
                if (c.t === 2) this.food = Math.min(maxCap, this.food + (c.q ?? 0));
                else if (c.t === 1) this.stone = Math.min(maxCap, this.stone + (c.y ?? 0));
                else if (c.t === 3) this.dirt = Math.min(maxCap, this.dirt + (c.y ?? 0));
                else if (c.t === 4) this.water = Math.min(maxCap, this.water + (c.y ?? 0));
                else this.wood = Math.min(maxCap, this.wood + (c.y ?? 0));
                if (v.sx || v.wk === 1) {
                  this.cb.onDiscipleChore?.(v, 'deliver', qty || 1, c.t);
                }
                if (c.m) u.b.remove(c.m);
                v.carry = null;
                if (d0Now) {
                  const fxX = lerp(d0Now.x, p.x, 0.36);
                  const fxZ = lerp(d0Now.z, p.z, 0.36);
                  if (this.sectIslandVisible) this.fx.burst(fxX, 0.36, fxZ, 0xffe08a, 5, 1, 0.06);
                  this.cb.sfx?.('dig', fxX, fxZ, { vol: 0.3, pitch: 1.15 });
                } else {
                  const ps =
                    dropPx != null && dropPz != null && this.isCleanPileSpot(dropPx, dropPz, c.t)
                      ? { x: dropPx, z: dropPz }
                      : this.campPileSpot(c.t, p);
                  this.groundPile(c.t, ps.x, ps.z);
                  if (this.sectIslandVisible) this.fx.burst(ps.x, 0.25, ps.z, 0xffe08a, 4, 0.9, 0.05);
                  this.cb.sfx?.('dig', ps.x, ps.z, { vol: 0.28, pitch: 1.15 });
                }
              }
            }

            const relF = ssDrop((dropU - 0.54) / 0.46);
            const endPose = computeTwoHandCarryPose(-0.115, carrySpan, 0.265);
            const openOut = Math.sin(Math.min(1, relF * 1.15) * Math.PI) * 0.16;
            a0 = lerp(endPose.a0, 0, relF);
            a1 = lerp(endPose.a1, 0, relF);
            az0 = lerp(endPose.az0, 0, relF) + openOut;
            az1 = lerp(endPose.az1, 0, relF) - openOut;
            ay0 = 0;
            ay1 = 0;
            ea0 = 0;
            ea1 = 0;
            ln = lerp(0.5, 0, relF);
            by = lerp(-0.042, 0, relF);
            sitL = lerp(-0.32, 0, relF);
            lz0 = lerp(-0.075, 0, relF);
            lz1 = lerp(0.075, 0, relF);
          }

          if (dropU >= 1) {
            v.task = null;
            v.rest = 0;
          }
        } else {
          const n = v.task.n as ResourceNode;
          turn(v.m, Math.atan2(n.x - p.x, n.z - p.z), adt * 12);
          if (!v.w) v.swp = 0;
          v.swp = (v.swp || 0) + adt;
          v.w += dt * this.getUnitGatherSpd(v);
          const ty = n.t;
          const rate = ty === 4 ? 0.78 : ty === 3 ? 0.82 : ty === 2 ? 0.98 : ty === 0 ? 0.92 : 0.86;
          const k = (v.swp * rate) % 1;
          const ss_ = (x: number) => {
            x = Math.max(0, Math.min(1, x));
            return x * x * (3 - 2 * x);
          };
          const { u: u_, s: s_, r: r_ } = evalHeavyTwoHandSwing(k);

          if (ty === 2) {
            // Harvesting herbs/crops: low grounded stance + deliberate heavy two-handed sickle sweep
            const wind = ss_(k / 0.42);
            const cutF = ss_((k - 0.46) / 0.2);
            const resetF = ss_((k - 0.78) / 0.22);
            const sw = lerp(lerp(0, -1, wind), 1, cutF);
            a1 = lerp(lerp(lerp(-0.88, -1.28, wind), -0.74, cutF), -0.88, resetF);
            const pose = computeTwoHandToolPose(a1, lerp(lerp(-0.36, -0.4, wind), lerp(-0.12, -0.34, resetF), cutF), -0.84, 0.1);
            a0 = pose.a0;
            az0 = pose.az0;
            az1 = pose.az1;
            ay0 = pose.ay0;
            ay1 = pose.ay1;
            ea0 = pose.ea0 || 0;
            ea1 = pose.ea1 || 0;
            toolRoll = pose.toolRoll || 0;
            tw = lerp(sw * 0.34, -0.1, resetF);
            ln = lerp(0.42 + Math.abs(sw) * 0.08, 0.4, resetF);
            by = -0.068 - cutF * (1 - resetF) * 0.018;
            lz0 = -0.085;
            lz1 = 0.085;
          } else if (ty === 0) {
            // Woodcutting: heavy two-handed diagonal windup -> brief apex pause -> solid across-trunk chop -> stick
            a1 = lerp(lerp(lerp(-0.78, -2.32, u_), -0.68, s_), -0.78, r_);
            const pose = computeTwoHandToolPose(a1, lerp(lerp(-0.28, -0.4, u_), -0.2, s_), -0.84, 0.12);
            a0 = pose.a0;
            az0 = pose.az0;
            az1 = pose.az1;
            ay0 = pose.ay0;
            ay1 = pose.ay1;
            ea0 = pose.ea0 || 0;
            ea1 = pose.ea1 || 0;
            toolRoll = pose.toolRoll || 0;
            tw = lerp(lerp(-0.08, -0.42, u_), lerp(0.32, -0.08, r_), s_);
            ln = lerp(lerp(0.06, -0.12, u_), lerp(0.38, 0.06, r_), s_);
            rz = lerp(lerp(0, -0.13, u_), lerp(0.15, 0, r_), s_);
            by = lerp(lerp(0, 0.018, u_), lerp(-0.062, 0, r_), s_);
            lz0 = -0.09;
            lz1 = 0.09;
          } else if (ty === 3) {
            // Digging dirt: firm shovel plunge & brief hold -> heavy earth lift/heave -> deliberate toss -> reset
            if (k < 0.28) {
              const f = ss_(k / 0.28);
              a1 = lerp(-0.96, -0.4, f * f);
              ln = lerp(0.16, 0.56, f);
              by = lerp(0, -0.075, f);
              tw = lerp(0.06, -0.06, f);
            } else if (k < 0.42) {
              // Brief pause while blade seats deep in the soil
              a1 = -0.4;
              ln = 0.56;
              by = -0.075;
              tw = -0.06;
            } else if (k < 0.78) {
              const f = ss_((k - 0.42) / 0.36);
              a1 = lerp(-0.4, -1.42, f);
              ln = lerp(0.56, 0.08, f);
              by = lerp(-0.075, 0.012, f);
              tw = lerp(-0.06, 0.3, f);
            } else {
              const f = ss_((k - 0.78) / 0.22);
              a1 = lerp(-1.42, -0.96, f);
              ln = lerp(0.08, 0.16, f);
              by = lerp(0.012, 0, f);
              tw = lerp(0.3, 0.06, f);
            }
            const pose = computeTwoHandToolPose(a1, -0.26, -0.84, 0.12);
            a0 = pose.a0;
            az0 = pose.az0;
            az1 = pose.az1;
            ay0 = pose.ay0;
            ay1 = pose.ay1;
            ea0 = pose.ea0 || 0;
            ea1 = pose.ea1 || 0;
            toolRoll = pose.toolRoll || 0;
            lz0 = -0.085;
            lz1 = 0.085;
          } else if (ty === 4) {
            // Scooping water from spirit well: steady two-handed dip -> calm fill swirl -> weighted lift
            if (k < 0.3) {
              const f = ss_(k / 0.3);
              a1 = lerp(-1.12, -0.36, f);
              ln = lerp(0.12, 0.5, f);
              by = lerp(0, -0.055, f);
              tw = lerp(0, -0.06, f);
            } else if (k < 0.56) {
              const f = ss_((k - 0.3) / 0.26);
              const swirl = Math.sin(f * Math.PI);
              a1 = -0.36 - swirl * 0.15;
              ln = 0.5 - swirl * 0.04;
              by = -0.055;
              tw = -0.06 + swirl * 0.18;
            } else if (k < 0.86) {
              const f = ss_((k - 0.56) / 0.3);
              a1 = lerp(-0.36, -1.18, f);
              ln = lerp(0.5, 0.06, f);
              by = lerp(-0.055, 0.015, f);
              tw = lerp(0.08, 0, f);
            } else {
              const f = ss_((k - 0.86) / 0.14);
              a1 = lerp(-1.18, -1.12, f);
              ln = lerp(0.06, 0.12, f);
              by = lerp(0.015, 0, f);
              tw = 0;
            }
            const pose = computeTwoHandToolPose(a1, -0.26, -0.84, 0.11);
            a0 = pose.a0;
            az0 = pose.az0;
            az1 = pose.az1;
            ay0 = pose.ay0;
            ay1 = pose.ay1;
            ea0 = pose.ea0 || 0;
            ea1 = pose.ea1 || 0;
            toolRoll = pose.toolRoll || 0;
            lz0 = -0.075;
            lz1 = 0.075;
          } else {
            // Mining stone: heavy two-handed overhead hoist -> apex pause -> crushing downward cleave -> recoil hold
            a1 = lerp(lerp(lerp(-0.56, -2.68, u_), -0.3, s_), -0.56, r_);
            const pose = computeTwoHandToolPose(a1, -0.26, -0.84, 0.12);
            a0 = pose.a0;
            az0 = pose.az0;
            az1 = pose.az1;
            ay0 = pose.ay0;
            ay1 = pose.ay1;
            ea0 = pose.ea0 || 0;
            ea1 = pose.ea1 || 0;
            toolRoll = pose.toolRoll || 0;
            tw = lerp(lerp(0, -0.18, u_), lerp(0.12, 0, r_), s_);
            ln = lerp(lerp(0.06, -0.22, u_), lerp(0.56, 0.06, r_), s_);
            by = lerp(lerp(0, 0.024, u_), lerp(-0.082, 0, r_), s_);
            hop = u_ * (1 - s_) * 0.024;
            lz0 = -0.095;
            lz1 = 0.095;
          }
          const hitPhase = ty === 4 ? 0.52 : ty === 3 ? 0.62 : ty === 2 ? 0.36 : 0.28;
          const c = Math.floor(v.swp * rate + hitPhase);
          if (c > v.n) {
            v.n = c;
            n.hit = 0.26;
            if (ty === 4) {
              if (this.sectIslandVisible) this.fx.waterScoopFx(n.x, 0.13, n.z);
              this.cb.sfx?.('splash', n.x, n.z, { vol: 0.58, pitch: 0.92 });
            } else if (ty === 3) {
              const bx = lerp(n.x, p.x, 0.24);
              const bz = lerp(n.z, p.z, 0.24);
              const dxAway = p.x - n.x;
              const dzAway = p.z - n.z;
              const dLen = Math.hypot(dxAway, dzAway) || 1;
              if (this.sectIslandVisible) this.fx.earthDigFx(bx, 0.15, bz, dxAway / dLen, dzAway / dLen);
              this.cb.sfx?.('dig', bx, bz, { vol: 0.54 });
            } else if (ty === 0) {
              const bx = lerp(n.x, p.x, 0.22);
              const bz = lerp(n.z, p.z, 0.22);
              if (this.sectIslandVisible) this.fx.woodChopFx(bx, 0.34, bz, p.x, p.z, n.x, n.z);
              this.cb.sfx?.('chop', bx, bz, { vol: 0.58 });
            } else if (ty === 2) {
              const bx = lerp(n.x, p.x, 0.32);
              const bz = lerp(n.z, p.z, 0.32);
              if (this.sectIslandVisible) {
                this.fx.farmTendFx(bx, 0.22, bz, 'harvest', Math.atan2(n.x - p.x, n.z - p.z));
              }
              this.cb.sfx?.('harvest', bx, bz, { vol: 0.52 });
            } else {
              const bx = lerp(n.x, p.x, 0.32);
              const bz = lerp(n.z, p.z, 0.32);
              if (this.sectIslandVisible) this.fx.stoneMineFx(bx, 0.28, bz, p.x, p.z);
              this.cb.sfx?.('mine', bx, bz, { vol: 0.58 });
            }
          }
          if (v.w > (n.t === 2 || this.tools ? 2 : 3.5)) {
            const yieldExtra = this.getUnitYieldBonus(v);
            if (n.t === 2 && n.b) {
              n.hp = 0;
              n.workW = 0;
              n.m.visible = false;
              n.b.ripe = 0;
              const cropBasket = new THREE.Group();
              cropBasket.position.set(0, 0.36, 0.19);
              mkMesh(gCyl(0.145, 0.11, 0.13, 8), 0x9c7036, 0, -0.02, 0, cropBasket, 0, { roughness: 0.9 });
              mkMesh(gCyl(0.152, 0.146, 0.022, 8), 0x6b471e, 0, 0.045, 0, cropBasket, 0, { roughness: 0.9 });
              const mound = mkMesh(gIco(0.125, 0), 0xebbf4d, 0, 0.055, 0, cropBasket, 0x5c420c, { roughness: 0.78 });
              mound.scale.set(1.0, 0.62, 1.0);
              mkMesh(gIco(0.068, 0), 0x56b458, 0.045, 0.088, 0.035, cropBasket, 0x164a14, { roughness: 0.82 });
              if (v.av2) cropBasket.traverse((o) => o.layers.set(1));
              u.b.add(cropBasket);
              v.carry = {
                t: 2,
                q: Math.round(4 * n.b.l) + yieldExtra,
                m: cropBasket,
              };
            } else {
              n.workW = 0;
              if (--n.hp <= 0) {
                n.re = n.rt = n.t === 0 ? 10 : n.t === 4 ? 11 : 14;
                const endCol =
                  n.t === 0 ? 0x3fae4a : n.t === 3 ? 0x8a5c34 : n.t === 4 ? 0x4ad2ff : 0x9aa0a6;
                if (this.sectIslandVisible) this.fx.burst(n.x, 0.4, n.z, endCol, 16, 1.8, 0.13);
              }
              const carryMesh = new THREE.Group();
              carryMesh.position.set(0, 0.36, 0.19);
              if (n.t === 1) {
                const rock = mkMesh(gDodeca(0.14, 0), 0x848b92, 0, 0, 0, carryMesh, 0, { roughness: 0.86, flatShading: true });
                rock.scale.set(1.1, 0.85, 0.95);
                mkMesh(gDodeca(0.055, 0), 0x7aeaff, 0.05, 0.07, 0.04, carryMesh, 0x1a82a6);
              } else if (n.t === 3) {
                const sack = mkMesh(gCyl(0.11, 0.14, 0.22, 6), 0xb89660, 0, 0, 0, carryMesh, 0, { roughness: 0.9 });
                sack.rotation.z = 0.08;
                mkMesh(gDodeca(0.09, 0), 0x8a5c34, 0, 0.1, 0, carryMesh, 0, { roughness: 0.92, flatShading: true });
              } else if (n.t === 4) {
                mkMesh(gCyl(0.13, 0.1, 0.19, 7), 0x9c6b38, 0, -0.01, 0, carryMesh, 0, { roughness: 0.82 });
                mkMesh(gCyl(0.134, 0.134, 0.024, 7), 0x4b535c, 0, 0.032, 0, carryMesh, 0, { roughness: 0.5 });
                mkMesh(gCyl(0.114, 0.114, 0.022, 7), 0x48d2ff, 0, 0.092, 0, carryMesh, 0x1896c8, { roughness: 0.14 });
              } else {
                const bark = mkMesh(gCyl(0.078, 0.082, 0.42, 6), 0x7a4c28, 0, 0, 0, carryMesh, 0, { roughness: 0.84 });
                bark.rotation.z = Math.PI / 2;
                const cut = mkMesh(gCyl(0.06, 0.06, 0.436, 6), 0xe6c38c, 0, 0, 0, carryMesh, 0, { roughness: 0.78 });
                cut.rotation.z = Math.PI / 2;
              }
              if (v.av2) carryMesh.traverse((o) => o.layers.set(1));
              u.b.add(carryMesh);
              v.carry = {
                t: n.t,
                y: (this.tools ? 3 : 1) + yieldExtra,
                m: carryMesh,
              };
            }
            if (v.sx || v.wk === 1) {
              this.cb.onDiscipleChore?.(v, 'gather', 1, n.t);
            }
            v.task = null;
            v.w = v.n = 0;
          }
        }
      } else if (v.proc && d <= stopR + 0.18) {
        const pr = v.proc;
        turn(v.m, Math.atan2(pr.bx - p.x, pr.bz - p.z), adt * 12);
        pr.swp = (pr.swp || 0) + adt;
        const k = (pr.swp * 0.95) % 1;
        const { u: u_, s: s_, r: r_ } = evalHeavyTwoHandSwing(k);
        a1 = lerp(lerp(lerp(-0.74, -2.05, u_), -0.54, s_), -0.74, r_);
        const pose = computeTwoHandToolPose(a1, lerp(lerp(-0.24, -0.32, u_), -0.2, s_), -0.84, 0.11);
        a0 = pose.a0;
        az0 = pose.az0;
        az1 = pose.az1;
        ay0 = pose.ay0;
        ay1 = pose.ay1;
        ea0 = pose.ea0 || 0;
        ea1 = pose.ea1 || 0;
        toolRoll = pose.toolRoll || 0;
        tw = lerp(lerp(-0.04, -0.18, u_), lerp(0.14, -0.04, r_), s_);
        ln = lerp(lerp(0.1, -0.04, u_), lerp(0.32, 0.1, r_), s_);
        by = lerp(lerp(0, 0.012, u_), lerp(-0.04, 0, r_), s_);
        lz0 = -0.08;
        lz1 = 0.08;
        const hitN = Math.floor(pr.swp * 0.95 + 0.28);
        if (hitN > (pr.n || 0)) {
          pr.n = hitN;
          const hx = lerp(p.x, pr.bx, 0.48);
          const hz = lerp(p.z, pr.bz, 0.48);
          if (this.sectIslandVisible && hitN % 2 === 0) {
            this.fx.buildHammerFx(hx, 0.34, hz);
          }
          if (hitN % 2 === 0) {
            this.cb.sfx?.('build_tick', hx, hz, { vol: 0.38, pitch: 1.05 });
          }
        }
      } else if (!v.proc) {
        const s0 = this.spot();
        v.tx = s0.x;
        v.tz = s0.z;
      }

      const gDur = p.ghostDur || 1.05;
      const gH = p.ghostH || 1.2;
      if ((p.landT || 0) > 0 && (p.ghost || 0) <= 0) {
        p.landT = Math.max(0, (p.landT || 0) - dt);
      }
      const baseGroundY = this.jy(p);
      let sleepSurfaceY = baseGroundY;
      if (v.br?.k === 'sleep' && v.br.bedY != null) {
        const deckLiftY = Math.max(baseGroundY, v.br.bedY - 0.056);
        if (v.br.t > 0) {
          const sleepEnv = Math.min(1, Math.min(v.br.t / 0.24, Math.max(0, (v.br.d - v.br.t) / 0.24)));
          sleepSurfaceY = lerp(deckLiftY, v.br.bedY, sleepEnv);
        } else if (v.br.entered && v.br.bedB) {
          const distCenter = Math.hypot(p.x - v.br.bedB.x, p.z - v.br.bedB.z);
          if (distCenter < 0.56) {
            const stepFrac = Math.max(0, Math.min(1, (0.56 - distCenter) / 0.16));
            sleepSurfaceY = lerp(baseGroundY, deckLiftY, stepFrac);
          }
        }
      } else if (v.bedExit) {
        const exitBedY = v.bedExit.bedY ?? baseGroundY + 0.11;
        const deckLiftY = Math.max(baseGroundY, exitBedY - 0.056);
        if ((v.bedExit.wakeT || 0) > 0) {
          const wakeDur = Math.max(0.1, v.bedExit.wakeDur || 0.32);
          const wakeEnv = Math.max(0, Math.min(1, (v.bedExit.wakeT || 0) / wakeDur));
          sleepSurfaceY = lerp(deckLiftY, exitBedY, wakeEnv);
        } else {
          const distCenter = Math.hypot(p.x - v.bedExit.b.x, p.z - v.bedExit.b.z);
          if (distCenter < 0.56) {
            const stepFrac = Math.max(0, Math.min(1, (0.56 - distCenter) / 0.16));
            sleepSurfaceY = lerp(baseGroundY, deckLiftY, stepFrac);
          }
        }
      }

      if (!this.sectIslandVisible) {
        if ((p.ghost || 0) > 0) {
          const uProg = 1 - Math.max(0, Math.min(1, (p.ghost || 0) / gDur));
          const qj = evalQinggongJump(uProg, 1.32);
          p.y = qj.arc * gH + baseGroundY + hop * (1 - qj.env);
        } else {
          p.y = sleepSurfaceY + hop + (v.ceremonyFloatY || 0) + (v.daoFloatY || 0);
        }
        continue;
      }

      const sk =
        (mvI ? '1' : '0') +
        (v.br ? v.br.k : '') +
        (v.job ? 'j' : '') +
        (v._personalBuild || '') +
        (v.task ? (v.task.drop ? ((v.task.dropT || 0) > 0 ? 'dp' : 'd') : v.task.n ? 'g' + v.task.n.t : '') : '') +
        (v.carry ? 'c' : '') +
        (v.proc ? 'pr' : '') +
        (v.pk ? 'p' : '');
      if (sk !== v.sk) {
        v.sk = sk;
        v.bl = 0.3;
      }
      v.bl = Math.max(0, (v.bl || 0) - adt);
      const P_ =
        v.ps ||
        (v.ps = {
          a0: 0,
          a1: 0,
          az0: 0,
          az1: 0,
          ay0: 0,
          ay1: 0,
          ea0: 0,
          ea1: 0,
          toolRoll: 0,
          tw: 0,
          ln: 0,
          by: 0,
          rz: 0,
          lz0: 0,
          lz1: 0,
          hop: 0,
          sitL: 0,
          wb: 0,
          sw: 0,
        });
      const kk = 1 - Math.exp(-((v.bl || 0) > 0 ? 11 : 18) * adt);
      const kkWalkLeg = mvI ? 1 - Math.exp(-22 * adt) : kk;
      P_.sw = (P_.sw || 0) + (sw - (P_.sw || 0)) * (mvI ? kkWalkLeg : kk);
      sw = P_.sw;
      P_.a0 += (a0 - P_.a0) * kk;
      P_.a1 += (a1 - P_.a1) * kk;
      P_.az0 = (P_.az0 || 0) + (az0 - (P_.az0 || 0)) * kk;
      P_.az1 = (P_.az1 || 0) + (az1 - (P_.az1 || 0)) * kk;
      P_.ay0 = (P_.ay0 || 0) + (ay0 - (P_.ay0 || 0)) * kk;
      P_.ay1 = (P_.ay1 || 0) + (ay1 - (P_.ay1 || 0)) * kk;
      P_.ea0 = (P_.ea0 || 0) + (ea0 - (P_.ea0 || 0)) * kk;
      P_.ea1 = (P_.ea1 || 0) + (ea1 - (P_.ea1 || 0)) * kk;
      const dToolRoll = Math.atan2(
        Math.sin(toolRoll - (P_.toolRoll || 0)),
        Math.cos(toolRoll - (P_.toolRoll || 0))
      );
      P_.toolRoll = (P_.toolRoll || 0) + dToolRoll * kk;
      P_.tw = (P_.tw || 0) + (tw - (P_.tw || 0)) * kk;
      P_.ln += (ln - P_.ln) * kk;
      P_.by += (by - P_.by) * kk;
      P_.rz += (rz - P_.rz) * (mvI && rz === 0 ? kkWalkLeg : kk);
      P_.lz0 = (P_.lz0 || 0) + (lz0 - (P_.lz0 || 0)) * kk;
      P_.lz1 = (P_.lz1 || 0) + (lz1 - (P_.lz1 || 0)) * kk;
      P_.hop += (hop - P_.hop) * kk;
      P_.sitL += (sitL - P_.sitL) * (mvI && sitL === 0 ? kkWalkLeg : kk);
      P_.wb += (wb - P_.wb) * kk;
      a0 = P_.a0;
      a1 = P_.a1;
      az0 = P_.az0;
      az1 = P_.az1;
      ay0 = P_.ay0;
      ay1 = P_.ay1;
      ea0 = P_.ea0;
      ea1 = P_.ea1;
      toolRoll = P_.toolRoll;
      tw = P_.tw;
      ln = P_.ln;
      by = P_.by;
      rz = P_.rz;
      lz0 = P_.lz0;
      lz1 = P_.lz1;
      hop = P_.hop;
      sitL = P_.sitL;
      wb = P_.wb;

      const lg = Math.min(1, Math.abs(sitL) / 1.45);
      u.leg[0].rotation.x = sitL + sw * (1 - lg);
      u.leg[1].rotation.x = sitL - sw * (1 - lg);
      u.leg[0].rotation.z = lz0;
      u.leg[1].rotation.z = lz1;
      u.arm[0].rotation.set(a0, ay0, az0);
      u.arm[1].rotation.set(a1, ay1, az1);
      if (u.forearm?.[0]) u.forearm[0].rotation.set(ea0, 0, 0);
      if (u.forearm?.[1]) u.forearm[1].rotation.set(ea1, 0, 0);
      if (u.tWrap) {
        u.tWrap.rotation.set(0, 0, vTool ? getTwoHandToolRoll(vTool, az1, toolRoll) : 0);
      }
      u.b.rotation.x = ln;
      u.b.rotation.y = tw;
      u.b.rotation.z =
        rz + (v.pk && v.pk.sl === 2 && v.pk.t > 1.6 && v.pk.t < 2.7 ? Math.sin(this.atime * 30) * 0.2 : 0);
      u.b.position.y = Math.max(
        by,
        computeVillagerMinBodyY(u.b.rotation.x, u.leg[0].rotation.x, u.leg[1].rotation.x)
      );
      if ((p.ghost || 0) > 0) {
        const uProg = 1 - Math.max(0, Math.min(1, (p.ghost || 0) / gDur));
        const qj = evalQinggongJump(uProg, 1.32);
        const dip = -0.068 * qj.prep - 0.064 * qj.land;
        const prepOrLand = Math.max(qj.prep * 0.85, qj.land * 0.9);
        const legFront = -0.76 + qj.ascent * 0.2;
        const legBack = 0.5 - qj.ascent * 0.2;
        let va0 = lerp(a0, prepOrLand > 0.02 ? 0.32 : a0, qj.prep * 0.55);
        let va1 = lerp(a1, prepOrLand > 0.02 ? 0.32 : a1, qj.prep * 0.55);
        let vaz0 = az0;
        let vaz1 = az1;
        if (v.carry || v.zc) {
          va0 = a0;
          va1 = a1;
        } else {
          va0 = lerp(va0, -0.72 + qj.floatSway * 0.08, qj.env);
          va1 = lerp(va1, -0.34 - qj.floatSway * 0.06, qj.env);
          vaz0 = lerp(vaz0, -0.34, qj.env) - 0.22 * qj.land;
          vaz1 = lerp(vaz1, 0.34, qj.env) + 0.22 * qj.land;
        }
        u.arm[0].rotation.set(va0, v.carry || v.zc ? ay0 : ay0 * (1 - qj.env * 0.7), vaz0);
        u.arm[1].rotation.set(va1, v.carry || v.zc ? ay1 : ay1 * (1 - qj.env * 0.7), vaz1);
        if (u.forearm?.[0]) u.forearm[0].rotation.set(v.carry || v.zc ? ea0 : lerp(ea0, -0.22, qj.env), 0, 0);
        if (u.forearm?.[1]) u.forearm[1].rotation.set(v.carry || v.zc ? ea1 : lerp(ea1, -0.18, qj.env), 0, 0);
        let vlx = lerp(u.leg[0].rotation.x, -0.4, prepOrLand * 0.8);
        let vrx = lerp(u.leg[1].rotation.x, -0.28, prepOrLand * 0.8);
        vlx = lerp(vlx, legFront, qj.env);
        vrx = lerp(vrx, legBack, qj.env);
        u.leg[0].rotation.x = vlx;
        u.leg[1].rotation.x = vrx;
        u.leg[0].rotation.z = lerp(lz0, -0.06, qj.env);
        u.leg[1].rotation.z = lerp(lz1, 0.06, qj.env);
        u.b.rotation.x = lerp(ln + 0.2 * qj.prep, 0.18 + qj.floatSway * 0.04, qj.env) + 0.14 * qj.land;
        u.b.rotation.y = lerp(tw, 0, qj.env * 0.85);
        u.b.rotation.z = u.b.rotation.z + qj.floatSway * 0.055;
        u.b.position.y = Math.max(
          by + dip + qj.floatSway * 0.025,
          computeVillagerMinBodyY(u.b.rotation.x, u.leg[0].rotation.x, u.leg[1].rotation.x)
        );
        p.y = qj.arc * gH + baseGroundY + hop * (1 - qj.env);
        if (qj.arc * gH > 0.16) {
          p.windT = (p.windT || 0) - dt;
          if (p.windT <= 0) {
            p.windT = 0.15;
            this.fx.jumpWind(p.x, p.y, p.z, 0xe8f7ff, 0.58, 'glide', v.vx || 0, v.vz || 0);
          }
        }
      } else if ((p.landT || 0) > 0) {
        const ld = Math.pow(Math.sin((Math.min(0.28, p.landT || 0) / 0.28) * Math.PI * 0.5), 1.2);
        u.leg[0].rotation.x = lerp(u.leg[0].rotation.x, -0.34, ld * 0.58);
        u.leg[1].rotation.x = lerp(u.leg[1].rotation.x, -0.22, ld * 0.58);
        u.b.rotation.x = ln + 0.12 * ld;
        u.b.position.y = Math.max(
          by - 0.048 * ld,
          computeVillagerMinBodyY(u.b.rotation.x, u.leg[0].rotation.x, u.leg[1].rotation.x)
        );
        p.y = sleepSurfaceY + hop + (v.ceremonyFloatY || 0) + (v.daoFloatY || 0);
      } else {
        p.y = sleepSurfaceY + hop + (v.ceremonyFloatY || 0) + (v.daoFloatY || 0);
      }
    }

    this.wave = Math.floor(this.popN / 2) + this.stage;
    this.sepAll();
  }

  private bHeight(b: BuildingEntry): number {
    if (b.t === 4) return [0.4, 0.5, 0.6, 0.9][Math.min(3, b.l - 1)];
    if (b.t === 2) return [0.9, 1.25, 1.3, 3.4][Math.min(3, b.l - 1)];
    if (b.t === 1) return [0.5, 0.6, 1.4, 1.6][Math.min(3, b.l - 1)];
    if (b.t >= 15 && b.t <= 20) return [0.7, 0.85, 1.05, 1.3][Math.min(3, b.l - 1)];
    if (DEC.includes(b.t)) {
      return ({ 9: 0.2, 10: 0.6, 11: 0.55, 12: 0.9, 13: 1, 14: 0.7, 21: 0.5, 22: 0.9, 23: 1, 24: 0.75, 25: 0.3, 27: 0.7 } as Record<number, number>)[b.t] || 0.5;
    }
    if (b.t >= 5 && b.t <= 8) return 0.55 + 0.12 * b.l;
    if (b.t === 3) return 0.45 + 0.12 * b.l;
    if (b.t === 46) return 0.72 + Math.max(0, (b.l || 1) - 1) * 0.05;
    return 0.6 + 0.08 * Math.min(4, b.l);
  }

  public getBuildingTopY(b: BuildingEntry): number {
    if (b.t === 26) return 0.45;
    if (b.t === 34) return 1.12;
    if (b.t === 46) return 0.86 + Math.max(0, (b.l || 1) - 1) * 0.06;
    if ((b.t >= 28 && b.t <= 30) || (b.t >= 41 && b.t <= 45)) return 0.78;
    return Math.max(0.62, this.bHeight(b) + 0.16);
  }

  public getTavernInfo(): { x: number; z: number; g: THREE.Group } | null {
    return this.TV || null;
  }

  private pickMerchantPortalSpot(stop: { x: number; z: number }): {
    ex: number;
    ez: number;
    portalX: number;
    portalZ: number;
    yaw: number;
  } {
    const tmpPos = new THREE.Vector3();
    let best: { q: TileCoord; outX: number; outZ: number } | null = null;
    let bestScore = -1e9;
    let fallbackBest: { q: TileCoord; outX: number; outZ: number } | null = null;
    let fallbackScore = -1e9;

    for (const q of this.tl) {
      const k = `${q.i},${q.j}`;
      if (
        q.isTrainZone ||
        this.grid[k] ||
        this.strm[k] ||
        k === this.padTileKey ||
        this.isInFountainPlaza(q.i, q.j) ||
        this.isNearJumpPoint(q.i, q.j)
      ) {
        continue;
      }

      let emptyNeighbors = 0;
      let outX = 0;
      let outZ = 0;
      for (const [a, b] of N4) {
        if (!this.land[`${q.i + a},${q.j + b}`]) {
          emptyNeighbors++;
          outX += a;
          outZ += b;
        }
      }
      if (emptyNeighbors === 0) continue;

      if (!this.isWalkable(q.x, q.z, 0.16) || this.isBlockedAt(q.x, q.z, 0.22) || this.onRiver(q.x, q.z, 0.24)) {
        continue;
      }
      if (Math.hypot(q.x - this.FX, q.z - this.FZ) < 1.85 || Math.hypot(q.x - this.BX, q.z - this.BZ) < 1.35) {
        continue;
      }

      const d = Math.hypot(q.x - stop.x, q.z - stop.z);
      if (d < 1.2) continue;

      tmpPos.set(q.x, 0, q.z);
      const needsRiverCross = this.crossRiverX(tmpPos, stop.x, stop.z, 0.12) !== null;
      const occupied = this.isSpotOccupied(q.x, q.z, undefined, 0.52);

      let sc =
        (emptyNeighbors === 1 ? 3.2 : 2.6) -
        Math.abs(d - 3.1) * 0.85 +
        (this.street(q.i, q.j) ? 0.35 : 0.9) +
        rnd(0, 0.65);
      if (needsRiverCross) sc -= 12;
      if (d > 5.4) sc -= (d - 5.4) * 1.4;

      if (!occupied && sc > bestScore) {
        bestScore = sc;
        best = { q, outX, outZ };
      }
      if (sc > fallbackScore) {
        fallbackScore = sc;
        fallbackBest = { q, outX, outZ };
      }
    }

    const picked = best || fallbackBest;
    if (picked) {
      const { q, outX, outZ } = picked;
      const outLen = Math.hypot(outX, outZ) || 1;
      const nx = outX / outLen;
      const nz = outZ / outLen;

      // Place dimensional rift cleanly on the outer empty edge of the perimeter tile
      let portalX = q.x + nx * 0.28;
      let portalZ = q.z + nz * 0.28;
      if (!this.onLand(portalX, portalZ) || this.onRiver(portalX, portalZ, 0.1) || this.isBlockedAt(portalX, portalZ, 0.12)) {
        const midX = q.x + nx * 0.16;
        const midZ = q.z + nz * 0.16;
        if (this.onLand(midX, midZ) && !this.isBlockedAt(midX, midZ, 0.12)) {
          portalX = midX;
          portalZ = midZ;
        } else {
          portalX = q.x;
          portalZ = q.z;
        }
      }

      // Landing / takeoff spot sits slightly inward on open walkable ground facing the center
      const inX = q.x - nx * 0.44;
      const inZ = q.z - nz * 0.44;
      const canLandInward =
        this.isWalkable(inX, inZ, 0.15) &&
        !this.isBlockedAt(inX, inZ, 0.16) &&
        !this.onRiver(inX, inZ, 0.18);
      const ex = canLandInward ? inX : q.x;
      const ez = canLandInward ? inZ : q.z;
      const yaw = Math.atan2(ex - portalX, ez - portalZ);
      return { ex, ez, portalX, portalZ, yaw };
    }

    const edge = this.edgeSpot();
    const chosen = edge
      ? { x: edge.x, z: edge.z }
      : this.nearestWalkable(stop.x, stop.z, 0.14) || this.spot();
    const yaw = Math.atan2(stop.x - chosen.x, stop.z - chosen.z);
    return {
      ex: chosen.x,
      ez: chosen.z,
      portalX: chosen.x,
      portalZ: chosen.z,
      yaw,
    };
  }

  public spawnMerchantNpc(
    variantIdx: number,
    onArrived?: () => void,
    merchantName = 'พ่อค้าพเนจร',
    browseDur = 6
  ): void {
    this.clearMerchantNpc();
    const targetB =
      this.bl.find((b) => b.t === 36 && !b.dead) ||
      this.bl.find((b) => b.t === 4 && !b.dead);
    const lookX = targetB ? targetB.x : this.BX;
    const lookZ = targetB ? targetB.z : this.BZ;
    const stop = this.buildingFrontSpot(lookX, lookZ, { x: lookX, z: lookZ + 1 }, 0.59, undefined, targetB);
    const portal = this.pickMerchantPortalSpot(stop);
    const { g, u } = buildMerchantMesh(variantIdx);
    const baseScale = u?.baseScale || 0.66;
    g.userData = u;
    g.position.set(portal.portalX, this.getTileSurfaceY(portal.portalX, portal.portalZ), portal.portalZ);
    g.rotation.y = portal.yaw;
    // Always preserve full merchant scale — never shrink character into portal
    g.scale.setScalar(baseScale);
    g.visible = false;
    this.scene.add(g);
    if (this.sectIslandVisible) {
      const py = this.getTileSurfaceY(portal.portalX, portal.portalZ);
      this.fx.dimensionalRift(portal.portalX, py + 0.80, portal.portalZ, portal.yaw, 0xf59e0b, 1.32, 0.98, 0.12);
      this.fx.wave(portal.portalX, portal.portalZ, 0xffd23a, 1.05);
      this.cb.sfx?.('warp', portal.portalX, portal.portalZ, { vol: 0.55 });
    }
    this.merchantNpc = {
      m: g,
      name: merchantName,
      phase: 'portal_in',
      tx: stop.x,
      tz: stop.z,
      ex: portal.ex,
      ez: portal.ez,
      portalX: portal.portalX,
      portalZ: portal.portalZ,
      portalYaw: portal.yaw,
      lookX,
      lookZ,
      wph: 0,
      wb: 0,
      t: 0,
      browseDur,
      browseElapsed: 0,
      walkDist: Math.max(0.25, Math.hypot(stop.x - portal.ex, stop.z - portal.ez)),
      jumpFxDone: false,
      landFxDone: false,
      vanished: false,
      buyFxStep: 0,
      variantIdx,
      onArrived,
    };
  }

  public setMerchantLeaving(): void {
    const mn = this.merchantNpc;
    if (!mn) return;
    mn.phase = 'walk_out';
    mn.tx = mn.ex;
    mn.tz = mn.ez;
    mn.walkDist = Math.max(0.25, Math.hypot(mn.ex - mn.m.position.x, mn.ez - mn.m.position.z));
    mn.t = 0;
    mn.jumpFxDone = false;
    mn.vanished = false;
  }

  public clearMerchantNpc(): void {
    if (!this.merchantNpc) return;
    if (this.merchantNpc.m.parent) this.scene.remove(this.merchantNpc.m);
    this.fx.disposeObjectTree(this.merchantNpc.m);
    this.merchantNpc = null;
  }

  private stepMerchant(dt: number): void {
    const mn = this.merchantNpc;
    if (!mn) return;
    const adt = dt / 0.36;
    mn.t += adt;
    const p = mn.m.position as THREE.Vector3 & { ghost?: number; stk?: number };
    const u = mn.m.userData;
    const baseScale = u?.baseScale || 0.66;

    const animateStride = (spd: number) => {
      mn.wph += adt * (6.8 * spd);
      const ws = Math.sin(mn.wph);
      if (this.sectIslandVisible) {
        const sw = ws * 0.76;
        if (u?.leg?.[0]) {
          u.leg[0].rotation.x = sw;
          u.leg[0].rotation.z = 0;
        }
        if (u?.leg?.[1]) {
          u.leg[1].rotation.x = -sw;
          u.leg[1].rotation.z = 0;
        }
        if (u?.arm?.[0]) u.arm[0].rotation.set(-sw * 0.8, 0, 0);
        if (u?.arm?.[1]) u.arm[1].rotation.set(sw * 0.8, 0, 0);
        if (u?.b) {
          u.b.rotation.set(0.08, 0, 0);
          u.b.position.y = computeVillagerMinBodyY(u.b.rotation.x, u.leg[0].rotation.x, u.leg[1].rotation.x);
        }
        if (u?.blob) {
          u.blob.visible = true;
          u.blob.scale.setScalar(0.95);
          u.blob.position.y = 0.015;
        }
      }
      return ws * ws * 0.04;
    };

    if (mn.phase === 'portal_in') {
      const dur = 1.08;
      const prog = Math.max(0, Math.min(1, mn.t / dur));
      mn.m.scale.setScalar(baseScale);
      const emerged = prog >= 0.16;
      mn.m.visible = this.sectIslandVisible && emerged;

      const startY = this.getTileSurfaceY(mn.portalX, mn.portalZ);
      const endY = this.getTileSurfaceY(mn.ex, mn.ez);

      if (!emerged) {
        p.set(mn.portalX, startY + 0.36, mn.portalZ);
        turn(mn.m, mn.portalYaw, adt * 20);
        if (u?.blob) u.blob.visible = false;
        return;
      }

      if (!mn.jumpFxDone && this.sectIslandVisible) {
        mn.jumpFxDone = true;
        this.fx.burst(mn.portalX, startY + 0.65, mn.portalZ, 0xffd23a, 8, 1.35, 0.05);
        this.fx.jumpWind(mn.portalX, startY + 0.25, mn.portalZ, 0xffd23a, 0.7, 'takeoff', mn.ex - mn.portalX, mn.ez - mn.portalZ);
      }

      if (prog < 0.86) {
        const jumpU = (prog - 0.16) / 0.70;
        const moveU = smooth01(jumpU);
        const qg = evalQinggongJump(jumpU, 1.24);
        p.x = lerp(mn.portalX, mn.ex, moveU);
        p.z = lerp(mn.portalZ, mn.ez, moveU);
        p.y = lerp(startY + 0.38, endY, moveU) + qg.arc * 0.44;
        turn(mn.m, mn.portalYaw, adt * 16);
        if (this.sectIslandVisible) {
          const tuck = Math.sin(jumpU * Math.PI);
          if (u?.leg?.[0]) {
            u.leg[0].rotation.x = lerp(-0.74, -0.18, jumpU);
            u.leg[0].rotation.z = -0.05;
          }
          if (u?.leg?.[1]) {
            u.leg[1].rotation.x = lerp(0.56, 0.14, jumpU);
            u.leg[1].rotation.z = 0.05;
          }
          if (u?.arm?.[0]) u.arm[0].rotation.set(-0.46 * tuck + 0.15, 0.14, 0.36 * tuck + 0.12);
          if (u?.arm?.[1]) u.arm[1].rotation.set(0.32 * tuck - 0.2, -0.14, -0.36 * tuck - 0.12);
          if (u?.b) {
            u.b.rotation.set(0.16 * tuck, 0, 0);
            u.b.position.y = computeVillagerMinBodyY(u.b.rotation.x, u.leg[0].rotation.x, u.leg[1].rotation.x);
          }
          if (u?.blob) {
            u.blob.visible = true;
            const airRatio = Math.max(0, p.y - endY);
            u.blob.scale.setScalar(Math.max(0.28, 0.95 - airRatio * 0.85));
            u.blob.position.y = 0.015 - airRatio / baseScale;
          }
        }
      } else {
        // Soft touchdown crouch cushion
        const landU = (prog - 0.86) / 0.14;
        const cushion = Math.sin(landU * Math.PI);
        p.x = mn.ex;
        p.z = mn.ez;
        p.y = endY;
        turn(mn.m, mn.portalYaw, adt * 14);
        if (!mn.landFxDone && this.sectIslandVisible) {
          mn.landFxDone = true;
          this.fx.jumpWind(mn.ex, endY, mn.ez, 0xffd23a, 0.66, 'land');
        }
        if (this.sectIslandVisible) {
          if (u?.leg?.[0]) {
            u.leg[0].rotation.x = -0.34 * cushion;
            u.leg[0].rotation.z = -0.04;
          }
          if (u?.leg?.[1]) {
            u.leg[1].rotation.x = -0.26 * cushion;
            u.leg[1].rotation.z = 0.04;
          }
          if (u?.arm?.[0]) u.arm[0].rotation.set(-0.22 * cushion, 0, 0.14 * cushion);
          if (u?.arm?.[1]) u.arm[1].rotation.set(-0.22 * cushion, 0, -0.14 * cushion);
          if (u?.b) {
            u.b.rotation.set(0.14 * cushion, 0, 0);
            u.b.position.y = computeVillagerMinBodyY(u.b.rotation.x, u.leg[0].rotation.x, u.leg[1].rotation.x) - 0.05 * cushion;
          }
          if (u?.blob) {
            u.blob.visible = true;
            u.blob.scale.setScalar(0.95);
            u.blob.position.y = 0.015;
          }
        }
      }

      if (prog >= 1) {
        mn.m.scale.setScalar(baseScale);
        mn.m.visible = this.sectIslandVisible;
        mn.phase = 'walk_in';
        mn.t = 0;
        const stop = this.buildingFrontSpot(mn.lookX, mn.lookZ, { x: p.x, z: p.z }, 0.59);
        mn.tx = stop.x;
        mn.tz = stop.z;
        mn.walkDist = Math.max(0.25, Math.hypot(stop.x - p.x, stop.z - p.z));
      }
      return;
    }

    if (mn.phase === 'portal_out') {
      const dur = 1.18;
      const prog = Math.max(0, Math.min(1, mn.t / dur));
      // Keep merchant at full scale — leap directly into the rift core and vanish cleanly
      mn.m.scale.setScalar(baseScale);
      const vanishedNow = prog >= 0.82;
      mn.m.visible = this.sectIslandVisible && !vanishedNow;

      const startY = this.getTileSurfaceY(mn.tx, mn.tz);
      const riftBaseY = this.getTileSurfaceY(mn.portalX, mn.portalZ);
      const riftCenterY = riftBaseY + 0.56;

      if (prog < 0.28) {
        // Aim toward portal & coil knees before springing
        const coilU = prog / 0.28;
        const crouch = Math.sin(coilU * Math.PI * 0.5);
        p.x = mn.tx;
        p.z = mn.tz;
        p.y = startY;
        turn(mn.m, mn.portalYaw, adt * 18);
        if (this.sectIslandVisible) {
          if (u?.leg?.[0]) {
            u.leg[0].rotation.x = -0.46 * crouch;
            u.leg[0].rotation.z = -0.05;
          }
          if (u?.leg?.[1]) {
            u.leg[1].rotation.x = -0.38 * crouch;
            u.leg[1].rotation.z = 0.05;
          }
          if (u?.arm?.[0]) u.arm[0].rotation.set(0.48 * crouch, 0, 0.14);
          if (u?.arm?.[1]) u.arm[1].rotation.set(0.48 * crouch, 0, -0.14);
          if (u?.b) {
            u.b.rotation.set(0.24 * crouch, 0, 0);
            u.b.position.y = computeVillagerMinBodyY(u.b.rotation.x, u.leg[0].rotation.x, u.leg[1].rotation.x) - 0.06 * crouch;
          }
          if (u?.blob) {
            u.blob.visible = true;
            u.blob.scale.setScalar(0.95);
            u.blob.position.y = 0.015;
          }
        }
      } else if (!vanishedNow) {
        // Athletic qinggong leap straight into the portal tear
        const jumpU = (prog - 0.28) / 0.54;
        const su = smooth01(jumpU);
        if (!mn.jumpFxDone && this.sectIslandVisible) {
          mn.jumpFxDone = true;
          this.fx.jumpWind(mn.tx, startY, mn.tz, 0xffd23a, 0.74, 'takeoff', mn.portalX - mn.tx, mn.portalZ - mn.tz);
        }
        p.x = lerp(mn.tx, mn.portalX, su);
        p.z = lerp(mn.tz, mn.portalZ, su);
        p.y = lerp(startY, riftCenterY, su) + Math.sin(jumpU * Math.PI) * 0.34;
        turn(mn.m, mn.portalYaw, adt * 20);
        if (this.sectIslandVisible) {
          const arcEnv = Math.sin(jumpU * Math.PI);
          if (u?.leg?.[0]) {
            u.leg[0].rotation.x = lerp(-0.82, -0.45, jumpU);
            u.leg[0].rotation.z = -0.04;
          }
          if (u?.leg?.[1]) {
            u.leg[1].rotation.x = lerp(0.68, 0.36, jumpU);
            u.leg[1].rotation.z = 0.04;
          }
          if (u?.arm?.[0]) u.arm[0].rotation.set(-0.68, 0.12, 0.26 * arcEnv + 0.1);
          if (u?.arm?.[1]) u.arm[1].rotation.set(0.42, -0.12, -0.26 * arcEnv - 0.1);
          if (u?.b) {
            u.b.rotation.set(0.28 + 0.08 * arcEnv, 0, 0);
            u.b.position.y = computeVillagerMinBodyY(u.b.rotation.x, u.leg[0].rotation.x, u.leg[1].rotation.x);
          }
          if (u?.blob) {
            const airRatio = Math.max(0, p.y - startY);
            u.blob.visible = airRatio < 0.75;
            u.blob.scale.setScalar(Math.max(0.18, 0.9 - airRatio * 0.95));
            u.blob.position.y = 0.015 - airRatio / baseScale;
          }
        }
      } else {
        // Vanished cleanly inside the portal
        p.set(mn.portalX, riftCenterY, mn.portalZ);
        if (u?.blob) u.blob.visible = false;
        if (!mn.vanished && this.sectIslandVisible) {
          mn.vanished = true;
          const ry = riftBaseY + 0.80;
          this.fx.flash(mn.portalX, ry, mn.portalZ, 0xffe08a, 0.82, 0.24);
          this.fx.burst(mn.portalX, ry, mn.portalZ, 0xffd23a, 10, 1.5, 0.055);
          this.fx.wave(mn.portalX, mn.portalZ, 0xffd23a, 0.95);
        }
      }

      if (prog >= 1) {
        this.clearMerchantNpc();
      }
      return;
    }

    mn.m.visible = this.sectIslandVisible;
    mn.m.scale.setScalar(baseScale);

    if (mn.phase === 'browse') {
      mn.browseElapsed = Math.min(mn.browseDur, mn.browseElapsed + adt);
      const buyProg = Math.max(0, Math.min(1, mn.browseElapsed / Math.max(1, mn.browseDur)));
      turn(mn.m, Math.atan2(mn.lookX - p.x, mn.lookZ - p.z), adt * 8);
      mn.wb = (mn.wb || 0) * Math.exp(-12 * adt);
      p.y = this.jy(p);

      if (this.sectIslandVisible) {
        const paying = buyProg >= 0.65;
        if (!paying) {
          // Stage 1: Inspecting & weighing goods on display
          const scan = Math.sin(this.atime * 2.4);
          const reach = Math.sin(this.atime * 5.0);
          const nod = Math.sin(this.atime * 4.2);
          if (u?.leg?.[0]) {
            u.leg[0].rotation.x = lerp(u.leg[0].rotation.x, -0.06, Math.min(1, adt * 8));
            u.leg[0].rotation.z = -0.05;
          }
          if (u?.leg?.[1]) {
            u.leg[1].rotation.x = lerp(u.leg[1].rotation.x, 0.06, Math.min(1, adt * 8));
            u.leg[1].rotation.z = 0.05;
          }
          if (u?.arm?.[0]) u.arm[0].rotation.set(-0.60 + Math.sin(this.atime * 2.5) * 0.05, 0.24, 0.14);
          if (u?.arm?.[1]) u.arm[1].rotation.set(-0.76 + reach * 0.22, -0.16 + scan * 0.14, -0.10);
          if (u?.b) {
            u.b.rotation.set(0.14 + nod * 0.045, scan * 0.16, 0);
            u.b.position.y = computeVillagerMinBodyY(u.b.rotation.x, u.leg[0].rotation.x, u.leg[1].rotation.x) - 0.015;
          }
          const stepIdx = buyProg > 0.38 ? 2 : buyProg > 0.14 ? 1 : 0;
          if ((mn.buyFxStep || 0) < stepIdx) {
            mn.buyFxStep = stepIdx;
            const mx = lerp(p.x, mn.lookX, 0.45);
            const mz = lerp(p.z, mn.lookZ, 0.45);
            this.fx.burst(mx, p.y + 0.56, mz, 0xffe08a, 4, 0.85, 0.04);
          }
        } else {
          // Stage 2: Pulling coin pouch & extending payment with polite bow
          const payU = (buyProg - 0.65) / 0.35;
          const handExtend = smooth01(payU / 0.55);
          const bow = Math.sin(payU * Math.PI) * 0.22;
          if (u?.leg?.[0]) {
            u.leg[0].rotation.x = lerp(u.leg[0].rotation.x, 0, Math.min(1, adt * 8));
            u.leg[0].rotation.z = -0.04;
          }
          if (u?.leg?.[1]) {
            u.leg[1].rotation.x = lerp(u.leg[1].rotation.x, 0, Math.min(1, adt * 8));
            u.leg[1].rotation.z = 0.04;
          }
          if (u?.arm?.[0]) u.arm[0].rotation.set(-0.36, 0.32, 0.16);
          if (u?.arm?.[1]) {
            u.arm[1].rotation.set(
              lerp(-0.56, -1.08, handExtend) + Math.sin(this.atime * 6.5) * 0.06,
              -0.12,
              -0.08
            );
          }
          if (u?.b) {
            u.b.rotation.set(0.08 + bow, u.b.rotation.y * Math.exp(-adt * 10), 0);
            u.b.position.y = computeVillagerMinBodyY(u.b.rotation.x, u.leg[0].rotation.x, u.leg[1].rotation.x) - bow * 0.08;
          }
          if ((mn.buyFxStep || 0) < 3 && payU > 0.45) {
            mn.buyFxStep = 3;
            const mx = lerp(p.x, mn.lookX, 0.55);
            const mz = lerp(p.z, mn.lookZ, 0.55);
            this.fx.burst(mx, p.y + 0.62, mz, 0xffd23a, 6, 1.05, 0.045);
          }
        }
        if (u?.blob) {
          u.blob.visible = true;
          u.blob.scale.setScalar(0.96);
          u.blob.position.y = 0.015;
        }
      }
      return;
    }

    const dx = mn.tx - p.x;
    const dz = mn.tz - p.z;
    const d = Math.hypot(dx, dz);
    if (mn.phase === 'walk_in' && (d < 0.25 || mn.t > 16)) {
      if (mn.t > 16 && d >= 0.25) {
        p.x = mn.tx;
        p.z = mn.tz;
      }
      mn.phase = 'browse';
      mn.t = 0;
      mn.browseElapsed = 0;
      mn.buyFxStep = 0;
      const cb = mn.onArrived;
      mn.onArrived = undefined;
      cb?.();
      return;
    }
    if (mn.phase === 'walk_out' && (d < 0.28 || mn.t > 18)) {
      let startX = p.x;
      let startZ = p.z;
      let depX = mn.portalX;
      let depZ = mn.portalZ;
      if (d > 0.65) {
        // If somehow obstructed mid-way after timeout, find closest empty island edge instead of opening in town
        const fresh = this.pickMerchantPortalSpot({ x: p.x, z: p.z });
        depX = fresh.portalX;
        depZ = fresh.portalZ;
        startX = fresh.ex;
        startZ = fresh.ez;
        p.x = startX;
        p.z = startZ;
      }
      const depYaw = Math.atan2(depX - startX, depZ - startZ) || mn.m.rotation.y;
      mn.phase = 'portal_out';
      mn.t = 0;
      mn.tx = startX;
      mn.tz = startZ;
      mn.portalX = depX;
      mn.portalZ = depZ;
      mn.portalYaw = depYaw;
      mn.jumpFxDone = false;
      mn.vanished = false;
      if (this.sectIslandVisible) {
        const py = this.getTileSurfaceY(depX, depZ);
        this.fx.dimensionalRift(depX, py + 0.80, depZ, depYaw, 0xf59e0b, 1.24, 0.98, 0.14);
        this.fx.wave(depX, depZ, 0xffd23a, 1.0);
        this.cb.sfx?.('warp', depX, depZ, { vol: 0.48 });
      }
      return;
    }

    const spd = 1.65;
    const dirX = d > 1e-4 ? dx / d : 0;
    const dirZ = d > 1e-4 ? dz / d : 0;
    const [ux, uz] = this.steer(p, dirX, dirZ, 0.12, d, true, mn.tx, mn.tz, dt);
    p.x += ux * spd * dt;
    p.z += uz * spd * dt;
    this.keep(p, 0.14, false);
    turn(mn.m, Math.atan2(ux, uz), adt * 10);

    const wb = animateStride(spd);
    p.y = this.jy(p) + wb;
  }
}
