import type {
  SectDailyQuestEntry,
  SectDailyState,
  SectLevelState,
  SectMissionEntry,
  SectPeriodQuestState,
  SectStatsCounters,
} from '../types/game';

export const SECT_MAX_LEVEL = 25;

export interface SectLevelRewardBundle {
  gems: number;
  es: number;
  wood: number;
  stone: number;
  dirt: number;
  water: number;
  food: number;
  recruits: number;
  villagers: number;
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
    | 'slain'
    | 'bosses'
    | 'towerBest'
    | 'towerClears';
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
];

export const VILLAGER_GRANT_LEVELS = new Set([2, 4, 6, 8, 10, 12, 15, 18, 21, 25]);

// Challenging steep EXP curve: Lv.1->2 starts demanding, mid-to-late levels require steady Sect + Daily Missions
const EARLY_EXP_CURVE = [320, 700, 1300, 2200, 3400, 5000, 7100, 9800, 13200, 17500];

/**
 * Steep, challenging EXP curve from Lv.1 to Lv.25+
 */
export function getSectExpNeed(lv: number): number {
  const safeLv = Math.max(1, Math.floor(lv));
  if (safeLv <= EARLY_EXP_CURVE.length) {
    return EARLY_EXP_CURVE[safeLv - 1];
  }
  const over = safeLv - 10;
  return Math.round((17500 + over * 5800 + over * over * 950) / 50) * 50;
}

export function getSectTitleInfo(lv: number): { title: string; icon: string; color: string } {
  const idx = Math.max(0, Math.min(SECT_TITLES.length - 1, Math.floor(lv) - 1));
  return SECT_TITLES[idx];
}

export function getSectLevelDef(lv: number): SectLevelDef {
  const safeLv = Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(lv)));
  const meta = getSectTitleInfo(safeLv);
  const villagers = VILLAGER_GRANT_LEVELS.has(safeLv) ? 1 : 0;
  const recruits = safeLv === 3 || safeLv === 7 || safeLv === 11 || safeLv === 16 || safeLv === 22 ? 1 : 0;
  const matBase = safeLv <= 1 ? 0 : 14 + safeLv * 9;
  const gems = safeLv <= 1 ? 0 : Math.round((90 + safeLv * 75 + safeLv * safeLv * 11) / 10) * 10;
  const es = safeLv < 3 ? 0 : Math.round(2 + safeLv * 1.6 + (safeLv >= 10 ? safeLv * 0.9 : 0));

  return {
    lv: safeLv,
    title: meta.title,
    icon: meta.icon,
    color: meta.color,
    rewards: {
      gems,
      es,
      wood: matBase,
      stone: matBase,
      dirt: safeLv >= 3 ? Math.round(matBase * 0.85) : 0,
      water: safeLv >= 3 ? Math.round(matBase * 0.85) : 0,
      food: safeLv <= 1 ? 0 : Math.round(matBase * 1.1),
      recruits,
      villagers,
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
    combatPct: steps * 4,
    workSpdPct: steps * 3,
    coinPct: steps * 2,
  };
}

export const SECT_MILESTONE_CHAINS: SectMilestoneChain[] = [
  {
    id: 'm_recruit',
    icon: '👥',
    category: 'ศิษย์สำนัก',
    metric: 'elites',
    tiers: [
      { target: 2, title: 'เปิดรับศิษย์รุ่นแรก', desc: 'มีศิษย์เอกในสำนัก 2 คน', rewardExp: 110, rewardGems: 80, rewardEs: 0 },
      { target: 4, title: 'สี่เสาหลักสำนัก', desc: 'มีศิษย์เอกในสำนัก 4 คน', rewardExp: 280, rewardGems: 180, rewardEs: 2 },
      { target: 6, title: 'หกผู้กล้าแห่งขุนเขา', desc: 'มีศิษย์เอกในสำนัก 6 คน', rewardExp: 650, rewardGems: 350, rewardEs: 4 },
      { target: 8, title: 'แปดเซียนรวมใจ', desc: 'มีศิษย์เอกในสำนัก 8 คน', rewardExp: 1450, rewardGems: 620, rewardEs: 7 },
      { target: 10, title: 'สิบยอดยุทธฟ้าดิน', desc: 'มีศิษย์เอกในสำนัก 10 คน', rewardExp: 3200, rewardGems: 1100, rewardEs: 12 },
      { target: 12, title: 'สำนักใหญ่มหานคร', desc: 'มีศิษย์เอกในสำนัก 12 คน', rewardExp: 6800, rewardGems: 1800, rewardEs: 20 },
    ],
  },
  {
    id: 'm_awaken',
    icon: '✨',
    category: 'ปลุกสายพลัง',
    metric: 'awakened',
    tiers: [
      { target: 1, title: 'ศิษย์ปลุกพลังคนแรก', desc: 'มีศิษย์ที่ปลุกสายพลังแล้ว 1 คน', rewardExp: 140, rewardGems: 100, rewardEs: 1 },
      { target: 3, title: 'ขบวนสายพลังสามประสาน', desc: 'มีศิษย์ปลุกสายพลังแล้ว 3 คน', rewardExp: 380, rewardGems: 260, rewardEs: 3 },
      { target: 5, title: 'ห้าธาตุส่องแสง', desc: 'มีศิษย์ปลุกสายพลังแล้ว 5 คน', rewardExp: 920, rewardGems: 480, rewardEs: 6 },
      { target: 8, title: 'ทัพเซียนเต็มพิกัด', desc: 'มีศิษย์ปลุกสายพลังแล้ว 8 คน', rewardExp: 2200, rewardGems: 880, rewardEs: 10 },
      { target: 11, title: 'จตุรทิศสั่นสะเทือน', desc: 'มีศิษย์ปลุกสายพลังแล้ว 11 คน', rewardExp: 5200, rewardGems: 1500, rewardEs: 18 },
    ],
  },
  {
    id: 'm_build',
    icon: '🏛️',
    category: 'ก่อสร้างสำนัก',
    metric: 'buildSum',
    tiers: [
      { target: 3, title: 'วางศิลาฤกษ์สำนัก', desc: 'อัปเกรดตึกสำนักรวม 3 ขั้น', rewardExp: 120, rewardGems: 90, rewardEs: 0 },
      { target: 8, title: 'ตำหนักเริ่มเป็นรูปเป็นร่าง', desc: 'อัปเกรดตึกสำนักรวม 8 ขั้น', rewardExp: 350, rewardGems: 220, rewardEs: 2 },
      { target: 16, title: 'อาณาจักรเมฆา', desc: 'อัปเกรดตึกสำนักรวม 16 ขั้น', rewardExp: 880, rewardGems: 460, rewardEs: 5 },
      { target: 28, title: 'มหานครบนฟากฟ้า', desc: 'อัปเกรดตึกสำนักรวม 28 ขั้น', rewardExp: 2100, rewardGems: 850, rewardEs: 9 },
      { target: 45, title: 'สถาปัตย์แห่งเซียน', desc: 'อัปเกรดตึกสำนักรวม 45 ขั้น', rewardExp: 4800, rewardGems: 1450, rewardEs: 16 },
      { target: 70, title: 'สวรรค์ชั้นฟ้า', desc: 'อัปเกรดตึกสำนักรวม 70 ขั้น', rewardExp: 9800, rewardGems: 2400, rewardEs: 28 },
      { target: 105, title: 'ตำหนักนิรันดร์กาล', desc: 'อัปเกรดตึกสำนักรวม 105 ขั้น', rewardExp: 18500, rewardGems: 3800, rewardEs: 42 },
    ],
  },
  {
    id: 'm_gather',
    icon: '🪵',
    category: 'คลังเสบียง',
    metric: 'gatheredTotal',
    tiers: [
      { target: 25, title: 'แรงงานขยันขันแข็ง', desc: 'เก็บเกี่ยว/เพาะปลูกสะสม 25 ครั้ง', rewardExp: 100, rewardGems: 75, rewardEs: 0 },
      { target: 80, title: 'ยุ้งฉางอุดมสมบูรณ์', desc: 'เก็บเกี่ยว/เพาะปลูกสะสม 80 ครั้ง', rewardExp: 300, rewardGems: 190, rewardEs: 2 },
      { target: 200, title: 'คลังหลวงล้นพูน', desc: 'เก็บเกี่ยว/เพาะปลูกสะสม 200 ครั้ง', rewardExp: 760, rewardGems: 400, rewardEs: 4 },
      { target: 450, title: 'รากฐานมั่งคั่ง', desc: 'เก็บเกี่ยว/เพาะปลูกสะสม 450 ครั้ง', rewardExp: 1800, rewardGems: 760, rewardEs: 8 },
      { target: 900, title: 'คลังสมบัติเทวะ', desc: 'เก็บเกี่ยว/เพาะปลูกสะสม 900 ครั้ง', rewardExp: 4200, rewardGems: 1350, rewardEs: 15 },
      { target: 1800, title: 'อุดมสมบูรณ์ไร้ขีดจำกัด', desc: 'เก็บเกี่ยว/เพาะปลูกสะสม 1,800 ครั้ง', rewardExp: 9200, rewardGems: 2200, rewardEs: 25 },
    ],
  },
  {
    id: 'm_slay',
    icon: '⚔️',
    category: 'ปราบสมุนอสูร',
    metric: 'slain',
    tiers: [
      { target: 12, title: 'กวาดล้างแนวหน้า', desc: 'กำจัดสมุนอสูรสะสม 12 ตัว', rewardExp: 150, rewardGems: 110, rewardEs: 1 },
      { target: 45, title: 'ผู้พิทักษ์น่านฟ้า', desc: 'กำจัดสมุนอสูรสะสม 45 ตัว', rewardExp: 440, rewardGems: 280, rewardEs: 3 },
      { target: 120, title: 'เพชฌฆาตอสูร', desc: 'กำจัดสมุนอสูรสะสม 120 ตัว', rewardExp: 1150, rewardGems: 560, rewardEs: 6 },
      { target: 300, title: 'สะท้านหมู่เกาะอสูร', desc: 'กำจัดสมุนอสูรสะสม 300 ตัว', rewardExp: 2800, rewardGems: 1050, rewardEs: 12 },
      { target: 680, title: 'มหาปราบอสูร', desc: 'กำจัดสมุนอสูรสะสม 680 ตัว', rewardExp: 6500, rewardGems: 1850, rewardEs: 22 },
      { target: 1400, title: 'ไร้เงาอสูร', desc: 'กำจัดสมุนอสูรสะสม 1,400 ตัว', rewardExp: 14000, rewardGems: 3200, rewardEs: 36 },
    ],
  },
  {
    id: 'm_boss',
    icon: '🐉',
    category: 'พิชิตจ้าวอสูร',
    metric: 'bosses',
    tiers: [
      { target: 1, title: 'สยบจ้าวอสูรตนแรก', desc: 'ปราบบอสเกาะอสูรสะสม 1 ครั้ง', rewardExp: 190, rewardGems: 140, rewardEs: 2 },
      { target: 4, title: 'ผู้ท้าชิงบัลลังก์อสูร', desc: 'ปราบบอสเกาะอสูรสะสม 4 ครั้ง', rewardExp: 560, rewardGems: 350, rewardEs: 4 },
      { target: 10, title: 'นักล่ามังกร', desc: 'ปราบบอสเกาะอสูรสะสม 10 ครั้ง', rewardExp: 1500, rewardGems: 720, rewardEs: 8 },
      { target: 22, title: 'ผู้พิชิตจตุรเกาะ', desc: 'ปราบบอสเกาะอสูรสะสม 22 ครั้ง', rewardExp: 3600, rewardGems: 1350, rewardEs: 16 },
      { target: 45, title: 'ราชันย์สยบอสูร', desc: 'ปราบบอสเกาะอสูรสะสม 45 ครั้ง', rewardExp: 8400, rewardGems: 2400, rewardEs: 28 },
      { target: 85, title: 'ผู้ทำลายล้างโลกอสูร', desc: 'ปราบบอสเกาะอสูรสะสม 85 ครั้ง', rewardExp: 17500, rewardGems: 4000, rewardEs: 48 },
    ],
  },
  {
    id: 'm_tower',
    icon: '🏝️',
    category: 'เกาะนิรันดร์',
    metric: 'towerBest',
    tiers: [
      { target: 1, title: 'ก้าวแรกสู่นิรันดร์', desc: 'พิชิตเกาะนิรันดร์ถึงด่าน 1', rewardExp: 200, rewardGems: 150, rewardEs: 2 },
      { target: 3, title: 'ฝ่าด่านอสูรบรรพกาล', desc: 'พิชิตเกาะนิรันดร์ถึงด่าน 3', rewardExp: 600, rewardGems: 380, rewardEs: 5 },
      { target: 6, title: 'ผู้พิชิตลานศักดิ์สิทธิ์', desc: 'พิชิตเกาะนิรันดร์ถึงด่าน 6', rewardExp: 1650, rewardGems: 820, rewardEs: 10 },
      { target: 10, title: 'ท้าทายขีดจำกัดเซียน', desc: 'พิชิตเกาะนิรันดร์ถึงด่าน 10', rewardExp: 4100, rewardGems: 1550, rewardEs: 18 },
      { target: 15, title: 'ยอดขุนพลนิรันดร์', desc: 'พิชิตเกาะนิรันดร์ถึงด่าน 15', rewardExp: 9200, rewardGems: 2700, rewardEs: 32 },
      { target: 22, title: 'ไร้พ่ายแห่งเกาะนิรันดร์', desc: 'พิชิตเกาะนิรันดร์ถึงด่าน 22', rewardExp: 19000, rewardGems: 4400, rewardEs: 52 },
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
  weeklyQuests: 13,
  weeklyChest: 7,
  weeklyTotal: 20,
  monthlyQuests: 35,
  monthlyChest: 15,
  monthlyTotal: 50,
} as const;

const DAILY_SLOT_DEFAULT_TICKETS = [0, 1, 1, 1, 0] as const;

export function getDailyDifficultyMeta(sectLv: number): { label: string; color: string } {
  const lv = Math.max(1, Math.floor(sectLv));
  if (lv <= 3) return { label: 'ระดับเริ่มต้น', color: '#a8e89e' };
  if (lv <= 7) return { label: 'ระดับฝึกหัด', color: '#78e6d0' };
  if (lv <= 12) return { label: 'ระดับจอมยุทธ', color: '#ffd966' };
  if (lv <= 18) return { label: 'ระดับปรมาจารย์', color: '#ff9e66' };
  return { label: 'ระดับเทวะ', color: '#ff8ce0' };
}

export function getDailyAllClearBonus(sectLv: number): {
  exp: number;
  gems: number;
  es: number;
  recruits: number;
  tickets: number;
} {
  const lv = Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(sectLv)));
  return {
    exp: Math.round((260 + lv * 210 + lv * lv * 26) / 10) * 10,
    gems: Math.round((160 + lv * 120 + lv * lv * 10) / 10) * 10,
    es: 2 + Math.floor(lv / 2),
    recruits: lv >= 4 ? 1 : 0,
    tickets: QUEST_TICKET_SUMMARY.dailyChest,
  };
}

export function getWeeklyAllClearBonus(sectLv: number): {
  exp: number;
  gems: number;
  es: number;
  recruits: number;
  tickets: number;
} {
  const lv = Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(sectLv)));
  return {
    exp: Math.round((850 + lv * 640 + lv * lv * 70) / 10) * 10,
    gems: Math.round((520 + lv * 360 + lv * lv * 28) / 10) * 10,
    es: 6 + lv,
    recruits: 1,
    tickets: QUEST_TICKET_SUMMARY.weeklyChest,
  };
}

export function getMonthlyAllClearBonus(sectLv: number): {
  exp: number;
  gems: number;
  es: number;
  recruits: number;
  tickets: number;
} {
  const lv = Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(sectLv)));
  return {
    exp: Math.round((2600 + lv * 1850 + lv * lv * 180) / 10) * 10,
    gems: Math.round((1600 + lv * 1050 + lv * lv * 75) / 10) * 10,
    es: 16 + lv * 2,
    recruits: 2,
    tickets: QUEST_TICKET_SUMMARY.monthlyChest,
  };
}

export function rollDailyQuests(sectLv: number, dayKey: string): SectDailyQuestEntry[] {
  const lv = Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(sectLv)));
  const seed = hashDayKey(dayKey);
  const diffMeta = getDailyDifficultyMeta(lv);
  const baseExp = Math.round((115 + lv * 95 + lv * lv * 12) / 5) * 5;
  const baseGems = Math.round((75 + lv * 62 + lv * lv * 5) / 5) * 5;

  type DailyDef = {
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

  const dailySlots: DailyDef[][] = [
    // Slot 0: Resource Gathering / Farming
    [
      {
        kind: 'gather',
        icon: '🪵',
        title: 'ส่งเสบียงประจำวัน',
        descFn: (t) => `เก็บเกี่ยวทรัพยากรเข้าคลัง ${t} รอบ`,
        targetFn: (l) => 12 + l * 3 + Math.floor(l * l * 0.12),
        expMul: 0.9,
        gemMul: 0.9,
        esBase: 0,
        tickets: DAILY_SLOT_DEFAULT_TICKETS[0],
      },
      {
        kind: 'farm',
        icon: '🌾',
        title: 'เพาะปลูกสมุนไพรประจำวัน',
        descFn: (t) => `เก็บเกี่ยวสมุนไพรและพืชผล ${t} รอบ`,
        targetFn: (l) => 7 + Math.floor(l * 2.1),
        expMul: 0.95,
        gemMul: 0.95,
        esBase: 0,
        tickets: DAILY_SLOT_DEFAULT_TICKETS[0],
      },
    ],
    // Slot 1: Sect Construction (+1 ticket)
    [
      {
        kind: 'build',
        icon: '🏗️',
        title: 'ขยายรากฐานสำนัก',
        descFn: (t) => `ก่อสร้างหรืออัปเกรดอาคาร ${t} ครั้ง`,
        targetFn: (l) => 1 + Math.floor(l / 4),
        expMul: 1.05,
        gemMul: 1.05,
        esBase: 1,
        tickets: DAILY_SLOT_DEFAULT_TICKETS[1],
      },
    ],
    // Slot 2: Monster Hunting (+1 ticket)
    [
      {
        kind: 'slay',
        icon: '⚔️',
        title: 'กวาดล้างอสูรประจำวัน',
        descFn: (t) => `กำจัดสมุนอสูรบนหมู่เกาะ ${t} ตัว`,
        targetFn: (l) => 10 + l * 4 + Math.floor(l * l * 0.2),
        expMul: 1.05,
        gemMul: 1.0,
        esBase: 1,
        tickets: DAILY_SLOT_DEFAULT_TICKETS[2],
      },
    ],
    // Slot 3: Boss / Eternal Island Challenge (+1 ticket)
    [
      {
        kind: 'boss',
        icon: '🐉',
        title: 'พิชิตจ้าวอสูรประจำวัน',
        descFn: (t) => `ร่วมรุมปราบบอสเกาะอสูร ${t} ครั้ง`,
        targetFn: (l) => 1 + Math.floor(l / 5),
        expMul: 1.25,
        gemMul: 1.2,
        esBase: 2,
        tickets: DAILY_SLOT_DEFAULT_TICKETS[3],
      },
      {
        kind: 'tower',
        icon: '🏝️',
        title: 'ท้าประลองเกาะนิรันดร์',
        descFn: (t) => `พิชิตด่านบนเกาะนิรันดร์ ${t} ด่าน`,
        targetFn: (l) => 1 + Math.floor(l / 5),
        expMul: 1.25,
        gemMul: 1.2,
        esBase: 2,
        tickets: DAILY_SLOT_DEFAULT_TICKETS[3],
      },
    ],
    // Slot 4: Disciple Training / Breakthrough
    [
      {
        kind: 'exp',
        icon: '🧘',
        title: 'ขัดเกลาตบะศิษย์',
        descFn: (t) => `พาศิษย์เพิ่มเลเวล ${t} ครั้ง`,
        targetFn: (l) => 2 + Math.floor(l * 0.7),
        expMul: 1.0,
        gemMul: 0.95,
        esBase: 1,
        tickets: DAILY_SLOT_DEFAULT_TICKETS[4],
      },
      {
        kind: 'pill',
        icon: '💊',
        title: 'ทะลวงขั้นบำเพ็ญเพียร',
        descFn: (t) => `ทะลวงขั้นศิษย์ด้วยโอสถ ${t} ครั้ง`,
        targetFn: (l) => 1 + Math.floor(l / 7),
        expMul: 1.1,
        gemMul: 1.0,
        esBase: 1,
        tickets: DAILY_SLOT_DEFAULT_TICKETS[4],
      },
    ],
  ];

  return dailySlots.map((pool, slot) => {
    const pick = pool[(seed + slot * 7) % pool.length] ?? pool[0];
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
      rewardExp: Math.max(60, Math.round((baseExp * pick.expMul) / 5) * 5),
      rewardGems: Math.max(50, Math.round((baseGems * pick.gemMul) / 5) * 5),
      rewardEs: pick.esBase > 0 ? pick.esBase + Math.floor(lv / 4) : 0,
      rewardTickets: pick.tickets,
      claimed: false,
      difficultyLabel: `Lv.${lv} ${diffMeta.label}`,
    };
  });
}

export function rollWeeklyQuests(sectLv: number, weekKey: string): SectDailyQuestEntry[] {
  const lv = Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(sectLv)));
  const seed = hashDayKey(`w_${weekKey}`);
  const diffMeta = getDailyDifficultyMeta(lv);
  const baseExp = Math.round((340 + lv * 260 + lv * lv * 30) / 10) * 10;
  const baseGems = Math.round((220 + lv * 170 + lv * lv * 12) / 10) * 10;

  type PeriodDef = {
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

  const weeklySlots: PeriodDef[][] = [
    [
      {
        kind: 'gather',
        icon: '🪵',
        title: 'สะสมเสบียงประจำสัปดาห์',
        descFn: (t) => `เก็บเกี่ยวทรัพยากรเข้าคลัง ${t.toLocaleString('en')} รอบ`,
        targetFn: (l) => 45 + l * 10 + Math.floor(l * l * 0.4),
        expMul: 0.9,
        gemMul: 0.9,
        esBase: 1,
        tickets: 2,
      },
      {
        kind: 'farm',
        icon: '🌾',
        title: 'ไร่นาอุดมสมบูรณ์ประจำสัปดาห์',
        descFn: (t) => `เก็บเกี่ยวพืชผลและสมุนไพร ${t.toLocaleString('en')} รอบ`,
        targetFn: (l) => 28 + l * 7,
        expMul: 0.95,
        gemMul: 0.95,
        esBase: 1,
        tickets: 2,
      },
    ],
    [
      {
        kind: 'slay',
        icon: '⚔️',
        title: 'กวาดล้างกองทัพอสูรประจำสัปดาห์',
        descFn: (t) => `กำจัดสมุนอสูรบนหมู่เกาะ ${t.toLocaleString('en')} ตัว`,
        targetFn: (l) => 50 + l * 15 + Math.floor(l * l * 0.6),
        expMul: 1.05,
        gemMul: 1.0,
        esBase: 2,
        tickets: 3,
      },
    ],
    [
      {
        kind: 'boss',
        icon: '🐉',
        title: 'ปราบจ้าวอสูรประจำสัปดาห์',
        descFn: (t) => `ร่วมรุมปราบบอสเกาะอสูร ${t} ครั้ง`,
        targetFn: (l) => 4 + Math.floor(l / 4),
        expMul: 1.2,
        gemMul: 1.15,
        esBase: 3,
        tickets: 3,
      },
    ],
    [
      {
        kind: 'tower',
        icon: '🏝️',
        title: 'พิชิตเกาะนิรันดร์ประจำสัปดาห์',
        descFn: (t) => `พิชิตด่านบนเกาะนิรันดร์ ${t} ด่าน`,
        targetFn: (l) => 3 + Math.floor(l / 4),
        expMul: 1.2,
        gemMul: 1.15,
        esBase: 3,
        tickets: 3,
      },
    ],
    [
      {
        kind: 'exp',
        icon: '🧘',
        title: 'ฝึกฝนตบะศิษย์ประจำสัปดาห์',
        descFn: (t) => `พาศิษย์เพิ่มเลเวล ${t} ครั้ง`,
        targetFn: (l) => 8 + l * 2,
        expMul: 1.0,
        gemMul: 0.95,
        esBase: 2,
        tickets: 2,
      },
      {
        kind: 'build',
        icon: '🏛️',
        title: 'พัฒนาสิ่งปลูกสร้างประจำสัปดาห์',
        descFn: (t) => `ก่อสร้างหรืออัปเกรดอาคาร ${t} ครั้ง`,
        targetFn: (l) => 3 + Math.floor(l / 4),
        expMul: 1.05,
        gemMul: 1.05,
        esBase: 2,
        tickets: 2,
      },
    ],
  ];

  return weeklySlots.map((pool, slot) => {
    const pick = pool[(seed + slot * 5) % pool.length] ?? pool[0];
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
      rewardExp: Math.max(180, Math.round((baseExp * pick.expMul) / 10) * 10),
      rewardGems: Math.max(120, Math.round((baseGems * pick.gemMul) / 10) * 10),
      rewardEs: pick.esBase + Math.floor(lv / 3),
      rewardTickets: pick.tickets,
      claimed: false,
      difficultyLabel: `Lv.${lv} ${diffMeta.label}`,
    };
  });
}

export function rollMonthlyQuests(sectLv: number, monthKey: string): SectDailyQuestEntry[] {
  const lv = Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(sectLv)));
  const seed = hashDayKey(`m_${monthKey}`);
  const diffMeta = getDailyDifficultyMeta(lv);
  const baseExp = Math.round((950 + lv * 700 + lv * lv * 75) / 10) * 10;
  const baseGems = Math.round((620 + lv * 450 + lv * lv * 32) / 10) * 10;

  type PeriodDef = {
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

  const monthlySlots: PeriodDef[][] = [
    [
      {
        kind: 'gather',
        icon: '🪵',
        title: 'คลังเสบียงมหึมาประจำเดือน',
        descFn: (t) => `เก็บเกี่ยวทรัพยากรเข้าคลัง ${t.toLocaleString('en')} รอบ`,
        targetFn: (l) => 150 + l * 32 + Math.floor(l * l * 1.1),
        expMul: 0.9,
        gemMul: 0.9,
        esBase: 3,
        tickets: 5,
      },
      {
        kind: 'farm',
        icon: '🌾',
        title: 'เกษตรทิพย์ประจำเดือน',
        descFn: (t) => `เก็บเกี่ยวพืชผลและสมุนไพร ${t.toLocaleString('en')} รอบ`,
        targetFn: (l) => 95 + l * 22,
        expMul: 0.95,
        gemMul: 0.95,
        esBase: 3,
        tickets: 5,
      },
    ],
    [
      {
        kind: 'slay',
        icon: '⚔️',
        title: 'มหาปราบสมุนอสูรประจำเดือน',
        descFn: (t) => `กำจัดสมุนอสูรบนหมู่เกาะ ${t.toLocaleString('en')} ตัว`,
        targetFn: (l) => 180 + l * 48 + Math.floor(l * l * 1.4),
        expMul: 1.05,
        gemMul: 1.0,
        esBase: 5,
        tickets: 7,
      },
    ],
    [
      {
        kind: 'boss',
        icon: '🐉',
        title: 'ราชันย์ปราบจ้าวอสูรประจำเดือน',
        descFn: (t) => `ร่วมรุมปราบบอสเกาะอสูร ${t} ครั้ง`,
        targetFn: (l) => 12 + Math.floor(l * 0.8),
        expMul: 1.2,
        gemMul: 1.15,
        esBase: 7,
        tickets: 8,
      },
    ],
    [
      {
        kind: 'tower',
        icon: '🏝️',
        title: 'ผู้พิชิตเกาะนิรันดร์ประจำเดือน',
        descFn: (t) => `พิชิตด่านบนเกาะนิรันดร์ ${t} ด่าน`,
        targetFn: (l) => 10 + Math.floor(l * 0.7),
        expMul: 1.2,
        gemMul: 1.15,
        esBase: 7,
        tickets: 8,
      },
    ],
    [
      {
        kind: 'exp',
        icon: '🧘',
        title: 'บ่มเพาะศิษย์เอกประจำเดือน',
        descFn: (t) => `พาศิษย์เพิ่มเลเวล ${t.toLocaleString('en')} ครั้ง`,
        targetFn: (l) => 28 + l * 6,
        expMul: 1.0,
        gemMul: 0.95,
        esBase: 5,
        tickets: 7,
      },
      {
        kind: 'pill',
        icon: '💊',
        title: 'มหาโอสถทะลวงขั้นประจำเดือน',
        descFn: (t) => `ทะลวงขั้นศิษย์ด้วยโอสถ ${t} ครั้ง`,
        targetFn: (l) => 5 + Math.floor(l / 2),
        expMul: 1.1,
        gemMul: 1.0,
        esBase: 5,
        tickets: 7,
      },
    ],
  ];

  return monthlySlots.map((pool, slot) => {
    const pick = pool[(seed + slot * 3) % pool.length] ?? pool[0];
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
      rewardExp: Math.max(500, Math.round((baseExp * pick.expMul) / 10) * 10),
      rewardGems: Math.max(350, Math.round((baseGems * pick.gemMul) / 10) * 10),
      rewardEs: pick.esBase + Math.floor(lv / 2),
      rewardTickets: pick.tickets,
      claimed: false,
      difficultyLabel: `Lv.${lv} ${diffMeta.label}`,
    };
  });
}

export function ensureDailyState(raw: SectDailyState | undefined, sectLv: number): SectDailyState {
  const today = getLocalDayKey();
  if (raw && raw.dayKey === today && Array.isArray(raw.quests) && raw.quests.length === 5) {
    return {
      dayKey: today,
      dailyLv: Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(raw.dailyLv || sectLv))),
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
  const lv = Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(sectLv)));
  return {
    dayKey: today,
    dailyLv: lv,
    quests: rollDailyQuests(lv, today),
    bonusClaimed: false,
  };
}

export function ensureWeeklyState(
  raw: SectPeriodQuestState | undefined,
  sectLv: number
): SectPeriodQuestState {
  const weekKey = getLocalWeekKey();
  if (raw && raw.periodKey === weekKey && Array.isArray(raw.quests) && raw.quests.length === 5) {
    return {
      periodKey: weekKey,
      questLv: Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(raw.questLv || sectLv))),
      quests: raw.quests.map((q) => ({
        ...q,
        cur: Math.max(0, Math.min(q.target || 1, q.cur || 0)),
        claimed: Boolean(q.claimed),
      })),
      bonusClaimed: Boolean(raw.bonusClaimed),
    };
  }
  const lv = Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(sectLv)));
  return {
    periodKey: weekKey,
    questLv: lv,
    quests: rollWeeklyQuests(lv, weekKey),
    bonusClaimed: false,
  };
}

export function ensureMonthlyState(
  raw: SectPeriodQuestState | undefined,
  sectLv: number
): SectPeriodQuestState {
  const monthKey = getLocalMonthKey();
  if (raw && raw.periodKey === monthKey && Array.isArray(raw.quests) && raw.quests.length === 5) {
    return {
      periodKey: monthKey,
      questLv: Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(raw.questLv || sectLv))),
      quests: raw.quests.map((q) => ({
        ...q,
        cur: Math.max(0, Math.min(q.target || 1, q.cur || 0)),
        claimed: Boolean(q.claimed),
      })),
      bonusClaimed: Boolean(raw.bonusClaimed),
    };
  }
  const lv = Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(sectLv)));
  return {
    periodKey: monthKey,
    questLv: lv,
    quests: rollMonthlyQuests(lv, monthKey),
    bonusClaimed: false,
  };
}

export function rollSectCommission(
  slot: number,
  sectLv: number,
  seq: number,
  prevKind?: SectMissionEntry['kind']
): SectMissionEntry {
  const lv = Math.max(1, Math.floor(sectLv));
  const scaleExp = Math.round((85 + lv * 70 + lv * lv * 10) / 5) * 5;
  const scaleGems = Math.round((55 + lv * 48 + lv * lv * 3.5) / 5) * 5;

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
    // Slot 0: Sect Economy & Villager/Disciple Work
    [
      {
        kind: 'gather',
        icon: '🪵',
        title: 'จัดหาทรัพยากรเข้าคลัง',
        descFn: (t) => `เก็บเกี่ยวทรัพยากร (ไม้/หิน/ดิน/น้ำ) ${t} รอบ`,
        targetFn: (l) => 8 + Math.min(30, Math.floor(l * 1.25)),
        expMul: 0.9,
        gemMul: 0.9,
        esBase: 0,
      },
      {
        kind: 'farm',
        icon: '🌾',
        title: 'บำรุงแปลงสมุนไพร & ข้าวทิพย์',
        descFn: (t) => `ดูแลและเก็บเกี่ยวพืชผล ${t} รอบ`,
        targetFn: (l) => 5 + Math.min(20, Math.floor(l * 0.9)),
        expMul: 0.95,
        gemMul: 1.0,
        esBase: 0,
      },
      {
        kind: 'build',
        icon: '🔨',
        title: 'บูรณะและอัปเกรดสำนัก',
        descFn: (t) => `ช่วยก่อสร้างหรืออัปเกรดอาคาร ${t} ครั้ง`,
        targetFn: (l) => (l >= 8 ? 2 : 1),
        expMul: 1.15,
        gemMul: 1.1,
        esBase: 1,
      },
    ],
    // Slot 1: Monster Islands Combat
    [
      {
        kind: 'slay',
        icon: '⚔️',
        title: 'ปราบสมุนอสูรบนเกาะ',
        descFn: (t) => `กำจัดสมุนอสูรบนหมู่เกาะ ${t} ตัว`,
        targetFn: (l) => 6 + Math.min(34, Math.floor(l * 1.4)),
        expMul: 1.05,
        gemMul: 1.0,
        esBase: 1,
      },
      {
        kind: 'boss',
        icon: '🐉',
        title: 'ล่าจ้าวอสูรประจำเกาะ',
        descFn: (t) => `ร่วมรุมปราบบอสเกาะอสูร ${t} ครั้ง`,
        targetFn: (l) => (l >= 10 ? 2 : 1),
        expMul: 1.28,
        gemMul: 1.2,
        esBase: 2,
      },
    ],
    // Slot 2: Cultivation & Eternal Island
    [
      {
        kind: 'tower',
        icon: '🏝️',
        title: 'ประลองลานเกาะนิรันดร์',
        descFn: (t) => `พิชิตด่านบนเกาะนิรันดร์ ${t} ด่าน`,
        targetFn: (l) => (l >= 9 ? 2 : 1),
        expMul: 1.25,
        gemMul: 1.15,
        esBase: 2,
      },
      {
        kind: 'pill',
        icon: '💊',
        title: 'ทะลวงขั้นบำเพ็ญเพียร',
        descFn: (t) => `ทะลวงขั้นศิษย์ด้วยโอสถ ${t} ครั้ง`,
        targetFn: (l) => (l >= 12 ? 2 : 1),
        expMul: 1.05,
        gemMul: 0.9,
        esBase: 1,
      },
      {
        kind: 'exp',
        icon: '🧘',
        title: 'บ่มเพาะตบะศิษย์',
        descFn: (t) => `พาศิษย์เพิ่มเลเวลหรือฝึกตบะ ${t} ครั้ง`,
        targetFn: (l) => 2 + Math.min(8, Math.floor(l / 3)),
        expMul: 1.0,
        gemMul: 0.95,
        esBase: 1,
      },
    ],
  ];

  const pool = slotPools[slot % slotPools.length];
  const filtered = pool.length > 1 && prevKind ? pool.filter((p) => p.kind !== prevKind) : pool;
  const pick = filtered[(seq + slot) % filtered.length] ?? pool[0];
  const target = pick.targetFn(lv);
  const rewardExp = Math.max(55, Math.round((scaleExp * pick.expMul) / 5) * 5);
  const rewardGems = Math.max(40, Math.round((scaleGems * pick.gemMul) / 5) * 5);
  const rewardEs = pick.esBase > 0 ? pick.esBase + Math.floor(lv / 5) : 0;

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
  backfill?: { bossKills: number; buildSum: number; towerClears: number }
): SectLevelState {
  const baseLv = Math.max(1, Math.min(SECT_MAX_LEVEL, Math.floor(raw?.lv ?? 1)));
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
  for (let slot = 0; slot < 3; slot++) {
    const found = existingComms.find((c) => c && c.slot === slot);
    if (found && found.target > 0) {
      commissions.push({
        ...found,
        cur: Math.max(0, Math.min(found.target, found.cur || 0)),
      });
    } else {
      commissions.push(rollSectCommission(slot, baseLv, completedCommissions + slot + 1));
    }
  }

  const daily = ensureDailyState(raw?.daily, baseLv);
  const weekly = ensureWeeklyState(raw?.weekly, baseLv);
  const monthly = ensureMonthlyState(raw?.monthly, baseLv);

  return {
    lv: baseLv,
    exp: Math.max(0, raw?.exp ?? 0),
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
