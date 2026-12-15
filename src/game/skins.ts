import {
  canLineageUseWeaponCategory,
  getWeaponStyleCategory,
  TOTAL_LINEAGE_COUNT,
  WEAPON_CATEGORY_META,
} from './constants';
import type { SectSkinState, SectState, SkinKind, SkinPullResultItem, WeaponCategory } from '../types/game';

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
  fxColor?: number;
}

export function getWeaponSkinCategory(def: Pick<WeaponSkinDef, 'style' | 'ln' | 'category'>): WeaponCategory {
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

export const SKIN_RARITY_RATES = [0, 0.5, 0.36, 0.14] as const;

export const SKIN_TICKET_BOSS_RATES = {
  islandBase: 1,
  islandBonusMaxChance: 0.65,
  islandBonusPerZone: 0.12,
  islandBonusPerWorldTier: 0.15,
  towerBossChance: 0.65,
  towerGrandBossChance: 1.0,
} as const;

export interface SkinBonusRates {
  hpPct: number;
  atkPct: number;
  defPct: number;
  spdPct: number;
  qiPct: number;
  mechPct: number;
}

const ZERO_SKIN_BONUS: SkinBonusRates = {
  hpPct: 0,
  atkPct: 0,
  defPct: 0,
  spdPct: 0,
  qiPct: 0,
  mechPct: 0,
};

export const CHAR_SKIN_RARITY_BONUS: Record<0 | 1 | 2 | 3, SkinBonusRates> = {
  0: ZERO_SKIN_BONUS,
  1: { hpPct: 0.02, atkPct: 0.01, defPct: 0.02, spdPct: 0.01, qiPct: 0.01, mechPct: 0.01 },
  2: { hpPct: 0.04, atkPct: 0.03, defPct: 0.04, spdPct: 0.02, qiPct: 0.03, mechPct: 0.03 },
  3: { hpPct: 0.06, atkPct: 0.05, defPct: 0.06, spdPct: 0.03, qiPct: 0.04, mechPct: 0.04 },
};

export const WEAPON_SKIN_RARITY_BONUS: Record<0 | 1 | 2 | 3, SkinBonusRates> = {
  0: ZERO_SKIN_BONUS,
  1: { hpPct: 0.01, atkPct: 0.02, defPct: 0.01, spdPct: 0.01, qiPct: 0.02, mechPct: 0.02 },
  2: { hpPct: 0.02, atkPct: 0.03, defPct: 0.02, spdPct: 0.02, qiPct: 0.03, mechPct: 0.03 },
  3: { hpPct: 0.04, atkPct: 0.05, defPct: 0.04, spdPct: 0.04, qiPct: 0.05, mechPct: 0.05 },
};

let activeSectSkinsRef: SectSkinState | null = null;

export function setActiveSectSkins(skins?: SectSkinState | null): void {
  activeSectSkinsRef = skins ?? null;
}

export function getActiveSectSkins(): SectSkinState | null {
  return activeSectSkinsRef;
}

export function getSkinBonusForItem(kind: SkinKind, rarity: 0 | 1 | 2 | 3): SkinBonusRates {
  return kind === 'char'
    ? CHAR_SKIN_RARITY_BONUS[rarity] ?? ZERO_SKIN_BONUS
    : WEAPON_SKIN_RARITY_BONUS[rarity] ?? ZERO_SKIN_BONUS;
}

export function getSkinBonusArray(rates: SkinBonusRates): [number, number, number, number, number, number] {
  return [
    rates.hpPct,
    rates.atkPct,
    rates.defPct,
    rates.spdPct,
    rates.qiPct,
    rates.mechPct,
  ];
}

export function formatSkinBonusChips(
  rates: SkinBonusRates
): { key: string; icon: string; label: string; pct: number }[] {
  const defs: { key: keyof SkinBonusRates; icon: string; label: string }[] = [
    { key: 'atkPct', icon: '⚔️', label: 'โจมตี' },
    { key: 'hpPct', icon: '❤️', label: 'พลังชีวิต' },
    { key: 'defPct', icon: '🛡️', label: 'ป้องกัน' },
    { key: 'qiPct', icon: '💫', label: 'ปราณ' },
    { key: 'mechPct', icon: '🏹', label: 'ค่ายกล' },
    { key: 'spdPct', icon: '💨', label: 'ไว' },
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

export function formatSkinBonusSummary(kind: SkinKind, rarity: 0 | 1 | 2 | 3): string {
  return formatTotalSkinBonusSummary(getSkinBonusForItem(kind, rarity));
}

export function getSkinDuplicateRefund(
  rarity: 0 | 1 | 2 | 3
): { coins: number; tickets: number } {
  return {
    coins: [45, 80, 180, 350][rarity] ?? 80,
    tickets: rarity >= 3 ? 1 : 0,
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

// 24 Character Skins (4 per lineage: 1 default + 3 gacha)
export const CHAR_SKIN_CATALOG: CharSkinDef[] = [
  // 0: สายกระบี่ (Swordmaster)
  {
    id: 'char_0_default',
    ln: 0,
    name: 'ชุดกระบี่เมฆาแดง (ดั้งเดิม)',
    rarity: 0,
    icon: '⚔️',
    desc: 'อาภรณ์ศิษย์สายกระบี่สีแดงชาดตัดขอบเงินอันเป็นเอกลักษณ์ของสำนัก',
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

  // 6..11 Starter outfits (all outfits are universal across all 12 professions!)
  {
    id: 'char_6_default',
    ln: 6,
    name: 'เกราะดาบยักษ์อัคคี (ดั้งเดิม)',
    rarity: 0,
    icon: '🗡️',
    desc: 'ชุดนักรบดาบยักษ์สีส้มเพลิงตัดเหล็กกล้า (สวมใส่ได้ทุกสายอาชีพ)',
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
    id: 'char_7_default',
    ln: 7,
    name: 'เกราะทวนนภากาศ (ดั้งเดิม)',
    rarity: 0,
    icon: '🔱',
    desc: 'ชุดขุนพลทวนสีฟ้าครามตัดเงินวาววับ (สวมใส่ได้ทุกสายอาชีพ)',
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
    id: 'char_8_default',
    ln: 8,
    name: 'อาภรณ์พลปืนกล (ดั้งเดิม)',
    rarity: 0,
    icon: '🔫',
    desc: 'ชุดคลุมพลแม่นปืนสีทองเหลืองตัดดำนิล (สวมใส่ได้ทุกสายอาชีพ)',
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
    id: 'char_9_default',
    ln: 9,
    name: 'อาภรณ์นักพรตบัวม่วง (ดั้งเดิม)',
    rarity: 0,
    icon: '🪷',
    desc: 'ชุดนักพรตเต๋าประดับยันต์สีม่วงครามตัดทอง (สวมใส่ได้ทุกสายอาชีพ)',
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
    id: 'char_10_default',
    ln: 10,
    name: 'ชุดหมัดปราณพยัคฆ์ (ดั้งเดิม)',
    rarity: 0,
    icon: '🦾',
    desc: 'ชุดจอมยุทธหมัดสั้นสีแดงทองทะมัดทะแมง (สวมใส่ได้ทุกสายอาชีพ)',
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
    id: 'char_11_default',
    ln: 11,
    name: 'อาภรณ์เงาจันทรา (ดั้งเดิม)',
    rarity: 0,
    icon: '🌙',
    desc: 'ชุดนักฆ่าเร้นเงาสีดำม่วงลึกลับขลิบเงิน (สวมใส่ได้ทุกสายอาชีพ)',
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
];

// 34 Weapon Skins covering every 3D builder in WEAPON_BUILDERS (models/characters.ts)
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
  },
  {
    id: 'wpn_sword_frost',
    style: 'sword_frost',
    ln: 0,
    name: 'กระบี่เหมันต์เยือกแข็ง',
    rarity: 1,
    icon: '❄️',
    desc: 'ใบกระบี่ผลึกน้ำแข็งโปร่งแสง ปลดปล่อยประกายหิมะ',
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
  },
  {
    id: 'wpn_gauntlet_iron',
    style: 'gauntlet_iron',
    ln: 1,
    name: 'ถุงมือเกราะสุริยัน',
    rarity: 1,
    icon: '🦾',
    desc: 'สนับแขนเหล็กกล้าติดตั้งแกนพลังงานสีทองอร่าม',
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
  },
  {
    id: 'wpn_wand_elder',
    style: 'wand_elder',
    ln: 2,
    name: 'ไม้กายสิทธิ์เอลเดอร์',
    rarity: 1,
    icon: '🪄',
    desc: 'ไม้กายสิทธิ์แกะสลักปมโบราณ ร่ายลำแสงเวทเฉียบคม',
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
  },
  {
    id: 'wpn_compass_bagua',
    style: 'compass_bagua',
    ln: 4,
    name: 'จานค่ายกลแปดทิศ',
    rarity: 1,
    icon: '🧭',
    desc: 'เข็มทิศหยกหมุนค่ายกล สั่งศรยันต์โจมตีแม่นยำ',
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
    fxColor: 0xb682ff,
  },

  // 5: สายช่าง (8 — including legacy hammers!)
  {
    id: 'wpn_launcher_rust',
    style: 'launcher_rust',
    ln: 5,
    name: 'ปืนใหญ่ไอน้ำโบราณ (ดั้งเดิม)',
    rarity: 0,
    icon: '🧨',
    desc: 'เครื่องยิงทองเหลืองเก่าคู่ใจสายช่าง',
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
    fxColor: 0xff6830,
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
      pity: 0,
      totalPulls: 0,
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
  if (typeof s.pity !== 'number' || !Number.isFinite(s.pity)) s.pity = 0;
  if (typeof s.totalPulls !== 'number' || !Number.isFinite(s.totalPulls)) s.totalPulls = 0;
  if (typeof s.tickets !== 'number' || !Number.isFinite(s.tickets) || s.tickets < 0) s.tickets = 0;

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
  totalArr: [number, number, number, number, number, number];
  hasBonus: boolean;
} {
  if (ln < 0 || ln >= TOTAL_LINEAGE_COUNT) {
    return {
      charSkin: undefined,
      wpnSkin: undefined,
      charBonus: ZERO_SKIN_BONUS,
      wpnBonus: ZERO_SKIN_BONUS,
      totalRates: ZERO_SKIN_BONUS,
      totalArr: [0, 0, 0, 0, 0, 0],
      hasBonus: false,
    };
  }
  const resolved = skins ?? activeSectSkinsRef;
  const charSkin = getActiveCharSkin(resolved, ln);
  const wpnSkin = getActiveWeaponSkin(resolved, ln);
  const charBonus = getSkinBonusForItem('char', charSkin?.rarity ?? 0);
  const wpnBonus = getSkinBonusForItem('weapon', wpnSkin?.rarity ?? 0);
  const totalRates: SkinBonusRates = {
    hpPct: charBonus.hpPct + wpnBonus.hpPct,
    atkPct: charBonus.atkPct + wpnBonus.atkPct,
    defPct: charBonus.defPct + wpnBonus.defPct,
    spdPct: charBonus.spdPct + wpnBonus.spdPct,
    qiPct: charBonus.qiPct + wpnBonus.qiPct,
    mechPct: charBonus.mechPct + wpnBonus.mechPct,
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

export function rollSkinGachaEntry(opts: {
  skins: SectSkinState;
}): SkinPullResultItem {
  const { skins } = opts;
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
    | { kind: 'char'; def: CharSkinDef; unlocked: boolean }
    | { kind: 'weapon'; def: WeaponSkinDef; unlocked: boolean };

  const unlockedChars = new Set(skins.unlockedCharSkins);
  const unlockedWpns = new Set(skins.unlockedWeaponSkins);

  const unifiedPool: UnifiedPoolEntry[] = [
    ...CHAR_SKIN_CATALOG.filter((d) => d.rarity === rarity).map((def) => ({
      kind: 'char' as const,
      def,
      unlocked: unlockedChars.has(def.id),
    })),
    ...WEAPON_SKIN_CATALOG.filter((d) => d.rarity === rarity).map((def) => ({
      kind: 'weapon' as const,
      def,
      unlocked: unlockedWpns.has(def.id),
    })),
  ];

  // Fallback across all gacha items if bucket were ever empty
  const fallbackPool: UnifiedPoolEntry[] =
    unifiedPool.length > 0
      ? unifiedPool
      : [
          ...CHAR_SKIN_CATALOG.filter((d) => d.rarity > 0).map((def) => ({
            kind: 'char' as const,
            def,
            unlocked: unlockedChars.has(def.id),
          })),
          ...WEAPON_SKIN_CATALOG.filter((d) => d.rarity > 0).map((def) => ({
            kind: 'weapon' as const,
            def,
            unlocked: unlockedWpns.has(def.id),
          })),
        ];

  // Soft duplicate protection (55% prefer an unowned skin inside same rarity bucket)
  const unowned = fallbackPool.filter((it) => !it.unlocked);
  const picked =
    unowned.length > 0 && Math.random() < 0.55
      ? unowned[(Math.random() * unowned.length) | 0]
      : fallbackPool[(Math.random() * fallbackPool.length) | 0];

  if (rarity === 3) {
    skins.pity = 0;
  } else {
    skins.pity = Math.min(SKIN_PITY_MAX - 1, (skins.pity || 0) + 1);
  }
  skins.totalPulls = (skins.totalPulls || 0) + 1;

  if (picked.kind === 'char') {
    const def = picked.def;
    const isDuplicate = picked.unlocked;
    const bonusLuckTokens = rollSkinPullLuckTokens(rarity, isDuplicate);
    let refundCoins = 0;
    let refundTickets = 0;
    if (isDuplicate) {
      const ref = getSkinDuplicateRefund(def.rarity);
      refundCoins = ref.coins;
      refundTickets = ref.tickets;
    } else {
      skins.unlockedCharSkins.push(def.id);
    }
    return {
      kind: 'char',
      id: def.id,
      ln: def.ln,
      name: def.name,
      rarity: def.rarity,
      icon: def.icon,
      isNew: !isDuplicate,
      isDuplicate,
      refundCoins,
      refundEs: 0,
      refundTickets,
      bonusLuckTokens,
    };
  }

  const def = picked.def;
  const isDuplicate = picked.unlocked;
  const bonusLuckTokens = rollSkinPullLuckTokens(rarity, isDuplicate);
  let refundCoins = 0;
  let refundTickets = 0;
  if (isDuplicate) {
    const ref = getSkinDuplicateRefund(def.rarity);
    refundCoins = ref.coins;
    refundTickets = ref.tickets;
  } else {
    skins.unlockedWeaponSkins.push(def.id);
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
    refundCoins,
    refundEs: 0,
    refundTickets,
    bonusLuckTokens,
    style: def.style,
    fxColor: def.fxColor,
  };
}
