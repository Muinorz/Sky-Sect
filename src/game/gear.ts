import { LN, RH } from './constants';
import type { DiscipleData, ForgeElement, ForgeMold, GearItem, GearSlot, SealTier, WeaponAnimGroup } from '../types/game';

export const GEAR_SLOTS: GearSlot[] = ['weapon', 'helm', 'armor', 'boots', 'bracelet'];

export const GEAR_SLOT_LABEL: Record<GearSlot, string> = {
  weapon: 'อาวุธ (เฉพาะสาย)',
  helm: 'หมวก',
  armor: 'เกราะ',
  boots: 'รองเท้า',
  bracelet: 'กำไล',
};

export const GEAR_SLOT_SHORT: Record<GearSlot, string> = {
  weapon: 'อาวุธ',
  helm: 'หมวก',
  armor: 'เกราะ',
  boots: 'รองเท้า',
  bracelet: 'กำไล',
};

export const GEAR_SLOT_ICON: Record<GearSlot, string> = {
  weapon: '⚔️',
  helm: '🪖',
  armor: '🦺',
  boots: '🥾',
  bracelet: '📿',
};

export const GEAR_RARITY_NAME = ['ธรรมดา', 'วิญญาณ', 'ล้ำค่า', 'เซียน'] as const;
export const GEAR_RARITY_SEAL = ['สามัญ', 'วิญญาณ', 'ล้ำค่า', 'เซียน'] as const;
export const GEAR_RARITY_COLOR = RH;

export const SEAL_TIER_LABEL: Record<SealTier, string> = {
  normal: 'ผนึกชะตา',
  essence: 'ผนึกแก่นอสูร',
  pity: 'ผนึกเซียน 100%',
};

export const SEAL_TIER_COLOR: Record<SealTier, string> = {
  normal: '#7ee8a8',
  essence: '#d99cff',
  pity: '#ffe27a',
};

export const FORGE_PITY_MAX = 10;

export interface ForgeElementDef {
  id: ForgeElement;
  glyph: string;
  name: string;
  title: string;
  bonusText: string;
  primary: string;
  core: string;
  glow: string;
  statIndices: number[];
  boostPct: number;
}

export const FORGE_ELEMENTS: ForgeElementDef[] = [
  {
    id: 'fire',
    glyph: '火',
    name: 'อัคคี',
    title: 'เพลิงสุริยัน',
    bonusText: 'ATK +14%',
    primary: '#ff7a3c',
    core: '#ffe8a3',
    glow: 'rgba(255, 118, 48, 0.45)',
    statIndices: [1],
    boostPct: 0.14,
  },
  {
    id: 'earth',
    glyph: '土',
    name: 'ศิลา',
    title: 'ศิลาบรรพกาล',
    bonusText: 'HP/DEF +14%',
    primary: '#dfa94c',
    core: '#fff1bc',
    glow: 'rgba(223, 169, 76, 0.42)',
    statIndices: [0, 2],
    boostPct: 0.14,
  },
  {
    id: 'wind',
    glyph: '風',
    name: 'วายุ',
    title: 'วายุเมฆา',
    bonusText: 'SPD +16%',
    primary: '#5cd4a6',
    core: '#d8fff1',
    glow: 'rgba(92, 212, 166, 0.40)',
    statIndices: [3],
    boostPct: 0.16,
  },
  {
    id: 'water',
    glyph: '水',
    name: 'วารี',
    title: 'ธาราเซียน',
    bonusText: 'ปราณ +16%',
    primary: '#5db8ff',
    core: '#dbf2ff',
    glow: 'rgba(93, 184, 255, 0.42)',
    statIndices: [4],
    boostPct: 0.16,
  },
  {
    id: 'metal',
    glyph: '金',
    name: 'สุวรรณ',
    title: 'ทองคำสวรรค์',
    bonusText: 'กล/ATK +14%',
    primary: '#ffd966',
    core: '#fff9da',
    glow: 'rgba(255, 217, 102, 0.44)',
    statIndices: [5, 1],
    boostPct: 0.14,
  },
];

export const FORGE_ELEMENT_MAP: Record<ForgeElement, ForgeElementDef> = {
  fire: FORGE_ELEMENTS[0],
  earth: FORGE_ELEMENTS[1],
  wind: FORGE_ELEMENTS[2],
  water: FORGE_ELEMENTS[3],
  metal: FORGE_ELEMENTS[4],
};

export interface WeaponDef {
  style: string; // matches key in WEAPON_BUILDERS (models/characters.ts)
  ln: number; // 0..5 lineage index
  animGroup: WeaponAnimGroup;
  names: [string, string, string, string]; // common, spirit, precious, immortal
  icon: string;
  weights: number[]; // [hp, atk, def, spd, qi, array]
  fxColor?: number; // optional custom FX hex color
  weight?: number; // optional drop weight inside lineage (default 1)
}

/**
 * Extensible Weapon Catalog per Lineage (0..5)
 * Adding a new weapon:
 * 1. Add a WeaponDef entry in the target lineage array below.
 * 2. Register a matching 3D builder under WEAPON_BUILDERS[style] in models/characters.ts.
 */
export const WEAPON_CATALOG: Record<number, WeaponDef[]> = {
  // 0: สายกระบี่ (Swordmasters — 6 styles)
  0: [
    {
      style: 'sword_classic',
      ln: 0,
      animGroup: 'sword',
      names: ['กระบี่ไม้ไผ่', 'กระบี่เหล็กกล้า', 'กระบี่เมฆาคล้อย', 'กระบี่เซียนทะลายฟ้า'],
      icon: '⚔️',
      weights: [2, 10, 1, 5, 1, 0],
      weight: 1.15,
    },
    {
      style: 'lightsaber_jade',
      ln: 0,
      animGroup: 'sword',
      names: ['ดาบแสงฝึกหัด', 'ดาบแสงผลึกปราณ', 'ดาบแสงดารา', 'ดาบแสงจักรวาลนิรันดร์'],
      icon: '⚔️',
      weights: [1, 11, 1, 6, 2, 0],
      fxColor: 0x3ee8ff,
      weight: 0.95,
    },
    {
      style: 'katana_crimson',
      ln: 0,
      animGroup: 'sword',
      names: ['ดาบโค้งเหล็กดำ', 'คาตานะอสูรแดง', 'ดาบคาตานะเพลิงโลหิต', 'ดาบมารผ่าสวรรค์อมตะ'],
      icon: '🗡️',
      weights: [1, 13, 0, 6, 1, 0],
      fxColor: 0xff3b4e,
      weight: 0.95,
    },
    {
      style: 'sword_frost',
      ln: 0,
      animGroup: 'sword',
      names: ['กระบี่ผลึกหิมะ', 'กระบี่เหมันต์เยือกแข็ง', 'กระบี่เกล็ดหิมะสวรรค์', 'กระบี่เหมันต์นิรันดร์กาล'],
      icon: '❄️',
      weights: [3, 10, 2, 5, 3, 0],
      fxColor: 0x7ae8ff,
      weight: 0.95,
    },
    {
      style: 'greatsword_dragon',
      ln: 0,
      animGroup: 'sword',
      names: ['ดาบใหญ่สำริด', 'ดาบยักษ์เกล็ดมังกร', 'ดาบใหญ่มังกรทอง', 'ดาบจักรพรรดิมังกรทลายภพ'],
      icon: '⚔️',
      weights: [5, 13, 3, 2, 1, 0],
      fxColor: 0xffbf3c,
      weight: 0.9,
    },
    {
      style: 'sword_lotus_twin',
      ln: 0,
      animGroup: 'sword',
      names: ['กระบี่เสี้ยวเดือน', 'กระบี่จันทร์กระจ่าง', 'กระบี่บัวเงินแสงจันทร์', 'กระบี่จักรพรรดิแสงจันทร์'],
      icon: '🌙',
      weights: [2, 9, 2, 8, 2, 0],
      fxColor: 0xc588ff,
      weight: 0.9,
    },
  ],

  // 1: สายกายา (Vanguard — 6 styles)
  1: [
    {
      style: 'shield_xianxia',
      ln: 1,
      animGroup: 'shield',
      names: ['โล่ไม้ศิลา', 'โล่เหล็กไหล', 'โล่พยัคฆ์คำราม', 'โล่เทพอสูรเสวียนอู่'],
      icon: '🛡️',
      weights: [18, 4, 9, 1, 1, 0],
      weight: 1.05,
    },
    {
      style: 'shield_captain',
      ln: 1,
      animGroup: 'shield',
      names: ['โล่ดาวฝึกหัด', 'โล่ดาวเหล็กไหล', 'โล่ดาวพิทักษ์ภพ', 'โล่ดาวอมตะไวเบรเนียม'],
      icon: '🛡️',
      weights: [16, 6, 10, 2, 1, 0],
      fxColor: 0x4aa8ff,
      weight: 0.95,
    },
    {
      style: 'hammer_thor',
      ln: 1,
      animGroup: 'hammer',
      names: ['ค้อนศิลาสายฟ้า', 'ค้อนอสนีบาต', 'ค้อนเทพโยเนียร์', 'ค้อนอสนีบาตทลายสวรรค์'],
      icon: '🔨',
      weights: [12, 10, 5, 2, 2, 0],
      fxColor: 0x6ce8ff,
      weight: 0.95,
    },
    {
      style: 'gauntlet_iron',
      ln: 1,
      animGroup: 'gauntlet',
      names: ['ถุงมือเหล็กสุริยัน', 'ถุงมือเกราะปราณ', 'ถุงมือเกราะสุริยัน', 'ถุงมือแกนสุริยะมาร์คเซียน'],
      icon: '🦾',
      weights: [11, 9, 6, 3, 2, 0],
      fxColor: 0xffc848,
      weight: 0.95,
    },
    {
      style: 'axe_titan',
      ln: 1,
      animGroup: 'hammer',
      names: ['ขวานหินภูเขาไฟ', 'ขวานศึกอัคคี', 'ขวานยักษ์ผ่าปฐพี', 'ขวานเทพโลกันตร์นิรันดร์'],
      icon: '🪓',
      weights: [13, 12, 5, 1, 1, 0],
      fxColor: 0xff622e,
      weight: 0.95,
    },
    {
      style: 'halberd_sky',
      ln: 1,
      animGroup: 'hammer',
      names: ['ทวนง้าวเหล็กกล้า', 'ง้าวจันทร์เสี้ยว', 'ทวนง้าวเทพสงคราม', 'ทวนง้าวฟ้าทลายทัพสวรรค์'],
      icon: '🔱',
      weights: [14, 10, 7, 3, 1, 0],
      fxColor: 0xff3b3b,
      weight: 0.95,
    },
  ],

  // 2: สายธาตุ (Elementalist — 5 styles)
  2: [
    {
      style: 'staff_lotus',
      ln: 2,
      animGroup: 'staff',
      names: ['คทาปราณธาตุเริ่มต้น', 'คทาหยกเบญจธาตุ', 'คทาลูกแก้วห้าธาตุ', 'มหาคทาเซียนเบญจธาตุ'],
      icon: '🔮',
      weights: [4, 7, 1, 2, 10, 0],
      weight: 1.05,
    },
    {
      style: 'scepter_loki',
      ln: 2,
      animGroup: 'staff',
      names: ['คทามณีฝึกหัด', 'คทามณีมิติ', 'คทาจ้าวเล่ห์มายา', 'คทามณีจิตวิญญาณนิรันดร์'],
      icon: '⚡',
      weights: [3, 8, 1, 3, 11, 0],
      fxColor: 0x38d8ff,
      weight: 0.95,
    },
    {
      style: 'wand_elder',
      ln: 2,
      animGroup: 'wand',
      names: ['ไม้กายสิทธิ์แกนอสูร', 'ไม้กายสิทธิ์อสนี', 'ไม้กายสิทธิ์เอลเดอร์', 'ไม้กายสิทธิ์มหาจอมเวท'],
      icon: '🪄',
      weights: [2, 7, 1, 5, 11, 0],
      fxColor: 0xa0f8ff,
      weight: 0.95,
    },
    {
      style: 'fan_phoenix',
      ln: 2,
      animGroup: 'wand',
      names: ['พัดเพลิงหงส์แดง', 'พัดเปลวสุริยัน', 'พัดขนนกหงส์เพลิง', 'พัดหงส์สวรรค์อมตะนิรันดร์'],
      icon: '🪭',
      weights: [3, 9, 1, 5, 9, 0],
      fxColor: 0xff6b38,
      weight: 0.95,
    },
    {
      style: 'trident_abyss',
      ln: 2,
      animGroup: 'staff',
      names: ['ฉมวกวารีสมุทร', 'สามง่ามคลื่นยักษ์', 'สามง่ามจ้าวสมุทร', 'สามง่ามมังกรวารีสวรรค์'],
      icon: '🔱',
      weights: [5, 9, 2, 2, 10, 0],
      fxColor: 0x30c8ff,
      weight: 0.95,
    },
  ],

  // 3: สายโอสถ (Alchemist / Healer — 5 styles)
  3: [
    {
      style: 'gourd_jade',
      ln: 3,
      animGroup: 'alchemy',
      names: ['น้ำเต้าสมุนไพร', 'น้ำเต้าหยกปรุงยา', 'น้ำเต้าหม้อโอสถเซียน', 'น้ำเต้าเซียนอมฤตนิรันดร์'],
      icon: '🏺',
      weights: [12, 3, 4, 2, 10, 0],
      fxColor: 0x52ebb0,
      weight: 1.05,
    },
    {
      style: 'wand_life',
      ln: 3,
      animGroup: 'alchemy',
      names: ['กิ่งหลิวสมานแผล', 'กิ่งไม้อมฤตหยก', 'กิ่งบุปผาสวรรค์', 'กิ่งพฤกษาอมตะนิรันดร์'],
      icon: '🌿',
      weights: [10, 4, 4, 4, 11, 0],
      fxColor: 0x7affc8,
      weight: 0.95,
    },
    {
      style: 'censer_lotus',
      ln: 3,
      animGroup: 'alchemy',
      names: ['เตากำยานทองแดง', 'เตากำยานหยกหอม', 'กระถางกำยานดอกบัวหยก', 'กระถางกำยานเซียนบรรพกาล'],
      icon: '🪷',
      weights: [14, 2, 6, 2, 11, 0],
      fxColor: 0xff94cc,
      weight: 0.95,
    },
    {
      style: 'bell_spirit',
      ln: 3,
      animGroup: 'alchemy',
      names: ['กระดิ่งทองเหลือง', 'กระดิ่งเรียกขวัญ', 'กระดิ่งวิญญาณพันปี', 'ระฆังวิญญาณสวรรค์อมตะ'],
      icon: '🔔',
      weights: [9, 3, 4, 6, 11, 0],
      fxColor: 0xffe474,
      weight: 0.95,
    },
    {
      style: 'scroll_alchemy',
      ln: 3,
      animGroup: 'alchemy',
      names: ['ตำราสมุนไพร', 'ม้วนคัมภีร์โอสถ', 'คัมภีร์โอสถมรกต', 'มหาคัมภีร์โอสถนิรันดร์'],
      icon: '📜',
      weights: [11, 4, 3, 4, 12, 0],
      fxColor: 0x80ff9f,
      weight: 0.95,
    },
  ],

  // 4: สายค่ายกล (Tactician — 5 styles)
  4: [
    {
      style: 'bow_runic',
      ln: 4,
      animGroup: 'bow',
      names: ['หน้าไม้ไม้จันทน์', 'กระบอกยันต์กลไก', 'คันธนูค่ายกล', 'ศรกลสวรรค์ไร้พ่าย'],
      icon: '🏹',
      weights: [4, 4, 7, 2, 2, 10],
      weight: 1.05,
    },
    {
      style: 'gauntlet_nano',
      ln: 4,
      animGroup: 'gauntlet',
      names: ['ปลอกแขนกลฝึกหัด', 'ปลอกแขนกลแสง', 'ถุงมือนาโนสุริยัน', 'เกราะแขนดารานาโนเทค'],
      icon: '🦾',
      weights: [3, 6, 5, 4, 2, 11],
      fxColor: 0xff6a3d,
      weight: 0.95,
    },
    {
      style: 'crossbow_dragon',
      ln: 4,
      animGroup: 'bow',
      names: ['หน้าไม้กลไกเบา', 'หน้าไม้กลคู่', 'หน้าไม้มังกรกลพยัคฆ์', 'หน้าไม้ศรเทพยิงทะลวงภพ'],
      icon: '🏹',
      weights: [3, 6, 5, 5, 1, 11],
      fxColor: 0x52e8ff,
      weight: 0.95,
    },
    {
      style: 'compass_bagua',
      ln: 4,
      animGroup: 'wand',
      names: ['เข็มทิศไม้แปดทิศ', 'จานหยกฮวงจุ้ย', 'จานค่ายกลแปดทิศ', 'จานดาราค่ายกลสวรรค์'],
      icon: '🧭',
      weights: [5, 3, 7, 3, 4, 13],
      fxColor: 0xffd24a,
      weight: 0.95,
    },
    {
      style: 'chakram_star',
      ln: 4,
      animGroup: 'gauntlet',
      names: ['วงแหวนเหล็กกล้า', 'กงจักรแสงจันทร์', 'กงจักรดาราจักร', 'กงจักรดาราจักรนิรันดร์'],
      icon: '💫',
      weights: [3, 7, 4, 6, 2, 11],
      fxColor: 0xb682ff,
      weight: 0.95,
    },
  ],

  // 5: สายช่าง (Artisan Clockwork Robots & Antique Launchers — 5 styles)
  5: [
    {
      style: 'launcher_rust',
      ln: 5,
      animGroup: 'launcher',
      names: ['เครื่องยิงท่อเหล็กเก่า', 'เครื่องยิงทองเหลืองสนิม', 'ปืนใหญ่ไอน้ำโบราณ', 'มหาเครื่องยิงปราณนิรันดร์'],
      icon: '🧨',
      weights: [10, 8, 6, 4, 3, 5],
      fxColor: 0xd88838,
      weight: 1.05,
    },
    {
      style: 'bot_clockwork',
      ln: 5,
      animGroup: 'bot',
      names: ['หุ่นยนต์ไขลานเก่า', 'หุ่นกลทองเหลืองสนิม', 'หุ่นจักรกลโบราณ', 'มหาหุ่นยนต์บรรพกาล'],
      icon: '🤖',
      weights: [9, 7, 6, 5, 4, 6],
      fxColor: 0x58e2c4,
      weight: 1.0,
    },
    {
      style: 'bot_scrap',
      ln: 5,
      animGroup: 'bot',
      names: ['หุ่นเศษเหล็กสนิม', 'หุ่นซ่อมบำรุงโบราณ', 'หุ่นจักรกลปราณเขียว', 'หุ่นเซียนนิรันดร์กาล'],
      icon: '🤖',
      weights: [12, 6, 8, 4, 3, 5],
      fxColor: 0x68f09c,
      weight: 0.98,
    },
    {
      style: 'launcher_gatling',
      ln: 5,
      animGroup: 'launcher',
      names: ['เครื่องยิงเฟืองไม้ผุ', 'ปืนกลเฟืองลานเก่า', 'เครื่องยิงสี่ลำกล้องโบราณ', 'ป้อมปืนกลเซียนจักรกล'],
      icon: '⚙️',
      weights: [7, 10, 5, 6, 2, 6],
      fxColor: 0xffb444,
      weight: 0.98,
    },
    {
      style: 'launcher_mortar',
      ln: 5,
      animGroup: 'launcher',
      names: ['ปืนครกทองแดงเก่า', 'เครื่องยิงกระสุนศิลา', 'มหาปืนใหญ่สนิมเหล็ก', 'ปืนใหญ่ทลายนภาโบราณ'],
      icon: '💣',
      weights: [11, 11, 7, 2, 2, 5],
      fxColor: 0xff6830,
      weight: 0.95,
    },
  ],
};

const LEGACY_ARTISAN_DEFS: Record<string, WeaponDef> = {
  steward_mallet: {
    style: 'steward_mallet',
    ln: 5,
    animGroup: 'hammer',
    names: ['ค้อนไม้ช่างฝึกหัด', 'ค้อนทองเหลืองสายบำรุง', 'ค้อนหยกปฐพี', 'ค้อนเซียนบูรณะฟ้า'],
    icon: '⚒️',
    weights: [10, 8, 6, 4, 3, 3],
    fxColor: 0xd8a848,
  },
  hammer_earth_anvil: {
    style: 'hammer_earth_anvil',
    ln: 5,
    animGroup: 'hammer',
    names: ['ค้อนทั่งศิลา', 'ค้อนทั่งเหล็กกล้า', 'ค้อนทั่งมังกรปฐพี', 'มหาค้อนทั่งสร้างภพ'],
    icon: '🔨',
    weights: [12, 10, 8, 2, 2, 3],
    fxColor: 0xffb83c,
  },
  hammer_jade_chisel: {
    style: 'hammer_jade_chisel',
    ln: 5,
    animGroup: 'hammer',
    names: ['ค้อนหยกช่างสวรรค์', 'ค้อนหยกปราณพฤกษา', 'ค้อนหยกพิทักษ์สำนัก', 'ค้อนเซียนหยกนิรันดร์'],
    icon: '⚒️',
    weights: [11, 8, 6, 6, 4, 3],
    fxColor: 0x3ce89e,
  },
};

const WEAPON_BY_STYLE: Record<string, WeaponDef> = (() => {
  const map: Record<string, WeaponDef> = {};
  for (const list of Object.values(WEAPON_CATALOG)) {
    for (const def of list) {
      map[def.style] = def;
    }
  }
  return map;
})();

export type WeaponCombatFxStyle =
  | 'sword'
  | 'lightsaber'
  | 'shield_bash'
  | 'shield_throw'
  | 'hammer_thunder'
  | 'repulsor_iron'
  | 'repulsor_nano'
  | 'staff_orb'
  | 'scepter_mind'
  | 'fan_phoenix'
  | 'trident_abyss'
  | 'gourd'
  | 'wand_arcane'
  | 'wand_life'
  | 'alchemy_censer'
  | 'alchemy_bell'
  | 'alchemy_scroll'
  | 'bow'
  | 'launcher_rust'
  | 'launcher_gatling'
  | 'launcher_mortar'
  | 'bot_clockwork'
  | 'bot_scrap';

export interface WeaponCombatProfile {
  style: string;
  label: string;
  moves: [string, string, string, string, string, string];
  isRanged: boolean;
  rangeMinion: number;
  rangeBoss: number;
  comfortDist: number;
  aoeTargets: number;
  aoeRatio: number;
  dmgMul: number;
  spdMul: number;
  critBonus: number;
  teamHealPct?: number;
  fxStyle: WeaponCombatFxStyle;
}

export const WEAPON_COMBAT_PROFILES: Record<string, WeaponCombatProfile> = {
  sword_classic: {
    style: 'sword_classic',
    label: 'เพลงกระบี่',
    moves: ['ฟันกระบี่ขวา', 'ตวัดกระบี่ซ้าย', 'ผ่าเมฆลงทัณฑ์', 'พุ่งแทงจุดตาย', 'พายุกระบี่หมุน', 'เสยกระบี่ทะยานฟ้า'],
    isRanged: false,
    rangeMinion: 0.8,
    rangeBoss: 1.18,
    comfortDist: 0.62,
    aoeTargets: 1,
    aoeRatio: 0.85,
    dmgMul: 1.0,
    spdMul: 0.96,
    critBonus: 0.08,
    fxStyle: 'sword',
  },
  lightsaber_jade: {
    style: 'lightsaber_jade',
    label: 'เพลงดาบแสงพลาสมา',
    moves: ['ฟันดาบแสงขวา', 'ตวัดพลาสมาซ้าย', 'ผ่าแสงดาวตก', 'พุ่งแทงลำแสง', 'พายุดาบแสง 360°', 'คลื่นดาบพลาสมา'],
    isRanged: false,
    rangeMinion: 0.84,
    rangeBoss: 1.22,
    comfortDist: 0.64,
    aoeTargets: 2,
    aoeRatio: 0.78,
    dmgMul: 1.04,
    spdMul: 0.84,
    critBonus: 0.18,
    fxStyle: 'lightsaber',
  },
  shield_xianxia: {
    style: 'shield_xianxia',
    label: 'โล่กระแทกปฐพี',
    moves: ['ฟาดโล่ขวา', 'กวาดโล่ซ้าย', 'ทุบโล่ปฐพี', 'พุ่งโล่กระแทก', 'ควงโล่แปดทิศ', 'โล่สะท้านพยัคฆ์'],
    isRanged: false,
    rangeMinion: 0.78,
    rangeBoss: 1.15,
    comfortDist: 0.58,
    aoeTargets: 2,
    aoeRatio: 0.76,
    dmgMul: 1.08,
    spdMul: 1.02,
    critBonus: 0.04,
    fxStyle: 'shield_bash',
  },
  shield_captain: {
    style: 'shield_captain',
    label: 'ขว้างโล่ดาวสะท้อนศัตรู',
    moves: ['ขว้างโล่ดาว', 'ขว้างโล่ชิ่ง', 'ทุบโล่สั่นสะเทือน', 'พุ่งโล่กระแทก', 'ควงโล่สะท้อนคลื่น', 'ปาโล่ดาวคู่'],
    isRanged: true,
    rangeMinion: 1.18,
    rangeBoss: 1.46,
    comfortDist: 0.88,
    aoeTargets: 3,
    aoeRatio: 0.72,
    dmgMul: 1.02,
    spdMul: 0.94,
    critBonus: 0.1,
    fxStyle: 'shield_throw',
  },
  hammer_thor: {
    style: 'hammer_thor',
    label: 'ค้อนสายฟ้าทลายวงกว้าง',
    moves: ['ฟาดค้อนสายฟ้า', 'เหวี่ยงค้อนอสนี', 'ทุบฟ้าผ่าปฐพี', 'พุ่งค้อนทะลวง', 'พายุหมุนโยเนียร์', 'เรียกอัสนีลงทัณฑ์'],
    isRanged: false,
    rangeMinion: 0.86,
    rangeBoss: 1.24,
    comfortDist: 0.64,
    aoeTargets: 3,
    aoeRatio: 0.78,
    dmgMul: 1.22,
    spdMul: 1.1,
    critBonus: 0.1,
    fxStyle: 'hammer_thunder',
  },
  gauntlet_iron: {
    style: 'gauntlet_iron',
    label: 'ยิงลำแสงรีพัลเซอร์',
    moves: ['ยิงรีพัลเซอร์ขวา', 'ยิงรีพัลเซอร์ซ้าย', 'ทุบพื้นซูเปอร์ฮีโร่', 'พุ่งเจ็ตฝ่ามือ', 'ระดมยิง 360°', 'ลำแสงอกยูนิบีม'],
    isRanged: true,
    rangeMinion: 1.22,
    rangeBoss: 1.56,
    comfortDist: 0.92,
    aoeTargets: 2,
    aoeRatio: 0.78,
    dmgMul: 1.06,
    spdMul: 0.9,
    critBonus: 0.1,
    fxStyle: 'repulsor_iron',
  },
  gauntlet_nano: {
    style: 'gauntlet_nano',
    label: 'ระดมยิงนาโนพลาสมา',
    moves: ['ยิงลำแสงนาโน', 'ยิงพลาสมาแฝด', 'ปืนใหญ่ฝ่ามือนาโน', 'พุ่งยิงเจาะเกราะ', 'ป้อมปืนนาโน 360°', 'โอเวอร์ชาร์จยูนิบีม'],
    isRanged: true,
    rangeMinion: 1.32,
    rangeBoss: 1.66,
    comfortDist: 0.98,
    aoeTargets: 2,
    aoeRatio: 0.8,
    dmgMul: 1.04,
    spdMul: 0.85,
    critBonus: 0.12,
    fxStyle: 'repulsor_nano',
  },
  staff_lotus: {
    style: 'staff_lotus',
    label: 'ศรปราณห้าธาตุ',
    moves: ['ซัดลูกแก้วธาตุ', 'กวาดคลื่นวารี', 'เรียกอัสนีฟาด', 'ลำแสงดาราพุ่ง', 'ร่ายวงแหวนธาตุ', 'ปะทุเพลิงสุริยัน'],
    isRanged: true,
    rangeMinion: 1.28,
    rangeBoss: 1.64,
    comfortDist: 0.96,
    aoeTargets: 3,
    aoeRatio: 0.75,
    dmgMul: 1.0,
    spdMul: 0.98,
    critBonus: 0.05,
    fxStyle: 'staff_orb',
  },
  scepter_loki: {
    style: 'scepter_loki',
    label: 'คลื่นมณีจิตสะกด',
    moves: ['ยิงคลื่นมณีมิติ', 'ฟาดคทาลวงตา', 'สายฟ้ามณีวิญญาณ', 'แทงคลื่นสะกดจิต', 'ระเบิดมิติรอบทิศ', 'ลำแสงมณีนิรันดร์'],
    isRanged: true,
    rangeMinion: 1.28,
    rangeBoss: 1.64,
    comfortDist: 0.96,
    aoeTargets: 3,
    aoeRatio: 0.78,
    dmgMul: 1.1,
    spdMul: 0.95,
    critBonus: 0.1,
    fxStyle: 'scepter_mind',
  },
  wand_elder: {
    style: 'wand_elder',
    label: 'ศรเวทจอมขมังเวท',
    moves: ['ร่ายศรเวทขวา', 'ร่ายศรเวทซ้าย', 'อัสนีเวทฟาด', 'ศรเวทเจาะทะลุ', 'พายุประกายเวท', 'ลำแสงพิทักษ์ฟ้า'],
    isRanged: true,
    rangeMinion: 1.34,
    rangeBoss: 1.68,
    comfortDist: 1.0,
    aoeTargets: 2,
    aoeRatio: 0.82,
    dmgMul: 0.98,
    spdMul: 0.82,
    critBonus: 0.14,
    fxStyle: 'wand_arcane',
  },
  gourd_jade: {
    style: 'gourd_jade',
    label: 'รินน้ำเต้าโอสถฟื้นหมู่',
    moves: ['รินน้ำเต้าหยก', 'โปรยหมอกสมุนไพร', 'น้ำเต้ากดปราณ', 'กระแสโอสถบำบัด', 'ร่ายรำหมอกบุปผา', 'เปิดน้ำเต้าอมฤต'],
    isRanged: true,
    rangeMinion: 1.04,
    rangeBoss: 1.38,
    comfortDist: 0.8,
    aoeTargets: 1,
    aoeRatio: 0.85,
    dmgMul: 0.98,
    spdMul: 1.0,
    critBonus: 0.04,
    teamHealPct: 0.025,
    fxStyle: 'gourd',
  },
  wand_life: {
    style: 'wand_life',
    label: 'กิ่งหลิวบุปผาสมานแผล',
    moves: ['โบกกิ่งหลิวหยก', 'โปรยกลีบบุปผา', 'หยาดน้ำค้างฟ้า', 'รำกิ่งพฤกษา', 'วงแหวนบุปผาหมุน', 'พรพฤกษานิรันดร์'],
    isRanged: true,
    rangeMinion: 1.12,
    rangeBoss: 1.46,
    comfortDist: 0.86,
    aoeTargets: 2,
    aoeRatio: 0.76,
    dmgMul: 0.96,
    spdMul: 0.9,
    critBonus: 0.06,
    teamHealPct: 0.03,
    fxStyle: 'wand_life',
  },
  bow_runic: {
    style: 'bow_runic',
    label: 'ยิงศรค่ายกลรวดเร็ว',
    moves: ['ยิงศรกลเร็ว', 'ยิงศรคู่แฝด', 'ระดมศรขึ้นฟ้า', 'เล็งศรเจาะเกราะ', 'ควงยิงพายุศร', 'ศรอัสนีหนักหน่วง'],
    isRanged: true,
    rangeMinion: 1.42,
    rangeBoss: 1.76,
    comfortDist: 1.05,
    aoeTargets: 2,
    aoeRatio: 0.8,
    dmgMul: 1.02,
    spdMul: 0.86,
    critBonus: 0.12,
    fxStyle: 'bow',
  },
  katana_crimson: {
    style: 'katana_crimson',
    label: 'อิไอเพลิงโลหิตคริสูง',
    moves: ['ชักดาบอิไอ', 'ฟันโลหิตซ้าย', 'ผ่าจันทราแดง', 'แทงทะลวงชีพจร', 'พายุดาบเพลิง', 'ดาบมารสะบั้นฟ้า'],
    isRanged: false,
    rangeMinion: 0.84,
    rangeBoss: 1.22,
    comfortDist: 0.64,
    aoeTargets: 2,
    aoeRatio: 0.82,
    dmgMul: 1.1,
    spdMul: 0.86,
    critBonus: 0.22,
    fxStyle: 'sword',
  },
  sword_frost: {
    style: 'sword_frost',
    label: 'เพลงกระบี่เหมันต์วงกว้าง',
    moves: ['ฟันเหมันต์ขวา', 'ตวัดเกล็ดหิมะ', 'ผ่าธารน้ำแข็ง', 'แทงคมเยือกแข็ง', 'พายุหิมะหมุน', 'เสยยอดฟ้าเหมันต์'],
    isRanged: false,
    rangeMinion: 0.86,
    rangeBoss: 1.24,
    comfortDist: 0.65,
    aoeTargets: 3,
    aoeRatio: 0.76,
    dmgMul: 1.02,
    spdMul: 0.92,
    critBonus: 0.14,
    fxStyle: 'lightsaber',
  },
  greatsword_dragon: {
    style: 'greatsword_dragon',
    label: 'ฟันหนักมังกรทลายวงกว้าง',
    moves: ['ฟาดดาบมังกร', 'กวาดเกล็ดทอง', 'ทุบผ่าปฐพี', 'พุ่งทะลวงเกราะ', 'กงจักรมังกร', 'สะบั้นฟ้าคำราม'],
    isRanged: false,
    rangeMinion: 0.9,
    rangeBoss: 1.28,
    comfortDist: 0.68,
    aoeTargets: 3,
    aoeRatio: 0.82,
    dmgMul: 1.2,
    spdMul: 1.08,
    critBonus: 0.12,
    fxStyle: 'sword',
  },
  sword_lotus_twin: {
    style: 'sword_lotus_twin',
    label: 'รำกระบี่แสงจันทร์ว่องไว',
    moves: ['ร่ายเสี้ยวเดือน', 'ตวัดกลีบบัว', 'ผ่าแสงจันทร์', 'แทงเงาดารา', 'พายุแสงจันทร์', 'กระบี่จันทร์สะท้อน'],
    isRanged: false,
    rangeMinion: 0.84,
    rangeBoss: 1.2,
    comfortDist: 0.62,
    aoeTargets: 2,
    aoeRatio: 0.8,
    dmgMul: 0.98,
    spdMul: 0.78,
    critBonus: 0.16,
    fxStyle: 'lightsaber',
  },
  axe_titan: {
    style: 'axe_titan',
    label: 'ขวานยักษ์ผ่าวงกว้าง',
    moves: ['สับขวานภูผา', 'เหวี่ยงขวานโลกันตร์', 'ทุบแยกปฐพี', 'พุ่งฟาดทะลวง', 'พายุขวานคู่', 'ขวานเทพลงทัณฑ์'],
    isRanged: false,
    rangeMinion: 0.88,
    rangeBoss: 1.26,
    comfortDist: 0.66,
    aoeTargets: 3,
    aoeRatio: 0.82,
    dmgMul: 1.24,
    spdMul: 1.12,
    critBonus: 0.12,
    fxStyle: 'hammer_thunder',
  },
  halberd_sky: {
    style: 'halberd_sky',
    label: 'ทวนง้าวระยะไกลทลายทัพ',
    moves: ['ฟาดง้าวขวา', 'กวาดจันทร์เสี้ยว', 'สับทวนทลายฟ้า', 'พุ่งแทงจุดตาย', 'ควงทวนแปดทิศ', 'ง้าวเทพพิชิตศึก'],
    isRanged: false,
    rangeMinion: 0.96,
    rangeBoss: 1.32,
    comfortDist: 0.72,
    aoeTargets: 3,
    aoeRatio: 0.78,
    dmgMul: 1.12,
    spdMul: 0.98,
    critBonus: 0.14,
    fxStyle: 'sword',
  },
  fan_phoenix: {
    style: 'fan_phoenix',
    label: 'โบกพัดเพลิงหงส์ 4 เป้า',
    moves: ['สะบัดเพลิงหงส์', 'กรีดปีกอัคคี', 'พัดพายุเพลิง', 'ศรขนหงส์ทะลวง', 'วงแหวนหงส์รำ', 'เพลิงหงส์จุติ'],
    isRanged: true,
    rangeMinion: 1.26,
    rangeBoss: 1.6,
    comfortDist: 0.94,
    aoeTargets: 4,
    aoeRatio: 0.72,
    dmgMul: 1.04,
    spdMul: 0.9,
    critBonus: 0.1,
    fxStyle: 'fan_phoenix',
  },
  trident_abyss: {
    style: 'trident_abyss',
    label: 'คลื่นสามง่ามจ้าวสมุทร',
    moves: ['ซัดคลื่นสมุทร', 'ฟาดสามง่ามวารี', 'เรียกเสาน้ำวน', 'แทงศรสายน้ำ', 'พายุคลื่นยักษ์', 'อัสนีใต้สมุทร'],
    isRanged: true,
    rangeMinion: 1.26,
    rangeBoss: 1.62,
    comfortDist: 0.95,
    aoeTargets: 3,
    aoeRatio: 0.8,
    dmgMul: 1.1,
    spdMul: 0.96,
    critBonus: 0.12,
    fxStyle: 'trident_abyss',
  },
  censer_lotus: {
    style: 'censer_lotus',
    label: 'กำยานดอกบัวฟื้นฟูทีมสูง',
    moves: ['แกว่งกำยานดอกบัว', 'พัดควันหยกหอม', 'โปรยละอองอมฤต', 'คลื่นกลิ่นโอสถ', 'วงแหวนกำยานเซียน', 'พรแห่งบุปผาสวรรค์'],
    isRanged: true,
    rangeMinion: 1.06,
    rangeBoss: 1.4,
    comfortDist: 0.82,
    aoeTargets: 2,
    aoeRatio: 0.78,
    dmgMul: 0.96,
    spdMul: 0.98,
    critBonus: 0.05,
    teamHealPct: 0.036,
    fxStyle: 'alchemy_censer',
  },
  bell_spirit: {
    style: 'bell_spirit',
    label: 'เสียงระฆังฟื้นฟูว่องไว',
    moves: ['สั่นกระดิ่งขวัญ', 'คลื่นเสียงสวรรค์', 'ระฆังสะกดมาร', 'เสียงก้องชำระจิต', 'ทำนองกังวานหมุน', 'ระฆังวิญญาณนิรันดร์'],
    isRanged: true,
    rangeMinion: 1.14,
    rangeBoss: 1.48,
    comfortDist: 0.88,
    aoeTargets: 2,
    aoeRatio: 0.78,
    dmgMul: 0.98,
    spdMul: 0.88,
    critBonus: 0.07,
    teamHealPct: 0.032,
    fxStyle: 'alchemy_bell',
  },
  scroll_alchemy: {
    style: 'scroll_alchemy',
    label: 'ยันต์คัมภีร์โอสถมรกต',
    moves: ['คลี่คัมภีร์โอสถ', 'วาดอักขระมรกต', 'ปลุกตำราฟื้นฟ้า', 'ผนึกยันต์สมานแผล', 'วงเวทมรกตหมุน', 'โอสถสวรรค์นิรันดร์'],
    isRanged: true,
    rangeMinion: 1.16,
    rangeBoss: 1.5,
    comfortDist: 0.88,
    aoeTargets: 2,
    aoeRatio: 0.8,
    dmgMul: 1.0,
    spdMul: 0.92,
    critBonus: 0.08,
    teamHealPct: 0.03,
    fxStyle: 'alchemy_scroll',
  },
  crossbow_dragon: {
    style: 'crossbow_dragon',
    label: 'หน้าไม้มังกรยิงรัว 3 ศร',
    moves: ['ยิงศรมังกรรัว', 'ยิงศรชุดสาม', 'ระดมศรพยัคฆ์', 'เจาะเกราะมังกร', 'พายุหน้าไม้กล', 'ศรมังกรคำราม'],
    isRanged: true,
    rangeMinion: 1.44,
    rangeBoss: 1.78,
    comfortDist: 1.06,
    aoeTargets: 3,
    aoeRatio: 0.78,
    dmgMul: 1.04,
    spdMul: 0.8,
    critBonus: 0.14,
    fxStyle: 'bow',
  },
  compass_bagua: {
    style: 'compass_bagua',
    label: 'จานค่ายกลแปดทิศคุมสนาม',
    moves: ['หมุนเข็มทิศยันต์', 'ซัดค่ายกลแปดทิศ', 'เปิดค่ายกลดารา', 'ลำแสงฮวงจุ้ย', 'วงแหวนดาราจักร', 'มหาค่ายกลสวรรค์'],
    isRanged: true,
    rangeMinion: 1.32,
    rangeBoss: 1.66,
    comfortDist: 0.98,
    aoeTargets: 3,
    aoeRatio: 0.82,
    dmgMul: 1.08,
    spdMul: 0.92,
    critBonus: 0.12,
    fxStyle: 'scepter_mind',
  },
  chakram_star: {
    style: 'chakram_star',
    label: 'ขว้างกงจักรดาราชิ่งเป้า',
    moves: ['ขว้างกงจักรดารา', 'กงจักรคู่ชิ่ง', 'กงจักรผ่ามิติ', 'พุ่งกงจักรเจาะ', 'พายุกงจักร 360°', 'กงจักรดารานิรันดร์'],
    isRanged: true,
    rangeMinion: 1.28,
    rangeBoss: 1.6,
    comfortDist: 0.94,
    aoeTargets: 3,
    aoeRatio: 0.78,
    dmgMul: 1.06,
    spdMul: 0.84,
    critBonus: 0.16,
    fxStyle: 'shield_throw',
  },
  launcher_rust: {
    style: 'launcher_rust',
    label: 'ยิงปืนใหญ่ไอน้ำเก่า 2 เป้า',
    moves: ['ยิงลูกเหล็กสนิม', 'ยิงกระสุนไอน้ำ', 'ยิงปืนครกอัดพื้น', 'ยิงเจาะเกราะแรงดัน', 'ระดมยิงท่อเก่า 360°', 'มหาลูกไฟท่อโบราณ'],
    isRanged: true,
    rangeMinion: 1.24,
    rangeBoss: 1.56,
    comfortDist: 0.9,
    aoeTargets: 2,
    aoeRatio: 0.78,
    dmgMul: 1.06,
    spdMul: 0.98,
    critBonus: 0.08,
    fxStyle: 'launcher_rust',
  },
  bot_clockwork: {
    style: 'bot_clockwork',
    label: 'หุ่นยนต์ไขลานเก่าปล่อยลำแสง',
    moves: ['ปล่อยหุ่นกลยิง', 'เลเซอร์ตาเดียวเก่า', 'หุ่นกระโดดทุบพื้น', 'ชาร์จแกนไขลานพุ่งยิง', 'ปลดปล่อยเฟืองรอบทิศ', 'โอเวอร์โหลดหุ่นโบราณ'],
    isRanged: true,
    rangeMinion: 1.28,
    rangeBoss: 1.62,
    comfortDist: 0.94,
    aoeTargets: 2,
    aoeRatio: 0.8,
    dmgMul: 1.04,
    spdMul: 0.9,
    critBonus: 0.12,
    fxStyle: 'bot_clockwork',
  },
  bot_scrap: {
    style: 'bot_scrap',
    label: 'หุ่นเศษเหล็กโบราณยิง & ซ่อมทีม',
    moves: ['ยิงคีมเหล็กเก่า', 'คลื่นซ่อมบำรุงทีม', 'ทุบประแจยักษ์', 'ยิงประกายเชื่อมเหล็ก', 'พายุอะไหล่หมุน', 'หุ่นซ่อมฟื้นฟ้าดิน'],
    isRanged: true,
    rangeMinion: 1.22,
    rangeBoss: 1.54,
    comfortDist: 0.9,
    aoeTargets: 3,
    aoeRatio: 0.74,
    dmgMul: 1.02,
    spdMul: 0.94,
    critBonus: 0.08,
    teamHealPct: 0.024,
    fxStyle: 'bot_scrap',
  },
  launcher_gatling: {
    style: 'launcher_gatling',
    label: 'ปืนกลเฟืองเก่ากราดยิง 3 เป้า',
    moves: ['รัวกระสุนเฟืองเก่า', 'ยิงกราดสี่ลำกล้อง', 'พายุตะปูเหล็กร้อน', 'ยิงทะลุเกราะต่อเนื่อง', 'กราดยิงกวาดค่ายกล', 'ปลดล็อกลานยิงถล่มฟ้า'],
    isRanged: true,
    rangeMinion: 1.36,
    rangeBoss: 1.7,
    comfortDist: 1.0,
    aoeTargets: 3,
    aoeRatio: 0.76,
    dmgMul: 1.02,
    spdMul: 0.82,
    critBonus: 0.14,
    fxStyle: 'launcher_gatling',
  },
  launcher_mortar: {
    style: 'launcher_mortar',
    label: 'ปืนครกโบราณถล่มวงกว้าง 4 เป้า',
    moves: ['ยิงลูกปรายทองแดง', 'ยิงระเบิดควันดำ', 'ยิงปืนครกถล่มพสุธา', 'กระสุนเจาะป้อมเหล็ก', 'ปืนใหญ่หมุนระเบิดวง', 'มหาลูกไฟปืนใหญ่โบราณ'],
    isRanged: true,
    rangeMinion: 1.38,
    rangeBoss: 1.72,
    comfortDist: 1.02,
    aoeTargets: 4,
    aoeRatio: 0.8,
    dmgMul: 1.18,
    spdMul: 1.08,
    critBonus: 0.12,
    fxStyle: 'launcher_mortar',
  },
  steward_mallet: {
    style: 'steward_mallet',
    label: 'ค้อนเซียนฟาดวงกว้าง 3 เป้า',
    moves: ['ฟาดค้อนขวา', 'เหวี่ยงค้อนซ้าย', 'ทุบค้อนแยกปฐพี', 'พุ่งค้อนทะลวง', 'พายุค้อนช่างเซียน', 'มหาค้อนพิทักษ์ฟ้า'],
    isRanged: false,
    rangeMinion: 0.84,
    rangeBoss: 1.22,
    comfortDist: 0.62,
    aoeTargets: 3,
    aoeRatio: 0.78,
    dmgMul: 1.12,
    spdMul: 1.0,
    critBonus: 0.1,
    fxStyle: 'hammer_thunder',
  },
  hammer_earth_anvil: {
    style: 'hammer_earth_anvil',
    label: 'ค้อนทั่งหนักสะเทือน 3 เป้า',
    moves: ['ทุบทั่งปฐพี', 'กวาดทั่งเหล็กกล้า', 'ฟาดแผ่นดินแยก', 'พุ่งทั่งกระแทก', 'พายุค้อนทั่ง', 'มหาทั่งทลายภพ'],
    isRanged: false,
    rangeMinion: 0.88,
    rangeBoss: 1.26,
    comfortDist: 0.65,
    aoeTargets: 3,
    aoeRatio: 0.82,
    dmgMul: 1.22,
    spdMul: 1.06,
    critBonus: 0.1,
    fxStyle: 'hammer_thunder',
  },
  hammer_jade_chisel: {
    style: 'hammer_jade_chisel',
    label: 'ค้อนหยกปราณฟื้นหมู่ 3 เป้า',
    moves: ['ฟาดหยกพฤกษา', 'เหวี่ยงค้อนมรกต', 'ปลุกชีพจรปฐพี', 'พุ่งค้อนหยก', 'วงแหวนหยกสวรรค์', 'พรพฤกษานิรันดร์'],
    isRanged: false,
    rangeMinion: 0.86,
    rangeBoss: 1.24,
    comfortDist: 0.64,
    aoeTargets: 3,
    aoeRatio: 0.78,
    dmgMul: 1.08,
    spdMul: 0.94,
    critBonus: 0.12,
    teamHealPct: 0.02,
    fxStyle: 'hammer_thunder',
  },
};

export const STEWARD_TOOL_DEF: WeaponDef = WEAPON_CATALOG[5][0];

export function getDefaultWeaponStyle(ln: number): string {
  if (ln === 1) return 'shield_xianxia';
  if (ln === 2) return 'staff_lotus';
  if (ln === 3) return 'gourd_jade';
  if (ln === 4) return 'bow_runic';
  if (ln === 5) return 'launcher_rust';
  return 'sword_classic';
}

export function getWeaponCombatProfile(d?: DiscipleData | null): WeaponCombatProfile {
  const style = d?.eq?.weapon?.style || getDefaultWeaponStyle(d?.ln ?? -1);
  return WEAPON_COMBAT_PROFILES[style] || WEAPON_COMBAT_PROFILES[getDefaultWeaponStyle(d?.ln ?? -1)] || WEAPON_COMBAT_PROFILES.sword_classic;
}

export function getWeaponDef(style?: string): WeaponDef | undefined {
  if (!style) return undefined;
  return WEAPON_BY_STYLE[style] || LEGACY_ARTISAN_DEFS[style];
}

export function getDefaultWeaponAnimGroup(ln: number): WeaponAnimGroup {
  if (ln === 1) return 'shield';
  if (ln === 2) return 'staff';
  if (ln === 3) return 'alchemy';
  if (ln === 4) return 'bow';
  if (ln === 5) return 'launcher';
  return 'sword';
}

export function getWeaponAnimGroup(d?: DiscipleData | null): WeaponAnimGroup {
  if (!d) return 'sword';
  const def = getWeaponDef(d.eq?.weapon?.style);
  if (def) return def.animGroup;
  return getDefaultWeaponAnimGroup(d.ln);
}

export function getWeaponFxColor(d?: DiscipleData | null): number | undefined {
  const w = d?.eq?.weapon;
  if (!w) return undefined;
  if (w.fxColor != null) return w.fxColor;
  const styleCol = w.style ? getWeaponDef(w.style)?.fxColor : undefined;
  if (styleCol != null) return styleCol;
  if (w.element && FORGE_ELEMENT_MAP[w.element]) {
    const parsed = Number.parseInt(FORGE_ELEMENT_MAP[w.element].primary.slice(1), 16);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

function pickWeaponDef(ln: number): WeaponDef {
  const pool = WEAPON_CATALOG[ln] || WEAPON_CATALOG[0];
  let total = 0;
  for (const w of pool) total += w.weight ?? 1;
  let roll = Math.random() * total;
  for (const w of pool) {
    roll -= w.weight ?? 1;
    if (roll <= 0) return w;
  }
  return pool[0];
}

// Personal armor/accessory templates (tailored per disciple's lineage & upgradable with monster materials)
export const UNIVERSAL_TEMPLATES: Record<
  Exclude<GearSlot, 'weapon'>,
  { names: string[]; icon: string; weights: number[] }
> = {
  helm: {
    names: ['ผ้าโพกศีรษะฝึกยุทธ', 'มงกุฎหยกศิษย์เอก', 'หมวกเกราะมังกรเมฆ', 'ปิ่นเซียนประกายดารา'],
    icon: '🪖',
    weights: [12, 2, 5, 1, 3, 1],
  },
  armor: {
    names: ['เสื้อคลุมผ้าป่าน', 'เกราะหนังอสูร', 'อาภรณ์ไหมทอง', 'เกราะเซียนอมตะ'],
    icon: '🦺',
    weights: [20, 2, 7, 0, 2, 1],
  },
  boots: {
    names: ['รองเท้าฟางเดินเมฆ', 'รองเท้าบูทสายลม', 'รองเท้าเหยียบเมฆา', 'รองเท้าเซียนไร้เงา'],
    icon: '🥾',
    weights: [6, 3, 2, 7, 2, 1],
  },
  bracelet: {
    names: ['กำไลไม้กฤษณา', 'กำไลหยกจิตปราณ', 'กำไลผนึกวิญญาณ', 'กำไลเซียนฟ้าดิน'],
    icon: '📿',
    weights: [8, 4, 3, 3, 6, 4],
  },
};

export const LINEAGE_ARMOR_BIAS: Record<number, number[]> = {
  [-1]: [1.0, 1.0, 1.0, 1.0, 1.0, 1.0],
  0: [0.9, 1.45, 0.85, 1.35, 0.9, 0.5], // สายกระบี่: ATK + SPD
  1: [1.4, 0.85, 1.45, 0.8, 0.8, 0.5], // สายกายา: HP + DEF
  2: [0.95, 1.25, 0.85, 1.05, 1.5, 0.5], // สายธาตุ: ปราณ + ATK
  3: [1.3, 0.75, 1.15, 0.95, 1.45, 0.5], // สายโอสถ: HP + ปราณ + DEF
  4: [1.0, 1.05, 1.15, 1.0, 0.9, 1.65], // สายค่ายกล: กล + DEF
  5: [1.35, 0.85, 1.2, 1.15, 0.9, 1.25], // สายช่าง: HP + DEF + กล + SPD
};

export const LINEAGE_ARMOR_ELEMENT: Record<number, ForgeElement | undefined> = {
  [-1]: undefined,
  0: 'metal',
  1: 'earth',
  2: 'water',
  3: 'wind',
  4: 'fire',
  5: 'earth',
};

export const FORGE_RARITY_RATES = {
  normal: [0, 0.45, 0.4, 0.15] as const,
  premium: [0, 0.15, 0.5, 0.35] as const,
};

let seq = 1;
const uid = () => `g_${Date.now().toString(36)}_${(seq++).toString(36)}_${Math.floor(Math.random() * 9999)}`;

function applyElementTemper(stats: number[], scale: number, element?: ForgeElement): void {
  if (!element) return;
  const def = FORGE_ELEMENT_MAP[element];
  if (!def) return;
  def.statIndices.forEach((idx, pos) => {
    const cur = stats[idx] || 0;
    if (cur > 0) {
      stats[idx] = cur + Math.max(1, Math.round(cur * def.boostPct));
    } else if (pos === 0) {
      stats[idx] = Math.max(1, Math.round(scale * (idx === 0 ? 2.4 : 1.15)));
    }
  });
}

export function rarityForGearLevel(lv: number, minRarity: 0 | 1 | 2 | 3 = 0): 0 | 1 | 2 | 3 {
  const byLv: 0 | 1 | 2 | 3 = lv >= 10 ? 3 : lv >= 7 ? 2 : lv >= 4 ? 1 : 0;
  return (byLv > minRarity ? byLv : minRarity) as 0 | 1 | 2 | 3;
}

export function nextRarityLvThreshold(rarity: number): number | null {
  if (rarity === 0) return 4;
  if (rarity === 1) return 7;
  if (rarity === 2) return 10;
  return null;
}

export function computeGearStats(opts: {
  slot: GearSlot;
  lv: number;
  rarity: 0 | 1 | 2 | 3;
  ln?: number;
  style?: string;
  element?: ForgeElement;
}): number[] {
  const lv = Math.max(1, opts.lv || 1);
  const rarityMul = [1.0, 1.72, 2.85, 4.65][opts.rarity];
  const lvMul = 1 + (lv - 1) * 0.28;
  const scale = rarityMul * lvMul;

  if (opts.slot === 'weapon') {
    const wDef = getWeaponDef(opts.style) || getWeaponDef(getDefaultWeaponStyle(opts.ln ?? 0))!;
    const stats = wDef.weights.map((w) => Math.round(w * scale));
    applyElementTemper(stats, scale, opts.element);
    return stats;
  }

  const tpl = UNIVERSAL_TEMPLATES[opts.slot];
  const bias = LINEAGE_ARMOR_BIAS[opts.ln ?? -1] || LINEAGE_ARMOR_BIAS[-1];
  const stats = tpl.weights.map((w, idx) => Math.round(w * (bias[idx] ?? 1) * scale));
  applyElementTemper(stats, scale, opts.element);
  return stats;
}

export function createStarterGearItem(
  slot: GearSlot,
  ln: number,
  lv = 1,
  minRarity: 0 | 1 | 2 | 3 = 0
): GearItem {
  const rarity = rarityForGearLevel(lv, minRarity);
  if (slot === 'weapon') {
    const style = getDefaultWeaponStyle(ln);
    const wDef = getWeaponDef(style)!;
    const wLn = ln >= 0 && ln <= 5 ? ln : -1;
    const stats = computeGearStats({
      slot: 'weapon',
      lv,
      rarity,
      ln: wLn,
      style,
    });
    return {
      id: uid(),
      slot: 'weapon',
      name: wLn < 0 ? ['กระบี่ไม้ฝึกยุทธ', 'กระบี่เหล็กฝึกยุทธ', 'กระบี่ศิษย์เอก', 'กระบี่เซียนเริ่มต้น'][rarity] : wDef.names[rarity],
      rarity,
      ln: wLn,
      lv,
      stats,
      icon: wDef.icon,
      style,
      fxColor: wDef.fxColor,
      personal: true,
    };
  }

  const tpl = UNIVERSAL_TEMPLATES[slot];
  const el = LINEAGE_ARMOR_ELEMENT[ln];
  const elDef = el ? FORGE_ELEMENT_MAP[el] : undefined;
  const lnTag = ln >= 0 && LN[ln] ? `·${LN[ln].n.replace('สาย', '')}` : '';
  const stats = computeGearStats({
    slot,
    lv,
    rarity,
    ln,
    element: el,
  });
  return {
    id: uid(),
    slot,
    name: `${tpl.names[rarity]}${elDef ? '' : lnTag}`,
    rarity,
    ln,
    lv,
    stats,
    icon: tpl.icon,
    element: el,
    personal: true,
  };
}

export function ensureDiscipleGear(d: DiscipleData): boolean {
  let changed = false;
  d.eq = d.eq || {};
  for (const slot of GEAR_SLOTS) {
    const cur = d.eq[slot];
    if (!cur) {
      d.eq[slot] = createStarterGearItem(slot, d.ln, 1, 0);
      changed = true;
    } else if (slot !== 'weapon' && !cur.personal) {
      // Preserve legacy equipped armor stats/rarity while marking as personal upgradable slot
      cur.personal = true;
      cur.lv = Math.max(1, cur.lv || (cur.rarity === 3 ? 10 : cur.rarity === 2 ? 7 : cur.rarity === 1 ? 4 : 1));
      if (cur.ln == null) cur.ln = d.ln;
      if (!cur.element && LINEAGE_ARMOR_ELEMENT[d.ln]) {
        cur.element = LINEAGE_ARMOR_ELEMENT[d.ln];
      }
      changed = true;
    } else if (slot === 'weapon' && (!cur.style || !getWeaponDef(cur.style))) {
      cur.style = getDefaultWeaponStyle(d.ln);
      changed = true;
    } else if (
      slot === 'weapon' &&
      d.ln === 5 &&
      cur.personal &&
      cur.style &&
      LEGACY_ARTISAN_DEFS[cur.style]
    ) {
      const rar = rarityForGearLevel(cur.lv || 1, cur.rarity);
      const nextStyle = getDefaultWeaponStyle(5);
      const nextDef = getWeaponDef(nextStyle)!;
      const elDef = cur.element ? FORGE_ELEMENT_MAP[cur.element] : undefined;
      const suffix = elDef ? `·${elDef.name}` : '';
      cur.style = nextStyle;
      cur.icon = nextDef.icon;
      cur.fxColor = nextDef.fxColor;
      cur.name = `${nextDef.names[rar]}${suffix}`;
      cur.stats = computeGearStats({
        slot: 'weapon',
        lv: cur.lv || 1,
        rarity: rar,
        ln: 5,
        style: nextStyle,
        element: cur.element,
      });
      changed = true;
    }
  }
  return changed;
}

export function adaptDiscipleGearToLineage(d: DiscipleData): void {
  if (d.ln < 0 || d.ln > 5) return;
  d.eq = d.eq || {};
  for (const slot of GEAR_SLOTS) {
    const cur = d.eq[slot];
    if (slot === 'weapon') {
      if (!cur || cur.ln == null || cur.ln < 0 || (d.ln === 5 && cur.ln !== 5) || (d.ln < 5 && cur.ln === 5)) {
        const lv = cur ? Math.max(1, cur.lv || 1) : 1;
        const rar = cur ? cur.rarity : 0;
        d.eq.weapon = createStarterGearItem('weapon', d.ln, lv, rar);
      }
      continue;
    }
    const lv = cur ? Math.max(1, cur.lv || 1) : 1;
    const rar = cur ? cur.rarity : 0;
    d.eq[slot] = createStarterGearItem(slot, d.ln, lv, rar);
  }
}

export interface GearUpgradeCost {
  nextLv: number;
  nextRarity: 0 | 1 | 2 | 3;
  willPromote: boolean;
  gems: number;
  b: number; // 🦴 กระดูกอสูร
  h: number; // 🐺 หนังอสูร
  d: number; // 🧪 ดีอสูร
  es: number; // 🔮 แก่นอสูร
}

export function getGearUpgradeCost(item: GearItem, slot: GearSlot): GearUpgradeCost {
  const curLv = Math.max(1, item.lv || 1);
  const nextLv = curLv + 1;
  const nextRarity = rarityForGearLevel(nextLv, item.rarity);
  const willPromote = nextRarity > item.rarity;
  const slotMul = slot === 'weapon' ? 1.25 : slot === 'armor' ? 1.12 : slot === 'helm' ? 1.0 : slot === 'bracelet' ? 1.0 : 0.95;

  const gems = Math.round((16 + nextLv * 14 + nextLv * nextLv * 2.2) * slotMul);
  const b = Math.max(1, Math.round((1 + Math.min(nextLv, 10) * 1.1) * slotMul));
  const h = nextLv >= 4 ? Math.max(1, Math.round((nextLv - 3) * 1.15 * slotMul)) : 0;
  const d = nextLv >= 7 ? Math.max(1, Math.round((nextLv - 6) * 1.1 * slotMul)) : 0;
  const es = nextLv >= 10 ? Math.max(1, Math.floor((nextLv - 8) / 2)) : 0;

  return {
    nextLv,
    nextRarity,
    willPromote,
    gems,
    b,
    h,
    d,
    es,
  };
}

export function applyGearUpgrade(item: GearItem, dLn: number): GearItem {
  const curLv = Math.max(1, item.lv || 1);
  const nextLv = curLv + 1;
  const nextRarity = rarityForGearLevel(nextLv, item.rarity);
  const el = item.element;
  const elDef = el ? FORGE_ELEMENT_MAP[el] : undefined;
  const suffix = elDef ? `·${elDef.name}` : '';

  item.lv = nextLv;
  item.rarity = nextRarity;

  if (item.slot === 'weapon') {
    const wDef = getWeaponDef(item.style);
    const wLn = item.ln != null && item.ln >= 0 ? item.ln : dLn;
    if (wDef && (item.ln == null || item.ln >= 0)) {
      item.name = `${wDef.names[nextRarity]}${suffix}`;
      item.stats = computeGearStats({
        slot: 'weapon',
        lv: nextLv,
        rarity: nextRarity,
        ln: wLn,
        style: item.style,
        element: el,
      });
    } else {
      item.name = `${['กระบี่ไม้ฝึกยุทธ', 'กระบี่เหล็กฝึกยุทธ', 'กระบี่ศิษย์เอก', 'กระบี่เซียนเริ่มต้น'][nextRarity]}${suffix}`;
      item.stats = computeGearStats({
        slot: 'weapon',
        lv: nextLv,
        rarity: nextRarity,
        ln: dLn,
        style: item.style,
        element: el,
      });
    }
    return item;
  }

  const tpl = UNIVERSAL_TEMPLATES[item.slot];
  item.ln = dLn;
  if (!item.element && LINEAGE_ARMOR_ELEMENT[dLn]) {
    item.element = LINEAGE_ARMOR_ELEMENT[dLn];
  }
  item.name = tpl.names[nextRarity];
  item.stats = computeGearStats({
    slot: item.slot,
    lv: nextLv,
    rarity: nextRarity,
    ln: dLn,
    element: item.element,
  });
  return item;
}

export function awakenSealedWeapon(
  item: GearItem,
  d: DiscipleData,
  sectLevel = 1
): { item: GearItem; resonated: boolean } {
  if (!item.sealed) {
    return { item, resonated: false };
  }
  const sealTier: SealTier = item.sealTier ?? 'normal';
  const rRoll = Math.random();
  let rarity: 1 | 2 | 3;
  if (sealTier === 'pity') {
    rarity = 3;
  } else {
    const rates = sealTier === 'essence' ? FORGE_RARITY_RATES.premium : FORGE_RARITY_RATES.normal;
    const r1 = rates[1];
    const r2 = rates[2];
    rarity = rRoll < r1 ? 1 : rRoll < r1 + r2 ? 2 : 3;
  }

  // Elemental resonance: if the disciple's lineage matches the weapon's element,
  // the weapon feels drawn to its true master and may elevate a tier!
  const resonated = Boolean(
    item.element && d.ln >= 0 && LINEAGE_ARMOR_ELEMENT[d.ln] === item.element
  );
  if (resonated && rarity < 3 && Math.random() < 0.25) {
    rarity = (rarity + 1) as 1 | 2 | 3;
  }

  const baseLvForRarity = rarity === 3 ? 10 : rarity === 2 ? 7 : 4;
  const lv = Math.max(item.lv || 1, sectLevel, baseLvForRarity);
  const elDef = item.element ? FORGE_ELEMENT_MAP[item.element] : undefined;
  const suffix = elDef ? `·${elDef.name}` : '';
  const wLn = item.ln != null && item.ln >= 0 ? item.ln : d.ln;
  const wDef = getWeaponDef(item.style) || getWeaponDef(getDefaultWeaponStyle(wLn))!;

  item.sealed = false;
  delete item.sealTier;
  item.rarity = rarity;
  item.lv = lv;
  item.name = `${wDef.names[rarity]}${suffix}`;
  item.stats = computeGearStats({
    slot: 'weapon',
    lv,
    rarity,
    ln: wLn,
    style: wDef.style,
    element: item.element,
  });
  return { item, resonated };
}

export function rollGearItem(opts: {
  tier?: 'normal' | 'premium';
  sectLevel?: number;
  forceSlot?: GearSlot;
  forceRarity?: 0 | 1 | 2 | 3;
  element?: ForgeElement;
  focusSlot?: ForgeMold;
  focusLineage?: number | null;
  sealed?: boolean;
  sealTier?: SealTier;
}): GearItem {
  const tier = opts.tier ?? 'normal';
  const isSealed = Boolean(opts.sealed);
  const sealTier: SealTier =
    opts.sealTier ?? (opts.forceRarity === 3 ? 'pity' : tier === 'premium' ? 'essence' : 'normal');

  let rarity: 0 | 1 | 2 | 3;
  if (isSealed) {
    rarity = sealTier === 'pity' ? 3 : sealTier === 'essence' ? 2 : 1;
  } else if (opts.forceRarity != null) {
    rarity = opts.forceRarity;
  } else {
    const rRoll = Math.random();
    const [r0, r1, r2] = FORGE_RARITY_RATES[tier];
    rarity = rRoll < r0 ? 0 : rRoll < r0 + r1 ? 1 : rRoll < r0 + r1 + r2 ? 2 : 3;
  }

  // Forge rolls weapons only by default
  const slot: GearSlot = opts.forceSlot ?? 'weapon';
  const baseLvForRarity = rarity === 3 ? 10 : rarity === 2 ? 7 : rarity === 1 ? 4 : 1;
  const lv = isSealed
    ? Math.max(1, opts.sectLevel ?? 1)
    : Math.max(baseLvForRarity, opts.sectLevel ?? 1);
  const elDef = opts.element ? FORGE_ELEMENT_MAP[opts.element] : undefined;
  const suffix = elDef ? `·${elDef.name}` : '';

  if (slot === 'weapon') {
    const hasFocusLn =
      opts.focusLineage != null && opts.focusLineage >= 0 && opts.focusLineage < 6;
    const ln =
      hasFocusLn && Math.random() < 0.72
        ? opts.focusLineage!
        : Math.floor(Math.random() * 6);
    const tpl = pickWeaponDef(ln);
    const stats = isSealed
      ? [0, 0, 0, 0, 0, 0]
      : computeGearStats({
          slot: 'weapon',
          lv,
          rarity,
          ln,
          style: tpl.style,
          element: opts.element,
        });
    return {
      id: uid(),
      slot,
      name: `${tpl.names[isSealed ? 2 : rarity]}${suffix}`,
      rarity,
      ln,
      lv,
      stats,
      icon: tpl.icon,
      element: opts.element,
      style: tpl.style,
      fxColor: tpl.fxColor,
      ...(isSealed ? { sealed: true, sealTier } : {}),
    };
  }

  const tpl = UNIVERSAL_TEMPLATES[slot];
  const stats = computeGearStats({
    slot,
    lv,
    rarity,
    ln: -1,
    element: opts.element,
  });
  return {
    id: uid(),
    slot,
    name: `${tpl.names[rarity]}${suffix}`,
    rarity,
    lv,
    stats,
    icon: tpl.icon,
    element: opts.element,
    personal: true,
  };
}

export function gearScore(item: GearItem): number {
  if (item.sealed) {
    const estRar: 1 | 2 | 3 = item.sealTier === 'pity' ? 3 : item.sealTier === 'essence' ? 2 : 1;
    const estLv = Math.max(item.lv || 1, estRar === 3 ? 10 : estRar === 2 ? 7 : 4);
    const estStats = computeGearStats({
      slot: item.slot,
      lv: estLv,
      rarity: estRar,
      ln: item.ln,
      style: item.style,
      element: item.element,
    });
    return Math.round(
      estStats[0] / 4 + estStats[1] * 2 + estStats[2] * 2 + estStats[3] + estStats[4] + estStats[5]
    );
  }
  const s = item.stats;
  return Math.round(s[0] / 4 + s[1] * 2 + s[2] * 2 + s[3] + s[4] + s[5]);
}

export function gearSalvageValue(item: GearItem): number {
  if (item.sealed) {
    const base = item.sealTier === 'pity' ? 240 : item.sealTier === 'essence' ? 120 : 62;
    return base + (item.lv || 1) * 8;
  }
  return [22, 48, 105, 240][item.rarity] + (item.lv || 1) * 8;
}

export function canEquipGear(d: DiscipleData, item: GearItem): { ok: boolean; reason?: string } {
  if (item.slot === 'weapon') {
    if (d.ln < 0) {
      return { ok: false, reason: 'ต้องปลุกสายพลัง (Lv.10) ก่อนจึงจะใส่อาวุธจากหอสุ่มได้' };
    }
    if (item.ln !== d.ln) {
      const reqName = item.ln != null && LN[item.ln] ? LN[item.ln].n : 'สายอื่น';
      return { ok: false, reason: `อาวุธเฉพาะ${reqName} (ใช้ข้ามสายไม่ได้)` };
    }
  }
  return { ok: true };
}

export function gearBonus(d: DiscipleData): number[] {
  const b = [0, 0, 0, 0, 0, 0];
  if (!d.eq) return b;
  for (const slot of GEAR_SLOTS) {
    const it = d.eq[slot];
    if (!it) continue;
    // Allow unawakened starter weapon (ln < 0) or matching lineage weapon
    if (it.slot === 'weapon' && it.ln != null && it.ln >= 0 && (d.ln < 0 || it.ln !== d.ln)) continue;
    for (let k = 0; k < 6; k++) b[k] += it.stats[k] || 0;
  }
  return b;
}

export function effStats(d: DiscipleData): number[] {
  const b = gearBonus(d);
  return d.s.map((v, k) => v + b[k]);
}

export function formatGearStats(stats: number[]): string {
  const labels = ['❤HP', '⚔️ATK', '🛡DEF', '⚡SPD', '🔮ปราณ', '🏹กล'];
  const out: string[] = [];
  for (let i = 0; i < 6; i++) {
    if (stats[i] > 0) out.push(`${labels[i]} +${stats[i]}`);
  }
  return out.join(' · ');
}
