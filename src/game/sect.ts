import * as THREE from 'three';
import {
  AUC,
  BN,
  computeLineageSkillPower,
  computeWorkerSpecialty,
  COST,
  CP,
  DISCIPLE_GRADE_META,
  DISCIPLE_NAMES,
  type DiscipleGrade,
  ensureDiscipleQuest,
  FN,
  getBossRespawnSec,
  getDiscipleExpNeed,
  getDiscipleQuestBonus,
  getIslandExpandEssenceCost,
  getMinionRespawnSec,
  getWeaponCategoryPerk,
  LINEAGE_KITS,
  LINEAGE_SCROLL_CRAFT_COST,
  LN,
  LN_MOVES,
  MV,
  NB,
  PROCESSING_RECIPE_MAP,
  PROCESSING_RECIPES,
  RECRUIT_PITY_IMMORTAL,
  rollDiscipleGrade,
  rollDisciplePersonalQuest,
  SHOP_CATEGORY_ORDER,
  SKILL_UNLOCK_LVS,
  TC,
  TN,
  TOTAL_LINEAGE_COUNT,
  TRAVELING_MERCHANTS,
  WORKER_SPECIALTIES,
  ZCOLS,
  zoneLvRange,
  zoneTitle,
  zoneUnlockLv,
} from './constants';
import {
  adaptDiscipleGearToLineage,
  adaptGearOnLineageSwitch,
  effStats,
  ensureDiscipleGear,
  GEAR_RARITY_NAME,
  GEAR_SLOTS,
  computeGearStats,
  gearSalvageValue,
  getDiscipleAttackRange,
  getDiscipleAttackSpeed,
  getDiscipleMoveSpeed,
  getManualWalkSpeed,
  getDiscipleWeaponCategory,
  getWeaponAnimGroup,
  getWeaponCombatProfile,
  evalManualDashSpeedMul,
  MANUAL_AIR_SPEED_MUL,
  MANUAL_ATTACK_WALK_MUL,
  MANUAL_DASH_DURATION,
  MANUAL_GLIDE_FALL_SPEED,
  MANUAL_GLIDE_MIN_SPEED_MUL,
  MANUAL_GLIDE_SPEED_MUL,
  MANUAL_GUARD_WALK_MUL,
  MANUAL_JUMP_DURATION,
  MANUAL_JUMP_GRAVITY,
  MANUAL_JUMP_HEIGHT,
  MANUAL_SKILL_WALK_MUL,
  MANUAL_WARP_DURATION,
  getWeaponFxColor,
  pickWeaponCombo,
  previewLineageSwitchGear,
  rollMonsterDropGear,
  sanitizeLegacyGearElement,
  type WeaponSpecialAttack,
} from './gear';
import {
  autoAwakenAndEquipAllFromVaultHelper,
  autoEquipDiscipleFromVaultHelper,
  autoLootAndEquipGearHelper,
  equipVaultItemWithAwakenHelper,
  getWeakerPullItemIdsHelper,
  getWeakerVaultItemIdsHelper,
  migrateGearVaultHelper,
  salvageVaultItemHelper,
  salvageVaultItemsByIdsHelper,
  salvageVaultLowRarityHelper,
  salvageWeakerVaultHelper,
  storeWeaponInVault,
  unequipSlotToVaultHelper,
  type GearVaultContext,
} from './sectGearVault';
import {
  buildIndustryOverviewData,
  buildMerchantVisitPurchase,
  createDefaultIndustryState,
  normalizeIndustryState,
  pickAutoIndustryRecipe,
} from './sectIndustry';
import {
  computeProsperityInfo,
  computeSectClaimableCount,
  computeSectLevelBuffs,
  computeSectMilestones,
  computeSectVillagerRows,
} from './sectLevelHelpers';
import { computeActorMeta, computeMasterMeta, type ActorMetaContext } from './sectActorMeta';
import {
  ensureRecruitBoardHelper,
  getCandidateHireCostHelper,
  rollRecruitPoolHelper,
  setRecruitFocusHelper,
  toggleCandidateLockHelper,
  type RecruitBoardContext,
} from './sectRecruit';
import {
  applySkillDebuffsToTargetHelper,
  getBerserkScaleHelper,
  getCombatStackBonusesHelper,
  getRaidMinionTierMeta,
  pickReadySkillHelper,
  rollRaidMinionGrade,
  type DebuffableTarget,
  type PickSkillContext,
  type RaidMinionGrade,
  type RaidMinionTierMeta,
} from './sectCombatHelpers';
import {
  clampManualFlightBoundsHelper,
  getManualEdgeJumpPointsHelper,
  resolveManualEdgeJumpHelper,
  resolveManualSectTargetHelper,
  resolveManualSurfaceAtHelper,
  type ManualEdgeJumpPoint,
  type ManualSectTarget,
  type ManualSpatialContext,
} from './sectManualHelpers';
import {
  buildTowerPartyMemberHelper,
  getEternalDuelAnchorHelper,
  getEternalJumpLandingPointHelper,
  getEternalWalkInPointHelper,
  pickEternalArenaSpotHelper,
  poseCrossIslandJumpHelper,
  poseCrossIslandWalkHelper,
  stepTowerRunHelper,
  updateTowerArenaVisualsHelper,
  type TowerArenaEnemyVisual,
  type TowerArenaPartyVisual,
  type TowerRuntimeContext,
} from './sectTowerRuntime';
import {
  applyDiscipleStrikeHelper,
  koAnimHelper,
  stepRaidMonstersAndSeparationHelper,
  type RaidBossHpEntry,
  type RaidMinionEntry,
  type RaidRuntimeContext,
} from './sectRaidRuntime';
export { getRaidMinionTierMeta, type RaidMinionGrade, type RaidMinionTierMeta };
export type { ManualEdgeJumpPoint, ManualSectTarget, TowerArenaEnemyVisual, TowerArenaPartyVisual };
import {
  COMBAT_PHYSICS_CONFIG,
  clearManualBuffer,
  evalCombatPhaseFromProgress,
  resolveAttackPhaseSpec,
  stepWeightedIsometricMovement,
  triggerManualHitstop,
} from './manualCombatPhysics';
import { createLabelSprite, gBox, gCone, gCyl, gDodeca, gIco, gLowPolyHead, gOcta, gSph, grp, mkMesh } from './materials';
import { buildCeremonyFinishFxGroup, buildCeremonyFxGroup } from './ceremonyFx';
import {
  createWeaponFxPoints,
  emitChargeChannelFx as emitSharedChargeChannelFx,
  emitChargedWeaponFx as emitSharedChargedWeaponFx,
  emitCombatFx as emitSharedCombatFx,
  getChargeHoldDuration as getSharedChargeHoldDuration,
  getLineageSkillSfx as getSharedLineageSkillSfx,
  type CombatFxContext,
} from './combatFx';
import {
  applyMonsterVisualFade,
  prepareMonsterFadeMaterials,
  type MonsterFadeMatEntry,
  type MonsterSlainAnimOpts,
} from './monsterLifecycleAnim';
import { buildSectHall } from './models/buildings';
import {
  buildBossMesh,
  buildMonsterGroupMesh,
  buildMonsterMesh,
  computeAvatarMinBodyY,
  dressAvatar,
  setVillagerBackpack,
} from './models/characters';
import {
  createEternalArenaIsland,
  createMonsterArchipelago,
  type EternalArenaIslandHandle,
  type MonsterIslandHandle,
} from './models/islands';
import {
  defaultTowerState,
  getTowerSectBonus,
  TOWER_MAX_SQUAD,
  type TowerCombatLogEntry,
  type TowerEnemyRuntime,
  type TowerPartyMember,
  type TowerRunState,
} from './tower';
import {
  discipleLookKey,
  ensureDiscipleLook,
  rollDiscipleLook,
} from './appearance';
import { setActivePortraitSkins } from './portraitStudio';
import {
  ensureSectSkinState,
  formatSkinBonusSummary,
  getActiveCharSkin,
  getCharSkinDef,
  setActiveSectSkins,
} from './skins';
import {
  DAILY_QUEST_COUNT,
  ensureDailyState,
  ensureMonthlyState,
  ensureSectLevelState,
  ensureWeeklyState,
  getDailyAllClearBonus,
  getIslandExpandReqSectLv,
  getLocalDayKey,
  getLocalMonthKey,
  getLocalWeekKey,
  getMonthlyAllClearBonus,
  getSectDiscipleCap,
  getSectExpNeed,
  getSectLevelDef,
  getSectPassiveBuffs,
  getWeeklyAllClearBonus,
  MONTHLY_QUEST_COUNT,
  rollSectCommission,
  SECT_MAX_LEVEL,
  SECT_QUEST_BALANCE_VERSION,
  syncPeriodRewardsToLevel,
  WEEKLY_QUEST_COUNT,
} from './sectLevel';
import {
  ABYSS_ISLE_POS,
  ABYSS_ISLE_SURFACE_Y,
  getAbyssGlobalStatBonus,
  normalizeAbyssState,
} from './abyss';
import {
  ENHANCE_MAX_STARS,
  ENHANCE_STEP_MAX,
  canAscendEnhanceStar,
  computeEnhanceSuccessRates,
  ensureSectEnhanceState,
  getArmorEnhanceBonus,
  getAscendStarCost,
  getEnhanceCost,
  getEnhanceLevel,
  getEnhanceStars,
  getSpentStarStonesForStars,
  getWeaponEnhanceBonus,
  isEnhanceAtMax,
} from './enhance';
import type { SfxKey, SfxOptions } from './audio';
import { computeTwoHandCarryPose, solveDiscipleLeftHandOnWeapon } from './armPose';
import {
  WorldState,
  evalHeavyTwoHandSwing,
  evalQinggongJump,
  getTwoHandToolRoll,
  lerp,
  pick,
  rnd,
  stepManualGlideVelocity,
  turn,
  computeTwoHandToolPose,
  type ManualWarpCastState,
} from './world';
import {
  applyRigPose,
  createPoseState,
  hitPeakOf,
  pickChargedComboChain,
  setHulkAvatarTint,
  stepCombatAvatarAnimation,
  stepHulkRigVisual,
  syncTacticianTurret,
  type ChargedComboStep,
  type DisciplePoseState,
} from './discipleRigAnimator';
import type {
  AvatarRig,
  BuildingEntry,
  DiscipleData,
  DiscipleQuestKind,
  EndlessTowerState,
  EnhanceAttemptResult,
  EnhanceTarget,
  EquipAwakenResult,
  EquippedSlotVisual,
  ForgeAltarState,
  ForgeMold,
  GearItem,
  GearSlot,
  GhostVector3,
  IslandZone,
  LineageAwakenEvent,
  LineageCeremonySnapshot,
  LineageSkillDef,
  PendingRecruitEntry,
  ProcessingRecipe,
  RawResourceKey,
  RecruitBoardState,
  RecruitCandidate,
  SectIndustryState,
  ShopCategoryId,
  RecruitFocus,
  SectDailyState,
  SectEnhanceState,
  SectLevelState,
  SectMissionEntry,
  SectPeriodQuestState,
  SectSkinState,
  SectState,
  VillagerEntity,
  WorkerSpecialtyId,
} from '../types/game';

export interface BuildPlanItem {
  t: number;
  L: number;
  b?: BuildingEntry;
  cost: { c: number; m: [string, number][] };
  ready: boolean;
  pinned: boolean;
  readiness: number;
  locked?: boolean;
  isMax?: boolean;
  reqSectLv?: number | null;
  pay: () => void;
}

export const MC = [0, 0.4, -18.5];
export const ZP = (i: number): number[] => {
  if (i === 0) return [0, 0.4, -18.5];
  if (i === 1) return [-10.5, 0.75, -28.5];
  if (i === 2) return [10.5, 1.1, -35.5];
  if (i === 3) return [0, 1.5, -48.5];
  const step = i - 3;
  const x = Math.round(Math.sin(step * 1.45) * 10.5 * 10) / 10;
  const y = Math.round((1.5 + Math.min(2.5, step * 0.25)) * 100) / 100;
  const z = Math.round((-48.5 - step * 13.5) * 10) / 10;
  return [x, y, z];
};

const gf = (L: number) => (L <= 0 ? 0 : L < 10 ? L : 15 * Math.pow(3, (L - 10) / 10));
const ip = (P_: [number, number][], x: number) => {
  if (x <= P_[0][0]) return P_[0][1];
  for (let k = 1; k < P_.length; k++) {
    if (x <= P_[k][0]) {
      const a = P_[k - 1];
      const b = P_[k];
      return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
    }
  }
  return P_[P_.length - 1][1];
};
export const LINEAGE_CEREMONY_DURATION_SEC = 60;

export interface SectCallbacks {
  getGems: () => number;
  addGems: (delta: number) => void;
  getMain: () => number;
  getRun: () => boolean;
  getPaused: () => boolean;
  getUz: () => number;
  toast: (s: string) => void;
  tk: (msg: string, isl?: number) => void;
  pop: (x: number, z: number, text: string) => void;
  dmg: (x: number, y: number, z: number, text: string, kind: 'player' | 'crit' | 'enemy' | 'skill') => void;
  story: (k: number) => void;
  onUiSync: () => void;
  onExpandFromSect: (cost: [number, number, number, number, number], alreadyPaid?: boolean) => boolean;
  onShake: (v: number) => void;
  sfxLvl: () => void;
  sfx: (key: SfxKey, wx?: number, wz?: number, opts?: SfxOptions) => void;
  onLineageAwakened?: (evt: LineageAwakenEvent) => void;
  onSectLevelUp?: (lv: number) => void;
  isFollowedDisciple?: (vsIdx: number) => boolean;
  isTowerCloseVisible: () => boolean;
  onDetachAbyssDisciple?: (vsIdx: number) => void;
  onManualWarpToAbyss?: (vsIdx: number) => { ok: boolean; msg?: string };
  onRescueAbyssHero?: (vsIdx: number, x: number, z: number) => void;
}

export class SectSystem {
  public scene: THREE.Scene;
  public world: WorldState;
  public cb: SectCallbacks;

  public st: SectState;
  public IS: IslandZone[] = [];
  public bossHP: RaidBossHpEntry[][] = [];
  public MN: RaidMinionEntry[][] = [];
  public bms: THREE.Group[] = [];
  public mnm: THREE.Group[] = [];
  public MG: THREE.Group & { au?: THREE.Mesh };
  public mgHandle: MonsterIslandHandle;
  public towerPagoda: EternalArenaIslandHandle;
  public towerRun: TowerRunState;
  private towerLogSeq = 1;
  private towerSpawnSeq = 1;
  private towerAutoJoinCd = 2.5;
  private towerSimTime = 0;
  private retiredSteles: { m: THREE.Object3D; rem: number }[] = [];
  private masterSitFx: THREE.Group | null = null;
  private towerReturnCd = new WeakMap<DiscipleData, number>();
  private towerWantRaid = new WeakSet<DiscipleData>();
  public towerArenaParties: TowerArenaPartyVisual[] = [];
  public towerArenaEnemies: TowerArenaEnemyVisual[] = [];

  public v: 0 | 1 | 2 | 3 = 0; // 0 = Sky Sect, 1 = Monster Island, 2 = Eternal Arena Island, 3 = Grand Eclipse Isle (Abyss)
  public vi = 0; // active monster zone 0..3
  public q = 1; // pending recruit queue
  public cps = 0;
  public tn = 0;
  public FAR = 0;
  private lastLockedIslandToastAt = 0;

  public hall: THREE.Group;
  private sg: THREE.Sprite;
  private ml: THREE.Sprite;
  public MA: AvatarRig;
  private ceremonyParticipants: VillagerEntity[] = [];
  private ceremonyFxMap = new Map<VillagerEntity, THREE.Group>();
  private ceremonyFinishFxMap = new Map<VillagerEntity, THREE.Group>();
  private ceremonyLastUiEmit = 0;
  private MP: {
    s: string;
    t: number;
    d: number;
    ch: number[] | null;
    ci: number;
    cd: number;
    swt: number;
    swD: number;
    cb: number;
    dr: number;
    fx: number;
    bt: number;
    pz: number[] | null;
    hx: number;
    hz: number;
    x: number;
    z: number;
    gx: number;
    gz: number;
    vx: number;
    vz: number;
    wb: number;
    wph: number;
    sh: number;
    fa: number | null;
    stk?: number;
    anc?: { x: number; z: number } | null;
    anT?: number;
    anDetour?: number;
    ghost?: number;
    ghostH?: number;
    ghostDur?: number;
    ghostVoidLeap?: number;
    ghostLandX?: number | null;
    ghostLandZ?: number | null;
    windT?: number;
    landT?: number;
    lp?: { x: number; z: number } | null;
    st?: number;
    side?: number;
    ss?: number;
    idle?: number;
    portalX?: number;
    portalZ?: number;
  };

  private W_: Record<number, { t: number; gap: number; hp: number }> = {};
  private zoneRetreatNeed: Record<number, { needCp: number; label: string }> = {};
  private fzW = 0;
  private fz = 0;
  private aT = 0;
  private fH = 0;
  private frTime = 0;
  private _zoneRaiders: VillagerEntity[][] = [];
  private _zoneAllRaiders: VillagerEntity[][] = [];
  private _zoneKoDisciples: VillagerEntity[][] = [];
  private _zoneSlot: number[] = [];
  private _zoneTeam: {
    cx: number;
    cz: number;
    count: number;
    wounded: VillagerEntity | null;
    focusMinion: THREE.Group | null;
    minHpRatio: number;
    hasAtkBuff: boolean;
  }[] = [];

  private LB = gCyl(0.11, 0.17, 0.36, 6);
  private LH = gLowPolyHead(0.21, 0.21, 0.21);
  private LHM = new THREE.MeshBasicMaterial({ color: 0xe8b48a });
  private LM: Record<number, THREE.MeshBasicMaterial> = {};
  private readonly _wPts = createWeaponFxPoints();
  private readonly _fxCtx: CombatFxContext;
  private readonly _sectWorkPose = createPoseState();
  private readonly _sectPoseArr = new Array<number>(16).fill(0);
  private readonly _raidBossSlainOpts: MonsterSlainAnimOpts = {
    kbDist: 0.34,
    tiltXStart: 0,
    tiltXEnd: -0.68,
    tiltZEnd: 0.22,
    hopPeak: 0.14,
  };
  private readonly _raidMinionSlainOpts: MonsterSlainAnimOpts = {
    kbDist: 0.24,
    tiltXStart: 0,
    tiltXEnd: -0.68,
    tiltZStart: 0,
    tiltZEnd: 0.34,
    hopPeak: 0.12,
  };
  private readonly _towerSlainOpts: MonsterSlainAnimOpts = {
    kbDist: 0.24,
    tiltXStart: 0,
    tiltXEnd: -0.68,
    tiltZStart: 0,
    tiltZEnd: 0.34,
    hopStyle: 'tower',
    towerHoverY: 0,
  };

  constructor(scene: THREE.Scene, world: WorldState, savedSx: SectState | null, mainGender: number, cb: SectCallbacks) {
    this.scene = scene;
    this.world = world;
    this.cb = cb;
    this._fxCtx = { fx: world.fx, skins: null, pts: this._wPts, sfx: cb.sfx };

    this.st = {
      es: 0,
      pol: 2,
      un: 1,
      m: [1, 1, 1, 1],
      au: [0, 1, 1, 0],
      dis: [],
      sd: [],
      k: [0, 0, 0, 0],
      mat: { b: 0, h: 0, d: 0 },
      eqInv: [],
      buildQueue: [],
      pendingRecruits: [],
      lineageScrolls: 0,
    };
    if (savedSx) {
      Object.assign(this.st, savedSx);
    }
    if (!this.st.lineageScrollsInitV1) {
      this.st.lineageScrollsInitV1 = true;
      this.st.lineageScrolls = Math.max(0, Math.floor(this.st.lineageScrolls || 0)) + 1;
    } else {
      this.st.lineageScrolls = Math.max(0, Math.floor(this.st.lineageScrolls || 0));
    }
    this.st.sd = this.st.sd || [];
    this.st.k = this.st.k || [0, 0, 0, 0];
    this.st.eqInv = this.st.eqInv || [];
    this.st.pendingRecruits = Array.isArray(this.st.pendingRecruits)
      ? this.st.pendingRecruits
          .filter((r) => r && Number.isFinite(r.remSec) && r.remSec > 0)
          .map((r) => ({
            remSec: Math.max(0.1, Number(r.remSec)),
            ...(r.disciple ? { disciple: r.disciple } : {}),
          }))
      : [];
    const hasAnyDiscipleEver =
      (this.st.dis || []).some(Boolean) ||
      this.st.pendingRecruits.length > 0 ||
      (this.st.sectLevel?.counters?.recruited || 0) > 0 ||
      (this.st.asc || 0) > 0;
    if (this.st.freeRecruitUsed == null) {
      this.st.freeRecruitUsed = hasAnyDiscipleEver;
    }
    this.q = this.st.freeRecruitUsed ? 0 : 1;
    this.st.v9 = 1;
    const validQueue = Array.isArray(this.st.buildQueue)
      ? this.st.buildQueue.filter((t) => t === 4 || (t >= 35 && t <= 39)).slice(0, 10)
      : [];
    if (!validQueue.length && this.st.buildGoal != null && (this.st.buildGoal === 4 || (this.st.buildGoal >= 35 && this.st.buildGoal <= 39))) {
      validQueue.push(this.st.buildGoal);
    }
    this.st.buildQueue = validQueue;
    this.st.buildGoal = validQueue[0] ?? null;
    if (!this.st.v3) {
      this.st.v3 = 1;
      this.st.raid = 1;
    }
    this.st.v6 = 1;
    (this.st.dis || []).forEach((d) => {
      if (!d) return;
      const legacy = d as DiscipleData & { p?: number };
      if (legacy.p === 2 && d.s) {
        d.s[0] = Math.round((d.s[0] / 1.35) * 10) / 10;
        d.hp = Math.min(d.hp, d.s[0]);
      }
      if ('p' in legacy) delete legacy.p;
    });
    if (!this.st.v5) {
      this.st.v5 = 1;
      (this.st.dis || []).forEach((d) => {
        if (d && d.ln === 2) d.ln = 4;
      });
    }
    if (!this.st.v4) {
      this.st.v4 = 1;
      this.st.keep = Math.min(10, (this.st.dis || []).filter(Boolean).length);
    }
    this.st.mat = { b: 0, h: 0, d: 0 };
    this.st.wt = this.st.wt || 0;
    this.st.asc = this.st.asc || 0;
    for (const d of this.st.dis || []) {
      if (!d) continue;
      if (d.rt) d.rt.dst = null;
      d.ko = 0;
      d.out = 0;
      d.st = 'home';
      d.isl = -1;
    }
    if (!this.st.v7) {
      this.st.v7 = 1;
      const baseLv1 = [100, 10, 5, 5, 8];
      const noviceG = [24, 3, 2, 2, 3];
      const recomputeItem = (it: GearItem | undefined | null) => {
        if (!it || it.sealed) return;
        it.stats = computeGearStats({
          slot: it.slot,
          lv: it.lv || 1,
          rarity: it.rarity,
          ln: it.ln,
          style: it.style,
        });
      };
      for (const d of this.st.dis || []) {
        if (!d) continue;
        const lv = Math.max(1, Math.floor(d.lv || 1));
        const t = Math.max(0, Math.min(4, Math.floor(d.t || 0)));
        const tMul = Math.pow(1.08, t);
        const lnG = d.ln >= 0 && LN[d.ln] ? LN[d.ln].g : noviceG;
        const noviceSteps = Math.min(4, lv - 1);
        const lnSteps = Math.max(0, lv - 5);
        d.s = baseLv1.map((b, k) =>
          Math.round((b + noviceSteps * noviceG[k] + lnSteps * lnG[k]) * tMul)
        );
        if (d.eq) {
          for (const sl of GEAR_SLOTS) recomputeItem(d.eq[sl]);
        }
        d.hp = Math.max(1, Math.min(d.hp || d.s[0], d.s[0]));
      }
      if (Array.isArray(this.st.eqInv)) {
        for (const it of this.st.eqInv) recomputeItem(it);
      }
      if (Array.isArray(this.st.m)) {
        const wtBase = Math.pow(1.6, this.st.wt || 0);
        this.st.m = this.st.m.map((v) => Math.min(8, Math.max(wtBase, Math.min(v || wtBase, wtBase * 2.5))));
      }
      if (this.st.bh) {
        this.st.bh = [];
      }
    }
    if (!this.st.v8) {
      this.st.v8 = 1;
      const recomputeItem5 = (it: GearItem | undefined | null) => {
        if (!it) return;
        if (it.sealed) {
          it.stats = [0, 0, 0, 0, 0];
          return;
        }
        it.stats = computeGearStats({
          slot: it.slot,
          lv: it.lv || 1,
          rarity: it.rarity,
          ln: it.ln,
          style: it.style,
        });
      };
      for (const d of this.st.dis || []) {
        if (!d) continue;
        d.s = this.computeBalancedLineageStats(d.lv, d.t || 0, d.ln);
        if (d.eq) {
          for (const sl of GEAR_SLOTS) recomputeItem5(d.eq[sl]);
        }
        d.hp = Math.max(1, Math.min(d.hp || d.s[0], d.s[0]));
      }
      if (Array.isArray(this.st.eqInv)) {
        for (const it of this.st.eqInv) recomputeItem5(it);
      }
    }
    if (!this.st.v10) {
      this.st.v10 = 1;
      const syncUniformWeapon = (it: GearItem | undefined | null) => {
        if (!it || it.slot !== 'weapon') return;
        if (it.sealed) {
          it.stats = [0, 0, 0, 0, 0];
          return;
        }
        it.stats = computeGearStats({
          slot: 'weapon',
          lv: it.lv || 1,
          rarity: it.rarity,
          ln: it.ln,
          style: it.style,
        });
      };
      for (const d of this.st.dis || []) {
        if (!d?.eq) continue;
        syncUniformWeapon(d.eq.weapon);
        const mHp = Math.max(1, this.maxHpOf(d));
        d.hp = Math.max(1, Math.min(d.hp || mHp, mHp));
      }
      if (Array.isArray(this.st.eqInv)) {
        for (const it of this.st.eqInv) syncUniformWeapon(it);
      }
    }
    if (!this.st.v11) {
      this.st.v11 = 1;
      const syncScaledGear = (it: GearItem | undefined | null) => {
        if (!it) return;
        if (it.sealed) {
          it.stats = [0, 0, 0, 0, 0];
          return;
        }
        it.stats = computeGearStats({
          slot: it.slot,
          lv: it.lv || 1,
          rarity: it.rarity,
          ln: it.ln,
          style: it.style,
        });
      };
      for (const d of this.st.dis || []) {
        if (!d?.eq) continue;
        for (const sl of GEAR_SLOTS) syncScaledGear(d.eq[sl]);
        const mHp = Math.max(1, this.maxHpOf(d));
        d.hp = Math.max(1, Math.min(d.hp || mHp, mHp));
      }
      if (Array.isArray(this.st.eqInv)) {
        for (const it of this.st.eqInv) syncScaledGear(it);
      }
    }
    for (const d of this.st.dis || []) {
      if (!d?.eq) continue;
      for (const sl of GEAR_SLOTS) sanitizeLegacyGearElement(d.eq[sl], d.ln);
    }
    if (Array.isArray(this.st.eqInv)) {
      for (const it of this.st.eqInv) sanitizeLegacyGearElement(it);
    }

    this.st.un = this.computeExpectedUnlocks();
    if (savedSx) {
      if (!this.st.sd.includes(0)) this.st.sd.unshift(0);
      if (this.st.un >= 2 && !this.st.sd.includes(10)) this.st.sd.push(10);
      if (this.st.un >= 3 && !this.st.sd.includes(15)) this.st.sd.push(15);
      if (this.st.un >= 4 && !this.st.sd.includes(20)) this.st.sd.push(20);
    }

    this.st.tower = {
      ...defaultTowerState(),
      ...(this.st.tower || {}),
      autoClimb: true,
      squadIndices: Array.isArray(this.st.tower?.squadIndices)
        ? this.st.tower!.squadIndices.filter((n) => Number.isInteger(n) && n >= 0)
        : [],
    };
    this.st.abyss = normalizeAbyssState(this.st.abyss);
    ensureSectSkinState(this.st);
    setActivePortraitSkins(this.st.skins);
    this.st.enhance = ensureSectEnhanceState(this.st.enhance);
    this.st.sectLevel = ensureSectLevelState(
      this.st.sectLevel,
      {
        bossKills: (this.st.k || []).reduce((sum, n) => sum + (n || 0), 0),
        buildSum: this.world.bl.reduce((sum, b) => sum + (FN(b.t) ? b.l || 0 : 0), 0),
        towerClears: this.st.tower?.totalClears || 0,
      },
      { allowPill: this.canAnyDiscipleBreakthrough() }
    );
    const initInd = this.ensureIndustryState();
    initInd.merchant.active = false;
    initInd.merchant.phase = 'idle';
    initInd.merchant.phaseT = 0;
    initInd.merchant.boughtThisVisit = false;
    if (!this.st.enhance.starStonesSynced) {
      let retroStones = 0;
      for (const lv of this.st.sectLevel.claimedLevels || []) {
        if (lv >= 2) {
          retroStones += getSectLevelDef(lv).rewards.starStones || 0;
        }
      }
      if (retroStones > 0) {
        this.st.enhance.starStones += retroStones;
      }
      this.st.enhance.starStonesSynced = true;
    }
    if (!this.st.enhance.starStonesBalancedV1) {
      let earnedStones = 0;
      for (const lv of this.st.sectLevel.claimedLevels || []) {
        if (lv >= 2) {
          earnedStones += getSectLevelDef(lv).rewards.starStones || 0;
        }
      }
      const spentStones =
        getSpentStarStonesForStars(this.st.enhance.weaponStars) +
        getSpentStarStonesForStars(this.st.enhance.armorStars);
      this.st.enhance.starStones = Math.max(0, earnedStones - spentStones);
      this.st.enhance.starStonesBalancedV1 = true;
    }
    for (const d of this.st.dis || []) {
      if (!d) continue;
      const mhp = this.maxHpOf(d);
      if (!Number.isFinite(d.hp) || d.hp > mhp) d.hp = mhp;
      else if (d.hp < 0) d.hp = 0;
    }
    this.mgHandle = createMonsterArchipelago(scene);
    this.MG = this.mgHandle.group;
    this.towerPagoda = createEternalArenaIsland(scene);
    this.towerPagoda.group.visible = false;
    this.towerRun = this.createIdleTowerRun();
    this.ensureTowerWaveInitialized();
    this.ensureFrontierZones();

    // Sect Hall + Master
    this.hall = buildSectHall();
    this.hall.position.set(world.BX, 0, world.BZ);
    this.hall.rotation.y = world.faceAngle(world.BT[0], world.BT[1]);
    scene.add(this.hall);

    this.sg = createLabelSprite('🏯 ตำหนักใหญ่สำนักโบราณ', 1.9);
    this.sg.position.set(world.BX, 1.55, world.BZ);
    this.sg.visible = false;
    scene.add(this.sg);

    const mh = world.buildingFrontSpot(world.BX, world.BZ, { x: world.BX - 0.6, z: world.BZ + 0.85 }, 0.82);
    this.MA = { g: mainGender, w: 0, a: 0, plus: 0, master: 1, grp: new THREE.Group(), leg: [], arm: [], hp: 1 };
    scene.add(this.MA.grp);
    this.MA.grp.scale.setScalar(0.29);
    dressAvatar(this.MA);
    this.MA.grp.position.set(mh.x, 0, mh.z);
    this.MA.grp.rotation.y = 0.5;
    this.world.masterPos = this.MA.grp.position;

    this.ml = createLabelSprite('🧙 อาจารย์', 1.15);
    this.ml.visible = false;
    scene.add(this.ml);

    this.MP = {
      s: 'idle',
      t: 0,
      d: 3,
      ch: null,
      ci: 0,
      cd: 0,
      swt: 0,
      swD: 0.4,
      cb: 0,
      dr: 0,
      fx: 0,
      bt: 0,
      pz: null,
      hx: mh.x,
      hz: mh.z,
      x: mh.x,
      z: mh.z,
      gx: mh.x,
      gz: mh.z,
      vx: 0,
      vz: 0,
      wb: 0,
      wph: 0,
      sh: 0,
      fa: null,
    };

    this.aura();
  }

  public pack(): SectState {
    this.st.dis = this.world.vs.map((v) =>
      v.wk
        ? null
        : v.sx
        ? Object.assign({}, v.sx, {
            s: v.sx.s.slice(),
            st: 'home' as const,
            isl: -1,
            ko: 0,
            out: 0,
            rt: v.sx.rt
              ? {
                  ph: v.sx.rt.ph,
                  t: v.sx.rt.t,
                  w: v.sx.rt.w,
                  cam: v.sx.rt.cam,
                  dst: null,
                  workT: v.sx.rt.workT,
                  workMode: v.sx.rt.workMode,
                }
              : null,
          })
        : this.fresh()
    );
    this.st.bh = this.bossHP.map((a) => a.map((b) => b.hp));
    return JSON.parse(JSON.stringify(this.st));
  }

  public fresh(): DiscipleData {
    return { lv: 1, ex: 0, t: 0, ln: -1, g: 0, s: [100, 10, 5, 5, 8], hp: 100, st: 'home', isl: -1, eq: {}, look: rollDiscipleLook(0) };
  }

  private assignDiscipleName(d: DiscipleData, idx: number, extraUsed?: Set<string>): void {
    if (d.name) return;
    const used = new Set(this.world.vs.map((q) => q.sx?.name).filter(Boolean) as string[]);
    if (extraUsed) extraUsed.forEach((n) => used.add(n));
    const unused = DISCIPLE_NAMES.filter((n) => !used.has(n));
    d.name = unused.length
      ? pick(unused)
      : DISCIPLE_NAMES[(Math.floor(Math.random() * DISCIPLE_NAMES.length) + idx) % DISCIPLE_NAMES.length];
  }

  public createNoviceDisciple(
    idxHint = 0,
    excludeNames?: Set<string>,
    grade: DiscipleGrade = 0
  ): DiscipleData {
    const safeGrade = (Math.max(0, Math.min(3, Math.floor(grade || 0))) as DiscipleGrade);
    const gMeta = DISCIPLE_GRADE_META[safeGrade] ?? DISCIPLE_GRADE_META[0];
    const base = [40, 4, 2, 3, 5].map((x) => Math.max(1, Math.round(x * gMeta.baseMul)));
    const gender = Math.random() < 0.5 ? 0 : 1;
    const d: DiscipleData = {
      lv: 1,
      ex: 0,
      t: 0,
      r: safeGrade,
      ln: -1,
      g: gender,
      s: base,
      hp: base[0],
      st: 'home',
      isl: -1,
      eq: {},
      house: null,
      onboard: { step: 'greet', sub: 0, t: 0 },
      look: rollDiscipleLook(gender),
    };
    this.assignDiscipleName(d, this.world.vs.length + idxHint + (excludeNames?.size || 0), excludeNames);
    ensureDiscipleQuest(d, Math.max(1, this.st?.un || 1), { hasFarm: this.hasSectFarm() });
    return d;
  }

  public rollRecruitGacha(
    mode: 'free' | 'coin' | 'ess' = 'coin',
    minRarity: DiscipleGrade = 0,
    excludeNames?: Set<string>
  ): { disciple: DiscipleData; grade: DiscipleGrade; hitPity: 'immortal' | 'rare' | null } {
    const board = this.ensureRecruitBoard();
    let finalGrade: DiscipleGrade = 0;
    let hitPity: 'immortal' | 'rare' | null = null;
    if (mode !== 'free') {
      const step = mode === 'ess' ? 2 : 1;
      const nextPity = (board.pity || 0) + step;
      const rolled = rollDiscipleGrade(mode, nextPity);
      finalGrade = Math.max(minRarity, rolled.grade) as DiscipleGrade;
      hitPity = rolled.hitPity;
      if (finalGrade >= 3 || nextPity >= RECRUIT_PITY_IMMORTAL) {
        board.pity = 0;
      } else {
        board.pity = nextPity;
      }
    } else {
      finalGrade = Math.max(minRarity, 0) as DiscipleGrade;
    }
    const disciple = this.createNoviceDisciple(this.world.vs.length, excludeNames, finalGrade);
    return { disciple, grade: finalGrade, hitPity };
  }

  public rollRandomDisciple(
    minRarity: 0 | 1 | 2 | 3 = 0,
    _allowAwakened = true,
    _focus: RecruitFocus = 'any',
    excludeNames?: Set<string>
  ): DiscipleData {
    return this.createNoviceDisciple(this.world.vs.length, excludeNames, minRarity);
  }

  public recruitFromData(
    v: VillagerEntity,
    data: DiscipleData,
    opts?: { silentPop?: boolean }
  ): DiscipleData {
    const d: DiscipleData = {
      ...data,
      s: data.s.slice(),
      hp: data.s[0],
      st: 'home',
      isl: -1,
      eq: {},
      house: data.house ?? null,
      onboard: data.onboard ?? { step: 'greet', sub: 0, t: 0 },
    };
    if (d.g !== 0 && d.g !== 1) {
      d.g = (this.world.vs.length % 2 ? 1 : 0);
    }
    ensureDiscipleGear(d, (this.st.eqInv ||= []));
    ensureDiscipleLook(d, this.world.vs.length);
    ensureDiscipleQuest(d, Math.max(1, this.st?.un || 1), { hasFarm: this.hasSectFarm() });
    d.hp = this.maxHpOf(d);
    v.sx = d;
    this.orb(v);
    if (!opts?.silentPop) {
      const lnTxt = d.ln >= 0 ? ` · ${LN[d.ln].i}${LN[d.ln].n}` : '';
      this.cb.pop(v.m.position.x, v.m.position.z, `🌟 ${d.name}${lnTxt}`);
    }
    return d;
  }

  public resetForNewGame(): void {
    this.st = {
      es: 0,
      pol: 2,
      un: 1,
      m: [1, 1, 1, 1],
      au: [0, 1, 1, 0],
      dis: [],
      sd: [],
      k: [0, 0, 0, 0],
      mat: { b: 0, h: 0, d: 0 },
      eqInv: [],
      buildQueue: [],
      pendingRecruits: [],
      v3: 1,
      raid: 1,
      v6: 1,
      v7: 1,
      v8: 1,
      v5: 1,
      v4: 1,
      v9: 1,
      v10: 1,
      v11: 1,
      freeRecruitUsed: false,
      keep: 0,
      wt: 0,
      asc: 0,
      tower: {
        ...defaultTowerState(),
        squadIndices: [],
      },
      abyss: normalizeAbyssState(null),
    };
    ensureSectSkinState(this.st);
    setActivePortraitSkins(this.st.skins);
    this.st.sectLevel = ensureSectLevelState(undefined);
    this.st.industry = createDefaultIndustryState();
    this.world.clearMerchantNpc();
    this.q = 1;
    this.W_ = {};
    this.zoneRetreatNeed = {};
    this.ceremonyParticipants = [];
    this.world.ceremonyZone = null;
    this.hideCeremonyFx();
    this.clearTowerArenaVisuals();
    this.world.fx.clear();
    this.towerRun = this.createIdleTowerRun();
    this.towerAutoJoinCd = 1.4;
    this.ensureTowerWaveInitialized();
    for (const st of this.retiredSteles) {
      this.scene.remove(st.m);
      this.world.fx.disposeObjectTree(st.m);
    }
    this.retiredSteles = [];
    for (const v of this.world.vs) {
      this.disposeKr(v);
      v.towerOnSect = false;
      v.towerWalk = null;
      v.towerJumpRet = null;
      v.towerJumpIn = null;
      v.hold = 0;
      if (v.av2?.tur) {
        this.scene.remove(v.av2.tur);
        this.world.fx.disposeObjectTree(v.av2.tur);
        v.av2.tur = undefined;
      }
      if (v.av2?.lod) {
        this.scene.remove(v.av2.lod);
        this.world.fx.disposeObjectTree(v.av2.lod);
        v.av2.lod = undefined;
      }
      if (v.dg) {
        this.scene.remove(v.dg);
        this.world.fx.disposeObjectTree(v.dg);
        v.dg = null;
      }
      if (v.ds) {
        this.scene.remove(v.ds);
        this.world.fx.disposeObjectTree(v.ds);
        v.ds = null;
      }
      if (v.db) {
        this.scene.remove(v.db);
        this.world.fx.disposeObjectTree(v.db);
        v.db = null;
      }
      if (v.dorb) {
        this.scene.remove(v.dorb);
        this.world.fx.disposeObjectTree(v.dorb);
        v.dorb = null;
      }
      v.daoFloatY = 0;
    }
    if (this.masterSitFx) {
      this.scene.remove(this.masterSitFx);
      this.world.fx.disposeObjectTree(this.masterSitFx);
      this.masterSitFx = null;
    }
    if (this.MG.au) {
      this.MG.remove(this.MG.au);
      this.MG.au = undefined;
    }
    for (let i = 0; i < this.IS.length; i++) {
      const x = Math.min(i, 3);
      const n = Math.max(0, i - 3);
      this.IS[i].gv = [3.5, 7, 13, 24][x] * Math.pow(1.5, n);
      this.IS[i].ess = [2, 5, 12, 30][x] * Math.pow(1.85, n);
      this.IS[i].co = [24, 52, 105, 210][x] * Math.pow(1.65, n);
      this.st.m[i] = 1;
      this.st.k[i] = 0;
      this.bossHP[i]?.forEach((b) => {
        b.hp = this.IS[i].hp;
        b.rs = 0;
        b.lastCombatT = undefined;
        b.regenFxT = undefined;
      });
      this.MN[i]?.forEach((m) => {
        m.hp = m.mh;
        m.rs = 0;
        m.lastCombatT = undefined;
        m.regenFxT = undefined;
      });
      if (this.bms[i]) {
        const bm = this.bms[i];
        const oP = this.IS[i].p;
        bm.visible = i < 1;
        bm.position.set(oP[0], oP[1], oP[2]);
        bm.rotation.set(0, 0, 0);
        bm.userData.wasVis = i < 1;
        bm.userData.slainT = 0;
        bm.userData.spawnT = 0;
        bm.userData.baseYaw = 0;
        bm.userData.curBodyYaw = 0;
        bm.userData.isUlt = false;
        bm.userData.ultCycle = 0;
      }
    }
    this.world.fx.cancelAllBossUltFx();
    for (const m of this.mnm) {
      const b = m.children[0] as THREE.Mesh | undefined;
      if (b && b.material) (b.material as THREE.MeshStandardMaterial).emissive.setHex(0);
      m.rotation.set(0, 0, 0);
      m.userData.wasVis = false;
      m.userData.slainT = 0;
      m.userData.spawnT = 0;
      m.userData.baseYaw = 0;
      m.userData.curBodyYaw = 0;
      m.userData.lungeX = 0;
      m.userData.lungeZ = 0;
    }
    for (const m of this.bms) {
      const b = m.children[0] as THREE.Mesh | undefined;
      if (b && b.material) (b.material as THREE.MeshStandardMaterial).emissive.setHex(0);
    }
  }

  private pickClearSectRiftPair(
    destX: number,
    destZ: number,
    preferYaw: number,
    dist = 0.88
  ): { ex: number; ez: number; sx: number; sz: number; yaw: number } {
    const safeDest =
      this.world.isWalkable(destX, destZ, 0.14) &&
      !this.world.isBlockedAt(destX, destZ, 0.14) &&
      !this.world.onRiver(destX, destZ, 0.12)
        ? { x: destX, z: destZ }
        : this.world.nearestWalkable(destX, destZ, 0.15) || { x: destX, z: destZ };
    const ex = safeDest.x;
    const ez = safeDest.z;

    const pathClear = (sx: number, sz: number) => {
      if (!this.world.isWalkable(sx, sz, 0.14) || this.world.isBlockedAt(sx, sz, 0.14) || this.world.onRiver(sx, sz, 0.12)) {
        return false;
      }
      for (const f of [0.33, 0.66]) {
        const mx = lerp(sx, ex, f);
        const mz = lerp(sz, ez, f);
        if (this.world.isBlockedAt(mx, mz, 0.12) || this.world.onRiver(mx, mz, 0.1)) return false;
      }
      return true;
    };

    for (let step = 0; step < 16; step++) {
      const ang = preferYaw + (step === 0 ? 0 : (step % 2 === 1 ? 1 : -1) * Math.ceil(step / 2) * (Math.PI / 8));
      const sx = ex + Math.sin(ang) * dist;
      const sz = ez + Math.cos(ang) * dist;
      if (pathClear(sx, sz)) {
        const yaw = Math.atan2(ex - sx, ez - sz);
        return { ex, ez, sx, sz, yaw };
      }
    }

    const fb = this.world.nearestWalkable(ex + Math.sin(preferYaw) * dist, ez + Math.cos(preferYaw) * dist, 0.14) || { x: ex, z: ez };
    const dLen = Math.hypot(ex - fb.x, ez - fb.z);
    return {
      ex,
      ez,
      sx: fb.x,
      sz: fb.z,
      yaw: dLen > 0.08 ? Math.atan2(ex - fb.x, ez - fb.z) : preferYaw + Math.PI,
    };
  }

  private pickClearSectRiftPortalFromCaster(
    sx: number,
    sz: number,
    preferYaw: number,
    dist = 0.88
  ): { ex: number; ez: number; yaw: number } {
    const pathClear = (ex: number, ez: number) => {
      if (!this.world.isWalkable(ex, ez, 0.14) || this.world.isBlockedAt(ex, ez, 0.14) || this.world.onRiver(ex, ez, 0.12)) {
        return false;
      }
      for (const f of [0.33, 0.66]) {
        const mx = lerp(sx, ex, f);
        const mz = lerp(sz, ez, f);
        if (this.world.isBlockedAt(mx, mz, 0.12) || this.world.onRiver(mx, mz, 0.1)) return false;
      }
      return true;
    };

    for (let step = 0; step < 16; step++) {
      const ang = preferYaw + (step === 0 ? 0 : (step % 2 === 1 ? 1 : -1) * Math.ceil(step / 2) * (Math.PI / 8));
      const ex = sx + Math.sin(ang) * dist;
      const ez = sz + Math.cos(ang) * dist;
      if (pathClear(ex, ez)) {
        return { ex, ez, yaw: Math.atan2(ex - sx, ez - sz) };
      }
    }

    const fb =
      this.world.nearestWalkable(sx + Math.sin(preferYaw) * dist, sz + Math.cos(preferYaw) * dist, 0.14) ||
      { x: sx + Math.sin(preferYaw) * 0.65, z: sz + Math.cos(preferYaw) * 0.65 };
    const dLen = Math.hypot(fb.x - sx, fb.z - sz);
    return {
      ex: fb.x,
      ez: fb.z,
      yaw: dLen > 0.08 ? Math.atan2(fb.x - sx, fb.z - sz) : preferYaw,
    };
  }

  private openMasterPortalForUnit(
    v: VillagerEntity,
    opts: {
      popLabel: string;
      masterPop?: string;
      portalCol?: number;
      playWarpSfx?: boolean;
    }
  ): void {
    const masterBusyCeremony = this.MP.s === 'ceremony_walk' || this.MP.s === 'ceremony';
    const refPos = masterBusyCeremony
      ? this.getHallFrontSpots().center
      : { x: this.MP.x, z: this.MP.z };
    const baseYaw = masterBusyCeremony ? this.hall.rotation.y : this.MA.grp.rotation.y;

    let chosenDest = { x: refPos.x, z: refPos.z };
    const angleOffsets = [0, 0.48, -0.48, 0.96, -0.96, 1.48, -1.48, 2.05, -2.05, 2.6, -2.6, Math.PI];
    for (const off of angleOffsets) {
      const ang = baseYaw + off;
      const candEx = refPos.x + Math.sin(ang) * 0.84;
      const candEz = refPos.z + Math.cos(ang) * 0.84;
      if (
        this.world.isWalkable(candEx, candEz, 0.15) &&
        !this.world.onRiver(candEx, candEz, 0.12) &&
        !this.world.isBlockedAt(candEx, candEz, 0.14) &&
        !this.world.vs.some(
          (q) => q !== v && q.riftExit && Math.hypot(q.riftExit.ex - candEx, q.riftExit.ez - candEz) < 0.42
        )
      ) {
        chosenDest = { x: candEx, z: candEz };
        break;
      }
    }

    const pair = this.pickClearSectRiftPair(chosenDest.x, chosenDest.z, baseYaw, 0.86);
    const { ex, ez, sx, sz, yaw } = pair;

    const portalCol = opts.portalCol ?? 0x8b5cf6;
    if (this.v !== 1 && !this.FAR) {
      this.world.fx.dimensionalRift(sx, 0.78, sz, yaw, portalCol, 1.6, 1.02, 0.14);
      this.world.fx.wave(sx, sz, portalCol === 0x8b5cf6 ? 0xa855f7 : portalCol, 1.25);
      if (opts.playWarpSfx !== false) {
        this.cb.sfx('warp', sx, sz, { vol: 0.75 });
      }
    }

    v.hold = 1;
    v.m.visible = false;
    if (v.av2) {
      v.av2.grp.visible = false;
      if (v.av2.lod) v.av2.lod.visible = false;
      if (v.av2.blob) v.av2.blob.visible = true;
    }
    v.m.position.set(sx, 0, sz);
    v.m.rotation.y = yaw;
    v.tx = ex;
    v.tz = ez;
    v.riftExit = {
      t: 0,
      du: 1.55,
      sx,
      sz,
      ex,
      ez,
      yaw,
      col: portalCol,
      destSt: 'home',
      popLabel: opts.popLabel,
    };

    if (!masterBusyCeremony) {
      this.mNext('summon_portal');
      this.MP.portalX = sx;
      this.MP.portalZ = sz;
      if (opts.masterPop) {
        this.cb.pop(this.MP.x, this.MP.z, opts.masterPop);
      }
    }
  }

  public spawnRecruitedDiscipleFromMasterPortal(data: DiscipleData): VillagerEntity {
    const v = this.world.addV(0);
    const d = this.recruitFromData(v, data, { silentPop: true });
    const gMeta = DISCIPLE_GRADE_META[(d.r ?? 0) as DiscipleGrade] ?? DISCIPLE_GRADE_META[0];
    const gradeTag = (d.r ?? 0) > 0 ? ` ${gMeta.icon}[${gMeta.name}]` : '';
    const portalCols = [0x8b5cf6, 0x34d399, 0x38bdf8, 0xfbbf24] as const;
    this.openMasterPortalForUnit(v, {
      popLabel: `🌀${gradeTag} ${d.name} ก้าวออกจากประตูมิติ!`,
      masterPop: (d.r ?? 0) >= 2 ? `✨ เปิดประตูมิติอัญเชิญศิษย์${gMeta.name}!` : '🌀 เปิดประตูมิติอัญเชิญศิษย์!',
      portalCol: portalCols[d.r ?? 0] ?? 0x8b5cf6,
      playWarpSfx: true,
    });
    this.recordSectProgress('recruit', 1);
    return v;
  }

  public recruitWithRoll(v: VillagerEntity, _minRarity: 0 | 1 = 0): DiscipleData {
    const d = this.createNoviceDisciple(this.el_().length);
    return this.recruitFromData(v, d);
  }

  public getHallFrontSpots(): {
    center: { x: number; z: number };
    master: { x: number; z: number };
    disciple: { x: number; z: number };
  } {
    const fx = this.world.FX;
    const fz = this.world.FZ;
    const clear = (x: number, z: number) =>
      this.world.isWalkable(x, z, 0.14) && !this.world.onRiver(x, z, 0.14) && !this.world.isBlockedAt(x, z, 0.14);

    // Master stands just outside the Jade Spirit Plaza opposite the -X river side (+X edge)
    const masterCands: { x: number; z: number }[] = [
      { x: fx + 1.68, z: fz },
      { x: fx + 1.76, z: fz },
      { x: fx + 1.6, z: fz },
      { x: fx + 1.52, z: fz },
      { x: fx + 1.64, z: fz - 0.28 },
      { x: fx + 1.64, z: fz + 0.28 },
    ];
    let master =
      masterCands.find((c) => clear(c.x, c.z)) ||
      this.world.nearestWalkable(fx + 1.68, fz, 0.14) || { x: fx + 1.68, z: fz };

    // Single centered disciple stands between the fountain and the Master on +X
    const discCands: { x: number; z: number }[] = [
      { x: fx + 0.88, z: fz },
      { x: fx + 0.96, z: fz },
      { x: fx + 0.84, z: fz + 0.22 },
      { x: fx + 0.84, z: fz - 0.22 },
    ];
    let disciple =
      discCands.find((c) => clear(c.x, c.z) && Math.hypot(c.x - master.x, c.z - master.z) >= 0.6) ||
      this.world.nearestWalkable(fx + 0.88, fz, 0.14) || { x: fx + 0.88, z: fz };

    const center = { x: fx + 0.24, z: fz };
    return { center, master, disciple };
  }

  private getCeremonyPillarPositions(): { x: number; z: number }[] {
    const fx = this.world.FX;
    const fz = this.world.FZ;
    return [0, 1, 2, 3].map((k) => {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      return { x: fx + Math.cos(a) * 1.24, z: fz + Math.sin(a) * 1.24 };
    });
  }

  private isCeremonySpotClear(
    x: number,
    z: number,
    masterSpot: { x: number; z: number },
    pillars: { x: number; z: number }[],
    minMasterDist = 0.58,
    minPillarDist = 0.27
  ): boolean {
    if (
      !this.world.isWalkable(x, z, 0.14) ||
      this.world.onRiver(x, z, 0.14) ||
      this.world.isBlockedAt(x, z, 0.14)
    ) {
      return false;
    }
    if (Math.hypot(x - masterSpot.x, z - masterSpot.z) < minMasterDist) return false;
    for (let i = 0; i < pillars.length; i++) {
      if (Math.hypot(x - pillars[i].x, z - pillars[i].z) < minPillarDist) return false;
    }
    return true;
  }

  private findFreeCeremonySpot(
    baseAng: number,
    baseR: number,
    masterSpot: { x: number; z: number },
    occupied: { x: number; z: number }[],
    pillars: { x: number; z: number }[],
    preferredMinPeer = 0.56
  ): { x: number; z: number } {
    const fx = this.world.FX;
    const fz = this.world.FZ;
    const isTakenOk = (x: number, z: number, minPeer: number, minMaster = 0.58, minPillar = 0.27) =>
      this.isCeremonySpotClear(x, z, masterSpot, pillars, minMaster, minPillar) &&
      occupied.every((p) => Math.hypot(x - p.x, z - p.z) >= minPeer);

    // 1. Check exact ideal spot and small balanced local adjustments first
    const localRadii = [baseR, baseR + 0.08, Math.max(0.84, baseR - 0.08), baseR + 0.18, baseR + 0.3];
    const localAngs = [0, 0.07, -0.07, 0.14, -0.14, 0.22, -0.22];
    for (const r of localRadii) {
      for (const da of localAngs) {
        const ang = baseAng + da;
        if (Math.abs(ang) > Math.PI * 0.89) continue;
        const cx = fx + Math.cos(ang) * r;
        const cz = fz + Math.sin(ang) * r;
        if (isTakenOk(cx, cz, preferredMinPeer)) {
          return { x: cx, z: cz };
        }
      }
    }

    // 2. Sweep full concentric rings around the fountain, relaxing spacing gradually before ever crowding
    const peerSteps = [preferredMinPeer, 0.5, 0.44, 0.38];
    const sweepRadii = [
      1.02, 1.12, 1.24, 1.46, 1.6, 1.74, 1.92, 2.1, 2.28, 2.48, 2.68, 2.88,
    ];
    for (const minPeer of peerSteps) {
      let best: { x: number; z: number } | null = null;
      let bestScore = Infinity;
      for (const r of sweepRadii) {
        for (let deg = -162; deg <= 162; deg += 6) {
          const ang = (deg * Math.PI) / 180;
          const cx = fx + Math.cos(ang) * r;
          const cz = fz + Math.sin(ang) * r;
          if (!isTakenOk(cx, cz, minPeer, minPeer < 0.44 ? 0.46 : 0.56, minPeer < 0.44 ? 0.22 : 0.27)) {
            continue;
          }
          const angDiff = Math.abs(Math.atan2(Math.sin(ang - baseAng), Math.cos(ang - baseAng)));
          const rDiff = Math.abs(r - baseR);
          const score = angDiff * 1.15 + rDiff * 1.6;
          if (score < bestScore) {
            bestScore = score;
            best = { x: cx, z: cz };
          }
        }
      }
      if (best) return best;
    }

    // 3. Maximin guarantee: pick the walkable spot around the fountain maximizing distance to everyone else
    let fallback: { x: number; z: number } | null = null;
    let bestClearance = -1;
    for (const r of [1.02, 1.28, 1.56, 1.88, 2.2, 2.55, 2.95, 3.35]) {
      for (let deg = -168; deg <= 168; deg += 12) {
        const ang = (deg * Math.PI) / 180;
        const cx = fx + Math.cos(ang) * r;
        const cz = fz + Math.sin(ang) * r;
        if (!this.world.isWalkable(cx, cz, 0.14) || this.world.onRiver(cx, cz, 0.12)) continue;
        let minD = Math.hypot(cx - masterSpot.x, cz - masterSpot.z);
        for (let i = 0; i < occupied.length; i++) {
          const d = Math.hypot(cx - occupied[i].x, cz - occupied[i].z);
          if (d < minD) minD = d;
        }
        if (minD > bestClearance) {
          bestClearance = minD;
          fallback = { x: cx, z: cz };
        }
      }
    }
    if (fallback) return fallback;

    const idealX = fx + Math.cos(baseAng) * Math.max(1.02, baseR);
    const idealZ = fz + Math.sin(baseAng) * Math.max(1.02, baseR);
    return this.world.nearestWalkable(idealX, idealZ, 0.12) || { x: idealX, z: idealZ };
  }

  private getCeremonyDiscipleSpots(
    count: number,
    masterSpot: { x: number; z: number },
    reservedSpots: { x: number; z: number }[] = []
  ): { x: number; z: number }[] {
    const n = Math.max(1, count);
    const pillars = this.getCeremonyPillarPositions();
    const occupied = reservedSpots.map((p) => ({ x: p.x, z: p.z }));

    if (n === 1) {
      const single = this.getHallFrontSpots().disciple;
      if (
        this.isCeremonySpotClear(single.x, single.z, masterSpot, pillars, 0.56, 0.27) &&
        occupied.every((p) => Math.hypot(single.x - p.x, single.z - p.z) >= 0.56)
      ) {
        return [single];
      }
      return [this.findFreeCeremonySpot(0, 1.02, masterSpot, occupied, pillars, 0.56)];
    }

    // Mirror-symmetric inner-ring presets clearing the fountain square AABB (0.70*sqrt2=0.99),
    // the -X river channel (|ang|<=148 deg), the 4 jade lantern pillars (r=1.24, +-45/+-135 deg), and the Master (+X).
    const INNER_PRESETS: Record<number, [number, number][]> = {
      2: [[-34, 1.02], [34, 1.02]],
      3: [[-62, 1.02], [0, 1.02], [62, 1.02]],
      4: [[-86, 1.02], [-28, 1.02], [28, 1.02], [86, 1.02]],
      5: [[-116, 1.02], [-60, 1.02], [0, 1.02], [60, 1.02], [116, 1.02]],
      6: [[-120, 1.02], [-74, 1.02], [-26, 1.02], [26, 1.02], [74, 1.02], [120, 1.02]],
      7: [[-146, 1.04], [-100, 1.02], [-58, 1.02], [0, 1.02], [58, 1.02], [100, 1.02], [146, 1.04]],
      8: [[-146, 1.04], [-104, 1.02], [-64, 1.02], [-24, 1.02], [24, 1.02], [64, 1.02], [104, 1.02], [146, 1.04]],
    };

    const buildSymmetricPairs = (
      slotCount: number,
      radius: number,
      minDeg: number,
      maxDeg: number
    ): [number, number][] => {
      if (slotCount <= 0) return [];
      const pairs = Math.floor(slotCount / 2);
      const out: [number, number][] = [];
      for (let i = 0; i < pairs; i++) {
        let deg: number;
        if (pairs === 1) deg = 78;
        else if (pairs === 2) deg = i === 0 ? 45 : 122;
        else deg = minDeg + (i / (pairs - 1)) * (maxDeg - minDeg);
        out.push([-deg, radius], [deg, radius]);
      }
      if (slotCount % 2 === 1) {
        out.push([0, radius]);
      }
      out.sort((a, b) => a[0] - b[0]);
      return out;
    };

    const idealSpecs: [number, number][] = [];
    if (n <= 8) {
      idealSpecs.push(...INNER_PRESETS[n]);
    } else {
      // Match odd totals with 7-spot inner ring and even totals with 8-spot inner ring
      // so the outer ring always splits into clean mirror-symmetric left/right pairs leaving +X open for the Master.
      const innerCount = n % 2 === 1 ? 7 : 8;
      idealSpecs.push(...INNER_PRESETS[innerCount]);
      let rem = n - innerCount;

      const outerCount = Math.min(rem, 10);
      idealSpecs.push(...buildSymmetricPairs(outerCount, 1.6, 28, 152));
      rem -= outerCount;

      if (rem > 0) {
        const thirdCount = Math.min(rem, 14);
        idealSpecs.push(...buildSymmetricPairs(thirdCount, 2.12, 20, 158));
        rem -= thirdCount;
      }

      let extraRingIdx = 0;
      while (rem > 0) {
        const take = Math.min(rem, 16);
        idealSpecs.push(...buildSymmetricPairs(take, 2.58 + extraRingIdx * 0.48, 16, 162));
        rem -= take;
        extraRingIdx++;
      }
    }

    const result: { x: number; z: number }[] = [];
    const minPeer = n <= 8 ? 0.62 : 0.56;
    for (let i = 0; i < idealSpecs.length; i++) {
      const [deg, r] = idealSpecs[i];
      const ang = (deg * Math.PI) / 180;
      const picked = this.findFreeCeremonySpot(ang, r, masterSpot, occupied, pillars, minPeer);
      result.push(picked);
      occupied.push(picked);
    }

    return result;
  }

  private resolveCeremonySlotMap(
    participants: VillagerEntity[],
    finishing: VillagerEntity[],
    masterSpot: { x: number; z: number }
  ): Map<VillagerEntity, { x: number; z: number }> {
    const slotMap = new Map<VillagerEntity, { x: number; z: number }>();
    if (participants.length === 0) return slotMap;

    const totalCount = participants.length + finishing.length;
    const rawSpots = this.getCeremonyDiscipleSpots(totalCount, masterSpot);
    const available = rawSpots.map((s) => ({ x: s.x, z: s.z }));
    const fixedFinishing = finishing
      .filter((fv) => !!fv.ceremonyFinish)
      .map((fv) => ({ x: fv.ceremonyFinish!.x, z: fv.ceremonyFinish!.z }));

    // Match each hovering/finishing disciple to its nearest preset slot without moving them,
    // so remaining participants stay neatly anchored in their spots instead of shifting into a pillar of light.
    for (let i = 0; i < fixedFinishing.length; i++) {
      const fp = fixedFinishing[i];
      let bestIdx = -1;
      let bestD = Infinity;
      for (let j = 0; j < available.length; j++) {
        const d = Math.hypot(available[j].x - fp.x, available[j].z - fp.z);
        if (d < bestD) {
          bestD = d;
          bestIdx = j;
        }
      }
      if (bestIdx >= 0) {
        available.splice(bestIdx, 1);
      }
    }

    const pillars = this.getCeremonyPillarPositions();
    const taken: { x: number; z: number }[] = [...fixedFinishing];
    const minPeer = totalCount <= 8 ? 0.58 : 0.52;
    const fx = this.world.FX;
    const fz = this.world.FZ;

    for (let i = 0; i < participants.length; i++) {
      const v = participants[i];
      let chosen: { x: number; z: number } | null = null;
      for (let j = 0; j < available.length; j++) {
        const cand = available[j];
        if (taken.every((p) => Math.hypot(cand.x - p.x, cand.z - p.z) >= minPeer)) {
          chosen = cand;
          available.splice(j, 1);
          break;
        }
      }
      if (!chosen) {
        const ref = available.shift() ?? { x: fx + 1.02, z: fz };
        const baseAng = Math.atan2(ref.z - fz, ref.x - fx);
        const baseR = Math.max(1.02, Math.hypot(ref.x - fx, ref.z - fz));
        chosen = this.findFreeCeremonySpot(baseAng, baseR, masterSpot, taken, pillars, minPeer);
      }
      slotMap.set(v, chosen);
      taken.push(chosen);
    }

    return slotMap;
  }

  private getAssignedCeremonySpotFor(v: VillagerEntity): { x: number; z: number } {
    const spots = this.getHallFrontSpots();
    const finishing: VillagerEntity[] = [];
    const activeSet = new Set<VillagerEntity>();
    for (const u of this.ceremonyParticipants) {
      if (!u.wk && u.sx?.ceremony) activeSet.add(u);
    }
    for (const u of this.world.vs) {
      if (u.wk) continue;
      if (u.sx?.ceremony) {
        activeSet.add(u);
      } else if (u.ceremonyFinish) {
        finishing.push(u);
      } else if (u.sx && u.sx.lv >= 5 && u.sx.ln < 0 && !this.isDiscipleOnboarding(u.sx)) {
        activeSet.add(u);
      }
    }
    if (!v.wk && !v.ceremonyFinish) activeSet.add(v);
    const participants = Array.from(activeSet).sort((a, b) => this.eid(a) - this.eid(b));
    const slotMap = this.resolveCeremonySlotMap(participants, finishing, spots.master);
    return slotMap.get(v) ?? spots.disciple;
  }

  public getActiveCeremonyState(): {
    v: VillagerEntity;
    masterSpot: { x: number; z: number };
    discSpot: { x: number; z: number };
    center: { x: number; z: number };
    count: number;
  } | null {
    const activeList = this.ceremonyParticipants.filter((p) => !p.wk && !!p.sx?.ceremony);
    const finishingList = this.world.vs.filter(
      (p) => !p.wk && !!p.ceremonyFinish && !activeList.includes(p)
    );
    const v = activeList[0] ?? finishingList[0];
    if (!v) return null;
    const spots = this.getHallFrontSpots();
    const count = activeList.length + finishingList.length;
    return {
      v,
      masterSpot: spots.master,
      discSpot: this.getAssignedCeremonySpotFor(v),
      center: count >= 2 ? { x: this.world.FX + 0.08, z: this.world.FZ } : spots.center,
      count,
    };
  }

  public getLineageCeremonies(): LineageCeremonySnapshot[] {
    const list: LineageCeremonySnapshot[] = [];
    const seen = new Set<VillagerEntity>();

    const pushV = (v: VillagerEntity) => {
      if (seen.has(v) || v.wk || !v.sx?.ceremony) return;
      seen.add(v);
      const vsIdx = this.world.vs.indexOf(v);
      if (vsIdx < 0) return;
      const d = v.sx;
      const c = d.ceremony!;
      list.push({
        key: c.key,
        vsIdx,
        eid: this.eid(v),
        disciple: { ...d, s: [...d.s], eq: { ...d.eq } },
        name: d.name || `ศิษย์ #${this.eid(v)}`,
        mode: c.mode,
        targetLn: c.targetLn,
        oldLn: c.oldLn,
        phase: c.phase,
        remSec: Math.max(0, c.remSec),
        totalSec: Math.max(1, c.totalSec),
        queueCount: 1,
      });
    };

    for (const pv of this.ceremonyParticipants) pushV(pv);
    for (const wv of this.world.vs) pushV(wv);

    const total = list.length;
    for (const item of list) item.queueCount = total;
    return list;
  }

  private beginActiveCeremony(v: VillagerEntity): void {
    this.world.abortDiscipleWork(v);
    this.world.removePersonalScaffold(v);
    this.world.clearPersonalCarry(v);
    v.tr = null;
    v.task = null;
    v.job = null;
    v.carry = null;
    v.pk = null;
    v.fe = null;
    v.zt = null;
    v.zp = null;
    v.ceremonyStill = false;
    v.ceremonyFloatY = 0;
    v.daoFloatY = 0;
    v.ceremonyFinish = null;
    v.m.scale.setScalar(1);
    v.vx = 0;
    v.vz = 0;
    if (v.br) this.world.brEnd(v);
    if (v.dg) {
      this.scene.remove(v.dg);
      this.world.fx.disposeObjectTree(v.dg);
      v.dg = null;
    }
    if (v.av2?.tur) v.av2.tur.visible = false;
    const cerIdx = this.world.vs.indexOf(v);
    const mcCer = this.world.manualControl;
    const isManualCer = cerIdx >= 0 && mcCer.active && mcCer.vsIdx === cerIdx;
    if (cerIdx >= 0) {
      this.world.fx.cancelGuardBarrier(`g:${cerIdx}`);
      this.world.fx.cancelUltimateAura(`u:${cerIdx}`);
    }
    if (isManualCer) {
      if (mcCer.warpCast) this.cancelManualWarp(cerIdx, true);
      mcCer.crossLeap = null;
      mcCer.dashT = 0;
      mcCer.jumpT = 0;
      mcCer.jumpY = 0;
      mcCer.jumpVy = 0;
      mcCer.gliding = false;
      mcCer.glideHeld = false;
      mcCer.workActive = false;
      mcCer.reqAtkT = 0;
      mcCer.reqSkillT = 0;
      mcCer.reqGuardT = 0;
    }
    if (v.sx && (v.hold || v.sx.st === 'raid' || v.sx.st === 'tower' || v.sx.st === 'abyss')) {
      const assignedSpot = this.getAssignedCeremonySpotFor(v);
      if (v.sx.st === 'abyss' && cerIdx >= 0) {
        this.cb.onDetachAbyssDisciple?.(cerIdx);
      }
      v.hold = 0;
      v.raidWarp = null;
      v.retWarp = null;
      v.riftExit = null;
      v.towerJumpIn = null;
      v.towerJumpRet = null;
      v.towerOnSect = false;
      v.towerWalk = null;
      const pmIdx = this.towerRun.party.findIndex((m) => this.world.vs[m.vsIdx] === v);
      if (pmIdx >= 0) this.towerRun.party.splice(pmIdx, 1);
      const pvIdx = this.towerArenaParties.findIndex((p) => this.world.vs[p.vsIdx] === v);
      if (pvIdx >= 0) this.towerArenaParties.splice(pvIdx, 1);
      this.disposeKr(v);
      v.m.visible = true;
      v.sx.st = 'home';
      v.sx.out = 0;
      v.sx.isl = -1;
      v.m.position.set(assignedSpot.x, 0, assignedSpot.z);
      if (isManualCer) {
        mcCer.worldY = 0;
        mcCer.lastSafeX = assignedSpot.x;
        mcCer.lastSafeY = 0;
        mcCer.lastSafeZ = assignedSpot.z;
        mcCer.lastSafeSt = 'home';
        mcCer.lastSafeIsl = -1;
        this.v = 0;
        this.onViewChanged(0);
        this.world.setSectVisible(true);
      }
    }
  }

  public isDiscipleRitualLocked(v?: VillagerEntity | null): boolean {
    if (!v || !v.sx) return false;
    return Boolean(v.sx.ceremony || v.ceremonyStill || v.ceremonyFinish || v.sx.dao || v.sx.as);
  }

  private enqueueLineageCeremony(v: VillagerEntity): void {
    const isNew = !this.ceremonyParticipants.includes(v);
    if (isNew) {
      this.ceremonyParticipants.push(v);
    }
    this.beginActiveCeremony(v);
    if (isNew && v.sx?.ceremony) {
      this.cb.pop(
        v.m.position.x,
        v.m.position.z,
        v.sx.ceremony.mode === 'switch' ? '🔄 เดินไปลานน้ำพุปราณเปลี่ยนสาย' : '🙏 เดินไปลานน้ำพุปราณรับพิธีเลือกสาย'
      );
    }
  }

  private ensureCeremonyFxFor(v: VillagerEntity): THREE.Group {
    const existing = this.ceremonyFxMap.get(v);
    if (existing) return existing;
    const g = buildCeremonyFxGroup();
    this.scene.add(g);
    this.ceremonyFxMap.set(v, g);
    return g;
  }

  private ensureCeremonyFinishFxFor(v: VillagerEntity): THREE.Group {
    const existing = this.ceremonyFinishFxMap.get(v);
    if (existing) return existing;
    const g = buildCeremonyFinishFxGroup();
    this.scene.add(g);
    this.ceremonyFinishFxMap.set(v, g);
    return g;
  }

  private disposeCeremonyFxFor(v: VillagerEntity, which: 'both' | 'ritual' | 'finish' = 'both'): void {
    if (which === 'both' || which === 'ritual') {
      const fg = this.ceremonyFxMap.get(v);
      if (fg) {
        this.scene.remove(fg);
        this.world.fx.disposeObjectTree(fg);
        this.ceremonyFxMap.delete(v);
      }
    }
    if (which === 'both' || which === 'finish') {
      const ffg = this.ceremonyFinishFxMap.get(v);
      if (ffg) {
        this.scene.remove(ffg);
        this.world.fx.disposeObjectTree(ffg);
        this.ceremonyFinishFxMap.delete(v);
      }
    }
  }

  private hideCeremonyFx(disposeUnused = false): void {
    for (const [v, g] of this.ceremonyFxMap) {
      g.visible = false;
      if (disposeUnused) {
        this.scene.remove(g);
        this.world.fx.disposeObjectTree(g);
        this.ceremonyFxMap.delete(v);
      }
    }
    for (const [v, g] of this.ceremonyFinishFxMap) {
      g.visible = false;
      if (disposeUnused) {
        this.scene.remove(g);
        this.world.fx.disposeObjectTree(g);
        this.ceremonyFinishFxMap.delete(v);
      }
    }
  }

  private stepCeremonyFinishEffects(dt: number, showSect: boolean): void {
    const smooth01 = (x: number) => {
      const t = Math.max(0, Math.min(1, x));
      return t * t * (3 - 2 * t);
    };
    const easeOutCubic = (x: number) => {
      const t = Math.max(0, Math.min(1, x));
      return 1 - Math.pow(1 - t, 3);
    };

    const finishingSet = new Set<VillagerEntity>();
    let maxFinishR = 0;
    let finishingCount = 0;
    for (const u of this.world.vs) {
      if (u.ceremonyFinish) finishingCount++;
    }
    const fxScale = finishingCount <= 1 ? 1 : finishingCount <= 3 ? 0.88 : finishingCount <= 6 ? 0.78 : 0.7;
    const fxAlphaMul = finishingCount <= 2 ? 1 : finishingCount <= 5 ? 0.84 : 0.72;

    const ASCEND_END = 0.72;
    const HOVER_END = 3.45;
    const DESCEND_END = 4.45;
    const PEAK_Y = 1.55;
    const HOVER_AMP = 0.075;
    const HOVER_FREQ = 2.2;

    for (const v of this.world.vs) {
      const f = v.ceremonyFinish;
      if (!f) {
        this.disposeCeremonyFxFor(v, 'finish');
        continue;
      }
      f.t += dt;
      if (f.t >= f.du) {
        v.ceremonyFinish = null;
        v.ceremonyFloatY = 0;
        v.zp = null;
        v.zt = null;
        this.disposeCeremonyFxFor(v, 'finish');
        continue;
      }

      finishingSet.add(v);
      maxFinishR = Math.max(maxFinishR, Math.hypot(f.x - this.world.FX, f.z - this.world.FZ));
      v.vx = 0;
      v.vz = 0;
      v.wb = 0;
      v._mv = false;
      v.m.position.x = f.x;
      v.m.position.z = f.z;
      v.zt = { x: f.x, z: f.z };

      const t = f.t;
      const phaseOff = (f.baseYaw || 0) * 0.35;
      const hoverEndY = PEAK_Y + Math.sin((HOVER_END - ASCEND_END) * HOVER_FREQ + phaseOff) * HOVER_AMP;
      const canEmitFx = showSect && this.v !== 1 && !this.FAR;
      let stage = f.fxStage ?? 0;

      if (t < ASCEND_END) {
        // Phase 1: Heroic surge skyward with a crisp 360-degree spin
        const u = easeOutCubic(t / ASCEND_END);
        const startBobY = PEAK_Y + Math.sin(phaseOff) * HOVER_AMP;
        v.ceremonyFloatY = lerp(f.startFloatY, startBobY, u);
        v.m.rotation.y = f.baseYaw + smooth01(t / ASCEND_END) * Math.PI * 2;
        v.zp = {
          a0: lerp(-1.12, -1.96, u),
          a1: lerp(-1.12, -1.96, u),
          az0: lerp(0.32, -0.84, u),
          az1: lerp(-0.32, 0.84, u),
          ay0: lerp(0.1, -0.18, u),
          ay1: lerp(-0.1, 0.18, u),
          ln: lerp(0.1, -0.14, u),
          tw: 0,
          sitL: lerp(-0.22, -0.15, u),
          lz0: -0.05,
          lz1: 0.05,
        };
      } else if (t < HOVER_END) {
        // Phase 2: Sovereign suspension high in the sky with calm breathing bob
        const hT = t - ASCEND_END;
        const settleU = smooth01(hT / 0.32);
        const breath = Math.sin(hT * HOVER_FREQ + phaseOff);
        v.ceremonyFloatY = PEAK_Y + breath * HOVER_AMP;
        v.m.rotation.y = f.baseYaw;
        v.zp = {
          a0: lerp(-1.96, -1.66, settleU) + breath * 0.06,
          a1: lerp(-1.96, -1.66, settleU) + breath * 0.06,
          az0: -0.86 - breath * 0.06,
          az1: 0.86 + breath * 0.06,
          ay0: -0.18,
          ay1: 0.18,
          ln: lerp(-0.14, -0.1, settleU) + breath * 0.02,
          tw: Math.sin(hT * 1.15 + phaseOff) * 0.03,
          sitL: -0.15 + breath * 0.015,
          lz0: -0.06,
          lz1: 0.06,
        };
        if (stage < 1) {
          stage = 1;
          f.fxStage = 1;
          if (canEmitFx) {
            this.world.fx.wave(f.x, f.z, f.col, 0.96 * fxScale, v.ceremonyFloatY + 0.06);
            if (this.world.fx.ps.length < 105) {
              this.world.fx.burst(f.x, v.ceremonyFloatY + 0.52, f.z, f.col, 7, 1.55, 0.058);
            }
          }
        }
        const sparkStep = Math.floor(hT / 0.72);
        if (sparkStep > (f.sparkStep ?? 0)) {
          f.sparkStep = sparkStep;
          if (canEmitFx && this.world.fx.ps.length < 95) {
            this.world.fx.burst(f.x, v.ceremonyFloatY + 0.56, f.z, f.col, 3, 0.9, 0.046);
          }
        }
      } else if (t < DESCEND_END) {
        // Phase 3: Graceful, poised descent back to the plaza ring
        const u = smooth01((t - HOVER_END) / (DESCEND_END - HOVER_END));
        v.ceremonyFloatY = lerp(hoverEndY, 0, u);
        v.m.rotation.y = f.baseYaw;
        v.zp = {
          a0: lerp(-1.66, -0.62, u),
          a1: lerp(-1.66, -0.98, u),
          az0: lerp(-0.84, -0.24, u),
          az1: lerp(0.84, 0.24, u),
          ay0: lerp(-0.16, 0, u),
          ay1: lerp(0.16, 0, u),
          ln: lerp(-0.1, 0.06, u),
          tw: 0,
          sitL: lerp(-0.14, 0, u),
          lz0: lerp(-0.05, 0, u),
          lz1: lerp(0.05, 0, u),
        };
      } else {
        // Phase 4: Confident grounded touchdown pose
        v.ceremonyFloatY = 0;
        v.m.rotation.y = f.baseYaw;
        v.zp = {
          a0: -1.25,
          a1: -0.32,
          az0: 0.36,
          az1: -0.14,
          ln: 0.09,
          tw: 0,
          sitL: 0,
          lz0: 0,
          lz1: 0,
        };
        if (stage < 2) {
          stage = 2;
          f.fxStage = 2;
          if (canEmitFx) {
            this.world.fx.wave(f.x, f.z, f.col, 0.9 * fxScale, 0.05);
            if (this.world.fx.ps.length < 105) {
              this.world.fx.burst(f.x, 0.24, f.z, f.col, 5, 1.15, 0.048);
            }
          }
        }
      }

      const fxG = this.ensureCeremonyFinishFxFor(v);
      const fxEnd = Math.max(4.95, f.du - 0.05);
      if (!showSect || t >= fxEnd) {
        fxG.visible = false;
        continue;
      }

      fxG.visible = true;
      fxG.position.set(f.x, 0, f.z);

      const ud = fxG.userData as {
        shockSeal: THREE.Mesh;
        shockMat: THREE.MeshBasicMaterial;
        pillar: THREE.Mesh;
        pillarMat: THREE.MeshBasicMaterial;
        ascendHalo: THREE.Mesh;
        haloMat: THREE.MeshBasicMaterial;
        crownHalo: THREE.Mesh;
        crownMat: THREE.MeshBasicMaterial;
        wingBlades: THREE.Mesh[];
        wingMat: THREE.MeshBasicMaterial;
      };

      const floatY = v.ceremonyFloatY || 0;
      const burstIn = smooth01(t / 0.26);
      const hoverPulse = 0.5 + 0.5 * Math.sin(t * 3.1 + phaseOff);
      const descendFade = 1 - smooth01((t - HOVER_END) / (DESCEND_END - HOVER_END + 0.35));
      const landingFade = 1 - smooth01((t - DESCEND_END) / 0.48);

      // Ground rune seal: bright opening shockwave, then calmly anchors the disciple's plaza spot
      ud.shockMat.color.setHex(f.col);
      if (t < ASCEND_END) {
        const u = easeOutCubic(t / ASCEND_END);
        ud.shockMat.opacity = (0.9 - u * 0.38) * burstIn * fxAlphaMul;
        ud.shockSeal.scale.setScalar((0.36 + u * 0.56) * fxScale);
      } else {
        ud.shockMat.opacity = (0.44 + hoverPulse * 0.14) * landingFade * fxAlphaMul;
        ud.shockSeal.scale.setScalar((0.84 + hoverPulse * 0.06) * fxScale);
      }
      ud.shockSeal.rotation.z = t * 0.95;

      // Heavenly light pillar: roars upward on takeoff, shimmers steadily while hovering, fades on descent
      ud.pillarMat.color.setHex(f.col);
      const pillarBurst = 1 - smooth01((t - 0.25) / 0.75);
      const pillarAlpha = burstIn * (0.28 + pillarBurst * 0.3 + hoverPulse * 0.08) * descendFade * fxAlphaMul;
      ud.pillarMat.opacity = Math.max(0, pillarAlpha);
      const beamW = (0.68 + pillarBurst * 0.52 + hoverPulse * 0.08) * fxScale;
      const beamH = 0.72 + burstIn * 0.34;
      ud.pillar.scale.set(beamW, beamH, beamW);
      ud.pillar.position.y = 2.1 * beamH;

      // Aerial formation halo hovering right beneath the disciple's feet
      ud.haloMat.color.setHex(f.col);
      ud.haloMat.opacity = Math.max(0, (0.8 + hoverPulse * 0.14) * burstIn * landingFade * fxAlphaMul);
      ud.ascendHalo.position.y = 0.05 + floatY;
      const haloScale =
        t < ASCEND_END
          ? 0.58 + easeOutCubic(t / ASCEND_END) * 0.42
          : t < HOVER_END
          ? 0.96 + hoverPulse * 0.08
          : lerp(0.96, 1.18, smooth01((t - HOVER_END) / (DESCEND_END - HOVER_END)));
      ud.ascendHalo.scale.setScalar(haloScale * fxScale);
      ud.ascendHalo.rotation.z = -t * (t < ASCEND_END ? 3.8 : 1.75);

      // Radiant immortal crown halo behind the hovering disciple's shoulders
      const crownIn = smooth01((t - 0.38) / 0.48);
      const crownOut = 1 - smooth01((t - HOVER_END) / 0.65);
      const crownEnv = Math.max(0, crownIn * crownOut);
      ud.crownHalo.visible = crownEnv > 0.01;
      if (ud.crownHalo.visible) {
        const backDist = 0.22 * fxScale;
        const curYaw = v.m.rotation.y;
        ud.crownMat.color.setHex(f.col);
        ud.crownMat.opacity = (0.68 + hoverPulse * 0.18) * crownEnv * fxAlphaMul;
        ud.crownHalo.position.set(
          -Math.sin(curYaw) * backDist,
          0.74 + floatY,
          -Math.cos(curYaw) * backDist
        );
        ud.crownHalo.rotation.set(-0.22, curYaw, t * 1.1);
        ud.crownHalo.scale.setScalar((0.55 + crownEnv * 0.48 + hoverPulse * 0.05) * fxScale);
      }

      // 6 radiant orbiting spirit blades fanning around the suspended disciple
      const bladeFade = 1 - smooth01((t - (DESCEND_END - 0.15)) / 0.5);
      ud.wingMat.color.setHex(f.col);
      ud.wingMat.opacity = Math.max(0, (0.82 + hoverPulse * 0.12) * burstIn * bladeFade * fxAlphaMul);
      const spread =
        (t < ASCEND_END
          ? lerp(0.24, 0.82, easeOutCubic(t / ASCEND_END))
          : t < HOVER_END
          ? 0.8 + Math.sin(t * 2.1 + phaseOff) * 0.05
          : lerp(0.8, 0.38, smooth01((t - HOVER_END) / (DESCEND_END - HOVER_END)))) * fxScale;
      const baseSpin = t < ASCEND_END ? t * 3.1 : ASCEND_END * 3.1 + (t - ASCEND_END) * 1.55;
      const floatCenterY = 0.54 + floatY;
      for (let k = 0; k < ud.wingBlades.length; k++) {
        const wb = ud.wingBlades[k];
        const ang = (k / 6) * Math.PI * 2 + baseSpin;
        wb.position.set(
          Math.cos(ang) * spread,
          floatCenterY + Math.sin(ang * 2 + t * 2.8 + phaseOff) * 0.11,
          Math.sin(ang) * spread
        );
        wb.rotation.set(0.36, -ang + Math.PI * 0.5, 0.26);
        const bladeLen = (0.78 + burstIn * 0.45 + hoverPulse * 0.12) * fxScale;
        wb.scale.set(fxScale, bladeLen, fxScale);
      }
    }

    for (const [v] of this.ceremonyFinishFxMap) {
      if (!this.world.vs.includes(v) || !v.ceremonyFinish) {
        this.disposeCeremonyFxFor(v, 'finish');
      }
    }

    if (this.ceremonyParticipants.length === 0) {
      if (finishingSet.size > 0) {
        this.world.ceremonyZone = {
          x: this.world.FX,
          z: this.world.FZ,
          r: Math.min(2.45, Math.max(1.24, maxFinishR + 0.28)),
          actors: finishingSet,
        };
      } else {
        this.world.ceremonyZone = null;
      }
    }
  }

  private completeLineageCeremony(v: VillagerEntity): void {
    const d = v.sx;
    const c = d?.ceremony;
    if (!d || !c) return;

    const targetLn = Math.max(0, Math.min(TOTAL_LINEAGE_COUNT - 1, c.targetLn));
    const oldLn = c.oldLn;
    const mode = c.mode;
    let stashedWeaponName = c.stashedWeaponName;
    const startFloatY = v.ceremonyFloatY ?? 0.24;

    d.ceremony = null;
    this.ceremonyParticipants = this.ceremonyParticipants.filter((q) => q !== v);
    this.disposeCeremonyFxFor(v, 'ritual');

    if (mode === 'awaken') {
      d.ln = targetLn;
      adaptDiscipleGearToLineage(d);
      if (d.rt) {
        d.rt.dst = null;
        if (targetLn === 5) {
          d.rt.ph = 1;
          d.rt.t = rnd(60, 85);
          d.rt.workMode = 'work';
          d.rt.workT = rnd(45, 65);
        } else {
          d.rt.workMode = undefined;
          d.rt.workT = undefined;
        }
      }
      v.tr = null;
      if (targetLn !== 5) this.world.abortDiscipleWork(v);
      d.hp = this.maxHpOf(d);
    } else {
      const oldMaxHp = Math.max(1, this.maxHpOf(d));
      const hpRatio = Math.max(0.1, Math.min(1, d.hp / oldMaxHp));
      d.ln = targetLn;
      d.s = this.computeBalancedLineageStats(d.lv, d.t || 0, targetLn, (d.r ?? 0) as DiscipleGrade);
      const { stashedWeapon } = adaptGearOnLineageSwitch(d, []);
      if (stashedWeapon) {
        const vaultRes = storeWeaponInVault((this.st.eqInv ||= []), stashedWeapon, (it) => this.getGearSellCoins(it));
        if (vaultRes.soldCoins > 0) this.cb.addGems(vaultRes.soldCoins);
        stashedWeaponName = vaultRes.stored
          ? `${stashedWeapon.name} (เก็บเข้าคลังสำรอง)`
          : `${stashedWeapon.name} (+${vaultRes.soldCoins}🪙)`;
      }
      const newMaxHp = Math.max(1, this.maxHpOf(d));
      d.hp = hpRatio >= 0.99 ? newMaxHp : Math.max(1, Math.min(newMaxHp, Math.round(hpRatio * newMaxHp)));
      if (v.skCds) v.skCds = [0, 0, 0];
      v.atkMove = null;
      if (v.av2) {
        v.av2.cd = 0;
        v.av2.comboPause = 0;
        v.av2.readyT = 0;
        v.av2.pendingSkill = null;
        v.av2.ci = 0;
        v.av2.ch = undefined;
        v.av2.swt = 0;
      }
      if (v.tr) {
        v.tr.ln = targetLn;
        v.tr.cd = 0;
        v.tr.comboPause = 0;
        v.tr.readyT = 0;
        v.tr.pendingSkill = null;
        v.tr.ci = 0;
        v.tr.ch = undefined;
        v.tr.swt = 0;
      }
      if (d.rt) {
        d.rt.dst = null;
        d.rt.ph = 1;
        d.rt.t = rnd(50, 80);
        if (targetLn === 5) {
          d.rt.workMode = 'work';
          d.rt.workT = rnd(45, 65);
        } else {
          d.rt.workMode = undefined;
          d.rt.workT = undefined;
        }
      }
      if (targetLn !== 5 && d.st === 'home') {
        this.world.abortDiscipleWork(v);
      }
    }

    ensureDiscipleQuest(d, Math.max(1, this.st?.un || 1), { hasFarm: this.hasSectFarm() });

    const fxCol = LN[targetLn].c;
    v.zt = { x: v.m.position.x, z: v.m.position.z };
    v.ceremonyStill = false;
    v.ceremonyFloatY = startFloatY;
    v.ceremonyFinish = {
      t: 0,
      du: 5.0,
      col: fxCol,
      baseYaw: v.m.rotation.y,
      x: v.m.position.x,
      z: v.m.position.z,
      startFloatY,
      fxStage: 0,
      sparkStep: 0,
    };
    v.sh = 2.8;
    v.fa = null;

    this.orb(v);
    this.syncDiscipleHouse(v, true);
    if (this.v !== 1 && !this.FAR) {
      this.world.fx.wave(v.m.position.x, v.m.position.z, fxCol, 1.05, 0.05);
      if (this.world.fx.ps.length < 110) {
        this.world.fx.burst(v.m.position.x, 0.95 + startFloatY * 0.6, v.m.position.z, fxCol, 9, 1.9, 0.065);
      }
    }
    this.cb.sfx('awaken');
    if (this.ceremonyParticipants.length === 0) {
      this.mNext('raise');
    }

    const dispName = d.name || `ศิษย์ #${this.eid(v)}`;
    const lnName = LN[targetLn].n;
    this.cb.pop(v.m.position.x, v.m.position.z, `${LN[targetLn].i} ${lnName}!`);
    if (mode === 'awaken') {
      this.cb.toast(`✨ ${dispName} เสร็จพิธีปลุกพลังที่ลานน้ำพุปราณวิญญาณ: ${LN[targetLn].i} ${lnName}!`);
      this.cb.tk(`✨ ${dispName} สำเร็จพิธีปลุกพลังเป็น ${LN[targetLn].i} ${lnName}!`, -1);
    } else {
      const vaultNote = stashedWeaponName ? ` · ขายอาวุธเดิม ${stashedWeaponName}` : '';
      this.cb.toast(`🔄 ${dispName} เสร็จพิธีเปลี่ยนสายที่ลานน้ำพุปราณวิญญาณ: ${LN[targetLn].i} ${lnName}${vaultNote}`);
      this.cb.tk(`🔄 ${dispName} สำเร็จพิธีเปลี่ยนสายเป็น ${LN[targetLn].i} ${lnName}!`, -1);
    }

    const vsIdx = this.world.vs.indexOf(v);
    if (vsIdx >= 0 && this.cb.getRun()) {
      this.cb.onLineageAwakened?.({
        key: `${c.key}-done`,
        vsIdx,
        eid: this.eid(v),
        disciple: { ...d, s: [...d.s], eq: { ...d.eq } },
        lineageIdx: targetLn,
        mode,
        oldLn,
        stashedWeaponName,
      });
    }
    if (mode === 'awaken') {
      const sl = this.getSectLevelState();
      sl.counters.awakened = (sl.counters.awakened || 0) + 1;
    }
    this.cb.onUiSync();
  }

  private stepLineageCeremony(dt: number): void {
    // Sync all disciples with pending ceremony immediately (all Lv.5 / switching perform simultaneously!)
    for (const v of this.world.vs) {
      if (!v.wk && v.sx?.ceremony && !this.ceremonyParticipants.includes(v)) {
        this.ceremonyParticipants.push(v);
        this.beginActiveCeremony(v);
      }
    }

    // Prune invalid or completed participants
    for (let i = this.ceremonyParticipants.length - 1; i >= 0; i--) {
      const pv = this.ceremonyParticipants[i];
      if (!this.world.vs.includes(pv) || pv.wk || !pv.sx?.ceremony) {
        pv.ceremonyStill = false;
        pv.ceremonyFloatY = 0;
        this.disposeCeremonyFxFor(pv, 'ritual');
        this.ceremonyParticipants.splice(i, 1);
      }
    }
    for (const [fxV] of this.ceremonyFxMap) {
      if (!this.ceremonyParticipants.includes(fxV)) {
        this.disposeCeremonyFxFor(fxV, 'ritual');
      }
    }

    if (this.ceremonyParticipants.length === 0) {
      if (this.MP.s === 'ceremony_walk' || this.MP.s === 'ceremony') {
        this.mNext('idle');
      }
      return;
    }

    // Keep stable participant ordering by disciple id so positions around the fountain stay orderly
    this.ceremonyParticipants.sort((a, b) => this.eid(a) - this.eid(b));

    const spots = this.getHallFrontSpots();
    const finishingDisciples = this.world.vs.filter(
      (v) => !v.wk && !!v.ceremonyFinish && !this.ceremonyParticipants.includes(v)
    );
    const slotMap = this.resolveCeremonySlotMap(this.ceremonyParticipants, finishingDisciples, spots.master);
    const mPos = this.MP;
    const fx = this.world.FX;
    const fz = this.world.FZ;
    const totalCeremonyCount = this.ceremonyParticipants.length + finishingDisciples.length;
    const ritualCount = this.ceremonyParticipants.filter((pv) => pv.sx?.ceremony?.phase === 'ritual').length;
    const ritualFxScale =
      ritualCount <= 1 ? 1 : ritualCount === 2 ? 0.88 : ritualCount <= 4 ? 0.78 : ritualCount <= 8 ? 0.68 : 0.6;
    const ritualFxAlpha = ritualCount <= 2 ? 1 : ritualCount <= 6 ? 0.88 : 0.78;

    const actorSet = new Set<unknown>(this.ceremonyParticipants);
    let maxSlotR = 1.02;
    for (const s of slotMap.values()) {
      maxSlotR = Math.max(maxSlotR, Math.hypot(s.x - fx, s.z - fz));
    }
    for (const v of finishingDisciples) {
      actorSet.add(v);
      if (v.ceremonyFinish) {
        maxSlotR = Math.max(maxSlotR, Math.hypot(v.ceremonyFinish.x - fx, v.ceremonyFinish.z - fz));
      }
    }
    this.world.ceremonyZone = {
      x: fx,
      z: fz,
      r: Math.min(2.45, Math.max(1.24, maxSlotR + 0.28)),
      actors: actorSet,
    };

    const mDist = Math.hypot(spots.master.x - mPos.x, spots.master.z - mPos.z);
    const anyRitual = this.ceremonyParticipants.some((pv) => pv.sx?.ceremony?.phase === 'ritual');
    const masterArrived = mDist <= 0.24;

    if (anyRitual && mDist <= 0.35) {
      // Master stays in calm ritual stance at opposite side of bridge while new disciples join around the pond
      this.MP.s = 'ceremony';
      this.MP.d = 999;
      this.MP.gx = spots.master.x;
      this.MP.gz = spots.master.z;
      const mSettle = Math.min(1, dt * 8);
      mPos.x += (spots.master.x - mPos.x) * mSettle;
      mPos.z += (spots.master.z - mPos.z) * mSettle;
      mPos.vx = 0;
      mPos.vz = 0;
      mPos.wb = 0;
      this.MA.grp.position.set(mPos.x, 0, mPos.z);
      turn(this.MA.grp, Math.atan2(fx - mPos.x, fz - mPos.z), dt * 8);
    } else {
      this.MP.s = 'ceremony_walk';
      this.MP.gx = spots.master.x;
      this.MP.gz = spots.master.z;
      this.MP.d = 999;

      if (mDist <= 0.18) {
        const settle = Math.min(1, dt * 10);
        mPos.x += (spots.master.x - mPos.x) * settle;
        mPos.z += (spots.master.z - mPos.z) * settle;
        mPos.vx = 0;
        mPos.vz = 0;
        mPos.wb = 0;
        this.MA.grp.position.set(mPos.x, 0, mPos.z);
        turn(this.MA.grp, Math.atan2(fx - mPos.x, fz - mPos.z), dt * 8);
      } else {
        const maxWalkT = this.ceremonyParticipants.reduce(
          (mx, pv) => Math.max(mx, pv.sx?.ceremony?.walkT || 0),
          0
        );
        if (maxWalkT >= 14 && mDist > 0.65 && !(mPos.ghost && mPos.ghost > 0)) {
          const vh = this.world.vaultHeightAt(mPos.x, mPos.z, spots.master.x, spots.master.z);
          const dur = Math.max(1.38, Math.min(2.05, (0.88 + vh * 0.22) * 1.45));
          mPos.ghostH = vh;
          mPos.ghostDur = dur;
          mPos.ghost = dur;
          (mPos as typeof mPos & { ghostExt?: number }).ghostExt = 0;
          mPos.windT = 0.1;
          if (this.v !== 1 && !this.FAR) {
            this.world.fx.jumpWind(mPos.x, this.world.jy(this.MA.grp.position), mPos.z, 0xeaf8ff, 0.72, 'takeoff');
          }
          this.cb.sfx('jump', mPos.x, mPos.z, { vol: 0.5 });
        }
      }
    }

    const completedList: VillagerEntity[] = [];
    let needUiSync = false;
    let minRemSec = 999;

    for (let idx = 0; idx < this.ceremonyParticipants.length; idx++) {
      const v = this.ceremonyParticipants[idx];
      const d = v.sx;
      const c = d?.ceremony;
      if (!d || !c) continue;
      const slotSpot = slotMap.get(v) ?? spots.disciple;
      const discPos = v.m.position;
      const faceTargetX = totalCeremonyCount >= 2 ? fx : spots.master.x;
      const faceTargetZ = totalCeremonyCount >= 2 ? fz : spots.master.z;

      // Clear residual work/break tasks cleanly
      if (v.tr || v.pk || v.job || v.task || v.fe) {
        this.world.abortDiscipleWork(v);
        v.tr = null;
        v.pk = null;
        v.job = null;
        v.task = null;
        v.fe = null;
      }
      if (v.br) this.world.brEnd(v);
      v.brT = v.pkT = 3;

      if (c.phase === 'walk') {
        v.zt = { x: slotSpot.x, z: slotSpot.z };
        v.ceremonyFloatY = 0;
        c.walkT = (c.walkT || 0) + dt;
        const dDist = Math.hypot(slotSpot.x - discPos.x, slotSpot.z - discPos.z);

        if (dDist <= 0.26) {
          const settle = Math.min(1, dt * 10);
          discPos.x += (slotSpot.x - discPos.x) * settle;
          discPos.z += (slotSpot.z - discPos.z) * settle;
          v.vx = 0;
          v.vz = 0;
          v.wb = 0;
          v._mv = false;
          v.ceremonyStill = true;
          turn(v.m, Math.atan2(faceTargetX - discPos.x, faceTargetZ - discPos.z), dt * 8);
          v.zp = { a0: -0.14, a1: -0.14, az0: 0.04, az1: -0.04, ln: 0.02, tw: 0 };
        } else {
          v.ceremonyStill = false;
          v.zp = null;
          if (c.walkT >= 14 && dDist > 0.65) {
            const dpAny = discPos as THREE.Vector3 & {
              ghost?: number;
              ghostDur?: number;
              ghostH?: number;
              ghostExt?: number;
              windT?: number;
            };
            if (!(dpAny.ghost && dpAny.ghost > 0)) {
              const vh = this.world.vaultHeightAt(discPos.x, discPos.z, slotSpot.x, slotSpot.z);
              const dur = Math.max(1.04, Math.min(1.62, 0.88 + vh * 0.22));
              dpAny.ghostH = vh;
              dpAny.ghostDur = dur;
              dpAny.ghost = dur;
              dpAny.ghostExt = 0;
              dpAny.windT = 0.14;
              if (this.v !== 1 && !this.FAR) {
                this.world.fx.jumpWind(discPos.x, this.world.jy(discPos), discPos.z, 0xeaf8ff, 0.62, 'takeoff');
              }
              this.cb.sfx('jump', discPos.x, discPos.z, { vol: 0.5 });
            }
          }
        }

        if (dDist <= 0.24 && (masterArrived || anyRitual)) {
          c.phase = 'ritual';
          c.milestone = 0;
          c.fxT = 0;
          v.ceremonyStill = true;
          v.vx = 0;
          v.vz = 0;
          v.wb = 0;
          v._mv = false;
          if (!anyRitual) {
            this.MP.s = 'ceremony';
            this.MP.t = 0;
            this.MP.d = 999;
            this.MP.vx = 0;
            this.MP.vz = 0;
            this.MP.wb = 0;
            this.cb.pop(
              spots.master.x,
              spots.master.z,
              c.mode === 'switch' ? '🔄 เริ่มพิธีเปลี่ยนสายพลัง (1 นาที)' : '☯️ เริ่มพิธีเลือกสายพลัง (1 นาที)'
            );
            this.cb.sfx('ui', spots.center.x, spots.center.z);
          }
          needUiSync = true;
        } else {
          this.disposeCeremonyFxFor(v, 'ritual');
        }
        continue;
      }

      // Phase: ritual — each disciple smoothly holds their neat pond-ring slot and completes independently
      v.ceremonyStill = true;
      v.vx = 0;
      v.vz = 0;
      v.wb = 0;
      v._mv = false;
      const ringGlide = Math.min(1, dt * 7);
      const curAng = Math.atan2(discPos.z - fz, discPos.x - fx);
      const tgtAng = Math.atan2(slotSpot.z - fz, slotSpot.x - fx);
      const curR = Math.hypot(discPos.x - fx, discPos.z - fz);
      const tgtR = Math.hypot(slotSpot.x - fx, slotSpot.z - fz);
      if (curR >= 0.65 && Math.abs(tgtAng - curAng) > 0.25) {
        // Interpolate in [-pi, pi] so disciples glide along the dry side of the fountain without crossing the basin or -X river
        const nextAng = curAng + (tgtAng - curAng) * ringGlide;
        const nextR = Math.max(1.0, curR + (tgtR - curR) * ringGlide);
        discPos.x = fx + Math.cos(nextAng) * nextR;
        discPos.z = fz + Math.sin(nextAng) * nextR;
      } else {
        discPos.x += (slotSpot.x - discPos.x) * ringGlide;
        discPos.z += (slotSpot.z - discPos.z) * ringGlide;
      }
      v.zt = { x: slotSpot.x, z: slotSpot.z };
      turn(v.m, Math.atan2(faceTargetX - discPos.x, faceTargetZ - discPos.z), dt * 8);

      c.remSec = Math.max(0, c.remSec - dt);
      c.fxT = (c.fxT || 0) + dt;
      minRemSec = Math.min(minRemSec, c.remSec);
      const prog = Math.max(0, Math.min(1, 1 - c.remSec / Math.max(1, c.totalSec)));
      const fxCol = LN[c.targetLn]?.c ?? 0xffd23a;

      const suspenseU = c.remSec <= 8 ? Math.max(0, Math.min(1, (8 - c.remSec) / 8)) : 0;
      const slowFactor = suspenseU > 0 ? 0.06 + 0.94 * Math.pow(1 - suspenseU, 2.35) : 1;
      const heartbeat =
        suspenseU > 0
          ? Math.pow(0.5 + 0.5 * Math.sin(c.fxT * (5.2 - suspenseU * 2.4)), 3) * suspenseU
          : 0;

      const rise = Math.min(1, c.fxT / 1.5);
      const smoothRise = rise * rise * (3 - 2 * rise);

      const fxG = this.ensureCeremonyFxFor(v);
      const ud = fxG.userData as {
        sealOuter: THREE.Mesh;
        outerMat: THREE.MeshBasicMaterial;
        sealInner: THREE.Mesh;
        innerMat: THREE.MeshBasicMaterial;
        veil: THREE.Mesh;
        veilMat: THREE.MeshBasicMaterial;
        blades: THREE.Mesh[];
        bladeMat: THREE.MeshBasicMaterial;
        orbitPhase: number;
        hoverPhase: number;
      };

      ud.hoverPhase += dt * (2.1 * (0.28 + 0.72 * (1 - suspenseU)));
      const floatY =
        (0.24 + suspenseU * 0.14 + Math.sin(ud.hoverPhase) * (0.03 * (1 - suspenseU * 0.65))) * smoothRise;
      v.ceremonyFloatY = floatY;

      v.zp = {
        a0: -0.78 - suspenseU * 0.24,
        a1: -0.78 - suspenseU * 0.24,
        az0: -0.22 - suspenseU * 0.12,
        az1: 0.22 + suspenseU * 0.12,
        ln: -0.03 + suspenseU * 0.06,
        tw: 0,
        sitL: -0.18 * smoothRise,
        lz0: -0.05 * smoothRise,
        lz1: 0.05 * smoothRise,
      };

      fxG.visible = this.cb.getRun() && this.v !== 1;
      fxG.position.set(discPos.x, 0, discPos.z);

      const isSwitchMode = c.mode === 'switch';
      const finalLock = c.remSec <= 2.0;
      const teaseStage = !isSwitchMode && c.remSec <= 8 && !finalLock;
      const teaseStep = Math.floor(Math.pow(Math.max(0, 8 - c.remSec), 0.72) * 3.2);
      const teaseCol = LN[teaseStep % LN.length]?.c ?? fxCol;
      const mainCol = finalLock
        ? fxCol
        : teaseStage
        ? teaseCol
        : isSwitchMode
        ? suspenseU > 0
          ? fxCol
          : 0xb07cff
        : 0xffd26a;
      const subCol = finalLock
        ? fxCol
        : teaseStage
        ? teaseCol
        : isSwitchMode
        ? suspenseU > 0
          ? fxCol
          : 0x5ce8ff
        : 0x7ef2dc;

      const sealPulseScale = (1 + heartbeat * 0.08) * ritualFxScale;
      ud.outerMat.color.setHex(mainCol);
      ud.outerMat.opacity = Math.min(1, (0.66 + prog * 0.24 + heartbeat * 0.12) * smoothRise * ritualFxAlpha);
      ud.sealOuter.scale.setScalar(sealPulseScale);
      ud.sealOuter.rotation.z += dt * (isSwitchMode ? -0.65 - prog * 1.25 : 0.45 + prog * 1.1) * slowFactor;

      ud.innerMat.color.setHex(subCol);
      ud.innerMat.opacity = Math.min(1, (0.62 + prog * 0.24 + heartbeat * 0.14) * smoothRise * ritualFxAlpha);
      ud.sealInner.position.y = 0.06 + floatY * 0.28;
      ud.sealInner.scale.setScalar((1 + heartbeat * 0.1) * ritualFxScale);
      ud.sealInner.rotation.z += dt * (isSwitchMode ? 0.95 + prog * 1.55 : -(0.75 + prog * 1.4)) * slowFactor;

      ud.veilMat.color.setHex(mainCol);
      ud.veilMat.opacity =
        (0.09 + prog * 0.11 + heartbeat * 0.12 + Math.sin(ud.hoverPhase * 1.5) * 0.02) * smoothRise * ritualFxAlpha;
      ud.veil.position.y = 0.62 + floatY * 0.5;
      const veilXZ = (1 - suspenseU * 0.12) * Math.max(0.76, ritualFxScale);
      ud.veil.scale.set(veilXZ, 1 + suspenseU * 0.15, veilXZ);

      ud.bladeMat.color.setHex(finalLock ? fxCol : teaseStage ? teaseCol : isSwitchMode ? 0x9ef6ff : 0xffe49a);
      ud.bladeMat.opacity = Math.min(1, (0.52 + prog * 0.28 + heartbeat * 0.16) * smoothRise * ritualFxAlpha);
      ud.orbitPhase += dt * (0.95 + prog * 0.95) * slowFactor;
      const bladeRad =
        ((suspenseU > 0 ? 0.44 - suspenseU * 0.09 : 0.48 - prog * 0.06) + heartbeat * 0.025) * ritualFxScale;
      const bladeScale = Math.max(0.74, ritualFxScale);
      for (let k = 0; k < ud.blades.length; k++) {
        const ang = ud.orbitPhase + (k / ud.blades.length) * Math.PI * 2;
        const blade = ud.blades[k];
        blade.position.set(
          Math.cos(ang) * bladeRad,
          0.48 + floatY + Math.sin(ud.hoverPhase * 1.15 + k * 1.57) * (0.09 * (1 - suspenseU * 0.55)),
          Math.sin(ang) * bladeRad
        );
        blade.rotation.set(0.24 - suspenseU * 0.14, -ang + Math.PI * 0.5, 0);
        blade.scale.setScalar(bladeScale);
      }

      if (c.remSec <= 0) {
        completedList.push(v);
      }
    }

    const uiInterval = minRemSec <= 8.5 ? 0.12 : 0.45;
    if (needUiSync || this.frTime - this.ceremonyLastUiEmit >= uiInterval) {
      this.ceremonyLastUiEmit = this.frTime;
      this.cb.onUiSync();
    }

    for (const cv of completedList) {
      this.completeLineageCeremony(cv);
    }
  }

  public autoAwakenDiscipleLineage(v: VillagerEntity): boolean {
    const d = v.sx;
    if (!d || d.lv < 5 || d.ln >= 0 || d.ceremony || this.isDiscipleOnboarding(d)) return false;
    const awakened = this.world.vs.filter((u) => !u.wk && u.sx && (u.sx.ln >= 0 || u.sx.ceremony));
    const stewards = awakened.filter((u) => u.sx!.ln === 5 || u.sx!.ceremony?.targetLn === 5).length;
    const combatClasses = [0, 1, 2, 3, 4, 6, 7, 8, 9, 10, 11];
    const pickCombatLn = (): number => {
      const counts = new Map<number, number>();
      for (const id of combatClasses) counts.set(id, 0);
      for (const u of awakened) {
        const lid = u.sx!.ceremony ? u.sx!.ceremony.targetLn : u.sx!.ln;
        if (counts.has(lid)) counts.set(lid, (counts.get(lid) || 0) + 1);
      }
      const minCnt = Math.min(...combatClasses.map((id) => counts.get(id) || 0));
      const pool = combatClasses.filter((id) => (counts.get(id) || 0) <= minCnt + (Math.random() < 0.35 ? 1 : 0));
      const picks = pool.length ? pool : combatClasses;
      return picks[Math.floor(Math.random() * picks.length)];
    };
    let nextLn: number;
    if (awakened.length === 0 || stewards >= 3) {
      nextLn = pickCombatLn();
    } else {
      let stewardChance = 0.14;
      if (awakened.length >= 8 && stewards < 2) stewardChance = 0.35;
      else if (awakened.length >= 4 && stewards === 0) stewardChance = 0.28;
      else if (stewards < 2) stewardChance = 0.18;
      else if (awakened.length < 6) stewardChance = 0.08;
      else stewardChance = 0.12;
      nextLn = Math.random() < stewardChance ? 5 : pickCombatLn();
    }

    d.ceremony = {
      key: `${this.eid(v)}-${nextLn}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      mode: 'awaken',
      targetLn: nextLn,
      oldLn: -1,
      remSec: LINEAGE_CEREMONY_DURATION_SEC,
      totalSec: LINEAGE_CEREMONY_DURATION_SEC,
      phase: 'walk',
      walkT: 0,
      milestone: 0,
      fxT: 0,
    };
    this.enqueueLineageCeremony(v);
    const dispName = d.name || `ศิษย์ #${this.eid(v)}`;
    this.cb.toast(`☯️ ${dispName} ถึง Lv.5! กำลังเดินไปรอบบ่อน้ำพุปราณให้อาจารย์ทำพิธีเลือกสายพร้อมกัน (1 นาที)`);
    this.cb.tk(`☯️ ${dispName} เริ่มพิธีเลือกสายพลังที่ลานน้ำพุปราณวิญญาณ (1 นาที)`, -1);
    this.cb.sfx('ui');
    this.cb.onUiSync();
    return true;
  }

  public computeBalancedLineageStats(
    lv: number,
    tier: number,
    ln: number,
    grade: DiscipleGrade = 0
  ): number[] {
    const safeGrade = (Math.max(0, Math.min(3, Math.floor(grade || 0))) as DiscipleGrade);
    const gMeta = DISCIPLE_GRADE_META[safeGrade] ?? DISCIPLE_GRADE_META[0];
    let s = [40, 4, 2, 3, 5].map((x) => Math.max(1, Math.round(x * gMeta.baseMul)));
    const safeLv = Math.max(1, Math.round(lv || 1));
    const safeTier = Math.max(0, Math.min(4, Math.round(tier || 0)));
    let appliedTiers = 0;

    for (let curLv = 2; curLv <= safeLv; curLv++) {
      const growth = curLv <= 5 || ln < 0 || !LN[ln] ? [2, 1, 1, 1, 2] : LN[ln].g;
      for (let k = 0; k < 5; k++) {
        s[k] = Math.round((s[k] + growth[k] * gMeta.growthMul) * 10) / 10;
      }
      while (appliedTiers < safeTier && curLv >= (CP[appliedTiers] ?? 1e9)) {
        s = s.map((val) => Math.round(val * 1.15 * 10) / 10);
        appliedTiers++;
      }
    }

    while (appliedTiers < safeTier) {
      s = s.map((val) => Math.round(val * 1.15 * 10) / 10);
      appliedTiers++;
    }

    return s;
  }

  public getLineageScrolls(): number {
    return Math.max(0, Math.floor(this.st.lineageScrolls || 0));
  }

  public addLineageScrolls(delta: number): number {
    const next = Math.max(0, Math.floor((this.st.lineageScrolls || 0) + Math.round(delta)));
    this.st.lineageScrolls = next;
    return next;
  }

  public craftLineageScroll(): boolean {
    const cost = LINEAGE_SCROLL_CRAFT_COST;
    const gems = this.cb.getGems();
    if (gems < cost.gems || this.st.es < cost.es) {
      const lack: string[] = [];
      if (gems < cost.gems) lack.push(`${Math.ceil(cost.gems - gems)}🪙`);
      if (this.st.es < cost.es) lack.push(`${Math.ceil(cost.es - this.st.es)}🔮`);
      this.cb.toast(`❌ ทรัพยากรไม่พอหลอมยันต์เปลี่ยนสาย (ขาด ${lack.join(' · ')})`);
      return false;
    }
    this.cb.addGems(-cost.gems);
    this.st.es = Math.max(0, this.st.es - cost.es);
    const total = this.addLineageScrolls(1);
    this.cb.sfx('forge');
    this.cb.toast(`📜 หลอมยันต์เปลี่ยนสาย +1 ใบ! (คงเหลือ ${total} 📜)`);
    this.cb.onUiSync();
    return true;
  }

  public getLineageSwitchCost(d: DiscipleData): { scrolls: number; gems: number; es: number } {
    if (d.ln < 0) return { scrolls: 0, gems: 0, es: 0 };
    return { scrolls: 1, gems: 0, es: 0 };
  }

  public canChangeDiscipleLineage(
    v?: VillagerEntity | null,
    newLn?: number
  ): { ok: boolean; reason?: string } {
    const d = v?.sx;
    if (!v || v.wk || !d) {
      return { ok: false, reason: 'ไม่พบข้อมูลศิษย์' };
    }
    if (d.lv < 5) {
      return { ok: false, reason: 'ศิษย์ต้องถึง Lv.5 ก่อนจึงจะเลือกสายอาชีพได้' };
    }
    if (newLn != null && (!Number.isInteger(newLn) || newLn < 0 || newLn >= TOTAL_LINEAGE_COUNT || newLn === d.ln)) {
      return { ok: false, reason: 'กรุณาเลือกสายอาชีพใหม่ที่ต่างจากสายเดิม' };
    }
    if (d.ceremony?.mode === 'switch') {
      return { ok: false, reason: 'ศิษย์กำลังรอ/เข้าพิธีเปลี่ยนสายกับอาจารย์อยู่แล้ว' };
    }
    if (d.ko) {
      return { ok: false, reason: 'ศิษย์กำลังบาดเจ็บหนัก รอพักฟื้นสักครู่ก่อน' };
    }
    if (d.dao) {
      return { ok: false, reason: 'ศิษย์กำลังตรัสรู้เต๋า รอให้เสร็จสิ้นก่อน' };
    }
    if (d.as) {
      return { ok: false, reason: 'ศิษย์กำลังจุติสู่สุสานเซียน' };
    }
    return { ok: true };
  }

  public previewDiscipleLineageSwitch(
    v: VillagerEntity | undefined,
    newLn: number
  ): {
    stats: number[];
    cp: number;
    maxHp: number;
    skillPower: number;
    cost: { scrolls: number; gems: number; es: number };
    stashesWeapon: GearItem | null;
  } | null {
    const d = v?.sx;
    if (!v || !d || newLn < 0 || newLn >= TOTAL_LINEAGE_COUNT) return null;
    ensureDiscipleGear(d, (this.st.eqInv ||= []));
    const baseStats = this.computeBalancedLineageStats(d.lv, d.t || 0, newLn, (d.r ?? 0) as DiscipleGrade);
    const { eq, stashedWeapon } = previewLineageSwitchGear(d, newLn);
    const temp: DiscipleData = {
      ...d,
      ln: newLn,
      s: baseStats,
      eq,
    };
    const stats = this.getEffectiveStats(temp);
    return {
      stats,
      cp: this.cp(temp),
      maxHp: stats[0],
      skillPower: this.getSkillPowerStat(temp, stats),
      cost: this.getLineageSwitchCost(d),
      stashesWeapon: stashedWeapon,
    };
  }

  public changeDiscipleLineage(v: VillagerEntity | undefined, newLn: number): boolean {
    const check = this.canChangeDiscipleLineage(v, newLn);
    if (!check.ok || !v || !v.sx) {
      this.cb.toast(`❌ ${check.reason || 'ไม่สามารถเลือกสายอาชีพได้ในตอนนี้'}`);
      return false;
    }

    const d = v.sx;
    ensureDiscipleGear(d, (this.st.eqInv ||= []));
    const oldLn = d.ln;
    const isFirstAwaken = oldLn < 0;
    const cost = this.getLineageSwitchCost(d);
    const scrolls = this.getLineageScrolls();
    const gems = this.cb.getGems();
    if (scrolls < cost.scrolls || gems < cost.gems || this.st.es < cost.es) {
      const lack: string[] = [];
      if (scrolls < cost.scrolls) lack.push(`${Math.ceil(cost.scrolls - scrolls)}📜 ยันต์เปลี่ยนสาย`);
      if (gems < cost.gems) lack.push(`${Math.ceil(cost.gems - gems)}🪙`);
      if (this.st.es < cost.es) lack.push(`${Math.ceil(cost.es - this.st.es)}🔮`);
      this.cb.toast(`❌ ไอเทมไม่พอเปลี่ยนสายอาชีพ (ขาด ${lack.join(' · ')})`);
      return false;
    }

    const dispName = d.name || `ศิษย์ #${this.eid(v)}`;
    const lnName = LN[newLn].n;

    // If Lv.5 awaken ceremony is already queued/active, lock in the player's chosen lineage for the Master
    if (isFirstAwaken && d.ceremony && d.ceremony.mode === 'awaken') {
      d.ceremony.targetLn = newLn;
      if (!this.ceremonyParticipants.includes(v)) {
        this.enqueueLineageCeremony(v);
      }
      this.cb.sfx('ui', v.m.position.x, v.m.position.z);
      this.cb.pop(v.m.position.x, v.m.position.z, `🎯 กำหนดพิธีสาย ${LN[newLn].i} ${lnName}`);
      this.cb.toast(`☯️ กำหนดเป้าหมายพิธีของ ${dispName} เป็น ${LN[newLn].i} ${lnName} — อาจารย์กำลังทำพิธีที่ลานน้ำพุ!`);
      this.cb.tk(`☯️ ${dispName} กำหนดสายพิธีเป็น ${LN[newLn].i} ${lnName} ให้อาจารย์ปลุกพลัง`, -1);
      this.cb.onUiSync();
      return true;
    }

    if (cost.scrolls > 0) this.addLineageScrolls(-cost.scrolls);
    if (cost.gems > 0) this.cb.addGems(-cost.gems);
    if (cost.es > 0) this.st.es = Math.max(0, this.st.es - cost.es);

    d.ceremony = {
      key: `${this.eid(v)}-${newLn}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      mode: isFirstAwaken ? 'awaken' : 'switch',
      targetLn: newLn,
      oldLn,
      remSec: LINEAGE_CEREMONY_DURATION_SEC,
      totalSec: LINEAGE_CEREMONY_DURATION_SEC,
      phase: 'walk',
      walkT: 0,
      milestone: 0,
      fxT: 0,
    };
    this.enqueueLineageCeremony(v);
    this.cb.sfx('ui', v.m.position.x, v.m.position.z);

    if (isFirstAwaken) {
      this.cb.toast(`☯️ ${dispName} กำลังเดินไปลานน้ำพุปราณวิญญาณให้อาจารย์ทำพิธีสาย ${LN[newLn].i} ${lnName} (1 นาที)`);
      this.cb.tk(`☯️ ${dispName} เริ่มพิธีเลือกสาย ${LN[newLn].i} ${lnName} ที่ลานน้ำพุปราณวิญญาณ (1 นาที)`, -1);
    } else {
      this.cb.toast(`🔄 ${dispName} กำลังเดินไปลานน้ำพุปราณวิญญาณให้อาจารย์ทำพิธีเปลี่ยนสายเป็น ${LN[newLn].i} ${lnName} (1 นาที)`);
      this.cb.tk(`🔄 ${dispName} เริ่มพิธีเปลี่ยนสายเป็น ${LN[newLn].i} ${lnName} ที่ลานน้ำพุปราณวิญญาณ (1 นาที)`, -1);
    }
    this.cb.onUiSync();
    return true;
  }

  private getRecruitBoardCtx(): RecruitBoardContext {
    return {
      st: this.st,
      q: this.q,
      vs: this.world.vs,
      rollRandomDisciple: (minRarity, allowRare, focus, extraUsed) =>
        this.rollRandomDisciple(minRarity, allowRare, focus, extraUsed),
      createNoviceDisciple: (idxHint, extraUsed, forcedGrade) =>
        this.createNoviceDisciple(idxHint, extraUsed, forcedGrade),
    };
  }

  public getCandidateHireCost(rarity: number): number {
    return getCandidateHireCostHelper(rarity);
  }

  public ensureRecruitBoard(): RecruitBoardState {
    return ensureRecruitBoardHelper(this.getRecruitBoardCtx());
  }

  public setRecruitFocus(focus: RecruitFocus): void {
    setRecruitFocusHelper(this.getRecruitBoardCtx(), focus);
  }

  public toggleCandidateLock(candidateId: string): boolean {
    return toggleCandidateLockHelper(this.getRecruitBoardCtx(), candidateId);
  }

  public rollRecruitPool(mode: 'free' | 'coin' | 'ess'): {
    rolled: RecruitCandidate[];
    hitPity: boolean;
    hitPityKind: 'immortal' | 'rare' | null;
  } {
    return rollRecruitPoolHelper(this.getRecruitBoardCtx(), mode);
  }

  public getMasterMeta(): { icon: string; name: string; activity: string; color: string; popKey?: string } {
    return computeMasterMeta(this.cb.getMain(), this.MP.s);
  }

  private getActorMetaCtx(): ActorMetaContext {
    return {
      world: this.world,
      frTime: this.frTime,
      towerRun: this.towerRun,
      towerArenaParties: this.towerArenaParties,
      eid: (v) => this.eid(v),
      cp: (d) => this.cp(d),
      isDiscipleOnboarding: (d) => this.isDiscipleOnboarding(d),
      getDiscipleHouse: (d) => this.getDiscipleHouse(d),
    };
  }

  public getActorMeta(v: VillagerEntity): {
    icon: string;
    name: string;
    activity: string;
    color: string;
    isAtk?: boolean;
    lv?: number;
    cp?: number;
    popKey?: string;
    progress?: { pct: number; remSec?: number; label: string; color: string };
  } {
    return computeActorMeta(this.getActorMetaCtx(), v);
  }

  public getPendingRecruits = (): PendingRecruitEntry[] => {
    if (!Array.isArray(this.st.pendingRecruits)) {
      this.st.pendingRecruits = [];
    }
    return this.st.pendingRecruits;
  };
  public getPendingRecruitCount = (): number => this.getPendingRecruits().length;
  public getNextRecruitRemainingSec = (): number => {
    const q = this.getPendingRecruits();
    return q.length ? Math.max(0, q[0].remSec) : 0;
  };

  public el_ = () => this.world.vs.filter((v) => !v.wk);
  public eid = (v: VillagerEntity) => this.el_().indexOf(v) + 1;
  public BL = (t: number) => {
    const b = this.world.bl.find((x) => x.t === t && !x.dead);
    return b ? b.l : 0;
  };
  public bc = (t: number) => this.world.bl.reduce((a, b) => a + (b.t === t ? b.l : 0), 0);
  public drm = () => Math.max(getSectDiscipleCap(this.getSectLevelState().lv), this.el_().length);
  public getPersonalHouseStats(): { count: number; totalLv: number; avgLv: number; maxLv: number } {
    let count = 0;
    let totalLv = 0;
    let maxLv = 0;
    for (const b of this.world.bl) {
      if (b.t === 46 && !b.dead) {
        const lv = Math.max(1, Math.min(5, b.l || 1));
        count++;
        totalLv += lv;
        if (lv > maxLv) maxLv = lv;
      }
    }
    return { count, totalLv, avgLv: count > 0 ? totalLv / count : 0, maxLv };
  }
  public dormBonusPct = () => Math.round(Math.min(2.5, 0.04 * this.getPersonalHouseStats().totalLv) * 100);
  public crf = () => {
    const houseBonus = Math.min(2.5, 0.04 * this.getPersonalHouseStats().totalLv);
    const stewardBonus = this.world.vs.reduce((sum, v) => {
      if (v.wk || !v.sx || v.sx.ln !== 5 || v.sx.st === 'raid' || v.sx.st === 'tower' || v.sx.st === 'abyss' || v.sx.ko) return sum;
      return sum + 0.2 + (v.sx.lv >= SKILL_UNLOCK_LVS.s2 ? 0.1 : 0) + (v.sx.lv >= SKILL_UNLOCK_LVS.ult ? 0.1 : 0);
    }, 0);
    return Math.min(20, houseBonus + stewardBonus);
  };
  public dq = () => 1 + 0.015 * Math.max(0, this.getPersonalHouseStats().totalLv - 4);
  public eqMul = () => {
    const bonusLv = Math.max(0, this.getPersonalHouseStats().totalLv - 4);
    return Math.min(1.12, 1 + 0.008 * bonusLv);
  };
  public getStewardForgeBonus = () => {
    const count = this.world.vs.filter(
      (v) => !v.wk && v.sx && v.sx.ln === 5 && v.sx.st !== 'raid' && v.sx.st !== 'tower' && v.sx.st !== 'abyss' && !v.sx.ko
    ).length;
    return Math.min(0.2, count * 0.04);
  };
  public fgm = () => {
    const L = this.BL(38);
    const buildingBonus = Math.min(0.15, 0.01 * Math.min(10, L) + 0.005 * Math.max(0, L - 10));
    return 1 + buildingBonus + this.getStewardForgeBonus();
  };
  public pdisc = () =>
    ip(
      [
        [0, 0],
        [1, 0.067],
        [5, 0.267],
        [10, 0.5],
        [20, 0.667],
        [30, 0.833],
        [50, 1],
      ],
      this.BL(37)
    );
  public pc = (d: DiscipleData) => {
    const tierBase = [120, 420, 1200, 3200][Math.max(0, Math.min(3, d.t || 0))] ?? 3200;
    return Math.ceil(tierBase * (1 - this.pdisc()));
  };

  public getEffectiveStats(d: DiscipleData, skins?: SectSkinState | null): number[] {
    const raw = effStats(d, skins);
    const statMul = this.eqMul();
    const forge = this.fgm();
    const enh = this.getEnhanceState();
    const wBon = getWeaponEnhanceBonus(enh.weaponLv, enh.weaponStars);
    const aBon = getArmorEnhanceBonus(enh.armorLv, enh.armorStars);
    const sectLv = Math.max(1, Math.min(SECT_MAX_LEVEL, this.st?.sectLevel?.lv ?? 1));
    const combatMul = 1 + getSectPassiveBuffs(sectLv).combatPct / 100;
    const spdCombatMul = 1 + (combatMul - 1) * 0.5;
    const abyssBon = getAbyssGlobalStatBonus(this.st?.abyss);
    return [
      Math.max(1, Math.round(((raw[0] || 0) * statMul * (1 + aBon.hpPct) + aBon.hpFlat) * combatMul * abyssBon.hpMul)),
      Math.max(1, Math.round(((raw[1] || 0) * statMul * forge * (1 + wBon.atkPct) + wBon.atkFlat) * combatMul * abyssBon.atkMul)),
      Math.max(1, Math.round(((raw[2] || 0) * statMul * (1 + (forge - 1) * 0.6) * (1 + aBon.defPct) + aBon.defFlat) * combatMul * abyssBon.defMul)),
      Math.max(1, Math.round((raw[3] || 0) * statMul * (1 + aBon.spdPct) * spdCombatMul)),
      Math.max(1, Math.round((raw[4] || 0) * statMul * (1 + wBon.qiPct) * combatMul * abyssBon.qiMul)),
    ];
  }

  public getCombatAtkStat(d: DiscipleData, eff?: number[]): number {
    const s = eff ?? this.getEffectiveStats(d);
    return Math.max(
      1,
      Math.round(
        s[1] +
          (d.ln === 4 ? s[4] * 0.52 : d.ln === 5 || d.ln === 8 ? s[4] * 0.48 : 0) +
          (d.ln === 2 ? s[4] * 0.55 : d.ln === 9 ? s[4] * 0.5 : 0) +
          (d.ln === 10 ? s[3] * 0.3 + s[4] * 0.2 : 0) +
          (d.ln === 11 ? s[3] * 0.35 : 0)
      )
    );
  }

  public getSkillPowerStat(d: DiscipleData, eff?: number[]): number {
    const s = eff ?? this.getEffectiveStats(d);
    const basePower = computeLineageSkillPower(d.ln, s);
    const catPerk = getWeaponCategoryPerk(getDiscipleWeaponCategory(d));
    return Math.max(1, Math.round(basePower * (1 + catPerk.skillPowerBonusPct)));
  }

  public maxHpOf(d: DiscipleData): number {
    return this.getEffectiveStats(d)[0];
  }

  public getHealRemainingSec(v: VillagerEntity): number | null {
    const d = v.sx;
    if (!d || d.st !== 'heal' || d.ko) return null;
    const mhp = Math.max(1, this.maxHpOf(d));
    const targetHp = mhp * 0.9801;
    const remHp = Math.max(0, targetHp - d.hp);
    if (remHp <= 0) return 0;

    const hL = this.BL(39);
    const basePct = 0.005 + 0.005 * Math.min(1, hL / 30);
    const homeStewards = this.world.vs.filter(
      (q) => !q.wk && q.sx && q.sx.ln === 5 && q.sx.st !== 'raid' && q.sx.st !== 'tower' && q.sx.st !== 'abyss' && !q.sx.ko
    );
    const hasHomeSteward = homeStewards.length > 0;
    const hasStewardS2 = homeStewards.some((q) => q.sx!.lv >= SKILL_UNLOCK_LVS.s2);

    let bedPct = 0;
    if (hL || hasHomeSteward) {
      const beds = hL ? (hL < 5 ? 3 : hL < 10 ? 5 : hL < 20 ? 8 : hL < 30 ? 12 : 999) : 3;
      const bedList = this.world.vs
        .filter((q) => q.sx && q.sx.st !== 'raid' && q.sx.st !== 'tower' && q.sx.st !== 'abyss' && q.sx.hp < this.maxHpOf(q.sx))
        .sort((a, b) => a.sx!.hp / this.maxHpOf(a.sx!) - b.sx!.hp / this.maxHpOf(b.sx!))
        .slice(0, beds);
      if (bedList.includes(v)) {
        const rawBedPct = (hL ? 0.005 + 0.005 * Math.min(1, hL / 30) : 0.003) + (hasHomeSteward ? 0.0025 : 0) + (hasStewardS2 ? 0.004 : 0);
        bedPct = rawBedPct * this.hsb();
      }
    }

    const hpPerSec = Math.max(1e-6, mhp * (basePct + bedPct));
    return Math.max(1, Math.ceil(remHp / hpPerSec));
  }

  public cp(d: DiscipleData): number {
    const s = this.getEffectiveStats(d);
    return Math.max(
      1,
      Math.round(s[0] * 0.2 + s[1] * 1.8 + s[2] * 1.4 + s[3] * 1.0 + s[4] * 1.25)
    );
  }

  public sectCP = () => this.world.vs.reduce((n, v) => n + (v.sx ? this.cp(v.sx) : 0), 0);
  private gmul = () =>
    (1 + 0.06 * (this.st.tomb || 0)) *
    this.getTowerBonus().lootMul *
    this.getSectLevelBuffs().coinMul;
  private dmul = () => 1 + 0.04 * (this.st.tomb || 0);
  private WTF = () => Math.pow(2, this.st.wt || 0);

  public getMarketBonus(): number {
    const mL = this.BL(36);
    const homeStewards = this.world.vs.filter(
      (q) => !q.wk && q.sx && q.sx.ln === 5 && q.sx.st !== 'raid' && q.sx.st !== 'tower' && q.sx.st !== 'abyss' && !q.sx.ko
    );
    const hasStewardS2 = homeStewards.some((q) => q.sx!.lv >= SKILL_UNLOCK_LVS.s2);
    const hasStewardUlt = homeStewards.some((q) => q.sx!.lv >= SKILL_UNLOCK_LVS.ult);
    const stewardCoinMul = (hasStewardS2 ? 1.25 : 1) * (hasStewardUlt ? 1.15 : 1);
    const gatherSkillSum = this.world.vs.reduce(
      (sum, q) => (q.sx && q.sx.ln === 5 && q.sx.st !== 'raid' && q.sx.st !== 'tower' && q.sx.st !== 'abyss' && !q.sx.ko ? sum + 1.2 : sum),
      0
    );
    return (1 + 0.15 * gf(mL)) * (1 + 0.05 * gatherSkillSum) * stewardCoinMul;
  }

  public getGearSellCoins(item: GearItem): number {
    return Math.max(1, Math.round(gearSalvageValue(item) * this.getMarketBonus()));
  }

  public getProsperityInfo() {
    return computeProsperityInfo(this.world.bl);
  }

  private hasSectFarm(): boolean {
    return this.world.bl.some((b) => b.t === 35 && !b.dead);
  }

  private canAnyDiscipleBreakthrough(): boolean {
    const el = this.el_();
    return el.length === 0 || el.some((v) => v.sx && v.sx.t < 4);
  }

  public getSectLevelState(): SectLevelState {
    const allowPill = this.canAnyDiscipleBreakthrough();
    if (!this.st.sectLevel || (this.st.sectLevel.questVer ?? 1) < SECT_QUEST_BALANCE_VERSION) {
      this.st.sectLevel = ensureSectLevelState(this.st.sectLevel, undefined, { allowPill });
    }
    const lv = this.st.sectLevel.lv;
    const today = getLocalDayKey();
    if (
      !this.st.sectLevel.daily ||
      this.st.sectLevel.daily.dayKey !== today ||
      this.st.sectLevel.daily.quests.length !== DAILY_QUEST_COUNT
    ) {
      this.st.sectLevel.daily = ensureDailyState(this.st.sectLevel.daily, lv, { allowPill });
    }
    const weekKey = getLocalWeekKey();
    if (
      !this.st.sectLevel.weekly ||
      this.st.sectLevel.weekly.periodKey !== weekKey ||
      this.st.sectLevel.weekly.quests.length !== WEEKLY_QUEST_COUNT
    ) {
      this.st.sectLevel.weekly = ensureWeeklyState(this.st.sectLevel.weekly, lv, { allowPill });
    } else if ((this.st.sectLevel.weekly.questLv || 1) < lv) {
      syncPeriodRewardsToLevel(this.st.sectLevel.weekly, lv, 'weekly', { allowPill });
    }
    const monthKey = getLocalMonthKey();
    if (
      !this.st.sectLevel.monthly ||
      this.st.sectLevel.monthly.periodKey !== monthKey ||
      this.st.sectLevel.monthly.quests.length !== MONTHLY_QUEST_COUNT
    ) {
      this.st.sectLevel.monthly = ensureMonthlyState(this.st.sectLevel.monthly, lv, { allowPill });
    } else if ((this.st.sectLevel.monthly.questLv || 1) < lv) {
      syncPeriodRewardsToLevel(this.st.sectLevel.monthly, lv, 'monthly', { allowPill });
    }
    return this.st.sectLevel;
  }

  public getSectDailyState(): SectDailyState {
    const sl = this.getSectLevelState();
    return sl.daily!;
  }

  public getSectWeeklyState(): SectPeriodQuestState {
    const sl = this.getSectLevelState();
    return sl.weekly!;
  }

  public getSectMonthlyState(): SectPeriodQuestState {
    const sl = this.getSectLevelState();
    return sl.monthly!;
  }

  public getSectLevelBuffs() {
    return computeSectLevelBuffs(this.getSectLevelState());
  }

  public grantSectExp(amount: number): void {
    if (!Number.isFinite(amount) || amount <= 0) return;
    const sl = this.getSectLevelState();
    if (sl.lv >= SECT_MAX_LEVEL) {
      sl.exp = Math.min(getSectExpNeed(SECT_MAX_LEVEL), Math.round(sl.exp + amount));
      return;
    }
    sl.exp = Math.round(sl.exp + amount);
    let leveledUp = false;
    while (sl.lv < SECT_MAX_LEVEL) {
      const need = getSectExpNeed(sl.lv);
      if (sl.exp < need) break;
      sl.exp -= need;
      sl.lv++;
      leveledUp = true;
    }
    if (sl.lv >= SECT_MAX_LEVEL) {
      sl.exp = Math.min(sl.exp, getSectExpNeed(SECT_MAX_LEVEL));
    }
    if (leveledUp) {
      if (sl.weekly) syncPeriodRewardsToLevel(sl.weekly, sl.lv, 'weekly');
      if (sl.monthly) syncPeriodRewardsToLevel(sl.monthly, sl.lv, 'monthly');
      const info = getSectLevelDef(sl.lv);
      this.cb.sfxLvl();
      this.mNext('cheer');
      if (this.v !== 1) {
        this.world.fx.wave(this.world.BX, this.world.BZ, 0xffd24a, 3.2, 0.2);
        this.world.fx.burst(this.world.BX, 1.2, this.world.BZ, 0xffe680, 14, 2.0, 0.09);
      }
      const hasVillager = info.rewards.villagers > 0 ? ' · 🎁 ชาวบ้านธรรมดารอรับ!' : '';
      const hasSlot = info.rewards.discipleSlots > 0 ? ` · 👥 รับศิษย์สูงสุด ${info.rewards.maxDisciples} คน` : '';
      const prevDummies = sl.lv > 1 ? getSectLevelDef(sl.lv - 1).rewards.trainingDummies : info.rewards.trainingDummies;
      const hasDummies =
        info.rewards.trainingDummies > prevDummies ? ` · 🎯 หุ่นลานฝึก ${info.rewards.trainingDummies} ตัว` : '';
      this.cb.toast(`🏯 เลเวลสำนักเพิ่มเป็น Lv.${sl.lv} [${info.icon} ${info.title}]!${hasSlot}${hasDummies}${hasVillager}`);
      this.cb.tk(`🏯 สำนักเลื่อนขั้น Lv.${sl.lv} 「${info.title}」`, -1);
      this.cb.onSectLevelUp?.(sl.lv);
    }
    this.cb.onUiSync();
  }

  public recordSectProgress(kind: SectMissionEntry['kind'], delta = 1): void {
    if (!Number.isFinite(delta) || delta <= 0) return;
    const sl = this.getSectLevelState();
    const c = sl.counters;
    if (kind === 'gather') c.gathered += delta;
    else if (kind === 'farm') c.farmed += delta;
    else if (kind === 'build') c.built += delta;
    else if (kind === 'slay') c.slain += delta;
    else if (kind === 'boss') c.bosses += delta;
    else if (kind === 'tower') c.towerClears += delta;
    else if (kind === 'pill') c.pilled += delta;
    else if (kind === 'recruit') c.recruited += delta;

    const advanceKind = (matchKind: SectMissionEntry['kind'], inc: number) => {
      for (const comm of sl.commissions) {
        if (comm.kind !== matchKind || comm.cur >= comm.target) continue;
        const prev = comm.cur;
        comm.cur = Math.min(comm.target, comm.cur + inc);
        if (prev < comm.target && comm.cur >= comm.target) {
          this.cb.toast(`📜 ภารกิจสำนัก "${comm.title}" สำเร็จแล้ว! (+${comm.rewardExp} EXP)`);
        }
      }

      const daily = sl.daily;
      if (daily) {
        for (const dq of daily.quests) {
          if (dq.claimed || dq.kind !== matchKind || dq.cur >= dq.target) continue;
          const prev = dq.cur;
          dq.cur = Math.min(dq.target, dq.cur + inc);
          if (prev < dq.target && dq.cur >= dq.target) {
            this.cb.toast(`📅 ภารกิจรายวัน "${dq.title}" สำเร็จแล้ว!`);
          }
        }
      }

      const weekly = sl.weekly;
      if (weekly) {
        for (const wq of weekly.quests) {
          if (wq.claimed || wq.kind !== matchKind || wq.cur >= wq.target) continue;
          const prev = wq.cur;
          wq.cur = Math.min(wq.target, wq.cur + inc);
          if (prev < wq.target && wq.cur >= wq.target) {
            this.cb.toast(`🗓️ ภารกิจรายสัปดาห์ "${wq.title}" สำเร็จแล้ว!`);
          }
        }
      }

      const monthly = sl.monthly;
      if (monthly) {
        for (const mq of monthly.quests) {
          if (mq.claimed || mq.kind !== matchKind || mq.cur >= mq.target) continue;
          const prev = mq.cur;
          mq.cur = Math.min(mq.target, mq.cur + inc);
          if (prev < mq.target && mq.cur >= mq.target) {
            this.cb.toast(`🌕 ภารกิจรายเดือน "${mq.title}" สำเร็จแล้ว!`);
          }
        }
      }
    };

    advanceKind(kind, delta);
    // Prevent soft-lock on existing breakthrough quests once all disciples reach max Tier 4
    if (kind === 'exp' && !this.canAnyDiscipleBreakthrough()) {
      advanceKind('pill', delta);
    }
  }

  public getSectMilestones() {
    return computeSectMilestones({
      sl: this.getSectLevelState(),
      disciples: this.el_(),
      bl: this.world.bl,
      towerBest: this.getTowerState().bestFloor || 0,
    });
  }

  public getSectClaimableCount(): number {
    return computeSectClaimableCount(this.getSectLevelState(), this.getSectMilestones());
  }

  public getSectVillagers() {
    return computeSectVillagerRows(this.world.vs, (v) => this.getActorMeta(v).activity);
  }

  public spawnSectVillager(opts?: {
    name?: string;
    specialty?: WorkerSpecialtyId;
    silent?: boolean;
  }): VillagerEntity {
    const v = this.world.addV(1, opts);
    const specMeta = WORKER_SPECIALTIES[v.wStats?.specialty || 'novice'];
    this.openMasterPortalForUnit(v, {
      popLabel: `🌀 ${v.name || 'ชาวบ้าน'} ก้าวออกจากประตูมิติ!`,
      masterPop: opts?.silent ? undefined : '🌀 เปิดประตูมิติอัญเชิญชาวบ้าน!',
      portalCol: 0x38bdf8,
      playWarpSfx: !opts?.silent,
    });
    this.cb.onUiSync();
    if (!opts?.silent) {
      this.cb.tk(`🏡 ชาวบ้าน "${v.name}" (${v.wStats?.trait || specMeta.name}) เดินทางผ่านประตูมิติมาช่วยงานสำนัก`, -1);
    }
    return v;
  }

  public claimSectLevelReward(targetLv: number, silent = false): boolean {
    const sl = this.getSectLevelState();
    if (targetLv < 2 || targetLv > sl.lv || targetLv > SECT_MAX_LEVEL) return false;
    if (sl.claimedLevels.includes(targetLv)) return false;

    const def = getSectLevelDef(targetLv);
    sl.claimedLevels.push(targetLv);
    const r = def.rewards;
    if (r.gems > 0) this.cb.addGems(r.gems);
    if (r.es > 0) this.st.es += r.es;
    if (r.starStones > 0) {
      const enh = this.getEnhanceState();
      enh.starStones = Math.max(0, Math.floor((enh.starStones || 0) + r.starStones));
    }
    if (r.wood > 0) this.world.wood += r.wood;
    if (r.stone > 0) this.world.stone += r.stone;
    if (r.dirt > 0) this.world.dirt += r.dirt;
    if (r.water > 0) this.world.water += r.water;
    if (r.food > 0) this.world.food += r.food;

    const spawnedNames: string[] = [];
    for (let vi = 0; vi < r.villagers; vi++) {
      const nv = this.spawnSectVillager({ silent });
      if (nv.name) spawnedNames.push(nv.name);
    }

    if (!silent) {
      this.cb.sfx('quest');
      const parts: string[] = [];
      if (spawnedNames.length > 0) parts.push(`🏡 ชาวบ้าน "${spawnedNames.join(', ')}"`);
      if (r.starStones > 0) parts.push(`+${r.starStones}🌟`);
      if (r.gems > 0) parts.push(`+${r.gems}🪙`);
      if (r.es > 0) parts.push(`+${r.es}🔮`);
      this.cb.toast(`🎁 รับรางวัลสำนัก Lv.${targetLv}: ${parts.join(' ')}`);
    }
    this.cb.onUiSync();
    return true;
  }

  public claimAllSectLevelRewards(): number {
    const sl = this.getSectLevelState();
    let count = 0;
    for (let lv = 2; lv <= sl.lv; lv++) {
      if (this.claimSectLevelReward(lv, true)) count++;
    }
    if (count > 0) {
      this.cb.sfx('quest');
      this.cb.toast(`🎁 รับรางวัลเลเวลสำนักครบ ${count} ขั้นแล้ว!`);
      this.cb.onUiSync();
    }
    return count;
  }

  public claimSectMilestone(chainId: string, silent = false): boolean {
    const list = this.getSectMilestones();
    const m = list.find((item) => item.id === chainId);
    if (!m || !m.ready) return false;

    const sl = this.getSectLevelState();
    sl.claimedMilestones[chainId] = m.tierIdx + 1;
    if (m.rewardGems > 0) this.cb.addGems(m.rewardGems);
    if (m.rewardEs > 0) this.st.es += m.rewardEs;
    this.grantSectExp(m.rewardExp);

    if (!silent) {
      this.cb.sfx('quest');
      this.cb.toast(`🏆 สำเร็จ "${m.title}": +${m.rewardExp} EXP สํานัก · +${m.rewardGems}🪙`);
    }
    this.cb.onUiSync();
    return true;
  }

  public claimSectCommission(commId: string, silent = false): boolean {
    const sl = this.getSectLevelState();
    const idx = sl.commissions.findIndex((c) => c.id === commId);
    if (idx < 0) return false;
    const c = sl.commissions[idx];
    if (c.cur < c.target) return false;

    if (c.rewardGems > 0) this.cb.addGems(c.rewardGems);
    if (c.rewardEs && c.rewardEs > 0) this.st.es += c.rewardEs;
    sl.completedCommissions = (sl.completedCommissions || 0) + 1;
    const expGain = c.rewardExp;
    const prevTitle = c.title;
    const prevGems = c.rewardGems;

    sl.commissions[idx] = rollSectCommission(c.slot, sl.lv, sl.completedCommissions + idx + 1, c.kind, {
      allowPill: this.canAnyDiscipleBreakthrough(),
    });
    this.grantSectExp(expGain);

    if (!silent) {
      this.cb.sfx('quest');
      this.cb.toast(`📜 ส่งงาน "${prevTitle}": +${expGain} EXP สำนัก · +${prevGems}🪙`);
    }
    this.cb.onUiSync();
    return true;
  }

  public claimDailyQuest(questId: string, silent = false): boolean {
    const sl = this.getSectLevelState();
    const daily = sl.daily;
    if (!daily) return false;
    const q = daily.quests.find((item) => item.id === questId);
    if (!q || q.claimed || q.cur < q.target) return false;

    q.claimed = true;
    if (q.rewardGems > 0) this.cb.addGems(q.rewardGems);
    if (q.rewardEs && q.rewardEs > 0) this.st.es += q.rewardEs;
    this.grantSectExp(q.rewardExp);

    if (!silent) {
      this.cb.sfx('quest');
      this.cb.toast(`📅 รับรางวัลรายวัน "${q.title}": +${q.rewardExp} EXP สำนัก · +${q.rewardGems}🪙`);
    }
    this.cb.onUiSync();
    return true;
  }

  public claimDailyAllBonus(silent = false): boolean {
    const sl = this.getSectLevelState();
    const daily = sl.daily;
    if (!daily || daily.bonusClaimed) return false;
    if (!daily.quests.every((q) => q.cur >= q.target)) return false;

    daily.bonusClaimed = true;
    const b = getDailyAllClearBonus(daily.dailyLv);
    if (b.gems > 0) this.cb.addGems(b.gems);
    if (b.es > 0) this.st.es += b.es;
    if (b.scrolls > 0) this.addLineageScrolls(b.scrolls);
    this.grantSectExp(b.exp);

    if (!silent) {
      this.cb.sfx('quest');
      const scTxt = b.scrolls > 0 ? ` · +${b.scrolls}📜` : '';
      this.cb.toast(`🌟 หีบรายวัน ${daily.quests.length}/${daily.quests.length}: +${b.exp} EXP สำนัก · +${b.gems}🪙 · +${b.es}🔮${scTxt}`);
    }
    this.cb.onUiSync();
    return true;
  }

  public claimWeeklyQuest(questId: string, silent = false): boolean {
    const sl = this.getSectLevelState();
    const weekly = sl.weekly;
    if (!weekly) return false;
    const q = weekly.quests.find((item) => item.id === questId);
    if (!q || q.claimed || q.cur < q.target) return false;

    q.claimed = true;
    if (q.rewardGems > 0) this.cb.addGems(q.rewardGems);
    if (q.rewardEs && q.rewardEs > 0) this.st.es += q.rewardEs;
    this.grantSectExp(q.rewardExp);

    if (!silent) {
      this.cb.sfx('quest');
      this.cb.toast(`🗓️ รับรางวัลรายสัปดาห์ "${q.title}": +${q.rewardExp} EXP สำนัก · +${q.rewardGems}🪙`);
    }
    this.cb.onUiSync();
    return true;
  }

  public claimWeeklyAllBonus(silent = false): boolean {
    const sl = this.getSectLevelState();
    const weekly = sl.weekly;
    if (!weekly || weekly.bonusClaimed) return false;
    if (!weekly.quests.every((q) => q.cur >= q.target)) return false;

    weekly.bonusClaimed = true;
    const b = getWeeklyAllClearBonus(weekly.questLv);
    if (b.gems > 0) this.cb.addGems(b.gems);
    if (b.es > 0) this.st.es += b.es;
    if (b.scrolls > 0) this.addLineageScrolls(b.scrolls);
    this.grantSectExp(b.exp);

    if (!silent) {
      this.cb.sfx('quest');
      const scTxt = b.scrolls > 0 ? ` · +${b.scrolls}📜` : '';
      this.cb.toast(`🗓️ หีบรายสัปดาห์ ${weekly.quests.length}/${weekly.quests.length}: +${b.exp} EXP สำนัก · +${b.gems}🪙 · +${b.es}🔮${scTxt}`);
    }
    this.cb.onUiSync();
    return true;
  }

  public claimMonthlyQuest(questId: string, silent = false): boolean {
    const sl = this.getSectLevelState();
    const monthly = sl.monthly;
    if (!monthly) return false;
    const q = monthly.quests.find((item) => item.id === questId);
    if (!q || q.claimed || q.cur < q.target) return false;

    q.claimed = true;
    if (q.rewardGems > 0) this.cb.addGems(q.rewardGems);
    if (q.rewardEs && q.rewardEs > 0) this.st.es += q.rewardEs;
    this.grantSectExp(q.rewardExp);

    if (!silent) {
      this.cb.sfx('quest');
      this.cb.toast(`🌕 รับรางวัลรายเดือน "${q.title}": +${q.rewardExp} EXP สำนัก · +${q.rewardGems}🪙`);
    }
    this.cb.onUiSync();
    return true;
  }

  public claimMonthlyAllBonus(silent = false): boolean {
    const sl = this.getSectLevelState();
    const monthly = sl.monthly;
    if (!monthly || monthly.bonusClaimed) return false;
    if (!monthly.quests.every((q) => q.cur >= q.target)) return false;

    monthly.bonusClaimed = true;
    const b = getMonthlyAllClearBonus(monthly.questLv);
    if (b.gems > 0) this.cb.addGems(b.gems);
    if (b.es > 0) this.st.es += b.es;
    if (b.scrolls > 0) this.addLineageScrolls(b.scrolls);
    this.grantSectExp(b.exp);

    if (!silent) {
      this.cb.sfx('quest');
      const scTxt = b.scrolls > 0 ? ` · +${b.scrolls}📜` : '';
      this.cb.toast(`🌕 มหาหีบรายเดือน ${monthly.quests.length}/${monthly.quests.length}: +${b.exp} EXP สำนัก · +${b.gems}🪙 · +${b.es}🔮${scTxt}`);
    }
    this.cb.onUiSync();
    return true;
  }

  public claimAllSectMissions(): number {
    let total = 0;
    const sl = this.getSectLevelState();
    if (sl.daily) {
      for (const dq of sl.daily.quests) {
        if (!dq.claimed && dq.cur >= dq.target && this.claimDailyQuest(dq.id, true)) total++;
      }
      if (!sl.daily.bonusClaimed && sl.daily.quests.every((q) => q.cur >= q.target)) {
        if (this.claimDailyAllBonus(true)) total++;
      }
    }
    if (sl.weekly) {
      for (const wq of sl.weekly.quests) {
        if (!wq.claimed && wq.cur >= wq.target && this.claimWeeklyQuest(wq.id, true)) total++;
      }
      if (!sl.weekly.bonusClaimed && sl.weekly.quests.every((q) => q.cur >= q.target)) {
        if (this.claimWeeklyAllBonus(true)) total++;
      }
    }
    if (sl.monthly) {
      for (const mq of sl.monthly.quests) {
        if (!mq.claimed && mq.cur >= mq.target && this.claimMonthlyQuest(mq.id, true)) total++;
      }
      if (!sl.monthly.bonusClaimed && sl.monthly.quests.every((q) => q.cur >= q.target)) {
        if (this.claimMonthlyAllBonus(true)) total++;
      }
    }
    for (const m of this.getSectMilestones()) {
      if (m.ready && this.claimSectMilestone(m.id, true)) total++;
    }
    for (const c of [...sl.commissions]) {
      if (c.cur >= c.target && this.claimSectCommission(c.id, true)) total++;
    }
    if (total > 0) {
      this.cb.sfx('quest');
      this.cb.toast(`📜 รับรางวัลภารกิจครบ ${total} รายการแล้ว!`);
      this.cb.onUiSync();
    }
    return total;
  }

  public hv = (k: string): number => {
    if (k === 'w') return this.world.wood;
    if (k === 's') return this.world.stone;
    if (k === 'dt') return this.world.dirt;
    if (k === 'wa') return this.world.water;
    if (k === 'e') return this.st.es;
    return (this.st.mat as Record<string, number>)[k] || 0;
  };

  public nbCost(t: number, L: number) {
    return {
      c: Math.round(NB[t].c * Math.pow(1.23, L - 1)),
      m: Object.entries(NB[t].m).map(([k, v]) => [k, v * L] as [string, number]),
    };
  }

  public nbCan(o: { c: number; m: [string, number][] }): boolean {
    return this.cb.getGems() >= o.c && o.m.every(([k, v]) => this.hv(k) >= v);
  }

  private nbPay(o: { c: number; m: [string, number][] }): void {
    this.cb.addGems(-o.c);
    for (const [k, v] of o.m) {
      if (k === 'w') this.world.wood = Math.max(0, this.world.wood - v);
      else if (k === 's') this.world.stone = Math.max(0, this.world.stone - v);
      else if (k === 'dt') this.world.dirt = Math.max(0, this.world.dirt - v);
      else if (k === 'wa') this.world.water = Math.max(0, this.world.water - v);
      else if (k === 'e') this.st.es = Math.max(0, this.st.es - v);
    }
  }

  public getBuildQueue(): number[] {
    if (!Array.isArray(this.st.buildQueue)) {
      this.st.buildQueue = [];
    }
    return this.st.buildQueue;
  }

  public setBuildGoal(t: number | null): void {
    if (t == null) {
      this.st.buildQueue = [];
      this.st.buildGoal = null;
    } else if (t === 4 || (t >= 35 && t <= 39)) {
      this.st.buildQueue = [t];
      this.st.buildGoal = t;
    }
    this.cb.onUiSync();
  }

  public getBuildingLockInfo(
    _t: number,
    _targetLv: number
  ): { isMax: boolean; locked: boolean; reqSectLv: number | null; sectLv: number } {
    const sectLv = this.getSectLevelBuffs().lv;
    return { isMax: false, locked: false, reqSectLv: null, sectLv };
  }

  public enqueueBuildGoal(t: number): boolean {
    if (t !== 4 && (t < 35 || t > 39)) return false;
    const q = this.getBuildQueue();
    if (q.length >= 10) {
      this.cb.toast('📋 คิวสร้างเต็มแล้ว (สูงสุด 10 หลัง)');
      return false;
    }
    q.push(t);
    this.st.buildGoal = q[0] ?? null;
    this.cb.onUiSync();
    return true;
  }

  public removeBuildQueueAt(idx: number): void {
    const q = this.getBuildQueue();
    if (idx < 0 || idx >= q.length) return;
    q.splice(idx, 1);
    this.st.buildGoal = q[0] ?? null;
    this.cb.onUiSync();
  }

  public clearBuildQueue(): void {
    this.st.buildQueue = [];
    this.st.buildGoal = null;
    this.cb.onUiSync();
  }

  public consumeBuildQueueHead(t?: number): void {
    const q = this.getBuildQueue();
    if (q.length > 0 && (t == null || q[0] === t)) {
      q.shift();
    }
    this.st.buildGoal = q[0] ?? null;
  }

  public onBuildComplete(t?: number): void {
    if (t != null && this.st.buildGoal === t && (!this.st.buildQueue || !this.st.buildQueue.length)) {
      this.st.buildGoal = null;
    }
    this.cb.onUiSync();
  }

  private evalBuildCandidate(t: number, consumeQueueOnPay = false): BuildPlanItem {
    const b = this.world.bl.find((x) => x.t === t && !x.dead);
    const L = b ? b.l + 1 : 1;
    const lock = this.getBuildingLockInfo(t, L);
    const cost = this.nbCost(t, L);
    const ready = !lock.isMax && !lock.locked && this.nbCan(cost);
    const gems = this.cb.getGems();
    let ratioSum = Math.min(1, gems / Math.max(1, cost.c));
    let parts = 1;
    for (const [k, q] of cost.m) {
      ratioSum += Math.min(1, this.hv(k) / Math.max(1, q));
      parts++;
    }
    const readiness = Math.max(0, Math.min(1, ratioSum / parts));
    const head = this.getBuildQueue()[0] ?? this.st.buildGoal ?? null;
    return {
      t,
      L,
      b,
      cost,
      ready,
      pinned: head === t,
      readiness,
      locked: lock.locked,
      isMax: lock.isMax,
      reqSectLv: lock.reqSectLv,
      pay: () => {
        this.nbPay(cost);
        if (consumeQueueOnPay) {
          this.consumeBuildQueueHead(t);
        }
      },
    };
  }

  public getBuildPlan(
    canBuild: boolean,
    includeUnaffordable = false,
    requestedType?: number
  ): BuildPlanItem | null {
    const qHead = this.getBuildQueue()[0] ?? this.st.buildGoal ?? null;
    const targetType = requestedType ?? qHead;
    if (targetType != null && (targetType === 4 || (targetType >= 35 && targetType <= 39))) {
      const cand = this.evalBuildCandidate(targetType, true);
      if (cand.isMax || cand.locked) {
        if (requestedType != null) {
          return includeUnaffordable ? cand : null;
        }
        // If queue head is locked/maxed, fall through to auto-candidates so auto-build never stalls
      } else {
        if (!cand.b && !canBuild) {
          return includeUnaffordable ? cand : null;
        }
        if (cand.ready || includeUnaffordable) return cand;
        return null;
      }
    }

    let best: { item: BuildPlanItem; sc: number } | null = null;
    const nearCap =
      Math.max(this.world.wood, this.world.stone, this.world.dirt, this.world.water) >=
      this.world.capR * 0.85;
    const anyHealing = this.world.vs.some((v) => v.sx && (v.sx.st === 'heal' || v.sx.ko));
    const W: Record<number, number> = { 4: 1.6, 35: 3.2, 36: 2.5, 39: 2.1, 37: 2.0, 38: 1.9 };
    for (const t of [4, 35, 36, 37, 38, 39]) {
      const cand = this.evalBuildCandidate(t, false);
      if (cand.isMax || cand.locked) continue;
      if (!cand.b && !canBuild) continue;
      if (!includeUnaffordable && !cand.ready) continue;
      let sc = W[t] + (cand.b ? 0 : 4.2) - cand.L * 1.15;
      if (t === 4 && nearCap) sc += 2.6;
      if (t === 36 && (this.st.eqInv?.length ?? 0) >= 8) sc += 1.0;
      if (t === 39 && anyHealing) sc += 1.4;
      sc += cand.ready ? 6.0 : cand.readiness * 3.2;
      const missingRare = cand.cost.m.some(([k]) => k === 'e' && this.hv(k) <= 0);
      if (missingRare) sc -= 4.0;
      if (!best || sc > best.sc) {
        best = { item: cand, sc };
      }
    }
    return best ? best.item : null;
  }

  public nbProposal(
    canBuild: boolean,
    requestedType?: number
  ): { t: number; L: number; b?: BuildingEntry; pay: () => void } | null {
    const plan = this.getBuildPlan(canBuild, false, requestedType);
    return plan ? { t: plan.t, L: plan.L, b: plan.b, pay: plan.pay } : null;
  }

  /* ===== Sect Skins ===== */
  public getSkinState(): SectSkinState {
    const s = ensureSectSkinState(this.st);
    setActiveSectSkins(s);
    setActivePortraitSkins(s);
    return s;
  }

  public refreshAllDiscipleVisuals(): void {
    const skins = this.getSkinState();
    setActiveSectSkins(skins);
    setActivePortraitSkins(skins);
    for (const v of this.world.vs) {
      if (!v.wk && v.sx) {
        this.orb(v);
      }
    }
    this.cb.onUiSync();
  }

  private snapshotLineageMaxHps(ln: number): Map<DiscipleData, number> {
    const prev = new Map<DiscipleData, number>();
    for (const v of this.world.vs) {
      if (!v.wk && v.sx && v.sx.ln === ln) {
        prev.set(v.sx, this.maxHpOf(v.sx));
      }
    }
    return prev;
  }

  private syncLineageStatsAfterSkinChange(ln: number, prevMaxHps: Map<DiscipleData, number>): void {
    const skins = this.getSkinState();
    for (const v of this.world.vs) {
      const d = v.sx;
      if (v.wk || !d || d.ln !== ln) continue;
      const prevMax = Math.max(1, prevMaxHps.get(d) ?? this.maxHpOf(d));
      const newMax = Math.max(1, this.maxHpOf(d));
      if (!d.ko) {
        const ratio = Math.max(0, Math.min(1, d.hp / prevMax));
        d.hp = Math.min(newMax, Math.max(1, Math.round(ratio * newMax)));
      } else {
        d.hp = Math.min(newMax, d.hp);
      }
    }

    if (this.towerRun.party.length > 0) {
      for (const p of this.towerRun.party) {
        if (p.ln !== ln) continue;
        const d = this.world.vs[p.vsIdx]?.sx;
        if (!d) continue;
        const eff = this.getEffectiveStats(d, skins);
        const prevMax = Math.max(1, p.maxHp);
        const newMax = Math.max(20, eff[0]);
        if (!p.ko) {
          const ratio = Math.max(0, Math.min(1, p.hp / prevMax));
          p.hp = Math.min(newMax, Math.max(1, Math.round(ratio * newMax)));
        }
        p.maxHp = newMax;
        p.atk = this.getCombatAtkStat(d, eff);
        p.skillPower = this.getSkillPowerStat(d, eff);
        p.def = eff[2];
        p.spd = eff[3];
        p.qi = eff[4];
        p.cp = this.cp(d);
      }
    }
  }

  public setEquippedCharSkin(ln: number, skinId: string): boolean {
    if (ln < 0 || ln >= TOTAL_LINEAGE_COUNT) return false;
    const s = this.getSkinState();
    const def = getCharSkinDef(skinId);
    if (!def || !s.unlockedCharSkins.includes(skinId)) {
      this.cb.toast('❌ ยังไม่ได้ปลดล็อกสกินชุดนี้');
      return false;
    }
    const prevMaxHps = this.snapshotLineageMaxHps(ln);
    s.equippedCharSkinByLineage[ln] = skinId;
    setActiveSectSkins(s);
    this.syncLineageStatsAfterSkinChange(ln, prevMaxHps);
    this.refreshAllDiscipleVisuals();
    this.cb.sfx('shield', undefined, undefined, { vol: 0.45, pitch: 1.25 });
    const bonStr = def.rarity > 0 ? ` (${formatSkinBonusSummary('char', def.rarity, def)})` : '';
    this.cb.toast(`👘 เปลี่ยนชุดของ${LN[ln].n}: ${def.icon} ${def.name}${bonStr}`);
    return true;
  }

  public getEnhanceState(): SectEnhanceState {
    if (!this.st.enhance) {
      this.st.enhance = ensureSectEnhanceState(undefined);
    }
    return this.st.enhance;
  }

  public getEnhanceLuckTokens(): number {
    return this.getEnhanceState().luckTokens;
  }

  public addEnhanceLuckTokens(delta: number): number {
    const enh = this.getEnhanceState();
    const next = Math.max(0, Math.floor((enh.luckTokens || 0) + Math.round(delta)));
    enh.luckTokens = next;
    return next;
  }

  public enhanceSectGear(
    target: EnhanceTarget,
    requestedLuckTokens = 0,
    opts?: { silentFeedback?: boolean }
  ): EnhanceAttemptResult {
    const enh = this.getEnhanceState();
    const prevLv = getEnhanceLevel(enh, target);
    const prevStars = getEnhanceStars(enh, target);
    const label = target === 'weapon' ? 'อาวุธ' : 'ชุดเกราะ';

    if (isEnhanceAtMax(prevLv, prevStars)) {
      this.cb.toast(`✨ ตีบวก${label}ทั้งสำนักถึงระดับสูงสุด ${ENHANCE_MAX_STARS}★ +${ENHANCE_STEP_MAX} แล้ว`);
      return {
        ok: false,
        reason: 'max',
        target,
        success: false,
        prevLv,
        newLv: prevLv,
        prevStars,
        newStars: prevStars,
        costCoins: 0,
        usedTokens: 0,
        totalRatePct: 0,
        rolledPct: 0,
      };
    }

    if (canAscendEnhanceStar(prevLv, prevStars)) {
      this.cb.toast(
        `⭐ ${label}ครบ +${ENHANCE_STEP_MAX} แล้ว! กดอัพเกรดดาวขึ้น ${prevStars + 1}★ เพื่อเริ่มตีบวก +1 ใหม่`
      );
      return {
        ok: false,
        reason: 'need_ascend',
        target,
        success: false,
        prevLv,
        newLv: prevLv,
        prevStars,
        newStars: prevStars,
        costCoins: 0,
        usedTokens: 0,
        totalRatePct: 0,
        rolledPct: 0,
      };
    }

    const costCoins = getEnhanceCost(target, prevLv, prevStars);
    if (this.cb.getGems() < costCoins) {
      this.cb.toast(`🪙 เหรียญสำนักไม่พอ (ต้องใช้ ${costCoins.toLocaleString('en')} 🪙)`);
      return {
        ok: false,
        reason: 'coins',
        target,
        success: false,
        prevLv,
        newLv: prevLv,
        prevStars,
        newStars: prevStars,
        costCoins,
        usedTokens: 0,
        totalRatePct: 0,
        rolledPct: 0,
      };
    }

    const oldMaxHp = new Map<VillagerEntity, number>();
    if (target === 'armor') {
      for (const v of this.world.vs) {
        if (!v.wk && v.sx) {
          oldMaxHp.set(v, this.maxHpOf(v.sx));
        }
      }
    }

    const rates = computeEnhanceSuccessRates({
      currentLv: prevLv,
      currentStars: prevStars,
      smithyBuildingLv: this.BL(38),
      requestedTokens: requestedLuckTokens,
      ownedTokens: enh.luckTokens,
    });

    this.cb.addGems(-costCoins);
    enh.luckTokens = Math.max(0, enh.luckTokens - rates.usedTokens);
    enh.attempts = (enh.attempts || 0) + 1;
    enh.totalCoinsSpent = (enh.totalCoinsSpent || 0) + costCoins;

    const rolledPct = Math.random() * 100;
    const success = rolledPct < rates.totalRate;
    let newLv = prevLv;

    if (success) {
      newLv = prevLv + 1;
      if (target === 'weapon') enh.weaponLv = newLv;
      else enh.armorLv = newLv;
      enh.successes = (enh.successes || 0) + 1;

      if (target === 'armor') {
        for (const [v, prevMhp] of oldMaxHp.entries()) {
          if (!v.sx) continue;
          const nextMhp = this.maxHpOf(v.sx);
          if (!v.sx.ko && v.sx.st !== 'heal') {
            v.sx.hp = Math.min(nextMhp, v.sx.hp + Math.max(0, nextMhp - prevMhp));
          }
        }
      }

      if (!opts?.silentFeedback) {
        this.cb.sfx(newLv >= ENHANCE_STEP_MAX ? 'awaken' : 'forge');
        const starBadge = prevStars > 0 ? `${prevStars}★ ` : '';
        this.cb.toast(`🔨 ตีบวก${label}สำเร็จ! ศิษย์ทุกคนได้รับโบนัส ${starBadge}+${newLv}`);
      }
    } else {
      if (!opts?.silentFeedback) {
        this.cb.sfx('guard_break');
        const starBadge = prevStars > 0 ? `${prevStars}★ ` : '';
        this.cb.toast(`💨 ตีบวก${label}ล้มเหลว (ระดับยังคงที่ ${starBadge}+${prevLv})`);
      }
    }

    this.cb.onUiSync();
    return {
      ok: true,
      target,
      success,
      prevLv,
      newLv,
      prevStars,
      newStars: prevStars,
      costCoins,
      usedTokens: rates.usedTokens,
      totalRatePct: rates.totalRate,
      rolledPct,
    };
  }

  public ascendSectGear(
    target: EnhanceTarget,
    opts?: { silentFeedback?: boolean }
  ): EnhanceAttemptResult {
    const enh = this.getEnhanceState();
    const prevLv = getEnhanceLevel(enh, target);
    const prevStars = getEnhanceStars(enh, target);
    const label = target === 'weapon' ? 'อาวุธ' : 'ชุดเกราะ';

    if (!canAscendEnhanceStar(prevLv, prevStars)) {
      const atMax = isEnhanceAtMax(prevLv, prevStars);
      if (atMax) {
        this.cb.toast(`✨ ${label}ทั้งสำนักถึงขีดสุด ${ENHANCE_MAX_STARS}★ +${ENHANCE_STEP_MAX} แล้ว`);
      } else {
        this.cb.toast(`🔨 ต้องตีบวก${label}ให้ครบ +${ENHANCE_STEP_MAX} ก่อน จึงจะอัพเกรดดาวได้`);
      }
      return {
        ok: false,
        reason: atMax ? 'max' : 'need_ascend',
        target,
        success: false,
        prevLv,
        newLv: prevLv,
        prevStars,
        newStars: prevStars,
        costCoins: 0,
        usedTokens: 0,
        totalRatePct: 0,
        rolledPct: 0,
      };
    }

    const { stones, coins } = getAscendStarCost(target, prevStars);
    if ((enh.starStones || 0) < stones) {
      this.cb.toast(`🌟 ศิลาดาราไม่พอ (ต้องการ ${stones} 🌟 · หาได้จากการเลื่อนเลเวลสำนัก)`);
      return {
        ok: false,
        reason: 'stones',
        target,
        success: false,
        prevLv,
        newLv: prevLv,
        prevStars,
        newStars: prevStars,
        costCoins: coins,
        usedStones: 0,
        usedTokens: 0,
        totalRatePct: 100,
        rolledPct: 0,
      };
    }
    if (this.cb.getGems() < coins) {
      this.cb.toast(`🪙 เหรียญสำนักไม่พอ (ต้องใช้ ${coins.toLocaleString('en')} 🪙)`);
      return {
        ok: false,
        reason: 'coins',
        target,
        success: false,
        prevLv,
        newLv: prevLv,
        prevStars,
        newStars: prevStars,
        costCoins: coins,
        usedStones: 0,
        usedTokens: 0,
        totalRatePct: 100,
        rolledPct: 0,
      };
    }

    const oldMaxHp = new Map<VillagerEntity, number>();
    if (target === 'armor') {
      for (const v of this.world.vs) {
        if (!v.wk && v.sx) {
          oldMaxHp.set(v, this.maxHpOf(v.sx));
        }
      }
    }

    this.cb.addGems(-coins);
    enh.starStones = Math.max(0, (enh.starStones || 0) - stones);
    enh.attempts = (enh.attempts || 0) + 1;
    enh.successes = (enh.successes || 0) + 1;
    enh.totalCoinsSpent = (enh.totalCoinsSpent || 0) + coins;

    const newStars = prevStars + 1;
    const newLv = 1;
    if (target === 'weapon') {
      enh.weaponStars = newStars;
      enh.weaponLv = newLv;
    } else {
      enh.armorStars = newStars;
      enh.armorLv = newLv;
    }

    if (target === 'armor') {
      for (const [v, prevMhp] of oldMaxHp.entries()) {
        if (!v.sx) continue;
        const nextMhp = this.maxHpOf(v.sx);
        if (!v.sx.ko && v.sx.st !== 'heal') {
          v.sx.hp = Math.min(nextMhp, v.sx.hp + Math.max(0, nextMhp - prevMhp));
        }
      }
    }

    if (!opts?.silentFeedback) {
      this.cb.sfx('awaken');
      this.cb.toast(`🌟 อัพเกรด${label}ขึ้นระดับ ${newStars}★ สำเร็จ! เริ่มตีบวกใหม่ที่ +1`);
    }
    this.cb.onUiSync();

    return {
      ok: true,
      target,
      success: true,
      isAscend: true,
      prevLv,
      newLv,
      prevStars,
      newStars,
      costCoins: coins,
      usedStones: stones,
      usedTokens: 0,
      totalRatePct: 100,
      rolledPct: 0,
    };
  }

  private getGearVaultCtx(): GearVaultContext {
    return {
      inv: (this.st.eqInv ||= []),
      disciples: this.el_(),
      sectPower: 1 + this.world.stage + (this.st.wt || 0) * 2 + Math.floor(this.BL(38) / 3),
      maxHpOf: (d) => this.maxHpOf(d),
      getGearSellCoins: (it) => this.getGearSellCoins(it),
      addGems: (delta) => this.cb.addGems(delta),
      refreshOrb: (v) => this.orb(v),
      getEntityId: (v) => this.eid(v),
      isSectView: () => this.v === 1,
      pop: (x, z, msg) => this.cb.pop(x, z, msg),
      toast: (msg) => this.cb.toast(msg),
      sfx: (key) => this.cb.sfx(key),
      onUiSync: () => this.cb.onUiSync(),
    };
  }

  public migrateLegacyEqInv(): void {
    migrateGearVaultHelper(this.getGearVaultCtx());
  }

  public autoLootAndEquipGear(
    item: GearItem,
    preferredV?: VillagerEntity | null,
    opts?: { silent?: boolean; depth?: number }
  ): { equippedOn: VillagerEntity | null; equippedName?: string; upgraded: boolean; soldCoins: number } {
    return autoLootAndEquipGearHelper(this.getGearVaultCtx(), item, preferredV, opts);
  }

  public getForgeState(): ForgeAltarState {
    if (!this.st.forge) {
      this.st.forge = {
        pity: 0,
        mold: 'all',
        lineageFocus: null,
      };
    }
    return this.st.forge;
  }

  public setForgeMold(mold: ForgeMold): void {
    this.getForgeState().mold = mold;
    this.cb.onUiSync();
  }

  public setForgeLineage(ln: number | null): void {
    const f = this.getForgeState();
    f.lineageFocus = ln != null && ln >= 0 && ln < TOTAL_LINEAGE_COUNT ? ln : null;
    this.cb.onUiSync();
  }

  public equipItemWithAwaken(v: VillagerEntity, itemId: string, silent = false): EquipAwakenResult {
    return equipVaultItemWithAwakenHelper(this.getGearVaultCtx(), v, itemId, silent);
  }

  public equipItem(v: VillagerEntity, itemId: string): boolean {
    return this.equipItemWithAwaken(v, itemId, false).ok;
  }

  public unequipItem(v: VillagerEntity, slot: GearSlot): boolean {
    return unequipSlotToVaultHelper(this.getGearVaultCtx(), v, slot);
  }

  public autoAwakenAndEquipAll(
    targetV?: VillagerEntity,
    silent = false
  ): { awakened: number; equipped: number; people: number } {
    return autoAwakenAndEquipAllFromVaultHelper(this.getGearVaultCtx(), targetV, silent);
  }

  public getWeakerPullItemIds(itemIds: string[]): string[] {
    return getWeakerPullItemIdsHelper(this.getGearVaultCtx(), itemIds);
  }

  public salvageItemsByIds(itemIds: string[]): { count: number; total: number } {
    return salvageVaultItemsByIdsHelper(this.getGearVaultCtx(), itemIds);
  }

  public autoEquipDisciple(v: VillagerEntity, silent = false): number {
    return autoEquipDiscipleFromVaultHelper(this.getGearVaultCtx(), v, silent);
  }

  public salvageItem(itemId: string): number {
    return salvageVaultItemHelper(this.getGearVaultCtx(), itemId);
  }

  public salvageLowRarity(maxRarity: 0 | 1 = 0): number {
    return salvageVaultLowRarityHelper(this.getGearVaultCtx(), maxRarity);
  }

  public getWeakerVaultItemIds(slot?: GearSlot): string[] {
    return getWeakerVaultItemIdsHelper(this.getGearVaultCtx(), slot);
  }

  public salvageWeakerVault(slot?: GearSlot): { count: number; total: number } {
    return salvageWeakerVaultHelper(this.getGearVaultCtx(), slot);
  }

  /* ===== Monster Island & Bosses ===== */
  public getMaxDiscipleLv(): number {
    let maxLv = 1;
    for (const v of this.world.vs) {
      if (v.sx && v.sx.lv > maxLv) maxLv = v.sx.lv;
    }
    for (const d of this.st.dis || []) {
      if (d && d.lv > maxLv) maxLv = d.lv;
    }
    return maxLv;
  }

  private computeExpectedUnlocks(): number {
    const maxLv = this.getMaxDiscipleLv();
    let un = 1;
    while ((this.st.k[un - 1] || 0) > 0 && maxLv >= zoneUnlockLv(un)) {
      un++;
    }
    return un;
  }

  private ensureFrontierZones(): void {
    const targetZones = Math.max(4, this.st.un + 2);
    while (this.IS.length < targetZones) this.addIsland();
  }

  public syncZoneUnlocks(notify = true): void {
    const maxLv = this.getMaxDiscipleLv();
    while ((this.st.k[this.st.un - 1] || 0) > 0 && maxLv >= zoneUnlockLv(this.st.un)) {
      const newIdx = this.st.un;
      this.st.un++;
      this.ensureFrontierZones();
      const z = this.IS[newIdx];
      if (notify && z && this.cb.getRun()) {
        if (this.v === 1) {
          this.world.fx.wave(z.p[0], z.p[2], z.c, 7.2, z.p[1] + 0.16);
        }
        this.cb.sfx('unlock');
        this.cb.toast(`🌫️ หมอกบน ${z.n} สลายแล้ว! เปิดด่านอสูรขั้นที่ ${newIdx + 1}`);
        this.cb.tk(`🌫️ เปิดด่านอสูรใหม่: ${z.n} (${z.lr})`, newIdx);
      }
    }
    this.ensureFrontierZones();
  }

  private addIsland(): void {
    const i = this.IS.length;
    const x = Math.min(i, 3);
    const n = Math.max(0, i - 3);
    const o: IslandZone = {
      lr: zoneLvRange(i),
      n: zoneTitle(i),
      p: ZP(i),
      req: Math.round([40, 150, 400, 900][x] * Math.pow(2.2, n)),
      hp: 26000 * Math.pow(2.42, i),
      atk: 175 * Math.pow(2.05, i),
      mhp: 3400 * Math.pow(2.3, i),
      matk: 62 * Math.pow(2.02, i),
      gv: [3.5, 7, 13, 24][x] * Math.pow(1.5, n) * this.WTF(),
      ess: [2, 5, 12, 30][x] * Math.pow(1.85, n) * this.WTF(),
      co: [24, 52, 105, 210][x] * Math.pow(1.65, n) * this.WTF(),
      u: [0, 5, 20, 60][x] * Math.pow(2, n),
      c: ZCOLS[i % ZCOLS.length],
    };
    this.IS.push(o);
    this.mgHandle.ensureZone(i, o.p, i > 0 ? this.IS[i - 1].p : null, o.c);
    if (this.st.m[i] == null) this.st.m[i] = Math.pow(1.85, this.st.wt || 0);
    if (this.st.k[i] == null) this.st.k[i] = 0;

    const sv = this.st.bh && this.st.bh[i] && this.st.bh[i][0];
    const full = o.hp * this.st.m[i];
    this.bossHP.push([{ hp: sv != null ? Math.min(sv, full) : full, rs: sv != null && sv <= 0 ? getBossRespawnSec(i) : 0 }]);

    const b = buildBossMesh(i, o.c);
    const bossFadeMats = this.prepareEternalEnemyMaterials(b);
    b.position.set(o.p[0], o.p[1], o.p[2]);
    const bossInitVis = i < this.st.un && this.bossHP[i][0].hp > 0;
    b.userData = {
      i,
      k: 0,
      anim: b.userData.anim,
      wasVis: bossInitVis,
      slainT: 0,
      slainDur: 0.68,
      spawnT: 0,
      spawnDur: 0.52,
      baseYaw: 0,
      curBodyYaw: 0,
      isUlt: false,
      ultCycle: 0,
      atkPattern: 'sweep',
      leapCd: 0,
      px: o.p[0],
      pz: o.p[2],
      fadeMats: bossFadeMats,
      fadeDirty: false,
    };
    b.visible = bossInitVis;
    this.scene.add(b);
    this.bms.push(b);

    this.MN.push(
      Array.from({ length: 6 }, (_, k) => {
        const grade = rollRaidMinionGrade(k, true);
        const meta = getRaidMinionTierMeta(grade, k);
        const mh = Math.max(100, Math.round(o.mhp * meta.hpMul));
        return { hp: mh * this.st.m[i], mh, rs: 0, k, grade };
      })
    );
    for (let k = 0; k < 6; k++) {
      const el = (k & 1) !== 0;
      const m = buildMonsterMesh(i, o.c, el);
      const mobFadeMats = this.prepareEternalEnemyMaterials(m);
      const a0 = (k / 6) * Math.PI * 2;
      const r = 2.15 + (k & 1) * 0.65;
      const px = o.p[0] + Math.cos(a0) * r;
      const pz = o.p[2] + Math.sin(a0) * r;
      m.position.set(px, o.p[1], pz);
      m.userData = { i, k, a0, r, px, pz, fadeMats: mobFadeMats, fadeDirty: false, spawnDur: 0.52, slainDur: el ? 0.56 : 0.48 };
      m.visible = false;
      this.scene.add(m);
      this.mnm.push(m);
    }
  }

  public aura(): void {
    const wt = this.st.wt || 0;
    if (!wt) return;
    const c = AUC[Math.min(wt, 6)];
    const em = new THREE.Color(c).multiplyScalar(0.45).getHex();
    for (const m of this.mnm) {
      const b = m.children[0] as THREE.Mesh | undefined;
      if (b && b.material) {
        const mat = b.material as THREE.MeshStandardMaterial;
        mat.emissive.setHex(em);
        if (mat.userData) mat.userData.baseEmHex = em;
      }
    }
    for (const m of this.bms) {
      const b = m.children[0] as THREE.Mesh | undefined;
      if (b && b.material) {
        const mat = b.material as THREE.MeshStandardMaterial;
        mat.emissive.setHex(em);
        if (mat.userData) mat.userData.baseEmHex = em;
      }
    }
    if (this.MG.au) {
      this.MG.remove(this.MG.au);
      this.MG.au = undefined;
    }
  }

  public tierUp(): void {
    this.st.wt = (this.st.wt || 0) + 1;
    for (let i = 0; i < this.IS.length; i++) {
      this.st.m[i] *= 1.85;
      this.IS[i].gv *= 2;
      this.IS[i].ess *= 2;
      this.IS[i].co *= 2;
      this.bossHP[i].forEach((b) => {
        b.hp = this.IS[i].hp * this.st.m[i];
        b.rs = 0;
      });
      this.MN[i].forEach((m) => {
        m.hp = m.mh * this.st.m[i];
        m.rs = 0;
      });
    }
    this.aura();
    this.cb.onShake(0.8);
    if (this.v === 1) {
      this.world.fx.wave(MC[0], MC[2], AUC[Math.min(this.st.wt, 6)], 18);
    }
    this.cb.sfx('unlock');
    this.cb.toast(`🌐 จุติโลกอสูร +${this.st.wt}! มอนสเตอร์แกร่ง ×2.5 · ดรอปแพง ×2 · ออร่าเปลี่ยนสี`);
  }

  public expand(auto = false): void {
    const c = COST[this.world.stage];
    if (!c) {
      if (!auto) this.cb.toast('เกาะใหญ่สุดแล้ว');
      return;
    }
    const reqSectLv = getIslandExpandReqSectLv(this.world.stage);
    const curSectLv = this.getSectLevelState().lv;
    if (reqSectLv !== null && curSectLv < reqSectLv) {
      if (!auto) {
        this.cb.toast(
          `🔒 ขยายเกาะขั้น ${this.world.stage + 2}/5 ต้องมีเลเวลสำนัก Lv.${reqSectLv} (ตอนนี้ Lv.${curSectLv})`
        );
      }
      return;
    }
    const needEs = getIslandExpandEssenceCost(this.world.stage);
    if (!this.cb.getRun()) return;
    if (
      this.world.wood < c[0] ||
      this.world.stone < c[1] ||
      this.world.dirt < c[2] ||
      this.world.water < c[3] ||
      this.cb.getGems() < c[4] ||
      this.st.es < needEs
    ) {
      if (!auto) {
        this.cb.toast(`ขยายเกาะต้องใช้ 🪵${c[0]} 🪨${c[1]} 🟤${c[2]} 💧${c[3]} 🪙${c[4]} 🔮${needEs}`);
      }
      return;
    }
    if (this.cb.onExpandFromSect(c, false)) {
      this.st.es -= needEs;
      const sl = this.getSectLevelState();
      sl.counters.expanded = (sl.counters.expanded || 0) + 1;
    }
  }

  public getIslandExpandGoal(): {
    stage: number;
    nextStage: number;
    title: string;
    cost: [number, number, number, number, number];
    needEs: number;
    haveEs: number;
    ready: boolean;
    needsStorage: boolean;
    readiness: number;
    deficits: Record<number, number>;
    pay: () => void;
    finish: () => void;
  } | null {
    const stage = this.world.stage;
    const c = COST[stage];
    if (!c) return null;
    const reqSectLv = getIslandExpandReqSectLv(stage);
    const curSectLv = this.getSectLevelState().lv;
    if (reqSectLv !== null && curSectLv < reqSectLv) return null;

    const needEs = getIslandExpandEssenceCost(stage);
    const haveEs = this.st.es;
    const maxMatCost = Math.max(c[0], c[1], c[2], c[3]);
    const needsStorage = this.world.capR < maxMatCost;
    const gems = this.cb.getGems();
    const deficits: Record<number, number> = {};
    if (this.world.wood < c[0]) deficits[0] = c[0] - this.world.wood;
    if (this.world.stone < c[1]) deficits[1] = c[1] - this.world.stone;
    if (this.world.dirt < c[2]) deficits[3] = c[2] - this.world.dirt;
    if (this.world.water < c[3]) deficits[4] = c[3] - this.world.water;

    const ratios = [
      c[0] > 0 ? Math.min(1, this.world.wood / c[0]) : 1,
      c[1] > 0 ? Math.min(1, this.world.stone / c[1]) : 1,
      c[2] > 0 ? Math.min(1, this.world.dirt / c[2]) : 1,
      c[3] > 0 ? Math.min(1, this.world.water / c[3]) : 1,
      c[4] > 0 ? Math.min(1, gems / c[4]) : 1,
      needEs > 0 ? Math.min(1, haveEs / needEs) : 1,
    ];
    const readiness = ratios.reduce((s, r) => s + r, 0) / ratios.length;
    const ready =
      !needsStorage &&
      this.world.wood >= c[0] &&
      this.world.stone >= c[1] &&
      this.world.dirt >= c[2] &&
      this.world.water >= c[3] &&
      gems >= c[4] &&
      haveEs >= needEs;
    const nextStage = stage + 1;
    const title = `เกาะลอยฟ้า ขั้น ${nextStage + 1}/5`;

    return {
      stage,
      nextStage,
      title,
      cost: c,
      needEs,
      haveEs,
      ready,
      needsStorage,
      readiness,
      deficits,
      pay: () => {
        if (this.world.stage !== stage) return;
        this.world.wood = Math.max(0, this.world.wood - c[0]);
        this.world.stone = Math.max(0, this.world.stone - c[1]);
        this.world.dirt = Math.max(0, this.world.dirt - c[2]);
        this.world.water = Math.max(0, this.world.water - c[3]);
        this.cb.addGems(-c[4]);
        this.st.es = Math.max(0, this.st.es - needEs);
      },
      finish: () => {
        if (this.world.stage !== stage) return;
        if (this.cb.onExpandFromSect(c, true)) {
          const sl = this.getSectLevelState();
          sl.counters.expanded = (sl.counters.expanded || 0) + 1;
        }
      },
    };
  }

  public getGatherPriority(): { deficits: Record<number, number> } | null {
    const expGoal = this.getIslandExpandGoal();
    if (expGoal) {
      if (expGoal.needsStorage) {
        const sp = this.getBuildPlan(true, true, 4);
        if (sp) {
          const deficits: Record<number, number> = {};
          for (const [k, need] of sp.cost.m) {
            const hv = this.hv(k);
            if (hv < need) {
              const nt = k === 'w' ? 0 : k === 's' ? 1 : k === 'd' ? 3 : k === 'a' ? 4 : -1;
              if (nt >= 0) deficits[nt] = need - hv;
            }
          }
          if (Object.keys(deficits).length) return { deficits };
        }
      }
      if (Object.keys(expGoal.deficits).length) {
        return { deficits: expGoal.deficits };
      }
    }

    const ind = this.ensureIndustryState();
    if (ind.manualQueue.length > 0) {
      const rec = PROCESSING_RECIPE_MAP[ind.manualQueue[0]];
      if (rec) {
        const deficits: Record<number, number> = {};
        const nodeMap: Record<RawResourceKey, number> = {
          wood: 0,
          stone: 1,
          dirt: 3,
          water: 4,
          food: 2,
        };
        for (const [rk, amt] of Object.entries(rec.inputs) as [RawResourceKey, number][]) {
          const have = this.getRawStock(rk);
          if (have < amt) {
            const nt = nodeMap[rk];
            deficits[nt] = (deficits[nt] || 0) + (amt - have);
          }
        }
        if (Object.keys(deficits).length) return { deficits };
      }
    }
    return null;
  }

  private eqVisKey(d: DiscipleData): string {
    const slotKey = (it?: GearItem | null) =>
      it ? `${it.rarity}:${it.fxColor ?? ''}:${it.style ?? ''}` : '-';
    return GEAR_SLOTS.map((sl) => slotKey(d.eq?.[sl])).join('|');
  }

  private toSlotVisual(it?: GearItem | null): EquippedSlotVisual | undefined {
    return it ? { rarity: it.rarity, fxColor: it.fxColor } : undefined;
  }

  private weaponFxHex(it?: GearItem | null): number | undefined {
    return it?.fxColor;
  }

  private mkAv(v: VillagerEntity): AvatarRig {
    const d = v.sx!;
    const t0 = Math.min(4, d.t);
    const skins = this.getSkinState();
    const charSkin = d.ln >= 0 ? getActiveCharSkin(skins, d.ln) : undefined;
    const wStyle = d.eq?.weapon?.style;
    const wFxColor = this.weaponFxHex(d.eq?.weapon);
    const wPlus = d.eq?.weapon?.rarity ?? 0;
    const look = ensureDiscipleLook(d, Math.max(0, this.world.vs.indexOf(v)));
    const skinKey = `${charSkin?.id ?? ''}:${wStyle ?? ''}:${wFxColor ?? ''}:${discipleLookKey(look)}`;
    const f: AvatarRig = {
      g: d.g ?? (this.world.vs.indexOf(v) % 2),
      w: t0,
      a: t0,
      ln: d.ln,
      look,
      charSkinId: charSkin?.id,
      skinKey,
      wStyle,
      wFxColor,
      plus: wPlus,
      eqHelm: this.toSlotVisual(d.eq?.helm),
      eqArmor: this.toSlotVisual(d.eq?.armor),
      eqBoots: this.toSlotVisual(d.eq?.boots),
      eqBracelet: this.toSlotVisual(d.eq?.bracelet),
      eqVis: this.eqVisKey(d),
      grp: new THREE.Group(),
      leg: [],
      arm: [],
      hp: 1,
    };
    this.scene.add(f.grp);
    f.grp.scale.setScalar(0.37);
    dressAvatar(f);
    v.m.traverse((o) => o.layers.set(1));
    return f;
  }

  public ensureAvatar(v: VillagerEntity): AvatarRig {
    this.orb(v);
    return v.av2!;
  }

  public detachFromOtherActivity(vsIdx: number): void {
    const v = this.world.vs[vsIdx];
    const d = v?.sx;
    if (!v || !d) return;
    if (d.st === 'tower') {
      const pIdx = this.towerRun.party.findIndex((m) => m.vsIdx === vsIdx);
      const member = pIdx >= 0 ? this.towerRun.party[pIdx] : null;
      if (pIdx >= 0) this.towerRun.party.splice(pIdx, 1);
      const pvIdx = this.towerArenaParties.findIndex((p) => p.vsIdx === vsIdx);
      if (pvIdx >= 0) this.towerArenaParties.splice(pvIdx, 1);
      for (let ei = this.towerRun.enemies.length - 1; ei >= 0; ei--) {
        const en = this.towerRun.enemies[ei];
        if (en.duelVsIdx === vsIdx || (member?.duelEnemyId && en.id === member.duelEnemyId)) {
          const evMatch = this.towerArenaEnemies.find((x) => x.id === en.id && !x.despawnMode);
          if (evMatch) {
            evMatch.despawnMode = 'vanish';
            evMatch.despawnT = 0;
            evMatch.despawnDur = 0.4;
            evMatch.vanishFxFired = false;
          }
          this.towerRun.enemies.splice(ei, 1);
        }
      }
      if (this.towerRun.party.length === 0 && this.towerRun.phase === 'fighting') {
        this.towerRun.phase = 'idle';
      }
      this.resetDiscipleRigAfterTower(v);
    }
    this.world.abortDiscipleWork(v);
    this.clearManualSectWork(v.av2);
    this.disposeKr(v);
    v.raidWarp = null;
    v.retWarp = null;
    v.riftExit = null;
    v.towerJumpIn = null;
    v.towerJumpRet = null;
    v.towerOnSect = false;
    v.towerWalk = null;
    v.atkMove = null;
    v.tr = null;
    v.zt = null;
    v.zp = null;
    v.guardT = 0;
    d.rt = null;
    d.bf = null;
    d.isl = -1;
    d.out = 0;
    v.hold = 0;
    v.m.visible = false;
    this.world.fx.cancelUltimateAura(`u:${vsIdx}`);
    this.world.fx.cancelGuardBarrier(`g:${vsIdx}`);
  }

  public returnDiscipleToSectHome(vsIdx: number): void {
    const v = this.world.vs[vsIdx];
    const d = v?.sx;
    if (!v || !d) return;
    const mhp = Math.max(1, this.maxHpOf(d));
    if (d.hp <= 0) d.hp = Math.max(1, Math.round(mhp * 0.25));
    d.st = d.hp < mhp * 0.35 ? 'heal' : 'home';
    d.out = 0;
    d.isl = -1;
    d.rt = null;
    d.bf = null;
    d.ko = 0;
    const spot =
      this.world.nearestWalkable(this.world.FX, this.world.FZ + 1.8, 0.16) || this.world.spot();
    v.m.position.set(spot.x, 0, spot.z);
    v.tx = spot.x;
    v.tz = spot.z;
    v.vx = 0;
    v.vz = 0;
    v.hold = 0;
    v.m.visible = true;
    if (v.av2) {
      v.av2.grp.position.set(spot.x, 0, spot.z);
      v.av2.grp.scale.setScalar(0.37);
      v.av2.grp.visible = false;
      if (v.av2.lod) v.av2.lod.visible = false;
    }
    const mc = this.world.manualControl;
    if (mc.active && mc.vsIdx === vsIdx) {
      mc.worldY = 0;
      mc.lastSafeX = spot.x;
      mc.lastSafeY = 0;
      mc.lastSafeZ = spot.z;
      mc.lastSafeSt = 'home';
      mc.lastSafeIsl = -1;
    }
  }

  public returnAbyssDiscipleToHeal(vsIdx: number): void {
    const v = this.world.vs[vsIdx];
    const d = v?.sx;
    if (!v || !d) return;

    const mc = this.world.manualControl;
    if (mc.active && mc.vsIdx === vsIdx) {
      mc.crossLeap = null;
      mc.warpCast = null;
      mc.dashT = 0;
      mc.jumpT = 0;
      mc.jumpY = 0;
      mc.jumpVy = 0;
      mc.reqAtkT = 0;
      mc.reqSkillT = 0;
      mc.reqGuardT = 0;
    }

    this.world.fx.cancelUltimateAura(`u:${vsIdx}`);
    this.world.fx.cancelGuardBarrier(`g:${vsIdx}`);
    this.disposeKr(v);
    v.raidWarp = null;
    v.retWarp = null;
    v.towerJumpIn = null;
    v.towerJumpRet = null;
    v.towerOnSect = false;
    v.towerWalk = null;
    v.atkMove = null;
    v.guardT = 0;
    if (v.av2) {
      v.av2.swt = 0;
      v.av2.cd = 0;
      v.av2.guardT = 0;
      v.av2.chargeHold = false;
      v.av2.pendingCharge = false;
      v.av2.chargeSeq = null;
      v.av2.sectCombatHoldT = 0;
    }
    d.hp = 0;
    this.spawnSectRiftReturn(v, 'heal');
    if (mc.active && mc.vsIdx === vsIdx) {
      mc.worldY = 0;
      mc.lastSafeX = v.m.position.x;
      mc.lastSafeY = 0;
      mc.lastSafeZ = v.m.position.z;
      mc.lastSafeSt = 'home';
      mc.lastSafeIsl = -1;
    }
    this.cb.onUiSync();
  }

  public orb(v: VillagerEntity): void {
    const d = v.sx!;
    const h = v.av2 || (v.av2 = this.mkAv(v));
    const t0 = Math.min(4, d.t);
    const skins = this.getSkinState();
    const charSkin = d.ln >= 0 ? getActiveCharSkin(skins, d.ln) : undefined;
    const wPlus = d.eq?.weapon?.rarity ?? 0;
    const wStyle = d.eq?.weapon?.style;
    const wFxColor = this.weaponFxHex(d.eq?.weapon);
    const look = ensureDiscipleLook(d, Math.max(0, this.world.vs.indexOf(v)));
    const skinKey = `${charSkin?.id ?? ''}:${wStyle ?? ''}:${wFxColor ?? ''}:${discipleLookKey(look)}`;
    const gender = (d.g ?? (this.world.vs.indexOf(v) % 2)) ? 1 : 0;
    const eqVis = this.eqVisKey(d);
    if (
      h.g !== gender ||
      h.w !== t0 ||
      h.a !== t0 ||
      h.ln !== d.ln ||
      h.plus !== wPlus ||
      h.wStyle !== wStyle ||
      h.eqVis !== eqVis ||
      h.skinKey !== skinKey
    ) {
      if (h.wStyle !== wStyle || h.ln !== d.ln) {
        h.chg = 0;
        h.pendingCharge = false;
        h.chargeSeq = null;
        h.chargeStepIdx = 0;
        h.chargeHold = false;
        h.chargeT = 0;
        h.chargeDur = 0;
        h.chargeFxCd = 0;
      }
      h.g = gender;
      h.w = h.a = t0;
      h.ln = d.ln;
      h.look = look;
      h.charSkinId = charSkin?.id;
      h.skinKey = skinKey;
      h.plus = wPlus;
      h.wStyle = wStyle;
      h.wFxColor = wFxColor;
      h.eqHelm = this.toSlotVisual(d.eq?.helm);
      h.eqArmor = this.toSlotVisual(d.eq?.armor);
      h.eqBoots = this.toSlotVisual(d.eq?.boots);
      h.eqBracelet = this.toSlotVisual(d.eq?.bracelet);
      h.eqVis = eqVis;
      dressAvatar(h);
      h.hulkTintActive = false;
    }
    if (v.ob) h.grp.remove(v.ob);
    const c = d.ln < 0 ? 0xf4e8d0 : LN[d.ln].c;
    v.ob = mkMesh(
      gOcta(0.085 + 0.018 * d.t, 0),
      c,
      0,
      1.86,
      0,
      h.grp,
      d.ln < 0 ? 0 : c,
      { tex: 'none', roughness: 0.16, metalness: 0.2 }
    );
    if (v.au_) h.grp.remove(v.au_);
    v.au_ = null;
  }

  public getSelfBreakthroughNeed(d: DiscipleData): number {
    if (d.t >= 4) return 0;
    return Math.max(20, Math.round(getDiscipleExpNeed(d.lv) * 1.5));
  }

  public pill(v: VillagerEntity): void {
    const d = v.sx;
    if (!d || d.t >= 4) return;
    const c = this.pc(d);
    if (this.cb.getGems() < c || d.lv < (CP[d.t] ?? 1e9)) return;
    const prevMaxHp = Math.max(1, this.maxHpOf(d));
    const hpRatio = Math.max(0, Math.min(1, d.hp / prevMaxHp));
    const inActiveOrInjuredState =
      !!d.ko || d.st === 'raid' || d.st === 'tower' || d.st === 'abyss' || d.st === 'heal';
    this.cb.addGems(-c);
    d.t++;
    d.ex = Math.min(d.ex || 0, Math.round(getDiscipleExpNeed(d.lv) * 0.5));
    d.s = d.s.map((val) => Math.round(val * 1.08 * 10) / 10);
    const nextMaxHp = this.maxHpOf(d);
    d.hp = inActiveOrInjuredState
      ? d.hp <= 0
        ? 0
        : Math.max(1, Math.min(nextMaxHp, Math.round(hpRatio * nextMaxHp)))
      : nextMaxHp;
    this.orb(v);
    const p = v.m.position;
    if (this.v !== 1 && !this.FAR) {
      this.world.fx.cultivationBreakthrough(p.x, this.world.jy(p), p.z, TC[Math.min(4, d.t)] ?? 0xffd23a, Math.max(1, d.t), d.t >= 3);
    }
    this.cb.sfx('breakthrough', p.x, p.z);
    this.cb.pop(p.x, p.z, `💊 ${TN[d.t] || 'ทะลวงขั้น!'}`);
    this.recordSectProgress('pill', 1);
    if (d.lv >= 5 && d.ln < 0 && !this.isDiscipleOnboarding(d)) {
      this.autoAwakenDiscipleLineage(v);
    }
  }

  public selfBreakthrough(v: VillagerEntity): boolean {
    const d = v.sx;
    if (!d || d.t >= 4 || d.lv < (CP[d.t] ?? 1e9)) return false;
    const selfNeed = this.getSelfBreakthroughNeed(d);
    if ((d.ex || 0) < selfNeed) return false;
    const prevMaxHp = Math.max(1, this.maxHpOf(d));
    const hpRatio = Math.max(0, Math.min(1, d.hp / prevMaxHp));
    const inActiveOrInjuredState =
      !!d.ko || d.st === 'raid' || d.st === 'tower' || d.st === 'abyss' || d.st === 'heal';
    d.ex = Math.max(0, (d.ex || 0) - selfNeed);
    d.t++;
    d.s = d.s.map((val) => Math.round(val * 1.08 * 10) / 10);
    const nextMaxHp = this.maxHpOf(d);
    d.hp = inActiveOrInjuredState
      ? d.hp <= 0
        ? 0
        : Math.max(1, Math.min(nextMaxHp, Math.round(hpRatio * nextMaxHp)))
      : nextMaxHp;
    this.orb(v);
    const p = v.m.position;
    if (this.v !== 1 && !this.FAR) {
      this.world.fx.cultivationBreakthrough(p.x, this.world.jy(p), p.z, TC[Math.min(4, d.t)] ?? 0xffd23a, Math.max(1, d.t), d.t >= 3);
    }
    this.cb.sfx('breakthrough', p.x, p.z);
    this.cb.pop(p.x, p.z, `⚡ ทะลวงขั้นเอง! ${TN[d.t] || ''}`);
    this.recordSectProgress('pill', 1);
    if (d.lv >= 5 && d.ln < 0 && !this.isDiscipleOnboarding(d)) {
      this.autoAwakenDiscipleLineage(v);
    }
    return true;
  }

  public tryAutoBreakthrough(v: VillagerEntity): boolean {
    const d = v.sx;
    if (
      !d ||
      d.t >= 4 ||
      d.lv < (CP[d.t] ?? 1e9) ||
      !!d.ko ||
      d.st === 'raid' ||
      d.st === 'tower' ||
      d.st === 'abyss' ||
      d.st === 'heal' ||
      !!v.raidWarp ||
      !!v.retWarp ||
      !!v.riftExit ||
      !!v.towerJumpIn ||
      !!v.towerJumpRet
    ) {
      return false;
    }
    if (this.cb.getGems() >= this.pc(d)) {
      this.pill(v);
      return true;
    }
    return this.selfBreakthrough(v);
  }

  private isMasterSpotClear(tx: number, tz: number): boolean {
    return this.world.isWalkable(tx, tz, 0.18);
  }

  public mNext(ev?: string): void {
    const p = this.MP;
    p.t = p.ci = p.cd = p.swt = p.bt = p.fx = 0;
    const MS = ['walk', 'idle', 'walk', 'sit', 'greet', 'walk', 'salute'];
    let s = ev === 'combo' ? 'walk' : ev;
    if (!s) {
      do {
        s = MS[(Math.random() * MS.length) | 0];
      } while (s === p.s);
    }
    p.s = s;
    p.d = ({ idle: 2.8 + Math.random() * 2.2, greet: 2.8, sit: 6.5, salute: 2.6, raise: 2.4, cheer: 3.4, summon_portal: 2.15, walk: 11 + Math.random() * 6 } as Record<string, number>)[s] ?? 3;
    if (s !== 'summon_portal') {
      p.portalX = undefined;
      p.portalZ = undefined;
    }
    p.ch = null;
    p.sh = 0;
    p.fa = null;
    p.stk = 0;
    p.anc = null;
    p.anT = 0;
    p.anDetour = 0;
    p.lp = null;
    p.st = 0;
    if (s === 'walk') {
      const validB = this.world.bl.filter((b) => !b.dead && b.t !== 26);
      let picked: { x: number; z: number } | null = null;
      for (let attempt = 0; attempt < 16; attempt++) {
        let cand: { x: number; z: number } | null = null;
        if (validB.length && attempt < 10 && Math.random() < 0.6) {
          const b = pick(validB);
          cand = this.world.buildingFrontSpot(b.x, b.z, { x: p.x, z: p.z }, 0.62, undefined, b);
        } else {
          cand = this.world.spot();
        }
        const dist = cand ? Math.hypot(cand.x - p.x, cand.z - p.z) : 0;
        if (cand && dist >= 0.65 && dist <= 4.2 && this.isMasterSpotClear(cand.x, cand.z)) {
          picked = cand;
          break;
        }
      }
      if (!picked && this.isMasterSpotClear(p.hx, p.hz)) {
        picked = { x: p.hx, z: p.hz };
      }
      if (!picked) {
        const fb = this.world.spot();
        picked = this.isMasterSpotClear(fb.x, fb.z) ? fb : { x: p.hx, z: p.hz };
      }
      p.gx = picked.x;
      p.gz = picked.z;
    }
  }

  private getLineageSkillSfx(ln: number): SfxKey {
    return getSharedLineageSkillSfx(ln);
  }

  private skillDurationMul(ln: number, sk: LineageSkillDef | null | undefined): number {
    if (!sk) return 1;
    if (sk.slot === 'ult') {
      if (ln === 4 || ln === 8) return 1.46;
      if (ln === 1 || ln === 3 || ln === 5 || ln === 7 || ln === 10) return 1.54;
      if (ln === 12) return 1.62;
      return 1.64;
    }
    if (sk.slot === 's2') return ln === 2 || ln === 3 || ln === 6 || ln === 9 || ln === 12 ? 1.18 : 1.12;
    return 0.98;
  }

  public getDiscipleDefenseProfile(d: DiscipleData): { dodgeChance: number; guardDur: number; guardCd: number; guardChance: number } {
    const spd = Math.max(0, effStats(d)[3] || 0);
    const catPerk = getWeaponCategoryPerk(getDiscipleWeaponCategory(d));
    const lnDodge =
      d.ln === 11
        ? 0.09
        : d.ln === 0
        ? 0.06
        : d.ln === 10
        ? 0.05
        : d.ln === 4 || d.ln === 8
        ? 0.03
        : d.ln === 3 || d.ln === 5 || d.ln === 9
        ? 0.02
        : 0;
    const spdDodge = (0.24 * spd) / (spd + 380);
    const dodgeChance = Math.max(0.08, Math.min(0.45, 0.08 + spdDodge + lnDodge + catPerk.dodgeBonus));
    const guardDur = Number((1.0 + catPerk.guardDurAdd).toFixed(2));
    const guardCd = Math.max(5.5, 10 + catPerk.guardCdDelta);
    const guardChance = Math.min(0.95, 0.8 + catPerk.guardChanceAdd);
    return { dodgeChance, guardDur, guardCd, guardChance };
  }

  private getChargeHoldDuration(d: DiscipleData): number {
    return getSharedChargeHoldDuration(d);
  }

  private poseSectManualWork(
    kind: 'job' | 'farm' | 'node' | 'tend' | 'proc',
    nodeType: number,
    toolKey: string,
    kPhase: number,
    q: DisciplePoseState,
    shoulderX = 0.26
  ): void {
    const k = Math.max(0, Math.min(1, kPhase));
    const ss_ = (x: number) => {
      const c = Math.max(0, Math.min(1, x));
      return c * c * (3 - 2 * c);
    };
    const { u: u_, s: s_, r: r_ } = evalHeavyTwoHandSwing(k);
    let a1 = -0.78;
    let ay1 = -0.26;
    let gripZ = 0.11;
    let tw = 0;
    let ln = 0.14;
    let by = 0;

    if (kind === 'job' || kind === 'proc') {
      // Heavy two-handed carpenter / crafting mallet swing
      a1 = lerp(lerp(lerp(-0.72, -2.38, u_), -0.52, s_), -0.72, r_);
      ay1 = lerp(lerp(-0.26, -0.34, u_), -0.22, s_);
      gripZ = 0.11;
      tw = lerp(lerp(-0.04, -0.22, u_), lerp(0.16, -0.04, r_), s_);
      ln = lerp(lerp(0.08, -0.08, u_), lerp(0.38, 0.08, r_), s_);
      by = lerp(lerp(0, 0.015, u_), lerp(-0.052, 0, r_), s_);
    } else if (kind === 'tend') {
      // Deliberate two-handed hoe tilling rhythm with apex hold & planted stroke
      a1 = lerp(lerp(lerp(-0.82, -1.82, u_), -0.46, s_), -0.82, r_);
      ay1 = -0.24;
      gripZ = 0.13;
      tw = lerp(lerp(-0.06, -0.14, u_), lerp(0.1, -0.06, r_), s_);
      ln = lerp(lerp(0.28, 0.08, u_), lerp(0.52, 0.28, r_), s_);
      by = lerp(lerp(-0.02, 0.015, u_), lerp(-0.068, -0.02, r_), s_);
    } else if (kind === 'farm') {
      // Low grounded stance + deliberate heavy two-handed sickle sweep
      const wind = ss_(k / 0.42);
      const cutF = ss_((k - 0.46) / 0.2);
      const resetF = ss_((k - 0.78) / 0.22);
      const sw = lerp(lerp(0, -1, wind), 1, cutF);
      a1 = lerp(lerp(lerp(-0.88, -1.28, wind), -0.74, cutF), -0.88, resetF);
      ay1 = lerp(lerp(-0.36, -0.4, wind), lerp(-0.12, -0.34, resetF), cutF);
      gripZ = 0.1;
      tw = lerp(sw * 0.34, -0.1, resetF);
      ln = lerp(0.42 + Math.abs(sw) * 0.08, 0.4, resetF);
      by = -0.068 - cutF * (1 - resetF) * 0.018;
    } else if (nodeType === 0) {
      // Woodcutting: heavy two-handed diagonal chop
      a1 = lerp(lerp(lerp(-0.78, -2.32, u_), -0.68, s_), -0.78, r_);
      ay1 = lerp(lerp(-0.28, -0.4, u_), -0.2, s_);
      gripZ = 0.12;
      tw = lerp(lerp(-0.08, -0.42, u_), lerp(0.32, -0.08, r_), s_);
      ln = lerp(lerp(0.06, -0.12, u_), lerp(0.38, 0.06, r_), s_);
      by = lerp(lerp(0, 0.018, u_), lerp(-0.062, 0, r_), s_);
    } else if (nodeType === 3) {
      // Digging dirt: firm shovel plunge & brief hold -> heavy earth lift/toss
      if (k < 0.28) {
        const f = ss_(k / 0.28);
        a1 = lerp(-0.96, -0.4, f * f);
        ln = lerp(0.16, 0.56, f);
        by = lerp(0, -0.075, f);
        tw = lerp(0.06, -0.06, f);
      } else if (k < 0.42) {
        a1 = -0.4;
        ln = 0.56;
        by = -0.075;
        tw = -0.06;
      } else if (k < 0.78) {
        const f = ss_((k - 0.42) / 0.36);
        a1 = lerp(-0.4, -1.42, f);
        ln = lerp(0.56, 0.08, f);
        by = lerp(-0.075, 0.012, f);
        tw = lerp(-0.06, 0.3, f);
      } else {
        const f = ss_((k - 0.78) / 0.22);
        a1 = lerp(-1.42, -0.96, f);
        ln = lerp(0.08, 0.16, f);
        by = lerp(0.012, 0, f);
        tw = lerp(0.3, 0.06, f);
      }
      ay1 = -0.26;
      gripZ = 0.12;
    } else if (nodeType === 4) {
      // Scooping water from spirit well: steady two-handed dip -> swirl -> weighted lift
      if (k < 0.3) {
        const f = ss_(k / 0.3);
        a1 = lerp(-1.12, -0.36, f);
        ln = lerp(0.12, 0.5, f);
        by = lerp(0, -0.055, f);
        tw = lerp(0, -0.06, f);
      } else if (k < 0.56) {
        const f = ss_((k - 0.3) / 0.26);
        const swirl = Math.sin(f * Math.PI);
        a1 = -0.36 - swirl * 0.15;
        ln = 0.5 - swirl * 0.04;
        by = -0.055;
        tw = -0.06 + swirl * 0.18;
      } else if (k < 0.86) {
        const f = ss_((k - 0.56) / 0.3);
        a1 = lerp(-0.36, -1.18, f);
        ln = lerp(0.5, 0.06, f);
        by = lerp(-0.055, 0.015, f);
        tw = lerp(0.08, 0, f);
      } else {
        const f = ss_((k - 0.86) / 0.14);
        a1 = lerp(-1.18, -1.12, f);
        ln = lerp(0.06, 0.12, f);
        by = lerp(0.015, 0, f);
        tw = 0;
      }
      ay1 = -0.26;
      gripZ = 0.11;
    } else {
      // Mining stone: heavy two-handed overhead hoist -> crushing downward cleave
      a1 = lerp(lerp(lerp(-0.56, -2.68, u_), -0.3, s_), -0.56, r_);
      ay1 = -0.26;
      gripZ = 0.12;
      tw = lerp(lerp(0, -0.18, u_), lerp(0.12, 0, r_), s_);
      ln = lerp(lerp(0.06, -0.22, u_), lerp(0.56, 0.06, r_), s_);
      by = lerp(lerp(0, 0.024, u_), lerp(-0.082, 0, r_), s_);
    }

    const pose = computeTwoHandToolPose(a1, ay1, -0.84, gripZ);
    const toolRoll = getTwoHandToolRoll(toolKey, pose.az1, pose.toolRoll);
    q.a1 = pose.a1;
    q.ay1 = pose.ay1;
    q.az1 = pose.az1;
    q.ea0 = 0;
    q.ea1 = 0;
    q.tw = tw;
    q.ln = ln;
    q.y = by;
    q.lx = 0.14;
    q.rx = -0.14;

    // Solve left hand directly onto the disciple-scaled tool handle
    q.wr = Math.PI / 2;
    q.swy = toolRoll;
    q.swz = 0;
    solveDiscipleLeftHandOnWeapon(q, shoulderX, 0, 0.13, 0);
    q.wr = toolRoll;
    q.swy = 0;
    q.swz = 0;
  }

  private getCombatFxCtx(): CombatFxContext {
    this._fxCtx.skins = this.getSkinState();
    return this._fxCtx;
  }

  private emitCombatFx(
    d: DiscipleData,
    a: AvatarRig,
    px: number,
    py: number,
    pz: number,
    tx: number,
    ty: number,
    tz: number,
    yaw: number,
    moveId: number,
    col: number,
    sk: LineageSkillDef | null | undefined,
    isRaid: boolean,
    airSwing = false
  ): void {
    emitSharedCombatFx(this.getCombatFxCtx(), d, a, px, py, pz, tx, ty, tz, yaw, moveId, col, sk, isRaid, airSwing);
  }

  private emitChargedWeaponFx(
    d: DiscipleData,
    a: AvatarRig,
    px: number,
    py: number,
    pz: number,
    tx: number,
    ty: number,
    tz: number,
    yaw: number,
    spec: WeaponSpecialAttack,
    isRaid: boolean,
    airSwing = false
  ): void {
    emitSharedChargedWeaponFx(this.getCombatFxCtx(), d, a, px, py, pz, tx, ty, tz, yaw, spec, isRaid, airSwing);
  }

  private emitChargeChannelFx(
    d: DiscipleData,
    a: AvatarRig,
    px: number,
    py: number,
    pz: number,
    p: number,
    isRaid: boolean
  ): void {
    emitSharedChargeChannelFx(this.getCombatFxCtx(), d, a, px, py, pz, p, isRaid);
  }

  private masterAnim(rawDt: number, k: number): void {
    const dt = Math.min(rawDt, 0.05);
    const p = this.MP;
    const g = this.MA.grp;
    const s = p.s;
    const t = (p.t += dt);
    const br = Math.sin(k * 1.8);
    const q = Math.min(1, t * 2.5);
    const o = {
      lx: 0,
      rx: 0,
      a0: -0.14 + br * 0.03,
      a1: -0.22 + br * 0.02,
      wr: 0.22,
      tw: 0,
      ln: 0,
      y: br * 0.01,
      az0: -0.1,
      az1: 0.14,
      ay0: 0,
      ay1: 0,
      swy: 0,
      swz: 0,
      ea0: -0.18,
      ea1: -0.12,
      lz0: 0,
      lz1: 0,
    };
    let greetV: VillagerEntity | null = null;
    for (const u of this.world.vs) {
      if (u.wk || u.hold || !u.sx || u.sx.st !== 'home' || u.sx.onboard?.step !== 'greet') continue;
      if (u.sx.onboard.sub === 1) {
        greetV = u;
        break;
      }
      if (!greetV && Math.hypot(u.m.position.x - p.x, u.m.position.z - p.z) <= 1.75) {
        greetV = u;
      }
    }
    if (s === 'ceremony_walk' || s === 'ceremony') {
      p.d = Math.max(p.d, t + 10);
    } else if (greetV && s !== 'raise' && s !== 'cheer' && s !== 'summon_portal') {
      if (s !== 'greet') {
        this.mNext('greet');
        return;
      }
      if (greetV.sx?.onboard?.sub === 1) {
        p.d = Math.max(p.d, t + 0.8);
      }
    }
    let fin = false;
    if (s === 'greet') {
      if (greetV) {
        turn(g, Math.atan2(greetV.m.position.x - p.x, greetV.m.position.z - p.z), dt * 7);
        o.tw = Math.sin(t * 1.6) * 0.14;
        o.a0 = -1.45 + Math.sin(t * 5.2) * 0.22;
        o.a1 = -0.24;
        o.wr = 0.24;
        o.ln = 0.08 * Math.sin(t * 2.4);
        o.az0 = -0.22;
        o.az1 = 0.14;
      } else {
        o.tw = Math.sin(t * 2.2) * 0.65;
        o.a0 = -2.2 + Math.sin(t * 7) * 0.18;
        o.a1 = -0.24;
        o.wr = 0.24;
        o.az0 = -0.22;
        o.az1 = 0.14;
      }
    } else if (s === 'sit') {
      const mSitSmooth = Math.min(1, t / 0.9);
      const sitEase = mSitSmooth * mSitSmooth * (3 - 2 * mSitSmooth);
      const mBreath = Math.sin(k * 1.7);
      const qiFloat = sitEase > 0.65 ? Math.sin(t * 1.8) * 0.018 * sitEase : 0;
      o.y = -0.22 * q + qiFloat + mBreath * 0.004 * sitEase;
      o.lx = o.rx = -1.42 * q;
      o.lz0 = -0.34 * q;
      o.lz1 = 0.34 * q;
      o.a0 = lerp(o.a0, -0.78 + mBreath * 0.04, q);
      o.a1 = lerp(o.a1, -0.52 + mBreath * 0.03, q);
      o.wr = lerp(o.wr, 0.48, q);
      o.ay0 = lerp(o.ay0, 0.25, q);
      o.ay1 = lerp(o.ay1, -0.18, q);
      o.az0 = lerp(o.az0, 0.32, q);
      o.az1 = lerp(o.az1, -0.16, q);
      o.ea0 = lerp(o.ea0, -0.52, q);
      o.ea1 = lerp(o.ea1, -0.36, q);
      o.ln = 0.04 * q + mBreath * 0.016 * q;
      if ((p.bt -= dt) <= 0) {
        p.bt = 0.46;
        if (this.v !== 1 && !this.FAR) {
          const ang = Math.random() * Math.PI * 2;
          const r = 0.16 + Math.random() * 0.22;
          this.world.fx.qiWisp(
            p.x + Math.cos(ang) * r,
            this.world.jy(g.position) + 0.18 + Math.random() * 0.24,
            p.z + Math.sin(ang) * r,
            Math.random() < 0.4 ? 0xffe598 : 0x8ef2ff,
            0.9,
            0.42
          );
        }
      }
    } else if (s === 'salute') {
      const b = Math.sin(Math.min(1, t / p.d) * Math.PI);
      o.ln = 0.46 * b;
      o.a0 = lerp(o.a0, -1.2, b);
      o.a1 = lerp(o.a1, -0.32, b);
      o.wr = lerp(o.wr, 0.32, b);
      o.az0 = lerp(o.az0, 0.28, b);
      o.az1 = lerp(o.az1, 0.1, b);
    } else if (s === 'raise') {
      // Elder taps walking staff & raises left blessing palm to aid downed disciple
      const r = Math.min(1, t * 3.2);
      const cast = t > 0.3 ? Math.sin(Math.min(1, (t - 0.3) / 0.45) * Math.PI) : 0;
      o.a0 = lerp(o.a0, -2.35 + cast * 0.35, r);
      o.a1 = lerp(o.a1, -0.45 + cast * 0.15, r);
      o.wr = lerp(o.wr, 0.25, r);
      o.az0 = lerp(-0.1, -0.18, r);
      o.az1 = lerp(0.14, 0.2, r);
      o.ay0 = -0.2 * r;
      o.ln = (-0.18 + cast * 0.14) * r;
      if (t > 0.35 && !p.fx) {
        p.fx = 1;
        if (this.v !== 1 && !this.FAR) {
          this.world.fx.wave(p.x, p.z, TC[4], 1.3);
          this.world.fx.burst(p.x, 1.2, p.z, 0xffe08a, 8, 1.4, 0.07);
        }
      }
    } else if (s === 'cheer') {
      o.a0 = -2.7 + Math.sin(t * 10) * 0.2;
      o.a1 = -2.7 - Math.sin(t * 10) * 0.2;
      o.az0 = -0.18;
      o.az1 = 0.18;
      o.y = Math.abs(Math.sin(t * 7)) * 0.2;
      o.tw = Math.sin(t * 5) * 0.3;
      if ((p.bt -= dt) <= 0) {
        p.bt = 0.15;
        if (this.v !== 1 && !this.FAR) {
          this.world.fx.burst(p.x, 1.4, p.z, [0xffd23a, 0xff6a6a, 0x6ad0ff][(Math.random() * 3) | 0], 2, 1.6, 0.07);
        }
      }
    } else if (s === 'ceremony') {
      // Solemn Elder Master lineage selection ceremony: calm, steady blessing stance
      o.a0 = -1.65;
      o.a1 = -0.32;
      o.wr = 0.22;
      o.az0 = -0.16;
      o.az1 = 0.14;
      o.ay0 = -0.12;
      o.ln = 0.04;
      o.tw = 0;
      p.vx = 0;
      p.vz = 0;
      p.wb = 0;
      if ((p.bt -= dt) <= 0) {
        p.bt = 2.4;
        if (this.v !== 1 && !this.FAR) {
          this.world.fx.burst(p.x, 1.18, p.z, 0xffe08a, 3, 0.8, 0.055);
        }
      }
    } else if (s === 'summon_portal') {
      // Elder Master extends a serene welcoming palm and channels ambient qi to unfold a dimensional portal
      const px = p.portalX ?? p.x + Math.sin(g.rotation.y);
      const pz = p.portalZ ?? p.z + Math.cos(g.rotation.y);
      turn(g, Math.atan2(px - p.x, pz - p.z), dt * 11);
      const rise = Math.min(1, t / 0.36);
      const fadeOut = t > 1.65 ? Math.max(0, 1 - (t - 1.65) / 0.5) : 1;
      const cast = rise * fadeOut;
      const pulse = Math.sin(t * 5.2);
      o.a0 = lerp(o.a0, -1.72 + pulse * 0.07, cast);
      o.a1 = lerp(o.a1, -0.68 + Math.cos(t * 4.4) * 0.04, cast);
      o.wr = lerp(o.wr, 0.44, cast);
      o.az0 = lerp(o.az0, -0.34, cast);
      o.az1 = lerp(o.az1, 0.18, cast);
      o.ay0 = -0.18 * cast;
      o.ln = -0.04 * cast + pulse * 0.015 * cast;
      o.tw = Math.sin(t * 2.8) * 0.05 * cast;
      if (t >= 0.04 && !p.fx) {
        p.fx = 1;
        if (this.v !== 1 && !this.FAR) {
          this.world.fx.wave(p.x, p.z, 0x7ae8ff, 1.05);
          this.world.fx.burst(p.x, 1.02, p.z, 0xffe59a, 5, 0.65, 0.048);
        }
      }
      if (t < 1.35 && (p.bt -= dt) <= 0) {
        p.bt = 0.36;
        if (this.v !== 1 && !this.FAR) {
          const castAng = g.rotation.y;
          const handX = p.x + Math.sin(castAng) * 0.24;
          const handZ = p.z + Math.cos(castAng) * 0.24;
          this.world.fx.burst(handX, 0.96, handZ, 0xffe08a, 2, 0.32, 0.036);
          this.world.fx.burst(px, 0.32, pz, 0xc084fc, 2, 0.36, 0.04);
        }
      }
    } else if (s === 'walk' || s === 'ceremony_walk') {
      let dx = p.gx - p.x;
      let dz = p.gz - p.z;
      let d = Math.hypot(dx, dz);
      const isVaulting = !!(p.ghost && p.ghost > 0);
      const airborneBlocked = isVaulting && this.world.isBlockedAt(p.x, p.z, 0.09);
      if (d > 0.2 || airborneBlocked) {
        p.sh = Math.max(0, p.sh - dt);
        this.world.stuck(p, true, 0.36, dt, p.gx, p.gz, 0.72);
        const nowVaulting = !!(p.ghost && p.ghost > 0);
        if (!isVaulting && nowVaulting && !p.ghostVoidLeap) {
          // Give the Elder Master a slower, graceful weightless qinggong arc
          const slowDur = Math.max(1.38, Math.min(2.15, (p.ghostDur || 1.0) * 1.48));
          p.ghostDur = slowDur;
          p.ghost = slowDur;
          p.windT = 0.1;
        }
        if (p.stk) {
          p.stk = 0;
          if (!this.world.isWalkable(p.gx, p.gz, 0.14)) {
            const safe = this.world.nearestWalkable(p.gx, p.gz, 0.14);
            if (safe) {
              p.gx = safe.x;
              p.gz = safe.z;
              dx = p.gx - p.x;
              dz = p.gz - p.z;
              d = Math.hypot(dx, dz);
            }
          }
          p.fa = this.world.freeDir(g.position, p.gx, p.gz);
          p.sh = p.fa != null ? 1.0 : 0;
        }
        if (airborneBlocked && d <= 0.25) {
          const safe = this.world.nearestWalkable(p.gx, p.gz, 0.14);
          if (safe) {
            p.gx = safe.x;
            p.gz = safe.z;
            dx = p.gx - p.x;
            dz = p.gz - p.z;
            d = Math.hypot(dx, dz);
          }
        }
        const detourAng = p.fa;
        const useDetour = !nowVaulting && p.sh > 0 && detourAng != null && d > 0.55;
        let aimX = p.gx;
        let aimZ = p.gz;
        if (nowVaulting && p.ghostVoidLeap && p.ghostLandX != null && p.ghostLandZ != null) {
          const dLand = Math.hypot(p.ghostLandX - p.x, p.ghostLandZ - p.z);
          if (dLand > 0.24) {
            aimX = p.ghostLandX;
            aimZ = p.ghostLandZ;
          } else {
            p.ghostVoidLeap = 0;
          }
        }
        const aimDx = aimX - p.x;
        const aimDz = aimZ - p.z;
        const aimD = Math.hypot(aimDx, aimDz);
        const dirX = useDetour ? Math.sin(detourAng) : aimD > 1e-4 ? aimDx / aimD : Math.sin(g.rotation.y);
        const dirZ = useDetour ? Math.cos(detourAng) : aimD > 1e-4 ? aimDz / aimD : Math.cos(g.rotation.y);
        let ux = dirX;
        let uz = dirZ;
        if (!nowVaulting) {
          const steered = this.world.steer(p, dirX, dirZ, 0.16, d, true, p.gx, p.gz, dt);
          ux = steered[0];
          uz = steered[1];
          let ax = ux;
          let az = uz;
          for (const v of this.world.vs) {
            if (v.hold || (v.drop || 0) > 0) continue;
            const vdx = p.x - v.m.position.x;
            const vdz = p.z - v.m.position.z;
            const vd = Math.hypot(vdx, vdz);
            if (vd > 1e-4 && vd < 0.5) {
              const wRep = ((0.5 - vd) / 0.5) * 0.72;
              const rx = vdx / vd;
              const rz = vdz / vd;
              const side = ux * -rz + uz * rx >= 0 ? 1 : -1;
              ax += (rx * 0.6 - rz * side * 0.55) * wRep;
              az += (rz * 0.6 + rx * side * 0.55) * wRep;
            }
          }
          const al = Math.hypot(ax, az);
          if (al > 1e-4) {
            ux = ax / al;
            uz = az / al;
          }
        } else {
          ux = dirX;
          uz = dirZ;
        }

        // Calm yet grounded sage pace on ground, swifter during ceremony summons, weightless qinggong when vaulting
        const groundMaxSpd = s === 'ceremony_walk' ? 1.25 : 0.72;
        const tgtSpd = nowVaulting
          ? p.ghostVoidLeap
            ? 3.2
            : Math.max(1.25, Math.min(1.65, Math.max(1.2, d * 0.9)))
          : Math.min(groundMaxSpd, Math.max(0.32, d * 1.15));
        const kv = 1 - Math.exp(-(nowVaulting ? 7.5 : 6.5) * dt);
        p.vx += (ux * tgtSpd - p.vx) * kv;
        p.vz += (uz * tgtSpd - p.vz) * kv;

        p.x += p.vx * dt;
        p.z += p.vz * dt;
        g.position.set(p.x, 0, p.z);
        if (!nowVaulting) {
          this.world.sepPoint(g.position, 0.16, false);
        } else if (!p.ghostVoidLeap) {
          this.world.keep(g.position, 0.12, true);
        }
        p.x = g.position.x;
        p.z = g.position.z;
      } else {
        fin = true;
      }
    }

    if ((s !== 'walk' && s !== 'ceremony_walk') || fin) {
      if (p.ghost && p.ghost > 0) {
        p.ghost = Math.max(0, p.ghost - dt);
        if (p.ghost <= 0) p.landT = 0.28;
      }
      const decay = Math.exp(-10 * dt);
      p.vx *= decay;
      p.vz *= decay;
    }

    const spd = Math.hypot(p.vx, p.vz);
    const tgtWb = (s === 'walk' || s === 'ceremony_walk') && !fin ? Math.min(1, spd / 0.36) : 0;
    p.wb += (tgtWb - p.wb) * Math.min(1, dt * 7.5);
    if (p.wb > 0.02) {
      // Footstep cadence locked smoothly to ground speed for zero foot-sliding
      p.wph += dt * (2.2 + 10.4 * spd);
      if (spd > 0.06) turn(g, Math.atan2(p.vx, p.vz), dt * 7.5);
      const w = Math.sin(p.wph) * p.wb;
      // Steady elderly steps + gentle torso sway + realistic 2-beat cane support
      o.lx = lerp(o.lx, w * 0.54, p.wb);
      o.rx = lerp(o.rx, -w * 0.54, p.wb);
      o.tw = lerp(o.tw, Math.cos(p.wph) * 0.065, p.wb);
      o.a0 = lerp(o.a0, -0.08 - w * 0.34, p.wb);
      const staffSwing = -0.26 - w * 0.2 * p.wb;
      o.a1 = lerp(o.a1, staffSwing, p.wb);
      o.wr = lerp(o.wr, -staffSwing + 0.04, p.wb);
      o.ln = lerp(o.ln, 0.16 + Math.sin(p.wph * 2) * 0.02, p.wb);
      o.y = lerp(o.y, Math.abs(Math.cos(p.wph)) * 0.028, p.wb);
    }

    if (s !== 'walk' && s !== 'ceremony_walk' && s !== 'ceremony' && t >= p.d) fin = true;
    if (s === 'walk' && t > p.d) fin = true;
    if (this.MA.sw) this.MA.sw.visible = true;
    if (this.MA.bar) this.MA.bar.visible = false;
    this.ml.visible = false;
    const gDur = p.ghostDur || 1.25;
    const gH = p.ghostH || 1.2;
    if ((p.landT || 0) > 0 && !(p.ghost && p.ghost > 0)) {
      p.landT = Math.max(0, (p.landT || 0) - dt);
    }
    const uVault = p.ghost && p.ghost > 0 ? 1 - Math.max(0, Math.min(1, p.ghost / gDur)) : 0;
    const qjVault = p.ghost && p.ghost > 0 ? evalQinggongJump(uVault, 1.38) : null;
    if (qjVault) {
      const crouchF = Math.max(qjVault.prep * 0.85, qjVault.land * 0.9);
      o.lx = lerp(o.lx, -0.36, crouchF);
      o.rx = lerp(o.rx, -0.26, crouchF);
      o.a0 = lerp(o.a0, -0.66 + qjVault.floatSway * 0.08, qjVault.env);
      o.a1 = lerp(o.a1, -0.44 - qjVault.floatSway * 0.06, qjVault.env);
      o.az0 = lerp(o.az0, -0.34, qjVault.env) - 0.16 * qjVault.land;
      o.az1 = lerp(o.az1, 0.28, qjVault.env) + 0.16 * qjVault.land;
      o.wr = lerp(o.wr, 0.44, qjVault.env);
      o.lx = lerp(o.lx, -0.68 + qjVault.ascent * 0.18, qjVault.env);
      o.rx = lerp(o.rx, 0.44 - qjVault.ascent * 0.18, qjVault.env);
      o.ln = lerp(o.ln, 0.16 + qjVault.floatSway * 0.04, qjVault.env) + 0.12 * qjVault.prep + 0.1 * qjVault.land;
      o.y += -0.062 * qjVault.prep - 0.056 * qjVault.land + qjVault.floatSway * 0.02 * qjVault.env;
    } else if ((p.landT || 0) > 0) {
      const ld = Math.pow(Math.sin((Math.min(0.28, p.landT || 0) / 0.28) * Math.PI * 0.5), 1.2);
      o.lx = lerp(o.lx, -0.32, ld * 0.55);
      o.rx = lerp(o.rx, -0.22, ld * 0.55);
      o.y -= 0.045 * ld;
      o.ln += 0.1 * ld;
    }

    const R = [o.lx, o.rx, o.a0, o.a1, o.wr, o.tw, o.ln, o.y, o.az0, o.az1, o.ay0, o.ay1, o.swy, o.swz, o.ea0, o.ea1, o.lz0, o.lz1];
    const Z = p.pz && p.pz.length === 18 ? p.pz : (p.pz = R.slice());
    const kz = 1 - Math.exp(-12 * dt);
    for (let i = 0; i < 18; i++) Z[i] += (R[i] - Z[i]) * kz;
    applyRigPose(this.MA, Z);
    if (this.MA.cp) {
      const tgtCp = qjVault && qjVault.env > 0.04 ? 0.48 + qjVault.env * 0.12 : s === 'sit' ? 0.35 : 0.06 + p.wb * 0.24;
      const ma = this.MA as AvatarRig;
      ma.cpk = (ma.cpk || 0) + (tgtCp - (ma.cpk || 0)) * Math.min(1, dt * 8);
      this.MA.cp.rotation.x = 0.1 + ma.cpk + Math.sin(k * (p.wb > 0.2 ? 5.2 : 1.6)) * (p.wb > 0.2 ? 0.04 : 0.015);
    }
    if (s !== 'walk' && s !== 'ceremony_walk' && s !== 'ceremony') {
      g.position.set(p.x, 0, p.z);
      this.world.sepPoint(g.position, 0.14, false);
      p.x = g.position.x;
      p.z = g.position.z;
    }
    const vaultY = qjVault ? qjVault.arc * gH : 0;
    const sitHoverY = s === 'sit' && !fin ? Math.min(1, t / 0.85) * 0.065 + Math.sin(t * 1.9) * 0.012 * Math.min(1, t / 0.85) : 0;
    const groundAtM = this.world.jy(g.position);
    const masterY = vaultY + groundAtM + sitHoverY;
    g.position.set(p.x, masterY, p.z);
    if (this.MA.blob) {
      this.MA.blob.position.y = 0.014 - sitHoverY / 0.42;
      this.MA.blob.scale.setScalar(0.84 * Math.max(0.55, 1 - sitHoverY * 0.6));
    }
    if (s === 'sit' && !fin && this.v !== 1 && !this.FAR) {
      if (!this.masterSitFx) {
        this.masterSitFx = this.world.fx.createDaoFormationGroup('master', 0x7ae8ff, 0xffe49a);
        this.scene.add(this.masterSitFx);
      }
      this.masterSitFx.visible = true;
      this.masterSitFx.position.set(p.x, groundAtM, p.z);
      this.world.fx.updateDaoFormationGroup(this.masterSitFx, t, Math.max(6, p.d || 12), sitHoverY, g.rotation.y, dt, 1.15);
    } else if (this.masterSitFx) {
      this.masterSitFx.visible = false;
    }
    if (p.ghost && p.ghost > 0 && vaultY > 0.14 && !this.FAR) {
      p.windT = (p.windT || 0) - dt;
      if (p.windT <= 0) {
        p.windT = 0.13;
        this.world.fx.jumpWind(p.x, masterY, p.z, 0xdff6ff, 0.68, 'glide', p.vx, p.vz);
      }
    }
    if (fin && s !== 'ceremony_walk') this.mNext(s === 'summon_portal' ? 'greet' : undefined);
  }

  public masterHelp(v: VillagerEntity): void {
    const p = v.m.position;
    const m = this.MP;
    this.mNext('raise');
    this.cb.pop(m.x, m.z, '✋ ฝ่ามือสวรรค์');
    const a = new THREE.Vector3(m.x, 1.1, m.z);
    const b = new THREE.Vector3(p.x, p.y + 0.6, p.z);
    const ln = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([a, new THREE.Vector3((a.x + b.x) / 2, Math.max(a.y, b.y) + 5, (a.z + b.z) / 2), b]),
      new THREE.LineBasicMaterial({ color: 0xffd23a, transparent: true })
    );
    this.scene.add(ln);
    this.world.fx.fx.push({ m: ln, l: 0.9, t: 0.9, line: 1 });
    for (let i = 0; i < 8; i++) {
      const f = i / 7;
      this.world.fx.burst(a.x + (b.x - a.x) * f, a.y + (Math.max(a.y, b.y) + 3 - a.y) * Math.sin(f * Math.PI), a.z + (b.z - a.z) * f, 0xffe08a, 2, 0.5, 0.09);
    }
    this.world.fx.flash(p.x, p.y + 0.8, p.z, 0xffe08a, 1.6, 0.5);
    this.world.fx.wave(p.x, p.z, 0xffd23a, 1.6);
  }

  private disposeKr(v: VillagerEntity): void {
    if (!v.kr) return;
    this.scene.remove(v.kr);
    this.world.fx.disposeObjectTree(v.kr);
    v.kr = null;
  }

  private buildRiftChannelGroup(_c: number): THREE.Group {
    const root = new THREE.Group();
    const caster = new THREE.Group();
    const mt = (col: number, op: number) =>
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: op,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
    const m1 = new THREE.Mesh(new THREE.RingGeometry(0.44, 0.52, 20), mt(0x6d28d9, 0.56));
    const m2 = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), mt(0x1e0836, 0.45));
    m1.rotation.x = m2.rotation.x = -Math.PI / 2;
    m1.renderOrder = 3;
    m2.renderOrder = 2;
    m2.position.y = 0.004;
    caster.add(m1, m2);
    const rift = this.world.fx.createDimensionalRiftGroup(0x7c3aed, 0.94);
    root.add(caster, rift);
    root.userData = { caster, m1, m2, rift };
    return root;
  }

  private spawnSectRiftReturn(v: VillagerEntity, destSt: 'home' | 'heal'): void {
    const d = v.sx!;
    this.disposeKr(v);
    v.retWarp = null;
    d.ko = 0;
    d.st = destSt;
    d.out = 0;
    d.isl = -1;
    d.rt = null;
    d.bf = null;
    v.tr = null;
    v.task = null;
    v.pk = null;
    v.w = v.n = 0;

    let destX = 0;
    let destZ = 0;
    let b: BuildingEntry | undefined;
    let sleepBedB: BuildingEntry | undefined;
    let sleepBedIdx: number | undefined;
    let preferYaw = 0;
    let healPopLabel = '💧 พักฟื้นฟูข้างบ่อน้ำพุปราณ';

    if (destSt === 'heal') {
      if (d.house?.built && !this.getDiscipleHouse(d)) {
        this.syncDiscipleHouse(v, false);
      }
      const ownHouse = this.getDiscipleHouse(d);
      const dorms = this.Bfs(28);
      const isReservedByRift = (bd: BuildingEntry, bedIdx: number) =>
        this.world.vs.some(
          (u) =>
            u !== v &&
            u.riftExit?.destSt === 'heal' &&
            u.riftExit.sleepBedB === bd &&
            (u.riftExit.sleepBedIdx ?? 0) === bedIdx
        );

      let chosenBed: ReturnType<typeof this.world.getBuildingBedSpots>[number] | undefined;
      let chosenBuilding: BuildingEntry | undefined;

      if (ownHouse && !ownHouse.dead) {
        const spots = this.world.getBuildingBedSpots(ownHouse, false);
        const freeOwn = spots.find((bs) => !this.world.isBedSlotBusy(ownHouse, bs.idx, v));
        const reclaimOwn = freeOwn ?? spots.find((bs) => !isReservedByRift(ownHouse, bs.idx));
        if (reclaimOwn) {
          this.world.vacateBedSlot(ownHouse, reclaimOwn.idx, v);
          chosenBed = reclaimOwn;
          chosenBuilding = ownHouse;
        }
      }

      if (!chosenBed) {
        const fallbackHouses = [...dorms, ...this.Bfs(46).filter((h) => h !== ownHouse)].filter(
          (bd): bd is BuildingEntry => !!bd && !bd.dead
        );
        for (const bd of fallbackHouses) {
          const spots = this.world.getBuildingBedSpots(bd, false);
          const freeSpot = spots.find((bs) => !this.world.isBedSlotBusy(bd, bs.idx, v));
          if (freeSpot) {
            chosenBed = freeSpot;
            chosenBuilding = bd;
            break;
          }
        }
        if (!chosenBed) {
          for (const dorm of dorms) {
            if (dorm.dead) continue;
            const spots = this.world.getBuildingBedSpots(dorm, false);
            const villagerOccupied = spots.find(
              (bs) =>
                !isReservedByRift(dorm, bs.idx) &&
                this.world.vs.some(
                  (u) =>
                    u !== v &&
                    u.wk === 1 &&
                    ((u.br?.k === 'sleep' && u.br.bedB === dorm && (u.br.bedIdx ?? 0) === bs.idx) ||
                      (u.sx?.rt?.dst?.bedB === dorm && (u.sx.rt.dst.bedIdx ?? 0) === bs.idx))
                )
            );
            if (villagerOccupied) {
              this.world.vacateBedSlot(dorm, villagerOccupied.idx, v);
              chosenBed = villagerOccupied;
              chosenBuilding = dorm;
              break;
            }
          }
        }
      }

      if (chosenBed && chosenBuilding) {
        sleepBedB = chosenBuilding;
        sleepBedIdx = chosenBed.idx;
        b = chosenBuilding;
        destX = chosenBed.sleepX;
        destZ = chosenBed.sleepZ;
        const outDx = chosenBed.entryX - chosenBed.sleepX;
        const outDz = chosenBed.entryZ - chosenBed.sleepZ;
        const outLen = Math.hypot(outDx, outDz) || 1;
        preferYaw = Math.atan2(outDx / outLen, outDz / outLen);
        healPopLabel =
          chosenBuilding === ownHouse ? '🛌 วาปมานอนเตียงที่พักตัวเอง' : '🛌 วาปมานอนเตียงเรือนพัก';

        const portalDist = 0.28;
        const rawSx = chosenBed.entryX + (outDx / outLen) * portalDist;
        const rawSz = chosenBed.entryZ + (outDz / outLen) * portalDist;
        const sxClear = (qx: number, qz: number) =>
          this.world.isWalkable(qx, qz, 0.12) &&
          !this.world.isBlockedAt(qx, qz, 0.12) &&
          !this.world.onRiver(qx, qz, 0.1);
        let sx = rawSx;
        let sz = rawSz;
        if (!sxClear(sx, sz)) {
          if (sxClear(chosenBed.entryX, chosenBed.entryZ)) {
            sx = chosenBed.entryX;
            sz = chosenBed.entryZ;
          } else {
            let foundPortal = false;
            for (let step = 1; step <= 12; step++) {
              const ang = preferYaw + (step % 2 === 1 ? 1 : -1) * Math.ceil(step / 2) * (Math.PI / 8);
              const candX = chosenBed.entryX + Math.sin(ang) * 0.45;
              const candZ = chosenBed.entryZ + Math.cos(ang) * 0.45;
              if (sxClear(candX, candZ)) {
                sx = candX;
                sz = candZ;
                foundPortal = true;
                break;
              }
            }
            if (!foundPortal) {
              const fb = this.world.nearestWalkable(chosenBed.entryX, chosenBed.entryZ, 0.14) || {
                x: chosenBed.entryX,
                z: chosenBed.entryZ,
              };
              sx = fb.x;
              sz = fb.z;
            }
          }
        }
        const yaw = Math.atan2(destX - sx, destZ - sz);
        const ey = Math.max(0, chosenBed.topY - 0.056);
        const col = d.ln < 0 ? 0x6ce8ff : LN[d.ln].c;
        if (this.v !== 1 && !this.FAR) {
          this.world.fx.dimensionalRift(sx, 0.78, sz, yaw, col, 1.22, 0.96, 0.14);
          this.cb.sfx('warp', sx, sz, { vol: 0.65 });
        }
        v.hold = 1;
        v.m.visible = false;
        if (v.av2) {
          v.av2.grp.visible = false;
          if (v.av2.lod) v.av2.lod.visible = false;
          if (v.av2.blob) v.av2.blob.visible = true;
        }
        v.m.position.set(sx, 0, sz);
        v.tx = destX;
        v.tz = destZ;
        v.riftExit = {
          t: 0,
          du: 1.18,
          sx,
          sz,
          ex: destX,
          ez: destZ,
          ey,
          yaw,
          col,
          destSt,
          popLabel: healPopLabel,
          healBx: sleepBedB.x,
          healBz: sleepBedB.z,
          sleepBedB,
          sleepBedIdx,
        };
        return;
      } else {
        const o = this.world.spot();
        destX = o.x;
        destZ = o.z;
        preferYaw = Math.atan2(destX - this.world.FX, destZ - this.world.FZ);
        healPopLabel = '🌀 กลับสำนักพักฟื้น';
      }
    } else {
      const o = this.world.spot();
      destX = o.x;
      destZ = o.z;
      preferYaw = Math.atan2(destX - this.world.FX, destZ - this.world.FZ);
    }

    const pair = this.pickClearSectRiftPair(destX, destZ, preferYaw, 0.88);
    destX = pair.ex;
    destZ = pair.ez;
    const sx = pair.sx;
    const sz = pair.sz;
    const yaw = pair.yaw;

    const col = d.ln < 0 ? 0x6ce8ff : LN[d.ln].c;
    if (this.v !== 1 && !this.FAR) {
      this.world.fx.dimensionalRift(sx, 0.78, sz, yaw, col, 1.22, 0.96, 0.14);
      this.cb.sfx('warp', sx, sz, { vol: 0.65 });
    }
    v.hold = 1;
    v.m.visible = false;
    if (v.av2) {
      v.av2.grp.visible = false;
      if (v.av2.lod) v.av2.lod.visible = false;
      if (v.av2.blob) v.av2.blob.visible = true;
    }
    v.m.position.set(sx, 0, sz);
    v.tx = destX;
    v.tz = destZ;
    v.riftExit = {
      t: 0,
      du: 1.18,
      sx,
      sz,
      ex: destX,
      ez: destZ,
      yaw,
      col,
      destSt,
      popLabel: destSt === 'heal' ? healPopLabel : '🌀 กลับจากรอยแยกมิติ',
      healBx: destSt === 'heal' ? this.world.FX : b?.x,
      healBz: destSt === 'heal' ? this.world.FZ : b?.z,
      sleepBedB: null,
      sleepBedIdx: undefined,
    };
  }

  private koWarp(v: VillagerEntity): void {
    this.spawnSectRiftReturn(v, 'heal');
  }

  private spawnRaidRiftArrival(v: VillagerEntity, targetIsl: number): void {
    const d = v.sx!;
    const islIdx = Math.max(0, Math.min(this.IS.length - 1, targetIsl));
    const o = this.IS[islIdx].p;
    this.disposeKr(v);
    v.raidWarp = null;
    v.retWarp = null;
    d.st = 'raid';
    d.out = 1;
    d.isl = islIdx;
    d.rt = null;
    v.tr = null;
    v.task = null;
    v.pk = null;

    const bossAlive = this.bossHP[islIdx]?.[0]?.hp > 0;
    const clearMonsterPoint = (px: number, pz: number): { x: number; z: number } => {
      let cx = px;
      let cz = pz;
      for (const col of this.mgHandle.colliders) {
        if (Math.hypot(col.x - o[0], col.z - o[2]) > 5.5) continue;
        const cdx = cx - col.x;
        const cdz = cz - col.z;
        const cd = Math.hypot(cdx, cdz);
        const minC = col.r + 0.44;
        if (cd < minC) {
          if (cd < 1e-4) cx = col.x + minC;
          else {
            cx = col.x + (cdx / cd) * minC;
            cz = col.z + (cdz / cd) * minC;
          }
        }
      }
      if (bossAlive) {
        const bdx = cx - o[0];
        const bdz = cz - o[2];
        const bd = Math.hypot(bdx, bdz);
        if (bd < 1.15 && bd > 1e-4) {
          cx = o[0] + (bdx / bd) * 1.15;
          cz = o[2] + (bdz / bd) * 1.15;
        }
      }
      const rLen = Math.hypot(cx - o[0], cz - o[2]);
      if (rLen > 3.7) {
        cx = o[0] + ((cx - o[0]) / rLen) * 3.7;
        cz = o[2] + ((cz - o[2]) / rLen) * 3.7;
      }
      return { x: cx, z: cz };
    };

    const baseAng = Math.PI * 0.5 + rnd(-0.65, 0.65);
    const landR = rnd(2.05, 2.85);
    const destPt = clearMonsterPoint(o[0] + Math.cos(baseAng) * landR, o[2] + Math.sin(baseAng) * landR);
    const destX = destPt.x;
    const destZ = destPt.z;
    const ey = o[1];
    const rawYaw = Math.atan2(o[0] - destX, o[2] - destZ);
    const riftPt = clearMonsterPoint(destX - Math.sin(rawYaw) * 0.84, destZ - Math.cos(rawYaw) * 0.84);
    const sx = riftPt.x;
    const sz = riftPt.z;
    const yaw = Math.hypot(destX - sx, destZ - sz) > 0.08 ? Math.atan2(destX - sx, destZ - sz) : rawYaw;
    const col = d.ln < 0 ? 0x6ce8ff : LN[d.ln].c;

    if (this.v === 1) {
      this.world.fx.dimensionalRift(sx, ey + 0.78, sz, yaw, col, 1.06, 0.96, 0.14);
      this.cb.sfx('warp', sx, sz, { vol: 0.65 });
    }
    v.hold = 1;
    v.m.visible = false;
    if (v.av2) {
      v.av2.grp.visible = false;
      if (v.av2.lod) v.av2.lod.visible = false;
      if (v.av2.blob) v.av2.blob.visible = true;
    }
    v.m.position.set(sx, ey, sz);
    v.tx = destX;
    v.tz = destZ;
    v.riftExit = {
      t: 0,
      du: 1.02,
      sx,
      sz,
      ex: destX,
      ez: destZ,
      ey,
      isl: islIdx,
      yaw,
      col,
      destSt: 'raid',
      popLabel: '🌀 ออกจากรอยแยกมิติ',
    };
  }

  private cancelRaidWarpOnSect(v: VillagerEntity): void {
    this.disposeKr(v);
    v.raidWarp = null;
    v.hold = 0;
    v.m.visible = true;
    const a = v.av2;
    if (a) {
      a.grp.scale.setScalar(0.37);
      a.grp.rotation.x = 0;
      a.grp.rotation.z = 0;
      if (a.lod) a.lod.scale.setScalar(0.76);
      if (a.body) {
        a.body.rotation.set(0, 0, 0);
        a.body.position.y = 0;
      }
      a.leg[0].rotation.set(0, 0, 0);
      a.leg[1].rotation.set(0, 0, 0);
      a.arm[0].rotation.set(0, 0, 0);
      a.arm[1].rotation.set(0, 0, 0);
      if (a.forearm?.[0]) a.forearm[0].rotation.set(0, 0, 0);
      if (a.forearm?.[1]) a.forearm[1].rotation.set(0, 0, 0);
      if (a.blob) {
        a.blob.visible = true;
        a.blob.position.y = 0.014;
        a.blob.scale.setScalar(0.84);
      }
      a.pz = undefined;
    }
  }

  private lodOf(a: AvatarRig, c: number): THREE.Group {
    let g = a.lod;
    if (!g) {
      g = a.lod = new THREE.Group();
      g.scale.setScalar(0.76);
      const b = new THREE.Mesh(this.LB, this.LM[c] || (this.LM[c] = new THREE.MeshBasicMaterial({ color: c })));
      b.position.y = 0.3;
      const h = new THREE.Mesh(this.LH, this.LHM);
      h.position.y = 0.56;
      g.add(b, h);
      g.userData.b = b;
      b.castShadow = h.castShadow = false;
      this.scene.add(g);
    }
    const m = this.LM[c] || (this.LM[c] = new THREE.MeshBasicMaterial({ color: c }));
    if (g.userData.b.material !== m) g.userData.b.material = m;
    return g;
  }

  private toolOf(a: AvatarRig, k: string, roll = 0): void {
    let g = a.tl;
    const armParent = a.forearm?.[1] || a.arm[1];
    const handY = a.forearm?.[1] ? -0.215 : -0.348;
    if (!g || g.parent !== armParent) {
      g = a.tl = new THREE.Group();
      g.position.set(0, handY, 0.02);
      g.rotation.set(Math.PI / 2, roll, 0);
      armParent.add(g);
      g.userData = {};
    } else {
      g.position.set(0, handY, 0.02);
      g.rotation.set(Math.PI / 2, roll, 0);
    }
    if (k && !g.userData[k]) {
      const o = (g.userData[k] = grp(g, 0, 0, 0));
      if (k === 'k') {
        // Harvesting Sickle with extended two-hand grip
        mkMesh(gBox(0.042, 0.34, 0.042), 0x8a582b, 0, 0.14, 0, o);
        mkMesh(gBox(0.048, 0.06, 0.06), 0x4e555e, 0, 0.31, 0, o);
        const s1 = mkMesh(gBox(0.026, 0.2, 0.055), 0xd4dde6, 0, 0.38, -0.06, o);
        s1.rotation.x = -0.52;
        const s2 = mkMesh(gBox(0.022, 0.18, 0.045), 0xd4dde6, 0, 0.45, -0.17, o);
        s2.rotation.x = -1.32;
      } else if (k === 'w') {
        // Farming Hoe
        mkMesh(gBox(0.045, 0.6, 0.045), 0x845328, 0, 0.24, 0, o);
        mkMesh(gBox(0.065, 0.07, 0.07), 0x4c545e, 0, 0.52, 0, o);
        const blade = mkMesh(gBox(0.15, 0.032, 0.18), 0x9aa4ae, 0, 0.49, 0.09, o);
        blade.rotation.x = 0.25;
      } else {
        mkMesh(gBox(0.05, 0.52, 0.05), 0x7a4a22, 0, 0.2, 0, o);
        if (k === 'x') {
          mkMesh(gBox(0.055, 0.12, 0.09), 0x4c545e, 0, 0.4, 0.03, o);
          mkMesh(gBox(0.035, 0.19, 0.16), 0xc5cfd9, 0, 0.41, 0.11, o);
          mkMesh(gBox(0.022, 0.2, 0.035), 0xe8eff5, 0, 0.41, 0.185, o);
        } else if (k === 'p') {
          mkMesh(gBox(0.065, 0.075, 0.085), 0x4c545e, 0, 0.44, 0, o);
          const pFront = mkMesh(gCone(0.034, 0.22, 4), 0x9aa6b2, 0, 0.44, 0.13, o);
          pFront.rotation.x = Math.PI / 2 + 0.22;
          const pBack = mkMesh(gCone(0.034, 0.2, 4), 0x86929e, 0, 0.44, -0.12, o);
          pBack.rotation.x = -Math.PI / 2 - 0.22;
        } else if (k === 's') {
          mkMesh(gBox(0.055, 0.055, 0.06), 0x4c545e, 0, 0.44, 0, o);
          const blade = mkMesh(gBox(0.145, 0.19, 0.026), 0xb8c4d0, 0, 0.535, 0.015, o);
          blade.rotation.x = 0.18;
        } else if (k === 'u') {
          mkMesh(gCyl(0.115, 0.086, 0.165, 7), 0x9c6b38, 0, 0.44, 0.085, o);
          mkMesh(gCyl(0.12, 0.12, 0.022, 7), 0x4b535c, 0, 0.48, 0.085, o);
          mkMesh(gCyl(0.102, 0.102, 0.022, 7), 0x48d2ff, 0, 0.515, 0.085, o, 0x1896c8);
        } else {
          mkMesh(gBox(0.16, 0.15, 0.24), 0x8899aa, 0, 0.44, 0, o);
          mkMesh(gBox(0.17, 0.16, 0.06), 0x444b54, 0, 0.44, 0, o);
        }
      }
    }
    for (const n in g.userData) g.userData[n].visible = n === k;
  }

  private poseRiftChannel(
    a: AvatarRig,
    dt: number,
    k: number,
    idx: number,
    chanFrac: number,
    fromProne: boolean
  ): { sitIn: number; coilU: number } {
    const smooth01 = (x: number) => {
      const c = Math.max(0, Math.min(1, x));
      return c * c * (3 - 2 * c);
    };
    const sitIn = smooth01(chanFrac / (fromProne ? 0.14 : 0.18));
    const coilU = smooth01((chanFrac - 0.78) / 0.22);
    const startBodyX = fromProne ? 1.18 : 0.04;
    const startBodyY = fromProne ? 0.105 : 0;
    const startLegX = fromProne ? -0.02 : 0;
    const startLegZ = fromProne ? 0.32 : 0;
    const startArmX = fromProne ? -1.42 : -0.15;
    const startArmZ = fromProne ? 0.36 : 0;

    const settleBump = Math.sin(sitIn * Math.PI) * 0.025;
    const breath = Math.sin(k * 2.1 + idx * 0.9) * (1 - coilU * 0.65);
    const wPhase = k * 3.1 + idx * 0.9;
    const weaveScale = 1 - coilU * 0.85;

    if (a.body) {
      a.body.position.y = lerp(startBodyY, -0.21, sitIn) - settleBump - coilU * 0.025 + breath * 0.006 * sitIn;
      a.body.rotation.set(lerp(startBodyX, 0.12 + breath * 0.02 + coilU * 0.07, sitIn), 0, 0);
    }
    const legX = lerp(startLegX, -1.42, sitIn);
    a.leg[0].rotation.x = legX;
    a.leg[1].rotation.x = legX;
    a.leg[0].rotation.z = -lerp(startLegZ, 0.09, sitIn);
    a.leg[1].rotation.z = lerp(startLegZ, 0.09, sitIn);

    const chanA0x = lerp(-1.08 + Math.sin(wPhase) * 0.11 * weaveScale, -0.78, coilU);
    const chanA1x = lerp(-1.08 - Math.sin(wPhase) * 0.11 * weaveScale, -0.78, coilU);
    const chanA0y = lerp(0.18 + Math.cos(wPhase) * 0.09 * weaveScale, 0.26, coilU);
    const chanA1y = lerp(-0.18 - Math.cos(wPhase) * 0.09 * weaveScale, -0.26, coilU);
    const chanA0z = lerp(0.28 + Math.sin(wPhase) * 0.05 * weaveScale, 0.34, coilU);
    const chanA1z = lerp(-0.28 - Math.sin(wPhase) * 0.05 * weaveScale, -0.34, coilU);

    a.arm[0].rotation.set(lerp(startArmX, chanA0x, sitIn), chanA0y * sitIn, lerp(-startArmZ, chanA0z, sitIn));
    a.arm[1].rotation.set(lerp(startArmX, chanA1x, sitIn), chanA1y * sitIn, lerp(startArmZ, chanA1z, sitIn));
    if (a.forearm?.[0]) a.forearm[0].rotation.set(-0.56 * sitIn, 0, 0);
    if (a.forearm?.[1]) a.forearm[1].rotation.set(-0.56 * sitIn, 0, 0);

    if (a.cp) {
      a.cpk = (a.cpk || 0) + (0.28 - coilU * 0.04 - (a.cpk || 0)) * Math.min(1, dt * 8);
      a.cp.rotation.x = 0.1 + a.cpk + breath * 0.015;
    }
    if (a.blob) {
      a.blob.position.y = 0.014;
      a.blob.scale.setScalar(0.84 + 0.06 * sitIn);
    }
    return { sitIn, coilU };
  }

  private poseRiftEnter(
    a: AvatarRig,
    dt: number,
    enterFrac: number
  ): { pathT: number; liftOff: number; scaleMul: number; blobScale: number; visible: boolean } {
    const smooth01 = (x: number) => {
      const c = Math.max(0, Math.min(1, x));
      return c * c * (3 - 2 * c);
    };
    const riseU = smooth01(enterFrac / 0.34);
    const stepU = smooth01((enterFrac - 0.34) / 0.50);
    const dashU = smooth01((enterFrac - 0.72) / 0.18);

    const pathT = 0.08 * riseU + 0.76 * stepU + 0.16 * dashU;
    const liftOff = 0.10 * smooth01((enterFrac - 0.52) / 0.34);
    const scaleMul = 1;
    const visible = enterFrac < 0.88;

    const leg0x = lerp(lerp(lerp(-1.42, -0.42, riseU), 0.36, stepU), 0.22, dashU);
    const leg1x = lerp(lerp(lerp(-1.42, 0.24, riseU), -0.62, stepU), -0.34, dashU);
    const legSpread = lerp(0.09, 0.045, Math.min(1, riseU * 0.7 + stepU * 0.3));
    a.leg[0].rotation.x = leg0x;
    a.leg[1].rotation.x = leg1x;
    a.leg[0].rotation.z = -legSpread;
    a.leg[1].rotation.z = legSpread;

    const riseDip = Math.sin(riseU * Math.PI) * 0.03;
    const stepDip = Math.sin(stepU * Math.PI) * 0.045;
    const bodyY = lerp(lerp(lerp(-0.235, -0.09, riseU) - riseDip, -0.04, stepU) - stepDip, 0, dashU);
    const bodyX = lerp(lerp(lerp(0.19, 0.28, riseU), 0.36, stepU), 0.44, dashU);
    const bodyYaw = lerp(lerp(lerp(0, -0.08, riseU), 0.08, stepU), 0, dashU);
    if (a.body) {
      a.body.position.y = bodyY;
      a.body.rotation.set(bodyX, bodyYaw, 0);
    }

    const arm0x = lerp(lerp(lerp(-0.78, -0.2, riseU), 0.44, stepU), 0.56, dashU);
    const arm1x = lerp(lerp(lerp(-0.78, 0.26, riseU), 0.34, stepU), 0.52, dashU);
    const arm0z = lerp(lerp(lerp(0.34, -0.18, riseU), -0.26, stepU), -0.16, dashU);
    const arm1z = lerp(lerp(lerp(-0.34, 0.18, riseU), 0.26, stepU), 0.16, dashU);
    const arm0y = lerp(0.26, 0, riseU);
    const arm1y = lerp(-0.26, 0, riseU);
    a.arm[0].rotation.set(arm0x, arm0y, arm0z);
    a.arm[1].rotation.set(arm1x, arm1y, arm1z);
    const eaPose = lerp(-0.56, -0.24, Math.min(1, riseU * 0.7 + stepU * 0.3));
    if (a.forearm?.[0]) a.forearm[0].rotation.set(eaPose, 0, 0);
    if (a.forearm?.[1]) a.forearm[1].rotation.set(eaPose, 0, 0);

    if (a.cp) {
      const tgtCp = lerp(0.24, 0.52, smooth01((enterFrac - 0.2) / 0.65));
      a.cpk = (a.cpk || 0) + (tgtCp - (a.cpk || 0)) * Math.min(1, dt * 10);
      a.cp.rotation.x = 0.1 + a.cpk;
    }

    const blobScale = 0.9 * Math.max(0.18, 1 - liftOff * 2.2) * (visible ? 1 - smooth01((enterFrac - 0.72) / 0.16) * 0.65 : 0);
    if (a.blob) {
      a.blob.visible = visible;
      a.blob.position.y = 0.014 - liftOff / 0.37;
      a.blob.scale.setScalar(blobScale);
    }
    return { pathT, liftOff, scaleMul, blobScale, visible };
  }

  private koAnim(v: VillagerEntity, d: DiscipleData, a: AvatarRig, dt: number, k: number): void {
    koAnimHelper(this.getRaidRuntimeContext(), v, d, a, dt, k);
  }

  public isDiscipleOnboarding = (d?: DiscipleData | null): boolean => {
    return !!d && !!d.onboard && d.onboard.step !== 'done';
  };

  public getDiscipleHouse = (d?: DiscipleData | null): BuildingEntry | undefined => {
    if (!d?.house?.built) return undefined;
    return this.world.bl.find((b) => b.t === 46 && !b.dead && b.i === d.house!.i && b.j === d.house!.j);
  };

  public syncDiscipleHouse(v: VillagerEntity, playFx = false): void {
    const d = v.sx;
    if (!d || !d.house?.built) return;
    const ownerName = d.name || `ศิษย์ #${this.eid(v)}`;
    const existing = this.getDiscipleHouse(d);
    if (existing && !this.world.isInFountainPlaza(existing.i, existing.j)) {
      d.house.lv = Math.max(1, Math.min(5, existing.l || d.house.lv || 1));
      if (existing.l !== d.house.lv) {
        this.world.upgradeDiscipleHouse(existing.i, existing.j, d.house.lv, d.ln, ownerName);
      } else if ((existing.houseLn ?? -1) !== d.ln || existing.ownerName !== ownerName) {
        this.world.updateDiscipleHouseLineage(existing.i, existing.j, d.ln, ownerName);
        d.house.ln = d.ln;
        if (playFx) {
          this.world.fx.buildCompleteFx(existing.x, existing.z);
          this.cb.pop(existing.x, existing.z, `${LN[d.ln]?.i || '🏡'} เรือน${LN[d.ln]?.n || 'ส่วนตัว'}!`);
        }
      }
      return;
    }
    if (existing && this.world.isInFountainPlaza(existing.i, existing.j)) {
      this.world.removeDiscipleHouse(existing.i, existing.j);
    }
    const houseLv = Math.max(1, Math.min(5, d.house.lv || 1));
    const key = `${d.house.i},${d.house.j}`;
    const cell = this.world.grid[key];
    if ((!cell || cell === 1) && !this.world.isInFountainPlaza(d.house.i, d.house.j)) {
      const rebuilt = this.world.addDiscipleHouse(d.house.i, d.house.j, d.ln, ownerName, false, houseLv);
      if (rebuilt) {
        d.house.ln = d.ln;
        d.house.lv = houseLv;
        return;
      }
    }
    const alt = this.world.placePersonalHouseTile(v);
    if (alt) {
      const rebuilt = this.world.addDiscipleHouse(alt[0], alt[1], d.ln, ownerName, false, houseLv);
      if (rebuilt) {
        d.house = { i: alt[0], j: alt[1], built: true, ln: d.ln, lv: houseLv };
      }
    }
  }

  public syncAllDiscipleHouses(): void {
    for (const v of this.world.vs) {
      if (!v.wk && v.sx?.house?.built) {
        this.syncDiscipleHouse(v, false);
      }
    }
    const claimed = new Set<string>();
    for (const v of this.world.vs) {
      if (!v.wk && v.sx?.house?.built) {
        claimed.add(`${v.sx.house.i},${v.sx.house.j}`);
      }
    }
    const orphanHouses = this.world.bl.filter((b) => b.t === 46 && !claimed.has(`${b.i},${b.j}`));
    for (const ob of orphanHouses) {
      this.world.removeDiscipleHouse(ob.i, ob.j);
    }
  }

  public inRt = (v: VillagerEntity): boolean => {
    const d = v.sx;
    if (!d) return false;
    if (d.st === 'tower' && v.towerOnSect) return true;
    if (d.ceremony && !v.wk) return true;
    if (this.isDiscipleOnboarding(d)) return true;
    if (d.houseUp) return true;
    if (d.ln >= 0 && d.ln !== 5) {
      return !!(d.rt && d.rt.ph >= 0 && d.rt.ph <= 2 && d.st !== 'raid');
    }
    return !!(v.tr || v.br || v.fe || d.st === 'heal' || d.dao || d.as || d.rt?.ph === 2 || d.rt?.workMode === 'train');
  };

  private bfm(d: DiscipleData): number {
    const b = d.bf;
    let m = (d.mo || 0) > 0 ? 1.08 : 1;
    if (!b) return m;
    if (b.k === 0) m *= 1.15;
    else if (b.k === 2) m *= 1.25;
    else if (b.k === 4) m *= 1.3;
    else if (b.k === 5) m *= 1.15;
    else if (b.k === 6) m *= 1.25;
    else if (b.k === 7) m *= 1.2;
    else if (b.k === 8) m *= 1.25;
    else if (b.k === 9) m *= 1.15;
    else if (b.k === 10) m *= 1.25;
    else if (b.k === 11) m *= 1.18;
    if (b.cam) m *= 1.15;
    return m;
  }

  private bfCritBonus(d: DiscipleData): number {
    const b = d.bf;
    if (!b) return 0;
    if (b.k === 0) return 0.2;
    if (b.k === 7) return 0.1;
    if (b.k === 8) return 0.08;
    if (b.k === 10) return 0.12;
    if (b.k === 11) return 0.22;
    return 0;
  }

  private bfDmgTakenMul(d: DiscipleData): number {
    const b = d.bf;
    if (!b) return 1;
    let m = 1;
    if (b.k === 1) m *= 0.78;
    else if (b.k === 5) m *= 0.9;
    else if (b.k === 9) m *= 0.82;
    if (b.cam) m *= 0.92;
    return m;
  }

  private bfExpMul(d: DiscipleData): number {
    const b = d.bf;
    if (!b) return 1;
    return (b.k === 2 ? 1.25 : 1) * (b.cam ? 1.15 : 1);
  }

  private hsb = () =>
    (this.world.vs.some((v) => v.sx && v.sx.bf && v.sx.bf.k === 3) ? 1.3 : 1) *
    (this.world.vs.some((v) => v.sx && v.sx.bf?.cam) ? 1.15 : 1) *
    (1 +
      0.03 *
        this.world.vs.reduce(
          (sum, v) =>
            v.sx && v.sx.ln === 5 && v.sx.lv >= SKILL_UNLOCK_LVS.s2 && v.sx.st !== 'raid' && !v.sx.ko ? sum + 8 : sum,
          0
        ));

  private zoneGo(d: DiscipleData, plannedCounts?: number[]): number {
    let maxZ = 0;
    for (let zi = 1; zi < this.st.un; zi++) {
      if (d.lv >= zoneUnlockLv(zi)) maxZ = zi;
      else break;
    }
    maxZ = Math.min(this.st.un - 1, maxZ);
    if (d.ms == null) d.ms = Math.random() < 0.5 ? 1 : 0;

    const canPickZone = (zi: number): boolean => {
      if (!this.IS[zi]) return false;
      const retreat = this.zoneRetreatNeed[zi];
      if (retreat) {
        if (this.sectCP() >= retreat.needCp) {
          delete this.zoneRetreatNeed[zi];
        } else {
          return false;
        }
      }
      if (this.MN[zi].some((m) => m.hp > 0) || this.bossHP[zi].some((b) => b.hp > 0)) return true;
      let mr = 1e9;
      for (const m of this.MN[zi]) if (m.hp <= 0 && m.rs > 0) mr = Math.min(mr, m.rs);
      for (const b of this.bossHP[zi]) if (b.hp <= 0 && b.rs > 0) mr = Math.min(mr, b.rs);
      const waitLim =
        d.st === 'raid' && d.isl === zi
          ? d.ms
            ? 900
            : Math.max(20, getBossRespawnSec(zi) + 2)
          : 26;
      return mr <= waitLim;
    };

    // Never warp away mid-battle while the current island still has active enemies
    if (d.st === 'raid' && d.isl >= 0 && d.isl <= maxZ && canPickZone(d.isl)) {
      const curHasAlive =
        this.MN[d.isl].some((m) => m.hp > 0) || this.bossHP[d.isl].some((b) => b.hp > 0);
      if (curHasAlive) {
        return d.isl;
      }
    }

    const q = d.quest;
    if (q && q.cur < q.target && q.islandIdx != null) {
      if (q.kind === 'boss') {
        for (let zi = q.islandIdx; zi <= maxZ; zi++) {
          if (this.IS[zi] && !this.zoneRetreatNeed[zi] && this.bossHP[zi]?.some((b) => b.hp > 0)) {
            return zi;
          }
        }
      } else if (q.kind === 'kill') {
        const qz = Math.min(maxZ, Math.max(0, q.islandIdx));
        if (
          this.IS[qz] &&
          !this.zoneRetreatNeed[qz] &&
          (this.MN[qz].some((m) => m.hp > 0) || this.bossHP[qz].some((b) => b.hp > 0) || canPickZone(qz))
        ) {
          return qz;
        }
      }
    }

    const currentCounts =
      plannedCounts ??
      this.IS.map((_, zi) =>
        this.world.vs.reduce((cnt, w) => (!w.wk && w.sx?.st === 'raid' && w.sx.isl === zi ? cnt + 1 : cnt), 0)
      );

    // Stay on current island if it still has active targets or is the highest frontier island
    if (d.st === 'raid' && d.isl >= 0 && d.isl <= maxZ && canPickZone(d.isl)) {
      const curHasAlive =
        this.MN[d.isl].some((m) => m.hp > 0) || this.bossHP[d.isl].some((b) => b.hp > 0);
      const topHasNeed =
        d.isl < maxZ &&
        (this.MN[maxZ].some((m) => m.hp > 0) || this.bossHP[maxZ].some((b) => b.hp > 0)) &&
        (currentCounts[maxZ] || 0) === 0;
      if (curHasAlive && !topHasNeed) {
        return d.isl;
      }
      if (d.isl === maxZ) {
        return d.isl;
      }
    }

    // AI picks best unlocked island balancing frontier progression, live targets, and team spread
    let bestZ = -1;
    let bestScore = -Infinity;
    for (let zi = maxZ; zi >= 0; zi--) {
      if (!canPickZone(zi)) continue;
      const bossAlive = this.bossHP[zi]?.some((b) => b.hp > 0) ? 1 : 0;
      const mobAlive = this.MN[zi]?.some((m) => m.hp > 0) ? 1 : 0;
      const countHere = Math.max(
        0,
        (currentCounts[zi] || 0) - (d.st === 'raid' && d.isl === zi ? 1 : 0)
      );
      const score = zi * 120 + bossAlive * 90 + mobAlive * 60 - countHere * 32;
      if (score > bestScore) {
        bestScore = score;
        bestZ = zi;
      }
    }
    return bestZ;
  }

  private rtSpot(v: VillagerEntity, b: BuildingEntry | undefined, off: number) {
    const p = v.m.position;
    if (b) {
      const q = this.world.buildingFrontSpot(b.x, b.z, p, off, v, b);
      return { x: q.x, z: q.z, a: Math.atan2(b.x - q.x, b.z - q.z) };
    }
    const q = this.world.spot();
    return { x: q.x, z: q.z, a: 0 };
  }

  private Bf = (t: number) => this.world.bl.find((b) => b.t === t && !b.dead);
  private Bfs = (t: number) => this.world.bl.filter((b) => b.t === t && !b.dead);

  private collectOccupiedSpots(exclude: VillagerEntity): { x: number; z: number }[] {
    const spots: { x: number; z: number }[] = [];
    for (const q of this.world.vs) {
      if (q === exclude || q.hold) continue;
      if (q.tr) spots.push({ x: q.tr.tx, z: q.tr.tz });
      else if (q.br) spots.push({ x: q.br.x, z: q.br.z });
      else if (q.pk) spots.push({ x: q.pk.x, z: q.pk.z });
      else if (q.task?.q) spots.push({ x: q.task.q.x, z: q.task.q.z });
      else if (q.sx?.rt?.dst) spots.push({ x: q.sx.rt.dst.x, z: q.sx.rt.dst.z });
      else if (!q._mv) spots.push({ x: q.m.position.x, z: q.m.position.z });
    }
    return spots;
  }

  private countNearBuilding(b: { x: number; z: number }, exclude?: VillagerEntity): number {
    return this.world.vs.reduce((cnt, q) => {
      if (q === exclude || q.hold) return cnt;
      if (q.tr?.b === b || q.sx?.rt?.dst?.trainB === b) return cnt + 1;
      const pt = q.br || q.pk || q.task?.q || q.sx?.rt?.dst;
      if (pt && Math.hypot(pt.x - b.x, pt.z - b.z) < 1.35) return cnt + 1;
      if (!q._mv && Math.hypot(q.m.position.x - b.x, q.m.position.z - b.z) < 1.35) return cnt + 1;
      return cnt;
    }, 0);
  }

  private pickSpacedSlot(
    v: VillagerEntity,
    b: { x: number; z: number },
    rings: number[],
    minGap: number,
    occupied: { x: number; z: number }[],
    _ob = this.world.obsList(),
    ignoreTargetBuilding = true
  ): { x: number; z: number } | null {
    const slotOffset = Math.abs(this.eid(v)) % 12;
    for (let rIdx = 0; rIdx < rings.length; rIdx++) {
      const dist = rings[rIdx];
      const slots = rIdx === 0 ? 8 : 12;
      for (let s = 0; s < slots; s++) {
        const slot = (s + slotOffset) % slots;
        const ang = (slot / slots) * Math.PI * 2 + (rIdx % 2 ? Math.PI / slots : 0);
        const qx = b.x + Math.sin(ang) * dist;
        const qz = b.z + Math.cos(ang) * dist;
        if (!this.world.isWalkable(qx, qz, ignoreTargetBuilding ? 0.14 : 0.15, ignoreTargetBuilding ? b : undefined)) continue;
        if (occupied.some((sp) => Math.hypot(sp.x - qx, sp.z - qz) < minGap)) continue;
        return { x: qx, z: qz };
      }
    }
    return null;
  }

  private rtDest(v: VillagerEntity, d: DiscipleData, ph: number) {
    const OB = this.world.obsList();
    const occupiedSpots = this.collectOccupiedSpots(v);

    if (ph === 0) {
      if (d.house?.built && !this.getDiscipleHouse(d)) {
        this.syncDiscipleHouse(v, false);
      }
      const ownHouse = this.getDiscipleHouse(d);
      const dorms = this.Bfs(28);
      if (ownHouse && !ownHouse.dead) {
        const spots = this.world.getBuildingBedSpots(ownHouse, false);
        const freeOwn = spots.find((bs) => !this.world.isBedSlotBusy(ownHouse, bs.idx, v));
        const targetOwn =
          freeOwn ??
          spots.find(
            (bs) =>
              !this.world.vs.some(
                (u) =>
                  u !== v &&
                  u.riftExit?.destSt === 'heal' &&
                  u.riftExit.sleepBedB === ownHouse &&
                  (u.riftExit.sleepBedIdx ?? 0) === bs.idx
              )
          );
        if (targetOwn) {
          this.world.vacateBedSlot(ownHouse, targetOwn.idx, v);
          return {
            x: targetOwn.entryX,
            z: targetOwn.entryZ,
            k: 'sleep',
            hubX: ownHouse.x,
            hubZ: ownHouse.z,
            bedB: ownHouse,
            bedIdx: targetOwn.idx,
            entryX: targetOwn.entryX,
            entryZ: targetOwn.entryZ,
            bedX: targetOwn.sleepX,
            bedZ: targetOwn.sleepZ,
            bedYaw: targetOwn.bedYaw,
            bedY: targetOwn.topY,
          };
        }
      }
      const bedBuildings = [...dorms, ...this.Bfs(46).filter((b) => b !== ownHouse)].filter(
        (b): b is BuildingEntry => !!b && !b.dead
      );
      for (const b of bedBuildings) {
        const freeBed = this.world.getBuildingBedSpots(b, false).find((bs) => !this.world.isBedSlotBusy(b, bs.idx, v));
        if (freeBed) {
          return {
            x: freeBed.entryX,
            z: freeBed.entryZ,
            k: 'sleep',
            hubX: b.x,
            hubZ: b.z,
            bedB: b,
            bedIdx: freeBed.idx,
            entryX: freeBed.entryX,
            entryZ: freeBed.entryZ,
            bedX: freeBed.sleepX,
            bedZ: freeBed.sleepZ,
            bedYaw: freeBed.bedYaw,
            bedY: freeBed.topY,
          };
        }
      }
      const fountainHub = { x: this.world.FX, z: this.world.FZ };
      const ceremonyActive = !!this.world.ceremonyZone;
      const outerR = Math.max(1.28, (this.world.ceremonyZone?.r ?? 1.24) + 0.14);
      const rings = ceremonyActive ? [outerR, outerR + 0.24] : [0.84, 1.08, 1.3];
      const slot = this.pickSpacedSlot(v, fountainHub, rings, 0.44, occupiedSpots, OB, false);
      if (slot && !this.world.onRiver(slot.x, slot.z, 0.14)) {
        return { x: slot.x, z: slot.z, k: 'sit', hubX: fountainHub.x, hubZ: fountainHub.z };
      }
      const hosp = this.Bfs(39);
      const fallbackB = hosp[0] || ownHouse || fountainHub;
      const fbSlot = this.pickSpacedSlot(v, fallbackB, [0.76, 0.98], 0.44, occupiedSpots, OB);
      if (fbSlot) return { x: fbSlot.x, z: fbSlot.z, k: 'sit', hubX: fallbackB.x, hubZ: fallbackB.z };
      const s = this.world.sideSpot(fountainHub.x, fountainHub.z, v.m.position, 0.96, v);
      return { x: s.x, z: s.z, k: 'sit', hubX: fountainHub.x, hubZ: fountainHub.z };
    }
    if (ph === 2) {
      const spotClear = (qx: number, qz: number) =>
        this.world.onLand(qx, qz) &&
        !this.world.onRiver(qx, qz, 0.12) &&
        !OB.some((o) => Math.abs(qx - o[0]) < o[2] + 0.16 && Math.abs(qz - o[1]) < o[3] + 0.16);

      const ownHouse = this.getDiscipleHouse(d);
      const bedCandidates: BuildingEntry[] = [];
      const seenBedB = new Set<BuildingEntry>();
      const addBedB = (b?: BuildingEntry | null) => {
        if (!b || b.dead || seenBedB.has(b)) return;
        seenBedB.add(b);
        bedCandidates.push(b);
      };
      if (ownHouse && Math.random() < 0.78) addBedB(ownHouse);
      if (Math.random() < (ownHouse ? 0.45 : 0.74)) {
        for (const dorm of this.Bfs(28)) addBedB(dorm);
      }
      for (const b of bedCandidates) {
        const freeBed = this.world
          .getBuildingBedSpots(b, false)
          .find((bs) => !this.world.isBedSlotBusy(b, bs.idx, v));
        if (freeBed) {
          return {
            x: freeBed.entryX,
            z: freeBed.entryZ,
            k: 'sleep',
            hubX: b.x,
            hubZ: b.z,
            bedB: b,
            bedIdx: freeBed.idx,
            entryX: freeBed.entryX,
            entryZ: freeBed.entryZ,
            bedX: freeBed.sleepX,
            bedZ: freeBed.sleepZ,
            bedYaw: freeBed.bedYaw,
            bedY: freeBed.topY,
          };
        }
      }
      if (ownHouse && Math.random() < 0.48) {
        const homeSlot = this.world.buildingFrontSpot(ownHouse.x, ownHouse.z, v.m.position, 0.55, v, ownHouse);
        if (spotClear(homeSlot.x, homeSlot.z) || this.world.isWalkable(homeSlot.x, homeSlot.z, 0.12, ownHouse)) {
          return { x: homeSlot.x, z: homeSlot.z, k: Math.random() < 0.58 ? 'sit' : 'look', hubX: ownHouse.x, hubZ: ownHouse.z };
        }
      }

      const teaPeers = this.world.vs.filter(
        (u) => u !== v && !u.hold && u.br && (u.br.k === 'teachat' || (u.sx?.rt?.ph === 2 && u.sx.st !== 'heal'))
      );
      const tv = this.world.getTavernInfo();
      const hubBuildings = [25, 19, 21, 24, 8].flatMap((t) => this.Bfs(t));
      const allHubs: { x: number; z: number; b?: BuildingEntry }[] = [];
      if (tv) allHubs.push({ x: tv.x, z: tv.z });
      for (const hb of hubBuildings) allHubs.push({ x: hb.x, z: hb.z, b: hb });
      if (!allHubs.length) allHubs.push({ x: this.world.FX, z: this.world.FZ });
      const sortedHubs = allHubs.slice().sort((a, b) => this.countNearBuilding(a, v) - this.countNearBuilding(b, v));

      const anchor = teaPeers.find((u) => u.br && !u.br.p && this.countNearBuilding({ x: u.br.hubX ?? u.br.x, z: u.br.hubZ ?? u.br.z }, v) < 5) || null;
      const chosenHub =
        anchor && anchor.br?.hubX != null && anchor.br?.hubZ != null
          ? { x: anchor.br.hubX, z: anchor.br.hubZ }
          : sortedHubs[0];
      const hubX = chosenHub.x;
      const hubZ = chosenHub.z;

      if (anchor?.br) {
        const ax = anchor.br.x;
        const az = anchor.br.z;
        for (let ring = 0; ring < 2; ring++) {
          const dist = 0.56 + ring * 0.22;
          const baseAng = Math.atan2(hubZ - az, hubX - ax);
          for (let k = 0; k < 8; k++) {
            const ang = baseAng + (k - 3.5) * 0.68;
            const qx = ax + Math.cos(ang) * dist;
            const qz = az + Math.sin(ang) * dist;
            if (!spotClear(qx, qz)) continue;
            const clash = occupiedSpots.some((sp) => Math.hypot(sp.x - qx, sp.z - qz) < 0.44);
            if (!clash) {
              if (!anchor.br.p) anchor.br.p = v;
              return { x: qx, z: qz, k: 'teachat', p: anchor, hubX, hubZ };
            }
          }
        }
      }

      for (const hub of sortedHubs) {
        if (this.world.getBuildingFrontYaw(hub.x, hub.z, hub.b) != null) {
          const fq = this.world.buildingFrontSpot(hub.x, hub.z, v.m.position, 0.62, v, hub.b);
          const clashF = occupiedSpots.some((sp) => Math.hypot(sp.x - fq.x, sp.z - fq.z) < 0.26);
          if (!clashF && this.world.isWalkable(fq.x, fq.z, 0.12, { x: hub.x, z: hub.z })) {
            if (anchor?.br && !anchor.br.p) anchor.br.p = v;
            return { x: fq.x, z: fq.z, k: 'teachat', p: anchor || undefined, hubX: hub.x, hubZ: hub.z };
          }
        }
      }

      for (const hub of sortedHubs) {
        for (let ring = 0; ring < 3; ring++) {
          const dist = 0.64 + ring * 0.22;
          const slots = ring === 0 ? 8 : 12;
          const slotOffset = Math.abs(this.eid(v)) % slots;
          for (let s = 0; s < slots; s++) {
            const slot = (s + slotOffset) % slots;
            const ang = (slot / slots) * Math.PI * 2 + ring * 0.35;
            const qx = hub.x + Math.cos(ang) * dist;
            const qz = hub.z + Math.sin(ang) * dist;
            if (!spotClear(qx, qz)) continue;
            const clash = occupiedSpots.some((sp) => Math.hypot(sp.x - qx, sp.z - qz) < 0.44);
            if (!clash) {
              if (anchor?.br && !anchor.br.p) anchor.br.p = v;
              return { x: qx, z: qz, k: 'teachat', p: anchor || undefined, hubX: hub.x, hubZ: hub.z };
            }
          }
        }
      }

      const fallbackBuilding = sortedHubs[0].b || hubBuildings[0];
      const s = this.rtSpot(v, fallbackBuilding, 0.62);
      if (anchor?.br && !anchor.br.p) anchor.br.p = v;
      return { x: s.x, z: s.z, k: 'teachat', p: anchor || undefined, hubX, hubZ };
    }

    // Distribute trainees across all uniform South training dummies (t = 44) by lowest occupancy
    const countTraineesAt = (b: BuildingEntry) =>
      this.world.vs.reduce((cnt, q) => {
        if (q === v || q.hold || !q.sx) return cnt;
        if (q.tr?.b === b || q.sx.rt?.dst?.trainB === b) return cnt + 1;
        return cnt;
      }, 0);

    const wProfTrain = getWeaponCombatProfile(d);
    const candidateArenas = this.Bfs(44).sort((a, b) => countTraineesAt(a) - countTraineesAt(b));
    const trainOff = wProfTrain.isRanged ? 0.68 : 0.45;
    const slotRings = wProfTrain.isRanged ? [0.68, 0.88, 1.04] : [0.50, 0.70, 0.88];

    const pickTrainSlot = (b: BuildingEntry) => {
      const fq = this.world.buildingFrontSpot(b.x, b.z, v.m.position, trainOff, v, b);
      if (
        this.world.isWalkable(fq.x, fq.z, 0.12, b) &&
        !occupiedSpots.some((sp) => Math.hypot(sp.x - fq.x, sp.z - fq.z) < 0.28)
      ) {
        return fq;
      }
      return this.pickSpacedSlot(v, b, slotRings, 0.42, occupiedSpots, OB, false);
    };

    const arenaB = candidateArenas[0];
    if (candidateArenas.length && (d.ln === 5 || d.rt?.workMode === 'train' || Math.random() < 0.86)) {
      for (const b of candidateArenas) {
        if (countTraineesAt(b) >= 3 && candidateArenas.some((alt) => countTraineesAt(alt) < 2)) continue;
        const chosen = pickTrainSlot(b);
        if (chosen) {
          return { x: chosen.x, z: chosen.z, k: 'train', trainB: b };
        }
      }
    }

    const secMap: Record<string, [number, string][]> = {
      '-1': [[31, 'sit'], [33, 'look'], [28, 'stretch'], [35, 'pk']],
      '0': [[38, 'look']],
      '1': [[35, 'pk'], [38, 'stretch']],
      '2': [[33, 'sit'], [37, 'look']],
      '3': [[37, 'look'], [35, 'pk']],
      '4': [[38, 'sit']],
      '5': [[4, 'look'], [35, 'pk'], [36, 'look']],
      '6': [[38, 'look'], [35, 'stretch']],
      '7': [[38, 'look'], [31, 'stretch']],
      '8': [[38, 'sit'], [36, 'look']],
      '9': [[33, 'sit'], [37, 'look']],
      '10': [[31, 'stretch'], [35, 'pk']],
      '11': [[33, 'look'], [38, 'look']],
    };
    const L = secMap[String(d.ln < 0 ? -1 : d.ln)] || [];
    const ok: [BuildingEntry, string][] = [];
    for (const [t, k] of L) {
      for (const b of this.Bfs(t)) ok.push([b, k]);
    }
    if (ok.length) {
      ok.sort((a, b) => this.countNearBuilding(a[0], v) - this.countNearBuilding(b[0], v));
      for (const [b, k] of ok) {
        const distOff = b.t === 35 ? 0.53 : 0.59;
        const fq = this.world.buildingFrontSpot(b.x, b.z, v.m.position, distOff, v, b);
        const fqValid =
          this.world.isWalkable(fq.x, fq.z, 0.12, b) &&
          !occupiedSpots.some((sp) => Math.hypot(sp.x - fq.x, sp.z - fq.z) < 0.26);
        const chosen = fqValid ? fq : this.pickSpacedSlot(v, b, [distOff, 0.78, 0.96], 0.42, occupiedSpots, OB);
        if (chosen) {
          return {
            x: chosen.x,
            z: chosen.z,
            a: Math.atan2(b.x - chosen.x, b.z - chosen.z),
            k: k === 'pk' ? 'look' : k,
            pk: k === 'pk',
            hubX: b.x,
            hubZ: b.z,
          };
        }
      }
      const [b, k] = ok[0];
      const s = this.rtSpot(v, b, b.t === 35 ? 0.53 : 0.59);
      return { x: s.x, z: s.z, a: s.a, k: k === 'pk' ? 'look' : k, pk: k === 'pk', hubX: b.x, hubZ: b.z };
    }
    if (arenaB) {
      for (const b of candidateArenas) {
        const chosen = pickTrainSlot(b);
        if (chosen) return { x: chosen.x, z: chosen.z, k: 'train', trainB: b };
      }
      const s = this.rtSpot(v, arenaB, trainOff);
      return { x: s.x, z: s.z, k: 'train', trainB: arenaB };
    }
    const s = this.rtSpot(v, undefined, 0.64);
    return { x: s.x, z: s.z, k: 'look' };
  }

  private rtGo(v: VillagerEntity, d: DiscipleData, r: NonNullable<DiscipleData['rt']>): void {
    if (r.dst?.trainB && (r.dst.trainB.dead || !r.dst.trainB.m?.isObject3D)) {
      r.dst = null;
    }
    if (r.dst?.bedB && (r.dst.bedB.dead || !r.dst.bedB.m?.isObject3D)) {
      r.dst = null;
    }
    if (!r.dst) r.dst = this.rtDest(v, d, r.ph);
    const q = r.dst;
    if (v.tr || v.br || v.bedExit || v.pk || v.job || v.carry) return;
    if (q.trainB) {
      v.tr = {
        ln: d.ln,
        b: q.trainB,
        tx: q.x,
        tz: q.z,
        t: 0,
        cd: 0,
        swt: 0,
        swD: 0.4,
        cb: 0,
        ci: 0,
        dr: 0,
        readyT: rnd(0.55, 0.85),
        comboPause: 0,
      };
    } else if (q.pk) {
      v.pk = { x: q.x, z: q.z, a: q.a, t: 0, to: 14, sl: 0, td: 1 };
    } else if (q.k === 'sleep') {
      v.br = {
        k: 'sleep',
        x: q.x,
        z: q.z,
        entryX: q.entryX,
        entryZ: q.entryZ,
        bedX: q.bedX,
        bedZ: q.bedZ,
        bedYaw: q.bedYaw,
        bedY: q.bedY,
        bedB: q.bedB,
        bedIdx: q.bedIdx,
        entered: false,
        t: 0,
        d: 999,
        to: 20,
        p: q.p,
        hubX: q.hubX,
        hubZ: q.hubZ,
        o: (Math.random() * 5) | 0,
      };
    } else {
      v.br = {
        k: q.k,
        x: q.x,
        z: q.z,
        t: 0,
        d: 999,
        to: 12,
        p: q.p,
        hubX: q.hubX,
        hubZ: q.hubZ,
        o: (Math.random() * 5) | 0,
      };
    }
    v.task = null;
    v.w = v.n = 0;
  }

  private rtNext(v: VillagerEntity, r: NonNullable<DiscipleData['rt']>, ph: number, t: number): void {
    r.ph = ph;
    r.t = t;
    r.dst = null;
    v.tr = null;
    v.zt = null;
    v.zp = null;
    this.world.brEnd(v);
    v.pk = null;
  }

  private rtTick(v: VillagerEntity, d: DiscipleData, tea: number, aiWantsRaid = false): void {
    const mhp = this.maxHpOf(d);
    const isSectWorker = d.ln < 0 || d.ln === 5;
    if (!d.rt) {
      if (d.hp < mhp * 0.6 && d.st !== 'heal') d.st = 'heal';
      d.rt = {
        ph: d.st === 'heal' ? 0 : 1,
        t: rnd(38, 56),
        w: 0,
        cam: 0,
        workMode: isSectWorker ? 'work' : undefined,
        workT: isSectWorker ? (d.ln === 5 ? rnd(48, 66) : rnd(26, 36)) : undefined,
      };
    }
    const r = d.rt;
    const p = v.m.position;
    if (d.st === 'heal') {
      if (r.ph !== 0) {
        this.rtNext(v, r, 0, 0);
        r.cam = 0;
        d.bf = null;
      }
      this.rtGo(v, d, r);
      return;
    }
    const q = d.quest;
    const hasQuest = !!(q && q.cur < q.target);
    const hasGatherQuest =
      hasQuest && (q!.kind === 'wood' || q!.kind === 'stone' || q!.kind === 'water' || q!.kind === 'herb');
    const hasCombatQuest = hasQuest && (q!.kind === 'kill' || q!.kind === 'boss');
    const canRaidQuestNow =
      hasCombatQuest &&
      d.ln >= 0 &&
      d.ln !== 5 &&
      !!this.st.raid &&
      this.IS.length > 0 &&
      d.lv >= 5 &&
      d.hp >= mhp * 0.72 &&
      this.zoneGo(d) >= 0;
    const canAiDeployNow =
      canRaidQuestNow ||
      (aiWantsRaid &&
        !hasGatherQuest &&
        d.ln >= 0 &&
        d.ln !== 5 &&
        !!this.st.raid &&
        !this.st.rest &&
        this.IS.length > 0 &&
        d.lv >= 5 &&
        d.hp >= mhp * 0.76 &&
        this.zoneGo(d) >= 0);

    if (r.ph === 0) {
      r.workMode = isSectWorker ? 'work' : undefined;
      r.workT = isSectWorker ? (d.ln === 5 ? rnd(48, 66) : rnd(26, 36)) : undefined;
      this.rtNext(v, r, 1, canAiDeployNow ? 4 : rnd(38, 56));
    }
    if (r.ph === 1 || r.ph === 2) {
      r.t -= 1;
      if (r.ph === 2 && tea >= 3) r.cam = 1;
      if (r.ph === 1 && isSectWorker) {
        if (!r.workMode) r.workMode = 'work';
        if (r.workT == null) r.workT = d.ln === 5 ? rnd(48, 66) : rnd(26, 36);
        if (hasGatherQuest) {
          if (r.workMode !== 'work') {
            r.workMode = 'work';
            r.workT = d.ln === 5 ? rnd(48, 66) : rnd(26, 36);
            r.dst = null;
            v.tr = null;
            v.zt = null;
            v.zp = null;
          }
          if (r.t < 15) r.t = 30;
          return;
        }
        if (!v.job && !v.carry && !v.fe && !(r.workMode === 'train' && v.tr && v.tr.t <= 0)) {
          r.workT -= 1;
          if (r.workT <= 0) {
            if (r.workMode === 'work') {
              r.workMode = 'train';
              r.workT = d.ln === 5 ? rnd(16, 20) : rnd(18, 24);
              r.dst = null;
              v.task = null;
              v.pk = null;
              v.w = v.n = 0;
            } else {
              r.workMode = 'work';
              r.workT = d.ln === 5 ? rnd(48, 66) : rnd(26, 36);
              r.dst = null;
              v.tr = null;
              v.zt = null;
              v.zp = null;
              v.postCombatPauseT = Math.max(v.postCombatPauseT || 0, 1.85);
              v.st = 0;
              v._arrived = true;
            }
          }
        }
        if (r.t <= 0 && !v.carry && !v.job && !v.fe) {
          d.bf = { k: d.ln < 0 ? 0 : d.ln };
          this.cb.pop(p.x, p.z, d.ln >= 0 ? '✨ ' + BN[d.ln] : '📈 ขยันทำงาน');
          r.workMode = 'work';
          r.workT = d.ln === 5 ? rnd(48, 66) : rnd(26, 36);
          this.rtNext(v, r, 2, rnd(16, 22));
          return;
        }
        if (r.workMode === 'train' && !v.job && !v.carry && !v.fe) {
          this.rtGo(v, d, r);
        }
        return;
      }

      if (canAiDeployNow && (r.ph === 2 || (r.ph === 1 && r.t > 5))) {
        if (r.ph === 2) {
          this.rtNext(v, r, 3, 0);
          r.w = 0;
          return;
        }
        r.t = 5;
      }

      if (r.t > 0) {
        this.rtGo(v, d, r);
        if (r.ph === 2 && v.br?.k === 'teachat' && !v.br.p) {
          const mate = this.world.vs.find(
            (u) =>
              u !== v &&
              !u.hold &&
              u.sx?.rt?.ph === 2 &&
              u.br &&
              Math.hypot(u.m.position.x - p.x, u.m.position.z - p.z) < 1.8
          );
          if (mate?.br) {
            v.br.p = mate;
            if (!mate.br.p) mate.br.p = v;
          }
        }
        if (r.ph === 2 && Math.random() < 0.25) this.cb.pop(p.x, p.z, pick(['🍵', '💬', '😊']));
        return;
      }
      if (r.ph === 1) {
        const prevCam = d.bf?.cam;
        d.bf = { k: d.ln < 0 ? 0 : d.ln, ...(prevCam ? { cam: prevCam } : {}) };
        this.cb.pop(p.x, p.z, d.ln >= 0 ? '✨ ' + BN[d.ln] : '📈');
        if (canAiDeployNow) {
          this.rtNext(v, r, 3, 0);
          r.w = 0;
        } else {
          this.rtNext(v, r, 2, rnd(14, 22));
        }
        if (!d.dao && !d.as && d.st === 'home' && Math.random() < 0.05) {
          d.dao = { t: 15 };
          this.cb.pop(p.x, p.z, '✨ ตาแจ้งเห็นธรรม');
        }
      } else {
        if (r.cam) {
          d.bf = d.bf || { k: d.ln < 0 ? 0 : d.ln };
          d.bf.cam = 1;
          this.cb.pop(p.x, p.z, '🤝 ร่วมแรงร่วมใจ');
        }
        if (d.ln < 0) {
          r.workMode = 'work';
          r.workT = rnd(26, 36);
          this.rtNext(v, r, 1, rnd(46, 68));
        } else {
          this.rtNext(v, r, 3, 0);
        }
        r.w = 0;
        if (!d.dao && !d.as && d.st === 'home' && Math.random() < 0.05) {
          d.dao = { t: 15 };
          this.cb.pop(p.x, p.z, '✨ ตาแจ้งเห็นธรรม');
        }
      }
      return;
    }
    if (r.ph === 3 && ++r.w > 6) {
      r.cam = 0;
      this.rtNext(v, r, 1, rnd(42, 62));
    }
  }

  public advanceDiscipleQuest(
    v: VillagerEntity,
    kind: DiscipleQuestKind,
    delta = 1,
    islandIdx?: number
  ): void {
    const d = v.sx;
    if (!d || delta <= 0) return;
    const hasFarm = this.hasSectFarm();
    const q = ensureDiscipleQuest(d, Math.max(1, this.st?.un || 1), { hasFarm });
    if (q.kind !== kind) return;
    if (q.islandIdx != null && islandIdx != null && islandIdx < q.islandIdx) return;
    if (q.cur >= q.target) return;
    const prev = q.cur;
    q.cur = Math.min(q.target, q.cur + delta);
    if (prev < q.target && q.cur >= q.target) {
      const bonus = getDiscipleQuestBonus(d.lv);
      const coinBonus = q.rewardGems ?? bonus.gems;
      if (coinBonus > 0) this.cb.addGems(coinBonus);
      this.cb.pop(v.m.position.x, v.m.position.z, `✅ ภารกิจครบ! +${bonus.exp} EXP +${coinBonus}🪙`);
      this.grantDiscipleExp(v, bonus.exp);
    }
  }

  public rerollDiscipleQuest(vsIdx: number): boolean {
    const v = this.world.vs[vsIdx];
    const d = v && !v.wk ? v.sx : null;
    if (!d) return false;
    if (d.lv >= CP[d.t]) return false;
    if (d.lv >= 5 && d.lv < 8 && d.ln >= 0 && d.ln !== 5) return false;
    const hasFarm = this.hasSectFarm();
    const cur = ensureDiscipleQuest(d, Math.max(1, this.st?.un || 1), { hasFarm });
    if (cur.cur >= cur.target) return false;
    const cost = cur.rerolled ? 5 : 0;
    if (cost > 0 && this.cb.getGems() < cost) {
      this.cb.toast(`🪙 เหรียญไม่พอสำหรับเปลี่ยนภารกิจ (ต้องใช้ ${cost}🪙)`);
      return false;
    }
    if (cost > 0) this.cb.addGems(-cost);
    const next = rollDisciplePersonalQuest(d, Math.max(1, this.st?.un || 1), {
      hasFarm,
      prevKind: cur.kind,
      forceSwitch: true,
      prevTitle: cur.title,
    });
    next.rerolled = true;
    d.quest = next;
    this.cb.sfx('ui');
    this.cb.onUiSync();
    return true;
  }

  public grantDiscipleExp(v: VillagerEntity, gain: number): void {
    const d = v.sx;
    if (!d || gain < 0) return;
    if (d.lv >= CP[d.t]) {
      if (d.t < 4) {
        const selfNeed = this.getSelfBreakthroughNeed(d);
        d.ex = Math.min(selfNeed, (d.ex || 0) + gain);
        if (this.st.au[1]) this.tryAutoBreakthrough(v);
      }
      return;
    }
    const hasFarm = this.hasSectFarm();
    const q = ensureDiscipleQuest(d, Math.max(1, this.st?.un || 1), { hasFarm });
    d.ex += gain;
    let levelsGained = 0;
    while (d.lv < CP[d.t]) {
      const need = getDiscipleExpNeed(d.lv);
      const curQuest = ensureDiscipleQuest(d, Math.max(1, this.st?.un || 1), { hasFarm });
      const questDone = curQuest.cur >= curQuest.target;
      if (d.ex < need || !questDone) {
        if (!questDone && d.ex > need) {
          d.ex = need;
        }
        break;
      }
      d.ex -= need;
      d.lv++;
      levelsGained++;
      const growthMul = DISCIPLE_GRADE_META[(d.r ?? 0) as DiscipleGrade]?.growthMul ?? 1;
      (d.ln < 0 ? [24, 3, 2, 2, 3] : LN[d.ln].g).forEach((x, k) => {
        d.s[k] = Math.round(((d.s[k] || 0) + x * growthMul) * 10) / 10;
      });
      d.quest = rollDisciplePersonalQuest(d, Math.max(1, this.st?.un || 1), {
        hasFarm,
        prevKind: curQuest.kind,
      });
      if (d.lv >= 5 && d.ln < 0 && !this.isDiscipleOnboarding(d)) {
        this.autoAwakenDiscipleLineage(v);
      }
    }
    if (levelsGained > 0) {
      this.cb.sfx('lvl', v.m.position.x, v.m.position.z, { vol: 0.55, pitch: 1.08 });
      this.cb.pop(v.m.position.x, v.m.position.z, `⬆️ Lv.${d.lv}!`);
      this.recordSectProgress('exp', levelsGained);
    }
    if (d.lv >= 5 && d.ln < 0 && !d.ceremony && !this.isDiscipleOnboarding(d)) {
      this.autoAwakenDiscipleLineage(v);
    }
    if (d.t < 4 && d.lv >= CP[d.t]) {
      if (this.st.au[1]) this.tryAutoBreakthrough(v);
      return;
    }
    if (levelsGained === 0 && q.cur >= q.target && d.ex >= getDiscipleExpNeed(d.lv)) {
      d.ex = Math.min(d.ex, getDiscipleExpNeed(d.lv));
    }
  }

  public onDiscipleChore(
    v: VillagerEntity,
    kind: 'gather' | 'deliver' | 'farm' | 'buildTick' | 'build',
    amount = 1,
    resourceType?: number
  ): void {
    if (v.wk === 1) {
      const ws = v.wStats;
      if (ws) {
        const prevSpec = ws.specialty || 'novice';
        const prevLv = ws.specialtyLv || 0;
        const baseG = ws.baseGatherSpd ?? ws.gatherSpd ?? 1;
        const baseB = ws.baseBuildSpd ?? ws.buildSpd ?? 1;
        const baseM = ws.baseMoveSpd ?? ws.moveSpd ?? 1;
        const baseE = ws.baseEndurance ?? ws.endurance ?? 1;
        if (ws.baseGatherSpd == null) ws.baseGatherSpd = baseG;
        if (ws.baseBuildSpd == null) ws.baseBuildSpd = baseB;
        if (ws.baseMoveSpd == null) ws.baseMoveSpd = baseM;
        if (ws.baseEndurance == null) ws.baseEndurance = baseE;

        const bump = (cur: number, add: number, cap: number) =>
          +Math.min(cap, cur + add).toFixed(4);
        const capG = Math.min(2.2, baseG + 0.45);
        const capB = Math.min(2.2, baseB + 0.45);
        const capE = Math.min(2.2, baseE + 0.45);

        if (kind === 'farm') {
          ws.expFarm = (ws.expFarm || 0) + 3.5;
          ws.gathered = (ws.gathered || 0) + 1;
          ws.gatherSpd = bump(ws.gatherSpd || baseG, 0.0015, capG);
          ws.endurance = bump(ws.endurance || baseE, 0.001, capE);
          this.cb.addGems(1);
          this.recordSectProgress('farm', 1);
        } else if (kind === 'gather') {
          if (resourceType === 0) ws.expWood = (ws.expWood || 0) + 2.2;
          else if (resourceType === 2) ws.expFarm = (ws.expFarm || 0) + 2.2;
          else ws.expMine = (ws.expMine || 0) + 2.2;
          ws.gatherSpd = bump(ws.gatherSpd || baseG, 0.0015, capG);
          ws.endurance = bump(ws.endurance || baseE, 0.001, capE);
        } else if (kind === 'deliver') {
          ws.trips = (ws.trips || 0) + 1;
          ws.gathered = (ws.gathered || 0) + Math.max(1, Math.round(amount));
          if (resourceType === 0) ws.expWood = (ws.expWood || 0) + 3.8;
          else if (resourceType === 2) ws.expFarm = (ws.expFarm || 0) + 3.8;
          else ws.expMine = (ws.expMine || 0) + 3.8;
          ws.gatherSpd = bump(ws.gatherSpd || baseG, 0.0025, capG);
          ws.moveSpd = baseM;
          ws.endurance = bump(ws.endurance || baseE, 0.0025, capE);
          this.cb.addGems(1);
          this.recordSectProgress(resourceType === 2 ? 'farm' : 'gather', 1);
        } else if (kind === 'buildTick') {
          ws.expBuild = (ws.expBuild || 0) + 1.2;
          ws.buildSpd = bump(ws.buildSpd || baseB, 0.0008, capB);
        } else if (kind === 'build') {
          ws.built = (ws.built || 0) + 1;
          ws.expBuild = (ws.expBuild || 0) + 7.5;
          ws.buildSpd = bump(ws.buildSpd || baseB, 0.006, capB);
          ws.endurance = bump(ws.endurance || baseE, 0.004, capE);
          this.cb.addGems(2);
          this.recordSectProgress('build', 1);
        }

        const nextMaxSt = Math.max(80, Math.round(115 * (ws.endurance || 1)));
        const oldMaxSt = v.maxStamina || nextMaxSt;
        v.maxStamina = nextMaxSt;
        if (nextMaxSt > oldMaxSt && typeof v.stamina === 'number') {
          v.stamina = Math.min(nextMaxSt, v.stamina + (nextMaxSt - oldMaxSt));
        }

        const nextSpec = computeWorkerSpecialty(ws);
        ws.specialty = nextSpec.specialty;
        ws.specialtyLv = nextSpec.specialtyLv;
        if (nextSpec.specialty !== prevSpec || nextSpec.specialtyLv > prevLv) {
          setVillagerBackpack(v.m.userData, nextSpec.specialty);
          const sm = WORKER_SPECIALTIES[nextSpec.specialty];
          this.cb.pop(v.m.position.x, v.m.position.z, `${sm.icon} ${sm.name}!`);
        }
      }
      return;
    }

    const d = v.sx;
    if (!d) return;
    const isNovice = d.ln < 0;
    const el = this.world.vs.filter((q) => q.sx && q.sx.lv >= 100).length;
    const mult = (1 + 0.05 * el + 0.1 * gf(this.BL(37)) + 0.08 * (this.st.tomb || 0)) * this.dq();
    const tierMul = 1 + 0.1 * Math.max(0, d.t || 0);
    let baseExp = 0;
    if (kind === 'gather') baseExp = isNovice ? 3.0 : 1.1;
    else if (kind === 'deliver') baseExp = (isNovice ? 4.5 : 1.8) + Math.min(2.2, amount * 0.55);
    else if (kind === 'farm') baseExp = isNovice ? 4.5 : 2.0;
    else if (kind === 'buildTick') baseExp = isNovice ? 0.9 : 0.35;
    else if (kind === 'build') baseExp = isNovice ? 7.0 : 2.8;

    const mapResKind = (rt?: number): DiscipleQuestKind | null => {
      if (rt === 0) return 'wood';
      if (rt === 1 || rt === 3) return 'stone';
      if (rt === 2) return 'herb';
      if (rt === 4) return 'water';
      return null;
    };
    if (kind === 'farm') {
      this.advanceDiscipleQuest(v, 'herb', Math.max(1, Math.round(amount)));
      this.cb.addGems(1);
      this.recordSectProgress('farm', 1);
    } else if (kind === 'gather') {
      const qk = mapResKind(resourceType);
      if (qk) this.advanceDiscipleQuest(v, qk, 1);
    } else if (kind === 'deliver') {
      const qk = mapResKind(resourceType);
      const extra = Math.max(0, Math.round(amount) - 1);
      if (qk && extra > 0) this.advanceDiscipleQuest(v, qk, extra);
      this.cb.addGems(1);
      this.recordSectProgress(resourceType === 2 ? 'farm' : 'gather', 1);
    } else if (kind === 'build') {
      this.cb.addGems(1);
      this.recordSectProgress('build', 1);
    }

    const gain = baseExp * tierMul * mult;
    this.grantDiscipleExp(v, gain);
    if (kind === 'deliver' || kind === 'build') {
      this.cb.pop(v.m.position.x, v.m.position.z, `+EXP +1🪙`);
    }
  }

  private addCombatDmg(d: DiscipleData, amt: number): void {
    if (!Number.isFinite(amt) || amt <= 0) return;
    const cs = (d.cStats ||= { dmg: 0, taken: 0, heal: 0, combatSec: 0 });
    cs.dmg += amt;
  }

  private addCombatTaken(d: DiscipleData, amt: number): void {
    if (!Number.isFinite(amt) || amt <= 0) return;
    const cs = (d.cStats ||= { dmg: 0, taken: 0, heal: 0, combatSec: 0 });
    cs.taken += amt;
  }

  private addCombatHeal(d: DiscipleData, amt: number): void {
    if (!Number.isFinite(amt) || amt <= 0) return;
    const cs = (d.cStats ||= { dmg: 0, taken: 0, heal: 0, combatSec: 0 });
    cs.heal += amt;
  }

  private addCombatTime(d: DiscipleData, sec: number): void {
    if (!Number.isFinite(sec) || sec <= 0) return;
    const cs = (d.cStats ||= { dmg: 0, taken: 0, heal: 0, combatSec: 0 });
    cs.combatSec = (cs.combatSec || 0) + sec;
  }

  public clearZoneRetreats(): void {
    this.zoneRetreatNeed = {};
  }

  public resetCombatStats(): void {
    for (const v of this.world.vs) {
      if (v.sx) {
        v.sx.cStats = { dmg: 0, taken: 0, heal: 0, combatSec: 0 };
      }
    }
    this.cb.onUiSync();
  }

  private kn(
    v: VillagerEntity,
    x: number,
    attacker?: { kind: 'boss'; zi: number; bi?: number } | { kind: 'minion'; zi: number; mk: number }
  ): void {
    const d = v.sx;
    if (!d || d.st !== 'raid' || d.ko || v.retWarp || v.riftExit || v.raidWarp) return;
    const mcHit = this.world.manualControl;
    if (mcHit.active && mcHit.dashT > 0 && mcHit.vsIdx === this.world.vs.indexOf(v)) {
      if (this.v === 1 && !this.FAR) {
        this.world.fx.jumpWind(v.m.position.x, v.m.position.y + 0.05, v.m.position.z, 0x9ef6ff, 0.56, 'takeoff');
        this.cb.dmg(v.m.position.x, v.m.position.y + 0.96, v.m.position.z, '💨 พริ้วหลบ 0', 'skill');
      }
      return;
    }
    const a = v.av2;
    const defProf = this.getDiscipleDefenseProfile(d);
    const px = v.m.position.x;
    const py = v.m.position.y;
    const pz = v.m.position.z;
    const isRaidVis = this.v === 1 && !this.FAR;

    let guardBroken = false;
    if ((a?.guardT || 0) > 0 || (v.guardT || 0) > 0) {
      if (a) {
        a.guardT = 0;
        a.guardFxCd = 0;
        a.guardCd = defProf.guardCd;
        a.guardCdMax = defProf.guardCd;
      }
      v.guardT = 0;
      v.guardCd = defProf.guardCd;
      v.guardCdMax = defProf.guardCd;
      if (v.atkMove?.name === '🛡️ ตั้งท่าป้องกัน') v.atkMove = null;
      const gKey = `g:${this.world.vs.indexOf(v)}`;
      const gCol = d.ln === 1 ? 0xffd24c : 0x6ce8ff;
      if (Math.random() < defProf.guardChance) {
        if (a) a.guardDeflectT = 0.28;
        if (isRaidVis) {
          this.world.fx.guardDeflectCross(px, py, pz, gCol, v.m.rotation.y, gKey);
          this.world.fx.hitImpact(px, py + 0.48, pz, gCol, 0.86, v.m.rotation.y);
          this.world.fx.flash(px, py + 0.5, pz, 0xfff3b0, 0.55, 0.22);
          this.cb.sfx('shield', px, pz, { vol: 0.86, pitch: 1.24 });
          this.cb.dmg(px, py + 1.05, pz, '🛡️ ปัดป้อง 0', 'skill');
          this.cb.pop(px, pz, '🛡️ ป้องกันสำเร็จ! สวนมึนงง!');
        } else {
          this.world.fx.cancelGuardBarrier(gKey);
        }
        if (attacker?.kind === 'boss') {
          const bm = this.bms.find(
            (b) => b.userData.i === attacker.zi && (attacker.bi == null || b.userData.k === attacker.bi)
          );
          if (bm) {
            const bu = bm.userData;
            bu.stunT = Math.max(bu.stunT || 0, 2.2);
            bu.atkT = 0;
            bu.comboLeft = 0;
            bu.isUlt = false;
            bu.telegraphDone = false;
            this.world.fx.cancelBossUltFx(`zone_boss_${attacker.zi}`);
            if (isRaidVis) {
              const cy = this.IS[attacker.zi]?.p[1] ?? py;
              this.world.fx.burst(bm.position.x, cy + 1.15, bm.position.z, 0xffe46b, 10, 1.8, 0.065);
              this.world.fx.flash(bm.position.x, cy + 1.15, bm.position.z, 0xffe066, 0.65, 0.3);
              this.cb.dmg(bm.position.x, cy + 1.85, bm.position.z, '💫 มึนงง!', 'skill');
            }
          }
          // สายหมัดปราณ (ln === 10): ตั้งรับสำเร็จสวนหมัดปราณกลับทันที
          if (d.ln === 10) {
            const bData = this.bossHP[attacker.zi]?.[attacker.bi ?? 0];
            if (bData && bData.hp > 0) {
              const counterAtk = this.getCombatAtkStat(d) * ((v.teamAtkBuffT || 0) > 0 ? 1.28 : 1) * this.bfm(d);
              const zoneScale = this.st.m[attacker.zi] || 1;
              const bossDef = (32 + attacker.zi * 28) * zoneScale * (1 - ((bData.armorBreakT || 0) > 0 ? bData.armorBreakPct || 0 : 0));
              const vulnMul = 1 + ((bData.vulnT || 0) > 0 ? bData.vulnPct || 0 : 0);
              const cDmg = Math.max(1, counterAtk * 0.95 * (450 / (450 + bossDef * 0.6)) * vulnMul);
              const dealt = Math.min(bData.hp, cDmg);
              bData.hp -= cDmg;
              bData.lastCombatT = this.frTime;
              this.addCombatDmg(d, dealt);
              const lsGain = dealt * 0.08;
              const lsActual = Math.min(Math.max(0, this.maxHpOf(d) - d.hp), lsGain);
              d.hp = Math.min(this.maxHpOf(d), d.hp + lsGain);
              if (lsActual > 0) this.addCombatHeal(d, lsActual);
              if (bm && isRaidVis) {
                const cy = this.IS[attacker.zi]?.p[1] ?? py;
                this.world.fx.statusProcFx('counter', bm.position.x, cy + 0.9, bm.position.z, 1);
                this.cb.sfx('proc_counter', px, pz, { vol: 0.72 });
                this.cb.dmg(bm.position.x, cy + 1.55, bm.position.z, `👊 ${Math.round(cDmg).toLocaleString('en')}`, 'crit');
                this.cb.pop(px, pz, '👊 สวนหมัดปราณ!');
              }
              if (this.bossHP[attacker.zi].every((b) => b.hp <= 0 && b.rs === 0)) {
                this.handleBossDefeated(attacker.zi);
              }
            }
          }
        } else if (attacker?.kind === 'minion') {
          const mm = this.mnm.find((m) => m.userData.i === attacker.zi && m.userData.k === attacker.mk);
          if (mm) {
            const mu = mm.userData;
            mu.stunT = Math.max(mu.stunT || 0, 2.8);
            mu.atkT = 0;
            mu.comboLeft = 0;
            mu.vx = 0;
            mu.vz = 0;
            mu.mvg = false;
            if (isRaidVis) {
              const cy = this.IS[attacker.zi]?.p[1] ?? py;
              this.world.fx.burst(mm.position.x, cy + 0.52, mm.position.z, 0xffe46b, 7, 1.35, 0.055);
              this.world.fx.flash(mm.position.x, cy + 0.5, mm.position.z, 0xffe066, 0.45, 0.25);
              this.cb.dmg(mm.position.x, cy + 0.95, mm.position.z, '💫 มึนงง!', 'skill');
            }
          }
          if (d.ln === 10) {
            const mData = this.MN[attacker.zi]?.[attacker.mk];
            if (mData && mData.hp > 0) {
              const counterAtk = this.getCombatAtkStat(d) * ((v.teamAtkBuffT || 0) > 0 ? 1.28 : 1) * this.bfm(d);
              const zoneScale = this.st.m[attacker.zi] || 1;
              const isEl = (attacker.mk & 1) === 1;
              const mDef = ((isEl ? 22 : 12) + attacker.zi * 16) * zoneScale * (1 - ((mData.armorBreakT || 0) > 0 ? mData.armorBreakPct || 0 : 0));
              const vulnMul = 1 + ((mData.vulnT || 0) > 0 ? mData.vulnPct || 0 : 0);
              const cDmg = Math.max(1, counterAtk * 0.95 * (450 / (450 + mDef * 0.6)) * vulnMul);
              const dealt = Math.min(mData.hp, cDmg);
              mData.hp = Math.max(0, mData.hp - cDmg);
              mData.lastCombatT = this.frTime;
              this.addCombatDmg(d, dealt);
              const lsGain = dealt * 0.08;
              const lsActual = Math.min(Math.max(0, this.maxHpOf(d) - d.hp), lsGain);
              d.hp = Math.min(this.maxHpOf(d), d.hp + lsGain);
              if (lsActual > 0) this.addCombatHeal(d, lsActual);
              if (mData.hp <= 0) mData.rs = getMinionRespawnSec(attacker.zi);
              if (mm && isRaidVis) {
                const cy = this.IS[attacker.zi]?.p[1] ?? py;
                this.world.fx.statusProcFx('counter', mm.position.x, cy + 0.55, mm.position.z, 0.9);
                this.cb.sfx('proc_counter', px, pz, { vol: 0.72 });
                this.cb.dmg(mm.position.x, cy + 0.88, mm.position.z, `👊 ${Math.round(cDmg).toLocaleString('en')}`, 'crit');
                this.cb.pop(px, pz, '👊 สวนหมัดปราณ!');
              }
            }
          }
        }
        return;
      }
      guardBroken = true;
      if (isRaidVis) {
        this.world.fx.guardBreakShatter(px, py, pz, gCol, gKey);
        this.cb.sfx('guard_break', px, pz, { vol: 0.9 });
        this.cb.pop(px, pz, '💔 ป้องกันแตก!');
      } else {
        this.world.fx.cancelGuardBarrier(gKey);
      }
    }

    const effectiveDodgeChance = Math.min(
      0.75,
      defProf.dodgeChance + ((v.dodgeBuffT || 0) > 0 ? v.dodgeBuffPct || 0 : 0)
    );
    if (!guardBroken && Math.random() < effectiveDodgeChance) {
      if (a) {
        a.dodgeDur = 0.38;
        a.dodgeT = 0.38;
        a.dodgeDir = Math.random() < 0.5 ? 1 : -1;
      }
      if (isRaidVis) {
        this.world.fx.jumpWind(px, py + 0.05, pz, 0x9ef6ff, 0.6, 'takeoff');
        this.world.fx.burst(px, py + 0.34, pz, 0xb8f4ff, 4, 1.05, 0.045);
        this.cb.sfx('jump', px, pz, { vol: 0.48, pitch: 1.25 });
        this.cb.dmg(px, py + 1.02, pz, '💨 หลบ 0', 'skill');
        this.cb.pop(px, pz, '💨 หลบพริ้ว!');
      }
      return;
    }

    if (guardBroken) {
      x *= 0.65; // Partial guard mitigation: absorb 35% of impact even when stance breaks
    }

    const catPerk = getWeaponCategoryPerk(getDiscipleWeaponCategory(d));
    x *= catPerk.dmgTakenMul;
    if (d.ln === 1) x *= 0.85; // Passive: กายาเหล็กไหล -15% damage taken
    else if (d.ln === 5) x *= 0.9; // Passive: ศาสตร์ช่างกลเซียน -10% damage taken
    else if (d.ln === 6) x *= 0.92; // Passive: ปราณดาบสะบั้นขุนเขา -8% damage taken
    else if (d.ln === 7) x *= 0.94; // Passive: ทวนสายฟ้านภากาศ -6% damage taken
    else if (d.ln === 9) x *= 0.9; // Passive: ยันต์ปราณคุ้มมณฑล -10% damage taken
    else if (d.ln === 10) x *= 0.92; // Passive: กายาปราณหมัดคลั่ง -8% damage taken
    else if (d.ln === 12) x *= 0.88; // Passive: กายาอสูรมรกต -12% damage taken
    // ออร่าเกราะทีมจากสายช่างบนเกาะเดียวกัน: ลดดาเมจทั้งทีม -5%/คน (สูงสุด -15%)
    const stewardRaiders = this.world.vs.filter(
      (q) => !q.wk && q.sx && q.sx.ln === 5 && q.sx.st === 'raid' && q.sx.isl === d.isl && !q.sx.ko
    ).length;
    if (stewardRaiders > 0) x *= 1 - Math.min(0.15, stewardRaiders * 0.05);
    if ((v.shieldT || 0) > 0) x *= 0.55; // Active shield from ทักษะ 2 / อันติ
    x *= this.bfDmgTakenMul(d);

    // สะท้อนดาเมจ (จากทักษะสายกายา หรือ Passive สายกายาขณะมีเกราะปราณ)
    const reflectPct = Math.max(
      (v.reflectT || 0) > 0 ? v.reflectPct || 0 : 0,
      d.ln === 1 && (v.shieldT || 0) > 0 ? 0.22 : 0
    );
    if (reflectPct > 0 && x > 0 && attacker) {
      const refDmg = Math.max(1, x * reflectPct);
      if (attacker.kind === 'boss') {
        const bData = this.bossHP[attacker.zi]?.[attacker.bi ?? 0];
        if (bData && bData.hp > 0) {
          const dealtRef = Math.min(bData.hp, refDmg);
          bData.hp -= refDmg;
          bData.lastCombatT = this.frTime;
          this.addCombatDmg(d, dealtRef);
          if (isRaidVis) {
            const bm = this.bms.find((b) => b.userData.i === attacker.zi && (attacker.bi == null || b.userData.k === attacker.bi));
            if (bm) {
              const cy = this.IS[attacker.zi]?.p[1] ?? py;
              this.world.fx.statusProcFx('counter', bm.position.x, cy + 0.85, bm.position.z, 0.9);
              this.cb.sfx('proc_counter', px, pz, { vol: 0.54, pitch: 1.24 });
              this.cb.dmg(bm.position.x, cy + 1.4, bm.position.z, `🪞 ${Math.round(refDmg).toLocaleString('en')}`, 'skill');
            }
          }
          if (this.bossHP[attacker.zi].every((b) => b.hp <= 0 && b.rs === 0)) {
            this.handleBossDefeated(attacker.zi);
          }
        }
      } else if (attacker.kind === 'minion') {
        const mData = this.MN[attacker.zi]?.[attacker.mk];
        if (mData && mData.hp > 0) {
          const dealtRef = Math.min(mData.hp, refDmg);
          mData.hp = Math.max(0, mData.hp - refDmg);
          mData.lastCombatT = this.frTime;
          this.addCombatDmg(d, dealtRef);
          if (mData.hp <= 0) mData.rs = getMinionRespawnSec(attacker.zi);
          if (isRaidVis) {
            const mm = this.mnm.find((m) => m.userData.i === attacker.zi && m.userData.k === attacker.mk);
            if (mm) {
              const cy = this.IS[attacker.zi]?.p[1] ?? py;
              this.world.fx.statusProcFx('counter', mm.position.x, cy + 0.55, mm.position.z, 0.82);
              this.cb.sfx('proc_counter', px, pz, { vol: 0.54, pitch: 1.24 });
              this.cb.dmg(mm.position.x, cy + 0.85, mm.position.z, `🪞 ${Math.round(refDmg).toLocaleString('en')}`, 'skill');
            }
          }
        }
      }
    }

    const mhpRaid = this.maxHpOf(d);
    if ((v.berserkImmuneT || 0) > 0) {
      // ปราณคลั่งอมตะ: ไม่ล้มระหว่างติดสถานะอมตะ
      d.hp = Math.max(mhpRaid * 0.14, d.hp - x);
    } else {
      d.hp = Math.max(0, d.hp - x);
    }
    if (d.ln === 12 && !d.ko) {
      v.combatStacks = Math.min(5, (v.combatStacks || 0) + 1);
    }
    if (a) a.hurtT = 0.22;
    this.addCombatTaken(d, x);
    this.cb.dmg(px, py + 0.92, pz, `-${Math.max(1, Math.round(x))}`, 'enemy');
    this.cb.sfx('hurt', px, pz, { vol: 0.65 });
    if (!d.ko && d.st === 'raid' && (v.berserkImmuneT || 0) <= 0 && d.hp <= mhpRaid * 0.1) {
      d.ko = { ph: 0, t: 0 };
      v.hold = 1;
      v.hulkFormT = 0;
      v.hulkScale = 1;
      if (a) {
        a.guardT = 0;
        a.guardDeflectT = 0;
        a.dodgeT = 0;
        a.swt = 0;
        a.sectCombatHoldT = 0;
        setHulkAvatarTint(a, false);
        a.hulkVisualMul = 1;
      }
      v.guardT = 0;
      const vIdx = this.world.vs.indexOf(v);
      if (vIdx >= 0) {
        const mc = this.world.manualControl;
        if (mc.active && mc.vsIdx === vIdx) {
          mc.crossLeap = null;
          mc.warpCast = null;
          mc.dashT = 0;
          mc.jumpT = 0;
          mc.jumpY = 0;
          mc.jumpVy = 0;
          mc.reqAtkT = 0;
          mc.reqSkillT = 0;
          mc.reqGuardT = 0;
        }
        this.world.fx.cancelGuardBarrier(`g:${vIdx}`);
        this.world.fx.cancelUltimateAura(`u:${vIdx}`);
      }
      this.cb.sfx('ko', px, pz);
      this.cb.tk(`🤕 ศิษย์ #${this.eid(v)} บาดเจ็บหนัก กำลังคลานหลบภัยเพื่อเปิดรอยแยกมิติกลับสำนัก...`, d.isl);
    }
  }

  private nbTick(): void {
    this.cps = 0;
    this.tn = 0;
    for (const q of this.world.vs) if (q.pk && q.pk.td && q.pk.t > 0) this.tn++;
    const fL = this.BL(35);
    const aL = this.BL(37);
    const hL = this.BL(39);

    const homeStewards = this.world.vs.filter((q) => !q.wk && q.sx && q.sx.ln === 5 && q.sx.st !== 'raid' && !q.sx.ko);
    const hasStewardS2 = homeStewards.some((q) => q.sx!.lv >= SKILL_UNLOCK_LVS.s2);
    const hasStewardS3 = hasStewardS2;
    const hasStewardUlt = homeStewards.some((q) => q.sx!.lv >= SKILL_UNLOCK_LVS.ult);
    const stewardCoinMul = (hasStewardS2 ? 1.25 : 1) * (hasStewardUlt ? 1.15 : 1);

    const farmSkillSum = this.world.vs.reduce(
      (sum, q) =>
        q.sx && q.sx.ln === 5 && q.sx.st !== 'raid' && !q.sx.ko
          ? sum + 1.2 + (q.sx.lv >= SKILL_UNLOCK_LVS.s2 ? 0.4 : 0)
          : sum,
      0
    );

    if (fL) {
      const hasAnyWorker = this.world.vs.some((q) => this.world.isDiscipleWorker(q));
      if (this.fz <= 0 && (!hasAnyWorker || ++this.fzW > 25)) {
        this.fz = 30;
        this.fzW = 0;
      }
      this.fH += this.fz > 0 ? 2 : 1;
      if (this.fz > 0) this.fz--;
      const fk =
        (1 + 0.08 * farmSkillSum) *
        (0.85 + 0.15 * Math.min(5, this.tn)) *
        (this.fz > 0 ? 1.5 : 1) *
        stewardCoinMul *
        this.getSectLevelBuffs().coinMul;
      this.cps = ((2.0 + 0.75 * (fL - 1)) * fk) / (this.fz > 0 ? 15 : 30);
      if (this.fH >= 30) {
        this.fH -= 30;
        const amt = Math.max(1, Math.round((1.4 + Math.random() * 1.2 + 0.75 * (fL - 1)) * fk));
        this.cb.addGems(amt);
        const b = this.world.bl.find((x) => x.t === 35 && !x.dead);
        if (b) this.cb.pop(b.x, b.z, `+🪙${amt}`);
      }
    }

    const hasHomeSteward = homeStewards.length > 0;
    if (hL || hasHomeSteward) {
      const beds = hL ? (hL < 5 ? 3 : hL < 10 ? 5 : hL < 20 ? 8 : hL < 30 ? 12 : 999) : 3;
      const healPct = (hL ? 0.005 + 0.005 * Math.min(1, hL / 30) : 0.003) + (hasHomeSteward ? 0.0025 : 0) + (hasStewardS3 ? 0.004 : 0);
      this.world.vs
        .filter((v) => v.sx && v.sx.st !== 'raid' && v.sx.st !== 'tower' && v.sx.st !== 'abyss' && v.sx.hp < this.maxHpOf(v.sx))
        .sort((a, b) => a.sx!.hp / this.maxHpOf(a.sx!) - b.sx!.hp / this.maxHpOf(b.sx!))
        .slice(0, beds)
        .forEach((v) => {
          const d = v.sx!;
          const mhp = this.maxHpOf(d);
          d.hp = Math.min(mhp, d.hp + mhp * healPct * this.hsb());
        });
    }
    if (aL >= 10 && ++this.aT >= 60) {
      this.aT = 0;
      const v = this.world.vs.find((v) => v.sx && CP[v.sx.t] < 1e9 && v.sx.lv >= CP[v.sx.t]);
      if (v && v.sx) {
        this.cb.addGems(this.pc(v.sx));
        this.pill(v);
        this.cb.toast('🧪 หอปรุงโอสถโบราณแจกยาทะลวงขั้นฟรี!');
      }
    }
  }

  public fin(c: VillagerEntity): void {
    const i = this.world.vs.indexOf(c);
    if (i < 0) return;
    c.tr = null;
    this.world.removePersonalScaffold(c);
    if (c.sx?.house?.built) {
      this.world.removeDiscipleHouse(c.sx.house.i, c.sx.house.j);
    }
    for (const k of ['dg', 'db', 'dorb'] as const) {
      if (c[k]) {
        this.scene.remove(c[k]!);
        this.world.fx.disposeObjectTree(c[k]!);
        c[k] = null;
      }
    }
    const s_ = c.ds;
    if (s_) {
      c.ds = null;
      this.retiredSteles.push({ m: s_, rem: 0.65 });
    }
    this.world.fx.cancelGuardBarrier(`g:${i}`);
    this.world.fx.cancelUltimateAura(`u:${i}`);
    c.towerOnSect = false;
    c.towerWalk = null;
    c.towerJumpRet = null;
    c.towerJumpIn = null;
    this.disposeKr(c);
    c.raidWarp = null;
    c.retWarp = null;
    c.riftExit = null;
    const ascIdx = this.world.vs.indexOf(c);
    if (ascIdx >= 0) {
      const tpIdx = this.towerArenaParties.findIndex((p) => p.vsIdx === ascIdx);
      if (tpIdx >= 0) this.towerArenaParties.splice(tpIdx, 1);
      const pmIdx = this.towerRun.party.findIndex((m) => m.vsIdx === ascIdx);
      if (pmIdx >= 0) this.towerRun.party.splice(pmIdx, 1);
    }
    if (c.av2) {
      this.scene.remove(c.av2.grp);
      this.world.fx.disposeObjectTree(c.av2.grp);
      if (c.av2.lod) {
        c.av2.lod.visible = false;
        this.scene.remove(c.av2.lod);
        this.world.fx.disposeObjectTree(c.av2.lod);
        c.av2.lod = undefined;
      }
      if (c.av2.tur) {
        this.scene.remove(c.av2.tur);
        this.world.fx.disposeObjectTree(c.av2.tur);
        c.av2.tur = undefined;
      }
    }
    // Hand down stronger non-starter equipped gear to remaining disciples or convert to coins when ascending
    if (c.sx && c.sx.eq) {
      for (const slot of GEAR_SLOTS) {
        const eqIt = c.sx.eq[slot];
        if (eqIt && (!eqIt.personal || (eqIt.lv || 1) > 1 || eqIt.rarity > 0)) {
          this.autoLootAndEquipGear(eqIt, undefined, { silent: true });
        }
      }
    }
    this.scene.remove(c.m);
    this.world.vs.splice(i, 1);
    this.st.dis.splice(i, 1);
    for (const pm of this.towerRun.party) {
      if (pm.vsIdx > i) pm.vsIdx--;
    }
    for (const pv of this.towerArenaParties) {
      if (pv.vsIdx > i) pv.vsIdx--;
    }
    for (const en of this.towerRun.enemies) {
      if (en.duelVsIdx != null && en.duelVsIdx > i) en.duelVsIdx--;
      if (en.pendingAtk && en.pendingAtk.targetVsIdx > i) en.pendingAtk.targetVsIdx--;
    }
    for (const ev of this.towerArenaEnemies) {
      if (ev.koOwnerVsIdx != null && ev.koOwnerVsIdx > i) ev.koOwnerVsIdx--;
    }
    this.st.tomb = (this.st.tomb || 0) + (c.sx && c.sx.t >= 4 ? 2 : 1);
    this.st.asc = (this.st.asc || 0) + 1;
    this.cb.toast(
      `🪦 ศิลาจารึกเซียน! EXP +${8 * this.st.tomb}% · 🪙/ดรอป +${Math.round((this.gmul() - 1) * 100)}% ถาวร (${this.st.asc % 5}/5 สู่โลกถัดไป)`
    );
    if (this.st.asc % 5 === 0) this.tierUp();
    this.cb.onUiSync();
  }

  public dismissDisciple(c: VillagerEntity): boolean {
    if (!c || c.wk || !c.sx) return false;
    if (c.sx.as) {
      this.cb.toast('🪦 ศิษย์กำลังเดินทางสู่สุสานเซียน ไม่สามารถปลดได้');
      return false;
    }
    const i = this.world.vs.indexOf(c);
    if (i < 0) return false;

    const discipleName = c.sx.name || `ศิษย์ #${this.eid(c)}`;

    // Clean up ceremony state if this disciple was in lineage ceremony
    if (c.sx.ceremony) {
      c.sx.ceremony = null;
    }
    this.ceremonyParticipants = this.ceremonyParticipants.filter((q) => q !== c);
    this.disposeCeremonyFxFor(c, 'both');
    c.ceremonyStill = false;
    c.ceremonyFloatY = 0;
    c.ceremonyFinish = null;

    c.tr = null;
    c.task = null;
    c.job = null;
    c.carry = null;
    c.pk = null;
    c.fe = null;
    c.zt = null;
    c.zp = null;
    this.world.removePersonalScaffold(c);
    this.world.clearPersonalCarry(c);
    if (c.sx.house?.built) {
      this.world.removeDiscipleHouse(c.sx.house.i, c.sx.house.j);
    }
    for (const k of ['dg', 'db', 'dorb'] as const) {
      if (c[k]) {
        this.scene.remove(c[k]!);
        this.world.fx.disposeObjectTree(c[k]!);
        c[k] = null;
      }
    }
    if (c.ds) {
      this.scene.remove(c.ds);
      this.world.fx.disposeObjectTree(c.ds);
      c.ds = null;
    }
    this.world.fx.cancelGuardBarrier(`g:${i}`);
    this.world.fx.cancelUltimateAura(`u:${i}`);
    c.hold = 0;
    c.towerOnSect = false;
    c.towerWalk = null;
    c.towerJumpRet = null;
    c.towerJumpIn = null;
    this.disposeKr(c);
    c.raidWarp = null;
    c.retWarp = null;
    c.riftExit = null;

    const tpIdx = this.towerArenaParties.findIndex((p) => p.vsIdx === i);
    if (tpIdx >= 0) this.towerArenaParties.splice(tpIdx, 1);
    const pmIdx = this.towerRun.party.findIndex((m) => m.vsIdx === i);
    if (pmIdx >= 0) this.towerRun.party.splice(pmIdx, 1);

    if (c.av2) {
      this.scene.remove(c.av2.grp);
      this.world.fx.disposeObjectTree(c.av2.grp);
      if (c.av2.lod) {
        c.av2.lod.visible = false;
        this.scene.remove(c.av2.lod);
        this.world.fx.disposeObjectTree(c.av2.lod);
        c.av2.lod = undefined;
      }
      if (c.av2.tur) {
        this.scene.remove(c.av2.tur);
        this.world.fx.disposeObjectTree(c.av2.tur);
        c.av2.tur = undefined;
      }
    }

    const returnedGear: GearItem[] = [];
    if (c.sx.eq) {
      for (const slot of GEAR_SLOTS) {
        const eqIt = c.sx.eq[slot];
        if (eqIt && (!eqIt.personal || (eqIt.lv || 1) > 1 || eqIt.rarity > 0)) {
          returnedGear.push(eqIt);
        }
      }
    }

    this.scene.remove(c.m);
    this.world.vs.splice(i, 1);
    this.st.dis.splice(i, 1);

    for (const pm of this.towerRun.party) {
      if (pm.vsIdx > i) pm.vsIdx--;
    }
    for (const pv of this.towerArenaParties) {
      if (pv.vsIdx > i) pv.vsIdx--;
    }
    for (const en of this.towerRun.enemies) {
      if (en.duelVsIdx != null && en.duelVsIdx > i) en.duelVsIdx--;
      if (en.pendingAtk && en.pendingAtk.targetVsIdx > i) en.pendingAtk.targetVsIdx--;
    }
    for (const ev of this.towerArenaEnemies) {
      if (ev.koOwnerVsIdx != null && ev.koOwnerVsIdx > i) ev.koOwnerVsIdx--;
    }

    for (const eqIt of returnedGear) {
      if (eqIt) this.autoLootAndEquipGear(eqIt, undefined, { silent: true });
    }

    this.cb.toast(
      `👋 ปลดศิษย์ ${discipleName} ออกจากสำนักแล้ว${returnedGear.length > 0 ? ' (คืนอุปกรณ์เรียบร้อย)' : ''}`
    );
    this.cb.onUiSync();
    return true;
  }

  public asc(quiet: boolean, targetV?: VillagerEntity): number {
    if (this.world.vs.some((v) => v.sx && v.sx.as)) {
      if (!quiet) this.cb.toast('🪦 มีศิษย์กำลังเดินทางสู่สุสานเซียนอยู่');
      return 0;
    }
    const c = targetV
      ? targetV.sx && targetV.sx.lv >= 100 && !targetV.sx.ko && !targetV.sx.dao
        ? targetV
        : null
      : this.world.vs
          .filter((w) => w.sx && w.sx.lv >= 100 && !w.sx.ko && !w.sx.dao)
          .sort((a, b) => this.cp(b.sx!) - this.cp(a.sx!))[0];
    if (!c || !c.sx) {
      if (!quiet) this.cb.toast('ไม่มีศิษย์ที่พร้อมเข้าสุสาน (Lv.100+ และไม่บาดเจ็บ)');
      return 0;
    }
    const d = c.sx;
    if (
      d.st === 'raid' ||
      d.st === 'tower' ||
      c.hold ||
      c.raidWarp ||
      c.retWarp ||
      c.riftExit ||
      c.towerJumpRet ||
      c.towerJumpIn
    ) {
      if (d.st === 'tower' || c.towerJumpRet || c.towerJumpIn) {
        const cIdx = this.world.vs.indexOf(c);
        const pvIdx = this.towerArenaParties.findIndex((p) => p.vsIdx === cIdx);
        if (pvIdx >= 0) this.towerArenaParties.splice(pvIdx, 1);
        const pmIdx = this.towerRun.party.findIndex((m) => m.vsIdx === cIdx);
        if (pmIdx >= 0) this.towerRun.party.splice(pmIdx, 1);
      }
      d.st = 'home';
      d.isl = -1;
      d.out = 0;
      d.rt = null;
      d.bf = null;
      c.hold = 0;
      c.towerOnSect = false;
      c.towerWalk = null;
      c.towerJumpRet = null;
      c.towerJumpIn = null;
      c.raidWarp = null;
      c.retWarp = null;
      c.riftExit = null;
      c.m.visible = true;
      this.disposeKr(c);
      if (c.av2) {
        c.av2.grp.scale.setScalar(0.37);
        c.av2.grp.rotation.set(0, 0, 0);
        if (c.av2.lod) c.av2.lod.scale.setScalar(0.76);
      }
      const sp_ = this.world.spot();
      c.m.position.set(sp_.x, 0, sp_.z);
      this.world.fx.burst(sp_.x, 0.4, sp_.z, 0xcff2ff, 10, 1.4, 0.08);
    }
    const es = this.world.edgeSpot() || { x: this.world.spot().x, z: this.world.spot().z, a: 0 };
    const ox = Math.sin(es.a);
    const oz = Math.cos(es.a);
    d.as = { ph: 0, t: 0, w: 0, ex: es.x, ez: es.z, a: es.a, hx: es.x - ox * 0.85, hz: es.z - oz * 0.85 };
    this.world.brEnd(c);
    c.pk = null;
    c.task = null;
    c.job = null;
    c.tr = null;
    this.cb.toast(`🪦 ศิษย์ #${this.eid(c)} เดินสู่สุสานเซียนเพื่อจุติสืบทอดตบะ`);
    this.cb.tk(`🪦 ศิษย์ #${this.eid(c)} กำลังเดินสู่หอจารึก...`, -1);
    return 1;
  }

  public vstep(v: VillagerEntity, p: THREE.Vector3, dt: number): void {
    v.zt = null;
    v.zp = null;
    v.zc = 0;
    const d = v.sx;
    const t = this.world.atime;
    const adt = dt / 0.36;
    const isAirborne = ((p as GhostVector3).ghost || 0) > 0;
    const mcV = this.world.manualControl;
    const vsIdxV = this.world.vs.indexOf(v);
    if (mcV.active && mcV.vsIdx === vsIdxV && !v.wk && d && !d.ko) {
      if (v.fe?.m && v.m?.userData?.b) {
        v.m.userData.b.remove(v.fe.m);
        v.fe.m = null;
      }
      v.fe = null;
      v.tr = null;
      v.zt = null;
      v.zp = null;
      v.zc = 0;
      return;
    }
    const clearFertSack = (u: VillagerEntity) => {
      if (u.fe && u.fe.m && u.m?.userData?.b) {
        u.m.userData.b.remove(u.fe.m);
        u.fe.m = null;
      }
    };
    const fzDrop = (u: VillagerEntity) => {
      clearFertSack(u);
      u.fe = null;
      u.zc = 0;
    };

    const b35 = this.Bf(35);
    const stepFertilize = (canStart: boolean): boolean => {
      if (v.fe) {
        const f = v.fe;
        f.w += dt;
        if (!b35 || f.w > 18 || !canStart) fzDrop(v);
        else {
          v.brT = v.pkT = 3;
          if (f.ph === 0 || f.ph === 1) {
            f.ph = 1;
            if (!f.q) f.q = this.world.buildingFrontSpot(b35.x, b35.z, p, 0.53, v, b35);
            if (!f.m && v.m?.userData?.b) {
              const sack = new THREE.Group();
              sack.position.set(0, 0.36, 0.19);
              mkMesh(gCyl(0.11, 0.14, 0.2, 6), 0xc8a464, 0, 0, 0, sack, 0, { roughness: 0.9 });
              mkMesh(gCyl(0.075, 0.09, 0.04, 6), 0x6b4a28, 0, 0.1, 0, sack, 0, { roughness: 0.9 });
              if (v.av2) sack.traverse((o) => o.layers.set(1));
              v.m.userData.b.add(sack);
              f.m = sack;
            }
            v.zc = 1;
            v.zt = f.q;
            f.walkT = (f.walkT || 0) + adt;
            const distSpot = Math.hypot(f.q.x - p.x, f.q.z - p.z);
            const distFarm = Math.hypot(b35.x - p.x, b35.z - p.z);
            if (!isAirborne && (distSpot <= 0.28 || (!v._mv && distFarm <= 0.95))) {
              clearFertSack(v);
              v.zc = 0;
              f.ph = 2;
              f.t = 0;
            } else if (!isAirborne && f.walkT > 9 && !f.rerouted) {
              f.rerouted = true;
              f.q = this.world.buildingFrontSpot(b35.x, b35.z, p, 0.53, v, b35);
              v.zt = f.q;
            }
          } else if (f.ph === 2) {
            clearFertSack(v);
            v.zc = 0;
            if (isAirborne) {
              v.zt = { x: p.x, z: p.z };
              return true;
            }
            turn(v.m, Math.atan2(b35.x - p.x, b35.z - p.z), adt * 10);
            f.t += dt;
            const swp = Math.sin(t * 5.6);
            const dip = Math.cos(t * 11.2);
            v.zt = { x: p.x, z: p.z };
            const hoeA1 = -1.06 + dip * 0.34;
            v.zp = {
              a0: hoeA1 - 0.26,
              a1: hoeA1,
              az0: 0.78,
              az1: -0.82,
              ay0: 0.24 + swp * 0.08,
              ay1: -0.38 + swp * 0.08,
              tw: swp * 0.18,
              ln: 0.34 + dip * 0.08,
              by: -0.02,
            };
            if ((f.b = (f.b || 0) - dt) <= 0) {
              f.b = 0.28;
              const fxX = lerp(p.x, b35.x, 0.62) + rnd(-0.14, 0.14);
              const fxZ = lerp(p.z, b35.z, 0.62) + rnd(-0.14, 0.14);
              this.world.fx.farmTendFx(fxX, 0.22, fxZ, 'fertilize');
            }
            if (f.t >= 3) {
              if (this.fz <= 0) {
                this.fz = 30;
                this.fzW = 0;
                this.cb.pop(b35.x, b35.z, '🌱 บำรุงแปลง! เก็บเกี่ยวไว ×2 · 🪙×1.5');
                this.onDiscipleChore(v, 'farm', 2, 2);
              }
              fzDrop(v);
              v.fT = rnd(8, 14);
            }
          }
          return true;
        }
      } else if (
        canStart &&
        !v.br &&
        !v.pk &&
        b35 &&
        this.fz <= 0 &&
        !this.world.vs.some((q) => q.fe) &&
        (v.fT = (v.fT == null ? rnd(2, 6) : v.fT) - dt) <= 0
      ) {
        v.fe = { ph: 1, t: 0, w: 0, walkT: 0 };
        v.task = null;
        v.w = v.n = 0;
        this.cb.pop(p.x, p.z, '🌿 ไปดูแลแปลงสมุนไพร');
        return true;
      }
      return false;
    };

    if (!d) return;
    v._personalGather = null;
    v._personalGatherBack = null;
    if (v.ceremonyFinish) {
      v.tr = null;
      v.task = null;
      v.job = null;
      v.carry = null;
      v.pk = null;
      fzDrop(v);
      if (v.br) this.world.brEnd(v);
      v.zt = { x: v.ceremonyFinish.x, z: v.ceremonyFinish.z };
      return;
    }
    const isOnboardingNow = this.isDiscipleOnboarding(d);
    const awaitingAwaken = d.lv >= 5 && d.ln < 0 && !isOnboardingNow;
    if (d.ceremony || awaitingAwaken) {
      if (!v.carry) this.world.abortDiscipleWork(v);
      v.tr = null;
      v.task = null;
      v.job = null;
      v.carry = null;
      v.pk = null;
      fzDrop(v);
      if (v.br) this.world.brEnd(v);
      v.brT = v.pkT = 3;
      if (!v.zt) {
        const assignedSpot = this.getAssignedCeremonySpotFor(v);
        v.zt = { x: assignedSpot.x, z: assignedSpot.z };
      }
      return;
    }
    v.ceremonyStill = false;
    v.ceremonyFloatY = 0;
    if (d.st === 'tower' && v.towerOnSect && !v.towerJumpIn && !v.towerJumpRet) {
      v.tr = null;
      v.task = null;
      v.job = null;
      v.carry = null;
      v.pk = null;
      fzDrop(v);
      if (v.br) this.world.brEnd(v);
      v.brT = v.pkT = 3;
      this.world.removePersonalScaffold(v);

      const tp = this.towerPagoda.position;
      const pad = this.world.getQinggongLaunchSpot(tp[0], tp[2]);
      const tw =
        v.towerWalk ||
        (v.towerWalk = {
          x: pad.approachX,
          z: pad.approachZ,
          slotIdx: 0,
          t: 0,
          showBoth: this.v !== 1 || this.cb.isTowerCloseVisible(),
        });
      tw.x = pad.approachX;
      tw.z = pad.approachZ;
      v.zt = { x: pad.approachX, z: pad.approachZ };
      tw.t += adt;

      const dist = Math.hypot(pad.approachX - p.x, pad.approachZ - p.z);
      if (!isAirborne && dist <= 0.34) {
        const vsIdx = this.world.vs.indexOf(v);
        if (vsIdx >= 0) {
          this.launchDiscipleFromPadToTower(v, vsIdx, pad);
        }
        return;
      }
      if (!isAirborne && tw.t > 16 && dist > 1.25) {
        tw.t = 0;
        const pAny: GhostVector3 = p;
        const vh = this.world.vaultHeightAt(p.x, p.z, pad.approachX, pad.approachZ);
        const dur = Math.max(1.04, Math.min(1.62, 0.88 + vh * 0.22));
        pAny.ghostH = vh;
        pAny.ghostDur = dur;
        pAny.ghost = dur;
        pAny.ghostExt = 0;
        pAny.windT = 0.14;
        if (this.v !== 1 && !this.FAR) {
          this.world.fx.jumpWind(p.x, this.world.jy(p), p.z, 0xeaf8ff, 0.62, 'takeoff');
        }
        this.cb.sfx('jump', p.x, p.z, { vol: 0.5 });
      }
      return;
    }
    if (d.st === 'home' && !d.dao && !d.as && !d.ko && (v.postCombatPauseT || 0) > 0) {
      v.postCombatPauseT = Math.max(0, (v.postCombatPauseT || 0) - dt);
      v.tr = null;
      v.task = null;
      v.job = null;
      v.pk = null;
      v.zt = null;
      v.zp = null;
      v.st = 0;
      fzDrop(v);
      if (v.br) this.world.brEnd(v);
      v.brT = v.pkT = 3;
      return;
    }
    if (d.st === 'home' && !d.dao && !d.as && !d.ko && this.isDiscipleOnboarding(d)) {
      v.tr = null;
      v.task = null;
      v.pk = null;
      fzDrop(v);
      if (v.br) this.world.brEnd(v);
      v.brT = v.pkT = 3;
      this.stepOnboard(v, d, p, dt, adt);
      return;
    }
    if (
      d.st === 'home' &&
      !d.dao &&
      !d.as &&
      !d.ko &&
      !this.isDiscipleOnboarding(d) &&
      d.ln >= 0 &&
      !d.ceremony &&
      !v.ceremonyFinish &&
      !(d.t < 4 && d.lv >= (CP[d.t] ?? 1e9)) &&
      !(d.quest && d.quest.cur < d.quest.target && d.ex >= getDiscipleExpNeed(d.lv) * 0.65) &&
      d.house?.built &&
      !d.houseUp &&
      !v.job &&
      !v.carry &&
      !v.fe &&
      !(v.tr && v.tr.t > 0)
    ) {
      const hBld = this.getDiscipleHouse(d);
      const curHouseLv = Math.max(1, hBld?.l || d.house.lv || 1);
      const targetMaxLv = Math.min(5, 1 + Math.floor(d.lv / 5) + ((d.t || 0) > 0 ? 1 : 0));
      if (hBld && curHouseLv < targetMaxLv) {
        const nextLv = curHouseLv + 1;
        d.houseUp = { targetLv: nextLv, step: 'gather', sub: 0, t: 0 };
        v.tr = null;
        v.task = null;
        v.pk = null;
        v.zt = null;
        v.zp = null;
        fzDrop(v);
        if (v.br) this.world.brEnd(v);
        this.cb.pop(p.x, p.z, `🏡 เก็บของอัปเรือน Lv.${nextLv}!`);
      }
    }
    if (d.st === 'home' && !d.dao && !d.as && !d.ko && d.houseUp) {
      v.tr = null;
      v.task = null;
      v.pk = null;
      fzDrop(v);
      if (v.br) this.world.brEnd(v);
      v.brT = v.pkT = 3;
      this.stepHouseUpgrade(v, d, p, dt, adt);
      return;
    }
    this.world.removePersonalScaffold(v);
    if (
      v.tr &&
      (d.st !== 'home' ||
        d.dao ||
        d.as ||
        v.job ||
        v.carry ||
        v.br ||
        v.pk ||
        v.tr.b?.dead ||
        (this.Bfs(44).length > 0 && v.tr.b && v.tr.b.t !== 44))
    ) {
      v.tr = null;
      v.zt = null;
      v.zp = null;
      if (d.rt) d.rt.dst = null;
    }
    if (d.st === 'home' && !d.dao && !d.as && v.tr && !v.job && !v.carry && !v.br && !v.pk) {
      const tr = v.tr;
      v.brT = v.pkT = 3;
      const dist = Math.hypot(tr.tx - p.x, tr.tz - p.z);
      if (!isAirborne && (dist <= 0.22 || (tr.t > 0 && dist <= 0.52))) {
        v.zt = { x: tr.tx, z: tr.tz };
        if (dist > 0.005 && dist < 0.52 && !this.world.isBlockedAt(tr.tx, tr.tz, 0.1)) {
          const settle = Math.min(1, adt * 8);
          p.x += (tr.tx - p.x) * settle;
          p.z += (tr.tz - p.z) * settle;
        }
        turn(v.m, Math.atan2(tr.b.x - p.x, tr.b.z - p.z), adt * 12);
        v.zp = { a0: -0.25, a1: -0.35, ln: 0.05 };
        tr.t += dt;
        if (tr.t > 16) {
          v.tr = null;
          v.zt = null;
          v.zp = null;
          v.postCombatPauseT = 1.85;
          v.st = 0;
          v._arrived = true;
          if (d.rt) d.rt.dst = null;
        }
      } else {
        v.zt = { x: tr.tx, z: tr.tz };
        tr.walkT = (tr.walkT || 0) + adt;
        if (tr.walkT > 8.5) {
          v.tr = null;
          v.zt = null;
          v.zp = null;
          if (d.rt) d.rt.dst = null;
        }
      }
      return;
    }
    const canDiscipleFert =
      d.st === 'home' &&
      !d.dao &&
      !d.as &&
      !d.ko &&
      (d.ln < 0 || d.ln === 5) &&
      !v.tr &&
      !v.job &&
      !v.carry &&
      d.rt?.workMode !== 'train' &&
      d.rt?.ph !== 2;
    if (stepFertilize(canDiscipleFert)) return;
    if (!d.dao && !d.as) v.daoFloatY = 0;
    const AC = 0xffd23a;
    if (d.dao) {
      const D = d.dao;
      D.t -= dt;
      v.brT = v.pkT = 3;
      v.task = null;
      v.job = null;
      v.pk = null;
      v.tr = null;
      v.vx = 0;
      v.vz = 0;
      v.zt = { x: p.x, z: p.z };
      if (v.br) this.world.brEnd(v);

      const DAO_DUR = 15;
      const elapsed = Math.max(0, Math.min(DAO_DUR, DAO_DUR - D.t));
      const smooth01 = (x: number) => {
        const c = Math.max(0, Math.min(1, x));
        return c * c * (3 - 2 * c);
      };
      const sitIn = smooth01(elapsed / 1.35);
      const hoverIn = smooth01((elapsed - 1.2) / 1.7);
      const climaxU = smooth01((elapsed - 12.1) / 2.2);
      const touchDown = 1 - smooth01((elapsed - 14.15) / 0.85);
      const breath = Math.sin(t * 1.9 + this.eid(v) * 0.8);
      const groundY = this.world.jy(p);
      const canEmitFx = this.v !== 1 && !this.FAR;

      v.daoFloatY = (0.28 * hoverIn + breath * 0.028 * hoverIn + climaxU * 0.14) * touchDown;

      const openHands = climaxU * touchDown;
      const poseScale = sitIn * (1 - smooth01((elapsed - 14.4) / 0.6));
      v.zp = {
        a0: lerp(-0.78 + breath * 0.035, -1.32, openHands) * poseScale,
        a1: lerp(-0.78 + breath * 0.035, -1.32, openHands) * poseScale,
        ay0: lerp(0.26, -0.14, openHands) * poseScale,
        ay1: lerp(-0.26, 0.14, openHands) * poseScale,
        az0: lerp(0.34 + breath * 0.02, -0.38, openHands) * poseScale,
        az1: lerp(-0.34 - breath * 0.02, 0.38, openHands) * poseScale,
        ea0: lerp(-0.54, -0.28, openHands) * poseScale,
        ea1: lerp(-0.54, -0.28, openHands) * poseScale,
        ln: lerp(0.06, -0.05, openHands) * poseScale + breath * 0.018 * poseScale,
        by: -0.21 * poseScale,
        sitL: -1.42 * poseScale,
        lz0: -0.34 * poseScale,
        lz1: 0.34 * poseScale,
        tw: Math.sin(t * 0.65) * 0.025 * hoverIn * touchDown,
      };

      if (!v.dg) {
        const g = this.world.fx.createDaoFormationGroup('dao', AC, 0x8ef2dc);
        this.scene.add(g);
        v.dg = g;
        if (canEmitFx) {
          this.world.fx.wave(p.x, p.z, AC, 1.25, groundY + 0.04);
        }
      }
      v.dg.visible = this.v !== 1 && !this.FAR;
      v.dg.position.set(p.x, groundY, p.z);
      if (v.dg.visible) {
        this.world.fx.updateDaoFormationGroup(
          v.dg,
          elapsed,
          DAO_DUR,
          v.daoFloatY || 0,
          v.m.rotation.y,
          adt,
          1.04
        );
      }

      if (canEmitFx && Math.random() < dt * (2.6 + climaxU * 4.5)) {
        const ang = Math.random() * Math.PI * 2;
        const rad = 0.18 + Math.random() * 0.32;
        this.world.fx.qiWisp(
          p.x + Math.cos(ang) * rad,
          groundY + 0.1 + (v.daoFloatY || 0) * 0.7,
          p.z + Math.sin(ang) * rad,
          Math.random() < 0.35 ? 0x8ef2dc : AC,
          0.88 + climaxU * 0.28,
          0.44 + climaxU * 0.34
        );
      }

      if (D.t <= 0) {
        const gain = Math.round(Math.min(160, d.lv * 5 + 18));
        this.grantDiscipleExp(v, gain);
        d.jb = 3;
        d.dao = null;
        v.daoFloatY = 0;
        v.zp = null;
        v.zt = null;
        if (v.dg) {
          this.scene.remove(v.dg);
          this.world.fx.disposeObjectTree(v.dg);
          v.dg = null;
        }
        if (v.br && v.br.k === 'sit') this.world.brEnd(v);
        if (canEmitFx) {
          this.world.fx.cultivationBreakthrough(p.x, groundY, p.z, AC, Math.max(2, d.t + 1), true);
        }
        this.cb.sfx('awaken', p.x, p.z, { vol: 0.85 });
        this.cb.pop(p.x, p.z, '🌟 บรรลุเต๋า!');
        this.cb.toast(`🌟 ศิษย์ #${this.eid(v)} ตาแจ้งเห็นธรรม! EXP +${gain} · ได้บัฟ “จิตกระบี่กระจ่าง” (คริ 100% ×3 ครั้งแรกที่ออกรบ)`);
        this.cb.tk(`🌟 ศิษย์ #${this.eid(v)} บรรลุเต๋า ได้บัฟจิตกระบี่กระจ่าง`, -1);
      }
      return;
    }
    if (v.dg && !d.as) {
      this.scene.remove(v.dg);
      this.world.fx.disposeObjectTree(v.dg);
      v.dg = null;
    }
    if (d.as) {
      const A = d.as;
      v.brT = v.pkT = 3;
      if (!v.ds) v.ds = this.world.fx.mkStele(A.ex, A.ez, A.a);
      const dsAny = v.ds as THREE.Group;
      dsAny.visible = this.v !== 1;
      if (dsAny.userData?.seal && dsAny.userData?.beamMat) {
        dsAny.userData.seal.rotation.z += adt * 0.6;
        dsAny.userData.beamMat.opacity = 0.22 + 0.1 * Math.sin(t * 2.8);
      }
      const groundY = this.world.jy(p);
      const canEmitFx = this.v !== 1 && !this.FAR;
      const smooth01 = (x: number) => {
        const c = Math.max(0, Math.min(1, x));
        return c * c * (3 - 2 * c);
      };

      if (A.ph === 0) {
        v.pk = null;
        v.zp = null;
        v.daoFloatY = 0;
        if (v.br) this.world.brEnd(v);
        A.w += dt;
        const steleDist = Math.hypot(A.hx - p.x, A.hz - p.z);
        if (A.w > 12 && steleDist >= 0.45) {
          A.w = 0;
          if (!this.world.isWalkable(A.hx, A.hz, 0.12)) {
            const safe = this.world.nearestWalkable(A.hx, A.hz, 0.12);
            if (safe) {
              A.hx = safe.x;
              A.hz = safe.z;
            }
          }
          if (!isAirborne && steleDist >= 1.25) {
            const pAny: GhostVector3 = p;
            const vh = this.world.vaultHeightAt(p.x, p.z, A.hx, A.hz);
            const dur = Math.max(1.04, Math.min(1.62, 0.88 + vh * 0.22));
            pAny.ghostH = vh;
            pAny.ghostDur = dur;
            pAny.ghost = dur;
            pAny.ghostExt = 0;
            pAny.windT = 0.14;
            if (canEmitFx) {
              this.world.fx.jumpWind(p.x, groundY, p.z, 0xeaf8ff, 0.62, 'takeoff');
            }
            this.cb.sfx('jump', p.x, p.z, { vol: 0.5 });
          }
        }
        v.zt = { x: A.hx, z: A.hz };
        if (!isAirborne && Math.hypot(A.hx - p.x, A.hz - p.z) < 0.45) {
          A.ph = 1;
          A.t = 0;
          this.cb.pop(p.x, p.z, '🧘 นั่งประสานมือ');
        }
      } else if (A.ph === 1) {
        A.t += dt;
        v.vx = 0;
        v.vz = 0;
        v.zt = { x: p.x, z: p.z };
        if (v.br) this.world.brEnd(v);
        turn(v.m, A.a, adt * 6);
        const sitIn = smooth01(A.t / 1.0);
        const liftIn = smooth01((A.t - 0.9) / 2.4);
        const breath = Math.sin(t * 2.1);
        v.daoFloatY = liftIn * 0.24 + breath * 0.015 * liftIn;
        v.zp = {
          a0: (-0.78 + breath * 0.03) * sitIn,
          a1: (-0.78 + breath * 0.03) * sitIn,
          ay0: 0.26 * sitIn,
          ay1: -0.26 * sitIn,
          az0: 0.34 * sitIn,
          az1: -0.34 * sitIn,
          ea0: -0.54 * sitIn,
          ea1: -0.54 * sitIn,
          ln: (0.06 + breath * 0.02 - liftIn * 0.05) * sitIn,
          by: -0.21 * sitIn,
          sitL: -1.42 * sitIn,
          lz0: -0.34 * sitIn,
          lz1: 0.34 * sitIn,
        };
        if (!v.dg) {
          const g = this.world.fx.createDaoFormationGroup('ascend', AC, 0xffe8a3);
          this.scene.add(g);
          v.dg = g;
        }
        v.dg.visible = this.v !== 1 && !this.FAR;
        v.dg.position.set(p.x, groundY, p.z);
        if (v.dg.visible) {
          this.world.fx.updateDaoFormationGroup(v.dg, A.t, 3.4, v.daoFloatY || 0, v.m.rotation.y, adt, 1.06);
        }
        if (canEmitFx && Math.random() < dt * 4.5) {
          const ang = Math.random() * Math.PI * 2;
          const r = 0.22 + Math.random() * 0.25;
          this.world.fx.qiWisp(
            p.x + Math.cos(ang) * r,
            groundY + 0.1 + (v.daoFloatY || 0) * 0.8,
            p.z + Math.sin(ang) * r,
            AC,
            0.92,
            0.52
          );
        }
        if (A.t > 3.4) {
          A.ph = 2;
          A.t = 0;
        }
      } else {
        A.t += dt;
        v.vx = 0;
        v.vz = 0;
        v.zt = { x: p.x, z: p.z };
        if (v.br) this.world.brEnd(v);
        const TRANS_T = 1.15;
        if (!v.db) {
          const bm = new THREE.Mesh(
            new THREE.CylinderGeometry(0.24, 0.42, 24, 16, 1, true),
            new THREE.MeshBasicMaterial({
              map: this.world.fx.getCultivationTexture('veil'),
              color: AC,
              transparent: true,
              opacity: 0.46,
              depthWrite: false,
              blending: THREE.AdditiveBlending,
              side: THREE.DoubleSide,
            })
          );
          bm.position.set(p.x, groundY + 12, p.z);
          bm.renderOrder = 5;
          this.scene.add(bm);
          v.db = bm;
          if (canEmitFx) {
            this.world.fx.cultivationBreakthrough(p.x, groundY, p.z, AC, 3, true);
          }
          this.cb.sfx('awaken', p.x, p.z, { vol: 0.9 });
        }

        if (A.t < TRANS_T) {
          const ascU = smooth01(A.t / TRANS_T);
          const shrinkU = smooth01((A.t - 0.65) / (TRANS_T - 0.65));
          v.daoFloatY = 0.24 + ascU * 1.15;
          v.m.scale.setScalar(1 - shrinkU * 0.72);
          v.zp = {
            a0: lerp(-0.78, -1.62, ascU),
            a1: lerp(-0.78, -1.62, ascU),
            ay0: lerp(0.26, -0.15, ascU),
            ay1: lerp(-0.26, 0.15, ascU),
            az0: lerp(0.34, -0.44, ascU),
            az1: lerp(-0.34, 0.44, ascU),
            ea0: lerp(-0.54, -0.18, ascU),
            ea1: lerp(-0.54, -0.18, ascU),
            ln: lerp(0.02, -0.14, ascU),
            by: lerp(-0.21, -0.04, ascU),
            sitL: lerp(-1.42, -0.42, ascU),
            lz0: lerp(-0.34, -0.08, ascU),
            lz1: lerp(0.34, 0.08, ascU),
            tw: ascU * Math.PI * 1.5,
          };
          if (v.dg) {
            v.dg.visible = this.v !== 1 && !this.FAR;
            v.dg.position.set(p.x, groundY, p.z);
            if (v.dg.visible) {
              this.world.fx.updateDaoFormationGroup(v.dg, 3.4 + A.t, 4.6, v.daoFloatY, v.m.rotation.y, adt, 1.08);
            }
          }
          if (canEmitFx && Math.random() < dt * 7) {
            this.world.fx.qiWisp(p.x + rnd(-0.24, 0.24), groundY + v.daoFloatY + 0.3, p.z + rnd(-0.24, 0.24), 0xfff5c4, 1.05, 0.85);
          }
        } else {
          if (v.m.visible) {
            v.m.visible = false;
            v.m.scale.setScalar(1);
            v.daoFloatY = 0;
            v.zp = null;
          }
          if (v.dg) {
            this.scene.remove(v.dg);
            this.world.fx.disposeObjectTree(v.dg);
            v.dg = null;
          }
          if (!v.dorb) {
            const dorb = mkMesh(gSph(0.24, 14, 12), 0xfff7d2, p.x, groundY + 1.4, p.z, this.scene, AC);
            dorb.castShadow = false;
            const halo = new THREE.Mesh(
              new THREE.PlaneGeometry(1.18, 1.18),
              new THREE.MeshBasicMaterial({
                map: this.world.fx.getCultivationTexture('lotus'),
                color: AC,
                transparent: true,
                opacity: 0.88,
                depthWrite: false,
                blending: THREE.AdditiveBlending,
                side: THREE.DoubleSide,
              })
            );
            halo.rotation.x = -Math.PI / 2;
            dorb.add(halo);
            dorb.userData.halo = halo;
            v.dorb = dorb;
            if (canEmitFx) {
              this.world.fx.flash(p.x, groundY + 1.45, p.z, 0xffe490, 1.05, 0.26);
              this.world.fx.wave(p.x, p.z, AC, 1.55, groundY + 0.06);
            }
          }
        }

        const u = Math.min(1, Math.max(0, (A.t - TRANS_T) / Math.max(0.5, 4.2 - TRANS_T)));
        if (v.dorb) {
          v.dorb.visible = this.v !== 1;
          v.dorb.position.y = groundY + 1.4 + u * u * 15.5;
          v.dorb.rotation.y += adt * 2.4;
          const halo = v.dorb.userData?.halo as THREE.Mesh | undefined;
          if (halo) {
            halo.rotation.z -= adt * 2.2;
            halo.scale.setScalar(1 + Math.sin(t * 5) * 0.12);
          }
        }
        if (v.db) {
          v.db.visible = this.v !== 1;
          const wave = 1 + Math.sin(Math.min(1, A.t / 4.2) * Math.PI) * 0.48;
          v.db.scale.set(wave, 1, wave);
          v.db.rotation.y += adt * 0.7;
          (v.db.material as THREE.MeshBasicMaterial).opacity = 0.46 * (1 - u * 0.62);
        }
        if (canEmitFx && Math.random() < dt * 11 && v.dorb) {
          this.world.fx.qiWisp(p.x + rnd(-0.28, 0.28), v.dorb.position.y - 0.15, p.z + rnd(-0.28, 0.28), AC, 0.95, 0.9);
        }
        if (A.t >= 4.2 && !A.d) {
          A.d = 1;
          setTimeout(() => this.fin(v), 0);
        }
      }
    }
  }

  private stepOnboard(v: VillagerEntity, d: DiscipleData, p: THREE.Vector3, dt: number, adt: number): void {
    const ob = d.onboard || (d.onboard = { step: 'greet', sub: 0, t: 0 });
    if (ob.step === 'done') return;
    const isAirborne = ((p as GhostVector3).ghost || 0) > 0;
    const smoothVaultOrReroute = (tx: number, tz: number) => {
      if (!isAirborne && Math.hypot(tx - p.x, tz - p.z) >= 1.25) {
        const pAny: GhostVector3 = p;
        const vh = this.world.vaultHeightAt(p.x, p.z, tx, tz);
        const dur = Math.max(1.04, Math.min(1.62, 0.88 + vh * 0.22));
        pAny.ghostH = vh;
        pAny.ghostDur = dur;
        pAny.ghost = dur;
        pAny.ghostExt = 0;
        pAny.windT = 0.14;
        if (this.v !== 1 && !this.FAR) {
          this.world.fx.jumpWind(p.x, this.world.jy(p), p.z, 0xeaf8ff, 0.62, 'takeoff');
        }
        this.cb.sfx('jump', p.x, p.z, { vol: 0.5 });
      }
    };

    if (ob.step === 'greet') {
      const mp = this.MA.grp.position;
      const distM = Math.hypot(mp.x - p.x, mp.z - p.z);
      if (!ob.sub) {
        if (ob.ex == null || ob.ez == null || Math.hypot(ob.ex - mp.x, ob.ez - mp.z) > 0.95) {
          const sp = this.world.sideSpot(mp.x, mp.z, p, 0.72, v);
          ob.ex = sp.x;
          ob.ez = sp.z;
        }
        v.zt = { x: ob.ex, z: ob.ez };
        ob.t = (ob.t || 0) + adt;
        if (!isAirborne && ob.t > 14 && distM > 1.0) {
          const sp = this.world.sideSpot(mp.x, mp.z, p, 0.72, v);
          ob.ex = sp.x;
          ob.ez = sp.z;
          v.zt = { x: ob.ex, z: ob.ez };
          ob.t = 0;
          smoothVaultOrReroute(ob.ex, ob.ez);
        }
        if (!isAirborne && (distM <= 1.0 || Math.hypot(ob.ex - p.x, ob.ez - p.z) <= 0.25)) {
          ob.sub = 1;
          ob.t = 0;
          ob.popDone = false;
          ob.ex = p.x;
          ob.ez = p.z;
          v.zt = { x: p.x, z: p.z };
        }
        return;
      }
      if (isAirborne) {
        v.zt = { x: p.x, z: p.z };
        return;
      }

      ob.t = (ob.t || 0) + adt;
      v.zt = { x: p.x, z: p.z };
      turn(v.m, Math.atan2(mp.x - p.x, mp.z - p.z), adt * 10);
      if (!ob.popDone) {
        ob.popDone = true;
        this.cb.pop(p.x, p.z, '🙏 คารวะท่านอาจารย์!');
        this.cb.pop(mp.x, mp.z, '💬 ยินดีต้อนรับ! เดินชมสำนักแล้วสร้างเรือนของเจ้าเถิด');
      }
      if (ob.t < 1.1) {
        const bow = Math.sin((ob.t / 1.1) * Math.PI);
        v.zp = { a0: -1.15 * bow, a1: -1.15 * bow, az0: 0.24 * bow, az1: -0.24 * bow, ln: 0.45 * bow };
      } else {
        const nod = Math.sin(ob.t * 4.2) * 0.08;
        v.zp = { a0: -0.26, a1: -0.34 + nod, ln: 0.06 + Math.abs(nod) * 0.5, tw: Math.sin(ob.t * 2.2) * 0.08 };
      }
      if (ob.t >= 2.8) {
        const pts: [number, number][] = [];
        const addPt = (rx: number, rz: number) => {
          const safe = this.world.nearestWalkable(rx, rz, 0.14);
          if (!safe) return;
          if (pts.every((pt) => Math.hypot(pt[0] - safe.x, pt[1] - safe.z) >= 0.9)) {
            pts.push([safe.x, safe.z]);
          }
        };
        const fSpot = this.world.sideSpot(this.world.FX, this.world.FZ, p, 0.86, v);
        addPt(fSpot.x, fSpot.z);
        const arena = this.Bfs(44)[0] || this.Bfs(28)[0] || this.Bf(38) || this.Bf(36);
        if (arena) {
          const aSpot = this.world.buildingFrontSpot(arena.x, arena.z, p, 0.58, v, arena);
          addPt(aSpot.x, aSpot.z);
        }
        const tv = this.world.getTavernInfo();
        if (tv) {
          const tSpot = this.world.buildingFrontSpot(tv.x, tv.z, p, 0.62, v);
          addPt(tSpot.x, tSpot.z);
        }
        if (pts.length < 3) {
          const edge = this.world.edgeSpot();
          if (edge) addPt(edge.x, edge.z);
        }
        let guard = 0;
        while (pts.length < 3 && guard < 12) {
          guard++;
          const rs = this.world.spot();
          addPt(rs.x, rs.z);
        }
        if (!pts.length) {
          const fb = this.world.spot();
          pts.push([fb.x, fb.z]);
        }
        ob.step = 'explore';
        ob.sub = 0;
        ob.t = 0;
        ob.popDone = false;
        ob.pts = pts;
        ob.ex = pts[0][0];
        ob.ez = pts[0][1];
        this.cb.pop(p.x, p.z, '👀 ขอเดินชมสำนักหน่อยนะ!');
      }
      return;
    }

    if (ob.step === 'explore') {
      const fbPt = this.world.spot();
      const pts = ob.pts && ob.pts.length ? ob.pts : (ob.pts = [[fbPt.x, fbPt.z]]);
      const tgt = pts[0];
      if (!ob.sub) {
        ob.ex = tgt[0];
        ob.ez = tgt[1];
        if (!this.world.isWalkable(tgt[0], tgt[1], 0.12)) {
          const safe = this.world.nearestWalkable(tgt[0], tgt[1], 0.14);
          if (safe) {
            tgt[0] = safe.x;
            tgt[1] = safe.z;
            ob.ex = safe.x;
            ob.ez = safe.z;
          }
        }
        v.zt = { x: tgt[0], z: tgt[1] };
        ob.t = (ob.t || 0) + adt;
        const dTgt = Math.hypot(tgt[0] - p.x, tgt[1] - p.z);
        if (!isAirborne && ob.t > 16 && dTgt > 0.32) {
          ob.t = 0;
          smoothVaultOrReroute(tgt[0], tgt[1]);
        }
        if (!isAirborne && dTgt <= 0.32) {
          ob.sub = 1;
          ob.t = 0;
          ob.popDone = false;
          v.zt = { x: p.x, z: p.z };
        }
        return;
      }
      if (isAirborne) {
        v.zt = { x: p.x, z: p.z };
        return;
      }

      ob.t = (ob.t || 0) + adt;
      v.zt = { x: p.x, z: p.z };
      const lookYaw = Math.atan2(this.world.FX - p.x, this.world.FZ - p.z) + Math.sin(ob.t * 1.9) * 0.65;
      turn(v.m, lookYaw, adt * 4.5);
      v.zp = {
        a0: -0.2 + Math.sin(ob.t * 2.5) * 0.08,
        a1: -0.25 - Math.sin(ob.t * 2.5) * 0.06,
        ln: -0.04,
        tw: Math.sin(ob.t * 2.1) * 0.22,
      };
      if (!ob.popDone) {
        ob.popDone = true;
        const lines = [
          '💧 ปราณวิญญาณที่นี่บริสุทธิ์ยิ่งนัก!',
          '⚔️ ลานฝึกดูยิ่งใหญ่น่าเกรงขามจัง!',
          '☁️ วิวเกาะลอยฟ้างดงามมากเลย!',
        ];
        const msg = lines[(3 - pts.length) % lines.length] || '✨ สำนักช่างน่าอยู่จริง!';
        this.cb.pop(p.x, p.z, msg);
      }
      if (ob.t >= 1.8) {
        pts.shift();
        if (pts.length > 0) {
          ob.sub = 0;
          ob.t = 0;
          ob.popDone = false;
          ob.ex = pts[0][0];
          ob.ez = pts[0][1];
        } else {
          const tile = this.world.placePersonalHouseTile(v);
          if (!tile) {
            d.onboard = { step: 'done' };
            this.world.removePersonalScaffold(v);
            this.world.clearPersonalCarry(v);
            return;
          }
          this.world.grid[`${tile[0]},${tile[1]}`] = 1;
          ob.hi = tile[0];
          ob.hj = tile[1];
          ob.step = 'gather';
          ob.sub = 0;
          ob.t = 0;
          ob.gWood = 0;
          ob.gStone = 0;
          ob.gw = 0;
          ob.gn = 0;
          ob.gswp = 0;
          ob.popDone = false;
          ob.pts = undefined;
          const nd = this.world.findNearestGatherNode(p, 0);
          const sp = this.world.sideSpot(nd.x, nd.z, p, 0.34, v);
          ob.ex = sp.x;
          ob.ez = sp.z;
          v.zt = { x: sp.x, z: sp.z };
          this.cb.pop(p.x, p.z, '🪓 ไปตัดไม้กับขุดหินมาสร้างเรือนเอง!');
        }
      }
      return;
    }

    if (ob.step === 'gather') {
      if (ob.hi == null || ob.hj == null) {
        const tile = this.world.placePersonalHouseTile(v);
        if (!tile) {
          d.onboard = { step: 'done' };
          this.world.removePersonalScaffold(v);
          this.world.clearPersonalCarry(v);
          return;
        }
        this.world.grid[`${tile[0]},${tile[1]}`] = 1;
        ob.hi = tile[0];
        ob.hj = tile[1];
      }
      const hx = ob.hi - 3.5;
      const hz = ob.hj - 3.5;
      const sub = ob.sub || 0;

      if (sub === 0) {
        v._personalGatherBack = 'x';
        if (ob.ex == null || ob.ez == null || !this.world.isWalkable(ob.ex, ob.ez, 0.12)) {
          const nd = this.world.findNearestGatherNode(p, 0);
          const sp = this.world.sideSpot(nd.x, nd.z, p, 0.34, v);
          ob.ex = sp.x;
          ob.ez = sp.z;
        }
        v.zt = { x: ob.ex, z: ob.ez };
        ob.t = (ob.t || 0) + adt;
        const dSpot = Math.hypot(ob.ex - p.x, ob.ez - p.z);
        if (!isAirborne && ob.t > 16 && dSpot > 0.32) {
          const nd = this.world.findNearestGatherNode(p, 0);
          const sp = this.world.sideSpot(nd.x, nd.z, p, 0.34, v);
          ob.ex = sp.x;
          ob.ez = sp.z;
          v.zt = { x: ob.ex, z: ob.ez };
          ob.t = 0;
          smoothVaultOrReroute(ob.ex, ob.ez);
        }
        if (!isAirborne && dSpot <= 0.32) {
          const nd = this.world.findNearestGatherNode(p, 0);
          ob.sub = 1;
          ob.t = 0;
          ob.gw = 0;
          ob.gn = 0;
          ob.gswp = 0;
          ob.ex = nd.x;
          ob.ez = nd.z;
          v.zt = { x: p.x, z: p.z };
          this.cb.pop(p.x, p.z, '🪓 ตัดไม้สร้างเรือน!');
        }
        return;
      }

      if (sub === 1) {
        if (isAirborne) {
          v.zt = { x: p.x, z: p.z };
          return;
        }
        v._personalGather = 'wood';
        v.zt = { x: p.x, z: p.z };
        const tx = ob.ex ?? p.x;
        const tz = ob.ez ?? p.z;
        turn(v.m, Math.atan2(tx - p.x, tz - p.z), adt * 12);
        ob.gswp = (ob.gswp || 0) + adt;
        ob.gw = (ob.gw || 0) + dt * this.world.getUnitGatherSpd(v);
        const k = (ob.gswp * 0.92) % 1;
        const { u: u_, s: s_, r: r_ } = evalHeavyTwoHandSwing(k);
        const a1Chop = lerp(lerp(lerp(-0.78, -2.32, u_), -0.68, s_), -0.78, r_);
        const poseChop = computeTwoHandToolPose(a1Chop, lerp(lerp(-0.28, -0.4, u_), -0.2, s_), -0.84, 0.12);
        v.zp = {
          ...poseChop,
          tw: lerp(lerp(-0.08, -0.42, u_), lerp(0.32, -0.08, r_), s_),
          ln: lerp(lerp(0.06, -0.12, u_), lerp(0.38, 0.06, r_), s_),
          by: lerp(lerp(0, 0.018, u_), lerp(-0.062, 0, r_), s_),
        };
        const hitC = Math.floor(ob.gswp * 0.92 + 0.28);
        if (hitC > (ob.gn || 0)) {
          ob.gn = hitC;
          const bx = lerp(tx, p.x, 0.22);
          const bz = lerp(tz, p.z, 0.22);
          this.world.fx.woodChopFx(bx, 0.34, bz, p.x, p.z, tx, tz);
          this.cb.sfx('chop', bx, bz, { vol: 0.56, pitch: 0.9 });
        }
        if (ob.gw >= 1.65) {
          ob.gWood = 1;
          ob.sub = 2;
          ob.t = 0;
          ob.gw = 0;
          ob.gn = 0;
          v._personalGather = null;
          v.zp = null;
          this.world.attachPersonalCarry(v, 'wood');
          this.onDiscipleChore(v, 'gather', 1, 0);
          const hSpot = this.world.buildingFrontSpot(hx, hz, p, 0.55, v);
          ob.ex = hSpot.x;
          ob.ez = hSpot.z;
          v.zt = { x: hSpot.x, z: hSpot.z };
          this.cb.pop(p.x, p.z, '🪵 ได้ไม้แล้ว ขนไปลานเรือน!');
        }
        return;
      }

      if (sub === 2) {
        v._personalGatherBack = 'x';
        if (!v.carry) this.world.attachPersonalCarry(v, 'wood');
        if (ob.ex == null || ob.ez == null || !this.world.isWalkable(ob.ex, ob.ez, 0.12)) {
          const hSpot = this.world.buildingFrontSpot(hx, hz, p, 0.55, v);
          ob.ex = hSpot.x;
          ob.ez = hSpot.z;
        }
        v.zt = { x: ob.ex, z: ob.ez };
        ob.t = (ob.t || 0) + adt;
        const dSpot = Math.hypot(ob.ex - p.x, ob.ez - p.z);
        const dHome = Math.hypot(hx - p.x, hz - p.z);
        if (!isAirborne && ob.t > 16 && dSpot > 0.32 && dHome > 0.82) {
          const hSpot = this.world.buildingFrontSpot(hx, hz, p, 0.55, v);
          ob.ex = hSpot.x;
          ob.ez = hSpot.z;
          v.zt = { x: ob.ex, z: ob.ez };
          ob.t = 0;
          smoothVaultOrReroute(ob.ex, ob.ez);
        }
        if (!isAirborne && (dSpot <= 0.32 || dHome <= 0.82)) {
          this.world.clearPersonalCarry(v);
          this.world.fx.burst(hx, 0.22, hz, 0xc99654, 8, 1.1, 0.06);
          this.cb.pop(hx, hz, '🪵 วางไม้ไว้แล้ว ไปขุดหินต่อ!');
          const rk = this.world.findNearestGatherNode(p, 1);
          const rSpot = this.world.sideSpot(rk.x, rk.z, p, 0.4, v);
          ob.sub = 3;
          ob.t = 0;
          ob.ex = rSpot.x;
          ob.ez = rSpot.z;
          v.zt = { x: rSpot.x, z: rSpot.z };
        }
        return;
      }

      if (sub === 3) {
        v._personalGatherBack = 'p';
        if (ob.ex == null || ob.ez == null || !this.world.isWalkable(ob.ex, ob.ez, 0.12)) {
          const rk = this.world.findNearestGatherNode(p, 1);
          const rSpot = this.world.sideSpot(rk.x, rk.z, p, 0.4, v);
          ob.ex = rSpot.x;
          ob.ez = rSpot.z;
        }
        v.zt = { x: ob.ex, z: ob.ez };
        ob.t = (ob.t || 0) + adt;
        const dSpot = Math.hypot(ob.ex - p.x, ob.ez - p.z);
        if (!isAirborne && ob.t > 16 && dSpot > 0.32) {
          const rk = this.world.findNearestGatherNode(p, 1);
          const rSpot = this.world.sideSpot(rk.x, rk.z, p, 0.4, v);
          ob.ex = rSpot.x;
          ob.ez = rSpot.z;
          v.zt = { x: ob.ex, z: ob.ez };
          ob.t = 0;
          smoothVaultOrReroute(ob.ex, ob.ez);
        }
        if (!isAirborne && dSpot <= 0.32) {
          const rk = this.world.findNearestGatherNode(p, 1);
          ob.sub = 4;
          ob.t = 0;
          ob.gw = 0;
          ob.gn = 0;
          ob.gswp = 0;
          ob.ex = rk.x;
          ob.ez = rk.z;
          v.zt = { x: p.x, z: p.z };
          this.cb.pop(p.x, p.z, '⛏️ ขุดศิลาปราณสร้างเรือน!');
        }
        return;
      }

      if (isAirborne) {
        v.zt = { x: p.x, z: p.z };
        return;
      }
      v._personalGather = 'stone';
      v.zt = { x: p.x, z: p.z };
      const rx = ob.ex ?? p.x;
      const rz = ob.ez ?? p.z;
      turn(v.m, Math.atan2(rx - p.x, rz - p.z), adt * 12);
      ob.gswp = (ob.gswp || 0) + adt;
      ob.gw = (ob.gw || 0) + dt * this.world.getUnitGatherSpd(v);
      const k = (ob.gswp * 0.86) % 1;
      const { u: u_, s: s_, r: r_ } = evalHeavyTwoHandSwing(k);
      const a1Mine = lerp(lerp(lerp(-0.56, -2.68, u_), -0.3, s_), -0.56, r_);
      const poseMine = computeTwoHandToolPose(a1Mine, -0.26, -0.84, 0.12);
      v.zp = {
        ...poseMine,
        tw: lerp(lerp(0, -0.18, u_), lerp(0.12, 0, r_), s_),
        ln: lerp(lerp(0.06, -0.22, u_), lerp(0.56, 0.06, r_), s_),
        by: lerp(lerp(0, 0.024, u_), lerp(-0.082, 0, r_), s_),
      };
      const hitC = Math.floor(ob.gswp * 0.86 + 0.28);
      if (hitC > (ob.gn || 0)) {
        ob.gn = hitC;
        const bx = lerp(rx, p.x, 0.32);
        const bz = lerp(rz, p.z, 0.32);
        this.world.fx.stoneMineFx(bx, 0.28, bz, p.x, p.z);
        this.cb.sfx('mine', bx, bz, { vol: 0.58, pitch: 0.9 });
      }
      if (ob.gw >= 1.65) {
        ob.gStone = 1;
        ob.gw = 0;
        ob.gn = 0;
        v._personalGather = null;
        v.zp = null;
        this.world.attachPersonalCarry(v, 'stone');
        this.onDiscipleChore(v, 'gather', 1, 1);
        ob.step = 'house';
        ob.sub = 0;
        ob.t = 0;
        ob.ht = 3.2;
        ob.bw = 0;
        ob.bn = 0;
        ob.bswp = 0;
        const hSpot = this.world.buildingFrontSpot(hx, hz, p, 0.55, v);
        ob.ex = hSpot.x;
        ob.ez = hSpot.z;
        v.zt = { x: hSpot.x, z: hSpot.z };
        this.cb.pop(p.x, p.z, '🪨 ของครบแล้ว กลับไปสร้างเรือน!');
      }
      return;
    }

    if (ob.step === 'house') {
      if (ob.hi == null || ob.hj == null) {
        const tile = this.world.placePersonalHouseTile(v);
        if (!tile) {
          d.onboard = { step: 'done' };
          this.world.removePersonalScaffold(v);
          this.world.clearPersonalCarry(v);
          return;
        }
        this.world.grid[`${tile[0]},${tile[1]}`] = 1;
        ob.hi = tile[0];
        ob.hj = tile[1];
        ob.sub = 0;
        ob.t = 0;
        ob.ht = 3.2;
        ob.bw = 0;
        ob.bn = 0;
        ob.bswp = 0;
        const hx = tile[0] - 3.5;
        const hz = tile[1] - 3.5;
        const sp = this.world.buildingFrontSpot(hx, hz, p, 0.55, v);
        ob.ex = sp.x;
        ob.ez = sp.z;
        this.cb.pop(p.x, p.z, '🏡 ไปสร้างเรือนของตัวเองดีกว่า!');
      }

      const hx = ob.hi - 3.5;
      const hz = ob.hj - 3.5;
      if (!ob.sub) {
        v._personalBuild = 'walk';
        if (ob.ex == null || ob.ez == null || !this.world.isWalkable(ob.ex, ob.ez, 0.12)) {
          const sp = this.world.buildingFrontSpot(hx, hz, p, 0.55, v);
          ob.ex = sp.x;
          ob.ez = sp.z;
        }
        v.zt = { x: ob.ex, z: ob.ez };
        ob.t = (ob.t || 0) + adt;
        const distSpot = Math.hypot(ob.ex - p.x, ob.ez - p.z);
        const distCenter = Math.hypot(hx - p.x, hz - p.z);
        if (!isAirborne && ob.t > 16 && distSpot > 0.28 && distCenter > 0.8) {
          const sp = this.world.buildingFrontSpot(hx, hz, p, 0.55, v);
          ob.ex = sp.x;
          ob.ez = sp.z;
          v.zt = { x: ob.ex, z: ob.ez };
          ob.t = 0;
          smoothVaultOrReroute(ob.ex, ob.ez);
        }
        if (!isAirborne && (distSpot <= 0.28 || (distCenter <= 0.78 && distSpot <= 0.42))) {
          this.world.clearPersonalCarry(v);
          ob.sub = 1;
          ob.t = 0;
          ob.ex = p.x;
          ob.ez = p.z;
          v.zt = { x: p.x, z: p.z };
          this.cb.pop(p.x, p.z, '🔨 ลงมือสร้างเรือนส่วนตัว!');
        }
        return;
      }
      if (isAirborne) {
        v.zt = { x: p.x, z: p.z };
        return;
      }

      this.world.clearPersonalCarry(v);
      v._personalBuild = 'work';
      v.zt = { x: p.x, z: p.z };
      turn(v.m, Math.atan2(hx - p.x, hz - p.z), adt * 12);
      if (!v.hSc) {
        v.hSc = this.world.spawnPersonalScaffold(ob.hi, ob.hj);
      }
      ob.bswp = (ob.bswp || 0) + adt;
      const ht = ob.ht || 3.2;
      const workAdd =
        dt *
        (1 + (this.st.rest ? 0.5 : 0) + this.crf()) *
        this.world.getUnitBuildSpd(v);
      ob.bw = (ob.bw || 0) + workAdd;

      const kPhase = (ob.bswp * 1.05) % 1;
      const { u: u_, s: s_, r: r_ } = evalHeavyTwoHandSwing(kPhase);
      const a1Build = lerp(lerp(lerp(-0.72, -2.38, u_), -0.52, s_), -0.72, r_);
      const poseBuild = computeTwoHandToolPose(a1Build, lerp(lerp(-0.26, -0.34, u_), -0.22, s_), -0.84, 0.11);
      v.zp = {
        ...poseBuild,
        tw: lerp(lerp(-0.04, -0.22, u_), lerp(0.16, -0.04, r_), s_),
        ln: lerp(lerp(0.08, -0.08, u_), lerp(0.38, 0.08, r_), s_),
        by: lerp(lerp(0, 0.015, u_), lerp(-0.052, 0, r_), s_),
      };

      const n = Math.floor(ob.bswp * 1.05 + 0.28);
      if (n > (ob.bn || 0)) {
        ob.bn = n;
        const hCur = Math.min(1, ob.bw / ht);
        const fxX = lerp(p.x, hx, 0.45);
        const fxZ = lerp(p.z, hz, 0.45);
        const fxY = 0.22 + hCur * 0.42;
        this.world.fx.buildHammerFx(fxX, fxY, fxZ);
        this.cb.sfx('build_tick', fxX, fxZ, { vol: 0.56, pitch: 0.9 });
      }
      const qMesh = v.hSc.userData.p as THREE.Mesh;
      const hProg = Math.min(1, ob.bw / ht);
      qMesh.scale.y = Math.max(0.01, hProg * 0.7);
      qMesh.position.y = hProg * 0.35;

      if (ob.bw >= ht) {
        const hi = ob.hi;
        const hj = ob.hj;
        this.world.removePersonalScaffold(v);
        this.world.clearPersonalCarry(v);
        const ownerName = d.name || `ศิษย์ #${this.eid(v)}`;
        const built = this.world.addDiscipleHouse(hi, hj, d.ln, ownerName, true, 1);
        if (built) {
          d.house = { i: hi, j: hj, built: true, ln: d.ln, lv: 1 };
        }
        d.onboard = { step: 'done' };
        this.world.fx.buildCompleteFx(hx, hz);
        this.onDiscipleChore(v, 'build', 1);
        this.cb.pop(hx, hz, `🏡 เรือนของ ${ownerName}!`);
        this.cb.toast(`🏡 ${ownerName} เก็บของสร้างเรือนส่วนตัวสำเร็จ!`);
      }
    }
  }

  private stepHouseUpgrade(
    v: VillagerEntity,
    d: DiscipleData,
    p: THREE.Vector3,
    dt: number,
    adt: number
  ): void {
    const hu = d.houseUp;
    const house = d.house;
    if (!hu || !house?.built) {
      d.houseUp = null;
      this.world.removePersonalScaffold(v);
      this.world.clearPersonalCarry(v);
      return;
    }
    const hBld = this.getDiscipleHouse(d);
    if (!hBld || (hBld.l || 1) >= hu.targetLv) {
      if (hBld) house.lv = Math.max(1, Math.min(5, hBld.l || 1));
      d.houseUp = null;
      this.world.removePersonalScaffold(v);
      this.world.clearPersonalCarry(v);
      return;
    }
    const hx = house.i - 3.5;
    const hz = house.j - 3.5;
    const isAirborne = ((p as GhostVector3).ghost || 0) > 0;
    const smoothVaultOrReroute = (tx: number, tz: number) => {
      if (!isAirborne && Math.hypot(tx - p.x, tz - p.z) >= 1.25) {
        const pAny: GhostVector3 = p;
        const vh = this.world.vaultHeightAt(p.x, p.z, tx, tz);
        const dur = Math.max(1.04, Math.min(1.62, 0.88 + vh * 0.22));
        pAny.ghostH = vh;
        pAny.ghostDur = dur;
        pAny.ghost = dur;
        pAny.ghostExt = 0;
        pAny.windT = 0.14;
        if (this.v !== 1 && !this.FAR) {
          this.world.fx.jumpWind(p.x, this.world.jy(p), p.z, 0xeaf8ff, 0.62, 'takeoff');
        }
        this.cb.sfx('jump', p.x, p.z, { vol: 0.5 });
      }
    };

    if (hu.step === 'gather') {
      const sub = hu.sub || 0;
      if (sub === 0) {
        v._personalGatherBack = 'x';
        if (hu.ex == null || hu.ez == null || !this.world.isWalkable(hu.ex, hu.ez, 0.12)) {
          const nd = this.world.findNearestGatherNode(p, 0);
          const sp = this.world.sideSpot(nd.x, nd.z, p, 0.34, v);
          hu.ex = sp.x;
          hu.ez = sp.z;
        }
        v.zt = { x: hu.ex, z: hu.ez };
        hu.t = (hu.t || 0) + adt;
        const dSpot = Math.hypot(hu.ex - p.x, hu.ez - p.z);
        if (!isAirborne && hu.t > 16 && dSpot > 0.32) {
          const nd = this.world.findNearestGatherNode(p, 0);
          const sp = this.world.sideSpot(nd.x, nd.z, p, 0.34, v);
          hu.ex = sp.x;
          hu.ez = sp.z;
          v.zt = { x: hu.ex, z: hu.ez };
          hu.t = 0;
          smoothVaultOrReroute(hu.ex, hu.ez);
        }
        if (!isAirborne && dSpot <= 0.32) {
          const nd = this.world.findNearestGatherNode(p, 0);
          hu.sub = 1;
          hu.t = 0;
          hu.gw = 0;
          hu.gn = 0;
          hu.gswp = 0;
          hu.ex = nd.x;
          hu.ez = nd.z;
          v.zt = { x: p.x, z: p.z };
          this.cb.pop(p.x, p.z, `🪓 ตัดไม้อัปเรือน Lv.${hu.targetLv}!`);
        }
        return;
      }

      if (sub === 1) {
        if (isAirborne) {
          v.zt = { x: p.x, z: p.z };
          return;
        }
        v._personalGather = 'wood';
        v.zt = { x: p.x, z: p.z };
        const tx = hu.ex ?? p.x;
        const tz = hu.ez ?? p.z;
        turn(v.m, Math.atan2(tx - p.x, tz - p.z), adt * 12);
        hu.gswp = (hu.gswp || 0) + adt;
        hu.gw = (hu.gw || 0) + dt * this.world.getUnitGatherSpd(v);
        const k = (hu.gswp * 0.92) % 1;
        const { u: u_, s: s_, r: r_ } = evalHeavyTwoHandSwing(k);
        const a1ChopUp = lerp(lerp(lerp(-0.78, -2.32, u_), -0.68, s_), -0.78, r_);
        const poseChopUp = computeTwoHandToolPose(a1ChopUp, lerp(lerp(-0.28, -0.4, u_), -0.2, s_), -0.84, 0.12);
        v.zp = {
          ...poseChopUp,
          tw: lerp(lerp(-0.08, -0.42, u_), lerp(0.32, -0.08, r_), s_),
          ln: lerp(lerp(0.06, -0.12, u_), lerp(0.38, 0.06, r_), s_),
          by: lerp(lerp(0, 0.018, u_), lerp(-0.062, 0, r_), s_),
        };
        const hitC = Math.floor(hu.gswp * 0.92 + 0.28);
        if (hitC > (hu.gn || 0)) {
          hu.gn = hitC;
          const bx = lerp(tx, p.x, 0.22);
          const bz = lerp(tz, p.z, 0.22);
          this.world.fx.woodChopFx(bx, 0.34, bz, p.x, p.z, tx, tz);
          this.cb.sfx('chop', bx, bz, { vol: 0.56, pitch: 0.9 });
        }
        if (hu.gw >= 1.65) {
          hu.sub = 2;
          hu.t = 0;
          hu.gw = 0;
          hu.gn = 0;
          v._personalGather = null;
          v.zp = null;
          this.world.attachPersonalCarry(v, 'wood');
          this.onDiscipleChore(v, 'gather', 1, 0);
          const hSpot = this.world.buildingFrontSpot(hx, hz, p, 0.55, v);
          hu.ex = hSpot.x;
          hu.ez = hSpot.z;
          v.zt = { x: hSpot.x, z: hSpot.z };
          this.cb.pop(p.x, p.z, '🪵 ขนไม้กลับเรือน!');
        }
        return;
      }

      if (sub === 2) {
        v._personalGatherBack = 'x';
        if (!v.carry) this.world.attachPersonalCarry(v, 'wood');
        if (hu.ex == null || hu.ez == null || !this.world.isWalkable(hu.ex, hu.ez, 0.12)) {
          const hSpot = this.world.buildingFrontSpot(hx, hz, p, 0.55, v);
          hu.ex = hSpot.x;
          hu.ez = hSpot.z;
        }
        v.zt = { x: hu.ex, z: hu.ez };
        hu.t = (hu.t || 0) + adt;
        const dSpot = Math.hypot(hu.ex - p.x, hu.ez - p.z);
        const dHome = Math.hypot(hx - p.x, hz - p.z);
        if (!isAirborne && hu.t > 16 && dSpot > 0.32 && dHome > 0.82) {
          const hSpot = this.world.buildingFrontSpot(hx, hz, p, 0.55, v);
          hu.ex = hSpot.x;
          hu.ez = hSpot.z;
          v.zt = { x: hu.ex, z: hu.ez };
          hu.t = 0;
          smoothVaultOrReroute(hu.ex, hu.ez);
        }
        if (!isAirborne && (dSpot <= 0.32 || dHome <= 0.82)) {
          this.world.clearPersonalCarry(v);
          this.world.fx.burst(hx, 0.25, hz, 0xc99654, 8, 1.1, 0.06);
          this.cb.pop(hx, hz, '🪵 วางไม้ไว้แล้ว ไปขุดหินต่อ!');
          const rk = this.world.findNearestGatherNode(p, 1);
          const rSpot = this.world.sideSpot(rk.x, rk.z, p, 0.4, v);
          hu.sub = 3;
          hu.t = 0;
          hu.ex = rSpot.x;
          hu.ez = rSpot.z;
          v.zt = { x: rSpot.x, z: rSpot.z };
        }
        return;
      }

      if (sub === 3) {
        v._personalGatherBack = 'p';
        if (hu.ex == null || hu.ez == null || !this.world.isWalkable(hu.ex, hu.ez, 0.12)) {
          const rk = this.world.findNearestGatherNode(p, 1);
          const rSpot = this.world.sideSpot(rk.x, rk.z, p, 0.4, v);
          hu.ex = rSpot.x;
          hu.ez = rSpot.z;
        }
        v.zt = { x: hu.ex, z: hu.ez };
        hu.t = (hu.t || 0) + adt;
        const dSpot = Math.hypot(hu.ex - p.x, hu.ez - p.z);
        if (!isAirborne && hu.t > 16 && dSpot > 0.32) {
          const rk = this.world.findNearestGatherNode(p, 1);
          const rSpot = this.world.sideSpot(rk.x, rk.z, p, 0.4, v);
          hu.ex = rSpot.x;
          hu.ez = rSpot.z;
          v.zt = { x: hu.ex, z: hu.ez };
          hu.t = 0;
          smoothVaultOrReroute(hu.ex, hu.ez);
        }
        if (!isAirborne && dSpot <= 0.32) {
          const rk = this.world.findNearestGatherNode(p, 1);
          hu.sub = 4;
          hu.t = 0;
          hu.gw = 0;
          hu.gn = 0;
          hu.gswp = 0;
          hu.ex = rk.x;
          hu.ez = rk.z;
          v.zt = { x: p.x, z: p.z };
          this.cb.pop(p.x, p.z, `⛏️ ขุดศิลาอัปเรือน Lv.${hu.targetLv}!`);
        }
        return;
      }

      if (isAirborne) {
        v.zt = { x: p.x, z: p.z };
        return;
      }
      v._personalGather = 'stone';
      v.zt = { x: p.x, z: p.z };
      const rx = hu.ex ?? p.x;
      const rz = hu.ez ?? p.z;
      turn(v.m, Math.atan2(rx - p.x, rz - p.z), adt * 12);
      hu.gswp = (hu.gswp || 0) + adt;
      hu.gw = (hu.gw || 0) + dt * this.world.getUnitGatherSpd(v);
      const k = (hu.gswp * 0.86) % 1;
      const { u: u_, s: s_, r: r_ } = evalHeavyTwoHandSwing(k);
      const a1MineUp = lerp(lerp(lerp(-0.56, -2.68, u_), -0.3, s_), -0.56, r_);
      const poseMineUp = computeTwoHandToolPose(a1MineUp, -0.26, -0.84, 0.12);
      v.zp = {
        ...poseMineUp,
        tw: lerp(lerp(0, -0.18, u_), lerp(0.12, 0, r_), s_),
        ln: lerp(lerp(0.06, -0.22, u_), lerp(0.56, 0.06, r_), s_),
        by: lerp(lerp(0, 0.024, u_), lerp(-0.082, 0, r_), s_),
      };
      const hitC = Math.floor(hu.gswp * 0.86 + 0.28);
      if (hitC > (hu.gn || 0)) {
        hu.gn = hitC;
        const bx = lerp(rx, p.x, 0.32);
        const bz = lerp(rz, p.z, 0.32);
        this.world.fx.stoneMineFx(bx, 0.28, bz, p.x, p.z);
        this.cb.sfx('mine', bx, bz, { vol: 0.58, pitch: 0.9 });
      }
      if (hu.gw >= 1.65) {
        hu.gw = 0;
        hu.gn = 0;
        v._personalGather = null;
        v.zp = null;
        this.world.attachPersonalCarry(v, 'stone');
        this.onDiscipleChore(v, 'gather', 1, 1);
        hu.step = 'build';
        hu.sub = 0;
        hu.t = 0;
        hu.ht = 2.8 + hu.targetLv * 0.35;
        hu.bw = 0;
        hu.bn = 0;
        hu.bswp = 0;
        const hSpot = this.world.buildingFrontSpot(hx, hz, p, 0.55, v);
        hu.ex = hSpot.x;
        hu.ez = hSpot.z;
        v.zt = { x: hSpot.x, z: hSpot.z };
        this.cb.pop(p.x, p.z, `🪨 กลับไปอัปเรือน Lv.${hu.targetLv}!`);
      }
      return;
    }

    if (!hu.sub) {
      v._personalBuild = 'walk';
      if (hu.ex == null || hu.ez == null || !this.world.isWalkable(hu.ex, hu.ez, 0.12)) {
        const sp = this.world.buildingFrontSpot(hx, hz, p, 0.55, v);
        hu.ex = sp.x;
        hu.ez = sp.z;
      }
      v.zt = { x: hu.ex, z: hu.ez };
      hu.t = (hu.t || 0) + adt;
      const distSpot = Math.hypot(hu.ex - p.x, hu.ez - p.z);
      const distCenter = Math.hypot(hx - p.x, hz - p.z);
      if (!isAirborne && hu.t > 16 && distSpot > 0.28 && distCenter > 0.8) {
        const sp = this.world.buildingFrontSpot(hx, hz, p, 0.55, v);
        hu.ex = sp.x;
        hu.ez = sp.z;
        v.zt = { x: hu.ex, z: hu.ez };
        hu.t = 0;
        smoothVaultOrReroute(hu.ex, hu.ez);
      }
      if (!isAirborne && (distSpot <= 0.28 || (distCenter <= 0.78 && distSpot <= 0.42))) {
        this.world.clearPersonalCarry(v);
        hu.sub = 1;
        hu.t = 0;
        hu.ex = p.x;
        hu.ez = p.z;
        v.zt = { x: p.x, z: p.z };
        this.cb.pop(p.x, p.z, `🔨 อัปเกรดเรือน Lv.${hu.targetLv}!`);
      }
      return;
    }
    if (isAirborne) {
      v.zt = { x: p.x, z: p.z };
      return;
    }

    this.world.clearPersonalCarry(v);
    v._personalBuild = 'work';
    v.zt = { x: p.x, z: p.z };
    turn(v.m, Math.atan2(hx - p.x, hz - p.z), adt * 12);
    if (!v.hSc) {
      v.hSc = this.world.spawnPersonalScaffold(house.i, house.j);
    }
    hu.bswp = (hu.bswp || 0) + adt;
    const ht = hu.ht || 3.4;
    const workAdd =
      dt *
      (1 + (this.st.rest ? 0.5 : 0) + this.crf()) *
      this.world.getUnitBuildSpd(v);
    hu.bw = (hu.bw || 0) + workAdd;

    const kPhase = (hu.bswp * 1.05) % 1;
    const { u: u_, s: s_, r: r_ } = evalHeavyTwoHandSwing(kPhase);
    const a1BuildUp = lerp(lerp(lerp(-0.72, -2.38, u_), -0.52, s_), -0.72, r_);
    const poseBuildUp = computeTwoHandToolPose(a1BuildUp, lerp(lerp(-0.26, -0.34, u_), -0.22, s_), -0.84, 0.11);
    v.zp = {
      ...poseBuildUp,
      tw: lerp(lerp(-0.04, -0.22, u_), lerp(0.16, -0.04, r_), s_),
      ln: lerp(lerp(0.08, -0.08, u_), lerp(0.38, 0.08, r_), s_),
      by: lerp(lerp(0, 0.015, u_), lerp(-0.052, 0, r_), s_),
    };

    const n = Math.floor(hu.bswp * 1.05 + 0.28);
    if (n > (hu.bn || 0)) {
      hu.bn = n;
      const hCur = Math.min(1, hu.bw / ht);
      const fxX = lerp(p.x, hx, 0.45);
      const fxZ = lerp(p.z, hz, 0.45);
      const fxY = 0.22 + hCur * 0.46;
      this.world.fx.buildHammerFx(fxX, fxY, fxZ);
      this.cb.sfx('build_tick', fxX, fxZ, { vol: 0.56, pitch: 0.9 });
    }
    const qMesh = v.hSc.userData.p as THREE.Mesh;
    const hProg = Math.min(1, hu.bw / ht);
    qMesh.scale.y = Math.max(0.01, hProg * 0.75);
    qMesh.position.y = hProg * 0.37;

    if (hu.bw >= ht) {
      const hi = house.i;
      const hj = house.j;
      const nextLv = Math.max(2, Math.min(5, hu.targetLv));
      this.world.removePersonalScaffold(v);
      this.world.clearPersonalCarry(v);
      const ownerName = d.name || `ศิษย์ #${this.eid(v)}`;
      this.world.upgradeDiscipleHouse(hi, hj, nextLv, d.ln, ownerName);
      house.lv = nextLv;
      d.houseUp = null;
      this.world.fx.buildCompleteFx(hx, hz);
      this.onDiscipleChore(v, 'build', nextLv);
      this.cb.pop(hx, hz, `🏡 เรือนของ ${ownerName} Lv.${nextLv}!`);
      this.cb.toast(`🏡 ${ownerName} เก็บของอัปเกรดเรือนส่วนตัวเป็น Lv.${nextLv}!`);
    }
  }

  public ensureDiscipleInitialized(v: VillagerEntity, idxHint?: number): void {
    if (v.wk) return;
    const i = idxHint ?? this.world.vs.indexOf(v);
    if (!v.sx) {
      const fromSave = i >= 0 ? this.st.dis[i] : undefined;
      v.sx = fromSave || this.createNoviceDisciple(Math.max(0, i));
      const d = v.sx;
      const safeSlot = Math.max(0, i);
      if (d.g !== 0 && d.g !== 1) {
        d.g = safeSlot % 2 ? 1 : 0;
      }
      this.assignDiscipleName(d, safeSlot);
      d.eq = d.eq || {};
      ensureDiscipleGear(d, (this.st.eqInv ||= []));
      ensureDiscipleLook(d, safeSlot);
      if (fromSave) {
        if (!d.house?.built && !d.onboard) {
          d.onboard = { step: 'gather', sub: 0, t: 0 };
          d.houseUp = null;
        } else if (
          (d.onboard?.step === 'gather' || d.onboard?.step === 'house') &&
          d.onboard.hi != null &&
          d.onboard.hj != null
        ) {
          const rKey = `${d.onboard.hi},${d.onboard.hj}`;
          const cell = this.world.grid[rKey];
          if (!cell || cell === 1) {
            this.world.grid[rKey] = 1;
            if (d.onboard.step === 'gather') {
              d.onboard.sub = d.onboard.gWood ? 3 : 0;
              d.onboard.ex = undefined;
              d.onboard.ez = undefined;
            } else {
              d.onboard.sub = 0;
            }
          } else {
            d.onboard.hi = undefined;
            d.onboard.hj = undefined;
            d.onboard.sub = 0;
            d.onboard.ex = undefined;
            d.onboard.ez = undefined;
          }
        }
        if (d.houseUp) {
          if (!d.house?.built) {
            d.houseUp = null;
          } else {
            d.houseUp.ex = undefined;
            d.houseUp.ez = undefined;
            if (d.houseUp.step === 'gather') {
              d.houseUp.sub = (d.houseUp.sub || 0) >= 3 ? 3 : 0;
            } else {
              d.houseUp.sub = 0;
            }
          }
        }
      } else {
        this.cb.pop(v.m.position.x, v.m.position.z, `🌟 ${d.name || 'ศิษย์ใหม่'}`);
      }
      this.orb(v);
    } else {
      if (!v.sx.name) {
        this.assignDiscipleName(v.sx, Math.max(0, i));
      }
      if (!v.sx.house?.built && !v.sx.onboard) {
        v.sx.onboard = { step: 'gather', sub: 0, t: 0 };
        v.sx.houseUp = null;
      }
      ensureDiscipleQuest(v.sx, Math.max(1, this.st?.un || 1), { hasFarm: this.hasSectFarm() });
      if (ensureDiscipleGear(v.sx, (this.st.eqInv ||= []))) {
        this.orb(v);
      }
    }
  }

  public tick(): void {
    if (!this.cb.getRun() || this.cb.getPaused()) return;
    if (this.st.au[3]) this.asc(true);

    this.world.vs.forEach((v, i) => {
      if (!v.wk) this.ensureDiscipleInitialized(v, i);
    });

    for (const [k, cond] of [
      [5, this.el_().some((v) => v.sx && v.sx.ln >= 0)],
      [10, this.st.un >= 2],
      [15, this.st.un >= 3],
      [20, this.st.un >= 4],
      [25, this.world.vs.some((v) => v.sx && v.sx.t >= 3)],
    ] as [number, boolean][]) {
      if (cond && !this.st.sd.includes(k)) {
        this.st.sd.push(k);
        this.cb.story(k);
        break;
      }
    }

    const el = this.world.vs.filter((v) => v.sx && v.sx.lv >= 100).length;
    const mult = (1 + 0.05 * el + 0.1 * gf(this.BL(37)) + 0.08 * (this.st.tomb || 0)) * this.dq();
    const on: VillagerEntity[][] = this.IS.map(() => []);
    let bx = 0;

    const teaN = this.world.vs.filter((u) => u.sx && u.sx.rt && u.sx.rt.ph === 2 && u.sx.st !== 'heal').length;
    if (teaN >= 3) this.cb.toast(`🤝 ศิษย์ ${teaN} คนจิบชาร่วมวง — ได้บัฟร่วมแรงร่วมใจ`);

    // AI Dynamic Allocation: evaluate sect construction/resource needs vs combat readiness
    const hasActiveBuildJob = !!this.world.job;
    const minResRatio =
      Math.min(this.world.wood, this.world.stone, this.world.dirt, this.world.water) /
      Math.max(1, this.world.capR || 100);
    const sectNeedsSupport = hasActiveBuildJob || minResRatio < 0.25;
    const aiRaidSet = new Set<number>();
    const aiRaidCandidates: { idx: number; score: number }[] = [];

    if (this.st.raid && this.IS.length > 0) {
      this.world.vs.forEach((v, idx) => {
        const d = v.sx;
        if (!d || v.wk || (v.drop || 0) > 0 || d.ko || v.riftExit || v.towerJumpRet || v.towerJumpIn) return;
        if (d.st === 'tower' || d.st === 'heal') return;
        if (d.ln < 0 || d.ln === 5 || d.lv < 5) return;
        if (d.dao || d.as || d.houseUp || d.ceremony || this.isDiscipleOnboarding(d)) return;
        if (this.ceremonyParticipants.includes(v) || !!v.ceremonyFinish) return;
        const mhp = this.maxHpOf(d);
        if (d.hp < mhp * 0.35) return;
        const hasGatherQ = !!(
          d.quest &&
          d.quest.cur < d.quest.target &&
          (d.quest.kind === 'wood' || d.quest.kind === 'stone' || d.quest.kind === 'water' || d.quest.kind === 'herb')
        );
        if (hasGatherQ) return;

        if (this.st.rest) return;
        const hasCombatQ = !!(
          d.quest &&
          d.quest.cur < d.quest.target &&
          (d.quest.kind === 'kill' || d.quest.kind === 'boss')
        );
        if (hasCombatQ && d.hp >= mhp * 0.65) {
          aiRaidSet.add(idx);
          return;
        }

        let score = Math.min(120, this.cp(d) * 0.04);
        if (d.st === 'raid') score += v.av2?.lp ? 520 : 340;
        if (d.hp >= mhp * 0.72) score += 240;
        else if (d.hp < mhp * 0.6) score -= 450;
        if (d.ln >= 0 && d.ln <= 3) score += 140;
        if (d.ln === 4 && sectNeedsSupport) score -= 220;
        aiRaidCandidates.push({ idx, score });
      });

      aiRaidCandidates.sort((a, b) => b.score - a.score);
      const totalEligible = aiRaidSet.size + aiRaidCandidates.length;
      const aiShare =
        this.st.pol === 1
          ? 1
          : this.st.pol === 0
            ? sectNeedsSupport
              ? 0.28
              : 0.42
            : sectNeedsSupport
              ? 0.62
              : 0.78;
      const desiredRaiders =
        this.st.pol === 1
          ? totalEligible
          : Math.max(totalEligible > 0 ? 1 : 0, Math.round(totalEligible * aiShare));

      for (const c of aiRaidCandidates) {
        if (aiRaidSet.size >= desiredRaiders) {
          // Keep already-engaged raiders from dropping mid-fight unless hurt
          const cv = this.world.vs[c.idx];
          if (!(cv?.sx?.st === 'raid' && cv.av2?.lp)) continue;
        }
        aiRaidSet.add(c.idx);
      }
    }

    const plannedZoneCounts = this.IS.map((_, zi) =>
      this.world.vs.reduce((cnt, w) => (!w.wk && w.sx?.st === 'raid' && w.sx.isl === zi ? cnt + 1 : cnt), 0)
    );

    this.world.vs.forEach((v, idx) => {
      const d = v.sx;
      if (!d || (v.drop || 0) > 0 || d.ko || v.riftExit || v.towerJumpRet || v.towerJumpIn) return;
      const onTowerPartyNow = d.st === 'tower' && this.towerRun.party.some((m) => m.vsIdx === idx);
      const mhp = this.maxHpOf(d);
      if (d.hp > mhp) d.hp = mhp;
      if ((d.mo || 0) > 0) d.mo!--;
      const isManualControlled =
        this.world.manualControl.active && this.world.manualControl.vsIdx === idx;
      if (isManualControlled) {
        if (v.retWarp) v.retWarp = null;
        if (v.towerJumpRet) v.towerJumpRet = null;
      }
      if (v.retWarp) {
        if (d.hp < mhp * 0.35) v.retWarp.destSt = 'heal';
        d.hp = Math.min(mhp, d.hp + mhp * 0.004);
        return;
      }
      if (this.st.au[1] && d.t < 4 && d.lv >= (CP[d.t] ?? 1e9)) {
        this.tryAutoBreakthrough(v);
      }
      if (d.st === 'tower') {
        if (onTowerPartyNow) return;
        if (v.towerOnSect) {
          if (d.hp < mhp * 0.35) {
            this.returnSingleTowerDisciple(idx, 'heal', 0);
          }
          return;
        }
        d.st = d.hp < mhp * 0.35 ? 'heal' : 'home';
        d.isl = -1;
        d.out = 0;
        v.towerOnSect = false;
        v.towerWalk = null;
        v.hold = 0;
        v.m.visible = true;
      }
      if (d.st === 'abyss') {
        if (d.hp < 0) d.hp = 0;
        return;
      }
      if (!isManualControlled) {
        if (d.st !== 'raid' && d.hp < mhp * 0.35) {
          d.st = 'heal';
          this.world.abortDiscipleWork(v);
        } else if (d.st === 'heal' && d.hp > mhp * 0.98) d.st = 'home';
      }

      const isOnboarding = this.isDiscipleOnboarding(d);
      const isHouseUpgrading = !!d.houseUp;
      const inCeremony = this.ceremonyParticipants.includes(v) || !!v.ceremonyFinish;
      const pendingCeremony = !!d.ceremony || inCeremony || (d.lv >= 5 && d.ln < 0 && !isOnboarding);
      if (d.lv >= 5 && d.ln < 0 && !d.ceremony && !isOnboarding && !d.dao && !d.as && d.st === 'home') {
        this.autoAwakenDiscipleLineage(v);
      }

      if (isManualControlled) {
        if (d.st === 'raid' && !d.ko) {
          const safeIsl = Math.max(0, Math.min(Math.max(0, this.st.un - 1), d.isl < 0 ? 0 : d.isl));
          d.isl = safeIsl;
          d.out = 1;
          v.hold = 1;
          v.m.visible = false;
          if (v.m.position.z > -12 && !v.raidWarp && !v.retWarp && !v.riftExit) {
            v.raidWarp = { isl: safeIsl, t: 0, du: 1.5 };
          }
        } else if (d.st !== 'raid') {
          d.out = 0;
          d.isl = -1;
          if (d.st === 'heal' && d.hp > mhp * 0.98) d.st = 'home';
        }
      } else {
        const aiWantsRaid = aiRaidSet.has(idx);
        if (
          d.st !== 'raid' &&
          !d.as &&
          !d.dao &&
          !isOnboarding &&
          !isHouseUpgrading &&
          !pendingCeremony &&
          (v.postCombatPauseT || 0) <= 0
        ) {
          this.rtTick(v, d, teaN, aiWantsRaid);
        }

        let g = -1;
        if (
          aiWantsRaid &&
          (d.st === 'raid' || (d.rt && d.rt.ph === 3))
        ) {
          const prevIslCheck = d.st === 'raid' ? d.isl : -1;
          g = d.st === 'raid' && v.av2?.lp && d.isl >= 0 ? d.isl : this.zoneGo(d, plannedZoneCounts);
          if (g >= 0 && g !== prevIslCheck) {
            if (prevIslCheck >= 0 && plannedZoneCounts[prevIslCheck] > 0) plannedZoneCounts[prevIslCheck]--;
            plannedZoneCounts[g] = (plannedZoneCounts[g] || 0) + 1;
          }
        }

        const was = !!d.out;
        const prevIsl = d.isl;
        const wantHealReturnRaw = d.hp < mhp * 0.35;
        const manualRecall = !this.st.raid || !!this.st.rest;
        const combatAge = this.frTime - (v.lastCombatAt ?? -99);
        const isMidCombatAction =
          (v.av2?.swt ?? 0) > 0 ||
          !!v.av2?.chargeHold ||
          !!v.av2?.pendingCharge ||
          !!v.av2?.chargeSeq;
        const postCombatHoldSec = wantHealReturnRaw ? 1.1 : 2.05;
        const holdPostCombatPause =
          !manualRecall &&
          was &&
          d.st === 'raid' &&
          prevIsl >= 0 &&
          !!v.hold &&
          !v.raidWarp &&
          !v.retWarp &&
          (g !== prevIsl || wantHealReturnRaw) &&
          (isMidCombatAction || (v.av2?.postCombatPauseT || 0) > 0 || combatAge < postCombatHoldSec);
        if (holdPostCombatPause) {
          if (g >= 0 && g !== prevIsl) {
            if (plannedZoneCounts[g] > 0) plannedZoneCounts[g]--;
            plannedZoneCounts[prevIsl] = (plannedZoneCounts[prevIsl] || 0) + 1;
          }
          g = prevIsl;
        }
        if (d.st !== 'heal') d.st = g >= 0 ? 'raid' : 'home';
        const wantHealReturn = !holdPostCombatPause && wantHealReturnRaw;
        if (wantHealReturn && was) {
          d.st = 'heal';
          g = -1;
        }
        d.isl = g;
        if (d.st === 'raid' && !wantHealReturn) {
          this.world.abortDiscipleWork(v);
          if (v.m.position.z > -12) {
            if (!v.raidWarp) {
              v.raidWarp = { isl: g, t: 0, du: 2.35 };
              v.tr = null;
              v.zt = null;
              v.zp = null;
              v.pk = null;
              v.task = null;
              if (v.br) this.world.brEnd(v);
            } else {
              v.raidWarp.isl = g;
            }
            v.hold = 1;
            v.m.visible = false;
            d.out = 1;
          } else {
            this.disposeKr(v);
            v.raidWarp = null;
            v.hold = 1;
            v.m.visible = false;
            v.tr = null;
            v.zt = null;
            v.zp = null;
            d.out = 1;
          }
        } else if (was) {
          const destSt: 'home' | 'heal' = d.st === 'heal' || wantHealReturn ? 'heal' : 'home';
          v.atkMove = null;
          this.world.fx.cancelUltimateAura(`u:${idx}`);
          this.world.fx.cancelGuardBarrier(`g:${idx}`);
          if (v.av2) {
            v.av2.swt = 0;
            v.av2.pendingSkill = null;
            v.av2.pendingCharge = false;
            v.av2.chargeSeq = null;
            v.av2.chargeStepIdx = 0;
            v.av2.chargeHold = false;
            v.av2.chargeT = 0;
            v.av2.chargeDur = 0;
            v.av2.chargeFxCd = 0;
            v.av2.comboPause = 0;
            v.av2.guardT = 0;
            v.av2.guardDeflectT = 0;
            v.av2.dodgeT = 0;
            v.av2.dodgeLatX = 0;
            v.av2.dodgeLatZ = 0;
            v.av2.hurtT = 0;
            v.av2.lp = null;
            v.av2.jumpT = 0;
            v.av2.ed = null;
            v.av2.ld = 0;
          }
          v.guardT = 0;
          if (v.raidWarp) {
            this.cancelRaidWarpOnSect(v);
            d.out = 0;
            d.isl = -1;
            d.st = destSt;
            d.rt = null;
            d.bf = null;
            v.tr = null;
            v.zt = null;
            v.zp = null;
          } else if (v.hold && prevIsl >= 0 && v.m.position.z < -12) {
            v.retWarp = { isl: prevIsl, t: 0, du: 3.1, destSt };
            d.out = 1;
            d.isl = prevIsl;
            d.st = destSt;
            v.tr = null;
            v.zt = null;
            v.zp = null;
            v.hold = 1;
            v.m.visible = false;
          } else if (v.m.position.z < -12) {
            this.spawnSectRiftReturn(v, destSt);
          } else {
            d.out = 0;
            d.rt = null;
            d.bf = null;
            v.tr = null;
            v.zt = null;
            v.zp = null;
            v.hold = 0;
            v.m.visible = true;
            if (!this.world.isWalkable(v.m.position.x, v.m.position.z, 0.12)) {
              const safe = this.world.nearestWalkable(v.m.position.x, v.m.position.z, 0.14) || this.world.spot();
              v.m.position.set(safe.x, 0, safe.z);
            }
            v.tx = v.m.position.x;
            v.tz = v.m.position.z;
          }
        }
      }

      const houseHealMul = 1 + 0.12 * Math.max(0, (d.house?.lv ?? 1) - 1);
      if (d.st === 'heal') {
        d.hp = Math.min(mhp, d.hp + mhp * (0.005 + 0.005 * Math.min(1, this.BL(39) / 30)) * houseHealMul);
      } else if (d.st === 'home' && d.hp < mhp) {
        d.hp = Math.min(mhp, d.hp + mhp * 0.008 * houseHealMul);
      }

      const tierExpMul = 1 + 0.08 * Math.max(0, d.t || 0);
      const es = effStats(d);
      const trBonus =
        d.st === 'home' && v.tr && v.tr.t > 0
          ? d.ln < 0
            ? 1.35
            : d.ln === 5
            ? 1.18
            : 1.08
          : d.st === 'home' && d.ln < 0 && (v.job || v.task || v.fe || v.pk?.td)
          ? 1.2
          : d.st === 'home' && d.ln === 5 && (v.job || v.task || v.fe || v.pk?.td)
          ? 1.12
          : 1;
      const isSectTraining = d.st !== 'raid';
      const baseTickExp = isSectTraining ? 0.022 : 0.075;
      const wisScale = isSectTraining ? 1 + Math.min(1.2, es[4] * 0.015) : 1 + es[4] * 0.03;
      const expGain =
        baseTickExp *
        wisScale *
        tierExpMul *
        mult *
        trBonus *
        (d.st === 'raid'
          ? d.isl >= 0 && !this.MN[d.isl].some((m) => m.hp > 0) && !this.bossHP[d.isl].some((b) => b.hp > 0)
            ? 1.2
            : 0
          : d.st === 'heal'
          ? 0.45
          : this.st.rest
          ? 1.25
          : 1);
      this.grantDiscipleExp(v, expGain);

      if (d.st === 'home' && d.ln === 4) bx += es[4] * 0.1 * (this.st.pol === 0 ? 1.5 : 1);
      if (d.st === 'home' && d.ln === 1) this.cb.addGems(0.04);
      if (d.st === 'raid') on[d.isl].push(v);
    });

    this.st.bx = (this.st.bx || 0) + bx;
    const bw = Math.floor(this.st.bx);
    this.st.bx -= bw;
    this.world.wood = Math.floor(Math.min(this.world.capR, this.world.wood + bw));
    this.world.stone = Math.floor(Math.min(this.world.capR, this.world.stone + bw));
    this.world.dirt = Math.floor(Math.min(this.world.capR, this.world.dirt + bw));
    this.world.water = Math.floor(Math.min(this.world.capR, this.world.water + bw));
    this.nbTick();
    this.tickIndustry();
    this.syncZoneUnlocks(true);

    on.forEach((a, i) => {
      if (!a.length) return;
      const bs = this.bossHP[i].filter((b) => b.hp > 0);
      const mn = this.MN[i].filter((m) => m.hp > 0);
      const bossMaxHp = Math.max(1, this.IS[i].hp * (this.st.m[i] || 1));
      const bossHpPct = bs.length > 0 ? bs[0].hp / bossMaxHp : 1;
      a.forEach((v) => {
        const d = v.sx!;
        if (mn.length === 0) {
          d.fm = 0;
          return;
        }
        if (bs.length === 0) {
          d.fm = 1;
          return;
        }
        const q = d.quest;
        const hasActiveKillQ = !!(q && q.cur < q.target && q.kind === 'kill');
        if (hasActiveKillQ) {
          d.fm = 1;
          return;
        }
        const hasActiveBossQ = !!(q && q.cur < q.target && q.kind === 'boss');
        const isBossHunterLn = d.ln === 0 || d.ln === 6 || d.ln === 7 || d.ln === 11;
        const focusBoss =
          hasActiveBossQ ||
          bossHpPct <= 0.35 ||
          (isBossHunterLn && (a.length >= 2 || d.ln === 6 || d.ln === 11));
        d.fm = focusBoss ? 0 : 1;
      });

      let hl = 0;
      const healers: { d: DiscipleData; amt: number }[] = [];
      a.forEach((v) => {
        const d = v.sx!;
        const s = effStats(d);
        if (d.ln === 3) {
          const hAmt = (s[4] * 0.25 + s[0] * 0.004) * (d.bf && d.bf.k === 3 ? 1.3 : 1) * (d.bf?.cam ? 1.15 : 1);
          hl += hAmt;
          healers.push({ d, amt: hAmt });
        } else if (d.ln === 9) {
          const hAmt = s[4] * 0.1 + s[0] * 0.002;
          hl += hAmt;
          healers.push({ d, amt: hAmt });
        }
      });
      if (!mn.length && !bs.length) {
        a.forEach((v) => this.grantDiscipleExp(v, 0.12 * (1 + 0.08 * Math.max(0, v.sx!.t || 0)) * mult));
      }

      let totalRestored = 0;
      a.forEach((v) => {
        const mhp = this.maxHpOf(v.sx!);
        const prevHp = v.sx!.hp;
        const hotHeal = (v.regenT || 0) > 0 ? Math.max(0, v.regenPerSec || 0) : 0;
        const nextHp = Math.min(mhp, prevHp + hl + hotHeal);
        totalRestored += Math.max(0, nextHp - prevHp);
        v.sx!.hp = nextHp;
      });
      if (totalRestored > 0 && hl > 0) {
        for (const h of healers) {
          this.addCombatHeal(h.d, totalRestored * (h.amt / hl));
        }
      }

      // Tick Raid DoTs (burn / bleed / poison) on minions and bosses
      const tickRaidDots = (
        ent: (typeof this.MN)[number][number] | (typeof this.bossHP)[number][number],
        maxHpVal: number,
        isBoss: boolean,
        px: number,
        py: number,
        pz: number
      ): boolean => {
        if (ent.hp <= 0) return false;
        const ownerD = ent.dotOwnerVsIdx != null ? this.world.vs[ent.dotOwnerVsIdx]?.sx : undefined;
        let killed = false;
        const applyDot = (
          activeT: number | undefined,
          dps: number | undefined,
          icon: string,
          dotKind: 'burn' | 'bleed' | 'poison'
        ) => {
          if ((activeT || 0) <= 0 || (dps || 0) <= 0 || ent.hp <= 0) return;
          const cap = maxHpVal * (isBoss ? 0.045 : 0.075);
          const dmg = Math.max(1, Math.min(cap, dps || 0));
          const dealt = Math.min(ent.hp, dmg);
          ent.hp = Math.max(0, ent.hp - dmg);
          ent.lastCombatT = this.frTime;
          if (ownerD) this.addCombatDmg(ownerD, dealt);
          if (this.v === 1 && !this.FAR && i === this.vi) {
            this.world.fx.statusProcFx(dotKind, px, py + (isBoss ? 0.85 : 0.45), pz, isBoss ? 1.05 : 0.8);
            this.cb.sfx('proc_dot', px, pz, { vol: 0.42 });
            this.cb.dmg(px, py + (isBoss ? 1.35 : 0.75), pz, `${icon}${Math.round(dmg).toLocaleString('en')}`, 'skill');
          }
          if (ent.hp <= 0) killed = true;
        };
        applyDot(ent.burnT, ent.burnDps, '🔥', 'burn');
        applyDot(ent.bleedT, ent.bleedDps, '🩸', 'bleed');
        applyDot(ent.poisonT, ent.poisonDps, '☠️', 'poison');
        return killed;
      };

      const zoneScaleDot = this.st.m[i] || 1;
      for (const m of mn) {
        const mm = this.mnm.find((x) => x.userData.i === i && x.userData.k === m.k);
        const mx = mm ? mm.position.x : this.IS[i].p[0];
        const my = mm ? mm.position.y : this.IS[i].p[1];
        const mz = mm ? mm.position.z : this.IS[i].p[2];
        if (tickRaidDots(m, Math.max(1, m.mh * zoneScaleDot), false, mx, my, mz)) {
          m.rs = getMinionRespawnSec(i);
          this.recordSectProgress('slay', 1);
        }
      }
      for (const b of bs) {
        const bm = this.bms.find((x) => x.userData.i === i);
        const bx = bm ? bm.position.x : this.IS[i].p[0];
        const by = bm ? bm.position.y : this.IS[i].p[1];
        const bz = bm ? bm.position.z : this.IS[i].p[2];
        tickRaidDots(b, bossMaxHp, true, bx, by, bz);
      }

      if (bs.length && this.bossHP[i].every((b) => b.hp <= 0 && b.rs === 0)) {
        this.handleBossDefeated(i);
      }
    });

    const curSectCp = this.sectCP();
    for (const zKey of Object.keys(this.zoneRetreatNeed)) {
      const zi = Number(zKey);
      const req = this.zoneRetreatNeed[zi];
      if (req && curSectCp >= req.needCp) {
        delete this.zoneRetreatNeed[zi];
      }
    }

    if (this.st.rest) {
      this.cb.addGems(0.05 * this.world.vs.filter((v) => v.sx && v.sx.st === 'home').length);
      if (curSectCp >= (this.st.need || 0)) {
        this.st.rest = 0;
        this.zoneRetreatNeed = {};
        this.cb.toast('⚔️ ตบะถึงเกณฑ์แล้ว ยกทัพกลับไปปราบบอส!');
      }
    } else if (this.st.raid) {
      let stalledZone: { zi: number; name: string } | null = null;
      on.forEach((a, i) => {
        const bo = this.bossHP[i][0];
        let w = this.W_[i];
        if (bo.hp > 0 && a.some((v) => !v.sx!.fm)) {
          w = w || (this.W_[i] = { t: 0, gap: 0, hp: bo.hp });
          w.gap = 0;
        } else if (!w) return;
        else if (bo.hp <= 0 || ++w.gap > 20) {
          delete this.W_[i];
          return;
        }
        if (++w.t >= 95) {
          if (w.hp - bo.hp < 0.04 * this.IS[i].hp * this.st.m[i]) {
            stalledZone = { zi: i, name: this.IS[i].n };
          }
          delete this.W_[i];
        }
      });
      if (stalledZone !== null) {
        const sz: { zi: number; name: string } = stalledZone;
        const needCp = Math.ceil(curSectCp * 1.2);
        this.zoneRetreatNeed[sz.zi] = { needCp, label: sz.name };
        delete this.W_[sz.zi];
        const hasViableZone = this.IS.some((_, zi) => zi < this.st.un && !this.zoneRetreatNeed[zi]);
        if (hasViableZone && sz.zi > 0) {
          this.cb.toast(
            `🛡️ ถอยจาก ${sz.name} (ต้องการ CP รวม ${Math.floor(needCp).toLocaleString('en')}) · สลับไปฟาร์มเกาะอื่นต่อ`
          );
        } else {
          this.st.rest = 1;
          this.st.need = needCp;
          for (const k in this.W_) delete this.W_[k];
          this.cb.toast(`🛡️ ถอยทัพ: บอส${sz.name}แกร่งเกินไป · พัฒนาสำนักจน CP รวม ${Math.floor(this.st.need)}`);
        }
      }
    }

    const clearRaidDebuffs = (
      ent: (typeof this.MN)[number][number] | (typeof this.bossHP)[number][number]
    ) => {
      ent.armorBreakT = 0;
      ent.armorBreakPct = 0;
      ent.vulnT = 0;
      ent.vulnPct = 0;
      ent.weakenT = 0;
      ent.weakenPct = 0;
      ent.markKind = undefined;
      ent.markT = 0;
      ent.burnT = 0;
      ent.burnDps = 0;
      ent.bleedT = 0;
      ent.bleedDps = 0;
      ent.poisonT = 0;
      ent.poisonDps = 0;
      ent.dotOwnerVsIdx = undefined;
    };

    this.bossHP.forEach((a, i) =>
      a.forEach((b) => {
        if (b.hp <= 0 && b.rs > 0 && --b.rs === 0) {
          clearRaidDebuffs(b);
          b.hp = this.IS[i].hp * this.st.m[i];
        }
      })
    );
    this.MN.forEach((a, i) =>
      a.forEach((m) => {
        if (m.hp <= 0 && m.rs > 0 && --m.rs === 0) {
          clearRaidDebuffs(m);
          const grade = rollRaidMinionGrade(m.k, false);
          const meta = getRaidMinionTierMeta(grade, m.k);
          m.grade = grade;
          m.mh = Math.max(100, Math.round(this.IS[i].mhp * meta.hpMul));
          m.hp = m.mh * this.st.m[i];
        }
      })
    );
    this.cb.onUiSync();
  }

  private getExpMult(): number {
    const el = this.world.vs.filter((v) => v.sx && v.sx.lv >= 100).length;
    return (1 + 0.05 * el + 0.1 * gf(this.BL(37)) + 0.08 * (this.st.tomb || 0)) * this.dq() * this.getTowerBonus().lootMul;
  }

  private handleBossDefeated(i: number): void {
    this.st.es += this.IS[i].ess;
    this.cb.addGems(this.IS[i].co * this.gmul());
    this.st.m[i] = Math.min(8, this.st.m[i] * 1.04);
    this.st.k[i]++;
    this.mNext('cheer');
    const raidersOnIsl: VillagerEntity[] = [];
    for (const rv of this.world.vs) {
      if (rv.sx && rv.sx.st === 'raid' && rv.sx.isl === i && !rv.sx.ko) {
        raidersOnIsl.push(rv);
        this.advanceDiscipleQuest(rv, 'boss', 1, i);
        this.grantDiscipleExp(rv, 14 * (i + 1) * this.getExpMult());
      }
    }

    // Boss gear drops (weapons & armor) automatically equip upgrades or convert excess to coins
    const zMin = zoneUnlockLv(i);
    const zMax = Math.max(zMin, zoneUnlockLv(i + 1) - 1);
    const focusPick = raidersOnIsl.find((r) => (r.sx?.ln ?? -1) >= 0)?.sx?.ln ?? null;
    const dropCount = Math.random() < (i >= 1 || (this.st.wt || 0) > 0 ? 0.45 : 0.28) ? 2 : 1;
    const dropSummaries: string[] = [];
    let firstDroppedGear: GearItem | null = null;
    for (let di = 0; di < dropCount; di++) {
      const gear = rollMonsterDropGear({
        monsterLvMin: zMin,
        monsterLvMax: zMax,
        rank: 'boss',
        zoneIdx: i,
        worldTier: this.st.wt || 0,
        focusLineage: focusPick,
      });
      if (!firstDroppedGear) firstDroppedGear = gear;
      const prefRaider = raidersOnIsl.find((r) => gear.slot !== 'weapon' || r.sx?.ln === gear.ln) ?? raidersOnIsl[0];
      const res = this.autoLootAndEquipGear(gear, prefRaider, { silent: false });
      const baseLbl = `${gear.icon} ${gear.name} [${GEAR_RARITY_NAME[gear.rarity]} Lv.${gear.lv}]`;
      dropSummaries.push(
        res.upgraded
          ? `${baseLbl} → ⬆️ ${res.equippedName}`
          : `${baseLbl} → +${res.soldCoins}🪙`
      );
    }
    const dropTxt = dropSummaries.join(', ');

    const luckDropChance = Math.min(0.65, 0.28 + i * 0.08 + (this.st.wt || 0) * 0.08);
    const luckDrop = Math.random() < luckDropChance ? 1 : 0;
    if (luckDrop > 0) this.addEnhanceLuckTokens(luckDrop);

    const scrollDropChance = Math.min(0.22, 0.08 + i * 0.02 + (this.st.wt || 0) * 0.02);
    const scrollDrop = Math.random() < scrollDropChance ? 1 : 0;
    if (scrollDrop > 0) this.addLineageScrolls(scrollDrop);

    const luckTagPop = luckDrop > 0 ? ` +${luckDrop}🧿` : '';
    const luckTagSep = luckDrop > 0 ? ` · +${luckDrop}🧿` : '';
    const scrollTagPop = scrollDrop > 0 ? ` +${scrollDrop}📜` : '';
    const scrollTagSep = scrollDrop > 0 ? ` · +${scrollDrop}📜` : '';

    this.cb.sfx('boss_kill');
    if (this.v === 1) {
      if (firstDroppedGear) {
        this.cb.pop(
          this.IS[i].p[0],
          this.IS[i].p[2],
          `🎁${scrollTagPop}${luckTagPop} · ${firstDroppedGear.icon} ${firstDroppedGear.name} Lv.${firstDroppedGear.lv}`
        );
      } else {
        const bonusParts: string[] = [];
        if (scrollDrop > 0) bonusParts.push(`📜 +${scrollDrop} ยันต์เปลี่ยนสาย`);
        if (luckDrop > 0) bonusParts.push(`🧿 +${luckDrop} ยันต์เสริมดวง`);
        this.cb.pop(
          this.IS[i].p[0],
          this.IS[i].p[2],
          bonusParts.length > 0 ? bonusParts.join(' · ') : `🔮 +${this.IS[i].ess} แก่นอสูร`
        );
      }
    }
    this.cb.toast(`🐉 ล้มบอส ${this.IS[i].n}${scrollTagSep}${luckTagSep} · 🎁 ${dropTxt}`);
    this.cb.tk(
      `🐉 ปราบจ้าวอสูรสำเร็จ! ได้รับ +${this.IS[i].ess}🔮${scrollTagPop}${luckTagPop} · 🎁 ${dropTxt}`,
      i
    );
    this.bossHP[i].forEach((b) => (b.rs = getBossRespawnSec(i)));
    this.recordSectProgress('boss', 1);
    this.syncZoneUnlocks(true);
    this.cb.onUiSync();
  }

  private getRuntimeHasteBonus(_ln: number, _hasteT?: number, _hastePct?: number, _combatStacks?: number): number {
    return 0;
  }

  private getCombatStackBonuses(ln: number, combatStacks?: number): { crit: number; armorPen: number } {
    return getCombatStackBonusesHelper(ln, combatStacks);
  }

  private getBerserkScale(ln: number, hp: number, maxHp: number): { missing: number; atkMul: number; crit: number } {
    return getBerserkScaleHelper(ln, hp, maxHp);
  }

  private applySkillDebuffsToTarget(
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
  ): void {
    applySkillDebuffsToTargetHelper(
      { far: Boolean(this.FAR), fx: this.world.fx, dmg: this.cb.dmg, sfx: this.cb.sfx },
      target,
      sk,
      dotBasePower,
      targetMaxHp,
      isBoss,
      ownerVsIdx,
      popX,
      popY,
      popZ,
      canShowPop,
      onStun
    );
  }

  private pickReadySkill(
    cds: number[],
    lv: number,
    ln: number,
    spdScale: number,
    triggerCooldown: boolean,
    ctx?: PickSkillContext
  ): LineageSkillDef | null {
    return pickReadySkillHelper(cds, lv, ln, spdScale, triggerCooldown, ctx);
  }

  private applyDiscipleStrike(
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
    applyDiscipleStrikeHelper(
      this.getRaidRuntimeContext(),
      v,
      d,
      moveId,
      isFinisher,
      preferredTarget,
      raiders,
      activeSkill,
      chargedSpecial,
      chargeStepDmgRatio,
      applyChargeUtility
    );
  }

  public clearDiscipleForManualControl(vsIdx: number): void {
    const v = this.world.vs[vsIdx];
    const d = v?.sx;
    if (!v || v.wk || !d) return;

    this.world.abortDiscipleWork(v);
    if (v.br && !(d.st === 'heal' && v.br.k === 'sleep')) this.world.brEnd(v);
    this.disposeKr(v);
    if (v.fe?.m && v.m?.userData?.b) {
      v.m.userData.b.remove(v.fe.m);
      v.fe.m = null;
    }
    v.fe = null;
    v.tr = null;
    v.zt = null;
    v.zp = null;
    v.zc = 0;
    v.towerWalk = null;
    if (v.towerOnSect && d.st === 'tower') {
      v.towerOnSect = false;
      d.st = 'home';
      v.hold = 0;
      v.m.visible = true;
    }
    if (d.st === 'raid' && !v.hold && !v.raidWarp && v.m.position.z > -12) {
      d.st = 'home';
      d.out = 0;
      d.isl = -1;
    }
    if (d.st === 'heal' && d.hp >= this.maxHpOf(d) * 0.98) {
      d.st = 'home';
    }
    d.rt = null;
    v.atkMove = null;
    v.vx = 0;
    v.vz = 0;
    v._mv = false;

    const a = v.av2;
    if (a) {
      a.lp = null;
      a.ed = null;
      a.ld = 0;
      a.chargeHold = false;
      a.chargeT = 0;
      a.chargeDur = 0;
      a.chargeFxCd = 0;
      a.pendingCharge = false;
      a.chargeSeq = null;
      a.chargeStepIdx = 0;
      a.pendingSkill = null;
      a.comboPause = 0;
      a.readyT = 0;
      a.needReady = 0;
      a.swt = 0;
      a.cd = 0;
      a.rvx = 0;
      a.rvz = 0;
      this.clearManualSectWork(a);
      a.sectCombatHoldT = 0;
      a.jumpT = 0;
    }

    v.retWarp = null;
    v.towerJumpRet = null;
    v.riftExit = null;
    const partyMember = this.towerRun.party.find((m) => m.vsIdx === vsIdx);
    if (partyMember) {
      partyMember.pendingReturn = false;
      partyMember.postCombatWaitT = 0;
    }

    const pv = this.towerArenaParties.find((x) => x.vsIdx === vsIdx);
    if (pv) {
      pv.vx = 0;
      pv.vz = 0;
      pv.chargeHold = false;
      pv.chargeT = 0;
      pv.chargeDur = 0;
      pv.chargeFxCd = 0;
      pv.pendingCharge = false;
      pv.chargeSeq = null;
      pv.chargeStepIdx = 0;
      pv.pendingSkill = null;
      pv.comboPause = 0;
      pv.readyT = 0;
      pv.needReady = 0;
      pv.entryWaitT = 0;
      pv.spawnWaitT = 0;
      pv.jumpT = 0;
    }
  }

  private clearManualSectWork(a: AvatarRig | null | undefined): void {
    if (a) {
      a.sectWorkActive = false;
      a.sectWorkKind = null;
      a.sectWorkTool = '';
      a.sectWorkNodeType = undefined;
      a.sectWorkTargetKey = undefined;
      a.sectWorkPct = 0;
      a.sectWorkRemSec = 0;
      a.sectWorkLabel = undefined;
      a.sectWorkColor = undefined;
      a.sectWorkCur = 0;
      a.sectWorkMax = 0;
      a.sectWorkPhase = 0;
      a.sectWorkBeatN = 0;
      a.sectWorkShiftW = 0;
      a.sectDropDone = false;
    }
    this.world.manualControl.workActive = false;
    this.world.manualControl.sectSwingT = 0;
  }

  private syncAv2CarryMesh(v: VillagerEntity, a: AvatarRig): void {
    if (v.carry?.m) v.carry.m.traverse((o: THREE.Object3D) => o.layers.set(1));
    if (v.fe?.m) v.fe.m.traverse((o: THREE.Object3D) => o.layers.set(1));
    const desiredCargo = v.carry ? `c_${v.carry.t}` : v.fe && v.fe.ph >= 1 && v.fe.m ? 'fe' : '';
    if (!a.body) return;
    if (a.carryKey !== desiredCargo) {
      a.carryKey = desiredCargo;
      if (a.carryGrp && a.carryGrp.parent) {
        a.carryGrp.parent.remove(a.carryGrp);
        a.carryGrp = undefined;
      }
      if (desiredCargo) {
        const cg = (a.carryGrp = grp(a.body, 0, 0.72, 0.38));
        cg.scale.setScalar(2.0);
        if (desiredCargo === 'fe') {
          mkMesh(gBox(0.1, 0.1, 0.34), 0xe8e0c8, 0, 0, 0, cg);
        } else {
          const ct = Number(desiredCargo.slice(2));
          if (ct === 2) {
            mkMesh(gCyl(0.145, 0.11, 0.13, 8), 0x9c7036, 0, -0.02, 0, cg, 0, { roughness: 0.9 });
            mkMesh(gCyl(0.152, 0.146, 0.022, 8), 0x6b471e, 0, 0.045, 0, cg, 0, { roughness: 0.9 });
            const mound = mkMesh(gIco(0.125, 0), 0xebbf4d, 0, 0.055, 0, cg, 0x5c420c, { roughness: 0.78 });
            mound.scale.set(1.0, 0.62, 1.0);
            mkMesh(gIco(0.068, 0), 0x56b458, 0.045, 0.088, 0.035, cg, 0x164a14, { roughness: 0.82 });
          } else if (ct === 1) {
            const rock = mkMesh(gDodeca(0.14, 0), 0x848b92, 0, 0, 0, cg, 0, { roughness: 0.86, flatShading: true });
            rock.scale.set(1.1, 0.85, 0.95);
            mkMesh(gDodeca(0.055, 0), 0x7aeaff, 0.05, 0.07, 0.04, cg, 0x1a82a6);
          } else if (ct === 3) {
            const sack = mkMesh(gCyl(0.11, 0.14, 0.22, 6), 0xb89660, 0, 0, 0, cg, 0, { roughness: 0.9 });
            sack.rotation.z = 0.08;
            mkMesh(gDodeca(0.09, 0), 0x8a5c34, 0, 0.1, 0, cg, 0, { roughness: 0.92, flatShading: true });
          } else if (ct === 4) {
            mkMesh(gCyl(0.13, 0.1, 0.19, 7), 0x9c6b38, 0, -0.01, 0, cg, 0, { roughness: 0.82 });
            mkMesh(gCyl(0.134, 0.134, 0.024, 7), 0x4b535c, 0, 0.032, 0, cg, 0, { roughness: 0.5 });
            mkMesh(gCyl(0.114, 0.114, 0.022, 7), 0x48d2ff, 0, 0.092, 0, cg, 0x1896c8, { roughness: 0.14 });
          } else {
            const bark = mkMesh(gCyl(0.078, 0.082, 0.42, 6), 0x7a4c28, 0, 0, 0, cg, 0, { roughness: 0.84 });
            bark.rotation.z = Math.PI / 2;
            const cut = mkMesh(gCyl(0.06, 0.06, 0.436, 6), 0xe6c38c, 0, 0, 0, cg, 0, { roughness: 0.78 });
            cut.rotation.z = Math.PI / 2;
          }
        }
      }
    }
    if (a.carryGrp) {
      a.carryGrp.visible = !!desiredCargo && v.m.visible;
      if (v.carry?.m) {
        a.carryGrp.position.set(
          v.carry.m.position.x * 2,
          v.carry.m.position.y * 2,
          v.carry.m.position.z * 2
        );
        a.carryGrp.rotation.copy(v.carry.m.rotation);
        a.carryGrp.scale.setScalar(2.0 * v.carry.m.scale.x);
      } else {
        a.carryGrp.position.set(0, 0.72, 0.38);
        a.carryGrp.rotation.set(0, 0, 0);
        a.carryGrp.scale.setScalar(2.0);
      }
    }
  }

  private getManualSpatialCtx(): ManualSpatialContext {
    return {
      world: this.world,
      st: this.st,
      IS: this.IS,
      towerPagoda: this.towerPagoda,
      colliders: this.mgHandle.colliders,
      getSkinState: () => this.getSkinState(),
      crf: () => this.crf(),
      getActiveWarehouseJobs: () => this.getActiveWarehouseJobs(),
    };
  }

  public resolveManualSectTarget(vsIdx: number): ManualSectTarget | null {
    return resolveManualSectTargetHelper(this.getManualSpatialCtx(), vsIdx);
  }

  public releaseDiscipleFromManualControl(vsIdx: number): void {
    const v = this.world.vs[vsIdx];
    const d = v?.sx;
    if (!v || v.wk || !d) return;

    v.vx = 0;
    v.vz = 0;
    v._mv = false;
    v.atkMove = null;
    v.tr = null;
    d.rt = null;

    const a = v.av2;
    if (a) {
      a.lp = null;
      a.ed = null;
      a.ld = 0;
      a.rvx = 0;
      a.rvz = 0;
      a.swt = 0;
      a.cd = 0;
      a.chargeHold = false;
      a.chargeT = 0;
      a.chargeDur = 0;
      a.chargeSeq = null;
      a.chargeStepIdx = 0;
      a.pendingCharge = false;
      a.pendingSkill = null;
      this.clearManualSectWork(a);
      a.sectCombatHoldT = 0;
      a.jumpT = 0;
    }
    this.world.fx.cancelUltimateAura(`u:${vsIdx}`);

    const pv = this.towerArenaParties.find((x) => x.vsIdx === vsIdx);
    if (pv) {
      pv.vx = 0;
      pv.vz = 0;
      pv.readyT = 0;
      pv.waitingRespawn = false;
      pv.chargeHold = false;
      pv.chargeSeq = null;
      pv.pendingCharge = false;
      pv.pendingSkill = null;
      pv.jumpT = 0;
    }

    if (d.st === 'raid') {
      v.hold = 1;
      v.m.visible = false;
      d.out = 1;
    } else if (d.st === 'abyss') {
      v.hold = 1;
      v.m.visible = false;
      d.out = 1;
    } else if (d.st === 'tower') {
      if (v.towerOnSect) {
        v.hold = 0;
        v.m.visible = true;
      } else {
        v.hold = 1;
        v.m.visible = false;
      }
    } else {
      v.hold = 0;
      v.m.visible = true;
      d.out = 0;
      d.isl = -1;
    }
  }

  public manualWarpDisciple(
    vsIdx: number,
    dest: 'sect' | 'raid' | 'tower' | 'abyss',
    zoneIdx?: number
  ): { ok: boolean; msg?: string } {
    const v = this.world.vs[vsIdx];
    const d = v?.sx;
    if (!v || v.wk || !d) return { ok: false, msg: 'ไม่พบศิษย์ที่เลือก' };
    if (d.ko) return { ok: false, msg: '🤕 ศิษย์กำลังบาดเจ็บ รอฟื้นตัวสักครู่' };
    if (this.isDiscipleRitualLocked(v)) return { ok: false, msg: '☯️ กำลังเข้าพิธีเปลี่ยนสาย รอให้พิธีเสร็จก่อน' };

    if (d.st === 'abyss' && dest !== 'abyss') {
      this.cb.onDetachAbyssDisciple?.(vsIdx);
    }

    if (d.st === 'tower' && dest !== 'tower') {
      const pIdx = this.towerRun.party.findIndex((m) => m.vsIdx === vsIdx);
      const member = pIdx >= 0 ? this.towerRun.party[pIdx] : null;
      if (pIdx >= 0) this.towerRun.party.splice(pIdx, 1);
      const pvIdx = this.towerArenaParties.findIndex((p) => p.vsIdx === vsIdx);
      if (pvIdx >= 0) this.towerArenaParties.splice(pvIdx, 1);
      for (let ei = this.towerRun.enemies.length - 1; ei >= 0; ei--) {
        const en = this.towerRun.enemies[ei];
        if (en.duelVsIdx === vsIdx || (member?.duelEnemyId && en.id === member.duelEnemyId)) {
          const evMatch = this.towerArenaEnemies.find((x) => x.id === en.id && !x.despawnMode);
          if (evMatch) {
            evMatch.despawnMode = 'vanish';
            evMatch.despawnT = 0;
            evMatch.despawnDur = 0.4;
            evMatch.vanishFxFired = false;
          }
          this.towerRun.enemies.splice(ei, 1);
        }
      }
      if (this.towerRun.party.length === 0 && this.towerRun.phase === 'fighting') {
        this.towerRun.phase = 'idle';
      }
      this.resetDiscipleRigAfterTower(v);
    }

    this.world.abortDiscipleWork(v);
    this.clearManualSectWork(v.av2);
    this.disposeKr(v);
    v.raidWarp = null;
    v.retWarp = null;
    v.riftExit = null;
    v.towerJumpIn = null;
    v.towerJumpRet = null;
    v.towerOnSect = false;
    v.towerWalk = null;
    v.atkMove = null;
    v.tr = null;
    v.zt = null;
    v.zp = null;
    v.guardT = 0;
    this.world.fx.cancelUltimateAura(`u:${vsIdx}`);
    this.world.fx.cancelGuardBarrier(`g:${vsIdx}`);
    if (v.av2) {
      v.av2.swt = 0;
      v.av2.lp = null;
      v.av2.ed = null;
      v.av2.ld = 0;
      v.av2.chargeHold = false;
      v.av2.chargeSeq = null;
      v.av2.chargeStepIdx = 0;
      v.av2.pendingCharge = false;
      v.av2.pendingSkill = null;
      this.clearManualSectWork(v.av2);
      v.av2.sectCombatHoldT = 0;
      v.av2.guardT = 0;
      v.av2.dodgeT = 0;
      v.av2.rvx = 0;
      v.av2.rvz = 0;
    }

    const col = d.ln >= 0 ? LN[d.ln].c : 0x6ce8ff;

    if (dest === 'sect') {
      const mhp = this.maxHpOf(d);
      d.st = d.hp < mhp * 0.35 ? 'heal' : 'home';
      d.out = 0;
      d.isl = -1;
      d.rt = null;
      d.bf = null;
      d.ko = 0;
      const needRespawn = v.m.position.z < -11.5 || !this.world.isWalkable(v.m.position.x, v.m.position.z, 0.14);
      const spot = needRespawn
        ? this.world.nearestWalkable(this.world.FX, this.world.FZ + 1.8, 0.16) || this.world.spot()
        : this.world.nearestWalkable(v.m.position.x, v.m.position.z, 0.16) || this.world.spot();
      v.m.position.set(spot.x, 0, spot.z);
      v.tx = spot.x;
      v.tz = spot.z;
      v.vx = 0;
      v.vz = 0;
      v.hold = 0;
      v.m.visible = true;
      if (v.av2) {
        v.av2.grp.position.set(spot.x, 0, spot.z);
        v.av2.grp.rotation.set(0, v.m.rotation.y, 0);
        v.av2.grp.scale.setScalar(0.37);
        v.av2.grp.visible = !this.FAR;
        if (v.av2.lod) {
          v.av2.lod.position.set(spot.x, 0, spot.z);
          v.av2.lod.scale.setScalar(0.76);
          v.av2.lod.visible = !!this.FAR;
        }
      }
      const mcSectDone = this.world.manualControl;
      if (mcSectDone.active && mcSectDone.vsIdx === vsIdx) {
        mcSectDone.worldY = 0;
        mcSectDone.lastSafeX = spot.x;
        mcSectDone.lastSafeY = 0;
        mcSectDone.lastSafeZ = spot.z;
        mcSectDone.lastSafeSt = 'home';
        mcSectDone.lastSafeIsl = -1;
      }
      this.v = 0;
      this.onViewChanged(0);
      this.world.setSectVisible(true);
      this.world.fx.dimensionalRift(spot.x, 0.65, spot.z, v.m.rotation.y, col, 1.0, 0.72, 0.08);
      this.cb.sfx('warp', spot.x, spot.z, { vol: 0.6 });
      this.cb.pop(spot.x, spot.z, '⛩️ กลับสู่สำนัก');
      this.cb.onUiSync();
      return { ok: true, msg: '⛩️ วาร์ปกลับสำนักแล้ว' };
    }

    if (dest === 'raid') {
      if (this.IS.length === 0) return { ok: false, msg: 'ยังไม่มีเกาะอสูรให้เดินทาง' };
      const targetZone = Math.max(0, Math.min(Math.max(0, this.st.un - 1), zoneIdx ?? 0));
      const isl = this.IS[targetZone];
      d.st = 'raid';
      d.out = 1;
      d.isl = targetZone;
      d.rt = null;
      d.bf = null;
      d.ko = 0;
      let sx = isl.p[0] + 1.4;
      let sz = isl.p[2] + 2.8;
      for (const c of this.mgHandle.colliders) {
        const dx = sx - c.x;
        const dz = sz - c.z;
        const dist = Math.hypot(dx, dz);
        if (dist < c.r + 0.5 && dist > 1e-4) {
          sx = c.x + (dx / dist) * (c.r + 0.5);
          sz = c.z + (dz / dist) * (c.r + 0.5);
        }
      }
      const distIsl = Math.hypot(sx - isl.p[0], sz - isl.p[2]);
      if (distIsl > 4.0) {
        sx = isl.p[0] + ((sx - isl.p[0]) / distIsl) * 4.0;
        sz = isl.p[2] + ((sz - isl.p[2]) / distIsl) * 4.0;
      }
      v.m.position.set(sx, isl.p[1], sz);
      v.m.rotation.y = Math.atan2(isl.p[0] - sx, isl.p[2] - sz);
      v.tx = sx;
      v.tz = sz;
      v.vx = 0;
      v.vz = 0;
      v.hold = 1;
      v.m.visible = false;
      if (v.av2) {
        v.av2.grp.position.set(sx, isl.p[1], sz);
        v.av2.grp.rotation.set(0, v.m.rotation.y, 0);
        v.av2.grp.scale.setScalar(0.37);
        v.av2.grp.visible = !this.FAR;
        if (v.av2.lod) {
          v.av2.lod.position.set(sx, isl.p[1], sz);
          v.av2.lod.scale.setScalar(0.76);
          v.av2.lod.visible = !!this.FAR;
        }
      }
      const mcRaidDone = this.world.manualControl;
      if (mcRaidDone.active && mcRaidDone.vsIdx === vsIdx) {
        mcRaidDone.worldY = isl.p[1];
        mcRaidDone.lastSafeX = sx;
        mcRaidDone.lastSafeY = isl.p[1];
        mcRaidDone.lastSafeZ = sz;
        mcRaidDone.lastSafeSt = 'raid';
        mcRaidDone.lastSafeIsl = targetZone;
      }
      this.v = 1;
      this.vi = targetZone;
      this.onViewChanged(1);
      this.world.setSectVisible(false);
      this.world.fx.dimensionalRift(sx, isl.p[1] + 0.65, sz, v.m.rotation.y, col, 1.0, 0.72, 0.08);
      this.cb.sfx('warp', sx, sz, { vol: 0.62 });
      this.cb.pop(sx, sz, `⚔️ ${isl.n}`);
      this.cb.onUiSync();
      return { ok: true, msg: `⚔️ เดินทางสู่ ${isl.n}` };
    }

    if (dest === 'abyss') {
      return this.cb.onManualWarpToAbyss?.(vsIdx) ?? { ok: false, msg: 'ยังไม่รองรับการวาร์ปสู่เกาะสุริยคราส' };
    }

    // dest === 'tower'
    const tp = this.towerPagoda.position;
    const surfY = this.towerPagoda.getSurfaceY();
    const usedSlots = new Set(this.towerRun.party.filter((m) => !m.ko && m.hp > 0).map((m) => m.duelSlot));
    let slotIdx = 0;
    for (let s = 0; s < TOWER_MAX_SQUAD; s++) {
      if (!usedSlots.has(s)) {
        slotIdx = s;
        break;
      }
    }
    const landAng = ((slotIdx % 6) / 6) * Math.PI * 2 + 0.4;
    const landX = tp[0] + Math.cos(landAng) * 2.45;
    const landZ = tp[2] + Math.sin(landAng) * 2.45;
    const faceYaw = Math.atan2(tp[0] - landX, tp[2] - landZ);
    v.m.position.set(landX, surfY, landZ);
    v.m.rotation.y = faceYaw;
    v.tx = landX;
    v.tz = landZ;
    v.vx = 0;
    v.vz = 0;
    v.hold = 1;
    v.m.visible = false;
    v.towerOnSect = false;
    d.st = 'tower';
    d.isl = -1;
    d.out = 0;
    if (v.av2) {
      v.av2.grp.position.set(landX, surfY, landZ);
      v.av2.grp.rotation.set(0, faceYaw, 0);
      v.av2.grp.scale.setScalar(0.37);
      v.av2.grp.visible = !this.FAR;
      if (v.av2.lod) {
        v.av2.lod.position.set(landX, surfY, landZ);
        v.av2.lod.scale.setScalar(0.76);
        v.av2.lod.visible = !!this.FAR;
      }
    }
    const mcTowerDone = this.world.manualControl;
    if (mcTowerDone.active && mcTowerDone.vsIdx === vsIdx) {
      mcTowerDone.worldY = surfY;
      mcTowerDone.lastSafeX = landX;
      mcTowerDone.lastSafeY = surfY;
      mcTowerDone.lastSafeZ = landZ;
      mcTowerDone.lastSafeSt = 'tower';
      mcTowerDone.lastSafeIsl = -1;
    }
    this.v = 2;
    this.onViewChanged(2);
    this.world.setSectVisible(true);
    this.joinTowerArenaDisciple(vsIdx, landX, surfY, landZ, faceYaw, slotIdx);
    this.world.fx.dimensionalRift(landX, surfY + 0.65, landZ, faceYaw, col, 1.0, 0.72, 0.08);
    this.cb.sfx('warp', landX, landZ, { vol: 0.62 });
    this.cb.pop(landX, landZ, '🏟️ เข้าลานประลองนิรันดร์!');
    this.cb.onUiSync();
    return { ok: true, msg: '🏟️ เข้าสู่ลานประลองนิรันดร์แล้ว' };
  }

  public cancelManualWarp(vsIdx?: number, restorePose = true): void {
    const mc = this.world.manualControl;
    const hadCast = !!mc.warpCast;
    const idx = vsIdx ?? mc.vsIdx;
    mc.warpCast = null;
    if (idx == null) return;
    const v = this.world.vs[idx];
    if (!v) return;
    this.disposeKr(v);
    if (!restorePose) return;
    const a = v.av2;
    if (a) {
      a.pz = undefined;
      a.grp.scale.setScalar(0.37);
      a.grp.rotation.x = 0;
      a.grp.rotation.z = 0;
      if (a.lod) a.lod.scale.setScalar(0.76);
      if (a.body) {
        a.body.rotation.set(0, 0, 0);
        a.body.position.y = 0;
      }
      a.leg[0].rotation.set(0, 0, 0);
      a.leg[1].rotation.set(0, 0, 0);
      a.arm[0].rotation.set(0, 0, 0);
      a.arm[1].rotation.set(0, 0, 0);
      if (a.forearm?.[0]) a.forearm[0].rotation.set(0, 0, 0);
      if (a.forearm?.[1]) a.forearm[1].rotation.set(0, 0, 0);
      if (a.blob) {
        a.blob.visible = true;
        a.blob.position.y = 0.014;
        a.blob.scale.setScalar(0.84);
      }
      if (!v.hold) {
        a.grp.visible = !this.FAR && v.m.visible;
        if (a.lod) a.lod.visible = !!this.FAR && v.m.visible;
      } else {
        a.grp.visible = !this.FAR;
        if (a.lod) a.lod.visible = !!this.FAR;
      }
    }
    const pv = this.towerArenaParties.find((x) => x.vsIdx === idx);
    if (pv) {
      pv.pz = undefined;
    }
    if (hadCast) {
      this.cb.onUiSync();
    }
  }

  public startManualWarp(
    vsIdx: number,
    dest: 'sect' | 'raid' | 'tower' | 'abyss',
    zoneIdx?: number
  ): { ok: boolean; cancelled?: boolean; msg?: string } {
    const mc = this.world.manualControl;
    if (!mc.active || mc.vsIdx !== vsIdx || mc.crossLeap) return { ok: false };
    const v = this.world.vs[vsIdx];
    const d = v?.sx;
    if (!v || v.wk || !d) return { ok: false, msg: 'ไม่พบศิษย์ที่เลือก' };
    if (d.ko) return { ok: false, msg: '🤕 ศิษย์กำลังบาดเจ็บ รอฟื้นตัวสักครู่' };
    if (this.isDiscipleRitualLocked(v)) return { ok: false, msg: '☯️ กำลังเข้าพิธีเปลี่ยนสาย รอให้พิธีเสร็จก่อน' };
    if (dest === 'raid' && this.IS.length === 0) {
      return { ok: false, msg: 'ยังไม่มีเกาะอสูรให้เดินทาง' };
    }

    const targetZone =
      dest === 'raid' ? Math.max(0, Math.min(Math.max(0, this.st.un - 1), zoneIdx ?? 0)) : -1;
    const curKind: 'sect' | 'raid' | 'tower' | 'abyss' =
      d.st === 'abyss'
        ? 'abyss'
        : d.st === 'tower' && !v.towerOnSect
        ? 'tower'
        : d.st === 'raid'
        ? 'raid'
        : 'sect';
    const curZone = curKind === 'raid' ? Math.max(0, d.isl) : -1;

    if (mc.warpCast) {
      return { ok: false, msg: `🌀 กำลังวาร์ปไป ${mc.warpCast.label} อยู่ รอสักครู่หรือกดยกเลิก` };
    }
    if (v.raidWarp || v.retWarp || v.towerJumpIn || v.towerJumpRet || v.riftExit) {
      return { ok: false, msg: '🌀 กำลังเคลื่อนย้ายอยู่ รอสักครู่' };
    }
    if (curKind === dest && (dest !== 'raid' || curZone === targetZone)) {
      return { ok: false, msg: '📍 อยู่ที่เกาะนี้แล้ว' };
    }

    const destLabel =
      dest === 'sect'
        ? 'สำนักเซียน'
        : dest === 'tower'
        ? 'ลานนิรันดร์'
        : dest === 'abyss'
        ? 'เกาะสุริยคราส'
        : this.IS[targetZone]?.n || `เกาะอสูร ${targetZone + 1}`;
    const destIcon = dest === 'sect' ? '⛩️' : dest === 'tower' ? '🏟️' : dest === 'abyss' ? '🌑' : '🏝️';

    if (v.av2) {
      this.clearManualSectWork(v.av2);
      v.av2.swt = 0;
      v.av2.chargeHold = false;
      v.av2.chargeSeq = null;
      v.av2.chargeStepIdx = 0;
      v.av2.pendingCharge = false;
      v.av2.pendingSkill = null;
      v.av2.guardT = 0;
      v.av2.dodgeT = 0;
      v.av2.sectCombatHoldT = 0;
    }
    const pv = curKind === 'tower' ? this.towerArenaParties.find((x) => x.vsIdx === vsIdx) : undefined;
    if (pv) {
      pv.vx = 0;
      pv.vz = 0;
      pv.swt = 0;
      pv.chargeHold = false;
      pv.chargeSeq = null;
      pv.pendingCharge = false;
      pv.pendingSkill = null;
      pv.guardT = 0;
      pv.dodgeT = 0;
      pv.jumpT = 0;
    }
    this.world.fx.cancelUltimateAura(`u:${vsIdx}`);
    this.world.fx.cancelGuardBarrier(`g:${vsIdx}`);

    mc.moveX = 0;
    mc.moveZ = 0;
    mc.dashT = 0;
    mc.dashVx = 0;
    mc.dashVz = 0;
    mc.jumpT = 0;
    mc.jumpY = 0;
    mc.jumpVy = 0;
    mc.jumpCount = 0;
    mc.jumpPhaseT = 0;
    mc.glideHeld = false;
    mc.gliding = false;
    mc.glideBlend = 0;
    mc.glideBank = 0;
    mc.glideAirSpeed = 0;
    mc.glideOpenT = 0;
    mc.reqAtkT = 0;
    mc.reqSkillT = 0;
    mc.reqGuardT = 0;
    mc.sectSwingT = 0;
    mc.workActive = false;
    mc.aimYaw = null;

    const sx = pv ? pv.x : (curKind === 'raid' || curKind === 'abyss') && v.av2 ? v.av2.grp.position.x : v.m.position.x;
    const sz = pv ? pv.z : (curKind === 'raid' || curKind === 'abyss') && v.av2 ? v.av2.grp.position.z : v.m.position.z;
    const startY = pv ? pv.y : (curKind === 'raid' || curKind === 'abyss') && v.av2 ? v.av2.grp.position.y : v.m.position.y;
    const groundY =
      curKind === 'tower'
        ? this.towerPagoda.getSurfaceY()
        : curKind === 'abyss'
        ? ABYSS_ISLE_SURFACE_Y
        : curKind === 'raid'
        ? this.IS[curZone]?.p[1] ?? startY
        : this.world.jy({ x: sx, z: sz });
    const yaw = pv ? pv.yaw : (curKind === 'raid' || curKind === 'abyss') && v.av2 ? v.av2.grp.rotation.y : v.m.rotation.y;
    const rx = sx + Math.sin(yaw) * 1.02;
    const rz = sz + Math.cos(yaw) * 1.02;

    const col = d.ln >= 0 ? LN[d.ln].c : 0x6ce8ff;
    this.disposeKr(v);
    const g = this.buildRiftChannelGroup(col);
    this.scene.add(g);
    v.kr = g;

    mc.warpCast = {
      t: 0,
      du: MANUAL_WARP_DURATION,
      dest,
      zoneIdx: targetZone,
      label: destLabel,
      icon: destIcon,
      srcKind: curKind,
      sx,
      sy: groundY,
      sz,
      startY,
      yaw,
      rx,
      rz,
    };
    mc.worldY = groundY;

    if (!this.FAR) {
      this.world.fx.wave(sx, sz, 0x7c3aed, 0.9, groundY + 0.05);
    }
    this.cb.sfx('warp', sx, sz, { vol: 0.62 });
    this.cb.pop(sx, sz, `🌀 เปิดประตูมิติสู่ ${destLabel}`);
    this.cb.onUiSync();
    return { ok: true };
  }

  private stepManualWarpPose(
    v: VillagerEntity,
    d: DiscipleData,
    a: AvatarRig,
    dt: number,
    k: number,
    idx: number,
    showActor: boolean,
    wc: ManualWarpCastState
  ): void {
    const col = d.ln >= 0 ? LN[d.ln].c : 0x6ce8ff;
    if (!v.kr) {
      const g = this.buildRiftChannelGroup(col);
      this.scene.add(g);
      v.kr = g;
    }
    const g = v.kr;
    g.visible = showActor;
    const u = g.userData;
    const baseY = wc.sy;
    const channelEnd = wc.du * 0.65;

    if (a.sw) a.sw.visible = false;
    if (a.swL) a.swL.visible = false;
    if (a.carryGrp) a.carryGrp.visible = false;
    this.toolOf(a, '');

    if (wc.t < channelEnd) {
      const chanFrac = Math.min(1, wc.t / Math.max(0.1, channelEnd));
      const openFrac = Math.min(1, 0.18 + 0.82 * Math.pow(Math.min(1, chanFrac * 2.2), 0.65));
      const { sitIn, coilU } = this.poseRiftChannel(a, dt, k, idx, chanFrac, false);
      const settleY = lerp(wc.startY, baseY, Math.min(1, wc.t / 0.22));
      if (wc.srcKind === 'sect') {
        v.m.position.set(wc.sx, settleY, wc.sz);
        v.m.rotation.set(0, wc.yaw, 0);
      }
      if (this.FAR) {
        a.grp.visible = false;
        const lg = this.lodOf(a, col);
        lg.visible = showActor;
        lg.position.set(wc.sx, settleY, wc.sz);
        lg.scale.setScalar(0.76);
      } else {
        if (a.lod) a.lod.visible = false;
        a.grp.visible = showActor;
        a.grp.position.set(wc.sx, settleY, wc.sz);
        a.grp.rotation.set(0, wc.yaw, 0);
        a.grp.scale.setScalar(0.37);
      }
      u.caster.position.set(wc.sx, baseY + 0.05, wc.sz);
      u.caster.scale.setScalar(
        (0.45 + 0.55 * sitIn) * (1 - coilU * 0.08 + 0.04 * Math.sin(k * 4.5 + idx))
      );
      (u.m1.material as THREE.MeshBasicMaterial).opacity = 0.56 * sitIn;
      (u.m2.material as THREE.MeshBasicMaterial).opacity = 0.45 * sitIn;
      u.rift.position.set(wc.rx, baseY + 0.78, wc.rz);
      u.rift.rotation.y = wc.yaw;
      if (showActor) this.world.fx.animateDimensionalRiftGroup(u.rift, dt, openFrac, 1);
      if (showActor && !this.FAR && Math.random() < dt * (coilU > 0.2 ? 3 : 6.5)) {
        const f = Math.random();
        const hx = wc.sx + Math.sin(wc.yaw) * 0.24;
        const hz = wc.sz + Math.cos(wc.yaw) * 0.24;
        this.world.fx.burst(
          hx + (wc.rx - hx) * f,
          baseY + 0.42 + 0.36 * f,
          hz + (wc.rz - hz) * f,
          0x8b5cf6,
          1,
          0.55,
          0.055
        );
      }
    } else {
      const enterFrac = Math.min(1, (wc.t - channelEnd) / Math.max(0.1, wc.du - channelEnd));
      const pose = this.poseRiftEnter(a, dt, enterFrac);
      const cx = lerp(wc.sx, wc.rx, pose.pathT);
      const cz = lerp(wc.sz, wc.rz, pose.pathT);
      const liftY = baseY + pose.liftOff;
      if (wc.srcKind === 'sect') {
        v.m.position.set(cx, liftY, cz);
        v.m.rotation.set(0, wc.yaw, 0);
      }
      if (this.FAR) {
        a.grp.visible = false;
        const lg = this.lodOf(a, col);
        lg.position.set(cx, liftY, cz);
        lg.scale.setScalar(0.76 * pose.scaleMul);
        lg.visible = showActor && pose.visible;
      } else {
        if (a.lod) a.lod.visible = false;
        a.grp.position.set(cx, liftY, cz);
        a.grp.rotation.set(0, wc.yaw, 0);
        a.grp.scale.setScalar(0.37 * pose.scaleMul);
        a.grp.visible = showActor && pose.visible;
      }
      if (enterFrac >= 0.8 && !wc.swallowFx) {
        wc.swallowFx = true;
        if (showActor && !this.FAR) {
          this.world.fx.wave(wc.rx, wc.rz, col, 0.9, baseY + 0.06);
          this.world.fx.burst(wc.rx, baseY + 0.76, wc.rz, col, 8, 1.2, 0.06);
        }
      }
      const cFade = Math.max(0, 1 - Math.max(0, (enterFrac - 0.32) / 0.52));
      u.caster.position.set(wc.sx, baseY + 0.05, wc.sz);
      u.caster.scale.setScalar(Math.max(0.05, cFade * 0.96));
      (u.m1.material as THREE.MeshBasicMaterial).opacity = 0.62 * cFade;
      (u.m2.material as THREE.MeshBasicMaterial).opacity = 0.48 * cFade;
      u.rift.position.set(wc.rx, baseY + 0.78, wc.rz);
      u.rift.rotation.y = wc.yaw;
      if (showActor) this.world.fx.animateDimensionalRiftGroup(u.rift, dt, 1.0, 1);
    }
  }

  public isManualCrossBiomeBridge(): boolean {
    if (!this.cb.getRun()) return false;
    const mc = this.world.manualControl;
    if (!mc.active || mc.vsIdx == null) return false;
    return !!mc.crossLeap?.crossBiome;
  }

  public getManualEdgeJumpPoints(
    curKind: 'sect' | 'tower' | 'raid',
    curIslIdx: number,
    onTrainYard: boolean
  ): ManualEdgeJumpPoint[] {
    return getManualEdgeJumpPointsHelper(this.getManualSpatialCtx(), curKind, curIslIdx, onTrainYard);
  }

  public resolveManualEdgeJump(
    hx: number,
    hz: number,
    curKind: 'sect' | 'tower' | 'raid',
    curIslIdx: number,
    onTrainYard: boolean,
    maxDist = 0.92
  ): { pt: ManualEdgeJumpPoint; dist: number } | null {
    return resolveManualEdgeJumpHelper(this.getManualSpatialCtx(), hx, hz, curKind, curIslIdx, onTrainYard, maxDist);
  }

  public startManualEdgeCross(vsIdx: number): { ok: boolean; msg?: string } {
    const mc = this.world.manualControl;
    if (!mc.active || mc.vsIdx !== vsIdx) return { ok: false };
    if (mc.crossLeap) return { ok: false };
    const v = this.world.vs[vsIdx];
    const d = v?.sx;
    if (!v || !d) return { ok: false };
    if (d.ko) return { ok: false, msg: '🤕 ศิษย์กำลังบาดเจ็บ รอฟื้นตัวสักครู่' };
    if (this.isDiscipleRitualLocked(v)) return { ok: false, msg: '☯️ กำลังเข้าพิธีเปลี่ยนสาย รอให้พิธีเสร็จก่อน' };

    if (d.st === 'abyss') {
      return { ok: false, msg: '🌑 ใช้แถบวาร์ปด้านบนเพื่อเดินทางออกจากเกาะสุริยคราส' };
    }
    const curKind: 'sect' | 'tower' | 'raid' =
      d.st === 'tower' && !v.towerOnSect ? 'tower' : d.st === 'raid' ? 'raid' : 'sect';
    const curIslIdx = curKind === 'raid' ? Math.max(0, d.isl) : -1;
    const jPv = curKind === 'tower' ? this.towerArenaParties.find((x) => x.vsIdx === vsIdx) : null;
    const hx = jPv ? jPv.x : curKind === 'raid' && v.av2 ? v.av2.grp.position.x : v.m.position.x;
    const hz = jPv ? jPv.z : curKind === 'raid' && v.av2 ? v.av2.grp.position.z : v.m.position.z;
    const hy = jPv
      ? jPv.y
      : curKind === 'raid' && v.av2
      ? this.IS[curIslIdx]?.p[1] ?? v.av2.grp.position.y
      : this.world.jy(v.m.position);
    const voidMidZ = this.world.yardStartJ - 4.5;
    const onTrainYard = curKind === 'sect' && hz >= voidMidZ;

    const match = this.resolveManualEdgeJump(hx, hz, curKind, curIslIdx, onTrainYard, 0.98);
    if (!match) {
      return { ok: false, msg: 'เดินไปที่จุดกระโดดขอบเกาะเพื่อข้ามเกาะ' };
    }
    const { pt } = match;
    if (pt.locked) {
      this.cb.sfx('hit', hx, hz, { vol: 0.35, pitch: 0.6 });
      return { ok: false, msg: pt.lockReason || '🌫️ หมอกอสูรยังปิดกั้นเกาะนี้!' };
    }

    if (v.av2) this.clearManualSectWork(v.av2);
    mc.workActive = false;
    mc.dashT = 0;
    mc.dashVx = 0;
    mc.dashVz = 0;
    mc.glideHeld = false;
    mc.gliding = false;
    mc.glideBlend = 0;
    mc.reqAtkT = 0;
    mc.reqSkillT = 0;
    mc.reqGuardT = 0;

    const dist = Math.hypot(pt.destX - hx, pt.destZ - hz);
    const du = Math.max(0.66, Math.min(2.05, 0.34 + dist * 0.13));
    const arcH = Math.max(0.95, Math.min(2.8, 0.68 + dist * 0.14));
    const yaw = Math.atan2(pt.destX - hx, pt.destZ - hz);
    const crossBiome = (curKind === 'raid') !== (pt.destKind === 'raid');

    mc.crossLeap = {
      t: 0,
      du,
      sx: hx,
      sy: hy,
      sz: hz,
      tx: pt.destX,
      ty: pt.destY,
      tz: pt.destZ,
      arcH,
      yaw,
      destKind: pt.destKind,
      destIslIdx: pt.destIslIdx,
      crossBiome,
      label: pt.label,
      windCd: 0.06,
    };
    mc.worldY = hy + 0.04;
    mc.jumpY = 0.04;
    mc.jumpVy = 3.2;
    mc.jumpCount = 1;
    mc.jumpPhaseT = 0;
    mc.jumpT = du;

    if (pt.id === 'sect_to_tower') {
      this.world.qinggongPad?.triggerPulse();
    }
    if (!this.FAR) {
      const auraCol = v.av2?.wFxColor ?? 0x7ceeff;
      this.world.fx.jumpWind(hx, hy + 0.04, hz, auraCol, 0.68, 'takeoff');
      this.world.fx.burst(hx, hy + 0.12, hz, 0xcff6ff, 7, 1.05, 0.045);
    }
    this.cb.sfx('jump', hx, hz, { vol: 0.62, pitch: 1.04 });
    this.cb.pop(hx, hz, `💨 ${pt.label}!`);
    this.cb.onUiSync();
    return { ok: true };
  }

  private readonly _mcVelTmp = { vx: 0, vz: 0 };

  public clampManualFlightBounds(
    p: { x: number; z: number },
    vel?: { vx?: number; vz?: number }
  ): boolean {
    return clampManualFlightBoundsHelper(this.getManualSpatialCtx(), p, vel);
  }

  private resolveManualSurfaceAt(
    x: number,
    z: number
  ): { kind: 'sect' | 'tower' | 'raid' | 'raid_locked' | 'abyss'; islIdx: number; y: number } | null {
    return resolveManualSurfaceAtHelper(this.getManualSpatialCtx(), x, z);
  }

  private transferManualHeroToIsland(
    vsIdx: number,
    kind: 'sect' | 'tower' | 'raid',
    islIdx: number,
    px: number,
    surfY: number,
    pz: number
  ): void {
    const v = this.world.vs[vsIdx];
    const d = v?.sx;
    if (!v || !d) return;

    const inTowerMode = d.st === 'tower' && !v.towerOnSect;
    const inRaidMode = d.st === 'raid';
    const inSectMode = !inTowerMode && !inRaidMode;

    if (inRaidMode && kind === 'raid') {
      if (d.isl !== islIdx) {
        d.isl = islIdx;
        this.vi = islIdx;
        this.onViewChanged(1);
        this.cb.pop(px, pz, `🏝️ ${this.IS[islIdx]?.n || 'เกาะอสูร'}`);
        this.cb.onUiSync();
      }
      return;
    }
    if ((inSectMode && kind === 'sect') || (inTowerMode && kind === 'tower')) {
      return;
    }

    const oldPv = inTowerMode ? this.towerArenaParties.find((x) => x.vsIdx === vsIdx) : null;
    const prevVx = oldPv ? oldPv.vx : inRaidMode && v.av2 ? v.av2.rvx || 0 : v.vx || 0;
    const prevVz = oldPv ? oldPv.vz : inRaidMode && v.av2 ? v.av2.rvz || 0 : v.vz || 0;
    const prevYaw = oldPv
      ? oldPv.yaw
      : inRaidMode && v.av2
      ? v.av2.grp.rotation.y
      : v.m.rotation.y;

    if (inTowerMode && kind !== 'tower') {
      const pIdx = this.towerRun.party.findIndex((m) => m.vsIdx === vsIdx);
      const member = pIdx >= 0 ? this.towerRun.party[pIdx] : null;
      if (pIdx >= 0) this.towerRun.party.splice(pIdx, 1);
      const pvIdx = this.towerArenaParties.findIndex((p) => p.vsIdx === vsIdx);
      if (pvIdx >= 0) this.towerArenaParties.splice(pvIdx, 1);
      for (let ei = this.towerRun.enemies.length - 1; ei >= 0; ei--) {
        const en = this.towerRun.enemies[ei];
        if (en.duelVsIdx === vsIdx || (member?.duelEnemyId && en.id === member.duelEnemyId)) {
          const evMatch = this.towerArenaEnemies.find((x) => x.id === en.id && !x.despawnMode);
          if (evMatch) {
            evMatch.despawnMode = 'vanish';
            evMatch.despawnT = 0;
            evMatch.despawnDur = 0.4;
            evMatch.vanishFxFired = false;
          }
          this.towerRun.enemies.splice(ei, 1);
        }
      }
      if (this.towerRun.party.length === 0 && this.towerRun.phase === 'fighting') {
        this.towerRun.phase = 'idle';
      }
      this.resetDiscipleRigAfterTower(v);
    }

    this.world.abortDiscipleWork(v);
    this.disposeKr(v);
    v.raidWarp = null;
    v.retWarp = null;
    v.riftExit = null;
    v.towerJumpIn = null;
    v.towerJumpRet = null;
    v.towerOnSect = false;
    v.towerWalk = null;
    if (v.av2) {
      v.av2.lp = null;
      v.av2.ed = null;
      v.av2.ld = 0;
      v.av2.chargeHold = false;
      v.av2.chargeSeq = null;
      v.av2.pendingCharge = false;
      this.clearManualSectWork(v.av2);
      v.av2.sectCombatHoldT = 0;
    }

    if (kind === 'sect') {
      const landSpot = this.world.isWalkable(px, pz, 0.14)
        ? { x: px, z: pz }
        : this.world.nearestWalkable(px, pz, 0.14) || { x: px, z: pz };
      const mhp = this.maxHpOf(d);
      d.st = d.hp < mhp * 0.35 ? 'heal' : 'home';
      d.out = 0;
      d.isl = -1;
      d.rt = null;
      d.bf = null;
      d.ko = 0;
      v.hold = 0;
      v.m.visible = true;
      v.m.position.set(landSpot.x, surfY, landSpot.z);
      v.m.rotation.y = prevYaw;
      v.tx = landSpot.x;
      v.tz = landSpot.z;
      v.vx = prevVx;
      v.vz = prevVz;
      this.v = 0;
      this.onViewChanged(0);
      this.world.setSectVisible(true);
      this.cb.pop(landSpot.x, landSpot.z, '⛩️ ร่อนลงสู่สำนัก!');
      this.cb.onUiSync();
      return;
    }

    if (kind === 'raid') {
      d.st = 'raid';
      d.out = 1;
      d.isl = islIdx;
      d.rt = null;
      d.bf = null;
      d.ko = 0;
      v.hold = 1;
      v.m.visible = false;
      v.m.position.set(px, surfY, pz);
      v.m.rotation.y = prevYaw;
      v.tx = px;
      v.tz = pz;
      if (v.av2) {
        v.av2.grp.position.set(px, surfY, pz);
        v.av2.grp.rotation.y = prevYaw;
        v.av2.rvx = prevVx;
        v.av2.rvz = prevVz;
        v.av2.landT = 0.24;
      }
      this.v = 1;
      this.vi = islIdx;
      this.onViewChanged(1);
      this.world.setSectVisible(false);
      this.cb.pop(px, pz, `🏝️ ${this.IS[islIdx]?.n || 'เกาะอสูร'}`);
      this.cb.onUiSync();
      return;
    }

    // kind === 'tower'
    const tp = this.towerPagoda.position;
    let landX = px;
    let landZ = pz;
    const dc = Math.hypot(landX - tp[0], landZ - tp[2]);
    if (dc > 4.75) {
      landX = tp[0] + ((landX - tp[0]) / dc) * 4.75;
      landZ = tp[2] + ((landZ - tp[2]) / dc) * 4.75;
    }
    const usedSlots = new Set(this.towerRun.party.filter((m) => !m.ko && m.hp > 0).map((m) => m.duelSlot));
    let slotIdx = 0;
    for (let s = 0; s < TOWER_MAX_SQUAD; s++) {
      if (!usedSlots.has(s)) {
        slotIdx = s;
        break;
      }
    }
    v.m.position.set(landX, surfY, landZ);
    v.m.rotation.y = prevYaw;
    v.tx = landX;
    v.tz = landZ;
    v.hold = 1;
    v.m.visible = false;
    v.towerOnSect = false;
    d.st = 'tower';
    d.isl = -1;
    d.out = 0;
    this.v = 2;
    this.onViewChanged(2);
    this.world.setSectVisible(true);
    this.joinTowerArenaDisciple(vsIdx, landX, surfY, landZ, prevYaw, slotIdx);
    const newPv = this.towerArenaParties.find((x) => x.vsIdx === vsIdx);
    if (newPv) {
      newPv.vx = prevVx;
      newPv.vz = prevVz;
      newPv.yaw = prevYaw;
    }
    this.cb.pop(landX, landZ, '🏟️ ร่อนลงลานประลองนิรันดร์!');
    this.cb.onUiSync();
  }

  public frStep(dt: number): void {
    this.frTime += dt;
    const k = this.frTime;
    this.FAR = this.cb.getUz() > 1.38 ? 1 : 0;
    const on = this.cb.getRun();
    const pz = this.cb.getPaused();
    const main = this.cb.getMain();

    const crossBridge = on && this.isManualCrossBiomeBridge();
    const showSect = on ? (this.v !== 1 && this.v !== 3) || crossBridge : true;
    const showMonster = on && (this.v === 1 || crossBridge);
    const showArena = on ? (this.v !== 1 && this.v !== 3) || crossBridge : true;

    this.hall.visible = this.MA.grp.visible = showSect;
    this.towerPagoda.group.visible = showArena;
    this.mgHandle.group.visible = showMonster;
    if (!on || !showSect) this.hideCeremonyFx(false);
    this.sg.visible = false;
    this.ml.visible = false;
    if (this.MA.g !== main) {
      this.MA.g = main;
      dressAvatar(this.MA);
    }
    const towerActive =
      this.towerRun.party.length > 0 ||
      this.world.vs.some((v) => !v.wk && !!v.towerJumpIn);
    if (showArena) {
      this.towerPagoda.update(k, this.getTowerState().bestFloor, towerActive, 0x7ce2ff);
    }
    if (on && !pz) {
      this.stepLineageCeremony(dt);
      this.stepCeremonyFinishEffects(dt, showSect);
      this.masterAnim(dt, k);
      this.stepTowerAutoJoin(dt, showSect, showArena);
      this.stepTowerRun(dt);
    }
    if (!on || !showSect) {
      this.hideCeremonyFx(false);
      if (this.masterSitFx) this.masterSitFx.visible = false;
    } else if (this.FAR && this.masterSitFx) {
      this.masterSitFx.visible = false;
    }
    this.updateTowerArenaVisuals(dt, k, showArena);

    if (showMonster) {
      let furthestZ = -48.5;
      for (let zi = 0; zi < this.IS.length; zi++) {
        const zp = this.IS[zi].p[2];
        if (zp < furthestZ) furthestZ = zp;
      }
      this.mgHandle.updateMist(dt, k, this.st.un, furthestZ);
    }

    const nZones = this.IS.length;
    while (this._zoneRaiders.length < nZones) this._zoneRaiders.push([]);
    while (this._zoneAllRaiders.length < nZones) this._zoneAllRaiders.push([]);
    while (this._zoneKoDisciples.length < nZones) this._zoneKoDisciples.push([]);
    for (let zi = 0; zi < nZones; zi++) {
      this._zoneRaiders[zi].length = 0;
      this._zoneAllRaiders[zi].length = 0;
      this._zoneKoDisciples[zi].length = 0;
      this._zoneSlot[zi] = 0;
    }
    const zoneRaiders = this._zoneRaiders;
    const zoneAllRaiders = this._zoneAllRaiders;
    const zoneKoDisciples = this._zoneKoDisciples;
    for (const v of this.world.vs) {
      const d = v.sx;
      if (!d || !v.hold || d.st !== 'raid' || v.av2?.lp || v.raidWarp || v.retWarp || v.riftExit) continue;
      const zi = d.isl;
      if (zi < 0 || zi >= nZones) continue;
      if (d.ko) {
        zoneKoDisciples[zi].push(v);
        continue;
      }
      zoneAllRaiders[zi].push(v);
      const cp = this.IS[zi]?.p;
      if (cp && Math.hypot(v.m.position.x - cp[0], v.m.position.z - cp[2]) <= 5.0) {
        zoneRaiders[zi].push(v);
      }
    }

    const islandCols = this.mgHandle.colliders;
    const zoneTeam = this._zoneTeam;
    while (zoneTeam.length < nZones) {
      zoneTeam.push({
        cx: 0,
        cz: 0,
        count: 0,
        wounded: null,
        focusMinion: null,
        minHpRatio: 1,
        hasAtkBuff: false,
      });
    }
    for (let zi = 0; zi < nZones; zi++) {
      const isl = this.IS[zi];
      const members = zoneAllRaiders[zi];
      const mLen = members ? members.length : 0;
      const entry = zoneTeam[zi];
      if (mLen === 0) {
        entry.cx = isl.p[0];
        entry.cz = isl.p[2];
        entry.count = 0;
        entry.wounded = null;
        entry.focusMinion = null;
        entry.minHpRatio = 1;
        entry.hasAtkBuff = false;
        continue;
      }
      let sx = 0;
      let sz = 0;
      let wounded: VillagerEntity | null = null;
      let lowestRatio = 0.86;
      let minHpRatio = 1;
      let hasAtkBuff = false;
      for (let mi = 0; mi < mLen; mi++) {
        const r = members[mi];
        sx += r.m.position.x;
        sz += r.m.position.z;
        if ((r.teamAtkBuffT || 0) > 0) hasAtkBuff = true;
        if (r.sx) {
          const ratio = r.sx.hp / Math.max(1, this.maxHpOf(r.sx));
          if (ratio < minHpRatio) minHpRatio = ratio;
          if (ratio < lowestRatio) {
            lowestRatio = ratio;
            wounded = r;
          }
        }
      }
      const cx = sx / mLen;
      const cz = sz / mLen;
      let focusMinion: THREE.Group | null = null;
      let bestHp = Infinity;
      let bestDist = Infinity;
      const mnZone = this.MN[zi];
      if (mnZone) {
        for (let k = 0; k < this.mnm.length; k++) {
          const b = this.mnm[k];
          if (b.userData.i !== zi) continue;
          const m = mnZone[b.userData.k];
          if (!m || m.hp <= 0) continue;
          const dist = Math.hypot(b.position.x - cx, b.position.z - cz);
          if (!focusMinion) {
            focusMinion = b;
            bestHp = m.hp;
            bestDist = dist;
          } else {
            const hpDiff = m.hp - bestHp;
            if (hpDiff < -0.5 || (Math.abs(hpDiff) <= 0.5 && dist < bestDist)) {
              focusMinion = b;
              bestHp = m.hp;
              bestDist = dist;
            }
          }
        }
      }
      entry.cx = cx;
      entry.cz = cz;
      entry.count = mLen;
      entry.wounded = wounded;
      entry.focusMinion = focusMinion;
      entry.minHpRatio = minHpRatio;
      entry.hasAtkBuff = hasAtkBuff;
    }
    const zoneSlot = this._zoneSlot;
    const mcStep = this.world.manualControl;
    if (mcStep.active && !pz) {
      if (mcStep.dashT > 0) mcStep.dashT = Math.max(0, mcStep.dashT - dt);
      if (mcStep.dashCd > 0) mcStep.dashCd = Math.max(0, mcStep.dashCd - dt);
      const jv = mcStep.vsIdx != null ? this.world.vs[mcStep.vsIdx] : undefined;
      if (jv?.sx?.ko) {
        mcStep.jumpY = 0;
        mcStep.jumpVy = 0;
        mcStep.jumpCount = 0;
        mcStep.jumpPhaseT = 0;
        mcStep.glideHeld = false;
        mcStep.gliding = false;
        mcStep.glideBlend = 0;
        mcStep.jumpT = 0;
        mcStep.crossLeap = null;
        if (mcStep.warpCast) this.cancelManualWarp(mcStep.vsIdx ?? undefined, false);
      } else {
        const jPv = this.towerArenaParties.find((x) => x.vsIdx === mcStep.vsIdx);
        if (mcStep.crossLeap && jv) {
          const cl = mcStep.crossLeap;
          cl.t += dt;
          const u = Math.max(0, Math.min(1, cl.t / Math.max(0.1, cl.du)));
          const hEase = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
          const arc = Math.sin(u * Math.PI);
          const cx = lerp(cl.sx, cl.tx, hEase);
          const cz = lerp(cl.sz, cl.tz, hEase);
          const curY = lerp(cl.sy, cl.ty, hEase) + arc * cl.arcH;
          const vy = (cl.ty - cl.sy) / Math.max(0.1, cl.du) + (Math.cos(u * Math.PI) * Math.PI * cl.arcH) / Math.max(0.1, cl.du);

          mcStep.worldY = curY;
          mcStep.jumpY = Math.max(0.05, arc * cl.arcH);
          mcStep.jumpVy = vy;
          mcStep.jumpT = Math.max(0.02, cl.du - cl.t);
          mcStep.jumpPhaseT = cl.t;
          mcStep.gliding = u > 0.22 && u < 0.86;
          mcStep.glideBlend += ((mcStep.gliding ? 1 : 0) - mcStep.glideBlend) * (1 - Math.exp(-12 * dt));
          mcStep.glideAirSpeed = mcStep.gliding ? 1.15 : 0.7;
          mcStep.glideOpenT = mcStep.gliding ? Math.max(0, cl.t - cl.du * 0.22) : 0;
          mcStep.glideBank = mcStep.gliding ? Math.sin(u * Math.PI * 2) * 0.14 : 0;

          if (jv.sx?.st === 'tower' && !jv.towerOnSect && jPv) {
            jPv.x = cx;
            jPv.y = curY;
            jPv.z = cz;
            jPv.vx = 0;
            jPv.vz = 0;
            jPv.yaw = cl.yaw;
            jPv.jumpT = mcStep.jumpT;
            jPv.jumpDur = cl.du;
            jPv.jumpH = cl.arcH;
            jPv.jumpType = 'leap';
          } else if (jv.sx?.st === 'raid' && jv.av2) {
            jv.av2.grp.position.set(cx, curY, cz);
            jv.av2.grp.rotation.y = cl.yaw;
            jv.av2.rvx = 0;
            jv.av2.rvz = 0;
            jv.m.position.set(cx, curY, cz);
            jv.m.rotation.y = cl.yaw;
          } else {
            jv.m.position.set(cx, curY, cz);
            jv.m.rotation.y = cl.yaw;
            jv.tx = cx;
            jv.tz = cz;
            jv.vx = 0;
            jv.vz = 0;
          }

          if (!this.FAR && u > 0.1 && u < 0.9) {
            cl.windCd -= dt;
            if (cl.windCd <= 0) {
              cl.windCd = 0.11;
              const gCol = jv.av2?.wFxColor ?? 0xb8f4ff;
              this.world.fx.jumpSideWind(cx, curY + 0.12, cz, cl.tx - cl.sx, cl.tz - cl.sz, gCol, 0.62);
            }
          }

          if (u >= 1) {
            mcStep.crossLeap = null;
            mcStep.worldY = cl.ty;
            mcStep.jumpY = 0;
            mcStep.jumpVy = 0;
            mcStep.jumpCount = 0;
            mcStep.jumpPhaseT = 0;
            mcStep.gliding = false;
            mcStep.glideBlend = 0;
            mcStep.glideBank = 0;
            mcStep.glideAirSpeed = 0;
            mcStep.glideOpenT = 0;
            mcStep.jumpT = 0;
            if (jv.av2) jv.av2.landT = 0.24;
            if (jPv) jPv.landT = 0.24;
            if (mcStep.vsIdx != null) {
              this.transferManualHeroToIsland(mcStep.vsIdx, cl.destKind, cl.destIslIdx, cl.tx, cl.ty, cl.tz);
            }
            if (cl.destKind === 'sect') {
              jv.m.position.set(cl.tx, cl.ty, cl.tz);
              jv.m.rotation.y = cl.yaw;
              jv.tx = cl.tx;
              jv.tz = cl.tz;
              jv.vx = 0;
              jv.vz = 0;
            }
            mcStep.lastSafeX = cl.tx;
            mcStep.lastSafeY = cl.ty;
            mcStep.lastSafeZ = cl.tz;
            mcStep.lastSafeSt = cl.destKind === 'tower' ? 'tower' : cl.destKind === 'raid' ? 'raid' : 'home';
            mcStep.lastSafeIsl = cl.destIslIdx;
            if (!this.FAR) {
              this.world.fx.jumpWind(cl.tx, cl.ty + 0.04, cl.tz, 0xe8f7ff, 0.66, 'land');
              this.world.fx.burst(cl.tx, cl.ty + 0.1, cl.tz, 0x7ce2ff, 6, 0.95, 0.045);
            }
            this.cb.sfx('hit', cl.tx, cl.tz, { vol: 0.36, pitch: 0.72 });
            this.cb.onUiSync();
          }
        } else if (mcStep.warpCast && jv && jv.sx) {
          if (this.isDiscipleRitualLocked(jv)) {
            this.cancelManualWarp(mcStep.vsIdx!, true);
          } else {
          const wc = mcStep.warpCast;
          if (!pz) wc.t += dt;
          if (wc.t >= wc.du) {
            const targetIdx = mcStep.vsIdx!;
            const dest = wc.dest;
            const zoneIdx = wc.zoneIdx;
            this.cancelManualWarp(targetIdx, true);
            const res = this.manualWarpDisciple(targetIdx, dest, zoneIdx);
            if (res.msg) this.cb.toast(res.msg);
            mcStep.moveX = 0;
            mcStep.moveZ = 0;
            mcStep.dashT = 0;
            mcStep.dashVx = 0;
            mcStep.dashVz = 0;
            mcStep.jumpT = 0;
            mcStep.jumpY = 0;
            mcStep.jumpVy = 0;
            mcStep.jumpCount = 0;
            mcStep.jumpPhaseT = 0;
            mcStep.glideHeld = false;
            mcStep.gliding = false;
            mcStep.glideBlend = 0;
            mcStep.glideBank = 0;
            mcStep.glideAirSpeed = 0;
            mcStep.glideOpenT = 0;
            mcStep.crossLeap = null;
            this.cb.onUiSync();
          } else if (wc.srcKind === 'abyss' && jv.av2) {
            this.stepManualWarpPose(jv, jv.sx, jv.av2, dt, k, mcStep.vsIdx!, on && this.v === 3, wc);
          }
          }
        } else {
        const getHeroPos = (): { x: number; y: number; z: number } | null => {
          if (!jv) return null;
          if (jv.sx?.st === 'tower' && !jv.towerOnSect && jPv) {
            return { x: jPv.x, y: jPv.y, z: jPv.z };
          }
          if ((jv.sx?.st === 'raid' || jv.sx?.st === 'abyss') && jv.av2) {
            return { x: jv.av2.grp.position.x, y: jv.av2.grp.position.y, z: jv.av2.grp.position.z };
          }
          return { x: jv.m.position.x, y: jv.m.position.y, z: jv.m.position.z };
        };
        const getHeroVel = (): { vx: number; vz: number } => {
          if (!jv) return { vx: 0, vz: 0 };
          if (jv.sx?.st === 'tower' && !jv.towerOnSect && jPv) return { vx: jPv.vx, vz: jPv.vz };
          if (jv.sx?.st === 'raid' && jv.av2) return { vx: jv.av2.rvx || 0, vz: jv.av2.rvz || 0 };
          if (jv.sx?.st === 'abyss') return { vx: 0, vz: 0 };
          return { vx: jv.vx || 0, vz: jv.vz || 0 };
        };
        const airborne = mcStep.jumpY > 0 || mcStep.jumpVy > 0 || mcStep.jumpT > 0;
        if (!airborne) {
          const curPos = getHeroPos();
          if (curPos) {
            const curSurf = this.resolveManualSurfaceAt(curPos.x, curPos.z);
            mcStep.worldY = curSurf && curSurf.kind !== 'raid_locked' ? curSurf.y : curPos.y;
            if (curSurf && curSurf.kind !== 'raid_locked') {
              mcStep.lastSafeX = curPos.x;
              mcStep.lastSafeY = curSurf.y;
              mcStep.lastSafeZ = curPos.z;
              mcStep.lastSafeSt =
                curSurf.kind === 'tower'
                  ? 'tower'
                  : curSurf.kind === 'raid'
                  ? 'raid'
                  : curSurf.kind === 'abyss'
                  ? 'abyss'
                  : 'home';
              mcStep.lastSafeIsl = curSurf.islIdx;
            }
          }
        } else {
          mcStep.jumpPhaseT += dt;
          const dashingMidAir = mcStep.dashT > 0;
          const wantGlide =
            !dashingMidAir &&
            mcStep.glideHeld &&
            mcStep.jumpPhaseT >= 0.14 &&
            mcStep.jumpVy <= 0.65 &&
            mcStep.jumpY > 0.06;
          const hp = getHeroPos();
          if (wantGlide && !mcStep.gliding && !this.FAR && hp) {
            const gCol = jv?.av2?.wFxColor ?? 0xb8f4ff;
            this.world.fx.jumpWind(hp.x, mcStep.worldY + 0.06, hp.z, gCol, 0.56, 'takeoff');
            this.cb.sfx('jump', hp.x, hp.z, { vol: 0.42, pitch: 0.86 });
            mcStep.glideFxCd = 0;
            mcStep.glideOpenT = 0;
          }
          mcStep.gliding = wantGlide;
          if (mcStep.gliding) {
            mcStep.glideOpenT += dt;
          } else {
            mcStep.glideOpenT = 0;
          }
          mcStep.glideBlend += ((wantGlide ? 1 : 0) - mcStep.glideBlend) * (1 - Math.exp(-10 * dt));

          if (dashingMidAir) {
            mcStep.jumpVy = Math.max(mcStep.jumpVy - MANUAL_JUMP_GRAVITY * 0.2 * dt, -0.32);
          } else if (mcStep.gliding) {
            // Aerodynamic lift: fast straight glide sinks gently; sharp banking or stalling sinks slightly faster
            const speedLift = Math.max(0, Math.min(1, (mcStep.glideAirSpeed - 0.35) / 0.85));
            const bankLoss = Math.abs(mcStep.glideBank) * 0.36;
            const catchLift =
              mcStep.glideOpenT < 0.26 ? Math.sin((mcStep.glideOpenT / 0.26) * Math.PI) * 0.52 : 0;
            const airWave = Math.sin(this.frTime * 2.8) * 0.12;
            const targetFall =
              MANUAL_GLIDE_FALL_SPEED - 0.38 * (1 - speedLift) - bankLoss + catchLift + airWave;
            if (mcStep.jumpVy > targetFall) {
              mcStep.jumpVy = Math.max(targetFall, mcStep.jumpVy - MANUAL_JUMP_GRAVITY * 0.36 * dt);
            } else {
              mcStep.jumpVy += (targetFall - mcStep.jumpVy) * (1 - Math.exp(-7.2 * dt));
            }
          } else {
            mcStep.jumpVy -= MANUAL_JUMP_GRAVITY * dt;
          }

          mcStep.worldY += mcStep.jumpVy * dt;

          if (mcStep.gliding && !this.FAR && hp) {
            mcStep.glideFxCd -= dt;
            if (mcStep.glideFxCd <= 0) {
              mcStep.glideFxCd = 0.085;
              const hv = getHeroVel();
              const gCol = jv?.av2?.wFxColor ?? 0xd6f6ff;
              this.world.fx.jumpWind(hp.x, mcStep.worldY + 0.14, hp.z, gCol, 0.54, 'glide', hv.vx, hv.vz);
              if (Math.hypot(hv.vx, hv.vz) > 0.25 && Math.random() < 0.52) {
                this.world.fx.jumpSideWind(
                  hp.x,
                  mcStep.worldY + 0.18,
                  hp.z,
                  hv.vx,
                  hv.vz,
                  gCol,
                  0.48,
                  mcStep.glideBank
                );
              }
            }
          }

          const surf = hp ? this.resolveManualSurfaceAt(hp.x, hp.z) : null;
          if (hp && surf && surf.kind === 'raid_locked') {
            const islCenter = this.IS[surf.islIdx]?.p;
            if (islCenter) {
              const rdx = hp.x - islCenter[0];
              const rdz = hp.z - islCenter[2];
              const rd = Math.hypot(rdx, rdz) || 1;
              const pushX = islCenter[0] + (rdx / rd) * 6.02;
              const pushZ = islCenter[2] + (rdz / rd) * 6.02;
              if (jPv) {
                jPv.x = pushX;
                jPv.z = pushZ;
                jPv.vx = (rdx / rd) * 1.8;
                jPv.vz = (rdz / rd) * 1.8;
              } else if (jv?.sx?.st === 'raid' && jv.av2) {
                jv.av2.grp.position.x = pushX;
                jv.av2.grp.position.z = pushZ;
                jv.av2.rvx = (rdx / rd) * 1.8;
                jv.av2.rvz = (rdz / rd) * 1.8;
              } else if (jv) {
                jv.m.position.x = pushX;
                jv.m.position.z = pushZ;
                jv.vx = (rdx / rd) * 1.8;
                jv.vz = (rdz / rd) * 1.8;
              }
            }
            if (mcStep.worldY <= surf.y + 0.55) {
              mcStep.jumpVy = Math.max(mcStep.jumpVy, 2.4);
            }
            if (this.frTime - this.lastLockedIslandToastAt > 2.2) {
              this.lastLockedIslandToastAt = this.frTime;
              this.cb.pop(hp.x, hp.z, '🌫️ หมอกอสูรยังปิดกั้นเกาะนี้!');
              this.world.fx.jumpWind(hp.x, mcStep.worldY + 0.1, hp.z, 0x99aacc, 0.54, 'land');
            }
          }

          const landedSurf =
            hp && surf && surf.kind !== 'raid_locked' && mcStep.jumpVy <= 0.25 && mcStep.worldY <= surf.y + 0.02 && mcStep.worldY >= surf.y - 0.65
              ? surf
              : null;
          const abyssFloor = Math.min(0, mcStep.lastSafeY) - 1.85;

          if (landedSurf && landedSurf.kind !== 'raid_locked' && hp) {
            const impactVy = Math.abs(mcStep.jumpVy);
            const softTouch = mcStep.gliding || impactVy < 2.1;
            mcStep.worldY = landedSurf.y;
            mcStep.jumpY = 0;
            mcStep.jumpVy = 0;
            mcStep.jumpCount = 0;
            mcStep.jumpPhaseT = 0;
            mcStep.gliding = false;
            mcStep.glideBlend = 0;
            mcStep.glideBank = 0;
            mcStep.glideAirSpeed = 0;
            mcStep.glideOpenT = 0;
            mcStep.jumpT = 0;
            const landDur = softTouch ? 0.16 : Math.min(0.28, 0.18 + impactVy * 0.02);
            if (jv?.av2) jv.av2.landT = landDur;
            if (jPv) jPv.landT = landDur;
            if (mcStep.vsIdx != null && landedSurf.kind !== 'abyss') {
              this.transferManualHeroToIsland(mcStep.vsIdx, landedSurf.kind, landedSurf.islIdx, hp.x, landedSurf.y, hp.z);
            }
            mcStep.lastSafeX = hp.x;
            mcStep.lastSafeY = landedSurf.y;
            mcStep.lastSafeZ = hp.z;
            mcStep.lastSafeSt =
              landedSurf.kind === 'tower'
                ? 'tower'
                : landedSurf.kind === 'raid'
                ? 'raid'
                : landedSurf.kind === 'abyss'
                ? 'abyss'
                : 'home';
            mcStep.lastSafeIsl = landedSurf.islIdx;
            if (!this.FAR) {
              this.world.fx.jumpWind(hp.x, landedSurf.y + 0.03, hp.z, 0xe8f7ff, softTouch ? 0.36 : 0.56, 'land');
            }
          } else if (mcStep.worldY < abyssFloor) {
            mcStep.worldY = mcStep.lastSafeY;
            mcStep.jumpY = 0;
            mcStep.jumpVy = 0;
            mcStep.jumpCount = 0;
            mcStep.jumpPhaseT = 0;
            mcStep.gliding = false;
            mcStep.glideBlend = 0;
            mcStep.glideBank = 0;
            mcStep.glideAirSpeed = 0;
            mcStep.glideOpenT = 0;
            mcStep.jumpT = 0;
            mcStep.dashT = 0;
            if (mcStep.lastSafeSt === 'abyss' && mcStep.vsIdx != null) {
              const safeAx = Number.isFinite(mcStep.lastSafeX) ? mcStep.lastSafeX : ABYSS_ISLE_POS[0];
              const safeAz = Number.isFinite(mcStep.lastSafeZ) ? mcStep.lastSafeZ : ABYSS_ISLE_POS[2] + 10.5;
              const safeAy = ABYSS_ISLE_SURFACE_Y;
              mcStep.worldY = safeAy;
              mcStep.lastSafeY = safeAy;
              this.cb.onRescueAbyssHero?.(mcStep.vsIdx, safeAx, safeAz);
              const rescueV = this.world.vs[mcStep.vsIdx];
              if (rescueV) {
                rescueV.m.position.set(safeAx, safeAy, safeAz);
                rescueV.vx = 0;
                rescueV.vz = 0;
                if (rescueV.av2) {
                  rescueV.av2.grp.position.set(safeAx, safeAy, safeAz);
                  rescueV.av2.landT = 0.24;
                }
              }
              if (this.v !== 3) {
                this.v = 3;
                this.onViewChanged(3);
              }
            } else if (mcStep.vsIdx != null) {
              const safeKind: 'sect' | 'tower' | 'raid' =
                mcStep.lastSafeSt === 'tower' ? 'tower' : mcStep.lastSafeSt === 'raid' ? 'raid' : 'sect';
              this.transferManualHeroToIsland(
                mcStep.vsIdx,
                safeKind,
                mcStep.lastSafeIsl,
                mcStep.lastSafeX,
                mcStep.lastSafeY,
                mcStep.lastSafeZ
              );
              const rescueV = this.world.vs[mcStep.vsIdx];
              const rescuePv = this.towerArenaParties.find((x) => x.vsIdx === mcStep.vsIdx);
              if (rescuePv) {
                rescuePv.x = mcStep.lastSafeX;
                rescuePv.y = mcStep.lastSafeY;
                rescuePv.z = mcStep.lastSafeZ;
                rescuePv.vx = 0;
                rescuePv.vz = 0;
                rescuePv.landT = 0.24;
              } else if (rescueV?.sx?.st === 'raid' && rescueV.av2) {
                rescueV.av2.grp.position.set(mcStep.lastSafeX, mcStep.lastSafeY, mcStep.lastSafeZ);
                rescueV.av2.rvx = 0;
                rescueV.av2.rvz = 0;
                rescueV.av2.landT = 0.24;
              } else if (rescueV) {
                rescueV.m.position.set(mcStep.lastSafeX, mcStep.lastSafeY, mcStep.lastSafeZ);
                rescueV.vx = 0;
                rescueV.vz = 0;
              }
            }
            if (!this.FAR) {
              this.world.fx.jumpWind(mcStep.lastSafeX, mcStep.lastSafeY + 0.06, mcStep.lastSafeZ, 0xb8f4ff, 0.62, 'land');
            }
            this.cb.sfx('jump', mcStep.lastSafeX, mcStep.lastSafeZ, { vol: 0.52 });
            this.cb.pop(mcStep.lastSafeX, mcStep.lastSafeZ, '💨 วิชาตัวเบาพากลับฝั่ง!');
          } else {
            const refGround =
              surf && surf.kind !== 'raid_locked' && mcStep.worldY >= surf.y - 0.65 ? surf.y : abyssFloor;
            mcStep.jumpY = Math.max(0.05, mcStep.worldY - refGround);
            const disc = Math.max(0, mcStep.jumpVy * mcStep.jumpVy + 2 * MANUAL_JUMP_GRAVITY * mcStep.jumpY);
            mcStep.jumpT = Math.max(0.02, (mcStep.jumpVy + Math.sqrt(disc)) / MANUAL_JUMP_GRAVITY);
          }
        }
        }
      }
      if (mcStep.reqAtkT > 0) mcStep.reqAtkT = Math.max(0, mcStep.reqAtkT - dt);
      if (mcStep.reqSkillT > 0) mcStep.reqSkillT = Math.max(0, mcStep.reqSkillT - dt);
      if (mcStep.reqGuardT > 0) mcStep.reqGuardT = Math.max(0, mcStep.reqGuardT - dt);
      if (mcStep.bufferT > 0) {
        mcStep.bufferT = Math.max(0, mcStep.bufferT - dt);
        if (mcStep.bufferT <= 0) {
          mcStep.bufferedAction = null;
          mcStep.bufferedSkillIdx = -1;
        }
      }
      if (mcStep.sectSwingT > 0) mcStep.sectSwingT = Math.max(0, mcStep.sectSwingT - dt);
    }
    for (const v of this.world.vs) {
      if (!pz) {
        if (v.atkMove) {
          v.atkMove.t -= dt;
          if (v.atkMove.t <= 0) v.atkMove = null;
        }
        if (v.skCds && v.sx?.st !== 'tower') {
          const hasteCdRate =
            1 +
            this.getRuntimeHasteBonus(v.sx?.ln ?? -1, v.hasteT, v.hastePct, v.combatStacks) * 0.35;
          for (let si = 0; si < 3; si++) {
            if (v.skCds[si] > 0) v.skCds[si] = Math.max(0, v.skCds[si] - dt * hasteCdRate);
          }
        }
        if (v.sx?.st !== 'tower') {
          const prevGuardT = v.guardT || 0;
          if (v.av2) {
            if ((v.av2.guardT || 0) > 0) {
              v.av2.guardT = Math.max(0, (v.av2.guardT || 0) - dt);
            } else if ((v.av2.guardCd || 0) > 0) {
              v.av2.guardCd = Math.max(0, (v.av2.guardCd || 0) - dt);
            }
            if ((v.av2.guardDeflectT || 0) > 0) v.av2.guardDeflectT = Math.max(0, (v.av2.guardDeflectT || 0) - dt);
            if ((v.av2.dodgeT || 0) > 0) v.av2.dodgeT = Math.max(0, (v.av2.dodgeT || 0) - dt);
            if ((v.av2.hurtT || 0) > 0) v.av2.hurtT = Math.max(0, (v.av2.hurtT || 0) - dt);
            v.guardT = v.av2.guardT || 0;
            v.guardCd = v.av2.guardCd || 0;
          } else {
            if ((v.guardT || 0) > 0) {
              v.guardT = Math.max(0, (v.guardT || 0) - dt);
            } else if ((v.guardCd || 0) > 0) {
              v.guardCd = Math.max(0, (v.guardCd || 0) - dt);
            }
          }
          if (prevGuardT > 0 && (v.guardT || 0) <= 0) {
            this.world.fx.cancelGuardBarrier(`g:${this.world.vs.indexOf(v)}`);
          }
          if ((v.guardT || 0) <= 0 && v.atkMove?.name === '🛡️ ตั้งท่าป้องกัน') {
            v.atkMove = null;
          }
        }
        if ((v.shieldT || 0) > 0) v.shieldT = Math.max(0, (v.shieldT || 0) - dt);
        if ((v.teamAtkBuffT || 0) > 0) v.teamAtkBuffT = Math.max(0, (v.teamAtkBuffT || 0) - dt);
        if ((v.hasteT || 0) > 0) {
          v.hasteT = Math.max(0, (v.hasteT || 0) - dt);
          if (v.hasteT <= 0) v.hastePct = 0;
        }
        if ((v.regenT || 0) > 0) {
          v.regenT = Math.max(0, (v.regenT || 0) - dt);
          if (v.regenT <= 0) v.regenPerSec = 0;
        }
        if ((v.dodgeBuffT || 0) > 0) {
          v.dodgeBuffT = Math.max(0, (v.dodgeBuffT || 0) - dt);
          if (v.dodgeBuffT <= 0) v.dodgeBuffPct = 0;
        }
        if ((v.reflectT || 0) > 0) {
          v.reflectT = Math.max(0, (v.reflectT || 0) - dt);
          if (v.reflectT <= 0) v.reflectPct = 0;
        }
        if ((v.berserkImmuneT || 0) > 0) v.berserkImmuneT = Math.max(0, (v.berserkImmuneT || 0) - dt);
        if ((v.turretOverdriveT || 0) > 0) v.turretOverdriveT = Math.max(0, (v.turretOverdriveT || 0) - dt);
        if ((v.hulkFormT || 0) > 0) {
          v.hulkFormT = Math.max(0, (v.hulkFormT || 0) - dt);
          if (v.hulkFormT <= 0) v.hulkScale = 1;
        }
      }
      const d = v.sx;
      if (!d) {
        if (v.wk === 1 && v.riftExit && v.hold) {
          const re = v.riftExit;
          if (!pz) re.t += dt;
          const smooth01 = (x: number) => {
            const c = Math.max(0, Math.min(1, x));
            return c * c * (3 - 2 * c);
          };
          const baseY = re.ey ?? 0;
          const u = Math.min(1, re.t / Math.max(0.1, re.du));
          const emergeU = Math.max(0, Math.min(1, (u - 0.18) / 0.44));
          const landU = Math.max(0, Math.min(1, (u - 0.62) / 0.38));
          const pathProgress =
            u < 0.62 ? 0.84 * (1 - Math.pow(1 - emergeU, 1.7)) : 0.84 + 0.16 * smooth01(landU / 0.55);
          const cx = re.sx + (re.ex - re.sx) * pathProgress;
          const cz = re.sz + (re.ez - re.sz) * pathProgress;
          const emergeRelY = u < 0.62 ? 0.24 * Math.pow(1 - emergeU, 1.55) : 0;
          const emergeY = baseY + emergeRelY;
          const scMul = 1;
          const vis = u > 0.19;
          const absorb = u >= 0.62 ? Math.pow(Math.sin(Math.min(1, landU / 0.48) * Math.PI), 0.85) : 0;
          const recover = smooth01((landU - 0.36) / 0.64);
          const stepInU = smooth01(landU / 0.55);
          const inVisibleZone = this.v !== 1;
          const vu = v.m.userData as {
            b?: THREE.Group;
            leg?: THREE.Group[];
            arm?: THREE.Group[];
            forearm?: THREE.Group[];
            blob?: THREE.Mesh;
            baseScale?: number;
            baseBodyRx?: number;
            tools?: Record<string, THREE.Group>;
            backTools?: Record<string, THREE.Group>;
            backStrap?: THREE.Group;
          };
          const baseScale = typeof vu.baseScale === 'number' ? vu.baseScale : 0.69;
          const baseBodyRx = typeof vu.baseBodyRx === 'number' ? vu.baseBodyRx : 0;

          v.m.visible = vis && inVisibleZone;
          v.m.position.set(cx, emergeY, cz);
          v.m.rotation.y = re.yaw;
          v.m.scale.setScalar(baseScale * scMul);
          if (vu.tools) {
            for (const tk in vu.tools) vu.tools[tk].visible = false;
          }
          if (vu.backTools) {
            for (const tk in vu.backTools) vu.backTools[tk].visible = false;
          }
          if (vu.backStrap) vu.backStrap.visible = false;

          if (u >= 0.62 && !re.landed) {
            re.landed = true;
            if (inVisibleZone && !this.FAR) {
              this.world.fx.jumpWind(cx, baseY + 0.03, cz, 0xdff6ff, 0.56, 'land');
              this.world.fx.burst(cx, baseY + 0.08, cz, re.col, 6, 0.95, 0.055);
            }
            if (inVisibleZone) this.cb.sfx('hit', cx, cz, { vol: 0.42, pitch: 0.68 });
          }

          if (vu.b && vu.leg && vu.arm) {
            if (u < 0.62) {
              vu.b.position.y = lerp(0, -0.02, emergeU);
              vu.b.rotation.set(baseBodyRx + lerp(0.32, 0.22, emergeU), lerp(-0.08, 0.04, emergeU), 0);
              vu.leg[0].rotation.x = lerp(-0.56, -0.44, emergeU);
              vu.leg[1].rotation.x = lerp(0.46, 0.2, emergeU);
              vu.leg[0].rotation.z = -0.06;
              vu.leg[1].rotation.z = 0.06;
              vu.arm[0].rotation.set(lerp(-0.46, -0.34, emergeU), 0, lerp(-0.18, -0.26, emergeU));
              vu.arm[1].rotation.set(lerp(0.34, 0.12, emergeU), 0, lerp(0.18, 0.28, emergeU));
            } else {
              vu.b.position.y = -0.06 * absorb;
              vu.b.rotation.set(baseBodyRx + lerp(0.22, 0, recover) + 0.14 * absorb, lerp(0.04, 0, recover), 0);
              vu.leg[0].rotation.x = lerp(-0.44, 0, recover) - 0.3 * absorb;
              vu.leg[1].rotation.x = lerp(0.2, 0, stepInU) - 0.26 * absorb;
              vu.leg[0].rotation.z = lerp(-0.06, -0.03, recover) - 0.04 * absorb;
              vu.leg[1].rotation.z = lerp(0.06, 0.03, recover) + 0.04 * absorb;
              vu.arm[0].rotation.set(lerp(-0.34, 0, recover) - 0.14 * absorb, 0, lerp(-0.26, 0, recover) - 0.12 * absorb);
              vu.arm[1].rotation.set(lerp(0.12, 0, recover) + 0.08 * absorb, 0, lerp(0.28, 0, recover) + 0.12 * absorb);
            }
          }
          if (vu.blob) {
            vu.blob.position.y = 0.014 - emergeRelY / Math.max(0.05, baseScale);
            vu.blob.scale.setScalar(0.52 * (u < 0.62 ? 0.65 + 0.35 * emergeU : 1 + 0.14 * absorb));
          }
          if (inVisibleZone && vis && u < 0.65 && !this.FAR && Math.random() < dt * 5) {
            this.world.fx.burst(cx + rnd(-0.18, 0.18), baseY + 0.34 + emergeRelY, cz + rnd(-0.18, 0.18), re.col, 1, 0.7, 0.055);
          }
          if (re.t >= re.du) {
            v.m.scale.setScalar(baseScale);
            v.m.position.set(re.ex, baseY, re.ez);
            v.m.rotation.y = re.yaw;
            if (vu.b) {
              vu.b.rotation.set(baseBodyRx, 0, 0);
              vu.b.position.y = 0;
            }
            if (vu.leg && vu.arm) {
              vu.leg[0].rotation.set(0, 0, 0);
              vu.leg[1].rotation.set(0, 0, 0);
              vu.arm[0].rotation.set(0, 0, 0);
              vu.arm[1].rotation.set(0, 0, 0);
              if (vu.forearm?.[0]) vu.forearm[0].rotation.set(0, 0, 0);
              if (vu.forearm?.[1]) vu.forearm[1].rotation.set(0, 0, 0);
            }
            if (vu.blob) {
              vu.blob.position.y = 0.014;
              vu.blob.scale.setScalar(0.52);
            }
            v.tx = re.ex;
            v.tz = re.ez;
            v.riftExit = null;
            v.hold = 0;
            v.m.visible = this.v !== 1;
            v.sk = '0';
            v.bl = 0.25;
            v.ps = {
              a0: 0,
              a1: 0,
              az0: 0,
              az1: 0,
              ay0: 0,
              ay1: 0,
              tw: 0,
              ln: 0,
              by: 0,
              rz: 0,
              lz0: 0,
              lz1: 0,
              hop: 0,
              sitL: 0,
              wb: 0,
              sw: 0,
            };
            this.cb.pop(re.ex, re.ez, re.popLabel || `🏡 ${v.name || 'ชาวบ้าน'}`);
            if (inVisibleZone && !this.FAR) {
              this.world.fx.burst(re.ex, baseY + 0.35, re.ez, 0xcff2ff, 8, 1.15, 0.065);
            }
          }
        }
        continue;
      }
      const a = v.av2;
      if (a && v.au_) {
        const g = v.au_;
        g.rotation.y += dt * (d.t >= 4 ? 1.6 : d.t >= 3 ? 1.1 : 0.7);
        const sp = (g.userData.sp as THREE.Mesh[]) || [];
        for (let q = 0; q < sp.length; q++) {
          sp[q].position.y = sp[q].userData.y + Math.sin(k * 3 + q * 1.7) * (d.t <= 2 ? 0.08 : 0.15);
        }
      }
      if (!a) continue;
      const ti = Math.min(4, d.t);
      if (a.w !== ti || a.ln !== d.ln) {
        this.orb(v);
      }
      if (d.ko && v.hold && (d.st === 'raid' || d.st === 'tower')) {
        a.chargeHold = false;
        a.chargeT = 0;
        a.chargeDur = 0;
        a.chargeFxCd = 0;
        a.pendingCharge = false;
        a.chargeSeq = null;
        a.chargeStepIdx = 0;
        this.koAnim(v, d, a, dt, k);
        continue;
      }
      if (v.raidWarp && v.hold) {
        const rw = v.raidWarp;
        const p = v.m.position;
        const i = this.world.vs.indexOf(v);
        const col = d.ln < 0 ? 0x6ce8ff : LN[d.ln].c;
        a.lp = null;
        a.jumpT = 0;
        a.swt = 0;
        a.guardT = 0;
        a.guardDeflectT = 0;
        a.dodgeT = 0;
        v.guardT = 0;
        a.chargeHold = false;
        a.chargeT = 0;
        a.chargeDur = 0;
        a.chargeFxCd = 0;
        a.pendingCharge = false;
        a.chargeSeq = null;
        a.chargeStepIdx = 0;
        a.ed = null;
        a.ld = 0;
        v.m.visible = false;
        if (a.bar) a.bar.visible = false;
        if (a.sw) a.sw.visible = false;
        if (a.swL) a.swL.visible = false;
        if (a.tur) a.tur.visible = false;
        if (a.carryGrp) a.carryGrp.visible = false;
        this.toolOf(a, '');
        if (p.z <= -11.5) {
          const sp_ = this.world.spot();
          p.set(sp_.x, 0, sp_.z);
        } else if (!this.world.onLand(p.x, p.z) || this.world.isBlockedAt(p.x, p.z, 0.12) || this.world.onRiver(p.x, p.z, 0.1)) {
          const safe = this.world.nearestWalkable(p.x, p.z, 0.14) || this.world.spot();
          p.set(safe.x, 0, safe.z);
        }
        const groundY = this.world.jy(p);
        if (rw.enterX == null) {
          p.y += (groundY - p.y) * Math.min(1, dt * 14);
        }
        if (rw.rx == null || rw.rz == null || rw.ryaw == null) {
          const prefYaw = Math.atan2(-p.x * 0.4, -p.z * 0.4 - 1.2);
          const portal = this.pickClearSectRiftPortalFromCaster(p.x, p.z, prefYaw, 0.88);
          rw.ryaw = portal.yaw;
          rw.rx = portal.ex;
          rw.rz = portal.ez;
        }
        let lg: THREE.Group | null = null;
        if (this.FAR) {
          a.grp.visible = false;
          lg = this.lodOf(a, d.ln < 0 ? 0xf4e8d0 : LN[d.ln].c);
          lg.visible = showSect;
          lg.position.copy(p);
          lg.scale.setScalar(0.76);
        } else {
          if (a.lod) a.lod.visible = false;
          a.grp.visible = showSect;
          a.grp.position.copy(p);
          a.grp.rotation.x = 0;
          a.grp.rotation.z = 0;
          a.grp.scale.setScalar(0.37);
        }
        if (a.blob) {
          a.blob.position.y = 0.014;
          a.blob.scale.setScalar(0.84);
        }
        if (!v.kr) {
          const g = this.buildRiftChannelGroup(col);
          this.scene.add(g);
          v.kr = g;
          if (showSect && !this.FAR) {
            this.world.fx.wave(p.x, p.z, 0x7c3aed, 0.9, groundY + 0.05);
            this.cb.sfx('warp', p.x, p.z, { vol: 0.6 });
          }
          if (!rw.popSent) {
            rw.popSent = true;
            if (showSect) this.cb.pop(p.x, p.z, '🌀 เปิดรอยแยกมิติสู่เกาะอสูร');
          }
        }
        const g = v.kr;
        g.visible = showSect;
        const u = g.userData;
        const channelEnd = rw.du * 0.66;
        const ryaw = rw.ryaw;
        const rwx = rw.rx;
        const rwz = rw.rz;
        if (rw.t < channelEnd) {
          const chanFrac = Math.min(1, rw.t / Math.max(0.1, channelEnd));
          const openFrac = Math.min(1, 0.18 + 0.82 * Math.pow(Math.min(1, chanFrac * 2.2), 0.65));
          const { sitIn, coilU } = this.poseRiftChannel(a, dt, k, i, chanFrac, false);
          u.caster.position.set(p.x, groundY + 0.05, p.z);
          u.caster.scale.setScalar((0.45 + 0.55 * sitIn) * (1 - coilU * 0.08 + 0.04 * Math.sin(k * 4.5 + i)));
          (u.m1.material as THREE.MeshBasicMaterial).opacity = 0.56 * sitIn;
          (u.m2.material as THREE.MeshBasicMaterial).opacity = 0.45 * sitIn;
          u.rift.position.set(rwx, groundY + 0.78, rwz);
          u.rift.rotation.y = ryaw;
          if (showSect) this.world.fx.animateDimensionalRiftGroup(u.rift, dt, openFrac, 1);
          turn(a.grp, ryaw, dt * 10);
          if (showSect && !this.FAR && Math.random() < dt * (coilU > 0.2 ? 3 : 6.5)) {
            const f = Math.random();
            const hx = p.x + Math.sin(ryaw) * 0.24;
            const hz = p.z + Math.cos(ryaw) * 0.24;
            this.world.fx.burst(
              hx + (rwx - hx) * f,
              groundY + 0.42 + 0.36 * f,
              hz + (rwz - hz) * f,
              0x8b5cf6,
              1,
              0.55,
              0.055
            );
          }
        } else {
          if (rw.enterX == null) {
            rw.enterX = p.x;
            rw.enterZ = p.z;
          }
          if (!rw.enterPopSent) {
            rw.enterPopSent = true;
            if (showSect) this.cb.pop(p.x, p.z, '🌀 เข้าสู่รอยแยกมิติ');
          }
          const enterFrac = Math.min(1, (rw.t - channelEnd) / Math.max(0.1, rw.du - channelEnd));
          const pose = this.poseRiftEnter(a, dt, enterFrac);
          p.x = rw.enterX + (rwx - rw.enterX) * pose.pathT;
          p.z = (rw.enterZ ?? p.z) + (rwz - (rw.enterZ ?? p.z)) * pose.pathT;
          const liftY = groundY + pose.liftOff;
          if (this.FAR && lg) {
            lg.position.set(p.x, liftY, p.z);
            lg.scale.setScalar(0.76 * pose.scaleMul);
            lg.visible = showSect && pose.visible;
          } else {
            a.grp.position.set(p.x, liftY, p.z);
            a.grp.scale.setScalar(0.37 * pose.scaleMul);
            a.grp.visible = showSect && pose.visible;
            turn(a.grp, ryaw, dt * 14);
          }
          if (enterFrac >= 0.80 && !rw.swallowFx) {
            rw.swallowFx = true;
            if (showSect && !this.FAR) {
              this.world.fx.wave(rwx, rwz, col, 0.9, groundY + 0.06);
              this.world.fx.burst(rwx, groundY + 0.76, rwz, col, 8, 1.2, 0.06);
            }
          }
          const cFade = Math.max(0, 1 - Math.max(0, (enterFrac - 0.32) / 0.52));
          u.caster.scale.setScalar(Math.max(0.05, cFade * 0.96));
          (u.m1.material as THREE.MeshBasicMaterial).opacity = 0.62 * cFade;
          (u.m2.material as THREE.MeshBasicMaterial).opacity = 0.48 * cFade;
          u.rift.position.set(rwx, groundY + 0.78, rwz);
          u.rift.rotation.y = ryaw;
          if (showSect) this.world.fx.animateDimensionalRiftGroup(u.rift, dt, 1.0, 1);
        }
        if (!pz) rw.t += dt;
        if (rw.t >= rw.du) {
          a.grp.visible = false;
          if (a.lod) a.lod.visible = false;
          a.grp.scale.setScalar(0.37);
          a.grp.rotation.x = 0;
          a.grp.rotation.z = 0;
          if (a.lod) a.lod.scale.setScalar(0.76);
          if (a.body) {
            a.body.rotation.set(0, 0, 0);
            a.body.position.y = 0;
          }
          a.leg[0].rotation.set(0, 0, 0);
          a.leg[1].rotation.set(0, 0, 0);
          a.arm[0].rotation.set(0, 0, 0);
          a.arm[1].rotation.set(0, 0, 0);
          if (a.forearm?.[0]) a.forearm[0].rotation.set(0, 0, 0);
          if (a.forearm?.[1]) a.forearm[1].rotation.set(0, 0, 0);
          if (a.blob) {
            a.blob.visible = true;
            a.blob.position.y = 0.014;
            a.blob.scale.setScalar(0.84);
          }
          if (this.v !== 1) {
            this.world.fx.dimensionalRift(rwx, groundY + 0.78, rwz, ryaw, col, 0.34, 0.94, 1.0);
            this.cb.sfx('warp', rwx, rwz, { vol: 0.72 });
          }
          a.pz = undefined;
          this.spawnRaidRiftArrival(v, rw.isl);
        }
        continue;
      }
      if (v.retWarp && v.hold) {
        const rw = v.retWarp;
        const p = v.m.position;
        const islIdx = Math.max(0, Math.min(this.IS.length - 1, rw.isl));
        const o = this.IS[islIdx].p;
        const i = this.world.vs.indexOf(v);
        const col = d.ln < 0 ? 0x6ce8ff : LN[d.ln].c;
        this.world.fx.cancelUltimateAura(`u:${i}`);
        this.world.fx.cancelGuardBarrier(`g:${i}`);
        a.lp = null;
        a.jumpT = 0;
        a.swt = 0;
        a.guardT = 0;
        a.guardDeflectT = 0;
        a.dodgeT = 0;
        v.guardT = 0;
        a.chargeHold = false;
        a.chargeT = 0;
        a.chargeDur = 0;
        a.chargeFxCd = 0;
        a.pendingCharge = false;
        a.chargeSeq = null;
        a.chargeStepIdx = 0;
        a.ed = null;
        a.ld = 0;
        v.m.visible = false;
        if (a.bar) a.bar.visible = false;
        if (a.sw) a.sw.visible = false;
        if (a.swL) a.swL.visible = false;
        if (a.tur) a.tur.visible = false;
        if (a.carryGrp) a.carryGrp.visible = false;
        this.toolOf(a, '');
        v.atkMove = null;
        if (p.z > -12) {
          p.set(o[0] + rnd(-0.6, 0.6), o[1], o[2] + 2.2);
        } else if (rw.enterX == null) {
          for (const col of islandCols) {
            const cdx = p.x - col.x;
            const cdz = p.z - col.z;
            const cd = Math.hypot(cdx, cdz);
            const minC = col.r + 0.44;
            if (cd < minC) {
              if (cd < 1e-4) p.x = col.x + minC;
              else {
                p.x = col.x + (cdx / cd) * minC;
                p.z = col.z + (cdz / cd) * minC;
              }
            }
          }
          const bossLiveNow = this.bms.find((b) => b.userData.i === islIdx && this.bossHP[islIdx][b.userData.k].hp > 0);
          if (bossLiveNow) {
            const bdx = p.x - bossLiveNow.position.x;
            const bdz = p.z - bossLiveNow.position.z;
            const bd = Math.hypot(bdx, bdz);
            if (bd < 1.15 && bd > 1e-4) {
              p.x = bossLiveNow.position.x + (bdx / bd) * 1.15;
              p.z = bossLiveNow.position.z + (bdz / bd) * 1.15;
            }
          }
          const rx = p.x - o[0];
          const rz = p.z - o[2];
          const rd = Math.hypot(rx, rz);
          if (rd > 3.55) {
            p.x = o[0] + (rx / rd) * 3.55;
            p.z = o[2] + (rz / rd) * 3.55;
          }
          if (Math.abs(p.y - o[1]) < 0.02) p.y = o[1];
          else p.y += (o[1] - p.y) * Math.min(1, dt * 20);
        }
        if (rw.rx == null || rw.rz == null || rw.ryaw == null) {
          const outX = p.x - o[0];
          const outZ = p.z - o[2];
          const outLen = Math.hypot(outX, outZ) || 1;
          const baseYaw = Math.atan2(outX / outLen, outZ / outLen);
          const bossLive = this.bms.find((b) => b.userData.i === islIdx && this.bossHP[islIdx][b.userData.k].hp > 0);
          const isIslandPointClear = (qx: number, qz: number) => {
            if (Math.hypot(qx - o[0], qz - o[2]) > 3.85) return false;
            for (const col of islandCols) {
              if (Math.hypot(qx - col.x, qz - col.z) < col.r + 0.42) return false;
            }
            if (bossLive && Math.hypot(qx - bossLive.position.x, qz - bossLive.position.z) < 1.15) return false;
            return true;
          };
          let ryaw = baseYaw;
          let rx = p.x + Math.sin(ryaw) * 0.94;
          let rz = p.z + Math.cos(ryaw) * 0.94;
          if (!isIslandPointClear(rx, rz)) {
            for (let ai = 0; ai < 12; ai++) {
              const candYaw = baseYaw + (ai / 12) * Math.PI * 2;
              const cxR = p.x + Math.sin(candYaw) * 0.94;
              const czR = p.z + Math.cos(candYaw) * 0.94;
              if (isIslandPointClear(cxR, czR)) {
                ryaw = candYaw;
                rx = cxR;
                rz = czR;
                break;
              }
            }
          }
          rw.ryaw = ryaw;
          rw.rx = rx;
          rw.rz = rz;
        }
        let lg: THREE.Group | null = null;
        if (this.FAR) {
          a.grp.visible = false;
          lg = this.lodOf(a, d.ln < 0 ? 0xf4e8d0 : LN[d.ln].c);
          lg.visible = showMonster;
          lg.position.copy(p);
          lg.scale.setScalar(0.76);
        } else {
          if (a.lod) a.lod.visible = false;
          a.grp.visible = showMonster;
          a.grp.position.copy(p);
          a.grp.rotation.x = 0;
          a.grp.rotation.z = 0;
          a.grp.scale.setScalar(0.37);
        }
        if (a.blob) {
          a.blob.position.y = 0.014;
          a.blob.scale.setScalar(0.84);
        }
        if (!v.kr) {
          const g = this.buildRiftChannelGroup(col);
          this.scene.add(g);
          v.kr = g;
          if (showMonster && !this.FAR) {
            this.world.fx.wave(p.x, p.z, 0x7c3aed, 0.9, o[1] + 0.05);
            this.cb.sfx('warp', p.x, p.z, { vol: 0.65 });
          }
          if (!rw.popSent) {
            rw.popSent = true;
            if (showMonster) this.cb.pop(p.x, p.z, '🌀 นั่งร่ายเปิดรอยแยกมิติ');
          }
        }
        const g = v.kr;
        g.visible = showMonster;
        const u = g.userData;
        const channelEnd = rw.du * 0.68;
        const ryaw = rw.ryaw;
        const rwx = rw.rx;
        const rwz = rw.rz;
        if (rw.t < channelEnd) {
          const chanFrac = Math.min(1, rw.t / Math.max(0.1, channelEnd));
          const openFrac = Math.min(1, 0.18 + 0.82 * Math.pow(Math.min(1, chanFrac * 2.2), 0.65));
          const { sitIn, coilU } = this.poseRiftChannel(a, dt, k, i, chanFrac, false);
          u.caster.position.set(p.x, o[1] + 0.05, p.z);
          u.caster.scale.setScalar((0.45 + 0.55 * sitIn) * (1 - coilU * 0.08 + 0.04 * Math.sin(k * 4.5 + i)));
          (u.m1.material as THREE.MeshBasicMaterial).opacity = 0.56 * sitIn;
          (u.m2.material as THREE.MeshBasicMaterial).opacity = 0.45 * sitIn;
          u.rift.position.set(rwx, o[1] + 0.78, rwz);
          u.rift.rotation.y = ryaw;
          if (showMonster) this.world.fx.animateDimensionalRiftGroup(u.rift, dt, openFrac, 1);

          turn(a.grp, ryaw, dt * 10);
          if (showMonster && !this.FAR && Math.random() < dt * (coilU > 0.2 ? 3 : 6.5)) {
            const f = Math.random();
            const hx = p.x + Math.sin(ryaw) * 0.24;
            const hz = p.z + Math.cos(ryaw) * 0.24;
            this.world.fx.burst(
              hx + (rwx - hx) * f,
              o[1] + 0.42 + 0.36 * f,
              hz + (rwz - hz) * f,
              0x8b5cf6,
              1,
              0.55,
              0.055
            );
          }
        } else {
          if (rw.enterX == null) {
            rw.enterX = p.x;
            rw.enterZ = p.z;
          }
          if (!rw.enterPopSent) {
            rw.enterPopSent = true;
            if (showMonster) this.cb.pop(p.x, p.z, '🌀 เข้าสู่รอยแยกมิติ');
          }
          const enterFrac = Math.min(1, (rw.t - channelEnd) / Math.max(0.1, rw.du - channelEnd));
          const pose = this.poseRiftEnter(a, dt, enterFrac);
          p.x = rw.enterX + (rwx - rw.enterX) * pose.pathT;
          p.z = (rw.enterZ ?? p.z) + (rwz - (rw.enterZ ?? p.z)) * pose.pathT;
          const liftY = o[1] + pose.liftOff;
          if (this.FAR && lg) {
            lg.position.set(p.x, liftY, p.z);
            lg.scale.setScalar(0.76 * pose.scaleMul);
            lg.visible = showMonster && pose.visible;
          } else {
            a.grp.position.set(p.x, liftY, p.z);
            a.grp.scale.setScalar(0.37 * pose.scaleMul);
            a.grp.visible = showMonster && pose.visible;
            turn(a.grp, ryaw, dt * 14);
          }
          if (enterFrac >= 0.80 && !rw.swallowFx) {
            rw.swallowFx = true;
            if (showMonster && !this.FAR) {
              this.world.fx.wave(rwx, rwz, col, 0.9, o[1] + 0.06);
              this.world.fx.burst(rwx, o[1] + 0.76, rwz, col, 8, 1.2, 0.06);
            }
          }
          const cFade = Math.max(0, 1 - Math.max(0, (enterFrac - 0.32) / 0.52));
          u.caster.scale.setScalar(Math.max(0.05, cFade * 0.96));
          (u.m1.material as THREE.MeshBasicMaterial).opacity = 0.62 * cFade;
          (u.m2.material as THREE.MeshBasicMaterial).opacity = 0.48 * cFade;
          u.rift.position.set(rwx, o[1] + 0.78, rwz);
          u.rift.rotation.y = ryaw;
          if (showMonster) this.world.fx.animateDimensionalRiftGroup(u.rift, dt, 1.0, 1);
        }
        if (!pz) rw.t += dt;
        if (rw.t >= rw.du) {
          a.grp.visible = false;
          if (a.lod) a.lod.visible = false;
          a.grp.scale.setScalar(0.37);
          a.grp.rotation.x = 0;
          a.grp.rotation.z = 0;
          if (a.lod) a.lod.scale.setScalar(0.76);
          if (a.body) {
            a.body.rotation.set(0, 0, 0);
            a.body.position.y = 0;
          }
          a.leg[0].rotation.set(0, 0, 0);
          a.leg[1].rotation.set(0, 0, 0);
          a.arm[0].rotation.set(0, 0, 0);
          a.arm[1].rotation.set(0, 0, 0);
          if (a.forearm?.[0]) a.forearm[0].rotation.set(0, 0, 0);
          if (a.forearm?.[1]) a.forearm[1].rotation.set(0, 0, 0);
          if (a.blob) {
            a.blob.visible = true;
            a.blob.position.y = 0.014;
            a.blob.scale.setScalar(0.84);
          }
          if (showMonster && !this.FAR) {
            this.world.fx.dimensionalRift(rwx, o[1] + 0.78, rwz, ryaw, col, 0.34, 0.94, 1.0);
            this.cb.sfx('warp', rwx, rwz, { vol: 0.8 });
          }
          a.pz = undefined;
          this.spawnSectRiftReturn(v, rw.destSt);
        }
        continue;
      }
      if (v.riftExit && v.hold) {
        const re = v.riftExit;
        if (!pz) re.t += dt;
        const smooth01 = (x: number) => {
          const c = Math.max(0, Math.min(1, x));
          return c * c * (3 - 2 * c);
        };
        const baseY = re.ey ?? 0;
        const u = Math.min(1, re.t / Math.max(0.1, re.du));
        const emergeU = Math.max(0, Math.min(1, (u - 0.18) / 0.44));
        const landU = Math.max(0, Math.min(1, (u - 0.62) / 0.38));
        const pathProgress =
          u < 0.62 ? 0.84 * (1 - Math.pow(1 - emergeU, 1.7)) : 0.84 + 0.16 * smooth01(landU / 0.55);
        const cx = re.sx + (re.ex - re.sx) * pathProgress;
        const cz = re.sz + (re.ez - re.sz) * pathProgress;
        const emergeRelY = u < 0.62 ? 0.24 * Math.pow(1 - emergeU, 1.55) : 0;
        const emergeY = baseY + emergeRelY;
        const scMul = 1;
        const vis = u > 0.19;
        const absorb = u >= 0.62 ? Math.pow(Math.sin(Math.min(1, landU / 0.48) * Math.PI), 0.85) : 0;
        const recover = smooth01((landU - 0.36) / 0.64);
        const stepInU = smooth01(landU / 0.55);
        const inVisibleZone = re.destSt === 'raid' ? this.v === 1 : this.v !== 1;

        v.m.visible = false;
        v.m.position.set(cx, baseY, cz);
        if (a.bar) a.bar.visible = false;
        if (a.sw) a.sw.visible = false;
        if (a.swL) a.swL.visible = false;
        if (a.tur) a.tur.visible = false;
        if (a.carryGrp) a.carryGrp.visible = false;
        this.toolOf(a, '');

        if (u >= 0.62 && !re.landed) {
          re.landed = true;
          if (inVisibleZone && !this.FAR) {
            this.world.fx.jumpWind(cx, baseY + 0.03, cz, 0xdff6ff, 0.56, 'land');
            this.world.fx.burst(cx, baseY + 0.08, cz, re.col, 6, 0.95, 0.055);
          }
          if (inVisibleZone) this.cb.sfx('hit', cx, cz, { vol: 0.42, pitch: 0.68 });
        }

        if (this.FAR) {
          a.grp.visible = false;
          const lg = this.lodOf(a, d.ln < 0 ? 0xf4e8d0 : LN[d.ln].c);
          lg.visible = vis && inVisibleZone;
          lg.position.set(cx, emergeY, cz);
          lg.scale.setScalar(0.76 * scMul);
        } else {
          if (a.lod) a.lod.visible = false;
          a.grp.visible = vis && inVisibleZone;
          a.grp.position.set(cx, emergeY, cz);
          a.grp.rotation.set(0, re.yaw, 0);
          a.grp.scale.setScalar(0.37 * scMul);

          if (u < 0.62) {
            if (a.body) {
              a.body.position.y = lerp(0, -0.02, emergeU);
              a.body.rotation.set(lerp(0.32, 0.22, emergeU), lerp(-0.08, 0.04, emergeU), 0);
            }
            a.leg[0].rotation.x = lerp(-0.56, -0.44, emergeU);
            a.leg[1].rotation.x = lerp(0.46, 0.2, emergeU);
            a.leg[0].rotation.z = -0.06;
            a.leg[1].rotation.z = 0.06;
            a.arm[0].rotation.set(lerp(-0.46, -0.34, emergeU), 0, lerp(-0.18, -0.26, emergeU));
            a.arm[1].rotation.set(lerp(0.34, 0.12, emergeU), 0, lerp(0.18, 0.28, emergeU));
          } else {
            if (a.body) {
              a.body.position.y = -0.115 * absorb;
              a.body.rotation.set(lerp(0.22, 0, recover) + 0.14 * absorb, lerp(0.04, 0, recover), 0);
            }
            a.leg[0].rotation.x = lerp(-0.44, 0, recover) - 0.3 * absorb;
            a.leg[1].rotation.x = lerp(0.2, 0, stepInU) - 0.26 * absorb;
            a.leg[0].rotation.z = lerp(-0.06, -0.03, recover) - 0.04 * absorb;
            a.leg[1].rotation.z = lerp(0.06, 0.03, recover) + 0.04 * absorb;
            a.arm[0].rotation.set(lerp(-0.34, 0, recover) - 0.14 * absorb, 0, lerp(-0.26, 0, recover) - 0.12 * absorb);
            a.arm[1].rotation.set(lerp(0.12, 0, recover) + 0.08 * absorb, 0, lerp(0.28, 0, recover) + 0.12 * absorb);
          }
          if (a.cp) {
            const tgtCp = u < 0.62 ? 0.44 : lerp(0.32, 0.08, recover);
            a.cpk = (a.cpk || 0) + (tgtCp - (a.cpk || 0)) * Math.min(1, dt * 10);
            a.cp.rotation.x = 0.1 + a.cpk;
          }
          if (a.blob) {
            a.blob.visible = vis;
            a.blob.position.y = 0.014 - emergeRelY / 0.37;
            a.blob.scale.setScalar(u < 0.62 ? 0.56 + 0.28 * emergeU : 0.84 + 0.14 * absorb);
          }
        }
        if (inVisibleZone && vis && u < 0.65 && !this.FAR && Math.random() < dt * 5) {
          this.world.fx.burst(cx + rnd(-0.18, 0.18), baseY + 0.34 + emergeRelY, cz + rnd(-0.18, 0.18), re.col, 1, 0.7, 0.055);
        }
        if (re.t >= re.du) {
          a.grp.scale.setScalar(0.37);
          a.grp.position.set(re.ex, baseY, re.ez);
          a.grp.rotation.set(0, re.yaw, 0);
          if (a.lod) a.lod.scale.setScalar(0.76);
          if (a.body) {
            a.body.rotation.set(0, 0, 0);
            a.body.position.y = 0;
          }
          a.leg[0].rotation.set(0, 0, 0);
          a.leg[1].rotation.set(0, 0, 0);
          a.arm[0].rotation.set(0, 0, 0);
          a.arm[1].rotation.set(0, 0, 0);
          if (a.forearm?.[0]) a.forearm[0].rotation.set(0, 0, 0);
          if (a.forearm?.[1]) a.forearm[1].rotation.set(0, 0, 0);
          if (a.blob) {
            a.blob.visible = true;
            a.blob.position.y = 0.014;
            a.blob.scale.setScalar(0.84);
          }
          v.m.position.set(re.ex, baseY, re.ez);
          v.m.rotation.set(0, re.yaw, 0);
          v.tx = re.ex;
          v.tz = re.ez;
          v.riftExit = null;
          if (re.destSt === 'raid') {
            if (!this.st.raid || this.st.rest) {
              const recallSt: 'home' | 'heal' = d.hp < this.maxHpOf(d) * 0.35 ? 'heal' : 'home';
              const retIsl = d.isl >= 0 ? d.isl : re.isl ?? 0;
              v.hold = 1;
              v.m.visible = false;
              d.st = recallSt;
              d.isl = retIsl;
              d.out = 1;
              v.retWarp = { isl: retIsl, t: 0, du: 3.1, destSt: recallSt };
            } else {
              v.hold = 1;
              v.m.visible = false;
              a.ld = 1;
              a.ed = null;
              a.lp = null;
              a.landT = 0.34;
              a.needReady = 1;
              a.readyT = 0;
              a.comboPause = 0;
              a.ch = undefined;
              a.ci = 0;
              a.swt = 0;
              a.cd = 0;
              a.pz = undefined;
              if (inVisibleZone) {
                this.cb.pop(re.ex, re.ez, re.popLabel || '🌀 ถึงเกาะอสูร');
                if (!this.FAR) this.world.fx.burst(re.ex, baseY + 0.35, re.ez, 0xcff2ff, 8, 1.15, 0.065);
              }
            }
          } else {
            const sleepTargetB =
              re.destSt === 'heal' && re.sleepBedB && !re.sleepBedB.dead ? re.sleepBedB : undefined;
            const liveBed = sleepTargetB
              ? this.world.getBuildingBedSpots(sleepTargetB, false, v).find((bs) => bs.idx === (re.sleepBedIdx ?? 0))
              : undefined;
            v.hold = 0;
            v.m.visible = this.v !== 1;
            v.sk = re.destSt === 'heal' ? (liveBed ? '0sleep' : '0sit') : '0';
            v.bl = 0.25;
            v.ps = {
              a0: 0,
              a1: 0,
              az0: 0,
              az1: 0,
              ay0: 0,
              ay1: 0,
              tw: 0,
              ln: 0,
              by: 0,
              rz: 0,
              lz0: 0,
              lz1: 0,
              hop: 0,
              sitL: 0,
              wb: 0,
              sw: 0,
            };
            if (re.destSt === 'heal') {
              if (sleepTargetB && liveBed) {
                this.world.vacateBedSlot(sleepTargetB, liveBed.idx, v);
                const healPos = v.m.position as GhostVector3;
                healPos.ghost = 0;
                healPos.ghostExt = 0;
                healPos.set(liveBed.sleepX, Math.max(0, liveBed.topY - 0.056), liveBed.sleepZ);
                v.m.rotation.set(0, liveBed.bedYaw, 0);
                v.tx = liveBed.sleepX;
                v.tz = liveBed.sleepZ;
                v._arrived = true;
                v.br = {
                  k: 'sleep',
                  x: liveBed.sleepX,
                  z: liveBed.sleepZ,
                  entryX: liveBed.entryX,
                  entryZ: liveBed.entryZ,
                  bedX: liveBed.sleepX,
                  bedZ: liveBed.sleepZ,
                  bedYaw: liveBed.bedYaw,
                  bedY: liveBed.topY,
                  bedB: sleepTargetB,
                  bedIdx: liveBed.idx,
                  entered: true,
                  t: 0.01,
                  d: 999,
                  to: 20,
                  hubX: sleepTargetB.x,
                  hubZ: sleepTargetB.z,
                  o: 0,
                };
                d.rt = {
                  ph: 0,
                  t: 0,
                  w: 0,
                  cam: 0,
                  dst: {
                    x: liveBed.sleepX,
                    z: liveBed.sleepZ,
                    k: 'sleep',
                    hubX: sleepTargetB.x,
                    hubZ: sleepTargetB.z,
                    bedB: sleepTargetB,
                    bedIdx: liveBed.idx,
                    entryX: liveBed.entryX,
                    entryZ: liveBed.entryZ,
                    bedX: liveBed.sleepX,
                    bedZ: liveBed.sleepZ,
                    bedYaw: liveBed.bedYaw,
                    bedY: liveBed.topY,
                  },
                };
                this.cb.pop(liveBed.sleepX, liveBed.sleepZ, re.popLabel || '🛌 วาปมานอนเตียงที่พักตัวเอง');
              } else {
                v.br = { k: 'sit', x: re.ex, z: re.ez, t: 0, d: 999, to: 12, hubX: re.healBx, hubZ: re.healBz, o: 0 };
                this.cb.pop(re.ex, re.ez, '🌀 กลับสำนักพักฟื้น');
              }
              const mcArrive = this.world.manualControl;
              if (mcArrive.active && mcArrive.vsIdx != null && this.world.vs[mcArrive.vsIdx] === v) {
                mcArrive.worldY = v.m.position.y;
                mcArrive.lastSafeX = v.m.position.x;
                mcArrive.lastSafeY = v.m.position.y;
                mcArrive.lastSafeZ = v.m.position.z;
                mcArrive.lastSafeSt = 'home';
                mcArrive.lastSafeIsl = -1;
              }
            } else {
              v.postCombatPauseT = 1.75;
              this.cb.pop(re.ex, re.ez, re.popLabel || '🌀 กลับจากรอยแยกมิติ');
            }
            if (inVisibleZone && !this.FAR) {
              this.world.fx.burst(re.ex, baseY + 0.35, re.ez, 0xcff2ff, 8, 1.15, 0.065);
            }
          }
        }
        continue;
      }
      if (v.towerJumpIn && v.hold) {
        const ji = v.towerJumpIn;
        const phase = ji.phase || 'jump';
        const showJump = showArena;
        v.m.visible = false;

        if (phase === 'walk') {
          const wDu = Math.max(0.18, ji.walkDu || 0.42);
          if (!pz) ji.walkT = (ji.walkT || 0) + dt;
          const wt = Math.max(0, Math.min(1, (ji.walkT || 0) / wDu));
          const wsx = ji.walkSx ?? ji.sx;
          const wsz = ji.walkSz ?? ji.sz;
          const walkDist = Math.hypot(ji.sx - wsx, ji.sz - wsz);
          const walkSpd = walkDist / wDu;
          const wx = lerp(wsx, ji.sx, wt);
          const wz = lerp(wsz, ji.sz, wt);
          const wy = this.world.jy(this._wPts.guard.set(wx, 0, wz));
          const wYaw = ji.walkYaw ?? ji.yaw;
          if (!pz) ji.walkPhase = (ji.walkPhase || 0) + dt * (6.2 * Math.max(0.85, walkSpd));
          v.m.position.set(wx, wy, wz);
          if (this.FAR) {
            a.grp.visible = false;
            const lg = this.lodOf(a, d.ln < 0 ? 0xf4e8d0 : LN[d.ln].c);
            lg.visible = showSect || showJump;
            lg.position.set(wx, wy, wz);
            lg.rotation.set(0, wYaw, 0);
            lg.scale.setScalar(0.76);
          } else {
            if (a.lod) a.lod.visible = false;
            a.grp.visible = showSect || showJump;
            a.grp.position.set(wx, wy, wz);
            turn(a.grp, wYaw, dt * 12);
            a.grp.scale.setScalar(0.37);
            this.poseCrossIslandWalk(a, ji, dt, ji.walkPhase || 0, true);
          }
          if (wt >= 1) {
            ji.phase = 'coil';
            ji.coilT = 0;
            ji.t = 0;
          }
          continue;
        }

        if (phase === 'coil') {
          if (!pz) ji.coilT = (ji.coilT || 0) + dt;
          const ct = Math.max(0, Math.min(1, (ji.coilT || 0) / 0.3));
          const cx = ji.sx;
          const cz = ji.sz;
          const cy = ji.sy;
          v.m.position.set(cx, cy, cz);
          const qjCoil = {
            arc: 0,
            env: 0,
            prep: Math.sin(ct * Math.PI * 0.5),
            land: 0,
            ascent: 0,
            floatSway: 0,
          };
          if (this.FAR) {
            a.grp.visible = false;
            const lg = this.lodOf(a, d.ln < 0 ? 0xf4e8d0 : LN[d.ln].c);
            lg.visible = showSect || showJump;
            lg.position.set(cx, cy, cz);
            lg.rotation.set(0, ji.yaw, 0);
            lg.scale.setScalar(0.76);
          } else {
            if (a.lod) a.lod.visible = false;
            a.grp.visible = showSect || showJump;
            a.grp.position.set(cx, cy, cz);
            turn(a.grp, ji.yaw, dt * 14);
            a.grp.scale.setScalar(0.37);
            this.poseCrossIslandJump(a, ji, dt, qjCoil, 0, true, true);
          }
          if ((ji.coilT || 0) >= 0.3) {
            ji.phase = 'jump';
            ji.t = 0;
            ji.windCd = 0.08;
            this.world.qinggongPad?.triggerPulse();
            if (!pz && (showSect || showJump)) {
              this.cb.pop(ji.sx, ji.sz, '💨 วิชาตัวเบา!');
            }
          }
          continue;
        }

        const du = Math.max(0.1, ji.du);
        if (!pz) ji.t += dt;
        const u = Math.max(0, Math.min(1, ji.t / du));
        const qj = evalQinggongJump(u, 1.52);
        const hEase = qj.ascent * qj.ascent * (3 - 2 * qj.ascent);
        const cx = lerp(ji.sx, ji.tx, hEase);
        const cz = lerp(ji.sz, ji.tz, hEase);
        const groundY = lerp(ji.sy, ji.ty, hEase);
        const airH = qj.arc * 3.65;
        const curY = groundY + airH;

        v.m.position.set(cx, curY, cz);

        if (u >= 0.08 && !ji.tookOff) {
          ji.tookOff = true;
          if (!pz && showJump && !this.FAR) {
            this.world.fx.jumpWind(ji.sx, ji.sy + 0.04, ji.sz, 0x9cf0ff, 0.66, 'takeoff');
            this.world.fx.burst(ji.sx, ji.sy + 0.1, ji.sz, 0xcff2ff, 5, 0.9, 0.04);
          }
          if (!pz && showJump) this.cb.sfx('jump', ji.sx, ji.sz, { vol: 0.48, pitch: 0.88 });
        }
        if (u >= 0.9 && !ji.landed) {
          ji.landed = true;
          if (!pz && showJump && !this.FAR) {
            this.world.fx.jumpWind(ji.tx, ji.ty + 0.04, ji.tz, 0xe8f7ff, 0.72, 'land');
            this.world.fx.burst(ji.tx, ji.ty + 0.12, ji.tz, 0x7ce2ff, 7, 1.05, 0.055);
          }
          if (!pz && showJump) this.cb.sfx('hit', ji.tx, ji.tz, { vol: 0.42, pitch: 0.68 });
        }

        if (this.FAR) {
          a.grp.visible = false;
          const lg = this.lodOf(a, d.ln < 0 ? 0xf4e8d0 : LN[d.ln].c);
          lg.visible = showJump;
          lg.position.set(cx, curY, cz);
          lg.rotation.set(0, ji.yaw, 0);
          lg.scale.setScalar(0.76);
        } else {
          if (a.lod) a.lod.visible = false;
          a.grp.visible = showJump;
          a.grp.position.set(cx, curY, cz);
          a.grp.rotation.set(0, ji.yaw, qj.floatSway * 0.095 * qj.env);
          a.grp.scale.setScalar(0.37);
          this.poseCrossIslandJump(a, ji, dt, qj, airH, true, false);
        }

        if (!pz && showJump && !this.FAR && u > 0.12 && u < 0.88) {
          ji.windCd = (ji.windCd || 0) - dt;
          if (ji.windCd <= 0) {
            ji.windCd = 0.24;
            this.world.fx.jumpSideWind(cx, curY + 0.08, cz, ji.tx - ji.sx, ji.tz - ji.sz, 0xdcf6ff, 0.82);
          }
        }

        if (ji.t >= ji.du) {
          a.grp.scale.setScalar(0.37);
          a.grp.position.set(ji.tx, ji.ty, ji.tz);
          a.grp.rotation.set(0, ji.yaw, 0);
          if (a.lod) a.lod.scale.setScalar(0.76);
          if (a.body) {
            a.body.rotation.set(0, 0, 0);
            a.body.position.y = 0;
          }
          a.leg[0].rotation.set(0, 0, 0);
          a.leg[1].rotation.set(0, 0, 0);
          a.arm[0].rotation.set(0, 0, 0);
          a.arm[1].rotation.set(0, 0, 0);
          if (a.forearm?.[0]) a.forearm[0].rotation.set(0, 0, 0);
          if (a.forearm?.[1]) a.forearm[1].rotation.set(0, 0, 0);
          a.pz = undefined;
          v.m.position.set(ji.tx, ji.ty, ji.tz);
          v.m.rotation.y = ji.yaw;
          v.tx = ji.tx;
          v.tz = ji.tz;
          v.towerJumpIn = null;
          v.towerOnSect = false;
          d.st = 'tower';
          const vsIdx = this.world.vs.indexOf(v);
          if (vsIdx >= 0) {
            this.joinTowerArenaDisciple(vsIdx, ji.tx, ji.ty, ji.tz, ji.yaw, ji.slotIdx);
          }
        }
        continue;
      }
      if (v.towerJumpRet && v.hold) {
        const jr = v.towerJumpRet;
        const showJump = showArena;
        v.m.visible = false;
        if (!pz) jr.t += dt;
        const afterDelay = jr.t - jr.delay;

        if (afterDelay < 0) {
          const preX = jr.walkSx ?? jr.sx;
          const preY = jr.walkSy ?? jr.sy;
          const preZ = jr.walkSz ?? jr.sz;
          const preYaw = jr.walkYaw ?? jr.yaw;
          if (this.FAR) {
            a.grp.visible = false;
            const lg = this.lodOf(a, d.ln < 0 ? 0xf4e8d0 : LN[d.ln].c);
            lg.visible = showJump;
            lg.position.set(preX, preY, preZ);
            lg.rotation.set(0, preYaw, 0);
            lg.scale.setScalar(0.76);
          } else {
            if (a.lod) a.lod.visible = false;
            a.grp.visible = showJump;
            a.grp.position.set(preX, preY, preZ);
            a.grp.rotation.set(0, preYaw, 0);
            a.grp.scale.setScalar(0.37);
          }
          continue;
        }

        const phase = jr.phase || 'jump';
        if (phase === 'walk') {
          const wDu = Math.max(0.2, jr.walkDu || 0.5);
          if (!pz) jr.walkT = (jr.walkT || 0) + dt;
          const wt = Math.max(0, Math.min(1, (jr.walkT || 0) / wDu));
          const wsx = jr.walkSx ?? jr.sx;
          const wsz = jr.walkSz ?? jr.sz;
          const walkDist = Math.hypot(jr.sx - wsx, jr.sz - wsz);
          const walkSpd = walkDist / wDu;
          const wx = lerp(wsx, jr.sx, wt);
          const wz = lerp(wsz, jr.sz, wt);
          const wy = jr.sy;
          const wYaw = jr.walkYaw ?? jr.yaw;
          if (!pz) jr.walkPhase = (jr.walkPhase || 0) + dt * (6.2 * Math.max(0.85, walkSpd));
          v.m.position.set(wx, wy, wz);
          if (this.FAR) {
            a.grp.visible = false;
            const lg = this.lodOf(a, d.ln < 0 ? 0xf4e8d0 : LN[d.ln].c);
            lg.visible = showJump;
            lg.position.set(wx, wy, wz);
            lg.rotation.set(0, wYaw, 0);
            lg.scale.setScalar(0.76);
          } else {
            if (a.lod) a.lod.visible = false;
            a.grp.visible = showJump;
            a.grp.position.set(wx, wy, wz);
            a.grp.rotation.x = 0;
            a.grp.rotation.z = 0;
            turn(a.grp, wYaw, dt * 12);
            a.grp.scale.setScalar(0.37);
            this.poseCrossIslandWalk(a, jr, dt, jr.walkPhase || 0, false);
          }
          if (wt >= 1) {
            jr.phase = 'coil';
            jr.coilT = 0;
            jr.t = jr.delay;
          }
          continue;
        }

        if (phase === 'coil') {
          if (!pz) jr.coilT = (jr.coilT || 0) + dt;
          const ct = Math.max(0, Math.min(1, (jr.coilT || 0) / 0.26));
          v.m.position.set(jr.sx, jr.sy, jr.sz);
          const qjCoil = {
            arc: 0,
            env: 0,
            prep: Math.sin(ct * Math.PI * 0.5),
            land: 0,
            ascent: 0,
            floatSway: 0,
          };
          if (this.FAR) {
            a.grp.visible = false;
            const lg = this.lodOf(a, d.ln < 0 ? 0xf4e8d0 : LN[d.ln].c);
            lg.visible = showJump;
            lg.position.set(jr.sx, jr.sy, jr.sz);
            lg.rotation.set(0, jr.yaw, 0);
            lg.scale.setScalar(0.76);
          } else {
            if (a.lod) a.lod.visible = false;
            a.grp.visible = showJump;
            a.grp.position.set(jr.sx, jr.sy, jr.sz);
            a.grp.rotation.x = 0;
            a.grp.rotation.z = 0;
            turn(a.grp, jr.yaw, dt * 14);
            a.grp.scale.setScalar(0.37);
            this.poseCrossIslandJump(a, jr, dt, qjCoil, 0, false, true);
          }
          if ((jr.coilT || 0) >= 0.26) {
            jr.phase = 'jump';
            jr.t = jr.delay;
            jr.windCd = 0.08;
          }
          continue;
        }

        const du = Math.max(0.1, jr.du);
        const u = Math.max(0, Math.min(1, (jr.t - jr.delay) / du));
        const qj = evalQinggongJump(u, 1.52);
        const hEase = qj.ascent * qj.ascent * (3 - 2 * qj.ascent);
        const cx = lerp(jr.sx, jr.ex, hEase);
        const cz = lerp(jr.sz, jr.ez, hEase);
        const groundY = lerp(jr.sy, jr.ey, hEase);
        const airH = qj.arc * (jr.arcH ?? 3.45) + (jr.startAirOffset || 0) * (1 - u);
        const curY = groundY + airH;

        v.m.position.set(cx, curY, cz);

        if (u >= 0.08 && !jr.tookOff) {
          jr.tookOff = true;
          if (!pz && showJump && !this.FAR) {
            this.world.fx.jumpWind(jr.sx, jr.sy + 0.04, jr.sz, 0x9cf0ff, 0.66, 'takeoff');
            this.world.fx.burst(jr.sx, jr.sy + 0.1, jr.sz, 0xcff2ff, 5, 0.9, 0.04);
          }
          if (!pz && showJump) this.cb.sfx('jump', jr.sx, jr.sz, { vol: 0.48, pitch: 0.88 });
        }
        if (u >= 0.9 && !jr.landed) {
          jr.landed = true;
          if (!pz && showJump && !this.FAR) {
            this.world.fx.jumpWind(jr.ex, jr.ey + 0.04, jr.ez, 0xe8f7ff, 0.72, 'land');
            this.world.fx.burst(jr.ex, jr.ey + 0.12, jr.ez, 0x7ce2ff, 7, 1.05, 0.055);
          }
          if (!pz && showJump) this.cb.sfx('hit', jr.ex, jr.ez, { vol: 0.42, pitch: 0.68 });
        }

        if (this.FAR) {
          a.grp.visible = false;
          const lg = this.lodOf(a, d.ln < 0 ? 0xf4e8d0 : LN[d.ln].c);
          lg.visible = showJump;
          lg.position.set(cx, curY, cz);
          lg.rotation.set(0, jr.yaw, 0);
          lg.scale.setScalar(0.76);
        } else {
          if (a.lod) a.lod.visible = false;
          a.grp.visible = showJump;
          a.grp.position.set(cx, curY, cz);
          a.grp.rotation.set(0, jr.yaw, u > 0 ? qj.floatSway * 0.095 * qj.env : 0);
          a.grp.scale.setScalar(0.37);
          this.poseCrossIslandJump(a, jr, dt, qj, airH, false, false);
        }

        if (!pz && showJump && !this.FAR && u > 0.12 && u < 0.88) {
          jr.windCd = (jr.windCd || 0) - dt;
          if (jr.windCd <= 0) {
            jr.windCd = 0.24;
            this.world.fx.jumpSideWind(cx, curY + 0.08, cz, jr.ex - jr.sx, jr.ez - jr.sz, 0xdcf6ff, 0.82);
          }
        }

        if (jr.t >= jr.delay + jr.du) {
          a.grp.scale.setScalar(0.37);
          a.grp.position.set(jr.ex, jr.ey, jr.ez);
          a.grp.rotation.set(0, jr.yaw, 0);
          if (a.lod) a.lod.scale.setScalar(0.76);
          if (a.body) {
            a.body.rotation.set(0, 0, 0);
            a.body.position.y = 0;
          }
          a.leg[0].rotation.set(0, 0, 0);
          a.leg[1].rotation.set(0, 0, 0);
          a.arm[0].rotation.set(0, 0, 0);
          a.arm[1].rotation.set(0, 0, 0);
          if (a.forearm?.[0]) a.forearm[0].rotation.set(0, 0, 0);
          if (a.forearm?.[1]) a.forearm[1].rotation.set(0, 0, 0);
          a.pz = undefined;
          if (a.blob) {
            a.blob.position.y = 0.014;
            a.blob.scale.setScalar(0.84);
          }
          v.m.position.set(jr.ex, jr.ey, jr.ez);
          v.m.rotation.set(0, jr.yaw, 0);
          v.tx = jr.ex;
          v.tz = jr.ez;
          v.towerJumpRet = null;
          v.hold = 0;
          v.m.visible = showSect;
          v.sk = jr.destSt === 'heal' ? '0sit' : '0';
          v.bl = 0.25;
          if (jr.destSt === 'home' && this.towerWantRaid.has(d)) {
            this.towerWantRaid.delete(d);
            v.postCombatPauseT = 0;
            if (this.st.raid && !this.st.rest && this.IS.length > 0 && d.lv >= 5 && d.ln >= 0) {
              d.rt = { ph: 3, t: 0, w: 0, cam: 0 };
            }
          } else if (jr.destSt === 'home') {
            v.postCombatPauseT = 1.75;
          }
          v.ps = {
            a0: 0,
            a1: 0,
            az0: 0,
            az1: 0,
            ay0: 0,
            ay1: 0,
            tw: 0,
            ln: 0,
            by: 0,
            rz: 0,
            lz0: 0,
            lz1: 0,
            hop: 0,
            sitL: 0,
            wb: 0,
            sw: 0,
          };
          if (showJump) {
            this.cb.pop(
              jr.ex,
              jr.ez,
              jr.destSt === 'heal' ? '💨 กลับสำนักพักฟื้น' : '💨 กลับจากเกาะนิรันดร์'
            );
          }
        }
        continue;
      }
      const mhp = this.maxHpOf(d);
      if ((d.st !== 'raid' && !(d.st === 'tower' && !v.towerOnSect)) || !v.hold || (v.drop || 0) > 0) {
        const homeIdx = this.world.vs.indexOf(v);
        const mcSect = this.world.manualControl;
        const manualWakeSect =
          Math.hypot(mcSect.moveX, mcSect.moveZ) > 0.08 ||
          mcSect.dashT > 0 ||
          mcSect.jumpT > 0 ||
          mcSect.reqAtkT > 0 ||
          mcSect.reqSkillT > 0 ||
          mcSect.reqGuardT > 0 ||
          !!mcSect.warpCast;
        const manualSleepBed =
          d.st === 'heal' && (v.br?.k === 'sleep' || !!v.bedExit) && !manualWakeSect;
        const isManualSect = mcSect.active && mcSect.vsIdx === homeIdx && !d.ko && !manualSleepBed;
        if (!isManualSect) {
          this.world.fx.cancelUltimateAura(`u:${homeIdx}`);
          this.world.fx.cancelGuardBarrier(`g:${homeIdx}`);
        }
        a.lp = null;
        a.ed = null;
        a.ld = 0;
        if (a.tur) a.tur.visible = false;
        const u = v.m.userData;
        const pm = v.m.position;
        const renderSectRig = !this.FAR && v.m.visible;
        const hMulSect = stepHulkRigVisual(v, a, dt, 0.37);
        if (this.FAR) {
          a.grp.visible = false;
          const lg = this.lodOf(a, d.ln < 0 ? 0xf4e8d0 : LN[d.ln].c);
          lg.visible = v.m.visible;
          lg.position.copy(pm);
          lg.rotation.y = v.m.rotation.y;
        } else {
          if (a.lod) a.lod.visible = false;
          a.grp.visible = v.m.visible;
          a.grp.position.copy(pm);
          a.grp.rotation.set(0, v.m.rotation.y, 0);
        }
        if (a.bar) a.bar.visible = false;

        if (isManualSect) {
          if (mcSect.warpCast) {
            this.world.fx.cancelUltimateAura(`u:${homeIdx}`);
            this.world.fx.cancelGuardBarrier(`g:${homeIdx}`);
            this.stepManualWarpPose(v, d, a, dt, k, homeIdx, showSect && v.m.visible, mcSect.warpCast);
            continue;
          }
          const sectSkins = this.getSkinState();
          const atkSpdM = getDiscipleAttackSpeed(d);
          const rangeInfoM = getDiscipleAttackRange(d, sectSkins);
          const wProfM = getWeaponCombatProfile(d, sectSkins);
          const defProfM = this.getDiscipleDefenseProfile(d);
          const animGroupM = getWeaponAnimGroup(d);
          const shoulderXM = Math.abs(a.arm[1]?.position.x || 0.26);
          const inAirM = mcSect.jumpY > 0.005 || mcSect.jumpT > 0;
          const sectTargetM = this.resolveManualSectTarget(homeIdx);

          const nearDummy = this.world.bl
            .filter((b) => b.t === 3 && !b.dead)
            .sort((bA, bB) => Math.hypot(bA.x - pm.x, bA.z - pm.z) - Math.hypot(bB.x - pm.x, bB.z - pm.z))[0];
          const dummyDist = nearDummy ? Math.hypot(nearDummy.x - pm.x, nearDummy.z - pm.z) : Infinity;

          const sectAimMax = rangeInfoM.chargedRange + 0.75;
          const resolveSectManualAimYaw = (): number => {
            if (nearDummy && dummyDist <= sectAimMax) {
              return Math.atan2(nearDummy.x - pm.x, nearDummy.z - pm.z);
            }
            if (sectTargetM && sectTargetM.dist <= sectAimMax) {
              return Math.atan2(sectTargetM.x - pm.x, sectTargetM.z - pm.z);
            }
            return v.m.rotation.y;
          };

          if (a.carryGrp) a.carryGrp.visible = false;

          if (!pz) {
            const sectInHitstop = mcSect.hitstopT > 0 && !a.sectWorkActive && (a.swt || 0) > 0;
            const heroCombatDt = sectInHitstop ? 0 : dt;
            a.swt = Math.max(0, (a.swt || 0) - heroCombatDt);
            a.cd = Math.max(0, (a.cd || 0) - heroCombatDt);
            if ((a.swt || 0) <= 0 && !a.chargeSeq && !a.sectWorkActive) {
              mcSect.combatPhase = 'idle';
              mcSect.lateRecoveryCancel = false;
              a.phaseSpec = null;
              a.lungeDone = false;
            }
            if ((a.swt || 0) <= 0 && (a.guardT || 0) <= 0 && !a.chargeSeq) {
              a.sectCombatHoldT = Math.max(0, (a.sectCombatHoldT || 0) - dt);
            }
            if (renderSectRig && mcSect.dashT > 0 && Math.random() < dt * 18) {
              this.world.fx.jumpSideWind(
                pm.x,
                pm.y + 0.08,
                pm.z,
                v.vx || Math.sin(v.m.rotation.y),
                v.vz || Math.cos(v.m.rotation.y),
                0x9ef6ff,
                0.48
              );
            }

            if (a.sectWorkActive && inAirM) {
              this.clearManualSectWork(a);
            }

            if (
              !a.sectWorkActive &&
              !v.carry &&
              mcSect.reqGuardT > 0 &&
              (a.guardT || 0) <= 0 &&
              (a.guardCd || 0) <= 0 &&
              (a.swt || 0) <= 0 &&
              !a.chargeSeq
            ) {
              clearManualBuffer(mcSect);
              this.clearManualSectWork(a);
              a.sectCombatHoldT = 3.0;
              a.guardDur = defProfM.guardDur;
              a.guardT = defProfM.guardDur;
              a.guardCdMax = defProfM.guardCd;
              a.guardCd = defProfM.guardCd;
              a.guardFxCd = 0;
              v.guardDur = defProfM.guardDur;
              v.guardT = defProfM.guardDur;
              v.guardCdMax = defProfM.guardCd;
              v.guardCd = defProfM.guardCd;
              v.atkMove = { name: '🛡️ ตั้งท่าป้องกัน', t: defProfM.guardDur, hv: false };
              if (renderSectRig) {
                const gCol = d.ln === 1 ? 0xffd24c : 0x6ce8ff;
                this.world.fx.guardBarrier(pm.x, pm.y, pm.z, gCol, v.m.rotation.y, defProfM.guardDur, `g:${homeIdx}`);
                this.cb.sfx('guard_cast', pm.x, pm.z, { vol: 0.72, pitch: 1.05 });
                this.cb.pop(pm.x, pm.z, '🛡️ ตั้งท่าป้องกัน!');
              }
            } else if (a.chargeSeq && (a.swt || 0) <= 0) {
              const spec = wProfM.specialAttack;
              const nextIdx = (a.chargeStepIdx ?? 0) + 1;
              if (nextIdx < a.chargeSeq.length) {
                const step = a.chargeSeq[nextIdx] as ChargedComboStep;
                const phaseSpec = resolveAttackPhaseSpec(
                  step.moveId,
                  undefined,
                  true,
                  nextIdx === a.chargeSeq.length - 1,
                  atkSpdM.animScale * step.durMul
                );
                a.chargeStepIdx = nextIdx;
                a.combo = step.moveId;
                a.pendingSkill = null;
                a.pendingCharge = true;
                this.clearManualSectWork(a);
                a.sectCombatHoldT = 3.0;
                a.swD = a.swt = phaseSpec.totalDur;
                a.cd = phaseSpec.totalDur;
                a.phaseSpec = phaseSpec;
                a.lungeDone = false;
                a.drawn = 0;
                mcSect.combatPhase = 'startup';
                mcSect.lateRecoveryCancel = false;
                v.atkMove = {
                  name: `${spec.icon} [${nextIdx + 1}/${a.chargeSeq.length}] ${spec.name}`,
                  t: Math.max(a.swt + 0.25, 0.75),
                  hv: true,
                  isCharged: true,
                };
              } else {
                a.chargeSeq = null;
                a.chargeStepIdx = 0;
                a.pendingCharge = false;
                mcSect.combatPhase = 'idle';
                mcSect.lateRecoveryCancel = false;
                a.phaseSpec = null;
              }
            } else if (!a.sectWorkActive && !v.carry && mcSect.reqSkillT > 0 && (a.swt || 0) <= 0 && !a.chargeSeq) {
              const skillSlotIdx = mcSect.reqSkillIdx;
              clearManualBuffer(mcSect);
              const kit = d.ln >= 0 ? LINEAGE_KITS[d.ln] : null;
              const sk = kit?.actives[skillSlotIdx];
              const cds = (v.skCds ||= [0, 0, 0]);
              if (sk && d.ln >= 0 && d.lv >= sk.unlockLv && (cds[skillSlotIdx] || 0) <= 0) {
                cds[skillSlotIdx] = sk.cd * Math.max(0.52, Math.min(1.25, atkSpdM.skillCdScale));
                const phaseSpec = resolveAttackPhaseSpec(
                  sk.moveId,
                  sk.slot,
                  false,
                  sk.slot === 'ult',
                  atkSpdM.animScale * this.skillDurationMul(d.ln, sk)
                );
                a.combo = sk.moveId;
                a.pendingSkill = sk;
                a.pendingCharge = false;
                this.clearManualSectWork(a);
                a.sectCombatHoldT = 3.0;
                a.swD = a.swt = phaseSpec.totalDur;
                a.cd = phaseSpec.totalDur;
                a.phaseSpec = phaseSpec;
                a.lungeDone = false;
                a.drawn = 0;
                mcSect.combatPhase = 'startup';
                mcSect.lateRecoveryCancel = false;
                mcSect.aimYaw = resolveSectManualAimYaw();
                v.atkMove = {
                  name: sk.name,
                  t: Math.max(a.swt + 0.25, 0.8),
                  hv: sk.slot === 'ult',
                  skillSlot: sk.slot,
                };
                const auraCol = a.wFxColor ?? getWeaponFxColor(d) ?? (d.ln >= 0 ? LN[d.ln].c : 0xffe07a);
                if (renderSectRig) {
                  this.world.fx.flash(pm.x, pm.y + 0.52, pm.z, auraCol, sk.slot === 'ult' ? 0.85 : 0.48, 0.18);
                  this.cb.sfx(this.getLineageSkillSfx(d.ln), pm.x, pm.z, { vol: 0.78, pitch: sk.slot === 'ult' ? 0.92 : 1.08 });
                  if (sk.slot === 'ult') {
                    this.world.fx.ultimateAura(
                      pm.x,
                      pm.y,
                      pm.z,
                      auraCol,
                      'ult',
                      mcSect.aimYaw,
                      Math.max(0.9, a.swt + 0.3),
                      `u:${homeIdx}`
                    );
                    this.cb.sfx('charge_ready', pm.x, pm.z, { vol: 0.72, pitch: 1.08 });
                  }
                }
              }
            } else if (
              !a.sectWorkActive &&
              !inAirM &&
              v.carry &&
              sectTargetM?.kind === 'deliver' &&
              sectTargetM.dist <= (sectTargetM.deliverIsDepot ? 1.28 : 1.02)
            ) {
              a.swt = 0;
              a.cd = 0;
              a.pendingSkill = null;
              a.pendingCharge = false;
              a.chargeSeq = null;
              a.sectCombatHoldT = 0;
              a.sectWorkActive = true;
              a.sectWorkKind = 'deliver';
              a.sectWorkTool = '';
              a.sectWorkNodeType = sectTargetM.nodeType;
              a.sectWorkTargetKey = sectTargetM.targetKey;
              a.sectWorkLabel = sectTargetM.actionLabel;
              a.sectWorkColor = sectTargetM.color;
              a.sectWorkPct = 0;
              a.sectWorkRemSec = 0.65;
              a.sectWorkCur = 0;
              a.sectWorkMax = 0.65;
              a.sectWorkPhase = 0;
              a.sectWorkBeatN = 0;
              a.sectDropDone = false;
              mcSect.workActive = true;
              mcSect.sectSwingT = 0.2;
              mcSect.aimYaw = Math.atan2(sectTargetM.x - pm.x, sectTargetM.z - pm.z);
              v.atkMove = {
                name: `${sectTargetM.icon} ${sectTargetM.actionLabel}`,
                t: 0.45,
                hv: false,
              };
            } else if (mcSect.reqAtkT > 0 && !a.chargeSeq) {
              const canWorkNow =
                !inAirM &&
                !!sectTargetM &&
                sectTargetM.inRange &&
                sectTargetM.kind !== 'dummy';

              if (canWorkNow && sectTargetM) {
                mcSect.reqAtkT = 0;
                if (a.sectWorkActive && a.sectWorkTargetKey === sectTargetM.targetKey) {
                  // Small active-tap effort bonus without restarting the work timer
                  if (sectTargetM.kind === 'node' && sectTargetM.node) {
                    sectTargetM.node.workW = (sectTargetM.node.workW || 0) + 0.14 * this.world.getUnitGatherSpd(v);
                  } else if (sectTargetM.kind === 'farm' && sectTargetM.farm?.node) {
                    sectTargetM.farm.node.workW = (sectTargetM.farm.node.workW || 0) + 0.14 * this.world.getUnitGatherSpd(v);
                  } else if (sectTargetM.kind === 'job' && sectTargetM.job) {
                    sectTargetM.job.savedW = (sectTargetM.job.savedW || 0) + 0.16 * this.world.getUnitBuildSpd(v);
                  } else if (sectTargetM.kind === 'tend' && sectTargetM.farm) {
                    sectTargetM.farm.tendW = (sectTargetM.farm.tendW || 0) + 0.18 * this.world.getUnitGatherSpd(v);
                  }
                } else {
                  a.swt = 0;
                  a.cd = 0;
                  a.pendingSkill = null;
                  a.pendingCharge = false;
                  a.chargeSeq = null;
                  a.sectCombatHoldT = 0;
                  a.sectWorkActive = true;
                  a.sectWorkKind = sectTargetM.kind as 'job' | 'farm' | 'node' | 'tend' | 'proc' | 'deliver';
                  a.sectWorkTool = sectTargetM.tool;
                  a.sectWorkNodeType = sectTargetM.nodeType;
                  a.sectWorkTargetKey = sectTargetM.targetKey;
                  a.sectWorkLabel = sectTargetM.actionLabel;
                  a.sectWorkColor = sectTargetM.color;
                  a.sectWorkPct = sectTargetM.pct;
                  a.sectWorkRemSec = sectTargetM.remSec;
                  a.sectWorkCur = sectTargetM.cur;
                  a.sectWorkMax = sectTargetM.max;
                  a.sectWorkPhase = 0;
                  a.sectWorkBeatN = 0;
                  a.sectWorkShiftW = 0;
                  a.sectDropDone = false;
                  mcSect.workActive = true;
                  mcSect.sectSwingT = 0.2;
                  mcSect.aimYaw = Math.atan2(sectTargetM.x - pm.x, sectTargetM.z - pm.z);
                  v.atkMove = {
                    name: `${sectTargetM.icon} ${sectTargetM.actionLabel}`,
                    t: 0.35,
                    hv: false,
                  };
                }
              } else if (v.carry || a.sectWorkActive) {
                // While carrying cargo or mid-work, never draw combat weapons
                mcSect.reqAtkT = 0;
              } else if ((a.swt || 0) <= 0 && (a.cd || 0) <= 0) {
                clearManualBuffer(mcSect);
                this.clearManualSectWork(a);
                a.sectCombatHoldT = 3.0;
                if ((a.chg || 0) >= atkSpdM.chargeStacks) {
                  a.chg = 0;
                  mcSect.aimYaw = resolveSectManualAimYaw();
                  const spec = wProfM.specialAttack;
                  const chain = pickChargedComboChain(spec.choreo);
                  const first = chain[0];
                  const phaseSpec = resolveAttackPhaseSpec(
                    first.moveId,
                    undefined,
                    true,
                    chain.length <= 1,
                    atkSpdM.animScale * first.durMul
                  );
                  a.chargeSeq = chain;
                  a.chargeStepIdx = 0;
                  a.combo = first.moveId;
                  a.pendingSkill = null;
                  a.pendingCharge = true;
                  a.swD = a.swt = phaseSpec.totalDur;
                  a.cd = phaseSpec.totalDur;
                  a.phaseSpec = phaseSpec;
                  a.lungeDone = false;
                  a.drawn = 0;
                  mcSect.combatPhase = 'startup';
                  mcSect.lateRecoveryCancel = false;
                  v.atkMove = {
                    name: `${spec.icon} [1/${chain.length}] ${spec.name}`,
                    t: Math.max(a.swt + 0.25, 0.8),
                    hv: true,
                    isCharged: true,
                  };
                  if (renderSectRig) {
                    const auraCol = a.wFxColor ?? getWeaponFxColor(d) ?? (d.ln >= 0 ? LN[d.ln].c : 0xffd24c);
                    this.world.fx.ultimateAura(pm.x, pm.y, pm.z, auraCol, 'charge', mcSect.aimYaw, 1.05, `u:${homeIdx}`);
                    this.world.fx.flash(pm.x, pm.y + 0.56, pm.z, auraCol, 0.75, 0.22);
                    this.cb.sfx('charge_ready', pm.x, pm.z, { vol: 0.8, pitch: 1.06 });
                    this.cb.pop(pm.x, pm.z, `⚡ คอมโบชาร์จ! ${spec.name}`);
                  }
                } else {
                  mcSect.aimYaw = resolveSectManualAimYaw();
                  if (!a.ch || (a.ci || 0) >= a.ch.length) {
                    a.ch = pickWeaponCombo(d);
                    a.ci = 0;
                  }
                  const id = a.ch[a.ci!++];
                  const isFinisherM = a.ci! >= a.ch.length;
                  const phaseSpec = resolveAttackPhaseSpec(
                    id,
                    undefined,
                    false,
                    isFinisherM,
                    atkSpdM.animScale * 0.92
                  );
                  a.combo = id;
                  a.pendingSkill = null;
                  a.pendingCharge = false;
                  a.swD = a.swt = phaseSpec.totalDur;
                  a.cd = phaseSpec.totalDur;
                  a.phaseSpec = phaseSpec;
                  a.lungeDone = false;
                  a.drawn = 0;
                  mcSect.combatPhase = 'startup';
                  mcSect.lateRecoveryCancel = false;
                  v.atkMove = {
                    name: wProfM.moves[id] || (LN_MOVES[d.ln] || LN_MOVES[-1])[id] || 'โจมตี',
                    t: Math.max(a.swt + 0.2, 0.65),
                    hv: id === 2 || id === 4 || id === 5 || isFinisherM,
                  };
                }
              }
            }

            // Continuous timed manual sect work loop
            if (a.sectWorkActive) {
              const wt = sectTargetM;
              const stillValid =
                !!wt &&
                wt.kind !== 'dummy' &&
                (wt.kind === 'deliver' || wt.dist <= wt.reach + 0.22) &&
                wt.targetKey === a.sectWorkTargetKey;
              if (!stillValid || !wt) {
                this.clearManualSectWork(a);
              } else {
                mcSect.workActive = true;
                mcSect.sectSwingT = 0.22;
                mcSect.aimYaw = Math.atan2(wt.x - pm.x, wt.z - pm.z);
                a.sectWorkKind = wt.kind as 'job' | 'farm' | 'node' | 'tend' | 'proc' | 'deliver';
                a.sectWorkTool = wt.tool;
                a.sectWorkNodeType = wt.nodeType;
                a.sectWorkLabel = wt.actionLabel;
                a.sectWorkColor = wt.color;

                const swingRate =
                  wt.kind === 'job' || wt.kind === 'proc'
                    ? 0.96
                    : wt.kind === 'tend'
                    ? 0.92
                    : wt.kind === 'farm'
                    ? 1.0
                    : wt.nodeType === 4
                    ? 0.8
                    : wt.nodeType === 3
                    ? 0.84
                    : wt.nodeType === 0
                    ? 0.96
                    : 0.88;
                a.sectWorkPhase = (a.sectWorkPhase || 0) + dt * swingRate;
                const hitOffset =
                  wt.kind === 'job' || wt.kind === 'proc'
                    ? 0.28
                    : wt.kind === 'tend'
                    ? 0.28
                    : wt.kind === 'farm'
                    ? 0.36
                    : wt.nodeType === 4
                    ? 0.52
                    : wt.nodeType === 3
                    ? 0.62
                    : 0.28;
                const beatN = Math.floor(a.sectWorkPhase + hitOffset);
                const triggeredBeat = beatN > (a.sectWorkBeatN || 0);
                if (triggeredBeat) a.sectWorkBeatN = beatN;

                if (wt.kind === 'deliver') {
                  const DROP_DUR = 0.65;
                  a.sectWorkPhase = (a.sectWorkPhase || 0) + dt / DROP_DUR;
                  const dropU = Math.max(0, Math.min(1, a.sectWorkPhase));
                  const pctNow = Math.round(dropU * 100);
                  const remNow = Math.max(0, (1 - dropU) * DROP_DUR);
                  a.sectWorkCur = pctNow;
                  a.sectWorkMax = 100;
                  a.sectWorkPct = pctNow;
                  a.sectWorkRemSec = remNow;
                  v.atkMove = { name: `${wt.icon} ${wt.actionLabel} ${pctNow}%`, t: 0.25, hv: false };
                  const ssDrop = (x: number) => {
                    const c = Math.max(0, Math.min(1, x));
                    return c * c * (3 - 2 * c);
                  };
                  if (dropU < 0.54) {
                    const placeF = ssDrop(dropU / 0.5);
                    if (v.carry?.m) {
                      v.carry.m.position.set(0, lerp(0.36, 0.24, placeF), lerp(0.19, 0.275, placeF));
                      v.carry.m.rotation.x = lerp(0, 0.18, placeF);
                      const nestScale = dropU > 0.4 ? lerp(1, 0.86, ssDrop((dropU - 0.4) / 0.14)) : 1;
                      v.carry.m.scale.setScalar(nestScale);
                    }
                  } else if (!a.sectDropDone) {
                    a.sectDropDone = true;
                    const c = v.carry;
                    if (c) {
                      const qty = c.t === 2 ? (c.q || 1) : (c.y || 1);
                      const maxCap = this.world.capR || 100;
                      if (c.t === 2) this.world.food = Math.min(maxCap, this.world.food + qty);
                      else if (c.t === 1) this.world.stone = Math.min(maxCap, this.world.stone + qty);
                      else if (c.t === 3) this.world.dirt = Math.min(maxCap, this.world.dirt + qty);
                      else if (c.t === 4) this.world.water = Math.min(maxCap, this.world.water + qty);
                      else this.world.wood = Math.min(maxCap, this.world.wood + qty);
                      const resIcon =
                        c.t === 2 ? '🌾' : c.t === 1 ? '🪨' : c.t === 3 ? '🟫' : c.t === 4 ? '💧' : '🪵';
                      this.world.cb.onDiscipleChore?.(v, 'deliver', qty, c.t);
                      this.grantDiscipleExp(v, 1);
                      if (c.m && u.b) u.b.remove(c.m);
                      v.carry = null;
                      const fxX = lerp(wt.x, pm.x, 0.36);
                      const fxZ = lerp(wt.z, pm.z, 0.36);
                      if (!wt.deliverIsDepot) {
                        this.world.groundPile(c.t, wt.x, wt.z);
                      }
                      if (renderSectRig) {
                        this.world.fx.burst(fxX, 0.36, fxZ, 0xffe08a, 7, 1.15, 0.065);
                        this.cb.sfx('dig', fxX, fxZ, { vol: 0.42, pitch: 1.15 });
                        this.cb.pop(wt.x, wt.z, `${wt.icon} +${qty} ${resIcon}`);
                      }
                    }
                  }
                  if (dropU >= 1) {
                    this.clearManualSectWork(a);
                  }
                } else if (wt.kind === 'job' && wt.job) {
                  const hitJob = wt.job;
                  const htTotal = hitJob.ht || 6;
                  const buildRate =
                    0.68 * (1 + (this.st.rest ? 0.5 : 0) + this.crf()) * this.world.getUnitBuildSpd(v);
                  hitJob.savedW = (hitJob.savedW || 0) + dt * buildRate;
                  const jobBuilders = this.world.vs.filter((uB) => uB.job === hitJob);
                  for (const bWorker of jobBuilders) {
                    bWorker.w = hitJob.savedW;
                    if (bWorker.sc?.userData?.p) {
                      const qBar = bWorker.sc.userData.p as { scale: { y: number }; position: { y: number } };
                      const hProg = Math.min(1, hitJob.savedW / htTotal);
                      qBar.scale.y = Math.max(0.01, hProg * 0.7);
                      qBar.position.y = hProg * 0.35;
                    }
                  }
                  if (triggeredBeat) {
                    const hx = lerp(pm.x, hitJob.x, 0.45);
                    const hz = lerp(pm.z, hitJob.z, 0.45);
                    const hy = 0.22 + Math.min(1, hitJob.savedW / htTotal) * 0.42;
                    if (renderSectRig) {
                      this.world.fx.buildHammerFx(hx, hy, hz);
                      this.cb.sfx('build_tick', hx, hz, { vol: 0.58, pitch: 0.94 });
                      this.cb.onShake(0.016);
                    }
                    this.world.cb.onDiscipleChore?.(v, 'buildTick', 1);
                  }
                  const pctNow = Math.max(0, Math.min(100, Math.round((hitJob.savedW / htTotal) * 100)));
                  const remNow = Math.max(0, (htTotal - hitJob.savedW) / Math.max(0.1, buildRate));
                  a.sectWorkCur = hitJob.savedW;
                  a.sectWorkMax = htTotal;
                  a.sectWorkPct = pctNow;
                  a.sectWorkRemSec = remNow;
                  v.atkMove = { name: `${wt.icon} ${wt.actionLabel} ${pctNow}%`, t: 0.25, hv: false };
                  if (hitJob.savedW >= htTotal) {
                    for (const bWorker of jobBuilders) {
                      if (bWorker.sc) {
                        if (bWorker.sc.parent) {
                          this.world.scene.remove(bWorker.sc);
                          this.world.fx.disposeObjectTree(bWorker.sc);
                        }
                        bWorker.sc = null;
                      }
                      bWorker.job = null;
                      bWorker.w = 0;
                      bWorker.n = 0;
                      bWorker.rest = 0;
                      this.world.cb.onDiscipleChore?.(bWorker, 'build', 1);
                    }
                    this.world.cb.onDiscipleChore?.(v, 'build', 1);
                    hitJob.fn();
                    if (renderSectRig) {
                      this.world.fx.buildCompleteFx(hitJob.x, hitJob.z);
                      this.cb.pop(hitJob.x, hitJob.z, '🔨 สร้างสำเร็จ!');
                    }
                    this.world.job = null;
                    this.world.pt = Math.min(this.world.pt, 1.0);
                    this.world.cb.onBuildComplete?.(hitJob.t);
                    this.grantDiscipleExp(v, 2);
                    this.clearManualSectWork(a);
                  }
                } else if (wt.kind === 'farm' && wt.farm && wt.farm.node) {
                  const hitFarm = wt.farm;
                  const fn = wt.farm.node;
                  const workMax = 2.0;
                  const gatherRate = 0.72 * this.world.getUnitGatherSpd(v);
                  fn.workMax = workMax;
                  fn.workW = (fn.workW || 0) + dt * gatherRate;
                  if (triggeredBeat) {
                    hitFarm.hit = 0.22;
                    const bx = lerp(hitFarm.x, pm.x, 0.3);
                    const bz = lerp(hitFarm.z, pm.z, 0.3);
                    if (renderSectRig) {
                      this.world.fx.farmTendFx(bx, 0.22, bz, 'harvest', Math.atan2(hitFarm.x - pm.x, hitFarm.z - pm.z));
                      this.cb.sfx('harvest', bx, bz, { vol: 0.54 });
                    }
                  }
                  const pctNow = Math.max(0, Math.min(100, Math.round((fn.workW / workMax) * 100)));
                  const remNow = Math.max(0, (workMax - fn.workW) / Math.max(0.1, gatherRate));
                  a.sectWorkCur = fn.workW;
                  a.sectWorkMax = workMax;
                  a.sectWorkPct = pctNow;
                  a.sectWorkRemSec = remNow;
                  v.atkMove = { name: `${wt.icon} ${wt.actionLabel} ${pctNow}%`, t: 0.25, hv: false };
                  if (fn.workW >= workMax) {
                    fn.hp = 0;
                    fn.workW = 0;
                    fn.m.visible = false;
                    hitFarm.ripe = 0;
                    hitFarm.hit = 0.26;
                    const foodGain = Math.max(2, Math.round(4 * (hitFarm.l || 1)) + this.world.getUnitYieldBonus(v));
                    this.world.attachManualCarry(v, 2, foodGain);
                    if (renderSectRig) {
                      this.cb.pop(hitFarm.x, hitFarm.z, `🌾 แบกผลผลิต x${foodGain} ไปส่งคลัง!`);
                    }
                    this.world.cb.onDiscipleChore?.(v, 'farm', 1, 2);
                    this.clearManualSectWork(a);
                  }
                } else if (wt.kind === 'node' && wt.node) {
                  const hitNode = wt.node;
                  const workMax = this.world.tools ? 2.0 : 3.5;
                  const gatherRate = 0.68 * this.world.getUnitGatherSpd(v);
                  hitNode.workMax = workMax;
                  hitNode.workW = (hitNode.workW || 0) + dt * gatherRate;
                  if (triggeredBeat) {
                    hitNode.hit = 0.26;
                    const bx = lerp(hitNode.x, pm.x, 0.26);
                    const bz = lerp(hitNode.z, pm.z, 0.26);
                    if (renderSectRig) {
                      if (hitNode.t === 4) {
                        this.world.fx.waterScoopFx(hitNode.x, 0.13, hitNode.z);
                        this.cb.sfx('splash', hitNode.x, hitNode.z, { vol: 0.56, pitch: 0.92 });
                      } else if (hitNode.t === 3) {
                        const dLen = Math.hypot(pm.x - hitNode.x, pm.z - hitNode.z) || 1;
                        this.world.fx.earthDigFx(bx, 0.15, bz, (pm.x - hitNode.x) / dLen, (pm.z - hitNode.z) / dLen);
                        this.cb.sfx('dig', bx, bz, { vol: 0.54 });
                      } else if (hitNode.t === 0) {
                        this.world.fx.woodChopFx(bx, 0.34, bz, pm.x, pm.z, hitNode.x, hitNode.z);
                        this.cb.sfx('chop', bx, bz, { vol: 0.56 });
                        this.cb.onShake(0.014);
                      } else {
                        this.world.fx.stoneMineFx(bx, 0.28, bz, pm.x, pm.z);
                        this.cb.sfx('mine', bx, bz, { vol: 0.56 });
                        this.cb.onShake(0.018);
                      }
                    }
                  }
                  const pctNow = Math.max(0, Math.min(100, Math.round((hitNode.workW / workMax) * 100)));
                  const remNow = Math.max(0, (workMax - hitNode.workW) / Math.max(0.1, gatherRate));
                  a.sectWorkCur = hitNode.workW;
                  a.sectWorkMax = workMax;
                  a.sectWorkPct = pctNow;
                  a.sectWorkRemSec = remNow;
                  v.atkMove = { name: `${wt.icon} ${wt.actionLabel} ${pctNow}%`, t: 0.25, hv: false };
                  if (hitNode.workW >= workMax) {
                    hitNode.workW = 0;
                    hitNode.hp = Math.max(0, hitNode.hp - 1);
                    if (hitNode.hp <= 0) {
                      hitNode.re = hitNode.rt = hitNode.t === 0 ? 10 : hitNode.t === 4 ? 11 : 14;
                      const endCol = hitNode.t === 0 ? 0x3fae4a : hitNode.t === 3 ? 0x8a5c34 : hitNode.t === 4 ? 0x4ad2ff : 0x9aa0a6;
                      if (renderSectRig) this.world.fx.burst(hitNode.x, 0.4, hitNode.z, endCol, 14, 1.6, 0.12);
                    }
                    const gain = (this.world.tools ? 3 : 1) + this.world.getUnitYieldBonus(v);
                    const resIcon = hitNode.t === 1 ? '🪨' : hitNode.t === 3 ? '🟫' : hitNode.t === 4 ? '💧' : '🪵';
                    const resName = hitNode.t === 1 ? 'หิน' : hitNode.t === 3 ? 'ดิน' : hitNode.t === 4 ? 'น้ำ' : 'ไม้';
                    this.world.attachManualCarry(v, hitNode.t, gain);
                    if (renderSectRig) {
                      this.cb.pop(hitNode.x, hitNode.z, `${resIcon} แบก${resName} x${gain} ไปส่งคลัง!`);
                    }
                    this.world.cb.onDiscipleChore?.(v, 'gather', 1, hitNode.t);
                    this.clearManualSectWork(a);
                  }
                } else if (wt.kind === 'tend' && wt.farm) {
                  const farmB = wt.farm;
                  const workMax = 3.2;
                  const tendRate = 1.0 * this.world.getUnitGatherSpd(v);
                  farmB.tendW = (farmB.tendW || 0) + dt * tendRate;
                  farmB.ripe = (farmB.ripe || 0) + dt * 1.45;
                  if (triggeredBeat) {
                    const tx = lerp(pm.x, farmB.x, 0.56);
                    const tz = lerp(pm.z, farmB.z, 0.56);
                    if (renderSectRig) {
                      this.world.fx.farmTendFx(tx, 0.16, tz, 'hoe');
                      this.cb.sfx('dig', tx, tz, { vol: 0.46, pitch: 0.94 });
                    }
                  }
                  const pctNow = Math.max(0, Math.min(100, Math.round((farmB.tendW / workMax) * 100)));
                  const remNow = Math.max(0, (workMax - farmB.tendW) / Math.max(0.1, tendRate));
                  a.sectWorkCur = farmB.tendW;
                  a.sectWorkMax = workMax;
                  a.sectWorkPct = pctNow;
                  a.sectWorkRemSec = remNow;
                  v.atkMove = { name: `${wt.icon} ${wt.actionLabel} ${pctNow}%`, t: 0.25, hv: false };
                  if (farmB.node && farmB.node.hp > 0) {
                    farmB.tendW = 0;
                    if (renderSectRig) this.cb.pop(farmB.x, farmB.z, '🌾 แปลงสุกพร้อมเกี่ยว!');
                    this.clearManualSectWork(a);
                  } else if (farmB.tendW >= workMax) {
                    farmB.tendW = 0;
                    if (renderSectRig) this.cb.pop(farmB.x, farmB.z, '🌿 พรวนดินสำเร็จ!');
                    this.world.cb.onDiscipleChore?.(v, 'farm', 1, 2);
                    this.grantDiscipleExp(v, 1);
                    this.clearManualSectWork(a);
                  }
                } else if (wt.kind === 'proc' && wt.warehouse) {
                  const ind = this.ensureIndustryState();
                  const job0 = ind.jobs[0];
                  if (!job0) {
                    this.clearManualSectWork(a);
                  } else {
                    const SHIFT_DUR = 3.0;
                    const procBoost = 0.95 * this.world.getUnitBuildSpd(v);
                    job0.elapsedSec = Math.min(job0.totalSec, job0.elapsedSec + dt * procBoost);
                    a.sectWorkShiftW = (a.sectWorkShiftW || 0) + dt;
                    if (triggeredBeat) {
                      const hx = lerp(pm.x, wt.warehouse.x, 0.48);
                      const hz = lerp(pm.z, wt.warehouse.z, 0.48);
                      if (renderSectRig) {
                        this.world.fx.buildHammerFx(hx, 0.34, hz);
                        this.cb.sfx('build_tick', hx, hz, { vol: 0.46, pitch: 1.05 });
                      }
                    }
                    const pctNow = Math.max(0, Math.min(100, Math.round((a.sectWorkShiftW / SHIFT_DUR) * 100)));
                    const remNow = Math.max(0, SHIFT_DUR - a.sectWorkShiftW);
                    a.sectWorkCur = a.sectWorkShiftW;
                    a.sectWorkMax = SHIFT_DUR;
                    a.sectWorkPct = pctNow;
                    a.sectWorkRemSec = remNow;
                    v.atkMove = { name: `${wt.icon} ${wt.actionLabel} ${pctNow}%`, t: 0.25, hv: false };
                    if (a.sectWorkShiftW >= SHIFT_DUR || job0.elapsedSec >= job0.totalSec) {
                      if (renderSectRig) this.cb.pop(wt.warehouse.x, wt.warehouse.z, '🔨 ช่วยแปรรูปสำเร็จ!');
                      this.grantDiscipleExp(v, 1);
                      this.clearManualSectWork(a);
                    }
                  }
                }
              }
            }

            if ((a.swt || 0) > 0 && !a.sectWorkActive) {
              const pp = 1 - (a.swt || 0) / Math.max(0.08, a.swD || 0.4);
              const activeStep = a.pendingCharge && a.chargeSeq ? (a.chargeSeq[a.chargeStepIdx ?? 0] as ChargedComboStep | undefined) : undefined;
              const activeChoreo = activeStep ? activeStep.choreo : wProfM.specialAttack.choreo;
              const hitAt = a.phaseSpec?.hitAt ?? hitPeakOf(a.combo || 0, animGroupM, d.ln, a.pendingSkill?.slot, !!a.pendingCharge, activeChoreo);
              const activeEndAt = a.phaseSpec?.activeEndAt ?? Math.min(0.9, hitAt + 0.16);
              const phaseNow = evalCombatPhaseFromProgress(pp, hitAt, activeEndAt);
              mcSect.combatPhase = phaseNow;
              mcSect.lateRecoveryCancel =
                phaseNow === 'recovery' &&
                (pp - activeEndAt) / Math.max(0.01, 1 - activeEndAt) >= COMBAT_PHYSICS_CONFIG.LATE_RECOVERY_DASH_CANCEL_FRAC;
              if (phaseNow === 'active' && !a.lungeDone) {
                a.lungeDone = true;
                const yawLunge = mcSect.aimYaw ?? v.m.rotation.y;
                const lungeSpd = (a.phaseSpec?.lungeSpeed ?? 2.35) * (inAirM ? 0.55 : 1);
                v.vx = Math.sin(yawLunge) * lungeSpd;
                v.vz = Math.cos(yawLunge) * lungeSpd;
              }
              if (pp >= hitAt && !a.drawn) {
                a.drawn = 1;
                const isChargeFinisherM = !!(a.pendingCharge && (!a.chargeSeq || (a.chargeStepIdx ?? 0) >= a.chargeSeq.length - 1));
                if (!a.pendingCharge && !a.pendingSkill) {
                  a.chg = Math.min(atkSpdM.chargeStacks, (a.chg || 0) + 1);
                  if (a.chg >= atkSpdM.chargeStacks && renderSectRig) {
                    this.cb.sfx('charge_ready', pm.x, pm.z, { vol: 0.58, pitch: 1.24 });
                    this.cb.pop(pm.x, pm.z, `🔮 สแตกครบ (${a.chg}/${atkSpdM.chargeStacks})`);
                  }
                } else if (a.pendingCharge && !a.chargeSeq) {
                  a.chg = 0;
                  a.pendingCharge = false;
                }
                const yawHit = mcSect.aimYaw ?? v.m.rotation.y;
                const sectStrikeReach =
                  (a.pendingCharge || a.pendingSkill ? rangeInfoM.chargedRange : rangeInfoM.effectiveRange) + 0.35;
                const hitDummy = dummyDist <= sectStrikeReach && nearDummy ? nearDummy : null;
                if (hitDummy?.in?.userData) hitDummy.in.userData.hit = 0.28;
                const sectRingR = a.pendingCharge || a.pendingSkill ? rangeInfoM.chargedRange : rangeInfoM.effectiveRange;
                const sectMissDist = rangeInfoM.isRanged ? 1.5 : Math.max(0.45, sectRingR * 0.62);
                const txHit = hitDummy ? hitDummy.x : pm.x + Math.sin(yawHit) * sectMissDist;
                const tzHit = hitDummy ? hitDummy.z : pm.z + Math.cos(yawHit) * sectMissDist;
                const isSectAirSwing = !hitDummy;
                const col = ti ? TC[ti] : d.ln >= 0 ? LN[d.ln].c : 0xffe07a;
                if (renderSectRig) {
                  if (a.pendingCharge) {
                    this.emitChargedWeaponFx(d, a, pm.x, pm.y, pm.z, txHit, pm.y + 0.08, tzHit, yawHit, { ...wProfM.specialAttack, choreo: activeChoreo }, false, isSectAirSwing);
                    const cIdx = (a.chargeStepIdx ?? 0) + 1;
                    if (cIdx === 1) this.cb.onShake(Math.max(0.06, a.phaseSpec?.shakeAmt ?? 0.06));
                    else if (isChargeFinisherM) this.cb.onShake(0.13);
                  } else {
                    this.emitCombatFx(d, a, pm.x, pm.y, pm.z, txHit, pm.y + 0.08, tzHit, yawHit, a.combo || 0, col, a.pendingSkill, false, isSectAirSwing);
                    if (a.pendingSkill?.slot === 'ult') this.cb.onShake(0.16);
                    else if (a.pendingSkill?.slot === 's2') this.cb.onShake(0.09);
                    else if (a.pendingSkill) this.cb.onShake(0.055);
                    else if (hitDummy || a.combo === 2 || a.combo === 4 || a.combo === 5) {
                      this.cb.onShake(hitDummy ? a.phaseSpec?.shakeAmt ?? 0.045 : 0.024);
                    }
                  }
                }
                if (a.pendingSkill?.transformSec) {
                  v.hulkFormT = Math.max(v.hulkFormT || 0, a.pendingSkill.transformSec);
                  v.hulkScale = a.pendingSkill.transformScale || 1.52;
                  if (renderSectRig) {
                    this.cb.pop(pm.x, pm.z, '💚 แปลงร่างยักษ์มรกต!');
                    this.world.fx.statusProcFx('hulkTransform', pm.x, pm.y + 0.5, pm.z, 1.12);
                    this.cb.sfx('proc_hulk', pm.x, pm.z, { vol: 0.9 });
                  }
                }
                if (hitDummy) {
                  triggerManualHitstop(mcSect, a.phaseSpec?.hitstopFrames ?? COMBAT_PHYSICS_CONFIG.HITSTOP_LIGHT_FRAMES);
                  if (renderSectRig) {
                    const rawDummy = Math.max(8, Math.round(effStats(d)[0] * (a.pendingSkill?.mul || (a.pendingCharge ? 2.2 : 1))));
                    const dummyTxt = a.pendingCharge
                      ? `💥 ${rawDummy.toLocaleString('en')}`
                      : a.pendingSkill
                      ? `⚡ ${rawDummy.toLocaleString('en')}`
                      : `${rawDummy.toLocaleString('en')}`;
                    this.cb.dmg(hitDummy.x, pm.y + 1.05, hitDummy.z, dummyTxt, a.pendingCharge || a.pendingSkill ? 'skill' : 'player');
                  }
                  this.grantDiscipleExp(v, a.pendingCharge || a.pendingSkill ? 2 : 1);
                }
              }
            }
          }

          if (renderSectRig) {
            if ((a.guardT || 0) > 0) {
              this.world.fx.syncGuardBarrier(`g:${homeIdx}`, pm.x, pm.y, pm.z);
            }
            this.world.fx.syncUltimateAura(`u:${homeIdx}`, pm.x, pm.y, pm.z, dt);
          } else {
            this.world.fx.cancelUltimateAura(`u:${homeIdx}`);
            this.world.fx.cancelGuardBarrier(`g:${homeIdx}`);
            continue;
          }

          const isDeliverPose = !!a.sectWorkActive && a.sectWorkKind === 'deliver';
          const isWorkToolActive = !!a.sectWorkActive && !!a.sectWorkKind && !!a.sectWorkTool && !isDeliverPose;
          const isCombatActiveNow =
            !isWorkToolActive && !isDeliverPose && !v.carry && ((a.swt || 0) > 0 || (a.guardT || 0) > 0 || !!a.chargeSeq);
          const showSectWeapon =
            !v.carry &&
            !isDeliverPose &&
            (isCombatActiveNow || (!isWorkToolActive && (a.sectCombatHoldT || 0) > 0));

          if (isCombatActiveNow) {
            this.toolOf(a, '');
            if (a.carryGrp) a.carryGrp.visible = false;
            if (a.sw) a.sw.visible = true;
            if (a.swL) a.swL.visible = true;
            const activeStepM =
              a.pendingCharge && a.chargeSeq
                ? (a.chargeSeq[a.chargeStepIdx ?? 0] as ChargedComboStep | undefined)
                : undefined;
            const sectSurf = this.resolveManualSurfaceAt(pm.x, pm.z);
            const sectAirH = sectSurf && sectSurf.kind !== 'raid_locked' ? Math.max(0, pm.y - sectSurf.y) : null;
            const mSpd = Math.hypot(v.vx || 0, v.vz || 0);
            stepCombatAvatarAnimation({
              rig: a,
              d,
              pzHost: a,
              time: k,
              dt,
              seedIdx: homeIdx,
              posX: pm.x,
              posZ: pm.z,
              baseScale: 0.37,
              hulkMul: hMulSect,
              speed: mSpd,
              moving: !!v._mv,
              walkBlend: (u.rwb as number) || 0,
              walkPhase: (u.rph as number) || 0,
              animGroup: animGroupM,
              weaponStyle: a.wStyle ?? wProfM.style,
              defaultChoreo: wProfM.specialAttack.choreo,
              showWeapon: showSectWeapon,
              airHeight: sectAirH,
              idleMode: 'guard',
              landT: a.landT || 0,
              jumpT: mcSect.jumpT > 0 ? mcSect.jumpT : 0,
              jumpDur: 0.56,
              isManual: true,
              mc: mcSect,
              swt: a.swt || 0,
              swD: a.swD || 0.4,
              moveId: a.combo || 0,
              skillSlot: a.pendingSkill?.slot ?? null,
              isCharged: !!a.pendingCharge,
              poseChoreo: activeStepM?.choreo ?? wProfM.specialAttack.choreo,
              guardT: a.guardT || 0,
              guardDur: a.guardDur || 1.0,
              guardDeflectT: a.guardDeflectT || 0,
              far: false,
            });
            continue;
          }

          if (isWorkToolActive || isDeliverPose) {
            const qM = this._sectWorkPose;
            qM.lx = u.leg ? u.leg[0].rotation.x : 0;
            qM.rx = u.leg ? u.leg[1].rotation.x : 0;
            qM.a0 = -0.25;
            qM.a1 = -0.45;
            qM.wr = 1.35;
            qM.tw = 0;
            qM.ln = 0.14;
            qM.y = 0;
            qM.az0 = -0.14;
            qM.az1 = 0.14;
            qM.ay0 = 0;
            qM.ay1 = 0;
            qM.swy = animGroupM === 'shield' ? -Math.PI * 0.5 : 0;
            qM.swz = 0;
            qM.ea0 = -0.28;
            qM.ea1 = -0.32;
            if (isDeliverPose) {
              const dropU = Math.max(0, Math.min(1, a.sectWorkPhase || 0));
              const ssDrop = (x: number) => {
                const c = Math.max(0, Math.min(1, x));
                return c * c * (3 - 2 * c);
              };
              const carrySpan = (a.sectWorkNodeType ?? 0) === 0 ? 0.175 : 0.15;
              if (dropU < 0.54) {
                const placeF = ssDrop(dropU / 0.5);
                const dropPose = computeTwoHandCarryPose(
                  lerp(0, -0.115, placeF),
                  carrySpan,
                  lerp(0.185, 0.265, placeF)
                );
                qM.a0 = dropPose.a0;
                qM.a1 = dropPose.a1;
                qM.az0 = dropPose.az0;
                qM.az1 = dropPose.az1;
                qM.ay0 = 0;
                qM.ay1 = 0;
                qM.ea0 = 0;
                qM.ea1 = 0;
                qM.ln = lerp(0.18, 0.5, placeF);
                qM.y = lerp(0, -0.042, placeF);
                qM.lx = lerp(0, -0.22, placeF);
                qM.rx = lerp(0, -0.22, placeF);
              } else {
                const relF = ssDrop((dropU - 0.54) / 0.46);
                const endPose = computeTwoHandCarryPose(-0.115, carrySpan, 0.265);
                const openOut = Math.sin(Math.min(1, relF * 1.15) * Math.PI) * 0.16;
                qM.a0 = lerp(endPose.a0, -0.14, relF);
                qM.a1 = lerp(endPose.a1, -0.18, relF);
                qM.az0 = lerp(endPose.az0, -0.08, relF) + openOut;
                qM.az1 = lerp(endPose.az1, 0.08, relF) - openOut;
                qM.ay0 = 0;
                qM.ay1 = 0;
                qM.ea0 = 0;
                qM.ea1 = 0;
                qM.ln = lerp(0.5, 0, relF);
                qM.y = lerp(-0.042, 0, relF);
                qM.lx = lerp(-0.22, 0, relF);
                qM.rx = lerp(-0.22, 0, relF);
              }
            } else {
              const workPhase = (a.sectWorkPhase || 0) % 1;
              this.poseSectManualWork(
                a.sectWorkKind as 'job' | 'farm' | 'node' | 'tend' | 'proc',
                a.sectWorkNodeType ?? 0,
                a.sectWorkTool!,
                workPhase,
                qM,
                shoulderXM
              );
            }
            if (v._mv && u.leg) {
              qM.lx = u.leg[0].rotation.x;
              qM.rx = u.leg[1].rotation.x;
            }
            const R = this._sectPoseArr;
            R[0] = qM.lx;
            R[1] = qM.rx;
            R[2] = qM.a0;
            R[3] = qM.a1;
            R[4] = qM.wr;
            R[5] = qM.tw;
            R[6] = qM.ln;
            R[7] = qM.y;
            R[8] = qM.az0;
            R[9] = qM.az1;
            R[10] = qM.ay0;
            R[11] = qM.ay1;
            R[12] = qM.swy;
            R[13] = qM.swz;
            R[14] = qM.ea0;
            R[15] = qM.ea1;
            const Z = a.pz && a.pz.length === 16 ? a.pz : (a.pz = R.slice());
            const kz = 1 - Math.exp(-26 * dt);
            for (let j = 0; j < 16; j++) Z[j] += (R[j] - Z[j]) * kz;
            applyRigPose(a, Z);
            if (isDeliverPose) {
              if (a.sw) a.sw.visible = false;
              if (a.swL) a.swL.visible = false;
              this.toolOf(a, '');
              this.syncAv2CarryMesh(v, a);
            } else {
              if (a.sw) a.sw.visible = false;
              if (a.swL) a.swL.visible = false;
              if (a.carryGrp) a.carryGrp.visible = false;
              this.toolOf(a, a.sectWorkTool!, qM.wr);
            }
            if (a.cp) {
              const tgtCp = mcSect.gliding
                ? 0.72
                : mcSect.dashT > 0
                ? 0.56
                : mcSect.jumpY > 0.005 || mcSect.jumpT > 0
                ? 0.42
                : 0.16;
              a.cpk = (a.cpk || 0) + (tgtCp - (a.cpk || 0)) * Math.min(1, dt * 8);
              a.cp.rotation.x = 0.1 + a.cpk + Math.sin(k * 5.2 + homeIdx) * 0.03;
            }
            if (a.blob) {
              const sectSurf = this.resolveManualSurfaceAt(pm.x, pm.z);
              if (sectSurf && sectSurf.kind !== 'raid_locked') {
                const sectAirH = Math.max(0, pm.y - sectSurf.y);
                a.blob.visible = true;
                a.blob.position.y = 0.014 - sectAirH / (0.37 * hMulSect);
                a.blob.scale.setScalar(0.84 * Math.max(0.3, 1 - sectAirH * 0.35));
              } else {
                a.blob.visible = false;
              }
            }
            continue;
          }
          a.pz = undefined;
          this.toolOf(a, '');
          if (a.sw) a.sw.visible = showSectWeapon;
          if (a.swL) a.swL.visible = showSectWeapon;
          if (a.body) a.body.rotation.y = 0;
          if (u.leg && u.arm && u.b && a.body) {
            a.leg[0].rotation.x = u.leg[0].rotation.x;
            a.leg[1].rotation.x = u.leg[1].rotation.x;
            a.leg[0].rotation.z = u.leg[0].rotation.z;
            a.leg[1].rotation.z = u.leg[1].rotation.z;
            a.arm[0].rotation.copy(u.arm[0].rotation);
            a.arm[1].rotation.copy(u.arm[1].rotation);
            if (a.forearm?.[0] && u.forearm?.[0]) a.forearm[0].rotation.copy(u.forearm[0].rotation);
            if (a.forearm?.[1] && u.forearm?.[1]) a.forearm[1].rotation.copy(u.forearm[1].rotation);
            a.body.rotation.copy(u.b.rotation);
            a.body.position.y = Math.max(u.b.position.y, computeAvatarMinBodyY(a.body.rotation.x, a.leg[0].rotation.x, a.leg[1].rotation.x, !!a.master));
          }
          this.syncAv2CarryMesh(v, a);
          if (a.sw) {
            if (animGroupM === 'gauntlet') {
              a.sw.rotation.set(0, 0, 0);
            } else {
              const baseSwY = animGroupM === 'shield' ? -Math.PI * 0.5 : 0;
              if (mcSect.dashT > 0 || mcSect.jumpY > 0.005 || mcSect.jumpT > 0) {
                a.sw.rotation.set(v.ps?.toolRoll ?? 1.15, baseSwY, v.ps?.hop ?? 0);
              } else {
                a.sw.rotation.set(1.15, baseSwY, 0);
              }
            }
          }
          if (a.swL) a.swL.rotation.set(0, 0, 0);
          if (a.cp) {
            const tgtCp = mcSect.gliding
              ? 0.72 + Math.sin(k * 6.2 + homeIdx) * 0.08
              : mcSect.dashT > 0
              ? 0.56
              : mcSect.jumpY > 0.005 || mcSect.jumpT > 0
              ? 0.42
              : v._mv
              ? 0.28
              : 0.06;
            a.cpk = (a.cpk || 0) + (tgtCp - (a.cpk || 0)) * Math.min(1, dt * 8);
            a.cp.rotation.x = 0.1 + a.cpk + Math.sin(k * (mcSect.gliding ? 6.2 : v._mv ? 5.2 : 1.6) + homeIdx) * (mcSect.gliding ? 0.05 : v._mv ? 0.04 : 0.015);
          }
          if (a.blob) {
            const sectSurf = this.resolveManualSurfaceAt(pm.x, pm.z);
            if (sectSurf && sectSurf.kind !== 'raid_locked') {
              const sectAirH = Math.max(0, pm.y - sectSurf.y);
              a.blob.visible = true;
              a.blob.position.y = 0.014 - sectAirH / (0.37 * hMulSect);
              a.blob.scale.setScalar(0.84 * Math.max(0.3, 1 - sectAirH * 0.35));
            } else {
              a.blob.visible = false;
            }
          }
          continue;
        }

        const tr = v.tr;
        if (tr && tr.t > 0 && !v._mv && !pz) {
          this.toolOf(a, '');
          if (a.carryGrp) a.carryGrp.visible = false;
          if (a.sw) a.sw.visible = true;
          if (a.swL) a.swL.visible = true;
          tr.swt = Math.max(0, tr.swt - dt);
          const prevTrJump = tr.jumpT || 0;
          tr.jumpT = Math.max(0, prevTrJump - dt);
          if (prevTrJump > 0 && tr.jumpT <= 0) {
            tr.landT = 0.22;
            if (renderSectRig) this.world.fx.jumpWind(a.grp.position.x, pm.y + 0.03, a.grp.position.z, 0xe8f7ff, 0.44, 'land');
          }
          tr.landT = Math.max(0, (tr.landT || 0) - dt);
          tr.hopCd = (tr.hopCd ?? rnd(4.5, 7.5)) - dt;
          const trTargetYaw = Math.atan2(tr.b.x - pm.x, tr.b.z - pm.z);
          let trYawDiff = trTargetYaw - v.m.rotation.y;
          while (trYawDiff > Math.PI) trYawDiff -= Math.PI * 2;
          while (trYawDiff < -Math.PI) trYawDiff += Math.PI * 2;
          const trFacingTarget = Math.abs(trYawDiff) <= 0.28;
          const getTrMotionScale = (atkSpd: ReturnType<typeof getDiscipleAttackSpeed>) =>
            Math.max(0.68, Math.min(0.95, 0.72 + (atkSpd.animScale - 0.72) * 0.3));
          const getTrChargeDur = (dCur: DiscipleData) =>
            Math.max(1.05, Math.min(1.5, this.getChargeHoldDuration(dCur) * 0.78));
          let trChannelP: number | null = null;
          let trHitFx: {
            charged: boolean;
            sk: LineageSkillDef | null | undefined;
            cb: number;
            col: number;
            bx: number;
            bz: number;
            aimYaw: number;
            spec: WeaponSpecialAttack;
          } | null = null;
          if ((tr.readyT || 0) > 0) {
            tr.readyT = Math.max(0, (tr.readyT || 0) - dt);
          } else if (tr.chargeSeq && tr.swt <= 0) {
            const atkSpdTr = getDiscipleAttackSpeed(d);
            const trMotionScale = getTrMotionScale(atkSpdTr);
            const wProfTr = getWeaponCombatProfile(d);
            const spec = wProfTr.specialAttack;
            const nextIdx = (tr.chargeStepIdx ?? 0) + 1;
            if (nextIdx < tr.chargeSeq.length) {
              const step = tr.chargeSeq[nextIdx] as ChargedComboStep;
              const M = MV[step.moveId];
              tr.chargeStepIdx = nextIdx;
              tr.cb = step.moveId;
              tr.pendingSkill = null;
              tr.pendingCharge = true;
              tr.swD = tr.swt = M.d * trMotionScale * step.durMul;
              tr.cd = tr.swt;
              tr.comboPause = 0;
              tr.dr = 0;
              if ((tr.jumpT || 0) <= 0.05 && step.hop) {
                tr.jumpDur = Math.max(0.52, Math.min(0.68, tr.swD * 1.08));
                tr.jumpT = tr.jumpDur;
                tr.jumpH = nextIdx === tr.chargeSeq.length - 1 ? 0.38 : 0.28;
                tr.hopCd = rnd(6.5, 10.5);
                if (renderSectRig) {
                  this.world.fx.jumpWind(a.grp.position.x, pm.y + 0.04, a.grp.position.z, 0xe4f7ff, 0.42, 'takeoff');
                  this.cb.sfx('jump', a.grp.position.x, a.grp.position.z, { vol: 0.32 });
                }
              }
              const tag = nextIdx === tr.chargeSeq.length - 1 ? `${nextIdx + 1}/${tr.chargeSeq.length} ปิดฉาก` : `${nextIdx + 1}/${tr.chargeSeq.length}`;
              v.atkMove = {
                name: `${spec.icon} [${tag}] ${spec.name}`,
                t: Math.max(tr.swD + 0.32, 0.85),
                hv: true,
                isCharged: true,
              };
            } else {
              tr.chargeSeq = null;
              tr.chargeStepIdx = 0;
              tr.pendingCharge = false;
              tr.comboPause = rnd(1.15, 1.55) * atkSpdTr.intervalScale;
            }
          } else if (tr.chargeHold && tr.swt <= 0) {
            tr.comboPause = 0;
            tr.cd = 0;
            const atkSpdTr = getDiscipleAttackSpeed(d);
            const trMotionScale = getTrMotionScale(atkSpdTr);
            const wProfTr = getWeaponCombatProfile(d);
            const spec = wProfTr.specialAttack;
            const dur = tr.chargeDur || getTrChargeDur(d);
            tr.chargeDur = dur;
            tr.chargeT = Math.min(dur, (tr.chargeT || 0) + dt);
            const pChg = Math.max(0, Math.min(1, tr.chargeT / Math.max(0.1, dur)));
            tr.chargeFxCd = (tr.chargeFxCd || 0) - dt;
            if (tr.chargeFxCd <= 0) {
              tr.chargeFxCd = pChg >= 0.72 ? 0.28 : 0.4;
              trChannelP = pChg;
            }
            v.atkMove = {
              name: `${spec.icon} ${spec.name}`,
              t: 0.35,
              hv: false,
              isCharging: true,
            };
            if (tr.chargeT >= dur && trFacingTarget) {
              tr.chargeHold = false;
              tr.chargeT = 0;
              tr.chargeDur = 0;
              tr.chargeFxCd = 0;
              tr.chg = 0;
              const chain = pickChargedComboChain(spec.choreo);
              const first = chain[0];
              const M = MV[first.moveId];
              tr.chargeSeq = chain;
              tr.chargeStepIdx = 0;
              tr.cb = first.moveId;
              tr.pendingSkill = null;
              tr.pendingCharge = true;
              tr.swD = tr.swt = M.d * trMotionScale * first.durMul;
              if ((tr.jumpT || 0) <= 0.05 && first.hop) {
                tr.jumpDur = Math.max(0.54, Math.min(0.7, tr.swD * 1.1));
                tr.jumpT = tr.jumpDur;
                tr.jumpH = 0.32;
                tr.hopCd = rnd(6.5, 10.5);
                if (renderSectRig) {
                  this.world.fx.jumpWind(a.grp.position.x, pm.y + 0.04, a.grp.position.z, 0xe4f7ff, 0.42, 'takeoff');
                  this.cb.sfx('jump', a.grp.position.x, a.grp.position.z, { vol: 0.34 });
                }
              }
              tr.cd = tr.swt;
              tr.comboPause = 0;
              tr.dr = 0;
              v.atkMove = {
                name: `${spec.icon} [1/${chain.length}] ${spec.name}`,
                t: Math.max(tr.swD + 0.32, 0.85),
                hv: true,
                isCharged: true,
              };
            }
          } else {
            const atkSpdTrPre = getDiscipleAttackSpeed(d);
            const readyChargePre = (tr.chg || 0) >= atkSpdTrPre.chargeStacks;
            if (readyChargePre && tr.swt <= 0 && !tr.pendingCharge && !tr.chargeSeq && trFacingTarget) {
              const wProfTrPre = getWeaponCombatProfile(d);
              const dur = getTrChargeDur(d);
              tr.chargeHold = true;
              tr.chargeT = 0.001;
              tr.chargeDur = dur;
              tr.chargeFxCd = 0;
              tr.comboPause = 0;
              tr.cd = 0;
              v.atkMove = {
                name: `${wProfTrPre.specialAttack.icon} ${wProfTrPre.specialAttack.name}`,
                t: dur + 0.35,
                hv: false,
                isCharging: true,
              };
            } else if ((tr.comboPause || 0) > 0) {
              tr.comboPause = Math.max(0, (tr.comboPause || 0) - dt);
              if (tr.hopCd <= 0 && (tr.jumpT || 0) <= 0 && (tr.comboPause || 0) >= 0.45) {
                tr.hopCd = rnd(6.8, 11.0);
                tr.jumpDur = 0.56;
                tr.jumpT = 0.56;
                tr.jumpH = 0.26;
                if (renderSectRig) {
                  this.world.fx.jumpWind(a.grp.position.x, pm.y + 0.04, a.grp.position.z, 0xe4f7ff, 0.4, 'takeoff');
                  this.cb.sfx('jump', a.grp.position.x, a.grp.position.z, { vol: 0.32 });
                }
              }
            } else {
              tr.cd -= dt;
              if (tr.cd <= 0 && tr.swt <= 0 && trFacingTarget) {
                const atkSpdTr = atkSpdTrPre;
                const trMotionScale = getTrMotionScale(atkSpdTr);
                const wProfTr = getWeaponCombatProfile(d);
                const sk = this.pickReadySkill((v.skCds ||= [0, 0, 0]), d.lv, d.ln, atkSpdTr.skillCdScale, true, {
                  isTrainingDummy: true,
                });
                if (!tr.ch || tr.ci >= tr.ch.length) {
                  tr.ch = pickWeaponCombo(d);
                  tr.ci = 0;
                }
                const id = sk ? sk.moveId : tr.ch[tr.ci++];
                const M = MV[id];
                const isEnd = tr.ci >= tr.ch.length;
                const spdMulTr = sk
                  ? trMotionScale * Math.min(sk.slot === 'ult' ? 1.58 : 1.18, this.skillDurationMul(d.ln, sk)) * (sk.slot === 'ult' ? 0.92 : 0.82)
                  : trMotionScale * 0.76;
                tr.cb = id;
                tr.pendingSkill = sk;
                tr.pendingCharge = false;
                tr.swD = tr.swt = M.d * spdMulTr;
                if ((tr.jumpT || 0) <= 0.05 && sk?.slot === 'ult') {
                  tr.jumpDur = Math.max(0.58, Math.min(0.86, tr.swD * 1.05));
                  tr.jumpT = tr.jumpDur;
                  tr.jumpH = 0.5;
                  tr.hopCd = rnd(6.5, 10.5);
                  if (renderSectRig) {
                    this.world.fx.jumpWind(a.grp.position.x, pm.y + 0.04, a.grp.position.z, 0xe4f7ff, 0.46, 'takeoff');
                    this.cb.sfx('jump', a.grp.position.x, a.grp.position.z, { vol: 0.36 });
                  }
                }
                if (isEnd || sk) {
                  tr.cd = tr.swt;
                  tr.comboPause = tr.swt + rnd(1.8, 2.5) * atkSpdTr.intervalScale;
                } else {
                  tr.cd = tr.swt + rnd(0.48, 0.76) * atkSpdTr.intervalScale;
                }
                tr.dr = 0;
                if (showSect && !this.FAR && sk?.slot === 'ult') {
                  const auraCol = a.wFxColor ?? getWeaponFxColor(d) ?? (ti ? TC[ti] : d.ln >= 0 ? LN[d.ln].c : 0xffe07a);
                  const auraDur = Math.max(1.28, tr.swt + 0.55);
                  this.world.fx.ultimateAura(
                    a.grp.position.x,
                    pm.y,
                    a.grp.position.z,
                    auraCol,
                    'ult',
                    trTargetYaw,
                    auraDur,
                    `tr:${homeIdx}`
                  );
                  this.cb.sfx('charge_ready', a.grp.position.x, a.grp.position.z, { vol: 0.64, pitch: 1.08 });
                }
                const moveName = sk ? sk.name : wProfTr.moves[id] || (LN_MOVES[d.ln] || LN_MOVES[-1])[id] || 'ร่ายกระบวนท่า';
                v.atkMove = {
                  name: moveName,
                  t: Math.max(tr.swD + 0.28, 0.82),
                  hv: sk ? sk.slot === 'ult' : id === 2 || id === 4 || id === 5,
                  skillSlot: sk?.slot,
                };
              }
            }
          }
          const trQj = (tr.jumpT || 0) > 0 ? evalQinggongJump(1 - (tr.jumpT || 0) / (tr.jumpDur || 0.56), 1.05) : null;
          const trAir = trQj ? trQj.arc : 0;
          const trJumpY = trAir * (tr.jumpH || 0.26);
          const toBx = tr.b.x - pm.x;
          const toBz = tr.b.z - pm.z;
          const toBd = Math.hypot(toBx, toBz) || 1;
          const fwdX = toBx / toBd;
          const fwdZ = toBz / toBd;
          const wProfTrPose = getWeaponCombatProfile(d);
          const trIsRanged = wProfTrPose.isRanged;
          const trLunge = tr.swt > 0 ? Math.sin((1 - tr.swt / (tr.swD || 0.4)) * Math.PI) * (trIsRanged ? -0.04 : 0.06) : 0;
          const trPosX = pm.x + fwdX * trLunge;
          const trPosZ = pm.z + fwdZ * trLunge;
          a.grp.position.set(trPosX, pm.y + trJumpY, trPosZ);
          turn(v.m, trTargetYaw, dt * 12);
          a.grp.rotation.set(0, v.m.rotation.y, 0);
          if (a.lod) {
            a.lod.position.copy(a.grp.position);
            a.lod.rotation.y = v.m.rotation.y;
          }
          const animGroup = getWeaponAnimGroup(d);
          const trActiveStep =
            tr.pendingCharge && tr.chargeSeq
              ? (tr.chargeSeq[tr.chargeStepIdx ?? 0] as ChargedComboStep | undefined)
              : undefined;
          const trChoreo = trActiveStep ? trActiveStep.choreo : wProfTrPose.specialAttack.choreo;
          if (tr.swt > 0) {
            const pp = 1 - tr.swt / (tr.swD || 0.4);
            const trSkSlot = tr.pendingSkill?.slot;
            const hitAt = hitPeakOf(tr.cb, animGroup, d.ln, trSkSlot, !!tr.pendingCharge, trChoreo);
            if (pp >= hitAt && !tr.dr) {
              tr.dr = 1;
              if (tr.b?.in?.userData) tr.b.in.userData.hit = 0.28;
              const trSk = tr.pendingSkill;
              const bx = tr.b.x;
              const bz = tr.b.z;
              const col = ti ? TC[ti] : d.ln >= 0 ? LN[d.ln].c : 0xffffff;
              const aimYaw = Math.atan2(bx - trPosX, bz - trPosZ);
              if (tr.pendingCharge) {
                if (!tr.chargeSeq) {
                  tr.chg = 0;
                  tr.pendingCharge = false;
                }
                trHitFx = {
                  charged: true,
                  sk: null,
                  cb: tr.cb,
                  col,
                  bx,
                  bz,
                  aimYaw,
                  spec: { ...wProfTrPose.specialAttack, choreo: trChoreo },
                };
              } else {
                if (!trSk) {
                  const trSpd = getDiscipleAttackSpeed(d);
                  tr.chg = Math.min(trSpd.chargeStacks, (tr.chg || 0) + 1);
                }
                if (trSk?.transformSec) {
                  v.hulkFormT = Math.max(v.hulkFormT || 0, trSk.transformSec);
                  v.hulkScale = trSk.transformScale || 1.52;
                  if (renderSectRig) {
                    this.cb.pop(trPosX, trPosZ, '💚 แปลงร่างยักษ์มรกต!');
                    this.world.fx.statusProcFx('hulkTransform', trPosX, pm.y + 0.5, trPosZ, 1.08);
                    this.cb.sfx('proc_hulk', trPosX, trPosZ, { vol: 0.78 });
                  }
                }
                trHitFx = { charged: false, sk: trSk, cb: tr.cb, col, bx, bz, aimYaw, spec: wProfTrPose.specialAttack };
              }
            }
          }
          if (renderSectRig) {
            const trSurf = this.resolveManualSurfaceAt(trPosX, trPosZ);
            const trAirH = trSurf && trSurf.kind !== 'raid_locked' ? Math.max(0, pm.y + trJumpY - trSurf.y) : trJumpY;
            stepCombatAvatarAnimation({
              rig: a,
              d,
              pzHost: tr,
              time: k,
              dt,
              seedIdx: this.world.vs.indexOf(v),
              posX: trPosX,
              posZ: trPosZ,
              baseScale: 0.37,
              hulkMul: hMulSect,
              speed: 0,
              moving: false,
              walkBlend: 0,
              walkPhase: 0,
              animGroup,
              weaponStyle: a.wStyle ?? wProfTrPose.style,
              defaultChoreo: wProfTrPose.specialAttack.choreo,
              showWeapon: true,
              airHeight: trAirH,
              idleMode: (tr.readyT || 0) > 0 ? 'waiting' : 'guard',
              readyT: tr.readyT || 0,
              landT: tr.landT || 0,
              jumpT: tr.jumpT || 0,
              jumpDur: tr.jumpDur || 0.56,
              isManual: false,
              swt: tr.swt,
              swD: tr.swD || 0.4,
              moveId: tr.cb,
              skillSlot: tr.pendingSkill?.slot ?? null,
              isCharged: !!tr.pendingCharge,
              poseChoreo: trChoreo,
              chargeHold: !!tr.chargeHold,
              chargeT: tr.chargeT || 0,
              chargeDur: tr.chargeDur || 1.7,
              inStrikeReach: true,
              far: false,
            });
            this.world.fx.syncUltimateAura(`tr:${homeIdx}`, trPosX, pm.y, trPosZ, dt);
            if (trChannelP !== null) {
              this.emitChargeChannelFx(d, a, a.grp.position.x, a.grp.position.y, a.grp.position.z, trChannelP, false);
            }
            if (trHitFx) {
              if (trHitFx.charged) {
                this.emitChargedWeaponFx(d, a, a.grp.position.x, a.grp.position.y, a.grp.position.z, trHitFx.bx, 0.08, trHitFx.bz, trHitFx.aimYaw, trHitFx.spec, false);
              } else {
                this.emitCombatFx(d, a, a.grp.position.x, a.grp.position.y, a.grp.position.z, trHitFx.bx, 0.08, trHitFx.bz, trHitFx.aimYaw, trHitFx.cb, trHitFx.col, trHitFx.sk, false);
              }
            }
          } else {
            this.world.fx.cancelUltimateAura(`tr:${homeIdx}`);
          }
          continue;
        }
        this.world.fx.cancelUltimateAura(`tr:${homeIdx}`);
        if (!renderSectRig) continue;
        const isBedSleep = !!(v.br?.k === 'sleep' && v.br.t > 0);
        const isBedWake = !!(v.bedExit && (v.bedExit.wakeT || 0) > 0);
        const floatY = Math.max(0, (v.ceremonyFloatY || 0) + (v.daoFloatY || 0));
        if (a.blob) {
          a.blob.visible = !isBedSleep && !isBedWake;
          a.blob.position.y = 0.014 - floatY / (0.37 * hMulSect);
          a.blob.scale.setScalar(0.84 * Math.max(0.32, 1 - floatY * 0.35));
        }

        if (u.leg && u.arm && u.b && a.body) {
          a.leg[0].rotation.x = u.leg[0].rotation.x;
          a.leg[1].rotation.x = u.leg[1].rotation.x;
          a.leg[0].rotation.z = u.leg[0].rotation.z;
          a.leg[1].rotation.z = u.leg[1].rotation.z;
          a.arm[0].rotation.copy(u.arm[0].rotation);
          a.arm[1].rotation.copy(u.arm[1].rotation);
          if (a.forearm?.[0] && u.forearm?.[0]) a.forearm[0].rotation.copy(u.forearm[0].rotation);
          if (a.forearm?.[1] && u.forearm?.[1]) a.forearm[1].rotation.copy(u.forearm[1].rotation);
          a.body.rotation.copy(u.b.rotation);
          const standMinY = computeAvatarMinBodyY(
            a.body.rotation.x,
            a.leg[0].rotation.x,
            a.leg[1].rotation.x,
            !!a.master
          );
          const standOrOtherY = Math.max(u.b.position.y, standMinY);
          const sleepPitch = Math.PI * 0.5 - 0.085;
          const liePitchFrac =
            isBedSleep || isBedWake
              ? Math.max(0, Math.min(1, -a.body.rotation.x / sleepPitch))
              : 0;
          const dBuildScale = a.body.scale.z || 1;
          const vBuildScale = u.b.scale.z || 1;
          const flushBedY = (d.g ? 0.082 : 0.092) * dBuildScale;
          const breathDelta = u.b.position.y - 0.064 * vBuildScale;
          a.body.position.y =
            liePitchFrac > 0.01
              ? lerp(standOrOtherY, flushBedY + breathDelta * 0.35, liePitchFrac)
              : standOrOtherY;
        }
        if (a.cp) {
          const isSit = !!(v.br && (v.br.k === 'sit' || v.br.k === 'eat' || v.br.k === 'teachat'));
          const tgtCp = isBedSleep ? 0.02 : ((pm as GhostVector3).ghost || 0) > 0 ? 0.48 : isSit ? 0.32 : v._mv ? 0.24 : 0.05;
          a.cpk = (a.cpk || 0) + (tgtCp - (a.cpk || 0)) * Math.min(1, dt * 8);
          a.cp.rotation.x = isBedSleep
            ? 0.04 + a.cpk
            : 0.1 + a.cpk + Math.sin(k * (v._mv ? 5.2 : 1.6) + this.world.vs.indexOf(v)) * (v._mv ? 0.04 : 0.015);
        }
        if (a.sw) {
          a.sw.rotation.set(1.15, 0, 0);
          a.sw.visible = false;
        }
        if (a.swL) a.swL.visible = false;
        this.toolOf(
          a,
          v._workTool || '',
          v._workTool ? getTwoHandToolRoll(v._workTool, a.arm[1].rotation.z, v.ps?.toolRoll) : 0
        );
        this.syncAv2CarryMesh(v, a);
        continue;
      }

      if (d.st === 'tower') {
        continue;
      }
      if (a.carryGrp) a.carryGrp.visible = false;

      const p = v.m.position;
      const o = this.IS[d.isl].p;
      const i = this.world.vs.indexOf(v);
      const mcRaid = this.world.manualControl;
      const isManualHero = mcRaid.active && mcRaid.vsIdx === i && !d.ko && !this.isDiscipleRitualLocked(v);
      if (isManualHero && mcRaid.warpCast) {
        this.world.fx.cancelUltimateAura(`u:${i}`);
        this.world.fx.cancelGuardBarrier(`g:${i}`);
        v.m.visible = false;
        this.stepManualWarpPose(v, d, a, dt, k, i, showMonster && !this.FAR, mcRaid.warpCast);
        continue;
      }
      const ziSafe = d.isl >= 0 && d.isl < zoneSlot.length ? d.isl : 0;
      const slot = zoneSlot[ziSafe]++;
      const team = zoneTeam[ziSafe];
      const an = slot * 2.399963;
      if (a.tur) a.tur.visible = false;
      const al =
        d.fm || isManualHero
          ? this.mnm
              .filter((b) => b.userData.i === d.isl && this.MN[d.isl][b.userData.k].hp > 0)
              .sort((aM, bM) => {
                if (isManualHero || d.ln === 1 || d.ln === 6 || d.ln === 7 || d.ln === 12) {
                  return (
                    Math.hypot(aM.position.x - p.x, aM.position.z - p.z) -
                    Math.hypot(bM.position.x - p.x, bM.position.z - p.z)
                  );
                }
                const focus = team?.focusMinion;
                if (focus && aM === focus) return -1;
                if (focus && bM === focus) return 1;
                const mA = this.MN[d.isl][aM.userData.k];
                const mB = this.MN[d.isl][bM.userData.k];
                if (Math.abs(mA.hp - mB.hp) > 0.5) return mA.hp - mB.hp;
                if (Math.abs(mA.mh - mB.mh) > 0.5) return mA.mh - mB.mh;
                return (
                  Math.hypot(aM.position.x - p.x, aM.position.z - p.z) -
                  Math.hypot(bM.position.x - p.x, bM.position.z - p.z)
                );
              })
          : [];
      const tm = isManualHero ? al[0] : d.ln === 1 || d.ln === 6 || d.ln === 7 || d.ln === 12 ? al[0] : team?.focusMinion || al[0];
      const tb = this.bms
        .filter((b) => b.userData.i === d.isl && this.bossHP[d.isl][b.userData.k].hp > 0)
        .sort((aB, bB) => this.bossHP[d.isl][aB.userData.k].hp - this.bossHP[d.isl][bB.userData.k].hp)[0];
      const distTmM = tm ? Math.hypot(tm.position.x - p.x, tm.position.z - p.z) : Infinity;
      const distTbM = tb ? Math.hypot(tb.position.x - p.x, tb.position.z - p.z) : Infinity;
      const tt = isManualHero ? (distTbM < distTmM - 0.35 && tb ? tb : tm || tb) : tm || tb;
      const raidSkins = this.getSkinState();
      const rangeInfoRaid = getDiscipleAttackRange(d, raidSkins);
      const wProfCombat = getWeaponCombatProfile(d, raidSkins);
      const isRanged = wProfCombat.isRanged;
      const combatR = tt ? (tt === tm ? wProfCombat.rangeMinion : wProfCombat.rangeBoss) : 1.3 + (slot % 3) * 0.42;
      if (a.flankA == null) a.flankA = an;
      if (!a.strafeDir) a.strafeDir = i & 1 ? 1 : -1;
      if (a.strafeT == null) a.strafeT = rnd(2.8, 4.6);
      if (a.jumpCd == null) a.jumpCd = rnd(2.6, 4.8);
      const onSect = p.z > -12;
      const inComboBurst = (a.swt || 0) > 0 || (a.readyT || 0) > 0 || !!a.chargeHold || (!!a.ch && (a.ci || 0) > 0 && (a.ci || 0) < a.ch.length);
      const combatMoveMul = getDiscipleMoveSpeed(d).totalMul;
      const inPostPauseRaid = (a.postCombatPauseT || 0) > 0;
      const holdFooting = (a.swt || 0) > 0 || !!a.chargeHold || (a.guardT || 0) > 0 || inPostPauseRaid;
      if (!pz && tt && !a.lp && !onSect && !isManualHero) {
        this.addCombatTime(d, dt);
        a.strafeT -= dt;
        if (a.strafeT <= 0) {
          a.strafeDir = -(a.strafeDir || 1);
          a.strafeT = rnd(2.8, 4.6);
        }
        const orbitSpd = holdFooting
          ? 0
          : ((a.jumpT || 0) > 0
              ? 0.44
              : !inComboBurst
              ? isRanged
                ? 0.3
                : 0.22
              : isRanged
              ? 0.16
              : 0.1) * combatMoveMul;
        a.flankA += dt * orbitSpd * (a.strafeDir || 1);

        if ((a.jumpT || 0) <= 0) {
          a.jumpCd -= dt;
          const enemyCrowd = al.some((mnM) => Math.hypot(p.x - mnM.position.x, p.z - mnM.position.z) < wProfCombat.comfortDist * 0.85);
          if (a.jumpCd <= 0 && !a.chargeHold && (a.swt || 0) <= 0 && (a.readyT || 0) <= 0 && (enemyCrowd || !inComboBurst)) {
            a.jumpCd =
              d.ln === 0 || d.ln === 4 || d.ln === 8 || d.ln === 10 || d.ln === 11
                ? rnd(4.6, 7.2)
                : d.ln === 1 || d.ln === 5 || d.ln === 6 || d.ln === 7
                ? rnd(6.8, 10.2)
                : isRanged
                ? rnd(5.2, 8.2)
                : rnd(5.5, 8.5);
            a.strafeDir = -(a.strafeDir || 1);
            a.flankA += a.strafeDir * rnd(0.32, 0.58);
            a.jumpDur = rnd(0.88, 1.16) / Math.max(0.85, Math.min(1.32, combatMoveMul));
            a.jumpT = a.jumpDur;
            a.jumpH = isRanged ? rnd(0.5, 0.68) : rnd(0.54, 0.76);
            a.jumpType = isRanged ? 'dodge' : 'leap';
            if (showMonster && !this.FAR) {
              this.world.fx.jumpWind(p.x, o[1] + 0.04, p.z, 0xe4f7ff, 0.52, 'takeoff');
              this.cb.sfx('jump', p.x, p.z, { vol: 0.58 });
            }
          }
        }
      } else if (!isManualHero && !pz && tt && !inComboBurst && a.mvg && !holdFooting) {
        a.flankA += dt * 0.1 * combatMoveMul * (a.strafeDir || 1);
      }

      let radPulse = 0;
      if (tt && !onSect && !a.lp && !holdFooting) {
        radPulse = Math.sin(k * 1.1 + i * 1.9) * (isRanged ? 0.12 : 0.09);
        if ((a.jumpT || 0) > 0) {
          radPulse += a.jumpType === 'dodge' ? 0.2 : -0.14;
        }
      }
      const effCombatR = tt ? Math.max(tm ? 0.68 : 1.05, Math.min(4.05, combatR + radPulse)) : combatR;
      const useA = tt ? a.flankA : an;
      let gx = (tt ? tt.position.x - o[0] : 0) + Math.cos(useA) * effCombatR;
      let gz = (tt ? tt.position.z - o[2] : 0) + Math.sin(useA) * effCombatR;

      // Team cohesion: healers stay near wounded allies / squad, DPS & supports group with squadmates
      if (tt && team && team.count >= 2 && !onSect) {
        if (d.ln === 3) {
          const anchor = team.wounded && team.wounded !== v ? team.wounded.m.position : { x: team.cx, z: team.cz };
          const ax = anchor.x - o[0];
          const az = anchor.z - o[2];
          gx = lerp(gx, ax + Math.cos(useA) * 0.95, 0.42);
          gz = lerp(gz, az + Math.sin(useA) * 0.95, 0.42);
        } else if (d.ln !== 1) {
          const tdx = o[0] + gx - team.cx;
          const tdz = o[2] + gz - team.cz;
          const td = Math.hypot(tdx, tdz);
          if (td > 1.85) {
            const pull = Math.min(0.45, (td - 1.85) * 0.35);
            gx = lerp(gx, team.cx - o[0] + Math.cos(useA) * Math.min(effCombatR, 1.35), pull);
            gz = lerp(gz, team.cz - o[2] + Math.sin(useA) * Math.min(effCombatR, 1.35), pull);
          }
        }
      }

      // Autonomous evasive / kite step if a minion walks right next to the disciple
      if (tt && !a.lp && al.length) {
        const comfortD = wProfCombat.comfortDist;
        for (const mnM of al) {
          const edx = p.x - mnM.position.x;
          const edz = p.z - mnM.position.z;
          const ed = Math.hypot(edx, edz);
          if (ed > 1e-4 && ed < comfortD) {
            const pushBack = (comfortD - ed) * 1.1;
            gx += (edx / ed) * pushBack;
            gz += (edz / ed) * pushBack;
          }
        }
      }

      const gr = Math.hypot(gx, gz);
      if (gr > 4.2) {
        gx *= 4.2 / gr;
        gz *= 4.2 / gr;
      }
      let tgx = o[0] + gx;
      let tgz = o[2] + gz;
      const rr = !isManualHero && v.rsT && k - v.rsT.k < 0.35 && !d.ko ? v.rsT : null;
      if (rr) {
        const angH = Math.atan2(p.z - rr.z, p.x - rr.x);
        tgx = rr.x + Math.cos(angH) * 0.48;
        tgz = rr.z + Math.sin(angH) * 0.48;
        if (showMonster && !this.FAR && Math.random() < dt * 5) this.world.fx.burst(p.x, p.y + 0.5, p.z, 0x7dffb0, 1, 0.6, 0.06);
        if (!v.rsp) {
          v.rsp = 1;
          if (showMonster) this.cb.pop(p.x, p.z, '🏃 วิ่งไปช่วยสหาย');
        }
      } else v.rsp = 0;

      // Keep target spot outside Monster Island shrine decorations & Boss body
      for (const col of islandCols) {
        const cdx = tgx - col.x;
        const cdz = tgz - col.z;
        const cd = Math.hypot(cdx, cdz);
        const minC = col.r + 0.28;
        if (cd < minC) {
          if (cd < 1e-4) {
            tgx = col.x + minC;
          } else {
            tgx = col.x + (cdx / cd) * minC;
            tgz = col.z + (cdz / cd) * minC;
          }
        }
      }
      if (tb) {
        const bdx = tgx - tb.position.x;
        const bdz = tgz - tb.position.z;
        const bd = Math.hypot(bdx, bdz);
        const minB = 0.98;
        if (bd < minB && bd > 1e-4) {
          tgx = tb.position.x + (bdx / bd) * minB;
          tgz = tb.position.z + (bdz / bd) * minB;
        }
      }

      // Never jump from Sect Island to a Monster Island — unless manually gliding/jumping across!
      if (onSect && !isManualHero) {
        this.world.fx.cancelUltimateAura(`u:${i}`);
        this.world.fx.cancelGuardBarrier(`g:${i}`);
        a.lp = null;
        a.ed = null;
        a.ld = 0;
        v.raidWarp = { isl: Math.max(0, d.isl), t: 0, du: 2.35 };
        continue;
      }

      // Qinggong leap (a.lp) is allowed ONLY between Monster Islands (disabled during direct manual control)
      const gap = !isManualHero && !rr && !onSect && Math.hypot(tgx - p.x, tgz - p.z) > 5;
      let dx: number;
      let dz: number;
      let dd: number;
      let far: boolean;
      let moveUx = 0;
      let moveUz = 0;
      let lpWalkEdge = false;
      if (isManualHero) {
        a.lp = null;
        a.ed = null;
        a.ld = 0;
        const raidInHitstop = mcRaid.hitstopT > 0 && (a.swt || 0) > 0;
        const raidMoveDt = raidInHitstop ? 0 : dt;
        const isSwinging = (a.swt || 0) > 0.01;
        const isSkillCast = !!a.pendingSkill && isSwinging;
        const dashActive = !isSkillCast && mcRaid.dashT > 0;
        const dashU = dashActive
          ? Math.min(1, Math.max(0, 1 - mcRaid.dashT / Math.max(0.05, mcRaid.dashDur || MANUAL_DASH_DURATION)))
          : 0;
        const dashSpeedMul = dashActive ? evalManualDashSpeedMul(dashU) : 1;
        const swingSlow = !dashActive && isSwinging ? (isSkillCast ? MANUAL_SKILL_WALK_MUL : MANUAL_ATTACK_WALK_MUL) : 1;
        const guardSlow = !dashActive && (a.guardT || 0) > 0 ? MANUAL_GUARD_WALK_MUL : 1;
        const isAirborne = mcRaid.jumpY > 0.005 || mcRaid.jumpT > 0;
        const glideSpeedMul = mcRaid.gliding
          ? MANUAL_GLIDE_SPEED_MUL
          : isAirborne
          ? MANUAL_AIR_SPEED_MUL
          : 1;
        const walkSpd = getManualWalkSpeed(d) * (isSwinging ? 1 : swingSlow) * guardSlow * glideSpeedMul;
        if (mcRaid.crossLeap) {
          a.rvx = 0;
          a.rvz = 0;
          mcRaid.turnLagT = 0;
        } else {
          if (mcRaid.gliding && !dashActive) {
            mcRaid.turnLagT = 0;
            const baseRaidSpd = getManualWalkSpeed(d) * swingSlow * guardSlow;
            const gOut = { vx: a.rvx || 0, vz: a.rvz || 0, yaw: a.grp.rotation.y };
            stepManualGlideVelocity(
              a.rvx || 0,
              a.rvz || 0,
              a.grp.rotation.y,
              mcRaid.moveX,
              mcRaid.moveZ,
              baseRaidSpd,
              MANUAL_GLIDE_SPEED_MUL,
              MANUAL_GLIDE_MIN_SPEED_MUL,
              raidMoveDt,
              mcRaid,
              gOut
            );
            a.rvx = gOut.vx;
            a.rvz = gOut.vz;
          } else if (dashActive) {
            mcRaid.turnLagT = 0;
            mcRaid.glideBank *= Math.exp(-9 * raidMoveDt);
            const kvDash = 1 - Math.exp(-34 * raidMoveDt);
            const tgtVx = mcRaid.dashVx * dashSpeedMul;
            const tgtVz = mcRaid.dashVz * dashSpeedMul;
            a.rvx = (a.rvx || 0) + (tgtVx - (a.rvx || 0)) * kvDash;
            a.rvz = (a.rvz || 0) + (tgtVz - (a.rvz || 0)) * kvDash;
          } else {
            mcRaid.glideBank *= Math.exp(-9 * raidMoveDt);
            const combatPhaseNow = isSwinging ? mcRaid.combatPhase : 'idle';
            const inActiveLunge = isSwinging && combatPhaseNow === 'active';
            const isCombatLocked = isSwinging && combatPhaseNow !== 'active';
            const moved = stepWeightedIsometricMovement({
              vx: a.rvx || 0,
              vz: a.rvz || 0,
              inputX: inActiveLunge ? 0 : mcRaid.moveX,
              inputZ: inActiveLunge ? 0 : mcRaid.moveZ,
              maxSpeed: walkSpd,
              isAirborne,
              isCombatLocked,
              turnLagT: mcRaid.turnLagT,
              dt: raidMoveDt,
            });
            a.rvx = moved.vx;
            a.rvz = moved.vz;
            mcRaid.turnLagT = moved.turnLagT;
          }
          if (!pz && !raidInHitstop) {
            p.x += a.rvx * raidMoveDt;
            p.z += a.rvz * raidMoveDt;
            if (dashActive && showMonster && !this.FAR && Math.random() < raidMoveDt * 16) {
              this.world.fx.jumpSideWind(p.x, (isAirborne ? mcRaid.worldY : o[1]) + 0.08, p.z, a.rvx, a.rvz, 0x9ef6ff, 0.46);
            }
          }
          if (isAirborne) {
            this._mcVelTmp.vx = a.rvx || 0;
            this._mcVelTmp.vz = a.rvz || 0;
            if (this.clampManualFlightBounds(p, this._mcVelTmp)) {
              a.rvx = this._mcVelTmp.vx;
              a.rvz = this._mcVelTmp.vz;
            }
          } else {
            const odxM = p.x - o[0];
            const odzM = p.z - o[2];
            const odM = Math.hypot(odxM, odzM);
            if (odM > 5.55) {
              p.x = o[0] + (odxM / odM) * 5.55;
              p.z = o[2] + (odzM / odM) * 5.55;
            }
          }
        }
        if (!isAirborne || mcRaid.jumpY <= 0.65) {
          for (const col of islandCols) {
            const cdx = p.x - col.x;
            const cdz = p.z - col.z;
            const cd = Math.hypot(cdx, cdz);
            const minC = col.r + 0.22;
            if (cd < minC && cd > 1e-4) {
              p.x = col.x + (cdx / cd) * minC;
              p.z = col.z + (cdz / cd) * minC;
            }
          }
          if (tb) {
            const bdx = p.x - tb.position.x;
            const bdz = p.z - tb.position.z;
            const bd = Math.hypot(bdx, bdz);
            const minB = 0.95;
            if (bd < minB && bd > 1e-4) {
              p.x = tb.position.x + (bdx / bd) * minB;
              p.z = tb.position.z + (bdz / bd) * minB;
            }
          }
        }
        if (isAirborne) {
          p.y = mcRaid.worldY;
          a.jumpT = mcRaid.jumpT;
          a.jumpDur = mcRaid.jumpDur || MANUAL_JUMP_DURATION;
          a.jumpH = mcRaid.jumpH || MANUAL_JUMP_HEIGHT;
          a.jumpType = 'leap';
        } else {
          a.jumpT = 0;
          p.y += (o[1] - p.y) * Math.min(1, dt * 12);
        }
        moveUx = a.rvx || 0;
        moveUz = a.rvz || 0;
        const mSpd = Math.hypot(moveUx, moveUz);
        far = mSpd > 0.06;
        a.mvg = far;
        dx = moveUx;
        dz = moveUz;
        dd = mSpd;
        v.tx = p.x;
        v.tz = p.z;
        v.m.rotation.y = a.grp.rotation.y;
      } else {
      if (!a.lp && gap) {
        a.guardT = 0;
        a.guardDeflectT = 0;
        v.guardT = 0;
        a.chargeHold = false;
        a.chargeT = 0;
        a.chargeDur = 0;
        a.readyT = 0;
        a.landT = 0;
        this.world.fx.cancelGuardBarrier(`g:${i}`);
        let srcIsl = this.IS[0];
        let bestSrcD = Infinity;
        for (const isl of this.IS) {
          const sd = Math.hypot(p.x - isl.p[0], p.z - isl.p[2]);
          if (sd < bestSrcD) {
            bestSrcD = sd;
            srcIsl = isl;
          }
        }
        const edgeAng = srcIsl ? Math.atan2(tgz - srcIsl.p[2], tgx - srcIsl.p[0]) : Math.atan2(tgz - p.z, tgx - p.x);
        const edgeX = srcIsl ? srcIsl.p[0] + Math.cos(edgeAng) * 3.95 : p.x;
        const edgeZ = srcIsl ? srcIsl.p[2] + Math.sin(edgeAng) * 3.95 : p.z;
        const distToEdge = Math.hypot(edgeX - p.x, edgeZ - p.z);
        if (srcIsl && bestSrcD < 5.2 && distToEdge > 0.22) {
          a.ed = { x: edgeX, z: edgeZ };
          a.lpCoilT = 0;
          lpWalkEdge = true;
        } else {
          a.ed = null;
          if (!pz) a.lpCoilT = (a.lpCoilT || 0) + dt;
          if ((a.lpCoilT || 0) < 0.26) {
            // Brief weighted crouch coil at island rim before jumping (plant feet cleanly, no sliding)
            a.rvx = 0;
            a.rvz = 0;
            a.ed = { x: p.x, z: p.z };
            lpWalkEdge = true;
          } else {
            a.lpCoilT = 0;
            a.lpWindCd = 0.08;
            const flyDist = Math.hypot(tgx - p.x, tgz - p.z);
            const baseDu = Math.max(5.2, Math.min(8.4, flyDist * 0.46)) + rnd(0, 0.45);
            const du = baseDu / Math.max(0.88, Math.min(1.12, combatMoveMul));
            a.lp = { t: 0, x0: p.x, z0: p.z, y0: p.y, du, s2: 0 };
            a.jumpT = 0;
            a.ld = 0;
            a.sh = 0;
            a.fa = null;
            (p as GhostVector3).ghost = 0;
            if (showMonster) {
              this.cb.pop(p.x, p.z, '🌀 วิชาตัวเบา');
              if (!this.FAR) {
                this.world.fx.jumpWind(p.x, p.y + 0.05, p.z, 0x9ad8ff, 0.68, 'takeoff');
                this.world.fx.burst(p.x, p.y + 0.14, p.z, 0xcff2ff, 6, 1.0, 0.042);
              }
            }
          }
        }
      }
      if (a.lp) {
        const L = a.lp;
        if (!pz) L.t += dt;
        const u = Math.min(1, L.t / Math.max(0.1, L.du));
        const qjLp = evalQinggongJump(u, 1.52);
        const hEase = qjLp.ascent * qjLp.ascent * (3 - 2 * qjLp.ascent);
        const arcH = Math.min(5.5, Math.max(3.6, Math.hypot(tgx - L.x0, tgz - L.z0) * 0.28));
        p.x = L.x0 + (tgx - L.x0) * hEase;
        p.z = L.z0 + (tgz - L.z0) * hEase;
        p.y = L.y0 + (o[1] - L.y0) * hEase + qjLp.arc * arcH;
        dx = tgx - p.x;
        dz = tgz - p.z;
        dd = Math.hypot(dx, dz);
        moveUx = dx;
        moveUz = dz;
        far = true;
        a.mvg = true;
        if (u >= 0.34 && !L.s2) {
          L.s2 = 1;
          if (!pz && showMonster && !this.FAR) {
            this.world.fx.burst(p.x, p.y + 0.08, p.z, 0xcff2ff, 4, 0.85, 0.036);
          }
        }
        if (!pz && showMonster && !this.FAR && u > 0.12 && u < 0.88) {
          a.lpWindCd = (a.lpWindCd || 0) - dt;
          if (a.lpWindCd <= 0) {
            a.lpWindCd = 0.24;
            this.world.fx.jumpSideWind(p.x, p.y + 0.08, p.z, moveUx, moveUz, 0xdcf6ff, 0.84);
          }
        }
        if (u >= 1) {
          a.lp = null;
          a.lpCoilT = 0;
          a.ld = 1;
          a.ed = null;
          a.landT = 0.56;
          a.needReady = 1;
          a.readyT = 0;
          a.comboPause = 0;
          a.ch = undefined;
          a.ci = 0;
          a.swt = 0;
          a.cd = 0;
          a.grp.rotation.z = 0;
          if (a.pz && a.pz.length === 14) {
            while (a.pz[5] > Math.PI) a.pz[5] -= Math.PI * 2;
            while (a.pz[5] < -Math.PI) a.pz[5] += Math.PI * 2;
          }
          if (!pz && showMonster && !this.FAR) {
            this.world.fx.jumpWind(p.x, o[1] + 0.04, p.z, 0xe8f7ff, 0.72, 'land');
            this.world.fx.burst(p.x, p.y + 0.14, p.z, 0xcff2ff, 7, 1.1, 0.048);
          }
        }
      } else {
        const runningOnSect = onSect && !a.ld && gap;
        const wx = (runningOnSect || lpWalkEdge) && a.ed ? a.ed.x : tgx;
        const wz = (runningOnSect || lpWalkEdge) && a.ed ? a.ed.z : tgz;
        dx = wx - p.x;
        dz = wz - p.z;
        dd = Math.hypot(dx, dz);
        if (runningOnSect) {
          far = dd > (a.mvg ? 0.18 : 0.42);
        } else if (lpWalkEdge) {
          far = dd > 0.12;
        } else if (holdFooting && (a.jumpT || 0) <= 0) {
          far = dd > 0.78;
        } else {
          far = dd > (a.mvg ? 0.14 : 0.34);
        }
        a.mvg = far;
        if (runningOnSect) {
          const pAny: GhostVector3 = p;
          const runSpd = (1.85 + Math.min(0.55, dd * 0.18)) * combatMoveMul;
          const airborneBlocked = (pAny.ghost || 0) > 0 && this.world.isBlockedAt(p.x, p.z, 0.12);
          const wantMove = far || airborneBlocked;
          a.sh = Math.max(0, (a.sh || 0) - dt);
          this.world.stuck(pAny, wantMove, runSpd, dt, wx, wz);
          const isVaulting = (pAny.ghost || 0) > 0;
          if (pAny.stk) {
            pAny.stk = 0;
            a.fa = this.world.freeDir(p, wx, wz);
            a.sh = a.fa != null ? 0.95 : 0;
          }
          if (wantMove && (dd > 1e-4 || airborneBlocked)) {
            const effRunSpd = isVaulting ? Math.max(runSpd, pAny.ghostVoidLeap ? 3.4 : 2.65) : runSpd;
            const useDetour = !isVaulting && (a.sh || 0) > 0 && a.fa != null && dd > 0.55;
            let aimX = wx;
            let aimZ = wz;
            if (isVaulting && pAny.ghostVoidLeap && pAny.ghostLandX != null && pAny.ghostLandZ != null) {
              const dLand = Math.hypot(pAny.ghostLandX - p.x, pAny.ghostLandZ - p.z);
              if (dLand > 0.24) {
                aimX = pAny.ghostLandX;
                aimZ = pAny.ghostLandZ;
              } else {
                pAny.ghostVoidLeap = 0;
              }
            }
            const aimDx = aimX - p.x;
            const aimDz = aimZ - p.z;
            const aimDd = Math.hypot(aimDx, aimDz);
            const dirX = useDetour ? Math.sin(a.fa!) : aimDd > 1e-4 ? aimDx / aimDd : Math.sin(v.m.rotation.y);
            const dirZ = useDetour ? Math.cos(a.fa!) : aimDd > 1e-4 ? aimDz / aimDd : Math.cos(v.m.rotation.y);
            let ux = dirX;
            let uz = dirZ;
            if (!isVaulting) {
              const steered = this.world.steer(pAny, dirX, dirZ, 0.12, dd, true, wx, wz, dt, v);
              ux = steered[0];
              uz = steered[1];
            } else {
              ux = dirX;
              uz = dirZ;
            }
            const kv = 1 - Math.exp(-(isVaulting ? 22 : 14) * dt);
            a.rvx = (a.rvx ?? ux * effRunSpd) + (ux * effRunSpd - (a.rvx ?? ux * effRunSpd)) * kv;
            a.rvz = (a.rvz ?? uz * effRunSpd) + (uz * effRunSpd - (a.rvz ?? uz * effRunSpd)) * kv;
            const stepX = a.rvx * dt;
            const stepZ = a.rvz * dt;
            if (Math.hypot(stepX, stepZ) > dd && dd > 1e-4 && !airborneBlocked) {
              p.x = wx;
              p.z = wz;
            } else {
              p.x += stepX;
              p.z += stepZ;
            }
            moveUx = a.rvx;
            moveUz = a.rvz;
          } else {
            const decay = Math.exp(-14 * dt);
            a.rvx = (a.rvx || 0) * decay;
            a.rvz = (a.rvz || 0) * decay;
            moveUx = dx;
            moveUz = dz;
          }
          if (!isVaulting) {
            this.world.sepPoint(p, 0.12, false);
          } else {
            this.world.keep(p, 0.12, true);
          }
          if ((pAny.landT || 0) > 0) {
            a.landT = Math.max(a.landT || 0, pAny.landT || 0);
            pAny.landT = 0;
          }
          const gDur = pAny.ghostDur || 1.05;
          const gH = pAny.ghostH || 1.2;
          const gRem = pAny.ghost || 0;
          const uGhost = gRem > 0 ? 1 - Math.max(0, Math.min(1, gRem / gDur)) : 0;
          const qjGhost = gRem > 0 ? evalQinggongJump(uGhost, 1.32) : null;
          const vaultY = qjGhost ? qjGhost.arc * gH : 0;
          p.y = vaultY + this.world.jy(p);
          if (showMonster && gRem > 0 && vaultY > 0.14 && !this.FAR) {
            pAny.windT = (pAny.windT || 0) - dt;
            if (pAny.windT <= 0) {
              pAny.windT = 0.15;
              this.world.fx.jumpWind(p.x, p.y, p.z, 0xe4f7ff, 0.6, 'glide', a.rvx || 0, a.rvz || 0);
            }
          }
        } else {
          if (far && dd > 1e-4) {
            let ux = dx / dd;
            let uz = dz / dd;
            const baseUx = ux;
            const baseUz = uz;
            for (const col of islandCols) {
              const cdx = p.x - col.x;
              const cdz = p.z - col.z;
              const cd = Math.hypot(cdx, cdz);
              const avoidC = col.r + 0.45;
              if (cd > 1e-4 && cd < avoidC) {
                const w = ((avoidC - cd) / avoidC) * 1.45;
                const rx = cdx / cd;
                const rz = cdz / cd;
                const side = baseUx * -rz + baseUz * rx >= 0 ? 1 : -1;
                ux += (rx + -rz * side * 0.72) * w;
                uz += (rz + rx * side * 0.72) * w;
              }
            }
            if (tb) {
              const bdx = p.x - tb.position.x;
              const bdz = p.z - tb.position.z;
              const bd = Math.hypot(bdx, bdz);
              const avoidB = 1.12;
              if (bd > 1e-4 && bd < avoidB) {
                const w = ((avoidB - bd) / avoidB) * 1.6;
                const rx = bdx / bd;
                const rz = bdz / bd;
                const side = baseUx * -rz + baseUz * rx >= 0 ? 1 : -1;
                ux += (rx + -rz * side * 0.65) * w;
                uz += (rz + rx * side * 0.65) * w;
              }
            }
            // Gentle peer separation on Monster Island so raiders don't stack or vibrate
            const ziR = Math.max(0, Math.min(zoneAllRaiders.length - 1, d.isl));
            for (const peer of zoneAllRaiders[ziR] || []) {
              if (peer === v) continue;
              const pdx = p.x - peer.m.position.x;
              const pdz = p.z - peer.m.position.z;
              const pd = Math.hypot(pdx, pdz);
              if (pd > 1e-4 && pd < 0.44) {
                const w = ((0.44 - pd) / 0.44) * 0.9;
                ux += (pdx / pd) * w;
                uz += (pdz / pd) * w;
              }
            }
            const ul = Math.hypot(ux, uz) || 1;
            ux /= ul;
            uz /= ul;
            const baseRunSpd =
              ((a.jumpT || 0) > 0
                ? 2.15 + Math.min(0.65, dd * 0.24)
                : lpWalkEdge
                ? 2.05 + Math.min(0.45, dd * 0.18)
                : 1.92 + Math.min(0.55, dd * 0.22)) * combatMoveMul;
            const approachRamp = (a.jumpT || 0) > 0 || lpWalkEdge ? 1 : Math.min(1, Math.max(0.28, dd / 0.7));
            const runSpd = (a.swt || 0) > 0 && lpWalkEdge ? 0 : baseRunSpd * approachRamp;
            const kv = 1 - Math.exp(-10 * dt);
            a.rvx = (a.rvx ?? ux * runSpd) + (ux * runSpd - (a.rvx ?? ux * runSpd)) * kv;
            a.rvz = (a.rvz ?? uz * runSpd) + (uz * runSpd - (a.rvz ?? uz * runSpd)) * kv;
            const stepX = a.rvx * dt;
            const stepZ = a.rvz * dt;
            if (dd < 0.025 && Math.hypot(stepX, stepZ) > dd) {
              p.x = wx;
              p.z = wz;
            } else {
              p.x += stepX;
              p.z += stepZ;
            }
            moveUx = a.rvx;
            moveUz = a.rvz;
          } else {
            const decay = Math.exp(-12 * dt);
            a.rvx = (a.rvx || 0) * decay;
            a.rvz = (a.rvz || 0) * decay;
            if (Math.hypot(a.rvx, a.rvz) < 0.02) {
              a.rvx = 0;
              a.rvz = 0;
            } else {
              p.x += a.rvx * dt;
              p.z += a.rvz * dt;
            }
            moveUx = dx;
            moveUz = dz;
          }
          for (const col of islandCols) {
            const cdx = p.x - col.x;
            const cdz = p.z - col.z;
            const cd = Math.hypot(cdx, cdz);
            const minC = col.r + 0.22;
            if (cd < minC && cd > 1e-4) {
              p.x = col.x + (cdx / cd) * minC;
              p.z = col.z + (cdz / cd) * minC;
            }
          }
          if (tb) {
            const bdx = p.x - tb.position.x;
            const bdz = p.z - tb.position.z;
            const bd = Math.hypot(bdx, bdz);
            const minB = 0.95;
            if (bd < minB && bd > 1e-4) {
              p.x = tb.position.x + (bdx / bd) * minB;
              p.z = tb.position.z + (bdz / bd) * minB;
            }
          }
          if ((a.jumpT || 0) > 0) {
            const jDur = a.jumpDur || 0.96;
            a.jumpT = Math.max(0, (a.jumpT || 0) - dt);
            const jU = 1 - a.jumpT / jDur;
            const qj = evalQinggongJump(jU, a.jumpType === 'slam' ? 1.22 : 1.32);
            p.y = o[1] + qj.arc * (a.jumpH || 0.64);
            if (a.jumpT <= 0) {
              a.landT = 0.34;
              if (showMonster && !this.FAR) this.world.fx.jumpWind(p.x, o[1] + 0.03, p.z, 0xe8f7ff, 0.5, 'land');
            }
          } else {
            p.y += (o[1] - p.y) * Math.min(1, dt * 10);
          }
        }
      }
      }

      // Arrival readiness & combo-burst combat timing (runs regardless of FAR zoom level)
      const curTarget = tt || null;
      const isCombatJumping = (a.jumpT || 0) > 0;
      const distToTarget = curTarget ? Math.hypot(curTarget.position.x - p.x, curTarget.position.z - p.z) : Infinity;
      const inStrikeReach =
        isManualHero ||
        (!a.lp && !!curTarget && (!far || (distToTarget <= combatR + 0.72 && (isCombatJumping || dd < 0.78))));
      if (a.needReady == null) a.needReady = 1;
      if (!isManualHero) {
        if (a.lp || (!inStrikeReach && far && dd > 0.95)) {
          a.needReady = 1;
          if (a.lp || dd > 1.1) {
            a.ch = undefined;
            a.ci = 0;
            a.comboPause = 0;
          }
        } else if (curTarget !== a.lastTarget) {
          if (a.lastTarget != null && (!curTarget || (!al.some((x) => x === a.lastTarget) && a.lastTarget !== tb))) {
            a.postCombatPauseT = Math.max(a.postCombatPauseT || 0, curTarget ? 1.05 : 1.55);
            a.readyT = Math.max(a.readyT || 0, 0.35);
          }
          a.needReady = 1;
          a.ch = undefined;
          a.ci = 0;
          a.comboPause = 0;
        }
      }
      a.lastTarget = curTarget;

      const mt = d.fm || isManualHero ? tm || al[0] || null : null;
      const bp = tb || null;
      const tx = tt === bp && bp ? bp.position.x : tm ? tm.position.x : mt ? mt.position.x : bp ? bp.position.x : o[0];
      const tz = tt === bp && bp ? bp.position.z : tm ? tm.position.z : mt ? mt.position.z : bp ? bp.position.z : o[2];
      const manualFaceFallback = a.grp.rotation.y;
      const aimTargetYaw = isManualHero
        ? curTarget && distToTarget <= Math.max(rangeInfoRaid.chargedRange + 0.65, 2.5)
          ? Math.atan2(tx - p.x, tz - p.z)
          : Math.hypot(mcRaid.moveX, mcRaid.moveZ) > 0.08
          ? Math.atan2(mcRaid.moveX, mcRaid.moveZ)
          : manualFaceFallback
        : Math.atan2(tx - p.x, tz - p.z);
      const currentFacingYaw = a.grp.rotation.y;
      let yawDiff = aimTargetYaw - currentFacingYaw;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      const facingTarget = isManualHero || !curTarget || Math.abs(yawDiff) <= 0.24;

      let raidChannelP: number | null = null;
      let raidHitFx: {
        chargedSpec: WeaponSpecialAttack | null;
        activeSk: LineageSkillDef | null | undefined;
        combo: number;
        col: number;
        aimYaw: number;
        tx: number;
        ty: number;
        tz: number;
        airSwing?: boolean;
      } | null = null;
      if (!pz) {
        if (!isManualHero && inStrikeReach && a.needReady) {
          a.readyT = rnd(0.45, 0.75);
          a.needReady = 0;
          a.ch = undefined;
          a.ci = 0;
          a.comboPause = 0;
          a.cd = 0;
        } else if (isManualHero) {
          a.needReady = 0;
          a.readyT = 0;
          a.chargeHold = false;
        }
        const raidHeroDt = isManualHero && mcRaid.hitstopT > 0 && (a.swt || 0) > 0 ? 0 : dt;
        a.swt = Math.max(0, (a.swt || 0) - raidHeroDt);
        if (isManualHero && a.swt <= 0 && !a.chargeSeq) {
          mcRaid.combatPhase = 'idle';
          mcRaid.lateRecoveryCancel = false;
          a.phaseSpec = null;
          a.lungeDone = false;
        }
        if ((a.postCombatPauseT || 0) > 0 && a.swt <= 0) {
          a.postCombatPauseT = Math.max(0, (a.postCombatPauseT || 0) - dt);
        }
        if (isManualHero) {
          const defProfRaid = this.getDiscipleDefenseProfile(d);
          const atkSpdRawM = getDiscipleAttackSpeed(d);
          const hasteMulM = 1 / (1 + this.getRuntimeHasteBonus(d.ln, v.hasteT, v.hastePct, v.combatStacks));
          const atkSpdM = {
            ...atkSpdRawM,
            animScale: atkSpdRawM.animScale * hasteMulM,
            intervalScale: atkSpdRawM.intervalScale * hasteMulM,
          };
          a.cd = Math.max(0, (a.cd || 0) - raidHeroDt);
          if ((a.swt || 0) <= 0 && (a.guardT || 0) <= 0 && !a.chargeSeq) {
            a.sectCombatHoldT = Math.max(0, (a.sectCombatHoldT || 0) - dt);
          }
          if (curTarget) this.addCombatTime(d, dt);

          if (mcRaid.reqGuardT > 0 && (a.guardT || 0) <= 0 && (a.guardCd || 0) <= 0 && a.swt <= 0 && !a.chargeSeq) {
            clearManualBuffer(mcRaid);
            a.sectCombatHoldT = 3.0;
            a.guardDur = defProfRaid.guardDur;
            a.guardT = defProfRaid.guardDur;
            a.guardCdMax = defProfRaid.guardCd;
            a.guardCd = defProfRaid.guardCd;
            a.guardFxCd = 0;
            v.lastCombatAt = this.frTime;
            v.guardDur = defProfRaid.guardDur;
            v.guardT = defProfRaid.guardDur;
            v.guardCdMax = defProfRaid.guardCd;
            v.guardCd = defProfRaid.guardCd;
            v.atkMove = { name: '🛡️ ตั้งท่าป้องกัน', t: defProfRaid.guardDur, hv: false };
            if (showMonster && !this.FAR) {
              const gCol = d.ln === 1 ? 0xffd24c : 0x6ce8ff;
              const gKey = `g:${i}`;
              this.world.fx.guardBarrier(p.x, p.y, p.z, gCol, a.grp.rotation.y, defProfRaid.guardDur, gKey);
              this.world.fx.flash(p.x, p.y + 0.48, p.z, gCol, 0.42, 0.16);
              this.cb.sfx('guard_cast', p.x, p.z, { vol: 0.72, pitch: 1.05 });
              this.cb.pop(p.x, p.z, '🛡️ ตั้งท่าป้องกัน!');
            }
          }

          if ((a.guardT || 0) > 0 && a.swt <= 0) {
            v.guardT = a.guardT;
            v.atkMove = { name: '🛡️ ตั้งท่าป้องกัน', t: Math.max(0.25, a.guardT || 0), hv: false };
            const gKey = `g:${i}`;
            if (showMonster && !this.FAR) {
              this.world.fx.syncGuardBarrier(gKey, p.x, p.y, p.z);
            } else {
              this.world.fx.cancelGuardBarrier(gKey);
            }
          } else if (a.chargeSeq && a.swt <= 0) {
            const spec = wProfCombat.specialAttack;
            const nextIdx = (a.chargeStepIdx ?? 0) + 1;
            if (nextIdx < a.chargeSeq.length) {
              const step = a.chargeSeq[nextIdx] as ChargedComboStep;
              const phaseSpec = resolveAttackPhaseSpec(
                step.moveId,
                undefined,
                true,
                nextIdx === a.chargeSeq.length - 1,
                atkSpdM.animScale * 1.12 * step.durMul
              );
              a.chargeStepIdx = nextIdx;
              a.combo = step.moveId;
              a.pendingSkill = null;
              a.pendingCharge = true;
              a.sectCombatHoldT = 3.0;
              a.swD = a.swt = phaseSpec.totalDur;
              a.cd = phaseSpec.totalDur;
              a.phaseSpec = phaseSpec;
              a.lungeDone = false;
              a.drawn = 0;
              mcRaid.combatPhase = 'startup';
              mcRaid.lateRecoveryCancel = false;
              const tag = nextIdx === a.chargeSeq.length - 1 ? `${nextIdx + 1}/${a.chargeSeq.length} ปิดฉาก` : `${nextIdx + 1}/${a.chargeSeq.length}`;
              v.atkMove = { name: `${spec.icon} [${tag}] ${spec.name}`, t: Math.max(a.swt + 0.35, 0.88), hv: true, isCharged: true };
            } else {
              a.chargeSeq = null;
              a.chargeStepIdx = 0;
              a.pendingCharge = false;
              mcRaid.combatPhase = 'idle';
              mcRaid.lateRecoveryCancel = false;
              a.phaseSpec = null;
            }
          } else if (mcRaid.reqSkillT > 0 && a.swt <= 0 && !a.chargeSeq) {
            const skillSlotIdx = mcRaid.reqSkillIdx;
            clearManualBuffer(mcRaid);
            const kit = d.ln >= 0 ? LINEAGE_KITS[d.ln] : null;
            const sk = kit?.actives[skillSlotIdx];
            const cds = (v.skCds ||= [0, 0, 0]);
            if (sk && d.ln >= 0 && d.lv >= sk.unlockLv && (cds[skillSlotIdx] || 0) <= 0) {
              cds[skillSlotIdx] = sk.cd * Math.max(0.52, Math.min(1.25, atkSpdM.skillCdScale));
              const phaseSpec = resolveAttackPhaseSpec(
                sk.moveId,
                sk.slot,
                false,
                sk.slot === 'ult',
                atkSpdM.animScale * this.skillDurationMul(d.ln, sk)
              );
              a.combo = sk.moveId;
              a.pendingSkill = sk;
              a.pendingCharge = false;
              a.sectCombatHoldT = 3.0;
              a.swD = a.swt = phaseSpec.totalDur;
              a.cd = phaseSpec.totalDur;
              a.phaseSpec = phaseSpec;
              a.lungeDone = false;
              a.drawn = 0;
              mcRaid.combatPhase = 'startup';
              mcRaid.lateRecoveryCancel = false;
              mcRaid.aimYaw = aimTargetYaw;
              if (!onSect && showMonster && !this.FAR) {
                const auraCol = a.wFxColor ?? getWeaponFxColor(d) ?? (ti ? TC[ti] : d.ln >= 0 ? LN[d.ln].c : 0xffe07a);
                this.world.fx.flash(p.x, o[1] + 0.52, p.z, auraCol, sk.slot === 'ult' ? 0.85 : 0.52, 0.2);
                this.cb.sfx(this.getLineageSkillSfx(d.ln), p.x, p.z, { vol: 0.78, pitch: sk.slot === 'ult' ? 0.92 : 1.08 });
                if (sk.slot === 'ult') {
                  const auraDur = Math.max(1.28, a.swt + 0.55);
                  this.world.fx.ultimateAura(p.x, o[1], p.z, auraCol, 'ult', aimTargetYaw, auraDur, `u:${i}`);
                  this.cb.sfx('charge_ready', p.x, p.z, { vol: 0.78, pitch: 1.08 });
                }
              }
              v.atkMove = { name: sk.name, t: Math.max(a.swt + 0.25, 0.82), hv: sk.slot === 'ult', skillSlot: sk.slot };
            }
          } else if (mcRaid.reqAtkT > 0 && a.swt <= 0 && a.cd <= 0 && !a.chargeSeq) {
            clearManualBuffer(mcRaid);
            mcRaid.aimYaw = aimTargetYaw;
            if ((a.chg || 0) >= atkSpdM.chargeStacks) {
              a.chg = 0;
              const spec = wProfCombat.specialAttack;
              const chain = pickChargedComboChain(spec.choreo);
              const first = chain[0];
              const phaseSpec = resolveAttackPhaseSpec(
                first.moveId,
                undefined,
                true,
                chain.length <= 1,
                atkSpdM.animScale * 1.12 * first.durMul
              );
              a.chargeSeq = chain;
              a.chargeStepIdx = 0;
              a.combo = first.moveId;
              a.pendingSkill = null;
              a.pendingCharge = true;
              a.sectCombatHoldT = 3.0;
              a.swD = a.swt = phaseSpec.totalDur;
              a.cd = phaseSpec.totalDur;
              a.phaseSpec = phaseSpec;
              a.lungeDone = false;
              a.drawn = 0;
              mcRaid.combatPhase = 'startup';
              mcRaid.lateRecoveryCancel = false;
              v.atkMove = { name: `${spec.icon} [1/${chain.length}] ${spec.name}`, t: Math.max(a.swt + 0.35, 0.88), hv: true, isCharged: true };
              if (showMonster && !this.FAR) {
                const auraCol = a.wFxColor ?? getWeaponFxColor(d) ?? (ti ? TC[ti] : d.ln >= 0 ? LN[d.ln].c : 0xffd24c);
                this.world.fx.ultimateAura(p.x, o[1], p.z, auraCol, 'charge', aimTargetYaw, 1.1, `u:${i}`);
                this.world.fx.flash(p.x, o[1] + 0.56, p.z, auraCol, 0.78, 0.22);
                this.cb.sfx('charge_ready', p.x, p.z, { vol: 0.8, pitch: 1.06 });
                this.cb.pop(p.x, p.z, `⚡ คอมโบชาร์จ! ${spec.name}`);
              }
            } else {
              if (!a.ch || (a.ci || 0) >= a.ch.length) {
                a.ch = pickWeaponCombo(d);
                a.ci = 0;
              }
              const id = a.ch[a.ci!++];
              const isFinisherM = a.ci! >= a.ch.length;
              const phaseSpec = resolveAttackPhaseSpec(
                id,
                undefined,
                false,
                isFinisherM,
                atkSpdM.animScale * 0.94
              );
              a.combo = id;
              a.pendingSkill = null;
              a.pendingCharge = false;
              a.sectCombatHoldT = 3.0;
              a.swD = a.swt = phaseSpec.totalDur;
              a.cd = phaseSpec.totalDur;
              a.phaseSpec = phaseSpec;
              a.lungeDone = false;
              a.drawn = 0;
              mcRaid.combatPhase = 'startup';
              mcRaid.lateRecoveryCancel = false;
              v.atkMove = { name: wProfCombat.moves[id] || (LN_MOVES[d.ln] || LN_MOVES[-1])[id] || 'โจมตี', t: Math.max(a.swt + 0.25, 0.72), hv: id === 2 || id === 4 || id === 5 || isFinisherM };
            }
          }
        } else if (inStrikeReach) {
          const defProfRaid = this.getDiscipleDefenseProfile(d);
          const ziCur = Math.max(0, Math.min(this.IS.length - 1, d.isl));
          const maxHpRaid = Math.max(1, this.maxHpOf(d));
          const bossThreat =
            !!tb &&
            Math.hypot(tb.position.x - p.x, tb.position.z - p.z) <= 3.45 &&
            (tb.userData.atkT || 0) > 0 &&
            !tb.userData.hitDone &&
            (tb.userData.stunT || 0) <= 0;
          const minionWindupCount = al.reduce(
            (cnt, mnM) =>
              Math.hypot(mnM.position.x - p.x, mnM.position.z - p.z) <= 1.75 &&
              (mnM.userData.atkT || 0) > 0 &&
              !mnM.userData.hitDone &&
              (mnM.userData.stunT || 0) <= 0
                ? cnt + 1
                : cnt,
            0
          );
          const lowHp = d.hp < maxHpRaid * 0.55;
          const bossPresent = !!tb;
          const bossHeavyPattern =
            !!tb &&
            (!!tb.userData.isUlt ||
              !!tb.userData.isFin ||
              tb.userData.atkPattern === 'crush' ||
              tb.userData.atkPattern === 'leap');
          const threatWindup =
            (bossThreat && (bossHeavyPattern || d.hp < maxHpRaid * 0.82 || minionWindupCount > 0)) ||
            (minionWindupCount > 0 && (!bossPresent || lowHp || minionWindupCount >= 2));
          if (
            (a.guardT || 0) <= 0 &&
            (a.guardCd || 0) <= 0 &&
            a.swt <= 0 &&
            !a.chargeHold &&
            !a.chargeSeq &&
            (a.jumpT || 0) <= 0 &&
            !onSect &&
            threatWindup
          ) {
            a.guardDur = defProfRaid.guardDur;
            a.guardT = defProfRaid.guardDur;
            a.guardCdMax = defProfRaid.guardCd;
            a.guardCd = defProfRaid.guardCd;
            a.guardFxCd = 0;
            a.readyT = 0;
            a.cd = Math.max(a.cd || 0, 0.15);
            v.lastCombatAt = this.frTime;
            v.guardDur = defProfRaid.guardDur;
            v.guardT = defProfRaid.guardDur;
            v.guardCdMax = defProfRaid.guardCd;
            v.guardCd = defProfRaid.guardCd;
            v.atkMove = {
              name: '🛡️ ตั้งท่าป้องกัน',
              t: defProfRaid.guardDur,
              hv: false,
            };
            if (showMonster && !this.FAR) {
              const gCol = d.ln === 1 ? 0xffd24c : 0x6ce8ff;
              const gKey = `g:${this.world.vs.indexOf(v)}`;
              this.world.fx.guardBarrier(p.x, p.y, p.z, gCol, v.m.rotation.y, defProfRaid.guardDur, gKey);
              this.world.fx.flash(p.x, p.y + 0.48, p.z, gCol, 0.42, 0.16);
              this.cb.sfx('guard_cast', p.x, p.z, { vol: 0.72, pitch: 1.05 });
              this.cb.pop(p.x, p.z, '🛡️ ตั้งท่าป้องกัน!');
            }
          }

          if ((a.readyT || 0) > 0 && !a.chargeHold && (a.guardT || 0) <= 0) {
            a.readyT = Math.max(0, (a.readyT || 0) - dt);
          } else if ((a.guardT || 0) > 0 && a.swt <= 0 && !a.chargeHold) {
            a.readyT = 0;
            a.cd = Math.max(a.cd || 0, 0.12);
            v.guardT = a.guardT;
            v.atkMove = {
              name: '🛡️ ตั้งท่าป้องกัน',
              t: Math.max(0.25, a.guardT || 0),
              hv: false,
            };
            const gKey = `g:${this.world.vs.indexOf(v)}`;
            if (showMonster && !this.FAR) {
              this.world.fx.syncGuardBarrier(gKey, p.x, p.y, p.z);
              a.guardFxCd = (a.guardFxCd || 0) - dt;
              if (a.guardFxCd <= 0) {
                a.guardFxCd = 0.46;
                const gCol = d.ln === 1 ? 0xffd24c : 0x6ce8ff;
                this.world.fx.guardPulseShard(p.x, p.y, p.z, gCol, v.m.rotation.y);
              }
            } else {
              this.world.fx.cancelGuardBarrier(gKey);
            }
            void ziCur;
          } else if (a.chargeSeq && a.swt <= 0) {
            const atkSpdRaw = getDiscipleAttackSpeed(d);
            const hasteMul = 1 / (1 + this.getRuntimeHasteBonus(d.ln, v.hasteT, v.hastePct, v.combatStacks));
            const atkSpd = {
              ...atkSpdRaw,
              animScale: atkSpdRaw.animScale * hasteMul,
              intervalScale: atkSpdRaw.intervalScale * hasteMul,
            };
            const spec = wProfCombat.specialAttack;
            const nextIdx = (a.chargeStepIdx ?? 0) + 1;
            if (nextIdx < a.chargeSeq.length) {
              const step = a.chargeSeq[nextIdx] as ChargedComboStep;
              const M = MV[step.moveId];
              a.chargeStepIdx = nextIdx;
              a.combo = step.moveId;
              a.pendingSkill = null;
              a.pendingCharge = true;
              a.swD = a.swt = M.d * atkSpd.animScale * 1.15 * step.durMul;
              if (!onSect && (a.jumpT || 0) <= 0.06 && step.hop) {
                const jDur = Math.max(0.76, Math.min(1.08, a.swt * 1.1));
                a.jumpDur = jDur;
                a.jumpT = jDur;
                a.jumpH = nextIdx === a.chargeSeq.length - 1 ? 0.78 : 0.56;
                a.jumpType = step.choreo === 'cleave' ? 'slam' : 'leap';
                a.flankA = (a.flankA ?? an) + (a.strafeDir || 1) * rnd(0.18, 0.34);
                a.jumpCd = rnd(5.0, 8.0);
                const col = ti ? TC[ti] : d.ln >= 0 ? LN[d.ln].c : 0xffffff;
                if (showMonster && !this.FAR) {
                  this.world.fx.jumpWind(p.x, o[1] + 0.04, p.z, col, 0.52, 'takeoff');
                  this.cb.sfx('jump', p.x, p.z, { vol: 0.62 });
                }
              }
              a.cd = a.swt;
              a.comboPause = 0;
              a.drawn = 0;
              const tag = nextIdx === a.chargeSeq.length - 1 ? `${nextIdx + 1}/${a.chargeSeq.length} ปิดฉาก` : `${nextIdx + 1}/${a.chargeSeq.length}`;
              v.atkMove = {
                name: `${spec.icon} [${tag}] ${spec.name}`,
                t: Math.max(a.swt + 0.35, 0.88),
                hv: true,
                isCharged: true,
              };
            } else {
              a.chargeSeq = null;
              a.chargeStepIdx = 0;
              a.pendingCharge = false;
              a.comboPause = rnd(1.15, 1.55) * atkSpd.intervalScale;
            }
          } else if (a.chargeHold && a.swt <= 0) {
            a.readyT = 0;
            a.comboPause = 0;
            a.cd = 0;
            const atkSpdRaw = getDiscipleAttackSpeed(d);
            const hasteMul = 1 / (1 + this.getRuntimeHasteBonus(d.ln, v.hasteT, v.hastePct, v.combatStacks));
            const atkSpd = {
              ...atkSpdRaw,
              animScale: atkSpdRaw.animScale * hasteMul,
              intervalScale: atkSpdRaw.intervalScale * hasteMul,
            };
            const spec = wProfCombat.specialAttack;
            const dur = a.chargeDur || this.getChargeHoldDuration(d);
            a.chargeDur = dur;
            a.chargeT = Math.min(dur, (a.chargeT || 0) + dt);
            const pChg = Math.max(0, Math.min(1, a.chargeT / Math.max(0.1, dur)));
            if (showMonster && !this.FAR) {
              a.chargeFxCd = (a.chargeFxCd || 0) - dt;
              if (a.chargeFxCd <= 0) {
                a.chargeFxCd = pChg >= 0.72 ? 0.28 : 0.42;
                raidChannelP = pChg;
              }
            }
            v.atkMove = {
              name: `${spec.icon} ${spec.name}`,
              t: 0.35,
              hv: false,
              isCharging: true,
            };
            if (a.chargeT >= dur && facingTarget) {
              a.chargeHold = false;
              a.chargeT = 0;
              a.chargeDur = 0;
              a.chargeFxCd = 0;
              a.chg = 0;
              const chain = pickChargedComboChain(spec.choreo);
              const first = chain[0];
              const M = MV[first.moveId];
              a.chargeSeq = chain;
              a.chargeStepIdx = 0;
              a.combo = first.moveId;
              a.pendingSkill = null;
              a.pendingCharge = true;
              a.swD = a.swt = M.d * atkSpd.animScale * 1.15 * first.durMul;
              if (!onSect && (a.jumpT || 0) <= 0.06 && first.hop) {
                const jDur = Math.max(0.76, Math.min(1.06, a.swt * 1.08));
                a.jumpDur = jDur;
                a.jumpT = jDur;
                a.jumpH = 0.56;
                a.jumpType = first.choreo === 'cleave' ? 'slam' : 'leap';
                a.flankA = (a.flankA ?? an) + (a.strafeDir || 1) * rnd(0.18, 0.32);
                a.jumpCd = rnd(5.0, 8.0);
                const col = ti ? TC[ti] : d.ln >= 0 ? LN[d.ln].c : 0xffffff;
                if (showMonster && !this.FAR) {
                  this.world.fx.jumpWind(p.x, o[1] + 0.04, p.z, col, 0.52, 'takeoff');
                  this.cb.sfx('jump', p.x, p.z, { vol: 0.62 });
                }
              }
              a.cd = a.swt;
              a.comboPause = 0;
              a.drawn = 0;
              v.atkMove = {
                name: `${spec.icon} [1/${chain.length}] ${spec.name}`,
                t: Math.max(a.swt + 0.35, 0.88),
                hv: true,
                isCharged: true,
              };
              if (showMonster && !this.FAR) {
                const auraCol = a.wFxColor ?? getWeaponFxColor(d) ?? (ti ? TC[ti] : d.ln >= 0 ? LN[d.ln].c : 0xffd24c);
                const totalChargeDur = chain.reduce(
                  (sum, st) => sum + (MV[st.moveId]?.d || 0.5) * atkSpd.animScale * 1.15 * st.durMul,
                  0
                );
                this.world.fx.ultimateAura(
                  p.x,
                  o[1],
                  p.z,
                  auraCol,
                  'charge',
                  aimTargetYaw,
                  Math.max(0.85, Math.min(1.55, totalChargeDur + 0.2)),
                  `u:${i}`
                );
                this.cb.pop(p.x, p.z, `⚡ คอมโบชาร์จ! ${spec.name}`);
              }
            }
          } else {
            const atkSpdRawPre = getDiscipleAttackSpeed(d);
            const hasteMulPre = 1 / (1 + this.getRuntimeHasteBonus(d.ln, v.hasteT, v.hastePct, v.combatStacks));
            const atkSpdPre = {
              ...atkSpdRawPre,
              animScale: atkSpdRawPre.animScale * hasteMulPre,
              intervalScale: atkSpdRawPre.intervalScale * hasteMulPre,
            };
            const readyChargePre = (a.chg || 0) >= atkSpdPre.chargeStacks;
            if (readyChargePre && a.swt <= 0 && !a.pendingCharge && !a.chargeSeq && facingTarget) {
              const spec = wProfCombat.specialAttack;
              const dur = this.getChargeHoldDuration(d);
              a.chargeHold = true;
              a.chargeT = 0.001;
              a.chargeDur = dur;
              a.chargeFxCd = 0;
              a.readyT = 0;
              a.comboPause = 0;
              a.cd = 0;
              v.atkMove = {
                name: `${spec.icon} ${spec.name}`,
                t: dur + 0.35,
                hv: false,
                isCharging: true,
              };
              if (showMonster && !this.FAR) this.cb.pop(p.x, p.z, `⏳ ชาร์จพลัง: ${spec.name}`);
            } else if ((a.postCombatPauseT || 0) > 0) {
              // Brief calm pause after defeating enemy/zone before engaging next target
            } else if ((a.comboPause || 0) > 0) {
              a.comboPause = Math.max(0, (a.comboPause || 0) - dt);
            } else {
              a.cd = Math.max(0, (a.cd || 0) - dt);
              if (a.cd <= 0 && a.swt <= 0 && facingTarget) {
                const atkSpd = atkSpdPre;
                const selfHpPctRaid = maxHpRaid > 0 ? d.hp / maxHpRaid : 1;
                const islMult = this.st.m[d.isl] || 1;
                const curEnemyHpPct = tm
                  ? (() => {
                      const md = this.MN[d.isl]?.[tm.userData.k];
                      return md ? Math.min(1, md.hp / Math.max(1, md.mh * islMult)) : 1;
                    })()
                  : tb
                  ? (() => {
                      const bd = this.bossHP[d.isl]?.[tb.userData.k];
                      const bossMax = Math.max(1, (this.IS[d.isl]?.hp || 1) * islMult);
                      return bd ? Math.min(1, bd.hp / bossMax) : 1;
                    })()
                  : 1;
                const sk = this.pickReadySkill((v.skCds ||= [0, 0, 0]), d.lv, d.ln, atkSpd.skillCdScale, true, {
                  selfHpPct: selfHpPctRaid,
                  minTeamHpPct: team ? Math.min(selfHpPctRaid, team.minHpRatio) : selfHpPctRaid,
                  hasTeamAtkBuff: Boolean(team?.hasAtkBuff || (v.teamAtkBuffT || 0) > 0),
                  hasSelfShield: (v.shieldT || 0) > 0,
                  hasBoss: curTarget === tb && !!tb,
                  enemyCount: al.length + (tb ? 1 : 0),
                  targetHpPct: curEnemyHpPct,
                });
                if (!a.ch || (a.ci || 0) >= a.ch.length) {
                  a.ch = pickWeaponCombo(d);
                  a.ci = 0;
                }
                const id = sk ? sk.moveId : a.ch[a.ci!++];
                const M = MV[id];
                const isEnd = a.ci! >= a.ch.length;
                a.combo = id;
                a.pendingSkill = sk;
                a.pendingCharge = false;
                a.swD = a.swt = M.d * atkSpd.animScale * this.skillDurationMul(d.ln, sk);
                if (!onSect && (a.jumpT || 0) <= 0.06 && sk?.slot === 'ult') {
                  const jDur = Math.max(0.88, Math.min(1.26, a.swt * 1.18));
                  a.jumpDur = jDur;
                  a.jumpT = jDur;
                  a.jumpH = 0.96;
                  a.jumpType = 'slam';
                  a.flankA = (a.flankA ?? an) + (a.strafeDir || 1) * rnd(0.24, 0.44);
                  a.jumpCd = rnd(5.0, 8.0);
                  const col = ti ? TC[ti] : d.ln >= 0 ? LN[d.ln].c : 0xffffff;
                  if (showMonster && !this.FAR) {
                    this.world.fx.jumpWind(p.x, o[1] + 0.04, p.z, col, 0.56, 'takeoff');
                    this.cb.sfx('jump', p.x, p.z, { vol: 0.68 });
                  }
                }
                if (isEnd || sk) {
                  a.cd = a.swt;
                  a.comboPause = a.swt + rnd(1.8, 2.5) * atkSpd.intervalScale;
                } else {
                  a.cd = a.swt + rnd(0.45, 0.72) * atkSpd.intervalScale;
                }
                a.drawn = 0;
                if (!onSect && showMonster && sk?.slot === 'ult') {
                  const auraCol =
                    a.wFxColor ?? getWeaponFxColor(d) ?? (ti ? TC[ti] : d.ln >= 0 ? LN[d.ln].c : 0xffe07a);
                  if (!this.FAR) {
                    const auraDur = Math.max(1.28, a.swt + 0.55);
                    this.world.fx.ultimateAura(
                      p.x,
                      o[1],
                      p.z,
                      auraCol,
                      'ult',
                      aimTargetYaw,
                      auraDur,
                      `u:${i}`
                    );
                    this.cb.sfx('charge_ready', p.x, p.z, { vol: 0.78, pitch: 1.08 });
                  }
                }
                const moveName = sk ? sk.name : wProfCombat.moves[id] || (LN_MOVES[d.ln] || LN_MOVES[-1])[id] || 'โจมตี';
                v.atkMove = {
                  name: moveName,
                  t: Math.max(a.swt + 0.25, 0.82),
                  hv: sk ? sk.slot === 'ult' : id === 2 || id === 4 || id === 5,
                  skillSlot: sk?.slot,
                };
              }
            }
          }
        } else if (a.chargeHold && v.atkMove?.isCharging) {
          v.atkMove.t = Math.max(v.atkMove.t, 0.35);
        }
        const animGroup = getWeaponAnimGroup(d);
        if (a.swt > 0) {
          const pp = 1 - a.swt / (a.swD || 0.4);
          const activeChargeStep = a.pendingCharge && a.chargeSeq ? (a.chargeSeq[a.chargeStepIdx ?? 0] as ChargedComboStep | undefined) : undefined;
          const activeChoreo = activeChargeStep ? activeChargeStep.choreo : wProfCombat.specialAttack.choreo;
          const hitAt =
            (isManualHero ? a.phaseSpec?.hitAt : undefined) ??
            hitPeakOf(a.combo || 0, animGroup, d.ln, a.pendingSkill?.slot, !!a.pendingCharge, activeChoreo);
          const activeEndAt = a.phaseSpec?.activeEndAt ?? Math.min(0.9, hitAt + 0.16);
          if (isManualHero) {
            const phaseNow = evalCombatPhaseFromProgress(pp, hitAt, activeEndAt);
            mcRaid.combatPhase = phaseNow;
            mcRaid.lateRecoveryCancel =
              phaseNow === 'recovery' &&
              (pp - activeEndAt) / Math.max(0.01, 1 - activeEndAt) >= COMBAT_PHYSICS_CONFIG.LATE_RECOVERY_DASH_CANCEL_FRAC;
            if (phaseNow === 'active' && !a.lungeDone) {
              a.lungeDone = true;
              const yawLunge = mcRaid.aimYaw ?? a.grp.rotation.y;
              const inAirRaid = mcRaid.jumpY > 0.005 || mcRaid.jumpT > 0;
              const lungeSpd = (a.phaseSpec?.lungeSpeed ?? 2.35) * (inAirRaid ? 0.55 : 1);
              a.rvx = Math.sin(yawLunge) * lungeSpd;
              a.rvz = Math.cos(yawLunge) * lungeSpd;
            }
          }
          if (pp >= hitAt && !a.drawn) {
            a.drawn = 1;
            const zi = Math.max(0, Math.min(this.IS.length - 1, d.isl));
            const isFinisher = (a.ci || 0) >= (a.ch?.length || 1);
            const activeSk = a.pendingSkill;
            const isChargedHit = !!a.pendingCharge;
            const isChargeFinisher = !!(isChargedHit && (!a.chargeSeq || (a.chargeStepIdx ?? 0) >= a.chargeSeq.length - 1));
            const chargedSpec = isChargedHit ? { ...wProfCombat.specialAttack, choreo: activeChoreo } : null;
            const atkSpdHit = getDiscipleAttackSpeed(d);
            if (isChargedHit) {
              if (!a.chargeSeq) {
                a.chg = 0;
                a.pendingCharge = false;
              }
            } else if (!activeSk) {
              a.chg = Math.min(atkSpdHit.chargeStacks, (a.chg || 0) + 1);
            }
            const isRaidBossTarget = curTarget === tb;
            const strikeMaxReach =
              (activeSk || chargedSpec ? rangeInfoRaid.chargedRange : rangeInfoRaid.effectiveRange) +
              (isRaidBossTarget ? rangeInfoRaid.bossBonus : 0.12);
            const hitInReach = !isManualHero || (!!curTarget && distToTarget <= strikeMaxReach);
            if (hitInReach) {
              if (isManualHero) {
                triggerManualHitstop(
                  mcRaid,
                  a.phaseSpec?.hitstopFrames ?? COMBAT_PHYSICS_CONFIG.HITSTOP_LIGHT_FRAMES
                );
              }
              this.applyDiscipleStrike(
                v,
                d,
                a.combo || 0,
                isFinisher,
                curTarget || tm || tb || bp || mt,
                zoneAllRaiders[zi] || [],
                activeSk,
                chargedSpec,
                activeChargeStep?.dmgRatio,
                isChargeFinisher
              );
            } else if (activeSk) {
              const catP = getWeaponCategoryPerk(getDiscipleWeaponCategory(d));
              if (activeSk.selfHealPct) {
                const gain = mhp * activeSk.selfHealPct * catP.healMul;
                d.hp = Math.min(mhp, d.hp + gain);
                if (gain >= 1) this.cb.pop(p.x, p.z, `💚+${Math.round(gain)}`);
              }
              if (activeSk.shieldSec) v.shieldT = Math.max(v.shieldT || 0, activeSk.shieldSec);
              if (activeSk.transformSec) {
                v.hulkFormT = Math.max(v.hulkFormT || 0, activeSk.transformSec);
                v.hulkScale = activeSk.transformScale || 1.52;
                this.cb.pop(p.x, p.z, '💚 แปลงร่างยักษ์มรกต!');
                if (showMonster && !this.FAR) {
                  this.world.fx.statusProcFx('hulkTransform', p.x, o[1] + 0.5, p.z, 1.15);
                  this.cb.sfx('proc_hulk', p.x, p.z, { vol: 0.92 });
                }
              }
            }
            if (showMonster && !this.FAR) {
              const hv = a.combo === 2 || a.combo === 4;
              const col = ti ? TC[ti] : d.ln >= 0 ? LN[d.ln].c : 0xffffff;
              const aimYaw = hitInReach ? Math.atan2(tx - p.x, tz - p.z) : a.grp.rotation.y;
              const raidRingR = chargedSpec || activeSk ? rangeInfoRaid.chargedRange : rangeInfoRaid.effectiveRange;
              const raidMissDist = rangeInfoRaid.isRanged ? 1.45 : Math.max(0.45, raidRingR * 0.62);
              const fxTx = hitInReach ? tx : p.x + Math.sin(aimYaw) * raidMissDist;
              const fxTz = hitInReach ? tz : p.z + Math.cos(aimYaw) * raidMissDist;
              const isRaidAirSwing = !hitInReach;
              if (chargedSpec) {
                const cIdx = (a.chargeStepIdx ?? 0) + 1;
                const cTot = a.chargeSeq?.length ?? 1;
                const cTag = cTot > 1 ? (isChargeFinisher ? `[${cIdx}/${cTot} ปิดฉาก!]` : `[${cIdx}/${cTot}]`) : '[ชุดพิเศษ]';
                this.cb.dmg(p.x, p.y + 1.18, p.z, `${chargedSpec.icon} ${cTag} ${chargedSpec.name}`, 'skill');
                if (cIdx === 1) this.cb.onShake(0.07);
                else if (isChargeFinisher) this.cb.onShake(0.14);
                raidHitFx = { chargedSpec, activeSk: null, combo: a.combo || 0, col, aimYaw, tx: fxTx, ty: o[1], tz: fxTz, airSwing: isRaidAirSwing };
              } else {
                if (activeSk) {
                  const tag =
                    activeSk.slot === 'ult'
                      ? '🔥 [อันติ]'
                      : `[ทักษะ ${activeSk.badge}]`;
                  this.cb.dmg(p.x, p.y + 1.15, p.z, `${tag} ${activeSk.name}`, 'skill');
                } else if (v.atkMove && (hv || a.combo === 5 || isFinisher)) {
                  this.cb.dmg(p.x, p.y + 1.1, p.z, `⚡ ${v.atkMove.name}`, 'skill');
                }
                if (activeSk?.slot === 'ult') {
                  this.cb.onShake(0.16);
                } else if (activeSk?.slot === 's2') {
                  this.cb.onShake(0.09);
                } else if (activeSk) {
                  this.cb.onShake(0.055);
                } else if ((isManualHero && hitInReach) || hv || a.combo === 5 || isFinisher) {
                  this.cb.onShake(hitInReach ? (a.phaseSpec?.shakeAmt ?? 0.045) : 0.025);
                }
                raidHitFx = { chargedSpec: null, activeSk, combo: a.combo || 0, col, aimYaw, tx: fxTx, ty: o[1], tz: fxTz, airSwing: isRaidAirSwing };
                if (!activeSk && (a.chg || 0) >= atkSpdHit.chargeStacks) {
                  this.cb.sfx('charge_ready', p.x, p.z, { vol: 0.56, pitch: 1.24 });
                  this.cb.pop(p.x, p.z, `🔮 สแตกครบ (${a.chg}/${atkSpdHit.chargeStacks})`);
                }
              }
            }
          }
        }
      }

      v.m.visible = false;
      const rSpd = Math.hypot(a.rvx || 0, a.rvz || 0);
      const wantFaceMove = isManualHero
        ? (rSpd > 0.06 || mcRaid.turnLagT > 0) && (a.swt || 0) <= 0.01
        : onSect ||
          !!a.lp ||
          lpWalkEdge ||
          (!curTarget && far) ||
          (far && dd > 1.35 && rSpd > 0.25 && (a.jumpT || 0) <= 0 && (a.swt || 0) <= 0 && !inStrikeReach);
      const waitScanYaw = Math.atan2(o[0] - p.x, o[2] - p.z) + Math.sin(k * 0.85 + i * 2.1) * 0.24;
      const runYaw = isManualHero
        ? mcRaid.turnLagT > 0 && Math.hypot(mcRaid.moveX, mcRaid.moveZ) > 0.04
          ? Math.atan2(mcRaid.moveX, mcRaid.moveZ)
          : Math.atan2(moveUx || 0, moveUz || 1)
        : lpWalkEdge && !far
        ? Math.atan2(tgx - p.x, tgz - p.z)
        : !curTarget && !far
        ? waitScanYaw
        : Math.atan2(moveUx || dx, moveUz || dz);
      const desiredRotY = isManualHero
        ? (a.swt || 0) > 0.01
          ? mcRaid.aimYaw ?? aimTargetYaw
          : wantFaceMove
          ? runYaw
          : a.grp.rotation.y
        : wantFaceMove
        ? runYaw
        : !curTarget && !far
        ? waitScanYaw
        : aimTargetYaw;
      turn(a.grp, desiredRotY, 1 - Math.exp(-(isManualHero && mcRaid.turnLagT > 0 ? 20 : inStrikeReach && !facingTarget ? 14 : 10) * dt));
      const hMulRaid = stepHulkRigVisual(v, a, dt, 0.37);
      if (this.FAR) {
        a.grp.visible = false;
        if (a.tur) a.tur.visible = false;
        const lg = this.lodOf(a, d.ln < 0 ? 0xf4e8d0 : LN[d.ln].c);
        lg.visible = !onSect ? showMonster : showSect;
        lg.position.copy(p);
        lg.rotation.y = a.grp.rotation.y;
        continue;
      }
      if (a.lod) a.lod.visible = false;
      const h = a;
      h.grp.visible = !onSect ? showMonster : showSect;
      h.grp.position.copy(p);
      h.landT = Math.max(0, (h.landT || 0) - dt);
      if (!h.grp.visible) {
        if (h.bar) h.bar.visible = false;
        if (h.tur) h.tur.visible = false;
        this.world.fx.cancelUltimateAura(`u:${i}`);
        continue;
      }
      if (h.bar) h.bar.visible = true;
      const raidManualInCombat =
        !isManualHero ||
        (h.swt || 0) > 0 ||
        (h.guardT || 0) > 0 ||
        !!a.chargeSeq ||
        (h.sectCombatHoldT || 0) > 0;
      if (h.sw) h.sw.visible = raidManualInCombat;
      if (h.swL) h.swL.visible = raidManualInCombat;
      this.toolOf(h, '');

      const turRaid = syncTacticianTurret(
        this.scene,
        h,
        d,
        p.x,
        o[1],
        p.z,
        tx,
        tz,
        showMonster && !onSect,
        (v.turretOverdriveT || 0) > 0,
        dt,
        { scale: 1, offsetX: -0.9, offsetZ: 0.7, kickDist: 0.14, isTower: false }
      );
      if (turRaid) {
        // สายค่ายกล (ln === 4) ป้อมกลยิงรัวเสริมระหว่างติด Overdrive
        if (!pz && !onSect && (v.turretOverdriveT || 0) > 0 && curTarget && !d.ko) {
          v.turretFireCd = (v.turretFireCd || 0) - dt;
          if (v.turretFireCd <= 0) {
            v.turretFireCd = 0.65;
            const ziTur = Math.max(0, Math.min(this.IS.length - 1, d.isl));
            const zoneScaleT = this.st.m[ziTur] || 1;
            const spPow = this.getSkillPowerStat(d);
            const tBuff = (zoneAllRaiders[ziTur] || []).some((r) => (r.teamAtkBuffT || 0) > 0) ? 1.28 : 1;
            const hitMinionT = (this.MN[ziTur] || []).filter((m) => m.hp > 0);
            const hitBossT = (this.bossHP[ziTur] || []).filter((b) => b.hp > 0);
            if (hitMinionT.length > 0 && (d.fm || !hitBossT.length)) {
              const tgtM = hitMinionT[0];
              const isEl = (tgtM.k & 1) === 1;
              const mDef = ((isEl ? 22 : 12) + ziTur * 16) * zoneScaleT * (1 - ((tgtM.armorBreakT || 0) > 0 ? tgtM.armorBreakPct || 0 : 0));
              const vulnM = 1 + ((tgtM.vulnT || 0) > 0 ? tgtM.vulnPct || 0 : 0);
              const tDmg = Math.max(1, spPow * 0.42 * tBuff * this.bfm(d) * (450 / (450 + mDef * 0.6)) * vulnM);
              const dealt = Math.min(tgtM.hp, tDmg);
              tgtM.hp = Math.max(0, tgtM.hp - tDmg);
              tgtM.lastCombatT = this.frTime;
              this.addCombatDmg(d, dealt);
              if (tgtM.hp <= 0) {
                tgtM.rs = getMinionRespawnSec(ziTur);
                this.recordSectProgress('slay', 1);
              }
              h.turRecoil = 1;
              if (showMonster && !this.FAR) {
                this.world.fx.bolt(turRaid.position.x, o[1] + 0.3, turRaid.position.z, tx, o[1] + 0.4, tz, 0xffcf48, 0.055, 19, false, { kind: 'cannon' });
                if (ziTur === this.vi) this.cb.dmg(tx, o[1] + 0.85, tz, `⚙️${Math.round(tDmg).toLocaleString('en')}`, 'skill');
              }
            } else if (hitBossT.length > 0) {
              const tgtB = hitBossT[0];
              const bDef = (32 + ziTur * 28) * zoneScaleT * (1 - ((tgtB.armorBreakT || 0) > 0 ? tgtB.armorBreakPct || 0 : 0));
              const vulnB = 1 + ((tgtB.vulnT || 0) > 0 ? tgtB.vulnPct || 0 : 0);
              const tDmg = Math.max(1, spPow * 0.45 * tBuff * this.bfm(d) * (450 / (450 + bDef * 0.6)) * vulnB);
              const dealt = Math.min(tgtB.hp, tDmg);
              tgtB.hp -= tDmg;
              tgtB.lastCombatT = this.frTime;
              this.addCombatDmg(d, dealt);
              h.turRecoil = 1;
              if (showMonster && !this.FAR) {
                this.world.fx.bolt(turRaid.position.x, o[1] + 0.3, turRaid.position.z, tx, o[1] + 0.8, tz, 0xffcf48, 0.06, 19, false, { kind: 'cannon' });
                if (ziTur === this.vi) this.cb.dmg(tx, o[1] + 1.45, tz, `⚙️${Math.round(tDmg).toLocaleString('en')}`, 'skill');
              }
              if (this.bossHP[ziTur].every((b) => b.hp <= 0 && b.rs === 0)) {
                this.handleBossDefeated(ziTur);
              }
            }
          }
        }
      }

      const activeMoveBlend =
        (far || rSpd > 0.06) && (a.jumpT || 0) <= 0 && ((h.swt || 0) <= 0 || isManualHero)
          ? Math.min(1, rSpd / 0.56)
          : 0;
      a.rwb = (a.rwb || 0) + (activeMoveBlend - (a.rwb || 0)) * (1 - Math.exp(-12 * dt));
      a.rph = (a.rph == null ? i : a.rph) + dt * (6.8 * Math.max(0.5, rSpd)) * (0.55 + 0.45 * (a.rwb || 0));
      const animGroup = getWeaponAnimGroup(d);
      const activeStepR =
        h.pendingCharge && h.chargeSeq
          ? (h.chargeSeq[h.chargeStepIdx ?? 0] as ChargedComboStep | undefined)
          : undefined;
      const raidSurf = this.resolveManualSurfaceAt(p.x, p.z);
      const raidAirHeight =
        raidSurf && raidSurf.kind !== 'raid_locked' ? Math.max(0, p.y - raidSurf.y) : null;
      const pGhost = p as GhostVector3;
      const raidIdleMode =
        !tt && !far && !isManualHero
          ? 'meditate'
          : tt || isManualHero
          ? (h.readyT || 0) > 0.18
            ? 'waiting'
            : 'guard'
          : 'walk_only';
      const raidAnimOut = stepCombatAvatarAnimation({
        rig: h,
        d,
        pzHost: h,
        time: k,
        dt,
        seedIdx: i,
        posX: p.x,
        posZ: p.z,
        baseScale: 0.37,
        hulkMul: hMulRaid,
        speed: rSpd,
        moving: far || rSpd > 0.06,
        walkBlend: a.rwb || 0,
        walkPhase: a.rph,
        animGroup,
        weaponStyle: h.wStyle ?? wProfCombat.style,
        defaultChoreo: wProfCombat.specialAttack.choreo,
        showWeapon: raidManualInCombat,
        airHeight: raidAirHeight,
        idleMode: raidIdleMode,
        readyT: h.readyT || 0,
        landT: h.landT || 0,
        jumpT: a.jumpT || 0,
        jumpDur: a.jumpDur || 0.96,
        jumpType: a.jumpType || 'leap',
        strafeDir: a.strafeDir || 1,
        isManual: isManualHero,
        mc: mcRaid,
        crossLeap: a.lp,
        lpCoilT: a.lpCoilT || 0,
        lpWalkEdge,
        ghostT: pGhost.ghost || 0,
        ghostDur: pGhost.ghostDur || 1.05,
        swt: h.swt || 0,
        swD: h.swD || 0.4,
        moveId: h.combo || 0,
        skillSlot: h.pendingSkill?.slot,
        isCharged: !!h.pendingCharge,
        poseChoreo: activeStepR?.choreo ?? wProfCombat.specialAttack.choreo,
        guardT: h.guardT || 0,
        guardDur: h.guardDur || 1.0,
        guardDeflectT: h.guardDeflectT || 0,
        chargeHold: !!h.chargeHold,
        chargeT: h.chargeT || 0,
        chargeDur: h.chargeDur || 3.4,
        inStrikeReach,
        dodgeT: h.dodgeT || 0,
        dodgeDur: h.dodgeDur || 0.38,
        dodgeDir: h.dodgeDir || 1,
        far,
      });
      if (raidAnimOut.isMeditating) {
        if (!h.wt) {
          h.wt = 1;
          if (showMonster) this.cb.pop(p.x, p.z, '🧘 โคจรลมปราณ');
        }
        if (showMonster && !this.FAR && Math.random() < dt * 2.4) {
          const wCol = d.ln >= 0 ? LN[d.ln].c : 0x9ad8ff;
          const ang = Math.random() * Math.PI * 2;
          this.world.fx.qiWisp(
            p.x + Math.cos(ang) * 0.24,
            p.y + 0.14 + Math.max(0, Math.sin(k * 1.75 + i * 1.45)) * 0.06,
            p.z + Math.sin(ang) * 0.24,
            wCol,
            0.85,
            0.42
          );
        }
      } else if (tt || isManualHero) {
        h.wt = 0;
      }
      if (showMonster && !onSect && !this.FAR) {
        this.world.fx.syncUltimateAura(`u:${i}`, p.x, o[1], p.z, dt);
      } else {
        this.world.fx.cancelUltimateAura(`u:${i}`);
      }
      if (showMonster && raidChannelP !== null) {
        this.emitChargeChannelFx(d, h, p.x, p.y, p.z, raidChannelP, true);
      }
      if (showMonster && raidHitFx) {
        if (raidHitFx.chargedSpec) {
          this.emitChargedWeaponFx(d, h, p.x, p.y, p.z, raidHitFx.tx, raidHitFx.ty, raidHitFx.tz, raidHitFx.aimYaw, raidHitFx.chargedSpec, true, !!raidHitFx.airSwing);
        } else {
          this.emitCombatFx(d, h, p.x, p.y, p.z, raidHitFx.tx, raidHitFx.ty, raidHitFx.tz, raidHitFx.aimYaw, raidHitFx.combo, raidHitFx.col, raidHitFx.activeSk, true, !!raidHitFx.airSwing);
        }
      }
      if (h.bar) h.bar.visible = false;
    }

    stepRaidMonstersAndSeparationHelper(
      this.getRaidRuntimeContext(),
      dt,
      k,
      pz,
      showSect,
      showMonster,
      showArena,
      zoneRaiders,
      zoneKoDisciples,
      islandCols
    );
  }

  public tg(): number[] {
    const p = this.IS[Math.min(this.vi, this.IS.length - 1)].p;
    return [p[0], p[1], p[2]];
  }

  /* ===== Eternal Island Open Combat Arena (เกาะนิรันดร์) ===== */
  private getEternalArenaScaleLv(): number {
    const active = this.el_();
    if (!active.length) return 1;
    let sumLv = 0;
    for (const v of active) sumLv += v.sx?.lv || 1;
    const avgLv = sumLv / active.length;
    return Math.max(1, Math.round(avgLv * 0.85));
  }

  private getTowerRuntimeContext(): TowerRuntimeContext {
    return {
      scene: this.scene,
      world: this.world,
      st: this.st,
      v: this.v,
      FAR: this.FAR,
      frTime: this.frTime,
      hasRaidIslands: this.IS.length > 0,
      towerPagoda: this.towerPagoda,
      towerRun: this.towerRun,
      towerArenaParties: this.towerArenaParties,
      towerArenaEnemies: this.towerArenaEnemies,
      towerWantRaid: this.towerWantRaid,
      towerSlainOpts: this._towerSlainOpts,
      cb: this.cb,
      mkAv: (v) => this.mkAv(v),
      toolOf: (rig, kind) => this.toolOf(rig, kind),
      lodOf: (rig, col) => this.lodOf(rig, col),
      eid: (v) => this.eid(v),
      cp: (d) => this.cp(d),
      maxHpOf: (d) => this.maxHpOf(d),
      getEffectiveStats: (d) => this.getEffectiveStats(d),
      getCombatAtkStat: (d, eff) => this.getCombatAtkStat(d, eff),
      getSkillPowerStat: (d, eff) => this.getSkillPowerStat(d, eff),
      getDiscipleDefenseProfile: (d) => this.getDiscipleDefenseProfile(d),
      bfDmgTakenMul: (d) => this.bfDmgTakenMul(d),
      stepManualWarpPose: (v, d, rig, dt, time, vsIdx, isTower, warpCast) =>
        this.stepManualWarpPose(v, d, rig, dt, time, vsIdx, isTower, warpCast),
      resolveManualSurfaceAt: (x, z) => this.resolveManualSurfaceAt(x, z),
      getTowerState: () => this.getTowerState(),
      getTowerBonus: () => this.getTowerBonus(),
      getTowerFreeCandidateIndices: () => this.getTowerFreeCandidateIndices(),
      pushTowerLog: (text, tone) => this.pushTowerLog(text, tone),
      advanceDiscipleQuest: (v, kind, amount) => this.advanceDiscipleQuest(v, kind, amount),
      grantDiscipleExp: (v, amount) => this.grantDiscipleExp(v, amount),
      autoLootAndEquipGear: (gear, prefMember, opts) => this.autoLootAndEquipGear(gear, prefMember, opts),
      addEnhanceLuckTokens: (n) => this.addEnhanceLuckTokens(n),
      addLineageScrolls: (n) => this.addLineageScrolls(n),
      recordSectProgress: (kind, amount) => this.recordSectProgress(kind, amount),
      zoneGo: (d) => this.zoneGo(d),
      addCombatDmg: (d, amount) => this.addCombatDmg(d, amount),
      addCombatHeal: (d, amount) => this.addCombatHeal(d, amount),
      addCombatTaken: (d, amount) => this.addCombatTaken(d, amount),
      triggerTowerDiscipleKo: (vsIdx) => this.triggerTowerDiscipleKo(vsIdx),
      nextTowerSpawnSeq: () => this.towerSpawnSeq++,
      setTowerArenaParties: (parties) => {
        this.towerArenaParties = parties;
      },
      ensureTowerWaveInitialized: () => this.ensureTowerWaveInitialized(),
      spawnEternalEnemyVisual: (e, isRespawn, spawnAt) => this.spawnEternalEnemyVisual(e, isRespawn, spawnAt),
      returnSingleTowerDisciple: (vsIdx, destSt, retIdx) => this.returnSingleTowerDisciple(vsIdx, destSt, retIdx),
      addCombatTime: (d, sec) => this.addCombatTime(d, sec),
      applySkillDebuffsToTarget: (target, sk, dotBasePower, targetMaxHp, isBoss, ownerVsIdx, popX, popY, popZ, canShowPop, onStun) =>
        this.applySkillDebuffsToTarget(target, sk, dotBasePower, targetMaxHp, isBoss, ownerVsIdx, popX, popY, popZ, canShowPop, onStun),
      bfCritBonus: (d) => this.bfCritBonus(d),
      bfExpMul: (d) => this.bfExpMul(d),
      bfm: (d) => this.bfm(d),
      clampManualFlightBounds: (p, vel) => this.clampManualFlightBounds(p, vel),
      emitChargeChannelFx: (d, a, px, py, pz, p, isRaid) => this.emitChargeChannelFx(d, a, px, py, pz, p, isRaid),
      emitChargedWeaponFx: (d, a, px, py, pz, tx, ty, tz, yaw, spec, isRaid, airSwing) =>
        this.emitChargedWeaponFx(d, a, px, py, pz, tx, ty, tz, yaw, spec, isRaid, airSwing),
      emitCombatFx: (d, a, px, py, pz, tx, ty, tz, yaw, moveId, col, sk, isRaid, airSwing) =>
        this.emitCombatFx(d, a, px, py, pz, tx, ty, tz, yaw, moveId, col, sk, isRaid, airSwing),
      getBerserkScale: (ln, hp, maxHp) => this.getBerserkScale(ln, hp, maxHp),
      getChargeHoldDuration: (d) => this.getChargeHoldDuration(d),
      getCombatStackBonuses: (ln, combatStacks) => this.getCombatStackBonuses(ln, combatStacks),
      getLineageSkillSfx: (ln) => this.getLineageSkillSfx(ln),
      getRuntimeHasteBonus: (ln, hasteT, hastePct, combatStacks) => this.getRuntimeHasteBonus(ln, hasteT, hastePct, combatStacks),
      getSkinState: () => this.getSkinState(),
      isDiscipleRitualLocked: (v) => this.isDiscipleRitualLocked(v),
      pickReadySkill: (cds, lv, ln, spdScale, triggerCooldown, ctx) =>
        this.pickReadySkill(cds, lv, ln, spdScale, triggerCooldown, ctx),
      skillDurationMul: (ln, sk) => this.skillDurationMul(ln, sk),
    };
  }

  private getRaidRuntimeContext(): RaidRuntimeContext {
    return {
      scene: this.scene,
      world: this.world,
      st: this.st,
      IS: this.IS,
      MN: this.MN,
      bossHP: this.bossHP,
      bms: this.bms,
      mnm: this.mnm,
      MG: this.MG,
      mgHandle: this.mgHandle,
      towerPagoda: this.towerPagoda,
      towerRun: this.towerRun,
      towerArenaParties: this.towerArenaParties,
      towerArenaEnemies: this.towerArenaEnemies,
      retiredSteles: this.retiredSteles,
      v: this.v,
      vi: this.vi,
      FAR: this.FAR,
      frTime: this.frTime,
      raidBossSlainOpts: this._raidBossSlainOpts,
      raidMinionSlainOpts: this._raidMinionSlainOpts,
      cb: this.cb,
      eid: (v) => this.eid(v),
      lodOf: (rig, col) => this.lodOf(rig, col),
      buildRiftChannelGroup: (c) => this.buildRiftChannelGroup(c),
      poseRiftChannel: (a, dt, k, idx, chanFrac, fromProne) => this.poseRiftChannel(a, dt, k, idx, chanFrac, fromProne),
      poseRiftEnter: (a, dt, enterFrac) => this.poseRiftEnter(a, dt, enterFrac),
      disposeKr: (v) => this.disposeKr(v),
      koWarp: (v) => this.koWarp(v),
      pushTowerLog: (text, tone) => this.pushTowerLog(text, tone),
      addCombatDmg: (d, amount) => this.addCombatDmg(d, amount),
      addCombatHeal: (d, amount) => this.addCombatHeal(d, amount),
      advanceDiscipleQuest: (v, kind, amount, islIdx) => this.advanceDiscipleQuest(v, kind, amount, islIdx),
      applySkillDebuffsToTarget: (target, sk, dotBasePower, targetMaxHp, isBoss, ownerVsIdx, popX, popY, popZ, canShowPop, onStun) =>
        this.applySkillDebuffsToTarget(target, sk, dotBasePower, targetMaxHp, isBoss, ownerVsIdx, popX, popY, popZ, canShowPop, onStun),
      autoLootAndEquipGear: (gear, prefMember, opts) => this.autoLootAndEquipGear(gear, prefMember, opts),
      bfCritBonus: (d) => this.bfCritBonus(d),
      bfExpMul: (d) => this.bfExpMul(d),
      bfm: (d) => this.bfm(d),
      dmul: () => this.dmul(),
      gmul: () => this.gmul(),
      getExpMult: () => this.getExpMult(),
      getBerserkScale: (ln, hp, maxHp) => this.getBerserkScale(ln, hp, maxHp),
      getCombatAtkStat: (d, eff) => this.getCombatAtkStat(d, eff),
      getCombatStackBonuses: (ln, combatStacks) => this.getCombatStackBonuses(ln, combatStacks),
      getEffectiveStats: (d) => this.getEffectiveStats(d),
      getSkillPowerStat: (d, eff) => this.getSkillPowerStat(d, eff),
      grantDiscipleExp: (v, amount) => this.grantDiscipleExp(v, amount),
      handleBossDefeated: (i) => this.handleBossDefeated(i),
      maxHpOf: (d) => this.maxHpOf(d),
      recordSectProgress: (kind, amount) => this.recordSectProgress(kind, amount),
      kn: (v, x, attacker) => this.kn(v, x, attacker),
      setEternalEnemyVisualFade: (root, opacityMul, emissiveHex, emissiveBoost, cachedMats) =>
        this.setEternalEnemyVisualFade(root, opacityMul, emissiveHex, emissiveBoost, cachedMats),
    };
  }

  private pickEternalArenaSpot(cx: number, cz: number, minR: number, maxR: number, avoidX?: number, avoidZ?: number): { x: number; z: number } {
    return pickEternalArenaSpotHelper(cx, cz, minR, maxR, avoidX, avoidZ);
  }

  private getEternalDuelAnchor(slotIdx: number, cx: number, cz: number): { x: number; z: number; ang: number } {
    return getEternalDuelAnchorHelper(slotIdx, cx, cz);
  }

  private getEternalJumpLandingPoint(slotIdx: number, cx: number, cz: number): { x: number; z: number; flyAng: number } {
    return getEternalJumpLandingPointHelper(slotIdx, cx, cz);
  }

  private getEternalWalkInPoint(tx: number, tz: number, landYaw: number, cx: number, cz: number): { x: number; z: number } {
    return getEternalWalkInPointHelper(tx, tz, landYaw, cx, cz);
  }

  private prepareEternalEnemyMaterials(root: THREE.Object3D): MonsterFadeMatEntry[] {
    return prepareMonsterFadeMaterials(root);
  }

  private setEternalEnemyVisualFade(
    root: THREE.Object3D,
    opacityMul: number,
    emissiveHex?: number,
    emissiveBoost = 0,
    cachedMats?: MonsterFadeMatEntry[]
  ): void {
    applyMonsterVisualFade(root, opacityMul, emissiveHex, emissiveBoost, cachedMats);
  }

  private spawnEternalEnemyVisual(
    e: TowerEnemyRuntime,
    isRespawn = false,
    spawnAt?: { x: number; z: number; faceX: number; faceZ: number; introFadeSec?: number }
  ): void {
    const oldIdx = this.towerArenaEnemies.findIndex(
      (ev) => ev.id === e.id || (ev.slotIdx === e.slotIdx && !ev.despawnMode)
    );
    if (oldIdx >= 0) {
      const old = this.towerArenaEnemies[oldIdx];
      this.scene.remove(old.mesh);
      this.world.fx.disposeObjectTree(old.mesh);
      this.towerArenaEnemies.splice(oldIdx, 1);
    }

    const cx = this.towerPagoda.position[0];
    const cz = this.towerPagoda.position[2];
    const surfY = this.towerPagoda.getSurfaceY();
    const arenaMaxR = 3.05;
    const mesh = buildMonsterGroupMesh(e.group, e.colorHex, e.isElite, e.isBoss, e.powerTier);
    const fadeMats = this.prepareEternalEnemyMaterials(mesh);
    const baseScale = (e.isBoss ? 0.54 : e.isElite ? 0.45 : 0.37) * (1 + e.scaleBonus);
    const introDur = spawnAt?.introFadeSec ?? 0.52;
    mesh.scale.setScalar(introDur > 0 ? baseScale * 0.24 : baseScale);
    if (introDur > 0) {
      this.setEternalEnemyVisualFade(mesh, 0.16, e.colorHex, 0.45, fadeMats);
    }

    let ex: number;
    let ez: number;
    let initYaw: number;
    let patrolTgt: { x: number; z: number };

    if (spawnAt) {
      ex = spawnAt.x;
      ez = spawnAt.z;
      initYaw = Math.atan2(spawnAt.faceX - ex, spawnAt.faceZ - ez);
      patrolTgt = { x: spawnAt.faceX, z: spawnAt.faceZ };
    } else {
      const anchor = this.getEternalDuelAnchor(e.slotIdx, cx, cz);
      const pairedPv = e.duelVsIdx != null ? this.towerArenaParties.find((p) => p.vsIdx === e.duelVsIdx) : undefined;
      ex = anchor.x + Math.cos(anchor.ang) * (e.duelVsIdx != null ? 0.48 : 0.25);
      ez = anchor.z + Math.sin(anchor.ang) * (e.duelVsIdx != null ? 0.48 : 0.25);
      if (pairedPv) {
        const fwdX = Math.sin(pairedPv.yaw);
        const fwdZ = Math.cos(pairedPv.yaw);
        ex = pairedPv.x + fwdX * 1.2;
        ez = pairedPv.z + fwdZ * 1.2;
      } else if (isRespawn) {
        ex += rnd(-0.35, 0.35);
        ez += rnd(-0.35, 0.35);
      }
      for (let pass = 0; pass < 3; pass++) {
        for (const pv of this.towerArenaParties) {
          const dx = ex - pv.x;
          const dz = ez - pv.z;
          const d = Math.hypot(dx, dz);
          const minSep = e.isBoss ? 1.15 : 0.96;
          if (d < minSep) {
            if (d < 1e-4) {
              const ang = (e.slotIdx * 1.9 + pass * 0.7) % (Math.PI * 2);
              ex += Math.cos(ang) * minSep;
              ez += Math.sin(ang) * minSep;
            } else {
              ex = pv.x + (dx / d) * minSep;
              ez = pv.z + (dz / d) * minSep;
            }
          }
        }
        const rFromC = Math.hypot(ex - cx, ez - cz);
        if (rFromC > arenaMaxR) {
          ex = cx + ((ex - cx) / rFromC) * arenaMaxR;
          ez = cz + ((ez - cz) / rFromC) * arenaMaxR;
        }
      }
      patrolTgt = pairedPv ? { x: pairedPv.x, z: pairedPv.z } : this.pickEternalArenaSpot(cx, cz, 0.35, 2.2, ex, ez);
      initYaw = Math.atan2(patrolTgt.x - ex, patrolTgt.z - ez);
    }

    const ey = surfY + e.hoverY;
    mesh.position.set(ex, ey, ez);
    mesh.rotation.y = initYaw;
    mesh.visible = this.v !== 1 && this.cb.isTowerCloseVisible();
    this.scene.add(mesh);

    this.towerArenaEnemies.push({
      id: e.id,
      slotIdx: e.slotIdx,
      group: e.group,
      mesh,
      colorHex: e.colorHex,
      isBoss: e.isBoss,
      isElite: e.isElite,
      baseX: ex,
      baseZ: ez,
      x: ex,
      y: ey,
      z: ez,
      vx: 0,
      vz: 0,
      yaw: initYaw,
      tx: patrolTgt.x,
      tz: patrolTgt.z,
      swt: 0,
      swD: 0.34,
      hurtT: 0,
      stunT: 0,
      baseScale,
      hoverY: e.hoverY,
      moveSpd: e.moveSpd,
      windupP: 0,
      windupGlowCd: 0,
      hop: Math.random() * Math.PI * 2,
      patrolWait: isRespawn ? 0.15 : rnd(0.15, 1.1),
      walkF: 0,
      curRotX: 0,
      spawnIntroT: introDur,
      spawnIntroDur: introDur,
      matsCloned: true,
      fadeMats,
      fadeDirty: introDur > 0,
    });
  }

  private ensureTowerWaveInitialized(): void {
    const targetLv = this.getEternalArenaScaleLv();
    this.towerRun.arenaLv = targetLv;
    const arenaFxVis = this.v !== 1 && this.cb.isTowerCloseVisible() && !this.FAR;
    const surfY = this.towerPagoda.getSurfaceY();
    for (let i = 0; i < this.towerRun.enemies.length; i++) {
      const enemy = this.towerRun.enemies[i];
      if (enemy.hp > 0 && !this.towerArenaEnemies.some((ev) => ev.id === enemy.id && !ev.despawnMode)) {
        this.spawnEternalEnemyVisual(enemy, false);
        if (arenaFxVis) {
          const evNew = this.towerArenaEnemies.find((x) => x.id === enemy.id && !x.despawnMode);
          if (evNew) {
            this.world.fx.eternalMonsterSpawnFx(
              evNew.x,
              surfY + 0.02,
              evNew.z,
              enemy.colorHex,
              evNew.baseScale / 0.37,
              enemy.isBoss,
              enemy.isElite
            );
          }
        }
      }
    }
  }

  private createIdleTowerRun(): TowerRunState {
    return {
      phase: 'idle',
      arenaLv: this.getEternalArenaScaleLv(),
      healTickAcc: 0,
      party: [],
      enemies: [],
      loot: { gems: 0, es: 0, exp: 0, scrolls: 0, weapons: [] },
      logs: [],
    };
  }

  public getTowerState(): EndlessTowerState {
    if (!this.st.tower) {
      this.st.tower = defaultTowerState();
    }
    return this.st.tower;
  }

  public getTowerBonus() {
    return getTowerSectBonus(this.getTowerState().bestFloor);
  }

  public setTowerAutoClimb(_on: boolean): void {
    const tw = this.getTowerState();
    tw.autoClimb = true;
    this.towerAutoJoinCd = Math.min(this.towerAutoJoinCd, 0.2);
    this.cb.onUiSync();
  }

  private poseCrossIslandWalk(
    rig: AvatarRig,
    pzState: { pz?: number[] },
    dt: number,
    phase: number,
    showSword: boolean
  ): void {
    poseCrossIslandWalkHelper(rig, pzState, dt, phase, showSword, (r, k) => this.toolOf(r, k));
  }

  private poseCrossIslandJump(
    rig: AvatarRig,
    pzState: { pz?: number[] },
    dt: number,
    qj: ReturnType<typeof evalQinggongJump>,
    airHeight: number,
    showSword: boolean,
    isCoil = false
  ): void {
    poseCrossIslandJumpHelper(rig, pzState, dt, qj, airHeight, showSword, (r, k) => this.toolOf(r, k), isCoil);
  }

  private clearTowerArenaVisuals(): void {
    for (const pv of this.towerArenaParties) {
      const v = this.world.vs[pv.vsIdx];
      if (v?.av2?.tur) v.av2.tur.visible = false;
      this.world.fx.cancelGuardBarrier(`g:${pv.vsIdx}`);
      this.world.fx.cancelUltimateAura(`u:${pv.vsIdx}`);
    }
    this.towerArenaParties = [];
    for (const ev of this.towerArenaEnemies) {
      this.scene.remove(ev.mesh);
      this.world.fx.disposeObjectTree(ev.mesh);
    }
    this.towerArenaEnemies = [];
    this.world.fx.cancelAllEternalFx();
  }

  private getTowerFreeCandidateIndices(): number[] {
    const hasBuildJob = !!this.world.job;
    const villagerCount = this.world.vs.filter((w) => w.wk === 1).length;
    let homeBuilderCount = 0;
    if (hasBuildJob && villagerCount === 0) {
      for (const w of this.world.vs) {
        if (!w.wk && w.sx && w.sx.st === 'home' && (w.sx.ln < 0 || w.sx.ln === 5) && !w.towerJumpIn && !w.towerOnSect) {
          homeBuilderCount++;
        }
      }
    }

    const candidates: { idx: number; idleScore: number; cp: number }[] = [];
    for (let i = 0; i < this.world.vs.length; i++) {
      const v = this.world.vs[i];
      const d = v.sx;
      if (!v || v.wk || !d) continue;
      if (d.st !== 'home' || d.ko) continue;
      if (v.hold || (v.drop || 0) > 0) continue;
      if (this.world.manualControl.active && this.world.manualControl.vsIdx === i) continue;
      if (v.job || v.carry || v.fe || v.task || v.pk || v.br) continue;
      if (d.as || d.dao || d.houseUp || this.isDiscipleOnboarding(d)) continue;
      if (this.ceremonyParticipants.includes(v) || v.ceremonyFinish || d.ceremony) continue;
      if (v.raidWarp || v.retWarp || v.riftExit || v.towerJumpIn || v.towerJumpRet || v.towerOnSect) continue;
      if ((this.towerReturnCd.get(d) ?? 0) > this.towerSimTime) continue;
      if (
        this.st.raid &&
        !this.st.rest &&
        this.IS.length > 0 &&
        d.lv >= 5 &&
        d.ln >= 0 &&
        (d.rt?.ph === 3 ||
          (d.quest &&
            d.quest.cur < d.quest.target &&
            (d.quest.kind === 'kill' || d.quest.kind === 'boss'))) &&
        this.zoneGo(d) >= 0
      )
        continue;
      const mhp = this.maxHpOf(d);
      if (d.hp < mhp * 0.72) continue;
      if (hasBuildJob && villagerCount === 0 && (d.ln < 0 || d.ln === 5) && homeBuilderCount <= 1) {
        continue;
      }
      const idleScore = !v.tr ? 0 : 1;
      candidates.push({ idx: i, idleScore, cp: this.cp(d) });
    }

    candidates.sort((a, b) => {
      if (a.idleScore !== b.idleScore) return a.idleScore - b.idleScore;
      return b.cp - a.cp;
    });
    return candidates.map((c) => c.idx);
  }

  private stepTowerAutoJoin(dt: number, showSect: boolean, showArena: boolean): void {
    this.towerSimTime += dt;
    const tw = this.getTowerState();
    if (!tw.autoClimb) return;

    const fightingCount = this.towerRun.party.filter((p) => !p.ko && p.hp > 0).length;
    const jumpingCount = this.world.vs.filter(
      (v) => !v.wk && (!!v.towerJumpIn || (v.sx?.st === 'tower' && !!v.towerOnSect))
    ).length;
    const raidActive = !!(this.st.raid && this.IS.length > 0);
    let maxTowerNow = TOWER_MAX_SQUAD;
    if (raidActive) {
      const raidEligibleTotal = this.world.vs.filter(
        (w) => !w.wk && w.sx && w.sx.lv >= 5 && w.sx.ln >= 0 && !w.sx.ko
      ).length;
      if (raidEligibleTotal > 0) {
        maxTowerNow = Math.max(1, Math.min(TOWER_MAX_SQUAD, Math.floor(raidEligibleTotal / 2)));
      }
    }
    if (fightingCount + jumpingCount >= maxTowerNow) return;

    this.towerAutoJoinCd -= dt;
    if (this.towerAutoJoinCd > 0) return;

    const freeList = this.getTowerFreeCandidateIndices();
    if (!freeList.length) {
      this.towerAutoJoinCd = 1.0;
      return;
    }

    const vsIdx = freeList[0];
    const v = this.world.vs[vsIdx];
    if (v && v.sx) {
      this.sendDiscipleToTower(v, vsIdx, showSect || showArena);
      this.towerAutoJoinCd = raidActive ? 4.5 : 2.2;
    } else {
      this.towerAutoJoinCd = 1.0;
    }
  }

  private launchDiscipleFromPadToTower(
    v: VillagerEntity,
    _vsIdx: number,
    pad: { approachX: number; approachZ: number; launchX: number; launchZ: number; yaw: number }
  ): void {
    const d = v.sx;
    if (!d) return;
    const tp = this.towerPagoda.position;
    const surfY = this.towerPagoda.getSurfaceY();

    const walkSx = v.m.position.x;
    const walkSz = v.m.position.z;
    const walkSy = this.world.jy(v.m.position);
    const walkYaw = v.m.rotation.y;

    const sx = pad.launchX;
    const sz = pad.launchZ;
    const sy = this.world.jy(this._wPts.guard.set(sx, 0, sz));

    const usedSlots = new Set(this.towerRun.party.filter((m) => !m.ko && m.hp > 0).map((m) => m.duelSlot));
    for (const w of this.world.vs) {
      if (w === v || w.wk) continue;
      if (w.towerJumpIn?.slotIdx != null) usedSlots.add(w.towerJumpIn.slotIdx);
      if (w.towerWalk?.slotIdx != null) usedSlots.add(w.towerWalk.slotIdx);
    }
    let slotIdx = v.towerWalk?.slotIdx ?? 0;
    if (usedSlots.has(slotIdx)) {
      for (let s = 0; s < TOWER_MAX_SQUAD; s++) {
        if (!usedSlots.has(s)) {
          slotIdx = s;
          break;
        }
      }
    }

    const landPt = this.getEternalJumpLandingPoint(slotIdx, tp[0], tp[2]);
    const tx = landPt.x;
    const tz = landPt.z;
    const yaw = Math.atan2(tx - sx, tz - sz);
    const flyDist = Math.hypot(tx - sx, tz - sz);
    const showBoth = v.towerWalk?.showBoth ?? (this.v !== 1 || this.cb.isTowerCloseVisible());

    const walkDist = Math.hypot(sx - walkSx, sz - walkSz);
    const stepYaw = walkDist > 0.05 ? Math.atan2(sx - walkSx, sz - walkSz) : yaw;
    const needPadWalk = walkDist > 0.08;
    const initPz = v.ps
      ? [
          v.ps.sitL + v.ps.sw,
          v.ps.sitL - v.ps.sw,
          v.ps.a0,
          v.ps.a1,
          0,
          v.ps.tw || 0,
          v.ps.ln,
          v.ps.by,
          v.ps.az0 || 0,
          v.ps.az1 || 0,
          v.ps.ay0 || 0,
          v.ps.ay1 || 0,
          0,
          0,
          v.ps.ea0 || 0,
          v.ps.ea1 || 0,
        ]
      : undefined;

    v.towerWalk = null;
    v.zt = null;
    v.zp = null;
    v.hold = 1;
    v.m.visible = false;
    v.towerJumpIn = {
      t: 0,
      du: Math.max(4.8, Math.min(6.4, flyDist * 0.44)),
      sx,
      sy,
      sz,
      tx,
      ty: surfY,
      tz,
      yaw,
      slotIdx,
      phase: needPadWalk ? 'walk' : 'coil',
      walkSx,
      walkSy,
      walkSz,
      walkT: 0,
      walkDu: Math.max(0.16, walkDist / 2.2),
      walkYaw: needPadWalk ? stepYaw : walkYaw,
      walkPhase: v.wph ?? 0,
      coilT: 0,
      windCd: 0.08,
      pz: initPz,
    };

    const rig = v.av2 || (v.av2 = this.mkAv(v));
    rig.grp.position.set(walkSx, walkSy, walkSz);
    rig.grp.scale.setScalar(0.37);
    rig.grp.rotation.set(0, walkYaw, 0);

    this.world.qinggongPad?.triggerPulse();
    if (showBoth) {
      this.cb.pop(sx, sz, '💨 ทะยานสู่เกาะนิรันดร์!');
    }
    this.cb.onUiSync();
  }

  private sendDiscipleToTower(v: VillagerEntity, vsIdx: number, showBoth: boolean): void {
    const d = v.sx;
    if (!d) return;
    this.world.abortDiscipleWork(v);
    this.disposeKr(v);
    v.raidWarp = null;
    v.retWarp = null;
    v.riftExit = null;
    v.towerJumpRet = null;
    v.towerJumpIn = null;
    v.tr = null;
    v.task = null;
    v.pk = null;
    v.carry = null;
    v.zt = null;
    v.zp = null;
    if (v.br) this.world.brEnd(v);
    d.ko = 0;
    d.out = 0;
    d.isl = -1;
    d.rt = null;
    d.st = 'tower';
    v.towerOnSect = true;

    const tp = this.towerPagoda.position;
    const pad = this.world.getQinggongLaunchSpot(tp[0], tp[2]);

    if (v.m.position.z <= -11.5) {
      const safeStart = this.world.nearestWalkable(pad.approachX, pad.approachZ, 0.14) || this.world.spot();
      v.m.position.set(safeStart.x, 0, safeStart.z);
    } else if (!this.world.onLand(v.m.position.x, v.m.position.z)) {
      const safeHere = this.world.nearestWalkable(v.m.position.x, v.m.position.z, 0.14) || this.world.spot();
      v.m.position.set(safeHere.x, 0, safeHere.z);
    }

    const usedSlots = new Set(this.towerRun.party.filter((m) => !m.ko && m.hp > 0).map((m) => m.duelSlot));
    for (const w of this.world.vs) {
      if (!w.wk && w.towerJumpIn?.slotIdx != null) usedSlots.add(w.towerJumpIn.slotIdx);
      if (!w.wk && w.towerWalk?.slotIdx != null) usedSlots.add(w.towerWalk.slotIdx);
    }
    let slotIdx = 0;
    for (let s = 0; s < TOWER_MAX_SQUAD; s++) {
      if (!usedSlots.has(s)) {
        slotIdx = s;
        break;
      }
    }

    v.towerWalk = {
      x: pad.approachX,
      z: pad.approachZ,
      slotIdx,
      t: 0,
      showBoth,
    };

    const distToPad = Math.hypot(pad.approachX - v.m.position.x, pad.approachZ - v.m.position.z);
    if (distToPad <= 0.34) {
      this.launchDiscipleFromPadToTower(v, vsIdx, pad);
      return;
    }

    v.hold = 0;
    v.m.visible = this.v !== 1;
    v.zt = { x: pad.approachX, z: pad.approachZ };
    if (showBoth) {
      this.cb.pop(v.m.position.x, v.m.position.z, '🚶 เดินไปแท่นเหาะขอบเกาะ...');
    }
    this.cb.onUiSync();
  }

  private joinTowerArenaDisciple(
    vsIdx: number,
    tx: number,
    surfY: number,
    tz: number,
    landYaw?: number,
    landSlotIdx?: number
  ): void {
    const v = this.world.vs[vsIdx];
    const d = v?.sx;
    if (!v || v.wk || !d) return;

    const existingIdx = this.towerRun.party.findIndex((m) => m.vsIdx === vsIdx);
    if (existingIdx >= 0) this.towerRun.party.splice(existingIdx, 1);
    const existingPvIdx = this.towerArenaParties.findIndex((p) => p.vsIdx === vsIdx);
    if (existingPvIdx >= 0) this.towerArenaParties.splice(existingPvIdx, 1);
    for (let ei = this.towerRun.enemies.length - 1; ei >= 0; ei--) {
      if (this.towerRun.enemies[ei].duelVsIdx === vsIdx) {
        this.towerRun.enemies.splice(ei, 1);
      }
    }

    const member = this.buildTowerPartyMember(vsIdx);
    if (!member) return;

    const run = this.towerRun;
    run.arenaLv = this.getEternalArenaScaleLv();
    const usedSlots = new Set(run.party.filter((m) => !m.ko && m.hp > 0).map((m) => m.duelSlot));

    let duelSlot = -1;
    if (landSlotIdx != null && !usedSlots.has(landSlotIdx)) {
      duelSlot = landSlotIdx;
    } else {
      for (let s = 0; s < TOWER_MAX_SQUAD; s++) {
        if (!usedSlots.has(s)) {
          duelSlot = s;
          break;
        }
      }
      if (duelSlot < 0) duelSlot = run.party.length % TOWER_MAX_SQUAD;
    }

    member.duelSlot = duelSlot;
    member.duelEnemyId = null;

    run.party.push(member);
    if (run.phase === 'idle') {
      run.phase = 'fighting';
    }

    const cx = this.towerPagoda.position[0];
    const cz = this.towerPagoda.position[2];
    const landX = tx;
    const landZ = tz;
    const faceYaw = landYaw ?? Math.atan2(cx - landX, cz - landZ);
    const walkTo = this.getEternalWalkInPoint(landX, landZ, faceYaw, cx, cz);

    this.towerArenaParties.push({
      vsIdx,
      baseX: landX,
      baseZ: landZ,
      x: landX,
      y: surfY,
      z: landZ,
      vx: 0,
      vz: 0,
      yaw: faceYaw,
      tx: walkTo.x,
      tz: walkTo.z,
      flankA: faceYaw + Math.PI,
      strafeDir: duelSlot & 1 ? 1 : -1,
      strafeT: rnd(2.2, 3.8),
      jumpT: 0,
      jumpDur: 0,
      jumpH: 0,
      jumpCd: rnd(2.6, 4.8),
      jumpType: 'leap',
      landT: 0.28,
      rwb: 0,
      rph: duelSlot + 1,
      swt: 0,
      swD: 0.34,
      cd: 0.25 + Math.random() * 0.15,
      combo: 0,
      ci: 0,
      drawn: 0,
      needReady: 0,
      readyT: 0,
      entryWaitT: 0,
      introPhase: 'walk',
      walkToX: walkTo.x,
      walkToZ: walkTo.z,
      spawnAnchorX: walkTo.x,
      spawnAnchorZ: walkTo.z,
      spawnWaitT: 0,
      comboPause: 0,
      chg: member.chargeCur || 0,
      chargeHold: false,
      chargeT: 0,
      chargeDur: 0,
      chargeFxCd: 0,
      hurtT: 0,
      guardT: 0,
      guardDur: member.guardDur || 1.0,
      guardCd: member.guardCd || 0,
      guardCdMax: member.guardCdMax || 10,
      guardDeflectT: 0,
      guardFxCd: 0,
      dodgeT: 0,
      dodgeDur: 0.38,
      dodgeDir: 1,
      isSkill: false,
    });

    if (this.v !== 1 && this.cb.isTowerCloseVisible()) {
      this.cb.pop(landX, landZ, '🚶 เดินเข้าลานประลอง');
    }
    this.cb.onUiSync();
  }

  private resetDiscipleRigAfterTower(v: VillagerEntity): void {
    const rig = v.av2;
    v.hulkFormT = 0;
    v.hulkScale = 1;
    if (!rig) return;
    setHulkAvatarTint(rig, false);
    rig.hulkVisualMul = 1;
    rig.grp.scale.setScalar(0.37);
    rig.grp.rotation.set(0, 0, 0);
    if (rig.body) {
      rig.body.rotation.set(0, 0, 0);
      rig.body.position.y = 0;
    }
    rig.leg[0].rotation.set(0, 0, 0);
    rig.leg[1].rotation.set(0, 0, 0);
    rig.arm[0].rotation.set(0, 0, 0);
    rig.arm[1].rotation.set(0, 0, 0);
    if (rig.forearm?.[0]) rig.forearm[0].rotation.set(0, 0, 0);
    if (rig.forearm?.[1]) rig.forearm[1].rotation.set(0, 0, 0);
    if (rig.sw) rig.sw.visible = false;
    if (rig.swL) rig.swL.visible = false;
    if (rig.tur) rig.tur.visible = false;
    if (rig.lod) {
      rig.lod.visible = false;
      rig.lod.scale.setScalar(0.76);
    }
    if (rig.bar) rig.bar.visible = false;
    if (rig.blob) {
      rig.blob.position.y = 0.014;
      rig.blob.scale.setScalar(0.84);
    }
    rig.pz = undefined;
    rig.wt = 0;
    rig.towerWt = 0;
    rig.hurtT = 0;
    rig.guardT = 0;
    rig.guardDeflectT = 0;
    rig.dodgeT = 0;
    rig.chargeHold = false;
    rig.chargeT = 0;
    rig.chargeDur = 0;
    rig.pendingCharge = false;
    rig.chargeSeq = null;
    rig.chargeStepIdx = 0;
    rig.pendingSkill = null;
    rig.swt = 0;
    rig.jumpT = 0;
    rig.landT = 0;
  }

  private triggerTowerDiscipleKo(vsIdx: number): void {
    const v = this.world.vs[vsIdx];
    const d = v?.sx;
    const pIdx = this.towerRun.party.findIndex((m) => m.vsIdx === vsIdx);
    const member = pIdx >= 0 ? this.towerRun.party[pIdx] : null;
    if (pIdx >= 0) this.towerRun.party.splice(pIdx, 1);
    const pvIdx = this.towerArenaParties.findIndex((p) => p.vsIdx === vsIdx);
    const curPv = pvIdx >= 0 ? this.towerArenaParties[pvIdx] : null;
    if (pvIdx >= 0) this.towerArenaParties.splice(pvIdx, 1);
    const surfY = this.towerPagoda.getSurfaceY();
    const startX = curPv ? curPv.x : v?.m.position.x ?? this.towerPagoda.position[0];
    const startZ = curPv ? curPv.z : v?.m.position.z ?? this.towerPagoda.position[2];

    for (let ei = this.towerRun.enemies.length - 1; ei >= 0; ei--) {
      const en = this.towerRun.enemies[ei];
      if (en.duelVsIdx === vsIdx || (member?.duelEnemyId && en.id === member.duelEnemyId)) {
        if (en.pendingAtk?.targetVsIdx === vsIdx) en.pendingAtk = null;
        if (en.hp > 0) {
          const evMatch = this.towerArenaEnemies.find((x) => x.id === en.id && !x.despawnMode);
          if (evMatch) {
            evMatch.despawnMode = 'wait_ko_portal';
            evMatch.koOwnerVsIdx = vsIdx;
            evMatch.portalClosed = false;
            evMatch.portalClosingT = 0;
            evMatch.windupP = 0;
            evMatch.swt = 0;
            evMatch.vx = 0;
            evMatch.vz = 0;
            evMatch.hurtT = 0;
            evMatch.tx = startX;
            evMatch.tz = startZ;
          }
        }
        this.towerRun.enemies.splice(ei, 1);
      }
    }

    if (!v || !d) return;

    const mc = this.world.manualControl;
    if (mc.active && mc.vsIdx === vsIdx) {
      mc.crossLeap = null;
      mc.warpCast = null;
      mc.dashT = 0;
      mc.jumpT = 0;
      mc.jumpY = 0;
      mc.jumpVy = 0;
      mc.reqAtkT = 0;
      mc.reqSkillT = 0;
      mc.reqGuardT = 0;
    }

    v.towerOnSect = false;
    v.towerWalk = null;
    v.atkMove = null;
    v.guardT = 0;
    v.towerJumpIn = null;
    v.towerJumpRet = null;
    this.world.fx.cancelGuardBarrier(`g:${vsIdx}`);
    this.world.fx.cancelUltimateAura(`u:${vsIdx}`);
    this.disposeKr(v);
    this.resetDiscipleRigAfterTower(v);

    v.hold = 1;
    v.m.visible = false;
    v.m.position.set(startX, surfY, startZ);

    d.st = 'tower';
    d.isl = -1;
    d.out = 0;
    d.rt = null;
    d.bf = null;
    d.hp = 0;
    d.ko = { ph: 0, t: 0 };
    this.towerReturnCd.set(d, this.towerSimTime + (this.st.raid ? 35 : 18));

    if (this.towerRun.party.length === 0 && this.towerRun.phase === 'fighting') {
      this.towerRun.phase = 'idle';
    }
    this.pushTowerLog(`💦 ${member?.name || d.name || 'ศิษย์'} หมดแรง · คลานหนีเปิดรอยแยกมิติ`, 'heal');
    this.cb.onUiSync();
  }

  private returnSingleTowerDisciple(vsIdx: number, destSt: 'home' | 'heal', retIdx = 0): void {
    const v = this.world.vs[vsIdx];
    const d = v?.sx;
    const pIdx = this.towerRun.party.findIndex((m) => m.vsIdx === vsIdx);
    const member = pIdx >= 0 ? this.towerRun.party[pIdx] : null;
    if (pIdx >= 0) this.towerRun.party.splice(pIdx, 1);
    const pvIdx = this.towerArenaParties.findIndex((p) => p.vsIdx === vsIdx);
    const curPv = pvIdx >= 0 ? this.towerArenaParties[pvIdx] : null;
    if (pvIdx >= 0) this.towerArenaParties.splice(pvIdx, 1);
    for (const evWait of this.towerArenaEnemies) {
      if (evWait.despawnMode === 'wait_ko_portal' && evWait.koOwnerVsIdx === vsIdx) {
        evWait.despawnMode = 'vanish';
        evWait.despawnT = 0;
        evWait.despawnDur = 0.5;
        evWait.vanishFxFired = false;
      }
    }
    for (let ei = this.towerRun.enemies.length - 1; ei >= 0; ei--) {
      const en = this.towerRun.enemies[ei];
      if (en.duelVsIdx === vsIdx || (member?.duelEnemyId && en.id === member.duelEnemyId)) {
        if (en.pendingAtk?.targetVsIdx === vsIdx) en.pendingAtk = null;
        if (en.hp > 0) {
          const evMatch = this.towerArenaEnemies.find((x) => x.id === en.id && !x.despawnMode);
          if (evMatch) {
            evMatch.despawnMode = 'vanish';
            evMatch.despawnT = 0;
            evMatch.despawnDur = 0.5;
            evMatch.vanishFxFired = false;
            evMatch.windupP = 0;
            evMatch.swt = 0;
            evMatch.vx = 0;
            evMatch.vz = 0;
            evMatch.hurtT = 0;
          }
        }
        this.towerRun.enemies.splice(ei, 1);
      }
    }

    if (!v || !d) return;

    const wasOnSectOnly = !!v.towerOnSect && !curPv && !v.towerJumpIn;
    const wasCoilingOnPad = !!v.towerJumpIn && v.towerJumpIn.phase !== 'jump' && !curPv;
    v.towerOnSect = false;
    v.towerWalk = null;
    v.atkMove = null;
    this.world.fx.cancelGuardBarrier(`g:${vsIdx}`);
    this.world.fx.cancelUltimateAura(`u:${vsIdx}`);
    this.disposeKr(v);
    this.resetDiscipleRigAfterTower(v);

    const maxHp = this.maxHpOf(d);
    const targetSt: 'home' | 'heal' = destSt === 'heal' || d.hp < maxHp * 0.35 ? 'heal' : 'home';
    if (d.hp <= 0) d.hp = Math.max(1, Math.round(maxHp * 0.08));

    if (wasOnSectOnly || wasCoilingOnPad) {
      if (wasCoilingOnPad && v.towerJumpIn) {
        const safeHere = this.world.nearestWalkable(v.towerJumpIn.sx, v.towerJumpIn.sz, 0.14) || this.world.spot();
        v.m.position.set(safeHere.x, 0, safeHere.z);
      }
      d.ko = 0;
      d.st = targetSt;
      d.out = 0;
      d.isl = -1;
      d.rt = null;
      d.bf = null;
      v.towerJumpIn = null;
      v.towerJumpRet = null;
      v.tr = null;
      v.task = null;
      v.pk = null;
      v.zt = null;
      v.zp = null;
      v.hold = 0;
      v.m.visible = this.v !== 1;
      if (this.towerRun.party.length === 0 && this.towerRun.phase === 'fighting') {
        this.towerRun.phase = 'idle';
      }
      this.cb.onUiSync();
      return;
    }

    const surfY = this.towerPagoda.getSurfaceY();
    const ji = v.towerJumpIn;
    const wasMidAir = ji?.phase === 'jump';
    let walkSx = curPv ? curPv.x : v.m.position.x;
    let walkSy = curPv ? surfY : v.m.position.y;
    let walkSz = curPv ? curPv.z : v.m.position.z;
    let startGroundY = walkSy;
    if (ji) {
      if (ji.phase === 'walk') {
        const wt = Math.max(0, Math.min(1, (ji.walkT || 0) / Math.max(0.15, ji.walkDu || 0.5)));
        walkSx = lerp(ji.walkSx ?? ji.sx, ji.sx, wt);
        walkSz = lerp(ji.walkSz ?? ji.sz, ji.sz, wt);
        walkSy = this.world.jy(this._wPts.guard.set(walkSx, 0, walkSz));
        startGroundY = walkSy;
      } else if (ji.phase === 'coil') {
        walkSx = ji.sx;
        walkSy = ji.sy;
        walkSz = ji.sz;
        startGroundY = ji.sy;
      } else {
        const u = Math.max(0, Math.min(1, ji.t / Math.max(0.1, ji.du)));
        const qj = evalQinggongJump(u, 1.52);
        const hEase = qj.ascent * qj.ascent * (3 - 2 * qj.ascent);
        walkSx = lerp(ji.sx, ji.tx, hEase);
        walkSz = lerp(ji.sz, ji.tz, hEase);
        startGroundY = lerp(ji.sy, ji.ty, hEase);
        walkSy = startGroundY + qj.arc * 3.65;
      }
      v.towerJumpIn = null;
    }
    const startAirOffset = wasMidAir ? Math.max(0, walkSy - startGroundY) : 0;

    const activeRets = this.world.vs.filter((w) => w !== v && !w.wk && !!w.towerJumpRet);
    const tp = this.towerPagoda.position;
    const pad = this.world.getQinggongLaunchSpot(tp[0], tp[2]);
    const baseAng = Math.atan2(pad.approachZ, pad.approachX);

    const pickRimForLand = (lx: number, lz: number): { sx: number; sz: number; minSep: number } => {
      const baseEdgeAng = Math.atan2(lz - tp[2], lx - tp[0]);
      const offsets = [0, 0.24, -0.24, 0.48, -0.48, 0.72, -0.72];
      let bestSx = tp[0] + Math.cos(baseEdgeAng) * 2.95;
      let bestSz = tp[2] + Math.sin(baseEdgeAng) * 2.95;
      let bestSep = -1;
      for (const eo of offsets) {
        const ang = baseEdgeAng + eo;
        const cx = tp[0] + Math.cos(ang) * 2.95;
        const cz = tp[2] + Math.sin(ang) * 2.95;
        let minSep = 999;
        for (const w of activeRets) {
          const j = w.towerJumpRet!;
          minSep = Math.min(minSep, Math.hypot(cx - j.sx, cz - j.sz));
        }
        if (minSep >= 0.85) {
          return { sx: cx, sz: cz, minSep };
        }
        if (minSep > bestSep) {
          bestSep = minSep;
          bestSx = cx;
          bestSz = cz;
        }
      }
      return { sx: bestSx, sz: bestSz, minSep: bestSep };
    };

    const startLane = Math.max(retIdx, activeRets.length);
    let chosenLane = startLane;
    let ex = 0;
    let ez = 0;
    let bestRim = { sx: walkSx, sz: walkSz };
    let fallbackScore = -1e9;
    let foundClean = false;

    for (let step = 0; step < 18; step++) {
      const lane = (startLane + step) % 18;
      const side = lane % 2 === 0 ? 1 : -1;
      const ring = Math.floor(lane / 7);
      const stepIdx = Math.ceil((lane % 7) / 2);
      const latAng = baseAng + side * stepIdx * 0.24;
      const landR = Math.max(2.9, this.world.rad(latAng) - 1.15 - ring * 0.72);
      const rawEx = Math.cos(latAng) * landR;
      const rawEz = Math.sin(latAng) * landR;
      const safeLand = this.world.nearestWalkable(rawEx, rawEz, 0.16);
      if (!safeLand) continue;

      let minRetLandSep = 999;
      for (const w of activeRets) {
        const j = w.towerJumpRet!;
        minRetLandSep = Math.min(minRetLandSep, Math.hypot(safeLand.x - j.ex, safeLand.z - j.ez));
      }
      let minVillagerSep = 999;
      for (const w of this.world.vs) {
        if (w === v || w.hold || w.towerJumpRet) continue;
        minVillagerSep = Math.min(minVillagerSep, Math.hypot(safeLand.x - w.m.position.x, safeLand.z - w.m.position.z));
      }
      const rimCand = !wasMidAir && curPv ? pickRimForLand(safeLand.x, safeLand.z) : { sx: walkSx, sz: walkSz, minSep: 999 };

      if (minRetLandSep >= 0.95 && minVillagerSep >= 0.52 && rimCand.minSep >= 0.85) {
        ex = safeLand.x;
        ez = safeLand.z;
        chosenLane = lane;
        bestRim = { sx: rimCand.sx, sz: rimCand.sz };
        foundClean = true;
        break;
      }

      const candScore = Math.min(minRetLandSep, 1.5) * 2 + Math.min(rimCand.minSep, 1.2) + Math.min(minVillagerSep, 0.8);
      if (candScore > fallbackScore) {
        fallbackScore = candScore;
        ex = safeLand.x;
        ez = safeLand.z;
        chosenLane = lane;
        bestRim = { sx: rimCand.sx, sz: rimCand.sz };
      }
    }

    if (!foundClean && fallbackScore <= -1e8) {
      const safeLand = this.world.nearestWalkable(Math.cos(baseAng) * 3.4, Math.sin(baseAng) * 3.4, 0.16) || this.world.spot();
      ex = safeLand.x;
      ez = safeLand.z;
      if (!wasMidAir && curPv) {
        const rimCand = pickRimForLand(ex, ez);
        bestRim = { sx: rimCand.sx, sz: rimCand.sz };
      }
    }
    const ey = this.world.jy(this._wPts.guard.set(ex, 0, ez));

    // Walk to Eternal Island rim facing Sect Island before leaping back (unless recalled mid-flight)
    let sx = walkSx;
    let sy = wasMidAir ? startGroundY : walkSy;
    let sz = walkSz;
    let startPhase: 'walk' | 'coil' | 'jump' = 'jump';
    if (!wasMidAir && curPv) {
      sx = bestRim.sx;
      sz = bestRim.sz;
      sy = surfY;
      const walkDist = Math.hypot(sx - walkSx, sz - walkSz);
      startPhase = walkDist > 0.08 ? 'walk' : 'coil';
    }
    const yaw = Math.atan2(ex - sx, ez - sz);
    const walkDist = Math.hypot(sx - walkSx, sz - walkSz);
    const walkYaw = walkDist > 0.05 ? Math.atan2(sx - walkSx, sz - walkSz) : yaw;
    const flyDist = Math.hypot(ex - sx, ez - sz);
    const jumpDur = wasMidAir
      ? Math.max(1.8, Math.min(4.2, flyDist * 0.36))
      : Math.max(4.6, Math.min(6.2, flyDist * 0.42));

    let maxActiveWait = -1;
    let nearLaunchCount = 0;
    for (const w of activeRets) {
      const j = w.towerJumpRet!;
      if (j.phase !== 'jump' || j.t < j.delay + 0.32) {
        nearLaunchCount++;
        maxActiveWait = Math.max(maxActiveWait, Math.max(0, j.delay - j.t));
      }
    }
    const staggerDelay =
      nearLaunchCount > 0 ? Math.min(1.25, Math.max(retIdx * 0.24, maxActiveWait + 0.24)) : retIdx * 0.24;
    const arcH = wasMidAir ? 1.45 : 3.35 + (chosenLane % 3) * 0.24;

    d.ko = 0;
    d.st = targetSt;
    this.towerReturnCd.set(d, this.towerSimTime + (this.st.raid ? 35 : 18));
    d.out = 0;
    d.isl = -1;
    d.rt = null;
    d.bf = null;
    v.tr = null;
    v.task = null;
    v.pk = null;
    v.zt = null;
    v.zp = null;
    v.hold = 1;
    v.m.visible = false;
    v.m.position.set(walkSx, walkSy, walkSz);
    v.tx = ex;
    v.tz = ez;
    v.towerJumpRet = {
      t: 0,
      du: jumpDur,
      delay: staggerDelay,
      sx,
      sy,
      sz,
      ex,
      ey,
      ez,
      yaw,
      destSt: targetSt,
      phase: startPhase,
      walkSx,
      walkSy,
      walkSz,
      walkT: 0,
      walkDu: Math.max(0.18, walkDist / 2.3),
      walkYaw,
      walkPhase: curPv?.rph ?? 0,
      coilT: 0,
      windCd: 0.08,
      pz: curPv?.pz?.slice(),
      startAirOffset,
      arcH,
    };

    if (this.towerRun.party.length === 0 && this.towerRun.phase === 'fighting') {
      this.towerRun.phase = 'idle';
    }
    this.cb.onUiSync();
  }

  public recallTowerDisciples(destSt: 'home' | 'heal' = 'home'): void {
    const toRecall = new Set<number>();
    for (const p of this.towerRun.party) toRecall.add(p.vsIdx);
    for (const pv of this.towerArenaParties) toRecall.add(pv.vsIdx);
    for (let i = 0; i < this.world.vs.length; i++) {
      const v = this.world.vs[i];
      if (!v.wk && (v.towerJumpIn || v.sx?.st === 'tower')) toRecall.add(i);
    }

    let retIdx = 0;
    for (const idx of toRecall) {
      this.returnSingleTowerDisciple(idx, destSt, retIdx++);
    }
    this.towerRun.party = [];
    this.towerArenaParties = [];
    this.towerRun.enemies = [];
    this.towerRun.phase = 'idle';
    this.pushTowerLog('🏠 เรียกศิษย์ทั้งหมดกลับสำนัก', 'clear');
    this.cb.onUiSync();
  }

  public onViewChanged(nextV: 0 | 1 | 2 | 3): void {
    // Sect Island and Eternal Island are visible side-by-side; cross-island jumps always play out in full
    if (nextV === 1 || nextV === 3) {
      this.world.fx.cancelAllUltimateAuras();
      this.world.fx.cancelAllGuardBarriers();
      this.world.fx.cancelAllBossUltFx();
      if (this.masterSitFx) this.masterSitFx.visible = false;
      for (const st of this.retiredSteles) {
        this.scene.remove(st.m);
        this.world.fx.disposeObjectTree(st.m);
      }
      this.retiredSteles = [];
    } else {
      this.world.fx.cancelAllBossUltFx();
    }
  }

  private updateTowerArenaVisuals(dt: number, time: number, visible: boolean): void {
    updateTowerArenaVisualsHelper(this.getTowerRuntimeContext(), dt, time, visible);
  }

  private pushTowerLog(text: string, tone: TowerCombatLogEntry['tone']): void {
    this.towerRun.logs.unshift({ id: this.towerLogSeq++, text, tone });
    if (this.towerRun.logs.length > 10) {
      this.towerRun.logs.length = 10;
    }
  }

  private buildTowerPartyMember(vsIdx: number): TowerPartyMember | null {
    return buildTowerPartyMemberHelper(this.getTowerRuntimeContext(), vsIdx);
  }

  public stepTowerRun(dt: number): void {
    stepTowerRunHelper(this.getTowerRuntimeContext(), dt);
  }

  public ensureIndustryState(): SectIndustryState {
    const cur = normalizeIndustryState(this.st.industry);
    this.st.industry = cur;
    return cur;
  }

  public getFarmGrowthBonus(): number {
    const farmLv = this.BL(35);
    return (this.fz > 0 ? 1.85 : 1) * (1 + 0.08 * Math.max(0, farmLv - 1));
  }

  public getWarehouseSlots(): number {
    const whLv = this.BL(4);
    if (whLv <= 0) return 0;
    return Math.min(4, 2 + Math.floor((whLv - 1) / 2));
  }

  public getShopCategoryCap(): number {
    const mktLv = Math.max(1, this.BL(36));
    return 8 + 4 * mktLv;
  }

  public getAutoProcessReserve(): number {
    const capR = Math.max(60, this.world.capR || 90);
    return Math.max(8, Math.min(28, Math.round(capR * 0.16)));
  }

  public getMerchantVisitInterval(mktLv = this.BL(36)): number {
    return Math.max(24, 42 - Math.min(18, Math.max(0, mktLv - 1) * 3));
  }

  public getMerchantBatchCap(mktLv = this.BL(36)): number {
    return 14 + 6 * Math.max(1, mktLv);
  }

  private getMerchantSellMultiplier(mktLv = this.BL(36)): number {
    return 1 + 0.10 * Math.max(0, mktLv - 1);
  }

  private getRawStock(rk: RawResourceKey): number {
    if (rk === 'wood') return Math.floor(this.world.wood);
    if (rk === 'stone') return Math.floor(this.world.stone);
    if (rk === 'dirt') return Math.floor(this.world.dirt);
    if (rk === 'water') return Math.floor(this.world.water);
    return Math.floor(this.world.food);
  }

  private canAffordRecipeInputs(rec: ProcessingRecipe): boolean {
    for (const [rk, amt] of Object.entries(rec.inputs) as [RawResourceKey, number][]) {
      if (this.getRawStock(rk) < amt) return false;
    }
    return true;
  }

  private canAffordAutoRecipeInputs(rec: ProcessingRecipe): boolean {
    const reserve = this.getAutoProcessReserve();
    for (const [rk, amt] of Object.entries(rec.inputs) as [RawResourceKey, number][]) {
      const floor = rk === 'food' ? 0 : reserve;
      if (this.getRawStock(rk) - amt < floor) return false;
    }
    return true;
  }

  private spendRecipeInputs(rec: ProcessingRecipe): void {
    for (const [rk, amt] of Object.entries(rec.inputs) as [RawResourceKey, number][]) {
      if (rk === 'wood') this.world.wood = Math.max(0, this.world.wood - amt);
      else if (rk === 'stone') this.world.stone = Math.max(0, this.world.stone - amt);
      else if (rk === 'dirt') this.world.dirt = Math.max(0, this.world.dirt - amt);
      else if (rk === 'water') this.world.water = Math.max(0, this.world.water - amt);
      else if (rk === 'food') this.world.food = Math.max(0, this.world.food - amt);
    }
  }

  private refundRecipeInputs(rec: ProcessingRecipe): void {
    for (const [rk, amt] of Object.entries(rec.inputs) as [RawResourceKey, number][]) {
      if (rk === 'wood') this.world.wood = Math.min(this.world.capR, this.world.wood + amt);
      else if (rk === 'stone') this.world.stone = Math.min(this.world.capR, this.world.stone + amt);
      else if (rk === 'dirt') this.world.dirt = Math.min(this.world.capR, this.world.dirt + amt);
      else if (rk === 'water') this.world.water = Math.min(this.world.capR, this.world.water + amt);
      else if (rk === 'food') this.world.food += amt;
    }
  }

  public getProcessingSpeedMult(): number {
    const whLv = Math.max(1, this.BL(4));
    const arrivedWorkers = this.world.vs.filter((v) => v.proc && !v._mv).length;
    const anyWorkers = this.world.vs.filter((v) => v.proc).length;
    const homeStewards = this.world.vs.filter(
      (q) => !q.wk && q.sx && q.sx.ln === 5 && q.sx.st !== 'raid' && !q.sx.ko
    ).length;
    const sectWorkBonus = this.getSectLevelBuffs().workBonus;
    const workerMult =
      1 +
      Math.min(1.05, arrivedWorkers * 0.35) +
      (arrivedWorkers === 0 && anyWorkers > 0 ? 0.1 : 0);
    return (
      (1 + 0.14 * Math.max(0, whLv - 1)) *
      workerMult *
      (1 + Math.min(0.36, homeStewards * 0.12)) *
      (1 + sectWorkBonus)
    );
  }

  private startJobInFreeSlot(
    ind: SectIndustryState,
    maxSlots: number,
    rec: ProcessingRecipe,
    autoStarted = false
  ): boolean {
    const used = new Set(ind.jobs.map((j) => j.slotIdx));
    let freeSlot = -1;
    for (let s = 0; s < maxSlots; s++) {
      if (!used.has(s)) {
        freeSlot = s;
        break;
      }
    }
    if (freeSlot < 0) return false;
    this.spendRecipeInputs(rec);
    ind.jobs.push({
      slotIdx: freeSlot,
      recipeId: rec.id,
      elapsedSec: 0,
      totalSec: rec.durationSec,
      autoStarted,
    });
    return true;
  }

  private completeMerchantPurchase(): void {
    const ind = this.ensureIndustryState();
    const mktB = this.Bf(36) || this.Bf(4);
    const mktLv = this.BL(36);
    const sale = buildMerchantVisitPurchase({
      ind,
      mktBonus: this.getMerchantSellMultiplier(mktLv),
      batchCap: this.getMerchantBatchCap(mktLv),
      worldTime: this.world.time,
    });
    if (!sale) {
      if (mktB && this.v === 0) {
        this.cb.pop(mktB.x, mktB.z, '😅 สินค้าหมดชั้น!');
      }
      return;
    }

    const { items, totalQty, totalCoins, receipt } = sale;
    this.cb.addGems(totalCoins);
    ind.totalSoldItems += totalQty;
    ind.totalSoldCoins += totalCoins;
    ind.merchant.boughtThisVisit = true;
    ind.merchant.lastReceipt = receipt;
    ind.merchant.history = [receipt, ...ind.merchant.history].slice(0, 8);

    const summaryTxt = items
      .slice(0, 2)
      .map((it) => `${it.icon}${it.name}×${it.qty}`)
      .join(' ');
    const extraTxt = items.length > 2 ? ` +${items.length - 2} อย่าง` : '';
    if (mktB && this.v === 0) {
      this.cb.pop(mktB.x, mktB.z, `🪙+${totalCoins} (ขาย ${totalQty} ชิ้น)`);
      if (this.world.sectIslandVisible && !this.FAR) {
        this.world.fx.burst(mktB.x, 0.55, mktB.z, 0xffd23a, 10, 1.4, 0.08);
      }
      this.cb.sfx('coin', mktB.x, mktB.z, { vol: 0.72 });
    }
    this.cb.toast(`🧳 ${ind.merchant.merchantName} เหมาซื้อ ${summaryTxt}${extraTxt} (+🪙${totalCoins})`);
    this.cb.tk(`🧳 ${ind.merchant.merchantName} แวะร้านค้าซื้อ ${totalQty} ชิ้น (+🪙${totalCoins})`, -1);
  }

  private tickIndustry(): void {
    const ind = this.ensureIndustryState();
    const maxSlots = this.getWarehouseSlots();
    const speed = this.getProcessingSpeedMult();

    if (maxSlots > 0 && ind.jobs.length > 0) {
      for (let i = ind.jobs.length - 1; i >= 0; i--) {
        const job = ind.jobs[i];
        job.elapsedSec += speed;
        if (job.elapsedSec >= job.totalSec) {
          const rec = PROCESSING_RECIPE_MAP[job.recipeId];
          ind.jobs.splice(i, 1);
          if (rec) {
            ind.stock[rec.id] = (ind.stock[rec.id] || 0) + 1;
            ind.totalProcessed += 1;
            const wh = this.Bf(4);
            if (wh && this.v === 0) {
              this.cb.pop(wh.x, wh.z, `${rec.icon} ${rec.name} +1`);
              if (this.world.sectIslandVisible && !this.FAR) {
                this.world.fx.burst(wh.x, 0.42, wh.z, 0xffe08a, 5, 0.9, 0.06);
              }
            }
          }
        }
      }
    }

    const catCap = this.getShopCategoryCap();
    if (maxSlots > 0 && ind.jobs.length < maxSlots) {
      for (let qi = 0; qi < ind.manualQueue.length && ind.jobs.length < maxSlots; ) {
        const recId = ind.manualQueue[qi];
        const rec = PROCESSING_RECIPE_MAP[recId];
        if (!rec) {
          ind.manualQueue.splice(qi, 1);
          continue;
        }
        if (this.canAffordRecipeInputs(rec) && this.startJobInFreeSlot(ind, maxSlots, rec, false)) {
          ind.manualQueue.splice(qi, 1);
        } else {
          qi++;
        }
      }

      if (ind.autoProcess) {
        const whLv = Math.max(1, this.BL(4));
        const reserve = this.getAutoProcessReserve();
        let guard = 0;
        while (ind.jobs.length < maxSlots && guard < 8) {
          guard++;
          const nextRec = pickAutoIndustryRecipe({
            ind,
            catCap,
            whLv,
            reserve,
            capR: this.world.capR,
            getRawStock: (rk) => this.getRawStock(rk),
            canAffordAuto: (rec) => this.canAffordAutoRecipeInputs(rec),
          });
          if (!nextRec) break;
          if (!this.startJobInFreeSlot(ind, maxSlots, nextRec, true)) break;
        }
      }
    }

    const mktLv = this.BL(36);
    const visitInterval = this.getMerchantVisitInterval(mktLv);
    const totalCap = catCap * SHOP_CATEGORY_ORDER.length;
    const totalStock = PROCESSING_RECIPES.reduce((s, r) => s + Math.max(0, ind.stock[r.id] || 0), 0);
    const merch = ind.merchant;
    merch.visitIntervalSec = visitInterval;

    if (!merch.active) {
      merch.phase = 'idle';
      if (totalStock >= Math.max(10, Math.floor(totalCap * 0.65)) && merch.nextVisitInSec > 8) {
        merch.nextVisitInSec = 8;
      }
      merch.nextVisitInSec = Math.max(0, merch.nextVisitInSec - 1);
      if (merch.nextVisitInSec <= 0) {
        if (totalStock > 0 && !this.world.merchantNpc) {
          const mIdx = Math.floor(Math.random() * TRAVELING_MERCHANTS.length);
          const mDef = TRAVELING_MERCHANTS[mIdx];
          const browseSec = 4;
          merch.active = true;
          merch.phase = 'arriving';
          merch.phaseT = 0;
          merch.boughtThisVisit = false;
          merch.merchantName = mDef.name;
          merch.merchantTitle = mDef.title;
          this.world.spawnMerchantNpc(
            mIdx,
            () => {
              const cur = this.ensureIndustryState();
              cur.merchant.phase = 'browsing';
              cur.merchant.phaseT = browseSec;
              if (this.world.merchantNpc) {
                this.world.merchantNpc.browseDur = browseSec;
                this.world.merchantNpc.browseElapsed = 0;
              }
              const b = this.Bf(36) || this.Bf(4);
              if (b && this.v === 0) {
                this.cb.pop(b.x, b.z, `🧳 ${mDef.name} มาซื้อสินค้า!`);
              }
            },
            mDef.name,
            browseSec
          );
          this.cb.tk(`🧳 ${mDef.name} (${mDef.title}) เปิดประตูมิติการค้าแวะมาชมสินค้าที่ร้านค้าสำนัก...`, -1);
        } else {
          merch.nextVisitInSec = 5;
        }
      }
    } else {
      if (!this.world.merchantNpc) {
        merch.active = false;
        merch.phase = 'idle';
        merch.phaseT = 0;
        merch.nextVisitInSec = visitInterval;
      } else if (merch.phase === 'browsing') {
        merch.phaseT -= 1;
        if (merch.phaseT <= 0) {
          this.completeMerchantPurchase();
          merch.phase = 'leaving';
          merch.phaseT = 0;
          merch.nextVisitInSec = visitInterval;
          this.world.setMerchantLeaving();
        }
      }
    }
  }

  public getActiveWarehouseJobs(): {
    slotIdx: number;
    recipeName: string;
    icon: string;
    pct: number;
    remSec: number;
  }[] {
    const ind = this.ensureIndustryState();
    const speed = Math.max(0.1, this.getProcessingSpeedMult());
    return ind.jobs.map((job) => {
      const rec = PROCESSING_RECIPE_MAP[job.recipeId];
      const pct = Math.max(0, Math.min(100, Math.round((job.elapsedSec / Math.max(1, job.totalSec)) * 100)));
      const remSec = Math.max(0, (job.totalSec - job.elapsedSec) / speed);
      return {
        slotIdx: job.slotIdx,
        recipeName: rec?.name || job.recipeId,
        icon: rec?.icon || '📦',
        pct,
        remSec,
      };
    });
  }

  public toggleIndustryAuto(): boolean {
    const ind = this.ensureIndustryState();
    ind.autoProcess = !ind.autoProcess;
    this.cb.onUiSync();
    return ind.autoProcess;
  }

  public toggleShopCategory(cat: ShopCategoryId): boolean {
    const ind = this.ensureIndustryState();
    ind.enabledCategories[cat] = !ind.enabledCategories[cat];
    this.cb.onUiSync();
    return ind.enabledCategories[cat];
  }

  public queueProcessingRecipe(recipeId: string): boolean {
    const rec = PROCESSING_RECIPE_MAP[recipeId];
    if (!rec) return false;
    const maxSlots = this.getWarehouseSlots();
    const whLv = this.BL(4);
    if (maxSlots <= 0) {
      this.cb.toast('ยังไม่มีหอคลังแปรรูป');
      return false;
    }
    if (rec.minWarehouseLv && whLv < rec.minWarehouseLv) {
      this.cb.toast(`ต้องอัปเกรดหอคลังเป็น Lv.${rec.minWarehouseLv} ก่อน`);
      return false;
    }
    const ind = this.ensureIndustryState();
    if (ind.jobs.length < maxSlots && this.canAffordRecipeInputs(rec)) {
      this.startJobInFreeSlot(ind, maxSlots, rec, false);
      this.cb.toast(`⚙️ เริ่มแปรรูป ${rec.icon} ${rec.name} แล้ว`);
      this.cb.onUiSync();
      return true;
    }
    if (ind.manualQueue.length >= 6) {
      this.cb.toast('คิวแปรรูปเต็มแล้ว (สูงสุด 6 รายการ)');
      return false;
    }
    ind.manualQueue.push(recipeId);
    this.cb.toast(`📥 เพิ่ม ${rec.icon} ${rec.name} เข้าคิวแปรรูปแล้ว`);
    this.cb.onUiSync();
    return true;
  }

  public cancelProcessingJob(slotIdx: number): boolean {
    const ind = this.ensureIndustryState();
    const idx = ind.jobs.findIndex((j) => j.slotIdx === slotIdx);
    if (idx < 0) return false;
    const [job] = ind.jobs.splice(idx, 1);
    const rec = PROCESSING_RECIPE_MAP[job.recipeId];
    if (rec) this.refundRecipeInputs(rec);
    this.cb.onUiSync();
    return true;
  }

  public removeManualQueueAt(index: number): void {
    const ind = this.ensureIndustryState();
    if (index >= 0 && index < ind.manualQueue.length) {
      ind.manualQueue.splice(index, 1);
      this.cb.onUiSync();
    }
  }

  public getIndustryOverview() {
    const ind = this.ensureIndustryState();
    const mktLv = this.BL(36);
    const procWorkers = this.world.vs.filter((v) => !!v.proc);
    return buildIndustryOverviewData({
      ind,
      whLv: this.BL(4),
      farmLv: this.BL(35),
      mktLv,
      maxSlots: this.getWarehouseSlots(),
      speedMult: this.getProcessingSpeedMult(),
      catCap: this.getShopCategoryCap(),
      reservePerRes: this.getAutoProcessReserve(),
      mktBonus: this.getMerchantSellMultiplier(mktLv),
      merchantBatchCap: this.getMerchantBatchCap(mktLv),
      procWorkersCount: procWorkers.length,
      arrivedWorkersCount: procWorkers.filter((v) => !v._mv).length,
      capR: this.world.capR,
      stocks: {
        wood: this.world.wood,
        stone: this.world.stone,
        dirt: this.world.dirt,
        water: this.world.water,
        food: this.world.food,
      },
      nodes: this.world.nodes,
      fz: this.fz,
      canAffordAuto: (r) => this.canAffordAutoRecipeInputs(r),
    });
  }
}
