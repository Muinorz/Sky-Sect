import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ABYSS_EXCHANGES,
  ABYSS_RELICS,
  computeAbyssEnemyStats,
  getAbyssExchangeEssenceGain,
  getAbyssRelicCost,
} from './abyss';
import {
  LINEAGE_KITS,
  LINEAGE_SCROLL_CRAFT_COST,
  LN,
  RECRUIT_ESS_COST,
  RECRUIT_PITY_IMMORTAL,
  RECRUIT_PITY_RARE,
  computeLineageSkillPower,
  getIslandExpandEssenceCost,
  rollDiscipleGrade,
  zoneUnlockLv,
} from './constants';
import { getAscendStarCost, getEnhanceCost, getSpentStarStonesForStars } from './enhance';
import { GEAR_SLOTS, effStats, ensureDiscipleGear } from './gear';
import {
  SECT_MAX_LEVEL,
  SECT_MILESTONE_CHAINS,
  SECT_QUEST_BALANCE_VERSION,
  ensureSectLevelState,
  getSectLevelDef,
} from './sectLevel';
import { getEternalEnemyCp, getEternalEnemyRewards } from './tower';
import type { DiscipleData } from '../types/game';

test('Abyss essence and shard rewards stay within balanced bounds', () => {
  const dimWeak = computeAbyssEnemyStats('eclipse_hound', 'weak', 1, 'dim');
  const dimNormal = computeAbyssEnemyStats('runic_sentinel', 'normal', 1, 'dim');
  const dimFierce = computeAbyssEnemyStats('ember_wyvern', 'fierce', 1, 'dim');
  const voidFierce = computeAbyssEnemyStats('ember_wyvern', 'fierce', 1, 'void');
  const bossD1 = computeAbyssEnemyStats('eclipse_sovereign', 'normal', 1, 'dim');
  const bossD10 = computeAbyssEnemyStats('eclipse_sovereign', 'normal', 10, 'dim');

  assert.equal(dimWeak.essence, 0);
  assert.equal(dimNormal.essence, 0);
  assert.equal(dimFierce.essence, 0);
  assert.ok(voidFierce.essence >= 1 && voidFierce.essence <= 3);
  assert.ok(bossD1.essence >= 2 && bossD1.essence <= 5);
  assert.ok(bossD10.essence >= 8 && bossD10.essence <= 16);

  assert.ok(getAbyssExchangeEssenceGain(1) >= 2 && getAbyssExchangeEssenceGain(1) <= 4);
  assert.ok(getAbyssExchangeEssenceGain(10) >= 8 && getAbyssExchangeEssenceGain(10) <= 14);
});

test('Abyss labels and exchange naming are consistent', () => {
  const voidHarvest = ABYSS_RELICS.find((r) => r.id === 'void_harvest');
  assert.ok(voidHarvest);
  assert.ok(voidHarvest.formatBonus(2).includes('แก่นอสูร'));
  assert.ok(!voidHarvest.formatBonus(2).includes('ปราณ'));

  const scrollExchange = ABYSS_EXCHANGES.find((e) => e.id === 'lineage_scroll');
  assert.ok(scrollExchange);
  assert.equal(scrollExchange.name, 'ยันต์เปลี่ยนสาย');
});

test('Abyss relic cost scaling remains smooth at deep levels', () => {
  for (const relic of ABYSS_RELICS) {
    const lv0 = getAbyssRelicCost(relic.id, 0);
    const lv10 = getAbyssRelicCost(relic.id, 10);
    const lv20 = getAbyssRelicCost(relic.id, 20);
    assert.ok(lv0 < lv10 && lv10 < lv20);
    assert.ok(lv20 < 2000, `${relic.id} lv20 cost ${lv20} should stay under 2000`);
  }
});

test('Sect level, milestone, and legacy quest balance migration clamp inflated rewards', () => {
  let totalLevelEs = 0;
  let totalStarStones = 0;
  for (let lv = 2; lv <= SECT_MAX_LEVEL; lv++) {
    const def = getSectLevelDef(lv);
    totalLevelEs += def.rewards.es;
    totalStarStones += def.rewards.starStones;
  }
  assert.ok(totalLevelEs >= 150 && totalLevelEs <= 400, `Total level es=${totalLevelEs}`);
  assert.ok(totalStarStones >= 30, `Total starStones=${totalStarStones} must cover 2x5★ (30)`);

  for (const chain of SECT_MILESTONE_CHAINS) {
    for (let i = 1; i < chain.tiers.length; i++) {
      assert.ok((chain.tiers[i].rewardEs ?? 0) >= (chain.tiers[i - 1].rewardEs ?? 0));
    }
  }

  const migrated = ensureSectLevelState({
    lv: 10,
    exp: 0,
    questVer: 2,
    claimedLevels: [2, 3],
    claimedMilestones: {},
    commissions: [
      {
        id: 'c_old',
        slot: 0,
        kind: 'slay',
        title: 'old',
        desc: 'old desc',
        icon: '⚔️',
        target: 50,
        cur: 10,
        rewardExp: 99999,
        rewardGems: 99999,
        rewardEs: 999,
      },
    ],
    completedCommissions: 0,
    counters: {
      gathered: 0,
      farmed: 0,
      built: 0,
      slain: 0,
      bosses: 0,
      towerClears: 0,
      recruited: 0,
      pilled: 0,
      awakened: 0,
      expanded: 0,
    },
    daily: { dayKey: '2099-01-01', dailyLv: 10, quests: [], bonusClaimed: false },
    weekly: { periodKey: '2099-W01', questLv: 10, quests: [], bonusClaimed: false },
    monthly: { periodKey: '2099-01', questLv: 10, quests: [], bonusClaimed: false },
  });

  assert.equal(migrated.questVer, SECT_QUEST_BALANCE_VERSION);
  assert.ok((migrated.commissions[0]?.rewardEs ?? 0) < 20);
});

test('Eternal Island, enhance costs, and essence sinks remain consistent', () => {
  const bossLv12 = getEternalEnemyRewards({
    id: 'b12',
    slotIdx: 0,
    lv: 12,
    group: 'golem',
    groupName: 'ศิลา',
    powerTier: 0,
    powerTitle: 'จ้าวอสูร',
    scaleBonus: 1,
    name: 'b',
    icon: '👹',
    isBoss: true,
    isElite: true,
    maxHp: 1000,
    atk: 50,
    def: 20,
    atkInterval: 1.5,
    moveSpd: 1,
    hoverY: 0,
    heavyChance: 0.25,
    color: '#ffffff',
    colorHex: 0xffffff,
  });
  assert.equal(bossLv12.es, 1);

  assert.equal(getSpentStarStonesForStars(5), 15);
  assert.equal(getAscendStarCost('weapon', 0).stones, 1);
  assert.ok(getEnhanceCost('weapon', 0, 0) >= 100);
  assert.equal(RECRUIT_ESS_COST.es, 4);
  assert.equal(LINEAGE_SCROLL_CRAFT_COST.es, 12);
  assert.equal(getIslandExpandEssenceCost(0), 5);
  assert.equal(getEternalEnemyCp({ maxHp: 1000, atk: 50, def: 20 }), 198);

  for (let i = 0; i < 6; i++) {
    assert.ok(zoneUnlockLv(i + 1) > zoneUnlockLv(i), `Zone ${i + 1} unlock lv should increase`);
  }
});

test('All 13 combat lineages have valid definitions, skill kits, and positive power scaling', () => {
  assert.equal(LN.length, 13);
  const sampleStats = [600, 120, 60, 40, 80];

  for (let ln = 0; ln < LN.length; ln++) {
    const def = LN[ln];
    assert.ok(def && def.n.length > 0, `Lineage ${ln} must have a name`);
    assert.equal(def.g.length, 5, `Lineage ${ln} growth array must have 5 stats`);
    assert.ok(def.g.every((v) => Number.isFinite(v) && v > 0));

    const kit = LINEAGE_KITS[ln];
    assert.ok(kit, `Lineage ${ln} must define a skill kit`);
    assert.equal(kit.passive.slot, 'passive');
    assert.ok(kit.passive.name.length > 0 && kit.passive.desc.length > 0);
    assert.equal(kit.actives.length, 3);
    assert.deepEqual(
      kit.actives.map((sk) => sk.slot),
      ['s1', 's2', 'ult']
    );

    for (const sk of kit.actives) {
      assert.ok(sk.cd > 0, `Skill ${ln}/${sk.slot} cooldown must be > 0`);
      assert.ok(sk.mul > 0, `Skill ${ln}/${sk.slot} multiplier must be > 0`);
      assert.ok(sk.unlockLv >= 1, `Skill ${ln}/${sk.slot} unlockLv must be >= 1`);
      assert.ok(sk.name.length > 0 && sk.icon.length > 0 && sk.desc.length > 0);
    }

    const power = computeLineageSkillPower(ln, sampleStats);
    assert.ok(Number.isFinite(power) && power > 0, `Lineage ${ln} skill power=${power}`);
  }
});

test('ensureDiscipleGear and effStats produce valid stats across all 13 lineages', () => {
  for (let ln = 0; ln < LN.length; ln++) {
    const d: DiscipleData = {
      lv: 20,
      ex: 0,
      t: 1,
      r: 2,
      ln,
      s: [400, 80, 40, 30, 50],
      hp: 400,
      st: 'home',
      isl: 0,
    };

    const changed = ensureDiscipleGear(d);
    assert.equal(changed, true);
    for (const slot of GEAR_SLOTS) {
      assert.ok(d.eq?.[slot], `Lineage ${ln} missing starter slot ${slot}`);
    }

    const eff = effStats(d, null);
    assert.equal(eff.length, 5);
    assert.ok(eff.every((v) => Number.isFinite(v) && v > 0));
    assert.ok(eff[0] > d.s[0], `Lineage ${ln} eff HP should include starter gear`);
    assert.ok(eff[1] > d.s[1], `Lineage ${ln} eff ATK should include starter gear`);
  }
});

test('Recruit grade rolling honors mode constraints and pity thresholds', () => {
  for (let i = 0; i < 20; i++) {
    assert.deepEqual(rollDiscipleGrade('free', i), { grade: 0, hitPity: null });
    const essRes = rollDiscipleGrade('ess', 1);
    assert.ok(essRes.grade >= 1 && essRes.grade <= 3);
  }

  const immortalPity = rollDiscipleGrade('coin', RECRUIT_PITY_IMMORTAL);
  assert.deepEqual(immortalPity, { grade: 3, hitPity: 'immortal' });

  const rarePity = rollDiscipleGrade('coin', RECRUIT_PITY_RARE);
  assert.ok(rarePity.grade >= 2);
});

