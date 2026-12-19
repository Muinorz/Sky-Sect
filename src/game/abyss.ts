import type {
  AbyssMonsterKind,
  AbyssPhaseId,
  AbyssRelicId,
  AbyssSaveState,
} from '../types/game';
import { getEternalEnemyCp } from './tower';

/** Isolated world position for the Grand Eclipse Isle (zero overlap with Sect, Arena, or Raid Archipelago). */
export const ABYSS_ISLE_POS: readonly [number, number, number] = [120, 0.8, 40];
export const ABYSS_ISLE_SURFACE_Y = ABYSS_ISLE_POS[1] + 0.14;
export const ABYSS_PLAYABLE_RADIUS = 15.6;
export const ABYSS_ALTAR_RADIUS = 0;
export const ABYSS_OBELISK_RADIUS = 1.56;
export const ABYSS_GATE_PILLAR_RADIUS = 0.86;
export const ABYSS_CHEST_RADIUS = 0.66;
export const ABYSS_MAX_SQUAD = 6;
export const ABYSS_OBELISK_COUNT = 3;
export const ABYSS_MAX_MOBS = 10;

const ABYSS_GATE_ANGLES = [
  Math.PI / 4,
  (3 * Math.PI) / 4,
  (-3 * Math.PI) / 4,
  -Math.PI / 4,
] as const;

/** Local-space positions of the 8 Dragon-Fang gate pillars along the outer rim. */
export const ABYSS_GATE_PILLARS: readonly { x: number; z: number; r: number }[] =
  ABYSS_GATE_ANGLES.flatMap((ang) =>
    [-1, 1].map((side) => ({
      x: Math.cos(ang) * 15.2 + side * 1.48 * Math.sin(ang),
      z: Math.sin(ang) * 15.2 - side * 1.48 * Math.cos(ang),
      r: ABYSS_GATE_PILLAR_RADIUS,
    }))
  );

export type AbyssMobGrade = 'weak' | 'normal' | 'fierce' | 'brutal';

export interface AbyssPhaseDef {
  id: AbyssPhaseId;
  name: string;
  shortName: string;
  icon: string;
  durationSec: number;
  hpMul: number;
  atkMul: number;
  lootMul: number;
  expMul: number;
  shardMul: number;
  accentHex: number;
  accentCss: string;
  desc: string;
}

export const ABYSS_PHASES: readonly AbyssPhaseDef[] = [
  {
    id: 'dim',
    name: 'แสงสลัว',
    shortName: 'สลัว',
    icon: '🌒',
    durationSec: 52,
    hpMul: 1.0,
    atkMul: 1.0,
    lootMul: 1.0,
    expMul: 1.0,
    shardMul: 1.0,
    accentHex: 0x38d9c0,
    accentCss: '#38d9c0',
    desc: 'หมอกคราสสงบ เหมาะสำรวจ จุดเสาผนึก และตั้งหลักฟาร์ม',
  },
  {
    id: 'blood',
    name: 'คราสโลหิต',
    shortName: 'โลหิต',
    icon: '🩸',
    durationSec: 56,
    hpMul: 1.35,
    atkMul: 1.28,
    lootMul: 1.6,
    expMul: 1.5,
    shardMul: 1.5,
    accentHex: 0xf43f5e,
    accentCss: '#fb7185',
    desc: 'อสูรดุร้ายขึ้นมาก (+35% HP / +28% ATK) แต่ดรอปและ EXP พุ่งสูง',
  },
  {
    id: 'void',
    name: 'ดับสูญบรรพกาล',
    shortName: 'ดับสูญ',
    icon: '🌑',
    durationSec: 46,
    hpMul: 1.72,
    atkMul: 1.55,
    lootMul: 2.25,
    expMul: 2.0,
    shardMul: 2.2,
    accentHex: 0xc084fc,
    accentCss: '#c084fc',
    desc: 'ห้วงมิติเปิดออก เรียกหีบผนึกลึกลับ และเพิ่มผลึกคราส ×2.2 + โอกาสอาวุธเซียน',
  },
] as const;

export function getAbyssPhaseDef(id: AbyssPhaseId): AbyssPhaseDef {
  return ABYSS_PHASES.find((p) => p.id === id) ?? ABYSS_PHASES[0];
}

export interface AbyssMonsterDef {
  kind: AbyssMonsterKind;
  name: string;
  title: string;
  icon: string;
  isBoss: boolean;
  hpWeight: number;
  atkWeight: number;
  defWeight: number;
  moveSpeed: number;
  atkRange: number;
  atkCd: number;
  baseScale: number;
  shardDrop: [number, number];
  trait: string;
  accentHex: number;
}

export const ABYSS_MONSTERS: Record<AbyssMonsterKind, AbyssMonsterDef> = {
  eclipse_hound: {
    kind: 'eclipse_hound',
    name: 'หมาป่าเงาคราส',
    title: 'นักล่าแห่งเถ้าถ่าน',
    icon: '🐺',
    isBoss: false,
    hpWeight: 0.78,
    atkWeight: 1.02,
    defWeight: 0.72,
    moveSpeed: 1.78,
    atkRange: 1.05,
    atkCd: 1.18,
    baseScale: 0.56,
    shardDrop: [1, 2],
    trait: 'ว่องไว พุ่งกัดเป็นฝูงตามขอบหน้าผา',
    accentHex: 0xf97316,
  },
  runic_sentinel: {
    kind: 'runic_sentinel',
    name: 'หุ่นศิลาอักษรต้องห้าม',
    title: 'ผู้พิทักษ์แท่นโบราณ',
    icon: '🗿',
    isBoss: false,
    hpWeight: 1.48,
    atkWeight: 0.96,
    defWeight: 1.45,
    moveSpeed: 1.08,
    atkRange: 1.32,
    atkCd: 1.72,
    baseScale: 0.5,
    shardDrop: [2, 3],
    trait: 'กางโล่ศิลาหมุนรอบตัว ลดดาเมจที่ได้รับ 45%',
    accentHex: 0x38bdf8,
  },
  lantern_wraith: {
    kind: 'lantern_wraith',
    name: 'ภูตตะเกียงวิญญาณ',
    title: 'ผู้ชักนำเงาต้องสาป',
    icon: '🏮',
    isBoss: false,
    hpWeight: 0.92,
    atkWeight: 1.18,
    defWeight: 0.86,
    moveSpeed: 1.28,
    atkRange: 3.15,
    atkCd: 1.85,
    baseScale: 0.48,
    shardDrop: [2, 3],
    trait: 'ยิงลูกไฟวิญญาณระยะไกล และฟื้นฟูอสูรใกล้เคียง',
    accentHex: 0x2dd4bf,
  },
  ember_wyvern: {
    kind: 'ember_wyvern',
    name: 'วิหคเพลิงทมิฬ',
    title: 'เจ้าเวหาเหนือเหวคราส',
    icon: '🦅',
    isBoss: false,
    hpWeight: 1.24,
    atkWeight: 1.34,
    defWeight: 1.04,
    moveSpeed: 1.58,
    atkRange: 1.65,
    atkCd: 1.5,
    baseScale: 0.52,
    shardDrop: [2, 4],
    trait: 'โฉบโจมตีรุนแรง มีโอกาสติดคริติคอลเพลิง',
    accentHex: 0xef4444,
  },
  eclipse_sovereign: {
    kind: 'eclipse_sovereign',
    name: 'จ้าวสุริยคราสบรรพกาล',
    title: 'จักรพรรดิเงาผู้ถูกผนึก',
    icon: '👑',
    isBoss: true,
    hpWeight: 6.4,
    atkWeight: 1.95,
    defWeight: 1.72,
    moveSpeed: 1.32,
    atkRange: 2.25,
    atkCd: 1.85,
    baseScale: 0.82,
    shardDrop: [8, 14],
    trait: 'ปลดปล่อยคลื่นคราสวงกว้าง และกางม่านผนึกทุกช่วงเวลา',
    accentHex: 0xfbbf24,
  },
};

export const ABYSS_MOB_POOL: readonly AbyssMonsterKind[] = [
  'eclipse_hound',
  'runic_sentinel',
  'lantern_wraith',
  'ember_wyvern',
];

export interface AbyssGradeMeta {
  grade: AbyssMobGrade;
  label: string;
  hpMul: number;
  atkMul: number;
  defMul: number;
  scaleMul: number;
  rewardMul: number;
  isElite: boolean;
}

export const ABYSS_GRADES: Record<AbyssMobGrade, AbyssGradeMeta> = {
  weak: {
    grade: 'weak',
    label: 'อ่อนแอ',
    hpMul: 0.72,
    atkMul: 0.78,
    defMul: 0.75,
    scaleMul: 0.9,
    rewardMul: 0.8,
    isElite: false,
  },
  normal: {
    grade: 'normal',
    label: 'ทั่วไป',
    hpMul: 1.0,
    atkMul: 1.0,
    defMul: 1.0,
    scaleMul: 1.0,
    rewardMul: 1.0,
    isElite: false,
  },
  fierce: {
    grade: 'fierce',
    label: 'ดุร้าย',
    hpMul: 1.52,
    atkMul: 1.28,
    defMul: 1.22,
    scaleMul: 1.1,
    rewardMul: 1.55,
    isElite: true,
  },
  brutal: {
    grade: 'brutal',
    label: 'คลั่ง',
    hpMul: 2.25,
    atkMul: 1.58,
    defMul: 1.45,
    scaleMul: 1.2,
    rewardMul: 2.4,
    isElite: true,
  },
};

export function rollAbyssMobGrade(depth: number, phase: AbyssPhaseId): AbyssMobGrade {
  const r = Math.random();
  const phaseBoost = phase === 'void' ? 0.14 : phase === 'blood' ? 0.08 : 0;
  const depthBoost = Math.min(0.16, (depth - 1) * 0.015);
  const brutalChance = 0.08 + phaseBoost * 0.55 + depthBoost * 0.5;
  const fierceChance = 0.22 + phaseBoost * 0.45 + depthBoost * 0.5;
  const weakChance = Math.max(0.12, 0.28 - depthBoost * 0.4);
  if (r < brutalChance) return 'brutal';
  if (r < brutalChance + fierceChance) return 'fierce';
  if (r < brutalChance + fierceChance + weakChance) return 'weak';
  return 'normal';
}

/** Local-space positions of the 3 interactive Eclipse Obelisks around the central altar. */
export const ABYSS_OBELISK_LOCAL: readonly { id: number; name: string; x: number; z: number }[] = [
  { id: 0, name: 'เสาผนึกบูรพา', x: Math.cos(-Math.PI / 6) * 10.6, z: Math.sin(-Math.PI / 6) * 10.6 },
  { id: 1, name: 'เสาผนึกประจิม', x: Math.cos((-5 * Math.PI) / 6) * 10.6, z: Math.sin((-5 * Math.PI) / 6) * 10.6 },
  { id: 2, name: 'เสาผนึกทักษิณ', x: 0, z: 10.6 },
];

/** Local-space alcove slots where mysterious Abyssal Rift Chests can materialize. */
export const ABYSS_CHEST_SLOTS: readonly [number, number][] = [
  [Math.cos(-Math.PI / 2) * 12.6, Math.sin(-Math.PI / 2) * 12.6],
  [Math.cos(Math.PI / 6) * 12.8, Math.sin(Math.PI / 6) * 12.8],
  [Math.cos((5 * Math.PI) / 6) * 12.8, Math.sin((5 * Math.PI) / 6) * 12.8],
  [Math.cos(-Math.PI / 3) * 13.4, Math.sin(-Math.PI / 3) * 13.4],
  [Math.cos((-2 * Math.PI) / 3) * 13.4, Math.sin((-2 * Math.PI) / 3) * 13.4],
  [0, 5.4], // central triumph spot for Sovereign bonus chest
];

export interface AbyssRelicDef {
  id: AbyssRelicId;
  name: string;
  icon: string;
  scope: string;
  perLvPct: number;
  baseCost: number;
  costStep: number;
  costGrowth: number;
  formatBonus: (lv: number) => string;
}

export const ABYSS_RELICS: readonly AbyssRelicDef[] = [
  {
    id: 'eclipse_blade',
    name: 'คมดาบสุริยคราส',
    icon: '⚔️',
    scope: 'ทั้งสำนัก',
    perLvPct: 6,
    baseCost: 8,
    costStep: 5,
    costGrowth: 1.12,
    formatBonus: (lv) => `ATK & ปราณ +${lv * 6}%`,
  },
  {
    id: 'obsidian_aegis',
    name: 'เกราะศิลาทมิฬ',
    icon: '🛡️',
    scope: 'ทั้งสำนัก',
    perLvPct: 7,
    baseCost: 8,
    costStep: 5,
    costGrowth: 1.12,
    formatBonus: (lv) => `HP & DEF +${lv * 7}%`,
  },
  {
    id: 'crimson_edge',
    name: 'เนตรคราสสังหาร',
    icon: '👁️',
    scope: 'เกาะสุริยคราส',
    perLvPct: 8,
    baseCost: 10,
    costStep: 6,
    costGrowth: 1.13,
    formatBonus: (lv) => `คริ +${Math.min(50, lv * 2.5).toFixed(lv % 2 ? 1 : 0)}% · ดาเมจคริ +${lv * 8}%`,
  },
  {
    id: 'void_harvest',
    name: 'รอยแยกโภคทรัพย์',
    icon: '🪙',
    scope: 'เกาะสุริยคราส',
    perLvPct: 12,
    baseCost: 9,
    costStep: 5,
    costGrowth: 1.11,
    formatBonus: (lv) => `เหรียญ & แก่นอสูร +${lv * 12}%`,
  },
  {
    id: 'shard_resonance',
    name: 'ก้องกังวานผลึก',
    icon: '💎',
    scope: 'เกาะสุริยคราส',
    perLvPct: 14,
    baseCost: 12,
    costStep: 7,
    costGrowth: 1.13,
    formatBonus: (lv) => `ผลึกคราส +${lv * 14}%`,
  },
  {
    id: 'ancient_wisdom',
    name: 'ปัญญาบรรพกาล',
    icon: '✨',
    scope: 'เกาะสุริยคราส',
    perLvPct: 12,
    baseCost: 9,
    costStep: 5,
    costGrowth: 1.11,
    formatBonus: (lv) => `EXP +${lv * 12}%`,
  },
] as const;

export function getAbyssRelicCost(id: AbyssRelicId, currentLv: number): number {
  const def = ABYSS_RELICS.find((r) => r.id === id) ?? ABYSS_RELICS[0];
  const lv = Math.max(0, Math.floor(currentLv));
  return Math.max(1, Math.round((def.baseCost + lv * def.costStep) * Math.pow(def.costGrowth, Math.min(24, lv))));
}

export type AbyssExchangeId =
  | 'spirit_essence'
  | 'star_stones'
  | 'relic_gear'
  | 'luck_tokens'
  | 'lineage_scroll';

export interface AbyssExchangeDef {
  id: AbyssExchangeId;
  name: string;
  icon: string;
  cost: number;
  desc: (depth: number) => string;
}

export function getAbyssExchangeEssenceGain(depth: number): number {
  const d = Math.max(1, Math.floor(depth || 1));
  return Math.max(2, Math.round(2 + (d - 1) * 0.9));
}

export const ABYSS_EXCHANGES: readonly AbyssExchangeDef[] = [
  {
    id: 'spirit_essence',
    name: 'หีบแก่นอสูรคราส',
    icon: '🔮',
    cost: 16,
    desc: (d) => `รับ +${getAbyssExchangeEssenceGain(d).toLocaleString('en')} แก่นอสูร`,
  },
  {
    id: 'star_stones',
    name: 'ศิลาดาราตกค้าง',
    icon: '⭐',
    cost: 36,
    desc: () => 'รับ +1 ศิลาดารา (ใช้อัปดาวอาวุธ/เกราะ)',
  },
  {
    id: 'luck_tokens',
    name: 'ยันต์เสริมดวงตีบวก',
    icon: '🧿',
    cost: 26,
    desc: () => 'รับ +1 ยันต์เสริมดวง (เพิ่มโอกาสตีบวก)',
  },
  {
    id: 'relic_gear',
    name: 'หีบศัสตราลึกลับ',
    icon: '🗡️',
    cost: 42,
    desc: () => 'สุ่มอาวุธ/เกราะระดับสูง (โอกาสระดับเซียน 26%)',
  },
  {
    id: 'lineage_scroll',
    name: 'ยันต์เปลี่ยนสาย',
    icon: '📜',
    cost: 90,
    desc: () => 'รับ +1 ยันต์เปลี่ยนสายพลัง',
  },
] as const;

export function defaultAbyssState(): AbyssSaveState {
  return {
    depth: 1,
    maxDepth: 1,
    autoDepth: true,
    autoPlay: true,
    autoRelic: false,
    shards: 0,
    totalShards: 0,
    bossKills: 0,
    mobKills: 0,
    chestsOpened: 0,
    sealsLit: 0,
    relics: {
      eclipse_blade: 0,
      obsidian_aegis: 0,
      crimson_edge: 0,
      void_harvest: 0,
      shard_resonance: 0,
      ancient_wisdom: 0,
    },
    squadIndices: [],
    preferredSquadIndices: [],
    bestiary: {},
  };
}

export function normalizeAbyssState(raw?: Partial<AbyssSaveState> | null): AbyssSaveState {
  const base = defaultAbyssState();
  if (!raw) return base;
  const maxDepth = Math.max(1, Math.floor(Number(raw.maxDepth) || 1));
  const depth = Math.max(1, Math.min(maxDepth, Math.floor(Number(raw.depth) || 1)));
  const relics: Record<AbyssRelicId, number> = { ...base.relics };
  if (raw.relics && typeof raw.relics === 'object') {
    for (const def of ABYSS_RELICS) {
      relics[def.id] = Math.max(0, Math.floor(Number(raw.relics[def.id]) || 0));
    }
  }
  const bestiary: Partial<Record<AbyssMonsterKind, number>> = {};
  if (raw.bestiary && typeof raw.bestiary === 'object') {
    for (const k of Object.keys(ABYSS_MONSTERS) as AbyssMonsterKind[]) {
      const n = Math.max(0, Math.floor(Number(raw.bestiary[k]) || 0));
      if (n > 0) bestiary[k] = n;
    }
  }
  const squadIndices = Array.isArray(raw.squadIndices)
    ? Array.from(new Set(raw.squadIndices.filter((n) => Number.isInteger(n) && n >= 0))).slice(0, ABYSS_MAX_SQUAD)
    : [];
  const preferredSquadIndices = Array.isArray(raw.preferredSquadIndices)
    ? Array.from(new Set(raw.preferredSquadIndices.filter((n) => Number.isInteger(n) && n >= 0))).slice(
        0,
        ABYSS_MAX_SQUAD
      )
    : [...squadIndices];
  return {
    depth,
    maxDepth,
    autoDepth: raw.autoDepth !== false,
    autoPlay: raw.autoPlay !== false,
    autoRelic: Boolean(raw.autoRelic),
    shards: Math.max(0, Math.floor(Number(raw.shards) || 0)),
    totalShards: Math.max(0, Math.floor(Number(raw.totalShards) || 0)),
    bossKills: Math.max(0, Math.floor(Number(raw.bossKills) || 0)),
    mobKills: Math.max(0, Math.floor(Number(raw.mobKills) || 0)),
    chestsOpened: Math.max(0, Math.floor(Number(raw.chestsOpened) || 0)),
    sealsLit: Math.max(0, Math.floor(Number(raw.sealsLit) || 0)),
    relics,
    squadIndices,
    preferredSquadIndices,
    bestiary,
  };
}

export interface ComputedAbyssStats {
  lv: number;
  maxHp: number;
  atk: number;
  def: number;
  cp: number;
  exp: number;
  coins: number;
  essence: number;
  shardMin: number;
  shardMax: number;
}

export function computeAbyssEnemyStats(
  kind: AbyssMonsterKind,
  grade: AbyssMobGrade,
  depth: number,
  phase: AbyssPhaseId
): ComputedAbyssStats {
  const def = ABYSS_MONSTERS[kind];
  const gm = def.isBoss ? ABYSS_GRADES.normal : ABYSS_GRADES[grade];
  const ph = getAbyssPhaseDef(phase);
  const d = Math.max(1, Math.floor(depth));
  const hpScale = Math.pow(1.42, d - 1);
  const atkScale = Math.pow(1.29, d - 1);
  const defScale = Math.pow(1.25, d - 1);
  const rewScale = Math.pow(1.2, d - 1);

  const lv = Math.max(1, Math.round(8 + (d - 1) * 7 + (def.isBoss ? 6 : gm.isElite ? 3 : 0)));
  const maxHp = Math.max(25, Math.round(145 * def.hpWeight * gm.hpMul * ph.hpMul * hpScale));
  const atk = Math.max(4, Math.round(18 * def.atkWeight * gm.atkMul * ph.atkMul * atkScale));
  const defense = Math.max(2, Math.round(14 * def.defWeight * gm.defMul * defScale));
  const cp = getEternalEnemyCp({ maxHp, atk, def: defense });

  const bossRew = def.isBoss ? 6.0 : 1;
  const exp = Math.max(8, Math.round(24 * bossRew * gm.rewardMul * ph.expMul * rewScale));
  const coins = Math.max(3, Math.round(9 * bossRew * gm.rewardMul * ph.lootMul * rewScale));
  const essence = def.isBoss
    ? Math.max(2, Math.round((2.2 + (d - 1) * 1.1) * ph.lootMul))
    : gm.grade === 'brutal'
    ? Math.max(1, Math.round(0.9 * ph.lootMul * (1 + (d - 1) * 0.2)))
    : gm.grade === 'fierce'
    ? d >= 3 || ph.id !== 'dim'
      ? Math.max(1, Math.round(0.45 * ph.lootMul * (1 + (d - 1) * 0.18)))
      : 0
    : 0;
  const shardDepthMul = 1 + (d - 1) * 0.1;
  const shardMin = Math.max(1, Math.round(def.shardDrop[0] * gm.rewardMul * ph.shardMul * shardDepthMul));
  const shardMax = Math.max(shardMin, Math.round(def.shardDrop[1] * gm.rewardMul * ph.shardMul * shardDepthMul));

  return { lv, maxHp, atk, def: defense, cp, exp, coins, essence, shardMin, shardMax };
}

export function getAbyssGlobalStatBonus(abyss?: AbyssSaveState | null): {
  atkMul: number;
  hpMul: number;
  defMul: number;
  qiMul: number;
} {
  if (!abyss?.relics) {
    return { atkMul: 1, hpMul: 1, defMul: 1, qiMul: 1 };
  }
  const blade = Math.max(0, abyss.relics.eclipse_blade || 0);
  const aegis = Math.max(0, abyss.relics.obsidian_aegis || 0);
  return {
    atkMul: 1 + blade * 0.06,
    qiMul: 1 + blade * 0.06,
    hpMul: 1 + aegis * 0.07,
    defMul: 1 + aegis * 0.07,
  };
}

export interface AbyssHudSnapshot {
  depth: number;
  maxDepth: number;
  autoDepth: boolean;
  autoPlay: boolean;
  autoRelic: boolean;
  upgradeableRelics: number;
  shards: number;
  totalShards: number;
  phaseId: AbyssPhaseId;
  phaseName: string;
  phaseIcon: string;
  phaseAccent: string;
  phaseRemSec: number;
  phasePct: number;
  sealsLit: number;
  sealsTotal: number;
  obeliskLit: boolean[];
  bossAlive: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  bossCp: number;
  bossLv: number;
  bossCooldownSec: number;
  mobAlive: number;
  mobMax: number;
  activeChests: number;
  squadCount: number;
  squadMax: number;
  bossKills: number;
  mobKills: number;
  chestsOpened: number;
}
