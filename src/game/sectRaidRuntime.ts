import * as THREE from 'three';
import { ABYSS_ISLE_POS, ABYSS_ISLE_SURFACE_Y, ABYSS_PLAYABLE_RADIUS } from './abyss';
import { computeBackstepPos, computeBlinkBehindPos, computeDashThroughPos } from './discipleRigAnimator';
import {
  pointToSegmentDistSq,
  upsertCompanion,
  upsertGroundZone,
  type ActiveCompanion,
  type ActiveGroundZone,
} from './combatGimmicks';
import {
  getMinionRespawnSec,
  getWeaponCategoryPerk,
  LINEAGE_KITS,
  LN,
  MV,
  zoneUnlockLv,
} from './constants';
import {
  GEAR_RARITY_NAME,
  GEAR_SLOT_SHORT,
  getDiscipleWeaponCategory,
  getWeaponCombatProfile,
  rollMonsterDropGear,
  type WeaponSpecialAttack,
} from './gear';
import {
  applyMonsterSlainStep,
  applyMonsterVanishStep,
  evalMonsterSpawnIntro,
  resetMonsterVisualFade,
  type MonsterFadeMatEntry,
  type MonsterSlainAnimOpts,
} from './monsterLifecycleAnim';
import type { IslandCollider, MonsterIslandHandle, EternalArenaIslandHandle } from './models/islands';
import { getRaidMinionTierMeta, type DebuffableTarget, type RaidMinionGrade } from './sectCombatHelpers';
import type { TowerArenaEnemyVisual, TowerArenaPartyVisual } from './sectTowerRuntime';
import type { TowerCombatLogEntry, TowerRunState } from './tower';
import type { SfxKey, SfxOptions } from './audio';
import { lerp, rnd, turn, WorldState } from './world';
import type {
  AvatarRig,
  DiscipleData,
  DiscipleQuestKind,
  GearItem,
  IslandZone,
  LineageSkillDef,
  SectState,
  VillagerEntity,
} from '../types/game';

export interface RaidBossHpEntry {
  hp: number;
  rs: number;
  lastCombatT?: number;
  regenFxT?: number;
  armorBreakT?: number;
  armorBreakPct?: number;
  vulnT?: number;
  vulnPct?: number;
  weakenT?: number;
  weakenPct?: number;
  markKind?: 'sword' | 'tact' | 'shadow';
  markT?: number;
  burnT?: number;
  burnDps?: number;
  bleedT?: number;
  bleedDps?: number;
  poisonT?: number;
  poisonDps?: number;
  dotOwnerVsIdx?: number;
}

export interface RaidMinionEntry {
  hp: number;
  mh: number;
  rs: number;
  k: number;
  grade?: RaidMinionGrade;
  lastCombatT?: number;
  regenFxT?: number;
  armorBreakT?: number;
  armorBreakPct?: number;
  vulnT?: number;
  vulnPct?: number;
  weakenT?: number;
  weakenPct?: number;
  markKind?: 'sword' | 'tact' | 'shadow';
  markT?: number;
  burnT?: number;
  burnDps?: number;
  bleedT?: number;
  bleedDps?: number;
  poisonT?: number;
  poisonDps?: number;
  dotOwnerVsIdx?: number;
}

export interface RaidRuntimeContext {
  scene: THREE.Scene;
  world: WorldState;
  st: SectState;
  IS: IslandZone[];
  MN: RaidMinionEntry[][];
  bossHP: RaidBossHpEntry[][];
  bms: THREE.Group[];
  mnm: THREE.Group[];
  MG: THREE.Group & { au?: THREE.Mesh };
  mgHandle: MonsterIslandHandle;
  towerPagoda: EternalArenaIslandHandle;
  towerRun: TowerRunState;
  towerArenaParties: TowerArenaPartyVisual[];
  towerArenaEnemies: TowerArenaEnemyVisual[];
  retiredSteles: { m: THREE.Object3D; rem: number }[];
  v: 0 | 1 | 2 | 3;
  vi: number;
  FAR: number;
  frTime: number;
  raidBossSlainOpts: MonsterSlainAnimOpts;
  raidMinionSlainOpts: MonsterSlainAnimOpts;
  activeGroundZones?: ActiveGroundZone[];
  activeCompanions?: ActiveCompanion[];
  cb: {
    getPaused: () => boolean;
    isTowerCloseVisible: () => boolean;
    onUiSync: () => void;
    addGems: (n: number) => void;
    onShake: (v: number) => void;
    sfx: (key: SfxKey, wx?: number, wz?: number, opts?: SfxOptions) => void;
    dmg: (x: number, y: number, z: number, text: string, kind: 'player' | 'crit' | 'skill' | 'enemy') => void;
    pop: (x: number, z: number, text: string) => void;
    toast: (msg: string) => void;
    tk: (msg: string, sec?: number) => void;
  };
  eid: (v: VillagerEntity) => number;
  lodOf: (rig: AvatarRig, col: number) => THREE.Group;
  buildRiftChannelGroup: (c: number) => THREE.Group;
  poseRiftChannel: (
    a: AvatarRig,
    dt: number,
    k: number,
    idx: number,
    chanFrac: number,
    fromProne: boolean
  ) => { sitIn: number; coilU: number };
  poseRiftEnter: (
    a: AvatarRig,
    dt: number,
    enterFrac: number
  ) => { pathT: number; liftOff: number; scaleMul: number; blobScale: number; visible: boolean };
  disposeKr: (v: VillagerEntity) => void;
  koWarp: (v: VillagerEntity) => void;
  pushTowerLog: (text: string, tone: TowerCombatLogEntry['tone']) => void;
  addCombatDmg: (d: DiscipleData, amount: number) => void;
  addCombatHeal: (d: DiscipleData, amount: number) => void;
  advanceDiscipleQuest: (v: VillagerEntity, kind: DiscipleQuestKind, amount?: number, islIdx?: number) => void;
  applySkillDebuffsToTarget: (
    target: DebuffableTarget,
    sk: LineageSkillDef,
    dotBasePower: number,
    targetMaxHp: number,
    isBoss: boolean,
    ownerVsIdx: number,
    popX: number,
    popY: number,
    popZ: number,
    canShowPop: boolean,
    onStun?: (dur: number) => void
  ) => void;
  autoLootAndEquipGear: (
    gear: GearItem,
    prefMember?: VillagerEntity,
    opts?: { silent?: boolean }
  ) => { upgraded: boolean; equippedName?: string; soldCoins: number };
  bfCritBonus: (d: DiscipleData) => number;
  bfExpMul: (d: DiscipleData) => number;
  bfm: (d: DiscipleData) => number;
  dmul: () => number;
  gmul: () => number;
  getExpMult: () => number;
  getBerserkScale: (ln: number, hp: number, maxHp: number) => { missing: number; atkMul: number; crit: number };
  getCombatAtkStat: (d: DiscipleData, eff?: number[]) => number;
  getCombatStackBonuses: (ln: number, combatStacks?: number) => { crit: number; armorPen: number };
  getEffectiveStats: (d: DiscipleData) => number[];
  getSkillPowerStat: (d: DiscipleData, eff?: number[]) => number;
  grantDiscipleExp: (v: VillagerEntity, amount: number) => void;
  handleBossDefeated: (i: number) => void;
  maxHpOf: (d: DiscipleData) => number;
  recordSectProgress: (kind: 'boss' | 'slay', amount: number) => void;
  kn: (
    v: VillagerEntity,
    x: number,
    attacker?: { kind: 'boss'; zi: number; bi?: number } | { kind: 'minion'; zi: number; mk: number }
  ) => void;
  setEternalEnemyVisualFade: (
    root: THREE.Object3D,
    opacityMul: number,
    emissiveHex?: number,
    emissiveBoost?: number,
    cachedMats?: MonsterFadeMatEntry[]
  ) => void;
}

const KCR = 5.5;
const KMD = 6.5;
const KENTER = 1.0;

export function koAnimHelper(
  ctx: RaidRuntimeContext,
  v: VillagerEntity,
  d: DiscipleData,
  a: AvatarRig,
  dt: number,
  k: number
): void {
  const p = v.m.position;
  const isTowerKo = d.st === 'tower';
  const isAbyssKo = d.st === 'abyss';
  const tp = ctx.towerPagoda.position;
  const o: number[] = isTowerKo
    ? [tp[0], ctx.towerPagoda.getSurfaceY(), tp[2]]
    : isAbyssKo
      ? [ABYSS_ISLE_POS[0], ABYSS_ISLE_SURFACE_Y, ABYSS_ISLE_POS[2]]
      : (ctx.IS[d.isl] || ctx.IS[0]).p;
  const K = d.ko as Exclude<DiscipleData['ko'], number | undefined>;
  const pz = ctx.cb.getPaused();
  const arenaFxVis = !pz && (isTowerKo ? ctx.v !== 1 && ctx.cb.isTowerCloseVisible() : isAbyssKo ? ctx.v === 3 : ctx.v === 1);
  const showKoBody = isTowerKo ? arenaFxVis : isAbyssKo ? ctx.v === 3 : ctx.v === 1;
  const maxCrawlR = isTowerKo ? 2.24 : isAbyssKo ? ABYSS_PLAYABLE_RADIUS - 2.4 : 3.1;
  const maxRiftR = isTowerKo ? 2.38 : isAbyssKo ? ABYSS_PLAYABLE_RADIUS - 1.2 : 3.95;
  const col = d.ln < 0 ? 0x6ce8ff : LN[d.ln].c;
  const idx = ctx.world.vs.indexOf(v);
  v.m.visible = false;
  if (K.ph <= 1) p.y = o[1];
  if (!pz) {
    K.rc = (K.rc || 0) - dt;
    if (K.rc <= 0) {
      K.rc = 0.5;
      K.rs = null;
      if (isTowerKo) {
        for (const pm of ctx.towerRun.party) {
          if (pm.ko || pm.hp <= 0) continue;
          const w2 = ctx.world.vs[pm.vsIdx];
          const q = w2?.sx;
          if (w2 && q && q !== d && (q.ln === 1 || q.ln === 3)) {
            K.rs = w2;
            break;
          }
        }
      } else if (isAbyssKo) {
        for (const w2 of ctx.world.vs) {
          const q = w2.sx;
          if (q && q !== d && q.st === 'abyss' && !q.ko && q.hp > 0 && (q.ln === 1 || q.ln === 3) && Math.hypot(w2.m.position.x - p.x, w2.m.position.z - p.z) < 7) {
            K.rs = w2;
            break;
          }
        }
      } else if (d.isl >= 0) {
        for (const w2 of ctx.world.vs) {
          const q = w2.sx;
          if (q && q !== d && q.st === 'raid' && !q.ko && q.isl === d.isl && q.hp > 0 && (q.ln === 1 || q.ln === 3) && Math.hypot(w2.m.position.x - p.x, w2.m.position.z - p.z) < 7) {
            K.rs = w2;
            break;
          }
        }
      }
    }
  }
  if (K.rs && !K.rp) {
    K.rp = 1;
    if (arenaFxVis) ctx.cb.pop(p.x, p.z, '🤝 พยุงสหาย');
    const hs = K.rs.sx!;
    const rPv = isTowerKo ? ctx.towerArenaParties.find((x) => x.vsIdx === ctx.world.vs.indexOf(K.rs!)) : null;
    const rxPos = rPv ? rPv.x : K.rs.m.position.x;
    const rzPos = rPv ? rPv.z : K.rs.m.position.z;
    hs.ex += hs.lv * 3 + 10;
    if (arenaFxVis) {
      ctx.world.fx.wave(rxPos, rzPos, 0x7dffb0, 1.1, o[1] + 0.04);
      setTimeout(() => ctx.cb.pop(rxPos, rzPos, '💚 สามัคคี +EXP'), 350);
    }
    if (isTowerKo) {
      ctx.pushTowerLog(`🤝 ${hs.name || 'สหาย'} ช่วยพยุง ${d.name || 'ศิษย์'} เปิดรอยแยกมิติ`, 'heal');
    } else if (isAbyssKo) {
      ctx.cb.tk(`🤝 ศิษย์ #${ctx.eid(K.rs)} เข้าช่วยพยุงศิษย์ #${ctx.eid(v)} หนีออกจากวงล้อม`);
    } else {
      ctx.cb.tk(`🤝 ศิษย์ #${ctx.eid(K.rs)} เข้าช่วยพยุงศิษย์ #${ctx.eid(v)} หนีออกจากวงล้อม`, d.isl);
    }
  }
  if (!pz && K.rs && arenaFxVis && Math.random() < dt * 6) {
    const rPv = isTowerKo ? ctx.towerArenaParties.find((x) => x.vsIdx === ctx.world.vs.indexOf(K.rs!)) : null;
    const rxPos = rPv ? rPv.x : K.rs.m.position.x;
    const rzPos = rPv ? rPv.z : K.rs.m.position.z;
    const f = Math.random();
    ctx.world.fx.burst(rxPos + (p.x - rxPos) * f, o[1] + 0.7, rzPos + (p.z - rzPos) * f, 0x7dffb0, 1, 0.4, 0.07);
  }
  if (!pz) K.t += dt * (K.rs ? 2 : 1);
  if (K.rs) {
    K.rs.rsT = { x: p.x, z: p.z, k };
    if (!pz && (K.wv = (K.wv || 0) - dt) <= 0) {
      K.wv = 0.9;
      if (arenaFxVis) ctx.world.fx.wave(p.x, p.z, 0x7dffb0, 1.3, o[1] + 0.04);
    }
  }
  const islandCols = isTowerKo || isAbyssKo ? [] : (ctx.MG.userData.colliders as IslandCollider[] | undefined) || [];
  const aliveBoss = isTowerKo || isAbyssKo
    ? undefined
    : ctx.bms.find((b) => b.userData.i === d.isl && ctx.bossHP[d.isl][b.userData.k].hp > 0);
  if (!K.i) {
    K.i = 1;
    const ax = p.x - o[0];
    const az = p.z - o[2];
    const l = Math.hypot(ax, az) || 1;
    const r = isTowerKo
      ? Math.min(maxCrawlR, Math.max(l + 0.85, 1.85))
      : isAbyssKo
        ? Math.min(maxCrawlR, Math.max(l + 1.8, 3.0))
        : Math.min(3.1, Math.max(l + 1.2, 2.8));
    let tx = o[0] + (ax / l) * r;
    let tz = o[2] + (az / l) * r;
    for (const collider of islandCols) {
      const cdx = tx - collider.x;
      const cdz = tz - collider.z;
      const cd = Math.hypot(cdx, cdz);
      const minC = collider.r + 0.36;
      if (cd < minC && cd > 1e-4) {
        tx = collider.x + (cdx / cd) * minC;
        tz = collider.z + (cdz / cd) * minC;
      }
    }
    if (aliveBoss) {
      const bdx = tx - aliveBoss.position.x;
      const bdz = tz - aliveBoss.position.z;
      const bd = Math.hypot(bdx, bdz);
      if (bd < 1.05 && bd > 1e-4) {
        tx = aliveBoss.position.x + (bdx / bd) * 1.05;
        tz = aliveBoss.position.z + (bdz / bd) * 1.05;
      }
    }
    K.tx = tx;
    K.tz = tz;
    if (arenaFxVis) ctx.cb.pop(p.x, p.z, '💦');
  }
  if (a.bar) a.bar.visible = false;
  if (a.sw) a.sw.visible = false;
  if (a.swL) a.swL.visible = false;
  if (a.tur) a.tur.visible = false;
  let lg: THREE.Group | null = null;
  if (ctx.FAR) {
    a.grp.visible = false;
    lg = ctx.lodOf(a, d.ln < 0 ? 0xf4e8d0 : LN[d.ln].c);
    lg.visible = showKoBody;
    lg.position.copy(p);
    lg.scale.setScalar(0.76);
  } else {
    if (a.lod) a.lod.visible = false;
    a.grp.visible = showKoBody;
    a.grp.position.copy(p);
    a.grp.scale.setScalar(0.37);
  }
  if (K.ph === 0) {
    if (v.kr) ctx.disposeKr(v);
    const dx = (K.tx || p.x) - p.x;
    const dz = (K.tz || p.z) - p.z;
    const dd = Math.hypot(dx, dz);
    const crawlPhase = K.t * 7.2 + idx * 1.1;
    const isMovingCrawl = dd > 0.05;
    const enterRaw = Math.max(0, Math.min(1, K.t / 0.26));
    const enterU = enterRaw * (2 - enterRaw);
    const crawlAmp = isMovingCrawl ? enterU : enterU * 0.32;
    const s = Math.sin(crawlPhase) * crawlAmp;
    const c = Math.cos(crawlPhase) * crawlAmp;

    if (dd > 0.05) {
      let vx = dx / dd;
      let vz = dz / dd;
      for (const collider of islandCols) {
        const cdx = p.x - collider.x;
        const cdz = p.z - collider.z;
        const cd = Math.hypot(cdx, cdz);
        const avoidC = collider.r + 0.42;
        if (cd > 1e-4 && cd < avoidC) {
          const w = ((avoidC - cd) / avoidC) * 1.6;
          vx += (cdx / cd) * w;
          vz += (cdz / cd) * w;
        }
      }
      if (aliveBoss) {
        const bdx = p.x - aliveBoss.position.x;
        const bdz = p.z - aliveBoss.position.z;
        const bd = Math.hypot(bdx, bdz);
        if (bd > 1e-4 && bd < 1.15) {
          const w = ((1.15 - bd) / 1.15) * 1.8;
          vx += (bdx / bd) * w;
          vz += (bdz / bd) * w;
        }
      }
      const vl = Math.hypot(vx, vz) || 1;
      const pullSurge = 0.78 + 0.44 * Math.abs(Math.sin(crawlPhase));
      const baseCrawlSpd = Math.max(0.5, dd / Math.max(0.3, KCR - K.t));
      const stepDist = Math.min(dd, dt * baseCrawlSpd * pullSurge);
      p.x += (vx / vl) * stepDist;
      p.z += (vz / vl) * stepDist;
      if (isTowerKo || isAbyssKo) {
        const rC = Math.hypot(p.x - o[0], p.z - o[2]);
        if (rC > maxCrawlR) {
          p.x = o[0] + ((p.x - o[0]) / rC) * maxCrawlR;
          p.z = o[2] + ((p.z - o[2]) / rC) * maxCrawlR;
        }
      }
      turn(a.grp, Math.atan2(vx, vz), dt * 10);
    }
    // Sleek low panther/shinobi tactical crawl with diagonal limb coordination & torso twist
    const bodyPitchX = lerp(0.28, 1.18, enterU) + Math.abs(c) * 0.04;
    const bodyY = lerp(0, 0.105, enterU) + Math.abs(c) * 0.018;
    const bodyYaw = s * 0.16;
    const bodyRoll = -s * 0.09;
    if (a.body) {
      a.body.rotation.set(bodyPitchX, bodyYaw, bodyRoll);
      a.body.position.y = bodyY;
    }
    a.leg[0].rotation.x = lerp(0, -0.02, enterU) - s * 0.25;
    a.leg[1].rotation.x = lerp(0, -0.02, enterU) + s * 0.25;
    a.leg[0].rotation.z = -0.32 * enterU - Math.max(0, s) * 0.14;
    a.leg[1].rotation.z = 0.32 * enterU + Math.max(0, -s) * 0.14;

    const armBaseX = lerp(-0.2, -1.42, enterU);
    a.arm[0].rotation.set(
      armBaseX + s * 0.56,
      (0.18 + s * 0.16) * enterU,
      -0.34 * enterU - Math.max(0, -s) * 0.24
    );
    a.arm[1].rotation.set(
      armBaseX - s * 0.56,
      (-0.18 + s * 0.16) * enterU,
      0.34 * enterU + Math.max(0, s) * 0.24
    );
    if (a.forearm?.[0]) a.forearm[0].rotation.set((-0.42 - Math.max(0, -s) * 0.24) * enterU, 0, 0);
    if (a.forearm?.[1]) a.forearm[1].rotation.set((-0.42 - Math.max(0, s) * 0.24) * enterU, 0, 0);
    if (a.cp) {
      a.cpk = (a.cpk || 0) + (-0.36 - (a.cpk || 0)) * Math.min(1, dt * 8);
      a.cp.rotation.x = a.cpk + Math.sin(crawlPhase * 2) * 0.07;
    }
    if (a.blob) {
      a.blob.position.y = 0.014;
      a.blob.scale.setScalar(1.04);
    }
    if (arenaFxVis && isMovingCrawl && Math.random() < dt * 4.5) {
      ctx.world.fx.burst(p.x, o[1] + 0.14, p.z, K.rs ? 0x8ef5c8 : 0x9ed8ff, 1, 0.55, 0.048);
    }
    if (K.t >= KCR || (dd < 0.06 && K.t > 1.2)) {
      K.ph = 1;
      K.t = 0;
      const outX = p.x - o[0];
      const outZ = p.z - o[2];
      const outLen = Math.hypot(outX, outZ) || 1;
      const baseYaw = isTowerKo
        ? Math.atan2(-outX / outLen, -outZ / outLen)
        : Math.atan2(outX / outLen, outZ / outLen);
      let ryaw = baseYaw;
      let rx = p.x + Math.sin(ryaw) * 0.94;
      let rz = p.z + Math.cos(ryaw) * 0.94;
      for (let step = 0; step < 12; step++) {
        const candYaw = baseYaw + (step % 2 === 0 ? 1 : -1) * Math.ceil(step / 2) * (Math.PI / 6);
        const crx = p.x + Math.sin(candYaw) * 0.94;
        const crz = p.z + Math.cos(candYaw) * 0.94;
        const outR = Math.hypot(crx - o[0], crz - o[2]);
        const hitCol = isTowerKo || isAbyssKo
          ? false
          : ctx.mgHandle.colliders.some(
              (col) => Math.hypot(col.x - o[0], col.z - o[2]) <= 5.5 && Math.hypot(crx - col.x, crz - col.z) < col.r + 0.36
            );
        if (!hitCol && outR <= maxRiftR) {
          ryaw = candYaw;
          rx = crx;
          rz = crz;
          break;
        }
      }
      K.ryaw = ryaw;
      K.rx = rx;
      K.rz = rz;
    }
  } else if (K.ph === 1) {
    if (K.rx == null || K.rz == null || K.ryaw == null) {
      const outX = p.x - o[0];
      const outZ = p.z - o[2];
      const outLen = Math.hypot(outX, outZ) || 1;
      const ryaw = isTowerKo
        ? Math.atan2(-outX / outLen, -outZ / outLen)
        : Math.atan2(outX / outLen, outZ / outLen);
      K.ryaw = ryaw;
      K.rx = p.x + Math.sin(ryaw) * 0.94;
      K.rz = p.z + Math.cos(ryaw) * 0.94;
    }
    if (!v.kr) {
      const g = ctx.buildRiftChannelGroup(col);
      ctx.scene.add(g);
      v.kr = g;
      if (arenaFxVis) {
        ctx.world.fx.wave(p.x, p.z, 0x7c3aed, 0.9, o[1] + 0.05);
        ctx.cb.sfx('warp', p.x, p.z, { vol: 0.65 });
        ctx.cb.pop(p.x, p.z, '🌀 นั่งร่ายเปิดรอยแยกมิติ...');
      }
    }
    const g = v.kr;
    g.visible = arenaFxVis;
    const u = g.userData;
    const chanFrac = Math.min(1, K.t / KMD);
    const openFrac = Math.min(1, 0.18 + 0.82 * Math.pow(Math.min(1, chanFrac * 2.2), 0.65));
    const { sitIn, coilU } = ctx.poseRiftChannel(a, dt, k, idx, chanFrac, true);
    u.caster.position.set(p.x, o[1] + 0.05, p.z);
    u.caster.scale.setScalar((0.45 + 0.55 * sitIn) * (1 - coilU * 0.08 + 0.04 * Math.sin(k * 4.2)));
    (u.m1.material as THREE.MeshBasicMaterial).opacity = 0.56 * sitIn;
    (u.m2.material as THREE.MeshBasicMaterial).opacity = 0.45 * sitIn;
    u.rift.position.set(K.rx, o[1] + 0.78, K.rz);
    u.rift.rotation.y = K.ryaw;
    if (arenaFxVis) ctx.world.fx.animateDimensionalRiftGroup(u.rift, dt, openFrac, 1);

    turn(a.grp, K.ryaw, dt * 10);
    if (arenaFxVis && !ctx.FAR && Math.random() < dt * (coilU > 0.2 ? 3 : 6.5)) {
      const f = Math.random();
      const hx = p.x + Math.sin(K.ryaw) * 0.24;
      const hz = p.z + Math.cos(K.ryaw) * 0.24;
      ctx.world.fx.burst(
        hx + (K.rx - hx) * f,
        o[1] + 0.42 + 0.36 * f,
        hz + (K.rz - hz) * f,
        0x8b5cf6,
        1,
        0.55,
        0.055
      );
    }
    if (K.t >= KMD) {
      K.ph = 2;
      K.t = 0;
      K.enterX = p.x;
      K.enterZ = p.z;
      if (arenaFxVis) ctx.cb.pop(p.x, p.z, '🌀 เข้าสู่รอยแยกมิติ');
    }
  } else {
    const enterFrac = Math.min(1, K.t / KENTER);
    const ex0 = K.enterX ?? p.x;
    const ez0 = K.enterZ ?? p.z;
    const rx = K.rx ?? p.x;
    const rz = K.rz ?? p.z;
    const ryaw = K.ryaw ?? 0;
    const pose = ctx.poseRiftEnter(a, dt, enterFrac);
    p.x = ex0 + (rx - ex0) * pose.pathT;
    p.z = ez0 + (rz - ez0) * pose.pathT;
    const liftY = o[1] + pose.liftOff;
    if (ctx.FAR && lg) {
      lg.position.set(p.x, liftY, p.z);
      lg.scale.setScalar(0.76 * pose.scaleMul);
      lg.visible = showKoBody && pose.visible;
    } else {
      a.grp.position.set(p.x, liftY, p.z);
      a.grp.scale.setScalar(0.37 * pose.scaleMul);
      a.grp.visible = showKoBody && pose.visible;
      turn(a.grp, ryaw, dt * 14);
    }
    if (enterFrac >= 0.80 && !K.swallowFx) {
      K.swallowFx = true;
      if (arenaFxVis) {
        ctx.world.fx.wave(rx, rz, col, 0.9, o[1] + 0.06);
        ctx.world.fx.burst(rx, o[1] + 0.76, rz, col, 8, 1.2, 0.06);
        ctx.cb.sfx('warp', rx, rz, { vol: 0.7 });
      }
    }
    if (v.kr) {
      v.kr.visible = arenaFxVis;
      const u = v.kr.userData;
      const cFade = Math.max(0, 1 - Math.max(0, (enterFrac - 0.32) / 0.52));
      u.caster.scale.setScalar(Math.max(0.05, cFade * 0.96));
      (u.m1.material as THREE.MeshBasicMaterial).opacity = 0.62 * cFade;
      (u.m2.material as THREE.MeshBasicMaterial).opacity = 0.48 * cFade;
      u.rift.position.set(rx, o[1] + 0.78, rz);
      u.rift.rotation.y = ryaw;
      if (arenaFxVis) ctx.world.fx.animateDimensionalRiftGroup(u.rift, dt, 1.0, 1);
    }
    if (K.t >= KENTER) {
      a.grp.visible = false;
      if (a.lod) a.lod.visible = false;
      a.grp.scale.setScalar(0.37);
      a.grp.rotation.set(0, a.grp.rotation.y, 0);
      if (a.lod) a.lod.scale.setScalar(0.76);
      if (a.body) {
        a.body.rotation.set(0, 0, 0);
        a.body.position.y = 0;
      }
      a.leg[0].rotation.set(0, 0, 0);
      a.leg[1].rotation.set(0, 0, 0);
      a.arm[0].rotation.set(0, 0, 0);
      a.arm[1].rotation.set(0, 0, 0);
      if (a.cp) {
        a.cpk = 0;
        a.cp.rotation.x = 0.1;
      }
      if (a.forearm?.[0]) a.forearm[0].rotation.set(0, 0, 0);
      if (a.forearm?.[1]) a.forearm[1].rotation.set(0, 0, 0);
      if (a.blob) {
        a.blob.visible = true;
        a.blob.position.y = 0.014;
        a.blob.scale.setScalar(0.84);
      }
      if (arenaFxVis) ctx.world.fx.dimensionalRift(rx, o[1] + 0.78, rz, ryaw, col, 0.34, 0.94, 1.0);
      if (isTowerKo) {
        for (const ev of ctx.towerArenaEnemies) {
          if (ev.despawnMode === 'wait_ko_portal' && ev.koOwnerVsIdx === idx) {
            ev.portalClosed = true;
            ev.portalClosingT = arenaFxVis ? 0.42 : 0.04;
          }
        }
      }
      ctx.disposeKr(v);
      ctx.koWarp(v);
    }
  }
}

export function applyDiscipleStrikeHelper(
  ctx: RaidRuntimeContext,
  v: VillagerEntity,
  d: DiscipleData,
  moveId: number,
  isFinisher: boolean,
  preferredTarget: THREE.Object3D | null | undefined,
  raiders: VillagerEntity[],
  activeSkill?: LineageSkillDef | null,
  chargedSpecial?: WeaponSpecialAttack | null,
  chargeStepDmgRatio?: number,
  applyChargeUtility = true
): void {
  const i = d.isl;
  if (i < 0 || i >= ctx.IS.length) return;
  v.lastCombatAt = ctx.frTime;
  const mn = ctx.MN[i].filter((m) => m.hp > 0);
  const bs = ctx.bossHP[i].filter((b) => b.hp > 0);
  if (!mn.length && !bs.length) return;

  const ownerVsIdx = ctx.world.vs.indexOf(v);
  const mult = ctx.getExpMult();
  const gv = ctx.IS[i].gv;
  const sup = raiders.reduce((n, r) => n + (r.sx?.ln === 3 ? 1 : r.sx?.ln === 9 ? 0.5 : 0), 0);
  const art = raiders.filter((r) => r.sx?.ln === 4 || r.sx?.ln === 5 || r.sx?.ln === 8).length;
  const buf = 1 + Math.min(0.4, 0.08 * sup);
  const teamAtkBuff = raiders.some((r) => (r.teamAtkBuffT || 0) > 0) ? 1.28 : 1;

  const wProf = getWeaponCombatProfile(d);
  const catPerk = getWeaponCategoryPerk(getDiscipleWeaponCategory(d));
  const s = ctx.getEffectiveStats(d);
  const spdVal = Math.max(0, s[3] || 0);
  const mhpSelf = ctx.maxHpOf(d);
  const stackBonus = ctx.getCombatStackBonuses(d.ln, v.combatStacks);
  const berserk = ctx.getBerserkScale(d.ln, d.hp, mhpSelf);

  const critChance =
    (d.ln === 0
      ? 0.16 + (0.28 * spdVal) / (spdVal + 360)
      : d.ln === 11
      ? 0.2 + (0.3 * spdVal) / (spdVal + 360)
      : d.ln === 7
      ? 0.14 + (0.18 * spdVal) / (spdVal + 420)
      : d.ln === 10
      ? 0.12 + (0.22 * spdVal) / (spdVal + 400)
      : 0.04 + (0.14 * spdVal) / (spdVal + 460)) +
    (!activeSkill ? wProf.critBonus : 0) +
    catPerk.critBonus +
    ctx.bfCritBonus(d) +
    0.04 * Math.max(0, d.t || 0) +
    stackBonus.crit +
    berserk.crit +
    (activeSkill?.critBonus || 0) +
    (chargedSpecial ? (chargedSpecial.critBonus || 0) + 0.22 : 0);
  const isCrit =
    !!(d.jb && d.jb > 0 && d.jb-- > 0) ||
    !!activeSkill?.guaranteeCrit ||
    !!chargedSpecial?.guaranteeCrit ||
    Math.random() < critChance;
  const critMul = (d.ln === 0 || d.ln === 11 ? 2.15 : d.ln === 10 ? 2.05 : 1.85) + catPerk.critDmgAdd;
  const hulkBasicMul = !activeSkill && !chargedSpecial && (v.hulkFormT || 0) > 0 ? 1.25 : 1;
  const moveMul = activeSkill
    ? activeSkill.mul
    : chargedSpecial
    ? chargedSpecial.mul * 1.45 * wProf.dmgMul * catPerk.basicDmgMul * (chargeStepDmgRatio ?? 1)
    : (MV[moveId]?.k || 1) * (isFinisher ? 1.25 : 1) * wProf.dmgMul * catPerk.basicDmgMul * hulkBasicMul;
  const combatAtk = activeSkill ? ctx.getSkillPowerStat(d, s) : ctx.getCombatAtkStat(d, s);
  const swordUltScale =
    d.ln === 0 && activeSkill?.slot === 'ult' ? 1 + 0.07 * Math.min(5, v.combatStacks || 0) : 1;
  const berserkActiveMul =
    berserk.atkMul * (activeSkill?.berserkScalePct ? 1 + activeSkill.berserkScalePct * berserk.missing : 1);
  const baseVal =
    combatAtk *
    buf *
    teamAtkBuff *
    ctx.bfm(d) *
    moveMul *
    berserkActiveMul *
    swordUltScale *
    (isCrit ? critMul : 1);

  // Class combat stacks update (Sword Qi ln=0, Lance Momentum ln=7, Gun Heat ln=8, Hulk Rage ln=12)
  if (d.ln === 0) {
    if (activeSkill?.slot === 'ult') {
      v.combatStacks = 0;
    } else {
      const gain = activeSkill?.slot === 's2' ? 2 : 1;
      v.combatStacks = Math.min(5, (v.combatStacks || 0) + gain);
    }
  } else if (d.ln === 7 || d.ln === 8 || d.ln === 12) {
    v.combatStacks = Math.min(5, (v.combatStacks || 0) + 1);
  }

  // Weapon-based & สายช่าง basic attack repair/heal
  if (!activeSkill && !chargedSpecial) {
    const selfHealBase = (wProf.selfHealPct || 0) + (d.ln === 5 ? 0.025 : 0);
    if (selfHealBase > 0) {
      const gain = mhpSelf * selfHealBase * catPerk.healMul;
      const actualGain = Math.min(Math.max(0, mhpSelf - d.hp), gain);
      d.hp = Math.min(mhpSelf, d.hp + gain);
      if (actualGain > 0) ctx.addCombatHeal(d, actualGain);
    }
    const teamHealBase = (wProf.teamHealPct || 0) + catPerk.teamHealOnHitPct + (d.ln === 5 ? 0.02 : 0);
    if (teamHealBase > 0 && raiders.length) {
      let lowest: VillagerEntity | null = null;
      let lowestRatio = 1.01;
      for (const r of raiders) {
        const rd = r.sx;
        if (!rd || rd.ko) continue;
        const rMax = Math.max(1, ctx.maxHpOf(rd));
        const ratio = rd.hp / rMax;
        if (ratio < lowestRatio) {
          lowestRatio = ratio;
          lowest = r;
        }
      }
      if (lowest?.sx && lowestRatio < 0.995) {
        const lmhp = ctx.maxHpOf(lowest.sx);
        const gain = lmhp * teamHealBase * catPerk.healMul;
        const actualGain = Math.min(Math.max(0, lmhp - lowest.sx.hp), gain);
        lowest.sx.hp = Math.min(lmhp, lowest.sx.hp + gain);
        if (actualGain > 0) ctx.addCombatHeal(d, actualGain);
      }
    }
  }

  // Apply utility effects from active skills or weapon charged specials (only once per charged combo)
  const utilSrc = activeSkill || (applyChargeUtility ? chargedSpecial : null);
  if (utilSrc) {
    if (utilSrc.selfHealPct) {
      const heal = mhpSelf * utilSrc.selfHealPct * catPerk.healMul;
      const actualHeal = Math.min(Math.max(0, mhpSelf - d.hp), heal);
      d.hp = Math.min(mhpSelf, d.hp + heal);
      if (actualHeal > 0) ctx.addCombatHeal(d, actualHeal);
      if (heal >= 1) ctx.cb.pop(v.m.position.x, v.m.position.z, `💚+${Math.round(heal)}`);
    }
    if (utilSrc.teamHealPct) {
      let totalHealed = 0;
      for (const r of raiders) {
        const rd = r.sx;
        if (!rd || rd.ko) continue;
        const mhp = ctx.maxHpOf(rd);
        const gain = mhp * utilSrc.teamHealPct * catPerk.healMul;
        const actualGain = Math.min(Math.max(0, mhp - rd.hp), gain);
        rd.hp = Math.min(mhp, rd.hp + gain);
        totalHealed += actualGain;
      }
      if (totalHealed > 0) ctx.addCombatHeal(d, totalHealed);
      if (totalHealed >= 1) ctx.cb.pop(v.m.position.x, v.m.position.z, `💚 ฮีลทีม +${Math.round(utilSrc.teamHealPct * catPerk.healMul * 100)}%`);
    }
    if (utilSrc.shieldSec) {
      if (activeSkill?.teamShield) {
        for (const r of raiders) {
          if (r.sx && !r.sx.ko) r.shieldT = Math.max(r.shieldT || 0, utilSrc.shieldSec);
        }
        v.shieldT = Math.max(v.shieldT || 0, utilSrc.shieldSec);
        ctx.cb.pop(v.m.position.x, v.m.position.z, '🛡️ เกราะปราณทั้งทีม!');
      } else {
        v.shieldT = Math.max(v.shieldT || 0, utilSrc.shieldSec);
        ctx.cb.pop(v.m.position.x, v.m.position.z, chargedSpecial ? '🛡️ เกราะอาวุธ' : '🛡️ เกราะกายา');
      }
    }
    if (utilSrc.teamAtkBuffSec) {
      for (const r of raiders) {
        if (r.sx && !r.sx.ko) {
          r.teamAtkBuffT = Math.max(r.teamAtkBuffT || 0, utilSrc.teamAtkBuffSec);
        }
      }
      v.teamAtkBuffT = Math.max(v.teamAtkBuffT || 0, utilSrc.teamAtkBuffSec);
      ctx.cb.pop(v.m.position.x, v.m.position.z, '🔥 บัฟทีม +28%');
    }
    if (activeSkill) {
      if (activeSkill.regenPct && activeSkill.regenSec) {
        const targetsHoT = activeSkill.teamRegen ? raiders : [v];
        for (const r of targetsHoT) {
          if (!r.sx || r.sx.ko) continue;
          r.regenT = Math.max(r.regenT || 0, activeSkill.regenSec);
          r.regenPerSec = Math.max(r.regenPerSec || 0, ctx.maxHpOf(r.sx) * activeSkill.regenPct * catPerk.healMul);
        }
        ctx.cb.pop(v.m.position.x, v.m.position.z, activeSkill.teamRegen ? '🌿 ฟื้นฟูทีมต่อเนื่อง!' : '🌿 ฟื้นฟูต่อเนื่อง!');
      }
      if (activeSkill.blinkBehind && preferredTarget) {
        const oi = ctx.IS[i].p;
        const fromX = v.m.position.x;
        const fromZ = v.m.position.z;
        const bp = computeBlinkBehindPos(fromX, fromZ, preferredTarget.position.x, preferredTarget.position.z, 1.05);
        const relX = bp.x - oi[0];
        const relZ = bp.z - oi[2];
        const relR = Math.hypot(relX, relZ);
        const maxR = 3.65;
        const destX = relR > maxR ? oi[0] + (relX / relR) * maxR : bp.x;
        const destZ = relR > maxR ? oi[2] + (relZ / relR) * maxR : bp.z;
        v.m.position.x = destX;
        v.m.position.z = destZ;
        v.m.rotation.y = bp.yaw;
        if (v.av2) {
          v.av2.grp.position.set(destX, v.m.position.y, destZ);
          v.av2.grp.rotation.y = bp.yaw;
        }
        if (ctx.v === 1 && !ctx.FAR && !ctx.cb.getPaused()) {
          ctx.world.fx.wave(fromX, fromZ, 0x7c3aed, 0.9, oi[1] + 0.08);
          ctx.world.fx.burst(fromX, oi[1] + 0.45, fromZ, 0x3b0764, 7, 1.35, 0.08);
          ctx.world.fx.wave(destX, destZ, 0xc084fc, 0.95, oi[1] + 0.08);
          ctx.world.fx.burst(destX, oi[1] + 0.45, destZ, 0xa855f7, 7, 1.35, 0.075);
          ctx.cb.sfx('warp', destX, destZ, { vol: 0.48, pitch: 1.38 });
        }
        ctx.cb.pop(destX, destZ, '🌑 วาปเงา!');
      }
      if (activeSkill.dodgeBonusPct && activeSkill.dodgeBonusSec) {
        v.dodgeBuffT = Math.max(v.dodgeBuffT || 0, activeSkill.dodgeBonusSec);
        v.dodgeBuffPct = Math.max(v.dodgeBuffPct || 0, activeSkill.dodgeBonusPct);
        ctx.cb.pop(v.m.position.x, v.m.position.z, `💨 เร้นเงาหลบ +${Math.round(activeSkill.dodgeBonusPct * 100)}%`);
      }
      if (activeSkill.stealthSec) {
        v.stealthT = Math.max(v.stealthT || 0, activeSkill.stealthSec);
        if (ctx.v === 1 && !ctx.FAR && !ctx.cb.getPaused()) {
          ctx.world.fx.burst(v.m.position.x, v.m.position.y + 0.45, v.m.position.z, 0x4c1d95, 8, 1.25, 0.085);
        }
        ctx.cb.pop(v.m.position.x, v.m.position.z, `👻 เร้นเงาหายตัว ${activeSkill.stealthSec.toFixed(1)} วิ`);
      }
      if (activeSkill.reflectPct && activeSkill.reflectSec) {
        v.reflectT = Math.max(v.reflectT || 0, activeSkill.reflectSec);
        v.reflectPct = Math.max(v.reflectPct || 0, activeSkill.reflectPct);
        ctx.cb.pop(v.m.position.x, v.m.position.z, `🪞 สะท้อน ${Math.round(activeSkill.reflectPct * 100)}%`);
      }
      if (activeSkill.dashThrough && preferredTarget) {
        const oi = ctx.IS[i].p;
        const fromX = v.m.position.x;
        const fromZ = v.m.position.z;
        const dp = computeDashThroughPos(fromX, fromZ, preferredTarget.position.x, preferredTarget.position.z, 1.65);
        const relX = dp.x - oi[0];
        const relZ = dp.z - oi[2];
        const relR = Math.hypot(relX, relZ);
        const maxR = 3.65;
        const destX = relR > maxR ? oi[0] + (relX / relR) * maxR : dp.x;
        const destZ = relR > maxR ? oi[2] + (relZ / relR) * maxR : dp.z;
        v.m.position.x = destX;
        v.m.position.z = destZ;
        v.m.rotation.y = dp.yaw;
        if (v.av2) {
          v.av2.grp.position.set(destX, v.m.position.y, destZ);
          v.av2.grp.rotation.y = dp.yaw;
        }
        // Damage any raid minions sliced along the lightning dash line
        const lineDmg = Math.max(1, ctx.getSkillPowerStat(d) * 0.65 * teamAtkBuff * ctx.bfm(d));
        for (const mm of ctx.mnm) {
          if (mm.userData.i !== i) continue;
          const mEnt = ctx.MN[i]?.[mm.userData.k];
          if (!mEnt || mEnt.hp <= 0) continue;
          if (pointToSegmentDistSq(mm.position.x, mm.position.z, fromX, fromZ, destX, destZ) <= 0.9 * 0.9) {
            const dealtL = Math.min(mEnt.hp, lineDmg);
            mEnt.hp = Math.max(0, mEnt.hp - lineDmg);
            mEnt.lastCombatT = ctx.frTime;
            ctx.addCombatDmg(d, dealtL);
            if (mEnt.hp <= 0) {
              mEnt.rs = getMinionRespawnSec(i);
              ctx.recordSectProgress('slay', 1);
            }
          }
        }
        if (ctx.v === 1 && !ctx.FAR && !ctx.cb.getPaused()) {
          ctx.world.fx.lightningDashStreak(fromX, fromZ, destX, destZ, oi[1], 0x38bdf8);
          ctx.cb.sfx('warp', destX, destZ, { vol: 0.46, pitch: 1.58 });
        }
        ctx.cb.pop(destX, destZ, '⚡ พุ่งทวนทะลวง!');
      }
      if (activeSkill.zoneKind && activeSkill.zoneSec && ctx.activeGroundZones) {
        const oi = ctx.IS[i].p;
        const zx =
          activeSkill.zoneKind === 'seal_bell' || activeSkill.zoneKind === 'herb_mist'
            ? v.m.position.x
            : preferredTarget
            ? preferredTarget.position.x
            : v.m.position.x;
        const zz =
          activeSkill.zoneKind === 'seal_bell' || activeSkill.zoneKind === 'herb_mist'
            ? v.m.position.z
            : preferredTarget
            ? preferredTarget.position.z
            : v.m.position.z;
        const zr = activeSkill.zoneRadius || (activeSkill.zoneKind === 'seal_bell' || activeSkill.zoneKind === 'herb_mist' ? 2.45 : 1.9);
        const zId = `raid:${i}:${activeSkill.zoneKind}:${ctx.eid(v)}`;
        upsertGroundZone(ctx.activeGroundZones, {
          id: zId,
          kind: activeSkill.zoneKind,
          islandKey: String(i),
          ownerVsIdx: ctx.eid(v),
          x: zx,
          y: oi[1],
          z: zz,
          radius: zr,
          rem: activeSkill.zoneSec,
          tickCd: 0.35,
          power: Math.max(
            1,
            ctx.getSkillPowerStat(d) *
              (activeSkill.zoneKind === 'seal_bell' || activeSkill.zoneKind === 'herb_mist' ? 0.14 : 0.42) *
              teamAtkBuff
          ),
        });
        if (ctx.v === 1 && !ctx.FAR && i === ctx.vi) {
          ctx.world.fx.spawnGroundZone(zId, activeSkill.zoneKind, zx, oi[1], zz, zr, activeSkill.zoneSec);
        }
        ctx.cb.pop(
          zx,
          zz,
          activeSkill.zoneKind === 'fire_pool'
            ? '🔥 บ่อเพลิง!'
            : activeSkill.zoneKind === 'storm_field'
            ? '⚡ วงพายุสายฟ้า!'
            : activeSkill.zoneKind === 'herb_mist'
            ? '🌸 หมอกโอสถหยก!'
            : '🔔 โดมระฆังทอง!'
        );
      }
      if (activeSkill.summonKind && activeSkill.summonSec && ctx.activeCompanions) {
        const oi = ctx.IS[i].p;
        const cx =
          activeSkill.summonKind === 'swords'
            ? v.m.position.x
            : v.m.position.x + (activeSkill.summonKind === 'turret' ? 0.85 : -0.75);
        const cz = activeSkill.summonKind === 'swords' ? v.m.position.z : v.m.position.z + 0.55;
        const cId = `raid-c:${i}:${activeSkill.summonKind}:${ctx.eid(v)}`;
        upsertCompanion(ctx.activeCompanions, {
          id: cId,
          kind: activeSkill.summonKind,
          islandKey: String(i),
          ownerVsIdx: ctx.eid(v),
          x: cx,
          y: oi[1],
          z: cz,
          rem: activeSkill.summonSec,
          fireCd: 0.45,
          power: Math.max(1, ctx.getSkillPowerStat(d) * 0.48 * teamAtkBuff * ctx.bfm(d)),
        });
        if (ctx.v === 1 && !ctx.FAR && i === ctx.vi) {
          ctx.world.fx.spawnCompanionUnit(cId, activeSkill.summonKind, cx, oi[1], cz, activeSkill.summonSec);
        }
        ctx.cb.pop(
          cx,
          cz,
          activeSkill.summonKind === 'turret'
            ? '⚙️ ป้อมกล!'
            : activeSkill.summonKind === 'swords'
            ? '🗡️ กระบี่บิน!'
            : '🤖 โดรนซ่อม!'
        );
      }
      if (activeSkill.tauntPull) {
        const oi = ctx.IS[i].p;
        const txP = v.m.position.x;
        const tzP = v.m.position.z;
        for (const mm of ctx.mnm) {
          if (mm.userData.i !== i) continue;
          const dx = txP - mm.position.x;
          const dz = tzP - mm.position.z;
          const dd = Math.hypot(dx, dz);
          if (dd > 1.25 && dd <= 4.8) {
            const pull = Math.min(dd - 1.05, 1.55);
            mm.position.x += (dx / dd) * pull;
            mm.position.z += (dz / dd) * pull;
          }
        }
        if (ctx.v === 1 && !ctx.FAR && i === ctx.vi) {
          ctx.world.fx.wave(txP, tzP, 0xfbbf24, 2.55, oi[1] + 0.12);
          ctx.world.fx.burst(txP, oi[1] + 0.55, tzP, 0xfde047, 8, 1.6, 0.075);
        }
        ctx.cb.pop(txP, tzP, '🛡️ ดึงดูดยั่วยุ!');
      }
      if (activeSkill.backstepBarrage && preferredTarget) {
        const oi = ctx.IS[i].p;
        const fromX = v.m.position.x;
        const fromZ = v.m.position.z;
        const bp = computeBackstepPos(fromX, fromZ, preferredTarget.position.x, preferredTarget.position.z, 1.35);
        const relX = bp.x - oi[0];
        const relZ = bp.z - oi[2];
        const relR = Math.hypot(relX, relZ);
        const maxR = 3.65;
        v.m.position.x = relR > maxR ? oi[0] + (relX / relR) * maxR : bp.x;
        v.m.position.z = relR > maxR ? oi[2] + (relZ / relR) * maxR : bp.z;
        v.m.rotation.y = bp.yaw;
        if (v.av2) {
          v.av2.grp.position.set(v.m.position.x, v.m.position.y, v.m.position.z);
          v.av2.grp.rotation.y = bp.yaw;
        }
        if (ctx.v === 1 && !ctx.FAR && i === ctx.vi) {
          ctx.world.fx.burst(fromX, oi[1] + 0.35, fromZ, 0xf59e0b, 6, 1.5, 0.07);
          ctx.world.fx.wave(fromX, fromZ, 0xfb923c, 0.85, oi[1] + 0.08);
        }
        ctx.cb.pop(v.m.position.x, v.m.position.z, '🔫 ถอยฉากยิงรัว!');
      }
      if (activeSkill.counterShockwave) {
        const oi = ctx.IS[i].p;
        const ox = v.m.position.x;
        const oz = v.m.position.z;
        for (const mm of ctx.mnm) {
          if (mm.userData.i !== i) continue;
          const dx = mm.position.x - ox;
          const dz = mm.position.z - oz;
          const dd = Math.hypot(dx, dz);
          if (dd > 0.05 && dd <= 2.65) {
            const push = 0.72 * (1 - dd / 3.0);
            const nx = mm.position.x + (dx / dd) * push;
            const nz = mm.position.z + (dz / dd) * push;
            const rdx = nx - oi[0];
            const rdz = nz - oi[2];
            const rr = Math.hypot(rdx, rdz);
            mm.position.x = rr > 3.65 ? oi[0] + (rdx / rr) * 3.65 : nx;
            mm.position.z = rr > 3.65 ? oi[2] + (rdz / rr) * 3.65 : nz;
          }
        }
        if (ctx.v === 1 && !ctx.FAR && i === ctx.vi) {
          ctx.world.fx.wave(ox, oz, 0xfbbf24, 1.55, oi[1] + 0.1);
          ctx.world.fx.burst(ox, oi[1] + 0.45, oz, 0xfde68a, 7, 1.85, 0.07);
        }
        ctx.cb.pop(ox, oz, '💥 คลื่นหมัดกระแทก!');
      }
      if (activeSkill.berserkImmuneSec) {
        v.berserkImmuneT = Math.max(v.berserkImmuneT || 0, activeSkill.berserkImmuneSec);
        if (ctx.v === 1 && !ctx.FAR && i === ctx.vi) {
          ctx.world.fx.wave(v.m.position.x, v.m.position.z, 0xff4d1c, 1.35, v.m.position.y + 0.1);
          ctx.world.fx.burst(v.m.position.x, v.m.position.y + 0.5, v.m.position.z, 0xff6b35, 10, 1.7, 0.08);
        }
        ctx.cb.pop(v.m.position.x, v.m.position.z, '🔥 อมตะคลั่ง!');
      }
      if (activeSkill.turretOverdriveSec) {
        v.turretOverdriveT = Math.max(v.turretOverdriveT || 0, activeSkill.turretOverdriveSec);
        v.turretFireCd = 0.05;
        ctx.cb.pop(v.m.position.x, v.m.position.z, '⚙️ ป้อมกลยิงรัว!');
      }
      if (activeSkill.cdRefundOnCritPct && isCrit && v.skCds) {
        const kit = LINEAGE_KITS[d.ln];
        const sIdx = kit?.actives.findIndex((x) => x.slot === activeSkill.slot) ?? -1;
        if (sIdx >= 0 && v.skCds[sIdx] > 0) {
          v.skCds[sIdx] = Math.max(0, v.skCds[sIdx] * (1 - activeSkill.cdRefundOnCritPct));
          ctx.cb.pop(v.m.position.x, v.m.position.z, '⚡ ลดคูลดาวน์คริ!');
        }
      }
      if (activeSkill.cdRefundAllPct) {
        for (const r of raiders) {
          if (!r.sx || r.sx.ko || !r.skCds) continue;
          for (let si = 0; si < 3; si++) {
            if (r.skCds[si] > 0) r.skCds[si] = Math.max(0, r.skCds[si] * (1 - activeSkill.cdRefundAllPct));
          }
        }
        ctx.cb.pop(v.m.position.x, v.m.position.z, `⏳ เร่ง CD ทีม -${Math.round(activeSkill.cdRefundAllPct * 100)}%`);
      }
      if (activeSkill.transformSec) {
        v.hulkFormT = Math.max(v.hulkFormT || 0, activeSkill.transformSec);
        v.hulkScale = activeSkill.transformScale || 1.52;
        ctx.cb.pop(v.m.position.x, v.m.position.z, '💚 แปลงร่างยักษ์มรกต!');
        if (ctx.v === 1 && !ctx.FAR && i === ctx.vi) {
          ctx.world.fx.statusProcFx('hulkTransform', v.m.position.x, v.m.position.y + 0.5, v.m.position.z, 1.15);
          ctx.cb.sfx('proc_hulk', v.m.position.x, v.m.position.z, { vol: 0.92 });
        }
      }
    }
  }

  const hits = activeSkill
    ? Math.max(1, activeSkill.hits || 1)
    : chargedSpecial
    ? chargeStepDmgRatio != null
      ? 1
      : Math.max(1, chargedSpecial.hits || 1)
    : 1;
  const hitPrefix = isCrit ? '💥' : activeSkill ? activeSkill.icon : chargedSpecial ? chargedSpecial.icon : isFinisher ? '⚔️' : '';
  const dmgStyle: 'crit' | 'skill' | 'player' =
    isCrit ? 'crit' : activeSkill?.slot === 'ult' || !!chargedSpecial ? 'skill' : 'player';

  const armorPen = Math.min(
    0.8,
    catPerk.armorPenPct + stackBonus.armorPen + (activeSkill?.armorPenPct || 0) + (chargedSpecial ? 0.25 : 0)
  );
  const zoneScale = ctx.st.m[i] || 1;
  const hitMinion = mn.length > 0 && (d.fm || !bs.length);
  const dotBasePower = combatAtk * buf * teamAtkBuff * ctx.bfm(d);
  const lifestealRate = (d.ln === 10 ? 0.08 : 0) + (activeSkill?.lifestealPct || 0);
  const canShowPop = ctx.v === 1 && !ctx.FAR && i === ctx.vi;

  if (hitMinion) {
    let pk = 0;
    const onMinionKill = (mIdx: number) => {
      pk++;
      ctx.recordSectProgress('slay', 1);
      const mnEnt = ctx.MN[i]?.[mIdx];
      const meta = getRaidMinionTierMeta(mnEnt?.grade, mIdx);
      const isElite = meta.isElite;
      ctx.grantDiscipleExp(v, 3.5 * (i + 1) * (1 + 0.08 * Math.max(0, d.t || 0)) * meta.expMul);
      for (const rv of ctx.world.vs) {
        if (rv.sx && rv.sx.st === 'raid' && rv.sx.isl === i && !rv.sx.ko) {
          ctx.advanceDiscipleQuest(rv, 'kill', 1, i);
        }
      }
      const esChance = meta.grade === 'brutal' ? 0.07 : meta.grade === 'fierce' ? 0.025 : 0;
      if (esChance > 0 && i >= 1 && Math.random() < esChance) {
        ctx.st.es += 1;
      }
      const maxDrop = meta.grade === 'brutal' ? 0.72 : isElite ? 0.56 : 0.28;
      const baseDrop = Math.max(0.05, (isElite ? 0.34 : 0.15) + meta.dropBonus);
      const gearDropChance = Math.min(maxDrop, baseDrop * Math.min(1.8, ctx.dmul()));
      if (Math.random() < gearDropChance) {
        const zMin = zoneUnlockLv(i);
        const zMax = Math.max(zMin, zoneUnlockLv(i + 1) - 1);
        const dropGear = rollMonsterDropGear({
          monsterLvMin: zMin,
          monsterLvMax: zMax,
          rank: isElite ? 'elite' : 'normal',
          zoneIdx: i,
          worldTier: ctx.st.wt || 0,
          focusLineage: d.ln >= 0 ? d.ln : null,
        });
        const res = ctx.autoLootAndEquipGear(dropGear, v, { silent: false });
        if (res.upgraded) {
          if (dropGear.rarity >= 2) {
            ctx.cb.toast(
              `⬆️ ${res.equippedName} สวม${GEAR_SLOT_SHORT[dropGear.slot]}ใหม่ ${dropGear.icon} ${dropGear.name} [${GEAR_RARITY_NAME[dropGear.rarity]} Lv.${dropGear.lv}]!`
            );
          }
          ctx.cb.tk(
            `⬆️ ${res.equippedName} สวมดรอป ${dropGear.icon} ${dropGear.name} [${GEAR_RARITY_NAME[dropGear.rarity]} Lv.${dropGear.lv}]`,
            i
          );
        } else if (ctx.v === 1) {
          ctx.cb.pop(v.m.position.x, v.m.position.z, `${dropGear.icon} +${res.soldCoins}🪙`);
        }
        ctx.cb.onUiSync();
      }
    };

    const hx = (0.75 + i * 1.1) * (1 + 0.08 * Math.max(0, d.t || 0)) * mult * 0.1 * (d.bf ? (d.bf.k === 2 ? 1.25 : 1) * (d.bf.cam ? 1.15 : 1) : 1);
    ctx.grantDiscipleExp(v, hx);
    ctx.cb.addGems(gv * 0.0025 * ctx.gmul());
    let rem = baseVal;
    const hitList: { k: number; amt: number }[] = [];
    const mPosByK = new Map<number, { x: number; z: number }>();
    for (const mm of ctx.mnm) {
      if (mm.userData.i === i) mPosByK.set(mm.userData.k, { x: mm.position.x, z: mm.position.z });
    }
    const prefK = preferredTarget && preferredTarget.userData?.k != null ? (preferredTarget.userData.k as number) : -1;
    const primaryPos =
      (prefK >= 0 ? mPosByK.get(prefK) : null) ||
      (preferredTarget ? { x: preferredTarget.position.x, z: preferredTarget.position.z } : null) ||
      { x: v.m.position.x, z: v.m.position.z };
    const distToPrimary = (k: number): number => {
      const mp = mPosByK.get(k);
      return mp ? Math.hypot(mp.x - primaryPos.x, mp.z - primaryPos.z) : 0;
    };
    const ordered = [...mn].sort((a, b) => {
      if (a.k === prefK) return -1;
      if (b.k === prefK) return 1;
      const da = distToPrimary(a.k);
      const db = distToPrimary(b.k);
      if (Math.abs(da - db) > 0.35) return da - db;
      if (Math.abs(a.hp - b.hp) > 0.5) return a.hp - b.hp;
      return a.mh - b.mh;
    });
    const anchorPos = mPosByK.get(ordered[0]?.k ?? -1) || primaryPos;
    const aoeRadius = chargedSpecial || activeSkill?.slot === 'ult' ? 3.2 : 2.65;
    const isInAoeRange = (k: number, isFirst: boolean): boolean => {
      if (isFirst) return true;
      const mp = mPosByK.get(k);
      return !mp || Math.hypot(mp.x - anchorPos.x, mp.z - anchorPos.z) <= aoeRadius;
    };
    const getMinionDefMit = (m: (typeof mn)[number]): number => {
      const meta = getRaidMinionTierMeta(m.grade, m.k);
      const minionDef = (18 + i * 20) * meta.defMul * zoneScale;
      const breakPct = (m.armorBreakT || 0) > 0 ? m.armorBreakPct || 0 : 0;
      const effDef = minionDef * Math.max(0.1, 1 - armorPen - breakPct);
      return 450 / (450 + effDef * 0.6);
    };
    const getMinionBonusMul = (m: (typeof mn)[number]): number => {
      const mMax = Math.max(1, m.mh * zoneScale);
      const missingRatio = Math.max(0, 1 - m.hp / mMax);
      const execPassive = d.ln === 11 && m.hp < mMax * 0.45 ? 1.28 : 1;
      const execSkill = activeSkill?.executeBonusPct ? 1 + activeSkill.executeBonusPct * missingRatio : 1;
      const vulnMul = 1 + ((m.vulnT || 0) > 0 ? m.vulnPct || 0 : 0);
      const hasStatus =
        (m.markT || 0) > 0 || (m.burnT || 0) > 0 || (m.bleedT || 0) > 0 || (m.poisonT || 0) > 0;
      let detMul = 1;
      if (activeSkill?.detonateMul && activeSkill.detonateMul > 1 && hasStatus) {
        detMul = activeSkill.detonateMul;
        if ((m.markT || 0) > 0) m.markT = 0;
        if (canShowPop) {
          const mpD = mPosByK.get(m.k) || primaryPos;
          ctx.world.fx.statusProcFx('detonate', mpD.x, ctx.IS[i].p[1] + 0.65, mpD.z, 1.0);
          ctx.cb.sfx('proc_detonate', mpD.x, mpD.z, { vol: 0.68 });
        }
      }
      return execPassive * execSkill * vulnMul * detMul;
    };
    const aoeCap = chargedSpecial
      ? Math.max(catPerk.aoeMinTargets, chargedSpecial.aoeTargets + catPerk.aoeExtraTargets)
      : activeSkill
      ? (activeSkill.maxTargets || 1) > 1
        ? (activeSkill.maxTargets || 1) + catPerk.aoeExtraTargets
        : 1
      : Math.max(catPerk.aoeMinTargets, d.ln === 2 || d.ln === 7 ? 3 : 1, wProf.aoeTargets + catPerk.aoeExtraTargets);
    const aoeRatio = chargedSpecial ? chargedSpecial.aoeRatio : activeSkill ? 0.85 : wProf.aoeRatio;
    const soloBoost =
      activeSkill?.soloBossBoostPct && mn.length <= 1 && !bs.length ? 1 + activeSkill.soloBossBoostPct : 1;

    if (aoeCap > 1) {
      let n = 0;
      const x = rem * aoeRatio * soloBoost;
      rem = 0;
      for (let oi = 0; oi < ordered.length; oi++) {
        const m = ordered[oi];
        if (n >= aoeCap) break;
        if (m.hp <= 0) continue;
        if (!isInAoeRange(m.k, n === 0)) continue;
        n++;
        const bonusMul = getMinionBonusMul(m);
        const strikeDmg = Math.max(1, x * bonusMul * getMinionDefMit(m));
        const dealt = Math.min(m.hp, strikeDmg);
        hitList.push({ k: m.k, amt: dealt });
        m.lastCombatT = ctx.frTime;
        if (strikeDmg >= m.hp) {
          m.hp = 0;
          m.rs = getMinionRespawnSec(i);
          onMinionKill(m.k);
        } else {
          m.hp -= strikeDmg;
          if (activeSkill) {
            const mm = ctx.mnm.find((xm) => xm.userData.i === i && xm.userData.k === m.k);
            ctx.applySkillDebuffsToTarget(
              m,
              activeSkill,
              dotBasePower,
              Math.max(1, m.mh * zoneScale),
              false,
              ownerVsIdx,
              mm ? mm.position.x : ctx.IS[i].p[0],
              mm ? mm.position.y + 0.85 : ctx.IS[i].p[1] + 0.85,
              mm ? mm.position.z : ctx.IS[i].p[2],
              canShowPop && n === 1,
              (dur) => {
                if (mm) {
                  mm.userData.stunT = Math.max(mm.userData.stunT || 0, dur);
                  mm.userData.atkT = 0;
                }
              }
            );
          }
        }
      }
    }
    for (let oi = 0; oi < ordered.length; oi++) {
      const m = ordered[oi];
      if (rem <= 0) break;
      if (m.hp <= 0) continue;
      if (!isInAoeRange(m.k, oi === 0)) continue;
      const bonusMul = getMinionBonusMul(m);
      const defMit = getMinionDefMit(m);
      const strikeDmg = Math.max(1, rem * soloBoost * bonusMul * defMit);
      const dealt = Math.min(m.hp, strikeDmg);
      hitList.push({ k: m.k, amt: dealt });
      m.lastCombatT = ctx.frTime;
      if (strikeDmg >= m.hp) {
        rem = Math.max(0, rem - m.hp / Math.max(0.05, bonusMul * defMit));
        m.hp = 0;
        m.rs = getMinionRespawnSec(i);
        onMinionKill(m.k);
      } else {
        m.hp -= strikeDmg;
        rem = 0;
        if (activeSkill) {
          const mm = ctx.mnm.find((xm) => xm.userData.i === i && xm.userData.k === m.k);
          ctx.applySkillDebuffsToTarget(
            m,
            activeSkill,
            dotBasePower,
            Math.max(1, m.mh * zoneScale),
            false,
            ownerVsIdx,
            mm ? mm.position.x : ctx.IS[i].p[0],
            mm ? mm.position.y + 0.85 : ctx.IS[i].p[1] + 0.85,
            mm ? mm.position.z : ctx.IS[i].p[2],
            canShowPop,
            (dur) => {
              if (mm) {
                mm.userData.stunT = Math.max(mm.userData.stunT || 0, dur);
                mm.userData.atkT = 0;
              }
            }
          );
        }
      }
    }

    let minionDmgSum = 0;
    for (const h of hitList) {
      if (h.amt <= 0) continue;
      minionDmgSum += h.amt;
      const mm = ctx.mnm.find((x) => x.userData.i === i && x.userData.k === h.k);
      if (mm) {
        mm.userData.hurtT = chargedSpecial && applyChargeUtility ? 0.34 : 0.2;
        const perHit = Math.max(1, Math.round(h.amt / hits));
        for (let hi = 0; hi < hits; hi++) {
          const xOff = hits > 1 ? (hi - (hits - 1) * 0.5) * 0.22 : 0;
          const yOff = hi * 0.22;
          ctx.cb.dmg(
            mm.position.x + xOff,
            mm.position.y + 0.85 + yOff,
            mm.position.z,
            `${hi === 0 ? hitPrefix : ''}${perHit.toLocaleString('en')}`,
            dmgStyle
          );
        }
      }
    }
    if (minionDmgSum > 0) {
      ctx.addCombatDmg(d, minionDmgSum);
      if (lifestealRate > 0 && !d.ko) {
        const lsGain = minionDmgSum * lifestealRate;
        const actualLs = Math.min(Math.max(0, mhpSelf - d.hp), lsGain);
        d.hp = Math.min(mhpSelf, d.hp + lsGain);
        if (actualLs > 0) ctx.addCombatHeal(d, actualLs);
      }
      const fst = ctx.mnm.find((x) => x.userData.i === i && x.userData.k === hitList[0]?.k);
      const hx0 = fst ? fst.position.x : ctx.IS[i].p[0];
      const hz0 = fst ? fst.position.z : ctx.IS[i].p[2];
      ctx.cb.sfx(isCrit ? 'crit' : 'hit', hx0, hz0, { vol: isCrit ? 0.88 : 0.62 });
    }
    if (pk) {
      for (const r of raiders) r.lastCombatAt = ctx.frTime;
      ctx.cb.sfx('kill', v.m.position.x, v.m.position.z, { vol: 0.82 });
    }
  } else if (bs.length) {
    const sortedBs = [...bs].sort((a, b) => a.hp - b.hp);
    const bossTarget = sortedBs[0];
    const weaponBossMul = (chargedSpecial?.bossMul || (!activeSkill ? wProf.bossMul : undefined) || 1) * catPerk.bossMul;
    const passiveBossMul = d.ln === 6 ? 1.2 : 1;
    const bossMaxHp = Math.max(1, ctx.IS[i].hp * zoneScale);
    const bossMissingRatio = Math.max(0, 1 - bossTarget.hp / bossMaxHp);
    const execMul =
      (d.ln === 11 && bossTarget.hp < bossMaxHp * 0.45 ? 1.28 : 1) *
      (activeSkill?.executeBonusPct ? 1 + activeSkill.executeBonusPct * bossMissingRatio : 1);
    const soloBossBoost = activeSkill?.soloBossBoostPct ? 1 + activeSkill.soloBossBoostPct : 1;
    const vulnMul = 1 + ((bossTarget.vulnT || 0) > 0 ? bossTarget.vulnPct || 0 : 0);
    const hasBossStatus =
      (bossTarget.markT || 0) > 0 ||
      (bossTarget.burnT || 0) > 0 ||
      (bossTarget.bleedT || 0) > 0 ||
      (bossTarget.poisonT || 0) > 0;
    let detMul = 1;
    if (activeSkill?.detonateMul && activeSkill.detonateMul > 1 && hasBossStatus) {
      detMul = activeSkill.detonateMul;
      if ((bossTarget.markT || 0) > 0) bossTarget.markT = 0;
      if (canShowPop) {
        const bmD = ctx.bms.find((b) => b.userData.i === i);
        const dBx = bmD ? bmD.position.x : ctx.IS[i].p[0];
        const dBy = bmD ? bmD.position.y + 1.25 : ctx.IS[i].p[1] + 1.6;
        const dBz = bmD ? bmD.position.z : ctx.IS[i].p[2];
        ctx.world.fx.statusProcFx('detonate', dBx, dBy, dBz, 1.22);
        ctx.cb.sfx('proc_detonate', dBx, dBz, { vol: 0.78 });
      }
    }
    const bossBreakPct = (bossTarget.armorBreakT || 0) > 0 ? bossTarget.armorBreakPct || 0 : 0;
    const bossDef = (46 + i * 38) * zoneScale;
    const effBossDef = bossDef * Math.max(0.1, 1 - armorPen - bossBreakPct);
    const bossDefMit = 450 / (450 + effBossDef * 0.6);
    const dm = Math.max(
      1,
      baseVal *
        (activeSkill?.bossMul || 1) *
        weaponBossMul *
        passiveBossMul *
        soloBossBoost *
        execMul *
        vulnMul *
        detMul *
        bossDefMit *
        (d.t >= 4 ? 1.2 : 1) *
        (1 + 0.05 * raiders.length) *
        (1 + Math.min(0.4, 0.1 * art))
    );
    const dealtBoss = Math.min(Math.max(0, bossTarget.hp), dm);
    bossTarget.hp -= dm;
    bossTarget.lastCombatT = ctx.frTime;
    ctx.addCombatDmg(d, dealtBoss);
    if (lifestealRate > 0 && dealtBoss > 0 && !d.ko) {
      const lsGain = dealtBoss * lifestealRate;
      const actualLs = Math.min(Math.max(0, mhpSelf - d.hp), lsGain);
      d.hp = Math.min(mhpSelf, d.hp + lsGain);
      if (actualLs > 0) ctx.addCombatHeal(d, actualLs);
    }
    const bossMesh = ctx.bms.find((b) => b.userData.i === i);
    if (bossMesh) bossMesh.userData.hurtT = chargedSpecial && applyChargeUtility ? 0.32 : 0.2;
    const bx0 = bossMesh ? bossMesh.position.x : ctx.IS[i].p[0];
    const by0 = bossMesh ? bossMesh.position.y + 1.45 : ctx.IS[i].p[1] + 2.3;
    const bz0 = bossMesh ? bossMesh.position.z : ctx.IS[i].p[2];
    if (activeSkill && bossTarget.hp > 0) {
      ctx.applySkillDebuffsToTarget(
        bossTarget,
        activeSkill,
        dotBasePower,
        bossMaxHp,
        true,
        ownerVsIdx,
        bx0,
        by0 + 0.25,
        bz0,
        canShowPop,
        (dur) => {
          if (bossMesh) {
            const bu = bossMesh.userData;
            bu.stunT = Math.max(bu.stunT || 0, dur);
            bu.atkT = 0;
            bu.comboLeft = 0;
            bu.isUlt = false;
            bu.telegraphDone = false;
            ctx.world.fx.cancelBossUltFx(`zone_boss_${i}`);
          }
        }
      );
    }
    ctx.cb.sfx(isCrit ? 'crit' : 'hit', bx0, bz0, { vol: isCrit ? 0.92 : 0.68 });
    const perHitBoss = Math.max(1, Math.floor(dm / hits));
    for (let hi = 0; hi < hits; hi++) {
      const xOff = hits > 1 ? (hi - (hits - 1) * 0.5) * 0.26 : 0;
      const yOff = hi * 0.24;
      ctx.cb.dmg(
        bx0 + xOff,
        by0 + yOff,
        bz0,
        `${hi === 0 ? hitPrefix : ''}${perHitBoss.toLocaleString('en')}`,
        dmgStyle
      );
    }
    ctx.grantDiscipleExp(v, (1.2 + i * 1.4) * (1 + 0.08 * Math.max(0, d.t || 0)) * mult * 0.1 * ctx.bfExpMul(d));
    ctx.cb.addGems(gv * 0.0025 * ctx.gmul());

    if (ctx.bossHP[i].every((b) => b.hp <= 0 && b.rs === 0)) {
      for (const r of raiders) {
        r.lastCombatAt = ctx.frTime;
        if (r.av2) r.av2.postCombatPauseT = Math.max(r.av2.postCombatPauseT || 0, 0.3);
      }
      ctx.handleBossDefeated(i);
    }
  }
}

export function stepRaidMonstersAndSeparationHelper(
  ctx: RaidRuntimeContext,
  dt: number,
  k: number,
  pz: boolean,
  showSect: boolean,
  showMonster: boolean,
  showArena: boolean,
  zoneRaiders: VillagerEntity[][],
  zoneKoDisciples: VillagerEntity[][],
  islandCols: IslandCollider[]
): void {
  for (let si = ctx.retiredSteles.length - 1; si >= 0; si--) {
    const st = ctx.retiredSteles[si];
    st.m.visible = showSect;
    if (!pz) st.rem -= dt;
    const fade = Math.max(0, Math.min(1, st.rem / 0.65));
    st.m.scale.set(fade, 0.2 + 0.8 * fade, fade);
    st.m.traverse((ch) => {
      const mesh = ch as THREE.Mesh;
      if (mesh.isMesh && mesh.material) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mat of mats) {
          if (!mat.transparent) mat.transparent = true;
          if (!mat.userData) mat.userData = {};
          if (typeof mat.userData.baseOp !== 'number') {
            mat.userData.baseOp = mat.opacity;
          }
          mat.opacity = (mat.userData.baseOp as number) * fade;
        }
      }
    });
    if (st.rem <= 0 || !showSect) {
      ctx.scene.remove(st.m);
      ctx.world.fx.disposeObjectTree(st.m);
      ctx.retiredSteles.splice(si, 1);
    }
  }

  ctx.bms.forEach((b) => {
    const u = b.userData;
    const zi = u.i as number;
    const o = ctx.bossHP[zi][u.k];
    const vis = zi < ctx.st.un && o.hp > 0;
    if (!pz) {
      if (!vis) {
        o.armorBreakT = 0;
        o.vulnT = 0;
        o.weakenT = 0;
        o.markT = 0;
        o.burnT = 0;
        o.bleedT = 0;
        o.poisonT = 0;
      } else {
        if ((o.armorBreakT || 0) > 0) o.armorBreakT = Math.max(0, (o.armorBreakT || 0) - dt);
        if ((o.vulnT || 0) > 0) o.vulnT = Math.max(0, (o.vulnT || 0) - dt);
        if ((o.weakenT || 0) > 0) o.weakenT = Math.max(0, (o.weakenT || 0) - dt);
        if ((o.markT || 0) > 0) o.markT = Math.max(0, (o.markT || 0) - dt);
        if ((o.burnT || 0) > 0) o.burnT = Math.max(0, (o.burnT || 0) - dt);
        if ((o.bleedT || 0) > 0) o.bleedT = Math.max(0, (o.bleedT || 0) - dt);
        if ((o.poisonT || 0) > 0) o.poisonT = Math.max(0, (o.poisonT || 0) - dt);
      }
    }
    const c = ctx.IS[zi].p;
    const zType = zi % 4;
    const fxCol = zType === 0 ? 0xffb830 : zType === 1 ? 0x60ffda : zType === 2 ? 0xff5a18 : 0xd460ff;
    const bossBaseScale = (0.76 + Math.min(3, zi) * 0.08) * (zi >= 4 ? 1.08 + Math.min(0.22, (zi - 3) * 0.04) : 1.0);
    const bossFxKey = `zone_boss_${zi}`;

    const clampBossPos = (tx: number, tz: number): { x: number; z: number } => {
      let rx = tx;
      let rz = tz;
      for (const col of islandCols) {
        if (Math.hypot(col.x - c[0], col.z - c[2]) > 5.5) continue;
        const cdx = rx - col.x;
        const cdz = rz - col.z;
        const cd = Math.hypot(cdx, cdz);
        const minColD = col.r + 0.72;
        if (cd < minColD) {
          if (cd < 1e-4) {
            rx = col.x + minColD;
          } else {
            rx = col.x + (cdx / cd) * minColD;
            rz = col.z + (cdz / cd) * minColD;
          }
        }
      }
      const odx = rx - c[0];
      const odz = rz - c[2];
      const od = Math.hypot(odx, odz);
      if (od > 2.75) {
        rx = c[0] + (odx / od) * 2.75;
        rz = c[2] + (odz / od) * 2.75;
      }
      return { x: rx, z: rz };
    };

    if (u.px == null || u.pz == null) {
      u.px = c[0];
      u.pz = c[2];
    }

    if (u.wasVis == null) u.wasVis = vis;
    if (!u.wasVis && vis) {
      u.wasVis = true;
      u.slainT = 0;
      u.vanishT = 0;
      u.ultCycle = 0;
      u.isUlt = false;
      u.atkPattern = 'sweep';
      u.leapCd = 0;
      u.curBodyYaw = 0;
      u.curLunge = 0;
      u.curSlamY = 0;
      u.px = c[0];
      u.pz = c[2];
      u.vx = 0;
      u.vz = 0;
      u.mvg = false;
      u.walkF = 0;
      u.walkPh = 0;
      b.rotation.set(0, u.baseYaw ?? b.rotation.y, 0);
      b.position.set(c[0], c[1], c[2]);
      if (k > 0.3) {
        u.spawnT = 0.52;
        u.spawnDur = 0.52;
        u.fadeDirty = true;
        ctx.setEternalEnemyVisualFade(b, 0.16, fxCol, 0.45, u.fadeMats);
        if (showMonster && !ctx.FAR) {
          ctx.world.fx.eternalMonsterSpawnFx(
            c[0],
            c[1] + 0.02,
            c[2],
            fxCol,
            Math.max(1.0, bossBaseScale * 1.15),
            true,
            false
          );
        }
      }
    } else if (u.wasVis && !vis) {
      u.wasVis = false;
      if (u.isUlt && !u.hitDone) {
        ctx.world.fx.cancelBossUltFx(bossFxKey);
      }
      u.isUlt = false;
      if (zi < ctx.st.un && o.hp <= 0 && !pz && k > 0.3) {
        u.slainT = 0.68;
        u.slainDur = 0.68;
        u.slainHitYaw = (u.baseYaw ?? b.rotation.y) + Math.PI;
        u.fadeDirty = true;
        if (showMonster && !ctx.FAR) {
          ctx.world.fx.eternalMonsterSlainFx(u.px, c[1], u.pz, fxCol, 0xffe082, u.slainHitYaw, bossBaseScale * 1.15, true, false);
        }
      } else if (o.hp > 0 && !pz && k > 0.3) {
        u.vanishT = 0.44;
        u.vanishDur = 0.44;
        u.vanishX = u.px;
        u.vanishZ = u.pz;
        u.vanishYaw = u.baseYaw ?? b.rotation.y;
        u.fadeDirty = true;
        if (showMonster && !ctx.FAR) {
          ctx.world.fx.eternalMonsterVanishFx(u.px, c[1] + 0.02, u.pz, fxCol, Math.max(1.0, bossBaseScale * 1.15));
        }
      }
    }

    if ((u.spawnT || 0) > 0 && !pz) u.spawnT = Math.max(0, (u.spawnT || 0) - dt);
    if ((u.slainT || 0) > 0 && !pz) u.slainT = Math.max(0, (u.slainT || 0) - dt);
    if ((u.vanishT || 0) > 0 && !pz) u.vanishT = Math.max(0, (u.vanishT || 0) - dt);

    const isDying = !vis && (u.slainT || 0) > 0;
    const isVanishing = !vis && (u.vanishT || 0) > 0;
    b.visible = (vis || isDying || isVanishing) && showMonster;

    let nearest: VillagerEntity | null = null;
    let nearScore = Infinity;
    let nearDist = Infinity;
    const raiders = zoneRaiders[zi] || [];
    if (vis && !pz) {
      const prevLocked = u.lockedTarget as VillagerEntity | null | undefined;
      if (prevLocked && raiders.includes(prevLocked)) {
        const pd = Math.hypot(prevLocked.m.position.x - u.px, prevLocked.m.position.z - u.pz);
        if (pd <= 5.5) {
          nearest = prevLocked;
          nearDist = pd;
          nearScore =
            pd *
            0.78 *
            (prevLocked.sx?.ln === 1
              ? 0.65
              : prevLocked.sx && (prevLocked.sx.ln < 2 || prevLocked.sx.ln === 6 || prevLocked.sx.ln === 7 || prevLocked.sx.ln === 12)
              ? 0.85
              : 1);
        }
      }
      for (const v of raiders) {
        const dd = Math.hypot(v.m.position.x - u.px, v.m.position.z - u.pz);
        if (dd > 5.25) continue;
        const aggroScore =
          dd * (v.sx?.ln === 1 ? 0.65 : v.sx && (v.sx.ln < 2 || v.sx.ln === 6 || v.sx.ln === 7 || v.sx.ln === 12) ? 0.85 : 1);
        if (aggroScore < nearScore) {
          nearScore = aggroScore;
          nearDist = dd;
          nearest = v;
        }
      }
    }

    u.hurtT = Math.max(0, (u.hurtT || 0) - dt);
    u.stunT = Math.max(0, (u.stunT || 0) - dt);
    u.leapCd = Math.max(0, (u.leapCd || 0) - dt);
    const brB = Math.sin(k * 2.3 + zi * 1.3);
    let tiltX = 0;
    let bodyYaw = 0;
    let slamY = 0;
    let lungeDist = 0;
    let moveSpeed = 0;
    let squashY = brB * 0.024;
    let bLrx = -0.14 + brB * 0.06;
    let bRrx = -0.16 - brB * 0.06;
    let bLrz = -0.16;
    let bRrz = 0.16;
    let bLegLrx = -0.06;
    let bLegRrx = 0.08;
    let bHeadRx = brB * 0.045;
    let bWingFlap = brB * 0.14;
    if (u.baseYaw == null) u.baseYaw = b.rotation.y;

    if (!vis) {
      if (u.isUlt && !u.hitDone) {
        ctx.world.fx.cancelBossUltFx(bossFxKey);
      }
      u.comboLeft = 0;
      u.atkT = 0;
      u.readyT = 0;
      u.recoverT = 0;
      u.stunT = 0;
      u.hasTarget = false;
      u.lockedTarget = null;
      u.telegraphDone = false;
      u.isUlt = false;
      u.atkPattern = 'sweep';
      u.mvg = false;
      u.vx = 0;
      u.vz = 0;
      if (!isDying && !isVanishing) {
        u.px = c[0];
        u.pz = c[2];
      }
    } else if (!pz && (u.stunT || 0) > 0) {
      if (u.isUlt && !u.hitDone) {
        ctx.world.fx.cancelBossUltFx(bossFxKey);
      }
      u.atkT = 0;
      u.comboLeft = 0;
      u.isUlt = false;
      u.atkPattern = 'sweep';
      u.telegraphDone = false;
      u.mvg = false;
      u.vx = 0;
      u.vz = 0;
      tiltX = 0.14;
      squashY = -0.07;
      bodyYaw = Math.sin(k * 11 + zi) * 0.22;
      bHeadRx = 0.26 + Math.sin(k * 14 + zi) * 0.14;
      bLrx = -0.34;
      bRrx = -0.38;
      bLrz = -0.26;
      bRrz = 0.26;
    } else if (!pz && nearest) {
      o.lastCombatT = k;
      if (!u.hasTarget || u.lockedTarget !== nearest) {
        u.hasTarget = true;
        u.lockedTarget = nearest;
        if ((u.atkT || 0) <= 0) {
          u.comboLeft = 0;
          u.readyT = Math.max(u.readyT || 0, rnd(0.38, 0.62));
        }
      }
      const aimYaw = Math.atan2(nearest.m.position.x - u.px, nearest.m.position.z - u.pz);
      if ((u.atkT || 0) <= 0 || ((u.atkT || 0) > 0 && 1 - u.atkT / (u.atkDur || 0.68) < 0.36)) {
        let yd = aimYaw - u.baseYaw;
        while (yd > Math.PI) yd -= Math.PI * 2;
        while (yd < -Math.PI) yd += Math.PI * 2;
        u.baseYaw += yd * (1 - Math.exp(-6.8 * dt));
      }
      let yawDiff = aimYaw - u.baseYaw;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      const facingTarget = Math.abs(yawDiff) <= 0.44;

      if ((u.atkT || 0) > 0) {
        u.mvg = false;
        u.vx = 0;
        u.vz = 0;
        u.atkT = Math.max(0, u.atkT - dt);
        const pattern = (u.atkPattern as 'sweep' | 'crush' | 'leap' | 'ult') || (u.isUlt ? 'ult' : 'sweep');
        const dur = u.atkDur || (pattern === 'ult' ? 1.58 : pattern === 'leap' ? 1.06 : pattern === 'crush' ? 0.94 : 0.68);
        const p = 1 - u.atkT / dur;

        if (pattern === 'ult' || u.isUlt) {
          // Grand Boss Ultimate Skill: Crouch Coil -> Sky Ascent Roar -> Cataclysmic Slam -> Recovery
          if (p < 0.48) {
            if (p < 0.16) {
              const cU = p / 0.16;
              const ce = Math.sin(cU * Math.PI * 0.5);
              tiltX = ce * 0.24;
              squashY = -ce * 0.18;
              lungeDist = -ce * 0.16;
              bHeadRx = ce * 0.22;
              bLrx = -ce * 0.85;
              bRrx = -ce * 0.85;
              bLrz = -0.18 - ce * 0.22;
              bRrz = 0.18 + ce * 0.22;
              bLegLrx = -ce * 0.34;
              bLegRrx = ce * 0.34;
            } else {
              const rU = (p - 0.16) / 0.32;
              const re = 1 - Math.pow(1 - rU, 2.2);
              slamY = re * 0.62;
              tiltX = lerp(0.24, -0.34, re);
              squashY = lerp(-0.18, 0.12, re);
              lungeDist = -0.16 * (1 - re * 0.35);
              bHeadRx = lerp(0.22, -0.58, re);
              bLrx = lerp(-0.85, -2.45, re);
              bRrx = lerp(-0.85, -2.45, re);
              bLrz = lerp(-0.4, -0.68, re);
              bRrz = lerp(0.4, 0.68, re);
              bWingFlap = lerp(-0.2, 0.88, re);
              bLegLrx = lerp(-0.34, 0.24, re);
              bLegRrx = lerp(0.34, 0.32, re);
            }
            if (p >= 0.06 && !u.telegraphDone) {
              u.telegraphDone = true;
              ctx.cb.sfx('boss_ult_charge', u.px, u.pz, { vol: 0.95 });
              if (showMonster && !ctx.FAR) {
                ctx.world.fx.bossUltCharge(u.px, c[1], u.pz, fxCol, zType, bossBaseScale, 0.74, bossFxKey);
              }
              if (showMonster && zi === ctx.vi) {
                const ultNames = ['⚡ อัสนีฟาดปฐพี!', '🌪️ พายุดาบนภา!', '🌋 ลาวาปะทุพิภพ!', '🌠 ดาราทมิฬกลืนนภา!'];
                ctx.cb.dmg(u.px, c[1] + 2.4 * bossBaseScale, u.pz, ultNames[zType], 'skill');
              }
            }
          } else {
            const dU = Math.min(1, (p - 0.48) / 0.09);
            const holdEnd = p < 0.74 ? 1 : Math.max(0, 1 - (p - 0.74) / 0.26);
            const impWave = Math.sin(Math.min(1, Math.max(0, (p - 0.5) / 0.26)) * Math.PI);
            slamY = (1 - dU) * 0.62;
            tiltX = lerp(-0.34, 0.46, dU) * holdEnd;
            squashY = -impWave * 0.24;
            lungeDist = lerp(-0.1, 0.46, dU) * holdEnd;
            bHeadRx = lerp(-0.58, 0.34, dU) * holdEnd;
            bLrx = lerp(-2.45, 0.72, dU) * holdEnd + -0.14 * (1 - holdEnd);
            bRrx = lerp(-2.45, 0.72, dU) * holdEnd + -0.16 * (1 - holdEnd);
            bLrz = lerp(-0.68, 0.28, dU) * holdEnd + -0.16 * (1 - holdEnd);
            bRrz = lerp(0.68, -0.28, dU) * holdEnd + 0.16 * (1 - holdEnd);
            bWingFlap = lerp(0.88, -0.82, dU) * holdEnd;
            bLegLrx = -0.3 * holdEnd;
            bLegRrx = 0.34 * holdEnd;
          }
          if (p >= 0.52 && !u.hitDone) {
            u.hitDone = true;
            const ultRadius = zType === 1 ? 2.55 : 2.38;
            if (showMonster) {
              ctx.world.fx.bossUltRelease(u.px, c[1], u.pz, u.baseYaw ?? 0, fxCol, zType, bossBaseScale, bossFxKey, !ctx.FAR);
              if (!ctx.FAR) {
                ctx.world.fx.bossSlamDust(u.px, c[1], u.pz, fxCol, 1.38);
              }
              if (zi === ctx.vi && !ctx.FAR) {
                ctx.cb.onShake(zType === 0 || zType === 2 ? 0.24 : 0.2);
              }
            }
            ctx.cb.sfx('boss_ult', u.px, u.pz, { vol: 1.0 });
            const weakenBossUlt = (o.weakenT || 0) > 0 ? Math.max(0.5, 1 - (o.weakenPct || 0)) : 1;
            const rawBase = ctx.IS[zi].atk * ctx.st.m[zi] * weakenBossUlt;
            const ultPrimaryMul = zType === 2 ? 1.58 : 1.52;
            const ultSplashMul = zType === 1 ? 0.94 : 0.88;
            let primaryHit = false;
            for (const rv of raiders) {
              if ((u.stunT || 0) > 0) break;
              if (!rv.sx || rv.sx.ko) continue;
              const rDist = Math.hypot(rv.m.position.x - u.px, rv.m.position.z - u.pz);
              if (rDist <= ultRadius) {
                const isMain = rv === nearest && !primaryHit;
                if (isMain) primaryHit = true;
                const rDef = Math.max(0, ctx.getEffectiveStats(rv.sx)[2]);
                const rDmg = rawBase * (450 / (450 + rDef * 0.5));
                ctx.kn(rv, rDmg * (isMain ? ultPrimaryMul : ultSplashMul), { kind: 'boss', zi, bi: u.k });
              }
            }
          }
          if (u.atkT <= 0) {
            u.isUlt = false;
            u.atkPattern = 'sweep';
            u.recoverT = rnd(1.8, 2.25);
          }
        } else if (pattern === 'leap') {
          // Gap-Closer Leap Slam: Crouch Telegraph -> Parabolic Air Leap -> Ground Impact
          if (p < 0.24) {
            const cU = Math.sin((p / 0.24) * Math.PI * 0.5);
            tiltX = cU * 0.24;
            squashY = -cU * 0.16;
            bHeadRx = cU * 0.2;
            bLrx = -cU * 0.95;
            bRrx = -cU * 0.95;
            bWingFlap = -cU * 0.22;
            bLegLrx = -cU * 0.36;
            bLegRrx = cU * 0.36;
            if (p >= 0.08 && !u.telegraphDone) {
              u.telegraphDone = true;
              ctx.cb.sfx('jump', u.px, u.pz, { vol: 0.78, pitch: 0.78 });
              if (showMonster && !ctx.FAR) {
                ctx.world.fx.wave(u.px, u.pz, fxCol, 1.05, c[1] + 0.05);
                ctx.world.fx.jumpWind(u.px, c[1] + 0.04, u.pz, fxCol, 0.92, 'takeoff');
              }
              if (showMonster && zi === ctx.vi) {
                ctx.cb.dmg(u.px, c[1] + 2.1 * bossBaseScale, u.pz, '🦅 กระโจนพิฆาต!', 'skill');
              }
            }
          } else if (p < 0.64) {
            const airU = (p - 0.24) / 0.4;
            const hEase = airU * airU * (3 - 2 * airU);
            const sx = u.leapStartX ?? u.px;
            const sz = u.leapStartZ ?? u.pz;
            const ex = u.leapEndX ?? u.px;
            const ez = u.leapEndZ ?? u.pz;
            u.px = lerp(sx, ex, hEase);
            u.pz = lerp(sz, ez, hEase);
            slamY = Math.sin(airU * Math.PI) * 1.18;
            tiltX = lerp(-0.28, 0.34, airU);
            squashY = Math.sin(airU * Math.PI) * 0.12;
            bHeadRx = lerp(-0.35, 0.22, airU);
            bLrx = lerp(-2.25, -1.65, airU);
            bRrx = lerp(-2.25, -1.65, airU);
            bLrz = -0.34;
            bRrz = 0.34;
            bWingFlap = Math.sin(airU * Math.PI) * 0.78;
            bLegLrx = lerp(-0.28, 0.26, airU);
            bLegRrx = lerp(0.32, -0.22, airU);
          } else {
            const landU = Math.min(1, (p - 0.64) / 0.14);
            const settleU = Math.max(0, (p - 0.78) / 0.22);
            const impSq = Math.sin(Math.min(1, (p - 0.64) / 0.28) * Math.PI);
            u.px = u.leapEndX ?? u.px;
            u.pz = u.leapEndZ ?? u.pz;
            slamY = 0;
            tiltX = lerp(0.4, 0, settleU);
            squashY = -impSq * 0.2;
            lungeDist = (1 - settleU) * 0.22;
            bHeadRx = lerp(0.3, 0, settleU);
            bLrx = lerp(-1.65, 0.56, landU) * (1 - settleU) + -0.14 * settleU;
            bRrx = lerp(-1.65, 0.56, landU) * (1 - settleU) + -0.16 * settleU;
            bWingFlap = lerp(0.35, -0.68, landU) * (1 - settleU);
          }
          if (p >= 0.64 && !u.hitDone) {
            u.hitDone = true;
            u.px = u.leapEndX ?? u.px;
            u.pz = u.leapEndZ ?? u.pz;
            u.leapCd = rnd(5.5, 7.5);
            if (showMonster) {
              ctx.world.fx.bossSlamDust(u.px, c[1], u.pz, fxCol, 1.3);
              if (!ctx.FAR) {
                ctx.world.fx.wave(u.px, u.pz, fxCol, 1.38, c[1] + 0.05);
                ctx.world.fx.jumpWind(u.px, c[1] + 0.04, u.pz, fxCol, 0.88, 'land');
              }
              ctx.world.fx.hitImpact(u.px, c[1] + 0.58, u.pz, fxCol, 1.15, u.baseYaw);
              if (zi === ctx.vi && !ctx.FAR) {
                ctx.cb.onShake(0.12);
              }
            }
            ctx.cb.sfx('boss_atk', u.px, u.pz, { vol: 0.98 });
            const weakenBossLeap = (o.weakenT || 0) > 0 ? Math.max(0.5, 1 - (o.weakenPct || 0)) : 1;
            const rawBase = ctx.IS[zi].atk * ctx.st.m[zi] * weakenBossLeap;
            let primaryDone = false;
            for (const rv of raiders) {
              if ((u.stunT || 0) > 0) break;
              if (!rv.sx || rv.sx.ko) continue;
              const rDist = Math.hypot(rv.m.position.x - u.px, rv.m.position.z - u.pz);
              if (rDist <= 1.85) {
                const isMain = rv === nearest && !primaryDone;
                if (isMain) primaryDone = true;
                const rDef = Math.max(0, ctx.getEffectiveStats(rv.sx)[2]);
                const rDmg = rawBase * (450 / (450 + rDef * 0.5));
                ctx.kn(rv, rDmg * (isMain ? 1.22 : 0.72), { kind: 'boss', zi, bi: u.k });
              }
            }
          }
          if (u.atkT <= 0) {
            u.atkPattern = 'sweep';
            u.recoverT = rnd(1.15, 1.55);
          }
        } else {
          const isCrush = pattern === 'crush';
          const windupSplit = isCrush ? 0.48 : 0.4;
          if (p < windupSplit) {
            const w = Math.sin((p / windupSplit) * Math.PI * 0.5);
            tiltX = -w * (isCrush ? 0.28 : 0.22);
            squashY = -w * (isCrush ? 0.16 : 0.13);
            lungeDist = -w * (isCrush ? 0.18 : 0.14);
            bodyYaw = isCrush ? 0 : -w * 0.38;
            bHeadRx = -w * 0.3;
            bWingFlap = w * (isCrush ? 0.64 : 0.54);
            bLegLrx = -w * 0.24;
            bLegRrx = w * 0.28;
            if (isCrush) {
              bLrx = -w * 2.38;
              bRrx = -w * 2.38;
              bLrz = -0.32;
              bRrz = 0.32;
            } else {
              bRrx = -w * 2.05;
              bLrx = -w * 0.6;
              bRrz = 0.48 * w;
            }
            if (p >= (isCrush ? 0.12 : 0.14) && !u.telegraphDone) {
              u.telegraphDone = true;
              if (showMonster && !ctx.FAR) {
                ctx.world.fx.wave(u.px, u.pz, fxCol, isCrush ? 1.24 : 0.82, c[1] + 0.05);
                if (isCrush) {
                  ctx.world.fx.flash(u.px, c[1] + 1.35 * bossBaseScale, u.pz, fxCol, 0.85, 0.28);
                }
              }
              if (isCrush && showMonster && zi === ctx.vi) {
                ctx.cb.dmg(u.px, c[1] + 2.15 * bossBaseScale, u.pz, '⚠️ ทุบปฐพี!', 'skill');
              }
            }
          } else {
            const relP = (p - windupSplit) / (1 - windupSplit);
            const sw = Math.min(1, relP / 0.36);
            const s = Math.sin(relP * Math.PI);
            const settle = Math.max(0, (relP - 0.46) / 0.54);
            const impSq = Math.sin(Math.min(1, Math.max(0, (relP - 0.06) / 0.56)) * Math.PI);
            tiltX = s * (isCrush ? 0.42 : 0.26);
            squashY = -impSq * (isCrush ? 0.2 : 0.11);
            slamY = isCrush && relP < 0.25 ? Math.sin((relP / 0.25) * Math.PI) * 0.16 : 0;
            lungeDist = s * (isCrush ? 0.4 : 0.24);
            bodyYaw = isCrush ? 0 : lerp(-0.38, 0.42, sw) * (1 - settle * 0.8);
            bHeadRx = s * 0.28;
            bWingFlap = -s * (isCrush ? 0.72 : 0.62);
            bLegLrx = s * 0.24;
            bLegRrx = -s * 0.32;
            if (isCrush) {
              bLrx = lerp(-2.38, 0.62, sw);
              bRrx = lerp(-2.38, 0.62, sw);
              bLrz = 0.24 * s;
              bRrz = -0.24 * s;
            } else {
              bRrx = lerp(-2.05, 0.42, sw);
              bRrz = lerp(0.48, -0.68, sw);
              bLrx = -0.36;
            }
          }
          if (p >= (isCrush ? 0.52 : 0.48) && !u.hitDone) {
            u.hitDone = true;
            if (showMonster) {
              const hitPos = nearest.m.position;
              if (isCrush || zType === 0 || zType === 2) {
                ctx.world.fx.bossSlamDust(isCrush ? u.px : hitPos.x, c[1], isCrush ? u.pz : hitPos.z, fxCol, isCrush ? 1.26 : 0.85);
              }
              if (zType === 1 || zType === 3 || !isCrush) {
                ctx.world.fx.slash(u.px, c[1] + 0.88, u.pz, u.baseYaw, fxCol, isCrush ? 0.12 : -0.32, 1.15, isCrush ? Math.PI * 1.45 : 2.35);
              }
              ctx.world.fx.hitImpact(hitPos.x, c[1] + 0.62, hitPos.z, fxCol, isCrush ? 1.14 : 0.82, u.baseYaw);
              if (zi === ctx.vi && !ctx.FAR) {
                ctx.cb.onShake(isCrush ? 0.11 : 0.03);
              }
            }
            ctx.cb.sfx('boss_atk', u.px, u.pz, { vol: isCrush ? 0.96 : 0.72 });
            if (nearest.sx && !nearest.sx.ko && nearDist <= (isCrush ? 2.05 : 1.75)) {
              const weakenBossHit = (o.weakenT || 0) > 0 ? Math.max(0.5, 1 - (o.weakenPct || 0)) : 1;
              const rawBase = ctx.IS[zi].atk * ctx.st.m[zi] * weakenBossHit;
              const def = Math.max(0, ctx.getEffectiveStats(nearest.sx)[2]);
              const rawDmg = rawBase * (450 / (450 + def * 0.5));
              ctx.kn(nearest, rawDmg * (isCrush ? 1.32 : 0.94), { kind: 'boss', zi, bi: u.k });
              const cleaveR = isCrush ? 1.65 : 1.25;
              const splashMul = isCrush ? 0.72 : 0.48;
              for (const rv of raiders) {
                if ((u.stunT || 0) > 0) break;
                if (rv === nearest || !rv.sx || rv.sx.ko) continue;
                const rDist = Math.hypot(rv.m.position.x - u.px, rv.m.position.z - u.pz);
                if (rDist <= cleaveR) {
                  const rDef = Math.max(0, ctx.getEffectiveStats(rv.sx)[2]);
                  const rDmg = rawBase * (450 / (450 + rDef * 0.5));
                  ctx.kn(rv, rDmg * splashMul, { kind: 'boss', zi, bi: u.k });
                }
              }
            }
          }
          if (u.atkT <= 0) {
            u.atkPattern = 'sweep';
            if ((u.comboLeft || 0) > 0) {
              u.readyT = rnd(0.28, 0.42);
            } else {
              u.recoverT = rnd(1.05, 1.5);
            }
          }
        }
      } else {
        // Boss active movement & target pursuit when not locked in attack frames
        let desVx = 0;
        let desVz = 0;
        const canAdvance = nearDist > 1.38 && (u.recoverT || 0) <= 0.25;
        if (canAdvance) {
          const dx = nearest.m.position.x - u.px;
          const dz = nearest.m.position.z - u.pz;
          const dLen = Math.hypot(dx, dz) || 1;
          const bSpd = 0.96;
          desVx = (dx / dLen) * bSpd;
          desVz = (dz / dLen) * bSpd;
          u.mvg = true;
        } else {
          u.mvg = false;
        }
        const blendB = 1 - Math.exp(-(u.mvg ? 9 : 14) * dt);
        u.vx = (u.vx || 0) + (desVx - (u.vx || 0)) * blendB;
        u.vz = (u.vz || 0) + (desVz - (u.vz || 0)) * blendB;
        if (!u.mvg && Math.hypot(u.vx, u.vz) < 0.04) {
          u.vx = 0;
          u.vz = 0;
        }
        if (Math.hypot(u.vx, u.vz) > 0.01) {
          const nextPos = clampBossPos(u.px + u.vx * dt, u.pz + u.vz * dt);
          u.px = nextPos.x;
          u.pz = nextPos.z;
        }
        moveSpeed = Math.hypot(u.vx, u.vz);

        if ((u.recoverT || 0) > 0) {
          u.recoverT = Math.max(0, (u.recoverT || 0) - dt);
          tiltX = 0.06;
          squashY = -0.04;
          bLegLrx = -0.14;
          bLegRrx = 0.16;
          bLrx = -0.34 + brB * 0.04;
          bRrx = -0.38 - brB * 0.04;
        } else if ((u.readyT || 0) > 0) {
          u.readyT = Math.max(0, (u.readyT || 0) - dt);
          tiltX = -0.06;
          squashY = -0.05;
          bLegLrx = -0.18;
          bLegRrx = 0.18;
          bLrx = -0.48 + brB * 0.04;
          bRrx = -0.55 - brB * 0.04;
        } else if (facingTarget) {
          if (nearDist > 1.75 && nearDist <= 4.35 && (u.leapCd || 0) <= 0) {
            // Gap-Closer Leap Slam onto ranged/kiting targets
            const dx = nearest.m.position.x - u.px;
            const dz = nearest.m.position.z - u.pz;
            const dLen = Math.hypot(dx, dz) || 1;
            const landRawX = nearest.m.position.x - (dx / dLen) * 0.85;
            const landRawZ = nearest.m.position.z - (dz / dLen) * 0.85;
            const clampedLand = clampBossPos(landRawX, landRawZ);
            u.leapStartX = u.px;
            u.leapStartZ = u.pz;
            u.leapEndX = clampedLand.x;
            u.leapEndZ = clampedLand.z;
            u.atkPattern = 'leap';
            u.isUlt = false;
            u.isFin = true;
            u.atkT = 1.06;
            u.atkDur = 1.06;
            u.hitDone = false;
            u.telegraphDone = false;
          } else if (nearDist <= 1.82) {
            if (!u.comboLeft || u.comboLeft <= 0) {
              u.ultCycle = (u.ultCycle || 0) + 1;
              if (u.ultCycle >= 2) {
                u.ultCycle = 0;
                u.comboLeft = 0;
                u.isUlt = true;
                u.atkPattern = 'ult';
                u.isFin = true;
                u.atkT = 1.58;
                u.atkDur = 1.58;
                u.hitDone = false;
                u.telegraphDone = false;
              } else {
                u.comboLeft = 2;
              }
            }
            if (!u.isUlt && (u.atkT || 0) <= 0) {
              const isCrush = u.comboLeft === 1;
              u.comboLeft--;
              u.atkPattern = isCrush ? 'crush' : 'sweep';
              u.atkT = isCrush ? 0.94 : 0.68;
              u.atkDur = u.atkT;
              u.isFin = isCrush;
              u.hitDone = false;
              u.telegraphDone = false;
            }
          }
        }
      }
    } else if (!pz) {
      if (u.isUlt && !u.hitDone) {
        ctx.world.fx.cancelBossUltFx(bossFxKey);
      }
      u.comboLeft = 0;
      u.atkT = 0;
      u.hasTarget = false;
      u.lockedTarget = null;
      u.readyT = 0;
      u.recoverT = Math.max(0, (u.recoverT || 0) - dt);
      u.isUlt = false;
      u.atkPattern = 'sweep';
      const homeDx = c[0] - u.px;
      const homeDz = c[2] - u.pz;
      const homeD = Math.hypot(homeDx, homeDz);
      if (homeD > 0.22) {
        u.mvg = true;
        const rSpd = Math.min(0.74, homeD * 2.2);
        u.vx = (homeDx / homeD) * rSpd;
        u.vz = (homeDz / homeD) * rSpd;
        u.px += u.vx * dt;
        u.pz += u.vz * dt;
        moveSpeed = Math.hypot(u.vx, u.vz);
        const retYaw = Math.atan2(u.vx, u.vz);
        let yd = retYaw - u.baseYaw;
        while (yd > Math.PI) yd -= Math.PI * 2;
        while (yd < -Math.PI) yd += Math.PI * 2;
        u.baseYaw += yd * (1 - Math.exp(-5 * dt));
      } else {
        u.mvg = false;
        u.vx = 0;
        u.vz = 0;
      }
      if (k - (o.lastCombatT ?? -99) >= 2.5) {
        const fullHp = ctx.IS[zi].hp * ctx.st.m[zi];
        if (o.hp > 0 && o.hp < fullHp) {
          o.hp = Math.min(fullHp, o.hp + fullHp * 0.05 * dt);
          if (showMonster && !ctx.FAR && k - (o.regenFxT ?? -99) >= 0.95) {
            o.regenFxT = k;
            ctx.world.fx.flash(u.px, c[1] + 0.95, u.pz, 0x5cf59b, 0.72, 0.3);
          }
        }
      }
    }

    const targetWalkF = vis && !pz && (u.atkT || 0) <= 0 && moveSpeed > 0.08 ? Math.min(1, moveSpeed / 0.85) : 0;
    u.walkF = (u.walkF || 0) + (targetWalkF - (u.walkF || 0)) * (1 - Math.exp(-12 * dt));
    const walkF = u.walkF;
    if (walkF > 0.02) {
      u.walkPh = (u.walkPh || 0) + dt * (4.8 + moveSpeed * 3.2);
    }
    if ((u.atkT || 0) <= 0 && walkF > 0) {
      const stride = Math.sin(u.walkPh || 0);
      bLegLrx = lerp(bLegLrx, stride * 0.42, walkF);
      bLegRrx = lerp(bLegRrx, -stride * 0.42, walkF);
      bLrx = lerp(bLrx, -stride * 0.28, walkF);
      bRrx = lerp(bRrx, stride * 0.28, walkF);
      tiltX = lerp(tiltX, 0.14, walkF);
      bodyYaw += stride * 0.09 * walkF;
      squashY -= Math.abs(stride) * 0.03 * walkF;
      bWingFlap += Math.sin((u.walkPh || 0) * 1.4) * 0.2 * walkF;
    }

    if (u.hurtT > 0 && !u.isUlt) {
      const hf = Math.sin((u.hurtT / 0.2) * Math.PI);
      bHeadRx -= hf * 0.24;
      tiltX -= hf * 0.14;
      squashY -= hf * 0.09;
    }

    const bAnim = u.anim;
    if (bAnim) {
      const bk = Math.min(1, dt * 14);
      if (bAnim.lArm) {
        bAnim.lArm.rotation.x += (bLrx - bAnim.lArm.rotation.x) * bk;
        bAnim.lArm.rotation.z += (bLrz - bAnim.lArm.rotation.z) * bk;
      }
      if (bAnim.rArm) {
        bAnim.rArm.rotation.x += (bRrx - bAnim.rArm.rotation.x) * bk;
        bAnim.rArm.rotation.z += (bRrz - bAnim.rArm.rotation.z) * bk;
      }
      if (bAnim.lLeg) {
        bAnim.lLeg.rotation.x += (bLegLrx - bAnim.lLeg.rotation.x) * bk;
        bAnim.lLeg.rotation.z = 0.07;
      }
      if (bAnim.rLeg) {
        bAnim.rLeg.rotation.x += (bLegRrx - bAnim.rLeg.rotation.x) * bk;
        bAnim.rLeg.rotation.z = -0.07;
      }
      if (bAnim.head) bAnim.head.rotation.x += (bHeadRx - bAnim.head.rotation.x) * bk;
      if (bAnim.lWing) bAnim.lWing.rotation.z += (-bWingFlap - bAnim.lWing.rotation.z) * bk;
      if (bAnim.rWing) bAnim.rWing.rotation.z += (bWingFlap - bAnim.rWing.rotation.z) * bk;
      if (bAnim.windHalo) bAnim.windHalo.rotation.z += dt * (u.isUlt ? 4.8 : u.atkT > 0 ? 2.4 : 0.95);
      if (bAnim.tail) bAnim.tail.rotation.y = Math.sin(k * (u.isUlt ? 6.0 : 2.5) + zi) * (u.isUlt ? 0.42 : 0.26);
      if (bAnim.crown) {
        bAnim.crown.position.y = 2.86 + Math.sin(k * (u.isUlt ? 6.2 : 2.6)) * (u.isUlt ? 0.14 : 0.08);
        bAnim.crown.rotation.y += dt * (u.isUlt ? 3.2 : 0.7);
      }
      if (bAnim.shards) {
        const shSpd = u.isUlt ? 4.8 : 1.9;
        const shRad = u.isUlt ? 1.25 : 1.48;
        bAnim.shards[0].position.set(-shRad + Math.sin(k * shSpd) * 0.14, 2.08 + Math.sin(k * (shSpd + 0.9)) * 0.15, -0.35 + Math.cos(k * shSpd) * 0.14);
        bAnim.shards[1].position.set(shRad - Math.sin(k * shSpd) * 0.14, 2.08 + Math.cos(k * (shSpd + 0.9)) * 0.15, -0.35 - Math.cos(k * shSpd) * 0.14);
        bAnim.shards[0].rotation.y += dt * (u.isUlt ? 4.2 : 1.4);
        bAnim.shards[1].rotation.y -= dt * (u.isUlt ? 4.2 : 1.4);
      }
    }

    if (isDying) {
      const dur = Math.max(0.28, u.slainDur || 0.68);
      const du = 1 - Math.max(0, u.slainT || 0) / dur;
      const kbYaw = u.slainHitYaw ?? u.baseYaw + Math.PI;
      ctx.raidBossSlainOpts.tiltXStart = tiltX;
      applyMonsterSlainStep(
        b,
        u.px,
        c[1],
        u.pz,
        u.baseYaw ?? 0,
        kbYaw,
        bossBaseScale,
        fxCol,
        du,
        u.fadeMats,
        ctx.raidBossSlainOpts
      );
      u.fadeDirty = true;
    } else if (isVanishing) {
      const dur = Math.max(0.18, u.vanishDur || 0.44);
      const du = 1 - Math.max(0, u.vanishT || 0) / dur;
      applyMonsterVanishStep(
        b,
        u.vanishX ?? u.px,
        c[1],
        u.vanishZ ?? u.pz,
        u.vanishYaw ?? u.baseYaw ?? 0,
        bossBaseScale,
        du,
        u.fadeMats
      );
      u.fadeDirty = true;
    } else {
      u.curBodyYaw = (u.curBodyYaw || 0) + (bodyYaw - (u.curBodyYaw || 0)) * Math.min(1, dt * 14);
      b.rotation.y = (u.baseYaw ?? 0) + u.curBodyYaw;
      b.rotation.x += (tiltX - b.rotation.x) * Math.min(1, dt * 10);
      b.rotation.z *= Math.exp(-12 * dt);
      let spawnMul = 1;
      let spawnLift = 0;
      if ((u.spawnT || 0) > 0) {
        const intro = evalMonsterSpawnIntro(b, fxCol, u.spawnT || 0, u.spawnDur || 0.52, u.fadeMats);
        spawnMul = intro.scaleMul;
        spawnLift = intro.liftY;
        u.fadeDirty = true;
      } else if (u.fadeDirty) {
        resetMonsterVisualFade(b, u.fadeMats);
        u.fadeDirty = false;
      }
      const sy = Math.max(0.68, 1 + squashY);
      const sxz = 1 / Math.sqrt(sy);
      b.scale.set(bossBaseScale * sxz * spawnMul, bossBaseScale * sy * spawnMul, bossBaseScale * sxz * spawnMul);
      const curLunge = (u.curLunge || 0) + (lungeDist - (u.curLunge || 0)) * Math.min(1, dt * 15);
      u.curLunge = curLunge;
      const curSlamY = (u.curSlamY || 0) + (slamY - (u.curSlamY || 0)) * Math.min(1, dt * (slamY > (u.curSlamY || 0) ? 24 : 16));
      u.curSlamY = curSlamY;
      b.position.set(u.px + Math.sin(u.baseYaw ?? 0) * curLunge, c[1] + curSlamY + spawnLift, u.pz + Math.cos(u.baseYaw ?? 0) * curLunge);
    }
  });

  ctx.mnm.forEach((b) => {
    const u = b.userData;
    const zi = u.i as number;
    const o = ctx.MN[zi][u.k];
    const c = ctx.IS[zi].p;
    const vis = zi < ctx.st.un && o.hp > 0;
    if (!pz) {
      if (!vis) {
        o.armorBreakT = 0;
        o.vulnT = 0;
        o.weakenT = 0;
        o.markT = 0;
        o.burnT = 0;
        o.bleedT = 0;
        o.poisonT = 0;
      } else {
        if ((o.armorBreakT || 0) > 0) o.armorBreakT = Math.max(0, (o.armorBreakT || 0) - dt);
        if ((o.vulnT || 0) > 0) o.vulnT = Math.max(0, (o.vulnT || 0) - dt);
        if ((o.weakenT || 0) > 0) o.weakenT = Math.max(0, (o.weakenT || 0) - dt);
        if ((o.markT || 0) > 0) o.markT = Math.max(0, (o.markT || 0) - dt);
        if ((o.burnT || 0) > 0) o.burnT = Math.max(0, (o.burnT || 0) - dt);
        if ((o.bleedT || 0) > 0) o.bleedT = Math.max(0, (o.bleedT || 0) - dt);
        if ((o.poisonT || 0) > 0) o.poisonT = Math.max(0, (o.poisonT || 0) - dt);
      }
    }
    const homeX = c[0] + Math.cos(u.a0) * u.r;
    const homeZ = c[2] + Math.sin(u.a0) * u.r;
    const zCol = zi % 4 === 1 ? 0x60ffda : zi % 4 === 2 ? 0xff6a28 : zi % 4 === 3 ? 0xd460ff : u.k & 1 ? 0xffb830 : 0x68c4ff;
    const mnMeta = getRaidMinionTierMeta(o.grade, u.k);
    const baseScale = (0.36 + Math.min(5, zi) * 0.02) * mnMeta.scaleMul;

    if (u.wasVis == null) u.wasVis = vis;
    if (!u.wasVis && vis) {
      u.wasVis = true;
      u.slainT = 0;
      u.vanishT = 0;
      u.hop = 0;
      u.walkF = 0;
      u.curBodyYaw = 0;
      u.curLunge = 0;
      u.px = homeX;
      u.pz = homeZ;
      b.rotation.set(0, u.baseYaw ?? b.rotation.y, 0);
      b.position.set(homeX, c[1], homeZ);
      if (k > 0.3) {
        u.spawnT = 0.52;
        u.spawnDur = 0.52;
        u.fadeDirty = true;
        ctx.setEternalEnemyVisualFade(b, 0.16, zCol, 0.45, u.fadeMats);
        if (showMonster && !ctx.FAR) {
          ctx.world.fx.eternalMonsterSpawnFx(
            homeX,
            c[1] + 0.02,
            homeZ,
            zCol,
            Math.max(0.85, baseScale / 0.36),
            false,
            (u.k & 1) !== 0
          );
        }
      }
    } else if (u.wasVis && !vis) {
      u.wasVis = false;
      if (zi < ctx.st.un && o.hp <= 0 && !pz && k > 0.3) {
        const sd = (u.k & 1) !== 0 ? 0.56 : 0.48;
        u.slainT = sd;
        u.slainDur = sd;
        u.slainX = b.position.x;
        u.slainZ = b.position.z;
        u.slainYaw = (u.baseYaw ?? b.rotation.y) + Math.PI;
        u.fadeDirty = true;
        if (showMonster && !ctx.FAR) {
          ctx.world.fx.eternalMonsterSlainFx(b.position.x, c[1], b.position.z, zCol, 0xffe082, u.slainYaw, Math.max(0.85, baseScale / 0.36), false, (u.k & 1) !== 0);
        }
      } else if (o.hp > 0 && !pz && k > 0.3) {
        u.vanishT = 0.44;
        u.vanishDur = 0.44;
        u.vanishX = b.position.x;
        u.vanishZ = b.position.z;
        u.vanishYaw = u.baseYaw ?? b.rotation.y;
        u.fadeDirty = true;
        if (showMonster && !ctx.FAR) {
          ctx.world.fx.eternalMonsterVanishFx(b.position.x, c[1] + 0.02, b.position.z, zCol, Math.max(0.85, baseScale / 0.36));
        }
      }
    }

    if ((u.spawnT || 0) > 0 && !pz) u.spawnT = Math.max(0, (u.spawnT || 0) - dt);
    if ((u.slainT || 0) > 0 && !pz) u.slainT = Math.max(0, (u.slainT || 0) - dt);
    if ((u.vanishT || 0) > 0 && !pz) u.vanishT = Math.max(0, (u.vanishT || 0) - dt);

    if (u.px == null || (!vis && (u.slainT || 0) <= 0 && (u.vanishT || 0) <= 0)) {
      u.px = homeX;
      u.pz = homeZ;
      u.vx = 0;
      u.vz = 0;
      u.mvg = false;
      u.hop = 0;
      u.walkPh = 0;
      u.lungeX = 0;
      u.lungeZ = 0;
      u.curLunge = 0;
      u.curBodyYaw = 0;
      u.aiState = 'patrol_idle';
      u.patPauseT = rnd(0.8, 2.4) + (u.k % 3) * 0.35;
      u.patWalkT = 0;
      u.patX = homeX;
      u.patZ = homeZ;
    }
    u.hurtT = Math.max(0, (u.hurtT || 0) - dt);
    u.stunT = Math.max(0, (u.stunT || 0) - dt);
    if (u.baseYaw == null) u.baseYaw = b.rotation.y;

    const brM = Math.sin(k * 2.5 + u.k * 1.4);
    let tiltX = 0;
    let tiltZ = 0;
    let bodyYaw = 0;
    let squashY = brM * 0.025;
    let lungeDist = 0;
    let moveSpeed = 0;
    let mLrx = -0.14 + brM * 0.05;
    let mRrx = -0.14 - brM * 0.05;
    let mLrz = -0.16;
    let mRrz = 0.16;
    let mHeadRx = brM * 0.035;
    let mHeadRy = 0;
    let mWingFlap = brM * 0.18;

    if (!vis) {
      u.atkT = 0;
      u.comboLeft = 0;
      u.readyT = 0;
      u.recoverT = 0;
      u.stunT = 0;
      u.needReady = true;
      u.telegraphDone = false;
      u.lockedTarget = null;
      u.lastTarget = null;
    } else if (!pz && (u.stunT || 0) > 0) {
      u.atkT = 0;
      u.comboLeft = 0;
      u.telegraphDone = false;
      u.mvg = false;
      u.vx = 0;
      u.vz = 0;
      tiltX = 0.16;
      tiltZ = Math.sin(k * 12 + u.k) * 0.14;
      bodyYaw = Math.sin(k * 11 + u.k) * 0.24;
      squashY = -0.08;
      mHeadRx = 0.26;
      mHeadRy = Math.sin(k * 14 + u.k) * 0.35;
      mLrx = -0.35;
      mRrx = -0.35;
    } else if (!pz) {
      const raiders = zoneRaiders[zi] || [];
      const koDisciples = zoneKoDisciples[zi] || [];
      let nearest: VillagerEntity | null = null;
      let nearDist = Infinity;

      const prev = u.lockedTarget as VillagerEntity | null | undefined;
      if (prev && raiders.includes(prev)) {
        const pd = Math.hypot(prev.m.position.x - u.px, prev.m.position.z - u.pz);
        if (pd <= 3.8) {
          nearest = prev;
          nearDist = pd;
        }
      }
      let bestScore = nearest ? nearDist * 0.72 : Infinity;
      for (const v of raiders) {
        const dd = Math.hypot(v.m.position.x - u.px, v.m.position.z - u.pz);
        const aggroScore = dd * (v.sx?.ln === 1 || v.sx?.ln === 6 || v.sx?.ln === 7 || v.sx?.ln === 12 ? 0.82 : 1);
        if (aggroScore < bestScore) {
          bestScore = aggroScore;
          nearDist = dd;
          nearest = v;
        }
      }

      const zoneBoss = ctx.bms.find((bm) => {
        const bzi = bm.userData.i as number;
        return bzi === zi && bzi < ctx.st.un && (ctx.bossHP[bzi]?.[bm.userData.k]?.hp ?? 0) > 0;
      });

      // Assist nearby aggroed Boss or sibling minions when idle
      if (!nearest && raiders.length > 0) {
        const bossTarget = zoneBoss?.userData.lockedTarget as VillagerEntity | null | undefined;
        if (bossTarget && raiders.includes(bossTarget)) {
          const bd = Math.hypot(bossTarget.m.position.x - u.px, bossTarget.m.position.z - u.pz);
          if (bd <= 4.8) {
            nearest = bossTarget;
            nearDist = bd;
          }
        }
        if (!nearest) {
          for (const otherM of ctx.mnm) {
            if (
              otherM === b ||
              otherM.userData.i !== zi ||
              zi >= ctx.st.un ||
              (ctx.MN[zi]?.[otherM.userData.k]?.hp ?? 0) <= 0
            )
              continue;
            const allyT = otherM.userData.lockedTarget as VillagerEntity | null | undefined;
            if (allyT && raiders.includes(allyT)) {
              const ad = Math.hypot(allyT.m.position.x - u.px, allyT.m.position.z - u.pz);
              if (ad <= 4.4) {
                nearest = allyT;
                nearDist = ad;
                break;
              }
            }
          }
        }
      }
      u.lockedTarget = nearest;
      let desVx = 0;
      let desVz = 0;

      if (nearest) {
        if (nearDist <= 1.85) {
          o.lastCombatT = k;
        }
        if (u.lastTarget !== nearest) {
          u.lastTarget = nearest;
          u.needReady = true;
          if ((u.atkT || 0) <= 0) {
            u.comboLeft = 0;
            u.readyT = rnd(0.35, 0.58);
          }
        }

        const dx = nearest.m.position.x - u.px;
        const dz = nearest.m.position.z - u.pz;
        const dist = Math.hypot(dx, dz);
        const approachAng = Math.atan2(u.pz - nearest.m.position.z, u.px - nearest.m.position.x);
        const slotBias = ((u.k % 3) - 1) * 0.34;
        const ringR = 0.62;
        const goalX = nearest.m.position.x + Math.cos(approachAng + slotBias) * ringR;
        const goalZ = nearest.m.position.z + Math.sin(approachAng + slotBias) * ringR;
        const gdx = goalX - u.px;
        const gdz = goalZ - u.pz;
        const gDist = Math.hypot(gdx, gdz);

        const aimYaw = Math.atan2(dx, dz);
        let yawDiff = aimYaw - u.baseYaw;
        while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
        while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
        const facingTarget = Math.abs(yawDiff) <= 0.36;

        if ((u.atkT || 0) > 0) {
          u.aiState = 'attack';
          u.mvg = false;
          u.atkT = Math.max(0, u.atkT - dt);
          const dur = u.atkDur || 0.62;
          const p = 1 - u.atkT / dur;
          const useRight = (u.k & 1) === 0;
          if (p < 0.38) {
            const w = Math.sin((p / 0.38) * Math.PI * 0.5);
            tiltX = -w * 0.24;
            squashY = -w * 0.14;
            lungeDist = -w * 0.08;
            mHeadRx = -w * 0.28;
            mWingFlap = w * 0.52;
            if (u.isFin) {
              mLrx = -w * 2.3;
              mRrx = -w * 2.3;
              bodyYaw = 0;
              if (p >= 0.14 && !u.telegraphDone) {
                u.telegraphDone = true;
                if (showMonster && !ctx.FAR) {
                  ctx.world.fx.flash(u.px, c[1] + 0.56, u.pz, zCol, 0.45, 0.16);
                }
              }
            } else if (useRight) {
              bodyYaw = -w * 0.34;
              mRrx = -w * 2.1;
              mRrz = 0.44 * w;
              mLrx = -0.34;
            } else {
              bodyYaw = w * 0.34;
              mLrx = -w * 2.1;
              mLrz = -0.44 * w;
              mRrx = -0.34;
            }
          } else {
            const sw = Math.min(1, (p - 0.38) / 0.24);
            const s = Math.sin(((p - 0.38) / 0.62) * Math.PI);
            const settle = Math.max(0, (p - 0.68) / 0.32);
            const impSq = Math.sin(Math.min(1, Math.max(0, (p - 0.44) / 0.34)) * Math.PI);
            tiltX = s * (u.isFin ? 0.42 : 0.3);
            squashY = -impSq * (u.isFin ? 0.15 : 0.1);
            lungeDist = s * (u.isFin ? 0.22 : 0.14);
            mHeadRx = s * 0.24;
            mWingFlap = -s * 0.55;
            if (u.isFin) {
              mLrx = lerp(-2.3, 0.48, sw);
              mRrx = lerp(-2.3, 0.48, sw);
              bodyYaw = 0;
            } else if (useRight) {
              bodyYaw = lerp(-0.34, 0.38, sw) * (1 - settle * 0.8);
              mRrx = lerp(-2.1, 0.38, sw);
              mRrz = lerp(0.44, -0.6, sw);
              mLrx = -0.26;
            } else {
              bodyYaw = lerp(0.34, -0.38, sw) * (1 - settle * 0.8);
              mLrx = lerp(-2.1, 0.38, sw);
              mLrz = lerp(-0.44, 0.6, sw);
              mRrx = -0.26;
            }
          }
          if (p >= 0.48 && !u.hitDone) {
            u.hitDone = true;
            const clawTilt = u.isFin ? 0.14 : useRight ? -0.42 : 0.42;
            if (showMonster) {
              ctx.world.fx.slash(u.px, c[1] + 0.36, u.pz, u.baseYaw, zCol, clawTilt, u.isFin ? 0.76 : 0.62, 2.2);
              ctx.world.fx.hitImpact(nearest.m.position.x, c[1] + 0.44, nearest.m.position.z, zCol, u.isFin ? 0.72 : 0.56, u.baseYaw);
            }
            ctx.cb.sfx('hit', u.px, u.pz, { vol: 0.45, pitch: 1.15 });
            if (nearest.sx && !nearest.sx.ko && dist <= 1.15) {
              const def = Math.max(0, ctx.getEffectiveStats(nearest.sx)[2]);
              const weakenMinion = (o.weakenT || 0) > 0 ? Math.max(0.5, 1 - (o.weakenPct || 0)) : 1;
              const rawBase = ctx.IS[zi].matk * ctx.st.m[zi] * mnMeta.atkMul * weakenMinion;
              const rawDmg = rawBase * (450 / (450 + def * 0.5));
              ctx.kn(nearest, rawDmg * (u.isFin ? 1.18 : 0.85), { kind: 'minion', zi, mk: u.k });
            }
          }
          if (u.atkT <= 0) {
            if ((u.comboLeft || 0) > 0) {
              u.aiState = 'ready';
              u.readyT = rnd(0.28, 0.44);
            } else {
              u.aiState = 'recover';
              u.recoverT = (rnd(1.35, 1.95) + (u.k % 2) * 0.24) * mnMeta.recoverMul;
            }
          }
        } else {
          const stopDist = u.aiState === 'chase' ? 0.68 : 0.88;
          const keepRecovering = (u.recoverT || 0) > 0 && dist <= 1.05;
          if (!keepRecovering && (dist > stopDist || (dist > 0.64 && gDist > (u.aiState === 'chase' ? 0.24 : 0.48)))) {
            u.aiState = 'chase';
            u.mvg = true;
            u.needReady = true;
            u.comboLeft = 0;
            u.recoverT = Math.max(0, (u.recoverT || 0) - dt);
            const chaseRamp = dist < 1.35 ? Math.max(0.32, (dist - 0.55) / 0.8) : 1;
            const spd = 1.18 * chaseRamp;
            const moveDx = dist > 1.25 ? dx : gdx;
            const moveDz = dist > 1.25 ? dz : gdz;
            const moveD = Math.hypot(moveDx, moveDz);
            desVx = (moveDx / Math.max(1e-4, moveD)) * spd;
            desVz = (moveDz / Math.max(1e-4, moveD)) * spd;
          } else {
            u.mvg = false;
            if ((u.recoverT || 0) > 0) {
              u.aiState = 'recover';
              u.recoverT = Math.max(0, (u.recoverT || 0) - dt);
              tiltX = 0.06;
              squashY = -0.04;
              mLrx = -0.34 + brM * 0.04;
              mRrx = -0.38 - brM * 0.04;
            } else if (u.needReady || (u.readyT || 0) > 0) {
              u.aiState = 'ready';
              if (u.needReady) {
                u.readyT = rnd(0.36, 0.62);
                u.needReady = false;
              } else {
                u.readyT = Math.max(0, (u.readyT || 0) - dt);
              }
              tiltX = -0.07;
              squashY = -0.06;
              mLrx = -0.44 + brM * 0.04;
              mRrx = -0.5 - brM * 0.04;
            } else if (facingTarget) {
              u.aiState = 'attack';
              if (!u.comboLeft || u.comboLeft <= 0) {
                u.comboLeft =
                  Math.random() < mnMeta.comboChance
                    ? mnMeta.grade === 'brutal' && Math.random() < 0.35
                      ? 3
                      : 2
                    : 1;
              }
              const isSecond = u.comboLeft === 1 && Math.random() < 0.85;
              u.comboLeft--;
              u.atkT = isSecond ? 0.7 : 0.6;
              u.atkDur = u.atkT;
              u.isFin = isSecond;
              u.hitDone = false;
              u.telegraphDone = false;
            } else {
              u.aiState = 'ready';
            }
          }
        }
      } else {
        u.lastTarget = null;
        u.atkT = 0;
        u.comboLeft = 0;
        u.readyT = 0;
        u.needReady = true;
        u.recoverT = Math.max(0, (u.recoverT || 0) - dt);
        if (k - (o.lastCombatT ?? -99) >= 2.5) {
          const fullHp = o.mh * ctx.st.m[zi];
          if (o.hp > 0 && o.hp < fullHp) {
            o.hp = Math.min(fullHp, o.hp + fullHp * 0.05 * dt);
            if (showMonster && !ctx.FAR && k - (o.regenFxT ?? -99) >= 1.1) {
              o.regenFxT = k;
              ctx.world.fx.flash(u.px, c[1] + 0.35, u.pz, 0x5cf59b, 0.42, 0.25);
            }
          }
        }

        if (u.aiState !== 'patrol_walk' && u.aiState !== 'patrol_idle') {
          u.aiState = 'patrol_idle';
          u.patPauseT = rnd(1.0, 2.2);
          u.mvg = false;
        }

        if (u.aiState === 'patrol_idle') {
          u.mvg = false;
          u.patPauseT = Math.max(0, (u.patPauseT ?? 1.5) - dt);
          mHeadRy = Math.sin(k * 0.95 + u.k * 1.7) * 0.22;
          if (u.patPauseT <= 0) {
            let pickedX = homeX;
            let pickedZ = homeZ;
            for (let tries = 0; tries < 10; tries++) {
              const ang = u.a0 + rnd(-1.35, 1.35);
              const rad = rnd(Math.max(1.55, u.r * 0.72), Math.min(3.55, u.r * 1.18));
              const cxP = c[0] + Math.cos(ang) * rad;
              const czP = c[2] + Math.sin(ang) * rad;
              if (Math.hypot(cxP - u.px, czP - u.pz) < 0.9) continue;
              if (zoneBoss && Math.hypot(cxP - zoneBoss.position.x, czP - zoneBoss.position.z) < 1.35) continue;
              const hitsShrine = islandCols.some(
                (col) => Math.hypot(col.x - c[0], col.z - c[2]) <= 5.5 && Math.hypot(cxP - col.x, czP - col.z) < col.r + 0.56
              );
              if (hitsShrine) continue;
              pickedX = cxP;
              pickedZ = czP;
              break;
            }
            u.patX = pickedX;
            u.patZ = pickedZ;
            u.patWalkT = 0;
            u.aiState = 'patrol_walk';
          }
        } else {
          const patX = u.patX ?? homeX;
          const patZ = u.patZ ?? homeZ;
          const pdx = patX - u.px;
          const pdz = patZ - u.pz;
          const pd = Math.hypot(pdx, pdz);
          u.patWalkT = (u.patWalkT || 0) + dt;
          if (pd <= 0.2 || u.patWalkT >= 4.6) {
            u.aiState = 'patrol_idle';
            u.patPauseT = rnd(1.5, 3.2);
            u.mvg = false;
          } else {
            u.mvg = true;
            const pSpd = 0.58;
            desVx = (pdx / pd) * pSpd;
            desVz = (pdz / pd) * pSpd;
          }
        }
      }

      const pushAvoid = (ax: number, az: number, rad: number, strength: number, slide = 0) => {
        const ex = u.px - ax;
        const ez = u.pz - az;
        const ed = Math.hypot(ex, ez);
        if (ed > 1e-4 && ed < rad) {
          const f = ((rad - ed) / rad) * strength;
          const rx = ex / ed;
          const rz = ez / ed;
          if (slide > 0) {
            const side = desVx * -rz + desVz * rx >= 0 ? 1 : -1;
            desVx += (rx - rz * side * slide) * f;
            desVz += (rz + rx * side * slide) * f;
          } else {
            desVx += rx * f;
            desVz += rz * f;
          }
        }
      };
      if (u.mvg) {
        if (zoneBoss) pushAvoid(zoneBoss.position.x, zoneBoss.position.z, 1.18, 1.85, 0.55);
        for (const col of islandCols) {
          if (Math.hypot(col.x - c[0], col.z - c[2]) <= 5.5) {
            pushAvoid(col.x, col.z, col.r + 0.46, 1.55, 0.65);
          }
        }
        for (const koV of koDisciples) {
          pushAvoid(koV.m.position.x, koV.m.position.z, 0.88, 2.2);
        }
        for (const otherM of ctx.mnm) {
          if (
            otherM === b ||
            otherM.userData.i !== zi ||
            zi >= ctx.st.un ||
            (ctx.MN[zi]?.[otherM.userData.k]?.hp ?? 0) <= 0
          )
            continue;
          pushAvoid(otherM.userData.px, otherM.userData.pz, 0.58, 1.05);
        }
        for (const rv of raiders) {
          pushAvoid(rv.m.position.x, rv.m.position.z, rv === nearest ? 0.62 : 0.68, rv === nearest ? 0.95 : 1.25);
        }
      }

      const desSpd = Math.hypot(desVx, desVz);
      const maxSpd = nearest ? 1.22 : 0.72;
      if (desSpd > maxSpd) {
        desVx = (desVx / desSpd) * maxSpd;
        desVz = (desVz / desSpd) * maxSpd;
      }
      const blend = 1 - Math.exp(-(u.mvg ? 10 : 16) * dt);
      u.vx = (u.vx || 0) + (desVx - (u.vx || 0)) * blend;
      u.vz = (u.vz || 0) + (desVz - (u.vz || 0)) * blend;
      if (!u.mvg && Math.hypot(u.vx, u.vz) < 0.05) {
        u.vx = 0;
        u.vz = 0;
      }
      u.px += u.vx * dt;
      u.pz += u.vz * dt;
      moveSpeed = Math.hypot(u.vx, u.vz);

      const turnYawSmooth = (targetYaw: number, rate: number) => {
        let yd = targetYaw - u.baseYaw;
        while (yd > Math.PI) yd -= Math.PI * 2;
        while (yd < -Math.PI) yd += Math.PI * 2;
        u.baseYaw += yd * rate;
      };

      if (nearest && !u.mvg) {
        const swingP = (u.atkT || 0) > 0 ? 1 - u.atkT / (u.atkDur || 0.6) : 0;
        if ((u.atkT || 0) <= 0 || swingP < 0.36) {
          turnYawSmooth(Math.atan2(nearest.m.position.x - u.px, nearest.m.position.z - u.pz), 1 - Math.exp(-8.5 * dt));
        }
      } else if (u.mvg && moveSpeed > 0.08) {
        turnYawSmooth(Math.atan2(u.vx, u.vz), 1 - Math.exp(-7 * dt));
      }

      const rdx = u.px - c[0];
      const rdz = u.pz - c[2];
      const rd = Math.hypot(rdx, rdz);
      if (rd > 4.25) {
        u.px = c[0] + (rdx / rd) * 4.25;
        u.pz = c[2] + (rdz / rd) * 4.25;
      }
    }

    const targetWalkF = vis && !pz && (u.atkT || 0) <= 0 && moveSpeed > 0.08 ? Math.min(1, moveSpeed / 0.72) : 0;
    u.walkF = (u.walkF || 0) + (targetWalkF - (u.walkF || 0)) * (1 - Math.exp(-12 * dt));
    const walkF = u.walkF;
    if (walkF > 0.02) {
      u.walkPh = (u.walkPh || 0) + dt * (5.2 + moveSpeed * 3.0);
    }
    const stridePh = u.walkPh || 0;
    if ((u.atkT || 0) <= 0 && walkF > 0) {
      // Legless floating spirit glide: forward swoop pitch, gentle banking, swept-back arms
      tiltX = lerp(tiltX, 0.24, walkF);
      tiltZ = Math.sin(k * 3.4 + u.k * 1.1) * 0.075 * walkF;
      bodyYaw += Math.sin(k * 3.1 + u.k * 1.1) * 0.07 * walkF;
      mLrx = lerp(mLrx, 0.34, walkF);
      mRrx = lerp(mRrx, 0.34, walkF);
      mLrz = lerp(mLrz, -0.32, walkF);
      mRrz = lerp(mRrz, 0.32, walkF);
      squashY -= Math.sin(stridePh) * 0.03 * walkF;
      mWingFlap = Math.sin(stridePh * 1.6) * 0.34 * walkF;
    }
    if (u.hurtT > 0) {
      const hf = Math.sin((u.hurtT / 0.2) * Math.PI);
      mHeadRx -= hf * 0.26;
      tiltX -= hf * 0.18;
      squashY -= hf * 0.1;
    }

    const mAnim = u.anim;
    if (mAnim) {
      const mk = Math.min(1, dt * 15);
      if (mAnim.lArm) {
        mAnim.lArm.rotation.x += (mLrx - mAnim.lArm.rotation.x) * mk;
        mAnim.lArm.rotation.z += (mLrz - mAnim.lArm.rotation.z) * mk;
      }
      if (mAnim.rArm) {
        mAnim.rArm.rotation.x += (mRrx - mAnim.rArm.rotation.x) * mk;
        mAnim.rArm.rotation.z += (mRrz - mAnim.rArm.rotation.z) * mk;
      }
      if (mAnim.head) {
        mAnim.head.rotation.x += (mHeadRx - mAnim.head.rotation.x) * mk;
        mAnim.head.rotation.y += (mHeadRy - mAnim.head.rotation.y) * mk;
      }
      if (mAnim.tail) {
        mAnim.tail.rotation.y = Math.sin(k * (walkF > 0 ? 5.6 : 2.6) + u.k) * (walkF > 0 ? 0.36 : 0.18);
        mAnim.tail.rotation.x = walkF > 0 ? 0.16 * walkF : 0;
      }
      if (mAnim.hoverBase) {
        mAnim.hoverBase.rotation.y += dt * ((u.atkT || 0) > 0 ? 5.2 : walkF > 0 ? 3.8 : 1.75);
      }
      if (mAnim.lWing) mAnim.lWing.rotation.z += (-mWingFlap - mAnim.lWing.rotation.z) * mk;
      if (mAnim.rWing) mAnim.rWing.rotation.z += (mWingFlap - mAnim.rWing.rotation.z) * mk;
      if (mAnim.auraRing) mAnim.auraRing.rotation.z += dt * ((u.atkT || 0) > 0 ? 3.2 : 1.35);
    }

    const atkHop =
      (u.atkT || 0) > 0 && u.isFin
        ? Math.sin(Math.min(1, Math.max(0, (1 - (u.atkT || 0) / (u.atkDur || 0.7) - 0.32) / 0.42)) * Math.PI) * 0.22
        : 0;
    const hoverFloat = vis ? 0.032 + Math.sin(k * 3.1 + u.k * 1.6) * 0.032 + walkF * 0.025 : 0;
    const targetHop = hoverFloat + atkHop;
    u.hop = (u.hop || 0) + (targetHop - (u.hop || 0)) * Math.min(1, dt * 14);

    const isDying = !vis && (u.slainT || 0) > 0;
    const isVanishing = !vis && (u.vanishT || 0) > 0;
    b.visible = (vis || isDying || isVanishing) && showMonster;

    if (isDying) {
      const dur = Math.max(0.28, u.slainDur || 0.5);
      const du = 1 - Math.max(0, u.slainT || 0) / dur;
      const kbYaw = u.slainYaw ?? (u.baseYaw ?? 0) + Math.PI;
      ctx.raidMinionSlainOpts.tiltXStart = tiltX;
      ctx.raidMinionSlainOpts.tiltZStart = tiltZ;
      ctx.raidMinionSlainOpts.tiltZEnd = ((u.k & 1) === 0 ? 1 : -1) * 0.34;
      applyMonsterSlainStep(
        b,
        u.slainX ?? u.px,
        c[1],
        u.slainZ ?? u.pz,
        u.baseYaw ?? 0,
        kbYaw,
        baseScale,
        zCol,
        du,
        u.fadeMats,
        ctx.raidMinionSlainOpts
      );
      b.visible = showMonster;
      u.fadeDirty = true;
    } else if (isVanishing) {
      const dur = Math.max(0.18, u.vanishDur || 0.44);
      const du = 1 - Math.max(0, u.vanishT || 0) / dur;
      applyMonsterVanishStep(
        b,
        u.vanishX ?? u.px,
        c[1],
        u.vanishZ ?? u.pz,
        u.vanishYaw ?? u.baseYaw ?? 0,
        baseScale,
        du,
        u.fadeMats
      );
      b.visible = showMonster;
      if (mAnim?.blob) {
        mAnim.blob.position.y = 0.015;
        mAnim.blob.scale.setScalar(1);
      }
      u.fadeDirty = true;
    } else {
      u.curBodyYaw = (u.curBodyYaw || 0) + (bodyYaw - (u.curBodyYaw || 0)) * Math.min(1, dt * 15);
      b.rotation.y = (u.baseYaw ?? 0) + u.curBodyYaw;
      b.rotation.x += (tiltX - b.rotation.x) * Math.min(1, dt * 11);
      b.rotation.z += (tiltZ - b.rotation.z) * Math.min(1, dt * 11);
      const curLunge = (u.curLunge || 0) + (lungeDist - (u.curLunge || 0)) * Math.min(1, dt * 16);
      u.curLunge = curLunge;
      u.lungeX = Math.sin(u.baseYaw ?? 0) * curLunge;
      u.lungeZ = Math.cos(u.baseYaw ?? 0) * curLunge;
      let spawnMul = 1;
      let spawnLift = 0;
      if ((u.spawnT || 0) > 0) {
        const intro = evalMonsterSpawnIntro(b, zCol, u.spawnT || 0, u.spawnDur || 0.52, u.fadeMats);
        spawnMul = intro.scaleMul;
        spawnLift = intro.liftY;
        u.fadeDirty = true;
      } else if (u.fadeDirty) {
        resetMonsterVisualFade(b, u.fadeMats);
        u.fadeDirty = false;
      }
      b.position.y = c[1] + u.hop + spawnLift;
      if (mAnim?.blob) {
        mAnim.blob.position.y = 0.015 - u.hop / baseScale;
        mAnim.blob.scale.setScalar(Math.max(0.68, 1 - u.hop * 0.9));
      }
      const sy = Math.max(0.66, 1 + squashY);
      const sxz = 1 / Math.sqrt(sy);
      b.scale.set(baseScale * sxz * spawnMul, baseScale * sy * spawnMul, baseScale * sxz * spawnMul);
    }
  });

  // 3-pass non-overlapping separation for Shrines, Bosses, Minions, and grounded Raid Disciples
  // Monsters NEVER shove disciples (and KO'd disciples NEVER yield to monsters or standing disciples)
  for (let z = 0; z < ctx.st.un && z < ctx.IS.length; z++) {
    const c = ctx.IS[z].p;
    const ents: {
      x: number;
      z: number;
      r: number;
      fixed: boolean;
      ko?: boolean;
      minion?: THREE.Group;
      disciple?: VillagerEntity;
    }[] = [];

    for (const col of islandCols) {
      if (Math.hypot(col.x - c[0], col.z - c[2]) <= 5.5) {
        ents.push({ x: col.x, z: col.z, r: col.r, fixed: true });
      }
    }
    for (const b of ctx.bms) {
      const bzi = b.userData.i as number;
      if (bzi === z && bzi < ctx.st.un && (ctx.bossHP[bzi]?.[b.userData.k]?.hp ?? 0) > 0) {
        ents.push({ x: b.position.x, z: b.position.z, r: 0.72, fixed: true });
      }
    }
    for (const b of ctx.mnm) {
      const mzi = b.userData.i as number;
      if (mzi === z && mzi < ctx.st.un && (ctx.MN[mzi]?.[b.userData.k]?.hp ?? 0) > 0) {
        ents.push({ x: b.userData.px, z: b.userData.pz, r: 0.36, fixed: false, minion: b });
      }
    }
    for (const v of ctx.world.vs) {
      const d = v.sx;
      if (!d || !v.hold || d.st !== 'raid' || d.isl !== z || v.av2?.lp) continue;
      if (Math.hypot(v.m.position.x - c[0], v.m.position.z - c[2]) > 5.4) continue;
      const isChant = typeof d.ko === 'object' && d.ko.ph >= 1;
      ents.push({
        x: v.m.position.x,
        z: v.m.position.z,
        r: d.ko ? (isChant ? 0.48 : 0.40) : 0.22,
        fixed: false,
        ko: !!d.ko,
        disciple: v,
      });
    }

    const maxIslandR = 4.6;
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < ents.length; i++) {
        const eA = ents[i];
        for (let j = i + 1; j < ents.length; j++) {
          const eB = ents[j];
          if (eA.fixed && eB.fixed) continue;
          const dx = eA.x - eB.x;
          const dz = eA.z - eB.z;
          const d = Math.hypot(dx, dz);
          const minD = eA.r + eB.r;
          if (d < minD) {
            let nx: number;
            let nz: number;
            if (d < 1e-4) {
              const ang = (i * 2.3 + j * 1.7) % (Math.PI * 2);
              nx = Math.cos(ang);
              nz = Math.sin(ang);
            } else {
              nx = dx / d;
              nz = dz / d;
            }
            const overlap = minD - d;
            if (eA.fixed) {
              eB.x -= nx * overlap;
              eB.z -= nz * overlap;
            } else if (eB.fixed) {
              eA.x += nx * overlap;
              eA.z += nz * overlap;
            } else if (eA.minion && eB.disciple) {
              // Monster yields 100% — never shoves disciple or crawling KO'd disciple
              eA.x += nx * overlap;
              eA.z += nz * overlap;
            } else if (eB.minion && eA.disciple) {
              // Monster yields 100% — never shoves disciple or crawling KO'd disciple
              eB.x -= nx * overlap;
              eB.z -= nz * overlap;
            } else if (eA.ko && !eB.ko) {
              eB.x -= nx * overlap;
              eB.z -= nz * overlap;
            } else if (eB.ko && !eA.ko) {
              eA.x += nx * overlap;
              eA.z += nz * overlap;
            } else {
              const half = overlap * 0.5;
              eA.x += nx * half;
              eA.z += nz * half;
              eB.x -= nx * half;
              eB.z -= nz * half;
            }
          }
        }
        if (!eA.fixed) {
          const rx = eA.x - c[0];
          const rz = eA.z - c[2];
          const rd = Math.hypot(rx, rz);
          if (rd > maxIslandR) {
            const s = maxIslandR / rd;
            eA.x = c[0] + rx * s;
            eA.z = c[2] + rz * s;
          }
        }
      }
    }

    const damp = 1 - Math.exp(-18 * dt);
    for (const e of ents) {
      if (e.fixed) continue;
      if (e.minion) {
        e.minion.userData.px = e.x;
        e.minion.userData.pz = e.z;
        const targetX = e.x + (e.minion.userData.lungeX || 0);
        const targetZ = e.z + (e.minion.userData.lungeZ || 0);
        const jumpD = Math.hypot(targetX - e.minion.position.x, targetZ - e.minion.position.z);
        if (jumpD > 1.2) {
          e.minion.position.x = targetX;
          e.minion.position.z = targetZ;
        } else {
          e.minion.position.x += (targetX - e.minion.position.x) * damp;
          e.minion.position.z += (targetZ - e.minion.position.z) * damp;
        }
      } else if (e.disciple) {
        const v = e.disciple;
        const sepD = Math.hypot(e.x - v.m.position.x, e.z - v.m.position.z);
        if (sepD > 1.2) {
          v.m.position.x = e.x;
          v.m.position.z = e.z;
        } else if (sepD > 0.001) {
          v.m.position.x += (e.x - v.m.position.x) * damp;
          v.m.position.z += (e.z - v.m.position.z) * damp;
        }
        if (v.av2) {
          const dLx = v.av2.dodgeLatX || 0;
          const dLz = v.av2.dodgeLatZ || 0;
          if (ctx.FAR && v.av2.lod) {
            v.av2.lod.position.x = v.m.position.x;
            v.av2.lod.position.z = v.m.position.z;
          }
          v.av2.grp.position.x = v.m.position.x + dLx;
          v.av2.grp.position.z = v.m.position.z + dLz;
        }
      }
    }
  }

  // Strictly cull off-zone actors so GPU/CPU never renders characters belonging to hidden islands
  const mcCull = ctx.world.manualControl;
  const manualWarpTarget =
    mcCull.active && mcCull.warpCast && mcCull.vsIdx != null ? ctx.world.vs[mcCull.vsIdx] : null;
  for (const v of ctx.world.vs) {
    const isChannelingKr =
      !v.wk &&
      !!v.sx &&
      (v === manualWarpTarget ||
        (!!v.raidWarp && !!v.hold) ||
        (!!v.retWarp && !!v.hold) ||
        (!!v.sx.ko &&
          !!v.hold &&
          (v.sx.st === 'raid' || v.sx.st === 'tower') &&
          typeof v.sx.ko === 'object' &&
          (v.sx.ko.ph ?? 0) >= 1));
    if (v.kr && !isChannelingKr) {
      ctx.disposeKr(v);
    }
    const hasActiveDg =
      !v.wk &&
      !!v.sx &&
      !v.hold &&
      v.sx.st === 'home' &&
      !v.sx.ceremony &&
      !v.sx.houseUp &&
      (!!v.sx.dao || (!!v.sx.as && v.sx.as.ph === 1));
    if (v.dg && !hasActiveDg) {
      ctx.scene.remove(v.dg);
      ctx.world.fx.disposeObjectTree(v.dg);
      v.dg = null;
    }

    const onTowerJump = !!(v.hold && (v.towerJumpRet || v.towerJumpIn));
    const onTowerActor = !!(v.hold && !v.towerJumpRet && !v.towerJumpIn && v.sx?.st === 'tower' && !v.towerOnSect);
    const onAbyssActor = !!(v.hold && v.sx?.st === 'abyss');
    const onSectActor =
      !onTowerActor &&
      !onTowerJump &&
      !onAbyssActor &&
      (!v.hold || !!v.raidWarp || (!!v.riftExit && v.riftExit.destSt !== 'raid') || !!v.towerOnSect);
    const showTowerClose = showArena && ctx.cb.isTowerCloseVisible();
    if (onTowerJump && !(showSect || showArena)) {
      if (v.m.visible) v.m.visible = false;
      if (v.av2) {
        if (v.av2.grp.visible) v.av2.grp.visible = false;
        if (v.av2.lod && v.av2.lod.visible) v.av2.lod.visible = false;
        if (v.av2.tur && v.av2.tur.visible) v.av2.tur.visible = false;
      }
      if (v.kr && v.kr.visible) v.kr.visible = false;
    } else if (onTowerActor && !showTowerClose) {
      if (v.m.visible) v.m.visible = false;
      if (v.av2) {
        if (v.av2.grp.visible) v.av2.grp.visible = false;
        if (v.av2.lod && v.av2.lod.visible) v.av2.lod.visible = false;
        if (v.av2.tur && v.av2.tur.visible) v.av2.tur.visible = false;
      }
      if (v.kr && v.kr.visible) v.kr.visible = false;
    } else if (onSectActor && !showSect) {
      if (v.m.visible) v.m.visible = false;
      if (v.sc && v.sc.visible) v.sc.visible = false;
      if (v.dg && v.dg.visible) v.dg.visible = false;
      if (v.ds && v.ds.visible) v.ds.visible = false;
      if (v.db && v.db.visible) v.db.visible = false;
      if (v.dorb && v.dorb.visible) v.dorb.visible = false;
      if (v.av2) {
        if (v.av2.grp.visible) v.av2.grp.visible = false;
        if (v.av2.lod && v.av2.lod.visible) v.av2.lod.visible = false;
        if (v.av2.tur && v.av2.tur.visible) v.av2.tur.visible = false;
      }
      if (v.kr && v.kr.visible) v.kr.visible = false;
    } else if (!onTowerJump && !onTowerActor && !onSectActor && !onAbyssActor && !showMonster) {
      if (v.m.visible) v.m.visible = false;
      if (v.av2) {
        if (v.av2.grp.visible) v.av2.grp.visible = false;
        if (v.av2.lod && v.av2.lod.visible) v.av2.lod.visible = false;
        if (v.av2.tur && v.av2.tur.visible) v.av2.tur.visible = false;
      }
      if (v.kr && v.kr.visible) v.kr.visible = false;
    } else {
      if (v.dg && onSectActor && showSect && hasActiveDg && !v.dg.visible) {
        v.dg.visible = true;
      }
      if (onSectActor && showSect) {
        if (v.ds && !v.ds.visible) v.ds.visible = true;
        if (v.db && !v.db.visible) v.db.visible = true;
        if (v.dorb && !v.dorb.visible) v.dorb.visible = true;
      }
      if (v.kr && isChannelingKr && !v.kr.visible) {
        v.kr.visible = true;
      }
    }
  }
}
