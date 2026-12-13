import type { EndlessTowerBlessingId, EndlessTowerState } from '../types/game';

export interface TowerRealmMeta {
  name: string;
  icon: string;
  color: string;
}

export interface TowerAffixDef {
  id: 'balanced' | 'lightning' | 'stonewall' | 'frenzy' | 'vampiric' | 'gale';
  icon: string;
  name: string;
  desc: string;
  enemyAtkMul: number;
  enemyDefMul: number;
  enemySpdMul: number;
  playerSkillDmgMul: number;
  playerSpdMul: number;
  enemyLifestealPct: number;
}

export interface TowerBlessingDef {
  id: EndlessTowerBlessingId;
  icon: string;
  name: string;
  desc: string;
  maxStacks: number;
}

export interface TowerEnemySpec {
  id: string;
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

export interface TowerFloorRewards {
  gems: number;
  es: number;
  b: number;
  h: number;
  d: number;
  exp: number;
  sealedRarity: 2 | 3 | null;
}

export interface TowerFloorConfig {
  floor: number;
  isBoss: boolean;
  isGrandBoss: boolean;
  realm: TowerRealmMeta;
  affix: TowerAffixDef;
  recommendedCp: number;
  durationSec: number;
  enemies: TowerEnemySpec[];
  baseRewards: TowerFloorRewards;
  firstClearBonus: TowerFloorRewards;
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
}

export interface TowerCombatLogEntry {
  id: number;
  text: string;
  tone: 'hit' | 'crit' | 'skill' | 'heal' | 'enemy' | 'clear';
}

export interface TowerRunLoot {
  gems: number;
  es: number;
  b: number;
  h: number;
  d: number;
  exp: number;
  weapons: string[];
}

export interface TowerRunState {
  phase: 'idle' | 'fighting' | 'blessing' | 'summary';
  startFloor: number;
  currentFloor: number;
  floorElapsed: number;
  floorDuration: number;
  floorsClearedInRun: number;
  newRecordsInRun: number;
  healTickAcc: number;
  affix: TowerAffixDef;
  blessings: Record<EndlessTowerBlessingId, number>;
  blessingChoices: EndlessTowerBlessingId[];
  autoPickTimer: number;
  party: TowerPartyMember[];
  enemies: TowerEnemyRuntime[];
  loot: TowerRunLoot;
  logs: TowerCombatLogEntry[];
  endReason?: 'defeat' | 'timeout' | 'retreat';
}

export const TOWER_MAX_SQUAD = 5;

export const TOWER_REALMS: TowerRealmMeta[] = [
  { name: 'ลานเมฆาโบราณ', icon: '☁️', color: '#7ce2ff' },
  { name: 'แท่นวายุคลั่ง', icon: '🌪️', color: '#5be8a8' },
  { name: 'ลานเพลิงอสูร', icon: '🔥', color: '#ff8a4c' },
  { name: 'สังเวียนดาราทมิฬ', icon: '✨', color: '#c48eff' },
  { name: 'ลานบัลลังก์เซียน', icon: '👑', color: '#ffd354' },
  { name: 'สุญญตานิรันดร์', icon: '🌌', color: '#ff70c0' },
];

export const TOWER_AFFIXES: TowerAffixDef[] = [
  {
    id: 'balanced',
    icon: '⚖️',
    name: 'ปราณสมดุล',
    desc: 'ด่านปกติ ไม่มีกฎพิเศษรบกวน',
    enemyAtkMul: 1,
    enemyDefMul: 1,
    enemySpdMul: 1,
    playerSkillDmgMul: 1,
    playerSpdMul: 1,
    enemyLifestealPct: 0,
  },
  {
    id: 'lightning',
    icon: '⚡',
    name: 'กระแสอัสนี',
    desc: 'ศัตรูตีไว +16% แต่สกิลศิษย์แรงขึ้น +18%',
    enemyAtkMul: 1,
    enemyDefMul: 1,
    enemySpdMul: 1.16,
    playerSkillDmgMul: 1.18,
    playerSpdMul: 1,
    enemyLifestealPct: 0,
  },
  {
    id: 'stonewall',
    icon: '🪨',
    name: 'เกราะศิลา',
    desc: 'ศัตรูเกราะหนา +32% (DEF)',
    enemyAtkMul: 1,
    enemyDefMul: 1.32,
    enemySpdMul: 1,
    playerSkillDmgMul: 1,
    playerSpdMul: 1,
    enemyLifestealPct: 0,
  },
  {
    id: 'frenzy',
    icon: '🔥',
    name: 'เพลิงพิโรธ',
    desc: 'ศัตรูโจมตีแรงขึ้น +20%',
    enemyAtkMul: 1.2,
    enemyDefMul: 1,
    enemySpdMul: 1,
    playerSkillDmgMul: 1,
    playerSpdMul: 1,
    enemyLifestealPct: 0,
  },
  {
    id: 'vampiric',
    icon: '🩸',
    name: 'ไอโลหิต',
    desc: 'ศัตรูดูดเลือด 10% จากความเสียหายที่ทำได้',
    enemyAtkMul: 1.05,
    enemyDefMul: 1,
    enemySpdMul: 1,
    playerSkillDmgMul: 1,
    playerSpdMul: 1,
    enemyLifestealPct: 0.1,
  },
  {
    id: 'gale',
    icon: '💨',
    name: 'พายุคลั่ง',
    desc: 'ทุกฝ่ายบนลานประลองโจมตีเร็วขึ้น +15%',
    enemyAtkMul: 1,
    enemyDefMul: 1,
    enemySpdMul: 1.15,
    playerSkillDmgMul: 1,
    playerSpdMul: 1.15,
    enemyLifestealPct: 0,
  },
];

export const TOWER_BLESSINGS: Record<EndlessTowerBlessingId, TowerBlessingDef> = {
  fury: {
    id: 'fury',
    icon: '⚔️',
    name: 'คัมภีร์เพลิงรบ',
    desc: 'พลังโจมตีทั้งทีม +22% ต่อขั้น',
    maxStacks: 5,
  },
  aegis: {
    id: 'aegis',
    icon: '🛡️',
    name: 'โล่ปราณเทวะ',
    desc: 'ลดดาเมจที่ได้รับ +14% และเสริมเกราะเมื่อเริ่มด่าน',
    maxStacks: 4,
  },
  swift: {
    id: 'swift',
    icon: '⚡',
    name: 'ก้าวย่างสายฟ้า',
    desc: 'ความเร็วโจมตี +18% และลดคูลดาวน์สกิล +12%',
    maxStacks: 4,
  },
  crit: {
    id: 'crit',
    icon: '💥',
    name: 'เนตรจุดตาย',
    desc: 'โอกาสคริ +15% และดาเมจคริ +35%',
    maxStacks: 4,
  },
  vitality: {
    id: 'vitality',
    icon: '💚',
    name: 'น้ำพุทิพย์นิรันดร์',
    desc: 'ฟื้น HP ทันที +35% และฮีลต่อเนื่อง +2.5%/วิ',
    maxStacks: 4,
  },
  bossSlayer: {
    id: 'bossSlayer',
    icon: '🐉',
    name: 'ตราสังหารจ้าวอสูร',
    desc: 'โจมตีบอสและยอดอสูรแรงขึ้น +32%',
    maxStacks: 5,
  },
};

export const ALL_TOWER_BLESSING_IDS = Object.keys(TOWER_BLESSINGS) as EndlessTowerBlessingId[];

const MINION_NAMES = ['อสูรยามลาน', 'เงาปราณคลั่ง', 'หุ่นศิลาโบราณ', 'วิญญาณนักรบ', 'อสูรเกราะเหล็ก'];
const ELITE_NAMES = ['องครักษ์เกาะนิรันดร์', 'แม่ทัพเงาอสูร', 'อสูรศิลาเทวะ', 'ผู้คุมค่ายกล'];
const BOSS_NAMES = [
  'จ้าวอสูรลานนิรันดร์',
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
  };
}

export function getTowerSectBonus(bestFloor: number): {
  bestFloor: number;
  statPct: number;
  lootPct: number;
  statMul: number;
  lootMul: number;
} {
  const best = Math.max(0, Math.floor(bestFloor || 0));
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

export function getTowerCheckpoints(bestFloor: number): number[] {
  const maxStart = Math.max(1, bestFloor + 1);
  const pts: number[] = [1];
  for (let f = 6; f <= maxStart; f += 5) {
    pts.push(f);
  }
  if (!pts.includes(maxStart)) pts.push(maxStart);
  return pts;
}

export function getTowerFloorConfig(floorInput: number): TowerFloorConfig {
  const floor = Math.max(1, Math.floor(floorInput || 1));
  const isBoss = floor % 5 === 0;
  const isGrandBoss = floor % 10 === 0;
  const realmIdx = Math.min(TOWER_REALMS.length - 1, Math.floor((floor - 1) / 10));
  const realm = TOWER_REALMS[realmIdx];
  const affix =
    floor < 3
      ? TOWER_AFFIXES[0]
      : TOWER_AFFIXES[1 + ((floor * 7 + (isBoss ? 2 : 0)) % (TOWER_AFFIXES.length - 1))];

  const hpScale = Math.pow(1.22, floor - 1) * (1 + (floor - 1) * 0.12);
  const atkScale = Math.pow(1.165, floor - 1) * (1 + (floor - 1) * 0.08);
  const defBase = Math.round((2 + floor * 1.4) * Math.pow(1.06, Math.min(40, floor)) * affix.enemyDefMul);

  const enemies: TowerEnemySpec[] = [];
  if (isBoss) {
    const guardCount = floor >= 15 ? 3 : 2;
    for (let k = 0; k < guardCount; k++) {
      const isEl = k === 0 && floor >= 10;
      enemies.push({
        id: `t_${floor}_g_${k}`,
        name: isEl
          ? `${ELITE_NAMES[(floor + k) % ELITE_NAMES.length]}`
          : `${MINION_NAMES[(floor + k) % MINION_NAMES.length]}`,
        icon: isEl ? '👹' : '👾',
        isBoss: false,
        isElite: isEl,
        maxHp: Math.round(115 * hpScale * (isEl ? 1.55 : 1)),
        atk: Math.round(8.5 * atkScale * affix.enemyAtkMul * (isEl ? 1.25 : 1)),
        def: defBase,
        atkInterval: (isEl ? 1.65 : 1.85) / affix.enemySpdMul,
        color: isEl ? '#ff9b60' : '#ff7666',
      });
    }
    const bossTitle = BOSS_NAMES[(Math.floor(floor / 5) - 1) % BOSS_NAMES.length];
    enemies.push({
      id: `t_${floor}_boss`,
      name: isGrandBoss ? `👑 มหา${bossTitle} (ด่าน ${floor})` : `🐉 ${bossTitle} (ด่าน ${floor})`,
      icon: isGrandBoss ? '👑' : '🐉',
      isBoss: true,
      isElite: true,
      maxHp: Math.round((isGrandBoss ? 680 : 490) * hpScale),
      atk: Math.round((isGrandBoss ? 18.5 : 14.5) * atkScale * affix.enemyAtkMul),
      def: Math.round(defBase * 1.35),
      atkInterval: (isGrandBoss ? 1.45 : 1.6) / affix.enemySpdMul,
      color: isGrandBoss ? '#ffd254' : '#ff5640',
    });
  } else {
    const count = floor >= 8 ? 4 : 3;
    for (let k = 0; k < count; k++) {
      const isEl = floor >= 2 && k === count - 1;
      enemies.push({
        id: `t_${floor}_m_${k}`,
        name: isEl
          ? `${ELITE_NAMES[(floor + k) % ELITE_NAMES.length]}`
          : `${MINION_NAMES[(floor + k) % MINION_NAMES.length]}`,
        icon: isEl ? '👹' : '👾',
        isBoss: false,
        isElite: isEl,
        maxHp: Math.round(135 * hpScale * (isEl ? 1.45 : 1)),
        atk: Math.round(9 * atkScale * affix.enemyAtkMul * (isEl ? 1.2 : 1)),
        def: Math.round(defBase * (isEl ? 1.15 : 1)),
        atkInterval: (isEl ? 1.7 : 1.9) / affix.enemySpdMul,
        color: isEl ? '#ffaa62' : '#ff7666',
      });
    }
  }

  const recommendedCp = Math.round(
    220 * Math.pow(1.205, floor - 1) * (1 + (floor - 1) * 0.1) * (isGrandBoss ? 1.5 : isBoss ? 1.32 : 1)
  );

  const rewardPow = Math.pow(1.065, Math.min(45, floor - 1));
  const bossMul = isGrandBoss ? 2.8 : isBoss ? 2.2 : 1;
  const baseRewards: TowerFloorRewards = {
    gems: Math.round((24 + floor * 12) * rewardPow * bossMul),
    es: isBoss ? 2 + Math.floor(floor / 5) * 2 + (isGrandBoss ? 3 : 0) : floor % 2 === 0 ? 1 + Math.floor(floor / 15) : 0,
    b: Math.max(1, Math.round((1 + floor * 0.32) * (isBoss ? 2 : 1))),
    h: floor >= 3 ? Math.max(1, Math.round((floor * 0.22) * (isBoss ? 1.8 : 1))) : 0,
    d: floor >= 6 ? Math.max(1, Math.round(((floor - 4) * 0.16) * (isBoss ? 1.8 : 1))) : 0,
    exp: Math.round((18 + floor * 11) * (isBoss ? 2.1 : 1)),
    sealedRarity: null,
  };

  const firstClearBonus: TowerFloorRewards = {
    gems: Math.round(baseRewards.gems * 1.2 + 25 + floor * 10),
    es: isBoss ? 3 + Math.floor(floor / 5) * 2 : 1,
    b: Math.max(1, Math.round(baseRewards.b * 1.1)),
    h: floor >= 2 ? Math.max(1, Math.round(1 + floor * 0.2)) : 0,
    d: floor >= 5 ? Math.max(1, Math.round(1 + floor * 0.14)) : 0,
    exp: Math.round(baseRewards.exp * 0.8),
    sealedRarity: floor % 10 === 0 ? (floor >= 20 ? 3 : 2) : null,
  };

  return {
    floor,
    isBoss,
    isGrandBoss,
    realm,
    affix,
    recommendedCp,
    durationSec: isBoss ? 45 : 30,
    enemies,
    baseRewards,
    firstClearBonus,
  };
}

export function createEmptyBlessings(): Record<EndlessTowerBlessingId, number> {
  return {
    fury: 0,
    aegis: 0,
    swift: 0,
    crit: 0,
    vitality: 0,
    bossSlayer: 0,
  };
}

export function pickTowerBlessingChoices(
  current: Record<EndlessTowerBlessingId, number>
): EndlessTowerBlessingId[] {
  const available = ALL_TOWER_BLESSING_IDS.filter(
    (id) => (current[id] || 0) < TOWER_BLESSINGS[id].maxStacks
  );
  const pool = available.length >= 3 ? [...available] : [...ALL_TOWER_BLESSING_IDS];
  const picked: EndlessTowerBlessingId[] = [];
  while (picked.length < 3 && pool.length > 0) {
    const idx = (Math.random() * pool.length) | 0;
    picked.push(pool.splice(idx, 1)[0]);
  }
  return picked;
}
