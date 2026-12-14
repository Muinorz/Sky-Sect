import type { EndlessTowerState } from '../types/game';

export interface TowerEnemySpec {
  id: string;
  slotIdx: number;
  lv: number;
  name: string;
  icon: string;
  isBoss: boolean;
  isElite: boolean;
  maxHp: number;
  atk: number;
  def: number;
  atkInterval: number;
  color: string;
}

export interface TowerPartyMember {
  vsIdx: number;
  name: string;
  icon: string;
  color: string;
  ln: number;
  lv: number;
  tier: number;
  cp: number;
  maxHp: number;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  qi: number;
  mech: number;
  atkInterval: number;
  atkTimer: number;
  chargeCur: number;
  chargeMax: number;
  skCds: [number, number, number, number];
  shieldT: number;
  teamAtkBuffT: number;
  dmgDealt: number;
  healDone: number;
  takenDmg: number;
  ko: boolean;
}

export interface TowerEnemyRuntime extends TowerEnemySpec {
  hp: number;
  atkTimer: number;
  respawnT: number;
  lastCombatT?: number;
  regenFxT?: number;
}

export interface TowerCombatLogEntry {
  id: number;
  text: string;
  tone: 'hit' | 'crit' | 'skill' | 'heal' | 'enemy' | 'clear';
}

export interface TowerRunLoot {
  gems: number;
  es: number;
  exp: number;
  tickets?: number;
  weapons: string[];
}

export interface TowerRunState {
  phase: 'idle' | 'fighting';
  arenaLv: number;
  healTickAcc: number;
  party: TowerPartyMember[];
  enemies: TowerEnemyRuntime[];
  loot: TowerRunLoot;
  logs: TowerCombatLogEntry[];
}

export const TOWER_MAX_SQUAD = 5;

const MINION_NAMES = ['อสูรยามลาน', 'เงาปราณคลั่ง', 'หุ่นศิลาโบราณ', 'วิญญาณนักรบ', 'อสูรเกราะเหล็ก'];
const ELITE_NAMES = ['องครักษ์เกาะนิรันดร์', 'แม่ทัพเงาอสูร', 'อสูรศิลาเทวะ', 'ผู้คุมค่ายกล'];
const BOSS_NAMES = [
  'จ้าวอสูรเกาะนิรันดร์',
  'พญาวายุโลหิต',
  'ราชันศิลาเพลิง',
  'จักรพรรดิดาราทมิฬ',
  'จอมอสูรบรรพกาล',
];

export function defaultTowerState(): EndlessTowerState {
  return {
    bestFloor: 0,
    totalClears: 0,
    squadIndices: [],
    autoClimb: true,
    currentFloor: 1,
  };
}

export function getTowerSectBonus(bestMilestone: number): {
  bestFloor: number;
  statPct: number;
  lootPct: number;
  statMul: number;
  lootMul: number;
} {
  const best = Math.max(0, Math.floor(bestMilestone || 0));
  const statPct = Math.round(best * 1.5 * 10) / 10;
  const lootPct = Math.floor(best / 5) * 4;
  return {
    bestFloor: best,
    statPct,
    lootPct,
    statMul: 1 + statPct / 100,
    lootMul: 1 + lootPct / 100,
  };
}

export function createEternalEnemy(slotIdx: number, lvInput: number, seed: number): TowerEnemyRuntime {
  const lv = Math.max(1, Math.floor(lvInput || 1));
  const isBoss = slotIdx === 3 && seed % 3 === 0;
  const isElite = !isBoss && (slotIdx === 3 || (slotIdx === 2 && lv >= 3));

  const growth = (1 + (lv - 1) * 0.34) * Math.pow(1.045, Math.min(60, lv - 1));
  const atkGrowth = (1 + (lv - 1) * 0.22) * Math.pow(1.032, Math.min(60, lv - 1));
  const rankHpMul = isBoss ? 2.65 : isElite ? 1.52 : 1;
  const rankAtkMul = isBoss ? 1.42 : isElite ? 1.2 : 1;
  const maxHp = Math.max(45, Math.round(78 * growth * rankHpMul));
  const atk = Math.max(4, Math.round(5.8 * atkGrowth * rankAtkMul));
  const def = Math.max(1, Math.round((1.5 + lv * 0.9) * (isBoss ? 1.3 : isElite ? 1.15 : 1)));

  const name = isBoss
    ? BOSS_NAMES[seed % BOSS_NAMES.length]
    : isElite
    ? ELITE_NAMES[(seed + slotIdx) % ELITE_NAMES.length]
    : MINION_NAMES[(seed + slotIdx) % MINION_NAMES.length];

  return {
    id: `et_${slotIdx}_${seed}`,
    slotIdx,
    lv,
    name,
    icon: isBoss ? '🐉' : isElite ? '👹' : '👾',
    isBoss,
    isElite,
    maxHp,
    hp: maxHp,
    atk,
    def,
    atkInterval: isBoss ? 1.6 : isElite ? 1.72 : 1.9,
    atkTimer: 0.7 + slotIdx * 0.24,
    respawnT: 0,
    color: isBoss ? '#ff8a4c' : isElite ? '#ffaa62' : '#ff7666',
  };
}

export function getEternalEnemyRewards(e: TowerEnemySpec): {
  gems: number;
  es: number;
  exp: number;
} {
  const lv = Math.max(1, e.lv);
  if (e.isBoss) {
    return {
      gems: Math.round(14 + lv * 2.8),
      es: 1 + Math.floor(lv / 15),
      exp: Math.round(16 + lv * 3.8),
    };
  }
  if (e.isElite) {
    return {
      gems: Math.round(7 + lv * 1.6),
      es: lv % 4 === 0 ? 1 : 0,
      exp: Math.round(9 + lv * 2.2),
    };
  }
  return {
    gems: Math.round(4 + lv * 1.1),
    es: 0,
    exp: Math.round(5 + lv * 1.5),
  };
}
