import type { EnhanceTarget, SectEnhanceState } from '../types/game';
import { SECT_MAX_LEVEL } from './sectLevel';

export const ENHANCE_MAX_LV = 30;
export const SMITHY_MAX_LV = ENHANCE_MAX_LV;
export const ENHANCE_TOKEN_BONUS_PCT = 5;

export const ENHANCE_BASE_RATES: readonly number[] = [
  100, 100, 100, // +1 .. +3
  90, 85, 80,    // +4 .. +6
  74, 68, 62, 55, // +7 .. +10
  50, 46, 42, 38, 34, // +11 .. +15
  30, 27, 24, 21, 18, // +16 .. +20
  16, 14, 12, 10, 9,  // +21 .. +25
  8, 7, 6, 5, 4,      // +26 .. +30
];

export function ensureSectEnhanceState(raw?: Partial<SectEnhanceState> | null): SectEnhanceState {
  return {
    weaponLv: Math.max(0, Math.min(ENHANCE_MAX_LV, Math.floor(raw?.weaponLv ?? 0))),
    armorLv: Math.max(0, Math.min(ENHANCE_MAX_LV, Math.floor(raw?.armorLv ?? 0))),
    luckTokens: Math.max(0, Math.floor(raw?.luckTokens ?? 0)),
    attempts: Math.max(0, Math.floor(raw?.attempts ?? 0)),
    successes: Math.max(0, Math.floor(raw?.successes ?? 0)),
    totalCoinsSpent: Math.max(0, Math.floor(raw?.totalCoinsSpent ?? 0)),
  };
}

export function getEnhanceLevel(state: SectEnhanceState, target: EnhanceTarget): number {
  return Math.max(
    0,
    Math.min(ENHANCE_MAX_LV, Math.floor(target === 'weapon' ? state.weaponLv : state.armorLv))
  );
}

export function getEnhanceCost(target: EnhanceTarget, currentLv: number): number {
  const lv = Math.max(0, Math.min(ENHANCE_MAX_LV - 1, Math.floor(currentLv)));
  const weaponCost = Math.round((60 * Math.pow(1.28, lv) + lv * 55) / 5) * 5;
  if (target === 'weapon') return Math.max(60, weaponCost);
  return Math.max(50, Math.round((weaponCost * 0.85) / 5) * 5);
}

export function getEnhanceBaseRate(currentLv: number): number {
  const lv = Math.max(0, Math.min(ENHANCE_MAX_LV - 1, Math.floor(currentLv)));
  return ENHANCE_BASE_RATES[lv] ?? 4;
}

export function getEnhanceSmithyBonusPct(smithyBuildingLv: number): number {
  return Math.min(5, Math.floor(Math.max(0, smithyBuildingLv) / 3));
}

export function getEnhanceCapForSmithy(smithyBuildingLv: number): number {
  return Math.max(0, Math.min(ENHANCE_MAX_LV, Math.floor(smithyBuildingLv || 0)));
}

export function getSmithyReqSectLv(targetSmithyLv: number): number {
  return Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(targetSmithyLv || 1)));
}

export function getMaxUsefulLuckTokens(
  baseRate: number,
  smithyBonusPct: number,
  ownedTokens: number
): number {
  const deficit = Math.max(0, 100 - baseRate - smithyBonusPct);
  if (deficit <= 0 || ownedTokens <= 0) return 0;
  return Math.min(ownedTokens, Math.ceil(deficit / ENHANCE_TOKEN_BONUS_PCT));
}

export function computeEnhanceSuccessRates(opts: {
  currentLv: number;
  smithyBuildingLv: number;
  requestedTokens: number;
  ownedTokens: number;
}): {
  baseRate: number;
  smithyBonusPct: number;
  usedTokens: number;
  maxUsefulTokens: number;
  tokenBonusPct: number;
  totalRate: number;
} {
  const baseRate = getEnhanceBaseRate(opts.currentLv);
  const smithyBonusPct = getEnhanceSmithyBonusPct(opts.smithyBuildingLv);
  const maxUsefulTokens = getMaxUsefulLuckTokens(baseRate, smithyBonusPct, Math.max(0, opts.ownedTokens));
  const usedTokens = Math.max(0, Math.min(maxUsefulTokens, Math.floor(opts.requestedTokens || 0)));
  const tokenBonusPct = usedTokens * ENHANCE_TOKEN_BONUS_PCT;
  const totalRate = Math.min(100, baseRate + smithyBonusPct + tokenBonusPct);
  return {
    baseRate,
    smithyBonusPct,
    usedTokens,
    maxUsefulTokens,
    tokenBonusPct,
    totalRate,
  };
}

export function getWeaponEnhanceBonus(lv: number): {
  atkPct: number;
  qiMechPct: number;
  atkFlat: number;
} {
  const safe = Math.max(0, Math.min(ENHANCE_MAX_LV, Math.floor(lv)));
  if (safe <= 0) return { atkPct: 0, qiMechPct: 0, atkFlat: 0 };
  const t1 = Math.min(10, safe);
  const t2 = Math.max(0, Math.min(10, safe - 10));
  const t3 = Math.max(0, safe - 20);
  const atkPct = t1 * 0.04 + t2 * 0.06 + t3 * 0.09; // max +190% at +30
  const qiMechPct = atkPct * 0.5;                     // max +95% at +30
  const atkFlat = safe * 3 + Math.max(0, safe - 10) * 6 + Math.max(0, safe - 20) * 14; // max +290
  return { atkPct, qiMechPct, atkFlat };
}

export function getArmorEnhanceBonus(lv: number): {
  hpPct: number;
  defPct: number;
  spdPct: number;
  hpFlat: number;
  defFlat: number;
} {
  const safe = Math.max(0, Math.min(ENHANCE_MAX_LV, Math.floor(lv)));
  if (safe <= 0) return { hpPct: 0, defPct: 0, spdPct: 0, hpFlat: 0, defFlat: 0 };
  const t1 = Math.min(10, safe);
  const t2 = Math.max(0, Math.min(10, safe - 10));
  const t3 = Math.max(0, safe - 20);
  const hpPct = t1 * 0.035 + t2 * 0.055 + t3 * 0.08; // max +170% at +30
  const defPct = hpPct;
  const spdPct = Math.floor(safe / 5) * 0.01;        // +1% every +5 levels (max +6%)
  const hpFlat = safe * 18 + Math.max(0, safe - 10) * 35 + Math.max(0, safe - 20) * 80;
  const defFlat = safe * 2 + Math.max(0, safe - 10) * 4 + Math.max(0, safe - 20) * 9;
  return { hpPct, defPct, spdPct, hpFlat, defFlat };
}

export function getEnhanceTierMeta(lv: number): {
  label: string;
  color: string;
  glow: string;
} {
  const safe = Math.max(0, Math.min(ENHANCE_MAX_LV, Math.floor(lv)));
  if (safe >= 30) {
    return { label: 'นิรันดร์สูงสุด', color: '#ffe47a', glow: 'rgba(255, 228, 122, 0.5)' };
  }
  if (safe >= 25) {
    return { label: 'ระดับเซียน', color: '#ffb84d', glow: 'rgba(255, 184, 77, 0.45)' };
  }
  if (safe >= 18) {
    return { label: 'ระดับล้ำค่า', color: '#d088ff', glow: 'rgba(208, 136, 255, 0.42)' };
  }
  if (safe >= 10) {
    return { label: 'ระดับวิญญาณ', color: '#58c4ff', glow: 'rgba(88, 196, 255, 0.4)' };
  }
  if (safe >= 1) {
    return { label: 'ระดับเหล็กกล้า', color: '#6ae08a', glow: 'rgba(106, 224, 138, 0.36)' };
  }
  return { label: 'พื้นฐาน', color: '#d8c5a0', glow: 'rgba(216, 197, 160, 0.22)' };
}
