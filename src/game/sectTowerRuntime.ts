import * as THREE from 'three';
import { getWeaponCategoryPerk, LINEAGE_KITS, LN, MV } from './constants';
import { KO_HP_THRESHOLD_RATIO } from './sectActorMeta';
import {
  COMBAT_BRAIN_TUNING,
  stepAiCombatBrain,
  stepManualCombatBrain,
  type CombatBrainEnv,
} from './discipleCombatBrain';
import {
  evalManualDashSpeedMul,
  GEAR_RARITY_NAME,
  GEAR_SLOT_SHORT,
  getDiscipleAttackRange,
  getDiscipleAttackSpeed,
  getDiscipleMoveSpeed,
  getDiscipleWeaponCategory,
  getManualWalkSpeed,
  getWeaponAnimGroup,
  getWeaponCombatProfile,
  MANUAL_AIR_SPEED_MUL,
  MANUAL_ATTACK_WALK_MUL,
  MANUAL_DASH_DURATION,
  MANUAL_GLIDE_MIN_SPEED_MUL,
  MANUAL_GLIDE_SPEED_MUL,
  MANUAL_GUARD_WALK_MUL,
  MANUAL_JUMP_DURATION,
  MANUAL_JUMP_HEIGHT,
  MANUAL_SKILL_WALK_MUL,
  rollMonsterDropGear,
  type MonsterDropRank,
  type WeaponSpecialAttack,
} from './gear';
import {
  COMBAT_PHYSICS_CONFIG,
  evalCombatPhaseFromProgress,
  stepWeightedIsometricMovement,
  triggerManualHitstop,
  type AttackPhaseSpec,
} from './manualCombatPhysics';
import {
  applyMonsterSlainStep,
  applyMonsterVanishStep,
  applyMonsterVisualFade,
  evalMonsterSpawnIntro,
  resetMonsterVisualFade,
  type MonsterFadeMatEntry,
  type MonsterSlainAnimOpts,
} from './monsterLifecycleAnim';
import {
  createEternalEnemy,
  getEternalEnemyRewards,
  MONSTER_GROUPS,
  TOWER_MAX_SQUAD,
  type MonsterGroupId,
  type MonsterPendingAttack,
  type TowerCombatLogEntry,
  type TowerEnemyRuntime,
  type TowerPartyMember,
  type TowerRunState,
} from './tower';
import type { SfxKey, SfxOptions } from './audio';
import type { DebuffableTarget, PickSkillContext } from './sectCombatHelpers';
import { evalQinggongJump, lerp, rnd, stepManualGlideVelocity, turn, WorldState, type ManualWarpCastState } from './world';
import {
  applyRigPose,
  hitPeakOf,
  stepCombatAvatarAnimation,
  stepHulkRigVisual,
  syncTacticianTurret,
  type ChargedComboStep,
  computeBackstepPos,
  computeBlinkBehindPos,
  computeDashThroughPos,
} from './discipleRigAnimator';
import {
  pointToSegmentDistSq,
  upsertCompanion,
  upsertGroundZone,
  type ActiveCompanion,
  type ActiveGroundZone,
} from './combatGimmicks';
import type {
  AvatarRig,
  DiscipleData,
  DiscipleQuestKind,
  EndlessTowerState,
  GearItem,
  LineageSkillDef,
  SectSkinState,
  SectState,
  SkillSlotKey,
  VillagerEntity,
} from '../types/game';
import type { EternalArenaIslandHandle } from './models/islands';

export interface TowerArenaPartyVisual {
  vsIdx: number;
  baseX: number;
  baseZ: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  tx: number;
  tz: number;
  flankA: number;
  strafeDir: number;
  strafeT: number;
  jumpT: number;
  jumpDur: number;
  jumpH: number;
  jumpCd: number;
  jumpType: 'leap' | 'dodge' | 'slam';
  landT: number;
  rwb: number;
  rph: number;
  swt: number;
  swD: number;
  cd: number;
  combo: number;
  ch?: number[];
  ci: number;
  drawn: number;
  needReady: number;
  readyT: number;
  comboPause: number;
  chg: number;
  chargeHold: boolean;
  chargeT: number;
  chargeDur: number;
  chargeFxCd: number;
  pendingSkill?: LineageSkillDef | null;
  pendingSkillIdx?: number;
  pendingSkillSlot?: SkillSlotKey | null;
  pendingCharge?: boolean;
  chargeSeq?: ChargedComboStep[] | null;
  chargeStepIdx?: number;
  lastTargetId?: string;
  pz?: number[];
  hurtT: number;
  isSkill: boolean;
  targetId?: string;
  guardT: number;
  guardDur: number;
  guardCd: number;
  guardCdMax: number;
  guardDeflectT: number;
  guardFxCd: number;
  sectCombatHoldT?: number;
  wFxColor?: number;
  postCombatPauseT?: number;
  dodgeT: number;
  dodgeDur: number;
  dodgeDir: number;
  entryWaitT?: number;
  introPhase?: 'walk' | 'spawn_wait' | 'ready';
  walkToX?: number;
  walkToZ?: number;
  spawnAnchorX?: number;
  spawnAnchorZ?: number;
  spawnWaitT?: number;
  waitingRespawn?: boolean;
  turnLagT?: number;
  lungeDone?: boolean;
  phaseSpec?: AttackPhaseSpec | null;
}

export interface TowerArenaEnemyVisual {
  id: string;
  slotIdx: number;
  group: MonsterGroupId;
  mesh: THREE.Group;
  colorHex: number;
  isBoss: boolean;
  isElite: boolean;
  baseX: number;
  baseZ: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  tx: number;
  tz: number;
  swt: number;
  swD: number;
  hurtT: number;
  stunT?: number;
  baseScale: number;
  hoverY: number;
  moveSpd: number;
  windupP: number;
  windupGlowCd: number;
  hop: number;
  patrolWait: number;
  walkF?: number;
  curRotX?: number;
  spawnIntroT?: number;
  spawnIntroDur?: number;
  despawnMode?: 'wait_ko_portal' | 'vanish' | 'slain';
  despawnT?: number;
  despawnDur?: number;
  koOwnerVsIdx?: number;
  portalClosed?: boolean;
  portalClosingT?: number;
  slainFxCol?: number;
  slainYaw?: number;
  slainFxFired?: boolean;
  vanishFxFired?: boolean;
  matsCloned?: boolean;
  fadeMats?: MonsterFadeMatEntry[];
  fadeDirty?: boolean;
}

export interface TowerRuntimeContext {
  scene: THREE.Scene;
  world: WorldState;
  st: SectState;
  v: 0 | 1 | 2 | 3;
  FAR: number;
  frTime: number;
  hasRaidIslands: boolean;
  towerPagoda: EternalArenaIslandHandle;
  towerRun: TowerRunState;
  towerArenaParties: TowerArenaPartyVisual[];
  towerArenaEnemies: TowerArenaEnemyVisual[];
  towerWantRaid: WeakSet<DiscipleData>;
  towerSlainOpts: MonsterSlainAnimOpts;
  activeGroundZones?: ActiveGroundZone[];
  activeCompanions?: ActiveCompanion[];
  cb: {
    getPaused: () => boolean;
    isTowerCloseVisible: () => boolean;
    addGems: (n: number) => void;
    onShake: (amt: number) => void;
    onUiSync: () => void;
    sfx: (k: SfxKey, x?: number, z?: number, opts?: SfxOptions) => void;
    dmg: (x: number, y: number, z: number, text: string, kind: 'player' | 'crit' | 'skill' | 'enemy') => void;
    pop: (x: number, z: number, text: string) => void;
  };
  mkAv: (v: VillagerEntity) => AvatarRig;
  toolOf: (rig: AvatarRig, kind: string) => void;
  lodOf: (rig: AvatarRig, col: number) => THREE.Group;
  eid: (v: VillagerEntity) => number;
  cp: (d: DiscipleData) => number;
  maxHpOf: (d: DiscipleData) => number;
  getEffectiveStats: (d: DiscipleData) => number[];
  getCombatAtkStat: (d: DiscipleData, eff?: number[]) => number;
  getSkillPowerStat: (d: DiscipleData, eff?: number[]) => number;
  getDiscipleDefenseProfile: (d: DiscipleData) => {
    guardDur: number;
    guardCd: number;
    guardChance: number;
    dodgeChance: number;
  };
  bfDmgTakenMul: (d: DiscipleData) => number;
  stepManualWarpPose: (
    v: VillagerEntity,
    d: DiscipleData,
    rig: AvatarRig,
    dt: number,
    time: number,
    vsIdx: number,
    isTower: boolean,
    warpCast: ManualWarpCastState
  ) => void;
  resolveManualSurfaceAt: (x: number, z: number) => { kind: string; y: number } | null;
  getTowerState: () => EndlessTowerState;
  getTowerBonus: () => { lootMul: number };
  getTowerFreeCandidateIndices: () => number[];
  pushTowerLog: (text: string, tone: TowerCombatLogEntry['tone']) => void;
  advanceDiscipleQuest: (v: VillagerEntity, kind: DiscipleQuestKind, amount?: number) => void;
  grantDiscipleExp: (v: VillagerEntity, amount: number) => void;
  autoLootAndEquipGear: (
    gear: GearItem,
    prefMember?: VillagerEntity,
    opts?: { silent?: boolean }
  ) => { upgraded: boolean; equippedName?: string; soldCoins: number };
  addEnhanceLuckTokens: (n: number) => void;
  addLineageScrolls: (n: number) => void;
  recordSectProgress: (kind: 'tower', amount: number) => void;
  zoneGo: (d: DiscipleData) => number;
  addCombatDmg: (d: DiscipleData, amount: number) => void;
  addCombatHeal: (d: DiscipleData, amount: number) => void;
  addCombatTaken: (d: DiscipleData, amount: number) => void;
  triggerTowerDiscipleKo: (vsIdx: number) => void;
  nextTowerSpawnSeq: () => number;
  setTowerArenaParties: (parties: TowerArenaPartyVisual[]) => void;
  ensureTowerWaveInitialized: () => void;
  spawnEternalEnemyVisual: (
    e: TowerEnemyRuntime,
    isRespawn?: boolean,
    spawnAt?: { x: number; z: number; faceX: number; faceZ: number; introFadeSec?: number }
  ) => void;
  returnSingleTowerDisciple: (vsIdx: number, destSt: 'home' | 'heal', retIdx?: number) => void;
  addCombatTime: (d: DiscipleData, sec: number) => void;
  applySkillDebuffsToTarget: (
    target: DebuffableTarget,
    sk: LineageSkillDef,
    dotBasePower: number,
    targetMaxHp: number,
    isBoss: boolean,
    ownerVsIdx: number,
    popX: number,
    popY: number,
    popZ: number,
    canShowPop: boolean,
    onStun?: (dur: number) => void
  ) => void;
  bfCritBonus: (d: DiscipleData) => number;
  bfExpMul: (d: DiscipleData) => number;
  bfm: (d: DiscipleData) => number;
  clampManualFlightBounds: (p: { x: number; z: number }, vel?: { vx?: number; vz?: number }) => boolean;
  emitChargeChannelFx: (d: DiscipleData, a: AvatarRig, px: number, py: number, pz: number, p: number, isRaid: boolean) => void;
  emitChargedWeaponFx: (
    d: DiscipleData,
    a: AvatarRig,
    px: number,
    py: number,
    pz: number,
    tx: number,
    ty: number,
    tz: number,
    yaw: number,
    spec: WeaponSpecialAttack,
    isRaid: boolean,
    airSwing?: boolean
  ) => void;
  emitCombatFx: (
    d: DiscipleData,
    a: AvatarRig,
    px: number,
    py: number,
    pz: number,
    tx: number,
    ty: number,
    tz: number,
    yaw: number,
    moveId: number,
    col: number,
    sk: LineageSkillDef | null | undefined,
    isRaid: boolean,
    airSwing?: boolean
  ) => void;
  getBerserkScale: (ln: number, hp: number, maxHp: number) => { missing: number; atkMul: number; crit: number };
  getChargeHoldDuration: (d: DiscipleData) => number;
  getCombatStackBonuses: (ln: number, combatStacks?: number) => { crit: number; armorPen: number };
  getLineageSkillSfx: (ln: number) => SfxKey;
  getRuntimeHasteBonus: (ln: number, hasteT?: number, hastePct?: number, combatStacks?: number) => number;
  getSkinState: () => SectSkinState;
  isDiscipleRitualLocked: (v?: VillagerEntity | null) => boolean;
  pickReadySkill: (
    cds: number[],
    lv: number,
    ln: number,
    spdScale: number,
    triggerCooldown: boolean,
    ctx?: PickSkillContext
  ) => LineageSkillDef | null;
  skillDurationMul: (ln: number, sk: LineageSkillDef | null | undefined) => number;
}

export function pickEternalArenaSpotHelper(
  cx: number,
  cz: number,
  minR: number,
  maxR: number,
  avoidX?: number,
  avoidZ?: number
): { x: number; z: number } {
  for (let attempt = 0; attempt < 10; attempt++) {
    const ang = Math.random() * Math.PI * 2;
    const r = minR + Math.random() * Math.max(0.2, maxR - minR);
    const px = cx + Math.cos(ang) * r;
    const pz = cz + Math.sin(ang) * r;
    if (avoidX !== undefined && avoidZ !== undefined && Math.hypot(px - avoidX, pz - avoidZ) < 0.85) continue;
    return { x: px, z: pz };
  }
  const ang = Math.random() * Math.PI * 2;
  return { x: cx + Math.cos(ang) * ((minR + maxR) * 0.5), z: cz + Math.sin(ang) * ((minR + maxR) * 0.5) };
}

export function getEternalDuelAnchorHelper(
  slotIdx: number,
  cx: number,
  cz: number
): { x: number; z: number; ang: number } {
  const idx = ((slotIdx % TOWER_MAX_SQUAD) + TOWER_MAX_SQUAD) % TOWER_MAX_SQUAD;
  const ang = -Math.PI * 0.65 + (idx / TOWER_MAX_SQUAD) * Math.PI * 2;
  const r = 1.72;
  return { x: cx + Math.cos(ang) * r, z: cz + Math.sin(ang) * r, ang };
}

export function getEternalJumpLandingPointHelper(
  slotIdx: number,
  cx: number,
  cz: number
): { x: number; z: number; flyAng: number } {
  const idx = ((slotIdx % TOWER_MAX_SQUAD) + TOWER_MAX_SQUAD) % TOWER_MAX_SQUAD;
  const flyAng = Math.atan2(cz, cx);
  const arriveAng = flyAng + Math.PI;
  const laneOffsets = [0, -0.34, 0.34, -0.68, 0.68];
  const landAng = arriveAng + (laneOffsets[idx] ?? 0);
  const landR = 2.46;
  return {
    x: cx + Math.cos(landAng) * landR,
    z: cz + Math.sin(landAng) * landR,
    flyAng,
  };
}

export function getEternalWalkInPointHelper(
  tx: number,
  tz: number,
  landYaw: number,
  cx: number,
  cz: number
): { x: number; z: number } {
  const fwdX = Math.sin(landYaw);
  const fwdZ = Math.cos(landYaw);
  const walkDist = 1.38;
  let wx = tx + fwdX * walkDist;
  let wz = tz + fwdZ * walkDist;
  const maxR = 2.08;
  const r = Math.hypot(wx - cx, wz - cz);
  if (r > maxR) {
    wx = cx + ((wx - cx) / r) * maxR;
    wz = cz + ((wz - cz) / r) * maxR;
  }
  return { x: wx, z: wz };
}

export function getEternalMonsterSpawnPointHelper(
  parties: TowerArenaPartyVisual[],
  enemies: TowerArenaEnemyVisual[],
  px: number,
  pz: number,
  faceYaw: number,
  cx: number,
  cz: number,
  slotIdx: number
): { x: number; z: number } {
  const fwdX = Math.sin(faceYaw);
  const fwdZ = Math.cos(faceYaw);
  const spawnDist = 1.24;
  let ex = px + fwdX * spawnDist;
  let ez = pz + fwdZ * spawnDist;
  const arenaMaxR = 2.86;
  const r0 = Math.hypot(ex - cx, ez - cz);
  if (r0 > arenaMaxR) {
    ex = cx + ((ex - cx) / r0) * arenaMaxR;
    ez = cz + ((ez - cz) / r0) * arenaMaxR;
  }
  for (let pass = 0; pass < 3; pass++) {
    for (const pv of parties) {
      const dx = ex - pv.x;
      const dz = ez - pv.z;
      const d = Math.hypot(dx, dz);
      const minSep = 1.04;
      if (d < minSep) {
        if (d < 1e-4) {
          const ang = faceYaw + (slotIdx * 0.6 + pass * 0.4);
          ex += Math.sin(ang) * minSep;
          ez += Math.cos(ang) * minSep;
        } else {
          ex = pv.x + (dx / d) * minSep;
          ez = pv.z + (dz / d) * minSep;
        }
      }
    }
    for (const peer of enemies) {
      const dx = ex - peer.x;
      const dz = ez - peer.z;
      const d = Math.hypot(dx, dz);
      const minPeer = 0.95;
      if (d < minPeer) {
        if (d < 1e-4) {
          ex += Math.cos(slotIdx * 1.7 + pass) * minPeer;
          ez += Math.sin(slotIdx * 1.7 + pass) * minPeer;
        } else {
          ex = peer.x + (dx / d) * minPeer;
          ez = peer.z + (dz / d) * minPeer;
        }
      }
    }
    const rC = Math.hypot(ex - cx, ez - cz);
    if (rC > arenaMaxR) {
      ex = cx + ((ex - cx) / rC) * arenaMaxR;
      ez = cz + ((ez - cz) / rC) * arenaMaxR;
    }
  }
  return { x: ex, z: ez };
}

export function isEternalLevelMatchedHelper(monsterLv: number, discipleLv: number): boolean {
  return monsterLv >= Math.max(1, discipleLv - 2) && monsterLv <= discipleLv + 3;
}

export function getEternalMatchTierTagHelper(tier?: 'easy' | 'even' | 'hard'): string {
  if (tier === 'easy') return 'พอสู้ได้';
  if (tier === 'hard') return 'โหดท้าทาย!';
  return 'สูสี';
}

export function poseCrossIslandWalkHelper(
  rig: AvatarRig,
  pzState: { pz?: number[] },
  dt: number,
  phase: number,
  showSword: boolean,
  toolOf: (rig: AvatarRig, kind: string) => void
): void {
  const s = Math.sin(phase);
  const lx = s * 0.72;
  const rx = -s * 0.72;
  const a0 = -s * 0.56 - 0.08;
  const a1 = s * 0.48 - 0.14;
  const ea0 = -0.26 - Math.max(0, -s) * 0.24;
  const ea1 = -0.26 - Math.max(0, s) * 0.24;
  const bob = s * s * 0.044;
  const R = [lx, rx, a0, a1, 0, -s * 0.08, 0.14, bob, -0.1, 0.1, 0, 0, 0, 0, ea0, ea1];
  const Z = pzState.pz && pzState.pz.length === 16 ? pzState.pz : (pzState.pz = R.slice());
  const kz = 1 - Math.exp(-18 * dt);
  for (let j = 0; j < 16; j++) Z[j] += (R[j] - Z[j]) * kz;
  if (rig.sw) rig.sw.visible = showSword;
  if (rig.swL) rig.swL.visible = showSword;
  if (rig.bar) rig.bar.visible = false;
  if (rig.tur) rig.tur.visible = false;
  if (rig.carryGrp) rig.carryGrp.visible = false;
  toolOf(rig, '');
  if (rig.cp) {
    const tgtCp = 0.18 + Math.abs(s) * 0.06;
    rig.cpk = (rig.cpk || 0) + (tgtCp - (rig.cpk || 0)) * Math.min(1, dt * 9);
    rig.cp.rotation.x = 0.1 + rig.cpk;
  }
  if (rig.blob) {
    rig.blob.position.y = 0.014;
    rig.blob.scale.setScalar(0.84);
  }
  applyRigPose(rig, Z);
}

export function poseCrossIslandJumpHelper(
  rig: AvatarRig,
  pzState: { pz?: number[] },
  dt: number,
  qj: ReturnType<typeof evalQinggongJump>,
  airHeight: number,
  showSword: boolean,
  toolOf: (rig: AvatarRig, kind: string) => void,
  isCoil = false
): void {
  const crouchF = isCoil ? qj.prep : Math.max(qj.prep * 0.95, qj.land * 1.05);
  const lx = isCoil
    ? -0.58 * crouchF
    : lerp(0, -0.94 + qj.ascent * 0.22, qj.env) - 0.34 * crouchF;
  const rx = isCoil
    ? -0.44 * crouchF
    : lerp(0, 0.68 - qj.ascent * 0.18, qj.env) - 0.28 * crouchF;
  const a0 = isCoil
    ? -0.34 * crouchF
    : lerp(0, -1.24 + qj.floatSway * 0.06, qj.env) - 0.22 * crouchF;
  const a1 = isCoil
    ? -0.26 * crouchF
    : lerp(0, -0.38 - qj.floatSway * 0.05, qj.env) - 0.14 * crouchF;
  const az0 = isCoil ? -0.34 * crouchF : lerp(0, -0.52, qj.env) - 0.18 * crouchF;
  const az1 = isCoil ? 0.34 * crouchF : lerp(0, 0.42, qj.env) + 0.18 * crouchF;
  const ay0 = isCoil ? 0 : lerp(0, 0.22, qj.env);
  const ay1 = isCoil ? 0 : lerp(0, -0.38, qj.env);
  const tw = isCoil ? 0 : qj.floatSway * 0.16 * qj.env;
  const swz = isCoil ? 0 : lerp(0, -0.26, qj.env);
  const ln = isCoil
    ? 0.32 * crouchF
    : lerp(0, 0.3 + qj.floatSway * 0.028, qj.env) + 0.24 * qj.prep + 0.22 * qj.land;
  const y = isCoil
    ? -0.115 * crouchF
    : -0.115 * qj.prep - 0.12 * qj.land + qj.floatSway * 0.03 * qj.env;
  const ea0 = isCoil ? -0.42 * crouchF : lerp(0, -0.26, qj.env) - 0.22 * crouchF;
  const ea1 = isCoil ? -0.38 * crouchF : lerp(0, -0.22, qj.env) - 0.18 * crouchF;
  const R = [lx, rx, a0, a1, 0, tw, ln, y, az0, az1, ay0, ay1, 0, swz, ea0, ea1];
  const Z = pzState.pz && pzState.pz.length === 16 ? pzState.pz : (pzState.pz = R.slice());
  const kz = 1 - Math.exp(-(isCoil ? 12 : 11) * dt);
  for (let j = 0; j < 16; j++) Z[j] += (R[j] - Z[j]) * kz;
  if (rig.sw) rig.sw.visible = showSword;
  if (rig.swL) rig.swL.visible = showSword;
  if (rig.bar) rig.bar.visible = false;
  if (rig.tur) rig.tur.visible = false;
  if (rig.carryGrp) rig.carryGrp.visible = false;
  toolOf(rig, '');
  if (rig.cp) {
    const tgtCp = isCoil
      ? 0.22 + 0.16 * crouchF
      : 0.16 + 0.56 * qj.env + 0.22 * qj.prep + Math.abs(qj.floatSway) * 0.08 * qj.env;
    rig.cpk = (rig.cpk || 0) + (tgtCp - (rig.cpk || 0)) * Math.min(1, dt * 8.5);
    rig.cp.rotation.x = 0.1 + rig.cpk;
  }
  if (rig.blob) {
    rig.blob.position.y = 0.014 - Math.max(0, airHeight) / 0.37;
    rig.blob.scale.setScalar(0.84 * Math.max(0.28, 1 - Math.max(0, airHeight) * 0.28));
  }
  applyRigPose(rig, Z);
}

export function updateTowerArenaVisualsHelper(
  ctx: TowerRuntimeContext,
  dt: number,
  time: number,
  visible: boolean
): void {
  const run = ctx.towerRun;
  const closeVis = visible && ctx.cb.isTowerCloseVisible();
  const showParties = closeVis && ctx.towerArenaParties.length > 0;
  const showEnemies = closeVis && ctx.towerArenaEnemies.length > 0;

  if (!showParties) {
    for (const pv of ctx.towerArenaParties) {
      const v = ctx.world.vs[pv.vsIdx];
      if (!v || v.sx?.st !== 'tower' || v.towerOnSect || v.towerJumpIn || v.towerJumpRet) continue;
      v.m.visible = false;
      if (v.av2) {
        v.av2.grp.visible = false;
        if (v.av2.lod) v.av2.lod.visible = false;
        if (v.av2.tur) v.av2.tur.visible = false;
      }
    }
  }

  if (!showEnemies) {
    for (let i = ctx.towerArenaEnemies.length - 1; i >= 0; i--) {
      const ev = ctx.towerArenaEnemies[i];
      ev.mesh.visible = false;
      const hasLive = run.enemies.some((x) => x.id === ev.id && x.hp > 0);
      if (hasLive) continue;
      if (ev.despawnMode === 'wait_ko_portal') {
        if (ev.portalClosed) {
          ev.portalClosingT = Math.max(0, (ev.portalClosingT || 0) - dt);
          if (ev.portalClosingT <= 0) {
            ev.despawnMode = 'vanish';
            ev.despawnT = 0;
            ev.despawnDur = 0.45;
          }
        } else {
          const owner = ev.koOwnerVsIdx != null ? ctx.world.vs[ev.koOwnerVsIdx] : undefined;
          if (!owner || !owner.sx || owner.sx.st !== 'tower' || !owner.sx.ko) {
            ev.despawnMode = 'vanish';
            ev.despawnT = 0;
            ev.despawnDur = 0.45;
          }
        }
        continue;
      }
      if (ev.despawnMode === 'vanish' || ev.despawnMode === 'slain') {
        ev.despawnT = (ev.despawnT || 0) + dt;
        if (ev.despawnT < (ev.despawnDur || 0.5)) continue;
      }
      ctx.scene.remove(ev.mesh);
      ctx.world.fx.disposeObjectTree(ev.mesh);
      ctx.towerArenaEnemies.splice(i, 1);
    }
    if (!showParties) return;
  }

  const surfY = ctx.towerPagoda.getSurfaceY();

  if (showParties) {
    for (let i = 0; i < ctx.towerArenaParties.length; i++) {
      const pv = ctx.towerArenaParties[i];
      const member = run.party.find((m) => m.vsIdx === pv.vsIdx);
      const v = ctx.world.vs[pv.vsIdx];
      const d = v?.sx;
      if (!member || !v || !d) continue;
      const rig = v.av2 || (v.av2 = ctx.mkAv(v));
      v.m.visible = false;
      if (rig.carryGrp) rig.carryGrp.visible = false;
      ctx.toolOf(rig, '');

      const knock = pv.hurtT > 0 ? Math.sin(Math.min(1, pv.hurtT / 0.24) * Math.PI) * 0.04 : 0;
      const knockX = -Math.sin(pv.yaw) * knock;
      const knockZ = -Math.cos(pv.yaw) * knock;
      v.m.position.set(pv.x + knockX, pv.y, pv.z + knockZ);

      const mcTowerVis = ctx.world.manualControl;
      if (mcTowerVis.active && mcTowerVis.vsIdx === pv.vsIdx && mcTowerVis.warpCast && !d.ko) {
        if (rig.tur) rig.tur.visible = false;
        if (rig.bar) rig.bar.visible = false;
        ctx.stepManualWarpPose(v, d, rig, dt, time, pv.vsIdx, true, mcTowerVis.warpCast);
        continue;
      }

      const hMulTower = stepHulkRigVisual(v, rig, dt, 0.37);
      if (ctx.FAR) {
        rig.grp.visible = false;
        const lg = ctx.lodOf(rig, d.ln < 0 ? 0xf4e8d0 : LN[d.ln].c);
        lg.visible = true;
        lg.position.set(pv.x + knockX, pv.y, pv.z + knockZ);
        lg.rotation.set(0, pv.yaw, 0);
        if (rig.tur) rig.tur.visible = false;
        continue;
      }
      if (rig.lod) rig.lod.visible = false;
      if (rig.bar) rig.bar.visible = true;
      rig.grp.visible = true;
      rig.grp.rotation.x = 0;
      rig.grp.position.set(pv.x + knockX, pv.y, pv.z + knockZ);
      turn(rig.grp, pv.yaw, 1 - Math.exp(-12 * dt));

      syncTacticianTurret(
        ctx.scene,
        rig,
        d,
        pv.x,
        surfY,
        pv.z,
        pv.tx,
        pv.tz,
        true,
        (member.turretOverdriveT || 0) > 0,
        dt,
        { scale: 0.78, offsetX: -0.65, offsetZ: 0.52, kickDist: 0.12, isTower: true }
      );

      const mcTowerPose = ctx.world.manualControl;
      const isManualTowerPose = mcTowerPose.active && mcTowerPose.vsIdx === pv.vsIdx && !d.ko;
      if (!ctx.cb.getPaused() && isManualTowerPose && pv.swt <= 0 && (pv.guardT || 0) <= 0 && !pv.chargeSeq) {
        rig.sectCombatHoldT = Math.max(0, (rig.sectCombatHoldT || 0) - dt);
      }
      const towerManualInCombat =
        !isManualTowerPose ||
        pv.swt > 0 ||
        (pv.guardT || 0) > 0 ||
        !!pv.chargeSeq ||
        (rig.sectCombatHoldT || 0) > 0;
      if (rig.sw) rig.sw.visible = towerManualInCombat;
      if (rig.swL) rig.swL.visible = towerManualInCombat;
      const wProf = getWeaponCombatProfile(d);
      const animGroup = getWeaponAnimGroup(d);
      const rSpd = Math.hypot(pv.vx, pv.vz);
      const moving = rSpd > 0.06 && pv.jumpT <= 0 && (pv.swt <= 0 || isManualTowerPose);
      pv.rwb += ((moving ? Math.min(1, rSpd / 0.56) : 0) - pv.rwb) * (1 - Math.exp(-12 * dt));
      pv.rph += dt * (6.8 * Math.max(0.5, rSpd)) * (0.55 + 0.45 * pv.rwb);
      const isWaitingMonster =
        pv.waitingRespawn || pv.introPhase === 'spawn_wait' || (pv.entryWaitT || 0) > 0;
      rig.towerWt = isWaitingMonster && !moving ? 1 : 0;
      rig.hurtT = pv.hurtT;
      const towerSurf = ctx.resolveManualSurfaceAt(pv.x, pv.z);
      const towerAirHeight =
        towerSurf && towerSurf.kind !== 'raid_locked' ? Math.max(0, pv.y - towerSurf.y) : null;
      const pvActiveStep =
        pv.pendingCharge && pv.chargeSeq
          ? (pv.chargeSeq[pv.chargeStepIdx ?? 0] as ChargedComboStep | undefined)
          : undefined;
      stepCombatAvatarAnimation({
        rig,
        d,
        pzHost: pv,
        time,
        dt,
        seedIdx: i,
        posX: pv.x + knockX,
        posZ: pv.z + knockZ,
        baseScale: 0.37,
        hulkMul: hMulTower,
        speed: rSpd,
        moving,
        walkBlend: pv.rwb,
        walkPhase: pv.rph,
        animGroup,
        weaponStyle: rig.wStyle ?? wProf.style,
        defaultChoreo: wProf.specialAttack.choreo,
        showWeapon: towerManualInCombat,
        airHeight: towerAirHeight,
        idleMode:
          pv.introPhase === 'walk'
            ? 'walk_only'
            : isWaitingMonster
            ? 'waiting'
            : 'guard',
        readyT: pv.readyT,
        landT: pv.landT,
        jumpT: pv.jumpT,
        jumpDur: pv.jumpDur || 0.96,
        jumpType: pv.jumpType || 'leap',
        strafeDir: 1,
        isManual: isManualTowerPose,
        mc: mcTowerPose,
        swt: pv.swt,
        swD: pv.swD || 0.4,
        moveId: pv.combo,
        skillSlot: pv.pendingSkill?.slot,
        isCharged: !!pv.pendingCharge,
        poseChoreo: pvActiveStep?.choreo ?? wProf.specialAttack.choreo,
        guardT: pv.guardT || 0,
        guardDur: pv.guardDur || 1.0,
        guardDeflectT: pv.guardDeflectT || 0,
        chargeHold: !!pv.chargeHold,
        chargeT: pv.chargeT,
        chargeDur: pv.chargeDur || 3.4,
        inStrikeReach: true,
        dodgeT: pv.dodgeT,
        dodgeDur: pv.dodgeDur || 0.38,
        dodgeDir: pv.dodgeDir || 1,
        hurtRollZ: pv.hurtT > 0 ? Math.sin(Math.min(1, pv.hurtT / 0.24) * Math.PI) * 0.08 : 0,
        far: false,
      });
      if (!ctx.FAR) {
        ctx.world.fx.syncUltimateAura(`u:${pv.vsIdx}`, pv.x, surfY, pv.z, dt);
      } else {
        ctx.world.fx.cancelUltimateAura(`u:${pv.vsIdx}`);
      }
    }
  }

  if (showEnemies) {
    for (let i = ctx.towerArenaEnemies.length - 1; i >= 0; i--) {
      const ev = ctx.towerArenaEnemies[i];
      const e = run.enemies.find((x) => x.id === ev.id);
      if (!e || e.hp <= 0) {
        if (!ev.despawnMode) {
          ev.despawnMode = e && e.hp <= 0 ? 'slain' : 'vanish';
          ev.despawnT = 0;
          ev.despawnDur = ev.despawnMode === 'slain' ? (ev.isBoss ? 0.72 : ev.isElite ? 0.58 : 0.5) : 0.52;
          ev.windupP = 0;
          ev.swt = 0;
          ev.vx = 0;
          ev.vz = 0;
        }

        if (ev.despawnMode === 'wait_ko_portal') {
          ev.mesh.visible = true;
          const owner = ev.koOwnerVsIdx != null ? ctx.world.vs[ev.koOwnerVsIdx] : undefined;
          const koObj = owner?.sx?.ko && typeof owner.sx.ko === 'object' ? owner.sx.ko : null;
          if (koObj && koObj.rx != null && koObj.rz != null) {
            ev.tx = koObj.rx;
            ev.tz = koObj.rz;
          } else if (owner) {
            ev.tx = owner.m.position.x;
            ev.tz = owner.m.position.z;
          }
          ev.yaw = Math.atan2(ev.tx - ev.x, ev.tz - ev.z);
          turn(ev.mesh, ev.yaw, 1 - Math.exp(-6 * dt));
          const hoverBob =
            ev.group === 'wraith'
              ? Math.sin(time * 2.4 + i * 1.4) * 0.06
              : ev.group === 'raptor'
              ? Math.sin(time * 2.8 + i) * 0.035
              : 0;
          ev.mesh.scale.setScalar(ev.baseScale);
          ev.mesh.position.set(ev.x, surfY + ev.hoverY + hoverBob, ev.z);
          ev.curRotX = (ev.curRotX || 0) * Math.exp(-10 * dt);
          ev.mesh.rotation.x = ev.curRotX;
          ev.mesh.rotation.z = 0;
          applyMonsterVisualFade(ev.mesh, 1, undefined, 0, ev.fadeMats);
          ev.fadeDirty = false;

          const animW = ev.mesh.userData.anim as
            | {
                head?: THREE.Group;
                lArm?: THREE.Group;
                rArm?: THREE.Group;
                lLeg?: THREE.Group;
                rLeg?: THREE.Group;
                tail?: THREE.Group;
                lWing?: THREE.Group;
                rWing?: THREE.Group;
                auraRing?: THREE.Group;
              }
            | undefined;
          if (animW) {
            const ak = 1 - Math.exp(-10 * dt);
            const brW = Math.sin(time * 2.2 + i * 1.3);
            if (animW.lLeg) animW.lLeg.rotation.x *= 1 - ak;
            if (animW.rLeg) animW.rLeg.rotation.x *= 1 - ak;
            if (animW.lArm) animW.lArm.rotation.x += (-0.25 + brW * 0.05 - animW.lArm.rotation.x) * ak;
            if (animW.rArm) animW.rArm.rotation.x += (-0.28 - brW * 0.05 - animW.rArm.rotation.x) * ak;
            if (animW.head) animW.head.rotation.x += (brW * 0.04 - animW.head.rotation.x) * ak;
            if (animW.tail) animW.tail.rotation.y = Math.sin(time * 2.1 + i) * 0.22;
            const wingBeat = Math.sin(time * 3.8 + i) * 0.18;
            if (animW.lWing) animW.lWing.rotation.z = wingBeat;
            if (animW.rWing) animW.rWing.rotation.z = -wingBeat;
            if (animW.auraRing) animW.auraRing.rotation.z += dt * 0.9;
          }

          if (ev.portalClosed) {
            ev.portalClosingT = Math.max(0, (ev.portalClosingT || 0) - dt);
            if (ev.portalClosingT <= 0) {
              ev.despawnMode = 'vanish';
              ev.despawnT = 0;
              ev.despawnDur = 0.52;
              ev.vanishFxFired = false;
            }
          } else if (!owner || !owner.sx || owner.sx.st !== 'tower' || !owner.sx.ko) {
            ev.despawnMode = 'vanish';
            ev.despawnT = 0;
            ev.despawnDur = 0.52;
            ev.vanishFxFired = false;
          }
          continue;
        }

        if (ev.despawnMode === 'vanish') {
          if (!ev.vanishFxFired) {
            ev.vanishFxFired = true;
            if (!ctx.FAR) {
              ctx.world.fx.eternalMonsterVanishFx(
                ev.x,
                surfY + ev.hoverY * 0.35,
                ev.z,
                ev.colorHex,
                ev.baseScale / 0.37
              );
            }
          }
          ev.despawnT = (ev.despawnT || 0) + dt;
          const dur = Math.max(0.25, ev.despawnDur || 0.52);
          const u = Math.min(1, ev.despawnT / dur);
          applyMonsterVanishStep(
            ev.mesh,
            ev.x,
            surfY + ev.hoverY,
            ev.z,
            ev.yaw,
            ev.baseScale,
            u,
            ev.fadeMats
          );
          ev.fadeDirty = true;
          if (u >= 1) {
            ctx.scene.remove(ev.mesh);
            ctx.world.fx.disposeObjectTree(ev.mesh);
            ctx.towerArenaEnemies.splice(i, 1);
          }
          continue;
        }

        // despawnMode === 'slain': dramatic combat defeat collapse + shatter dissolve
        if (!ev.slainFxFired) {
          ev.slainFxFired = true;
          if (!ctx.FAR) {
            ctx.world.fx.eternalMonsterSlainFx(
              ev.x,
              surfY + ev.hoverY * 0.45,
              ev.z,
              ev.colorHex,
              ev.slainFxCol ?? 0xffe082,
              ev.slainYaw ?? ev.yaw + Math.PI,
              ev.baseScale / 0.37,
              ev.isBoss,
              ev.isElite
            );
          }
        }
        ev.despawnT = (ev.despawnT || 0) + dt;
        const dur = Math.max(0.28, ev.despawnDur || 0.52);
        const u = Math.min(1, ev.despawnT / dur);
        const hitYaw = ev.slainYaw ?? ev.yaw + Math.PI;
        ctx.towerSlainOpts.kbDist = ev.isBoss ? 0.34 : 0.24;
        ctx.towerSlainOpts.tiltZEnd = ev.isBoss ? 0.22 : 0.34;
        ctx.towerSlainOpts.towerHoverY = ev.hoverY;
        applyMonsterSlainStep(
          ev.mesh,
          ev.x,
          surfY,
          ev.z,
          ev.yaw,
          hitYaw,
          ev.baseScale,
          ev.slainFxCol ?? ev.colorHex,
          u,
          ev.fadeMats,
          ctx.towerSlainOpts
        );
        ev.fadeDirty = true;
        if (u >= 1) {
          ctx.scene.remove(ev.mesh);
          ctx.world.fx.disposeObjectTree(ev.mesh);
          ctx.towerArenaEnemies.splice(i, 1);
        }
        continue;
      }

      ev.mesh.visible = true;
      let introScale = 1;
      let introLift = 0;
      if ((ev.spawnIntroT || 0) > 0) {
        ev.spawnIntroT = Math.max(0, (ev.spawnIntroT || 0) - dt);
        const intro = evalMonsterSpawnIntro(
          ev.mesh,
          ev.colorHex,
          ev.spawnIntroT,
          ev.spawnIntroDur || 0.52,
          ev.fadeMats
        );
        introScale = intro.scaleMul;
        introLift = intro.liftY;
        ev.fadeDirty = true;
      } else if (ev.fadeDirty) {
        resetMonsterVisualFade(ev.mesh, ev.fadeMats);
        ev.fadeDirty = false;
      }
      const chargePulse = ev.windupP > 0 ? 1 + Math.sin(ev.windupP * Math.PI) * 0.11 : 1;
      ev.mesh.scale.setScalar(ev.baseScale * introScale * chargePulse);
      const eSpd = Math.hypot(ev.vx, ev.vz);
      const targetWalkF = eSpd > 0.08 && ev.swt <= 0 && ev.windupP <= 0 ? Math.min(1, eSpd / 0.8) : 0;
      ev.walkF = (ev.walkF || 0) + (targetWalkF - (ev.walkF || 0)) * (1 - Math.exp(-12 * dt));
      const walkF = ev.walkF;
      if (walkF > 0.02) {
        ev.hop += dt * (6.2 + eSpd * 3.2);
      }
      const stride = walkF > 0.01 ? Math.sin(ev.hop) * 0.85 * walkF : 0;
      const hoverBob =
        ev.group === 'wraith'
          ? Math.sin(time * 2.8 + i * 1.4) * 0.075
          : ev.group === 'raptor'
          ? Math.sin(time * 3.4 + i) * 0.04
          : 0;
      const bobY =
        ev.hoverY +
        hoverBob +
        (ev.group !== 'wraith' ? Math.abs(Math.sin(ev.hop)) * 0.045 * walkF : 0);
      let lungeX = 0;
      let lungeZ = 0;
      let rotX = 0;
      const brE = Math.sin(time * 2.5 + i * 1.3);
      let aLrx = lerp(-0.28 + brE * 0.04, -0.14 + stride * 0.6, walkF);
      let aRrx = lerp(-0.32 - brE * 0.04, -0.14 - stride * 0.6, walkF);
      let aHeadRx = brE * 0.03;

      if ((ev.stunT || 0) > 0) {
        rotX = 0.16;
        aHeadRx = 0.28 + Math.sin(time * 15 + i) * 0.14;
        aLrx = -0.35;
        aRrx = -0.35;
      } else if (ev.windupP > 0) {
        const w = Math.sin(Math.min(1, ev.windupP) * Math.PI * 0.5);
        aLrx = -w * 2.05;
        aRrx = -w * 2.05;
        aHeadRx = -w * 0.28;
        rotX = -w * 0.22;
      } else if (ev.swt > 0) {
        const p = 1 - ev.swt / Math.max(0.08, ev.swD);
        const dx = ev.tx - ev.x;
        const dz = ev.tz - ev.z;
        const dist = Math.max(0.01, Math.hypot(dx, dz));
        const reach = Math.min(dist * 0.34, 0.5);
        const lunge = Math.sin(p * Math.PI);
        const sw = Math.min(1, p / 0.42);
        lungeX = (dx / dist) * reach * lunge;
        lungeZ = (dz / dist) * reach * lunge;
        rotX = lunge * 0.32;
        aLrx = lerp(-2.05, 0.45, sw);
        aRrx = lerp(-2.05, 0.45, sw);
        aHeadRx = lunge * 0.22;
      }

      const anim = ev.mesh.userData.anim as
        | {
            head?: THREE.Group;
            lArm?: THREE.Group;
            rArm?: THREE.Group;
            lLeg?: THREE.Group;
            rLeg?: THREE.Group;
            tail?: THREE.Group;
            lWing?: THREE.Group;
            rWing?: THREE.Group;
            auraRing?: THREE.Group;
          }
        | undefined;
      if (anim) {
        const ak = 1 - Math.exp(-15 * dt);
        if (anim.lLeg) anim.lLeg.rotation.x += (-stride - anim.lLeg.rotation.x) * ak;
        if (anim.rLeg) anim.rLeg.rotation.x += (stride - anim.rLeg.rotation.x) * ak;
        if (anim.lArm) anim.lArm.rotation.x += (aLrx - anim.lArm.rotation.x) * ak;
        if (anim.rArm) anim.rArm.rotation.x += (aRrx - anim.rArm.rotation.x) * ak;
        if (anim.head) anim.head.rotation.x += (aHeadRx - anim.head.rotation.x) * ak;
        if (anim.tail) anim.tail.rotation.y = Math.sin(time * (walkF > 0.2 ? 4.2 : 2.2) + i) * 0.26;
        const wingBeat = ev.windupP > 0 ? 0.32 : Math.sin(time * (ev.group === 'raptor' ? 6.4 : 4.4) + i) * 0.22;
        if (anim.lWing) anim.lWing.rotation.z = wingBeat;
        if (anim.rWing) anim.rWing.rotation.z = -wingBeat;
        if (anim.auraRing) anim.auraRing.rotation.z += dt * (ev.windupP > 0 ? 3.2 : 1.0);
      }
      const hurtF = ev.hurtT > 0 ? Math.sin(Math.min(1, ev.hurtT / 0.22) * Math.PI) : 0;
      const knock = hurtF * 0.05;
      const knockX = -Math.sin(ev.yaw) * knock;
      const knockZ = -Math.cos(ev.yaw) * knock;
      ev.mesh.position.set(ev.x + lungeX + knockX, surfY + bobY + introLift, ev.z + lungeZ + knockZ);
      const stunYaw = (ev.stunT || 0) > 0 ? Math.sin(time * 12 + i) * 0.22 : 0;
      turn(ev.mesh, ev.yaw + stunYaw, 1 - Math.exp(-10 * dt));
      ev.curRotX = (ev.curRotX || 0) + (rotX - (ev.curRotX || 0)) * (1 - Math.exp(-16 * dt));
      ev.mesh.rotation.x = ev.curRotX;
      ev.mesh.rotation.z = (ev.stunT || 0) > 0 ? Math.sin(time * 13 + i) * 0.16 : hurtF * 0.075;
    }
  }
}

export function buildTowerPartyMemberHelper(
  ctx: TowerRuntimeContext,
  vsIdx: number
): TowerPartyMember | null {
  const v = ctx.world.vs[vsIdx];
  const d = v?.sx;
  if (!v || v.wk || !d) return null;
  const eff = ctx.getEffectiveStats(d);
  const maxHp = Math.max(20, eff[0]);
  const sectMax = Math.max(1, ctx.maxHpOf(d));
  const hpRatio = d.hp > 0 ? Math.max(0.25, Math.min(1, d.hp / sectMax)) : 1;
  const hp = Math.max(1, Math.min(maxHp, Math.round(maxHp * hpRatio)));
  const atkSpd = getDiscipleAttackSpeed(d);
  const atkInterval = Math.max(0.45, Math.min(2.2, 1.18 * atkSpd.intervalScale));
  const icon = d.ln >= 0 && LN[d.ln] ? LN[d.ln].i : '🥋';
  const color = d.ln >= 0 && LN[d.ln] ? '#' + LN[d.ln].c.toString(16).padStart(6, '0') : '#f4e8d0';
  const defProf = ctx.getDiscipleDefenseProfile(d);
  return {
    vsIdx,
    name: d.name || `ศิษย์ #${ctx.eid(v)}`,
    icon,
    color,
    ln: d.ln,
    lv: d.lv,
    tier: d.t || 0,
    cp: ctx.cp(d),
    maxHp,
    hp,
    atk: ctx.getCombatAtkStat(d, eff),
    skillPower: ctx.getSkillPowerStat(d, eff),
    def: eff[2],
    spd: eff[3],
    qi: eff[4],
    atkInterval,
    atkTimer: 0.15 + Math.random() * 0.25,
    chargeCur: 0,
    chargeMax: atkSpd.chargeStacks,
    skCds: [0, 0, 0],
    shieldT: 0,
    teamAtkBuffT: 0,
    hasteT: 0,
    hastePct: 0,
    regenT: 0,
    regenPerSec: 0,
    dodgeBuffT: 0,
    dodgeBuffPct: 0,
    reflectT: 0,
    reflectPct: 0,
    berserkImmuneT: 0,
    turretOverdriveT: 0,
    turretFireCd: 0,
    hulkFormT: 0,
    hulkScale: 1,
    combatStacks: 0,
    guardT: 0,
    guardDur: defProf.guardDur,
    guardCd: Math.max(0, v.guardCd || 0),
    guardCdMax: defProf.guardCd,
    guardDeflectT: 0,
    dodgeT: 0,
    dodgeDur: 0.38,
    dodgeDir: 1,
    dmgDealt: 0,
    healDone: 0,
    takenDmg: 0,
    ko: false,
    duelSlot: 0,
    duelEnemyId: null,
    sessionWins: 0,
    pendingReturn: false,
  };
}

export function syncTowerMemberToDiscipleHelper(
  ctx: TowerRuntimeContext,
  p: TowerPartyMember
): void {
  const v = ctx.world.vs[p.vsIdx];
  const d = v?.sx;
  if (!v || !d) return;
  const sectMax = Math.max(1, ctx.maxHpOf(d));
  d.hp = p.ko || p.hp <= 0 ? 0 : Math.max(0.5, (p.hp / Math.max(1, p.maxHp)) * sectMax);
  const vSkCds = (v.skCds ||= [0, 0, 0]);
  for (let si = 0; si < 3; si++) vSkCds[si] = p.skCds[si] || 0;
  v.shieldT = p.shieldT;
  v.teamAtkBuffT = p.teamAtkBuffT;
  v.hasteT = p.hasteT;
  v.hastePct = p.hastePct;
  v.regenT = p.regenT;
  v.regenPerSec = p.regenPerSec;
  v.dodgeBuffT = p.dodgeBuffT;
  v.dodgeBuffPct = p.dodgeBuffPct;
  v.reflectT = p.reflectT;
  v.reflectPct = p.reflectPct;
  v.berserkImmuneT = p.berserkImmuneT;
  v.turretOverdriveT = p.turretOverdriveT;
  v.hulkFormT = p.hulkFormT || 0;
  v.hulkScale = p.hulkScale || 1;
  v.stealthT = p.stealthT || 0;
  v.combatStacks = p.combatStacks;
  v.guardT = p.guardT;
  v.guardDur = p.guardDur;
  v.guardCd = p.guardCd;
  v.guardCdMax = p.guardCdMax;
}

export function resolveTowerArenaCollisionsHelper(
  ctx: TowerRuntimeContext,
  cx: number,
  cz: number,
  arenaMaxR: number,
  dt: number
): void {
  const run = ctx.towerRun;
  type ColEnt = {
    x: number;
    z: number;
    r: number;
    isEnemy: boolean;
    isKo: boolean;
    ev?: TowerArenaEnemyVisual;
    pv?: TowerArenaPartyVisual;
    koV?: VillagerEntity;
  };
  const ents: ColEnt[] = [];

  for (const ev of ctx.towerArenaEnemies) {
    const rt = run.enemies.find((e) => e.id === ev.id);
    if (!rt || rt.hp <= 0) continue;
    const baseR = rt.isBoss ? 0.62 : rt.isElite ? 0.5 : 0.42;
    ents.push({
      x: ev.x,
      z: ev.z,
      r: baseR * (1 + (rt.scaleBonus || 0) * 0.55),
      isEnemy: true,
      isKo: false,
      ev,
    });
  }

  for (const pv of ctx.towerArenaParties) {
    if (pv.jumpT > 0) continue;
    ents.push({
      x: pv.x,
      z: pv.z,
      r: 0.24,
      isEnemy: false,
      isKo: false,
      pv,
    });
  }

  for (const v of ctx.world.vs) {
    const d = v.sx;
    if (!v.wk && d && d.st === 'tower' && d.ko && v.hold && !v.towerJumpRet && !v.towerJumpIn) {
      const isChant = typeof d.ko === 'object' && (d.ko.ph ?? 0) >= 1;
      ents.push({
        x: v.m.position.x,
        z: v.m.position.z,
        r: isChant ? 0.46 : 0.36,
        isEnemy: false,
        isKo: true,
        koV: v,
      });
    }
  }

  if (ents.length < 2) return;

  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < ents.length; i++) {
      const a = ents[i];
      for (let j = i + 1; j < ents.length; j++) {
        const b = ents[j];
        const dx = a.x - b.x;
        const dz = a.z - b.z;
        const d = Math.hypot(dx, dz);
        const minD = a.r + b.r;
        if (d >= minD) continue;

        let nx: number;
        let nz: number;
        if (d < 1e-4) {
          const ang = (i * 2.17 + j * 1.63) % (Math.PI * 2);
          nx = Math.cos(ang);
          nz = Math.sin(ang);
        } else {
          nx = dx / d;
          nz = dz / d;
        }
        const overlap = minD - d;

        if (a.isEnemy && !b.isEnemy) {
          a.x += nx * overlap;
          a.z += nz * overlap;
        } else if (b.isEnemy && !a.isEnemy) {
          b.x -= nx * overlap;
          b.z -= nz * overlap;
        } else if (a.isKo && !b.isKo) {
          b.x -= nx * overlap;
          b.z -= nz * overlap;
        } else if (b.isKo && !a.isKo) {
          a.x += nx * overlap;
          a.z += nz * overlap;
        } else {
          const half = overlap * 0.5;
          a.x += nx * half;
          a.z += nz * half;
          b.x -= nx * half;
          b.z -= nz * half;
        }
      }
      if (!a.isKo) {
        const rC = Math.hypot(a.x - cx, a.z - cz);
        if (rC > arenaMaxR) {
          a.x = cx + ((a.x - cx) / rC) * arenaMaxR;
          a.z = cz + ((a.z - cz) / rC) * arenaMaxR;
        }
      }
    }
  }

  const smoothK = 1 - Math.exp(-22 * dt);
  const colBrake = Math.exp(-8 * dt);
  for (const ent of ents) {
    if (ent.ev) {
      const dx = ent.x - ent.ev.x;
      const dz = ent.z - ent.ev.z;
      if (Math.hypot(dx, dz) > 0.002) {
        ent.ev.x += dx * smoothK;
        ent.ev.z += dz * smoothK;
        ent.ev.vx *= colBrake;
        ent.ev.vz *= colBrake;
      }
    } else if (ent.pv) {
      ent.pv.x += (ent.x - ent.pv.x) * smoothK;
      ent.pv.z += (ent.z - ent.pv.z) * smoothK;
    }
  }
}

export function handleTowerEnemyDefeatedHelper(
  ctx: TowerRuntimeContext,
  tgt: TowerEnemyRuntime,
  killer: TowerPartyMember
): void {
  const tw = ctx.getTowerState();
  const lootMul = ctx.getTowerBonus().lootMul;
  const base = getEternalEnemyRewards(tgt);
  const coins = Math.round(base.gems * lootMul);
  const es = base.es;
  const exp = Math.round(base.exp * lootMul);

  ctx.cb.addGems(coins);
  if (es > 0) ctx.st.es += es;
  ctx.towerRun.loot.gems += coins;
  ctx.towerRun.loot.es += es;
  ctx.towerRun.loot.exp += exp;

  const killerV = ctx.world.vs[killer.vsIdx];
  const towerQuestKind: DiscipleQuestKind = tgt.isBoss ? 'boss' : 'kill';
  for (const pm of ctx.towerRun.party) {
    if (pm.ko) continue;
    const pv = ctx.world.vs[pm.vsIdx];
    if (!pv || pv.wk || !pv.sx) continue;
    ctx.advanceDiscipleQuest(pv, towerQuestKind, 1);
    if (pm.vsIdx !== killer.vsIdx) {
      pm.lv = pv.sx.lv;
      pm.cp = ctx.cp(pv.sx);
    }
  }
  if (killerV && !killerV.wk && killerV.sx) {
    ctx.grantDiscipleExp(killerV, exp);
    killer.lv = killerV.sx.lv;
    killer.cp = ctx.cp(killerV.sx);
  }

  const dropChance = tgt.isBoss ? 0.7 : tgt.isElite ? 0.24 : 0.08;
  if (Math.random() < dropChance) {
    const rank: MonsterDropRank = tgt.isBoss ? 'boss' : tgt.isElite ? 'elite' : 'normal';
    const tMin = Math.max(1, tgt.lv);
    const tMax = Math.max(tMin + 2, tgt.lv + 3);
    const dropGear = rollMonsterDropGear({
      monsterLvMin: tMin,
      monsterLvMax: tMax,
      rank,
      zoneIdx: Math.floor(tgt.lv / 12),
      worldTier: ctx.st.wt || 0,
      focusLineage: killer.ln >= 0 ? killer.ln : null,
    });
    const prefMember = ctx.world.vs[killer.vsIdx];
    const res = ctx.autoLootAndEquipGear(dropGear, prefMember, { silent: false });
    const dropLabel = res.upgraded
      ? `${dropGear.icon} ${dropGear.name} [${GEAR_RARITY_NAME[dropGear.rarity]} Lv.${dropGear.lv}] → ⬆️ ${res.equippedName}`
      : `${dropGear.icon} ${dropGear.name} [${GEAR_RARITY_NAME[dropGear.rarity]} Lv.${dropGear.lv}] (+${res.soldCoins}🪙)`;
    ctx.towerRun.loot.weapons.push(dropLabel);
    ctx.pushTowerLog(`🎁 ดรอป${GEAR_SLOT_SHORT[dropGear.slot]}: ${dropLabel}`, 'clear');
  }

  if (tgt.isBoss) {
    if (Math.random() < 0.12) {
      ctx.addEnhanceLuckTokens(1);
      ctx.pushTowerLog('🧿 บอสดรอปยันต์เสริมดวง +1 🧿', 'clear');
    }
    if (Math.random() < 0.03) {
      ctx.addLineageScrolls(1);
      ctx.towerRun.loot.scrolls = (ctx.towerRun.loot.scrolls || 0) + 1;
      ctx.pushTowerLog('📜 บอสดรอปยันต์เปลี่ยนสาย +1 📜', 'clear');
    }
    if (ctx.v !== 1 && ctx.cb.isTowerCloseVisible()) {
      ctx.cb.sfx('boss_kill');
    }
  } else if (tgt.isElite && Math.random() < 0.005) {
    ctx.addLineageScrolls(1);
    ctx.towerRun.loot.scrolls = (ctx.towerRun.loot.scrolls || 0) + 1;
    ctx.pushTowerLog('📜 เอลีทดรอปยันต์เปลี่ยนสาย +1 📜', 'clear');
  }

  tw.totalClears = (tw.totalClears || 0) + 1;
  if (tgt.isBoss || tw.totalClears % 2 === 0) {
    ctx.recordSectProgress('tower', 1);
    tw.bestFloor = Math.max(tw.bestFloor || 0, Math.floor(tw.totalClears / 3));
  }

  tgt.pendingAtk = null;
  tgt.respawnT =
    Math.round((tgt.isBoss ? rnd(5.0, 6.8) : tgt.isElite ? rnd(3.8, 5.2) : rnd(2.8, 4.2)) * 10) / 10;
  killer.sessionWins = (killer.sessionWins || 0) + 1;
  const canRaid = !!(ctx.st.raid && !ctx.st.rest && ctx.hasRaidIslands && killer.ln >= 0 && killer.lv >= 5);
  const hasCombatQuest = !!(
    killerV?.sx?.quest &&
    killerV.sx.quest.cur < killerV.sx.quest.target &&
    (killerV.sx.quest.kind === 'kill' || killerV.sx.quest.kind === 'boss')
  );
  const lowHpReturn = killer.hp < killer.maxHp * 0.42;
  const waitingCandidates = ctx.getTowerFreeCandidateIndices().length > 0;
  const shouldRotateToRaid =
    canRaid && (hasCombatQuest || (killer.sessionWins >= 3 && !!killerV?.sx && ctx.zoneGo(killerV.sx) >= 0));
  const shouldRotateSlot = killer.sessionWins >= 4 && waitingCandidates;

  const mcTowerDef = ctx.world.manualControl;
  const isManualKiller = mcTowerDef.active && mcTowerDef.vsIdx === killer.vsIdx;

  if (!isManualKiller && (lowHpReturn || shouldRotateToRaid || shouldRotateSlot)) {
    killer.pendingReturn = true;
    killer.postCombatWaitT = lowHpReturn ? 1.25 : 2.0;
    if (shouldRotateToRaid && killerV?.sx) {
      ctx.towerWantRaid.add(killerV.sx);
    }
    ctx.pushTowerLog(
      `🏆 ${killer.name} ชนะดวล ${tgt.name} (+${coins}🪙${es > 0 ? ` +${es}🔮` : ''}) · ${
        lowHpReturn ? 'กลับสำนักฟื้นตัว' : shouldRotateToRaid ? 'สลับไปเกาะอสูร' : 'สลับศิษย์ลงประลอง'
      }`,
      'clear'
    );
  } else {
    ctx.pushTowerLog(
      `🏆 ${killer.name} ชนะดวล ${tgt.name} (+${coins}🪙${es > 0 ? ` +${es}🔮` : ''}) · สุ่มคู่ใหม่ใน ${Math.ceil(tgt.respawnT)}วิ`,
      'clear'
    );
  }
  ctx.cb.onUiSync();
}

export function executeTowerMonsterAttackHelper(
  ctx: TowerRuntimeContext,
  e: TowerEnemyRuntime,
  ev: TowerArenaEnemyVisual | undefined,
  pAtk: MonsterPendingAttack,
  surfY: number,
  isArenaVisible: boolean
): void {
  const run = ctx.towerRun;
  const spec = pAtk.spec;
  e.atkTimer = e.atkInterval + spec.postDelaySec;
  e.lastCombatT = ctx.frTime;

  if (spec.selfShieldSec) {
    e.shieldT = Math.max(e.shieldT || 0, spec.selfShieldSec);
    if (ev && isArenaVisible) {
      ctx.world.fx.flash(ev.x, surfY + 0.55 + ev.hoverY, ev.z, 0xffd24c, 0.72, 0.35);
    }
  }

  const hitPool = run.party.filter((p) => !p.ko && p.hp > 0);
  if (!hitPool.length) return;

  // Strict 1-on-1 duel: strike ONLY the paired duel disciple
  const primary = hitPool.find((p) => p.vsIdx === (e.duelVsIdx ?? pAtk.targetVsIdx));
  if (!primary) return;
  const targets = [primary];
  const leadTarget = targets[0];
  const leadPv = ctx.towerArenaParties.find((x) => x.vsIdx === leadTarget.vsIdx);

  if (ev && leadPv) {
    ev.tx = leadPv.x;
    ev.tz = leadPv.z;
    ev.yaw = Math.atan2(leadPv.x - ev.x, leadPv.z - ev.z);
    ev.swD = 0.36;
    ev.swt = 0.36;
  }

  // Group-distinct 3D attack VFX
  if (ev && isArenaVisible) {
    const originY = surfY + 0.45 + ev.hoverY;
    if (spec.kind === 'earth_smash' || spec.kind === 'stone_bastion' || spec.kind === 'magma_nova') {
      ctx.world.fx.wave(ev.x, ev.z, spec.colorHex, spec.isHeavy ? 1.85 : 1.25, surfY + 0.06);
      ctx.world.fx.burst(ev.x, surfY + 0.32, ev.z, spec.colorHex, spec.isHeavy ? 14 : 8, 2.2, 0.075);
      if (spec.kind === 'magma_nova') {
        ctx.world.fx.beam(ev.x, surfY + 0.05, ev.z, 0xff5418, 0.28, 2.2, 0.24);
      }
    } else if (spec.kind === 'shadow_bolt' || spec.kind === 'soul_siphon') {
      if (spec.kind === 'soul_siphon') {
        ctx.world.fx.wave(ev.x, ev.z, spec.colorHex, 1.55, surfY + 0.06);
      }
      for (const t of targets) {
        const tpv = ctx.towerArenaParties.find((x) => x.vsIdx === t.vsIdx);
        if (tpv) {
          ctx.world.fx.bolt(ev.x, originY, ev.z, tpv.x, surfY + 0.44, tpv.z, spec.colorHex, 0.08, 20, true, {
            kind: 'shadow',
            arcH: spec.kind === 'soul_siphon' ? 0.08 : 0,
          });
        }
      }
    } else if (spec.kind === 'dragon_breath') {
      if (leadPv) {
        ctx.world.fx.beam(leadPv.x, surfY + 0.05, leadPv.z, spec.colorHex, 0.32, 2.4, 0.28);
        ctx.world.fx.wave(leadPv.x, leadPv.z, spec.colorHex, 1.7, surfY + 0.06);
      }
      ctx.world.fx.slash(ev.x, originY, ev.z, ev.yaw, spec.colorHex, 0.12, 0.95, 2.9);
    } else if (spec.kind === 'twin_claw') {
      ctx.world.fx.slash(ev.x, originY, ev.z, ev.yaw, spec.colorHex, -0.45, 0.72, 2.2);
      ctx.world.fx.slash(ev.x, originY, ev.z, ev.yaw, 0xffe49c, 0.45, 0.72, 2.2);
    } else {
      ctx.world.fx.slash(
        ev.x,
        originY,
        ev.z,
        ev.yaw,
        spec.colorHex,
        spec.isHeavy ? 0.18 : -0.35,
        spec.isHeavy ? 0.92 : 0.76,
        spec.isHeavy ? 3.1 : 2.35
      );
    }
    if (spec.isHeavy) {
      ctx.cb.onShake(e.isBoss ? 0.13 : 0.08);
    }
    ctx.cb.sfx('hit', ev.x, ev.z, { vol: spec.isHeavy ? 0.62 : 0.45, pitch: e.isBoss ? 0.85 : 1.05 });
  }

  const lvSkillScale = 1 + Math.min(0.45, e.lv * 0.008);
  let totalDamageDealt = 0;

  const defenseOutcome = new Map<number, 'guard' | 'guardBroken' | 'dodge' | 'hit'>();
  for (const chosen of targets) {
    if (chosen.ko || chosen.hp <= 0) continue;
    if (chosen.guardT > 0) {
      const nextCd = chosen.guardCdMax || 10;
      const vChosen = ctx.world.vs[chosen.vsIdx];
      const guardChance = vChosen?.sx ? ctx.getDiscipleDefenseProfile(vChosen.sx).guardChance : 0.8;
      const blocked = Math.random() < guardChance;
      chosen.guardT = 0;
      chosen.guardCd = nextCd;
      chosen.guardCdMax = nextCd;
      const pv = ctx.towerArenaParties.find((x) => x.vsIdx === chosen.vsIdx);
      if (vChosen) {
        vChosen.guardT = 0;
        vChosen.guardCd = nextCd;
        vChosen.guardCdMax = nextCd;
        if (vChosen.atkMove?.name === '🛡️ ตั้งท่าป้องกัน') vChosen.atkMove = null;
        if (vChosen.av2) {
          vChosen.av2.guardT = 0;
          vChosen.av2.guardCd = nextCd;
          vChosen.av2.guardCdMax = nextCd;
          vChosen.av2.guardFxCd = 0;
          if (blocked) vChosen.av2.guardDeflectT = 0.28;
        }
      }
      if (pv) {
        pv.guardT = 0;
        pv.guardCd = nextCd;
        pv.guardCdMax = nextCd;
        pv.guardFxCd = 0;
        if (blocked) pv.guardDeflectT = 0.28;
      }
      const gKey = `g:${chosen.vsIdx}`;
      const gCol = chosen.ln === 1 ? 0xffd24c : 0x74ecff;
      if (blocked) {
        defenseOutcome.set(chosen.vsIdx, 'guard');
        chosen.guardDeflectT = 0.28;
        const stunSec = e.isBoss ? 2.0 : 2.8;
        e.stunT = Math.max(e.stunT || 0, stunSec);
        e.pendingAtk = null;
        e.atkTimer = Math.max(e.atkTimer, stunSec + 0.35);
        if (ev) {
          ev.windupP = 0;
          ev.swt = 0;
          ev.stunT = e.stunT;
        }
        if (pv && isArenaVisible && !ctx.FAR) {
          ctx.world.fx.guardDeflectCross(pv.x, surfY, pv.z, gCol, ev ? ev.yaw : 0, gKey);
          ctx.world.fx.flash(pv.x, surfY + 0.5, pv.z, gCol, 0.56, 0.22);
          ctx.world.fx.hitImpact(pv.x, surfY + 0.45, pv.z, gCol, 0.72, ev ? ev.yaw : 0);
          ctx.cb.sfx('shield', pv.x, pv.z, { vol: 0.85, pitch: 1.24 });
          ctx.cb.dmg(pv.x, surfY + 0.78, pv.z, '🛡️ ปัดป้อง 0', 'skill');
          ctx.cb.pop(pv.x, pv.z, '🛡️ ป้องกันสำเร็จ! สวนมึนงง!');
          if (ev) {
            ctx.world.fx.burst(ev.x, surfY + 0.6 + ev.hoverY, ev.z, 0xffe46b, 8, 1.5, 0.06);
            ctx.world.fx.flash(ev.x, surfY + 0.55 + ev.hoverY, ev.z, 0xffe066, 0.55, 0.28);
            ctx.cb.dmg(ev.x, surfY + 0.95 + ev.hoverY, ev.z, '💫 มึนงง!', 'skill');
          }
        } else {
          ctx.world.fx.cancelGuardBarrier(gKey);
        }
        ctx.pushTowerLog(
          `🛡️ ${chosen.name} ปัดป้อง ${spec.label} สำเร็จ — 💫 ${e.name} มึนงง ${stunSec.toFixed(1)} วิ!`,
          'clear'
        );
        if (chosen.ln === 10 && e.hp > 0) {
          const breakPctC = (e.armorBreakT || 0) > 0 ? e.armorBreakPct || 0 : 0;
          const vulnMulC = 1 + ((e.vulnT || 0) > 0 ? e.vulnPct || 0 : 0);
          const cDefMit = 450 / (450 + e.def * Math.max(0.1, 1 - breakPctC) * 0.6);
          const cDmg = Math.max(1, chosen.atk * 0.95 * (chosen.teamAtkBuffT > 0 ? 1.28 : 1) * cDefMit * vulnMulC);
          const cActual = Math.min(e.hp, cDmg);
          e.hp = Math.max(0, e.hp - cActual);
          e.lastCombatT = ctx.frTime;
          chosen.dmgDealt += cActual;
          if (vChosen?.sx) ctx.addCombatDmg(vChosen.sx, cActual);
          const lsGain = cActual * 0.08;
          const actualLs = Math.min(Math.max(0, chosen.maxHp - chosen.hp), lsGain);
          chosen.hp = Math.min(chosen.maxHp, chosen.hp + lsGain);
          chosen.healDone += actualLs;
          if (vChosen?.sx && actualLs > 0) ctx.addCombatHeal(vChosen.sx, actualLs);
          if (ev && isArenaVisible) {
            if (pv) {
              const dxK = ev.x - pv.x;
              const dzK = ev.z - pv.z;
              const ddK = Math.hypot(dxK, dzK) || 1;
              const nx = ev.x + (dxK / ddK) * 0.55;
              const nz = ev.z + (dzK / ddK) * 0.55;
              const tCx = ctx.towerPagoda.position[0];
              const tCz = ctx.towerPagoda.position[2];
              const rdx = nx - tCx;
              const rdz = nz - tCz;
              const rr = Math.hypot(rdx, rdz);
              ev.x = rr > 2.75 ? tCx + (rdx / rr) * 2.75 : nx;
              ev.z = rr > 2.75 ? tCz + (rdz / rr) * 2.75 : nz;
            }
            if (!ctx.FAR) {
              ctx.world.fx.statusProcFx('counter', ev.x, surfY + 0.55, ev.z, 0.95);
              ctx.world.fx.wave(pv?.x ?? ev.x, pv?.z ?? ev.z, 0xfbbf24, 1.35, surfY + 0.1);
              ctx.cb.sfx('proc_counter', pv?.x ?? ev.x, pv?.z ?? ev.z, { vol: 0.72 });
            }
            ctx.cb.dmg(ev.x, surfY + 0.85, ev.z, `👊 ${Math.round(cActual).toLocaleString('en')}`, 'crit');
            if (pv) ctx.cb.pop(pv.x, pv.z, '👊 สวนหมัดคลื่นกระแทก!');
          }
          if (e.hp <= 0) {
            if (ev) {
              ev.despawnMode = 'slain';
              ev.despawnT = 0;
              ev.despawnDur = e.isBoss ? 0.72 : e.isElite ? 0.58 : 0.5;
              ev.slainFxCol = 0xffcf48;
              ev.slainYaw = ev.yaw;
              ev.slainFxFired = isArenaVisible && !ctx.FAR;
            }
            handleTowerEnemyDefeatedHelper(ctx, e, chosen);
          }
        }
        continue;
      }
      defenseOutcome.set(chosen.vsIdx, 'guardBroken');
      if (pv && isArenaVisible && !ctx.FAR) {
        ctx.world.fx.guardBreakShatter(pv.x, surfY, pv.z, gCol, gKey);
        ctx.cb.sfx('guard_break', pv.x, pv.z, { vol: 0.9 });
        ctx.cb.pop(pv.x, pv.z, '💔 ป้องกันแตก!');
      } else {
        ctx.world.fx.cancelGuardBarrier(gKey);
      }
      ctx.pushTowerLog(`💔 ${chosen.name} ตั้งท่าป้องกันพลาด! โดน ${spec.label} (ลดดาเมจบางส่วน)`, 'enemy');
      continue;
    }

    const vChosen = ctx.world.vs[chosen.vsIdx];
    const mcAtk = ctx.world.manualControl;
    if (mcAtk.active && mcAtk.dashT > 0 && mcAtk.vsIdx === chosen.vsIdx) {
      defenseOutcome.set(chosen.vsIdx, 'dodge');
      const pvDash = ctx.towerArenaParties.find((x) => x.vsIdx === chosen.vsIdx);
      if (pvDash && isArenaVisible && !ctx.FAR) {
        ctx.world.fx.jumpWind(pvDash.x, surfY + 0.05, pvDash.z, 0xdcf7ff, 0.54, 'takeoff');
        ctx.cb.dmg(pvDash.x, surfY + 0.76, pvDash.z, '💨 พริ้วหลบ 0', 'skill');
      }
      continue;
    }
    const baseDodge = vChosen?.sx ? ctx.getDiscipleDefenseProfile(vChosen.sx).dodgeChance : 0.08;
    const isStealthed = (chosen.stealthT || 0) > 0;
    const dodgeChance = Math.min(
      isStealthed ? 0.9 : 0.75,
      baseDodge + ((chosen.dodgeBuffT || 0) > 0 ? chosen.dodgeBuffPct || 0 : 0) + (isStealthed ? 0.55 : 0)
    );
    if (Math.random() < dodgeChance) {
      defenseOutcome.set(chosen.vsIdx, 'dodge');
      const dir = Math.random() < 0.5 ? -1 : 1;
      chosen.dodgeT = 0.38;
      chosen.dodgeDur = 0.38;
      chosen.dodgeDir = dir;
      const pv = ctx.towerArenaParties.find((x) => x.vsIdx === chosen.vsIdx);
      if (pv) {
        pv.dodgeT = 0.38;
        pv.dodgeDur = 0.38;
        pv.dodgeDir = dir;
        if (vChosen?.av2) {
          vChosen.av2.dodgeT = 0.38;
          vChosen.av2.dodgeDur = 0.38;
          vChosen.av2.dodgeDir = dir;
        }
        if (isArenaVisible && !ctx.FAR) {
          ctx.world.fx.jumpWind(pv.x, surfY + 0.05, pv.z, 0xdcf7ff, 0.54, 'takeoff');
          ctx.world.fx.burst(pv.x, surfY + 0.42, pv.z, 0x9ef4ff, 6, 1.35, 0.06);
          ctx.cb.sfx('jump', pv.x, pv.z, { vol: 0.42, pitch: 1.28 });
          ctx.cb.dmg(pv.x, surfY + 0.76, pv.z, '💨 หลบ 0', 'skill');
          ctx.cb.pop(pv.x, pv.z, '💨 หลบพริ้ว!');
        }
      }
      ctx.pushTowerLog(`💨 ${chosen.name} หลบพริ้วจาก ${spec.label} (0 ดาเมจ)`, 'clear');
      continue;
    }

    defenseOutcome.set(chosen.vsIdx, 'hit');
  }

  const enemyWeakenMul = (e.weakenT || 0) > 0 ? Math.max(0.5, 1 - (e.weakenPct || 0)) : 1;
  for (let hitIdx = 0; hitIdx < spec.hits; hitIdx++) {
    for (let ti = 0; ti < targets.length; ti++) {
      const chosen = targets[ti];
      if (chosen.ko || chosen.hp <= 0) continue;
      const out = defenseOutcome.get(chosen.vsIdx);
      if (out !== 'hit' && out !== 'guardBroken') continue;
      const guardBreakMul = out === 'guardBroken' ? 0.65 : 1;
      const defMit = 450 / (450 + chosen.def * 0.5);
      const tankMul =
        chosen.ln === 1
          ? 0.85
          : chosen.ln === 12
          ? 0.88
          : chosen.ln === 5 || chosen.ln === 9
          ? 0.9
          : chosen.ln === 6 || chosen.ln === 10
          ? 0.92
          : chosen.ln === 7
          ? 0.94
          : 1;
      const vDefCat = ctx.world.vs[chosen.vsIdx]?.sx;
      const weaponMitMul = vDefCat ? getWeaponCategoryPerk(getDiscipleWeaponCategory(vDefCat)).dmgTakenMul : 1;
      const bfMitMul = vDefCat ? ctx.bfDmgTakenMul(vDefCat) : 1;
      const shieldMul = chosen.shieldT > 0 ? 0.55 : 1;
      const aoeFalloff = ti === 0 ? 1 : spec.aoeRatio;
      const hitDecay = hitIdx === 0 ? 1 : 0.78;
      const rawDmg =
        e.atk *
        enemyWeakenMul *
        spec.dmgMul *
        lvSkillScale *
        aoeFalloff *
        hitDecay *
        defMit *
        tankMul *
        weaponMitMul *
        bfMitMul *
        shieldMul *
        guardBreakMul;

      const baseCap = chosen.lv < e.lv ? 0.22 : e.isBoss ? 0.28 : 0.22;
      const pctCap = baseCap + (spec.isHeavy ? 0.06 : 0);
      const dmg = Math.max(1, Math.min(rawDmg, Math.max(2, chosen.maxHp * pctCap)));
      const actual = Math.min(chosen.hp, dmg);
      if ((chosen.berserkImmuneT || 0) > 0) {
        const minAliveHp = Math.max(1, Math.ceil(chosen.maxHp * 0.12));
        chosen.hp = Math.max(minAliveHp, chosen.hp - actual);
      } else {
        chosen.hp = Math.max(0, chosen.hp - actual);
      }
      chosen.takenDmg += actual;
      if (chosen.ln === 12 && chosen.hp > 0 && !chosen.ko) {
        chosen.combatStacks = Math.min(5, (chosen.combatStacks || 0) + 1);
      }
      totalDamageDealt += actual;

      const vChosen = ctx.world.vs[chosen.vsIdx];
      if (vChosen?.sx) ctx.addCombatTaken(vChosen.sx, actual);

      const refPctT = Math.max(
        (chosen.reflectT || 0) > 0 ? chosen.reflectPct || 0 : 0,
        chosen.ln === 1 && chosen.shieldT > 0 ? 0.22 : 0
      );
      if (refPctT > 0 && actual > 0 && e.hp > 0) {
        const refActual = Math.min(e.hp, Math.max(1, actual * refPctT));
        e.hp = Math.max(0, e.hp - refActual);
        e.lastCombatT = ctx.frTime;
        chosen.dmgDealt += refActual;
        if (vChosen?.sx) ctx.addCombatDmg(vChosen.sx, refActual);
        if (ev && isArenaVisible) {
          if (!ctx.FAR) {
            ctx.world.fx.statusProcFx('counter', ev.x, surfY + 0.5, ev.z, 0.85);
            ctx.cb.sfx('proc_counter', ev.x, ev.z, { vol: 0.52, pitch: 1.24 });
          }
          ctx.cb.dmg(ev.x, surfY + 0.72, ev.z, `🪞 ${Math.round(refActual).toLocaleString('en')}`, 'skill');
        }
        if (e.hp <= 0) {
          if (ev) {
            ev.despawnMode = 'slain';
            ev.despawnT = 0;
            ev.despawnDur = e.isBoss ? 0.72 : e.isElite ? 0.58 : 0.5;
            ev.slainFxCol = 0xffd24c;
            ev.slainYaw = ev.yaw;
            ev.slainFxFired = isArenaVisible && !ctx.FAR;
          }
          handleTowerEnemyDefeatedHelper(ctx, e, chosen);
        }
      }

      syncTowerMemberToDiscipleHelper(ctx, chosen);

      const pv = ctx.towerArenaParties.find((x) => x.vsIdx === chosen.vsIdx);
      if (pv) {
        pv.hurtT = 0.24;
        if (isArenaVisible) {
          ctx.world.fx.hitImpact(pv.x, surfY + 0.4, pv.z, spec.colorHex, spec.isHeavy ? 0.8 : 0.55, ev ? ev.yaw : 0);
          if (hitIdx === 0 || ti === 0) {
            ctx.cb.dmg(
              pv.x,
              surfY + 0.65 + hitIdx * 0.16,
              pv.z,
              `${spec.isHeavy ? spec.icon : ''}-${Math.round(actual).toLocaleString('en')}`,
              'enemy'
            );
          }
        }
      }

      if (
        (chosen.berserkImmuneT || 0) <= 0 &&
        chosen.hp <= Math.max(1, chosen.maxHp) * KO_HP_THRESHOLD_RATIO
      ) {
        chosen.hp = 0;
        chosen.ko = true;
        chosen.hulkFormT = 0;
        chosen.hulkScale = 1;
        chosen.stealthT = 0;
        ctx.triggerTowerDiscipleKo(chosen.vsIdx);
      }
    }
  }

  if (spec.lifestealPct && totalDamageDealt > 0 && e.hp > 0 && e.hp < e.maxHp) {
    const steal = Math.min(e.maxHp - e.hp, Math.max(2, Math.round(totalDamageDealt * spec.lifestealPct)));
    e.hp += steal;
    if (ev && isArenaVisible && steal >= 2) {
      ctx.world.fx.flash(ev.x, surfY + 0.5 + ev.hoverY, ev.z, 0x6cffda, 0.45, 0.25);
      ctx.cb.dmg(ev.x, surfY + 0.92 + ev.hoverY, ev.z, `💚+${Math.round(steal).toLocaleString('en')}`, 'skill');
    }
  }
}

export function stepTowerRunHelper(ctx: TowerRuntimeContext, dt: number): void {
  const run = ctx.towerRun;
  ctx.ensureTowerWaveInitialized();

  const cx = ctx.towerPagoda.position[0];
  const cz = ctx.towerPagoda.position[2];
  const surfY = ctx.towerPagoda.getSurfaceY();
  const arenaMaxR = 3.05;
  const isArenaVisible = ctx.v !== 1 && ctx.cb.isTowerCloseVisible();

  // Tick individual duel-slot respawns so each duelist waits briefly then gets a new random level-matched challenger
  for (let ei = run.enemies.length - 1; ei >= 0; ei--) {
    const e = run.enemies[ei];
    if (e.hp > 0) continue;
    e.pendingAtk = null;
    const waitingDuelist = run.party.find((p) => !p.ko && p.hp > 0 && p.duelSlot === e.slotIdx);
    if (!waitingDuelist) {
      run.enemies.splice(ei, 1);
      continue;
    }
    e.respawnT = Math.max(0, (e.respawnT || 0) - dt);
    if (e.respawnT <= 0) {
      const avoidGroups = run.enemies.filter((x, idx) => idx !== ei && x.hp > 0).map((x) => x.group);
      const fresh = createEternalEnemy(e.slotIdx, waitingDuelist.lv, ctx.nextTowerSpawnSeq(), avoidGroups, {
        duelVsIdx: waitingDuelist.vsIdx,
        matchNearLv: waitingDuelist.lv,
      });
      fresh.atkTimer = Math.max(fresh.atkTimer, 1.5);
      run.enemies[ei] = fresh;
      waitingDuelist.duelEnemyId = fresh.id;
      const waitPv = ctx.towerArenaParties.find((x) => x.vsIdx === waitingDuelist.vsIdx);
      const sp = waitPv
        ? getEternalMonsterSpawnPointHelper(ctx.towerArenaParties, ctx.towerArenaEnemies, waitPv.x, waitPv.z, waitPv.yaw, cx, cz, e.slotIdx)
        : undefined;
      ctx.spawnEternalEnemyVisual(
        fresh,
        true,
        sp && waitPv ? { x: sp.x, z: sp.z, faceX: waitPv.x, faceZ: waitPv.z, introFadeSec: 0.52 } : undefined
      );
      if (waitPv) {
        waitPv.introPhase = 'spawn_wait';
        waitPv.spawnWaitT = 0.2;
        waitPv.entryWaitT = 0.2;
        waitPv.readyT = 0.2;
      }
      const evNew = ctx.towerArenaEnemies.find((x) => x.id === fresh.id && !x.despawnMode);
      if (isArenaVisible && !ctx.FAR && evNew) {
        ctx.world.fx.eternalMonsterSpawnFx(
          evNew.x,
          surfY + 0.02,
          evNew.z,
          fresh.colorHex,
          evNew.baseScale / 0.37,
          fresh.isBoss,
          fresh.isElite
        );
        ctx.cb.pop(evNew.x, evNew.z, `${fresh.icon} คู่ดวนใหม่ Lv.${fresh.lv}!`);
      }
      const tierTag = getEternalMatchTierTagHelper(fresh.matchTier);
      ctx.pushTowerLog(
        `🎲 ${waitingDuelist.name} (Lv.${waitingDuelist.lv}) พบคู่ดวนใหม่: ${fresh.icon} ${fresh.name} (Lv.${fresh.lv} · ${tierTag})`,
        'hit'
      );
      ctx.cb.onUiSync();
    }
  }

  const activeParty = run.party.filter((p) => !p.ko && p.hp > 0);
  if (!activeParty.length) {
    run.phase = 'idle';
    run.party = [];
    run.enemies = [];
    ctx.setTowerArenaParties([]);
    return;
  }

  run.phase = 'fighting';

  // Periodic Alchemist self-sustenance, skill HoTs, and Enemy DoTs in Tower 1v1 duels
  run.healTickAcc += dt;
  if (run.healTickAcc >= 1.0) {
    run.healTickAcc -= 1.0;
    for (const healer of activeParty) {
      if (healer.hp >= healer.maxHp) continue;
      const vHealer = ctx.world.vs[healer.vsIdx];
      const healBfMul = (vHealer?.sx?.bf?.k === 3 ? 1.3 : 1) * (vHealer?.sx?.bf?.cam ? 1.15 : 1);
      const passiveHeal = healer.ln === 3 ? (healer.qi * 0.55 + healer.maxHp * 0.022) * healBfMul : 0;
      const hotHeal = (healer.regenT || 0) > 0 ? Math.max(0, healer.regenPerSec || 0) : 0;
      const rawHeal = passiveHeal + hotHeal;
      if (rawHeal <= 0) continue;
      const actual = Math.min(Math.max(0, healer.maxHp - healer.hp), rawHeal);
      healer.hp += actual;
      healer.healDone += actual;
      if (vHealer?.sx && actual > 0) ctx.addCombatHeal(vHealer.sx, actual);
      if (actual >= 1 && isArenaVisible) {
        const pvH = ctx.towerArenaParties.find((x) => x.vsIdx === healer.vsIdx);
        if (pvH) ctx.world.fx.flash(pvH.x, surfY + 0.45, pvH.z, 0x62f5a8, 0.4, 0.25);
      }
    }
    for (const en of run.enemies) {
      if (en.hp <= 0) continue;
      const duelist = en.duelVsIdx != null ? activeParty.find((m) => m.vsIdx === en.duelVsIdx) : undefined;
      const ev = ctx.towerArenaEnemies.find((x) => x.id === en.id);
      const applyTowerDot = (
        activeT: number | undefined,
        dps: number | undefined,
        icon: string,
        dotKind: 'burn' | 'bleed' | 'poison'
      ) => {
        if ((activeT || 0) <= 0 || (dps || 0) <= 0 || en.hp <= 0) return;
        const cap = en.maxHp * (en.isBoss ? 0.045 : 0.075);
        const dmg = Math.max(1, Math.min(cap, dps || 0));
        const actual = Math.min(en.hp, dmg);
        en.hp = Math.max(0, en.hp - actual);
        en.lastCombatT = ctx.frTime;
        if (duelist) {
          duelist.dmgDealt += actual;
          const dObj = ctx.world.vs[duelist.vsIdx]?.sx;
          if (dObj) ctx.addCombatDmg(dObj, actual);
        }
        if (ev && isArenaVisible) {
          if (!ctx.FAR) {
            ctx.world.fx.statusProcFx(dotKind, ev.x, surfY + (ev.isBoss ? 0.72 : 0.42), ev.z, ev.isBoss ? 1.0 : 0.8);
            ctx.cb.sfx('proc_dot', ev.x, ev.z, { vol: 0.42 });
          }
          ctx.cb.dmg(ev.x, surfY + (ev.isBoss ? 1.05 : 0.7), ev.z, `${icon}${Math.round(actual).toLocaleString('en')}`, 'skill');
        }
      };
      const wasAliveDot = en.hp > 0;
      applyTowerDot(en.burnT, en.burnDps, '🔥', 'burn');
      applyTowerDot(en.bleedT, en.bleedDps, '🩸', 'bleed');
      applyTowerDot(en.poisonT, en.poisonDps, '☠️', 'poison');
      if (wasAliveDot && en.hp <= 0 && duelist) {
        if (ev) {
          ev.despawnMode = 'slain';
          ev.despawnT = 0;
          ev.despawnDur = en.isBoss ? 0.72 : en.isElite ? 0.58 : 0.5;
          ev.slainFxCol = 0xffb84d;
          ev.slainYaw = ev.yaw;
          ev.slainFxFired = isArenaVisible && !ctx.FAR;
        }
        handleTowerEnemyDefeatedHelper(ctx, en, duelist);
      }
    }
  }

  const mcTower = ctx.world.manualControl;
  for (let pi = 0; pi < activeParty.length; pi++) {
    const p = activeParty[pi];
    const pv = ctx.towerArenaParties.find((x) => x.vsIdx === p.vsIdx);
    const v = ctx.world.vs[p.vsIdx];
    const d = v?.sx;
    if (!pv || !v || !d) continue;
    const rig = v.av2 || (v.av2 = ctx.mkAv(v));
    const isManualTower = mcTower.active && mcTower.vsIdx === p.vsIdx && !p.ko && !ctx.isDiscipleRitualLocked(v);
    if (isManualTower && mcTower.warpCast) {
      const wcTower = mcTower.warpCast;
      pv.vx = 0;
      pv.vz = 0;
      pv.x = wcTower.sx;
      pv.z = wcTower.sz;
      pv.y = lerp(wcTower.startY, wcTower.sy, Math.min(1, wcTower.t / 0.22));
      pv.yaw = wcTower.yaw;
      pv.jumpT = 0;
      syncTowerMemberToDiscipleHelper(ctx, p);
      continue;
    }

    if (pv.hurtT > 0) pv.hurtT = Math.max(0, pv.hurtT - dt);
    if (pv.landT > 0) pv.landT = Math.max(0, pv.landT - dt);
    const towerHasteCdRate = 1 + ctx.getRuntimeHasteBonus(p.ln, p.hasteT, p.hastePct, p.combatStacks) * 0.35;
    for (let sIdx = 0; sIdx < 3; sIdx++) {
      if (p.skCds[sIdx] > 0) {
        p.skCds[sIdx] = Math.max(0, p.skCds[sIdx] - dt * towerHasteCdRate);
      }
    }
    const prevTowerGuardT = p.guardT;
    if (p.guardT > 0) {
      p.guardT = Math.max(0, p.guardT - dt);
    } else if (p.guardCd > 0) {
      p.guardCd = Math.max(0, p.guardCd - dt);
    }
    if (prevTowerGuardT > 0 && p.guardT <= 0) {
      ctx.world.fx.cancelGuardBarrier(`g:${pv.vsIdx}`);
    }
    if (p.guardT <= 0 && v.atkMove?.name === '🛡️ ตั้งท่าป้องกัน') {
      v.atkMove = null;
    }
    if (p.guardDeflectT > 0) p.guardDeflectT = Math.max(0, p.guardDeflectT - dt);
    if (p.dodgeT > 0) p.dodgeT = Math.max(0, p.dodgeT - dt);
    pv.guardCd = p.guardCd;
    pv.guardT = p.guardT;
    pv.guardDeflectT = p.guardDeflectT;
    pv.dodgeT = p.dodgeT;
    if (p.shieldT > 0) p.shieldT = Math.max(0, p.shieldT - dt);
    if (p.teamAtkBuffT > 0) p.teamAtkBuffT = Math.max(0, p.teamAtkBuffT - dt);
    if ((p.hasteT || 0) > 0) {
      p.hasteT = Math.max(0, (p.hasteT || 0) - dt);
      if (p.hasteT <= 0) p.hastePct = 0;
    }
    if ((p.regenT || 0) > 0) {
      p.regenT = Math.max(0, (p.regenT || 0) - dt);
      if (p.regenT <= 0) p.regenPerSec = 0;
    }
    if ((p.dodgeBuffT || 0) > 0) {
      p.dodgeBuffT = Math.max(0, (p.dodgeBuffT || 0) - dt);
      if (p.dodgeBuffT <= 0) p.dodgeBuffPct = 0;
    }
    if ((p.stealthT || 0) > 0) {
      p.stealthT = Math.max(0, (p.stealthT || 0) - dt);
    }
    v.stealthT = p.stealthT || 0;
    if ((p.reflectT || 0) > 0) {
      p.reflectT = Math.max(0, (p.reflectT || 0) - dt);
      if (p.reflectT <= 0) p.reflectPct = 0;
    }
    if ((p.berserkImmuneT || 0) > 0) p.berserkImmuneT = Math.max(0, (p.berserkImmuneT || 0) - dt);
    if ((p.turretOverdriveT || 0) > 0) p.turretOverdriveT = Math.max(0, (p.turretOverdriveT || 0) - dt);
    if ((p.hulkFormT || 0) > 0) {
      p.hulkFormT = Math.max(0, (p.hulkFormT || 0) - dt);
      if (p.hulkFormT <= 0) p.hulkScale = 1;
    }
    v.hulkFormT = p.hulkFormT || 0;
    v.hulkScale = p.hulkScale || 1;

    // Phase 1 after landing: walk forward onto the arena before any monster spawns (skip auto-walk if manual)
    if (pv.introPhase === 'walk') {
      pv.waitingRespawn = false;
      const destX = pv.walkToX ?? pv.tx;
      const destZ = pv.walkToZ ?? pv.tz;
      const wdx = destX - pv.x;
      const wdz = destZ - pv.z;
      const wdd = isManualTower ? 0 : Math.hypot(wdx, wdz);
      pv.y += (surfY - pv.y) * Math.min(1, dt * 10);
      v.atkMove = null;
      if (wdd > 0.14) {
        let ux = wdx / wdd;
        let uz = wdz / wdd;
        for (const peer of ctx.towerArenaParties) {
          if (peer === pv) continue;
          const pdx = pv.x - peer.x;
          const pdz = pv.z - peer.z;
          const pd = Math.hypot(pdx, pdz);
          if (pd > 1e-4 && pd < 0.52) {
            const w = ((0.52 - pd) / 0.52) * 0.9;
            ux += (pdx / pd) * w;
            uz += (pdz / pd) * w;
          }
        }
        const ul = Math.hypot(ux, uz) || 1;
        ux /= ul;
        uz /= ul;
        const moveMulWalk = getDiscipleMoveSpeed(d).totalMul;
        const ramp = isManualTower ? 1 : Math.min(1, Math.max(0.38, wdd / 0.45));
        const walkSpd = isManualTower ? getManualWalkSpeed(d) : 2.18 * Math.max(0.88, Math.min(1.42, moveMulWalk)) * ramp;
        const kv = 1 - Math.exp(-10 * dt);
        pv.vx += (ux * walkSpd - pv.vx) * kv;
        pv.vz += (uz * walkSpd - pv.vz) * kv;
        pv.x += pv.vx * dt;
        pv.z += pv.vz * dt;
        const pFromC = Math.hypot(pv.x - cx, pv.z - cz);
        if (pFromC > arenaMaxR) {
          pv.x = cx + ((pv.x - cx) / pFromC) * arenaMaxR;
          pv.z = cz + ((pv.z - cz) / pFromC) * arenaMaxR;
        }
        if (Math.hypot(pv.vx, pv.vz) > 0.08) {
          pv.yaw = Math.atan2(pv.vx, pv.vz);
        } else {
          pv.yaw = Math.atan2(wdx, wdz);
        }
      } else {
        pv.vx = 0;
        pv.vz = 0;
        const walkDirX = (pv.walkToX ?? pv.x) - pv.baseX;
        const walkDirZ = (pv.walkToZ ?? pv.z) - pv.baseZ;
        if (Math.hypot(walkDirX, walkDirZ) > 0.05) {
          pv.yaw = Math.atan2(walkDirX, walkDirZ);
        }
        pv.spawnAnchorX = pv.x;
        pv.spawnAnchorZ = pv.z;

        const avoidGroups = run.enemies.filter((x) => x.hp > 0).map((x) => x.group);
        const fresh = createEternalEnemy(p.duelSlot, p.lv, ctx.nextTowerSpawnSeq(), avoidGroups, {
          duelVsIdx: p.vsIdx,
          matchNearLv: p.lv,
        });
        fresh.atkTimer = Math.max(fresh.atkTimer, 1.55);
        for (let ei = run.enemies.length - 1; ei >= 0; ei--) {
          if (run.enemies[ei].slotIdx === p.duelSlot || run.enemies[ei].duelVsIdx === p.vsIdx) {
            run.enemies.splice(ei, 1);
          }
        }
        run.enemies.push(fresh);
        p.duelEnemyId = fresh.id;

        const sp = getEternalMonsterSpawnPointHelper(ctx.towerArenaParties, ctx.towerArenaEnemies, pv.x, pv.z, pv.yaw, cx, cz, p.duelSlot);
        ctx.spawnEternalEnemyVisual(fresh, true, {
          x: sp.x,
          z: sp.z,
          faceX: pv.x,
          faceZ: pv.z,
          introFadeSec: 0.52,
        });
        pv.tx = sp.x;
        pv.tz = sp.z;
        pv.yaw = Math.atan2(sp.x - pv.x, sp.z - pv.z);
        pv.flankA = Math.atan2(pv.z - sp.z, pv.x - sp.x);
        pv.introPhase = isManualTower ? 'ready' : 'spawn_wait';
        pv.spawnWaitT = isManualTower ? 0 : 0.25;
        pv.entryWaitT = isManualTower ? 0 : 0.25;
        pv.readyT = isManualTower ? 0 : 0.25;

        const evInit = ctx.towerArenaEnemies.find((x) => x.id === fresh.id && !x.despawnMode);
        if (isArenaVisible && !ctx.FAR) {
          ctx.world.fx.eternalMonsterSpawnFx(
            sp.x,
            surfY + 0.02,
            sp.z,
            fresh.colorHex,
            evInit ? evInit.baseScale / 0.37 : 1,
            fresh.isBoss,
            fresh.isElite
          );
          ctx.cb.pop(sp.x, sp.z, `${fresh.icon} ${fresh.name}!`);
        }
        const tierTag = getEternalMatchTierTagHelper(fresh.matchTier);
        ctx.pushTowerLog(
          `⚔️ ${p.name} (Lv.${p.lv}) พบคู่ดวน: ${fresh.icon} ${fresh.name} (Lv.${fresh.lv} · ${tierTag})`,
          'hit'
        );
        ctx.cb.onUiSync();
      }
      rig.guardT = pv.guardT;
      rig.guardDur = pv.guardDur;
      rig.guardCd = pv.guardCd;
      rig.guardCdMax = pv.guardCdMax;
      rig.guardDeflectT = pv.guardDeflectT;
      rig.dodgeT = pv.dodgeT;
      rig.dodgeDur = pv.dodgeDur;
      rig.dodgeDir = pv.dodgeDir;
      rig.swt = pv.swt;
      rig.chargeHold = false;
      syncTowerMemberToDiscipleHelper(ctx, p);
      continue;
    }

    // Resolve strict 1-on-1 duel opponent in this disciple's duelSlot
    let slotEnemy = run.enemies.find((e) => e.id === p.duelEnemyId) || run.enemies.find((e) => e.slotIdx === p.duelSlot);
    if (!slotEnemy) {
      const freeOpp = run.enemies.find(
        (e) => e.hp > 0 && e.duelVsIdx == null && isEternalLevelMatchedHelper(e.lv, p.lv)
      );
      if (freeOpp) {
        freeOpp.duelVsIdx = p.vsIdx;
        p.duelSlot = freeOpp.slotIdx;
        p.duelEnemyId = freeOpp.id;
        slotEnemy = freeOpp;
      }
    }

    const duelAnchorX = pv.spawnAnchorX ?? pv.x;
    const duelAnchorZ = pv.spawnAnchorZ ?? pv.z;

    // Waiting between 1-on-1 rounds while defeated opponent is on respawn cooldown
    if (!slotEnemy || slotEnemy.hp <= 0) {
      pv.waitingRespawn = true;
      pv.chargeHold = false;
      pv.chargeT = 0;
      pv.pendingCharge = false;
      pv.chargeSeq = null;
      pv.chargeStepIdx = 0;
      pv.pendingSkill = null;
      pv.swt = Math.max(0, pv.swt - dt);
      if (p.hp > 0 && p.hp < p.maxHp) {
        p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.015 * dt);
      }
      v.atkMove = {
        name: `⏳ รอคู่ดวนใหม่ (${Math.max(1, Math.ceil(slotEnemy?.respawnT || 1))}วิ)`,
        t: 0.4,
        hv: false,
      };
      // Gentle arena-side pacing near duelAnchor while anticipating next opponent (or free manual control)
      if (isManualTower) {
        const jMag = Math.hypot(mcTower.moveX, mcTower.moveZ);
        const isSwingingWait = pv.swt > 0.01;
        const isSkillCastWait = !!pv.pendingSkill && isSwingingWait;
        const dashActive = !isSkillCastWait && mcTower.dashT > 0;
        const dashU = dashActive
          ? Math.min(1, Math.max(0, 1 - mcTower.dashT / Math.max(0.05, mcTower.dashDur || MANUAL_DASH_DURATION)))
          : 0;
        const dashSpeedMul = dashActive ? evalManualDashSpeedMul(dashU) : 1;
        const swingSlowWait =
          !dashActive && isSwingingWait ? (isSkillCastWait ? MANUAL_SKILL_WALK_MUL : MANUAL_ATTACK_WALK_MUL) : 1;
        const guardSlowWait = !dashActive && pv.guardT > 0 ? MANUAL_GUARD_WALK_MUL : 1;
        const isAirborneWait = mcTower.jumpY > 0.005 || mcTower.jumpT > 0;
        const glideSpeedMul = mcTower.gliding
          ? MANUAL_GLIDE_SPEED_MUL
          : isAirborneWait
          ? MANUAL_AIR_SPEED_MUL
          : 1;
        const walkSpdWait = getManualWalkSpeed(d) * swingSlowWait * guardSlowWait * glideSpeedMul;
        const tgtVx = dashActive
          ? mcTower.dashVx * dashSpeedMul
          : jMag > 0.04
          ? mcTower.moveX * walkSpdWait
          : 0;
        const tgtVz = dashActive
          ? mcTower.dashVz * dashSpeedMul
          : jMag > 0.04
          ? mcTower.moveZ * walkSpdWait
          : 0;
        if (mcTower.crossLeap) {
          pv.vx = 0;
          pv.vz = 0;
        } else {
          if (mcTower.gliding && !dashActive) {
            const baseTwSpd = getManualWalkSpeed(d) * swingSlowWait * guardSlowWait;
            const gOut = { vx: pv.vx, vz: pv.vz, yaw: pv.yaw };
            stepManualGlideVelocity(
              pv.vx,
              pv.vz,
              pv.yaw,
              mcTower.moveX,
              mcTower.moveZ,
              baseTwSpd,
              MANUAL_GLIDE_SPEED_MUL,
              MANUAL_GLIDE_MIN_SPEED_MUL,
              dt,
              mcTower,
              gOut
            );
            pv.vx = gOut.vx;
            pv.vz = gOut.vz;
            pv.yaw = gOut.yaw;
          } else {
            mcTower.glideBank *= Math.exp(-9 * dt);
            const kv = 1 - Math.exp(-(dashActive ? 30 : jMag > 0.04 ? 20 : 24) * dt);
            pv.vx += (tgtVx - pv.vx) * kv;
            pv.vz += (tgtVz - pv.vz) * kv;
            if (jMag > 0.06 || dashActive) {
              pv.yaw = Math.atan2(pv.vx, pv.vz);
            }
          }
          pv.x += pv.vx * dt;
          pv.z += pv.vz * dt;
          if (isAirborneWait) {
            ctx.clampManualFlightBounds(pv, pv);
          } else {
            const pWaitC = Math.hypot(pv.x - cx, pv.z - cz);
            if (pWaitC > 4.8) {
              pv.x = cx + ((pv.x - cx) / pWaitC) * 4.8;
              pv.z = cz + ((pv.z - cz) / pWaitC) * 4.8;
            }
          }
          if (dashActive && isArenaVisible && !ctx.FAR && Math.random() < dt * 16) {
            ctx.world.fx.jumpSideWind(pv.x, (isAirborneWait ? mcTower.worldY : surfY) + 0.08, pv.z, pv.vx, pv.vz, 0x9ef6ff, 0.46);
          }
        }
        if (isAirborneWait) {
          pv.y = mcTower.worldY;
          pv.jumpT = mcTower.jumpT;
          pv.jumpDur = mcTower.jumpDur || MANUAL_JUMP_DURATION;
          pv.jumpH = mcTower.jumpH || MANUAL_JUMP_HEIGHT;
          pv.jumpType = 'leap';
        } else {
          pv.jumpT = 0;
          pv.y += (surfY - pv.y) * Math.min(1, dt * 12);
        }
      } else {
        const rescueTarget = v.rsT && ctx.frTime - v.rsT.k < 0.35 && !d.ko ? v.rsT : null;
        const paceYaw = rescueTarget
          ? Math.atan2(rescueTarget.x - pv.x, rescueTarget.z - pv.z)
          : Math.atan2(cx - duelAnchorX, cz - duelAnchorZ);
        const paceSw = Math.sin(ctx.frTime * 1.15 + pi * 1.9);
        const paceTargetX = rescueTarget
          ? rescueTarget.x
          : duelAnchorX + Math.cos(paceYaw) * (paceSw * 0.32);
        const paceTargetZ = rescueTarget
          ? rescueTarget.z
          : duelAnchorZ - Math.sin(paceYaw) * (paceSw * 0.32);
        const wdx = paceTargetX - pv.x;
        const wdz = paceTargetZ - pv.z;
        const wdd = Math.hypot(wdx, wdz);
        if (wdd > (rescueTarget ? 0.72 : 0.16)) {
          const paceSpd = wdd > 0.65 ? 1.55 : 0.68;
          const kv = 1 - Math.exp(-7 * dt);
          pv.vx += ((wdx / wdd) * paceSpd - pv.vx) * kv;
          pv.vz += ((wdz / wdd) * paceSpd - pv.vz) * kv;
          pv.x += pv.vx * dt;
          pv.z += pv.vz * dt;
          pv.yaw = wdd > 0.65 ? Math.atan2(pv.vx, pv.vz) : paceYaw + Math.sin(ctx.frTime * 1.3 + pi) * 0.25;
        } else {
          const brake = Math.exp(-10 * dt);
          pv.vx *= brake;
          pv.vz *= brake;
          pv.yaw = paceYaw + Math.sin(ctx.frTime * 1.2 + pi * 1.4) * 0.28;
        }
        if (pv.jumpT > 0) {
          pv.jumpT = Math.max(0, pv.jumpT - dt);
          const jU = 1 - pv.jumpT / Math.max(0.1, pv.jumpDur || 0.96);
          const qj = evalQinggongJump(jU, pv.jumpType === 'slam' ? 1.22 : 1.32);
          pv.y = surfY + qj.arc * (pv.jumpH || 0.56);
        } else {
          pv.y += (surfY - pv.y) * Math.min(1, dt * 10);
        }
      }
      rig.guardT = pv.guardT;
      rig.guardDur = pv.guardDur;
      rig.guardCd = pv.guardCd;
      rig.guardCdMax = pv.guardCdMax;
      rig.guardDeflectT = pv.guardDeflectT;
      rig.dodgeT = pv.dodgeT;
      rig.dodgeDur = pv.dodgeDur;
      rig.dodgeDir = pv.dodgeDir;
      rig.swt = pv.swt;
      rig.chargeHold = false;
      syncTowerMemberToDiscipleHelper(ctx, p);
      continue;
    }

    pv.waitingRespawn = false;
    slotEnemy.duelVsIdx = p.vsIdx;
    p.duelEnemyId = slotEnemy.id;
    const primaryEnemy = slotEnemy;
    const targetEv = ctx.towerArenaEnemies.find((x) => x.id === primaryEnemy.id);
    if (!targetEv) {
      const sp = getEternalMonsterSpawnPointHelper(
        ctx.towerArenaParties,
        ctx.towerArenaEnemies,
        pv.x,
        pv.z,
        pv.yaw,
        cx,
        cz,
        p.duelSlot
      );
      ctx.spawnEternalEnemyVisual(primaryEnemy, true, {
        x: sp.x,
        z: sp.z,
        faceX: pv.x,
        faceZ: pv.z,
        introFadeSec: 0.35,
      });
      continue;
    }

    // Phase 2 after monster spawns: brief standoff pause so monster clearly appears before combat starts
    if (pv.introPhase === 'spawn_wait') {
      if (isManualTower) {
        pv.introPhase = 'ready';
        pv.spawnWaitT = 0;
        pv.entryWaitT = 0;
        pv.readyT = 0;
      } else {
      pv.spawnWaitT = Math.max(0, (pv.spawnWaitT || 0) - dt);
      pv.entryWaitT = pv.spawnWaitT;
      pv.readyT = Math.max(pv.readyT, pv.spawnWaitT);
      const brake = Math.exp(-14 * dt);
      pv.vx *= brake;
      pv.vz *= brake;
      if (Math.hypot(pv.vx, pv.vz) < 0.03) {
        pv.vx = 0;
        pv.vz = 0;
      } else {
        pv.x += pv.vx * dt;
        pv.z += pv.vz * dt;
      }
      pv.y += (surfY - pv.y) * Math.min(1, dt * 10);
      pv.tx = targetEv.x;
      pv.tz = targetEv.z;
      pv.yaw = Math.atan2(targetEv.x - pv.x, targetEv.z - pv.z);
      v.atkMove = null;
      if (pv.spawnWaitT <= 0) {
        pv.introPhase = 'ready';
      }
      rig.guardT = pv.guardT;
      rig.guardDur = pv.guardDur;
      rig.guardCd = pv.guardCd;
      rig.guardCdMax = pv.guardCdMax;
      rig.guardDeflectT = pv.guardDeflectT;
      rig.dodgeT = pv.dodgeT;
      rig.dodgeDur = pv.dodgeDur;
      rig.dodgeDir = pv.dodgeDir;
      rig.swt = pv.swt;
      rig.readyT = pv.readyT;
      rig.chargeHold = false;
      syncTowerMemberToDiscipleHelper(ctx, p);
      continue;
      }
    }

    if ((pv.entryWaitT || 0) > 0) {
      pv.entryWaitT = Math.max(0, (pv.entryWaitT || 0) - dt);
      pv.readyT = Math.max(pv.readyT, pv.entryWaitT);
    }

    const towerSkins = ctx.getSkinState();
    const rangeInfoTower = getDiscipleAttackRange(d, towerSkins);
    const wProf = getWeaponCombatProfile(d, towerSkins);
    const animGroup = getWeaponAnimGroup(d);
    const atkSpdRaw = getDiscipleAttackSpeed(d);
    const towerHasteMul = 1 / (1 + ctx.getRuntimeHasteBonus(p.ln, p.hasteT, p.hastePct, p.combatStacks));
    const atkSpd = {
      ...atkSpdRaw,
      animScale: atkSpdRaw.animScale * towerHasteMul,
      intervalScale: atkSpdRaw.intervalScale * towerHasteMul,
    };
    const moveMul = getDiscipleMoveSpeed(d).totalMul;
    const isRanged = wProf.isRanged;
    const baseRange = primaryEnemy.isBoss ? wProf.rangeBoss : wProf.rangeMinion;
    const inEntryStandoff = (pv.entryWaitT || 0) > 0;
    const inComboBurst =
      pv.swt > 0 || pv.readyT > 0 || pv.chargeHold || (!!pv.ch && pv.ci > 0 && pv.ci < pv.ch.length);

    let dd = 0;
    let moving = false;
    if (isManualTower) {
      const towerInHitstop = mcTower.hitstopT > 0 && pv.swt > 0;
      const towerMoveDt = towerInHitstop ? 0 : dt;
      const isSwinging = pv.swt > 0.01;
      const isSkillCast = !!pv.pendingSkill && isSwinging;
      const dashActive = !isSkillCast && mcTower.dashT > 0;
      const dashU = dashActive
        ? Math.min(1, Math.max(0, 1 - mcTower.dashT / Math.max(0.05, mcTower.dashDur || MANUAL_DASH_DURATION)))
        : 0;
      const dashSpeedMul = dashActive ? evalManualDashSpeedMul(dashU) : 1;
      const swingSlow = !dashActive && isSwinging ? (isSkillCast ? MANUAL_SKILL_WALK_MUL : MANUAL_ATTACK_WALK_MUL) : 1;
      const guardSlow = !dashActive && pv.guardT > 0 ? MANUAL_GUARD_WALK_MUL : 1;
      const isAirborne = mcTower.jumpY > 0.005 || mcTower.jumpT > 0;
      const glideSpeedMul = mcTower.gliding
        ? MANUAL_GLIDE_SPEED_MUL
        : isAirborne
        ? MANUAL_AIR_SPEED_MUL
        : 1;
      const walkSpd = getManualWalkSpeed(d) * (isSwinging ? 1 : swingSlow) * guardSlow * glideSpeedMul;
      if (mcTower.crossLeap) {
        pv.vx = 0;
        pv.vz = 0;
        mcTower.turnLagT = 0;
      } else {
        if (mcTower.gliding && !dashActive) {
          mcTower.turnLagT = 0;
          const baseTwSpd = getManualWalkSpeed(d) * swingSlow * guardSlow;
          const gOut = { vx: pv.vx, vz: pv.vz, yaw: pv.yaw };
          stepManualGlideVelocity(
            pv.vx,
            pv.vz,
            pv.yaw,
            mcTower.moveX,
            mcTower.moveZ,
            baseTwSpd,
            MANUAL_GLIDE_SPEED_MUL,
            MANUAL_GLIDE_MIN_SPEED_MUL,
            towerMoveDt,
            mcTower,
            gOut
          );
          pv.vx = gOut.vx;
          pv.vz = gOut.vz;
        } else if (dashActive) {
          mcTower.turnLagT = 0;
          mcTower.glideBank *= Math.exp(-9 * towerMoveDt);
          const kvDash = 1 - Math.exp(-34 * towerMoveDt);
          const tgtVx = mcTower.dashVx * dashSpeedMul;
          const tgtVz = mcTower.dashVz * dashSpeedMul;
          pv.vx += (tgtVx - pv.vx) * kvDash;
          pv.vz += (tgtVz - pv.vz) * kvDash;
        } else {
          mcTower.glideBank *= Math.exp(-9 * towerMoveDt);
          const combatPhaseNow = isSwinging ? mcTower.combatPhase : 'idle';
          const inActiveLunge = isSwinging && combatPhaseNow === 'active';
          const isCombatLocked = isSwinging && combatPhaseNow !== 'active';
          const moved = stepWeightedIsometricMovement({
            vx: pv.vx,
            vz: pv.vz,
            inputX: inActiveLunge ? 0 : mcTower.moveX,
            inputZ: inActiveLunge ? 0 : mcTower.moveZ,
            maxSpeed: walkSpd,
            isAirborne,
            isCombatLocked,
            turnLagT: mcTower.turnLagT,
            dt: towerMoveDt,
          });
          pv.vx = moved.vx;
          pv.vz = moved.vz;
          mcTower.turnLagT = moved.turnLagT;
        }
        if (!towerInHitstop) {
          pv.x += pv.vx * towerMoveDt;
          pv.z += pv.vz * towerMoveDt;
          if (dashActive && isArenaVisible && !ctx.FAR && Math.random() < towerMoveDt * 16) {
            ctx.world.fx.jumpSideWind(pv.x, (isAirborne ? mcTower.worldY : surfY) + 0.08, pv.z, pv.vx, pv.vz, 0x9ef6ff, 0.46);
          }
        }
        if (!isAirborne || mcTower.jumpY <= 0.65) {
          const edx = pv.x - targetEv.x;
          const edz = pv.z - targetEv.z;
          const edist = Math.hypot(edx, edz);
          const minC = Math.min(0.95, wProf.comfortDist * 0.85);
          if (edist > 1e-4 && edist < minC) {
            pv.x = targetEv.x + (edx / edist) * minC;
            pv.z = targetEv.z + (edz / edist) * minC;
          }
        }
        if (isAirborne) {
          ctx.clampManualFlightBounds(pv, pv);
        } else {
          const pFromC = Math.hypot(pv.x - cx, pv.z - cz);
          if (pFromC > 4.8) {
            pv.x = cx + ((pv.x - cx) / pFromC) * 4.8;
            pv.z = cz + ((pv.z - cz) / pFromC) * 4.8;
          }
        }
      }
      if (isAirborne) {
        pv.y = mcTower.worldY;
        pv.jumpT = mcTower.jumpT;
        pv.jumpDur = mcTower.jumpDur || MANUAL_JUMP_DURATION;
        pv.jumpH = mcTower.jumpH || MANUAL_JUMP_HEIGHT;
        pv.jumpType = 'leap';
      } else {
        pv.jumpT = 0;
        pv.y += (surfY - pv.y) * Math.min(1, dt * 12);
      }
      moving = Math.hypot(pv.vx, pv.vz) > 0.06;
      dd = Math.hypot(targetEv.x - pv.x, targetEv.z - pv.z);
    } else {
      pv.strafeT -= dt;
      if (pv.strafeT <= 0) {
        pv.strafeDir = -(pv.strafeDir || 1);
        pv.strafeT = rnd(2.2, 3.8);
      }
      const holdFooting = pv.swt > 0 || pv.chargeHold || p.guardT > 0 || inEntryStandoff;
      const orbitSpd =
        holdFooting
          ? 0
          : (pv.jumpT > 0 ? 0.46 : !inComboBurst ? (isRanged ? 0.3 : 0.22) : 0.14) *
            moveMul;
      pv.flankA += dt * orbitSpd * pv.strafeDir;

      if (pv.jumpT <= 0) {
        pv.jumpCd -= dt;
        const enemyClose = Math.hypot(pv.x - targetEv.x, pv.z - targetEv.z) < Math.min(1.15, wProf.comfortDist * 0.85);
        if (!inEntryStandoff && pv.jumpCd <= 0 && !pv.chargeHold && pv.swt <= 0 && pv.readyT <= 0 && (enemyClose || !inComboBurst)) {
          pv.jumpCd = p.ln === 0 || p.ln === 4 || p.ln === 8 || p.ln === 10 || p.ln === 11 ? rnd(4.0, 6.5) : rnd(5.2, 8.2);
          pv.strafeDir = -(pv.strafeDir || 1);
          pv.flankA += pv.strafeDir * rnd(0.35, 0.62);
          pv.jumpDur = rnd(0.82, 1.06) / Math.max(0.85, Math.min(1.32, moveMul));
          pv.jumpT = pv.jumpDur;
          pv.jumpH = isRanged ? rnd(0.45, 0.6) : rnd(0.48, 0.68);
          pv.jumpType = isRanged ? 'dodge' : 'leap';
          if (isArenaVisible) {
            ctx.world.fx.jumpWind(pv.x, surfY + 0.04, pv.z, 0xe4f7ff, 0.48, 'takeoff');
            ctx.cb.sfx('jump', pv.x, pv.z, { vol: 0.55 });
          }
        }
      }

      const radPulse = !holdFooting ? Math.sin(ctx.frTime * 1.15 + pi * 1.8) * (isRanged ? 0.1 : 0.07) : 0;
      const combatR = Math.max(primaryEnemy.isBoss ? 0.9 : 0.62, Math.min(arenaMaxR - 0.32, baseRange + radPulse));
      let gx = targetEv.x + Math.cos(pv.flankA) * combatR;
      let gz = targetEv.z + Math.sin(pv.flankA) * combatR;

      // Keep each 1-on-1 duel anchored around the spot where this disciple walked in
      const anchorDist = Math.hypot(gx - duelAnchorX, gz - duelAnchorZ);
      if (anchorDist > 1.25) {
        const pull = Math.min(0.42, (anchorDist - 1.25) * 0.42);
        gx = lerp(gx, duelAnchorX, pull);
        gz = lerp(gz, duelAnchorZ, pull);
      }

      for (const evC of ctx.towerArenaEnemies) {
        const ed = run.enemies.find((x) => x.id === evC.id);
        if (!ed || ed.hp <= 0) continue;
        const edx = pv.x - evC.x;
        const edz = pv.z - evC.z;
        const edist = Math.hypot(edx, edz);
        const minC = Math.min(1.1, wProf.comfortDist);
        if (edist > 1e-4 && edist < minC) {
          const push = (minC - edist) * 1.05;
          gx += (edx / edist) * push;
          gz += (edz / edist) * push;
        }
      }

      const gFromC = Math.hypot(gx - cx, gz - cz);
      if (gFromC > arenaMaxR) {
        gx = cx + ((gx - cx) / gFromC) * arenaMaxR;
        gz = cz + ((gz - cz) / gFromC) * arenaMaxR;
      }

      const dx = gx - pv.x;
      const dz = gz - pv.z;
      dd = Math.hypot(dx, dz);
      const wasMoving = Math.hypot(pv.vx, pv.vz) > 0.14;
      moving =
        !inEntryStandoff &&
        (holdFooting && pv.jumpT <= 0 ? dd > 0.72 : dd > (wasMoving ? 0.14 : 0.32));
      if (moving) {
        let ux = dx / dd;
        let uz = dz / dd;
        for (const peer of ctx.towerArenaParties) {
          if (peer === pv) continue;
          const pdx = pv.x - peer.x;
          const pdz = pv.z - peer.z;
          const pd = Math.hypot(pdx, pdz);
          if (pd > 1e-4 && pd < 0.45) {
            const w = ((0.45 - pd) / 0.45) * 0.95;
            ux += (pdx / pd) * w;
            uz += (pdz / pd) * w;
          }
        }
        const ul = Math.hypot(ux, uz) || 1;
        ux /= ul;
        uz /= ul;
        const approachRamp = pv.jumpT > 0 ? 1 : Math.min(1, Math.max(0.28, dd / 0.65));
        const spd = (pv.jumpT > 0 ? 2.35 : 1.98) * Math.max(0.85, Math.min(1.45, moveMul)) * approachRamp;
        const kv = 1 - Math.exp(-10 * dt);
        pv.vx += (ux * spd - pv.vx) * kv;
        pv.vz += (uz * spd - pv.vz) * kv;
        pv.x += pv.vx * dt;
        pv.z += pv.vz * dt;
      } else {
        const dec = Math.exp(-12 * dt);
        pv.vx *= dec;
        pv.vz *= dec;
        if (Math.hypot(pv.vx, pv.vz) < 0.02) {
          pv.vx = 0;
          pv.vz = 0;
        } else {
          pv.x += pv.vx * dt;
          pv.z += pv.vz * dt;
        }
      }

      const pFromC = Math.hypot(pv.x - cx, pv.z - cz);
      if (pFromC > arenaMaxR) {
        pv.x = cx + ((pv.x - cx) / pFromC) * arenaMaxR;
        pv.z = cz + ((pv.z - cz) / pFromC) * arenaMaxR;
      }

      if (pv.jumpT > 0) {
        pv.jumpT = Math.max(0, pv.jumpT - dt);
        const jU = 1 - pv.jumpT / Math.max(0.1, pv.jumpDur || 0.96);
        const qj = evalQinggongJump(jU, pv.jumpType === 'slam' ? 1.22 : 1.32);
        pv.y = surfY + qj.arc * (pv.jumpH || 0.56);
        if (pv.jumpT <= 0) {
          pv.landT = 0.34;
          if (isArenaVisible) ctx.world.fx.jumpWind(pv.x, surfY + 0.03, pv.z, 0xe8f7ff, 0.46, 'land');
        }
      } else {
        pv.y += (surfY - pv.y) * Math.min(1, dt * 10);
      }
    }

    const aimYaw = Math.atan2(targetEv.x - pv.x, targetEv.z - pv.z);
    const distToEnemy = Math.hypot(targetEv.x - pv.x, targetEv.z - pv.z);
    const towerOrbitReach = Math.min(arenaMaxR - 0.1, baseRange);
    const inStrikeReach = isManualTower || !moving || distToEnemy <= towerOrbitReach + 0.78;
    const towerAimAssistMax = Math.max(rangeInfoTower.chargedRange + 0.65, 2.5);
    pv.tx = targetEv.x;
    pv.tz = targetEv.z;
    if (isManualTower) {
      if (mcTower.dashT > 0 && Math.hypot(pv.vx, pv.vz) > 0.1) {
        pv.yaw = Math.atan2(pv.vx, pv.vz);
      } else if (pv.swt > 0.01) {
        pv.yaw = mcTower.aimYaw ?? pv.yaw;
      } else if (Math.hypot(mcTower.moveX, mcTower.moveZ) > 0.06) {
        pv.yaw = Math.atan2(mcTower.moveX, mcTower.moveZ);
      }
    } else {
      pv.yaw = moving && dd > 1.25 && !inStrikeReach && pv.swt <= 0 && Math.hypot(pv.vx, pv.vz) > 0.25 ? Math.atan2(pv.vx, pv.vz) : aimYaw;
    }

    if (!isManualTower && pv.lastTargetId !== primaryEnemy.id && !inStrikeReach) {
      pv.needReady = 1;
      pv.ch = undefined;
      pv.ci = 0;
      pv.comboPause = 0;
      if (pv.swt <= 0 && (pv.chargeHold || pv.chargeSeq)) {
        pv.chargeHold = false;
        pv.chargeT = 0;
        pv.chargeDur = 0;
        pv.chargeFxCd = 0;
        pv.chargeSeq = null;
        pv.chargeStepIdx = 0;
        pv.pendingCharge = false;
        ctx.world.fx.cancelUltimateAura(`u:${pv.vsIdx}`);
        if (v.atkMove?.isCharging) v.atkMove = null;
      }
    }
    pv.lastTargetId = primaryEnemy.id;

    const towerHeroDt = isManualTower && mcTower.hitstopT > 0 && pv.swt > 0 ? 0 : dt;
    pv.swt = Math.max(0, pv.swt - towerHeroDt);
    if (isManualTower && pv.swt <= 0 && !pv.chargeSeq) {
      mcTower.combatPhase = 'idle';
      mcTower.lateRecoveryCancel = false;
      pv.phaseSpec = null;
      pv.lungeDone = false;
    }
    const towerBrainEnv: CombatBrainEnv = {
      fx: ctx.world.fx,
      sfx: (key, x, z, opts) => ctx.cb.sfx(key, x, z, opts),
      pop: (x, z, text) => ctx.cb.pop(x, z, text),
      visible: isArenaVisible,
      far: Boolean(ctx.FAR),
    };
    pv.wFxColor = rig.wFxColor;
    pv.sectCombatHoldT = rig.sectCombatHoldT;
    pv.guardT = p.guardT;
    pv.guardDur = p.guardDur;
    pv.guardCd = p.guardCd;
    pv.guardCdMax = p.guardCdMax;

    if (isManualTower) {
      if (primaryEnemy.hp > 0) {
        ctx.addCombatTime(d, dt);
      }
      pv.needReady = 0;
      stepManualCombatBrain({
        dt,
        actor: pv,
        v,
        d,
        mc: mcTower,
        vsIdx: pv.vsIdx,
        posX: pv.x,
        surfaceY: surfY,
        posZ: pv.z,
        yaw: rig.grp.rotation.y,
        aimTargetYaw: distToEnemy <= towerAimAssistMax ? aimYaw : pv.yaw,
        wProf,
        atkSpd,
        defProf: ctx.getDiscipleDefenseProfile(d),
        skCds: p.skCds,
        env: towerBrainEnv,
        isAirborne: mcTower.jumpY > 0.005 || mcTower.jumpT > 0,
        allowJumpHop: false,
        allowGuardPulse: false,
        syncGuardTargets: [p],
        onChargeConsumed: () => {
          p.chargeCur = 0;
        },
      });
    } else if (inStrikeReach) {
      if (!inEntryStandoff && primaryEnemy.hp > 0) {
        ctx.addCombatTime(d, dt);
      }
      if (pv.needReady) {
        pv.readyT = rnd(0.08, 0.16);
        pv.needReady = 0;
      }
      const defProfTower = ctx.getDiscipleDefenseProfile(d);
      const pHpPctTower = p.maxHp > 0 ? p.hp / p.maxHp : 1;
      const enemyThreat = run.enemies.some((en) => {
        if (en.hp <= 0 || (en.stunT || 0) > 0 || !en.pendingAtk || en.pendingAtk.targetVsIdx !== p.vsIdx) {
          return false;
        }
        const worthGuard =
          en.pendingAtk.spec.isHeavy ||
          (en.isBoss ? pHpPctTower < 0.72 : pHpPctTower < 0.6);
        if (!worthGuard) return false;
        const enVis = ctx.towerArenaEnemies.find((x) => x.id === en.id);
        if (!enVis) return false;
        return Math.hypot(enVis.x - pv.x, enVis.z - pv.z) <= (en.pendingAtk.spec.range || 1.7) + 0.5;
      });
      stepAiCombatBrain({
        dt,
        actor: pv,
        v,
        d,
        vsIdx: pv.vsIdx,
        posX: pv.x,
        surfaceY: surfY,
        posZ: pv.z,
        yaw: rig.grp.rotation.y,
        aimTargetYaw: pv.yaw,
        wProf,
        atkSpd,
        defProf: defProfTower,
        chargeHoldDuration: ctx.getChargeHoldDuration(d) * COMBAT_BRAIN_TUNING.AI_CHARGE_HOLD_MUL,
        facingTarget: true,
        threatWindup: enemyThreat,
        allowGuard: !inEntryStandoff,
        allowJumpHop: true,
        env: towerBrainEnv,
        syncGuardTargets: [p],
        pickReadySkill: () => {
          const activeSkill = ctx.pickReadySkill(p.skCds, p.lv, p.ln, atkSpd.skillCdScale, true, {
            selfHpPct: p.maxHp > 0 ? p.hp / p.maxHp : 1,
            minTeamHpPct: p.maxHp > 0 ? p.hp / p.maxHp : 1,
            hasTeamAtkBuff: p.teamAtkBuffT > 0,
            hasSelfShield: p.shieldT > 0,
            hasBoss: Boolean(primaryEnemy.isBoss || primaryEnemy.isElite),
            enemyCount: 1,
            targetHpPct: primaryEnemy.maxHp > 0 ? primaryEnemy.hp / primaryEnemy.maxHp : 1,
          });
          return activeSkill ? { skill: activeSkill, slotIdx: -1 } : null;
        },
        onChargeChannelTick: (pChg) => {
          ctx.emitChargeChannelFx(d, rig, pv.x, pv.y, pv.z, pChg, true);
        },
        onChargeConsumed: () => {
          p.chargeCur = 0;
        },
      });
    } else {
      if ((pv.readyT || 0) > 0) pv.readyT = Math.max(0, (pv.readyT || 0) - dt);
      if ((pv.comboPause || 0) > 0) pv.comboPause = Math.max(0, (pv.comboPause || 0) - dt);
      if ((pv.cd || 0) > 0) pv.cd = Math.max(0, (pv.cd || 0) - dt);
      if (pv.swt <= 0 && distToEnemy > towerOrbitReach + 0.95 && (pv.chargeHold || pv.chargeSeq)) {
        pv.chargeHold = false;
        pv.chargeT = 0;
        pv.chargeDur = 0;
        pv.chargeFxCd = 0;
        pv.chargeSeq = null;
        pv.chargeStepIdx = 0;
        pv.pendingCharge = false;
        ctx.world.fx.cancelUltimateAura(`u:${pv.vsIdx}`);
        if (v.atkMove?.isCharging) v.atkMove = null;
      }
    }
    rig.sectCombatHoldT = pv.sectCombatHoldT ?? rig.sectCombatHoldT;

    p.atkTimer = Math.max(0, pv.comboPause || pv.cd || pv.swt);
    if (pv.swt > 0) {
      const pp = 1 - pv.swt / Math.max(0.08, pv.swD);
      const pvChargeStep = pv.pendingCharge && pv.chargeSeq ? pv.chargeSeq[pv.chargeStepIdx ?? 0] : undefined;
      const pvActiveChoreo = pvChargeStep ? pvChargeStep.choreo : wProf.specialAttack.choreo;
      const hitAt =
        (isManualTower ? pv.phaseSpec?.hitAt : undefined) ??
        hitPeakOf(
          pv.combo,
          animGroup,
          d.ln,
          pv.pendingSkill?.slot,
          !!pv.pendingCharge,
          pvActiveChoreo
        );
      const activeEndAt = pv.phaseSpec?.activeEndAt ?? Math.min(0.9, hitAt + 0.16);
      if (isManualTower) {
        const phaseNow = evalCombatPhaseFromProgress(pp, hitAt, activeEndAt);
        mcTower.combatPhase = phaseNow;
        mcTower.lateRecoveryCancel =
          phaseNow === 'recovery' &&
          (pp - activeEndAt) / Math.max(0.01, 1 - activeEndAt) >= COMBAT_PHYSICS_CONFIG.LATE_RECOVERY_DASH_CANCEL_FRAC;
        if (phaseNow === 'active' && !pv.lungeDone) {
          pv.lungeDone = true;
          const yawLunge = mcTower.aimYaw ?? pv.yaw;
          const inAirTower = mcTower.jumpY > 0.005 || mcTower.jumpT > 0;
          const lungeSpd = (pv.phaseSpec?.lungeSpeed ?? 2.35) * (inAirTower ? 0.55 : 1);
          pv.vx = Math.sin(yawLunge) * lungeSpd;
          pv.vz = Math.cos(yawLunge) * lungeSpd;
        }
      }
      if (pp >= hitAt && !pv.drawn) {
        pv.drawn = 1;
        const catPerk = getWeaponCategoryPerk(getDiscipleWeaponCategory(d));
        const activeSkill = pv.pendingSkill || null;
        const isChargeFinisher = !!(pv.pendingCharge && (!pv.chargeSeq || (pv.chargeStepIdx ?? 0) >= pv.chargeSeq.length - 1));
        const chargedSpec = pv.pendingCharge ? { ...wProf.specialAttack, choreo: pvActiveChoreo } : null;
        if (pv.pendingCharge) {
          if (!pv.chargeSeq) {
            pv.chg = 0;
            pv.pendingCharge = false;
          }
        } else if (!activeSkill) {
          pv.chg = Math.min(atkSpd.chargeStacks, pv.chg + 1);
          if (isManualTower && pv.chg >= atkSpd.chargeStacks && isArenaVisible && !ctx.FAR) {
            ctx.cb.sfx('charge_ready', pv.x, pv.z, { vol: 0.56, pitch: 1.24 });
            ctx.cb.pop(pv.x, pv.z, `🔮 สแตกครบ (${pv.chg}/${atkSpd.chargeStacks})`);
          }
        }
        p.chargeCur = pv.chg;

        if (!activeSkill && !chargedSpec) {
          const towerSelfHeal = (wProf.selfHealPct || 0) + (wProf.teamHealPct || 0) + catPerk.teamHealOnHitPct + (p.ln === 5 ? 0.035 : 0);
          if (towerSelfHeal > 0) {
            const actual = Math.min(Math.max(0, p.maxHp - p.hp), p.maxHp * towerSelfHeal * catPerk.healMul);
            p.hp += actual;
            p.healDone += actual;
            if (actual > 0) ctx.addCombatHeal(d, actual);
          }
        }

        const utilSrc = activeSkill || (isChargeFinisher ? chargedSpec : null);
        if (utilSrc) {
          if (utilSrc.selfHealPct) {
            const heal = p.maxHp * utilSrc.selfHealPct * catPerk.healMul;
            const actual = Math.min(Math.max(0, p.maxHp - p.hp), heal);
            p.hp += actual;
            p.healDone += actual;
            if (actual > 0) ctx.addCombatHeal(d, actual);
          }
          if (utilSrc.teamHealPct) {
            const gain = p.maxHp * utilSrc.teamHealPct * catPerk.healMul;
            const actual = Math.min(Math.max(0, p.maxHp - p.hp), gain);
            p.hp += actual;
            p.healDone += actual;
            if (actual > 0) ctx.addCombatHeal(d, actual);
            if (actual >= 1) {
              ctx.pushTowerLog(`💚 ${p.name} ฟื้นฟูตนเอง +${Math.round(actual).toLocaleString('en')}`, 'heal');
            }
          }
          if (utilSrc.shieldSec) p.shieldT = Math.max(p.shieldT, utilSrc.shieldSec);
          if (utilSrc.teamAtkBuffSec) p.teamAtkBuffT = Math.max(p.teamAtkBuffT, utilSrc.teamAtkBuffSec);
          if (activeSkill) {
            if (activeSkill.regenPct && activeSkill.regenSec) {
              p.regenT = Math.max(p.regenT || 0, activeSkill.regenSec);
              p.regenPerSec = Math.max(p.regenPerSec || 0, p.maxHp * activeSkill.regenPct * catPerk.healMul);
            }
            if (activeSkill.blinkBehind) {
              const duelEv = p.duelEnemyId
                ? ctx.towerArenaEnemies.find((x) => x.id === p.duelEnemyId)
                : ctx.towerArenaEnemies[p.duelSlot];
              if (duelEv) {
                const fromX = pv.x;
                const fromZ = pv.z;
                const bp = computeBlinkBehindPos(fromX, fromZ, duelEv.x, duelEv.z, 0.92);
                const rx = bp.x - cx;
                const rz = bp.z - cz;
                const rr = Math.hypot(rx, rz);
                const maxR = 2.75;
                pv.x = rr > maxR ? cx + (rx / rr) * maxR : bp.x;
                pv.z = rr > maxR ? cz + (rz / rr) * maxR : bp.z;
                pv.yaw = bp.yaw;
                if (isArenaVisible && !ctx.FAR) {
                  ctx.world.fx.wave(fromX, fromZ, 0x7c3aed, 0.8, surfY + 0.08);
                  ctx.world.fx.burst(fromX, surfY + 0.42, fromZ, 0x3b0764, 6, 1.2, 0.075);
                  ctx.world.fx.wave(pv.x, pv.z, 0xc084fc, 0.85, surfY + 0.08);
                  ctx.world.fx.burst(pv.x, surfY + 0.42, pv.z, 0xa855f7, 6, 1.2, 0.07);
                  ctx.cb.sfx('warp', pv.x, pv.z, { vol: 0.46, pitch: 1.38 });
                }
                if (isArenaVisible) ctx.cb.pop(pv.x, pv.z, '🌑 วาปเงา!');
              }
            }
            if (activeSkill.dodgeBonusPct && activeSkill.dodgeBonusSec) {
              p.dodgeBuffT = Math.max(p.dodgeBuffT || 0, activeSkill.dodgeBonusSec);
              p.dodgeBuffPct = Math.max(p.dodgeBuffPct || 0, activeSkill.dodgeBonusPct);
            }
            if (activeSkill.stealthSec) {
              p.stealthT = Math.max(p.stealthT || 0, activeSkill.stealthSec);
              v.stealthT = p.stealthT;
              if (isArenaVisible && !ctx.FAR) {
                ctx.world.fx.burst(pv.x, surfY + 0.45, pv.z, 0x4c1d95, 7, 1.2, 0.08);
              }
              if (isArenaVisible) ctx.cb.pop(pv.x, pv.z, `👻 เร้นเงาหายตัว ${activeSkill.stealthSec.toFixed(1)} วิ`);
            }
            if (activeSkill.reflectPct && activeSkill.reflectSec) {
              p.reflectT = Math.max(p.reflectT || 0, activeSkill.reflectSec);
              p.reflectPct = Math.max(p.reflectPct || 0, activeSkill.reflectPct);
            }
            if (activeSkill.dashThrough) {
              const duelEv = p.duelEnemyId
                ? ctx.towerArenaEnemies.find((x) => x.id === p.duelEnemyId)
                : ctx.towerArenaEnemies[p.duelSlot];
              if (duelEv) {
                const fromX = pv.x;
                const fromZ = pv.z;
                const dp = computeDashThroughPos(fromX, fromZ, duelEv.x, duelEv.z, 1.45);
                const rx = dp.x - cx;
                const rz = dp.z - cz;
                const rr = Math.hypot(rx, rz);
                const maxR = 2.75;
                pv.x = rr > maxR ? cx + (rx / rr) * maxR : dp.x;
                pv.z = rr > maxR ? cz + (rz / rr) * maxR : dp.z;
                pv.yaw = dp.yaw;
                const lineDmg = Math.max(1, (p.skillPower ?? ctx.getSkillPowerStat(d)) * 0.65 * (p.teamAtkBuffT > 0 ? 1.28 : 1) * ctx.bfm(d));
                for (const evT of ctx.towerArenaEnemies) {
                  const enT = run.enemies.find((x) => x.id === evT.id && x.hp > 0);
                  if (!enT) continue;
                  if (pointToSegmentDistSq(evT.x, evT.z, fromX, fromZ, pv.x, pv.z) <= 0.85 * 0.85) {
                    const actualL = Math.min(enT.hp, lineDmg);
                    enT.hp = Math.max(0, enT.hp - actualL);
                    enT.lastCombatT = ctx.frTime;
                    p.dmgDealt += actualL;
                    ctx.addCombatDmg(d, actualL);
                    if (enT.hp <= 0) {
                      evT.despawnMode = 'slain';
                      evT.despawnT = 0;
                      evT.despawnDur = enT.isBoss ? 0.72 : enT.isElite ? 0.58 : 0.5;
                      evT.slainFxCol = 0x38bdf8;
                      evT.slainYaw = dp.yaw;
                      evT.slainFxFired = isArenaVisible && !ctx.FAR;
                      handleTowerEnemyDefeatedHelper(ctx, enT, p);
                    }
                  }
                }
                if (isArenaVisible && !ctx.FAR) {
                  ctx.world.fx.lightningDashStreak(fromX, fromZ, pv.x, pv.z, surfY, 0x38bdf8);
                  ctx.cb.sfx('warp', pv.x, pv.z, { vol: 0.45, pitch: 1.58 });
                }
                if (isArenaVisible) ctx.cb.pop(pv.x, pv.z, '⚡ พุ่งทวนทะลวง!');
              }
            }
            if (activeSkill.zoneKind && activeSkill.zoneSec && ctx.activeGroundZones) {
              const duelEv = p.duelEnemyId
                ? ctx.towerArenaEnemies.find((x) => x.id === p.duelEnemyId)
                : ctx.towerArenaEnemies[p.duelSlot];
              const zx =
                activeSkill.zoneKind === 'seal_bell' || activeSkill.zoneKind === 'herb_mist'
                  ? pv.x
                  : duelEv
                  ? duelEv.x
                  : pv.x;
              const zz =
                activeSkill.zoneKind === 'seal_bell' || activeSkill.zoneKind === 'herb_mist'
                  ? pv.z
                  : duelEv
                  ? duelEv.z
                  : pv.z;
              const zr = Math.min(
                2.6,
                activeSkill.zoneRadius || (activeSkill.zoneKind === 'seal_bell' || activeSkill.zoneKind === 'herb_mist' ? 2.2 : 1.75)
              );
              const zId = `tower:${activeSkill.zoneKind}:${p.vsIdx}`;
              upsertGroundZone(ctx.activeGroundZones, {
                id: zId,
                kind: activeSkill.zoneKind,
                islandKey: 'tower',
                ownerVsIdx: p.vsIdx,
                x: zx,
                y: surfY,
                z: zz,
                radius: zr,
                rem: activeSkill.zoneSec,
                tickCd: 0.4,
                power: Math.max(1, (p.skillPower ?? ctx.getSkillPowerStat(d)) * 0.4 * (p.teamAtkBuffT > 0 ? 1.28 : 1)),
              });
              if (isArenaVisible && !ctx.FAR) {
                ctx.world.fx.spawnGroundZone(zId, activeSkill.zoneKind, zx, surfY, zz, zr, activeSkill.zoneSec);
              }
              if (isArenaVisible) {
                ctx.cb.pop(
                  zx,
                  zz,
                  activeSkill.zoneKind === 'fire_pool'
                    ? '🔥 บ่อเพลิง!'
                    : activeSkill.zoneKind === 'storm_field'
                    ? '⚡ วงพายุสายฟ้า!'
                    : activeSkill.zoneKind === 'herb_mist'
                    ? '🌸 หมอกโอสถหยก!'
                    : '🔔 โดมระฆังทอง!'
                );
              }
            }
            if (activeSkill.summonKind && activeSkill.summonSec && ctx.activeCompanions) {
              const sx =
                activeSkill.summonKind === 'swords'
                  ? pv.x
                  : pv.x + (activeSkill.summonKind === 'turret' ? 0.72 : -0.68);
              const sz = activeSkill.summonKind === 'swords' ? pv.z : pv.z + 0.48;
              const cId = `tower-c:${activeSkill.summonKind}:${p.vsIdx}`;
              upsertCompanion(ctx.activeCompanions, {
                id: cId,
                kind: activeSkill.summonKind,
                islandKey: 'tower',
                ownerVsIdx: p.vsIdx,
                x: sx,
                y: surfY,
                z: sz,
                rem: activeSkill.summonSec,
                fireCd: 0.5,
                power: Math.max(1, (p.skillPower ?? ctx.getSkillPowerStat(d)) * 0.45 * (p.teamAtkBuffT > 0 ? 1.28 : 1) * ctx.bfm(d)),
              });
              if (isArenaVisible && !ctx.FAR) {
                ctx.world.fx.spawnCompanionUnit(cId, activeSkill.summonKind, sx, surfY, sz, activeSkill.summonSec);
              }
              if (isArenaVisible) {
                ctx.cb.pop(
                  sx,
                  sz,
                  activeSkill.summonKind === 'turret'
                    ? '⚙️ ป้อมกล!'
                    : activeSkill.summonKind === 'swords'
                    ? '🗡️ กระบี่บิน!'
                    : '🤖 โดรนซ่อม!'
                );
              }
            }
            if (activeSkill.tauntPull) {
              for (const evT of ctx.towerArenaEnemies) {
                const dx = pv.x - evT.x;
                const dz = pv.z - evT.z;
                const dd = Math.hypot(dx, dz);
                if (dd > 1.1 && dd <= 4.2) {
                  const pull = Math.min(dd - 0.95, 1.35);
                  evT.x += (dx / dd) * pull;
                  evT.z += (dz / dd) * pull;
                }
              }
              if (isArenaVisible && !ctx.FAR) {
                ctx.world.fx.wave(pv.x, pv.z, 0xfbbf24, 2.25, surfY + 0.12);
                ctx.world.fx.burst(pv.x, surfY + 0.52, pv.z, 0xfde047, 7, 1.5, 0.07);
              }
              if (isArenaVisible) ctx.cb.pop(pv.x, pv.z, '🛡️ ดึงดูดยั่วยุ!');
            }
            if (activeSkill.backstepBarrage) {
              const duelEv = p.duelEnemyId
                ? ctx.towerArenaEnemies.find((x) => x.id === p.duelEnemyId)
                : ctx.towerArenaEnemies[p.duelSlot];
              if (duelEv) {
                const fromX = pv.x;
                const fromZ = pv.z;
                const bp = computeBackstepPos(fromX, fromZ, duelEv.x, duelEv.z, 1.1);
                const rx = bp.x - cx;
                const rz = bp.z - cz;
                const rr = Math.hypot(rx, rz);
                const maxR = 2.75;
                pv.x = rr > maxR ? cx + (rx / rr) * maxR : bp.x;
                pv.z = rr > maxR ? cz + (rz / rr) * maxR : bp.z;
                pv.yaw = bp.yaw;
                if (isArenaVisible && !ctx.FAR) {
                  ctx.world.fx.burst(fromX, surfY + 0.35, fromZ, 0xf59e0b, 6, 1.45, 0.065);
                  ctx.world.fx.wave(fromX, fromZ, 0xfb923c, 0.78, surfY + 0.08);
                }
                if (isArenaVisible) ctx.cb.pop(pv.x, pv.z, '🔫 ถอยฉากยิงรัว!');
              }
            }
            if (activeSkill.counterShockwave) {
              for (const evK of ctx.towerArenaEnemies) {
                const dx = evK.x - pv.x;
                const dz = evK.z - pv.z;
                const dd = Math.hypot(dx, dz);
                if (dd > 0.05 && dd <= 2.35) {
                  const push = 0.58 * (1 - dd / 2.8);
                  const nx = evK.x + (dx / dd) * push;
                  const nz = evK.z + (dz / dd) * push;
                  const rdx = nx - cx;
                  const rdz = nz - cz;
                  const rr = Math.hypot(rdx, rdz);
                  evK.x = rr > 2.75 ? cx + (rdx / rr) * 2.75 : nx;
                  evK.z = rr > 2.75 ? cz + (rdz / rr) * 2.75 : nz;
                }
              }
              if (isArenaVisible && !ctx.FAR) {
                ctx.world.fx.wave(pv.x, pv.z, 0xfbbf24, 1.4, surfY + 0.1);
                ctx.world.fx.burst(pv.x, surfY + 0.42, pv.z, 0xfde68a, 6, 1.65, 0.065);
              }
              if (isArenaVisible) ctx.cb.pop(pv.x, pv.z, '💥 คลื่นหมัดกระแทก!');
            }
            if (activeSkill.berserkImmuneSec) {
              p.berserkImmuneT = Math.max(p.berserkImmuneT || 0, activeSkill.berserkImmuneSec);
              if (isArenaVisible && !ctx.FAR) {
                ctx.world.fx.wave(pv.x, pv.z, 0xff4d1c, 1.25, surfY + 0.1);
                ctx.world.fx.burst(pv.x, surfY + 0.48, pv.z, 0xff6b35, 9, 1.6, 0.075);
              }
              if (isArenaVisible) ctx.cb.pop(pv.x, pv.z, '🔥 อมตะคลั่ง!');
            }
            if (activeSkill.turretOverdriveSec) {
              p.turretOverdriveT = Math.max(p.turretOverdriveT || 0, activeSkill.turretOverdriveSec);
              p.turretFireCd = 0.05;
              if (isArenaVisible) ctx.cb.pop(pv.x, pv.z, '⚙️ ป้อมกลยิงรัว!');
            }
            if (activeSkill.cdRefundAllPct) {
              for (let si = 0; si < 3; si++) {
                if (p.skCds[si] > 0) p.skCds[si] = Math.max(0, p.skCds[si] * (1 - activeSkill.cdRefundAllPct));
              }
            }
            if (activeSkill.transformSec) {
              p.hulkFormT = Math.max(p.hulkFormT || 0, activeSkill.transformSec);
              p.hulkScale = activeSkill.transformScale || 1.52;
              v.hulkFormT = p.hulkFormT;
              v.hulkScale = p.hulkScale;
              if (isArenaVisible) {
                ctx.cb.pop(pv.x, pv.z, '💚 แปลงร่างยักษ์มรกต!');
                if (!ctx.FAR) {
                  ctx.world.fx.statusProcFx('hulkTransform', pv.x, surfY + 0.5, pv.z, 1.15);
                  ctx.cb.sfx('proc_hulk', pv.x, pv.z, { vol: 0.92 });
                }
              }
            }
          }
        }

        const stackBonus = ctx.getCombatStackBonuses(p.ln, p.combatStacks);
        const berserk = ctx.getBerserkScale(p.ln, p.hp, p.maxHp);

        const critChance =
          (p.ln === 0
            ? 0.16 + (0.28 * p.spd) / (p.spd + 360)
            : p.ln === 11
            ? 0.2 + (0.3 * p.spd) / (p.spd + 360)
            : p.ln === 7
            ? 0.14 + (0.18 * p.spd) / (p.spd + 420)
            : p.ln === 10
            ? 0.12 + (0.22 * p.spd) / (p.spd + 400)
            : 0.06 + (0.14 * p.spd) / (p.spd + 460)) +
          (!activeSkill ? wProf.critBonus : 0) +
          catPerk.critBonus +
          ctx.bfCritBonus(d) +
          0.04 * p.tier +
          stackBonus.crit +
          berserk.crit +
          (activeSkill?.critBonus || 0) +
          (chargedSpec ? (chargedSpec.critBonus || 0) + 0.22 : 0);
        const isCrit =
          Boolean(activeSkill?.guaranteeCrit || chargedSpec?.guaranteeCrit) || Math.random() < critChance;
        const critMul = (p.ln === 0 || p.ln === 11 ? 2.15 : p.ln === 10 ? 2.05 : 1.85) + catPerk.critDmgAdd;
        const hulkBasicMulT = !activeSkill && !chargedSpec && (p.hulkFormT || 0) > 0 ? 1.25 : 1;
        const moveMul = activeSkill
          ? activeSkill.mul
          : chargedSpec
          ? chargedSpec.mul * 1.45 * wProf.dmgMul * catPerk.basicDmgMul * (pvChargeStep?.dmgRatio ?? 1)
          : wProf.dmgMul * catPerk.basicDmgMul * (MV[pv.combo]?.k || 1) * hulkBasicMulT;

        const selfAtkBuff = p.teamAtkBuffT > 0 ? 1.28 : 1;
        const strikeStat = activeSkill ? (p.skillPower ?? ctx.getSkillPowerStat(d)) : p.atk;
        const swordUltScale =
          p.ln === 0 && activeSkill?.slot === 'ult' ? 1 + 0.07 * Math.min(5, p.combatStacks || 0) : 1;
        const berserkActiveMul =
          berserk.atkMul * (activeSkill?.berserkScalePct ? 1 + activeSkill.berserkScalePct * berserk.missing : 1);
        const rawBase =
          strikeStat *
          selfAtkBuff *
          ctx.bfm(d) *
          moveMul *
          berserkActiveMul *
          swordUltScale *
          (isCrit ? critMul : 1);

        // Update Sword Qi / Lance Momentum / Gun Heat / Hulk Rage stacks
        if (p.ln === 0) {
          if (activeSkill?.slot === 'ult') p.combatStacks = 0;
          else p.combatStacks = Math.min(5, (p.combatStacks || 0) + (activeSkill?.slot === 's2' ? 2 : 1));
        } else if (p.ln === 7 || p.ln === 8 || p.ln === 12) {
          p.combatStacks = Math.min(5, (p.combatStacks || 0) + 1);
        }

        if (activeSkill?.cdRefundOnCritPct && isCrit) {
          const kit = LINEAGE_KITS[p.ln];
          const sIdx = kit?.actives.findIndex((x) => x.slot === activeSkill.slot) ?? -1;
          if (sIdx >= 0 && p.skCds[sIdx] > 0) {
            p.skCds[sIdx] = Math.max(0, p.skCds[sIdx] * (1 - activeSkill.cdRefundOnCritPct));
            if (isArenaVisible) ctx.cb.pop(pv.x, pv.z, '⚡ ลดคูลดาวน์คริ!');
          }
        }

        // Strict 1-on-1 duel: strike only paired opponent
        const aoeRatio = 1;
        const targets = [primaryEnemy];

        const strikeMaxReachTower =
          (activeSkill || chargedSpec ? rangeInfoTower.chargedRange : rangeInfoTower.effectiveRange) +
          (primaryEnemy.isBoss ? rangeInfoTower.bossBonus : 0.12);
        const towerHitInReach = !isManualTower || distToEnemy <= strikeMaxReachTower;

        const fxCol = p.ln >= 0 && LN[p.ln] ? LN[p.ln].c : 0xffdf80;
        const strikeYawTower = towerHitInReach ? aimYaw : pv.yaw;
        const towerRingR = activeSkill || chargedSpec ? rangeInfoTower.chargedRange : rangeInfoTower.effectiveRange;
        const towerMissDist = rangeInfoTower.isRanged ? 1.45 : Math.max(0.45, towerRingR * 0.62);
        const fxTxTower = towerHitInReach ? targetEv.x : pv.x + Math.sin(strikeYawTower) * towerMissDist;
        const fxTzTower = towerHitInReach ? targetEv.z : pv.z + Math.cos(strikeYawTower) * towerMissDist;
        const isTowerAirSwing = !towerHitInReach;
        if (isArenaVisible) {
          if (chargedSpec) {
            ctx.emitChargedWeaponFx(d, rig, pv.x, pv.y, pv.z, fxTxTower, surfY, fxTzTower, strikeYawTower, chargedSpec, true, isTowerAirSwing);
            const stepNum = (pv.chargeStepIdx ?? 0) + 1;
            if (stepNum === 1) ctx.cb.onShake(0.07);
            else if (isChargeFinisher) ctx.cb.onShake(0.14);
          } else {
            ctx.emitCombatFx(d, rig, pv.x, pv.y, pv.z, fxTxTower, surfY, fxTzTower, strikeYawTower, pv.combo, fxCol, activeSkill, true, isTowerAirSwing);
            if (activeSkill?.slot === 'ult') ctx.cb.onShake(0.24);
            else if (activeSkill?.slot === 's2') ctx.cb.onShake(0.09);
            else if (activeSkill) ctx.cb.onShake(0.055);
            else if ((isManualTower && towerHitInReach) || pv.combo === 2 || pv.combo === 4 || pv.combo === 5) {
              ctx.cb.onShake(towerHitInReach ? (pv.phaseSpec?.shakeAmt ?? 0.042) : 0.025);
            }
          }
        }

        if (towerHitInReach) {
          if (isManualTower) {
            triggerManualHitstop(
              mcTower,
              pv.phaseSpec?.hitstopFrames ?? COMBAT_PHYSICS_CONFIG.HITSTOP_LIGHT_FRAMES
            );
          }
          let totalDealt = 0;
          const towerHits = activeSkill
            ? Math.max(1, activeSkill.hits || 1)
            : chargedSpec
            ? pvChargeStep?.dmgRatio != null
              ? 1
              : Math.max(1, chargedSpec.hits || 1)
            : 1;
          const dotPowerTower = (p.skillPower ?? ctx.getSkillPowerStat(d)) * selfAtkBuff * ctx.bfm(d);
          for (let ti = 0; ti < targets.length; ti++) {
            const tgt = targets[ti];
            const wasAlive = tgt.hp > 0;
            const bossBonus =
              (tgt.isBoss || tgt.isElite ? activeSkill?.bossMul || chargedSpec?.bossMul || 1 : 1) *
              (tgt.isBoss || tgt.isElite ? catPerk.bossMul * (p.ln === 6 ? 1.2 : 1) : 1) *
              (activeSkill?.soloBossBoostPct ? 1 + activeSkill.soloBossBoostPct : 1);
            const missingTgt = Math.max(0, 1 - tgt.hp / Math.max(1, tgt.maxHp));
            const execMul =
              (p.ln === 11 && tgt.hp < tgt.maxHp * 0.45 ? 1.28 : 1) *
              (activeSkill?.executeBonusPct ? 1 + activeSkill.executeBonusPct * missingTgt : 1);
            const vulnMul = 1 + ((tgt.vulnT || 0) > 0 ? tgt.vulnPct || 0 : 0);
            const hasTgtStatus =
              (tgt.markT || 0) > 0 || (tgt.burnT || 0) > 0 || (tgt.bleedT || 0) > 0 || (tgt.poisonT || 0) > 0;
            let detMul = 1;
            if (activeSkill?.detonateMul && activeSkill.detonateMul > 1 && hasTgtStatus) {
              detMul = activeSkill.detonateMul;
              if ((tgt.markT || 0) > 0) tgt.markT = 0;
              if (isArenaVisible && !ctx.FAR) {
                ctx.world.fx.statusProcFx('detonate', targetEv.x, surfY + 0.6, targetEv.z, tgt.isBoss ? 1.15 : 0.95);
                ctx.cb.sfx('proc_detonate', targetEv.x, targetEv.z, { vol: 0.7 });
              }
            }
            const breakPct = (tgt.armorBreakT || 0) > 0 ? tgt.armorBreakPct || 0 : 0;
            const armorPen = Math.min(
              0.8,
              catPerk.armorPenPct + stackBonus.armorPen + (activeSkill?.armorPenPct || 0) + (chargedSpec ? 0.25 : 0)
            );
            const effEnemyDef = tgt.def * Math.max(0.1, 1 - armorPen - breakPct);
            const defMit = 450 / (450 + effEnemyDef * 0.6);
            const guardMul = (tgt.shieldT || 0) > 0 ? 0.7 : 1;
            const dmg = Math.max(
              1,
              rawBase * (ti === 0 ? 1 : aoeRatio) * bossBonus * execMul * vulnMul * detMul * defMit * guardMul
            );
            const actual = Math.min(tgt.hp, dmg);
            tgt.hp = Math.max(0, tgt.hp - actual);
            tgt.lastCombatT = ctx.frTime;
            totalDealt += actual;

            const ev = ctx.towerArenaEnemies.find((x) => x.id === tgt.id);
            if (activeSkill && tgt.hp > 0) {
              ctx.applySkillDebuffsToTarget(
                tgt,
                activeSkill,
                dotPowerTower,
                tgt.maxHp,
                Boolean(tgt.isBoss),
                p.vsIdx,
                ev ? ev.x : pv.x,
                surfY + (ev?.isBoss ? 1.1 : 0.75),
                ev ? ev.z : pv.z,
                isArenaVisible,
                (dur) => {
                  tgt.stunT = Math.max(tgt.stunT || 0, dur);
                  tgt.pendingAtk = null;
                  tgt.atkTimer = Math.max(tgt.atkTimer, dur + 0.25);
                  if (ev) {
                    ev.windupP = 0;
                    ev.swt = 0;
                    ev.stunT = tgt.stunT;
                  }
                }
              );
            }
            if (ev) {
              ev.hurtT = chargedSpec && isChargeFinisher ? 0.34 : 0.22;
              if (isArenaVisible && (ti === 0 || targets.length <= 3)) {
                const perHitT = Math.max(1, Math.round(actual / towerHits));
                for (let hi = 0; hi < towerHits; hi++) {
                  const xOff = towerHits > 1 ? (hi - (towerHits - 1) * 0.5) * 0.2 : 0;
                  const yOff = hi * 0.18;
                  ctx.cb.dmg(
                    ev.x + xOff,
                    surfY + (ev.isBoss ? 1.05 : 0.65) + yOff,
                    ev.z,
                    `${hi === 0 ? (activeSkill ? activeSkill.icon : chargedSpec ? chargedSpec.icon : isCrit ? '💥' : '') : ''}${perHitT.toLocaleString('en')}`,
                    activeSkill || chargedSpec ? 'skill' : isCrit ? 'crit' : 'player'
                  );
                }
              }
              if (wasAlive && tgt.hp <= 0) {
                ev.despawnMode = 'slain';
                ev.despawnT = 0;
                ev.despawnDur = tgt.isBoss ? 0.72 : tgt.isElite ? 0.58 : 0.5;
                ev.slainFxCol = fxCol;
                ev.slainYaw = aimYaw;
                ev.slainFxFired = isArenaVisible && !ctx.FAR;
                ev.windupP = 0;
                ev.swt = 0;
                ev.vx = 0;
                ev.vz = 0;
                if (isArenaVisible && !ctx.FAR) {
                  ctx.world.fx.eternalMonsterSlainFx(
                    ev.x,
                    surfY + ev.hoverY * 0.45,
                    ev.z,
                    ev.colorHex,
                    fxCol,
                    aimYaw,
                    ev.baseScale / 0.37,
                    tgt.isBoss,
                    tgt.isElite
                  );
                  if (tgt.isBoss) ctx.cb.onShake(0.18);
                  else if (tgt.isElite) ctx.cb.onShake(0.09);
                }
              }
            }

            if (wasAlive && tgt.hp <= 0) {
              handleTowerEnemyDefeatedHelper(ctx, tgt, p);
            }
          }
          p.dmgDealt += totalDealt;
          ctx.addCombatDmg(d, totalDealt);
          const towerLsRate = (p.ln === 10 ? 0.08 : 0) + (activeSkill?.lifestealPct || 0);
          if (towerLsRate > 0 && totalDealt > 0 && !p.ko) {
            const lsGain = totalDealt * towerLsRate;
            const actualLs = Math.min(Math.max(0, p.maxHp - p.hp), lsGain);
            p.hp = Math.min(p.maxHp, p.hp + lsGain);
            p.healDone += actualLs;
            if (actualLs > 0) ctx.addCombatHeal(d, actualLs);
          }

          // Sparring EXP per combat hit helps lower-level disciples catch up steadily
          const hitExp = Math.max(1, Math.round((1 + primaryEnemy.lv * 0.6) * (p.lv < 5 ? 1.6 : p.lv < 10 ? 1.15 : 0.65)));
          ctx.grantDiscipleExp(v, hitExp * ctx.bfExpMul(d));
          if (p.lv !== d.lv) {
            const eff = ctx.getEffectiveStats(d);
            p.lv = d.lv;
            p.maxHp = Math.max(20, eff[0]);
            p.atk = ctx.getCombatAtkStat(d, eff);
            p.skillPower = ctx.getSkillPowerStat(d, eff);
            p.def = eff[2];
            p.spd = eff[3];
            p.qi = eff[4];
          }
          p.cp = ctx.cp(d);

          if (activeSkill) {
            ctx.pushTowerLog(
              `${activeSkill.icon} ${p.name} ใช้ ${activeSkill.name} (${Math.round(totalDealt).toLocaleString('en')})`,
              'skill'
            );
          } else if (chargedSpec) {
            ctx.pushTowerLog(
              `${chargedSpec.icon} ${p.name} ปลดปล่อย ${chargedSpec.name} (${Math.round(totalDealt).toLocaleString('en')})`,
              'crit'
            );
          }
        }
      }
    }

    if (p.ln === 4 && (p.turretOverdriveT || 0) > 0 && primaryEnemy.hp > 0) {
      p.turretFireCd = (p.turretFireCd || 0) - dt;
      if (p.turretFireCd <= 0) {
        p.turretFireCd = 0.65;
        const spPowT = (p.skillPower ?? ctx.getSkillPowerStat(d)) * (p.teamAtkBuffT > 0 ? 1.28 : 1) * ctx.bfm(d);
        const breakP = (primaryEnemy.armorBreakT || 0) > 0 ? primaryEnemy.armorBreakPct || 0 : 0;
        const effDef = primaryEnemy.def * Math.max(0.1, 1 - breakP);
        const vulnM = 1 + ((primaryEnemy.vulnT || 0) > 0 ? primaryEnemy.vulnPct || 0 : 0);
        const tDmg = Math.max(1, spPowT * 0.42 * (450 / (450 + effDef * 0.6)) * vulnM);
        const wasAliveT = primaryEnemy.hp > 0;
        const actualT = Math.min(primaryEnemy.hp, tDmg);
        primaryEnemy.hp = Math.max(0, primaryEnemy.hp - actualT);
        primaryEnemy.lastCombatT = ctx.frTime;
        p.dmgDealt += actualT;
        ctx.addCombatDmg(d, actualT);
        rig.turRecoil = 1;
        if (isArenaVisible && !ctx.FAR) {
          ctx.world.fx.bolt(pv.x - 0.65, surfY + 0.3, pv.z + 0.52, targetEv.x, surfY + 0.45, targetEv.z, 0xffcf48, 0.05, 18, false, { kind: 'cannon' });
          ctx.cb.dmg(targetEv.x, surfY + 0.85, targetEv.z, `⚙️${Math.round(actualT).toLocaleString('en')}`, 'skill');
        }
        if (wasAliveT && primaryEnemy.hp <= 0) {
          targetEv.despawnMode = 'slain';
          targetEv.despawnT = 0;
          targetEv.despawnDur = primaryEnemy.isBoss ? 0.72 : primaryEnemy.isElite ? 0.58 : 0.5;
          targetEv.slainFxCol = 0xffcf48;
          targetEv.slainYaw = aimYaw;
          targetEv.slainFxFired = isArenaVisible && !ctx.FAR;
          handleTowerEnemyDefeatedHelper(ctx, primaryEnemy, p);
        }
      }
    }

    rig.chg = pv.chg;
    rig.chargeHold = pv.chargeHold;
    rig.chargeT = pv.chargeT;
    rig.chargeDur = pv.chargeDur;
    rig.pendingCharge = pv.pendingCharge;
    rig.chargeSeq = pv.chargeSeq;
    rig.chargeStepIdx = pv.chargeStepIdx;
    rig.pendingSkill = pv.pendingSkill;
    rig.swt = pv.swt;
    rig.swD = pv.swD;
    rig.cd = pv.cd;
    rig.readyT = pv.readyT;
    rig.comboPause = pv.comboPause;
    rig.combo = pv.combo;
    rig.guardT = pv.guardT;
    rig.guardDur = pv.guardDur;
    rig.guardCd = pv.guardCd;
    rig.guardCdMax = pv.guardCdMax;
    rig.guardDeflectT = pv.guardDeflectT;
    rig.dodgeT = pv.dodgeT;
    rig.dodgeDur = pv.dodgeDur;
    rig.dodgeDir = pv.dodgeDir;
    syncTowerMemberToDiscipleHelper(ctx, p);
  }

  // Tick active Tower ground zones (fire_pool, storm_field, seal_bell)
  if (ctx.activeGroundZones && ctx.activeGroundZones.length > 0) {
    for (let zi = ctx.activeGroundZones.length - 1; zi >= 0; zi--) {
      const gz = ctx.activeGroundZones[zi];
      gz.rem -= dt;
      if (gz.rem <= 0) {
        ctx.activeGroundZones.splice(zi, 1);
        continue;
      }
      gz.tickCd -= dt;
      if (gz.tickCd > 0) continue;
      gz.tickCd = gz.kind === 'seal_bell' || gz.kind === 'herb_mist' ? 1.1 : 0.95;
      const ownerP = run.party.find((m) => m.vsIdx === gz.ownerVsIdx);
      const ownerD = ctx.world.vs[gz.ownerVsIdx]?.sx || null;
      if (gz.kind === 'seal_bell' || gz.kind === 'herb_mist') {
        const healRate = gz.kind === 'herb_mist' ? 0.048 : 0.035;
        for (const m of run.party) {
          if (m.ko || m.hp <= 0) continue;
          const pvM = ctx.towerArenaParties.find((x) => x.vsIdx === m.vsIdx);
          if (!pvM || Math.hypot(pvM.x - gz.x, pvM.z - gz.z) <= gz.radius + 0.95) {
            const gain = m.maxHp * healRate;
            const prevH = m.hp;
            m.hp = Math.min(m.maxHp, m.hp + gain);
            if (gz.kind === 'seal_bell') m.shieldT = Math.max(m.shieldT, 1.5);
            if (ownerP && m.hp > prevH) ownerP.healDone += m.hp - prevH;
            if (ownerD && m.hp > prevH) ctx.addCombatHeal(ownerD, m.hp - prevH);
          }
        }
        for (const evE of ctx.towerArenaEnemies) {
          const enE = run.enemies.find((x) => x.id === evE.id && x.hp > 0);
          if (enE && Math.hypot(evE.x - gz.x, evE.z - gz.z) <= gz.radius + 0.5) {
            enE.weakenT = Math.max(enE.weakenT || 0, 1.8);
            enE.weakenPct = Math.max(enE.weakenPct || 0, gz.kind === 'herb_mist' ? 0.22 : 0.18);
          }
        }
        if (isArenaVisible && !ctx.FAR) ctx.world.fx.wave(gz.x, gz.z, gz.kind === 'herb_mist' ? 0x34d399 : 0xfde047, gz.radius * 0.68, surfY + 0.08);
      } else {
        const col = gz.kind === 'fire_pool' ? 0xff6b2b : 0x38bdf8;
        const ic = gz.kind === 'fire_pool' ? '🔥' : '⚡';
        for (const evE of ctx.towerArenaEnemies) {
          const enE = run.enemies.find((x) => x.id === evE.id && x.hp > 0);
          if (!enE || Math.hypot(evE.x - gz.x, evE.z - gz.z) > gz.radius + 0.55) continue;
          const dealt = Math.min(enE.hp, gz.power);
          enE.hp = Math.max(0, enE.hp - dealt);
          enE.lastCombatT = ctx.frTime;
          if (gz.kind === 'storm_field') {
            enE.vulnT = Math.max(enE.vulnT || 0, 1.6);
            enE.vulnPct = Math.max(enE.vulnPct || 0, 0.16);
          }
          if (ownerP) ownerP.dmgDealt += dealt;
          if (ownerD) ctx.addCombatDmg(ownerD, dealt);
          if (isArenaVisible && !ctx.FAR) ctx.cb.dmg(evE.x, surfY + 0.85, evE.z, `${ic}${Math.round(dealt)}`, 'skill');
          if (enE.hp <= 0) {
            evE.despawnMode = 'slain';
            evE.despawnT = 0;
            evE.despawnDur = enE.isBoss ? 0.72 : enE.isElite ? 0.58 : 0.5;
            evE.slainFxCol = col;
            evE.slainYaw = evE.yaw;
            evE.slainFxFired = isArenaVisible && !ctx.FAR;
            const creditP = ownerP || run.party.find((m) => !m.ko && m.hp > 0) || run.party[0];
            if (creditP) handleTowerEnemyDefeatedHelper(ctx, enE, creditP);
          }
        }
        if (isArenaVisible && !ctx.FAR) ctx.world.fx.wave(gz.x, gz.z, col, gz.radius * 0.6, surfY + 0.08);
      }
    }
  }

  // Tick active Tower hovering companions (turret / repair drone)
  if (ctx.activeCompanions && ctx.activeCompanions.length > 0) {
    for (let ci = ctx.activeCompanions.length - 1; ci >= 0; ci--) {
      const comp = ctx.activeCompanions[ci];
      comp.rem -= dt;
      if (comp.rem <= 0) {
        ctx.activeCompanions.splice(ci, 1);
        continue;
      }
      comp.fireCd -= dt;
      if (comp.fireCd > 0) continue;
      comp.fireCd = comp.kind === 'turret' ? 0.9 : 1.15;
      const ownerP = run.party.find((m) => m.vsIdx === comp.ownerVsIdx);
      const ownerD = ctx.world.vs[comp.ownerVsIdx]?.sx || null;
      if (comp.kind === 'drone') {
        const lowM = run.party
          .filter((m) => !m.ko && m.hp > 0)
          .sort((a, b) => a.hp / Math.max(1, a.maxHp) - b.hp / Math.max(1, b.maxHp))[0];
        if (lowM) {
          const prevH = lowM.hp;
          lowM.hp = Math.min(lowM.maxHp, lowM.hp + lowM.maxHp * 0.05);
          if (ownerP && lowM.hp > prevH) ownerP.healDone += lowM.hp - prevH;
          if (ownerD && lowM.hp > prevH) ctx.addCombatHeal(ownerD, lowM.hp - prevH);
          const pvL = ctx.towerArenaParties.find((x) => x.vsIdx === lowM.vsIdx);
          if (isArenaVisible && !ctx.FAR && pvL) {
            ctx.world.fx.bolt(comp.x, comp.y + 1.0, comp.z, pvL.x, surfY + 0.5, pvL.z, 0x34d399, 0.045, 16, false);
          }
        }
      }
      const liveEn = run.enemies.find((e) => e.hp > 0);
      if (liveEn) {
        const evT = ctx.towerArenaEnemies.find((x) => x.id === liveEn.id);
        const dmgVal = comp.kind === 'drone' ? comp.power * 0.55 : comp.power;
        const dealt = Math.min(liveEn.hp, dmgVal);
        liveEn.hp = Math.max(0, liveEn.hp - dealt);
        liveEn.lastCombatT = ctx.frTime;
        if (ownerP) ownerP.dmgDealt += dealt;
        if (ownerD) ctx.addCombatDmg(ownerD, dealt);
        if (isArenaVisible && !ctx.FAR && evT) {
          ctx.world.fx.aimCompanionUnit(comp.id, evT.x, evT.z);
          ctx.world.fx.bolt(
            comp.x,
            comp.y + (comp.kind === 'turret' ? 0.6 : 1.0),
            comp.z,
            evT.x,
            surfY + 0.45,
            evT.z,
            comp.kind === 'turret' ? 0xfbbf24 : comp.kind === 'swords' ? 0x67e8f9 : 0x34d399,
            comp.kind === 'swords' ? 0.042 : 0.048,
            comp.kind === 'swords' ? 22 : 18,
            false,
            { kind: 'cannon' }
          );
          ctx.cb.dmg(
            evT.x,
            surfY + 0.9,
            evT.z,
            `${comp.kind === 'turret' ? '⚙️' : comp.kind === 'swords' ? '🗡️' : '🤖'}${Math.round(dealt)}`,
            'skill'
          );
        }
        if (liveEn.hp <= 0) {
          if (evT) {
            evT.despawnMode = 'slain';
            evT.despawnT = 0;
            evT.despawnDur = liveEn.isBoss ? 0.72 : liveEn.isElite ? 0.58 : 0.5;
            evT.slainFxCol = comp.kind === 'turret' ? 0xfbbf24 : comp.kind === 'swords' ? 0x67e8f9 : 0x34d399;
            evT.slainYaw = evT.yaw;
            evT.slainFxFired = isArenaVisible && !ctx.FAR;
          }
          const creditP = ownerP || run.party.find((m) => !m.ko && m.hp > 0) || run.party[0];
          if (creditP) handleTowerEnemyDefeatedHelper(ctx, liveEn, creditP);
        }
      }
    }
  }

  for (const m of run.party) {
    if (m.pendingReturn || m.ko || m.hp <= 0) continue;
    if (mcTower.active && mcTower.vsIdx === m.vsIdx) continue;
    if (m.hp < m.maxHp * 0.35) {
      const inActiveDuel = run.enemies.some((en) => en.hp > 0 && en.duelVsIdx === m.vsIdx);
      if (!inActiveDuel) {
        m.pendingReturn = true;
        m.postCombatWaitT = 1.25;
      }
    }
  }

  const returningMembers = run.party.filter((m) => m.pendingReturn);
  if (returningMembers.length > 0) {
    let retIdx = 0;
    for (const m of returningMembers) {
      if (mcTower.active && mcTower.vsIdx === m.vsIdx) {
        m.pendingReturn = false;
        m.postCombatWaitT = 0;
        continue;
      }
      if ((m.postCombatWaitT ?? 0) > 0) {
        m.postCombatWaitT = Math.max(0, (m.postCombatWaitT ?? 0) - dt);
      }
      const pvRet = ctx.towerArenaParties.find((x) => x.vsIdx === m.vsIdx);
      const pvBusy = !!pvRet && ((pvRet.swt || 0) > 0 || !!pvRet.chargeHold || !!pvRet.pendingCharge);
      if ((m.postCombatWaitT ?? 0) <= 0 && !pvBusy) {
        m.pendingReturn = false;
        m.postCombatWaitT = 0;
        ctx.returnSingleTowerDisciple(m.vsIdx, m.hp < m.maxHp * 0.35 ? 'heal' : 'home', retIdx++);
      }
    }
  }

  const postAliveEnemies = run.enemies.filter((e) => e.hp > 0);
  for (const e of postAliveEnemies) {
    if ((e.shieldT || 0) > 0) e.shieldT = Math.max(0, (e.shieldT || 0) - dt);
    if ((e.armorBreakT || 0) > 0) e.armorBreakT = Math.max(0, (e.armorBreakT || 0) - dt);
    if ((e.vulnT || 0) > 0) e.vulnT = Math.max(0, (e.vulnT || 0) - dt);
    if ((e.weakenT || 0) > 0) e.weakenT = Math.max(0, (e.weakenT || 0) - dt);
    if ((e.markT || 0) > 0) e.markT = Math.max(0, (e.markT || 0) - dt);
    if ((e.burnT || 0) > 0) e.burnT = Math.max(0, (e.burnT || 0) - dt);
    if ((e.bleedT || 0) > 0) e.bleedT = Math.max(0, (e.bleedT || 0) - dt);
    if ((e.poisonT || 0) > 0) e.poisonT = Math.max(0, (e.poisonT || 0) - dt);
    const ev = ctx.towerArenaEnemies.find((x) => x.id === e.id);
    if (ev) {
      if (ev.hurtT > 0) ev.hurtT = Math.max(0, ev.hurtT - dt);
      if (ev.swt > 0) ev.swt = Math.max(0, ev.swt - dt);
      if (ev.windupGlowCd > 0) ev.windupGlowCd = Math.max(0, ev.windupGlowCd - dt);
    }

    if ((e.stunT || 0) > 0) {
      e.stunT = Math.max(0, (e.stunT || 0) - dt);
      e.pendingAtk = null;
      if (ev) {
        const brake = Math.exp(-16 * dt);
        ev.vx *= brake;
        ev.vz *= brake;
        if (Math.hypot(ev.vx, ev.vz) < 0.03) {
          ev.vx = 0;
          ev.vz = 0;
        }
        ev.windupP = 0;
        ev.stunT = e.stunT;
      }
      continue;
    }
    if (ev) ev.stunT = 0;

    const pool = run.party.filter((p) => !p.ko && p.hp > 0);
    const chaseTarget = e.duelVsIdx != null ? pool.find((p) => p.vsIdx === e.duelVsIdx) : undefined;
    if (!chaseTarget) {
      // Remove orphaned enemy if its duelist has already left
      if (ev && !ev.despawnMode && e.hp > 0) {
        ev.despawnMode = 'vanish';
        ev.despawnT = 0;
        ev.despawnDur = 0.5;
        ev.vanishFxFired = false;
        ev.windupP = 0;
        ev.swt = 0;
        ev.vx = 0;
        ev.vz = 0;
      }
      const idx = run.enemies.indexOf(e);
      if (idx >= 0) run.enemies.splice(idx, 1);
      continue;
    }

    // Phase A: Active Attack Windup / Charge Telegraph (หน่วงการโจมตี)
    if (e.pendingAtk) {
      const pAtk = e.pendingAtk;
      const lockMember = chaseTarget;
      const lockPv = ctx.towerArenaParties.find((x) => x.vsIdx === lockMember.vsIdx);
      if (ev) {
        const brake = Math.exp(-18 * dt);
        ev.vx *= brake;
        ev.vz *= brake;
        if (Math.hypot(ev.vx, ev.vz) < 0.03) {
          ev.vx = 0;
          ev.vz = 0;
        }
        if (lockPv) {
          ev.yaw = Math.atan2(lockPv.x - ev.x, lockPv.z - ev.z);
          ev.tx = lockPv.x;
          ev.tz = lockPv.z;
        }
        ev.windupP = Math.max(0.02, 1 - pAtk.windupLeft / Math.max(0.05, pAtk.windupTotal));
        if (isArenaVisible && (!pAtk.telegraphFxDone || ev.windupGlowCd <= 0)) {
          pAtk.telegraphFxDone = true;
          ev.windupGlowCd = 0.3;
          ctx.world.fx.wave(ev.x, ev.z, pAtk.spec.colorHex, pAtk.spec.isHeavy ? 1.15 : 0.72, surfY + 0.05);
          ctx.world.fx.flash(ev.x, surfY + 0.52 + ev.hoverY, ev.z, pAtk.spec.colorHex, pAtk.spec.isHeavy ? 0.56 : 0.36, 0.22);
        }
      }
      pAtk.windupLeft -= dt;
      if (pAtk.windupLeft <= 0) {
        executeTowerMonsterAttackHelper(ctx, e, ev, pAtk, surfY, isArenaVisible);
        e.pendingAtk = null;
        if (ev) ev.windupP = 0;
      }
      continue;
    }

    if (ev) ev.windupP = 0;
    const gDef = MONSTER_GROUPS[e.group];
    const desiredStopDist = e.group === 'wraith' ? 1.18 : e.isBoss ? 0.88 : 0.68;
    const chasePv = ctx.towerArenaParties.find((x) => x.vsIdx === chaseTarget.vsIdx);
    if (ev && chasePv && (chasePv.introPhase === 'spawn_wait' || chasePv.introPhase === 'walk' || (chasePv.entryWaitT || 0) > 0)) {
      const brake = Math.exp(-15 * dt);
      ev.vx *= brake;
      ev.vz *= brake;
      if (Math.hypot(ev.vx, ev.vz) < 0.04) {
        ev.vx = 0;
        ev.vz = 0;
      }
      ev.yaw = Math.atan2(chasePv.x - ev.x, chasePv.z - ev.z);
      e.atkTimer = Math.max(e.atkTimer, 0.55);
      continue;
    }
    if (ev && chasePv) {
      const edx = chasePv.x - ev.x;
      const edz = chasePv.z - ev.z;
      const edist = Math.hypot(edx, edz);
      const wasMoving = Math.hypot(ev.vx, ev.vz) > 0.12;
      const wantWalk = ev.swt <= 0 && edist > (wasMoving ? desiredStopDist : desiredStopDist + 0.22);
      if (wantWalk) {
        let ux = edx / Math.max(0.01, edist);
        let uz = edz / Math.max(0.01, edist);
        for (const peer of ctx.towerArenaEnemies) {
          if (peer === ev) continue;
          const rtPeer = run.enemies.find((x) => x.id === peer.id);
          if (!rtPeer || rtPeer.hp <= 0) continue;
          const pdx = ev.x - peer.x;
          const pdz = ev.z - peer.z;
          const pd = Math.hypot(pdx, pdz);
          const avoidR = 1.05;
          if (pd > 1e-4 && pd < avoidR) {
            const push = ((avoidR - pd) / avoidR) * 1.15;
            ux += (pdx / pd) * push;
            uz += (pdz / pd) * push;
          }
        }
        const ul = Math.hypot(ux, uz) || 1;
        ux /= ul;
        uz /= ul;
        const chaseRamp = edist < desiredStopDist + 0.65 ? Math.max(0.32, (edist - desiredStopDist * 0.72) / 0.65) : 1;
        const eSpd = (e.isBoss ? 0.78 : 0.98) * e.moveSpd * chaseRamp;
        const kv = 1 - Math.exp(-9 * dt);
        ev.vx += (ux * eSpd - ev.vx) * kv;
        ev.vz += (uz * eSpd - ev.vz) * kv;
        ev.x += ev.vx * dt;
        ev.z += ev.vz * dt;
        e.atkTimer = Math.max(e.atkTimer, 0.35);
      } else {
        const brake = Math.exp(-12 * dt);
        ev.vx *= brake;
        ev.vz *= brake;
        if (Math.hypot(ev.vx, ev.vz) < 0.03) {
          ev.vx = 0;
          ev.vz = 0;
        } else {
          ev.x += ev.vx * dt;
          ev.z += ev.vz * dt;
        }
      }
      const eFromC = Math.hypot(ev.x - cx, ev.z - cz);
      if (eFromC > arenaMaxR) {
        ev.x = cx + ((ev.x - cx) / eFromC) * arenaMaxR;
        ev.z = cz + ((ev.z - cz) / eFromC) * arenaMaxR;
      }
      if (ev.swt <= 0) {
        ev.yaw = Math.atan2(edx, edz);
      }
    }

    e.atkTimer -= dt;
    if (e.atkTimer > 0) continue;
    if (ev && ev.swt > 0) continue;

    const useHeavy = Math.random() < e.heavyChance;
    const spec = useHeavy ? gDef.heavyAtk : gDef.basicAtk;
    const maxReach = Math.max(spec.range, e.isBoss ? 1.52 : 1.18);
    if (ev && chasePv && Math.hypot(chasePv.x - ev.x, chasePv.z - ev.z) > maxReach) {
      continue;
    }

    e.pendingAtk = {
      spec,
      windupLeft: spec.windupSec,
      windupTotal: spec.windupSec,
      targetVsIdx: chaseTarget.vsIdx,
      telegraphFxDone: false,
    };
    if (spec.isHeavy) {
      ctx.pushTowerLog(`⚠️ ${e.name} ชาร์จ ${spec.icon} ${spec.label}...`, 'enemy');
    }
  }

  resolveTowerArenaCollisionsHelper(ctx, cx, cz, arenaMaxR, dt);
}
