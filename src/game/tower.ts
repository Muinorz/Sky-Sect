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

export type DuelMatchTier = 'easy' | 'even' | 'hard';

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
  skillPower?: number;
  def: number;
  spd: number;
  qi: number;
  atkInterval: number;
  atkTimer: number;
  chargeCur: number;
  chargeMax: number;
  skCds: [number, number, number];
  shieldT: number;
  teamAtkBuffT: number;
  hasteT?: number;
  hastePct?: number;
  regenT?: number;
  regenPerSec?: number;
  dodgeBuffT?: number;
  dodgeBuffPct?: number;
  reflectT?: number;
  reflectPct?: number;
  berserkImmuneT?: number;
  turretOverdriveT?: number;
  turretFireCd?: number;
  combatStacks?: number;
  hulkFormT?: number;
  hulkScale?: number;
  stealthT?: number;
  guardT: number;
  guardDur: number;
  guardCd: number;
  guardCdMax: number;
  guardDeflectT: number;
  dodgeT: number;
  dodgeDur: number;
  dodgeDir: number;
  dmgDealt: number;
  healDone: number;
  takenDmg: number;
  ko: boolean;
  duelSlot: number;
  duelEnemyId: string | null;
  sessionWins?: number;
  pendingReturn?: boolean;
  postCombatWaitT?: number;
}

export interface TowerEnemyRuntime extends TowerEnemySpec {
  hp: number;
  atkTimer: number;
  respawnT: number;
  duelVsIdx: number | null;
  matchTier?: DuelMatchTier;
  shieldT?: number;
  pendingAtk?: MonsterPendingAttack | null;
  stunT?: number;
  armorBreakT?: number;
  armorBreakPct?: number;
  vulnT?: number;
  vulnPct?: number;
  weakenT?: number;
  weakenPct?: number;
  markKind?: 'shadow' | 'sword' | 'tact';
  markT?: number;
  burnT?: number;
  burnDps?: number;
  bleedT?: number;
  bleedDps?: number;
  poisonT?: number;
  poisonDps?: number;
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
  scrolls?: number;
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
    atkInterval: 2.65,
    moveSpd: 1.04,
    hoverY: 0,
    minionNames: ['หมาป่าคลั่งเมฆา', 'เสือเงาอสูร', 'วานรกรงเล็บเหล็ก'],
    eliteNames: ['ขุนพลเขี้ยวทมิฬ', 'จ้าวพยัคฆ์หมอก', 'ราชสีห์วายุ'],
    bossNames: ['พญาพยัคฆ์โลหิต', 'ราชันวานรบรรพกาล'],
    basicAtk: {
      kind: 'twin_claw',
      label: 'กรงเล็บคู่คลั่ง',
      icon: '🐾',
      windupSec: 0.56,
      postDelaySec: 0.75,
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
      windupSec: 0.85,
      postDelaySec: 1.05,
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
    atkInterval: 3.75,
    moveSpd: 0.7,
    hoverY: 0,
    minionNames: ['หุ่นศิลาอักขระ', 'ยามหินหยกดำ', 'โกเลมแร่ฟ้า'],
    eliteNames: ['ยักษ์ศิลาพิทักษ์', 'ขุนเขามหาปราณ', 'องครักษ์หินโบราณ'],
    bossNames: ['ราชันศิลาบรรพกาล', 'มหาเทพโกเลมนิรันดร์'],
    basicAtk: {
      kind: 'earth_smash',
      label: 'หมัดทุบปฐพี',
      icon: '🪨',
      windupSec: 0.94,
      postDelaySec: 0.95,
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
      windupSec: 1.18,
      postDelaySec: 1.35,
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
    atkInterval: 3.15,
    moveSpd: 0.92,
    hoverY: 0,
    minionNames: ['อสูรอัคคีคลั่ง', 'ภูตลาวาเดือด', 'นักรบเพลิงทมิฬ'],
    eliteNames: ['แม่ทัพไฟโลกันตร์', 'ขุนศึกเถ้าภูเขาไฟ', 'มารอัคคีผลาญ'],
    bossNames: ['จ้าวยักษ์อัคคีโลกันตร์', 'จักรพรรดิเพลิงบรรพกาล'],
    basicAtk: {
      kind: 'fire_cleave',
      label: 'คมเพลิงกวาดล้าง',
      icon: '🔥',
      windupSec: 0.68,
      postDelaySec: 0.85,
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
      windupSec: 1.04,
      postDelaySec: 1.2,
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
    atkInterval: 3.05,
    moveSpd: 0.88,
    hoverY: 0.2,
    minionNames: ['วิญญาณหมอกลวง', 'ภูตเคียวเงา', 'ปีศาจอาคมทมิฬ'],
    eliteNames: ['จอมเวทวิญญาณร้าย', 'ผู้คุมดวงจิตนิรันดร์', 'เงามัจจุราช'],
    bossNames: ['จักรพรรดิเงาทมิฬ', 'เจ้าแห่งวิญญาณหมอก'],
    basicAtk: {
      kind: 'shadow_bolt',
      label: 'ศรวิญญาณทมิฬ',
      icon: '🔮',
      windupSec: 0.62,
      postDelaySec: 0.82,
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
      windupSec: 0.96,
      postDelaySec: 1.15,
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
    atkInterval: 2.85,
    moveSpd: 1.02,
    hoverY: 0.1,
    minionNames: ['เหยี่ยววายุคลั่ง', 'ปักษาเขี้ยวคม', 'อสูรปีกมรกต'],
    eliteNames: ['ขุนพลครุฑพายุ', 'เจ้าเวหาวายุคม', 'ปักษาสวรรค์ทมิฬ'],
    bossNames: ['พญาครุฑเทวาวายุ', 'ราชันปักษาเหนือเมฆ'],
    basicAtk: {
      kind: 'gale_wing',
      label: 'คมปีกวายุตัด',
      icon: '🌪️',
      windupSec: 0.58,
      postDelaySec: 0.78,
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
      windupSec: 0.9,
      postDelaySec: 1.1,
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
    atkInterval: 3.45,
    moveSpd: 0.84,
    hoverY: 0.08,
    minionNames: ['นาคาเกราะผลึก', 'ลูกมังกรดารา', 'อสูรเกล็ดทอง'],
    eliteNames: ['มังกรศึกเกราะม่วง', 'ขุนพลมังกรคำราม', 'องครักษ์มังกรฟ้า'],
    bossNames: ['จักรพรรดิมังกรดาราทมิฬ', 'เจ้ามังกรบรรพกาล'],
    basicAtk: {
      kind: 'tail_sweep',
      label: 'หางมังกรกวาดฟ้า',
      icon: '🐉',
      windupSec: 0.74,
      postDelaySec: 0.92,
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
      windupSec: 1.12,
      postDelaySec: 1.3,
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
      hpMul: 1.35,
      atkMul: 1.15,
      defMul: 1.15,
      heavyChance: 0.64,
    };
  }
  if (lv >= 45) {
    return {
      tier: 3,
      title: 'จ้าวปราณ',
      scaleBonus: 0.21,
      hpMul: 1.25,
      atkMul: 1.1,
      defMul: 1.1,
      heavyChance: 0.54,
    };
  }
  if (lv >= 25) {
    return {
      tier: 2,
      title: 'ดุร้าย',
      scaleBonus: 0.14,
      hpMul: 1.15,
      atkMul: 1.06,
      defMul: 1.06,
      heavyChance: 0.44,
    };
  }
  if (lv >= 10) {
    return {
      tier: 1,
      title: 'กล้าแกร่ง',
      scaleBonus: 0.07,
      hpMul: 1.08,
      atkMul: 1.03,
      defMul: 1.03,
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
  const statPct = 0;
  const lootPct = Math.min(80, Math.floor(best / 5) * 4);
  return {
    bestFloor: best,
    statPct,
    lootPct,
    statMul: 1,
    lootMul: 1 + lootPct / 100,
  };
}

export function pickEternalSlotGroup(slotIdx: number, seed: number, avoidGroups?: MonsterGroupId[]): MonsterGroupId {
  const offset = (Math.floor(Math.random() * MONSTER_GROUP_ORDER.length) + slotIdx * 2 + seed) % MONSTER_GROUP_ORDER.length;
  for (let attempt = 0; attempt < MONSTER_GROUP_ORDER.length; attempt++) {
    const candidate = MONSTER_GROUP_ORDER[(offset + attempt) % MONSTER_GROUP_ORDER.length];
    if (!avoidGroups || !avoidGroups.includes(candidate)) return candidate;
  }
  return MONSTER_GROUP_ORDER[offset];
}

export interface CreateEternalEnemyOptions {
  duelVsIdx?: number | null;
  matchNearLv?: number;
  forcedMatchTier?: DuelMatchTier;
}

export function createEternalEnemy(
  slotIdx: number,
  baseLvInput: number,
  seed: number,
  avoidGroups?: MonsterGroupId[],
  opts?: CreateEternalEnemyOptions
): TowerEnemyRuntime {
  const refLv = Math.max(1, Math.floor(opts?.matchNearLv ?? baseLvInput ?? 1));
  const roll = Math.random();
  const matchTier: DuelMatchTier =
    opts?.forcedMatchTier ?? (roll < 0.28 ? 'easy' : roll < 0.62 ? 'even' : 'hard');

  let isBoss = false;
  let isElite = false;
  let lv = refLv;

  if (opts?.matchNearLv != null) {
    // Wide level band near the duelist: easy (-3..-1), even (0..+1), hard (+2..+5)
    if (matchTier === 'easy') {
      const drop = refLv >= 4 ? 1 + Math.floor(Math.random() * 3) : refLv >= 2 ? 1 : 0;
      lv = Math.max(1, refLv - drop);
    } else if (matchTier === 'even') {
      lv = Math.max(1, refLv + (Math.random() < 0.5 ? 0 : 1));
      isElite = refLv >= 4 && Math.random() < 0.28;
    } else {
      const boost = 2 + Math.floor(Math.random() * 4); // +2 .. +5
      lv = Math.max(1, refLv + boost);
      isBoss = refLv >= 2 && Math.random() < 0.45;
      isElite = !isBoss;
    }
  } else {
    // Roaming idle patrol monsters varied softly around sect average level
    const idleSpread = [-1, 0, 0, 1, 2][slotIdx % 5] ?? 0;
    lv = Math.max(1, refLv + idleSpread);
    isBoss = slotIdx === 4 && seed % 3 === 0 && refLv >= 3;
    isElite = !isBoss && (slotIdx === 3 || slotIdx === 4);
  }

  const groupId = pickEternalSlotGroup(slotIdx, seed, avoidGroups);
  const group = MONSTER_GROUPS[groupId];
  const tierInfo = getMonsterPowerTier(lv);

  // Tuned with a distinct mix of weak (easy) and fierce/brutal (hard) duelists
  const rankHpMul = isBoss ? 2.55 : isElite ? 1.72 : 1;
  const rankAtkMul = isBoss ? 1.48 : isElite ? 1.28 : 0.92;
  const rankDefMul = isBoss ? 1.26 : isElite ? 1.14 : 1;

  const tierMatchHpMul = matchTier === 'easy' ? 0.56 : matchTier === 'hard' ? 1.62 : 1.1;
  const tierMatchAtkMul = matchTier === 'easy' ? 0.58 : matchTier === 'hard' ? 1.72 : 1.18;
  const tierMatchDefMul = matchTier === 'easy' ? 0.62 : matchTier === 'hard' ? 1.45 : 1.1;

  const maxHp = Math.max(420, Math.round((680 + (lv - 1) * 440) * rankHpMul * group.hpMul * tierInfo.hpMul * tierMatchHpMul));
  const atk = Math.max(10, Math.round((22 + (lv - 1) * 10.8) * rankAtkMul * group.atkMul * tierInfo.atkMul * tierMatchAtkMul));
  const def = Math.max(5, Math.round((14 + (lv - 1) * 6.8) * rankDefMul * group.defMul * tierInfo.defMul * tierMatchDefMul));

  const randIdx = Math.floor(Math.random() * 99) + seed + slotIdx;
  const baseName = isBoss
    ? group.bossNames[randIdx % group.bossNames.length]
    : isElite
    ? group.eliteNames[randIdx % group.eliteNames.length]
    : group.minionNames[randIdx % group.minionNames.length];
  const tags: string[] = [];
  if (tierInfo.title) tags.push(tierInfo.title);
  if (matchTier === 'hard') tags.push('โหด');
  else if (matchTier === 'easy' && !isBoss && !isElite) tags.push('อ่อนแอ');
  const name = tags.length ? `${baseName} [${tags.join('·')}]` : baseName;

  const atkInterval = Math.max(
    1.75,
    group.atkInterval *
      (isBoss ? 0.94 : isElite ? 0.97 : 1) *
      (1 - Math.min(0.12, lv * 0.0018)) *
      (matchTier === 'hard' ? 0.88 : matchTier === 'easy' ? 1.14 : 1)
  );

  return {
    id: `et_${slotIdx}_${seed}`,
    slotIdx,
    lv,
    group: groupId,
    groupName: group.groupName,
    powerTier: tierInfo.tier,
    powerTitle: tierInfo.title,
    scaleBonus: Math.max(-0.1, tierInfo.scaleBonus + (matchTier === 'hard' ? 0.1 : matchTier === 'easy' ? -0.08 : 0)),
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
    atkTimer: 1.35 + Math.random() * 0.65,
    respawnT: 0,
    duelVsIdx: opts?.duelVsIdx ?? null,
    matchTier,
    shieldT: 0,
    pendingAtk: null,
    color: group.color,
    colorHex: group.colorHex,
  };
}

export function getEternalEnemyCp(e: Pick<TowerEnemySpec, 'maxHp' | 'atk' | 'def'>): number {
  return Math.max(1, Math.round(e.maxHp * 0.06 + e.atk * 2.2 + e.def * 1.4));
}

export function getEternalEnemyRewards(e: TowerEnemySpec): {
  gems: number;
  es: number;
  exp: number;
} {
  const lv = Math.max(1, e.lv);
  const matchTier = (e as Partial<TowerEnemyRuntime>).matchTier;
  const matchMul = matchTier === 'hard' ? 1.45 : matchTier === 'easy' ? 0.72 : 1;
  const tierMul = (1 + e.powerTier * 0.22) * matchMul;
  if (e.isBoss) {
    return {
      gems: Math.round((18 + lv * 3.4) * tierMul),
      es: 1 + Math.floor(lv / 24),
      exp: Math.round((22 + lv * 4.5) * tierMul),
    };
  }
  if (e.isElite) {
    return {
      gems: Math.round((9 + lv * 2.0) * tierMul),
      es: lv % 6 === 0 ? 1 : 0,
      exp: Math.round((12 + lv * 2.7) * tierMul),
    };
  }
  return {
    gems: Math.round((5 + lv * 1.35) * tierMul),
    es: 0,
    exp: Math.round((7 + lv * 1.85) * tierMul),
  };
}
