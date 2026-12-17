import type { DiscipleData, DiscipleLook, VillagerAgeGroup, VillagerGender, VillagerProfile } from '../types/game';

/** 6 natural skin tones from fair porcelain to deep warm caramel */
export const SKIN_TONE_PALETTE: readonly number[] = [
  0xffe3cc, // 0: ขาวผ่อง
  0xf5c8a2, // 1: ขาวเหลืองนวล
  0xe8b284, // 2: ผิวสองสี
  0xd49664, // 3: ผิวสีน้ำผึ้ง
  0xb5774b, // 4: ผิวแทนอบอุ่น
  0x8c5736, // 5: ผิวสีเข้ม
];

export const SKIN_NOSE_PALETTE: readonly number[] = [
  0xf0c2a2,
  0xe2af86,
  0xd49a6c,
  0xbe8150,
  0x9d643d,
  0x74462a,
];

export const SKIN_BLUSH_PALETTE: readonly number[] = [
  0xf7a294,
  0xf29482,
  0xe68872,
  0xd4765e,
  0xbc644c,
  0x9a4d3a,
];

export const SKIN_TONE_LABELS: readonly string[] = [
  'ขาวผ่อง',
  'นวลอ่อน',
  'สองสี',
  'น้ำผึ้ง',
  'แทนอบอุ่น',
  'สีเข้ม',
];

/** 10 varied hair colors matching stylized Xianxia low-poly palettes */
export const HAIR_COLOR_PALETTE: readonly number[] = [
  0x1c1410, // 0: ดำขลับ
  0x362216, // 1: น้ำตาลเข้ม
  0x5a321c, // 2: น้ำตาลเกาลัด
  0x7c341d, // 3: น้ำตาลแดง
  0x5a5e68, // 4: เทาหม่น
  0xd4d2cc, // 5: เงินขาว
  0x1e2640, // 6: ดำคราม
  0x46243c, // 7: ม่วงเข้ม
  0x8a6a44, // 8: น้ำตาลอ่อน
  0x9e4b28, // 9: ทองแดง
];

export const HAIR_COLOR_LABELS: readonly string[] = [
  'ดำขลับ',
  'น้ำตาลเข้ม',
  'เกาลัด',
  'น้ำตาลแดง',
  'เทาหม่น',
  'เงินขาว',
  'ดำคราม',
  'ม่วงเข้ม',
  'น้ำตาลอ่อน',
  'ทองแดง',
];

/** 6 iris colors + subtle emissive glow when ascended (t >= 3) */
export const EYE_COLOR_PALETTE: readonly number[] = [
  0x1b1410, // 0: นิล
  0x462814, // 1: น้ำตาลอบอุ่น
  0x225484, // 2: ครามฟ้า
  0x1f684c, // 3: หยกมรกต
  0x8f5b18, // 4: อำพันทอง
  0x5c347e, // 5: ม่วงราตรี
];

export const EYE_COLOR_GLOW: readonly number[] = [
  0x0c0c14,
  0x221208,
  0x103050,
  0x0d3826,
  0x402a08,
  0x2e1642,
];

export const FEMALE_HAIR_STYLE_LABELS: readonly string[] = [
  'มวยสูงยาว',
  'แกละคู่ยาว',
  'หางม้าสูง',
  'บ๊อบสั้นประบ่า',
  'เปียคู่หน้าบ่า',
  'มวยข้างคลื่น',
  'ปล่อยยาวสยาย',
  'เกล้าหงส์คู่',
  'ลอนดัดเซ็กซี่',
  'สั้นซอยเปรี้ยว',
];

export const MALE_HAIR_STYLE_LABELS: readonly string[] = [
  'มวยกลางยอด',
  'หางม้าสูง',
  'ผมสั้นตั้ง',
  'แสกข้างพลิ้ว',
  'ยาวปล่อยหลัง',
  'บ๊อบตัดซอย',
  'มวยต่ำหลังคอ',
  'พองตั้งสายลม',
];

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function hashLookSeed(str: string, salt = 0): number {
  let h = (2166136261 ^ (salt | 0)) >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function createSeededLookRng(seed: number): () => number {
  let a = ((seed | 0) + 0x9e3779b9) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Weighted natural-feeling skin tone pick so all 6 tones appear frequently */
function pickSkinIdx(rng: () => number): number {
  const r = rng();
  if (r < 0.2) return 0;
  if (r < 0.42) return 1;
  if (r < 0.64) return 2;
  if (r < 0.8) return 3;
  if (r < 0.92) return 4;
  return 5;
}

/** Weighted hair color pick leaning toward natural dark/brown while mixing rare silver/indigo/plum/copper */
function pickHairColorIdx(rng: () => number): number {
  const r = rng();
  if (r < 0.22) return 0; // black
  if (r < 0.4) return 1; // dark brown
  if (r < 0.54) return 2; // chestnut
  if (r < 0.64) return 3; // auburn
  if (r < 0.71) return 4; // ash gray
  if (r < 0.78) return 5; // silver white
  if (r < 0.85) return 6; // indigo black
  if (r < 0.9) return 7; // deep plum
  if (r < 0.95) return 8; // sandy brown
  return 9; // copper
}

function rollHeightAndWeight(
  gender: 0 | 1,
  rng: () => number,
  age: VillagerAgeGroup = 'adult'
): { heightCm: number; weightKg: number; heightScale: number; buildScale: number } {
  const u1 = rng();
  const u2 = rng();
  // Soft bell curve around middle for natural height variety
  const bellH = (u1 + u2) * 0.5;
  let minH: number;
  let maxH: number;
  if (age === 'youth') {
    minH = gender ? 130 : 132;
    maxH = gender ? 156 : 160;
  } else if (age === 'elder') {
    minH = gender ? 145 : 155;
    maxH = gender ? 168 : 180;
  } else {
    minH = gender ? 148 : 160;
    maxH = gender ? 176 : 192;
  }
  const heightCm = Math.round(minH + bellH * (maxH - minH));

  const b1 = rng();
  const b2 = rng();
  const bellB = (b1 + b2) * 0.5;
  const minBmi = age === 'youth' ? 16.0 : gender ? 17.6 : 18.8;
  const maxBmi = age === 'youth' ? 22.8 : gender ? 26.2 : 28.8;
  const bmi = minBmi + bellB * (maxBmi - minBmi);
  const hm = heightCm / 100;
  const weightKg = Math.round(hm * hm * bmi);

  // Relative visual scales (villagers already apply age-based baseScale externally)
  const refH = age === 'youth' ? 145 : age === 'elder' ? 164 : 168;
  const refBmi = age === 'youth' ? 19.0 : 22.0;
  const heightScale = Math.round(clamp(heightCm / refH, 0.89, 1.13) * 1000) / 1000;
  const buildScale = Math.round(clamp(1 + (bmi - refBmi) * 0.026, 0.88, 1.16) * 1000) / 1000;

  return { heightCm, weightKg, heightScale, buildScale };
}

/** Randomized female bust proportion spanning petite (~0.72) to full/curvy (~1.44) */
function rollBustScale(rng: () => number): number {
  const bucket = rng();
  if (bucket < 0.28) {
    return Math.round((0.72 + rng() * 0.16) * 1000) / 1000;
  }
  if (bucket < 0.66) {
    return Math.round((0.92 + rng() * 0.2) * 1000) / 1000;
  }
  return Math.round((1.18 + rng() * 0.26) * 1000) / 1000;
}

export function rollDiscipleLook(gender: number = 0, seed?: number): DiscipleLook {
  const rng = seed != null ? createSeededLookRng(seed) : Math.random;
  const g: 0 | 1 = gender ? 1 : 0;
  const { heightCm, weightKg, heightScale, buildScale } = rollHeightAndWeight(g, rng, 'adult');

  const markRoll = rng();
  const faceMark = markRoll < 0.62 ? 0 : markRoll < 0.84 ? 1 : 2;
  const hairCount = g ? FEMALE_HAIR_STYLE_LABELS.length : MALE_HAIR_STYLE_LABELS.length;

  return {
    skinIdx: pickSkinIdx(rng),
    hairStyle: (rng() * hairCount) | 0,
    hairColorIdx: pickHairColorIdx(rng),
    eyeColorIdx: (rng() * EYE_COLOR_PALETTE.length) | 0,
    browStyle: (rng() * 4) | 0,
    faceStyle: (rng() * 3) | 0,
    faceMark,
    heightCm,
    weightKg,
    heightScale,
    buildScale,
    bustScale: g ? rollBustScale(rng) : 1,
  };
}

export function ensureDiscipleLook(d: DiscipleData, fallbackSeed = 0): DiscipleLook {
  const resolvedGender: 0 | 1 =
    d.g === 1 ? 1 : d.g === 0 ? 0 : Math.abs(fallbackSeed | 0) % 2 ? 1 : 0;
  const existing = d.look;
  const seed = hashLookSeed(
    `${d.name || 'disciple'}_${d.ln}_${resolvedGender}`,
    fallbackSeed + 17
  );
  if (
    existing &&
    Number.isFinite(existing.skinIdx) &&
    Number.isFinite(existing.hairStyle) &&
    Number.isFinite(existing.hairColorIdx) &&
    Number.isFinite(existing.heightCm) &&
    Number.isFinite(existing.weightKg) &&
    Number.isFinite(existing.heightScale) &&
    Number.isFinite(existing.buildScale)
  ) {
    const hairCount = resolvedGender
      ? FEMALE_HAIR_STYLE_LABELS.length
      : MALE_HAIR_STYLE_LABELS.length;
    existing.hairStyle = Math.abs(existing.hairStyle | 0) % hairCount;
    if (resolvedGender && !Number.isFinite(existing.bustScale)) {
      const bustRng = createSeededLookRng(seed ^ 0x51a7b9d3);
      existing.bustScale = rollBustScale(bustRng);
    } else if (!resolvedGender) {
      existing.bustScale = 1;
    }
    return existing;
  }
  const generated = rollDiscipleLook(resolvedGender, seed);
  d.look = generated;
  return generated;
}

export function rollVillagerBodyMetrics(
  gender: VillagerGender,
  age: VillagerAgeGroup,
  seed?: number
): {
  heightCm: number;
  weightKg: number;
  heightScale: number;
  buildScale: number;
  eyeColorIdx: number;
  bustScale: number;
} {
  const rng = seed != null ? createSeededLookRng(seed) : Math.random;
  const g: 0 | 1 = gender === 'f' ? 1 : 0;
  const body = rollHeightAndWeight(g, rng, age);
  const rawBust = g ? rollBustScale(rng) : 1;
  const bustScale = g && age === 'youth' ? Math.round(Math.min(1.06, rawBust * 0.88) * 1000) / 1000 : rawBust;
  return {
    ...body,
    eyeColorIdx: (rng() * EYE_COLOR_PALETTE.length) | 0,
    bustScale,
  };
}

export function resolveVillagerBodyMetrics(
  profile?: VillagerProfile,
  seedKey = 0
): {
  heightCm: number;
  weightKg: number;
  heightScale: number;
  buildScale: number;
  eyeColorIdx: number;
  bustScale: number;
} {
  const gender: VillagerGender = profile?.gender ?? 'm';
  const age: VillagerAgeGroup = profile?.age ?? 'adult';
  const seed = hashLookSeed(
    `${profile?.prefix || 'v'}_${gender}_${age}_${profile?.hairStyle ?? 0}_${profile?.skinIdx ?? 0}`,
    seedKey + 101
  );
  if (
    profile &&
    Number.isFinite(profile.heightCm) &&
    Number.isFinite(profile.weightKg) &&
    Number.isFinite(profile.heightScale) &&
    Number.isFinite(profile.buildScale)
  ) {
    let bustScale = 1;
    if (gender === 'f') {
      if (Number.isFinite(profile.bustScale)) {
        bustScale = profile.bustScale!;
      } else {
        const raw = rollBustScale(createSeededLookRng(seed ^ 0x3b91f2a7));
        bustScale = age === 'youth' ? Math.round(Math.min(1.06, raw * 0.88) * 1000) / 1000 : raw;
      }
    }
    return {
      heightCm: profile.heightCm!,
      weightKg: profile.weightKg!,
      heightScale: profile.heightScale!,
      buildScale: profile.buildScale!,
      eyeColorIdx: profile.eyeColorIdx ?? 0,
      bustScale,
    };
  }
  return rollVillagerBodyMetrics(gender, age, seed);
}

export function discipleLookKey(look?: DiscipleLook): string {
  if (!look) return '';
  return `${look.skinIdx},${look.hairStyle},${look.hairColorIdx},${look.eyeColorIdx},${look.browStyle},${look.faceStyle},${look.faceMark},${Math.round(look.heightScale * 100)},${Math.round(look.buildScale * 100)},${Math.round((look.bustScale ?? 1) * 100)}`;
}

export function getBuildDescriptor(heightCm: number, weightKg: number): string {
  const hm = Math.max(1.2, heightCm / 100);
  const bmi = weightKg / (hm * hm);
  if (bmi < 18.8) return 'เพรียวบาง';
  if (bmi < 22.8) return 'สมส่วน';
  if (bmi < 25.8) return 'กำยำ';
  return 'ท้วมน่ารัก';
}

export function getBustDescriptor(bustScale?: number): string {
  const bs = bustScale ?? 1;
  if (bs < 0.89) return 'คัพเล็ก';
  if (bs < 1.15) return 'คัพกลาง';
  if (bs < 1.3) return 'อวบอิ่ม';
  return 'คัพใหญ่';
}

export function getHairStyleLabel(gender: number, hairStyle: number): string {
  const list = gender ? FEMALE_HAIR_STYLE_LABELS : MALE_HAIR_STYLE_LABELS;
  return list[Math.abs(hairStyle | 0) % list.length];
}
