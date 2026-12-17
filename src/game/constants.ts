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

export const COMBAT_LINEAGE_COUNT = 12;
export const TOTAL_LINEAGE_COUNT = 13;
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
    perkSummary: 'ตีปกติ +14% · ตีบอส +18% · ชาร์จ -1 สแต็ก · กวาด 3+ เป้า',
    perks: [
      'ดาเมจโจมตีปกติ/ชาร์จ +14% · พลังสกิล +7% · ลดสแต๊กชาร์จ -1 (ขั้นต่ำ 3)',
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
      chargeStackDelta: -1,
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
  hammer_monolith: 'heavy',
  axe_colossus_jade: 'heavy',

  // 3) brawl (ยุทธภัณฑ์ประชิด)
  shield_xianxia: 'brawl',
  shield_captain: 'brawl',
  gauntlet_iron: 'brawl',
  fist_titan: 'brawl',
  fist_jade_crag: 'brawl',
  gauntlet_gamma: 'brawl',
  knuckle_dragon_titan: 'brawl',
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
  12: 44,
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
    allowedWeapons: ['blade'],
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
    allowedWeapons: ['arcane'],
    primaryWeapon: 'arcane',
    defaultStyle: 'staff_lotus',
  },
  {
    n: 'สายโอสถ',
    i: '🏺',
    c: 0xff7ac8,
    g: [58, 5, 6, 3, 8],
    role: 'หมอเทวดา & บัฟทีม',
    allowedWeapons: ['talisman'],
    primaryWeapon: 'talisman',
    defaultStyle: 'gourd_jade',
  },
  {
    n: 'สายค่ายกล',
    i: '🏹',
    c: 0xf0a030,
    g: [50, 6, 5, 4, 8],
    role: 'จอมธนูค่ายกล',
    allowedWeapons: ['shooter', 'talisman'],
    primaryWeapon: 'shooter',
    defaultStyle: 'bow_runic',
  },
  {
    n: 'สายช่าง',
    i: '🔧',
    c: 0xd8a848,
    g: [54, 6, 5, 4, 7],
    role: 'ช่างกลเสริมทัพ',
    allowedWeapons: ['mech', 'shooter'],
    primaryWeapon: 'mech',
    defaultStyle: 'launcher_rust',
  },
  {
    n: 'สายดาบยักษ์',
    i: '🗡️',
    c: 0xff7838,
    g: [58, 11, 4, 2, 2],
    role: 'จอมดาบผ่าบอส',
    allowedWeapons: ['heavy'],
    primaryWeapon: 'heavy',
    defaultStyle: 'greatsword_colossus',
  },
  {
    n: 'สายทวน',
    i: '🔱',
    c: 0x38c8ff,
    g: [54, 9, 4, 4, 3],
    role: 'ขุนพลทวนทะลวงแถว',
    allowedWeapons: ['heavy'],
    primaryWeapon: 'heavy',
    defaultStyle: 'spear_azure',
  },
  {
    n: 'สายปืนกล',
    i: '🔫',
    c: 0xffb444,
    g: [46, 7, 4, 5, 8],
    role: 'พลยิงรัวระยะไกล',
    allowedWeapons: ['shooter', 'mech'],
    primaryWeapon: 'shooter',
    defaultStyle: 'cannon_repeater',
  },
  {
    n: 'สายนักพรต',
    i: '🪷',
    c: 0xb682ff,
    g: [54, 6, 5, 3, 8],
    role: 'นักพรตยันต์คุ้มกาย',
    allowedWeapons: ['talisman'],
    primaryWeapon: 'talisman',
    defaultStyle: 'whisk_daoist',
  },
  {
    n: 'สายหมัดปราณ',
    i: '🦾',
    c: 0xffa040,
    g: [54, 8, 5, 5, 4],
    role: 'ยอดยุทธดูดเลือด',
    allowedWeapons: ['brawl'],
    primaryWeapon: 'brawl',
    defaultStyle: 'claw_tiger',
  },
  {
    n: 'สายเงา',
    i: '🌙',
    c: 0xc864ff,
    g: [45, 10, 3, 7, 3],
    role: 'มือสังหารปิดฉาก',
    allowedWeapons: ['blade'],
    primaryWeapon: 'blade',
    defaultStyle: 'dagger_shadow',
  },
  {
    n: 'สายยักษ์มรกต',
    i: '💚',
    c: 0x34e86a,
    g: [72, 9, 6, 3, 2],
    role: 'ยักษ์แปลงร่างทุบปฐพี',
    allowedWeapons: ['brawl', 'heavy'],
    primaryWeapon: 'brawl',
    defaultStyle: 'fist_titan',
  },
];

export const LINEAGE_ALLOWED_WEAPON_STYLES: Record<number, readonly string[]> = {
  [-1]: ['sword_classic'],
  0: ['sword_classic', 'lightsaber_jade', 'katana_crimson', 'sword_frost', 'sword_lotus_twin'],
  1: ['shield_xianxia', 'shield_captain', 'gauntlet_iron', 'axe_titan', 'hammer_thor', 'hammer_earth_anvil'],
  2: ['staff_lotus', 'scepter_loki', 'wand_elder', 'fan_phoenix', 'trident_abyss'],
  3: ['gourd_jade', 'wand_life', 'censer_lotus', 'bell_spirit', 'scroll_alchemy'],
  4: ['bow_runic', 'crossbow_dragon', 'chakram_star', 'compass_bagua'],
  5: [
    'launcher_rust',
    'bot_clockwork',
    'bot_scrap',
    'launcher_gatling',
    'launcher_mortar',
    'gauntlet_nano',
    'steward_mallet',
    'hammer_earth_anvil',
    'hammer_jade_chisel',
  ],
  6: ['greatsword_colossus', 'greatsword_abyss', 'greatsword_dragon', 'axe_titan', 'hammer_earth_anvil', 'hammer_thor'],
  7: ['spear_azure', 'halberd_sky'],
  8: ['cannon_repeater', 'crossbow_dragon', 'launcher_gatling', 'gauntlet_nano', 'launcher_rust', 'launcher_mortar'],
  9: ['whisk_daoist', 'bell_spirit', 'compass_bagua', 'scroll_alchemy', 'censer_lotus'],
  10: ['claw_tiger', 'gauntlet_iron', 'fist_titan'],
  11: ['dagger_shadow', 'katana_crimson', 'sword_lotus_twin'],
  12: [
    'fist_titan',
    'fist_jade_crag',
    'gauntlet_gamma',
    'knuckle_dragon_titan',
    'hammer_monolith',
    'axe_colossus_jade',
    'gauntlet_iron',
    'hammer_earth_anvil',
    'axe_titan',
    'hammer_thor',
  ],
};

export function getAllowedWeaponCategories(ln: number): WeaponCategory[] {
  if (ln < 0 || ln >= LN.length) return ['blade'];
  return LN[ln].allowedWeapons;
}

export function canLineageUseWeaponCategory(ln: number, category: WeaponCategory): boolean {
  if (ln < 0) return category === 'blade';
  if (ln >= LN.length) return false;
  return LN[ln].allowedWeapons.includes(category);
}

export function canLineageUseWeaponStyle(
  ln: number,
  style?: string | null,
  fallbackCategory?: WeaponCategory
): boolean {
  if (ln < 0) {
    if (style) return style === 'sword_classic';
    return fallbackCategory ? fallbackCategory === 'blade' : true;
  }
  if (ln >= LN.length) return false;
  if (style) {
    const allowedStyles = LINEAGE_ALLOWED_WEAPON_STYLES[ln];
    if (allowedStyles) {
      return allowedStyles.includes(style);
    }
  }
  const cat = fallbackCategory ?? getWeaponStyleCategory(style ?? undefined, ln);
  return LN[ln].allowedWeapons.includes(cat);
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
  12: 1.06,   // สายยักษ์มรกต: ทุบหมัดหนักแน่นดั่งขุนเขา
};

// จำนวนสแต๊กพื้นฐานจากการโจมตีปกติเพื่อชาร์จท่าชุดพิเศษ (หัก -1 เพิ่มเมื่อถืออาวุธหนัก/ศาสตรายิง/จักรกล, อยู่ในช่วง 3–7 สแต๊ก)
// ปรับให้เวลาชาร์จเฉลี่ยทุกสายสมดุลอยู่ที่ราว ~6.5–7.7 วินาที ตามความเร็วโจมตีจริงของแต่ละสาย
export const LINEAGE_CHARGE_STACKS: Record<number, number> = {
  [-1]: 5, // ศิษย์ฝึกหัด -> 5 สแต๊ก
  0: 6,    // สายกระบี่ (blade) -> 6 สแต๊ก
  1: 4,    // สายกายา (brawl -> 4 / heavy -> 3 สแต๊ก)
  2: 4,    // สายธาตุ (arcane) -> 4 สแต๊ก
  3: 5,    // สายโอสถ (talisman) -> 5 สแต๊ก
  4: 7,    // สายค่ายกล (shooter -> 6 / talisman -> 7 สแต๊ก)
  5: 6,    // สายช่าง (mech/shooter/heavy -> 5 สแต๊ก)
  6: 4,    // สายดาบยักษ์ (heavy -> 3 สแต๊ก)
  7: 5,    // สายทวน (heavy -> 4 สแต๊ก)
  8: 7,    // สายปืนกล (shooter/mech -> 6 สแต๊ก)
  9: 5,    // สายนักพรต (talisman) -> 5 สแต๊ก
  10: 6,   // สายหมัดปราณ (brawl) -> 6 สแต๊ก
  11: 7,   // สายเงา (blade ตีไวสุด -> 7 สแต๊ก)
  12: 4,   // สายยักษ์มรกต (brawl/heavy -> 4 สแต๊ก)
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
  12: 1.02,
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
  12: [
    { n: 'ทุบปฐพีมรกต', m: [0, 1, 2] },
    { n: 'กระแทกหมัดยักษ์', m: [3, 0, 2] },
    { n: 'ทลายแผ่นดินคลั่ง', m: [1, 4, 5] },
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
  12: ['ทุบหมัดมรกตขวา', 'กระแทกหมัดยักษ์ซ้าย', 'ทุบพื้นสะท้านภพ', 'พุ่งชนปฐพีทลาย', 'ตบคลื่นอสูร360°', 'คำรามยักษ์ทุบฟ้า'],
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
  [-1]: 'ศิษย์ใหม่ (Lv.1–4) — ช่วยงานสำนักและฝึกบนลานฝึกใหญ่ ก่อนปลุก 1 ใน 13 สายอาชีพที่ Lv.5',
  0: '⚔️ สายกระบี่: จอมกระบี่สะสมจิตสังหาร คริแรงทะลุเกราะ ลดคูลดาวน์เมื่อติดคริ และฟันต่อเนื่องหลายจังหวะ',
  1: '🛡️ สายกายา: ปราการเหล็กไหลแนวหน้า ชนสตั๊นบอส ลดพลังโจมตีศัตรู กางเกราะทีม และสะท้อนดาเมจกลับ',
  2: '🪄 สายธาตุ: จอมเวทเบญจธาตุ เผาไหม้ต่อเนื่อง ช็อตมึนงง แปะเป้าเปราะบางให้ทั้งทีมรุมตีแรงขึ้น',
  3: '🏺 สายโอสถ: หมอเทวดาผู้ประสานปราณ ฮีลต่อเนื่อง ฟื้นพลังทั้งทีม กดพลังอสูร และเร่งตีไวให้ปาร์ตี้',
  4: '🏹 สายค่ายกล: จอมธนูค่ายกล ล็อกเป้าเจาะเกราะศัตรู ปลุกป้อมกลยิงรัวคลั่ง และยิงศรอัสนีปิดฉาก',
  5: '🔧 สายช่าง: ช่างกลสารพัดประโยชน์ — สำนักสร้าง/เก็บ/ตลาด/โรงหลอมไว; ออกรบยิงทลายเกราะ กางเกราะทีม และเร่งคูลดาวน์ปาร์ตี้',
  6: '🗡️ สายดาบยักษ์: จอมดาบคลั่งผ่าบอส เลือดยิ่งน้อยยิ่งฟาดแรง ทุบเกราะแตกสตั๊น และอมตะไม่ล้มในท่าไม้ตาย',
  7: '🔱 สายทวน: ขุนพลทวนสายฟ้า แทงรัวหลายฮิตทำเลือดไหล เร่งจังหวะทวนพริ้วหลบ และแทงระเบิดแผล',
  8: '🔫 สายปืนกล: มือปืนกระสุนพายุ ยิงรัวหลายนัดไวที่สุด เจาะเกราะต่อเนื่อง และเร่งความเร็วปืนกลโอเวอร์ไดรฟ์',
  9: '🪷 สายนักพรต: นักพรตมณฑลยันต์ สะกดมึนงง กดพลังโจมตีอสูร กางเกราะทีม และเร่งคูลดาวน์สกิลทั้งปาร์ตี้',
  10: '🦾 สายหมัดปราณ: ยอดยุทธหมัดคลั่ง ดูดเลือดกลางศึก สวนหมัดปราณเมื่อตั้งรับสำเร็จ และซัดมึนงงต่อเนื่อง',
  11: '🌙 สายเงา: มือสังหารเร้นเงา ประทับตราเงาอาบพิษ พริ้วหลบสูง และพุ่งปลิดชีพศัตรูเลือดน้อยในพริบตา',
  12: '💚 สายยักษ์มรกต [NEW]: จอมพลังผู้แปลงร่างขยายตัวยักษ์สีมรกตคล้ายฮัลค์! สะสมความโกรธเมื่อรับศึก ทุบเกราะแตก-สตั๊นแผ่นดินไหว และคำรามแปลงร่างใหญ่บึกบึนฟื้นเลือดต่อเนื่อง',
};

export const SKILL_UNLOCK_LVS = {
  passive: 1,
  s1: 1,
  s2: 1,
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
  desc: 'ช่วยงานเก็บทรัพยากร/ก่อสร้างในสำนักและฝึกพื้นฐาน เพื่อปลุก 1 ใน 13 สายอาชีพที่ Lv.5',
};

export const LINEAGE_KITS: Record<
  number,
  {
    passive: LineageSkillDef;
    actives: [LineageSkillDef, LineageSkillDef, LineageSkillDef];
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
      desc: 'โอกาสคริ +16% (เพิ่มตาม SPD) · คริแรง ×2.15 · โจมตีสะสมจิตกระบี่สูงสุด 5 ขั้น (+คริ 3% และเจาะเกราะ 5% ต่อขั้น)',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'ดรรชนีกระบี่ทลาย',
        icon: '⚡',
        unlockLv: 1,
        cd: 12,
        mul: 1.55,
        critBonus: 0.35,
        armorPenPct: 0.35,
        cdRefundOnCritPct: 0.35,
        moveId: 3,
        desc: 'พุ่งแทงเจาะเกราะ 35% แรง 155% (คริ +35%) · หากติดคริ ลดคูลดาวน์สกิลตัวเองทันที 35%',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'พายุกระบี่เงาจันทร์',
        icon: '🌪️',
        unlockLv: 1,
        cd: 21,
        mul: 2.55,
        hits: 3,
        maxTargets: 4,
        critBonus: 0.3,
        soloBossBoostPct: 0.2,
        moveId: 4,
        desc: 'หมุนฟันคลื่นกระบี่ 3 ฮิต ใส่ 4 เป้า 255% (คริ +30% · ดวลเดี่ยว +20%) · สะสมจิตกระบี่ +2 ขั้น',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'กระบี่สวรรค์ผ่าเมฆ',
        icon: '☄️',
        unlockLv: 1,
        cd: 44,
        mul: 4.85,
        hits: 2,
        maxTargets: 4,
        bossMul: 1.28,
        armorPenPct: 0.45,
        guaranteeCrit: true,
        markKind: 'sword',
        moveId: 2,
        desc: 'ปลดปล่อยจิตกระบี่ผ่า 2 ฮิต 485% (เจาะเกราะ 45% · บอส ×1.28 · คริ 100%) + แรงขึ้นตามขั้นจิตสูงสุด +35%',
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
      desc: 'รับดาเมจเบาลง 15% · ขณะมีเกราะปราณจะสะท้อนดาเมจ 22% กลับใส่ผู้โจมตี · ช่วยหา 🪙 ที่สำนัก',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'โล่ผ่าศิลา',
        icon: '🛡️',
        unlockLv: 1,
        cd: 13,
        mul: 1.6,
        stunSec: 1.8,
        selfHealPct: 0.12,
        moveId: 3,
        desc: 'กระแทกโล่หนัก 160% ทำให้เป้าหมายมึนงง 1.8 วิ (ขัดท่าบอส) + ฟื้นฟู HP ตัวเอง 12%',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'ขุนเขากวาดแปดทิศ',
        icon: '⛰️',
        unlockLv: 1,
        cd: 23,
        mul: 2.45,
        maxTargets: 4,
        shieldSec: 5,
        reflectPct: 0.38,
        reflectSec: 5,
        weakenPct: 0.22,
        weakenSec: 5,
        selfHealPct: 0.12,
        moveId: 4,
        desc: 'กวาดโล่ 4 เป้า 245% · ลดพลังโจมตีศัตรู 22% · กางเกราะ + สะท้อนดาเมจ 38% นาน 5 วิ + ฟื้น HP 12%',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'กายาเทพอมตะ',
        icon: '🔱',
        unlockLv: 1,
        cd: 46,
        mul: 4.5,
        maxTargets: 5,
        stunSec: 2.2,
        selfHealPct: 0.3,
        shieldSec: 6.5,
        teamShield: true,
        reflectPct: 0.45,
        reflectSec: 6.5,
        moveId: 5,
        desc: 'คำรามโล่สวรรค์ 5 เป้า 450% · มึนงง 2.2 วิ · ฟื้น HP 30% · มอบเกราะปราณทั้งทีม 6.5 วิ + สะท้อน 45%',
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
      desc: 'เสริมพลังโจมตีจากค่าปราณ +55% · ฟาดสมุนกระจาย 3 เป้า · สกิลติดเผาไหม้/ช็อตเปราะบางช่วยทีมรีดดาเมจ',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'ศรอัคคีเผาผลาญ',
        icon: '🔥',
        unlockLv: 1,
        cd: 13,
        mul: 1.55,
        hits: 2,
        maxTargets: 2,
        critBonus: 0.15,
        dotKind: 'burn',
        dotPct: 0.42,
        dotSec: 5,
        moveId: 3,
        desc: 'ยิงศรเพลิงคู่ 2 ฮิต แรง 155% (2 เป้า · คริ +15%) · เผาไหม้ต่อเนื่อง 42%/วิ นาน 5 วิ',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'สายฟ้าเบญจธาตุ',
        icon: '⚡',
        unlockLv: 1,
        cd: 22,
        mul: 2.75,
        maxTargets: 5,
        bossMul: 1.12,
        critBonus: 0.25,
        stunSec: 1.4,
        vulnPct: 0.24,
        vulnSec: 6,
        moveId: 4,
        desc: 'เรียกอัสนี 5 เป้า 275% (บอส ×1.12 · คริ +25%) · ช็อตมึนงง 1.4 วิ + เปราะบางรับดาเมจแรงขึ้น +24% (6 วิ)',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'เพลิงสุริยันพวยพุ่ง',
        icon: '☀️',
        unlockLv: 1,
        cd: 48,
        mul: 5.3,
        hits: 2,
        maxTargets: 6,
        bossMul: 1.24,
        critBonus: 0.35,
        dotKind: 'burn',
        dotPct: 0.65,
        dotSec: 6,
        detonateMul: 1.25,
        soloBossBoostPct: 0.22,
        moveId: 5,
        desc: 'สุริยันถล่ม 2 ฮิต (6 เป้า) 530% (บอส ×1.24 · ดวลเดี่ยว +22%) · เผาไหม้ 65%/วิ (6 วิ) + ระเบิดเป้าติดสถานะ ×1.25',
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
      desc: 'ฟื้นฟู HP เพื่อนร่วมทีมทุกวินาที + บัฟดาเมจทีมสูงสุด +40% · สกิลโอสถมอบฟื้นฟูต่อเนื่องและเร่งตีไว',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'ปราณหยกบริสุทธิ์',
        icon: '💚',
        unlockLv: 1,
        cd: 14,
        mul: 1.5,
        teamHealPct: 0.12,
        regenPct: 0.035,
        regenSec: 5,
        teamRegen: true,
        moveId: 1,
        desc: 'ซัดคลื่นโอสถ 150% · ฮีลทีม 12% + ฟื้น HP ต่อเนื่อง 3.5%/วิ นาน 5 วิ',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'หมอกบุปผากดข่ม',
        icon: '🌸',
        unlockLv: 1,
        cd: 23,
        mul: 2.35,
        maxTargets: 4,
        teamHealPct: 0.16,
        teamAtkBuffSec: 5.5,
        weakenPct: 0.24,
        weakenSec: 6,
        hastePct: 0.22,
        hasteSec: 5.5,
        teamHaste: true,
        moveId: 4,
        desc: 'หมอกบุปผา 4 เป้า 235% · กดพลังโจมตีศัตรู -24% · ฮีลทีม 16% + บัฟทีมตีแรงและเร่งตีไว +22% (5.5 วิ)',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'แสงโอสถฟื้นฟ้า',
        icon: '✨',
        unlockLv: 1,
        cd: 48,
        mul: 4.25,
        maxTargets: 5,
        teamHealPct: 0.32,
        regenPct: 0.05,
        regenSec: 6,
        teamRegen: true,
        shieldSec: 5,
        teamShield: true,
        teamAtkBuffSec: 8,
        hastePct: 0.28,
        hasteSec: 6,
        teamHaste: true,
        moveId: 5,
        desc: 'ชำระล้างทั้งสนาม 425% · ฮีลทีม 32% + ฟื้นต่อเนื่อง 5%/วิ + เกราะทีม 5 วิ + บัฟทีมตีแรงและเร่งตีไว +28%',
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
      desc: 'ตั้งป้อมกลช่วยรบ · ATK +60% ปราณ · ใช้สกิลปลุกป้อมกลยิงรัวเสริม และผลิต 🪵/🪨 ที่สำนัก',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'ศรกลคู่พิฆาต',
        icon: '🏹',
        unlockLv: 1,
        cd: 13,
        mul: 1.65,
        hits: 2,
        bossMul: 1.15,
        armorPenPct: 0.3,
        armorBreakPct: 0.32,
        armorBreakSec: 6,
        markKind: 'tact',
        markSec: 6,
        moveId: 3,
        desc: 'ยิงศรกล 2 ฮิต เจาะเกราะ 30% แรง 165% (บอส ×1.15) · ทำลายเกราะศัตรู -32% และล็อกเป้า 6 วิ',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'ค่ายกลพายุฝนศร',
        icon: '🌩️',
        unlockLv: 1,
        cd: 23,
        mul: 2.6,
        hits: 3,
        maxTargets: 5,
        teamAtkBuffSec: 5.5,
        turretOverdriveSec: 6,
        soloBossBoostPct: 0.18,
        moveId: 4,
        desc: 'ฝนศร 3 ฮิต 5 เป้า 260% (ดวลเดี่ยว +18%) · ปลุกป้อมกลยิงรัวคลั่ง 6 วิ + บัฟทีมตีแรง 5.5 วิ',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'ศรอัสนีสะท้านฟ้า',
        icon: '🌠',
        unlockLv: 1,
        cd: 46,
        mul: 5.1,
        maxTargets: 5,
        bossMul: 1.28,
        armorPenPct: 0.5,
        stunSec: 1.6,
        critBonus: 0.4,
        turretOverdriveSec: 7,
        detonateMul: 1.25,
        moveId: 5,
        desc: 'มหาศรเจาะเกราะ 50% แรง 510% (บอส ×1.28 · คริ +40%) · มึนงง 1.6 วิ · เป้าที่ถูกล็อกโดนแรง ×1.25',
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
        cd: 14,
        mul: 1.6,
        maxTargets: 2,
        armorBreakPct: 0.25,
        armorBreakSec: 6,
        stunSec: 1.2,
        selfHealPct: 0.1,
        moveId: 1,
        desc: 'ยิงเครื่องยิง 160% (2 เป้า) · เจาะเกราะแตก -25% (6 วิ) + ชะงักมึนงง 1.2 วิ + ซ่อม HP ตน 10%',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'ป้อมหุ่นกลซ่อมบำรุง',
        icon: '🤖',
        unlockLv: 1,
        cd: 24,
        mul: 2.5,
        hits: 2,
        maxTargets: 4,
        teamHealPct: 0.12,
        shieldSec: 4.5,
        teamShield: true,
        teamAtkBuffSec: 5,
        hastePct: 0.2,
        hasteSec: 5,
        teamHaste: true,
        moveId: 4,
        desc: 'หุ่นกลยิง 2 ฮิต (4 เป้า) 250% · ซ่อมทีม 12% + เกราะทั้งทีม 4.5 วิ + บัฟทีมตีแรงและเร่งตีไว +20%',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'มหาหุ่นยนต์ปืนใหญ่โบราณ',
        icon: '💣',
        unlockLv: 1,
        cd: 47,
        mul: 4.7,
        hits: 3,
        maxTargets: 5,
        teamHealPct: 0.18,
        teamAtkBuffSec: 6,
        vulnPct: 0.22,
        vulnSec: 6,
        cdRefundAllPct: 0.15,
        moveId: 5,
        desc: 'ระดมยิงปืนใหญ่ 3 ฮิต (5 เป้า) 470% · ศัตรูเปราะบาง +22% (6 วิ) · ฮีลทีม 18% · ลด CD สกิลทั้งทีม 15%',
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
      desc: 'ฟาดบอส/เอลีทแรงขึ้น +20% · รับดาเมจเบาลง 8% · ยิ่ง HP น้อยยิ่งคลั่ง (เพิ่ม ATK สูงสุด +40% และคริ +20%)',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'สะบั้นปฐพี',
        icon: '💥',
        unlockLv: 1,
        cd: 14,
        mul: 1.75,
        maxTargets: 2,
        bossMul: 1.18,
        armorBreakPct: 0.35,
        armorBreakSec: 6,
        stunSec: 1.5,
        moveId: 2,
        desc: 'ฟาดดาบยักษ์ 175% (2 เป้า · บอส ×1.18) · ทุบเกราะแตก -35% (6 วิ) + มึนงง 1.5 วิ',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'พายุควงดาบมังกร',
        icon: '🌪️',
        unlockLv: 1,
        cd: 24,
        mul: 2.85,
        hits: 2,
        maxTargets: 4,
        bossMul: 1.2,
        shieldSec: 4,
        berserkScalePct: 0.35,
        moveId: 4,
        desc: 'ควงดาบ 2 ฮิต (4 เป้า) 285% (บอส ×1.20) + เกราะปราณ 4 วิ · แรงขึ้นตาม HP ที่เสียไปสูงสุด +35%',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'มหาดาบมังกรทลายฟ้า',
        icon: '🐉',
        unlockLv: 1,
        cd: 49,
        mul: 5.15,
        maxTargets: 4,
        bossMul: 1.35,
        armorPenPct: 0.45,
        berserkScalePct: 0.5,
        berserkImmuneSec: 3.5,
        guaranteeCrit: true,
        moveId: 5,
        desc: 'ผ่ามหาดาบ 515% (เจาะเกราะ 45% · บอส ×1.35 · คริ 100%) · แรงสุด +50% ตามเลือดที่เสีย + อมตะไม่ล้ม 3.5 วิ',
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
      desc: 'คริ +14% · แทงทะลวงสมุน 3 เป้า · รับเบา -6% · ตีต่อเนื่องสะสมจังหวะทวน (สูงสุด +20% ไวและคริ) + แผลเลือดไหล',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'ทวนเจ็ดดารา',
        icon: '🔱',
        unlockLv: 1,
        cd: 13,
        mul: 1.65,
        hits: 3,
        maxTargets: 2,
        critBonus: 0.24,
        dotKind: 'bleed',
        dotPct: 0.4,
        dotSec: 5,
        moveId: 3,
        desc: 'แทงทวนรัว 3 ฮิต แรง 165% (2 เป้า · คริ +24%) · ทำให้ศัตรูเลือดไหล 40%/วิ นาน 5 วิ',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'ค่ายทวนแปดทิศ',
        icon: '⚡',
        unlockLv: 1,
        cd: 22,
        mul: 2.65,
        hits: 2,
        maxTargets: 4,
        critBonus: 0.3,
        shieldSec: 3.5,
        hastePct: 0.28,
        hasteSec: 5,
        dodgeBonusPct: 0.2,
        dodgeBonusSec: 4,
        moveId: 4,
        desc: 'ควงทวน 2 ฮิต (4 เป้า) 265% (คริ +30%) · เกราะ 3.5 วิ + เร่งตีไว +28% + พริ้วหลบ +20%',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'ทวนสวรรค์ทลายทัพ',
        icon: '☄️',
        unlockLv: 1,
        cd: 46,
        mul: 4.9,
        hits: 3,
        maxTargets: 5,
        bossMul: 1.26,
        armorPenPct: 0.4,
        guaranteeCrit: true,
        detonateMul: 1.22,
        moveId: 5,
        desc: 'ทะยานแทง 3 ฮิต 490% (5 เป้า · เจาะเกราะ 40% · บอส ×1.26 · คริ 100%) · เป้าติดเลือดไหลโดนแรง ×1.22',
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
      desc: 'ยิงต่อเนื่องไวที่สุด · ATK +55% ปราณ · ยิงสะสมความร้อนลำกล้องเร่งความเร็วโจมตีขึ้นเรื่อยๆ สูงสุด +25%',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'ยิงรัวเจาะเกราะ',
        icon: '💥',
        unlockLv: 1,
        cd: 12,
        mul: 1.6,
        hits: 3,
        maxTargets: 2,
        critBonus: 0.2,
        armorPenPct: 0.45,
        armorBreakPct: 0.22,
        armorBreakSec: 5,
        moveId: 3,
        desc: 'กราดยิง 3 นัดรัว เจาะเกราะ 45% แรง 160% (2 เป้า · คริ +20%) + ทำลายเกราะ -22% นาน 5 วิ',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'ห่ากระสุนพิฆาต',
        icon: '🔥',
        unlockLv: 1,
        cd: 21,
        mul: 2.6,
        hits: 4,
        maxTargets: 4,
        critBonus: 0.22,
        hastePct: 0.35,
        hasteSec: 5.5,
        teamAtkBuffSec: 5,
        moveId: 4,
        desc: 'สาดกระสุน 4 ฮิต (4 เป้า) 260% · เร่งความเร็วปืนกล +35% (5.5 วิ) + บัฟทีมตีแรง 5 วิ',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'ปืนกลมังกรถล่มฟ้า',
        icon: '🌠',
        unlockLv: 1,
        cd: 44,
        mul: 5.05,
        hits: 5,
        maxTargets: 5,
        bossMul: 1.28,
        armorPenPct: 0.4,
        critBonus: 0.35,
        hastePct: 0.35,
        hasteSec: 6,
        moveId: 5,
        desc: 'มหากระสุน 5 ฮิตต่อเนื่อง 505% (5 เป้า · เจาะเกราะ 40% · บอส ×1.28 · คริ +35%) + โอเวอร์ไดรฟ์ยิงไว 6 วิ',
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
      desc: 'เสริมโจมตีจากค่าปราณ +50% · ฮีลทีมเป็นระยะ · รับดาเมจเบาลง 10% · ยันต์ช่วยสะกดอสูรและเร่งคูลดาวน์ปาร์ตี้',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'ยันต์ผนึกวิญญาณ',
        icon: '🪷',
        unlockLv: 1,
        cd: 14,
        mul: 1.55,
        maxTargets: 2,
        stunSec: 1.6,
        weakenPct: 0.26,
        weakenSec: 6,
        teamHealPct: 0.1,
        moveId: 1,
        desc: 'ซัดยันต์ผนึก 155% (2 เป้า) · สะกดมึนงง 1.6 วิ + กดพลังโจมตีอสูร -26% (6 วิ) + ฮีลทีม 10%',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'มณฑลระฆังแปดทิศ',
        icon: '🔔',
        unlockLv: 1,
        cd: 23,
        mul: 2.5,
        maxTargets: 5,
        shieldSec: 5,
        teamShield: true,
        teamAtkBuffSec: 5.5,
        cdRefundAllPct: 0.18,
        moveId: 4,
        desc: 'สั่นระฆัง 250% (5 เป้า) · กางเกราะมณฑลทั้งทีม 5 วิ + บัฟทีม 5.5 วิ + ลด CD สกิลทั้งทีม 18%',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'มหาตราผนึกเทวะ',
        icon: '✨',
        unlockLv: 1,
        cd: 48,
        mul: 4.7,
        maxTargets: 5,
        stunSec: 2.4,
        vulnPct: 0.25,
        vulnSec: 6,
        teamHealPct: 0.24,
        shieldSec: 5.5,
        teamShield: true,
        teamAtkBuffSec: 6,
        moveId: 5,
        desc: 'ตราผนึกสวรรค์ 470% · มึนงง 2.4 วิ + เปราะบาง +25% · ฮีลทีม 24% · เกราะทีม 5.5 วิ + บัฟทีม 6 วิ',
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
      desc: 'ดูดเลือด 8% ของดาเมจที่ทำได้ · คริ +12% (×2.05) · รับเบา 8% · ตั้งรับสำเร็จสวนหมัดปราณกลับทันที',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'หมัดปราณทลายหิน',
        icon: '👊',
        unlockLv: 1,
        cd: 12,
        mul: 1.65,
        stunSec: 1.8,
        armorPenPct: 0.3,
        lifestealPct: 0.25,
        selfHealPct: 0.08,
        moveId: 3,
        desc: 'ชกหมัดทะลวงเกราะ 30% แรง 165% · ซัดมึนงง 1.8 วิ + ดูดเลือด 25% + ฟื้น HP ตน 8%',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'พายุหมัดพยัคฆ์คำราม',
        icon: '🐯',
        unlockLv: 1,
        cd: 22,
        mul: 2.7,
        hits: 3,
        maxTargets: 4,
        critBonus: 0.25,
        shieldSec: 4,
        hastePct: 0.28,
        hasteSec: 5,
        lifestealPct: 0.22,
        selfHealPct: 0.1,
        moveId: 4,
        desc: 'รัวหมัด 3 ฮิต 4 เป้า 270% (คริ +25%) · ดูดเลือด 22% + ฟื้น 10% + เกราะ 4 วิ + เร่งตีไว +28%',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'หมัดเซียนสะท้านฟ้า',
        icon: '💥',
        unlockLv: 1,
        cd: 45,
        mul: 4.9,
        maxTargets: 4,
        bossMul: 1.28,
        stunSec: 2.2,
        lifestealPct: 0.35,
        selfHealPct: 0.2,
        guaranteeCrit: true,
        moveId: 5,
        desc: 'ชกหมัดเดียว 490% (บอส ×1.28 · คริ 100%) · มึนงง 2.2 วิ + ดูดเลือด 35% + ฟื้น HP 20%',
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
      desc: 'คริ +20% (×2.15) · ศัตรู HP <45% แรงขึ้น +28% · สกิลประทับตราเงาและพิษเพื่อรอระเบิดปิดฉาก',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'มีดเงาปลิดชีพ',
        icon: '🗡️',
        unlockLv: 1,
        cd: 12,
        mul: 1.65,
        hits: 2,
        critBonus: 0.28,
        markKind: 'shadow',
        markSec: 7,
        dotKind: 'poison',
        dotPct: 0.38,
        dotSec: 6,
        moveId: 3,
        desc: 'โฉบแทง 2 ฮิต 165% (คริ +28%) · ประทับตราเงามรณะ 7 วิ + อาบพิษ 38%/วิ นาน 6 วิ',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'พายุจันทร์เสี้ยวราตรี',
        icon: '🌀',
        unlockLv: 1,
        cd: 21,
        mul: 2.65,
        hits: 2,
        maxTargets: 4,
        critBonus: 0.35,
        dodgeBonusPct: 0.36,
        dodgeBonusSec: 4.5,
        hastePct: 0.25,
        hasteSec: 4.5,
        moveId: 4,
        desc: 'พายุเงา 2 ฮิต 4 เป้า 265% (คริ +35%) · เร้นเงาหลบหลีก +36% และตีไว +25% นาน 4.5 วิ',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'วิถีเงาดับตะวัน',
        icon: '🌑',
        unlockLv: 1,
        cd: 44,
        mul: 4.95,
        hits: 2,
        maxTargets: 3,
        bossMul: 1.3,
        guaranteeCrit: true,
        executeBonusPct: 0.45,
        detonateMul: 1.3,
        dodgeBonusPct: 0.4,
        dodgeBonusSec: 3,
        selfHealPct: 0.16,
        moveId: 2,
        desc: 'ฟันดับตะวัน 2 ฮิต 495% (บอส ×1.30 · คริ 100%) · แรงขึ้นตามเลือดศัตรูที่หาย +45% · ระเบิดตราเงา ×1.30 · หลบ +40%',
      },
    ],
  },
  12: {
    passive: {
      slot: 'passive',
      badge: 'ติดตัว',
      name: 'โทสะยักษ์มรกต',
      icon: '💚',
      unlockLv: 1,
      cd: 0,
      mul: 1,
      moveId: 0,
      desc: 'HP +18% · ลดดาเมจที่รับ 12% · สะสมโทสะสูงสุด 5 ขั้นเมื่อโดนตี/ใช้สกิล (โจมตี +5%/ขั้น · ร่างยักษ์ตีแรง +25%)',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'หมัดยักษ์ปฐพี',
        icon: '👊',
        unlockLv: 1,
        cd: 11,
        mul: 1.78,
        maxTargets: 2,
        armorBreakPct: 0.22,
        armorBreakSec: 6,
        weakenPct: 0.18,
        weakenSec: 5,
        moveId: 0,
        desc: 'ทุบหมัดคลื่นมรกต 2 เป้า 178% · ศัตรูเกราะแตก -22% (6 วิ) + อ่อนแรงตีเบา -18% (5 วิ)',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'กระโดดทุบแผ่นดินไหว',
        icon: '💥',
        unlockLv: 1,
        cd: 20,
        mul: 2.85,
        maxTargets: 4,
        stunSec: 1.8,
        selfHealPct: 0.16,
        shieldSec: 4,
        moveId: 2,
        desc: 'กระโดดทุบพื้น 4 เป้า 285% · มึนงง 1.8 วิ + ฟื้น HP 16% + กางเกราะคุ้มกาย 4 วิ',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'แปลงร่างยักษ์มรกต!',
        icon: '💚',
        unlockLv: 1,
        cd: 44,
        mul: 5.2,
        maxTargets: 4,
        bossMul: 1.32,
        guaranteeCrit: true,
        stunSec: 2.2,
        armorBreakPct: 0.28,
        armorBreakSec: 8,
        transformSec: 12,
        transformScale: 1.52,
        hastePct: 0.28,
        hasteSec: 12,
        regenPct: 0.045,
        regenSec: 12,
        moveId: 5,
        desc: 'คำรามทุบปฐพี 4 เป้า 520% (บอส ×1.32 · คริ 100%) · แปลงร่างยักษ์ตัวโต 1.52× นาน 12 วิ! มึนงง 2.2 วิ + เกราะแตก -28% + ตีไว +28% + ฟื้น 4.5%/วิ',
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
      desc: 'ปลุก 1 ใน 13 สายอาชีพเมื่อถึง Lv.5 แล้วจะใช้งานทักษะประจำสายได้ครบทุกท่าทันที',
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
  12: {
    primary: 'hybrid',
    badge: '❤️⚔️ เลือด + โจมตี',
    shortBadge: '💚❤️ ยักษ์',
    label: 'พลังชีวิต + พลังโจมตี',
    formulaText: '9% ❤️ ชีวิต + 80% ⚔️ โจมตี + 20% 🛡️ ป้องกัน',
    weights: { hp: 0.09, atk: 0.8, def: 0.2, spd: 0, qi: 0 },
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
  'โทสะยักษ์มรกต',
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
      'ท่านคืออาจารย์ผู้ก่อตั้ง “สำนักเซียนลอยฟ้า” ศิษย์ใหม่ที่เพิ่งเข้าสำนักจะช่วยกันทำไร่ ตัดไม้ ขุดหิน ตักน้ำ ก่อสร้างอาคาร และทะยานก้าวเมฆาข้ามสู่ลานค่ายกลกระบี่ลอยฟ้าใกล้เกาะเพื่อฝึกวิชา เมื่อถึง Lv.5 จะปลุกพลังสู่ 1 ใน 13 สายอาชีพอัตโนมัติ',
      'เรือนพักรวมโบราณและลานค่ายกลกระบี่สวรรค์ลอยฟ้าพร้อมหุ่นเป้าฝึกอยู่เบื้องใต้เกาะแล้ว กด “รับศิษย์” เพื่ออัญเชิญศิษย์รุ่นแรกเข้าสำนัก พัฒนาเลเวลสำนักเพื่อเพิ่มจำนวนศิษย์และหุ่นฝึกบนลาน',
    ],
    objective: 'กดรับศิษย์รุ่นแรก ฝึกฝนจนถึง Lv.5 และพัฒนาเลเวลสำนักเพื่อรับศิษย์เพิ่ม',
  },
  5: {
    chapter: 'บทที่ 1 · แท่นปลุกพลัง',
    title: 'สิบสามวิถีแห่งเซียน',
    paragraphs: [
      'ศิษย์รุ่นแรกเริ่มตื่นสายอาชีพอย่างเป็นรูปธรรม ทั้ง 13 สายอาชีพต่างมีความถนัดเฉพาะตัวและถือศาสตราวุธคู่กายตาม 7 ประเภท (ศาสตราคม อาวุธหนัก ยุทธภัณฑ์ประชิด ศาสตรายิง ปราณธาตุ ของขลังเซียน และจักรกลโบราณ)',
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
    durationSec: 5,
    basePrice: 18,
  },
  {
    id: 'herbal_tea',
    category: 'food',
    name: 'ชาผักสมุนไพร',
    icon: '🍵',
    inputs: { food: 3, water: 2 },
    durationSec: 7,
    basePrice: 32,
  },
  {
    id: 'steamed_bun',
    category: 'food',
    name: 'ซาลาเปาไอน้ำปราณ',
    icon: '🥟',
    inputs: { food: 4, wood: 1, water: 2 },
    durationSec: 9,
    basePrice: 54,
    minWarehouseLv: 2,
  },

  // 2) สิ่งก่อสร้าง (build)
  {
    id: 'clay_brick',
    category: 'build',
    name: 'อิฐดินเผาโบราณ',
    icon: '🧱',
    inputs: { dirt: 2, water: 1, wood: 1 },
    durationSec: 6,
    basePrice: 24,
  },
  {
    id: 'timber_plank',
    category: 'build',
    name: 'ไม้แปรรูปเข้าลิ่ม',
    icon: '🪵',
    inputs: { wood: 3, stone: 1 },
    durationSec: 6,
    basePrice: 25,
  },
  {
    id: 'carved_pillar',
    category: 'build',
    name: 'เสาศิลาแกะสลัก',
    icon: '🏛️',
    inputs: { stone: 3, dirt: 2, wood: 1 },
    durationSec: 9,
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
    durationSec: 6,
    basePrice: 24,
  },
  {
    id: 'bamboo_basket',
    category: 'utility',
    name: 'ตะกร้าสาน & ถังไม้',
    icon: '🧺',
    inputs: { wood: 2, dirt: 2 },
    durationSec: 6,
    basePrice: 24,
  },
  {
    id: 'stone_lantern',
    category: 'utility',
    name: 'โคมหินน้ำมันโบราณ',
    icon: '🏮',
    inputs: { stone: 2, wood: 2, water: 1 },
    durationSec: 8,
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
    durationSec: 7,
    basePrice: 26,
  },
  {
    id: 'stone_blade',
    category: 'weapon',
    name: 'ดาบศิลาลับคม',
    icon: '🗡️',
    inputs: { stone: 3, wood: 1, water: 1 },
    durationSec: 8,
    basePrice: 34,
  },
  {
    id: 'quenched_spear',
    category: 'weapon',
    name: 'หอกเหล็กชุบปราณ',
    icon: '🔱',
    inputs: { stone: 3, wood: 2, dirt: 2, water: 1 },
    durationSec: 10,
    basePrice: 72,
    minWarehouseLv: 3,
  },

  // 5) ชุด (armor)
  {
    id: 'linen_robe',
    category: 'armor',
    name: 'เสื้อผ้าฝ้ายชาวบ้าน',
    icon: '👕',
    inputs: { food: 2, water: 1, wood: 1 },
    durationSec: 6,
    basePrice: 25,
  },
  {
    id: 'padded_tunic',
    category: 'armor',
    name: 'ชุดฝึกยุทธบุนวม',
    icon: '🥋',
    inputs: { food: 3, dirt: 1, water: 2 },
    durationSec: 8,
    basePrice: 40,
  },
  {
    id: 'stoneplate_garb',
    category: 'armor',
    name: 'ชุดเกราะศิลาถัก',
    icon: '🛡️',
    inputs: { stone: 3, dirt: 2, food: 2, water: 1 },
    durationSec: 10,
    basePrice: 70,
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


