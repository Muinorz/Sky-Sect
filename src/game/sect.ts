import * as THREE from 'three';
import {
  AUC,
  BN,
  canLineageUseWeaponCategory,
  CH,
  computeLineageSkillPower,
  computeWorkerSpecialty,
  COST,
  CP,
  DISCIPLE_GRADE_META,
  DISCIPLE_NAMES,
  type DiscipleGrade,
  ensureDiscipleQuest,
  ERA,
  FN,
  getBossRespawnSec,
  getDiscipleExpNeed,
  getDiscipleQuestBonus,
  getIslandExpandEssenceCost,
  getLineageSkillScaling,
  getMinionRespawnSec,
  getWeaponCategoryPerk,
  getWorkerCraftNextThreshold,
  getWorkerCraftRank,
  LINEAGE_ARENA,
  LINEAGE_KITS,
  LINEAGE_SCROLL_CRAFT_COST,
  LN,
  LN_MOVES,
  MV,
  NB,
  PROCESSING_RECIPE_MAP,
  PROCESSING_RECIPES,
  RAW_RESOURCE_META,
  RECRUIT_PITY_IMMORTAL,
  RECRUIT_PITY_RARE,
  rollDiscipleGrade,
  rollDisciplePersonalQuest,
  SHOP_CATEGORIES,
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
  awakenSealedWeapon,
  canEquipGear,
  effStats,
  ensureDiscipleGear,
  GEAR_RARITY_NAME,
  GEAR_SLOT_SHORT,
  GEAR_SLOTS,
  computeGearStats,
  gearSalvageValue,
  gearScore,
  getDiscipleAttackSpeed,
  getDiscipleMoveSpeed,
  getDiscipleWeaponCategory,
  getWeaponAnimGroup,
  getWeaponCombatProfile,
  getWeaponFxColor,
  LINEAGE_ARMOR_ELEMENT,
  type MonsterDropRank,
  pickWeaponCombo,
  previewLineageSwitchGear,
  rollGearItem,
  rollMonsterDropGear,
  type WeaponSpecialAttack,
  type WeaponSpecialChoreo,
} from './gear';
import { createLabelSprite, gBox, gCone, gCyl, gDodeca, gIco, gLowPolyHead, gOcta, gSph, grp, mkMesh, pbrMat } from './materials';
import { buildSectHall } from './models/buildings';
import {
  buildBossMesh,
  buildMonsterGroupMesh,
  buildMonsterMesh,
  computeAvatarMinBodyY,
  createTacticianTurret,
  dressAvatar,
  ELEMENT_PRIMARY_HEX,
  getWeaponEmitPoints,
  isElderMasterFemale,
  setVillagerBackpack,
} from './models/characters';
import {
  createEternalArenaIsland,
  createMonsterArchipelago,
  type EternalArenaIslandHandle,
  type IslandCollider,
  type MonsterIslandHandle,
} from './models/islands';
import {
  createEternalEnemy,
  defaultTowerState,
  getEternalEnemyRewards,
  getTowerSectBonus,
  MONSTER_GROUPS,
  TOWER_MAX_SQUAD,
  type MonsterGroupId,
  type MonsterPendingAttack,
  type TowerCombatLogEntry,
  type TowerEnemyRuntime,
  type TowerPartyMember,
  type TowerRunState,
} from './tower';
import {
  discipleLookKey,
  ensureDiscipleLook,
  resolveVillagerBodyMetrics,
  rollDiscipleLook,
} from './appearance';
import { setActivePortraitSkins } from './portraitStudio';
import {
  ensureSectSkinState,
  formatSkinBonusSummary,
  getActiveCharSkin,
  getActiveWeaponSkin,
  getCharSkinDef,
  getWeaponSkinCategory,
  getWeaponSkinDef,
  rollSkinGachaEntry,
  setActiveSectSkins,
  SKIN_GACHA_COSTS,
  SKIN_TICKET_BOSS_RATES,
  unlockOrUpgradeSkinWithShards,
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
  getSectTitleInfo,
  getWeeklyAllClearBonus,
  MONTHLY_QUEST_COUNT,
  rollSectCommission,
  SECT_MAX_LEVEL,
  SECT_MILESTONE_CHAINS,
  SECT_QUEST_BALANCE_VERSION,
  syncPeriodRewardsToLevel,
  WEEKLY_QUEST_COUNT,
} from './sectLevel';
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
import { getTwoHandWeaponGripPoint, solveDiscipleLeftHandOnWeapon } from './armPose';
import { computeTwoHandToolPose, evalHeavyTwoHandSwing, evalQinggongJump, getTwoHandToolRoll, lerp, pick, rnd, turn, WorldState } from './world';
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
  ForgeElement,
  ForgeMold,
  GearItem,
  GearSlot,
  GhostVector3,
  IslandZone,
  LineageAwakenEvent,
  LineageCeremonySnapshot,
  LineageSkillDef,
  MerchantSaleItem,
  MerchantVisitReceipt,
  PendingRecruitEntry,
  ProcessingJob,
  ProcessingRecipe,
  RawResourceKey,
  RecruitBoardState,
  RecruitCandidate,
  SealTier,
  SectIndustryState,
  ShopCategoryId,
  SkillSlotKey,
  WeaponAnimGroup,
  RecruitFocus,
  SectDailyState,
  SectEnhanceState,
  SectLevelState,
  SectMissionEntry,
  SectPeriodQuestState,
  SectSkinState,
  SectState,
  SkinBannerMode,
  SkinPullResultItem,
  SkinStatFocus,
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

interface ChargedComboStep {
  choreo: WeaponSpecialChoreo;
  moveId: number;
  durMul: number;
  dmgRatio: number;
  hop?: boolean;
}

const CHARGED_COMBO_CHAINS: Record<WeaponSpecialChoreo, [ChargedComboStep[], ChargedComboStep[]]> = {
  cyclone: [
    [
      { choreo: 'flurry', moveId: 4, durMul: 0.68, dmgRatio: 0.42 },
      { choreo: 'cyclone', moveId: 4, durMul: 0.84, dmgRatio: 0.54, hop: true },
      { choreo: 'cleave', moveId: 2, durMul: 0.88, dmgRatio: 0.72, hop: true },
    ],
    [
      { choreo: 'pierce', moveId: 3, durMul: 0.65, dmgRatio: 0.40 },
      { choreo: 'cyclone', moveId: 4, durMul: 0.82, dmgRatio: 0.54, hop: true },
      { choreo: 'nova', moveId: 2, durMul: 0.86, dmgRatio: 0.74 },
    ],
  ],
  flurry: [
    [
      { choreo: 'pierce', moveId: 3, durMul: 0.64, dmgRatio: 0.40 },
      { choreo: 'flurry', moveId: 4, durMul: 0.78, dmgRatio: 0.54 },
      { choreo: 'cyclone', moveId: 4, durMul: 0.84, dmgRatio: 0.74, hop: true },
    ],
    [
      { choreo: 'flurry', moveId: 4, durMul: 0.68, dmgRatio: 0.42 },
      { choreo: 'cleave', moveId: 2, durMul: 0.74, dmgRatio: 0.52, hop: true },
      { choreo: 'pierce', moveId: 3, durMul: 0.80, dmgRatio: 0.74 },
    ],
  ],
  cleave: [
    [
      { choreo: 'flurry', moveId: 4, durMul: 0.68, dmgRatio: 0.40 },
      { choreo: 'pierce', moveId: 3, durMul: 0.70, dmgRatio: 0.52 },
      { choreo: 'cleave', moveId: 2, durMul: 0.88, dmgRatio: 0.76, hop: true },
    ],
    [
      { choreo: 'pierce', moveId: 3, durMul: 0.66, dmgRatio: 0.42 },
      { choreo: 'cyclone', moveId: 4, durMul: 0.82, dmgRatio: 0.54, hop: true },
      { choreo: 'cleave', moveId: 2, durMul: 0.88, dmgRatio: 0.72, hop: true },
    ],
  ],
  pierce: [
    [
      { choreo: 'barrage', moveId: 5, durMul: 0.64, dmgRatio: 0.40 },
      { choreo: 'flurry', moveId: 4, durMul: 0.68, dmgRatio: 0.52 },
      { choreo: 'pierce', moveId: 3, durMul: 0.82, dmgRatio: 0.76 },
    ],
    [
      { choreo: 'pierce', moveId: 3, durMul: 0.64, dmgRatio: 0.42 },
      { choreo: 'cyclone', moveId: 4, durMul: 0.78, dmgRatio: 0.54, hop: true },
      { choreo: 'nova', moveId: 2, durMul: 0.82, dmgRatio: 0.72 },
    ],
  ],
  barrage: [
    [
      { choreo: 'pierce', moveId: 3, durMul: 0.64, dmgRatio: 0.40 },
      { choreo: 'barrage', moveId: 5, durMul: 0.76, dmgRatio: 0.54 },
      { choreo: 'nova', moveId: 2, durMul: 0.84, dmgRatio: 0.74 },
    ],
    [
      { choreo: 'barrage', moveId: 5, durMul: 0.68, dmgRatio: 0.42 },
      { choreo: 'flurry', moveId: 4, durMul: 0.72, dmgRatio: 0.52 },
      { choreo: 'pierce', moveId: 3, durMul: 0.80, dmgRatio: 0.74 },
    ],
  ],
  nova: [
    [
      { choreo: 'flurry', moveId: 4, durMul: 0.66, dmgRatio: 0.40 },
      { choreo: 'barrage', moveId: 5, durMul: 0.74, dmgRatio: 0.54 },
      { choreo: 'nova', moveId: 2, durMul: 0.88, dmgRatio: 0.74 },
    ],
    [
      { choreo: 'pierce', moveId: 3, durMul: 0.64, dmgRatio: 0.40 },
      { choreo: 'cyclone', moveId: 4, durMul: 0.80, dmgRatio: 0.54, hop: true },
      { choreo: 'nova', moveId: 2, durMul: 0.86, dmgRatio: 0.74 },
    ],
  ],
  sanctuary: [
    [
      { choreo: 'barrage', moveId: 5, durMul: 0.68, dmgRatio: 0.40 },
      { choreo: 'cyclone', moveId: 4, durMul: 0.80, dmgRatio: 0.54, hop: true },
      { choreo: 'sanctuary', moveId: 2, durMul: 0.88, dmgRatio: 0.74 },
    ],
    [
      { choreo: 'flurry', moveId: 4, durMul: 0.68, dmgRatio: 0.42 },
      { choreo: 'nova', moveId: 2, durMul: 0.78, dmgRatio: 0.54 },
      { choreo: 'sanctuary', moveId: 2, durMul: 0.86, dmgRatio: 0.72 },
    ],
  ],
};

function pickChargedComboChain(base: WeaponSpecialChoreo): ChargedComboStep[] {
  const pair = CHARGED_COMBO_CHAINS[base] || CHARGED_COMBO_CHAINS.flurry;
  return Math.random() < 0.5 ? pair[0] : pair[1];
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
const KCR = 5.5;
const KMD = 6.5;
const KENTER = 1.0;
const LR = ['Lv.1–15', 'Lv.16–35', 'Lv.36–60', 'Lv.61–999+'];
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
}

export class SectSystem {
  public scene: THREE.Scene;
  public world: WorldState;
  public cb: SectCallbacks;

  public st: SectState;
  public IS: IslandZone[] = [];
  public bossHP: { hp: number; rs: number; lastCombatT?: number; regenFxT?: number }[][] = [];
  public MN: { hp: number; mh: number; rs: number; k: number; lastCombatT?: number; regenFxT?: number }[][] = [];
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
  public towerArenaParties: {
    vsIdx: number;
    baseX: number;
    baseZ: number;
    x: number;
    y: number;
    z: number;
    vx: number;
    vz: number;
    yaw: number;
    tx: number;
    tz: number;
    flankA: number;
    strafeDir: number;
    strafeT: number;
    jumpT: number;
    jumpDur: number;
    jumpH: number;
    jumpCd: number;
    jumpType: 'leap' | 'dodge' | 'slam';
    landT: number;
    rwb: number;
    rph: number;
    swt: number;
    swD: number;
    cd: number;
    combo: number;
    ch?: number[];
    ci: number;
    drawn: number;
    needReady: number;
    readyT: number;
    comboPause: number;
    chg: number;
    chargeHold: boolean;
    chargeT: number;
    chargeDur: number;
    chargeFxCd: number;
    pendingSkill?: LineageSkillDef | null;
    pendingCharge?: boolean;
    chargeSeq?: ChargedComboStep[] | null;
    chargeStepIdx?: number;
    lastTargetId?: string;
    pz?: number[];
    hurtT: number;
    isSkill: boolean;
    targetId?: string;
    guardT: number;
    guardDur: number;
    guardCd: number;
    guardCdMax: number;
    guardDeflectT: number;
    guardFxCd: number;
    dodgeT: number;
    dodgeDur: number;
    dodgeDir: number;
    entryWaitT?: number;
    introPhase?: 'walk' | 'spawn_wait' | 'ready';
    walkToX?: number;
    walkToZ?: number;
    spawnAnchorX?: number;
    spawnAnchorZ?: number;
    spawnWaitT?: number;
    waitingRespawn?: boolean;
  }[] = [];
  public towerArenaEnemies: {
    id: string;
    slotIdx: number;
    group: MonsterGroupId;
    mesh: THREE.Group;
    colorHex: number;
    isBoss: boolean;
    isElite: boolean;
    baseX: number;
    baseZ: number;
    x: number;
    y: number;
    z: number;
    vx: number;
    vz: number;
    yaw: number;
    tx: number;
    tz: number;
    swt: number;
    swD: number;
    hurtT: number;
    stunT?: number;
    baseScale: number;
    hoverY: number;
    moveSpd: number;
    windupP: number;
    windupGlowCd: number;
    hop: number;
    patrolWait: number;
    walkF?: number;
    curRotX?: number;
    spawnIntroT?: number;
    spawnIntroDur?: number;
    despawnMode?: 'wait_ko_portal' | 'vanish' | 'slain';
    despawnT?: number;
    despawnDur?: number;
    koOwnerVsIdx?: number;
    portalClosed?: boolean;
    portalClosingT?: number;
    slainFxCol?: number;
    slainYaw?: number;
    slainFxFired?: boolean;
    vanishFxFired?: boolean;
    matsCloned?: boolean;
  }[] = [];

  public v: 0 | 1 | 2 = 0; // 0 = Sky Sect, 1 = Monster Island, 2 = Eternal Arena Island
  public vi = 0; // active monster zone 0..3
  public q = 1; // pending recruit queue
  private qRefillSec = 0;
  public cps = 0;
  public tn = 0;
  public FAR = 0;

  public hall: THREE.Group;
  private sg: THREE.Sprite;
  private ml: THREE.Sprite;
  public MA: AvatarRig;
  private ceremonyParticipants: VillagerEntity[] = [];
  private ceremonyFxMap = new Map<VillagerEntity, THREE.Group>();
  private ceremonyFinishFxMap = new Map<VillagerEntity, THREE.Group>();
  private ceremonyTexCache: Partial<Record<'outer' | 'inner' | 'blade' | 'veil', THREE.CanvasTexture>> = {};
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
  private sT = 0;
  private fH = 0;
  private frTime = 0;
  private _zoneRaiders: VillagerEntity[][] = [];
  private _zoneAllRaiders: VillagerEntity[][] = [];
  private _zoneKoDisciples: VillagerEntity[][] = [];
  private _zoneSlot: number[] = [];

  private LB = gCyl(0.11, 0.17, 0.36, 6);
  private LH = gLowPolyHead(0.21, 0.21, 0.21);
  private LHM = new THREE.MeshBasicMaterial({ color: 0xe8b48a });
  private LM: Record<number, THREE.MeshBasicMaterial> = {};
  private readonly _wCol = new THREE.Color();
  private readonly _wPts = {
    guard: new THREE.Vector3(),
    mid: new THREE.Vector3(),
    tip: new THREE.Vector3(),
    cast: new THREE.Vector3(),
    alt: new THREE.Vector3(),
    altL: new THREE.Vector3(),
    slash: new THREE.Vector3(),
    leftHand: new THREE.Vector3(),
    chest: new THREE.Vector3(),
    turret: new THREE.Vector3(),
    hasAlt: false,
    hasAltL: false,
    hasLeftHand: false,
    hasChest: false,
    hasTurret: false,
  };
  private readonly _ikPoseTmp = {
    a0: 0,
    a1: 0,
    az0: 0,
    az1: 0,
    ay0: 0,
    ay1: 0,
    ea0: 0,
    ea1: 0,
    wr: 0,
    swy: 0,
    swz: 0,
  };

  constructor(scene: THREE.Scene, world: WorldState, savedSx: SectState | null, mainGender: number, cb: SectCallbacks) {
    this.scene = scene;
    this.world = world;
    this.cb = cb;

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
      this.st.lineageScrolls = Math.max(0, Math.floor(this.st.lineageScrolls || 0)) + 2;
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
          element: it.element,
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
          element: it.element,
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
    ensureDiscipleGear(d);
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
      freeRecruitUsed: false,
      keep: 0,
      wt: 0,
      asc: 0,
      tower: {
        ...defaultTowerState(),
        squadIndices: [],
      },
    };
    ensureSectSkinState(this.st);
    setActivePortraitSkins(this.st.skins);
    this.st.sectLevel = ensureSectLevelState(undefined);
    this.st.industry = this.defaultIndustryState();
    this.world.clearMerchantNpc();
    this.q = 1;
    this.qRefillSec = 0;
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
    if (cerIdx >= 0) {
      this.world.fx.cancelGuardBarrier(`g:${cerIdx}`);
      this.world.fx.cancelUltimateAura(`u:${cerIdx}`);
    }
    if (v.sx && (v.hold || v.sx.st === 'raid' || v.sx.st === 'tower')) {
      const assignedSpot = this.getAssignedCeremonySpotFor(v);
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
    }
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

  private getCeremonyTexture(kind: 'outer' | 'inner' | 'blade' | 'veil'): THREE.CanvasTexture {
    const cached = this.ceremonyTexCache[kind];
    if (cached) return cached;

    const canvas = document.createElement('canvas');
    if (kind === 'outer') {
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d')!;
      const cx = 128;
      const cy = 128;
      ctx.clearRect(0, 0, 256, 256);
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.fillStyle = 'rgba(255,255,255,0.92)';

      // Outer Bagua rings
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 118, 0, Math.PI * 2);
      ctx.stroke();

      ctx.lineWidth = 1.6;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(cx, cy, 95, 0, Math.PI * 2);
      ctx.stroke();

      // 8 Bagua trigram dashes
      ctx.lineWidth = 2.6;
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ang);
        for (let b = 0; b < 3; b++) {
          const r = 101 + b * 5.2;
          const broken = ((i >> b) & 1) === 1;
          ctx.globalAlpha = 0.85;
          if (broken) {
            ctx.beginPath();
            ctx.moveTo(-11, -r);
            ctx.lineTo(-2.5, -r);
            ctx.moveTo(2.5, -r);
            ctx.lineTo(11, -r);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.moveTo(-11, -r);
            ctx.lineTo(11, -r);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // Octagonal star frame & inner seal circle
      ctx.globalAlpha = 0.56;
      ctx.lineWidth = 1.6;
      for (let pass = 0; pass < 2; pass++) {
        ctx.beginPath();
        for (let k = 0; k <= 4; k++) {
          const a = (k / 4) * Math.PI * 2 + pass * (Math.PI / 4);
          const x = cx + Math.cos(a) * 90;
          const y = cy + Math.sin(a) * 90;
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, 62, 0, Math.PI * 2);
      ctx.stroke();
    } else if (kind === 'inner') {
      canvas.width = 192;
      canvas.height = 192;
      const ctx = canvas.getContext('2d')!;
      const cx = 96;
      const cy = 96;
      ctx.clearRect(0, 0, 192, 192);
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.fillStyle = 'rgba(255,255,255,0.9)';

      ctx.lineWidth = 2.4;
      ctx.globalAlpha = 0.88;
      ctx.beginPath();
      ctx.arc(cx, cy, 84, 0, Math.PI * 2);
      ctx.stroke();

      // 6-point hexagram + lotus tips
      ctx.lineWidth = 1.8;
      ctx.globalAlpha = 0.72;
      for (let p = 0; p < 2; p++) {
        ctx.beginPath();
        for (let k = 0; k <= 3; k++) {
          const a = (k / 3) * Math.PI * 2 + p * (Math.PI / 3);
          const x = cx + Math.cos(a) * 78;
          const y = cy + Math.sin(a) * 78;
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a);
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.moveTo(0, -40);
        ctx.quadraticCurveTo(14, -60, 0, -82);
        ctx.quadraticCurveTo(-14, -60, 0, -40);
        ctx.stroke();
        ctx.restore();
      }
    } else if (kind === 'blade') {
      canvas.width = 64;
      canvas.height = 192;
      const ctx = canvas.getContext('2d')!;
      ctx.clearRect(0, 0, 64, 192);

      const grad = ctx.createRadialGradient(32, 96, 4, 32, 96, 86);
      grad.addColorStop(0, 'rgba(255,255,255,0.95)');
      grad.addColorStop(0.45, 'rgba(255,255,255,0.48)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(32, 8);
      ctx.quadraticCurveTo(54, 96, 32, 184);
      ctx.quadraticCurveTo(10, 96, 32, 8);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,0.96)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(32, 16);
      ctx.lineTo(32, 176);
      ctx.stroke();
    } else {
      canvas.width = 64;
      canvas.height = 128;
      const ctx = canvas.getContext('2d')!;
      ctx.clearRect(0, 0, 64, 128);
      const grad = ctx.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.32, 'rgba(255,255,255,0.22)');
      grad.addColorStop(0.75, 'rgba(255,255,255,0.62)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 128);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    this.ceremonyTexCache[kind] = tex;
    return tex;
  }

  private ensureCeremonyFxFor(v: VillagerEntity): THREE.Group {
    const existing = this.ceremonyFxMap.get(v);
    if (existing) return existing;
    const g = new THREE.Group();

    const outerMat = new THREE.MeshBasicMaterial({
      map: this.getCeremonyTexture('outer'),
      color: 0xffd26a,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const sealOuter = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.36), outerMat);
    sealOuter.rotation.x = -Math.PI / 2;
    sealOuter.position.y = 0.028;
    sealOuter.renderOrder = 3;
    g.add(sealOuter);

    const innerMat = new THREE.MeshBasicMaterial({
      map: this.getCeremonyTexture('inner'),
      color: 0x8ef2dc,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const sealInner = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92), innerMat);
    sealInner.rotation.x = -Math.PI / 2;
    sealInner.position.y = 0.06;
    sealInner.renderOrder = 4;
    g.add(sealInner);

    const veilMat = new THREE.MeshBasicMaterial({
      map: this.getCeremonyTexture('veil'),
      color: 0xffe49a,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const veil = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.25, 1.18, 16, 1, true), veilMat);
    veil.position.y = 0.62;
    veil.renderOrder = 4;
    g.add(veil);

    const bladeGeo = new THREE.PlaneGeometry(0.13, 0.5);
    const bladeMat = new THREE.MeshBasicMaterial({
      map: this.getCeremonyTexture('blade'),
      color: 0xffdf86,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const blades: THREE.Mesh[] = [];
    for (let k = 0; k < 4; k++) {
      const blade = new THREE.Mesh(bladeGeo, bladeMat);
      blade.rotation.order = 'YXZ';
      blade.renderOrder = 5;
      g.add(blade);
      blades.push(blade);
    }

    g.userData = {
      sealOuter,
      outerMat,
      sealInner,
      innerMat,
      veil,
      veilMat,
      blades,
      bladeMat,
      orbitPhase: 0,
      hoverPhase: 0,
    };
    g.visible = false;
    this.scene.add(g);
    this.ceremonyFxMap.set(v, g);
    return g;
  }

  private ensureCeremonyFinishFxFor(v: VillagerEntity): THREE.Group {
    const existing = this.ceremonyFinishFxMap.get(v);
    if (existing) return existing;
    const g = new THREE.Group();

    const shockMat = new THREE.MeshBasicMaterial({
      map: this.getCeremonyTexture('outer'),
      color: 0xffdf80,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const shockSeal = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), shockMat);
    shockSeal.rotation.x = -Math.PI / 2;
    shockSeal.position.y = 0.035;
    shockSeal.renderOrder = 4;
    g.add(shockSeal);

    const pillarMat = new THREE.MeshBasicMaterial({
      map: this.getCeremonyTexture('veil'),
      color: 0xffdf80,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.42, 4.2, 16, 1, true), pillarMat);
    pillar.position.y = 2.1;
    pillar.renderOrder = 5;
    g.add(pillar);

    const haloMat = new THREE.MeshBasicMaterial({
      map: this.getCeremonyTexture('inner'),
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const ascendHalo = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 1.24), haloMat);
    ascendHalo.rotation.x = -Math.PI / 2;
    ascendHalo.renderOrder = 5;
    g.add(ascendHalo);

    const crownMat = new THREE.MeshBasicMaterial({
      map: this.getCeremonyTexture('inner'),
      color: 0xfff3c4,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const crownHalo = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 1.08), crownMat);
    crownHalo.rotation.order = 'YXZ';
    crownHalo.renderOrder = 6;
    g.add(crownHalo);

    const wingGeo = new THREE.PlaneGeometry(0.16, 0.64);
    const wingMat = new THREE.MeshBasicMaterial({
      map: this.getCeremonyTexture('blade'),
      color: 0xffdf80,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const wingBlades: THREE.Mesh[] = [];
    for (let k = 0; k < 6; k++) {
      const wb = new THREE.Mesh(wingGeo, wingMat);
      wb.rotation.order = 'YXZ';
      wb.renderOrder = 6;
      g.add(wb);
      wingBlades.push(wb);
    }

    g.userData = {
      shockSeal,
      shockMat,
      pillar,
      pillarMat,
      ascendHalo,
      haloMat,
      crownHalo,
      crownMat,
      wingBlades,
      wingMat,
    };
    g.visible = false;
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
        const soldCoins = this.getGearSellCoins(stashedWeapon);
        if (soldCoins > 0) this.cb.addGems(soldCoins);
        stashedWeaponName = `${stashedWeapon.name} (+${soldCoins}🪙)`;
      }
      const newMaxHp = Math.max(1, this.maxHpOf(d));
      d.hp = hpRatio >= 0.99 ? newMaxHp : Math.max(1, Math.min(newMaxHp, Math.round(hpRatio * newMaxHp)));
      if (v.skCds) v.skCds = [0, 0, 0, 0];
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
    ensureDiscipleGear(d);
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
    ensureDiscipleGear(d);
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

  public getCandidateHireCost(rarity: number): number {
    return [50, 75, 110, 180][Math.max(0, Math.min(3, rarity | 0))] ?? 50;
  }

  public ensureRecruitBoard(): RecruitBoardState {
    if (!this.st.recruit || !Array.isArray(this.st.recruit.pool)) {
      this.st.recruit = {
        pool: [],
        freePicks: 0,
        pity: 0,
        focus: 'any',
      };
    }
    const board = this.st.recruit;
    if (!board.focus) board.focus = 'any';
    if (!Number.isFinite(board.pity)) board.pity = 0;
    if (!Number.isFinite(board.freePicks)) board.freePicks = 0;

    if (board.pool.length < 3) {
      const used = new Set(board.pool.map((c) => c.d.name).filter(Boolean) as string[]);
      while (board.pool.length < 3) {
        const d = this.rollRandomDisciple(0, true, board.focus, used);
        if (d.name) used.add(d.name);
        board.pool.push({
          id: `rc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
          d,
          locked: false,
          hired: false,
        });
      }
      if (this.q > 0 && !this.st.freeRecruitUsed && (board.freePicks || 0) <= 0) {
        board.freePicks = 1;
      }
    }
    return board;
  }

  public setRecruitFocus(focus: RecruitFocus): void {
    const board = this.ensureRecruitBoard();
    board.focus = focus;
  }

  public toggleCandidateLock(candidateId: string): boolean {
    const board = this.ensureRecruitBoard();
    const cand = board.pool.find((c) => c.id === candidateId);
    if (!cand || cand.hired) return false;
    cand.locked = !cand.locked;
    return cand.locked;
  }

  public rollRecruitPool(mode: 'free' | 'coin' | 'ess'): {
    rolled: RecruitCandidate[];
    hitPity: boolean;
    hitPityKind: 'immortal' | 'rare' | null;
  } {
    const board = this.ensureRecruitBoard();
    const replaceIndices: number[] = [];
    for (let i = 0; i < 3; i++) {
      const c = board.pool[i];
      if (!c || c.hired || !c.locked) {
        replaceIndices.push(i);
      }
    }
    if (replaceIndices.length === 0) {
      return { rolled: [], hitPity: false, hitPityKind: null };
    }

    let hitPityKind: 'immortal' | 'rare' | null = null;
    if (mode !== 'free') {
      const step = mode === 'ess' ? 2 : 1;
      const nextPity = (board.pity || 0) + step;
      if (nextPity >= RECRUIT_PITY_IMMORTAL) {
        hitPityKind = 'immortal';
        board.pity = 0;
      } else {
        if (nextPity % RECRUIT_PITY_RARE === 0) {
          hitPityKind = 'rare';
        }
        board.pity = nextPity;
      }
    }

    const used = new Set<string>();
    for (let i = 0; i < board.pool.length; i++) {
      if (!replaceIndices.includes(i) && board.pool[i]?.d.name) {
        used.add(board.pool[i].d.name!);
      }
    }
    for (const v of this.world.vs) {
      if (!v.wk && v.sx?.name) used.add(v.sx.name);
    }

    const rolled: RecruitCandidate[] = [];
    const highlightPos = replaceIndices[Math.floor(Math.random() * replaceIndices.length)];
    let rolledImmortal = false;

    for (const idx of replaceIndices) {
      const baseRoll = rollDiscipleGrade(mode, 0);
      let finalGrade: DiscipleGrade = baseRoll.grade;
      if (idx === highlightPos) {
        if (hitPityKind === 'immortal') {
          finalGrade = 3;
        } else if (hitPityKind === 'rare' && finalGrade < 2) {
          finalGrade = 2;
        }
      }
      if (finalGrade >= 3) rolledImmortal = true;

      const d = this.createNoviceDisciple(this.world.vs.length + idx, used, finalGrade);
      if (d.name) used.add(d.name);
      const cand: RecruitCandidate = {
        id: `rc_${Date.now().toString(36)}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
        d,
        locked: false,
        hired: false,
        premium: mode === 'ess' || finalGrade >= 2,
      };
      board.pool[idx] = cand;
      rolled.push(cand);
    }

    if (rolledImmortal) {
      board.pity = 0;
    }
    board.freePicks = 1;
    return { rolled, hitPity: hitPityKind !== null, hitPityKind };
  }

  public getMasterMeta(): { icon: string; name: string; activity: string; color: string; popKey?: string } {
    const icon = isElderMasterFemale(this.cb.getMain()) ? '👵' : '👴';
    const actMap: Record<string, string> = {
      walk: 'กำลังเดินตรวจสำนัก',
      sit: 'กำลังโคจรลมปราณ',
      greet: 'กำลังต้อนรับศิษย์',
      salute: 'กำลังสำรวมจิต',
      raise: 'กำลังส่งปราณช่วยศิษย์',
      cheer: 'กำลังยินดีกับชัยชนะ',
      summon_portal: '🌀 กำลังร่ายประตูมิติอัญเชิญผู้มาใหม่',
      ceremony_walk: 'กำลังเดินไปลานน้ำพุปราณทำพิธี',
      ceremony: '☯️ กำลังทำพิธีเลือกสายพลัง',
      idle: 'กำลังยืนชมสำนัก',
    };
    return {
      icon,
      name: 'ท่านอาจารย์',
      activity: actMap[this.MP.s] || 'กำลังดูแลสำนัก',
      color: '#ffd23a',
      popKey: `m_${this.MP.s}`,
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
    if (v.wk === 1) {
      const ws = v.wStats;
      const specMeta = WORKER_SPECIALTIES[ws?.specialty || 'novice'];
      const icon = specMeta.icon;
      const color = specMeta.color;
      const name = v.name || 'ชาวบ้าน';
      let activity = `ช่วยงาน${specMeta.name}`;
      if (v.job) {
        const jobAct = v.job.t === -10 ? 'ขยาย' : v.job.upgrade ? 'อัป' : 'สร้าง';
        const jobTarget = v.job.t === -10 ? 'เกาะลอยฟ้า' : v.job.title ? ` ${v.job.title}` : 'อาคาร';
        if ((v.look || 0) > 0) activity = `สำรวจจุด${jobAct}${jobTarget}`;
        else if (v._mv) activity = `ไป${jobAct}${jobTarget}`;
        else activity = `🔨 ${jobAct}${jobTarget}`;
      } else if (v.task?.drop && (v.task.dropT || 0) > 0) {
        const dropK = v.task.dropKind ?? v.carry?.t;
        activity =
          dropK === 2
            ? 'เก็บผักเข้าคลัง'
            : dropK === 1
            ? 'เก็บหินเข้าคลัง'
            : dropK === 3
            ? 'เก็บดินเข้าคลัง'
            : dropK === 4
            ? 'เก็บน้ำเข้าคลัง'
            : dropK === 0
            ? 'เก็บไม้เข้าคลัง'
            : 'เก็บของเข้าคลัง';
      } else if (v.carry) {
        activity =
          v.carry.t === 2
            ? 'ขนผักเข้าคลัง'
            : v.carry.t === 1
            ? 'ขนหินเข้าคลัง'
            : v.carry.t === 3
            ? 'ขนดินเข้าคลัง'
            : v.carry.t === 4
            ? 'ขนน้ำเข้าคลัง'
            : 'ขนไม้เข้าคลัง';
      } else if (v.fe) {
        activity = v.fe.ph === 0 ? 'ตักปุ๋ย' : v.fe.ph === 1 ? 'แบกปุ๋ยไปแปลง' : 'ใส่ปุ๋ยแปลงผัก';
      } else if (v.pk?.td) {
        activity = v._mv ? 'เดินไปดูแลแปลง' : 'ดูแลแปลงสมุนไพร';
      } else if (v.task && !v.task.drop) {
        const nType = v.task.n?.t;
        const distToTarget = Math.hypot(v.tx - v.m.position.x, v.tz - v.m.position.z);
        const atNode = !v._mv && (v.look || 0) <= 0 && (v.w || 0) > 0 && distToTarget <= 0.36;
        if (atNode) {
          activity =
            nType === 2
              ? '🌾 เก็บสมุนไพร'
              : nType === 1
              ? '⛏️ ขุดหิน'
              : nType === 3
              ? '⛏️ ขุดดิน'
              : nType === 4
              ? '🪣 ตักน้ำ'
              : '🪓 ตัดไม้';
        } else {
          activity =
            nType === 2
              ? 'เดินไปเก็บสมุนไพร'
              : nType === 1
              ? 'เดินไปขุดหิน'
              : nType === 3
              ? 'เดินไปขุดดิน'
              : nType === 4
              ? 'เดินไปตักน้ำ'
              : 'เดินไปตัดไม้';
        }
      } else if (v.br) {
        activity = v.tired ? '😮‍💨 พักฟื้นแรง' : 'เดินเล่นพักผ่อน';
      } else if (v.tired) {
        activity = '😮‍💨 เตรียมพักฟื้น';
      }
      const progress = this.world.getVillagerWorkProgress(v) ?? undefined;
      return {
        icon,
        name,
        activity,
        color,
        popKey: `wk_${v.job ? 'j' : v.task?.drop && (v.task.dropT || 0) > 0 ? 'd' : v.carry ? 'c' : v.task ? 't' : 'i'}`,
        progress,
      };
    }

    const d = v.sx;
    if (!d) {
      return { icon: '🥋', name: 'ศิษย์ใหม่', activity: 'กำลังเข้าสำนัก', color: '#fff0c4' };
    }
    const ln = d.ln;
    const icon = ln >= 0 && LN[ln] ? LN[ln].i : '🥋';
    const color = ln >= 0 && LN[ln] ? '#' + LN[ln].c.toString(16).padStart(6, '0') : '#f4e8d0';
    const name = d.name || `ศิษย์ #${this.eid(v)}`;
    let activity =
      d.ln < 0
        ? 'เป้าหมาย: ช่วยงานสำนัก & ฝึกปลุกพลัง'
        : d.ln === 5
        ? 'เป้าหมาย: บำรุงสำนัก & ปรับแต่งหุ่นกลโบราณ'
        : d.ex >= getDiscipleExpNeed(d.lv) && (!d.quest || d.quest.cur >= d.quest.target)
        ? 'เป้าหมาย: เตรียมทะลวงขั้นพลัง'
        : d.lv < (CP[d.t] || 10)
        ? 'เป้าหมาย: ฝึกฝนเพิ่มตบะ'
        : 'เป้าหมาย: บำเพ็ญเพียรในสำนัก';
    let isAtk = false;

    if ((v.drop || 0) > 0) activity = 'กำลังลงสู่สำนัก';
    else if (v.towerWalk && v.towerOnSect) activity = '🚶 กำลังเดินไปแท่นเหาะขอบเกาะนิรันดร์';
    else if (v.towerJumpIn) activity = '💨 กำลังใช้วิชาตัวเบาโดดไปสู้เกาะนิรันดร์';
    else if (v.towerJumpRet) activity = '💨 กำลังใช้วิชาตัวเบาข้ามเกาะกลับสำนัก';
    else if (v.riftExit) activity = '🌀 กำลังก้าวออกจากรอยแยกมิติ';
    else if (d.ko && typeof d.ko === 'object') {
      activity =
        d.ko.ph === 0
          ? 'กำลังคลานหลบภัย'
          : d.ko.ph === 1
          ? '🌀 กำลังนั่งร่ายเปิดรอยแยกมิติ'
          : '🌀 กำลังเข้าสู่รอยแยกมิติ';
    } else if (v.raidWarp) {
      activity =
        v.raidWarp.t < v.raidWarp.du * 0.66
          ? '🌀 กำลังเปิดรอยแยกสู่เกาะอสูร'
          : '🌀 กำลังก้าวเข้าสู่รอยแยกมิติ';
    } else if (v.retWarp) {
      activity =
        v.retWarp.t < v.retWarp.du * 0.68
          ? '🌀 กำลังนั่งร่ายเปิดรอยแยกมิติ'
          : '🌀 กำลังเข้าสู่รอยแยกมิติ';
    } else if (d.st === 'tower') {
      const vsIdx = this.world.vs.indexOf(v);
      const pv = this.towerArenaParties.find((x) => x.vsIdx === vsIdx);
      const pm = this.towerRun.party.find((m) => m.vsIdx === vsIdx);
      const duelOpp = pm?.duelEnemyId ? this.towerRun.enemies.find((e) => e.id === pm.duelEnemyId) : undefined;
      if (pv?.introPhase === 'walk') {
        activity = '🚶 กำลังเดินเข้าสู่จุดประลอง';
      } else if (pv?.introPhase === 'spawn_wait') {
        activity = '👀 กำลังประชันหน้าคู่ดวน';
      } else if (pv && pv.dodgeT > 0) {
        activity = '💨 หลบพริ้วหลีกการโจมตี!';
      } else if (pv && pv.guardT > 0) {
        activity = '🛡️ กำลังตั้งท่าป้องกันค้าง';
      } else if (pv && pv.jumpT > 0) {
        activity = 'กำลังใช้วิชาตัวเบา';
      } else if (duelOpp && duelOpp.hp <= 0) {
        activity = `⏳ ชนะแล้ว! รอสุ่มคู่ดวน (${Math.max(1, Math.ceil(duelOpp.respawnT || 0))}วิ)`;
      } else if (v.atkMove && v.atkMove.t > 0) {
        const tag = v.atkMove.isCharging
          ? '⏳ กำลังชาร์จ'
          : v.atkMove.isCharged
          ? '⚡ ชุดพิเศษอาวุธ'
          : v.atkMove.skillSlot === 'ult'
          ? '🔥 อันติ'
          : v.atkMove.skillSlot === 's1'
          ? '⚡ ทักษะ 1'
          : v.atkMove.skillSlot === 's2'
          ? '⚡ ทักษะ 2'
          : v.atkMove.skillSlot === 's3'
          ? '🌟 ทักษะ 3'
          : '⚡ ท่า';
        activity = `${tag}: ${v.atkMove.name}`;
        isAtk = true;
      } else if (v.av2?.towerWt || v.av2?.wt) {
        activity = 'กำลังโคจรลมปราณ';
      } else if (pv && pv.readyT > 0) {
        activity = 'กำลังตั้งท่าเตรียมดวน 1-1';
      } else if (duelOpp) {
        activity = `⚔️ ดวน 1-1 กับ ${duelOpp.name} (Lv.${duelOpp.lv})`;
      } else {
        activity = '⚔️ รอคู่ดวนเกาะนิรันดร์';
      }
    }
    else if (d.ceremony) {
      activity =
        d.ceremony.phase === 'walk'
          ? 'เป้าหมาย: เดินไปลานน้ำพุปราณทำพิธี'
          : `☯️ กำลังเข้าพิธีที่ลานน้ำพุ (${Math.max(1, Math.ceil(d.ceremony.remSec))}วิ)`;
    } else if (d.dao) activity = 'กำลังตรัสรู้เต๋า';
    else if (d.as) activity = d.as.ph === 0 ? 'กำลังเดินสู่สุสาน' : d.as.ph === 1 ? 'กำลังประสานมือจุติ' : 'กำลังขึ้นสู่สุสานเซียน';
    else if (d.st === 'raid' && v.hold) {
      if (v.rsT && this.frTime - v.rsT.k < 0.35) activity = 'กำลังวิ่งช่วยสหาย';
      else if ((v.av2?.dodgeT || 0) > 0) activity = '💨 หลบพริ้วหลีกการโจมตี!';
      else if ((v.av2?.guardT || 0) > 0) activity = '🛡️ กำลังตั้งท่าป้องกันค้าง';
      else if (v.av2?.lp) activity = 'กำลังใช้วิชาตัวเบา';
      else if (v.atkMove && v.atkMove.t > 0) {
        const tag = v.atkMove.isCharging
          ? '⏳ กำลังชาร์จ'
          : v.atkMove.isCharged
          ? '⚡ ชุดพิเศษอาวุธ'
          : v.atkMove.skillSlot === 'ult'
          ? '🔥 อันติ'
          : v.atkMove.skillSlot === 's1'
          ? '⚡ ทักษะ 1'
          : v.atkMove.skillSlot === 's2'
          ? '⚡ ทักษะ 2'
          : v.atkMove.skillSlot === 's3'
          ? '🌟 ทักษะ 3'
          : '⚡ ท่า';
        activity = `${tag}: ${v.atkMove.name}`;
        isAtk = true;
      } else if (v.av2?.mvg) activity = d.fm ? 'เป้าหมาย: เข้าประชิดสมุนอสูร' : 'เป้าหมาย: เข้าประชิดบอส';
      else if ((v.av2?.readyT || 0) > 0) activity = 'กำลังตั้งท่าเตรียมโจมตี';
      else if (v.av2?.wt) activity = 'กำลังโคจรลมปราณ';
      else if (d.fm) activity = 'กำลังปราบสมุนอสูร';
      else activity = 'กำลังรุมตีบอส';
    } else if (this.isDiscipleOnboarding(d)) {
      const ob = d.onboard!;
      if (ob.step === 'greet') {
        activity = ob.sub === 1 ? '🙏 กำลังพูดคุยทักทายท่านอาจารย์' : 'เป้าหมาย: เดินไปทักทายท่านอาจารย์';
      } else if (ob.step === 'explore') {
        activity = ob.sub === 1 ? '👀 กำลังเดินชมสำนัก' : 'เป้าหมาย: เดินสำรวจสำนัก';
      } else if (ob.step === 'gather') {
        activity =
          ob.sub === 1
            ? '🪓 กำลังตัดไม้มาสร้างเรือนเอง'
            : ob.sub === 2
            ? '🪵 กำลังขนไม้ไปลานเรือน'
            : ob.sub === 3
            ? 'เป้าหมาย: เดินไปขุดหินสร้างเรือน'
            : ob.sub === 4
            ? '⛏️ กำลังขุดหินมาสร้างเรือนเอง'
            : 'เป้าหมาย: เดินไปตัดไม้สร้างเรือน';
      } else {
        activity =
          ob.sub === 1
            ? '🔨 กำลังสร้างเรือนพักส่วนตัว'
            : v.carry
            ? '🪨 กำลังขนหินไปสร้างเรือนส่วนตัว'
            : 'เป้าหมาย: เดินไปสร้างเรือนส่วนตัว';
      }
    } else if (d.houseUp) {
      const hu = d.houseUp;
      if (hu.step === 'gather') {
        activity =
          hu.sub === 1
            ? `🪓 กำลังตัดไม้อัปเรือน Lv.${hu.targetLv}`
            : hu.sub === 2
            ? `🪵 กำลังขนไม้ไปอัปเรือน Lv.${hu.targetLv}`
            : hu.sub === 3
            ? `เป้าหมาย: เดินไปขุดหินอัปเรือน Lv.${hu.targetLv}`
            : hu.sub === 4
            ? `⛏️ กำลังขุดหินอัปเรือน Lv.${hu.targetLv}`
            : `เป้าหมาย: เดินไปตัดไม้อัปเรือน Lv.${hu.targetLv}`;
      } else {
        activity =
          hu.sub === 1
            ? `🔨 กำลังอัปเกรดเรือนเป็น Lv.${hu.targetLv}`
            : v.carry
            ? `🪨 กำลังขนหินไปอัปเรือน Lv.${hu.targetLv}`
            : `เป้าหมาย: เดินไปอัปเรือน Lv.${hu.targetLv}`;
      }
    } else if (d.st === 'heal') {
      activity =
        v.br?.k === 'sleep'
          ? v.br.t > 0
            ? '🛌 นอนพักฟื้นบาดแผล'
            : 'เป้าหมาย: เดินไปนอนพักฟื้นบนเตียง'
          : v._mv
          ? 'เป้าหมาย: เดินไปเรือนหมอ'
          : 'กำลังพักรักษาตัว';
    } else if (v.job) {
      const jobAct = v.job.t === -10 ? 'ขยายเกาะ' : v.job.upgrade ? 'อัปเกรด' : 'ก่อสร้าง';
      const jobTarget = v.job.t === -10 ? ` ${v.job.title || 'เกาะลอยฟ้า'}` : v.job.title ? ` ${v.job.title}` : 'อาคาร';
      if ((v.look || 0) > 0) activity = `เป้าหมาย: สำรวจจุด${jobAct}${jobTarget}`;
      else if (v._mv) activity = `เป้าหมาย: ไป${jobAct}${jobTarget}`;
      else activity = `🔨 กำลัง${jobAct}${jobTarget}`;
    } else if (v.task?.drop && (v.task.dropT || 0) > 0) {
      const dropK = v.task.dropKind ?? v.carry?.t;
      activity =
        dropK === 2
          ? 'กำลังเก็บพืชผักเข้าคลัง'
          : dropK === 1
          ? 'กำลังเก็บหินเข้าคลัง'
          : dropK === 3
          ? 'กำลังเก็บดินเข้าคลัง'
          : dropK === 4
          ? 'กำลังเก็บน้ำเข้าคลัง'
          : dropK === 0
          ? 'กำลังเก็บไม้เข้าคลัง'
          : 'กำลังเก็บของเข้าคลัง';
    } else if (v.carry) {
      activity =
        v.carry.t === 2
          ? 'กำลังขนพืชผักเข้าคลัง'
          : v.carry.t === 1
          ? 'กำลังขนหินเข้าคลัง'
          : v.carry.t === 3
          ? 'กำลังขนดินเข้าคลัง'
          : v.carry.t === 4
          ? 'กำลังขนน้ำเข้าคลัง'
          : 'กำลังขนไม้เข้าคลัง';
    } else if (v.fe) {
      activity =
        v.fe.ph === 0
          ? v._mv
            ? 'เป้าหมาย: ไปเอาปุ๋ย'
            : 'กำลังตักปุ๋ย'
          : v.fe.ph === 1
          ? 'กำลังแบกปุ๋ยไปแปลงผัก'
          : 'กำลังใส่ปุ๋ยปลูกผัก';
    } else if (v.tr) {
      if (v.tr.t <= 0 && v._mv)
        activity = d.ln < 0 ? 'เป้าหมาย: เดินไปลานฝึกหัด' : 'เป้าหมาย: เดินไปลานฝึก';
      else if (v.atkMove && v.atkMove.t > 0) {
        const tag = v.atkMove.isCharging
          ? '⏳ กำลังชาร์จ'
          : v.atkMove.isCharged
          ? '⚡ ชุดพิเศษอาวุธ'
          : v.atkMove.skillSlot === 'ult'
          ? '🔥 อันติ'
          : v.atkMove.skillSlot === 's1'
          ? '⚡ ทักษะ 1'
          : v.atkMove.skillSlot === 's2'
          ? '⚡ ทักษะ 2'
          : v.atkMove.skillSlot === 's3'
          ? '🌟 ทักษะ 3'
          : '⚡ ท่า';
        activity = `${tag}: ${v.atkMove.name}`;
        isAtk = true;
      } else if ((v.tr.readyT || 0) > 0) activity = 'กำลังตั้งท่าเตรียมฝึก';
      else {
        const trMap: Record<number, string> = {
          [-1]: 'กำลังฝึกพื้นฐานยุทธ',
          0: 'กำลังฝึกเพลงกระบี่',
          1: 'กำลังฝึกกายาเหล็ก',
          2: 'กำลังฝึกคาถาธาตุ',
          3: 'กำลังฝึกวิถีโอสถ',
          4: 'กำลังฝึกยิงค่ายกล',
          5: 'กำลังฝึกทดสอบกลไกช่าง',
          6: 'กำลังฝึกฟาดดาบยักษ์',
          7: 'กำลังฝึกแทงทวนมังกร',
          8: 'กำลังฝึกยิงปืนกลปราณ',
          9: 'กำลังฝึกยันต์ปลุกเสก',
          10: 'กำลังฝึกหมัดปราณ',
          11: 'กำลังฝึกวิชาเงาเร้น',
        };
        activity = trMap[d.ln] || 'กำลังฝึกวิชา';
      }
    } else if (v.pk?.td) activity = v._mv ? 'เป้าหมาย: เดินไปดูแลสมุนไพร' : 'กำลังปลูกผักสมุนไพร';
    else if (v.task && !v.task.drop) {
      const nType = v.task.n?.t;
      const distToTarget = Math.hypot(v.tx - v.m.position.x, v.tz - v.m.position.z);
      const atNode = !v._mv && (v.look || 0) <= 0 && (v.w || 0) > 0 && distToTarget <= 0.36;
      if (atNode) {
        activity =
          nType === 2
            ? '🌾 กำลังเก็บเกี่ยวผัก'
            : nType === 1
            ? '⛏️ กำลังขุดหิน'
            : nType === 3
            ? '⛏️ กำลังขุดดิน'
            : nType === 4
            ? '🪣 กำลังตักน้ำ'
            : '🪓 กำลังตัดไม้';
      } else if ((v.look || 0) > 0) {
        activity =
          nType === 2
            ? 'เป้าหมาย: มองหาสมุนไพร'
            : nType === 1
            ? 'เป้าหมาย: มองหาศิลาปราณ'
            : nType === 3
            ? 'เป้าหมาย: มองหากองดิน'
            : nType === 4
            ? 'เป้าหมาย: มองหาบ่อน้ำ'
            : 'เป้าหมาย: มองหาไม้ทิพย์';
      } else {
        activity =
          nType === 2
            ? 'เป้าหมาย: เดินไปเก็บสมุนไพร'
            : nType === 1
            ? 'เป้าหมาย: เดินไปขุดหิน'
            : nType === 3
            ? 'เป้าหมาย: เดินไปขุดดิน'
            : nType === 4
            ? 'เป้าหมาย: เดินไปตักน้ำ'
            : 'เป้าหมาย: เดินไปตัดไม้';
      }
    } else if (v.br) {
      const ownH = this.getDiscipleHouse(d);
      const atOwnHouse =
        ownH && v.br.hubX != null && v.br.hubZ != null && Math.hypot(v.br.hubX - ownH.x, v.br.hubZ - ownH.z) < 0.25;
      if (v.br.k === 'sleep') {
        activity = v.br.t > 0 ? '🛌 กำลังนอนหลับพักผ่อนบนเตียง' : 'เป้าหมาย: เดินไปนอนพักที่เรือน';
      } else if (v._mv && !v.br.t) {
        activity = atOwnHouse
          ? 'เป้าหมาย: กลับไปพักที่เรือนส่วนตัว'
          : d.rt?.ph === 2
          ? 'เป้าหมาย: เดินไปจิบชาพักผ่อน'
          : 'เป้าหมาย: เดินไปพักฝึกจิต';
      } else if (atOwnHouse) {
        activity = '🏡 กำลังพักผ่อนที่เรือนส่วนตัว';
      } else {
        const brMap: Record<string, string> = {
          sit: d.rt?.ph === 2 ? 'กำลังจิบชาสนทนา' : 'กำลังนั่งสมาธิ',
          drink: 'กำลังดื่มน้ำพุวิญญาณ',
          eat: 'กำลังทานอาหาร',
          chat: 'กำลังสนทนากับสหาย',
          stretch: 'กำลังโคจรลมปราณ',
          dance: 'กำลังรำกระบวนท่า',
          look: 'กำลังศึกษาคัมภีร์',
          teachat: 'กำลังจิบชาสนทนา',
          sleep: '🛌 กำลังนอนหลับพักผ่อน',
        };
        activity = brMap[v.br.k] || 'กำลังฝึกจิต';
      }
    } else if (v.pk) activity = v._mv ? 'เป้าหมาย: เดินไปชมวิวสำนัก' : 'กำลังชมวิวสำนัก';
    let popKey = 'idle';
    if ((v.drop || 0) > 0) popKey = 'drop';
    else if (v.towerWalk && v.towerOnSect) popKey = 'tower_walk_pad';
    else if (v.towerJumpIn) popKey = 'tower_jump_in';
    else if (v.towerJumpRet) popKey = 'tower_jump_ret';
    else if (v.riftExit) popKey = 'rift_exit';
    else if (d.ko && typeof d.ko === 'object') popKey = `ko_${d.ko.ph}`;
    else if (v.raidWarp) popKey = 'raid_warp';
    else if (v.retWarp) popKey = 'ret_warp';
    else if (d.ceremony) popKey = `ceremony_${d.ceremony.phase}`;
    else if (d.dao) popKey = 'dao';
    else if (d.as) popKey = `as_${d.as.ph}`;
    else if (this.isDiscipleOnboarding(d)) {
      const ob = d.onboard!;
      popKey = ob.step === 'greet'
        ? ob.sub === 1
          ? 'onb_greet_talk'
          : 'onb_greet_go'
        : ob.step === 'explore'
        ? ob.sub === 1
          ? 'onb_exp_look'
          : 'onb_exp_go'
        : ob.step === 'gather'
        ? ob.sub === 1
          ? 'onb_gath_wood'
          : ob.sub === 2
          ? 'onb_carry_wood'
          : ob.sub === 4
          ? 'onb_gath_stone'
          : 'onb_gath_go'
        : ob.sub === 1
        ? 'onb_house_work'
        : 'onb_house_go';
    } else if (d.houseUp) {
      const hu = d.houseUp;
      popKey =
        hu.step === 'gather'
          ? hu.sub === 1
            ? 'hu_gath_wood'
            : hu.sub === 2
            ? 'hu_carry_wood'
            : hu.sub === 4
            ? 'hu_gath_stone'
            : 'hu_gath_go'
          : hu.sub === 1
          ? 'hu_build_work'
          : 'hu_build_go';
    } else if (isAtk && v.atkMove?.isCharging) popKey = `chg_hold_${v.atkMove.name}`;
    else if (isAtk && v.atkMove?.isCharged) popKey = `chg_${v.atkMove.name}`;
    else if (isAtk && v.atkMove?.skillSlot && v.atkMove.skillSlot !== 'passive') popKey = `sk_${v.atkMove.name}`;
    else if (d.st === 'raid') {
      if (v.rsT && this.frTime - v.rsT.k < 0.35) popKey = 'raid_help';
      else if ((v.av2?.dodgeT || 0) > 0) popKey = 'raid_dodge';
      else if ((v.av2?.guardT || 0) > 0) popKey = 'raid_guard';
      else if (v.av2?.lp) popKey = 'raid_leap';
      else if (v.av2?.mvg) popKey = d.fm ? 'raid_go_m' : 'raid_go_b';
      else if (v.av2?.wt) popKey = 'raid_med';
      else popKey = d.fm ? 'raid_m' : 'raid_b';
    } else if (d.st === 'tower') {
      const vsIdx = this.world.vs.indexOf(v);
      const pv = this.towerArenaParties.find((x) => x.vsIdx === vsIdx);
      if (pv?.introPhase === 'walk') popKey = 'tower_walk_in';
      else if (pv?.introPhase === 'spawn_wait') popKey = 'tower_spawn_wait';
      else if (pv && pv.dodgeT > 0) popKey = 'tower_dodge';
      else if (pv && pv.guardT > 0) popKey = 'tower_guard';
      else if (pv && pv.jumpT > 0) popKey = 'tower_leap';
      else popKey = 'tower_fight';
    } else if (d.st === 'heal') popKey = v._mv ? 'heal_go' : 'heal_do';
    else if (v.job) popKey = v._mv ? 'job_go' : 'job_do';
    else if (v.task?.drop && (v.task.dropT || 0) > 0) popKey = 'store_drop';
    else if (v.carry) popKey = `carry_${v.carry.t}`;
    else if (v.fe) popKey = `fe_${v.fe.ph}`;
    else if (v.tr) popKey = v.tr.t <= 0 && v._mv ? 'train_go' : 'train_do';
    else if (v.pk?.td) popKey = v._mv ? 'farm_go' : 'farm_do';
    else if (v.task && !v.task.drop) popKey = v._mv ? `task_go_${v.task.n?.t ?? 0}` : `task_do_${v.task.n?.t ?? 0}`;
    else if (v.br) popKey = v._mv && !v.br.t ? 'br_go' : `br_${v.br.k}`;

    let progress: { pct: number; remSec?: number; label: string; color: string } | undefined;
    if (d.ko && typeof d.ko === 'object') {
      const rate = d.ko.rs ? 2 : 1;
      if (d.ko.ph === 0) {
        progress = {
          pct: Math.round(Math.max(0, Math.min(1, d.ko.t / KCR)) * 100),
          remSec: Math.max(0, (KCR - d.ko.t) / rate),
          label: 'คลานหลบภัย',
          color: '#7ac8ff',
        };
      } else if (d.ko.ph === 1) {
        progress = {
          pct: Math.round(Math.max(0, Math.min(1, d.ko.t / KMD)) * 100),
          remSec: Math.max(0, (KMD - d.ko.t) / rate),
          label: 'เปิดรอยแยกมิติ',
          color: '#88e6ff',
        };
      } else {
        progress = {
          pct: Math.round(Math.max(0, Math.min(1, d.ko.t / KENTER)) * 100),
          remSec: Math.max(0, (KENTER - d.ko.t) / rate),
          label: 'เข้าสู่รอยแยกมิติ',
          color: '#b4f0ff',
        };
      }
    } else if (v.raidWarp) {
      const isEntering = v.raidWarp.t >= v.raidWarp.du * 0.66;
      progress = {
        pct: Math.round(Math.max(0, Math.min(1, v.raidWarp.t / Math.max(0.1, v.raidWarp.du))) * 100),
        remSec: Math.max(0, v.raidWarp.du - v.raidWarp.t),
        label: isEntering ? 'เข้าสู่รอยแยกมิติ' : 'เปิดรอยแยกสู่เกาะอสูร',
        color: '#88e6ff',
      };
    } else if (v.retWarp) {
      const isEntering = v.retWarp.t >= v.retWarp.du * 0.68;
      progress = {
        pct: Math.round(Math.max(0, Math.min(1, v.retWarp.t / Math.max(0.1, v.retWarp.du))) * 100),
        remSec: Math.max(0, v.retWarp.du - v.retWarp.t),
        label: isEntering ? 'เข้าสู่รอยแยกมิติ' : 'เปิดรอยแยกมิติ',
        color: '#88e6ff',
      };
    } else if (v.towerJumpIn) {
      const ji = v.towerJumpIn;
      progress = {
        pct: Math.round(Math.max(0, Math.min(1, ji.t / Math.max(0.1, ji.du))) * 100),
        remSec: Math.max(0, ji.du - ji.t),
        label: 'โดดข้ามสู่เกาะนิรันดร์',
        color: '#7ce2ff',
      };
    } else if (v.towerJumpRet) {
      const jr = v.towerJumpRet;
      const total = jr.delay + jr.du;
      progress = {
        pct: Math.round(Math.max(0, Math.min(1, jr.t / Math.max(0.1, total))) * 100),
        remSec: Math.max(0, total - jr.t),
        label: 'กระโดดข้ามเกาะกลับสำนัก',
        color: '#7ce2ff',
      };
    } else if (d.st === 'raid' && (v.av2?.guardT || 0) > 0) {
      const dur = Math.max(0.1, v.av2?.guardDur || 1.0);
      const rem = Math.max(0, v.av2?.guardT || 0);
      progress = {
        pct: Math.round(Math.max(0, Math.min(1, rem / dur)) * 100),
        remSec: rem,
        label: '🛡️ ตั้งท่าป้องกัน',
        color: '#6ce8ff',
      };
    } else if (d.st === 'tower' && !v.towerOnSect && !v.towerJumpIn && !v.towerJumpRet && (v.guardT || 0) > 0) {
      const dur = Math.max(0.1, v.guardDur || 1.0);
      const rem = Math.max(0, v.guardT || 0);
      progress = {
        pct: Math.round(Math.max(0, Math.min(1, rem / dur)) * 100),
        remSec: rem,
        label: '🛡️ ตั้งท่าป้องกัน',
        color: '#6ce8ff',
      };
    } else if (d.ceremony && d.ceremony.phase === 'ritual') {
      const total = Math.max(1, d.ceremony.totalSec);
      progress = {
        pct: Math.round(Math.max(0, Math.min(1, (total - d.ceremony.remSec) / total)) * 100),
        remSec: Math.max(0, d.ceremony.remSec),
        label: 'พิธีเลือกสาย',
        color: '#ffe08a',
      };
    } else if (d.dao) {
      progress = {
        pct: Math.round(Math.max(0, Math.min(1, (15 - d.dao.t) / 15)) * 100),
        remSec: Math.max(0, d.dao.t / 0.36),
        label: 'ตรัสรู้เต๋า',
        color: '#ffd23a',
      };
    } else if (d.as && d.as.ph > 0) {
      const dur = d.as.ph === 1 ? 3.4 : 4.2;
      progress = {
        pct: Math.round(Math.max(0, Math.min(1, d.as.t / dur)) * 100),
        remSec: Math.max(0, (dur - d.as.t) / 0.36),
        label: d.as.ph === 1 ? 'ประสานมือจุติ' : 'ขึ้นสู่สุสานเซียน',
        color: '#ffe08a',
      };
    } else if (
      (d.houseUp?.step === 'build' && d.houseUp.sub === 1) ||
      (d.houseUp?.step === 'gather' && (d.houseUp.sub === 1 || d.houseUp.sub === 4)) ||
      (d.onboard?.step === 'house' && d.onboard.sub === 1) ||
      (d.onboard?.step === 'gather' && (d.onboard.sub === 1 || d.onboard.sub === 4)) ||
      v.job ||
      (v.task && !v.task.drop) ||
      v.pk?.td
    ) {
      progress = this.world.getVillagerWorkProgress(v) ?? undefined;
    } else if (v.tr && v.tr.t > 0) {
      progress = {
        pct: Math.round(Math.max(0, Math.min(1, v.tr.t / 16)) * 100),
        remSec: Math.max(0, (16 - v.tr.t) / 0.36),
        label: 'ฝึกวิชา',
        color: '#6ec8ff',
      };
    } else if (d.st !== 'heal' && v.br && v.br.t > 0 && v.br.d > 0 && v.br.d < 100) {
      progress = {
        pct: Math.round(Math.max(0, Math.min(1, v.br.t / v.br.d)) * 100),
        remSec: Math.max(0, (v.br.d - v.br.t) / 0.36),
        label: v.br.k === 'sleep' ? '🛌 นอนพักผ่อน' : v.br.k === 'teachat' ? 'จิบชา' : 'พักฝึกจิต',
        color: '#c4b8e8',
      };
    }

    return { icon, name, activity, color, isAtk, lv: d.lv, cp: this.cp(d), popKey, progress };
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
      if (v.wk || !v.sx || v.sx.ln !== 5 || v.sx.st === 'raid' || v.sx.st === 'tower' || v.sx.ko) return sum;
      return sum + 0.2 + (v.sx.lv >= SKILL_UNLOCK_LVS.s3 ? 0.1 : 0) + (v.sx.lv >= SKILL_UNLOCK_LVS.ult ? 0.1 : 0);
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
      (v) => !v.wk && v.sx && v.sx.ln === 5 && v.sx.st !== 'raid' && v.sx.st !== 'tower' && !v.sx.ko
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
    return [
      Math.max(1, Math.round(((raw[0] || 0) * statMul * (1 + aBon.hpPct) + aBon.hpFlat) * combatMul)),
      Math.max(1, Math.round(((raw[1] || 0) * statMul * forge * (1 + wBon.atkPct) + wBon.atkFlat) * combatMul)),
      Math.max(1, Math.round(((raw[2] || 0) * statMul * (1 + (forge - 1) * 0.6) * (1 + aBon.defPct) + aBon.defFlat) * combatMul)),
      Math.max(1, Math.round((raw[3] || 0) * statMul * (1 + aBon.spdPct) * spdCombatMul)),
      Math.max(1, Math.round((raw[4] || 0) * statMul * (1 + wBon.qiPct) * combatMul)),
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
      (q) => !q.wk && q.sx && q.sx.ln === 5 && q.sx.st !== 'raid' && q.sx.st !== 'tower' && !q.sx.ko
    );
    const hasHomeSteward = homeStewards.length > 0;
    const hasStewardS3 = homeStewards.some((q) => q.sx!.lv >= SKILL_UNLOCK_LVS.s3);

    let bedPct = 0;
    if (hL || hasHomeSteward) {
      const beds = hL ? (hL < 5 ? 3 : hL < 10 ? 5 : hL < 20 ? 8 : hL < 30 ? 12 : 999) : 3;
      const bedList = this.world.vs
        .filter((q) => q.sx && q.sx.st !== 'raid' && q.sx.st !== 'tower' && q.sx.hp < this.maxHpOf(q.sx))
        .sort((a, b) => a.sx!.hp / this.maxHpOf(a.sx!) - b.sx!.hp / this.maxHpOf(b.sx!))
        .slice(0, beds);
      if (bedList.includes(v)) {
        const rawBedPct = (hL ? 0.005 + 0.005 * Math.min(1, hL / 30) : 0.003) + (hasHomeSteward ? 0.0025 : 0) + (hasStewardS3 ? 0.004 : 0);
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
      (q) => !q.wk && q.sx && q.sx.ln === 5 && q.sx.st !== 'raid' && q.sx.st !== 'tower' && !q.sx.ko
    );
    const hasStewardS2 = homeStewards.some((q) => q.sx!.lv >= SKILL_UNLOCK_LVS.s2);
    const hasStewardUlt = homeStewards.some((q) => q.sx!.lv >= SKILL_UNLOCK_LVS.ult);
    const stewardCoinMul = (hasStewardS2 ? 1.25 : 1) * (hasStewardUlt ? 1.15 : 1);
    const gatherSkillSum = this.world.vs.reduce(
      (sum, q) => (q.sx && q.sx.ln === 5 && q.sx.st !== 'raid' && q.sx.st !== 'tower' && !q.sx.ko ? sum + 1.2 : sum),
      0
    );
    return (1 + 0.15 * gf(mL)) * (1 + 0.05 * gatherSkillSum) * stewardCoinMul;
  }

  public getGearSellCoins(item: GearItem): number {
    return Math.max(1, Math.round(gearSalvageValue(item) * this.getMarketBonus()));
  }

  public getProsperityInfo(): {
    score: number;
    era: number;
    eraName: string;
    nextEraScore: number | null;
    nextEraName: string | null;
    prevEraScore: number;
  } {
    let score = 0;
    for (const b of this.world.bl) {
      if (!b.dead) score += FN(b.t) ? b.l : 0.5;
    }
    const era = score < 15 ? 0 : score < 45 ? 1 : score < 80 ? 2 : score < 125 ? 3 : 4;
    const thresholds = [0, 15, 45, 80, 125];
    const nextIdx = era < 4 ? era + 1 : null;
    return {
      score: Math.floor(score),
      era,
      eraName: ERA[era] || ERA[0],
      prevEraScore: thresholds[era] ?? 0,
      nextEraScore: nextIdx != null ? thresholds[nextIdx] : null,
      nextEraName: nextIdx != null ? ERA[nextIdx] : null,
    };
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

  public getSectLevelBuffs(): {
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
    const sl = this.getSectLevelState();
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

  public getSectMilestones(): {
    id: string;
    icon: string;
    category: string;
    tierIdx: number;
    totalTiers: number;
    title: string;
    desc: string;
    cur: number;
    target: number;
    rewardExp: number;
    rewardGems: number;
    rewardEs: number;
    ready: boolean;
    allDone: boolean;
  }[] {
    const sl = this.getSectLevelState();
    const el = this.el_();
    const elites = el.length;
    const awakened = el.filter((v) => v.sx && v.sx.ln >= 0).length;
    const buildSum = this.world.bl.reduce((s, b) => s + (!b.dead && FN(b.t) ? b.l || 0 : 0), 0);
    const gatheredTotal = (sl.counters.gathered || 0) + (sl.counters.farmed || 0);
    const towerBest = this.getTowerState().bestFloor || 0;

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

  public getSectClaimableCount(): number {
    const sl = this.getSectLevelState();
    let count = 0;
    for (let lv = 2; lv <= sl.lv; lv++) {
      if (!sl.claimedLevels.includes(lv)) count++;
    }
    for (const m of this.getSectMilestones()) {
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

  public getSectVillagers(): {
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
  }[] {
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
    for (let i = 0; i < this.world.vs.length; i++) {
      const v = this.world.vs[i];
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
      const meta = this.getActorMeta(v);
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
        moveSpd: +(ws?.moveSpd || 1).toFixed(2),
        endurance: +end.toFixed(2),
        activity: meta.activity,
        heightCm: vBody.heightCm,
        weightKg: vBody.weightKg,
      });
    }
    return rows;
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
    const tickets = Math.max(0, Math.floor(q.rewardTickets || 0));
    if (tickets > 0) this.addSkinTickets(tickets);
    this.grantSectExp(q.rewardExp);

    if (!silent) {
      this.cb.sfx('quest');
      const tkTxt = tickets > 0 ? ` · +${tickets}🎫` : '';
      this.cb.toast(`📅 รับรางวัลรายวัน "${q.title}": +${q.rewardExp} EXP สำนัก · +${q.rewardGems}🪙${tkTxt}`);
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
    if (b.tickets > 0) this.addSkinTickets(b.tickets);
    if (b.scrolls > 0) this.addLineageScrolls(b.scrolls);
    this.grantSectExp(b.exp);

    if (!silent) {
      this.cb.sfx('quest');
      const tkTxt = b.tickets > 0 ? ` · +${b.tickets}🎫` : '';
      const scTxt = b.scrolls > 0 ? ` · +${b.scrolls}📜` : '';
      this.cb.toast(`🌟 หีบรายวัน ${daily.quests.length}/${daily.quests.length}: +${b.exp} EXP สำนัก · +${b.gems}🪙 · +${b.es}🔮${tkTxt}${scTxt}`);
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
    const tickets = Math.max(0, Math.floor(q.rewardTickets || 0));
    if (tickets > 0) this.addSkinTickets(tickets);
    this.grantSectExp(q.rewardExp);

    if (!silent) {
      this.cb.sfx('quest');
      const tkTxt = tickets > 0 ? ` · +${tickets}🎫` : '';
      this.cb.toast(`🗓️ รับรางวัลรายสัปดาห์ "${q.title}": +${q.rewardExp} EXP สำนัก · +${q.rewardGems}🪙${tkTxt}`);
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
    if (b.tickets > 0) this.addSkinTickets(b.tickets);
    if (b.scrolls > 0) this.addLineageScrolls(b.scrolls);
    this.grantSectExp(b.exp);

    if (!silent) {
      this.cb.sfx('quest');
      const scTxt = b.scrolls > 0 ? ` · +${b.scrolls}📜` : '';
      this.cb.toast(`🗓️ หีบรายสัปดาห์ ${weekly.quests.length}/${weekly.quests.length}: +${b.exp} EXP สำนัก · +${b.gems}🪙 · +${b.tickets}🎫${scTxt}`);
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
    const tickets = Math.max(0, Math.floor(q.rewardTickets || 0));
    if (tickets > 0) this.addSkinTickets(tickets);
    this.grantSectExp(q.rewardExp);

    if (!silent) {
      this.cb.sfx('quest');
      const tkTxt = tickets > 0 ? ` · +${tickets}🎫` : '';
      this.cb.toast(`🌕 รับรางวัลรายเดือน "${q.title}": +${q.rewardExp} EXP สำนัก · +${q.rewardGems}🪙${tkTxt}`);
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
    if (b.tickets > 0) this.addSkinTickets(b.tickets);
    if (b.scrolls > 0) this.addLineageScrolls(b.scrolls);
    this.grantSectExp(b.exp);

    if (!silent) {
      this.cb.sfx('quest');
      const scTxt = b.scrolls > 0 ? ` · +${b.scrolls}📜` : '';
      this.cb.toast(`🌕 มหาหีบรายเดือน ${monthly.quests.length}/${monthly.quests.length}: +${b.exp} EXP สำนัก · +${b.gems}🪙 · +${b.tickets}🎫${scTxt}`);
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

  /* ===== Sect Skins & Skin Gacha ===== */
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

  public setEquippedWeaponSkin(ln: number, skinId: string): boolean {
    if (ln < 0 || ln >= TOTAL_LINEAGE_COUNT) return false;
    const s = this.getSkinState();
    const def = getWeaponSkinDef(skinId);
    if (!def || !s.unlockedWeaponSkins.includes(skinId)) {
      this.cb.toast('❌ ยังไม่ได้ปลดล็อกสกินอาวุธนี้');
      return false;
    }
    const cat = getWeaponSkinCategory(def);
    if (!canLineageUseWeaponCategory(ln, cat)) {
      this.cb.toast(`❌ ${LN[ln].n} ไม่สามารถใช้อาวุธประเภทนี้ได้`);
      return false;
    }
    const prevMaxHps = this.snapshotLineageMaxHps(ln);
    s.equippedWeaponSkinByLineage[ln] = skinId;
    setActiveSectSkins(s);
    this.syncLineageStatsAfterSkinChange(ln, prevMaxHps);
    this.refreshAllDiscipleVisuals();
    this.cb.sfx('forge');
    const bonStr = def.rarity > 0 ? ` (${formatSkinBonusSummary('weapon', def.rarity, def)})` : '';
    this.cb.toast(`⚔️ เปลี่ยนสกินอาวุธ${LN[ln].n}: ${def.icon} ${def.name}${bonStr}`);
    return true;
  }

  public getSkinTickets(): number {
    return Math.max(0, Math.floor(this.getSkinState().tickets || 0));
  }

  public addSkinTickets(delta: number): number {
    const skins = this.getSkinState();
    const next = Math.max(0, Math.floor((skins.tickets || 0) + Math.round(delta)));
    skins.tickets = next;
    return next;
  }

  public setSkinBannerOptions(opts: {
    bannerMode?: SkinBannerMode;
    focusLn?: number | null;
    focusStat?: SkinStatFocus;
  }): SectSkinState {
    const skins = this.getSkinState();
    // Gacha is locked to weapon skins without lineage pinning; outfit skins drop automatically from monsters.
    skins.bannerMode = 'weapon';
    skins.focusLn = null;
    if (
      opts.focusStat === 'any' ||
      opts.focusStat === 'hp' ||
      opts.focusStat === 'atk' ||
      opts.focusStat === 'def' ||
      opts.focusStat === 'spd' ||
      opts.focusStat === 'qi'
    ) {
      skins.focusStat = opts.focusStat;
    }
    return this.getSkinState();
  }

  public upgradeSkinWithShards(
    kind: 'char' | 'weapon',
    skinId: string
  ): { ok: boolean; reason?: string; wasNew?: boolean; cost?: number } {
    const skins = this.getSkinState();
    const res = unlockOrUpgradeSkinWithShards(skins, kind, skinId);
    if (!res.ok) {
      const errMsg =
        res.reason === 'shards'
          ? `🧩 เศษสกินไม่พอ (ต้องการ ${res.spentShards}🧩)`
          : res.reason === 'owned'
            ? 'ปลดล็อคสกินนี้ไปแล้ว'
            : res.reason === 'starter'
              ? 'สกินเริ่มต้นปลดล็อคอยู่แล้ว'
              : 'ไม่พบข้อมูลสกิน';
      this.cb.toast(errMsg);
      return { ok: false, reason: errMsg, wasNew: false, cost: res.spentShards };
    }

    setActiveSectSkins(skins);
    setActivePortraitSkins(skins);
    this.refreshAllDiscipleVisuals();
    this.cb.sfx('awaken');

    const def = kind === 'char' ? getCharSkinDef(skinId) : getWeaponSkinDef(skinId);
    if (def) {
      const bonStr = formatSkinBonusSummary(kind, def.rarity, def);
      this.cb.toast(`🧩 ปลดล็อกสกินใหม่: ${def.icon} ${def.name} (${bonStr})`);
    }
    return {
      ok: true,
      wasNew: true,
      cost: res.spentShards,
    };
  }

  public pullSkinGacha(
    mode: 'ticket1' | 'ticket10',
    opts?: {
      silentFeedback?: boolean;
      bannerMode?: SkinBannerMode;
      focusLn?: number | null;
      focusStat?: SkinStatFocus;
    }
  ): SkinPullResultItem[] | null {
    const skins = this.getSkinState();
    const bannerMode: SkinBannerMode = 'weapon';
    const focusStat: SkinStatFocus = opts?.focusStat ?? 'any';
    skins.bannerMode = bannerMode;
    skins.focusLn = null;
    skins.focusStat = focusStat;

    const cost = mode === 'ticket10' ? SKIN_GACHA_COSTS.ticket10 : SKIN_GACHA_COSTS.ticket1;
    const currentTickets = Math.max(0, Math.floor(skins.tickets || 0));
    if (currentTickets < cost) {
      this.cb.toast(
        `🎫 ตั๋วสุ่มสกินไม่พอ (ต้องใช้ ${cost} 🎫 · หาได้จากภารกิจรายวัน/สัปดาห์/เดือน และบอส)`
      );
      return null;
    }
    skins.tickets = currentTickets - cost;

    const count = mode === 'ticket10' ? 10 : 1;
    const results: SkinPullResultItem[] = [];
    let totalRefundCoins = 0;
    let totalRefundTickets = 0;
    let totalLuckTokens = 0;
    let totalShards = 0;
    let newCount = 0;
    let gotImmortal = false;

    for (let i = 0; i < count; i++) {
      const entry = rollSkinGachaEntry({
        skins,
        bannerMode,
        focusLn: null,
        focusStat,
      });
      results.push(entry);
      if (entry.isNew) {
        newCount++;
      } else {
        totalRefundCoins += entry.refundCoins;
        totalRefundTickets += entry.refundTickets || 0;
      }
      totalShards += entry.grantedShards || 0;
      totalLuckTokens += entry.bonusLuckTokens || 0;
      if (entry.rarity >= 3) gotImmortal = true;
    }

    if (totalRefundCoins > 0) this.cb.addGems(totalRefundCoins);
    if (totalRefundTickets > 0) {
      skins.tickets = (skins.tickets || 0) + totalRefundTickets;
    }
    if (totalLuckTokens > 0) {
      this.addEnhanceLuckTokens(totalLuckTokens);
    }

    setActivePortraitSkins(skins);

    if (!opts?.silentFeedback) {
      const extras: string[] = [];
      if (totalShards > 0) extras.push(`+${totalShards}🧩`);
      if (totalRefundCoins > 0) extras.push(`+${totalRefundCoins}🪙`);
      if (totalRefundTickets > 0) extras.push(`+${totalRefundTickets}🎫`);
      if (totalLuckTokens > 0) extras.push(`+${totalLuckTokens}🧿`);
      const extraStr = extras.length > 0 ? ` (${extras.join(' · ')})` : '';
      if (newCount > 0 && gotImmortal) {
        this.cb.toast(`🌟 ปลดล็อกสกินระดับ [เซียน] ใหม่! ตั้งค่าใช้งานได้ที่ 👥 ศิษย์ → 🎨 สกิน${extraStr}`);
      } else if (newCount > 0) {
        this.cb.toast(`✨ ปลดล็อกสกินใหม่ ${newCount} แบบ!${extraStr}`);
      } else if (extras.length > 0) {
        this.cb.toast(`♻️ สุ่มได้สกินซ้ำ แลกคืน${extraStr}`);
      }
      this.cb.sfx(gotImmortal ? 'awaken' : 'forge');
    }
    this.cb.onUiSync();
    return results;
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

  public migrateLegacyEqInv(): void {
    const inv = this.st.eqInv;
    if (!inv || inv.length === 0) {
      this.st.eqInv = [];
      return;
    }
    const leftovers = [...inv];
    this.st.eqInv = [];
    for (const it of leftovers) {
      this.autoLootAndEquipGear(it, undefined, { silent: true });
    }
  }

  public autoLootAndEquipGear(
    item: GearItem,
    preferredV?: VillagerEntity | null,
    opts?: { silent?: boolean; depth?: number }
  ): { equippedOn: VillagerEntity | null; equippedName?: string; upgraded: boolean; soldCoins: number } {
    const depth = opts?.depth ?? 0;
    const sectPower = 1 + this.world.stage + (this.st.wt || 0) * 2 + Math.floor(this.BL(38) / 3);
    const disciples = this.el_();

    if (item.sealed && item.slot === 'weapon') {
      const matchD =
        (preferredV?.sx && (item.ln == null || preferredV.sx.ln === item.ln) ? preferredV.sx : undefined) ??
        disciples.find(
          (v) => v.sx && (item.ln == null || v.sx.ln === item.ln) && item.element && LINEAGE_ARMOR_ELEMENT[v.sx.ln] === item.element
        )?.sx ??
        disciples.find((v) => v.sx && (item.ln == null || v.sx.ln === item.ln))?.sx ??
        ({ ln: item.ln != null && item.ln >= 0 ? item.ln : 0 } as DiscipleData);
      awakenSealedWeapon(item, matchD, sectPower);
    }

    const newScore = gearScore(item);
    let target: VillagerEntity | null = null;
    let targetCurScore = Infinity;

    if (preferredV?.sx && canEquipGear(preferredV.sx, item).ok) {
      ensureDiscipleGear(preferredV.sx);
      const prefCur = preferredV.sx.eq?.[item.slot];
      const prefScore = prefCur ? gearScore(prefCur) : 0;
      if (newScore > prefScore) {
        target = preferredV;
        targetCurScore = prefScore;
      }
    }

    if (!target) {
      for (const v of disciples) {
        const d = v.sx;
        if (!d || !canEquipGear(d, item).ok) continue;
        ensureDiscipleGear(d);
        const cur = d.eq?.[item.slot];
        const curScore = cur ? gearScore(cur) : 0;
        if (newScore > curScore && curScore < targetCurScore) {
          target = v;
          targetCurScore = curScore;
        }
      }
    }

    if (!target || !target.sx) {
      const soldCoins = this.getGearSellCoins(item);
      if (soldCoins > 0) this.cb.addGems(soldCoins);
      return { equippedOn: null, upgraded: false, soldCoins };
    }

    const td = target.sx;
    const prev = td.eq?.[item.slot];
    const prevMaxHp = Math.max(1, this.maxHpOf(td));
    const hpRatio = Math.max(0.1, Math.min(1, td.hp / prevMaxHp));
    td.eq = td.eq || {};
    td.eq[item.slot] = item;
    const newMaxHp = Math.max(1, this.maxHpOf(td));
    td.hp = hpRatio >= 0.99 ? newMaxHp : Math.min(newMaxHp, Math.max(1, Math.round(hpRatio * newMaxHp)));
    this.orb(target);

    if (!opts?.silent && this.v === 1) {
      this.cb.pop(target.m.position.x, target.m.position.z, `⬆️ ${item.icon} ${item.name}`);
    }

    let cascadedSold = 0;
    if (prev && (!prev.personal || (prev.lv || 1) > 1 || prev.rarity > 0) && depth < 16) {
      const sub = this.autoLootAndEquipGear(prev, undefined, { silent: true, depth: depth + 1 });
      cascadedSold = sub.soldCoins;
    }

    return {
      equippedOn: target,
      equippedName: td.name || `ศิษย์ #${this.eid(target)}`,
      upgraded: true,
      soldCoins: cascadedSold,
    };
  }

  /* ===== Legacy Gear Altar / Vault Compatibility Stubs ===== */
  public getForgeState(): ForgeAltarState {
    if (!this.st.forge) {
      this.st.forge = {
        pity: 0,
        element: 'fire',
        mold: 'all',
        lineageFocus: null,
      };
    }
    return this.st.forge;
  }

  public setForgeElement(el: ForgeElement): void {
    this.getForgeState().element = el;
    this.cb.onUiSync();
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

  public gachaPull(_mode: 'coin1' | 'coin5' | 'coin10' | 'ess1' | 'ess10'): GearItem[] | null {
    return null;
  }

  public equipItemWithAwaken(_v: VillagerEntity, _itemId: string, _silent = false): EquipAwakenResult {
    return { ok: false, wasSealed: false };
  }

  public equipItem(_v: VillagerEntity, _itemId: string): boolean {
    return false;
  }

  public unequipItem(_v: VillagerEntity, _slot: GearSlot): boolean {
    return false;
  }

  public upgradeDiscipleGearSlot(_v: VillagerEntity, _slot: GearSlot, _silent = false): boolean {
    return false;
  }

  public autoUpgradeDiscipleGear(_v: VillagerEntity): number {
    return 0;
  }

  public autoUpgradeAllDisciplesGear(): { people: number; upgraded: number; promoted: number } {
    return { people: 0, upgraded: 0, promoted: 0 };
  }

  public autoAwakenAndEquipAll(_targetV?: VillagerEntity, _silent = false): { awakened: number; equipped: number; people: number } {
    this.migrateLegacyEqInv();
    return { awakened: 0, equipped: 0, people: 0 };
  }

  public getWeakerPullItemIds(_itemIds: string[]): string[] {
    return [];
  }

  public salvageItemsByIds(_itemIds: string[]): { count: number; total: number } {
    return { count: 0, total: 0 };
  }

  public autoEquipDisciple(_v: VillagerEntity, _silent = false): number {
    return 0;
  }

  public salvageItem(_itemId: string): number {
    return 0;
  }

  public salvageLowRarity(_maxRarity: 0 | 1 = 0): number {
    return 0;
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
      hp: 18000 * Math.pow(2.35, i),
      atk: 105 * Math.pow(2.0, i),
      mhp: 2800 * Math.pow(2.25, i),
      matk: 40 * Math.pow(1.98, i),
      gv: [3.5, 7, 13, 24][x] * Math.pow(1.5, n) * this.WTF(),
      ess: [2, 5, 12, 30][x] * Math.pow(1.85, n) * this.WTF(),
      co: [24, 52, 105, 210][x] * Math.pow(1.65, n) * this.WTF(),
      u: [0, 5, 20, 60][x] * Math.pow(2, n),
      c: ZCOLS[i % ZCOLS.length],
    };
    this.IS.push(o);
    this.mgHandle.ensureZone(i, o.p, i > 0 ? this.IS[i - 1].p : null, o.c);
    if (this.st.m[i] == null) this.st.m[i] = Math.pow(1.6, this.st.wt || 0);
    if (this.st.k[i] == null) this.st.k[i] = 0;

    const sv = this.st.bh && this.st.bh[i] && this.st.bh[i][0];
    const full = o.hp * this.st.m[i];
    this.bossHP.push([{ hp: sv != null ? Math.min(sv, full) : full, rs: sv != null && sv <= 0 ? getBossRespawnSec(i) : 0 }]);

    const b = buildBossMesh(i, o.c);
    b.position.set(o.p[0], o.p[1], o.p[2]);
    const bossInitVis = i < this.st.un && this.bossHP[i][0].hp > 0;
    b.userData = {
      i,
      k: 0,
      anim: b.userData.anim,
      wasVis: bossInitVis,
      slainT: 0,
      spawnT: 0,
      baseYaw: 0,
      curBodyYaw: 0,
      isUlt: false,
      ultCycle: 0,
      atkPattern: 'sweep',
      leapCd: 0,
      px: o.p[0],
      pz: o.p[2],
    };
    b.visible = bossInitVis;
    this.scene.add(b);
    this.bms.push(b);

    this.MN.push(Array.from({ length: 6 }, (_, k) => ({ hp: o.mhp * this.st.m[i], mh: o.mhp, rs: 0, k })));
    for (let k = 0; k < 6; k++) {
      const el = (k & 1) !== 0;
      const m = buildMonsterMesh(i, o.c, el);
      const a0 = (k / 6) * Math.PI * 2;
      const r = 2.15 + (k & 1) * 0.65;
      const px = o.p[0] + Math.cos(a0) * r;
      const pz = o.p[2] + Math.sin(a0) * r;
      m.position.set(px, o.p[1], pz);
      m.userData = { i, k, a0, r, px, pz };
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
      if (b && b.material) (b.material as THREE.MeshStandardMaterial).emissive.setHex(em);
    }
    for (const m of this.bms) {
      const b = m.children[0] as THREE.Mesh | undefined;
      if (b && b.material) (b.material as THREE.MeshStandardMaterial).emissive.setHex(em);
    }
    if (this.MG.au) {
      this.MG.remove(this.MG.au);
      this.MG.au = undefined;
    }
  }

  public tierUp(): void {
    this.st.wt = (this.st.wt || 0) + 1;
    for (let i = 0; i < this.IS.length; i++) {
      this.st.m[i] *= 1.6;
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
      it ? `${it.rarity}:${it.element ?? ''}:${it.fxColor ?? ''}:${it.style ?? ''}` : '-';
    return GEAR_SLOTS.map((sl) => slotKey(d.eq?.[sl])).join('|');
  }

  private toSlotVisual(it?: GearItem | null): EquippedSlotVisual | undefined {
    return it ? { rarity: it.rarity, element: it.element, fxColor: it.fxColor } : undefined;
  }

  private weaponFxHex(it?: GearItem | null): number | undefined {
    if (!it) return undefined;
    if (it.fxColor != null) return it.fxColor;
    return it.element ? ELEMENT_PRIMARY_HEX[it.element] : undefined;
  }

  private mkAv(v: VillagerEntity): AvatarRig {
    const d = v.sx!;
    const t0 = Math.min(4, d.t);
    const skins = this.getSkinState();
    const charSkin = d.ln >= 0 ? getActiveCharSkin(skins, d.ln) : undefined;
    const rawWpnSkin = d.ln >= 0 ? getActiveWeaponSkin(skins, d.ln) : undefined;
    const wpnSkin =
      rawWpnSkin && (rawWpnSkin.rarity > 0 || !d.eq?.weapon?.style) ? rawWpnSkin : undefined;
    const wStyle = wpnSkin?.style ?? d.eq?.weapon?.style;
    const wFxColor = wpnSkin
      ? (wpnSkin.fxColor ?? this.weaponFxHex(d.eq?.weapon))
      : this.weaponFxHex(d.eq?.weapon);
    const wPlus = wpnSkin ? Math.max(d.eq?.weapon?.rarity ?? 0, wpnSkin.rarity) : d.eq?.weapon?.rarity ?? 0;
    const look = ensureDiscipleLook(d, Math.max(0, this.world.vs.indexOf(v)));
    const skinKey = `${charSkin?.id ?? ''}:${rawWpnSkin?.id ?? ''}:${wStyle ?? ''}:${wFxColor ?? ''}:${discipleLookKey(look)}`;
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

  public orb(v: VillagerEntity): void {
    const d = v.sx!;
    const h = v.av2 || (v.av2 = this.mkAv(v));
    const t0 = Math.min(4, d.t);
    const skins = this.getSkinState();
    const charSkin = d.ln >= 0 ? getActiveCharSkin(skins, d.ln) : undefined;
    const rawWpnSkin = d.ln >= 0 ? getActiveWeaponSkin(skins, d.ln) : undefined;
    const wpnSkin =
      rawWpnSkin && (rawWpnSkin.rarity > 0 || !d.eq?.weapon?.style) ? rawWpnSkin : undefined;
    const wPlus = wpnSkin ? Math.max(d.eq?.weapon?.rarity ?? 0, wpnSkin.rarity) : d.eq?.weapon?.rarity ?? 0;
    const wStyle = wpnSkin?.style ?? d.eq?.weapon?.style;
    const wFxColor = wpnSkin
      ? (wpnSkin.fxColor ?? this.weaponFxHex(d.eq?.weapon))
      : this.weaponFxHex(d.eq?.weapon);
    const look = ensureDiscipleLook(d, Math.max(0, this.world.vs.indexOf(v)));
    const skinKey = `${charSkin?.id ?? ''}:${rawWpnSkin?.id ?? ''}:${wStyle ?? ''}:${wFxColor ?? ''}:${discipleLookKey(look)}`;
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
    this.cb.addGems(-c);
    d.t++;
    d.ex = Math.min(d.ex || 0, Math.round(getDiscipleExpNeed(d.lv) * 0.5));
    d.s = d.s.map((val) => Math.round(val * 1.08 * 10) / 10);
    d.hp = this.maxHpOf(d);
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
    d.ex = Math.max(0, (d.ex || 0) - selfNeed);
    d.t++;
    d.s = d.s.map((val) => Math.round(val * 1.08 * 10) / 10);
    d.hp = this.maxHpOf(d);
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
    if (!d || d.t >= 4 || d.lv < (CP[d.t] ?? 1e9)) return false;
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

  private isSpinMove(
    ln: number,
    moveId: number,
    skillSlot?: SkillSlotKey,
    isCharged?: boolean,
    choreo?: WeaponSpecialChoreo
  ): boolean {
    if (isCharged) {
      return choreo === 'cyclone';
    }
    if (skillSlot) {
      return (ln === 0 && skillSlot === 's3') || (ln === 11 && skillSlot === 'ult');
    }
    return ln === 0 && moveId === 4;
  }

  private skillDurationMul(ln: number, sk: LineageSkillDef | null | undefined): number {
    if (!sk) return 1;
    if (sk.slot === 'ult') {
      if (ln === 4 || ln === 8) return 1.44;
      if (ln === 1 || ln === 3 || ln === 5 || ln === 7 || ln === 10) return 1.52;
      return 1.62;
    }
    if (sk.slot === 's3') return ln === 2 || ln === 3 || ln === 6 || ln === 9 ? 1.16 : 1.1;
    if (sk.slot === 's2') return 1.04;
    return 0.94;
  }

  private hitPeakOf(
    id: number,
    animGroup: WeaponAnimGroup,
    ln = -1,
    skillSlot?: SkillSlotKey,
    isCharged?: boolean,
    choreo?: WeaponSpecialChoreo
  ): number {
    if (isCharged) {
      if (choreo === 'flurry' || choreo === 'barrage') return 0.36;
      if (choreo === 'cleave' || choreo === 'nova') return 0.5;
      if (choreo === 'cyclone') return 0.45;
      return 0.42;
    }
    if (skillSlot === 'ult') {
      if (ln === 0 || ln === 11) return 0.56;
      if (ln === 1 || ln === 7) return 0.48;
      if (ln === 2 || ln === 6) return 0.54;
      if (ln === 3 || ln === 9) return 0.5;
      if (ln === 4 || ln === 8) return 0.46;
      if (ln === 5 || ln === 10) return 0.48;
    }
    if (skillSlot === 's3') {
      if (ln === 0 || ln === 11) return 0.46;
      if (ln === 1 || ln === 7) return 0.48;
      if (ln === 2 || ln === 9) return 0.45;
      if (ln === 3 || ln === 6) return 0.48;
      if (ln === 4 || ln === 8) return 0.42;
      if (ln === 5 || ln === 10) return 0.42;
    }
    if (skillSlot === 's2') {
      if (ln === 0 || ln === 11) return 0.48;
      if (ln === 1 || ln === 6) return 0.5;
      if (ln === 2 || ln === 9) return 0.44;
      if (ln === 3 || ln === 7) return 0.46;
      if (ln === 4 || ln === 8) return 0.4;
      if (ln === 5 || ln === 10) return 0.46;
    }
    if (skillSlot === 's1') {
      if (ln === 0 || ln === 4 || ln === 8 || ln === 11) return 0.34;
      if (ln === 5 || ln === 10) return 0.36;
      if (ln === 1 || ln === 6 || ln === 7) return 0.42;
      return 0.38;
    }
    if (animGroup === 'bow' || animGroup === 'gauntlet' || animGroup === 'launcher') {
      if (id === 2) return 0.44;
      if (id === 4) return 0.44;
      if (id === 5) return 0.44;
      return 0.35;
    }
    if (animGroup === 'bot') {
      if (id === 2 || id === 4 || id === 5) return 0.42;
      return 0.36;
    }
    if (animGroup === 'wand') {
      if (id === 2 || id === 4) return 0.44;
      return 0.36;
    }
    if (animGroup === 'alchemy') {
      if (id === 2 || id === 4 || id === 5) return 0.46;
      return 0.42;
    }
    if (animGroup === 'hammer') {
      if (id === 2 || id === 4 || id === 5) return 0.52;
      return 0.48;
    }
    if (id === 3) return 0.38;
    if (id === 4) return 0.48;
    if (id === 2 || id === 5) return 0.5;
    return 0.45;
  }

  private guardPose(
    animGroup: WeaponAnimGroup,
    br: number,
    o: any,
    ln = -1,
    weaponStyle?: string,
    shoulderX = 0.26
  ): void {
    o.ay0 = 0;
    o.ay1 = 0;
    o.swy = 0;
    o.swz = 0;
    o.ea0 = 0;
    o.ea1 = 0;
    if (animGroup === 'shield') {
      // สายกายา (ln=1) Guardian Shield vanguard brace stance
      o.lx = -0.38;
      o.rx = 0.38;
      o.a0 = -0.66 + br * 0.04;
      o.a1 = -1.04 + br * 0.03;
      o.az0 = -0.22;
      o.az1 = -0.24;
      o.ay0 = 0.18;
      o.ay1 = 0.22;
      o.wr = 1.48;
      o.swy = 0.24;
      o.swz = 0.06;
      o.tw = 0.18;
      o.ln = 0.16;
      o.y = -0.065 + br * 0.012;
    } else if (animGroup === 'launcher') {
      // สายช่าง (ln=5) Antique Steam/Cannon Launcher: hip-braced 2-hand artillery aim
      o.lx = -0.38;
      o.rx = 0.38;
      o.a1 = -0.52 + br * 0.02;
      o.az1 = -0.82;
      o.ay1 = -0.2;
      o.wr = 0.58;
      o.swy = -0.26;
      o.swz = 0.42;
      o.tw = -0.22;
      o.ln = 0.14;
      o.y = -0.055 + br * 0.012;
      const grip = getTwoHandWeaponGripPoint(weaponStyle, animGroup) ?? [0, 0.16, 0.18];
      solveDiscipleLeftHandOnWeapon(o, shoulderX, grip[0], grip[1], grip[2]);
    } else if (animGroup === 'bot') {
      // สายช่าง (ln=5) Antique Wind-Up Robot: upright brass dock held ready
      o.lx = -0.3;
      o.rx = 0.32;
      o.a0 = -0.82 - br * 0.03;
      o.a1 = -0.98 + br * 0.03;
      o.az0 = 0.34;
      o.az1 = 0.14;
      o.ay0 = -0.24;
      o.wr = 0.98;
      o.tw = -0.18;
      o.ln = 0.08;
      o.y = -0.03 + br * 0.016;
    } else if (animGroup === 'hammer') {
      // Heavy 2-hand warhammer / battle-axe / sky halberd brace across chest
      const isPolearm = weaponStyle === 'halberd_sky' || weaponStyle === 'spear_azure';
      o.lx = ln === 1 ? -0.38 : -0.34;
      o.rx = ln === 1 ? 0.38 : 0.35;
      o.a1 = (isPolearm ? -0.84 : -0.88) + br * 0.03;
      o.ay1 = -0.18;
      o.az1 = isPolearm ? -0.66 : -0.68;
      o.wr = isPolearm ? 1.06 : 1.1;
      o.swy = 0.12;
      o.swz = isPolearm ? 0.66 : 0.64;
      o.tw = ln === 1 ? -0.24 : -0.18;
      o.ln = ln === 1 ? 0.16 : 0.12;
      o.y = (ln === 1 ? -0.055 : -0.04) + br * 0.013;
      const grip = getTwoHandWeaponGripPoint(weaponStyle, animGroup) ?? [0, 0.17, 0];
      solveDiscipleLeftHandOnWeapon(o, shoulderX, grip[0], grip[1], grip[2]);
    } else if (animGroup === 'gauntlet') {
      if (ln === 4) {
        // สายค่ายกล (ln=4) Nano/Chakram: crouched rapid-fire tactical aim
        o.lx = -0.36;
        o.rx = 0.36;
        o.a0 = -0.86 - br * 0.03;
        o.a1 = -1.08 + br * 0.03;
        o.az0 = 0.28;
        o.az1 = 0.16;
        o.wr = 0.04;
        o.tw = -0.34;
        o.ln = 0.2;
        o.y = -0.07 + br * 0.01;
      } else {
        // สายกายา (ln=1) Repulsor Gauntlet: broad-chested brawler boxer guard
        o.lx = -0.32;
        o.rx = 0.32;
        o.a0 = -0.72 - br * 0.04;
        o.a1 = -0.86 + br * 0.04;
        o.az0 = -0.22;
        o.az1 = 0.24;
        o.wr = 0.12;
        o.tw = -0.14;
        o.ln = 0.12;
        o.y = -0.045 + br * 0.012;
      }
    } else if (animGroup === 'wand') {
      if (ln === 4) {
        // สายค่ายกล (ln=4) Compass / Bagua disk: strategist crouched formation stance
        o.lx = -0.34;
        o.rx = 0.36;
        o.a0 = -0.78 + br * 0.03;
        o.a1 = -1.02 + br * 0.03;
        o.az0 = 0.32;
        o.az1 = 0.14;
        o.ay0 = -0.26;
        o.wr = 1.48;
        o.tw = -0.34;
        o.ln = 0.18;
        o.y = -0.06 + br * 0.01;
      } else {
        // สายธาตุ (ln=2) Wand / Fan: hovering arcane duelist poise
        o.lx = -0.2;
        o.rx = 0.22;
        o.a0 = -0.94 + br * 0.04;
        o.a1 = -0.88 + br * 0.04;
        o.az0 = 0.28;
        o.az1 = 0.18;
        o.wr = 1.44;
        o.tw = -0.22;
        o.ln = -0.02;
        o.y = 0.03 + br * 0.022;
      }
    } else if (animGroup === 'alchemy') {
      // สายโอสถ (ln=3): Gentle apothecary posture — cradling vessel near heart, left palm serene
      o.lx = -0.18;
      o.rx = 0.2;
      o.a0 = -0.56 - br * 0.04;
      o.a1 = -0.44 + br * 0.04;
      o.az0 = 0.34;
      o.az1 = 0.24;
      o.ay0 = -0.38;
      o.ay1 = -0.18;
      o.wr = 0.44;
      o.swy = 0.14;
      o.tw = -0.06;
      o.ln = 0.04;
      o.y = -0.01 + br * 0.016;
    } else if (animGroup === 'staff') {
      if (weaponStyle === 'staff_lotus' || weaponStyle === 'trident_abyss') {
        // Clean forward-right two-handed polearm / lotus staff brace (clear of face & head)
        o.lx = -0.24;
        o.rx = 0.26;
        o.a1 = -0.96 + br * 0.03;
        o.ay1 = -0.06;
        o.az1 = -0.24;
        o.wr = 1.02;
        o.swy = 0.04;
        o.swz = 0.1;
        o.tw = -0.16;
        o.ln = -0.02;
        o.y = 0.03 + br * 0.022;
        solveDiscipleLeftHandOnWeapon(o, shoulderX, 0, 0.24, 0);
      } else {
        // สายธาตุ (ln=2): Mystical levitating archmage stance, off-hand channeling mudra
        o.lx = -0.22;
        o.rx = 0.24;
        o.a0 = -0.96 - br * 0.04;
        o.a1 = -0.78 + br * 0.04;
        o.az0 = 0.32;
        o.az1 = 0.24;
        o.ay0 = 0.22;
        o.wr = 0.78;
        o.tw = -0.14;
        o.ln = -0.04;
        o.y = 0.035 + br * 0.022;
      }
    } else if (animGroup === 'bow') {
      if (weaponStyle === 'crossbow_dragon' || weaponStyle === 'cannon_repeater') {
        // Two-handed dragon repeating crossbow / spirit cannon stock brace (clear of head & torso)
        o.lx = -0.36;
        o.rx = 0.38;
        o.a1 = -0.92 + br * 0.02;
        o.az1 = -0.4;
        o.ay1 = -0.1;
        o.wr = 0.94;
        o.swy = -0.06;
        o.swz = 0.24;
        o.tw = -0.22;
        o.ln = 0.16;
        o.y = -0.065 + br * 0.01;
        solveDiscipleLeftHandOnWeapon(o, shoulderX, 0, 0.17, 0.17);
      } else {
        // สายค่ายกล (ln=4): Clean forward Spirit Bow stance (bow clear of head & torso)
        o.lx = -0.36;
        o.rx = 0.38;
        o.a1 = -1.26 + br * 0.02;
        o.az1 = -0.06;
        o.ay1 = 0;
        o.wr = 1.26;
        o.swy = 0;
        o.swz = -0.18;
        o.tw = -0.24;
        o.ln = 0.14;
        o.y = -0.06 + br * 0.01;
        const grip = getTwoHandWeaponGripPoint(weaponStyle, animGroup) ?? [0, 0.03, -0.18];
        solveDiscipleLeftHandOnWeapon(o, shoulderX, grip[0], grip[1], grip[2]);
      }
    } else if (animGroup === 'sword' || ln === 0 || ln === 6 || ln === 11) {
      if (
        weaponStyle === 'greatsword_dragon' ||
        weaponStyle === 'greatsword_colossus' ||
        weaponStyle === 'greatsword_abyss'
      ) {
        // Heroic diagonal up-right dragon greatsword stance (clear of shoulder & head)
        o.lx = -0.34;
        o.rx = 0.36;
        o.a1 = -1.12 + br * 0.03;
        o.az1 = -0.46;
        o.ay1 = -0.08;
        o.wr = 1.2;
        o.swy = 0.04;
        o.swz = -0.38;
        o.tw = -0.22;
        o.ln = 0.16;
        o.y = -0.055 + br * 0.014;
        solveDiscipleLeftHandOnWeapon(o, shoulderX, 0, -0.115, 0);
      } else {
        // สายกระบี่ / สายเงา: Sleek sideways Xianxia crane sword-seal stance
        o.lx = -0.32;
        o.rx = 0.34;
        o.a0 = -0.22 + br * 0.03;
        o.a1 = -0.88 + br * 0.04;
        o.az0 = -0.46;
        o.az1 = 0.2;
        o.ay0 = -0.25;
        o.wr = 1.72;
        o.tw = -0.34;
        o.ln = 0.2;
        o.y = -0.055 + br * 0.014;
      }
    } else {
      // ศิษย์ฝึกหัด (ln=-1): Upright beginner guard
      o.lx = -0.2;
      o.rx = 0.22;
      o.a0 = -0.64 + br * 0.03;
      o.a1 = -0.66 + br * 0.03;
      o.az0 = 0.14;
      o.az1 = 0.14;
      o.wr = 1.48;
      o.tw = -0.06;
      o.ln = 0.06;
      o.y = -0.015 + br * 0.01;
    }

    // Living breath & subtle knee weight shift kept above ground clamp so standing guard never looks frozen
    const breath01 = br * 0.5 + 0.5;
    o.lx -= breath01 * 0.036;
    o.rx += breath01 * 0.028;
    o.ln += br * 0.026;
    o.tw += br * 0.026;
    const minFloorY = computeAvatarMinBodyY(o.ln, o.lx, o.rx);
    o.y = Math.max(o.y, minFloorY + 0.003) + breath01 * 0.014;
  }

  private waitingReadyPose(
    animGroup: WeaponAnimGroup,
    time: number,
    seedIdx: number,
    o: any,
    ln = -1,
    weaponStyle?: string,
    shoulderX = 0.26
  ): void {
    const breath = Math.sin(time * 2.5 + seedIdx * 1.3);
    const sway = Math.sin(time * 1.25 + seedIdx * 1.9);
    const flourish = Math.cos(time * 1.9 + seedIdx * 1.1);
    const weightShift = Math.sin(time * 1.1 + seedIdx * 1.7);
    const bounce = breath * 0.5 + 0.5;
    this.guardPose(animGroup, breath * 1.05, o, ln, weaponStyle, shoulderX);

    // Balanced, natural waiting stance with subtle weight shift instead of a frozen one-leg-forward lunge
    o.lx = -0.055 + weightShift * 0.045;
    o.rx = 0.055 - weightShift * 0.045;
    o.tw += sway * 0.16;
    o.ln = 0.03 + breath * 0.024;

    const twoHandedLocked =
      animGroup === 'hammer' ||
      animGroup === 'bow' ||
      animGroup === 'launcher' ||
      weaponStyle === 'staff_lotus' ||
      weaponStyle === 'trident_abyss' ||
      weaponStyle === 'greatsword_dragon' ||
      weaponStyle === 'greatsword_colossus' ||
      weaponStyle === 'greatsword_abyss';

    if (!twoHandedLocked) {
      o.a0 += sway * 0.08 + breath * 0.045;
      o.a1 += flourish * 0.07 - 0.04;
      o.ea0 = (o.ea0 || 0) - 0.14 + breath * 0.07;
      o.ea1 = (o.ea1 || 0) - 0.16 + flourish * 0.06;
      o.wr += sway * 0.07;
    } else {
      o.a1 += breath * 0.04;
      o.swz += sway * 0.04;
    }

    const minFloorY = computeAvatarMinBodyY(o.ln, o.lx, o.rx);
    o.y = minFloorY + 0.005 + bounce * 0.015;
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

  /**
   * Heroic sustained defensive guard stance held continuously while guardT > 0.
   * Adapts to weapon animGroup (Shield Vanguard Wall, Cross-Blade Parry, Arcane Qi Ward, Tactical Brace)
   * and triggers a crisp recoil deflect flare when blocking an incoming enemy strike.
   */
  private defenseGuardPose(
    animGroup: WeaponAnimGroup,
    guardU: number,
    br: number,
    time: number,
    o: any,
    ln = -1,
    deflectT = 0,
    weaponStyle?: string,
    shoulderX = 0.26
  ): void {
    const ss = (t: number) => {
      const c = Math.max(0, Math.min(1, t));
      return c * c * (3 - 2 * c);
    };
    const enter = ss(guardU / 0.14);
    const breathe = Math.sin(time * 5.2) * 0.022 + br * 0.012;
    const df = deflectT > 0 ? Math.sin(Math.min(1, deflectT / 0.28) * Math.PI) : 0;

    o.ay0 = o.ay0 ?? 0;
    o.ay1 = o.ay1 ?? 0;
    o.ea0 = o.ea0 ?? 0;
    o.ea1 = o.ea1 ?? 0;
    o.swy = o.swy ?? 0;
    o.swz = o.swz ?? 0;

    if (animGroup === 'shield') {
      // สายกายา / โล่: ท่าตั้งกำแพงโล่ปราการเหล็ก
      o.lx = lerp(o.lx, -0.46, enter);
      o.rx = lerp(o.rx, 0.48, enter);
      o.y = lerp(o.y, -0.105 + breathe * 0.35, enter) - df * 0.03;
      o.tw = lerp(o.tw, 0.42, enter) - df * 0.26;
      o.ln = lerp(o.ln, 0.14, enter) - df * 0.22;
      o.a1 = lerp(o.a1, -1.18 + breathe * 0.8, enter) - df * 0.2;
      o.ea1 = 0;
      o.az1 = lerp(o.az1, -0.58, enter) + df * 0.28;
      o.ay1 = lerp(o.ay1, 0.34, enter);
      o.a0 = lerp(o.a0, -0.94 - breathe * 0.6, enter) - df * 0.14;
      o.ea0 = 0;
      o.az0 = lerp(o.az0, 0.42, enter);
      o.ay0 = lerp(o.ay0, 0.28, enter);
      o.wr = lerp(o.wr, 1.48, enter);
      o.swy = lerp(o.swy, 0.68, enter) - df * 0.22;
      o.swz = lerp(o.swz, 0.08, enter) + df * 0.18;
      return;
    }

    if (animGroup === 'staff' || animGroup === 'wand' || animGroup === 'alchemy') {
      if (weaponStyle === 'staff_lotus' || weaponStyle === 'trident_abyss') {
        const ik = this._ikPoseTmp;
        ik.a1 = -0.92 + breathe * 0.5 - df * 0.14;
        ik.ea1 = 0;
        ik.ay1 = -0.2;
        ik.az1 = -0.66 - df * 0.1;
        ik.wr = 1.12;
        ik.swy = 0.14;
        ik.swz = 0.78 + df * 0.16;
        solveDiscipleLeftHandOnWeapon(ik, shoulderX, 0, 0.24, 0);
        o.lx = lerp(o.lx, -0.34, enter);
        o.rx = lerp(o.rx, 0.34, enter);
        o.y = lerp(o.y, 0.01 + Math.sin(time * 4.6) * 0.016, enter) + df * 0.03;
        o.tw = lerp(o.tw, -0.24, enter) + df * 0.28;
        o.ln = lerp(o.ln, -0.06, enter) - df * 0.18;
        o.a0 = lerp(o.a0, ik.a0, enter);
        o.a1 = lerp(o.a1, ik.a1, enter);
        o.az0 = lerp(o.az0, ik.az0, enter);
        o.az1 = lerp(o.az1, ik.az1, enter);
        o.ay0 = lerp(o.ay0, ik.ay0, enter);
        o.ay1 = lerp(o.ay1, ik.ay1, enter);
        o.ea0 = 0;
        o.ea1 = 0;
        o.wr = lerp(o.wr, ik.wr, enter);
        o.swy = lerp(o.swy, ik.swy, enter);
        o.swz = lerp(o.swz, ik.swz, enter);
        return;
      }
      // สายธาตุ / สายโอสถ: ท่ากางม่านปราณคุ้มกาย
      o.lx = lerp(o.lx, -0.26, enter);
      o.rx = lerp(o.rx, 0.28, enter);
      o.y = lerp(o.y, 0.04 + Math.sin(time * 4.6) * 0.018, enter) + df * 0.04;
      o.tw = lerp(o.tw, -0.12, enter) + df * 0.22;
      o.ln = lerp(o.ln, -0.06, enter) - df * 0.18;
      o.a0 = lerp(o.a0, -1.04 + breathe * 0.9, enter) - df * 0.18;
      o.ea0 = 0;
      o.a1 = lerp(o.a1, -1.02 - breathe * 0.9, enter) - df * 0.18;
      o.ea1 = 0;
      o.az0 = lerp(o.az0, 0.42, enter) + df * 0.2;
      o.az1 = lerp(o.az1, -0.42, enter) - df * 0.2;
      o.ay0 = lerp(o.ay0, 0.36, enter);
      o.ay1 = lerp(o.ay1, -0.36, enter);
      o.wr = lerp(o.wr, 0.72, enter);
      o.swy = lerp(o.swy, -0.28, enter);
      o.swz = lerp(o.swz, 0.26, enter) + df * 0.25;
      return;
    }

    if (animGroup === 'bow' || animGroup === 'launcher' || animGroup === 'bot' || animGroup === 'gauntlet') {
      if (
        weaponStyle === 'crossbow_dragon' ||
        weaponStyle === 'cannon_repeater' ||
        animGroup === 'launcher' ||
        weaponStyle === 'bow_runic' ||
        animGroup === 'bow'
      ) {
        const ik = this._ikPoseTmp;
        const isBow = animGroup === 'bow' && weaponStyle !== 'crossbow_dragon' && weaponStyle !== 'cannon_repeater';
        ik.a1 = (isBow ? -1.28 : -0.92) - breathe * 0.45 - df * 0.12;
        ik.ea1 = 0;
        ik.ay1 = isBow ? 0 : -0.1;
        ik.az1 = isBow ? -0.06 : -0.4;
        ik.wr = isBow ? 1.28 : 0.94;
        ik.swy = isBow ? 0 : -0.06;
        ik.swz = isBow ? -0.18 : 0.24 + df * 0.12;
        const grip = getTwoHandWeaponGripPoint(weaponStyle, animGroup) ?? (isBow ? [0, 0.03, -0.18] : [0, 0.16, 0.18]);
        solveDiscipleLeftHandOnWeapon(ik, shoulderX, grip[0], grip[1], grip[2]);
        o.lx = lerp(o.lx, -0.44, enter);
        o.rx = lerp(o.rx, 0.44, enter);
        o.y = lerp(o.y, -0.105 + breathe * 0.3, enter) - df * 0.025;
        o.tw = lerp(o.tw, -0.38, enter) + df * 0.34;
        o.ln = lerp(o.ln, 0.08, enter) - df * 0.24;
        o.a0 = lerp(o.a0, ik.a0, enter);
        o.a1 = lerp(o.a1, ik.a1, enter);
        o.az0 = lerp(o.az0, ik.az0, enter);
        o.az1 = lerp(o.az1, ik.az1, enter);
        o.ay0 = lerp(o.ay0, ik.ay0, enter);
        o.ay1 = lerp(o.ay1, ik.ay1, enter);
        o.ea0 = 0;
        o.ea1 = 0;
        o.wr = lerp(o.wr, ik.wr, enter);
        o.swy = lerp(o.swy, ik.swy, enter);
        o.swz = lerp(o.swz, ik.swz, enter);
        return;
      }
      // สายช่าง(bot) / สนับมือ(gauntlet): ท่าย่อการ์ดบังจุดตาย
      o.lx = lerp(o.lx, -0.44, enter);
      o.rx = lerp(o.rx, 0.44, enter);
      o.y = lerp(o.y, -0.105 + breathe * 0.3, enter) - df * 0.025;
      o.tw = lerp(o.tw, -0.52, enter) + df * 0.34;
      o.ln = lerp(o.ln, 0.08, enter) - df * 0.24;
      o.a0 = lerp(o.a0, -1.04 + breathe * 0.7, enter) - df * 0.16;
      o.ea0 = 0;
      o.az0 = lerp(o.az0, -0.42, enter) + df * 0.26;
      o.ay0 = lerp(o.ay0, -0.24, enter);
      o.a1 = lerp(o.a1, -0.84 - breathe * 0.7, enter) - df * 0.14;
      o.ea1 = 0;
      o.az1 = lerp(o.az1, 0.34, enter) - df * 0.22;
      o.wr = animGroup === 'gauntlet' ? 0.14 : lerp(o.wr, 0.92, enter);
      o.swy = lerp(o.swy, -0.35, enter);
      o.swz = lerp(o.swz, 0.32, enter) + df * 0.28;
      return;
    }

    const twoHandMeleeGrip =
      weaponStyle === 'greatsword_dragon' ||
      weaponStyle === 'greatsword_colossus' ||
      weaponStyle === 'greatsword_abyss' ||
      weaponStyle === 'halberd_sky' ||
      weaponStyle === 'spear_azure' ||
      weaponStyle === 'axe_titan' ||
      weaponStyle === 'hammer_thor' ||
      weaponStyle === 'steward_mallet' ||
      weaponStyle === 'hammer_earth_anvil' ||
      weaponStyle === 'hammer_jade_chisel' ||
      animGroup === 'hammer'
        ? getTwoHandWeaponGripPoint(weaponStyle, animGroup)
        : null;
    if (twoHandMeleeGrip) {
      // อาวุธหนักสองมือ / ดาบใหญ่: ย่อเข่าขวางด้ามอาวุธรับแรงปะทะทั้งสองมือ
      const ik = this._ikPoseTmp;
      const isGreatsword =
        weaponStyle === 'greatsword_dragon' ||
        weaponStyle === 'greatsword_colossus' ||
        weaponStyle === 'greatsword_abyss';
      ik.a1 = (isGreatsword ? -1.36 : -0.94) + breathe * 0.5 - df * 0.14;
      ik.ea1 = 0;
      ik.ay1 = isGreatsword ? -0.14 : -0.18;
      ik.az1 = (isGreatsword ? -0.82 : -0.68) - df * 0.08;
      ik.wr = isGreatsword ? 1.46 : 1.14;
      ik.swy = isGreatsword ? -0.06 + df * 0.2 : 0.14 + df * 0.2;
      ik.swz = isGreatsword ? -0.54 - df * 0.14 : 0.76 + df * 0.16;
      solveDiscipleLeftHandOnWeapon(ik, shoulderX, twoHandMeleeGrip[0], twoHandMeleeGrip[1], twoHandMeleeGrip[2]);
      o.lx = lerp(o.lx, -0.44, enter);
      o.rx = lerp(o.rx, 0.44, enter);
      o.y = lerp(o.y, -0.095 + breathe * 0.35, enter) - df * 0.025;
      o.tw = lerp(o.tw, -0.38, enter) + df * 0.36;
      o.ln = lerp(o.ln, -0.05, enter) - df * 0.22;
      o.a0 = lerp(o.a0, ik.a0, enter);
      o.a1 = lerp(o.a1, ik.a1, enter);
      o.az0 = lerp(o.az0, ik.az0, enter);
      o.az1 = lerp(o.az1, ik.az1, enter);
      o.ay0 = lerp(o.ay0, ik.ay0, enter);
      o.ay1 = lerp(o.ay1, ik.ay1, enter);
      o.ea0 = 0;
      o.ea1 = 0;
      o.wr = lerp(o.wr, ik.wr, enter);
      o.swy = lerp(o.swy, ik.swy, enter);
      o.swz = lerp(o.swz, ik.swz, enter);
      return;
    }

    // สายกระบี่ / ฝึกหัด: ท่ายกดาบขวางรับคมศัสตรา
    o.lx = lerp(o.lx, -0.44, enter);
    o.rx = lerp(o.rx, 0.44, enter);
    o.y = lerp(o.y, -0.095 + breathe * 0.35, enter) - df * 0.025;
    o.tw = lerp(o.tw, ln === 0 ? -0.46 : -0.38, enter) + df * 0.36;
    o.ln = lerp(o.ln, -0.05, enter) - df * 0.22;
    o.a1 = lerp(o.a1, -1.24 + breathe * 0.6, enter) - df * 0.2;
    o.ea1 = 0;
    o.az1 = lerp(o.az1, 0.56, enter) - df * 0.28;
    o.ay1 = lerp(o.ay1, -0.28, enter);
    o.a0 = lerp(o.a0, -0.96 - breathe * 0.6, enter) - df * 0.14;
    o.ea0 = 0;
    o.az0 = lerp(o.az0, -0.3, enter);
    o.ay0 = lerp(o.ay0, 0.24, enter);
    o.wr = lerp(o.wr, 1.85, enter);
    o.swy = lerp(o.swy, -0.78, enter) + df * 0.48;
    o.swz = lerp(o.swz, 0.58, enter) + df * 0.28;
  }

  /**
   * Rapid acrobatic sidestep & torso weave animation when naturally evading an incoming attack.
   */
  private applyDodgePoseOffset(
    dodgeT: number,
    dodgeDur: number,
    dodgeDir: number,
    o: any
  ): { latOffset: number; rollZ: number; capeFlare: number } {
    const u = 1 - Math.max(0, Math.min(1, dodgeT / Math.max(0.1, dodgeDur)));
    const env = Math.sin(u * Math.PI);
    const dir = dodgeDir >= 0 ? 1 : -1;
    o.tw += dir * 0.62 * env;
    o.ln = lerp(o.ln, -0.24, env * 0.85);
    o.y -= 0.075 * env;
    o.lx = lerp(o.lx, -0.58, env * 0.85);
    o.rx = lerp(o.rx, 0.44, env * 0.85);
    o.a0 = lerp(o.a0, -0.64, env * 0.78);
    o.a1 = lerp(o.a1, -0.52, env * 0.78);
    o.az0 = lerp(o.az0, -0.48, env * 0.78);
    o.az1 = lerp(o.az1, 0.48, env * 0.78);
    return {
      latOffset: dir * 0.34 * env,
      rollZ: -dir * 0.24 * env,
      capeFlare: 0.48 * env,
    };
  }

  private getChargeHoldDuration(d: DiscipleData): number {
    const atkSpd = getDiscipleAttackSpeed(d);
    return Math.max(1.25, Math.min(1.85, 1.45 * (0.85 + 0.15 * atkSpd.intervalScale)));
  }

  private getChargeStageHex(p: number): number {
    if (p < 0.34) return 0x38d9ff;
    if (p < 0.68) return 0xffcf40;
    if (p < 0.94) return 0xff5a28;
    return 0xfff3b0;
  }

  private chargePose(
    p: number,
    tClock: number,
    o: any,
    animGroup: WeaponAnimGroup,
    ln: number,
    choreo: WeaponSpecialChoreo,
    weaponStyle?: string,
    shoulderX = 0.26
  ): void {
    const ss = (t: number) => {
      const c = Math.max(0, Math.min(1, t));
      return c * c * (3 - 2 * c);
    };
    const draw = ss(p / 0.26);
    const surge = ss((p - 0.22) / 0.58);
    const peak = ss((p - 0.78) / 0.22);
    const tremor = Math.sin(tClock * (14 + p * 30)) * (0.012 + p * 0.055);
    const pulse = Math.sin(tClock * 5.4) * 0.03;

    o.ay0 = o.ay0 ?? 0;
    o.ay1 = o.ay1 ?? 0;
    o.ea0 = 0;
    o.ea1 = 0;
    o.swy = o.swy ?? 0;
    o.swz = o.swz ?? 0;

    if (animGroup === 'staff' || animGroup === 'wand' || animGroup === 'alchemy') {
      if (weaponStyle === 'staff_lotus' || weaponStyle === 'trident_abyss') {
        o.lx = lerp(o.lx, -0.34, draw);
        o.rx = lerp(o.rx, 0.34, draw);
        o.y = lerp(0.02, 0.22, surge) + pulse + Math.abs(tremor) * 0.22;
        o.a1 = lerp(-0.84, -1.78, surge) - tremor * 0.45;
        o.ay1 = -0.18;
        o.az1 = lerp(-0.66, -0.44, surge);
        o.wr = lerp(1.06, 1.3, surge);
        o.swy = 0.12;
        o.swz = lerp(0.66, 0.44, surge);
        o.tw = Math.sin(tClock * 2.8) * 0.14 * surge + tremor * 0.3;
        o.ln = lerp(0.04, -0.2, surge);
        solveDiscipleLeftHandOnWeapon(o, shoulderX, 0, 0.24, 0);
        return;
      }
      o.lx = lerp(o.lx, -0.34, draw);
      o.rx = lerp(o.rx, 0.34, draw);
      o.y = lerp(0.02, 0.26, surge) + pulse + Math.abs(tremor) * 0.22;
      o.a0 = lerp(-0.78, -1.86, surge) + tremor * 0.7;
      o.a1 = lerp(-0.72, -1.9, surge) - tremor * 0.7;
      o.az0 = lerp(0.28, -0.58, surge);
      o.az1 = lerp(0.24, 0.58, surge);
      o.wr = lerp(0.75, 1.32, surge);
      o.tw = Math.sin(tClock * 2.8) * 0.16 * surge + tremor * 0.3;
      o.ln = lerp(0.06, -0.22, surge);
      return;
    }

    if (animGroup === 'bow' || animGroup === 'launcher' || animGroup === 'bot' || animGroup === 'gauntlet') {
      o.lx = lerp(o.lx, -0.45, draw);
      o.rx = lerp(o.rx, 0.45, draw);
      o.y = lerp(-0.04, -0.15, draw) + peak * 0.05 + Math.abs(tremor) * 0.18;
      if (weaponStyle === 'crossbow_dragon' || weaponStyle === 'cannon_repeater' || animGroup === 'launcher') {
        o.a1 = lerp(-0.92, -1.04, surge) + tremor * 0.4;
        o.ay1 = -0.1;
        o.az1 = -0.4;
        o.wr = lerp(0.94, 1.06, surge);
        o.swy = -0.06;
        o.swz = 0.24;
        o.tw = lerp(-0.22, -0.36, surge) + tremor * 0.35;
        o.ln = lerp(0.14, -0.1, surge);
        const grip = getTwoHandWeaponGripPoint(weaponStyle, animGroup) ?? [0, 0.16, 0.18];
        solveDiscipleLeftHandOnWeapon(o, shoulderX, grip[0], grip[1], grip[2]);
        return;
      }
      if (animGroup === 'bow' || weaponStyle === 'bow_runic') {
        o.a1 = lerp(-1.26, -1.36, surge) + tremor * 0.4;
        o.ay1 = 0;
        o.az1 = -0.06;
        o.wr = lerp(1.26, 1.36, surge);
        o.swy = 0;
        o.swz = -0.18;
        o.tw = lerp(-0.24, -0.36, surge) + tremor * 0.35;
        o.ln = lerp(0.14, -0.1, surge);
        const grip = getTwoHandWeaponGripPoint(weaponStyle, animGroup) ?? [0, 0.03, -0.18];
        solveDiscipleLeftHandOnWeapon(o, shoulderX, grip[0], grip[1], grip[2]);
        return;
      }
      o.a1 = lerp(-1.02, -1.28, surge) + tremor * 0.65;
      o.a0 = lerp(-0.9, -1.22, surge) - tremor * 0.45;
      o.wr = animGroup === 'gauntlet' ? 0.04 : 1.18;
      o.az0 = 0.34;
      o.az1 = 0.12;
      o.tw = lerp(-0.24, -0.5, surge) + tremor * 0.4;
      o.ln = lerp(0.16, -0.14, surge);
      return;
    }

    if (animGroup === 'shield') {
      o.lx = lerp(o.lx, -0.46, draw);
      o.rx = lerp(o.rx, 0.46, draw);
      o.y = lerp(-0.05, -0.16, draw) + peak * 0.04;
      o.a1 = lerp(-1.02, -1.34, surge) + tremor * 0.55;
      o.a0 = lerp(-0.64, -1.12, surge) - tremor * 0.4;
      o.az0 = lerp(-0.22, 0.28, surge);
      o.az1 = -0.28;
      o.wr = 1.44;
      o.tw = lerp(0.14, -0.24, surge) + tremor * 0.35;
      o.ln = lerp(0.18, -0.12, surge);
      return;
    }

    const twoHandChargeGrip =
      weaponStyle === 'greatsword_dragon' ||
      weaponStyle === 'greatsword_colossus' ||
      weaponStyle === 'greatsword_abyss' ||
      weaponStyle === 'halberd_sky' ||
      weaponStyle === 'spear_azure' ||
      weaponStyle === 'axe_titan' ||
      weaponStyle === 'hammer_thor' ||
      weaponStyle === 'steward_mallet' ||
      weaponStyle === 'hammer_earth_anvil' ||
      weaponStyle === 'hammer_jade_chisel' ||
      animGroup === 'hammer'
        ? getTwoHandWeaponGripPoint(weaponStyle, animGroup)
        : null;

    if (choreo === 'cleave' || twoHandChargeGrip) {
      o.lx = lerp(o.lx, -0.46, draw);
      o.rx = lerp(o.rx, 0.46, draw);
      const isGreatsword =
        weaponStyle === 'greatsword_dragon' ||
        weaponStyle === 'greatsword_colossus' ||
        weaponStyle === 'greatsword_abyss';
      if (choreo === 'cleave') {
        o.a1 = lerp(-0.98, -2.52, surge) + tremor * 0.55;
        o.wr = lerp(1.18, 1.24, surge);
        o.az1 = lerp(twoHandChargeGrip ? -0.68 : 0.18, -0.44, surge);
        o.ay1 = lerp(-0.16, -0.1, surge);
        o.swy = isGreatsword ? 0.04 : 0.12;
        o.swz = isGreatsword ? lerp(-0.46, -0.28, surge) : lerp(0.64, 0.42, surge);
        o.tw = tremor * 0.35;
        o.ln = lerp(0.14, -0.28, surge);
        o.y = lerp(-0.05, -0.12, draw) + peak * 0.16;
      } else {
        o.a1 = lerp(isGreatsword ? -1.36 : -0.88, isGreatsword ? -1.52 : -1.16, surge) + tremor * 0.4;
        o.az1 = lerp(isGreatsword ? -0.82 : -0.68, -0.6, surge);
        o.ay1 = isGreatsword ? -0.14 : -0.18;
        o.wr = isGreatsword ? 1.44 : 1.12;
        o.swy = isGreatsword ? 0.04 : 0.12;
        o.swz = isGreatsword ? lerp(-0.46, -0.36, surge) : lerp(0.64, 0.52, surge);
        o.tw = lerp(-0.22, -0.64, surge) + tremor * 0.45;
        o.ln = lerp(0.16, -0.14, surge);
        o.y = lerp(-0.05, -0.14, draw) + peak * 0.08 + Math.abs(tremor) * 0.2;
      }
      if (twoHandChargeGrip) {
        solveDiscipleLeftHandOnWeapon(
          o,
          shoulderX,
          twoHandChargeGrip[0],
          twoHandChargeGrip[1],
          twoHandChargeGrip[2]
        );
      } else {
        o.a0 = lerp(-0.68, -2.38, surge) - tremor * 0.55;
        o.az0 = lerp(0.12, 0.24, surge);
      }
      return;
    }

    // Sword / General martial coiling stance
    o.lx = lerp(o.lx, -0.46, draw);
    o.rx = lerp(o.rx, 0.44, draw);
    o.tw = lerp(ln === 0 ? -0.34 : -0.18, -0.78, surge) + tremor * 0.55;
    o.a1 = lerp(-0.88, -1.2, surge) + tremor * 0.5;
    o.az1 = lerp(0.2, 0.56, surge);
    o.wr = lerp(1.68, 1.24, surge);
    o.a0 = lerp(-0.24, -1.04, surge) - tremor * 0.45;
    o.az0 = lerp(-0.42, 0.32, surge);
    o.ln = lerp(0.18, -0.14, surge);
    o.y = lerp(-0.05, -0.14, draw) + peak * 0.08 + Math.abs(tremor) * 0.2;
  }

  private applyRigPose(rig: AvatarRig, Z: number[]): void {
    rig.leg[0].rotation.x = Z[0];
    rig.leg[1].rotation.x = Z[1];
    rig.leg[0].rotation.z = Z[16] || 0;
    rig.leg[1].rotation.z = Z[17] || 0;
    rig.arm[0].rotation.set(Z[2], Z[10] || 0, Z[8]);
    rig.arm[1].rotation.set(Z[3], Z[11] || 0, Z[9]);
    if (rig.forearm?.[0]) rig.forearm[0].rotation.set(Z[14] || 0, 0, 0);
    if (rig.forearm?.[1]) rig.forearm[1].rotation.set(Z[15] || 0, 0, 0);
    if (rig.sw) rig.sw.rotation.set(Z[4], Z[12] || 0, Z[13] || 0);
    if (rig.body) {
      rig.body.rotation.set(Z[6], Z[5], 0);
      rig.body.position.y = Math.max(Z[7], computeAvatarMinBodyY(Z[6], Z[0], Z[1], !!rig.master));
    }
  }

  private swp(
    id: number,
    p: number,
    o: any,
    animGroup: WeaponAnimGroup,
    ln = -1,
    skillSlot?: SkillSlotKey,
    weaponStyle?: string,
    isCharged?: boolean,
    choreo?: WeaponSpecialChoreo,
    shoulderX = 0.26
  ): void {
    o.ea0 = 0;
    o.ea1 = 0;
    this.swpCore(id, p, o, animGroup, ln, skillSlot, weaponStyle, isCharged, choreo);

    // Non-two-hand wide signature skills (single-arm casts, sanctuary blooms, shield throws)
    const isSingleArmCastSkill =
      ln < 0 ||
      choreo === 'sanctuary' ||
      choreo === 'nova' ||
      (ln === 1 && skillSlot === 'ult') ||
      (ln === 2 && (skillSlot === 's2' || skillSlot === 's3' || skillSlot === 'ult')) ||
      (ln === 3 && skillSlot === 'ult') ||
      (ln === 4 && skillSlot === 's3') ||
      (ln === 5 && skillSlot === 's2') ||
      (ln === 9 && skillSlot === 'ult');

    if (isSingleArmCastSkill) {
      return;
    }

    const isUltCast = skillSlot === 'ult';

    // Two-handed bow: keep bow held cleanly out in front-right so bow limbs & string never clip the head
    if (
      weaponStyle === 'bow_runic' ||
      (animGroup === 'bow' && weaponStyle !== 'crossbow_dragon' && weaponStyle !== 'cannon_repeater')
    ) {
      o.a1 = Math.max(isUltCast ? -2.35 : -1.65, Math.min(isUltCast ? -0.92 : -1.05, o.a1 + 0.14));
      o.wr = -o.a1;
      o.az1 = -0.06;
      o.ay1 = 0;
      o.swy = 0;
      o.swz = -0.18;
      const grip = getTwoHandWeaponGripPoint(weaponStyle, animGroup) ?? [0, 0.03, -0.18];
      solveDiscipleLeftHandOnWeapon(o, shoulderX, grip[0], grip[1], grip[2]);
      return;
    }

    // Two-handed crossbow / launcher / spirit cannon: keep barrel angled cleanly forward-right
    if (weaponStyle === 'crossbow_dragon' || weaponStyle === 'cannon_repeater' || animGroup === 'launcher') {
      o.a1 = Math.max(isUltCast ? -2.25 : -1.25, Math.min(isUltCast ? -0.62 : -0.68, o.a1 + 0.36));
      o.wr = -o.a1 + 0.02;
      o.az1 = Math.max(-0.56, Math.min(-0.26, (o.az1 || 0) * 0.25 - 0.36));
      o.ay1 = -0.1;
      o.swy = Math.max(isUltCast ? -0.35 : -0.25, Math.min(isUltCast ? 0.3 : 0.15, (o.swy || 0) * 0.3 - 0.06));
      o.swz = Math.max(0.08, Math.min(0.36, (o.swz || 0) * 0.25 + 0.22));
      const grip = getTwoHandWeaponGripPoint(weaponStyle, animGroup) ?? [0, 0.16, 0.18];
      solveDiscipleLeftHandOnWeapon(o, shoulderX, grip[0], grip[1], grip[2]);
      return;
    }

    // Two-handed melee weapons: greatsword, halberd, spear, titan axe, warhammers, lotus staff, abyss trident
    const twoHandGrip =
      weaponStyle === 'greatsword_dragon' ||
      weaponStyle === 'greatsword_colossus' ||
      weaponStyle === 'greatsword_abyss' ||
      weaponStyle === 'halberd_sky' ||
      weaponStyle === 'spear_azure' ||
      weaponStyle === 'axe_titan' ||
      weaponStyle === 'hammer_thor' ||
      weaponStyle === 'steward_mallet' ||
      weaponStyle === 'hammer_earth_anvil' ||
      weaponStyle === 'hammer_jade_chisel' ||
      weaponStyle === 'trident_abyss' ||
      weaponStyle === 'staff_lotus' ||
      animGroup === 'hammer'
        ? getTwoHandWeaponGripPoint(weaponStyle, animGroup)
        : null;

    if (twoHandGrip) {
      // Smooth cross-body reachable arc (no sudden threshold snaps; torso twist delivers wide sweep)
      const isGreatsword =
        weaponStyle === 'greatsword_dragon' ||
        weaponStyle === 'greatsword_colossus' ||
        weaponStyle === 'greatsword_abyss';
      const liftBlend = Math.max(0, Math.min(1, (-o.a1 - 1.2) / 1.4));
      const azLow = Math.max(-0.56, Math.min(-0.2, o.az1 * 0.22 - (isGreatsword ? 0.44 : 0.26)));
      const azHigh = Math.max(-0.46, Math.min(-0.18, o.az1 * 0.18 - 0.24));
      o.az1 = azLow + (azHigh - azLow) * liftBlend;
      o.ay1 = Math.max(-0.24, Math.min(0.1, (o.ay1 || 0) * 0.25 - 0.08));
      if (isGreatsword) {
        o.swy = Math.max(isUltCast ? -0.55 : -0.35, Math.min(isUltCast ? 0.55 : 0.35, (o.swy || 0) * (isUltCast ? 0.45 : 0.3)));
        o.swz = Math.max(isUltCast ? -0.78 : -0.62, Math.min(isUltCast ? -0.05 : -0.18, (o.swz || 0) * (isUltCast ? 0.42 : 0.28) - 0.36));
      } else {
        o.swy = Math.max(isUltCast ? -0.45 : -0.25, Math.min(isUltCast ? 0.55 : 0.35, (o.swy || 0) * (isUltCast ? 0.45 : 0.3) + 0.04));
        o.swz = Math.max(isUltCast ? -0.25 : -0.18, Math.min(isUltCast ? 0.42 : 0.32, (o.swz || 0) * (isUltCast ? 0.42 : 0.28) + 0.1));
      }
      solveDiscipleLeftHandOnWeapon(o, shoulderX, twoHandGrip[0], twoHandGrip[1], twoHandGrip[2]);
      return;
    }
  }

  private swpCore(
    id: number,
    p: number,
    o: any,
    animGroup: WeaponAnimGroup,
    ln = -1,
    skillSlot?: SkillSlotKey,
    weaponStyle?: string,
    isCharged?: boolean,
    choreo?: WeaponSpecialChoreo
  ): void {
    const ss = (t: number) => {
      const c = Math.max(0, Math.min(1, t));
      return c * c * (3 - 2 * c);
    };
    const up = ss(p / 0.34);
    const go = ss((p - 0.34) / 0.24);
    const back = ss((p - 0.68) / 0.32);
    const hold = 1 - back;
    o.ay0 = o.ay0 ?? 0;
    o.ay1 = o.ay1 ?? 0;
    o.swy = o.swy ?? 0;
    o.swz = o.swz ?? 0;

    // ------------------------------------------------------------------
    // 0. WEAPON-CHARGED SPECIAL COMBO CHOREOGRAPHY
    // ------------------------------------------------------------------
    if (isCharged && choreo) {
      const isAimed =
        animGroup === 'bow' ||
        animGroup === 'launcher' ||
        animGroup === 'bot' ||
        animGroup === 'gauntlet';
      const isShield = animGroup === 'shield';
      if (choreo === 'cyclone') {
        const sp = ss(p / 0.9);
        const peak = Math.sin(sp * Math.PI);
        o.tw = sp * Math.PI * 2;
        o.a1 = lerp(isAimed ? -1.48 : -1.08, -1.54, peak);
        o.az1 = isShield ? -0.24 + peak * 0.45 : lerp(0.18, 0.98, peak);
        o.wr = animGroup === 'gauntlet' ? 0.04 : isAimed ? 1.52 : lerp(1.68, 2.52, peak);
        o.swy = isShield ? 0.24 + peak * 0.55 : 1.25 * peak;
        o.swz = 0.32 * peak;
        o.a0 = isAimed ? -1.32 : -1.18 * peak;
        o.az0 = isAimed ? 0.34 : -0.6 * peak;
        o.ln = 0.22 * peak;
        o.y = peak * (ln === 4 ? 0.14 : 0.38);
        o.lx = -0.46 * peak;
        o.rx = 0.46 * peak;
        return;
      }
      if (choreo === 'flurry') {
        const wave = Math.sin(p * Math.PI * 3.5);
        const env = Math.sin(p * Math.PI);
        o.tw = wave * 0.88;
        o.a1 = lerp(-1.12, -1.56, env);
        o.az1 = wave * 0.95;
        o.wr = 2.15;
        o.swy = wave * 1.15;
        o.swz = wave * 0.45;
        o.a0 = -0.48 - env * 0.52;
        o.az0 = -0.46 - wave * 0.32;
        o.ln = 0.28 * env;
        o.y = -0.06 * env + Math.abs(wave) * 0.08;
        o.lx = -0.52 * env;
        o.rx = 0.46 * env;
        return;
      }
      if (choreo === 'cleave') {
        const wind = ss(p / 0.4);
        const slam = ss((p - 0.4) / 0.22);
        o.a1 = p < 0.4 ? lerp(-1.0, -3.02, wind) : lerp(lerp(-3.02, -0.48, slam), -1.0, back);
        o.a0 = p < 0.4 ? lerp(-0.8, -2.75, wind) : lerp(lerp(-2.75, -0.52, slam), -0.8, back);
        o.wr = p < 0.4 ? lerp(1.48, 1.1, wind) : lerp(lerp(1.1, 2.75, slam), 1.48, back);
        o.az0 = p < 0.4 ? 0.2 : -0.22;
        o.az1 = p < 0.4 ? -0.14 : 0.08;
        o.ln = (p < 0.4 ? -0.3 * wind : 0.56 * slam) * hold;
        o.y = Math.sin(Math.min(1, p / 0.62) * Math.PI) * 0.54;
        o.lx = -0.54 * hold;
        o.rx = 0.48 * hold;
        return;
      }
      if (choreo === 'pierce') {
        const coil = ss(p / 0.26);
        const surge = ss((p - 0.26) / 0.22);
        if (isAimed) {
          const kick = p > 0.32 ? Math.sin(Math.min(1, (p - 0.32) / 0.3) * Math.PI) : 0;
          o.a1 = -1.52 - kick * 0.32;
          o.wr = animGroup === 'gauntlet' ? 0.02 : 1.52 + kick * 0.14;
          o.a0 = -1.36 - coil * 0.18 + kick * 0.22;
          o.az0 = animGroup === 'bow' ? 0.52 : 0.34;
          o.az1 = 0.1;
          o.tw = (-0.34 * coil + kick * 0.24) * hold;
          o.ln = (0.24 * coil - 0.34 * kick) * hold;
          o.y = (-0.12 * coil + 0.1 * kick) * hold;
        } else {
          o.a1 = lerp(-1.06, -1.56, surge) * hold + -1.06 * back;
          o.wr = lerp(1.62, 2.96, surge) * hold + 1.62 * back;
          o.a0 = lerp(-0.5, 0.54, surge) * hold;
          o.az0 = -0.5 * hold;
          o.az1 = -0.1 * surge * hold;
          o.tw = (p < 0.26 ? -0.52 * coil : lerp(-0.52, 0.44, surge)) * hold;
          o.ln = (p < 0.26 ? -0.14 * coil : lerp(-0.14, 0.58, surge)) * hold;
          o.y = -0.11 * surge * hold;
        }
        o.lx = -0.54 * hold;
        o.rx = 0.48 * hold;
        return;
      }
      if (choreo === 'barrage') {
        const env = Math.sin(p * Math.PI);
        const pulse = Math.abs(Math.sin(p * Math.PI * 5));
        const pan = Math.sin(p * Math.PI * 1.5) * 0.42;
        if (isAimed) {
          o.a1 = -1.52 - pulse * 0.22;
          o.wr = animGroup === 'gauntlet' ? 0.04 : 1.52 + pulse * 0.12;
          o.a0 = -1.36 - pulse * 0.16;
          o.az0 = animGroup === 'bow' ? 0.52 : 0.32;
          o.az1 = 0.1 + pan * 0.28;
          o.tw = -0.26 + pan;
          o.ln = (0.18 - pulse * 0.12) * env;
          o.y = -0.1 * env;
        } else {
          // Shield throw / wand barrage multi-cast wave
          const wave = Math.sin(p * Math.PI * 4);
          o.tw = wave * 0.65;
          o.a1 = -1.36 - pulse * 0.3;
          o.az1 = wave * 0.68;
          o.wr = 1.62 + pulse * 0.35;
          o.a0 = -1.16 - pulse * 0.2;
          o.az0 = 0.26;
          o.ln = 0.16 * env;
          o.y = 0.06 * env;
        }
        o.lx = -0.44 * env;
        o.rx = 0.44 * env;
        return;
      }
      if (choreo === 'sanctuary') {
        const pray = ss(p / 0.34);
        const bloom = ss((p - 0.34) / 0.28);
        o.a0 = p < 0.34 ? lerp(-0.82, -1.32, pray) : lerp(lerp(-1.32, -2.42, bloom), -0.82, back);
        o.a1 = p < 0.34 ? lerp(-0.82, -1.32, pray) : lerp(lerp(-1.32, -2.42, bloom), -0.82, back);
        o.az0 = p < 0.34 ? 0.4 * pray : lerp(0.4, -0.74, bloom) * hold;
        o.az1 = p < 0.34 ? -0.4 * pray : lerp(-0.4, 0.74, bloom) * hold;
        o.wr = isAimed ? 1.48 : lerp(0.55, 1.32, bloom);
        o.ln = (p < 0.34 ? 0.16 * pray : lerp(0.16, -0.22, bloom)) * hold;
        o.y = (p < 0.34 ? -0.06 * pray : lerp(-0.06, 0.28, bloom)) * hold;
        o.lx = -0.34 * hold;
        o.rx = 0.34 * hold;
        return;
      }
      // choreo === 'nova'
      const gather = ss(p / 0.36);
      const erupt = ss((p - 0.36) / 0.26);
      if (isAimed) {
        const kick = p > 0.38 ? Math.sin(Math.min(1, (p - 0.38) / 0.32) * Math.PI) : 0;
        o.a1 = lerp(-1.46, -2.05, gather) - kick * 0.28;
        o.wr = lerp(1.46, 1.56, gather) + kick * 0.12;
        o.a0 = lerp(-1.26, -1.85, gather) + kick * 0.22;
        o.az0 = 0.38 * hold;
        o.az1 = 0.12;
        o.ln = (0.2 * gather - 0.34 * kick) * hold;
        o.y = (-0.12 * gather + 0.14 * kick) * hold;
      } else {
        o.a0 = p < 0.36 ? lerp(-0.95, -0.5, gather) : lerp(lerp(-0.5, -2.18, erupt), -0.95, back);
        o.a1 = p < 0.36 ? lerp(-1.05, -0.5, gather) : lerp(lerp(-0.5, -2.18, erupt), -1.05, back);
        o.az0 = p < 0.36 ? 0.36 * gather : lerp(0.36, -1.08, erupt) * hold;
        o.az1 = p < 0.36 ? -0.36 * gather : lerp(-0.36, 1.08, erupt) * hold;
        o.wr = isShield ? 1.44 : lerp(0.9, 1.7, erupt);
        o.ln = (p < 0.36 ? 0.26 * gather : lerp(0.26, -0.24, erupt)) * hold;
        o.y = Math.sin(Math.min(1, p / 0.72) * Math.PI) * 0.26;
      }
      o.lx = -0.46 * hold;
      o.rx = 0.46 * hold;
      return;
    }

    // ------------------------------------------------------------------
    // 1. SIGNATURE ACTIVE SKILL CHOREOGRAPHY PER LINEAGE (s1 / s2 / s3 / ult)
    // ------------------------------------------------------------------
    if (skillSlot && ln >= 0) {
      if (ln === 0) {
        // สายกระบี่ (Swordmaster)
        if (skillSlot === 's1') {
          // ดรรชนีกระบี่ทลาย: Ultra-low Iaido blitz lunge thrust, left sword-fingers swept back
          const coil = ss(p / 0.24);
          const stab = ss((p - 0.24) / 0.18);
          o.a1 = lerp(-1.04, -1.56, stab) * hold + -1.04 * back;
          o.wr = lerp(1.72, 3.08, stab) * hold + 1.72 * back;
          o.a0 = lerp(-0.32, 0.68, stab) * hold + -0.32 * back;
          o.az0 = -0.58 * hold;
          o.az1 = -0.14 * stab * hold;
          o.tw = (p < 0.24 ? -0.58 * coil : lerp(-0.58, 0.48, stab)) * hold;
          o.ln = (p < 0.24 ? -0.1 * coil : lerp(-0.1, 0.58, stab)) * hold;
          o.y = -0.11 * stab * hold;
          o.lx = -0.58 * hold;
          o.rx = 0.5 * hold;
          return;
        }
        if (skillSlot === 's2') {
          // กระบี่เงาจันทร์: Twin continuous crescent X-slash figure-8
          const wave = Math.sin(p * Math.PI * 2);
          const env = Math.sin(p * Math.PI);
          o.tw = wave * 0.95;
          o.a1 = lerp(-1.04, -1.5, env);
          o.az1 = wave * 0.92;
          o.wr = 1.95;
          o.swy = wave * 1.1;
          o.swz = wave * 0.55;
          o.a0 = -0.48 - env * 0.45;
          o.az0 = -0.45 - wave * 0.35;
          o.ln = 0.24 * env;
          o.y = env * 0.14;
          o.lx = -0.46 * env;
          o.rx = 0.42 * env;
          return;
        }
        if (skillSlot === 's3') {
          // พายุหมื่นกระบี่: Soaring high-arc 360° sword cyclone
          const sp = ss(p / 0.9);
          const peak = Math.sin(sp * Math.PI);
          o.tw = sp * Math.PI * 2;
          o.a1 = lerp(-1.04, -1.52, peak);
          o.az1 = lerp(0.2, 1.05, peak);
          o.wr = lerp(1.72, 2.55, peak);
          o.swy = 1.25 * peak;
          o.swz = 0.32 * peak;
          o.a0 = -1.25 * peak;
          o.az0 = -0.65 * peak;
          o.ln = 0.2 * peak;
          o.y = peak * 0.48;
          o.lx = -0.48 * peak;
          o.rx = 0.48 * peak;
          return;
        }
        // ult: กระบี่สวรรค์ผ่าเมฆ — High soaring apex pause with sword seal, then vertical heaven-cleave slam
        const rise = ss(p / 0.38);
        const cleave = ss((p - 0.45) / 0.2);
        o.a1 = p < 0.45 ? lerp(-1.04, -3.08, rise) : lerp(lerp(-3.08, -0.34, cleave), -1.04, back);
        o.a0 = p < 0.45 ? lerp(-0.32, -2.85, rise) : lerp(lerp(-2.85, -0.42, cleave), -0.32, back);
        o.wr = p < 0.45 ? lerp(1.72, 1.12, rise) : lerp(lerp(1.12, 2.95, cleave), 1.72, back);
        o.az0 = p < 0.45 ? 0.34 * rise : 0.14;
        o.az1 = p < 0.45 ? -0.22 * rise : 0.12;
        o.tw = (p < 0.45 ? -0.38 * rise : lerp(-0.38, 0.32, cleave)) * hold;
        o.ln = (p < 0.45 ? -0.38 * rise : lerp(-0.38, 0.64, cleave)) * hold;
        o.y = Math.sin(Math.min(1, p / 0.68) * Math.PI) * 0.78 - (p > 0.56 ? cleave * 0.14 * hold : 0);
        o.lx = -0.58 * hold;
        o.rx = 0.52 * hold;
        return;
      }

      if (ln === 1) {
        // สายกายา (Vanguard) — respects shield/hammer/gauntlet aim safely
        const isSh = animGroup === 'shield';
        const isGn = animGroup === 'gauntlet';
        if (skillSlot === 's1') {
          // โล่ผ่าศิลา: Grounded armored shoulder-ram surge forward
          const chg = ss(p / 0.22);
          const ram = ss((p - 0.22) / 0.24);
          o.a1 = lerp(isSh ? -1.28 : -1.15, -1.54, ram) * hold + (isSh ? -1.28 : -1.04) * back;
          o.wr = isGn ? 0.04 : isSh ? 1.44 : lerp(1.4, 1.68, ram);
          o.ay1 = isSh ? 0.24 : 0;
          o.swy = isSh ? 0.12 : 0;
          o.az1 = isSh ? -0.34 : 0.12;
          o.a0 = lerp(-0.86, -0.35, ram) * hold;
          o.az0 = -0.32;
          o.tw = (p < 0.22 ? -0.36 * chg : lerp(-0.36, 0.48, ram)) * hold;
          o.ln = (p < 0.22 ? -0.12 * chg : lerp(-0.12, 0.56, ram)) * hold;
          o.y = -0.09 * ram * hold;
          o.lx = -0.56 * hold;
          o.rx = 0.44 * hold;
          return;
        }
        if (skillSlot === 's2') {
          // ขุนเขากดทับ: High knee-stomp then heavy low fortress slam into earth
          const lift = ss(p / 0.36);
          const stomp = ss((p - 0.36) / 0.22);
          o.a1 = p < 0.36 ? lerp(-1.2, -2.55, lift) : lerp(lerp(-2.55, isGn ? -0.95 : -0.68, stomp), -1.2, back);
          o.wr = isGn ? 0.08 : p < 0.36 ? 1.12 : lerp(1.12, 2.38, stomp) * hold + 1.38 * back;
          o.ay1 = isSh ? 0.16 : 0;
          o.swy = isSh ? 0.16 : 0;
          o.a0 = lerp(-0.86, -1.4, lift) * hold;
          o.ln = (p < 0.36 ? -0.22 * lift : 0.5 * stomp) * hold;
          o.y = p < 0.36 ? lift * 0.22 : lerp(0.22, -0.18, stomp) * hold;
          o.lx = (p < 0.36 ? -0.78 * lift : -0.54) * hold;
          o.rx = 0.46 * hold;
          return;
        }
        if (skillSlot === 's3') {
          // กวาดล้างแปดทิศ: Anchored wide bull-sweep cleaving back & forth (NO airborne pirouette)
          const sweep = Math.sin(Math.min(1, p / 0.85) * Math.PI * 1.5);
          const env = Math.sin(Math.min(1, p / 0.9) * Math.PI);
          o.tw = -sweep * 1.15;
          o.a1 = -1.48;
          o.wr = isGn ? 0.04 : isSh ? 1.48 : 1.75;
          o.az1 = isSh ? -0.24 + sweep * 0.55 : sweep * 0.85;
          o.swy = isSh ? 0.24 + sweep * 0.4 : sweep * 0.9;
          o.a0 = -1.12;
          o.az0 = -0.38 - sweep * 0.3;
          o.ln = 0.28 * env;
          o.y = -0.09 * env;
          o.lx = -0.52 * env;
          o.rx = 0.52 * env;
          return;
        }
        // ult: กายาเทพอมตะ — Deep iron fortress crouch then explosive sky-shattering roar overhead
        const brace = ss(p / 0.34);
        const roar = ss((p - 0.34) / 0.24);
        o.a0 = p < 0.34 ? lerp(-0.86, -0.34, brace) : lerp(lerp(-0.34, -2.18, roar), -0.86, back);
        o.a1 = p < 0.34 ? lerp(-1.24, -0.38, brace) : lerp(lerp(-0.38, -2.18, roar), -1.24, back);
        o.az0 = p < 0.34 ? 0.34 * brace : lerp(0.34, -1.28, roar) * hold;
        o.az1 = p < 0.34 ? -0.34 * brace : lerp(-0.34, 1.28, roar) * hold;
        o.wr = isGn ? 0.06 : isSh ? 1.38 : lerp(1.4, 1.1, roar);
        o.ay1 = isSh ? 0.22 : 0;
        o.swy = isSh ? 0.24 : 0;
        o.ln = (p < 0.34 ? 0.44 * brace : lerp(0.44, -0.38, roar)) * hold;
        o.y = (p < 0.34 ? -0.18 * brace : lerp(-0.18, 0.24, roar)) * hold;
        o.lx = -0.54 * hold;
        o.rx = 0.54 * hold;
        return;
      }

      if (ln === 2) {
        // สายธาตุ (Elementalist) — staff / wand / fan / trident
        if (skillSlot === 's1') {
          // ศรอัคคีเผาผลาญ: Twin-hand arcane Hadouken push
          const draw = ss(p / 0.26);
          const push = ss((p - 0.26) / 0.22);
          o.a0 = p < 0.26 ? lerp(-1.18, -0.55, draw) : lerp(lerp(-0.55, -1.62, push), -1.18, back);
          o.a1 = p < 0.26 ? lerp(-0.92, -0.55, draw) : lerp(lerp(-0.55, -1.62, push), -0.92, back);
          o.wr = lerp(0.9, 1.85, push) * hold + 0.9 * back;
          o.az0 = 0.25 * hold;
          o.az1 = -0.2 * hold;
          o.ln = (p < 0.26 ? -0.14 * draw : lerp(-0.14, 0.28, push)) * hold;
          o.y = 0.06 * push * hold;
          o.lx = -0.3 * hold;
          o.rx = 0.3 * hold;
          return;
        }
        if (skillSlot === 's2') {
          // สายฟ้าฟาดปฐพี: Sky-conduit pose — right staff raised high to heaven, left hand pointing down at enemy
          const sky = ss(p / 0.34);
          const strike = ss((p - 0.34) / 0.22);
          o.a1 = p < 0.34 ? lerp(-0.92, -2.85, sky) : lerp(lerp(-2.85, -1.85, strike), -0.92, back);
          o.wr = p < 0.34 ? 0.52 : lerp(0.52, 1.62, strike) * hold + 0.8 * back;
          o.a0 = lerp(-1.18, -1.48, strike) * hold + -1.18 * back;
          o.az0 = 0.14;
          o.az1 = -0.18 * hold;
          o.ln = (-0.2 * sky + 0.22 * strike) * hold;
          o.y = Math.sin(Math.min(1, p / 0.7) * Math.PI) * 0.24;
          o.lx = -0.26 * hold;
          o.rx = 0.26 * hold;
          return;
        }
        if (skillSlot === 's3') {
          // วงแหวนห้าธาตุ: Hovering mid-air cosmic meditation halo (NO martial spin)
          const peak = Math.sin(Math.min(1, p / 0.94) * Math.PI);
          o.y = peak * 0.38;
          o.lx = -0.45 * peak;
          o.rx = -0.45 * peak;
          o.a0 = lerp(-1.18, -1.52, peak);
          o.a1 = lerp(-0.92, -1.52, peak);
          o.az0 = lerp(0.32, -1.08, peak);
          o.az1 = lerp(0.24, 1.08, peak);
          o.wr = lerp(0.78, 1.4, peak);
          o.tw = Math.sin(p * Math.PI * 2) * 0.42;
          o.ln = -0.08 * peak;
          return;
        }
        // ult: เพลิงสุริยันพวยพุ่ง — Cross-legged cosmic levitation gathering solar core, then burst staff & palm skyward
        const fold = ss(p / 0.4);
        const burst = ss((p - 0.4) / 0.26);
        o.y = Math.sin(Math.min(1, p / 0.9) * Math.PI) * 0.58;
        o.a0 = p < 0.4 ? lerp(-1.18, -1.48, fold) : lerp(lerp(-1.48, -2.42, burst), -1.18, back);
        o.a1 = p < 0.4 ? lerp(-0.92, -1.48, fold) : lerp(lerp(-1.48, -2.82, burst), -0.92, back);
        o.az0 = p < 0.4 ? lerp(0.32, 0.54, fold) : lerp(0.54, -1.12, burst) * hold;
        o.az1 = p < 0.4 ? lerp(0.24, -0.54, fold) : lerp(-0.54, 0.95, burst) * hold;
        o.wr = p < 0.4 ? 0.52 : lerp(0.52, 1.44, burst) * hold + 0.78 * back;
        o.tw = Math.sin(p * Math.PI * 1.5) * 0.36 * hold;
        o.ln = (p < 0.4 ? 0.18 * fold : lerp(0.18, -0.34, burst)) * hold;
        o.lx = -0.52 * hold;
        o.rx = -0.52 * hold;
        return;
      }

      if (ln === 3) {
        // สายโอสถ (Alchemist / Healer)
        if (skillSlot === 's1') {
          // ปราณหยกบริสุทธิ์: Graceful bow + tilt elixir vessel to shower jade mist
          const tilt = ss((p - 0.24) / 0.24);
          o.a1 = lerp(-0.64, -1.42, tilt) * hold + -0.64 * back;
          o.wr = lerp(0.42, 1.92, tilt) * hold + 0.42 * back;
          o.swz = 0.48 * tilt * hold;
          o.a0 = lerp(-0.78, -1.36, tilt) * hold + -0.78 * back;
          o.az0 = -0.35 * tilt;
          o.ln = 0.2 * tilt * hold;
          o.y = Math.sin(p * Math.PI) * 0.06;
          o.lx = -0.24 * hold;
          o.rx = 0.24 * hold;
          return;
        }
        if (skillSlot === 's2') {
          // หมอกบุปผาร่ายรำ: Gentle flowing S-curve blossom waltz (NO martial spin)
          const env = Math.sin(p * Math.PI);
          const sway = Math.sin(p * Math.PI * 2);
          o.tw = sway * 0.82;
          o.a0 = -1.28 * env - 0.78 * (1 - env);
          o.a1 = -1.28 * env - 0.64 * (1 - env);
          o.az0 = -0.75 * env + sway * 0.25;
          o.az1 = 0.75 * env + sway * 0.25;
          o.wr = 0.8 + env * 0.5;
          o.y = env * 0.14;
          o.ln = 0.08 * env;
          o.lx = sway * 0.28;
          o.rx = -sway * 0.28;
          return;
        }
        if (skillSlot === 's3') {
          // น้ำเต้าเทพกดข่ม: Raise sacred vessel high overhead and invert to pour golden pillar
          const raise = ss(p / 0.36);
          const pour = ss((p - 0.36) / 0.26);
          o.a1 = lerp(-0.64, -2.48, raise) * hold + -0.64 * back;
          o.wr = (p < 0.36 ? 0.25 : lerp(0.25, 2.45, pour)) * hold + 0.42 * back;
          o.a0 = lerp(-0.78, -1.65, raise) * hold + -0.78 * back;
          o.az0 = 0.38 * hold;
          o.az1 = -0.15 * hold;
          o.y = Math.sin(Math.min(1, p / 0.78) * Math.PI) * 0.2;
          o.ln = (-0.12 * raise + 0.18 * pour) * hold;
          o.lx = -0.26 * hold;
          o.rx = 0.26 * hold;
          return;
        }
        // ult: แสงโอสถฟื้นฟ้า — Sacred lotus float, elevate elixir vessel overhead & bloom toward heavens
        const pray = ss(p / 0.36);
        const bloom = ss((p - 0.36) / 0.26);
        o.a0 = p < 0.36 ? lerp(-0.78, -1.25, pray) : lerp(lerp(-1.25, -2.25, bloom), -0.78, back);
        o.a1 = p < 0.36 ? lerp(-0.64, -1.25, pray) : lerp(lerp(-1.25, -2.65, bloom), -0.64, back);
        o.az0 = p < 0.36 ? 0.46 * pray : lerp(0.46, -0.95, bloom) * hold;
        o.az1 = p < 0.36 ? -0.46 * pray : lerp(-0.46, 0.85, bloom) * hold;
        o.wr = p < 0.36 ? 0.38 : lerp(0.38, 2.35, bloom) * hold + 0.42 * back;
        o.tw = Math.sin(p * Math.PI * 1.4) * 0.28 * hold;
        o.ln = (p < 0.36 ? 0.2 * pray : lerp(0.2, -0.24, bloom)) * hold;
        o.y = (p < 0.36 ? -0.06 * pray : lerp(-0.06, 0.42, bloom)) * hold;
        o.lx = -0.38 * hold;
        o.rx = -0.38 * hold;
        return;
      }

      if (ln === 4) {
        // สายค่ายกล (Tactician) — bow / gauntlet_nano / chakram / bagua compass
        const isBow = animGroup === 'bow';
        const isGn = animGroup === 'gauntlet';
        if (skillSlot === 's1') {
          // ศรกลคู่พิฆาต: Low kneeling rapid twin-shot double recoil kick
          const pulse = Math.max(0, Math.sin(p * Math.PI * 3.5));
          const env = Math.sin(p * Math.PI);
          o.a1 = (isBow ? -1.52 : -1.48) - pulse * 0.22;
          o.wr = isGn ? 0.04 : 1.52 + pulse * 0.1;
          o.a0 = isBow ? -1.38 + pulse * 0.14 : -1.44 - pulse * 0.18;
          o.az0 = isBow ? 0.52 : 0.24;
          o.az1 = 0.12;
          o.ay0 = isBow ? -0.38 : 0;
          o.ay1 = isBow ? 0.14 : 0;
          o.tw = -0.34 * env;
          o.ln = (0.22 - pulse * 0.14) * env;
          o.y = -0.14 * env;
          o.lx = -0.48 * env;
          o.rx = 0.48 * env;
          return;
        }
        if (skillSlot === 's2') {
          // ฝนธนูทลายค่าย: High-elevation sky mortar barrage
          const sky = Math.sin(Math.min(1, p / 0.78) * Math.PI);
          const rec = p > 0.35 ? Math.sin(Math.min(1, (p - 0.35) / 0.25) * Math.PI) : 0;
          o.a1 = lerp(-1.52, -2.18, sky) - rec * 0.16;
          o.wr = isGn ? 0.04 : lerp(1.52, 1.38, sky);
          o.a0 = lerp(-1.38, -2.02, sky);
          o.az0 = isBow ? 0.52 : 0.28;
          o.az1 = 0.12;
          o.ln = -0.22 * sky;
          o.tw = -0.26 * hold;
          o.y = 0.06 * sky;
          o.lx = -0.36 * hold;
          o.rx = 0.36 * hold;
          return;
        }
        if (skillSlot === 's3') {
          // ค่ายกลพายุศร: Commander's Bagua array hand-seal sweep overhead (left arm draws giant sigil, right holds aim!)
          const sweep = ss(p / 0.42);
          const snap = ss((p - 0.42) / 0.22);
          o.a1 = isBow ? -1.48 : -1.36;
          o.wr = isGn ? 0.04 : 1.48;
          o.a0 = p < 0.42 ? lerp(-1.2, -2.65, sweep) : lerp(lerp(-2.65, -1.45, snap), -1.2, back);
          o.az0 = p < 0.42 ? -0.62 * sweep : lerp(-0.62, 0.32, snap) * hold;
          o.tw = (p < 0.42 ? -0.45 * sweep : lerp(-0.45, 0.18, snap)) * hold;
          o.ln = 0.18 * hold;
          o.y = -0.09 * hold;
          o.lx = -0.4 * hold;
          o.rx = 0.4 * hold;
          return;
        }
        // ult: ศรอัสนีสะท้านฟ้า — Deep sniper coil drawing war-bow skyward, then thunderous overcharged recoil kick
        const draw = ss(p / 0.42);
        const kick = p > 0.42 ? Math.sin(Math.min(1, (p - 0.42) / 0.32) * Math.PI) : 0;
        o.a1 = lerp(-1.5, -2.12, draw) - kick * 0.28;
        o.wr = isGn ? 0.02 : lerp(1.5, 2.08, draw) + kick * 0.2;
        o.a0 = isBow ? lerp(-1.38, -2.02, draw) + kick * 0.3 : lerp(-1.16, -1.84, draw) - kick * 0.22;
        o.az0 = isBow ? 0.56 : 0.22;
        o.az1 = 0.12;
        o.tw = lerp(-0.34, -0.74, draw) * hold + kick * 0.38;
        o.ln = (0.22 * draw - 0.44 * kick) * hold;
        o.y = (-0.16 * draw + 0.2 * kick) * hold;
        o.lx = -0.54 * hold;
        o.rx = 0.54 * hold;
        return;
      }

      if (ln === 5) {
        // สายช่าง (Artisan Mechanic) — antique robots & vintage cannon launchers
        const isBot = animGroup === 'bot';
        const isHam = animGroup === 'hammer';
        if (isHam) {
          // Legacy hammer fallback if non-personal legacy item equipped
          const wind = ss(p / 0.36);
          const hit = ss((p - 0.36) / 0.22);
          o.a1 = p < 0.36 ? lerp(-0.84, -2.75, wind) : lerp(lerp(-2.75, -0.55, hit), -0.84, back);
          o.a0 = o.a1 * 0.88;
          o.wr = p < 0.36 ? 1.15 : lerp(1.15, 2.45, hit) * hold + 1.54 * back;
          o.ln = (p < 0.36 ? -0.25 * wind : 0.52 * hit) * hold;
          o.y = Math.sin(Math.min(1, p / 0.6) * Math.PI) * 0.35;
          o.lx = -0.48 * hold;
          o.rx = 0.48 * hold;
          return;
        }
        if (skillSlot === 's1') {
          // กระสุนสนิมทะลวงศึก: Braced hip cannon/bot blast with crisp double recoil kick
          const brace = ss(p / 0.24);
          const kick = p > 0.3 ? Math.sin(Math.min(1, (p - 0.3) / 0.28) * Math.PI) : 0;
          o.a1 = (isBot ? -1.42 : -1.5) - kick * 0.3;
          o.wr = (isBot ? 1.42 : 1.5) + kick * 0.14;
          o.a0 = lerp(-1.26, -1.48, brace) + kick * 0.22;
          o.az0 = 0.38 * hold;
          o.az1 = 0.08;
          o.ay0 = -0.32 * hold;
          o.tw = (-0.28 + kick * 0.2) * hold;
          o.ln = (0.22 * brace - 0.28 * kick) * hold;
          o.y = (-0.1 * brace + 0.06 * kick) * hold;
          o.lx = -0.44 * hold;
          o.rx = 0.42 * hold;
          return;
        }
        if (skillSlot === 's2') {
          // ปล่อยหุ่นกลซ่อมบำรุง: Left brass signal wave high + right bot/launcher elevated discharge
          const lift = ss(p / 0.34);
          const fire = p > 0.38 ? Math.sin(Math.min(1, (p - 0.38) / 0.26) * Math.PI) : 0;
          o.a1 = lerp(-1.42, -1.86, lift) - fire * 0.22;
          o.wr = lerp(1.42, 1.82, lift) + fire * 0.1;
          o.a0 = p < 0.34 ? lerp(-1.1, -2.38, lift) : lerp(lerp(-2.38, -1.25, ss((p - 0.34) / 0.26)), -1.1, back);
          o.az0 = lerp(0.3, -0.42, lift) * hold;
          o.az1 = 0.1;
          o.tw = lerp(-0.22, 0.16, lift) * hold;
          o.ln = (-0.12 * lift + 0.18 * fire) * hold;
          o.y = Math.sin(Math.min(1, p / 0.66) * Math.PI) * 0.14;
          o.lx = -0.36 * hold;
          o.rx = 0.36 * hold;
          return;
        }
        if (skillSlot === 's3') {
          // ป้อมปืนกลพิทักษ์สำนัก: Anchored sweeping rotary/drone barrage across left-right arc
          const sweep = Math.sin(p * Math.PI * 2);
          const env = Math.sin(p * Math.PI);
          const pulse = Math.abs(Math.sin(p * Math.PI * 5)) * 0.14;
          o.tw = -0.2 + sweep * 0.78;
          o.a1 = -1.5 - pulse;
          o.wr = 1.5 + pulse * 0.5;
          o.a0 = -1.32 - pulse * 0.7;
          o.az0 = 0.36;
          o.az1 = 0.1 + sweep * 0.22;
          o.ay0 = -0.28;
          o.ln = 0.16 * env;
          o.y = -0.09 * env;
          o.lx = -0.46 * env;
          o.rx = 0.46 * env;
          return;
        }
        // ult: มหาหุ่นยนต์ปืนใหญ่โบราณ — Deep braced mortar/bot charge, angled skyward siege blast & heavy kickback
        const load = ss(p / 0.42);
        const blast = p > 0.44 ? Math.sin(Math.min(1, (p - 0.44) / 0.36) * Math.PI) : 0;
        o.a1 = lerp(-1.46, -2.14, load) - blast * 0.34;
        o.wr = lerp(1.46, 1.98, load) + blast * 0.2;
        o.a0 = lerp(-1.26, -1.9, load) + blast * 0.28;
        o.az0 = 0.42 * hold;
        o.az1 = 0.08;
        o.ay0 = -0.34 * hold;
        o.tw = lerp(-0.28, -0.52, load) * hold + blast * 0.32;
        o.ln = (0.32 * load - 0.46 * blast) * hold;
        o.y = (-0.18 * load + 0.22 * blast) * hold;
        o.lx = -0.58 * hold;
        o.rx = 0.54 * hold;
        return;
      }

      if (ln === 6) {
        // สายดาบยักษ์ (Colossus Blade) — sweeping titanic cleave & sky-splitting smash
        if (skillSlot === 's1' || skillSlot === 's2') {
          const wind = ss(p / 0.32);
          const chop = ss((p - 0.32) / 0.22);
          o.a1 = p < 0.32 ? lerp(-1.04, -2.92, wind) : lerp(lerp(-2.92, -0.45, chop), -1.04, back);
          o.a0 = o.a1 * 0.9;
          o.wr = p < 0.32 ? 1.24 : lerp(1.24, 2.65, chop) * hold + 1.54 * back;
          o.tw = (p < 0.32 ? -0.42 * wind : lerp(-0.42, 0.35, chop)) * hold;
          o.ln = (p < 0.32 ? -0.22 * wind : 0.48 * chop) * hold;
          o.y = Math.sin(Math.min(1, p / 0.6) * Math.PI) * 0.26;
          o.lx = -0.5 * hold;
          o.rx = 0.48 * hold;
          return;
        }
        if (skillSlot === 's3') {
          const sp = ss(p / 0.9);
          const peak = Math.sin(sp * Math.PI);
          o.tw = sp * Math.PI * 1.85;
          o.a1 = lerp(-1.04, -1.62, peak);
          o.az1 = lerp(0.18, 0.92, peak);
          o.wr = lerp(1.62, 2.38, peak);
          o.swy = 1.15 * peak;
          o.a0 = -1.2 * peak;
          o.ln = 0.28 * peak;
          o.y = peak * 0.26;
          o.lx = -0.5 * peak;
          o.rx = 0.5 * peak;
          return;
        }
        // ult: ดาบยักษ์ทลายสวรรค์ — Colossal two-hand overhead hoist then earth-splitting vertical smash
        const hoist = ss(p / 0.42);
        const smash = ss((p - 0.44) / 0.22);
        o.a1 = p < 0.44 ? lerp(-1.04, -2.98, hoist) : lerp(lerp(-2.98, -0.32, smash), -1.04, back);
        o.a0 = p < 0.44 ? lerp(-0.95, -2.75, hoist) : lerp(lerp(-2.75, -0.38, smash), -0.95, back);
        o.wr = p < 0.44 ? lerp(1.54, 1.12, hoist) : lerp(lerp(1.12, 2.88, smash), 1.54, back);
        o.swy = (p < 0.44 ? -0.38 * hoist : lerp(-0.38, 0.34, smash)) * hold;
        o.swz = (p < 0.44 ? -0.58 * hoist : lerp(-0.58, -0.18, smash)) * hold;
        o.tw = (p < 0.44 ? -0.56 * hoist : lerp(-0.56, 0.42, smash)) * hold;
        o.ln = (p < 0.44 ? -0.38 * hoist : lerp(-0.38, 0.68, smash)) * hold;
        o.y = Math.sin(Math.min(1, p / 0.58) * Math.PI) * 0.56 - (p >= 0.46 ? smash * 0.16 * hold : 0);
        o.lx = -0.58 * hold;
        o.rx = 0.56 * hold;
        return;
      }

      if (ln === 7) {
        // สายทวน (Dragon Lancer) — piercing lance thrusts & soaring dragon spear pierce
        if (skillSlot === 's1' || skillSlot === 's2') {
          const coil = ss(p / 0.24);
          const lunge = ss((p - 0.24) / 0.2);
          o.a1 = lerp(-1.04, -1.56, lunge) * hold + -1.04 * back;
          o.wr = lerp(1.56, 2.95, lunge) * hold + 1.56 * back;
          o.a0 = lerp(-0.85, -1.35, lunge) * hold + -0.85 * back;
          o.tw = (p < 0.24 ? -0.48 * coil : lerp(-0.48, 0.42, lunge)) * hold;
          o.ln = (p < 0.24 ? -0.14 * coil : lerp(-0.14, 0.6, lunge)) * hold;
          o.y = -0.1 * lunge * hold;
          o.lx = -0.56 * hold;
          o.rx = 0.48 * hold;
          return;
        }
        if (skillSlot === 's3') {
          const peak = Math.sin(Math.min(1, p / 0.88) * Math.PI);
          o.tw = Math.sin(p * Math.PI * 2) * 1.1;
          o.a1 = -1.48;
          o.wr = 1.82;
          o.swy = Math.sin(p * Math.PI * 2) * 0.95;
          o.a0 = -1.25;
          o.ln = 0.24 * peak;
          o.y = peak * 0.2;
          o.lx = -0.48 * peak;
          o.rx = 0.48 * peak;
          return;
        }
        // ult: มังกรทะยานแทงทะลุเมฆ — Deep coiled drag-back then explosive airborne forward dragon pierce
        const coil = ss(p / 0.36);
        const pierce = ss((p - 0.36) / 0.22);
        o.a1 = p < 0.36 ? lerp(-1.04, -0.86, coil) : lerp(lerp(-0.86, -1.62, pierce), -1.04, back);
        o.wr = p < 0.36 ? lerp(1.56, 1.08, coil) : lerp(lerp(1.08, 3.05, pierce), 1.56, back);
        o.a0 = p < 0.36 ? lerp(-0.85, -0.68, coil) : lerp(lerp(-0.68, -1.48, pierce), -0.85, back);
        o.tw = (p < 0.36 ? -0.82 * coil : lerp(-0.82, 0.62, pierce)) * hold;
        o.ln = (p < 0.36 ? -0.26 * coil : lerp(-0.26, 0.66, pierce)) * hold;
        o.y = (p < 0.36 ? -0.12 * coil : Math.sin(Math.min(1, (p - 0.34) / 0.46) * Math.PI) * 0.48) * hold;
        o.lx = (p < 0.36 ? -0.42 * coil : -0.82) * hold;
        o.rx = (p < 0.36 ? 0.36 * coil : 0.64) * hold;
        return;
      }

      if (ln === 8) {
        // สายปืนกล (Arcane Gunner) — braced hip burst & rotary barrage
        if (skillSlot === 'ult') {
          const brace = ss(p / 0.28);
          const sweep = Math.sin(Math.max(0, p - 0.22) * Math.PI * 2.2);
          const burst = Math.abs(Math.sin(p * Math.PI * 6));
          const env = Math.sin(Math.min(1, p / 0.92) * Math.PI);
          o.a1 = lerp(-1.5, -2.02, brace) - burst * 0.22;
          o.wr = 1.52 + burst * 0.16;
          o.a0 = lerp(-1.32, -1.78, brace) - burst * 0.16;
          o.az0 = 0.38;
          o.ay0 = -0.3;
          o.tw = (-0.28 * brace + sweep * 0.68) * env;
          o.ln = (0.24 * brace - burst * 0.24) * env;
          o.y = -0.18 * env;
          o.lx = -0.54 * env;
          o.rx = 0.54 * env;
          return;
        }
        const pulse = Math.abs(Math.sin(p * Math.PI * (skillSlot === 's3' ? 5 : 3)));
        const env = Math.sin(p * Math.PI);
        o.a1 = -1.5 - pulse * 0.24;
        o.wr = 1.5 + pulse * 0.14;
        o.a0 = -1.32 - pulse * 0.16;
        o.az0 = 0.36;
        o.ay0 = -0.28;
        o.tw = -0.24 + (skillSlot === 's3' ? Math.sin(p * Math.PI * 2) * 0.72 : 0);
        o.ln = (0.18 - pulse * 0.2) * env;
        o.y = -0.1 * env;
        o.lx = -0.46 * env;
        o.rx = 0.46 * env;
        return;
      }

      if (ln === 9) {
        // สายนักพรต (Taoist Priest) — talisman wave & sky invocation
        const env = Math.sin(p * Math.PI);
        const raise = ss(p / 0.36);
        const cast = ss((p - 0.36) / 0.24);
        if (skillSlot === 's1' || skillSlot === 's2') {
          o.a1 = lerp(-0.92, -1.62, cast) * hold + -0.92 * back;
          o.a0 = lerp(-1.12, -1.48, cast) * hold + -1.12 * back;
          o.wr = lerp(0.85, 1.82, cast) * hold + 0.85 * back;
          o.tw = Math.sin(p * Math.PI * 2) * 0.52;
          o.y = env * 0.18;
          o.lx = -0.34 * hold;
          o.rx = 0.34 * hold;
          return;
        }
        if (skillSlot === 's3') {
          o.a0 = p < 0.36 ? lerp(-1.1, -2.5, raise) : lerp(lerp(-2.5, -1.4, cast), -1.1, back);
          o.a1 = o.a0;
          o.az0 = lerp(0.26, -0.78, env);
          o.az1 = lerp(0.2, 0.78, env);
          o.wr = lerp(0.8, 1.55, env);
          o.y = env * 0.3;
          o.lx = -0.34 * hold;
          o.rx = 0.34 * hold;
          return;
        }
        // ult: ยันต์เทพประทับฟ้า — Levitate high weaving Bagua whisk arc then snap downward heavenly talisman seal
        const slam = ss((p - 0.44) / 0.22);
        o.a0 = p < 0.44 ? lerp(-1.1, -2.68, raise) : lerp(lerp(-2.68, -1.46, slam), -1.1, back);
        o.a1 = p < 0.44 ? lerp(-0.92, -2.68, raise) : lerp(lerp(-2.68, -1.18, slam), -0.92, back);
        o.az0 = p < 0.44 ? lerp(0.26, -0.92, raise) : lerp(-0.92, 0.2, slam) * hold;
        o.az1 = p < 0.44 ? lerp(0.2, 0.92, raise) : lerp(0.92, -0.14, slam) * hold;
        o.wr = p < 0.44 ? lerp(0.8, 1.32, raise) : lerp(lerp(1.32, 2.38, slam), 0.85, back);
        o.tw = Math.sin(p * Math.PI * 1.5) * 0.55 * hold;
        o.ln = (p < 0.44 ? -0.22 * raise : lerp(-0.22, 0.42, slam)) * hold;
        o.y = env * 0.54;
        o.lx = -0.46 * hold;
        o.rx = -0.46 * hold;
        return;
      }

      if (ln === 10) {
        // สายหมัดปราณ (Qi Pugilist) — rapid punch flurry & roaring tiger sky-breaker
        if (skillSlot === 'ult') {
          const coil = ss(p / 0.34);
          const pounce = ss((p - 0.34) / 0.26);
          o.a0 = p < 0.34 ? lerp(-0.9, -0.52, coil) : lerp(lerp(-0.52, -1.92, pounce), -0.9, back);
          o.a1 = p < 0.34 ? lerp(-0.9, -0.52, coil) : lerp(lerp(-0.52, -2.28, pounce), -0.9, back);
          o.az0 = p < 0.34 ? 0.32 * coil : lerp(0.32, -0.68, pounce) * hold;
          o.az1 = p < 0.34 ? -0.32 * coil : lerp(-0.32, 0.68, pounce) * hold;
          o.wr = 0.08;
          o.tw = (p < 0.34 ? -0.52 * coil : lerp(-0.52, 0.68, pounce)) * hold;
          o.ln = (p < 0.34 ? 0.36 * coil : lerp(0.36, 0.48, pounce)) * hold;
          o.y = (p < 0.34 ? -0.2 * coil : Math.sin(Math.min(1, (p - 0.3) / 0.54) * Math.PI) * 0.52) * hold;
          o.lx = (p < 0.34 ? -0.62 * coil : -0.74) * hold;
          o.rx = (p < 0.34 ? 0.62 * coil : 0.66) * hold;
          return;
        }
        const env = Math.sin(p * Math.PI);
        const jab = Math.sin(p * Math.PI * (skillSlot === 's1' || skillSlot === 's3' ? 6 : 4));
        o.a0 = -1.25 - jab * 0.42;
        o.a1 = -1.25 + jab * 0.42;
        o.wr = 0.08;
        o.tw = jab * 0.58;
        o.ln = 0.26 * env;
        o.y = -0.06 * env;
        o.lx = -0.46 * env;
        o.rx = 0.46 * env;
        return;
      }

      if (ln === 11) {
        // สายเงา (Shadow Assassin) — agile blink-slash & shadow eclipse cross-slash
        const sp = ss(p / 0.86);
        const peak = Math.sin(sp * Math.PI);
        if (skillSlot === 's1' || skillSlot === 's2') {
          const stab = ss((p - 0.2) / 0.18);
          o.a1 = lerp(-1.04, -1.62, stab) * hold + -1.04 * back;
          o.a0 = lerp(-0.32, 0.62, stab) * hold + -0.32 * back;
          o.wr = lerp(1.72, 2.95, stab) * hold + 1.72 * back;
          o.tw = Math.sin(p * Math.PI * 2) * 0.95;
          o.ln = 0.42 * hold;
          o.y = -0.1 * hold;
        } else if (skillSlot === 's3') {
          o.tw = sp * Math.PI * 2;
          o.a1 = lerp(-1.04, -1.55, peak);
          o.a0 = -1.2 * peak;
          o.az0 = -0.58 * peak;
          o.az1 = 0.85 * peak;
          o.wr = lerp(1.72, 2.45, peak);
          o.swy = 1.2 * peak;
          o.ln = 0.25 * peak;
          o.y = peak * 0.36;
        } else {
          // ult: เงามรณะผ่าจันทรา — High airborne phantom spin then descending X-cross eclipse execution
          const cross = ss((p - 0.46) / 0.22);
          o.tw = p < 0.46 ? ss(p / 0.46) * Math.PI * 2.5 : lerp(Math.PI * 2.5, Math.PI * 2.5 + 0.52, cross);
          o.a1 = p < 0.46 ? lerp(-1.04, -2.18, peak) : lerp(lerp(-2.18, -1.66, cross), -1.04, back);
          o.a0 = p < 0.46 ? lerp(-0.32, -1.96, peak) : lerp(lerp(-1.96, 0.72, cross), -0.32, back);
          o.az0 = p < 0.46 ? -0.68 * peak : lerp(-0.68, -0.78, cross) * hold;
          o.az1 = p < 0.46 ? 0.88 * peak : lerp(0.88, 0.78, cross) * hold;
          o.wr = p < 0.46 ? lerp(1.72, 2.45, peak) : lerp(lerp(2.45, 2.98, cross), 1.72, back);
          o.swy = 1.25 * peak;
          o.ln = (p < 0.46 ? 0.14 * peak : lerp(0.14, 0.58, cross)) * hold;
          o.y = p < 0.46 ? Math.sin((p / 0.46) * Math.PI * 0.5) * 0.68 : lerp(0.68, -0.1, cross) * hold;
        }
        o.lx = -0.54 * hold;
        o.rx = 0.52 * hold;
        return;
      }
    }

    // ------------------------------------------------------------------
    // 2. WEAPON-SPECIFIC & LINEAGE-TAILORED BASIC ATTACK MOVES (id = 0..5)
    // ------------------------------------------------------------------
    if (animGroup === 'launcher') {
      // Heavy Antique Steam/Cannon/Gatling Launcher: a1 + wr = 0 points barrel +Z
      const qUp = ss(p / 0.24);
      const rec = p > 0.32 ? Math.sin(Math.min(1, (p - 0.32) / 0.26) * Math.PI) : 0;
      if (id === 2) {
        // High-angle artillery mortar lob
        const aim = Math.sin(Math.min(1, p / 0.68) * Math.PI);
        o.a1 = lerp(-1.46, -2.06, aim) - rec * 0.2;
        o.wr = lerp(1.46, 1.54, aim);
        o.a0 = lerp(-1.26, -1.76, aim);
        o.az0 = 0.4;
        o.ay0 = -0.32;
        o.ln = (-0.16 * aim - 0.14 * rec) * hold;
        o.tw = -0.26 * hold;
        o.y = -0.06 * aim;
      } else if (id === 4) {
        // Braced sweeping gatling spray (left-right pan)
        const sw = Math.sin(p * Math.PI * 1.5);
        o.tw = -0.26 + sw * 0.64;
        o.a1 = -1.48 - rec * 0.2;
        o.wr = 1.48;
        o.a0 = -1.28;
        o.az0 = 0.38;
        o.az1 = 0.1 + sw * 0.22;
        o.ay0 = -0.3;
        o.y = -0.09 * hold;
      } else if (id === 5) {
        // Charged heavy bombard shot with knockback
        const ch = ss(p / 0.38);
        const fire = p > 0.4 ? Math.sin(Math.min(1, (p - 0.4) / 0.34) * Math.PI) : 0;
        o.a1 = lerp(-1.46, -1.62, ch) - fire * 0.34;
        o.wr = lerp(1.46, 1.52, ch) + fire * 0.16;
        o.a0 = lerp(-1.26, -1.52, ch) + fire * 0.26;
        o.az0 = 0.42;
        o.ay0 = -0.34;
        o.tw = lerp(-0.26, -0.44, ch) * hold;
        o.ln = (0.2 * ch - 0.32 * fire) * hold;
        o.y = (-0.1 * ch + 0.12 * fire) * hold;
      } else {
        // Braced steam/cannon snap shots (id 0, 1, 3)
        const crouch = id === 3 ? -0.1 : -0.05;
        o.a1 = -1.48 - rec * 0.28;
        o.wr = 1.48 + rec * 0.12;
        o.a0 = -1.28 - qUp * 0.16 + rec * 0.18;
        o.az0 = 0.38;
        o.az1 = id === 1 ? 0.2 : 0.08;
        o.ay0 = -0.32;
        o.tw = (-0.26 + (id === 1 ? 0.22 * qUp : 0)) * hold;
        o.ln = (0.18 - 0.22 * rec) * hold;
        o.y = crouch * hold;
      }
      o.lx = -0.4 * hold;
      o.rx = 0.4 * hold;
      return;
    }

    if (animGroup === 'bot') {
      // Antique Robot on forearm dock: keeps a1 + wr ≈ 0 so little robot stays upright facing +Z!
      const qUp = ss(p / 0.24);
      const fire = p > 0.32 ? Math.sin(Math.min(1, (p - 0.32) / 0.26) * Math.PI) : 0;
      if (id === 2) {
        // Robot hop-slam laser pulse
        const hop = Math.sin(Math.min(1, p / 0.62) * Math.PI);
        o.a1 = lerp(-1.32, -1.78, hop);
        o.wr = lerp(1.32, 1.78, hop);
        o.a0 = -1.22;
        o.az0 = 0.28;
        o.ln = (hop < 0.5 ? -0.1 : 0.24) * hop;
        o.y = hop * 0.18;
      } else if (id === 4) {
        // Robot hovers left-right firing twin gear-bolts
        const sw = Math.sin(p * Math.PI * 1.6);
        o.tw = -0.18 + sw * 0.65;
        o.a1 = -1.42 - fire * 0.16;
        o.wr = 1.42 + fire * 0.16;
        o.a0 = -1.12;
        o.az0 = 0.34;
        o.az1 = 0.12 + sw * 0.25;
        o.y = Math.abs(sw) * 0.08;
      } else if (id === 5) {
        // Overclocked automaton burst
        const ch = ss(p / 0.38);
        const rel = p > 0.4 ? Math.sin(Math.min(1, (p - 0.4) / 0.34) * Math.PI) : 0;
        o.a1 = lerp(-1.32, -1.86, ch) - rel * 0.24;
        o.wr = lerp(1.32, 1.86, ch) + rel * 0.18;
        o.a0 = lerp(-1.04, -1.72, ch) * hold;
        o.az0 = lerp(0.34, -0.35, ch) * hold;
        o.ln = (-0.12 * ch + 0.24 * rel) * hold;
        o.y = rel * 0.16;
      } else {
        // Standard bot laser/rivet deploy + left-hand command point (id 0, 1, 3)
        o.a1 = lerp(-1.32, -1.52, qUp) - fire * 0.16;
        o.wr = lerp(1.32, 1.52, qUp) + fire * 0.16;
        o.a0 = id === 3 ? lerp(-1.04, -1.58, qUp) : -1.08 + fire * 0.14;
        o.az0 = id === 3 ? 0.12 : 0.34;
        o.az1 = id === 1 ? -0.16 * qUp : 0.1;
        o.tw = (-0.18 + (id === 1 ? 0.24 * qUp : 0)) * hold;
        o.ln = (0.12 * qUp - 0.14 * fire) * hold;
      }
      o.lx = -0.34 * hold;
      o.rx = 0.34 * hold;
      return;
    }
    if (animGroup === 'bow') {
      // Spirit Bow / Crossbow: bolt points +Z when a1 + wr == 0
      const qUp = ss(p / 0.24);
      const rec = p > 0.34 ? Math.sin(Math.min(1, (p - 0.34) / 0.24) * Math.PI) : 0;
      if (id === 2) {
        const sky = Math.sin(Math.min(1, p / 0.72) * Math.PI);
        o.a1 = lerp(-1.52, -1.96, sky) - rec * 0.14;
        o.wr = lerp(1.52, 1.28, sky);
        o.a0 = lerp(-1.38, -1.78, sky);
        o.az0 = 0.52;
        o.az1 = 0.12;
        o.ln = -0.18 * sky;
        o.tw = -0.26 * hold;
        o.y = 0.04 * sky;
      } else if (id === 4) {
        // Crouched wide fan sweep shot (no spin)
        const sw = Math.sin(p * Math.PI * 1.5);
        o.tw = -0.38 + sw * 0.55;
        o.a1 = -1.52 - rec * 0.18;
        o.wr = 1.52;
        o.a0 = -1.38;
        o.az0 = 0.5;
        o.az1 = 0.12 + sw * 0.2;
        o.y = -0.09 * hold;
      } else if (id === 5) {
        const ch = ss(p / 0.4);
        const fire = p > 0.42 ? Math.sin(Math.min(1, (p - 0.42) / 0.34) * Math.PI) : 0;
        o.a1 = lerp(-1.5, -1.42, ch) - fire * 0.3;
        o.wr = lerp(1.5, 1.44, ch) + fire * 0.12;
        o.a0 = lerp(-1.36, -1.58, ch) + fire * 0.22;
        o.az0 = 0.54;
        o.az1 = 0.12;
        o.tw = lerp(-0.28, -0.46, ch) * hold;
        o.ln = (0.16 * ch - 0.26 * fire) * hold;
        o.y = fire * 0.1;
      } else {
        const aimAngle = id === 1 ? 0.18 : 0;
        o.a1 = -1.52 - rec * 0.22;
        o.wr = 1.52 + rec * 0.08;
        o.a0 = -1.38 - qUp * 0.12 + rec * 0.14;
        o.az0 = 0.52;
        o.az1 = 0.12 + aimAngle * (1 - qUp * 0.5);
        o.ay0 = -0.38;
        o.ay1 = 0.14;
        o.tw = (-0.34 + (id === 1 ? 0.24 * qUp : 0)) * hold;
        o.ln = (0.18 - 0.18 * rec) * hold;
      }
      o.lx = -0.38 * hold;
      o.rx = 0.38 * hold;
      return;
    }

    if (animGroup === 'gauntlet') {
      // Repulsor Gauntlet: when a1 = -1.55 and wr = 0, palm emitter aims straight +Z
      const rec = p > 0.34 ? Math.sin(Math.min(1, (p - 0.34) / 0.24) * Math.PI) : 0;
      const isTac = ln === 4;
      if (id < 2) {
        const dir = id === 0 ? 1 : -1;
        o.a1 = lerp(isTac ? -1.42 : -1.24, -1.56, up) * hold - rec * 0.22 + -1.2 * back;
        o.wr = 0.04;
        o.az1 = lerp(0.22, -0.25 * dir, go) * hold + 0.22 * back;
        o.a0 = isTac ? -1.24 : lerp(-1.08, -0.55, up) * hold + -1.08 * back;
        o.az0 = isTac ? 0.24 : -0.24;
        o.tw = (isTac ? -0.34 : -0.22 * dir * up + 0.32 * dir * go) * hold;
        o.ln = (0.2 * go - 0.12 * rec) * hold;
      } else if (id === 2) {
        const wind = ss(p / 0.38);
        const smash = ss((p - 0.38) / 0.22);
        o.a1 = p < 0.38 ? lerp(-1.24, -2.85, wind) : lerp(lerp(-2.85, -0.78, smash), -1.24, back);
        o.wr = 0.08;
        o.a0 = p < 0.38 ? lerp(-1.08, -1.45, wind) : lerp(-0.65, -1.08, back);
        o.ln = (p < 0.38 ? -0.2 * wind : 0.5 * smash) * hold;
        o.y = Math.sin(Math.min(1, p / 0.58) * Math.PI) * (isTac ? 0.16 : 0.38);
      } else if (id === 3) {
        const thr = ss((p - 0.22) / 0.2);
        o.a1 = lerp(-1.24, -1.58, thr) * hold + -1.24 * back;
        o.wr = 0;
        o.a0 = lerp(-1.08, -0.3, thr) * hold;
        o.az0 = -0.35;
        o.az1 = 0.08;
        o.ln = (isTac ? 0.24 : 0.48) * thr * hold;
      } else {
        const ch = ss(p / 0.38);
        const fire = p > 0.4 ? Math.sin(Math.min(1, (p - 0.4) / 0.34) * Math.PI) : 0;
        o.a1 = lerp(-1.24, -1.56, ch) - fire * 0.18;
        o.a0 = lerp(-1.08, -1.56, ch) - fire * 0.18;
        o.wr = 0;
        o.az0 = -0.18;
        o.az1 = 0.18;
        o.ln = (0.14 * ch - 0.26 * fire) * hold;
        o.y = fire * 0.12;
      }
      o.lx = -0.36 * hold;
      o.rx = 0.36 * hold;
      return;
    }

    if (animGroup === 'wand') {
      const isTac = ln === 4;
      if (id < 2) {
        const dir = id === 0 ? 1 : -1;
        o.a1 = lerp(-1.08, -1.58, go) * hold + -1.08 * back;
        o.wr = lerp(1.48, 2.0, go) * hold + 1.48 * back;
        o.az1 = lerp(0.45 * dir, -0.42 * dir, go) * hold + 0.14 * back;
        o.a0 = isTac ? -1.05 : -1.24;
        o.az0 = isTac ? 0.32 : 0.24;
        o.tw = (isTac ? -0.32 : lerp(-0.24 * dir, 0.28 * dir, go)) * hold;
        o.ln = 0.18 * go * hold;
      } else if (id === 2) {
        o.a1 = p < 0.36 ? lerp(-1.08, -2.5, ss(p / 0.36)) : lerp(lerp(-2.5, -1.48, ss((p - 0.36) / 0.24)), -1.08, back);
        o.wr = lerp(1.4, 1.85, go) * hold + 1.5 * back;
        o.a0 = -1.25;
        o.y = Math.sin(Math.min(1, p / 0.55) * Math.PI) * (isTac ? 0.08 : 0.22);
      } else if (id === 3) {
        const thr = ss((p - 0.22) / 0.18);
        o.a1 = lerp(-1.08, -1.58, thr) * hold + -1.08 * back;
        o.wr = lerp(1.5, 1.68, thr) * hold + 1.5 * back;
        o.az1 = 0.06;
        o.ln = 0.28 * thr * hold;
      } else {
        const ch = ss(p / 0.36);
        const rel = ss((p - 0.36) / 0.28);
        o.a1 = lerp(-1.08, -2.55, ch) * (1 - rel * 0.35) * hold + -1.08 * back;
        o.wr = lerp(1.4, 1.85, rel);
        o.a0 = lerp(-0.8, -2.1, ch) * hold;
        o.ln = lerp(-0.22, 0.2, rel) * hold;
        o.y = Math.sin(Math.min(1, p / 0.68) * Math.PI) * (isTac ? 0.1 : 0.26);
      }
      o.lx = -0.34 * hold;
      o.rx = 0.34 * hold;
      return;
    }

    if (animGroup === 'hammer') {
      const isBody = ln === 1;
      if (id < 2) {
        const dir = id === 0 ? 1 : -1;
        const sweep = p < 0.34 ? -0.95 * dir * up : lerp(-0.95 * dir, 1.12 * dir, go) * hold;
        o.tw = (p < 0.34 ? -0.78 * dir * up : lerp(-0.78 * dir, 0.95 * dir, go)) * hold;
        o.a1 = lerp(-1.35, -1.52, go) * hold + -0.88 * back;
        o.az1 = lerp(0.24, sweep, 1 - back) + 0.24 * back;
        o.wr = lerp(1.95, 1.62, go) * hold + 1.48 * back;
        o.swy = dir * 1.05 * hold;
        o.swz = 0.35 * dir * hold;
        o.ln = (0.3 * go + 0.12) * hold;
        o.a0 = isBody ? -1.05 : -1.28;
        o.az0 = isBody ? -0.26 : 0.38;
        o.y = (isBody ? -0.08 : -0.04) * hold;
      } else if (id === 2) {
        const wind = ss(p / 0.42);
        const smash = ss((p - 0.42) / 0.2);
        o.a1 = p < 0.42 ? lerp(-0.88, -2.95, wind) : lerp(lerp(-2.95, -0.52, smash), -0.88, back);
        o.wr = p < 0.42 ? lerp(1.48, 1.12, wind) : lerp(lerp(1.12, 2.55, smash), 1.48, back);
        o.ln = (p < 0.42 ? -0.3 * wind : 0.56 * smash) * hold;
        o.y = Math.sin(Math.min(1, p / 0.58) * Math.PI) * (isBody ? 0.34 : 0.46);
        o.a0 = isBody ? o.a1 * 0.58 : o.a1 * 0.9;
        o.az0 = isBody ? -0.22 : 0.34;
        o.az1 = isBody ? 0.08 : -0.18;
      } else if (id === 3) {
        const thr = ss((p - 0.24) / 0.2);
        o.a1 = lerp(-0.88, -1.56, thr) * hold + -0.88 * back;
        o.wr = lerp(1.48, 1.65, thr) * hold + 1.48 * back;
        o.ln = (p < 0.24 ? -0.18 * ss(p / 0.24) : lerp(-0.18, 0.56, thr)) * hold;
        o.tw = lerp(-0.35, 0.32, thr) * hold;
        o.a0 = lerp(-0.78, isBody ? -0.35 : -1.15, thr);
        o.az0 = isBody ? -0.3 : 0.32;
        o.az1 = 0.1;
      } else {
        const rise = ss((p - 0.28) / 0.28);
        o.a1 = p < 0.28 ? lerp(-0.88, 0.35, up) : lerp(lerp(0.35, -2.85, rise), -0.88, back);
        o.wr = p < 0.28 ? lerp(1.48, 2.1, up) : lerp(lerp(2.1, 1.25, rise), 1.48, back);
        o.ln = (p < 0.28 ? 0.25 * up : lerp(0.25, -0.24, rise)) * hold;
        o.a0 = isBody ? -0.85 : o.a1 * 0.9;
        o.y = Math.sin(Math.min(1, p / 0.68) * Math.PI) * 0.32;
      }
      o.lx = -0.5 * hold;
      o.rx = 0.46 * hold;
      return;
    }

    if (animGroup === 'alchemy') {
      if (id < 2) {
        const dir = id === 0 ? 1 : -1;
        o.a1 = lerp(-0.64, -1.24, go) * hold + -0.64 * back;
        o.wr = lerp(0.42, id === 0 ? 1.52 : 1.08, go) * hold + 0.42 * back;
        o.az1 = lerp(0.38 * dir, -0.32 * dir, go) * hold + 0.14 * back;
        o.a0 = lerp(-0.78, -1.16, go) * hold + -0.78 * back;
        o.az0 = lerp(-0.22, 0.28, go) * hold;
        o.tw = lerp(-0.24 * dir, 0.3 * dir, go) * hold;
        o.ln = 0.14 * go * hold;
        o.y = Math.sin(p * Math.PI) * 0.05;
      } else if (id === 2) {
        o.a1 = p < 0.36 ? lerp(-0.64, -2.08, ss(p / 0.36)) : lerp(lerp(-2.08, -1.12, ss((p - 0.36) / 0.26)), -0.64, back);
        o.wr = p < 0.36 ? lerp(0.42, 0.18, ss(p / 0.36)) : lerp(lerp(0.18, 1.85, ss((p - 0.36) / 0.26)), 0.42, back);
        o.a0 = p < 0.36 ? lerp(-0.78, -1.45, ss(p / 0.36)) : lerp(-0.92, -0.78, back);
        o.az0 = lerp(-0.18, 0.34, up) * hold;
        o.az1 = -0.18 * hold;
        o.ln = (p < 0.36 ? -0.12 * up : 0.22 * ss((p - 0.36) / 0.26)) * hold;
        o.y = Math.sin(Math.min(1, p / 0.56) * Math.PI) * 0.12;
      } else if (id === 3) {
        const thr = ss((p - 0.24) / 0.22);
        o.a1 = lerp(-0.64, -0.94, thr) * hold + -0.64 * back;
        o.wr = lerp(0.42, 0.88, thr) * hold + 0.42 * back;
        o.a0 = lerp(-0.78, -1.68, thr) * hold + -0.78 * back;
        o.az0 = 0.32 * thr;
        o.az1 = 0.28 * thr;
        o.tw = 0.42 * thr * hold;
        o.ln = 0.18 * thr * hold;
      } else {
        const ch = ss(p / 0.38);
        const rel = ss((p - 0.38) / 0.28);
        o.a1 = lerp(-0.64, -2.38, ch) * (1 - rel * 0.35) * hold + -0.64 * back;
        o.a0 = lerp(-0.78, -2.28, ch) * (1 - rel * 0.35) * hold + -0.78 * back;
        o.wr = lerp(0.42, 1.05, rel);
        o.az0 = lerp(0.16, -0.52, rel) * hold;
        o.az1 = lerp(0.14, 0.58, rel) * hold;
        o.ln = lerp(-0.18, 0.14, rel) * hold;
        o.y = Math.sin(Math.min(1, p / 0.7) * Math.PI) * 0.22;
      }
      o.lx = -0.28 * hold;
      o.rx = 0.28 * hold;
      return;
    }

    if (animGroup === 'staff') {
      if (id < 2) {
        const dir = id === 0 ? 1 : -1;
        o.a1 = lerp(-0.92, -1.62, go) * hold + -0.92 * back;
        o.wr = lerp(0.95, 1.95, go) * hold + 0.78 * back;
        o.az1 = lerp(0.55 * dir, -0.55 * dir, go) * hold + 0.24 * back;
        o.a0 = lerp(-1.18, -1.42, go) * hold + -1.18 * back;
        o.az0 = lerp(-0.2, 0.35, go) * hold;
        o.tw = lerp(-0.32 * dir, 0.42 * dir, go) * hold;
        o.ln = 0.18 * go * hold;
        o.y = 0.03 + Math.sin(p * Math.PI) * 0.07;
      } else if (id === 2) {
        o.a1 = p < 0.38 ? lerp(-0.92, -2.55, ss(p / 0.38)) : lerp(lerp(-2.55, -1.25, ss((p - 0.38) / 0.24)), -0.92, back);
        o.wr = p < 0.38 ? lerp(0.8, 0.55, ss(p / 0.38)) : lerp(lerp(0.55, 2.05, ss((p - 0.38) / 0.24)), 0.78, back);
        o.a0 = p < 0.38 ? lerp(-1.18, -2.15, ss(p / 0.38)) : lerp(-1.18, -1.18, back);
        o.az0 = lerp(-0.15, 0.38, up) * hold;
        o.az1 = 0.16;
        o.ln = (p < 0.38 ? -0.22 * up : 0.28 * ss((p - 0.38) / 0.24)) * hold;
        o.y = 0.04 + Math.sin(Math.min(1, p / 0.55) * Math.PI) * 0.22;
      } else if (id === 3) {
        const thr = ss((p - 0.26) / 0.2);
        o.a1 = lerp(-1.05, -1.58, thr) * hold + -0.92 * back;
        o.wr = lerp(0.9, 1.72, thr) * hold + 0.78 * back;
        o.a0 = lerp(-1.18, -1.45, thr) * hold;
        o.az0 = 0.36 * thr;
        o.az1 = 0.1;
        o.tw = -0.22 * thr * hold;
        o.ln = 0.22 * thr * hold;
        o.y = 0.04;
      } else {
        const ch = ss(p / 0.38);
        const rel = ss((p - 0.38) / 0.28);
        o.a1 = lerp(-0.92, -2.65, ch) * (1 - rel * 0.45) * hold + -0.92 * back;
        o.a0 = lerp(-1.18, -2.55, ch) * (1 - rel * 0.42) * hold + -1.18 * back;
        o.wr = lerp(0.75, 1.25, rel);
        o.az0 = lerp(0.2, -0.45, rel) * hold;
        o.az1 = lerp(0.18, 0.55, rel) * hold;
        o.ln = lerp(-0.26, 0.18, rel) * hold;
        o.y = 0.05 + Math.sin(Math.min(1, p / 0.7) * Math.PI) * 0.3;
      }
      o.lx = -0.3 * hold;
      o.rx = 0.3 * hold;
      return;
    }

    if (animGroup === 'shield') {
      if (id < 2) {
        const dir = id === 0 ? 1 : -1;
        const sweep = p < 0.34 ? -0.75 * dir * up : lerp(-0.75 * dir, 0.92 * dir, go) * hold;
        o.tw = (p < 0.34 ? -0.58 * dir * up : lerp(-0.58 * dir, 0.78 * dir, go)) * hold + 0.18 * back;
        o.a1 = lerp(-1.28, -1.52, go) * hold + -1.28 * back;
        o.az1 = lerp(-0.26, sweep, 1 - back) + -0.26 * back;
        o.ay1 = 0.22;
        o.wr = lerp(1.38, 1.56, go) * hold + 1.38 * back;
        o.swy = (0.24 + dir * 0.42 * go) * hold + 0.24 * back;
        o.swz = 0.18 * dir * hold;
        o.ln = (0.3 * go + 0.12) * hold;
        o.a0 = lerp(-0.86, -1.18, go) * hold + -0.86 * back;
        o.az0 = -0.22;
        o.y = -0.07 * hold;
      } else if (id === 2) {
        const wind = ss(p / 0.38);
        const smash = ss((p - 0.38) / 0.22);
        o.a1 = p < 0.38 ? lerp(-1.28, -2.52, wind) : lerp(lerp(-2.52, -0.72, smash), -1.28, back);
        o.wr = p < 0.38 ? lerp(1.38, 1.05, wind) : lerp(lerp(1.05, 2.35, smash), 1.38, back);
        o.az1 = -0.24;
        o.swy = 0.18;
        o.ln = (p < 0.38 ? -0.22 * wind : 0.48 * smash) * hold;
        o.y = Math.sin(Math.min(1, p / 0.56) * Math.PI) * 0.26;
        o.a0 = lerp(-0.86, -1.35, wind) * hold;
        o.az0 = -0.18;
      } else if (id === 3) {
        const thr = ss((p - 0.22) / 0.2);
        o.a1 = lerp(-1.28, -1.52, thr) * hold + -1.28 * back;
        o.wr = lerp(1.38, 1.54, thr) * hold + 1.38 * back;
        o.az1 = -0.32 * hold - 0.26 * back;
        o.ay1 = 0.22;
        o.swy = 0.12;
        o.ln = (p < 0.22 ? -0.16 * ss(p / 0.22) : lerp(-0.16, 0.58, thr)) * hold;
        o.tw = lerp(-0.22, 0.24, thr) * hold;
        o.a0 = lerp(-0.86, -0.45, thr) * hold;
        o.az0 = -0.25;
        o.y = -0.08 * thr * hold;
      } else {
        const rise = ss((p - 0.3) / 0.28);
        o.a1 = p < 0.3 ? lerp(-1.1, -0.38, up) : lerp(lerp(-0.38, -2.42, rise), -1.28, back);
        o.wr = p < 0.3 ? lerp(1.4, 1.75, up) : lerp(lerp(1.75, 1.15, rise), 1.38, back);
        o.az1 = -0.26;
        o.swy = 0.18;
        o.ln = (p < 0.3 ? 0.28 * up : lerp(0.28, -0.2, rise)) * hold;
        o.tw = lerp(0.32, -0.22, rise) * hold;
        o.a0 = lerp(-0.7, -1.48, rise) * hold;
        o.az0 = -0.18;
        o.y = Math.sin(Math.min(1, p / 0.68) * Math.PI) * 0.22;
      }
      o.lx = -0.5 * hold;
      o.rx = 0.46 * hold;
      return;
    }

    // Sword: differentiate Novice (ln === -1) vs Swordmaster (ln === 0)
    if (ln < 0) {
      // Novice: grounded, stiff beginner cuts & pokes (no flying/spinning acrobatics)
      if (id < 2 || id === 4) {
        const dir = id === 1 ? -1 : 1;
        const sweep = p < 0.34 ? -0.65 * dir * up : lerp(-0.65 * dir, 0.72 * dir, go) * hold;
        o.tw = (p < 0.34 ? -0.42 * dir * up : lerp(-0.42 * dir, 0.52 * dir, go)) * hold;
        o.a1 = lerp(-1.1, -1.35, go) * hold + -0.86 * back;
        o.az1 = lerp(0.14, sweep, 1 - back) + 0.14 * back;
        o.wr = lerp(1.65, 1.5, go) * hold + 1.48 * back;
        o.swy = dir * 0.65 * hold;
        o.ln = 0.14 * go * hold;
        o.a0 = -0.82;
        o.az0 = 0.12;
        o.y = -0.02 * hold;
      } else if (id === 2) {
        // Basic rookie overhead chop with small hop
        const wind = ss(p / 0.38);
        const smash = ss((p - 0.38) / 0.24);
        o.a1 = p < 0.38 ? lerp(-0.86, -2.35, wind) : lerp(lerp(-2.35, -0.72, smash), -0.86, back);
        o.wr = p < 0.38 ? 1.25 : lerp(1.25, 2.2, smash) * hold + 1.48 * back;
        o.ln = (p < 0.38 ? -0.14 * wind : 0.32 * smash) * hold;
        o.y = Math.sin(Math.min(1, p / 0.56) * Math.PI) * 0.16;
        o.a0 = o.a1 * 0.75;
      } else if (id === 3) {
        // Straight rookie poke
        const thr = ss((p - 0.26) / 0.2);
        o.a1 = lerp(-0.92, -1.48, thr) * hold + -0.86 * back;
        o.wr = lerp(1.55, 2.75, thr) * hold + 1.48 * back;
        o.ln = 0.28 * thr * hold;
        o.a0 = -0.78;
      } else {
        // Upward rookie cut
        const rise = ss((p - 0.3) / 0.26);
        o.a1 = p < 0.3 ? lerp(-0.86, 0.22, up) : lerp(lerp(0.22, -2.18, rise), -0.86, back);
        o.wr = lerp(1.48, 1.85, rise) * hold + 1.48 * back;
        o.ln = (0.18 * up - 0.14 * rise) * hold;
        o.y = Math.sin(Math.min(1, p / 0.6) * Math.PI) * 0.12;
      }
      o.lx = -0.34 * hold;
      o.rx = 0.32 * hold;
      return;
    }

    // สายกระบี่ (ln === 0) fast, sweeping, left sword-seal extended + per-weapon nuance
    const isKatana = weaponStyle === 'katana_crimson' || weaponStyle === 'dagger_shadow';
    const isGreatsword =
      weaponStyle === 'greatsword_dragon' ||
      weaponStyle === 'greatsword_colossus' ||
      weaponStyle === 'greatsword_abyss';
    const isTwinLotus = weaponStyle === 'sword_lotus_twin';
    const isHalberd = weaponStyle === 'halberd_sky' || weaponStyle === 'spear_azure';
    if (id < 2) {
      const dir = id === 0 ? 1 : -1;
      const sweep = p < 0.34 ? -0.98 * dir * up : lerp(-0.98 * dir, 1.12 * dir, go) * hold;
      o.tw = (p < 0.34 ? -0.82 * dir * up : lerp(-0.82 * dir, 0.98 * dir, go)) * hold;
      o.a1 = lerp(-1.42, -1.48, go) * hold + -1.04 * back;
      o.az1 = lerp(0.2, sweep * (isGreatsword ? 1.18 : 1), 1 - back) + 0.2 * back;
      o.wr = lerp(isKatana ? 2.45 : 2.2, isKatana ? 2.02 : 1.78, go) * hold + 1.72 * back;
      o.swy = dir * (isGreatsword ? 1.32 : 1.18) * hold;
      o.swz = 0.34 * dir * hold;
      o.ln = (0.26 * go + (isKatana ? 0.24 : 0.16)) * hold;
      o.a0 = isGreatsword ? o.a1 * 0.72 : isTwinLotus ? lerp(-0.5, -1.35, go) * hold : -0.32;
      o.az0 = isTwinLotus ? -0.68 * dir * go : -0.48;
      o.y = (isKatana ? -0.11 : -0.06) * hold;
    } else if (id === 2) {
      const wind = ss(p / 0.4);
      const smash = ss((p - 0.4) / 0.22);
      o.a1 = p < 0.4 ? lerp(-1.04, -2.9, wind) : lerp(lerp(-2.9, -0.56, smash), -1.04, back);
      o.wr = p < 0.4 ? lerp(1.72, 1.15, wind) : lerp(lerp(1.15, 2.78, smash), 1.72, back);
      o.ln = (p < 0.4 ? -0.28 * wind : 0.5 * smash) * hold;
      o.y = Math.sin(Math.min(1, p / 0.56) * Math.PI) * (isGreatsword ? 0.56 : 0.48);
      o.a0 = o.a1 * (isGreatsword ? 0.88 : 0.72);
      o.az0 = -0.24;
      o.az1 = 0.06;
    } else if (id === 3) {
      const thr = ss((p - 0.24) / 0.18);
      o.a1 = lerp(-1.15, -1.56, thr) * hold + -1.04 * back;
      o.wr = lerp(1.85, isHalberd ? 2.65 : 3.05, thr) * hold + 1.72 * back;
      o.ln = (p < 0.24 ? -0.18 * ss(p / 0.24) : lerp(-0.18, isHalberd ? 0.66 : 0.58, thr)) * hold;
      o.tw = lerp(-0.46, 0.38, thr) * hold;
      o.a0 = isHalberd ? lerp(-0.85, -1.35, thr) : lerp(-0.32, 0.55, thr);
      o.az0 = isHalberd ? 0.24 : -0.52;
      o.az1 = -0.12 * thr * hold;
      o.y = (isKatana ? -0.14 : -0.09) * thr * hold;
    } else if (id === 4) {
      const sp = ss(p / 0.88);
      const peak = Math.sin(sp * Math.PI);
      o.tw = sp * Math.PI * 2;
      o.a1 = lerp(-1.05, -1.52, peak);
      o.az1 = lerp(0.2, 0.92, peak);
      o.wr = lerp(1.72, 2.42, peak);
      o.swy = 1.2 * peak;
      o.swz = 0.28 * peak;
      o.ln = 0.2 * peak;
      o.a0 = -1.05;
      o.az0 = -0.55 * peak;
      o.y = peak * 0.32;
      o.lx = -0.44 * peak;
      o.rx = 0.44 * peak;
      return;
    } else {
      const rise = ss((p - 0.32) / 0.28);
      o.a1 = p < 0.32 ? lerp(-1.04, 0.48, up) : lerp(lerp(0.48, -2.8, rise), -1.04, back);
      o.wr = p < 0.32 ? lerp(1.72, 2.38, up) : lerp(lerp(2.38, 1.32, rise), 1.72, back);
      o.ln = (p < 0.32 ? 0.3 * up : lerp(0.3, -0.28, rise)) * hold;
      o.tw = lerp(0.48, -0.38, rise) * hold;
      o.a0 = isTwinLotus ? lerp(-0.38, -1.45, rise) : -0.38;
      o.az0 = -0.42;
      o.az1 = 0.12;
      o.y = Math.sin(Math.min(1, p / 0.68) * Math.PI) * 0.3;
    }
    o.lx = -0.52 * hold;
    o.rx = 0.46 * hold;
  }

  private resolveWeaponFxPoints(
    d: DiscipleData,
    a: AvatarRig,
    px: number,
    py: number,
    pz: number,
    tx: number,
    ty: number,
    tz: number,
    yaw: number
  ) {
    const pts = this._wPts;
    const ep = getWeaponEmitPoints(a.wStyle ?? d.eq?.weapon?.style, d.ln);
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    const rx = Math.cos(yaw);
    const rz = -Math.sin(yaw);

    if (a.grp.visible && a.sw) {
      a.grp.position.set(px, py, pz);
      a.grp.updateMatrixWorld(true);
      a.sw.localToWorld(pts.guard.set(ep.guard[0], ep.guard[1], ep.guard[2]));
      a.sw.localToWorld(pts.mid.set(ep.mid[0], ep.mid[1], ep.mid[2]));
      a.sw.localToWorld(pts.tip.set(ep.tip[0], ep.tip[1], ep.tip[2]));
      a.sw.localToWorld(pts.cast.set(ep.cast[0], ep.cast[1], ep.cast[2]));

      if (ep.alt) {
        a.sw.localToWorld(pts.alt.set(ep.alt[0], ep.alt[1], ep.alt[2]));
        pts.hasAlt = true;
      } else {
        pts.alt.copy(pts.cast);
        pts.hasAlt = false;
      }

      if (ep.altL) {
        a.sw.localToWorld(pts.altL.set(ep.altL[0], ep.altL[1], ep.altL[2]));
        pts.hasAltL = true;
      } else {
        pts.altL.copy(pts.cast);
        pts.hasAltL = false;
      }

      pts.slash.set(lerp(px, pts.guard.x, 0.45), pts.mid.y, lerp(pz, pts.guard.z, 0.45));

      const leftHandMount = a.forearm?.[0] || a.arm[0];
      if (leftHandMount) {
        leftHandMount.localToWorld(pts.leftHand.set(0, a.forearm?.[0] ? -0.215 : -0.345, 0.02));
        pts.hasLeftHand = true;
      } else {
        pts.leftHand.set(px - rx * 0.12 + fx * 0.16, py + 0.31, pz - rz * 0.12 + fz * 0.16);
        pts.hasLeftHand = false;
      }

      if (a.body) {
        a.body.localToWorld(pts.chest.set(0, 0.82, 0.18));
        pts.hasChest = true;
      } else {
        pts.chest.set(px + fx * 0.08, py + 0.3, pz + fz * 0.08);
        pts.hasChest = false;
      }
    } else {
      pts.guard.set(px + fx * 0.15, py + 0.3, pz + fz * 0.15);
      pts.mid.set(px + fx * 0.24, py + 0.33, pz + fz * 0.24);
      pts.tip.set(px + fx * 0.36, py + 0.35, pz + fz * 0.36);
      pts.cast.set(px + fx * 0.28, py + 0.35, pz + fz * 0.28);
      pts.alt.set(px + fx * 0.26 + rx * 0.08, py + 0.35, pz + fz * 0.26 + rz * 0.08);
      pts.altL.set(px + fx * 0.26 - rx * 0.08, py + 0.35, pz + fz * 0.26 - rz * 0.08);
      pts.slash.set(px + fx * 0.08, py + 0.33, pz + fz * 0.08);
      pts.leftHand.set(px - rx * 0.12 + fx * 0.16, py + 0.31, pz - rz * 0.12 + fz * 0.16);
      pts.chest.set(px + fx * 0.08, py + 0.3, pz + fz * 0.08);
      pts.hasAlt = false;
      pts.hasAltL = false;
      pts.hasLeftHand = false;
      pts.hasChest = false;
    }

    if (a.tur && a.tur.visible) {
      const turOffX = a.tur.userData?.isTower ? 0.65 : 0.9;
      const turOffZ = a.tur.userData?.isTower ? 0.52 : 0.7;
      const turYaw = Math.atan2(tx - (px - turOffX), tz - (pz + turOffZ));
      const kick = (a.turRecoil || 0) * (a.tur.userData?.isTower ? 0.12 : 0.14);
      a.tur.position.set(px - turOffX - Math.sin(turYaw) * kick, ty, pz + turOffZ - Math.cos(turYaw) * kick);
      a.tur.rotation.y = turYaw;
      a.tur.updateMatrixWorld(true);
      a.tur.localToWorld(pts.turret.set(0, 0.3, 0.56));
      pts.hasTurret = true;
    } else {
      pts.hasTurret = false;
    }

    return pts;
  }

  private emitLineageSkillFx(
    ln: number,
    slot: SkillSlotKey,
    px: number,
    py: number,
    pz: number,
    tx: number,
    ty: number,
    tz: number,
    yaw: number,
    col: number,
    isRaid: boolean,
    a?: AvatarRig
  ): void {
    const sc = isRaid ? 0.92 : 0.74;
    const hitY = ty + (isRaid ? 0.58 : 0.44);
    const pts = this._wPts;
    if (slot === 'ult') {
      const ux = ln === 3 ? px : ln === 1 ? lerp(px, tx, 0.42) : ln === 8 ? lerp(px, tx, 0.36) : tx;
      const uy = ln === 3 || ln === 8 ? py : ty;
      const uz = ln === 3 ? pz : ln === 1 ? lerp(pz, tz, 0.42) : ln === 8 ? lerp(pz, tz, 0.36) : tz;
      const ultCol = col || (ln >= 0 && LN[ln] ? LN[ln].c : 0xffe07a);
      this.world.fx.summonedWeaponUlt(ln, ux, uy, uz, yaw, ultCol, isRaid ? 1.05 : 0.85);
    }
    if (ln === 0) {
      // สายกระบี่: razor-sharp crescent flashes, X-slashes, cyclone, sky blade beam
      const c = col || 0xff5a4a;
      if (slot === 's1') {
        this.world.fx.thrust(pts.guard.x, pts.guard.y, pts.guard.z, yaw, 0xffe490, 1.2 * sc, 0.068);
        this.world.fx.thrust(pts.guard.x, pts.guard.y + 0.03, pts.guard.z, yaw - 0.08, c, 1.0 * sc, 0.052);
        this.world.fx.hitImpact(tx, hitY, tz, 0xffe490, isRaid ? 0.92 : 0.76, yaw);
      } else if (slot === 's2') {
        this.world.fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, c, -0.56, 0.95 * sc, 2.5);
        this.world.fx.slash(pts.slash.x, pts.mid.y + 0.03, pts.slash.z, yaw, 0xb8f4ff, 0.56, 0.88 * sc, 2.5);
        this.world.fx.wave(tx, tz, c, 1.08 * sc, ty + 0.08);
        this.world.fx.hitImpact(tx, hitY, tz, c, isRaid ? 0.95 : 0.78, yaw);
      } else if (slot === 's3') {
        this.world.fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, c, 0.06, 1.06 * sc, Math.PI * 2);
        this.world.fx.slash(pts.slash.x, Math.max(pts.mid.y + 0.1, pts.tip.y), pts.slash.z, yaw + 0.8, 0xffe088, -0.16, 0.9 * sc, Math.PI * 2);
        this.world.fx.wave(tx, tz, c, 1.38 * sc, ty + 0.09);
        this.world.fx.hitImpact(tx, hitY, tz, c, isRaid ? 1.0 : 0.84, yaw);
      } else {
        this.world.fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, 0xffe07a, Math.PI * 0.48, 0.98 * sc, 2.4);
        this.world.fx.beam(tx, ty, tz, 0xffe07a, 0.18 * sc, 3.2, 0.22);
        this.world.fx.wave(tx, tz, c, 1.72 * sc, ty + 0.1);
        this.world.fx.hitImpact(tx, hitY + 0.08, tz, 0xff8866, 1.15, yaw);
      }
      return;
    }

    if (ln === 1) {
      // สายกายา: weighty fortress bastion shockwaves & emerald-gold earthshocks
      const c = col || 0x54e888;
      if (slot === 's1') {
        this.world.fx.thrust(pts.guard.x, pts.guard.y, pts.guard.z, yaw, 0xffd966, 1.05 * sc, 0.085);
        this.world.fx.wave(tx, tz, c, 1.04 * sc, ty + 0.08);
        this.world.fx.hitImpact(tx, hitY, tz, c, isRaid ? 0.88 : 0.74, yaw);
      } else if (slot === 's2') {
        this.world.fx.wave(px, pz, 0xffd23a, 1.06 * sc, py + 0.08);
        this.world.fx.wave(tx, tz, c, 1.35 * sc, ty + 0.08);
        this.world.fx.hitImpact(tx, hitY, tz, 0xffd23a, isRaid ? 0.94 : 0.8, yaw);
      } else if (slot === 's3') {
        this.world.fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, 0xffe07d, 0.06, 1.02 * sc, 3.3);
        this.world.fx.wave(tx, tz, 0xffe07d, 1.45 * sc, ty + 0.09);
        this.world.fx.hitImpact(tx, hitY, tz, 0xffe07d, isRaid ? 0.98 : 0.84, yaw);
      } else {
        this.world.fx.beam(px, py, pz, 0x54e888, 0.18 * sc, 2.8, 0.22);
        this.world.fx.wave(px, pz, 0xffd23a, 1.55 * sc, py + 0.09);
        this.world.fx.wave(tx, tz, 0xffd23a, 1.78 * sc, ty + 0.11);
        this.world.fx.hitImpact(tx, hitY + 0.08, tz, 0xffd23a, 1.14, yaw);
      }
      return;
    }

    if (ln === 2) {
      // สายธาตุ: crisp dual flame darts, lightning conduit, elemental ring, solar pillar
      if (slot === 's1') {
        this.world.fx.flash(pts.cast.x, pts.cast.y, pts.cast.z, 0xff9438, 0.28 * sc, 0.09);
        this.world.fx.bolt(pts.cast.x, pts.cast.y, pts.cast.z, tx, hitY, tz, 0xff6b2e, 0.072, 17, true);
        this.world.fx.bolt(pts.leftHand.x, pts.leftHand.y, pts.leftHand.z, tx, hitY, tz, 0xffbd38, 0.068, 17, false);
      } else if (slot === 's2') {
        this.world.fx.flash(pts.cast.x, pts.cast.y, pts.cast.z, 0x58e8ff, 0.34 * sc, 0.1);
        this.world.fx.beam(tx, ty, tz, 0x58e8ff, 0.16 * sc, 3.2, 0.2);
        this.world.fx.wave(tx, tz, 0x58e8ff, 1.38 * sc, ty + 0.09);
        this.world.fx.hitImpact(tx, hitY, tz, 0x58e8ff, isRaid ? 0.96 : 0.82, yaw);
      } else if (slot === 's3') {
        this.world.fx.flash(pts.cast.x, pts.cast.y, pts.cast.z, 0x9c6cff, 0.34 * sc, 0.1);
        this.world.fx.wave(tx, tz, 0xff6b2e, 1.54 * sc, ty + 0.08);
        this.world.fx.wave(px, pz, 0x9c6cff, 1.02 * sc, py + 0.09);
        this.world.fx.hitImpact(tx, hitY, tz, 0x9c6cff, isRaid ? 0.98 : 0.84, yaw);
      } else {
        this.world.fx.flash(pts.cast.x, pts.cast.y, pts.cast.z, 0xffcf48, 0.42 * sc, 0.12);
        this.world.fx.beam(tx, ty, tz, 0xff7a28, 0.22 * sc, 3.4, 0.24);
        this.world.fx.wave(tx, tz, 0xffcf48, 1.84 * sc, ty + 0.1);
        this.world.fx.hitImpact(tx, hitY + 0.08, tz, 0xff9a3c, 1.16, yaw);
      }
      return;
    }

    if (ln === 3) {
      // สายโอสถ: soothing jade-pink lotus rings & restorative sanctuary beam
      if (slot === 's1') {
        this.world.fx.wave(px, pz, 0x62f4a8, 1.14 * sc, py + 0.08);
        this.world.fx.burst(pts.cast.x, pts.cast.y, pts.cast.z, 0xff94d2, isRaid ? 4 : 3, 0.72, 0.042);
      } else if (slot === 's2') {
        this.world.fx.wave(px, pz, 0xff94d2, 1.36 * sc, py + 0.09);
        this.world.fx.wave(tx, tz, 0x68ffb8, 1.12 * sc, ty + 0.09);
        this.world.fx.hitImpact(tx, hitY, tz, 0x68ffb8, isRaid ? 0.82 : 0.68, yaw);
      } else if (slot === 's3') {
        this.world.fx.flash(pts.cast.x, pts.cast.y, pts.cast.z, 0xffe478, 0.34 * sc, 0.11);
        this.world.fx.beam(tx, ty, tz, 0xffe478, 0.15 * sc, 2.9, 0.22);
        this.world.fx.wave(px, pz, 0xffe478, 1.24 * sc, py + 0.09);
        this.world.fx.hitImpact(tx, hitY, tz, 0xffe478, isRaid ? 0.9 : 0.76, yaw);
      } else {
        this.world.fx.beam(px, py, pz, 0x7effbe, 0.18 * sc, 3.0, 0.24);
        this.world.fx.wave(px, pz, 0xff94d2, 1.66 * sc, py + 0.09);
        this.world.fx.wave(tx, tz, 0x7effbe, 1.48 * sc, ty + 0.1);
        this.world.fx.hitImpact(tx, hitY + 0.05, tz, 0xffe488, 1.02, yaw);
      }
      return;
    }

    if (ln === 4) {
      // สายค่ายกล: twin darts, 5-arrow sky fan, Bagua array, rail thunder beam
      const sx = pts.cast.x;
      const sy = pts.cast.y;
      const sz = pts.cast.z;
      const dDist = Math.max(0.9, Math.hypot(tx - sx, tz - sz));
      if (slot === 's1') {
        const s2Pos = pts.hasAltL ? pts.altL : pts.leftHand;
        this.world.fx.bolt(sx, sy, sz, tx, hitY, tz, 0xffcf48, 0.072, 19.5, true);
        this.world.fx.bolt(s2Pos.x, s2Pos.y, s2Pos.z, tx, hitY - 0.05, tz, 0x6ceeff, 0.064, 19.5, false);
      } else if (slot === 's2') {
        for (const off of [-0.26, -0.13, 0, 0.13, 0.26]) {
          const ang = yaw + off;
          this.world.fx.bolt(sx, sy, sz, sx + Math.sin(ang) * dDist, hitY, sz + Math.cos(ang) * dDist, off === 0 ? 0xffe066 : 0xf0a030, 0.06, 18.5, off === 0);
        }
        this.world.fx.wave(tx, tz, 0xffcf48, 1.24 * sc, ty + 0.09);
      } else if (slot === 's3') {
        this.world.fx.flash(sx, sy, sz, 0xffcf48, 0.34 * sc, 0.1);
        this.world.fx.wave(tx, tz, 0xffcf48, 1.6 * sc, ty + 0.08);
        this.world.fx.wave(px, pz, 0xffa830, 1.12 * sc, py + 0.08);
        this.world.fx.hitImpact(tx, hitY, tz, 0x6ceeff, isRaid ? 0.94 : 0.8, yaw);
      } else {
        this.world.fx.flash(sx, sy, sz, 0x70f4ff, 0.38 * sc, 0.11);
        this.world.fx.bolt(sx, sy, sz, tx, hitY, tz, 0x70f4ff, 0.095, 22, false);
        this.world.fx.beam(tx, ty, tz, 0x70f4ff, 0.2 * sc, 3.2, 0.22);
        this.world.fx.wave(tx, tz, 0xffcf48, 1.8 * sc, ty + 0.1);
        this.world.fx.hitImpact(tx, hitY + 0.06, tz, 0x70f4ff, 1.15, yaw);
      }
      if (pts.hasTurret && a) {
        this.world.fx.bolt(pts.turret.x, pts.turret.y, pts.turret.z, tx, hitY - 0.04, tz, 0xf0a030, 0.06, 18.5, false);
        a.turRecoil = 1;
      }
      return;
    }

    if (ln === 5) {
      // สายช่าง: steam cannon salvo, clockwork pulse, rotary turret fan, grand bombard
      const c = col || 0xd88838;
      const sx = pts.cast.x;
      const sy = pts.cast.y;
      const sz = pts.cast.z;
      const dDist = Math.max(0.9, Math.hypot(tx - sx, tz - sz));
      if (slot === 's1') {
        this.world.fx.bolt(sx, sy, sz, tx, hitY, tz, c, 0.078, 17.5, true);
        this.world.fx.wave(tx, tz, c, 1.02 * sc, ty + 0.08);
      } else if (slot === 's2') {
        const s2Pos = pts.hasAltL ? pts.altL : pts.leftHand;
        this.world.fx.bolt(sx, sy, sz, tx, hitY, tz, 0x58e2c4, 0.072, 17.5, true);
        this.world.fx.bolt(s2Pos.x, s2Pos.y, s2Pos.z, tx, hitY, tz, 0xffb444, 0.072, 17.5, false);
        this.world.fx.wave(tx, tz, 0x58e2c4, 1.28 * sc, ty + 0.09);
      } else if (slot === 's3') {
        const pL = pts.hasAltL ? pts.altL : pts.cast;
        const pR = pts.hasAlt ? pts.alt : pts.cast;
        const fanPts = [
          { o: pL, ang: yaw - 0.2, col: 0xd88838, hit: false },
          { o: pts.cast, ang: yaw, col: 0xffcf48, hit: true },
          { o: pR, ang: yaw + 0.2, col: 0xd88838, hit: false },
        ];
        for (const fPt of fanPts) {
          this.world.fx.bolt(
            fPt.o.x,
            fPt.o.y,
            fPt.o.z,
            fPt.o.x + Math.sin(fPt.ang) * dDist,
            hitY,
            fPt.o.z + Math.cos(fPt.ang) * dDist,
            fPt.col,
            0.064,
            18.5,
            fPt.hit
          );
        }
        this.world.fx.wave(tx, tz, c, 1.38 * sc, ty + 0.09);
      } else {
        this.world.fx.flash(sx, sy, sz, 0xffb444, 0.4 * sc, 0.11);
        this.world.fx.bolt(sx, sy, sz, tx, hitY, tz, 0xff6830, 0.098, 18.5, false);
        this.world.fx.beam(tx, ty, tz, 0xff9a38, 0.2 * sc, 3.2, 0.22);
        this.world.fx.wave(tx, tz, 0xff6830, 1.8 * sc, ty + 0.1);
        this.world.fx.hitImpact(tx, hitY + 0.06, tz, 0xffb444, 1.15, yaw);
      }
      return;
    }

    if (ln === 6) {
      // สายดาบยักษ์: heavy crimson-gold earth-shattering cleaves
      const c = col || 0xd44030;
      if (slot === 's1') {
        this.world.fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, c, -0.38, 1.02 * sc, 2.5);
        this.world.fx.wave(tx, tz, c, 1.18 * sc, ty + 0.08);
      } else if (slot === 's2') {
        this.world.fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, 0xffb848, 0.42, 1.1 * sc, 2.8);
        this.world.fx.wave(tx, tz, 0xffb848, 1.44 * sc, ty + 0.09);
      } else if (slot === 's3') {
        this.world.fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, c, 0.06, 1.16 * sc, Math.PI * 2);
        this.world.fx.wave(tx, tz, 0xff9a38, 1.6 * sc, ty + 0.09);
      } else {
        this.world.fx.beam(tx, ty, tz, 0xff7038, 0.22 * sc, 3.3, 0.24);
        this.world.fx.wave(tx, tz, c, 1.88 * sc, ty + 0.1);
        this.world.fx.hitImpact(tx, hitY + 0.08, tz, 0xffb848, 1.18, yaw);
        return;
      }
      this.world.fx.hitImpact(tx, hitY, tz, c, isRaid ? 0.96 : 0.82, yaw);
      return;
    }

    if (ln === 7) {
      // สายทวน: azure-silver dragon lance thrusts & shock spirals
      const c = col || 0x40b8e8;
      if (slot === 's1' || slot === 's2') {
        this.world.fx.thrust(pts.guard.x, pts.guard.y, pts.guard.z, yaw, c, 1.32 * sc, 0.072);
        this.world.fx.wave(tx, tz, 0xa8e8ff, 1.16 * sc, ty + 0.08);
      } else if (slot === 's3') {
        this.world.fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, c, 0.05, 1.1 * sc, Math.PI * 2);
        this.world.fx.wave(tx, tz, c, 1.5 * sc, ty + 0.09);
      } else {
        this.world.fx.thrust(pts.guard.x, pts.guard.y, pts.guard.z, yaw, 0xe8f8ff, 1.45 * sc, 0.092);
        this.world.fx.beam(tx, ty, tz, c, 0.2 * sc, 3.2, 0.22);
        this.world.fx.wave(tx, tz, 0x8ef2ff, 1.8 * sc, ty + 0.1);
      }
      this.world.fx.hitImpact(tx, hitY, tz, c, isRaid ? 0.98 : 0.84, yaw);
      return;
    }

    if (ln === 8) {
      // สายปืนกล: arcane rapid-fire salvos & rail cannon blast
      const c = col || 0x4ad0ff;
      const sx = pts.cast.x;
      const sy = pts.cast.y;
      const sz = pts.cast.z;
      const dDist = Math.max(0.9, Math.hypot(tx - sx, tz - sz));
      if (slot === 's1' || slot === 's2') {
        this.world.fx.bolt(sx, sy, sz, tx, hitY, tz, c, 0.068, 21, true);
        this.world.fx.bolt(pts.leftHand.x, pts.leftHand.y, pts.leftHand.z, tx, hitY - 0.03, tz, 0xffe066, 0.058, 20, false);
        this.world.fx.wave(tx, tz, c, 1.12 * sc, ty + 0.08);
      } else if (slot === 's3') {
        for (const off of [-0.18, 0, 0.18]) {
          const ang = yaw + off;
          this.world.fx.bolt(sx, sy, sz, sx + Math.sin(ang) * dDist, hitY, sz + Math.cos(ang) * dDist, off === 0 ? 0xffe066 : c, 0.064, 21, off === 0);
        }
        this.world.fx.wave(tx, tz, c, 1.42 * sc, ty + 0.09);
      } else {
        this.world.fx.flash(sx, sy, sz, 0x7cf0ff, 0.4 * sc, 0.11);
        this.world.fx.bolt(sx, sy, sz, tx, hitY, tz, 0x7cf0ff, 0.1, 23, false);
        this.world.fx.beam(tx, ty, tz, c, 0.2 * sc, 3.3, 0.22);
        this.world.fx.wave(tx, tz, 0xffe066, 1.78 * sc, ty + 0.1);
        this.world.fx.hitImpact(tx, hitY + 0.06, tz, 0x7cf0ff, 1.15, yaw);
      }
      return;
    }

    if (ln === 9) {
      // สายนักพรต: golden Bagua talismans & celestial sanctuary rings
      const c = col || 0xd8a8ff;
      if (slot === 's1') {
        this.world.fx.bolt(pts.cast.x, pts.cast.y, pts.cast.z, tx, hitY, tz, 0xffe07d, 0.07, 18, true);
        this.world.fx.wave(px, pz, c, 1.12 * sc, py + 0.08);
      } else if (slot === 's2') {
        this.world.fx.wave(px, pz, 0xffe07d, 1.42 * sc, py + 0.09);
        this.world.fx.wave(tx, tz, c, 1.28 * sc, ty + 0.09);
        this.world.fx.hitImpact(tx, hitY, tz, c, isRaid ? 0.88 : 0.74, yaw);
      } else if (slot === 's3') {
        this.world.fx.beam(tx, ty, tz, 0xffe07d, 0.17 * sc, 3.0, 0.22);
        this.world.fx.wave(tx, tz, c, 1.56 * sc, ty + 0.09);
        this.world.fx.hitImpact(tx, hitY, tz, 0xffe07d, isRaid ? 0.96 : 0.82, yaw);
      } else {
        this.world.fx.beam(px, py, pz, 0xffe07d, 0.18 * sc, 3.0, 0.24);
        this.world.fx.beam(tx, ty, tz, c, 0.2 * sc, 3.3, 0.24);
        this.world.fx.wave(px, pz, 0xffe07d, 1.65 * sc, py + 0.09);
        this.world.fx.wave(tx, tz, c, 1.75 * sc, ty + 0.1);
        this.world.fx.hitImpact(tx, hitY + 0.06, tz, 0xffe07d, 1.12, yaw);
      }
      return;
    }

    if (ln === 10) {
      // สายหมัดปราณ: amber shockwave punches & chi palms
      const c = col || 0xff9838;
      if (slot === 's1' || slot === 's2') {
        this.world.fx.thrust(pts.cast.x, pts.cast.y, pts.cast.z, yaw, c, 1.1 * sc, 0.075);
        this.world.fx.thrust(pts.leftHand.x, pts.leftHand.y, pts.leftHand.z, yaw, 0xffe07d, 1.0 * sc, 0.068);
        this.world.fx.wave(tx, tz, c, 1.24 * sc, ty + 0.08);
      } else if (slot === 's3') {
        this.world.fx.wave(px, pz, 0xffe07d, 1.28 * sc, py + 0.08);
        this.world.fx.wave(tx, tz, c, 1.54 * sc, ty + 0.09);
      } else {
        this.world.fx.beam(tx, ty, tz, c, 0.2 * sc, 3.2, 0.22);
        this.world.fx.wave(tx, tz, 0xffe07d, 1.82 * sc, ty + 0.1);
      }
      this.world.fx.hitImpact(tx, hitY, tz, c, isRaid ? 0.98 : 0.84, yaw);
      return;
    }

    if (ln === 11) {
      // สายเงา: violet phantom slashes & shadow lotus burst
      const c = col || 0xb058ff;
      if (slot === 's1') {
        this.world.fx.thrust(pts.guard.x, pts.guard.y, pts.guard.z, yaw, c, 1.24 * sc, 0.062);
        this.world.fx.hitImpact(tx, hitY, tz, c, isRaid ? 0.92 : 0.78, yaw);
      } else if (slot === 's2') {
        this.world.fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, c, -0.58, 0.96 * sc, 2.5);
        this.world.fx.slash(pts.slash.x, pts.mid.y + 0.03, pts.slash.z, yaw, 0xff5ca8, 0.58, 0.9 * sc, 2.5);
        this.world.fx.hitImpact(tx, hitY, tz, 0xff5ca8, isRaid ? 0.96 : 0.82, yaw);
      } else if (slot === 's3') {
        this.world.fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, c, 0.08, 1.08 * sc, Math.PI * 2);
        this.world.fx.wave(tx, tz, c, 1.45 * sc, ty + 0.09);
        this.world.fx.hitImpact(tx, hitY, tz, c, isRaid ? 1.02 : 0.86, yaw);
      } else {
        this.world.fx.beam(tx, ty, tz, c, 0.18 * sc, 3.2, 0.22);
        this.world.fx.wave(tx, tz, 0xff5ca8, 1.76 * sc, ty + 0.1);
        this.world.fx.hitImpact(tx, hitY + 0.08, tz, c, 1.18, yaw);
      }
    }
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
    isRaid: boolean
  ): void {
    const ln = d.ln;
    const wProf = getWeaponCombatProfile(d);
    const wStyle = a.wStyle ?? wProf.style;
    const customCol = a.wFxColor ?? getWeaponFxColor(d);
    const scaleR = isRaid ? 0.94 : 0.78;
    const hitY = ty + (isRaid ? 0.62 : 0.44);
    const hitPow = isRaid ? 0.84 : 0.68;
    const fxStyle =
      wStyle === 'cannon_repeater'
        ? 'bow'
        : wStyle === 'greatsword_colossus' ||
          wStyle === 'greatsword_abyss' ||
          wStyle === 'dagger_shadow' ||
          wStyle === 'claw_tiger'
        ? 'sword'
        : wStyle === 'spear_azure'
        ? 'trident_abyss'
        : wStyle === 'whisk_daoist'
        ? 'wand_arcane'
        : wProf.fxStyle;
    const pts = this.resolveWeaponFxPoints(d, a, px, py, pz, tx, ty, tz, yaw);

    if (fxStyle === 'repulsor_iron' || fxStyle === 'repulsor_nano') {
      const isNano = fxStyle === 'repulsor_nano';
      const repCol = customCol ?? (isNano ? 0xff6a3d : 0xffc848);
      const isChestBeam = moveId === 5;
      const isLeftHandShot = moveId === 1;
      const orig = isChestBeam ? pts.chest : isLeftHandShot ? pts.leftHand : pts.cast;
      this.world.fx.flash(orig.x, orig.y, orig.z, repCol, 0.24 * scaleR, 0.08);
      this.world.fx.bolt(
        orig.x,
        orig.y,
        orig.z,
        tx,
        hitY,
        tz,
        repCol,
        sk?.slot === 'ult' || isChestBeam ? 0.088 : 0.066,
        isNano ? 19.5 : 18,
        true
      );
      if (isNano || moveId === 1 || moveId === 4) {
        const altOrig = isLeftHandShot ? pts.cast : pts.leftHand;
        this.world.fx.bolt(altOrig.x, altOrig.y, altOrig.z, tx, hitY - 0.03, tz, isNano ? 0xffe07a : 0x5ae8ff, 0.056, 19, false);
      }
      if (!sk && (moveId === 2 || moveId === 5)) {
        this.world.fx.wave(tx, tz, repCol, 1.18 * scaleR, ty + 0.08);
        this.world.fx.beam(tx, ty, tz, repCol, 0.12, 2.8, 0.2);
      }
      if (ln === 4 && pts.hasTurret) {
        this.world.fx.bolt(pts.turret.x, pts.turret.y, pts.turret.z, tx, hitY - 0.05, tz, 0xf0a030, 0.056, 18, false);
        a.turRecoil = 1;
      }
    } else if (fxStyle === 'wand_arcane') {
      const isWhisk = wStyle === 'whisk_daoist';
      const spellCol = customCol ?? (isWhisk ? 0xd8a8ff : 0x8ae8ff);
      const sx = pts.cast.x;
      const sy = pts.cast.y;
      const sz = pts.cast.z;
      this.world.fx.flash(sx, sy, sz, spellCol, 0.24 * scaleR, 0.08);
      if (isWhisk) {
        this.world.fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, spellCol, moveId % 2 === 0 ? -0.32 : 0.32, 0.84 * scaleR, 2.2);
      }
      this.world.fx.bolt(sx, sy, sz, tx, hitY, tz, spellCol, isRaid ? 0.072 : 0.06, 18.5, true);
      if (moveId === 1) {
        this.world.fx.bolt(pts.leftHand.x, pts.leftHand.y, pts.leftHand.z, tx, hitY - 0.02, tz, isWhisk ? 0xffe07d : 0xd8f8ff, 0.052, 18, false);
      } else if (moveId === 4 || moveId === 5) {
        const ang2 = yaw + (moveId === 4 ? 0.2 : -0.14);
        const dist = Math.max(0.8, Math.hypot(tx - sx, tz - sz));
        this.world.fx.bolt(sx, sy, sz, sx + Math.sin(ang2) * dist, hitY, sz + Math.cos(ang2) * dist, isWhisk ? 0xffe07d : 0xd8f8ff, 0.052, 18, false);
      }
      if (!sk && (moveId === 2 || moveId === 5)) {
        this.world.fx.beam(tx, ty, tz, spellCol, 0.13, 2.8, 0.2);
        this.world.fx.wave(tx, tz, spellCol, 1.18 * scaleR, ty + 0.08);
      }
    } else if (fxStyle === 'fan_phoenix') {
      const flameCol = customCol ?? 0xff6b2e;
      this.world.fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, flameCol, moveId === 1 ? 0.35 : -0.35, 0.78 * scaleR, 2.2);
      const dist = Math.max(0.8, Math.hypot(tx - pts.cast.x, tz - pts.cast.z));
      const fanWings: [THREE.Vector3, number, boolean][] = [
        [pts.hasAltL ? pts.altL : pts.cast, -0.2, false],
        [pts.cast, 0, true],
        [pts.hasAlt ? pts.alt : pts.cast, 0.2, false],
      ];
      for (const [orig, angOff, isHit] of fanWings) {
        const aF = yaw + angOff;
        this.world.fx.bolt(
          orig.x,
          orig.y,
          orig.z,
          orig.x + Math.sin(aF) * dist,
          hitY,
          orig.z + Math.cos(aF) * dist,
          angOff === 0 ? flameCol : 0xffbd38,
          0.06,
          17,
          isHit
        );
      }
      if (!sk && (moveId === 2 || moveId === 5)) {
        this.world.fx.beam(tx, ty, tz, 0xff5420, 0.13, 2.9, 0.2);
        this.world.fx.wave(tx, tz, 0xff922e, 1.2 * scaleR, ty + 0.08);
      }
    } else if (fxStyle === 'trident_abyss') {
      const isSpear = wStyle === 'spear_azure';
      const seaCol = customCol ?? (isSpear ? 0x48c8ff : 0x30c8ff);
      if (isSpear) {
        if (moveId === 2 || moveId === 4) {
          this.world.fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, seaCol, moveId === 4 ? 0.06 : 0.32, 0.94 * scaleR, moveId === 4 ? Math.PI * 2 : 2.5);
          this.world.fx.wave(tx, tz, 0xa8f0ff, 1.16 * scaleR, ty + 0.08);
        } else {
          this.world.fx.thrust(pts.guard.x, pts.guard.y, pts.guard.z, yaw, seaCol, 1.3 * scaleR, 0.072);
        }
        this.world.fx.hitImpact(tx, hitY, tz, seaCol, hitPow * 1.05, yaw);
      } else if (moveId === 3) {
        this.world.fx.thrust(pts.guard.x, pts.guard.y, pts.guard.z, yaw, seaCol, 1.15 * scaleR, 0.072);
        this.world.fx.hitImpact(tx, hitY, tz, 0x8ef2ff, hitPow, yaw);
      } else {
        this.world.fx.bolt(pts.tip.x, pts.tip.y, pts.tip.z, tx, hitY, tz, seaCol, 0.074, 17.5, true);
        if (moveId === 1 || moveId === 4 || moveId === 5) {
          if (pts.hasAltL) this.world.fx.bolt(pts.altL.x, pts.altL.y, pts.altL.z, tx, hitY, tz, 0x8ef2ff, 0.054, 17.5, false);
          if (pts.hasAlt) this.world.fx.bolt(pts.alt.x, pts.alt.y, pts.alt.z, tx, hitY, tz, 0x8ef2ff, 0.054, 17.5, false);
        }
      }
      if (!sk && (moveId === 2 || moveId === 5)) {
        this.world.fx.wave(tx, tz, 0x8ef2ff, 1.14 * scaleR, ty + 0.08);
        this.world.fx.beam(tx, ty, tz, seaCol, 0.13, 2.9, 0.2);
      }
    } else if (fxStyle === 'hammer_thunder') {
      const isAxe = wStyle === 'axe_titan';
      const isEarthAnvil = wStyle === 'hammer_earth_anvil';
      const isJadeChisel = wStyle === 'hammer_jade_chisel';
      const isMallet = wStyle === 'steward_mallet';
      const boltCol =
        customCol ??
        (isAxe ? 0xff6230 : isEarthAnvil ? 0xffb848 : isJadeChisel ? 0x60f4b8 : isMallet ? 0xe8b454 : 0x6ce8ff);
      const arcR = (isAxe ? 0.96 : isEarthAnvil ? 0.9 : 0.86) * scaleR;
      if (moveId === 3) {
        this.world.fx.thrust(pts.guard.x, pts.guard.y, pts.guard.z, yaw, boltCol, 1.05 * scaleR, 0.082);
      } else if (moveId === 4) {
        this.world.fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, boltCol, 0.08, arcR * 1.12, 3.2);
      } else {
        const tilt = moveId === 0 ? -0.35 : moveId === 1 ? 0.35 : Math.PI * 0.5;
        this.world.fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, boltCol, tilt, arcR * (moveId === 2 ? 1.14 : 1), isAxe ? 2.65 : 2.35);
      }
      if (!sk && (moveId === 2 || moveId === 4 || moveId === 5)) {
        if (isAxe) {
          this.world.fx.wave(tx, tz, 0xff8838, 1.32 * scaleR, ty + 0.08);
        } else if (isEarthAnvil) {
          this.world.fx.wave(tx, tz, boltCol, 1.28 * scaleR, ty + 0.08);
        } else if (isJadeChisel) {
          this.world.fx.wave(tx, tz, boltCol, 1.12 * scaleR, ty + 0.08);
        } else if (!isMallet) {
          this.world.fx.beam(tx, ty, tz, boltCol, 0.13, 2.9, 0.2);
          this.world.fx.wave(tx, tz, boltCol, 1.24 * scaleR, ty + 0.08);
        }
      }
      this.world.fx.hitImpact(tx, hitY, tz, boltCol, moveId === 2 || moveId === 4 ? hitPow * 1.12 : hitPow, yaw);
    } else if (fxStyle === 'shield_throw') {
      const shCol = customCol ?? 0x4aa8ff;
      if (moveId === 2 || moveId === 3) {
        this.world.fx.thrust(pts.cast.x, pts.cast.y, pts.cast.z, yaw, shCol, 1.04 * scaleR, 0.08);
        this.world.fx.wave(tx, tz, shCol, 1.1 * scaleR, ty + 0.08);
        this.world.fx.hitImpact(tx, hitY, tz, 0xffe07d, hitPow, yaw);
      } else {
        this.world.fx.bolt(pts.cast.x, pts.cast.y, pts.cast.z, tx, hitY, tz, shCol, 0.085, 17, true);
        if (moveId === 1 || moveId === 4 || moveId === 5) {
          const ricYaw = yaw + (moveId === 1 ? 0.52 : -0.52);
          this.world.fx.bolt(tx, hitY, tz, tx + Math.sin(ricYaw) * 0.85, hitY, tz + Math.cos(ricYaw) * 0.85, 0xffe07d, 0.068, 16, false);
        }
      }
    } else if (fxStyle === 'staff_orb' || fxStyle === 'scepter_mind') {
      const isMind = fxStyle === 'scepter_mind';
      const castCol =
        customCol ??
        (isMind
          ? 0x38d8ff
          : moveId === 2
          ? 0x58e8ff
          : moveId === 3
          ? 0xc0a0ff
          : moveId === 4
          ? 0x60ffa8
          : 0xff7a28);
      this.world.fx.flash(pts.cast.x, pts.cast.y, pts.cast.z, castCol, 0.24 * scaleR, 0.08);
      this.world.fx.bolt(pts.cast.x, pts.cast.y, pts.cast.z, tx, hitY, tz, castCol, isRaid ? 0.074 : 0.06, 16, true);
      if (isMind) {
        this.world.fx.bolt(pts.tip.x, pts.tip.y, pts.tip.z, tx, hitY - 0.04, tz, customCol ?? 0xa0f8ff, 0.056, 15, false);
      }
      if (!sk) {
        if (moveId === 2) {
          this.world.fx.beam(tx, ty, tz, customCol ?? 0x70e8ff, 0.13, 2.8, 0.2);
          this.world.fx.wave(tx, tz, customCol ?? 0x70e8ff, 1.15 * scaleR, ty + 0.08);
        } else if (moveId === 3) {
          this.world.fx.thrust(pts.guard.x, pts.guard.y, pts.guard.z, yaw, customCol ?? 0x9ad8ff, 1.02 * scaleR, 0.064);
        } else if (moveId === 4) {
          this.world.fx.wave(tx, tz, customCol ?? 0x60ffa8, 1.24 * scaleR, ty + 0.08);
        }
      }
    } else if (
      fxStyle === 'gourd' ||
      fxStyle === 'wand_life' ||
      fxStyle === 'alchemy_censer' ||
      fxStyle === 'alchemy_bell' ||
      fxStyle === 'alchemy_scroll'
    ) {
      const jadeCol = customCol ?? 0x56f2a8;
      const lotusCol = 0xff92d0;
      if (fxStyle === 'alchemy_bell') {
        this.world.fx.wave(px, pz, 0xffe474, (isRaid ? 1.45 : 1.08) * scaleR, py + 0.08);
        this.world.fx.hitImpact(tx, hitY, tz, 0xffe474, hitPow * 0.85, yaw);
      } else if (fxStyle === 'alchemy_censer') {
        this.world.fx.wave(px, pz, lotusCol, (isRaid ? 1.48 : 1.1) * scaleR, py + 0.08);
        this.world.fx.hitImpact(tx, hitY, tz, 0x68ffba, hitPow * 0.85, yaw);
      } else if (fxStyle === 'alchemy_scroll') {
        this.world.fx.wave(px, pz, 0x7eff9f, (isRaid ? 1.4 : 1.04) * scaleR, py + 0.08);
        this.world.fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, 0x80ffaa, 0.12, 0.72 * scaleR, 2.0);
        this.world.fx.hitImpact(tx, hitY, tz, 0xffdf70, hitPow * 0.85, yaw);
      } else if (fxStyle === 'wand_life') {
        this.world.fx.wave(px, pz, jadeCol, (isRaid ? 1.4 : 1.04) * scaleR, py + 0.08);
        this.world.fx.hitImpact(tx, hitY, tz, jadeCol, hitPow * 0.85, yaw);
      } else {
        this.world.fx.wave(px, pz, jadeCol, (isRaid ? 1.42 : 1.04) * scaleR, py + 0.07);
        this.world.fx.bolt(pts.cast.x, pts.cast.y, pts.cast.z, tx, hitY, tz, jadeCol, 0.056, 13, true);
      }
      if (!sk && (moveId === 2 || moveId === 5)) {
        this.world.fx.beam(px, py, pz, 0xffe488, 0.13, 2.3, 0.22);
      }
    } else if (fxStyle === 'bow') {
      const isCrossbow = wStyle === 'crossbow_dragon' || wStyle === 'cannon_repeater';
      const isCannon = wStyle === 'cannon_repeater';
      const isBagua = wStyle === 'compass_bagua';
      const isChakram = wStyle === 'chakram_star';
      const boltCol =
        customCol ??
        (isCannon
          ? 0xff7048
          : isChakram
          ? 0xd48cff
          : isBagua
          ? 0xffe066
          : isCrossbow
          ? 0xff9438
          : sk?.slot === 'ult'
          ? 0x70f0ff
          : 0xffcf48);
      const sx = pts.cast.x;
      const sy = pts.cast.y;
      const sz = pts.cast.z;
      this.world.fx.bolt(sx, sy, sz, tx, hitY, tz, boltCol, sk?.slot === 'ult' || isCannon ? 0.08 : isBagua ? 0.068 : 0.06, isCrossbow ? 20 : 18.5, true);
      if (isCrossbow) {
        const wingL = pts.hasAltL ? pts.altL : pts.cast;
        const wingR = pts.hasAlt ? pts.alt : pts.cast;
        const subCol = customCol ?? 0xffd058;
        this.world.fx.bolt(wingL.x, wingL.y, wingL.z, tx, hitY, tz, subCol, 0.054, 20, false);
        this.world.fx.bolt(wingR.x, wingR.y, wingR.z, tx, hitY, tz, subCol, 0.054, 20, false);
      } else if (isBagua && !sk) {
        this.world.fx.wave(tx, tz, customCol ?? 0xffcf48, 1.12 * scaleR, ty + 0.08);
      } else if (isChakram) {
        const ricAng = yaw + (moveId % 2 === 0 ? 0.3 : -0.3);
        const ricOrig = moveId % 2 === 0 ? pts.alt : pts.altL;
        const dDist = Math.max(0.8, Math.hypot(tx - ricOrig.x, tz - ricOrig.z));
        this.world.fx.bolt(ricOrig.x, ricOrig.y, ricOrig.z, ricOrig.x + Math.sin(ricAng) * dDist, hitY, ricOrig.z + Math.cos(ricAng) * dDist, customCol ?? 0xffe07d, 0.058, 18, false);
      } else if (!sk && (moveId === 1 || moveId === 2 || moveId === 4)) {
        const angL = yaw - 0.2;
        const angR = yaw + 0.2;
        const dDist = Math.max(0.8, Math.hypot(tx - sx, tz - sz));
        this.world.fx.bolt(sx, sy, sz, sx + Math.sin(angL) * dDist, hitY, sz + Math.cos(angL) * dDist, customCol ?? 0xffb830, 0.052, 17.5, false);
        this.world.fx.bolt(sx, sy, sz, sx + Math.sin(angR) * dDist, hitY, sz + Math.cos(angR) * dDist, customCol ?? 0xffb830, 0.052, 17.5, false);
      }
      if (pts.hasTurret) {
        this.world.fx.bolt(pts.turret.x, pts.turret.y, pts.turret.z, tx, hitY - 0.04, tz, 0xf0a030, 0.056, 18, false);
        a.turRecoil = 1;
      }
    } else if (
      fxStyle === 'launcher_rust' ||
      fxStyle === 'launcher_gatling' ||
      fxStyle === 'launcher_mortar' ||
      fxStyle === 'bot_clockwork' ||
      fxStyle === 'bot_scrap'
    ) {
      const isBotFx = fxStyle === 'bot_clockwork' || fxStyle === 'bot_scrap';
      const isGatling = fxStyle === 'launcher_gatling';
      const isMortar = fxStyle === 'launcher_mortar';
      const defCol =
        fxStyle === 'bot_clockwork'
          ? 0x58e2c4
          : fxStyle === 'bot_scrap'
          ? 0x68f09c
          : fxStyle === 'launcher_gatling'
          ? 0xffb444
          : fxStyle === 'launcher_mortar'
          ? 0xff6830
          : 0xd88838;
      const mechCol = customCol ?? defCol;
      const sx = pts.cast.x;
      const sy = pts.cast.y;
      const sz = pts.cast.z;
      this.world.fx.flash(sx, sy, sz, mechCol, 0.22 * scaleR, 0.075);
      this.world.fx.bolt(
        sx,
        sy,
        sz,
        tx,
        hitY,
        tz,
        mechCol,
        isMortar ? 0.085 : 0.068,
        isGatling ? 20 : isMortar ? 16 : 18,
        true
      );
      if (isGatling || isBotFx || moveId === 1 || moveId === 4) {
        const subCol = fxStyle === 'bot_clockwork' ? 0xffb444 : fxStyle === 'bot_scrap' ? 0xd8a848 : 0xffe07d;
        const p2 = pts.hasAltL ? pts.altL : pts.cast;
        this.world.fx.bolt(p2.x, p2.y, p2.z, tx, hitY - 0.02, tz, subCol, 0.056, 18.5, false);
        if (isGatling && (moveId === 1 || moveId === 4)) {
          const p3 = pts.hasAlt ? pts.alt : pts.cast;
          this.world.fx.bolt(p3.x, p3.y, p3.z, tx, hitY + 0.02, tz, mechCol, 0.052, 19, false);
        }
      }
      if (!sk && (isMortar || moveId === 2 || moveId === 5)) {
        this.world.fx.wave(tx, tz, mechCol, (isMortar ? 1.26 : 1.12) * scaleR, ty + 0.08);
        if (moveId === 2 || moveId === 5) {
          this.world.fx.beam(tx, ty, tz, mechCol, 0.12, 2.7, 0.19);
        }
      }
    } else {
      // Sword ('sword' | 'lightsaber'), Polearm ('halberd_sky' | 'spear_azure'), Claws ('claw_tiger'), & Melee Shield ('shield_bash')
      const isShield = fxStyle === 'shield_bash';
      const isSaber = fxStyle === 'lightsaber';
      const isKatana = wStyle === 'katana_crimson' || wStyle === 'dagger_shadow';
      const isClaw = wStyle === 'claw_tiger';
      const isFrost = wStyle === 'sword_frost';
      const isDragon =
        wStyle === 'greatsword_dragon' ||
        wStyle === 'greatsword_colossus' ||
        wStyle === 'greatsword_abyss';
      const isLotusTwin = wStyle === 'sword_lotus_twin';
      const isHalberd = wStyle === 'halberd_sky' || wStyle === 'spear_azure';
      const slashCol =
        customCol ??
        (isShield
          ? 0x58e882
          : isSaber
          ? 0x3ee8ff
          : isClaw
          ? 0xff9a38
          : isKatana
          ? 0xff3b58
          : isFrost
          ? 0x70e8ff
          : isDragon
          ? 0xffa830
          : isLotusTwin
          ? 0xff80c8
          : isHalberd
          ? 0x58c4ff
          : ln === 0
          ? 0xff5a4a
          : ln < 0
          ? 0xd8e2f0
          : col);
      const arcR =
        (isShield
          ? 0.84
          : isDragon
          ? 0.96
          : isHalberd
          ? 0.94
          : isSaber
          ? 0.82
          : isClaw
          ? 0.8
          : ln < 0
          ? 0.62
          : 0.74) * scaleR;
      const heavyMul = moveId === 2 || moveId === 4 ? 1.12 : 1;
      if (moveId === 3) {
        this.world.fx.thrust(
          pts.guard.x,
          pts.guard.y,
          pts.guard.z,
          yaw,
          slashCol,
          (isHalberd ? 1.28 : isShield ? 1.05 : isSaber ? 1.05 : isKatana ? 1.08 : 0.94) * scaleR,
          isShield ? 0.08 : isHalberd ? 0.072 : isSaber ? 0.068 : 0.062
        );
        if (!sk && (isFrost || isShield || isSaber || isHalberd)) {
          this.world.fx.wave(tx, tz, customCol ?? (isFrost ? 0xa8f4ff : isSaber ? 0x70f4ff : isHalberd ? 0x90e0ff : 0xffe07d), 0.98 * scaleR, ty + 0.08);
        }
      } else if (!sk && moveId === 4 && (ln === 0 || isFrost || isLotusTwin || isHalberd)) {
        this.world.fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, slashCol, 0.08, arcR * 1.1, Math.PI * 2);
        if (isLotusTwin) {
          this.world.fx.slash(pts.slash.x, pts.leftHand.y, pts.slash.z, yaw + 0.7, customCol ?? 0x62f4b8, -0.14, arcR * 0.95, Math.PI * 1.6);
        }
      } else if (!sk) {
        const tilt =
          moveId === 0
            ? -0.36
            : moveId === 1
            ? 0.36
            : moveId === 2
            ? Math.PI * 0.48
            : -Math.PI * 0.44;
        this.world.fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, slashCol, tilt, arcR * heavyMul, ln < 0 ? 2.0 : isDragon ? 2.7 : 2.35);
        if (isSaber) {
          this.world.fx.slash(pts.slash.x, pts.mid.y + 0.02, pts.slash.z, yaw, 0xe8ffff, tilt * 0.8, arcR * heavyMul * 0.86, 2.1);
        } else if (isLotusTwin) {
          this.world.fx.slash(pts.slash.x, pts.leftHand.y, pts.slash.z, yaw, customCol ?? 0x68ffb8, -tilt, arcR * 0.88, 2.15);
        } else if (isClaw) {
          this.world.fx.slash(pts.slash.x, pts.leftHand.y + 0.03, pts.slash.z, yaw, customCol ?? 0xffe07d, -tilt * 0.9, arcR * 0.88, 2.05);
        } else if (isKatana) {
          this.world.fx.slash(pts.slash.x, pts.mid.y + 0.02, pts.slash.z, yaw, customCol ?? 0xffd270, tilt * 0.7, arcR * 0.86, 1.85);
        } else if (isDragon && moveId === 2) {
          this.world.fx.wave(tx, tz, customCol ?? 0xff7a28, 1.2 * scaleR, ty + 0.08);
        } else if (isFrost && moveId === 2) {
          this.world.fx.wave(tx, tz, customCol ?? 0x9beeff, 0.96 * scaleR, ty + 0.08);
        }
      }
      if (!sk && (isShield || isSaber || isDragon || isHalberd) && (moveId === 2 || moveId === 5)) {
        this.world.fx.wave(tx, tz, slashCol, 1.12 * scaleR, ty + 0.08);
      }
      const hitCol =
        customCol ??
        (isShield
          ? 0xffee88
          : isSaber
          ? 0x6ceeff
          : isFrost
          ? 0xb8f8ff
          : isLotusTwin
          ? 0xff92d0
          : isDragon
          ? 0xffb848
          : ln < 0
          ? 0xe0e8f0
          : 0xff8888);
      this.world.fx.hitImpact(tx, hitY, tz, hitCol, (moveId === 2 || moveId === 4 ? 1.12 : 0.94) * hitPow, yaw);
    }

    if (sk) {
      this.emitLineageSkillFx(ln, sk.slot, px, py, pz, tx, ty, tz, yaw, customCol ?? col, isRaid, a);
    }

    const sfxVol = isRaid ? 0.85 : 0.45;
    let atkSfx: SfxKey = 'slash';
    if (fxStyle === 'repulsor_iron' || fxStyle === 'repulsor_nano' || fxStyle === 'bot_clockwork' || fxStyle === 'bot_scrap' || fxStyle === 'launcher_gatling' || fxStyle === 'launcher_rust') {
      atkSfx = moveId === 2 ? 'heavy' : 'laser';
    } else if (fxStyle === 'launcher_mortar') {
      atkSfx = 'heavy';
    } else if (fxStyle === 'wand_arcane' || fxStyle === 'fan_phoenix' || fxStyle === 'trident_abyss' || fxStyle === 'staff_orb' || fxStyle === 'scepter_mind') {
      atkSfx = 'spell';
    } else if (fxStyle === 'gourd' || fxStyle === 'wand_life' || fxStyle === 'alchemy_censer' || fxStyle === 'alchemy_bell' || fxStyle === 'alchemy_scroll') {
      atkSfx = 'heal';
    } else if (fxStyle === 'bow') {
      atkSfx = 'bow';
    } else if (fxStyle === 'shield_throw' || fxStyle === 'shield_bash') {
      atkSfx = 'shield';
    } else if (
      fxStyle === 'hammer_thunder' ||
      wStyle === 'greatsword_dragon' ||
      wStyle === 'greatsword_colossus' ||
      wStyle === 'greatsword_abyss' ||
      moveId === 2
    ) {
      atkSfx = 'heavy';
    }
    this.cb.sfx(atkSfx, px, pz, { vol: sfxVol });
    if (sk) {
      const skCol = customCol ?? col;
      const isUlt = sk.slot === 'ult';
      this.world.fx.skillBurst(tx, ty, tz, skCol, isUlt ? (isRaid ? 1.2 : 0.96) : isRaid ? 0.92 : 0.74, yaw, isUlt);
      this.cb.sfx('skill_cast', px, pz, {
        vol: isRaid ? 0.96 : 0.56,
        pitch: isUlt ? 0.92 : 1.12,
      });
      if (isUlt) {
        this.cb.sfx('charge_ready', px, pz, {
          vol: isRaid ? 0.9 : 0.5,
          pitch: 0.95,
        });
      }
    }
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
    isRaid: boolean
  ): void {
    const wProf = getWeaponCombatProfile(d);
    const customCol = a.wFxColor ?? getWeaponFxColor(d);
    const c = customCol ?? spec.fxColor;
    const sc = isRaid ? 0.94 : 0.76;
    const hitY = ty + (isRaid ? 0.62 : 0.46);
    const pts = this.resolveWeaponFxPoints(d, a, px, py, pz, tx, ty, tz, yaw);
    const isUnibeam = wProf.fxStyle === 'repulsor_iron' || wProf.fxStyle === 'repulsor_nano';
    const castOrig = isUnibeam && spec.choreo === 'pierce' ? pts.chest : pts.cast;
    const sx = castOrig.x;
    const sy = castOrig.y;
    const sz = castOrig.z;
    const dDist = Math.max(0.9, Math.hypot(tx - sx, tz - sz));

    if (spec.choreo === 'flurry') {
      this.world.fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, c, -0.45, 0.92 * sc, 2.6);
      this.world.fx.slash(pts.slash.x, pts.mid.y + 0.04, pts.slash.z, yaw, 0xffe490, 0.48, 0.88 * sc, 2.6);
      this.world.fx.thrust(pts.guard.x, pts.guard.y, pts.guard.z, yaw, 0xffffff, 1.18 * sc, 0.068);
      this.world.fx.hitImpact(tx, hitY, tz, c, isRaid ? 1.12 : 0.94, yaw);
    } else if (spec.choreo === 'cyclone') {
      this.world.fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, c, 0.06, 1.06 * sc, Math.PI * 2);
      this.world.fx.slash(pts.slash.x, Math.max(pts.mid.y + 0.1, pts.tip.y), pts.slash.z, yaw + 1.1, 0xe8ffff, -0.16, 0.92 * sc, Math.PI * 2);
      this.world.fx.skillBurst(tx, ty, tz, c, 1.05 * sc, yaw, true);
      if (wProf.style === 'chakram_star') {
        const origins = [pts.altL, pts.cast, pts.alt];
        const offs = [-0.36, 0, 0.36];
        for (let k = 0; k < 3; k++) {
          const orig = origins[k];
          const ang = yaw + offs[k];
          this.world.fx.bolt(orig.x, orig.y, orig.z, orig.x + Math.sin(ang) * dDist, hitY, orig.z + Math.cos(ang) * dDist, k === 1 ? 0xffe07d : c, 0.066, 20, false);
        }
      }
      this.world.fx.hitImpact(tx, hitY, tz, c, isRaid ? 1.12 : 0.94, yaw);
    } else if (spec.choreo === 'cleave') {
      this.world.fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, c, Math.PI * 0.48, 1.1 * sc, 2.7);
      this.world.fx.beam(tx, ty, tz, c, 0.19 * sc, 3.3, 0.22);
      this.world.fx.skillBurst(tx, ty, tz, c, 1.18 * sc, yaw, true);
      this.world.fx.hitImpact(tx, hitY + 0.06, tz, c, isRaid ? 1.18 : 0.98, yaw);
    } else if (spec.choreo === 'pierce') {
      const thOrig = wProf.isRanged ? castOrig : pts.guard;
      this.world.fx.thrust(thOrig.x, thOrig.y, thOrig.z, yaw, c, 1.38 * sc, 0.088);
      this.world.fx.thrust(thOrig.x, thOrig.y + 0.02, thOrig.z, yaw - 0.1, 0xffe490, 1.18 * sc, 0.062);
      if (wProf.isRanged) {
        this.world.fx.flash(sx, sy, sz, c, 0.32 * sc, 0.1);
        this.world.fx.bolt(sx, sy, sz, tx, hitY, tz, c, 0.092, 22.5, false);
      }
      this.world.fx.beam(tx, ty, tz, c, 0.17 * sc, 3.1, 0.2);
      this.world.fx.skillBurst(tx, ty, tz, c, 1.02 * sc, yaw, false);
      this.world.fx.hitImpact(tx, hitY, tz, c, isRaid ? 1.15 : 0.96, yaw);
    } else if (spec.choreo === 'barrage') {
      const angles = wProf.style === 'shield_captain' ? [-0.38, -0.13, 0.13, 0.38] : [-0.28, -0.14, 0, 0.14, 0.28];
      this.world.fx.flash(sx, sy, sz, c, 0.3 * sc, 0.095);
      for (let idx = 0; idx < angles.length; idx++) {
        const ang = yaw + angles[idx];
        const bCol = idx % 2 === 0 ? c : 0xffe07d;
        const bOrig =
          idx % 3 === 1 && pts.hasAltL
            ? pts.altL
            : idx % 3 === 2 && pts.hasAlt
            ? pts.alt
            : wProf.fxStyle === 'repulsor_nano' && idx % 2 === 1
            ? pts.leftHand
            : castOrig;
        this.world.fx.bolt(
          bOrig.x,
          bOrig.y,
          bOrig.z,
          bOrig.x + Math.sin(ang) * dDist,
          hitY,
          bOrig.z + Math.cos(ang) * dDist,
          bCol,
          wProf.style === 'shield_captain' ? 0.082 : 0.068,
          21,
          idx === Math.floor(angles.length / 2)
        );
      }
      if (pts.hasTurret) {
        this.world.fx.bolt(pts.turret.x, pts.turret.y, pts.turret.z, tx, hitY - 0.03, tz, 0xffcf48, 0.072, 20.5, false);
        a.turRecoil = 1;
      }
      this.world.fx.skillBurst(tx, ty, tz, c, 1.05 * sc, yaw, true);
    } else if (spec.choreo === 'nova') {
      this.world.fx.flash(sx, sy, sz, c, 0.34 * sc, 0.1);
      this.world.fx.beam(tx, ty, tz, c, 0.21 * sc, 3.4, 0.24);
      this.world.fx.skillBurst(tx, ty, tz, c, 1.24 * sc, yaw, true);
      this.world.fx.hitImpact(tx, hitY + 0.06, tz, c, isRaid ? 1.18 : 1.0, yaw);
    } else {
      // sanctuary
      this.world.fx.beam(px, py, pz, c, 0.19 * sc, 3.0, 0.24);
      this.world.fx.skillBurst(px, py, pz, c, 1.08 * sc, yaw, true);
      this.world.fx.chargeStarPulse(tx, ty + 0.08, tz, c, 1.25 * sc, 0.36);
      this.world.fx.hitImpact(tx, hitY, tz, 0xffe488, isRaid ? 1.02 : 0.88, yaw);
    }

    const chgVol = isRaid ? 0.95 : 0.52;
    this.cb.sfx('skill_cast', px, pz, { vol: chgVol, pitch: 1.08 });
    this.cb.sfx('charge_ready', px, pz, { vol: chgVol * 0.95 });
    if (spec.choreo === 'cleave' || spec.choreo === 'nova') {
      this.cb.sfx('heavy', tx, tz, { vol: chgVol });
    } else if (spec.choreo === 'barrage' || isUnibeam) {
      this.cb.sfx('laser', px, pz, { vol: chgVol * 0.9 });
    } else if (spec.choreo === 'sanctuary') {
      this.cb.sfx('heal', px, pz, { vol: chgVol });
    } else {
      this.cb.sfx('slash', px, pz, { vol: chgVol * 0.9 });
    }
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
    const col = this.getChargeStageHex(p);
    const sc = isRaid ? 0.88 : 0.7;
    const baseCol = a.wFxColor ?? getWeaponFxColor(d) ?? col;
    const ringCol = p >= 0.34 ? col : baseCol;
    const yaw = a.grp.rotation.y;
    const pts = this.resolveWeaponFxPoints(d, a, px, py, pz, px + Math.sin(yaw), py, pz + Math.cos(yaw), yaw);
    this.world.fx.chargeStarPulse(px, py + 0.06, pz, ringCol, (0.68 + p * 0.6) * sc, 0.28);
    this.world.fx.burst(
      pts.cast.x,
      pts.cast.y,
      pts.cast.z,
      col,
      isRaid ? 3 : 2,
      0.55 + p * 0.45,
      0.032 + p * 0.012
    );
    if (p >= 0.72) {
      this.world.fx.flash(pts.cast.x, pts.cast.y, pts.cast.z, col, (0.28 + p * 0.16) * sc, 0.09);
    }
    this.cb.sfx('charge_tick', px, pz, { vol: isRaid ? 0.56 : 0.34, pitch: 0.85 + p * 0.65 });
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
    this.applyRigPose(this.MA, Z);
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

  private buildRiftChannelGroup(c: number): THREE.Group {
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
    const p = v.m.position;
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
    const p = v.m.position;
    const isTowerKo = d.st === 'tower';
    const tp = this.towerPagoda.position;
    const o: number[] = isTowerKo
      ? [tp[0], this.towerPagoda.getSurfaceY(), tp[2]]
      : this.IS[d.isl].p;
    const K = d.ko as Exclude<DiscipleData['ko'], number | undefined>;
    const pz = this.cb.getPaused();
    const arenaFxVis = !pz && (isTowerKo ? this.v !== 1 && this.cb.isTowerCloseVisible() : this.v === 1);
    const maxCrawlR = isTowerKo ? 2.24 : 3.1;
    const maxRiftR = isTowerKo ? 2.38 : 3.95;
    const col = d.ln < 0 ? 0x6ce8ff : LN[d.ln].c;
    const idx = this.world.vs.indexOf(v);
    v.m.visible = false;
    if (K.ph <= 1) p.y = o[1];
    if (!pz) {
      K.rc = (K.rc || 0) - dt;
      if (K.rc <= 0) {
        K.rc = 0.5;
        K.rs = null;
        if (isTowerKo) {
          for (const pm of this.towerRun.party) {
            if (pm.ko || pm.hp <= 0) continue;
            const w2 = this.world.vs[pm.vsIdx];
            const q = w2?.sx;
            if (w2 && q && q !== d && (q.ln === 1 || q.ln === 3)) {
              K.rs = w2;
              break;
            }
          }
        } else if (d.isl >= 0) {
          for (const w2 of this.world.vs) {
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
      if (arenaFxVis) this.cb.pop(p.x, p.z, '🤝 พยุงสหาย');
      const hs = K.rs.sx!;
      const rPv = isTowerKo ? this.towerArenaParties.find((x) => x.vsIdx === this.world.vs.indexOf(K.rs!)) : null;
      const rxPos = rPv ? rPv.x : K.rs.m.position.x;
      const rzPos = rPv ? rPv.z : K.rs.m.position.z;
      hs.ex += hs.lv * 3 + 10;
      if (arenaFxVis) {
        this.world.fx.wave(rxPos, rzPos, 0x7dffb0, 1.1, o[1] + 0.04);
        setTimeout(() => this.cb.pop(rxPos, rzPos, '💚 สามัคคี +EXP'), 350);
      }
      if (isTowerKo) {
        this.pushTowerLog(`🤝 ${hs.name || 'สหาย'} ช่วยพยุง ${d.name || 'ศิษย์'} เปิดรอยแยกมิติ`, 'heal');
      } else {
        this.cb.tk(`🤝 ศิษย์ #${this.eid(K.rs)} เข้าช่วยพยุงศิษย์ #${this.eid(v)} หนีออกจากวงล้อม`, d.isl);
      }
    }
    if (!pz && K.rs && arenaFxVis && Math.random() < dt * 6) {
      const rPv = isTowerKo ? this.towerArenaParties.find((x) => x.vsIdx === this.world.vs.indexOf(K.rs!)) : null;
      const rxPos = rPv ? rPv.x : K.rs.m.position.x;
      const rzPos = rPv ? rPv.z : K.rs.m.position.z;
      const f = Math.random();
      this.world.fx.burst(rxPos + (p.x - rxPos) * f, o[1] + 0.7, rzPos + (p.z - rzPos) * f, 0x7dffb0, 1, 0.4, 0.07);
    }
    if (!pz) K.t += dt * (K.rs ? 2 : 1);
    if (K.rs) {
      if (!isTowerKo) K.rs.rsT = { x: p.x, z: p.z, k };
      if (!pz && (K.wv = (K.wv || 0) - dt) <= 0) {
        K.wv = 0.9;
        if (arenaFxVis) this.world.fx.wave(p.x, p.z, 0x7dffb0, 1.3, o[1] + 0.04);
      }
    }
    const islandCols = isTowerKo ? [] : (this.MG.userData.colliders as IslandCollider[] | undefined) || [];
    const aliveBoss = isTowerKo
      ? undefined
      : this.bms.find((b) => b.userData.i === d.isl && this.bossHP[d.isl][b.userData.k].hp > 0);
    if (!K.i) {
      K.i = 1;
      const ax = p.x - o[0];
      const az = p.z - o[2];
      const l = Math.hypot(ax, az) || 1;
      const r = isTowerKo ? Math.min(maxCrawlR, Math.max(l + 0.85, 1.85)) : Math.min(3.1, Math.max(l + 1.2, 2.8));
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
      if (arenaFxVis) this.cb.pop(p.x, p.z, '💦');
    }
    if (a.bar) a.bar.visible = false;
    if (a.sw) a.sw.visible = false;
    if (a.tur) a.tur.visible = false;
    let lg: THREE.Group | null = null;
    if (this.FAR) {
      a.grp.visible = false;
      lg = this.lodOf(a, d.ln < 0 ? 0xf4e8d0 : LN[d.ln].c);
      lg.visible = isTowerKo ? arenaFxVis : this.v === 1;
      lg.position.copy(p);
      lg.scale.setScalar(0.76);
    } else {
      if (a.lod) a.lod.visible = false;
      a.grp.visible = isTowerKo ? arenaFxVis : this.v === 1;
      a.grp.position.copy(p);
      a.grp.scale.setScalar(0.37);
    }
    if (K.ph === 0) {
      if (v.kr) this.disposeKr(v);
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
        if (isTowerKo) {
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
        this.world.fx.burst(p.x, o[1] + 0.14, p.z, K.rs ? 0x8ef5c8 : 0x9ed8ff, 1, 0.55, 0.048);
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
          const hitCol = isTowerKo
            ? false
            : this.mgHandle.colliders.some(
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
        const g = this.buildRiftChannelGroup(col);
        this.scene.add(g);
        v.kr = g;
        if (arenaFxVis) {
          this.world.fx.wave(p.x, p.z, 0x7c3aed, 0.9, o[1] + 0.05);
          this.cb.sfx('warp', p.x, p.z, { vol: 0.65 });
          this.cb.pop(p.x, p.z, '🌀 นั่งร่ายเปิดรอยแยกมิติ...');
        }
      }
      const g = v.kr;
      g.visible = arenaFxVis;
      const u = g.userData;
      const chanFrac = Math.min(1, K.t / KMD);
      const openFrac = Math.min(1, 0.18 + 0.82 * Math.pow(Math.min(1, chanFrac * 2.2), 0.65));
      const { sitIn, coilU } = this.poseRiftChannel(a, dt, k, idx, chanFrac, true);
      u.caster.position.set(p.x, o[1] + 0.05, p.z);
      u.caster.scale.setScalar((0.45 + 0.55 * sitIn) * (1 - coilU * 0.08 + 0.04 * Math.sin(k * 4.2)));
      (u.m1.material as THREE.MeshBasicMaterial).opacity = 0.56 * sitIn;
      (u.m2.material as THREE.MeshBasicMaterial).opacity = 0.45 * sitIn;
      u.rift.position.set(K.rx, o[1] + 0.78, K.rz);
      u.rift.rotation.y = K.ryaw;
      if (arenaFxVis) this.world.fx.animateDimensionalRiftGroup(u.rift, dt, openFrac, 1);

      turn(a.grp, K.ryaw, dt * 10);
      if (arenaFxVis && !this.FAR && Math.random() < dt * (coilU > 0.2 ? 3 : 6.5)) {
        const f = Math.random();
        const hx = p.x + Math.sin(K.ryaw) * 0.24;
        const hz = p.z + Math.cos(K.ryaw) * 0.24;
        this.world.fx.burst(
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
        if (arenaFxVis) this.cb.pop(p.x, p.z, '🌀 เข้าสู่รอยแยกมิติ');
      }
    } else {
      const enterFrac = Math.min(1, K.t / KENTER);
      const ex0 = K.enterX ?? p.x;
      const ez0 = K.enterZ ?? p.z;
      const rx = K.rx ?? p.x;
      const rz = K.rz ?? p.z;
      const ryaw = K.ryaw ?? 0;
      const pose = this.poseRiftEnter(a, dt, enterFrac);
      p.x = ex0 + (rx - ex0) * pose.pathT;
      p.z = ez0 + (rz - ez0) * pose.pathT;
      const liftY = o[1] + pose.liftOff;
      const showKoBody = isTowerKo ? arenaFxVis : this.v === 1;
      if (this.FAR && lg) {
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
          this.world.fx.wave(rx, rz, col, 0.9, o[1] + 0.06);
          this.world.fx.burst(rx, o[1] + 0.76, rz, col, 8, 1.2, 0.06);
          this.cb.sfx('warp', rx, rz, { vol: 0.7 });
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
        if (arenaFxVis) this.world.fx.animateDimensionalRiftGroup(u.rift, dt, 1.0, 1);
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
        if (arenaFxVis) this.world.fx.dimensionalRift(rx, o[1] + 0.78, rz, ryaw, col, 0.34, 0.94, 1.0);
        if (isTowerKo) {
          for (const ev of this.towerArenaEnemies) {
            if (ev.despawnMode === 'wait_ko_portal' && ev.koOwnerVsIdx === idx) {
              ev.portalClosed = true;
              ev.portalClosingT = arenaFxVis ? 0.42 : 0.04;
            }
          }
        }
        this.disposeKr(v);
        this.koWarp(v);
      }
    }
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
            v.sx && v.sx.ln === 5 && v.sx.lv >= SKILL_UNLOCK_LVS.s3 && v.sx.st !== 'raid' && !v.sx.ko ? sum + 8 : sum,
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

      const anchor = teaPeers.find((u) => !u.br.p && this.countNearBuilding({ x: u.br.hubX ?? u.br.x, z: u.br.hubZ ?? u.br.z }, v) < 5) || null;
      const chosenHub =
        anchor && anchor.br?.hubX != null && anchor.br?.hubZ != null
          ? { x: anchor.br.hubX, z: anchor.br.hubZ }
          : sortedHubs[0];
      const hubX = chosenHub.x;
      const hubZ = chosenHub.z;

      if (anchor) {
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
            if (anchor && !anchor.br.p) anchor.br.p = v;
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
              if (anchor && !anchor.br.p) anchor.br.p = v;
              return { x: qx, z: qz, k: 'teachat', p: anchor || undefined, hubX: hub.x, hubZ: hub.z };
            }
          }
        }
      }

      const fallbackBuilding = sortedHubs[0].b || hubBuildings[0];
      const s = this.rtSpot(v, fallbackBuilding, 0.62);
      if (anchor && !anchor.br.p) anchor.br.p = v;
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
          if (mate) {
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
        const capM = Math.min(1.75, baseM + 0.25);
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
          ws.moveSpd = bump(ws.moveSpd || baseM, 0.002, capM);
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

    if (!guardBroken && Math.random() < defProf.dodgeChance) {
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
    // ออร่าเกราะทีมจากสายช่างบนเกาะเดียวกัน: ลดดาเมจทั้งทีม -5%/คน (สูงสุด -15%)
    const stewardRaiders = this.world.vs.filter(
      (q) => !q.wk && q.sx && q.sx.ln === 5 && q.sx.st === 'raid' && q.sx.isl === d.isl && !q.sx.ko
    ).length;
    if (stewardRaiders > 0) x *= 1 - Math.min(0.15, stewardRaiders * 0.05);
    if ((v.shieldT || 0) > 0) x *= 0.55; // Active shield from ทักษะ 2 / อันติ สายกายา
    x *= this.bfDmgTakenMul(d);
    d.hp = Math.max(1, d.hp - x);
    if (a) a.hurtT = 0.22;
    this.addCombatTaken(d, x);
    this.cb.dmg(px, py + 0.92, pz, `-${Math.max(1, Math.round(x))}`, 'enemy');
    this.cb.sfx('hurt', px, pz, { vol: 0.65 });
    if (!d.ko && d.st === 'raid' && d.hp <= this.maxHpOf(d) * 0.1) {
      d.ko = { ph: 0, t: 0 };
      if (a) {
        a.guardT = 0;
        a.guardDeflectT = 0;
        a.dodgeT = 0;
      }
      v.guardT = 0;
      const vIdx = this.world.vs.indexOf(v);
      if (vIdx >= 0) {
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
    const hasStewardS3 = homeStewards.some((q) => q.sx!.lv >= SKILL_UNLOCK_LVS.s3);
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
        .filter((v) => v.sx && v.sx.st !== 'raid' && v.sx.st !== 'tower' && v.sx.hp < this.maxHpOf(v.sx))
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
      const ss_ = (x: number) => {
        const c = Math.max(0, Math.min(1, x));
        return c * c * (3 - 2 * c);
      };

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
    const ss_ = (x: number) => {
      const c = Math.max(0, Math.min(1, x));
      return c * c * (3 - 2 * c);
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
      ensureDiscipleGear(d);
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
      if (ensureDiscipleGear(v.sx)) {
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
      if (d.st !== 'raid' && d.hp < mhp * 0.35) {
        d.st = 'heal';
        this.world.abortDiscipleWork(v);
      } else if (d.st === 'heal' && d.hp > mhp * 0.98) d.st = 'home';

      const isManualControlled =
        this.world.manualControl.active && this.world.manualControl.vsIdx === idx;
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
        const nextHp = Math.min(mhp, prevHp + hl);
        totalRestored += Math.max(0, nextHp - prevHp);
        v.sx!.hp = nextHp;
      });
      if (totalRestored > 0 && hl > 0) {
        for (const h of healers) {
          this.addCombatHeal(h.d, totalRestored * (h.amt / hl));
        }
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

    this.bossHP.forEach((a, i) =>
      a.forEach((b) => {
        if (b.hp <= 0 && b.rs > 0 && --b.rs === 0) b.hp = this.IS[i].hp * this.st.m[i];
      })
    );
    this.MN.forEach((a, i) =>
      a.forEach((m) => {
        if (m.hp <= 0 && m.rs > 0 && --m.rs === 0) m.hp = m.mh * this.st.m[i];
      })
    );
    this.qRefillSec = 0;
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

    const bonusTicketChance = Math.min(
      SKIN_TICKET_BOSS_RATES.islandBonusMaxChance,
      i * SKIN_TICKET_BOSS_RATES.islandBonusPerZone +
        (this.st.wt || 0) * SKIN_TICKET_BOSS_RATES.islandBonusPerWorldTier
    );
    const ticketDrop =
      SKIN_TICKET_BOSS_RATES.islandBase +
      ((i >= 1 || (this.st.wt || 0) > 0) && Math.random() < bonusTicketChance ? 1 : 0);
    this.addSkinTickets(ticketDrop);

    const scrollDrop = 1 + ((i >= 1 || (this.st.wt || 0) > 0) && Math.random() < 0.35 ? 1 : 0);
    this.addLineageScrolls(scrollDrop);

    this.cb.sfx('boss_kill');
    if (this.v === 1) {
      if (firstDroppedGear) {
        this.cb.pop(
          this.IS[i].p[0],
          this.IS[i].p[2],
          `🎁 +${scrollDrop}📜 +${ticketDrop}🎫 · ${firstDroppedGear.icon} ${firstDroppedGear.name} Lv.${firstDroppedGear.lv}`
        );
      } else {
        this.cb.pop(this.IS[i].p[0], this.IS[i].p[2], `📜 +${scrollDrop} ยันต์เปลี่ยนสาย · 🎫 +${ticketDrop}`);
      }
    }
    this.cb.toast(`🐉 ล้มบอส ${this.IS[i].n} · +${scrollDrop}📜 · +${ticketDrop}🎫 · 🎁 ${dropTxt}`);
    this.cb.tk(
      `🐉 ปราบจ้าวอสูรสำเร็จ! ได้รับ +${this.IS[i].ess}🔮 +${scrollDrop}📜 +${ticketDrop}🎫 · 🎁 ${dropTxt}`,
      i
    );
    this.bossHP[i].forEach((b) => (b.rs = getBossRespawnSec(i)));
    this.recordSectProgress('boss', 1);
    this.syncZoneUnlocks(true);
    this.cb.onUiSync();
  }

  private pickReadySkill(
    cds: number[],
    lv: number,
    ln: number,
    spdScale: number,
    triggerCooldown: boolean,
    ctx?: {
      selfHpPct?: number;
      minTeamHpPct?: number;
      hasTeamAtkBuff?: boolean;
      hasSelfShield?: boolean;
      hasBoss?: boolean;
      enemyCount?: number;
      targetHpPct?: number;
      isTrainingDummy?: boolean;
    }
  ): LineageSkillDef | null {
    if (ln < 0) return null;
    const kit = LINEAGE_KITS[ln];
    if (!kit) return null;
    const canCast = (idx: number): boolean => {
      const sk = kit.actives[idx];
      return Boolean(sk && lv >= sk.unlockLv && (cds[idx] || 0) <= 0);
    };
    const commit = (idx: number): LineageSkillDef => {
      const sk = kit.actives[idx];
      if (triggerCooldown) {
        cds[idx] = sk.cd * Math.max(0.52, Math.min(1.25, spdScale));
      }
      return sk;
    };

    // 1) Training dummy: showcase unlocked skills sequentially (1 -> 2 -> 3 -> Ult)
    if (ctx?.isTrainingDummy) {
      for (const idx of [0, 1, 2, 3]) {
        if (canCast(idx)) return commit(idx);
      }
      return null;
    }

    const selfHpPct = ctx?.selfHpPct ?? 1;
    const minTeamHpPct = ctx?.minTeamHpPct ?? selfHpPct;
    const enemyCount = ctx?.enemyCount ?? 1;
    const targetHpPct = ctx?.targetHpPct ?? 1;
    const hasBoss = Boolean(ctx?.hasBoss);
    const hasTeamAtkBuff = Boolean(ctx?.hasTeamAtkBuff);
    const hasSelfShield = Boolean(ctx?.hasSelfShield);

    // 2) Emergency Heal / Shield when self or squad HP drops
    if (minTeamHpPct < 0.75 || selfHpPct < 0.65) {
      if (canCast(3)) {
        const ult = kit.actives[3];
        if ((minTeamHpPct < 0.58 && (ult.teamHealPct || 0) > 0) || (selfHpPct < 0.45 && (ult.selfHealPct || 0) > 0)) {
          return commit(3);
        }
      }
      for (const idx of [1, 0, 2]) {
        if (!canCast(idx)) continue;
        const sk = kit.actives[idx];
        const healsAlly = minTeamHpPct < 0.78 && (sk.teamHealPct || 0) > 0;
        const healsSelf = selfHpPct < 0.68 && ((sk.selfHealPct || 0) > 0 || ((sk.shieldSec || 0) > 0 && !hasSelfShield));
        if (healsAlly || healsSelf) return commit(idx);
      }
    }

    // 3) Team ATK Buff opener before heavy burst when facing boss, group, or healthy enemy
    if (!hasTeamAtkBuff && (hasBoss || enemyCount >= 2 || targetHpPct >= 0.45)) {
      for (const idx of [2, 1, 0]) {
        if (canCast(idx) && (kit.actives[idx].teamAtkBuffSec || 0) > 0) {
          return commit(idx);
        }
      }
    }

    // 4) Ultimate timing: unleash on Boss, multi-enemy crowd, or healthy target; avoid wasting on near-dead single mob or full-HP heal Ult
    if (canCast(3)) {
      const ult = kit.actives[3];
      const isMajorTeamHeal = (ult.teamHealPct || 0) >= 0.2;
      const healNeeded = minTeamHpPct < 0.86 || (hasBoss && !hasTeamAtkBuff && (ult.teamAtkBuffSec || 0) > 0);
      const worthBurst = hasBoss || enemyCount >= 2 || targetHpPct >= 0.45;
      if (worthBurst && (!isMajorTeamHeal || healNeeded)) {
        return commit(3);
      }
    }

    // 5) Active rotation: heavy-to-light (3 -> 2 -> 1) against Boss or 3+ enemies, otherwise clean 1 -> 2 -> 3 flow
    const order = hasBoss || enemyCount >= 3 ? [2, 1, 0] : [0, 1, 2];
    for (const idx of order) {
      if (!canCast(idx)) continue;
      // Don't burn skill 3 on a dying solo minion when 1/2 are just on cooldown unless target still has >= 30% HP
      if (idx === 2 && !hasBoss && enemyCount <= 1 && targetHpPct < 0.25) continue;
      return commit(idx);
    }

    return null;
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
    const i = d.isl;
    if (i < 0 || i >= this.IS.length) return;
    v.lastCombatAt = this.frTime;
    const mn = this.MN[i].filter((m) => m.hp > 0);
    const bs = this.bossHP[i].filter((b) => b.hp > 0);
    if (!mn.length && !bs.length) return;

    const mult = this.getExpMult();
    const gv = this.IS[i].gv;
    const sup = raiders.reduce((n, r) => n + (r.sx?.ln === 3 ? 1 : r.sx?.ln === 9 ? 0.5 : 0), 0);
    const art = raiders.filter((r) => r.sx?.ln === 4 || r.sx?.ln === 5 || r.sx?.ln === 8).length;
    const buf = 1 + Math.min(0.4, 0.08 * sup);
    const teamAtkBuff = raiders.some((r) => (r.teamAtkBuffT || 0) > 0) ? 1.28 : 1;

    const wProf = getWeaponCombatProfile(d);
    const catPerk = getWeaponCategoryPerk(getDiscipleWeaponCategory(d));
    const s = this.getEffectiveStats(d);
    const spdVal = Math.max(0, s[3] || 0);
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
      this.bfCritBonus(d) +
      0.04 * Math.max(0, d.t || 0) +
      (activeSkill?.critBonus || 0) +
      (chargedSpecial ? (chargedSpecial.critBonus || 0) + 0.22 : 0);
    const isCrit =
      !!(d.jb && d.jb > 0 && d.jb-- > 0) ||
      !!activeSkill?.guaranteeCrit ||
      !!chargedSpecial?.guaranteeCrit ||
      Math.random() < critChance;
    const critMul = (d.ln === 0 || d.ln === 11 ? 2.15 : d.ln === 10 ? 2.05 : 1.85) + catPerk.critDmgAdd;
    const moveMul = activeSkill
      ? activeSkill.mul
      : chargedSpecial
      ? chargedSpecial.mul * 1.45 * wProf.dmgMul * catPerk.basicDmgMul * (chargeStepDmgRatio ?? 1)
      : (MV[moveId]?.k || 1) * (isFinisher ? 1.25 : 1) * wProf.dmgMul * catPerk.basicDmgMul;
    const combatAtk = activeSkill ? this.getSkillPowerStat(d, s) : this.getCombatAtkStat(d, s);
    const baseVal =
      combatAtk *
      buf *
      teamAtkBuff *
      this.bfm(d) *
      moveMul *
      (isCrit ? critMul : 1);

    // Weapon-based & สายช่าง basic attack repair/heal
    if (!activeSkill && !chargedSpecial) {
      const selfHealBase = (wProf.selfHealPct || 0) + (d.ln === 5 ? 0.025 : 0);
      if (selfHealBase > 0) {
        const mhp = this.maxHpOf(d);
        const gain = mhp * selfHealBase * catPerk.healMul;
        const actualGain = Math.min(Math.max(0, mhp - d.hp), gain);
        d.hp = Math.min(mhp, d.hp + gain);
        if (actualGain > 0) this.addCombatHeal(d, actualGain);
      }
      const teamHealBase = (wProf.teamHealPct || 0) + catPerk.teamHealOnHitPct + (d.ln === 5 ? 0.02 : 0);
      if (teamHealBase > 0 && raiders.length) {
        let lowest: VillagerEntity | null = null;
        let lowestRatio = 1.01;
        for (const r of raiders) {
          const rd = r.sx;
          if (!rd || rd.ko) continue;
          const rMax = Math.max(1, this.maxHpOf(rd));
          const ratio = rd.hp / rMax;
          if (ratio < lowestRatio) {
            lowestRatio = ratio;
            lowest = r;
          }
        }
        if (lowest?.sx && lowestRatio < 0.995) {
          const lmhp = this.maxHpOf(lowest.sx);
          const gain = lmhp * teamHealBase * catPerk.healMul;
          const actualGain = Math.min(Math.max(0, lmhp - lowest.sx.hp), gain);
          lowest.sx.hp = Math.min(lmhp, lowest.sx.hp + gain);
          if (actualGain > 0) this.addCombatHeal(d, actualGain);
        }
      }
    }

    // Apply utility effects from active skills or weapon charged specials (only once per charged combo)
    const utilSrc = activeSkill || (applyChargeUtility ? chargedSpecial : null);
    if (utilSrc) {
      if (utilSrc.selfHealPct) {
        const mhp = this.maxHpOf(d);
        const heal = mhp * utilSrc.selfHealPct * catPerk.healMul;
        const actualHeal = Math.min(Math.max(0, mhp - d.hp), heal);
        d.hp = Math.min(mhp, d.hp + heal);
        if (actualHeal > 0) this.addCombatHeal(d, actualHeal);
        if (heal >= 1) this.cb.pop(v.m.position.x, v.m.position.z, `💚+${Math.round(heal)}`);
      }
      if (utilSrc.teamHealPct) {
        let totalHealed = 0;
        for (const r of raiders) {
          const rd = r.sx;
          if (!rd || rd.ko) continue;
          const mhp = this.maxHpOf(rd);
          const gain = mhp * utilSrc.teamHealPct * catPerk.healMul;
          const actualGain = Math.min(Math.max(0, mhp - rd.hp), gain);
          rd.hp = Math.min(mhp, rd.hp + gain);
          totalHealed += actualGain;
        }
        if (totalHealed > 0) this.addCombatHeal(d, totalHealed);
        if (totalHealed >= 1) this.cb.pop(v.m.position.x, v.m.position.z, `💚 ฮีลทีม +${Math.round(utilSrc.teamHealPct * catPerk.healMul * 100)}%`);
      }
      if (utilSrc.shieldSec) {
        v.shieldT = Math.max(v.shieldT || 0, utilSrc.shieldSec);
        this.cb.pop(v.m.position.x, v.m.position.z, chargedSpecial ? '🛡️ เกราะอาวุธ' : '🛡️ เกราะกายา');
      }
      if (utilSrc.teamAtkBuffSec) {
        for (const r of raiders) {
          if (r.sx && !r.sx.ko) {
            r.teamAtkBuffT = Math.max(r.teamAtkBuffT || 0, utilSrc.teamAtkBuffSec);
          }
        }
        v.teamAtkBuffT = Math.max(v.teamAtkBuffT || 0, utilSrc.teamAtkBuffSec);
        this.cb.pop(v.m.position.x, v.m.position.z, '🔥 บัฟทีม +28%');
      }
    }

    const hits = chargedSpecial ? (chargeStepDmgRatio != null ? 1 : Math.max(1, chargedSpecial.hits || 1)) : 1;
    const hitPrefix = isCrit ? '💥' : activeSkill ? activeSkill.icon : chargedSpecial ? chargedSpecial.icon : isFinisher ? '⚔️' : '';
    const dmgStyle: 'crit' | 'skill' | 'player' =
      isCrit ? 'crit' : activeSkill?.slot === 'ult' || !!chargedSpecial ? 'skill' : 'player';

    const armorPen = Math.min(0.65, catPerk.armorPenPct + (chargedSpecial ? 0.25 : 0));
    const zoneScale = this.st.m[i] || 1;
    const hitMinion = mn.length > 0 && (d.fm || !bs.length);
    if (hitMinion) {
      let pk = 0;
      const onMinionKill = (mIdx: number) => {
        pk++;
        this.recordSectProgress('slay', 1);
        const isElite = (mIdx & 1) === 1;
        this.grantDiscipleExp(v, 3.5 * (i + 1) * (1 + 0.08 * Math.max(0, d.t || 0)));
        for (const rv of this.world.vs) {
          if (rv.sx && rv.sx.st === 'raid' && rv.sx.isl === i && !rv.sx.ko) {
            this.advanceDiscipleQuest(rv, 'kill', 1, i);
          }
        }
        if (isElite && i >= 1 && Math.random() < 0.08) {
          this.st.es += 1;
        }
        const gearDropChance = Math.min(
          isElite ? 0.56 : 0.28,
          (isElite ? 0.34 : 0.15) * Math.min(1.8, this.dmul())
        );
        if (Math.random() < gearDropChance) {
          const zMin = zoneUnlockLv(i);
          const zMax = Math.max(zMin, zoneUnlockLv(i + 1) - 1);
          const dropGear = rollMonsterDropGear({
            monsterLvMin: zMin,
            monsterLvMax: zMax,
            rank: isElite ? 'elite' : 'normal',
            zoneIdx: i,
            worldTier: this.st.wt || 0,
            focusLineage: d.ln >= 0 ? d.ln : null,
          });
          const res = this.autoLootAndEquipGear(dropGear, v, { silent: false });
          if (res.upgraded) {
            if (dropGear.rarity >= 2) {
              this.cb.toast(
                `⬆️ ${res.equippedName} สวม${GEAR_SLOT_SHORT[dropGear.slot]}ใหม่ ${dropGear.icon} ${dropGear.name} [${GEAR_RARITY_NAME[dropGear.rarity]} Lv.${dropGear.lv}]!`
              );
            }
            this.cb.tk(
              `⬆️ ${res.equippedName} สวมดรอป ${dropGear.icon} ${dropGear.name} [${GEAR_RARITY_NAME[dropGear.rarity]} Lv.${dropGear.lv}]`,
              i
            );
          } else if (this.v === 1) {
            this.cb.pop(v.m.position.x, v.m.position.z, `${dropGear.icon} +${res.soldCoins}🪙`);
          }
          this.cb.onUiSync();
        }
      };

      const hx = (0.75 + i * 1.1) * (1 + 0.08 * Math.max(0, d.t || 0)) * mult * 0.1 * (d.bf ? (d.bf.k === 2 ? 1.25 : 1) * (d.bf.cam ? 1.15 : 1) : 1);
      this.grantDiscipleExp(v, hx);
      this.cb.addGems(gv * 0.0025 * this.gmul());
      let rem = baseVal;
      const hitList: { k: number; amt: number }[] = [];
      const mPosByK = new Map<number, { x: number; z: number }>();
      for (const mm of this.mnm) {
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
      const getMinionDefMit = (mIdx: number): number => {
        const isElite = (mIdx & 1) === 1;
        const minionDef = ((isElite ? 22 : 12) + i * 16) * zoneScale;
        const effDef = minionDef * (1 - armorPen);
        return 450 / (450 + effDef * 0.6);
      };
      const aoeCap = chargedSpecial
        ? Math.max(catPerk.aoeMinTargets, chargedSpecial.aoeTargets + catPerk.aoeExtraTargets)
        : activeSkill
        ? (activeSkill.maxTargets || 1) > 1
          ? (activeSkill.maxTargets || 1) + catPerk.aoeExtraTargets
          : 1
        : Math.max(catPerk.aoeMinTargets, d.ln === 2 || d.ln === 7 ? 3 : 1, wProf.aoeTargets + catPerk.aoeExtraTargets);
      const aoeRatio = chargedSpecial ? chargedSpecial.aoeRatio : activeSkill ? 0.85 : wProf.aoeRatio;

      if (aoeCap > 1) {
        let n = 0;
        const x = rem * aoeRatio;
        rem = 0;
        for (let oi = 0; oi < ordered.length; oi++) {
          const m = ordered[oi];
          if (n >= aoeCap) break;
          if (m.hp <= 0) continue;
          if (!isInAoeRange(m.k, n === 0)) continue;
          n++;
          const execMul = d.ln === 11 && m.hp < m.mh * 0.45 ? 1.25 : 1;
          const strikeDmg = Math.max(1, x * execMul * getMinionDefMit(m.k));
          const dealt = Math.min(m.hp, strikeDmg);
          hitList.push({ k: m.k, amt: dealt });
          m.lastCombatT = this.frTime;
          if (strikeDmg >= m.hp) {
            m.hp = 0;
            m.rs = getMinionRespawnSec(i);
            onMinionKill(m.k);
          } else m.hp -= strikeDmg;
        }
      }
      for (let oi = 0; oi < ordered.length; oi++) {
        const m = ordered[oi];
        if (rem <= 0) break;
        if (m.hp <= 0) continue;
        if (!isInAoeRange(m.k, oi === 0)) continue;
        const execMul = d.ln === 11 && m.hp < m.mh * 0.45 ? 1.25 : 1;
        const defMit = getMinionDefMit(m.k);
        const strikeDmg = Math.max(1, rem * execMul * defMit);
        const dealt = Math.min(m.hp, strikeDmg);
        hitList.push({ k: m.k, amt: dealt });
        m.lastCombatT = this.frTime;
        if (strikeDmg >= m.hp) {
          rem = Math.max(0, rem - m.hp / Math.max(0.05, execMul * defMit));
          m.hp = 0;
          m.rs = getMinionRespawnSec(i);
          onMinionKill(m.k);
        } else {
          m.hp -= strikeDmg;
          rem = 0;
        }
      }

      let minionDmgSum = 0;
      for (const h of hitList) {
        if (h.amt <= 0) continue;
        minionDmgSum += h.amt;
        const mm = this.mnm.find((x) => x.userData.i === i && x.userData.k === h.k);
        if (mm) {
          mm.userData.hurtT = chargedSpecial && applyChargeUtility ? 0.34 : 0.2;
          const perHit = Math.max(1, Math.round(h.amt / hits));
          for (let hi = 0; hi < hits; hi++) {
            const xOff = hits > 1 ? (hi - (hits - 1) * 0.5) * 0.22 : 0;
            const yOff = hi * 0.22;
            this.cb.dmg(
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
        this.addCombatDmg(d, minionDmgSum);
        if (d.ln === 10 && !d.ko) {
          const lsMhp = this.maxHpOf(d);
          const lsGain = minionDmgSum * 0.06;
          const actualLs = Math.min(Math.max(0, lsMhp - d.hp), lsGain);
          d.hp = Math.min(lsMhp, d.hp + lsGain);
          if (actualLs > 0) this.addCombatHeal(d, actualLs);
        }
        const fst = this.mnm.find((x) => x.userData.i === i && x.userData.k === hitList[0]?.k);
        const hx0 = fst ? fst.position.x : this.IS[i].p[0];
        const hz0 = fst ? fst.position.z : this.IS[i].p[2];
        this.cb.sfx(isCrit ? 'crit' : 'hit', hx0, hz0, { vol: isCrit ? 0.88 : 0.62 });
      }
      if (pk) {
        for (const r of raiders) r.lastCombatAt = this.frTime;
        if (v.av2) v.av2.postCombatPauseT = Math.max(v.av2.postCombatPauseT || 0, 1.05);
        this.cb.sfx('kill', v.m.position.x, v.m.position.z, { vol: 0.82 });
      }
    } else if (bs.length) {
      const sortedBs = [...bs].sort((a, b) => a.hp - b.hp);
      const bossTarget = sortedBs[0];
      const weaponBossMul = (chargedSpecial?.bossMul || (!activeSkill ? wProf.bossMul : undefined) || 1) * catPerk.bossMul;
      const passiveBossMul = d.ln === 6 ? 1.2 : 1;
      const bossMaxHp = Math.max(1, this.IS[i].hp * zoneScale);
      const execMul = d.ln === 11 && bossTarget.hp < bossMaxHp * 0.45 ? 1.25 : 1;
      const bossDef = (32 + i * 28) * zoneScale;
      const effBossDef = bossDef * (1 - armorPen);
      const bossDefMit = 450 / (450 + effBossDef * 0.6);
      const dm = Math.max(
        1,
        baseVal *
          (activeSkill?.bossMul || 1) *
          weaponBossMul *
          passiveBossMul *
          execMul *
          bossDefMit *
          (d.t >= 4 ? 1.2 : 1) *
          (1 + 0.05 * raiders.length) *
          (1 + Math.min(0.4, 0.1 * art))
      );
      const dealtBoss = Math.min(Math.max(0, bossTarget.hp), dm);
      bossTarget.hp -= dm;
      bossTarget.lastCombatT = this.frTime;
      this.addCombatDmg(d, dealtBoss);
      if (d.ln === 10 && dealtBoss > 0 && !d.ko) {
        const lsMhp = this.maxHpOf(d);
        const lsGain = dealtBoss * 0.06;
        const actualLs = Math.min(Math.max(0, lsMhp - d.hp), lsGain);
        d.hp = Math.min(lsMhp, d.hp + lsGain);
        if (actualLs > 0) this.addCombatHeal(d, actualLs);
      }
      const bossMesh = this.bms.find((b) => b.userData.i === i);
      if (bossMesh) bossMesh.userData.hurtT = chargedSpecial && applyChargeUtility ? 0.32 : 0.2;
      const bx0 = bossMesh ? bossMesh.position.x : this.IS[i].p[0];
      const by0 = bossMesh ? bossMesh.position.y + 1.45 : this.IS[i].p[1] + 2.3;
      const bz0 = bossMesh ? bossMesh.position.z : this.IS[i].p[2];
      this.cb.sfx(isCrit ? 'crit' : 'hit', bx0, bz0, { vol: isCrit ? 0.92 : 0.68 });
      const perHitBoss = Math.max(1, Math.floor(dm / hits));
      for (let hi = 0; hi < hits; hi++) {
        const xOff = hits > 1 ? (hi - (hits - 1) * 0.5) * 0.26 : 0;
        const yOff = hi * 0.24;
        this.cb.dmg(
          bx0 + xOff,
          by0 + yOff,
          bz0,
          `${hi === 0 ? hitPrefix : ''}${perHitBoss.toLocaleString('en')}`,
          dmgStyle
        );
      }
      this.grantDiscipleExp(v, (1.2 + i * 1.4) * (1 + 0.08 * Math.max(0, d.t || 0)) * mult * 0.1 * this.bfExpMul(d));
      this.cb.addGems(gv * 0.0025 * this.gmul());

      if (this.bossHP[i].every((b) => b.hp <= 0 && b.rs === 0)) {
        for (const r of raiders) {
          r.lastCombatAt = this.frTime;
          if (r.av2) r.av2.postCombatPauseT = Math.max(r.av2.postCombatPauseT || 0, 1.55);
        }
        this.handleBossDefeated(i);
      }
    }
  }

  public manualWarpDisciple(
    vsIdx: number,
    dest: 'sect' | 'raid' | 'tower',
    zoneIdx?: number
  ): { ok: boolean; msg?: string } {
    const v = this.world.vs[vsIdx];
    const d = v?.sx;
    if (!v || v.wk || !d) return { ok: false, msg: 'ไม่พบศิษย์ที่เลือก' };
    if (d.ko) return { ok: false, msg: '🤕 ศิษย์กำลังบาดเจ็บ รอฟื้นตัวสักครู่' };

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

  public frStep(dt: number): void {
    this.frTime += dt;
    const k = this.frTime;
    this.FAR = this.cb.getUz() > 1.72 ? 1 : 0;
    const on = this.cb.getRun();
    const pz = this.cb.getPaused();
    const main = this.cb.getMain();

    const showSect = on ? this.v !== 1 : true;
    const showMonster = on && this.v === 1;
    const showArena = on ? this.v !== 1 : true;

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
    const zoneTeam = this.IS.map((isl, zi) => {
      const members = zoneAllRaiders[zi] || [];
      let sx = 0;
      let sz = 0;
      let wounded: VillagerEntity | null = null;
      let lowestRatio = 0.86;
      let minHpRatio = 1;
      let hasAtkBuff = false;
      for (const r of members) {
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
      const cx = members.length ? sx / members.length : isl.p[0];
      const cz = members.length ? sz / members.length : isl.p[2];
      const focusMinion =
        this.mnm
          .filter((b) => b.userData.i === zi && this.MN[zi][b.userData.k].hp > 0)
          .sort((aM, bM) => {
            const mA = this.MN[zi][aM.userData.k];
            const mB = this.MN[zi][bM.userData.k];
            if (Math.abs(mA.hp - mB.hp) > 0.5) return mA.hp - mB.hp;
            return Math.hypot(aM.position.x - cx, aM.position.z - cz) - Math.hypot(bM.position.x - cx, bM.position.z - cz);
          })[0] || null;
      return { cx, cz, count: members.length, wounded, focusMinion, minHpRatio, hasAtkBuff };
    });
    const zoneSlot = this._zoneSlot;
    const mcStep = this.world.manualControl;
    if (mcStep.active && !pz) {
      if (mcStep.dashT > 0) mcStep.dashT = Math.max(0, mcStep.dashT - dt);
      if (mcStep.dashCd > 0) mcStep.dashCd = Math.max(0, mcStep.dashCd - dt);
      if (mcStep.reqAtkT > 0) mcStep.reqAtkT = Math.max(0, mcStep.reqAtkT - dt);
      if (mcStep.reqSkillT > 0) mcStep.reqSkillT = Math.max(0, mcStep.reqSkillT - dt);
      if (mcStep.reqGuardT > 0) mcStep.reqGuardT = Math.max(0, mcStep.reqGuardT - dt);
      if (mcStep.sectSwingT > 0) mcStep.sectSwingT = Math.max(0, mcStep.sectSwingT - dt);
    }
    for (const v of this.world.vs) {
      if (!pz) {
        if (v.atkMove) {
          v.atkMove.t -= dt;
          if (v.atkMove.t <= 0) v.atkMove = null;
        }
        if (v.skCds && v.sx?.st !== 'tower') {
          for (let si = 0; si < 4; si++) {
            if (v.skCds[si] > 0) v.skCds[si] = Math.max(0, v.skCds[si] - dt);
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
        const isManualSect = mcSect.active && mcSect.vsIdx === homeIdx && !d.ko;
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
        if (this.FAR) {
          a.grp.visible = false;
          const lg = this.lodOf(a, d.ln < 0 ? 0xf4e8d0 : LN[d.ln].c);
          lg.visible = v.m.visible;
          lg.position.copy(pm);
          lg.rotation.y = v.m.rotation.y;
          continue;
        }
        if (a.lod) a.lod.visible = false;
        a.grp.visible = v.m.visible;
        a.grp.position.copy(pm);
        a.grp.rotation.set(0, v.m.rotation.y, 0);
        if (a.bar) a.bar.visible = false;

        if (isManualSect && v.m.visible) {
          this.toolOf(a, '');
          if (a.carryGrp) a.carryGrp.visible = false;
          if (a.sw) a.sw.visible = true;
          const atkSpdM = getDiscipleAttackSpeed(d);
          const wProfM = getWeaponCombatProfile(d);
          const defProfM = this.getDiscipleDefenseProfile(d);
          const animGroupM = getWeaponAnimGroup(d);
          const shoulderXM = Math.abs(a.arm[1]?.position.x || 0.26);
          const nearDummy = this.world.bl
            .filter((b) => b.t === 3 && !b.dead)
            .sort((bA, bB) => Math.hypot(bA.x - pm.x, bA.z - pm.z) - Math.hypot(bB.x - pm.x, bB.z - pm.z))[0];
          const dummyDist = nearDummy ? Math.hypot(nearDummy.x - pm.x, nearDummy.z - pm.z) : Infinity;

          if (!pz) {
            a.swt = Math.max(0, (a.swt || 0) - dt);
            a.cd = Math.max(0, (a.cd || 0) - dt);
            if (mcSect.dashT > 0 && Math.random() < dt * 18) {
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
            if (mcSect.reqGuardT > 0 && (a.guardT || 0) <= 0 && (a.guardCd || 0) <= 0 && (a.swt || 0) <= 0 && !a.chargeSeq) {
              mcSect.reqGuardT = 0;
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
              const gCol = d.ln === 1 ? 0xffd24c : 0x6ce8ff;
              this.world.fx.guardBarrier(pm.x, pm.y, pm.z, gCol, v.m.rotation.y, defProfM.guardDur, `g:${homeIdx}`);
              this.cb.sfx('guard_cast', pm.x, pm.z, { vol: 0.72, pitch: 1.05 });
              this.cb.pop(pm.x, pm.z, '🛡️ ตั้งท่าป้องกัน!');
            } else if (a.chargeSeq && (a.swt || 0) <= 0) {
              const spec = wProfM.specialAttack;
              const nextIdx = (a.chargeStepIdx ?? 0) + 1;
              if (nextIdx < a.chargeSeq.length) {
                const step = a.chargeSeq[nextIdx] as ChargedComboStep;
                const M = MV[step.moveId];
                a.chargeStepIdx = nextIdx;
                a.combo = step.moveId;
                a.pendingSkill = null;
                a.pendingCharge = true;
                a.swD = a.swt = M.d * atkSpdM.animScale * step.durMul;
                a.cd = a.swt * 0.65;
                a.drawn = 0;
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
              }
            } else if (mcSect.reqSkillT > 0 && (a.swt || 0) <= 0 && !a.chargeSeq) {
              mcSect.reqSkillT = 0;
              const kit = d.ln >= 0 ? LINEAGE_KITS[d.ln] : null;
              const sk = kit?.actives[mcSect.reqSkillIdx];
              const cds = (v.skCds ||= [0, 0, 0, 0]);
              if (sk && d.ln >= 0 && d.lv >= sk.unlockLv && (cds[mcSect.reqSkillIdx] || 0) <= 0) {
                cds[mcSect.reqSkillIdx] = sk.cd * Math.max(0.52, Math.min(1.25, atkSpdM.skillCdScale));
                const M = MV[sk.moveId];
                a.combo = sk.moveId;
                a.pendingSkill = sk;
                a.pendingCharge = false;
                a.swD = a.swt = M.d * atkSpdM.animScale * this.skillDurationMul(d.ln, sk);
                a.cd = a.swt * 0.65;
                a.drawn = 0;
                mcSect.aimYaw = dummyDist <= 3.6 && nearDummy ? Math.atan2(nearDummy.x - pm.x, nearDummy.z - pm.z) : v.m.rotation.y;
                v.atkMove = {
                  name: sk.name,
                  t: Math.max(a.swt + 0.25, 0.8),
                  hv: sk.slot === 's3' || sk.slot === 'ult',
                  skillSlot: sk.slot,
                };
                if (sk.slot === 'ult' || sk.slot === 's3') {
                  const auraCol = a.wFxColor ?? getWeaponFxColor(d) ?? (d.ln >= 0 ? LN[d.ln].c : 0xffe07a);
                  this.world.fx.ultimateAura(
                    pm.x,
                    pm.y,
                    pm.z,
                    auraCol,
                    sk.slot === 'ult' ? 'ult' : 's3',
                    mcSect.aimYaw,
                    Math.max(0.9, a.swt + 0.3),
                    `u:${homeIdx}`
                  );
                  if (sk.slot === 'ult') this.cb.sfx('charge_ready', pm.x, pm.z, { vol: 0.72, pitch: 1.08 });
                }
              }
            } else if (mcSect.reqAtkT > 0 && (a.swt || 0) <= 0 && (a.cd || 0) <= 0 && !a.chargeSeq) {
              mcSect.reqAtkT = 0;
              mcSect.aimYaw = dummyDist <= 3.6 && nearDummy ? Math.atan2(nearDummy.x - pm.x, nearDummy.z - pm.z) : v.m.rotation.y;
              if ((a.chg || 0) >= atkSpdM.chargeStacks) {
                a.chg = 0;
                const spec = wProfM.specialAttack;
                const chain = pickChargedComboChain(spec.choreo);
                const first = chain[0];
                const M = MV[first.moveId];
                a.chargeSeq = chain;
                a.chargeStepIdx = 0;
                a.combo = first.moveId;
                a.pendingSkill = null;
                a.pendingCharge = true;
                a.swD = a.swt = M.d * atkSpdM.animScale * first.durMul;
                a.cd = a.swt * 0.65;
                a.drawn = 0;
                v.atkMove = {
                  name: `${spec.icon} [1/${chain.length}] ${spec.name}`,
                  t: Math.max(a.swt + 0.25, 0.8),
                  hv: true,
                  isCharged: true,
                };
              } else {
                if (!a.ch || (a.ci || 0) >= a.ch.length) {
                  a.ch = pickWeaponCombo(d);
                  a.ci = 0;
                }
                const id = a.ch[a.ci!++];
                const M = MV[id];
                a.combo = id;
                a.pendingSkill = null;
                a.pendingCharge = false;
                a.swD = a.swt = M.d * atkSpdM.animScale * 0.84;
                a.cd = a.swt * 0.58;
                a.drawn = 0;
                v.atkMove = {
                  name: wProfM.moves[id] || (LN_MOVES[d.ln] || LN_MOVES[-1])[id] || 'โจมตี',
                  t: Math.max(a.swt + 0.2, 0.65),
                  hv: id === 2 || id === 4 || id === 5,
                };
              }
            }

            if ((a.swt || 0) > 0) {
              const pp = 1 - (a.swt || 0) / Math.max(0.08, a.swD || 0.4);
              const activeStep = a.pendingCharge && a.chargeSeq ? (a.chargeSeq[a.chargeStepIdx ?? 0] as ChargedComboStep | undefined) : undefined;
              const activeChoreo = activeStep ? activeStep.choreo : wProfM.specialAttack.choreo;
              const hitAt = this.hitPeakOf(a.combo || 0, animGroupM, d.ln, a.pendingSkill?.slot, !!a.pendingCharge, activeChoreo);
              if (pp >= hitAt && !a.drawn) {
                a.drawn = 1;
                if (!a.pendingCharge && !a.pendingSkill) {
                  a.chg = Math.min(atkSpdM.chargeStacks, (a.chg || 0) + 1);
                } else if (a.pendingCharge && !a.chargeSeq) {
                  a.chg = 0;
                  a.pendingCharge = false;
                }
                const yawHit = mcSect.aimYaw ?? v.m.rotation.y;
                const hitDummy = dummyDist <= 3.2 && nearDummy ? nearDummy : null;
                if (hitDummy?.in?.userData) hitDummy.in.userData.hit = 0.28;
                const txHit = hitDummy ? hitDummy.x : pm.x + Math.sin(yawHit) * 1.5;
                const tzHit = hitDummy ? hitDummy.z : pm.z + Math.cos(yawHit) * 1.5;
                const col = ti ? TC[ti] : d.ln >= 0 ? LN[d.ln].c : 0xffe07a;
                if (a.pendingCharge) {
                  this.emitChargedWeaponFx(d, a, pm.x, pm.y, pm.z, txHit, pm.y + 0.08, tzHit, yawHit, { ...wProfM.specialAttack, choreo: activeChoreo }, false);
                } else {
                  this.emitCombatFx(d, a, pm.x, pm.y, pm.z, txHit, pm.y + 0.08, tzHit, yawHit, a.combo || 0, col, a.pendingSkill, false);
                }
              }
            }
          }

          if ((a.guardT || 0) > 0) {
            this.world.fx.syncGuardBarrier(`g:${homeIdx}`, pm.x, pm.y, pm.z);
          }
          this.world.fx.syncUltimateAura(`u:${homeIdx}`, pm.x, pm.y, pm.z, dt);

          const isCombatPose = (a.swt || 0) > 0 || (a.guardT || 0) > 0;
          if (isCombatPose) {
            const brM = Math.sin(k * 2.6 + homeIdx);
            const qM = {
              lx: u.leg ? u.leg[0].rotation.x : 0,
              rx: u.leg ? u.leg[1].rotation.x : 0,
              a0: -0.25,
              a1: -0.45,
              wr: 1.35,
              tw: 0,
              ln: 0.14,
              y: 0,
              az0: -0.14,
              az1: 0.14,
              ay0: 0,
              ay1: 0,
              swy: animGroupM === 'shield' ? -Math.PI * 0.5 : 0,
              swz: 0,
              ea0: -0.28,
              ea1: -0.32,
            };
            this.guardPose(animGroupM, brM, qM, d.ln, wProfM.style, shoulderXM);
            if ((a.swt || 0) > 0) {
              const pp = 1 - (a.swt || 0) / Math.max(0.08, a.swD || 0.4);
              const activeStep = a.pendingCharge && a.chargeSeq ? (a.chargeSeq[a.chargeStepIdx ?? 0] as ChargedComboStep | undefined) : undefined;
              const activeChoreo = activeStep ? activeStep.choreo : wProfM.specialAttack.choreo;
              this.swp(a.combo || 0, pp, qM, animGroupM, d.ln, a.pendingSkill?.slot, wProfM.style, !!a.pendingCharge, activeChoreo, shoulderXM);
            } else if ((a.guardT || 0) > 0) {
              const gU = 1 - (a.guardT || 0) / Math.max(0.2, a.guardDur || 1.0);
              this.defenseGuardPose(animGroupM, gU, brM, k, qM, d.ln, a.guardDeflectT || 0, wProfM.style, shoulderXM);
            }
            if (v._mv && u.leg) {
              qM.lx = u.leg[0].rotation.x;
              qM.rx = u.leg[1].rotation.x;
            }
            const R = [qM.lx, qM.rx, qM.a0, qM.a1, qM.wr, qM.tw, qM.ln, qM.y, qM.az0, qM.az1, qM.ay0, qM.ay1, qM.swy, qM.swz, qM.ea0, qM.ea1];
            const Z = a.pz && a.pz.length === 16 ? a.pz : (a.pz = R.slice());
            const kz = 1 - Math.exp(-26 * dt);
            for (let j = 0; j < 16; j++) Z[j] += (R[j] - Z[j]) * kz;
            this.applyRigPose(a, Z);
            if (a.cp) {
              a.cpk = (a.cpk || 0) + (0.34 - (a.cpk || 0)) * Math.min(1, dt * 8);
              a.cp.rotation.x = 0.1 + a.cpk + Math.sin(k * 5.2 + homeIdx) * 0.03;
            }
            if (a.blob) {
              a.blob.visible = true;
              a.blob.position.y = 0.014;
              a.blob.scale.setScalar(0.84);
            }
            continue;
          }
          a.pz = undefined;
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
          if (a.cp) {
            const tgtCp = v._mv ? 0.28 : 0.06;
            a.cpk = (a.cpk || 0) + (tgtCp - (a.cpk || 0)) * Math.min(1, dt * 8);
            a.cp.rotation.x = 0.1 + a.cpk + Math.sin(k * (v._mv ? 5.2 : 1.6) + homeIdx) * (v._mv ? 0.04 : 0.015);
          }
          if (a.blob) {
            a.blob.visible = true;
            a.blob.position.y = 0.014;
            a.blob.scale.setScalar(0.84);
          }
          continue;
        }

        const tr = v.tr;
        if (tr && tr.t > 0 && !v._mv && !pz && v.m.visible) {
          this.toolOf(a, '');
          if (a.carryGrp) a.carryGrp.visible = false;
          if (a.sw) a.sw.visible = true;
          tr.swt = Math.max(0, tr.swt - dt);
          const prevTrJump = tr.jumpT || 0;
          tr.jumpT = Math.max(0, prevTrJump - dt);
          if (prevTrJump > 0 && tr.jumpT <= 0) {
            tr.landT = 0.22;
            if (!this.FAR) this.world.fx.jumpWind(a.grp.position.x, pm.y + 0.03, a.grp.position.z, 0xe8f7ff, 0.44, 'land');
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
                if (!this.FAR) {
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
                if (!this.FAR) {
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
                if (!this.FAR) {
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
                const sk = this.pickReadySkill((v.skCds ||= [0, 0, 0, 0]), d.lv, d.ln, atkSpdTr.skillCdScale, true, {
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
                if ((tr.jumpT || 0) <= 0.05 && (sk?.slot === 'ult' || sk?.slot === 's3')) {
                  tr.jumpDur = Math.max(0.58, Math.min(0.86, tr.swD * 1.05));
                  tr.jumpT = tr.jumpDur;
                  tr.jumpH = sk?.slot === 'ult' ? 0.5 : 0.34;
                  tr.hopCd = rnd(6.5, 10.5);
                  if (!this.FAR) {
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
                if (showSect && !this.FAR && (sk?.slot === 'ult' || sk?.slot === 's3')) {
                  const auraCol = a.wFxColor ?? getWeaponFxColor(d) ?? (ti ? TC[ti] : d.ln >= 0 ? LN[d.ln].c : 0xffe07a);
                  const isUltCast = sk.slot === 'ult';
                  const auraDur = isUltCast ? Math.max(1.28, tr.swt + 0.55) : Math.max(0.88, tr.swt + 0.3);
                  this.world.fx.ultimateAura(
                    a.grp.position.x,
                    pm.y,
                    a.grp.position.z,
                    auraCol,
                    isUltCast ? 'ult' : 's3',
                    trTargetYaw,
                    auraDur,
                    `tr:${homeIdx}`
                  );
                  if (isUltCast) {
                    this.cb.sfx('charge_ready', a.grp.position.x, a.grp.position.z, { vol: 0.64, pitch: 1.08 });
                  }
                }
                const moveName = sk ? sk.name : wProfTr.moves[id] || (LN_MOVES[d.ln] || LN_MOVES[-1])[id] || 'ร่ายกระบวนท่า';
                v.atkMove = {
                  name: moveName,
                  t: Math.max(tr.swD + 0.28, 0.82),
                  hv: sk ? sk.slot === 's3' || sk.slot === 'ult' : id === 2 || id === 4 || id === 5,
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
          a.grp.position.set(pm.x + fwdX * trLunge, pm.y + trJumpY, pm.z + fwdZ * trLunge);
          turn(v.m, trTargetYaw, dt * 12);
          a.grp.rotation.set(0, v.m.rotation.y, 0);
          if (a.blob) {
            a.blob.position.y = 0.014 - trJumpY / 0.37;
            a.blob.scale.setScalar(0.84 * Math.max(0.45, 1 - trJumpY * 0.42));
          }
          const brTr = Math.sin(k * 2.4 + this.world.vs.indexOf(v));
          const qPose = {
            lx: -0.26,
            rx: 0.28,
            a0: -0.7,
            a1: -0.92,
            wr: 1.55,
            tw: -0.18,
            ln: 0.15,
            y: -0.04,
            az0: -0.14,
            az1: 0.14,
            ay0: 0,
            ay1: 0,
            swy: 0,
            swz: 0,
            ea0: -0.28,
            ea1: -0.32,
          };
          const animGroup = getWeaponAnimGroup(d);
          const shoulderXTr = Math.abs(a.arm[1]?.position.x || 0.26);
          this.guardPose(animGroup, brTr, qPose, d.ln, wProfTrPose.style, shoulderXTr);
          if (trQj && tr.swt <= 0 && !tr.chargeHold) {
            const crouchF = Math.max(trQj.prep * 0.85, trQj.land * 0.9);
            qPose.lx = lerp(qPose.lx, -0.38, crouchF);
            qPose.rx = lerp(qPose.rx, -0.26, crouchF);
            qPose.lx = lerp(qPose.lx, -0.74 + trQj.ascent * 0.18, trQj.env);
            qPose.rx = lerp(qPose.rx, 0.48 - trQj.ascent * 0.18, trQj.env);
            qPose.a0 = lerp(qPose.a0, -0.84 + trQj.floatSway * 0.08, trQj.env);
            qPose.ea0 = lerp(qPose.ea0, -0.24, trQj.env);
            qPose.ea1 = lerp(qPose.ea1, -0.22, trQj.env);
            qPose.az0 = lerp(qPose.az0, -0.34, trQj.env) - 0.18 * trQj.land;
            qPose.az1 = lerp(qPose.az1, 0.3, trQj.env) + 0.18 * trQj.land;
            qPose.ln = lerp(qPose.ln, 0.2 + trQj.floatSway * 0.05, trQj.env) + 0.14 * trQj.prep + 0.12 * trQj.land;
            qPose.y += -0.065 * trQj.prep - 0.06 * trQj.land + trQj.floatSway * 0.02 * trQj.env;
          } else if (!trQj && (tr.landT || 0) > 0 && tr.swt <= 0 && !tr.chargeHold) {
            const ld = Math.pow(Math.sin((Math.min(0.22, tr.landT || 0) / 0.22) * Math.PI * 0.5), 1.2);
            qPose.lx = lerp(qPose.lx, -0.36, ld * 0.65);
            qPose.rx = lerp(qPose.rx, -0.24, ld * 0.65);
            qPose.y -= 0.055 * ld;
            qPose.ln += 0.12 * ld;
          }
          if (tr.swt > 0) {
            const pp = 1 - tr.swt / (tr.swD || 0.4);
            const trSkSlot = tr.pendingSkill?.slot;
            const trActiveStep = tr.pendingCharge && tr.chargeSeq ? (tr.chargeSeq[tr.chargeStepIdx ?? 0] as ChargedComboStep | undefined) : undefined;
            const trChoreo = trActiveStep ? trActiveStep.choreo : wProfTrPose.specialAttack.choreo;
            this.swp(tr.cb, pp, qPose, animGroup, d.ln, trSkSlot, wProfTrPose.style, !!tr.pendingCharge, trChoreo, shoulderXTr);
            if (trQj) {
              qPose.y = Math.min(qPose.y, 0.06);
              if (trSkSlot !== 'ult') {
                qPose.lx = lerp(qPose.lx, Math.min(qPose.lx, -0.54), trQj.env);
                qPose.rx = lerp(qPose.rx, Math.max(qPose.rx, 0.4), trQj.env);
              }
            }
            const hitAt = this.hitPeakOf(tr.cb, animGroup, d.ln, trSkSlot, !!tr.pendingCharge, trChoreo);
            if (pp >= hitAt && !tr.dr) {
              tr.dr = 1;
              if (tr.b?.in?.userData) tr.b.in.userData.hit = 0.28;
              const trSk = tr.pendingSkill;
              const bx = tr.b.x;
              const bz = tr.b.z;
              const col = ti ? TC[ti] : d.ln >= 0 ? LN[d.ln].c : 0xffffff;
              const aimYaw = Math.atan2(bx - a.grp.position.x, bz - a.grp.position.z);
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
                trHitFx = { charged: false, sk: trSk, cb: tr.cb, col, bx, bz, aimYaw, spec: wProfTrPose.specialAttack };
              }
            }
          } else if (tr.chargeHold) {
            const pChg = Math.max(0, Math.min(1, (tr.chargeT || 0) / Math.max(0.1, tr.chargeDur || 1.7)));
            this.chargePose(pChg, k, qPose, animGroup, d.ln, wProfTrPose.specialAttack.choreo, wProfTrPose.style, shoulderXTr);
          }
          const R = [
            qPose.lx,
            qPose.rx,
            qPose.a0,
            qPose.a1,
            qPose.wr,
            qPose.tw,
            qPose.ln,
            qPose.y,
            qPose.az0,
            qPose.az1,
            qPose.ay0,
            qPose.ay1,
            qPose.swy,
            qPose.swz,
            qPose.ea0,
            qPose.ea1,
          ];
          const Z = tr.pz && tr.pz.length === 16 ? tr.pz : (tr.pz = R.slice());
          const trSpinChoreo =
            tr.pendingCharge && tr.chargeSeq
              ? ((tr.chargeSeq[tr.chargeStepIdx ?? 0] as ChargedComboStep | undefined)?.choreo ?? wProfTrPose.specialAttack.choreo)
              : wProfTrPose.specialAttack.choreo;
          const trSpinning = tr.swt > 0 && this.isSpinMove(d.ln, tr.cb, tr.pendingSkill?.slot, !!tr.pendingCharge, trSpinChoreo);
          if (!trSpinning) {
            while (Z[5] - R[5] > Math.PI) Z[5] -= Math.PI * 2;
            while (Z[5] - R[5] < -Math.PI) Z[5] += Math.PI * 2;
          }
          const kz = 1 - Math.exp(-(tr.swt > 0 ? 32 : tr.chargeHold ? 20 : 16) * dt);
          for (let j = 0; j < 16; j++) Z[j] += (R[j] - Z[j]) * kz;
          this.applyRigPose(a, Z);
          if (showSect && !this.FAR) {
            this.world.fx.syncUltimateAura(`tr:${homeIdx}`, a.grp.position.x, pm.y, a.grp.position.z, dt);
          } else {
            this.world.fx.cancelUltimateAura(`tr:${homeIdx}`);
          }
          if (showSect && trChannelP !== null) {
            this.emitChargeChannelFx(d, a, a.grp.position.x, a.grp.position.y, a.grp.position.z, trChannelP, false);
          }
          if (showSect && trHitFx) {
            if (trHitFx.charged) {
              this.emitChargedWeaponFx(d, a, a.grp.position.x, a.grp.position.y, a.grp.position.z, trHitFx.bx, 0.08, trHitFx.bz, trHitFx.aimYaw, trHitFx.spec, false);
            } else {
              this.emitCombatFx(d, a, a.grp.position.x, a.grp.position.y, a.grp.position.z, trHitFx.bx, 0.08, trHitFx.bz, trHitFx.aimYaw, trHitFx.cb, trHitFx.col, trHitFx.sk, false);
            }
          }
          if (a.cp) {
            const chgCp = tr.chargeHold ? 0.24 + 0.22 * Math.min(1, (tr.chargeT || 0) / Math.max(0.1, tr.chargeDur || 1.7)) : 0;
            const tgtCp = trAir > 0.1 ? 0.42 : tr.swt > 0 ? 0.34 : tr.chargeHold ? chgCp : 0.12;
            a.cpk = (a.cpk || 0) + (tgtCp - (a.cpk || 0)) * Math.min(1, dt * 8);
            a.cp.rotation.x = 0.1 + a.cpk + Math.sin(k * (tr.swt > 0 ? 5.5 : tr.chargeHold ? 7.2 : 1.8) + this.world.vs.indexOf(v)) * (tr.chargeHold ? 0.055 : 0.03);
          }
          continue;
        }
        this.world.fx.cancelUltimateAura(`tr:${homeIdx}`);
        const isBedSleep = !!(v.br?.k === 'sleep' && v.br.t > 0);
        const isBedWake = !!(v.bedExit && (v.bedExit.wakeT || 0) > 0);
        const floatY = Math.max(0, (v.ceremonyFloatY || 0) + (v.daoFloatY || 0));
        if (a.blob) {
          a.blob.visible = !isBedSleep && !isBedWake;
          a.blob.position.y = 0.014 - floatY / 0.37;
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
        this.toolOf(
          a,
          v._workTool || '',
          v._workTool ? getTwoHandToolRoll(v._workTool, a.arm[1].rotation.z, v.ps?.toolRoll) : 0
        );
        if (v.carry?.m) v.carry.m.traverse((o: THREE.Object3D) => o.layers.set(1));
        if (v.fe?.m) v.fe.m.traverse((o: THREE.Object3D) => o.layers.set(1));
        const desiredCargo = v.carry ? `c_${v.carry.t}` : v.fe && v.fe.ph >= 1 && v.fe.m ? 'fe' : '';
        if (a.body) {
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
      const isManualHero = mcRaid.active && mcRaid.vsIdx === i && !d.ko;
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
                if (isManualHero || d.ln === 1 || d.ln === 6 || d.ln === 7) {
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
      const tm = isManualHero ? al[0] : d.ln === 1 || d.ln === 6 || d.ln === 7 ? al[0] : team?.focusMinion || al[0];
      const tb = this.bms
        .filter((b) => b.userData.i === d.isl && this.bossHP[d.isl][b.userData.k].hp > 0)
        .sort((aB, bB) => this.bossHP[d.isl][aB.userData.k].hp - this.bossHP[d.isl][bB.userData.k].hp)[0];
      const distTmM = tm ? Math.hypot(tm.position.x - p.x, tm.position.z - p.z) : Infinity;
      const distTbM = tb ? Math.hypot(tb.position.x - p.x, tb.position.z - p.z) : Infinity;
      const tt = isManualHero ? (distTbM < distTmM - 0.35 && tb ? tb : tm || tb) : tm || tb;
      const wProfCombat = getWeaponCombatProfile(d);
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
      } else if (!pz && tt && !inComboBurst && a.mvg && !holdFooting) {
        a.flankA += dt * 0.1 * combatMoveMul * (a.strafeDir || 1);
      }

      let radPulse = 0;
      if (tt && !onSect && !a.lp && !holdFooting) {
        radPulse = Math.sin(k * 1.1 + i * 1.9) * (isRanged ? 0.12 : 0.09);
        if ((a.jumpT || 0) > 0) {
          radPulse += a.jumpType === 'dodge' ? 0.2 : -0.14;
        }
      }
      const effCombatR = tt ? Math.max(tm ? 0.68 : 1.05, Math.min(3.55, combatR + radPulse)) : combatR;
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
      const rr = v.rsT && k - v.rsT.k < 0.35 && !d.ko ? v.rsT : null;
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

      // Never jump from Sect Island to a Monster Island — always warp via dimensional rift
      if (onSect) {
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
        const jMag = Math.hypot(mcRaid.moveX, mcRaid.moveZ);
        const dashActive = mcRaid.dashT > 0;
        const swingSlow = !dashActive && (a.swt || 0) > 0.04 ? 0.62 : 1;
        const walkSpd = 2.65 * combatMoveMul * swingSlow;
        const tgtVx = dashActive ? mcRaid.dashVx : jMag > 0.04 ? mcRaid.moveX * walkSpd : 0;
        const tgtVz = dashActive ? mcRaid.dashVz : jMag > 0.04 ? mcRaid.moveZ * walkSpd : 0;
        const kv = 1 - Math.exp(-(dashActive ? 30 : jMag > 0.04 ? 20 : 24) * dt);
        a.rvx = (a.rvx || 0) + (tgtVx - (a.rvx || 0)) * kv;
        a.rvz = (a.rvz || 0) + (tgtVz - (a.rvz || 0)) * kv;
        if (!pz) {
          p.x += a.rvx * dt;
          p.z += a.rvz * dt;
          if (dashActive && showMonster && !this.FAR && Math.random() < dt * 18) {
            this.world.fx.jumpSideWind(p.x, o[1] + 0.08, p.z, a.rvx, a.rvz, 0x9ef6ff, 0.48);
          }
        }
        const odxM = p.x - o[0];
        const odzM = p.z - o[2];
        const odM = Math.hypot(odxM, odzM);
        if (odM > 4.25) {
          p.x = o[0] + (odxM / odM) * 4.25;
          p.z = o[2] + (odzM / odM) * 4.25;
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
        p.y += (o[1] - p.y) * Math.min(1, dt * 12);
        moveUx = a.rvx || 0;
        moveUz = a.rvz || 0;
        const mSpd = Math.hypot(moveUx, moveUz);
        far = mSpd > 0.08;
        a.mvg = far;
        dx = moveUx;
        dz = moveUz;
        dd = mSpd;
        v.tx = p.x;
        v.tz = p.z;
        v.m.rotation.y = a.grp.rotation.y;
      } else if (!a.lp && gap) {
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
        ? curTarget && distToTarget <= Math.max(combatR + 1.8, 3.2)
          ? Math.atan2(tx - p.x, tz - p.z)
          : Math.hypot(mcRaid.moveX, mcRaid.moveZ) > 0.08
          ? Math.atan2(mcRaid.moveX, mcRaid.moveZ)
          : manualFaceFallback
        : Math.atan2(tx - p.x, tz - p.z);
      const currentFacingYaw = this.FAR && a.lod ? a.lod.rotation.y : a.grp.rotation.y;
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
        a.swt = Math.max(0, (a.swt || 0) - dt);
        if ((a.postCombatPauseT || 0) > 0 && a.swt <= 0) {
          a.postCombatPauseT = Math.max(0, (a.postCombatPauseT || 0) - dt);
        }
        if (isManualHero) {
          const defProfRaid = this.getDiscipleDefenseProfile(d);
          const atkSpdM = getDiscipleAttackSpeed(d);
          a.cd = Math.max(0, (a.cd || 0) - dt);
          if (curTarget) this.addCombatTime(d, dt);

          if (mcRaid.reqGuardT > 0 && (a.guardT || 0) <= 0 && (a.guardCd || 0) <= 0 && a.swt <= 0 && !a.chargeSeq) {
            mcRaid.reqGuardT = 0;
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
              const M = MV[step.moveId];
              a.chargeStepIdx = nextIdx;
              a.combo = step.moveId;
              a.pendingSkill = null;
              a.pendingCharge = true;
              a.swD = a.swt = M.d * atkSpdM.animScale * 1.15 * step.durMul;
              a.cd = a.swt * 0.65;
              a.drawn = 0;
              const tag = nextIdx === a.chargeSeq.length - 1 ? `${nextIdx + 1}/${a.chargeSeq.length} ปิดฉาก` : `${nextIdx + 1}/${a.chargeSeq.length}`;
              v.atkMove = { name: `${spec.icon} [${tag}] ${spec.name}`, t: Math.max(a.swt + 0.35, 0.88), hv: true, isCharged: true };
            } else {
              a.chargeSeq = null;
              a.chargeStepIdx = 0;
              a.pendingCharge = false;
            }
          } else if (mcRaid.reqSkillT > 0 && a.swt <= 0 && !a.chargeSeq) {
            mcRaid.reqSkillT = 0;
            const kit = d.ln >= 0 ? LINEAGE_KITS[d.ln] : null;
            const sk = kit?.actives[mcRaid.reqSkillIdx];
            const cds = (v.skCds ||= [0, 0, 0, 0]);
            if (sk && d.ln >= 0 && d.lv >= sk.unlockLv && (cds[mcRaid.reqSkillIdx] || 0) <= 0) {
              cds[mcRaid.reqSkillIdx] = sk.cd * Math.max(0.52, Math.min(1.25, atkSpdM.skillCdScale));
              const M = MV[sk.moveId];
              a.combo = sk.moveId;
              a.pendingSkill = sk;
              a.pendingCharge = false;
              a.swD = a.swt = M.d * atkSpdM.animScale * this.skillDurationMul(d.ln, sk);
              a.cd = a.swt * 0.65;
              a.drawn = 0;
              mcRaid.aimYaw = aimTargetYaw;
              if (!onSect && showMonster && !this.FAR && (sk.slot === 'ult' || sk.slot === 's3')) {
                const auraCol = a.wFxColor ?? getWeaponFxColor(d) ?? (ti ? TC[ti] : d.ln >= 0 ? LN[d.ln].c : 0xffe07a);
                const isUltCast = sk.slot === 'ult';
                const auraDur = isUltCast ? Math.max(1.28, a.swt + 0.55) : Math.max(0.88, a.swt + 0.3);
                this.world.fx.ultimateAura(p.x, o[1], p.z, auraCol, isUltCast ? 'ult' : 's3', aimTargetYaw, auraDur, `u:${i}`);
                if (isUltCast) this.cb.sfx('charge_ready', p.x, p.z, { vol: 0.78, pitch: 1.08 });
              }
              v.atkMove = { name: sk.name, t: Math.max(a.swt + 0.25, 0.82), hv: sk.slot === 's3' || sk.slot === 'ult', skillSlot: sk.slot };
            }
          } else if (mcRaid.reqAtkT > 0 && a.swt <= 0 && a.cd <= 0 && !a.chargeSeq) {
            mcRaid.reqAtkT = 0;
            mcRaid.aimYaw = aimTargetYaw;
            if ((a.chg || 0) >= atkSpdM.chargeStacks) {
              a.chg = 0;
              const spec = wProfCombat.specialAttack;
              const chain = pickChargedComboChain(spec.choreo);
              const first = chain[0];
              const M = MV[first.moveId];
              a.chargeSeq = chain;
              a.chargeStepIdx = 0;
              a.combo = first.moveId;
              a.pendingSkill = null;
              a.pendingCharge = true;
              a.swD = a.swt = M.d * atkSpdM.animScale * 1.15 * first.durMul;
              a.cd = a.swt * 0.65;
              a.drawn = 0;
              v.atkMove = { name: `${spec.icon} [1/${chain.length}] ${spec.name}`, t: Math.max(a.swt + 0.35, 0.88), hv: true, isCharged: true };
              if (showMonster && !this.FAR) {
                const auraCol = a.wFxColor ?? getWeaponFxColor(d) ?? (ti ? TC[ti] : d.ln >= 0 ? LN[d.ln].c : 0xffd24c);
                this.world.fx.ultimateAura(p.x, o[1], p.z, auraCol, 'charge', aimTargetYaw, 1.1, `u:${i}`);
                this.cb.pop(p.x, p.z, `⚡ คอมโบชาร์จ! ${spec.name}`);
              }
            } else {
              if (!a.ch || (a.ci || 0) >= a.ch.length) {
                a.ch = pickWeaponCombo(d);
                a.ci = 0;
              }
              const id = a.ch[a.ci!++];
              const M = MV[id];
              a.combo = id;
              a.pendingSkill = null;
              a.pendingCharge = false;
              a.swD = a.swt = M.d * atkSpdM.animScale * 0.88;
              a.cd = a.swt * 0.62;
              a.drawn = 0;
              v.atkMove = { name: wProfCombat.moves[id] || (LN_MOVES[d.ln] || LN_MOVES[-1])[id] || 'โจมตี', t: Math.max(a.swt + 0.25, 0.72), hv: id === 2 || id === 4 || id === 5 };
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
            const atkSpd = getDiscipleAttackSpeed(d);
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
            const atkSpd = getDiscipleAttackSpeed(d);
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
            const atkSpdPre = getDiscipleAttackSpeed(d);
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
                const sk = this.pickReadySkill((v.skCds ||= [0, 0, 0, 0]), d.lv, d.ln, atkSpd.skillCdScale, true, {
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
                if (!onSect && (a.jumpT || 0) <= 0.06 && (sk?.slot === 'ult' || sk?.slot === 's3')) {
                  const jDur = Math.max(0.88, Math.min(1.26, a.swt * 1.18));
                  a.jumpDur = jDur;
                  a.jumpT = jDur;
                  a.jumpH = sk?.slot === 'ult' ? 0.96 : 0.78;
                  a.jumpType = sk?.slot === 'ult' ? 'slam' : isRanged ? 'dodge' : 'leap';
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
                if (!onSect && showMonster && (sk?.slot === 'ult' || sk?.slot === 's3')) {
                  const auraCol =
                    a.wFxColor ?? getWeaponFxColor(d) ?? (ti ? TC[ti] : d.ln >= 0 ? LN[d.ln].c : 0xffe07a);
                  const isUltCast = sk.slot === 'ult';
                  if (!this.FAR) {
                    const auraDur = isUltCast ? Math.max(1.28, a.swt + 0.55) : Math.max(0.88, a.swt + 0.3);
                    this.world.fx.ultimateAura(
                      p.x,
                      o[1],
                      p.z,
                      auraCol,
                      isUltCast ? 'ult' : 's3',
                      aimTargetYaw,
                      auraDur,
                      `u:${i}`
                    );
                    if (isUltCast) {
                      this.cb.sfx('charge_ready', p.x, p.z, { vol: 0.78, pitch: 1.08 });
                    }
                  }
                }
                const moveName = sk ? sk.name : wProfCombat.moves[id] || (LN_MOVES[d.ln] || LN_MOVES[-1])[id] || 'โจมตี';
                v.atkMove = {
                  name: moveName,
                  t: Math.max(a.swt + 0.25, 0.82),
                  hv: sk ? sk.slot === 's3' || sk.slot === 'ult' : id === 2 || id === 4 || id === 5,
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
          const hitAt = this.hitPeakOf(a.combo || 0, animGroup, d.ln, a.pendingSkill?.slot, !!a.pendingCharge, activeChoreo);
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
            const strikeMaxReach = Math.max(combatR + 1.05, activeSk || chargedSpec ? 3.2 : 0) + (curTarget === tb ? 0.55 : 0);
            const hitInReach = !isManualHero || (!!curTarget && distToTarget <= strikeMaxReach);
            if (hitInReach) {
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
            }
            if (showMonster && !this.FAR) {
              const hv = a.combo === 2 || a.combo === 4;
              const col = ti ? TC[ti] : d.ln >= 0 ? LN[d.ln].c : 0xffffff;
              const aimYaw = hitInReach ? Math.atan2(tx - p.x, tz - p.z) : a.grp.rotation.y;
              const fxTx = hitInReach ? tx : p.x + Math.sin(aimYaw) * 1.45;
              const fxTz = hitInReach ? tz : p.z + Math.cos(aimYaw) * 1.45;
              if (chargedSpec) {
                const cIdx = (a.chargeStepIdx ?? 0) + 1;
                const cTot = a.chargeSeq?.length ?? 1;
                const cTag = cTot > 1 ? (isChargeFinisher ? `[${cIdx}/${cTot} ปิดฉาก!]` : `[${cIdx}/${cTot}]`) : '[ชุดพิเศษ]';
                this.cb.dmg(p.x, p.y + 1.18, p.z, `${chargedSpec.icon} ${cTag} ${chargedSpec.name}`, 'skill');
                if (cIdx === 1) this.cb.onShake(0.06);
                else if (isChargeFinisher) this.cb.onShake(0.13);
                raidHitFx = { chargedSpec, activeSk: null, combo: a.combo || 0, col, aimYaw, tx: fxTx, ty: o[1], tz: fxTz };
              } else {
                if (activeSk) {
                  const tag =
                    activeSk.slot === 'ult'
                      ? '🔥 [อันติ]'
                      : activeSk.slot === 's3'
                      ? '🌟 [ทักษะ 3]'
                      : `[ทักษะ ${activeSk.badge}]`;
                  this.cb.dmg(p.x, p.y + 1.15, p.z, `${tag} ${activeSk.name}`, 'skill');
                } else if (v.atkMove && (hv || a.combo === 5 || isFinisher)) {
                  this.cb.dmg(p.x, p.y + 1.1, p.z, `⚡ ${v.atkMove.name}`, 'skill');
                }
                if (activeSk?.slot === 'ult') {
                  this.cb.onShake(0.16);
                }
                raidHitFx = { chargedSpec: null, activeSk, combo: a.combo || 0, col, aimYaw, tx: fxTx, ty: o[1], tz: fxTz };
                if (!activeSk && (a.chg || 0) >= atkSpdHit.chargeStacks) {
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
        ? rSpd > 0.12 && (a.swt || 0) <= 0.04
        : onSect ||
          !!a.lp ||
          lpWalkEdge ||
          (!curTarget && far) ||
          (far && dd > 1.35 && rSpd > 0.25 && (a.jumpT || 0) <= 0 && (a.swt || 0) <= 0 && !inStrikeReach);
      const waitScanYaw = Math.atan2(o[0] - p.x, o[2] - p.z) + Math.sin(k * 0.85 + i * 2.1) * 0.24;
      const runYaw = isManualHero
        ? Math.atan2(moveUx || 0, moveUz || 1)
        : lpWalkEdge && !far
        ? Math.atan2(tgx - p.x, tgz - p.z)
        : !curTarget && !far
        ? waitScanYaw
        : Math.atan2(moveUx || dx, moveUz || dz);
      const desiredRotY = isManualHero
        ? (a.swt || 0) > 0.04
          ? mcRaid.aimYaw ?? aimTargetYaw
          : wantFaceMove
          ? runYaw
          : a.grp.rotation.y
        : wantFaceMove
        ? runYaw
        : !curTarget && !far
        ? waitScanYaw
        : aimTargetYaw;
      if (this.FAR) {
        a.grp.visible = false;
        if (a.tur) a.tur.visible = false;
        const lg = this.lodOf(a, d.ln < 0 ? 0xf4e8d0 : LN[d.ln].c);
        lg.visible = !onSect ? showMonster : showSect;
        lg.position.copy(p);
        lg.rotation.y = desiredRotY;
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
      if (h.sw) h.sw.visible = true;
      this.toolOf(h, '');
      turn(h.grp, desiredRotY, 1 - Math.exp(-(inStrikeReach && !facingTarget ? 14 : 10) * dt));

      if (d.ln === 4) {
        if (!h.tur) {
          h.tur = createTacticianTurret(1, d.eq?.weapon?.fxColor ?? LN[4].c);
          h.tur.userData.isTower = false;
          this.scene.add(h.tur);
        }
        h.tur.visible = showMonster && !onSect;
        if ((h.turRecoil || 0) > 0) h.turRecoil = Math.max(0, (h.turRecoil || 0) - dt * 5);
        const turYaw = Math.atan2(tx - (p.x - 0.9), tz - (p.z + 0.7));
        const kick = (h.turRecoil || 0) * 0.14;
        h.tur.position.set(p.x - 0.9 - Math.sin(turYaw) * kick, o[1], p.z + 0.7 - Math.cos(turYaw) * kick);
        h.tur.rotation.y = turYaw;
        const halo = h.tur.getObjectByName('turHalo');
        if (halo) halo.rotation.y += dt * 2.4;
      } else if (h.tur) {
        h.tur.visible = false;
      }

      const activeMoveBlend = (far || rSpd > 0.12) && (a.jumpT || 0) <= 0 && (h.swt || 0) <= 0 ? Math.min(1, rSpd / 0.72) : 0;
      a.rwb = (a.rwb || 0) + (activeMoveBlend - (a.rwb || 0)) * (1 - Math.exp(-12 * dt));
      a.rph = (a.rph == null ? i : a.rph) + dt * (6.8 * Math.max(0.5, rSpd)) * (0.55 + 0.45 * (a.rwb || 0));
      const w = Math.sin(a.rph) * (a.rwb || 0);
      const br = Math.sin(k * 3 + i * 2);
      const animGroup = getWeaponAnimGroup(d);
      const shoulderXCombat = Math.abs(h.arm[1]?.position.x || 0.26);
      const q = {
        lx: w * 0.84,
        rx: -w * 0.84,
        a0: lerp(-0.15 + br * 0.05, -w * 0.62, a.rwb || 0),
        a1: lerp(-0.35 + br * 0.07, -0.5 + w * 0.35, a.rwb || 0),
        wr: 1.15,
        tw: 0,
        ln: 0.2 * (a.rwb || 0),
        y: lerp(Math.max(0, br * 0.012), Math.abs(Math.cos(a.rph)) * 0.055, a.rwb || 0),
        az0: -0.12,
        az1: 0.12,
        ay0: 0,
        ay1: 0,
        swy: animGroup === 'shield' ? -Math.PI * 0.5 : 0,
        swz: 0,
        ea0: lerp(-0.22, -0.44 - Math.max(0, -w) * 0.32, a.rwb || 0),
        ea1: lerp(-0.32, -0.46 - Math.max(0, w) * 0.32, a.rwb || 0),
        lz0: 0,
        lz1: 0,
      };
      if (!tt && !far && !isManualHero) {
        const medT = k * 1.75 + i * 1.45;
        const medS = Math.sin(medT);
        q.lx = -1.38;
        q.rx = -1.38;
        q.lz0 = -0.32;
        q.lz1 = 0.32;
        q.a0 = -0.74 + medS * 0.04;
        q.a1 = -0.72 + medS * 0.04;
        q.ea0 = -0.52;
        q.ea1 = -0.52;
        q.wr = 1.15;
        q.ln = 0.05 + medS * 0.018;
        q.tw = Math.sin(medT * 0.45) * 0.03;
        q.y = -0.15 + medS * 0.026;
        q.az0 = 0.3 + medS * 0.02;
        q.az1 = -0.26 - medS * 0.02;
        q.ay0 = 0.24;
        q.ay1 = -0.22;
        if (!h.wt) {
          h.wt = 1;
          if (showMonster) this.cb.pop(p.x, p.z, '🧘 โคจรลมปราณ');
        }
        if (showMonster && !this.FAR && Math.random() < dt * 2.4) {
          const wCol = d.ln >= 0 ? LN[d.ln].c : 0x9ad8ff;
          const ang = Math.random() * Math.PI * 2;
          this.world.fx.qiWisp(
            p.x + Math.cos(ang) * 0.24,
            p.y + 0.14 + Math.max(0, medS) * 0.06,
            p.z + Math.sin(ang) * 0.24,
            wCol,
            0.85,
            0.42
          );
        }
      } else if (tt || isManualHero) {
        h.wt = 0;
        if (!a.lp && (h.swt || 0) <= 0 && (a.jumpT || 0) <= 0) {
          const runMix = lpWalkEdge && far ? 1 : Math.min(1, (a.rwb || 0) * 1.15);
          if (runMix < 0.99) {
            const qG = { ...q };
            if ((h.readyT || 0) > 0.18) {
              this.waitingReadyPose(animGroup, k, i, qG, d.ln, h.wStyle ?? wProfCombat.style, shoulderXCombat);
            } else {
              this.guardPose(animGroup, br, qG, d.ln, h.wStyle ?? wProfCombat.style, shoulderXCombat);
              if ((h.readyT || 0) > 0) {
                qG.a1 -= 0.14 * (1 - Math.min(1, (h.readyT || 0) / 0.7));
              }
            }
            q.lx = lerp(qG.lx, q.lx, runMix);
            q.rx = lerp(qG.rx, q.rx, runMix);
            q.a0 = lerp(qG.a0, q.a0, runMix);
            q.a1 = lerp(qG.a1, q.a1, runMix);
            q.wr = lerp(qG.wr, q.wr, runMix);
            q.tw = lerp(qG.tw, q.tw, runMix);
            q.ln = lerp(qG.ln, q.ln, runMix);
            q.y = lerp(qG.y, q.y, runMix);
            q.az0 = lerp(qG.az0, q.az0, runMix);
            q.az1 = lerp(qG.az1, q.az1, runMix);
            q.ay0 = lerp(qG.ay0, q.ay0, runMix);
            q.ay1 = lerp(qG.ay1, q.ay1, runMix);
            q.swy = lerp(qG.swy, q.swy, runMix);
            q.swz = lerp(qG.swz, q.swz, runMix);
            q.ea0 = lerp(qG.ea0, q.ea0, runMix);
            q.ea1 = lerp(qG.ea1, q.ea1, runMix);
          }
        }
      }

      if (h.landT > 0 && !a.lp && (a.jumpT || 0) <= 0) {
        const ld_ = Math.pow(Math.sin((Math.min(0.42, h.landT) / 0.42) * Math.PI * 0.5), 1.2);
        q.lx = lerp(q.lx, -0.44, ld_ * 0.72);
        q.rx = lerp(q.rx, -0.3, ld_ * 0.72);
        q.a0 = lerp(q.a0, -0.34, ld_ * 0.65);
        q.a1 = lerp(q.a1, 0.18, ld_ * 0.65);
        q.ln = lerp(q.ln, 0.24, ld_ * 0.7);
        q.y -= 0.072 * ld_;
        q.az0 = lerp(q.az0, -0.28, ld_ * 0.7);
        q.az1 = lerp(q.az1, 0.28, ld_ * 0.7);
      }
      let qjCombatJump: ReturnType<typeof evalQinggongJump> | null = null;
      if ((a.jumpT || 0) > 0 && !a.lp) {
        const jU = 1 - (a.jumpT || 0) / (a.jumpDur || 0.96);
        qjCombatJump = evalQinggongJump(jU, a.jumpType === 'slam' ? 1.22 : 1.32);
        if ((h.swt || 0) <= 0) {
          const crouchF = Math.max(qjCombatJump.prep * 0.85, qjCombatJump.land * 0.9);
          q.lx = lerp(q.lx, -0.44, crouchF);
          q.rx = lerp(q.rx, -0.3, crouchF);
          q.y += -0.078 * qjCombatJump.prep - 0.068 * qjCombatJump.land + qjCombatJump.floatSway * 0.022 * qjCombatJump.env;
          if (a.jumpType === 'dodge') {
            q.lx = lerp(q.lx, -0.68 + qjCombatJump.ascent * 0.2, qjCombatJump.env);
            q.rx = lerp(q.rx, 0.4 - qjCombatJump.ascent * 0.18, qjCombatJump.env);
            q.ln = lerp(q.ln, -0.2 + qjCombatJump.floatSway * 0.05, qjCombatJump.env) + 0.16 * qjCombatJump.prep + 0.14 * qjCombatJump.land;
            q.tw += qjCombatJump.env * Math.sin(jU * Math.PI) * 0.42 * (a.strafeDir || 1);
            q.a0 = lerp(q.a0, -0.84 + qjCombatJump.floatSway * 0.08, qjCombatJump.env);
            q.a1 = lerp(q.a1, -0.62 - qjCombatJump.floatSway * 0.06, qjCombatJump.env);
            q.az0 = lerp(q.az0, -0.42, qjCombatJump.env) - 0.18 * qjCombatJump.land;
            q.az1 = lerp(q.az1, 0.42, qjCombatJump.env) + 0.18 * qjCombatJump.land;
          } else if (a.jumpType === 'slam') {
            q.lx = lerp(q.lx, -0.82 + qjCombatJump.ascent * 0.24, qjCombatJump.env);
            q.rx = lerp(q.rx, 0.54 - qjCombatJump.ascent * 0.2, qjCombatJump.env);
            q.ln = lerp(q.ln, lerp(-0.14, 0.34, qjCombatJump.ascent), qjCombatJump.env) + 0.18 * qjCombatJump.prep + 0.16 * qjCombatJump.land;
            q.a0 = lerp(q.a0, -1.12, qjCombatJump.env);
            q.a1 = lerp(q.a1, -0.96, qjCombatJump.env);
            q.az0 = lerp(q.az0, -0.32, qjCombatJump.env) - 0.2 * qjCombatJump.land;
            q.az1 = lerp(q.az1, 0.32, qjCombatJump.env) + 0.2 * qjCombatJump.land;
          } else {
            q.lx = lerp(q.lx, -0.76 + qjCombatJump.ascent * 0.2, qjCombatJump.env);
            q.rx = lerp(q.rx, 0.48 - qjCombatJump.ascent * 0.18, qjCombatJump.env);
            q.ln = lerp(q.ln, 0.2 + qjCombatJump.floatSway * 0.05, qjCombatJump.env) + 0.16 * qjCombatJump.prep + 0.14 * qjCombatJump.land;
            q.a0 = lerp(q.a0, -0.86 + qjCombatJump.floatSway * 0.08, qjCombatJump.env);
            q.a1 = lerp(q.a1, -0.52 - qjCombatJump.floatSway * 0.06, qjCombatJump.env);
            q.az0 = lerp(q.az0, -0.36, qjCombatJump.env) - 0.18 * qjCombatJump.land;
            q.az1 = lerp(q.az1, 0.36, qjCombatJump.env) + 0.18 * qjCombatJump.land;
          }
        }
      }
      let lpBankZ = 0;
      if (lpWalkEdge && !far) {
        const ct = Math.max(0, Math.min(1, (a.lpCoilT || 0) / 0.26));
        const coil = Math.sin(ct * Math.PI * 0.5);
        q.lx = lerp(q.lx, -0.58, coil);
        q.rx = lerp(q.rx, -0.44, coil);
        q.a0 = lerp(q.a0, -0.34, coil);
        q.a1 = lerp(q.a1, -0.26, coil);
        q.az0 = lerp(q.az0, -0.36, coil);
        q.az1 = lerp(q.az1, 0.36, coil);
        q.ln = lerp(q.ln, 0.32, coil);
        q.y = -0.11 * coil;
        q.tw = 0;
      } else if (a.lp) {
        const u = Math.min(1, a.lp.t / Math.max(0.1, a.lp.du));
        const qjLp = evalQinggongJump(u, 1.52);
        const ssLp = (x: number) => {
          const c = Math.max(0, Math.min(1, x));
          return c * c * (3 - 2 * c);
        };
        if (u < 0.12) {
          const spr = ssLp(u / 0.12);
          q.lx = lerp(-0.56, -0.78, spr);
          q.rx = lerp(-0.42, 0.48, spr);
          q.a0 = lerp(-0.34, -0.92, spr);
          q.a1 = lerp(-0.26, -0.28, spr);
          q.wr = lerp(1.1, 0.45, spr);
          q.tw = 0;
          q.ln = lerp(0.32, 0.34, spr);
          q.y = lerp(-0.11, 0.02, spr);
          q.az0 = lerp(-0.34, -0.44, spr);
          q.az1 = lerp(0.32, 0.36, spr);
        } else if (u < 0.36) {
          const sp = ssLp((u - 0.12) / 0.24);
          q.lx = lerp(-0.78, -0.92, sp);
          q.rx = lerp(0.48, 0.68, sp);
          q.a0 = lerp(-0.92, -1.24, sp);
          q.a1 = lerp(-0.28, -0.38, sp);
          q.wr = lerp(0.45, 0.24, sp);
          q.tw = sp * Math.PI * 0.08;
          q.ln = lerp(0.34, 0.3, sp);
          q.y = lerp(0.02, 0.015, sp);
          q.az0 = lerp(-0.44, -0.52, sp);
          q.az1 = lerp(0.36, 0.42, sp);
          q.ay0 = lerp(0, 0.22, sp);
          q.ay1 = lerp(0, -0.38, sp);
          q.swz = lerp(0, -0.24, sp);
          lpBankZ = sp * 0.05;
        } else if (u < 0.8) {
          const sway = qjLp.floatSway;
          q.lx = -0.92 + qjLp.ascent * 0.18;
          q.rx = 0.68 - qjLp.ascent * 0.16;
          q.a0 = -1.24 + sway * 0.055;
          q.a1 = -0.38 - sway * 0.045;
          q.wr = 0.24;
          q.tw = sway * 0.12;
          q.ln = 0.3 + sway * 0.025;
          q.y = sway * 0.028;
          q.az0 = -0.52;
          q.az1 = 0.42;
          q.ay0 = 0.22;
          q.ay1 = -0.38;
          q.swz = -0.24;
          lpBankZ = sway * 0.095 * qjLp.env;
        } else {
          const e = ssLp((u - 0.8) / 0.2);
          q.lx = lerp(-0.74, -0.52, e);
          q.rx = lerp(0.52, -0.4, e);
          q.a0 = lerp(-1.24, -0.38, e);
          q.a1 = lerp(-0.38, 0.14, e);
          q.wr = lerp(0.24, 1.15, e);
          q.tw = 0;
          q.ln = lerp(0.3, 0.28, e);
          q.y = -0.12 * Math.sin(e * Math.PI * 0.88);
          q.az0 = lerp(-0.52, -0.34, e);
          q.az1 = lerp(0.42, 0.34, e);
          q.ay0 = lerp(0.22, 0, e);
          q.ay1 = lerp(-0.38, 0, e);
          q.swz = lerp(-0.24, 0, e);
        }
      }

      const pGhost = p as GhostVector3;
      if ((pGhost.ghost || 0) > 0 && !a.lp) {
        const gDur = pGhost.ghostDur || 1.05;
        const uGhost = 1 - Math.max(0, Math.min(1, (pGhost.ghost || 0) / gDur));
        const qjV = evalQinggongJump(uGhost, 1.32);
        const crouchF = Math.max(qjV.prep * 0.85, qjV.land * 0.9);
        q.lx = lerp(q.lx, -0.4, crouchF);
        q.rx = lerp(q.rx, -0.28, crouchF);
        q.y += -0.065 * qjV.prep - 0.06 * qjV.land + qjV.floatSway * 0.02 * qjV.env;
        q.a0 = lerp(q.a0, -0.72 + qjV.floatSway * 0.08, qjV.env);
        q.a1 = lerp(q.a1, -0.34 - qjV.floatSway * 0.06, qjV.env);
        q.az0 = lerp(q.az0, -0.34, qjV.env) - 0.18 * qjV.land;
        q.az1 = lerp(q.az1, 0.34, qjV.env) + 0.18 * qjV.land;
        q.wr = lerp(q.wr, 1.45, qjV.env);
        q.lx = lerp(q.lx, -0.76 + qjV.ascent * 0.2, qjV.env);
        q.rx = lerp(q.rx, 0.5 - qjV.ascent * 0.2, qjV.env);
        q.ln = lerp(q.ln, 0.2 + qjV.floatSway * 0.04, qjV.env) + 0.14 * qjV.prep + 0.12 * qjV.land;
      }
      if ((h.swt || 0) > 0) {
        const pp = 1 - (h.swt || 0) / (h.swD || 0.4);
        const hPoseChoreo =
          h.pendingCharge && h.chargeSeq
            ? ((h.chargeSeq[h.chargeStepIdx ?? 0] as ChargedComboStep | undefined)?.choreo ?? wProfCombat.specialAttack.choreo)
            : wProfCombat.specialAttack.choreo;
        const activeWeaponStyle = h.wStyle ?? wProfCombat.style;
        this.swp(h.combo || 0, pp, q, animGroup, d.ln, h.pendingSkill?.slot, activeWeaponStyle, !!h.pendingCharge, hPoseChoreo, shoulderXCombat);
        if (qjCombatJump && !a.lp) {
          q.y = Math.min(q.y, 0.06);
          if (h.pendingSkill?.slot !== 'ult') {
            q.lx = lerp(q.lx, Math.min(q.lx, -0.56), qjCombatJump.env);
            q.rx = lerp(q.rx, Math.max(q.rx, 0.42), qjCombatJump.env);
          }
        }
      } else if ((h.guardT || 0) > 0 && !a.lp) {
        const guardU = 1 - (h.guardT || 0) / Math.max(0.2, h.guardDur || 1.0);
        this.defenseGuardPose(animGroup, guardU, br, k, q, d.ln, h.guardDeflectT || 0, h.wStyle ?? wProfCombat.style, shoulderXCombat);
      } else if (h.chargeHold && inStrikeReach && !a.lp) {
        const pChg = Math.max(0, Math.min(1, (h.chargeT || 0) / Math.max(0.1, h.chargeDur || 3.4)));
        this.chargePose(pChg, k, q, animGroup, d.ln, wProfCombat.specialAttack.choreo, h.wStyle ?? wProfCombat.style, shoulderXCombat);
      }

      let raidDodgeFx = { latOffset: 0, rollZ: 0, capeFlare: 0 };
      if ((h.dodgeT || 0) > 0 && !a.lp) {
        raidDodgeFx = this.applyDodgePoseOffset(h.dodgeT || 0, h.dodgeDur || 0.38, h.dodgeDir || 1, q);
      }

      const R = [q.lx, q.rx, q.a0, q.a1, q.wr, q.tw, q.ln, q.y, q.az0, q.az1, q.ay0, q.ay1, q.swy, q.swz, q.ea0, q.ea1, q.lz0, q.lz1];
      const Z = h.pz && h.pz.length === 18 ? h.pz : (h.pz = R.slice());
      const hSpinChoreo =
        h.pendingCharge && h.chargeSeq
          ? ((h.chargeSeq[h.chargeStepIdx ?? 0] as ChargedComboStep | undefined)?.choreo ?? wProfCombat.specialAttack.choreo)
          : wProfCombat.specialAttack.choreo;
      const spinning =
        !!a.lp ||
        ((h.swt || 0) > 0 &&
          this.isSpinMove(d.ln, h.combo || 0, h.pendingSkill?.slot, !!h.pendingCharge, hSpinChoreo));
      if (!spinning) {
        while (Z[5] - R[5] > Math.PI) Z[5] -= Math.PI * 2;
        while (Z[5] - R[5] < -Math.PI) Z[5] += Math.PI * 2;
      }
      const kz = 1 - Math.exp(-((h.dodgeT || 0) > 0 ? 28 : (h.swt || 0) > 0 ? 22 : (h.guardT || 0) > 0 ? 18 : h.chargeHold ? 16 : a.lp ? 10 : 14) * dt);
      for (let j = 0; j < 18; j++) Z[j] += (R[j] - Z[j]) * kz;
      if (raidDodgeFx.latOffset !== 0) {
        const gyaw = h.grp.rotation.y;
        h.dodgeLatX = Math.cos(gyaw) * raidDodgeFx.latOffset;
        h.dodgeLatZ = -Math.sin(gyaw) * raidDodgeFx.latOffset;
        h.grp.position.x = p.x + h.dodgeLatX;
        h.grp.position.z = p.z + h.dodgeLatZ;
      } else {
        h.dodgeLatX = 0;
        h.dodgeLatZ = 0;
      }
      h.grp.rotation.x = 0;
      h.grp.rotation.z = (h.hurtT || 0) > 0 ? Math.sin(k * 45) * 0.14 : raidDodgeFx.rollZ + lpBankZ;
      if (h.cp) {
        const chgCp = h.chargeHold ? 0.24 + 0.22 * Math.min(1, (h.chargeT || 0) / Math.max(0.1, h.chargeDur || 3.4)) : 0;
        const q_ = a.lp
          ? 0.56
          : (h.dodgeT || 0) > 0
          ? raidDodgeFx.capeFlare
          : (a.jumpT || 0) > 0
          ? 0.4
          : (h.guardT || 0) > 0
          ? 0.22 + ((h.guardDeflectT || 0) > 0 ? 0.26 : 0)
          : h.chargeHold
          ? chgCp
          : far
          ? 0.22
          : 0.05;
        h.cpk = (h.cpk || 0) + (q_ - (h.cpk || 0)) * Math.min(1, dt * 6);
        h.cp.rotation.x = 0.1 + h.cpk + Math.sin(k * (a.lp ? 6 : h.chargeHold ? 7.2 : far ? 5.5 : 1.5) + i) * (a.lp ? 0.09 : h.chargeHold ? 0.055 : far ? 0.035 : 0.015);
      }
      if (h.blob) {
        const airHeight = Math.max(0, p.y - o[1]);
        h.blob.position.y = 0.014 - airHeight / 0.37;
        h.blob.scale.setScalar(0.84 * Math.max(0.45, 1 - airHeight * 0.45));
      }
      this.applyRigPose(h, Z);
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
          this.emitChargedWeaponFx(d, h, p.x, p.y, p.z, raidHitFx.tx, raidHitFx.ty, raidHitFx.tz, raidHitFx.aimYaw, raidHitFx.chargedSpec, true);
        } else {
          this.emitCombatFx(d, h, p.x, p.y, p.z, raidHitFx.tx, raidHitFx.ty, raidHitFx.tz, raidHitFx.aimYaw, raidHitFx.combo, raidHitFx.col, raidHitFx.activeSk, true);
        }
      }
      if (h.bar) h.bar.visible = false;
    }

    for (let si = this.retiredSteles.length - 1; si >= 0; si--) {
      const st = this.retiredSteles[si];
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
        this.scene.remove(st.m);
        this.world.fx.disposeObjectTree(st.m);
        this.retiredSteles.splice(si, 1);
      }
    }

    this.bms.forEach((b) => {
      const u = b.userData;
      const zi = u.i as number;
      const o = this.bossHP[zi][u.k];
      const vis = zi < this.st.un && o.hp > 0;
      const c = this.IS[zi].p;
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
          u.spawnT = 0.46;
          if (showMonster && !this.FAR) {
            this.world.fx.monsterSpawnFx(c[0], c[1], c[2], fxCol, true, false);
          }
        }
      } else if (u.wasVis && !vis) {
        u.wasVis = false;
        if (u.isUlt && !u.hitDone) {
          this.world.fx.cancelBossUltFx(bossFxKey);
        }
        u.isUlt = false;
        if (zi < this.st.un && o.hp <= 0 && !pz && k > 0.3) {
          u.slainT = 0.62;
          u.slainHitYaw = (u.baseYaw ?? b.rotation.y) + Math.PI;
          if (showMonster && !this.FAR) {
            this.world.fx.eternalMonsterSlainFx(u.px, c[1], u.pz, fxCol, 0xffe082, u.slainHitYaw, bossBaseScale * 1.15, true, false);
          }
        }
      }

      if ((u.spawnT || 0) > 0 && !pz) u.spawnT = Math.max(0, (u.spawnT || 0) - dt);
      if ((u.slainT || 0) > 0 && !pz) u.slainT = Math.max(0, (u.slainT || 0) - dt);

      const isDying = !vis && (u.slainT || 0) > 0;
      b.visible = (vis || isDying) && showMonster;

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
                : prevLocked.sx && (prevLocked.sx.ln < 2 || prevLocked.sx.ln === 6 || prevLocked.sx.ln === 7)
                ? 0.85
                : 1);
          }
        }
        for (const v of raiders) {
          const dd = Math.hypot(v.m.position.x - u.px, v.m.position.z - u.pz);
          if (dd > 5.25) continue;
          const aggroScore =
            dd * (v.sx?.ln === 1 ? 0.65 : v.sx && (v.sx.ln < 2 || v.sx.ln === 6 || v.sx.ln === 7) ? 0.85 : 1);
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
          this.world.fx.cancelBossUltFx(bossFxKey);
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
        if (!isDying) {
          u.px = c[0];
          u.pz = c[2];
        }
      } else if (!pz && (u.stunT || 0) > 0) {
        if (u.isUlt && !u.hitDone) {
          this.world.fx.cancelBossUltFx(bossFxKey);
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
                this.cb.sfx('boss_ult_charge', u.px, u.pz, { vol: 0.95 });
                if (showMonster && !this.FAR) {
                  this.world.fx.bossUltCharge(u.px, c[1], u.pz, fxCol, zType, bossBaseScale, 0.74, bossFxKey);
                }
                if (showMonster && zi === this.vi) {
                  const ultNames = ['⚡ อัสนีฟาดปฐพี!', '🌪️ พายุดาบนภา!', '🌋 ลาวาปะทุพิภพ!', '🌠 ดาราทมิฬกลืนนภา!'];
                  this.cb.dmg(u.px, c[1] + 2.4 * bossBaseScale, u.pz, ultNames[zType], 'skill');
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
              const ultRadius = zType === 1 ? 3.25 : 3.05;
              if (showMonster) {
                this.world.fx.bossUltRelease(u.px, c[1], u.pz, u.baseYaw ?? 0, fxCol, zType, bossBaseScale, bossFxKey, !this.FAR);
                if (!this.FAR) {
                  this.world.fx.bossSlamDust(u.px, c[1], u.pz, fxCol, 1.38);
                }
                if (zi === this.vi && !this.FAR) {
                  this.cb.onShake(zType === 0 || zType === 2 ? 0.24 : 0.2);
                }
              }
              this.cb.sfx('boss_ult', u.px, u.pz, { vol: 1.0 });
              const rawBase = this.IS[zi].atk * this.st.m[zi];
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
                  const rDef = Math.max(0, this.getEffectiveStats(rv.sx)[2]);
                  const rDmg = rawBase * (450 / (450 + rDef * 0.5));
                  this.kn(rv, rDmg * (isMain ? ultPrimaryMul : ultSplashMul), { kind: 'boss', zi, bi: u.k });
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
                this.cb.sfx('jump', u.px, u.pz, { vol: 0.78, pitch: 0.78 });
                if (showMonster && !this.FAR) {
                  this.world.fx.wave(u.px, u.pz, fxCol, 1.05, c[1] + 0.05);
                  this.world.fx.jumpWind(u.px, c[1] + 0.04, u.pz, fxCol, 0.92, 'takeoff');
                }
                if (showMonster && zi === this.vi) {
                  this.cb.dmg(u.px, c[1] + 2.1 * bossBaseScale, u.pz, '🦅 กระโจนพิฆาต!', 'skill');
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
                this.world.fx.bossSlamDust(u.px, c[1], u.pz, fxCol, 1.3);
                if (!this.FAR) {
                  this.world.fx.wave(u.px, u.pz, fxCol, 1.38, c[1] + 0.05);
                  this.world.fx.jumpWind(u.px, c[1] + 0.04, u.pz, fxCol, 0.88, 'land');
                }
                this.world.fx.hitImpact(u.px, c[1] + 0.58, u.pz, fxCol, 1.15, u.baseYaw);
                if (zi === this.vi && !this.FAR) {
                  this.cb.onShake(0.12);
                }
              }
              this.cb.sfx('boss_atk', u.px, u.pz, { vol: 0.98 });
              const rawBase = this.IS[zi].atk * this.st.m[zi];
              let primaryDone = false;
              for (const rv of raiders) {
                if ((u.stunT || 0) > 0) break;
                if (!rv.sx || rv.sx.ko) continue;
                const rDist = Math.hypot(rv.m.position.x - u.px, rv.m.position.z - u.pz);
                if (rDist <= 2.45) {
                  const isMain = rv === nearest && !primaryDone;
                  if (isMain) primaryDone = true;
                  const rDef = Math.max(0, this.getEffectiveStats(rv.sx)[2]);
                  const rDmg = rawBase * (450 / (450 + rDef * 0.5));
                  this.kn(rv, rDmg * (isMain ? 1.22 : 0.72), { kind: 'boss', zi, bi: u.k });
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
                if (showMonster && !this.FAR) {
                  this.world.fx.wave(u.px, u.pz, fxCol, isCrush ? 1.24 : 0.82, c[1] + 0.05);
                  if (isCrush) {
                    this.world.fx.flash(u.px, c[1] + 1.35 * bossBaseScale, u.pz, fxCol, 0.85, 0.28);
                  }
                }
                if (isCrush && showMonster && zi === this.vi) {
                  this.cb.dmg(u.px, c[1] + 2.15 * bossBaseScale, u.pz, '⚠️ ทุบปฐพี!', 'skill');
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
                  this.world.fx.bossSlamDust(isCrush ? u.px : hitPos.x, c[1], isCrush ? u.pz : hitPos.z, fxCol, isCrush ? 1.26 : 0.85);
                }
                if (zType === 1 || zType === 3 || !isCrush) {
                  this.world.fx.slash(u.px, c[1] + 0.88, u.pz, u.baseYaw, fxCol, isCrush ? 0.12 : -0.32, 1.15, isCrush ? Math.PI * 1.45 : 2.35);
                }
                this.world.fx.hitImpact(hitPos.x, c[1] + 0.62, hitPos.z, fxCol, isCrush ? 1.14 : 0.82, u.baseYaw);
                if (zi === this.vi && !this.FAR) {
                  this.cb.onShake(isCrush ? 0.11 : 0.03);
                }
              }
              this.cb.sfx('boss_atk', u.px, u.pz, { vol: isCrush ? 0.96 : 0.72 });
              if (nearest.sx && !nearest.sx.ko && nearDist <= (isCrush ? 2.68 : 2.45)) {
                const rawBase = this.IS[zi].atk * this.st.m[zi];
                const def = Math.max(0, this.getEffectiveStats(nearest.sx)[2]);
                const rawDmg = rawBase * (450 / (450 + def * 0.5));
                this.kn(nearest, rawDmg * (isCrush ? 1.32 : 0.94), { kind: 'boss', zi, bi: u.k });
                const cleaveR = isCrush ? 2.15 : 1.6;
                const splashMul = isCrush ? 0.72 : 0.48;
                for (const rv of raiders) {
                  if ((u.stunT || 0) > 0) break;
                  if (rv === nearest || !rv.sx || rv.sx.ko) continue;
                  const rDist = Math.hypot(rv.m.position.x - u.px, rv.m.position.z - u.pz);
                  if (rDist <= cleaveR) {
                    const rDef = Math.max(0, this.getEffectiveStats(rv.sx)[2]);
                    const rDmg = rawBase * (450 / (450 + rDef * 0.5));
                    this.kn(rv, rDmg * splashMul, { kind: 'boss', zi, bi: u.k });
                  }
                }
              }
            }
            if (u.atkT <= 0) {
              u.atkPattern = 'sweep';
              if ((u.comboLeft || 0) > 0) {
                u.readyT = rnd(0.28, 0.42);
              } else {
                u.recoverT = rnd(1.42, 1.9);
              }
            }
          }
        } else {
          // Boss active movement & target pursuit when not locked in attack frames
          let desVx = 0;
          let desVz = 0;
          const canAdvance = nearDist > 1.88 && (u.recoverT || 0) <= 0.25;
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
            if (nearDist > 2.35 && nearDist <= 4.75 && (u.leapCd || 0) <= 0) {
              // Gap-Closer Leap Slam onto ranged/kiting targets
              const dx = nearest.m.position.x - u.px;
              const dz = nearest.m.position.z - u.pz;
              const dLen = Math.hypot(dx, dz) || 1;
              const landRawX = nearest.m.position.x - (dx / dLen) * 1.15;
              const landRawZ = nearest.m.position.z - (dz / dLen) * 1.15;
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
            } else if (nearDist <= 2.45) {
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
          this.world.fx.cancelBossUltFx(bossFxKey);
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
          const fullHp = this.IS[zi].hp * this.st.m[zi];
          if (o.hp > 0 && o.hp < fullHp) {
            o.hp = Math.min(fullHp, o.hp + fullHp * 0.05 * dt);
            if (showMonster && !this.FAR && k - (o.regenFxT ?? -99) >= 0.95) {
              o.regenFxT = k;
              this.world.fx.flash(u.px, c[1] + 0.95, u.pz, 0x5cf59b, 0.72, 0.3);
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
        const du = 1 - Math.max(0, u.slainT || 0) / 0.62;
        const ease = 1 - Math.pow(1 - du, 2.4);
        const scFade = Math.max(0.05, 1 - ease * 0.9);
        const kbYaw = u.slainHitYaw ?? u.baseYaw + Math.PI;
        b.rotation.x = lerp(tiltX, -1.05, ease);
        b.scale.set(bossBaseScale * (1 + ease * 0.14) * scFade, bossBaseScale * Math.max(0.15, 1 - ease * 0.6) * scFade, bossBaseScale * (1 + ease * 0.14) * scFade);
        b.position.set(u.px + Math.sin(kbYaw) * 0.34 * ease, c[1] + Math.sin(du * Math.PI) * 0.16 * (1 - du), u.pz + Math.cos(kbYaw) * 0.34 * ease);
      } else {
        u.curBodyYaw = (u.curBodyYaw || 0) + (bodyYaw - (u.curBodyYaw || 0)) * Math.min(1, dt * 14);
        b.rotation.y = (u.baseYaw ?? 0) + u.curBodyYaw;
        b.rotation.x += (tiltX - b.rotation.x) * Math.min(1, dt * 10);
        const spawnMul = (u.spawnT || 0) > 0 ? 1 - Math.pow((u.spawnT || 0) / 0.46, 2) : 1;
        const sy = Math.max(0.68, 1 + squashY);
        const sxz = 1 / Math.sqrt(sy);
        b.scale.set(bossBaseScale * sxz * spawnMul, bossBaseScale * sy * spawnMul, bossBaseScale * sxz * spawnMul);
        const curLunge = (u.curLunge || 0) + (lungeDist - (u.curLunge || 0)) * Math.min(1, dt * 15);
        u.curLunge = curLunge;
        const curSlamY = (u.curSlamY || 0) + (slamY - (u.curSlamY || 0)) * Math.min(1, dt * (slamY > (u.curSlamY || 0) ? 24 : 16));
        u.curSlamY = curSlamY;
        b.position.set(u.px + Math.sin(u.baseYaw ?? 0) * curLunge, c[1] + curSlamY, u.pz + Math.cos(u.baseYaw ?? 0) * curLunge);
      }
    });

    this.mnm.forEach((b) => {
      const u = b.userData;
      const zi = u.i as number;
      const o = this.MN[zi][u.k];
      const c = this.IS[zi].p;
      const vis = zi < this.st.un && o.hp > 0;
      const homeX = c[0] + Math.cos(u.a0) * u.r;
      const homeZ = c[2] + Math.sin(u.a0) * u.r;
      const zCol = zi % 4 === 1 ? 0x60ffda : zi % 4 === 2 ? 0xff6a28 : zi % 4 === 3 ? 0xd460ff : u.k & 1 ? 0xffb830 : 0x68c4ff;
      const baseScale = 0.36 + Math.min(5, zi) * 0.02;

      if (u.wasVis == null) u.wasVis = vis;
      if (!u.wasVis && vis) {
        u.wasVis = true;
        u.slainT = 0;
        u.hop = 0;
        u.walkF = 0;
        u.curBodyYaw = 0;
        u.curLunge = 0;
        u.px = homeX;
        u.pz = homeZ;
        b.rotation.set(0, u.baseYaw ?? b.rotation.y, 0);
        b.position.set(homeX, c[1], homeZ);
        if (k > 0.3) {
          u.spawnT = 0.38;
          if (showMonster && !this.FAR) {
            this.world.fx.monsterSpawnFx(homeX, c[1], homeZ, zCol, false, (u.k & 1) !== 0);
          }
        }
      } else if (u.wasVis && !vis) {
        u.wasVis = false;
        if (zi < this.st.un && o.hp <= 0 && !pz && k > 0.3) {
          u.slainT = 0.44;
          u.slainX = b.position.x;
          u.slainZ = b.position.z;
          u.slainYaw = (u.baseYaw ?? b.rotation.y) + Math.PI;
          if (showMonster && !this.FAR) {
            this.world.fx.eternalMonsterSlainFx(b.position.x, c[1], b.position.z, zCol, 0xffe082, u.slainYaw, 0.72, false, (u.k & 1) !== 0);
          }
        }
      }

      if ((u.spawnT || 0) > 0 && !pz) u.spawnT = Math.max(0, (u.spawnT || 0) - dt);
      if ((u.slainT || 0) > 0 && !pz) u.slainT = Math.max(0, (u.slainT || 0) - dt);

      if (u.px == null || (!vis && (u.slainT || 0) <= 0)) {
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
          const aggroScore = dd * (v.sx?.ln === 1 || v.sx?.ln === 6 || v.sx?.ln === 7 ? 0.82 : 1);
          if (aggroScore < bestScore) {
            bestScore = aggroScore;
            nearDist = dd;
            nearest = v;
          }
        }

        const zoneBoss = this.bms.find((bm) => {
          const bzi = bm.userData.i as number;
          return bzi === zi && bzi < this.st.un && (this.bossHP[bzi]?.[bm.userData.k]?.hp ?? 0) > 0;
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
            for (const otherM of this.mnm) {
              if (otherM === b || otherM.userData.i !== zi || !otherM.visible) continue;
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
          const ringR = 0.74;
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
                  if (showMonster && !this.FAR) {
                    this.world.fx.flash(u.px, c[1] + 0.56, u.pz, zCol, 0.45, 0.16);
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
                this.world.fx.slash(u.px, c[1] + 0.36, u.pz, u.baseYaw, zCol, clawTilt, u.isFin ? 0.76 : 0.62, 2.2);
                this.world.fx.hitImpact(nearest.m.position.x, c[1] + 0.44, nearest.m.position.z, zCol, u.isFin ? 0.72 : 0.56, u.baseYaw);
              }
              this.cb.sfx('hit', u.px, u.pz, { vol: 0.45, pitch: 1.15 });
              if (nearest.sx && !nearest.sx.ko && dist <= 1.48) {
                const def = Math.max(0, this.getEffectiveStats(nearest.sx)[2]);
                const rawBase = this.IS[zi].matk * this.st.m[zi];
                const rawDmg = rawBase * (450 / (450 + def * 0.5));
                this.kn(nearest, rawDmg * (u.isFin ? 1.18 : 0.85), { kind: 'minion', zi, mk: u.k });
              }
            }
            if (u.atkT <= 0) {
              if ((u.comboLeft || 0) > 0) {
                u.aiState = 'ready';
                u.readyT = rnd(0.28, 0.44);
              } else {
                u.aiState = 'recover';
                u.recoverT = rnd(1.35, 1.95) + (u.k % 2) * 0.24;
              }
            }
          } else {
            const stopDist = u.aiState === 'chase' ? 0.86 : 1.12;
            const keepRecovering = (u.recoverT || 0) > 0 && dist <= 1.38;
            if (!keepRecovering && (dist > stopDist || (dist > 0.78 && gDist > (u.aiState === 'chase' ? 0.24 : 0.48)))) {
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
                if (!u.comboLeft || u.comboLeft <= 0) u.comboLeft = Math.random() < 0.68 ? 2 : 1;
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
            const fullHp = o.mh * this.st.m[zi];
            if (o.hp > 0 && o.hp < fullHp) {
              o.hp = Math.min(fullHp, o.hp + fullHp * 0.05 * dt);
              if (showMonster && !this.FAR && k - (o.regenFxT ?? -99) >= 1.1) {
                o.regenFxT = k;
                this.world.fx.flash(u.px, c[1] + 0.35, u.pz, 0x5cf59b, 0.42, 0.25);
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
          for (const otherM of this.mnm) {
            if (otherM === b || otherM.userData.i !== zi || !otherM.visible) continue;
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
      b.visible = (vis || isDying) && showMonster;

      if (isDying) {
        const du = 1 - Math.max(0, u.slainT || 0) / 0.44;
        const ease = 1 - Math.pow(1 - du, 2.4);
        const scFade = Math.max(0.05, 1 - ease * 0.92);
        const kbYaw = u.slainYaw ?? (u.baseYaw ?? 0) + Math.PI;
        b.rotation.x = lerp(tiltX, -1.1, ease);
        b.rotation.z = lerp(tiltZ, ((u.k & 1) === 0 ? 1 : -1) * 0.35, ease);
        b.scale.set(baseScale * (1 + ease * 0.16) * scFade, baseScale * Math.max(0.16, 1 - ease * 0.65) * scFade, baseScale * (1 + ease * 0.16) * scFade);
        b.position.set(
          (u.slainX ?? u.px) + Math.sin(kbYaw) * 0.24 * ease,
          c[1] + Math.sin(du * Math.PI) * 0.14 * (1 - du),
          (u.slainZ ?? u.pz) + Math.cos(kbYaw) * 0.24 * ease
        );
      } else {
        u.curBodyYaw = (u.curBodyYaw || 0) + (bodyYaw - (u.curBodyYaw || 0)) * Math.min(1, dt * 15);
        b.rotation.y = (u.baseYaw ?? 0) + u.curBodyYaw;
        b.rotation.x += (tiltX - b.rotation.x) * Math.min(1, dt * 11);
        b.rotation.z += (tiltZ - b.rotation.z) * Math.min(1, dt * 11);
        const curLunge = (u.curLunge || 0) + (lungeDist - (u.curLunge || 0)) * Math.min(1, dt * 16);
        u.curLunge = curLunge;
        u.lungeX = Math.sin(u.baseYaw ?? 0) * curLunge;
        u.lungeZ = Math.cos(u.baseYaw ?? 0) * curLunge;
        b.position.y = c[1] + u.hop;
        if (mAnim?.blob) {
          mAnim.blob.position.y = 0.015 - u.hop / baseScale;
          mAnim.blob.scale.setScalar(Math.max(0.68, 1 - u.hop * 0.9));
        }
        const spawnMul = (u.spawnT || 0) > 0 ? 1 - Math.pow((u.spawnT || 0) / 0.38, 2) : 1;
        const sy = Math.max(0.66, 1 + squashY);
        const sxz = 1 / Math.sqrt(sy);
        b.scale.set(baseScale * sxz * spawnMul, baseScale * sy * spawnMul, baseScale * sxz * spawnMul);
      }
    });

    // 3-pass non-overlapping separation for Shrines, Bosses, Minions, and grounded Raid Disciples
    // Monsters NEVER shove disciples (and KO'd disciples NEVER yield to monsters or standing disciples)
    for (let z = 0; z < this.st.un && z < this.IS.length; z++) {
      const c = this.IS[z].p;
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
      for (const b of this.bms) {
        const bzi = b.userData.i as number;
        if (bzi === z && bzi < this.st.un && (this.bossHP[bzi]?.[b.userData.k]?.hp ?? 0) > 0) {
          ents.push({ x: b.position.x, z: b.position.z, r: 0.72, fixed: true });
        }
      }
      for (const b of this.mnm) {
        const mzi = b.userData.i as number;
        if (mzi === z && mzi < this.st.un && (this.MN[mzi]?.[b.userData.k]?.hp ?? 0) > 0) {
          ents.push({ x: b.userData.px, z: b.userData.pz, r: 0.36, fixed: false, minion: b });
        }
      }
      for (const v of this.world.vs) {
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
            if (this.FAR && v.av2.lod) {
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
    for (const v of this.world.vs) {
      const isChannelingKr =
        !v.wk &&
        !!v.sx &&
        ((!!v.raidWarp && !!v.hold) ||
          (!!v.retWarp && !!v.hold) ||
          (!!v.sx.ko &&
            !!v.hold &&
            (v.sx.st === 'raid' || v.sx.st === 'tower') &&
            typeof v.sx.ko === 'object' &&
            (v.sx.ko.ph ?? 0) >= 1));
      if (v.kr && !isChannelingKr) {
        this.disposeKr(v);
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
        this.scene.remove(v.dg);
        this.world.fx.disposeObjectTree(v.dg);
        v.dg = null;
      }

      const onTowerJump = !!(v.hold && (v.towerJumpRet || v.towerJumpIn));
      const onTowerActor = !!(v.hold && !v.towerJumpRet && !v.towerJumpIn && v.sx?.st === 'tower' && !v.towerOnSect);
      const onSectActor =
        !onTowerActor &&
        !onTowerJump &&
        (!v.hold || !!v.raidWarp || (!!v.riftExit && v.riftExit.destSt !== 'raid') || !!v.towerOnSect);
      const showTowerClose = showArena && this.cb.isTowerCloseVisible();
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
      } else if (!onTowerJump && !onTowerActor && !onSectActor && !showMonster) {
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

  private pickEternalArenaSpot(cx: number, cz: number, minR: number, maxR: number, avoidX?: number, avoidZ?: number): { x: number; z: number } {
    for (let attempt = 0; attempt < 10; attempt++) {
      const ang = Math.random() * Math.PI * 2;
      const r = minR + Math.random() * Math.max(0.2, maxR - minR);
      const px = cx + Math.cos(ang) * r;
      const pz = cz + Math.sin(ang) * r;
      if (avoidX !== undefined && avoidZ !== undefined && Math.hypot(px - avoidX, pz - avoidZ) < 0.85) continue;
      return { x: px, z: pz };
    }
    const ang = Math.random() * Math.PI * 2;
    return { x: cx + Math.cos(ang) * ((minR + maxR) * 0.5), z: cz + Math.sin(ang) * ((minR + maxR) * 0.5) };
  }

  private getEternalDuelAnchor(slotIdx: number, cx: number, cz: number): { x: number; z: number; ang: number } {
    const idx = ((slotIdx % TOWER_MAX_SQUAD) + TOWER_MAX_SQUAD) % TOWER_MAX_SQUAD;
    const ang = -Math.PI * 0.65 + (idx / TOWER_MAX_SQUAD) * Math.PI * 2;
    const r = 1.72;
    return { x: cx + Math.cos(ang) * r, z: cz + Math.sin(ang) * r, ang };
  }

  private getEternalJumpLandingPoint(slotIdx: number, cx: number, cz: number): { x: number; z: number; flyAng: number } {
    const idx = ((slotIdx % TOWER_MAX_SQUAD) + TOWER_MAX_SQUAD) % TOWER_MAX_SQUAD;
    const flyAng = Math.atan2(cz, cx);
    const arriveAng = flyAng + Math.PI;
    const laneOffsets = [0, -0.34, 0.34, -0.68, 0.68];
    const landAng = arriveAng + (laneOffsets[idx] ?? 0);
    const landR = 2.46;
    return {
      x: cx + Math.cos(landAng) * landR,
      z: cz + Math.sin(landAng) * landR,
      flyAng,
    };
  }

  private getEternalWalkInPoint(tx: number, tz: number, landYaw: number, cx: number, cz: number): { x: number; z: number } {
    const fwdX = Math.sin(landYaw);
    const fwdZ = Math.cos(landYaw);
    const walkDist = 1.38;
    let wx = tx + fwdX * walkDist;
    let wz = tz + fwdZ * walkDist;
    const maxR = 2.08;
    const r = Math.hypot(wx - cx, wz - cz);
    if (r > maxR) {
      wx = cx + ((wx - cx) / r) * maxR;
      wz = cz + ((wz - cz) / r) * maxR;
    }
    return { x: wx, z: wz };
  }

  private getEternalMonsterSpawnPoint(
    px: number,
    pz: number,
    faceYaw: number,
    cx: number,
    cz: number,
    slotIdx: number
  ): { x: number; z: number } {
    const fwdX = Math.sin(faceYaw);
    const fwdZ = Math.cos(faceYaw);
    const spawnDist = 1.24;
    let ex = px + fwdX * spawnDist;
    let ez = pz + fwdZ * spawnDist;
    const arenaMaxR = 2.86;
    const r0 = Math.hypot(ex - cx, ez - cz);
    if (r0 > arenaMaxR) {
      ex = cx + ((ex - cx) / r0) * arenaMaxR;
      ez = cz + ((ez - cz) / r0) * arenaMaxR;
    }
    for (let pass = 0; pass < 3; pass++) {
      for (const pv of this.towerArenaParties) {
        const dx = ex - pv.x;
        const dz = ez - pv.z;
        const d = Math.hypot(dx, dz);
        const minSep = 1.04;
        if (d < minSep) {
          if (d < 1e-4) {
            const ang = faceYaw + (slotIdx * 0.6 + pass * 0.4);
            ex += Math.sin(ang) * minSep;
            ez += Math.cos(ang) * minSep;
          } else {
            ex = pv.x + (dx / d) * minSep;
            ez = pv.z + (dz / d) * minSep;
          }
        }
      }
      for (const peer of this.towerArenaEnemies) {
        const dx = ex - peer.x;
        const dz = ez - peer.z;
        const d = Math.hypot(dx, dz);
        const minPeer = 0.95;
        if (d < minPeer) {
          if (d < 1e-4) {
            ex += Math.cos(slotIdx * 1.7 + pass) * minPeer;
            ez += Math.sin(slotIdx * 1.7 + pass) * minPeer;
          } else {
            ex = peer.x + (dx / d) * minPeer;
            ez = peer.z + (dz / d) * minPeer;
          }
        }
      }
      const rC = Math.hypot(ex - cx, ez - cz);
      if (rC > arenaMaxR) {
        ex = cx + ((ex - cx) / rC) * arenaMaxR;
        ez = cz + ((ez - cz) / rC) * arenaMaxR;
      }
    }
    return { x: ex, z: ez };
  }

  private isEternalLevelMatched(monsterLv: number, discipleLv: number): boolean {
    return monsterLv >= Math.max(1, discipleLv - 2) && monsterLv <= discipleLv + 3;
  }

  private getEternalMatchTierTag(tier?: 'easy' | 'even' | 'hard'): string {
    if (tier === 'easy') return 'พอสู้ได้';
    if (tier === 'hard') return 'โหดท้าทาย!';
    return 'สูสี';
  }

  private prepareEternalEnemyMaterials(root: THREE.Object3D): void {
    root.traverse((ch) => {
      const mesh = ch as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      const cloneOne = (mat: THREE.Material): THREE.Material => {
        const cloned = mat.clone();
        cloned.userData = {
          ...(mat.userData || {}),
          baseOp: cloned.opacity,
          baseTr: cloned.transparent,
          baseEmHex:
            cloned instanceof THREE.MeshStandardMaterial ? cloned.emissive.getHex() : 0,
          baseEmInt:
            cloned instanceof THREE.MeshStandardMaterial ? cloned.emissiveIntensity : 0,
        };
        return cloned;
      };
      mesh.material = Array.isArray(mesh.material)
        ? mesh.material.map(cloneOne)
        : cloneOne(mesh.material);
    });
  }

  private setEternalEnemyVisualFade(
    root: THREE.Object3D,
    opacityMul: number,
    emissiveHex?: number,
    emissiveBoost = 0
  ): void {
    const op = Math.max(0, Math.min(1, opacityMul));
    const emMix = Math.max(0, Math.min(1, emissiveBoost));
    root.traverse((ch) => {
      const mesh = ch as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      const isShadow = Boolean(mesh.userData?.noHit);
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        const baseOp = typeof mat.userData?.baseOp === 'number' ? mat.userData.baseOp : 1;
        const baseTr = Boolean(mat.userData?.baseTr);
        mat.transparent = op < 0.995 ? true : baseTr;
        mat.opacity = baseOp * op;
        if (!isShadow && mat instanceof THREE.MeshStandardMaterial) {
          const baseHex = typeof mat.userData?.baseEmHex === 'number' ? mat.userData.baseEmHex : 0;
          const baseInt = typeof mat.userData?.baseEmInt === 'number' ? mat.userData.baseEmInt : 0;
          if (emissiveHex != null && emMix > 0.005) {
            mat.emissive.setHex(baseHex).lerp(this._wCol.setHex(emissiveHex), emMix);
            mat.emissiveIntensity = baseInt + emMix * 1.45;
          } else {
            mat.emissive.setHex(baseHex);
            mat.emissiveIntensity = baseInt;
          }
        }
      }
    });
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
    this.prepareEternalEnemyMaterials(mesh);
    const baseScale = (e.isBoss ? 0.54 : e.isElite ? 0.45 : 0.37) * (1 + e.scaleBonus);
    const introDur = spawnAt?.introFadeSec ?? 0.52;
    mesh.scale.setScalar(introDur > 0 ? baseScale * 0.24 : baseScale);
    if (introDur > 0) {
      this.setEternalEnemyVisualFade(mesh, 0.16, e.colorHex, 0.45);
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
      loot: { gems: 0, es: 0, exp: 0, tickets: 0, scrolls: 0, weapons: [] },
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
    const s = Math.sin(phase);
    const lx = s * 0.72;
    const rx = -s * 0.72;
    const a0 = -s * 0.56 - 0.08;
    const a1 = s * 0.48 - 0.14;
    const ea0 = -0.26 - Math.max(0, -s) * 0.24;
    const ea1 = -0.26 - Math.max(0, s) * 0.24;
    const bob = s * s * 0.044;
    const R = [lx, rx, a0, a1, 0, -s * 0.08, 0.14, bob, -0.1, 0.1, 0, 0, 0, 0, ea0, ea1];
    const Z = pzState.pz && pzState.pz.length === 16 ? pzState.pz : (pzState.pz = R.slice());
    const kz = 1 - Math.exp(-18 * dt);
    for (let j = 0; j < 16; j++) Z[j] += (R[j] - Z[j]) * kz;
    if (rig.sw) rig.sw.visible = showSword;
    if (rig.bar) rig.bar.visible = false;
    if (rig.tur) rig.tur.visible = false;
    if (rig.carryGrp) rig.carryGrp.visible = false;
    this.toolOf(rig, '');
    if (rig.cp) {
      const tgtCp = 0.18 + Math.abs(s) * 0.06;
      rig.cpk = (rig.cpk || 0) + (tgtCp - (rig.cpk || 0)) * Math.min(1, dt * 9);
      rig.cp.rotation.x = 0.1 + rig.cpk;
    }
    if (rig.blob) {
      rig.blob.position.y = 0.014;
      rig.blob.scale.setScalar(0.84);
    }
    this.applyRigPose(rig, Z);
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
    const crouchF = isCoil ? qj.prep : Math.max(qj.prep * 0.95, qj.land * 1.05);
    const lx = isCoil
      ? -0.58 * crouchF
      : lerp(0, -0.94 + qj.ascent * 0.22, qj.env) - 0.34 * crouchF;
    const rx = isCoil
      ? -0.44 * crouchF
      : lerp(0, 0.68 - qj.ascent * 0.18, qj.env) - 0.28 * crouchF;
    const a0 = isCoil
      ? -0.34 * crouchF
      : lerp(0, -1.24 + qj.floatSway * 0.06, qj.env) - 0.22 * crouchF;
    const a1 = isCoil
      ? -0.26 * crouchF
      : lerp(0, -0.38 - qj.floatSway * 0.05, qj.env) - 0.14 * crouchF;
    const az0 = isCoil ? -0.34 * crouchF : lerp(0, -0.52, qj.env) - 0.18 * crouchF;
    const az1 = isCoil ? 0.34 * crouchF : lerp(0, 0.42, qj.env) + 0.18 * crouchF;
    const ay0 = isCoil ? 0 : lerp(0, 0.22, qj.env);
    const ay1 = isCoil ? 0 : lerp(0, -0.38, qj.env);
    const tw = isCoil ? 0 : qj.floatSway * 0.16 * qj.env;
    const swz = isCoil ? 0 : lerp(0, -0.26, qj.env);
    const ln = isCoil
      ? 0.32 * crouchF
      : lerp(0, 0.3 + qj.floatSway * 0.028, qj.env) + 0.24 * qj.prep + 0.22 * qj.land;
    const y = isCoil
      ? -0.115 * crouchF
      : -0.115 * qj.prep - 0.12 * qj.land + qj.floatSway * 0.03 * qj.env;
    const ea0 = isCoil ? -0.42 * crouchF : lerp(0, -0.26, qj.env) - 0.22 * crouchF;
    const ea1 = isCoil ? -0.38 * crouchF : lerp(0, -0.22, qj.env) - 0.18 * crouchF;
    const R = [lx, rx, a0, a1, 0, tw, ln, y, az0, az1, ay0, ay1, 0, swz, ea0, ea1];
    const Z = pzState.pz && pzState.pz.length === 16 ? pzState.pz : (pzState.pz = R.slice());
    const kz = 1 - Math.exp(-(isCoil ? 12 : 11) * dt);
    for (let j = 0; j < 16; j++) Z[j] += (R[j] - Z[j]) * kz;
    if (rig.sw) rig.sw.visible = showSword;
    if (rig.bar) rig.bar.visible = false;
    if (rig.tur) rig.tur.visible = false;
    if (rig.carryGrp) rig.carryGrp.visible = false;
    this.toolOf(rig, '');
    if (rig.cp) {
      const tgtCp = isCoil ? 0.22 + 0.16 * crouchF : 0.16 + 0.56 * qj.env + 0.22 * qj.prep + Math.abs(qj.floatSway) * 0.08 * qj.env;
      rig.cpk = (rig.cpk || 0) + (tgtCp - (rig.cpk || 0)) * Math.min(1, dt * 8.5);
      rig.cp.rotation.x = 0.1 + rig.cpk;
    }
    if (rig.blob) {
      rig.blob.position.y = 0.014 - Math.max(0, airHeight) / 0.37;
      rig.blob.scale.setScalar(0.84 * Math.max(0.28, 1 - Math.max(0, airHeight) * 0.28));
    }
    this.applyRigPose(rig, Z);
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
    if (!rig) return;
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

  public onViewChanged(nextV: 0 | 1 | 2): void {
    // Sect Island and Eternal Island are visible side-by-side; cross-island jumps always play out in full
    if (nextV === 1) {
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
    const run = this.towerRun;
    const closeVis = visible && this.cb.isTowerCloseVisible();
    const showParties = closeVis && this.towerArenaParties.length > 0;
    const showEnemies = closeVis && this.towerArenaEnemies.length > 0;

    if (!showParties) {
      for (const pv of this.towerArenaParties) {
        const v = this.world.vs[pv.vsIdx];
        if (!v || v.sx?.st !== 'tower' || v.towerOnSect || v.towerJumpIn || v.towerJumpRet) continue;
        v.m.visible = false;
        if (v.av2) {
          v.av2.grp.visible = false;
          if (v.av2.lod) v.av2.lod.visible = false;
          if (v.av2.tur) v.av2.tur.visible = false;
        }
      }
    }

    if (!showEnemies) {
      for (let i = this.towerArenaEnemies.length - 1; i >= 0; i--) {
        const ev = this.towerArenaEnemies[i];
        ev.mesh.visible = false;
        const hasLive = run.enemies.some((x) => x.id === ev.id && x.hp > 0);
        if (hasLive) continue;
        if (ev.despawnMode === 'wait_ko_portal') {
          if (ev.portalClosed) {
            ev.portalClosingT = Math.max(0, (ev.portalClosingT || 0) - dt);
            if (ev.portalClosingT <= 0) {
              ev.despawnMode = 'vanish';
              ev.despawnT = 0;
              ev.despawnDur = 0.45;
            }
          } else {
            const owner = ev.koOwnerVsIdx != null ? this.world.vs[ev.koOwnerVsIdx] : undefined;
            if (!owner || !owner.sx || owner.sx.st !== 'tower' || !owner.sx.ko) {
              ev.despawnMode = 'vanish';
              ev.despawnT = 0;
              ev.despawnDur = 0.45;
            }
          }
          continue;
        }
        if (ev.despawnMode === 'vanish' || ev.despawnMode === 'slain') {
          ev.despawnT = (ev.despawnT || 0) + dt;
          if (ev.despawnT < (ev.despawnDur || 0.5)) continue;
        }
        this.scene.remove(ev.mesh);
        this.world.fx.disposeObjectTree(ev.mesh);
        this.towerArenaEnemies.splice(i, 1);
      }
      if (!showParties) return;
    }

    const surfY = this.towerPagoda.getSurfaceY();

    if (showParties) {
      for (let i = 0; i < this.towerArenaParties.length; i++) {
        const pv = this.towerArenaParties[i];
        const member = run.party.find((m) => m.vsIdx === pv.vsIdx);
        const v = this.world.vs[pv.vsIdx];
        const d = v?.sx;
        if (!member || !v || !d) continue;
        const rig = v.av2 || (v.av2 = this.mkAv(v));
        v.m.visible = false;
        if (rig.carryGrp) rig.carryGrp.visible = false;
        this.toolOf(rig, '');

        const knock = pv.hurtT > 0 ? Math.sin(Math.min(1, pv.hurtT / 0.24) * Math.PI) * 0.04 : 0;
        const knockX = -Math.sin(pv.yaw) * knock;
        const knockZ = -Math.cos(pv.yaw) * knock;
        v.m.position.set(pv.x + knockX, pv.y, pv.z + knockZ);

        if (this.FAR) {
          rig.grp.visible = false;
          const lg = this.lodOf(rig, d.ln < 0 ? 0xf4e8d0 : LN[d.ln].c);
          lg.visible = true;
          lg.position.set(pv.x + knockX, pv.y, pv.z + knockZ);
          lg.rotation.set(0, pv.yaw, 0);
          if (rig.tur) rig.tur.visible = false;
          continue;
        }
        if (rig.lod) rig.lod.visible = false;
        if (rig.bar) rig.bar.visible = true;
        if (rig.sw) rig.sw.visible = true;
        rig.grp.visible = true;
        rig.grp.scale.setScalar(0.37);
        rig.grp.rotation.x = 0;
        rig.grp.position.set(pv.x + knockX, pv.y, pv.z + knockZ);
        turn(rig.grp, pv.yaw, 1 - Math.exp(-12 * dt));
        rig.grp.rotation.z = pv.hurtT > 0 ? Math.sin(Math.min(1, pv.hurtT / 0.24) * Math.PI) * 0.08 : 0;

        if (d.ln === 4) {
          if (!rig.tur) {
            rig.tur = createTacticianTurret(0.78, d.eq?.weapon?.fxColor ?? LN[4].c);
            rig.tur.userData.isTower = true;
            this.scene.add(rig.tur);
          }
          rig.tur.visible = true;
          if ((rig.turRecoil || 0) > 0) rig.turRecoil = Math.max(0, (rig.turRecoil || 0) - dt * 5);
          const turYaw = Math.atan2(pv.tx - (pv.x - 0.65), pv.tz - (pv.z + 0.52));
          const kick = (rig.turRecoil || 0) * 0.12;
          rig.tur.position.set(pv.x - 0.65 - Math.sin(turYaw) * kick, surfY, pv.z + 0.52 - Math.cos(turYaw) * kick);
          rig.tur.rotation.y = turYaw;
          const halo = rig.tur.getObjectByName('turHalo');
          if (halo) halo.rotation.y += dt * 2.4;
        } else if (rig.tur) {
          rig.tur.visible = false;
        }

        const wProf = getWeaponCombatProfile(d);
        const animGroup = getWeaponAnimGroup(d);
        const shoulderXPv = Math.abs(rig.arm[1]?.position.x || 0.26);
        const rSpd = Math.hypot(pv.vx, pv.vz);
        const moving = rSpd > 0.12 && pv.jumpT <= 0 && pv.swt <= 0;
        pv.rwb += ((moving ? Math.min(1, rSpd / 0.78) : 0) - pv.rwb) * (1 - Math.exp(-12 * dt));
        pv.rph += dt * (6.8 * Math.max(0.5, rSpd)) * (0.55 + 0.45 * pv.rwb);
        const w = Math.sin(pv.rph) * pv.rwb;
        const br = Math.sin(time * 3 + i * 2);
        const q = {
          lx: w * 0.84,
          rx: -w * 0.84,
          a0: lerp(-0.15 + br * 0.05, -w * 0.62, pv.rwb),
          a1: lerp(-0.35 + br * 0.07, -0.5 + w * 0.35, pv.rwb),
          wr: 1.15,
          tw: 0,
          ln: 0.2 * pv.rwb,
          y: lerp(Math.max(0, br * 0.012), Math.abs(Math.cos(pv.rph)) * 0.055, pv.rwb),
          az0: -0.12,
          az1: 0.12,
          ay0: 0,
          ay1: 0,
          swy: animGroup === 'shield' ? -Math.PI * 0.5 : 0,
          swz: 0,
          ea0: lerp(-0.22, -0.44 - Math.max(0, -w) * 0.32, pv.rwb),
          ea1: lerp(-0.32, -0.46 - Math.max(0, w) * 0.32, pv.rwb),
        };

        const isWaitingMonster =
          pv.waitingRespawn || pv.introPhase === 'spawn_wait' || (pv.entryWaitT || 0) > 0;
        rig.towerWt = isWaitingMonster && !moving ? 1 : 0;
        if (pv.swt <= 0 && pv.jumpT <= 0 && pv.introPhase !== 'walk') {
          const runMix = Math.min(1, pv.rwb * 1.15);
          if (runMix < 0.99) {
            const qG = { ...q };
            if (isWaitingMonster) {
              this.waitingReadyPose(animGroup, time, i, qG, d.ln, rig.wStyle ?? wProf.style, shoulderXPv);
            } else {
              this.guardPose(animGroup, br, qG, d.ln, rig.wStyle ?? wProf.style, shoulderXPv);
              if (pv.readyT > 0) qG.a1 -= 0.14 * (1 - Math.min(1, pv.readyT / 0.7));
            }
            q.lx = lerp(qG.lx, q.lx, runMix);
            q.rx = lerp(qG.rx, q.rx, runMix);
            q.a0 = lerp(qG.a0, q.a0, runMix);
            q.a1 = lerp(qG.a1, q.a1, runMix);
            q.wr = lerp(qG.wr, q.wr, runMix);
            q.tw = lerp(qG.tw, q.tw, runMix);
            q.ln = lerp(qG.ln, q.ln, runMix);
            q.y = lerp(qG.y, q.y, runMix);
            q.az0 = lerp(qG.az0, q.az0, runMix);
            q.az1 = lerp(qG.az1, q.az1, runMix);
            q.ay0 = lerp(qG.ay0, q.ay0, runMix);
            q.ay1 = lerp(qG.ay1, q.ay1, runMix);
            q.swy = lerp(qG.swy, q.swy, runMix);
            q.swz = lerp(qG.swz, q.swz, runMix);
            q.ea0 = lerp(qG.ea0, q.ea0, runMix);
            q.ea1 = lerp(qG.ea1, q.ea1, runMix);
          }
        }
        if (pv.landT > 0 && pv.jumpT <= 0) {
          const ld_ = Math.pow(Math.sin((Math.min(0.42, pv.landT) / 0.42) * Math.PI * 0.5), 1.2);
          q.lx = lerp(q.lx, -0.44, ld_ * 0.72);
          q.rx = lerp(q.rx, -0.3, ld_ * 0.72);
          q.a0 = lerp(q.a0, -0.34, ld_ * 0.65);
          q.a1 = lerp(q.a1, 0.18, ld_ * 0.65);
          q.ln = lerp(q.ln, 0.24, ld_ * 0.7);
          q.y -= 0.072 * ld_;
        }
        let qjJump: ReturnType<typeof evalQinggongJump> | null = null;
        if (pv.jumpT > 0) {
          const jU = 1 - pv.jumpT / Math.max(0.1, pv.jumpDur || 0.96);
          qjJump = evalQinggongJump(jU, pv.jumpType === 'slam' ? 1.22 : 1.32);
          if (pv.swt <= 0) {
            const crouchF = Math.max(qjJump.prep * 0.85, qjJump.land * 0.9);
            q.lx = lerp(q.lx, -0.74 + qjJump.ascent * 0.2, qjJump.env) - 0.18 * crouchF;
            q.rx = lerp(q.rx, 0.48 - qjJump.ascent * 0.18, qjJump.env) - 0.18 * crouchF;
            q.ln = lerp(q.ln, pv.jumpType === 'dodge' ? -0.18 : 0.2, qjJump.env) + 0.16 * qjJump.prep + 0.14 * qjJump.land;
            q.a0 = lerp(q.a0, -0.84, qjJump.env);
            q.a1 = lerp(q.a1, -0.58, qjJump.env);
            q.az0 = lerp(q.az0, -0.36, qjJump.env);
            q.az1 = lerp(q.az1, 0.36, qjJump.env);
            q.ea0 = lerp(q.ea0, -0.24, qjJump.env);
            q.ea1 = lerp(q.ea1, -0.22, qjJump.env);
            q.y += -0.072 * qjJump.prep - 0.064 * qjJump.land + qjJump.floatSway * 0.02 * qjJump.env;
          }
        }
        if (pv.swt > 0) {
          const pp = 1 - pv.swt / Math.max(0.08, pv.swD || 0.4);
          const pvPoseChoreo =
            pv.pendingCharge && pv.chargeSeq
              ? ((pv.chargeSeq[pv.chargeStepIdx ?? 0] as ChargedComboStep | undefined)?.choreo ?? wProf.specialAttack.choreo)
              : wProf.specialAttack.choreo;
          const pvWeaponStyle = rig.wStyle ?? wProf.style;
          this.swp(pv.combo, pp, q, animGroup, d.ln, pv.pendingSkill?.slot, pvWeaponStyle, !!pv.pendingCharge, pvPoseChoreo, shoulderXPv);
          if (qjJump) {
            q.y = Math.min(q.y, 0.06);
            if (pv.pendingSkill?.slot !== 'ult') {
              q.lx = lerp(q.lx, Math.min(q.lx, -0.56), qjJump.env);
              q.rx = lerp(q.rx, Math.max(q.rx, 0.42), qjJump.env);
            }
          }
        } else if (pv.guardT > 0) {
          const guardU = 1 - pv.guardT / Math.max(0.2, pv.guardDur || 1.0);
          this.defenseGuardPose(animGroup, guardU, br, time, q, d.ln, pv.guardDeflectT || 0, rig.wStyle ?? wProf.style, shoulderXPv);
        } else if (pv.chargeHold) {
          const pChg = Math.max(0, Math.min(1, pv.chargeT / Math.max(0.1, pv.chargeDur || 3.4)));
          this.chargePose(pChg, time, q, animGroup, d.ln, wProf.specialAttack.choreo, rig.wStyle ?? wProf.style, shoulderXPv);
        }

        let towerDodgeFx = { latOffset: 0, rollZ: 0, capeFlare: 0 };
        if (pv.dodgeT > 0) {
          towerDodgeFx = this.applyDodgePoseOffset(pv.dodgeT, pv.dodgeDur || 0.38, pv.dodgeDir || 1, q);
        }

        const R = [q.lx, q.rx, q.a0, q.a1, q.wr, q.tw, q.ln, q.y, q.az0, q.az1, q.ay0, q.ay1, q.swy, q.swz, q.ea0, q.ea1];
        const Z = pv.pz && pv.pz.length === 16 ? pv.pz : (pv.pz = R.slice());
        const pvSpinChoreo =
          pv.pendingCharge && pv.chargeSeq
            ? ((pv.chargeSeq[pv.chargeStepIdx ?? 0] as ChargedComboStep | undefined)?.choreo ?? wProf.specialAttack.choreo)
            : wProf.specialAttack.choreo;
        const spinning =
          pv.swt > 0 &&
          this.isSpinMove(d.ln, pv.combo, pv.pendingSkill?.slot, !!pv.pendingCharge, pvSpinChoreo);
        if (!spinning) {
          while (Z[5] - R[5] > Math.PI) Z[5] -= Math.PI * 2;
          while (Z[5] - R[5] < -Math.PI) Z[5] += Math.PI * 2;
        }
        const kz =
          1 -
          Math.exp(
            -(pv.dodgeT > 0 ? 28 : pv.swt > 0 ? 22 : pv.guardT > 0 ? 18 : pv.chargeHold ? 16 : 14) * dt
          );
        for (let j = 0; j < 16; j++) Z[j] += (R[j] - Z[j]) * kz;
        if (towerDodgeFx.latOffset !== 0) {
          const gyaw = rig.grp.rotation.y;
          rig.grp.position.x = pv.x + knockX + Math.cos(gyaw) * towerDodgeFx.latOffset;
          rig.grp.position.z = pv.z + knockZ - Math.sin(gyaw) * towerDodgeFx.latOffset;
        }
        rig.grp.rotation.z = pv.hurtT > 0 ? Math.sin(Math.min(1, pv.hurtT / 0.24) * Math.PI) * 0.08 : towerDodgeFx.rollZ;
        if (rig.cp) {
          const chgCp = pv.chargeHold ? 0.24 + 0.22 * Math.min(1, pv.chargeT / Math.max(0.1, pv.chargeDur || 3.4)) : 0;
          const q_ =
            pv.dodgeT > 0
              ? towerDodgeFx.capeFlare
              : pv.jumpT > 0
              ? 0.4
              : pv.guardT > 0
              ? 0.22 + (pv.guardDeflectT > 0 ? 0.26 : 0)
              : pv.chargeHold
              ? chgCp
              : moving
              ? 0.22
              : isWaitingMonster
              ? 0.12
              : 0.05;
          rig.cpk = (rig.cpk || 0) + (q_ - (rig.cpk || 0)) * Math.min(1, dt * 6);
          rig.cp.rotation.x = 0.1 + rig.cpk + Math.sin(time * (pv.chargeHold ? 7.2 : moving ? 5.5 : isWaitingMonster ? 2.4 : 1.5) + i) * (pv.chargeHold ? 0.055 : 0.035);
        }
        if (rig.blob) {
          const airHeight = Math.max(0, pv.y - surfY);
          rig.blob.position.y = 0.014 - airHeight / 0.37;
          rig.blob.scale.setScalar(0.84 * Math.max(0.45, 1 - airHeight * 0.45));
        }
        this.applyRigPose(rig, Z);
        if (!this.FAR) {
          this.world.fx.syncUltimateAura(`u:${pv.vsIdx}`, pv.x, surfY, pv.z, dt);
        } else {
          this.world.fx.cancelUltimateAura(`u:${pv.vsIdx}`);
        }
      }
    }

    if (showEnemies) {
      for (let i = this.towerArenaEnemies.length - 1; i >= 0; i--) {
        const ev = this.towerArenaEnemies[i];
        const e = run.enemies.find((x) => x.id === ev.id);
        if (!e || e.hp <= 0) {
          if (!ev.despawnMode) {
            ev.despawnMode = e && e.hp <= 0 ? 'slain' : 'vanish';
            ev.despawnT = 0;
            ev.despawnDur = ev.despawnMode === 'slain' ? (ev.isBoss ? 0.72 : ev.isElite ? 0.58 : 0.5) : 0.52;
            ev.windupP = 0;
            ev.swt = 0;
            ev.vx = 0;
            ev.vz = 0;
          }

          if (ev.despawnMode === 'wait_ko_portal') {
            ev.mesh.visible = true;
            const owner = ev.koOwnerVsIdx != null ? this.world.vs[ev.koOwnerVsIdx] : undefined;
            const koObj = owner?.sx?.ko && typeof owner.sx.ko === 'object' ? owner.sx.ko : null;
            if (koObj && koObj.rx != null && koObj.rz != null) {
              ev.tx = koObj.rx;
              ev.tz = koObj.rz;
            } else if (owner) {
              ev.tx = owner.m.position.x;
              ev.tz = owner.m.position.z;
            }
            ev.yaw = Math.atan2(ev.tx - ev.x, ev.tz - ev.z);
            turn(ev.mesh, ev.yaw, 1 - Math.exp(-6 * dt));
            const hoverBob =
              ev.group === 'wraith'
                ? Math.sin(time * 2.4 + i * 1.4) * 0.06
                : ev.group === 'raptor'
                ? Math.sin(time * 2.8 + i) * 0.035
                : 0;
            ev.mesh.scale.setScalar(ev.baseScale);
            ev.mesh.position.set(ev.x, surfY + ev.hoverY + hoverBob, ev.z);
            ev.curRotX = (ev.curRotX || 0) * Math.exp(-10 * dt);
            ev.mesh.rotation.x = ev.curRotX;
            ev.mesh.rotation.z = 0;
            this.setEternalEnemyVisualFade(ev.mesh, 1);

            const animW = ev.mesh.userData.anim as
              | {
                  head?: THREE.Group;
                  lArm?: THREE.Group;
                  rArm?: THREE.Group;
                  lLeg?: THREE.Group;
                  rLeg?: THREE.Group;
                  tail?: THREE.Group;
                  lWing?: THREE.Group;
                  rWing?: THREE.Group;
                  auraRing?: THREE.Group;
                }
              | undefined;
            if (animW) {
              const ak = 1 - Math.exp(-10 * dt);
              const brW = Math.sin(time * 2.2 + i * 1.3);
              if (animW.lLeg) animW.lLeg.rotation.x *= 1 - ak;
              if (animW.rLeg) animW.rLeg.rotation.x *= 1 - ak;
              if (animW.lArm) animW.lArm.rotation.x += (-0.25 + brW * 0.05 - animW.lArm.rotation.x) * ak;
              if (animW.rArm) animW.rArm.rotation.x += (-0.28 - brW * 0.05 - animW.rArm.rotation.x) * ak;
              if (animW.head) animW.head.rotation.x += (brW * 0.04 - animW.head.rotation.x) * ak;
              if (animW.tail) animW.tail.rotation.y = Math.sin(time * 2.1 + i) * 0.22;
              const wingBeat = Math.sin(time * 3.8 + i) * 0.18;
              if (animW.lWing) animW.lWing.rotation.z = wingBeat;
              if (animW.rWing) animW.rWing.rotation.z = -wingBeat;
              if (animW.auraRing) animW.auraRing.rotation.z += dt * 0.9;
            }

            if (ev.portalClosed) {
              ev.portalClosingT = Math.max(0, (ev.portalClosingT || 0) - dt);
              if (ev.portalClosingT <= 0) {
                ev.despawnMode = 'vanish';
                ev.despawnT = 0;
                ev.despawnDur = 0.52;
                ev.vanishFxFired = false;
              }
            } else if (!owner || !owner.sx || owner.sx.st !== 'tower' || !owner.sx.ko) {
              ev.despawnMode = 'vanish';
              ev.despawnT = 0;
              ev.despawnDur = 0.52;
              ev.vanishFxFired = false;
            }
            continue;
          }

          if (ev.despawnMode === 'vanish') {
            if (!ev.vanishFxFired) {
              ev.vanishFxFired = true;
              if (!this.FAR) {
                this.world.fx.eternalMonsterVanishFx(
                  ev.x,
                  surfY + ev.hoverY * 0.35,
                  ev.z,
                  ev.colorHex,
                  ev.baseScale / 0.37
                );
              }
            }
            ev.despawnT = (ev.despawnT || 0) + dt;
            const dur = Math.max(0.25, ev.despawnDur || 0.52);
            const u = Math.min(1, ev.despawnT / dur);
            const ease = 1 - Math.pow(1 - u, 2.4);
            ev.mesh.visible = u < 0.99;
            ev.mesh.scale.setScalar(ev.baseScale * lerp(1, 0.52, ease));
            ev.mesh.position.set(ev.x, surfY + ev.hoverY + ease * 0.28, ev.z);
            ev.mesh.rotation.y += dt * 1.1;
            ev.mesh.rotation.x = (ev.curRotX || 0) * (1 - ease);
            this.setEternalEnemyVisualFade(ev.mesh, Math.pow(Math.max(0, 1 - u), 1.35), 0xb8a4ff, 0.28 * (1 - u));
            if (u >= 1) {
              this.scene.remove(ev.mesh);
              this.world.fx.disposeObjectTree(ev.mesh);
              this.towerArenaEnemies.splice(i, 1);
            }
            continue;
          }

          // despawnMode === 'slain': dramatic combat defeat collapse + shatter dissolve
          if (!ev.slainFxFired) {
            ev.slainFxFired = true;
            if (!this.FAR) {
              this.world.fx.eternalMonsterSlainFx(
                ev.x,
                surfY + ev.hoverY * 0.45,
                ev.z,
                ev.colorHex,
                ev.slainFxCol ?? 0xffe082,
                ev.slainYaw ?? ev.yaw + Math.PI,
                ev.baseScale / 0.37,
                ev.isBoss,
                ev.isElite
              );
            }
          }
          ev.despawnT = (ev.despawnT || 0) + dt;
          const dur = Math.max(0.28, ev.despawnDur || 0.52);
          const u = Math.min(1, ev.despawnT / dur);
          const hitYaw = ev.slainYaw ?? ev.yaw + Math.PI;
          const kbEase = 1 - Math.pow(1 - Math.min(1, u / 0.45), 2.2);
          const kbDist = (ev.isBoss ? 0.34 : 0.24) * kbEase;
          const kbX = ev.x + Math.sin(hitYaw) * kbDist;
          const kbZ = ev.z + Math.cos(hitYaw) * kbDist;
          const collapseEase = 1 - Math.pow(1 - u, 2.5);
          const dissolveFrac = u < 0.2 ? 0 : (u - 0.2) / 0.8;
          const flashPeak = u < 0.18 ? 1 - u / 0.18 : 0;
          const sxz = ev.baseScale * (u < 0.14 ? 1 + 0.14 * (u / 0.14) : lerp(1.14, 0.35, dissolveFrac));
          const sy = ev.baseScale * (u < 0.14 ? 1 + 0.08 * (u / 0.14) : lerp(1.08, 0.14, Math.pow(dissolveFrac, 0.8)));
          ev.mesh.visible = u < 0.99;
          ev.mesh.scale.set(sxz, sy, sxz);
          ev.mesh.position.set(
            kbX,
            surfY + Math.max(0.02, ev.hoverY * (1 - collapseEase * 0.85)),
            kbZ
          );
          ev.mesh.rotation.x = -0.68 * collapseEase;
          ev.mesh.rotation.z = (ev.isBoss ? 0.22 : 0.34) * collapseEase;
          this.setEternalEnemyVisualFade(
            ev.mesh,
            u < 0.16 ? 1 : Math.pow(Math.max(0, 1 - dissolveFrac), 1.4),
            flashPeak > 0.05 ? 0xfff4d0 : ev.slainFxCol ?? ev.colorHex,
            flashPeak > 0.05 ? 0.85 * flashPeak : 0.42 * (1 - u)
          );
          if (u >= 1) {
            this.scene.remove(ev.mesh);
            this.world.fx.disposeObjectTree(ev.mesh);
            this.towerArenaEnemies.splice(i, 1);
          }
          continue;
        }

        ev.mesh.visible = true;
        let introScale = 1;
        let introLift = 0;
        if ((ev.spawnIntroT || 0) > 0) {
          ev.spawnIntroT = Math.max(0, (ev.spawnIntroT || 0) - dt);
          const dur = Math.max(0.1, ev.spawnIntroDur || 0.52);
          const u = 1 - ev.spawnIntroT / dur;
          const ease = u * u * (3 - 2 * u);
          introScale = lerp(0.24, 1.0, ease);
          introLift = -0.14 * (1 - ease);
          this.setEternalEnemyVisualFade(
            ev.mesh,
            lerp(0.16, 1.0, Math.min(1, u * 1.25)),
            ev.colorHex,
            0.45 * (1 - ease)
          );
        } else if (ev.matsCloned) {
          this.setEternalEnemyVisualFade(ev.mesh, 1);
        }
        const chargePulse = ev.windupP > 0 ? 1 + Math.sin(ev.windupP * Math.PI) * 0.11 : 1;
        ev.mesh.scale.setScalar(ev.baseScale * introScale * chargePulse);
        const eSpd = Math.hypot(ev.vx, ev.vz);
        const targetWalkF = eSpd > 0.08 && ev.swt <= 0 && ev.windupP <= 0 ? Math.min(1, eSpd / 0.8) : 0;
        ev.walkF = (ev.walkF || 0) + (targetWalkF - (ev.walkF || 0)) * (1 - Math.exp(-12 * dt));
        const walkF = ev.walkF;
        if (walkF > 0.02) {
          ev.hop += dt * (6.2 + eSpd * 3.2);
        }
        const stride = walkF > 0.01 ? Math.sin(ev.hop) * 0.85 * walkF : 0;
        const hoverBob =
          ev.group === 'wraith'
            ? Math.sin(time * 2.8 + i * 1.4) * 0.075
            : ev.group === 'raptor'
            ? Math.sin(time * 3.4 + i) * 0.04
            : 0;
        const bobY =
          ev.hoverY +
          hoverBob +
          (ev.group !== 'wraith' ? Math.abs(Math.sin(ev.hop)) * 0.045 * walkF : 0);
        let lungeX = 0;
        let lungeZ = 0;
        let rotX = 0;
        const brE = Math.sin(time * 2.5 + i * 1.3);
        let aLrx = lerp(-0.28 + brE * 0.04, -0.14 + stride * 0.6, walkF);
        let aRrx = lerp(-0.32 - brE * 0.04, -0.14 - stride * 0.6, walkF);
        let aHeadRx = brE * 0.03;

        if ((ev.stunT || 0) > 0) {
          rotX = 0.16;
          aHeadRx = 0.28 + Math.sin(time * 15 + i) * 0.14;
          aLrx = -0.35;
          aRrx = -0.35;
        } else if (ev.windupP > 0) {
          // Telegraph / windup delay stance: lean back, raise arms & head before striking
          const w = Math.sin(Math.min(1, ev.windupP) * Math.PI * 0.5);
          aLrx = -w * 2.05;
          aRrx = -w * 2.05;
          aHeadRx = -w * 0.28;
          rotX = -w * 0.22;
        } else if (ev.swt > 0) {
          const p = 1 - ev.swt / Math.max(0.08, ev.swD);
          const dx = ev.tx - ev.x;
          const dz = ev.tz - ev.z;
          const dist = Math.max(0.01, Math.hypot(dx, dz));
          const reach = Math.min(dist * 0.34, 0.5);
          const lunge = Math.sin(p * Math.PI);
          const sw = Math.min(1, p / 0.42);
          lungeX = (dx / dist) * reach * lunge;
          lungeZ = (dz / dist) * reach * lunge;
          rotX = lunge * 0.32;
          aLrx = lerp(-2.05, 0.45, sw);
          aRrx = lerp(-2.05, 0.45, sw);
          aHeadRx = lunge * 0.22;
        }

        const anim = ev.mesh.userData.anim as
          | {
              head?: THREE.Group;
              lArm?: THREE.Group;
              rArm?: THREE.Group;
              lLeg?: THREE.Group;
              rLeg?: THREE.Group;
              tail?: THREE.Group;
              lWing?: THREE.Group;
              rWing?: THREE.Group;
              auraRing?: THREE.Group;
            }
          | undefined;
        if (anim) {
          const ak = 1 - Math.exp(-15 * dt);
          if (anim.lLeg) anim.lLeg.rotation.x += (-stride - anim.lLeg.rotation.x) * ak;
          if (anim.rLeg) anim.rLeg.rotation.x += (stride - anim.rLeg.rotation.x) * ak;
          if (anim.lArm) anim.lArm.rotation.x += (aLrx - anim.lArm.rotation.x) * ak;
          if (anim.rArm) anim.rArm.rotation.x += (aRrx - anim.rArm.rotation.x) * ak;
          if (anim.head) anim.head.rotation.x += (aHeadRx - anim.head.rotation.x) * ak;
          if (anim.tail) anim.tail.rotation.y = Math.sin(time * (walkF > 0.2 ? 4.2 : 2.2) + i) * 0.26;
          const wingBeat = ev.windupP > 0 ? 0.32 : Math.sin(time * (ev.group === 'raptor' ? 6.4 : 4.4) + i) * 0.22;
          if (anim.lWing) anim.lWing.rotation.z = wingBeat;
          if (anim.rWing) anim.rWing.rotation.z = -wingBeat;
          if (anim.auraRing) anim.auraRing.rotation.z += dt * (ev.windupP > 0 ? 3.2 : 1.0);
        }
        const hurtF = ev.hurtT > 0 ? Math.sin(Math.min(1, ev.hurtT / 0.22) * Math.PI) : 0;
        const knock = hurtF * 0.05;
        const knockX = -Math.sin(ev.yaw) * knock;
        const knockZ = -Math.cos(ev.yaw) * knock;
        ev.mesh.position.set(ev.x + lungeX + knockX, surfY + bobY + introLift, ev.z + lungeZ + knockZ);
        const stunYaw = (ev.stunT || 0) > 0 ? Math.sin(time * 12 + i) * 0.22 : 0;
        turn(ev.mesh, ev.yaw + stunYaw, 1 - Math.exp(-10 * dt));
        ev.curRotX = (ev.curRotX || 0) + (rotX - (ev.curRotX || 0)) * (1 - Math.exp(-16 * dt));
        ev.mesh.rotation.x = ev.curRotX;
        ev.mesh.rotation.z = (ev.stunT || 0) > 0 ? Math.sin(time * 13 + i) * 0.16 : hurtF * 0.075;
      }
    }
  }

  private pushTowerLog(text: string, tone: TowerCombatLogEntry['tone']): void {
    this.towerRun.logs.unshift({ id: this.towerLogSeq++, text, tone });
    if (this.towerRun.logs.length > 10) {
      this.towerRun.logs.length = 10;
    }
  }

  private buildTowerPartyMember(vsIdx: number): TowerPartyMember | null {
    const v = this.world.vs[vsIdx];
    const d = v?.sx;
    if (!v || v.wk || !d) return null;
    const eff = this.getEffectiveStats(d);
    const maxHp = Math.max(20, eff[0]);
    const sectMax = Math.max(1, this.maxHpOf(d));
    const hpRatio = d.hp > 0 ? Math.max(0.25, Math.min(1, d.hp / sectMax)) : 1;
    const hp = Math.max(1, Math.min(maxHp, Math.round(maxHp * hpRatio)));
    const atkSpd = getDiscipleAttackSpeed(d);
    const atkInterval = Math.max(0.45, Math.min(2.2, 1.18 * atkSpd.intervalScale));
    const icon = d.ln >= 0 && LN[d.ln] ? LN[d.ln].i : '🥋';
    const color = d.ln >= 0 && LN[d.ln] ? '#' + LN[d.ln].c.toString(16).padStart(6, '0') : '#f4e8d0';
    return {
      vsIdx,
      name: d.name || `ศิษย์ #${this.eid(v)}`,
      icon,
      color,
      ln: d.ln,
      lv: d.lv,
      tier: d.t || 0,
      cp: this.cp(d),
      maxHp,
      hp,
      atk: this.getCombatAtkStat(d, eff),
      skillPower: this.getSkillPowerStat(d, eff),
      def: eff[2],
      spd: eff[3],
      qi: eff[4],
      atkInterval,
      atkTimer: 0.15 + Math.random() * 0.25,
      chargeCur: 0,
      chargeMax: atkSpd.chargeStacks,
      skCds: [0, 0, 0, 0],
      shieldT: 0,
      teamAtkBuffT: 0,
      guardT: 0,
      guardDur: this.getDiscipleDefenseProfile(d).guardDur,
      guardCd: Math.max(0, v.guardCd || 0),
      guardCdMax: this.getDiscipleDefenseProfile(d).guardCd,
      guardDeflectT: 0,
      dodgeT: 0,
      dodgeDur: 0.38,
      dodgeDir: 1,
      dmgDealt: 0,
      healDone: 0,
      takenDmg: 0,
      ko: false,
      duelSlot: 0,
      duelEnemyId: null,
      sessionWins: 0,
      pendingReturn: false,
    };
  }

  private syncTowerMemberToDisciple(p: TowerPartyMember): void {
    const v = this.world.vs[p.vsIdx];
    const d = v?.sx;
    if (!v || !d) return;
    const sectMax = Math.max(1, this.maxHpOf(d));
    d.hp = p.ko || p.hp <= 0 ? 0 : Math.max(0.5, (p.hp / Math.max(1, p.maxHp)) * sectMax);
    if (v.skCds) {
      for (let si = 0; si < 4; si++) v.skCds[si] = p.skCds[si] || 0;
    }
    v.shieldT = p.shieldT;
    v.teamAtkBuffT = p.teamAtkBuffT;
    v.guardT = p.guardT;
    v.guardDur = p.guardDur;
    v.guardCd = p.guardCd;
    v.guardCdMax = p.guardCdMax;
  }

  private stepTowerEnemyPatrol(
    ev: (typeof this.towerArenaEnemies)[number],
    isBoss: boolean,
    dt: number,
    cx: number,
    cz: number,
    arenaMaxR: number
  ): void {
    if (ev.patrolWait > 0) {
      ev.patrolWait = Math.max(0, ev.patrolWait - dt);
      const brake = Math.exp(-12 * dt);
      ev.vx *= brake;
      ev.vz *= brake;
      if (Math.hypot(ev.vx, ev.vz) < 0.03) {
        ev.vx = 0;
        ev.vz = 0;
      }
      return;
    }

    const dx = ev.tx - ev.x;
    const dz = ev.tz - ev.z;
    const dd = Math.hypot(dx, dz);
    if (dd <= 0.2) {
      ev.vx = 0;
      ev.vz = 0;
      const next = this.pickEternalArenaSpot(cx, cz, 0.35, 2.75, ev.x, ev.z);
      ev.tx = next.x;
      ev.tz = next.z;
      ev.patrolWait = rnd(0.9, 2.4);
      return;
    }

    let ux = dx / dd;
    let uz = dz / dd;
    for (const peer of this.towerArenaEnemies) {
      if (peer === ev || !peer.mesh.visible) continue;
      const pdx = ev.x - peer.x;
      const pdz = ev.z - peer.z;
      const pd = Math.hypot(pdx, pdz);
      const avoidR = 1.05;
      if (pd > 1e-4 && pd < avoidR) {
        const push = ((avoidR - pd) / avoidR) * 1.25;
        ux += (pdx / pd) * push;
        uz += (pdz / pd) * push;
      }
    }
    const ul = Math.hypot(ux, uz) || 1;
    ux /= ul;
    uz /= ul;

    const pSpd = (isBoss ? 0.4 : 0.52) * Math.max(0.75, Math.min(1.25, ev.moveSpd || 1));
    const kv = 1 - Math.exp(-8 * dt);
    ev.vx += (ux * pSpd - ev.vx) * kv;
    ev.vz += (uz * pSpd - ev.vz) * kv;
    ev.x += ev.vx * dt;
    ev.z += ev.vz * dt;

    const rFromC = Math.hypot(ev.x - cx, ev.z - cz);
    if (rFromC > arenaMaxR) {
      ev.x = cx + ((ev.x - cx) / rFromC) * arenaMaxR;
      ev.z = cz + ((ev.z - cz) / rFromC) * arenaMaxR;
    }
    if (Math.hypot(ev.vx, ev.vz) > 0.06) {
      ev.yaw = Math.atan2(ev.vx, ev.vz);
    }
  }

  private resolveTowerArenaCollisions(cx: number, cz: number, arenaMaxR: number, dt: number): void {
    const run = this.towerRun;
    type ColEnt = {
      x: number;
      z: number;
      r: number;
      isEnemy: boolean;
      isKo: boolean;
      ev?: SectSystem['towerArenaEnemies'][number];
      pv?: SectSystem['towerArenaParties'][number];
      koV?: VillagerEntity;
    };
    const ents: ColEnt[] = [];

    for (const ev of this.towerArenaEnemies) {
      const rt = run.enemies.find((e) => e.id === ev.id);
      if (!rt || rt.hp <= 0) continue;
      const baseR = rt.isBoss ? 0.62 : rt.isElite ? 0.5 : 0.42;
      ents.push({
        x: ev.x,
        z: ev.z,
        r: baseR * (1 + (rt.scaleBonus || 0) * 0.55),
        isEnemy: true,
        isKo: false,
        ev,
      });
    }

    for (const pv of this.towerArenaParties) {
      if (pv.jumpT > 0) continue;
      ents.push({
        x: pv.x,
        z: pv.z,
        r: 0.24,
        isEnemy: false,
        isKo: false,
        pv,
      });
    }

    for (const v of this.world.vs) {
      const d = v.sx;
      if (!v.wk && d && d.st === 'tower' && d.ko && v.hold && !v.towerJumpRet && !v.towerJumpIn) {
        const isChant = typeof d.ko === 'object' && (d.ko.ph ?? 0) >= 1;
        ents.push({
          x: v.m.position.x,
          z: v.m.position.z,
          r: isChant ? 0.46 : 0.36,
          isEnemy: false,
          isKo: true,
          koV: v,
        });
      }
    }

    if (ents.length < 2) return;

    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < ents.length; i++) {
        const a = ents[i];
        for (let j = i + 1; j < ents.length; j++) {
          const b = ents[j];
          const dx = a.x - b.x;
          const dz = a.z - b.z;
          const d = Math.hypot(dx, dz);
          const minD = a.r + b.r;
          if (d >= minD) continue;

          let nx: number;
          let nz: number;
          if (d < 1e-4) {
            const ang = ((i * 2.17 + j * 1.63) % (Math.PI * 2));
            nx = Math.cos(ang);
            nz = Math.sin(ang);
          } else {
            nx = dx / d;
            nz = dz / d;
          }
          const overlap = minD - d;

          if (a.isEnemy && !b.isEnemy) {
            // Monster always yields 100% — never pushes active or KO crawling disciples
            a.x += nx * overlap;
            a.z += nz * overlap;
          } else if (b.isEnemy && !a.isEnemy) {
            b.x -= nx * overlap;
            b.z -= nz * overlap;
          } else if (a.isKo && !b.isKo) {
            b.x -= nx * overlap;
            b.z -= nz * overlap;
          } else if (b.isKo && !a.isKo) {
            a.x += nx * overlap;
            a.z += nz * overlap;
          } else {
            const half = overlap * 0.5;
            a.x += nx * half;
            a.z += nz * half;
            b.x -= nx * half;
            b.z -= nz * half;
          }
        }
        if (!a.isKo) {
          const rC = Math.hypot(a.x - cx, a.z - cz);
          if (rC > arenaMaxR) {
            a.x = cx + ((a.x - cx) / rC) * arenaMaxR;
            a.z = cz + ((a.z - cz) / rC) * arenaMaxR;
          }
        }
      }
    }

    const smoothK = 1 - Math.exp(-22 * dt);
    const colBrake = Math.exp(-8 * dt);
    for (const ent of ents) {
      if (ent.ev) {
        const dx = ent.x - ent.ev.x;
        const dz = ent.z - ent.ev.z;
        if (Math.hypot(dx, dz) > 0.002) {
          ent.ev.x += dx * smoothK;
          ent.ev.z += dz * smoothK;
          ent.ev.vx *= colBrake;
          ent.ev.vz *= colBrake;
        }
      } else if (ent.pv) {
        ent.pv.x += (ent.x - ent.pv.x) * smoothK;
        ent.pv.z += (ent.z - ent.pv.z) * smoothK;
      }
    }
  }

  private handleTowerEnemyDefeated(tgt: TowerEnemyRuntime, killer: TowerPartyMember): void {
    const tw = this.getTowerState();
    const lootMul = this.getTowerBonus().lootMul;
    const base = getEternalEnemyRewards(tgt);
    const coins = Math.round(base.gems * lootMul);
    const es = base.es;
    const exp = Math.round(base.exp * lootMul);

    this.cb.addGems(coins);
    if (es > 0) this.st.es += es;
    this.towerRun.loot.gems += coins;
    this.towerRun.loot.es += es;
    this.towerRun.loot.exp += exp;

    const killerV = this.world.vs[killer.vsIdx];
    const towerQuestKind: DiscipleQuestKind = tgt.isBoss ? 'boss' : 'kill';
    for (const pm of this.towerRun.party) {
      if (pm.ko) continue;
      const pv = this.world.vs[pm.vsIdx];
      if (!pv || pv.wk || !pv.sx) continue;
      this.advanceDiscipleQuest(pv, towerQuestKind, 1);
      if (pm.vsIdx !== killer.vsIdx) {
        pm.lv = pv.sx.lv;
        pm.cp = this.cp(pv.sx);
      }
    }
    if (killerV && !killerV.wk && killerV.sx) {
      this.grantDiscipleExp(killerV, exp);
      killer.lv = killerV.sx.lv;
      killer.cp = this.cp(killerV.sx);
    }

    const dropChance = tgt.isBoss ? 0.7 : tgt.isElite ? 0.24 : 0.08;
    if (Math.random() < dropChance) {
      const rank: MonsterDropRank = tgt.isBoss ? 'boss' : tgt.isElite ? 'elite' : 'normal';
      const tMin = Math.max(1, tgt.lv);
      const tMax = Math.max(tMin + 2, tgt.lv + 3);
      const dropGear = rollMonsterDropGear({
        monsterLvMin: tMin,
        monsterLvMax: tMax,
        rank,
        zoneIdx: Math.floor(tgt.lv / 12),
        worldTier: this.st.wt || 0,
        focusLineage: killer.ln >= 0 ? killer.ln : null,
      });
      const prefMember = this.world.vs[killer.vsIdx];
      const res = this.autoLootAndEquipGear(dropGear, prefMember, { silent: false });
      const dropLabel = res.upgraded
        ? `${dropGear.icon} ${dropGear.name} [${GEAR_RARITY_NAME[dropGear.rarity]} Lv.${dropGear.lv}] → ⬆️ ${res.equippedName}`
        : `${dropGear.icon} ${dropGear.name} [${GEAR_RARITY_NAME[dropGear.rarity]} Lv.${dropGear.lv}] (+${res.soldCoins}🪙)`;
      this.towerRun.loot.weapons.push(dropLabel);
      this.pushTowerLog(`🎁 ดรอป${GEAR_SLOT_SHORT[dropGear.slot]}: ${dropLabel}`, 'clear');
    }

    if (tgt.isBoss) {
      if (Math.random() < SKIN_TICKET_BOSS_RATES.towerBossChance) {
        this.addSkinTickets(1);
        this.towerRun.loot.tickets = (this.towerRun.loot.tickets || 0) + 1;
        this.pushTowerLog('🎫 บอสดรอปตั๋วสุ่มสกิน +1 🎫', 'clear');
      }
      if (Math.random() < 0.5) {
        this.addLineageScrolls(1);
        this.towerRun.loot.scrolls = (this.towerRun.loot.scrolls || 0) + 1;
        this.pushTowerLog('📜 บอสดรอปยันต์เปลี่ยนสาย +1 📜', 'clear');
      }
      if (this.v !== 1 && this.cb.isTowerCloseVisible()) {
        this.cb.sfx('boss_kill');
      }
    } else if (tgt.isElite && Math.random() < 0.15) {
      this.addLineageScrolls(1);
      this.towerRun.loot.scrolls = (this.towerRun.loot.scrolls || 0) + 1;
      this.pushTowerLog('📜 เอลีทดรอปยันต์เปลี่ยนสาย +1 📜', 'clear');
    }

    tw.totalClears = (tw.totalClears || 0) + 1;
    if (tgt.isBoss || tw.totalClears % 2 === 0) {
      this.recordSectProgress('tower', 1);
      tw.bestFloor = Math.max(tw.bestFloor || 0, Math.floor(tw.totalClears / 3));
    }

    tgt.pendingAtk = null;
    tgt.respawnT =
      Math.round((tgt.isBoss ? rnd(5.0, 6.8) : tgt.isElite ? rnd(3.8, 5.2) : rnd(2.8, 4.2)) * 10) / 10;
    killer.sessionWins = (killer.sessionWins || 0) + 1;
    const canRaid = !!(this.st.raid && !this.st.rest && this.IS.length > 0 && killer.ln >= 0 && killer.lv >= 5);
    const hasCombatQuest = !!(
      killerV?.sx?.quest &&
      killerV.sx.quest.cur < killerV.sx.quest.target &&
      (killerV.sx.quest.kind === 'kill' || killerV.sx.quest.kind === 'boss')
    );
    const lowHpReturn = killer.hp < killer.maxHp * 0.42;
    const waitingCandidates = this.getTowerFreeCandidateIndices().length > 0;
    const shouldRotateToRaid =
      canRaid && (hasCombatQuest || (killer.sessionWins >= 3 && !!killerV?.sx && this.zoneGo(killerV.sx) >= 0));
    const shouldRotateSlot = killer.sessionWins >= 4 && waitingCandidates;

    if (lowHpReturn || shouldRotateToRaid || shouldRotateSlot) {
      killer.pendingReturn = true;
      killer.postCombatWaitT = lowHpReturn ? 1.25 : 2.0;
      if (shouldRotateToRaid && killerV?.sx) {
        this.towerWantRaid.add(killerV.sx);
      }
      this.pushTowerLog(
        `🏆 ${killer.name} ชนะดวล ${tgt.name} (+${coins}🪙${es > 0 ? ` +${es}🔮` : ''}) · ${
          lowHpReturn ? 'กลับสำนักฟื้นตัว' : shouldRotateToRaid ? 'สลับไปเกาะอสูร' : 'สลับศิษย์ลงประลอง'
        }`,
        'clear'
      );
    } else {
      this.pushTowerLog(
        `🏆 ${killer.name} ชนะดวล ${tgt.name} (+${coins}🪙${es > 0 ? ` +${es}🔮` : ''}) · สุ่มคู่ใหม่ใน ${Math.ceil(tgt.respawnT)}วิ`,
        'clear'
      );
    }
    this.cb.onUiSync();
  }

  public stepTowerRun(dt: number): void {
    const run = this.towerRun;
    this.ensureTowerWaveInitialized();

    const cx = this.towerPagoda.position[0];
    const cz = this.towerPagoda.position[2];
    const surfY = this.towerPagoda.getSurfaceY();
    const arenaMaxR = 3.05;
    const isArenaVisible = this.v !== 1 && this.cb.isTowerCloseVisible();

    // Tick individual duel-slot respawns so each duelist waits briefly then gets a new random level-matched challenger
    for (let ei = run.enemies.length - 1; ei >= 0; ei--) {
      const e = run.enemies[ei];
      if (e.hp > 0) continue;
      e.pendingAtk = null;
      const waitingDuelist = run.party.find((p) => !p.ko && p.hp > 0 && p.duelSlot === e.slotIdx);
      if (!waitingDuelist) {
        run.enemies.splice(ei, 1);
        continue;
      }
      e.respawnT = Math.max(0, (e.respawnT || 0) - dt);
      if (e.respawnT <= 0) {
        const avoidGroups = run.enemies.filter((x, idx) => idx !== ei && x.hp > 0).map((x) => x.group);
        const fresh = createEternalEnemy(e.slotIdx, waitingDuelist.lv, this.towerSpawnSeq++, avoidGroups, {
          duelVsIdx: waitingDuelist.vsIdx,
          matchNearLv: waitingDuelist.lv,
        });
        fresh.atkTimer = Math.max(fresh.atkTimer, 1.5);
        run.enemies[ei] = fresh;
        waitingDuelist.duelEnemyId = fresh.id;
        const waitPv = this.towerArenaParties.find((x) => x.vsIdx === waitingDuelist.vsIdx);
        const sp = waitPv
          ? this.getEternalMonsterSpawnPoint(waitPv.x, waitPv.z, waitPv.yaw, cx, cz, e.slotIdx)
          : undefined;
        this.spawnEternalEnemyVisual(
          fresh,
          true,
          sp && waitPv ? { x: sp.x, z: sp.z, faceX: waitPv.x, faceZ: waitPv.z, introFadeSec: 0.52 } : undefined
        );
        if (waitPv) {
          waitPv.introPhase = 'spawn_wait';
          waitPv.spawnWaitT = 0.85;
          waitPv.entryWaitT = 0.85;
          waitPv.readyT = 0.85;
        }
        const evNew = this.towerArenaEnemies.find((x) => x.id === fresh.id && !x.despawnMode);
        if (isArenaVisible && !this.FAR && evNew) {
          this.world.fx.eternalMonsterSpawnFx(
            evNew.x,
            surfY + 0.02,
            evNew.z,
            fresh.colorHex,
            evNew.baseScale / 0.37,
            fresh.isBoss,
            fresh.isElite
          );
          this.cb.pop(evNew.x, evNew.z, `${fresh.icon} คู่ดวนใหม่ Lv.${fresh.lv}!`);
        }
        const tierTag = this.getEternalMatchTierTag(fresh.matchTier);
        this.pushTowerLog(
          `🎲 ${waitingDuelist.name} (Lv.${waitingDuelist.lv}) พบคู่ดวนใหม่: ${fresh.icon} ${fresh.name} (Lv.${fresh.lv} · ${tierTag})`,
          'hit'
        );
        this.cb.onUiSync();
      }
    }

    const activeParty = run.party.filter((p) => !p.ko && p.hp > 0);
    if (!activeParty.length) {
      run.phase = 'idle';
      run.party = [];
      run.enemies = [];
      this.towerArenaParties = [];
      return;
    }

    run.phase = 'fighting';

    // Periodic Alchemist self-sustenance in 1-on-1 duels (no team healing across separate duel pairs)
    run.healTickAcc += dt;
    if (run.healTickAcc >= 1.0) {
      run.healTickAcc -= 1.0;
      for (const healer of activeParty) {
        if (healer.ln !== 3 || healer.hp >= healer.maxHp) continue;
        const vHealer = this.world.vs[healer.vsIdx];
        const healBfMul = (vHealer?.sx?.bf?.k === 3 ? 1.3 : 1) * (vHealer?.sx?.bf?.cam ? 1.15 : 1);
        const rawHeal = (healer.qi * 0.55 + healer.maxHp * 0.022) * healBfMul;
        const actual = Math.min(Math.max(0, healer.maxHp - healer.hp), rawHeal);
        healer.hp += actual;
        healer.healDone += actual;
        if (vHealer?.sx && actual > 0) this.addCombatHeal(vHealer.sx, actual);
        if (actual >= 1 && isArenaVisible) {
          const pvH = this.towerArenaParties.find((x) => x.vsIdx === healer.vsIdx);
          if (pvH) this.world.fx.flash(pvH.x, surfY + 0.45, pvH.z, 0x62f5a8, 0.4, 0.25);
        }
      }
    }

    const mcTower = this.world.manualControl;
    for (let pi = 0; pi < activeParty.length; pi++) {
      const p = activeParty[pi];
      const pv = this.towerArenaParties.find((x) => x.vsIdx === p.vsIdx);
      const v = this.world.vs[p.vsIdx];
      const d = v?.sx;
      if (!pv || !v || !d) continue;
      const rig = v.av2 || (v.av2 = this.mkAv(v));
      const isManualTower = mcTower.active && mcTower.vsIdx === p.vsIdx && !p.ko;

      if (pv.hurtT > 0) pv.hurtT = Math.max(0, pv.hurtT - dt);
      if (pv.landT > 0) pv.landT = Math.max(0, pv.landT - dt);
      for (let sIdx = 0; sIdx < 4; sIdx++) {
        if (p.skCds[sIdx] > 0) {
          p.skCds[sIdx] = Math.max(0, p.skCds[sIdx] - dt);
        }
      }
      const prevTowerGuardT = p.guardT;
      if (p.guardT > 0) {
        p.guardT = Math.max(0, p.guardT - dt);
      } else if (p.guardCd > 0) {
        p.guardCd = Math.max(0, p.guardCd - dt);
      }
      if (prevTowerGuardT > 0 && p.guardT <= 0) {
        this.world.fx.cancelGuardBarrier(`g:${pv.vsIdx}`);
      }
      if (p.guardT <= 0 && v.atkMove?.name === '🛡️ ตั้งท่าป้องกัน') {
        v.atkMove = null;
      }
      if (p.guardDeflectT > 0) p.guardDeflectT = Math.max(0, p.guardDeflectT - dt);
      if (p.dodgeT > 0) p.dodgeT = Math.max(0, p.dodgeT - dt);
      pv.guardCd = p.guardCd;
      pv.guardT = p.guardT;
      pv.guardDeflectT = p.guardDeflectT;
      pv.dodgeT = p.dodgeT;
      if (p.shieldT > 0) p.shieldT = Math.max(0, p.shieldT - dt);
      if (p.teamAtkBuffT > 0) p.teamAtkBuffT = Math.max(0, p.teamAtkBuffT - dt);

      // Phase 1 after landing: walk forward onto the arena before any monster spawns
      if (pv.introPhase === 'walk') {
        pv.waitingRespawn = false;
        const destX = pv.walkToX ?? pv.tx;
        const destZ = pv.walkToZ ?? pv.tz;
        const wdx = destX - pv.x;
        const wdz = destZ - pv.z;
        const wdd = Math.hypot(wdx, wdz);
        pv.y += (surfY - pv.y) * Math.min(1, dt * 10);
        v.atkMove = null;
        if (wdd > 0.14) {
          let ux = wdx / wdd;
          let uz = wdz / wdd;
          for (const peer of this.towerArenaParties) {
            if (peer === pv) continue;
            const pdx = pv.x - peer.x;
            const pdz = pv.z - peer.z;
            const pd = Math.hypot(pdx, pdz);
            if (pd > 1e-4 && pd < 0.52) {
              const w = ((0.52 - pd) / 0.52) * 0.9;
              ux += (pdx / pd) * w;
              uz += (pdz / pd) * w;
            }
          }
          const ul = Math.hypot(ux, uz) || 1;
          ux /= ul;
          uz /= ul;
          const moveMulWalk = getDiscipleMoveSpeed(d).totalMul;
          const ramp = isManualTower ? 1 : Math.min(1, Math.max(0.38, wdd / 0.45));
          const walkSpd = (isManualTower ? 3.2 : 2.18) * Math.max(0.88, Math.min(1.42, moveMulWalk)) * ramp;
          const kv = 1 - Math.exp(-10 * dt);
          pv.vx += (ux * walkSpd - pv.vx) * kv;
          pv.vz += (uz * walkSpd - pv.vz) * kv;
          pv.x += pv.vx * dt;
          pv.z += pv.vz * dt;
          const pFromC = Math.hypot(pv.x - cx, pv.z - cz);
          if (pFromC > arenaMaxR) {
            pv.x = cx + ((pv.x - cx) / pFromC) * arenaMaxR;
            pv.z = cz + ((pv.z - cz) / pFromC) * arenaMaxR;
          }
          if (Math.hypot(pv.vx, pv.vz) > 0.08) {
            pv.yaw = Math.atan2(pv.vx, pv.vz);
          } else {
            pv.yaw = Math.atan2(wdx, wdz);
          }
        } else {
          pv.vx = 0;
          pv.vz = 0;
          const walkDirX = (pv.walkToX ?? pv.x) - pv.baseX;
          const walkDirZ = (pv.walkToZ ?? pv.z) - pv.baseZ;
          if (Math.hypot(walkDirX, walkDirZ) > 0.05) {
            pv.yaw = Math.atan2(walkDirX, walkDirZ);
          }
          pv.spawnAnchorX = pv.x;
          pv.spawnAnchorZ = pv.z;

          const avoidGroups = run.enemies.filter((x) => x.hp > 0).map((x) => x.group);
          const fresh = createEternalEnemy(p.duelSlot, p.lv, this.towerSpawnSeq++, avoidGroups, {
            duelVsIdx: p.vsIdx,
            matchNearLv: p.lv,
          });
          fresh.atkTimer = Math.max(fresh.atkTimer, 1.55);
          for (let ei = run.enemies.length - 1; ei >= 0; ei--) {
            if (run.enemies[ei].slotIdx === p.duelSlot || run.enemies[ei].duelVsIdx === p.vsIdx) {
              run.enemies.splice(ei, 1);
            }
          }
          run.enemies.push(fresh);
          p.duelEnemyId = fresh.id;

          const sp = this.getEternalMonsterSpawnPoint(pv.x, pv.z, pv.yaw, cx, cz, p.duelSlot);
          this.spawnEternalEnemyVisual(fresh, true, {
            x: sp.x,
            z: sp.z,
            faceX: pv.x,
            faceZ: pv.z,
            introFadeSec: 0.52,
          });
          pv.tx = sp.x;
          pv.tz = sp.z;
          pv.yaw = Math.atan2(sp.x - pv.x, sp.z - pv.z);
          pv.flankA = Math.atan2(pv.z - sp.z, pv.x - sp.x);
          pv.introPhase = 'spawn_wait';
          pv.spawnWaitT = 1.25;
          pv.entryWaitT = 1.25;
          pv.readyT = 1.25;

          const evInit = this.towerArenaEnemies.find((x) => x.id === fresh.id && !x.despawnMode);
          if (isArenaVisible && !this.FAR) {
            this.world.fx.eternalMonsterSpawnFx(
              sp.x,
              surfY + 0.02,
              sp.z,
              fresh.colorHex,
              evInit ? evInit.baseScale / 0.37 : 1,
              fresh.isBoss,
              fresh.isElite
            );
            this.cb.pop(sp.x, sp.z, `${fresh.icon} ${fresh.name}!`);
          }
          const tierTag = this.getEternalMatchTierTag(fresh.matchTier);
          this.pushTowerLog(
            `⚔️ ${p.name} (Lv.${p.lv}) พบคู่ดวน: ${fresh.icon} ${fresh.name} (Lv.${fresh.lv} · ${tierTag})`,
            'hit'
          );
          this.cb.onUiSync();
        }
        rig.guardT = pv.guardT;
        rig.guardDur = pv.guardDur;
        rig.guardCd = pv.guardCd;
        rig.guardCdMax = pv.guardCdMax;
        rig.guardDeflectT = pv.guardDeflectT;
        rig.dodgeT = pv.dodgeT;
        rig.dodgeDur = pv.dodgeDur;
        rig.dodgeDir = pv.dodgeDir;
        rig.swt = pv.swt;
        rig.chargeHold = false;
        this.syncTowerMemberToDisciple(p);
        continue;
      }

      // Resolve strict 1-on-1 duel opponent in this disciple's duelSlot
      let slotEnemy = run.enemies.find((e) => e.id === p.duelEnemyId) || run.enemies.find((e) => e.slotIdx === p.duelSlot);
      if (!slotEnemy) {
        const freeOpp = run.enemies.find(
          (e) => e.hp > 0 && e.duelVsIdx == null && this.isEternalLevelMatched(e.lv, p.lv)
        );
        if (freeOpp) {
          freeOpp.duelVsIdx = p.vsIdx;
          p.duelSlot = freeOpp.slotIdx;
          p.duelEnemyId = freeOpp.id;
          slotEnemy = freeOpp;
        }
      }

      const duelAnchorX = pv.spawnAnchorX ?? pv.x;
      const duelAnchorZ = pv.spawnAnchorZ ?? pv.z;

      // Waiting between 1-on-1 rounds while defeated opponent is on respawn cooldown
      if (!slotEnemy || slotEnemy.hp <= 0) {
        pv.waitingRespawn = true;
        pv.chargeHold = false;
        pv.chargeT = 0;
        pv.pendingCharge = false;
        pv.chargeSeq = null;
        pv.chargeStepIdx = 0;
        pv.pendingSkill = null;
        pv.swt = Math.max(0, pv.swt - dt);
        if (p.hp > 0 && p.hp < p.maxHp) {
          p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.015 * dt);
        }
        v.atkMove = {
          name: `⏳ รอคู่ดวนใหม่ (${Math.max(1, Math.ceil(slotEnemy?.respawnT || 1))}วิ)`,
          t: 0.4,
          hv: false,
        };
        // Gentle arena-side pacing near duelAnchor while anticipating next opponent (or free manual control)
        if (isManualTower) {
          const jMag = Math.hypot(mcTower.moveX, mcTower.moveZ);
          const dashActive = mcTower.dashT > 0;
          const moveMulWait = getDiscipleMoveSpeed(d).totalMul;
          const walkSpdWait = 2.65 * Math.max(0.85, Math.min(1.45, moveMulWait));
          const tgtVx = dashActive ? mcTower.dashVx : jMag > 0.04 ? mcTower.moveX * walkSpdWait : 0;
          const tgtVz = dashActive ? mcTower.dashVz : jMag > 0.04 ? mcTower.moveZ * walkSpdWait : 0;
          const kv = 1 - Math.exp(-(dashActive ? 30 : jMag > 0.04 ? 20 : 24) * dt);
          pv.vx += (tgtVx - pv.vx) * kv;
          pv.vz += (tgtVz - pv.vz) * kv;
          pv.x += pv.vx * dt;
          pv.z += pv.vz * dt;
          const pWaitC = Math.hypot(pv.x - cx, pv.z - cz);
          if (pWaitC > arenaMaxR) {
            pv.x = cx + ((pv.x - cx) / pWaitC) * arenaMaxR;
            pv.z = cz + ((pv.z - cz) / pWaitC) * arenaMaxR;
          }
          if (dashActive && isArenaVisible && !this.FAR && Math.random() < dt * 18) {
            this.world.fx.jumpSideWind(pv.x, surfY + 0.08, pv.z, pv.vx, pv.vz, 0x9ef6ff, 0.48);
          }
          if (jMag > 0.06 || dashActive) {
            pv.yaw = Math.atan2(pv.vx, pv.vz);
          }
        } else {
          const paceYaw = Math.atan2(cx - duelAnchorX, cz - duelAnchorZ);
          const paceSw = Math.sin(this.frTime * 1.15 + pi * 1.9);
          const paceTargetX = duelAnchorX + Math.cos(paceYaw) * (paceSw * 0.32);
          const paceTargetZ = duelAnchorZ - Math.sin(paceYaw) * (paceSw * 0.32);
          const wdx = paceTargetX - pv.x;
          const wdz = paceTargetZ - pv.z;
          const wdd = Math.hypot(wdx, wdz);
          if (wdd > 0.16) {
            const paceSpd = wdd > 0.65 ? 1.55 : 0.68;
            const kv = 1 - Math.exp(-7 * dt);
            pv.vx += ((wdx / wdd) * paceSpd - pv.vx) * kv;
            pv.vz += ((wdz / wdd) * paceSpd - pv.vz) * kv;
            pv.x += pv.vx * dt;
            pv.z += pv.vz * dt;
            pv.yaw = wdd > 0.65 ? Math.atan2(pv.vx, pv.vz) : paceYaw + Math.sin(this.frTime * 1.3 + pi) * 0.25;
          } else {
            const brake = Math.exp(-10 * dt);
            pv.vx *= brake;
            pv.vz *= brake;
            pv.yaw = paceYaw + Math.sin(this.frTime * 1.2 + pi * 1.4) * 0.28;
          }
        }
        if (pv.jumpT > 0) {
          pv.jumpT = Math.max(0, pv.jumpT - dt);
          const jU = 1 - pv.jumpT / Math.max(0.1, pv.jumpDur || 0.96);
          const qj = evalQinggongJump(jU, pv.jumpType === 'slam' ? 1.22 : 1.32);
          pv.y = surfY + qj.arc * (pv.jumpH || 0.56);
        } else {
          pv.y += (surfY - pv.y) * Math.min(1, dt * 10);
        }
        rig.guardT = pv.guardT;
        rig.guardDur = pv.guardDur;
        rig.guardCd = pv.guardCd;
        rig.guardCdMax = pv.guardCdMax;
        rig.guardDeflectT = pv.guardDeflectT;
        rig.dodgeT = pv.dodgeT;
        rig.dodgeDur = pv.dodgeDur;
        rig.dodgeDir = pv.dodgeDir;
        rig.swt = pv.swt;
        rig.chargeHold = false;
        this.syncTowerMemberToDisciple(p);
        continue;
      }

      pv.waitingRespawn = false;
      slotEnemy.duelVsIdx = p.vsIdx;
      p.duelEnemyId = slotEnemy.id;
      const primaryEnemy = slotEnemy;
      const targetEv = this.towerArenaEnemies.find((x) => x.id === primaryEnemy.id);
      if (!targetEv) continue;

      // Phase 2 after monster spawns: brief standoff pause so monster clearly appears before combat starts
      if (pv.introPhase === 'spawn_wait') {
        pv.spawnWaitT = Math.max(0, (pv.spawnWaitT || 0) - dt * (isManualTower ? 2.2 : 1));
        pv.entryWaitT = pv.spawnWaitT;
        pv.readyT = Math.max(pv.readyT, pv.spawnWaitT);
        const brake = Math.exp(-14 * dt);
        pv.vx *= brake;
        pv.vz *= brake;
        if (Math.hypot(pv.vx, pv.vz) < 0.03) {
          pv.vx = 0;
          pv.vz = 0;
        } else {
          pv.x += pv.vx * dt;
          pv.z += pv.vz * dt;
        }
        pv.y += (surfY - pv.y) * Math.min(1, dt * 10);
        pv.tx = targetEv.x;
        pv.tz = targetEv.z;
        pv.yaw = Math.atan2(targetEv.x - pv.x, targetEv.z - pv.z);
        v.atkMove = null;
        if (pv.spawnWaitT <= 0) {
          pv.introPhase = 'ready';
        }
        rig.guardT = pv.guardT;
        rig.guardDur = pv.guardDur;
        rig.guardCd = pv.guardCd;
        rig.guardCdMax = pv.guardCdMax;
        rig.guardDeflectT = pv.guardDeflectT;
        rig.dodgeT = pv.dodgeT;
        rig.dodgeDur = pv.dodgeDur;
        rig.dodgeDir = pv.dodgeDir;
        rig.swt = pv.swt;
        rig.readyT = pv.readyT;
        rig.chargeHold = false;
        this.syncTowerMemberToDisciple(p);
        continue;
      }

      if ((pv.entryWaitT || 0) > 0) {
        pv.entryWaitT = Math.max(0, (pv.entryWaitT || 0) - dt);
        pv.readyT = Math.max(pv.readyT, pv.entryWaitT);
      }

      const wProf = getWeaponCombatProfile(d);
      const animGroup = getWeaponAnimGroup(d);
      const atkSpd = getDiscipleAttackSpeed(d);
      const moveMul = getDiscipleMoveSpeed(d).totalMul;
      const isRanged = wProf.isRanged;
      const baseRange = Math.min(1.65, primaryEnemy.isBoss ? wProf.rangeBoss : wProf.rangeMinion);
      const inEntryStandoff = (pv.entryWaitT || 0) > 0;
      const inComboBurst =
        pv.swt > 0 || pv.readyT > 0 || pv.chargeHold || (!!pv.ch && pv.ci > 0 && pv.ci < pv.ch.length);

      let dd = 0;
      let moving = false;
      if (isManualTower) {
        pv.jumpT = 0;
        const jMag = Math.hypot(mcTower.moveX, mcTower.moveZ);
        const dashActive = mcTower.dashT > 0;
        const swingSlow = !dashActive && pv.swt > 0.04 ? 0.62 : 1;
        const walkSpd = 2.65 * Math.max(0.85, Math.min(1.45, moveMul)) * swingSlow;
        const tgtVx = dashActive ? mcTower.dashVx : jMag > 0.04 ? mcTower.moveX * walkSpd : 0;
        const tgtVz = dashActive ? mcTower.dashVz : jMag > 0.04 ? mcTower.moveZ * walkSpd : 0;
        const kv = 1 - Math.exp(-(dashActive ? 30 : jMag > 0.04 ? 20 : 24) * dt);
        pv.vx += (tgtVx - pv.vx) * kv;
        pv.vz += (tgtVz - pv.vz) * kv;
        pv.x += pv.vx * dt;
        pv.z += pv.vz * dt;
        if (dashActive && isArenaVisible && !this.FAR && Math.random() < dt * 18) {
          this.world.fx.jumpSideWind(pv.x, surfY + 0.08, pv.z, pv.vx, pv.vz, 0x9ef6ff, 0.48);
        }
        const edx = pv.x - targetEv.x;
        const edz = pv.z - targetEv.z;
        const edist = Math.hypot(edx, edz);
        const minC = Math.min(0.95, wProf.comfortDist * 0.85);
        if (edist > 1e-4 && edist < minC) {
          pv.x = targetEv.x + (edx / edist) * minC;
          pv.z = targetEv.z + (edz / edist) * minC;
        }
        const pFromC = Math.hypot(pv.x - cx, pv.z - cz);
        if (pFromC > arenaMaxR) {
          pv.x = cx + ((pv.x - cx) / pFromC) * arenaMaxR;
          pv.z = cz + ((pv.z - cz) / pFromC) * arenaMaxR;
        }
        pv.y += (surfY - pv.y) * Math.min(1, dt * 12);
        moving = Math.hypot(pv.vx, pv.vz) > 0.08;
        dd = Math.hypot(targetEv.x - pv.x, targetEv.z - pv.z);
      } else {
        pv.strafeT -= dt;
        if (pv.strafeT <= 0) {
          pv.strafeDir = -(pv.strafeDir || 1);
          pv.strafeT = rnd(2.2, 3.8);
        }
        const holdFooting = pv.swt > 0 || pv.chargeHold || p.guardT > 0 || inEntryStandoff;
        const orbitSpd =
          holdFooting
            ? 0
            : (pv.jumpT > 0 ? 0.46 : !inComboBurst ? (isRanged ? 0.3 : 0.22) : 0.14) *
              moveMul;
        pv.flankA += dt * orbitSpd * pv.strafeDir;

        if (pv.jumpT <= 0) {
          pv.jumpCd -= dt;
          const enemyClose = Math.hypot(pv.x - targetEv.x, pv.z - targetEv.z) < Math.min(1.15, wProf.comfortDist * 0.85);
          if (!inEntryStandoff && pv.jumpCd <= 0 && !pv.chargeHold && pv.swt <= 0 && pv.readyT <= 0 && (enemyClose || !inComboBurst)) {
            pv.jumpCd = p.ln === 0 || p.ln === 4 || p.ln === 8 || p.ln === 10 || p.ln === 11 ? rnd(4.0, 6.5) : rnd(5.2, 8.2);
            pv.strafeDir = -(pv.strafeDir || 1);
            pv.flankA += pv.strafeDir * rnd(0.35, 0.62);
            pv.jumpDur = rnd(0.82, 1.06) / Math.max(0.85, Math.min(1.32, moveMul));
            pv.jumpT = pv.jumpDur;
            pv.jumpH = isRanged ? rnd(0.45, 0.6) : rnd(0.48, 0.68);
            pv.jumpType = isRanged ? 'dodge' : 'leap';
            if (isArenaVisible) {
              this.world.fx.jumpWind(pv.x, surfY + 0.04, pv.z, 0xe4f7ff, 0.48, 'takeoff');
              this.cb.sfx('jump', pv.x, pv.z, { vol: 0.55 });
            }
          }
        }

        const radPulse = !holdFooting ? Math.sin(this.frTime * 1.15 + pi * 1.8) * (isRanged ? 0.1 : 0.07) : 0;
        const combatR = Math.max(primaryEnemy.isBoss ? 0.9 : 0.62, Math.min(1.55, baseRange + radPulse));
        let gx = targetEv.x + Math.cos(pv.flankA) * combatR;
        let gz = targetEv.z + Math.sin(pv.flankA) * combatR;

        // Keep each 1-on-1 duel anchored around the spot where this disciple walked in
        const anchorDist = Math.hypot(gx - duelAnchorX, gz - duelAnchorZ);
        if (anchorDist > 1.25) {
          const pull = Math.min(0.42, (anchorDist - 1.25) * 0.42);
          gx = lerp(gx, duelAnchorX, pull);
          gz = lerp(gz, duelAnchorZ, pull);
        }

        for (const evC of this.towerArenaEnemies) {
          const ed = run.enemies.find((x) => x.id === evC.id);
          if (!ed || ed.hp <= 0) continue;
          const edx = pv.x - evC.x;
          const edz = pv.z - evC.z;
          const edist = Math.hypot(edx, edz);
          const minC = Math.min(1.1, wProf.comfortDist);
          if (edist > 1e-4 && edist < minC) {
            const push = (minC - edist) * 1.05;
            gx += (edx / edist) * push;
            gz += (edz / edist) * push;
          }
        }

        const gFromC = Math.hypot(gx - cx, gz - cz);
        if (gFromC > arenaMaxR) {
          gx = cx + ((gx - cx) / gFromC) * arenaMaxR;
          gz = cz + ((gz - cz) / gFromC) * arenaMaxR;
        }

        const dx = gx - pv.x;
        const dz = gz - pv.z;
        dd = Math.hypot(dx, dz);
        const wasMoving = Math.hypot(pv.vx, pv.vz) > 0.14;
        moving =
          !inEntryStandoff &&
          (holdFooting && pv.jumpT <= 0 ? dd > 0.72 : dd > (wasMoving ? 0.14 : 0.32));
        if (moving) {
          let ux = dx / dd;
          let uz = dz / dd;
          for (const peer of this.towerArenaParties) {
            if (peer === pv) continue;
            const pdx = pv.x - peer.x;
            const pdz = pv.z - peer.z;
            const pd = Math.hypot(pdx, pdz);
            if (pd > 1e-4 && pd < 0.45) {
              const w = ((0.45 - pd) / 0.45) * 0.95;
              ux += (pdx / pd) * w;
              uz += (pdz / pd) * w;
            }
          }
          const ul = Math.hypot(ux, uz) || 1;
          ux /= ul;
          uz /= ul;
          const approachRamp = pv.jumpT > 0 ? 1 : Math.min(1, Math.max(0.28, dd / 0.65));
          const spd = (pv.jumpT > 0 ? 2.35 : 1.98) * Math.max(0.85, Math.min(1.45, moveMul)) * approachRamp;
          const kv = 1 - Math.exp(-10 * dt);
          pv.vx += (ux * spd - pv.vx) * kv;
          pv.vz += (uz * spd - pv.vz) * kv;
          pv.x += pv.vx * dt;
          pv.z += pv.vz * dt;
        } else {
          const dec = Math.exp(-12 * dt);
          pv.vx *= dec;
          pv.vz *= dec;
          if (Math.hypot(pv.vx, pv.vz) < 0.02) {
            pv.vx = 0;
            pv.vz = 0;
          } else {
            pv.x += pv.vx * dt;
            pv.z += pv.vz * dt;
          }
        }

        const pFromC = Math.hypot(pv.x - cx, pv.z - cz);
        if (pFromC > arenaMaxR) {
          pv.x = cx + ((pv.x - cx) / pFromC) * arenaMaxR;
          pv.z = cz + ((pv.z - cz) / pFromC) * arenaMaxR;
        }

        if (pv.jumpT > 0) {
          pv.jumpT = Math.max(0, pv.jumpT - dt);
          const jU = 1 - pv.jumpT / Math.max(0.1, pv.jumpDur || 0.96);
          const qj = evalQinggongJump(jU, pv.jumpType === 'slam' ? 1.22 : 1.32);
          pv.y = surfY + qj.arc * (pv.jumpH || 0.56);
          if (pv.jumpT <= 0) {
            pv.landT = 0.34;
            if (isArenaVisible) this.world.fx.jumpWind(pv.x, surfY + 0.03, pv.z, 0xe8f7ff, 0.46, 'land');
          }
        } else {
          pv.y += (surfY - pv.y) * Math.min(1, dt * 10);
        }
      }

      const aimYaw = Math.atan2(targetEv.x - pv.x, targetEv.z - pv.z);
      const distToEnemy = Math.hypot(targetEv.x - pv.x, targetEv.z - pv.z);
      const inStrikeReach = isManualTower || !moving || distToEnemy <= baseRange + 0.78;
      pv.tx = targetEv.x;
      pv.tz = targetEv.z;
      if (isManualTower) {
        if (mcTower.dashT > 0 && Math.hypot(pv.vx, pv.vz) > 0.1) {
          pv.yaw = Math.atan2(pv.vx, pv.vz);
        } else if (pv.swt > 0) {
          pv.yaw = distToEnemy <= Math.max(baseRange + 1.8, 3.2) ? aimYaw : (mcTower.aimYaw ?? pv.yaw);
        } else if (Math.hypot(mcTower.moveX, mcTower.moveZ) > 0.06) {
          pv.yaw = Math.atan2(mcTower.moveX, mcTower.moveZ);
        } else if (distToEnemy <= Math.max(baseRange + 1.6, 2.8)) {
          pv.yaw = aimYaw;
        }
      } else {
        pv.yaw = moving && dd > 1.25 && !inStrikeReach && pv.swt <= 0 && Math.hypot(pv.vx, pv.vz) > 0.25 ? Math.atan2(pv.vx, pv.vz) : aimYaw;
      }

      if (!isManualTower && pv.lastTargetId !== primaryEnemy.id && !inStrikeReach) {
        pv.needReady = 1;
        pv.ch = undefined;
        pv.ci = 0;
        pv.comboPause = 0;
      }
      pv.lastTargetId = primaryEnemy.id;

      pv.swt = Math.max(0, pv.swt - dt);
      if (isManualTower) {
        if (primaryEnemy.hp > 0) {
          this.addCombatTime(d, dt);
        }
        pv.needReady = 0;
        pv.readyT = 0;
        pv.chargeHold = false;
        pv.comboPause = 0;
        pv.cd = Math.max(0, pv.cd - dt);
        const defProfTower = this.getDiscipleDefenseProfile(d);
        if (
          mcTower.reqGuardT > 0 &&
          p.guardT <= 0 &&
          p.guardCd <= 0 &&
          pv.swt <= 0 &&
          !pv.chargeSeq
        ) {
          mcTower.reqGuardT = 0;
          p.guardDur = defProfTower.guardDur;
          p.guardT = defProfTower.guardDur;
          p.guardCdMax = defProfTower.guardCd;
          p.guardCd = defProfTower.guardCd;
          pv.guardDur = defProfTower.guardDur;
          pv.guardT = defProfTower.guardDur;
          pv.guardCdMax = defProfTower.guardCd;
          pv.guardCd = defProfTower.guardCd;
          pv.guardFxCd = 0;
          pv.cd = Math.max(pv.cd, 0.14);
          v.atkMove = { name: '🛡️ ตั้งท่าป้องกัน', t: defProfTower.guardDur, hv: false };
          if (isArenaVisible && !this.FAR) {
            const gCol = p.ln === 1 ? 0xffd24c : 0x6ce8ff;
            const gKey = `g:${pv.vsIdx}`;
            this.world.fx.guardBarrier(pv.x, surfY, pv.z, gCol, rig.grp.rotation.y, defProfTower.guardDur, gKey);
            this.world.fx.flash(pv.x, surfY + 0.48, pv.z, gCol, 0.42, 0.16);
            this.cb.sfx('guard_cast', pv.x, pv.z, { vol: 0.72, pitch: 1.05 });
            this.cb.pop(pv.x, pv.z, '🛡️ ตั้งท่าป้องกัน!');
          }
        }
        if (pv.guardT > 0 && pv.swt <= 0) {
          v.atkMove = { name: '🛡️ ตั้งท่าป้องกัน', t: Math.max(0.25, pv.guardT), hv: false };
          const gKey = `g:${pv.vsIdx}`;
          if (isArenaVisible && !this.FAR) {
            this.world.fx.syncGuardBarrier(gKey, pv.x, surfY, pv.z);
          } else {
            this.world.fx.cancelGuardBarrier(gKey);
          }
        } else if (pv.chargeSeq && pv.swt <= 0) {
          const spec = wProf.specialAttack;
          const nextIdx = (pv.chargeStepIdx ?? 0) + 1;
          if (nextIdx < pv.chargeSeq.length) {
            const step = pv.chargeSeq[nextIdx];
            const M = MV[step.moveId];
            pv.chargeStepIdx = nextIdx;
            pv.combo = step.moveId;
            pv.pendingSkill = null;
            pv.pendingCharge = true;
            pv.swD = pv.swt = M.d * atkSpd.animScale * 1.12 * step.durMul;
            pv.cd = pv.swt * 0.65;
            pv.drawn = 0;
            const tag = nextIdx === pv.chargeSeq.length - 1 ? `${nextIdx + 1}/${pv.chargeSeq.length} ปิดฉาก` : `${nextIdx + 1}/${pv.chargeSeq.length}`;
            v.atkMove = { name: `${spec.icon} [${tag}] ${spec.name}`, t: Math.max(pv.swD + 0.35, 0.9), hv: true, isCharged: true };
          } else {
            pv.chargeSeq = null;
            pv.chargeStepIdx = 0;
            pv.pendingCharge = false;
          }
        } else if (mcTower.reqSkillT > 0 && pv.swt <= 0 && !pv.chargeSeq) {
          mcTower.reqSkillT = 0;
          const kit = d.ln >= 0 ? LINEAGE_KITS[d.ln] : null;
          const sk = kit?.actives[mcTower.reqSkillIdx];
          if (sk && d.ln >= 0 && d.lv >= sk.unlockLv && (p.skCds[mcTower.reqSkillIdx] || 0) <= 0) {
            p.skCds[mcTower.reqSkillIdx] = sk.cd * Math.max(0.52, Math.min(1.25, atkSpd.skillCdScale));
            const M = MV[sk.moveId];
            pv.combo = sk.moveId;
            pv.pendingSkill = sk;
            pv.pendingCharge = false;
            pv.isSkill = true;
            pv.swD = pv.swt = M.d * atkSpd.animScale * this.skillDurationMul(d.ln, sk);
            pv.cd = pv.swt * 0.65;
            pv.drawn = 0;
            mcTower.aimYaw = distToEnemy <= Math.max(baseRange + 1.8, 3.2) ? aimYaw : pv.yaw;
            if (isArenaVisible && !this.FAR && (sk.slot === 'ult' || sk.slot === 's3')) {
              const auraCol = rig.wFxColor ?? getWeaponFxColor(d) ?? (d.ln >= 0 ? LN[d.ln].c : 0xffe07a);
              const isUltCast = sk.slot === 'ult';
              const auraDur = isUltCast ? Math.max(1.28, pv.swt + 0.55) : Math.max(0.88, pv.swt + 0.3);
              this.world.fx.ultimateAura(pv.x, surfY, pv.z, auraCol, isUltCast ? 'ult' : 's3', mcTower.aimYaw, auraDur, `u:${pv.vsIdx}`);
              if (isUltCast) this.cb.sfx('charge_ready', pv.x, pv.z, { vol: 0.72, pitch: 1.08 });
            }
            v.atkMove = { name: sk.name, t: Math.max(pv.swD + 0.25, 0.72), hv: sk.slot === 's3' || sk.slot === 'ult', skillSlot: sk.slot };
          }
        } else if (mcTower.reqAtkT > 0 && pv.swt <= 0 && pv.cd <= 0 && !pv.chargeSeq) {
          mcTower.reqAtkT = 0;
          mcTower.aimYaw = distToEnemy <= Math.max(baseRange + 1.8, 3.2) ? aimYaw : pv.yaw;
          if (pv.chg >= atkSpd.chargeStacks && wProf.specialAttack) {
            pv.chg = 0;
            p.chargeCur = 0;
            const spec = wProf.specialAttack;
            const chain = pickChargedComboChain(spec.choreo);
            const first = chain[0];
            const M = MV[first.moveId];
            pv.chargeSeq = chain;
            pv.chargeStepIdx = 0;
            pv.combo = first.moveId;
            pv.pendingSkill = null;
            pv.pendingCharge = true;
            pv.swD = pv.swt = M.d * atkSpd.animScale * 1.12 * first.durMul;
            pv.cd = pv.swt * 0.65;
            pv.drawn = 0;
            v.atkMove = { name: `${spec.icon} [1/${chain.length}] ${spec.name}`, t: Math.max(pv.swD + 0.35, 0.9), hv: true, isCharged: true };
            if (isArenaVisible && !this.FAR) {
              const auraCol = rig.wFxColor ?? getWeaponFxColor(d) ?? (d.ln >= 0 ? LN[d.ln].c : 0xffd24c);
              this.world.fx.ultimateAura(pv.x, surfY, pv.z, auraCol, 'charge', mcTower.aimYaw, 1.1, `u:${pv.vsIdx}`);
              this.cb.pop(pv.x, pv.z, `⚡ คอมโบชาร์จ! ${spec.name}`);
            }
          } else {
            if (!pv.ch || pv.ci >= pv.ch.length) {
              pv.ch = pickWeaponCombo(d);
              pv.ci = 0;
            }
            const id = pv.ch[pv.ci++];
            const M = MV[id];
            pv.combo = id;
            pv.pendingSkill = null;
            pv.pendingCharge = false;
            pv.isSkill = false;
            pv.swD = pv.swt = M.d * atkSpd.animScale * 0.88;
            pv.cd = pv.swt * 0.62;
            pv.drawn = 0;
            const moveName = wProf.moves[id] || (LN_MOVES[d.ln] || LN_MOVES[-1])[id] || 'โจมตี';
            v.atkMove = { name: moveName, t: Math.max(pv.swD + 0.25, 0.72), hv: id === 2 || id === 4 || id === 5 };
          }
        }
      } else if (inStrikeReach) {
        if (!inEntryStandoff && primaryEnemy.hp > 0) {
          this.addCombatTime(d, dt);
        }
        if (pv.needReady) {
          pv.readyT = rnd(0.22, 0.44);
          pv.needReady = 0;
        }
        const defProfTower = this.getDiscipleDefenseProfile(d);
        const pHpPctTower = p.maxHp > 0 ? p.hp / p.maxHp : 1;
        const enemyThreat = run.enemies.some((en) => {
          if (en.hp <= 0 || (en.stunT || 0) > 0 || !en.pendingAtk || en.pendingAtk.targetVsIdx !== p.vsIdx) {
            return false;
          }
          const worthGuard =
            en.pendingAtk.spec.isHeavy ||
            (en.isBoss ? pHpPctTower < 0.85 : pHpPctTower < 0.7);
          if (!worthGuard) return false;
          const enVis = this.towerArenaEnemies.find((x) => x.id === en.id);
          if (!enVis) return false;
          return Math.hypot(enVis.x - pv.x, enVis.z - pv.z) <= (en.pendingAtk.spec.range || 1.7) + 0.5;
        });
        if (
          !inEntryStandoff &&
          p.guardT <= 0 &&
          p.guardCd <= 0 &&
          pv.swt <= 0 &&
          !pv.chargeHold &&
          !pv.chargeSeq &&
          pv.jumpT <= 0 &&
          enemyThreat
        ) {
          p.guardDur = defProfTower.guardDur;
          p.guardT = defProfTower.guardDur;
          p.guardCdMax = defProfTower.guardCd;
          p.guardCd = defProfTower.guardCd;
          pv.guardDur = defProfTower.guardDur;
          pv.guardT = defProfTower.guardDur;
          pv.guardCdMax = defProfTower.guardCd;
          pv.guardCd = defProfTower.guardCd;
          pv.guardFxCd = 0;
          pv.readyT = 0;
          pv.cd = Math.max(pv.cd, 0.14);
          v.atkMove = {
            name: '🛡️ ตั้งท่าป้องกัน',
            t: defProfTower.guardDur,
            hv: false,
          };
          if (isArenaVisible && !this.FAR) {
            const gCol = p.ln === 1 ? 0xffd24c : 0x6ce8ff;
            const gKey = `g:${pv.vsIdx}`;
            this.world.fx.guardBarrier(pv.x, surfY, pv.z, gCol, rig.grp.rotation.y, defProfTower.guardDur, gKey);
            this.world.fx.flash(pv.x, surfY + 0.48, pv.z, gCol, 0.42, 0.16);
            this.cb.sfx('guard_cast', pv.x, pv.z, { vol: 0.72, pitch: 1.05 });
            this.cb.pop(pv.x, pv.z, '🛡️ ตั้งท่าป้องกัน!');
          }
        }

        if (pv.readyT > 0 && !pv.chargeHold && pv.guardT <= 0) {
          pv.readyT = Math.max(0, pv.readyT - dt);
        } else if (pv.guardT > 0 && pv.swt <= 0 && !pv.chargeHold) {
          pv.readyT = 0;
          pv.cd = Math.max(pv.cd, 0.12);
          v.atkMove = {
            name: '🛡️ ตั้งท่าป้องกัน',
            t: Math.max(0.25, pv.guardT),
            hv: false,
          };
          const gKey = `g:${pv.vsIdx}`;
          if (isArenaVisible && !this.FAR) {
            this.world.fx.syncGuardBarrier(gKey, pv.x, surfY, pv.z);
            pv.guardFxCd = (pv.guardFxCd || 0) - dt;
            if (pv.guardFxCd <= 0) {
              pv.guardFxCd = 0.46;
              const gCol = p.ln === 1 ? 0xffd24c : 0x6ce8ff;
              this.world.fx.guardPulseShard(pv.x, surfY, pv.z, gCol, rig.grp.rotation.y);
            }
          } else {
            this.world.fx.cancelGuardBarrier(gKey);
          }
        } else if (pv.chargeSeq && pv.swt <= 0) {
          const spec = wProf.specialAttack;
          const nextIdx = (pv.chargeStepIdx ?? 0) + 1;
          if (nextIdx < pv.chargeSeq.length) {
            const step = pv.chargeSeq[nextIdx];
            const M = MV[step.moveId];
            pv.chargeStepIdx = nextIdx;
            pv.combo = step.moveId;
            pv.pendingSkill = null;
            pv.pendingCharge = true;
            pv.swD = pv.swt = M.d * atkSpd.animScale * 1.12 * step.durMul;
            if (pv.jumpT <= 0.06 && step.hop) {
              const jDur = Math.max(0.74, Math.min(1.02, pv.swt * 1.08));
              pv.jumpDur = jDur;
              pv.jumpT = jDur;
              pv.jumpH = nextIdx === pv.chargeSeq.length - 1 ? 0.68 : 0.48;
              pv.jumpType = step.choreo === 'cleave' ? 'slam' : 'leap';
            }
            pv.cd = pv.swt;
            pv.comboPause = 0;
            pv.drawn = 0;
            const tag = nextIdx === pv.chargeSeq.length - 1 ? `${nextIdx + 1}/${pv.chargeSeq.length} ปิดฉาก` : `${nextIdx + 1}/${pv.chargeSeq.length}`;
            v.atkMove = { name: `${spec.icon} [${tag}] ${spec.name}`, t: Math.max(pv.swD + 0.35, 0.9), hv: true, isCharged: true };
          } else {
            pv.chargeSeq = null;
            pv.chargeStepIdx = 0;
            pv.pendingCharge = false;
            pv.comboPause = rnd(0.78, 1.15) * atkSpd.intervalScale;
          }
        } else if (pv.chargeHold && pv.swt <= 0) {
          const spec = wProf.specialAttack;
          const dur = pv.chargeDur || this.getChargeHoldDuration(d) * 0.82;
          pv.chargeDur = dur;
          pv.chargeT = Math.min(dur, pv.chargeT + dt);
          const pChg = Math.max(0, Math.min(1, pv.chargeT / Math.max(0.1, dur)));
          v.atkMove = { name: `${spec.icon} ${spec.name}`, t: 0.35, hv: false, isCharging: true };
          pv.chargeFxCd -= dt;
          if (pv.chargeFxCd <= 0) {
            pv.chargeFxCd = pChg >= 0.72 ? 0.28 : 0.42;
            if (isArenaVisible) {
              this.emitChargeChannelFx(d, rig, pv.x, pv.y, pv.z, pChg, true);
            }
          }
          if (pv.chargeT >= dur) {
            pv.chargeHold = false;
            pv.chargeT = 0;
            pv.chargeDur = 0;
            pv.chargeFxCd = 0;
            pv.chg = 0;
            p.chargeCur = 0;
            const chain = pickChargedComboChain(spec.choreo);
            const first = chain[0];
            const M = MV[first.moveId];
            pv.chargeSeq = chain;
            pv.chargeStepIdx = 0;
            pv.combo = first.moveId;
            pv.pendingSkill = null;
            pv.pendingCharge = true;
            pv.swD = pv.swt = M.d * atkSpd.animScale * 1.12 * first.durMul;
            if (pv.jumpT <= 0.06 && first.hop) {
              const jDur = Math.max(0.74, Math.min(1.0, pv.swt * 1.06));
              pv.jumpDur = jDur;
              pv.jumpT = jDur;
              pv.jumpH = 0.5;
              pv.jumpType = first.choreo === 'cleave' ? 'slam' : 'leap';
            }
            pv.cd = pv.swt;
            pv.comboPause = 0;
            pv.drawn = 0;
            v.atkMove = { name: `${spec.icon} [1/${chain.length}] ${spec.name}`, t: Math.max(pv.swD + 0.35, 0.9), hv: true, isCharged: true };
          }
        } else if (pv.chg >= atkSpd.chargeStacks && pv.swt <= 0 && !pv.pendingCharge && !pv.chargeSeq && wProf.specialAttack) {
          pv.chargeHold = true;
          pv.chargeT = 0.001;
          pv.chargeDur = this.getChargeHoldDuration(d) * 0.82;
          pv.chargeFxCd = 0;
          pv.cd = 0;
          v.atkMove = {
            name: `${wProf.specialAttack.icon} ${wProf.specialAttack.name}`,
            t: pv.chargeDur + 0.35,
            hv: false,
            isCharging: true,
          };
        } else if (pv.comboPause > 0) {
          pv.comboPause = Math.max(0, pv.comboPause - dt);
        } else {
          pv.cd = Math.max(0, pv.cd - dt);
          if (pv.cd <= 0 && pv.swt <= 0) {
            const activeSkill = this.pickReadySkill(p.skCds, p.lv, p.ln, atkSpd.skillCdScale, true, {
              selfHpPct: p.maxHp > 0 ? p.hp / p.maxHp : 1,
              minTeamHpPct: p.maxHp > 0 ? p.hp / p.maxHp : 1,
              hasTeamAtkBuff: p.teamAtkBuffT > 0,
              hasSelfShield: p.shieldT > 0,
              hasBoss: Boolean(primaryEnemy.isBoss || primaryEnemy.isElite),
              enemyCount: 1,
              targetHpPct: primaryEnemy.maxHp > 0 ? primaryEnemy.hp / primaryEnemy.maxHp : 1,
            });
            if (!pv.ch || pv.ci >= pv.ch.length) {
              pv.ch = pickWeaponCombo(d);
              pv.ci = 0;
            }
            const id = activeSkill ? activeSkill.moveId : pv.ch[pv.ci++];
            const M = MV[id];
            const isEnd = pv.ci >= pv.ch.length;
            pv.combo = id;
            pv.pendingSkill = activeSkill;
            pv.pendingCharge = false;
            pv.isSkill = Boolean(activeSkill);
            pv.swD = pv.swt = M.d * atkSpd.animScale * this.skillDurationMul(d.ln, activeSkill);
            if (pv.jumpT <= 0.06 && (activeSkill?.slot === 'ult' || activeSkill?.slot === 's3')) {
              const jDur = Math.max(0.84, Math.min(1.18, pv.swt * 1.15));
              pv.jumpDur = jDur;
              pv.jumpT = jDur;
              pv.jumpH = activeSkill?.slot === 'ult' ? 0.84 : 0.68;
              pv.jumpType = activeSkill?.slot === 'ult' ? 'slam' : isRanged ? 'dodge' : 'leap';
            }
            if (isEnd || activeSkill) {
              pv.cd = pv.swt;
              pv.comboPause = pv.swt + rnd(1.05, 1.55) * atkSpd.intervalScale;
            } else {
              pv.cd = pv.swt + rnd(0.28, 0.48) * atkSpd.intervalScale;
            }
            pv.drawn = 0;
            if (isArenaVisible && !this.FAR && (activeSkill?.slot === 'ult' || activeSkill?.slot === 's3')) {
              const auraCol = rig.wFxColor ?? getWeaponFxColor(d) ?? (d.ln >= 0 ? LN[d.ln].c : 0xffe07a);
              const isUltCast = activeSkill.slot === 'ult';
              const auraDur = isUltCast ? Math.max(1.28, pv.swt + 0.55) : Math.max(0.88, pv.swt + 0.3);
              this.world.fx.ultimateAura(pv.x, surfY, pv.z, auraCol, isUltCast ? 'ult' : 's3', pv.yaw, auraDur, `u:${pv.vsIdx}`);
              if (isUltCast) {
                this.cb.sfx('charge_ready', pv.x, pv.z, { vol: 0.72, pitch: 1.08 });
              }
            }
            const moveName = activeSkill
              ? activeSkill.name
              : wProf.moves[id] || (LN_MOVES[d.ln] || LN_MOVES[-1])[id] || 'โจมตี';
            v.atkMove = {
              name: moveName,
              t: Math.max(pv.swD + 0.25, 0.72),
              hv: activeSkill ? activeSkill.slot === 's3' || activeSkill.slot === 'ult' : id === 2 || id === 4 || id === 5,
              skillSlot: activeSkill?.slot,
            };
          }
        }
      }

      p.atkTimer = Math.max(0, pv.comboPause || pv.cd || pv.swt);
      if (pv.swt > 0) {
        const pp = 1 - pv.swt / Math.max(0.08, pv.swD);
        const pvChargeStep = pv.pendingCharge && pv.chargeSeq ? pv.chargeSeq[pv.chargeStepIdx ?? 0] : undefined;
        const pvActiveChoreo = pvChargeStep ? pvChargeStep.choreo : wProf.specialAttack.choreo;
        const hitAt = this.hitPeakOf(
          pv.combo,
          animGroup,
          d.ln,
          pv.pendingSkill?.slot,
          !!pv.pendingCharge,
          pvActiveChoreo
        );
        if (pp >= hitAt && !pv.drawn) {
          pv.drawn = 1;
          const catPerk = getWeaponCategoryPerk(getDiscipleWeaponCategory(d));
          const activeSkill = pv.pendingSkill || null;
          const isChargeFinisher = !!(pv.pendingCharge && (!pv.chargeSeq || (pv.chargeStepIdx ?? 0) >= pv.chargeSeq.length - 1));
          const chargedSpec = pv.pendingCharge ? { ...wProf.specialAttack, choreo: pvActiveChoreo } : null;
          if (pv.pendingCharge) {
            if (!pv.chargeSeq) {
              pv.chg = 0;
              pv.pendingCharge = false;
            }
          } else if (!activeSkill) {
            pv.chg = Math.min(atkSpd.chargeStacks, pv.chg + 1);
          }
          p.chargeCur = pv.chg;

          if (!activeSkill && !chargedSpec) {
            const towerSelfHeal = (wProf.selfHealPct || 0) + (wProf.teamHealPct || 0) + catPerk.teamHealOnHitPct + (p.ln === 5 ? 0.035 : 0);
            if (towerSelfHeal > 0) {
              const actual = Math.min(Math.max(0, p.maxHp - p.hp), p.maxHp * towerSelfHeal * catPerk.healMul);
              p.hp += actual;
              p.healDone += actual;
              if (actual > 0) this.addCombatHeal(d, actual);
            }
          }

          const utilSrc = activeSkill || (isChargeFinisher ? chargedSpec : null);
          if (utilSrc) {
            if (utilSrc.selfHealPct) {
              const heal = p.maxHp * utilSrc.selfHealPct * catPerk.healMul;
              const actual = Math.min(Math.max(0, p.maxHp - p.hp), heal);
              p.hp += actual;
              p.healDone += actual;
              if (actual > 0) this.addCombatHeal(d, actual);
            }
            if (utilSrc.teamHealPct) {
              const gain = p.maxHp * utilSrc.teamHealPct * catPerk.healMul;
              const actual = Math.min(Math.max(0, p.maxHp - p.hp), gain);
              p.hp += actual;
              p.healDone += actual;
              if (actual > 0) this.addCombatHeal(d, actual);
              if (actual >= 1) {
                this.pushTowerLog(`💚 ${p.name} ฟื้นฟูตนเอง +${Math.round(actual).toLocaleString('en')}`, 'heal');
              }
            }
            if (utilSrc.shieldSec) p.shieldT = Math.max(p.shieldT, utilSrc.shieldSec);
            if (utilSrc.teamAtkBuffSec) p.teamAtkBuffT = Math.max(p.teamAtkBuffT, utilSrc.teamAtkBuffSec);
          }

          const critChance =
            (p.ln === 0
              ? 0.16 + (0.28 * p.spd) / (p.spd + 360)
              : p.ln === 11
              ? 0.2 + (0.3 * p.spd) / (p.spd + 360)
              : p.ln === 7
              ? 0.14 + (0.18 * p.spd) / (p.spd + 420)
              : p.ln === 10
              ? 0.12 + (0.22 * p.spd) / (p.spd + 400)
              : 0.06 + (0.14 * p.spd) / (p.spd + 460)) +
            (!activeSkill ? wProf.critBonus : 0) +
            catPerk.critBonus +
            this.bfCritBonus(d) +
            0.04 * p.tier +
            (activeSkill?.critBonus || 0) +
            (chargedSpec ? (chargedSpec.critBonus || 0) + 0.22 : 0);
          const isCrit =
            Boolean(activeSkill?.guaranteeCrit || chargedSpec?.guaranteeCrit) || Math.random() < critChance;
          const critMul = (p.ln === 0 || p.ln === 11 ? 2.15 : p.ln === 10 ? 2.05 : 1.85) + catPerk.critDmgAdd;
          const moveMul = activeSkill
            ? activeSkill.mul
            : chargedSpec
            ? chargedSpec.mul * 1.45 * wProf.dmgMul * catPerk.basicDmgMul * (pvChargeStep?.dmgRatio ?? 1)
            : wProf.dmgMul * catPerk.basicDmgMul * (MV[pv.combo]?.k || 1);

          const selfAtkBuff = p.teamAtkBuffT > 0 ? 1.28 : 1;
          const strikeStat = activeSkill ? (p.skillPower ?? this.getSkillPowerStat(d)) : p.atk;
          const rawBase = strikeStat * selfAtkBuff * this.bfm(d) * moveMul * (isCrit ? critMul : 1);

          // Strict 1-on-1 duel: strike only paired opponent
          const aoeRatio = 1;
          const targets = [primaryEnemy];

          const strikeMaxReachTower =
            Math.max(baseRange + 1.05, activeSkill || chargedSpec ? 3.2 : 0) + (primaryEnemy.isBoss ? 0.55 : 0);
          const towerHitInReach = !isManualTower || distToEnemy <= strikeMaxReachTower;

          const fxCol = p.ln >= 0 && LN[p.ln] ? LN[p.ln].c : 0xffdf80;
          const strikeYawTower = towerHitInReach ? aimYaw : pv.yaw;
          const fxTxTower = towerHitInReach ? targetEv.x : pv.x + Math.sin(strikeYawTower) * 1.45;
          const fxTzTower = towerHitInReach ? targetEv.z : pv.z + Math.cos(strikeYawTower) * 1.45;
          if (isArenaVisible) {
            if (chargedSpec) {
              this.emitChargedWeaponFx(d, rig, pv.x, pv.y, pv.z, fxTxTower, surfY, fxTzTower, strikeYawTower, chargedSpec, true);
              const stepNum = (pv.chargeStepIdx ?? 0) + 1;
              if (stepNum === 1) this.cb.onShake(0.06);
              else if (isChargeFinisher) this.cb.onShake(0.13);
            } else {
              this.emitCombatFx(d, rig, pv.x, pv.y, pv.z, fxTxTower, surfY, fxTzTower, strikeYawTower, pv.combo, fxCol, activeSkill, true);
              if (activeSkill?.slot === 'ult') this.cb.onShake(0.14);
            }
          }

          if (towerHitInReach) {
            let totalDealt = 0;
            for (let ti = 0; ti < targets.length; ti++) {
              const tgt = targets[ti];
              const wasAlive = tgt.hp > 0;
              const bossBonus =
                (tgt.isBoss || tgt.isElite ? activeSkill?.bossMul || chargedSpec?.bossMul || 1 : 1) *
                (tgt.isBoss || tgt.isElite ? catPerk.bossMul * (p.ln === 6 ? 1.2 : 1) : 1);
              const execMul = p.ln === 11 && tgt.hp < tgt.maxHp * 0.45 ? 1.25 : 1;
              const armorPen = Math.min(0.65, catPerk.armorPenPct + (chargedSpec ? 0.25 : 0));
              const effEnemyDef = tgt.def * (1 - armorPen);
              const defMit = 450 / (450 + effEnemyDef * 0.6);
              const guardMul = (tgt.shieldT || 0) > 0 ? 0.7 : 1;
              const dmg = Math.max(1, rawBase * (ti === 0 ? 1 : aoeRatio) * bossBonus * execMul * defMit * guardMul);
              const actual = Math.min(tgt.hp, dmg);
              tgt.hp = Math.max(0, tgt.hp - actual);
              tgt.lastCombatT = this.frTime;
              totalDealt += actual;

              const ev = this.towerArenaEnemies.find((x) => x.id === tgt.id);
              if (ev) {
                ev.hurtT = chargedSpec && isChargeFinisher ? 0.34 : 0.22;
                if (isArenaVisible && (ti === 0 || targets.length <= 3)) {
                  this.cb.dmg(
                    ev.x,
                    surfY + (ev.isBoss ? 1.05 : 0.65),
                    ev.z,
                    `${activeSkill ? activeSkill.icon : chargedSpec ? chargedSpec.icon : isCrit ? '💥' : ''}${Math.round(actual).toLocaleString('en')}`,
                    activeSkill || chargedSpec ? 'skill' : isCrit ? 'crit' : 'player'
                  );
                }
                if (wasAlive && tgt.hp <= 0) {
                  ev.despawnMode = 'slain';
                  ev.despawnT = 0;
                  ev.despawnDur = tgt.isBoss ? 0.72 : tgt.isElite ? 0.58 : 0.5;
                  ev.slainFxCol = fxCol;
                  ev.slainYaw = aimYaw;
                  ev.slainFxFired = isArenaVisible && !this.FAR;
                  ev.windupP = 0;
                  ev.swt = 0;
                  ev.vx = 0;
                  ev.vz = 0;
                  if (isArenaVisible && !this.FAR) {
                    this.world.fx.eternalMonsterSlainFx(
                      ev.x,
                      surfY + ev.hoverY * 0.45,
                      ev.z,
                      ev.colorHex,
                      fxCol,
                      aimYaw,
                      ev.baseScale / 0.37,
                      tgt.isBoss,
                      tgt.isElite
                    );
                    if (tgt.isBoss) this.cb.onShake(0.18);
                    else if (tgt.isElite) this.cb.onShake(0.09);
                  }
                }
              }

              if (wasAlive && tgt.hp <= 0) {
                this.handleTowerEnemyDefeated(tgt, p);
              }
            }
            p.dmgDealt += totalDealt;
            this.addCombatDmg(d, totalDealt);
            if (p.ln === 10 && totalDealt > 0 && !p.ko) {
              const lsGain = totalDealt * 0.06;
              const actualLs = Math.min(Math.max(0, p.maxHp - p.hp), lsGain);
              p.hp = Math.min(p.maxHp, p.hp + lsGain);
              p.healDone += actualLs;
              if (actualLs > 0) this.addCombatHeal(d, actualLs);
            }

            // Sparring EXP per combat hit helps lower-level disciples catch up steadily
            const hitExp = Math.max(1, Math.round((1 + primaryEnemy.lv * 0.6) * (p.lv < 5 ? 1.6 : p.lv < 10 ? 1.15 : 0.65)));
            this.grantDiscipleExp(v, hitExp * this.bfExpMul(d));
            if (p.lv !== d.lv) {
              const eff = this.getEffectiveStats(d);
              p.lv = d.lv;
              p.maxHp = Math.max(20, eff[0]);
              p.atk = this.getCombatAtkStat(d, eff);
              p.skillPower = this.getSkillPowerStat(d, eff);
              p.def = eff[2];
              p.spd = eff[3];
              p.qi = eff[4];
            }
            p.cp = this.cp(d);

            if (activeSkill) {
              this.pushTowerLog(
                `${activeSkill.icon} ${p.name} ใช้ ${activeSkill.name} (${Math.round(totalDealt).toLocaleString('en')})`,
                'skill'
              );
            } else if (chargedSpec) {
              this.pushTowerLog(
                `${chargedSpec.icon} ${p.name} ปลดปล่อย ${chargedSpec.name} (${Math.round(totalDealt).toLocaleString('en')})`,
                'crit'
              );
            }
          }
        }
      }

      rig.chg = pv.chg;
      rig.chargeHold = pv.chargeHold;
      rig.chargeT = pv.chargeT;
      rig.chargeDur = pv.chargeDur;
      rig.pendingCharge = pv.pendingCharge;
      rig.chargeSeq = pv.chargeSeq;
      rig.chargeStepIdx = pv.chargeStepIdx;
      rig.pendingSkill = pv.pendingSkill;
      rig.swt = pv.swt;
      rig.swD = pv.swD;
      rig.cd = pv.cd;
      rig.readyT = pv.readyT;
      rig.comboPause = pv.comboPause;
      rig.combo = pv.combo;
      rig.guardT = pv.guardT;
      rig.guardDur = pv.guardDur;
      rig.guardCd = pv.guardCd;
      rig.guardCdMax = pv.guardCdMax;
      rig.guardDeflectT = pv.guardDeflectT;
      rig.dodgeT = pv.dodgeT;
      rig.dodgeDur = pv.dodgeDur;
      rig.dodgeDir = pv.dodgeDir;
      this.syncTowerMemberToDisciple(p);
    }

    for (const m of run.party) {
      if (m.pendingReturn || m.ko || m.hp <= 0) continue;
      if (mcTower.active && mcTower.vsIdx === m.vsIdx) continue;
      if (m.hp < m.maxHp * 0.35) {
        const inActiveDuel = run.enemies.some((en) => en.hp > 0 && en.duelVsIdx === m.vsIdx);
        if (!inActiveDuel) {
          m.pendingReturn = true;
          m.postCombatWaitT = 1.25;
        }
      }
    }

    const returningMembers = run.party.filter((m) => m.pendingReturn);
    if (returningMembers.length > 0) {
      let retIdx = 0;
      for (const m of returningMembers) {
        if ((m.postCombatWaitT ?? 0) > 0) {
          m.postCombatWaitT = Math.max(0, (m.postCombatWaitT ?? 0) - dt);
        }
        const pvRet = this.towerArenaParties.find((x) => x.vsIdx === m.vsIdx);
        const pvBusy = !!pvRet && ((pvRet.swt || 0) > 0 || !!pvRet.chargeHold || !!pvRet.pendingCharge);
        if ((m.postCombatWaitT ?? 0) <= 0 && !pvBusy) {
          m.pendingReturn = false;
          m.postCombatWaitT = 0;
          this.returnSingleTowerDisciple(m.vsIdx, m.hp < m.maxHp * 0.35 ? 'heal' : 'home', retIdx++);
        }
      }
    }

    const postAliveEnemies = run.enemies.filter((e) => e.hp > 0);
    const minPartyCp = activeParty.reduce((mn, m) => Math.min(mn, m.cp), activeParty[0]?.cp || 1);
    for (const e of postAliveEnemies) {
      if ((e.shieldT || 0) > 0) e.shieldT = Math.max(0, (e.shieldT || 0) - dt);
      const ev = this.towerArenaEnemies.find((x) => x.id === e.id);
      if (ev) {
        if (ev.hurtT > 0) ev.hurtT = Math.max(0, ev.hurtT - dt);
        if (ev.swt > 0) ev.swt = Math.max(0, ev.swt - dt);
        if (ev.windupGlowCd > 0) ev.windupGlowCd = Math.max(0, ev.windupGlowCd - dt);
      }

      if ((e.stunT || 0) > 0) {
        e.stunT = Math.max(0, (e.stunT || 0) - dt);
        e.pendingAtk = null;
        if (ev) {
          const brake = Math.exp(-16 * dt);
          ev.vx *= brake;
          ev.vz *= brake;
          if (Math.hypot(ev.vx, ev.vz) < 0.03) {
            ev.vx = 0;
            ev.vz = 0;
          }
          ev.windupP = 0;
          ev.stunT = e.stunT;
        }
        continue;
      }
      if (ev) ev.stunT = 0;

      const pool = run.party.filter((p) => !p.ko && p.hp > 0);
      const chaseTarget = e.duelVsIdx != null ? pool.find((p) => p.vsIdx === e.duelVsIdx) : undefined;
      if (!chaseTarget) {
        // Remove orphaned enemy if its duelist has already left
        if (ev && !ev.despawnMode && e.hp > 0) {
          ev.despawnMode = 'vanish';
          ev.despawnT = 0;
          ev.despawnDur = 0.5;
          ev.vanishFxFired = false;
          ev.windupP = 0;
          ev.swt = 0;
          ev.vx = 0;
          ev.vz = 0;
        }
        const idx = run.enemies.indexOf(e);
        if (idx >= 0) run.enemies.splice(idx, 1);
        continue;
      }

      // Phase A: Active Attack Windup / Charge Telegraph (หน่วงการโจมตี)
      if (e.pendingAtk) {
        const pAtk = e.pendingAtk;
        const lockMember = chaseTarget;
        const lockPv = this.towerArenaParties.find((x) => x.vsIdx === lockMember.vsIdx);
        if (ev) {
          const brake = Math.exp(-18 * dt);
          ev.vx *= brake;
          ev.vz *= brake;
          if (Math.hypot(ev.vx, ev.vz) < 0.03) {
            ev.vx = 0;
            ev.vz = 0;
          }
          if (lockPv) {
            ev.yaw = Math.atan2(lockPv.x - ev.x, lockPv.z - ev.z);
            ev.tx = lockPv.x;
            ev.tz = lockPv.z;
          }
          ev.windupP = Math.max(0.02, 1 - pAtk.windupLeft / Math.max(0.05, pAtk.windupTotal));
          if (isArenaVisible && (!pAtk.telegraphFxDone || ev.windupGlowCd <= 0)) {
            pAtk.telegraphFxDone = true;
            ev.windupGlowCd = 0.3;
            this.world.fx.wave(ev.x, ev.z, pAtk.spec.colorHex, pAtk.spec.isHeavy ? 1.15 : 0.72, surfY + 0.05);
            this.world.fx.flash(ev.x, surfY + 0.52 + ev.hoverY, ev.z, pAtk.spec.colorHex, pAtk.spec.isHeavy ? 0.56 : 0.36, 0.22);
          }
        }
        pAtk.windupLeft -= dt;
        if (pAtk.windupLeft <= 0) {
          this.executeTowerMonsterAttack(e, ev, pAtk, minPartyCp, surfY, isArenaVisible);
          e.pendingAtk = null;
          if (ev) ev.windupP = 0;
        }
        continue;
      }

      if (ev) ev.windupP = 0;
      const gDef = MONSTER_GROUPS[e.group];
      const desiredStopDist = e.group === 'wraith' ? 1.48 : e.isBoss ? 1.08 : 0.84;
      const chasePv = this.towerArenaParties.find((x) => x.vsIdx === chaseTarget.vsIdx);
      if (ev && chasePv && (chasePv.introPhase === 'spawn_wait' || chasePv.introPhase === 'walk' || (chasePv.entryWaitT || 0) > 0)) {
        const brake = Math.exp(-15 * dt);
        ev.vx *= brake;
        ev.vz *= brake;
        if (Math.hypot(ev.vx, ev.vz) < 0.04) {
          ev.vx = 0;
          ev.vz = 0;
        }
        ev.yaw = Math.atan2(chasePv.x - ev.x, chasePv.z - ev.z);
        e.atkTimer = Math.max(e.atkTimer, 0.55);
        continue;
      }
      if (ev && chasePv) {
        const edx = chasePv.x - ev.x;
        const edz = chasePv.z - ev.z;
        const edist = Math.hypot(edx, edz);
        const wasMoving = Math.hypot(ev.vx, ev.vz) > 0.12;
        const wantWalk = ev.swt <= 0 && edist > (wasMoving ? desiredStopDist : desiredStopDist + 0.22);
        if (wantWalk) {
          let ux = edx / Math.max(0.01, edist);
          let uz = edz / Math.max(0.01, edist);
          for (const peer of this.towerArenaEnemies) {
            if (peer === ev) continue;
            const rtPeer = run.enemies.find((x) => x.id === peer.id);
            if (!rtPeer || rtPeer.hp <= 0) continue;
            const pdx = ev.x - peer.x;
            const pdz = ev.z - peer.z;
            const pd = Math.hypot(pdx, pdz);
            const avoidR = 1.05;
            if (pd > 1e-4 && pd < avoidR) {
              const push = ((avoidR - pd) / avoidR) * 1.15;
              ux += (pdx / pd) * push;
              uz += (pdz / pd) * push;
            }
          }
          const ul = Math.hypot(ux, uz) || 1;
          ux /= ul;
          uz /= ul;
          const chaseRamp = edist < desiredStopDist + 0.65 ? Math.max(0.32, (edist - desiredStopDist * 0.72) / 0.65) : 1;
          const eSpd = (e.isBoss ? 0.78 : 0.98) * e.moveSpd * chaseRamp;
          const kv = 1 - Math.exp(-9 * dt);
          ev.vx += (ux * eSpd - ev.vx) * kv;
          ev.vz += (uz * eSpd - ev.vz) * kv;
          ev.x += ev.vx * dt;
          ev.z += ev.vz * dt;
          e.atkTimer = Math.max(e.atkTimer, 0.35);
        } else {
          const brake = Math.exp(-12 * dt);
          ev.vx *= brake;
          ev.vz *= brake;
          if (Math.hypot(ev.vx, ev.vz) < 0.03) {
            ev.vx = 0;
            ev.vz = 0;
          } else {
            ev.x += ev.vx * dt;
            ev.z += ev.vz * dt;
          }
        }
        const eFromC = Math.hypot(ev.x - cx, ev.z - cz);
        if (eFromC > arenaMaxR) {
          ev.x = cx + ((ev.x - cx) / eFromC) * arenaMaxR;
          ev.z = cz + ((ev.z - cz) / eFromC) * arenaMaxR;
        }
        if (ev.swt <= 0) {
          ev.yaw = Math.atan2(edx, edz);
        }
      }

      e.atkTimer -= dt;
      if (e.atkTimer > 0) continue;
      if (ev && ev.swt > 0) continue;

      const useHeavy = Math.random() < e.heavyChance;
      const spec = useHeavy ? gDef.heavyAtk : gDef.basicAtk;
      const maxReach = Math.max(spec.range, e.isBoss ? 1.95 : 1.55);
      if (ev && chasePv && Math.hypot(chasePv.x - ev.x, chasePv.z - ev.z) > maxReach) {
        continue;
      }

      e.pendingAtk = {
        spec,
        windupLeft: spec.windupSec,
        windupTotal: spec.windupSec,
        targetVsIdx: chaseTarget.vsIdx,
        telegraphFxDone: false,
      };
      if (spec.isHeavy) {
        this.pushTowerLog(`⚠️ ${e.name} ชาร์จ ${spec.icon} ${spec.label}...`, 'enemy');
      }
    }

    this.resolveTowerArenaCollisions(cx, cz, arenaMaxR, dt);
  }

  private executeTowerMonsterAttack(
    e: TowerEnemyRuntime,
    ev: (typeof this.towerArenaEnemies)[number] | undefined,
    pAtk: MonsterPendingAttack,
    minPartyCp: number,
    surfY: number,
    isArenaVisible: boolean
  ): void {
    const run = this.towerRun;
    const spec = pAtk.spec;
    e.atkTimer = e.atkInterval + spec.postDelaySec;
    e.lastCombatT = this.frTime;

    if (spec.selfShieldSec) {
      e.shieldT = Math.max(e.shieldT || 0, spec.selfShieldSec);
      if (ev && isArenaVisible) {
        this.world.fx.flash(ev.x, surfY + 0.55 + ev.hoverY, ev.z, 0xffd24c, 0.72, 0.35);
      }
    }

    const hitPool = run.party.filter((p) => !p.ko && p.hp > 0);
    if (!hitPool.length) return;

    // Strict 1-on-1 duel: strike ONLY the paired duel disciple
    const primary = hitPool.find((p) => p.vsIdx === (e.duelVsIdx ?? pAtk.targetVsIdx));
    if (!primary) return;
    void minPartyCp;
    const targets = [primary];
    const leadTarget = targets[0];
    const leadPv = this.towerArenaParties.find((x) => x.vsIdx === leadTarget.vsIdx);

    if (ev && leadPv) {
      ev.tx = leadPv.x;
      ev.tz = leadPv.z;
      ev.yaw = Math.atan2(leadPv.x - ev.x, leadPv.z - ev.z);
      ev.swD = 0.36;
      ev.swt = 0.36;
    }

    // Group-distinct 3D attack VFX
    if (ev && isArenaVisible) {
      const originY = surfY + 0.45 + ev.hoverY;
      if (spec.kind === 'earth_smash' || spec.kind === 'stone_bastion' || spec.kind === 'magma_nova') {
        this.world.fx.wave(ev.x, ev.z, spec.colorHex, spec.isHeavy ? 1.85 : 1.25, surfY + 0.06);
        this.world.fx.burst(ev.x, surfY + 0.32, ev.z, spec.colorHex, spec.isHeavy ? 14 : 8, 2.2, 0.075);
        if (spec.kind === 'magma_nova') {
          this.world.fx.beam(ev.x, surfY + 0.05, ev.z, 0xff5418, 0.28, 2.2, 0.24);
        }
      } else if (spec.kind === 'shadow_bolt' || spec.kind === 'soul_siphon') {
        if (spec.kind === 'soul_siphon') {
          this.world.fx.wave(ev.x, ev.z, spec.colorHex, 1.55, surfY + 0.06);
        }
        for (const t of targets) {
          const tpv = this.towerArenaParties.find((x) => x.vsIdx === t.vsIdx);
          if (tpv) this.world.fx.bolt(ev.x, originY, ev.z, tpv.x, surfY + 0.44, tpv.z, spec.colorHex, 0.08, 20, true);
        }
      } else if (spec.kind === 'dragon_breath') {
        if (leadPv) {
          this.world.fx.beam(leadPv.x, surfY + 0.05, leadPv.z, spec.colorHex, 0.32, 2.4, 0.28);
          this.world.fx.wave(leadPv.x, leadPv.z, spec.colorHex, 1.7, surfY + 0.06);
        }
        this.world.fx.slash(ev.x, originY, ev.z, ev.yaw, spec.colorHex, 0.12, 0.95, 2.9);
      } else if (spec.kind === 'twin_claw') {
        this.world.fx.slash(ev.x, originY, ev.z, ev.yaw, spec.colorHex, -0.45, 0.72, 2.2);
        this.world.fx.slash(ev.x, originY, ev.z, ev.yaw, 0xffe49c, 0.45, 0.72, 2.2);
      } else {
        this.world.fx.slash(ev.x, originY, ev.z, ev.yaw, spec.colorHex, spec.isHeavy ? 0.18 : -0.35, spec.isHeavy ? 0.92 : 0.76, spec.isHeavy ? 3.1 : 2.35);
      }
      if (spec.isHeavy) {
        this.cb.onShake(e.isBoss ? 0.13 : 0.08);
      }
      this.cb.sfx('hit', ev.x, ev.z, { vol: spec.isHeavy ? 0.62 : 0.45, pitch: e.isBoss ? 0.85 : 1.05 });
    }

    const lvSkillScale = 1 + Math.min(0.45, e.lv * 0.008);
    let totalDamageDealt = 0;

    // Resolve Guard Deflect / Natural Evasion once per target per attack so multi-hit moves roll cleanly
    const defenseOutcome = new Map<number, 'guard' | 'guardBroken' | 'dodge' | 'hit'>();
    for (const chosen of targets) {
      if (chosen.ko || chosen.hp <= 0) continue;
      if (chosen.guardT > 0) {
        const nextCd = chosen.guardCdMax || 10;
        const vChosen = this.world.vs[chosen.vsIdx];
        const guardChance = vChosen?.sx ? this.getDiscipleDefenseProfile(vChosen.sx).guardChance : 0.8;
        const blocked = Math.random() < guardChance;
        chosen.guardT = 0;
        chosen.guardCd = nextCd;
        chosen.guardCdMax = nextCd;
        const pv = this.towerArenaParties.find((x) => x.vsIdx === chosen.vsIdx);
        if (vChosen) {
          vChosen.guardT = 0;
          vChosen.guardCd = nextCd;
          vChosen.guardCdMax = nextCd;
          if (vChosen.atkMove?.name === '🛡️ ตั้งท่าป้องกัน') vChosen.atkMove = null;
          if (vChosen.av2) {
            vChosen.av2.guardT = 0;
            vChosen.av2.guardCd = nextCd;
            vChosen.av2.guardCdMax = nextCd;
            vChosen.av2.guardFxCd = 0;
            if (blocked) vChosen.av2.guardDeflectT = 0.28;
          }
        }
        if (pv) {
          pv.guardT = 0;
          pv.guardCd = nextCd;
          pv.guardCdMax = nextCd;
          pv.guardFxCd = 0;
          if (blocked) pv.guardDeflectT = 0.28;
        }
        const gKey = `g:${chosen.vsIdx}`;
        const gCol = chosen.ln === 1 ? 0xffd24c : 0x74ecff;
        if (blocked) {
          defenseOutcome.set(chosen.vsIdx, 'guard');
          chosen.guardDeflectT = 0.28;
          const stunSec = e.isBoss ? 2.0 : 2.8;
          e.stunT = Math.max(e.stunT || 0, stunSec);
          e.pendingAtk = null;
          e.atkTimer = Math.max(e.atkTimer, stunSec + 0.35);
          if (ev) {
            ev.windupP = 0;
            ev.swt = 0;
            ev.stunT = e.stunT;
          }
          if (pv && isArenaVisible && !this.FAR) {
            this.world.fx.guardDeflectCross(pv.x, surfY, pv.z, gCol, ev ? ev.yaw : 0, gKey);
            this.world.fx.flash(pv.x, surfY + 0.5, pv.z, gCol, 0.56, 0.22);
            this.world.fx.hitImpact(pv.x, surfY + 0.45, pv.z, gCol, 0.72, ev ? ev.yaw : 0);
            this.cb.sfx('shield', pv.x, pv.z, { vol: 0.85, pitch: 1.24 });
            this.cb.dmg(pv.x, surfY + 0.78, pv.z, '🛡️ ปัดป้อง 0', 'skill');
            this.cb.pop(pv.x, pv.z, '🛡️ ป้องกันสำเร็จ! สวนมึนงง!');
            if (ev) {
              this.world.fx.burst(ev.x, surfY + 0.6 + ev.hoverY, ev.z, 0xffe46b, 8, 1.5, 0.06);
              this.world.fx.flash(ev.x, surfY + 0.55 + ev.hoverY, ev.z, 0xffe066, 0.55, 0.28);
              this.cb.dmg(ev.x, surfY + 0.95 + ev.hoverY, ev.z, '💫 มึนงง!', 'skill');
            }
          } else {
            this.world.fx.cancelGuardBarrier(gKey);
          }
          this.pushTowerLog(`🛡️ ${chosen.name} ปัดป้อง ${spec.label} สำเร็จ — 💫 ${e.name} มึนงง ${stunSec.toFixed(1)} วิ!`, 'clear');
          continue;
        }
        defenseOutcome.set(chosen.vsIdx, 'guardBroken');
        if (pv && isArenaVisible && !this.FAR) {
          this.world.fx.guardBreakShatter(pv.x, surfY, pv.z, gCol, gKey);
          this.cb.sfx('guard_break', pv.x, pv.z, { vol: 0.9 });
          this.cb.pop(pv.x, pv.z, '💔 ป้องกันแตก!');
        } else {
          this.world.fx.cancelGuardBarrier(gKey);
        }
        this.pushTowerLog(`💔 ${chosen.name} ตั้งท่าป้องกันพลาด! โดน ${spec.label} (ลดดาเมจบางส่วน)`, 'enemy');
        continue;
      }

      const vChosen = this.world.vs[chosen.vsIdx];
      const mcAtk = this.world.manualControl;
      if (mcAtk.active && mcAtk.dashT > 0 && mcAtk.vsIdx === chosen.vsIdx) {
        defenseOutcome.set(chosen.vsIdx, 'dodge');
        const pvDash = this.towerArenaParties.find((x) => x.vsIdx === chosen.vsIdx);
        if (pvDash && isArenaVisible && !this.FAR) {
          this.world.fx.jumpWind(pvDash.x, surfY + 0.05, pvDash.z, 0xdcf7ff, 0.54, 'takeoff');
          this.cb.dmg(pvDash.x, surfY + 0.76, pvDash.z, '💨 พริ้วหลบ 0', 'skill');
        }
        continue;
      }
      const dodgeChance = vChosen?.sx ? this.getDiscipleDefenseProfile(vChosen.sx).dodgeChance : 0.08;
      if (Math.random() < dodgeChance) {
        defenseOutcome.set(chosen.vsIdx, 'dodge');
        const dir = Math.random() < 0.5 ? -1 : 1;
        chosen.dodgeT = 0.38;
        chosen.dodgeDur = 0.38;
        chosen.dodgeDir = dir;
        const pv = this.towerArenaParties.find((x) => x.vsIdx === chosen.vsIdx);
        if (pv) {
          pv.dodgeT = 0.38;
          pv.dodgeDur = 0.38;
          pv.dodgeDir = dir;
          if (vChosen?.av2) {
            vChosen.av2.dodgeT = 0.38;
            vChosen.av2.dodgeDur = 0.38;
            vChosen.av2.dodgeDir = dir;
          }
          if (isArenaVisible && !this.FAR) {
            this.world.fx.jumpWind(pv.x, surfY + 0.05, pv.z, 0xdcf7ff, 0.54, 'takeoff');
            this.world.fx.burst(pv.x, surfY + 0.42, pv.z, 0x9ef4ff, 6, 1.35, 0.06);
            this.cb.sfx('jump', pv.x, pv.z, { vol: 0.42, pitch: 1.28 });
            this.cb.dmg(pv.x, surfY + 0.76, pv.z, '💨 หลบ 0', 'skill');
            this.cb.pop(pv.x, pv.z, '💨 หลบพริ้ว!');
          }
        }
        this.pushTowerLog(`💨 ${chosen.name} หลบพริ้วจาก ${spec.label} (0 ดาเมจ)`, 'clear');
        continue;
      }

      defenseOutcome.set(chosen.vsIdx, 'hit');
    }

    for (let hitIdx = 0; hitIdx < spec.hits; hitIdx++) {
      for (let ti = 0; ti < targets.length; ti++) {
        const chosen = targets[ti];
        if (chosen.ko || chosen.hp <= 0) continue;
        const out = defenseOutcome.get(chosen.vsIdx);
        if (out !== 'hit' && out !== 'guardBroken') continue;
        const guardBreakMul = out === 'guardBroken' ? 0.65 : 1;
        const defMit = 450 / (450 + chosen.def * 0.5);
        const tankMul =
          chosen.ln === 1 ? 0.85 : chosen.ln === 5 || chosen.ln === 9 ? 0.9 : chosen.ln === 6 || chosen.ln === 10 ? 0.92 : chosen.ln === 7 ? 0.94 : 1;
        const vDefCat = this.world.vs[chosen.vsIdx]?.sx;
        const weaponMitMul = vDefCat ? getWeaponCategoryPerk(getDiscipleWeaponCategory(vDefCat)).dmgTakenMul : 1;
        const bfMitMul = vDefCat ? this.bfDmgTakenMul(vDefCat) : 1;
        const shieldMul = chosen.shieldT > 0 ? 0.55 : 1;
        const aoeFalloff = ti === 0 ? 1 : spec.aoeRatio;
        const hitDecay = hitIdx === 0 ? 1 : 0.78;
        const rawDmg =
          e.atk *
          spec.dmgMul *
          lvSkillScale *
          aoeFalloff *
          hitDecay *
          defMit *
          tankMul *
          weaponMitMul *
          bfMitMul *
          shieldMul *
          guardBreakMul;

        // Safeguard: Per-hit damage cap keeps 1-on-1 duels dramatic while tough higher-tier challengers still pose real danger
        const baseCap = chosen.lv < e.lv ? 0.22 : e.isBoss ? 0.28 : 0.22;
        const pctCap = baseCap + (spec.isHeavy ? 0.06 : 0);
        const dmg = Math.max(1, Math.min(rawDmg, Math.max(2, chosen.maxHp * pctCap)));
        const actual = Math.min(chosen.hp, dmg);
        chosen.hp = Math.max(0, chosen.hp - actual);
        chosen.takenDmg += actual;
        totalDamageDealt += actual;

        const vChosen = this.world.vs[chosen.vsIdx];
        if (vChosen?.sx) this.addCombatTaken(vChosen.sx, actual);
        this.syncTowerMemberToDisciple(chosen);

        const pv = this.towerArenaParties.find((x) => x.vsIdx === chosen.vsIdx);
        if (pv) {
          pv.hurtT = 0.24;
          if (isArenaVisible) {
            this.world.fx.hitImpact(pv.x, surfY + 0.4, pv.z, spec.colorHex, spec.isHeavy ? 0.8 : 0.55, ev ? ev.yaw : 0);
            if (hitIdx === 0 || ti === 0) {
              this.cb.dmg(
                pv.x,
                surfY + 0.65 + hitIdx * 0.16,
                pv.z,
                `${spec.isHeavy ? spec.icon : ''}-${Math.round(actual).toLocaleString('en')}`,
                'enemy'
              );
            }
          }
        }

        if (chosen.hp <= 0) {
          chosen.hp = 0;
          chosen.ko = true;
          this.triggerTowerDiscipleKo(chosen.vsIdx);
        }
      }
    }

    // Lifesteal for Shadow Wraith skills
    if (spec.lifestealPct && totalDamageDealt > 0 && e.hp > 0 && e.hp < e.maxHp) {
      const steal = Math.min(e.maxHp - e.hp, Math.max(2, Math.round(totalDamageDealt * spec.lifestealPct)));
      e.hp += steal;
      if (ev && isArenaVisible && steal >= 2) {
        this.world.fx.flash(ev.x, surfY + 0.5 + ev.hoverY, ev.z, 0x6cffda, 0.45, 0.25);
        this.cb.dmg(ev.x, surfY + 0.92 + ev.hoverY, ev.z, `💚+${Math.round(steal).toLocaleString('en')}`, 'skill');
      }
    }
  }

  private defaultIndustryState(): SectIndustryState {
    return {
      autoProcess: true,
      categoryCycleIdx: 0,
      jobs: [],
      manualQueue: [],
      stock: {},
      enabledCategories: {
        food: true,
        build: true,
        utility: true,
        weapon: true,
        armor: true,
      },
      totalProcessed: 0,
      totalSoldItems: 0,
      totalSoldCoins: 0,
      merchant: {
        active: false,
        phase: 'idle',
        phaseT: 0,
        boughtThisVisit: false,
        merchantName: TRAVELING_MERCHANTS[0].name,
        merchantTitle: TRAVELING_MERCHANTS[0].title,
        nextVisitInSec: 36,
        visitIntervalSec: 60,
        lastReceipt: null,
        history: [],
      },
    };
  }

  public ensureIndustryState(): SectIndustryState {
    const def = this.defaultIndustryState();
    const cur = this.st.industry;
    if (!cur || typeof cur !== 'object') {
      this.st.industry = def;
      return def;
    }
    if (typeof cur.autoProcess !== 'boolean') cur.autoProcess = true;
    if (typeof cur.categoryCycleIdx !== 'number' || !Number.isFinite(cur.categoryCycleIdx)) {
      cur.categoryCycleIdx = 0;
    }
    if (!Array.isArray(cur.jobs)) cur.jobs = [];
    if (!Array.isArray(cur.manualQueue)) cur.manualQueue = [];
    if (!cur.stock || typeof cur.stock !== 'object') cur.stock = {};
    if (!cur.enabledCategories || typeof cur.enabledCategories !== 'object') {
      cur.enabledCategories = { ...def.enabledCategories };
    } else {
      for (const cat of SHOP_CATEGORY_ORDER) {
        if (typeof cur.enabledCategories[cat] !== 'boolean') {
          cur.enabledCategories[cat] = true;
        }
      }
    }
    if (typeof cur.totalProcessed !== 'number') cur.totalProcessed = 0;
    if (typeof cur.totalSoldItems !== 'number') cur.totalSoldItems = 0;
    if (typeof cur.totalSoldCoins !== 'number') cur.totalSoldCoins = 0;
    if (!cur.merchant || typeof cur.merchant !== 'object') {
      cur.merchant = { ...def.merchant };
    } else {
      if (typeof cur.merchant.active !== 'boolean') cur.merchant.active = false;
      if (!cur.merchant.phase) cur.merchant.phase = 'idle';
      if (typeof cur.merchant.phaseT !== 'number' || !Number.isFinite(cur.merchant.phaseT)) {
        cur.merchant.phaseT = 0;
      }
      if (typeof cur.merchant.boughtThisVisit !== 'boolean') cur.merchant.boughtThisVisit = false;
      if (!cur.merchant.merchantName) cur.merchant.merchantName = def.merchant.merchantName;
      if (!cur.merchant.merchantTitle) cur.merchant.merchantTitle = def.merchant.merchantTitle;
      if (typeof cur.merchant.nextVisitInSec !== 'number' || !Number.isFinite(cur.merchant.nextVisitInSec)) {
        cur.merchant.nextVisitInSec = def.merchant.nextVisitInSec;
      }
      if (typeof cur.merchant.visitIntervalSec !== 'number' || !Number.isFinite(cur.merchant.visitIntervalSec)) {
        cur.merchant.visitIntervalSec = def.merchant.visitIntervalSec;
      }
      if (!Array.isArray(cur.merchant.history)) cur.merchant.history = [];
    }
    return cur;
  }

  public getFarmGrowthBonus(): number {
    const farmLv = this.BL(35);
    return (this.fz > 0 ? 1.85 : 1) * (1 + 0.08 * Math.max(0, farmLv - 1));
  }

  public getWarehouseSlots(): number {
    const whLv = this.BL(4);
    if (whLv <= 0) return 0;
    return Math.min(4, 1 + Math.floor((whLv - 1) / 2));
  }

  public getShopCategoryCap(): number {
    const mktLv = Math.max(1, this.BL(36));
    return 8 + 4 * mktLv;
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

  private getCategoryStockAndQueuedCount(cat: ShopCategoryId, ind: SectIndustryState): number {
    let total = 0;
    for (const rec of PROCESSING_RECIPES) {
      if (rec.category === cat) {
        total += ind.stock[rec.id] || 0;
      }
    }
    for (const job of ind.jobs) {
      const rec = PROCESSING_RECIPE_MAP[job.recipeId];
      if (rec?.category === cat) total += 1;
    }
    return total;
  }

  private pickAutoRecipe(ind: SectIndustryState, catCap: number): ProcessingRecipe | null {
    const whLv = Math.max(1, this.BL(4));
    const eligible = PROCESSING_RECIPES.filter((rec) => {
      if (rec.minWarehouseLv && whLv < rec.minWarehouseLv) return false;
      if (!ind.enabledCategories[rec.category]) return false;
      if (!this.canAffordRecipeInputs(rec)) return false;
      return this.getCategoryStockAndQueuedCount(rec.category, ind) < catCap;
    });
    if (!eligible.length) return null;

    const n = PROCESSING_RECIPES.length;
    const cursor = ind.categoryCycleIdx || 0;
    let bestRec: ProcessingRecipe | null = null;
    let bestScore = 1e9;
    for (let offset = 0; offset < n; offset++) {
      const idx = (cursor + offset) % n;
      const rec = PROCESSING_RECIPES[idx];
      if (!eligible.includes(rec)) continue;
      const itemStock = (ind.stock[rec.id] || 0) + ind.jobs.filter((j) => j.recipeId === rec.id).length;
      const catStock = this.getCategoryStockAndQueuedCount(rec.category, ind);
      const score = itemStock * 10 + catStock + offset * 0.01;
      if (score < bestScore) {
        bestScore = score;
        bestRec = rec;
      }
    }
    if (bestRec) {
      const chosenIdx = PROCESSING_RECIPES.indexOf(bestRec);
      ind.categoryCycleIdx = (chosenIdx + 1) % n;
    }
    return bestRec;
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
    const stocked = PROCESSING_RECIPES.filter((r) => (ind.stock[r.id] || 0) > 0);
    const mktB = this.Bf(36) || this.Bf(4);
    if (!stocked.length) {
      if (mktB && this.v === 0) {
        this.cb.pop(mktB.x, mktB.z, '😅 สินค้าหมดชั้น!');
      }
      return;
    }

    // Shuffle stocked items and pick 1..4 distinct items with random quantities
    const pool = stocked.slice().sort(() => Math.random() - 0.5);
    const pickCount = Math.min(pool.length, 1 + Math.floor(Math.random() * Math.min(4, pool.length)));
    const mktBonus = 1 + 0.08 * Math.max(0, this.BL(36) - 1);
    const items: MerchantSaleItem[] = [];
    let totalQty = 0;
    let totalCoins = 0;

    for (let i = 0; i < pickCount; i++) {
      const rec = pool[i];
      const avail = Math.max(0, ind.stock[rec.id] || 0);
      if (avail <= 0) continue;
      const maxTake = Math.max(1, Math.min(avail, Math.ceil(avail * (0.45 + Math.random() * 0.45))));
      const qty = Math.max(1, Math.min(avail, 1 + Math.floor(Math.random() * maxTake)));
      ind.stock[rec.id] = Math.max(0, avail - qty);
      const unitPrice = Math.max(1, Math.round(rec.basePrice * mktBonus));
      const itemCoins = unitPrice * qty;
      items.push({
        recipeId: rec.id,
        name: rec.name,
        icon: rec.icon,
        category: rec.category,
        qty,
        unitPrice,
        totalCoins: itemCoins,
      });
      totalQty += qty;
      totalCoins += itemCoins;
    }

    if (!items.length || totalCoins <= 0) return;

    this.cb.addGems(totalCoins);
    ind.totalSoldItems += totalQty;
    ind.totalSoldCoins += totalCoins;
    ind.merchant.boughtThisVisit = true;

    const receipt: MerchantVisitReceipt = {
      id: `m_${Math.round(this.world.time)}_${Math.floor(Math.random() * 10000)}`,
      merchantName: ind.merchant.merchantName,
      merchantTitle: ind.merchant.merchantTitle,
      atSec: Math.round(this.world.time),
      items,
      totalQty,
      totalCoins,
    };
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

    // 1. Advance active warehouse processing jobs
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

    // 2. Fill free processing slots from manual queue first, then auto-process across enabled shop categories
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
        const catCap = this.getShopCategoryCap();
        let guard = 0;
        while (ind.jobs.length < maxSlots && guard < 8) {
          guard++;
          const nextRec = this.pickAutoRecipe(ind, catCap);
          if (!nextRec) break;
          if (!this.startJobInFreeSlot(ind, maxSlots, nextRec, true)) break;
        }
      }
    }

    // 3. Visiting Merchant cycle
    const mktLv = this.BL(36);
    const visitInterval = Math.max(35, 65 - Math.min(20, mktLv * 3));
    const totalStock = PROCESSING_RECIPES.reduce((s, r) => s + Math.max(0, ind.stock[r.id] || 0), 0);
    const merch = ind.merchant;
    merch.visitIntervalSec = visitInterval;

    if (!merch.active) {
      merch.phase = 'idle';
      merch.nextVisitInSec = Math.max(0, merch.nextVisitInSec - 1);
      if (merch.nextVisitInSec <= 0) {
        if (totalStock > 0 && !this.world.merchantNpc) {
          const mIdx = Math.floor(Math.random() * TRAVELING_MERCHANTS.length);
          const mDef = TRAVELING_MERCHANTS[mIdx];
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
              cur.merchant.phaseT = 6;
              if (this.world.merchantNpc) {
                this.world.merchantNpc.browseDur = 6;
                this.world.merchantNpc.browseElapsed = 0;
              }
              const b = this.Bf(36) || this.Bf(4);
              if (b && this.v === 0) {
                this.cb.pop(b.x, b.z, `🧳 ${mDef.name} มาซื้อสินค้า!`);
              }
            },
            mDef.name,
            6
          );
          this.cb.tk(`🧳 ${mDef.name} (${mDef.title}) เปิดประตูมิติการค้าแวะมาชมสินค้าที่ร้านค้าสำนัก...`, -1);
        } else {
          merch.nextVisitInSec = 8;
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
    const maxSlots = this.getWarehouseSlots();
    const speedMult = this.getProcessingSpeedMult();
    const catCap = this.getShopCategoryCap();
    const procWorkers = this.world.vs.filter((v) => !!v.proc);
    const arrivedWorkers = procWorkers.filter((v) => !v._mv).length;
    const farmLv = this.BL(35);
    const whLv = this.BL(4);
    const mktLv = this.BL(36);
    const mktBonus = 1 + 0.08 * Math.max(0, mktLv - 1);

    const factories = ([
      { nt: 0, rk: 'wood' as RawResourceKey, stock: Math.floor(this.world.wood) },
      { nt: 1, rk: 'stone' as RawResourceKey, stock: Math.floor(this.world.stone) },
      { nt: 3, rk: 'dirt' as RawResourceKey, stock: Math.floor(this.world.dirt) },
      { nt: 4, rk: 'water' as RawResourceKey, stock: Math.floor(this.world.water) },
    ]).map(({ nt, rk, stock }) => {
      const nodeCount = this.world.nodes.filter((n) => n.t === nt).length;
      const readyCount = this.world.nodes.filter((n) => n.t === nt && n.hp > 0).length;
      const meta = RAW_RESOURCE_META[rk];
      return {
        nodeType: nt,
        resourceKey: rk,
        name: meta.factoryName,
        resName: meta.name,
        icon: meta.icon,
        nodeCount,
        readyCount,
        stock,
        cap: this.world.capR,
      };
    });

    const jobs = ind.jobs.map((j) => {
      const rec = PROCESSING_RECIPE_MAP[j.recipeId];
      const pct = Math.max(0, Math.min(100, Math.round((j.elapsedSec / Math.max(1, j.totalSec)) * 100)));
      const remSec = Math.max(0, (j.totalSec - j.elapsedSec) / Math.max(0.1, speedMult));
      return {
        slotIdx: j.slotIdx,
        recipeId: j.recipeId,
        name: rec?.name || j.recipeId,
        icon: rec?.icon || '📦',
        category: rec?.category || ('utility' as ShopCategoryId),
        pct,
        remSec,
        totalSec: j.totalSec,
      };
    });

    const categories = SHOP_CATEGORY_ORDER.map((catId) => {
      const meta = SHOP_CATEGORIES[catId];
      const recipes = PROCESSING_RECIPES.filter((r) => r.category === catId).map((r) => {
        const qty = ind.stock[r.id] || 0;
        const locked = Boolean(r.minWarehouseLv && whLv < r.minWarehouseLv);
        const canAfford = !locked && this.canAffordRecipeInputs(r);
        const unitSell = Math.max(1, Math.round(r.basePrice * mktBonus));
        return {
          ...r,
          stock: qty,
          locked,
          canAfford,
          effectiveDurationSec: Math.max(1, Math.round((r.durationSec / Math.max(0.1, speedMult)) * 10) / 10),
          unitSellPrice: unitSell,
        };
      });
      const totalCategoryStock = recipes.reduce((s, r) => s + r.stock, 0);
      return {
        ...meta,
        enabled: ind.enabledCategories[catId],
        totalStock: totalCategoryStock,
        cap: catCap,
        recipes,
      };
    });

    return {
      whLv,
      farmLv,
      mktLv,
      maxSlots,
      speedMult,
      activeWorkerCount: procWorkers.length,
      arrivedWorkerCount: arrivedWorkers,
      autoProcess: ind.autoProcess,
      manualQueue: ind.manualQueue.map((id, idx) => ({
        idx,
        recipeId: id,
        name: PROCESSING_RECIPE_MAP[id]?.name || id,
        icon: PROCESSING_RECIPE_MAP[id]?.icon || '📦',
      })),
      jobs,
      factories,
      foodStock: Math.floor(this.world.food),
      farmCropTotal: this.world.nodes.filter((n) => n.t === 2).length,
      farmCropReady: this.world.nodes.filter((n) => n.t === 2 && n.hp > 0).length,
      farmFertilized: this.fz > 0,
      farmFertRemainSec: this.fz,
      categories,
      totalStock: categories.reduce((s, c) => s + c.totalStock, 0),
      totalProcessed: ind.totalProcessed,
      totalSoldItems: ind.totalSoldItems,
      totalSoldCoins: ind.totalSoldCoins,
      mktBonusPct: Math.round((mktBonus - 1) * 100),
      merchant: {
        ...ind.merchant,
      },
    };
  }
}
