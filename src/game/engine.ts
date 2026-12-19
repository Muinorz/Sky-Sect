import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { AudioEngine, type SfxKey, type SfxOptions } from './audio';
import {
  BUILDING_INFO,
  computeWorkerBaseStats,
  CP,
  DISCIPLE_GRADE_META,
  type DiscipleGrade,
  ensureDiscipleQuest,
  ERA,
  FN,
  getDiscipleExpNeed,
  getLineageSkills,
  getLineageSkillScaling,
  getWorkerCraftNextThreshold,
  getWorkerCraftRank,
  getWorkerTraitIndexByName,
  NBIC,
  RECRUIT_COIN_COST,
  RECRUIT_ESS_COST,
  SKILL_UNLOCK_LVS,
  STORY,
  STORY_ORDER,
  WORKER_SPECIALTIES,
  zoneUnlockLv,
} from './constants';
import {
  getLineageColorCss,
  getLineageColorHex,
  getLineageSpec,
  hasLineage,
  isStewardLineage,
} from './lineages';
import {
  disposeNonSharedSubtree,
  restoreMaterialsAfterContextLoss,
  setMaxAnisotropy,
} from './materials';
import {
  GEAR_SLOTS,
  getDiscipleAttackRange,
  getDiscipleAttackSpeed,
  getManualDashSpeed,
  getWeaponCombatProfile,
  MANUAL_DASH_DURATION,
  MANUAL_JUMP_DURATION,
  MANUAL_JUMP_HEIGHT,
  MANUAL_JUMP_VEL_1,
  MANUAL_JUMP_VEL_2,
} from './gear';
import { getSharedStrikeMaxReach } from './discipleCombatBrain';
import {
  COMBAT_PHYSICS_CONFIG,
  clearManualBuffer,
  projectIsometricJoystick,
  queueManualBuffer,
} from './manualCombatPhysics';
import { FxSystem } from './models/fx';
import { getRaidMinionTierMeta, SectSystem, type RaidMinionGrade } from './sect';
import { getSectDiscipleCap, getTrainingDummyCount } from './sectLevel';
import { getEternalEnemyCp } from './tower';
import { WorldState } from './world';
import { AbyssRuntime } from './abyssRuntime';
import {
  ABYSS_ISLE_POS,
  ABYSS_ISLE_SURFACE_Y,
  ABYSS_MONSTERS,
  ABYSS_OBELISK_LOCAL,
  ABYSS_PLAYABLE_RADIUS,
  type AbyssExchangeId,
  type AbyssHudSnapshot,
} from './abyss';
import type {
  AbyssPhaseId,
  AbyssRelicId,
  BuildingEntry,
  DiscipleData,
  EnhanceAttemptResult,
  EnhanceTarget,
  EquipAwakenResult,
  ForgeAltarState,
  ForgeMold,
  GearItem,
  GearSlot,
  LineageAwakenEvent,
  LineageCeremonySnapshot,
  RecruitBoardState,
  RecruitCandidate,
  RecruitFocus,
  ResourceNode,
  SaveData,
  SectEnhanceState,
  SectSkinState,
  ShopCategoryId,
  WorkerSaveData,
} from '../types/game';

export type SectLabelMode = 'clean' | 'off' | 'full';
export type GraphicsQualityMode = 'auto' | 'high' | 'balanced' | 'low';
export type ResourceAdjustKey =
  | 'gems'
  | 'wood'
  | 'stone'
  | 'dirt'
  | 'water'
  | 'food'
  | 'es'
  | 'lineageScrolls';

export function computeHpTickBg(hpMax: number, maxSegs = 10): string {
  if (!Number.isFinite(hpMax) || hpMax < 15) return 'none';
  let step = 10;
  let pow = 1;
  const bases = [10, 20, 25, 50, 100];
  outer: while (true) {
    for (let i = 0; i < bases.length; i++) {
      const candidate = bases[i] * pow;
      if (hpMax / candidate <= maxSegs) {
        step = candidate;
        break outer;
      }
    }
    pow *= 10;
    if (pow > 1e12) {
      step = hpMax / maxSegs;
      break;
    }
  }
  const segs = hpMax / step;
  if (segs <= 1.2) return 'none';
  const segPct = (100 / segs).toFixed(4);
  return `repeating-linear-gradient(90deg, transparent 0, transparent calc(${segPct}% - 1px), rgba(10, 4, 0, 0.58) calc(${segPct}% - 1px), rgba(10, 4, 0, 0.58) ${segPct}%)`;
}

export interface BuildTargetReq {
  icon: string;
  have: number;
  need: number;
  ok: boolean;
}

export interface BuildTargetStatus {
  mode: 'building' | 'waiting' | 'paused';
  t?: number;
  lv?: number;
  title: string;
  upgrade: boolean;
  pct: number;
  remSec?: number;
  totalSec?: number;
  pinned: boolean;
  autoBuild: boolean;
  builderName?: string;
  reqs?: BuildTargetReq[];
}

export interface HudSnapshot {
  run: boolean;
  pz: boolean;
  won: boolean;
  era: number;
  eraText: string;
  stage: number;
  gems: number;
  wood: number;
  stone: number;
  dirt: number;
  water: number;
  food: number;
  tools: number;
  capR: number;
  popE: number;
  villagerCount: number;
  eliteCap: number;
  totalPopCap: number;
  qCount: number;
  pendingRecruits: number;
  nextRecruitSec: number;
  sectLv: number;
  sectExp: number;
  sectExpNeed: number;
  sectTitle: string;
  sectIcon: string;
  sectColor: string;
  sectClaimable: number;
  dailyDoneCount: number;
  dailyTotalCount: number;
  labelMode: SectLabelMode;
  qualityMode: GraphicsQualityMode;
  perfTier: 0 | 1 | 2;
  camMode: 'pan' | 'orbit';
  viewIsl: 0 | 1 | 2 | 3;
  zoneIdx: number;
  zoneLocked: boolean;
  zoneUnlockReqLv: number;
  zonePrevKilled: boolean;
  maxDiscipleLv: number;
  nextLockedZone: {
    idx: number;
    name: string;
    lr: string;
    reqLv: number;
    prevKilled: boolean;
    maxLv: number;
  } | null;
  questText: string;
  questReward: number;
  questDone: boolean;
  subGoalText: string;
  buildStatus: BuildTargetStatus | null;
  savingFlash: boolean;
  saveExists: boolean;
  saveSummary: string;
  lastSaveInfo: string;
  storyCount: number;
  unreadStoryCount: number;
  versionTick: number;
  followedActor: FollowedActorHud | null;
  combatRows: CombatHudRow[];
  towerActive: boolean;
  towerPhase: 'idle' | 'fighting';
  towerAutoClimb: boolean;
  towerFighterCount: number;
  towerMonsterCount: number;
  lineageScrolls: number;
  enhanceWeaponLv: number;
  enhanceArmorLv: number;
  enhanceLuckTokens: number;
  lineageCeremonies: LineageCeremonySnapshot[];
  abyss: AbyssHudSnapshot | null;
  manualControl: ManualControlHudState;
}

export interface ManualControlHudState {
  active: boolean;
  vsIdx: number | null;
  dashCd: number;
  dashCdMax: number;
  dashActive: boolean;
  jumpActive: boolean;
  jumpCount: number;
  gliding: boolean;
  unlockedZones: number;
  zoneCount: number;
  canSwitchCount: number;
  locKind: 'sect' | 'raid' | 'tower' | 'abyss';
  zoneIdx: number;
  ceremonyLocked: boolean;
  nearbyTarget: {
    name: string;
    icon: string;
    hp: number;
    maxHp: number;
    isBoss: boolean;
    lv?: number;
    lvLabel?: string;
    rankLabel?: string;
    tierTone?: 'weak' | 'normal' | 'fierce' | 'brutal' | 'boss';
    cp?: number;
    atk?: number;
    def?: number;
    zoneName?: string;
    inRange?: boolean;
    isProgress?: boolean;
    remSec?: number;
    subText?: string;
  } | null;
  workAction: {
    kind: 'job' | 'farm' | 'node' | 'tend' | 'proc' | 'deliver';
    icon: string;
    label: string;
    fullLabel: string;
    color: string;
    active: boolean;
    pct: number;
    remSec: number;
  } | null;
  edgeJump: {
    id: string;
    label: string;
    shortLabel: string;
    icon: string;
    locked: boolean;
    lockReason?: string;
    crossing: boolean;
  } | null;
  warpCast: {
    dest: 'sect' | 'raid' | 'tower' | 'abyss';
    zoneIdx: number;
    label: string;
    icon: string;
    pct: number;
    remSec: number;
    totalSec: number;
  } | null;
}

export interface CombatHudRow {
  vsIdx: number;
  name: string;
  icon: string;
  color: string;
  lv: number;
  cp: number;
  ln: number;
  st: 'home' | 'heal' | 'raid' | 'tower' | 'abyss';
  ko: boolean;
  isl: number;
  islandLabel: string;
  islandTitle: string;
  hpPct: number;
  healRemSec?: number | null;
  dmg: number;
  taken: number;
  heal: number;
  dps: number;
  targetKind?: 'boss' | 'minion' | 'towerBoss' | 'towerMob' | 'abyssBoss' | 'abyssMob' | null;
  hasGuard?: boolean;
  hasShield?: boolean;
  hasAtkBuff?: boolean;
  ultReady?: boolean;
  skillCds?: {
    slot: string;
    icon: string;
    name: string;
    cdRem: number;
    cdMax: number;
    unlocked: boolean;
  }[];
  isFollowed: boolean;
}

export interface FollowedSkillCd {
  slot: string;
  badge: string;
  icon: string;
  name: string;
  desc: string;
  mul: number;
  baseCd: number;
  unlocked: boolean;
  unlockLv: number;
  needsAwaken?: boolean;
  cdMax: number;
  cdRem: number;
  scalingBadge?: string;
  scalingFormula?: string;
  estDmg?: number;
  hits?: number;
  maxTargets?: number;
  critBonus?: number;
  guaranteeCrit?: boolean;
  bossMul?: number;
  soloBossBoostPct?: number;
  armorPenPct?: number;
  armorBreakPct?: number;
  armorBreakSec?: number;
  vulnPct?: number;
  vulnSec?: number;
  weakenPct?: number;
  weakenSec?: number;
  stunSec?: number;
  dotKind?: 'burn' | 'bleed' | 'poison';
  dotPct?: number;
  dotSec?: number;
  selfHealPct?: number;
  teamHealPct?: number;
  lifestealPct?: number;
  regenPct?: number;
  regenSec?: number;
  teamRegen?: boolean;
  shieldSec?: number;
  teamShield?: boolean;
  teamAtkBuffSec?: number;
  hastePct?: number;
  hasteSec?: number;
  teamHaste?: boolean;
  dodgeBonusPct?: number;
  dodgeBonusSec?: number;
  reflectPct?: number;
  reflectSec?: number;
  executeBonusPct?: number;
  berserkScalePct?: number;
  berserkImmuneSec?: number;
  markKind?: 'shadow' | 'sword' | 'tact';
  markSec?: number;
  detonateMul?: number;
  cdRefundOnCritPct?: number;
  cdRefundAllPct?: number;
  turretOverdriveSec?: number;
  transformSec?: number;
  transformScale?: number;
}

export interface FollowedActorGearSlot {
  slot: GearSlot;
  item: GearItem | null;
}

export interface FollowedActorGear {
  ln: number;
  weaponEnhanceLabel: string;
  armorEnhanceLabel: string;
  slots: FollowedActorGearSlot[];
}

export interface FollowedActorHud {
  kind: 'disciple' | 'master';
  vsIdx?: number;
  name: string;
  icon: string;
  sub: string;
  subMeta?: string;
  activity: string;
  color: string;
  pct: number;
  barKind: 'hp' | 'stam' | 'none';
  barLabel: string;
  hpMax?: number;
  healRemSec?: number | null;
  quest?: {
    icon: string;
    title: string;
    cur: number;
    target: number;
    done: boolean;
    expFull: boolean;
  };
  chargeCur?: number;
  chargeMax?: number;
  chargePct?: number;
  isChargingHold?: boolean;
  chargeRemSec?: number;
  isChargeUnleashing?: boolean;
  specialAttack?: {
    icon: string;
    name: string;
    mul: number;
    aoeTargets: number;
    guaranteeCrit?: boolean;
    desc: string;
  };
  basicAtk?: {
    icon: string;
    label: string;
    weaponName: string;
    styleLabel: string;
    normalDesc: string;
    moveName: string;
    dmgMul: number;
    aoeTargets: number;
    critBonus: number;
    isRanged?: boolean;
    isSwinging: boolean;
    cdRem: number;
    cdMax: number;
    hitsPerSec: number;
  };
  guardSkill?: {
    icon: string;
    name: string;
    desc: string;
    guardChance: number;
    dodgeChance: number;
    guardDur: number;
    activeRem: number;
    cdRem: number;
    cdMax: number;
  };
  skills?: FollowedSkillCd[];
  gear?: FollowedActorGear;
  hulkFormT?: number;
  hulkScale?: number;
}

export type SelectedActor =
  | { kind: 'disciple'; vsIdx: number }
  | { kind: 'villager'; vsIdx: number }
  | { kind: 'master' };

export interface EngineCallbacks {
  onHud: (snap: HudSnapshot) => void;
  onToast: (msg: string) => void;
  onVictory: () => void;
  onTicker: (msg: string, zoneIdx?: number) => void;
  onSelectActor: (actor: SelectedActor) => void;
  onLineageAwakened?: (evt: LineageAwakenEvent) => void;
  onOpenSectLevel?: (tab?: 'daily' | 'missions' | 'levels' | 'story') => void;
  onOpenBlacksmith?: () => void;
  onOpenWarehouse?: () => void;
  onOpenAbyss?: () => void;
}

export function computeChargeVisual(pct: number, unleashing = false): {
  color: string;
  glow: string;
  grad: string;
} {
  if (unleashing) {
    return {
      color: '#fff6c8',
      glow: 'rgba(255, 240, 160, 0.95)',
      grad: 'linear-gradient(90deg, #ffcf40 0%, #fff7cf 60%, #ffffff 100%)',
    };
  }
  const p = Math.max(0, Math.min(1, pct));
  const stops: [number, [number, number, number]][] = [
    [0.0, [56, 217, 255]],   // Cyan
    [0.34, [82, 242, 164]],  // Jade / Emerald
    [0.62, [255, 212, 59]],  // Gold
    [0.86, [255, 102, 28]],  // Blazing Flame Orange
    [1.0, [255, 56, 136]],   // Crimson Surge
  ];
  let c0 = stops[0][1];
  let c1 = stops[stops.length - 1][1];
  let t = 0;
  for (let i = 0; i < stops.length - 1; i++) {
    const [p0, col0] = stops[i];
    const [p1, col1] = stops[i + 1];
    if (p >= p0 && p <= p1) {
      c0 = col0;
      c1 = col1;
      t = (p - p0) / Math.max(1e-4, p1 - p0);
      break;
    }
  }
  const r = Math.round(c0[0] + (c1[0] - c0[0]) * t);
  const g = Math.round(c0[1] + (c1[1] - c0[1]) * t);
  const b = Math.round(c0[2] + (c1[2] - c0[2]) * t);
  const color = `rgb(${r}, ${g}, ${b})`;
  const glow = `rgba(${r}, ${g}, ${b}, 0.85)`;
  const rStart = Math.round(56 + (r - 56) * 0.35);
  const gStart = Math.round(217 + (g - 217) * 0.35);
  const bStart = Math.round(255 + (b - 255) * 0.35);
  const grad = `linear-gradient(90deg, rgb(${rStart}, ${gStart}, ${bStart}) 0%, ${color} 100%)`;
  return { color, glow, grad };
}

function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const r = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : String(gl.getParameter(gl.RENDERER) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(r);
  } catch {
    return true;
  }
}

export class SkySectEngine {
  public container: HTMLElement;
  public renderer: THREE.WebGLRenderer;
  public scene: THREE.Scene;
  public cam: THREE.OrthographicCamera;
  public dirLight: THREE.DirectionalLight;
  public audio: AudioEngine;
  public fx: FxSystem;
  public world: WorldState;
  public sect: SectSystem;
  public abyss: AbyssRuntime;

  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private shadowR = 14;
  private cb: EngineCallbacks;

  public seed: number;
  public ld: SaveData | null = null;
  public run = false;
  public pz = false;
  public main = 0;
  public gems = 150;
  public kills = 0;
  public qi = 0;
  public won = 0;
  private static readonly MIN_ZOOM = 0.12;
  private static readonly INITIAL_SECT_ZOOM = 0.46;
  private static readonly INITIAL_SECT_ELEVATION = 0.58;
  private static readonly ROV_MANUAL_ZOOM = SkySectEngine.MIN_ZOOM;
  private static readonly ROV_MANUAL_ELEVATION = 0.76;

  public labelMode: SectLabelMode = 'clean';
  public qualityMode: GraphicsQualityMode = 'high';
  public camMode: 'pan' | 'orbit' = 'orbit';

  // Camera state: expanded close zoom [0.12 .. 1.75] + smooth pan
  private uz = SkySectEngine.INITIAL_SECT_ZOOM;
  private uzT = SkySectEngine.INITIAL_SECT_ZOOM;
  private shS = 0;
  private az = 0.25;
  private azT = 0.25;
  private el = SkySectEngine.INITIAL_SECT_ELEVATION;
  private elT = SkySectEngine.INITIAL_SECT_ELEVATION;
  private preManualCam: { uzT: number; elT: number } | null = null;
  private panX = 0;
  private panZ = 0;
  private panXT = 0;
  private panZT = 0;
  private camTg = new THREE.Vector3(0, 0.6, 0);
  private camBase = new THREE.Vector3(0, 0.6, 0);
  private _fw = 0;
  private _fh = 0;
  private virtualLandscape = false;

  private isSwGl: boolean;
  private perfTier: 0 | 1 | 2 = 0;
  private emaFrameMs = 16.6;
  private slowFrameAccumSec = 0;
  private rafId = 0;
  private swTimeoutId: number | null = null;
  private secTimer = 0;
  private disposed = false;
  private lastTs = 0;
  private lastFrameTimeMs = 0;
  private contextLost = false;
  private contextRestoreTimer: number | null = null;
  private hudTimer = 0;
  private _lastShadowX = NaN;
  private _lastShadowZ = NaN;
  private _shadowFrameCounter = 0;
  private _shadowDirty = true;
  private _frameManualRangeValid = false;
  private _frameManualRange: ReturnType<SkySectEngine['computeManualRangeStatus']> = null;
  private _snapResetEls: HTMLDivElement[] = [];
  private _snapResetScheduled = false;
  private readonly _usedLabelIndices = new Set<number>();
  private readonly _usedHpIndices = new Set<number>();
  private readonly _activeLabelKeys = new Set<string>();
  private svT = 20;
  private noSv = false;
  private savingFlash = false;
  private versionTick = 0;
  private popCount = 0;
  private lastToastTime: Record<string, number> = {};
  private unreadStoryKeys = new Set<number>();
  private spHeight = 72;
  private followClearance = 0;
  private hoverX = -9999;
  private hoverY = -9999;
  private hoverActive = false;
  private modalOpen = false;
  private followedActor: SelectedActor | null = null;
  private skyCanvas!: HTMLCanvasElement;
  private skyCtx!: CanvasRenderingContext2D;
  private skyTex!: THREE.CanvasTexture;
  private skyGradKey = '';
  private hemiLight!: THREE.HemisphereLight;
  private fogExp!: THREE.FogExp2;
  private atmWonMix = 0;
  private atmFlameMix = 0;
  private atmAbyssMix = 0;
  private _colTmp = new THREE.Color();
  private _colTmp2 = new THREE.Color();
  private _colFogDark = new THREE.Color(0xb4c9d6);
  private _colFogFlame = new THREE.Color(0xc5b2b0);
  private _colFogDawn = new THREE.Color(0xd7e2dc);
  private _colFogAbyssDim = new THREE.Color(0x16192b);
  private _colFogAbyssBlood = new THREE.Color(0x281020);
  private _colFogAbyssVoid = new THREE.Color(0x1d1134);
  private _colHemiSkyDark = new THREE.Color(0xd5ecff);
  private _colHemiSkyFlame = new THREE.Color(0xdcd6e0);
  private _colHemiSkyDawn = new THREE.Color(0xe4f3ff);
  private _colHemiSkyAbyss = new THREE.Color(0x9ca3dc);
  private _colHemiGndDark = new THREE.Color(0x4b5c70);
  private _colHemiGndFlame = new THREE.Color(0x5e4954);
  private _colHemiGndDawn = new THREE.Color(0x7890a4);
  private _colHemiGndAbyss = new THREE.Color(0x281e3b);
  private popRoot!: HTMLDivElement;

  // Reusable projection vector for floating pops / tap rescue / overhead labels & picking
  private _proj = new THREE.Vector3();
  private _proj2 = new THREE.Vector3();
  private _ndc = new THREE.Vector2();
  private raycaster = new THREE.Raycaster();
  private labelRoot: HTMLDivElement;
  private hallLabelEl!: HTMLDivElement;
  private hallLabelVisible = false;
  private hallLastTf = '';
  private hallLastText = '';
  private hallLastReady = false;
  private bldLabelEl!: HTMLDivElement;
  private bldTitleEl!: HTMLDivElement;
  private bldSubEl!: HTMLDivElement;
  private bldActsEl!: HTMLDivElement;
  private bldSmithyBtn!: HTMLButtonElement;
  private bldWarehouseBtn!: HTMLButtonElement;
  private bldActsVisible = false;
  private bldLabelVisible = false;
  private bldLastTitle = '';
  private bldLastSub = '';
  private bldLastTf = '';
  private buildJobEl!: HTMLDivElement;
  private buildJobTitleEl!: HTMLDivElement;
  private buildJobFillEl!: HTMLDivElement;
  private buildJobVisible = false;
  private buildJobLastTitle = '';
  private buildJobLastPct = '';
  private buildJobLastTf = '';
  private merchantJobEl!: HTMLDivElement;
  private merchantJobTitleEl!: HTMLDivElement;
  private merchantJobFillEl!: HTMLDivElement;
  private merchantJobVisible = false;
  private merchantJobLastTitle = '';
  private merchantJobLastPct = '';
  private merchantJobLastTf = '';
  private lastCursor = '';
  private canvasRect: { left: number; top: number; width: number; height: number } = { left: 0, top: 0, width: 0, height: 0 };
  private selectedBuilding: {
    key: string;
    title: string;
    sub: string;
    x: number;
    y: number;
    z: number;
    b?: BuildingEntry;
    node?: ResourceNode;
    bossZoneIdx?: number;
    minionInfo?: { z: number; k: number };
  } | null = null;
  private labelPool: {
    ownerKey: string;
    el: HTMLDivElement;
    lvEl: HTMLSpanElement;
    cpEl: HTMLSpanElement;
    iconEl: HTMLSpanElement;
    nameEl: HTMLSpanElement;
    hpWrapEl: HTMLDivElement;
    hpNumEl: HTMLDivElement;
    hpLvRingEl: HTMLDivElement;
    hpLvInnerEl: HTMLSpanElement;
    hpTrackEl: HTMLDivElement;
    hpFillEl: HTMLDivElement;
    hpTimeEl: HTMLSpanElement;
    stackRowEl: HTMLDivElement;
    stackFillEl: HTMLDivElement;
    stackPips: HTMLDivElement[];
    fatWrapEl: HTMLDivElement;
    fatLvRingEl: HTMLDivElement;
    fatLvInnerEl: HTMLSpanElement;
    fatTrackEl: HTMLDivElement;
    fatFillEl: HTMLDivElement;
    taskWrapEl: HTMLDivElement;
    taskLabelEl: HTMLSpanElement;
    taskTimeEl: HTMLSpanElement;
    taskTrackEl: HTMLDivElement;
    taskFillEl: HTMLDivElement;
    lastLv: string;
    lastCp: string;
    lastIcon: string;
    lastName: string;
    lastColor: string;
    lastMaster: boolean;
    lastVillager: boolean;
    lastFollowed: boolean;
    lastHpShow: boolean;
    lastHpNumShow: boolean;
    lastHpNum: string;
    lastHpLv: string;
    lastExpDeg: string;
    lastBreakReady: boolean;
    lastHpPct: string;
    lastHpTime: string;
    lastHpState: number;
    lastHpTicks: string;
    lastStackShow: boolean;
    lastStackCur: number;
    lastStackMax: number;
    lastStackCharging: boolean;
    lastStackPctKey: string;
    lastFatShow: boolean;
    lastFatLv: string;
    lastFatExpDeg: string;
    lastFatBreakReady: boolean;
    lastFatPct: string;
    lastFatState: number;
    lastFatTicks: string;
    lastTaskShow: boolean;
    lastTaskLabel: string;
    lastTaskTime: string;
    lastTaskPct: string;
    lastTaskColor: string;
    lastTf: string;
    active: boolean;
  }[] = [];
  private lastLabelHits: {
    actor: SelectedActor;
    actorKey: string;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    cx: number;
    cy: number;
  }[] = [];
  private actPopPool: {
    el: HTMLDivElement;
    lastText: string;
    lastAtk: boolean;
    lastOp: string;
    active: boolean;
  }[] = [];
  private actorPopState = new Map<
    string,
    { lastKey: string; text: string; isAtk: boolean; t: number; dur: number; cd: number }
  >();
  private hpBarPool: {
    ownerKey: string;
    el: HTMLDivElement;
    lvRingEl: HTMLDivElement;
    lvEl: HTMLSpanElement;
    cpEl: HTMLSpanElement;
    iconEl: HTMLSpanElement;
    nameEl: HTMLSpanElement;
    trackEl: HTMLDivElement;
    fillEl: HTMLDivElement;
    lastLv: string;
    lastCp: string;
    lastIcon: string;
    lastName: string;
    lastPct: string;
    lastBoss: boolean;
    lastElite: boolean;
    lastTicks: string;
    lastTf: string;
    active: boolean;
  }[] = [];
  private dmgRoot!: HTMLDivElement;
  private dmgPool: {
    el: HTMLDivElement;
    active: boolean;
    t: number;
    dur: number;
    wx: number;
    wy: number;
    wz: number;
    ox: number;
    kind: 'player' | 'crit' | 'enemy' | 'skill';
  }[] = [];

  private manualRangeGrp!: THREE.Group;
  private manualRangeOuter!: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private manualRangeInner!: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private manualRangeCharged!: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private manualEdgeBeacons: {
    grp: THREE.Group;
    ring: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
    pulse: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
    arrow: THREE.Mesh<THREE.ConeGeometry, THREE.MeshBasicMaterial>;
  }[] = [];
  private quests: [string, () => boolean, number, number][];

  constructor(container: HTMLElement, cb: EngineCallbacks) {
    this.container = container;
    this.cb = cb;
    this.audio = new AudioEngine();
    this.isSwGl = detectSoftwareGl();

    // Load saved state metadata
    let seed = (Math.random() * 4294967296) >>> 0;
    try {
      let q: SaveData | null = null;
      const rawPrimary = localStorage.getItem('skyisl_save');
      if (rawPrimary) {
        try {
          const parsed = JSON.parse(rawPrimary) as SaveData | null;
          if (parsed && typeof parsed === 'object' && parsed.v === 1 && Array.isArray(parsed.bl)) {
            q = parsed;
          }
        } catch {
          q = null;
        }
      }
      if (!q) {
        const rawBackup = localStorage.getItem('skyisl_save_bak');
        if (rawBackup) {
          try {
            const parsedBak = JSON.parse(rawBackup) as SaveData | null;
            if (parsedBak && typeof parsedBak === 'object' && parsedBak.v === 1 && Array.isArray(parsedBak.bl)) {
              q = parsedBak;
              localStorage.setItem('skyisl_save', rawBackup);
            }
          } catch {
            q = null;
          }
        }
      }
      if (q) {
        this.ld = q;
        seed = (Number(q.seed) || seed) >>> 0;
      }
      const savedLbl = localStorage.getItem('skyisl_lbl');
      if (savedLbl === 'clean' || savedLbl === 'off' || savedLbl === 'full') {
        this.labelMode = savedLbl;
      }
      const savedCam = localStorage.getItem('skyisl_cam');
      if (savedCam === 'pan' || savedCam === 'orbit') {
        this.camMode = savedCam;
      }
      const savedGfx = localStorage.getItem('skyisl_gfx');
      if (
        savedGfx === 'auto' ||
        savedGfx === 'high' ||
        savedGfx === 'balanced' ||
        savedGfx === 'low'
      ) {
        this.qualityMode = savedGfx;
      }
    } catch {
      // ignore
    }
    if (this.qualityMode === 'balanced') {
      this.perfTier = 1;
    } else if (this.qualityMode === 'low') {
      this.perfTier = 2;
    }
    this.seed = seed;

    // Renderer setup for crisp PBR clarity (with low-feature fallback)
    this.renderer = this.createRenderer();
    if (this.isSwGl) {
      this.perfTier = 2;
    }
    restoreMaterialsAfterContextLoss();
    this.container.appendChild(this.renderer.domElement);

    this.labelRoot = document.createElement('div');
    this.labelRoot.id = 'actorLabels';
    this.container.appendChild(this.labelRoot);

    this.hallLabelEl = document.createElement('div');
    this.hallLabelEl.id = 'hallLabel';
    this.hallLabelEl.textContent = '🏯 ตำหนักสำนัก · Lv.1';
    this.hallLabelEl.title = 'แตะเพื่อเปิดหน้าต่างเลเวลสำนัก';
    this.hallLabelEl.addEventListener('pointerdown', (ev) => ev.stopPropagation());
    this.hallLabelEl.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (!this.run || this.modalOpen) return;
      this.audio.sfx('ui');
      this.selectedBuilding = null;
      this.cb.onOpenSectLevel?.();
    });
    this.labelRoot.appendChild(this.hallLabelEl);

    this.bldLabelEl = document.createElement('div');
    this.bldLabelEl.id = 'buildingLabel';
    this.bldTitleEl = document.createElement('div');
    this.bldTitleEl.className = 'bldTitle';
    this.bldSubEl = document.createElement('div');
    this.bldSubEl.className = 'bldSub';
    this.bldActsEl = document.createElement('div');
    this.bldActsEl.className = 'bldActs';

    this.bldSmithyBtn = document.createElement('button');
    this.bldSmithyBtn.type = 'button';
    this.bldSmithyBtn.className = 'bldActBtn';
    this.bldSmithyBtn.textContent = '🔨 โรงหลอมศาสตราวุธ';
    this.bldSmithyBtn.style.display = 'none';
    this.bldSmithyBtn.addEventListener('pointerdown', (ev) => ev.stopPropagation());
    this.bldSmithyBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (!this.run || this.modalOpen) return;
      this.audio.sfx('ui');
      this.selectedBuilding = null;
      this.cb.onOpenBlacksmith?.();
    });

    this.bldWarehouseBtn = document.createElement('button');
    this.bldWarehouseBtn.type = 'button';
    this.bldWarehouseBtn.className = 'bldActBtn';
    this.bldWarehouseBtn.textContent = '📦 แปรรูป & ร้านค้า';
    this.bldWarehouseBtn.style.display = 'none';
    this.bldWarehouseBtn.addEventListener('pointerdown', (ev) => ev.stopPropagation());
    this.bldWarehouseBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (!this.run || this.modalOpen) return;
      this.audio.sfx('ui');
      this.selectedBuilding = null;
      this.cb.onOpenWarehouse?.();
    });

    this.bldActsEl.appendChild(this.bldSmithyBtn);
    this.bldActsEl.appendChild(this.bldWarehouseBtn);
    this.bldLabelEl.appendChild(this.bldTitleEl);
    this.bldLabelEl.appendChild(this.bldSubEl);
    this.bldLabelEl.appendChild(this.bldActsEl);
    this.labelRoot.appendChild(this.bldLabelEl);

    this.buildJobEl = document.createElement('div');
    this.buildJobEl.id = 'buildJobLabel';
    const bjTrack = document.createElement('div');
    bjTrack.className = 'bjTrack';
    this.buildJobFillEl = document.createElement('div');
    this.buildJobFillEl.className = 'bjFill';
    bjTrack.appendChild(this.buildJobFillEl);
    this.buildJobTitleEl = document.createElement('div');
    this.buildJobTitleEl.className = 'bjTitle';
    this.buildJobEl.appendChild(bjTrack);
    this.buildJobEl.appendChild(this.buildJobTitleEl);
    this.labelRoot.appendChild(this.buildJobEl);

    this.merchantJobEl = document.createElement('div');
    this.merchantJobEl.id = 'merchantJobLabel';
    const mjTrack = document.createElement('div');
    mjTrack.className = 'mjTrack';
    this.merchantJobFillEl = document.createElement('div');
    this.merchantJobFillEl.className = 'mjFill';
    mjTrack.appendChild(this.merchantJobFillEl);
    this.merchantJobTitleEl = document.createElement('div');
    this.merchantJobTitleEl.className = 'mjTitle';
    this.merchantJobEl.appendChild(mjTrack);
    this.merchantJobEl.appendChild(this.merchantJobTitleEl);
    this.labelRoot.appendChild(this.merchantJobEl);

    this.dmgRoot = document.createElement('div');
    this.dmgRoot.id = 'dmgLayer';
    this.container.appendChild(this.dmgRoot);

    this.popRoot = document.createElement('div');
    this.popRoot.id = 'popLayer';
    this.container.appendChild(this.popRoot);

    // Scene & Painted Story Sky Backdrop (Celestial Sky above Dark Mist Abyss) + Environment IBL
    this.scene = new THREE.Scene();
    this.skyCanvas = document.createElement('canvas');
    this.skyCanvas.width = 256;
    this.skyCanvas.height = 512;
    this.skyCtx = this.skyCanvas.getContext('2d')!;
    this.skyTex = new THREE.CanvasTexture(this.skyCanvas);
    this.skyTex.colorSpace = THREE.SRGBColorSpace;
    this.paintSkyGradient(0, 0);
    this.scene.background = this.skyTex;
    this.fogExp = new THREE.FogExp2(0xb4c9d6, 0.0076);
    this.scene.fog = this.fogExp;

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    try {
      this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
      this.scene.environment = this.envRT.texture;
      this.scene.environmentIntensity = 0.56;
    } catch {
      this.envRT = null;
      this.scene.environment = null;
    }

    // Warm golden sunlight vs cool celestial sky & Dark Mist abyss fill
    this.hemiLight = new THREE.HemisphereLight(0xd5ecff, 0x4b5c70, 0.62);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xffebd1, 1.22);
    this.dirLight.position.set(10, 16, 8);
    this.dirLight.castShadow = this.getShadowsEnabled();
    this.dirLight.shadow.mapSize.set(1024, 1024);
    this.dirLight.shadow.camera.near = 1;
    this.dirLight.shadow.camera.far = 65;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.025;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    const rim = new THREE.DirectionalLight(0x8cc8ff, 0.42);
    rim.position.set(-10, 8, -10);
    this.scene.add(rim);

    // 3D ground attack range indicator ring during manual RoV control
    this.manualRangeGrp = new THREE.Group();
    this.manualRangeGrp.name = '__manual_attack_range__';
    this.manualRangeGrp.visible = false;
    const rangeOuterGeo = new THREE.RingGeometry(0.955, 1.0, 72);
    rangeOuterGeo.rotateX(-Math.PI / 2);
    const rangeOuterMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.44,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    this.manualRangeOuter = new THREE.Mesh(rangeOuterGeo, rangeOuterMat);
    this.manualRangeOuter.renderOrder = 3;

    const rangeInnerGeo = new THREE.RingGeometry(0.06, 0.955, 48);
    rangeInnerGeo.rotateX(-Math.PI / 2);
    const rangeInnerMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.05,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    this.manualRangeInner = new THREE.Mesh(rangeInnerGeo, rangeInnerMat);
    this.manualRangeInner.renderOrder = 2;

    const rangeChargedGeo = new THREE.RingGeometry(0.975, 1.0, 72);
    rangeChargedGeo.rotateX(-Math.PI / 2);
    const rangeChargedMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    this.manualRangeCharged = new THREE.Mesh(rangeChargedGeo, rangeChargedMat);
    this.manualRangeCharged.renderOrder = 4;
    this.manualRangeCharged.visible = false;

    this.manualRangeGrp.add(this.manualRangeInner, this.manualRangeOuter, this.manualRangeCharged);
    this.scene.add(this.manualRangeGrp);

    // Reusable 3D glowing edge jump-point beacons shown during manual control
    const edgeRingGeo = new THREE.RingGeometry(0.46, 0.56, 32);
    edgeRingGeo.rotateX(-Math.PI / 2);
    const edgePulseGeo = new THREE.RingGeometry(0.18, 0.44, 24);
    edgePulseGeo.rotateX(-Math.PI / 2);
    const edgeArrowGeo = new THREE.ConeGeometry(0.14, 0.3, 3);
    edgeArrowGeo.rotateX(Math.PI / 2);
    for (let bi = 0; bi < 4; bi++) {
      const bGrp = new THREE.Group();
      bGrp.name = `__manual_edge_beacon_${bi}__`;
      bGrp.visible = false;
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x38f2d8,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      });
      const ring = new THREE.Mesh(edgeRingGeo, ringMat);
      ring.renderOrder = 3;

      const pulseMat = new THREE.MeshBasicMaterial({
        color: 0x67e8f9,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      });
      const pulse = new THREE.Mesh(edgePulseGeo, pulseMat);
      pulse.renderOrder = 2;

      const arrowMat = new THREE.MeshBasicMaterial({
        color: 0xa5f3fc,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      });
      const arrow = new THREE.Mesh(edgeArrowGeo, arrowMat);
      arrow.position.set(0, 0.06, 0.7);
      arrow.renderOrder = 4;

      bGrp.add(pulse, ring, arrow);
      this.scene.add(bGrp);
      this.manualEdgeBeacons.push({ grp: bGrp, ring, pulse, arrow });
    }

    // Orthographic frustum [-6 .. 92] for crisp depth precision including the Dark Mist sea below
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -6, 92);

    // Initialize Fx, World, and Sect
    this.fx = new FxSystem(this.scene);
    this.syncFxBudget();
    this.world = new WorldState(this.scene, this.seed, this.fx, {
      toast: (s) => this.toast(s),
      pop: (x, z, t) => this.pop(x, z, t),
      sfxBuild: () => {
        if (this.run) this.audio.sfx('build');
      },
      sfx: (key, wx, wz, opts) => this.playSpatialSfx(key, wx, wz, opts),
      getNbProposal: (canBuild, requestedType) => this.sect.nbProposal(canBuild, requestedType),
      isAutoBuildEnabled: () => !!this.sect.st.au[2],
      getIslandExpandGoal: () => this.sect.getIslandExpandGoal(),
      getGatherPriority: () => this.sect.getGatherPriority(),
      getFarmGrowthBonus: () => this.sect.getFarmGrowthBonus(),
      getActiveWarehouseJobs: () => this.sect.getActiveWarehouseJobs(),
      onBuildComplete: (t) => this.sect.onBuildComplete(t),
      getRestFlag: () => !!this.sect.st.rest,
      getBuildSpeedBonus: () => this.sect.crf(),
      getEconomySpeedBonus: () => this.sect.getSectLevelBuffs().workBonus,
      onExpandShadowFit: () => this.shadowFit(),
      onDiscipleStep: (v, p, dt) => this.sect.vstep(v, p, dt),
      inRoutine: (v) => this.sect.inRt(v),
      onDiscipleChore: (v, kind, amt, resourceType) => this.sect.onDiscipleChore(v, kind, amt, resourceType),
      clampManualBounds: (p, vel) => this.sect.clampManualFlightBounds(p, vel),
    });

    this.sect = new SectSystem(this.scene, this.world, this.ld?.sx || null, this.main, {
      getGems: () => this.gems,
      addGems: (d) => {
        this.gems += d;
      },
      getMain: () => this.main,
      getRun: () => this.run,
      getPaused: () => this.pz || this.modalOpen,
      getUz: () => this.uz,
      toast: (s) => this.toast(s),
      tk: (m, i) => this.cb.onTicker(m, i),
      pop: (x, z, t) => this.pop(x, z, t),
      dmg: (x, y, z, t, kind) => this.emitDamage(x, y, z, t, kind),
      story: (k) => this.triggerStory(k),
      onUiSync: () => this.emitHud(),
      onSectLevelUp: (lv) => this.world.syncTrainingDummies(getTrainingDummyCount(lv)),
      onExpandFromSect: (_cost, alreadyPaid) => {
        if (alreadyPaid) {
          this.world.stage++;
          this.world.grow(true);
          this.world.flow();
          this.shadowFit();
          this.world.ensureCamp(true);
          this.world.shake = 0.7;
          if (this.world.sectIslandVisible) {
            this.world.fx.wave(0, 0, 0x66e0ff, 6 + this.world.stage * 1.5);
          }
          this.playSpatialSfx('expand', 0, 0);
          this.toast('🏝 ผลึกหัวใจดึงแผ่นดินใหม่ลอยขึ้นมา!');
          return true;
        }
        return this.world.expand(this.gems, true, (cw, cs, cdt, cwa, cg) => {
          this.world.wood -= cw;
          this.world.stone -= cs;
          this.world.dirt -= cdt;
          this.world.water -= cwa;
          this.gems -= cg;
        });
      },
      onShake: (v) => {
        this.world.shake = Math.max(this.world.shake, Math.min(COMBAT_PHYSICS_CONFIG.SHAKE_MAX, v));
      },
      sfxLvl: () => this.audio.sfx('lvl'),
      sfx: (key, wx, wz, opts) => this.playSpatialSfx(key, wx, wz, opts),
      onLineageAwakened: (evt) => this.cb.onLineageAwakened?.(evt),
      isFollowedDisciple: (vsIdx) =>
        this.followedActor?.kind === 'disciple' && this.followedActor.vsIdx === vsIdx,
      isTowerCloseVisible: () => {
        if (!this.sect || this.sect.v === 1 || this.sect.v === 3) return false;
        if (this.sect.v === 2) return true;
        const tp = this.sect.towerPagoda?.position;
        if (!tp) return false;
        const dArena = Math.hypot(this.panX - tp[0], this.panZ - tp[2]);
        return dArena <= 18.5;
      },
      onDetachAbyssDisciple: (vsIdx) => {
        this.abyss?.releaseMember(vsIdx);
      },
      onManualWarpToAbyss: (vsIdx) => {
        const res = this.abyss.ensureManualHeroDeployed(vsIdx, ABYSS_ISLE_POS[0], ABYSS_ISLE_POS[2] + 11.2);
        if (!res.ok) return res;
        const pos = this.abyss.getHeroPos(vsIdx);
        const lx = pos?.x ?? ABYSS_ISLE_POS[0];
        const lz = pos?.z ?? ABYSS_ISLE_POS[2] + 11.2;
        const mcDone = this.world.manualControl;
        if (mcDone.active && mcDone.vsIdx === vsIdx) {
          mcDone.worldY = ABYSS_ISLE_SURFACE_Y;
          mcDone.lastSafeX = lx;
          mcDone.lastSafeY = ABYSS_ISLE_SURFACE_Y;
          mcDone.lastSafeZ = lz;
          mcDone.lastSafeSt = 'abyss';
          mcDone.lastSafeIsl = -1;
        }
        this.sect.v = 3;
        this.sect.onViewChanged(3);
        this.world.setSectVisible(false);
        this.panXT = lx;
        this.panZT = lz;
        this.clampPan();
        const vHero = this.world.vs[vsIdx];
        const col = vHero?.sx ? getLineageColorHex(vHero.sx.ln, 0xc084fc) : 0xc084fc;
        this.fx.dimensionalRift(lx, ABYSS_ISLE_SURFACE_Y + 0.65, lz, 0, col, 1.0, 0.72, 0.08);
        this.playSpatialSfx('warp', lx, lz, { vol: 0.65 });
        this.pop(lx, lz, '🌑 เกาะสุริยคราส');
        this.emitHud();
        return { ok: true, msg: '🌑 วาร์ปสู่เกาะสุริยคราสแล้ว' };
      },
      onRescueAbyssHero: (vsIdx, x, z) => {
        this.abyss?.setSquadMemberPos(vsIdx, x, z);
      },
      getAbyssHeroVel: (vsIdx) => this.abyss?.getHeroVel(vsIdx) ?? null,
    });

    const selfEngine = this;
    this.abyss = new AbyssRuntime({
      scene: this.scene,
      fx: this.fx,
      get st() {
        return selfEngine.sect.st;
      },
      getVillagers: () => this.world.vs,
      getManualControl: () => this.world.manualControl,
      getFrTime: () => this.sect.getFrTime(),
      isFar: () => this.uz > 1.38,
      getSectLevel: () => this.sect.getSectLevelState().lv,
      ensureAvatar: (v) => this.sect.ensureAvatar(v),
      detachFromOtherActivity: (vsIdx) => this.sect.detachFromOtherActivity(vsIdx),
      returnToSectHome: (vsIdx) => this.sect.returnDiscipleToSectHome(vsIdx),
      onDiscipleKoReturnToRest: (vsIdx, isLowHpRetreat) =>
        this.sect.returnAbyssDiscipleToHeal(vsIdx, isLowHpRetreat),
      isRitualLocked: (v) => this.sect.isDiscipleRitualLocked(v),
      getEffectiveStats: (d) => this.sect.getEffectiveStats(d),
      getCombatAtk: (d, eff) => this.sect.getCombatAtkStat(d, eff),
      getSkillPower: (d, eff) => this.sect.getSkillPowerStat(d, eff),
      getDefenseProfile: (d) => this.sect.getDiscipleDefenseProfile(d),
      maxHpOf: (d) => this.sect.maxHpOf(d),
      grantExp: (v, gain) => this.sect.grantDiscipleExp(v, gain),
      autoLootGear: (item, prefV) => this.sect.autoLootAndEquipGear(item, prefV, { silent: true }),
      addGems: (delta) => {
        this.gems += delta;
      },
      addLuckTokens: (delta) => {
        this.sect.addEnhanceLuckTokens(delta);
      },
      addLineageScrolls: (delta) => {
        this.sect.addLineageScrolls(delta);
      },
      addStarStones: (delta) => {
        this.sect.getEnhanceState().starStones += Math.max(0, Math.round(delta));
      },
      pop: (x, z, text) => this.pop(x, z, text),
      dmg: (x, y, z, text, kind) => this.emitDamage(x, y, z, text, kind),
      toast: (msg) => this.toast(msg),
      sfx: (key, wx, wz, opts) => this.playSpatialSfx(key, wx, wz, opts),
      onShake: (amt) => {
        this.world.shake = Math.max(this.world.shake, Math.min(COMBAT_PHYSICS_CONFIG.SHAKE_MAX, amt));
      },
      onUiSync: () => this.emitHud(),
      onSaveSoon: () => {
        this.svT = Math.min(this.svT, 1.8);
      },
      isViewingAbyss: () => this.sect.v === 3,
      getHeroName: (v, vsIdx) => v.sx?.name || `ศิษย์ #${vsIdx + 1}`,
    });

    this.quests = [
      ['รับศิษย์เอก 2 คน', () => this.world.vs.filter((v) => !v.wk).length >= 2, 8, 15],
      ['ศิษย์ปลุกสายพลังคนแรก', () => this.world.vs.some((v) => v.sx && hasLineage(v.sx.ln)), 10, 25],
      ['สร้างตึกระดับ 3 สักหลัง', () => this.world.bl.some((b) => b.l >= 3), 12, 40],
      ['ล้มบอสเกาะเมฆาขาว', () => this.sect.st.k[0] > 0, 16, 60],
      ['เปิดเกาะวายุคลั่ง', () => this.sect.st.un >= 2, 20, 95],
      ['มียอดฝีมือในสำนัก', () => this.world.vs.some((v) => v.sx && v.sx.t >= 2), 28, 140],
      ['ล้มบอสเกาะวายุคลั่ง', () => this.sect.st.k[1] > 0, 36, 210],
      ['สำนักถึงยุคมหานคร', () => this.world.era >= 2, 48, 320],
      ['ล้มบอสเกาะเพลิงอัคคี', () => this.sect.st.k[2] > 0, 65, 480],
      ['ล้มบอสเกาะบัลลังก์มังกร', () => this.sect.st.k[3] > 0, 0, 750],
    ];

    this.fit(true);
    if (!this.isSwGl) {
      try {
        this.renderer.compile(this.scene, this.cam);
      } catch {
        // ignore shader pre-warm failure
      }
    }
    this.setupControls();
    this.secTimer = window.setInterval(() => this.sect.tick(), 1000);
    this.startLoop();
    this.emitHud();
  }

  public setBottomDockHeight(h: number): void {
    this.spHeight = h;
  }

  public setVirtualLandscape(v: boolean): void {
    if (this.virtualLandscape !== v) {
      this.virtualLandscape = v;
      this.fit(true);
    }
  }

  private toStageClientPos(clientX: number, clientY: number): [number, number] {
    if (this.virtualLandscape) {
      return [clientY, (window.innerWidth || 1) - clientX];
    }
    return [clientX, clientY];
  }

  public fit(force = false): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    if (w <= 0 || h <= 0) return;
    const a = w / h || 1;
    // Stage-compensated close-up capability without jarring zoom jumps between islands
    const baseScale = (a < 1 ? 8.4 : 10.5 * a) * this.world.zoom;
    const closeBias = this.uz < 0.45 ? Math.max(0.55, this.uz / 0.45) : 1;
    const hw = baseScale * this.uz * (1 / Math.max(0.65, 1 + (this.world.zoom - 1) * (1 - closeBias)));
    const nextDpr = this.getTargetDpr();
    const dprChanged = Math.abs(this.renderer.getPixelRatio() - nextDpr) > 0.01;
    if (dprChanged) {
      this.renderer.setPixelRatio(nextDpr);
    }
    if (force || dprChanged || w !== this._fw || h !== this._fh) {
      this._fw = w;
      this._fh = h;
      this.renderer.setSize(w, h, false);
      const r = this.renderer.domElement.getBoundingClientRect();
      this.canvasRect.left = r.left;
      this.canvasRect.top = r.top;
      this.canvasRect.width = r.width;
      this.canvasRect.height = r.height;
    }
    this.cam.left = -hw;
    this.cam.right = hw;
    this.cam.top = hw / a;
    this.cam.bottom = -hw / a;
    this.cam.updateProjectionMatrix();
    this.shadowFit(force);
  }

  public shadowFit(force = false): void {
    const zoomFactor = Math.max(0.58, Math.min(1.25, this.uz / 0.55));
    const r = Math.max(10, Math.min(18, (8.5 + this.world.stage * 1.3) * zoomFactor));
    if (!force && Math.abs(r - this.shadowR) < 0.75) return;
    this.shadowR = r;
    Object.assign(this.dirLight.shadow.camera, { left: -r, right: r, top: r, bottom: -r });
    this.dirLight.shadow.camera.updateProjectionMatrix();
    this._lastShadowX = NaN;
    this._shadowDirty = true;
  }

  private updateDirLightShadowPosition(): void {
    if (!this.dirLight.castShadow) return;
    const snapMul = this.uz > 0.9 ? 4 : 1;
    const texel = ((2 * this.shadowR) / 1024) * snapMul;
    const sx = Math.round(this.camBase.x / texel) * texel;
    const sz = Math.round(this.camBase.z / texel) * texel;
    if (sx === this._lastShadowX && sz === this._lastShadowZ) return;
    this._lastShadowX = sx;
    this._lastShadowZ = sz;
    this.dirLight.target.position.set(sx, 0, sz);
    this.dirLight.target.updateMatrixWorld();
    this.dirLight.position.set(sx + 10, 16, sz + 8);
    this._shadowDirty = true;
  }

  private getTargetDpr(): number {
    if (this.isSwGl || this.qualityMode === 'low' || (this.qualityMode === 'auto' && this.perfTier >= 2)) {
      return 1;
    }
    const maxDpr =
      this.qualityMode === 'balanced' || (this.qualityMode === 'auto' && this.perfTier === 1)
        ? 1.5
        : 2;
    return Math.min(window.devicePixelRatio || 1, maxDpr);
  }

  private getShadowsEnabled(): boolean {
    return (
      !this.isSwGl &&
      this.qualityMode !== 'low' &&
      !(this.qualityMode === 'auto' && this.perfTier >= 2)
    );
  }

  private syncShadowSettings(): void {
    const castShadows = this.getShadowsEnabled();
    this.dirLight.castShadow = castShadows;
    this.renderer.shadowMap.enabled = castShadows;
    this.renderer.shadowMap.autoUpdate = false;
    if (castShadows) {
      this._lastShadowX = NaN;
      this._shadowDirty = true;
      this.renderer.shadowMap.needsUpdate = true;
    }
  }

  private syncFxBudget(): void {
    if (!this.fx) return;
    this.fx.maxParticles = this.perfTier >= 2 ? 55 : this.perfTier === 1 ? 105 : 165;
    this.fx.maxFx = this.perfTier >= 2 ? 38 : this.perfTier === 1 ? 66 : 100;
  }

  private applyQualitySettings(resetAutoTier = true): void {
    if (this.isSwGl) {
      this.perfTier = 2;
    } else if (this.qualityMode === 'high') {
      this.perfTier = 0;
    } else if (this.qualityMode === 'balanced') {
      this.perfTier = 1;
    } else if (this.qualityMode === 'low') {
      this.perfTier = 2;
    } else if (resetAutoTier) {
      this.perfTier = 0;
    }
    this.emaFrameMs = 16.6;
    this.slowFrameAccumSec = 0;

    this.syncShadowSettings();
    this.syncFxBudget();
    this.fit(true);
  }

  private renderScene(): void {
    if (this.contextLost || this.renderer.getContext().isContextLost()) {
      this.contextLost = true;
      return;
    }
    this.updateDirLightShadowPosition();
    if (this.dirLight.castShadow) {
      this._shadowFrameCounter++;
      const shadowStride = this.uz > 1.2 ? 6 : this.uz > 0.8 || this.perfTier >= 1 ? 4 : 2;
      if (this._shadowDirty || this._shadowFrameCounter % shadowStride === 0) {
        this.renderer.shadowMap.needsUpdate = true;
        this._shadowDirty = false;
      }
    }
    this.renderer.render(this.scene, this.cam);
  }

  private setZoom(v: number): void {
    this.uzT = Math.max(0.12, Math.min(1.75, v));
  }

  private getIdealIslandZoom(view: 0 | 1 | 2 | 3): number {
    const w = this._fw || this.container.clientWidth || window.innerWidth;
    const h = this._fh || this.container.clientHeight || window.innerHeight;
    if (w <= 0 || h <= 0) return SkySectEngine.INITIAL_SECT_ZOOM;
    const a = w / Math.max(1, h);
    const stage = Math.max(0, Math.min(4, this.world.stage | 0));
    const wz = [1.08, 1.24, 1.42, 1.62, 1.82][stage] ?? this.world.zoom;
    const sinEl = Math.sin(Math.max(0.35, Math.min(1.15, this.elT)));

    let horizR: number;
    let vertR: number;
    let extraTop = 0;
    if (view === 0) {
      const sectR = [5.05, 6.05, 7.15, 8.25, 9.4][stage];
      horizR = sectR * 1.06;
      vertR = sectR * sinEl + 1.8;
    } else if (view === 1) {
      horizR = 5.45;
      vertR = 5.25 * sinEl + 1.75;
      extraTop = 44;
    } else if (view === 3) {
      horizR = 16.2;
      vertR = 15.8 * sinEl + 2.4;
      extraTop = 48;
    } else {
      horizR = 4.85;
      vertR = 4.55 * sinEl + 1.75;
      extraTop = 44;
    }

    const spH = this.spHeight || 72;
    const padFrac = Math.max(0.16, Math.min(0.32, (62 + extraTop + spH) / Math.max(360, h)));
    const usableY = 1 - padFrac;
    const usableX = a < 1 ? 0.87 : 0.86;
    const reqHw = Math.max(horizR / usableX, (vertR / usableY) * a);
    const baseScale = (a < 1 ? 8.4 : 10.5 * a) * wz;

    // Invert fit()'s half-width formula (including closeBias when uz < 0.45)
    let lo = 0.12;
    let hi = 1.75;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) * 0.5;
      const closeBias = mid < 0.45 ? Math.max(0.55, mid / 0.45) : 1;
      const hw = (baseScale * mid) / Math.max(0.65, 1 + (wz - 1) * (1 - closeBias));
      if (hw < reqHw) lo = mid;
      else hi = mid;
    }
    return (lo + hi) * 0.5;
  }

  public setCamMode(mode: 'pan' | 'orbit'): void {
    this.camMode = mode;
    try {
      localStorage.setItem('skyisl_cam', this.camMode);
    } catch {
      // ignore
    }
    this.emitHud();
  }

  private getZoomOutRatio(): number {
    const w = this._fw || this.container.clientWidth || window.innerWidth;
    const h = this._fh || this.container.clientHeight || window.innerHeight;
    const a = w / Math.max(1, h);
    const refSpan = a < 1 ? 16.8 : 21 * a;
    const curSpan = Math.max(1, this.cam.right - this.cam.left);
    return curSpan / refSpan;
  }

  private getUiLabelScale(): number {
    const r = this.getZoomOutRatio();
    if (r <= 1.0) return 1;
    return Math.max(0.76, Math.min(1, 1 / Math.pow(r, 0.52)));
  }

  private isInCameraView(
    sx: number,
    sy: number,
    vw: number,
    vh: number,
    marginX = 0,
    marginBottom = 0,
    marginTop = 0
  ): boolean {
    return (
      this._proj.z >= -1 &&
      this._proj.z <= 1 &&
      sx >= -marginX &&
      sx <= vw + marginX &&
      sy >= -marginTop &&
      sy <= vh + marginBottom
    );
  }

  public toggleCamMode(): void {
    this.camMode = this.camMode === 'pan' ? 'orbit' : 'pan';
    try {
      localStorage.setItem('skyisl_cam', this.camMode);
    } catch {
      // ignore
    }
    this.audio.sfx('ui');
    this.emitHud();
  }

  private playSpatialSfx(key: SfxKey, wx?: number, wz?: number, opts?: SfxOptions): void {
    const isGlobalMilestone =
      key === 'ui' ||
      key === 'boss_kill' ||
      key === 'quest' ||
      key === 'victory' ||
      key === 'unlock' ||
      key === 'expand' ||
      key === 'forge' ||
      key === 'awaken' ||
      key === 'coin' ||
      key === 'note' ||
      key === 'wave' ||
      (key === 'lvl' && wx === undefined) ||
      (key === 'breakthrough' && wx === undefined) ||
      (key === 'shield' && wx === undefined);

    if (isGlobalMilestone) {
      if (this.run || key === 'ui') {
        this.audio.sfx(key, opts);
      }
      return;
    }

    if (!this.run || this.pz) return;

    const baseVol = opts?.vol ?? 1;
    let distAtten = 1;

    if (wx !== undefined && wz !== undefined) {
      if (!this.isPointInActiveZone(wx, wz)) {
        return;
      }
      const evInRaid = wz <= -10;

      const d = Math.hypot(wx - this.panX, wz - this.panZ);
      const maxRange = evInRaid ? 14.5 : 16.5;
      if (d > maxRange) return;
      distAtten *= Math.max(0.32, 1 - (d / maxRange) * 0.65);

      if (
        this.uz > 1.85 &&
        (key === 'chop' || key === 'mine' || key === 'dig' || key === 'splash' || key === 'harvest' || key === 'build_tick')
      ) {
        return;
      }
      if (this.uz > 1.8) {
        distAtten *= 0.68;
      }
    }

    const finalVol = baseVol * distAtten;
    if (finalVol < 0.12) return;
    this.audio.sfx(key, { ...opts, vol: finalVol });
  }

  private isPointInActiveZone(x: number, z: number): boolean {
    if (this.world?.manualControl?.active) {
      return Math.hypot(x - this.panX, z - this.panZ) <= 18.0;
    }
    const v = this.sect?.v ?? 0;
    if (v === 3) {
      return Math.hypot(x - ABYSS_ISLE_POS[0], z - ABYSS_ISLE_POS[2]) <= 24.0;
    }
    if (v === 1) return z <= -10.5;
    const tp = this.sect?.towerPagoda?.position;
    const maxX = tp ? tp[0] + 9.0 : 27.5;
    return x <= maxX && z > -11.5;
  }

  private clearZoneOverlays(): void {
    this.selectedBuilding = null;
    this.fx.clear();
    this.popRoot.replaceChildren();
    this.popCount = 0;
    for (let i = 0; i < this.dmgPool.length; i++) {
      const slot = this.dmgPool[i];
      if (slot.active) {
        slot.active = false;
        slot.el.style.display = 'none';
      }
    }
  }

  private clampPan(): void {
    const v = this.sect?.v ?? 0;
    const mc = this.world?.manualControl;
    const heroInAbyss =
      mc?.active &&
      (mc.lastSafeSt === 'abyss' || this.world.vs[mc.vsIdx ?? -1]?.sx?.st === 'abyss');
    if (v === 3 || heroInAbyss) {
      this.panXT = Math.max(ABYSS_ISLE_POS[0] - 18, Math.min(ABYSS_ISLE_POS[0] + 18, this.panXT));
      this.panZT = Math.max(ABYSS_ISLE_POS[2] - 18, Math.min(ABYSS_ISLE_POS[2] + 18, this.panZT));
      return;
    }
    if (mc?.active) {
      const isList = this.sect.IS;
      const limit = Math.min(isList.length, this.sect.st.un + 2);
      const tp = this.sect?.towerPagoda?.position;
      let minX = -14;
      let maxX = (tp ? tp[0] : 18.2) + 7.5;
      let minZ = -42;
      for (let i = 0; i < limit; i++) {
        const p = isList[i].p;
        if (p[0] - 8 < minX) minX = p[0] - 8;
        if (p[0] + 8 > maxX) maxX = p[0] + 8;
        if (p[2] - 8 < minZ) minZ = p[2] - 8;
      }
      this.panXT = Math.max(minX, Math.min(maxX, this.panXT));
      this.panZT = Math.max(minZ, Math.min(19.5, this.panZT));
      return;
    }
    if (v === 1) {
      const isList = this.sect.IS;
      const limit = Math.min(isList.length, this.sect.st.un + 2);
      let minZ = -42;
      let minX = -18;
      let maxX = 18;
      for (let i = 0; i < limit; i++) {
        const p = isList[i].p;
        if (p[2] - 8 < minZ) minZ = p[2] - 8;
        if (p[0] - 8 < minX) minX = p[0] - 8;
        if (p[0] + 8 > maxX) maxX = p[0] + 8;
      }
      this.panXT = Math.max(minX, Math.min(maxX, this.panXT));
      this.panZT = Math.max(minZ, Math.min(-12.5, this.panZT));
      return;
    }
    // Sect Island (left), South Training Yard (+Z), and Eternal Island (right)
    const tp = this.sect?.towerPagoda?.position;
    this.panXT = Math.max(-10.5, Math.min((tp ? tp[0] : 18.2) + 7.2, this.panXT));
    this.panZT = Math.max(-10.5, Math.min(19.5, this.panZT));
  }

  private createRenderer(): THREE.WebGLRenderer {
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !this.isSwGl,
        powerPreference: 'high-performance',
      });
    } catch {
      renderer = new THREE.WebGLRenderer({ antialias: false });
    }
    const dpr = this.getTargetDpr();
    renderer.setPixelRatio(dpr);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    const castShadows = this.getShadowsEnabled();
    renderer.shadowMap.enabled = castShadows;
    renderer.shadowMap.autoUpdate = false;
    if (castShadows) {
      this._shadowDirty = true;
      renderer.shadowMap.needsUpdate = true;
    }
    if (!this.isSwGl) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    renderer.setClearColor(0x7899b0, 1);
    setMaxAnisotropy(Math.min(8, renderer.capabilities.getMaxAnisotropy()));

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    return renderer;
  }

  private rebuildGpuResourcesAfterRestore(): void {
    if (this.disposed) return;
    this.contextLost = false;
    setMaxAnisotropy(Math.min(8, this.renderer.capabilities.getMaxAnisotropy()));
    restoreMaterialsAfterContextLoss();

    try {
      this.envRT?.dispose();
    } catch {
      // ignore
    }
    try {
      this.pmrem?.dispose();
    } catch {
      // ignore
    }
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    try {
      this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
      this.scene.environment = this.envRT.texture;
      this.scene.environmentIntensity = 0.56;
    } catch {
      this.envRT = null;
      this.scene.environment = null;
    }

    this.skyGradKey = '';
    this.paintSkyGradient(this.atmWonMix, this.atmFlameMix);
    this.scene.background = this.skyTex;

    const texKeys = [
      'map',
      'alphaMap',
      'emissiveMap',
      'roughnessMap',
      'metalnessMap',
      'bumpMap',
      'normalMap',
      'envMap',
    ] as const;
    const markMat = (mat: THREE.Material | null | undefined) => {
      if (!mat) return;
      const rec = mat as unknown as Record<string, unknown>;
      for (const k of texKeys) {
        const tex = rec[k] as THREE.Texture | undefined;
        if (tex && tex.isTexture) {
          tex.needsUpdate = true;
        }
      }
      mat.needsUpdate = true;
    };
    this.scene.traverse((obj) => {
      const m = obj as THREE.Mesh & THREE.Sprite;
      if (m.material) {
        if (Array.isArray(m.material)) {
          for (const mat of m.material) markMat(mat);
        } else {
          markMat(m.material);
        }
      }
    });

    this._fw = 0;
    this._fh = 0;
    this.lastTs = 0;
    this.fit(true);
    this.ensureRenderLoop();
    this.renderScene();
  }

  private recreateRenderer(): void {
    if (this.disposed) return;
    if (this.contextRestoreTimer !== null) {
      window.clearTimeout(this.contextRestoreTimer);
      this.contextRestoreTimer = null;
    }
    const oldDom = this.renderer.domElement;
    this.cleanupDomListeners();
    try {
      this.envRT?.dispose();
    } catch {
      // ignore
    }
    try {
      this.pmrem?.dispose();
    } catch {
      // ignore
    }
    try {
      this.renderer.dispose();
    } catch {
      // ignore
    }
    if (oldDom.parentElement === this.container) {
      this.container.removeChild(oldDom);
    }

    this.renderer = this.createRenderer();
    if (this.container.firstChild) {
      this.container.insertBefore(this.renderer.domElement, this.container.firstChild);
    } else {
      this.container.appendChild(this.renderer.domElement);
    }
    this.bindRendererDomListeners(this.renderer.domElement);
    this.rebuildGpuResourcesAfterRestore();
  }

  private handleResumeFromBackground(): void {
    if (this.disposed || document.hidden) return;
    this.lastTs = 0;
    this.fit(false);
    this.ensureRenderLoop();

    const glLost = this.contextLost || this.renderer.getContext().isContextLost();
    if (glLost) {
      this.contextLost = true;
      if (this.contextRestoreTimer === null) {
        this.contextRestoreTimer = window.setTimeout(() => {
          this.contextRestoreTimer = null;
          if (!this.disposed && !document.hidden && (this.contextLost || this.renderer.getContext().isContextLost())) {
            this.recreateRenderer();
          }
        }, 900);
      }
      return;
    }

    this.skyTex.needsUpdate = true;
    restoreMaterialsAfterContextLoss();
    this.renderScene();
  }

  private bindRendererDomListeners: (dom: HTMLCanvasElement) => void = () => {};

  private setupControls(): void {
    const pts = new Map<number, [number, number]>();
    let pd = 0;
    let midX = 0;
    let midY = 0;
    let drId: number | null = null;
    let drMode: 'orbit' | 'pan' = 'pan';
    let drX = 0;
    let drY = 0;
    let drMoved = false;
    let tapDown: [number, number] | null = null;
    let tapPointerId: number | null = null;

    const resetPointers = () => {
      pts.clear();
      pd = 0;
      drId = null;
      drMoved = false;
      tapDown = null;
      tapPointerId = null;
    };

    const releaseCap = (pointerId: number) => {
      const dom = this.renderer.domElement;
      try {
        if (dom.hasPointerCapture?.(pointerId)) dom.releasePointerCapture(pointerId);
      } catch {
        // ignore pointer capture errors
      }
    };

    const onDown = (e: PointerEvent) => {
      const dom = this.renderer.domElement;
      this.audio.unlock();
      this.audio.startMusic();
      if (!this.run || this.modalOpen) return;
      const [sx, sy] = this.toStageClientPos(e.clientX, e.clientY);
      pts.set(e.pointerId, [sx, sy]);
      if (pts.size === 1) {
        const isPrimary = e.pointerType !== 'mouse' || e.button === 0;
        drId = e.pointerId;
        drMode =
          e.button === 2 || e.button === 1 || e.shiftKey
            ? this.camMode === 'orbit'
              ? 'pan'
              : 'orbit'
            : this.camMode;
        drX = sx;
        drY = sy;
        drMoved = false;
        tapDown = isPrimary ? [sx, sy] : null;
        tapPointerId = isPrimary ? e.pointerId : null;
        try {
          dom.setPointerCapture(e.pointerId);
        } catch {
          // ignore if capture is unsupported
        }
      } else {
        drId = null;
        drMoved = false;
        tapDown = null;
        tapPointerId = null;
        if (pts.size === 2) {
          const [a, b] = [...pts.values()];
          pd = Math.hypot(a[0] - b[0], a[1] - b[1]);
          midX = (a[0] + b[0]) / 2;
          midY = (a[1] + b[1]) / 2;
        }
      }
    };

    const onMove = (e: PointerEvent) => {
      const dom = this.renderer.domElement;
      const [sx, sy] = this.toStageClientPos(e.clientX, e.clientY);
      if (e.pointerType === 'mouse' && pts.size === 0) {
        this.hoverX = sx;
        this.hoverY = sy;
        const tgt = e.target as Node | null;
        this.hoverActive = tgt === dom || (!!tgt && this.labelRoot.contains(tgt));
      }
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, [sx, sy]);
      if (pts.size === 2) {
        drId = null;
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pd > 0 && d > 0) this.setZoom((this.uzT * pd) / d);
        pd = d;
        const nx = (a[0] + b[0]) / 2;
        const ny = (a[1] + b[1]) / 2;
        this.applyScreenPan(nx - midX, ny - midY);
        midX = nx;
        midY = ny;
      } else if (pts.size === 1 && e.pointerId === drId) {
        const dragThresh = e.pointerType === 'mouse' ? 6 : 10;
        if (!drMoved && tapDown && Math.hypot(sx - tapDown[0], sy - tapDown[1]) > dragThresh) {
          drMoved = true;
          drX = sx;
          drY = sy;
        }
        if (drMoved) {
          if (this.followedActor || drMode !== 'pan') {
            this.azT -= (sx - drX) * 0.01;
            this.elT = Math.max(0.28, Math.min(1.18, this.elT + (sy - drY) * 0.007));
          } else {
            this.applyScreenPan(sx - drX, sy - drY);
          }
          drX = sx;
          drY = sy;
        }
      }
    };

    const onUp = (e: PointerEvent) => {
      releaseCap(e.pointerId);
      const [sx, sy] = this.toStageClientPos(e.clientX, e.clientY);
      const tapSlack = e.pointerType === 'mouse' ? 10 : 16;
      if (
        !drMoved &&
        tapDown &&
        e.pointerId === tapPointerId &&
        Math.hypot(sx - tapDown[0], sy - tapDown[1]) <= tapSlack
      ) {
        this.handleCanvasTap(sx, sy);
      }
      if (e.pointerId === tapPointerId) {
        tapDown = null;
        tapPointerId = null;
      }
      drMoved = false;
      pts.delete(e.pointerId);
      if (e.pointerId === drId) drId = null;
      if (pts.size < 2) pd = 0;
    };

    const onCancel = (e: PointerEvent) => {
      releaseCap(e.pointerId);
      if (e.pointerId === tapPointerId) {
        tapDown = null;
        tapPointerId = null;
      }
      drMoved = false;
      pts.delete(e.pointerId);
      if (e.pointerId === drId) drId = null;
      if (pts.size < 2) pd = 0;
    };

    const onWheel = (e: WheelEvent) => {
      if (!this.run || this.modalOpen || e.target !== this.renderer.domElement) return;
      e.preventDefault();
      this.setZoom(this.uzT * Math.exp(e.deltaY * 0.0012));
    };

    const onContext = (e: MouseEvent) => e.preventDefault();
    const onPointerLeave = () => {
      this.hoverActive = false;
      this.renderer.domElement.style.cursor = '';
    };
    const onResize = () => {
      const prevW = this._fw;
      const prevH = this._fh;
      this.fit(false);
      if (
        (this._fw !== prevW || this._fh !== prevH) &&
        !this.contextLost &&
        !this.renderer.getContext().isContextLost()
      ) {
        this.renderScene();
      }
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(this.container);
    const onVisibility = () => {
      if (document.hidden) {
        resetPointers();
        this.saveGame(false);
      } else {
        this.handleResumeFromBackground();
      }
    };
    const onPageHide = () => {
      resetPointers();
      this.saveGame(false);
    };
    const onPageShow = () => this.handleResumeFromBackground();
    const onFocus = () => this.handleResumeFromBackground();

    const onContextLost = (e: Event) => {
      e.preventDefault();
      this.contextLost = true;
      this.lastTs = 0;
      resetPointers();
      if (this.contextRestoreTimer !== null) {
        window.clearTimeout(this.contextRestoreTimer);
        this.contextRestoreTimer = null;
      }
      this.saveGame(false);
    };
    const onContextRestored = () => {
      if (this.contextRestoreTimer !== null) {
        window.clearTimeout(this.contextRestoreTimer);
        this.contextRestoreTimer = null;
      }
      this.rebuildGpuResourcesAfterRestore();
    };

    this.bindRendererDomListeners = (dom: HTMLCanvasElement) => {
      this.cleanupDomListeners();
      dom.addEventListener('pointerdown', onDown);
      dom.addEventListener('pointerleave', onPointerLeave);
      dom.addEventListener('contextmenu', onContext);
      dom.addEventListener('webglcontextlost', onContextLost);
      dom.addEventListener('webglcontextrestored', onContextRestored);
      this.cleanupDomListeners = () => {
        dom.removeEventListener('pointerdown', onDown);
        dom.removeEventListener('pointerleave', onPointerLeave);
        dom.removeEventListener('contextmenu', onContext);
        dom.removeEventListener('webglcontextlost', onContextLost);
        dom.removeEventListener('webglcontextrestored', onContextRestored);
      };
    };

    this.bindRendererDomListeners(this.renderer.domElement);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('focus', onFocus);

    this.cleanupListeners = () => {
      ro?.disconnect();
      this.cleanupDomListeners();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('focus', onFocus);
    };
  }

  private cleanupDomListeners: () => void = () => {};
  private cleanupListeners: () => void = () => {};

  private applyScreenPan(dxPx: number, dyPx: number): void {
    const scale = (this.cam.right - this.cam.left) / (this._fw || window.innerWidth);
    const zoomComp = this.uz < 1 ? Math.pow(1 / Math.max(0.12, this.uz), 0.62) : 1;
    const step = scale * zoomComp;
    const cos = Math.cos(this.az);
    const sin = Math.sin(this.az);
    const wx = (-dxPx * cos - dyPx * sin * 1.25) * step;
    const wz = (dxPx * sin - dyPx * cos * 1.25) * step;
    this.panXT += wx;
    this.panZT += wz;
    this.clampPan();
  }

  private pointSegDist(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
    const abx = bx - ax;
    const aby = by - ay;
    const lenSq = abx * abx + aby * aby;
    const t = lenSq > 1e-4 ? Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq)) : 0;
    return Math.hypot(px - (ax + abx * t), py - (ay + aby * t));
  }

  private handleCanvasTap(cx: number, cy: number): void {
    if (!this.run || this.world.manualControl.active) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.cam.updateMatrixWorld();

    const getVisPos = (v: typeof this.world.vs[0]) => {
      if (v.av2?.grp.visible) return v.av2.grp.position;
      if (v.av2?.lod?.visible) return v.av2.lod.position;
      return v.m.position;
    };

    const isObjVisibleInTree = (obj: THREE.Object3D): boolean => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (!cur.visible) return false;
        cur = cur.parent;
      }
      return true;
    };

    // 1. Click / tap on visible person (Master, Elite Disciple, or Villager)
    // Priority: solid 3D body raycast (ignoring blob/aura rings) -> overhead nameplate tap -> screen capsule fallback
    this._ndc.set(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(this._ndc, this.cam);

    const actorTargets: THREE.Object3D[] = [];
    const actorMap = new Map<THREE.Object3D, SelectedActor>();
    const regActor = (obj: THREE.Object3D | undefined, actor: SelectedActor) => {
      if (!obj || !obj.visible) return;
      actorTargets.push(obj);
      obj.traverse((ch) => {
        if (!ch.userData?.noHit) actorMap.set(ch, actor);
      });
    };

    if (this.sect.MA.grp.visible) {
      regActor(this.sect.MA.grp, { kind: 'master' });
    }

    for (let i = 0; i < this.world.vs.length; i++) {
      const v = this.world.vs[i];
      const onTowerJumpVis = !!(v.hold && (v.towerJumpRet || v.towerJumpIn)) && (v.m.visible || !!v.av2?.grp.visible || !!v.av2?.lod?.visible);
      const onSectVis = !onTowerJumpVis && (!v.hold || !!v.raidWarp || (!!v.riftExit && v.riftExit.destSt !== 'raid') || !!v.towerOnSect) && (v.m.visible || !!v.av2?.grp.visible || !!v.av2?.lod?.visible);
      const onRaidVis = !onTowerJumpVis && !!(v.hold && !v.raidWarp && !(v.riftExit && v.riftExit.destSt !== 'raid') && v.sx && (v.sx.st === 'raid' || !!v.retWarp));
      const onTowerVis = !onTowerJumpVis && !!(v.hold && !v.towerOnSect && v.sx?.st === 'tower');
      const onAbyssVis = !!(v.hold && v.sx?.st === 'abyss' && (!!v.av2?.grp.visible || !!v.av2?.lod?.visible));
      if (!onTowerJumpVis && !onSectVis && !onRaidVis && !onTowerVis && !onAbyssVis) continue;
      const actor: SelectedActor = { kind: v.wk === 1 ? 'villager' : 'disciple', vsIdx: i };
      if (v.av2?.grp.visible) regActor(v.av2.grp, actor);
      else if (v.av2?.lod?.visible) regActor(v.av2.lod, actor);
      else if (v.m.visible) regActor(v.m, actor);
    }

    let pickedActor: SelectedActor | null = null;
    if (actorTargets.length > 0) {
      const actorHits = this.raycaster.intersectObjects(actorTargets, true);
      for (let h = 0; h < actorHits.length; h++) {
        const hitObj = actorHits[h].object;
        const matched = actorMap.get(hitObj);
        if (matched && isObjVisibleInTree(hitObj)) {
          pickedActor = matched;
          break;
        }
      }
    }

    // Check tapping directly on an overhead name / bar box
    if (!pickedActor && this.lastLabelHits.length > 0) {
      const lx = cx - rect.left;
      const ly = cy - rect.top;
      let bestLblDist = Infinity;
      for (let i = 0; i < this.lastLabelHits.length; i++) {
        const hb = this.lastLabelHits[i];
        if (lx >= hb.x1 - 6 && lx <= hb.x2 + 6 && ly >= hb.y1 - 6 && ly <= hb.y2 + 6) {
          const dd = Math.hypot(lx - hb.cx, ly - hb.cy);
          if (dd < bestLblDist) {
            bestLblDist = dd;
            pickedActor = hb.actor;
          }
        }
      }
    }

    // Generous screen-space capsule fallback matched to visible person's body & head
    if (!pickedActor) {
      let bestActor: { actor: SelectedActor; dist: number } | null = null;
      const actorHitR = Math.max(32, Math.min(60, 42 / Math.max(0.42, this.uz)));

      if (this.sect.MA.grp.visible) {
        const mp = this.sect.MA.grp.position;
        this._proj.set(mp.x, mp.y + 0.04, mp.z).project(this.cam);
        this._proj2.set(mp.x, mp.y + 1.05, mp.z).project(this.cam);
        if (this._proj.z >= -1 && this._proj.z <= 1) {
          const ax = ((this._proj.x + 1) / 2) * rect.width + rect.left;
          const ay = ((1 - this._proj.y) / 2) * rect.height + rect.top;
          const bx = ((this._proj2.x + 1) / 2) * rect.width + rect.left;
          const by = ((1 - this._proj2.y) / 2) * rect.height + rect.top;
          const dd = this.pointSegDist(cx, cy, ax, ay, bx, by);
          if (dd <= actorHitR) {
            bestActor = { actor: { kind: 'master' }, dist: dd };
          }
        }
      }

      for (let i = 0; i < this.world.vs.length; i++) {
        const v = this.world.vs[i];
        const onTowerJumpVis = !!(v.hold && (v.towerJumpRet || v.towerJumpIn)) && (v.m.visible || !!v.av2?.grp.visible || !!v.av2?.lod?.visible);
        const onSectVis = !onTowerJumpVis && (!v.hold || !!v.raidWarp || (!!v.riftExit && v.riftExit.destSt !== 'raid') || !!v.towerOnSect) && (v.m.visible || !!v.av2?.grp.visible || !!v.av2?.lod?.visible);
        const onRaidVis = !onTowerJumpVis && !!(v.hold && !v.raidWarp && !(v.riftExit && v.riftExit.destSt !== 'raid') && v.sx && (v.sx.st === 'raid' || !!v.retWarp));
        const onTowerVis = !onTowerJumpVis && !!(v.hold && !v.towerOnSect && v.sx?.st === 'tower');
        const onAbyssVis = !!(v.hold && v.sx?.st === 'abyss' && (!!v.av2?.grp.visible || !!v.av2?.lod?.visible));
        if (!onTowerJumpVis && !onSectVis && !onRaidVis && !onTowerVis && !onAbyssVis) continue;
        const p = getVisPos(v);
        this._proj.set(p.x, p.y + 0.04, p.z).project(this.cam);
        this._proj2.set(p.x, p.y + 1.02, p.z).project(this.cam);
        if (this._proj.z < -1 || this._proj.z > 1) continue;
        const ax = ((this._proj.x + 1) / 2) * rect.width + rect.left;
        const ay = ((1 - this._proj.y) / 2) * rect.height + rect.top;
        const bx = ((this._proj2.x + 1) / 2) * rect.width + rect.left;
        const by = ((1 - this._proj2.y) / 2) * rect.height + rect.top;
        const dd = this.pointSegDist(cx, cy, ax, ay, bx, by);
        if (dd <= actorHitR && (!bestActor || dd < bestActor.dist)) {
          bestActor = {
            actor: { kind: v.wk === 1 ? 'villager' : 'disciple', vsIdx: i },
            dist: dd,
          };
        }
      }
      if (bestActor) pickedActor = bestActor.actor;
    }

    if (pickedActor) {
      this.audio.sfx('ui');
      const isSame =
        this.followedActor &&
        this.followedActor.kind === pickedActor.kind &&
        (pickedActor.kind === 'master' ||
          (this.followedActor.kind !== 'master' && this.followedActor.vsIdx === pickedActor.vsIdx));
      if (!isSame) {
        this.followActor(pickedActor);
      } else {
        this.setZoom(SkySectEngine.MIN_ZOOM);
      }
      return;
    }

    // 3. Click / tap on Building, Hall, Fountain, Tavern, Resource Node, or Monster Boss to show non-occluded name

    const targets: THREE.Object3D[] = [];
    const ownerMap = new Map<
      THREE.Object3D,
      {
        key: string;
        title: string;
        sub: string;
        x: number;
        y: number;
        z: number;
        b?: BuildingEntry;
        node?: ResourceNode;
        bossZoneIdx?: number;
        minionInfo?: { z: number; k: number };
      }
    >();

    const register = (
      obj: THREE.Object3D,
      info: {
        key: string;
        title: string;
        sub: string;
        x: number;
        y: number;
        z: number;
        b?: BuildingEntry;
        node?: ResourceNode;
        bossZoneIdx?: number;
        minionInfo?: { z: number; k: number };
      }
    ) => {
      targets.push(obj);
      ownerMap.set(obj, info);
      obj.traverse((ch) => ownerMap.set(ch, info));
    };

    if (this.sect.hall.visible) {
      register(this.sect.hall, {
        key: 'hall',
        title: '🏯 ตำหนักใหญ่สำนักโบราณ',
        sub: 'ตำหนักเก่าศูนย์กลางสำนักและที่พำนักท่านอาจารย์',
        x: this.world.BX,
        y: 1.66,
        z: this.world.BZ,
      });
    }

    if (this.sect.towerPagoda?.group.visible) {
      const tp = this.sect.towerPagoda.position;
      register(this.sect.towerPagoda.group, {
        key: 'endless_tower',
        title: '🏝️ เกาะนิรันดร์',
        sub: 'ลานต่อสู้อิสระ · ศิษย์ที่ว่างจะโดดมาสู้เอง (แตะเพื่อซูมดู)',
        x: tp[0],
        y: tp[1] + 2.2,
        z: tp[2],
      });
    }

    const tv = this.world.getTavernInfo();
    if (tv) {
      register(tv.g, {
        key: 'tavern',
        title: '🍵 โรงน้ำชาโบราณ',
        sub: 'ศาลาไม้เปิดโล่งจุดนั่งพักจิบชาของศิษย์',
        x: tv.x,
        y: 1.02,
        z: tv.z,
      });
    }

    for (const b of this.world.bl) {
      if (b.dead || !b.in) continue;
      let title: string;
      let sub: string;
      if (b.t === 46) {
        const info = this.getPersonalHouseLabel(b);
        title = info.title;
        sub = info.sub;
      } else {
        const meta = BUILDING_INFO[b.t];
        const showLv = (FN(b.t) || b.t >= 35 || b.l > 1) && b.t !== 26 && b.t !== 28;
        title = meta ? `${meta.n}${showLv ? ` Lv.${b.l}` : ''}` : `🏛️ อาคาร Lv.${b.l}`;
        sub = meta?.d || 'สิ่งปลูกสร้างประจำสำนัก';
      }
      register(b.in, {
        key: `b_${b.i}_${b.j}`,
        title,
        sub,
        x: b.x,
        y: this.world.getBuildingTopY(b),
        z: b.z,
        b,
      });
    }

    for (const n of this.world.nodes) {
      if (!n.m.visible) continue;
      const name =
        n.t === 0
          ? '🏭 โรงผลิตไม้เก่า'
          : n.t === 1
          ? '⛏️ โรงผลิตหินเก่า'
          : n.t === 3
          ? '🟤 โรงผลิตดินเก่า'
          : n.t === 4
          ? '💧 โรงผลิตน้ำเก่า'
          : '🌱 แปลงผักสมุนไพร';
      const srcSub =
        n.t === 0
          ? 'โรงเลื่อยโบราณ · ผลิต 🪵 ไม้'
          : n.t === 1
          ? 'โรงตัดหินโบราณ · ผลิต 🪨 หิน'
          : n.t === 3
          ? 'บ่อปั้นดินโบราณ · ผลิต 🟤 ดิน'
          : n.t === 4
          ? 'โรงกังหันน้ำโบราณ · ผลิต 💧 น้ำ'
          : 'แปลงปลูกผัก · ผลิต 🥬 เสบียง';
      const sub =
        n.hp > 0
          ? srcSub
          : `กำลังเติมวัตถุดิบ · เหลือ ${Math.max(1, Math.ceil(n.re / 0.36))} วิ`;
      register(n.m, {
        key: `n_${n.x.toFixed(1)}_${n.z.toFixed(1)}`,
        title: name,
        sub,
        x: n.x,
        y: n.t === 0 ? 0.84 : n.t === 4 ? 0.88 : 0.72,
        z: n.z,
        node: n,
      });
    }

    for (const b of this.sect.bms) {
      if (!b.visible) continue;
      const zi = b.userData.i as number;
      const zone = this.sect.IS[zi];
      const hp = this.sect.bossHP[zi]?.[b.userData.k]?.hp ?? 0;
      const zMul = this.sect.st.m[zi] || 1;
      const bossCp = getEternalEnemyCp({ maxHp: (zone?.hp || 1) * zMul, atk: (zone?.atk || 1) * zMul, def: 0 });
      register(b, {
        key: `boss_${zi}`,
        title: `🐉 จ้าวอสูร ${zone.n}`,
        sub: `${zone.lr || ''} · ⚡${this.fmtCompactNum(bossCp)} · HP ${Math.ceil(hp).toLocaleString('en')}`,
        x: b.position.x,
        y: b.position.y + 1.95,
        z: b.position.z,
        bossZoneIdx: zi,
      });
    }

    for (const m of this.sect.mnm) {
      if (!m.visible) continue;
      const zi = m.userData.i as number;
      const k = m.userData.k as number;
      const zone = this.sect.IS[zi];
      const mnState = this.sect.MN[zi]?.[k];
      const hp = mnState?.hp ?? 0;
      const zMul = this.sect.st.m[zi] || 1;
      const mnMeta = getRaidMinionTierMeta(mnState?.grade, k);
      const mnMaxHp = (mnState?.mh || zone?.mhp || 1) * zMul;
      const mnCp = getEternalEnemyCp({
        maxHp: mnMaxHp,
        atk: (zone?.matk || 1) * mnMeta.atkMul * zMul,
        def: (18 + zi * 20) * mnMeta.defMul * zMul,
      });
      register(m, {
        key: `mn_${zi}_${k}`,
        title: `${mnMeta.icon} ${mnMeta.name} (${zone.n})`,
        sub: `⚡${this.fmtCompactNum(mnCp)} · HP ${Math.ceil(hp).toLocaleString('en')}`,
        x: m.position.x,
        y: m.position.y + 0.95,
        z: m.position.z,
        minionInfo: { z: zi, k },
      });
    }

    if (this.sect.v === 3 && this.abyss?.isle) {
      const isle = this.abyss.isle;
      register(isle.altarHitMesh, {
        key: 'abyss_altar',
        title: '🌑 แท่นสุริยคราส',
        sub: 'แตะเพื่อเปิดจัดการเกาะสุริยคราส',
        x: ABYSS_ISLE_POS[0],
        y: ABYSS_ISLE_SURFACE_Y + 2.2,
        z: ABYSS_ISLE_POS[2],
      });
      for (let oi = 0; oi < isle.obelisks.length; oi++) {
        const ob = isle.obelisks[oi];
        const spec = ABYSS_OBELISK_LOCAL[oi];
        register(ob.hitMesh, {
          key: `abyss_obelisk_${oi}`,
          title: spec?.name || `เสาผลึก ${oi + 1}`,
          sub: 'จุดพลังเสาผลึก',
          x: ABYSS_ISLE_POS[0] + (spec?.x || 0),
          y: ABYSS_ISLE_SURFACE_Y + 2.4,
          z: ABYSS_ISLE_POS[2] + (spec?.z || 0),
        });
      }
      for (let ci = 0; ci < isle.chests.length; ci++) {
        if (!this.abyss.activeChests.has(ci)) continue;
        const ch = isle.chests[ci];
        register(ch.hitMesh, {
          key: `abyss_chest_${ci}`,
          title: '🎁 หีบรอยแยกมิติ',
          sub: 'แตะเพื่อเปิดรับรางวัล',
          x: ABYSS_ISLE_POS[0] + ch.group.position.x,
          y: ABYSS_ISLE_SURFACE_Y + 1.2,
          z: ABYSS_ISLE_POS[2] + ch.group.position.z,
        });
      }
      for (const en of this.abyss.enemies) {
        if (!en.mesh.visible || en.hp <= 0) continue;
        const def = ABYSS_MONSTERS[en.kind];
        register(en.mesh, {
          key: `abyss_en_${en.id}`,
          title: `${en.icon} ${en.name}`,
          sub: `${def.title} · Lv.${en.lv} · ⚡${this.fmtCompactNum(en.cp)} · HP ${Math.ceil(en.hp).toLocaleString('en')}`,
          x: en.x,
          y: ABYSS_ISLE_SURFACE_Y + (en.isBoss ? 1.55 : 0.9),
          z: en.z,
        });
      }
    }

    let picked: (typeof this.selectedBuilding) | null = null;
    const hits = this.raycaster.intersectObjects(targets, true);
    if (hits.length > 0) {
      picked = ownerMap.get(hits[0].object) || null;
    }

    // Also allow tapping Sect Hall, Spirit Fountain & fallback screen proximity check
    if (!picked) {
      let bestDist = 38;
      if (this.sect.hall.visible && this.sect.v !== 1) {
        this._proj.set(this.world.BX, 0.72, this.world.BZ).project(this.cam);
        if (this._proj.z >= -1 && this._proj.z <= 1) {
          const hx = ((this._proj.x + 1) / 2) * rect.width + rect.left;
          const hy = ((1 - this._proj.y) / 2) * rect.height + rect.top;
          const hd = Math.hypot(hx - cx, hy - cy);
          if (hd < 46) {
            bestDist = hd;
            picked = {
              key: 'hall',
              title: '🏯 ตำหนักใหญ่สำนักโบราณ',
              sub: 'ตำหนักเก่าศูนย์กลางสำนักและที่พำนักท่านอาจารย์',
              x: this.world.BX,
              y: 1.66,
              z: this.world.BZ,
            };
          }
        }
      }
      this._proj.set(this.world.FX, 0.45, this.world.FZ).project(this.cam);
      if (this._proj.z >= -1 && this._proj.z <= 1) {
        const fx = ((this._proj.x + 1) / 2) * rect.width + rect.left;
        const fy = ((1 - this._proj.y) / 2) * rect.height + rect.top;
        const fd = Math.hypot(fx - cx, fy - cy);
        if (fd < bestDist) {
          bestDist = fd;
          picked = {
            key: 'fountain',
            title: '💧 บ่อน้ำพุปราณวิญญาณ',
            sub: 'แหล่งหล่อเลี้ยงลมปราณและสายน้ำทั่วเกาะ',
            x: this.world.FX,
            y: 0.95,
            z: this.world.FZ,
          };
        }
      }
      for (const b of this.world.bl) {
        if (b.dead) continue;
        this._proj.set(b.x, 0.35, b.z).project(this.cam);
        if (this._proj.z < -1 || this._proj.z > 1) continue;
        const sx = ((this._proj.x + 1) / 2) * rect.width + rect.left;
        const sy = ((1 - this._proj.y) / 2) * rect.height + rect.top;
        const dd = Math.hypot(sx - cx, sy - cy);
        if (dd < bestDist && b.in) {
          bestDist = dd;
          picked = ownerMap.get(b.in) || null;
        }
      }
    }

    if (picked) {
      if (this.followedActor) this.stopFollowing();
      this.audio.sfx('ui');
      if (picked.key === 'endless_tower') {
        this.selectedBuilding = null;
        this.focusTowerIsland();
        return;
      }
      if (picked.key === 'abyss_altar') {
        this.selectedBuilding = null;
        this.cb.onOpenAbyss?.();
        return;
      }
      if (picked.key.startsWith('abyss_obelisk_')) {
        const oid = Number(picked.key.slice('abyss_obelisk_'.length));
        this.selectedBuilding = null;
        this.interactAbyssObelisk(oid);
        return;
      }
      if (picked.key.startsWith('abyss_chest_')) {
        const cid = Number(picked.key.slice('abyss_chest_'.length));
        this.selectedBuilding = null;
        if (this.abyss.openChest(cid)) {
          this.emitHud();
          this.saveGame(false);
        }
        return;
      }
      if (picked.key === 'hall') {
        this.selectedBuilding = null;
        this.cb.onOpenSectLevel?.();
        return;
      }
      if (this.selectedBuilding?.key === picked.key) {
        this.selectedBuilding = null;
      } else {
        this.selectedBuilding = picked;
      }
    } else {
      if (this.followedActor) this.stopFollowing();
      this.selectedBuilding = null;
    }
  }

  public setModalOpen(open: boolean): void {
    const prev = this.modalOpen;
    this.modalOpen = open;
    if (open) {
      this.world.manualControl.glideHeld = false;
      this.world.manualControl.gliding = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
      if (this.swTimeoutId !== null) {
        window.clearTimeout(this.swTimeoutId);
        this.swTimeoutId = null;
      }
      this.popRoot.style.display = 'none';
      this.popRoot.replaceChildren();
      this.popCount = 0;
      this.labelRoot.style.display = 'none';
      this.dmgRoot.style.display = 'none';
    } else {
      this.popRoot.style.display = 'block';
      this.labelRoot.style.display = 'block';
      this.dmgRoot.style.display = 'block';
      if (prev) {
        this.lastTs = 0;
        this.ensureRenderLoop();
        this.emitHud();
      }
    }
  }

  public pop(x: number, z: number, text: string): void {
    if (this.modalOpen) return;
    if (!this.isPointInActiveZone(x, z)) return;
    const zoomR = this.getZoomOutRatio();
    if (this.labelMode === 'off' && text.length <= 4) return;
    if (zoomR >= 1.32 && text.length <= 4) return;
    if (this.popCount >= 3) return;
    this._proj.set(x, 1.5, z).project(this.cam);
    if (this._proj.z < -1 || this._proj.z > 1 || Math.abs(this._proj.x) > 1 || Math.abs(this._proj.y) > 1) return;
    this.popCount++;
    setTimeout(() => {
      this.popCount = Math.max(0, this.popCount - 1);
    }, 850);
    const vw = this._fw || this.container.clientWidth || window.innerWidth;
    const vh = this._fh || this.container.clientHeight || window.innerHeight;
    const d = document.createElement('div');
    d.textContent = text;
    d.style.cssText = `position:fixed;left:${((this._proj.x + 1) / 2) * vw}px;top:${
      ((1 - this._proj.y) / 2) * vh
    }px;font:700 ${text.length > 4 ? 10.5 : 13.5}px/1 "Noto Sans Thai",sans-serif;color:#fff6d8;text-shadow:0 1px 0 #000,0 2px 5px rgba(0,0,0,.72);white-space:nowrap;translate:-50% 0;pointer-events:none;transition:transform 0.85s ease-out,opacity 0.85s ease-out`;
    this.popRoot.appendChild(d);
    requestAnimationFrame(() => {
      d.style.transform = 'translateY(-28px)';
      d.style.opacity = '0';
    });
    setTimeout(() => d.remove(), 900);
  }

  public emitDamage(x: number, y: number, z: number, text: string, kind: 'player' | 'crit' | 'enemy' | 'skill'): void {
    if (!this.run) return;
    if (!this.isPointInActiveZone(x, z)) return;
    const zoomR = this.getZoomOutRatio();
    if (zoomR >= 1.5 && (kind === 'player' || kind === 'enemy') && Math.random() < 0.55) return;
    this._proj.set(x, y, z).project(this.cam);
    if (this._proj.z < -1 || this._proj.z > 1 || Math.abs(this._proj.x) > 1 || Math.abs(this._proj.y) > 1) return;

    let overlapCount = 0;
    for (let i = 0; i < this.dmgPool.length; i++) {
      const s = this.dmgPool[i];
      if (!s.active || s.t > 0.26) continue;
      if (Math.hypot(s.wx - x, s.wz - z) < 0.95) overlapCount++;
    }

    let slot = this.dmgPool.find((s) => !s.active);
    if (!slot) {
      if (this.dmgPool.length < 56) {
        const el = document.createElement('div');
        el.className = 'dmgPop';
        this.dmgRoot.appendChild(el);
        slot = { el, active: false, t: 0, dur: 0.9, wx: 0, wy: 0, wz: 0, ox: 0, kind: 'player' };
        this.dmgPool.push(slot);
      } else {
        slot = this.dmgPool.reduce((a, b) => (b.t > a.t ? b : a));
      }
    }

    const side = overlapCount % 2 === 0 ? 1 : -1;
    const spreadX = overlapCount > 0 ? side * Math.min(26, Math.ceil(overlapCount / 2) * 11) : 0;
    slot.active = true;
    slot.t = 0;
    slot.dur = kind === 'crit' ? 1.08 : kind === 'skill' ? 1.05 : 0.9;
    slot.wx = x;
    slot.wy = y + (kind === 'skill' ? 0.34 : 0) + (overlapCount % 4) * 0.22;
    slot.wz = z;
    slot.ox = (kind === 'skill' ? 0 : (Math.random() - 0.5) * 18) + spreadX;
    slot.kind = kind;
    slot.el.textContent = text;
    slot.el.className = `dmgPop ${kind}`;
    slot.el.style.display = 'block';
    slot.el.style.opacity = '1';
  }

  public toast(msg: string): void {
    const n = Date.now();
    if (n - (this.lastToastTime[msg] || 0) < 9000) return;
    this.lastToastTime[msg] = n;
    this.cb.onToast(msg);
    if (this.run) this.audio.sfx('note');
  }

  public triggerStory(k: number): void {
    const entry = STORY[k];
    if (!entry) return;
    if (!this.sect.st.sd.includes(k)) {
      this.sect.st.sd.push(k);
    }
    this.unreadStoryKeys.add(k);
    if (k > 0) {
      this.toast(`📜 บันทึกเนื้อเรื่องใหม่: ${entry.title}`);
    }
    this.emitHud();
  }

  public getUnlockedStoryKeys(): number[] {
    const sd = this.sect.st.sd || [];
    return STORY_ORDER.filter((k) => sd.includes(k));
  }

  public markStoriesRead(): void {
    if (this.unreadStoryKeys.size === 0) return;
    this.unreadStoryKeys.clear();
    this.emitHud();
  }

  public resumeFromModal(): void {
    if (!this.run) return;
    this.pz = false;
    this.emitHud();
  }

  /* ===== Game Lifecycle Actions ===== */
  public resetCameraToSect(preserveAzimuth = false): void {
    this.resetManualControlState();
    this.followedActor = null;
    this.sect.v = 0;
    this.panX = 0;
    this.panZ = 0;
    this.panXT = 0;
    this.panZT = 0;
    this.uz = SkySectEngine.INITIAL_SECT_ZOOM;
    this.uzT = SkySectEngine.INITIAL_SECT_ZOOM;
    if (!preserveAzimuth) {
      this.az = 0.25;
      this.azT = 0.25;
    } else {
      this.azT = this.az + 0.18;
    }
    this.el = SkySectEngine.INITIAL_SECT_ELEVATION;
    this.elT = SkySectEngine.INITIAL_SECT_ELEVATION;
    this.camBase.set(0, 0.6, 0);
    this.fit(true);
    const sp = this.run ? this.spHeight || 72 : 0;
    this.shS = ((sp / (this._fh || window.innerHeight || 720)) * this.cam.top) / 0.62;
    this.camTg.set(
      Math.sin(this.az) * this.shS,
      0.6,
      Math.cos(this.az) * this.shS
    );
  }

  public startNewGame(): void {
    this.resetManualControlState();
    this.followedActor = null;
    this.audio.unlock();
    this.audio.startMusic();
    this.ld = null;
    this.gems = 100;
    this.kills = 0;
    this.qi = 0;
    this.won = 0;
    this.unreadStoryKeys.clear();
    this.clearZoneOverlays();
    this.sect.resetForNewGame();
    this.abyss.resetForNewGame();
    this.main = Math.floor(Math.random() * 1_000_000);
    this.run = true;
    this.pz = false;
    this.setCamMode('orbit');
    this.resetCameraToSect(true);
    this.world.ensureCamp();
    this.world.syncTrainingDummies(getTrainingDummyCount(this.sect.getSectLevelState().lv));
    this.triggerStory(0);
    if (!this.isSwGl) {
      try {
        this.renderer.compile(this.scene, this.cam);
      } catch {
        // ignore shader pre-warm failure
      }
    }
    this.emitHud();
  }

  private getPersonalHouseLabel(b: BuildingEntry): { title: string; sub: string } {
    const owner = this.world.vs.find(
      (v) => !v.wk && v.sx?.house?.built && v.sx.house.i === b.i && v.sx.house.j === b.j
    )?.sx;
    const ownerName = owner?.name || b.ownerName || 'ศิษย์สำนัก';
    const ln = owner ? owner.ln : (b.houseLn ?? -1);
    const lnInfo = hasLineage(ln)
      ? `${getLineageSpec(ln).i} ${getLineageSpec(ln).n}`
      : '🥋 ศิษย์ฝึกหัด';
    const houseLv = Math.max(1, Math.min(5, b.l || owner?.house?.lv || 1));
    const upNote = owner?.houseUp ? ` · 🔨 กำลังอัป Lv.${owner.houseUp.targetLv}` : '';
    return {
      title: `🏡 เรือนของ ${ownerName} Lv.${houseLv}`,
      sub: `เรือนส่วนตัว Lv.${houseLv}/5 · ${lnInfo}${upNote}`,
    };
  }

  public continueSavedGame(): void {
    const d = this.ld;
    if (!d) {
      this.startNewGame();
      return;
    }
    try {
      this.resetManualControlState();
      this.followedActor = null;
      this.audio.unlock();
      this.audio.startMusic();
      this.gems = d.gems ?? 150;
      this.world.wood = d.wood || 0;
      this.world.stone = d.stone || 0;
      this.world.dirt = d.dirt || 0;
      this.world.water = d.water || 0;
      this.world.food = d.food || 0;
      this.world.tools = 1;
      this.world.wave = d.wave || 0;
      this.world.wt = Math.max(15, d.wt || 90);
      this.world.time = d.time || 0;
      this.kills = d.kills || 0;
      this.qi = d.qi || 0;
      this.main = d.main ?? 0;
      this.won = d.won || 0;

      for (let k = 0; k < (d.stage || 0); k++) {
        this.world.stage++;
        this.world.grow(false);
      }
      this.world.flow();
      this.shadowFit();

      for (const o of d.bl || []) {
        if (!o || [29, 30, 40, 41, 42, 43, 44, 45].includes(o.t)) continue;
        this.world.addB(
          o.i,
          o.j,
          o.t,
          1,
          false,
          o.t === 46 ? { houseLn: o.houseLn, ownerName: o.ownerName } : undefined
        );
        const b = this.world.grid[`${o.i},${o.j}`];
        if (typeof b === 'object' && b !== null && b.t === o.t && o.l > 1) {
          b.l = o.l;
          this.world.setB(b, false);
        }
      }

      const workerMap = new Map<number, WorkerSaveData>();
      for (const w of d.workers || []) {
        if (w && typeof w.idx === 'number') workerMap.set(w.idx, w);
      }

      for (let k = 0; k < (d.pop || 0); k++) {
        const dd = d.sx && d.sx.dis;
        const savedWorker = workerMap.get(k);
        const isNullSlot = Boolean(dd && dd[k] === null);
        if (savedWorker) {
          const v = this.world.addV(1, {
            name: savedWorker.name,
            profile: savedWorker.profile,
            specialty: savedWorker.wStats?.specialty,
          });
          if (savedWorker.wStats) {
            const ws = { ...savedWorker.wStats };
            if ((ws.baseGatherSpd ?? ws.gatherSpd ?? 1) < 1.2) {
              const tIdx = ws.traitIdx ?? getWorkerTraitIndexByName(ws.trait);
              const nextBase = computeWorkerBaseStats(tIdx);
              const oldG = ws.baseGatherSpd ?? 1;
              const oldB = ws.baseBuildSpd ?? 1;
              const oldE = ws.baseEndurance ?? 1;
              ws.baseGatherSpd = nextBase.baseGatherSpd;
              ws.baseBuildSpd = nextBase.baseBuildSpd;
              ws.baseMoveSpd = nextBase.baseMoveSpd;
              ws.baseEndurance = nextBase.baseEndurance;
              ws.baseYield = nextBase.baseYield;
              ws.gatherSpd = +(Math.max(nextBase.baseGatherSpd, (ws.gatherSpd || oldG) + (nextBase.baseGatherSpd - oldG))).toFixed(2);
              ws.buildSpd = +(Math.max(nextBase.baseBuildSpd, (ws.buildSpd || oldB) + (nextBase.baseBuildSpd - oldB))).toFixed(2);
              ws.moveSpd = nextBase.baseMoveSpd;
              ws.endurance = +(Math.max(nextBase.baseEndurance, (ws.endurance || oldE) + (nextBase.baseEndurance - oldE))).toFixed(2);
              ws.yieldBonus = Math.max(ws.yieldBonus || 0, nextBase.baseYield);
            }
            if (ws.baseMoveSpd != null) ws.moveSpd = ws.baseMoveSpd;
            v.wStats = ws;
          }
          const upgradedMaxSt = Math.max(80, Math.round(115 * (v.wStats?.endurance || 1)));
          if (savedWorker.maxStamina != null) {
            v.maxStamina = Math.max(savedWorker.maxStamina, upgradedMaxSt);
          } else {
            v.maxStamina = upgradedMaxSt;
          }
          if (savedWorker.stamina != null) {
            v.stamina = Math.min(v.maxStamina, savedWorker.stamina);
          }
          v.tired = savedWorker.tired;
          v.manualRest = savedWorker.manualRest;
          continue;
        }
        const v = this.world.addV(0);
        if (isNullSlot && dd) {
          dd[k] = this.sect.createNoviceDisciple(k);
        }
        this.sect.ensureDiscipleInitialized(v, this.world.vs.length - 1);
      }

      this.world.relocatePlazaConflicts((oldI, oldJ, newI, newJ) => {
        for (const v of this.world.vs) {
          if (v.sx?.house && v.sx.house.i === oldI && v.sx.house.j === oldJ) {
            v.sx.house.i = newI;
            v.sx.house.j = newJ;
          }
        }
      });
      this.world.ensureCamp();
      this.world.syncTrainingDummies(getTrainingDummyCount(this.sect.getSectLevelState().lv));
      this.sect.syncAllDiscipleHouses();
      this.sect.migrateLegacyEqInv();
      this.sect.syncZoneUnlocks(false);
      this.abyss.resetForLoadedGame();
      this.abyss.restoreSavedSquad();
      if (!this.sect.st.sd.includes(0)) {
        this.sect.st.sd.unshift(0);
      }
      this.unreadStoryKeys.clear();
      this.clearZoneOverlays();
      this.run = true;
      this.pz = false;
      this.resetCameraToSect(true);
      if (!this.isSwGl) {
        try {
          this.renderer.compile(this.scene, this.cam);
        } catch {
          // ignore shader pre-warm failure
        }
      }
      this.emitHud();
      this.toast('📂 โหลดเกมที่บันทึกไว้แล้ว');
    } catch {
      this.ld = null;
      this.startNewGame();
      this.toast('⚠️ เซฟเดิมไม่สมบูรณ์ เริ่มสร้างสำนักใหม่ให้แล้ว');
    }
  }

  public saveGame(manual = false): void {
    if (!this.run || this.noSv) return;
    try {
      const payload: SaveData = {
        v: 1,
        at: Date.now(),
        seed: this.seed,
        stage: this.world.stage,
        gems: this.gems,
        wood: this.world.wood,
        stone: this.world.stone,
        dirt: this.world.dirt,
        water: this.world.water,
        food: this.world.food,
        tools: this.world.tools,
        wave: this.world.wave,
        wt: this.world.wt,
        time: this.world.time,
        kills: this.kills,
        qi: this.qi,
        main: this.main,
        won: this.won,
        pop: this.world.vs.length,
        sx: this.sect.pack(),
        bl: this.world.bl.map((b) => ({
          t: b.t,
          i: b.i,
          j: b.j,
          l: b.l,
          ...(b.t === 46 ? { houseLn: b.houseLn, ownerName: b.ownerName } : {}),
        })),
        workers: this.world.vs.reduce<WorkerSaveData[]>((acc, v, idx) => {
          if (v.wk === 1) {
            acc.push({
              idx,
              name: v.name,
              profile: v.profile,
              stamina: v.stamina,
              maxStamina: v.maxStamina,
              tired: v.tired,
              manualRest: v.manualRest,
              wStats: v.wStats ? { ...v.wStats } : undefined,
            });
          }
          return acc;
        }, []),
      };
      const serialized = JSON.stringify(payload);
      try {
        const prev = localStorage.getItem('skyisl_save');
        if (prev && prev.length > 20) {
          localStorage.setItem('skyisl_save_bak', prev);
        }
      } catch {
        // ignore backup quota errors
      }
      localStorage.setItem('skyisl_save', serialized);
      this.ld = payload;
      this.savingFlash = true;
      this.emitHud();
      setTimeout(() => {
        this.savingFlash = false;
        this.emitHud();
      }, 1300);
      if (manual) this.toast('💾 บันทึกเกมแล้ว');
    } catch {
      if (manual) this.toast('บันทึกไม่ได้');
    }
  }

  public exportSaveJson(): string {
    this.saveGame(false);
    try {
      return localStorage.getItem('skyisl_save') || '';
    } catch {
      return '';
    }
  }

  public exportSaveCode(): string {
    this.saveGame(false);
    try {
      const r = localStorage.getItem('skyisl_save');
      return r ? btoa(unescape(encodeURIComponent(r))) : '';
    } catch {
      return '';
    }
  }

  public importSaveCode(code: string): boolean {
    try {
      const trimmed = code.trim();
      if (!trimmed) return false;
      const raw = trimmed.startsWith('{')
        ? trimmed
        : decodeURIComponent(escape(atob(trimmed)));
      const q = JSON.parse(raw) as SaveData;
      if (!q || q.v !== 1 || !Array.isArray(q.bl)) return false;
      const normalized = JSON.stringify(q);
      this.noSv = true;
      try {
        const prev = localStorage.getItem('skyisl_save');
        if (prev) localStorage.setItem('skyisl_save_bak', prev);
      } catch {
        // ignore backup quota errors
      }
      localStorage.setItem('skyisl_save', normalized);
      location.reload();
      return true;
    } catch {
      this.noSv = false;
      return false;
    }
  }

  public resetSaveAndReload(): void {
    this.noSv = true;
    try {
      localStorage.removeItem('skyisl_save');
      localStorage.removeItem('skyisl_save_bak');
    } catch {
      // ignore
    }
    location.reload();
  }

  public saveInfo(): string {
    try {
      const q = this.ld || (JSON.parse(localStorage.getItem('skyisl_save') || 'null') as SaveData | null);
      if (q && q.at) {
        const dn = q.sx && q.sx.dis ? q.sx.dis.filter(Boolean).length : q.pop || 0;
        return `${new Date(q.at).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })} · ศิษย์เอก ${dn}`;
      }
      return 'ยังไม่มีเซฟ';
    } catch {
      return 'ไม่สามารถเข้าถึงที่เก็บข้อมูล';
    }
  }

  /* ===== Player Actions ===== */
  public setSpHeight(h: number): void {
    this.spHeight = h;
  }

  public setFollowClearance(h: number): void {
    this.followClearance = Math.max(0, h);
  }

  public cycleLabelMode(): void {
    this.labelMode = this.labelMode === 'clean' ? 'off' : this.labelMode === 'off' ? 'full' : 'clean';
    try {
      localStorage.setItem('skyisl_lbl', this.labelMode);
    } catch {
      // ignore
    }
    this.emitHud();
  }

  public setQualityMode(mode: GraphicsQualityMode): void {
    if (this.qualityMode === mode) {
      if (mode === 'auto' && this.perfTier > 0) {
        this.applyQualitySettings(true);
        this.emitHud();
      }
      return;
    }
    this.qualityMode = mode;
    try {
      localStorage.setItem('skyisl_gfx', mode);
    } catch {
      // ignore
    }
    this.applyQualitySettings(true);
    this.audio.sfx('ui');
    this.emitHud();
  }

  public focusZone(vi: number): void {
    const z = this.sect.IS[vi];
    if (!z) return;
    const prevV = this.sect.v;
    const prevVi = this.sect.vi;
    if (!this.world.manualControl.active) {
      this.followedActor = null;
    }
    this.sect.v = 1;
    this.sect.vi = vi;
    if (prevV !== 1 || prevVi !== vi) this.clearZoneOverlays();
    this.sect.onViewChanged(1);
    this.panXT = z.p[0];
    this.panZT = z.p[2];
    this.setZoom(this.getIdealIslandZoom(1));
    this.clampPan();
    this.world.setSectVisible(false);
    this.audio.sfx('ui');
    this.emitHud();
  }

  public setViewIsland(v: number): void {
    if (!this.world.manualControl.active) {
      this.followedActor = null;
    }
    if (v === 3) {
      this.focusAbyssIsland();
      return;
    }
    if (v === 2) {
      this.focusTowerIsland();
      return;
    }
    if (v === 1) {
      const idx = Math.min(this.sect.vi, Math.max(0, this.sect.st.un - 1));
      this.focusZone(idx);
    } else {
      const prevV = this.sect.v;
      this.sect.v = 0;
      if (prevV !== 0) this.clearZoneOverlays();
      this.sect.onViewChanged(0);
      this.panXT = 0;
      this.panZT = 0;
      this.setZoom(this.getIdealIslandZoom(0));
      this.clampPan();
      this.world.setSectVisible(true);
      this.audio.sfx('ui');
      this.emitHud();
    }
  }

  public setZoneIndex(vi: number): void {
    this.focusZone(vi);
  }

  public getRecruitPity(): number {
    return this.sect.ensureRecruitBoard().pity || 0;
  }

  public getRecruitBoard(): RecruitBoardState {
    return this.sect.ensureRecruitBoard();
  }

  public getRecruitHireCost(cand: RecruitCandidate): { type: 'freePick' | 'queue' | 'freeGrade' | 'coin'; cost: number } {
    if (this.sect.q > 0 && !this.sect.st.freeRecruitUsed) return { type: 'queue', cost: 0 };
    if (Math.max(0, Math.min(3, cand.d.r ?? 0)) === 0) return { type: 'freeGrade', cost: 0 };
    const board = this.sect.ensureRecruitBoard();
    if ((board.freePicks || 0) > 0) return { type: 'freePick', cost: 0 };
    return { type: 'coin', cost: RECRUIT_COIN_COST };
  }

  public setRecruitFocus(focus: RecruitFocus): void {
    this.sect.setRecruitFocus(focus);
  }

  public toggleRecruitLock(candidateId: string): boolean {
    const board = this.sect.ensureRecruitBoard();
    const cand = board.pool.find((c) => c.id === candidateId);
    if (!cand || cand.hired) return false;
    if (!cand.locked) {
      const activeLockCount = board.pool.filter((c) => c.locked && !c.hired).length;
      if (activeLockCount >= 2) {
        this.toast('🔒 ล็อกเก็บไว้ได้สูงสุด 2 คนต่อรอบ (ต้องเหลืออย่างน้อย 1 ช่องสำหรับสุ่ม)');
        return false;
      }
    }
    const nextLocked = this.sect.toggleCandidateLock(candidateId);
    this.audio.sfx('ui');
    this.saveGame();
    this.emitHud();
    return nextLocked;
  }

  public refreshRecruitBoard(mode: 'free' | 'coin' | 'ess'): {
    rolled: RecruitCandidate[];
    hitPity: boolean;
    hitPityKind?: 'immortal' | 'rare' | null;
  } | null {
    const board = this.sect.ensureRecruitBoard();
    const hasReplaceable = [0, 1, 2].some((idx) => {
      const c = board.pool[idx];
      return !c || c.hired || !c.locked;
    });
    if (!hasReplaceable) {
      this.toast('🔒 ทุกช่องถูกล็อกไว้แล้ว — ปลดล็อกอย่างน้อย 1 ช่องก่อนสุ่มใหม่');
      return null;
    }

    if (mode === 'coin' && this.gems < RECRUIT_COIN_COST) {
      this.toast(`🪙 เหรียญไม่พอสุ่มศิษย์ (ต้องการ ${RECRUIT_COIN_COST} 🪙)`);
      return null;
    }
    if (mode === 'ess') {
      if (this.gems < RECRUIT_ESS_COST.gems || this.sect.st.es < RECRUIT_ESS_COST.es) {
        const lack: string[] = [];
        if (this.gems < RECRUIT_ESS_COST.gems) lack.push(`${Math.ceil(RECRUIT_ESS_COST.gems - this.gems)}🪙`);
        if (this.sect.st.es < RECRUIT_ESS_COST.es) lack.push(`${Math.ceil(RECRUIT_ESS_COST.es - this.sect.st.es)}🔮`);
        this.toast(`ทรัพยากรไม่พอสุ่มแก่นอสูร (ขาด ${lack.join(' · ')})`);
        return null;
      }
    }

    if (mode === 'ess') {
      this.gems -= RECRUIT_ESS_COST.gems;
      this.sect.st.es -= RECRUIT_ESS_COST.es;
    } else if (mode === 'coin') {
      this.gems -= RECRUIT_COIN_COST;
    }

    const res = this.sect.rollRecruitPool(mode);
    const bestGrade = res.rolled.reduce((mx, c) => Math.max(mx, c.d.r ?? 0), 0);
    this.audio.sfx(bestGrade >= 2 ? 'lvl' : 'ui');
    const pityTag =
      res.hitPityKind === 'immortal'
        ? ' (การันตีเซียน!)'
        : res.hitPityKind === 'rare'
        ? ' (การันตีล้ำค่า+!)'
        : '';
    this.toast(`🎲 สุ่มศิษย์ใหม่ ${res.rolled.length} คนพร้อมให้เลือกแล้ว${pityTag}`);
    this.saveGame();
    this.emitHud();
    return { rolled: res.rolled, hitPity: res.hitPity, hitPityKind: res.hitPityKind };
  }

  public hireRecruitCandidate(candidateId: string): {
    queued: true;
    pendingCount: number;
    waitSec: number;
    disciple: DiscipleData;
    grade: DiscipleGrade;
  } | null {
    const activeCount = this.sect.el_().length;
    const pendingQ = this.sect.getPendingRecruits();
    const effectiveCap = Math.min(this.world.eliteCap, this.world.totalPopCap);
    if (activeCount + pendingQ.length >= effectiveCap) {
      this.toast(
        pendingQ.length > 0
          ? `⏳ ศิษย์ที่รับกำลังเดินทางมาครบจำนวนสูงสุดแล้ว (${activeCount}+${pendingQ.length}/${effectiveCap}) — อัปเลเวลสำนักเพื่อรับศิษย์เพิ่ม`
          : `🏠 ศิษย์เต็มจำนวนสูงสุดของสำนักแล้ว (${effectiveCap} คน) — อัปเลเวลสำนักเพื่อรับศิษย์เพิ่ม`
      );
      return null;
    }

    const board = this.sect.ensureRecruitBoard();
    const cand = board.pool.find((c) => c.id === candidateId);
    if (!cand || cand.hired) return null;

    const costInfo = this.getRecruitHireCost(cand);
    if (costInfo.type === 'queue') {
      this.sect.q = 0;
      this.sect.st.freeRecruitUsed = true;
      board.freePicks = 0;
    } else if (costInfo.type === 'freeGrade') {
      // First-tier (สามัญ) disciples are always free without consuming coins or freePicks
    } else if (costInfo.type === 'freePick') {
      board.freePicks = Math.max(0, (board.freePicks || 0) - 1);
    } else {
      if (this.gems < costInfo.cost) {
        this.toast(`🪙 เหรียญไม่พอรับศิษย์เพิ่ม (ต้องการ ${costInfo.cost} 🪙)`);
        return null;
      }
      this.gems -= costInfo.cost;
    }

    cand.hired = true;
    cand.locked = false;
    const grade = Math.max(0, Math.min(3, cand.d.r ?? 0)) as DiscipleGrade;
    const disciple: DiscipleData = {
      ...cand.d,
      s: cand.d.s.slice(),
      eq: {},
      look: cand.d.look ? { ...cand.d.look } : undefined,
    };

    const isFirstArrival = activeCount === 0 && pendingQ.length === 0;
    const lastRem = pendingQ.length ? pendingQ[pendingQ.length - 1].remSec : 0;
    const waitSec = isFirstArrival ? 6 : pendingQ.length ? Math.max(30, lastRem + 6) : 30;
    pendingQ.push({ remSec: waitSec, disciple });

    const gMeta = DISCIPLE_GRADE_META[grade] ?? DISCIPLE_GRADE_META[0];
    this.audio.sfx(grade >= 2 ? 'lvl' : 'ui');
    this.toast(
      pendingQ.length > 1
        ? `✅ เลือกรับ ${gMeta.icon} ${disciple.name} · รอคิวออกประตูมิติ (~${Math.ceil(pendingQ[0].remSec)} วิ)`
        : `✅ เลือกรับ ${gMeta.icon} [${gMeta.name}] ${disciple.name} — กำลังเดินทางมาถึงใน ~${waitSec} วินาที`
    );
    this.saveGame();
    this.emitHud();
    return { queued: true, pendingCount: pendingQ.length, waitSec, disciple, grade };
  }

  public recruitDisciple(mode: 'queue' | 'coin' | 'ess' = 'queue') {
    if (mode === 'queue') {
      return this.recruitDirectDisciple(this.sect.q > 0 && !this.sect.st.freeRecruitUsed ? 'free' : 'coin');
    }
    return this.recruitDirectDisciple(mode);
  }

  public recruitDirectDisciple(mode: 'free' | 'coin' | 'ess' = 'coin'): {
    queued: true;
    pendingCount: number;
    waitSec: number;
    disciple: DiscipleData;
    grade: DiscipleGrade;
    hitPity: 'immortal' | 'rare' | null;
  } | null {
    const activeCount = this.sect.el_().length;
    const pendingQ = this.sect.getPendingRecruits();
    const effectiveCap = Math.min(this.world.eliteCap, this.world.totalPopCap);
    if (activeCount + pendingQ.length >= effectiveCap) {
      this.toast(
        pendingQ.length > 0
          ? `⏳ ศิษย์ที่รับกำลังเดินทางมาครบจำนวนสูงสุดแล้ว (${activeCount}+${pendingQ.length}/${effectiveCap}) — อัปเลเวลสำนักเพื่อรับศิษย์เพิ่ม`
          : `🏠 ศิษย์เต็มจำนวนสูงสุดของสำนักแล้ว (${effectiveCap} คน) — อัปเลเวลสำนักเพื่อรับศิษย์เพิ่ม`
      );
      return null;
    }

    const hasFreeStarter = this.sect.q > 0 && !this.sect.st.freeRecruitUsed;
    const actualMode: 'free' | 'coin' | 'ess' = hasFreeStarter
      ? 'free'
      : mode === 'ess'
      ? 'ess'
      : 'coin';

    if (actualMode === 'coin' && this.gems < RECRUIT_COIN_COST) {
      this.toast(`🪙 เหรียญไม่พอสุ่มศิษย์ (ต้องการ ${RECRUIT_COIN_COST} 🪙)`);
      return null;
    }
    if (actualMode === 'ess') {
      if (this.gems < RECRUIT_ESS_COST.gems || this.sect.st.es < RECRUIT_ESS_COST.es) {
        const lack: string[] = [];
        if (this.gems < RECRUIT_ESS_COST.gems) lack.push(`${Math.ceil(RECRUIT_ESS_COST.gems - this.gems)}🪙`);
        if (this.sect.st.es < RECRUIT_ESS_COST.es) lack.push(`${Math.ceil(RECRUIT_ESS_COST.es - this.sect.st.es)}🔮`);
        this.toast(`ทรัพยากรไม่พอสุ่มแก่นอสูร (ขาด ${lack.join(' · ')})`);
        return null;
      }
    }

    if (actualMode === 'free') {
      this.sect.q = 0;
      this.sect.st.freeRecruitUsed = true;
    } else if (actualMode === 'ess') {
      this.gems -= RECRUIT_ESS_COST.gems;
      this.sect.st.es -= RECRUIT_ESS_COST.es;
    } else {
      this.gems -= RECRUIT_COIN_COST;
    }

    const usedNames = new Set<string>();
    for (const p of pendingQ) {
      if (p.disciple?.name) usedNames.add(p.disciple.name);
    }
    const { disciple, grade, hitPity } = this.sect.rollRecruitGacha(actualMode, 0, usedNames);
    const gMeta = DISCIPLE_GRADE_META[grade] ?? DISCIPLE_GRADE_META[0];

    const isFirstArrival = activeCount === 0 && pendingQ.length === 0;
    const lastRem = pendingQ.length ? pendingQ[pendingQ.length - 1].remSec : 0;
    const waitSec = isFirstArrival ? 6 : pendingQ.length ? Math.max(30, lastRem + 6) : 30;
    pendingQ.push({ remSec: waitSec, disciple });
    this.audio.sfx(grade >= 2 ? 'lvl' : 'ui');
    const pityTag = hitPity === 'immortal' ? ' (การันตีเซียน!)' : hitPity === 'rare' ? ' (การันตีล้ำค่า+!)' : '';
    const rollHeader =
      actualMode === 'free'
        ? `🎁 รับศิษย์คนแรกฟรี! ได้ ${gMeta.icon} [${gMeta.name}] ${disciple.name}`
        : `🎲 สุ่มได้ ${gMeta.icon} ศิษย์ระดับ${gMeta.name} "${disciple.name}"${pityTag}`;
    this.toast(
      pendingQ.length > 1
        ? `${rollHeader} · รอคิวออกประตูมิติ (~${Math.ceil(pendingQ[0].remSec)} วิ)`
        : `${rollHeader} — กำลังเดินทางมาถึงใน ~${waitSec} วินาที`
    );
    this.emitHud();
    return { queued: true, pendingCount: pendingQ.length, waitSec, disciple, grade, hitPity };
  }

  public pillDisciple(vsIdx: number): void {
    const v = this.world.vs[vsIdx];
    if (!v) return;
    this.sect.pill(v);
    this.sect.mNext('raise');
    this.emitHud();
  }

  public dismissDisciple(vsIdx: number): boolean {
    const v = this.world.vs[vsIdx];
    if (!v || v.wk) return false;
    const ok = this.sect.dismissDisciple(v);
    if (!ok) return false;
    if (this.followedActor && this.followedActor.kind !== 'master') {
      if (this.followedActor.vsIdx === vsIdx) {
        this.followedActor = null;
      } else if (this.followedActor.vsIdx > vsIdx) {
        this.followedActor = { ...this.followedActor, vsIdx: this.followedActor.vsIdx - 1 };
      }
    }
    this.audio.sfx('ui');
    this.saveGame();
    this.emitHud();
    return true;
  }

  public pillAllDisciples(): number {
    const candidates = this.sect
      .el_()
      .filter((v) => v.sx && v.sx.t < 4 && v.sx.lv >= (CP[v.sx.t] ?? 1e9))
      .sort((a, b) => this.sect.pc(a.sx!) - this.sect.pc(b.sx!));
    let count = 0;
    for (const v of candidates) {
      const d = v.sx;
      if (!d || d.t >= 4 || d.lv < (CP[d.t] ?? 1e9)) continue;
      const cost = this.sect.pc(d);
      if (this.gems < cost) continue;
      this.sect.pill(v);
      count++;
    }
    if (count > 0) {
      this.sect.mNext('raise');
      this.audio.sfx('breakthrough');
      this.toast(`💊 ทะลวงขั้นสำเร็จ ${count} คน!`);
      this.emitHud();
      this.saveGame(false);
    } else {
      this.toast('ยังไม่มีศิษย์ที่พร้อมทะลวงขั้น (หรือเหรียญไม่พอ)');
    }
    return count;
  }

  public ascendDisciple(vsIdx?: number): boolean {
    const v = vsIdx != null ? this.world.vs[vsIdx] : undefined;
    const ok = this.sect.asc(false, v) > 0;
    this.emitHud();
    return ok;
  }

  public changeDiscipleLineage(vsIdx: number, newLn: number): boolean {
    const v = this.world.vs[vsIdx];
    if (!v) return false;
    const ok = this.sect.changeDiscipleLineage(v, newLn);
    if (ok) {
      this.emitHud();
      this.saveGame(false);
    }
    return ok;
  }

  public craftLineageScroll(): boolean {
    const ok = this.sect.craftLineageScroll();
    if (ok) {
      this.emitHud();
      this.saveGame(false);
    }
    return ok;
  }

  public focusTowerIsland(): void {
    const tp = this.sect.towerPagoda?.position;
    if (!tp) return;
    const prevV = this.sect.v;
    this.resetManualControlState();
    this.followedActor = null;
    this.sect.v = 2;
    if (prevV !== 2) this.clearZoneOverlays();
    this.sect.onViewChanged(2);
    this.panXT = tp[0];
    this.panZT = tp[2];
    this.setZoom(this.getIdealIslandZoom(2));
    this.clampPan();
    this.world.setSectVisible(true);
    this.audio.sfx('ui');
    this.emitHud();
  }

  public focusAbyssIsland(): void {
    const prevV = this.sect.v;
    if (!this.world.manualControl.active) {
      this.followedActor = null;
    }
    this.sect.v = 3;
    if (prevV !== 3) this.clearZoneOverlays();
    this.sect.onViewChanged(3);
    this.panXT = ABYSS_ISLE_POS[0];
    this.panZT = ABYSS_ISLE_POS[2];
    this.setZoom(this.getIdealIslandZoom(3));
    this.clampPan();
    this.world.setSectVisible(false);
    this.audio.sfx('ui');
    this.emitHud();
  }

  public deployAbyssDisciple(vsIdx: number): { ok: boolean; msg?: string } {
    const res = this.abyss.deployDisciple(vsIdx);
    this.emitHud();
    return res;
  }

  public recallAbyssDisciple(vsIdx: number): boolean {
    const ok = this.abyss.recallDisciple(vsIdx);
    if (ok) this.emitHud();
    return ok;
  }

  public deployBestAbyss(): number {
    return this.abyss.deployBest();
  }

  public recallAllAbyss(): void {
    this.abyss.recallAll();
  }

  public setAbyssDepth(depth: number): void {
    this.abyss.setDepth(depth);
  }

  public toggleAbyssAutoDepth(): void {
    this.abyss.toggleAutoDepth();
  }

  public toggleAbyssAutoPlay(): void {
    this.abyss.toggleAutoPlay();
  }

  public toggleAbyssAutoRelic(): void {
    this.abyss.toggleAutoRelic();
  }

  public quickStartAbyssAuto(): void {
    this.abyss.quickStartAuto();
  }

  public interactAbyssObelisk(id: number): boolean {
    return this.abyss.interactObelisk(id);
  }

  public summonAbyssBoss(): boolean {
    return this.abyss.summonBoss();
  }

  public upgradeAbyssRelic(id: AbyssRelicId): { ok: boolean; msg: string } {
    const res = this.abyss.upgradeRelic(id);
    this.toast(res.msg);
    this.emitHud();
    return res;
  }

  public exchangeAbyssReward(id: AbyssExchangeId): { ok: boolean; msg: string } {
    const res = this.abyss.exchange(id);
    this.toast(res.msg);
    this.emitHud();
    return res;
  }

  public focusLineageCeremony(): void {
    const active = this.sect.getActiveCeremonyState();
    const spots = active ? active : { center: this.sect.getHallFrontSpots().center };
    const prevV = this.sect.v;
    this.resetManualControlState();
    this.followedActor = null;
    this.sect.v = 0;
    if (prevV !== 0) this.clearZoneOverlays();
    this.sect.onViewChanged(0);
    this.panXT = spots.center.x;
    this.panZT = spots.center.z;
    const count = active?.count ?? 1;
    this.uzT = count >= 9 ? 0.72 : count >= 2 ? 0.62 : 0.54;
    this.clampPan();
    this.world.setSectVisible(true);
    this.audio.sfx('ui');
    this.emitHud();
  }

  public recallTowerDisciples(): void {
    this.sect.recallTowerDisciples('home');
    this.emitHud();
    this.saveGame(false);
  }

  public setTowerAutoClimb(on: boolean): void {
    this.sect.setTowerAutoClimb(on);
    this.emitHud();
    this.saveGame(false);
  }

  private getActorWorldPos(actor: SelectedActor): THREE.Vector3 | null {
    if (actor.kind === 'master') {
      return this.sect.MA.grp.position;
    }
    const v = this.world.vs[actor.vsIdx];
    if (!v) return null;
    if (v.hold && v.av2) {
      if (v.av2.lod?.visible) return v.av2.lod.position;
      return v.av2.grp.position;
    }
    return v.m.position;
  }

  private towerChebyshevDist(x: number, z: number, tp: readonly number[]): number {
    return Math.max(Math.abs(x - tp[0]), Math.abs(z - tp[2]));
  }

  private getActorStableGroundY(pos: THREE.Vector3): number {
    if (Math.hypot(pos.x - ABYSS_ISLE_POS[0], pos.z - ABYSS_ISLE_POS[2]) <= ABYSS_PLAYABLE_RADIUS + 2.4) {
      return ABYSS_ISLE_SURFACE_Y;
    }
    if (this.sect.v !== 1 && this.sect.v !== 3 && this.sect.towerPagoda) {
      const tp = this.sect.towerPagoda.position;
      const dArena = this.towerChebyshevDist(pos.x, pos.z, tp);
      const surfY = this.sect.towerPagoda.getSurfaceY();
      if (dArena <= 5.4) return surfY;
      if (dArena <= 7.8) {
        const t = Math.max(0, Math.min(1, 1 - (dArena - 5.4) / 2.4));
        return t * surfY;
      }
    }
    if (pos.z > -9.5) return 0;
    let nearIslY = 0.4;
    let nearIslD = 14;
    for (const z of this.sect.IS) {
      const d = Math.hypot(pos.x - z.p[0], pos.z - z.p[2]);
      if (d < nearIslD) {
        nearIslD = d;
        nearIslY = z.p[1];
      }
    }
    const islBlend = Math.max(0, Math.min(1, (-9.5 - pos.z) / 6));
    return islBlend * nearIslY;
  }

  public followActor(actor: SelectedActor | null): void {
    this.followedActor = actor;
    if (actor) {
      const prevV = this.sect.v;
      const prevVi = this.sect.vi;
      let actorV: (typeof this.world.vs)[number] | null = null;
      if (actor.kind === 'disciple') {
        actorV = this.world.vs[actor.vsIdx] ?? null;
        if (actorV && !actorV.wk) {
          this.sect.ensureDiscipleInitialized(actorV, actor.vsIdx);
          if (actorV.sx?.st === 'raid' && actorV.sx.isl >= 0) {
            this.sect.vi = actorV.sx.isl;
          }
        }
      }
      const pos = this.getActorWorldPos(actor);
      if (pos) {
        let nextV: 0 | 1 | 2 | 3 = 0;
        const tp = this.sect.towerPagoda?.position;
        if (actor.kind !== 'master') {
          if (actorV?.sx?.st === 'abyss' && actorV.hold) {
            nextV = 3;
          } else if (actorV?.towerJumpRet || actorV?.towerJumpIn) {
            const dArena = tp ? this.towerChebyshevDist(pos.x, pos.z, tp) : 99;
            nextV = dArena <= 5.8 ? 2 : 0;
          } else if (actorV?.sx?.st === 'tower' && actorV.hold && !actorV.towerOnSect) {
            nextV = 2;
          } else if (actorV?.sx?.st === 'tower' && actorV.towerOnSect) {
            const dArena = tp ? this.towerChebyshevDist(pos.x, pos.z, tp) : 99;
            nextV = dArena <= 5.8 ? 2 : 0;
          } else {
            nextV = pos.z <= -13 ? 1 : 0;
          }
        }
        this.sect.v = nextV;
        if ((prevV === 1) !== (nextV === 1) || (prevV === 3) !== (nextV === 3) || (nextV === 1 && prevVi !== this.sect.vi)) {
          this.clearZoneOverlays();
        }
        this.sect.onViewChanged(nextV);
        this.world.setSectVisible(nextV !== 1 && nextV !== 3);
        this.panXT = pos.x;
        this.panZT = pos.z;
        this.setZoom(SkySectEngine.MIN_ZOOM);
        this.clampPan();
        const fv = actor.kind !== 'master' ? this.world.vs[actor.vsIdx] : null;
        const label =
          actor.kind === 'master'
            ? 'ท่านอาจารย์'
            : actor.kind === 'villager'
            ? fv?.name || 'ชาวบ้าน'
            : fv?.sx?.name || `#${fv ? this.sect.eid(fv) : ''}`;
        this.pop(pos.x, pos.z, `👁️ ติดตาม ${label}`);
      }
      this.selectedBuilding = null;
    }
    this.emitHud();
  }

  public stopFollowing(): void {
    this.resetManualControlState(true);
    if (!this.followedActor) return;
    this.followedActor = null;
    this.emitHud();
  }

  public openFollowedActorInfo(): void {
    if (!this.followedActor) return;
    this.audio.sfx('ui');
    this.cb.onSelectActor(this.followedActor);
  }

  public viewDiscipleInScene(vsIdx: number): void {
    const v = this.world.vs[vsIdx];
    if (!v) return;
    this.followActor({ kind: v.wk === 1 ? 'villager' : 'disciple', vsIdx });
  }

  public followVillager(vsIdx: number): void {
    const v = this.world.vs[vsIdx];
    if (!v || v.wk !== 1) return;
    this.audio.sfx('ui');
    this.followActor({ kind: 'villager', vsIdx });
  }

  public toggleFollowDisciple(vsIdx: number): void {
    const v = this.world.vs[vsIdx];
    if (!v || v.wk) return;
    this.audio.sfx('ui');
    this.followActor({ kind: 'disciple', vsIdx });
  }

  private resetManualControlState(restoreCamera = true): void {
    const mc = this.world.manualControl;
    const prevIdx = mc.vsIdx;
    mc.active = false;
    mc.vsIdx = null;
    mc.moveX = 0;
    mc.moveZ = 0;
    mc.joyX = 0;
    mc.joyY = 0;
    mc.dashT = 0;
    mc.dashVx = 0;
    mc.dashVz = 0;
    mc.jumpT = 0;
    mc.jumpDur = MANUAL_JUMP_DURATION;
    mc.jumpH = MANUAL_JUMP_HEIGHT;
    mc.jumpY = 0;
    mc.jumpVy = 0;
    mc.jumpCount = 0;
    mc.maxJumps = 2;
    mc.jumpPhaseT = 0;
    mc.worldY = 0;
    mc.lastSafeX = 0;
    mc.lastSafeY = 0;
    mc.lastSafeZ = 0;
    mc.lastSafeSt = 'home';
    mc.lastSafeIsl = -1;
    mc.glideHeld = false;
    mc.gliding = false;
    mc.glideBlend = 0;
    mc.glideBank = 0;
    mc.glideAirSpeed = 0;
    mc.glideOpenT = 0;
    mc.glideFxCd = 0;
    mc.reqAtkT = 0;
    mc.reqSkillT = 0;
    mc.reqGuardT = 0;
    mc.sectSwingT = 0;
    mc.turnLagT = 0;
    mc.combatPhase = 'idle';
    mc.lateRecoveryCancel = false;
    mc.hitstopT = 0;
    mc.hitstopMaxT = 0;
    clearManualBuffer(mc);
    mc.workActive = false;
    mc.aimYaw = null;
    mc.crossLeap = null;
    mc.warpCast = null;
    if (prevIdx != null) {
      this.sect.cancelManualWarp(prevIdx, true);
      this.sect.releaseDiscipleFromManualControl(prevIdx);
      this.abyss?.resetMemberCombatState(prevIdx);
    }
    if (restoreCamera && this.preManualCam) {
      this.elT = this.preManualCam.elT;
      this.setZoom(this.preManualCam.uzT);
      this.preManualCam = null;
    }
  }

  public enterManualControl(vsIdx?: number): boolean {
    if (!this.run) return false;
    const candidates: number[] = [];
    for (let i = 0; i < this.world.vs.length; i++) {
      const v = this.world.vs[i];
      if (!v.wk && v.sx) candidates.push(i);
    }
    if (candidates.length === 0) {
      this.toast('ยังไม่มีศิษย์ให้ควบคุม — รับศิษย์ก่อน!');
      return false;
    }

    let chosenIdx = -1;
    if (vsIdx != null && candidates.includes(vsIdx)) {
      chosenIdx = vsIdx;
    } else if (this.followedActor?.kind === 'disciple' && candidates.includes(this.followedActor.vsIdx)) {
      chosenIdx = this.followedActor.vsIdx;
    } else {
      chosenIdx =
        candidates.find((idx) => {
          const d = this.world.vs[idx]?.sx;
          return d && !d.ko && (d.st === 'raid' || d.st === 'tower' || d.st === 'abyss');
        }) ??
        candidates.find((idx) => !this.world.vs[idx]?.sx?.ko) ??
        candidates[0];
    }

    const v = this.world.vs[chosenIdx];
    if (!v || !v.sx) return false;

    const mc = this.world.manualControl;
    const prevIdx = mc.active ? mc.vsIdx : null;
    if (!mc.active && !this.preManualCam) {
      this.preManualCam = { uzT: this.uzT, elT: this.elT };
    }
    if (prevIdx != null && prevIdx !== chosenIdx) {
      this.sect.cancelManualWarp(prevIdx, true);
      this.sect.releaseDiscipleFromManualControl(prevIdx);
      this.abyss?.resetMemberCombatState(prevIdx);
    }

    mc.active = true;
    mc.vsIdx = chosenIdx;
    mc.moveX = 0;
    mc.moveZ = 0;
    mc.joyX = 0;
    mc.joyY = 0;
    mc.dashT = 0;
    mc.dashVx = 0;
    mc.dashVz = 0;
    mc.jumpT = 0;
    mc.jumpDur = MANUAL_JUMP_DURATION;
    mc.jumpH = MANUAL_JUMP_HEIGHT;
    mc.jumpY = 0;
    mc.jumpVy = 0;
    mc.jumpCount = 0;
    mc.maxJumps = 2;
    mc.jumpPhaseT = 0;
    const initPos = this.getActorWorldPos({ kind: 'disciple', vsIdx: chosenIdx });
    const initGroundY = initPos ? this.getActorStableGroundY(initPos) : 0;
    mc.worldY = initGroundY;
    mc.lastSafeX = initPos ? initPos.x : v.m.position.x;
    mc.lastSafeY = initGroundY;
    mc.lastSafeZ = initPos ? initPos.z : v.m.position.z;
    mc.lastSafeSt =
      v.sx.st === 'abyss'
        ? 'abyss'
        : v.sx.st === 'raid'
        ? 'raid'
        : v.sx.st === 'tower' && !v.towerOnSect
        ? 'tower'
        : 'home';
    mc.lastSafeIsl = v.sx.isl ?? -1;
    mc.glideHeld = false;
    mc.gliding = false;
    mc.glideBlend = 0;
    mc.glideBank = 0;
    mc.glideAirSpeed = 0;
    mc.glideOpenT = 0;
    mc.glideFxCd = 0;
    mc.reqAtkT = 0;
    mc.reqSkillT = 0;
    mc.reqGuardT = 0;
    mc.sectSwingT = 0;
    mc.turnLagT = 0;
    mc.combatPhase = 'idle';
    mc.lateRecoveryCancel = false;
    mc.hitstopT = 0;
    mc.hitstopMaxT = 0;
    clearManualBuffer(mc);
    mc.workActive = false;
    mc.aimYaw = null;
    mc.crossLeap = null;
    mc.warpCast = null;

    this.sect.clearDiscipleForManualControl(chosenIdx);
    this.abyss?.resetMemberCombatState(chosenIdx);

    if (this.pz) this.pz = false;
    this.audio.sfx('ui');
    this.followActor({ kind: 'disciple', vsIdx: chosenIdx });
    this.elT = SkySectEngine.ROV_MANUAL_ELEVATION;
    this.setZoom(SkySectEngine.ROV_MANUAL_ZOOM);
    this.toast(`🎮 ควบคุม ${v.sx.name || 'ศิษย์'} เองแล้ว!`);
    this.emitHud();
    return true;
  }

  public exitManualControl(): void {
    if (!this.world.manualControl.active) return;
    this.resetManualControlState(true);
    this.audio.sfx('ui');
    this.emitHud();
  }

  public cycleManualDisciple(dir: 1 | -1 = 1): void {
    const candidates: number[] = [];
    for (let i = 0; i < this.world.vs.length; i++) {
      const v = this.world.vs[i];
      if (!v.wk && v.sx) candidates.push(i);
    }
    if (candidates.length <= 1) return;
    const cur = this.world.manualControl.vsIdx ?? -1;
    const pos = candidates.indexOf(cur);
    const nextPos = pos >= 0 ? (pos + dir + candidates.length) % candidates.length : 0;
    this.enterManualControl(candidates[nextPos]);
  }

  public setManualJoystick(joyX: number, joyY: number): void {
    const mc = this.world.manualControl;
    if (!mc.active) return;
    const proj = projectIsometricJoystick(joyX, joyY, this.az);
    mc.joyX = proj.joyX;
    mc.joyY = proj.joyY;
    mc.moveX = proj.moveX;
    mc.moveZ = proj.moveZ;
  }

  public triggerManualAttack(): void {
    const mc = this.world.manualControl;
    if (!mc.active || mc.vsIdx == null || mc.crossLeap || mc.warpCast) return;
    const v = this.world.vs[mc.vsIdx];
    if (!v || !v.sx) return;
    if (v.sx.ko) {
      this.toast('🤕 ศิษย์กำลังบาดเจ็บ รอฟื้นตัวสักครู่');
      return;
    }
    if (this.sect.isDiscipleRitualLocked(v)) {
      this.toast('☯️ กำลังเข้าพิธีเปลี่ยนสาย รอให้พิธีเสร็จก่อน');
      return;
    }
    if (mc.combatPhase === 'idle' && mc.jumpY <= 0.06 && mc.jumpT <= 0.06 && !mc.workActive && !v.carry) {
      const st = this.resolveManualRangeStatus();
      if (st?.edgeJump && !st.edgeJump.crossing && st.locKind === 'sect') {
        this.triggerManualEdgeCross();
        return;
      }
      if (st?.locKind === 'abyss' && st.workAction && !st.inRange) {
        if (this.abyss.triggerNearestInteract(mc.vsIdx)) {
          this._frameManualRangeValid = false;
          this.emitHud();
          return;
        }
      }
    }
    queueManualBuffer(mc, 'attack');
  }

  public triggerManualSkill(idx: number): void {
    const mc = this.world.manualControl;
    if (!mc.active || mc.vsIdx == null || mc.crossLeap || mc.warpCast) return;
    const v = this.world.vs[mc.vsIdx];
    const d = v?.sx;
    if (!v || !d || v.carry) return;
    if (d.ko) {
      this.toast('🤕 ศิษย์กำลังบาดเจ็บ รอฟื้นตัวสักครู่');
      return;
    }
    if (this.sect.isDiscipleRitualLocked(v)) return;
    if (mc.workActive) {
      mc.workActive = false;
      mc.sectSwingT = 0;
      if (v.av2) {
        v.av2.sectWorkActive = false;
        v.av2.sectWorkKind = null;
        v.av2.sectWorkTool = '';
      }
    }
    if (!hasLineage(d.ln)) {
      this.toast('✨ ศิษย์คนนี้ยังไม่ปลุกสายพลัง');
      return;
    }
    const slotIdx = Math.max(0, Math.min(2, idx));
    const sk = getLineageSkills(d.ln).slice(1)[slotIdx];
    if (!sk) return;
    if (d.lv < sk.unlockLv) {
      this.toast(`🔒 ${sk.name} ปลดล็อกที่ Lv.${sk.unlockLv}`);
      return;
    }
    if ((v.skCds?.[slotIdx] || 0) > 0.05) return;
    queueManualBuffer(mc, 'skill', slotIdx);
  }

  private executeManualDash(): void {
    const mc = this.world.manualControl;
    if (!mc.active || mc.vsIdx == null || mc.crossLeap || mc.warpCast) return;
    if (mc.dashCd > 0 || mc.dashT > 0) return;
    const v = this.world.vs[mc.vsIdx];
    if (!v || !v.sx || v.carry || v.sx.ko) return;
    if (this.sect.isDiscipleRitualLocked(v)) return;
    if (mc.workActive) {
      mc.workActive = false;
      mc.sectSwingT = 0;
      if (v.av2) {
        v.av2.sectWorkActive = false;
        v.av2.sectWorkKind = null;
        v.av2.sectWorkTool = '';
      }
    }

    if (mc.lateRecoveryCancel || mc.combatPhase !== 'idle') {
      mc.combatPhase = 'idle';
      mc.lateRecoveryCancel = false;
      if (v.av2) {
        v.av2.swt = 0;
        v.av2.cd = 0;
        v.av2.phaseSpec = null;
        v.av2.lungeDone = false;
        v.av2.pendingSkill = null;
        v.av2.chargeSeq = null;
        v.av2.pendingCharge = false;
      }
      const towerPv = this.sect.towerArenaParties.find((x) => x.vsIdx === mc.vsIdx);
      if (towerPv) {
        towerPv.swt = 0;
        towerPv.cd = 0;
        towerPv.phaseSpec = null;
        towerPv.lungeDone = false;
        towerPv.pendingSkill = null;
        towerPv.chargeSeq = null;
        towerPv.pendingCharge = false;
      }
      const abMem = this.abyss?.getSquadMember(mc.vsIdx);
      if (abMem) {
        abMem.swt = 0;
        abMem.cd = 0;
        abMem.phaseSpec = null;
        abMem.lungeDone = false;
        abMem.pendingSkill = null;
        abMem.pendingSkillIdx = -1;
        abMem.pendingSkillSlot = null;
        abMem.chargeSeq = null;
        abMem.pendingCharge = false;
        abMem.isSkill = false;
        abMem.swingT = 0;
      }
      this.abyss?.cancelManualAttack?.(mc.vsIdx);
    }
    if (mc.bufferedAction === 'dash') {
      clearManualBuffer(mc);
    }

    let ux = mc.moveX;
    let uz = mc.moveZ;
    const mLen = Math.hypot(ux, uz);
    if (mLen > 0.1) {
      ux /= mLen;
      uz /= mLen;
    } else {
      let yaw = v.av2?.grp.visible ? v.av2.grp.rotation.y : v.m.rotation.y;
      if (v.sx.st === 'tower' && !v.towerOnSect) {
        const pv = this.sect.towerArenaParties.find((x) => x.vsIdx === mc.vsIdx);
        if (pv) yaw = pv.yaw;
      }
      ux = Math.sin(yaw);
      uz = Math.cos(yaw);
    }
    const spd = getManualDashSpeed(v.sx);
    mc.dashDur = MANUAL_DASH_DURATION;
    mc.dashT = MANUAL_DASH_DURATION;
    mc.dashCdMax = 1.8;
    mc.dashCd = 1.8;
    mc.dashVx = ux * spd;
    mc.dashVz = uz * spd;
    mc.turnLagT = 0;
    const pos = this.getActorWorldPos({ kind: 'disciple', vsIdx: mc.vsIdx });
    if (pos) {
      this.playSpatialSfx('jump', pos.x, pos.z, { vol: 0.58, pitch: 1.18 });
      this.fx.jumpSideWind(pos.x, pos.y + 0.08, pos.z, ux, uz, 0x9ef6ff, 0.56);
    }
  }

  public triggerManualDash(): void {
    const mc = this.world.manualControl;
    if (!mc.active || mc.vsIdx == null || mc.crossLeap || mc.warpCast) return;
    if (mc.dashCd > 0 || mc.dashT > 0) return;
    const v = this.world.vs[mc.vsIdx];
    if (!v || !v.sx || v.carry) return;
    if (v.sx.ko) {
      this.toast('🤕 ศิษย์กำลังบาดเจ็บ รอฟื้นตัวสักครู่');
      return;
    }
    if (this.sect.isDiscipleRitualLocked(v)) return;
    if (mc.workActive) {
      mc.workActive = false;
      mc.sectSwingT = 0;
      if (v.av2) {
        v.av2.sectWorkActive = false;
        v.av2.sectWorkKind = null;
        v.av2.sectWorkTool = '';
      }
    }
    if (mc.combatPhase !== 'idle' && !mc.lateRecoveryCancel) {
      queueManualBuffer(mc, 'dash');
      return;
    }
    this.executeManualDash();
  }

  public triggerManualEdgeCross(): void {
    const mc = this.world.manualControl;
    if (!mc.active || mc.vsIdx == null || mc.crossLeap || mc.warpCast || mc.workActive) return;
    const v = this.world.vs[mc.vsIdx];
    if (this.sect.isDiscipleRitualLocked(v)) {
      this.toast('☯️ กำลังเข้าพิธีเปลี่ยนสาย รอให้พิธีเสร็จก่อน');
      return;
    }
    if (v?.carry) {
      this.toast('🏭 นำทรัพยากรไปส่งที่หอคลังแปรรูปก่อน!');
      return;
    }
    if (v?.sx?.st === 'abyss') {
      if (this.abyss.triggerNearestInteract(mc.vsIdx)) {
        this._frameManualRangeValid = false;
        this.emitHud();
      }
      return;
    }
    const res = this.sect.startManualEdgeCross(mc.vsIdx);
    if (res.msg) this.toast(res.msg);
    if (res.ok) {
      this._frameManualRangeValid = false;
      this.emitHud();
    }
  }

  public triggerManualJump(): void {
    const mc = this.world.manualControl;
    if (!mc.active || mc.vsIdx == null || mc.crossLeap || mc.warpCast) return;
    const v = this.world.vs[mc.vsIdx];
    if (!v || !v.sx || v.carry) return;
    if (v.sx.ko) {
      this.toast('🤕 ศิษย์กำลังบาดเจ็บ รอฟื้นตัวสักครู่');
      return;
    }
    if (this.sect.isDiscipleRitualLocked(v)) return;
    if (mc.workActive) {
      mc.workActive = false;
      mc.sectSwingT = 0;
      if (v.av2) {
        v.av2.sectWorkActive = false;
        v.av2.sectWorkKind = null;
        v.av2.sectWorkTool = '';
      }
    }
    const isAirborne = mc.jumpY > 0.02 || mc.jumpT > 0;
    if (!isAirborne) {
      const pos = this.getActorWorldPos({ kind: 'disciple', vsIdx: mc.vsIdx });
      const gy = pos ? this.getActorStableGroundY(pos) : mc.worldY;
      mc.jumpCount = 1;
      mc.jumpVy = MANUAL_JUMP_VEL_1;
      mc.worldY = gy + 0.02;
      mc.jumpY = 0.02;
      mc.lastSafeX = pos ? pos.x : v.m.position.x;
      mc.lastSafeY = gy;
      mc.lastSafeZ = pos ? pos.z : v.m.position.z;
      mc.lastSafeSt =
        v.sx.st === 'abyss'
          ? 'abyss'
          : v.sx.st === 'raid'
          ? 'raid'
          : v.sx.st === 'tower' && !v.towerOnSect
          ? 'tower'
          : 'home';
      mc.lastSafeIsl = v.sx.isl ?? -1;
      mc.jumpPhaseT = 0;
      mc.gliding = false;
      mc.glideBlend = 0;
      mc.glideBank = 0;
      mc.glideOpenT = 0;
      mc.jumpDur = MANUAL_JUMP_DURATION;
      mc.jumpH = MANUAL_JUMP_HEIGHT;
      mc.jumpT = MANUAL_JUMP_DURATION;
      if (pos) {
        this.playSpatialSfx('jump', pos.x, pos.z, { vol: 0.62, pitch: 1.06 });
        this.fx.jumpWind(pos.x, gy + 0.04, pos.z, 0xe4f7ff, 0.54, 'takeoff');
      }
      return;
    }
    if (mc.jumpCount < mc.maxJumps) {
      mc.jumpCount = 2;
      mc.jumpVy = Math.max(mc.jumpVy * 0.2, MANUAL_JUMP_VEL_2);
      mc.jumpPhaseT = 0;
      mc.gliding = false;
      mc.glideBlend = 0;
      mc.glideBank = 0;
      mc.glideOpenT = 0;
      mc.jumpT = Math.max(mc.jumpT, 0.72);
      const pos = this.getActorWorldPos({ kind: 'disciple', vsIdx: mc.vsIdx });
      if (pos) {
        const auraCol = v.av2?.wFxColor ?? 0x9eeeff;
        this.playSpatialSfx('jump', pos.x, pos.z, { vol: 0.68, pitch: 1.28 });
        this.fx.jumpWind(pos.x, mc.worldY + 0.02, pos.z, auraCol, 0.64, 'takeoff');
        this.fx.burst(pos.x, mc.worldY + 0.06, pos.z, auraCol, 8, 1.25, 0.048);
        if (Math.hypot(v.vx || 0, v.vz || 0) > 0.1) {
          this.fx.jumpSideWind(pos.x, mc.worldY + 0.1, pos.z, v.vx || 0, v.vz || 0, auraCol, 0.64);
        }
      }
    }
  }

  public setManualGlideHeld(held: boolean): void {
    const mc = this.world.manualControl;
    if (mc.warpCast && held) return;
    mc.glideHeld = held;
    if (!held && !mc.crossLeap) {
      mc.gliding = false;
    }
  }

  public triggerManualGuard(): void {
    const mc = this.world.manualControl;
    if (!mc.active || mc.vsIdx == null || mc.crossLeap || mc.warpCast) return;
    const v = this.world.vs[mc.vsIdx];
    if (!v || !v.sx || v.carry) return;
    if (v.sx.ko) {
      this.toast('🤕 ศิษย์กำลังบาดเจ็บ รอฟื้นตัวสักครู่');
      return;
    }
    if (this.sect.isDiscipleRitualLocked(v)) return;
    if (mc.workActive) {
      mc.workActive = false;
      mc.sectSwingT = 0;
      if (v.av2) {
        v.av2.sectWorkActive = false;
        v.av2.sectWorkKind = null;
        v.av2.sectWorkTool = '';
      }
    }
    if ((v.guardCd || 0) > 0.05 || (v.guardT || 0) > 0) return;
    queueManualBuffer(mc, 'guard');
  }

  public manualTravelTo(dest: 'sect' | 'raid' | 'tower' | 'abyss', zoneIdx?: number): void {
    const mc = this.world.manualControl;
    if (!mc.active || mc.vsIdx == null) return;
    if (mc.crossLeap) {
      this.toast('💨 รอกระโดดข้ามเกาะให้เสร็จก่อน');
      return;
    }
    const res = this.sect.startManualWarp(mc.vsIdx, dest, zoneIdx);
    if (res.msg) this.toast(res.msg);
    this.emitHud();
  }

  public cancelManualWarp(): void {
    const mc = this.world.manualControl;
    if (!mc.active || mc.vsIdx == null || !mc.warpCast) return;
    const v = this.world.vs[mc.vsIdx];
    this.sect.cancelManualWarp(mc.vsIdx, true);
    if (!mc.warpCast) {
      if (v) this.toast('✕ ยกเลิกการวาร์ปแล้ว');
      this.emitHud();
    }
  }

  public claimSectLevelReward(lv: number): boolean {
    const ok = this.sect.claimSectLevelReward(lv);
    if (ok) this.saveGame(false);
    return ok;
  }

  public claimAllSectLevelRewards(): number {
    const n = this.sect.claimAllSectLevelRewards();
    if (n > 0) this.saveGame(false);
    return n;
  }

  public claimSectMilestone(chainId: string): boolean {
    const ok = this.sect.claimSectMilestone(chainId);
    if (ok) this.saveGame(false);
    return ok;
  }

  public claimSectCommission(commId: string): boolean {
    const ok = this.sect.claimSectCommission(commId);
    if (ok) this.saveGame(false);
    return ok;
  }

  public claimDailyQuest(questId: string): boolean {
    const ok = this.sect.claimDailyQuest(questId);
    if (ok) this.saveGame(false);
    return ok;
  }

  public rerollDiscipleQuest(vsIdx: number): boolean {
    const ok = this.sect.rerollDiscipleQuest(vsIdx);
    if (ok) {
      this.saveGame(false);
      this.emitHud();
    }
    return ok;
  }

  public claimDailyAllBonus(): boolean {
    const ok = this.sect.claimDailyAllBonus();
    if (ok) this.saveGame(false);
    return ok;
  }

  public claimWeeklyQuest(questId: string): boolean {
    const ok = this.sect.claimWeeklyQuest(questId);
    if (ok) this.saveGame(false);
    return ok;
  }

  public claimWeeklyAllBonus(): boolean {
    const ok = this.sect.claimWeeklyAllBonus();
    if (ok) this.saveGame(false);
    return ok;
  }

  public claimMonthlyQuest(questId: string): boolean {
    const ok = this.sect.claimMonthlyQuest(questId);
    if (ok) this.saveGame(false);
    return ok;
  }

  public claimMonthlyAllBonus(): boolean {
    const ok = this.sect.claimMonthlyAllBonus();
    if (ok) this.saveGame(false);
    return ok;
  }

  public claimAllSectMissions(): number {
    const n = this.sect.claimAllSectMissions();
    if (n > 0) this.saveGame(false);
    return n;
  }

  public resetCombatStats(): void {
    this.sect.resetCombatStats();
    this.audio.sfx('ui');
    this.emitHud();
  }

  public setPolicy(pol: number): void {
    this.sect.st.pol = pol;
    if (pol === 1) {
      this.sect.st.raid = 1;
      this.sect.st.rest = 0;
      this.sect.clearZoneRetreats();
    }
    this.audio.sfx('ui');
    this.emitHud();
  }

  public toggleAuto(idx: number): void {
    this.sect.st.au[idx] = this.sect.st.au[idx] ? 0 : 1;
    if (idx === 2 && this.sect.st.au[2] && !this.world.job) {
      this.world.pt = Math.min(this.world.pt, 0.25);
    }
    this.audio.sfx('ui');
    this.emitHud();
  }

  public setBuildGoal(t: number | null): void {
    this.sect.setBuildGoal(t);
    if (t != null && this.sect.st.au[2] && !this.world.job) {
      this.world.plan(false, undefined);
    }
    this.emitHud();
  }

  public enqueueBuildGoal(t: number): boolean {
    const ok = this.sect.enqueueBuildGoal(t);
    if (ok) {
      const bName = BUILDING_INFO[t]?.n || 'อาคาร';
      const qLen = this.sect.getBuildQueue().length;
      if (this.sect.st.au[2] && !this.world.job) {
        this.world.plan(false, undefined);
      }
      this.toast(`📋 เพิ่ม ${bName} เข้าคิวสร้าง (#${qLen})`);
      this.emitHud();
      this.saveGame(false);
    }
    return ok;
  }

  public removeBuildQueueAt(idx: number): void {
    this.sect.removeBuildQueueAt(idx);
    this.emitHud();
    this.saveGame(false);
  }

  public clearBuildQueue(): void {
    this.sect.clearBuildQueue();
    this.emitHud();
    this.saveGame(false);
  }

  public startBuildNow(t: number): boolean {
    const activeSame = this.world.getActiveBuildProgress()?.t === t ? 1 : 0;
    const targetLv = this.sect.BL(t) + activeSame + 1;
    const lock = this.sect.getBuildingLockInfo(t, targetLv);
    const bLabel = BUILDING_INFO[t]?.n || 'อาคาร';
    if (lock.isMax) {
      this.toast(`✨ ${bLabel}ถึงระดับสูงสุดแล้ว`);
      return false;
    }
    if (lock.locked) {
      this.toast(`🔒 ต้องให้เลเวลสำนักถึง Lv.${lock.reqSectLv} ก่อน จึงจะอัป ${bLabel} Lv.${targetLv} ได้`);
      return false;
    }
    if (this.world.job) {
      const ok = this.sect.enqueueBuildGoal(t);
      if (ok) {
        const bName = BUILDING_INFO[t]?.n || 'อาคาร';
        this.toast(`📋 เพิ่ม ${bName} เข้าคิวต่อหลังสร้างหลังนี้เสร็จ`);
      }
      this.emitHud();
      return false;
    }
    const plan = this.sect.getBuildPlan(true, true, t);
    if (!plan || !plan.ready) {
      this.sect.enqueueBuildGoal(t);
      const bName = BUILDING_INFO[t]?.n || 'อาคาร';
      this.toast(`📋 เพิ่ม ${bName} เข้าคิว (รอทรัพยากรครบจะสร้างให้อัตโนมัติ)`);
      this.emitHud();
      return false;
    }
    const started = this.world.plan(true, t);
    if (started) {
      const bName = BUILDING_INFO[t]?.n || 'อาคาร';
      this.toast(`🔨 เริ่ม${plan.b ? 'อัปเกรด' : 'ก่อสร้าง'} ${bName} Lv.${plan.L}`);
    } else {
      this.toast('👷 ช่างก่อสร้างยังไม่ว่าง รอสักครู่');
    }
    this.emitHud();
    return started;
  }

  public toggleRaid(): void {
    if (this.sect.st.rest) {
      this.sect.st.rest = 0;
      this.sect.clearZoneRetreats();
      this.sect.st.raid = 1;
      this.toast('⚔️ สั่งบุกทันที');
    } else {
      this.sect.st.raid = this.sect.st.raid ? 0 : 1;
      if (!this.sect.st.raid) {
        for (const v of this.world.vs) {
          if (!v.wk && v.sx?.rt && v.sx.rt.ph === 3) {
            v.sx.rt.ph = 1;
            v.sx.rt.w = 0;
          }
        }
        const hasTowerActive =
          this.sect.towerRun.party.length > 0 ||
          this.world.vs.some((v) => !v.wk && (v.towerWalk || v.towerJumpIn || v.sx?.st === 'tower'));
        if (hasTowerActive) {
          this.sect.recallTowerDisciples('home');
        }
      }
      this.toast(this.sect.st.raid ? '⚔️ ส่งสายรบออกบุกอัตโนมัติ' : '🏠 เรียกศิษย์กลับสำนักพักรบ');
    }
    this.sect.tick();
    this.emitHud();
  }

  public expandIsland(): void {
    this.sect.expand();
    this.emitHud();
  }

  public adjustResource(key: ResourceAdjustKey, delta: number): void {
    const d = Math.round(delta);
    if (!Number.isFinite(d) || d === 0) return;
    if (key === 'gems') {
      this.gems = Math.max(0, Math.round(this.gems + d));
    } else if (key === 'wood' || key === 'stone' || key === 'dirt' || key === 'water' || key === 'food') {
      this.world[key] = Math.max(0, Math.round(this.world[key] + d));
    } else if (key === 'es') {
      this.sect.st.es = Math.max(0, Math.round(this.sect.st.es + d));
    } else if (key === 'lineageScrolls') {
      this.sect.addLineageScrolls(d);
    }
    this.audio.sfx('ui');
    this.emitHud();
    this.saveGame(false);
  }

  public adjustAllResources(delta: number): void {
    const d = Math.round(delta);
    if (!Number.isFinite(d) || d === 0) return;
    this.gems = Math.max(0, Math.round(this.gems + d));
    this.world.wood = Math.max(0, Math.round(this.world.wood + d));
    this.world.stone = Math.max(0, Math.round(this.world.stone + d));
    this.world.dirt = Math.max(0, Math.round(this.world.dirt + d));
    this.world.water = Math.max(0, Math.round(this.world.water + d));
    this.world.food = Math.max(0, Math.round(this.world.food + d));
    this.sect.st.es = Math.max(0, Math.round(this.sect.st.es + d));
    this.sect.addLineageScrolls(d);
    this.audio.sfx('ui');
    this.emitHud();
    this.saveGame(false);
  }

  public getSkinState(): SectSkinState {
    return this.sect.getSkinState();
  }

  public setEquippedCharSkin(ln: number, skinId: string): boolean {
    const ok = this.sect.setEquippedCharSkin(ln, skinId);
    if (ok) {
      this.emitHud();
      this.saveGame(false);
    }
    return ok;
  }

  public getEnhanceState(): SectEnhanceState {
    return this.sect.getEnhanceState();
  }

  public enhanceSectGear(
    target: EnhanceTarget,
    requestedLuckTokens = 0,
    opts?: { silentFeedback?: boolean }
  ): EnhanceAttemptResult {
    const res = this.sect.enhanceSectGear(target, requestedLuckTokens, opts);
    if (res.ok) {
      this.emitHud();
      this.saveGame(false);
    }
    return res;
  }

  public ascendSectGear(
    target: EnhanceTarget,
    opts?: { silentFeedback?: boolean }
  ): EnhanceAttemptResult {
    const res = this.sect.ascendSectGear(target, opts);
    if (res.ok) {
      this.emitHud();
      this.saveGame(false);
    }
    return res;
  }

  public getForgeState(): ForgeAltarState {
    return this.sect.getForgeState();
  }

  public getIndustryOverview() {
    return this.sect.getIndustryOverview();
  }

  public toggleIndustryAuto(): boolean {
    const res = this.sect.toggleIndustryAuto();
    this.saveGame(false);
    return res;
  }

  public toggleShopCategory(cat: ShopCategoryId): boolean {
    const res = this.sect.toggleShopCategory(cat);
    this.saveGame(false);
    return res;
  }

  public queueProcessingRecipe(recipeId: string): boolean {
    const res = this.sect.queueProcessingRecipe(recipeId);
    if (res) this.saveGame(false);
    return res;
  }

  public cancelProcessingJob(slotIdx: number): boolean {
    const res = this.sect.cancelProcessingJob(slotIdx);
    if (res) this.saveGame(false);
    return res;
  }

  public removeManualQueueAt(index: number): void {
    this.sect.removeManualQueueAt(index);
    this.saveGame(false);
  }

  public setForgeMold(mold: ForgeMold): void {
    this.sect.setForgeMold(mold);
  }

  public setForgeLineage(ln: number | null): void {
    this.sect.setForgeLineage(ln);
  }

  public equipGear(vsIdx: number, itemId: string): boolean {
    const v = this.world.vs[vsIdx];
    if (!v) return false;
    return this.sect.equipItem(v, itemId);
  }

  public equipGearWithAwaken(vsIdx: number, itemId: string, silent = false): EquipAwakenResult {
    const v = this.world.vs[vsIdx];
    if (!v) return { ok: false, wasSealed: false };
    return this.sect.equipItemWithAwaken(v, itemId, silent);
  }

  public unequipGear(vsIdx: number, slot: GearSlot): boolean {
    const v = this.world.vs[vsIdx];
    if (!v) return false;
    return this.sect.unequipItem(v, slot);
  }

  public autoEquip(vsIdx: number): number {
    const v = this.world.vs[vsIdx];
    if (!v) return 0;
    return this.sect.autoEquipDisciple(v);
  }

  public autoEquipAll(): number {
    const res = this.sect.autoAwakenAndEquipAll(undefined, false);
    if (res.equipped > 0 || res.awakened > 0) {
      this.audio.sfx('ui');
      this.emitHud();
      this.saveGame(false);
    }
    return res.equipped;
  }

  public autoAwakenAndEquipPull(targetVsIdx?: number | null): { awakened: number; equipped: number; people: number } {
    const v = targetVsIdx != null ? this.world.vs[targetVsIdx] : undefined;
    const res = this.sect.autoAwakenAndEquipAll(v, false);
    if (res.equipped > 0 || res.awakened > 0) {
      this.emitHud();
      this.saveGame(false);
    }
    return res;
  }

  public salvageWeakerPull(itemIds: string[]): { count: number; total: number } {
    const weakerIds = this.sect.getWeakerPullItemIds(itemIds);
    if (!weakerIds.length) {
      this.toast('ไม่มีอาวุธที่อ่อนกว่าให้ขายในรอบนี้');
      return { count: 0, total: 0 };
    }
    const res = this.sect.salvageItemsByIds(weakerIds);
    if (res.count > 0) {
      this.emitHud();
      this.saveGame(false);
    }
    return res;
  }

  public getWeakerVaultItemIds(slot?: GearSlot): string[] {
    return this.sect.getWeakerVaultItemIds(slot);
  }

  public salvageWeakerVault(slot?: GearSlot): { count: number; total: number } {
    const res = this.sect.salvageWeakerVault(slot);
    if (res.count <= 0) {
      this.toast('ไม่มีอุปกรณ์ที่อ่อนกว่าให้ขายในคลัง');
      return { count: 0, total: 0 };
    }
    this.emitHud();
    this.saveGame(false);
    return res;
  }

  public salvageGear(itemId: string): number {
    return this.sect.salvageItem(itemId);
  }

  public salvageLowGear(maxRarity: 0 | 1): number {
    return this.sect.salvageLowRarity(maxRarity);
  }

  public setAudio(mvol: number, svol: number, mute: boolean): void {
    this.audio.mvol = mvol;
    this.audio.svol = svol;
    this.audio.mute = mute ? 1 : 0;
    this.audio.persist();
  }

  /* ===== Main Loop ===== */
  private scheduleSoftwareAfterDraw(): void {
    if (this.disposed || this.modalOpen) return;
    if (this.swTimeoutId !== null) {
      window.clearTimeout(this.swTimeoutId);
      this.swTimeoutId = null;
    }
    const gl = this.renderer.getContext() as WebGL2RenderingContext | WebGLRenderingContext;
    const gl2 = gl as WebGL2RenderingContext;
    if (typeof gl2.fenceSync === 'function') {
      try {
        const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl2.flush();
        const pollStart = performance.now();
        const poll = () => {
          if (this.disposed || this.modalOpen) {
            if (sync) {
              try {
                gl2.deleteSync(sync);
              } catch {
                // ignore WebGL context loss during cleanup
              }
            }
            return;
          }
          let status: number = gl2.SIGNALED;
          try {
            status = sync ? gl2.getSyncParameter(sync, gl2.SYNC_STATUS) : gl2.SIGNALED;
          } catch {
            status = gl2.SIGNALED;
          }
          const timedOut = performance.now() - pollStart > 250;
          if (sync && status === gl2.UNSIGNALED && !timedOut) {
            this.swTimeoutId = window.setTimeout(poll, 5);
          } else {
            if (sync) {
              try {
                gl2.deleteSync(sync);
              } catch {
                // ignore WebGL context loss during cleanup
              }
            }
            this.swTimeoutId = window.setTimeout(() => {
              this.swTimeoutId = null;
              if (!this.disposed && !this.modalOpen && !this.rafId) {
                this.rafId = requestAnimationFrame(this.loopStep);
              }
            }, 80);
          }
        };
        this.swTimeoutId = window.setTimeout(poll, 5);
        return;
      } catch {
        // Fall back to plain timeout below when WebGL2 fenceSync fails
      }
    }
    this.swTimeoutId = window.setTimeout(() => {
      this.swTimeoutId = null;
      if (!this.disposed && !this.modalOpen && !this.rafId) {
        this.rafId = requestAnimationFrame(this.loopStep);
      }
    }, 80);
  }

  private loopStep = (ts: number): void => {
    if (this.disposed || this.modalOpen) {
      this.rafId = 0;
      return;
    }
    this.rafId = 0;
    this.lastFrameTimeMs = performance.now();
    const frameDeltaMs = this.lastTs ? ts - this.lastTs : 16.6;
    const raw = this.lastTs ? Math.max(0, Math.min(frameDeltaMs / 1000, 0.05)) : 0;
    this.lastTs = ts;

    if (
      !this.isSwGl &&
      this.qualityMode === 'auto' &&
      !document.hidden &&
      frameDeltaMs > 0 &&
      frameDeltaMs < 140 &&
      this.perfTier < 2
    ) {
      this.emaFrameMs += (frameDeltaMs - this.emaFrameMs) * 0.08;
      if (this.emaFrameMs > 29) {
        this.slowFrameAccumSec += frameDeltaMs / 1000;
        if (this.slowFrameAccumSec >= 1.8) {
          this.slowFrameAccumSec = 0;
          this.emaFrameMs = 18;
          if (this.perfTier === 0) {
            this.perfTier = 1;
            this.syncShadowSettings();
            this.syncFxBudget();
            this.fit(true);
            this.emitHud();
          } else if (this.perfTier === 1) {
            this.perfTier = 2;
            this.syncShadowSettings();
            this.syncFxBudget();
            this.fit(true);
            this.emitHud();
          }
        }
      } else {
        this.slowFrameAccumSec = Math.max(0, this.slowFrameAccumSec - (frameDeltaMs / 1000) * 0.5);
      }
    }

    try {
      this.tickFrame(raw);
    } catch (err) {
      console.error('[SkySect] tickFrame error:', err);
    }
    if (this.isSwGl) {
      this.scheduleSoftwareAfterDraw();
    } else if (!this.disposed) {
      this.rafId = requestAnimationFrame(this.loopStep);
    }
  };

  private ensureRenderLoop(): void {
    if (this.disposed || this.modalOpen) return;
    if (this.rafId && performance.now() - this.lastFrameTimeMs > 250) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    if (this.swTimeoutId !== null && performance.now() - this.lastFrameTimeMs > 250) {
      window.clearTimeout(this.swTimeoutId);
      this.swTimeoutId = null;
    }
    if (!this.rafId && this.swTimeoutId === null) {
      this.lastFrameTimeMs = performance.now();
      this.rafId = requestAnimationFrame(this.loopStep);
    }
  }

  private startLoop(): void {
    this.lastFrameTimeMs = performance.now();
    this.rafId = requestAnimationFrame(this.loopStep);
  }

  private paintSkyGradient(
    wonMix: number,
    flameMix: number,
    abyssMix = 0,
    phaseId: AbyssPhaseId = 'dim'
  ): void {
    const key = `${Math.round(wonMix * 16)}_${Math.round(flameMix * 16)}_${Math.round(abyssMix * 16)}_${abyssMix > 0.04 ? phaseId : 'x'}`;
    if (key === this.skyGradKey) return;
    this.skyGradKey = key;

    const lerpRgb = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t,
    ];
    const abyssTop: [number, number, number] =
      phaseId === 'blood' ? [34, 14, 28] : phaseId === 'void' ? [22, 12, 42] : [18, 22, 42];
    const abyssMid: [number, number, number] =
      phaseId === 'blood' ? [56, 20, 38] : phaseId === 'void' ? [40, 22, 66] : [30, 36, 62];
    const abyssLow: [number, number, number] =
      phaseId === 'blood' ? [24, 10, 20] : phaseId === 'void' ? [16, 10, 30] : [12, 16, 28];

    const mixStop = (
      dark: [number, number, number],
      flame: [number, number, number],
      dawn: [number, number, number],
      abyssStop: [number, number, number]
    ): string => {
      const mid = lerpRgb(dark, flame, flameMix);
      const base = lerpRgb(mid, dawn, wonMix);
      const fin = abyssMix > 0.001 ? lerpRgb(base, abyssStop, abyssMix) : base;
      return `rgb(${Math.round(fin[0])},${Math.round(fin[1])},${Math.round(fin[2])})`;
    };

    const g = this.skyCtx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.0, mixStop([98, 138, 168], [98, 122, 150], [108, 156, 188], abyssTop));
    g.addColorStop(0.28, mixStop([148, 182, 202], [148, 162, 180], [170, 204, 218], abyssMid));
    g.addColorStop(0.52, mixStop([192, 210, 218], [206, 182, 176], [220, 228, 218], abyssMid));
    g.addColorStop(0.64, mixStop([162, 182, 194], [176, 152, 152], [198, 212, 210], abyssTop));
    g.addColorStop(0.80, mixStop([72, 90, 112], [74, 62, 80], [148, 174, 188], abyssLow));
    g.addColorStop(1.0, mixStop([24, 34, 48], [28, 30, 44], [98, 126, 146], abyssLow));
    this.skyCtx.fillStyle = g;
    this.skyCtx.fillRect(0, 0, 256, 512);

    // Subtle soft atmospheric sun / eclipse corona high in the sky
    const halo = this.skyCtx.createRadialGradient(200, 128, 8, 200, 128, 150);
    const haloR = Math.round(255 - abyssMix * (phaseId === 'blood' ? 10 : phaseId === 'void' ? 85 : 55));
    const haloG = Math.round((244 - flameMix * 16) * (1 - abyssMix * 0.7));
    const haloB = Math.round((218 - flameMix * 26) * (1 - abyssMix * 0.35));
    halo.addColorStop(
      0,
      `rgba(${haloR},${haloG},${haloB},${(0.26 + wonMix * 0.14 + abyssMix * 0.1).toFixed(2)})`
    );
    halo.addColorStop(0.45, `rgba(${haloR},${haloG},${haloB},${(0.09 + wonMix * 0.06).toFixed(2)})`);
    halo.addColorStop(1, 'rgba(255,240,214,0)');
    this.skyCtx.fillStyle = halo;
    this.skyCtx.fillRect(0, 0, 256, 512);

    this.skyTex.needsUpdate = true;
  }

  private updateAtmosphere(raw: number): void {
    const targetWon = this.won ? 1 : 0;
    const targetAbyss = this.sect?.v === 3 ? 1 : 0;
    const hasFlame = this.sect.st.un >= 3 && !this.won && targetAbyss === 0;
    const targetFlame = hasFlame ? Math.max(0, Math.min(1, (-24 - this.panZ) / 16)) : 0;
    const k = 1 - Math.exp(-raw * 1.4);
    this.atmWonMix += (targetWon - this.atmWonMix) * k;
    this.atmFlameMix += (targetFlame - this.atmFlameMix) * k;
    this.atmAbyssMix += (targetAbyss - this.atmAbyssMix) * k;

    const phaseId = this.abyss?.getPhaseId() ?? 'dim';
    this.paintSkyGradient(this.atmWonMix, this.atmFlameMix, this.atmAbyssMix, phaseId);

    const abyssFogCol =
      phaseId === 'blood'
        ? this._colFogAbyssBlood
        : phaseId === 'void'
        ? this._colFogAbyssVoid
        : this._colFogAbyssDim;

    this._colTmp.copy(this._colFogDark).lerp(this._colFogFlame, this.atmFlameMix);
    this._colTmp2.copy(this._colTmp).lerp(this._colFogDawn, this.atmWonMix);
    this.fogExp.color.copy(this._colTmp2).lerp(abyssFogCol, this.atmAbyssMix);

    this._colTmp.copy(this._colHemiSkyDark).lerp(this._colHemiSkyFlame, this.atmFlameMix);
    this._colTmp2.copy(this._colTmp).lerp(this._colHemiSkyDawn, this.atmWonMix);
    this.hemiLight.color.copy(this._colTmp2).lerp(this._colHemiSkyAbyss, this.atmAbyssMix);

    this._colTmp.copy(this._colHemiGndDark).lerp(this._colHemiGndFlame, this.atmFlameMix);
    this._colTmp2.copy(this._colTmp).lerp(this._colHemiGndDawn, this.atmWonMix);
    this.hemiLight.groundColor.copy(this._colTmp2).lerp(this._colHemiGndAbyss, this.atmAbyssMix);

    this.world.abyssMist.update(
      this.camBase.x,
      this.camBase.z,
      this.world.atime,
      this.atmWonMix,
      Math.max(this.atmFlameMix, this.atmAbyssMix * 0.85)
    );
  }

  private tickFrame(raw: number): void {
    this._frameManualRangeValid = false;
    for (const c of this.world.clouds) {
      c.position.x += raw * 0.08;
      if (c.position.x > 28) c.position.x = -28;
    }

    if (!this.run) {
      this.azT += raw * 0.16;
      this.az = this.azT;
      this.el = this.elT;
    } else {
      // Keep camera azimuth/elevation rock-steady; follow mode never spins the world automatically
      const angK = 1 - Math.exp(-raw * 14);
      this.az += (this.azT - this.az) * angK;
      this.el += (this.elT - this.el) * angK;
    }

    const prevZoom = this.world.zoom;

    if (Math.abs(this.uzT - this.uz) > 0.0005) {
      this.uz += (this.uzT - this.uz) * (1 - Math.exp(-raw * 13));
      this.fit();
    } else if (this.uz !== this.uzT) {
      this.uz = this.uzT;
      this.fit();
    }

    if (this.run && !this.pz) {
      const dt = raw * 0.36;
      const adt = raw;
      this.world.time += dt;
      this.world.atime += adt;
      this.gems += dt * 0.10 * (0.3 + this.world.popN * 0.05);

      this.world.STO = 0;
      let ci = 0;
      for (const b of this.world.bl) {
        ci += FN(b.t) ? b.l : 0.5;
        if (b.t === 4) this.world.STO += b.l;

        const runBldAnim = this.uz <= 1.2 || (this._shadowFrameCounter & 1) === 0;
        const bldAdt = this.uz <= 1.2 ? adt : adt * 2;
        if (runBldAnim) {
          const an_ = b.in && b.in.userData.an;
          if (an_) an_(bldAdt, this.world.atime);
          const fn_ = b.in && b.in.userData.fan;
          if (fn_) fn_.rotation.z += bldAdt * 1.6;
        }
        if (b.pop < 1) {
          b.pop = Math.min(1, b.pop + adt * 2);
          const q = b.pop - 1;
          const e = 1 + 2.7 * q * q * q + 1.7 * q * q;
          b.m.scale.set(0.6 + 0.4 * e, Math.max(0.05, e), 0.6 + 0.4 * e);
        }
        b.hit = Math.max(0, (b.hit || 0) - adt);
        if (b.in) {
          if (b.hit > 0) b.in.position.x = Math.sin(this.world.atime * 70) * b.hit * 0.25;
          else if (b.in.position.x !== 0) b.in.position.x = 0;
        }
        if (b.bar) {
          const showBar = b.hp < b.mh;
          if (b.bar.visible !== showBar) b.bar.visible = showBar;
          if (showBar) b.bar.scale.x = Math.max(0.01, b.hp / b.mh);
        }
        b.hp = Math.min(b.mh, b.hp + b.mh * 0.05 * dt);
      }

      this.world.era = ci < 15 ? 0 : ci < 45 ? 1 : ci < 80 ? 2 : ci < 125 ? 3 : 4;
      const sectCap = getSectDiscipleCap(this.sect.getSectLevelState().lv);
      let activeElites = 0;
      for (let i = 0; i < this.world.vs.length; i++) {
        if (!this.world.vs[i].wk) activeElites++;
      }
      const effectiveCap = Math.max(sectCap, activeElites);
      this.world.totalPopCap = effectiveCap;
      this.world.eliteCap = effectiveCap;
      this.world.capP = Math.min(this.world.totalPopCap, 4 + this.world.stage);
      this.world.popN = Math.min(this.world.capP, Math.max(2, this.world.vs.length));
      this.world.capR = 90 + 35 * this.world.stage + 35 * this.world.STO;

      const pendingQ = this.sect.getPendingRecruits();
      if (pendingQ.length > 0) {
        for (let qi = 0; qi < pendingQ.length; qi++) {
          pendingQ[qi].remSec = Math.max(0, pendingQ[qi].remSec - adt);
        }
        if (pendingQ[0].remSec <= 0) {
          const arrivalEntry = pendingQ.shift();
          if (this.sect.el_().length < this.world.totalPopCap && this.sect.el_().length < this.world.eliteCap) {
            const d = arrivalEntry?.disciple ?? this.sect.createNoviceDisciple(this.world.vs.length);
            this.sect.spawnRecruitedDiscipleFromMasterPortal(d);
            const gMeta = DISCIPLE_GRADE_META[(d.r ?? 0) as DiscipleGrade] ?? DISCIPLE_GRADE_META[0];
            this.audio.sfx('lvl');
            this.toast(
              `🌀 ท่านอาจารย์เปิดประตูมิติ — ${gMeta.icon}[${gMeta.name}] ศิษย์เอก ${d.name} เดินทางมาถึงสำนักแล้ว!`
            );
          }
          if (pendingQ.length > 0 && pendingQ[0].remSec < 6) {
            for (let qi = 0; qi < pendingQ.length; qi++) {
              pendingQ[qi].remSec = Math.max(pendingQ[qi].remSec, 6 * (qi + 1));
            }
          }
          this.emitHud();
        }
      }

      this.world.spT -= dt;
      if (this.world.spT <= 0) {
        const bookedPop = this.sect.el_().length + pendingQ.length;
        if (bookedPop < this.world.totalPopCap) {
          const autoOn = !!this.sect.st.au[0];
          const canAutoDisciple = autoOn && bookedPop < this.world.eliteCap && pendingQ.length === 0;
          if (canAutoDisciple) {
            const useFree = this.sect.q > 0 && !this.sect.st.freeRecruitUsed;
            if (useFree || this.gems >= RECRUIT_COIN_COST) {
              if (useFree) {
                this.sect.q = 0;
                this.sect.st.freeRecruitUsed = true;
              } else {
                this.gems -= RECRUIT_COIN_COST;
              }
              const { disciple, grade } = this.sect.rollRecruitGacha(useFree ? 'free' : 'coin');
              const gMeta = DISCIPLE_GRADE_META[grade] ?? DISCIPLE_GRADE_META[0];
              const waitSec = this.sect.el_().length === 0 ? 6 : 30;
              pendingQ.push({ remSec: waitSec, disciple });
              this.world.spT = 45;
              this.toast(
                useFree
                  ? `🎁 รับศิษย์คนแรกอัตโนมัติ (ฟรี) — ${gMeta.icon}[${gMeta.name}] ${disciple.name} จะมาถึงใน ~${waitSec} วิ`
                  : `🎲 สุ่มศิษย์อัตโนมัติ (-${RECRUIT_COIN_COST}🪙) ได้ ${gMeta.icon}[${gMeta.name}] ${disciple.name} — มาถึงใน ~${waitSec} วิ`
              );
              this.emitHud();
            } else {
              this.world.spT = 5;
            }
          }
        }
      }

      this.world.pt -= dt;
      if (this.world.pt <= 0) {
        this.world.pt = this.sect.st.rest ? 2.2 : 4.4;
        this.world.plan();
      }
      this.world.updWorld(dt);
      if (Math.abs(this.world.zoom - prevZoom) > 0.0001) this.fit();

      this.svT -= dt;
      if (this.svT <= 0) {
        this.svT = 20;
        this.saveGame(false);
      }

      if (this.world.manualControl.active) {
        const mc = this.world.manualControl;
        const hero = mc.vsIdx != null ? this.world.vs[mc.vsIdx] : null;
        if (!hero || hero.wk || !hero.sx) {
          this.exitManualControl();
        } else {
          if (mc.hitstopT > 0) {
            mc.hitstopT = Math.max(0, mc.hitstopT - raw);
            if (mc.hitstopT <= 0) mc.hitstopMaxT = 0;
          }
          if (
            mc.bufferT > 0 &&
            mc.bufferedAction === 'dash' &&
            (mc.combatPhase === 'idle' || mc.lateRecoveryCancel) &&
            mc.dashCd <= 0 &&
            mc.dashT <= 0
          ) {
            this.executeManualDash();
          }
          if (!mc.warpCast) {
            const proj = projectIsometricJoystick(mc.joyX, mc.joyY, this.az);
            mc.moveX = proj.moveX;
            mc.moveZ = proj.moveZ;
          } else {
            mc.moveX = 0;
            mc.moveZ = 0;
          }
        }
      }

      this.world.stepVillagers(dt, adt);

      this.hudTimer -= raw;
      if (this.hudTimer <= 0) {
        this.hudTimer = this.world.manualControl.active ? 0.105 : this.followedActor ? 0.125 : 0.22;
        const q = this.quests[this.qi];
        if (q && q[1]()) {
          this.gems += q[2];
          if (q[3] > 0) this.sect.grantSectExp(q[3]);
          const gemTxt = q[2] > 0 ? ` +🪙${q[2]}` : '';
          const expTxt = q[3] > 0 ? ` +✨${q[3]} EXP สำนัก` : '';
          this.toast(`🎯 ภารกิจสำเร็จ!${gemTxt}${expTxt}`);
          this.qi++;
          if (this.qi >= this.quests.length && !this.won) {
            this.won = 1;
            this.pz = true;
            this.audio.sfx('victory');
            this.cb.onVictory();
          } else {
            this.audio.sfx('quest');
          }
        }
        this.emitHud();
      }
    }

    if (this.run && !this.pz) {
      this.fx.update(Math.min(raw, 0.05));
    }
    this.sect.frStep(raw);
    this.abyss.step(
      raw,
      this.world.atime,
      this.run && this.sect.v === 3,
      this.pz || this.modalOpen,
      this.perfTier >= 2
    );

    let followY: number | null = null;
    if (this.run && this.followedActor) {
      const fpos = this.getActorWorldPos(this.followedActor);
      if (fpos) {
        const prevFollowV = this.sect.v;
        const prevFollowVi = this.sect.vi;
        const tp = this.sect.towerPagoda?.position;
        if (this.followedActor.kind === 'disciple') {
          const fv = this.world.vs[this.followedActor.vsIdx];
          if (fv?.sx?.st === 'abyss' && fv.hold) {
            this.sect.v = 3;
          } else if (fv?.towerJumpRet || fv?.towerJumpIn) {
            const dArena = tp ? this.towerChebyshevDist(fpos.x, fpos.z, tp) : 99;
            this.sect.v = dArena <= 5.8 ? 2 : 0;
          } else if (fv?.sx?.st === 'tower' && fv.hold && !fv.towerOnSect) {
            const dArena = tp ? this.towerChebyshevDist(fpos.x, fpos.z, tp) : 99;
            this.sect.v = dArena <= 6.4 ? 2 : 0;
          } else if (fv?.sx?.st === 'tower' && fv.towerOnSect) {
            const dArena = tp ? this.towerChebyshevDist(fpos.x, fpos.z, tp) : 99;
            this.sect.v = dArena <= 5.8 ? 2 : 0;
          } else if (fv?.raidWarp) {
            this.sect.v = 0;
          } else if (fv?.riftExit) {
            if (fv.riftExit.destSt === 'raid') {
              this.sect.vi = fv.riftExit.isl ?? Math.max(0, fv.sx?.isl ?? 0);
              this.sect.v = 1;
            } else {
              this.sect.v = 0;
            }
          } else if (fv?.retWarp && fv.retWarp.isl >= 0) {
            this.sect.vi = fv.retWarp.isl;
            this.sect.v = fpos.z <= -13 ? 1 : 0;
          } else if (fv?.sx?.st === 'raid' && fv.sx.isl >= 0) {
            this.sect.vi = fv.sx.isl;
            this.sect.v = fpos.z <= -13 ? 1 : 0;
          } else if (fpos.z <= -13 && this.world.manualControl.active && this.world.manualControl.vsIdx === this.followedActor.vsIdx) {
            this.sect.v = 1;
          } else if (fpos.z >= -11.5) {
            const dArena = tp ? this.towerChebyshevDist(fpos.x, fpos.z, tp) : 99;
            this.sect.v = dArena <= 5.8 ? 2 : 0;
          }
        } else {
          this.sect.v = 0;
        }
        if (prevFollowV !== this.sect.v || (this.sect.v === 1 && prevFollowVi !== this.sect.vi)) {
          if (
            (prevFollowV === 3) !== (this.sect.v === 3) ||
            (!this.world.manualControl.active &&
              ((prevFollowV === 1) !== (this.sect.v === 1) ||
                (this.sect.v === 1 && prevFollowVi !== this.sect.vi)))
          ) {
            this.clearZoneOverlays();
          }
          if (prevFollowV !== this.sect.v) {
            this.sect.onViewChanged(this.sect.v);
            this.world.setSectVisible(
              (this.sect.v !== 1 && this.sect.v !== 3) || this.sect.isManualCrossBiomeBridge()
            );
          }
          this.emitHud();
        }
        if (Math.hypot(fpos.x - this.panXT, fpos.z - this.panZT) > 0.002) {
          this.panXT = fpos.x;
          this.panZT = fpos.z;
          this.clampPan();
        }
        const groundY = this.getActorStableGroundY(fpos);
        followY = groundY + Math.min(1.65, Math.max(0, fpos.y - groundY) * 0.55);
      } else {
        this.followedActor = null;
        this.emitHud();
      }
    }

    const mcActive = this.world.manualControl.active;
    const panK = 1 - Math.exp(-raw * (mcActive ? 14 : this.followedActor ? 6.0 : 16));
    this.panX += (this.panXT - this.panX) * panK;
    this.panZ += (this.panZT - this.panZ) * panK;

    if (this.run && !this.followedActor && this.sect.v !== 1 && this.sect.v !== 3 && this.sect.towerPagoda) {
      const tp = this.sect.towerPagoda.position;
      const dArena = this.towerChebyshevDist(this.panX, this.panZ, tp);
      const dArenaTarget = this.towerChebyshevDist(this.panXT, this.panZT, tp);
      if (this.sect.v === 0 && dArena <= 5.5 && dArenaTarget <= 6.0) {
        this.sect.v = 2;
        this.sect.onViewChanged(2);
        this.emitHud();
      } else if (this.sect.v === 2 && dArena >= 6.8 && dArenaTarget >= 6.4) {
        this.sect.v = 0;
        this.sect.onViewChanged(0);
        this.emitHud();
      }
    }

    const sp = this.run
      ? mcActive
        ? 12
        : (this.spHeight || 72) + (this.followedActor ? this.followClearance : 0)
      : 0;
    const sh = ((sp / (this._fh || window.innerHeight || 720)) * this.cam.top) / 0.62;
    this.shS += (sh - this.shS) * (1 - Math.exp(-raw * 10));

    let nearIslY = 0.4;
    let nearIslD = 12;
    for (const z of this.sect.IS) {
      const d = Math.hypot(this.panX - z.p[0], this.panZ - z.p[2]);
      if (d < nearIslD) {
        nearIslD = d;
        nearIslY = z.p[1];
      }
    }
    const islBlend = this.sect.v === 1 ? Math.max(0, Math.min(1, (-11.5 - this.panZ) / 6)) : 0;
    const tpPos = this.sect.towerPagoda?.position;
    const dArenaCam = tpPos ? this.towerChebyshevDist(this.panX, this.panZ, tpPos) : 99;
    const arenaBlend =
      this.sect.v !== 1 && tpPos ? Math.max(0, Math.min(1, 1 - (dArenaCam - 4.8) / 4.2)) : 0;
    const arenaElev = tpPos && this.sect.v !== 3 ? arenaBlend * (tpPos[1] + 0.35) : 0;
    const bx = this.panX;
    const by =
      followY !== null
        ? followY + 0.6
        : this.sect.v === 3
        ? ABYSS_ISLE_SURFACE_Y + 0.6
        : 0.6 + islBlend * nearIslY + arenaElev;
    const bz = this.panZ;
    const baseK = 1 - Math.exp(-raw * (mcActive ? 14 : this.followedActor ? 6.5 : 15));
    this.camBase.x += (bx - this.camBase.x) * baseK;
    this.camBase.y += (by - this.camBase.y) * baseK;
    this.camBase.z += (bz - this.camBase.z) * baseK;

    let shakeRight = 0;
    let shakeUp = 0;
    if (this.world.shake > 0.001) {
      const cappedShake = Math.min(COMBAT_PHYSICS_CONFIG.SHAKE_MAX, this.world.shake);
      const mag = cappedShake * COMBAT_PHYSICS_CONFIG.SHAKE_WORLD_OFFSET_SCALE;
      const st = this.world.atime * 92;
      shakeRight = (Math.sin(st * 1.13) * 0.72 + Math.cos(st * 2.31) * 0.28) * mag;
      shakeUp = (Math.cos(st * 1.67) * 0.72 + Math.sin(st * 2.89) * 0.28) * mag * 0.65;
      this.world.shake = Math.max(0, cappedShake - raw * COMBAT_PHYSICS_CONFIG.SHAKE_DECAY);
    } else if (this.world.shake !== 0) {
      this.world.shake = 0;
    }
    const rightX = Math.cos(this.az);
    const rightZ = -Math.sin(this.az);

    this.camTg.set(
      this.camBase.x + Math.sin(this.az) * this.shS + rightX * shakeRight,
      this.camBase.y + shakeUp,
      this.camBase.z + Math.cos(this.az) * this.shS + rightZ * shakeRight
    );
    const camDist = 22.8035;
    const camHoriz = Math.cos(this.el) * camDist;
    const camVert = Math.sin(this.el) * camDist;
    this.cam.position.set(
      this.camTg.x + Math.sin(this.az) * camHoriz,
      this.camTg.y + camVert,
      this.camTg.z + Math.cos(this.az) * camHoriz
    );
    this.cam.lookAt(this.camTg);
    this.updateAtmosphere(raw);
    this.world.setSectVisible(
      this.run ? (this.sect.v !== 1 && this.sect.v !== 3) || this.sect.isManualCrossBiomeBridge() : true
    );

    this.updateManualRangeRing();
    this.renderScene();
    this.updateActorLabels(raw);
    this.updateDamagePops(raw);
  }

  private resolveManualRangeStatus(): ReturnType<SkySectEngine['computeManualRangeStatus']> {
    if (this._frameManualRangeValid) return this._frameManualRange;
    this._frameManualRange = this.computeManualRangeStatus();
    this._frameManualRangeValid = true;
    return this._frameManualRange;
  }

  private computeManualRangeStatus(): {
    locKind: 'sect' | 'raid' | 'tower' | 'abyss';
    zoneIdx: number;
    hx: number;
    hz: number;
    groundY: number;
    visible3d: boolean;
    rangeInfo: ReturnType<typeof getDiscipleAttackRange>;
    chargeReady: boolean;
    targetDist: number | null;
    inRange: boolean;
    targetIsBoss: boolean;
    nearbyTarget: ManualControlHudState['nearbyTarget'];
    workAction: ManualControlHudState['workAction'];
    edgeJump: ManualControlHudState['edgeJump'];
    onTrainYard: boolean;
    deliverPos: { x: number; z: number; inRange: boolean } | null;
  } | null {
    const mcState = this.world.manualControl;
    if (!mcState.active || mcState.vsIdx == null) return null;
    const mv = this.world.vs[mcState.vsIdx];
    const md = mv?.sx;
    if (!mv || !md) return null;

    const skins = this.sect.getSkinState();
    const rangeInfo = getDiscipleAttackRange(md, skins);
    const atkSpd = getDiscipleAttackSpeed(md);
    const rig = mv.av2;
    const curChg =
      md.st === 'tower' && !mv.towerOnSect
        ? this.sect.towerRun.party.find((m) => m.vsIdx === mcState.vsIdx)?.chargeCur ?? (rig?.chg || 0)
        : rig?.chg || 0;
    const chargeReady = !md.ko && atkSpd.chargeStacks > 0 && curChg >= atkSpd.chargeStacks;

    const fpos = this.getActorWorldPos({ kind: 'disciple', vsIdx: mcState.vsIdx });
    const hx = fpos ? fpos.x : mv.m.position.x;
    const hz = fpos ? fpos.z : mv.m.position.z;
    const groundY = fpos ? this.getActorStableGroundY(fpos) : 0;
    const inTransit = !!(mv.raidWarp || mv.retWarp || mv.riftExit || mv.towerJumpIn || mv.towerJumpRet);
    const visible3d =
      this.run &&
      !md.ko &&
      !inTransit &&
      !!fpos &&
      (mv.hold ? !!rig?.grp.visible || !!rig?.lod?.visible : !!mv.m.visible);

    let locKind: 'sect' | 'raid' | 'tower' | 'abyss' = 'sect';
    let zoneIdx = Math.max(0, Math.min(this.sect.IS.length - 1, this.sect.v === 1 ? this.sect.vi : 0));
    let targetDist: number | null = null;
    let targetIsBoss = false;
    let inRange = false;
    let nearbyTarget: ManualControlHudState['nearbyTarget'] = null;
    let workAction: ManualControlHudState['workAction'] = null;
    let deliverPos: { x: number; z: number; inRange: boolean } | null = null;

    if (md.st === 'abyss') {
      locKind = 'abyss';
      const nearestEnemy = this.abyss.getNearestEnemy(hx, hz);
      if (nearestEnemy) {
        const en = nearestEnemy.enemy;
        targetDist = nearestEnemy.dist;
        targetIsBoss = en.isBoss || en.isElite;
        const reach = getSharedStrikeMaxReach(rangeInfo, chargeReady, en.isBoss);
        inRange = nearestEnemy.dist <= reach;
        const rankLabel = en.isBoss
          ? 'จ้าวสุริยคราส'
          : en.grade === 'brutal'
          ? 'คลั่ง'
          : en.grade === 'fierce'
          ? 'ดุร้าย'
          : en.isElite
          ? 'ยอดอสูร'
          : 'คราส';
        const tierTone: 'weak' | 'normal' | 'fierce' | 'brutal' | 'boss' = en.isBoss
          ? 'boss'
          : en.grade === 'brutal'
          ? 'brutal'
          : en.grade === 'fierce'
          ? 'fierce'
          : 'normal';
        nearbyTarget = {
          name: en.shieldT > 0 ? `🛡️ ${en.name}` : en.name,
          icon: en.icon,
          hp: Math.ceil(en.hp),
          maxHp: Math.max(1, Math.ceil(en.maxHp)),
          isBoss: targetIsBoss,
          lv: en.lv,
          rankLabel,
          tierTone,
          cp: en.cp,
          atk: Math.round(en.atk),
          def: Math.round(en.def),
          zoneName: `เกาะสุริยคราส ชั้น ${this.abyss.getSnapshot().depth}`,
          inRange,
        };
      }
      const nearInt = this.abyss.getNearbyInteract(hx, hz);
      if (nearInt) {
        workAction = {
          kind: 'job',
          icon: nearInt.icon,
          label: nearInt.label,
          fullLabel: nearInt.label,
          color: nearInt.kind === 'chest' ? '#fbbf24' : '#c084fc',
          active: false,
          pct: 100,
          remSec: 0,
        };
      }
    } else if (md.st === 'tower' && !mv.towerOnSect) {
      locKind = 'tower';
      const twP = this.sect.towerRun.party.find((m) => m.vsIdx === mcState.vsIdx);
      const foe = twP
        ? this.sect.towerRun.enemies.find((e) => e.id === twP.duelEnemyId) ??
          this.sect.towerRun.enemies[twP.duelSlot]
        : null;
      if (foe && foe.hp > 0) {
        const ev = this.sect.towerArenaEnemies.find((e) => e.id === foe.id);
        if (ev) {
          targetDist = Math.hypot(ev.x - hx, ev.z - hz);
          const reach = getSharedStrikeMaxReach(rangeInfo, chargeReady, foe.isBoss);
          inRange = targetDist <= reach;
        }
        targetIsBoss = foe.isBoss || foe.isElite;
        const cleanName = foe.name.replace(/\s*\[[^\]]+\]\s*$/, '').trim() || foe.name;
        const tierTone: 'weak' | 'normal' | 'fierce' | 'brutal' | 'boss' = foe.isBoss
          ? 'boss'
          : foe.matchTier === 'hard'
          ? 'brutal'
          : foe.isElite
          ? 'fierce'
          : foe.matchTier === 'easy'
          ? 'weak'
          : 'normal';
        const rankLabel = foe.isBoss
          ? foe.matchTier === 'hard'
            ? 'บอสโหด'
            : 'บอส'
          : foe.isElite
          ? foe.matchTier === 'hard'
            ? 'ยอดอสูรโหด'
            : 'ยอดอสูร'
          : foe.matchTier === 'hard'
          ? 'โหด'
          : foe.matchTier === 'easy'
          ? 'อ่อนแอ'
          : 'ทั่วไป';
        nearbyTarget = {
          name: cleanName,
          icon: foe.icon,
          hp: Math.ceil(foe.hp),
          maxHp: Math.max(1, Math.ceil(foe.maxHp)),
          isBoss: targetIsBoss,
          lv: foe.lv,
          rankLabel,
          tierTone,
          cp: getEternalEnemyCp(foe),
          atk: Math.round(foe.atk),
          def: Math.round(foe.def),
          zoneName: foe.powerTitle ? `${foe.groupName} · ${foe.powerTitle}` : foe.groupName,
          inRange,
        };
      }
    } else if (md.st === 'raid' && md.isl >= 0) {
      locKind = 'raid';
      zoneIdx = md.isl;
      const ziHero = md.isl;
      const zMul = this.sect.st.m[ziHero] || 1;
      const zoneInfo = this.sect.IS[ziHero];
      let bestMinion: { dist: number; hp: number; maxHp: number; k: number; grade?: RaidMinionGrade } | null = null;
      for (const mnMesh of this.sect.mnm) {
        if (!mnMesh.visible || mnMesh.userData.i !== ziHero) continue;
        const k = mnMesh.userData.k as number;
        const stMn = this.sect.MN[ziHero]?.[k];
        if (!stMn || stMn.hp <= 0) continue;
        const dist = Math.hypot(mnMesh.position.x - hx, mnMesh.position.z - hz);
        if (!bestMinion || dist < bestMinion.dist) {
          bestMinion = {
            dist,
            hp: Math.ceil(stMn.hp),
            maxHp: Math.max(1, Math.ceil((stMn.mh || zoneInfo?.mhp || 1) * zMul)),
            k,
            grade: stMn.grade,
          };
        }
      }
      let bestBoss: { dist: number; hp: number; maxHp: number } | null = null;
      for (const bMesh of this.sect.bms) {
        if (!bMesh.visible || bMesh.userData.i !== ziHero) continue;
        const k = (bMesh.userData.k as number) ?? 0;
        const stBoss = this.sect.bossHP[ziHero]?.[k];
        if (!stBoss || stBoss.hp <= 0) continue;
        const dist = Math.hypot(bMesh.position.x - hx, bMesh.position.z - hz);
        if (!bestBoss || dist < bestBoss.dist) {
          bestBoss = {
            dist,
            hp: Math.ceil(stBoss.hp),
            maxHp: Math.max(1, Math.ceil((zoneInfo?.hp || 1) * zMul)),
          };
        }
      }
      const chooseBoss =
        !!bestBoss && (!bestMinion || bestBoss.dist < bestMinion.dist - 0.35);
      if (chooseBoss && bestBoss) {
        targetIsBoss = true;
        targetDist = bestBoss.dist;
        const reach = getSharedStrikeMaxReach(rangeInfo, chargeReady, true);
        inRange = bestBoss.dist <= reach;
        const bossAtk = (zoneInfo?.atk || 1) * zMul;
        const bossDef = (46 + ziHero * 38) * zMul;
        nearbyTarget = {
          name: `จ้าวอสูร ${zoneInfo?.n || `เกาะ ${ziHero + 1}`}`,
          icon: '🐉',
          hp: bestBoss.hp,
          maxHp: bestBoss.maxHp,
          isBoss: true,
          lvLabel: zoneInfo?.lr || undefined,
          rankLabel:
            zMul > 1.05 ? `บอส ×${zMul.toFixed(1).replace(/\.0$/, '')}` : 'บอส',
          tierTone: 'boss',
          cp: getEternalEnemyCp({ maxHp: bestBoss.maxHp, atk: bossAtk, def: bossDef }),
          atk: Math.round(bossAtk),
          def: Math.round(bossDef),
          zoneName: zoneInfo?.n || `เกาะ ${ziHero + 1}`,
          inRange,
        };
      } else if (bestMinion) {
        const mnMeta = getRaidMinionTierMeta(bestMinion.grade, bestMinion.k);
        targetIsBoss = mnMeta.isElite;
        targetDist = bestMinion.dist;
        const reach = getSharedStrikeMaxReach(rangeInfo, chargeReady, false);
        inRange = bestMinion.dist <= reach;
        const mnAtk = (zoneInfo?.matk || 1) * mnMeta.atkMul * zMul;
        const mnDef = (18 + ziHero * 20) * mnMeta.defMul * zMul;
        const minLv = zoneUnlockLv(ziHero);
        const maxLv = Math.max(minLv, zoneUnlockLv(ziHero + 1) - 1);
        const mobLv =
          mnMeta.grade === 'brutal'
            ? maxLv
            : mnMeta.grade === 'fierce'
            ? Math.round(minLv + (maxLv - minLv) * 0.72)
            : mnMeta.grade === 'weak'
            ? Math.round(minLv + (maxLv - minLv) * 0.08)
            : Math.round(minLv + (maxLv - minLv) * 0.35);
        const rankLabel =
          mnMeta.grade === 'brutal'
            ? 'คลั่ง'
            : mnMeta.grade === 'fierce'
            ? 'ดุร้าย'
            : mnMeta.grade === 'weak'
            ? 'อ่อนแอ'
            : 'ทั่วไป';
        nearbyTarget = {
          name: mnMeta.name,
          icon: mnMeta.icon,
          hp: bestMinion.hp,
          maxHp: bestMinion.maxHp,
          isBoss: mnMeta.isElite,
          lv: mobLv,
          rankLabel,
          tierTone: mnMeta.grade,
          cp: getEternalEnemyCp({ maxHp: bestMinion.maxHp, atk: mnAtk, def: mnDef }),
          atk: Math.round(mnAtk),
          def: Math.round(mnDef),
          zoneName: zoneInfo?.n || `เกาะ ${ziHero + 1}`,
          inRange,
        };
      }
    } else {
      locKind = 'sect';
      const stTarget = this.sect.isDiscipleRitualLocked(mv) ? null : this.sect.resolveManualSectTarget(mcState.vsIdx);
      if (stTarget) {
        targetDist = stTarget.dist;
        inRange = stTarget.inRange;
        if (stTarget.kind !== 'dummy') {
          const isWorkingNow = !!rig?.sectWorkActive && rig.sectWorkTargetKey === stTarget.targetKey;
          const pctVal = isWorkingNow ? Math.max(0, Math.min(100, rig?.sectWorkPct ?? stTarget.pct)) : stTarget.pct;
          const remVal = isWorkingNow ? Math.max(0, rig?.sectWorkRemSec ?? stTarget.remSec) : stTarget.remSec;
          if (stTarget.kind === 'deliver') {
            deliverPos = { x: stTarget.x, z: stTarget.z, inRange: stTarget.inRange };
          }
          nearbyTarget = {
            name: stTarget.fullLabel,
            icon: stTarget.icon,
            hp: pctVal,
            maxHp: 100,
            isBoss: false,
            isProgress: true,
            remSec: remVal,
            subText:
              stTarget.kind === 'deliver'
                ? stTarget.inRange
                  ? 'ถึงคลังแล้ว!'
                  : `แบก x${stTarget.nodeHp ?? 1} · ห่าง ${stTarget.dist.toFixed(1)} ม.`
                : stTarget.nodeHp != null
                ? `เหลือ ${stTarget.nodeHp}`
                : undefined,
          };
          if (stTarget.inRange || isWorkingNow) {
            workAction = {
              kind: stTarget.kind,
              icon: stTarget.icon,
              label: stTarget.actionLabel,
              fullLabel: stTarget.fullLabel,
              color: stTarget.color,
              active: isWorkingNow,
              pct: pctVal,
              remSec: remVal,
            };
          }
        }
      }
    }

    const voidMidZ = this.world.yardStartJ - 4.5;
    const onTrainYard = locKind === 'sect' && hz >= voidMidZ;
    let edgeJump: ManualControlHudState['edgeJump'] = null;
    if (mcState.crossLeap) {
      edgeJump = {
        id: 'crossing',
        label: mcState.crossLeap.label,
        shortLabel: 'กำลังข้าม',
        icon: '💨',
        locked: false,
        crossing: true,
      };
    } else if (
      locKind !== 'abyss' &&
      !mcState.warpCast &&
      !md.ko &&
      !this.sect.isDiscipleRitualLocked(mv) &&
      !mv.carry &&
      !mcState.workActive &&
      mcState.jumpY <= 0.06 &&
      mcState.jumpT <= 0.06
    ) {
      const match = this.sect.resolveManualEdgeJump(hx, hz, locKind, zoneIdx, onTrainYard, 0.92);
      if (match) {
        edgeJump = {
          id: match.pt.id,
          label: match.pt.label,
          shortLabel: match.pt.shortLabel,
          icon: match.pt.icon,
          locked: match.pt.locked,
          lockReason: match.pt.lockReason,
          crossing: false,
        };
      }
    }

    return {
      locKind,
      zoneIdx,
      hx,
      hz,
      groundY,
      visible3d,
      rangeInfo,
      chargeReady,
      targetDist,
      inRange,
      targetIsBoss,
      nearbyTarget,
      workAction,
      edgeJump,
      onTrainYard,
      deliverPos,
    };
  }

  private updateManualRangeRing(): void {
    const st = this.resolveManualRangeStatus();
    if (!st || !st.visible3d) {
      this.manualRangeGrp.visible = false;
      for (let i = 0; i < this.manualEdgeBeacons.length; i++) {
        this.manualEdgeBeacons[i].grp.visible = false;
      }
      return;
    }
    this.manualRangeGrp.visible = true;
    this.manualRangeGrp.position.set(st.hx, st.groundY + 0.025, st.hz);
    const isCarrying = !!st.deliverPos;
    const isCloseEdge =
      !isCarrying && !!st.edgeJump && !st.edgeJump.crossing && (st.locKind === 'sect' || !st.inRange);
    const isCloseWork =
      !isCloseEdge &&
      (st.locKind === 'sect' || (st.locKind === 'abyss' && !st.inRange)) &&
      !!st.workAction;
    const r = isCarrying
      ? st.deliverPos!.inRange
        ? 1.55
        : 0.78
      : isCloseEdge
      ? 0.92
      : isCloseWork
      ? st.workAction?.kind === 'job' || st.workAction?.kind === 'proc'
        ? 1.45
        : 1.15
      : st.rangeInfo.effectiveRange;
    this.manualRangeOuter.scale.set(r, 1, r);
    this.manualRangeInner.scale.set(r, 1, r);

    if (!isCarrying && !isCloseEdge && !isCloseWork && st.chargeReady && st.rangeInfo.chargedRange > r + 0.02) {
      const cr = st.rangeInfo.chargedRange;
      this.manualRangeCharged.visible = true;
      this.manualRangeCharged.scale.set(cr, 1, cr);
    } else {
      this.manualRangeCharged.visible = false;
    }

    if (isCarrying) {
      this.manualRangeOuter.material.color.setHex(st.deliverPos!.inRange ? 0x22c55e : 0xfbbf24);
      this.manualRangeOuter.material.opacity = st.deliverPos!.inRange ? 0.72 : 0.48;
      this.manualRangeInner.material.color.setHex(st.deliverPos!.inRange ? 0x4ade80 : 0xfde047);
      this.manualRangeInner.material.opacity = st.deliverPos!.inRange ? 0.1 : 0.06;
    } else if (isCloseEdge) {
      if (st.edgeJump?.locked) {
        this.manualRangeOuter.material.color.setHex(0xf87171);
        this.manualRangeOuter.material.opacity = 0.62;
        this.manualRangeInner.material.color.setHex(0xef4444);
        this.manualRangeInner.material.opacity = 0.08;
      } else {
        this.manualRangeOuter.material.color.setHex(0x38f2d8);
        this.manualRangeOuter.material.opacity = 0.72;
        this.manualRangeInner.material.color.setHex(0x67e8f9);
        this.manualRangeInner.material.opacity = 0.1;
      }
    } else if (st.inRange || isCloseWork) {
      this.manualRangeOuter.material.color.setHex(0x22c55e);
      this.manualRangeOuter.material.opacity = 0.62;
      this.manualRangeInner.material.color.setHex(0x4ade80);
      this.manualRangeInner.material.opacity = 0.085;
    } else if (st.chargeReady) {
      this.manualRangeOuter.material.color.setHex(0xf59e0b);
      this.manualRangeOuter.material.opacity = 0.52;
      this.manualRangeInner.material.color.setHex(0xfbbf24);
      this.manualRangeInner.material.opacity = 0.065;
    } else {
      this.manualRangeOuter.material.color.setHex(0x38bdf8);
      this.manualRangeOuter.material.opacity = 0.4;
      this.manualRangeInner.material.color.setHex(0x38bdf8);
      this.manualRangeInner.material.opacity = 0.045;
    }

    const tPulse = this.world.atime;
    if (st.deliverPos && this.manualEdgeBeacons.length > 0) {
      // Show glowing golden beacon right at the Warehouse / Factory drop-off spot
      const b0 = this.manualEdgeBeacons[0];
      const dp = st.deliverPos;
      const wave = 0.5 + 0.5 * Math.sin(tPulse * 5.2);
      b0.grp.visible = true;
      b0.grp.position.set(dp.x, st.groundY + 0.04, dp.z);
      b0.grp.rotation.y = Math.atan2(dp.x - st.hx, dp.z - st.hz);
      const sc = dp.inRange ? 1.42 + wave * 0.1 : 1.25 + wave * 0.08;
      b0.grp.scale.set(sc, 1, sc);
      b0.ring.material.color.setHex(dp.inRange ? 0x4ade80 : 0xfbbf24);
      b0.ring.material.opacity = 0.88;
      b0.pulse.material.color.setHex(dp.inRange ? 0x86efac : 0xfde047);
      b0.pulse.material.opacity = 0.22 + wave * 0.14;
      b0.arrow.material.color.setHex(0xfef08a);
      b0.arrow.material.opacity = 0.92;
      b0.arrow.position.z = -0.78 - wave * 0.12;
      for (let i = 1; i < this.manualEdgeBeacons.length; i++) {
        this.manualEdgeBeacons[i].grp.visible = false;
      }
      return;
    }

    // Update 3D glowing island-edge jump-point beacons on the current island
    const edgePts =
      st.locKind === 'abyss' || this.world.manualControl.crossLeap || this.world.manualControl.warpCast
        ? []
        : this.sect.getManualEdgeJumpPoints(st.locKind, st.zoneIdx, st.onTrainYard);
    for (let i = 0; i < this.manualEdgeBeacons.length; i++) {
      const beacon = this.manualEdgeBeacons[i];
      const pt = edgePts[i];
      if (!pt) {
        beacon.grp.visible = false;
        continue;
      }
      beacon.grp.visible = true;
      beacon.grp.position.set(pt.x, pt.y + 0.036, pt.z);
      beacon.grp.rotation.y = pt.yaw;
      const isNear = st.edgeJump?.id === pt.id && !st.edgeJump.crossing;
      const wave = 0.5 + 0.5 * Math.sin(tPulse * (isNear ? 6.5 : 3.2) + i * 1.3);
      const sc = isNear ? 1.12 + wave * 0.08 : 0.96 + wave * 0.04;
      beacon.grp.scale.set(sc, 1, sc);
      if (pt.locked) {
        beacon.ring.material.color.setHex(0xf87171);
        beacon.ring.material.opacity = isNear ? 0.8 : 0.45;
        beacon.pulse.material.color.setHex(0xef4444);
        beacon.pulse.material.opacity = 0.14 + wave * 0.08;
        beacon.arrow.material.color.setHex(0xfca5a5);
        beacon.arrow.material.opacity = isNear ? 0.85 : 0.45;
      } else if (isNear) {
        beacon.ring.material.color.setHex(0xfde047);
        beacon.ring.material.opacity = 0.92;
        beacon.pulse.material.color.setHex(0x67e8f9);
        beacon.pulse.material.opacity = 0.28 + wave * 0.16;
        beacon.arrow.material.color.setHex(0xfef08a);
        beacon.arrow.material.opacity = 0.95;
      } else {
        beacon.ring.material.color.setHex(0x38f2d8);
        beacon.ring.material.opacity = 0.65;
        beacon.pulse.material.color.setHex(0x67e8f9);
        beacon.pulse.material.opacity = 0.14 + wave * 0.1;
        beacon.arrow.material.color.setHex(0xa5f3fc);
        beacon.arrow.material.opacity = 0.72;
      }
      beacon.arrow.position.z = 0.68 + wave * 0.12;
    }
  }

  private fmtCompactNum(n: number): string {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 10_000 ? 0 : 1).replace(/\.0$/, '')}K`;
    return `${Math.round(n)}`;
  }

  private setPooledActPop(
    slotIdx: number,
    sx: number,
    sy: number,
    text: string,
    isAtk: boolean,
    scale: number,
    opacity: number
  ): number {
    let slot = this.actPopPool[slotIdx];
    if (!slot) {
      const el = document.createElement('div');
      el.className = 'actPop';
      this.labelRoot.appendChild(el);
      slot = {
        el,
        lastText: '',
        lastAtk: false,
        lastOp: '',
        active: false,
      };
      this.actPopPool.push(slot);
    }
    if (slot.lastText !== text) {
      slot.lastText = text;
      slot.el.textContent = text;
    }
    if (slot.lastAtk !== isAtk) {
      slot.lastAtk = isAtk;
      slot.el.classList.toggle('isAtk', isAtk);
    }
    const opStr = opacity.toFixed(2);
    if (slot.lastOp !== opStr) {
      slot.lastOp = opStr;
      slot.el.style.opacity = opStr;
    }
    if (!slot.active) {
      slot.active = true;
      slot.el.style.display = 'block';
    }
    slot.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%) scale(${scale.toFixed(2)})`;
    return slotIdx + 1;
  }

  private fmtShortHealSec(sec: number): string {
    const t = Math.max(1, Math.ceil(sec));
    if (t < 60) return `${t}วิ`;
    const m = Math.floor(t / 60);
    const s = t % 60;
    if (m < 10 && s > 0) return `${m}น${s}`;
    if (m < 60) return `${m}น`;
    const h = Math.floor(m / 60);
    return `${h}ชม`;
  }

  private snapBarWidth(el: HTMLDivElement, pct: string): void {
    el.style.transition = 'none';
    el.style.width = pct;
    this._snapResetEls.push(el);
    if (!this._snapResetScheduled) {
      this._snapResetScheduled = true;
      requestAnimationFrame(() => {
        this._snapResetScheduled = false;
        const list = this._snapResetEls;
        for (let i = 0; i < list.length; i++) {
          list[i].style.transition = '';
        }
        list.length = 0;
      });
    }
  }

  private acquireLabelSlotIdx(
    ownerKey: string,
    activeKeys: Set<string>,
    usedIndices: Set<number>
  ): number {
    for (let i = 0; i < this.labelPool.length; i++) {
      if (!usedIndices.has(i) && this.labelPool[i].ownerKey === ownerKey) {
        return i;
      }
    }
    for (let i = 0; i < this.labelPool.length; i++) {
      const s = this.labelPool[i];
      if (!usedIndices.has(i) && (!s.active || !activeKeys.has(s.ownerKey))) {
        return i;
      }
    }
    return this.labelPool.length;
  }

  private setPooledLabel(
    ownerKey: string,
    activeKeys: Set<string>,
    usedIndices: Set<number>,
    sx: number,
    sy: number,
    lvText: string,
    cpText: string,
    icon: string,
    name: string,
    color: string,
    isMaster: boolean,
    hpCur: number | null,
    hpMax: number | null,
    showHpNum: boolean,
    lblScale = 1,
    taskProgress?: { pct: number; remSec?: number; label: string; color: string },
    fatigue?: { cur: number; max: number; state: number },
    showTicks = true,
    hpLvNum = '',
    expPct: number | null = null,
    breakReady = false,
    isVillager = false,
    isFollowed = false,
    hpTimeText = '',
    chargeCur = 0,
    chargeMax = 0,
    chargePct = 0,
    isChargingHold = false,
    isChargeUnleashing = false
  ): void {
    const slotIdx = this.acquireLabelSlotIdx(ownerKey, activeKeys, usedIndices);
    usedIndices.add(slotIdx);
    let slot = this.labelPool[slotIdx];
    if (!slot) {
      const el = document.createElement('div');
      el.className = 'actorLbl';
      const top = document.createElement('div');
      top.className = 'actorTop';
      const lvEl = document.createElement('span');
      lvEl.className = 'actorLv';
      const cpEl = document.createElement('span');
      cpEl.className = 'actorCp';
      const iconEl = document.createElement('span');
      iconEl.className = 'actorIcon';
      const nameEl = document.createElement('span');
      nameEl.className = 'actorName';
      top.appendChild(lvEl);
      top.appendChild(cpEl);
      top.appendChild(iconEl);
      top.appendChild(nameEl);
      const hpWrapEl = document.createElement('div');
      hpWrapEl.className = 'actorHpWrap';
      const hpNumEl = document.createElement('div');
      hpNumEl.className = 'actorHpNum';
      const hpRowEl = document.createElement('div');
      hpRowEl.className = 'actorHpRow';
      const hpLvRingEl = document.createElement('div');
      hpLvRingEl.className = 'actorLvRing';
      const hpLvInnerEl = document.createElement('span');
      hpLvInnerEl.className = 'actorLvInner';
      hpLvRingEl.appendChild(hpLvInnerEl);
      const hpBarsColEl = document.createElement('div');
      hpBarsColEl.className = 'actorHpBarsCol';
      const hpTrackEl = document.createElement('div');
      hpTrackEl.className = 'actorHpTrack';
      const hpFillEl = document.createElement('div');
      hpFillEl.className = 'actorHpFill';
      hpTrackEl.appendChild(hpFillEl);
      const stackRowEl = document.createElement('div');
      stackRowEl.className = 'actorStackRow';
      const stackFillEl = document.createElement('div');
      stackFillEl.className = 'actorStackFill';
      stackRowEl.appendChild(stackFillEl);
      const stackPips: HTMLDivElement[] = [];
      for (let pi = 0; pi < 7; pi++) {
        const pip = document.createElement('div');
        pip.className = 'actorStackPip';
        stackRowEl.appendChild(pip);
        stackPips.push(pip);
      }
      hpBarsColEl.appendChild(hpTrackEl);
      hpBarsColEl.appendChild(stackRowEl);
      const hpTimeEl = document.createElement('span');
      hpTimeEl.className = 'actorHpTime';
      hpRowEl.appendChild(hpLvRingEl);
      hpRowEl.appendChild(hpBarsColEl);
      hpRowEl.appendChild(hpTimeEl);
      hpWrapEl.appendChild(hpNumEl);
      hpWrapEl.appendChild(hpRowEl);

      const fatWrapEl = document.createElement('div');
      fatWrapEl.className = 'actorFatigueWrap';
      const fatRowEl = document.createElement('div');
      fatRowEl.className = 'actorFatigueRow';
      const fatLvRingEl = document.createElement('div');
      fatLvRingEl.className = 'actorLvRing';
      const fatLvInnerEl = document.createElement('span');
      fatLvInnerEl.className = 'actorLvInner';
      fatLvRingEl.appendChild(fatLvInnerEl);
      const fatTrackEl = document.createElement('div');
      fatTrackEl.className = 'actorFatigueTrack';
      const fatFillEl = document.createElement('div');
      fatFillEl.className = 'actorFatigueFill';
      fatTrackEl.appendChild(fatFillEl);
      fatRowEl.appendChild(fatLvRingEl);
      fatRowEl.appendChild(fatTrackEl);
      fatWrapEl.appendChild(fatRowEl);

      const taskWrapEl = document.createElement('div');
      taskWrapEl.className = 'actorTaskWrap';
      const taskTrackEl = document.createElement('div');
      taskTrackEl.className = 'actorTaskTrack';
      const taskFillEl = document.createElement('div');
      taskFillEl.className = 'actorTaskFill';
      taskTrackEl.appendChild(taskFillEl);
      const taskRow = document.createElement('div');
      taskRow.className = 'actorTaskRow';
      const taskLabelEl = document.createElement('span');
      taskLabelEl.className = 'actorTaskLabel';
      const taskTimeEl = document.createElement('span');
      taskTimeEl.className = 'actorTaskTime';
      taskRow.appendChild(taskLabelEl);
      taskRow.appendChild(taskTimeEl);
      taskWrapEl.appendChild(taskTrackEl);
      taskWrapEl.appendChild(taskRow);

      el.appendChild(taskWrapEl);
      el.appendChild(top);
      el.appendChild(hpWrapEl);
      el.appendChild(fatWrapEl);
      this.labelRoot.appendChild(el);
      slot = {
        ownerKey,
        el,
        lvEl,
        cpEl,
        iconEl,
        nameEl,
        hpWrapEl,
        hpNumEl,
        hpLvRingEl,
        hpLvInnerEl,
        hpTrackEl,
        hpFillEl,
        hpTimeEl,
        stackRowEl,
        stackFillEl,
        stackPips,
        fatWrapEl,
        fatLvRingEl,
        fatLvInnerEl,
        fatTrackEl,
        fatFillEl,
        taskWrapEl,
        taskLabelEl,
        taskTimeEl,
        taskTrackEl,
        taskFillEl,
        lastLv: '',
        lastCp: '',
        lastIcon: '',
        lastName: '',
        lastColor: '',
        lastMaster: false,
        lastVillager: false,
        lastFollowed: false,
        lastHpShow: false,
        lastHpNumShow: false,
        lastHpNum: '',
        lastHpLv: '',
        lastExpDeg: '',
        lastBreakReady: false,
        lastHpPct: '',
        lastHpTime: '',
        lastHpState: 0,
        lastHpTicks: 'none',
        lastStackShow: false,
        lastStackCur: -1,
        lastStackMax: -1,
        lastStackCharging: false,
        lastStackPctKey: '',
        lastFatShow: false,
        lastFatLv: '',
        lastFatExpDeg: '',
        lastFatBreakReady: false,
        lastFatPct: '',
        lastFatState: 0,
        lastFatTicks: 'none',
        lastTaskShow: false,
        lastTaskLabel: '',
        lastTaskTime: '',
        lastTaskPct: '',
        lastTaskColor: '',
        lastTf: '',
        active: false,
      };
      this.labelPool.push(slot);
    }

    const snapWidth = slot.ownerKey !== ownerKey || !slot.active;
    if (slot.ownerKey !== ownerKey) {
      slot.ownerKey = ownerKey;
    }

    if (slot.lastLv !== lvText) {
      slot.lastLv = lvText;
      slot.lvEl.textContent = lvText;
    }
    if (slot.lastCp !== cpText) {
      slot.lastCp = cpText;
      slot.cpEl.textContent = cpText;
    }
    if (slot.lastIcon !== icon) {
      slot.lastIcon = icon;
      slot.iconEl.textContent = icon;
    }
    if (slot.lastName !== name) {
      slot.lastName = name;
      slot.nameEl.textContent = name;
    }
    if (slot.lastColor !== color) {
      slot.lastColor = color;
      slot.nameEl.style.color = color;
    }
    if (slot.lastMaster !== isMaster) {
      slot.lastMaster = isMaster;
      slot.el.classList.toggle('isMaster', isMaster);
    }
    if (slot.lastVillager !== isVillager) {
      slot.lastVillager = isVillager;
      slot.el.classList.toggle('isVillager', isVillager);
    }
    if (slot.lastFollowed !== isFollowed) {
      slot.lastFollowed = isFollowed;
      slot.el.classList.toggle('isFollowed', isFollowed);
    }
    const targetZ = isFollowed ? '16' : isMaster ? '10' : '8';
    if (slot.el.style.zIndex !== targetZ) {
      slot.el.style.zIndex = targetZ;
    }

    const hpShow = hpCur !== null && hpMax !== null && hpMax > 0;
    if (slot.lastHpShow !== hpShow) {
      slot.lastHpShow = hpShow;
      slot.hpWrapEl.style.display = hpShow ? 'flex' : 'none';
    }
    if (hpShow && hpCur !== null && hpMax !== null) {
      const ratio = Math.max(0, Math.min(1, hpCur / hpMax));
      const pct = `${(ratio * 100).toFixed(1)}%`;
      const state = ratio <= 0.25 ? 2 : ratio <= 0.55 ? 1 : 0;
      const ticks = showTicks ? computeHpTickBg(hpMax, 10) : 'none';
      if (slot.lastHpLv !== hpLvNum) {
        slot.lastHpLv = hpLvNum;
        slot.hpLvInnerEl.textContent = hpLvNum;
        slot.hpLvRingEl.style.display = hpLvNum ? 'inline-flex' : 'none';
        slot.hpLvRingEl.classList.toggle('is3Digit', hpLvNum.length >= 3);
      }
      if (hpLvNum) {
        const clampedExp = expPct !== null ? Math.max(0, Math.min(1, expPct)) : 1;
        const expDeg = `${(clampedExp * 360).toFixed(1)}deg`;
        if (slot.lastExpDeg !== expDeg) {
          slot.lastExpDeg = expDeg;
          slot.hpLvRingEl.style.setProperty('--exp-deg', expDeg);
        }
        if (slot.lastBreakReady !== breakReady) {
          slot.lastBreakReady = breakReady;
          slot.hpLvRingEl.classList.toggle('isBreakReady', breakReady);
        }
      }
      if (slot.lastHpTicks !== ticks) {
        slot.lastHpTicks = ticks;
        slot.hpTrackEl.style.setProperty('--hp-ticks', ticks);
      }
      if (slot.lastHpPct !== pct) {
        slot.lastHpPct = pct;
        if (snapWidth) this.snapBarWidth(slot.hpFillEl, pct);
        else slot.hpFillEl.style.width = pct;
      }
      if (slot.lastHpTime !== hpTimeText) {
        slot.lastHpTime = hpTimeText;
        slot.hpTimeEl.textContent = hpTimeText;
        slot.hpTimeEl.style.display = hpTimeText ? 'inline-block' : 'none';
      }
      if (slot.lastHpState !== state) {
        slot.lastHpState = state;
        slot.hpWrapEl.classList.toggle('isWarn', state === 1);
        slot.hpWrapEl.classList.toggle('isCrit', state === 2);
      }
      if (slot.lastHpNumShow !== showHpNum) {
        slot.lastHpNumShow = showHpNum;
        slot.hpNumEl.style.display = showHpNum ? 'block' : 'none';
      }
      if (showHpNum) {
        const txt = `${Math.ceil(hpCur).toLocaleString('en')} / ${Math.ceil(hpMax).toLocaleString('en')}`;
        if (slot.lastHpNum !== txt) {
          slot.lastHpNum = txt;
          slot.hpNumEl.textContent = txt;
        }
      }
      const clampedMax = Math.max(0, Math.min(7, chargeMax));
      const clampedCur = Math.max(0, Math.min(clampedMax, chargeCur));
      const chargingActive = isChargingHold || isChargeUnleashing;
      const clampedPct = isChargeUnleashing ? 1 : isChargingHold ? Math.max(0, Math.min(1, chargePct)) : 0;
      const stackShow = clampedMax > 0;
      if (slot.lastStackShow !== stackShow) {
        slot.lastStackShow = stackShow;
        slot.stackRowEl.style.display = stackShow ? 'flex' : 'none';
      }
      if (stackShow) {
        const pctKey = chargingActive ? `${isChargeUnleashing ? 'u' : 'c'}_${Math.round(clampedPct * 200)}` : 'n';
        if (
          slot.lastStackCur !== clampedCur ||
          slot.lastStackMax !== clampedMax ||
          slot.lastStackCharging !== chargingActive ||
          slot.lastStackPctKey !== pctKey
        ) {
          slot.lastStackCur = clampedCur;
          slot.lastStackMax = clampedMax;
          slot.lastStackCharging = chargingActive;
          slot.lastStackPctKey = pctKey;
          slot.stackRowEl.classList.toggle('isCharging', chargingActive);
          slot.stackRowEl.classList.toggle('isFull', isChargeUnleashing || (chargingActive && clampedPct >= 0.98));
          if (chargingActive) {
            const vis = computeChargeVisual(clampedPct, isChargeUnleashing);
            slot.stackRowEl.style.setProperty('--chg-frac', clampedPct.toFixed(3));
            slot.stackFillEl.style.background = vis.grad;
            slot.stackFillEl.style.boxShadow = `0 0 6px ${vis.glow}`;
          } else {
            slot.stackRowEl.style.setProperty('--chg-frac', '0');
            slot.stackFillEl.style.background = '';
            slot.stackFillEl.style.boxShadow = '';
          }
          for (let pi = 0; pi < slot.stackPips.length; pi++) {
            const pip = slot.stackPips[pi];
            if (pi < clampedMax) {
              pip.style.display = 'block';
              pip.classList.toggle('isOn', !chargingActive && pi < clampedCur);
            } else {
              pip.style.display = 'none';
            }
          }
        }
      }
    }

    const fatShow = !!fatigue && fatigue.max > 0;
    if (slot.lastFatShow !== fatShow) {
      slot.lastFatShow = fatShow;
      slot.fatWrapEl.style.display = fatShow ? 'flex' : 'none';
    }
    if (fatShow && fatigue) {
      const ratio = Math.max(0, Math.min(1, fatigue.cur / fatigue.max));
      const pctStr = `${(ratio * 100).toFixed(1)}%`;
      const ticks = showTicks ? computeHpTickBg(fatigue.max, 6) : 'none';
      if (slot.lastFatLv !== hpLvNum) {
        slot.lastFatLv = hpLvNum;
        slot.fatLvInnerEl.textContent = hpLvNum;
        slot.fatLvRingEl.style.display = hpLvNum ? 'inline-flex' : 'none';
        slot.fatLvRingEl.classList.toggle('is3Digit', hpLvNum.length >= 3);
      }
      if (hpLvNum) {
        const clampedExp = expPct !== null ? Math.max(0, Math.min(1, expPct)) : 0;
        const expDeg = `${(clampedExp * 360).toFixed(1)}deg`;
        if (slot.lastFatExpDeg !== expDeg) {
          slot.lastFatExpDeg = expDeg;
          slot.fatLvRingEl.style.setProperty('--exp-deg', expDeg);
        }
        if (slot.lastFatBreakReady !== breakReady) {
          slot.lastFatBreakReady = breakReady;
          slot.fatLvRingEl.classList.toggle('isBreakReady', breakReady);
        }
      }
      if (slot.lastFatTicks !== ticks) {
        slot.lastFatTicks = ticks;
        slot.fatTrackEl.style.setProperty('--fat-ticks', ticks);
      }
      if (slot.lastFatPct !== pctStr) {
        slot.lastFatPct = pctStr;
        if (snapWidth) this.snapBarWidth(slot.fatFillEl, pctStr);
        else slot.fatFillEl.style.width = pctStr;
      }
      if (slot.lastFatState !== fatigue.state) {
        slot.lastFatState = fatigue.state;
        slot.fatWrapEl.classList.toggle('isMid', fatigue.state === 1);
        slot.fatWrapEl.classList.toggle('isHigh', fatigue.state === 2);
        slot.fatWrapEl.classList.toggle('isRest', fatigue.state === 3);
      }
    }

    const taskShow = !!taskProgress;
    if (slot.lastTaskShow !== taskShow) {
      slot.lastTaskShow = taskShow;
      slot.taskWrapEl.style.display = taskShow ? 'flex' : 'none';
    }
    if (taskProgress) {
      const pctStr = `${Math.max(2, Math.min(100, taskProgress.pct))}%`;
      const timeStr =
        taskProgress.remSec != null && taskProgress.remSec > 0
          ? `${Math.max(1, Math.ceil(taskProgress.remSec))}วิ`
          : `${taskProgress.pct}%`;
      if (slot.lastTaskLabel !== taskProgress.label) {
        slot.lastTaskLabel = taskProgress.label;
        slot.taskLabelEl.textContent = taskProgress.label;
      }
      if (slot.lastTaskTime !== timeStr) {
        slot.lastTaskTime = timeStr;
        slot.taskTimeEl.textContent = timeStr;
      }
      if (slot.lastTaskPct !== pctStr) {
        slot.lastTaskPct = pctStr;
        if (snapWidth) this.snapBarWidth(slot.taskFillEl, pctStr);
        else slot.taskFillEl.style.width = pctStr;
      }
      if (slot.lastTaskColor !== taskProgress.color) {
        slot.lastTaskColor = taskProgress.color;
        slot.taskFillEl.style.background = taskProgress.color;
      }
    }

    if (!slot.active) {
      slot.active = true;
      slot.el.style.display = 'flex';
    }
    const qx = Math.round(sx * 2) * 0.5;
    const qy = Math.round(sy * 2) * 0.5;
    const tf = `translate3d(${qx}px, ${qy}px, 0) translate(-50%, -100%) scale(${lblScale.toFixed(2)})`;
    if (slot.lastTf !== tf) {
      slot.lastTf = tf;
      slot.el.style.transform = tf;
    }
  }

  private updateActorLabels(rawDt = 0.016): void {
    const usedLabelIndices = this._usedLabelIndices;
    usedLabelIndices.clear();
    const usedHpIndices = this._usedHpIndices;
    usedHpIndices.clear();
    let actPopUsed = 0;
    const vw = this._fw || this.container.clientWidth || window.innerWidth;
    const vh = this._fh || this.container.clientHeight || window.innerHeight;
    const zoomR = this.getZoomOutRatio();
    const lblScale = this.getUiLabelScale();

    const viewIsland = this.sect.v;
    const isViewingSect = viewIsland === 0;
    const isViewingMonster = viewIsland === 1;
    const isViewingTower = viewIsland === 2;
    const isViewingAbyss = viewIsland === 3;
    let focusMonsterZone = -1;
    if (isViewingMonster) {
      let bestD = 9.5;
      for (let zi = 0; zi < this.sect.IS.length; zi++) {
        const ip = this.sect.IS[zi].p;
        const d = Math.hypot(this.panX - ip[0], this.panZ - ip[2]);
        if (d < bestD) {
          bestD = d;
          focusMonsterZone = zi;
        }
      }
    }

    // Detect hovered actor (only on the currently viewed island) for on-demand details & pointer cursor
    let hoveredKey = '';
    if (this.run && this.hoverActive) {
      if (this.canvasRect.width <= 0) {
        const r = this.renderer.domElement.getBoundingClientRect();
        this.canvasRect.left = r.left;
        this.canvasRect.top = r.top;
        this.canvasRect.width = r.width;
        this.canvasRect.height = r.height;
      }
      const rect = this.canvasRect;
      const hx = this.hoverX;
      const hy = this.hoverY;
      const lx = hx - rect.left;
      const ly = hy - rect.top;
      let bestDist = 32;
      if (isViewingSect && this.sect.MA.grp.visible) {
        const mp = this.sect.MA.grp.position;
        this._proj.set(mp.x, mp.y + 0.04, mp.z).project(this.cam);
        this._proj2.set(mp.x, mp.y + 1.08, mp.z).project(this.cam);
        if (this._proj.z >= -1 && this._proj.z <= 1) {
          const ax = ((this._proj.x + 1) / 2) * rect.width + rect.left;
          const ay = ((1 - this._proj.y) / 2) * rect.height + rect.top;
          const bx = ((this._proj2.x + 1) / 2) * rect.width + rect.left;
          const by = ((1 - this._proj2.y) / 2) * rect.height + rect.top;
          const dd = this.pointSegDist(hx, hy, ax, ay, bx, by);
          if (dd <= bestDist) {
            bestDist = dd;
            hoveredKey = 'master';
          }
        }
      }
      const tpHover = this.sect.towerPagoda?.position;
      for (let i = 0; i < this.world.vs.length; i++) {
        const v = this.world.vs[i];
        const p = v.av2?.grp.visible ? v.av2.grp.position : v.av2?.lod?.visible ? v.av2.lod.position : v.m.position;
        const dArenaH = tpHover ? Math.hypot(p.x - tpHover[0], p.z - tpHover[2]) : 99;
        const rawTowerJumpVis = !!(v.hold && (v.towerJumpRet || v.towerJumpIn)) && (v.m.visible || !!v.av2?.grp.visible || !!v.av2?.lod?.visible);
        const onTowerJumpVis = rawTowerJumpVis && (isViewingTower ? dArenaH <= 7.8 : isViewingSect && dArenaH > 6.5);
        const onSectVis = isViewingSect && !rawTowerJumpVis && (!v.hold || !!v.raidWarp || (!!v.riftExit && v.riftExit.destSt !== 'raid') || !!v.towerOnSect) && (v.m.visible || !!v.av2?.grp.visible || !!v.av2?.lod?.visible);
        const onRaidVis = isViewingMonster && !rawTowerJumpVis && !!(v.hold && !v.raidWarp && !(v.riftExit && v.riftExit.destSt !== 'raid') && v.sx && (v.sx.st === 'raid' || !!v.retWarp));
        const onTowerVis = isViewingTower && !rawTowerJumpVis && !!(v.hold && !v.towerOnSect && v.sx?.st === 'tower');
        const onAbyssVis = isViewingAbyss && !!(v.hold && v.sx?.st === 'abyss');
        if (!onTowerJumpVis && !onSectVis && !onRaidVis && !onTowerVis && !onAbyssVis) continue;
        this._proj.set(p.x, p.y + 0.04, p.z).project(this.cam);
        this._proj2.set(p.x, p.y + 1.05, p.z).project(this.cam);
        if (this._proj.z < -1 || this._proj.z > 1) continue;
        const ax = ((this._proj.x + 1) / 2) * rect.width + rect.left;
        const ay = ((1 - this._proj.y) / 2) * rect.height + rect.top;
        const bx = ((this._proj2.x + 1) / 2) * rect.width + rect.left;
        const by = ((1 - this._proj2.y) / 2) * rect.height + rect.top;
        const dd = this.pointSegDist(hx, hy, ax, ay, bx, by);
        if (dd <= bestDist) {
          bestDist = dd;
          hoveredKey = `v_${i}`;
        }
      }
      if (!hoveredKey && this.lastLabelHits.length > 0) {
        let bestLblDist = Infinity;
        for (let i = 0; i < this.lastLabelHits.length; i++) {
          const hb = this.lastLabelHits[i];
          if (lx >= hb.x1 - 4 && lx <= hb.x2 + 4 && ly >= hb.y1 - 4 && ly <= hb.y2 + 4) {
            const dd = Math.hypot(lx - hb.cx, ly - hb.cy);
            if (dd < bestLblDist) {
              bestLblDist = dd;
              hoveredKey = hb.actorKey;
            }
          }
        }
      }
    }
    const nextCursor = this.run && this.hoverActive && hoveredKey ? 'pointer' : '';
    if (this.lastCursor !== nextCursor) {
      this.lastCursor = nextCursor;
      this.renderer.domElement.style.cursor = nextCursor;
    }
    this.lastLabelHits.length = 0;

    // Hall Banner & Selected Building Popup (hidden when viewing another island)
    let showHall = this.run && isViewingSect && this.sect.hall.visible && this.selectedBuilding?.key !== 'hall' && this.labelMode !== 'off' && zoomR < 1.56;
    if (showHall) {
      this._proj.set(this.world.BX, 1.66, this.world.BZ).project(this.cam);
      const sx = (this._proj.x + 1) * 0.5 * vw;
      const sy = (1 - this._proj.y) * 0.5 * vh;
      if (!this.isInCameraView(sx, sy, vw, vh)) {
        showHall = false;
      } else {
        const sectLv = this.sect.getSectLevelBuffs().lv;
        const claimable = this.sect.getSectClaimableCount();
        const hallTxt =
          claimable > 0
            ? `🏯 ตำหนักสำนัก · Lv.${sectLv} 🎁${claimable}`
            : `🏯 ตำหนักสำนัก · Lv.${sectLv}`;
        if (this.hallLastText !== hallTxt) {
          this.hallLastText = hallTxt;
          this.hallLabelEl.textContent = hallTxt;
        }
        const hasReady = claimable > 0;
        if (this.hallLastReady !== hasReady) {
          this.hallLastReady = hasReady;
          this.hallLabelEl.classList.toggle('hasReady', hasReady);
        }
        if (!this.hallLabelVisible) {
          this.hallLabelVisible = true;
          this.hallLabelEl.style.display = 'block';
        }
        const tf = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%) scale(${lblScale.toFixed(2)})`;
        if (this.hallLastTf !== tf) {
          this.hallLastTf = tf;
          this.hallLabelEl.style.transform = tf;
        }
      }
    }
    if (!showHall && this.hallLabelVisible) {
      this.hallLabelVisible = false;
      this.hallLabelEl.style.display = 'none';
    }

    const sb = this.run ? this.selectedBuilding : null;
    let showBld = false;
    if (sb) {
      if (sb.b) {
        if (sb.b.dead) {
          this.selectedBuilding = null;
        } else if (sb.b.t === 46) {
          const info = this.getPersonalHouseLabel(sb.b);
          sb.title = info.title;
          sb.sub = info.sub;
          sb.y = this.world.getBuildingTopY(sb.b);
        } else {
          const meta = BUILDING_INFO[sb.b.t];
          const showLv = (FN(sb.b.t) || sb.b.t >= 35 || sb.b.l > 1) && sb.b.t !== 26 && sb.b.t !== 28;
          sb.title = meta ? `${meta.n}${showLv ? ` Lv.${sb.b.l}` : ''}` : sb.title;
          sb.y = this.world.getBuildingTopY(sb.b);
        }
      } else if (sb.node) {
        const n = sb.node;
        const srcSub =
          n.t === 0
            ? 'โรงเลื่อยโบราณ · ผลิต 🪵 ไม้'
            : n.t === 1
            ? 'โรงตัดหินโบราณ · ผลิต 🪨 หิน'
            : n.t === 3
            ? 'บ่อปั้นดินโบราณ · ผลิต 🟤 ดิน'
            : n.t === 4
            ? 'โรงกังหันน้ำโบราณ · ผลิต 💧 น้ำ'
            : 'แปลงปลูกผัก · ผลิต 🥬 เสบียง';
        sb.sub =
          n.hp > 0
            ? srcSub
            : `กำลังเติมวัตถุดิบ · เหลือ ${Math.max(1, Math.ceil(n.re / 0.36))} วิ`;
        sb.y = n.t === 0 ? 0.84 : n.t === 4 ? 0.88 : 0.72;
      } else if (sb.bossZoneIdx != null) {
        const b = this.sect.bms[sb.bossZoneIdx];
        const hp = this.sect.bossHP[sb.bossZoneIdx]?.[0]?.hp ?? 0;
        if (!b || !b.visible || hp <= 0) {
          this.selectedBuilding = null;
        } else {
          const zone = this.sect.IS[sb.bossZoneIdx];
          const zMul = this.sect.st.m[sb.bossZoneIdx] || 1;
          const bossCp = getEternalEnemyCp({ maxHp: (zone?.hp || 1) * zMul, atk: (zone?.atk || 1) * zMul, def: 0 });
          sb.x = b.position.x;
          sb.y = b.position.y + 1.95;
          sb.z = b.position.z;
          sb.sub = `${zone?.lr || ''} · ⚡${this.fmtCompactNum(bossCp)} · HP ${Math.ceil(hp).toLocaleString('en')}`;
        }
      } else if (sb.minionInfo) {
        const { z, k } = sb.minionInfo;
        const m = this.sect.mnm.find((x) => x.userData.i === z && x.userData.k === k);
        const hp = this.sect.MN[z]?.[k]?.hp ?? 0;
        if (!m || !m.visible || hp <= 0) {
          this.selectedBuilding = null;
        } else {
          const zone = this.sect.IS[z];
          const zMul = this.sect.st.m[z] || 1;
          const mnState = this.sect.MN[z]?.[k];
          const mnMeta = getRaidMinionTierMeta(mnState?.grade, k);
          const mnMaxHp = (mnState?.mh || zone?.mhp || 1) * zMul;
          const mnCp = getEternalEnemyCp({
            maxHp: mnMaxHp,
            atk: (zone?.matk || 1) * mnMeta.atkMul * zMul,
            def: (18 + z * 20) * mnMeta.defMul * zMul,
          });
          sb.x = m.position.x;
          sb.y = m.position.y + 0.95;
          sb.z = m.position.z;
          sb.sub = `⚡${this.fmtCompactNum(mnCp)} · HP ${Math.ceil(hp).toLocaleString('en')}`;
        }
      }

      const sbMatchesZone =
        sb.bossZoneIdx != null || sb.minionInfo != null
          ? isViewingMonster
          : isViewingSect;
      if (this.selectedBuilding && sbMatchesZone) {
        this._proj.set(sb.x, sb.y, sb.z).project(this.cam);
        const sx = (this._proj.x + 1) * 0.5 * vw;
        const sy = (1 - this._proj.y) * 0.5 * vh;
        if (this.isInCameraView(sx, sy, vw, vh)) {
          showBld = true;
          if (this.bldLastTitle !== sb.title) {
            this.bldLastTitle = sb.title;
            this.bldTitleEl.textContent = sb.title;
          }
          if (this.bldLastSub !== sb.sub) {
            this.bldLastSub = sb.sub;
            this.bldSubEl.textContent = sb.sub;
          }
          const isSectNormalView = this.sect.v !== 1 && Boolean(sb.b);
          const showSmithy = isSectNormalView && sb.b?.t === 38;
          const showWarehouse =
            isSectNormalView && (sb.b?.t === 4 || sb.b?.t === 35 || sb.b?.t === 36);
          const showActs = showSmithy || showWarehouse;
          this.bldSmithyBtn.style.display = showSmithy ? 'inline-flex' : 'none';
          this.bldWarehouseBtn.style.display = showWarehouse ? 'inline-flex' : 'none';
          if (this.bldActsVisible !== showActs) {
            this.bldActsVisible = showActs;
            this.bldActsEl.style.display = showActs ? 'flex' : 'none';
          }
          if (!this.bldLabelVisible) {
            this.bldLabelVisible = true;
            this.bldLabelEl.style.display = 'flex';
          }
          const tf = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%) scale(${lblScale.toFixed(2)})`;
          if (this.bldLastTf !== tf) {
            this.bldLastTf = tf;
            this.bldLabelEl.style.transform = tf;
          }
        }
      }
    }
    if (!showBld && this.bldLabelVisible) {
      this.bldLabelVisible = false;
      this.bldLabelEl.style.display = 'none';
    }

    // Active 3D construction progress badge above scaffold on Sect Island
    const activeBuild = this.run && isViewingSect && this.labelMode !== 'off' && zoomR < 1.52 ? this.world.getActiveBuildProgress() : null;
    let showBuildJob = false;
    if (activeBuild) {
      this._proj.set(activeBuild.x, 1.14, activeBuild.z).project(this.cam);
      const sx = (this._proj.x + 1) * 0.5 * vw;
      const sy = (1 - this._proj.y) * 0.5 * vh;
      if (this.isInCameraView(sx, sy, vw, vh)) {
        showBuildJob = true;
        const remTxt = activeBuild.remSec > 0 ? ` (${Math.max(1, Math.ceil(activeBuild.remSec))}วิ)` : '';
        const txt = `🔨 ${activeBuild.upgrade ? 'อัปเกรด' : 'สร้าง'} ${activeBuild.title} · ${activeBuild.pct}%${remTxt}`;
        const pctStr = `${activeBuild.pct}%`;
        if (this.buildJobLastTitle !== txt) {
          this.buildJobLastTitle = txt;
          this.buildJobTitleEl.textContent = txt;
        }
        if (this.buildJobLastPct !== pctStr) {
          this.buildJobLastPct = pctStr;
          this.buildJobFillEl.style.width = pctStr;
        }
        if (!this.buildJobVisible) {
          this.buildJobVisible = true;
          this.buildJobEl.style.display = 'flex';
        }
        const tf = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%) scale(${lblScale.toFixed(2)})`;
        if (this.buildJobLastTf !== tf) {
          this.buildJobLastTf = tf;
          this.buildJobEl.style.transform = tf;
        }
      }
    }
    if (!showBuildJob && this.buildJobVisible) {
      this.buildJobVisible = false;
      this.buildJobEl.style.display = 'none';
    }

    // Active 3D Traveling Merchant progress badge (warp / walk / inspecting & buying loading bar)
    const mn =
      this.run && isViewingSect && this.labelMode !== 'off' && zoomR < 1.72
        ? this.world.merchantNpc
        : null;
    let showMerchantJob = false;
    if (mn && mn.m.visible) {
      this._proj.set(mn.m.position.x, mn.m.position.y + 0.68, mn.m.position.z).project(this.cam);
      const sx = (this._proj.x + 1) * 0.5 * vw;
      const sy = (1 - this._proj.y) * 0.5 * vh;
      if (this.isInCameraView(sx, sy, vw, vh)) {
        showMerchantJob = true;
        let txt = '';
        let pct = 0;
        if (mn.phase === 'portal_in') {
          pct = Math.max(8, Math.min(100, Math.round((mn.t / 1.08) * 100)));
          txt = `🌀 ${mn.name} เปิดประตูมิติ · ${pct}%`;
        } else if (mn.phase === 'walk_in') {
          const remD = Math.hypot(mn.tx - mn.m.position.x, mn.tz - mn.m.position.z);
          pct = Math.max(5, Math.min(98, Math.round((1 - remD / Math.max(0.25, mn.walkDist)) * 100)));
          txt = `🧳 ${mn.name} เดินเข้าร้าน · ${pct}%`;
        } else if (mn.phase === 'browse') {
          const dur = Math.max(1, mn.browseDur || 6);
          const frac = Math.max(0, Math.min(1, mn.browseElapsed / dur));
          pct = Math.round(frac * 100);
          const remSec = Math.max(1, Math.ceil(dur - mn.browseElapsed));
          txt =
            frac >= 0.65
              ? `🪙 ${mn.name} กำลังจ่ายเงิน (${remSec}วิ) · ${pct}%`
              : `🛍️ ${mn.name} กำลังซื้อสินค้า (${remSec}วิ) · ${pct}%`;
        } else if (mn.phase === 'walk_out') {
          const remD = Math.hypot(mn.tx - mn.m.position.x, mn.tz - mn.m.position.z);
          pct = Math.max(5, Math.min(98, Math.round((1 - remD / Math.max(0.25, mn.walkDist)) * 100)));
          txt = `🧳 ${mn.name} กลับขอบเกาะ · ${pct}%`;
        } else {
          pct = Math.max(10, Math.min(100, Math.round((mn.t / 1.18) * 100)));
          txt = `🌀 ${mn.name} กระโดดเข้าประตูมิติ · ${pct}%`;
        }
        const pctStr = `${pct}%`;
        if (this.merchantJobLastTitle !== txt) {
          this.merchantJobLastTitle = txt;
          this.merchantJobTitleEl.textContent = txt;
        }
        if (this.merchantJobLastPct !== pctStr) {
          this.merchantJobLastPct = pctStr;
          this.merchantJobFillEl.style.width = pctStr;
        }
        if (!this.merchantJobVisible) {
          this.merchantJobVisible = true;
          this.merchantJobEl.style.display = 'flex';
        }
        const tf = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%) scale(${lblScale.toFixed(2)})`;
        if (this.merchantJobLastTf !== tf) {
          this.merchantJobLastTf = tf;
          this.merchantJobEl.style.transform = tf;
        }
      }
    }
    if (!showMerchantJob && this.merchantJobVisible) {
      this.merchantJobVisible = false;
      this.merchantJobEl.style.display = 'none';
    }

    // Advance floating activity pop-up timers
    this.actorPopState.forEach((st) => {
      if (st.t > 0) st.t = Math.max(0, st.t - rawDt);
      if (st.cd > 0) st.cd = Math.max(0, st.cd - rawDt);
    });

    if (this.run) {
      const mode = this.labelMode;
      const showActorLabels = mode !== 'off' && zoomR <= 0.42;
      const showTicks = zoomR <= 0.42;
      type LabelCand = {
        actor: SelectedActor;
        actorKey: string;
        sx: number;
        sy: number;
        lvText: string;
        cpText: string;
        icon: string;
        name: string;
        activity: string;
        popKey: string;
        color: string;
        isMaster: boolean;
        isAtk: boolean;
        allowAutoPop: boolean;
        hpCur: number | null;
        hpMax: number | null;
        showHpNum: boolean;
        hpLvNum?: string;
        hpTimeText?: string;
        expPct?: number | null;
        breakReady?: boolean;
        chargeCur?: number;
        chargeMax?: number;
        chargePct?: number;
        isChargingHold?: boolean;
        isChargeUnleashing?: boolean;
        progress?: { pct: number; remSec?: number; label: string; color: string };
        fatigue?: { cur: number; max: number; state: number };
        isHovered: boolean;
        isFollowed: boolean;
      };
      const followedKey = this.followedActor
        ? this.followedActor.kind === 'master'
          ? 'master'
          : `v_${this.followedActor.vsIdx}`
        : '';
      const sectCandidates: LabelCand[] = [];
      const raidCandidates: LabelCand[] = [];

      const updatePopTracker = (actorKey: string, popKey: string, activity: string, isAtk: boolean, allowAutoPop: boolean) => {
        if (!allowAutoPop || !popKey || !activity) return null;
        let st = this.actorPopState.get(actorKey);
        if (!st) {
          st = { lastKey: popKey, text: activity, isAtk, t: 0, dur: 1.8, cd: 0.8 };
          this.actorPopState.set(actorKey, st);
          return st;
        }
        if (st.lastKey !== popKey) {
          st.lastKey = popKey;
          if (st.cd <= 0 || isAtk) {
            st.text = activity;
            st.isAtk = isAtk;
            st.dur = isAtk ? 1.35 : 1.95;
            st.t = st.dur;
            st.cd = isAtk ? 0.6 : 2.3;
          }
        } else if (st.t > 0) {
          st.text = activity;
          st.isAtk = isAtk;
        }
        return st;
      };

      // 1. Collect Elder Master label candidate on Sect Island (hidden when viewing other islands)
      if (isViewingSect && this.sect.MA.grp.visible) {
        const isHovered = hoveredKey === 'master';
        if (isHovered || showActorLabels) {
          const mp = this.sect.MA.grp.position;
          this._proj.set(mp.x, mp.y + 0.52, mp.z).project(this.cam);
          const sx = (this._proj.x + 1) * 0.5 * vw;
          const sy = (1 - this._proj.y) * 0.5 * vh;
          if (this.isInCameraView(sx, sy, vw, vh, 64, 56, 12)) {
            const mm = this.sect.getMasterMeta();
            const isFollowed = followedKey === 'master';
            updatePopTracker('master', mm.popKey || '', mm.activity, false, true);
            sectCandidates.push({
              actor: { kind: 'master' },
              actorKey: 'master',
              sx,
              sy,
              lvText: '',
              cpText: '',
              icon: mm.icon,
              name: mm.name,
              activity: mm.activity,
              popKey: mm.popKey || '',
              color: mm.color,
              isMaster: true,
              isAtk: false,
              allowAutoPop: true,
              hpCur: null,
              hpMax: null,
              showHpNum: false,
              isHovered,
              isFollowed,
            });
          }
        }
      }

      // 2. Collect Sect (v===0), Raid Island (v===1), and Eternal Arena (v===2) Disciples strictly per active island
      const vs = this.world.vs;
      const tpLbl = this.sect.towerPagoda?.position;
      for (let i = 0; i < vs.length; i++) {
        const v = vs[i];
        const p = v.av2?.grp.visible ? v.av2.grp.position : v.av2?.lod?.visible ? v.av2.lod.position : v.m.position;
        const dArenaLbl = tpLbl ? Math.hypot(p.x - tpLbl[0], p.z - tpLbl[2]) : 99;
        const rawTowerJump = !!(v.hold && (v.towerJumpRet || v.towerJumpIn)) && (v.m.visible || !!v.av2?.grp.visible || !!v.av2?.lod?.visible);
        const onTowerJump = rawTowerJump && (isViewingTower ? dArenaLbl <= 7.8 : isViewingSect && dArenaLbl > 6.5);
        const onSect = isViewingSect && !rawTowerJump && (!v.hold || !!v.raidWarp || (!!v.riftExit && v.riftExit.destSt !== 'raid') || !!v.towerOnSect) && (v.m.visible || !!v.av2?.grp.visible || !!v.av2?.lod?.visible);
        const raidIslIdx = v.sx?.isl != null && v.sx.isl >= 0 ? v.sx.isl : v.retWarp?.isl ?? v.riftExit?.isl ?? -1;
        const matchMonsterPlateau = focusMonsterZone < 0 || raidIslIdx < 0 || raidIslIdx === focusMonsterZone;
        const onRaid = isViewingMonster && matchMonsterPlateau && !rawTowerJump && !!(v.hold && !v.raidWarp && !(v.riftExit && v.riftExit.destSt !== 'raid') && v.sx && (v.sx.st === 'raid' || !!v.retWarp));
        const onTower = isViewingTower && !rawTowerJump && !!(v.hold && !v.towerOnSect && v.sx?.st === 'tower');
        const onAbyss = isViewingAbyss && !!(v.hold && v.sx?.st === 'abyss');
        if (!onTowerJump && !onSect && !onRaid && !onTower && !onAbyss) continue;
        const actorKey = `v_${i}`;
        const isHovered = hoveredKey === actorKey;
        const isFollowed = followedKey === actorKey;

        if ((onRaid || onTower || onTowerJump || onAbyss) && v.sx) {
          if (!showActorLabels && !isHovered) continue;
          const d = v.sx;
          const hpMax = this.sect.maxHpOf(d);
          const hpCur = Math.max(0, d.hp);
          const needLv = CP[d.t] ?? 1e9;
          const isMaxTier = d.t >= 4;
          const lvReady = !isMaxTier && d.lv >= needLv;
          const xpMax = Math.max(1, getDiscipleExpNeed(d.lv));
          const expPct = isMaxTier || lvReady ? 1 : Math.max(0, Math.min(1, d.ex / xpMax));
          this._proj.set(p.x, p.y + 0.68, p.z).project(this.cam);
          const sx = (this._proj.x + 1) * 0.5 * vw;
          const sy = (1 - this._proj.y) * 0.5 * vh;
          if (!this.isInCameraView(sx, sy, vw, vh, 64, 56, 12)) continue;
          const meta = this.sect.getActorMeta(v);
          const atkSpd = getDiscipleAttackSpeed(d);
          const chargeMax = atkSpd.chargeStacks;
          const chargeCur = Math.max(0, Math.min(chargeMax, v.av2?.chg || 0));
          const isChargeUnleashing = !!v.av2?.pendingCharge && (v.av2?.swt || 0) > 0;
          const isChargingHold = !!v.av2?.chargeHold && chargeCur >= chargeMax;
          const chargePct = isChargeUnleashing
            ? 1
            : isChargingHold
            ? Math.max(0, Math.min(1, (v.av2?.chargeT || 0) / Math.max(0.1, v.av2?.chargeDur || 3.4)))
            : 0;
          updatePopTracker(actorKey, meta.popKey || '', meta.activity, !!meta.isAtk, true);
          raidCandidates.push({
            actor: { kind: 'disciple', vsIdx: i },
            actorKey,
            sx,
            sy,
            lvText: '',
            cpText: meta.cp != null ? `⚡${this.fmtCompactNum(meta.cp)}` : '',
            icon: meta.icon,
            name: meta.name,
            activity: meta.activity,
            popKey: meta.popKey || '',
            color: meta.color,
            isMaster: false,
            isAtk: !!meta.isAtk,
            allowAutoPop: true,
            hpCur,
            hpMax,
            showHpNum: false,
            hpLvNum: String(d.lv),
            expPct,
            breakReady: isMaxTier || lvReady,
            chargeCur,
            chargeMax,
            chargePct,
            isChargingHold,
            isChargeUnleashing,
            progress: meta.progress,
            isHovered,
            isFollowed,
          });
          continue;
        }

        if (v.wk === 1) {
          if (!showActorLabels && !isHovered) continue;
          const baseY = ((v.m.position as { ghost?: number }).ghost || 0) > 0 ? p.y : this.world.jy(p);
          const yOff = 0.62;
          this._proj.set(p.x, baseY + yOff, p.z).project(this.cam);
          const sx = (this._proj.x + 1) * 0.5 * vw;
          const sy = (1 - this._proj.y) * 0.5 * vh;
          if (!this.isInCameraView(sx, sy, vw, vh, 64, 56, 12)) continue;

          const meta = this.sect.getActorMeta(v);
          const ws = v.wStats;
          const topExp = Math.max(
            ws?.expFarm || 0,
            ws?.expBuild || 0,
            ws?.expWood || 0,
            ws?.expMine || 0
          );
          const rank = getWorkerCraftRank(topExp);
          const nextThr = getWorkerCraftNextThreshold(topExp);
          const prevThr = rank.minExp;
          const expPct =
            nextThr !== null
              ? Math.max(0, Math.min(1, (topExp - prevThr) / Math.max(1, nextThr - prevThr)))
              : 1;
          const end = ws?.endurance || 1;
          const maxSt = Math.max(60, Math.round(v.maxStamina || 100 * end));
          const curSt = Math.max(0, Math.min(maxSt, Math.round(v.stamina ?? maxSt)));
          const stRatio = curSt / Math.max(1, maxSt);
          const fatState =
            v.br && (v.tired || stRatio < 0.96)
              ? 3
              : v.tired || stRatio <= 0.25
              ? 2
              : stRatio <= 0.55
              ? 1
              : 0;
          updatePopTracker(actorKey, meta.popKey || '', meta.activity, false, true);

          sectCandidates.push({
            actor: { kind: 'villager', vsIdx: i },
            actorKey,
            sx,
            sy,
            lvText: '',
            cpText: '',
            icon: meta.icon,
            name: meta.name,
            activity: meta.activity,
            popKey: meta.popKey || '',
            color: meta.color,
            isMaster: false,
            isAtk: false,
            allowAutoPop: true,
            hpCur: null,
            hpMax: null,
            showHpNum: false,
            hpLvNum: String(rank.lv + 1),
            expPct,
            breakReady: nextThr === null,
            progress: meta.progress,
            fatigue: { cur: curSt, max: maxSt, state: fatState },
            isHovered,
            isFollowed,
          });
          continue;
        }

        if (!v.sx) continue;
        if (!showActorLabels && !isHovered) continue;

        const d = v.sx;
        const hpMax = this.sect.maxHpOf(d);
        const hpCur = Math.max(0, d.hp);
        const needLv = CP[d.t] ?? 1e9;
        const isMaxTier = d.t >= 4;
        const lvReady = !isMaxTier && d.lv >= needLv;
        const xpMax = Math.max(1, getDiscipleExpNeed(d.lv));
        const expPct = isMaxTier || lvReady ? 1 : Math.max(0, Math.min(1, d.ex / xpMax));
        const baseY = ((v.m.position as { ghost?: number }).ghost || 0) > 0 ? p.y : this.world.jy(p);
        const yOff = 0.68;
        this._proj.set(p.x, baseY + yOff, p.z).project(this.cam);
        const sx = (this._proj.x + 1) * 0.5 * vw;
        const sy = (1 - this._proj.y) * 0.5 * vh;
        if (!this.isInCameraView(sx, sy, vw, vh, 64, 56, 12)) continue;

        const meta = this.sect.getActorMeta(v);
        const atkSpd = getDiscipleAttackSpeed(d);
        const isManualActor =
          this.world.manualControl.active && this.world.manualControl.vsIdx === i;
        const srcTiming = isManualActor ? v.av2 : v.tr;
        const chargeMax = atkSpd.chargeStacks;
        const chargeCur = Math.max(0, Math.min(chargeMax, srcTiming?.chg || 0));
        const isChargeUnleashing = !!srcTiming?.pendingCharge && (srcTiming?.swt || 0) > 0;
        const isChargingHold = !!srcTiming?.chargeHold && chargeCur >= chargeMax;
        const chargePct = isChargeUnleashing
          ? 1
          : isChargingHold
          ? Math.max(0, Math.min(1, (srcTiming?.chargeT || 0) / Math.max(0.1, srcTiming?.chargeDur || 3.4)))
          : 0;
        const healRem = d.st === 'heal' && !d.ko ? this.sect.getHealRemainingSec(v) : null;
        const hpTimeText = healRem != null && healRem > 0 ? this.fmtShortHealSec(healRem) : '';
        updatePopTracker(actorKey, meta.popKey || '', meta.activity, !!meta.isAtk, true);

        sectCandidates.push({
          actor: { kind: 'disciple', vsIdx: i },
          actorKey,
          sx,
          sy,
          lvText: '',
          cpText: meta.cp != null ? `⚡${this.fmtCompactNum(meta.cp)}` : '',
          icon: meta.icon,
          name: meta.name,
          activity: meta.activity,
          popKey: meta.popKey || '',
          color: meta.color,
          isMaster: false,
          isAtk: !!meta.isAtk,
          allowAutoPop: true,
          hpCur,
          hpMax,
          showHpNum: false,
          hpLvNum: String(d.lv),
          hpTimeText,
          expPct,
          breakReady: isMaxTier || lvReady,
          chargeCur,
          chargeMax,
          chargePct,
          isChargingHold,
          isChargeUnleashing,
          progress: meta.progress,
          isHovered,
          isFollowed,
        });
      }

      // 3. Monster & Boss overhead labels (ONLY when viewing Monster Islands v===1, and matching focused plateau)
      // 3b. Eternal Island ruined square-arena enemies (ONLY shown when viewing Eternal Island v===2)
      type MobBarCand = {
        ownerKey: string;
        sx: number;
        sy: number;
        lvText: string;
        cpText: string;
        icon: string;
        name: string;
        pct: string;
        maxHp: number;
        isBoss: boolean;
        isElite: boolean;
        scale: number;
      };
      const mobBarCands: MobBarCand[] = [];
      const showMobLabels = isViewingMonster && mode !== 'off' && zoomR <= 0.95;
      if (showMobLabels) {
        const mobScale = lblScale;
        for (const b of this.sect.bms) {
          if (!b.visible) continue;
          const zi = b.userData.i as number;
          if (focusMonsterZone >= 0 && zi !== focusMonsterZone) continue;
          const hp = this.sect.bossHP[zi]?.[b.userData.k]?.hp ?? 0;
          if (hp <= 0) continue;
          const zMul = this.sect.st.m[zi] || 1;
          const maxHp = Math.max(1, (this.sect.IS[zi]?.hp || 1) * zMul);
          const bossCp = getEternalEnemyCp({
            maxHp,
            atk: (this.sect.IS[zi]?.atk || 1) * zMul,
            def: 0,
          });
          const pct = `${Math.max(2, Math.min(100, (hp / maxHp) * 100)).toFixed(1)}%`;
          const minLv = zoneUnlockLv(zi);
          const bossLv = Math.max(minLv, zoneUnlockLv(zi + 1) - 1);
          const baseY = this.sect.IS[zi]?.p[1] ?? b.position.y;
          const bossBaseScale = (0.72 + Math.min(3, zi) * 0.09) * (zi >= 4 ? 1.06 + Math.min(0.2, (zi - 3) * 0.035) : 1.0);
          const bossTopY = baseY + (zi % 4 === 3 ? 2.55 : 2.25) * bossBaseScale;
          this._proj.set(b.position.x, bossTopY, b.position.z).project(this.cam);
          const sx = (this._proj.x + 1) * 0.5 * vw;
          const sy = (1 - this._proj.y) * 0.5 * vh;
          if (!this.isInCameraView(sx, sy, vw, vh, 64, 56, 12)) continue;
          mobBarCands.push({
            ownerKey: `boss_${zi}_${b.userData.k}`,
            sx,
            sy,
            lvText: String(bossLv),
            cpText: `⚡${this.fmtCompactNum(bossCp)}`,
            icon: '🐉',
            name: 'จ้าวอสูร',
            pct,
            maxHp,
            isBoss: true,
            isElite: false,
            scale: mobScale,
          });
        }

        const minionCands: {
          ownerKey: string;
          zi: number;
          k: number;
          sx: number;
          sy: number;
          lvText: string;
          cpText: string;
          icon: string;
          name: string;
          pct: string;
          maxHp: number;
          isElite: boolean;
          prio: number;
        }[] = [];
        for (const m of this.sect.mnm) {
          if (!m.visible) continue;
          const zi = m.userData.i as number;
          if (focusMonsterZone >= 0 && zi !== focusMonsterZone) continue;
          const k = m.userData.k as number;
          const mnState = this.sect.MN[zi]?.[k];
          const hp = mnState?.hp ?? 0;
          if (hp <= 0) continue;
          const zMul = this.sect.st.m[zi] || 1;
          const maxHp = Math.max(1, (mnState?.mh || 1) * zMul);
          const mnMeta = getRaidMinionTierMeta(mnState?.grade, k);
          const mnCp = getEternalEnemyCp({
            maxHp,
            atk: (this.sect.IS[zi]?.matk || 1) * mnMeta.atkMul * zMul,
            def: (18 + zi * 20) * mnMeta.defMul * zMul,
          });
          const isElite = mnMeta.isElite;
          const damaged = hp < maxHp * 0.985;
          const baseY = this.sect.IS[zi]?.p[1] ?? m.position.y;
          const mobTopY = baseY + (m.scale.y || 0.36) * (isElite ? 1.5 : 1.4) + 0.11;
          this._proj.set(m.position.x, mobTopY, m.position.z).project(this.cam);
          const sx = (this._proj.x + 1) * 0.5 * vw;
          const sy = (1 - this._proj.y) * 0.5 * vh;
          if (!this.isInCameraView(sx, sy, vw, vh, 64, 56, 12)) continue;
          const minLv = zoneUnlockLv(zi);
          const maxLv = Math.max(minLv, zoneUnlockLv(zi + 1) - 1);
          const mobLv =
            mnMeta.grade === 'brutal'
              ? maxLv
              : mnMeta.grade === 'fierce'
              ? Math.round(minLv + (maxLv - minLv) * 0.72)
              : mnMeta.grade === 'weak'
              ? Math.round(minLv + (maxLv - minLv) * 0.08)
              : Math.round(minLv + (maxLv - minLv) * 0.35);
          const pct = `${Math.max(2, Math.min(100, (hp / maxHp) * 100)).toFixed(1)}%`;
          minionCands.push({
            ownerKey: `mn_${zi}_${k}`,
            zi,
            k,
            sx,
            sy,
            lvText: String(mobLv),
            cpText: `⚡${this.fmtCompactNum(mnCp)}`,
            icon: mnMeta.icon,
            name: mnMeta.shortName,
            pct,
            maxHp,
            isElite,
            prio: (damaged ? 2 : 0) + (isElite ? 1 : 0) + (mnMeta.grade === 'brutal' ? 1 : 0),
          });
        }
        minionCands.sort((a, b) => b.prio - a.prio || a.zi - b.zi || a.k - b.k);
        const maxMinionBars = this.perfTier >= 2 ? 10 : this.perfTier === 1 ? 18 : 26;
        for (let i = 0; i < minionCands.length && i < maxMinionBars; i++) {
          const mc = minionCands[i];
          mobBarCands.push({
            ownerKey: mc.ownerKey,
            sx: mc.sx,
            sy: mc.sy,
            lvText: mc.lvText,
            cpText: mc.cpText,
            icon: mc.icon,
            name: mc.name,
            pct: mc.pct,
            maxHp: mc.maxHp,
            isBoss: false,
            isElite: mc.isElite,
            scale: mobScale,
          });
        }
      }

      const twRun = this.sect.towerRun;
      if (
        isViewingTower &&
        mode !== 'off' &&
        zoomR <= 1.35 &&
        this.sect.towerArenaEnemies.length > 0
      ) {
        const arenaSurfY = this.sect.towerPagoda.getSurfaceY();
        const arenaMobScale = Math.max(0.74, lblScale);
        for (const ev of this.sect.towerArenaEnemies) {
          if (!ev.mesh.visible) continue;
          let rt: (typeof twRun.enemies)[number] | undefined;
          for (let ei = 0; ei < twRun.enemies.length; ei++) {
            if (twRun.enemies[ei].id === ev.id) {
              rt = twRun.enemies[ei];
              break;
            }
          }
          if (!rt || rt.hp <= 0) continue;
          const topY =
            arenaSurfY +
            ev.hoverY +
            (ev.isBoss ? 1.15 : ev.isElite ? 0.88 : 0.76) * (1 + (rt.scaleBonus || 0) * 0.7);
          this._proj.set(ev.x, topY, ev.z).project(this.cam);
          const sx = (this._proj.x + 1) * 0.5 * vw;
          const sy = (1 - this._proj.y) * 0.5 * vh;
          if (!this.isInCameraView(sx, sy, vw, vh, 64, 56, 12)) continue;
          const pct = `${Math.max(1, Math.min(100, (rt.hp / Math.max(1, rt.maxHp)) * 100)).toFixed(1)}%`;
          const statusPrefix = rt.pendingAtk ? `${rt.pendingAtk.spec.icon} ` : (rt.shieldT || 0) > 0 ? '🛡️ ' : '';
          const tierLabel =
            rt.duelVsIdx != null
              ? rt.matchTier === 'hard'
                ? ' [โหด]'
                : rt.matchTier === 'easy'
                ? ' [พอสู้ได้]'
                : ' [สูสี]'
              : '';
          const rtCp = getEternalEnemyCp(rt);
          mobBarCands.push({
            ownerKey: `tw_${rt.id}`,
            sx,
            sy,
            lvText: `Lv.${rt.lv}`,
            cpText: `⚡${this.fmtCompactNum(rtCp)}`,
            icon: rt.icon,
            name: `${statusPrefix}${rt.name}${tierLabel}`,
            pct,
            maxHp: rt.maxHp,
            isBoss: ev.isBoss,
            isElite: ev.isElite,
            scale: arenaMobScale,
          });
        }
      }

      if (
        isViewingAbyss &&
        mode !== 'off' &&
        zoomR <= 1.55 &&
        this.abyss.enemies.length > 0
      ) {
        const abyssMobScale = Math.max(0.72, lblScale);
        for (const en of this.abyss.enemies) {
          if (!en.mesh.visible || en.hp <= 0) continue;
          const topY = ABYSS_ISLE_SURFACE_Y + (en.isBoss ? 1.65 : en.isElite ? 1.08 : 0.94);
          this._proj.set(en.x, topY, en.z).project(this.cam);
          const sx = (this._proj.x + 1) * 0.5 * vw;
          const sy = (1 - this._proj.y) * 0.5 * vh;
          if (!this.isInCameraView(sx, sy, vw, vh, 64, 56, 12)) continue;
          const pct = `${Math.max(1, Math.min(100, (en.hp / Math.max(1, en.maxHp)) * 100)).toFixed(1)}%`;
          const sh = en.shieldT > 0 ? '🛡️ ' : '';
          mobBarCands.push({
            ownerKey: `ab_${en.id}`,
            sx,
            sy,
            lvText: `Lv.${en.lv}`,
            cpText: `⚡${this.fmtCompactNum(en.cp)}`,
            icon: en.icon,
            name: `${sh}${en.name}`,
            pct,
            maxHp: en.maxHp,
            isBoss: en.isBoss,
            isElite: en.isElite,
            scale: abyssMobScale,
          });
        }
      }

      if (mobBarCands.length > 0) {
        const activeHpKeys = new Set<string>();
        for (let i = 0; i < mobBarCands.length; i++) {
          activeHpKeys.add(mobBarCands[i].ownerKey);
        }
        for (let i = 0; i < mobBarCands.length; i++) {
          const mb = mobBarCands[i];
          this.setPooledHpBar(
            mb.ownerKey,
            activeHpKeys,
            usedHpIndices,
            mb.sx,
            mb.sy,
            mb.lvText,
            mb.cpText,
            mb.icon,
            mb.name,
            mb.pct,
            mb.maxHp,
            mb.isBoss,
            mb.isElite,
            mb.scale
          );
        }
      }

      let autoPopCount = 0;
      const tryRenderActPop = (c: LabelCand, placeSx: number, placeSy: number, plateH: number) => {
        if (c.isHovered && c.activity) {
          actPopUsed = this.setPooledActPop(
            actPopUsed,
            placeSx,
            placeSy - plateH - 2 * lblScale,
            c.activity,
            c.isAtk,
            lblScale,
            1
          );
          return;
        }
        if (!c.allowAutoPop || mode === 'off' || zoomR >= 1.42 || autoPopCount >= 4) return;
        const pst = this.actorPopState.get(c.actorKey);
        if (!pst || pst.t <= 0 || !pst.text) return;
        const p = Math.max(0, Math.min(1, 1 - pst.t / pst.dur));
        const op = p < 0.12 ? p / 0.12 : p > 0.75 ? Math.max(0, (1 - p) / 0.25) : 1;
        autoPopCount++;
        actPopUsed = this.setPooledActPop(
          actPopUsed,
          placeSx,
          placeSy - plateH - 2 * lblScale,
          pst.text,
          pst.isAtk,
          lblScale,
          op
        );
      };

      const calcEstSize = (c: LabelCand) => {
        const sc = lblScale;
        const estW =
          Math.max(
            c.progress ? 78 : (c.hpCur !== null || c.fatigue) && c.hpLvNum ? 74 : 64,
            (c.lvText ? c.lvText.length * 5.8 + 4 : 0) +
              (c.cpText ? c.cpText.length * 5.6 + 4 : 0) +
              (c.icon ? 14 : 0) +
              c.name.length * 6.2 +
              12
          ) * sc;
        const hasStacks = (c.chargeMax || 0) > 0;
        const estH =
          (14 +
            (c.hpCur !== null ? (c.showHpNum ? 22 : c.hpLvNum ? 16 : 7) : 0) +
            (hasStacks ? 3 : 0) +
            (c.fatigue ? (c.hpLvNum ? 13 : 5) : 0) +
            (c.progress ? 18 : 0)) *
          sc;
        return { estW, estH };
      };

      const maxActorLabels = this.perfTier >= 2 ? 14 : this.perfTier === 1 ? 22 : 32;
      const totalActorCands = raidCandidates.length + sectCandidates.length;
      let finalActorCands: LabelCand[];
      if (totalActorCands <= maxActorLabels) {
        finalActorCands = [...raidCandidates, ...sectCandidates];
      } else {
        const cx = vw * 0.5;
        const cy = vh * 0.5;
        const maxDistSq = Math.max(1, cx * cx + cy * cy);
        const scoreLabelCand = (c: LabelCand): number => {
          let s = 0;
          if (c.isMaster) s += 100000;
          if (c.isFollowed || c.isHovered) s += 50000;
          if (c.actor.kind === 'disciple') s += 10000;
          if (c.isAtk || c.breakReady || c.isChargingHold || c.isChargeUnleashing) s += 2000;
          if (c.progress) s += 500;
          const ddx = c.sx - cx;
          const ddy = c.sy - cy;
          s += 100 * (1 - Math.min(1, (ddx * ddx + ddy * ddy) / maxDistSq));
          return s;
        };
        const combined = [...raidCandidates, ...sectCandidates];
        combined.sort((a, b) => scoreLabelCand(b) - scoreLabelCand(a));
        finalActorCands = combined.slice(0, maxActorLabels);
      }

      const activeLabelKeys = this._activeLabelKeys;
      activeLabelKeys.clear();
      for (let i = 0; i < finalActorCands.length; i++) {
        activeLabelKeys.add(finalActorCands[i].actorKey);
      }

      const renderCand = (c: LabelCand) => {
        const isVil = c.actor.kind === 'villager';
        const sc = lblScale;
        const { estW, estH } = calcEstSize(c);
        this.lastLabelHits.push({
          actor: c.actor,
          actorKey: c.actorKey,
          x1: c.sx - estW * 0.5,
          y1: c.sy - estH,
          x2: c.sx + estW * 0.5,
          y2: c.sy,
          cx: c.sx,
          cy: c.sy - estH * 0.5,
        });
        this.setPooledLabel(
          c.actorKey,
          activeLabelKeys,
          usedLabelIndices,
          c.sx,
          c.sy,
          c.lvText,
          c.cpText,
          c.icon,
          c.name,
          c.color,
          c.isMaster,
          c.hpCur,
          c.hpMax,
          c.showHpNum,
          sc,
          c.progress,
          c.fatigue,
          showTicks,
          c.hpLvNum ?? '',
          c.expPct ?? null,
          !!c.breakReady,
          isVil,
          c.isFollowed,
          c.hpTimeText ?? '',
          c.chargeCur ?? 0,
          c.chargeMax ?? 0,
          c.chargePct ?? 0,
          !!c.isChargingHold,
          !!c.isChargeUnleashing
        );
        tryRenderActPop(c, c.sx, c.sy, estH);
      };

      // 4 & 5. Priority-capped head-anchored placement for Raid & Sect actors
      for (let i = 0; i < finalActorCands.length; i++) {
        renderCand(finalActorCands[i]);
      }
    }

    for (let i = 0; i < this.hpBarPool.length; i++) {
      if (!usedHpIndices.has(i)) {
        const slot = this.hpBarPool[i];
        if (slot.active) {
          slot.active = false;
          slot.el.style.display = 'none';
        }
      }
    }
    for (let i = 0; i < this.labelPool.length; i++) {
      if (!usedLabelIndices.has(i)) {
        const slot = this.labelPool[i];
        if (slot.active) {
          slot.active = false;
          slot.el.style.display = 'none';
        }
      }
    }
    for (let i = actPopUsed; i < this.actPopPool.length; i++) {
      const slot = this.actPopPool[i];
      if (slot.active) {
        slot.active = false;
        slot.el.style.display = 'none';
      }
    }
  }

  private acquireHpBarSlotIdx(
    ownerKey: string,
    activeKeys: Set<string>,
    usedIndices: Set<number>
  ): number {
    for (let i = 0; i < this.hpBarPool.length; i++) {
      if (!usedIndices.has(i) && this.hpBarPool[i].ownerKey === ownerKey) {
        return i;
      }
    }
    for (let i = 0; i < this.hpBarPool.length; i++) {
      const s = this.hpBarPool[i];
      if (!usedIndices.has(i) && (!s.active || !activeKeys.has(s.ownerKey))) {
        return i;
      }
    }
    return this.hpBarPool.length;
  }

  private setPooledHpBar(
    ownerKey: string,
    activeKeys: Set<string>,
    usedIndices: Set<number>,
    sx: number,
    sy: number,
    lvText: string,
    cpText: string,
    icon: string,
    name: string,
    pct: string,
    maxHp: number,
    isBoss: boolean,
    isElite: boolean,
    scale = 1
  ): void {
    const slotIdx = this.acquireHpBarSlotIdx(ownerKey, activeKeys, usedIndices);
    usedIndices.add(slotIdx);
    let slot = this.hpBarPool[slotIdx];
    if (!slot) {
      const el = document.createElement('div');
      el.className = 'mobHpWrap';
      const topEl = document.createElement('div');
      topEl.className = 'mobTop';
      const cpEl = document.createElement('span');
      cpEl.className = 'mobCp';
      const iconEl = document.createElement('span');
      iconEl.className = 'mobIcon';
      const nameEl = document.createElement('span');
      nameEl.className = 'mobName';
      topEl.appendChild(cpEl);
      topEl.appendChild(iconEl);
      topEl.appendChild(nameEl);
      const hpRowEl = document.createElement('div');
      hpRowEl.className = 'mobHpRow';
      const lvRingEl = document.createElement('div');
      lvRingEl.className = 'mobLvRing';
      const lvEl = document.createElement('span');
      lvEl.className = 'mobLvInner';
      lvRingEl.appendChild(lvEl);
      const trackEl = document.createElement('div');
      trackEl.className = 'mobHpTrack';
      const fillEl = document.createElement('div');
      fillEl.className = 'mobHpFill';
      trackEl.appendChild(fillEl);
      hpRowEl.appendChild(lvRingEl);
      hpRowEl.appendChild(trackEl);
      el.appendChild(topEl);
      el.appendChild(hpRowEl);
      this.labelRoot.appendChild(el);
      slot = {
        ownerKey,
        el,
        lvRingEl,
        lvEl,
        cpEl,
        iconEl,
        nameEl,
        trackEl,
        fillEl,
        lastLv: '',
        lastCp: '',
        lastIcon: '',
        lastName: '',
        lastPct: '',
        lastBoss: false,
        lastElite: false,
        lastTicks: 'none',
        lastTf: '',
        active: false,
      };
      this.hpBarPool.push(slot);
    }

    const snapWidth = slot.ownerKey !== ownerKey || !slot.active;
    if (slot.ownerKey !== ownerKey) {
      slot.ownerKey = ownerKey;
    }
    if (slot.lastLv !== lvText) {
      slot.lastLv = lvText;
      slot.lvEl.textContent = lvText;
      slot.lvRingEl.style.display = lvText ? 'inline-flex' : 'none';
      slot.lvRingEl.classList.toggle('is3Digit', lvText.length >= 3);
    }
    if (slot.lastCp !== cpText) {
      slot.lastCp = cpText;
      slot.cpEl.textContent = cpText;
    }
    if (slot.lastIcon !== icon) {
      slot.lastIcon = icon;
      slot.iconEl.textContent = icon;
    }
    if (slot.lastName !== name) {
      slot.lastName = name;
      slot.nameEl.textContent = name;
    }
    if (slot.lastPct !== pct) {
      slot.lastPct = pct;
      if (snapWidth) this.snapBarWidth(slot.fillEl, pct);
      else slot.fillEl.style.width = pct;
    }
    const ticks = computeHpTickBg(maxHp, isBoss ? 14 : isElite ? 10 : 8);
    if (slot.lastTicks !== ticks) {
      slot.lastTicks = ticks;
      slot.trackEl.style.setProperty('--hp-ticks', ticks);
    }
    if (slot.lastBoss !== isBoss) {
      slot.lastBoss = isBoss;
      slot.el.classList.toggle('isBoss', isBoss);
    }
    if (slot.lastElite !== isElite) {
      slot.lastElite = isElite;
      slot.el.classList.toggle('isElite', isElite);
    }
    if (!slot.active) {
      slot.active = true;
      slot.el.style.display = 'flex';
    }
    const qx = Math.round(sx * 2) * 0.5;
    const qy = Math.round(sy * 2) * 0.5;
    const tf = `translate3d(${qx}px, ${qy}px, 0) translate(-50%, -100%) scale(${scale.toFixed(2)})`;
    if (slot.lastTf !== tf) {
      slot.lastTf = tf;
      slot.el.style.transform = tf;
    }
  }

  private updateDamagePops(raw: number): void {
    const vw = this._fw || this.container.clientWidth || window.innerWidth;
    const vh = this._fh || this.container.clientHeight || window.innerHeight;
    const dmgScale = this.getUiLabelScale();
    for (let i = 0; i < this.dmgPool.length; i++) {
      const slot = this.dmgPool[i];
      if (!slot.active) continue;
      slot.t += raw;
      if (slot.t >= slot.dur || !this.run) {
        slot.active = false;
        slot.el.style.display = 'none';
        continue;
      }
      this._proj.set(slot.wx, slot.wy, slot.wz).project(this.cam);
      const sx = (this._proj.x + 1) * 0.5 * vw;
      const sy = (1 - this._proj.y) * 0.5 * vh;
      if (!this.isInCameraView(sx, sy, vw, vh)) {
        slot.el.style.display = 'none';
        continue;
      }
      const p = slot.t / slot.dur;
      const dy = (-p * 34 - Math.sin(Math.min(1, p * 3.2) * Math.PI) * 6) * dmgScale;
      const sc =
        (slot.kind === 'crit'
          ? p < 0.16
            ? 0.8 + (p / 0.16) * 0.52
            : 1.32 - Math.max(0, p - 0.16) * 0.34
          : p < 0.14
          ? 0.82 + (p / 0.14) * 0.28
          : 1.1 - Math.max(0, p - 0.14) * 0.16) * dmgScale;
      const op = p > 0.65 ? Math.max(0, (1 - p) / 0.35) : 1;
      slot.el.style.display = 'block';
      slot.el.style.opacity = op.toFixed(2);
      slot.el.style.transform = `translate3d(${(sx + slot.ox * dmgScale).toFixed(1)}px, ${(sy + dy).toFixed(
        1
      )}px, 0) translate(-50%, -100%) scale(${sc.toFixed(2)})`;
    }
  }

  public emitHud(): void {
    if (this.disposed) return;
    this.versionTick++;
    const n = this.quests[this.qi];
    const dn = this.ld?.sx?.dis ? this.ld.sx.dis.filter(Boolean).length : this.ld?.pop || 0;

    // Contextually detect which Monster Archipelago plateau is centered ONLY while viewing Monster Island
    let nearZone = -1;
    if (this.sect.v === 1) {
      let nearDist = 11.5;
      for (let i = 0; i < this.sect.IS.length; i++) {
        const p = this.sect.IS[i].p;
        const d = Math.hypot(this.camBase.x - p[0], this.camBase.z - p[2]);
        if (d < nearDist) {
          nearDist = d;
          nearZone = i;
        }
      }
    }
    const zoneIdx = nearZone >= 0 ? nearZone : this.sect.vi;
    const zoneLocked = this.sect.v === 1 ? zoneIdx >= this.sect.st.un : false;
    const zoneUnlockReqLv = zoneUnlockLv(zoneIdx);
    const zonePrevKilled = zoneIdx <= 0 || (this.sect.st.k[zoneIdx - 1] || 0) > 0;
    const maxDiscipleLv = this.sect.getMaxDiscipleLv();
    const nextLockedIdx = this.sect.st.un;
    const nextLockedZ = this.sect.IS[nextLockedIdx];
    const nextLockedZone = nextLockedZ
      ? {
          idx: nextLockedIdx,
          name: nextLockedZ.n,
          lr: nextLockedZ.lr,
          reqLv: zoneUnlockLv(nextLockedIdx),
          prevKilled: nextLockedIdx <= 0 || (this.sect.st.k[nextLockedIdx - 1] || 0) > 0,
          maxLv: maxDiscipleLv,
        }
      : null;

    let goalText = '🌿 เป้าหมาย: ฝึกฝนศิษย์และสะสมทรัพยากรพัฒนาสำนัก';
    let buildStatus: BuildTargetStatus | null = null;
    const autoBuild = !!this.sect.st.au[2];
    const activeJob = this.world.getActiveBuildProgress();
    if (activeJob) {
      const remTxt = activeJob.remSec > 0 ? ` · เหลือ ${Math.max(1, Math.ceil(activeJob.remSec))} วิ` : '';
      const isExpandJob = activeJob.t === -10;
      goalText = isExpandJob
        ? `🏝️ กำลังขยายเกาะ: ${activeJob.title} (${activeJob.pct}%${remTxt})`
        : `🔨 กำลัง${activeJob.upgrade ? 'อัปเกรด' : 'สร้าง'}: ${activeJob.title} (${activeJob.pct}%${remTxt})`;
      buildStatus = {
        mode: 'building',
        t: activeJob.t,
        lv: activeJob.lv,
        title: activeJob.title,
        upgrade: activeJob.upgrade,
        pct: activeJob.pct,
        remSec: activeJob.remSec,
        totalSec: activeJob.totalSec,
        pinned: activeJob.t != null && this.sect.st.buildGoal === activeJob.t,
        autoBuild,
        builderName: activeJob.builderName,
      };
    } else {
      const expGoal = this.sect.getIslandExpandGoal();
      const nextPlan = expGoal
        ? expGoal.needsStorage
          ? this.sect.getBuildPlan(true, true, 4)
          : null
        : this.sect.getBuildPlan(true, true);
      if (expGoal && !expGoal.needsStorage) {
        goalText = `🏝️ เป้าหมายขยายเกาะ: ${expGoal.title}`;
        const reqs: BuildTargetReq[] = [
          { icon: '🪵', have: Math.floor(this.world.wood), need: expGoal.cost[0], ok: this.world.wood >= expGoal.cost[0] },
          { icon: '🪨', have: Math.floor(this.world.stone), need: expGoal.cost[1], ok: this.world.stone >= expGoal.cost[1] },
          { icon: '🟤', have: Math.floor(this.world.dirt), need: expGoal.cost[2], ok: this.world.dirt >= expGoal.cost[2] },
          { icon: '💧', have: Math.floor(this.world.water), need: expGoal.cost[3], ok: this.world.water >= expGoal.cost[3] },
          { icon: '🪙', have: Math.floor(this.gems), need: expGoal.cost[4], ok: this.gems >= expGoal.cost[4] },
          { icon: '🔮', have: Math.floor(expGoal.haveEs), need: expGoal.needEs, ok: expGoal.haveEs >= expGoal.needEs },
        ];
        buildStatus = {
          mode: autoBuild ? 'waiting' : 'paused',
          t: -10,
          lv: expGoal.nextStage + 1,
          title: expGoal.title,
          upgrade: true,
          pct: Math.round(expGoal.readiness * 100),
          pinned: false,
          autoBuild,
          reqs,
        };
      } else if (nextPlan) {
        const bName = BUILDING_INFO[nextPlan.t]?.n || 'อาคารสำนัก';
        const title = `${bName} Lv.${nextPlan.L}`;
        const upgrade = !!nextPlan.b;
        goalText = expGoal?.needsStorage
          ? `📐 เป้าหมาย${upgrade ? 'อัปเกรด' : 'สร้าง'}: ${title} (เพื่อขยายเกาะ)`
          : `📐 เป้าหมาย${upgrade ? 'อัปเกรด' : 'สร้าง'}: ${title}`;
        const reqs: BuildTargetReq[] = [
          {
            icon: '🪙',
            have: Math.floor(this.gems),
            need: nextPlan.cost.c,
            ok: this.gems >= nextPlan.cost.c,
          },
          ...nextPlan.cost.m.map(([k, q]) => {
            const hv = Math.floor(this.sect.hv(k));
            return {
              icon: NBIC[k] || k,
              have: hv,
              need: q,
              ok: hv >= q,
            };
          }),
        ];
        buildStatus = {
          mode: autoBuild ? 'waiting' : 'paused',
          t: nextPlan.t,
          lv: nextPlan.L,
          title,
          upgrade,
          pct: Math.round(nextPlan.readiness * 100),
          pinned: nextPlan.pinned,
          autoBuild,
          reqs,
        };
      } else if (this.sect.st.rest && this.sect.st.need) {
        goalText = `💥 เป้าหมาย: พัฒนา CP รวมถึง ${Math.floor(this.sect.st.need).toLocaleString('en')}`;
      } else if (this.sect.st.raid) {
        goalText = '⚔️ เป้าหมาย: ปราบอสูรบนหมู่เกาะและพัฒนาศิษย์';
      }
    }

    let followedActorHud: FollowedActorHud | null = null;
    const effectiveFollowActor: SelectedActor | null =
      this.followedActor ??
      (this.world.manualControl.active && this.world.manualControl.vsIdx != null
        ? { kind: 'disciple', vsIdx: this.world.manualControl.vsIdx }
        : null);
    if (this.run && effectiveFollowActor) {
      if (effectiveFollowActor.kind === 'master') {
        const mm = this.sect.getMasterMeta();
        followedActorHud = {
          kind: 'master',
          name: `${mm.name}เจ้าสำนัก`,
          icon: mm.icon,
          sub: ERA[this.world.era] || 'เจ้าสำนัก',
          activity: mm.activity,
          color: mm.color,
          pct: 100,
          barKind: 'none',
          barLabel: '',
        };
      } else {
        const v = this.world.vs[effectiveFollowActor.vsIdx];
        if (v) {
          const meta = this.sect.getActorMeta(v);
          if (v.sx) {
            const d = v.sx;
            const maxHp = Math.max(1, Math.round(this.sect.maxHpOf(d)));
            const curHp = Math.max(0, Math.ceil(d.hp));
            const pct = Math.max(0, Math.min(100, Math.round((curHp / maxHp) * 100)));
            const atkSpd = getDiscipleAttackSpeed(d);
            const wProf = getWeaponCombatProfile(d);
            const chargeMax = atkSpd.chargeStacks;
            const followedVsIdx = effectiveFollowActor.vsIdx;
            const twFollowParty =
              d.st === 'tower'
                ? this.sect.towerRun.party.find((m) => m.vsIdx === followedVsIdx)
                : undefined;
            const twFollowVis =
              d.st === 'tower' && !v.towerOnSect
                ? this.sect.towerArenaParties.find((x) => x.vsIdx === followedVsIdx)
                : undefined;
            const abFollowMem =
              d.st === 'abyss' ? this.abyss.getSquadMember(followedVsIdx) : undefined;
            const isManualActor =
              this.world.manualControl.active && this.world.manualControl.vsIdx === followedVsIdx;
            const srcTiming =
              d.st === 'abyss' && abFollowMem
                ? abFollowMem
                : d.st === 'tower' && !v.towerOnSect && !(v.towerJumpRet || v.towerJumpIn) && twFollowVis
                ? twFollowVis
                : !(v.towerJumpRet || v.towerJumpIn) &&
                  (isManualActor || d.st === 'raid' || d.st === 'abyss' || (d.st === 'tower' && !v.towerOnSect))
                ? v.av2
                : v.tr;
            const chargeCur = Math.max(
              0,
              Math.min(chargeMax, srcTiming?.chg || 0)
            );
            const isChargeUnleashing = !!srcTiming?.pendingCharge && (srcTiming?.swt || 0) > 0;
            const isChargingHold = !!srcTiming?.chargeHold && chargeCur >= chargeMax;
            const chargeDur = Math.max(0.1, srcTiming?.chargeDur || 3.4);
            const chargePct = isChargeUnleashing
              ? 1
              : isChargingHold
              ? Math.max(0, Math.min(1, (srcTiming?.chargeT || 0) / chargeDur))
              : 0;
            const chargeRemSec = isChargingHold ? Math.max(0, chargeDur - (srcTiming?.chargeT || 0)) : 0;
            const swt = Math.max(0, srcTiming?.swt || 0);
            const swD = Math.max(0.25, srcTiming?.swD || 0.45);
            const readyT = Math.max(0, srcTiming?.readyT || 0);
            const comboPause = Math.max(0, srcTiming?.comboPause || 0);
            const cd = Math.max(0, srcTiming?.cd || 0);
            const isSwinging = swt > 0.04;
            const basicCdRem = isSwinging
              ? swt
              : readyT > 0
              ? readyT + comboPause + cd
              : comboPause > 0
              ? comboPause + cd
              : cd;
            const basicCdMax = isSwinging
              ? swD
              : Math.max(
                  basicCdRem,
                  comboPause > 0
                    ? 2.5 * atkSpd.intervalScale + swD
                    : swD + 0.72 * atkSpd.intervalScale
                );
            const weaponIcon = d.eq?.weapon?.icon || '🗡️';
            const moveName =
              v.atkMove && v.atkMove.t > 0 ? v.atkMove.name : wProf.label || 'โจมตีปกติ';
            const activeSkills = getLineageSkills(d.ln).slice(1);
            const skScaling = getLineageSkillScaling(d.ln);
            const skPower = this.sect.getSkillPowerStat(d);
            const liveFollowSkCds = v.skCds;
            const skills: FollowedSkillCd[] = activeSkills.map((sk, sIdx) => {
              const unlocked = hasLineage(d.ln) && d.lv >= sk.unlockLv;
              const cdRem = liveFollowSkCds ? Math.max(0, liveFollowSkCds[sIdx] || 0) : 0;
              const cdMax = Math.max(sk.cd * atkSpd.skillCdScale, cdRem);
              return {
                slot: sk.slot,
                badge: sk.badge,
                icon: sk.icon,
                name: sk.name,
                desc: sk.desc,
                mul: sk.mul,
                baseCd: sk.cd,
                unlocked,
                unlockLv: sk.unlockLv,
                needsAwaken: !hasLineage(d.ln),
                cdMax,
                cdRem,
                scalingBadge: skScaling.badge,
                scalingFormula: skScaling.formulaText,
                estDmg:
                  unlocked && hasLineage(d.ln) && sk.mul > 0
                    ? Math.max(1, Math.round(skPower * sk.mul))
                    : undefined,
                hits: sk.hits,
                maxTargets: sk.maxTargets,
                critBonus: sk.critBonus,
                guaranteeCrit: sk.guaranteeCrit,
                bossMul: sk.bossMul,
                soloBossBoostPct: sk.soloBossBoostPct,
                armorPenPct: sk.armorPenPct,
                armorBreakPct: sk.armorBreakPct,
                armorBreakSec: sk.armorBreakSec,
                vulnPct: sk.vulnPct,
                vulnSec: sk.vulnSec,
                weakenPct: sk.weakenPct,
                weakenSec: sk.weakenSec,
                stunSec: sk.stunSec,
                dotKind: sk.dotKind,
                dotPct: sk.dotPct,
                dotSec: sk.dotSec,
                selfHealPct: sk.selfHealPct,
                teamHealPct: sk.teamHealPct,
                lifestealPct: sk.lifestealPct,
                regenPct: sk.regenPct,
                regenSec: sk.regenSec,
                teamRegen: sk.teamRegen,
                shieldSec: sk.shieldSec,
                teamShield: sk.teamShield,
                teamAtkBuffSec: sk.teamAtkBuffSec,
                hastePct: sk.hastePct,
                hasteSec: sk.hasteSec,
                teamHaste: sk.teamHaste,
                dodgeBonusPct: sk.dodgeBonusPct,
                dodgeBonusSec: sk.dodgeBonusSec,
                reflectPct: sk.reflectPct,
                reflectSec: sk.reflectSec,
                executeBonusPct: sk.executeBonusPct,
                berserkScalePct: sk.berserkScalePct,
                berserkImmuneSec: sk.berserkImmuneSec,
                markKind: sk.markKind,
                markSec: sk.markSec,
                detonateMul: sk.detonateMul,
                cdRefundOnCritPct: sk.cdRefundOnCritPct,
                cdRefundAllPct: sk.cdRefundAllPct,
                turretOverdriveSec: sk.turretOverdriveSec,
                transformSec: sk.transformSec,
                transformScale: sk.transformScale,
              };
            });
            const healRemSec =
              d.st === 'heal' && !d.ko ? this.sect.getHealRemainingSec(v) : null;
            const defProf = this.sect.getDiscipleDefenseProfile(d);
            const guardActiveRem = Math.max(0, twFollowParty?.guardT ?? v.guardT ?? 0);
            const guardCdRem = Math.max(0, twFollowParty?.guardCd ?? v.guardCd ?? 0);
            const guardCdMax = twFollowParty?.guardCdMax || v.guardCdMax || defProf.guardCd;
            const guardDur = twFollowParty?.guardDur || v.guardDur || defProf.guardDur;
            const enh = this.getEnhanceState();
            const wpnEnhLbl =
              enh.weaponStars > 0
                ? `${enh.weaponStars}★+${enh.weaponLv}`
                : enh.weaponLv > 0
                ? `+${enh.weaponLv}`
                : '';
            const armEnhLbl =
              enh.armorStars > 0
                ? `${enh.armorStars}★+${enh.armorLv}`
                : enh.armorLv > 0
                ? `+${enh.armorLv}`
                : '';
            const hulkFormT = Math.max(0, twFollowParty?.hulkFormT ?? v.hulkFormT ?? 0);
            const hulkScale = twFollowParty?.hulkScale ?? v.hulkScale ?? 1;
            followedActorHud = {
              kind: 'disciple',
              vsIdx: effectiveFollowActor.vsIdx,
              name: meta.name,
              icon: meta.icon,
              sub: `Lv.${d.lv} · ${
                !hasLineage(d.ln)
                  ? 'ฝึกหัด'
                  : isStewardLineage(d.ln)
                  ? getLineageSpec(d.ln).n
                  : getLineageSpec(d.ln).n.replace('สาย', '')
              }`,
              activity: meta.activity,
              color: meta.color,
              pct,
              barKind: 'hp',
              barLabel: `❤️ ${curHp.toLocaleString('en')}/${maxHp.toLocaleString('en')}`,
              hpMax: maxHp,
              healRemSec,
              hulkFormT,
              hulkScale,
              quest:
                d.lv < CP[d.t]
                  ? (() => {
                      const hasFarm = this.world.bl.some((b) => b.t === 35 && !b.dead);
                      const dq = ensureDiscipleQuest(d, Math.max(1, this.sect.st.un || 1), { hasFarm });
                      const expNeed = Math.max(1, getDiscipleExpNeed(d.lv));
                      return {
                        icon: dq.icon,
                        title: dq.title,
                        cur: dq.cur,
                        target: dq.target,
                        done: dq.cur >= dq.target,
                        expFull: (d.ex || 0) >= expNeed * 0.999,
                      };
                    })()
                  : undefined,
              chargeCur,
              chargeMax,
              chargePct,
              isChargingHold,
              chargeRemSec,
              isChargeUnleashing,
              specialAttack: {
                icon: wProf.specialAttack.icon,
                name: wProf.specialAttack.name,
                mul: wProf.specialAttack.mul,
                aoeTargets: wProf.specialAttack.aoeTargets,
                guaranteeCrit: wProf.specialAttack.guaranteeCrit,
                desc: wProf.specialAttack.desc,
              },
              basicAtk: {
                icon: weaponIcon,
                label: 'โจมตีปกติ',
                weaponName: d.eq?.weapon?.name || 'อาวุธฝึกหัด',
                styleLabel: wProf.label || 'โจมตีปกติ',
                normalDesc: wProf.normalDesc || 'โจมตีพื้นฐานต่อเนื่องตามความเร็วอาวุธ',
                moveName,
                dmgMul: wProf.dmgMul,
                aoeTargets: wProf.aoeTargets,
                critBonus: wProf.critBonus,
                isRanged: wProf.isRanged,
                isSwinging,
                cdRem: basicCdRem,
                cdMax: basicCdMax,
                hitsPerSec: atkSpd.hitsPerSec,
              },
              guardSkill: {
                icon: '🛡️',
                name: 'ตั้งรับปราณคุ้มกาย',
                desc: `ตั้งท่าป้องกันอัตโนมัติเมื่อมอนสเตอร์กำลังโจมตี ปัดป้องดาเมจเป็น 0 และทำให้มอนสเตอร์ที่โจมตีมึนงง 2–2.8 วิ`,
                guardChance: defProf.guardChance,
                dodgeChance: defProf.dodgeChance,
                guardDur,
                activeRem: guardActiveRem,
                cdRem: guardCdRem,
                cdMax: guardCdMax,
              },
              skills,
              gear: {
                ln: d.ln,
                weaponEnhanceLabel: wpnEnhLbl,
                armorEnhanceLabel: armEnhLbl,
                slots: GEAR_SLOTS.map((slot) => ({
                  slot,
                  item: d.eq?.[slot] ?? null,
                })),
              },
            };
          } else if (v.wk === 1) {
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
            const expStr = nextThr !== null ? `${Math.floor(topExp)}/${nextThr}` : 'MAX';
            const end = ws?.endurance || 1;
            const maxSt = Math.max(60, Math.round(v.maxStamina || 100 * end));
            const curSt = Math.max(0, Math.min(maxSt, Math.round(v.stamina ?? maxSt)));
            const stPct = Math.max(0, Math.min(100, Math.round((curSt / Math.max(1, maxSt)) * 100)));
            followedActorHud = {
              kind: 'disciple',
              vsIdx: effectiveFollowActor.vsIdx,
              name: meta.name,
              icon: meta.icon,
              sub: `ชาวบ้าน Lv.${rank.lv + 1} · ${specMeta.name} · EXP ${expStr}`,
              subMeta: `ขน ${ws?.trips || 0} · สร้าง ${ws?.built || 0}`,
              activity: meta.activity,
              color: meta.color,
              pct: stPct,
              barKind: 'stam',
              barLabel: `${v.tired ? '😮‍💨 พัก' : '⚡ แรง'} ${curSt}/${maxSt}`,
            };
          }
        }
      }
    }

    const mcState = this.world.manualControl;
    const combatRows: CombatHudRow[] = [];
    if (this.run && !mcState.active) {
      for (let idx = 0; idx < this.world.vs.length; idx++) {
        const v = this.world.vs[idx];
        if (v.wk || !v.sx) continue;
        const d = v.sx;
        const maxHp = Math.max(1, this.sect.maxHpOf(d));
        const hpPct = Math.max(0, Math.min(100, Math.round((d.hp / maxHp) * 100)));
        const lnSpec = hasLineage(d.ln) ? getLineageSpec(d.ln) : null;
        const icon = lnSpec ? lnSpec.i : '🥋';
        const color = getLineageColorCss(d.ln, '#f4e8d0');
        const name = d.name || `ศิษย์ #${this.sect.eid(v)}`;
        const isKo = !!d.ko;
        const healRemSec = d.st === 'heal' && !isKo ? this.sect.getHealRemainingSec(v) : null;
        let islandLabel = '⛩️ สำนัก';
        let islandTitle = 'อยู่ในสำนัก';
        if (d.st === 'raid' && d.isl >= 0) {
          const zName = this.sect.IS[d.isl]?.n || `เกาะ ${d.isl + 1}`;
          islandLabel = isKo ? `ก.${d.isl + 1} 🤕` : `เกาะ ${d.isl + 1}`;
          islandTitle = `เกาะ ${d.isl + 1}: ${zName}${isKo ? ' (บาดเจ็บหนัก)' : ''}`;
        } else if (d.st === 'abyss') {
          islandLabel = isKo ? 'คราส 🤕' : '🌑 คราส';
          islandTitle = `เกาะสุริยคราส ชั้น ${this.abyss.getSnapshot().depth}${isKo ? ' (บาดเจ็บหนัก)' : ''}`;
        } else if (d.st === 'tower') {
          islandLabel = v.towerJumpIn
            ? '💨 ข้ามเกาะ'
            : v.towerOnSect
              ? '🚶 แท่นเหาะ'
              : isKo
                ? 'นิรันดร์ 🤕'
                : '🏝️ นิรันดร์';
          islandTitle = v.towerJumpIn
            ? 'กำลังกระโดดข้ามสู่เกาะนิรันดร์'
            : v.towerOnSect
              ? 'กำลังเดินไปแท่นเหาะขอบเกาะเพื่อไปเกาะนิรันดร์'
              : `กำลังสู้ศึกบนเกาะนิรันดร์${isKo ? ' (หมดสติ)' : ''}`;
        } else if (d.st === 'heal') {
          islandLabel = '🏥 หมอ';
          islandTitle = 'พักฟื้นที่เรือนหมอ';
        }
        const cs = d.cStats;
        const dmgVal = cs?.dmg || 0;
        const dpsVal = dmgVal > 0 ? dmgVal / Math.max(2, cs?.combatSec || 2) : 0;
        const twParty = d.st === 'tower' ? this.sect.towerRun.party.find((m) => m.vsIdx === idx) : undefined;
        let targetKind: CombatHudRow['targetKind'] = null;
        if (!isKo && d.st === 'raid' && d.isl >= 0) {
          const hasMn = !!this.sect.MN[d.isl]?.some((m) => m.hp > 0);
          const hasBoss = !!this.sect.bossHP[d.isl]?.some((b) => b.hp > 0);
          if (d.fm && hasMn) targetKind = 'minion';
          else if (hasBoss) targetKind = 'boss';
          else if (hasMn) targetKind = 'minion';
        } else if (!isKo && d.st === 'abyss' && d.hp > 0) {
          const hasAbBoss = this.abyss.enemies.some((e) => e.isBoss && e.hp > 0);
          if (hasAbBoss) targetKind = 'abyssBoss';
          else if (this.abyss.enemies.length > 0) targetKind = 'abyssMob';
        } else if (!isKo && d.st === 'tower' && twParty) {
          const foe =
            this.sect.towerRun.enemies.find((e) => e.id === twParty.duelEnemyId) ??
            this.sect.towerRun.enemies[twParty.duelSlot];
          if (foe && foe.hp > 0) {
            targetKind = foe.isBoss || foe.isElite ? 'towerBoss' : 'towerMob';
          }
        }
        const hasGuard = (v.guardT || 0) > 0 || (v.av2?.guardT || 0) > 0 || (twParty?.guardT || 0) > 0;
        const hasShield = (v.shieldT || 0) > 0 || (twParty?.shieldT || 0) > 0;
        const hasAtkBuff =
          (v.teamAtkBuffT || 0) > 0 ||
          (twParty?.teamAtkBuffT || 0) > 0 ||
          (d.st === 'raid' &&
            d.isl >= 0 &&
            this.world.vs.some((r) => !r.wk && r.sx?.st === 'raid' && r.sx.isl === d.isl && (r.teamAtkBuffT || 0) > 0));
        const liveRowUltCd = v.skCds?.[2] || 0;
        const ultReady =
          !isKo &&
          (d.st === 'raid' || d.st === 'tower' || d.st === 'abyss') &&
          hasLineage(d.ln) &&
          d.lv >= SKILL_UNLOCK_LVS.ult &&
          Math.max(0, liveRowUltCd) <= 0.1;
        const rowAtkSpd = getDiscipleAttackSpeed(d);
        const skillCds = hasLineage(d.ln)
          ? getLineageSkills(d.ln)
              .slice(1)
              .map((sk, sIdx) => {
                const unlocked = d.lv >= sk.unlockLv;
                const cdRem = v.skCds ? Math.max(0, v.skCds[sIdx] || 0) : 0;
                const cdMax = Math.max(0.1, sk.cd * rowAtkSpd.skillCdScale, cdRem);
                return {
                  slot: sk.slot,
                  icon: sk.icon,
                  name: sk.name,
                  cdRem,
                  cdMax,
                  unlocked,
                };
              })
          : undefined;
        const isFollowed =
          this.followedActor?.kind === 'disciple' && this.followedActor.vsIdx === idx;
        combatRows.push({
          vsIdx: idx,
          name,
          icon,
          color,
          lv: d.lv,
          cp: this.sect.cp(d),
          ln: d.ln,
          st: d.st,
          ko: isKo,
          isl: d.isl,
          islandLabel,
          islandTitle,
          hpPct,
          healRemSec,
          dmg: dmgVal,
          taken: cs?.taken || 0,
          heal: cs?.heal || 0,
          dps: dpsVal,
          targetKind,
          hasGuard,
          hasShield,
          hasAtkBuff,
          ultReady,
          skillCds,
          isFollowed,
        });
      }
      combatRows.sort((a, b) => {
        const aRaid = a.st === 'raid' || a.st === 'tower' || a.st === 'abyss' ? 0 : 1;
        const bRaid = b.st === 'raid' || b.st === 'tower' || b.st === 'abyss' ? 0 : 1;
        if (aRaid !== bRaid) return aRaid - bRaid;
        if (b.dmg !== a.dmg) return b.dmg - a.dmg;
        return a.vsIdx - b.vsIdx;
      });
    }

    const sectBuffs = this.sect.getSectLevelBuffs();
    const dailyState = this.sect.getSectDailyState();
    const dailyDoneCount = dailyState.quests.filter((q) => q.cur >= q.target).length;
    const villagerCount = this.world.vs.filter((v) => v.wk === 1).length;

    const mcResolved = mcState.active ? this.resolveManualRangeStatus() : null;
    const mcLocKind: 'sect' | 'raid' | 'tower' | 'abyss' = mcResolved?.locKind ?? 'sect';
    const mcZoneIdx = mcResolved?.zoneIdx ?? zoneIdx;
    const mcNearbyTarget: ManualControlHudState['nearbyTarget'] = mcResolved?.nearbyTarget ?? null;

    const manualControlHud: ManualControlHudState = {
      active: mcState.active,
      vsIdx: mcState.vsIdx,
      dashCd: Math.max(0, mcState.dashCd),
      dashCdMax: Math.max(0.2, mcState.dashCdMax),
      dashActive: mcState.dashT > 0,
      jumpActive: mcState.jumpY > 0.005 || mcState.jumpT > 0,
      jumpCount: mcState.jumpCount,
      gliding: mcState.gliding,
      unlockedZones: Math.max(1, Math.min(this.sect.IS.length, this.sect.st.un || 1)),
      zoneCount: this.sect.IS.length,
      canSwitchCount: this.world.vs.filter((x) => !x.wk && !!x.sx).length,
      locKind: mcLocKind,
      zoneIdx: mcZoneIdx,
      ceremonyLocked: this.sect.isDiscipleRitualLocked(
        mcState.vsIdx != null ? this.world.vs[mcState.vsIdx] : null
      ),
      nearbyTarget: mcNearbyTarget,
      workAction: mcResolved?.workAction ?? null,
      edgeJump: mcResolved?.edgeJump ?? null,
      warpCast: mcState.warpCast
        ? {
            dest: mcState.warpCast.dest,
            zoneIdx: mcState.warpCast.zoneIdx,
            label: mcState.warpCast.label,
            icon: mcState.warpCast.icon,
            pct: Math.round(
              Math.max(0, Math.min(1, mcState.warpCast.t / Math.max(0.1, mcState.warpCast.du))) * 100
            ),
            remSec: Math.max(0, mcState.warpCast.du - mcState.warpCast.t),
            totalSec: mcState.warpCast.du,
          }
        : null,
    };

    this.cb.onHud({
      run: this.run,
      pz: this.pz,
      won: !!this.won,
      era: this.world.era,
      eraText: ERA[this.world.era] || '',
      stage: this.world.stage,
      gems: Math.floor(this.gems),
      wood: Math.floor(this.world.wood),
      stone: Math.floor(this.world.stone),
      dirt: Math.floor(this.world.dirt),
      water: Math.floor(this.world.water),
      food: Math.floor(this.world.food),
      tools: this.world.tools,
      capR: this.world.capR,
      popE: this.sect.el_().length,
      villagerCount,
      eliteCap: this.world.eliteCap,
      totalPopCap: this.world.totalPopCap,
      qCount: this.sect.q,
      pendingRecruits: this.sect.getPendingRecruitCount(),
      nextRecruitSec: this.sect.getNextRecruitRemainingSec(),
      sectLv: sectBuffs.lv,
      sectExp: sectBuffs.exp,
      sectExpNeed: sectBuffs.need,
      sectTitle: sectBuffs.title,
      sectIcon: sectBuffs.icon,
      sectColor: sectBuffs.color,
      sectClaimable: this.sect.getSectClaimableCount(),
      dailyDoneCount,
      dailyTotalCount: dailyState.quests.length,
      labelMode: this.labelMode,
      qualityMode: this.qualityMode,
      perfTier: this.perfTier,
      camMode: this.camMode,
      viewIsl: this.sect.v,
      zoneIdx,
      zoneLocked,
      zoneUnlockReqLv,
      zonePrevKilled,
      maxDiscipleLv,
      nextLockedZone,
      questText: n ? n[0] : goalText,
      questReward: n ? n[2] : 0,
      questDone: !n,
      subGoalText: goalText,
      buildStatus,
      savingFlash: this.savingFlash,
      saveExists: !!this.ld,
      saveSummary: this.ld ? `👥 ${dn} ศิษย์ · 🪙 ${Math.floor(this.ld.gems || 0).toLocaleString('en')}` : '',
      lastSaveInfo: this.saveInfo(),
      storyCount: this.getUnlockedStoryKeys().length,
      unreadStoryCount: this.unreadStoryKeys.size,
      versionTick: this.versionTick,
      followedActor: followedActorHud,
      combatRows,
      towerActive:
        this.sect.towerRun.party.length > 0 ||
        this.world.vs.some((v) => !v.wk && (!!v.towerJumpIn || (v.sx?.st === 'tower' && !!v.towerOnSect))),
      towerPhase: this.sect.towerRun.phase,
      towerAutoClimb: this.sect.getTowerState().autoClimb,
      towerFighterCount:
        this.sect.towerRun.party.length +
        this.world.vs.filter((v) => !v.wk && (!!v.towerJumpIn || (v.sx?.st === 'tower' && !!v.towerOnSect))).length,
      towerMonsterCount: this.sect.towerRun.enemies.filter((e) => e.hp > 0).length,
      lineageScrolls: this.sect.getLineageScrolls(),
      enhanceWeaponLv: this.sect.getEnhanceState().weaponLv,
      enhanceArmorLv: this.sect.getEnhanceState().armorLv,
      enhanceLuckTokens: this.sect.getEnhanceLuckTokens(),
      lineageCeremonies: this.sect.getLineageCeremonies(),
      abyss: this.abyss ? this.abyss.getSnapshot() : null,
      manualControl: manualControlHud,
    });
  }

  public dispose(): void {
    this.disposed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.swTimeoutId !== null) {
      window.clearTimeout(this.swTimeoutId);
      this.swTimeoutId = null;
    }
    if (this.contextRestoreTimer !== null) {
      window.clearTimeout(this.contextRestoreTimer);
      this.contextRestoreTimer = null;
    }
    if (this.secTimer) clearInterval(this.secTimer);
    this.cleanupDomListeners();
    this.cleanupListeners();
    this.audio.stop();
    this.abyss?.dispose();
    this.fx.dispose();
    disposeNonSharedSubtree(this.scene);
    this.skyTex?.dispose();
    this.envRT?.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    if (this.labelRoot.parentElement === this.container) {
      this.container.removeChild(this.labelRoot);
    }
    if (this.dmgRoot.parentElement === this.container) {
      this.container.removeChild(this.dmgRoot);
    }
    if (this.popRoot.parentElement === this.container) {
      this.popRoot.replaceChildren();
      this.container.removeChild(this.popRoot);
    }
    this.labelPool.length = 0;
    this.actPopPool.length = 0;
    this.actorPopState.clear();
    this.hpBarPool.length = 0;
    this.dmgPool.length = 0;
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
