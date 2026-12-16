import type {
  SectDailyQuestEntry,
  SectDailyState,
  SectLevelState,
  SectMissionEntry,
  SectPeriodQuestState,
  SectStatsCounters,
} from '../types/game';

export const SECT_MAX_LEVEL = 30;
export const SECT_QUEST_BALANCE_VERSION = 2;
export const DAILY_QUEST_COUNT = 10;
export const WEEKLY_QUEST_COUNT = 10;
export const MONTHLY_QUEST_COUNT = 12;
export const COMMISSION_SLOT_COUNT = 6;

export const BASE_SECT_DISCIPLE_CAP = 2;
export const DISCIPLE_SLOT_LEVELS = new Set([2, 3, 5, 7, 9, 12, 15, 18, 21, 24, 27, 30]);

export const ISLAND_EXPAND_REQ_LEVELS = [4, 9, 16, 24] as const;

export function getIslandExpandReqSectLv(currentStage: number): number | null {
  if (currentStage < 0 || currentStage >= ISLAND_EXPAND_REQ_LEVELS.length) return null;
  return ISLAND_EXPAND_REQ_LEVELS[currentStage];
}

export function getSectDiscipleCap(sectLv: number): number {
  const safeLv = Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(sectLv || 1)));
  let cap = BASE_SECT_DISCIPLE_CAP;
  DISCIPLE_SLOT_LEVELS.forEach((lv) => {
    if (safeLv >= lv) cap++;
  });
  return cap;
}

export function getTrainingDummyCount(sectLv: number): number {
  return getSectDiscipleCap(sectLv);
}

export interface SectLevelRewardBundle {
  gems: number;
  es: number;
  starStones: number;
  wood: number;
  stone: number;
  dirt: number;
  water: number;
  food: number;
  recruits: number;
  villagers: number;
  discipleSlots: number;
  maxDisciples: number;
  trainingDummies: number;
  islandExpandStage: number | null;
}

export interface SectLevelDef {
  lv: number;
  title: string;
  icon: string;
  color: string;
  rewards: SectLevelRewardBundle;
}

export interface SectPassiveBuffs {
  combatPct: number;
  workSpdPct: number;
  coinPct: number;
  maxDisciples: number;
}

export interface SectMilestoneTier {
  target: number;
  title: string;
  desc: string;
  rewardExp: number;
  rewardGems: number;
  rewardEs: number;
}

export interface SectMilestoneChain {
  id: string;
  icon: string;
  category: string;
  metric:
    | 'elites'
    | 'awakened'
    | 'buildSum'
    | 'gatheredTotal'
    | 'farmed'
    | 'slain'
    | 'bosses'
    | 'towerBest'
    | 'towerClears'
    | 'completedCommissions'
    | 'pilled'
    | 'expanded';
  tiers: SectMilestoneTier[];
}

export const SECT_TITLES: { title: string; icon: string; color: string }[] = [
  { title: 'ไร้ชื่อ', icon: '🌱', color: '#d7c6a3' },         // Lv.1
  { title: 'ก่อร่าง', icon: '🏕️', color: '#c8df9e' },         // Lv.2
  { title: 'รุ่งอรุณ', icon: '🌅', color: '#f2d388' },       // Lv.3
  { title: 'เมฆา', icon: '☁️', color: '#b7e3ff' },           // Lv.4
  { title: 'วายุ', icon: '🍃', color: '#8ff0b9' },           // Lv.5
  { title: 'ศิลาหยก', icon: '🪨', color: '#78e6d0' },       // Lv.6
  { title: 'ปราณทอง', icon: '✨', color: '#ffd966' },        // Lv.7
  { title: 'ดารา', icon: '⭐', color: '#ffe57f' },           // Lv.8
  { title: 'กระบี่เงิน', icon: '⚔️', color: '#d6ecff' },     // Lv.9
  { title: 'พยัคฆ์ฟ้า', icon: '🐯', color: '#ffb85c' },     // Lv.10
  { title: 'หงส์เพลิง', icon: '🔥', color: '#ff8b66' },     // Lv.11
  { title: 'เต่าทมิฬ', icon: '🛡️', color: '#7cc7ff' },      // Lv.12
  { title: 'มังกรคราม', icon: '🐉', color: '#6ee7d8' },     // Lv.13
  { title: 'จ้าวยุทธ', icon: '👑', color: '#ffd24a' },       // Lv.14
  { title: 'บูรพา', icon: '🏯', color: '#ffb948' },          // Lv.15
  { title: 'เซียนสวรรค์', icon: '💠', color: '#9be7ff' },   // Lv.16
  { title: 'จักรพรรดิ', icon: '🔱', color: '#ffca57' },      // Lv.17
  { title: 'เทวะ', icon: '🌟', color: '#ffe885' },           // Lv.18
  { title: 'นิรันดร์', icon: '♾️', color: '#a8f0ff' },      // Lv.19
  { title: 'เหนือฟ้า', icon: '🌌', color: '#d3a6ff' },       // Lv.20
  { title: 'ไร้เทียมทาน', icon: '⚡', color: '#ff9fe5' },    // Lv.21
  { title: 'จอมภพ', icon: '🪐', color: '#ffd87a' },          // Lv.22
  { title: 'ดาราจักร', icon: '☄️', color: '#94f3ff' },       // Lv.23
  { title: 'อมตะ', icon: '🕊️', color: '#fff0a8' },          // Lv.24
  { title: 'ปฐมบรรพชน', icon: '☀️', color: '#ffe066' },     // Lv.25
  { title: 'เจ้าตำหนักฟ้า', icon: '🏛️', color: '#ffd978' },  // Lv.26
  { title: 'มหาเทพยุทธ', icon: '⚜️', color: '#ffae70' },     // Lv.27
  { title: 'จอมจักรวาล', icon: '🌠', color: '#8be9ff' },     // Lv.28
  { title: 'บรรพกาลนิรันดร์', icon: '🔮', color: '#dfb3ff' }, // Lv.29
  { title: 'จอมเซียนสูงสุด', icon: '👑', color: '#ffe866' },   // Lv.30
];

export const VILLAGER_GRANT_LEVELS = new Set([2, 7, 14, 22]);

// Balanced progressive EXP curve: snappy early game (Lv.1-4), steady mid-to-late climb (Lv.10-30)
const EARLY_EXP_CURVE = [600, 1200, 2100, 3400, 5000, 7000, 9500, 12500, 16000, 20000];

/**
 * Balanced progressive EXP curve from Lv.1 to Lv.30 (~2.31M total EXP)
 */
export function getSectExpNeed(lv: number): number {
  const safeLv = Math.max(1, Math.floor(lv));
  if (safeLv <= EARLY_EXP_CURVE.length) {
    return EARLY_EXP_CURVE[safeLv - 1];
  }
  const over = safeLv - 10;
  return Math.round((20000 + over * 4800 + over * over * 380) / 50) * 50;
}

export function getSectTitleInfo(lv: number): { title: string; icon: string; color: string } {
  const idx = Math.max(0, Math.min(SECT_TITLES.length - 1, Math.floor(lv) - 1));
  return SECT_TITLES[idx];
}

export function getSectLevelDef(lv: number): SectLevelDef {
  const safeLv = Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(lv)));
  const meta = getSectTitleInfo(safeLv);
  const villagers = VILLAGER_GRANT_LEVELS.has(safeLv) ? 1 : 0;
  const recruits = 0;
  const discipleSlots = DISCIPLE_SLOT_LEVELS.has(safeLv) ? 1 : 0;
  const maxDisciples = getSectDiscipleCap(safeLv);
  const expandIdx = ISLAND_EXPAND_REQ_LEVELS.indexOf(
    safeLv as (typeof ISLAND_EXPAND_REQ_LEVELS)[number]
  );
  const islandExpandStage = expandIdx >= 0 ? expandIdx + 2 : null;
  const matBase =
    safeLv <= 1 ? 0 : Math.round(14 + safeLv * 11 + safeLv * safeLv * 0.6);
  const gems = safeLv <= 1 ? 0 : Math.round((35 + safeLv * 28 + safeLv * safeLv * 4) / 5) * 5;
  const es = safeLv < 3 ? 0 : Math.round(2 + safeLv * 1.6 + (safeLv >= 10 ? safeLv * 0.9 : 0));
  const starStones = safeLv <= 1 ? 0 : safeLv >= 30 ? 2 : 1;

  return {
    lv: safeLv,
    title: meta.title,
    icon: meta.icon,
    color: meta.color,
    rewards: {
      gems,
      es,
      starStones,
      wood: matBase,
      stone: matBase,
      dirt: safeLv >= 3 ? Math.round(matBase * 0.85) : 0,
      water: safeLv >= 3 ? Math.round(matBase * 0.85) : 0,
      food: safeLv <= 1 ? 0 : Math.round(matBase * 1.1),
      recruits,
      villagers,
      discipleSlots,
      maxDisciples,
      trainingDummies: getTrainingDummyCount(safeLv),
      islandExpandStage,
    },
  };
}

export const SECT_LEVEL_DEFS: SectLevelDef[] = Array.from(
  { length: SECT_MAX_LEVEL },
  (_, idx) => getSectLevelDef(idx + 1)
);

export function getSectPassiveBuffs(lv: number): SectPassiveBuffs {
  const steps = Math.max(0, Math.floor(lv) - 1);
  return {
    combatPct: steps * 2,
    workSpdPct: steps * 3,
    coinPct: steps * 2,
    maxDisciples: getSectDiscipleCap(lv),
  };
}

export const SECT_MILESTONE_CHAINS: SectMilestoneChain[] = [
  {
    id: 'm_recruit',
    icon: '👥',
    category: 'ศิษย์สำนัก',
    metric: 'elites',
    tiers: [
      { target: 2, title: 'เปิดรับศิษย์รุ่นแรก', desc: 'มีศิษย์เอกในสำนัก 2 คน', rewardExp: 20, rewardGems: 10, rewardEs: 0 },
      { target: 4, title: 'สี่เสาหลักสำนัก', desc: 'มีศิษย์เอกในสำนัก 4 คน', rewardExp: 65, rewardGems: 22, rewardEs: 1 },
      { target: 6, title: 'หกผู้กล้าแห่งขุนเขา', desc: 'มีศิษย์เอกในสำนัก 6 คน', rewardExp: 190, rewardGems: 45, rewardEs: 2 },
      { target: 8, title: 'แปดเซียนรวมใจ', desc: 'มีศิษย์เอกในสำนัก 8 คน', rewardExp: 520, rewardGems: 85, rewardEs: 3 },
      { target: 10, title: 'สิบยอดยุทธฟ้าดิน', desc: 'มีศิษย์เอกในสำนัก 10 คน', rewardExp: 1450, rewardGems: 150, rewardEs: 5 },
      { target: 12, title: 'สำนักใหญ่มหานคร', desc: 'มีศิษย์เอกในสำนัก 12 คน', rewardExp: 3600, rewardGems: 260, rewardEs: 9 },
      { target: 14, title: 'จตุรทศเซียนสวรรค์', desc: 'มีศิษย์เอกในสำนัก 14 คน', rewardExp: 8000, rewardGems: 420, rewardEs: 14 },
    ],
  },
  {
    id: 'm_awaken',
    icon: '✨',
    category: 'ปลุกสายพลัง',
    metric: 'awakened',
    tiers: [
      { target: 1, title: 'ศิษย์ปลุกพลังคนแรก', desc: 'มีศิษย์ที่ปลุกสายพลังแล้ว 1 คน', rewardExp: 25, rewardGems: 12, rewardEs: 0 },
      { target: 3, title: 'ขบวนสายพลังสามประสาน', desc: 'มีศิษย์ที่ปลุกสายพลังแล้ว 3 คน', rewardExp: 85, rewardGems: 30, rewardEs: 1 },
      { target: 5, title: 'ห้าธาตุส่องแสง', desc: 'มีศิษย์ที่ปลุกสายพลังแล้ว 5 คน', rewardExp: 250, rewardGems: 60, rewardEs: 2 },
      { target: 8, title: 'ทัพเซียนเต็มพิกัด', desc: 'มีศิษย์ที่ปลุกสายพลังแล้ว 8 คน', rewardExp: 760, rewardGems: 115, rewardEs: 4 },
      { target: 11, title: 'จตุรทิศสั่นสะเทือน', desc: 'มีศิษย์ที่ปลุกสายพลังแล้ว 11 คน', rewardExp: 2600, rewardGems: 210, rewardEs: 7 },
      { target: 14, title: 'มหาทัพเซียนสมบูรณ์', desc: 'มีศิษย์ที่ปลุกสายพลังแล้ว 14 คน', rewardExp: 7200, rewardGems: 360, rewardEs: 13 },
    ],
  },
  {
    id: 'm_build',
    icon: '🏛️',
    category: 'ก่อสร้างสำนัก',
    metric: 'buildSum',
    tiers: [
      { target: 3, title: 'วางศิลาฤกษ์สำนัก', desc: 'อัปเกรดตึกสำนักรวม 3 ขั้น', rewardExp: 20, rewardGems: 10, rewardEs: 0 },
      { target: 8, title: 'ตำหนักเริ่มเป็นรูปเป็นร่าง', desc: 'อัปเกรดตึกสำนักรวม 8 ขั้น', rewardExp: 75, rewardGems: 26, rewardEs: 1 },
      { target: 16, title: 'อาณาจักรเมฆา', desc: 'อัปเกรดตึกสำนักรวม 16 ขั้น', rewardExp: 220, rewardGems: 55, rewardEs: 2 },
      { target: 28, title: 'มหานครบนฟากฟ้า', desc: 'อัปเกรดตึกสำนักรวม 28 ขั้น', rewardExp: 650, rewardGems: 110, rewardEs: 4 },
      { target: 45, title: 'สถาปัตย์แห่งเซียน', desc: 'อัปเกรดตึกสำนักรวม 45 ขั้น', rewardExp: 1950, rewardGems: 200, rewardEs: 7 },
      { target: 70, title: 'สวรรค์ชั้นฟ้า', desc: 'อัปเกรดตึกสำนักรวม 70 ขั้น', rewardExp: 4600, rewardGems: 330, rewardEs: 12 },
      { target: 105, title: 'ตำหนักนิรันดร์กาล', desc: 'อัปเกรดตึกสำนักรวม 105 ขั้น', rewardExp: 9200, rewardGems: 520, rewardEs: 18 },
      { target: 150, title: 'มหาวิหารเหนือเมฆ', desc: 'อัปเกรดตึกสำนักรวม 150 ขั้น', rewardExp: 14500, rewardGems: 760, rewardEs: 26 },
      { target: 210, title: 'แดนสวรรค์อมตะ', desc: 'อัปเกรดตึกสำนักรวม 210 ขั้น', rewardExp: 21000, rewardGems: 1050, rewardEs: 36 },
    ],
  },
  {
    id: 'm_gather',
    icon: '🪵',
    category: 'คลังเสบียง',
    metric: 'gatheredTotal',
    tiers: [
      { target: 25, title: 'แรงงานขยันขันแข็ง', desc: 'เก็บเกี่ยว/เพาะปลูกสะสม 25 ครั้ง', rewardExp: 18, rewardGems: 10, rewardEs: 0 },
      { target: 80, title: 'ยุ้งฉางอุดมสมบูรณ์', desc: 'เก็บเกี่ยว/เพาะปลูกสะสม 80 ครั้ง', rewardExp: 65, rewardGems: 24, rewardEs: 0 },
      { target: 200, title: 'คลังหลวงล้นพูน', desc: 'เก็บเกี่ยว/เพาะปลูกสะสม 200 ครั้ง', rewardExp: 190, rewardGems: 50, rewardEs: 1 },
      { target: 450, title: 'รากฐานมั่งคั่ง', desc: 'เก็บเกี่ยว/เพาะปลูกสะสม 450 ครั้ง', rewardExp: 580, rewardGems: 100, rewardEs: 3 },
      { target: 900, title: 'คลังสมบัติเทวะ', desc: 'เก็บเกี่ยว/เพาะปลูกสะสม 900 ครั้ง', rewardExp: 1750, rewardGems: 185, rewardEs: 6 },
      { target: 1800, title: 'อุดมสมบูรณ์ไร้ขีดจำกัด', desc: 'เก็บเกี่ยว/เพาะปลูกสะสม 1,800 ครั้ง', rewardExp: 4400, rewardGems: 310, rewardEs: 10 },
      { target: 3500, title: 'มหาคลังแห่งขุนเขา', desc: 'เก็บเกี่ยว/เพาะปลูกสะสม 3,500 ครั้ง', rewardExp: 8800, rewardGems: 490, rewardEs: 16 },
      { target: 6500, title: 'เสบียงชั่วนิรันดร์', desc: 'เก็บเกี่ยว/เพาะปลูกสะสม 6,500 ครั้ง', rewardExp: 14500, rewardGems: 720, rewardEs: 24 },
    ],
  },
  {
    id: 'm_slay',
    icon: '⚔️',
    category: 'ปราบสมุนอสูร',
    metric: 'slain',
    tiers: [
      { target: 12, title: 'กวาดล้างแนวหน้า', desc: 'กำจัดสมุนอสูรสะสม 12 ตัว', rewardExp: 25, rewardGems: 12, rewardEs: 0 },
      { target: 45, title: 'ผู้พิทักษ์น่านฟ้า', desc: 'กำจัดสมุนอสูรสะสม 45 ตัว', rewardExp: 95, rewardGems: 35, rewardEs: 1 },
      { target: 120, title: 'เพชฌฆาตอสูร', desc: 'กำจัดสมุนอสูรสะสม 120 ตัว', rewardExp: 300, rewardGems: 72, rewardEs: 2 },
      { target: 300, title: 'สะท้านหมู่เกาะอสูร', desc: 'กำจัดสมุนอสูรสะสม 300 ตัว', rewardExp: 940, rewardGems: 140, rewardEs: 5 },
      { target: 680, title: 'มหาปราบอสูร', desc: 'กำจัดสมุนอสูรสะสม 680 ตัว', rewardExp: 2800, rewardGems: 250, rewardEs: 9 },
      { target: 1400, title: 'ไร้เงาอสูร', desc: 'กำจัดสมุนอสูรสะสม 1,400 ตัว', rewardExp: 6900, rewardGems: 440, rewardEs: 15 },
      { target: 2800, title: 'ภัยพิบัติแห่งเผ่าอสูร', desc: 'กำจัดสมุนอสูรสะสม 2,800 ตัว', rewardExp: 12500, rewardGems: 680, rewardEs: 22 },
      { target: 5000, title: 'ตำนานผู้สังหารอสูร', desc: 'กำจัดสมุนอสูรสะสม 5,000 ตัว', rewardExp: 19500, rewardGems: 980, rewardEs: 32 },
    ],
  },
  {
    id: 'm_boss',
    icon: '🐉',
    category: 'พิชิตจ้าวอสูร',
    metric: 'bosses',
    tiers: [
      { target: 1, title: 'สยบจ้าวอสูรตนแรก', desc: 'ปราบบอสเกาะอสูรสะสม 1 ครั้ง', rewardExp: 35, rewardGems: 16, rewardEs: 1 },
      { target: 4, title: 'ผู้ท้าชิงบัลลังก์อสูร', desc: 'ปราบบอสเกาะอสูรสะสม 4 ครั้ง', rewardExp: 120, rewardGems: 42, rewardEs: 2 },
      { target: 10, title: 'นักล่ามังกร', desc: 'ปราบบอสเกาะอสูรสะสม 10 ครั้ง', rewardExp: 390, rewardGems: 90, rewardEs: 3 },
      { target: 22, title: 'ผู้พิชิตจตุรเกาะ', desc: 'ปราบบอสเกาะอสูรสะสม 22 ครั้ง', rewardExp: 1220, rewardGems: 175, rewardEs: 6 },
      { target: 45, title: 'ราชันย์สยบอสูร', desc: 'ปราบบอสเกาะอสูรสะสม 45 ครั้ง', rewardExp: 3450, rewardGems: 320, rewardEs: 11 },
      { target: 85, title: 'ผู้ทำลายล้างโลกอสูร', desc: 'ปราบบอสเกาะอสูรสะสม 85 ครั้ง', rewardExp: 8000, rewardGems: 540, rewardEs: 19 },
      { target: 150, title: 'จักรพรรดิผู้ปราบมาร', desc: 'ปราบบอสเกาะอสูรสะสม 150 ครั้ง', rewardExp: 14000, rewardGems: 820, rewardEs: 28 },
      { target: 260, title: 'เงื้อมมือแห่งสวรรค์', desc: 'ปราบบอสเกาะอสูรสะสม 260 ครั้ง', rewardExp: 22000, rewardGems: 1180, rewardEs: 40 },
    ],
  },
  {
    id: 'm_tower',
    icon: '🏝️',
    category: 'เกาะนิรันดร์',
    metric: 'towerBest',
    tiers: [
      { target: 1, title: 'ก้าวแรกสู่นิรันดร์', desc: 'ปราบอสูรเกาะนิรันดร์จนได้บารมีระดับ 1', rewardExp: 36, rewardGems: 18, rewardEs: 1 },
      { target: 3, title: 'ฝ่าดงอสูรบรรพกาล', desc: 'ปราบอสูรเกาะนิรันดร์จนได้บารมีระดับ 3', rewardExp: 130, rewardGems: 46, rewardEs: 2 },
      { target: 6, title: 'ผู้พิชิตลานศักดิ์สิทธิ์', desc: 'ปราบอสูรเกาะนิรันดร์จนได้บารมีระดับ 6', rewardExp: 440, rewardGems: 105, rewardEs: 4 },
      { target: 10, title: 'ท้าทายขีดจำกัดเซียน', desc: 'ปราบอสูรเกาะนิรันดร์จนได้บารมีระดับ 10', rewardExp: 1380, rewardGems: 200, rewardEs: 7 },
      { target: 15, title: 'ยอดขุนพลนิรันดร์', desc: 'ปราบอสูรเกาะนิรันดร์จนได้บารมีระดับ 15', rewardExp: 3800, rewardGems: 360, rewardEs: 13 },
      { target: 22, title: 'ไร้พ่ายแห่งเกาะนิรันดร์', desc: 'ปราบอสูรเกาะนิรันดร์จนได้บารมีระดับ 22', rewardExp: 8400, rewardGems: 580, rewardEs: 21 },
      { target: 32, title: 'เจ้าลานบรรพกาล', desc: 'ปราบอสูรเกาะนิรันดร์จนได้บารมีระดับ 32', rewardExp: 14500, rewardGems: 860, rewardEs: 30 },
      { target: 45, title: 'เหนือห้วงกาลนิรันดร์', desc: 'ปราบอสูรเกาะนิรันดร์จนได้บารมีระดับ 45', rewardExp: 22500, rewardGems: 1200, rewardEs: 42 },
    ],
  },
  {
    id: 'm_farm',
    icon: '🌾',
    category: 'ไร่นาทิพย์',
    metric: 'farmed',
    tiers: [
      { target: 15, title: 'แปลงนาแรกเริ่ม', desc: 'เก็บเกี่ยวพืชผล/สมุนไพรสะสม 15 ครั้ง', rewardExp: 16, rewardGems: 8, rewardEs: 0 },
      { target: 50, title: 'ข้าวทิพย์ออกรวง', desc: 'เก็บเกี่ยวพืชผล/สมุนไพรสะสม 50 ครั้ง', rewardExp: 52, rewardGems: 18, rewardEs: 0 },
      { target: 120, title: 'สวนโอสถเขียวขจี', desc: 'เก็บเกี่ยวพืชผล/สมุนไพรสะสม 120 ครั้ง', rewardExp: 150, rewardGems: 40, rewardEs: 1 },
      { target: 260, title: 'ทุ่งหญ้าวิญญาณ', desc: 'เก็บเกี่ยวพืชผล/สมุนไพรสะสม 260 ครั้ง', rewardExp: 420, rewardGems: 78, rewardEs: 2 },
      { target: 520, title: 'พืชผลอุดมทั่วเกาะ', desc: 'เก็บเกี่ยวพืชผล/สมุนไพรสะสม 520 ครั้ง', rewardExp: 1180, rewardGems: 145, rewardEs: 4 },
      { target: 950, title: 'ปรมาจารย์เกษตรทิพย์', desc: 'เก็บเกี่ยวพืชผล/สมุนไพรสะสม 950 ครั้ง', rewardExp: 2900, rewardGems: 245, rewardEs: 8 },
      { target: 1600, title: 'สวนสวรรค์ไร้ฤดู', desc: 'เก็บเกี่ยวพืชผล/สมุนไพรสะสม 1,600 ครั้ง', rewardExp: 5800, rewardGems: 390, rewardEs: 13 },
      { target: 2800, title: 'บ่อเกิดธัญญาหารเซียน', desc: 'เก็บเกี่ยวพืชผล/สมุนไพรสะสม 2,800 ครั้ง', rewardExp: 10500, rewardGems: 590, rewardEs: 20 },
    ],
  },
  {
    id: 'm_comm',
    icon: '📜',
    category: 'งานสำนัก',
    metric: 'completedCommissions',
    tiers: [
      { target: 5, title: 'เริ่มรับงานประจำสำนัก', desc: 'ส่งงานสำนักสำเร็จสะสม 5 งาน', rewardExp: 18, rewardGems: 10, rewardEs: 0 },
      { target: 15, title: 'ขยันขันแข็งไม่ขาดตก', desc: 'ส่งงานสำนักสำเร็จสะสม 15 งาน', rewardExp: 58, rewardGems: 22, rewardEs: 0 },
      { target: 35, title: 'สำนักมีระเบียบวินัย', desc: 'ส่งงานสำนักสำเร็จสะสม 35 งาน', rewardExp: 165, rewardGems: 46, rewardEs: 1 },
      { target: 70, title: 'มือขวาเจ้าสำนัก', desc: 'ส่งงานสำนักสำเร็จสะสม 70 งาน', rewardExp: 460, rewardGems: 90, rewardEs: 3 },
      { target: 130, title: 'กิจการรุ่งเรืองไม่หยุด', desc: 'ส่งงานสำนักสำเร็จสะสม 130 งาน', rewardExp: 1280, rewardGems: 165, rewardEs: 5 },
      { target: 220, title: 'เสาหลักแห่งหอภารกิจ', desc: 'ส่งงานสำนักสำเร็จสะสม 220 งาน', rewardExp: 3100, rewardGems: 270, rewardEs: 9 },
      { target: 360, title: 'จอมจัดการแดนเมฆา', desc: 'ส่งงานสำนักสำเร็จสะสม 360 งาน', rewardExp: 6400, rewardGems: 420, rewardEs: 14 },
      { target: 600, title: 'ตำนานหอภารกิจสวรรค์', desc: 'ส่งงานสำนักสำเร็จสะสม 600 งาน', rewardExp: 11800, rewardGems: 640, rewardEs: 22 },
    ],
  },
  {
    id: 'm_tower_clears',
    icon: '🏯',
    category: 'ศึกเกาะนิรันดร์',
    metric: 'towerClears',
    tiers: [
      { target: 3, title: 'อุ่นเครื่องลานประลอง', desc: 'ชนะศึกบนเกาะนิรันดร์สะสม 3 ครั้ง', rewardExp: 24, rewardGems: 12, rewardEs: 0 },
      { target: 10, title: 'นักสู้ประจำลานนิรันดร์', desc: 'ชนะศึกบนเกาะนิรันดร์สะสม 10 ครั้ง', rewardExp: 78, rewardGems: 28, rewardEs: 1 },
      { target: 25, title: 'ผ่านศึกนับสิบครั้ง', desc: 'ชนะศึกบนเกาะนิรันดร์สะสม 25 ครั้ง', rewardExp: 220, rewardGems: 60, rewardEs: 2 },
      { target: 50, title: 'เจนจัดสมรภูมิบรรพกาล', desc: 'ชนะศึกบนเกาะนิรันดร์สะสม 50 ครั้ง', rewardExp: 620, rewardGems: 115, rewardEs: 4 },
      { target: 90, title: 'ผู้ไม่เคยหวั่นไหว', desc: 'ชนะศึกบนเกาะนิรันดร์สะสม 90 ครั้ง', rewardExp: 1680, rewardGems: 205, rewardEs: 7 },
      { target: 150, title: 'ร้อยศึกไร้พ่าย', desc: 'ชนะศึกบนเกาะนิรันดร์สะสม 150 ครั้ง', rewardExp: 4100, rewardGems: 340, rewardEs: 12 },
      { target: 240, title: 'ราชสีห์แห่งเกาะนิรันดร์', desc: 'ชนะศึกบนเกาะนิรันดร์สะสม 240 ครั้ง', rewardExp: 8200, rewardGems: 520, rewardEs: 18 },
      { target: 400, title: 'อมตะชนลานศักดิ์สิทธิ์', desc: 'ชนะศึกบนเกาะนิรันดร์สะสม 400 ครั้ง', rewardExp: 14800, rewardGems: 780, rewardEs: 26 },
    ],
  },
  {
    id: 'm_pill',
    icon: '💊',
    category: 'ทะลวงขั้น',
    metric: 'pilled',
    tiers: [
      { target: 1, title: 'ก้าวข้ามขีดจำกัดแรก', desc: 'ทะลวงขั้นศิษย์ด้วยโอสถสะสม 1 ครั้ง', rewardExp: 28, rewardGems: 14, rewardEs: 0 },
      { target: 3, title: 'รากฐานปราณมั่นคง', desc: 'ทะลวงขั้นศิษย์ด้วยโอสถสะสม 3 ครั้ง', rewardExp: 90, rewardGems: 32, rewardEs: 1 },
      { target: 6, title: 'กลิ่นโอสถหอมฟุ้งสำนัก', desc: 'ทะลวงขั้นศิษย์ด้วยโอสถสะสม 6 ครั้ง', rewardExp: 260, rewardGems: 68, rewardEs: 2 },
      { target: 12, title: 'ยอดฝีมือผุดดั่งดอกเห็ด', desc: 'ทะลวงขั้นศิษย์ด้วยโอสถสะสม 12 ครั้ง', rewardExp: 780, rewardGems: 135, rewardEs: 5 },
      { target: 20, title: 'หอโอสถเลื่องลือ', desc: 'ทะลวงขั้นศิษย์ด้วยโอสถสะสม 20 ครั้ง', rewardExp: 2200, rewardGems: 245, rewardEs: 8 },
      { target: 32, title: 'สำนักแห่งจอมยุทธ', desc: 'ทะลวงขั้นศิษย์ด้วยโอสถสะสม 32 ครั้ง', rewardExp: 5400, rewardGems: 410, rewardEs: 14 },
      { target: 48, title: 'มหาเซียนเรียงราย', desc: 'ทะลวงขั้นศิษย์ด้วยโอสถสะสม 48 ครั้ง', rewardExp: 11200, rewardGems: 660, rewardEs: 22 },
    ],
  },
  {
    id: 'm_expand',
    icon: '🗺️',
    category: 'ขยายอาณาเขต',
    metric: 'expanded',
    tiers: [
      { target: 1, title: 'เปิดผืนฟ้าแรก', desc: 'ขยายเกาะสำนักครบ 1 ครั้ง', rewardExp: 180, rewardGems: 55, rewardEs: 2 },
      { target: 2, title: 'ดินแดนลอยฟ้ากว้างไกล', desc: 'ขยายเกาะสำนักครบ 2 ครั้ง', rewardExp: 950, rewardGems: 150, rewardEs: 5 },
      { target: 3, title: 'มหาทวีปกลางเมฆา', desc: 'ขยายเกาะสำนักครบ 3 ครั้ง', rewardExp: 4200, rewardGems: 360, rewardEs: 12 },
      { target: 4, title: 'อาณาจักรสวรรค์สมบูรณ์', desc: 'ขยายเกาะสำนักครบ 4 ครั้ง', rewardExp: 12500, rewardGems: 720, rewardEs: 24 },
    ],
  },
];

export function createEmptyCounters(init?: Partial<SectStatsCounters>): SectStatsCounters {
  return {
    gathered: init?.gathered ?? 0,
    farmed: init?.farmed ?? 0,
    built: init?.built ?? 0,
    slain: init?.slain ?? 0,
    bosses: init?.bosses ?? 0,
    towerClears: init?.towerClears ?? 0,
    recruited: init?.recruited ?? 0,
    pilled: init?.pilled ?? 0,
    awakened: init?.awakened ?? 0,
    expanded: init?.expanded ?? 0,
  };
}

export function getLocalDayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMsUntilNextDay(date = new Date()): number {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1, 0, 0, 0, 0);
  return Math.max(0, next.getTime() - date.getTime());
}

export function getLocalWeekKey(date = new Date()): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const mondayOffset = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - mondayOffset);
  return getLocalDayKey(d);
}

export function getMsUntilNextWeek(date = new Date()): number {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
  const mondayOffset = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - mondayOffset + 7);
  return Math.max(0, d.getTime() - date.getTime());
}

export function getLocalMonthKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getMsUntilNextMonth(date = new Date()): number {
  const next = new Date(date.getFullYear(), date.getMonth() + 1, 1, 0, 0, 0, 0);
  return Math.max(0, next.getTime() - date.getTime());
}

function hashDayKey(dayKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dayKey.length; i++) {
    h ^= dayKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export const QUEST_TICKET_SUMMARY = {
  dailyQuests: 3,
  dailyChest: 2,
  dailyTotal: 5,
  weeklyQuests: 10,
  weeklyChest: 5,
  weeklyTotal: 15,
  monthlyQuests: 25,
  monthlyChest: 10,
  monthlyTotal: 35,
} as const;

const DAILY_SLOT_DEFAULT_TICKETS = [0, 0, 0, 1, 0, 0, 1, 1, 0, 0] as const;
const WEEKLY_SLOT_DEFAULT_TICKETS = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1] as const;
const MONTHLY_SLOT_DEFAULT_TICKETS = [2, 2, 2, 2, 2, 2, 2, 2, 3, 2, 2, 2] as const;

type PeriodQuestDef = {
  kind: SectDailyQuestEntry['kind'];
  icon: string;
  title: string;
  descFn: (t: number) => string;
  targetFn: (l: number) => number;
  expMul: number;
  gemMul: number;
  esBase: number;
  tickets: number;
};

export function getDailyDifficultyMeta(sectLv: number): { label: string; color: string } {
  const lv = Math.max(1, Math.floor(sectLv));
  if (lv <= 4) return { label: 'ระดับเริ่มต้น', color: '#a8e89e' };
  if (lv <= 9) return { label: 'ระดับฝึกหัด', color: '#78e6d0' };
  if (lv <= 16) return { label: 'ระดับจอมยุทธ', color: '#ffd966' };
  if (lv <= 23) return { label: 'ระดับปรมาจารย์', color: '#ff9e66' };
  return { label: 'ระดับเทวะ', color: '#ff8ce0' };
}

export function getDailyAllClearBonus(sectLv: number): {
  exp: number;
  gems: number;
  es: number;
  recruits: number;
  tickets: number;
  scrolls: number;
} {
  const lv = Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(sectLv)));
  return {
    exp: Math.round((50 + lv * 32 + lv * lv * 3.2) / 5) * 5,
    gems: Math.round((20 + lv * 14 + lv * lv * 1.2) / 5) * 5,
    es: 1 + Math.floor(lv / 6),
    recruits: 0,
    tickets: QUEST_TICKET_SUMMARY.dailyChest,
    scrolls: 1,
  };
}

export function getWeeklyAllClearBonus(sectLv: number): {
  exp: number;
  gems: number;
  es: number;
  recruits: number;
  tickets: number;
  scrolls: number;
} {
  const lv = Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(sectLv)));
  return {
    exp: Math.round((160 + lv * 100 + lv * lv * 9.5) / 10) * 10,
    gems: Math.round((60 + lv * 40 + lv * lv * 3.2) / 10) * 10,
    es: 2 + Math.floor(lv / 4),
    recruits: 0,
    tickets: QUEST_TICKET_SUMMARY.weeklyChest,
    scrolls: 2,
  };
}

export function getMonthlyAllClearBonus(sectLv: number): {
  exp: number;
  gems: number;
  es: number;
  recruits: number;
  tickets: number;
  scrolls: number;
} {
  const lv = Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(sectLv)));
  return {
    exp: Math.round((480 + lv * 280 + lv * lv * 26) / 10) * 10,
    gems: Math.round((180 + lv * 110 + lv * lv * 8.5) / 10) * 10,
    es: 5 + Math.floor(lv / 2),
    recruits: 0,
    tickets: QUEST_TICKET_SUMMARY.monthlyChest,
    scrolls: 4,
  };
}

export function rollDailyQuests(
  sectLv: number,
  dayKey: string,
  opts?: { allowPill?: boolean }
): SectDailyQuestEntry[] {
  const lv = Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(sectLv)));
  const seed = hashDayKey(dayKey);
  const diffMeta = getDailyDifficultyMeta(lv);
  const baseExp = Math.max(8, Math.round((10 + lv * 6.5 + lv * lv * 0.65) / 2) * 2);
  const baseGems = Math.max(4, Math.round((5 + lv * 3.2 + lv * lv * 0.25) / 2) * 2);
  const allowPill = opts?.allowPill ?? true;

  const dailySlots: PeriodQuestDef[][] = [
    // Slot 0: Light Gathering
    [
      {
        kind: 'gather',
        icon: '🪵',
        title: 'จัดหาเสบียงยามเช้า',
        descFn: (t) => `เก็บเกี่ยวทรัพยากรเข้าคลัง ${t} รอบ`,
        targetFn: (l) => Math.min(40, 5 + Math.floor(l * 1.1)),
        expMul: 0.72,
        gemMul: 0.75,
        esBase: 0,
        tickets: DAILY_SLOT_DEFAULT_TICKETS[0],
      },
      {
        kind: 'gather',
        icon: '🪨',
        title: 'ขนไม้และศิลาเบื้องต้น',
        descFn: (t) => `เก็บเกี่ยวทรัพยากรเข้าคลัง ${t} รอบ`,
        targetFn: (l) => Math.min(40, 5 + Math.floor(l * 1.1)),
        expMul: 0.72,
        gemMul: 0.75,
        esBase: 0,
        tickets: DAILY_SLOT_DEFAULT_TICKETS[0],
      },
    ],
    // Slot 1: Heavy Gathering
    [
      {
        kind: 'gather',
        icon: '🪵',
        title: 'เติมคลังทรัพยากรสำนัก',
        descFn: (t) => `เก็บเกี่ยวทรัพยากรเข้าคลัง ${t} รอบ`,
        targetFn: (l) => Math.min(90, 14 + Math.floor(l * 2.5)),
        expMul: 1.05,
        gemMul: 1.0,
        esBase: 0,
        tickets: DAILY_SLOT_DEFAULT_TICKETS[1],
      },
    ],
    // Slot 2: Light Farming
    [
      {
        kind: 'farm',
        icon: '🌾',
        title: 'เก็บเกี่ยวไร่นายามเช้า',
        descFn: (t) => `เก็บเกี่ยวพืชผลและสมุนไพร ${t} รอบ`,
        targetFn: (l) => Math.min(30, 4 + Math.floor(l * 0.8)),
        expMul: 0.75,
        gemMul: 0.75,
        esBase: 0,
        tickets: DAILY_SLOT_DEFAULT_TICKETS[2],
      },
      {
        kind: 'farm',
        icon: '🌿',
        title: 'เก็บสมุนไพรเติมหอโอสถ',
        descFn: (t) => `เก็บเกี่ยวพืชผลและสมุนไพร ${t} รอบ`,
        targetFn: (l) => Math.min(30, 4 + Math.floor(l * 0.8)),
        expMul: 0.75,
        gemMul: 0.75,
        esBase: 0,
        tickets: DAILY_SLOT_DEFAULT_TICKETS[2],
      },
    ],
    // Slot 3: Heavy Farming (+1 ticket)
    [
      {
        kind: 'farm',
        icon: '🌾',
        title: 'บำรุงแปลงสมุนไพรทิพย์',
        descFn: (t) => `เก็บเกี่ยวพืชผลและสมุนไพร ${t} รอบ`,
        targetFn: (l) => Math.min(60, 10 + Math.floor(l * 1.6)),
        expMul: 1.05,
        gemMul: 1.0,
        esBase: 0,
        tickets: DAILY_SLOT_DEFAULT_TICKETS[3],
      },
    ],
    // Slot 4: Construction
    [
      {
        kind: 'build',
        icon: '🏗️',
        title: 'บูรณะและขยายสำนัก',
        descFn: (t) => `ก่อสร้างหรืออัปเกรดอาคาร ${t} ครั้ง`,
        targetFn: (l) => Math.min(3, 1 + Math.floor(l / 10)),
        expMul: 1.0,
        gemMul: 1.0,
        esBase: 0,
        tickets: DAILY_SLOT_DEFAULT_TICKETS[4],
      },
    ],
    // Slot 5: Light Monster Hunting
    [
      {
        kind: 'slay',
        icon: '⚔️',
        title: 'ลาดตระเวนหมู่เกาะอสูร',
        descFn: (t) => `กำจัดสมุนอสูรบนหมู่เกาะ ${t} ตัว`,
        targetFn: (l) => Math.min(60, 6 + Math.floor(l * 1.6)),
        expMul: 0.82,
        gemMul: 0.82,
        esBase: 0,
        tickets: DAILY_SLOT_DEFAULT_TICKETS[5],
      },
    ],
    // Slot 6: Heavy Monster Hunting (+1 ticket)
    [
      {
        kind: 'slay',
        icon: '⚔️',
        title: 'กวาดล้างอสูรประจำวัน',
        descFn: (t) => `กำจัดสมุนอสูรบนหมู่เกาะ ${t} ตัว`,
        targetFn: (l) => Math.min(140, 16 + l * 3 + Math.floor(l * l * 0.04)),
        expMul: 1.15,
        gemMul: 1.1,
        esBase: 1,
        tickets: DAILY_SLOT_DEFAULT_TICKETS[6],
      },
    ],
    // Slot 7: Boss Hunt (+1 ticket)
    [
      {
        kind: 'boss',
        icon: '🐉',
        title: 'พิชิตจ้าวอสูรประจำวัน',
        descFn: (t) => `ร่วมรุมปราบบอสเกาะอสูร ${t} ครั้ง`,
        targetFn: (l) => Math.min(4, 1 + Math.floor(l / 9)),
        expMul: 1.25,
        gemMul: 1.2,
        esBase: 1,
        tickets: DAILY_SLOT_DEFAULT_TICKETS[7],
      },
    ],
    // Slot 8: Eternal Island Challenge
    [
      {
        kind: 'tower',
        icon: '🏝️',
        title: 'ท้าประลองเกาะนิรันดร์',
        descFn: (t) => `ชนะศึกบนเกาะนิรันดร์ ${t} ครั้ง`,
        targetFn: (l) => Math.min(4, 1 + Math.floor(l / 9)),
        expMul: 1.2,
        gemMul: 1.15,
        esBase: 1,
        tickets: DAILY_SLOT_DEFAULT_TICKETS[8],
      },
    ],
    // Slot 9: Disciple Training / Breakthrough
    [
      {
        kind: 'exp',
        icon: '🧘',
        title: 'ขัดเกลาตบะศิษย์',
        descFn: (t) => `พาศิษย์เพิ่มเลเวล ${t} ครั้ง`,
        targetFn: (l) => Math.min(8, 1 + Math.floor(l * 0.25)),
        expMul: 0.95,
        gemMul: 0.95,
        esBase: 0,
        tickets: DAILY_SLOT_DEFAULT_TICKETS[9],
      },
      {
        kind: 'pill',
        icon: '💊',
        title: 'ทะลวงขั้นบำเพ็ญเพียร',
        descFn: (t) => `ทะลวงขั้นศิษย์ด้วยโอสถ ${t} ครั้ง`,
        targetFn: (l) => Math.min(2, 1 + Math.floor(l / 14)),
        expMul: 1.05,
        gemMul: 1.0,
        esBase: 1,
        tickets: DAILY_SLOT_DEFAULT_TICKETS[9],
      },
    ],
  ];

  return dailySlots.map((pool, slot) => {
    const filtered = allowPill ? pool : pool.filter((item) => item.kind !== 'pill');
    const activePool = filtered.length > 0 ? filtered : pool;
    const pick = activePool[(seed + slot * 7) % activePool.length] ?? activePool[0];
    const target = Math.max(1, pick.targetFn(lv));
    return {
      id: `d_${dayKey}_${slot}`,
      slot,
      kind: pick.kind,
      title: pick.title,
      desc: pick.descFn(target),
      icon: pick.icon,
      cur: 0,
      target,
      rewardExp: Math.max(6, Math.round((baseExp * pick.expMul) / 2) * 2),
      rewardGems: Math.max(3, Math.round((baseGems * pick.gemMul) / 2) * 2),
      rewardEs: pick.esBase > 0 ? pick.esBase + Math.floor(lv / 10) : 0,
      rewardTickets: pick.tickets,
      claimed: false,
      difficultyLabel: `Lv.${lv} ${diffMeta.label}`,
    };
  });
}

export function rollWeeklyQuests(
  sectLv: number,
  weekKey: string,
  opts?: { allowPill?: boolean }
): SectDailyQuestEntry[] {
  const lv = Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(sectLv)));
  const seed = hashDayKey(`w_${weekKey}`);
  const diffMeta = getDailyDifficultyMeta(lv);
  const baseExp = Math.max(20, Math.round((28 + lv * 18 + lv * lv * 1.8) / 5) * 5);
  const baseGems = Math.max(10, Math.round((12 + lv * 8.5 + lv * lv * 0.65) / 5) * 5);
  const allowPill = opts?.allowPill ?? true;

  const weeklySlots: PeriodQuestDef[][] = [
    [
      {
        kind: 'gather',
        icon: '🪵',
        title: 'สะสมเสบียงขั้นต้น (สัปดาห์)',
        descFn: (t) => `เก็บเกี่ยวทรัพยากรเข้าคลัง ${t.toLocaleString('en')} รอบ`,
        targetFn: (l) => Math.min(130, 20 + l * 4),
        expMul: 0.75,
        gemMul: 0.75,
        esBase: 0,
        tickets: WEEKLY_SLOT_DEFAULT_TICKETS[0],
      },
    ],
    [
      {
        kind: 'gather',
        icon: '🪵',
        title: 'คลังเสบียงแน่นหนา (สัปดาห์)',
        descFn: (t) => `เก็บเกี่ยวทรัพยากรเข้าคลัง ${t.toLocaleString('en')} รอบ`,
        targetFn: (l) => Math.min(300, 48 + l * 9),
        expMul: 1.05,
        gemMul: 1.0,
        esBase: 1,
        tickets: WEEKLY_SLOT_DEFAULT_TICKETS[1],
      },
    ],
    [
      {
        kind: 'farm',
        icon: '🌾',
        title: 'ดูแลพืชผลขั้นต้น (สัปดาห์)',
        descFn: (t) => `เก็บเกี่ยวพืชผลและสมุนไพร ${t.toLocaleString('en')} รอบ`,
        targetFn: (l) => Math.min(90, 14 + l * 3),
        expMul: 0.75,
        gemMul: 0.75,
        esBase: 0,
        tickets: WEEKLY_SLOT_DEFAULT_TICKETS[2],
      },
    ],
    [
      {
        kind: 'farm',
        icon: '🌿',
        title: 'ไร่นาอุดมสมบูรณ์ (สัปดาห์)',
        descFn: (t) => `เก็บเกี่ยวพืชผลและสมุนไพร ${t.toLocaleString('en')} รอบ`,
        targetFn: (l) => Math.min(200, 32 + l * 6),
        expMul: 1.05,
        gemMul: 1.0,
        esBase: 1,
        tickets: WEEKLY_SLOT_DEFAULT_TICKETS[3],
      },
    ],
    [
      {
        kind: 'build',
        icon: '🏛️',
        title: 'พัฒนาสิ่งปลูกสร้าง (สัปดาห์)',
        descFn: (t) => `ก่อสร้างหรืออัปเกรดอาคาร ${t} ครั้ง`,
        targetFn: (l) => Math.min(10, 2 + Math.floor(l / 4)),
        expMul: 1.0,
        gemMul: 1.0,
        esBase: 1,
        tickets: WEEKLY_SLOT_DEFAULT_TICKETS[4],
      },
    ],
    [
      {
        kind: 'slay',
        icon: '⚔️',
        title: 'คุมเข้มหมู่เกาะอสูร (สัปดาห์)',
        descFn: (t) => `กำจัดสมุนอสูรบนหมู่เกาะ ${t.toLocaleString('en')} ตัว`,
        targetFn: (l) => Math.min(200, 24 + l * 6),
        expMul: 0.85,
        gemMul: 0.85,
        esBase: 0,
        tickets: WEEKLY_SLOT_DEFAULT_TICKETS[5],
      },
    ],
    [
      {
        kind: 'slay',
        icon: '⚔️',
        title: 'กวาดล้างกองทัพอสูร (สัปดาห์)',
        descFn: (t) => `กำจัดสมุนอสูรบนหมู่เกาะ ${t.toLocaleString('en')} ตัว`,
        targetFn: (l) => Math.min(480, 56 + l * 14),
        expMul: 1.15,
        gemMul: 1.1,
        esBase: 1,
        tickets: WEEKLY_SLOT_DEFAULT_TICKETS[6],
      },
    ],
    [
      {
        kind: 'boss',
        icon: '🐉',
        title: 'ปราบจ้าวอสูร (สัปดาห์)',
        descFn: (t) => `ร่วมรุมปราบบอสเกาะอสูร ${t} ครั้ง`,
        targetFn: (l) => Math.min(10, 3 + Math.floor(l / 5)),
        expMul: 1.25,
        gemMul: 1.2,
        esBase: 2,
        tickets: WEEKLY_SLOT_DEFAULT_TICKETS[7],
      },
    ],
    [
      {
        kind: 'tower',
        icon: '🏝️',
        title: 'พิชิตเกาะนิรันดร์ (สัปดาห์)',
        descFn: (t) => `ชนะศึกบนเกาะนิรันดร์ ${t} ครั้ง`,
        targetFn: (l) => Math.min(10, 3 + Math.floor(l / 6)),
        expMul: 1.2,
        gemMul: 1.15,
        esBase: 2,
        tickets: WEEKLY_SLOT_DEFAULT_TICKETS[8],
      },
    ],
    [
      {
        kind: 'exp',
        icon: '🧘',
        title: 'ฝึกฝนตบะศิษย์ (สัปดาห์)',
        descFn: (t) => `พาศิษย์เพิ่มเลเวล ${t} ครั้ง`,
        targetFn: (l) => Math.min(35, 6 + Math.floor(l * 1.1)),
        expMul: 1.0,
        gemMul: 0.95,
        esBase: 1,
        tickets: WEEKLY_SLOT_DEFAULT_TICKETS[9],
      },
      {
        kind: 'pill',
        icon: '💊',
        title: 'ปรุงโอสถทะลวงขั้น (สัปดาห์)',
        descFn: (t) => `ทะลวงขั้นศิษย์ด้วยโอสถ ${t} ครั้ง`,
        targetFn: (l) => Math.min(4, 1 + Math.floor(l / 9)),
        expMul: 1.1,
        gemMul: 1.0,
        esBase: 1,
        tickets: WEEKLY_SLOT_DEFAULT_TICKETS[9],
      },
    ],
  ];

  return weeklySlots.map((pool, slot) => {
    const filtered = allowPill ? pool : pool.filter((item) => item.kind !== 'pill');
    const activePool = filtered.length > 0 ? filtered : pool;
    const pick = activePool[(seed + slot * 5) % activePool.length] ?? activePool[0];
    const target = Math.max(1, pick.targetFn(lv));
    return {
      id: `w_${weekKey}_${slot}`,
      slot,
      kind: pick.kind,
      title: pick.title,
      desc: pick.descFn(target),
      icon: pick.icon,
      cur: 0,
      target,
      rewardExp: Math.max(15, Math.round((baseExp * pick.expMul) / 5) * 5),
      rewardGems: Math.max(8, Math.round((baseGems * pick.gemMul) / 2) * 2),
      rewardEs: pick.esBase > 0 ? pick.esBase + Math.floor(lv / 8) : 0,
      rewardTickets: pick.tickets,
      claimed: false,
      difficultyLabel: `Lv.${lv} ${diffMeta.label}`,
    };
  });
}

export function rollMonthlyQuests(
  sectLv: number,
  monthKey: string,
  opts?: { allowPill?: boolean }
): SectDailyQuestEntry[] {
  const lv = Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(sectLv)));
  const seed = hashDayKey(`m_${monthKey}`);
  const diffMeta = getDailyDifficultyMeta(lv);
  const baseExp = Math.max(45, Math.round((65 + lv * 40 + lv * lv * 3.8) / 5) * 5);
  const baseGems = Math.max(25, Math.round((30 + lv * 20 + lv * lv * 1.5) / 5) * 5);
  const allowPill = opts?.allowPill ?? true;

  const monthlySlots: PeriodQuestDef[][] = [
    [
      {
        kind: 'gather',
        icon: '🪵',
        title: 'จัดหาเสบียงระยะแรก (เดือน)',
        descFn: (t) => `เก็บเกี่ยวทรัพยากรเข้าคลัง ${t.toLocaleString('en')} รอบ`,
        targetFn: (l) => Math.min(420, 70 + l * 12),
        expMul: 0.75,
        gemMul: 0.75,
        esBase: 1,
        tickets: MONTHLY_SLOT_DEFAULT_TICKETS[0],
      },
    ],
    [
      {
        kind: 'gather',
        icon: '🪵',
        title: 'คลังเสบียงมหึมา (เดือน)',
        descFn: (t) => `เก็บเกี่ยวทรัพยากรเข้าคลัง ${t.toLocaleString('en')} รอบ`,
        targetFn: (l) => Math.min(950, 150 + l * 28),
        expMul: 1.05,
        gemMul: 1.0,
        esBase: 2,
        tickets: MONTHLY_SLOT_DEFAULT_TICKETS[1],
      },
    ],
    [
      {
        kind: 'farm',
        icon: '🌾',
        title: 'เก็บเกี่ยวพืชผลระยะแรก (เดือน)',
        descFn: (t) => `เก็บเกี่ยวพืชผลและสมุนไพร ${t.toLocaleString('en')} รอบ`,
        targetFn: (l) => Math.min(280, 45 + l * 8),
        expMul: 0.75,
        gemMul: 0.75,
        esBase: 1,
        tickets: MONTHLY_SLOT_DEFAULT_TICKETS[2],
      },
    ],
    [
      {
        kind: 'farm',
        icon: '🌿',
        title: 'เกษตรทิพย์อุดมสมบูรณ์ (เดือน)',
        descFn: (t) => `เก็บเกี่ยวพืชผลและสมุนไพร ${t.toLocaleString('en')} รอบ`,
        targetFn: (l) => Math.min(620, 100 + l * 18),
        expMul: 1.05,
        gemMul: 1.0,
        esBase: 2,
        tickets: MONTHLY_SLOT_DEFAULT_TICKETS[3],
      },
    ],
    [
      {
        kind: 'build',
        icon: '🏛️',
        title: 'ขยายตำหนักประจำเดือน',
        descFn: (t) => `ก่อสร้างหรืออัปเกรดอาคาร ${t} ครั้ง`,
        targetFn: (l) => Math.min(24, 6 + Math.floor(l * 0.6)),
        expMul: 1.0,
        gemMul: 1.0,
        esBase: 2,
        tickets: MONTHLY_SLOT_DEFAULT_TICKETS[4],
      },
    ],
    [
      {
        kind: 'slay',
        icon: '⚔️',
        title: 'กวาดล้างแนวหน้า (เดือน)',
        descFn: (t) => `กำจัดสมุนอสูรบนหมู่เกาะ ${t.toLocaleString('en')} ตัว`,
        targetFn: (l) => Math.min(600, 80 + l * 18),
        expMul: 0.85,
        gemMul: 0.85,
        esBase: 1,
        tickets: MONTHLY_SLOT_DEFAULT_TICKETS[5],
      },
    ],
    [
      {
        kind: 'slay',
        icon: '⚔️',
        title: 'มหาปราบสมุนอสูร (เดือน)',
        descFn: (t) => `กำจัดสมุนอสูรบนหมู่เกาะ ${t.toLocaleString('en')} ตัว`,
        targetFn: (l) => Math.min(1500, 190 + l * 45),
        expMul: 1.15,
        gemMul: 1.1,
        esBase: 2,
        tickets: MONTHLY_SLOT_DEFAULT_TICKETS[6],
      },
    ],
    [
      {
        kind: 'boss',
        icon: '🐉',
        title: 'ท้าทายจ้าวอสูร (เดือน)',
        descFn: (t) => `ร่วมรุมปราบบอสเกาะอสูร ${t} ครั้ง`,
        targetFn: (l) => Math.min(14, 5 + Math.floor(l * 0.3)),
        expMul: 1.0,
        gemMul: 0.95,
        esBase: 2,
        tickets: MONTHLY_SLOT_DEFAULT_TICKETS[7],
      },
    ],
    [
      {
        kind: 'boss',
        icon: '🐉',
        title: 'ราชันย์ปราบจ้าวอสูร (เดือน)',
        descFn: (t) => `ร่วมรุมปราบบอสเกาะอสูร ${t} ครั้ง`,
        targetFn: (l) => Math.min(30, 12 + Math.floor(l * 0.65)),
        expMul: 1.3,
        gemMul: 1.2,
        esBase: 3,
        tickets: MONTHLY_SLOT_DEFAULT_TICKETS[8],
      },
    ],
    [
      {
        kind: 'tower',
        icon: '🏝️',
        title: 'ผู้พิชิตเกาะนิรันดร์ (เดือน)',
        descFn: (t) => `ชนะศึกบนเกาะนิรันดร์ ${t} ครั้ง`,
        targetFn: (l) => Math.min(26, 8 + Math.floor(l * 0.6)),
        expMul: 1.2,
        gemMul: 1.15,
        esBase: 3,
        tickets: MONTHLY_SLOT_DEFAULT_TICKETS[9],
      },
    ],
    [
      {
        kind: 'exp',
        icon: '🧘',
        title: 'บ่มเพาะศิษย์เอก (เดือน)',
        descFn: (t) => `พาศิษย์เพิ่มเลเวล ${t.toLocaleString('en')} ครั้ง`,
        targetFn: (l) => Math.min(110, 20 + l * 3),
        expMul: 1.0,
        gemMul: 0.95,
        esBase: 2,
        tickets: MONTHLY_SLOT_DEFAULT_TICKETS[10],
      },
    ],
    [
      {
        kind: 'pill',
        icon: '💊',
        title: 'มหาโอสถทะลวงขั้น (เดือน)',
        descFn: (t) => `ทะลวงขั้นศิษย์ด้วยโอสถ ${t} ครั้ง`,
        targetFn: (l) => Math.min(10, 4 + Math.floor(l / 5)),
        expMul: 1.15,
        gemMul: 1.05,
        esBase: 2,
        tickets: MONTHLY_SLOT_DEFAULT_TICKETS[11],
      },
      {
        kind: 'exp',
        icon: '✨',
        title: 'ขัดเกลายอดยุทธ (เดือน)',
        descFn: (t) => `พาศิษย์เพิ่มเลเวล ${t.toLocaleString('en')} ครั้ง`,
        targetFn: (l) => Math.min(150, 32 + l * 4),
        expMul: 1.15,
        gemMul: 1.05,
        esBase: 2,
        tickets: MONTHLY_SLOT_DEFAULT_TICKETS[11],
      },
    ],
  ];

  return monthlySlots.map((pool, slot) => {
    const filtered = allowPill ? pool : pool.filter((item) => item.kind !== 'pill');
    const activePool = filtered.length > 0 ? filtered : pool;
    const pick = activePool[(seed + slot * 3) % activePool.length] ?? activePool[0];
    const target = Math.max(1, pick.targetFn(lv));
    return {
      id: `m_${monthKey}_${slot}`,
      slot,
      kind: pick.kind,
      title: pick.title,
      desc: pick.descFn(target),
      icon: pick.icon,
      cur: 0,
      target,
      rewardExp: Math.max(35, Math.round((baseExp * pick.expMul) / 5) * 5),
      rewardGems: Math.max(20, Math.round((baseGems * pick.gemMul) / 5) * 5),
      rewardEs: pick.esBase > 0 ? pick.esBase + Math.floor(lv / 6) : 0,
      rewardTickets: pick.tickets,
      claimed: false,
      difficultyLabel: `Lv.${lv} ${diffMeta.label}`,
    };
  });
}

function mergeMigratedPeriodQuests(
  fresh: SectDailyQuestEntry[],
  rawQuests: SectDailyQuestEntry[] | undefined
): SectDailyQuestEntry[] {
  if (!Array.isArray(rawQuests) || rawQuests.length === 0) return fresh;
  const used = new Set<number>();
  return fresh.map((item) => {
    let matchIdx = -1;
    for (let i = 0; i < rawQuests.length; i++) {
      if (used.has(i)) continue;
      const rq = rawQuests[i];
      if (rq && rq.kind === item.kind) {
        matchIdx = i;
        break;
      }
    }
    if (matchIdx < 0) return item;
    used.add(matchIdx);
    const old = rawQuests[matchIdx];
    const wasClaimed = Boolean(old.claimed);
    const cur = wasClaimed
      ? item.target
      : Math.max(0, Math.min(item.target, Math.floor(old.cur || 0)));
    return {
      ...item,
      cur,
      claimed: wasClaimed,
    };
  });
}

export function ensureDailyState(
  raw: SectDailyState | undefined,
  sectLv: number,
  opts?: { allowPill?: boolean; forceRebalance?: boolean }
): SectDailyState {
  const today = getLocalDayKey();
  const lv = Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(sectLv)));
  if (raw && raw.dayKey === today && Array.isArray(raw.quests)) {
    const savedLv = Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(raw.dailyLv || lv)));
    if (raw.quests.length === DAILY_QUEST_COUNT && !opts?.forceRebalance) {
      return {
        dayKey: today,
        dailyLv: savedLv,
        quests: raw.quests.map((q, idx) => ({
          ...q,
          cur: Math.max(0, Math.min(q.target || 1, q.cur || 0)),
          rewardTickets:
            typeof q.rewardTickets === 'number' && Number.isFinite(q.rewardTickets)
              ? q.rewardTickets
              : DAILY_SLOT_DEFAULT_TICKETS[q.slot ?? idx] ?? 0,
          claimed: Boolean(q.claimed),
        })),
        bonusClaimed: Boolean(raw.bonusClaimed),
      };
    }
    const fresh = rollDailyQuests(savedLv, today, opts);
    return {
      dayKey: today,
      dailyLv: savedLv,
      quests: mergeMigratedPeriodQuests(fresh, raw.quests),
      bonusClaimed: Boolean(raw.bonusClaimed),
    };
  }
  return {
    dayKey: today,
    dailyLv: lv,
    quests: rollDailyQuests(lv, today, opts),
    bonusClaimed: false,
  };
}

export function syncPeriodRewardsToLevel(
  state: SectPeriodQuestState,
  sectLv: number,
  period: 'weekly' | 'monthly',
  opts?: { allowPill?: boolean; force?: boolean }
): void {
  const lv = Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(sectLv)));
  if (!opts?.force && lv <= (state.questLv || 1)) return;
  state.questLv = opts?.force ? Math.max(lv, state.questLv || 1) : lv;
  const fresh =
    period === 'weekly'
      ? rollWeeklyQuests(state.questLv, state.periodKey, opts)
      : rollMonthlyQuests(state.questLv, state.periodKey, opts);
  for (let i = 0; i < state.quests.length; i++) {
    const q = state.quests[i];
    if (q.claimed) continue;
    const ref = fresh.find((f) => f.slot === q.slot) ?? fresh[i];
    if (!ref) continue;
    q.rewardExp = opts?.force ? ref.rewardExp : Math.max(q.rewardExp || 0, ref.rewardExp);
    q.rewardGems = opts?.force ? ref.rewardGems : Math.max(q.rewardGems || 0, ref.rewardGems);
    q.rewardEs = opts?.force ? ref.rewardEs || 0 : Math.max(q.rewardEs || 0, ref.rewardEs || 0);
    if (opts?.force) q.rewardTickets = ref.rewardTickets;
    q.difficultyLabel = ref.difficultyLabel;
  }
}

export function ensureWeeklyState(
  raw: SectPeriodQuestState | undefined,
  sectLv: number,
  opts?: { allowPill?: boolean; forceRebalance?: boolean }
): SectPeriodQuestState {
  const weekKey = getLocalWeekKey();
  const lv = Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(sectLv)));
  if (raw && raw.periodKey === weekKey && Array.isArray(raw.quests)) {
    const savedLv = Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(raw.questLv || lv)));
    if (raw.quests.length === WEEKLY_QUEST_COUNT && !opts?.forceRebalance) {
      const state: SectPeriodQuestState = {
        periodKey: weekKey,
        questLv: savedLv,
        quests: raw.quests.map((q) => ({
          ...q,
          cur: Math.max(0, Math.min(q.target || 1, q.cur || 0)),
          claimed: Boolean(q.claimed),
        })),
        bonusClaimed: Boolean(raw.bonusClaimed),
      };
      if (lv > state.questLv) syncPeriodRewardsToLevel(state, lv, 'weekly', opts);
      return state;
    }
    const targetLv = Math.max(savedLv, lv);
    const fresh = rollWeeklyQuests(targetLv, weekKey, opts);
    return {
      periodKey: weekKey,
      questLv: targetLv,
      quests: mergeMigratedPeriodQuests(fresh, raw.quests),
      bonusClaimed: Boolean(raw.bonusClaimed),
    };
  }
  return {
    periodKey: weekKey,
    questLv: lv,
    quests: rollWeeklyQuests(lv, weekKey, opts),
    bonusClaimed: false,
  };
}

export function ensureMonthlyState(
  raw: SectPeriodQuestState | undefined,
  sectLv: number,
  opts?: { allowPill?: boolean; forceRebalance?: boolean }
): SectPeriodQuestState {
  const monthKey = getLocalMonthKey();
  const lv = Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(sectLv)));
  if (raw && raw.periodKey === monthKey && Array.isArray(raw.quests)) {
    const savedLv = Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(raw.questLv || lv)));
    if (raw.quests.length === MONTHLY_QUEST_COUNT && !opts?.forceRebalance) {
      const state: SectPeriodQuestState = {
        periodKey: monthKey,
        questLv: savedLv,
        quests: raw.quests.map((q) => ({
          ...q,
          cur: Math.max(0, Math.min(q.target || 1, q.cur || 0)),
          claimed: Boolean(q.claimed),
        })),
        bonusClaimed: Boolean(raw.bonusClaimed),
      };
      if (lv > state.questLv) syncPeriodRewardsToLevel(state, lv, 'monthly', opts);
      return state;
    }
    const targetLv = Math.max(savedLv, lv);
    const fresh = rollMonthlyQuests(targetLv, monthKey, opts);
    return {
      periodKey: monthKey,
      questLv: targetLv,
      quests: mergeMigratedPeriodQuests(fresh, raw.quests),
      bonusClaimed: Boolean(raw.bonusClaimed),
    };
  }
  return {
    periodKey: monthKey,
    questLv: lv,
    quests: rollMonthlyQuests(lv, monthKey, opts),
    bonusClaimed: false,
  };
}

export function rollSectCommission(
  slot: number,
  sectLv: number,
  seq: number,
  prevKind?: SectMissionEntry['kind'],
  opts?: { allowPill?: boolean }
): SectMissionEntry {
  const lv = Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(sectLv)));
  const scaleExp = Math.max(6, Math.round((8 + lv * 5.2 + lv * lv * 0.55) / 2) * 2);
  const scaleGems = Math.max(3, Math.round((4 + lv * 2.6 + lv * lv * 0.2) / 2) * 2);
  const allowPill = opts?.allowPill ?? true;

  type PoolDef = {
    kind: SectMissionEntry['kind'];
    icon: string;
    title: string;
    descFn: (t: number) => string;
    targetFn: (lv: number) => number;
    expMul: number;
    gemMul: number;
    esBase: number;
  };

  const slotPools: PoolDef[][] = [
    // Slot 0: Resource Gathering
    [
      {
        kind: 'gather',
        icon: '🪵',
        title: 'จัดหาทรัพยากรเข้าคลัง',
        descFn: (t) => `เก็บเกี่ยวทรัพยากร (ไม้/หิน/ดิน/น้ำ) ${t} รอบ`,
        targetFn: (l) => 6 + Math.min(28, Math.floor(l * 1.15)),
        expMul: 0.85,
        gemMul: 0.85,
        esBase: 0,
      },
      {
        kind: 'gather',
        icon: '🪨',
        title: 'ขนเสบียงเสริมคลังหลวง',
        descFn: (t) => `เก็บเกี่ยวทรัพยากร (ไม้/หิน/ดิน/น้ำ) ${t} รอบ`,
        targetFn: (l) => 10 + Math.min(36, Math.floor(l * 1.4)),
        expMul: 1.05,
        gemMul: 1.0,
        esBase: 0,
      },
    ],
    // Slot 1: Farming & Herbs
    [
      {
        kind: 'farm',
        icon: '🌾',
        title: 'บำรุงแปลงสมุนไพร & ข้าวทิพย์',
        descFn: (t) => `ดูแลและเก็บเกี่ยวพืชผล ${t} รอบ`,
        targetFn: (l) => 4 + Math.min(18, Math.floor(l * 0.85)),
        expMul: 0.9,
        gemMul: 0.9,
        esBase: 0,
      },
      {
        kind: 'farm',
        icon: '🌿',
        title: 'ส่งพืชผลเข้าโรงครัวสำนัก',
        descFn: (t) => `ดูแลและเก็บเกี่ยวพืชผล ${t} รอบ`,
        targetFn: (l) => 7 + Math.min(24, Math.floor(l * 1.05)),
        expMul: 1.05,
        gemMul: 1.05,
        esBase: 0,
      },
    ],
    // Slot 2: Construction & Maintenance
    [
      {
        kind: 'build',
        icon: '🔨',
        title: 'บูรณะและอัปเกรดสำนัก',
        descFn: (t) => `ช่วยก่อสร้างหรืออัปเกรดอาคาร ${t} ครั้ง`,
        targetFn: (l) => (l >= 9 ? 2 : 1),
        expMul: 1.15,
        gemMul: 1.1,
        esBase: 1,
      },
      {
        kind: 'gather',
        icon: '📦',
        title: 'เตรียมวัสดุงานก่อสร้าง',
        descFn: (t) => `เก็บเกี่ยวทรัพยากร (ไม้/หิน/ดิน/น้ำ) ${t} รอบ`,
        targetFn: (l) => 8 + Math.min(30, Math.floor(l * 1.2)),
        expMul: 0.95,
        gemMul: 0.95,
        esBase: 0,
      },
    ],
    // Slot 3: Monster Slaying
    [
      {
        kind: 'slay',
        icon: '⚔️',
        title: 'ปราบสมุนอสูรบนเกาะ',
        descFn: (t) => `กำจัดสมุนอสูรบนหมู่เกาะ ${t} ตัว`,
        targetFn: (l) => 6 + Math.min(30, Math.floor(l * 1.25)),
        expMul: 0.95,
        gemMul: 0.95,
        esBase: 0,
      },
      {
        kind: 'slay',
        icon: '🗡️',
        title: 'กวาดล้างรังอสูรรอบเกาะ',
        descFn: (t) => `กำจัดสมุนอสูรบนหมู่เกาะ ${t} ตัว`,
        targetFn: (l) => 10 + Math.min(42, Math.floor(l * 1.65)),
        expMul: 1.15,
        gemMul: 1.1,
        esBase: 1,
      },
    ],
    // Slot 4: Boss & Eternal Island
    [
      {
        kind: 'boss',
        icon: '🐉',
        title: 'ล่าจ้าวอสูรประจำเกาะ',
        descFn: (t) => `ร่วมรุมปราบบอสเกาะอสูร ${t} ครั้ง`,
        targetFn: (l) => (l >= 10 ? 2 : 1),
        expMul: 1.3,
        gemMul: 1.2,
        esBase: 1,
      },
      {
        kind: 'tower',
        icon: '🏝️',
        title: 'ประลองลานเกาะนิรันดร์',
        descFn: (t) => `ชนะศึกบนเกาะนิรันดร์ ${t} ครั้ง`,
        targetFn: (l) => (l >= 9 ? 2 : 1),
        expMul: 1.25,
        gemMul: 1.15,
        esBase: 1,
      },
    ],
    // Slot 5: Disciple Cultivation & Breakthrough
    [
      {
        kind: 'exp',
        icon: '🧘',
        title: 'บ่มเพาะตบะศิษย์',
        descFn: (t) => `พาศิษย์เพิ่มเลเวลหรือฝึกตบะ ${t} ครั้ง`,
        targetFn: (l) => 2 + Math.min(8, Math.floor(l / 3)),
        expMul: 1.0,
        gemMul: 0.95,
        esBase: 0,
      },
      {
        kind: 'pill',
        icon: '💊',
        title: 'ทะลวงขั้นบำเพ็ญเพียร',
        descFn: (t) => `ทะลวงขั้นศิษย์ด้วยโอสถ ${t} ครั้ง`,
        targetFn: (l) => (l >= 12 ? 2 : 1),
        expMul: 1.1,
        gemMul: 1.0,
        esBase: 1,
      },
    ],
  ];

  const rawPool = slotPools[slot % slotPools.length];
  const pool = allowPill ? rawPool : rawPool.filter((p) => p.kind !== 'pill');
  const activePool = pool.length > 0 ? pool : rawPool;
  const filtered = activePool.length > 1 && prevKind ? activePool.filter((p) => p.kind !== prevKind) : activePool;
  const pick = filtered[(seq + slot) % filtered.length] ?? activePool[0];
  const target = pick.targetFn(lv);
  const rewardExp = Math.max(5, Math.round((scaleExp * pick.expMul) / 2) * 2);
  const rewardGems = Math.max(3, Math.round((scaleGems * pick.gemMul) / 2) * 2);
  const rewardEs = pick.esBase > 0 ? pick.esBase + Math.floor(lv / 10) : 0;

  return {
    id: `c_${slot}_${seq}`,
    slot,
    kind: pick.kind,
    title: pick.title,
    desc: pick.descFn(target),
    icon: pick.icon,
    cur: 0,
    target,
    rewardExp,
    rewardGems,
    rewardEs,
  };
}

export function ensureSectLevelState(
  raw: SectLevelState | undefined,
  backfill?: { bossKills: number; buildSum: number; towerClears: number },
  opts?: { allowPill?: boolean }
): SectLevelState {
  const baseLv = Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(raw?.lv ?? 1)));
  const needsRebalance = Boolean(raw) && (raw?.questVer ?? 1) < SECT_QUEST_BALANCE_VERSION;
  const counters = createEmptyCounters(raw?.counters);
  if (!raw && backfill) {
    counters.bosses = Math.max(0, backfill.bossKills);
    counters.built = Math.max(0, backfill.buildSum);
    counters.towerClears = Math.max(0, backfill.towerClears);
  }
  const claimedLevels = Array.isArray(raw?.claimedLevels)
    ? Array.from(new Set(raw.claimedLevels.filter((n) => Number.isFinite(n) && n >= 2 && n <= SECT_MAX_LEVEL)))
    : [];
  const claimedMilestones: Record<string, number> =
    raw?.claimedMilestones && typeof raw.claimedMilestones === 'object'
      ? { ...raw.claimedMilestones }
      : {};
  const completedCommissions = Math.max(0, Math.floor(raw?.completedCommissions ?? 0));

  const commissions: SectMissionEntry[] = [];
  const existingComms = Array.isArray(raw?.commissions) ? raw.commissions : [];
  for (let slot = 0; slot < COMMISSION_SLOT_COUNT; slot++) {
    const found = existingComms.find((c) => c && c.slot === slot);
    if (found && found.target > 0) {
      if (needsRebalance) {
        const ref = rollSectCommission(slot, baseLv, completedCommissions + slot + 1, undefined, opts);
        commissions.push({
          ...found,
          cur: Math.max(0, Math.min(found.target, found.cur || 0)),
          rewardExp: Math.min(found.rewardExp || ref.rewardExp, ref.rewardExp),
          rewardGems: Math.min(found.rewardGems || ref.rewardGems, ref.rewardGems),
          rewardEs: Math.min(found.rewardEs ?? ref.rewardEs ?? 0, ref.rewardEs ?? 0),
        });
      } else {
        commissions.push({
          ...found,
          cur: Math.max(0, Math.min(found.target, found.cur || 0)),
        });
      }
    } else {
      commissions.push(rollSectCommission(slot, baseLv, completedCommissions + slot + 1, undefined, opts));
    }
  }

  const periodOpts = { allowPill: opts?.allowPill, forceRebalance: needsRebalance };
  const daily = ensureDailyState(raw?.daily, baseLv, periodOpts);
  const weekly = ensureWeeklyState(raw?.weekly, baseLv, periodOpts);
  const monthly = ensureMonthlyState(raw?.monthly, baseLv, periodOpts);

  return {
    lv: baseLv,
    exp: Math.max(0, raw?.exp ?? 0),
    questVer: SECT_QUEST_BALANCE_VERSION,
    claimedLevels,
    claimedMilestones,
    commissions,
    completedCommissions,
    counters,
    daily,
    weekly,
    monthly,
  };
}
