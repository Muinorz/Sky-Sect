import type {
  DiscipleData,
  DisciplePersonalQuest,
  DiscipleQuestKind,
  LineageSkillDef,
  LineageSkillScaling,
  ProcessingRecipe,
  RawResourceKey,
  ShopCategoryId,
  VillagerAgeGroup,
  VillagerGender,
  VillagerPrefix,
  VillagerProfile,
  WeaponCategory,
  WorkerSpecialtyId,
  WorkerStats,
} from '../types/game';
import { rollVillagerBodyMetrics } from './appearance';

export const ERA = [
  '🏕 ยุคหมู่บ้าน',
  '🏙 ยุคเมืองการค้า',
  '🌆 ยุคมหานคร',
  '🏰 ยุคอาณาจักร',
  '🌌 ยุคนครลอยฟ้า',
];

// [wood, stone, dirt, water, coins]
export const COST: [number, number, number, number, number][] = [
  [95, 70, 60, 60, 1200],
  [190, 145, 130, 130, 4500],
  [340, 265, 240, 240, 16000],
  [560, 440, 400, 400, 45000],
];

export const ISLAND_EXPAND_ESSENCE_COST = [5, 14, 32, 65] as const;

export function getIslandExpandEssenceCost(stage: number): number {
  const idx = Math.max(0, Math.min(ISLAND_EXPAND_ESSENCE_COST.length - 1, Math.round(stage || 0)));
  return ISLAND_EXPAND_ESSENCE_COST[idx] ?? 5;
}

export const ISLAND_DISCIPLE_CAP = [2, 4, 7, 10, 14] as const;

export function getIslandDiscipleCap(stage: number): number {
  const idx = Math.max(0, Math.min(ISLAND_DISCIPLE_CAP.length - 1, Math.round(stage || 0)));
  return ISLAND_DISCIPLE_CAP[idx];
}

export const COSTB: Record<number, [number, number]> = {
  26: [4, 2],
};

export const COMBAT_LINEAGE_COUNT = 11;
export const TOTAL_LINEAGE_COUNT = 12;
export const RECRUIT_COIN_COST = 250;
export const RECRUIT_ESS_COST = { gems: 600, es: 3 } as const;
export const RECRUIT_PITY_RARE = 5;
export const RECRUIT_PITY_IMMORTAL = 10;
export const LINEAGE_SCROLL_CRAFT_COST = { gems: 150, es: 3 } as const;

export interface WeaponCategoryPerk {
  atkIntervalMul: number;
  skillCdMul: number;
  basicDmgMul: number;
  skillPowerBonusPct: number;
  critBonus: number;
  critDmgAdd: number;
  bossMul: number;
  armorPenPct: number;
  aoeExtraTargets: number;
  aoeMinTargets: number;
  chargeStackDelta: number;
  dodgeBonus: number;
  dmgTakenMul: number;
  guardCdDelta: number;
  guardDurAdd: number;
  guardChanceAdd: number;
  teamHealOnHitPct: number;
  healMul: number;
  moveMul: number;
}

export interface WeaponCategoryMetaEntry {
  id: WeaponCategory;
  label: string;
  shortLabel: string;
  icon: string;
  color: string;
  desc: string;
  perkBadge: string;
  perkSummary: string;
  perks: string[];
  perk: WeaponCategoryPerk;
}

export const WEAPON_CATEGORY_ORDER: WeaponCategory[] = [
  'blade',
  'heavy',
  'brawl',
  'shooter',
  'arcane',
  'talisman',
  'mech',
];

export const WEAPON_CATEGORY_META: Record<WeaponCategory, WeaponCategoryMetaEntry> = {
  blade: {
    id: 'blade',
    label: 'ศาสตราคม',
    shortLabel: 'ศาสตราคม',
    icon: '⚔️',
    color: '#ff9070',
    desc: 'กระบี่ คาตานะ ดาบแสง และดาบคู่ คล่องตัว ฟันไว คริหนัก',
    perkBadge: 'ตีไว & คริแรง',
    perkSummary: 'ตีไว +11% · คูลดาวน์ -8% · คริ +9% (แรงคริ +16%) · หลบ +5%',
    perks: [
      'ความเร็วโจมตี +11% · เดินในศึก +6%',
      'คูลดาวน์สกิลไวขึ้น -8% · พลังสกิล +6%',
      'โอกาสคริ +9% · แรงคริ +16% · เจาะเกราะ 12% · หลบพริ้ว +5%',
    ],
    perk: {
      atkIntervalMul: 0.9,
      skillCdMul: 0.92,
      basicDmgMul: 1.0,
      skillPowerBonusPct: 0.06,
      critBonus: 0.09,
      critDmgAdd: 0.16,
      bossMul: 1.0,
      armorPenPct: 0.12,
      aoeExtraTargets: 0,
      aoeMinTargets: 1,
      chargeStackDelta: 0,
      dodgeBonus: 0.05,
      dmgTakenMul: 1.0,
      guardCdDelta: 0,
      guardDurAdd: 0,
      guardChanceAdd: 0,
      teamHealOnHitPct: 0,
      healMul: 1.0,
      moveMul: 1.06,
    },
  },
  heavy: {
    id: 'heavy',
    label: 'อาวุธหนักและด้ามยาว',
    shortLabel: 'อาวุธหนัก',
    icon: '🔱',
    color: '#ffb648',
    desc: 'ดาบใหญ่ ขวานยักษ์ ทวน ง้าว และค้อนศึก ฟาดรุนแรงสะท้านพื้น',
    perkBadge: 'ผ่าบอส & กวาดหมู่',
    perkSummary: 'ตีปกติ +14% · ตีบอส +18% · กวาด 3+ เป้า · เจาะเกราะ 24%',
    perks: [
      'ดาเมจโจมตีปกติ/ชาร์จ +14% · พลังสกิล +7%',
      'โบนัสตีบอส/เอลีท +18% · เจาะเกราะ 24%',
      'กวาดตีหมู่ขั้นต่ำ 3 เป้า (+1 เป้า) · กันสำเร็จ +5%',
    ],
    perk: {
      atkIntervalMul: 1.04,
      skillCdMul: 0.98,
      basicDmgMul: 1.14,
      skillPowerBonusPct: 0.07,
      critBonus: 0.03,
      critDmgAdd: 0.1,
      bossMul: 1.18,
      armorPenPct: 0.24,
      aoeExtraTargets: 1,
      aoeMinTargets: 3,
      chargeStackDelta: 0,
      dodgeBonus: 0,
      dmgTakenMul: 0.96,
      guardCdDelta: -1,
      guardDurAdd: 0.15,
      guardChanceAdd: 0.05,
      teamHealOnHitPct: 0,
      healMul: 1.0,
      moveMul: 0.98,
    },
  },
  brawl: {
    id: 'brawl',
    label: 'ยุทธภัณฑ์ประชิด',
    shortLabel: 'ประชิด',
    icon: '🛡️',
    color: '#5ae07a',
    desc: 'โล่เซียน สนับมือ และถุงมือเกราะ ปะทะแนวหน้า ยืนชนถึกและสวนกลับไว',
    perkBadge: 'ยืนชน & สวนกลับ',
    perkSummary: 'รับดาเมจ -12% · กันถี่ -2.5วิ & +10% · ตีไว +6% · ตีปกติ +6%',
    perks: [
      'ลดดาเมจที่ได้รับ -12% · ตีไว +6% & ตีปกติ +6%',
      'ตั้งรับไวขึ้น (-2.5วิ) · กันสำเร็จ +10% · กางกันนาน +0.35วิ',
      'เจาะเกราะ 14% · หลบ +4% · คริ +5% (แรงคริ +8%)',
    ],
    perk: {
      atkIntervalMul: 0.94,
      skillCdMul: 0.94,
      basicDmgMul: 1.06,
      skillPowerBonusPct: 0.05,
      critBonus: 0.05,
      critDmgAdd: 0.08,
      bossMul: 1.0,
      armorPenPct: 0.14,
      aoeExtraTargets: 0,
      aoeMinTargets: 1,
      chargeStackDelta: 0,
      dodgeBonus: 0.04,
      dmgTakenMul: 0.88,
      guardCdDelta: -2.5,
      guardDurAdd: 0.35,
      guardChanceAdd: 0.1,
      teamHealOnHitPct: 0,
      healMul: 1.0,
      moveMul: 1.03,
    },
  },
  shooter: {
    id: 'shooter',
    label: 'ศาสตรายิงและจักรบิน',
    shortLabel: 'ศาสตรายิง',
    icon: '🏹',
    color: '#7cd8ff',
    desc: 'ธนู หน้าไม้ กงจักร ปืนกลเฟืองลาน และปืนครก ยิงเจาะเกราะระยะปลอดภัย',
    perkBadge: 'เจาะเกราะ & ชาร์จไว',
    perkSummary: 'เจาะเกราะ 32% · ชาร์จไว -1 สแต็ก · ตีไว +8% · โดนสวน -9%',
    perks: [
      'ตีไว +8% · คูลดาวน์ -6% · ลดสแต๊กชาร์จท่าพิเศษ -1 (ขั้นต่ำ 3)',
      'เจาะเกราะศัตรู 32% · ตีบอส +8% · คริ +5% (แรงคริ +8%)',
      'โจมตีระยะไกลโดนสวนเบาลง -9% · หลบ +3%',
    ],
    perk: {
      atkIntervalMul: 0.93,
      skillCdMul: 0.94,
      basicDmgMul: 1.04,
      skillPowerBonusPct: 0.07,
      critBonus: 0.05,
      critDmgAdd: 0.08,
      bossMul: 1.08,
      armorPenPct: 0.32,
      aoeExtraTargets: 0,
      aoeMinTargets: 1,
      chargeStackDelta: -1,
      dodgeBonus: 0.03,
      dmgTakenMul: 0.91,
      guardCdDelta: 0,
      guardDurAdd: 0,
      guardChanceAdd: 0,
      teamHealOnHitPct: 0,
      healMul: 1.0,
      moveMul: 1.04,
    },
  },
  arcane: {
    id: 'arcane',
    label: 'ศาสตราปราณธาตุ',
    shortLabel: 'ปราณธาตุ',
    icon: '🪄',
    color: '#9e8cff',
    desc: 'คทาเบญจธาตุ ไม้กายสิทธิ์ พัดเพลิง และสามง่ามสมุทร ควบคุมธาตุและเวทหมู่',
    perkBadge: 'เร่งสกิล & เวทหมู่',
    perkSummary: 'พลังสกิล +18% · คูลดาวน์ -15% · กวาด 3+ เป้า · เจาะเกราะ 22%',
    perks: [
      'เสริมพลังสกิลอาชีพ +18% · คูลดาวน์สกิลไวขึ้น -15%',
      'โจมตีหมู่ขั้นต่ำ 3 เป้า (+1 เป้าทั้งปกติและสกิลหมู่)',
      'เจาะเกราะเวท 22% · แรงฮีล +6% · คริ +4% · รับดาเมจ -4%',
    ],
    perk: {
      atkIntervalMul: 0.98,
      skillCdMul: 0.85,
      basicDmgMul: 1.0,
      skillPowerBonusPct: 0.18,
      critBonus: 0.04,
      critDmgAdd: 0,
      bossMul: 1.0,
      armorPenPct: 0.22,
      aoeExtraTargets: 1,
      aoeMinTargets: 3,
      chargeStackDelta: 0,
      dodgeBonus: 0.02,
      dmgTakenMul: 0.96,
      guardCdDelta: -1,
      guardDurAdd: 0,
      guardChanceAdd: 0,
      teamHealOnHitPct: 0,
      healMul: 1.06,
      moveMul: 1.0,
    },
  },
  talisman: {
    id: 'talisman',
    label: 'ของขลังเซียน',
    shortLabel: 'ของขลัง',
    icon: '🏺',
    color: '#f790dc',
    desc: 'น้ำเต้า กิ่งพฤกษา กำยาน กระดิ่ง คัมภีร์ และจานแปดทิศ ฟื้นทีมและคุ้มมณฑล',
    perkBadge: 'ฟื้นทีม & คุ้มมณฑล',
    perkSummary: 'ตีปกติฮีลทีม +2.8% · แรงฮีล +18% · สกิล +12% · ถึก -8%',
    perks: [
      'โจมตีปกติฟื้นฟูเพื่อนเลือดน้อยสุด +2.8% (แรงฮีลรวม +18%)',
      'พลังสกิล +12% · คูลดาวน์ -8% · ตีไว +4% · ตีหมู่ขั้นต่ำ 2 เป้า',
      'ลดดาเมจที่ได้รับ -8% · ตั้งรับไวขึ้น (-2วิ) & นาน +0.25วิ',
    ],
    perk: {
      atkIntervalMul: 0.96,
      skillCdMul: 0.92,
      basicDmgMul: 1.0,
      skillPowerBonusPct: 0.12,
      critBonus: 0.03,
      critDmgAdd: 0,
      bossMul: 1.0,
      armorPenPct: 0.12,
      aoeExtraTargets: 0,
      aoeMinTargets: 2,
      chargeStackDelta: 0,
      dodgeBonus: 0.02,
      dmgTakenMul: 0.92,
      guardCdDelta: -2,
      guardDurAdd: 0.25,
      guardChanceAdd: 0.06,
      teamHealOnHitPct: 0.028,
      healMul: 1.18,
      moveMul: 1.02,
    },
  },
  mech: {
    id: 'mech',
    label: 'จักรกลโบราณ',
    shortLabel: 'จักรกล',
    icon: '🤖',
    color: '#58e2c4',
    desc: 'หุ่นกลไขลาน หุ่นซ่อมบำรุง เครื่องยิงไอน้ำ และถุงมือนาโนเทค ยิงรัว + ซ่อมทีม',
    perkBadge: 'กลไกเอนกประสงค์',
    perkSummary: 'คูลดาวน์ -10% · ชาร์จ -1 สแต็ก · เจาะเกราะ 22% · ตีฮีลทีม +1.6%',
    perks: [
      'ตีไว +5% · คูลดาวน์ -10% · ลดสแต๊กชาร์จ -1 · ตีหมู่ 2+ เป้า',
      'เจาะเกราะกลไก 22% · ตีบอส +8% · พลังสกิล +8%',
      'ตีปกติซ่อม HP เพื่อน +1.6% · แรงฮีล +8% · รับดาเมจ -8%',
    ],
    perk: {
      atkIntervalMul: 0.95,
      skillCdMul: 0.9,
      basicDmgMul: 1.02,
      skillPowerBonusPct: 0.08,
      critBonus: 0.04,
      critDmgAdd: 0.06,
      bossMul: 1.08,
      armorPenPct: 0.22,
      aoeExtraTargets: 0,
      aoeMinTargets: 2,
      chargeStackDelta: -1,
      dodgeBonus: 0.02,
      dmgTakenMul: 0.92,
      guardCdDelta: -1.5,
      guardDurAdd: 0.2,
      guardChanceAdd: 0.05,
      teamHealOnHitPct: 0.016,
      healMul: 1.08,
      moveMul: 1.02,
    },
  },
};

export function getWeaponCategoryPerk(category: WeaponCategory): WeaponCategoryPerk {
  return WEAPON_CATEGORY_META[category]?.perk ?? WEAPON_CATEGORY_META.blade.perk;
}

export const WEAPON_STYLE_CATEGORY: Record<string, WeaponCategory> = {
  // 1) blade (ศาสตราคม)
  sword_classic: 'blade',
  lightsaber_jade: 'blade',
  katana_crimson: 'blade',
  sword_frost: 'blade',
  sword_lotus_twin: 'blade',
  dagger_shadow: 'blade',

  // 2) heavy (อาวุธหนักและด้ามยาว)
  greatsword_dragon: 'heavy',
  greatsword_colossus: 'heavy',
  greatsword_abyss: 'heavy',
  hammer_thor: 'heavy',
  axe_titan: 'heavy',
  halberd_sky: 'heavy',
  spear_azure: 'heavy',
  steward_mallet: 'heavy',
  hammer_earth_anvil: 'heavy',
  hammer_jade_chisel: 'heavy',

  // 3) brawl (ยุทธภัณฑ์ประชิด)
  shield_xianxia: 'brawl',
  shield_captain: 'brawl',
  gauntlet_iron: 'brawl',
  claw_tiger: 'brawl',

  // 4) shooter (ศาสตรายิงและจักรบิน)
  bow_runic: 'shooter',
  crossbow_dragon: 'shooter',
  chakram_star: 'shooter',
  launcher_gatling: 'shooter',
  launcher_mortar: 'shooter',
  cannon_repeater: 'shooter',

  // 5) arcane (ศาสตราปราณธาตุ)
  staff_lotus: 'arcane',
  scepter_loki: 'arcane',
  wand_elder: 'arcane',
  fan_phoenix: 'arcane',
  trident_abyss: 'arcane',

  // 6) talisman (ของขลังเซียน)
  gourd_jade: 'talisman',
  wand_life: 'talisman',
  censer_lotus: 'talisman',
  bell_spirit: 'talisman',
  scroll_alchemy: 'talisman',
  compass_bagua: 'talisman',
  whisk_daoist: 'talisman',

  // 7) mech (จักรกลโบราณ)
  bot_clockwork: 'mech',
  bot_scrap: 'mech',
  launcher_rust: 'mech',
  gauntlet_nano: 'mech',
};

export function getWeaponStyleCategory(style?: string, fallbackLn?: number): WeaponCategory {
  if (style && WEAPON_STYLE_CATEGORY[style]) {
    return WEAPON_STYLE_CATEGORY[style];
  }
  if (typeof fallbackLn === 'number' && fallbackLn >= 0 && fallbackLn < LN.length) {
    return LN[fallbackLn].primaryWeapon;
  }
  return 'blade';
}

export const LINEAGE_ARENA: Record<number, number> = {
  [-1]: 44,
  0: 44,
  1: 44,
  2: 44,
  3: 44,
  4: 44,
  5: 44,
  6: 44,
  7: 44,
  8: 44,
  9: 44,
  10: 44,
  11: 44,
};

export const NM: Record<number, string> = {
  28: '🏘️ เรือนพักรวมโบราณสร้างเสร็จแล้ว!',
  44: '🥋 หุ่นเป้าฝึกยุทธ — ลานฝึกใหญ่ข้างเกาะพร้อมใช้งานแล้ว',
  4: '📦 หอคลังโบราณสร้างเสร็จแล้ว!',
  26: '🌉 สะพานไม้โบราณสร้างเสร็จ — เดินข้ามลำธารได้สบาย',
  35: '🌿 แปลงสมุนไพรวิญญาณโบราณพร้อมแล้ว — ได้เหรียญทุกวินาที',
  36: '🏪 ตลาดค้ายุทธภัณฑ์โบราณเปิดแล้ว — ขายอาวุธและชุดเกราะได้ราคาดีขึ้น',
  37: '⚗️ หอปรุงโอสถโบราณเสร็จ — ยาทะลวงขั้นถูกลง ศิษย์ได้ EXP เพิ่ม',
  38: '🔨 โรงหลอมศาสตราวุธโบราณเสร็จ — ศิษย์ได้ ATK/DEF เพิ่ม',
  39: '🏥 เรือนหมอเทวดาโบราณเสร็จ — ศิษย์บาดเจ็บฟื้นไวขึ้น',
};

export interface LineageDef {
  n: string;
  i: string;
  c: number;
  g: [number, number, number, number, number];
  role: string;
  allowedWeapons: WeaponCategory[];
  primaryWeapon: WeaponCategory;
  defaultStyle: string;
}

export const LN: LineageDef[] = [
  {
    n: 'สายกระบี่',
    i: '⚔️',
    c: 0xe05050,
    g: [50, 10, 3, 6, 3],
    role: 'จอมกระบี่คริแรง',
    allowedWeapons: ['blade', 'heavy'],
    primaryWeapon: 'blade',
    defaultStyle: 'sword_classic',
  },
  {
    n: 'สายกายา',
    i: '🛡️',
    c: 0x50d070,
    g: [70, 6, 7, 2, 3],
    role: 'แทงก์แนวหน้า',
    allowedWeapons: ['brawl', 'heavy'],
    primaryWeapon: 'brawl',
    defaultStyle: 'shield_xianxia',
  },
  {
    n: 'สายธาตุ',
    i: '🪄',
    c: 0x4aa8ff,
    g: [48, 8, 3, 4, 8],
    role: 'จอมเวทหมู่',
    allowedWeapons: ['arcane', 'talisman'],
    primaryWeapon: 'arcane',
    defaultStyle: 'staff_lotus',
  },
  {
    n: 'สายโอสถ',
    i: '🏺',
    c: 0xff7ac8,
    g: [58, 5, 6, 3, 8],
    role: 'หมอเทวดา & บัฟทีม',
    allowedWeapons: ['talisman', 'arcane'],
    primaryWeapon: 'talisman',
    defaultStyle: 'gourd_jade',
  },
  {
    n: 'สายค่ายกล',
    i: '🏹',
    c: 0xf0a030,
    g: [50, 6, 5, 4, 8],
    role: 'จอมธนูค่ายกล',
    allowedWeapons: ['shooter', 'talisman', 'mech'],
    primaryWeapon: 'shooter',
    defaultStyle: 'bow_runic',
  },
  {
    n: 'สายช่าง',
    i: '🔧',
    c: 0xd8a848,
    g: [54, 6, 5, 4, 7],
    role: 'ช่างกลเสริมทัพ',
    allowedWeapons: ['mech', 'shooter', 'heavy'],
    primaryWeapon: 'mech',
    defaultStyle: 'launcher_rust',
  },
  {
    n: 'สายดาบยักษ์',
    i: '🗡️',
    c: 0xff7838,
    g: [58, 11, 4, 2, 2],
    role: 'จอมดาบผ่าบอส',
    allowedWeapons: ['heavy', 'blade'],
    primaryWeapon: 'heavy',
    defaultStyle: 'greatsword_dragon',
  },
  {
    n: 'สายทวน',
    i: '🔱',
    c: 0x38c8ff,
    g: [54, 9, 4, 4, 3],
    role: 'ขุนพลทวนทะลวงแถว',
    allowedWeapons: ['heavy', 'blade'],
    primaryWeapon: 'heavy',
    defaultStyle: 'halberd_sky',
  },
  {
    n: 'สายปืนกล',
    i: '🔫',
    c: 0xffb444,
    g: [46, 7, 4, 5, 8],
    role: 'พลยิงรัวระยะไกล',
    allowedWeapons: ['shooter', 'mech'],
    primaryWeapon: 'shooter',
    defaultStyle: 'crossbow_dragon',
  },
  {
    n: 'สายนักพรต',
    i: '🪷',
    c: 0xb682ff,
    g: [54, 6, 5, 3, 8],
    role: 'นักพรตยันต์คุ้มกาย',
    allowedWeapons: ['talisman', 'arcane'],
    primaryWeapon: 'talisman',
    defaultStyle: 'bell_spirit',
  },
  {
    n: 'สายหมัดปราณ',
    i: '🦾',
    c: 0xffa040,
    g: [54, 8, 5, 5, 4],
    role: 'ยอดยุทธดูดเลือด',
    allowedWeapons: ['brawl', 'blade'],
    primaryWeapon: 'brawl',
    defaultStyle: 'gauntlet_iron',
  },
  {
    n: 'สายเงา',
    i: '🌙',
    c: 0xc864ff,
    g: [45, 10, 3, 7, 3],
    role: 'มือสังหารปิดฉาก',
    allowedWeapons: ['blade', 'shooter'],
    primaryWeapon: 'blade',
    defaultStyle: 'katana_crimson',
  },
];

export function getAllowedWeaponCategories(ln: number): WeaponCategory[] {
  if (ln < 0 || ln >= LN.length) return ['blade'];
  return LN[ln].allowedWeapons;
}

export function canLineageUseWeaponCategory(ln: number, category: WeaponCategory): boolean {
  if (ln < 0) return category === 'blade';
  if (ln >= LN.length) return false;
  return LN[ln].allowedWeapons.includes(category);
}

export const RH = ['#d8d0bc', '#5ae07a', '#4ab0ff', '#ffd23a'];
export type DiscipleGrade = 0 | 1 | 2 | 3;
export const DISCIPLE_GRADE_ORDER: readonly DiscipleGrade[] = [0, 1, 2, 3];

export interface DiscipleGradeDef {
  grade: DiscipleGrade;
  name: string;
  icon: string;
  color: string;
  coinRate: number;
  essRate: number;
  baseMul: number;
  growthMul: number;
  desc: string;
}

export const DISCIPLE_GRADE_META: Record<DiscipleGrade, DiscipleGradeDef> = {
  0: {
    grade: 0,
    name: 'สามัญ',
    icon: '⚪',
    color: RH[0],
    coinRate: 0.6,
    essRate: 0,
    baseMul: 1.0,
    growthMul: 1.0,
    desc: 'พรสวรรค์พื้นฐาน เติบโตตามมาตรฐานสำนัก',
  },
  1: {
    grade: 1,
    name: 'วิญญาณ',
    icon: '🟢',
    color: RH[1],
    coinRate: 0.25,
    essRate: 0.55,
    baseMul: 1.15,
    growthMul: 1.1,
    desc: 'พรสวรรค์เด่น พลังตั้งต้น +15% · เติบโตต่อเลเวล +10%',
  },
  2: {
    grade: 2,
    name: 'ล้ำค่า',
    icon: '🔵',
    color: RH[2],
    coinRate: 0.11,
    essRate: 0.33,
    baseMul: 1.35,
    growthMul: 1.22,
    desc: 'อัจฉริยะหายาก พลังตั้งต้น +35% · เติบโตต่อเลเวล +22%',
  },
  3: {
    grade: 3,
    name: 'เซียน',
    icon: '🟡',
    color: RH[3],
    coinRate: 0.04,
    essRate: 0.12,
    baseMul: 1.65,
    growthMul: 1.36,
    desc: 'จอมยุทธระดับตำนาน พลังตั้งต้น +65% · เติบโตต่อเลเวล +36%',
  },
};

export function rollDiscipleGrade(
  mode: 'free' | 'coin' | 'ess',
  nextPityCount = 0
): { grade: DiscipleGrade; hitPity: 'immortal' | 'rare' | null } {
  if (mode === 'free') {
    return { grade: 0, hitPity: null };
  }
  if (nextPityCount >= RECRUIT_PITY_IMMORTAL) {
    return { grade: 3, hitPity: 'immortal' };
  }
  const roll = Math.random();
  let rolled: DiscipleGrade = 0;
  if (mode === 'ess') {
    const r1 = DISCIPLE_GRADE_META[1].essRate;
    const r2 = r1 + DISCIPLE_GRADE_META[2].essRate;
    rolled = roll < r1 ? 1 : roll < r2 ? 2 : 3;
  } else {
    const r0 = DISCIPLE_GRADE_META[0].coinRate;
    const r1 = r0 + DISCIPLE_GRADE_META[1].coinRate;
    const r2 = r1 + DISCIPLE_GRADE_META[2].coinRate;
    rolled = roll < r0 ? 0 : roll < r1 ? 1 : roll < r2 ? 2 : 3;
  }
  if (nextPityCount > 0 && nextPityCount % RECRUIT_PITY_RARE === 0 && rolled < 2) {
    return { grade: 2, hitPity: 'rare' };
  }
  return { grade: rolled, hitPity: null };
}

export const TN = ['ศิษย์ฝึกหัด', 'ผู้ฝึกยุทธ', 'ยอดฝีมือ', 'ปรมาจารย์', 'เซียน'];
export const TH = ['#d8d0bc', '#5ae07a', '#4ab0ff', '#c97aff', '#ffd23a'];
export const CP = [10, 30, 60, 99, 1e9];

export const TC = [0x8b6b3d, 0x3aa0ff, 0xff5522, 0x6a1fb0, 0xffd23a];
export const TA = [0x9a7b52, 0x9aa8b8, 0xd94a1e, 0x2a1040, 0xfff0a0];

export const MV = [
  { d: 0.56, cd: 0.85, k: 1 },
  { d: 0.56, cd: 0.85, k: 1 },
  { d: 0.72, cd: 1.1, k: 1.4 },
  { d: 0.48, cd: 0.72, k: 1.15 },
  { d: 0.86, cd: 1.25, k: 0.9 },
  { d: 0.62, cd: 0.92, k: 1.25 },
];

export const CH = [
  { n: 'ฟันไขว้', m: [0, 1, 2] },
  { n: 'พุ่งแทง', m: [3, 0, 4] },
  { n: 'ลมกรด', m: [1, 0, 5, 2] },
  { n: 'พายุหมุน', m: [3, 1, 4] },
  { n: 'ท่าไม้ตาย', m: [0, 5, 4, 2] },
];

export const LINEAGE_CADENCE: Record<number, number> = {
  [-1]: 1.0,  // ศิษย์ฝึกหัด: จังหวะพื้นฐานสมดุล
  0: 0.9,     // สายกระบี่: คล่องแคล่วตามเพลงกระบี่
  1: 1.16,    // สายกายา: แนวหน้ารับดาเมจและอาวุธหนัก
  2: 1.14,    // สายธาตุ: ร่ายเวทปราณธาตุหมู่รุนแรง
  3: 0.92,    // สายโอสถ: ร่ายคล่องตัวเพื่อฮีลและบัฟทีมต่อเนื่อง
  4: 0.86,    // สายค่ายกล: ยิงศรกลรัวต่อเนื่อง
  5: 1.0,     // สายช่าง: ช่างกลประสานอาวุธและหุ่นกล
  6: 1.22,    // สายดาบยักษ์: ฟาดหนักสะท้านปฐพี
  7: 0.96,    // สายทวน: ทิ่มแทงและกวาดระยะกลางรวดเร็ว
  8: 0.82,    // สายปืนกล: ยิงรัวต่อเนื่องไวที่สุด
  9: 0.98,    // สายนักพรต: ร่ายยันต์และสั่นกระดิ่งวิญญาณ
  10: 0.86,   // สายหมัดปราณ: ออกหมัดต่อเนื่องฉับไว
  11: 0.84,   // สายเงา: ฟันสังหารเฉียบคมรวดเร็ว
};

// จำนวนสแต๊กจากการโจมตีปกติเพื่อชาร์จท่าชุดพิเศษของอาวุธ — ปรับให้เวลาชาร์จสมดุลกันทุกสาย
export const LINEAGE_CHARGE_STACKS: Record<number, number> = {
  [-1]: 5,
  0: 6,
  1: 4,
  2: 4,
  3: 6,
  4: 6,
  5: 5,
  6: 4,
  7: 5,
  8: 6,
  9: 5,
  10: 6,
  11: 6,
};

export const LINEAGE_MOVE_SPD: Record<number, number> = {
  [-1]: 0.95,
  0: 1.26,
  1: 0.84,
  2: 0.94,
  3: 1.0,
  4: 1.14,
  5: 0.98,
  6: 0.86,
  7: 1.06,
  8: 1.1,
  9: 0.98,
  10: 1.2,
  11: 1.3,
};

export const LINEAGE_CH: Record<number, { n: string; m: number[] }[]> = {
  [-1]: [
    { n: 'พื้นฐานคู่', m: [0, 1] },
    { n: 'แทงฝึกหัด', m: [0, 3] },
    { n: 'ฟันลงหัดใหม่', m: [1, 0, 2] },
  ],
  0: [
    { n: 'เพลงกระบี่สายลม', m: [0, 1, 3] },
    { n: 'ทะลวงจันทรา', m: [3, 1, 5] },
    { n: 'พายุสังหาร', m: [0, 3, 4, 5] },
    { n: 'ผ่าเมฆไร้เงา', m: [1, 3, 2] },
  ],
  1: [
    { n: 'ค่ายเหล็กทลาย', m: [0, 3, 2] },
    { n: 'ขุนเขาตั้งมั่น', m: [1, 0, 2] },
    { n: 'กระแทกพยัคฆ์', m: [3, 2, 5] },
  ],
  2: [
    { n: 'ศรธาตุต่อเนื่อง', m: [0, 1, 3] },
    { n: 'เรียกฟ้าประทาน', m: [0, 3, 2] },
    { n: 'ร่ายเวทเบญจธาตุ', m: [1, 0, 5] },
  ],
  3: [
    { n: 'หยกพริ้วสาดคลื่น', m: [0, 1, 5] },
    { n: 'กลั่นโอสถฟื้นปราณ', m: [1, 0, 2] },
    { n: 'พัดบุปผาอ่อนโยน', m: [0, 5, 1] },
  ],
  4: [
    { n: 'ยิงซ้ำฉับไว', m: [0, 1, 0] },
    { n: 'ศรเจาะค่ายกล', m: [3, 0, 2] },
    { n: 'ระดมยิงหนุน', m: [1, 3, 5] },
  ],
  5: [
    { n: 'ยิงปืนกลเก่า', m: [0, 1, 2] },
    { n: 'ปล่อยหุ่นประจัญบาน', m: [3, 0, 2] },
    { n: 'ระดมยิงปืนครก', m: [1, 3, 5] },
  ],
  6: [
    { n: 'ผ่าพสุธาสองจังหวะ', m: [0, 1, 2] },
    { n: 'สะบั้นปฐพีมังกร', m: [1, 2, 5] },
    { n: 'พายุคมดาบยักษ์', m: [0, 4, 2] },
  ],
  7: [
    { n: 'แทงสามทวนทะลวง', m: [3, 0, 1] },
    { n: 'กวาดง้าวเมฆา', m: [1, 3, 4] },
    { n: 'ทวนมังกรผงาดฟ้า', m: [3, 2, 5] },
  ],
  8: [
    { n: 'ชุดกระสุนต่อเนื่อง', m: [0, 1, 0] },
    { n: 'ระดมยิงเจาะเกราะ', m: [3, 1, 2] },
    { n: 'ห่าฝนเหล็กกล้า', m: [1, 4, 5] },
  ],
  9: [
    { n: 'สั่นกระดิ่งสยบมาร', m: [0, 1, 2] },
    { n: 'ยันต์วิญญาณคุ้มภัย', m: [1, 0, 4] },
    { n: 'วงแหวนปราณศักดิ์สิทธิ์', m: [3, 2, 5] },
  ],
  10: [
    { n: 'หมัดรัวปราณคลั่ง', m: [0, 1, 3] },
    { n: 'อัปเปอร์คัตทลายหิน', m: [0, 5, 2] },
    { n: 'พายุหมัดมังกร', m: [1, 3, 4] },
  ],
  11: [
    { n: 'เฉือนเงาสองคม', m: [0, 1, 3] },
    { n: 'จู่โจมจันทร์เสี้ยว', m: [3, 1, 4] },
    { n: 'ปลิดชีพไร้ร่องรอย', m: [3, 2, 5] },
  ],
};

export function pickLineageCombo(ln: number): number[] {
  const pool = LINEAGE_CH[ln] || LINEAGE_CH[-1];
  return pool[(Math.random() * pool.length) | 0].m;
}

export const LN_MOVES: Record<number, string[]> = {
  [-1]: ['ฟันดาบขวา', 'ฟันดาบซ้าย', 'กระโดดฟันหนัก', 'พุ่งแทงตรง', 'ฟันไขว้พื้นฐาน', 'เสยดาบขึ้นฟ้า'],
  0: ['ฟันกระบี่ขวา', 'ตวัดกระบี่ซ้าย', 'ผ่าเมฆลงทัณฑ์', 'พุ่งแทงจุดตาย', 'พายุกระบี่หมุน', 'เสยกระบี่ทะยานฟ้า'],
  1: ['ฟาดโล่ขวา', 'กวาดโล่ซ้าย', 'ทุบโล่ปฐพี', 'พุ่งโล่กระแทก', 'กวาดล้างแปดทิศ', 'โล่สะท้านพยัคฆ์'],
  2: ['ซัดศรปราณธาตุ', 'กวาดคลื่นวารี', 'เรียกอัสนีฟาด', 'ลำแสงดาราพุ่ง', 'ร่ายวงแหวนธาตุ', 'ปะทุเพลิงสุริยัน'],
  3: ['สะบัดคลื่นโอสถ', 'พัดหมอกหยกซ้าย', 'น้ำเต้ากดปราณ', 'เข็มปราณเจาะจุด', 'รำหมอกบุปผา', 'ชูโอสถฟื้นฟ้า'],
  4: ['ยิงศรกลเร็ว', 'ยิงศรคู่แฝด', 'ระดมศรขึ้นฟ้า', 'เล็งศรเจาะเกราะ', 'กางค่ายกลศร', 'ศรอัสนีหนักหน่วง'],
  5: ['ยิงเครื่องยิงเก่า', 'ปล่อยหุ่นกลจู่โจม', 'ยิงปืนครกถล่มพื้น', 'ยิงแรงดันเจาะเกราะ', 'ระดมยิงเฟืองรอบทิศ', 'มหาปืนใหญ่โบราณ'],
  6: ['เหวี่ยงดาบยักษ์ขวา', 'กวาดดาบยักษ์ซ้าย', 'สับดาบผ่าปฐพี', 'พุ่งกระแทกสันดาบ', 'พายุควงดาบยักษ์', 'ท่าดาบมังกรทะลายฟ้า'],
  7: ['กวาดทวนขวา', 'สะบัดด้ามทวนซ้าย', 'พุ่งฟาดทวนอัสนี', 'แทงทวนเจ็ดดารา', 'ควงทวนแปดทิศ', 'ทวนสวรรค์ทลายค่าย'],
  8: ['ยิงนัดเร็ว', 'สลับยิงคู่', 'ยิงปืนหนักระเบิด', 'เล็งยิงเจาะจุดตาย', 'กราดยิงกวาดแถว', 'ปืนกลมหาประลัย'],
  9: ['สั่นกระดิ่งคลื่นวิญญาณ', 'ซัดยันต์ปราณซ้าย', 'ตราผนึกกดฟ้า', 'เข็มปราณยันต์พุ่ง', 'ร่ายมณฑลศักดิ์สิทธิ์', 'อัญเชิญแสงเทวะ'],
  10: ['หมัดตรงขวา', 'หมัดฮุคซ้าย', 'ทุบหมัดปฐพี', 'ศอกพุ่งปราณทลาย', 'พายุหมัดหมุน', 'หมัดเสยพยัคฆ์ฟ้า'],
  11: ['ฟันเงาขวา', 'เฉือนเงาซ้าย', 'ฟันผ่าเงาจันทรา', 'เร้นกายแทงจุดตาย', 'พายุคมมีดเงา', 'ปลิดชีพเงาจันทร์'],
};

export const ZCOLS = [
  0xeeeeee, // 0: Cloud Meadow
  0x80d8c0, // 1: Gale Bamboo
  0xe8683a, // 2: Abyssal Flame
  0x9a5ae0, // 3: Dragon Peak
  0x54b8ff, // 4: Astral Abyss
  0xff5d9e, // 5: Crimson Rift
  0xffc845, // 6: Golden Ruin
  0x70f088, // 7: Jade Void
];
export const AUC = [0, 0x66e0ff, 0xa0ff70, 0xffd23a, 0xff6adf, 0xff4040, 0xffffff];
export const RSM = [6, 8, 11, 14];
export const RSB = [14, 18, 24, 30];

export function getMinionRespawnSec(zoneIdx: number): number {
  const z = Math.max(0, zoneIdx | 0);
  if (z <= 3) return RSM[z];
  return Math.min(18, RSM[3] + (z - 3) * 2);
}

export function getBossRespawnSec(zoneIdx: number): number {
  const z = Math.max(0, zoneIdx | 0);
  if (z <= 3) return RSB[z];
  return Math.min(42, RSB[3] + (z - 3) * 4);
}
export const LR = ['Lv.1–15', 'Lv.16–35', 'Lv.36–60', 'Lv.61–90'];

export function getDiscipleExpNeed(lv: number): number {
  const safeLv = Math.max(1, Math.round(lv || 1));
  if (safeLv < 10) {
    return Math.max(45, Math.round(50 + safeLv * 36 + safeLv * safeLv * 1.4));
  }
  return Math.max(45, Math.round(80 + safeLv * 50 + safeLv * safeLv * 2.15));
}

export const DISCIPLE_QUEST_VER = 2;

export function getDiscipleQuestBonus(lv: number): { exp: number; gems: number } {
  const safeLv = Math.max(1, Math.round(lv || 1));
  const need = getDiscipleExpNeed(safeLv);
  const exp =
    safeLv < 5
      ? Math.max(15, Math.round(need * 0.35))
      : safeLv < 10
        ? Math.max(25, Math.round(need * 0.22))
        : Math.min(480, Math.max(40, Math.round(need * 0.14)));
  const gems = Math.min(18, 2 + Math.floor(safeLv / 6));
  return { exp, gems };
}

function getMaxReachableIsland(lv: number, unlockedIslands: number): number {
  const cap = Math.max(0, Math.floor(unlockedIslands || 1) - 1);
  let maxZ = 0;
  for (let zi = 1; zi <= cap; zi++) {
    if (lv >= zoneUnlockLv(zi)) maxZ = zi;
    else break;
  }
  return maxZ;
}

function pickQuestText(items: readonly string[]): string {
  return items[(Math.random() * items.length) | 0] ?? items[0];
}

export function rollDisciplePersonalQuest(
  d: Pick<DiscipleData, 'lv' | 'ln' | 't' | 'isl'>,
  unlockedIslands = 1,
  opts?: { hasFarm?: boolean; prevKind?: DiscipleQuestKind; forceSwitch?: boolean; prevTitle?: string }
): DisciplePersonalQuest {
  const lv = Math.max(1, Math.round(d.lv || 1));
  const ln = d.ln ?? -1;
  const hasFarm = opts?.hasFarm ?? false;
  const prevKind = opts?.prevKind;
  const rewardGems = getDiscipleQuestBonus(lv).gems;

  const isWorkerRole = lv < 5 || ln < 0 || ln === 5;
  if (isWorkerRole) {
    const basePool: DiscipleQuestKind[] = hasFarm
      ? ['wood', 'stone', 'water', 'herb']
      : ['wood', 'stone', 'water'];
    const filtered = prevKind && basePool.length > 1 ? basePool.filter((k) => k !== prevKind) : basePool;
    const kind = filtered[(Math.random() * filtered.length) | 0] ?? basePool[0];
    const isLightRes = kind === 'water' || kind === 'herb';

    let target: number;
    if (lv <= 4) {
      target = (isLightRes ? 2 : 3) + (lv - 1) * 2;
    } else if (ln < 0) {
      target = isLightRes
        ? 8 + Math.min(20, (lv - 5) * 2)
        : 10 + Math.min(24, (lv - 5) * 3);
    } else {
      // Steward / artisan (ln === 5): smooth monotonic progression, never soft-locked on combat
      target = isLightRes
        ? Math.min(110, Math.round(7 + (lv - 4) * 1.6 + Math.floor(lv / 15) * 4))
        : Math.min(160, Math.round(10 + (lv - 4) * 2.2 + Math.floor(lv / 15) * 6));
    }

    const fmtT = target.toLocaleString('en');
    const isSteward = ln === 5 && lv >= 5;
    if (kind === 'wood') {
      const title = isSteward
        ? pickQuestText([
            `คัดไม้ซ่อมตำหนัก ${fmtT} ท่อน`,
            `แปรรูปไม้ก่อสร้าง ${fmtT} ท่อน`,
            `จัดหาเสาไม้สำนัก ${fmtT} ท่อน`,
          ])
        : pickQuestText([
            `ตัดไม้หล่อหลอมกาย ${fmtT} ท่อน`,
            `หาฟืนเติมเตาโอสถ ${fmtT} ท่อน`,
            `ฝึกกำลังแขนตัดไม้ ${fmtT} ท่อน`,
          ]);
      return { kind, title, icon: '🪵', cur: 0, target, rewardGems, ver: DISCIPLE_QUEST_VER };
    }
    if (kind === 'stone') {
      const title = isSteward
        ? pickQuestText([
            `สกัดศิลาสร้างค่ายกล ${fmtT} ก้อน`,
            `ขนศิลาเสริมรากฐาน ${fmtT} ก้อน`,
            `เจียระไนศิลาวิญญาณ ${fmtT} ก้อน`,
          ])
        : pickQuestText([
            `สกัดศิลาฝึกจิต ${fmtT} ก้อน`,
            `ขนศิลาปูทางสำนัก ${fmtT} ก้อน`,
            `ฝึกปราณสกัดศิลา ${fmtT} ก้อน`,
          ]);
      return { kind, title, icon: '🪨', cur: 0, target, rewardGems, ver: DISCIPLE_QUEST_VER };
    }
    if (kind === 'herb') {
      const title = isSteward
        ? pickQuestText([
            `เก็บเกี่ยวสมุนไพรทิพย์ ${fmtT} รอบ`,
            `ดูแลแปลงข้าววิญญาณ ${fmtT} รอบ`,
          ])
        : pickQuestText([
            `เก็บสมุนไพรบำรุงกาย ${fmtT} รอบ`,
            `ช่วยเก็บเกี่ยวพืชผล ${fmtT} รอบ`,
          ]);
      return { kind, title, icon: '🌾', cur: 0, target, rewardGems, ver: DISCIPLE_QUEST_VER };
    }
    const title = isSteward
      ? pickQuestText([
          `ตักน้ำพุหล่อเลี้ยงแปลง ${fmtT} ถัง`,
          `ลำเลียงน้ำปราณคลังหลวง ${fmtT} ถัง`,
        ])
      : pickQuestText([
          `ตักน้ำพุปราณฝึกจิต ${fmtT} ถัง`,
          `ตักน้ำใสบำรุงตบะ ${fmtT} ถัง`,
          `ลำเลียงน้ำพุเข้าสำนัก ${fmtT} ถัง`,
        ]);
    return { kind: 'water', title, icon: '💧', cur: 0, target, rewardGems, ver: DISCIPLE_QUEST_VER };
  }

  // Combat disciples (ln >= 0, ln !== 5, lv >= 5): always pick a zone reachable at this disciple's level
  const maxReachable = getMaxReachableIsland(lv, unlockedIslands);
  const minZ = Math.max(0, maxReachable - 1);
  const z = maxReachable <= 0 ? 0 : minZ + ((Math.random() * (maxReachable - minZ + 1)) | 0);
  const zName = zoneTitle(z);

  const bossChance = lv < 8 ? 0 : prevKind === 'kill' ? 0.34 : prevKind === 'boss' ? 0.1 : 0.24;
  const pickBoss =
    lv >= 8 && opts?.forceSwitch && (prevKind === 'kill' || prevKind === 'boss')
      ? prevKind === 'kill'
      : Math.random() < bossChance;
  if (pickBoss) {
    const target = Math.min(5, 1 + Math.floor(Math.max(0, lv - 8) / 20));
    const title = pickQuestText([
      `ร่วมสยบจ้าวอสูร (${zName}) ${target} ครั้ง`,
      `ท้าดวลจ้าวอสูร (${zName}) ${target} ครั้ง`,
      `พิชิตจ้าวอสูร (${zName}) ${target} ครั้ง`,
    ]);
    return {
      kind: 'boss',
      title,
      icon: '👹',
      cur: 0,
      target,
      islandIdx: z,
      rewardGems,
      ver: DISCIPLE_QUEST_VER,
    };
  }

  const target = Math.min(160, Math.round(10 + (lv - 5) * 2.8));
  const fmtT = target.toLocaleString('en');
  const killTitles = [
    `ปราบอสูรบน ${zName} ${fmtT} ตัว`,
    `ลาดตระเวนกำจัดอสูร (${zName}) ${fmtT} ตัว`,
    `กวาดล้างสมุนอสูร (${zName}) ${fmtT} ตัว`,
  ];
  const filteredKillTitles = opts?.prevTitle
    ? killTitles.filter((t) => t !== opts.prevTitle)
    : killTitles;
  const title = pickQuestText(filteredKillTitles.length ? filteredKillTitles : killTitles);
  return {
    kind: 'kill',
    title,
    icon: '⚔️',
    cur: 0,
    target,
    islandIdx: z,
    rewardGems,
    ver: DISCIPLE_QUEST_VER,
  };
}

export function ensureDiscipleQuest(
  d: DiscipleData,
  unlockedIslands = 1,
  opts?: { hasFarm?: boolean }
): DisciplePersonalQuest {
  const q = d.quest;
  const legacyKind = q?.kind as string | undefined;
  const lv = Math.max(1, Math.round(d.lv || 1));
  const ln = d.ln ?? -1;
  const isLegacy = legacyKind === 'bone' || legacyKind === 'hide';

  if (q && q.target > 0 && q.kind && q.title && !isLegacy) {
    if (q.cur >= q.target) {
      q.cur = q.target;
      if (q.ver !== DISCIPLE_QUEST_VER) q.ver = DISCIPLE_QUEST_VER;
      if (q.rewardGems == null) q.rewardGems = getDiscipleQuestBonus(lv).gems;
      return q;
    }

    const isGather = q.kind === 'wood' || q.kind === 'stone' || q.kind === 'water' || q.kind === 'herb';
    const isCombat = q.kind === 'kill' || q.kind === 'boss';
    const isWorkerRole = lv < 5 || ln < 0 || ln === 5;
    const maxReachable = getMaxReachableIsland(lv, unlockedIslands);

    const valid =
      !(q.kind === 'herb' && opts?.hasFarm === false) &&
      !(isWorkerRole && isCombat) &&
      !(!isWorkerRole && isGather) &&
      !(isCombat && q.islandIdx != null && (q.islandIdx > maxReachable || q.islandIdx >= Math.max(1, unlockedIslands))) &&
      !(lv < 5 && q.target > 16) &&
      !(isWorkerRole && q.target > 180) &&
      !(q.kind === 'kill' && q.target > 180) &&
      !(q.kind === 'boss' && q.target > 6);

    if (valid && q.ver === DISCIPLE_QUEST_VER) {
      q.cur = Math.max(0, Math.min(q.target, Math.floor(q.cur || 0)));
      if (q.rewardGems == null) q.rewardGems = getDiscipleQuestBonus(lv).gems;
      return q;
    }

    if (valid && q.ver !== DISCIPLE_QUEST_VER) {
      const ratio = Math.max(0, Math.min(0.99, (q.cur || 0) / Math.max(1, q.target)));
      const next = rollDisciplePersonalQuest(d, unlockedIslands, { hasFarm: opts?.hasFarm });
      next.cur = Math.min(Math.max(0, next.target - 1), Math.floor(ratio * next.target));
      d.quest = next;
      return next;
    }
  }

  d.quest = rollDisciplePersonalQuest(d, unlockedIslands, { hasFarm: opts?.hasFarm });
  return d.quest;
}

export function fmtMonsterRespawn(sec: number): string {
  const totalSec = Math.max(0, Math.ceil(sec));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h} ชม. ${m} น. ${s} วิ`;
  if (m > 0) return `${m} น. ${s} วิ`;
  return `${s} วิ`;
}

export function zoneUnlockLv(i: number): number {
  if (i <= 0) return 1;
  if (i === 1) return 16;
  if (i === 2) return 36;
  if (i === 3) return 61;
  return 61 + (i - 3) * 30;
}

export function zoneLvRange(i: number): string {
  const min = zoneUnlockLv(i);
  const max = zoneUnlockLv(i + 1) - 1;
  return `Lv.${min}–${max}`;
}

const ENDLESS_ZONE_NAMES = [
  'หุบเหวหมอกนิรันดร์',
  'สุสานดาราอสูร',
  'วิหารอสูรไร้กาล',
  'บัลลังก์เมฆาทมิฬ',
  'เขตแดนสุญญตา',
];

export function zoneTitle(i: number): string {
  const base = ['ทุ่งหญ้าเมฆา', 'ป่าไผ่วายุ', 'บึงเพลิงอสูร', 'ยอดเขาจ้าวอสูร'];
  if (i < base.length) return base[i];
  const nm = ENDLESS_ZONE_NAMES[(i - 4) % ENDLESS_ZONE_NAMES.length];
  return `${nm} ชั้น ${i + 1}`;
}

export const DEC = [9, 10, 11, 12, 13, 14, 21, 22, 23, 24, 25, 27];
export const FN = (t: number) => t === 4 || (t >= 35 && t <= 39);
export const DSZ: Record<number, number> = {
  9: 0.36,
  10: 0.42,
  11: 0.26,
  12: 0.3,
  13: 0.27,
  14: 0.42,
  21: 0.42,
  22: 0.3,
  23: 0.36,
  24: 0.45,
  25: 0.22,
};

export const N4: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

export const HTR: Record<number, [number, number]> = {
  4: [40, 120],
  35: [45, 120],
  36: [60, 180],
  39: [60, 180],
  38: [90, 240],
  37: [90, 240],
};

export const HTF = (t: number, L: number) => {
  const r = HTR[t] || [6, 6];
  return (r[0] + (r[1] - r[0]) * Math.min(1, Math.max(0, (L - 1) / 29))) * 0.36;
};

export const NB: Record<number, { c: number; m: Record<string, number> }> = {
  4: { c: 70, m: { w: 5, s: 5, dt: 4, wa: 3 } },
  35: { c: 100, m: { w: 5, s: 5, dt: 5, wa: 5 } },
  36: { c: 140, m: { w: 6, s: 6, dt: 6, wa: 6 } },
  37: { c: 170, m: { w: 7, s: 7, dt: 7, wa: 7, e: 1 } },
  38: { c: 230, m: { w: 9, s: 9, dt: 9, wa: 9, e: 2 } },
  39: { c: 120, m: { w: 6, s: 6, dt: 6, wa: 6 } },
};

export const NBIC: Record<string, string> = {
  c: '🪙',
  w: '🪵',
  s: '🪨',
  dt: '🟤',
  wa: '💧',
  e: '🔮',
};

export const LND: Record<number, string> = {
  [-1]: 'ศิษย์ใหม่ (Lv.1–4) — ช่วยงานสำนักและฝึกบนลานฝึกใหญ่ ก่อนปลุก 1 ใน 12 สายอาชีพที่ Lv.5',
  0: '⚔️ สายกระบี่: ยอดนักรบศาสตราคมและอาวุธหนัก คริแรงเฉียบคม ฟาดฟันสมุนและปิดฉากบอส',
  1: '🛡️ สายกายา: แนวหน้าถึกทน ใช้ยุทธภัณฑ์ประชิดและอาวุธหนัก กางเกราะ ฟื้นตัว และช่วยหา 🪙',
  2: '🪄 สายธาตุ: จอมเวทศาสตราปราณธาตุและของขลัง โจมตีหมู่รุนแรงและถล่มทั้งสนามด้วยเพลิงสุริยัน',
  3: '🏺 สายโอสถ: หมอเทวดาผู้ใช้ของขลังเซียนและปราณธาตุ ฮีลเลือดทั้งกลุ่มและมอบบัฟตีแรง',
  4: '🏹 สายค่ายกล: พลธนูและค่ายกล ใช้ศาสตรายิง ของขลัง และจักรกล ตั้งป้อมยิงและผลิต 🪵/🪨',
  5: '🔧 สายช่าง: ช่างกลสารพัดประโยชน์ — สำนักเร่งสร้าง/เก็บ/ตลาด/โรงหลอม; ออกรบยิงซ่อมทีมและลดดาเมจปาร์ตี้',
  6: '🗡️ สายดาบยักษ์: จอมดาบอาวุธหนักและศาสตราคม ฟาดบอสแรงเป็นพิเศษและทุบสะท้านปฐพี',
  7: '🔱 สายทวน: ขุนพลทวนทะลวงแถว ใช้ได้ทั้งอาวุธหนักและศาสตราคม คริสูงและแทงทะลุหลายเป้า',
  8: '🔫 สายปืนกล: มือปืนศาสตรายิงและจักรกล ยิงรัวต่อเนื่องไวที่สุด พร้อมบัฟทีมและถล่มหมู่',
  9: '🪷 สายนักพรต: นักพรตอัญเชิญของขลังเซียนและปราณธาตุ กางมณฑลเกราะคุ้มกายและผนึกอสูร',
  10: '🦾 สายหมัดปราณ: ยอดยุทธยุทธภัณฑ์ประชิดและศาสตราคม ออกหมัดไว ดูดเลือดและยืนหยัดกลางศึก',
  11: '🌙 สายเงา: มือสังหารสายความเร็ว ใช้ได้ทั้งศาสตราคมและศาสตรายิง ปิดฉากศัตรูเลือดน้อยในพริบตา',
};

export const SKILL_UNLOCK_LVS = {
  passive: 1,
  s1: 1,
  s2: 1,
  s3: 1,
  ult: 1,
} as const;

export const NOVICE_PASSIVE: LineageSkillDef = {
  slot: 'passive',
  badge: 'ติดตัว',
  name: 'จิตยุทธพื้นฐาน',
  icon: '🥋',
  unlockLv: 1,
  cd: 0,
  mul: 1,
  moveId: 0,
  desc: 'ช่วยงานเก็บทรัพยากร/ก่อสร้างในสำนักและฝึกพื้นฐาน เพื่อปลุก 1 ใน 12 สายอาชีพที่ Lv.5',
};

export const LINEAGE_KITS: Record<
  number,
  {
    passive: LineageSkillDef;
    actives: [LineageSkillDef, LineageSkillDef, LineageSkillDef, LineageSkillDef];
  }
> = {
  0: {
    passive: {
      slot: 'passive',
      badge: 'ติดตัว',
      name: 'จิตกระบี่สังหาร',
      icon: '🗡️',
      unlockLv: 1,
      cd: 0,
      mul: 1,
      moveId: 0,
      desc: 'โอกาสคริ +16% (เพิ่มตาม SPD) · คริแรง ×2.15',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'ดรรชนีกระบี่ทลาย',
        icon: '⚡',
        unlockLv: 1,
        cd: 20,
        mul: 1.5,
        critBonus: 0.2,
        moveId: 3,
        desc: 'พุ่งแทงจุดตาย สร้างความเสียหาย 150% และเพิ่มโอกาสคริ +20%',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'กระบี่เงาจันทร์',
        icon: '🌙',
        unlockLv: 1,
        cd: 34,
        mul: 2.2,
        maxTargets: 2,
        critBonus: 0.15,
        moveId: 1,
        desc: 'ฟาดฟันคลื่นกระบี่ 220% กระแทกศัตรูสูงสุด 2 เป้าหมาย (คริ +15%)',
      },
      {
        slot: 's3',
        badge: '3',
        name: 'พายุหมื่นกระบี่',
        icon: '🌪️',
        unlockLv: 1,
        cd: 52,
        mul: 2.95,
        maxTargets: 4,
        critBonus: 0.45,
        moveId: 4,
        desc: 'ปล่อยพายุกระบี่โจมตีหมู่สูงสุด 4 เป้าหมาย 295% (คริ +45%)',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'กระบี่สวรรค์ผ่าเมฆ',
        icon: '☄️',
        unlockLv: 1,
        cd: 84,
        mul: 4.65,
        maxTargets: 3,
        bossMul: 1.25,
        guaranteeCrit: true,
        moveId: 2,
        desc: 'เรียกกระบี่สวรรค์ฟาดผ่า 465% (แรง ×1.25 ใส่บอส · คริ 100%)',
      },
    ],
  },
  1: {
    passive: {
      slot: 'passive',
      badge: 'ติดตัว',
      name: 'กายาเหล็กไหล',
      icon: '🛡️',
      unlockLv: 1,
      cd: 0,
      mul: 1,
      moveId: 0,
      desc: 'ยืนแนวหน้ารับดาเมจเบาลง 15% และช่วยหา 🪙 เมื่ออยู่สำนัก',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'โล่ผ่าศิลา',
        icon: '🛡️',
        unlockLv: 1,
        cd: 22,
        mul: 1.5,
        selfHealPct: 0.08,
        moveId: 1,
        desc: 'กระแทกโล่หนัก 150% พร้อมฟื้นฟู HP ตัวเอง 8%',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'ขุนเขากดทับ',
        icon: '⛰️',
        unlockLv: 1,
        cd: 38,
        mul: 2.15,
        maxTargets: 3,
        shieldSec: 4,
        moveId: 2,
        desc: 'ทุบโล่ปฐพีหมู่ 3 ตัว 215% + กางเกราะกายาลดดาเมจ 45% นาน 4 วิ',
      },
      {
        slot: 's3',
        badge: '3',
        name: 'กวาดล้างแปดทิศ',
        icon: '🌀',
        unlockLv: 1,
        cd: 54,
        mul: 2.9,
        maxTargets: 4,
        selfHealPct: 0.15,
        moveId: 4,
        desc: 'หมุนโล่พยัคฆ์หมู่ 4 ตัว 290% และฟื้นฟู HP ตัวเอง 15%',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'กายาเทพอมตะ',
        icon: '🔱',
        unlockLv: 1,
        cd: 85,
        mul: 4.45,
        maxTargets: 5,
        selfHealPct: 0.28,
        shieldSec: 6,
        moveId: 5,
        desc: 'ระเบิดคลื่นโล่กายาหมู่ 5 ตัว 445% · ฟื้น HP 28% + เกราะแกร่ง 6 วิ',
      },
    ],
  },
  2: {
    passive: {
      slot: 'passive',
      badge: 'ติดตัว',
      name: 'ปราณธาตุนิรันดร์',
      icon: '🔮',
      unlockLv: 1,
      cd: 0,
      mul: 1,
      moveId: 0,
      desc: 'เสริมพลังโจมตีจากค่าปราณ +55% และฟาดสมุนกระจาย 3 เป้าหมาย',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'ศรอัคคีเผาผลาญ',
        icon: '🔥',
        unlockLv: 1,
        cd: 22,
        mul: 1.6,
        maxTargets: 2,
        critBonus: 0.1,
        moveId: 3,
        desc: 'ยิงปราณอัคคี 160% เผาผลาญศัตรูสูงสุด 2 เป้าหมาย (คริ +10%)',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'สายฟ้าฟาดปฐพี',
        icon: '⚡',
        unlockLv: 1,
        cd: 36,
        mul: 2.4,
        maxTargets: 4,
        critBonus: 0.2,
        moveId: 2,
        desc: 'เรียกอัสนีฟาดหมู่ 4 เป้าหมาย 240% (โอกาสคริ +20%)',
      },
      {
        slot: 's3',
        badge: '3',
        name: 'วงแหวนห้าธาตุ',
        icon: '🌐',
        unlockLv: 1,
        cd: 55,
        mul: 3.3,
        maxTargets: 5,
        bossMul: 1.15,
        critBonus: 0.25,
        moveId: 4,
        desc: 'ร่ายมหาเวท 5 ธาตุ โจมตีหมู่ 5 ตัว 330% (บอส ×1.15 · คริ +25%)',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'เพลิงสุริยันพวยพุ่ง',
        icon: '☀️',
        unlockLv: 1,
        cd: 88,
        mul: 5.4,
        maxTargets: 6,
        bossMul: 1.2,
        critBonus: 0.35,
        moveId: 5,
        desc: 'เรียกดาวเพลิงสุริยันถล่ม 6 ตัว 540% (บอส ×1.20 · คริ +35%)',
      },
    ],
  },
  3: {
    passive: {
      slot: 'passive',
      badge: 'ติดตัว',
      name: 'กลิ่นอายโอสถเซียน',
      icon: '🌿',
      unlockLv: 1,
      cd: 0,
      mul: 1,
      moveId: 0,
      desc: 'ฟื้นฟู HP เพื่อนร่วมทีมบนเกาะทุกวินาที + บัฟดาเมจทีมสูงสุด +40%',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'ปราณหยกบริสุทธิ์',
        icon: '💚',
        unlockLv: 1,
        cd: 24,
        mul: 1.45,
        teamHealPct: 0.1,
        moveId: 1,
        desc: 'ซัดคลื่นโอสถ 145% พร้อมฟื้น HP เพื่อนร่วมทีมทั้งเกาะ 10%',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'หมอกบุปผาร่ายรำ',
        icon: '🌸',
        unlockLv: 1,
        cd: 40,
        mul: 2.05,
        maxTargets: 3,
        teamHealPct: 0.14,
        moveId: 4,
        desc: 'ปล่อยหมอกโอสถหมู่ 3 ตัว 205% และฮีลทั้งทีมบนเกาะ 14%',
      },
      {
        slot: 's3',
        badge: '3',
        name: 'น้ำเต้าเทพกดข่ม',
        icon: '🏺',
        unlockLv: 1,
        cd: 56,
        mul: 2.8,
        maxTargets: 4,
        teamAtkBuffSec: 6,
        moveId: 2,
        desc: 'พลังน้ำเต้าทอง 4 ตัว 280% + มอบบัฟทีมตีแรงขึ้น 6 วินาที',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'แสงโอสถฟื้นฟ้า',
        icon: '✨',
        unlockLv: 1,
        cd: 88,
        mul: 4.15,
        maxTargets: 5,
        teamHealPct: 0.3,
        teamAtkBuffSec: 8,
        moveId: 5,
        desc: 'ชำระล้างทั้งสนาม 415% · ฮีลทั้งทีม 30% HP + บัฟตีแรง 8 วินาที',
      },
    ],
  },
  4: {
    passive: {
      slot: 'passive',
      badge: 'ติดตัว',
      name: 'กลไกค่ายกลเซียน',
      icon: '⚙️',
      unlockLv: 1,
      cd: 0,
      mul: 1,
      moveId: 0,
      desc: 'ตั้งป้อมกลช่วยรบ เสริมโจมตีจากพลังปราณ +60% และผลิต 🪵/🪨 ที่สำนัก',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'ศรกลคู่พิฆาต',
        icon: '🏹',
        unlockLv: 1,
        cd: 21,
        mul: 1.6,
        bossMul: 1.15,
        moveId: 3,
        desc: 'ยิงศรกลเจาะเกราะ 160% (แรง ×1.15 ใส่บอส)',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'ฝนธนูทลายค่าย',
        icon: '🌧️',
        unlockLv: 1,
        cd: 36,
        mul: 2.3,
        maxTargets: 4,
        moveId: 2,
        desc: 'ระดมฝนธนูจากป้อมกลถล่มสูงสุด 4 เป้าหมาย 230%',
      },
      {
        slot: 's3',
        badge: '3',
        name: 'ค่ายกลพายุศร',
        icon: '🌩️',
        unlockLv: 1,
        cd: 56,
        mul: 3.1,
        maxTargets: 5,
        teamAtkBuffSec: 6,
        moveId: 4,
        desc: 'กางค่ายกลธนูสายฟ้า 5 ตัว 310% + เสริมพลังโจมตีทีม 6 วินาที',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'ศรอัสนีสะท้านฟ้า',
        icon: '🌠',
        unlockLv: 1,
        cd: 86,
        mul: 4.95,
        maxTargets: 5,
        bossMul: 1.25,
        critBonus: 0.35,
        moveId: 5,
        desc: 'ยิงมหาศรอัสนีผ่าปฐพี 495% (แรง ×1.25 ใส่บอส · คริ +35%)',
      },
    ],
  },
  5: {
    passive: {
      slot: 'passive',
      badge: 'ติดตัว',
      name: 'ศาสตร์ช่างกลเซียน',
      icon: '🔧',
      unlockLv: 1,
      cd: 0,
      mul: 1,
      moveId: 0,
      desc: 'สำนัก: สร้าง/เก็บไว · บัฟโรงหลอม/ตลาด/เรือนหมอ | ศึก: ATK +55% ปราณ · รับเบา -10% · ออร่าเกราะทีม -15% · ตีซ่อม HP ตน 2.5%/ทีม 2% · CD -10%',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'กระสุนสนิมทะลวงศึก',
        icon: '🧨',
        unlockLv: 1,
        cd: 23,
        mul: 1.55,
        maxTargets: 2,
        selfHealPct: 0.08,
        moveId: 1,
        desc: 'ยิงเครื่องยิง 155% ใส่ 2 เป้า + ฟื้น HP ตน 8% (สำนัก: เก็บ/สร้างไว)',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'ปล่อยหุ่นกลซ่อมบำรุง',
        icon: '🤖',
        unlockLv: 1,
        cd: 38,
        mul: 2.15,
        maxTargets: 3,
        teamHealPct: 0.08,
        moveId: 2,
        desc: 'ส่งหุ่นกลระเบิด 215% (3 เป้า) + ฮีลทีม 8% (สำนัก: เร่งตลาด/สมุนไพร)',
      },
      {
        slot: 's3',
        badge: '3',
        name: 'ป้อมปืนกลพิทักษ์สำนัก',
        icon: '⚙️',
        unlockLv: 1,
        cd: 56,
        mul: 2.9,
        maxTargets: 4,
        shieldSec: 4,
        teamAtkBuffSec: 5,
        moveId: 4,
        desc: 'ระดมยิงเฟือง 4 เป้า 290% · เกราะ 4 วิ + บัฟทีม +28% (สำนัก: ฟื้น HP ไว)',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'มหาหุ่นยนต์ปืนใหญ่โบราณ',
        icon: '💣',
        unlockLv: 1,
        cd: 86,
        mul: 4.55,
        maxTargets: 5,
        teamHealPct: 0.14,
        teamAtkBuffSec: 6,
        moveId: 5,
        desc: 'ปลุกมหาหุ่นกลถล่ม 455% (5 เป้า) · ฮีลทีม 14% · บัฟทีม +28%',
      },
    ],
  },
  6: {
    passive: {
      slot: 'passive',
      badge: 'ติดตัว',
      name: 'ปราณดาบสะบั้นขุนเขา',
      icon: '🗡️',
      unlockLv: 1,
      cd: 0,
      mul: 1,
      moveId: 0,
      desc: 'ฟาดบอสและเอลีทแรงขึ้น +20% พร้อมรับดาเมจเบาลง 8%',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'สะบั้นปฐพี',
        icon: '💥',
        unlockLv: 1,
        cd: 24,
        mul: 1.7,
        maxTargets: 2,
        bossMul: 1.15,
        moveId: 2,
        desc: 'เหวี่ยงดาบใหญ่ผ่าลงพื้น 170% ใส่ 2 เป้าหมาย (แรง ×1.15 ใส่บอส)',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'คลื่นคมดาบมังกร',
        icon: '🔥',
        unlockLv: 1,
        cd: 39,
        mul: 2.5,
        maxTargets: 3,
        shieldSec: 3,
        moveId: 1,
        desc: 'ฟาดคลื่นปราณดาบ 250% (3 เป้า) พร้อมกางเกราะปราณ 3 วินาที',
      },
      {
        slot: 's3',
        badge: '3',
        name: 'พายุควงดาบยักษ์',
        icon: '🌪️',
        unlockLv: 1,
        cd: 58,
        mul: 3.3,
        maxTargets: 4,
        bossMul: 1.2,
        moveId: 4,
        desc: 'ควงดาบยักษ์กวาด 4 เป้า 330% (แรง ×1.20 ใส่บอส)',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'มหาดาบมังกรทลายฟ้า',
        icon: '🐉',
        unlockLv: 1,
        cd: 90,
        mul: 4.95,
        maxTargets: 4,
        bossMul: 1.3,
        guaranteeCrit: true,
        moveId: 5,
        desc: 'ฟาดมหาดาบยักษ์ 495% (แรง ×1.30 ใส่บอส · คริ 100%)',
      },
    ],
  },
  7: {
    passive: {
      slot: 'passive',
      badge: 'ติดตัว',
      name: 'ทวนสายฟ้านภากาศ',
      icon: '🔱',
      unlockLv: 1,
      cd: 0,
      mul: 1,
      moveId: 0,
      desc: 'โอกาสคริ +15% · แทงทะลวงสมุนได้ 3 เป้าหมาย · รับดาเมจเบาลง 6%',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'ทวนเจ็ดดารา',
        icon: '🔱',
        unlockLv: 1,
        cd: 21,
        mul: 1.55,
        maxTargets: 2,
        critBonus: 0.2,
        moveId: 3,
        desc: 'แทงทวนสายฟ้า 155% ทะลวง 2 เป้าหมาย (คริ +20%)',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'กวาดง้าวเมฆา',
        icon: '🌊',
        unlockLv: 1,
        cd: 36,
        mul: 2.25,
        maxTargets: 3,
        shieldSec: 3,
        moveId: 1,
        desc: 'เหวี่ยงทวนกวาด 3 เป้า 225% และเสริมปราณป้องกันตัว 3 วินาที',
      },
      {
        slot: 's3',
        badge: '3',
        name: 'ค่ายทวนแปดทิศ',
        icon: '⚡',
        unlockLv: 1,
        cd: 55,
        mul: 3.05,
        maxTargets: 4,
        critBonus: 0.35,
        moveId: 4,
        desc: 'ควงทวนอัสนีกวาด 4 เป้า 305% (โอกาสคริ +35%)',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'ทวนสวรรค์ทลายทัพ',
        icon: '☄️',
        unlockLv: 1,
        cd: 86,
        mul: 4.75,
        maxTargets: 5,
        bossMul: 1.25,
        guaranteeCrit: true,
        moveId: 5,
        desc: 'ทะยานแทงทวนสวรรค์ 475% (5 เป้า · แรง ×1.25 ใส่บอส · คริ 100%)',
      },
    ],
  },
  8: {
    passive: {
      slot: 'passive',
      badge: 'ติดตัว',
      name: 'กระสุนปราณต่อเนื่อง',
      icon: '🔫',
      unlockLv: 1,
      cd: 0,
      mul: 1,
      moveId: 0,
      desc: 'ยิงต่อเนื่องรวดเร็วที่สุด และเสริมพลังโจมตีจากพลังปราณ +55%',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'ยิงรัวเจาะเกราะ',
        icon: '💥',
        unlockLv: 1,
        cd: 20,
        mul: 1.5,
        maxTargets: 2,
        critBonus: 0.15,
        moveId: 0,
        desc: 'ยิงชุดกระสุนปราณเจาะเกราะ 150% ใส่ 2 เป้าหมาย (คริ +15%)',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'ห่ากระสุนพิฆาต',
        icon: '🔫',
        unlockLv: 1,
        cd: 35,
        mul: 2.25,
        maxTargets: 4,
        critBonus: 0.15,
        moveId: 1,
        desc: 'กราดยิงกระสุนปราณถล่ม 4 เป้าหมาย 225% (คริ +15%)',
      },
      {
        slot: 's3',
        badge: '3',
        name: 'เร่งเครื่องยิงเต็มพิกัด',
        icon: '🔥',
        unlockLv: 1,
        cd: 54,
        mul: 3.0,
        maxTargets: 4,
        teamAtkBuffSec: 5,
        moveId: 4,
        desc: 'ระดมยิงหนัก 4 เป้า 300% + บัฟทีมตีแรงขึ้น 5 วินาที',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'ปืนกลมังกรถล่มฟ้า',
        icon: '🌠',
        unlockLv: 1,
        cd: 84,
        mul: 4.9,
        maxTargets: 5,
        bossMul: 1.25,
        critBonus: 0.35,
        moveId: 5,
        desc: 'เปิดฉากยิงมหากระสุน 490% (5 เป้า · บอส ×1.25 · คริ +35%)',
      },
    ],
  },
  9: {
    passive: {
      slot: 'passive',
      badge: 'ติดตัว',
      name: 'ยันต์ปราณคุ้มมณฑล',
      icon: '🪷',
      unlockLv: 1,
      cd: 0,
      mul: 1,
      moveId: 0,
      desc: 'เสริมโจมตีจากค่าปราณ +50% · ฮีลทีมเป็นระยะ · รับดาเมจเบาลง 10%',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'ยันต์ผนึกวิญญาณ',
        icon: '🪷',
        unlockLv: 1,
        cd: 23,
        mul: 1.5,
        maxTargets: 2,
        teamHealPct: 0.08,
        moveId: 1,
        desc: 'ซัดยันต์ปราณ 150% (2 เป้า) + ฟื้นฟู HP ทีม 8%',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'ระฆังทองปราบมาร',
        icon: '🔔',
        unlockLv: 1,
        cd: 38,
        mul: 2.2,
        maxTargets: 4,
        shieldSec: 4,
        moveId: 2,
        desc: 'สั่นกระดิ่งคลื่นเสียง 220% (4 เป้า) + กางเกราะยันต์ 4 วิ',
      },
      {
        slot: 's3',
        badge: '3',
        name: 'มณฑลแปดทิศ',
        icon: '☯️',
        unlockLv: 1,
        cd: 56,
        mul: 2.95,
        maxTargets: 5,
        teamAtkBuffSec: 6,
        moveId: 4,
        desc: 'กางมณฑลยันต์โป๊ยข่วย 295% (5 เป้า) + บัฟทีมตีแรง 6 วิ',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'มหาตราผนึกเทวะ',
        icon: '✨',
        unlockLv: 1,
        cd: 88,
        mul: 4.55,
        maxTargets: 5,
        teamHealPct: 0.22,
        shieldSec: 5,
        teamAtkBuffSec: 6,
        moveId: 5,
        desc: 'อัญเชิญตราผนึกสวรรค์ 455% · ฮีลทีม 22% · เกราะ 5 วิ + บัฟทีม',
      },
    ],
  },
  10: {
    passive: {
      slot: 'passive',
      badge: 'ติดตัว',
      name: 'กายาปราณหมัดคลั่ง',
      icon: '🦾',
      unlockLv: 1,
      cd: 0,
      mul: 1,
      moveId: 0,
      desc: 'ดูดเลือด 6% ของดาเมจที่ทำได้ · คริ +12% (×2.05) · รับดาเมจเบาลง 8%',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'หมัดปราณทลายหิน',
        icon: '👊',
        unlockLv: 1,
        cd: 21,
        mul: 1.55,
        selfHealPct: 0.08,
        moveId: 3,
        desc: 'พุ่งชกหมัดปราณ 155% พร้อมฟื้น HP ตนเอง 8%',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'พายุหมัดมังกร',
        icon: '🌪️',
        unlockLv: 1,
        cd: 35,
        mul: 2.25,
        maxTargets: 3,
        critBonus: 0.2,
        moveId: 4,
        desc: 'รัวหมัดปราณ 3 เป้าหมาย 225% (โอกาสคริ +20%)',
      },
      {
        slot: 's3',
        badge: '3',
        name: 'คลื่นกระแทกพยัคฆ์',
        icon: '🐯',
        unlockLv: 1,
        cd: 54,
        mul: 3.05,
        maxTargets: 4,
        shieldSec: 4,
        selfHealPct: 0.14,
        moveId: 2,
        desc: 'ทุบคลื่นหมัด 4 เป้า 305% · กางเกราะ 4 วิ + ฟื้น HP 14%',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'หมัดเซียนสะท้านฟ้า',
        icon: '💥',
        unlockLv: 1,
        cd: 84,
        mul: 4.65,
        maxTargets: 4,
        bossMul: 1.25,
        selfHealPct: 0.22,
        guaranteeCrit: true,
        moveId: 5,
        desc: 'รวมปราณทั้งหมดชกหมัดเดียว 465% (แรง ×1.25 ใส่บอส · คริ 100% · ฟื้น 22%)',
      },
    ],
  },
  11: {
    passive: {
      slot: 'passive',
      badge: 'ติดตัว',
      name: 'เร้นเงาสังหาร',
      icon: '🌙',
      unlockLv: 1,
      cd: 0,
      mul: 1,
      moveId: 0,
      desc: 'โอกาสคริ +20% (เพิ่มตาม SPD · ×2.15) · ศัตรู HP <45% แรงขึ้น +25%',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'มีดเงาปลิดชีพ',
        icon: '🗡️',
        unlockLv: 1,
        cd: 20,
        mul: 1.55,
        critBonus: 0.25,
        moveId: 3,
        desc: 'โฉบแทงจุดตาย 155% (โอกาสคริ +25%)',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'จันทร์เสี้ยวไร้เงา',
        icon: '🌙',
        unlockLv: 1,
        cd: 34,
        mul: 2.25,
        maxTargets: 3,
        critBonus: 0.25,
        moveId: 1,
        desc: 'ฟันคมมีดเงา 225% สูงสุด 3 เป้าหมาย (คริ +25%)',
      },
      {
        slot: 's3',
        badge: '3',
        name: 'พายุคมดาบราตรี',
        icon: '🌀',
        unlockLv: 1,
        cd: 52,
        mul: 3.05,
        maxTargets: 4,
        critBonus: 0.45,
        moveId: 4,
        desc: 'พายุเงาฟาดฟัน 4 เป้า 305% (โอกาสคริ +45%)',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'วิถีเงาดับตะวัน',
        icon: '🌑',
        unlockLv: 1,
        cd: 84,
        mul: 4.7,
        maxTargets: 3,
        bossMul: 1.28,
        guaranteeCrit: true,
        selfHealPct: 0.14,
        moveId: 2,
        desc: 'ฟันเงาดับตะวัน 470% (แรง ×1.28 ใส่บอส · คริ 100% · ฟื้น HP 14%)',
      },
    ],
  },
};

export function getLineageSkills(ln: number): LineageSkillDef[] {
  const kit = LINEAGE_KITS[ln];
  if (!kit) {
    const fallback = LINEAGE_KITS[0].actives.map((sk) => ({
      ...sk,
      name: `ยังไม่ปลุก (${sk.badge === 'อันติ' ? 'อันติ' : 'ทักษะ ' + sk.badge})`,
      desc: 'ปลุก 1 ใน 12 สายอาชีพเมื่อถึง Lv.5 แล้วจะใช้งานทักษะประจำสายได้ครบทุกท่าทันที',
    }));
    return [NOVICE_PASSIVE, ...fallback];
  }
  return [kit.passive, ...kit.actives];
}

export const LINEAGE_SKILL_SCALING: Record<number, LineageSkillScaling> = {
  [-1]: {
    primary: 'atk',
    badge: '⚔️ แรงตามพลังโจมตี',
    shortBadge: '⚔️ โจมตี',
    label: 'พลังโจมตี (ATK)',
    formulaText: '100% ⚔️ โจมตี',
    weights: { hp: 0, atk: 1.0, def: 0, spd: 0, qi: 0 },
  },
  0: {
    primary: 'atk',
    badge: '⚔️ แรงตามพลังโจมตี',
    shortBadge: '⚔️ โจมตี',
    label: 'โจมตี + ความว่องไว',
    formulaText: '100% ⚔️ โจมตี + 30% ⚡ ว่องไว',
    weights: { hp: 0, atk: 1.0, def: 0, spd: 0.3, qi: 0 },
  },
  1: {
    primary: 'hp',
    badge: '❤️ แรงตามเลือด',
    shortBadge: '❤️ เลือด',
    label: 'พลังชีวิต + ป้องกัน',
    formulaText: '12% ❤️ ชีวิต + 40% ⚔️ โจมตี + 25% 🛡️ ป้องกัน',
    weights: { hp: 0.12, atk: 0.4, def: 0.25, spd: 0, qi: 0 },
  },
  2: {
    primary: 'atk',
    badge: '💫 แรงตามปราณ + โจมตี',
    shortBadge: '💫 ปราณ',
    label: 'โจมตี + พลังปราณ',
    formulaText: '95% ⚔️ โจมตี + 65% 💫 ปราณ',
    weights: { hp: 0, atk: 0.95, def: 0, spd: 0, qi: 0.65 },
  },
  3: {
    primary: 'hp',
    badge: '💫❤️ ปราณ + เลือด',
    shortBadge: '💫❤️ โอสถ',
    label: 'พลังชีวิต + พลังปราณ',
    formulaText: '10% ❤️ ชีวิต + 55% 💫 ปราณ + 30% ⚔️ โจมตี',
    weights: { hp: 0.1, atk: 0.3, def: 0, spd: 0, qi: 0.55 },
  },
  4: {
    primary: 'atk',
    badge: '💫⚔️ โจมตี + ปราณ',
    shortBadge: '💫⚔️ ค่ายกล',
    label: 'โจมตี + พลังปราณ',
    formulaText: '100% ⚔️ โจมตี + 75% 💫 ปราณ',
    weights: { hp: 0, atk: 1.0, def: 0, spd: 0, qi: 0.75 },
  },
  5: {
    primary: 'atk',
    badge: '💫⚔️ โจมตี + ปราณ',
    shortBadge: '💫⚔️ ช่างกล',
    label: 'โจมตี + พลังปราณ',
    formulaText: '100% ⚔️ โจมตี + 75% 💫 ปราณ',
    weights: { hp: 0, atk: 1.0, def: 0, spd: 0, qi: 0.75 },
  },
  6: {
    primary: 'hybrid',
    badge: '⚔️❤️ โจมตี + เลือด',
    shortBadge: '⚔️❤️ ประสาน',
    label: 'โจมตี + พลังชีวิต',
    formulaText: '85% ⚔️ โจมตี + 5% ❤️ ชีวิต',
    weights: { hp: 0.05, atk: 0.85, def: 0, spd: 0, qi: 0 },
  },
  7: {
    primary: 'atk',
    badge: '⚔️ แรงตามพลังโจมตี',
    shortBadge: '⚔️ โจมตี',
    label: 'โจมตี + ความว่องไว',
    formulaText: '110% ⚔️ โจมตี + 40% ⚡ ว่องไว',
    weights: { hp: 0, atk: 1.1, def: 0, spd: 0.4, qi: 0 },
  },
  8: {
    primary: 'atk',
    badge: '💫⚔️ โจมตี + ปราณ',
    shortBadge: '💫⚔️ ปราณกล',
    label: 'โจมตี + พลังปราณ',
    formulaText: '100% ⚔️ โจมตี + 70% 💫 ปราณ',
    weights: { hp: 0, atk: 1.0, def: 0, spd: 0, qi: 0.7 },
  },
  9: {
    primary: 'hp',
    badge: '💫❤️ ปราณ + เลือด',
    shortBadge: '💫❤️ ยันต์',
    label: 'พลังชีวิต + พลังปราณ',
    formulaText: '10% ❤️ ชีวิต + 55% 💫 ปราณ + 35% ⚔️ โจมตี',
    weights: { hp: 0.1, atk: 0.35, def: 0, spd: 0, qi: 0.55 },
  },
  10: {
    primary: 'hybrid',
    badge: '❤️⚔️ เลือด + โจมตี',
    shortBadge: '❤️⚔️ ประสาน',
    label: 'พลังชีวิต + โจมตี + ว่องไว',
    formulaText: '6% ❤️ ชีวิต + 85% ⚔️ โจมตี + 35% ⚡ ว่องไว',
    weights: { hp: 0.06, atk: 0.85, def: 0, spd: 0.35, qi: 0 },
  },
  11: {
    primary: 'atk',
    badge: '⚔️⚡ โจมตี + ว่องไว',
    shortBadge: '⚔️⚡ ว่องไว',
    label: 'โจมตี + ความว่องไว',
    formulaText: '95% ⚔️ โจมตี + 40% ⚡ ว่องไว',
    weights: { hp: 0, atk: 0.95, def: 0, spd: 0.4, qi: 0 },
  },
};

export function getLineageSkillScaling(ln: number): LineageSkillScaling {
  return LINEAGE_SKILL_SCALING[ln] ?? LINEAGE_SKILL_SCALING[-1];
}

export function computeLineageSkillPower(ln: number, stats: number[]): number {
  const sc = getLineageSkillScaling(ln);
  const w = sc.weights;
  const val =
    (stats[0] || 0) * w.hp +
    (stats[1] || 0) * w.atk +
    (stats[2] || 0) * w.def +
    (stats[3] || 0) * w.spd +
    (stats[4] || 0) * w.qi;
  return Math.max(1, Math.round(val));
}

export const BN = [
  'คมกระบี่ไร้เทียมทาน',
  'กายาเหล็กไหล',
  'ปราณธาตุเข้มข้น',
  'กลิ่นอายโอสถ',
  'กลไกแม่นยำ',
  'กลไกช่างเซียน',
  'คมดาบผ่าขุนเขา',
  'ทวนนภากาศ',
  'กระสุนปราณรัว',
  'ยันต์เทวะคุ้มภัย',
  'หมัดปราณคลั่ง',
  'เงาสังหารไร้ร่องรอย',
];

export const ZN = [
  { n: 'plaza', t: [21, 25, 8, 27], a: [1.0, -2.0] as [number, number], w: 1 },
  { n: 'home', t: [39, 46], a: [-1.5, 2.5] as [number, number], w: 1.4 },
  { n: 'learn', t: [37], a: [-1.5, -2.5] as [number, number], w: 1.3 },
  { n: 'train', t: [28, 44, 38], a: [0.0, 8.5] as [number, number], w: 1.5 },
  { n: 'econ', t: [0, 4, 35, 36], a: [2.4, -1.4] as [number, number], w: 1.2 },
];

export interface StoryChapter {
  chapter: string;
  title: string;
  paragraphs: string[];
  objective?: string;
}

export const STORY_ORDER = [0, 5, 10, 15, 20, 25] as const;

export const STORY: Record<number, StoryChapter> = {
  0: {
    chapter: 'บทนำ · ปฐมบทสำนักลอยฟ้า',
    title: 'อาจารย์แห่งสำนักเซียนลอยฟ้า',
    paragraphs: [
      'หมอกทมิฬกลืนแผ่นดินเบื้องล่างจนหมด เหลือเพียงเกาะที่ลอยอยู่ได้ด้วย “ผลึกปราณ” ที่นี่คือที่สุดท้ายที่วิชายุทธและผู้รอดชีวิตยังคงยืนหยัดอยู่ได้',
      'ท่านคืออาจารย์ผู้ก่อตั้ง “สำนักเซียนลอยฟ้า” ศิษย์ใหม่ที่เพิ่งเข้าสำนักจะช่วยกันทำไร่ ตัดไม้ ขุดหิน ตักน้ำ ก่อสร้างอาคาร และทะยานก้าวเมฆาข้ามสู่ลานค่ายกลกระบี่ลอยฟ้าใกล้เกาะเพื่อฝึกวิชา เมื่อถึง Lv.5 จะปลุกพลังสู่ 1 ใน 12 สายอาชีพอัตโนมัติ',
      'เรือนพักรวมโบราณและลานค่ายกลกระบี่สวรรค์ลอยฟ้าพร้อมหุ่นเป้าฝึกอยู่เบื้องใต้เกาะแล้ว กด “รับศิษย์” เพื่ออัญเชิญศิษย์รุ่นแรกเข้าสำนัก พัฒนาเลเวลสำนักเพื่อเพิ่มจำนวนศิษย์และหุ่นฝึกบนลาน',
    ],
    objective: 'กดรับศิษย์รุ่นแรก ฝึกฝนจนถึง Lv.5 และพัฒนาเลเวลสำนักเพื่อรับศิษย์เพิ่ม',
  },
  5: {
    chapter: 'บทที่ 1 · แท่นปลุกพลัง',
    title: 'สิบสองวิถีแห่งเซียน',
    paragraphs: [
      'ศิษย์รุ่นแรกเริ่มตื่นสายอาชีพอย่างเป็นรูปธรรม ทั้ง 12 สายอาชีพต่างมีความถนัดเฉพาะตัวและถือศาสตราวุธคู่กายตาม 7 ประเภท (ศาสตราคม อาวุธหนัก ยุทธภัณฑ์ประชิด ศาสตรายิง ปราณธาตุ ของขลังเซียน และจักรกลโบราณ)',
      'จงจัดเตรียมศาสตราวุธและยุทธภัณฑ์ให้พร้อม แล้วส่งเหล่าศิษย์ทะยานสู่เกาะเมฆาขาวเพื่อชิงแก่นอสูรดวงแรกกลับมาเสริมรากฐานสำนัก',
    ],
    objective: 'ส่งศิษย์บุกเกาะเมฆาขาวเพื่อปราบบอสชั้นที่ 1',
  },
  10: {
    chapter: 'บทที่ 2 · เกาะวายุคลั่ง',
    title: 'เสียงคำรามจากวายุ',
    paragraphs: [
      'พายุบนเกาะวายุคลั่งเริ่มปั่นป่วนรุนแรง เหล่าอสูรเบื้องบนล่วงรู้แล้วว่ามีสำนักเซียนถือกำเนิดขึ้นใหม่บนเกาะลอยฟ้า',
      'พวกมันกักเก็บแก่นปราณบริสุทธิ์ไว้ใจกลางลานพายุ ต้องรวบรวมศิษย์ให้แข็งแกร่งและฝึกฝนจนชำนาญเสียก่อนจึงจะฝ่าคมลมขึ้นไปได้',
    ],
    objective: 'เพิ่มพลังรบของศิษย์และปลดล็อคเกาะวายุคลั่ง',
  },
  15: {
    chapter: 'บทที่ 3 · เกาะเพลิงอัคคี',
    title: 'เพลิงที่ไม่มีวันดับ',
    paragraphs: [
      'เปลวเพลิงสีชาดจากเกาะเพลิงอัคคีส่องสว่างตัดขอบฟ้า ผู้เฒ่าเล่าว่านั่นคือแรงอาฆาตของเจ้าสำนักโบราณที่ถูกอสูรกลืนกินไปพร้อมเกาะของเขา',
      'ความร้อนจากแก่นไฟแผดเผาแม้กระทั่งปราณคุ้มกาย จงขัดเกลาวิชาและสวมใส่เกราะชั้นสูงก่อนก้าวเข้าสู่สมรภูมิเพลิง',
    ],
    objective: 'เตรียมพร้อมศิษย์สายต้านทานและบุกเกาะเพลิงอัคคี',
  },
  20: {
    chapter: 'บทที่ 4 · เบื้องหลังหมอกทมิฬ',
    title: 'ความจริงของหมอก',
    paragraphs: [
      'หมอกทมิฬที่ปกคลุมผืนพิภพไม่ใช่ภัยพิบัติตามธรรมชาติ หากเกิดจากมังกรร้ายบนบัลลังก์เมฆที่สูบกลืนแก่นปราณของแผ่นดินมานานนับศตวรรษ',
      'ตราบใดที่มันยังครองบัลลังก์อยู่ แผ่นดินเบื้องล่างย่อมไม่อาจฟื้นคืน แต่หากโคนล้มมันลงได้ แสงสว่างและปราณบริสุทธิ์จะกลับคืนสู่โลกอีกครั้ง',
    ],
    objective: 'สะสมพลังเซียนและท้าชิงบัลลังก์แห่งมังกรทมิฬ',
  },
  25: {
    chapter: 'บทที่ 5 · ศึกชี้ชะตา',
    title: 'มุ่งสู่บัลลังก์มังกร',
    paragraphs: [
      'ศิษย์เอกก้าวขึ้นสู่ขั้นปรมาจารย์เคียงข้างท่านอาจารย์ เสียงกระบี่และพลังธาตุประสานกันทั่วทั้งลานสำนัก',
      'ศิษย์ทุกคนพร้อมแล้ว ถึงเวลาเหาะทะยานผ่านหมอกนิรันดร์ขึ้นสู่เกาะบัลลังก์มังกร เพื่อปิดฉากความมืดมิดตลอดกาล',
    ],
    objective: 'นำทัพศิษย์เข้าสู่ศึกตัดสินบนเกาะบัลลังก์มังกร',
  },
};

export const DISCIPLE_NAMES = [
  'หลินเฟิง',
  'ซูเหยา',
  'ไป๋หลี่',
  'มู่เฉิน',
  'เสี่ยวเยว่',
  'จ้าวอวิ๋น',
  'ชิงหาน',
  'หานเฟย',
  'เย่ชิง',
  'ลั่วอิง',
  'ม่อหลี',
  'เซียวเหยียน',
  'อันหนิง',
  'กู้ชิง',
  'เฟิ่งจิ่ว',
  'ฉินมู่',
  'ตงฟาง',
  'อวิ๋นซี',
  'เสวี่ยเอ๋อร์',
  'เจียงเฉิน',
  'ซ่งอี้',
  'เมิ่งฉี',
  'ลู่เฉิน',
  'ชูหยุน',
];

export const LEGACY_VILLAGER_NAMES = [
  'ลุงไม้',
  'ช่างหิน',
  'อาตง',
  'พี่ดิน',
  'แม่มะลิ',
  'น้าเขียว',
  'ช่างสิน',
  'พี่ชัย',
  'ตาเพชร',
  'น้าอิ่ม',
  // Old unprefixed modern villager names (auto-migrate to traditional prefixed names)
  'ต้นกล้า',
  'ใบบัว',
  'ข้าวปั้น',
  'สายลม',
  'น้ำค้าง',
  'แสงดาว',
  'อุ่นใจ',
  'ตะวัน',
  'ม่านฟ้า',
  'ขุนเขา',
  'พิกุล',
  'ไผ่หยก',
  'ก้อนเมฆ',
  'รุ่งอรุณ',
  'แก้วตา',
  'สุขใจ',
  'ปุยเมฆ',
  'สายน้ำ',
  'พลอยใส',
  'ทับทิม',
  'จันทรา',
  'ฟ้าใส',
  'ใบหม่อน',
  'ต้นสน',
  'ช่อฟ้า',
  'อรุณ',
  'ลานทอง',
  'หมอกอุ่น',
  'อิงฟ้า',
  'สมใจ',
  'กาหลง',
  'น้ำริน',
  'หยกใส',
  'ดินดี',
  'บัวแก้ว',
  'ลมเหนือ',
];

export interface VillagerNamePoolEntry {
  prefix: VillagerPrefix;
  gender: VillagerGender;
  age: VillagerAgeGroup;
  names: string[];
}

export const VILLAGER_NAME_POOLS: VillagerNamePoolEntry[] = [
  {
    prefix: 'ลุง',
    gender: 'm',
    age: 'elder',
    names: ['มั่น', 'อิน', 'ชุ่ม', 'บุญ', 'สิน', 'เพ็ง', 'จั่น', 'คำ', 'ทอง', 'แก้ว', 'สุข', 'ย้อย'],
  },
  {
    prefix: 'ป้า',
    gender: 'f',
    age: 'elder',
    names: ['บัว', 'อิ่ม', 'มะลิ', 'จันทร์', 'สาย', 'คำ', 'แสง', 'ช้อย', 'พวง', 'เย็น', 'จำปี', 'กิ่ง'],
  },
  {
    prefix: 'นาย',
    gender: 'm',
    age: 'adult',
    names: ['สิน', 'มั่น', 'ทอง', 'เกิด', 'ชิต', 'จัน', 'เดช', 'พล', 'คำ', 'รุ่ง', 'ยิ่ง', 'ยอด'],
  },
  {
    prefix: 'อ้าย',
    gender: 'm',
    age: 'adult',
    names: ['แก้ว', 'อิน', 'บุญ', 'แดง', 'จ้อย', 'เสือ', 'กล้า', 'มี', 'เพชร', 'เข้ม', 'ทิด', 'ขำ'],
  },
  {
    prefix: 'นาง',
    gender: 'f',
    age: 'adult',
    names: ['จันทร์', 'พิม', 'สาย', 'ศรี', 'แก้ว', 'น้อย', 'พุด', 'บัว', 'ช้อย', 'ลำไย', 'ตลับ', 'นวล'],
  },
  {
    prefix: 'น้อง',
    gender: 'm',
    age: 'youth',
    names: ['จุก', 'จ้อย', 'กล้า', 'ปั้น', 'ตุ่น', 'เปี๊ยก', 'แดง', 'มี', 'เบิ้ม', 'โทน'],
  },
  {
    prefix: 'น้อง',
    gender: 'f',
    age: 'youth',
    names: ['มะลิ', 'อิ่ม', 'ส้ม', 'ใบ', 'พลอย', 'แก้ว', 'พิม', 'ดา', 'ฝ้าย', 'นก'],
  },
];

export const VILLAGER_NAMES: string[] = VILLAGER_NAME_POOLS.flatMap((pool) =>
  pool.names.map((n) => `${pool.prefix}${n}`)
);

export const VILLAGER_PREFIXES: VillagerPrefix[] = ['ลุง', 'ป้า', 'นาย', 'นาง', 'อ้าย', 'น้อง'];

const YOUTH_GIRL_NAMES = new Set(['มะลิ', 'อิ่ม', 'ส้ม', 'ใบ', 'พลอย', 'แก้ว', 'พิม', 'ดา', 'ฝ้าย', 'นก']);

function pickVillagerHairStyle(gender: VillagerGender, age: VillagerAgeGroup): number {
  if (gender === 'f') {
    if (age === 'elder') return [0, 4, 5, 2, 6][(Math.random() * 5) | 0];
    if (age === 'youth') return [1, 3, 6, 5, 2][(Math.random() * 5) | 0];
    return [0, 1, 2, 3, 4, 5, 6][(Math.random() * 7) | 0];
  }
  if (age === 'elder') return [0, 1, 5, 6][(Math.random() * 4) | 0];
  if (age === 'youth') return [3, 5, 1, 0][(Math.random() * 4) | 0];
  return [0, 1, 3, 4, 5, 6][(Math.random() * 6) | 0];
}

export function buildVillagerProfileFor(
  prefix: VillagerPrefix,
  gender: VillagerGender,
  age: VillagerAgeGroup
): VillagerProfile {
  const body = rollVillagerBodyMetrics(gender, age);
  return {
    gender,
    age,
    prefix,
    hairStyle: pickVillagerHairStyle(gender, age),
    hairColorIdx: age === 'elder' ? (Math.random() * 3) | 0 : (Math.random() * 4) | 0,
    skinIdx: (Math.random() * 6) | 0,
    clothIdx: (Math.random() * 6) | 0,
    pantsIdx: (Math.random() * 5) | 0,
    hatColorIdx: (Math.random() * 5) | 0,
    hasApron: gender === 'f' ? Math.random() < 0.55 : Math.random() < 0.28,
    hasBeard: gender === 'm' && age !== 'youth' ? Math.random() < (age === 'elder' ? 0.65 : 0.25) : false,
    hasSkirt: gender === 'f',
    eyeColorIdx: body.eyeColorIdx,
    heightCm: body.heightCm,
    weightKg: body.weightKg,
    heightScale: body.heightScale,
    buildScale: body.buildScale,
    bustScale: body.bustScale,
  };
}

export function inferVillagerProfileFromName(name: string): VillagerProfile | null {
  if (!name) return null;
  if (name.startsWith('ลุง')) return buildVillagerProfileFor('ลุง', 'm', 'elder');
  if (name.startsWith('ป้า')) return buildVillagerProfileFor('ป้า', 'f', 'elder');
  if (name.startsWith('นาย')) return buildVillagerProfileFor('นาย', 'm', 'adult');
  if (name.startsWith('อ้าย')) return buildVillagerProfileFor('อ้าย', 'm', 'adult');
  if (name.startsWith('นาง')) return buildVillagerProfileFor('นาง', 'f', 'adult');
  if (name.startsWith('น้อง')) {
    const base = name.slice('น้อง'.length);
    const g: VillagerGender = YOUTH_GIRL_NAMES.has(base) ? 'f' : 'm';
    return buildVillagerProfileFor('น้อง', g, 'youth');
  }
  return null;
}

export function rollVillagerIdentity(usedNames: Set<string>, fallbackIdx = 0): {
  name: string;
  profile: VillagerProfile;
} {
  // Pick among balanced age/gender buckets so the village has a lively mix of ลุง/ป้า/นาย/อ้าย/นาง/น้อง
  const candidates: { name: string; prefix: VillagerPrefix; gender: VillagerGender; age: VillagerAgeGroup }[] = [];
  for (const pool of VILLAGER_NAME_POOLS) {
    for (const raw of pool.names) {
      const full = `${pool.prefix}${raw}`;
      if (!usedNames.has(full)) {
        candidates.push({ name: full, prefix: pool.prefix, gender: pool.gender, age: pool.age });
      }
    }
  }
  if (candidates.length) {
    // Group by pool so adult/elder/youth have balanced selection chance regardless of pool size
    const activePools = VILLAGER_NAME_POOLS.filter((p) =>
      p.names.some((raw) => !usedNames.has(`${p.prefix}${raw}`))
    );
    const chosenPool = activePools[(Math.random() * activePools.length) | 0];
    const poolChoices = chosenPool.names
      .map((raw) => `${chosenPool.prefix}${raw}`)
      .filter((full) => !usedNames.has(full));
    const chosenName = poolChoices[(Math.random() * poolChoices.length) | 0];
    return {
      name: chosenName,
      profile: buildVillagerProfileFor(chosenPool.prefix, chosenPool.gender, chosenPool.age),
    };
  }
  const pool = VILLAGER_NAME_POOLS[fallbackIdx % VILLAGER_NAME_POOLS.length];
  const raw = pool.names[fallbackIdx % pool.names.length];
  return {
    name: `${pool.prefix}${raw}`,
    profile: buildVillagerProfileFor(pool.prefix, pool.gender, pool.age),
  };
}

export function getVillagerFaceEmoji(profile?: VillagerProfile, name?: string): string {
  const p = profile || (name ? inferVillagerProfileFromName(name) : null);
  if (!p) return '🧑';
  if (p.age === 'elder') return p.gender === 'f' ? '👵' : '👴';
  if (p.age === 'youth') return p.gender === 'f' ? '👧' : '🧒';
  return p.gender === 'f' ? '👩' : '👨';
}

export type WorkerCraftKey = 'farm' | 'build' | 'wood' | 'mine';

export interface WorkerSpecialtyMeta {
  id: WorkerSpecialtyId;
  icon: string;
  name: string;
  fullName: string;
  color: string;
  packName: string;
  packDesc: string;
  desc: string;
  idleTool: 'h' | 'x' | 'p' | 'k' | 'w';
}

export const WORKER_SPECIALTIES: Record<WorkerSpecialtyId, WorkerSpecialtyMeta> = {
  novice: {
    id: 'novice',
    icon: '🎒',
    name: 'สารพัดงาน',
    fullName: 'ชาวบ้านฝึกหัดสารพัดงาน',
    color: '#d9c59d',
    packName: 'กระเป๋าผ้าเดินทางมือใหม่',
    packDesc: 'เป้ผ้าใบรัดผ้านวมเรียบง่าย พกได้ทุกงานระหว่างสะสมความชำนาญ',
    desc: 'ทำได้ทุกอย่างในสำนัก เมื่อทำงานด้านใดบ่อยๆ จะปลุกความชำนาญและเปลี่ยนกระเป๋าเครื่องมือเฉพาะทางอัตโนมัติ',
    idleTool: 'x',
  },
  farm: {
    id: 'farm',
    icon: '🌾',
    name: 'เพาะปลูก',
    fullName: 'ผู้ชำนาญเพาะปลูก & สมุนไพร',
    color: '#8ee08a',
    packName: 'ตะกร้าสานสมุนไพรทิพย์',
    packDesc: 'ตะกร้าไม้ไผ่สานใส่สมุนไพรสด ถุงเมล็ดพันธุ์ และขวดน้ำทิพย์',
    desc: 'ฝึกฝนจากการเก็บข้าวทิพย์ ดูแลและโรยปุ๋ยแปลงสมุนไพร เพิ่มความเร็วเก็บเกี่ยวและช่วยเสริมผลผลิตสมุนไพรให้สำนัก',
    idleTool: 'w',
  },
  build: {
    id: 'build',
    icon: '🔨',
    name: 'ก่อสร้าง',
    fullName: 'นายช่างก่อสร้างสำนัก',
    color: '#f2b866',
    packName: 'กระเป๋าหนังนายช่าง',
    packDesc: 'หีบหนังติดม้วนแบบแปลนก่อสร้าง สิ่วเหล็ก และฉากวัดทองเหลือง',
    desc: 'ฝึกฝนจากการสร้างและอัปเกรดอาคารบ่อยๆ เพิ่มความเร็วตอกสร้างและค่าความอึดในการทำงานหนัก',
    idleTool: 'h',
  },
  wood: {
    id: 'wood',
    icon: '🪓',
    name: 'ตัดไม้',
    fullName: 'ผู้ชำนาญตัดไม้ทิพย์',
    color: '#c99b5e',
    packName: 'โครงเป้แบกซุงช่างตัดไม้',
    packDesc: 'โครงไม้รัดฟืนไม้ทิพย์ พร้อมลิ่มเหล็กและสายรัดหนังสำหรับงานป่า',
    desc: 'ฝึกฝนจากการโค่นและขนไม้ทิพย์บ่อยๆ เพิ่มความเร็วตัดไม้ ความไวเดิน และจำนวนไม้ที่ขนได้',
    idleTool: 'x',
  },
  mine: {
    id: 'mine',
    icon: '⛏️',
    name: 'ขุดแร่-ดินน้ำ',
    fullName: 'ผู้ชำนาญขุดศิลา & ธาตุ',
    color: '#80c8ff',
    packName: 'เป้สำรวจศิลาปราณ',
    packDesc: 'เป้ผ้าหนาพร้อมผลึกศิลาปราณเรืองแสง เชือกปีนเขา และถุงเครื่องมือขุด',
    desc: 'ฝึกฝนจากการขุดศิลา ขุดดิน และตักน้ำทิพย์บ่อยๆ เพิ่มความอึด พลังขุด และจำนวนทรัพยากรที่ขนได้',
    idleTool: 'p',
  },
};

export const WORKER_SPECIALTY_LIST: WorkerSpecialtyMeta[] = [
  WORKER_SPECIALTIES.novice,
  WORKER_SPECIALTIES.farm,
  WORKER_SPECIALTIES.build,
  WORKER_SPECIALTIES.wood,
  WORKER_SPECIALTIES.mine,
];

export const WORKER_CRAFTS: {
  key: WorkerCraftKey;
  expField: 'expFarm' | 'expBuild' | 'expWood' | 'expMine';
  icon: string;
  label: string;
  shortLabel: string;
  color: string;
  hint: string;
}[] = [
  {
    key: 'farm',
    expField: 'expFarm',
    icon: '🌾',
    label: 'เพาะปลูก & สมุนไพร',
    shortLabel: 'ปลูก',
    color: '#8ee08a',
    hint: 'เก็บข้าวทิพย์ · ดูแล/โรยปุ๋ยแปลงสมุนไพร',
  },
  {
    key: 'build',
    expField: 'expBuild',
    icon: '🔨',
    label: 'ก่อสร้าง & ซ่อมบำรุง',
    shortLabel: 'สร้าง',
    color: '#f2b866',
    hint: 'สร้างและอัปเกรดอาคารสำนัก',
  },
  {
    key: 'wood',
    expField: 'expWood',
    icon: '🪓',
    label: 'ตัดไม้ทิพย์',
    shortLabel: 'ไม้',
    color: '#d9a464',
    hint: 'โค่นต้นไม้ทิพย์และขนซุงเข้าคลัง',
  },
  {
    key: 'mine',
    expField: 'expMine',
    icon: '⛏️',
    label: 'ขุดหิน · ดิน · ตักน้ำ',
    shortLabel: 'แร่',
    color: '#80c8ff',
    hint: 'ขุดศิลาปราณ ขุดดินวิญญาณ และตักน้ำทิพย์',
  },
];

export const WORKER_PROF_RANKS = [
  { lv: 0, minExp: 0, title: 'ฝึกหัด', color: '#cbb68e', spdBonus: 0, yieldBonus: 0 },
  { lv: 1, minExp: 20, title: 'ชำนาญ', color: '#80c8ff', spdBonus: 0.16, yieldBonus: 1 },
  { lv: 2, minExp: 60, title: 'เชี่ยวชาญ', color: '#8ee08a', spdBonus: 0.32, yieldBonus: 2 },
  { lv: 3, minExp: 140, title: 'ปรมาจารย์', color: '#ffd26a', spdBonus: 0.5, yieldBonus: 4 },
] as const;

export function getWorkerCraftRank(exp: number): (typeof WORKER_PROF_RANKS)[number] {
  for (let i = WORKER_PROF_RANKS.length - 1; i >= 0; i--) {
    if (exp >= WORKER_PROF_RANKS[i].minExp) return WORKER_PROF_RANKS[i];
  }
  return WORKER_PROF_RANKS[0];
}

export function getWorkerCraftNextThreshold(exp: number): number | null {
  for (let i = 1; i < WORKER_PROF_RANKS.length; i++) {
    if (exp < WORKER_PROF_RANKS[i].minExp) return WORKER_PROF_RANKS[i].minExp;
  }
  return null;
}

export function computeWorkerSpecialty(ws: WorkerStats): {
  specialty: WorkerSpecialtyId;
  specialtyLv: number;
  topExp: number;
} {
  const entries: { id: WorkerCraftKey; exp: number }[] = [
    { id: 'farm', exp: ws.expFarm ?? 0 },
    { id: 'build', exp: ws.expBuild ?? 0 },
    { id: 'wood', exp: ws.expWood ?? 0 },
    { id: 'mine', exp: ws.expMine ?? 0 },
  ];
  entries.sort((a, b) => b.exp - a.exp);
  const top = entries[0];
  if (top.exp < WORKER_PROF_RANKS[1].minExp) {
    return { specialty: 'novice', specialtyLv: 0, topExp: top.exp };
  }
  const cur = ws.specialty;
  if (cur && cur !== 'novice' && cur !== top.id) {
    const curExp = entries.find((e) => e.id === cur)?.exp ?? 0;
    // Slight +10 EXP hysteresis prevents oscillating back and forth between closely tied skills
    if (top.exp < curExp + 10) {
      return {
        specialty: cur,
        specialtyLv: getWorkerCraftRank(curExp).lv,
        topExp: curExp,
      };
    }
  }
  return {
    specialty: top.id,
    specialtyLv: getWorkerCraftRank(top.exp).lv,
    topExp: top.exp,
  };
}

export const WORKER_TRAITS = [
  {
    trait: 'มือไวใจเย็น',
    icon: '⚡',
    desc: 'ทำงานเก็บเกี่ยวและหยิบจับคล่องตัว เติบโตไวในงานเก็บทรัพยากร',
    gather: 0.16,
    build: 0.04,
    move: 0.08,
    end: 0.05,
    yieldB: 0,
  },
  {
    trait: 'หัวช่างแต่กำเนิด',
    icon: '🛠️',
    desc: 'จับค้อนและงานช่างได้คล่องตั้งแต่ต้น ช่วยงานก่อสร้างได้ดี',
    gather: 0.04,
    build: 0.18,
    move: 0.04,
    end: 0.08,
    yieldB: 0,
  },
  {
    trait: 'อึดถึกทน',
    icon: '🪨',
    desc: 'ความอึดสูง เหนื่อยล้าช้าลงมาก และฟื้นตัวได้ไวขึ้น',
    gather: 0.06,
    build: 0.06,
    move: 0.02,
    end: 0.28,
    yieldB: 0,
  },
  {
    trait: 'บ่ากว้างจอมพลัง',
    icon: '📦',
    desc: 'แบกทรัพยากรกลับคลังได้เพิ่ม +1 ชิ้นต่อรอบตั้งแต่เริ่มต้น',
    gather: 0.06,
    build: 0.06,
    move: 0,
    end: 0.1,
    yieldB: 1,
  },
  {
    trait: 'ฝีเท้าลมกรด',
    icon: '💨',
    desc: 'เคลื่อนที่รับ-ส่งของทั่วเกาะสำนักไวขึ้น +18%',
    gather: 0.06,
    build: 0,
    move: 0.18,
    end: 0.06,
    yieldB: 0,
  },
  {
    trait: 'พรสวรรค์สารพัดงาน',
    icon: '🌟',
    desc: 'สมดุลรอบด้าน ทั้งเก็บของ ก่อสร้าง เดินไว และทนเหนื่อย',
    gather: 0.1,
    build: 0.1,
    move: 0.08,
    end: 0.12,
    yieldB: 0,
  },
] as const;

export const WORKER_TRAIN_CRAFT = { gems: 25, food: 10, expGain: 40 } as const;

export function getWorkerTraitIndexByName(traitName?: string): number {
  const idx = WORKER_TRAITS.findIndex((t) => t.trait === traitName);
  return idx >= 0 ? idx : 5;
}

export function computeWorkerBaseStats(traitIdx: number): {
  baseGatherSpd: number;
  baseBuildSpd: number;
  baseMoveSpd: number;
  baseEndurance: number;
  baseYield: number;
} {
  const tr = WORKER_TRAITS[Math.max(0, Math.min(WORKER_TRAITS.length - 1, traitIdx))];
  return {
    baseGatherSpd: +Math.max(1.2, 1.35 + tr.gather).toFixed(2),
    baseBuildSpd: +Math.max(1.2, 1.35 + tr.build).toFixed(2),
    baseMoveSpd: +Math.max(1.12, 1.22 + tr.move).toFixed(2),
    baseEndurance: +Math.max(1.25, 1.4 + tr.end).toFixed(2),
    baseYield: 1 + tr.yieldB,
  };
}

export function rollWorkerStats(_idx = 0): {
  maxStamina: number;
  wStats: WorkerStats;
} {
  const traitIdx = Math.floor(Math.random() * WORKER_TRAITS.length);
  const tr = WORKER_TRAITS[traitIdx];
  const base = computeWorkerBaseStats(traitIdx);
  const maxStamina = Math.round(115 * base.baseEndurance);
  return {
    maxStamina,
    wStats: {
      gatherSpd: base.baseGatherSpd,
      buildSpd: base.baseBuildSpd,
      moveSpd: base.baseMoveSpd,
      endurance: base.baseEndurance,
      yieldBonus: base.baseYield,
      baseGatherSpd: base.baseGatherSpd,
      baseBuildSpd: base.baseBuildSpd,
      baseMoveSpd: base.baseMoveSpd,
      baseEndurance: base.baseEndurance,
      baseYield: base.baseYield,
      trainGather: 0,
      trainBuild: 0,
      trainMove: 0,
      trainEndurance: 0,
      trainYield: 0,
      expFarm: 0,
      expBuild: 0,
      expWood: 0,
      expMine: 0,
      specialty: 'novice',
      specialtyLv: 0,
      traitIdx,
      trait: tr.trait,
      traitIcon: tr.icon,
      traitDesc: tr.desc,
      trips: 0,
      gathered: 0,
      built: 0,
    },
  };
}

export const BUILDING_INFO: Record<number, { n: string; d: string }> = {
  0: { n: '🥬 แปลงผักโบราณ', d: 'ผลิตผักและผลผลิตเข้าคลังแปรรูป' },
  1: { n: '⛲ โรงผลิตน้ำเก่า', d: 'แหล่งน้ำและเพิ่มความอุดมสมบูรณ์' },
  4: {
    n: '🏭 หอคลังแปรรูปโบราณ',
    d: 'คลังและโรงแปรรูป: ชาวบ้านขนทรัพยากรมาแปรรูปเป็นสินค้าวางขาย 5 หมวด & เพิ่มความจุ (+35/ขั้น)',
  },
  8: { n: '⛩ ศาลเจ้าเซียน', d: 'จุดนั่งสมาธิและสงบจิตใจ' },
  9: { n: '🌿 พุ่มไม้ประดับ', d: 'ตกแต่งทัศนียภาพสำนัก' },
  10: { n: '🪨 สวนหินเซียน', d: 'ตกแต่งทัศนียภาพสำนัก' },
  11: { n: '🏮 โคมไฟหินโบราณ', d: 'ให้แสงสว่างรอบลานสำนัก' },
  12: { n: '🌸 ต้นซากุระเซียน', d: 'ตกแต่งทัศนียภาพสำนัก' },
  13: { n: '🎍 กอไผ่หยก', d: 'ตกแต่งทัศนียภาพสำนัก' },
  14: { n: '🗿 แท่นศิลาจารึก', d: 'ตกแต่งทัศนียภาพสำนัก' },
  21: { n: '⛲ น้ำพุลานกว้าง', d: 'จุดพักผ่อนหย่อนใจกลางลาน' },
  22: { n: '🪷 ศาลาพักใจ', d: 'ตกแต่งทัศนียภาพสำนัก' },
  23: { n: '🌲 สนโบราณประดับ', d: 'ตกแต่งทัศนียภาพสำนัก' },
  24: { n: '🎠 ม้าไม้โบราณสำนัก', d: 'จุดพักผ่อนสร้างความรื่นเริง' },
  25: { n: '🔥 กองไฟค่ายโบราณ', d: 'จุดนั่งผิงไฟพักผ่อน' },
  26: { n: '🌉 สะพานไม้โบราณ', d: 'ทางเดินข้ามลำธารวิญญาณ' },
  27: { n: '🍵 ศาลาชงชาโบราณ', d: 'จุดนั่งจิบชาพักผ่อน' },
  28: { n: '🏘️ เรือนพักรวมโบราณ', d: 'เรือนพักรวมสไตล์สำนักเซียน ช่วยให้ชาวบ้านพักฟื้นแรงไวขึ้น' },
  35: {
    n: '🥬 โรงปลูกผักสมุนไพรโบราณ',
    d: 'เพาะปลูกผักและสมุนไพรสดให้ชาวบ้านเก็บส่งคลังแปรรูปเป็นอาหารและชุดผ้า',
  },
  36: {
    n: '🏪 ตลาดร้านค้าโบราณ 5 หมวด',
    d: 'วางขายสินค้าแปรรูป 5 หมวด (อาหาร สิ่งก่อสร้าง ของใช้ อาวุธ ชุด) เพิ่มความจุชั้นวางและราคาขายให้พ่อค้าแม่ค้าพเนจร',
  },
  37: { n: '⚗️ หอปรุงโอสถโบราณ', d: 'ลดราคาทะลวงขั้น · ศิษย์ได้ EXP เพิ่ม' },
  38: { n: '🔨 โรงหลอมศาสตราวุธโบราณ', d: 'เพิ่ม ATK / DEF ศิษย์ทั้งสำนัก' },
  39: { n: '🏥 เรือนหมอเทวดาโบราณ', d: 'ศิษย์บาดเจ็บฟื้น HP เร็วขึ้น' },
  44: { n: '🥋 หุ่นเป้าฝึกยุทธ', d: 'หุ่นฝึกมาตรฐานบนลานฝึกใหญ่ข้างเกาะ ใช้ร่วมกันได้ทุกสายอาชีพและเพิ่มจำนวนตามเลเวลสำนัก' },
  46: { n: '🏡 เรือนพักส่วนตัวศิษย์', d: 'ศิษย์เก็บทรัพยากรสร้างและอัปเกรดเรือนของตัวเองอัตโนมัติ (สูงสุด Lv.5) รูปแบบเปลี่ยนตามสายอาชีพ' },
};

export interface ShopCategoryMeta {
  id: ShopCategoryId;
  name: string;
  shortName: string;
  icon: string;
  color: string;
  desc: string;
}

export const SHOP_CATEGORY_ORDER: ShopCategoryId[] = [
  'food',
  'build',
  'utility',
  'weapon',
  'armor',
];

export const SHOP_CATEGORIES: Record<ShopCategoryId, ShopCategoryMeta> = {
  food: {
    id: 'food',
    name: 'ร้านอาหารและโอชา',
    shortName: 'อาหาร',
    icon: '🍜',
    color: '#f2b866',
    desc: 'แปรรูปผักสดและน้ำเป็นข้าวปั้น ชาสมุนไพร และซาลาเปาร้อน',
  },
  build: {
    id: 'build',
    name: 'ร้านวัสดุก่อสร้าง',
    shortName: 'สิ่งก่อสร้าง',
    icon: '🧱',
    color: '#d49a6a',
    desc: 'แปรรูปดิน ไม้ และหินเป็นอิฐดินเผา ไม้กระดาน และเสาศิลา',
  },
  utility: {
    id: 'utility',
    name: 'ร้านของใช้ทั่วไป',
    shortName: 'ของใช้',
    icon: '🧺',
    color: '#80c8ff',
    desc: 'เครื่องปั้นดินเผา ตะกร้าไม้สาน และตะเกียงหินโบราณ',
  },
  weapon: {
    id: 'weapon',
    name: 'ร้านอาวุธศาสตรา',
    shortName: 'อาวุธ',
    icon: '⚔️',
    color: '#ff9070',
    desc: 'พลองไม้กลึง ดาบศิลาลับคม และหอกชุบปราณสำหรับนักเดินทาง',
  },
  armor: {
    id: 'armor',
    name: 'ร้านชุดและอาภรณ์',
    shortName: 'ชุด',
    icon: '👘',
    color: '#a896ff',
    desc: 'เสื้อผ้าฝ้าย ชุดฝึกยุทธบุนวม และชุดเกราะศิลาถัก',
  },
};

export const RAW_RESOURCE_META: Record<
  RawResourceKey,
  { icon: string; name: string; factoryName: string }
> = {
  wood: { icon: '🪵', name: 'ไม้', factoryName: 'โรงผลิตไม้เก่า' },
  stone: { icon: '🪨', name: 'หิน', factoryName: 'โรงผลิตหินเก่า' },
  dirt: { icon: '🟤', name: 'ดิน', factoryName: 'โรงผลิตดินเก่า' },
  water: { icon: '💧', name: 'น้ำ', factoryName: 'โรงผลิตน้ำเก่า' },
  food: { icon: '🥬', name: 'ผัก/เสบียง', factoryName: 'โรงปลูกผักเก่า' },
};

export const PROCESSING_RECIPES: ProcessingRecipe[] = [
  // 1) อาหาร (food)
  {
    id: 'rice_cake',
    category: 'food',
    name: 'ข้าวปั้นผักทิพย์',
    icon: '🍙',
    inputs: { food: 2, water: 1 },
    durationSec: 6,
    basePrice: 18,
  },
  {
    id: 'herbal_tea',
    category: 'food',
    name: 'ชาผักสมุนไพร',
    icon: '🍵',
    inputs: { food: 3, water: 2 },
    durationSec: 9,
    basePrice: 30,
  },
  {
    id: 'steamed_bun',
    category: 'food',
    name: 'ซาลาเปาไอน้ำปราณ',
    icon: '🥟',
    inputs: { food: 4, wood: 1, water: 2 },
    durationSec: 12,
    basePrice: 44,
    minWarehouseLv: 2,
  },

  // 2) สิ่งก่อสร้าง (build)
  {
    id: 'clay_brick',
    category: 'build',
    name: 'อิฐดินเผาโบราณ',
    icon: '🧱',
    inputs: { dirt: 3, water: 1, wood: 1 },
    durationSec: 7,
    basePrice: 24,
  },
  {
    id: 'timber_plank',
    category: 'build',
    name: 'ไม้แปรรูปเข้าลิ่ม',
    icon: '🪵',
    inputs: { wood: 3, stone: 1 },
    durationSec: 8,
    basePrice: 28,
  },
  {
    id: 'carved_pillar',
    category: 'build',
    name: 'เสาศิลาแกะสลัก',
    icon: '🏛️',
    inputs: { stone: 3, dirt: 2, wood: 1 },
    durationSec: 13,
    basePrice: 48,
    minWarehouseLv: 2,
  },

  // 3) ของใช้ (utility)
  {
    id: 'clay_jar',
    category: 'utility',
    name: 'ไหดินเผาเก็บน้ำ',
    icon: '🏺',
    inputs: { dirt: 2, water: 2 },
    durationSec: 7,
    basePrice: 20,
  },
  {
    id: 'bamboo_basket',
    category: 'utility',
    name: 'ตะกร้าสาน & ถังไม้',
    icon: '🧺',
    inputs: { wood: 3, dirt: 1 },
    durationSec: 9,
    basePrice: 26,
  },
  {
    id: 'stone_lantern',
    category: 'utility',
    name: 'โคมหินน้ำมันโบราณ',
    icon: '🏮',
    inputs: { stone: 2, wood: 2, water: 1 },
    durationSec: 12,
    basePrice: 40,
    minWarehouseLv: 2,
  },

  // 4) อาวุธ (weapon)
  {
    id: 'wood_staff',
    category: 'weapon',
    name: 'พลองไม้ไผ่กลึง',
    icon: '🪄',
    inputs: { wood: 3, dirt: 1 },
    durationSec: 8,
    basePrice: 28,
  },
  {
    id: 'stone_blade',
    category: 'weapon',
    name: 'ดาบศิลาลับคม',
    icon: '🗡️',
    inputs: { stone: 3, wood: 2, water: 1 },
    durationSec: 12,
    basePrice: 48,
  },
  {
    id: 'quenched_spear',
    category: 'weapon',
    name: 'หอกเหล็กชุบปราณ',
    icon: '🔱',
    inputs: { stone: 4, wood: 2, dirt: 2, water: 2 },
    durationSec: 15,
    basePrice: 68,
    minWarehouseLv: 3,
  },

  // 5) ชุด (armor)
  {
    id: 'linen_robe',
    category: 'armor',
    name: 'เสื้อผ้าฝ้ายชาวบ้าน',
    icon: '👕',
    inputs: { food: 2, water: 2, wood: 1 },
    durationSec: 8,
    basePrice: 26,
  },
  {
    id: 'padded_tunic',
    category: 'armor',
    name: 'ชุดฝึกยุทธบุนวม',
    icon: '🥋',
    inputs: { food: 3, dirt: 2, water: 2 },
    durationSec: 11,
    basePrice: 42,
  },
  {
    id: 'stoneplate_garb',
    category: 'armor',
    name: 'ชุดเกราะศิลาถัก',
    icon: '🛡️',
    inputs: { stone: 3, dirt: 2, food: 2, water: 2 },
    durationSec: 15,
    basePrice: 64,
    minWarehouseLv: 3,
  },
];

export const PROCESSING_RECIPE_MAP: Record<string, ProcessingRecipe> = Object.fromEntries(
  PROCESSING_RECIPES.map((r) => [r.id, r])
);

export const TRAVELING_MERCHANTS: { name: string; title: string }[] = [
  { name: 'เถ้าแก่ซ่ง', title: 'พ่อค้าเร่ข้ามแดน' },
  { name: 'เจ๊หลิน', title: 'แม่ค้าคาราวานเมฆา' },
  { name: 'พ่อค้ากง', title: 'นายหน้าตลาดใหญ่' },
  { name: 'แม่นางซู', title: 'แม่ค้าผ้าไหมและของใช้' },
  { name: 'ลุงจางเกวียนคู่', title: 'พ่อค้าเสบียงและศาสตรา' },
];


