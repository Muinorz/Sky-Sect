import { TOTAL_LINEAGE_COUNT } from './constants';
import type {
  SectSkinState,
  SectState,
  SkinKind,
  SkinStatRole,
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
  ln: number;
  name: string;
  rarity: 0 | 1 | 2 | 3;
  icon: string;
  desc: string;
  statRole?: SkinStatRole;
  theme: CharSkinPaletteOverride;
  hairCol?: number;
  haloCol?: number;
}

export const SKIN_RARITY_NAME = ['ดั้งเดิม', 'วิญญาณ', 'ล้ำค่า', 'เซียน'] as const;
export const SKIN_RARITY_COLOR = ['#d8d0bc', '#5ae07a', '#4ab0ff', '#ffd23a'] as const;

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

let activeSectSkinsRef: SectSkinState | null = null;

export function setActiveSectSkins(skins?: SectSkinState | null): void {
  activeSectSkinsRef = skins ?? null;
}

export function getActiveSectSkins(): SectSkinState | null {
  return activeSectSkinsRef;
}

export function getSkinBonusForItem(
  _kind: SkinKind,
  _rarity: 0 | 1 | 2 | 3,
  _skinOrId?: string | CharSkinDef | SkinStatRole | null
): SkinBonusRates {
  return ZERO_SKIN_BONUS;
}

export function formatSkinBonusSummary(
  _kind: SkinKind,
  _rarity: 0 | 1 | 2 | 3,
  _skinOrId?: string | CharSkinDef | SkinStatRole | null
): string {
  return 'พื้นฐาน';
}

// 13 Default Character Outfits (1 distinct outfit per profession)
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

  // 6: สายดาบยักษ์ (Colossus Blade)
  {
    id: 'char_6_default',
    ln: 6,
    name: 'เกราะดาบยักษ์อัคคี (ดั้งเดิม)',
    rarity: 0,
    icon: '🗡️',
    desc: 'ชุดนักรบดาบยักษ์สีส้มเพลิงตัดเหล็กกล้า',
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

  // 7: สายทวน (Spear Vanguard)
  {
    id: 'char_7_default',
    ln: 7,
    name: 'เกราะทวนนภากาศ (ดั้งเดิม)',
    rarity: 0,
    icon: '🔱',
    desc: 'ชุดขุนพลทวนสีฟ้าครามตัดเงินวาววับ',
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

  // 8: สายปืนกล (Gunner)
  {
    id: 'char_8_default',
    ln: 8,
    name: 'อาภรณ์พลปืนกล (ดั้งเดิม)',
    rarity: 0,
    icon: '🔫',
    desc: 'ชุดคลุมพลแม่นปืนสีทองเหลืองตัดดำนิล',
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

  // 9: สายนักพรต (Daoist Priest)
  {
    id: 'char_9_default',
    ln: 9,
    name: 'อาภรณ์นักพรตบัวม่วง (ดั้งเดิม)',
    rarity: 0,
    icon: '🪷',
    desc: 'ชุดนักพรตเต๋าประดับยันต์สีม่วงครามตัดทอง',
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

  // 10: สายหมัดปราณ (Qi Brawler)
  {
    id: 'char_10_default',
    ln: 10,
    name: 'ชุดหมัดปราณพยัคฆ์ (ดั้งเดิม)',
    rarity: 0,
    icon: '🦾',
    desc: 'ชุดจอมยุทธหมัดสั้นสีแดงทองทะมัดทะแมง',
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

  // 11: สายเงา (Shadow Assassin)
  {
    id: 'char_11_default',
    ln: 11,
    name: 'อาภรณ์เงาจันทรา (ดั้งเดิม)',
    rarity: 0,
    icon: '🌙',
    desc: 'ชุดนักฆ่าเร้นเงาสีดำม่วงลึกลับขลิบเงิน',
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

  // 12: สายยักษ์มรกต (Emerald Titan)
  {
    id: 'char_12_default',
    ln: 12,
    name: 'อาภรณ์ยักษ์มรกต (ดั้งเดิม)',
    rarity: 0,
    icon: '💚',
    desc: 'ชุดนักรบจอมพลังสีเขียวมรกต-ม่วงเข้ม พร้อมเข็มขัดหยกพลังยักษ์',
    statRole: 'bastion',
    theme: {
      primary: 0x289a48,
      secondary: 0x582c86,
      inner: 0xdfffe8,
      sash: 0x3b1d5e,
      trim: 0x70ff98,
      gem: 0x34e86a,
      emissive: 0x104a22,
    },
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

export function getCharSkinDef(id?: string | null): CharSkinDef | undefined {
  return id ? CHAR_SKIN_BY_ID[id] : undefined;
}

export function getDefaultCharSkinForLineage(ln: number): CharSkinDef | undefined {
  return CHAR_SKINS_BY_LINEAGE[ln]?.[0];
}

export function ensureSectSkinState(st: SectState): SectSkinState {
  if (!st.skins) {
    st.skins = {
      unlockedCharSkins: [],
      equippedCharSkinByLineage: {},
    };
  }
  const s = st.skins;
  const rawRec = s as unknown as Record<string, unknown>;
  for (const legacyKey of [
    'unlockedWeaponSkins',
    'equippedWeaponSkinByLineage',
    'shards',
    'pity',
    'totalPulls',
    'tickets',
    'bannerMode',
    'focusLn',
    'focusStat',
    'skinStars',
  ]) {
    if (legacyKey in rawRec) {
      delete rawRec[legacyKey];
    }
  }
  if (!Array.isArray(s.unlockedCharSkins)) s.unlockedCharSkins = [];
  if (!s.equippedCharSkinByLineage || typeof s.equippedCharSkinByLineage !== 'object') {
    s.equippedCharSkinByLineage = {};
  }

  s.unlockedCharSkins = s.unlockedCharSkins.filter((id) => Boolean(CHAR_SKIN_BY_ID[id]));
  for (let ln = 0; ln < TOTAL_LINEAGE_COUNT; ln++) {
    const defChar = getDefaultCharSkinForLineage(ln);
    if (defChar) {
      if (!s.unlockedCharSkins.includes(defChar.id)) {
        s.unlockedCharSkins.push(defChar.id);
      }
      s.equippedCharSkinByLineage[ln] = defChar.id;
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

export function getLineageEquippedSkinBonus(
  skins: SectSkinState | null | undefined,
  ln: number
): {
  charSkin: CharSkinDef | undefined;
  charBonus: SkinBonusRates;
  totalRates: SkinBonusRates;
  totalArr: [number, number, number, number, number];
  hasBonus: boolean;
} {
  if (ln < 0 || ln >= TOTAL_LINEAGE_COUNT) {
    return {
      charSkin: undefined,
      charBonus: ZERO_SKIN_BONUS,
      totalRates: ZERO_SKIN_BONUS,
      totalArr: [0, 0, 0, 0, 0],
      hasBonus: false,
    };
  }
  const resolved = skins ?? activeSectSkinsRef;
  const charSkin = getActiveCharSkin(resolved, ln);
  return {
    charSkin,
    charBonus: ZERO_SKIN_BONUS,
    totalRates: ZERO_SKIN_BONUS,
    totalArr: [0, 0, 0, 0, 0],
    hasBonus: false,
  };
}
