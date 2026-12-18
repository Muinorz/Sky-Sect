import type { SfxKey } from './audio';
import {
  ENHANCE_MAX_STARS,
  ENHANCE_STEP_MAX,
  canAscendEnhanceStar,
  computeEnhanceSuccessRates,
  getAscendStarCost,
  getEnhanceCost,
  getEnhanceLevel,
  getEnhanceStars,
  isEnhanceAtMax,
} from './enhance';
import type {
  DiscipleData,
  EnhanceAttemptResult,
  EnhanceTarget,
  SectEnhanceState,
  VillagerEntity,
} from '../types/game';

export interface SectEnhanceRuntimeContext {
  enhance: SectEnhanceState;
  villagers: VillagerEntity[];
  smithyLv: number;
  getGems: () => number;
  addGems: (delta: number) => void;
  maxHpOf: (d: DiscipleData) => number;
  toast: (msg: string) => void;
  sfx: (key: SfxKey) => void;
  onUiSync: () => void;
}

export function enhanceSectGearHelper(
  ctx: SectEnhanceRuntimeContext,
  target: EnhanceTarget,
  requestedLuckTokens = 0,
  opts?: { silentFeedback?: boolean }
): EnhanceAttemptResult {
  const enh = ctx.enhance;
  const prevLv = getEnhanceLevel(enh, target);
  const prevStars = getEnhanceStars(enh, target);
  const label = target === 'weapon' ? 'อาวุธ' : 'ชุดเกราะ';

  if (isEnhanceAtMax(prevLv, prevStars)) {
    ctx.toast(`✨ ตีบวก${label}ทั้งสำนักถึงระดับสูงสุด ${ENHANCE_MAX_STARS}★ +${ENHANCE_STEP_MAX} แล้ว`);
    return {
      ok: false,
      reason: 'max',
      target,
      success: false,
      prevLv,
      newLv: prevLv,
      prevStars,
      newStars: prevStars,
      costCoins: 0,
      usedTokens: 0,
      totalRatePct: 0,
      rolledPct: 0,
    };
  }

  if (canAscendEnhanceStar(prevLv, prevStars)) {
    ctx.toast(
      `⭐ ${label}ครบ +${ENHANCE_STEP_MAX} แล้ว! กดอัพเกรดดาวขึ้น ${prevStars + 1}★ เพื่อเริ่มตีบวก +1 ใหม่`
    );
    return {
      ok: false,
      reason: 'need_ascend',
      target,
      success: false,
      prevLv,
      newLv: prevLv,
      prevStars,
      newStars: prevStars,
      costCoins: 0,
      usedTokens: 0,
      totalRatePct: 0,
      rolledPct: 0,
    };
  }

  const costCoins = getEnhanceCost(target, prevLv, prevStars);
  if (ctx.getGems() < costCoins) {
    ctx.toast(`🪙 เหรียญสำนักไม่พอ (ต้องใช้ ${costCoins.toLocaleString('en')} 🪙)`);
    return {
      ok: false,
      reason: 'coins',
      target,
      success: false,
      prevLv,
      newLv: prevLv,
      prevStars,
      newStars: prevStars,
      costCoins,
      usedTokens: 0,
      totalRatePct: 0,
      rolledPct: 0,
    };
  }

  const oldMaxHp = new Map<VillagerEntity, number>();
  if (target === 'armor') {
    for (const v of ctx.villagers) {
      if (!v.wk && v.sx) {
        oldMaxHp.set(v, ctx.maxHpOf(v.sx));
      }
    }
  }

  const rates = computeEnhanceSuccessRates({
    currentLv: prevLv,
    currentStars: prevStars,
    smithyBuildingLv: ctx.smithyLv,
    requestedTokens: requestedLuckTokens,
    ownedTokens: enh.luckTokens,
  });

  ctx.addGems(-costCoins);
  enh.luckTokens = Math.max(0, enh.luckTokens - rates.usedTokens);
  enh.attempts = (enh.attempts || 0) + 1;
  enh.totalCoinsSpent = (enh.totalCoinsSpent || 0) + costCoins;

  const rolledPct = Math.random() * 100;
  const success = rolledPct < rates.totalRate;
  let newLv = prevLv;

  if (success) {
    newLv = prevLv + 1;
    if (target === 'weapon') enh.weaponLv = newLv;
    else enh.armorLv = newLv;
    enh.successes = (enh.successes || 0) + 1;

    if (target === 'armor') {
      for (const [v, prevMhp] of oldMaxHp.entries()) {
        if (!v.sx) continue;
        const nextMhp = ctx.maxHpOf(v.sx);
        if (!v.sx.ko && v.sx.st !== 'heal') {
          v.sx.hp = Math.min(nextMhp, v.sx.hp + Math.max(0, nextMhp - prevMhp));
        }
      }
    }

    if (!opts?.silentFeedback) {
      ctx.sfx(newLv >= ENHANCE_STEP_MAX ? 'awaken' : 'forge');
      const starBadge = prevStars > 0 ? `${prevStars}★ ` : '';
      ctx.toast(`🔨 ตีบวก${label}สำเร็จ! ศิษย์ทุกคนได้รับโบนัส ${starBadge}+${newLv}`);
    }
  } else if (!opts?.silentFeedback) {
    ctx.sfx('guard_break');
    const starBadge = prevStars > 0 ? `${prevStars}★ ` : '';
    ctx.toast(`💨 ตีบวก${label}ล้มเหลว (ระดับยังคงที่ ${starBadge}+${prevLv})`);
  }

  ctx.onUiSync();
  return {
    ok: true,
    target,
    success,
    prevLv,
    newLv,
    prevStars,
    newStars: prevStars,
    costCoins,
    usedTokens: rates.usedTokens,
    totalRatePct: rates.totalRate,
    rolledPct,
  };
}

export function ascendSectGearHelper(
  ctx: SectEnhanceRuntimeContext,
  target: EnhanceTarget,
  opts?: { silentFeedback?: boolean }
): EnhanceAttemptResult {
  const enh = ctx.enhance;
  const prevLv = getEnhanceLevel(enh, target);
  const prevStars = getEnhanceStars(enh, target);
  const label = target === 'weapon' ? 'อาวุธ' : 'ชุดเกราะ';

  if (!canAscendEnhanceStar(prevLv, prevStars)) {
    const atMax = isEnhanceAtMax(prevLv, prevStars);
    if (atMax) {
      ctx.toast(`✨ ${label}ทั้งสำนักถึงขีดสุด ${ENHANCE_MAX_STARS}★ +${ENHANCE_STEP_MAX} แล้ว`);
    } else {
      ctx.toast(`🔨 ต้องตีบวก${label}ให้ครบ +${ENHANCE_STEP_MAX} ก่อน จึงจะอัพเกรดดาวได้`);
    }
    return {
      ok: false,
      reason: atMax ? 'max' : 'need_ascend',
      target,
      success: false,
      prevLv,
      newLv: prevLv,
      prevStars,
      newStars: prevStars,
      costCoins: 0,
      usedTokens: 0,
      totalRatePct: 0,
      rolledPct: 0,
    };
  }

  const { stones, coins } = getAscendStarCost(target, prevStars);
  if ((enh.starStones || 0) < stones) {
    ctx.toast(`🌟 ศิลาดาราไม่พอ (ต้องการ ${stones} 🌟 · หาได้จากการเลื่อนเลเวลสำนัก)`);
    return {
      ok: false,
      reason: 'stones',
      target,
      success: false,
      prevLv,
      newLv: prevLv,
      prevStars,
      newStars: prevStars,
      costCoins: coins,
      usedStones: 0,
      usedTokens: 0,
      totalRatePct: 100,
      rolledPct: 0,
    };
  }
  if (ctx.getGems() < coins) {
    ctx.toast(`🪙 เหรียญสำนักไม่พอ (ต้องใช้ ${coins.toLocaleString('en')} 🪙)`);
    return {
      ok: false,
      reason: 'coins',
      target,
      success: false,
      prevLv,
      newLv: prevLv,
      prevStars,
      newStars: prevStars,
      costCoins: coins,
      usedStones: 0,
      usedTokens: 0,
      totalRatePct: 100,
      rolledPct: 0,
    };
  }

  const oldMaxHp = new Map<VillagerEntity, number>();
  if (target === 'armor') {
    for (const v of ctx.villagers) {
      if (!v.wk && v.sx) {
        oldMaxHp.set(v, ctx.maxHpOf(v.sx));
      }
    }
  }

  ctx.addGems(-coins);
  enh.starStones = Math.max(0, (enh.starStones || 0) - stones);
  enh.attempts = (enh.attempts || 0) + 1;
  enh.successes = (enh.successes || 0) + 1;
  enh.totalCoinsSpent = (enh.totalCoinsSpent || 0) + coins;

  const newStars = prevStars + 1;
  const newLv = 1;
  if (target === 'weapon') {
    enh.weaponStars = newStars;
    enh.weaponLv = newLv;
  } else {
    enh.armorStars = newStars;
    enh.armorLv = newLv;
  }

  if (target === 'armor') {
    for (const [v, prevMhp] of oldMaxHp.entries()) {
      if (!v.sx) continue;
      const nextMhp = ctx.maxHpOf(v.sx);
      if (!v.sx.ko && v.sx.st !== 'heal') {
        v.sx.hp = Math.min(nextMhp, v.sx.hp + Math.max(0, nextMhp - prevMhp));
      }
    }
  }

  if (!opts?.silentFeedback) {
    ctx.sfx('awaken');
    ctx.toast(`🌟 อัพเกรด${label}ขึ้นระดับ ${newStars}★ สำเร็จ! เริ่มตีบวกใหม่ที่ +1`);
  }
  ctx.onUiSync();

  return {
    ok: true,
    target,
    success: true,
    isAscend: true,
    prevLv,
    newLv,
    prevStars,
    newStars,
    costCoins: coins,
    usedStones: stones,
    usedTokens: 0,
    totalRatePct: 100,
    rolledPct: 0,
  };
}
