import {
  canLineageUseWeaponCategory,
  canLineageUseWeaponStyle,
  getWeaponCategoryPerk,
  getWeaponStyleCategory,
  LINEAGE_ALLOWED_WEAPON_STYLES,
  LINEAGE_CADENCE,
  LINEAGE_CHARGE_STACKS,
  LINEAGE_MOVE_SPD,
  LN,
  RH,
  TOTAL_LINEAGE_COUNT,
  WEAPON_CATEGORY_META,
} from './constants';
import { getActiveSectSkins, getLineageEquippedSkinBonus } from './skins';
import type {
  DiscipleData,
  ForgeMold,
  GearItem,
  GearSlot,
  SealTier,
  SectSkinState,
  WeaponAnimGroup,
  WeaponCategory,
} from '../types/game';

export const GEAR_SLOTS: GearSlot[] = ['weapon', 'helm', 'armor', 'boots', 'bracelet'];
export const ARMOR_SLOTS: Exclude<GearSlot, 'weapon'>[] = ['helm', 'armor', 'boots', 'bracelet'];

export const GEAR_SLOT_LABEL: Record<GearSlot, string> = {
  weapon: 'อาวุธ (ตามประเภทสาย)',
  helm: 'หมวก (ใส่ได้ทุกสาย)',
  armor: 'เกราะ (ใส่ได้ทุกสาย)',
  boots: 'รองเท้า (ใส่ได้ทุกสาย)',
  bracelet: 'กำไล (ใส่ได้ทุกสาย)',
};

export const GEAR_SLOT_SHORT: Record<GearSlot, string> = {
  weapon: 'อาวุธ',
  helm: 'หมวก',
  armor: 'เกราะ',
  boots: 'รองเท้า',
  bracelet: 'กำไล',
};

export const GEAR_SLOT_ICON: Record<GearSlot, string> = {
  weapon: '🗡️',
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

export const FORGE_PITY_MAX = 20;

export const FORGE_COSTS = {
  coin1: 200,
  coin5: 950,
  coin10: 1800,
  ess1: 12,
  ess10: 108,
} as const;

export interface WeaponDef {
  style: string; // matches key in WEAPON_BUILDERS (models/characters.ts)
  ln: number; // 0..11 lineage index
  category?: WeaponCategory; // weapon category
  animGroup: WeaponAnimGroup;
  names: [string, string, string, string]; // common, spirit, precious, immortal
  icon: string;
  weights: number[]; // [hp, atk, def, spd, qi]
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
      weights: [4, 10, 2, 6, 1],
      weight: 1.15,
    },
    {
      style: 'lightsaber_jade',
      ln: 0,
      animGroup: 'sword',
      names: ['ดาบแสงฝึกหัด', 'ดาบแสงผลึกปราณ', 'ดาบแสงดารา', 'ดาบแสงจักรวาลนิรันดร์'],
      icon: '⚔️',
      weights: [4, 10, 1, 7, 2],
      fxColor: 0x3ee8ff,
      weight: 0.95,
    },
    {
      style: 'katana_crimson',
      ln: 0,
      animGroup: 'sword',
      names: ['ดาบโค้งเหล็กดำ', 'คาตานะอสูรแดง', 'ดาบคาตานะเพลิงโลหิต', 'ดาบมารผ่าสวรรค์อมตะ'],
      icon: '🗡️',
      weights: [2, 11, 1, 7, 1],
      fxColor: 0xff3b4e,
      weight: 0.95,
    },
    {
      style: 'sword_frost',
      ln: 0,
      animGroup: 'sword',
      names: ['กระบี่ผลึกหิมะ', 'กระบี่เหมันต์เยือกแข็ง', 'กระบี่เกล็ดหิมะสวรรค์', 'กระบี่เหมันต์นิรันดร์กาล'],
      icon: '❄️',
      weights: [6, 9, 3, 5, 2],
      fxColor: 0x7ae8ff,
      weight: 0.95,
    },
    {
      style: 'sword_lotus_twin',
      ln: 0,
      animGroup: 'sword',
      names: ['กระบี่เสี้ยวเดือน', 'กระบี่จันทร์กระจ่าง', 'กระบี่บัวเงินแสงจันทร์', 'กระบี่จักรพรรดิแสงจันทร์'],
      icon: '🌙',
      weights: [4, 9, 2, 8, 2],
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
      weights: [20, 5, 8, 1, 1],
      weight: 1.05,
    },
    {
      style: 'shield_captain',
      ln: 1,
      animGroup: 'shield',
      names: ['โล่ดาวฝึกหัด', 'โล่ดาวเหล็กไหล', 'โล่ดาวพิทักษ์ภพ', 'โล่ดาวอมตะไวเบรเนียม'],
      icon: '🛡️',
      weights: [16, 6, 7, 2, 1],
      fxColor: 0x4aa8ff,
      weight: 0.95,
    },
    {
      style: 'hammer_thor',
      ln: 1,
      animGroup: 'hammer',
      names: ['ค้อนศิลาสายฟ้า', 'ค้อนอสนีบาต', 'ค้อนเทพโยเนียร์', 'ค้อนอสนีบาตทลายสวรรค์'],
      icon: '🔨',
      weights: [12, 9, 4, 2, 2],
      fxColor: 0x6ce8ff,
      weight: 0.95,
    },
    {
      style: 'gauntlet_iron',
      ln: 1,
      animGroup: 'gauntlet',
      names: ['ถุงมือเหล็กสุริยัน', 'ถุงมือเกราะปราณ', 'ถุงมือเกราะสุริยัน', 'ถุงมือแกนสุริยะมาร์คเซียน'],
      icon: '🦾',
      weights: [12, 8, 4, 5, 1],
      fxColor: 0xffc848,
      weight: 0.95,
    },
    {
      style: 'axe_titan',
      ln: 1,
      animGroup: 'hammer',
      names: ['ขวานหินภูเขาไฟ', 'ขวานศึกอัคคี', 'ขวานยักษ์ผ่าปฐพี', 'ขวานเทพโลกันตร์นิรันดร์'],
      icon: '🪓',
      weights: [12, 10, 4, 1, 1],
      fxColor: 0xff622e,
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
      weights: [6, 8, 2, 3, 8],
      weight: 1.05,
    },
    {
      style: 'scepter_loki',
      ln: 2,
      animGroup: 'staff',
      names: ['คทามณีฝึกหัด', 'คทามณีมิติ', 'คทาจ้าวเล่ห์มายา', 'คทามณีจิตวิญญาณนิรันดร์'],
      icon: '⚡',
      weights: [4, 8, 2, 4, 8],
      fxColor: 0x38d8ff,
      weight: 0.95,
    },
    {
      style: 'wand_elder',
      ln: 2,
      animGroup: 'wand',
      names: ['ไม้กายสิทธิ์แกนอสูร', 'ไม้กายสิทธิ์อสนี', 'ไม้กายสิทธิ์เอลเดอร์', 'ไม้กายสิทธิ์มหาจอมเวท'],
      icon: '🪄',
      weights: [4, 8, 2, 5, 7],
      fxColor: 0xa0f8ff,
      weight: 0.95,
    },
    {
      style: 'fan_phoenix',
      ln: 2,
      animGroup: 'wand',
      names: ['พัดเพลิงหงส์แดง', 'พัดเปลวสุริยัน', 'พัดขนนกหงส์เพลิง', 'พัดหงส์สวรรค์อมตะนิรันดร์'],
      icon: '🪭',
      weights: [4, 9, 2, 4, 6],
      fxColor: 0xff6b38,
      weight: 0.95,
    },
    {
      style: 'trident_abyss',
      ln: 2,
      animGroup: 'staff',
      names: ['ฉมวกวารีสมุทร', 'สามง่ามคลื่นยักษ์', 'สามง่ามจ้าวสมุทร', 'สามง่ามมังกรวารีสวรรค์'],
      icon: '🔱',
      weights: [8, 9, 2, 2, 7],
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
      weights: [14, 5, 5, 2, 8],
      fxColor: 0x52ebb0,
      weight: 1.05,
    },
    {
      style: 'wand_life',
      ln: 3,
      animGroup: 'alchemy',
      names: ['กิ่งหลิวสมานแผล', 'กิ่งไม้อมฤตหยก', 'กิ่งบุปผาสวรรค์', 'กิ่งพฤกษาอมตะนิรันดร์'],
      icon: '🌿',
      weights: [12, 5, 4, 4, 8],
      fxColor: 0x7affc8,
      weight: 0.95,
    },
    {
      style: 'censer_lotus',
      ln: 3,
      animGroup: 'alchemy',
      names: ['เตากำยานทองแดง', 'เตากำยานหยกหอม', 'กระถางกำยานดอกบัวหยก', 'กระถางกำยานเซียนบรรพกาล'],
      icon: '🪷',
      weights: [16, 4, 6, 2, 7],
      fxColor: 0xff94cc,
      weight: 0.95,
    },
    {
      style: 'bell_spirit',
      ln: 3,
      animGroup: 'alchemy',
      names: ['กระดิ่งทองเหลือง', 'กระดิ่งเรียกขวัญ', 'กระดิ่งวิญญาณพันปี', 'ระฆังวิญญาณสวรรค์อมตะ'],
      icon: '🔔',
      weights: [12, 5, 4, 4, 8],
      fxColor: 0xffe474,
      weight: 0.95,
    },
    {
      style: 'scroll_alchemy',
      ln: 3,
      animGroup: 'alchemy',
      names: ['ตำราสมุนไพร', 'ม้วนคัมภีร์โอสถ', 'คัมภีร์โอสถมรกต', 'มหาคัมภีร์โอสถนิรันดร์'],
      icon: '📜',
      weights: [12, 5, 4, 4, 8],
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
      weights: [6, 8, 3, 3, 7],
      fxColor: undefined,
      weight: 1.05,
    },
    {
      style: 'crossbow_dragon',
      ln: 4,
      animGroup: 'bow',
      names: ['หน้าไม้กลไกเบา', 'หน้าไม้กลคู่', 'หน้าไม้มังกรกลพยัคฆ์', 'หน้าไม้ศรเทพยิงทะลวงภพ'],
      icon: '🏹',
      weights: [6, 8, 3, 4, 6],
      fxColor: 0x52e8ff,
      weight: 0.95,
    },
    {
      style: 'compass_bagua',
      ln: 4,
      animGroup: 'wand',
      names: ['เข็มทิศไม้แปดทิศ', 'จานหยกฮวงจุ้ย', 'จานค่ายกลแปดทิศ', 'จานดาราค่ายกลสวรรค์'],
      icon: '🧭',
      weights: [8, 5, 4, 2, 9],
      fxColor: 0xffd24a,
      weight: 0.95,
    },
    {
      style: 'chakram_star',
      ln: 4,
      animGroup: 'gauntlet',
      names: ['วงแหวนเหล็กกล้า', 'กงจักรแสงจันทร์', 'กงจักรดาราจักร', 'กงจักรดาราจักรนิรันดร์'],
      icon: '💫',
      weights: [4, 8, 3, 5, 5],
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
      weights: [10, 7, 5, 2, 5],
      fxColor: 0xd88838,
      weight: 1.05,
    },
    {
      style: 'bot_clockwork',
      ln: 5,
      animGroup: 'bot',
      names: ['หุ่นยนต์ไขลานเก่า', 'หุ่นกลทองเหลืองสนิม', 'หุ่นจักรกลโบราณ', 'มหาหุ่นยนต์บรรพกาล'],
      icon: '🤖',
      weights: [10, 6, 5, 3, 6],
      fxColor: 0x58e2c4,
      weight: 1.0,
    },
    {
      style: 'bot_scrap',
      ln: 5,
      animGroup: 'bot',
      names: ['หุ่นเศษเหล็กสนิม', 'หุ่นซ่อมบำรุงโบราณ', 'หุ่นจักรกลปราณเขียว', 'หุ่นเซียนนิรันดร์กาล'],
      icon: '🤖',
      weights: [12, 6, 5, 2, 6],
      fxColor: 0x68f09c,
      weight: 0.98,
    },
    {
      style: 'launcher_gatling',
      ln: 5,
      animGroup: 'launcher',
      names: ['เครื่องยิงเฟืองไม้ผุ', 'ปืนกลเฟืองลานเก่า', 'เครื่องยิงสี่ลำกล้องโบราณ', 'ป้อมปืนกลเซียนจักรกล'],
      icon: '⚙️',
      weights: [8, 8, 3, 4, 5],
      fxColor: 0xffb444,
      weight: 0.98,
    },
    {
      style: 'launcher_mortar',
      ln: 5,
      animGroup: 'launcher',
      names: ['ปืนครกทองแดงเก่า', 'เครื่องยิงกระสุนศิลา', 'มหาปืนใหญ่สนิมเหล็ก', 'ปืนใหญ่ทลายนภาโบราณ'],
      icon: '💣',
      weights: [10, 8, 4, 2, 5],
      fxColor: 0xff6830,
      weight: 0.95,
    },
  ],

  // 6: สายดาบยักษ์ (heavy)
  6: [
    {
      style: 'greatsword_colossus',
      ln: 6,
      category: 'heavy',
      animGroup: 'sword',
      names: ['ดาบยักษ์เหล็กดำ', 'ดาบใหญ่ทลายขุนเขา', 'ดาบราชันย์ทลายฟ้า', 'ดาบเทพอสูรทลายภพ'],
      icon: '🗡️',
      weights: [11, 11, 4, 1, 1],
      fxColor: 0xff7838,
      weight: 1.2,
    },
    {
      style: 'greatsword_abyss',
      ln: 6,
      category: 'heavy',
      animGroup: 'sword',
      names: ['ดาบอเวจีเหล็กกล้า', 'ดาบมารกลืนดารา', 'ดาบจักรพรรดิอเวจี', 'มหาดาบอเวจีนิรันดร์'],
      icon: '⚔️',
      weights: [9, 12, 3, 2, 2],
      fxColor: 0xc858ff,
      weight: 0.95,
    },
    {
      style: 'greatsword_dragon',
      ln: 6,
      category: 'heavy',
      animGroup: 'sword',
      names: ['ดาบใหญ่สำริด', 'ดาบยักษ์เกล็ดมังกร', 'ดาบใหญ่มังกรทอง', 'ดาบจักรพรรดิมังกรทลายภพ'],
      icon: '🐉',
      weights: [10, 10, 4, 1, 1],
      fxColor: 0xffbf3c,
      weight: 0.95,
    },
    {
      style: 'axe_titan',
      ln: 6,
      category: 'heavy',
      animGroup: 'hammer',
      names: ['ขวานหินภูเขาไฟ', 'ขวานศึกอัคคี', 'ขวานยักษ์ผ่าปฐพี', 'ขวานเทพโลกันตร์นิรันดร์'],
      icon: '🪓',
      weights: [12, 10, 4, 1, 1],
      fxColor: 0xff622e,
      weight: 0.85,
    },
    {
      style: 'hammer_earth_anvil',
      ln: 6,
      category: 'heavy',
      animGroup: 'hammer',
      names: ['ค้อนทั่งศิลา', 'ค้อนทั่งเหล็กกล้า', 'ค้อนทั่งมังกรปฐพี', 'มหาค้อนทั่งสร้างภพ'],
      icon: '🔨',
      weights: [12, 10, 4, 1, 1],
      fxColor: 0xffb83c,
      weight: 0.8,
    },
  ],

  // 7: สายทวน (heavy, blade)
  7: [
    {
      style: 'spear_azure',
      ln: 7,
      category: 'heavy',
      animGroup: 'hammer',
      names: ['ทวนเหล็กกล้าสายลม', 'ทวนมังกรคราม', 'ทวนมังกรครามทะลวงนภา', 'มหาทวนมังกรฟ้าอมตะ'],
      icon: '🔱',
      weights: [9, 10, 3, 5, 1],
      fxColor: 0x38c8ff,
      weight: 1.25,
    },
    {
      style: 'halberd_sky',
      ln: 7,
      category: 'heavy',
      animGroup: 'hammer',
      names: ['ทวนง้าวเหล็กกล้า', 'ง้าวจันทร์เสี้ยว', 'ทวนง้าวเทพสงคราม', 'ทวนง้าวฟ้าทลายทัพสวรรค์'],
      icon: '⚔️',
      weights: [10, 10, 3, 4, 1],
      fxColor: 0xff5a5a,
      weight: 1.0,
    },
  ],

  // 8: สายปืนกล (shooter, mech)
  8: [
    {
      style: 'cannon_repeater',
      ln: 8,
      category: 'shooter',
      animGroup: 'bow',
      names: ['ปืนกลรางปราณ', 'ปืนกลคู่สายฟ้า', 'ปืนกลรางเทพดารา', 'ปืนกลรางดาราจักรนิรันดร์'],
      icon: '🔫',
      weights: [5, 8, 3, 5, 6],
      fxColor: 0x4ad0ff,
      weight: 1.25,
    },
    {
      style: 'crossbow_dragon',
      ln: 8,
      category: 'shooter',
      animGroup: 'bow',
      names: ['หน้าไม้กลไกเบา', 'หน้าไม้กลคู่', 'หน้าไม้มังกรกลพยัคฆ์', 'หน้าไม้ศรเทพยิงทะลวงภพ'],
      icon: '🏹',
      weights: [6, 8, 3, 4, 6],
      fxColor: 0xffb444,
      weight: 1.0,
    },
    {
      style: 'launcher_gatling',
      ln: 8,
      category: 'shooter',
      animGroup: 'launcher',
      names: ['เครื่องยิงเฟืองไม้ผุ', 'ปืนกลเฟืองลานเก่า', 'เครื่องยิงสี่ลำกล้องโบราณ', 'ป้อมปืนกลเซียนจักรกล'],
      icon: '⚙️',
      weights: [8, 8, 3, 4, 5],
      fxColor: 0xffb444,
      weight: 0.95,
    },
    {
      style: 'gauntlet_nano',
      ln: 8,
      category: 'mech',
      animGroup: 'gauntlet',
      names: ['ปลอกแขนกลฝึกหัด', 'ปลอกแขนกลแสง', 'ถุงมือนาโนสุริยัน', 'เกราะแขนดารานาโนเทค'],
      icon: '🦾',
      weights: [6, 7, 4, 3, 7],
      fxColor: 0xff6a3d,
      weight: 0.8,
    },
  ],

  // 9: สายนักพรต (talisman, arcane)
  9: [
    {
      style: 'whisk_daoist',
      ln: 9,
      category: 'talisman',
      animGroup: 'wand',
      names: ['แส้ปัดจามรีฝึกหัด', 'แส้ปัดเต๋าแสงจันทร์', 'แส้ปัดวิญญาณไท่จี๋', 'มหาแส้ปัดนักพรตสวรรค์'],
      icon: '🪷',
      weights: [10, 5, 4, 4, 9],
      fxColor: 0xb682ff,
      weight: 1.25,
    },
    {
      style: 'bell_spirit',
      ln: 9,
      category: 'talisman',
      animGroup: 'alchemy',
      names: ['กระดิ่งทองเหลือง', 'กระดิ่งเรียกขวัญ', 'กระดิ่งวิญญาณพันปี', 'ระฆังวิญญาณสวรรค์อมตะ'],
      icon: '🔔',
      weights: [12, 5, 4, 4, 8],
      fxColor: 0xd09aff,
      weight: 1.0,
    },
    {
      style: 'compass_bagua',
      ln: 9,
      category: 'talisman',
      animGroup: 'wand',
      names: ['เข็มทิศไม้แปดทิศ', 'จานหยกฮวงจุ้ย', 'จานค่ายกลแปดทิศ', 'จานดาราค่ายกลสวรรค์'],
      icon: '🧭',
      weights: [8, 5, 4, 2, 9],
      fxColor: 0xffd24a,
      weight: 0.9,
    },
  ],

  // 10: สายหมัดปราณ (brawl, blade)
  10: [
    {
      style: 'claw_tiger',
      ln: 10,
      category: 'brawl',
      animGroup: 'gauntlet',
      names: ['กรงเล็บเหล็กพยัคฆ์', 'กรงเล็บพยัคฆ์ขาว', 'กรงเล็บพยัคฆ์ปราณเพลิง', 'มหาพิฆาตกรงเล็บเทพพยัคฆ์'],
      icon: '🐯',
      weights: [11, 9, 4, 6, 1],
      fxColor: 0xffa040,
      weight: 1.25,
    },
    {
      style: 'gauntlet_iron',
      ln: 10,
      category: 'brawl',
      animGroup: 'gauntlet',
      names: ['ถุงมือเหล็กสุริยัน', 'ถุงมือเกราะปราณ', 'ถุงมือเกราะสุริยัน', 'ถุงมือแกนสุริยะมาร์คเซียน'],
      icon: '🦾',
      weights: [12, 8, 4, 5, 1],
      fxColor: 0xff8a30,
      weight: 1.0,
    },
  ],

  // 11: สายเงา (blade, shooter)
  11: [
    {
      style: 'dagger_shadow',
      ln: 11,
      category: 'blade',
      animGroup: 'sword',
      names: ['กริชเหล็กทมิฬ', 'กริชเงาจันทรา', 'กริชมารทลายมิติ', 'มหาเขี้ยวเงาจันทราอมตะ'],
      icon: '🗡️',
      weights: [2, 11, 1, 8, 1],
      fxColor: 0xc864ff,
      weight: 1.25,
    },
    {
      style: 'katana_crimson',
      ln: 11,
      category: 'blade',
      animGroup: 'sword',
      names: ['ดาบโค้งเหล็กดำ', 'คาตานะอสูรแดง', 'ดาบคาตานะเพลิงโลหิต', 'ดาบมารผ่าสวรรค์อมตะ'],
      icon: '🌙',
      weights: [2, 11, 1, 7, 1],
      fxColor: 0xff4668,
      weight: 1.0,
    },
    {
      style: 'sword_lotus_twin',
      ln: 11,
      category: 'blade',
      animGroup: 'sword',
      names: ['กระบี่เสี้ยวเดือน', 'กระบี่จันทร์กระจ่าง', 'กระบี่บัวเงินแสงจันทร์', 'กระบี่จักรพรรดิแสงจันทร์'],
      icon: '🌙',
      weights: [4, 9, 2, 8, 2],
      fxColor: 0xc588ff,
      weight: 0.9,
    },
  ],

  // 12: สายยักษ์มรกต (brawl, heavy) — 6 อาวุธประจำสาย
  12: [
    {
      style: 'fist_titan',
      ln: 12,
      category: 'brawl',
      animGroup: 'gauntlet',
      names: ['สนับมือหินมรกต', 'หมัดยักษ์ปราณหยก', 'มหาหมัดอสูรมรกต', 'ถุงมือเทวะยักษ์สวรรค์'],
      icon: '💚',
      weights: [14, 9, 6, 3, 1],
      fxColor: 0x34e86a,
      weight: 1.25,
    },
    {
      style: 'fist_jade_crag',
      ln: 12,
      category: 'brawl',
      animGroup: 'gauntlet',
      names: ['หมัดหินผามรกต', 'หมัดผลึกภูผาหยก', 'หมัดศิลาผลึกอสูร', 'มหาหมัดบรรพตมรกต'],
      icon: '🪨',
      weights: [15, 8, 8, 2, 1],
      fxColor: 0x52ff96,
      weight: 1.15,
    },
    {
      style: 'gauntlet_gamma',
      ln: 12,
      category: 'brawl',
      animGroup: 'gauntlet',
      names: ['ปลอกแขนปราณมรกต', 'เกราะแขนรังสีหยก', 'เกราะแขนรังสีมรกต', 'เกราะแขนแก่นจักรวาลมรกต'],
      icon: '💥',
      weights: [11, 10, 5, 5, 2],
      fxColor: 0x30ff82,
      weight: 1.05,
    },
    {
      style: 'knuckle_dragon_titan',
      ln: 12,
      category: 'brawl',
      animGroup: 'gauntlet',
      names: ['สนับมือเขี้ยวมังกรหยก', 'หมัดราชันมังกรมรกต', 'มหาหมัดมังกรเทพอสูร', 'มหาหมัดเทพยักษ์สวรรค์'],
      icon: '👑',
      weights: [13, 11, 6, 4, 2],
      fxColor: 0x70ffaa,
      weight: 0.9,
    },
    {
      style: 'hammer_monolith',
      ln: 12,
      category: 'heavy',
      animGroup: 'hammer',
      names: ['ค้อนเสาศิลาหยก', 'ค้อนศิลายันต์มรกต', 'ค้อนเสามรกตทลายฟ้า', 'ค้อนหลักฟ้าเทพอสูร'],
      icon: '🔨',
      weights: [14, 11, 7, 1, 1],
      fxColor: 0x38ff88,
      weight: 1.0,
    },
    {
      style: 'axe_colossus_jade',
      ln: 12,
      category: 'heavy',
      animGroup: 'hammer',
      names: ['ขวานจันทร์เสี้ยวมรกต', 'ขวานยักษ์คมผลึกหยก', 'ขวานจักรพรรดิมรกต', 'ขวานเทพยักษ์ทลายภพ'],
      icon: '🪓',
      weights: [12, 13, 4, 2, 1],
      fxColor: 0x52ff98,
      weight: 0.85,
    },
  ],
};

const LEGACY_ARTISAN_DEFS: Record<string, WeaponDef> = {
  steward_mallet: {
    style: 'steward_mallet',
    ln: 5,
    category: 'heavy',
    animGroup: 'hammer',
    names: ['ค้อนไม้ช่างฝึกหัด', 'ค้อนทองเหลืองสายบำรุง', 'ค้อนหยกปฐพี', 'ค้อนเซียนบูรณะฟ้า'],
    icon: '⚒️',
    weights: [10, 7, 5, 2, 5],
    fxColor: 0xd8a848,
  },
  hammer_earth_anvil: {
    style: 'hammer_earth_anvil',
    ln: 5,
    category: 'heavy',
    animGroup: 'hammer',
    names: ['ค้อนทั่งศิลา', 'ค้อนทั่งเหล็กกล้า', 'ค้อนทั่งมังกรปฐพี', 'มหาค้อนทั่งสร้างภพ'],
    icon: '🔨',
    weights: [12, 10, 4, 1, 1],
    fxColor: 0xffb83c,
  },
  hammer_jade_chisel: {
    style: 'hammer_jade_chisel',
    ln: 5,
    category: 'heavy',
    animGroup: 'hammer',
    names: ['ค้อนหยกช่างสวรรค์', 'ค้อนหยกปราณพฤกษา', 'ค้อนหยกพิทักษ์สำนัก', 'ค้อนเซียนหยกนิรันดร์'],
    icon: '⚒️',
    weights: [10, 7, 4, 3, 5],
    fxColor: 0x3ce89e,
  },
};

const WEAPON_BY_STYLE: Record<string, WeaponDef> = (() => {
  const map: Record<string, WeaponDef> = {};
  for (const list of Object.values(WEAPON_CATALOG)) {
    for (const def of list) {
      if (!map[def.style]) map[def.style] = def;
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

export type WeaponSpecialChoreo =
  | 'flurry'
  | 'cleave'
  | 'pierce'
  | 'barrage'
  | 'cyclone'
  | 'nova'
  | 'sanctuary';

export interface WeaponSpecialAttack {
  name: string;
  icon: string;
  desc: string;
  mul: number;
  hits?: number;
  aoeTargets: number;
  aoeRatio: number;
  critBonus?: number;
  guaranteeCrit?: boolean;
  bossMul?: number;
  selfHealPct?: number;
  teamHealPct?: number;
  shieldSec?: number;
  teamAtkBuffSec?: number;
  fxColor: number;
  choreo: WeaponSpecialChoreo;
}

export interface WeaponCombatProfile {
  style: string;
  label: string;
  normalDesc: string;
  moves: [string, string, string, string, string, string];
  comboPatterns: number[][];
  isRanged: boolean;
  rangeMinion: number;
  rangeBoss: number;
  comfortDist: number;
  aoeTargets: number;
  aoeRatio: number;
  dmgMul: number;
  spdMul: number;
  critBonus: number;
  bossMul?: number;
  selfHealPct?: number;
  teamHealPct?: number;
  fxStyle: WeaponCombatFxStyle;
  specialAttack: WeaponSpecialAttack;
}

export const WEAPON_COMBAT_PROFILES: Record<string, WeaponCombatProfile> = {
  sword_classic: {
    style: 'sword_classic',
    label: 'เพลงกระบี่',
    normalDesc: 'ฟันสลับแทง 2 เป้าสมดุล รุกต่อเนื่อง',
    moves: ['ฟันกระบี่ขวา', 'ตวัดกระบี่ซ้าย', 'ผ่าเมฆลงทัณฑ์', 'พุ่งแทงจุดตาย', 'พายุกระบี่หมุน', 'เสยกระบี่ทะยานฟ้า'],
    comboPatterns: [
      [0, 1, 3],
      [0, 3, 5],
      [1, 0, 2],
    ],
    isRanged: false,
    rangeMinion: 1.12,
    rangeBoss: 1.52,
    comfortDist: 0.5,
    aoeTargets: 2,
    aoeRatio: 0.72,
    dmgMul: 1.03,
    spdMul: 0.94,
    critBonus: 0.12,
    fxStyle: 'sword',
    specialAttack: {
      name: 'เก้ากระบี่ทะลวงเมฆ',
      icon: '⚔️',
      desc: 'แทงและฟันต่อเนื่อง 3 จังหวะ 2 เป้า คริ +25%',
      mul: 2.45,
      hits: 3,
      aoeTargets: 2,
      aoeRatio: 0.82,
      critBonus: 0.25,
      fxColor: 0xffe478,
      choreo: 'flurry',
    },
  },
  lightsaber_jade: {
    style: 'lightsaber_jade',
    label: 'เพลงดาบแสงพลาสมา',
    normalDesc: 'ตวัดดาบแสง 2 เป้า ไว + คริสูง',
    moves: ['ฟันดาบแสงขวา', 'ตวัดพลาสมาซ้าย', 'ผ่าแสงดาวตก', 'พุ่งแทงลำแสง', 'พายุดาบแสง 360°', 'คลื่นดาบพลาสมา'],
    comboPatterns: [
      [0, 3, 1, 4],
      [3, 1, 4],
      [0, 4, 5],
    ],
    isRanged: false,
    rangeMinion: 1.16,
    rangeBoss: 1.56,
    comfortDist: 0.52,
    aoeTargets: 2,
    aoeRatio: 0.78,
    dmgMul: 1.02,
    spdMul: 0.88,
    critBonus: 0.14,
    fxStyle: 'lightsaber',
    specialAttack: {
      name: 'พลาสมาโอเวอร์ไดรฟ์ 360°',
      icon: '⚡',
      desc: 'หมุนดาบพลาสมา 4 ครั้งรอบตัว 3 เป้า การันตีคริ',
      mul: 2.35,
      hits: 4,
      aoeTargets: 3,
      aoeRatio: 0.85,
      guaranteeCrit: true,
      fxColor: 0x3ee8ff,
      choreo: 'cyclone',
    },
  },
  shield_xianxia: {
    style: 'shield_xianxia',
    label: 'โล่กระแทกปฐพี',
    normalDesc: 'กระแทกโล่หนัก 2 เป้า + ฟื้นเลือดตน 2%',
    moves: ['ฟาดโล่ขวา', 'กวาดโล่ซ้าย', 'ทุบโล่ปฐพี', 'พุ่งโล่กระแทก', 'ควงโล่แปดทิศ', 'โล่สะท้านพยัคฆ์'],
    comboPatterns: [
      [0, 3, 2],
      [1, 3, 2],
      [0, 1, 5],
    ],
    isRanged: false,
    rangeMinion: 1.04,
    rangeBoss: 1.44,
    comfortDist: 0.46,
    aoeTargets: 2,
    aoeRatio: 0.78,
    dmgMul: 1.06,
    spdMul: 1.0,
    critBonus: 0.06,
    selfHealPct: 0.02,
    fxStyle: 'shield_bash',
    specialAttack: {
      name: 'ปราการเสวียนอู่สะท้านปฐพี',
      icon: '🛡️',
      desc: 'ทุบคลื่นปราการ 3 เป้า + เกราะลดดาเมจ 5 วิ + ฟื้นHP 12%',
      mul: 2.35,
      hits: 2,
      aoeTargets: 3,
      aoeRatio: 0.86,
      selfHealPct: 0.12,
      shieldSec: 5,
      fxColor: 0x58e882,
      choreo: 'nova',
    },
  },
  shield_captain: {
    style: 'shield_captain',
    label: 'ขว้างโล่ดาวสะท้อนศัตรู',
    normalDesc: 'ขว้างโล่ชิ่งระยะกลาง 3 เป้าต่อเนื่อง',
    moves: ['ขว้างโล่ดาว', 'ขว้างโล่ชิ่ง', 'ทุบโล่สั่นสะเทือน', 'พุ่งโล่กระแทก', 'ควงโล่สะท้อนคลื่น', 'ปาโล่ดาวคู่'],
    comboPatterns: [
      [0, 1, 5],
      [0, 4, 1],
      [1, 3, 0],
    ],
    isRanged: false,
    rangeMinion: 1.08,
    rangeBoss: 1.48,
    comfortDist: 0.48,
    aoeTargets: 3,
    aoeRatio: 0.76,
    dmgMul: 1.02,
    spdMul: 0.94,
    critBonus: 0.1,
    fxStyle: 'shield_throw',
    specialAttack: {
      name: 'โล่ดาราชิ่งสังหาร 4 จังหวะ',
      icon: '💫',
      desc: 'ปาโล่ชิ่ง 4 ครั้งใส่สูงสุด 5 เป้า + เกราะ 3.5 วิ',
      mul: 2.4,
      hits: 4,
      aoeTargets: 5,
      aoeRatio: 0.86,
      critBonus: 0.22,
      shieldSec: 3.5,
      fxColor: 0x4aa8ff,
      choreo: 'barrage',
    },
  },
  hammer_thor: {
    style: 'hammer_thor',
    label: 'ค้อนสายฟ้าทลายวงกว้าง',
    normalDesc: 'ทุบค้อนช้า-หนัก 3 เป้า + ปลุกสายฟ้า',
    moves: ['ฟาดค้อนสายฟ้า', 'เหวี่ยงค้อนอสนี', 'ทุบฟ้าผ่าปฐพี', 'พุ่งค้อนทะลวง', 'พายุหมุนโยเนียร์', 'เรียกอัสนีลงทัณฑ์'],
    comboPatterns: [
      [2, 1, 2],
      [0, 4, 2],
      [3, 2, 5],
    ],
    isRanged: false,
    rangeMinion: 1.24,
    rangeBoss: 1.64,
    comfortDist: 0.56,
    aoeTargets: 3,
    aoeRatio: 0.78,
    dmgMul: 1.18,
    spdMul: 1.08,
    critBonus: 0.08,
    bossMul: 1.06,
    fxStyle: 'hammer_thunder',
    specialAttack: {
      name: 'อัสนีพิพากษาโยเนียร์',
      icon: '🌩️',
      desc: 'ฟาดสายฟ้าลงทัณฑ์ 4 เป้า การันตีคริ + ตีบอส ×1.18',
      mul: 2.55,
      hits: 2,
      aoeTargets: 4,
      aoeRatio: 0.9,
      guaranteeCrit: true,
      bossMul: 1.18,
      fxColor: 0x6ce8ff,
      choreo: 'cleave',
    },
  },
  gauntlet_iron: {
    style: 'gauntlet_iron',
    label: 'ยิงลำแสงรีพัลเซอร์',
    normalDesc: 'ยิงถุงมือคู่ระยะกลาง 2 เป้าคล่องแคล่ว',
    moves: ['ยิงรีพัลเซอร์ขวา', 'ยิงรีพัลเซอร์ซ้าย', 'ทุบพื้นซูเปอร์ฮีโร่', 'พุ่งเจ็ตฝ่ามือ', 'ระดมยิง 360°', 'ลำแสงอกยูนิบีม'],
    comboPatterns: [
      [0, 1, 3],
      [0, 1, 5],
      [3, 0, 4],
    ],
    isRanged: false,
    rangeMinion: 1.02,
    rangeBoss: 1.42,
    comfortDist: 0.45,
    aoeTargets: 2,
    aoeRatio: 0.78,
    dmgMul: 1.04,
    spdMul: 0.9,
    critBonus: 0.1,
    fxStyle: 'repulsor_iron',
    specialAttack: {
      name: 'โอเวอร์เบิร์สต์ยูนิบีม',
      icon: '🔋',
      desc: 'ระดมยิงรีพัลเซอร์ 3 นัด + ลำแสงเจาะบอส ×1.18',
      mul: 2.5,
      hits: 3,
      aoeTargets: 3,
      aoeRatio: 0.85,
      critBonus: 0.25,
      bossMul: 1.18,
      shieldSec: 3,
      fxColor: 0xffc848,
      choreo: 'pierce',
    },
  },
  gauntlet_nano: {
    style: 'gauntlet_nano',
    label: 'ระดมยิงนาโนพลาสมา',
    normalDesc: 'รัวลำแสงนาโนแฝดไวมาก 2 เป้า',
    moves: ['ยิงลำแสงนาโน', 'ยิงพลาสมาแฝด', 'ปืนใหญ่ฝ่ามือนาโน', 'พุ่งยิงเจาะเกราะ', 'ป้อมปืนนาโน 360°', 'โอเวอร์ชาร์จยูนิบีม'],
    comboPatterns: [
      [0, 1, 0, 3],
      [1, 4, 5],
      [0, 3, 1],
    ],
    isRanged: true,
    rangeMinion: 1.98,
    rangeBoss: 2.38,
    comfortDist: 1.19,
    aoeTargets: 2,
    aoeRatio: 0.8,
    dmgMul: 1.02,
    spdMul: 0.88,
    critBonus: 0.12,
    fxStyle: 'repulsor_nano',
    specialAttack: {
      name: 'พายุปืนใหญ่นาโน 5 นัด',
      icon: '🚀',
      desc: 'ปืนนาโนระดมยิง 5 นัดรวดใส่ 4 เป้า คริ +28%',
      mul: 2.45,
      hits: 5,
      aoeTargets: 4,
      aoeRatio: 0.84,
      critBonus: 0.28,
      fxColor: 0xff6a3d,
      choreo: 'barrage',
    },
  },
  staff_lotus: {
    style: 'staff_lotus',
    label: 'ศรปราณห้าธาตุ',
    normalDesc: 'ซัดลูกแก้วเบญจธาตุสลับวงแหวน 3 เป้า',
    moves: ['ซัดลูกแก้วธาตุ', 'กวาดคลื่นวารี', 'เรียกอัสนีฟาด', 'ลำแสงดาราพุ่ง', 'ร่ายวงแหวนธาตุ', 'ปะทุเพลิงสุริยัน'],
    comboPatterns: [
      [0, 1, 3],
      [1, 4, 5],
      [0, 2, 5],
    ],
    isRanged: true,
    rangeMinion: 2.15,
    rangeBoss: 2.55,
    comfortDist: 1.29,
    aoeTargets: 3,
    aoeRatio: 0.78,
    dmgMul: 1.04,
    spdMul: 0.96,
    critBonus: 0.08,
    fxStyle: 'staff_orb',
    specialAttack: {
      name: 'เบญจธาตุปะทุประสาน',
      icon: '💠',
      desc: 'ระเบิดพลัง 5 ธาตุต่อเนื่อง 3 ระลอกใส่ 5 เป้า',
      mul: 2.55,
      hits: 3,
      aoeTargets: 5,
      aoeRatio: 0.88,
      critBonus: 0.22,
      fxColor: 0x58e8ff,
      choreo: 'nova',
    },
  },
  scepter_loki: {
    style: 'scepter_loki',
    label: 'คลื่นมณีจิตสะกด',
    normalDesc: 'ยิงคลื่นมณีแฝด 3 เป้า + ตีแรงและคริสูง',
    moves: ['ยิงคลื่นมณีมิติ', 'ฟาดคทาลวงตา', 'สายฟ้ามณีวิญญาณ', 'แทงคลื่นสะกดจิต', 'ระเบิดมิติรอบทิศ', 'ลำแสงมณีนิรันดร์'],
    comboPatterns: [
      [3, 0, 4],
      [0, 1, 5],
      [3, 2, 4],
    ],
    isRanged: true,
    rangeMinion: 2.18,
    rangeBoss: 2.58,
    comfortDist: 1.31,
    aoeTargets: 3,
    aoeRatio: 0.78,
    dmgMul: 1.08,
    spdMul: 0.96,
    critBonus: 0.1,
    bossMul: 1.08,
    fxStyle: 'scepter_mind',
    specialAttack: {
      name: 'มายามณีสะกดมิติ',
      icon: '🔮',
      desc: 'ยิงลำแสงมณีจิต 3 จังหวะ 4 เป้า การันตีคริ + ตีบอสแรง',
      mul: 2.45,
      hits: 3,
      aoeTargets: 4,
      aoeRatio: 0.86,
      guaranteeCrit: true,
      bossMul: 1.18,
      fxColor: 0x38d8ff,
      choreo: 'pierce',
    },
  },
  wand_elder: {
    style: 'wand_elder',
    label: 'ศรเวทจอมขมังเวท',
    normalDesc: 'ร่ายศรเวทไวมาก 2 เป้า + คริสูง',
    moves: ['ร่ายศรเวทขวา', 'ร่ายศรเวทซ้าย', 'อัสนีเวทฟาด', 'ศรเวทเจาะทะลุ', 'พายุประกายเวท', 'ลำแสงพิทักษ์ฟ้า'],
    comboPatterns: [
      [0, 1, 0, 3],
      [1, 3, 5],
      [0, 2, 3],
    ],
    isRanged: true,
    rangeMinion: 2.26,
    rangeBoss: 2.66,
    comfortDist: 1.36,
    aoeTargets: 2,
    aoeRatio: 0.82,
    dmgMul: 1.0,
    spdMul: 0.86,
    critBonus: 0.14,
    fxStyle: 'wand_arcane',
    specialAttack: {
      name: 'ศรเวทมหาปราชญ์ 5 ดอก',
      icon: '🪄',
      desc: 'ปล่อยศรเวทติดตาม 5 ดอกใส่ 4 เป้า คริ +30%',
      mul: 2.5,
      hits: 5,
      aoeTargets: 4,
      aoeRatio: 0.86,
      critBonus: 0.3,
      fxColor: 0x8ae8ff,
      choreo: 'barrage',
    },
  },
  gourd_jade: {
    style: 'gourd_jade',
    label: 'รินน้ำเต้าโอสถฟื้นหมู่',
    normalDesc: 'รินปราณโอสถ 2 เป้า + ฮีลเพื่อนเลือดน้อย 2.5%',
    moves: ['รินน้ำเต้าหยก', 'โปรยหมอกสมุนไพร', 'น้ำเต้ากดปราณ', 'กระแสโอสถบำบัด', 'ร่ายรำหมอกบุปผา', 'เปิดน้ำเต้าอมฤต'],
    comboPatterns: [
      [0, 1, 5],
      [0, 2, 1],
      [1, 3, 5],
    ],
    isRanged: true,
    rangeMinion: 1.66,
    rangeBoss: 2.06,
    comfortDist: 1.0,
    aoeTargets: 2,
    aoeRatio: 0.76,
    dmgMul: 1.0,
    spdMul: 0.98,
    critBonus: 0.06,
    teamHealPct: 0.025,
    fxStyle: 'gourd',
    specialAttack: {
      name: 'รินน้ำเต้าอมฤตฟื้นสวรรค์',
      icon: '🍶',
      desc: 'ฟื้นHPทั้งทีม +16% พร้อมซัดคลื่นน้ำเต้า 3 เป้า',
      mul: 2.15,
      hits: 2,
      aoeTargets: 3,
      aoeRatio: 0.84,
      teamHealPct: 0.16,
      selfHealPct: 0.1,
      fxColor: 0x56f2a8,
      choreo: 'sanctuary',
    },
  },
  wand_life: {
    style: 'wand_life',
    label: 'กิ่งหลิวบุปผาสมานแผล',
    normalDesc: 'โบกบุปผา 2 เป้า + ฮีลเพื่อน 2.8%',
    moves: ['โบกกิ่งหลิวหยก', 'โปรยกลีบบุปผา', 'หยาดน้ำค้างฟ้า', 'รำกิ่งพฤกษา', 'วงแหวนบุปผาหมุน', 'พรพฤกษานิรันดร์'],
    comboPatterns: [
      [0, 1, 4],
      [1, 5, 0],
      [0, 3, 4],
    ],
    isRanged: true,
    rangeMinion: 1.7,
    rangeBoss: 2.1,
    comfortDist: 1.02,
    aoeTargets: 2,
    aoeRatio: 0.78,
    dmgMul: 0.98,
    spdMul: 0.92,
    critBonus: 0.08,
    teamHealPct: 0.028,
    fxStyle: 'wand_life',
    specialAttack: {
      name: 'พฤกษาสวรรค์เบ่งบาน',
      icon: '🌿',
      desc: 'กลีบบุปผาฟื้นHPทีม +18% และโจมตี 4 เป้า',
      mul: 2.15,
      hits: 3,
      aoeTargets: 4,
      aoeRatio: 0.82,
      teamHealPct: 0.18,
      fxColor: 0xff92d0,
      choreo: 'sanctuary',
    },
  },
  bow_runic: {
    style: 'bow_runic',
    label: 'ยิงศรค่ายกลรวดเร็ว',
    normalDesc: 'ยิงศรไวระยะไกล 2 เป้า + คริ +12%',
    moves: ['ยิงศรกลเร็ว', 'ยิงศรคู่แฝด', 'ระดมศรขึ้นฟ้า', 'เล็งศรเจาะเกราะ', 'ควงยิงพายุศร', 'ศรอัสนีหนักหน่วง'],
    comboPatterns: [
      [0, 1, 0],
      [3, 0, 2],
      [1, 4, 0],
    ],
    isRanged: true,
    rangeMinion: 2.48,
    rangeBoss: 2.88,
    comfortDist: 1.49,
    aoeTargets: 2,
    aoeRatio: 0.8,
    dmgMul: 1.02,
    spdMul: 0.88,
    critBonus: 0.12,
    fxStyle: 'bow',
    specialAttack: {
      name: 'ฝนศรค่ายกล 4 ระลอก',
      icon: '🏹',
      desc: 'ยิงพายุศรรูน 4 ชุดใส่สูงสุด 5 เป้า คริ +25%',
      mul: 2.45,
      hits: 4,
      aoeTargets: 5,
      aoeRatio: 0.84,
      critBonus: 0.25,
      fxColor: 0xffcf48,
      choreo: 'barrage',
    },
  },
  katana_crimson: {
    style: 'katana_crimson',
    label: 'อิไอเพลิงโลหิตคริสูง',
    normalDesc: 'ชักดาบอิไอคริ +16% + ดูดเลือด 1.2%',
    moves: ['ชักดาบอิไอ', 'ฟันโลหิตซ้าย', 'ผ่าจันทราแดง', 'แทงทะลวงชีพจร', 'พายุดาบเพลิง', 'ดาบมารสะบั้นฟ้า'],
    comboPatterns: [
      [3, 1, 0],
      [3, 5, 3],
      [0, 4, 3],
    ],
    isRanged: false,
    rangeMinion: 1.14,
    rangeBoss: 1.54,
    comfortDist: 0.51,
    aoeTargets: 2,
    aoeRatio: 0.78,
    dmgMul: 1.04,
    spdMul: 0.9,
    critBonus: 0.16,
    bossMul: 1.05,
    selfHealPct: 0.012,
    fxStyle: 'sword',
    specialAttack: {
      name: 'อิไอสะบั้นโลหิต 4 ดาบ',
      icon: '🩸',
      desc: 'พุ่งชักดาบ 4 จังหวะ การันตีคริ + ดูดเลือด 8% + บอส ×1.15',
      mul: 2.45,
      hits: 4,
      aoeTargets: 2,
      aoeRatio: 0.88,
      guaranteeCrit: true,
      bossMul: 1.15,
      selfHealPct: 0.08,
      fxColor: 0xff3b58,
      choreo: 'flurry',
    },
  },
  sword_frost: {
    style: 'sword_frost',
    label: 'เพลงกระบี่เหมันต์วงกว้าง',
    normalDesc: 'คลื่นดาบน้ำแข็ง 3 เป้า + วงเหมันต์',
    moves: ['ฟันเหมันต์ขวา', 'ตวัดเกล็ดหิมะ', 'ผ่าธารน้ำแข็ง', 'แทงคมเยือกแข็ง', 'พายุหิมะหมุน', 'เสยยอดฟ้าเหมันต์'],
    comboPatterns: [
      [1, 0, 2],
      [0, 4, 2],
      [1, 5, 4],
    ],
    isRanged: false,
    rangeMinion: 1.18,
    rangeBoss: 1.58,
    comfortDist: 0.53,
    aoeTargets: 3,
    aoeRatio: 0.76,
    dmgMul: 1.02,
    spdMul: 0.92,
    critBonus: 0.12,
    fxStyle: 'lightsaber',
    specialAttack: {
      name: 'คมเหมันต์เยือกแข็ง 4 ทิศ',
      icon: '❄️',
      desc: 'ปลดปล่อยวงแหวนหิมะ 3 จังหวะใส่ 4 เป้า คริ +25%',
      mul: 2.45,
      hits: 3,
      aoeTargets: 4,
      aoeRatio: 0.88,
      critBonus: 0.25,
      fxColor: 0x7ef0ff,
      choreo: 'cyclone',
    },
  },
  greatsword_dragon: {
    style: 'greatsword_dragon',
    label: 'ฟันหนักมังกรทลายวงกว้าง',
    normalDesc: 'ฟันดาบยักษ์หนัก 3 เป้า + ตีบอส +10%',
    moves: ['ฟาดดาบมังกร', 'กวาดเกล็ดทอง', 'ทุบผ่าปฐพี', 'พุ่งทะลวงเกราะ', 'กงจักรมังกร', 'สะบั้นฟ้าคำราม'],
    comboPatterns: [
      [2, 0, 2],
      [0, 5, 2],
      [1, 2, 4],
    ],
    isRanged: false,
    rangeMinion: 1.34,
    rangeBoss: 1.74,
    comfortDist: 0.6,
    aoeTargets: 3,
    aoeRatio: 0.8,
    dmgMul: 1.16,
    spdMul: 1.06,
    critBonus: 0.1,
    bossMul: 1.1,
    fxStyle: 'sword',
    specialAttack: {
      name: 'มังกรคำรามทลายภพ',
      icon: '🐉',
      desc: 'กระโดดฟันคลื่นมังกรทอง 4 เป้า ตีบอส ×1.22 · คริ +28%',
      mul: 2.65,
      hits: 2,
      aoeTargets: 4,
      aoeRatio: 0.9,
      critBonus: 0.28,
      bossMul: 1.22,
      fxColor: 0xffb830,
      choreo: 'cleave',
    },
  },
  sword_lotus_twin: {
    style: 'sword_lotus_twin',
    label: 'รำกระบี่แสงจันทร์ว่องไว',
    normalDesc: 'ร่ายดาบคู่ไวสุดในสายกระบี่ 4 จังหวะ',
    moves: ['ร่ายเสี้ยวเดือน', 'ตวัดกลีบบัว', 'ผ่าแสงจันทร์', 'แทงเงาดารา', 'พายุแสงจันทร์', 'กระบี่จันทร์สะท้อน'],
    comboPatterns: [
      [0, 1, 0, 4],
      [1, 5, 4],
      [0, 3, 1, 5],
    ],
    isRanged: false,
    rangeMinion: 1.1,
    rangeBoss: 1.5,
    comfortDist: 0.5,
    aoeTargets: 2,
    aoeRatio: 0.8,
    dmgMul: 0.98,
    spdMul: 0.84,
    critBonus: 0.14,
    fxStyle: 'lightsaber',
    specialAttack: {
      name: 'ระบำกระบี่จันทร์คู่ 5 จังหวะ',
      icon: '🌙',
      desc: 'ฟันสะท้อนแสงจันทร์ 5 ครั้งใส่ 3 เป้า คริ +28%',
      mul: 2.45,
      hits: 5,
      aoeTargets: 3,
      aoeRatio: 0.86,
      critBonus: 0.28,
      fxColor: 0xff8fe2,
      choreo: 'flurry',
    },
  },
  axe_titan: {
    style: 'axe_titan',
    label: 'ขวานยักษ์ผ่าวงกว้าง',
    normalDesc: 'สับขวานหนักที่สุด 3 เป้า (ดาเมจ ×1.20)',
    moves: ['สับขวานภูผา', 'เหวี่ยงขวานโลกันตร์', 'ทุบแยกปฐพี', 'พุ่งฟาดทะลวง', 'พายุขวานคู่', 'ขวานเทพลงทัณฑ์'],
    comboPatterns: [
      [0, 2, 4],
      [1, 2, 5],
      [2, 4, 2],
    ],
    isRanged: false,
    rangeMinion: 1.28,
    rangeBoss: 1.68,
    comfortDist: 0.58,
    aoeTargets: 3,
    aoeRatio: 0.8,
    dmgMul: 1.2,
    spdMul: 1.1,
    critBonus: 0.1,
    bossMul: 1.08,
    fxStyle: 'hammer_thunder',
    specialAttack: {
      name: 'ขวานยักษ์ผ่าสุริยัน',
      icon: '🪓',
      desc: 'สับผ่าปฐพีรุนแรง 4 เป้า การันตีคริ + ตีบอส ×1.20',
      mul: 2.6,
      hits: 2,
      aoeTargets: 4,
      aoeRatio: 0.92,
      guaranteeCrit: true,
      bossMul: 1.2,
      fxColor: 0xff7038,
      choreo: 'cleave',
    },
  },
  halberd_sky: {
    style: 'halberd_sky',
    label: 'ทวนง้าวระยะไกลทลายทัพ',
    normalDesc: 'แทงทะลวงระยะไกล 3 เป้า + ตีบอส +10%',
    moves: ['ฟาดง้าวขวา', 'กวาดจันทร์เสี้ยว', 'สับทวนทลายฟ้า', 'พุ่งแทงจุดตาย', 'ควงทวนแปดทิศ', 'ง้าวเทพพิชิตศึก'],
    comboPatterns: [
      [3, 0, 3],
      [1, 3, 2],
      [3, 4, 5],
    ],
    isRanged: false,
    rangeMinion: 1.44,
    rangeBoss: 1.84,
    comfortDist: 0.65,
    aoeTargets: 3,
    aoeRatio: 0.78,
    dmgMul: 1.1,
    spdMul: 0.98,
    critBonus: 0.12,
    bossMul: 1.1,
    fxStyle: 'sword',
    specialAttack: {
      name: 'ทวนง้าวทะลวงแปดทิศ',
      icon: '🔱',
      desc: 'ควงทวนและแทงทะลวง 3 จังหวะ 4 เป้า + ตีบอส ×1.22',
      mul: 2.55,
      hits: 3,
      aoeTargets: 4,
      aoeRatio: 0.88,
      critBonus: 0.25,
      bossMul: 1.22,
      fxColor: 0x58c4ff,
      choreo: 'pierce',
    },
  },
  fan_phoenix: {
    style: 'fan_phoenix',
    label: 'โบกพัดเพลิงหงส์ 4 เป้า',
    normalDesc: 'พัดคลื่นเพลิง 3 แฉก 4 เป้ากว้าง',
    moves: ['สะบัดเพลิงหงส์', 'กรีดปีกอัคคี', 'พัดพายุเพลิง', 'ศรขนหงส์ทะลวง', 'วงแหวนหงส์รำ', 'เพลิงหงส์จุติ'],
    comboPatterns: [
      [0, 1, 4],
      [1, 0, 5],
      [0, 4, 2],
    ],
    isRanged: true,
    rangeMinion: 2.22,
    rangeBoss: 2.62,
    comfortDist: 1.33,
    aoeTargets: 4,
    aoeRatio: 0.75,
    dmgMul: 1.04,
    spdMul: 0.92,
    critBonus: 0.1,
    fxStyle: 'fan_phoenix',
    specialAttack: {
      name: 'ปีกหงส์เพลิงโหม 6 เป้า',
      icon: '🪭',
      desc: 'พัดพายุเพลิงหงส์ 3 ระลอก 6 เป้า + บัฟทีม +28% 4 วิ',
      mul: 2.45,
      hits: 3,
      aoeTargets: 6,
      aoeRatio: 0.88,
      critBonus: 0.22,
      teamAtkBuffSec: 4,
      fxColor: 0xff6b2e,
      choreo: 'nova',
    },
  },
  trident_abyss: {
    style: 'trident_abyss',
    label: 'คลื่นสามง่ามจ้าวสมุทร',
    normalDesc: 'แทงสามง่ามเรียกคลื่นวารี 3 เป้า + ตีบอส +8%',
    moves: ['ซัดคลื่นสมุทร', 'ฟาดสามง่ามวารี', 'เรียกเสาน้ำวน', 'แทงศรสายน้ำ', 'พายุคลื่นยักษ์', 'อัสนีใต้สมุทร'],
    comboPatterns: [
      [3, 0, 2],
      [1, 3, 5],
      [3, 4, 2],
    ],
    isRanged: true,
    rangeMinion: 2.2,
    rangeBoss: 2.6,
    comfortDist: 1.32,
    aoeTargets: 3,
    aoeRatio: 0.8,
    dmgMul: 1.08,
    spdMul: 0.96,
    critBonus: 0.12,
    bossMul: 1.08,
    fxStyle: 'trident_abyss',
    specialAttack: {
      name: 'มรสุมตรีศูลใต้สมุทร',
      icon: '🔱',
      desc: 'เรียกเสาน้ำวนยักษ์ 3 ง่ามใส่ 4 เป้า + ตีบอส ×1.22',
      mul: 2.6,
      hits: 3,
      aoeTargets: 4,
      aoeRatio: 0.88,
      critBonus: 0.25,
      bossMul: 1.22,
      fxColor: 0x30c8ff,
      choreo: 'pierce',
    },
  },
  censer_lotus: {
    style: 'censer_lotus',
    label: 'กำยานดอกบัวฟื้นฟูทีมสูง',
    normalDesc: 'ปล่อยหมอกบัว 2 เป้า + ฮีลทีมแรง 3.2%',
    moves: ['แกว่งกำยานดอกบัว', 'พัดควันหยกหอม', 'โปรยละอองอมฤต', 'คลื่นกลิ่นโอสถ', 'วงแหวนกำยานเซียน', 'พรแห่งบุปผาสวรรค์'],
    comboPatterns: [
      [1, 0, 4],
      [0, 4, 5],
      [1, 2, 4],
    ],
    isRanged: true,
    rangeMinion: 1.68,
    rangeBoss: 2.08,
    comfortDist: 1.01,
    aoeTargets: 2,
    aoeRatio: 0.78,
    dmgMul: 0.98,
    spdMul: 0.96,
    critBonus: 0.06,
    teamHealPct: 0.032,
    fxStyle: 'alchemy_censer',
    specialAttack: {
      name: 'ควันกำยานดอกบัวฟื้นฟ้า',
      icon: '🪷',
      desc: 'ฮีลทั้งทีม +20% + เกราะคุ้มกัน 4 วิ + ซัด 3 เป้า',
      mul: 2.1,
      hits: 2,
      aoeTargets: 3,
      aoeRatio: 0.84,
      teamHealPct: 0.2,
      shieldSec: 4,
      fxColor: 0xff92d0,
      choreo: 'sanctuary',
    },
  },
  bell_spirit: {
    style: 'bell_spirit',
    label: 'เสียงระฆังฟื้นฟูว่องไว',
    normalDesc: 'สั่นระฆังกังวานไว 2 เป้า + ฮีล 2.8%',
    moves: ['สั่นกระดิ่งขวัญ', 'คลื่นเสียงสวรรค์', 'ระฆังสะกดมาร', 'เสียงก้องชำระจิต', 'ทำนองกังวานหมุน', 'ระฆังวิญญาณนิรันดร์'],
    comboPatterns: [
      [0, 4, 1],
      [1, 0, 5],
      [0, 3, 4],
    ],
    isRanged: true,
    rangeMinion: 1.76,
    rangeBoss: 2.16,
    comfortDist: 1.06,
    aoeTargets: 2,
    aoeRatio: 0.78,
    dmgMul: 0.98,
    spdMul: 0.9,
    critBonus: 0.08,
    teamHealPct: 0.028,
    fxStyle: 'alchemy_bell',
    specialAttack: {
      name: 'ระฆังวิญญาณกังวาน 3 คลื่น',
      icon: '🔔',
      desc: 'คลื่นเสียง 3 ระลอกใส่ 4 เป้า + ฮีลทีม +15% + บัฟทีม 5 วิ',
      mul: 2.25,
      hits: 3,
      aoeTargets: 4,
      aoeRatio: 0.86,
      teamHealPct: 0.15,
      teamAtkBuffSec: 5,
      fxColor: 0xffe474,
      choreo: 'nova',
    },
  },
  scroll_alchemy: {
    style: 'scroll_alchemy',
    label: 'ยันต์คัมภีร์โอสถมรกต',
    normalDesc: 'ผนึกยันต์มรกต 2 เป้า + ฮีล 2.6% + ตีบอส +8%',
    moves: ['คลี่คัมภีร์โอสถ', 'วาดอักขระมรกต', 'ปลุกตำราฟื้นฟ้า', 'ผนึกยันต์สมานแผล', 'วงเวทมรกตหมุน', 'โอสถสวรรค์นิรันดร์'],
    comboPatterns: [
      [3, 1, 4],
      [0, 3, 5],
      [1, 4, 2],
    ],
    isRanged: true,
    rangeMinion: 1.8,
    rangeBoss: 2.2,
    comfortDist: 1.08,
    aoeTargets: 2,
    aoeRatio: 0.8,
    dmgMul: 1.0,
    spdMul: 0.92,
    critBonus: 0.08,
    bossMul: 1.08,
    teamHealPct: 0.026,
    fxStyle: 'alchemy_scroll',
    specialAttack: {
      name: 'มหาคัมภีร์โอสถมรกต',
      icon: '📜',
      desc: 'เปิดวงเวทอักขระ 4 เป้า + ฮีลทีม +15% + บัฟทีม +28% 5 วิ',
      mul: 2.3,
      hits: 3,
      aoeTargets: 4,
      aoeRatio: 0.86,
      critBonus: 0.2,
      teamHealPct: 0.15,
      teamAtkBuffSec: 5,
      fxColor: 0x7eff9f,
      choreo: 'sanctuary',
    },
  },
  crossbow_dragon: {
    style: 'crossbow_dragon',
    label: 'หน้าไม้มังกรยิงรัว 3 ศร',
    normalDesc: 'ยิงรัวไว 3 ศร + ตีบอส +6%',
    moves: ['ยิงศรมังกรรัว', 'ยิงศรชุดสาม', 'ระดมศรพยัคฆ์', 'เจาะเกราะมังกร', 'พายุหน้าไม้กล', 'ศรมังกรคำราม'],
    comboPatterns: [
      [0, 1, 0, 1],
      [0, 3, 1],
      [1, 0, 4],
    ],
    isRanged: true,
    rangeMinion: 2.54,
    rangeBoss: 2.94,
    comfortDist: 1.52,
    aoeTargets: 3,
    aoeRatio: 0.76,
    dmgMul: 1.0,
    spdMul: 0.85,
    critBonus: 0.12,
    bossMul: 1.06,
    fxStyle: 'bow',
    specialAttack: {
      name: 'หน้าไม้มังกรยิง 5 ศรทะลุเกราะ',
      icon: '🎯',
      desc: 'รัว 5 ศรมังกรใส่ 4 เป้า การันตีคริ + ตีบอส ×1.15',
      mul: 2.35,
      hits: 5,
      aoeTargets: 4,
      aoeRatio: 0.86,
      guaranteeCrit: true,
      bossMul: 1.15,
      fxColor: 0xff6b35,
      choreo: 'barrage',
    },
  },
  compass_bagua: {
    style: 'compass_bagua',
    label: 'จานค่ายกลแปดทิศคุมสนาม',
    normalDesc: 'หมุนค่ายกลแปดทิศ 3 เป้า + อัตราส่วนหมู่ 82%',
    moves: ['หมุนเข็มทิศยันต์', 'ซัดค่ายกลแปดทิศ', 'เปิดค่ายกลดารา', 'ลำแสงฮวงจุ้ย', 'วงแหวนดาราจักร', 'มหาค่ายกลสวรรค์'],
    comboPatterns: [
      [1, 4, 3],
      [0, 4, 5],
      [1, 2, 4],
    ],
    isRanged: true,
    rangeMinion: 2.4,
    rangeBoss: 2.8,
    comfortDist: 1.44,
    aoeTargets: 3,
    aoeRatio: 0.82,
    dmgMul: 1.06,
    spdMul: 0.94,
    critBonus: 0.12,
    fxStyle: 'scepter_mind',
    specialAttack: {
      name: 'ค่ายกลแปดทิศถล่มฟ้า',
      icon: '🧭',
      desc: 'เปิดมหาค่ายกลดารา 5 เป้า + บัฟพลังโจมตีทีม 6 วิ',
      mul: 2.45,
      hits: 3,
      aoeTargets: 5,
      aoeRatio: 0.9,
      critBonus: 0.24,
      teamAtkBuffSec: 6,
      fxColor: 0xffcf48,
      choreo: 'nova',
    },
  },
  chakram_star: {
    style: 'chakram_star',
    label: 'ขว้างกงจักรดาราชิ่งเป้า',
    normalDesc: 'กงจักรชิ่งไว 3 เป้า + คริ +14%',
    moves: ['ขว้างกงจักรดารา', 'กงจักรคู่ชิ่ง', 'กงจักรผ่ามิติ', 'พุ่งกงจักรเจาะ', 'พายุกงจักร 360°', 'กงจักรดารานิรันดร์'],
    comboPatterns: [
      [0, 1, 4],
      [1, 0, 4],
      [0, 3, 5],
    ],
    isRanged: true,
    rangeMinion: 2.36,
    rangeBoss: 2.76,
    comfortDist: 1.42,
    aoeTargets: 3,
    aoeRatio: 0.78,
    dmgMul: 1.02,
    spdMul: 0.88,
    critBonus: 0.14,
    fxStyle: 'shield_throw',
    specialAttack: {
      name: 'กงจักรดาราชิ่งสังหาร 4 จังหวะ',
      icon: '☸️',
      desc: 'กงจักรหมุนชิ่ง 4 รอบใส่ 5 เป้า การันตีคริ',
      mul: 2.35,
      hits: 4,
      aoeTargets: 5,
      aoeRatio: 0.88,
      guaranteeCrit: true,
      fxColor: 0xc07dff,
      choreo: 'cyclone',
    },
  },
  launcher_rust: {
    style: 'launcher_rust',
    label: 'ยิงปืนใหญ่ไอน้ำเก่า 2 เป้า',
    normalDesc: 'ยิงปืนใหญ่แรงดันสูง 2 เป้า + ตีบอส +10%',
    moves: ['ยิงลูกเหล็กสนิม', 'ยิงกระสุนไอน้ำ', 'ยิงปืนครกอัดพื้น', 'ยิงเจาะเกราะแรงดัน', 'ระดมยิงท่อเก่า 360°', 'มหาลูกไฟท่อโบราณ'],
    comboPatterns: [
      [0, 1, 3],
      [0, 3, 5],
      [1, 0, 2],
    ],
    isRanged: true,
    rangeMinion: 1.92,
    rangeBoss: 2.32,
    comfortDist: 1.15,
    aoeTargets: 2,
    aoeRatio: 0.78,
    dmgMul: 1.06,
    spdMul: 0.96,
    critBonus: 0.08,
    bossMul: 1.1,
    fxStyle: 'launcher_rust',
    specialAttack: {
      name: 'ปืนใหญ่ไอน้ำแรงดันสูง',
      icon: '💨',
      desc: 'ยิงกระสุนแรงดันเจาะเกราะ 3 เป้า + ตีบอส ×1.25',
      mul: 2.6,
      hits: 2,
      aoeTargets: 3,
      aoeRatio: 0.88,
      critBonus: 0.22,
      bossMul: 1.25,
      fxColor: 0xd88838,
      choreo: 'pierce',
    },
  },
  bot_clockwork: {
    style: 'bot_clockwork',
    label: 'หุ่นยนต์ไขลานเก่าปล่อยลำแสง',
    normalDesc: 'หุ่นปล่อยเลเซอร์แฝด 2 เป้า + คริ +12%',
    moves: ['ปล่อยหุ่นกลยิง', 'เลเซอร์ตาเดียวเก่า', 'หุ่นกระโดดทุบพื้น', 'ชาร์จแกนไขลานพุ่งยิง', 'ปลดปล่อยเฟืองรอบทิศ', 'โอเวอร์โหลดหุ่นโบราณ'],
    comboPatterns: [
      [0, 1, 4],
      [3, 0, 5],
      [0, 2, 1],
    ],
    isRanged: true,
    rangeMinion: 1.96,
    rangeBoss: 2.36,
    comfortDist: 1.18,
    aoeTargets: 2,
    aoeRatio: 0.8,
    dmgMul: 1.02,
    spdMul: 0.9,
    critBonus: 0.12,
    fxStyle: 'bot_clockwork',
    specialAttack: {
      name: 'หุ่นไขลานเลเซอร์ชุด 4 นัด',
      icon: '🤖',
      desc: 'โอเวอร์คล็อกหุ่นยิงเลเซอร์ 4 นัด 4 เป้า การันตีคริ',
      mul: 2.35,
      hits: 4,
      aoeTargets: 4,
      aoeRatio: 0.86,
      guaranteeCrit: true,
      fxColor: 0x58e2c4,
      choreo: 'barrage',
    },
  },
  bot_scrap: {
    style: 'bot_scrap',
    label: 'หุ่นเศษเหล็กโบราณยิง & ซ่อมทีม',
    normalDesc: 'ยิงอะไหล่ 3 เป้า + ซ่อมแซมฟื้นเพื่อน 2.2%',
    moves: ['ยิงคีมเหล็กเก่า', 'คลื่นซ่อมบำรุงทีม', 'ทุบประแจยักษ์', 'ยิงประกายเชื่อมเหล็ก', 'พายุอะไหล่หมุน', 'หุ่นซ่อมฟื้นฟ้าดิน'],
    comboPatterns: [
      [1, 0, 2],
      [0, 4, 1],
      [1, 3, 5],
    ],
    isRanged: true,
    rangeMinion: 1.88,
    rangeBoss: 2.28,
    comfortDist: 1.13,
    aoeTargets: 3,
    aoeRatio: 0.74,
    dmgMul: 1.0,
    spdMul: 0.94,
    critBonus: 0.08,
    teamHealPct: 0.022,
    fxStyle: 'bot_scrap',
    specialAttack: {
      name: 'หุ่นซ่อมบำรุงยิงประสาน',
      icon: '🔧',
      desc: 'ยิงคลื่นอะไหล่ 3 ชุด 4 เป้า + ฮีลทีม +14% + เกราะ 4 วิ',
      mul: 2.3,
      hits: 3,
      aoeTargets: 4,
      aoeRatio: 0.84,
      teamHealPct: 0.14,
      shieldSec: 4,
      fxColor: 0x68f09c,
      choreo: 'sanctuary',
    },
  },
  launcher_gatling: {
    style: 'launcher_gatling',
    label: 'ปืนกลเฟืองเก่ากราดยิง 3 เป้า',
    normalDesc: 'ปืนกลรัวกระสุนไวที่สุดในสายช่าง 3 เป้า',
    moves: ['รัวกระสุนเฟืองเก่า', 'ยิงกราดสี่ลำกล้อง', 'พายุตะปูเหล็กร้อน', 'ยิงทะลุเกราะต่อเนื่อง', 'กราดยิงกวาดค่ายกล', 'ปลดล็อกลานยิงถล่มฟ้า'],
    comboPatterns: [
      [0, 1, 0, 4],
      [1, 0, 4],
      [0, 3, 1, 4],
    ],
    isRanged: true,
    rangeMinion: 2.12,
    rangeBoss: 2.52,
    comfortDist: 1.27,
    aoeTargets: 3,
    aoeRatio: 0.76,
    dmgMul: 1.0,
    spdMul: 0.85,
    critBonus: 0.12,
    fxStyle: 'launcher_gatling',
    specialAttack: {
      name: 'ปืนกลเฟืองระดมยิง 6 นัด',
      icon: '🔫',
      desc: 'กราดยิงกระสุนร้อน 6 นัดต่อเนื่องใส่ 5 เป้า คริ +24%',
      mul: 2.5,
      hits: 6,
      aoeTargets: 5,
      aoeRatio: 0.84,
      critBonus: 0.24,
      fxColor: 0xffb444,
      choreo: 'barrage',
    },
  },
  launcher_mortar: {
    style: 'launcher_mortar',
    label: 'ปืนครกโบราณถล่มวงกว้าง 4 เป้า',
    normalDesc: 'ยิงกระสุนระเบิดวงกว้าง 4 เป้า ดาเมจหนัก',
    moves: ['ยิงลูกปรายทองแดง', 'ยิงระเบิดควันดำ', 'ยิงปืนครกถล่มพสุธา', 'กระสุนเจาะป้อมเหล็ก', 'ปืนใหญ่หมุนระเบิดวง', 'มหาลูกไฟปืนใหญ่โบราณ'],
    comboPatterns: [
      [2, 0, 2],
      [2, 1, 5],
      [0, 2, 5],
    ],
    isRanged: true,
    rangeMinion: 2.18,
    rangeBoss: 2.58,
    comfortDist: 1.31,
    aoeTargets: 4,
    aoeRatio: 0.78,
    dmgMul: 1.14,
    spdMul: 1.06,
    critBonus: 0.1,
    bossMul: 1.1,
    fxStyle: 'launcher_mortar',
    specialAttack: {
      name: 'มหาปืนครกปูพรม 3 ลูก',
      icon: '💣',
      desc: 'ระดมยิงปืนครกหนัก 3 ลูกถล่ม 6 เป้า + ตีบอส ×1.20',
      mul: 2.65,
      hits: 3,
      aoeTargets: 6,
      aoeRatio: 0.9,
      critBonus: 0.24,
      bossMul: 1.2,
      fxColor: 0xff6830,
      choreo: 'nova',
    },
  },
  steward_mallet: {
    style: 'steward_mallet',
    label: 'ค้อนเซียนฟาดวงกว้าง 3 เป้า',
    normalDesc: 'ฟาดค้อนช่าง 3 เป้าสมดุล',
    moves: ['ฟาดค้อนขวา', 'เหวี่ยงค้อนซ้าย', 'ทุบค้อนแยกปฐพี', 'พุ่งค้อนทะลวง', 'พายุค้อนช่างเซียน', 'มหาค้อนพิทักษ์ฟ้า'],
    comboPatterns: [
      [0, 1, 2],
      [1, 3, 5],
    ],
    isRanged: false,
    rangeMinion: 1.22,
    rangeBoss: 1.62,
    comfortDist: 0.55,
    aoeTargets: 3,
    aoeRatio: 0.78,
    dmgMul: 1.1,
    spdMul: 1.0,
    critBonus: 0.1,
    fxStyle: 'hammer_thunder',
    specialAttack: {
      name: 'ค้อนเซียนพิทักษ์สำนัก',
      icon: '🔨',
      desc: 'ทุบคลื่นค้อนทอง 4 เป้า + เกราะ 4 วิ',
      mul: 2.45,
      hits: 2,
      aoeTargets: 4,
      aoeRatio: 0.86,
      critBonus: 0.2,
      shieldSec: 4,
      fxColor: 0xffd23a,
      choreo: 'cleave',
    },
  },
  hammer_earth_anvil: {
    style: 'hammer_earth_anvil',
    label: 'ค้อนทั่งหนักสะเทือน 3 เป้า',
    normalDesc: 'ทุบทั่งเหล็กหนัก 3 เป้า + ตีบอส +10%',
    moves: ['ทุบทั่งปฐพี', 'กวาดทั่งเหล็กกล้า', 'ฟาดแผ่นดินแยก', 'พุ่งทั่งกระแทก', 'พายุค้อนทั่ง', 'มหาทั่งทลายภพ'],
    comboPatterns: [
      [2, 0, 2],
      [1, 2, 5],
    ],
    isRanged: false,
    rangeMinion: 1.26,
    rangeBoss: 1.66,
    comfortDist: 0.57,
    aoeTargets: 3,
    aoeRatio: 0.8,
    dmgMul: 1.18,
    spdMul: 1.06,
    critBonus: 0.1,
    bossMul: 1.1,
    fxStyle: 'hammer_thunder',
    specialAttack: {
      name: 'มหาทั่งทลายพสุธา',
      icon: '⚒️',
      desc: 'ฟาดทั่งเหล็กหนัก 4 เป้า การันตีคริ + ตีบอส ×1.22',
      mul: 2.6,
      hits: 2,
      aoeTargets: 4,
      aoeRatio: 0.9,
      guaranteeCrit: true,
      bossMul: 1.22,
      fxColor: 0xff9838,
      choreo: 'cleave',
    },
  },
  hammer_jade_chisel: {
    style: 'hammer_jade_chisel',
    label: 'ค้อนหยกปราณฟื้นหมู่ 3 เป้า',
    normalDesc: 'ค้อนหยก 3 เป้า + ฟื้นทีม 2%',
    moves: ['ฟาดหยกพฤกษา', 'เหวี่ยงค้อนมรกต', 'ปลุกชีพจรปฐพี', 'พุ่งค้อนหยก', 'วงแหวนหยกสวรรค์', 'พรพฤกษานิรันดร์'],
    comboPatterns: [
      [0, 1, 4],
      [1, 2, 5],
    ],
    isRanged: false,
    rangeMinion: 1.24,
    rangeBoss: 1.64,
    comfortDist: 0.56,
    aoeTargets: 3,
    aoeRatio: 0.78,
    dmgMul: 1.06,
    spdMul: 0.96,
    critBonus: 0.12,
    teamHealPct: 0.02,
    fxStyle: 'hammer_thunder',
    specialAttack: {
      name: 'ค้อนหยกปลุกชีพจรสวรรค์',
      icon: '💎',
      desc: 'ซัดคลื่นหยก 4 เป้า + ฮีลทีม +15% + บัฟทีม 4 วิ',
      mul: 2.35,
      hits: 2,
      aoeTargets: 4,
      aoeRatio: 0.86,
      critBonus: 0.2,
      teamHealPct: 0.15,
      teamAtkBuffSec: 4,
      fxColor: 0x56f2a8,
      choreo: 'sanctuary',
    },
  },
  greatsword_colossus: {
    style: 'greatsword_colossus',
    label: 'ดาบยักษ์ผ่าขุนเขา ตีบอสแรง',
    normalDesc: 'ฟันหนัก 3 เป้า + ตีบอส +18% + ดาเมจพื้นฐาน 120%',
    moves: ['ผ่าขุนเขา', 'เหวี่ยงดาบทลายศึก', 'ฟาดแผ่นดินแยก', 'พุ่งเสียบยักษ์', 'พายุดาบยักษ์ 360°', 'อัสนีดาบราชันย์'],
    comboPatterns: [
      [0, 2, 4],
      [1, 2, 5],
      [0, 1, 2],
    ],
    isRanged: false,
    rangeMinion: 1.34,
    rangeBoss: 1.74,
    comfortDist: 0.6,
    aoeTargets: 3,
    aoeRatio: 0.82,
    dmgMul: 1.2,
    spdMul: 1.1,
    critBonus: 0.1,
    bossMul: 1.18,
    fxStyle: 'sword',
    specialAttack: {
      name: 'มหาดาบราชันย์ผ่าพิภพ',
      icon: '🗡️',
      desc: 'กระโดดฟาดดาบยักษ์ 4 เป้า การันตีคริ + ตีบอส ×1.30',
      mul: 2.68,
      hits: 2,
      aoeTargets: 4,
      aoeRatio: 0.92,
      guaranteeCrit: true,
      bossMul: 1.3,
      fxColor: 0xff7838,
      choreo: 'cleave',
    },
  },
  greatsword_abyss: {
    style: 'greatsword_abyss',
    label: 'ดาบอเวจีผ่ามิติ ดูดเลือด & คริแรง',
    normalDesc: 'กวาดคลื่นอเวจี 3 เป้า + ดูดเลือด 3% + ตีบอส +15%',
    moves: ['ฟาดคลื่นอเวจี', 'กวาดคมมารทมิฬ', 'ผ่ามิติอเวจี', 'ทะลวงวิญญาณ', 'พายุอเวจี 360°', 'ดาบจักรพรรดิอเวจี'],
    comboPatterns: [
      [0, 2, 4],
      [1, 4, 5],
    ],
    isRanged: false,
    rangeMinion: 1.38,
    rangeBoss: 1.78,
    comfortDist: 0.62,
    aoeTargets: 3,
    aoeRatio: 0.82,
    dmgMul: 1.16,
    spdMul: 1.06,
    critBonus: 0.14,
    bossMul: 1.15,
    selfHealPct: 0.03,
    fxStyle: 'sword',
    specialAttack: {
      name: 'อเวจีคลั่งทลายวิญญาณ',
      icon: '⚔️',
      desc: 'หมุนฟันคลื่นอเวจี 5 เป้า + ดูดเลือด +22% + ตีบอส ×1.22',
      mul: 2.55,
      hits: 3,
      aoeTargets: 5,
      aoeRatio: 0.9,
      guaranteeCrit: true,
      bossMul: 1.22,
      selfHealPct: 0.22,
      fxColor: 0xc858ff,
      choreo: 'cyclone',
    },
  },
  spear_azure: {
    style: 'spear_azure',
    label: 'ทวนมังกรครามทะลวงแนวหน้า',
    normalDesc: 'แทงรัวระยะไกล 3 เป้า + ตีบอส +12% + คริ +14%',
    moves: ['แทงมังกรคราม', 'ควงทวนวายุ', 'แทงทะลวงขุนพล', 'ร้อยทวนสายลม', 'พายุทวนแปดทิศ', 'มังกรครามผ่าเมฆา'],
    comboPatterns: [
      [0, 3, 2],
      [0, 1, 4],
      [3, 0, 5],
    ],
    isRanged: false,
    rangeMinion: 1.48,
    rangeBoss: 1.88,
    comfortDist: 0.67,
    aoeTargets: 3,
    aoeRatio: 0.82,
    dmgMul: 1.12,
    spdMul: 0.96,
    critBonus: 0.14,
    bossMul: 1.12,
    fxStyle: 'trident_abyss',
    specialAttack: {
      name: 'ทวนมังกรครามทะลวงฟ้า',
      icon: '🔱',
      desc: 'พุ่งควงทวนแทงทะลุ 5 เป้า การันตีคริ + ตีบอส ×1.22',
      mul: 2.55,
      hits: 4,
      aoeTargets: 5,
      aoeRatio: 0.88,
      guaranteeCrit: true,
      bossMul: 1.22,
      fxColor: 0x38c8ff,
      choreo: 'pierce',
    },
  },
  cannon_repeater: {
    style: 'cannon_repeater',
    label: 'ปืนกลรางคู่กราดยิงปราณดารา',
    normalDesc: 'ยิงรางพลังงานคู่ไว 3 เป้า + คริ +14%',
    moves: ['ยิงคู่รางปราณ', 'รัวสายฟ้าต่อเนื่อง', 'ระดมยิงรางดารา', 'ลำแสงเจาะเกราะคู่', 'กราดยิงพายุราง', 'มหาลำแสงปืนรางสวรรค์'],
    comboPatterns: [
      [0, 1, 0, 3],
      [1, 0, 4],
      [0, 3, 5],
    ],
    isRanged: true,
    rangeMinion: 2.34,
    rangeBoss: 2.74,
    comfortDist: 1.4,
    aoeTargets: 3,
    aoeRatio: 0.8,
    dmgMul: 1.04,
    spdMul: 0.82,
    critBonus: 0.14,
    bossMul: 1.08,
    fxStyle: 'bow',
    specialAttack: {
      name: 'ปืนกลรางคู่ระดมยิง 6 นัด',
      icon: '🔫',
      desc: 'กราดยิงลำแสงคู่ 6 นัดใส่ 5 เป้า การันตีคริ + ตีบอส ×1.18',
      mul: 2.48,
      hits: 6,
      aoeTargets: 5,
      aoeRatio: 0.88,
      guaranteeCrit: true,
      bossMul: 1.18,
      fxColor: 0x4ad0ff,
      choreo: 'barrage',
    },
  },
  whisk_daoist: {
    style: 'whisk_daoist',
    label: 'แส้ปัดเต๋าซัดยันต์ & คุ้มกายทีม',
    normalDesc: 'สะบัดแส้ปัด 3 เป้า + ฟื้นทีม 2.5% + เกราะ',
    moves: ['สะบัดยันต์ไท่จี๋', 'คลื่นปราณสุริยัน', 'พายุยันต์คุ้มฟ้า', 'ฟาดสายฟ้าปราบมาร', 'วงแหวนเต๋านิรันดร์', 'มหาพรนักพรตสวรรค์'],
    comboPatterns: [
      [0, 1, 4],
      [1, 2, 5],
      [0, 3, 4],
    ],
    isRanged: true,
    rangeMinion: 1.84,
    rangeBoss: 2.24,
    comfortDist: 1.1,
    aoeTargets: 3,
    aoeRatio: 0.82,
    dmgMul: 1.02,
    spdMul: 0.94,
    critBonus: 0.12,
    teamHealPct: 0.025,
    fxStyle: 'wand_arcane',
    specialAttack: {
      name: 'แส้ปัดไท่จี๋สยบมาร',
      icon: '🪷',
      desc: 'ฟาดคลื่นไท่จี๋ 5 เป้า + ฮีลทีม +18% + เกราะ 5 วิ + บัฟทีม 4 วิ',
      mul: 2.38,
      hits: 3,
      aoeTargets: 5,
      aoeRatio: 0.9,
      critBonus: 0.22,
      teamHealPct: 0.18,
      shieldSec: 5,
      teamAtkBuffSec: 4,
      fxColor: 0xb682ff,
      choreo: 'sanctuary',
    },
  },
  claw_tiger: {
    style: 'claw_tiger',
    label: 'กรงเล็บพยัคฆ์ขย้ำไว & ดูดเลือด',
    normalDesc: 'ขย้ำกรงเล็บไว 2 เป้า + ดูดเลือด 3.5% + คริ +16%',
    moves: ['ตบกรงเล็บขวา', 'ขย้ำซ้ายขวา', 'ขย้ำพยัคฆ์คำราม', 'พุ่งทะลวงห้าเล็บ', 'พายุกรงเล็บพยัคฆ์', 'เทพพยัคฆ์พิฆาต'],
    comboPatterns: [
      [0, 1, 3],
      [1, 0, 2],
      [0, 3, 4],
    ],
    isRanged: false,
    rangeMinion: 0.9,
    rangeBoss: 1.3,
    comfortDist: 0.42,
    aoeTargets: 2,
    aoeRatio: 0.8,
    dmgMul: 1.05,
    spdMul: 0.84,
    critBonus: 0.16,
    selfHealPct: 0.035,
    fxStyle: 'sword',
    specialAttack: {
      name: 'ห้ากรงเล็บเทพพยัคฆ์ขย้ำ',
      icon: '🐯',
      desc: 'ขย้ำรัว 5 จังหวะใส่ 4 เป้า การันตีคริ + ดูดเลือด +24%',
      mul: 2.45,
      hits: 5,
      aoeTargets: 4,
      aoeRatio: 0.88,
      guaranteeCrit: true,
      selfHealPct: 0.24,
      fxColor: 0xffa040,
      choreo: 'flurry',
    },
  },
  fist_titan: {
    style: 'fist_titan',
    label: 'หมัดยักษ์มรกตทุบปฐพี',
    normalDesc: 'ทุบหมัดคลื่นมรกต 3 เป้า + เกราะคุ้มตัว + ตีบอสแรง',
    moves: ['ทุบหมัดมรกตขวา', 'กระแทกหมัดยักษ์ซ้าย', 'ทุบพื้นสะท้านภพ', 'พุ่งชนปฐพีทลาย', 'ตบคลื่นอสูร360°', 'คำรามยักษ์ทุบฟ้า'],
    comboPatterns: [
      [0, 1, 2],
      [3, 0, 2],
      [1, 4, 5],
    ],
    isRanged: false,
    rangeMinion: 1.06,
    rangeBoss: 1.46,
    comfortDist: 0.48,
    aoeTargets: 3,
    aoeRatio: 0.84,
    dmgMul: 1.12,
    spdMul: 0.98,
    critBonus: 0.1,
    bossMul: 1.1,
    fxStyle: 'hammer_thunder',
    specialAttack: {
      name: 'ตบคลื่นอสูรมรกต',
      icon: '💚',
      desc: 'กระแทกคลื่นปฐพี 4 เป้า การันตีคริ + ฟื้น HP 14% + เกราะ 4 วิ',
      mul: 2.55,
      hits: 2,
      aoeTargets: 4,
      aoeRatio: 0.9,
      guaranteeCrit: true,
      bossMul: 1.18,
      selfHealPct: 0.14,
      shieldSec: 4,
      fxColor: 0x34e86a,
      choreo: 'cleave',
    },
  },
  fist_jade_crag: {
    style: 'fist_jade_crag',
    label: 'หมัดคู่ผลึกภูผาอึด & ทุบกว้าง',
    normalDesc: 'ทุบหมัดผลึกหยกคู่ 3 เป้า + เกราะหนามั่นคง + ตีบอส +12%',
    moves: ['ทุบผลึกศิลาขวา', 'กระแทกภูผาหยกซ้าย', 'ปักหนามผลึกทลายพื้น', 'พุ่งชนกำแพงหิน', 'คลื่นแผ่นดินไหวผลึก', 'พสุธาผลึกพิโรธ'],
    comboPatterns: [
      [0, 1, 2],
      [3, 1, 4],
      [0, 2, 5],
    ],
    isRanged: false,
    rangeMinion: 1.08,
    rangeBoss: 1.48,
    comfortDist: 0.48,
    aoeTargets: 3,
    aoeRatio: 0.88,
    dmgMul: 1.14,
    spdMul: 1.0,
    critBonus: 0.08,
    bossMul: 1.12,
    fxStyle: 'hammer_thunder',
    specialAttack: {
      name: 'ภูผาผลึกมรกตถล่ม',
      icon: '🪨',
      desc: 'กระแทกพื้นระเบิดผลึก 4 เป้า การันตีคริ + ฟื้น HP 16% + เกราะ 5 วิ',
      mul: 2.55,
      hits: 2,
      aoeTargets: 4,
      aoeRatio: 0.92,
      guaranteeCrit: true,
      bossMul: 1.16,
      selfHealPct: 0.16,
      shieldSec: 5,
      fxColor: 0x52ff96,
      choreo: 'cleave',
    },
  },
  gauntlet_gamma: {
    style: 'gauntlet_gamma',
    label: 'เกราะแขนรังสีคู่รัวไว & ระเบิดคลื่น',
    normalDesc: 'ซัดหมัดรังสีมรกตคู่ไวขึ้น 3 เป้า + คริ +14% + ลำแสงปิดคอมโบ',
    moves: ['ชกรังสีขวา', 'ซัดคลื่นแกมมาซ้าย', 'ยิงฝ่ามือรังสีมรกต', 'พุ่งเจาะเกราะแกมมา', 'ระเบิดวงแหวนพลาสมา', 'มหาลำแสงปราณมรกต'],
    comboPatterns: [
      [0, 1, 3],
      [1, 0, 2],
      [3, 4, 5],
    ],
    isRanged: false,
    rangeMinion: 1.16,
    rangeBoss: 1.56,
    comfortDist: 0.5,
    aoeTargets: 3,
    aoeRatio: 0.86,
    dmgMul: 1.12,
    spdMul: 0.9,
    critBonus: 0.14,
    bossMul: 1.14,
    fxStyle: 'hammer_thunder',
    specialAttack: {
      name: 'คลื่นรังสีมรกตผ่าจักรวาล',
      icon: '💥',
      desc: 'รัวหมัดและคลื่นรังสี 3 จังหวะใส่ 4 เป้า การันตีคริ + ตีบอส ×1.20',
      mul: 2.65,
      hits: 3,
      aoeTargets: 4,
      aoeRatio: 0.9,
      guaranteeCrit: true,
      bossMul: 1.2,
      shieldSec: 3,
      fxColor: 0x30ff82,
      choreo: 'flurry',
    },
  },
  knuckle_dragon_titan: {
    style: 'knuckle_dragon_titan',
    label: 'มหาหมัดคู่มังกรหยกคริแรง & ดูดเลือด',
    normalDesc: 'ซัดหมัดมังกรหยกคู่ 4 เป้า + คริ +16% + ดูดเลือด 3% + ตีบอส +16%',
    moves: ['เขี้ยวมังกรขวา', 'ตบอุ้งมังกรซ้าย', 'มังกรหยกคำรามทุบฟ้า', 'พุ่งทะยานราชันยักษ์', 'วงแหวนมังกร360°', 'มหาเทพมังกรพิฆาต'],
    comboPatterns: [
      [0, 1, 2],
      [3, 0, 4],
      [1, 2, 5],
    ],
    isRanged: false,
    rangeMinion: 1.14,
    rangeBoss: 1.54,
    comfortDist: 0.48,
    aoeTargets: 4,
    aoeRatio: 0.88,
    dmgMul: 1.18,
    spdMul: 0.92,
    critBonus: 0.16,
    bossMul: 1.16,
    selfHealPct: 0.03,
    fxStyle: 'hammer_thunder',
    specialAttack: {
      name: 'มหาหมัดราชันมังกรสวรรค์',
      icon: '👑',
      desc: 'กระหน่ำหมัดมังกรทอง 3 จังหวะใส่ 5 เป้า การันตีคริ + ฟื้น HP 18% + เกราะ 4 วิ',
      mul: 2.8,
      hits: 3,
      aoeTargets: 5,
      aoeRatio: 0.92,
      guaranteeCrit: true,
      bossMul: 1.22,
      selfHealPct: 0.18,
      shieldSec: 4,
      fxColor: 0x70ffaa,
      choreo: 'cleave',
    },
  },
  hammer_monolith: {
    style: 'hammer_monolith',
    label: 'ค้อนเสามรกตทุบคลื่นปฐพีวงกว้าง',
    normalDesc: 'ฟาดค้อนศิลาหลักฟ้า 4 เป้า (ดาเมจ ×1.22) + คลื่นแผ่นดินไหว',
    moves: ['เหวี่ยงเสาหยกขวา', 'ฟาดศิลาทวนลม', 'ทุบเสาทลายปฐพี', 'กระทุ้งหลักฟ้าทะลวง', 'พายุค้อนศิลา360°', 'ทัณฑ์เสามรกตสวรรค์'],
    comboPatterns: [
      [0, 1, 2],
      [3, 2, 4],
      [1, 4, 5],
    ],
    isRanged: false,
    rangeMinion: 1.28,
    rangeBoss: 1.68,
    comfortDist: 0.58,
    aoeTargets: 4,
    aoeRatio: 0.88,
    dmgMul: 1.22,
    spdMul: 1.08,
    critBonus: 0.1,
    bossMul: 1.14,
    fxStyle: 'hammer_thunder',
    specialAttack: {
      name: 'เสามรกตทลายฟ้าดิน',
      icon: '🔨',
      desc: 'ทุบคลื่นธรณี 2 ชั้นใส่ 5 เป้า การันตีคริ + ฟื้น HP 12% + เกราะ 5 วิ',
      mul: 2.75,
      hits: 2,
      aoeTargets: 5,
      aoeRatio: 0.94,
      guaranteeCrit: true,
      bossMul: 1.2,
      selfHealPct: 0.12,
      shieldSec: 5,
      fxColor: 0x38ff88,
      choreo: 'cleave',
    },
  },
  axe_colossus_jade: {
    style: 'axe_colossus_jade',
    label: 'ขวานยักษ์คมมรกตผ่าบอสสุดโหด',
    normalDesc: 'สับขวานคู่จันทร์เสี้ยว 4 เป้า (ดาเมจ ×1.26) + คริ +14% + ตีบอส +18%',
    moves: ['สับจันทร์เสี้ยวขวา', 'กวาดคมมรกตซ้าย', 'ผ่าปฐพีแยกฟ้า', 'พุ่งเสียบยอดหอก', 'พายุขวานเทพ360°', 'มหาขวานทลายภพ'],
    comboPatterns: [
      [0, 1, 2],
      [0, 2, 4],
      [3, 1, 5],
    ],
    isRanged: false,
    rangeMinion: 1.32,
    rangeBoss: 1.72,
    comfortDist: 0.6,
    aoeTargets: 4,
    aoeRatio: 0.86,
    dmgMul: 1.26,
    spdMul: 1.06,
    critBonus: 0.14,
    bossMul: 1.18,
    fxStyle: 'hammer_thunder',
    specialAttack: {
      name: 'คมขวานเทพยักษ์ผ่าสุริยัน',
      icon: '🪓',
      desc: 'ฟันผ่าคลื่นมรกตคู่ 5 เป้า การันตีคริ + ตีบอส ×1.26',
      mul: 2.9,
      hits: 2,
      aoeTargets: 5,
      aoeRatio: 0.95,
      guaranteeCrit: true,
      bossMul: 1.26,
      fxColor: 0x52ff98,
      choreo: 'cleave',
    },
  },
  dagger_shadow: {
    style: 'dagger_shadow',
    label: 'กริชเงาจันทราสังหารไวสุดขีด',
    normalDesc: 'ฟันกริชรัวไวมาก + คริ +22% สังหารเป้าเดี่ยวจัดหนัก',
    moves: ['แทงกริชเงา', 'ฟันกากบาทเงา', 'ผ่าเงาจันทรา', 'หายตัวแทงหลัง', 'พายุกริชจันทรา', 'เขี้ยวเงาสังหาร'],
    comboPatterns: [
      [0, 3, 1],
      [1, 0, 4],
      [3, 1, 5],
    ],
    isRanged: false,
    rangeMinion: 0.96,
    rangeBoss: 1.36,
    comfortDist: 0.44,
    aoeTargets: 2,
    aoeRatio: 0.76,
    dmgMul: 1.04,
    spdMul: 0.78,
    critBonus: 0.22,
    bossMul: 1.12,
    fxStyle: 'sword',
    specialAttack: {
      name: 'กริชเงาจันทรา 6 สังหาร',
      icon: '🗡️',
      desc: 'พุ่งเชือดเงา 6 ครั้งซ้อน การันตีคริ + ตีบอส ×1.20',
      mul: 2.52,
      hits: 6,
      aoeTargets: 4,
      aoeRatio: 0.86,
      guaranteeCrit: true,
      bossMul: 1.2,
      fxColor: 0xc864ff,
      choreo: 'flurry',
    },
  },
};

export const STEWARD_TOOL_DEF: WeaponDef = WEAPON_CATALOG[5][0];

export function getDefaultWeaponStyle(ln: number): string {
  if (ln >= 0 && ln < LN.length) return LN[ln].defaultStyle;
  return 'sword_classic';
}

export function getGearWeaponCategory(item: Pick<GearItem, 'style' | 'ln' | 'category'>): WeaponCategory {
  if (item.style) {
    return getWeaponStyleCategory(item.style, item.ln);
  }
  if (item.category && WEAPON_CATEGORY_META[item.category]) {
    return item.category;
  }
  return getWeaponStyleCategory(item.style, item.ln);
}

export function getDiscipleWeaponCategory(d?: DiscipleData | null): WeaponCategory {
  const w = d?.eq?.weapon;
  if (w) return getGearWeaponCategory(w);
  return getWeaponStyleCategory(getDefaultWeaponStyle(d?.ln ?? -1), d?.ln);
}

export const LINEAGE_BASE_RANGE: Record<number, number> = {
  [-1]: 1.05,
  0: 1.12,
  1: 1.04,
  2: 2.15,
  3: 1.66,
  4: 2.48,
  5: 1.92,
  6: 1.34,
  7: 1.48,
  8: 2.34,
  9: 1.84,
  10: 0.9,
  11: 0.96,
  12: 1.06,
};

export type AttackRangeSource = 'weapon' | 'lineage';

export interface DiscipleAttackRangeInfo {
  source: AttackRangeSource;
  sourceLabel: string;
  sourceName: string;
  effectiveRange: number;
  chargedRange: number;
  bossBonus: number;
  comfortDist: number;
  isRanged: boolean;
  tierLabel: string;
  tierKey: 'close' | 'melee' | 'mid' | 'long';
}

function getBaseWeaponProfileByStyle(style: string | undefined, ln: number): WeaponCombatProfile {
  if (style && WEAPON_COMBAT_PROFILES[style]) {
    return WEAPON_COMBAT_PROFILES[style];
  }
  const defStyle = getDefaultWeaponStyle(ln);
  return WEAPON_COMBAT_PROFILES[defStyle] || WEAPON_COMBAT_PROFILES.sword_classic;
}

export function getDiscipleAttackRange(
  d?: DiscipleData | null,
  _skins?: SectSkinState | null
): DiscipleAttackRangeInfo {
  const ln = d?.ln ?? -1;
  const defaultStyle = getDefaultWeaponStyle(ln);
  const defaultProf = getBaseWeaponProfileByStyle(defaultStyle, ln);

  const source: AttackRangeSource = 'lineage';
  const sourceLabel = 'ตามสาย';
  const sourceName = ln >= 0 && LN[ln] ? LN[ln].n : 'ศิษย์ฝึกหัด';
  let effectiveRange = LINEAGE_BASE_RANGE[ln] ?? 1.4;
  const isRanged = defaultProf.isRanged;

  effectiveRange = Number(Math.max(0.84, Math.min(2.6, effectiveRange)).toFixed(2));
  const bossBonus = 0.4;
  const chargedRange = Number(Math.min(2.85, effectiveRange + (isRanged ? 0.25 : 0.3)).toFixed(2));
  const comfortDist = Number(
    (isRanged
      ? Math.max(0.86, Math.min(1.52, effectiveRange * 0.6))
      : Math.max(0.42, Math.min(0.76, effectiveRange * 0.45))
    ).toFixed(2)
  );

  let tierKey: DiscipleAttackRangeInfo['tierKey'] = 'melee';
  let tierLabel = 'ระยะประชิด';
  if (effectiveRange < 1.08) {
    tierKey = 'close';
    tierLabel = 'ประชิดตัว';
  } else if (effectiveRange < 1.54) {
    tierKey = 'melee';
    tierLabel = 'ระยะประชิด';
  } else if (effectiveRange < 2.05) {
    tierKey = 'mid';
    tierLabel = 'ระยะกลาง';
  } else {
    tierKey = 'long';
    tierLabel = 'ระยะไกล';
  }

  return {
    source,
    sourceLabel,
    sourceName,
    effectiveRange,
    chargedRange,
    bossBonus,
    comfortDist,
    isRanged,
    tierLabel,
    tierKey,
  };
}

export function getWeaponCombatProfile(
  d?: DiscipleData | null,
  skins?: SectSkinState | null
): WeaponCombatProfile {
  const ln = d?.ln ?? -1;
  const weapon = d?.eq?.weapon;
  const base = getBaseWeaponProfileByStyle(weapon?.style, ln);
  const rInfo = getDiscipleAttackRange(d, skins);
  const wLv = Math.max(1, weapon?.lv || 1);
  const wRar = Math.max(0, Math.min(3, weapon?.rarity ?? 0)) as 0 | 1 | 2 | 3;
  const rarDmgBonus = [0, 0.06, 0.14, 0.24][wRar];
  const lvDmgBonus = Math.min(0.45, Math.max(0, wLv - 1) * 0.015);
  const combatMul = 1 + rarDmgBonus + lvDmgBonus;
  const rarCritAdd = [0, 0.02, 0.05, 0.08][wRar];
  const lvCritAdd = Math.min(0.08, Math.floor((wLv - 1) / 4) * 0.01);

  const scaledDmgMul = Number((base.dmgMul * combatMul).toFixed(2));
  const scaledCritBonus = Number((base.critBonus + rarCritAdd + lvCritAdd).toFixed(2));
  const scaledBossMul =
    base.bossMul != null ? Number((base.bossMul + rarDmgBonus * 0.25).toFixed(2)) : undefined;

  const sp = base.specialAttack;
  const scaledSpMul = Number(
    (sp.mul * (1 + rarDmgBonus * 0.85 + lvDmgBonus * 0.8)).toFixed(2)
  );
  const scaledSpCritBonus =
    sp.critBonus != null ? Number((sp.critBonus + rarCritAdd).toFixed(2)) : undefined;
  const scaledSpBossMul =
    sp.bossMul != null ? Number((sp.bossMul + rarDmgBonus * 0.3).toFixed(2)) : undefined;

  const normalParts: string[] = [
    `${rInfo.isRanged ? 'ระยะไกล' : 'ประชิด'} ${base.aoeTargets} เป้า`,
    `แรง ×${scaledDmgMul.toFixed(2)}`,
    `คริ +${Math.round(scaledCritBonus * 100)}%`,
  ];
  if (scaledBossMul && scaledBossMul > 1) {
    normalParts.push(`บอส ×${scaledBossMul.toFixed(2)}`);
  }
  if (base.teamHealPct && base.teamHealPct > 0) {
    normalParts.push(`ฮีลทีม +${(base.teamHealPct * 100).toFixed(1)}%`);
  } else if (base.selfHealPct && base.selfHealPct > 0) {
    normalParts.push(`ดูดเลือด +${(base.selfHealPct * 100).toFixed(1)}%`);
  }

  const spParts: string[] = [
    `${sp.hits && sp.hits > 1 ? `โจมตี ${sp.hits} ครั้ง ` : ''}${sp.aoeTargets ?? base.aoeTargets} เป้า`,
    `แรง ×${scaledSpMul.toFixed(2)}`,
  ];
  if (sp.guaranteeCrit) {
    spParts.push('การันตีคริ');
  } else if (scaledSpCritBonus && scaledSpCritBonus > 0) {
    spParts.push(`คริ +${Math.round(scaledSpCritBonus * 100)}%`);
  }
  if (scaledSpBossMul && scaledSpBossMul > 1) {
    spParts.push(`บอส ×${scaledSpBossMul.toFixed(2)}`);
  }
  if (sp.teamHealPct && sp.teamHealPct > 0) {
    spParts.push(`ฮีลทีม +${Math.round(sp.teamHealPct * 100)}%`);
  }
  if (sp.selfHealPct && sp.selfHealPct > 0) {
    spParts.push(`ฟื้นHP +${Math.round(sp.selfHealPct * 100)}%`);
  }
  if (sp.shieldSec && sp.shieldSec > 0) {
    spParts.push(`เกราะ ${sp.shieldSec} วิ`);
  }
  if (sp.teamAtkBuffSec && sp.teamAtkBuffSec > 0) {
    spParts.push(`บัฟทีม ${sp.teamAtkBuffSec} วิ`);
  }

  return {
    ...base,
    normalDesc: normalParts.join(' · '),
    isRanged: rInfo.isRanged,
    rangeMinion: rInfo.effectiveRange,
    rangeBoss: Number((rInfo.effectiveRange + rInfo.bossBonus).toFixed(2)),
    comfortDist: rInfo.comfortDist,
    dmgMul: scaledDmgMul,
    critBonus: scaledCritBonus,
    bossMul: scaledBossMul,
    specialAttack: {
      ...sp,
      desc: spParts.join(' · '),
      mul: scaledSpMul,
      critBonus: scaledSpCritBonus,
      bossMul: scaledSpBossMul,
    },
  };
}

export function getWeaponChargeThreshold(ln: number, _category?: WeaponCategory): number {
  const base = LINEAGE_CHARGE_STACKS[ln] ?? 5;
  return Math.max(3, Math.min(7, base));
}

export function pickWeaponCombo(d?: DiscipleData | null): number[] {
  const prof = getWeaponCombatProfile(d);
  const pool = prof.comboPatterns;
  if (pool && pool.length > 0) {
    return pool[(Math.random() * pool.length) | 0];
  }
  return [0, 1, 2];
}

export function getWeaponDef(style?: string): WeaponDef | undefined {
  if (!style) return undefined;
  return WEAPON_BY_STYLE[style] || LEGACY_ARTISAN_DEFS[style];
}

export function getDefaultWeaponAnimGroup(ln: number): WeaponAnimGroup {
  const def = getWeaponDef(getDefaultWeaponStyle(ln));
  return def?.animGroup ?? 'sword';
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
  return w.style ? getWeaponDef(w.style)?.fxColor : undefined;
}

function pickWeightedWeaponDef(pool: WeaponDef[]): WeaponDef {
  if (pool.length <= 1) return pool[0];
  let totalW = 0;
  for (const def of pool) {
    totalW += Math.max(0.05, def.weight ?? 1);
  }
  let roll = Math.random() * totalW;
  for (const def of pool) {
    roll -= Math.max(0.05, def.weight ?? 1);
    if (roll <= 0) return def;
  }
  return pool[pool.length - 1];
}

function pickWeaponDef(ln: number): WeaponDef {
  const allowedStyles = LINEAGE_ALLOWED_WEAPON_STYLES[ln];
  if (allowedStyles && allowedStyles.length > 0) {
    const allowedDefs = allowedStyles
      .map((style) => WEAPON_BY_STYLE[style])
      .filter((def): def is WeaponDef => Boolean(def));
    if (allowedDefs.length > 0) {
      return pickWeightedWeaponDef(allowedDefs);
    }
  }
  const pool = WEAPON_CATALOG[ln] || WEAPON_CATALOG[0];
  return pickWeightedWeaponDef(pool);
}

// Personal armor/accessory templates (tailored per disciple's lineage & upgradable with monster materials)
export const UNIVERSAL_TEMPLATES: Record<
  Exclude<GearSlot, 'weapon'>,
  { names: string[]; icon: string; weights: number[] }
> = {
  helm: {
    names: ['ผ้าโพกศีรษะฝึกยุทธ', 'มงกุฎหยกศิษย์เอก', 'หมวกเกราะมังกรเมฆ', 'ปิ่นเซียนประกายดารา'],
    icon: '🪖',
    weights: [20, 2, 3, 1, 3],
  },
  armor: {
    names: ['เสื้อคลุมผ้าป่าน', 'เกราะหนังอสูร', 'อาภรณ์ไหมทอง', 'เกราะเซียนอมตะ'],
    icon: '🦺',
    weights: [36, 1, 4, 0, 3],
  },
  boots: {
    names: ['รองเท้าฟางเดินเมฆ', 'รองเท้าบูทสายลม', 'รองเท้าเหยียบเมฆา', 'รองเท้าเซียนไร้เงา'],
    icon: '🥾',
    weights: [10, 2, 1, 6, 2],
  },
  bracelet: {
    names: ['กำไลไม้กฤษณา', 'กำไลหยกจิตปราณ', 'กำไลผนึกวิญญาณ', 'กำไลเซียนฟ้าดิน'],
    icon: '📿',
    weights: [14, 4, 2, 2, 8],
  },
};

export const LINEAGE_ARMOR_BIAS: Record<number, number[]> = {
  [-1]: [1.0, 1.0, 1.0, 1.0, 1.0],
  0: [0.95, 1.2, 0.85, 1.15, 0.85], // สายกระบี่: ATK + ว่องไว
  1: [1.2, 0.85, 1.2, 0.85, 0.8], // สายกายา: HP + DEF
  2: [0.95, 1.15, 0.85, 1.0, 1.2], // สายธาตุ: ปราณ + ATK
  3: [1.1, 0.85, 1.05, 0.95, 1.2], // สายโอสถ: HP + ปราณ + DEF
  4: [1.0, 0.95, 1.15, 0.95, 1.2], // สายค่ายกล: ปราณ + DEF
  5: [1.05, 0.95, 1.05, 1.05, 1.1], // สายช่าง: HP + ปราณ + DEF + ว่องไว
  6: [1.15, 1.25, 1.0, 0.8, 0.8], // สายดาบยักษ์: HP + ATK
  7: [1.05, 1.15, 1.0, 1.05, 0.9], // สายทวน: ATK + ว่องไว + HP
  8: [0.95, 1.1, 0.9, 1.05, 1.2], // สายปืนกล: ปราณ + ATK + ว่องไว
  9: [1.05, 0.95, 1.0, 0.95, 1.2], // สายนักพรต: ปราณ + HP
  10: [1.1, 1.15, 1.0, 1.15, 0.85], // สายหมัดปราณ: HP + ATK + ว่องไว
  11: [0.9, 1.25, 0.8, 1.25, 0.85], // สายเงา: ATK + ว่องไว
  12: [1.3, 1.15, 1.15, 0.85, 0.7], // สายยักษ์มรกต: HP + ATK + DEF
};

export const FORGE_RARITY_RATES = {
  normal: [0.35, 0.45, 0.16, 0.04] as const,
  premium: [0, 0.32, 0.48, 0.2] as const,
};

let seq = 1;
const uid = () => `g_${Date.now().toString(36)}_${(seq++).toString(36)}_${Math.floor(Math.random() * 9999)}`;

const LEGACY_ELEMENT_SUFFIX_RE = /·(?:อัคคี|ศิลา|วายุ|วารี|สุวรรณ)$/;

export function sanitizeLegacyGearElement(item: GearItem | null | undefined, ownerLn?: number): boolean {
  if (!item) return false;
  const raw = item as GearItem & { element?: unknown };
  const hadElement = 'element' in raw && raw.element !== undefined;
  const hadSuffix = typeof item.name === 'string' && LEGACY_ELEMENT_SUFFIX_RE.test(item.name);
  if (!hadElement && !hadSuffix) return false;
  if (hadElement) {
    delete raw.element;
  }
  if (hadSuffix) {
    item.name = item.name.replace(LEGACY_ELEMENT_SUFFIX_RE, '');
  }
  if (!item.sealed) {
    item.stats = computeGearStats({
      slot: item.slot,
      lv: item.lv || 1,
      rarity: item.rarity,
      ln: item.ln != null && item.ln >= 0 ? item.ln : ownerLn,
      style: item.style,
    });
  }
  return true;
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

export const UNIFORM_WEAPON_WEIGHTS = [8, 10, 3, 4, 5] as const;

export const WEAPON_STYLE_POWER_MUL: Record<string, number> = {
  // Lineage 0: Swordmasters
  sword_classic: 1.0,
  sword_frost: 1.05,
  lightsaber_jade: 1.1,
  katana_crimson: 1.15,
  sword_lotus_twin: 1.2,
  // Lineage 1: Vanguard
  shield_xianxia: 1.0,
  shield_captain: 1.06,
  gauntlet_iron: 1.11,
  hammer_thor: 1.16,
  axe_titan: 1.21,
  // Lineage 2: Elementalist
  staff_lotus: 1.0,
  wand_elder: 1.06,
  fan_phoenix: 1.11,
  scepter_loki: 1.16,
  trident_abyss: 1.21,
  // Lineage 3: Alchemist
  gourd_jade: 1.0,
  wand_life: 1.05,
  censer_lotus: 1.1,
  bell_spirit: 1.15,
  scroll_alchemy: 1.2,
  // Lineage 4: Tactician
  bow_runic: 1.0,
  crossbow_dragon: 1.07,
  compass_bagua: 1.13,
  chakram_star: 1.19,
  // Lineage 5: Artisan
  launcher_rust: 1.0,
  bot_clockwork: 1.06,
  bot_scrap: 1.11,
  launcher_gatling: 1.16,
  launcher_mortar: 1.22,
  // Lineage 6: Greatsword
  greatsword_colossus: 1.08,
  greatsword_dragon: 1.15,
  greatsword_abyss: 1.22,
  hammer_earth_anvil: 1.25,
  // Lineage 7: Spear
  spear_azure: 1.06,
  halberd_sky: 1.17,
  // Lineage 8: Gunner
  cannon_repeater: 1.09,
  gauntlet_nano: 1.23,
  // Lineage 9: Daoist
  whisk_daoist: 1.07,
  // Lineage 10: Brawler
  claw_tiger: 1.08,
  // Lineage 11: Shadow
  dagger_shadow: 1.12,
  // Lineage 12: Jade Titan
  fist_titan: 1.07,
  fist_jade_crag: 1.12,
  gauntlet_gamma: 1.17,
  hammer_monolith: 1.22,
  axe_colossus_jade: 1.26,
  knuckle_dragon_titan: 1.3,
  // Legacy
  steward_mallet: 1.03,
  hammer_jade_chisel: 1.12,
};

export function getWeaponStylePowerMul(style?: string, ln?: number): number {
  if (ln === -1) return 0.9;
  if (style && WEAPON_STYLE_POWER_MUL[style] != null) {
    return WEAPON_STYLE_POWER_MUL[style];
  }
  const def = style ? getWeaponDef(style) : undefined;
  if (def?.weight != null) {
    return Number(Math.max(0.95, Math.min(1.28, 1.36 - def.weight * 0.3)).toFixed(2));
  }
  return 1.0;
}

export function computeGearStats(opts: {
  slot: GearSlot;
  lv: number;
  rarity: 0 | 1 | 2 | 3;
  ln?: number;
  style?: string;
}): number[] {
  const lv = Math.max(1, opts.lv || 1);
  const rarityMul = [1.0, 1.32, 1.72, 2.25][opts.rarity];
  const lvMul = 1 + (lv - 1) * 0.16 + Math.pow(Math.max(0, lv - 1), 1.3) * 0.03;
  const scale = rarityMul * lvMul;

  if (opts.slot === 'weapon') {
    const resolvedStyle =
      opts.style || (opts.ln != null && opts.ln >= 0 ? getDefaultWeaponStyle(opts.ln) : undefined);
    const wDef = getWeaponDef(resolvedStyle);
    const weights = wDef?.weights ?? UNIFORM_WEAPON_WEIGHTS;
    const powerMul = getWeaponStylePowerMul(wDef?.style ?? resolvedStyle, opts.ln);
    return weights.map((w) => Math.max(w > 0 ? 1 : 0, Math.round(w * powerMul * scale)));
  }

  const tpl = UNIVERSAL_TEMPLATES[opts.slot];
  const bias = LINEAGE_ARMOR_BIAS[opts.ln ?? -1] || LINEAGE_ARMOR_BIAS[-1];
  return tpl.weights.map((w, idx) => Math.round(w * (bias[idx] ?? 1) * scale));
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
    const wLn = ln >= 0 && ln < TOTAL_LINEAGE_COUNT ? ln : -1;
    const cat = getWeaponStyleCategory(style, wLn);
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
      category: cat,
      lv,
      stats,
      icon: wDef.icon,
      style,
      fxColor: wDef.fxColor,
      personal: true,
    };
  }

  const tpl = UNIVERSAL_TEMPLATES[slot];
  const stats = computeGearStats({
    slot,
    lv,
    rarity,
    ln,
  });
  return {
    id: uid(),
    slot,
    name: tpl.names[rarity],
    rarity,
    ln: -1,
    lv,
    stats,
    icon: tpl.icon,
    personal: true,
  };
}

export function ensureDiscipleGear(d: DiscipleData, inv?: GearItem[]): boolean {
  let changed = false;
  d.eq = d.eq || {};
  for (const slot of GEAR_SLOTS) {
    const cur = d.eq[slot];
    if (!cur) {
      d.eq[slot] = createStarterGearItem(slot, d.ln, 1, 0);
      changed = true;
    } else {
      if (sanitizeLegacyGearElement(cur, d.ln)) {
        changed = true;
      }
      if (slot === 'weapon' && (!cur.style || !getWeaponDef(cur.style))) {
        cur.style = getDefaultWeaponStyle(d.ln);
        cur.category = getWeaponStyleCategory(cur.style, d.ln);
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
        cur.style = nextStyle;
        cur.category = getWeaponStyleCategory(nextStyle, 5);
        cur.icon = nextDef.icon;
        cur.fxColor = nextDef.fxColor;
        cur.name = nextDef.names[rar];
        cur.stats = computeGearStats({
          slot: 'weapon',
          lv: cur.lv || 1,
          rarity: rar,
          ln: 5,
          style: nextStyle,
        });
        changed = true;
      } else if (slot === 'weapon') {
        const resolvedCat = getWeaponStyleCategory(cur.style, cur.ln ?? d.ln);
        if (cur.category !== resolvedCat) {
          cur.category = resolvedCat;
          changed = true;
        }
        if (!canLineageUseWeaponStyle(d.ln, cur.style, resolvedCat)) {
          if (!cur.personal && inv) {
            inv.unshift(cur);
            d.eq.weapon = createStarterGearItem('weapon', d.ln, 1, 0);
          } else {
            d.eq.weapon = createStarterGearItem(
              'weapon',
              d.ln,
              Math.max(1, cur.lv || 1),
              cur.rarity
            );
          }
          changed = true;
        }
      }
    }
  }
  return changed;
}

export function adaptDiscipleGearToLineage(d: DiscipleData): void {
  if (d.ln < 0 || d.ln >= TOTAL_LINEAGE_COUNT) return;
  d.eq = d.eq || {};
  for (const slot of GEAR_SLOTS) {
    const cur = d.eq[slot];
    if (slot === 'weapon') {
      const compat = cur
        ? canLineageUseWeaponStyle(d.ln, cur.style, getGearWeaponCategory(cur))
        : false;
      if (!cur || cur.ln == null || cur.ln < 0 || !compat) {
        const lv = cur ? Math.max(1, cur.lv || 1) : 1;
        const rar = cur ? cur.rarity : 0;
        d.eq.weapon = createStarterGearItem('weapon', d.ln, lv, rar);
      }
      continue;
    }
    if (!cur || (cur.personal && (cur.lv || 1) <= 1 && cur.rarity === 0)) {
      d.eq[slot] = createStarterGearItem(slot, d.ln, 1, 0);
    }
  }
}

export function previewLineageSwitchGear(
  d: DiscipleData,
  newLn: number
): { eq: Partial<Record<GearSlot, GearItem>>; stashedWeapon: GearItem | null } {
  const nextEq: Partial<Record<GearSlot, GearItem>> = {};
  let stashedWeapon: GearItem | null = null;
  for (const slot of GEAR_SLOTS) {
    const cur = d.eq?.[slot];
    if (slot === 'weapon') {
      if (!cur || cur.ln == null || cur.ln < 0) {
        const lv = cur ? Math.max(1, cur.lv || 1) : 1;
        const rar = cur ? cur.rarity : 0;
        nextEq.weapon = createStarterGearItem('weapon', newLn, lv, rar);
      } else if (!canLineageUseWeaponStyle(newLn, cur.style, getGearWeaponCategory(cur))) {
        if (!cur.personal) {
          stashedWeapon = cur;
          nextEq.weapon = createStarterGearItem('weapon', newLn, 1, 0);
        } else {
          nextEq.weapon = createStarterGearItem('weapon', newLn, Math.max(1, cur.lv || 1), cur.rarity);
        }
      } else {
        nextEq.weapon = cur;
      }
      continue;
    }
    if (!cur || (cur.personal && (cur.lv || 1) <= 1 && cur.rarity === 0)) {
      nextEq[slot] = createStarterGearItem(slot, newLn, 1, 0);
    } else {
      nextEq[slot] = cur;
    }
  }
  return { eq: nextEq, stashedWeapon };
}

export function adaptGearOnLineageSwitch(
  d: DiscipleData,
  inv: GearItem[]
): { stashedWeapon: GearItem | null } {
  if (d.ln < 0 || d.ln >= TOTAL_LINEAGE_COUNT) return { stashedWeapon: null };
  d.eq = d.eq || {};
  const { eq, stashedWeapon } = previewLineageSwitchGear(d, d.ln);
  if (stashedWeapon) {
    inv.unshift(stashedWeapon);
  }
  d.eq = eq;
  return { stashedWeapon };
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

  const gems = Math.round((48 + nextLv * 36 + nextLv * nextLv * 5.2) * slotMul);
  const b = Math.max(1, Math.round((2 + Math.min(nextLv, 10) * 1.35) * slotMul));
  const h = nextLv >= 4 ? Math.max(1, Math.round((nextLv - 3) * 1.35 * slotMul)) : 0;
  const d = nextLv >= 7 ? Math.max(1, Math.round((nextLv - 6) * 1.25 * slotMul)) : 0;
  const es = nextLv >= 10 ? Math.max(1, Math.floor((nextLv - 7) / 2)) : 0;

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

  item.lv = nextLv;
  item.rarity = nextRarity;

  if (item.slot === 'weapon') {
    const wDef = getWeaponDef(item.style);
    const wLn = item.ln != null && item.ln >= 0 ? item.ln : dLn;
    if (wDef && (item.ln == null || item.ln >= 0)) {
      item.name = wDef.names[nextRarity];
      item.stats = computeGearStats({
        slot: 'weapon',
        lv: nextLv,
        rarity: nextRarity,
        ln: wLn,
        style: item.style,
      });
    } else {
      item.name = ['กระบี่ไม้ฝึกยุทธ', 'กระบี่เหล็กฝึกยุทธ', 'กระบี่ศิษย์เอก', 'กระบี่เซียนเริ่มต้น'][nextRarity];
      item.stats = computeGearStats({
        slot: 'weapon',
        lv: nextLv,
        rarity: nextRarity,
        ln: dLn,
        style: item.style,
      });
    }
    return item;
  }

  const tpl = UNIVERSAL_TEMPLATES[item.slot];
  item.ln = dLn;
  item.name = tpl.names[nextRarity];
  item.stats = computeGearStats({
    slot: item.slot,
    lv: nextLv,
    rarity: nextRarity,
    ln: dLn,
  });
  return item;
}

export function awakenSealedWeapon(
  item: GearItem,
  d: DiscipleData,
  sectLevel = 1
): { item: GearItem } {
  if (!item.sealed) {
    return { item };
  }
  const sealTier: SealTier = item.sealTier ?? 'normal';
  const rRoll = Math.random();
  let rarity: 1 | 2 | 3;
  if (sealTier === 'pity') {
    rarity = 3;
  } else {
    const rates = sealTier === 'essence' ? FORGE_RARITY_RATES.premium : FORGE_RARITY_RATES.normal;
    const nonCommonTotal = Math.max(0.01, rates[1] + rates[2] + rates[3]);
    const r1 = rates[1] / nonCommonTotal;
    const r2 = rates[2] / nonCommonTotal;
    rarity = rRoll < r1 ? 1 : rRoll < r1 + r2 ? 2 : 3;
  }

  const baseLvForRarity = rarity === 3 ? 10 : rarity === 2 ? 7 : 4;
  const lv = Math.max(item.lv || 1, sectLevel, baseLvForRarity);
  const wLn = item.ln != null && item.ln >= 0 ? item.ln : d.ln;
  const wDef = getWeaponDef(item.style) || getWeaponDef(getDefaultWeaponStyle(wLn))!;

  item.sealed = false;
  delete item.sealTier;
  item.rarity = rarity;
  item.lv = lv;
  item.name = wDef.names[rarity];
  item.stats = computeGearStats({
    slot: 'weapon',
    lv,
    rarity,
    ln: wLn,
    style: wDef.style,
  });
  return { item };
}

export function rollGearItem(opts: {
  tier?: 'normal' | 'premium';
  sectLevel?: number;
  forceSlot?: GearSlot;
  forceRarity?: 0 | 1 | 2 | 3;
  forceLv?: number;
  focusSlot?: ForgeMold;
  focusLineage?: number | null;
  exactLineage?: number | null;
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
  const lv =
    opts.forceLv != null
      ? Math.max(1, Math.round(opts.forceLv))
      : isSealed
      ? Math.max(1, opts.sectLevel ?? 1)
      : Math.max(baseLvForRarity, opts.sectLevel ?? 1);

  if (slot === 'weapon') {
    const hasExactLn =
      opts.exactLineage != null && opts.exactLineage >= 0 && opts.exactLineage < TOTAL_LINEAGE_COUNT;
    const hasFocusLn =
      opts.focusLineage != null && opts.focusLineage >= 0 && opts.focusLineage < TOTAL_LINEAGE_COUNT;
    const ln = hasExactLn
      ? opts.exactLineage!
      : hasFocusLn && Math.random() < 0.72
      ? opts.focusLineage!
      : Math.floor(Math.random() * TOTAL_LINEAGE_COUNT);
    const tpl = pickWeaponDef(ln);
    const category = getWeaponStyleCategory(tpl.style, ln);
    const stats = isSealed
      ? [0, 0, 0, 0, 0]
      : computeGearStats({
          slot: 'weapon',
          lv,
          rarity,
          ln,
          style: tpl.style,
        });
    return {
      id: uid(),
      slot,
      name: tpl.names[isSealed ? 2 : rarity],
      rarity,
      ln,
      category,
      lv,
      stats,
      icon: tpl.icon,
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
  });
  return {
    id: uid(),
    slot,
    name: tpl.names[rarity],
    rarity,
    ln: -1,
    lv,
    stats,
    icon: tpl.icon,
  };
}

export type MonsterDropRank = 'normal' | 'elite' | 'boss';

export interface MonsterWeaponDropOpts {
  monsterLvMin: number;
  monsterLvMax: number;
  rank: MonsterDropRank;
  zoneIdx?: number;
  worldTier?: number;
  focusLineage?: number | null;
  slot?: GearSlot;
}

export function rollMonsterDropGear(opts: MonsterWeaponDropOpts): GearItem {
  const baseMin = Math.max(1, Math.round(opts.monsterLvMin));
  const baseMax = Math.max(baseMin, Math.round(opts.monsterLvMax));
  const span = baseMax - baseMin;
  const wtBonus = Math.max(0, Math.round((opts.worldTier ?? 0) * 10));

  let rollMin = baseMin;
  let rollMax = baseMax;
  if (opts.rank === 'normal') {
    rollMin = baseMin;
    rollMax = baseMin + Math.max(0, Math.round(span * 0.72));
  } else if (opts.rank === 'elite') {
    rollMin = baseMin + Math.round(span * 0.35);
    rollMax = baseMax;
  } else {
    rollMin = baseMin + Math.round(span * 0.7);
    rollMax = baseMax + Math.max(2, Math.round(span * 0.12));
  }
  rollMin = Math.max(1, rollMin + wtBonus);
  rollMax = Math.max(rollMin, rollMax + wtBonus);
  const lv = rollMin + Math.floor(Math.random() * (rollMax - rollMin + 1));

  // Rarity odds scale dynamically with monster rank + zone/level difficulty
  const tierScore = Math.max(opts.zoneIdx ?? 0, (lv - 1) / 22) + Math.max(0, opts.worldTier ?? 0) * 1.5;
  let w0 = 0.7;
  let w1 = 0.25;
  let w2 = 0.05;
  let w3 = 0;

  if (opts.rank === 'normal') {
    const p = Math.min(1, tierScore / 5);
    w0 = 0.76 + (0.28 - 0.76) * p;
    w1 = 0.21 + (0.45 - 0.21) * p;
    w2 = 0.03 + (0.22 - 0.03) * p;
    w3 = tierScore >= 0.7 ? 0.05 * p : 0;
  } else if (opts.rank === 'elite') {
    const p = Math.min(1, tierScore / 4.5);
    w0 = 0.42 + (0.1 - 0.42) * p;
    w1 = 0.44 + (0.4 - 0.44) * p;
    w2 = 0.12 + (0.38 - 0.12) * p;
    w3 = 0.02 + (0.12 - 0.02) * p;
  } else {
    const p = Math.min(1, tierScore / 4);
    w0 = Math.max(0, 0.05 * (1 - p * 1.5));
    w1 = 0.5 + (0.22 - 0.5) * p;
    w2 = 0.37 + (0.52 - 0.37) * p;
    w3 = 0.08 + (0.26 - 0.08) * p;
  }

  const totalW = Math.max(0.0001, w0 + w1 + w2 + w3);
  let rRoll = Math.random() * totalW;
  let rarity: 0 | 1 | 2 | 3 = 0;
  if ((rRoll -= w0) < 0) rarity = 0;
  else if ((rRoll -= w1) < 0) rarity = 1;
  else if ((rRoll -= w2) < 0) rarity = 2;
  else rarity = 3;

  let slot: GearSlot;
  if (opts.slot) {
    slot = opts.slot;
  } else {
    const slotRoll = Math.random();
    if (slotRoll < 0.28) slot = 'weapon';
    else if (slotRoll < 0.46) slot = 'helm';
    else if (slotRoll < 0.64) slot = 'armor';
    else if (slotRoll < 0.82) slot = 'boots';
    else slot = 'bracelet';
  }

  const hasFocus = opts.focusLineage != null && opts.focusLineage >= 0 && opts.focusLineage < TOTAL_LINEAGE_COUNT;
  const pickedLn =
    slot === 'weapon'
      ? hasFocus && Math.random() < 0.45
        ? opts.focusLineage!
        : Math.floor(Math.random() * TOTAL_LINEAGE_COUNT)
      : -1;

  return rollGearItem({
    forceSlot: slot,
    forceRarity: rarity,
    forceLv: lv,
    exactLineage: pickedLn,
    sealed: false,
  });
}

export function rollMonsterDropWeapon(opts: MonsterWeaponDropOpts): GearItem {
  return rollMonsterDropGear({ ...opts, slot: 'weapon' });
}

export function gearScore(item: GearItem, ownerLn?: number): number {
  let stats: number[];
  let wLv = Math.max(1, item.lv || 1);
  let wRar = Math.max(0, Math.min(3, item.rarity ?? 0)) as 0 | 1 | 2 | 3;

  if (item.sealed) {
    const estRar: 1 | 2 | 3 = item.sealTier === 'pity' ? 3 : item.sealTier === 'essence' ? 2 : 1;
    const estLv = Math.max(item.lv || 1, estRar === 3 ? 10 : estRar === 2 ? 7 : 4);
    wLv = estLv;
    wRar = estRar;
    stats = computeGearStats({
      slot: item.slot,
      lv: estLv,
      rarity: estRar,
      ln: item.ln,
      style: item.style,
    });
  } else {
    stats = item.stats;
  }

  const bias =
    (ownerLn != null && ownerLn >= 0 ? LINEAGE_ARMOR_BIAS[ownerLn] : undefined) || [1, 1, 1, 1, 1];
  const statScore =
    ((stats[0] || 0) / 4) * (0.65 + 0.35 * bias[0]) +
    (stats[1] || 0) * 2 * (0.65 + 0.35 * bias[1]) +
    (stats[2] || 0) * 2 * (0.65 + 0.35 * bias[2]) +
    (stats[3] || 0) * (0.65 + 0.35 * bias[3]) +
    ((stats[4] || 0) + (stats[5] || 0)) * (0.65 + 0.35 * bias[4]);

  if (item.slot !== 'weapon') {
    return Math.round(statScore);
  }

  const prof = getBaseWeaponProfileByStyle(item.style, item.ln ?? ownerLn ?? -1);
  const rarDmgBonus = [0, 0.06, 0.14, 0.24][wRar];
  const lvDmgBonus = Math.min(0.45, Math.max(0, wLv - 1) * 0.015);
  const rarCritAdd = [0, 0.02, 0.05, 0.08][wRar];
  const lvCritAdd = Math.min(0.08, Math.floor((wLv - 1) / 4) * 0.01);

  const scaledDmg = prof.dmgMul * (1 + rarDmgBonus + lvDmgBonus);
  const scaledCrit = prof.critBonus + rarCritAdd + lvCritAdd;
  const scaledBoss = prof.bossMul != null ? prof.bossMul + rarDmgBonus * 0.25 : 1;
  const aoeBonus = 1 + Math.min(4, Math.max(0, (prof.aoeTargets || 1) - 1)) * 0.055;
  const spdBonus = Math.pow(1 / Math.max(0.7, Math.min(1.3, prof.spdMul || 1)), 0.4);
  const utilityBonus =
    1 +
    (prof.selfHealPct || 0) * 1.6 +
    (prof.teamHealPct || 0) * 2.8 +
    Math.max(0, scaledBoss - 1) * 0.45;
  const weaponCombatMul =
    0.72 + 0.28 * scaledDmg * (1 + scaledCrit * 0.65) * aoeBonus * spdBonus * utilityBonus;

  return Math.round(statScore * weaponCombatMul);
}

export function gearSalvageValue(item: GearItem): number {
  const lvPart = Math.max(1, Math.floor((item.lv || 1) * 1.2));
  if (item.sealed) {
    const base = item.sealTier === 'pity' ? 72 : item.sealTier === 'essence' ? 36 : 18;
    return base + lvPart;
  }
  return [6, 15, 34, 78][item.rarity] + lvPart;
}

export function canEquipGear(d: DiscipleData, item: GearItem): { ok: boolean; reason?: string } {
  if (item.slot === 'weapon') {
    if (d.ln < 0) {
      return { ok: false, reason: 'ต้องปลุกสายอาชีพ (Lv.5) ก่อนจึงจะใส่อาวุธจากหอสุ่มได้' };
    }
    const cat = getGearWeaponCategory(item);
    if (!canLineageUseWeaponStyle(d.ln, item.style, cat)) {
      const catLabel = WEAPON_CATEGORY_META[cat]?.label ?? cat;
      const allowedList = (LN[d.ln]?.allowedWeapons ?? [])
        .map((c) => WEAPON_CATEGORY_META[c]?.shortLabel ?? c)
        .join(' / ');
      const reqName = LN[d.ln]?.n ?? 'สายนี้';
      if (!canLineageUseWeaponCategory(d.ln, cat)) {
        return { ok: false, reason: `${reqName} ใช้ได้เฉพาะ ${allowedList} (อาวุธนี้เป็นประเภท${catLabel})` };
      }
      return { ok: false, reason: `${reqName} ไม่สามารถใช้อาวุธรูปแบบ ${item.name} ได้ (ทรงอาวุธต่างสายเกินไป)` };
    }
  }
  return { ok: true };
}

export function gearBonus(d: DiscipleData): number[] {
  const b = [0, 0, 0, 0, 0];
  if (!d.eq) return b;
  for (const slot of GEAR_SLOTS) {
    const it = d.eq[slot];
    if (!it) continue;
    // Allow unawakened starter weapon (ln < 0) or style/category-compatible weapon
    if (it.slot === 'weapon' && it.ln != null && it.ln >= 0) {
      if (d.ln < 0 || !canLineageUseWeaponStyle(d.ln, it.style, getGearWeaponCategory(it))) continue;
    }
    for (let k = 0; k < 5; k++) b[k] += it.stats[k] || 0;
    if (it.stats[5]) b[4] += it.stats[5];
  }
  return b;
}

export function effStats(d: DiscipleData, skins?: SectSkinState | null): number[] {
  const b = gearBonus(d);
  const basePlusGear = [0, 1, 2, 3, 4].map((k) => {
    const baseVal = k === 4 ? (d.s[4] || 0) + (d.s[5] || 0) : d.s[k] || 0;
    return baseVal + b[k];
  });
  if (d.ln < 0 || d.ln >= TOTAL_LINEAGE_COUNT) return basePlusGear;
  const resolvedSkins = skins === undefined ? getActiveSectSkins() : skins;
  const { totalArr } = getLineageEquippedSkinBonus(resolvedSkins, d.ln);
  return basePlusGear.map((v, k) => {
    const pct = totalArr[k] || 0;
    return pct > 0 ? Math.round(v * (1 + pct)) : v;
  });
}

export function skinStatBonus(d: DiscipleData, skins?: SectSkinState | null): number[] {
  const b = gearBonus(d);
  const total = effStats(d, skins);
  return total.map((v, k) => {
    const baseVal = k === 4 ? (d.s[4] || 0) + (d.s[5] || 0) : d.s[k] || 0;
    return Math.max(0, v - (baseVal + b[k]));
  });
}

export interface AttackSpeedInfo {
  intervalScale: number;
  animScale: number;
  skillCdScale: number;
  speedMul: number;
  hitsPerSec: number;
  tierLabel: string;
  chargeStacks: number;
}

export interface MoveSpeedInfo {
  statVal: number;
  statMul: number;
  lineageMul: number;
  totalMul: number;
  bonusPct: number;
}

export { COMBAT_PHYSICS_CONFIG } from './manualCombatPhysics';

export const MANUAL_BASE_WALK_SPEED = 1.48;
export const MANUAL_DASH_DISTANCE = 1.08;
export const MANUAL_DASH_DURATION = 0.32;
export const MANUAL_WARP_DURATION = 2.0;
export const MANUAL_JUMP_DURATION = 0.62;
export const MANUAL_JUMP_HEIGHT = 0.96;
export const MANUAL_JUMP_GRAVITY = 14.5;
export const MANUAL_JUMP_VEL_1 = Math.sqrt(2 * MANUAL_JUMP_GRAVITY * MANUAL_JUMP_HEIGHT);
export const MANUAL_JUMP_VEL_2 = 4.1;
export const MANUAL_GLIDE_FALL_SPEED = -1.18;
export const MANUAL_GLIDE_SPEED_MUL = 1.24;
export const MANUAL_GLIDE_MIN_SPEED_MUL = 0.62;
export const MANUAL_AIR_SPEED_MUL = 1.04;
export const MANUAL_GUARD_WALK_MUL = 0.42;
export const MANUAL_ATTACK_WALK_MUL = 0.34;
export const MANUAL_SKILL_WALK_MUL = 0.24;
export const MANUAL_GATHER_WALK_MUL = 0.26;

/**
 * Normalized velocity envelope over dash progress u in [0..1] (integral ≈ 1.0):
 * explosive initial push-off -> rapid mid-stride -> athletic deceleration & foot plant.
 */
export function evalManualDashSpeedMul(u: number): number {
  const t = Math.max(0, Math.min(1, u));
  if (t < 0.12) {
    return (0.7 + (t / 0.12) * 0.95) / 1.003;
  }
  if (t < 0.48) {
    return (1.65 - ((t - 0.12) / 0.36) * 0.45) / 1.003;
  }
  const decelU = (t - 0.48) / 0.52;
  return (1.2 * Math.pow(1 - decelU, 1.35) + 0.16) / 1.003;
}

export function getManualMoveFactor(d: DiscipleData): number {
  const mul = getDiscipleMoveSpeed(d).totalMul;
  return Math.max(0.92, Math.min(1.2, mul));
}

export function getManualWalkSpeed(d: DiscipleData): number {
  return MANUAL_BASE_WALK_SPEED * getManualMoveFactor(d);
}

export function getManualDashSpeed(d: DiscipleData): number {
  return (MANUAL_DASH_DISTANCE / MANUAL_DASH_DURATION) * (0.94 + (getManualMoveFactor(d) - 0.92) * 0.45);
}

export function getDiscipleMoveSpeed(d: DiscipleData): MoveSpeedInfo {
  const s = effStats(d);
  const statVal = Math.max(0, s[3] || 0);
  const statMul = 1;
  const lineageMul = LINEAGE_MOVE_SPD[d.ln] ?? 1;
  const totalMul = lineageMul;
  return {
    statVal,
    statMul,
    lineageMul,
    totalMul,
    bonusPct: 0,
  };
}

export function getDiscipleAttackSpeed(d: DiscipleData): AttackSpeedInfo {
  const s = effStats(d);
  const qiVal = Math.max(0, s[4] || 0);
  const qiCdMul = 1 - (0.28 * qiVal) / (qiVal + 520);

  const wCat = getDiscipleWeaponCategory(d);
  const catPerk = getWeaponCategoryPerk(wCat);
  const wProf = getWeaponCombatProfile(d);
  const linCadence = LINEAGE_CADENCE[d.ln] ?? 1.02;
  const weaponSpdFactor = 0.45 + 0.55 * (wProf.spdMul || 1);
  const wLv = Math.max(1, d.eq?.weapon?.lv || 1);
  const wRar = Math.max(0, Math.min(3, d.eq?.weapon?.rarity ?? 0));
  const weaponTierSpdMul = Math.max(
    0.9,
    1 - wRar * 0.015 - Math.min(0.05, Math.max(0, wLv - 1) * 0.002)
  );
  const rawScale = linCadence * 1.08 * weaponSpdFactor * weaponTierSpdMul;
  const intervalScale = Math.max(0.55, Math.min(1.85, rawScale));
  const animScale = Math.max(0.65, Math.min(1.55, intervalScale * 0.92));
  const stewardCdMul = d.ln === 5 ? 0.9 : 1;
  const rawCdScale = (intervalScale * 0.35 + catPerk.skillCdMul * 0.65) * qiCdMul;
  const skillCdScale = Math.max(0.52, Math.min(1.25, rawCdScale * stewardCdMul));
  const speedMul = 1 / intervalScale;
  const avgCycleSec = 3 * 0.62 * animScale + 2 * 0.58 * intervalScale + 2.2 * intervalScale;
  const hitsPerSec = 3 / Math.max(0.4, avgCycleSec);
  const chargeStacks = getWeaponChargeThreshold(d.ln, wCat);

  let tierLabel = 'ปานกลาง';
  if (speedMul >= 1.25) tierLabel = 'เร็วมาก';
  else if (speedMul >= 1.05) tierLabel = 'เร็ว';
  else if (speedMul >= 0.9) tierLabel = 'ค่อนข้างไว';
  else if (speedMul >= 0.78) tierLabel = 'ปานกลาง';
  else if (speedMul >= 0.68) tierLabel = 'ช้า';
  else tierLabel = 'ช้า-หนักแน่น';

  return {
    intervalScale,
    animScale,
    skillCdScale,
    speedMul,
    hitsPerSec,
    tierLabel,
    chargeStacks,
  };
}

export function formatGearStats(stats: number[]): string {
  const labels = ['❤️HP', '⚔️ATK', '🛡️DEF', '⚡ว่องไว', '💫ปราณ'];
  const out: string[] = [];
  for (let i = 0; i < 5; i++) {
    const val = i === 4 ? (stats[4] || 0) + (stats[5] || 0) : stats[i] || 0;
    if (val > 0) out.push(`${labels[i]} +${val}`);
  }
  return out.join(' · ');
}
