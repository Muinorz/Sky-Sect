import { resolveVillagerBodyMetrics } from './appearance';
import {
  ERA,
  FN,
  WORKER_SPECIALTIES,
  getWorkerCraftNextThreshold,
  getWorkerCraftRank,
} from './constants';
import { hasLineage } from './lineages';
import {
  SECT_MAX_LEVEL,
  SECT_MILESTONE_CHAINS,
  getSectExpNeed,
  getSectPassiveBuffs,
  getSectTitleInfo,
} from './sectLevel';
import type {
  BuildingEntry,
  SectLevelState,
  VillagerEntity,
} from '../types/game';

export function computeProsperityInfo(bl: BuildingEntry[]): {
  score: number;
  era: number;
  eraName: string;
  nextEraScore: number | null;
  nextEraName: string | null;
  prevEraScore: number;
} {
  let score = 0;
  for (const b of bl) {
    if (!b.dead) score += FN(b.t) ? b.l : 0.5;
  }
  const era = score < 15 ? 0 : score < 45 ? 1 : score < 80 ? 2 : score < 125 ? 3 : 4;
  const thresholds = [0, 15, 45, 80, 125];
  const nextIdx = era < 4 ? era + 1 : null;
  return {
    score: Math.floor(score),
    era,
    eraName: ERA[era],
    nextEraScore: nextIdx !== null ? thresholds[nextIdx] : null,
    nextEraName: nextIdx !== null ? ERA[nextIdx] : null,
    prevEraScore: thresholds[era],
  };
}

export function computeSectLevelBuffs(sl: SectLevelState): {
  lv: number;
  exp: number;
  need: number;
  title: string;
  icon: string;
  color: string;
  combatPct: number;
  workSpdPct: number;
  coinPct: number;
  maxDisciples: number;
  combatMul: number;
  workBonus: number;
  coinMul: number;
} {
  const lv = Math.max(1, Math.min(SECT_MAX_LEVEL, sl.lv));
  const need = getSectExpNeed(lv);
  const meta = getSectTitleInfo(lv);
  const passive = getSectPassiveBuffs(lv);
  return {
    lv,
    exp: sl.exp,
    need,
    title: meta.title,
    icon: meta.icon,
    color: meta.color,
    combatPct: passive.combatPct,
    workSpdPct: passive.workSpdPct,
    coinPct: passive.coinPct,
    maxDisciples: passive.maxDisciples,
    combatMul: 1 + passive.combatPct / 100,
    workBonus: passive.workSpdPct / 100,
    coinMul: 1 + passive.coinPct / 100,
  };
}

export function computeSectMilestones(params: {
  sl: SectLevelState;
  disciples: VillagerEntity[];
  bl: BuildingEntry[];
  towerBest: number;
}) {
  const { sl, disciples, bl, towerBest } = params;
  const elites = disciples.length;
  const awakened = disciples.filter((v) => v.sx && hasLineage(v.sx.ln)).length;
  const buildSum = bl.reduce((s, b) => s + (!b.dead && FN(b.t) ? b.l || 0 : 0), 0);
  const gatheredTotal = (sl.counters.gathered || 0) + (sl.counters.farmed || 0);

  const metrics = {
    elites,
    awakened,
    buildSum,
    gatheredTotal,
    farmed: sl.counters.farmed || 0,
    slain: sl.counters.slain || 0,
    bosses: sl.counters.bosses || 0,
    towerBest,
    towerClears: sl.counters.towerClears || 0,
    completedCommissions: sl.completedCommissions || 0,
    pilled: sl.counters.pilled || 0,
    expanded: sl.counters.expanded || 0,
  };

  return SECT_MILESTONE_CHAINS.map((chain) => {
    const claimedTier = Math.max(0, sl.claimedMilestones[chain.id] || 0);
    const allDone = claimedTier >= chain.tiers.length;
    const tierIdx = allDone ? chain.tiers.length - 1 : claimedTier;
    const tier = chain.tiers[tierIdx];
    const cur = metrics[chain.metric] || 0;
    return {
      id: chain.id,
      icon: chain.icon,
      category: chain.category,
      tierIdx,
      totalTiers: chain.tiers.length,
      title: tier.title,
      desc: tier.desc,
      cur: allDone ? tier.target : Math.min(tier.target, cur),
      target: tier.target,
      rewardExp: tier.rewardExp,
      rewardGems: tier.rewardGems,
      rewardEs: tier.rewardEs,
      ready: !allDone && cur >= tier.target,
      allDone,
    };
  });
}

export function computeSectClaimableCount(
  sl: SectLevelState,
  milestones: { ready: boolean }[]
): number {
  let count = 0;
  for (let lv = 2; lv <= sl.lv; lv++) {
    if (!sl.claimedLevels.includes(lv)) count++;
  }
  for (const m of milestones) {
    if (m.ready) count++;
  }
  for (const c of sl.commissions) {
    if (c.cur >= c.target) count++;
  }
  if (sl.daily) {
    for (const dq of sl.daily.quests) {
      if (!dq.claimed && dq.cur >= dq.target) count++;
    }
    if (!sl.daily.bonusClaimed && sl.daily.quests.every((q) => q.cur >= q.target)) {
      count++;
    }
  }
  if (sl.weekly) {
    for (const wq of sl.weekly.quests) {
      if (!wq.claimed && wq.cur >= wq.target) count++;
    }
    if (!sl.weekly.bonusClaimed && sl.weekly.quests.every((q) => q.cur >= q.target)) {
      count++;
    }
  }
  if (sl.monthly) {
    for (const mq of sl.monthly.quests) {
      if (!mq.claimed && mq.cur >= mq.target) count++;
    }
    if (!sl.monthly.bonusClaimed && sl.monthly.quests.every((q) => q.cur >= q.target)) {
      count++;
    }
  }
  return count;
}

export function computeSectVillagerRows(
  vs: VillagerEntity[],
  getActivity: (v: VillagerEntity) => string
) {
  const rows: {
    vsIdx: number;
    name: string;
    specialtyName: string;
    specialtyIcon: string;
    specialtyColor: string;
    rankLv: number;
    rankName: string;
    rankColor: string;
    rankExp: number;
    rankNextExp: number | null;
    trait: string;
    traitIcon: string;
    trips: number;
    gathered: number;
    built: number;
    stamina: number;
    maxStamina: number;
    tired: boolean;
    gatherSpd: number;
    buildSpd: number;
    moveSpd: number;
    endurance: number;
    activity: string;
    heightCm: number;
    weightKg: number;
  }[] = [];

  for (let i = 0; i < vs.length; i++) {
    const v = vs[i];
    if (v.wk !== 1) continue;
    const ws = v.wStats;
    const sp = ws?.specialty || 'novice';
    const specMeta = WORKER_SPECIALTIES[sp];
    const topExp = Math.max(
      ws?.expFarm || 0,
      ws?.expBuild || 0,
      ws?.expWood || 0,
      ws?.expMine || 0
    );
    const rank = getWorkerCraftRank(topExp);
    const nextThr = getWorkerCraftNextThreshold(topExp);
    const end = ws?.endurance || 1;
    const maxSt = Math.max(80, Math.round(v.maxStamina || 115 * end));
    const curSt = Math.max(0, Math.min(maxSt, Math.round(v.stamina ?? maxSt)));
    const vBody = resolveVillagerBodyMetrics(v.profile, i);
    rows.push({
      vsIdx: i,
      name: v.name || 'ชาวบ้าน',
      specialtyName: specMeta.name,
      specialtyIcon: specMeta.icon,
      specialtyColor: specMeta.color,
      rankLv: rank.lv + 1,
      rankName: rank.title,
      rankColor: rank.color,
      rankExp: Math.floor(topExp),
      rankNextExp: nextThr,
      trait: ws?.trait || 'ขยันขันแข็ง',
      traitIcon: ws?.traitIcon || '🌾',
      trips: ws?.trips || 0,
      gathered: ws?.gathered || 0,
      built: ws?.built || 0,
      stamina: curSt,
      maxStamina: maxSt,
      tired: !!v.tired,
      gatherSpd: +(ws?.gatherSpd || 1).toFixed(2),
      buildSpd: +(ws?.buildSpd || 1).toFixed(2),
      moveSpd: +(ws?.baseMoveSpd ?? ws?.moveSpd ?? 1).toFixed(2),
      endurance: +end.toFixed(2),
      activity: getActivity(v),
      heightCm: vBody.heightCm,
      weightKg: vBody.weightKg,
    });
  }
  return rows;
}
