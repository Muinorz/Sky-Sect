import type {
  DiscipleData,
  LineageSkillDef,
  SkillSlotKey,
  VillagerEntity,
} from '../types/game';
import type { SfxKey, SfxOptions } from './audio';
import { getLineageSkillSfx } from './combatFx';
import { LINEAGE_KITS, LN, LN_MOVES, MV } from './constants';
import { hitPeakOf, pickChargedComboChain } from './discipleRigAnimator';
import {
  getWeaponAnimGroup,
  getWeaponFxColor,
  pickWeaponCombo,
  type DiscipleAttackRangeInfo,
  type WeaponCombatProfile,
  type WeaponSpecialChoreo,
} from './gear';
import {
  COMBAT_PHYSICS_CONFIG,
  clearManualBuffer,
  evalCombatPhaseFromProgress,
  resolveAttackPhaseSpec,
} from './manualCombatPhysics';
import type { FxSystem } from './models/fx';
import type { ManualControlState } from './world';

/**
 * Single source of truth for disciple combat cadence, durations, and choreography
 * across Monster Island (sect.ts), Eternal Tower (sectTowerRuntime.ts),
 * and Grand Eclipse Isle (abyssRuntime.ts).
 */
export const COMBAT_BRAIN_TUNING = {
  WEAPON_HOLD_SEC: 3.0,
  MANUAL_BASIC_ANIM_MUL: 0.94,
  MANUAL_CHARGE_ANIM_MUL: 1.12,
  AI_CHARGE_ANIM_MUL: 1.12,
  AI_CHARGE_HOLD_MUL: 0.86,
  AI_INTER_HIT_MIN: 0.28,
  AI_INTER_HIT_MAX: 0.48,
  AI_COMBO_PAUSE_MIN: 1.05,
  AI_COMBO_PAUSE_MAX: 1.55,
  AI_CHARGE_END_PAUSE_MIN: 0.78,
  AI_CHARGE_END_PAUSE_MAX: 1.18,
  GUARD_PULSE_CD: 0.46,
  MIN_SKILL_CD: 2.0,
  SKILL_CD_SCALE_MIN: 0.52,
  SKILL_CD_SCALE_MAX: 1.25,
} as const;

/**
 * Single source of truth for combat distances, orbit radii, strike reach,
 * aim-assist, and separation across Sect, Monster Island, Eternal Tower,
 * Grand Eclipse Isle, and the Manual HUD.
 */
export const SHARED_COMBAT_DIST = {
  PEER_SEP_MIN: 0.45,
  BOSS_BODY_MIN: 0.95,
  MOB_BODY_MIN: 0.45,
  MOB_STRIKE_PAD: 0.12,
  ENGAGE_REACH_PAD: 0.75,
  CROWD_JUMP_FACTOR: 0.85,
  AIM_ASSIST_PAD: 0.65,
  AIM_ASSIST_MIN: 2.5,
  ORBIT_MIN_BOSS: 1.0,
  ORBIT_MIN_MOB: 0.65,
} as const;

export function getSharedCombatOrbitRadius(
  wProf: Pick<WeaponCombatProfile, 'rangeBoss' | 'rangeMinion'>,
  isBoss: boolean
): number {
  return isBoss ? wProf.rangeBoss : wProf.rangeMinion;
}

export function getSharedEffectiveOrbitRadius(
  baseCombatR: number,
  radPulse: number,
  isBoss: boolean,
  maxArenaR?: number
): number {
  const raw = baseCombatR + radPulse;
  const capped = maxArenaR != null ? Math.min(maxArenaR, raw) : raw;
  return Math.max(
    isBoss ? SHARED_COMBAT_DIST.ORBIT_MIN_BOSS : SHARED_COMBAT_DIST.ORBIT_MIN_MOB,
    capped
  );
}

export function getSharedEngageReach(baseCombatR: number): number {
  return baseCombatR + SHARED_COMBAT_DIST.ENGAGE_REACH_PAD;
}

export function getSharedStrikeMaxReach(
  rangeInfo: Pick<DiscipleAttackRangeInfo, 'effectiveRange' | 'chargedRange' | 'bossBonus'>,
  isChargedOrSkill: boolean,
  isBoss: boolean
): number {
  return (
    (isChargedOrSkill ? rangeInfo.chargedRange : rangeInfo.effectiveRange) +
    (isBoss ? rangeInfo.bossBonus : SHARED_COMBAT_DIST.MOB_STRIKE_PAD)
  );
}

export function getSharedAimAssistRange(
  rangeInfo: Pick<DiscipleAttackRangeInfo, 'chargedRange'>
): number {
  return Math.max(
    rangeInfo.chargedRange + SHARED_COMBAT_DIST.AIM_ASSIST_PAD,
    SHARED_COMBAT_DIST.AIM_ASSIST_MIN
  );
}

export interface DiscipleAttackSpeedProfile {
  animScale: number;
  intervalScale: number;
  skillCdScale: number;
  chargeStacks: number;
}

export interface DiscipleDefenseProfile {
  dodgeChance: number;
  guardDur: number;
  guardCd: number;
  guardChance: number;
}

/**
 * Unified mutable combat state shape shared by:
 * - Monster Island (`AvatarRig` in sect.ts)
 * - Eternal Tower (`TowerVisPlayer` in sectTowerRuntime.ts)
 * - Grand Eclipse Isle (`AbyssSquadMember` via thin adapter / direct fields in abyssRuntime.ts)
 */
export interface DiscipleCombatState {
  swt?: number;
  swD?: number;
  cd?: number;
  comboPause?: number;
  readyT?: number;
  postCombatPauseT?: number;
  combo?: number;
  drawn?: number;
  ch?: number[];
  ci?: number;
  chg?: number;
  pendingSkill?: LineageSkillDef | null;
  pendingSkillIdx?: number;
  pendingSkillSlot?: SkillSlotKey | null;
  pendingCharge?: boolean;
  isSkill?: boolean;
  chargeHold?: boolean;
  chargeT?: number;
  chargeDur?: number;
  chargeFxCd?: number;
  chargeSeq?: { choreo: string; moveId: number; durMul: number; dmgRatio: number; hop?: boolean }[] | null;
  chargeStepIdx?: number;
  jumpT?: number;
  jumpDur?: number;
  jumpH?: number;
  jumpType?: 'leap' | 'slam' | 'dodge';
  phaseSpec?: {
    hitAt: number;
    activeEndAt: number;
    lungeSpeed: number;
    hitstopFrames: number;
    shakeAmt: number;
  } | null;
  lungeDone?: boolean;
  guardT?: number;
  guardDur?: number;
  guardCd?: number;
  guardCdMax?: number;
  guardFxCd?: number;
  sectCombatHoldT?: number;
  wFxColor?: number;
}

export interface CombatBrainEnv {
  fx: FxSystem;
  sfx: (key: SfxKey, x?: number, z?: number, opts?: SfxOptions) => void;
  pop: (x: number, z: number, text: string) => void;
  visible: boolean;
  far: boolean;
}

export interface SharedGuardSyncTarget {
  guardT?: number;
  guardDur?: number;
  guardCd?: number;
  guardCdMax?: number;
}

export interface ManualCombatBrainParams {
  dt: number;
  actor: DiscipleCombatState;
  v: VillagerEntity;
  d: DiscipleData;
  mc: ManualControlState;
  vsIdx: number;
  posX: number;
  surfaceY: number;
  posZ: number;
  yaw: number;
  aimTargetYaw: number;
  wProf: WeaponCombatProfile;
  atkSpd: DiscipleAttackSpeedProfile;
  defProf: DiscipleDefenseProfile;
  skCds: number[];
  env: CombatBrainEnv;
  isAirborne?: boolean;
  allowJumpHop?: boolean;
  allowGuardPulse?: boolean;
  fallbackAuraColor?: number;
  syncGuardTargets?: SharedGuardSyncTarget[];
  onGuardStarted?: () => void;
  onChargeConsumed?: () => void;
  onAimLocked?: (aimYaw: number) => void;
}

export interface AiCombatBrainParams {
  dt: number;
  actor: DiscipleCombatState;
  v: VillagerEntity;
  d: DiscipleData;
  vsIdx: number;
  posX: number;
  surfaceY: number;
  posZ: number;
  yaw: number;
  aimTargetYaw: number;
  wProf: WeaponCombatProfile;
  atkSpd: DiscipleAttackSpeedProfile;
  defProf: DiscipleDefenseProfile;
  chargeHoldDuration: number;
  facingTarget: boolean;
  threatWindup: boolean;
  allowGuard?: boolean;
  allowJumpHop?: boolean;
  comboPauseRange?: readonly [number, number];
  interHitRange?: readonly [number, number];
  chargeEndPauseRange?: readonly [number, number];
  chargeAnimMul?: number;
  fallbackAuraColor?: number;
  env: CombatBrainEnv;
  syncGuardTargets?: SharedGuardSyncTarget[];
  pickReadySkill: () => { skill: LineageSkillDef; slotIdx: number } | null;
  onGuardStarted?: () => void;
  onChargeChannelTick?: (progress01: number) => void;
  onChargeConsumed?: () => void;
  onChargeStepHop?: (isFinisher: boolean) => void;
  onUltJump?: () => void;
  onSkillStarted?: (skill: LineageSkillDef, slotIdx: number) => void;
}

export interface ActiveSwingStepResult {
  impactTriggered: boolean;
  finished: boolean;
  progress: number;
  hitAt: number;
  lungeSpeed: number;
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/**
 * Single shared skill animation duration multiplier across all combat arenas.
 */
export function getSkillDurationMul(ln: number, sk: LineageSkillDef | null | undefined): number {
  if (!sk) return 1;
  if (sk.slot === 'ult') {
    if (ln === 4 || ln === 8) return 1.62;
    if (ln === 1 || ln === 3 || ln === 5 || ln === 7 || ln === 10) return 1.7;
    if (ln === 12) return 1.78;
    return 1.8;
  }
  if (sk.slot === 's2') return ln === 2 || ln === 3 || ln === 6 || ln === 9 || ln === 12 ? 1.18 : 1.12;
  return 0.98;
}

export function getDiscipleMoveLabel(
  d: DiscipleData,
  wProf: WeaponCombatProfile,
  moveId: number
): string {
  return wProf.moves[moveId] || (LN_MOVES[d.ln] || LN_MOVES[-1])[moveId] || wProf.label || 'โจมตี';
}

export function computeSkillCooldown(sk: LineageSkillDef, skillCdScale: number): number {
  const clampedScale = Math.max(
    COMBAT_BRAIN_TUNING.SKILL_CD_SCALE_MIN,
    Math.min(COMBAT_BRAIN_TUNING.SKILL_CD_SCALE_MAX, skillCdScale)
  );
  return Math.max(COMBAT_BRAIN_TUNING.MIN_SKILL_CD, sk.cd * clampedScale);
}

export function shouldHoldCombatFooting(actor: DiscipleCombatState): boolean {
  return (
    (actor.swt || 0) > 0.005 ||
    !!actor.chargeHold ||
    !!actor.chargeSeq ||
    (actor.guardT || 0) > 0 ||
    (actor.postCombatPauseT || 0) > 0
  );
}

export function resetCombatAttackState(
  actor: DiscipleCombatState,
  mc?: ManualControlState | null
): void {
  actor.swt = 0;
  actor.combo = 0;
  actor.cd = 0;
  actor.phaseSpec = null;
  actor.lungeDone = false;
  actor.pendingSkill = null;
  actor.pendingSkillIdx = -1;
  actor.pendingSkillSlot = null;
  actor.pendingCharge = false;
  actor.isSkill = false;
  actor.chargeHold = false;
  actor.chargeT = 0;
  actor.chargeDur = 0;
  actor.chargeFxCd = 0;
  actor.chargeSeq = null;
  actor.chargeStepIdx = 0;
  actor.comboPause = 0;
  if (mc) {
    mc.combatPhase = 'idle';
    mc.lateRecoveryCancel = false;
  }
}

export function activateDiscipleGuard(
  actor: DiscipleCombatState,
  v: VillagerEntity,
  d: DiscipleData,
  vsIdx: number,
  posX: number,
  surfaceY: number,
  posZ: number,
  yaw: number,
  defProf: DiscipleDefenseProfile,
  env: CombatBrainEnv,
  syncTargets?: SharedGuardSyncTarget[],
  announcePop = true
): void {
  actor.sectCombatHoldT = COMBAT_BRAIN_TUNING.WEAPON_HOLD_SEC;
  actor.guardDur = defProf.guardDur;
  actor.guardT = defProf.guardDur;
  actor.guardCdMax = defProf.guardCd;
  actor.guardCd = defProf.guardCd;
  actor.guardFxCd = 0;
  actor.readyT = 0;
  actor.cd = Math.max(actor.cd || 0, 0.14);

  v.guardDur = defProf.guardDur;
  v.guardT = defProf.guardDur;
  v.guardCdMax = defProf.guardCd;
  v.guardCd = defProf.guardCd;
  if (syncTargets) {
    for (let i = 0; i < syncTargets.length; i++) {
      const t = syncTargets[i];
      t.guardDur = defProf.guardDur;
      t.guardT = defProf.guardDur;
      t.guardCdMax = defProf.guardCd;
      t.guardCd = defProf.guardCd;
    }
  }
  v.atkMove = { name: '🛡️ ตั้งท่าป้องกัน', t: defProf.guardDur, hv: false };

  if (env.visible && !env.far) {
    const gCol = d.ln === 1 ? 0xffd24c : 0x6ce8ff;
    const gKey = `g:${vsIdx}`;
    env.fx.guardBarrier(posX, surfaceY, posZ, gCol, yaw, defProf.guardDur, gKey);
    env.fx.flash(posX, surfaceY + 0.48, posZ, gCol, 0.42, 0.16);
    env.sfx('guard_cast', posX, posZ, { vol: 0.72, pitch: 1.05 });
    if (announcePop) env.pop(posX, posZ, '🛡️ ตั้งท่าป้องกัน!');
  }
}

export function syncActiveDiscipleGuard(
  dt: number,
  actor: DiscipleCombatState,
  v: VillagerEntity,
  d: DiscipleData,
  vsIdx: number,
  posX: number,
  surfaceY: number,
  posZ: number,
  yaw: number,
  env: CombatBrainEnv,
  emitPulseShard: boolean
): void {
  actor.readyT = 0;
  actor.cd = Math.max(actor.cd || 0, 0.12);
  v.guardT = actor.guardT || 0;
  v.atkMove = {
    name: '🛡️ ตั้งท่าป้องกัน',
    t: Math.max(0.25, actor.guardT || 0),
    hv: false,
  };
  const gKey = `g:${vsIdx}`;
  if (env.visible && !env.far) {
    env.fx.syncGuardBarrier(gKey, posX, surfaceY, posZ);
    if (emitPulseShard) {
      actor.guardFxCd = (actor.guardFxCd || 0) - dt;
      if (actor.guardFxCd <= 0) {
        actor.guardFxCd = COMBAT_BRAIN_TUNING.GUARD_PULSE_CD;
        const gCol = d.ln === 1 ? 0xffd24c : 0x6ce8ff;
        env.fx.guardPulseShard(posX, surfaceY, posZ, gCol, yaw);
      }
    }
  } else {
    env.fx.cancelGuardBarrier(gKey);
  }
}

/**
 * Advances an active swing (`actor.swt > 0`), evaluates `hitPeakOf`,
 * updates manual combat phase/lunge flags, and tells the arena when the
 * exact impact frame occurs (`impactTriggered = true`).
 */
export function advanceActiveCombatSwing(
  dt: number,
  actor: DiscipleCombatState,
  d: DiscipleData,
  wProf: WeaponCombatProfile,
  isManual: boolean,
  mc?: ManualControlState | null,
  isAirborne = false,
  onImpact?: () => void
): ActiveSwingStepResult {
  const result: ActiveSwingStepResult = {
    impactTriggered: false,
    finished: false,
    progress: 0,
    hitAt: 0.4,
    lungeSpeed: 0,
  };
  if ((actor.swt || 0) <= 0.005) {
    if (isManual && mc && !actor.chargeSeq) {
      mc.combatPhase = 'idle';
      mc.lateRecoveryCancel = false;
      actor.phaseSpec = null;
      actor.lungeDone = false;
    }
    return result;
  }

  const inHitstop = isManual && !!mc && mc.hitstopT > 0;
  const heroDt = inHitstop ? 0 : dt;
  actor.swt = Math.max(0, (actor.swt || 0) - heroDt);

  const pp = 1 - actor.swt / Math.max(0.08, actor.swD || 0.4);
  const chargeStep =
    actor.pendingCharge && actor.chargeSeq ? actor.chargeSeq[actor.chargeStepIdx ?? 0] : undefined;
  const activeChoreo = (chargeStep ? chargeStep.choreo : wProf.specialAttack.choreo) as WeaponSpecialChoreo;
  const animGroup = getWeaponAnimGroup(d);
  const hitAt =
    (isManual ? actor.phaseSpec?.hitAt : undefined) ??
    hitPeakOf(
      actor.combo || 0,
      animGroup,
      d.ln,
      actor.pendingSkill?.slot ?? actor.pendingSkillSlot ?? null,
      !!actor.pendingCharge,
      activeChoreo
    );
  const activeEndAt = actor.phaseSpec?.activeEndAt ?? Math.min(0.9, hitAt + 0.16);

  result.progress = pp;
  result.hitAt = hitAt;

  if (isManual && mc) {
    const phaseNow = evalCombatPhaseFromProgress(pp, hitAt, activeEndAt);
    mc.combatPhase = phaseNow;
    mc.lateRecoveryCancel =
      phaseNow === 'recovery' &&
      (pp - activeEndAt) / Math.max(0.01, 1 - activeEndAt) >=
        COMBAT_PHYSICS_CONFIG.LATE_RECOVERY_DASH_CANCEL_FRAC;
    if (phaseNow === 'active' && !actor.lungeDone) {
      actor.lungeDone = true;
      result.lungeSpeed = (actor.phaseSpec?.lungeSpeed ?? 2.35) * (isAirborne ? 0.58 : 1);
    }
  }

  if (pp >= hitAt && !actor.drawn) {
    actor.drawn = 1;
    result.impactTriggered = true;
    onImpact?.();
  }

  if (actor.swt <= 0) {
    result.finished = true;
    actor.swt = 0;
    if (!actor.chargeSeq) {
      actor.combo = 0;
      actor.pendingSkill = null;
      actor.pendingSkillIdx = -1;
      actor.pendingSkillSlot = null;
      actor.pendingCharge = false;
      actor.isSkill = false;
      actor.phaseSpec = null;
      actor.lungeDone = false;
      if (isManual && mc) {
        mc.combatPhase = 'idle';
        mc.lateRecoveryCancel = false;
      }
    }
  }

  return result;
}

/**
 * Unified Manual Combat Action Dispatcher shared across Monster Island, Eternal Tower,
 * and Grand Eclipse Isle.
 */
export function stepManualCombatBrain(params: ManualCombatBrainParams): void {
  const {
    dt,
    actor,
    v,
    d,
    mc,
    vsIdx,
    posX,
    surfaceY,
    posZ,
    yaw,
    aimTargetYaw,
    wProf,
    atkSpd,
    defProf,
    skCds,
    env,
    isAirborne = false,
    allowJumpHop = true,
    allowGuardPulse = false,
    fallbackAuraColor,
    syncGuardTargets,
    onGuardStarted,
    onChargeConsumed,
    onAimLocked,
  } = params;

  const heroDt = mc.hitstopT > 0 && (actor.swt || 0) > 0 ? 0 : dt;
  actor.readyT = 0;
  actor.chargeHold = false;
  actor.comboPause = 0;
  actor.cd = Math.max(0, (actor.cd || 0) - heroDt);
  if ((actor.swt || 0) <= 0 && (actor.guardT || 0) <= 0 && !actor.chargeSeq) {
    actor.sectCombatHoldT = Math.max(0, (actor.sectCombatHoldT || 0) - dt);
  }

  const canCancelBasic =
    (actor.swt || 0) > 0 &&
    !actor.isSkill &&
    !actor.pendingCharge &&
    !actor.chargeSeq;

  // 1. Guard Request (can cancel non-skill, non-charge basic swings immediately)
  if (
    mc.reqGuardT > 0 &&
    (actor.guardT || 0) <= 0 &&
    (actor.guardCd || 0) <= 0.05 &&
    ((actor.swt || 0) <= 0 || canCancelBasic) &&
    !actor.chargeSeq
  ) {
    if (canCancelBasic) {
      actor.swt = 0;
      actor.cd = 0;
      actor.phaseSpec = null;
      actor.lungeDone = false;
      mc.combatPhase = 'idle';
      mc.lateRecoveryCancel = false;
    }
    clearManualBuffer(mc);
    activateDiscipleGuard(
      actor,
      v,
      d,
      vsIdx,
      posX,
      surfaceY,
      posZ,
      yaw,
      defProf,
      env,
      syncGuardTargets,
      true
    );
    onGuardStarted?.();
  }

  // 2. Active Guard Sync
  if ((actor.guardT || 0) > 0 && (actor.swt || 0) <= 0) {
    syncActiveDiscipleGuard(
      dt,
      actor,
      v,
      d,
      vsIdx,
      posX,
      surfaceY,
      posZ,
      yaw,
      env,
      allowGuardPulse
    );
    return;
  }

  // 3. Continue Charged 3-step Combo Chain
  if (actor.chargeSeq && (actor.swt || 0) <= 0) {
    const spec = wProf.specialAttack;
    const nextIdx = (actor.chargeStepIdx ?? 0) + 1;
    if (nextIdx < actor.chargeSeq.length) {
      const step = actor.chargeSeq[nextIdx];
      const isFinisher = nextIdx === actor.chargeSeq.length - 1;
      const phaseSpec = resolveAttackPhaseSpec(
        step.moveId,
        undefined,
        true,
        isFinisher,
        atkSpd.animScale * COMBAT_BRAIN_TUNING.MANUAL_CHARGE_ANIM_MUL * step.durMul
      );
      actor.chargeStepIdx = nextIdx;
      actor.combo = step.moveId;
      actor.pendingSkill = null;
      actor.pendingSkillIdx = -1;
      actor.pendingSkillSlot = null;
      actor.pendingCharge = true;
      actor.isSkill = false;
      actor.sectCombatHoldT = COMBAT_BRAIN_TUNING.WEAPON_HOLD_SEC;
      actor.swD = actor.swt = phaseSpec.totalDur;
      actor.cd = phaseSpec.totalDur;
      actor.phaseSpec = phaseSpec;
      actor.lungeDone = false;
      actor.drawn = 0;
      mc.combatPhase = 'startup';
      mc.lateRecoveryCancel = false;
      onAimLocked?.(aimTargetYaw);
      if (allowJumpHop && step.hop && !isAirborne && (actor.jumpT || 0) <= 0.05) {
        actor.jumpDur = Math.max(0.56, Math.min(0.76, phaseSpec.totalDur * 1.1));
        actor.jumpT = actor.jumpDur;
        actor.jumpH = isFinisher ? 0.68 : 0.48;
        actor.jumpType = step.choreo === 'cleave' ? 'slam' : 'leap';
        if (env.visible && !env.far) {
          env.fx.jumpWind(posX, surfaceY + 0.04, posZ, 0xe4f7ff, 0.5, 'takeoff');
          env.sfx('jump', posX, posZ, { vol: 0.42 });
        }
      }
      const tag = isFinisher
        ? `${nextIdx + 1}/${actor.chargeSeq.length} ปิดฉาก`
        : `${nextIdx + 1}/${actor.chargeSeq.length}`;
      v.atkMove = {
        name: `${spec.icon} [${tag}] ${spec.name}`,
        t: Math.max(actor.swD + 0.35, 0.88),
        hv: true,
        isCharged: true,
      };
    } else {
      actor.chargeSeq = null;
      actor.chargeStepIdx = 0;
      actor.pendingCharge = false;
      actor.phaseSpec = null;
      actor.lungeDone = false;
      mc.combatPhase = 'idle';
      mc.lateRecoveryCancel = false;
    }
    return;
  }

  // 4. Skill Request (can cancel non-skill, non-charge basic swings immediately)
  if (
    mc.reqSkillT > 0 &&
    ((actor.swt || 0) <= 0 || canCancelBasic) &&
    !actor.chargeSeq
  ) {
    const skillSlotIdx = mc.reqSkillIdx;
    const kit = d.ln >= 0 ? LINEAGE_KITS[d.ln] : null;
    const sk = kit?.actives[skillSlotIdx];
    if (sk && d.ln >= 0 && d.lv >= sk.unlockLv && (skCds[skillSlotIdx] || 0) <= 0.05) {
      clearManualBuffer(mc);
      skCds[skillSlotIdx] = computeSkillCooldown(sk, atkSpd.skillCdScale);
      const phaseSpec = resolveAttackPhaseSpec(
        sk.moveId,
        sk.slot,
        false,
        sk.slot === 'ult',
        atkSpd.animScale * getSkillDurationMul(d.ln, sk)
      );
      actor.combo = sk.moveId;
      actor.pendingSkill = sk;
      actor.pendingSkillIdx = skillSlotIdx;
      actor.pendingSkillSlot = sk.slot;
      actor.pendingCharge = false;
      actor.isSkill = true;
      actor.sectCombatHoldT = COMBAT_BRAIN_TUNING.WEAPON_HOLD_SEC;
      actor.swD = actor.swt = phaseSpec.totalDur;
      actor.cd = phaseSpec.totalDur;
      actor.phaseSpec = phaseSpec;
      actor.lungeDone = false;
      actor.drawn = 0;
      mc.combatPhase = 'startup';
      mc.lateRecoveryCancel = false;
      mc.aimYaw = aimTargetYaw;
      onAimLocked?.(aimTargetYaw);
      if (allowJumpHop && sk.slot === 'ult' && !isAirborne && (actor.jumpT || 0) <= 0.05) {
        actor.jumpDur = Math.max(0.86, Math.min(1.22, phaseSpec.totalDur * 1.12));
        actor.jumpT = actor.jumpDur;
        actor.jumpH = 1.04;
        actor.jumpType = 'slam';
        if (env.visible && !env.far) {
          env.fx.jumpWind(posX, surfaceY + 0.04, posZ, 0xe4f7ff, 0.72, 'takeoff');
          env.sfx('jump', posX, posZ, { vol: 0.56 });
        }
      }
      if (env.visible && !env.far) {
        const auraCol =
          actor.wFxColor ??
          getWeaponFxColor(d) ??
          fallbackAuraColor ??
          (d.ln >= 0 ? LN[d.ln].c : 0xffe07a);
        env.fx.flash(posX, surfaceY + 0.58, posZ, auraCol, sk.slot === 'ult' ? 1.15 : 0.52, 0.24);
        env.sfx(getLineageSkillSfx(d.ln), posX, posZ, {
          vol: 0.84,
          pitch: sk.slot === 'ult' ? 0.88 : 1.08,
        });
        if (sk.slot === 'ult') {
          const auraDur = Math.max(1.48, actor.swt + 0.65);
          env.fx.ultimateAura(posX, surfaceY, posZ, auraCol, 'ult', aimTargetYaw, auraDur, `u:${vsIdx}`);
          env.sfx('charge_ready', posX, posZ, { vol: 0.82, pitch: 1.04 });
        }
      }
      v.atkMove = {
        name: sk.name,
        t: Math.max(actor.swD + 0.25, 0.78),
        hv: sk.slot === 'ult',
        skillSlot: sk.slot,
      };
      return;
    }
    if (!sk || d.ln < 0 || d.lv < sk.unlockLv) {
      mc.reqSkillT = 0;
      if (mc.bufferedAction === 'skill') {
        mc.bufferedAction = null;
        mc.bufferedSkillIdx = -1;
      }
    }
  }

  // 5. Basic Weapon Combo OR Charged Combo Request
  if (mc.reqAtkT > 0 && (actor.swt || 0) <= 0 && (actor.cd || 0) <= 0 && !actor.chargeSeq) {
    clearManualBuffer(mc);
    mc.aimYaw = aimTargetYaw;
    onAimLocked?.(aimTargetYaw);
    if ((actor.chg || 0) >= atkSpd.chargeStacks && wProf.specialAttack) {
      actor.chg = 0;
      onChargeConsumed?.();
      const spec = wProf.specialAttack;
      const chain = pickChargedComboChain(spec.choreo);
      const first = chain[0];
      const phaseSpec = resolveAttackPhaseSpec(
        first.moveId,
        undefined,
        true,
        chain.length <= 1,
        atkSpd.animScale * COMBAT_BRAIN_TUNING.MANUAL_CHARGE_ANIM_MUL * first.durMul
      );
      actor.chargeSeq = chain;
      actor.chargeStepIdx = 0;
      actor.combo = first.moveId;
      actor.pendingSkill = null;
      actor.pendingSkillIdx = -1;
      actor.pendingSkillSlot = null;
      actor.pendingCharge = true;
      actor.isSkill = false;
      actor.sectCombatHoldT = COMBAT_BRAIN_TUNING.WEAPON_HOLD_SEC;
      actor.swD = actor.swt = phaseSpec.totalDur;
      actor.cd = phaseSpec.totalDur;
      actor.phaseSpec = phaseSpec;
      actor.lungeDone = false;
      actor.drawn = 0;
      mc.combatPhase = 'startup';
      mc.lateRecoveryCancel = false;
      if (allowJumpHop && first.hop && !isAirborne && (actor.jumpT || 0) <= 0.05) {
        actor.jumpDur = Math.max(0.56, Math.min(0.76, phaseSpec.totalDur * 1.1));
        actor.jumpT = actor.jumpDur;
        actor.jumpH = chain.length <= 1 ? 0.68 : 0.48;
        actor.jumpType = first.choreo === 'cleave' ? 'slam' : 'leap';
        if (env.visible && !env.far) {
          env.fx.jumpWind(posX, surfaceY + 0.04, posZ, 0xe4f7ff, 0.5, 'takeoff');
          env.sfx('jump', posX, posZ, { vol: 0.42 });
        }
      }
      v.atkMove = {
        name: `${spec.icon} [1/${chain.length}] ${spec.name}`,
        t: Math.max(actor.swD + 0.35, 0.88),
        hv: true,
        isCharged: true,
      };
      if (env.visible && !env.far) {
        const auraCol =
          actor.wFxColor ??
          getWeaponFxColor(d) ??
          fallbackAuraColor ??
          (d.ln >= 0 ? LN[d.ln].c : 0xffd24c);
        env.fx.ultimateAura(posX, surfaceY, posZ, auraCol, 'charge', aimTargetYaw, 1.1, `u:${vsIdx}`);
        env.fx.flash(posX, surfaceY + 0.56, posZ, auraCol, 0.78, 0.22);
        env.sfx('charge_ready', posX, posZ, { vol: 0.8, pitch: 1.06 });
        env.pop(posX, posZ, `⚡ คอมโบชาร์จ! ${spec.name}`);
      }
    } else {
      if (!actor.ch || (actor.ci || 0) >= actor.ch.length) {
        actor.ch = pickWeaponCombo(d);
        actor.ci = 0;
      }
      const nextCi = actor.ci || 0;
      const id = actor.ch[nextCi];
      actor.ci = nextCi + 1;
      const isFinisher = actor.ci >= actor.ch.length;
      const phaseSpec = resolveAttackPhaseSpec(
        id,
        undefined,
        false,
        isFinisher,
        atkSpd.animScale * COMBAT_BRAIN_TUNING.MANUAL_BASIC_ANIM_MUL
      );
      actor.combo = id;
      actor.pendingSkill = null;
      actor.pendingSkillIdx = -1;
      actor.pendingSkillSlot = null;
      actor.pendingCharge = false;
      actor.isSkill = false;
      actor.sectCombatHoldT = COMBAT_BRAIN_TUNING.WEAPON_HOLD_SEC;
      actor.swD = actor.swt = phaseSpec.totalDur;
      actor.cd = phaseSpec.totalDur;
      actor.phaseSpec = phaseSpec;
      actor.lungeDone = false;
      actor.drawn = 0;
      mc.combatPhase = 'startup';
      mc.lateRecoveryCancel = false;
      v.atkMove = {
        name: getDiscipleMoveLabel(d, wProf, id),
        t: Math.max(actor.swD + 0.25, 0.72),
        hv: id === 2 || id === 4 || id === 5 || isFinisher,
      };
    }
  }
}

/**
 * Unified Auto-Combat AI Brain shared across Monster Island, Eternal Tower,
 * and Grand Eclipse Isle.
 */
export function stepAiCombatBrain(params: AiCombatBrainParams): void {
  const {
    dt,
    actor,
    v,
    d,
    vsIdx,
    posX,
    surfaceY,
    posZ,
    yaw,
    aimTargetYaw,
    wProf,
    atkSpd,
    defProf,
    chargeHoldDuration,
    facingTarget,
    threatWindup,
    allowGuard = true,
    allowJumpHop = true,
    comboPauseRange = [COMBAT_BRAIN_TUNING.AI_COMBO_PAUSE_MIN, COMBAT_BRAIN_TUNING.AI_COMBO_PAUSE_MAX],
    interHitRange = [COMBAT_BRAIN_TUNING.AI_INTER_HIT_MIN, COMBAT_BRAIN_TUNING.AI_INTER_HIT_MAX],
    chargeEndPauseRange = [
      COMBAT_BRAIN_TUNING.AI_CHARGE_END_PAUSE_MIN,
      COMBAT_BRAIN_TUNING.AI_CHARGE_END_PAUSE_MAX,
    ],
    chargeAnimMul = COMBAT_BRAIN_TUNING.AI_CHARGE_ANIM_MUL,
    fallbackAuraColor,
    env,
    syncGuardTargets,
    pickReadySkill,
    onGuardStarted,
    onChargeChannelTick,
    onChargeConsumed,
    onChargeStepHop,
    onUltJump,
    onSkillStarted,
  } = params;

  // 1. Reactive Auto-Guard against imminent telegraphed enemy strikes
  if (
    allowGuard &&
    (actor.guardT || 0) <= 0 &&
    (actor.guardCd || 0) <= 0.05 &&
    (actor.swt || 0) <= 0 &&
    !actor.chargeHold &&
    !actor.chargeSeq &&
    (actor.jumpT || 0) <= 0 &&
    threatWindup
  ) {
    activateDiscipleGuard(
      actor,
      v,
      d,
      vsIdx,
      posX,
      surfaceY,
      posZ,
      yaw,
      defProf,
      env,
      syncGuardTargets,
      true
    );
    onGuardStarted?.();
  }

  // 2. Arrival Readiness Beat
  if ((actor.readyT || 0) > 0 && !actor.chargeHold && (actor.guardT || 0) <= 0) {
    actor.readyT = Math.max(0, (actor.readyT || 0) - dt);
    return;
  }

  // 3. Active Guard Stance
  if ((actor.guardT || 0) > 0 && (actor.swt || 0) <= 0 && !actor.chargeHold) {
    syncActiveDiscipleGuard(
      dt,
      actor,
      v,
      d,
      vsIdx,
      posX,
      surfaceY,
      posZ,
      yaw,
      env,
      true
    );
    return;
  }

  // 4. Advance Multi-Step Charged Weapon Combo Chain
  if (actor.chargeSeq && (actor.swt || 0) <= 0) {
    const spec = wProf.specialAttack;
    const nextIdx = (actor.chargeStepIdx ?? 0) + 1;
    if (nextIdx < actor.chargeSeq.length) {
      const step = actor.chargeSeq[nextIdx];
      const M = MV[step.moveId] || MV[2];
      const isFinisher = nextIdx === actor.chargeSeq.length - 1;
      actor.chargeStepIdx = nextIdx;
      actor.combo = step.moveId;
      actor.pendingSkill = null;
      actor.pendingSkillIdx = -1;
      actor.pendingSkillSlot = null;
      actor.pendingCharge = true;
      actor.isSkill = false;
      actor.sectCombatHoldT = COMBAT_BRAIN_TUNING.WEAPON_HOLD_SEC;
      actor.swD = actor.swt = Math.max(0.24, M.d * atkSpd.animScale * chargeAnimMul * step.durMul);
      if (allowJumpHop && (actor.jumpT || 0) <= 0.06 && step.hop) {
        const jDur = Math.max(0.74, Math.min(1.06, actor.swt * 1.1));
        actor.jumpDur = jDur;
        actor.jumpT = jDur;
        actor.jumpH = isFinisher ? 0.72 : 0.52;
        actor.jumpType = step.choreo === 'cleave' ? 'slam' : 'leap';
        onChargeStepHop?.(isFinisher);
        if (env.visible && !env.far) {
          const hopCol = fallbackAuraColor ?? (d.ln >= 0 ? LN[d.ln].c : 0xe4f7ff);
          env.fx.jumpWind(posX, surfaceY + 0.04, posZ, hopCol, 0.52, 'takeoff');
          env.sfx('jump', posX, posZ, { vol: 0.56 });
        }
      }
      actor.cd = actor.swt;
      actor.comboPause = 0;
      actor.drawn = 0;
      const tag = isFinisher
        ? `${nextIdx + 1}/${actor.chargeSeq.length} ปิดฉาก`
        : `${nextIdx + 1}/${actor.chargeSeq.length}`;
      v.atkMove = {
        name: `${spec.icon} [${tag}] ${spec.name}`,
        t: Math.max(actor.swD + 0.35, 0.88),
        hv: true,
        isCharged: true,
      };
    } else {
      actor.chargeSeq = null;
      actor.chargeStepIdx = 0;
      actor.pendingCharge = false;
      actor.comboPause =
        randRange(chargeEndPauseRange[0], chargeEndPauseRange[1]) * atkSpd.intervalScale;
    }
    return;
  }

  // 5. Channeling Charge Hold -> Launch Charged Combo Chain
  if (actor.chargeHold && (actor.swt || 0) <= 0) {
    actor.readyT = 0;
    actor.comboPause = 0;
    actor.cd = 0;
    actor.sectCombatHoldT = COMBAT_BRAIN_TUNING.WEAPON_HOLD_SEC;
    const spec = wProf.specialAttack;
    const dur = actor.chargeDur || chargeHoldDuration;
    actor.chargeDur = dur;
    actor.chargeT = Math.min(dur, (actor.chargeT || 0) + dt);
    const pChg = Math.max(0, Math.min(1, actor.chargeT / Math.max(0.1, dur)));
    actor.chargeFxCd = (actor.chargeFxCd || 0) - dt;
    if (actor.chargeFxCd <= 0) {
      actor.chargeFxCd = pChg >= 0.72 ? 0.28 : 0.42;
      if (env.visible && !env.far) {
        onChargeChannelTick?.(pChg);
      }
    }
    v.atkMove = {
      name: `${spec.icon} ${spec.name}`,
      t: 0.35,
      hv: false,
      isCharging: true,
    };
    if (actor.chargeT >= dur && facingTarget) {
      actor.chargeHold = false;
      actor.chargeT = 0;
      actor.chargeDur = 0;
      actor.chargeFxCd = 0;
      actor.chg = 0;
      onChargeConsumed?.();
      const chain = pickChargedComboChain(spec.choreo);
      const first = chain[0];
      const M = MV[first.moveId] || MV[2];
      actor.chargeSeq = chain;
      actor.chargeStepIdx = 0;
      actor.combo = first.moveId;
      actor.pendingSkill = null;
      actor.pendingSkillIdx = -1;
      actor.pendingSkillSlot = null;
      actor.pendingCharge = true;
      actor.isSkill = false;
      actor.swD = actor.swt = Math.max(0.24, M.d * atkSpd.animScale * chargeAnimMul * first.durMul);
      if (allowJumpHop && (actor.jumpT || 0) <= 0.06 && first.hop) {
        const jDur = Math.max(0.74, Math.min(1.04, actor.swt * 1.08));
        actor.jumpDur = jDur;
        actor.jumpT = jDur;
        actor.jumpH = chain.length <= 1 ? 0.68 : 0.54;
        actor.jumpType = first.choreo === 'cleave' ? 'slam' : 'leap';
        onChargeStepHop?.(chain.length <= 1);
        if (env.visible && !env.far) {
          const hopCol = fallbackAuraColor ?? (d.ln >= 0 ? LN[d.ln].c : 0xe4f7ff);
          env.fx.jumpWind(posX, surfaceY + 0.04, posZ, hopCol, 0.52, 'takeoff');
          env.sfx('jump', posX, posZ, { vol: 0.56 });
        }
      }
      actor.cd = actor.swt;
      actor.comboPause = 0;
      actor.drawn = 0;
      v.atkMove = {
        name: `${spec.icon} [1/${chain.length}] ${spec.name}`,
        t: Math.max(actor.swD + 0.35, 0.88),
        hv: true,
        isCharged: true,
      };
      if (env.visible && !env.far) {
        const auraCol =
          actor.wFxColor ??
          getWeaponFxColor(d) ??
          fallbackAuraColor ??
          (d.ln >= 0 ? LN[d.ln].c : 0xffd24c);
        let totalChargeDur = 0;
        for (let ci = 0; ci < chain.length; ci++) {
          totalChargeDur += (MV[chain[ci].moveId]?.d || 0.5) * atkSpd.animScale * chargeAnimMul * chain[ci].durMul;
        }
        env.fx.ultimateAura(
          posX,
          surfaceY,
          posZ,
          auraCol,
          'charge',
          aimTargetYaw,
          Math.max(0.85, Math.min(1.55, totalChargeDur + 0.25)),
          `u:${vsIdx}`
        );
        env.fx.flash(posX, surfaceY + 0.56, posZ, auraCol, 0.72, 0.22);
        env.sfx('charge_ready', posX, posZ, { vol: 0.76, pitch: 1.06 });
        env.pop(posX, posZ, `⚡ คอมโบชาร์จ! ${spec.name}`);
      }
    }
    return;
  }

  // 6. Start Charge Hold When Charge Stacks Are Full
  if (
    (actor.chg || 0) >= atkSpd.chargeStacks &&
    (actor.swt || 0) <= 0 &&
    !actor.pendingCharge &&
    !actor.chargeSeq &&
    facingTarget &&
    wProf.specialAttack
  ) {
    const spec = wProf.specialAttack;
    actor.chargeHold = true;
    actor.chargeT = 0.001;
    actor.chargeDur = chargeHoldDuration;
    actor.chargeFxCd = 0;
    actor.readyT = 0;
    actor.comboPause = 0;
    actor.cd = 0;
    actor.sectCombatHoldT = COMBAT_BRAIN_TUNING.WEAPON_HOLD_SEC;
    v.atkMove = {
      name: `${spec.icon} ${spec.name}`,
      t: chargeHoldDuration + 0.35,
      hv: false,
      isCharging: true,
    };
    if (env.visible && !env.far) {
      env.pop(posX, posZ, `⏳ ชาร์จพลัง: ${spec.name}`);
    }
    return;
  }

  // 7. Calm Post-Kill Beat & Inter-Combo Pause
  if ((actor.postCombatPauseT || 0) > 0) {
    return;
  }
  if ((actor.comboPause || 0) > 0) {
    actor.comboPause = Math.max(0, (actor.comboPause || 0) - dt);
    return;
  }

  // 8. Start Next Skill or Weapon Combo Chain Swing
  actor.cd = Math.max(0, (actor.cd || 0) - dt);
  if (actor.cd <= 0 && (actor.swt || 0) <= 0 && facingTarget) {
    const picked = pickReadySkill();
    const activeSkill = picked?.skill ?? null;
    const activeSlotIdx = picked?.slotIdx ?? -1;

    if (!actor.ch || (actor.ci || 0) >= actor.ch.length) {
      actor.ch = pickWeaponCombo(d);
      actor.ci = 0;
    }
    const nextCi = actor.ci || 0;
    const id = activeSkill ? activeSkill.moveId : actor.ch[nextCi];
    if (!activeSkill) {
      actor.ci = nextCi + 1;
    }
    const M = MV[id] || MV[0];
    const isEnd = (actor.ci || 0) >= actor.ch.length;

    actor.combo = id;
    actor.pendingSkill = activeSkill;
    actor.pendingSkillIdx = activeSlotIdx;
    actor.pendingSkillSlot = activeSkill?.slot ?? null;
    actor.pendingCharge = false;
    actor.isSkill = Boolean(activeSkill);
    actor.sectCombatHoldT = COMBAT_BRAIN_TUNING.WEAPON_HOLD_SEC;
    actor.swD = actor.swt = Math.max(
      0.24,
      M.d * atkSpd.animScale * getSkillDurationMul(d.ln, activeSkill)
    );
    actor.drawn = 0;

    if (activeSkill) {
      onSkillStarted?.(activeSkill, activeSlotIdx);
    }

    if (allowJumpHop && (actor.jumpT || 0) <= 0.06 && activeSkill?.slot === 'ult') {
      const jDur = Math.max(0.92, Math.min(1.32, actor.swt * 1.16));
      actor.jumpDur = jDur;
      actor.jumpT = jDur;
      actor.jumpH = 1.06;
      actor.jumpType = 'slam';
      onUltJump?.();
      if (env.visible && !env.far) {
        const col = fallbackAuraColor ?? (d.ln >= 0 ? LN[d.ln].c : 0xe4f7ff);
        env.fx.jumpWind(posX, surfaceY + 0.04, posZ, col, 0.74, 'takeoff');
        env.sfx('jump', posX, posZ, { vol: 0.66 });
      }
    }

    if (isEnd || activeSkill) {
      actor.cd = actor.swt;
      actor.comboPause =
        actor.swt + randRange(comboPauseRange[0], comboPauseRange[1]) * atkSpd.intervalScale;
    } else {
      actor.cd =
        actor.swt + randRange(interHitRange[0], interHitRange[1]) * atkSpd.intervalScale;
    }

    if (env.visible && !env.far && activeSkill?.slot === 'ult') {
      const auraCol =
        actor.wFxColor ??
        getWeaponFxColor(d) ??
        fallbackAuraColor ??
        (d.ln >= 0 ? LN[d.ln].c : 0xffe07a);
      const auraDur = Math.max(1.48, actor.swt + 0.65);
      env.fx.ultimateAura(posX, surfaceY, posZ, auraCol, 'ult', aimTargetYaw, auraDur, `u:${vsIdx}`);
      env.sfx('charge_ready', posX, posZ, { vol: 0.82, pitch: 1.04 });
    }

    v.atkMove = {
      name: activeSkill ? activeSkill.name : getDiscipleMoveLabel(d, wProf, id),
      t: Math.max(actor.swD + 0.25, 0.78),
      hv: activeSkill ? activeSkill.slot === 'ult' : id === 2 || id === 4 || id === 5,
      skillSlot: activeSkill?.slot,
    };
  }
}
