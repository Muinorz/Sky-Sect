import { LN, RH } from './constants';
import type { DiscipleData, ForgeElement, ForgeMold, GearItem, GearSlot, WeaponAnimGroup } from '../types/game';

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
  ln: number; // 0..4 lineage index
  animGroup: WeaponAnimGroup;
  names: [string, string, string, string]; // common, spirit, precious, immortal
  icon: string;
  weights: number[]; // [hp, atk, def, spd, qi, array]
  fxColor?: number; // optional custom FX hex color
  weight?: number; // optional drop weight inside lineage (default 1)
}

/**
 * Extensible Weapon Catalog per Lineage (0..4)
 * Adding a new weapon:
 * 1. Add a WeaponDef entry in the target lineage array below.
 * 2. Register a matching 3D builder under WEAPON_BUILDERS[style] in models/characters.ts.
 */
export const WEAPON_CATALOG: Record<number, WeaponDef[]> = {
  // 0: สายกระบี่ (Sword)
  0: [
    {
      style: 'sword_classic',
      ln: 0,
      animGroup: 'sword',
      names: ['กระบี่ไม้ไผ่', 'กระบี่เหล็กกล้า', 'กระบี่เมฆาคล้อย', 'กระบี่เซียนทะลายฟ้า'],
      icon: '⚔️',
      weights: [2, 10, 1, 5, 1, 0],
      weight: 1.4,
    },
    {
      style: 'lightsaber_jade',
      ln: 0,
      animGroup: 'sword',
      names: ['ดาบแสงฝึกหัด', 'ดาบแสงผลึกปราณ', 'ดาบแสงดารา', 'ดาบแสงจักรวาลนิรันดร์'],
      icon: '⚔️',
      weights: [1, 11, 1, 6, 2, 0],
      fxColor: 0x3ee8ff,
      weight: 0.9,
    },
  ],

  // 1: สายกายา (Vanguard: Shields, Heavy Hammers, Armored Gauntlets)
  1: [
    {
      style: 'shield_xianxia',
      ln: 1,
      animGroup: 'shield',
      names: ['โล่ไม้ศิลา', 'โล่เหล็กไหล', 'โล่พยัคฆ์คำราม', 'โล่เทพอสูรเสวียนอู่'],
      icon: '🛡️',
      weights: [18, 4, 9, 1, 1, 0],
      weight: 1.15,
    },
    {
      style: 'shield_captain',
      ln: 1,
      animGroup: 'shield',
      names: ['โล่ดาวฝึกหัด', 'โล่ดาวเหล็กไหล', 'โล่ดาวพิทักษ์ภพ', 'โล่ดาวอมตะไวเบรเนียม'],
      icon: '🛡️',
      weights: [16, 6, 10, 2, 1, 0],
      fxColor: 0x4aa8ff,
      weight: 0.9,
    },
    {
      style: 'hammer_thor',
      ln: 1,
      animGroup: 'hammer',
      names: ['ค้อนศิลาสายฟ้า', 'ค้อนอสนีบาต', 'ค้อนเทพโยเนียร์', 'ค้อนอสนีบาตทลายสวรรค์'],
      icon: '🔨',
      weights: [12, 10, 5, 2, 2, 0],
      fxColor: 0x6ce8ff,
      weight: 0.9,
    },
    {
      style: 'gauntlet_iron',
      ln: 1,
      animGroup: 'gauntlet',
      names: ['ถุงมือเหล็กสุริยัน', 'ถุงมือเกราะปราณ', 'ถุงมือเกราะสุริยัน', 'ถุงมือแกนสุริยะมาร์คเซียน'],
      icon: '🦾',
      weights: [11, 9, 6, 3, 2, 0],
      fxColor: 0xffc848,
      weight: 0.9,
    },
  ],

  // 2: สายธาตุ (Elementalist: Staves, Scepters, Wands)
  2: [
    {
      style: 'staff_lotus',
      ln: 2,
      animGroup: 'staff',
      names: ['พัดกระดาษปราณ', 'คทาหยกธาตุ', 'ลูกแก้วห้าธาตุ', 'คทาเซียนเบญจธาตุ'],
      icon: '🔮',
      weights: [4, 7, 1, 2, 10, 0],
      weight: 1.2,
    },
    {
      style: 'scepter_loki',
      ln: 2,
      animGroup: 'staff',
      names: ['คทาอัญมณีฝึกหัด', 'คทาอัญมณีมิติ', 'คทาจ้าวเล่ห์มายา', 'คทามณีจิตวิญญาณนิรันดร์'],
      icon: '🔱',
      weights: [3, 8, 1, 3, 11, 0],
      fxColor: 0x38d8ff,
      weight: 0.9,
    },
    {
      style: 'wand_elder',
      ln: 2,
      animGroup: 'wand',
      names: ['ไม้กายสิทธิ์แกนอสูร', 'ไม้กายสิทธิ์พฤกษา', 'ไม้กายสิทธิ์เอลเดอร์', 'ไม้กายสิทธิ์จอมเวทนิรันดร์'],
      icon: '🪄',
      weights: [2, 7, 1, 5, 11, 0],
      fxColor: 0xa0f8ff,
      weight: 0.9,
    },
  ],

  // 3: สายโอสถ (Healer: Alchemy Gourds, Healing Wands)
  3: [
    {
      style: 'gourd_jade',
      ln: 3,
      animGroup: 'staff',
      names: ['น้ำเต้าสมุนไพร', 'กระบองโอสถ', 'หม้อปรุงยาพกพา', 'น้ำเต้าเซียนอมฤต'],
      icon: '🧪',
      weights: [12, 3, 4, 2, 10, 0],
      weight: 1.25,
    },
    {
      style: 'wand_life',
      ln: 3,
      animGroup: 'wand',
      names: ['กิ่งไม้อมฤต', 'ไม้กายสิทธิ์พฤกษา', 'คทาเอลเดอร์พฤกษาสวรรค์', 'ไม้กายสิทธิ์ฟื้นคืนชีพ'],
      icon: '🪄',
      weights: [10, 4, 4, 4, 11, 0],
      fxColor: 0x7affc8,
      weight: 0.85,
    },
  ],

  // 4: สายค่ายกล (Tactician: Spirit Bows, Repulsor Nano-Gauntlets)
  4: [
    {
      style: 'bow_runic',
      ln: 4,
      animGroup: 'bow',
      names: ['หน้าไม้ไม้จันทน์', 'กระบอกยันต์กลไก', 'คันธนูค่ายกล', 'ศรกลสวรรค์ไร้พ่าย'],
      icon: '🏹',
      weights: [4, 4, 7, 2, 2, 10],
      weight: 1.25,
    },
    {
      style: 'gauntlet_nano',
      ln: 4,
      animGroup: 'gauntlet',
      names: ['ปลอกแขนกลฝึกหัด', 'ปลอกแขนกลแสง', 'ถุงมือนาโนสุริยัน', 'เกราะแขนดารานาโนเทค'],
      icon: '🦾',
      weights: [3, 6, 5, 4, 2, 11],
      fxColor: 0xff6a3d,
      weight: 0.9,
    },
  ],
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

export function getWeaponDef(style?: string): WeaponDef | undefined {
  return style ? WEAPON_BY_STYLE[style] : undefined;
}

export function getDefaultWeaponAnimGroup(ln: number): WeaponAnimGroup {
  if (ln === 1) return 'shield';
  if (ln === 2 || ln === 3) return 'staff';
  if (ln === 4) return 'bow';
  return 'sword';
}

export function getWeaponAnimGroup(d?: DiscipleData | null): WeaponAnimGroup {
  if (!d) return 'sword';
  const style = d.eq?.weapon?.style;
  if (style && WEAPON_BY_STYLE[style]) {
    return WEAPON_BY_STYLE[style].animGroup;
  }
  return getDefaultWeaponAnimGroup(d.ln);
}

export function getWeaponFxColor(d?: DiscipleData | null): number | undefined {
  if (!d?.eq?.weapon) return undefined;
  if (d.eq.weapon.fxColor != null) return d.eq.weapon.fxColor;
  const style = d.eq.weapon.style;
  return style ? WEAPON_BY_STYLE[style]?.fxColor : undefined;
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

// Universal armor/accessory templates (any disciple can equip)
export const UNIVERSAL_TEMPLATES: Record<
  Exclude<GearSlot, 'weapon'>,
  { names: string[]; icon: string; weights: number[] }
> = {
  helm: {
    names: ['ผ้าโพกศีรษะฝึกยุทธ', 'มงกุฎหยกศิษย์เอก', 'หมวกเกราะมังกรเมฆ', 'ปิ่นเซียนประกายดารา'],
    icon: '🪖',
    weights: [14, 1, 5, 1, 4, 1],
  },
  armor: {
    names: ['เสื้อคลุมผ้าป่าน', 'เกราะหนังอสูร', 'อาภรณ์ไหมทอง', 'เกราะเซียนอมตะ'],
    icon: '🦺',
    weights: [22, 1, 8, 0, 2, 1],
  },
  boots: {
    names: ['รองเท้าฟางเดินเมฆ', 'รองเท้าบูทสายลม', 'รองเท้าเหยียบเมฆา', 'รองเท้าเซียนไร้เงา'],
    icon: '🥾',
    weights: [6, 3, 2, 8, 2, 1],
  },
  bracelet: {
    names: ['กำไลไม้กฤษณา', 'กำไลหยกจิตปราณ', 'กำไลผนึกวิญญาณ', 'กำไลเซียนฟ้าดิน'],
    icon: '📿',
    weights: [8, 4, 3, 3, 7, 5],
  },
};

export const FORGE_RARITY_RATES = {
  normal: [0.5, 0.32, 0.14, 0.04] as const,
  premium: [0, 0.36, 0.46, 0.18] as const,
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
      // Imbue a modest elemental imprint even on gear that didn't natively carry this stat
      stats[idx] = Math.max(1, Math.round(scale * (idx === 0 ? 2.4 : 1.15)));
    }
  });
}

export function rollGearItem(opts: {
  tier?: 'normal' | 'premium';
  sectLevel?: number;
  forceSlot?: GearSlot;
  forceRarity?: 0 | 1 | 2 | 3;
  element?: ForgeElement;
  focusSlot?: ForgeMold;
  focusLineage?: number | null;
}): GearItem {
  const tier = opts.tier ?? 'normal';
  const rRoll = Math.random();
  let rarity: 0 | 1 | 2 | 3;
  if (opts.forceRarity != null) {
    rarity = opts.forceRarity;
  } else {
    const [r0, r1, r2] = FORGE_RARITY_RATES[tier];
    rarity = rRoll < r0 ? 0 : rRoll < r0 + r1 ? 1 : rRoll < r0 + r1 + r2 ? 2 : 3;
  }

  let slot: GearSlot;
  if (opts.forceSlot) {
    slot = opts.forceSlot;
  } else if (opts.focusSlot && opts.focusSlot !== 'all' && Math.random() < 0.72) {
    slot = opts.focusSlot;
  } else {
    slot = GEAR_SLOTS[Math.floor(Math.random() * GEAR_SLOTS.length)];
  }

  const lv = Math.max(1, opts.sectLevel ?? 1);
  const rarityMul = [1, 1.8, 3.1, 5.2][rarity];
  const scale = (1 + (lv - 1) * 0.35) * rarityMul * (0.92 + Math.random() * 0.16);
  const elDef = opts.element ? FORGE_ELEMENT_MAP[opts.element] : undefined;
  const suffix = elDef ? `·${elDef.name}` : '';

  if (slot === 'weapon') {
    const hasFocusLn =
      opts.focusLineage != null && opts.focusLineage >= 0 && opts.focusLineage < 5;
    const ln =
      hasFocusLn && Math.random() < 0.72
        ? opts.focusLineage!
        : Math.floor(Math.random() * 5);
    const tpl = pickWeaponDef(ln);
    const stats = tpl.weights.map((w) => Math.round(w * scale));
    applyElementTemper(stats, scale, opts.element);
    return {
      id: uid(),
      slot,
      name: `${tpl.names[rarity]}${suffix}`,
      rarity,
      ln,
      lv,
      stats,
      icon: tpl.icon,
      element: opts.element,
      style: tpl.style,
      fxColor: tpl.fxColor,
    };
  }

  const tpl = UNIVERSAL_TEMPLATES[slot];
  const stats = tpl.weights.map((w) => Math.round(w * scale));
  applyElementTemper(stats, scale, opts.element);
  return {
    id: uid(),
    slot,
    name: `${tpl.names[rarity]}${suffix}`,
    rarity,
    lv,
    stats,
    icon: tpl.icon,
    element: opts.element,
  };
}

export function gearScore(item: GearItem): number {
  const s = item.stats;
  return Math.round(s[0] / 4 + s[1] * 2 + s[2] * 2 + s[3] + s[4] + s[5]);
}

export function gearSalvageValue(item: GearItem): number {
  return [18, 42, 95, 220][item.rarity] + item.lv * 6;
}

export function canEquipGear(d: DiscipleData, item: GearItem): { ok: boolean; reason?: string } {
  if (item.slot === 'weapon') {
    if (d.ln < 0) {
      return { ok: false, reason: 'ต้องปลุกสายพลัง (Lv.10) ก่อนจึงจะใส่อาวุธประจำสายได้' };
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
    // Enforce lineage rule even on loaded data
    if (it.slot === 'weapon' && (d.ln < 0 || it.ln !== d.ln)) continue;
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
