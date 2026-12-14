import type { EndlessTowerState } from '../types/game';

export type MonsterGroupId = 'beast' | 'golem' | 'inferno' | 'wraith' | 'raptor' | 'wyrm';

export type MonsterAttackKind =
  | 'twin_claw'
  | 'pounce_bite'
  | 'earth_smash'
  | 'stone_bastion'
  | 'fire_cleave'
  | 'magma_nova'
  | 'shadow_bolt'
  | 'soul_siphon'
  | 'gale_wing'
  | 'tempest_dive'
  | 'tail_sweep'
  | 'dragon_breath';

export interface MonsterAttackSpec {
  kind: MonsterAttackKind;
  label: string;
  icon: string;
  windupSec: number;
  postDelaySec: number;
  dmgMul: number;
  hits: number;
  maxTargets: number;
  aoeRatio: number;
  range: number;
  isHeavy: boolean;
  lifestealPct?: number;
  selfShieldSec?: number;
  colorHex: number;
}

export interface MonsterGroupDef {
  id: MonsterGroupId;
  groupName: string;
  icon: string;
  color: string;
  colorHex: number;
  hpMul: number;
  atkMul: number;
  defMul: number;
  atkInterval: number;
  moveSpd: number;
  hoverY: number;
  minionNames: string[];
  eliteNames: string[];
  bossNames: string[];
  basicAtk: MonsterAttackSpec;
  heavyAtk: MonsterAttackSpec;
}

export interface MonsterPendingAttack {
  spec: MonsterAttackSpec;
  windupLeft: number;
  windupTotal: number;
  targetVsIdx: number;
  telegraphFxDone?: boolean;
}

export interface TowerEnemySpec {
  id: string;
  slotIdx: number;
  lv: number;
  group: MonsterGroupId;
  groupName: string;
  powerTier: number;
  powerTitle: string;
  scaleBonus: number;
  name: string;
  icon: string;
  isBoss: boolean;
  isElite: boolean;
  maxHp: number;
  atk: number;
  def: number;
  atkInterval: number;
  moveSpd: number;
  hoverY: number;
  heavyChance: number;
  color: string;
  colorHex: number;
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
  shieldT?: number;
  pendingAtk?: MonsterPendingAttack | null;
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

export const MONSTER_GROUP_ORDER: MonsterGroupId[] = [
  'beast',
  'golem',
  'inferno',
  'wraith',
  'raptor',
  'wyrm',
];

export const MONSTER_GROUPS: Record<MonsterGroupId, MonsterGroupDef> = {
  beast: {
    id: 'beast',
    groupName: 'เผ่าพยัคฆ์วายุ',
    icon: '🐺',
    color: '#ff9658',
    colorHex: 0xff9658,
    hpMul: 1.05,
    atkMul: 1.1,
    defMul: 0.92,
    atkInterval: 1.45,
    moveSpd: 1.12,
    hoverY: 0,
    minionNames: ['หมาป่าคลั่งเมฆา', 'เสือเงาอสูร', 'วานรกรงเล็บเหล็ก'],
    eliteNames: ['ขุนพลเขี้ยวทมิฬ', 'จ้าวพยัคฆ์หมอก', 'ราชสีห์วายุ'],
    bossNames: ['พญาพยัคฆ์โลหิต', 'ราชันวานรบรรพกาล'],
    basicAtk: {
      kind: 'twin_claw',
      label: 'กรงเล็บคู่คลั่ง',
      icon: '🐾',
      windupSec: 0.42,
      postDelaySec: 0.28,
      dmgMul: 0.72,
      hits: 2,
      maxTargets: 1,
      aoeRatio: 1,
      range: 1.38,
      isHeavy: false,
      colorHex: 0xff8a4c,
    },
    heavyAtk: {
      kind: 'pounce_bite',
      label: 'เขี้ยวกระโจนขย้ำ',
      icon: '💥',
      windupSec: 0.68,
      postDelaySec: 0.55,
      dmgMul: 1.48,
      hits: 1,
      maxTargets: 2,
      aoeRatio: 0.68,
      range: 1.65,
      isHeavy: true,
      colorHex: 0xff5a36,
    },
  },
  golem: {
    id: 'golem',
    groupName: 'เผ่าศิลาบรรพกาล',
    icon: '🗿',
    color: '#80e2ff',
    colorHex: 0x80e2ff,
    hpMul: 1.72,
    atkMul: 1.16,
    defMul: 1.55,
    atkInterval: 2.25,
    moveSpd: 0.72,
    hoverY: 0,
    minionNames: ['หุ่นศิลาอักขระ', 'ยามหินหยกดำ', 'โกเลมแร่ฟ้า'],
    eliteNames: ['ยักษ์ศิลาพิทักษ์', 'ขุนเขามหาปราณ', 'องครักษ์หินโบราณ'],
    bossNames: ['ราชันศิลาบรรพกาล', 'มหาเทพโกเลมนิรันดร์'],
    basicAtk: {
      kind: 'earth_smash',
      label: 'หมัดทุบปฐพี',
      icon: '🪨',
      windupSec: 0.82,
      postDelaySec: 0.48,
      dmgMul: 1.28,
      hits: 1,
      maxTargets: 2,
      aoeRatio: 0.72,
      range: 1.48,
      isHeavy: false,
      colorHex: 0x76dcff,
    },
    heavyAtk: {
      kind: 'stone_bastion',
      label: 'ธรณีสั่นสะเทือน',
      icon: '🛡️',
      windupSec: 1.05,
      postDelaySec: 0.68,
      dmgMul: 1.44,
      hits: 1,
      maxTargets: 4,
      aoeRatio: 0.76,
      range: 1.85,
      isHeavy: true,
      selfShieldSec: 4.5,
      colorHex: 0xffd24c,
    },
  },
  inferno: {
    id: 'inferno',
    groupName: 'เผ่าเพลิงโลกันตร์',
    icon: '🔥',
    color: '#ff6e42',
    colorHex: 0xff6e42,
    hpMul: 1.18,
    atkMul: 1.32,
    defMul: 0.96,
    atkInterval: 1.85,
    moveSpd: 0.96,
    hoverY: 0,
    minionNames: ['อสูรอัคคีคลั่ง', 'ภูตลาวาเดือด', 'นักรบเพลิงทมิฬ'],
    eliteNames: ['แม่ทัพไฟโลกันตร์', 'ขุนศึกเถ้าภูเขาไฟ', 'มารอัคคีผลาญ'],
    bossNames: ['จ้าวยักษ์อัคคีโลกันตร์', 'จักรพรรดิเพลิงบรรพกาล'],
    basicAtk: {
      kind: 'fire_cleave',
      label: 'คมเพลิงกวาดล้าง',
      icon: '🔥',
      windupSec: 0.56,
      postDelaySec: 0.36,
      dmgMul: 1.18,
      hits: 1,
      maxTargets: 2,
      aoeRatio: 0.75,
      range: 1.45,
      isHeavy: false,
      colorHex: 0xff6a28,
    },
    heavyAtk: {
      kind: 'magma_nova',
      label: 'ลาวาปะทุผลาญฟ้า',
      icon: '🌋',
      windupSec: 0.9,
      postDelaySec: 0.62,
      dmgMul: 1.56,
      hits: 1,
      maxTargets: 4,
      aoeRatio: 0.82,
      range: 1.9,
      isHeavy: true,
      colorHex: 0xff3b1f,
    },
  },
  wraith: {
    id: 'wraith',
    groupName: 'เผ่าวิญญาณหมอกทมิฬ',
    icon: '👻',
    color: '#c07aff',
    colorHex: 0xc07aff,
    hpMul: 1.16,
    atkMul: 1.15,
    defMul: 1.02,
    atkInterval: 1.72,
    moveSpd: 0.92,
    hoverY: 0.2,
    minionNames: ['วิญญาณหมอกลวง', 'ภูตเคียวเงา', 'ปีศาจอาคมทมิฬ'],
    eliteNames: ['จอมเวทวิญญาณร้าย', 'ผู้คุมดวงจิตนิรันดร์', 'เงามัจจุราช'],
    bossNames: ['จักรพรรดิเงาทมิฬ', 'เจ้าแห่งวิญญาณหมอก'],
    basicAtk: {
      kind: 'shadow_bolt',
      label: 'ศรวิญญาณทมิฬ',
      icon: '🔮',
      windupSec: 0.5,
      postDelaySec: 0.34,
      dmgMul: 1.08,
      hits: 1,
      maxTargets: 1,
      aoeRatio: 1,
      range: 2.25,
      isHeavy: false,
      lifestealPct: 0.22,
      colorHex: 0xb968ff,
    },
    heavyAtk: {
      kind: 'soul_siphon',
      label: 'วงเวทกลืนวิญญาณ',
      icon: '🌀',
      windupSec: 0.84,
      postDelaySec: 0.56,
      dmgMul: 1.24,
      hits: 1,
      maxTargets: 3,
      aoeRatio: 0.82,
      range: 2.35,
      isHeavy: true,
      lifestealPct: 0.32,
      colorHex: 0x6cffda,
    },
  },
  raptor: {
    id: 'raptor',
    groupName: 'เผ่าปักษาสวรรค์',
    icon: '🦅',
    color: '#5ef2c2',
    colorHex: 0x5ef2c2,
    hpMul: 1.12,
    atkMul: 1.18,
    defMul: 0.98,
    atkInterval: 1.62,
    moveSpd: 1.08,
    hoverY: 0.1,
    minionNames: ['เหยี่ยววายุคลั่ง', 'ปักษาเขี้ยวคม', 'อสูรปีกมรกต'],
    eliteNames: ['ขุนพลครุฑพายุ', 'เจ้าเวหาวายุคม', 'ปักษาสวรรค์ทมิฬ'],
    bossNames: ['พญาครุฑเทวาวายุ', 'ราชันปักษาเหนือเมฆ'],
    basicAtk: {
      kind: 'gale_wing',
      label: 'คมปีกวายุตัด',
      icon: '🌪️',
      windupSec: 0.46,
      postDelaySec: 0.3,
      dmgMul: 1.12,
      hits: 1,
      maxTargets: 2,
      aoeRatio: 0.72,
      range: 1.58,
      isHeavy: false,
      colorHex: 0x54f0c4,
    },
    heavyAtk: {
      kind: 'tempest_dive',
      label: 'พายุโฉบเวหา',
      icon: '⚡',
      windupSec: 0.76,
      postDelaySec: 0.52,
      dmgMul: 1.42,
      hits: 1,
      maxTargets: 3,
      aoeRatio: 0.78,
      range: 1.88,
      isHeavy: true,
      colorHex: 0x8dffea,
    },
  },
  wyrm: {
    id: 'wyrm',
    groupName: 'เผ่ามังกรบรรพกาล',
    icon: '🐉',
    color: '#ffba52',
    colorHex: 0xffba52,
    hpMul: 1.52,
    atkMul: 1.28,
    defMul: 1.32,
    atkInterval: 1.98,
    moveSpd: 0.88,
    hoverY: 0.08,
    minionNames: ['นาคาเกราะผลึก', 'ลูกมังกรดารา', 'อสูรเกล็ดทอง'],
    eliteNames: ['มังกรศึกเกราะม่วง', 'ขุนพลมังกรคำราม', 'องครักษ์มังกรฟ้า'],
    bossNames: ['จักรพรรดิมังกรดาราทมิฬ', 'เจ้ามังกรบรรพกาล'],
    basicAtk: {
      kind: 'tail_sweep',
      label: 'หางมังกรกวาดฟ้า',
      icon: '🐉',
      windupSec: 0.62,
      postDelaySec: 0.42,
      dmgMul: 1.24,
      hits: 1,
      maxTargets: 3,
      aoeRatio: 0.74,
      range: 1.68,
      isHeavy: false,
      colorHex: 0xffba48,
    },
    heavyAtk: {
      kind: 'dragon_breath',
      label: 'ลมหายใจมังกรบรรพกาล',
      icon: '☄️',
      windupSec: 0.98,
      postDelaySec: 0.68,
      dmgMul: 1.62,
      hits: 1,
      maxTargets: 5,
      aoeRatio: 0.85,
      range: 2.15,
      isHeavy: true,
      colorHex: 0xff4c96,
    },
  },
};

export interface MonsterPowerTierInfo {
  tier: number;
  title: string;
  scaleBonus: number;
  hpMul: number;
  atkMul: number;
  defMul: number;
  heavyChance: number;
}

export function getMonsterPowerTier(lvInput: number): MonsterPowerTierInfo {
  const lv = Math.max(1, Math.floor(lvInput || 1));
  if (lv >= 75) {
    return {
      tier: 4,
      title: 'บรรพกาล',
      scaleBonus: 0.28,
      hpMul: 1.95,
      atkMul: 1.58,
      defMul: 1.52,
      heavyChance: 0.64,
    };
  }
  if (lv >= 45) {
    return {
      tier: 3,
      title: 'จ้าวปราณ',
      scaleBonus: 0.21,
      hpMul: 1.64,
      atkMul: 1.4,
      defMul: 1.36,
      heavyChance: 0.54,
    };
  }
  if (lv >= 25) {
    return {
      tier: 2,
      title: 'ดุร้าย',
      scaleBonus: 0.14,
      hpMul: 1.38,
      atkMul: 1.24,
      defMul: 1.22,
      heavyChance: 0.44,
    };
  }
  if (lv >= 10) {
    return {
      tier: 1,
      title: 'กล้าแกร่ง',
      scaleBonus: 0.07,
      hpMul: 1.18,
      atkMul: 1.12,
      defMul: 1.12,
      heavyChance: 0.34,
    };
  }
  return {
    tier: 0,
    title: '',
    scaleBonus: 0,
    hpMul: 1,
    atkMul: 1,
    defMul: 1,
    heavyChance: 0.24,
  };
}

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

export function pickEternalSlotGroup(slotIdx: number, seed: number, avoidGroups?: MonsterGroupId[]): MonsterGroupId {
  const offset = (Math.floor(seed / 4) * 3 + slotIdx * 2 + seed) % MONSTER_GROUP_ORDER.length;
  for (let attempt = 0; attempt < MONSTER_GROUP_ORDER.length; attempt++) {
    const candidate = MONSTER_GROUP_ORDER[(offset + attempt) % MONSTER_GROUP_ORDER.length];
    if (!avoidGroups || !avoidGroups.includes(candidate)) return candidate;
  }
  return MONSTER_GROUP_ORDER[offset];
}

export function createEternalEnemy(
  slotIdx: number,
  baseLvInput: number,
  seed: number,
  avoidGroups?: MonsterGroupId[]
): TowerEnemyRuntime {
  const baseLv = Math.max(1, Math.floor(baseLvInput || 1));
  const isBoss = slotIdx === 3 && seed % 3 === 0;
  const isElite = !isBoss && (slotIdx === 3 || (slotIdx === 2 && baseLv >= 2));

  // Slot-based level spread so weak and mighty high-level monsters roam together
  const lvOffset = isBoss ? Math.max(3, Math.round(baseLv * 0.22)) : isElite ? 2 : slotIdx === 0 ? -1 : 0;
  const lv = Math.max(1, baseLv + lvOffset);

  const groupId = pickEternalSlotGroup(slotIdx, seed, avoidGroups);
  const group = MONSTER_GROUPS[groupId];
  const tierInfo = getMonsterPowerTier(lv);

  // Steep level growth + very chunky HP ("เลือดเยอะๆเลย" & "ถ้ามอนเวลเยอะก็ให้เพิ่มพลังขึ้น")
  const hpGrowth = (1 + (lv - 1) * 0.45) * Math.pow(1.062, Math.min(75, lv - 1)) * (1 + lv * 0.014);
  const atkGrowth = (1 + (lv - 1) * 0.25) * Math.pow(1.038, Math.min(75, lv - 1));
  const rankHpMul = isBoss ? 3.5 : isElite ? 1.85 : 1;
  const rankAtkMul = isBoss ? 1.48 : isElite ? 1.24 : 1;
  const rankDefMul = isBoss ? 1.38 : isElite ? 1.18 : 1;

  const maxHp = Math.max(260, Math.round(350 * hpGrowth * rankHpMul * group.hpMul * tierInfo.hpMul));
  const atk = Math.max(5, Math.round(6.4 * atkGrowth * rankAtkMul * group.atkMul * tierInfo.atkMul));
  const def = Math.max(2, Math.round((2.2 + lv * 1.18) * rankDefMul * group.defMul * tierInfo.defMul));

  const baseName = isBoss
    ? group.bossNames[seed % group.bossNames.length]
    : isElite
    ? group.eliteNames[(seed + slotIdx) % group.eliteNames.length]
    : group.minionNames[(seed + slotIdx) % group.minionNames.length];
  const name = tierInfo.title ? `${baseName} [${tierInfo.title}]` : baseName;

  const atkInterval = Math.max(
    1.15,
    group.atkInterval * (isBoss ? 0.92 : isElite ? 0.96 : 1) * (1 - Math.min(0.18, lv * 0.0025))
  );

  return {
    id: `et_${slotIdx}_${seed}`,
    slotIdx,
    lv,
    group: groupId,
    groupName: group.groupName,
    powerTier: tierInfo.tier,
    powerTitle: tierInfo.title,
    scaleBonus: tierInfo.scaleBonus,
    name,
    icon: group.icon,
    isBoss,
    isElite,
    maxHp,
    hp: maxHp,
    atk,
    def,
    atkInterval,
    moveSpd: group.moveSpd,
    hoverY: group.hoverY,
    heavyChance: Math.min(0.75, tierInfo.heavyChance + (isBoss ? 0.16 : isElite ? 0.08 : 0)),
    atkTimer: 0.8 + slotIdx * 0.25,
    respawnT: 0,
    shieldT: 0,
    pendingAtk: null,
    color: group.color,
    colorHex: group.colorHex,
  };
}

export function getEternalEnemyRewards(e: TowerEnemySpec): {
  gems: number;
  es: number;
  exp: number;
} {
  const lv = Math.max(1, e.lv);
  const tierMul = 1 + e.powerTier * 0.22;
  if (e.isBoss) {
    return {
      gems: Math.round((18 + lv * 3.4) * tierMul),
      es: 1 + Math.floor(lv / 12),
      exp: Math.round((22 + lv * 4.5) * tierMul),
    };
  }
  if (e.isElite) {
    return {
      gems: Math.round((9 + lv * 2.0) * tierMul),
      es: lv % 3 === 0 ? 1 : 0,
      exp: Math.round((12 + lv * 2.7) * tierMul),
    };
  }
  return {
    gems: Math.round((5 + lv * 1.35) * tierMul),
    es: 0,
    exp: Math.round((7 + lv * 1.85) * tierMul),
  };
}
