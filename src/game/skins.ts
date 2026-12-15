import {
  canLineageUseWeaponCategory,
  getWeaponStyleCategory,
  TOTAL_LINEAGE_COUNT,
  WEAPON_CATEGORY_META,
} from './constants';
import type {
  SectSkinState,
  SectState,
  SkinBannerMode,
  SkinKind,
  SkinPullResultItem,
  SkinStatFocus,
  SkinStatRole,
  WeaponCategory,
} from '../types/game';

export interface CharSkinPaletteOverride {
  primary: number;
  secondary: number;
  inner: number;
  sash: number;
  trim: number;
  gem: number;
  emissive: number;
}

export interface CharSkinDef {
  id: string;
  ln: number; // 0..11 default affinity (universal equippable!)
  name: string;
  rarity: 0 | 1 | 2 | 3; // 0: starter, 1: spirit, 2: precious, 3: immortal
  icon: string;
  desc: string;
  statRole?: SkinStatRole;
  theme: CharSkinPaletteOverride;
  hairCol?: number;
  haloCol?: number;
}

export interface WeaponSkinDef {
  id: string;
  style: string; // matches WEAPON_BUILDERS key
  ln: number; // 0..11 primary affinity
  category?: WeaponCategory;
  name: string;
  rarity: 0 | 1 | 2 | 3; // 0: starter, 1: spirit, 2: precious, 3: immortal
  icon: string;
  desc: string;
  statRole?: SkinStatRole;
  fxColor?: number;
}

export function getWeaponSkinCategory(
  def: Pick<WeaponSkinDef, 'style' | 'ln' | 'category'>
): WeaponCategory {
  if (def.category && WEAPON_CATEGORY_META[def.category]) {
    return def.category;
  }
  return getWeaponStyleCategory(def.style, def.ln);
}

export const SKIN_RARITY_NAME = ['ดั้งเดิม', 'วิญญาณ', 'ล้ำค่า', 'เซียน'] as const;
export const SKIN_RARITY_COLOR = ['#d8d0bc', '#5ae07a', '#4ab0ff', '#ffd23a'] as const;

export const SKIN_GACHA_COSTS = {
  ticket1: 1,
  ticket10: 10,
} as const;

export const SKIN_PITY_MAX = 20;
export const SKIN_MAX_STARS = 5;

export const SKIN_RARITY_RATES = [0, 0.5, 0.36, 0.14] as const;

export const SKIN_TICKET_BOSS_RATES = {
  islandBase: 1,
  islandBonusMaxChance: 0.65,
  islandBonusPerZone: 0.12,
  islandBonusPerWorldTier: 0.15,
  towerBossChance: 0.65,
  towerGrandBossChance: 1.0,
} as const;

export const SKIN_SHARD_UNLOCK_COST: Record<1 | 2 | 3, number> = {
  1: 12,
  2: 28,
  3: 60,
};

export const SKIN_SHARD_STAR_COST: Record<1 | 2 | 3, number> = {
  1: 6,
  2: 12,
  3: 24,
};

export const SKIN_STAT_ROLE_META: Record<
  SkinStatRole,
  {
    id: SkinStatRole;
    icon: string;
    label: string;
    desc: string;
    color: string;
  }
> = {
  assault: {
    id: 'assault',
    icon: '⚔️',
    label: 'จู่โจม',
    desc: 'เน้น ⚔️ โจมตี + ⚡ ว่องไว',
    color: '#ff8a68',
  },
  bastion: {
    id: 'bastion',
    icon: '🛡️',
    label: 'แกร่งยืนชน',
    desc: 'เน้น ❤️ พลังชีวิต + 🛡️ ป้องกัน',
    color: '#6ee892',
  },
  arcane: {
    id: 'arcane',
    icon: '💫',
    label: 'ปราณเวท',
    desc: 'เน้น 💫 พลังปราณ + ⚔️ โจมตี',
    color: '#8ac2ff',
  },
  swift: {
    id: 'swift',
    icon: '⚡',
    label: 'พริ้วไวคริ',
    desc: 'เน้น ⚡ ว่องไว + ⚔️ โจมตี',
    color: '#ffe066',
  },
  vital: {
    id: 'vital',
    icon: '🪷',
    label: 'โอสถคุ้มภัย',
    desc: 'เน้น 💫 พลังปราณ + ❤️ ชีวิต + 🛡️ ป้องกัน',
    color: '#ff96d4',
  },
  balanced: {
    id: 'balanced',
    icon: '⚖️',
    label: 'สมดุล',
    desc: 'เสริมทั้ง 5 ค่าพลังหลักอย่างสมดุล',
    color: '#e6c88a',
  },
};

export const SKIN_BANNER_META: Record<
  SkinBannerMode,
  { id: SkinBannerMode; icon: string; label: string; desc: string }
> = {
  all: {
    id: 'all',
    icon: '🌌',
    label: 'ตู้รวมสวรรค์',
    desc: 'สุ่มรวมสกินชุด + อาวุธครบทุกสาย',
  },
  char: {
    id: 'char',
    icon: '👘',
    label: 'ตู้สกินชุด',
    desc: 'ออกเฉพาะสกินชุดตัวละคร (ใส่ได้ทุกสาย)',
  },
  weapon: {
    id: 'weapon',
    icon: '🗡️',
    label: 'ตู้อาวุธ 3D',
    desc: 'ออกเฉพาะสกินอาวุธพร้อมเอฟเฟกต์สี',
  },
};

export const SKIN_FOCUS_STAT_OPTIONS: {
  id: SkinStatFocus;
  icon: string;
  label: string;
}[] = [
  { id: 'any', icon: '✦', label: 'ทุกแนว' },
  { id: 'atk', icon: '⚔️', label: 'โจมตี' },
  { id: 'hp', icon: '❤️', label: 'ชีวิต' },
  { id: 'def', icon: '🛡️', label: 'ป้องกัน' },
  { id: 'spd', icon: '⚡', label: 'ว่องไว' },
  { id: 'qi', icon: '💫', label: 'ปราณ' },
];

export interface SkinBonusRates {
  hpPct: number;
  atkPct: number;
  defPct: number;
  spdPct: number;
  qiPct: number;
}

const ZERO_SKIN_BONUS: SkinBonusRates = {
  hpPct: 0,
  atkPct: 0,
  defPct: 0,
  spdPct: 0,
  qiPct: 0,
};

// Base integer percent budgets at 0★ (each star +20%, max 5★ = 2.0×)
const CHAR_ROLE_BASE_PCT: Record<
  SkinStatRole,
  Record<1 | 2 | 3, { hp: number; atk: number; def: number; spd: number; qi: number }>
> = {
  assault: {
    1: { hp: 2, atk: 4, def: 1, spd: 2, qi: 0 },
    2: { hp: 3, atk: 7, def: 2, spd: 4, qi: 1 },
    3: { hp: 5, atk: 10, def: 3, spd: 6, qi: 2 },
  },
  bastion: {
    1: { hp: 4, atk: 1, def: 3, spd: 0, qi: 1 },
    2: { hp: 7, atk: 2, def: 6, spd: 0, qi: 2 },
    3: { hp: 11, atk: 3, def: 9, spd: 1, qi: 2 },
  },
  arcane: {
    1: { hp: 2, atk: 2, def: 1, spd: 0, qi: 4 },
    2: { hp: 3, atk: 4, def: 2, spd: 1, qi: 7 },
    3: { hp: 4, atk: 6, def: 3, spd: 3, qi: 10 },
  },
  swift: {
    1: { hp: 1, atk: 3, def: 1, spd: 4, qi: 0 },
    2: { hp: 2, atk: 5, def: 2, spd: 7, qi: 1 },
    3: { hp: 3, atk: 8, def: 3, spd: 10, qi: 2 },
  },
  vital: {
    1: { hp: 3, atk: 0, def: 2, spd: 1, qi: 3 },
    2: { hp: 6, atk: 1, def: 4, spd: 1, qi: 5 },
    3: { hp: 9, atk: 2, def: 6, spd: 2, qi: 8 },
  },
  balanced: {
    1: { hp: 2, atk: 2, def: 2, spd: 1, qi: 2 },
    2: { hp: 4, atk: 4, def: 3, spd: 3, qi: 3 },
    3: { hp: 6, atk: 5, def: 5, spd: 5, qi: 5 },
  },
};

const WEAPON_ROLE_BASE_PCT: Record<
  SkinStatRole,
  Record<1 | 2 | 3, { hp: number; atk: number; def: number; spd: number; qi: number }>
> = {
  assault: {
    1: { hp: 1, atk: 4, def: 0, spd: 2, qi: 1 },
    2: { hp: 2, atk: 7, def: 1, spd: 3, qi: 2 },
    3: { hp: 4, atk: 11, def: 2, spd: 5, qi: 3 },
  },
  bastion: {
    1: { hp: 3, atk: 1, def: 4, spd: 0, qi: 0 },
    2: { hp: 5, atk: 2, def: 7, spd: 0, qi: 1 },
    3: { hp: 8, atk: 4, def: 11, spd: 0, qi: 2 },
  },
  arcane: {
    1: { hp: 0, atk: 2, def: 0, spd: 1, qi: 5 },
    2: { hp: 1, atk: 4, def: 1, spd: 2, qi: 7 },
    3: { hp: 2, atk: 6, def: 2, spd: 4, qi: 11 },
  },
  swift: {
    1: { hp: 0, atk: 3, def: 0, spd: 4, qi: 1 },
    2: { hp: 1, atk: 5, def: 0, spd: 7, qi: 2 },
    3: { hp: 2, atk: 8, def: 1, spd: 11, qi: 3 },
  },
  vital: {
    1: { hp: 3, atk: 0, def: 2, spd: 0, qi: 3 },
    2: { hp: 5, atk: 0, def: 3, spd: 1, qi: 6 },
    3: { hp: 7, atk: 1, def: 5, spd: 2, qi: 10 },
  },
  balanced: {
    1: { hp: 2, atk: 2, def: 1, spd: 1, qi: 2 },
    2: { hp: 3, atk: 3, def: 3, spd: 3, qi: 3 },
    3: { hp: 5, atk: 5, def: 5, spd: 5, qi: 5 },
  },
};

export const CHAR_SKIN_RARITY_BONUS: Record<0 | 1 | 2 | 3, SkinBonusRates> = {
  0: ZERO_SKIN_BONUS,
  1: { hpPct: 0.02, atkPct: 0.02, defPct: 0.02, spdPct: 0.01, qiPct: 0.02 },
  2: { hpPct: 0.04, atkPct: 0.04, defPct: 0.03, spdPct: 0.03, qiPct: 0.03 },
  3: { hpPct: 0.06, atkPct: 0.05, defPct: 0.05, spdPct: 0.05, qiPct: 0.05 },
};

export const WEAPON_SKIN_RARITY_BONUS: Record<0 | 1 | 2 | 3, SkinBonusRates> = {
  0: ZERO_SKIN_BONUS,
  1: { hpPct: 0.02, atkPct: 0.02, defPct: 0.01, spdPct: 0.01, qiPct: 0.02 },
  2: { hpPct: 0.03, atkPct: 0.03, defPct: 0.03, spdPct: 0.03, qiPct: 0.03 },
  3: { hpPct: 0.05, atkPct: 0.05, defPct: 0.05, spdPct: 0.05, qiPct: 0.05 },
};

let activeSectSkinsRef: SectSkinState | null = null;

export function setActiveSectSkins(skins?: SectSkinState | null): void {
  activeSectSkinsRef = skins ?? null;
}

export function getActiveSectSkins(): SectSkinState | null {
  return activeSectSkinsRef;
}

export function getSkinStar(
  skins: SectSkinState | null | undefined,
  skinId?: string | null
): number {
  if (!skins || !skinId) return 0;
  const raw = skins.skinStars?.[skinId] ?? 0;
  return Math.max(0, Math.min(SKIN_MAX_STARS, Math.floor(raw)));
}

export function getSkinStarMultiplier(star = 0): number {
  const s = Math.max(0, Math.min(SKIN_MAX_STARS, Math.floor(star || 0)));
  return 1 + s * 0.2;
}

export function getSkinStatRole(
  kind: SkinKind,
  skinOrId?: string | CharSkinDef | WeaponSkinDef | SkinStatRole | null
): SkinStatRole {
  if (!skinOrId) return 'balanced';
  if (typeof skinOrId === 'string') {
    if (skinOrId in SKIN_STAT_ROLE_META) return skinOrId as SkinStatRole;
    const def = kind === 'char' ? getCharSkinDef(skinOrId) : getWeaponSkinDef(skinOrId);
    return def?.statRole ?? 'balanced';
  }
  return skinOrId.statRole ?? 'balanced';
}

export function getSkinBonusForItem(
  kind: SkinKind,
  rarity: 0 | 1 | 2 | 3,
  skinOrId?: string | CharSkinDef | WeaponSkinDef | SkinStatRole | null,
  star = 0
): SkinBonusRates {
  if (rarity === 0) return ZERO_SKIN_BONUS;
  const role = getSkinStatRole(kind, skinOrId);
  const table = kind === 'char' ? CHAR_ROLE_BASE_PCT : WEAPON_ROLE_BASE_PCT;
  const base = table[role]?.[rarity] ?? table.balanced[rarity];
  if (!base) return ZERO_SKIN_BONUS;
  const mul = getSkinStarMultiplier(star);
  return {
    hpPct: Math.round(base.hp * mul) / 100,
    atkPct: Math.round(base.atk * mul) / 100,
    defPct: Math.round(base.def * mul) / 100,
    spdPct: Math.round(base.spd * mul) / 100,
    qiPct: Math.round(base.qi * mul) / 100,
  };
}

export function skinMatchesStatFocus(
  kind: SkinKind,
  rarity: 0 | 1 | 2 | 3,
  skinOrId: string | CharSkinDef | WeaponSkinDef | SkinStatRole | null | undefined,
  focusStat: SkinStatFocus
): boolean {
  if (focusStat === 'any') return true;
  if (rarity === 0) return false;
  const r = getSkinBonusForItem(kind, rarity, skinOrId, 0);
  const vals = [r.hpPct, r.atkPct, r.defPct, r.spdPct, r.qiPct];
  const sorted = [...vals].sort((a, b) => b - a);
  const threshold = Math.max(0.01, sorted[1] ?? sorted[0] ?? 0.01);
  const key = `${focusStat}Pct` as keyof SkinBonusRates;
  return r[key] >= threshold;
}

export function getSkinBonusArray(
  rates: SkinBonusRates
): [number, number, number, number, number] {
  return [rates.hpPct, rates.atkPct, rates.defPct, rates.spdPct, rates.qiPct];
}

export function formatSkinBonusChips(
  rates: SkinBonusRates
): { key: string; icon: string; label: string; pct: number }[] {
  const defs: { key: keyof SkinBonusRates; icon: string; label: string }[] = [
    { key: 'atkPct', icon: '⚔️', label: 'โจมตี' },
    { key: 'hpPct', icon: '❤️', label: 'พลังชีวิต' },
    { key: 'defPct', icon: '🛡️', label: 'ป้องกัน' },
    { key: 'spdPct', icon: '⚡', label: 'ว่องไว' },
    { key: 'qiPct', icon: '💫', label: 'พลังปราณ' },
  ];
  return defs
    .map((d) => ({
      key: d.key,
      icon: d.icon,
      label: d.label,
      pct: Math.round((rates[d.key] || 0) * 100),
    }))
    .filter((x) => x.pct > 0);
}

export function formatTotalSkinBonusSummary(rates: SkinBonusRates): string {
  const chips = formatSkinBonusChips(rates);
  if (!chips.length) return 'พื้นฐาน (ยังไม่เพิ่มโบนัสพลัง)';
  return chips.map((c) => `${c.icon}+${c.pct}%`).join(' ');
}

export function formatSkinBonusSummary(
  kind: SkinKind,
  rarity: 0 | 1 | 2 | 3,
  skinOrId?: string | CharSkinDef | WeaponSkinDef | SkinStatRole | null,
  star = 0
): string {
  return formatTotalSkinBonusSummary(getSkinBonusForItem(kind, rarity, skinOrId, star));
}

export function getSkinDuplicateRefund(
  rarity: 0 | 1 | 2 | 3,
  isMaxStar = false
): { coins: number; tickets: number; shards: number } {
  if (isMaxStar) {
    return {
      coins: [45, 110, 240, 480][rarity] ?? 110,
      tickets: rarity >= 3 ? 1 : 0,
      shards: [1, 4, 9, 20][rarity] ?? 4,
    };
  }
  return {
    coins: [45, 75, 160, 320][rarity] ?? 75,
    tickets: 0,
    shards: [1, 1, 2, 4][rarity] ?? 1,
  };
}

export function rollSkinPullLuckTokens(rarity: 1 | 2 | 3, isDuplicate: boolean): number {
  if (isDuplicate) {
    if (rarity === 3) return 2 + (Math.random() < 0.5 ? 1 : 0);
    if (rarity === 2) return 1 + (Math.random() < 0.35 ? 1 : 0);
    return Math.random() < 0.9 ? 1 : 0;
  }
  if (rarity === 3) return 2;
  if (rarity === 2) return Math.random() < 0.75 ? 1 : 0;
  return Math.random() < 0.45 ? 1 : 0;
}

// 48 Character Skins (4 per lineage across all 12 professions: 1 starter + 3 gacha)
export const CHAR_SKIN_CATALOG: CharSkinDef[] = [
  // 0: สายกระบี่ (Swordmaster)
  {
    id: 'char_0_default',
    ln: 0,
    name: 'ชุดกระบี่เมฆาแดง (ดั้งเดิม)',
    rarity: 0,
    icon: '⚔️',
    desc: 'อาภรณ์ศิษย์สายกระบี่สีแดงชาดตัดขอบเงินอันเป็นเอกลักษณ์ของสำนัก',
    statRole: 'assault',
    theme: {
      primary: 0xaa1f2e,
      secondary: 0x1b1f2e,
      inner: 0xf7f2ea,
      sash: 0x26141a,
      trim: 0xe8eff8,
      gem: 0xff5a5a,
      emissive: 0x33080e,
    },
  },
  {
    id: 'char_0_frost',
    ln: 0,
    name: 'จอมกระบี่เหมันต์สวรรค์',
    rarity: 1,
    icon: '❄️',
    desc: 'ชุดผ้าไหมสีครามน้ำแข็งตัดขอบผลึกหิมะ แผ่ไอปราณเยือกเย็น',
    statRole: 'arcane',
    theme: {
      primary: 0x1f6e9a,
      secondary: 0xdcf4ff,
      inner: 0xf4fbff,
      sash: 0x123856,
      trim: 0x9ef0ff,
      gem: 0x62ecff,
      emissive: 0x0b3650,
    },
    hairCol: 0xdceeff,
  },
  {
    id: 'char_0_abyss',
    ln: 0,
    name: 'มารกระบี่จันทราทมิฬ',
    rarity: 2,
    icon: '🌙',
    desc: 'อาภรณ์ดำขลับขลิบม่วงอเมทิสต์ ดุจผู้พิฆาตใต้เงาจันทร์',
    statRole: 'swift',
    theme: {
      primary: 0x1f192e,
      secondary: 0x6e1f4a,
      inner: 0xded4ec,
      sash: 0x3c0f28,
      trim: 0xdc7aff,
      gem: 0xff4a8d,
      emissive: 0x280c3a,
    },
    hairCol: 0x261a38,
    haloCol: 0xc864ff,
  },
  {
    id: 'char_0_celestial',
    ln: 0,
    name: 'เซียนกระบี่เทวราชันย์',
    rarity: 3,
    icon: '👑',
    desc: 'ชุดไหมสวรรค์สีขาวมุกขลิบทองบริสุทธิ์ พร้อมวงแหวนปราณเซียนกระบี่',
    statRole: 'assault',
    theme: {
      primary: 0xf4efe4,
      secondary: 0xb82434,
      inner: 0xffffff,
      sash: 0x8f1a28,
      trim: 0xffd23a,
      gem: 0x4ae8ff,
      emissive: 0x4a3810,
    },
    hairCol: 0xf0eadc,
    haloCol: 0xffd23a,
  },

  // 1: สายกายา (Vanguard)
  {
    id: 'char_1_default',
    ln: 1,
    name: 'เกราะหยกสำริด (ดั้งเดิม)',
    rarity: 0,
    icon: '🛡️',
    desc: 'ชุดเกราะปราณสีเขียวมรกตเสริมแผ่นเหล็กสำริดแนวหน้า',
    statRole: 'bastion',
    theme: {
      primary: 0x225c40,
      secondary: 0x423123,
      inner: 0xe6dcc6,
      sash: 0x3b2414,
      trim: 0xdca846,
      gem: 0x54e888,
      emissive: 0x0a2416,
    },
  },
  {
    id: 'char_1_iron',
    ln: 1,
    name: 'นักรบศิลาเหล็กไหล',
    rarity: 1,
    icon: '🪨',
    desc: 'เกราะหนักสีเทานิลเสริมปราณฟ้าคราม ทนทานดุจขุนเขา',
    statRole: 'bastion',
    theme: {
      primary: 0x3b4856,
      secondary: 0x1e2630,
      inner: 0xd9e0e8,
      sash: 0x24303c,
      trim: 0x74d4ff,
      gem: 0x54d8ff,
      emissive: 0x102838,
    },
  },
  {
    id: 'char_1_inferno',
    ln: 1,
    name: 'พยัคฆ์โลกันตร์อัคคี',
    rarity: 2,
    icon: '🔥',
    desc: 'ชุดเกราะภูเขาไฟสีเพลิงแดงเข้ม ขลิบทองแดงลุกโชน',
    statRole: 'assault',
    theme: {
      primary: 0x7a1e18,
      secondary: 0x2c1412,
      inner: 0xf4dec8,
      sash: 0x4d180e,
      trim: 0xff9238,
      gem: 0xff5a22,
      emissive: 0x461206,
    },
    haloCol: 0xff7030,
  },
  {
    id: 'char_1_xuanwu',
    ln: 1,
    name: 'เกราะทองเทพเสวียนอู่',
    rarity: 3,
    icon: '🐉',
    desc: 'มหาเกราะทองอร่ามแห่งผู้พิทักษ์สวรรค์ ส่องรัศมีหยกอมตะ',
    statRole: 'bastion',
    theme: {
      primary: 0xc28a26,
      secondary: 0x174438,
      inner: 0xfff6e0,
      sash: 0x18342a,
      trim: 0xffe466,
      gem: 0x4effc2,
      emissive: 0x523608,
    },
    hairCol: 0xffeec8,
    haloCol: 0xffd23a,
  },

  // 2: สายธาตุ (Elementalist)
  {
    id: 'char_2_default',
    ln: 2,
    name: 'อาภรณ์เบญจธาตุ (ดั้งเดิม)',
    rarity: 0,
    icon: '🪄',
    desc: 'ชุดคลุมจอมเวทสีน้ำเงินครามตัดม่วงและขอบฟ้าเรืองแสง',
    statRole: 'arcane',
    theme: {
      primary: 0x2148a8,
      secondary: 0x5c2ca6,
      inner: 0xeef5ff,
      sash: 0x18224c,
      trim: 0x6ce0ff,
      gem: 0x60e8ff,
      emissive: 0x122658,
    },
  },
  {
    id: 'char_2_phoenix',
    ln: 2,
    name: 'จอมเวทหงส์เพลิงสุริยัน',
    rarity: 1,
    icon: '🪭',
    desc: 'ชุดคลุมสีส้มเพลิงหงส์แดง ปลุกปราณธาตุไฟอันร้อนแรง',
    statRole: 'assault',
    theme: {
      primary: 0xb83820,
      secondary: 0x6e1424,
      inner: 0xfff2dc,
      sash: 0x421014,
      trim: 0xffca4a,
      gem: 0xff7a30,
      emissive: 0x461408,
    },
  },
  {
    id: 'char_2_abyss',
    ln: 2,
    name: 'ปราชญ์สมุทรดารา',
    rarity: 2,
    icon: '🌊',
    desc: 'ชุดคลุมน้ำทะเลลึกประดับมุกคราม เปี่ยมพลังวารีและดวงดาว',
    statRole: 'vital',
    theme: {
      primary: 0x0f5c78,
      secondary: 0x142c54,
      inner: 0xe6fbff,
      sash: 0x0c3448,
      trim: 0x64f4ff,
      gem: 0x3ce8ff,
      emissive: 0x0a384c,
    },
    hairCol: 0xb8f0ff,
    haloCol: 0x48dcff,
  },
  {
    id: 'char_2_astral',
    ln: 2,
    name: 'มหาเซียนจักรวาลนิรันดร์',
    rarity: 3,
    icon: '🌌',
    desc: 'ชุดคลุมดาราจักรสีม่วงล้ำลึกขลิบทองสุกใส ลอยเด่นด้วยวงแหวนสวรรค์',
    statRole: 'arcane',
    theme: {
      primary: 0x481a88,
      secondary: 0x1a0c3c,
      inner: 0xf8f0ff,
      sash: 0x2e1058,
      trim: 0xffdc64,
      gem: 0xe480ff,
      emissive: 0x321066,
    },
    hairCol: 0xf5e8ff,
    haloCol: 0xd078ff,
  },

  // 3: สายโอสถ (Alchemist)
  {
    id: 'char_3_default',
    ln: 3,
    name: 'ชุดบุปผาหยก (ดั้งเดิม)',
    rarity: 0,
    icon: '🏺',
    desc: 'อาภรณ์นักปรุงยาสีเขียวหยกสดตัดชมพูบัวสวรรค์',
    statRole: 'vital',
    theme: {
      primary: 0x2c8c6c,
      secondary: 0xf078b4,
      inner: 0xfef7ec,
      sash: 0xb44278,
      trim: 0xf2ce72,
      gem: 0x7effb8,
      emissive: 0x0d3626,
    },
  },
  {
    id: 'char_3_peach',
    ln: 3,
    name: 'หมอเทวดาดอกท้อ',
    rarity: 1,
    icon: '🌸',
    desc: 'ชุดสีชมพูกลีบท้ออ่อนตัดขาวบริสุทธิ์ อบอวลด้วยกลิ่นโอสถทิพย์',
    statRole: 'vital',
    theme: {
      primary: 0xd65e94,
      secondary: 0xfff0f6,
      inner: 0xffffff,
      sash: 0x942e5c,
      trim: 0xffe082,
      gem: 0xff9cd4,
      emissive: 0x42142a,
    },
  },
  {
    id: 'char_3_forest',
    ln: 3,
    name: 'เซียนพฤกษาพันปี',
    rarity: 2,
    icon: '🌿',
    desc: 'อาภรณ์มรกตเข้มลวดลายพฤกษาโบราณ ฟื้นฟูชีวิตดุจป่าอมตะ',
    statRole: 'bastion',
    theme: {
      primary: 0x1a6848,
      secondary: 0x4eb87a,
      inner: 0xf2fff4,
      sash: 0x2e4e24,
      trim: 0xd6f57e,
      gem: 0x74ffaa,
      emissive: 0x0c3824,
    },
    haloCol: 0x6ef0a4,
  },
  {
    id: 'char_3_immortal',
    ln: 3,
    name: 'เทพธิดาโอสถอมฤต',
    rarity: 3,
    icon: '🪷',
    desc: 'ชุดเซียนหยกขาวประดับบัวทองสวรรค์ เปล่งรัศมีรักษาอันศักดิ์สิทธิ์',
    statRole: 'vital',
    theme: {
      primary: 0xeafaf2,
      secondary: 0xff84c0,
      inner: 0xffffff,
      sash: 0x2aa87c,
      trim: 0xffd23a,
      gem: 0x5effd8,
      emissive: 0x2a5444,
    },
    hairCol: 0xf6fff9,
    haloCol: 0xff98d4,
  },

  // 4: สายค่ายกล (Tactician)
  {
    id: 'char_4_default',
    ln: 4,
    name: 'ชุดกุนซืออำพัน (ดั้งเดิม)',
    rarity: 0,
    icon: '🏹',
    desc: 'อาภรณ์กุนซือสีทองอำพันตัดครามเข้มแห่งผู้วางค่ายกล',
    statRole: 'arcane',
    theme: {
      primary: 0xb86c18,
      secondary: 0x1e3c4c,
      inner: 0xf7efe0,
      sash: 0x26241d,
      trim: 0xffcf48,
      gem: 0xffc844,
      emissive: 0x3a2006,
    },
  },
  {
    id: 'char_4_shadow',
    ln: 4,
    name: 'เงาธนูรัตติกาล',
    rarity: 1,
    icon: '🦅',
    desc: 'ชุดจู่โจมคล่องแคล่วสีดำเทาตัดเขียวมรกต พรางกายกลางสนามรบ',
    statRole: 'swift',
    theme: {
      primary: 0x222c34,
      secondary: 0x164a42,
      inner: 0xdde8e6,
      sash: 0x14181e,
      trim: 0x5ee8b8,
      gem: 0x48ffc4,
      emissive: 0x0a2c24,
    },
  },
  {
    id: 'char_4_cyber',
    ln: 4,
    name: 'จอมค่ายกลนาโนเทค',
    rarity: 2,
    icon: '💠',
    desc: 'ชุดเกราะเบาเส้นใยแสงสีกรมท่า-นีออนส้ม ดุจเทคโนโลยีโบราณล้ำยุค',
    statRole: 'arcane',
    theme: {
      primary: 0x1e2c52,
      secondary: 0xd64820,
      inner: 0xedf6ff,
      sash: 0x12182c,
      trim: 0x52e8ff,
      gem: 0xff6e38,
      emissive: 0x102854,
    },
    haloCol: 0x52e8ff,
  },
  {
    id: 'char_4_imperial',
    ln: 4,
    name: 'มหาเสนาบดีดาราแปดทิศ',
    rarity: 3,
    icon: '🧭',
    desc: 'ชุดขุนพลจักรพรรดิสีแดงชาดตัดทองคำขาว ครอบครองค่ายกลสวรรค์',
    statRole: 'balanced',
    theme: {
      primary: 0x8e1a28,
      secondary: 0xf2ead6,
      inner: 0xfffaf0,
      sash: 0x2c1c12,
      trim: 0xffd23a,
      gem: 0x70f0ff,
      emissive: 0x461212,
    },
    hairCol: 0xfff2d0,
    haloCol: 0xffd23a,
  },

  // 5: สายช่าง (Artisan)
  {
    id: 'char_5_default',
    ln: 5,
    name: 'ชุดช่างทองเหลือง (ดั้งเดิม)',
    rarity: 0,
    icon: '🔧',
    desc: 'ชุดผู้ดูแลสำนักสีน้ำตาลทองตัดเขียวหยก พร้อมกระเป๋าเครื่องมือ',
    statRole: 'balanced',
    theme: {
      primary: 0xb88438,
      secondary: 0x366a58,
      inner: 0xf7efde,
      sash: 0x4a301a,
      trim: 0xf0c254,
      gem: 0x78e8a8,
      emissive: 0x281a06,
    },
  },
  {
    id: 'char_5_steam',
    ln: 5,
    name: 'วิศวกรไอน้ำทองแดง',
    rarity: 1,
    icon: '⚙️',
    desc: 'ชุดช่างกลยุทธภัณฑ์สีทองแดงเข้มตัดน้ำเงินกลไก พร้อมเฟืองเรืองแสง',
    statRole: 'assault',
    theme: {
      primary: 0x8c4424,
      secondary: 0x2a4664,
      inner: 0xf5e8d4,
      sash: 0x362014,
      trim: 0xffae42,
      gem: 0x58e2ff,
      emissive: 0x341608,
    },
  },
  {
    id: 'char_5_jade',
    ln: 5,
    name: 'ปรมาจารย์หุ่นหยกโบราณ',
    rarity: 2,
    icon: '🤖',
    desc: 'ชุดช่างกลจักรพรรดิสีเขียวเทอร์ควอยซ์ตัดทองคำ ควบคุมหุ่นกลเซียน',
    statRole: 'vital',
    theme: {
      primary: 0x1e665c,
      secondary: 0x1b2e3c,
      inner: 0xeafff8,
      sash: 0x243c32,
      trim: 0xffcf58,
      gem: 0x5effb8,
      emissive: 0x0a342c,
    },
    haloCol: 0x5effb8,
  },
  {
    id: 'char_5_divine',
    ln: 5,
    name: 'เทพช่างสวรรค์สร้างภพ',
    rarity: 3,
    icon: '👑',
    desc: 'อาภรณ์เทวะสีขาวมุก-ทองเหลืองนิรันดร์ ส่องแสงประดิษฐ์แห่งสรวงสวรรค์',
    statRole: 'arcane',
    theme: {
      primary: 0xeee4ce,
      secondary: 0x9c5a18,
      inner: 0xffffff,
      sash: 0x523214,
      trim: 0xffd23a,
      gem: 0x4af0ff,
      emissive: 0x583e10,
    },
    hairCol: 0xffefc6,
    haloCol: 0xffd23a,
  },

  // 6: สายดาบยักษ์ (Colossus Blade)
  {
    id: 'char_6_default',
    ln: 6,
    name: 'เกราะดาบยักษ์อัคคี (ดั้งเดิม)',
    rarity: 0,
    icon: '🗡️',
    desc: 'ชุดนักรบดาบยักษ์สีส้มเพลิงตัดเหล็กกล้า (สวมใส่ได้ทุกสายอาชีพ)',
    statRole: 'assault',
    theme: {
      primary: 0xb84018,
      secondary: 0x2a1a16,
      inner: 0xf7eee2,
      sash: 0x3b1e10,
      trim: 0xffa838,
      gem: 0xff7838,
      emissive: 0x361006,
    },
  },
  {
    id: 'char_6_obsidian',
    ln: 6,
    name: 'ขุนพลศิลานิล',
    rarity: 1,
    icon: '🗿',
    desc: 'เกราะหนักหินดำทมิฬขลิบคริสตัลคราม แกร่งกล้าดุจกำแพงเหล็ก',
    statRole: 'bastion',
    theme: {
      primary: 0x2a303c,
      secondary: 0x161922,
      inner: 0xdce4ee,
      sash: 0x1f2532,
      trim: 0x72c8ff,
      gem: 0x58d8ff,
      emissive: 0x101c2c,
    },
  },
  {
    id: 'char_6_inferno',
    ln: 6,
    name: 'จอมดาบโลกันตร์เพลิง',
    rarity: 2,
    icon: '🌋',
    desc: 'เกราะภูเขาไฟแดงฉานประดับทองคำเปลว แผ่รังสีสังหารบอส',
    statRole: 'assault',
    theme: {
      primary: 0x8f1a18,
      secondary: 0x221010,
      inner: 0xf9e5d4,
      sash: 0x4a120c,
      trim: 0xffb238,
      gem: 0xff5e28,
      emissive: 0x481006,
    },
    haloCol: 0xff6e28,
  },
  {
    id: 'char_6_sovereign',
    ln: 6,
    name: 'ราชันย์ดาบยักษ์ทลายสวรรค์',
    rarity: 3,
    icon: '👑',
    desc: 'ชุดมหาจอมทัพทองคำดำเปล่งรัศมีพิพากษา สะบั้นฟ้าสะท้านปฐพี',
    statRole: 'assault',
    theme: {
      primary: 0x241d2a,
      secondary: 0xb8781e,
      inner: 0xfff5e4,
      sash: 0x641820,
      trim: 0xffdc54,
      gem: 0xff5a4a,
      emissive: 0x4a2a0a,
    },
    hairCol: 0xf8ead0,
    haloCol: 0xffc63a,
  },

  // 7: สายทวน (Spear Vanguard)
  {
    id: 'char_7_default',
    ln: 7,
    name: 'เกราะทวนนภากาศ (ดั้งเดิม)',
    rarity: 0,
    icon: '🔱',
    desc: 'ชุดขุนพลทวนสีฟ้าครามตัดเงินวาววับ (สวมใส่ได้ทุกสายอาชีพ)',
    statRole: 'balanced',
    theme: {
      primary: 0x1a6c9e,
      secondary: 0x1a2844,
      inner: 0xeef8ff,
      sash: 0x16324a,
      trim: 0x8ae6ff,
      gem: 0x38c8ff,
      emissive: 0x0a2844,
    },
  },
  {
    id: 'char_7_gale',
    ln: 7,
    name: 'แม่ทัพทวนวายุมรกต',
    rarity: 1,
    icon: '🍃',
    desc: 'เกราะเบาสีเขียวมรกต-เงิน เคลื่อนที่ทะลวงแนวรบดั่งพายุ',
    statRole: 'swift',
    theme: {
      primary: 0x1e7868,
      secondary: 0x16323c,
      inner: 0xeefff8,
      sash: 0x16443a,
      trim: 0x8effd4,
      gem: 0x4ef0a8,
      emissive: 0x0a382c,
    },
  },
  {
    id: 'char_7_crimson',
    ln: 7,
    name: 'จอมทวนมังกรโลหิต',
    rarity: 2,
    icon: '🐉',
    desc: 'ชุดศึกสีแดงชาดตัดนิลขลิบทองของขุนพลไร้พ่ายแห่งแดนเหนือ',
    statRole: 'assault',
    theme: {
      primary: 0x9c1e2e,
      secondary: 0x1d1c28,
      inner: 0xfcf2e8,
      sash: 0x481018,
      trim: 0xffcf54,
      gem: 0xff4c58,
      emissive: 0x3c0a12,
    },
    haloCol: 0xff5a5a,
  },
  {
    id: 'char_7_celestial',
    ln: 7,
    name: 'เทพสงครามทวนนภาอมตะ',
    rarity: 3,
    icon: '⚡',
    desc: 'มหาเกราะขาวทองแห่งจอมทัพสวรรค์ ส่องประกายสายฟ้าสีครามเจิดจ้า',
    statRole: 'balanced',
    theme: {
      primary: 0xedf4ff,
      secondary: 0x1b4e8c,
      inner: 0xffffff,
      sash: 0x143866,
      trim: 0xffd23a,
      gem: 0x4ae8ff,
      emissive: 0x1c4878,
    },
    hairCol: 0xe6f4ff,
    haloCol: 0x58dcff,
  },

  // 8: สายปืนกล (Gunner)
  {
    id: 'char_8_default',
    ln: 8,
    name: 'อาภรณ์พลปืนกล (ดั้งเดิม)',
    rarity: 0,
    icon: '🔫',
    desc: 'ชุดคลุมพลแม่นปืนสีทองเหลืองตัดดำนิล (สวมใส่ได้ทุกสายอาชีพ)',
    statRole: 'swift',
    theme: {
      primary: 0x9e5e18,
      secondary: 0x222630,
      inner: 0xf5ecdc,
      sash: 0x2e2214,
      trim: 0xffc448,
      gem: 0xffb444,
      emissive: 0x2c1a06,
    },
  },
  {
    id: 'char_8_ranger',
    ln: 8,
    name: 'พลปืนกลรุ่งอรุณ',
    rarity: 1,
    icon: '🎯',
    desc: 'ชุดลายพรางฟ้า-ทองเหลืองคล่องตัว ออกแบบมาเพื่อยิงรัวต่อเนื่อง',
    statRole: 'swift',
    theme: {
      primary: 0x264c6c,
      secondary: 0x5a3e20,
      inner: 0xf2f6fa,
      sash: 0x1c2c3c,
      trim: 0xffce54,
      gem: 0x5ae8ff,
      emissive: 0x12283c,
    },
  },
  {
    id: 'char_8_volt',
    ln: 8,
    name: 'มือปืนปราณสายฟ้า',
    rarity: 2,
    icon: '💠',
    desc: 'ชุดเกราะกลไกสีน้ำเงินเข้มประดับวงจรปราณนีออนฟ้าสว่าง',
    statRole: 'arcane',
    theme: {
      primary: 0x182648,
      secondary: 0x10182a,
      inner: 0xe8f8ff,
      sash: 0x1a3868,
      trim: 0x4ef0ff,
      gem: 0x38e2ff,
      emissive: 0x0c345a,
    },
    hairCol: 0xc8f4ff,
    haloCol: 0x48e8ff,
  },
  {
    id: 'char_8_starforge',
    ln: 8,
    name: 'เทพศาสตราปืนกลดาราจักร',
    rarity: 3,
    icon: '🌟',
    desc: 'ชุดจอมยุทธจักรกลทองคำขาวเปล่งแสงดาราสวรรค์ รัวกระสุนทลายฟ้า',
    statRole: 'assault',
    theme: {
      primary: 0xf4eee0,
      secondary: 0x9c4818,
      inner: 0xffffff,
      sash: 0x2a1c14,
      trim: 0xffd23a,
      gem: 0x52f2ff,
      emissive: 0x4c3410,
    },
    hairCol: 0xfff4d6,
    haloCol: 0xffd23a,
  },

  // 9: สายนักพรต (Daoist Priest)
  {
    id: 'char_9_default',
    ln: 9,
    name: 'อาภรณ์นักพรตบัวม่วง (ดั้งเดิม)',
    rarity: 0,
    icon: '🪷',
    desc: 'ชุดนักพรตเต๋าประดับยันต์สีม่วงครามตัดทอง (สวมใส่ได้ทุกสายอาชีพ)',
    statRole: 'vital',
    theme: {
      primary: 0x5c2e9c,
      secondary: 0x22163c,
      inner: 0xf6f0ff,
      sash: 0x381a62,
      trim: 0xe0b4ff,
      gem: 0xb682ff,
      emissive: 0x241046,
    },
  },
  {
    id: 'char_9_cloud',
    ln: 9,
    name: 'นักพรตเมฆาขาวบริสุทธิ์',
    rarity: 1,
    icon: '☁️',
    desc: 'อาภรณ์ผ้าไหมสีขาวสะอาดตาตัดฟ้าอ่อน สงบเยือกเย็นดั่งปุยเมฆ',
    statRole: 'vital',
    theme: {
      primary: 0xdce8f4,
      secondary: 0x2a547c,
      inner: 0xffffff,
      sash: 0x386694,
      trim: 0xa4dcff,
      gem: 0x70e8ff,
      emissive: 0x1c344a,
    },
    hairCol: 0xf2f6fa,
  },
  {
    id: 'char_9_yin',
    ln: 9,
    name: 'ปรมาจารย์ไท่จี๋หยินหยาง',
    rarity: 2,
    icon: '☯️',
    desc: 'ชุดคลุมหยินหยางขาวดำขลิบม่วงทมิฬ ผสานสมดุลแห่งฟ้าดิน',
    statRole: 'arcane',
    theme: {
      primary: 0x1c1c28,
      secondary: 0xf2f0eb,
      inner: 0xffffff,
      sash: 0x482278,
      trim: 0xd8a8ff,
      gem: 0xc878ff,
      emissive: 0x261442,
    },
    haloCol: 0xc878ff,
  },
  {
    id: 'char_9_celestial',
    ln: 9,
    name: 'มหาปุโรหิตเซียนเก้าสวรรค์',
    rarity: 3,
    icon: '🪷',
    desc: 'ชุดคลุมพิธีศักดิ์สิทธิ์สีม่วงครามขลิบทองคำ ประทับตราเซียนเก้าชั้นฟ้า',
    statRole: 'vital',
    theme: {
      primary: 0x4c1d88,
      secondary: 0xf6eee0,
      inner: 0xffffff,
      sash: 0x7228a8,
      trim: 0xffd23a,
      gem: 0x80f4ff,
      emissive: 0x361466,
    },
    hairCol: 0xf6f0ff,
    haloCol: 0xffd23a,
  },

  // 10: สายหมัดปราณ (Qi Brawler)
  {
    id: 'char_10_default',
    ln: 10,
    name: 'ชุดหมัดปราณพยัคฆ์ (ดั้งเดิม)',
    rarity: 0,
    icon: '🦾',
    desc: 'ชุดจอมยุทธหมัดสั้นสีแดงทองทะมัดทะแมง (สวมใส่ได้ทุกสายอาชีพ)',
    statRole: 'assault',
    theme: {
      primary: 0xc44c1c,
      secondary: 0x2c1c18,
      inner: 0xf8efe6,
      sash: 0x482210,
      trim: 0xffbe54,
      gem: 0xffa040,
      emissive: 0x361408,
    },
  },
  {
    id: 'char_10_jade',
    ln: 10,
    name: 'จอมหมัดหยกภูผา',
    rarity: 1,
    icon: '💚',
    desc: 'ชุดฝึกยุทธสีเขียวมรกต-น้ำตาลเข้ม เสริมกายาแกร่งดุจศิลาหยก',
    statRole: 'bastion',
    theme: {
      primary: 0x1e6c4a,
      secondary: 0x2c241c,
      inner: 0xf2f7ef,
      sash: 0x14442e,
      trim: 0x7effb2,
      gem: 0x52f29c,
      emissive: 0x0a3420,
    },
  },
  {
    id: 'char_10_thunder',
    ln: 10,
    name: 'ราชสีห์หมัดอัสนี',
    rarity: 2,
    icon: '⚡',
    desc: 'ชุดจอมยุทธสีคราม-ทองอร่าม ปลดปล่อยเพลงหมัดเร็วปานสายฟ้าฟาด',
    statRole: 'swift',
    theme: {
      primary: 0x1a387c,
      secondary: 0xc88418,
      inner: 0xf4f8ff,
      sash: 0x122248,
      trim: 0xffde4c,
      gem: 0x60ecff,
      emissive: 0x142a5a,
    },
    haloCol: 0x60ecff,
  },
  {
    id: 'char_10_asura',
    ln: 10,
    name: 'เทพยุทธหมัดสุริยันอมตะ',
    rarity: 3,
    icon: '🔥',
    desc: 'อาภรณ์อสูรเทพทองคำแดง ลุกโชนด้วยปราณสุริยันดูดกลืนพลังศัตรู',
    statRole: 'assault',
    theme: {
      primary: 0xb81c22,
      secondary: 0xd49624,
      inner: 0xfff8ec,
      sash: 0x481010,
      trim: 0xffe262,
      gem: 0xff802e,
      emissive: 0x541808,
    },
    hairCol: 0xffecc8,
    haloCol: 0xff8832,
  },

  // 11: สายเงา (Shadow Assassin)
  {
    id: 'char_11_default',
    ln: 11,
    name: 'อาภรณ์เงาจันทรา (ดั้งเดิม)',
    rarity: 0,
    icon: '🌙',
    desc: 'ชุดนักฆ่าเร้นเงาสีดำม่วงลึกลับขลิบเงิน (สวมใส่ได้ทุกสายอาชีพ)',
    statRole: 'swift',
    theme: {
      primary: 0x261c38,
      secondary: 0x481a54,
      inner: 0xe6dcef,
      sash: 0x1a1228,
      trim: 0xd888ff,
      gem: 0xc864ff,
      emissive: 0x220a34,
    },
  },
  {
    id: 'char_11_mist',
    ln: 11,
    name: 'มือสังหารหมอกมรกต',
    rarity: 1,
    icon: '🌫️',
    desc: 'ชุดเร้นกายสีดำ-เขียวมรกต กลมกลืนกับหมอกราตรีกลางหุบเขา',
    statRole: 'swift',
    theme: {
      primary: 0x1a282c,
      secondary: 0x124c40,
      inner: 0xdcf0ec,
      sash: 0x101c1e,
      trim: 0x54f0a8,
      gem: 0x44ffa0,
      emissive: 0x082c22,
    },
  },
  {
    id: 'char_11_blood',
    ln: 11,
    name: 'เงาโลหิตจันทราแดง',
    rarity: 2,
    icon: '🩸',
    desc: 'ชุดนักฆ่าดำสนิทขลิบแดงโลหิต ประหารเป้าหมายในพริบตาเดียว',
    statRole: 'assault',
    theme: {
      primary: 0x1a141c,
      secondary: 0x821426,
      inner: 0xf2dce2,
      sash: 0x380c14,
      trim: 0xff4c66,
      gem: 0xff304c,
      emissive: 0x380810,
    },
    haloCol: 0xff3b58,
  },
  {
    id: 'char_11_eclipse',
    ln: 11,
    name: 'จักรพรรดิเงาสุริยคราส',
    rarity: 3,
    icon: '🌑',
    desc: 'อาภรณ์เงาทมิฬตัดทองคำสุริยคราส พร้อมวงแหวนมิติเร้นกายไร้เทียมทาน',
    statRole: 'swift',
    theme: {
      primary: 0x1a1426,
      secondary: 0xb68222,
      inner: 0xf8f0ff,
      sash: 0x321450,
      trim: 0xffd23a,
      gem: 0xd67aff,
      emissive: 0x321652,
    },
    hairCol: 0xe6d4ff,
    haloCol: 0xd074ff,
  },
];

// 58 Weapon Skins covering all 12 professions (34 original for 0..5 + 24 new for 6..11)
export const WEAPON_SKIN_CATALOG: WeaponSkinDef[] = [
  // 0: สายกระบี่ (6)
  {
    id: 'wpn_sword_classic',
    style: 'sword_classic',
    ln: 0,
    name: 'กระบี่เมฆาคล้อย (ดั้งเดิม)',
    rarity: 0,
    icon: '⚔️',
    desc: 'กระบี่วิญญาณมาตรฐานของสายกระบี่',
    statRole: 'assault',
  },
  {
    id: 'wpn_sword_frost',
    style: 'sword_frost',
    ln: 0,
    name: 'กระบี่เหมันต์เยือกแข็ง',
    rarity: 1,
    icon: '❄️',
    desc: 'ใบกระบี่ผลึกน้ำแข็งโปร่งแสง ปลดปล่อยประกายหิมะ',
    statRole: 'arcane',
    fxColor: 0x7ae8ff,
  },
  {
    id: 'wpn_katana_crimson',
    style: 'katana_crimson',
    ln: 0,
    name: 'คาตานะเพลิงโลหิต',
    rarity: 2,
    icon: '🗡️',
    desc: 'ดาบโค้งคมกริบสีแดงชาด สะบั้นคลื่นปราณโลหิต',
    statRole: 'assault',
    fxColor: 0xff3b4e,
  },
  {
    id: 'wpn_sword_lotus_twin',
    style: 'sword_lotus_twin',
    ln: 0,
    name: 'กระบี่บัวเงินแสงจันทร์',
    rarity: 2,
    icon: '🌙',
    desc: 'กระบี่เรียวหรูประดับเสี้ยวจันทร์แสงม่วง',
    statRole: 'swift',
    fxColor: 0xc588ff,
  },
  {
    id: 'wpn_lightsaber_jade',
    style: 'lightsaber_jade',
    ln: 0,
    name: 'ดาบแสงจักรวาลนิรันดร์',
    rarity: 3,
    icon: '⚡',
    desc: 'ลำแสงปราณบริสุทธิ์สีฟ้าเจิดจ้าดุจดาบแสงเซียน',
    statRole: 'swift',
    fxColor: 0x3ee8ff,
  },
  {
    id: 'wpn_greatsword_dragon',
    style: 'greatsword_dragon',
    ln: 0,
    name: 'ดาบใหญ่มังกรทอง',
    rarity: 3,
    icon: '🐉',
    desc: 'มหาดาบเกล็ดมังกรทองคำ ปลดปล่อยคลื่นฟันทลายฟ้า',
    statRole: 'assault',
    fxColor: 0xffbf3c,
  },

  // 1: สายกายา (6)
  {
    id: 'wpn_shield_xianxia',
    style: 'shield_xianxia',
    ln: 1,
    name: 'โล่พยัคฆ์เสวียนอู่ (ดั้งเดิม)',
    rarity: 0,
    icon: '🛡️',
    desc: 'โล่โบราณสลักลวดลายพยัคฆ์ประจำสายกายา',
    statRole: 'bastion',
  },
  {
    id: 'wpn_gauntlet_iron',
    style: 'gauntlet_iron',
    ln: 1,
    name: 'ถุงมือเกราะสุริยัน',
    rarity: 1,
    icon: '🦾',
    desc: 'สนับแขนเหล็กกล้าติดตั้งแกนพลังงานสีทองอร่าม',
    statRole: 'assault',
    fxColor: 0xffc848,
  },
  {
    id: 'wpn_shield_captain',
    style: 'shield_captain',
    ln: 1,
    name: 'โล่ดาวพิทักษ์ภพ',
    rarity: 2,
    icon: '⭐',
    desc: 'โล่กลมไตรรงค์ดาวเงิน ปาแฉกสะท้อนศัตรู',
    statRole: 'bastion',
    fxColor: 0x4aa8ff,
  },
  {
    id: 'wpn_axe_titan',
    style: 'axe_titan',
    ln: 1,
    name: 'ขวานยักษ์ผ่าปฐพี',
    rarity: 2,
    icon: '🪓',
    desc: 'ขวานศึกลาวาเดือดพล่าน ทลายแนวรบศัตรูในพริบตา',
    statRole: 'assault',
    fxColor: 0xff622e,
  },
  {
    id: 'wpn_hammer_thor',
    style: 'hammer_thor',
    ln: 1,
    name: 'ค้อนอสนีบาตเทพโยเนียร์',
    rarity: 3,
    icon: '🔨',
    desc: 'ค้อนสายฟ้าศักดิ์สิทธิ์ เรียกอัสนีบาตฟาดลงพื้น',
    statRole: 'arcane',
    fxColor: 0x6ce8ff,
  },
  {
    id: 'wpn_halberd_sky',
    style: 'halberd_sky',
    ln: 1,
    name: 'ทวนง้าวเทพสงคราม',
    rarity: 3,
    icon: '🔱',
    desc: 'ง้าวจันทร์เสี้ยวแห่งจอมทัพสวรรค์ ยาวสง่างาม',
    statRole: 'bastion',
    fxColor: 0xff3b3b,
  },

  // 2: สายธาตุ (5)
  {
    id: 'wpn_staff_lotus',
    style: 'staff_lotus',
    ln: 2,
    name: 'คทาหยกเบญจธาตุ (ดั้งเดิม)',
    rarity: 0,
    icon: '🔮',
    desc: 'คทาแก้วรวมปราณธาตุทั้งห้าประจำสายธาตุ',
    statRole: 'arcane',
  },
  {
    id: 'wpn_wand_elder',
    style: 'wand_elder',
    ln: 2,
    name: 'ไม้กายสิทธิ์เอลเดอร์',
    rarity: 1,
    icon: '🪄',
    desc: 'ไม้กายสิทธิ์แกะสลักปมโบราณ ร่ายลำแสงเวทเฉียบคม',
    statRole: 'swift',
    fxColor: 0xa0f8ff,
  },
  {
    id: 'wpn_fan_phoenix',
    style: 'fan_phoenix',
    ln: 2,
    name: 'พัดขนนกหงส์เพลิง',
    rarity: 2,
    icon: '🪭',
    desc: 'พัดวิเศษขนนกหงส์แดง โบกพัดพายุเพลิงสุริยัน',
    statRole: 'assault',
    fxColor: 0xff6b38,
  },
  {
    id: 'wpn_scepter_loki',
    style: 'scepter_loki',
    ln: 2,
    name: 'คทามณีจิตวิญญาณ',
    rarity: 2,
    icon: '⚡',
    desc: 'คทาทองประดับมณีสีฟ้าเรืองแสงแห่งจ้าวเล่ห์มายา',
    statRole: 'arcane',
    fxColor: 0x38d8ff,
  },
  {
    id: 'wpn_trident_abyss',
    style: 'trident_abyss',
    ln: 2,
    name: 'สามง่ามจ้าวสมุทรสวรรค์',
    rarity: 3,
    icon: '🔱',
    desc: 'ตรีศูลทองคำแห่งมังกรทะเล ควบคุมคลื่นยักษ์และสายฟ้า',
    statRole: 'arcane',
    fxColor: 0x30c8ff,
  },

  // 3: สายโอสถ (5)
  {
    id: 'wpn_gourd_jade',
    style: 'gourd_jade',
    ln: 3,
    name: 'น้ำเต้าหยกปรุงยา (ดั้งเดิม)',
    rarity: 0,
    icon: '🏺',
    desc: 'น้ำเต้าโอสถคู่กายนักปรุงยาประจำสำนัก',
    statRole: 'vital',
    fxColor: 0x52ebb0,
  },
  {
    id: 'wpn_wand_life',
    style: 'wand_life',
    ln: 3,
    name: 'กิ่งพฤกษาอมตะนิรันดร์',
    rarity: 1,
    icon: '🌿',
    desc: 'กิ่งหลิวทิพย์ผลิบานดอกบัวชมพู ฟื้นฟูทีมดั่งสายลมฤดูใบไม้ผลิ',
    statRole: 'vital',
    fxColor: 0x7affc8,
  },
  {
    id: 'wpn_scroll_alchemy',
    style: 'scroll_alchemy',
    ln: 3,
    name: 'มหาคัมภีร์โอสถมรกต',
    rarity: 2,
    icon: '📜',
    desc: 'ม้วนคัมภีร์หยกโบราณจารึกสูตรยาอมฤต',
    statRole: 'arcane',
    fxColor: 0x80ff9f,
  },
  {
    id: 'wpn_censer_lotus',
    style: 'censer_lotus',
    ln: 3,
    name: 'กระถางกำยานดอกบัวหยก',
    rarity: 2,
    icon: '🪷',
    desc: 'เตากำยานลอยตัวพ่นหมอกปราณหอมหวนรักษาบาดแผล',
    statRole: 'bastion',
    fxColor: 0xff94cc,
  },
  {
    id: 'wpn_bell_spirit',
    style: 'bell_spirit',
    ln: 3,
    name: 'ระฆังวิญญาณสวรรค์อมตะ',
    rarity: 3,
    icon: '🔔',
    desc: 'กระดิ่งทองศักดิ์สิทธิ์ สั่นพ้องคลื่นปราณคุ้มครองทั้งทัพ',
    statRole: 'vital',
    fxColor: 0xffe474,
  },

  // 4: สายค่ายกล (5)
  {
    id: 'wpn_bow_runic',
    style: 'bow_runic',
    ln: 4,
    name: 'คันธนูค่ายกลยันต์ (ดั้งเดิม)',
    rarity: 0,
    icon: '🏹',
    desc: 'ธนูปราณสลักยันต์มาตรฐานของสายค่ายกล',
    statRole: 'swift',
  },
  {
    id: 'wpn_compass_bagua',
    style: 'compass_bagua',
    ln: 4,
    name: 'จานค่ายกลแปดทิศ',
    rarity: 1,
    icon: '🧭',
    desc: 'เข็มทิศหยกหมุนค่ายกล สั่งศรยันต์โจมตีแม่นยำ',
    statRole: 'arcane',
    fxColor: 0xffd24a,
  },
  {
    id: 'wpn_crossbow_dragon',
    style: 'crossbow_dragon',
    ln: 4,
    name: 'หน้าไม้มังกรกลพยัคฆ์',
    rarity: 2,
    icon: '🏹',
    desc: 'หน้าไม้กลไกคู่ความเร็วสูง ยิงศรพลังงานสีครามต่อเนื่อง',
    statRole: 'swift',
    fxColor: 0x52e8ff,
  },
  {
    id: 'wpn_gauntlet_nano',
    style: 'gauntlet_nano',
    ln: 4,
    name: 'ถุงมือนาโนสุริยัน',
    rarity: 2,
    icon: '🦾',
    desc: 'ปลอกแขนเกราะนาโนสีแดง-ทอง ปล่อยลำแสงเลเซอร์แม่นยำ',
    statRole: 'assault',
    fxColor: 0xff6a3d,
  },
  {
    id: 'wpn_chakram_star',
    style: 'chakram_star',
    ln: 4,
    name: 'กงจักรดาราจักรนิรันดร์',
    rarity: 3,
    icon: '💫',
    desc: 'วงแหวนดาราสีม่วงทองหมุนวน เฉือนศัตรูเป็นวงกว้าง',
    statRole: 'arcane',
    fxColor: 0xb682ff,
  },

  // 5: สายช่าง (8)
  {
    id: 'wpn_launcher_rust',
    style: 'launcher_rust',
    ln: 5,
    name: 'ปืนใหญ่ไอน้ำโบราณ (ดั้งเดิม)',
    rarity: 0,
    icon: '🧨',
    desc: 'เครื่องยิงทองเหลืองเก่าคู่ใจสายช่าง',
    statRole: 'balanced',
    fxColor: 0xd88838,
  },
  {
    id: 'wpn_steward_mallet',
    style: 'steward_mallet',
    ln: 5,
    name: 'ค้อนหยกปฐพี',
    rarity: 1,
    icon: '⚒️',
    desc: 'ค้อนช่างโบราณด้ามไม้เนื้อดี ทุบซ่อมแซมและโจมตีมั่นคง',
    statRole: 'bastion',
    fxColor: 0xd8a848,
  },
  {
    id: 'wpn_hammer_jade_chisel',
    style: 'hammer_jade_chisel',
    ln: 5,
    name: 'ค้อนเซียนหยกนิรันดร์',
    rarity: 1,
    icon: '⚒️',
    desc: 'ค้อนสลักหยกเรืองแสงเขียว สะท้อนศิลปะช่างเซียน',
    statRole: 'vital',
    fxColor: 0x3ce89e,
  },
  {
    id: 'wpn_bot_scrap',
    style: 'bot_scrap',
    ln: 5,
    name: 'หุ่นซ่อมบำรุงปราณเขียว',
    rarity: 2,
    icon: '🤖',
    desc: 'หุ่นจักรกลโบราณช่วยยิงกระสุนปราณสีมรกต',
    statRole: 'vital',
    fxColor: 0x68f09c,
  },
  {
    id: 'wpn_launcher_gatling',
    style: 'launcher_gatling',
    ln: 5,
    name: 'ปืนกลสี่ลำกล้องโบราณ',
    rarity: 2,
    icon: '⚙️',
    desc: 'ป้อมปืนกลเฟืองลาน ยิงรัวกระสุนทองเหลืองไม่ยั้ง',
    statRole: 'swift',
    fxColor: 0xffb444,
  },
  {
    id: 'wpn_hammer_earth_anvil',
    style: 'hammer_earth_anvil',
    ln: 5,
    name: 'มหาค้อนทั่งมังกรปฐพี',
    rarity: 2,
    icon: '🔨',
    desc: 'ค้อนทั่งเหล็กกล้าหนักหน่วง สั่นสะเทือนทั้งสนามรบ',
    statRole: 'bastion',
    fxColor: 0xffb83c,
  },
  {
    id: 'wpn_bot_clockwork',
    style: 'bot_clockwork',
    ln: 5,
    name: 'มหาหุ่นยนต์ไขลานบรรพกาล',
    rarity: 3,
    icon: '🤖',
    desc: 'หุ่นจักรกลทองเหลืองชั้นสูง ยิงลำแสงปราณเทวะสีฟ้าคราม',
    statRole: 'arcane',
    fxColor: 0x58e2c4,
  },
  {
    id: 'wpn_launcher_mortar',
    style: 'launcher_mortar',
    ln: 5,
    name: 'ปืนใหญ่ทลายนภาโบราณ',
    rarity: 3,
    icon: '💣',
    desc: 'มหาปืนครกไอน้ำแรงดันสูง ระเบิดปฐพีสะท้านฟ้า',
    statRole: 'assault',
    fxColor: 0xff6830,
  },

  // 6: สายดาบยักษ์ (4)
  {
    id: 'wpn_6_default',
    style: 'greatsword_colossus',
    ln: 6,
    category: 'heavy',
    name: 'ดาบยักษ์เหล็กกล้า (ดั้งเดิม)',
    rarity: 0,
    icon: '🗡️',
    desc: 'มหาดาบเหล็กหนักประจำสายดาบยักษ์ ฟาดผ่าศัตรูเป็นวงกว้าง',
    statRole: 'assault',
    fxColor: 0xff7838,
  },
  {
    id: 'wpn_6_frost',
    style: 'greatsword_colossus',
    ln: 6,
    category: 'heavy',
    name: 'ดาบยักษ์เกล็ดเหมันต์',
    rarity: 1,
    icon: '❄️',
    desc: 'ดาบยักษ์ฝังศิลาน้ำแข็งสวรรค์ เปล่งไอเย็นทุกจังหวะฟาด',
    statRole: 'bastion',
    fxColor: 0x6ce8ff,
  },
  {
    id: 'wpn_6_crimson',
    style: 'greatsword_abyss',
    ln: 6,
    category: 'heavy',
    name: 'มหาดาบมารโลหิต',
    rarity: 2,
    icon: '🩸',
    desc: 'ดาบยักษ์อสูรประทับวงแหวนอาคม สะบั้นคลื่นโลหิตผ่าบอส',
    statRole: 'assault',
    fxColor: 0xff3b4e,
  },
  {
    id: 'wpn_6_celestial',
    style: 'greatsword_abyss',
    ln: 6,
    category: 'heavy',
    name: 'มหาดาบพิพากษาสวรรค์',
    rarity: 3,
    icon: '👑',
    desc: 'ราชันย์ศาสตราเรืองแสงทองคำนิรันดร์ ฟาดทีสะท้านทั้งเกาะ',
    statRole: 'assault',
    fxColor: 0xffd23a,
  },

  // 7: สายทวน (4)
  {
    id: 'wpn_7_default',
    style: 'spear_azure',
    ln: 7,
    category: 'heavy',
    name: 'ทวนนภาวารี (ดั้งเดิม)',
    rarity: 0,
    icon: '🔱',
    desc: 'ทวนยาวติดพู่แพรประจำสายทวน ทิ่มแทงทะลวงแนวหน้า',
    statRole: 'balanced',
    fxColor: 0x38c8ff,
  },
  {
    id: 'wpn_7_gale',
    style: 'spear_azure',
    ln: 7,
    category: 'heavy',
    name: 'ทวนวายุสีมรกต',
    rarity: 1,
    icon: '🍃',
    desc: 'ทวนเบาประจุปราณวายุ แทงต่อเนื่องรวดเร็วราวสายลม',
    statRole: 'swift',
    fxColor: 0x6effc8,
  },
  {
    id: 'wpn_7_crimson',
    style: 'halberd_sky',
    ln: 7,
    category: 'heavy',
    name: 'ทวนง้าวพยัคฆ์เพลิง',
    rarity: 2,
    icon: '🔥',
    desc: 'ทวนง้าววงพระจันทร์ลุกโชนเพลิงแดง กวาดศัตรูทั้งแถว',
    statRole: 'assault',
    fxColor: 0xff5238,
  },
  {
    id: 'wpn_7_dragon',
    style: 'spear_azure',
    ln: 7,
    category: 'heavy',
    name: 'ทวนมังกรทองทะลวงฟ้า',
    rarity: 3,
    icon: '🐉',
    desc: 'มหาทวนเทวะทองคำของจอมทัพสวรรค์ พุ่งทะลวงดุจมังกรเหิน',
    statRole: 'assault',
    fxColor: 0xffd23a,
  },

  // 8: สายปืนกล (4)
  {
    id: 'wpn_8_default',
    style: 'cannon_repeater',
    ln: 8,
    category: 'shooter',
    name: 'ปืนกลไอน้ำคู่ (ดั้งเดิม)',
    rarity: 0,
    icon: '🔫',
    desc: 'ปืนกลลำกล้องคู่ประจำสายปืนกล ยิงกระสุนปราณต่อเนื่อง',
    statRole: 'swift',
    fxColor: 0xffb444,
  },
  {
    id: 'wpn_8_volt',
    style: 'crossbow_dragon',
    ln: 8,
    category: 'shooter',
    name: 'หน้าไม้กลอัสนีคราม',
    rarity: 1,
    icon: '⚡',
    desc: 'หน้าไม้กลเร่งรอบยิงด้วยประจุสายฟ้าสีครามเจิดจ้า',
    statRole: 'swift',
    fxColor: 0x52e8ff,
  },
  {
    id: 'wpn_8_plasma',
    style: 'cannon_repeater',
    ln: 8,
    category: 'mech',
    name: 'ปืนกลปราณพลาสมา',
    rarity: 2,
    icon: '💠',
    desc: 'ปืนกลพลังงานปราณความเข้มสูง เจาะเกราะศัตรูระยะไกล',
    statRole: 'arcane',
    fxColor: 0x4ef0ff,
  },
  {
    id: 'wpn_8_celestial',
    style: 'cannon_repeater',
    ln: 8,
    category: 'shooter',
    name: 'มหาปืนกลเทวะดารา',
    rarity: 3,
    icon: '🌟',
    desc: 'ปืนกลสวรรค์ประทับศิลาดารา ยิงห่ากระสุนแสงทองไม่สิ้นสุด',
    statRole: 'assault',
    fxColor: 0xffd23a,
  },

  // 9: สายนักพรต (4)
  {
    id: 'wpn_9_default',
    style: 'bell_spirit',
    ln: 9,
    category: 'talisman',
    name: 'ระฆังยันต์นักพรต (ดั้งเดิม)',
    rarity: 0,
    icon: '🔔',
    desc: 'ระฆังวิญญาณประจำสายนักพรต สั่นพ้องคลื่นปราณคุ้มกาย',
    statRole: 'vital',
    fxColor: 0xb682ff,
  },
  {
    id: 'wpn_9_whisk',
    style: 'whisk_daoist',
    ln: 9,
    category: 'talisman',
    name: 'แส้ปัดหางม้านักพรต',
    rarity: 1,
    icon: '🪶',
    desc: 'แส้ปัดขนม้าขาวสลักอักขระเต๋า ปัดเป่าภัยและฟื้นฟูสหาย',
    statRole: 'vital',
    fxColor: 0xd8c8ff,
  },
  {
    id: 'wpn_9_talisman',
    style: 'compass_bagua',
    ln: 9,
    category: 'talisman',
    name: 'จานค่ายกลยันต์ม่วง',
    rarity: 2,
    icon: '🧭',
    desc: 'จานค่ายกลหยินหยางเรืองแสงม่วง เรียกยันต์สายฟ้าคุ้มมณฑล',
    statRole: 'arcane',
    fxColor: 0xc878ff,
  },
  {
    id: 'wpn_9_celestial',
    style: 'whisk_daoist',
    ln: 9,
    category: 'arcane',
    name: 'แส้เซียนเทวะเก้าชั้นฟ้า',
    rarity: 3,
    icon: '🪷',
    desc: 'ศาสตรานักพรตระดับเซียน เปล่งแสงทองคำปลุกพลังปราณทั้งทัพ',
    statRole: 'arcane',
    fxColor: 0xffd23a,
  },

  // 10: สายหมัดปราณ (4)
  {
    id: 'wpn_10_default',
    style: 'gauntlet_iron',
    ln: 10,
    category: 'brawl',
    name: 'สนับหมัดพยัคฆ์ (ดั้งเดิม)',
    rarity: 0,
    icon: '🦾',
    desc: 'ถุงมือเหล็กเสริมพลังหมัดประจำสายหมัดปราณ',
    statRole: 'assault',
    fxColor: 0xffa040,
  },
  {
    id: 'wpn_10_jade',
    style: 'claw_tiger',
    ln: 10,
    category: 'brawl',
    name: 'กรงเล็บปราณหยก',
    rarity: 1,
    icon: '💚',
    desc: 'กรงเล็บเหล็กประจุพลังหยก เสริมพลังชีวิตและดูดกลืนปราณ',
    statRole: 'bastion',
    fxColor: 0x5ae89c,
  },
  {
    id: 'wpn_10_blaze',
    style: 'claw_tiger',
    ln: 10,
    category: 'brawl',
    name: 'กรงเล็บพยัคฆ์เพลิง',
    rarity: 2,
    icon: '🔥',
    desc: 'กรงเล็บเปลวไฟคำราม ฉีกเกราะศัตรูด้วยคมเพลิงสามแฉก',
    statRole: 'assault',
    fxColor: 0xff622e,
  },
  {
    id: 'wpn_10_celestial',
    style: 'claw_tiger',
    ln: 10,
    category: 'brawl',
    name: 'กรงเล็บราชันย์สายฟ้า',
    rarity: 3,
    icon: '⚡',
    desc: 'กรงเล็บทองคำอสนีบาต ต่อยรัวดั่งพายุสายฟ้าไร้ต้าน',
    statRole: 'swift',
    fxColor: 0xffd23a,
  },

  // 11: สายเงา (4)
  {
    id: 'wpn_11_default',
    style: 'dagger_shadow',
    ln: 11,
    category: 'blade',
    name: 'มีดสั้นเงาจันทรา (ดั้งเดิม)',
    rarity: 0,
    icon: '🌙',
    desc: 'มีดสั้นลับคมอาบปราณเงาม่วงประจำสายเงา',
    statRole: 'swift',
    fxColor: 0xc864ff,
  },
  {
    id: 'wpn_11_venom',
    style: 'dagger_shadow',
    ln: 11,
    category: 'blade',
    name: 'เขี้ยวอสรพิษมรกต',
    rarity: 1,
    icon: '🐍',
    desc: 'มีดสั้นคมกริบสีเขียวมรกต โจมตีรวดเร็วและแม่นยำดั่งอสรพิษ',
    statRole: 'swift',
    fxColor: 0x48ff9c,
  },
  {
    id: 'wpn_11_bloodmoon',
    style: 'katana_crimson',
    ln: 11,
    category: 'blade',
    name: 'คมดาบจันทราโลหิต',
    rarity: 2,
    icon: '🩸',
    desc: 'คมดาบสีแดงฉาน ปิดฉากศัตรูเลือดน้อยด้วยคริรุนแรง',
    statRole: 'assault',
    fxColor: 0xff3b58,
  },
  {
    id: 'wpn_11_eclipse',
    style: 'dagger_shadow',
    ln: 11,
    category: 'blade',
    name: 'มีดเงาสุริยคราส',
    rarity: 3,
    icon: '🌑',
    desc: 'ศาสตราแห่งเงาสุริยคราสสีทองม่วง ฟันซ้อนมิติไร้ร่องรอย',
    statRole: 'swift',
    fxColor: 0xffb838,
  },
];

const CHAR_SKIN_BY_ID: Record<string, CharSkinDef> = {};
export const CHAR_SKINS_BY_LINEAGE: Record<number, CharSkinDef[]> = {};
for (let i = 0; i < TOTAL_LINEAGE_COUNT; i++) CHAR_SKINS_BY_LINEAGE[i] = [];
for (const def of CHAR_SKIN_CATALOG) {
  CHAR_SKIN_BY_ID[def.id] = def;
  if (!CHAR_SKINS_BY_LINEAGE[def.ln]) CHAR_SKINS_BY_LINEAGE[def.ln] = [];
  CHAR_SKINS_BY_LINEAGE[def.ln].push(def);
}

const WEAPON_SKIN_BY_ID: Record<string, WeaponSkinDef> = {};
const WEAPON_SKIN_BY_STYLE: Record<string, WeaponSkinDef> = {};
export const WEAPON_SKINS_BY_LINEAGE: Record<number, WeaponSkinDef[]> = {};
for (let i = 0; i < TOTAL_LINEAGE_COUNT; i++) WEAPON_SKINS_BY_LINEAGE[i] = [];
for (const def of WEAPON_SKIN_CATALOG) {
  def.category = getWeaponSkinCategory(def);
  WEAPON_SKIN_BY_ID[def.id] = def;
  WEAPON_SKIN_BY_STYLE[def.style] = def;
  if (!WEAPON_SKINS_BY_LINEAGE[def.ln]) WEAPON_SKINS_BY_LINEAGE[def.ln] = [];
  WEAPON_SKINS_BY_LINEAGE[def.ln].push(def);
}

export function getCharSkinDef(id?: string | null): CharSkinDef | undefined {
  return id ? CHAR_SKIN_BY_ID[id] : undefined;
}

export function getWeaponSkinDef(id?: string | null): WeaponSkinDef | undefined {
  return id ? WEAPON_SKIN_BY_ID[id] : undefined;
}

export function getWeaponSkinByStyle(style?: string | null): WeaponSkinDef | undefined {
  return style ? WEAPON_SKIN_BY_STYLE[style] : undefined;
}

export function getDefaultCharSkinForLineage(ln: number): CharSkinDef | undefined {
  return CHAR_SKINS_BY_LINEAGE[ln]?.[0];
}

export function getDefaultWeaponSkinForLineage(ln: number): WeaponSkinDef | undefined {
  return WEAPON_SKINS_BY_LINEAGE[ln]?.[0];
}

export function ensureSectSkinState(st: SectState): SectSkinState {
  if (!st.skins) {
    st.skins = {
      unlockedCharSkins: [],
      unlockedWeaponSkins: [],
      equippedCharSkinByLineage: {},
      equippedWeaponSkinByLineage: {},
      skinStars: {},
      shards: 0,
      pity: 0,
      totalPulls: 0,
      bannerMode: 'all',
      focusLn: null,
      focusStat: 'any',
    };
  }
  const s = st.skins;
  if (!Array.isArray(s.unlockedCharSkins)) s.unlockedCharSkins = [];
  if (!Array.isArray(s.unlockedWeaponSkins)) s.unlockedWeaponSkins = [];
  if (!s.equippedCharSkinByLineage || typeof s.equippedCharSkinByLineage !== 'object') {
    s.equippedCharSkinByLineage = {};
  }
  if (!s.equippedWeaponSkinByLineage || typeof s.equippedWeaponSkinByLineage !== 'object') {
    s.equippedWeaponSkinByLineage = {};
  }
  if (!s.skinStars || typeof s.skinStars !== 'object') {
    s.skinStars = {};
  }
  if (typeof s.shards !== 'number' || !Number.isFinite(s.shards) || s.shards < 0) s.shards = 0;
  if (typeof s.pity !== 'number' || !Number.isFinite(s.pity)) s.pity = 0;
  if (typeof s.totalPulls !== 'number' || !Number.isFinite(s.totalPulls)) s.totalPulls = 0;
  if (typeof s.tickets !== 'number' || !Number.isFinite(s.tickets) || s.tickets < 0) s.tickets = 0;
  if (s.bannerMode !== 'all' && s.bannerMode !== 'char' && s.bannerMode !== 'weapon') {
    s.bannerMode = 'all';
  }
  if (
    s.focusLn !== null &&
    (typeof s.focusLn !== 'number' ||
      !Number.isInteger(s.focusLn) ||
      s.focusLn < 0 ||
      s.focusLn >= TOTAL_LINEAGE_COUNT)
  ) {
    s.focusLn = null;
  }
  if (
    s.focusStat !== 'any' &&
    s.focusStat !== 'hp' &&
    s.focusStat !== 'atk' &&
    s.focusStat !== 'def' &&
    s.focusStat !== 'spd' &&
    s.focusStat !== 'qi'
  ) {
    s.focusStat = 'any';
  }

  for (let ln = 0; ln < TOTAL_LINEAGE_COUNT; ln++) {
    const defChar = getDefaultCharSkinForLineage(ln);
    if (defChar) {
      if (!s.unlockedCharSkins.includes(defChar.id)) {
        s.unlockedCharSkins.push(defChar.id);
      }
      const eqChar = s.equippedCharSkinByLineage[ln];
      if (!eqChar || !CHAR_SKIN_BY_ID[eqChar] || !s.unlockedCharSkins.includes(eqChar)) {
        s.equippedCharSkinByLineage[ln] = defChar.id;
      }
    }

    const defWpn = getDefaultWeaponSkinForLineage(ln);
    if (defWpn && defWpn.rarity === 0) {
      if (!s.unlockedWeaponSkins.includes(defWpn.id)) {
        s.unlockedWeaponSkins.push(defWpn.id);
      }
      const eqWpn = s.equippedWeaponSkinByLineage[ln];
      if (!eqWpn || !WEAPON_SKIN_BY_ID[eqWpn] || !s.unlockedWeaponSkins.includes(eqWpn)) {
        s.equippedWeaponSkinByLineage[ln] = defWpn.id;
      }
    } else {
      const eqWpn = s.equippedWeaponSkinByLineage[ln];
      const def = eqWpn ? WEAPON_SKIN_BY_ID[eqWpn] : undefined;
      if (
        eqWpn &&
        (!def ||
          !s.unlockedWeaponSkins.includes(eqWpn) ||
          !canLineageUseWeaponCategory(ln, getWeaponSkinCategory(def)))
      ) {
        delete s.equippedWeaponSkinByLineage[ln];
      }
    }
  }
  setActiveSectSkins(s);
  return s;
}

export function getActiveCharSkin(
  skins: SectSkinState | null | undefined,
  ln: number
): CharSkinDef | undefined {
  if (ln < 0 || ln >= TOTAL_LINEAGE_COUNT) return undefined;
  const id = skins?.equippedCharSkinByLineage?.[ln];
  const def = getCharSkinDef(id);
  if (def) return def;
  return getDefaultCharSkinForLineage(ln);
}

export function getActiveWeaponSkin(
  skins: SectSkinState | null | undefined,
  ln: number
): WeaponSkinDef | undefined {
  if (ln < 0 || ln >= TOTAL_LINEAGE_COUNT) return undefined;
  const id = skins?.equippedWeaponSkinByLineage?.[ln];
  const def = getWeaponSkinDef(id);
  if (def && canLineageUseWeaponCategory(ln, getWeaponSkinCategory(def))) return def;
  return getDefaultWeaponSkinForLineage(ln);
}

export function getLineageEquippedSkinBonus(
  skins: SectSkinState | null | undefined,
  ln: number
): {
  charSkin: CharSkinDef | undefined;
  wpnSkin: WeaponSkinDef | undefined;
  charBonus: SkinBonusRates;
  wpnBonus: SkinBonusRates;
  totalRates: SkinBonusRates;
  totalArr: [number, number, number, number, number];
  hasBonus: boolean;
} {
  if (ln < 0 || ln >= TOTAL_LINEAGE_COUNT) {
    return {
      charSkin: undefined,
      wpnSkin: undefined,
      charBonus: ZERO_SKIN_BONUS,
      wpnBonus: ZERO_SKIN_BONUS,
      totalRates: ZERO_SKIN_BONUS,
      totalArr: [0, 0, 0, 0, 0],
      hasBonus: false,
    };
  }
  const resolved = skins ?? activeSectSkinsRef;
  const charSkin = getActiveCharSkin(resolved, ln);
  const wpnSkin = getActiveWeaponSkin(resolved, ln);
  const charStar = getSkinStar(resolved, charSkin?.id);
  const wpnStar = getSkinStar(resolved, wpnSkin?.id);
  const charBonus = getSkinBonusForItem('char', charSkin?.rarity ?? 0, charSkin, charStar);
  const wpnBonus = getSkinBonusForItem('weapon', wpnSkin?.rarity ?? 0, wpnSkin, wpnStar);
  const totalRates: SkinBonusRates = {
    hpPct: charBonus.hpPct + wpnBonus.hpPct,
    atkPct: charBonus.atkPct + wpnBonus.atkPct,
    defPct: charBonus.defPct + wpnBonus.defPct,
    spdPct: charBonus.spdPct + wpnBonus.spdPct,
    qiPct: charBonus.qiPct + wpnBonus.qiPct,
  };
  const totalArr = getSkinBonusArray(totalRates);
  const hasBonus = totalArr.some((v) => v > 0);
  return {
    charSkin,
    wpnSkin,
    charBonus,
    wpnBonus,
    totalRates,
    totalArr,
    hasBonus,
  };
}

export function getSkinCollectionStats(skins: SectSkinState | null | undefined): {
  unlockedChar: number;
  totalChar: number;
  unlockedWeapon: number;
  totalWeapon: number;
  unlockedTotal: number;
  totalAll: number;
  gachaUnlocked: number;
  gachaTotal: number;
} {
  const charSet = new Set(skins?.unlockedCharSkins || []);
  const wpnSet = new Set(skins?.unlockedWeaponSkins || []);
  const totalChar = CHAR_SKIN_CATALOG.length;
  const totalWeapon = WEAPON_SKIN_CATALOG.length;
  const unlockedChar = CHAR_SKIN_CATALOG.filter((d) => charSet.has(d.id)).length;
  const unlockedWeapon = WEAPON_SKIN_CATALOG.filter((d) => wpnSet.has(d.id)).length;
  const gachaChars = CHAR_SKIN_CATALOG.filter((d) => d.rarity > 0);
  const gachaWpns = WEAPON_SKIN_CATALOG.filter((d) => d.rarity > 0);
  const gachaUnlocked =
    gachaChars.filter((d) => charSet.has(d.id)).length +
    gachaWpns.filter((d) => wpnSet.has(d.id)).length;
  return {
    unlockedChar,
    totalChar,
    unlockedWeapon,
    totalWeapon,
    unlockedTotal: unlockedChar + unlockedWeapon,
    totalAll: totalChar + totalWeapon,
    gachaUnlocked,
    gachaTotal: gachaChars.length + gachaWpns.length,
  };
}

export function unlockOrUpgradeSkinWithShards(
  skins: SectSkinState,
  kind: SkinKind,
  id: string
): {
  ok: boolean;
  action?: 'unlock' | 'star';
  newStar: number;
  spentShards: number;
  reason?: 'invalid' | 'starter' | 'max' | 'shards';
} {
  const def = kind === 'char' ? getCharSkinDef(id) : getWeaponSkinDef(id);
  if (!def) {
    return { ok: false, newStar: 0, spentShards: 0, reason: 'invalid' };
  }
  if (def.rarity === 0) {
    return { ok: false, newStar: 0, spentShards: 0, reason: 'starter' };
  }
  const rarity = def.rarity as 1 | 2 | 3;
  const unlockedList = kind === 'char' ? skins.unlockedCharSkins : skins.unlockedWeaponSkins;
  const isUnlocked = unlockedList.includes(def.id);
  const curShards = Math.max(0, Math.floor(skins.shards || 0));

  if (!isUnlocked) {
    const cost = SKIN_SHARD_UNLOCK_COST[rarity];
    if (curShards < cost) {
      return { ok: false, newStar: 0, spentShards: cost, reason: 'shards' };
    }
    skins.shards = curShards - cost;
    unlockedList.push(def.id);
    return { ok: true, action: 'unlock', newStar: 0, spentShards: cost };
  }

  const curStar = getSkinStar(skins, def.id);
  if (curStar >= SKIN_MAX_STARS) {
    return { ok: false, newStar: SKIN_MAX_STARS, spentShards: 0, reason: 'max' };
  }
  const cost = SKIN_SHARD_STAR_COST[rarity];
  if (curShards < cost) {
    return { ok: false, newStar: curStar, spentShards: cost, reason: 'shards' };
  }
  skins.shards = curShards - cost;
  if (!skins.skinStars) skins.skinStars = {};
  const nextStar = curStar + 1;
  skins.skinStars[def.id] = nextStar;
  return { ok: true, action: 'star', newStar: nextStar, spentShards: cost };
}

export function rollSkinGachaEntry(opts: {
  skins: SectSkinState;
  bannerMode?: SkinBannerMode;
  focusLn?: number | null;
  focusStat?: SkinStatFocus;
}): SkinPullResultItem {
  const { skins } = opts;
  const bannerMode: SkinBannerMode = opts.bannerMode ?? skins.bannerMode ?? 'all';
  const focusLn = opts.focusLn !== undefined ? opts.focusLn : (skins.focusLn ?? null);
  const focusStat: SkinStatFocus = opts.focusStat ?? skins.focusStat ?? 'any';

  const forceImmortal = (skins.pity || 0) >= SKIN_PITY_MAX - 1;

  let rarity: 1 | 2 | 3;
  if (forceImmortal) {
    rarity = 3;
  } else {
    const roll = Math.random();
    if (roll < SKIN_RARITY_RATES[1]) rarity = 1;
    else if (roll < SKIN_RARITY_RATES[1] + SKIN_RARITY_RATES[2]) rarity = 2;
    else rarity = 3;
  }

  type UnifiedPoolEntry =
    | { kind: 'char'; def: CharSkinDef; unlocked: boolean; star: number }
    | { kind: 'weapon'; def: WeaponSkinDef; unlocked: boolean; star: number };

  const unlockedChars = new Set(skins.unlockedCharSkins);
  const unlockedWpns = new Set(skins.unlockedWeaponSkins);

  const buildPool = (rarFilter?: 1 | 2 | 3): UnifiedPoolEntry[] => {
    const list: UnifiedPoolEntry[] = [];
    if (bannerMode !== 'weapon') {
      for (const def of CHAR_SKIN_CATALOG) {
        if (def.rarity === 0) continue;
        if (rarFilter != null && def.rarity !== rarFilter) continue;
        list.push({
          kind: 'char',
          def,
          unlocked: unlockedChars.has(def.id),
          star: getSkinStar(skins, def.id),
        });
      }
    }
    if (bannerMode !== 'char') {
      for (const def of WEAPON_SKIN_CATALOG) {
        if (def.rarity === 0) continue;
        if (rarFilter != null && def.rarity !== rarFilter) continue;
        list.push({
          kind: 'weapon',
          def,
          unlocked: unlockedWpns.has(def.id),
          star: getSkinStar(skins, def.id),
        });
      }
    }
    return list;
  };

  let bucket = buildPool(rarity);
  if (bucket.length === 0) bucket = buildPool();

  // Focus rate-up (50% chance to narrow pool to focused lineage & stat profile if available)
  const hasFocus = focusLn !== null || focusStat !== 'any';
  let activeSubPool = bucket;
  if (hasFocus && Math.random() < 0.5) {
    const matchesLn = (it: UnifiedPoolEntry) => focusLn === null || it.def.ln === focusLn;
    const matchesStat = (it: UnifiedPoolEntry) =>
      focusStat === 'any' ||
      skinMatchesStatFocus(it.kind, it.def.rarity, it.def, focusStat);
    const both = bucket.filter((it) => matchesLn(it) && matchesStat(it));
    if (both.length > 0) {
      activeSubPool = both;
    } else if (focusLn !== null) {
      const lnOnly = bucket.filter(matchesLn);
      if (lnOnly.length > 0) activeSubPool = lnOnly;
    } else if (focusStat !== 'any') {
      const statOnly = bucket.filter(matchesStat);
      if (statOnly.length > 0) activeSubPool = statOnly;
    }
  }

  // Pity guarantees unowned Rarity 3 if any exist in pool; normal rolls give 65% unowned protection + prefer non-max-star
  const unownedInSub = activeSubPool.filter((it) => !it.unlocked);
  const unownedInBucket = bucket.filter((it) => !it.unlocked);
  const upgradableInSub = activeSubPool.filter((it) => !it.unlocked || it.star < SKIN_MAX_STARS);

  let picked: UnifiedPoolEntry;
  if (forceImmortal && unownedInSub.length > 0) {
    picked = unownedInSub[(Math.random() * unownedInSub.length) | 0];
  } else if (forceImmortal && unownedInBucket.length > 0) {
    picked = unownedInBucket[(Math.random() * unownedInBucket.length) | 0];
  } else if (unownedInSub.length > 0 && Math.random() < 0.65) {
    picked = unownedInSub[(Math.random() * unownedInSub.length) | 0];
  } else if (upgradableInSub.length > 0 && Math.random() < 0.8) {
    picked = upgradableInSub[(Math.random() * upgradableInSub.length) | 0];
  } else {
    picked = activeSubPool[(Math.random() * activeSubPool.length) | 0];
  }

  if (rarity === 3) {
    skins.pity = 0;
  } else {
    skins.pity = Math.min(SKIN_PITY_MAX - 1, (skins.pity || 0) + 1);
  }
  skins.totalPulls = (skins.totalPulls || 0) + 1;
  if (!skins.skinStars) skins.skinStars = {};

  const def = picked.def;
  const isDuplicate = picked.unlocked;
  const bonusLuckTokens = rollSkinPullLuckTokens(rarity, isDuplicate);
  let refundCoins = 0;
  let refundTickets = 0;
  let isStarUp = false;
  let newStar = picked.star;
  let isMaxStar = false;
  let grantedShards = 1; // +1 base shard per pull

  if (!isDuplicate) {
    if (picked.kind === 'char') {
      skins.unlockedCharSkins.push(def.id);
    } else {
      skins.unlockedWeaponSkins.push(def.id);
    }
    newStar = 0;
  } else if (picked.star < SKIN_MAX_STARS) {
    isStarUp = true;
    newStar = picked.star + 1;
    skins.skinStars[def.id] = newStar;
    const ref = getSkinDuplicateRefund(def.rarity, false);
    refundCoins = ref.coins;
    refundTickets = ref.tickets;
    grantedShards = ref.shards;
  } else {
    isMaxStar = true;
    newStar = SKIN_MAX_STARS;
    const ref = getSkinDuplicateRefund(def.rarity, true);
    refundCoins = ref.coins;
    refundTickets = ref.tickets;
    grantedShards = ref.shards;
  }

  skins.shards = Math.max(0, Math.floor(skins.shards || 0)) + grantedShards;

  if (picked.kind === 'char') {
    return {
      kind: 'char',
      id: def.id,
      ln: def.ln,
      name: def.name,
      rarity: def.rarity,
      icon: def.icon,
      isNew: !isDuplicate,
      isDuplicate,
      isStarUp,
      newStar,
      isMaxStar,
      grantedShards,
      statRole: getSkinStatRole('char', def),
      refundCoins,
      refundEs: 0,
      refundTickets,
      bonusLuckTokens,
    };
  }

  return {
    kind: 'weapon',
    id: def.id,
    ln: def.ln,
    name: def.name,
    rarity: def.rarity,
    icon: def.icon,
    isNew: !isDuplicate,
    isDuplicate,
    isStarUp,
    newStar,
    isMaxStar,
    grantedShards,
    statRole: getSkinStatRole('weapon', def),
    refundCoins,
    refundEs: 0,
    refundTickets,
    bonusLuckTokens,
    style: picked.def.style,
    fxColor: picked.def.fxColor,
  };
}
