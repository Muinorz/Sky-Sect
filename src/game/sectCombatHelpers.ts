import type { SfxKey, SfxOptions } from './audio';
import { LINEAGE_KITS } from './constants';
import type { FxSystem } from './models/fx';
import type { LineageSkillDef } from '../types/game';

export type RaidMinionGrade = 'weak' | 'normal' | 'fierce' | 'brutal';

export interface RaidMinionTierMeta {
  grade: RaidMinionGrade;
  hpMul: number;
  atkMul: number;
  defMul: number;
  scaleMul: number;
  expMul: number;
  dropBonus: number;
  recoverMul: number;
  comboChance: number;
  icon: string;
  name: string;
  shortName: string;
  isElite: boolean;
}

const RAID_MINION_TIER_META: Record<RaidMinionGrade, RaidMinionTierMeta> = {
  weak: {
    grade: 'weak',
    hpMul: 0.45,
    atkMul: 0.48,
    defMul: 0.55,
    scaleMul: 0.84,
    expMul: 0.7,
    dropBonus: -0.05,
    recoverMul: 1.35,
    comboChance: 0.3,
    icon: '👾',
    name: 'สมุนกระจ๊อก',
    shortName: 'สมุนกระจ๊อก',
    isElite: false,
  },
  normal: {
    grade: 'normal',
    hpMul: 1.0,
    atkMul: 1.0,
    defMul: 1.0,
    scaleMul: 1.0,
    expMul: 1.0,
    dropBonus: 0,
    recoverMul: 1.0,
    comboChance: 0.65,
    icon: '👾',
    name: 'สมุนอสูร',
    shortName: 'สมุนอสูร',
    isElite: false,
  },
  fierce: {
    grade: 'fierce',
    hpMul: 1.65,
    atkMul: 1.55,
    defMul: 1.35,
    scaleMul: 1.12,
    expMul: 1.45,
    dropBonus: 0.08,
    recoverMul: 0.82,
    comboChance: 0.78,
    icon: '👹',
    name: 'อสูรดุร้าย',
    shortName: 'อสูรดุร้าย',
    isElite: true,
  },
  brutal: {
    grade: 'brutal',
    hpMul: 2.55,
    atkMul: 2.15,
    defMul: 1.75,
    scaleMul: 1.24,
    expMul: 2.1,
    dropBonus: 0.16,
    recoverMul: 0.68,
    comboChance: 0.92,
    icon: '💀',
    name: 'อสูรคลั่ง',
    shortName: 'อสูรคลั่ง',
    isElite: true,
  },
};

export function getRaidMinionTierMeta(grade?: RaidMinionGrade, k?: number): RaidMinionTierMeta {
  if (grade && RAID_MINION_TIER_META[grade]) return RAID_MINION_TIER_META[grade];
  return k != null && (k & 1) !== 0 ? RAID_MINION_TIER_META.fierce : RAID_MINION_TIER_META.normal;
}

export function rollRaidMinionGrade(k: number, initial = false): RaidMinionGrade {
  const isOdd = (k & 1) !== 0;
  if (!isOdd) {
    if (initial) return k === 4 ? 'normal' : 'weak';
    return Math.random() < 0.55 ? 'weak' : 'normal';
  }
  if (initial) return k === 5 ? 'brutal' : 'fierce';
  return Math.random() < 0.55 ? 'fierce' : 'brutal';
}

export interface DebuffableTarget {
  armorBreakT?: number;
  armorBreakPct?: number;
  vulnT?: number;
  vulnPct?: number;
  weakenT?: number;
  weakenPct?: number;
  markKind?: 'sword' | 'tact' | 'shadow';
  markT?: number;
  burnT?: number;
  burnDps?: number;
  bleedT?: number;
  bleedDps?: number;
  poisonT?: number;
  poisonDps?: number;
  dotOwnerVsIdx?: number;
}

export interface DebuffFxCallbacks {
  far: boolean;
  fx: FxSystem;
  dmg: (x: number, y: number, z: number, text: string, kind: 'player' | 'crit' | 'enemy' | 'skill') => void;
  sfx: (key: SfxKey, wx?: number, wz?: number, opts?: SfxOptions) => void;
}

export function getCombatStackBonusesHelper(ln: number, combatStacks?: number): { crit: number; armorPen: number } {
  const st = Math.max(0, combatStacks || 0);
  if (ln === 0) return { crit: Math.min(0.15, st * 0.03), armorPen: Math.min(0.25, st * 0.05) };
  if (ln === 7) return { crit: Math.min(0.15, st * 0.03), armorPen: 0 };
  return { crit: 0, armorPen: 0 };
}

export function getBerserkScaleHelper(ln: number, hp: number, maxHp: number): { missing: number; atkMul: number; crit: number } {
  const missing = Math.max(0, Math.min(1, 1 - hp / Math.max(1, maxHp)));
  if (ln !== 6) return { missing, atkMul: 1, crit: 0 };
  return { missing, atkMul: 1 + 0.4 * missing, crit: 0.2 * missing };
}

export function applySkillDebuffsToTargetHelper(
  cb: DebuffFxCallbacks,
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
): void {
  let appliedProcKind: 'armorBreak' | 'vuln' | 'weaken' | 'burn' | 'bleed' | 'poison' | null = null;
  if (sk.stunSec && sk.stunSec > 0 && onStun) {
    const stunDur = sk.stunSec * (isBoss ? 0.68 : 1);
    onStun(stunDur);
    if (canShowPop) cb.dmg(popX, popY + 0.3, popZ, '💫 มึนงง!', 'skill');
  }
  if (sk.armorBreakPct && sk.armorBreakSec) {
    target.armorBreakT = Math.max(target.armorBreakT || 0, sk.armorBreakSec);
    target.armorBreakPct = Math.max(target.armorBreakPct || 0, sk.armorBreakPct);
    appliedProcKind = 'armorBreak';
    if (canShowPop) cb.dmg(popX, popY + 0.15, popZ, '💔 เกราะแตก!', 'skill');
  }
  if (sk.vulnPct && sk.vulnSec) {
    target.vulnT = Math.max(target.vulnT || 0, sk.vulnSec);
    target.vulnPct = Math.max(target.vulnPct || 0, sk.vulnPct);
    appliedProcKind ||= 'vuln';
    if (canShowPop) cb.dmg(popX, popY + 0.15, popZ, '⚡ เปราะบาง!', 'skill');
  }
  if (sk.weakenPct && sk.weakenSec) {
    target.weakenT = Math.max(target.weakenT || 0, sk.weakenSec);
    target.weakenPct = Math.max(target.weakenPct || 0, sk.weakenPct);
    appliedProcKind ||= 'weaken';
    if (canShowPop) cb.dmg(popX, popY + 0.15, popZ, '🥀 อ่อนแรง!', 'skill');
  }
  if (sk.markKind && sk.markKind !== 'sword' && sk.markSec) {
    target.markKind = sk.markKind;
    target.markT = Math.max(target.markT || 0, sk.markSec);
    appliedProcKind ||= 'vuln';
    if (canShowPop) {
      cb.dmg(popX, popY + 0.25, popZ, sk.markKind === 'tact' ? '🎯 ล็อกเป้า!' : '🌙 ตราเงา!', 'skill');
    }
  }
  if (sk.dotKind && sk.dotPct && sk.dotSec) {
    const cap = Math.max(1, targetMaxHp * (isBoss ? 0.045 : 0.075));
    const dps = Math.max(1, Math.min(cap, dotBasePower * sk.dotPct));
    target.dotOwnerVsIdx = ownerVsIdx;
    if (sk.dotKind === 'burn') {
      target.burnT = Math.max(target.burnT || 0, sk.dotSec);
      target.burnDps = Math.max(target.burnDps || 0, dps);
      appliedProcKind ||= 'burn';
      if (canShowPop) cb.dmg(popX, popY + 0.18, popZ, '🔥 เผาไหม้!', 'skill');
    } else if (sk.dotKind === 'bleed') {
      target.bleedT = Math.max(target.bleedT || 0, sk.dotSec);
      target.bleedDps = Math.max(target.bleedDps || 0, dps);
      appliedProcKind ||= 'bleed';
      if (canShowPop) cb.dmg(popX, popY + 0.18, popZ, '🩸 เลือดไหล!', 'skill');
    } else if (sk.dotKind === 'poison') {
      target.poisonT = Math.max(target.poisonT || 0, sk.dotSec);
      target.poisonDps = Math.max(target.poisonDps || 0, dps);
      appliedProcKind ||= 'poison';
      if (canShowPop) cb.dmg(popX, popY + 0.18, popZ, '☠️ อาบพิษ!', 'skill');
    }
  }
  if (appliedProcKind && canShowPop && !cb.far) {
    cb.fx.statusProcFx(appliedProcKind, popX, Math.max(0.2, popY - 0.35), popZ, isBoss ? 1.08 : 0.85);
    cb.sfx('proc_debuff', popX, popZ, { vol: 0.54 });
  }
}

export interface PickSkillContext {
  selfHpPct?: number;
  minTeamHpPct?: number;
  hasTeamAtkBuff?: boolean;
  hasSelfShield?: boolean;
  hasBoss?: boolean;
  enemyCount?: number;
  targetHpPct?: number;
  isTrainingDummy?: boolean;
}

export function pickReadySkillHelper(
  cds: number[],
  lv: number,
  ln: number,
  spdScale: number,
  triggerCooldown: boolean,
  ctx?: PickSkillContext
): LineageSkillDef | null {
  if (ln < 0) return null;
  const kit = LINEAGE_KITS[ln];
  if (!kit) return null;
  const canCast = (idx: number): boolean => {
    const sk = kit.actives[idx];
    return Boolean(sk && lv >= sk.unlockLv && (cds[idx] || 0) <= 0);
  };
  const commit = (idx: number): LineageSkillDef => {
    const sk = kit.actives[idx];
    if (triggerCooldown) {
      cds[idx] = sk.cd * Math.max(0.52, Math.min(1.25, spdScale));
    }
    return sk;
  };

  // 1) Training dummy: showcase unlocked skills sequentially (1 -> 2 -> Ult)
  if (ctx?.isTrainingDummy) {
    for (const idx of [0, 1, 2]) {
      if (canCast(idx)) return commit(idx);
    }
    return null;
  }

  const selfHpPct = ctx?.selfHpPct ?? 1;
  const minTeamHpPct = ctx?.minTeamHpPct ?? selfHpPct;
  const enemyCount = ctx?.enemyCount ?? 1;
  const targetHpPct = ctx?.targetHpPct ?? 1;
  const hasBoss = Boolean(ctx?.hasBoss);
  const hasTeamAtkBuff = Boolean(ctx?.hasTeamAtkBuff);
  const hasSelfShield = Boolean(ctx?.hasSelfShield);

  // 2) Emergency Heal / Shield / Undying when self or squad HP drops
  if (minTeamHpPct < 0.75 || selfHpPct < 0.65) {
    if (canCast(2)) {
      const ult = kit.actives[2];
      if (
        (minTeamHpPct < 0.58 && ((ult.teamHealPct || 0) > 0 || ult.teamShield)) ||
        (selfHpPct < 0.45 && ((ult.selfHealPct || 0) > 0 || (ult.berserkImmuneSec || 0) > 0))
      ) {
        return commit(2);
      }
    }
    for (const idx of [1, 0]) {
      if (!canCast(idx)) continue;
      const sk = kit.actives[idx];
      const healsAlly = minTeamHpPct < 0.78 && ((sk.teamHealPct || 0) > 0 || sk.teamRegen);
      const healsSelf =
        selfHpPct < 0.68 &&
        ((sk.selfHealPct || 0) > 0 ||
          ((sk.shieldSec || 0) > 0 && !hasSelfShield) ||
          (sk.dodgeBonusPct || 0) > 0);
      if (healsAlly || healsSelf) return commit(idx);
    }
  }

  // 3) Team ATK / Haste Buff or Setup Debuff opener before heavy burst
  if (!hasTeamAtkBuff && (hasBoss || enemyCount >= 2 || targetHpPct >= 0.45)) {
    for (const idx of [1, 0]) {
      const sk = kit.actives[idx];
      if (canCast(idx) && ((sk.teamAtkBuffSec || 0) > 0 || (sk.turretOverdriveSec || 0) > 0)) {
        return commit(idx);
      }
    }
  }

  // 4) Setup S1 Marks / DoTs / Armor Break before detonating Ult
  if (canCast(0) && canCast(2)) {
    const s1 = kit.actives[0];
    const ult = kit.actives[2];
    if ((ult.detonateMul || 0) > 1 && (s1.markKind || s1.dotKind || (s1.armorBreakPct || 0) > 0)) {
      return commit(0);
    }
  }

  // 5) Ultimate timing: unleash on Boss, multi-enemy crowd, or healthy target
  if (canCast(2)) {
    const ult = kit.actives[2];
    const isMajorTeamHeal = (ult.teamHealPct || 0) >= 0.2;
    const healNeeded = minTeamHpPct < 0.86 || (hasBoss && !hasTeamAtkBuff && (ult.teamAtkBuffSec || 0) > 0);
    const worthBurst = hasBoss || enemyCount >= 2 || targetHpPct >= 0.45;
    if (worthBurst && (!isMajorTeamHeal || healNeeded)) {
      return commit(2);
    }
  }

  // 6) Active rotation: heavy-to-light (2 -> 1) against Boss or 3+ enemies, otherwise clean 1 -> 2 flow
  const order = hasBoss || enemyCount >= 3 ? [1, 0] : [0, 1];
  for (const idx of order) {
    if (!canCast(idx)) continue;
    if (idx === 1 && !hasBoss && enemyCount <= 1 && targetHpPct < 0.25) continue;
    return commit(idx);
  }

  return null;
}
