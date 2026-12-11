import { LN, RH } from './constants';
import type { DiscipleData, GearItem, GearSlot } from '../types/game';

export const GEAR_SLOTS: GearSlot[] = ['weapon', 'helm', 'armor', 'boots', 'bracelet'];

export const GEAR_SLOT_LABEL: Record<GearSlot, string> = {
  weapon: 'อาวุธ (เฉพาะสาย)',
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
export const GEAR_RARITY_COLOR = RH;

// Lineage-exclusive weapon names & icons (cannot be equipped across lineages)
const WEAPON_TEMPLATES: Record<number, { names: string[]; icon: string; weights: number[] }> = {
  0: {
    names: ['กระบี่ไม้ไผ่', 'กระบี่เหล็กกล้า', 'กระบี่เมฆาคล้อย', 'กระบี่เซียนทะลายฟ้า'],
    icon: '⚔️',
    weights: [2, 10, 1, 5, 1, 0],
  },
  1: {
    names: ['กระบองศิลา', 'ขวานเหล็กไหล', 'ง้าวพยัคฆ์คำราม', 'ค้อนเทพอสูรทลายภพ'],
    icon: '🪓',
    weights: [18, 4, 9, 1, 1, 0],
  },
  2: {
    names: ['พัดกระดาษปราณ', 'คทาหยกธาตุ', 'ลูกแก้วห้าธาตุ', 'คทาเซียนเบญจธาตุ'],
    icon: '🔮',
    weights: [4, 7, 1, 2, 10, 0],
  },
  3: {
    names: ['น้ำเต้าสมุนไพร', 'กระบองโอสถ', 'หม้อปรุงยาพกพา', 'น้ำเต้าเซียนอมฤต'],
    icon: '🧪',
    weights: [12, 3, 4, 2, 10, 0],
  },
  4: {
    names: ['หน้าไม้ไม้จันทน์', 'กระบอกยันต์กลไก', 'คันธนูค่ายกล', 'ศรกลสวรรค์ไร้พ่าย'],
    icon: '🏹',
    weights: [4, 4, 7, 2, 2, 10],
  },
};

// Universal armor/accessory templates (any disciple can equip)
const UNIVERSAL_TEMPLATES: Record<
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

let seq = 1;
const uid = () => `g_${Date.now().toString(36)}_${(seq++).toString(36)}_${Math.floor(Math.random() * 9999)}`;

export function rollGearItem(opts: {
  tier?: 'normal' | 'premium';
  sectLevel?: number;
  forceSlot?: GearSlot;
  forceRarity?: 0 | 1 | 2 | 3;
}): GearItem {
  const tier = opts.tier ?? 'normal';
  const rRoll = Math.random();
  let rarity: 0 | 1 | 2 | 3;
  if (opts.forceRarity != null) {
    rarity = opts.forceRarity;
  } else if (tier === 'premium') {
    rarity = rRoll < 0.36 ? 1 : rRoll < 0.82 ? 2 : 3;
  } else {
    rarity = rRoll < 0.5 ? 0 : rRoll < 0.82 ? 1 : rRoll < 0.96 ? 2 : 3;
  }

  const slot: GearSlot =
    opts.forceSlot ?? GEAR_SLOTS[Math.floor(Math.random() * GEAR_SLOTS.length)];
  const lv = Math.max(1, opts.sectLevel ?? 1);
  const rarityMul = [1, 1.8, 3.1, 5.2][rarity];
  const scale = (1 + (lv - 1) * 0.35) * rarityMul * (0.92 + Math.random() * 0.16);

  if (slot === 'weapon') {
    const ln = Math.floor(Math.random() * 5);
    const tpl = WEAPON_TEMPLATES[ln];
    const stats = tpl.weights.map((w) => Math.round(w * scale));
    return {
      id: uid(),
      slot,
      name: tpl.names[rarity],
      rarity,
      ln,
      lv,
      stats,
      icon: tpl.icon,
    };
  }

  const tpl = UNIVERSAL_TEMPLATES[slot];
  const stats = tpl.weights.map((w) => Math.round(w * scale));
  return {
    id: uid(),
    slot,
    name: tpl.names[rarity],
    rarity,
    lv,
    stats,
    icon: tpl.icon,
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
