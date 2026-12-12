import type {
  LineageSkillDef,
  VillagerAgeGroup,
  VillagerGender,
  VillagerPrefix,
  VillagerProfile,
  WorkerSpecialtyId,
  WorkerStats,
} from '../types/game';

export const ERA = [
  '🏕 ยุคหมู่บ้าน',
  '🏙 ยุคเมืองการค้า',
  '🌆 ยุคมหานคร',
  '🏰 ยุคอาณาจักร',
  '🌌 ยุคนครลอยฟ้า',
];

// [wood, stone, dirt, water, coins]
export const COST: [number, number, number, number, number][] = [
  [25, 18, 18, 18, 180],
  [50, 36, 36, 36, 450],
  [90, 70, 70, 70, 750],
  [140, 100, 100, 100, 1200],
];

export const COSTB: Record<number, [number, number]> = {
  5: [8, 4],
  6: [7, 3],
  7: [8, 5],
  8: [10, 6],
  9: [2, 1],
  10: [3, 2],
  11: [3, 2],
  12: [3, 1],
  13: [4, 2],
  14: [3, 2],
  15: [10, 6],
  16: [9, 8],
  17: [10, 6],
  18: [8, 10],
  19: [16, 12],
  20: [8, 3],
  21: [5, 6],
  22: [2, 1],
  23: [4, 2],
  24: [7, 4],
  25: [3, 2],
  26: [4, 2],
  27: [3, 2],
  41: [2, 2],
  42: [2, 2],
  43: [2, 2],
  44: [2, 2],
};

export const LINEAGE_ARENA: Record<number, number> = {
  [-1]: 44,
  0: 29,
  1: 41,
  2: 42,
  3: 43,
  4: 30,
};

export const NM: Record<number, string> = {
  28: '⛺ ค่ายพักศิษย์',
  29: '⚔️ ลานฝึกสายกระบี่',
  30: '🏹 ลานฝึกสายค่ายกล',
  41: '🛡️ ลานฝึกสายกายา',
  42: '🔮 ลานฝึกสายธาตุ',
  43: '💊 ลานฝึกสายโอสถ',
  44: '🥋 ลานฝึกหัด — ลานฝึกพื้นฐานศิษย์ใหม่',
  31: '🔮 แท่นปลุกพลังเสร็จ — ศิษย์ฝึกเร็วขึ้น',
  32: '🧪 โรงโอสถเสร็จ — ยาทะลวงขั้นถูกลง',
  33: '📜 หอคัมภีร์เสร็จ — ศิษย์ทุกคนได้ EXP เพิ่ม',
  34: '🛶 ท่าเรือเหาะเปิดแล้ว — ชาวบ้านมาสมัครบ่อยขึ้น',
  4: '📦 ชาวบ้านสร้างคลังเก็บของเสร็จแล้ว!',
  5: '🏪 ตลาดเปิดแล้ว — ได้เพชรเพิ่มเรื่อยๆ',
  6: '🪚 โรงเลื่อยเสร็จ — เก็บไม้หินได้มากขึ้น',
  7: '🗼 หอสายฟ้าเสร็จ — ป้องกันสำนักอัตโนมัติ',
  8: '⛩ ศาลเจ้าเสร็จ — บรรยากาศสำนักสงบร่มเย็น',
  15: '🏫 โรงเรียนเปิดแล้ว — ศิษย์ได้ EXP เพิ่ม',
  16: '⚒ โรงตีเหล็กเสร็จ — เสริมพลังอาวุธสำนัก',
  17: '⚔ ค่ายฝึกเสร็จ — เพิ่มพลังป้องกันสำนัก',
  18: '🔭 หอดูดาวเสร็จ — ได้เพชรจากดวงดาวเพิ่ม',
  19: '🏛 ศาลาว่าการเสร็จ — เมืองรับประชากรได้มากขึ้น',
  20: '🥖 เบเกอรี่เปิดแล้ว — ผลผลิตอาหารเพิ่มขึ้น',
  21: '⛲ น้ำพุกลางเมืองเปิดแล้ว',
  24: '🎠 ม้าหมุนเปิดให้เด็กๆ เล่นแล้ว!',
  25: '🔥 กองไฟอบอุ่นตั้งขึ้นแล้ว',
  26: '🌉 สะพานไม้สร้างเสร็จ — เดินข้ามลำธารได้สบาย',
  35: '🌿 แปลงผักสมุนไพรวิญญาณพร้อมแล้ว — ได้เหรียญทุกวินาที',
  36: '🦴 โรงแล่และตลาดค้าอสูรเปิดแล้ว — ขายชิ้นส่วนอสูรได้ราคาดีขึ้น',
  37: '⚗️ โรงปรุงโอสถเสร็จ — ยาทะลวงขั้นถูกลง ศิษย์ได้ EXP เพิ่ม',
  38: '🔨 โรงหลอมศาสตราวุธเสร็จ — ศิษย์ได้ ATK/DEF เพิ่ม',
  39: '🏥 เรือนหมอเทวดาเสร็จ — ศิษย์บาดเจ็บฟื้นไวขึ้น',
  40: '🛏 เรือนพักศิษย์เสร็จ — รับศิษย์ได้มากขึ้น',
};

export const LN = [
  { n: 'สายกระบี่', i: '⚔️', c: 0xe05050, g: [3, 4, 1, 4, 1, 0] },
  { n: 'สายกายา', i: '🛡️', c: 0x50d070, g: [9, 1, 4, 1, 1, 0] },
  { n: 'สายธาตุ', i: '🔮', c: 0x4aa8ff, g: [3, 3, 1, 2, 4, 0] },
  { n: 'สายโอสถ', i: '💊', c: 0xff7ac8, g: [6, 1, 2, 1, 4, 0] },
  { n: 'สายค่ายกล', i: '🏹', c: 0xf0a030, g: [3, 1, 4, 1, 1, 4] },
];

export const RT = [
  { n: 'ชาวบ้านธรรมดา', i: '⚪', m: 1, e: 1, k: 0, t: 'กำลังหลักพื้นฐาน' },
  { n: 'ศิษย์หัวไว', i: '🟢', m: 1.3, e: 1.25, k: 0, t: 'EXP +25%' },
  { n: 'อัจฉริยะรอบร้อยปี', i: '🔵', m: 1.8, e: 1.5, k: 0.15, t: 'EXP +50% · คริ +15%' },
  { n: 'กายาเซียนจุติ', i: '🟡', m: 2.5, e: 2, k: 0.3, t: 'EXP ×2 · คริ +30% · สุสาน ×2' },
];

export const RH = ['#d8d0bc', '#5ae07a', '#4ab0ff', '#ffd23a'];
export const PH = ['เพลิงสุริยัน', 'อัสนีบาต', 'ศิลาอมตะ', 'โชคลาภสวรรค์'];
export const PI = ['🔥', '⚡', '🛡️', '💰'];
export const TN = ['ศิษย์ฝึกหัด', 'ผู้ฝึกยุทธ', 'ยอดฝีมือ', 'ปรมาจารย์', 'เซียน'];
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

export const LN_MOVES: Record<number, string[]> = {
  [-1]: ['ฟันดาบขวา', 'ฟันดาบซ้าย', 'กระโดดฟันหนัก', 'พุ่งแทงตรง', 'หมุนตัวฟาด', 'เสยดาบขึ้นฟ้า'],
  0: ['ฟันกระบี่ขวา', 'ตวัดกระบี่ซ้าย', 'ผ่าเมฆลงทัณฑ์', 'พุ่งแทงจุดตาย', 'พายุกระบี่หมุน', 'เสยกระบี่ทะยานฟ้า'],
  1: ['ฟาดโล่ขวา', 'กวาดโล่ซ้าย', 'ทุบโล่ปฐพี', 'พุ่งโล่กระแทก', 'ควงโล่แปดทิศ', 'โล่สะท้านพยัคฆ์'],
  2: ['ซัดศรปราณธาตุ', 'กวาดคลื่นวารี', 'เรียกอัสนีฟาด', 'ลำแสงดาราพุ่ง', 'ร่ายวงแหวนธาตุ', 'ปะทุเพลิงสุริยัน'],
  3: ['สะบัดคลื่นโอสถ', 'พัดหมอกหยกซ้าย', 'น้ำเต้ากดปราณ', 'เข็มปราณเจาะจุด', 'รำหมอกบุปผา', 'ชูโอสถฟื้นฟ้า'],
  4: ['ยิงศรกลเร็ว', 'ยิงศรคู่แฝด', 'ระดมศรขึ้นฟ้า', 'เล็งศรเจาะเกราะ', 'ควงยิงพายุศร', 'ศรอัสนีหนักหน่วง'],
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
export const RSM = [90, 180, 300, 450];
export const RSB = [300, 420, 600, 900];
export const LR = ['Lv.1–15', 'Lv.16–35', 'Lv.36–60', 'Lv.61–90'];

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
export const FN = (t: number) => t < 9 || (t >= 15 && t <= 20) || (t >= 31 && t <= 40);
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
  40: [120, 300],
};

export const HTF = (t: number, L: number) => {
  const r = HTR[t] || [6, 6];
  return (r[0] + (r[1] - r[0]) * Math.min(1, Math.max(0, (L - 1) / 29))) * 0.36;
};

export const NB: Record<number, { c: number; m: Record<string, number> }> = {
  4: { c: 30, m: { w: 4, s: 4, dt: 3, wa: 2 } },
  35: { c: 40, m: { w: 4, s: 4, dt: 4, wa: 4, b: 2 } },
  36: { c: 50, m: { w: 5, s: 5, dt: 5, wa: 5, b: 3, h: 1 } },
  37: { c: 60, m: { w: 6, s: 6, dt: 6, wa: 6, d: 2 } },
  38: { c: 80, m: { w: 8, s: 8, dt: 8, wa: 8, h: 3, e: 2 } },
  39: { c: 45, m: { w: 5, s: 5, dt: 5, wa: 5, b: 2, d: 1 } },
  40: { c: 100, m: { w: 10, s: 10, dt: 10, wa: 10, e: 5 } },
};

export const NBIC: Record<string, string> = {
  c: '🪙',
  w: '🪵',
  s: '🪨',
  dt: '🟤',
  wa: '💧',
  b: '🦴',
  h: '🐺',
  d: '🧪',
  e: '🔮',
};

export const LND: Record<number, string> = {
  [-1]: 'ยังไม่ได้ปลุกสายพลัง — จะสุ่มปลุกสายพลังอัตโนมัติเมื่อถึง Lv.10 (ปลดล็อคติดตัวและทักษะ 1)',
  0: '⚔️ สายกระบี่: ยอดนักรบคริแรง ฟาดฟันสมุนและปิดฉากบอสด้วยคลื่นกระบี่',
  1: '🛡️ สายกายา: แนวหน้ารับดาเมจ ฟื้นฟูและกางเกราะแกร่ง พร้อมหา 🪙 ในสำนัก',
  2: '🔮 สายธาตุ: จอมเวทปราณธาตุ โจมตีหมู่รุนแรงและถล่มทั้งสนามด้วยเพลิงสุริยัน',
  3: '💊 สายโอสถ: ผู้ฟื้นฟูประจำทีม ฮีลเลือดทั้งกลุ่มและมอบบัฟตีแรงในสนามรบ',
  4: '🏹 สายค่ายกล: ตั้งป้อมกลยิงเสริมพลังค่ายกล ถล่มหมู่และช่วยผลิต 🪵/🪨',
};

export const SKILL_UNLOCK_LVS = {
  passive: 10,
  s1: 10,
  s2: 20,
  s3: 35,
  ult: 50,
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
  desc: 'ฝึกฝนกระบวนท่าพื้นฐานเพื่อรอปลุกสายพลังและปลดล็อคทักษะ 1 ที่ Lv.10',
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
      unlockLv: 10,
      cd: 0,
      mul: 1,
      moveId: 0,
      desc: 'โอกาสคริ +20% (เพิ่มตาม SPD) · คริแรง ×2.5 · ฟันสมุนแรง ×2.5',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'ดรรชนีกระบี่ทลาย',
        icon: '⚡',
        unlockLv: 10,
        cd: 4,
        mul: 1.5,
        critBonus: 0.25,
        moveId: 3,
        desc: 'พุ่งแทงจุดตาย สร้างความเสียหาย 150% และเพิ่มโอกาสคริ +25%',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'กระบี่เงาจันทร์',
        icon: '🌙',
        unlockLv: 20,
        cd: 7,
        mul: 2.25,
        maxTargets: 2,
        critBonus: 0.2,
        moveId: 1,
        desc: 'ฟาดฟันคลื่นกระบี่ 225% กระแทกศัตรูสูงสุด 2 เป้าหมาย',
      },
      {
        slot: 's3',
        badge: '3',
        name: 'พายุหมื่นกระบี่',
        icon: '🌪️',
        unlockLv: 35,
        cd: 11,
        mul: 3.05,
        maxTargets: 4,
        guaranteeCrit: true,
        moveId: 4,
        desc: 'ปล่อยพายุกระบี่โจมตีหมู่สูงสุด 4 เป้าหมาย 305% (คริ 100%)',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'กระบี่สวรรค์ผ่าเมฆ',
        icon: '☄️',
        unlockLv: 50,
        cd: 18,
        mul: 5.2,
        maxTargets: 3,
        bossMul: 1.35,
        guaranteeCrit: true,
        moveId: 2,
        desc: 'เรียกกระบี่สวรรค์ฟาดผ่า 520% (แรง ×1.35 ใส่บอส · คริ 100%)',
      },
    ],
  },
  1: {
    passive: {
      slot: 'passive',
      badge: 'ติดตัว',
      name: 'กายาเหล็กไหล',
      icon: '🛡️',
      unlockLv: 10,
      cd: 0,
      mul: 1,
      moveId: 0,
      desc: 'ยืนแนวหน้าต้านบอส รับดาเมจเบาลง 12% และช่วยหา 🪙 เมื่ออยู่สำนัก',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'โล่ผ่าศิลา',
        icon: '🛡️',
        unlockLv: 10,
        cd: 4.5,
        mul: 1.45,
        selfHealPct: 0.08,
        moveId: 1,
        desc: 'กระแทกโล่หนัก 145% พร้อมฟื้นฟู HP ตัวเอง 8%',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'ขุนเขากดทับ',
        icon: '⛰️',
        unlockLv: 20,
        cd: 7.5,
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
        unlockLv: 35,
        cd: 11,
        mul: 2.95,
        maxTargets: 4,
        selfHealPct: 0.15,
        moveId: 4,
        desc: 'หมุนโล่พยัคฆ์หมู่ 4 ตัว 295% และฟื้นฟู HP ตัวเอง 15%',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'กายาเทพอมตะ',
        icon: '🔱',
        unlockLv: 50,
        cd: 18,
        mul: 4.8,
        maxTargets: 5,
        selfHealPct: 0.28,
        shieldSec: 6,
        moveId: 5,
        desc: 'ระเบิดคลื่นโล่กายาหมู่ 5 ตัว 480% ฟื้น HP 28% + เกราะแกร่ง 6 วิ',
      },
    ],
  },
  2: {
    passive: {
      slot: 'passive',
      badge: 'ติดตัว',
      name: 'ปราณธาตุนิรันดร์',
      icon: '🔮',
      unlockLv: 10,
      cd: 0,
      mul: 1,
      moveId: 0,
      desc: 'เสริมพลังโจมตีจากค่าปราณ +60% และฟาดสมุนกระจาย 3 เป้าหมาย',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'ศรอัคคีเผาผลาญ',
        icon: '🔥',
        unlockLv: 10,
        cd: 4,
        mul: 1.55,
        maxTargets: 2,
        moveId: 3,
        desc: 'ยิงปราณอัคคี 155% เผาผลาญศัตรูสูงสุด 2 เป้าหมาย',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'สายฟ้าฟาดปฐพี',
        icon: '⚡',
        unlockLv: 20,
        cd: 7,
        mul: 2.35,
        maxTargets: 4,
        critBonus: 0.2,
        moveId: 2,
        desc: 'เรียกอัสนีฟาดหมู่ 4 เป้าหมาย 235% (โอกาสคริ +20%)',
      },
      {
        slot: 's3',
        badge: '3',
        name: 'วงแหวนห้าธาตุ',
        icon: '🌐',
        unlockLv: 35,
        cd: 11,
        mul: 3.2,
        maxTargets: 5,
        bossMul: 1.2,
        moveId: 4,
        desc: 'ร่ายมหาเวท 5 ธาตุ โจมตีหมู่ 5 ตัว 320% (แรง +20% ใส่บอส)',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'เพลิงสุริยันพวยพุ่ง',
        icon: '☀️',
        unlockLv: 50,
        cd: 18,
        mul: 5.5,
        maxTargets: 6,
        bossMul: 1.2,
        moveId: 5,
        desc: 'เรียกดาวเพลิงสุริยันถล่มทั้งกลุ่ม (6 ตัว) 550% สะท้านฟ้า',
      },
    ],
  },
  3: {
    passive: {
      slot: 'passive',
      badge: 'ติดตัว',
      name: 'กลิ่นอายโอสถเซียน',
      icon: '🌿',
      unlockLv: 10,
      cd: 0,
      mul: 1,
      moveId: 0,
      desc: 'ฟื้นฟู HP เพื่อนร่วมทีมบนเกาะทุกวินาที + บัฟดาเมจทีมสูงสุด +50%',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'ปราณหยกบริสุทธิ์',
        icon: '💚',
        unlockLv: 10,
        cd: 4.5,
        mul: 1.35,
        teamHealPct: 0.1,
        moveId: 1,
        desc: 'ซัดคลื่นโอสถ 135% พร้อมฟื้น HP เพื่อนร่วมทีมทั้งเกาะ 10%',
      },
      {
        slot: 's2',
        badge: '2',
        name: 'หมอกบุปผาร่ายรำ',
        icon: '🌸',
        unlockLv: 20,
        cd: 7.5,
        mul: 2.0,
        maxTargets: 3,
        teamHealPct: 0.14,
        moveId: 4,
        desc: 'ปล่อยหมอกโอสถหมู่ 3 ตัว 200% และฮีลทั้งทีมบนเกาะ 14%',
      },
      {
        slot: 's3',
        badge: '3',
        name: 'น้ำเต้าเทพกดข่ม',
        icon: '🏺',
        unlockLv: 35,
        cd: 11,
        mul: 2.75,
        maxTargets: 4,
        teamAtkBuffSec: 6,
        moveId: 2,
        desc: 'พลังน้ำเต้าทอง 4 ตัว 275% + มอบบัฟทีมตีแรงขึ้น 6 วินาที',
      },
      {
        slot: 'ult',
        badge: 'อันติ',
        name: 'แสงโอสถฟื้นฟ้า',
        icon: '✨',
        unlockLv: 50,
        cd: 18,
        mul: 4.2,
        maxTargets: 5,
        teamHealPct: 0.3,
        teamAtkBuffSec: 8,
        moveId: 5,
        desc: 'ชำระล้างทั้งสนาม 420% ฮีลทั้งทีม 30% HP + บัฟตีแรง 8 วินาที',
      },
    ],
  },
  4: {
    passive: {
      slot: 'passive',
      badge: 'ติดตัว',
      name: 'กลไกค่ายกลเซียน',
      icon: '⚙️',
      unlockLv: 10,
      cd: 0,
      mul: 1,
      moveId: 0,
      desc: 'ตั้งป้อมกลช่วยรบ เสริมพลังค่ายกล +80% และผลิต 🪵/🪨 ที่สำนัก',
    },
    actives: [
      {
        slot: 's1',
        badge: '1',
        name: 'ศรกลคู่พิฆาต',
        icon: '🏹',
        unlockLv: 10,
        cd: 4,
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
        unlockLv: 20,
        cd: 7,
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
        unlockLv: 35,
        cd: 11,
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
        unlockLv: 50,
        cd: 18,
        mul: 5.1,
        maxTargets: 5,
        bossMul: 1.3,
        critBonus: 0.35,
        moveId: 5,
        desc: 'ยิงมหาศรอัสนีผ่าปฐพี 510% (แรง ×1.30 ใส่บอส · คริ +35%)',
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
      desc: `ปลุกสายพลังเมื่อถึง Lv.10 แล้วจะได้รับทักษะประจำสาย (ปลดล็อคที่ Lv.${sk.unlockLv})`,
    }));
    return [NOVICE_PASSIVE, ...fallback];
  }
  return [kit.passive, ...kit.actives];
}

export const PHD = [
  '🔥 กายาเพลิงสุริยัน: ดาเมจทั้งหมด +25% และเพิ่มพลังโจมตีบอสทั้งทีม',
  '⚡ กายาอัสนีบาต: ดาเมจ +40% ออกท่าไว +40% และเคลื่อนที่คล่องตัว',
  '🛡️ กายาศิลาอมตะ: HP สูงสุด +35% และฟื้นฟูตัวเองเร็วขึ้น 1.5 เท่า',
  '💰 กายาโชคลาภสวรรค์: ดรอป 🪙 และวัตถุดิบอสูรเพิ่มเป็นพิเศษ',
];

export const BN = [
  'คมกระบี่ไร้เทียมทาน',
  'กายาเหล็กไหล',
  'ปราณธาตุเข้มข้น',
  'กลิ่นอายโอสถ',
  'กลไกแม่นยำ',
];

export const ZN = [
  { n: 'plaza', t: [19, 21, 24, 25, 8], a: [1.0, -2.0] as [number, number], w: 1 },
  { n: 'home', t: [2, 3, 39, 40], a: [-2.0, 1.5] as [number, number], w: 1.4 },
  { n: 'learn', t: [31, 32, 33, 37, 15, 16, 18], a: [-2.0, -2.0] as [number, number], w: 1.3 },
  { n: 'train', t: [28, 29, 30, 41, 42, 43, 44, 7, 17, 38], a: [1.5, 1.5] as [number, number], w: 1.5 },
  { n: 'econ', t: [0, 20, 4, 5, 6, 34, 35, 36], a: [2.5, -1.5] as [number, number], w: 1.2 },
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
      'ท่านคืออาจารย์ผู้ก่อตั้ง “สำนักเซียนลอยฟ้า” ชาวบ้านผู้รอดชีวิตจะช่วยกันทำไร่ ตัดไม้ ขุดหิน ตักน้ำ และก่อสร้างบ้านเรือนขึ้นใหม่ ขณะเดียวกันท่านสามารถคัดเลือกศิษย์ ปลุกสายพลังทั้ง 5 วิถี และหลอมยุทธภัณฑ์ให้พร้อมศึก',
      'ศิษย์รุ่นบุกเบิก 2 คนได้เดินทางมาถึงลานฝึกพร้อมกับท่านแล้ว เหนือหมู่เมฆขึ้นไป อสูรผู้ครอบครองแก่นปราณกำลังเฝ้ารออยู่',
    ],
    objective: 'สร้างสำนัก ดูแลชาวบ้าน ฝึกศิษย์ และเตรียมบุกเกาะอสูรชั้นแรก',
  },
  5: {
    chapter: 'บทที่ 1 · แท่นปลุกพลัง',
    title: 'ห้าวิถีแห่งเซียน',
    paragraphs: [
      'ศิษย์รุ่นแรกเริ่มตื่นสายพลังอย่างเป็นรูปธรรม ทั้งกระบี่ กายา ธาตุ โอสถ และค่ายกล ต่างมีวิถีการฝึกฝนและบทบาทในสนามรบของตนเอง',
      'จงจัดเตรียมศาสตราวุธและยุทธภัณฑ์ให้พร้อม แล้วส่งพวกเขาทะยานสู่เกาะเมฆาขาวเพื่อชิงแก่นอสูรดวงแรกกลับมาเสริมรากฐานสำนัก',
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
  // Note: Style 6 is now full combed-back hair + low bun (zero baldness across all styles)
  if (gender === 'f') {
    if (age === 'elder') return [2, 4, 6, 1][(Math.random() * 4) | 0];
    if (age === 'youth') return [4, 5, 2, 3][(Math.random() * 4) | 0];
    return [2, 4, 5, 6, 1][(Math.random() * 5) | 0];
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
  return {
    gender,
    age,
    prefix,
    hairStyle: pickVillagerHairStyle(gender, age),
    hairColorIdx: age === 'elder' ? (Math.random() * 3) | 0 : (Math.random() * 4) | 0,
    skinIdx: (Math.random() * 5) | 0,
    clothIdx: (Math.random() * 6) | 0,
    pantsIdx: (Math.random() * 5) | 0,
    hatColorIdx: (Math.random() * 5) | 0,
    hasApron: gender === 'f' ? Math.random() < 0.55 : Math.random() < 0.28,
    hasBeard: gender === 'm' && age !== 'youth' ? Math.random() < (age === 'elder' ? 0.65 : 0.25) : false,
    hasSkirt: gender === 'f',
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
  { lv: 1, minExp: 20, title: 'ชำนาญ', color: '#80c8ff', spdBonus: 0.08, yieldBonus: 0 },
  { lv: 2, minExp: 60, title: 'เชี่ยวชาญ', color: '#8ee08a', spdBonus: 0.16, yieldBonus: 1 },
  { lv: 3, minExp: 140, title: 'ปรมาจารย์', color: '#ffd26a', spdBonus: 0.25, yieldBonus: 2 },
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

export const WORKER_RANK_TIERS = [
  { r: 0 as const, n: 'ชาวบ้านธรรมดา', i: '⚪', c: '#d8d2c6', spdBonus: 0, endBonus: 0, yieldBonus: 0, t: 'กำลังหลักพื้นฐานของสำนัก' },
  { r: 1 as const, n: 'ชาวบ้านชำนาญ', i: '🟢', c: '#7ff08f', spdBonus: 0.14, endBonus: 0.14, yieldBonus: 0, t: 'ทำงานคล่องแคล่ว +14% อึดขึ้น +14%' },
  { r: 2 as const, n: 'ยอดฝีมือสำนัก', i: '🔵', c: '#7be3ff', spdBonus: 0.3, endBonus: 0.3, yieldBonus: 1, t: 'ความเร็ว +30% · อึด +30% · แบก +1 ชิ้น' },
  { r: 3 as const, n: 'เซียนแรงงาน', i: '🟡', c: '#ffe066', spdBonus: 0.52, endBonus: 0.52, yieldBonus: 2, t: 'ความเร็ว +52% · อึด +52% · แบก +2 ชิ้น' },
] as const;

export const DISCIPLE_RANK_COSTS: ReadonlyArray<{ gems: number; es: number }> = [
  { gems: 60, es: 1 },
  { gems: 140, es: 3 },
  { gems: 300, es: 8 },
];
export const DISCIPLE_PHYSIQUE_COST = 40;
export const DISCIPLE_LINEAGE_SWITCH_COST = { gems: 60, es: 1 } as const;

export const WORKER_RANK_COSTS: ReadonlyArray<{ gems: number; food: number; es: number }> = [
  { gems: 45, food: 15, es: 0 },
  { gems: 110, food: 35, es: 1 },
  { gems: 240, food: 60, es: 3 },
];
export const WORKER_TRAIT_COST = 30;
export const WORKER_TRAIN_CRAFT = { gems: 25, food: 10, expGain: 40 } as const;

export function getWorkerTraitIndexByName(traitName?: string): number {
  const idx = WORKER_TRAITS.findIndex((t) => t.trait === traitName);
  return idx >= 0 ? idx : 5;
}

export function computeWorkerBaseStats(
  traitIdx: number,
  rank: 0 | 1 | 2 | 3
): {
  baseGatherSpd: number;
  baseBuildSpd: number;
  baseMoveSpd: number;
  baseEndurance: number;
  baseYield: number;
} {
  const tr = WORKER_TRAITS[Math.max(0, Math.min(WORKER_TRAITS.length - 1, traitIdx))];
  const rk = WORKER_RANK_TIERS[Math.max(0, Math.min(3, rank))];
  return {
    baseGatherSpd: +Math.max(0.85, 1 + tr.gather + rk.spdBonus).toFixed(2),
    baseBuildSpd: +Math.max(0.85, 1 + tr.build + rk.spdBonus).toFixed(2),
    baseMoveSpd: +Math.max(0.85, 1 + tr.move + rk.spdBonus).toFixed(2),
    baseEndurance: +Math.max(0.85, 1 + tr.end + rk.endBonus).toFixed(2),
    baseYield: tr.yieldB + rk.yieldBonus,
  };
}

export function rollWorkerStats(_idx = 0): {
  maxStamina: number;
  wStats: WorkerStats;
} {
  const traitIdx = 5; // uniform balanced novice starter (zero gacha)
  const rank = 0 as const;
  const tr = WORKER_TRAITS[traitIdx];
  const base = computeWorkerBaseStats(traitIdx, rank);
  const maxStamina = Math.round(100 * base.baseEndurance);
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
      rank,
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
  0: { n: '🌾 แปลงข้าวทิพย์', d: 'ผลิตเสบียงอาหารให้สำนัก' },
  1: { n: '⛲ บ่อน้ำศักดิ์สิทธิ์', d: 'แหล่งน้ำและเพิ่มความอุดมสมบูรณ์' },
  2: { n: '🏠 เรือนพำนักชาวบ้าน', d: 'เพิ่มจำนวนประชากรชาวบ้าน' },
  3: { n: '🏯 เรือนศิษย์พื้นฐาน', d: 'ที่พักและจุดฟื้นฟูของศิษย์' },
  4: { n: '📦 คลังเก็บของสำนัก', d: 'เก็บทรัพยากรรวมที่เดียว & เพิ่มความจุ 🪵🪨🟤💧 (+25/ขั้น)' },
  5: { n: '🏪 ตลาดการค้า', d: 'สร้างเหรียญ 🪙 อัตโนมัติ' },
  6: { n: '🪚 โรงเลื่อยไม้', d: 'เพิ่มประสิทธิภาพการเก็บไม้และหิน' },
  7: { n: '🗼 หอสายฟ้า', d: 'เสริมพลังป้องกันสำนัก' },
  8: { n: '⛩ ศาลเจ้าเซียน', d: 'จุดนั่งสมาธิและสงบจิตใจ' },
  9: { n: '🌿 พุ่มไม้ประดับ', d: 'ตกแต่งทัศนียภาพสำนัก' },
  10: { n: '🪨 สวนหินเซียน', d: 'ตกแต่งทัศนียภาพสำนัก' },
  11: { n: '🏮 โคมไฟหินโบราณ', d: 'ให้แสงสว่างรอบลานสำนัก' },
  12: { n: '🌸 ต้นซากุระเซียน', d: 'ตกแต่งทัศนียภาพสำนัก' },
  13: { n: '🎍 กอไผ่หยก', d: 'ตกแต่งทัศนียภาพสำนัก' },
  14: { n: '🗿 แท่นศิลาจารึก', d: 'ตกแต่งทัศนียภาพสำนัก' },
  15: { n: '🏫 สถานศึกษาเซียน', d: 'เพิ่มค่าประสบการณ์ EXP ศิษย์' },
  16: { n: '⚒ โรงตีเหล็ก', d: 'เสริมอาวุธและอุปกรณ์สำนัก' },
  17: { n: '⚔ ค่ายฝึกยุทธ', d: 'เสริมพลังป้องกันของสำนัก' },
  18: { n: '🔭 หอดูดาว', d: 'สร้างเหรียญ 🪙 จากพลังดวงดาว' },
  19: { n: '🏛 ศาลาว่าการสำนัก', d: 'เพิ่มเพดานประชากรในเมือง' },
  20: { n: '🥖 โรงอบขนมปัง', d: 'เพิ่มผลผลิตเสบียงอาหาร' },
  21: { n: '⛲ น้ำพุลานกว้าง', d: 'จุดพักผ่อนหย่อนใจกลางลาน' },
  22: { n: '🪷 ศาลาพักใจ', d: 'ตกแต่งทัศนียภาพสำนัก' },
  23: { n: '🌲 สนโบราณประดับ', d: 'ตกแต่งทัศนียภาพสำนัก' },
  24: { n: '🎠 ม้าหมุนสำนัก', d: 'จุดพักผ่อนสร้างความรื่นเริง' },
  25: { n: '🔥 กองไฟอบอุ่น', d: 'จุดนั่งผิงไฟพักผ่อน' },
  26: { n: '🌉 สะพานไม้', d: 'ทางเดินข้ามลำธารวิญญาณ' },
  27: { n: '🍵 ศาลาชงชา', d: 'จุดนั่งจิบชาพักผ่อน' },
  28: { n: '⛺ ค่ายพักศิษย์', d: 'จุดรวมพลศิษย์เอกประจำสำนัก' },
  29: { n: '⚔️ ลานฝึกสายกระบี่', d: 'ลานฝึกฟาดฟันกระบี่ของศิษย์สายกระบี่' },
  30: { n: '🏹 ลานฝึกสายค่ายกล', d: 'ลานฝึกยิงเป้าและค่ายกลของศิษย์สายค่ายกล' },
  31: { n: '🔮 แท่นปลุกพลัง', d: 'เร่งความเร็วการฝึกวิชาทั้งสำนัก' },
  32: { n: '🧪 โรงโอสถโบราณ', d: 'ลดต้นทุนยาทะลวงขั้น' },
  33: { n: '📜 หอคัมภีร์', d: 'เพิ่มค่าประสบการณ์ EXP ให้ศิษย์ทุกคน' },
  34: { n: '🛶 ท่าเรือเหาะ', d: 'ดึงดูดผู้รอดชีวิตมาสมัครเป็นศิษย์' },
  35: { n: '🌿 แปลงสมุนไพรวิญญาณ', d: 'ผลิตเหรียญ 🪙 อัตโนมัติทุกวินาที' },
  36: { n: '🦴 ตลาดค้าชิ้นส่วนอสูร', d: 'ขายกระดูก/หนัง/ดีอสูรได้ราคาสูงขึ้น' },
  37: { n: '⚗️ โรงปรุงโอสถ', d: 'ลดราคาทะลวงขั้น · ศิษย์ได้ EXP เพิ่ม' },
  38: { n: '🔨 โรงหลอมศาสตราวุธ', d: 'เพิ่ม ATK / DEF ศิษย์ทั้งสำนัก' },
  39: { n: '🏥 เรือนหมอเทวดา', d: 'ศิษย์บาดเจ็บฟื้น HP เร็วขึ้น' },
  40: { n: '🛏 เรือนพักศิษย์', d: 'ขยายเพดานศิษย์เอกได้สูงสุด 10 คน' },
  41: { n: '🛡️ ลานฝึกสายกายา', d: 'ลานฝึกแกร่งกล้าของศิษย์สายกายา' },
  42: { n: '🔮 ลานฝึกสายธาตุ', d: 'ลานฝึกปราณธาตุของศิษย์สายธาตุ' },
  43: { n: '💊 ลานฝึกสายโอสถ', d: 'ลานปรุงโอสถของศิษย์สายโอสถ' },
  44: { n: '🥋 ลานฝึกหัด', d: 'ลานฝึกพื้นฐานยุทธและหุ่นฟางสำหรับศิษย์ที่ยังไม่ปลุกสายพลัง' },
};

