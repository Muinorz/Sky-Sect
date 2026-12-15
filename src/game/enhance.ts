import type { EnhanceTarget, SectEnhanceState } from '../types/game';

export const ENHANCE_STEP_MAX = 10;
export const ENHANCE_MAX_STARS = 5;
export const ENHANCE_TOKEN_BONUS_PCT = 5;
export const ENHANCE_SMITHY_MAX_BONUS_PCT = 25;

// Base success rates for +1 .. +10 within each Star rank
export const ENHANCE_BASE_RATES: readonly number[] = [
  100, 100, 95, // +1 .. +3
  90, 85, 80,   // +4 .. +6
  74, 68, 60, 52, // +7 .. +10
];

const ASCEND_COINS_BY_STAR = [800, 2500, 6500, 15000, 32000] as const;

export function getSpentStarStonesForStars(stars: number): number {
  const s = Math.max(0, Math.min(ENHANCE_MAX_STARS, Math.floor(stars || 0)));
  return (s * (s + 1)) / 2;
}

function migrateEnhanceSlot(
  rawLv?: number,
  rawStars?: number
): { lv: number; stars: number } {
  const lvIn = Math.max(0, Math.floor(rawLv ?? 0));
  if (typeof rawStars === 'number' && Number.isFinite(rawStars)) {
    const stars = Math.max(0, Math.min(ENHANCE_MAX_STARS, Math.floor(rawStars)));
    const lv = Math.max(stars > 0 ? 1 : 0, Math.min(ENHANCE_STEP_MAX, lvIn));
    return { lv, stars };
  }
  // Legacy +0..+30 migration into 0★..2★ (+1..+10)
  if (lvIn <= 10) return { stars: 0, lv: lvIn };
  if (lvIn <= 20) return { stars: 1, lv: lvIn - 10 };
  return { stars: 2, lv: Math.min(ENHANCE_STEP_MAX, lvIn - 20) };
}

export function ensureSectEnhanceState(raw?: Partial<SectEnhanceState> | null): SectEnhanceState {
  const w = migrateEnhanceSlot(raw?.weaponLv, raw?.weaponStars);
  const a = migrateEnhanceSlot(raw?.armorLv, raw?.armorStars);
  return {
    weaponLv: w.lv,
    armorLv: a.lv,
    weaponStars: w.stars,
    armorStars: a.stars,
    starStones: Math.max(0, Math.floor(raw?.starStones ?? 0)),
    starStonesSynced: raw?.starStonesSynced === true,
    starStonesBalancedV1: raw?.starStonesBalancedV1 === true,
    luckTokens: Math.max(0, Math.floor(raw?.luckTokens ?? 0)),
    attempts: Math.max(0, Math.floor(raw?.attempts ?? 0)),
    successes: Math.max(0, Math.floor(raw?.successes ?? 0)),
    totalCoinsSpent: Math.max(0, Math.floor(raw?.totalCoinsSpent ?? 0)),
  };
}

export function getEnhanceLevel(state: SectEnhanceState, target: EnhanceTarget): number {
  const stars = getEnhanceStars(state, target);
  return Math.max(
    stars > 0 ? 1 : 0,
    Math.min(ENHANCE_STEP_MAX, Math.floor(target === 'weapon' ? state.weaponLv : state.armorLv))
  );
}

export function getEnhanceStars(state: SectEnhanceState, target: EnhanceTarget): number {
  return Math.max(
    0,
    Math.min(ENHANCE_MAX_STARS, Math.floor(target === 'weapon' ? state.weaponStars : state.armorStars))
  );
}

export function isEnhanceAtMax(lv: number, stars: number): boolean {
  return stars >= ENHANCE_MAX_STARS && lv >= ENHANCE_STEP_MAX;
}

export function canAscendEnhanceStar(lv: number, stars: number): boolean {
  return lv >= ENHANCE_STEP_MAX && stars < ENHANCE_MAX_STARS;
}

export function getAscendStarCost(
  target: EnhanceTarget,
  currentStars: number
): { stones: number; coins: number } {
  const idx = Math.max(0, Math.min(ENHANCE_MAX_STARS - 1, Math.floor(currentStars)));
  const stones = idx + 1;
  const baseCoins = ASCEND_COINS_BY_STAR[idx] ?? 32000;
  const coins = target === 'weapon' ? baseCoins : Math.round((baseCoins * 0.85) / 10) * 10;
  return { stones, coins };
}

export function getEnhanceCost(
  target: EnhanceTarget,
  currentLv: number,
  currentStars = 0
): number {
  const lv = Math.max(0, Math.min(ENHANCE_STEP_MAX - 1, Math.floor(currentLv)));
  const stars = Math.max(0, Math.min(ENHANCE_MAX_STARS, Math.floor(currentStars)));
  const effectiveStep = stars * 8 + lv;
  const weaponCost = Math.round((100 * Math.pow(1.145, effectiveStep) + effectiveStep * 85) / 10) * 10;
  if (target === 'weapon') return Math.max(100, weaponCost);
  return Math.max(90, Math.round((weaponCost * 0.85) / 10) * 10);
}

export function getEnhanceBaseRate(currentLv: number, currentStars = 0): number {
  const lv = Math.max(0, Math.min(ENHANCE_STEP_MAX - 1, Math.floor(currentLv)));
  const stars = Math.max(0, Math.min(ENHANCE_MAX_STARS, Math.floor(currentStars)));
  const raw = ENHANCE_BASE_RATES[lv] ?? 52;
  return Math.max(30, raw - stars * 4);
}

export function getEnhanceSmithyBonusPct(smithyBuildingLv: number): number {
  const lv = Math.max(0, Math.floor(smithyBuildingLv || 0));
  if (lv <= 0) return 0;
  return Math.min(ENHANCE_SMITHY_MAX_BONUS_PCT, Math.ceil(lv / 2));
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
  currentStars?: number;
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
  const baseRate = getEnhanceBaseRate(opts.currentLv, opts.currentStars ?? 0);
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

const WEAPON_ATK_PCT_STEP = [4, 6, 8, 10, 12, 16] as const;
const WEAPON_ATK_FLAT_STEP = [4, 7, 11, 16, 22, 30] as const;

export function getWeaponEnhanceBonus(
  lv: number,
  stars = 0
): {
  atkPct: number;
  qiMechPct: number;
  atkFlat: number;
} {
  const safeStars = Math.max(0, Math.min(ENHANCE_MAX_STARS, Math.floor(stars)));
  const safeLv = Math.max(0, Math.min(ENHANCE_STEP_MAX, Math.floor(lv)));
  if (safeStars === 0 && safeLv <= 0) return { atkPct: 0, qiMechPct: 0, atkFlat: 0 };

  let atkPctPoints = 0;
  let atkFlat = 0;
  for (let s = 0; s < safeStars; s++) {
    atkPctPoints += ENHANCE_STEP_MAX * WEAPON_ATK_PCT_STEP[s];
    atkFlat += ENHANCE_STEP_MAX * WEAPON_ATK_FLAT_STEP[s];
  }
  atkPctPoints += safeLv * WEAPON_ATK_PCT_STEP[safeStars];
  atkFlat += safeLv * WEAPON_ATK_FLAT_STEP[safeStars];

  return {
    atkPct: atkPctPoints / 100,
    qiMechPct: Math.round(atkPctPoints / 2) / 100,
    atkFlat,
  };
}

const ARMOR_HP_PCT_STEP = [3, 5, 7, 9, 11, 14] as const;
const ARMOR_HP_FLAT_STEP = [20, 35, 55, 80, 115, 160] as const;
const ARMOR_DEF_FLAT_STEP = [3, 5, 8, 12, 17, 24] as const;

export function getArmorEnhanceBonus(
  lv: number,
  stars = 0
): {
  hpPct: number;
  defPct: number;
  spdPct: number;
  hpFlat: number;
  defFlat: number;
} {
  const safeStars = Math.max(0, Math.min(ENHANCE_MAX_STARS, Math.floor(stars)));
  const safeLv = Math.max(0, Math.min(ENHANCE_STEP_MAX, Math.floor(lv)));
  if (safeStars === 0 && safeLv <= 0) {
    return { hpPct: 0, defPct: 0, spdPct: 0, hpFlat: 0, defFlat: 0 };
  }

  let hpPctPoints = 0;
  let hpFlat = 0;
  let defFlat = 0;
  for (let s = 0; s < safeStars; s++) {
    hpPctPoints += ENHANCE_STEP_MAX * ARMOR_HP_PCT_STEP[s];
    hpFlat += ENHANCE_STEP_MAX * ARMOR_HP_FLAT_STEP[s];
    defFlat += ENHANCE_STEP_MAX * ARMOR_DEF_FLAT_STEP[s];
  }
  hpPctPoints += safeLv * ARMOR_HP_PCT_STEP[safeStars];
  hpFlat += safeLv * ARMOR_HP_FLAT_STEP[safeStars];
  defFlat += safeLv * ARMOR_DEF_FLAT_STEP[safeStars];

  const spdPctPoints = safeStars * 2 + Math.floor(safeLv / 5);

  return {
    hpPct: hpPctPoints / 100,
    defPct: hpPctPoints / 100,
    spdPct: spdPctPoints / 100,
    hpFlat,
    defFlat,
  };
}

export function getEnhanceTierMeta(
  lv: number,
  stars = 0
): {
  label: string;
  color: string;
  glow: string;
} {
  const safeStars = Math.max(0, Math.min(ENHANCE_MAX_STARS, Math.floor(stars)));
  const safeLv = Math.max(0, Math.min(ENHANCE_STEP_MAX, Math.floor(lv)));
  if (safeStars >= 5) {
    return { label: 'ดารานิรันดร์ 5★', color: '#ffe47a', glow: 'rgba(255, 228, 122, 0.5)' };
  }
  if (safeStars >= 4) {
    return { label: 'เทพดารา 4★', color: '#ff9b5e', glow: 'rgba(255, 155, 94, 0.45)' };
  }
  if (safeStars >= 3) {
    return { label: 'ล้ำค่าดารา 3★', color: '#d088ff', glow: 'rgba(208, 136, 255, 0.42)' };
  }
  if (safeStars >= 2) {
    return { label: 'วิญญาณคราม 2★', color: '#58c4ff', glow: 'rgba(88, 196, 255, 0.4)' };
  }
  if (safeStars >= 1) {
    return { label: 'หยกศิลา 1★', color: '#6ae08a', glow: 'rgba(106, 224, 138, 0.36)' };
  }
  if (safeLv >= 1) {
    return { label: 'หลอมพื้นฐาน', color: '#e8c87a', glow: 'rgba(232, 200, 122, 0.3)' };
  }
  return { label: 'พื้นฐาน', color: '#d8c5a0', glow: 'rgba(216, 197, 160, 0.22)' };
}
