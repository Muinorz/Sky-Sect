import * as THREE from 'three';
import type {
  AbyssMonsterKind,
  AbyssPhaseId,
  AbyssRelicId,
  AbyssSaveState,
  AvatarRig,
  DiscipleData,
  GearItem,
  GearSlot,
  LineageSkillDef,
  SectState,
  SkillSlotKey,
  VillagerEntity,
} from '../types/game';
import { KO_HP_THRESHOLD_RATIO } from './sectActorMeta';
import {
  ABYSS_ALTAR_RADIUS,
  ABYSS_CHEST_RADIUS,
  ABYSS_CHEST_SLOTS,
  ABYSS_EXCHANGES,
  ABYSS_GATE_PILLARS,
  ABYSS_GRADES,
  ABYSS_ISLE_POS,
  ABYSS_ISLE_SURFACE_Y,
  ABYSS_MAX_MOBS,
  ABYSS_MAX_SQUAD,
  ABYSS_MOB_POOL,
  ABYSS_MONSTERS,
  ABYSS_OBELISK_COUNT,
  ABYSS_OBELISK_LOCAL,
  ABYSS_OBELISK_RADIUS,
  ABYSS_PHASES,
  ABYSS_PLAYABLE_RADIUS,
  ABYSS_RELICS,
  computeAbyssEnemyStats,
  getAbyssExchangeEssenceGain,
  getAbyssPhaseDef,
  getAbyssRelicCost,
  normalizeAbyssState,
  rollAbyssMobGrade,
  type AbyssExchangeId,
  type AbyssHudSnapshot,
  type AbyssMobGrade,
} from './abyss';
import type { SfxKey, SfxOptions } from './audio';
import {
  createWeaponFxPoints,
  emitChargeChannelFx,
  emitChargedWeaponFx,
  emitCombatFx,
  getChargeHoldDuration,
  type CombatFxContext,
} from './combatFx';
import { getLineageSkills, getWeaponCategoryPerk, LN, MV } from './constants';
import {
  advanceActiveCombatSwing,
  COMBAT_BRAIN_TUNING,
  computeSkillCooldown,
  getSkillDurationMul,
  resetCombatAttackState,
  shouldHoldCombatFooting,
  stepAiCombatBrain,
  stepManualCombatBrain,
  type CombatBrainEnv,
} from './discipleCombatBrain';
import {
  hideRigTurret,
  stepCombatAvatarAnimation,
  stepHulkRigVisual,
  syncTacticianTurret,
  type ChargedComboStep,
  computeBackstepPos,
  computeBlinkBehindPos,
  computeDashThroughPos,
} from './discipleRigAnimator';
import {
  pointToSegmentDistSq,
  upsertCompanion,
  upsertGroundZone,
  type ActiveCompanion,
  type ActiveGroundZone,
} from './combatGimmicks';
import {
  ARMOR_SLOTS,
  evalManualDashSpeedMul,
  getDiscipleAttackRange,
  getDiscipleAttackSpeed,
  getDiscipleMoveSpeed,
  getDiscipleWeaponCategory,
  getManualWalkSpeed,
  getWeaponAnimGroup,
  getWeaponCombatProfile,
  MANUAL_AIR_SPEED_MUL,
  MANUAL_ATTACK_WALK_MUL,
  MANUAL_DASH_DURATION,
  MANUAL_GLIDE_MIN_SPEED_MUL,
  MANUAL_GLIDE_SPEED_MUL,
  MANUAL_GUARD_WALK_MUL,
  MANUAL_SKILL_WALK_MUL,
  rollGearItem,
  type WeaponSpecialAttack,
} from './gear';
import {
  COMBAT_PHYSICS_CONFIG,
  stepWeightedIsometricMovement,
  triggerManualHitstop,
  type AttackPhaseSpec,
} from './manualCombatPhysics';
import {
  animateAbyssMonster,
  buildAbyssMonsterMesh,
  createEclipseIsle,
  setAbyssMonsterVisualFade,
  type AbyssMonsterRig,
  type EclipseIsleHandle,
} from './models/abyssIsle';
import {
  applyMonsterSlainStep,
  applyMonsterVanishStep,
  evalMonsterSpawnIntro,
  resetMonsterVisualFade,
  type MonsterSlainAnimOpts,
  type MonsterVanishAnimOpts,
} from './monsterLifecycleAnim';
import { disposeNonSharedSubtree } from './materials';
import type { FxSystem } from './models/fx';
import {
  evalQinggongJump,
  stepManualGlideVelocity,
  type ManualControlState,
} from './world';

const STEER_RAY_FRACS: readonly number[] = [0.32, 0.66, 1.0];
const STEER_SWEEP_ANGLES: readonly number[] = [0.42, 0.82, 1.24, 1.66, 2.08, 2.5, 2.88];
const STEER_SIGNS: readonly (1 | -1)[] = [1, -1];
const SKILL_PRIORITY_SLOTS: readonly number[] = [1, 0];
const ABYSS_LOW_HP_RETREAT_RATIO = 0.25;
const ABYSS_AUTO_REFILL_SEC = 2.2;
const ABYSS_AUTO_CHEST_SEC = 2.5;
const ABYSS_AUTO_SEAL_SEC = 3.8;
const ABYSS_AUTO_RELIC_SEC = 4.0;
const ABYSS_VANISH_OPTS: MonsterVanishAnimOpts = {
  lift: 0.34,
  minScale: 0.18,
  totalYawSpin: 1.65,
  glowHex: 0xc4b5fd,
  emBoost: 0.35,
};
const ABYSS_SLAIN_BOSS_OPTS: MonsterSlainAnimOpts = {
  kbDist: 0.42,
  tiltXEnd: -0.68,
  tiltZEnd: 0.34,
  wobbleYaw: true,
  hopStyle: 'abyss',
};
const ABYSS_SLAIN_MOB_OPTS: MonsterSlainAnimOpts = {
  kbDist: 0.32,
  tiltXEnd: -0.68,
  tiltZEnd: 0.34,
  wobbleYaw: true,
  hopStyle: 'abyss',
};

export interface AbyssEnemyRuntime {
  id: number;
  kind: AbyssMonsterKind;
  grade: AbyssMobGrade;
  name: string;
  icon: string;
  isBoss: boolean;
  isElite: boolean;
  lv: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  cp: number;
  exp: number;
  coins: number;
  essence: number;
  shardMin: number;
  shardMax: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  homeX: number;
  homeZ: number;
  wanderT: number;
  wanderAng: number;
  atkCd: number;
  specialCd: number;
  shieldT: number;
  swingT: number;
  hurtT: number;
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
  dotOwnerVsIdx?: number;
  dotTickAcc?: number;
  scale: number;
  seed: number;
  accentHex: number;
  spawnIntroT?: number;
  spawnIntroDur?: number;
  fadeDirty?: boolean;
  steerSide?: 1 | -1;
  detourYaw?: number;
  detourT?: number;
  stuckT?: number;
  lastCheckX?: number;
  lastCheckZ?: number;
  targetVsIdx?: number | null;
  windupT?: number;
  windupDur?: number;
  windupKind?: 'basic' | 'sovereign_slam';
  windupTargetVsIdx?: number;
  mesh: THREE.Group;
  rig: AbyssMonsterRig;
}

interface AbyssDyingEnemy {
  mode: 'slain' | 'vanish';
  mesh: THREE.Group;
  rig: AbyssMonsterRig;
  x: number;
  z: number;
  yaw: number;
  hitYaw: number;
  baseScale: number;
  accentHex: number;
  killerCol: number;
  t: number;
  dur: number;
  isBoss: boolean;
}

export interface AbyssSquadMember {
  vsIdx: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  cd: number;
  swingT: number;
  walkPhase: number;
  walkBlend?: number;
  deployWaitT?: number;
  strideMul?: number;
  steerSide?: 1 | -1;
  detourYaw?: number;
  detourT?: number;
  stuckT?: number;
  lastCheckX?: number;
  lastCheckZ?: number;
  flankA?: number;
  strafeDir?: 1 | -1;
  strafeT?: number;
  targetObeliskId?: number | null;
  riftEnterT?: number;
  riftEnterDur?: number;
  roamX: number;
  roamZ: number;
  roamT: number;
  sealCd: number;
  targetEnemyId: number | null;
  swt?: number;
  swD?: number;
  drawn?: number;
  lungeDone?: boolean;
  comboStep?: number;
  pendingSkill?: LineageSkillDef | null;
  pendingSkillIdx?: number;
  pendingSkillSlot?: SkillSlotKey | null;
  isSkill?: boolean;
  phaseSpec?: AttackPhaseSpec | null;
  sectCombatHoldT?: number;
  wFxColor?: number;
  chg?: number;
  pendingCharge?: boolean;
  chargeHold?: boolean;
  chargeT?: number;
  chargeDur?: number;
  chargeFxCd?: number;
  chargeSeq?: ChargedComboStep[] | null;
  chargeStepIdx?: number;
  comboPause?: number;
  jumpT?: number;
  jumpDur?: number;
  jumpH?: number;
  jumpType?: 'leap' | 'slam' | 'dodge';
  landT?: number;
  combo?: number;
  ch?: number[];
  ci?: number;
  postCombatPauseT?: number;
  jumpCd?: number;
  pz?: number[];
  readyT?: number;
  guardT?: number;
  guardDur?: number;
  guardCd?: number;
  guardCdMax?: number;
  guardFxCd?: number;
}

export interface AbyssInteractPrompt {
  kind: 'obelisk' | 'chest';
  id: number;
  label: string;
  icon: string;
  dist: number;
  x: number;
  z: number;
}

export interface AbyssHost {
  scene: THREE.Scene;
  fx: FxSystem;
  st: SectState;
  getVillagers: () => VillagerEntity[];
  getManualControl: () => ManualControlState;
  getFrTime: () => number;
  isFar: () => boolean;
  getSectLevel: () => number;
  ensureAvatar: (v: VillagerEntity) => AvatarRig;
  detachFromOtherActivity: (vsIdx: number) => void;
  returnToSectHome: (vsIdx: number) => void;
  onDiscipleKoReturnToRest: (vsIdx: number, isLowHpRetreat?: boolean) => void;
  isRitualLocked: (v: VillagerEntity | null | undefined) => boolean;
  getEffectiveStats: (d: DiscipleData) => number[];
  getCombatAtk: (d: DiscipleData, eff?: number[]) => number;
  getSkillPower: (d: DiscipleData, eff?: number[]) => number;
  getDefenseProfile: (d: DiscipleData) => { dodgeChance: number; guardDur: number; guardCd: number; guardChance: number };
  maxHpOf: (d: DiscipleData) => number;
  grantExp: (v: VillagerEntity, gain: number) => void;
  autoLootGear: (item: GearItem, preferredV?: VillagerEntity | null) => { equippedName?: string; soldCoins: number };
  addGems: (delta: number) => void;
  addLuckTokens: (delta: number) => void;
  addLineageScrolls: (delta: number) => void;
  addStarStones: (delta: number) => void;
  pop: (x: number, z: number, text: string) => void;
  dmg: (x: number, y: number, z: number, text: string, kind: 'player' | 'crit' | 'enemy' | 'skill') => void;
  toast: (msg: string) => void;
  sfx: (key: SfxKey, x?: number, z?: number, opts?: SfxOptions) => void;
  onShake: (amt: number) => void;
  onUiSync: () => void;
  onSaveSoon: () => void;
  isViewingAbyss: () => boolean;
  getHeroName: (v: VillagerEntity, vsIdx: number) => string;
}

function clampAngleDiff(a: number, b: number): number {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export class AbyssRuntime {
  public readonly isle: EclipseIsleHandle;
  public readonly enemies: AbyssEnemyRuntime[] = [];
  public readonly squad = new Map<number, AbyssSquadMember>();
  public readonly activeChests = new Set<number>();
  public obeliskLit: boolean[] = [false, false, false];

  private host: AbyssHost;
  private nextEnemyId = 1;
  private phaseIdx = 0;
  private phaseElapsed = 0;
  private mobSpawnCd = 1.2;
  private chestSpawnCd = 24;
  private bossCooldown = 0;
  private autoSealCd = ABYSS_AUTO_SEAL_SEC;
  private autoChestCd = ABYSS_AUTO_CHEST_SEC;
  private autoRefillCd = 1.8;
  private autoRelicCd = ABYSS_AUTO_RELIC_SEC;
  private recentKoCount = 0;
  private enemyGroup: THREE.Group;
  private dyingEnemies: AbyssDyingEnemy[] = [];
  private activeZones: ActiveGroundZone[] = [];
  private activeCompanions: ActiveCompanion[] = [];
  private lastVisible = false;
  private readonly weaponPts = createWeaponFxPoints();
  private readonly combatFxCtx: CombatFxContext;

  // Pre-allocated zero-GC scratch containers for hot simulation loops
  private readonly _clampOut = { x: 0, z: 0 };
  private readonly _clampGoalOut = { x: 0, z: 0 };
  private readonly _clampCandOut = { x: 0, z: 0 };
  private readonly _steerOut = { ux: 0, uz: 1, yieldMul: 1 };
  private readonly _nearestOut: { enemy: AbyssEnemyRuntime; dist: number } = {
    enemy: null as unknown as AbyssEnemyRuntime,
    dist: Infinity,
  };
  private readonly _glideOut = { vx: 0, vz: 0, yaw: 0 };
  private readonly _moveStepIn = {
    vx: 0,
    vz: 0,
    inputX: 0,
    inputZ: 0,
    maxSpeed: 1,
    isAirborne: false,
    isCombatLocked: false,
    turnLagT: 0,
    dt: 0.016,
  };
  private readonly _squadIterScratch: AbyssSquadMember[] = [];
  private readonly _squadIdsScratch: number[] = [];
  private readonly _aliveIdsScratch: number[] = [];
  private readonly _activeVScratch: VillagerEntity[] = [];
  private readonly _enemyHitScratch: AbyssEnemyRuntime[] = [];
  private readonly _enemyDistScratch: number[] = [];
  private readonly _skillTargetsScratch: AbyssEnemyRuntime[] = [];
  private readonly _freeChestsScratch: number[] = [];
  private _chargeSpecScratch: WeaponSpecialAttack | null = null;

  constructor(host: AbyssHost) {
    this.host = host;
    this.combatFxCtx = {
      fx: host.fx,
      skins: host.st.skins,
      pts: this.weaponPts,
      sfx: (key, x, z, opts) => host.sfx(key, x, z, opts),
    };
    this.host.st.abyss = normalizeAbyssState(this.host.st.abyss);
    this.isle = createEclipseIsle(host.scene);
    this.enemyGroup = new THREE.Group();
    this.enemyGroup.name = 'eclipse_isle_enemies';
    this.enemyGroup.visible = false;
    host.scene.add(this.enemyGroup);

    // Seed initial pack of mysterious creatures & 1 starter Rift Chest to invite immediate discovery
    this.seedInitialEntities();
  }

  private getCombatFxCtx(): CombatFxContext {
    this.combatFxCtx.skins = this.host.st.skins;
    return this.combatFxCtx;
  }

  private syncRigForCombatFx(m: AbyssSquadMember, v: VillagerEntity, isManual: boolean): AvatarRig {
    const rig = this.host.ensureAvatar(v);
    const mc = this.host.getManualControl();
    const manualJumpY = isManual ? Math.max(0, mc.jumpY || 0) : 0;
    let aiJumpY = 0;
    if ((m.jumpT || 0) > 0) {
      const jDur = m.jumpDur || 0.96;
      const jU = Math.max(0, Math.min(1, 1 - (m.jumpT || 0) / jDur));
      aiJumpY = evalQinggongJump(jU, m.jumpType === 'slam' ? 1.22 : 1.32).arc * (m.jumpH || 0.56);
    }
    const wy = this.surfaceY + Math.max(manualJumpY, aiJumpY);
    const scale = 0.37 * ((v.hulkFormT || 0) > 0 ? v.hulkScale || 1.52 : 1);
    rig.grp.position.set(m.x, wy, m.z);
    rig.grp.rotation.set(0, m.yaw, 0);
    rig.grp.scale.setScalar(scale);
    if (!this.host.isFar()) {
      rig.grp.visible = true;
    }
    if (rig.sw) rig.sw.visible = true;
    if (rig.swL) rig.swL.visible = true;
    return rig;
  }

  private getAbyssEnemyStatusHex(en: AbyssEnemyRuntime): number {
    if ((en.stunT || 0) > 0) return 0xfacc15;
    if ((en.burnT || 0) > 0) return 0xf97316;
    if ((en.poisonT || 0) > 0) return 0x22c55e;
    if ((en.bleedT || 0) > 0) return 0xef4444;
    if ((en.armorBreakT || 0) > 0) return 0x38bdf8;
    if ((en.vulnT || 0) > 0) return 0xa855f7;
    if ((en.markT || 0) > 0) return 0xf43f5e;
    if ((en.weakenT || 0) > 0) return 0x94a3b8;
    return 0;
  }

  public get state(): AbyssSaveState {
    if (!this.host.st.abyss) {
      this.host.st.abyss = normalizeAbyssState(null);
    }
    return this.host.st.abyss;
  }

  public getPhaseId(): AbyssPhaseId {
    return ABYSS_PHASES[this.phaseIdx]?.id ?? 'dim';
  }

  private get cx(): number {
    return ABYSS_ISLE_POS[0];
  }

  private get cz(): number {
    return ABYSS_ISLE_POS[2];
  }

  public get surfaceY(): number {
    return ABYSS_ISLE_SURFACE_Y;
  }

  private seedInitialEntities(animateTransition = false): void {
    if (animateTransition && this.lastVisible) {
      this.vanishLivingEnemies(!this.host.isFar());
    } else {
      this.clearEnemies();
    }
    const skipIntro = !this.lastVisible;
    for (let i = 0; i < 6; i++) {
      this.spawnMob(skipIntro);
    }
    this.activeChests.clear();
    this.activeChests.add(Math.floor(Math.random() * 5));
  }

  public resetForNewGame(): void {
    this.squad.clear();
    this.host.st.abyss = normalizeAbyssState(null);
    this.obeliskLit = [false, false, false];
    this.phaseIdx = 0;
    this.phaseElapsed = 0;
    this.mobSpawnCd = 1.2;
    this.chestSpawnCd = 24;
    this.bossCooldown = 0;
    this.recentKoCount = 0;
    this.lastVisible = false;
    this.isle.group.visible = false;
    this.enemyGroup.visible = false;
    this.seedInitialEntities();
  }

  public resetForLoadedGame(): void {
    this.squad.clear();
    this.host.st.abyss = normalizeAbyssState(this.host.st.abyss);
    this.obeliskLit = [false, false, false];
    this.phaseIdx = 0;
    this.phaseElapsed = 0;
    this.mobSpawnCd = 1.2;
    this.chestSpawnCd = 24;
    this.bossCooldown = 0;
    this.recentKoCount = 0;
    this.lastVisible = false;
    this.isle.group.visible = false;
    this.enemyGroup.visible = false;
    this.seedInitialEntities();
  }

  private vanishLivingEnemies(withFx: boolean): void {
    const dur = 0.44;
    for (const en of this.enemies) {
      if (withFx) {
        this.host.fx.eternalMonsterVanishFx(en.x, this.surfaceY, en.z, en.accentHex, Math.max(0.85, en.scale * 1.15));
      }
      if (this.dyingEnemies.length >= 14) {
        const oldest = this.dyingEnemies.shift();
        if (oldest) {
          this.enemyGroup.remove(oldest.mesh);
          disposeNonSharedSubtree(oldest.mesh);
        }
      }
      en.rig.body.position.y = 0;
      en.rig.body.rotation.set(0, 0, 0);
      en.rig.body.scale.set(1, 1, 1);
      if (en.rig.shieldGroup) en.rig.shieldGroup.visible = false;
      if (en.rig.statusAura) en.rig.statusAura.visible = false;
      this.dyingEnemies.push({
        mode: 'vanish',
        mesh: en.mesh,
        rig: en.rig,
        x: en.x,
        z: en.z,
        yaw: en.yaw,
        hitYaw: en.yaw + Math.PI,
        baseScale: en.scale,
        accentHex: en.accentHex,
        killerCol: 0xc4b5fd,
        t: dur,
        dur,
        isBoss: en.isBoss,
      });
    }
    this.enemies.length = 0;
  }

  private clearEnemies(): void {
    for (const en of this.enemies) {
      this.enemyGroup.remove(en.mesh);
      disposeNonSharedSubtree(en.mesh);
    }
    this.enemies.length = 0;
    for (const d of this.dyingEnemies) {
      this.enemyGroup.remove(d.mesh);
      disposeNonSharedSubtree(d.mesh);
    }
    this.dyingEnemies.length = 0;
    this.activeZones.length = 0;
    this.activeCompanions.length = 0;
  }

  public restoreSavedSquad(): void {
    const saved = [...(this.state.squadIndices || [])];
    const vs = this.host.getVillagers();
    const valid: number[] = [];
    for (let i = 0; i < saved.length; i++) {
      const idx = saved[i];
      const v = vs[idx];
      if (!v || v.wk || !v.sx || v.sx.ko || this.host.isRitualLocked(v)) continue;
      if (v.sx.st === 'raid' || v.sx.st === 'tower' || v.sx.st === 'heal') continue;
      const ang = Math.PI / 2 + (i - (saved.length - 1) * 0.5) * 0.42;
      const r = 6.5 + (i % 2) * 1.45;
      const res = this.deployDisciple(
        idx,
        this.cx + Math.cos(ang) * r,
        this.cz + Math.sin(ang) * r,
        true,
        0.2 + i * 0.45
      );
      if (res.ok) valid.push(idx);
    }
    // Also attach any disciple whose saved d.st was already 'abyss'
    let extraSlot = valid.length;
    for (let idx = 0; idx < vs.length; idx++) {
      const v = vs[idx];
      if (!v || v.wk || !v.sx || v.sx.st !== 'abyss') continue;
      if (this.squad.has(idx)) continue;
      if (this.squad.size < ABYSS_MAX_SQUAD && !v.sx.ko && !this.host.isRitualLocked(v)) {
        const ang = Math.PI / 2 + (extraSlot - 2) * 0.44 + randRange(-0.15, 0.15);
        const r = 6.6 + (extraSlot % 2) * 1.4;
        const res = this.deployDisciple(
          idx,
          this.cx + Math.cos(ang) * r,
          this.cz + Math.sin(ang) * r,
          true,
          0.25 + extraSlot * 0.45
        );
        if (res.ok) {
          valid.push(idx);
          extraSlot++;
        }
      } else {
        this.host.returnToSectHome(idx);
      }
    }
    this.state.squadIndices = Array.from(new Set(valid)).slice(0, ABYSS_MAX_SQUAD);
  }

  public syncSavedSquadIndices(): void {
    const out = this.state.squadIndices;
    out.length = 0;
    for (const k of this.squad.keys()) {
      if (out.length >= ABYSS_MAX_SQUAD) break;
      out.push(k);
    }
  }

  private clampToIslandInto(x: number, z: number, pad: number, out: { x: number; z: number }): void {
    let lx = x - this.cx;
    let lz = z - this.cz;
    const maxR = ABYSS_PLAYABLE_RADIUS - Math.max(0.78, pad);
    const minOb = ABYSS_OBELISK_RADIUS + pad * 0.35;
    const minChest = ABYSS_CHEST_RADIUS + pad * 0.25;

    for (let pass = 0; pass < 2; pass++) {
      const r = Math.hypot(lx, lz);
      if (r > maxR && r > 1e-4) {
        lx = (lx / r) * maxR;
        lz = (lz / r) * maxR;
      }
      for (let i = 0; i < ABYSS_OBELISK_LOCAL.length; i++) {
        const ob = ABYSS_OBELISK_LOCAL[i];
        const dx = lx - ob.x;
        const dz = lz - ob.z;
        const d = Math.hypot(dx, dz);
        if (d < minOb) {
          const ang = d > 1e-4 ? Math.atan2(dz, dx) : i * 2.1;
          lx = ob.x + Math.cos(ang) * minOb;
          lz = ob.z + Math.sin(ang) * minOb;
        }
      }
      for (let i = 0; i < ABYSS_GATE_PILLARS.length; i++) {
        const gp = ABYSS_GATE_PILLARS[i];
        const dx = lx - gp.x;
        const dz = lz - gp.z;
        const d = Math.hypot(dx, dz);
        const minGp = gp.r + pad * 0.3;
        if (d < minGp) {
          const ang = d > 1e-4 ? Math.atan2(dz, dx) : Math.atan2(-gp.z, -gp.x);
          lx = gp.x + Math.cos(ang) * minGp;
          lz = gp.z + Math.sin(ang) * minGp;
        }
      }
      for (const slotIdx of this.activeChests) {
        const slot = ABYSS_CHEST_SLOTS[slotIdx];
        if (!slot) continue;
        const dx = lx - slot[0];
        const dz = lz - slot[1];
        const d = Math.hypot(dx, dz);
        if (d < minChest) {
          const ang = d > 1e-4 ? Math.atan2(dz, dx) : slotIdx * 1.4;
          lx = slot[0] + Math.cos(ang) * minChest;
          lz = slot[1] + Math.sin(ang) * minChest;
        }
      }
      if (ABYSS_ALTAR_RADIUS > 0) {
        const minAltar = ABYSS_ALTAR_RADIUS + pad * 0.35;
        const ar = Math.hypot(lx, lz);
        if (ar < minAltar) {
          const ang = ar > 1e-4 ? Math.atan2(lz, lx) : Math.PI / 2;
          lx = Math.cos(ang) * minAltar;
          lz = Math.sin(ang) * minAltar;
        }
      }
      const rEnd = Math.hypot(lx, lz);
      if (rEnd > maxR && rEnd > 1e-4) {
        lx = (lx / rEnd) * maxR;
        lz = (lz / rEnd) * maxR;
      }
    }
    out.x = this.cx + lx;
    out.z = this.cz + lz;
  }

  public clampToIsland(x: number, z: number, pad = 0.58): { x: number; z: number } {
    this.clampToIslandInto(x, z, pad, this._clampOut);
    return { x: this._clampOut.x, z: this._clampOut.z };
  }

  private isWorldBlocked(
    wx: number,
    wz: number,
    pad: number,
    ignoreObeliskId?: number | null,
    ignoreChestId?: number | null
  ): boolean {
    const lx = wx - this.cx;
    const lz = wz - this.cz;
    const r = Math.hypot(lx, lz);
    if (r > ABYSS_PLAYABLE_RADIUS - Math.max(0.84, pad)) return true;
    if (ABYSS_ALTAR_RADIUS > 0 && r < ABYSS_ALTAR_RADIUS + pad * 0.48) return true;
    const minOb = ABYSS_OBELISK_RADIUS + pad * 0.48;
    for (let i = 0; i < ABYSS_OBELISK_LOCAL.length; i++) {
      if (ignoreObeliskId === i) continue;
      const ob = ABYSS_OBELISK_LOCAL[i];
      if (Math.hypot(lx - ob.x, lz - ob.z) < minOb) return true;
    }
    for (let i = 0; i < ABYSS_GATE_PILLARS.length; i++) {
      const gp = ABYSS_GATE_PILLARS[i];
      if (Math.hypot(lx - gp.x, lz - gp.z) < gp.r + pad * 0.36) return true;
    }
    const minChest = ABYSS_CHEST_RADIUS + pad * 0.32;
    for (const slotIdx of this.activeChests) {
      if (ignoreChestId === slotIdx) continue;
      const slot = ABYSS_CHEST_SLOTS[slotIdx];
      if (!slot) continue;
      if (Math.hypot(lx - slot[0], lz - slot[1]) < minChest) return true;
    }
    return false;
  }

  private minObstacleClearance(wx: number, wz: number): number {
    const lx = wx - this.cx;
    const lz = wz - this.cz;
    const r = Math.hypot(lx, lz);
    let minGap = ABYSS_PLAYABLE_RADIUS - 0.8 - r;
    if (ABYSS_ALTAR_RADIUS > 0) {
      minGap = Math.min(minGap, r - ABYSS_ALTAR_RADIUS);
    }
    for (let i = 0; i < ABYSS_OBELISK_LOCAL.length; i++) {
      const ob = ABYSS_OBELISK_LOCAL[i];
      minGap = Math.min(minGap, Math.hypot(lx - ob.x, lz - ob.z) - ABYSS_OBELISK_RADIUS);
    }
    for (let i = 0; i < ABYSS_GATE_PILLARS.length; i++) {
      const gp = ABYSS_GATE_PILLARS[i];
      minGap = Math.min(minGap, Math.hypot(lx - gp.x, lz - gp.z) - gp.r);
    }
    for (const slotIdx of this.activeChests) {
      const slot = ABYSS_CHEST_SLOTS[slotIdx];
      if (!slot) continue;
      minGap = Math.min(minGap, Math.hypot(lx - slot[0], lz - slot[1]) - ABYSS_CHEST_RADIUS);
    }
    return minGap;
  }

  private isRayBlocked(
    x: number,
    z: number,
    ang: number,
    lookLen: number,
    lenScale: number,
    bodyPad: number,
    ignoreObeliskId?: number | null,
    ignoreChestId?: number | null
  ): boolean {
    const sx = Math.sin(ang);
    const sz = Math.cos(ang);
    const L = lookLen * lenScale;
    for (let i = 0; i < STEER_RAY_FRACS.length; i++) {
      const f = STEER_RAY_FRACS[i];
      const px = x + sx * L * f;
      const pz = z + sz * L * f;
      if (this.isWorldBlocked(px, pz, bodyPad, ignoreObeliskId, ignoreChestId)) {
        return true;
      }
    }
    return false;
  }

  private steerPath(
    x: number,
    z: number,
    tx: number,
    tz: number,
    bodyPad: number,
    actor: {
      steerSide?: 1 | -1;
      detourYaw?: number;
      detourT?: number;
      stuckT?: number;
      lastCheckX?: number;
      lastCheckZ?: number;
    },
    dt: number,
    isSquad: boolean,
    selfVsIdx: number,
    selfEnemyId: number,
    ignoreObeliskId?: number | null,
    ignoreChestId?: number | null
  ): { ux: number; uz: number; yieldMul: number } {
    const dx = tx - x;
    const dz = tz - z;
    const dist = Math.hypot(dx, dz);
    if (dist < 1e-4) {
      this._steerOut.ux = 0;
      this._steerOut.uz = 0;
      this._steerOut.yieldMul = 1;
      return this._steerOut;
    }

    let ux = dx / dist;
    let uz = dz / dist;
    const baseUx = ux;
    const baseUz = uz;
    let yieldMul = 1;

    // 1. Peer-to-peer avoidance & natural queue yielding (prevent body stacking)
    let pax = 0;
    let paz = 0;
    if (isSquad) {
      for (const peer of this.squad.values()) {
        if (peer.vsIdx === selfVsIdx) continue;
        const pdx = x - peer.x;
        const pdz = z - peer.z;
        const pd = Math.hypot(pdx, pdz);
        const avoidR = 1.24;
        if (pd > 1e-4 && pd < avoidR) {
          const rx = pdx / pd;
          const rz = pdz / pd;
          const aheadDot = baseUx * -rx + baseUz * -rz;
          const side = baseUx * -rz + baseUz * rx >= 0 ? 1 : -1;
          const w = ((avoidR - pd) / avoidR) * (aheadDot > 0.25 ? 1.25 : 0.72);
          pax += (rx * 0.62 - rz * side * 0.86) * w;
          paz += (rz * 0.62 + rx * side * 0.86) * w;
          if (aheadDot > 0.55 && pd < 1.08) {
            yieldMul = Math.min(yieldMul, 0.58 + 0.32 * (pd / 1.08));
          }
        }
      }
      for (let i = 0; i < this.enemies.length; i++) {
        const en = this.enemies[i];
        if (en.hp <= 0) continue;
        const edx = x - en.x;
        const edz = z - en.z;
        const ed = Math.hypot(edx, edz);
        const avoidE = en.isBoss ? 1.95 : 0.95;
        if (ed > 1e-4 && ed < avoidE && dist > 1.35) {
          const rx = edx / ed;
          const rz = edz / ed;
          const side = baseUx * -rz + baseUz * rx >= 0 ? 1 : -1;
          const w = ((avoidE - ed) / avoidE) * 0.75;
          pax += (rx * 0.55 - rz * side * 0.85) * w;
          paz += (rz * 0.55 + rx * side * 0.85) * w;
        }
      }
    } else if (selfEnemyId >= 0) {
      for (let i = 0; i < this.enemies.length; i++) {
        const other = this.enemies[i];
        if (other.id === selfEnemyId || other.hp <= 0) continue;
        const edx = x - other.x;
        const edz = z - other.z;
        const ed = Math.hypot(edx, edz);
        const avoidE = other.isBoss ? 2.0 : 1.15;
        if (ed > 1e-4 && ed < avoidE) {
          const rx = edx / ed;
          const rz = edz / ed;
          const side = baseUx * -rz + baseUz * rx >= 0 ? 1 : -1;
          const w = ((avoidE - ed) / avoidE) * 0.95;
          pax += (rx * 0.65 - rz * side * 0.82) * w;
          paz += (rz * 0.65 + rx * side * 0.82) * w;
        }
      }
    }

    if (pax !== 0 || paz !== 0) {
      const ax = ux + pax;
      const az = uz + paz;
      const al = Math.hypot(ax, az);
      if (al > 1e-4) {
        ux = ax / al;
        uz = az / al;
      }
    }

    // 2. Multi-ray obstacle lookahead
    if (actor.steerSide == null) {
      actor.steerSide = Math.random() < 0.5 ? 1 : -1;
    }
    const lookLen = Math.min(2.35, Math.max(0.65, dist * 0.88));

    // 3. Stuck detection & persistent detour commitment
    if (actor.lastCheckX == null || actor.lastCheckZ == null) {
      actor.lastCheckX = x;
      actor.lastCheckZ = z;
      actor.stuckT = 0;
    }
    actor.stuckT = (actor.stuckT || 0) + dt;
    if ((actor.detourT || 0) > 0) {
      actor.detourT = Math.max(0, (actor.detourT || 0) - dt);
    }

    const baseAim = Math.atan2(ux, uz);
    if (actor.stuckT >= 0.36) {
      const movedDist = Math.hypot(x - actor.lastCheckX, z - actor.lastCheckZ);
      actor.lastCheckX = x;
      actor.lastCheckZ = z;
      actor.stuckT = 0;
      if (movedDist < 0.11 && dist > 0.75) {
        let bestCand = -999;
        let bestScore = -1e9;
        for (let k = 0; k < 12; k++) {
          const ca = (k / 12) * Math.PI * 2;
          if (!this.isRayBlocked(x, z, ca, lookLen, 0.85, bodyPad, ignoreObeliskId, ignoreChestId)) {
            const angDiff = clampAngleDiff(baseAim, ca);
            const align = Math.cos(angDiff);
            const sc = align + (actor.steerSide === (angDiff >= 0 ? 1 : -1) ? 0.25 : 0);
            if (sc > bestScore) {
              bestScore = sc;
              bestCand = ca;
            }
          }
        }
        if (bestCand > -900) {
          actor.detourYaw = bestCand;
          actor.detourT = 0.85;
          actor.steerSide = clampAngleDiff(baseAim, bestCand) >= 0 ? 1 : -1;
        }
      }
    }

    if ((actor.detourT || 0) > 0 && actor.detourYaw != null) {
      if (actor.detourT! < 0.4 && !this.isRayBlocked(x, z, baseAim, lookLen, 1.0, bodyPad, ignoreObeliskId, ignoreChestId)) {
        actor.detourT = 0;
      } else if (!this.isRayBlocked(x, z, actor.detourYaw, lookLen, 0.65, bodyPad, ignoreObeliskId, ignoreChestId)) {
        this._steerOut.ux = Math.sin(actor.detourYaw);
        this._steerOut.uz = Math.cos(actor.detourYaw);
        this._steerOut.yieldMul = yieldMul;
        return this._steerOut;
      } else {
        actor.detourT = 0;
      }
    }

    let chosenAng = baseAim;
    if (this.isRayBlocked(x, z, baseAim, lookLen, 1, bodyPad, ignoreObeliskId, ignoreChestId)) {
      let bestAng = -999;
      let bestScore = -1e9;
      const prefSign = actor.steerSide;
      for (let mi = 0; mi < STEER_SWEEP_ANGLES.length; mi++) {
        const m = STEER_SWEEP_ANGLES[mi];
        for (let si = 0; si < STEER_SIGNS.length; si++) {
          const sg = si === 0 ? prefSign : (-prefSign as 1 | -1);
          const candA = baseAim + sg * m;
          if (!this.isRayBlocked(x, z, candA, lookLen, 1, bodyPad, ignoreObeliskId, ignoreChestId)) {
            const sideBias = sg === prefSign ? 0.22 : 0;
            const sc = Math.cos(m) + sideBias - m * 0.2;
            if (sc > bestScore) {
              bestScore = sc;
              bestAng = candA;
            }
          }
        }
        if (bestAng > -900 && m <= 0.85) break;
      }
      if (bestAng > -900) {
        const diff = clampAngleDiff(baseAim, bestAng);
        if (Math.abs(diff) > 0.22) actor.steerSide = diff >= 0 ? 1 : -1;
        chosenAng = bestAng;
      } else {
        let bestClear = -1e9;
        for (let k = 0; k < 12; k++) {
          const ca = (k / 12) * Math.PI * 2;
          const px = x + Math.sin(ca) * 0.45;
          const pz = z + Math.cos(ca) * 0.45;
          const clr = this.minObstacleClearance(px, pz) + Math.cos(clampAngleDiff(baseAim, ca)) * 0.25;
          if (clr > bestClear) {
            bestClear = clr;
            chosenAng = ca;
          }
        }
      }
    }

    this._steerOut.ux = Math.sin(chosenAng);
    this._steerOut.uz = Math.cos(chosenAng);
    this._steerOut.yieldMul = yieldMul;
    return this._steerOut;
  }

  public deployDisciple(
    vsIdx: number,
    prefX?: number,
    prefZ?: number,
    silent = false,
    deployDelaySec?: number
  ): { ok: boolean; msg?: string } {
    const v = this.host.getVillagers()[vsIdx];
    const d = v?.sx;
    if (!v || v.wk || !d) return { ok: false, msg: 'ไม่พบศิษย์ที่เลือก' };
    if (this.squad.has(vsIdx)) return { ok: true };
    if (this.squad.size >= ABYSS_MAX_SQUAD) {
      return { ok: false, msg: `🌑 ทีมเกาะสุริยคราสเต็มแล้ว (${ABYSS_MAX_SQUAD} คน)` };
    }
    if (d.ko) return { ok: false, msg: '🤕 ศิษย์กำลังบาดเจ็บ รอฟื้นตัวก่อน' };
    if (d.dao || d.as) return { ok: false, msg: '✨ ศิษย์กำลังทำพิธีตรัสรู้/จุติ รอให้เสร็จก่อน' };
    if (this.host.isRitualLocked(v)) {
      return { ok: false, msg: '☯️ กำลังเข้าพิธีเปลี่ยนสาย รอให้พิธีเสร็จก่อน' };
    }

    this.host.detachFromOtherActivity(vsIdx);

    const slot = this.squad.size;
    const ang = Math.PI / 2 + (slot - 2.5) * 0.42 + randRange(-0.08, 0.08);
    const dist = 6.5 + (slot % 2) * 1.45;
    let clamped = this.clampToIsland(
      prefX ?? this.cx + Math.cos(ang) * dist,
      prefZ ?? this.cz + Math.sin(ang) * dist
    );
    // Keep newly deployed disciples cleanly separated at spawn
    for (let attempt = 0; attempt < 8; attempt++) {
      let tooClose = false;
      for (const peer of this.squad.values()) {
        if (Math.hypot(clamped.x - peer.x, clamped.z - peer.z) < 1.25) {
          tooClose = true;
          break;
        }
      }
      if (!tooClose) break;
      const altA = ang + (attempt + 1) * (attempt % 2 === 0 ? 0.28 : -0.28);
      const altD = 6.3 + ((slot + attempt) % 3) * 1.15;
      clamped = this.clampToIsland(this.cx + Math.cos(altA) * altD, this.cz + Math.sin(altA) * altD);
    }
    const yaw = Math.atan2(this.cx - clamped.x, this.cz - clamped.z);

    d.st = 'abyss';
    d.isl = -1;
    d.out = 1;
    v.hold = 1;
    v.m.visible = false;
    v.m.position.set(clamped.x, this.surfaceY, clamped.z);
    v.m.rotation.y = yaw;
    v.tx = clamped.x;
    v.tz = clamped.z;
    v.vx = 0;
    v.vz = 0;
    v.towerOnSect = false;

    const rig = this.host.ensureAvatar(v);
    rig.grp.position.set(clamped.x, this.surfaceY, clamped.z);
    rig.grp.rotation.set(0, yaw, 0);
    rig.grp.scale.setScalar(0.37 * (v.hulkScale || 1));
    const vis = this.host.isViewingAbyss();
    const far = this.host.isFar();
    rig.grp.visible = vis && !far;
    if (rig.lod) {
      rig.lod.position.set(clamped.x, this.surfaceY, clamped.z);
      rig.lod.scale.setScalar(0.76);
      rig.lod.visible = vis && far;
    }
    if (rig.blob) {
      rig.blob.visible = true;
      rig.blob.position.y = 0.014;
    }
    if (rig.bar) {
      rig.bar.visible = vis && !far;
    }

    let activeWaiters = 0;
    for (const m of this.squad.values()) {
      if ((m.deployWaitT || 0) > 0) activeWaiters++;
    }
    const waitSec = deployDelaySec ?? 0.08 + activeWaiters * 0.14;

    this.squad.set(vsIdx, {
      vsIdx,
      x: clamped.x,
      z: clamped.z,
      vx: 0,
      vz: 0,
      yaw,
      cd: 0.25,
      swingT: 0,
      walkPhase: Math.random() * Math.PI * 2,
      walkBlend: 0,
      deployWaitT: waitSec,
      strideMul: 0.94 + (slot % 5) * 0.025,
      steerSide: slot % 2 === 0 ? 1 : -1,
      flankA: (slot / ABYSS_MAX_SQUAD) * Math.PI * 2 + randRange(-0.25, 0.25),
      strafeDir: slot % 2 === 0 ? 1 : -1,
      strafeT: randRange(2.4, 4.2),
      targetObeliskId: null,
      riftEnterT: 0.62,
      riftEnterDur: 0.62,
      roamX: clamped.x,
      roamZ: clamped.z,
      roamT: 0.8 + Math.random() * 1.5,
      sealCd: 0.35 + Math.random() * 0.45,
      targetEnemyId: null,
      sectCombatHoldT: 0,
    });
    this.syncSavedSquadIndices();
    if (!silent) {
      this.rememberPreferredMember(vsIdx);
      const col = d.ln >= 0 && LN[d.ln] ? LN[d.ln].c : 0xc084fc;
      if (vis) {
        this.host.fx.dimensionalRift(clamped.x, this.surfaceY + 0.65, clamped.z, yaw, col, 0.95, 0.65, 0.05);
        this.host.sfx('warp', clamped.x, clamped.z, { vol: 0.55 });
      }
      this.host.onUiSync();
      this.host.onSaveSoon();
    }
    return { ok: true, msg: `🌑 ส่ง ${this.host.getHeroName(v, vsIdx)} สู่เกาะสุริยคราสแล้ว` };
  }

  private rememberPreferredMember(vsIdx: number): void {
    const list = this.state.preferredSquadIndices ? [...this.state.preferredSquadIndices] : [];
    if (!list.includes(vsIdx)) {
      if (list.length >= ABYSS_MAX_SQUAD) list.shift();
      list.push(vsIdx);
      this.state.preferredSquadIndices = list;
    }
  }

  private forgetPreferredMember(vsIdx: number): void {
    if (!this.state.preferredSquadIndices?.length) return;
    this.state.preferredSquadIndices = this.state.preferredSquadIndices.filter((n) => n !== vsIdx);
  }

  private syncPreferredSquadFromCurrent(): void {
    const list: number[] = [];
    for (const k of this.squad.keys()) {
      if (list.length >= ABYSS_MAX_SQUAD) break;
      list.push(k);
    }
    this.state.preferredSquadIndices = list;
  }

  public recallDisciple(vsIdx: number, silent = false): boolean {
    if (!this.squad.has(vsIdx)) return false;
    const mem = this.squad.get(vsIdx)!;
    this.squad.delete(vsIdx);
    this.syncSavedSquadIndices();
    if (!silent) {
      this.forgetPreferredMember(vsIdx);
    }
    hideRigTurret(this.host.getVillagers()[vsIdx]?.av2);

    if (!silent && this.host.isViewingAbyss()) {
      this.host.fx.wave(mem.x, mem.z, 0xc084fc, 0.8, this.surfaceY + 0.08);
    }
    this.host.returnToSectHome(vsIdx);
    if (!silent) {
      this.host.onUiSync();
      this.host.onSaveSoon();
    }
    return true;
  }

  /** Remove tracking when another system (e.g. manual warp or lineage ceremony) takes the disciple away. */
  public releaseMember(vsIdx: number): void {
    if (this.squad.delete(vsIdx)) {
      hideRigTurret(this.host.getVillagers()[vsIdx]?.av2);
      this.syncSavedSquadIndices();
    }
  }

  public recallAll(): void {
    const ids = this._squadIdsScratch;
    ids.length = 0;
    for (const id of this.squad.keys()) ids.push(id);
    for (let i = 0; i < ids.length; i++) {
      this.recallDisciple(ids[i], true);
    }
    this.state.autoPlay = false;
    this.state.preferredSquadIndices = [];
    this.recentKoCount = 0;
    this.syncSavedSquadIndices();
    this.host.toast('⛩️ เรียกทีมสำรวจเกาะสุริยคราสกลับสำนักแล้ว');
    this.host.onUiSync();
    this.host.onSaveSoon();
  }

  private autoRefillOne(): boolean {
    if (this.squad.size >= ABYSS_MAX_SQUAD) return false;
    const vs = this.host.getVillagers();
    const pref = this.state.preferredSquadIndices || [];
    // First try returning remembered teammates once they've recovered
    for (let pi = 0; pi < pref.length; pi++) {
      const idx = pref[pi];
      const v = vs[idx];
      const d = v?.sx;
      if (!v || v.wk || !d || d.ko || d.dao || d.as || this.squad.has(idx) || this.host.isRitualLocked(v)) continue;
      if (d.st === 'raid' || d.st === 'tower' || d.st === 'heal') continue;
      const mhp = Math.max(1, this.host.maxHpOf(d));
      if (d.hp < mhp * 0.7) continue;
      const res = this.deployDisciple(idx, undefined, undefined, true, 0.12);
      if (res.ok) {
        this.host.onUiSync();
        this.host.onSaveSoon();
        return true;
      }
    }
    let bestIdx = -1;
    let bestScore = -Infinity;
    for (let i = 0; i < vs.length; i++) {
      const v = vs[i];
      const d = v?.sx;
      if (!v || v.wk || !d || d.ko || d.dao || d.as || this.squad.has(i) || this.host.isRitualLocked(v)) continue;
      if (d.st === 'raid' || d.st === 'tower' || d.st === 'heal') continue;
      if (d.ln === 5) continue;
      const mhp = Math.max(1, this.host.maxHpOf(d));
      if (d.hp < mhp * 0.7) continue;
      const eff = this.host.getEffectiveStats(d);
      const score = eff[0] * 0.25 + eff[1] * 2.2 + eff[2] * 1.4 + eff[4] * 1.3;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    if (bestIdx < 0) return false;
    const res = this.deployDisciple(bestIdx, undefined, undefined, true, 0.12);
    if (res.ok) {
      this.host.onUiSync();
      this.host.onSaveSoon();
    }
    return res.ok;
  }

  public deployBest(silentToast = false): number {
    const wasEmpty = this.squad.size === 0;
    const vs = this.host.getVillagers();
    const candidates: { idx: number; score: number }[] = [];
    for (let i = 0; i < vs.length; i++) {
      const v = vs[i];
      const d = v?.sx;
      if (!v || v.wk || !d || d.ko || d.dao || d.as || this.squad.has(i) || this.host.isRitualLocked(v)) continue;
      if (d.st === 'raid' || d.st === 'tower' || d.st === 'heal') continue;
      if (d.ln === 5) continue; // keep stewards tending the sect by default
      const mhp = Math.max(1, this.host.maxHpOf(d));
      if (d.hp <= 0 || d.hp < mhp * 0.35) continue;
      const eff = this.host.getEffectiveStats(d);
      const score = eff[0] * 0.25 + eff[1] * 2.2 + eff[2] * 1.4 + eff[4] * 1.3;
      candidates.push({ idx: i, score });
    }
    candidates.sort((a, b) => b.score - a.score);
    let added = 0;
    for (const c of candidates) {
      if (this.squad.size >= ABYSS_MAX_SQUAD) break;
      const res = this.deployDisciple(c.idx, undefined, undefined, true, 0.18 + added * 0.35);
      if (res.ok) added++;
    }
    if (added > 0) {
      this.syncPreferredSquadFromCurrent();
      if (wasEmpty) {
        this.state.autoPlay = true;
        this.autoSealCd = ABYSS_AUTO_SEAL_SEC;
        this.autoChestCd = ABYSS_AUTO_CHEST_SEC;
      }
      if (!silentToast) {
        this.host.toast(`🌑 ส่งยอดฝีมือ ${added} คนออกสำรวจเกาะสุริยคราส!`);
      }
      this.host.onUiSync();
      this.host.onSaveSoon();
    } else if (!silentToast) {
      if (this.squad.size >= ABYSS_MAX_SQUAD) {
        this.host.toast(`🌑 ทีมเต็มแล้ว (${ABYSS_MAX_SQUAD}/${ABYSS_MAX_SQUAD})`);
      } else {
        this.host.toast('ไม่มีศิษย์สายต่อสู้ว่างอยู่ในสำนัก');
      }
    }
    return added;
  }

  public quickStartAuto(): void {
    this.state.autoPlay = true;
    this.state.autoDepth = true;
    this.recentKoCount = 0;
    this.autoRefillCd = 0.8;
    this.autoChestCd = 0.8;
    this.autoSealCd = 1.6;
    const added = this.deployBest(true);
    const collected = this.collectAllActiveChests(true);
    const bossAlive = this.enemies.some((e) => e.isBoss && e.hp > 0);
    if (!bossAlive && this.bossCooldown <= 0.1 && this.squad.size > 0) {
      for (let oi = 0; oi < ABYSS_OBELISK_COUNT; oi++) {
        if (!this.obeliskLit[oi]) {
          this.interactObelisk(oi);
          break;
        }
      }
    }
    const parts: string[] = [`ทีม ${this.squad.size}/${ABYSS_MAX_SQUAD}`];
    if (added > 0) parts.push(`ส่งเพิ่ม +${added}`);
    if (collected > 0) parts.push(`เก็บหีบ ${collected}`);
    this.host.toast(`🤖 เปิดออโต้เต็มระบบ! (${parts.join(' · ')})`);
    this.host.onUiSync();
    this.host.onSaveSoon();
  }

  public ensureManualHeroDeployed(
    vsIdx: number,
    prefX = this.cx,
    prefZ = this.cz + 11.4
  ): { ok: boolean; msg?: string } {
    const existing = this.squad.get(vsIdx);
    if (existing) {
      const clamped = this.clampToIsland(prefX, prefZ);
      existing.x = clamped.x;
      existing.z = clamped.z;
      existing.vx = 0;
      existing.vz = 0;
      return { ok: true };
    }
    if (this.squad.size >= ABYSS_MAX_SQUAD) {
      // Automatically recall the last AI teammate so the manual hero always has room to enter
      let lastNonManual = -1;
      for (const id of this.squad.keys()) {
        if (id !== vsIdx) lastNonManual = id;
      }
      if (lastNonManual >= 0) {
        this.recallDisciple(lastNonManual, true);
      }
    }
    return this.deployDisciple(vsIdx, prefX, prefZ, true);
  }

  public getHeroPos(vsIdx: number): { x: number; y: number; z: number } | null {
    const m = this.squad.get(vsIdx);
    if (!m) return null;
    return { x: m.x, y: this.surfaceY, z: m.z };
  }

  public getHeroVel(vsIdx: number): { vx: number; vz: number } | null {
    const m = this.squad.get(vsIdx);
    if (!m) return null;
    return { vx: m.vx, vz: m.vz };
  }

  public getSquadMember(vsIdx: number): AbyssSquadMember | undefined {
    return this.squad.get(vsIdx);
  }

  public resetMemberCombatState(vsIdx: number): void {
    const m = this.squad.get(vsIdx);
    if (!m) return;
    m.swingT = 0;
    m.drawn = 0;
    m.vx = 0;
    m.vz = 0;
    resetCombatAttackState(m, null);
  }

  public setSquadMemberPos(vsIdx: number, x: number, z: number): void {
    const m = this.squad.get(vsIdx);
    if (!m) return;
    const clamped = this.clampToIsland(x, z);
    m.x = clamped.x;
    m.z = clamped.z;
    m.vx = 0;
    m.vz = 0;
  }

  private collectAllActiveChests(silent = false): number {
    if (this.activeChests.size === 0) return 0;
    const vs = this.host.getVillagers();
    let firstAliveV: VillagerEntity | null = null;
    for (const [vsIdx, mem] of this.squad.entries()) {
      const cand = vs[vsIdx];
      if (cand && cand.sx && cand.sx.hp > 0) {
        firstAliveV = cand;
        break;
      }
    }
    const slots = Array.from(this.activeChests);
    let collected = 0;
    for (let i = 0; i < slots.length; i++) {
      if (this.openChest(slots[i], firstAliveV, silent)) {
        collected++;
      }
    }
    return collected;
  }

  public setDepth(nextDepth: number, silent = false): void {
    const clamped = Math.max(1, Math.min(this.state.maxDepth, Math.floor(nextDepth)));
    if (clamped === this.state.depth) return;
    const collected = this.collectAllActiveChests(true);
    this.state.depth = clamped;
    this.obeliskLit = [false, false, false];
    this.bossCooldown = 0;
    this.recentKoCount = 0;
    this.seedInitialEntities(true);
    if (this.host.isViewingAbyss()) {
      this.host.fx.wave(this.cx, this.cz, 0xc084fc, 6.5, this.surfaceY + 0.15);
      this.host.sfx('warp', this.cx, this.cz, { vol: 0.55 });
    }
    if (!silent) {
      this.host.toast(
        collected > 0
          ? `🌑 เปลี่ยนระดับเป็นชั้น ${clamped} · เก็บหีบค้าง ${collected} ใบให้อัตโนมัติ!`
          : `🌑 เปลี่ยนระดับความลึกเป็นชั้น ${clamped}`
      );
    }
    this.host.onUiSync();
    this.host.onSaveSoon();
  }

  public toggleAutoDepth(): void {
    this.state.autoDepth = !this.state.autoDepth;
    this.host.toast(
      this.state.autoDepth ? '🔁 เปิดขึ้นชั้นอัตโนมัติหลังชนะบอส' : '🔒 ล็อคชั้นฟาร์มไว้ที่ชั้นนี้'
    );
    this.host.onUiSync();
    this.host.onSaveSoon();
  }

  public toggleAutoPlay(): void {
    const next = !(this.state.autoPlay !== false);
    this.state.autoPlay = next;
    this.autoSealCd = ABYSS_AUTO_SEAL_SEC;
    this.autoChestCd = ABYSS_AUTO_CHEST_SEC;
    this.autoRefillCd = 1.2;
    this.host.toast(next ? '🤖 เปิดโหมดออโต้เกาะคราสแล้ว' : '⏸️ ปิดโหมดออโต้เกาะคราสแล้ว');
    this.host.onUiSync();
    this.host.onSaveSoon();
  }

  public toggleAutoRelic(): void {
    const next = !this.state.autoRelic;
    this.state.autoRelic = next;
    this.autoRelicCd = 1.0;
    this.host.toast(next ? '🪨 เปิดอัปรีลิคอัตโนมัติแล้ว' : '⏸️ ปิดอัปรีลิคอัตโนมัติแล้ว');
    this.host.onUiSync();
    this.host.onSaveSoon();
  }

  private tryAutoUpgradeCheapestRelic(): boolean {
    if (!this.state.autoRelic) return false;
    let bestId: AbyssRelicId | null = null;
    let bestCost = Infinity;
    for (let i = 0; i < ABYSS_RELICS.length; i++) {
      const r = ABYSS_RELICS[i];
      const lv = this.state.relics[r.id] || 0;
      const cost = getAbyssRelicCost(r.id, lv);
      if (this.state.shards >= cost && cost < bestCost) {
        bestCost = cost;
        bestId = r.id;
      }
    }
    if (!bestId) return false;
    const res = this.upgradeRelic(bestId);
    if (res.ok && this.host.isViewingAbyss()) {
      this.host.toast(`🤖 ${res.msg}`);
    }
    return res.ok;
  }

  private getUpgradeableRelicCount(): number {
    let count = 0;
    const shards = this.state.shards;
    for (let i = 0; i < ABYSS_RELICS.length; i++) {
      const r = ABYSS_RELICS[i];
      if (shards >= getAbyssRelicCost(r.id, this.state.relics[r.id] || 0)) {
        count++;
      }
    }
    return count;
  }

  public interactObelisk(id: number, actorName?: string): boolean {
    if (id < 0 || id >= ABYSS_OBELISK_COUNT) return false;
    if (this.enemies.some((e) => e.isBoss && e.hp > 0)) {
      if (this.host.isViewingAbyss()) {
        this.host.toast('👑 จ้าวสุริยคราสปรากฏตัวแล้ว! โค่นมันก่อนจุดเสาใหม่');
      }
      return false;
    }
    if (this.bossCooldown > 0.1) {
      if (this.host.isViewingAbyss()) {
        this.host.toast(`⏳ แท่นคราสกำลังฟื้นพลัง (รอ ${Math.ceil(this.bossCooldown)}วิ)`);
      }
      return false;
    }
    if (this.obeliskLit[id]) return false;

    this.obeliskLit[id] = true;
    this.state.sealsLit += 1;
    const spec = ABYSS_OBELISK_LOCAL[id];
    const wx = this.cx + spec.x;
    const wz = this.cz + spec.z;
    let litCount = 0;
    for (let i = 0; i < this.obeliskLit.length; i++) {
      if (this.obeliskLit[i]) litCount++;
    }

    if (this.host.isViewingAbyss()) {
      this.host.fx.beam(wx, this.surfaceY, wz, 0xfbbf24, 0.42, 16, 0.75);
      this.host.fx.wave(wx, wz, 0xfbbf24, 3.6, this.surfaceY + 0.12);
      this.host.sfx('lvl', wx, wz, { vol: 0.55 });
      this.host.pop(wx, wz, `✨ ${spec.name} (${litCount}/3)`);
      if (actorName) {
        this.host.toast(`✨ ${actorName} จุด ${spec.name} (${litCount}/3)`);
      }
    }

    // Small shard bonus for lighting each seal
    const bonusShards = Math.max(1, Math.round((1 + Math.floor(this.state.depth / 3)) * this.getShardMul()));
    this.grantShards(bonusShards);

    if (litCount >= ABYSS_OBELISK_COUNT) {
      this.summonBoss();
    } else {
      this.host.onUiSync();
      this.host.onSaveSoon();
    }
    return true;
  }

  public summonBoss(): boolean {
    if (this.enemies.some((e) => e.isBoss && e.hp > 0)) return false;
    if (this.bossCooldown > 0.1) return false;
    this.obeliskLit = [true, true, true];
    const bx = this.cx;
    const bz = this.cz;
    this.spawnEnemy('eclipse_sovereign', 'normal', bx, bz);
    if (this.host.isViewingAbyss()) {
      this.host.fx.beam(this.cx, this.surfaceY, this.cz, 0xf43f5e, 0.9, 20, 1.1);
      this.host.fx.wave(this.cx, this.cz, 0xfbbf24, 8.5, this.surfaceY + 0.18);
      this.host.onShake(0.45);
      this.host.sfx('lvl', this.cx, this.cz, { vol: 0.72, pitch: 0.72 });
      this.host.pop(bx, bz, '👑 จ้าวสุริยคราสตื่นขึ้นแล้ว!');
    }
    this.host.toast(`👑 จ้าวสุริยคราสบรรพกาล (ชั้น ${this.state.depth}) ปรากฏกายแล้ว!`);
    this.host.onUiSync();
    return true;
  }

  public openChest(slotIdx: number, preferredV?: VillagerEntity | null, silent = false): boolean {
    if (!this.activeChests.has(slotIdx)) return false;
    this.activeChests.delete(slotIdx);
    this.state.chestsOpened += 1;

    const slot = ABYSS_CHEST_SLOTS[slotIdx] ?? [0, 5.4];
    const wx = this.cx + slot[0];
    const wz = this.cz + slot[1];
    const d = this.state.depth;
    const ph = getAbyssPhaseDef(this.getPhaseId());
    const lootMul = this.getLootMul() * ph.lootMul;
    const isTriumph = slotIdx === 5;
    const tierMult = isTriumph ? 1.85 : 1.0;

    const coins = Math.max(12, Math.round(32 * Math.pow(1.2, d - 1) * lootMul * tierMult));
    const essence = Math.max(1, Math.round((1.4 + (d - 1) * 0.6) * lootMul * (isTriumph ? 2.2 : 1.0)));
    const shards = Math.max(
      1,
      Math.round(randRange(2, 5) * (1 + (d - 1) * 0.12) * ph.shardMul * this.getShardMul() * tierMult)
    );
    const starStones = isTriumph && Math.random() < 0.35 ? 1 : 0;

    this.host.addGems(coins);
    if (essence > 0) this.host.st.es += essence;
    this.grantShards(shards);
    if (starStones > 0) this.host.addStarStones(starStones);

    let gearNote = '';
    if (isTriumph || Math.random() < (this.getPhaseId() === 'void' ? 0.65 : 0.4)) {
      const rRoll = Math.random();
      const forceRarity: 0 | 1 | 2 | 3 = rRoll < 0.22 ? 3 : rRoll < 0.68 ? 2 : 1;
      const forceSlot = this.rollAbyssGearSlot(0.5);
      const item = rollGearItem({
        tier: 'premium',
        sectLevel: this.host.getSectLevel(),
        forceRarity,
        forceSlot,
        forceLv: Math.max(1, Math.min(30, d + 2)),
        focusLineage: preferredV?.sx && preferredV.sx.ln >= 0 ? preferredV.sx.ln : null,
      });
      const res = this.host.autoLootGear(item, preferredV ?? null);
      gearNote = res.equippedName ? ` · สวมให้ ${res.equippedName}` : ` · ${item.name}`;
    }

    if (!silent && this.host.isViewingAbyss()) {
      this.host.fx.burst(wx, this.surfaceY + 0.6, wz, 0xfbbf24, 18, 2.8, 0.09);
      this.host.fx.wave(wx, wz, 0xfbbf24, 2.8, this.surfaceY + 0.1);
      this.host.sfx('lvl', wx, wz, { vol: 0.58, pitch: 1.15 });
      this.host.pop(wx, wz, `📦 +${shards}💎 +${coins}🪙${starStones ? ` +${starStones}⭐` : ''}`);
    }
    if (!silent) {
      this.host.toast(
        `📦 เปิด${isTriumph ? 'หีบจักรพรรดิคราส' : 'หีบผนึกคราส'}: +${shards}💎 +${coins}🪙 +${essence}🔮${
          starStones ? ` +${starStones}⭐` : ''
        }${gearNote}`
      );
      this.host.onUiSync();
      this.host.onSaveSoon();
    }
    return true;
  }

  public getNearbyInteract(x: number, z: number): AbyssInteractPrompt | null {
    let best: AbyssInteractPrompt | null = null;
    for (const slotIdx of this.activeChests) {
      const slot = ABYSS_CHEST_SLOTS[slotIdx];
      if (!slot) continue;
      const wx = this.cx + slot[0];
      const wz = this.cz + slot[1];
      const dist = Math.hypot(wx - x, wz - z);
      if (dist <= 2.65 && (!best || dist < best.dist)) {
        best = {
          kind: 'chest',
          id: slotIdx,
          label: 'เปิดหีบคราส',
          icon: '📦',
          dist,
          x: wx,
          z: wz,
        };
      }
    }
    const bossAlive = this.enemies.some((e) => e.isBoss && e.hp > 0);
    if (!bossAlive && this.bossCooldown <= 0.1) {
      for (const spec of ABYSS_OBELISK_LOCAL) {
        if (this.obeliskLit[spec.id]) continue;
        const wx = this.cx + spec.x;
        const wz = this.cz + spec.z;
        const dist = Math.hypot(wx - x, wz - z);
        if (dist <= 3.05 && (!best || dist < best.dist)) {
          best = {
            kind: 'obelisk',
            id: spec.id,
            label: 'จุดเสาผนึก',
            icon: '✨',
            dist,
            x: wx,
            z: wz,
          };
        }
      }
    }
    return best;
  }

  public triggerNearestInteract(vsIdx: number): boolean {
    const m = this.squad.get(vsIdx);
    if (!m) return false;
    const prompt = this.getNearbyInteract(m.x, m.z);
    if (!prompt) return false;
    const v = this.host.getVillagers()[vsIdx];
    if (prompt.kind === 'chest') {
      return this.openChest(prompt.id, v ?? null);
    }
    return this.interactObelisk(prompt.id, v ? this.host.getHeroName(v, vsIdx) : undefined);
  }

  private getNearestEnemyInto(x: number, z: number): { enemy: AbyssEnemyRuntime; dist: number } | null {
    let best: AbyssEnemyRuntime | null = null;
    let bestD = Infinity;
    for (let i = 0; i < this.enemies.length; i++) {
      const en = this.enemies[i];
      if (en.hp <= 0) continue;
      const d = Math.hypot(en.x - x, en.z - z);
      if (d < bestD) {
        bestD = d;
        best = en;
      }
    }
    if (!best) return null;
    this._nearestOut.enemy = best;
    this._nearestOut.dist = bestD;
    return this._nearestOut;
  }

  public getNearestEnemy(x: number, z: number): { enemy: AbyssEnemyRuntime; dist: number } | null {
    const res = this.getNearestEnemyInto(x, z);
    return res ? { enemy: res.enemy, dist: res.dist } : null;
  }

  public upgradeRelic(id: AbyssRelicId): { ok: boolean; msg: string } {
    const def = ABYSS_RELICS.find((r) => r.id === id);
    if (!def) return { ok: false, msg: 'ไม่พบศิลาจารึกนี้' };
    const curLv = this.state.relics[id] || 0;
    const cost = getAbyssRelicCost(id, curLv);
    if (this.state.shards < cost) {
      return { ok: false, msg: `ผลึกคราสไม่พอ (ต้องการ ${cost}💎)` };
    }
    this.state.shards -= cost;
    this.state.relics[id] = curLv + 1;
    this.host.sfx('lvl', undefined, undefined, { vol: 0.52, pitch: 1.1 });
    this.host.onUiSync();
    this.host.onSaveSoon();
    return { ok: true, msg: `${def.icon} อัปเกรด ${def.name} เป็น Lv.${curLv + 1}!` };
  }

  public exchange(id: AbyssExchangeId): { ok: boolean; msg: string } {
    const def = ABYSS_EXCHANGES.find((e) => e.id === id);
    if (!def) return { ok: false, msg: 'ไม่พบรายการแลกเปลี่ยน' };
    if (this.state.shards < def.cost) {
      return { ok: false, msg: `ผลึกคราสไม่พอ (ต้องการ ${def.cost}💎)` };
    }
    this.state.shards -= def.cost;
    let msg = '';
    if (id === 'spirit_essence') {
      const gain = getAbyssExchangeEssenceGain(this.state.depth);
      this.host.st.es += gain;
      msg = `🔮 ได้รับ +${gain.toLocaleString('en')} แก่นอสูร`;
    } else if (id === 'star_stones') {
      this.host.addStarStones(1);
      msg = '⭐ ได้รับ +1 ศิลาดารา';
    } else if (id === 'luck_tokens') {
      this.host.addLuckTokens(1);
      msg = '🧿 ได้รับ +1 ยันต์เสริมดวง';
    } else if (id === 'lineage_scroll') {
      this.host.addLineageScrolls(1);
      msg = '📜 ได้รับ +1 ยันต์เปลี่ยนสาย';
    } else {
      const rRoll = Math.random();
      const forceRarity: 0 | 1 | 2 | 3 = rRoll < 0.26 ? 3 : rRoll < 0.76 ? 2 : 1;
      const forceSlot = this.rollAbyssGearSlot(0.52);
      const item = rollGearItem({
        tier: 'premium',
        sectLevel: this.host.getSectLevel(),
        forceRarity,
        forceSlot,
        forceLv: Math.max(1, Math.min(32, this.state.depth + 3)),
      });
      const res = this.host.autoLootGear(item, null);
      msg = res.equippedName ? `🗡️ ได้ ${item.name} (สวมให้ ${res.equippedName})` : `🗡️ ได้ ${item.name}`;
    }
    this.host.sfx('lvl', undefined, undefined, { vol: 0.48, pitch: 1.08 });
    this.host.onUiSync();
    this.host.onSaveSoon();
    return { ok: true, msg };
  }

  private getLootMul(): number {
    return 1 + (this.state.relics.void_harvest || 0) * 0.12;
  }

  private rollAbyssGearSlot(weaponChance = 0.5): GearSlot {
    if (Math.random() < weaponChance) return 'weapon';
    return ARMOR_SLOTS[Math.floor(Math.random() * ARMOR_SLOTS.length)];
  }

  private hasActiveTeamAtkBuff(): boolean {
    const vs = this.host.getVillagers();
    for (const mem of this.squad.values()) {
      if ((vs[mem.vsIdx]?.teamAtkBuffT || 0) > 0) return true;
    }
    return false;
  }

  private getShardMul(): number {
    return 1 + (this.state.relics.shard_resonance || 0) * 0.14;
  }

  private getExpMul(): number {
    return 1 + (this.state.relics.ancient_wisdom || 0) * 0.12;
  }

  private getCritBonus(): { chance: number; dmgMul: number } {
    const lv = this.state.relics.crimson_edge || 0;
    return { chance: Math.min(0.5, lv * 0.025), dmgMul: 1.55 + lv * 0.08 };
  }

  private grantShards(amount: number): void {
    const n = Math.max(0, Math.floor(amount));
    if (n <= 0) return;
    this.state.shards += n;
    this.state.totalShards += n;
  }

  private spawnMob(skipIntro = false): void {
    let nonBossCount = 0;
    for (let i = 0; i < this.enemies.length; i++) {
      if (!this.enemies[i].isBoss) nonBossCount++;
    }
    if (nonBossCount >= ABYSS_MAX_MOBS) return;
    const kind = ABYSS_MOB_POOL[Math.floor(Math.random() * ABYSS_MOB_POOL.length)];
    const grade = rollAbyssMobGrade(this.state.depth, this.getPhaseId());
    this.clampToIslandInto(this.cx + 6.5, this.cz + 6.5, 0.9, this._clampOut);
    let posX = this._clampOut.x;
    let posZ = this._clampOut.z;
    for (let attempt = 0; attempt < 12; attempt++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = randRange(1.6, ABYSS_PLAYABLE_RADIUS - 2.3);
      this.clampToIslandInto(this.cx + Math.cos(ang) * rad, this.cz + Math.sin(ang) * rad, 0.9, this._clampCandOut);
      const cxCand = this._clampCandOut.x;
      const czCand = this._clampCandOut.z;
      let crowded = false;
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (Math.hypot(e.x - cxCand, e.z - czCand) < 2.2) {
          crowded = true;
          break;
        }
      }
      if (!crowded) {
        for (const m of this.squad.values()) {
          if (Math.hypot(m.x - cxCand, m.z - czCand) < 2.4) {
            crowded = true;
            break;
          }
        }
      }
      posX = cxCand;
      posZ = czCand;
      if (!crowded) break;
    }
    this.spawnEnemy(kind, grade, posX, posZ, skipIntro);
  }

  private spawnEnemy(
    kind: AbyssMonsterKind,
    grade: AbyssMobGrade,
    x: number,
    z: number,
    skipIntro = false
  ): AbyssEnemyRuntime {
    const def = ABYSS_MONSTERS[kind];
    const gm = def.isBoss ? ABYSS_GRADES.normal : ABYSS_GRADES[grade];
    const stats = computeAbyssEnemyStats(kind, grade, this.state.depth, this.getPhaseId());
    const isElite = !def.isBoss && gm.isElite;
    const accentHex =
      grade === 'brutal' ? 0xf43f5e : grade === 'fierce' ? 0xf59e0b : def.accentHex;
    const { root, rig } = buildAbyssMonsterMesh(kind, accentHex, isElite || def.isBoss);
    const scale = def.baseScale * gm.scaleMul;
    const yaw = Math.random() * Math.PI * 2;
    const introDur = skipIntro ? 0 : def.isBoss ? 0.62 : 0.52;
    root.scale.setScalar(introDur > 0 ? scale * 0.24 : scale);
    root.position.set(x, this.surfaceY - (introDur > 0 ? 0.14 : 0), z);
    root.rotation.set(0, yaw, 0);
    if (introDur > 0) {
      setAbyssMonsterVisualFade(rig, 0.16, accentHex, 0.45);
      if (this.host.isViewingAbyss() && !this.host.isFar()) {
        this.host.fx.eternalMonsterSpawnFx(
          x,
          this.surfaceY + 0.02,
          z,
          accentHex,
          Math.max(0.85, scale * 1.15),
          def.isBoss,
          isElite
        );
      }
    }
    this.enemyGroup.add(root);

    const en: AbyssEnemyRuntime = {
      id: this.nextEnemyId++,
      kind,
      grade,
      name: def.name,
      icon: def.icon,
      isBoss: def.isBoss,
      isElite,
      lv: stats.lv,
      hp: stats.maxHp,
      maxHp: stats.maxHp,
      atk: stats.atk,
      def: stats.def,
      cp: stats.cp,
      exp: stats.exp,
      coins: stats.coins,
      essence: stats.essence,
      shardMin: stats.shardMin,
      shardMax: stats.shardMax,
      x,
      z,
      vx: 0,
      vz: 0,
      yaw,
      homeX: x,
      homeZ: z,
      wanderT: 1 + Math.random() * 2,
      wanderAng: yaw,
      atkCd: 0.6 + Math.random() * 0.6,
      specialCd: def.isBoss ? 5.5 : 6 + Math.random() * 4,
      shieldT: 0,
      swingT: 0,
      hurtT: 0,
      scale,
      seed: Math.random() * 20,
      accentHex,
      spawnIntroT: introDur,
      spawnIntroDur: introDur,
      fadeDirty: introDur > 0,
      mesh: root,
      rig,
    };
    this.enemies.push(en);
    return en;
  }

  private damageEnemy(
    en: AbyssEnemyRuntime,
    rawDmg: number,
    attackerV: VillagerEntity | null,
    isSkill: boolean,
    visible: boolean,
    extraCritChance = 0,
    opts?: {
      guaranteeCrit?: boolean;
      armorPenPct?: number;
      critMulAdd?: number;
      sk?: LineageSkillDef | null;
      dotBasePower?: number;
      popDebuffs?: boolean;
    }
  ): { dealt: number; isCrit: boolean } {
    if (en.hp <= 0) return { dealt: 0, isCrit: false };
    const critInfo = this.getCritBonus();
    const isCrit =
      Boolean(opts?.guaranteeCrit) ||
      Math.random() < Math.min(0.95, 0.1 + critInfo.chance + extraCritChance);
    const critMul = critInfo.dmgMul + (opts?.critMulAdd || 0);
    const breakPct = (en.armorBreakT || 0) > 0 ? en.armorBreakPct || 0 : 0;
    const effDef = en.def * Math.max(0.1, 1 - (opts?.armorPenPct || 0) - breakPct);
    const mitigation = 100 / (100 + Math.max(0, effDef * 0.72));
    const shieldMul = en.shieldT > 0 ? 0.55 : 1;
    const vulnMul = 1 + ((en.vulnT || 0) > 0 ? en.vulnPct || 0 : 0);
    const sk = opts?.sk;
    const missingRatio = Math.max(0, 1 - en.hp / Math.max(1, en.maxHp));
    const execMul = sk?.executeBonusPct ? 1 + sk.executeBonusPct * missingRatio : 1;
    const hasStatus =
      (en.markT || 0) > 0 || (en.burnT || 0) > 0 || (en.bleedT || 0) > 0 || (en.poisonT || 0) > 0;
    let detonateMul = 1;
    if (sk?.detonateMul && sk.detonateMul > 1 && hasStatus) {
      detonateMul = sk.detonateMul;
      if ((en.markT || 0) > 0) en.markT = 0;
      if (visible && !this.host.isFar()) {
        this.host.fx.statusProcFx('detonate', en.x, this.surfaceY + 0.65, en.z, 1.0);
        this.host.sfx('proc_detonate', en.x, en.z, { vol: 0.65 });
      }
    }
    const finalDmg = Math.max(
      1,
      Math.round(rawDmg * mitigation * shieldMul * vulnMul * execMul * detonateMul * (isCrit ? critMul : 1))
    );
    const dealt = Math.min(en.hp, finalDmg);
    en.hp = Math.max(0, en.hp - finalDmg);
    en.hurtT = 0.16;

    if (attackerV?.sx) {
      const cs = (attackerV.sx.cStats ||= { dmg: 0, taken: 0, heal: 0, combatSec: 0 });
      cs.dmg += finalDmg;
    }

    if (visible && !this.host.isFar()) {
      this.host.dmg(
        en.x + randRange(-0.22, 0.22),
        this.surfaceY + (en.isBoss ? 2.4 : 1.3),
        en.z + randRange(-0.22, 0.22),
        finalDmg.toLocaleString('en'),
        isCrit ? 'crit' : isSkill ? 'skill' : 'player'
      );
      this.host.fx.hitImpact(
        en.x,
        this.surfaceY + (en.isBoss ? 1.5 : 0.8),
        en.z,
        isCrit ? 0xfbbf24 : ABYSS_MONSTERS[en.kind].accentHex,
        isSkill ? 1.25 : 0.85,
        en.yaw
      );
    }

    if (en.hp <= 0) {
      this.onEnemyKilled(en, attackerV, visible);
    } else if (sk) {
      const showDebuffPop = Boolean(opts?.popDebuffs && visible && !this.host.isFar());
      const popY = this.surfaceY + (en.isBoss ? 2.25 : 1.25);
      let appliedProcKind: 'armorBreak' | 'vuln' | 'weaken' | 'burn' | 'bleed' | 'poison' | null = null;
      if (sk.stunSec && sk.stunSec > 0) {
        const stunDur = sk.stunSec * (en.isBoss ? 0.68 : 1);
        en.stunT = Math.max(en.stunT || 0, stunDur);
        if (showDebuffPop) this.host.dmg(en.x, popY + 0.28, en.z, '💫 มึนงง!', 'skill');
      }
      if (sk.armorBreakPct && sk.armorBreakSec) {
        en.armorBreakT = Math.max(en.armorBreakT || 0, sk.armorBreakSec);
        en.armorBreakPct = Math.max(en.armorBreakPct || 0, sk.armorBreakPct);
        appliedProcKind = 'armorBreak';
        if (showDebuffPop) this.host.dmg(en.x, popY + 0.14, en.z, '💔 เกราะแตก!', 'skill');
      }
      if (sk.vulnPct && sk.vulnSec) {
        en.vulnT = Math.max(en.vulnT || 0, sk.vulnSec);
        en.vulnPct = Math.max(en.vulnPct || 0, sk.vulnPct);
        appliedProcKind ||= 'vuln';
        if (showDebuffPop) this.host.dmg(en.x, popY + 0.14, en.z, '⚡ เปราะบาง!', 'skill');
      }
      if (sk.weakenPct && sk.weakenSec) {
        en.weakenT = Math.max(en.weakenT || 0, sk.weakenSec);
        en.weakenPct = Math.max(en.weakenPct || 0, sk.weakenPct);
        appliedProcKind ||= 'weaken';
        if (showDebuffPop) this.host.dmg(en.x, popY + 0.14, en.z, '🥀 อ่อนแรง!', 'skill');
      }
      if (sk.markKind && sk.markKind !== 'sword' && sk.markSec) {
        en.markKind = sk.markKind;
        en.markT = Math.max(en.markT || 0, sk.markSec);
        appliedProcKind ||= 'vuln';
        if (showDebuffPop) {
          this.host.dmg(
            en.x,
            popY + 0.22,
            en.z,
            sk.markKind === 'tact' ? '🎯 ล็อกเป้า!' : '🌙 ตราเงา!',
            'skill'
          );
        }
      }
      if (sk.dotKind && sk.dotPct && sk.dotSec) {
        const cap = Math.max(1, en.maxHp * (en.isBoss ? 0.045 : 0.075));
        const basePow = opts?.dotBasePower ?? rawDmg;
        const dps = Math.max(1, Math.min(cap, basePow * sk.dotPct));
        const vsIdx = attackerV ? this.host.getVillagers().indexOf(attackerV) : -1;
        if (vsIdx >= 0) en.dotOwnerVsIdx = vsIdx;
        if (sk.dotKind === 'burn') {
          en.burnT = Math.max(en.burnT || 0, sk.dotSec);
          en.burnDps = Math.max(en.burnDps || 0, dps);
          appliedProcKind ||= 'burn';
          if (showDebuffPop) this.host.dmg(en.x, popY + 0.18, en.z, '🔥 เผาไหม้!', 'skill');
        } else if (sk.dotKind === 'bleed') {
          en.bleedT = Math.max(en.bleedT || 0, sk.dotSec);
          en.bleedDps = Math.max(en.bleedDps || 0, dps);
          appliedProcKind ||= 'bleed';
          if (showDebuffPop) this.host.dmg(en.x, popY + 0.18, en.z, '🩸 เลือดไหล!', 'skill');
        } else if (sk.dotKind === 'poison') {
          en.poisonT = Math.max(en.poisonT || 0, sk.dotSec);
          en.poisonDps = Math.max(en.poisonDps || 0, dps);
          appliedProcKind ||= 'poison';
          if (showDebuffPop) this.host.dmg(en.x, popY + 0.18, en.z, '☠️ อาบพิษ!', 'skill');
        }
      }
      if (appliedProcKind && showDebuffPop) {
        this.host.fx.statusProcFx(
          appliedProcKind,
          en.x,
          this.surfaceY + (en.isBoss ? 0.95 : 0.55),
          en.z,
          en.isBoss ? 1.08 : 0.85
        );
        this.host.sfx('proc_debuff', en.x, en.z, { vol: 0.5 });
      }
    }
    return { dealt, isCrit };
  }

  private onEnemyKilled(en: AbyssEnemyRuntime, killerV: VillagerEntity | null, visible: boolean): void {
    const idx = this.enemies.indexOf(en);
    if (idx >= 0) this.enemies.splice(idx, 1);

    const vs = this.host.getVillagers();
    const killerIdx = killerV ? vs.indexOf(killerV) : -1;
    const killerMem = killerIdx >= 0 ? this.squad.get(killerIdx) : undefined;
    const hitYaw = killerMem ? Math.atan2(en.x - killerMem.x, en.z - killerMem.z) : en.yaw + Math.PI;
    const killerCol = killerV?.sx && killerV.sx.ln >= 0 && LN[killerV.sx.ln] ? LN[killerV.sx.ln].c : 0xffe082;

    const lootMul = this.getLootMul();
    const expMul = this.getExpMul();
    const shardMul = this.getShardMul();
    const coins = Math.max(1, Math.round(en.coins * lootMul));
    const essence = en.essence > 0 ? Math.max(1, Math.round(en.essence * lootMul)) : 0;
    const shards = Math.max(1, Math.round(randRange(en.shardMin, en.shardMax) * shardMul));
    const totalExp = Math.max(1, Math.round(en.exp * expMul));

    this.host.addGems(coins);
    if (essence > 0) this.host.st.es += essence;
    this.grantShards(shards);

    // Share EXP across active squad members & grant a calm post-kill beat to engaged disciples
    const aliveIds = this._aliveIdsScratch;
    aliveIds.length = 0;
    const mcNow = this.host.getManualControl();
    for (const m of this.squad.values()) {
      aliveIds.push(m.vsIdx);
      if (m.targetEnemyId === en.id) {
        m.targetEnemyId = null;
        const otherClose = this.getNearestEnemyInto(m.x, m.z);
        if (
          !(mcNow.active && mcNow.vsIdx === m.vsIdx) &&
          !m.chargeSeq &&
          !m.chargeHold &&
          (!otherClose || otherClose.dist > 4.2)
        ) {
          m.postCombatPauseT = Math.max(m.postCombatPauseT || 0, randRange(0.12, 0.22));
        }
      }
    }
    const shareCount = Math.max(1, aliveIds.length);
    for (let i = 0; i < aliveIds.length; i++) {
      const sv = vs[aliveIds[i]];
      if (sv?.sx) this.host.grantExp(sv, Math.max(1, Math.round((totalExp / shareCount) * 1.25)));
    }

    this.state.bestiary[en.kind] = (this.state.bestiary[en.kind] || 0) + 1;

    if (visible) {
      if (!this.host.isFar()) {
        this.host.fx.eternalMonsterSlainFx(
          en.x,
          this.surfaceY,
          en.z,
          en.accentHex,
          killerCol,
          hitYaw,
          Math.max(0.85, en.scale * 1.18),
          en.isBoss,
          en.isElite
        );
      }
      const slainDur = en.isBoss ? 0.72 : en.isElite ? 0.58 : 0.5;
      if (this.dyingEnemies.length >= 14) {
        const oldest = this.dyingEnemies.shift();
        if (oldest) {
          this.enemyGroup.remove(oldest.mesh);
          disposeNonSharedSubtree(oldest.mesh);
        }
      }
      en.rig.body.position.y = 0;
      en.rig.body.rotation.set(0, 0, 0);
      en.rig.body.scale.set(1, 1, 1);
      if (en.rig.shieldGroup) en.rig.shieldGroup.visible = false;
      this.dyingEnemies.push({
        mode: 'slain',
        mesh: en.mesh,
        rig: en.rig,
        x: en.x,
        z: en.z,
        yaw: en.yaw,
        hitYaw,
        baseScale: en.scale,
        accentHex: en.accentHex,
        killerCol,
        t: slainDur,
        dur: slainDur,
        isBoss: en.isBoss,
      });
      this.host.pop(en.x, en.z, `+${shards}💎 +${coins}🪙`);
      this.host.sfx(en.isBoss ? 'lvl' : 'hit', en.x, en.z, { vol: en.isBoss ? 0.65 : 0.32 });
    } else {
      this.enemyGroup.remove(en.mesh);
      disposeNonSharedSubtree(en.mesh);
    }

    if (en.isBoss) {
      this.state.bossKills += 1;
      this.recentKoCount = 0;
      this.obeliskLit = [false, false, false];
      this.bossCooldown = this.state.autoPlay !== false ? 5 : 14;
      // Guaranteed Sovereign triumph Rift Chest at central terrace
      this.activeChests.add(5);
      // Drop guaranteed high-tier gear
      const rRoll = Math.random();
      const forceRarity: 0 | 1 | 2 | 3 = rRoll < 0.28 ? 3 : rRoll < 0.78 ? 2 : 1;
      const killerLn = killerV?.sx && killerV.sx.ln >= 0 ? killerV.sx.ln : null;
      const item = rollGearItem({
        tier: 'premium',
        sectLevel: this.host.getSectLevel(),
        forceRarity,
        forceSlot: this.rollAbyssGearSlot(0.5),
        forceLv: Math.max(1, Math.min(34, this.state.depth + 3)),
        focusLineage: killerLn,
      });
      this.host.autoLootGear(item, killerV ?? null);

      let depthMsg = '';
      if (this.state.depth >= this.state.maxDepth) {
        this.state.maxDepth = this.state.depth + 1;
        depthMsg = ` · ปลดล็อกชั้น ${this.state.maxDepth}!`;
      }
      if (this.state.autoDepth && this.state.depth < this.state.maxDepth) {
        this.state.depth += 1;
        depthMsg += ` · ขึ้นสู่ชั้น ${this.state.depth}`;
      }
      this.host.toast(`👑 ปราบจ้าวสุริยคราส! +${shards}💎 หีบจักรพรรดิปรากฏขึ้น${depthMsg}`);
      this.host.onSaveSoon();
    } else {
      this.state.mobKills += 1;
      // Rare gear drop from elite/brutal mobs
      if (en.isElite && Math.random() < (this.getPhaseId() === 'void' ? 0.26 : 0.14)) {
        const killerLn = killerV?.sx && killerV.sx.ln >= 0 ? killerV.sx.ln : null;
        const item = rollGearItem({
          tier: 'normal',
          sectLevel: this.host.getSectLevel(),
          forceRarity: Math.random() < 0.14 ? 3 : Math.random() < 0.5 ? 2 : 1,
          forceSlot: this.rollAbyssGearSlot(0.45),
          forceLv: Math.max(1, Math.min(30, this.state.depth + 1)),
          focusLineage: killerLn,
        });
        this.host.autoLootGear(item, killerV ?? null);
      }
    }
    this.host.onUiSync();
  }

  public step(dt: number, time: number, visible: boolean, paused: boolean, perfLow: boolean): void {
    const safeDt = Math.min(0.05, Math.max(0, dt));
    const visChanged = visible !== this.lastVisible;
    this.lastVisible = visible;
    this.isle.group.visible = visible;
    this.enemyGroup.visible = visible;

    const vs = this.host.getVillagers();
    const mc = this.host.getManualControl();
    const far = this.host.isFar();
    const bossAlive = this.enemies.some((e) => e.isBoss && e.hp > 0);

    if (!paused) {
      // 1. Advance Eclipse Phase Cycle
      const curPhase = ABYSS_PHASES[this.phaseIdx] ?? ABYSS_PHASES[0];
      this.phaseElapsed += safeDt;
      if (this.phaseElapsed >= curPhase.durationSec) {
        this.phaseElapsed -= curPhase.durationSec;
        this.phaseIdx = (this.phaseIdx + 1) % ABYSS_PHASES.length;
        const nextPh = ABYSS_PHASES[this.phaseIdx];
        if (nextPh.id === 'void') {
          this.spawnRandomOuterChest();
        }
        if (visible) {
          this.host.fx.wave(this.cx, this.cz, nextPh.accentHex, 10.5, this.surfaceY + 0.16);
          this.host.toast(`${nextPh.icon} วัฏจักรคราสเปลี่ยนสู่ "${nextPh.name}"!`);
        }
        this.host.onUiSync();
      }

      if (this.bossCooldown > 0) {
        this.bossCooldown = Math.max(0, this.bossCooldown - safeDt);
      }

      // 2. Respawn mobs & mysterious Rift Chests
      this.mobSpawnCd -= safeDt;
      if (this.mobSpawnCd <= 0) {
        this.spawnMob();
        this.mobSpawnCd = this.getPhaseId() === 'dim' ? 4.2 : 3.2;
      }

      this.chestSpawnCd -= safeDt;
      if (this.chestSpawnCd <= 0) {
        this.spawnRandomOuterChest();
        this.chestSpawnCd = this.getPhaseId() === 'void' ? 22 : 38;
      }

      // Tick Abyss ground zones (fire_pool, storm_field, seal_bell)
      if (this.activeZones.length > 0) {
        for (let zi = this.activeZones.length - 1; zi >= 0; zi--) {
          const gz = this.activeZones[zi];
          gz.rem -= safeDt;
          if (gz.rem <= 0) {
            this.activeZones.splice(zi, 1);
            continue;
          }
          gz.tickCd -= safeDt;
          if (gz.tickCd > 0) continue;
          gz.tickCd = gz.kind === 'seal_bell' || gz.kind === 'herb_mist' ? 1.15 : 0.95;
          const ownerV = vs[gz.ownerVsIdx];
          if (gz.kind === 'seal_bell' || gz.kind === 'herb_mist') {
            const healRate = gz.kind === 'herb_mist' ? 0.048 : 0.035;
            for (const m of this.squad.values()) {
              const mv = vs[m.vsIdx];
              if (!mv || !mv.sx || mv.sx.ko) continue;
              if (Math.hypot(m.x - gz.x, m.z - gz.z) <= gz.radius + 1.0) {
                const mhp = this.host.maxHpOf(mv.sx);
                const prevH = mv.sx.hp;
                mv.sx.hp = Math.min(mhp, prevH + mhp * healRate);
                if (gz.kind === 'seal_bell') mv.shieldT = Math.max(mv.shieldT || 0, 1.5);
                if (ownerV?.sx && mv.sx.hp > prevH) {
                  const cs = (ownerV.sx.cStats ||= { dmg: 0, taken: 0, heal: 0, combatSec: 0 });
                  cs.heal += mv.sx.hp - prevH;
                }
              }
            }
            for (const en of this.enemies) {
              if (en.hp <= 0) continue;
              if (Math.hypot(en.x - gz.x, en.z - gz.z) <= gz.radius + (en.isBoss ? 1.1 : 0.5)) {
                en.weakenT = Math.max(en.weakenT || 0, 1.8);
                en.weakenPct = Math.max(en.weakenPct || 0, gz.kind === 'herb_mist' ? 0.22 : 0.18);
              }
            }
            if (visible && !far) this.host.fx.wave(gz.x, gz.z, gz.kind === 'herb_mist' ? 0x34d399 : 0xfde047, gz.radius * 0.72, this.surfaceY + 0.08);
          } else {
            const col = gz.kind === 'fire_pool' ? 0xff6b2b : 0x38bdf8;
            for (const en of this.enemies) {
              if (en.hp <= 0) continue;
              if (Math.hypot(en.x - gz.x, en.z - gz.z) > gz.radius + (en.isBoss ? 1.2 : 0.6)) continue;
              if (gz.kind === 'storm_field') {
                en.vulnT = Math.max(en.vulnT || 0, 1.6);
                en.vulnPct = Math.max(en.vulnPct || 0, 0.16);
              }
              this.damageEnemy(en, gz.power, ownerV, true, visible, 0.1);
            }
            if (visible && !far) this.host.fx.wave(gz.x, gz.z, col, gz.radius * 0.64, this.surfaceY + 0.08);
          }
        }
      }

      // Tick Abyss hovering companions (turret / repair drone)
      if (this.activeCompanions.length > 0) {
        for (let ci = this.activeCompanions.length - 1; ci >= 0; ci--) {
          const comp = this.activeCompanions[ci];
          comp.rem -= safeDt;
          if (comp.rem <= 0) {
            this.activeCompanions.splice(ci, 1);
            continue;
          }
          comp.fireCd -= safeDt;
          if (comp.fireCd > 0) continue;
          comp.fireCd = comp.kind === 'turret' ? 0.9 : 1.15;
          const ownerV = vs[comp.ownerVsIdx];
          if (comp.kind === 'drone') {
            let lowM: AbyssSquadMember | null = null;
            let lowPct = 2;
            for (const m of this.squad.values()) {
              const mv = vs[m.vsIdx];
              if (!mv || !mv.sx || mv.sx.ko) continue;
              const pct = mv.sx.hp / Math.max(1, this.host.maxHpOf(mv.sx));
              if (pct < lowPct) {
                lowPct = pct;
                lowM = m;
              }
            }
            if (lowM) {
              const lv = vs[lowM.vsIdx];
              if (lv?.sx) {
                const mhp = this.host.maxHpOf(lv.sx);
                const prevH = lv.sx.hp;
                lv.sx.hp = Math.min(mhp, prevH + mhp * 0.05);
                if (ownerV?.sx && lv.sx.hp > prevH) {
                  const cs = (ownerV.sx.cStats ||= { dmg: 0, taken: 0, heal: 0, combatSec: 0 });
                  cs.heal += lv.sx.hp - prevH;
                }
                if (visible && !far) {
                  this.host.fx.bolt(comp.x, comp.y + 1.0, comp.z, lowM.x, this.surfaceY + 0.55, lowM.z, 0x34d399, 0.045, 16, false);
                }
              }
            }
          }
          const liveEn = this.enemies.find((e) => e.hp > 0);
          if (liveEn) {
            const dmgVal = comp.kind === 'drone' ? comp.power * 0.55 : comp.power;
            this.damageEnemy(liveEn, dmgVal, ownerV, true, visible, 0.12);
            if (visible && !far) {
              this.host.fx.aimCompanionUnit(comp.id, liveEn.x, liveEn.z);
              this.host.fx.bolt(
                comp.x,
                comp.y + (comp.kind === 'turret' ? 0.6 : 1.05),
                comp.z,
                liveEn.x,
                this.surfaceY + 0.55,
                liveEn.z,
                comp.kind === 'turret' ? 0xfbbf24 : comp.kind === 'swords' ? 0x67e8f9 : 0x34d399,
                comp.kind === 'swords' ? 0.042 : 0.05,
                comp.kind === 'swords' ? 22 : 18,
                false,
                { kind: 'cannon' }
              );
            }
          }
        }
      }

      // 2b. Effortless Auto-Play loop (refill remembered/best slots, open chests, light obelisks, summon boss & optional auto-relic)
      if (this.state.autoPlay !== false) {
        if ((visible || this.squad.size > 0) && this.squad.size < ABYSS_MAX_SQUAD) {
          this.autoRefillCd -= safeDt;
          if (this.autoRefillCd <= 0) {
            this.autoRefillOne();
            this.autoRefillCd = ABYSS_AUTO_REFILL_SEC;
          }
        }
        if (this.squad.size > 0) {
          let firstAliveV: VillagerEntity | null = null;
          let firstAliveName: string | undefined;
          for (const [vsIdx, mem] of this.squad.entries()) {
            const cand = vs[vsIdx];
            if (cand && cand.sx && cand.sx.hp > 0) {
              firstAliveV = cand;
              firstAliveName = this.host.getHeroName(cand, vsIdx);
              break;
            }
          }
          if (this.activeChests.size > 0) {
            this.autoChestCd -= safeDt;
            if (this.autoChestCd <= 0) {
              let chestSlot = -1;
              if (this.activeChests.has(5)) {
                chestSlot = 5;
              } else {
                for (const sIdx of this.activeChests) {
                  chestSlot = sIdx;
                  break;
                }
              }
              if (chestSlot >= 0) {
                this.openChest(chestSlot, firstAliveV);
              }
              this.autoChestCd = ABYSS_AUTO_CHEST_SEC;
            }
          }
          if (!bossAlive && this.bossCooldown <= 0.1) {
            this.autoSealCd -= safeDt;
            if (this.autoSealCd <= 0) {
              let unlitId = -1;
              for (let oi = 0; oi < ABYSS_OBELISK_COUNT; oi++) {
                if (!this.obeliskLit[oi]) {
                  unlitId = oi;
                  break;
                }
              }
              if (unlitId >= 0) {
                this.interactObelisk(unlitId, firstAliveName);
              }
              this.autoSealCd = ABYSS_AUTO_SEAL_SEC;
            }
          }
        }
        if (this.state.autoRelic) {
          this.autoRelicCd -= safeDt;
          if (this.autoRelicCd <= 0) {
            this.tryAutoUpgradeCheapestRelic();
            this.autoRelicCd = ABYSS_AUTO_RELIC_SEC;
          }
        }
      }

      // 3. Step Squad (Manual Hero + Auto-Farm Disciples)
      const squadIds = this._squadIdsScratch;
      squadIds.length = 0;
      for (const vsIdx of this.squad.keys()) {
        squadIds.push(vsIdx);
      }
      for (let i = 0; i < squadIds.length; i++) {
        const vsIdx = squadIds[i];
        const m = this.squad.get(vsIdx);
        if (!m) continue;
        const v = vs[vsIdx];
        const d = v?.sx;
        if (!v || v.wk || !d || d.st !== 'abyss') {
          hideRigTurret(v?.av2);
          this.host.fx.cancelUltimateAura(`u:${vsIdx}`);
          this.squad.delete(vsIdx);
          continue;
        }
        this.stepSquadMember(m, v, d, safeDt, time, visible, mc, bossAlive);
      }

      // 4. Step Enemies
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const en = this.enemies[i];
        this.stepEnemy(en, safeDt, time, visible, vs);
      }

      // 4b. Soft 2-pass peer & actor separation (prevents body stacking/overlapping)
      this.resolveEntitySeparation(mc);
    }

    // 5. Update 3D Visuals when visible (or flush dying queues cleanly when hidden)
    if (visible) {
      this.isle.update(safeDt, time, this.getPhaseId(), this.obeliskLit, this.activeChests, bossAlive, perfLow);
      for (let i = 0; i < this.enemies.length; i++) {
        const en = this.enemies[i];
        if (!paused && (en.spawnIntroT || 0) > 0) {
          en.spawnIntroT = Math.max(0, (en.spawnIntroT || 0) - safeDt);
        }
        en.mesh.visible = true;
        const spd = Math.hypot(en.vx, en.vz);
        animateAbyssMonster(
          en.rig,
          time,
          en.seed,
          spd,
          en.swingT,
          en.hurtT,
          en.shieldT > 0,
          en.stunT || 0,
          this.getAbyssEnemyStatusHex(en)
        );
        if ((en.spawnIntroT || 0) > 0) {
          const st = evalMonsterSpawnIntro(
            en.rig.root,
            en.accentHex,
            en.spawnIntroT || 0,
            en.spawnIntroDur || 0.52,
            en.rig.fadeMats
          );
          en.mesh.position.set(en.x, this.surfaceY + st.liftY, en.z);
          en.mesh.scale.setScalar(en.scale * st.scaleMul);
          en.mesh.rotation.set(0, en.yaw, 0);
          en.fadeDirty = true;
        } else {
          en.mesh.position.set(en.x, this.surfaceY, en.z);
          en.mesh.scale.setScalar(en.scale);
          en.mesh.rotation.set(0, en.yaw, 0);
          if (en.fadeDirty) {
            resetMonsterVisualFade(en.rig.root, en.rig.fadeMats);
            en.fadeDirty = false;
          }
        }
      }
      this.stepDyingEnemies(paused ? 0 : safeDt, true);
    } else if (this.dyingEnemies.length > 0) {
      this.stepDyingEnemies(safeDt, false);
    }

    if (visible || visChanged) {
      for (const [vsIdx, m] of this.squad.entries()) {
        const v = vs[vsIdx];
        if (!v || !v.sx) continue;
        const d = v.sx;
        const rig = this.host.ensureAvatar(v);
        const isManual = mc.active && mc.vsIdx === vsIdx;
        if (isManual && mc.warpCast) {
          if (rig.bar) rig.bar.visible = false;
          hideRigTurret(rig);
          this.host.fx.cancelUltimateAura(`u:${vsIdx}`);
          continue;
        }
        const manualJumpY = isManual ? Math.max(0, mc.jumpY || 0) : 0;
        let aiJumpY = 0;
        if ((m.jumpT || 0) > 0) {
          const jDur = m.jumpDur || 0.96;
          const jU = Math.max(0, Math.min(1, 1 - (m.jumpT || 0) / jDur));
          aiJumpY = evalQinggongJump(jU, m.jumpType === 'slam' ? 1.22 : 1.32).arc * (m.jumpH || 0.56);
        }
        const jumpY = Math.max(manualJumpY, aiJumpY);
        const wy = this.surfaceY + jumpY;
        v.m.visible = false;
        v.m.position.set(m.x, wy, m.z);
        v.m.rotation.y = m.yaw;

        const hMulAbyss = stepHulkRigVisual(v, rig, safeDt, 0.37);
        let riftLiftY = 0;
        let riftScaleMul = 1;
        if ((m.riftEnterT || 0) > 0) {
          const prevRE = m.riftEnterT || 0;
          const rDur = Math.max(0.1, m.riftEnterDur || 0.62);
          m.riftEnterT = Math.max(0, prevRE - safeDt);
          const u = Math.min(1, 1 - m.riftEnterT / rDur);
          const easeOut = 1 - Math.pow(1 - u, 2.2);
          riftLiftY = (1 - easeOut) * 0.42;
          riftScaleMul = 0.25 + 0.75 * easeOut;
          if (m.riftEnterT <= 0 && visible && !far) {
            this.host.fx.jumpWind(m.x, this.surfaceY + 0.03, m.z, 0xd8b4fe, 0.56, 'land');
          }
        }
        rig.grp.position.set(m.x, wy + riftLiftY, m.z);
        rig.grp.rotation.set(0, m.yaw, 0);
        rig.grp.scale.setScalar(0.37 * hMulAbyss * riftScaleMul);
        rig.grp.visible = visible && !far;
        rig.landT = Math.max(0, (rig.landT || 0) - safeDt);
        if (m.landT && m.landT > 0) {
          m.landT = Math.max(0, m.landT - safeDt);
        }
        if (rig.bar) {
          rig.bar.visible = visible && !far && !d.ko && (m.riftEnterT || 0) <= 0;
        }
        if (rig.lod) {
          rig.lod.position.set(m.x, wy + riftLiftY, m.z);
          rig.lod.scale.setScalar(0.76 * riftScaleMul);
          rig.lod.visible = visible && far;
        }
        if (!visible || far) {
          hideRigTurret(rig);
          this.host.fx.cancelUltimateAura(`u:${vsIdx}`);
          continue;
        }

        const isGuard = (v.guardT || 0) > 0;
        const showWeapon =
          !d.ko &&
          (!isManual ||
            (m.swt || 0) > 0 ||
            isGuard ||
            !!m.chargeHold ||
            !!m.chargeSeq ||
            (m.sectCombatHoldT || 0) > 0);
        if (rig.sw) rig.sw.visible = showWeapon;
        if (rig.swL) rig.swL.visible = showWeapon;

        if (d.ko) {
          hideRigTurret(rig);
          this.host.fx.cancelUltimateAura(`u:${vsIdx}`);
          continue;
        }

        let aimEn: AbyssEnemyRuntime | null = null;
        if (m.targetEnemyId != null) {
          for (let i = 0; i < this.enemies.length; i++) {
            const e = this.enemies[i];
            if (e.id === m.targetEnemyId && e.hp > 0) {
              aimEn = e;
              break;
            }
          }
        }
        if (!aimEn) {
          aimEn = this.getNearestEnemyInto(m.x, m.z)?.enemy ?? null;
        }
        const aimTx = aimEn ? aimEn.x : m.x + Math.sin(m.yaw) * 4;
        const aimTz = aimEn ? aimEn.z : m.z + Math.cos(m.yaw) * 4;
        syncTacticianTurret(
          this.host.scene,
          rig,
          d,
          m.x,
          this.surfaceY,
          m.z,
          aimTx,
          aimTz,
          true,
          (v.turretOverdriveT || 0) > 0,
          safeDt,
          { scale: 1, offsetX: -0.9, offsetZ: 0.7, kickDist: 0.14, isTower: false }
        );

        const spd = Math.hypot(m.vx, m.vz);
        const moving = spd > 0.06 && (m.jumpT || 0) <= 0 && ((m.swt || 0) <= 0 || isManual);
        const targetBlend = moving && jumpY <= 0.05 ? Math.min(1, spd / 0.56) : 0;
        m.walkBlend =
          (m.walkBlend || 0) +
          (targetBlend - (m.walkBlend || 0)) * (1 - Math.exp(-12 * Math.max(0.008, safeDt)));
        if (!paused && moving && jumpY <= 0.05 && !(isManual && mc.hitstopT > 0 && (m.swt || 0) > 0)) {
          m.walkPhase =
            (Number.isFinite(m.walkPhase) ? m.walkPhase : 0) +
            safeDt * (6.8 * Math.max(0.5, spd)) * (0.55 + 0.45 * (m.walkBlend || 0));
        }
        const wProf = getWeaponCombatProfile(d, this.host.st.skins);
        const animGroup = getWeaponAnimGroup(d);
        const abyssIdleMode =
          isManual || m.targetEnemyId != null
            ? (m.readyT || 0) > 0.18
              ? 'waiting'
              : 'guard'
            : 'walk_only';
        const activeChargeStep =
          m.pendingCharge && m.chargeSeq ? m.chargeSeq[m.chargeStepIdx ?? 0] : undefined;
        stepCombatAvatarAnimation({
          rig,
          d,
          pzHost: m,
          time,
          dt: safeDt,
          seedIdx: m.vsIdx,
          posX: m.x,
          posZ: m.z,
          baseScale: 0.37,
          hulkMul: hMulAbyss,
          speed: spd,
          moving,
          walkBlend: m.walkBlend || 0,
          walkPhase: m.walkPhase,
          animGroup,
          weaponStyle: rig.wStyle ?? wProf.style,
          defaultChoreo: wProf.specialAttack.choreo,
          showWeapon,
          airHeight: jumpY,
          idleMode: abyssIdleMode,
          readyT: m.readyT || 0,
          landT: Math.max(m.landT || 0, rig.landT || 0),
          jumpT: isManual ? (mc.jumpT > 0 ? mc.jumpT : m.jumpT || 0) : m.jumpT || 0,
          jumpDur: isManual && mc.jumpT > 0 ? 0.56 : m.jumpDur || 0.96,
          jumpType: m.jumpType || 'leap',
          strafeDir: m.strafeDir || 1,
          isManual,
          mc,
          swt: m.swt || 0,
          swD: m.swD || 0.4,
          moveId: m.combo || 0,
          skillSlot: m.pendingSkillSlot ?? null,
          isCharged: !!m.pendingCharge,
          poseChoreo: activeChargeStep?.choreo ?? wProf.specialAttack.choreo,
          guardT: v.guardT || 0,
          guardDur: v.guardDur || 1.0,
          guardDeflectT: rig.guardDeflectT || 0,
          chargeHold: !!m.chargeHold,
          chargeT: m.chargeT || 0,
          chargeDur: m.chargeDur || 1.7,
          inStrikeReach: m.targetEnemyId != null,
          dodgeT: rig.dodgeT || 0,
          dodgeDur: rig.dodgeDur || 0.38,
          dodgeDir: rig.dodgeDir || 1,
          far: false,
        });
        this.host.fx.syncUltimateAura(`u:${vsIdx}`, m.x, this.surfaceY, m.z, safeDt);
      }
    }
  }

  private stepDyingEnemies(dt: number, visible: boolean): void {
    for (let i = this.dyingEnemies.length - 1; i >= 0; i--) {
      const d = this.dyingEnemies[i];
      if (!visible) {
        this.enemyGroup.remove(d.mesh);
        disposeNonSharedSubtree(d.mesh);
        this.dyingEnemies.splice(i, 1);
        continue;
      }
      d.t = Math.max(0, d.t - dt);
      if (d.t <= 0) {
        this.enemyGroup.remove(d.mesh);
        disposeNonSharedSubtree(d.mesh);
        this.dyingEnemies.splice(i, 1);
        continue;
      }
      d.mesh.visible = true;
      if (d.rig.statusAura) d.rig.statusAura.visible = false;
      const p = 1 - d.t / Math.max(0.1, d.dur);
      if (d.mode === 'vanish') {
        applyMonsterVanishStep(
          d.mesh,
          d.x,
          this.surfaceY,
          d.z,
          d.yaw,
          d.baseScale,
          p,
          d.rig.fadeMats,
          ABYSS_VANISH_OPTS
        );
      } else {
        applyMonsterSlainStep(
          d.mesh,
          d.x,
          this.surfaceY,
          d.z,
          d.yaw,
          d.hitYaw,
          d.baseScale,
          d.accentHex,
          p,
          d.rig.fadeMats,
          d.isBoss ? ABYSS_SLAIN_BOSS_OPTS : ABYSS_SLAIN_MOB_OPTS
        );
      }
    }
  }

  public cancelManualAttack(vsIdx: number): void {
    const m = this.squad.get(vsIdx);
    if (!m) return;
    m.swingT = 0;
    resetCombatAttackState(m, null);
  }

  private spawnRandomOuterChest(): void {
    let outerActiveCount = 0;
    const free = this._freeChestsScratch;
    free.length = 0;
    for (let i = 0; i < 5; i++) {
      if (this.activeChests.has(i)) {
        outerActiveCount++;
      } else {
        free.push(i);
      }
    }
    if (outerActiveCount >= 2 || free.length === 0) return;
    const pick = free[Math.floor(Math.random() * free.length)];
    this.activeChests.add(pick);
    if (this.host.isViewingAbyss()) {
      const slot = ABYSS_CHEST_SLOTS[pick];
      this.host.fx.wave(this.cx + slot[0], this.cz + slot[1], 0xfbbf24, 2.2, this.surfaceY + 0.1);
    }
  }

  private stepSquadMember(
    m: AbyssSquadMember,
    v: VillagerEntity,
    d: DiscipleData,
    dt: number,
    _time: number,
    visible: boolean,
    mc: ManualControlState,
    bossAlive: boolean
  ): void {
    const isManual = mc.active && mc.vsIdx === m.vsIdx;
    const maxHp = Math.max(1, this.host.maxHpOf(d));

    if (m.swingT > 0) m.swingT = Math.max(0, m.swingT - dt * 3.4);
    if (m.sealCd > 0) m.sealCd = Math.max(0, m.sealCd - dt);
    const prevMJump = m.jumpT || 0;
    if (prevMJump > 0) {
      m.jumpT = Math.max(0, prevMJump - dt);
      if (m.jumpT <= 0 && !isManual) {
        m.landT = 0.34;
        if (visible && !this.host.isFar()) {
          this.host.fx.jumpWind(m.x, this.surfaceY + 0.03, m.z, 0xe8f7ff, 0.5, 'land');
        }
      }
    }
    if ((m.postCombatPauseT || 0) > 0) {
      m.postCombatPauseT = Math.max(0, (m.postCombatPauseT || 0) - dt);
    }

    // Delegate KO / low-HP auto-retreat to the exact same shared koAnimHelper system used by Raid & Tower
    const hitKoThreshold =
      (v.berserkImmuneT || 0) <= 0 && d.hp <= maxHp * KO_HP_THRESHOLD_RATIO;
    const shouldAutoRetreat =
      !hitKoThreshold &&
      this.state.autoPlay !== false &&
      !isManual &&
      d.hp > 0 &&
      d.hp < maxHp * ABYSS_LOW_HP_RETREAT_RATIO;
    if (hitKoThreshold || shouldAutoRetreat) {
      const isLowHpRetreat = shouldAutoRetreat && d.hp > 0;
      m.vx = 0;
      m.vz = 0;
      m.chargeHold = false;
      m.chargeSeq = null;
      m.chargeStepIdx = 0;
      m.pendingCharge = false;
      hideRigTurret(v.av2);
      v.m.position.set(m.x, this.surfaceY, m.z);
      v.m.rotation.y = m.yaw;
      this.squad.delete(m.vsIdx);
      this.syncSavedSquadIndices();
      const heroName = this.host.getHeroName(v, m.vsIdx);
      this.host.onDiscipleKoReturnToRest(m.vsIdx, isLowHpRetreat);
      if (isLowHpRetreat) {
        this.host.toast(`💨 ${heroName} เลือดต่ำกว่า 25% กำลังคลานเปิดรอยแยกกลับพักฟื้น`);
      }
      if (this.state.autoPlay !== false) {
        this.recentKoCount += 1;
        if (this.state.depth > 1 && (this.squad.size === 0 || this.recentKoCount >= 3)) {
          const prevDepth = this.state.depth;
          this.state.autoDepth = false;
          this.setDepth(prevDepth - 1, true);
          this.host.toast(
            `🛡️ ชั้น ${prevDepth} ตึงมือไป ลดกลับเป็นชั้น ${this.state.depth} และล็อคชั้นฟาร์มให้อัตโนมัติ`
          );
        }
      }
      return;
    }

    // Gentle passive regen from active regen buff or out-of-combat
    if ((v.regenT || 0) > 0 && (v.regenPerSec || 0) > 0) {
      d.hp = Math.min(maxHp, d.hp + (v.regenPerSec || 0) * dt);
    }
    if (this.state.autoPlay !== false && d.hp < maxHp) {
      d.hp = Math.min(maxHp, d.hp + maxHp * 0.02 * dt);
    }

    // สายค่ายกล (ln === 4): ป้อมกลยิงรัวเสริมระหว่างติด Overdrive
    if (d.ln === 4 && (v.turretOverdriveT || 0) > 0) {
      v.turretFireCd = (v.turretFireCd || 0) - dt;
      if (v.turretFireCd <= 0) {
        let turTarget: AbyssEnemyRuntime | null = null;
        if (m.targetEnemyId != null) {
          for (let i = 0; i < this.enemies.length; i++) {
            const e = this.enemies[i];
            if (e.id === m.targetEnemyId && e.hp > 0) {
              turTarget = e;
              break;
            }
          }
        }
        if (!turTarget) {
          turTarget = this.getNearestEnemyInto(m.x, m.z)?.enemy ?? null;
        }
        if (turTarget && Math.hypot(turTarget.x - m.x, turTarget.z - m.z) <= 13.5) {
          v.turretFireCd = 0.65;
          const teamAtkMulT = this.hasActiveTeamAtkBuff() ? 1.28 : 1;
          const turDmg = this.host.getSkillPower(d) * 0.44 * teamAtkMulT;
          if (v.av2) v.av2.turRecoil = 1;
          if (visible && !this.host.isFar()) {
            const turObj = v.av2?.tur;
            const sxTur = turObj && turObj.visible ? turObj.position.x : m.x - 0.9;
            const szTur = turObj && turObj.visible ? turObj.position.z : m.z + 0.7;
            this.host.fx.bolt(
              sxTur,
              this.surfaceY + 0.3,
              szTur,
              turTarget.x,
              this.surfaceY + (turTarget.isBoss ? 0.8 : 0.4),
              turTarget.z,
              0xffcf48,
              0.055,
              19,
              false,
              { kind: 'cannon' }
            );
          }
          this.damageEnemy(turTarget, turDmg, v, true, visible, 0);
        } else {
          v.turretFireCd = 0.25;
        }
      }
    }

    // Calibrated AI movement speed matching Sect/Raid/Tower pacing + subtle per-disciple stride variation
    const moveMul = Math.max(0.86, Math.min(1.24, getDiscipleMoveSpeed(d).totalMul));
    const aiMoveSpd = 1.66 * moveMul * (m.strideMul ?? 1);
    const atkSpd = getDiscipleAttackSpeed(d);
    const hasteBonus = (v.hasteT || 0) > 0 ? Math.max(0, v.hastePct || 0) : 0;
    const atkInterval = Math.max(0.36, 1 / Math.max(0.45, atkSpd.hitsPerSec * (1 + hasteBonus)));
    const rangeInfo = getDiscipleAttackRange(d, this.host.st.skins);
    const reach = Math.max(1.25, rangeInfo.effectiveRange + 0.35);

    const wProfShared = getWeaponCombatProfile(d, this.host.st.skins);
    const abyssBrainEnv: CombatBrainEnv = {
      fx: this.host.fx,
      sfx: (key, x, z, opts) => this.host.sfx(key, x, z, opts),
      pop: (x, z, text) => this.host.pop(x, z, text),
      visible,
      far: this.host.isFar(),
    };
    const syncAv2Hud = () => {
      if (v.av2) {
        v.av2.swt = m.swt || 0;
        v.av2.swD = m.swD || Math.max(0.28, atkInterval);
        v.av2.cd = Math.max(0, (m.cd || 0) - (m.swt || 0));
        v.av2.comboPause = m.comboPause || 0;
        v.av2.readyT = m.readyT || 0;
        v.av2.chg = m.chg || 0;
        v.av2.pendingCharge = !!m.pendingCharge;
      }
    };
    m.wFxColor = v.av2?.wFxColor;
    m.guardT = v.guardT || 0;
    m.guardDur = v.guardDur || 1;
    m.guardCd = v.guardCd || 0;
    m.guardCdMax = v.guardCdMax || 8;

    if (isManual) {
      if (mc.warpCast) {
        m.vx = 0;
        m.vz = 0;
        mc.turnLagT = 0;
        mc.combatPhase = 'idle';
        mc.lateRecoveryCancel = false;
        return;
      }

      if (mc.dashT > 0 && mc.combatPhase !== 'startup' && mc.combatPhase !== 'active' && (m.swt || 0) > 0) {
        m.swingT = 0;
        resetCombatAttackState(m, mc);
      }
      if (!v.av2) {
        this.host.ensureAvatar(v);
      }
      const isSwinging = (m.swt || 0) > 0;
      const inHitstop = mc.hitstopT > 0 && isSwinging;
      const heroDt = inHitstop ? 0 : dt;
      const isAirborne = mc.jumpY > 0.005 || mc.jumpT > 0;
      const dashActive = mc.dashT > 0 && !isSwinging;

      if (isSwinging) {
        const spec = m.phaseSpec;
        const swingRes = advanceActiveCombatSwing(dt, m, d, wProfShared, true, mc, isAirborne, () => {
          if (m.pendingSkillIdx != null && m.pendingSkillIdx >= 0) {
            const hitCount = this.castDiscipleSkill(m, v, d, m.pendingSkillIdx, visible, true);
            if (hitCount > 0) {
              triggerManualHitstop(mc, spec?.hitstopFrames ?? COMBAT_PHYSICS_CONFIG.HITSTOP_HEAVY_FRAMES);
            }
            if (visible) {
              this.host.onShake(
                hitCount > 0 ? Math.max(0.055, spec?.shakeAmt ?? 0.08) : 0.03
              );
            }
          } else if (m.pendingCharge) {
            const isChargeFinisherM = !m.chargeSeq || (m.chargeStepIdx ?? 0) >= m.chargeSeq.length - 1;
            const hitCount = this.performChargedAttack(m, v, d, reach + 0.85, m.swD || atkInterval, visible, true);
            if (hitCount > 0) {
              triggerManualHitstop(
                mc,
                spec?.hitstopFrames ??
                  (isChargeFinisherM
                    ? COMBAT_PHYSICS_CONFIG.HITSTOP_HEAVY_FRAMES
                    : COMBAT_PHYSICS_CONFIG.HITSTOP_LIGHT_FRAMES)
              );
            }
            if (visible) {
              this.host.onShake(
                hitCount > 0
                  ? Math.max(isChargeFinisherM ? 0.11 : 0.06, spec?.shakeAmt ?? 0.08)
                  : isChargeFinisherM
                  ? 0.045
                  : 0.025
              );
            }
          } else {
            const moveIdNow = m.combo || 0;
            const isHeavyCombo =
              moveIdNow === 2 ||
              moveIdNow === 4 ||
              moveIdNow === 5 ||
              (!!m.ch && (m.ci || 0) >= m.ch.length);
            const hitCount = this.performBasicAttack(m, v, d, reach, m.swD || atkInterval, visible, true);
            if (hitCount > 0) {
              m.chg = Math.min(atkSpd.chargeStacks, (m.chg || 0) + 1);
              if (m.chg >= atkSpd.chargeStacks && visible && !this.host.isFar()) {
                this.host.sfx('charge_ready', m.x, m.z, { vol: 0.56, pitch: 1.24 });
                this.host.pop(m.x, m.z, `🔮 สแตกครบ (${m.chg}/${atkSpd.chargeStacks})`);
              }
              triggerManualHitstop(
                mc,
                spec?.hitstopFrames ??
                  (isHeavyCombo
                    ? COMBAT_PHYSICS_CONFIG.HITSTOP_HEAVY_FRAMES
                    : COMBAT_PHYSICS_CONFIG.HITSTOP_LIGHT_FRAMES)
              );
            }
            if (visible && (hitCount > 0 || isHeavyCombo)) {
              this.host.onShake(hitCount > 0 ? (spec?.shakeAmt ?? 0.045) : 0.022);
            }
          }
        });
        m.swingT = swingRes.finished
          ? 0
          : mc.combatPhase === 'startup'
          ? Math.max(0.08, (swingRes.progress / Math.max(0.05, swingRes.hitAt)) * 0.28)
          : Math.max(0, 1 - (swingRes.progress - swingRes.hitAt) / Math.max(0.05, 1 - swingRes.hitAt));
        if (swingRes.lungeSpeed > 0) {
          const lungeSpd = swingRes.lungeSpeed * 1.15;
          m.vx = Math.sin(m.yaw) * lungeSpd;
          m.vz = Math.cos(m.yaw) * lungeSpd;
        }
      } else {
        mc.combatPhase = 'idle';
        mc.lateRecoveryCancel = false;
      }

      const isSkillCast = isSwinging && m.pendingSkillIdx != null && m.pendingSkillIdx >= 0;
      const swingSlow = !dashActive && isSwinging ? (isSkillCast ? MANUAL_SKILL_WALK_MUL : MANUAL_ATTACK_WALK_MUL) : 1;
      const guardSlow = !dashActive && (v.guardT || 0) > 0 ? MANUAL_GUARD_WALK_MUL : 1;
      const glideSpeedMul = mc.gliding ? MANUAL_GLIDE_SPEED_MUL : isAirborne ? MANUAL_AIR_SPEED_MUL : 1;
      const walkSpd = getManualWalkSpeed(d) * swingSlow * guardSlow * glideSpeedMul;

      if (mc.gliding && !dashActive) {
        mc.turnLagT = 0;
        const baseAbyssSpd = getManualWalkSpeed(d) * swingSlow * guardSlow;
        this._glideOut.vx = m.vx;
        this._glideOut.vz = m.vz;
        this._glideOut.yaw = m.yaw;
        stepManualGlideVelocity(
          m.vx,
          m.vz,
          m.yaw,
          mc.moveX,
          mc.moveZ,
          baseAbyssSpd,
          MANUAL_GLIDE_SPEED_MUL,
          MANUAL_GLIDE_MIN_SPEED_MUL,
          heroDt,
          mc,
          this._glideOut
        );
        m.vx = this._glideOut.vx;
        m.vz = this._glideOut.vz;
      } else if (dashActive) {
        mc.turnLagT = 0;
        mc.glideBank *= Math.exp(-9 * heroDt);
        const dashU = Math.min(
          1,
          Math.max(0, 1 - mc.dashT / Math.max(0.05, mc.dashDur || MANUAL_DASH_DURATION))
        );
        const dashMul = evalManualDashSpeedMul(dashU);
        m.vx = mc.dashVx * dashMul;
        m.vz = mc.dashVz * dashMul;
      } else {
        mc.glideBank *= Math.exp(-9 * heroDt);
        const stillSwinging = (m.swt || 0) > 0;
        const inActiveLunge = stillSwinging && mc.combatPhase === 'active';
        const isCombatLocked = stillSwinging && mc.combatPhase !== 'active';
        const mi = this._moveStepIn;
        mi.vx = m.vx;
        mi.vz = m.vz;
        mi.inputX = inActiveLunge ? 0 : mc.moveX;
        mi.inputZ = inActiveLunge ? 0 : mc.moveZ;
        mi.maxSpeed = walkSpd;
        mi.isAirborne = isAirborne;
        mi.isCombatLocked = isCombatLocked;
        mi.turnLagT = mc.turnLagT;
        mi.dt = heroDt;
        const moved = stepWeightedIsometricMovement(mi);
        m.vx = moved.vx;
        m.vz = moved.vz;
        mc.turnLagT = moved.turnLagT;
      }

      if (!inHitstop) {
        this.clampToIslandInto(m.x + m.vx * heroDt, m.z + m.vz * heroDt, 0.58, this._clampOut);
        m.x = this._clampOut.x;
        m.z = this._clampOut.z;
        const spd = Math.hypot(m.vx, m.vz);
        if ((m.swt || 0) > 0) {
          m.yaw += clampAngleDiff(m.yaw, mc.aimYaw ?? m.yaw) * Math.min(1, dt * 24);
        } else if (mc.turnLagT > 0 && Math.hypot(mc.moveX, mc.moveZ) > 0.04) {
          const ty = Math.atan2(mc.moveX, mc.moveZ);
          m.yaw += clampAngleDiff(m.yaw, ty) * Math.min(1, dt * 20);
        } else if (spd > 0.12) {
          const ty = Math.atan2(m.vx, m.vz);
          m.yaw += clampAngleDiff(m.yaw, ty) * Math.min(1, dt * 15);
        }
      }

      if (!v.skCds) v.skCds = [0, 0, 0];
      const nearestM = this.getNearestEnemyInto(m.x, m.z);
      const hasMoveIn = Math.hypot(mc.moveX, mc.moveZ) > 0.06;
      const assistRange = mc.reqSkillT > 0 ? reach + 3.2 : m.chargeSeq ? reach + 2.8 : reach + 2.2;
      const aimTargetYaw =
        nearestM && nearestM.dist <= assistRange
          ? Math.atan2(nearestM.enemy.x - m.x, nearestM.enemy.z - m.z)
          : hasMoveIn
          ? Math.atan2(mc.moveX, mc.moveZ)
          : m.yaw;

      stepManualCombatBrain({
        dt,
        actor: m,
        v,
        d,
        mc,
        vsIdx: m.vsIdx,
        posX: m.x,
        surfaceY: this.surfaceY,
        posZ: m.z,
        yaw: m.yaw,
        aimTargetYaw,
        wProf: wProfShared,
        atkSpd,
        defProf: this.host.getDefenseProfile(d),
        skCds: v.skCds,
        env: abyssBrainEnv,
        isAirborne,
        allowJumpHop: true,
        allowGuardPulse: false,
        syncGuardTargets: v.av2 ? [v.av2] : undefined,
        onGuardStarted: () => {
          if (v.av2) v.av2.guardDeflectT = 0;
        },
        onAimLocked: (ay) => {
          m.yaw = ay;
        },
      });
      syncAv2Hud();
      return;
    }

    // --- AUTO-FARM AI (Shared discipleCombatBrain for timing, hitPeakOf, combos & footing) ---
    if ((m.swt || 0) > 0) {
      const swingRes = advanceActiveCombatSwing(dt, m, d, wProfShared, false, null, false, () => {
        if (m.pendingSkillIdx != null && m.pendingSkillIdx >= 0) {
          this.castDiscipleSkill(m, v, d, m.pendingSkillIdx, visible, true);
        } else if (m.pendingCharge) {
          const aiRange = reach + (bossAlive ? 1.85 : 0.95);
          this.performChargedAttack(m, v, d, aiRange, m.swD || atkInterval, visible, true);
        } else {
          const aiBasicRange = reach + (bossAlive ? 1.35 : 0.55);
          const hitCount = this.performBasicAttack(m, v, d, aiBasicRange, m.swD || atkInterval, visible, true);
          if (hitCount > 0) {
            m.chg = Math.min(atkSpd.chargeStacks, (m.chg || 0) + 1);
            if (m.chg >= atkSpd.chargeStacks && visible && !this.host.isFar()) {
              this.host.sfx('charge_ready', m.x, m.z, { vol: 0.45, pitch: 1.24 });
            }
          }
        }
      });
      m.swingT = swingRes.finished
        ? 0
        : swingRes.progress < swingRes.hitAt
        ? Math.max(0.08, (swingRes.progress / Math.max(0.05, swingRes.hitAt)) * 0.28)
        : Math.max(0, 1 - (swingRes.progress - swingRes.hitAt) / Math.max(0.05, 1 - swingRes.hitAt));
    } else if ((v.guardT || 0) <= 0 && !m.chargeHold && !m.chargeSeq) {
      m.sectCombatHoldT = Math.max(0, (m.sectCombatHoldT || 0) - dt);
    }

    // Track combat seconds when fighting
    const cs = (d.cStats ||= { dmg: 0, taken: 0, heal: 0, combatSec: 0 });
    const nearChest = this.getNearbyInteract(m.x, m.z);
    if (nearChest && nearChest.kind === 'chest' && nearChest.dist <= 2.2) {
      this.openChest(nearChest.id, v);
    }

    // Staggered deployment wait: let teammates step onto the island one by one instead of stampeding
    const nearestImmediate = this.getNearestEnemyInto(m.x, m.z);
    if ((m.deployWaitT || 0) > 0) {
      if (nearestImmediate && nearestImmediate.dist <= 4.5) {
        m.deployWaitT = 0;
      } else {
        m.deployWaitT = Math.max(0, (m.deployWaitT || 0) - dt);
        const dec = Math.exp(-12 * dt);
        m.vx *= dec;
        m.vz *= dec;
        if (Math.hypot(m.vx, m.vz) < 0.02) {
          m.vx = 0;
          m.vz = 0;
        }
        const lookAng = nearestImmediate
          ? Math.atan2(nearestImmediate.enemy.x - m.x, nearestImmediate.enemy.z - m.z)
          : Math.atan2(this.cx - m.x, this.cz - m.z);
        m.yaw += clampAngleDiff(m.yaw, lookAng) * Math.min(1, dt * 6);
        return;
      }
    }

    // Clear stale chargeHold/chargeSeq if idle between swings and locked target is dead or missing
    if ((m.swt || 0) <= 0 && (m.chargeHold || m.chargeSeq)) {
      let lockedAliveDist = Infinity;
      if (m.targetEnemyId != null) {
        for (let i = 0; i < this.enemies.length; i++) {
          const e = this.enemies[i];
          if (e.id === m.targetEnemyId && e.hp > 0) {
            lockedAliveDist = Math.hypot(e.x - m.x, e.z - m.z);
            break;
          }
        }
      }
      if (!Number.isFinite(lockedAliveDist) || lockedAliveDist > reach + 2.4) {
        m.chargeHold = false;
        m.chargeT = 0;
        m.chargeDur = 0;
        m.chargeFxCd = 0;
        m.chargeSeq = null;
        m.chargeStepIdx = 0;
        m.pendingCharge = false;
        this.host.fx.cancelUltimateAura(`u:${m.vsIdx}`);
        if (v.atkMove?.isCharging) v.atkMove = null;
      }
    }

    const holdFooting = shouldHoldCombatFooting(m);

    // Pick target: keep locked target while mid-swing/guarding; Sovereign Boss first when alive; strong stickiness otherwise
    let target: AbyssEnemyRuntime | null = null;
    if (holdFooting && m.targetEnemyId != null) {
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (e.id === m.targetEnemyId && e.hp > 0) {
          target = e;
          break;
        }
      }
    }
    if (!target) {
      if (bossAlive) {
        for (let i = 0; i < this.enemies.length; i++) {
          const e = this.enemies[i];
          if (e.isBoss && e.hp > 0) {
            target = e;
            break;
          }
        }
      } else {
        let bestScore = Infinity;
        for (let i = 0; i < this.enemies.length; i++) {
          const en = this.enemies[i];
          if (en.hp <= 0) continue;
          let crowd = 0;
          for (const peer of this.squad.values()) {
            if (peer.vsIdx !== m.vsIdx && peer.targetEnemyId === en.id) {
              crowd++;
            }
          }
          const distToEn = Math.hypot(en.x - m.x, en.z - m.z);
          const stickyBonus = m.targetEnemyId === en.id ? -3.4 : 0;
          const sc = distToEn + crowd * 2.5 + stickyBonus;
          if (sc < bestScore) {
            bestScore = sc;
            target = en;
          }
        }
      }
    }
    m.targetEnemyId = target ? target.id : null;

    // Assign at most 1 disciple per unlit obelisk when not locked in combat and no enemy is close
    const targetDist = target ? Math.hypot(target.x - m.x, target.z - m.z) : Infinity;
    let assignedObelisk = -1;
    if (!holdFooting && !bossAlive && this.bossCooldown <= 0.1 && targetDist > 5.2) {
      let bestObDist = Infinity;
      for (let oi = 0; oi < ABYSS_OBELISK_LOCAL.length; oi++) {
        const spec = ABYSS_OBELISK_LOCAL[oi];
        if (this.obeliskLit[spec.id]) continue;
        const ox = this.cx + spec.x;
        const oz = this.cz + spec.z;
        const myDist = Math.hypot(ox - m.x, oz - m.z);
        let takenByCloserPeer = false;
        for (const peer of this.squad.values()) {
          if (peer.vsIdx === m.vsIdx) continue;
          if (peer.targetObeliskId === spec.id) {
            takenByCloserPeer = true;
            break;
          }
          const pd = Math.hypot(ox - peer.x, oz - peer.z);
          if (pd + 0.5 < myDist && (peer.deployWaitT || 0) <= 0) {
            takenByCloserPeer = true;
            break;
          }
        }
        if (!takenByCloserPeer && myDist < bestObDist) {
          bestObDist = myDist;
          assignedObelisk = spec.id;
        }
      }
    }
    m.targetObeliskId = assignedObelisk >= 0 ? assignedObelisk : null;

    const tickIdleCombatTimers = () => {
      if ((m.cd || 0) > 0) m.cd = Math.max(0, (m.cd || 0) - dt);
      if ((m.comboPause || 0) > 0) m.comboPause = Math.max(0, (m.comboPause || 0) - dt);
      if ((m.readyT || 0) > 0) m.readyT = Math.max(0, (m.readyT || 0) - dt);
      if ((m.swt || 0) <= 0 && !target && (m.chargeHold || m.chargeSeq)) {
        m.chargeHold = false;
        m.chargeT = 0;
        m.chargeDur = 0;
        m.chargeFxCd = 0;
        m.chargeSeq = null;
        m.chargeStepIdx = 0;
        m.pendingCharge = false;
        this.host.fx.cancelUltimateAura(`u:${m.vsIdx}`);
        if (v.atkMove?.isCharging) v.atkMove = null;
      }
    };

    // Move helper allies (healer/tactician) beside a downed comrade being rescued via shared koAnimHelper
    const rescueTarget =
      !holdFooting && v.rsT && this.host.getFrTime() - v.rsT.k < 0.35 && !d.ko ? v.rsT : null;
    if (rescueTarget) {
      const rDist = Math.hypot(rescueTarget.x - m.x, rescueTarget.z - m.z);
      if (rDist > 1.35) {
        tickIdleCombatTimers();
        this.moveToward(m, rescueTarget.x, rescueTarget.z, aiMoveSpd * 1.1, dt);
        syncAv2Hud();
        return;
      }
    }

    if (assignedObelisk >= 0) {
      tickIdleCombatTimers();
      const spec = ABYSS_OBELISK_LOCAL[assignedObelisk];
      const ox = this.cx + spec.x;
      const oz = this.cz + spec.z;
      const od = Math.hypot(ox - m.x, oz - m.z);
      if (od <= 2.45) {
        const dec = Math.exp(-14 * dt);
        m.vx *= dec;
        m.vz *= dec;
        m.yaw += clampAngleDiff(m.yaw, Math.atan2(ox - m.x, oz - m.z)) * Math.min(1, dt * 10);
        if (m.sealCd <= 0) {
          this.interactObelisk(assignedObelisk, this.host.getHeroName(v, m.vsIdx));
          m.sealCd = 1.8;
        }
      } else {
        this.moveToward(m, ox, oz, aiMoveSpd, dt, assignedObelisk);
      }
      syncAv2Hud();
      return;
    }

    if (target) {
      cs.combatSec = (cs.combatSec || 0) + dt;
      if (m.flankA == null) m.flankA = (m.vsIdx * 2.1) % (Math.PI * 2);
      if (!m.strafeDir) m.strafeDir = m.vsIdx % 2 === 0 ? 1 : -1;
      m.strafeT = (m.strafeT ?? 3.0) - dt;
      if (m.strafeT <= 0) {
        m.strafeDir = m.strafeDir === 1 ? -1 : 1;
        m.strafeT = randRange(2.8, 4.6);
      }

      const wProf = wProfShared;
      const isRanged = wProf.isRanged;
      const desiredRange = reach + (target.isBoss ? 0.95 : 0.14);
      const flankRadius =
        Math.max(
          isRanged ? Math.max(1.85, reach * 0.85) : 1.05,
          Math.min(desiredRange - 0.12, isRanged ? reach * 0.9 : 1.55)
        ) + (target.isBoss ? 0.85 : 0);

      const inComboBurst =
        (m.swt || 0) > 0 ||
        (m.readyT || 0) > 0 ||
        !!m.chargeHold ||
        (!!m.ch && (m.ci || 0) > 0 && (m.ci || 0) < m.ch.length);
      if (!holdFooting && !inComboBurst && (m.comboPause || 0) > 0.18 && targetDist <= desiredRange + 0.8) {
        m.flankA += m.strafeDir * dt * (isRanged ? 0.24 : 0.14);
      }

      let goalX = target.x + Math.cos(m.flankA) * flankRadius;
      let goalZ = target.z + Math.sin(m.flankA) * flankRadius;
      this.clampToIslandInto(goalX, goalZ, 0.6, this._clampGoalOut);
      if (Math.hypot(this._clampGoalOut.x - goalX, this._clampGoalOut.z - goalZ) > 0.35 && !holdFooting) {
        m.flankA += m.strafeDir * dt * 1.45;
      }
      goalX = this._clampGoalOut.x;
      goalZ = this._clampGoalOut.z;

      const goalDist = Math.hypot(goalX - m.x, goalZ - m.z);
      const needsApproach = targetDist > desiredRange;
      const needsRangedKite =
        isRanged && targetDist < Math.max(1.2, (wProf.comfortDist || 1.6) * 0.82) && (m.comboPause || 0) > 0.12;
      const needsPauseReposition =
        !inComboBurst &&
        (m.comboPause || 0) > 0.28 &&
        goalDist > 1.35 &&
        targetDist > desiredRange + 0.35 &&
        (m.postCombatPauseT || 0) <= 0;

      if (!holdFooting && (needsApproach || needsRangedKite || needsPauseReposition)) {
        tickIdleCombatTimers();
        this.moveToward(m, goalX, goalZ, aiMoveSpd * (needsApproach ? 1 : 0.78), dt);
        if (!needsApproach && targetDist <= desiredRange + 0.9) {
          m.yaw += clampAngleDiff(m.yaw, Math.atan2(target.x - m.x, target.z - m.z)) * Math.min(1, dt * 10);
        }
      } else {
        const dec = Math.exp(-14 * dt);
        m.vx *= dec;
        m.vz *= dec;
        if (Math.hypot(m.vx, m.vz) < 0.02) {
          m.vx = 0;
          m.vz = 0;
        }
        const aimYaw = Math.atan2(target.x - m.x, target.z - m.z);
        m.yaw += clampAngleDiff(m.yaw, aimYaw) * Math.min(1, dt * 14);
        const facingTarget = Math.abs(clampAngleDiff(m.yaw, aimYaw)) < 0.72;

        let imminentThreat = false;
        if ((v.guardT || 0) <= 0 && (v.guardCd || 0) <= 0.05 && (m.swt || 0) <= 0 && !m.chargeSeq) {
          for (let ei = 0; ei < this.enemies.length; ei++) {
            const e = this.enemies[ei];
            if (e.hp <= 0 || (e.stunT || 0) > 0) continue;
            const ed = Math.hypot(e.x - m.x, e.z - m.z);
            const inThreatDist = e.windupKind === 'sovereign_slam' ? ed <= 5.4 : ed <= (e.isBoss ? 4.4 : 2.55);
            const windingUpOnMe =
              (e.windupT || 0) > 0 &&
              (e.windupT || 0) <= 0.48 &&
              (e.windupKind === 'sovereign_slam' || e.windupTargetVsIdx === m.vsIdx);
            if (inThreatDist && windingUpOnMe) {
              imminentThreat = true;
              break;
            }
          }
        }

        stepAiCombatBrain({
          dt,
          actor: m,
          v,
          d,
          vsIdx: m.vsIdx,
          posX: m.x,
          surfaceY: this.surfaceY,
          posZ: m.z,
          yaw: m.yaw,
          aimTargetYaw: aimYaw,
          wProf,
          atkSpd,
          defProf: this.host.getDefenseProfile(d),
          chargeHoldDuration: getChargeHoldDuration(d) * COMBAT_BRAIN_TUNING.AI_CHARGE_HOLD_MUL,
          facingTarget,
          threatWindup: imminentThreat && (d.hp < maxHp * 0.65 || target.isBoss),
          allowGuard: true,
          allowJumpHop: true,
          env: abyssBrainEnv,
          syncGuardTargets: v.av2 ? [v.av2] : undefined,
          pickReadySkill: () => {
            if (d.ln < 0) return null;
            const skills = getLineageSkills(d.ln);
            const pickSi = this.pickAiAbyssSkillSlot(v, d, maxHp, skills, target);
            const pickedSk = pickSi >= 0 ? skills[pickSi + 1] ?? null : null;
            if (!pickedSk) return null;
            if (!v.skCds) v.skCds = [0, 0, 0];
            v.skCds[pickSi] = computeSkillCooldown(pickedSk, atkSpd.skillCdScale);
            return { skill: pickedSk, slotIdx: pickSi };
          },
          onGuardStarted: () => {
            if (v.av2) v.av2.guardDeflectT = 0;
          },
          onChargeChannelTick: (pChg) => {
            const rig = this.syncRigForCombatFx(m, v, false);
            emitChargeChannelFx(this.getCombatFxCtx(), d, rig, m.x, this.surfaceY, m.z, pChg, true);
          },
        });
      }
      syncAv2Hud();
      return;
    }

    // Gentle out-of-combat roam + regen (pick well-spaced roam spots)
    tickIdleCombatTimers();
    d.hp = Math.min(maxHp, d.hp + maxHp * 0.03 * dt);
    m.roamT -= dt;
    const roamDist = Math.hypot(m.roamX - m.x, m.roamZ - m.z);
    if (m.roamT <= 0 || roamDist < 0.7) {
      this.clampToIslandInto(m.x, m.z, 0.9, this._clampOut);
      let bestX = this._clampOut.x;
      let bestZ = this._clampOut.z;
      for (let attempt = 0; attempt < 8; attempt++) {
        const a = Math.random() * Math.PI * 2;
        const r = randRange(1.0, ABYSS_PLAYABLE_RADIUS - 2.4);
        this.clampToIslandInto(this.cx + Math.cos(a) * r, this.cz + Math.sin(a) * r, 0.9, this._clampCandOut);
        let crowded = false;
        for (const peer of this.squad.values()) {
          if (
            peer.vsIdx !== m.vsIdx &&
            Math.hypot(peer.roamX - this._clampCandOut.x, peer.roamZ - this._clampCandOut.z) < 2.4
          ) {
            crowded = true;
            break;
          }
        }
        bestX = this._clampCandOut.x;
        bestZ = this._clampCandOut.z;
        if (!crowded) break;
      }
      m.roamX = bestX;
      m.roamZ = bestZ;
      m.roamT = 2.8 + Math.random() * 2.6;
    }
    this.moveToward(m, m.roamX, m.roamZ, aiMoveSpd * 0.68, dt);
    syncAv2Hud();
  }

  private moveToward(
    m: AbyssSquadMember,
    tx: number,
    tz: number,
    speed: number,
    dt: number,
    ignoreObeliskId?: number | null,
    ignoreChestId?: number | null
  ): void {
    const dx = tx - m.x;
    const dz = tz - m.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.12) {
      const dec = Math.exp(-14 * dt);
      m.vx *= dec;
      m.vz *= dec;
      if (Math.hypot(m.vx, m.vz) < 0.02) {
        m.vx = 0;
        m.vz = 0;
      }
      return;
    }
    const steered = this.steerPath(m.x, m.z, tx, tz, 0.58, m, dt, true, m.vsIdx, -1, ignoreObeliskId, ignoreChestId);
    const approachRamp = Math.min(1, Math.max(0.32, d / 0.85));
    const targetSpd = speed * approachRamp * steered.yieldMul;
    const kv = 1 - Math.exp(-9.5 * dt);
    m.vx += (steered.ux * targetSpd - m.vx) * kv;
    m.vz += (steered.uz * targetSpd - m.vz) * kv;

    const stepLen = Math.hypot(m.vx, m.vz) * dt;
    const rawX = stepLen > d && d > 1e-4 ? tx : m.x + m.vx * dt;
    const rawZ = stepLen > d && d > 1e-4 ? tz : m.z + m.vz * dt;
    this.clampToIslandInto(rawX, rawZ, 0.58, this._clampOut);
    m.x = this._clampOut.x;
    m.z = this._clampOut.z;
    const ty = Math.atan2(steered.ux, steered.uz);
    m.yaw += clampAngleDiff(m.yaw, ty) * Math.min(1, dt * 10);
  }

  private collectNearestEnemies(
    ox: number,
    oz: number,
    baseReach: number,
    bossPad: number,
    mobPad: number,
    maxTargets: number
  ): AbyssEnemyRuntime[] {
    const out = this._enemyHitScratch;
    const dists = this._enemyDistScratch;
    out.length = 0;
    dists.length = 0;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.hp <= 0) continue;
      const d = Math.hypot(e.x - ox, e.z - oz);
      if (d > baseReach + (e.isBoss ? bossPad : mobPad)) continue;
      let pos = out.length;
      while (pos > 0 && dists[pos - 1] > d) {
        pos--;
      }
      if (pos >= maxTargets) continue;
      const end = Math.min(out.length, maxTargets - 1);
      for (let j = end; j > pos; j--) {
        out[j] = out[j - 1];
        dists[j] = dists[j - 1];
      }
      out[pos] = e;
      dists[pos] = d;
    }
    return out;
  }

  private performBasicAttack(
    m: AbyssSquadMember,
    v: VillagerEntity,
    d: DiscipleData,
    reach: number,
    interval: number,
    visible: boolean,
    preserveTiming = false
  ): number {
    if (!preserveTiming) {
      const aiSwD = Math.max(0.28, Math.min(0.62, interval * 0.85));
      m.cd = interval;
      m.swingT = 1.0;
      m.comboStep = ((m.comboStep || 0) % 3) + 1;
      m.swD = aiSwD;
      m.swt = aiSwD;
      m.combo = m.comboStep === 3 ? 2 : m.comboStep === 2 ? 1 : 0;
      m.pendingSkillIdx = -1;
      m.pendingSkillSlot = null;
      m.pendingCharge = false;
      m.sectCombatHoldT = COMBAT_BRAIN_TUNING.WEAPON_HOLD_SEC;
      m.readyT = 0;
    }
    const nearest = this.getNearestEnemyInto(m.x, m.z);
    if (!preserveTiming && nearest && nearest.dist <= reach + 2.2) {
      m.yaw = Math.atan2(nearest.enemy.x - m.x, nearest.enemy.z - m.z);
    }
    const wProf = getWeaponCombatProfile(d, this.host.st.skins);
    const col =
      wProf.specialAttack.fxColor ||
      (d.ln >= 0 && LN[d.ln] ? LN[d.ln].c : 0xe2e8f0);
    const catPerk = getWeaponCategoryPerk(getDiscipleWeaponCategory(d));
    const teamAtkMul = this.hasActiveTeamAtkBuff() ? 1.28 : 1;
    const hulkBasicMul = (v.hulkFormT || 0) > 0 ? 1.25 : 1;
    const atk = this.host.getCombatAtk(d) * (wProf.dmgMul || 1) * catPerk.basicDmgMul * teamAtkMul * hulkBasicMul;
    const maxTargets = Math.max(catPerk.aoeMinTargets, (wProf.aoeTargets || 1) + catPerk.aoeExtraTargets);
    const mc = this.host.getManualControl();
    const isManual = mc.active && mc.vsIdx === m.vsIdx;
    const rawCandidates = this.collectNearestEnemies(m.x, m.z, reach, 1.15, 0.55, maxTargets + (isManual ? 2 : 0));
    const candidates = rawCandidates;
    if (isManual && candidates.length > 0) {
      const fx = Math.sin(m.yaw);
      const fz = Math.cos(m.yaw);
      let writeIdx = 0;
      for (let i = 0; i < candidates.length && writeIdx < maxTargets; i++) {
        const e = candidates[i];
        const dx = e.x - m.x;
        const dz = e.z - m.z;
        const dist = Math.hypot(dx, dz);
        const dot = dist > 1e-4 ? (dx * fx + dz * fz) / dist : 1;
        if (dist <= (e.isBoss ? 2.1 : 1.25) || dot >= -0.25) {
          candidates[writeIdx++] = e;
        }
      }
      candidates.length = writeIdx;
    } else if (candidates.length > maxTargets) {
      candidates.length = maxTargets;
    }

    const manualJumpY = isManual ? Math.max(0, mc.jumpY || 0) : 0;
    let aiJumpY = 0;
    if ((m.jumpT || 0) > 0) {
      const jU = Math.max(0, Math.min(1, 1 - (m.jumpT || 0) / (m.jumpDur || 0.96)));
      aiJumpY = evalQinggongJump(jU, m.jumpType === 'slam' ? 1.22 : 1.32).arc * (m.jumpH || 0.56);
    }
    const jumpY = Math.max(manualJumpY, aiJumpY);
    const airSwing = isManual && jumpY > 0.05 && candidates.length === 0;
    const fxTarget = candidates.length > 0 ? candidates[0] : nearest && nearest.dist <= reach + 2.4 ? nearest.enemy : null;
    const fxTx = fxTarget ? fxTarget.x : m.x + Math.sin(m.yaw) * Math.min(4.2, reach);
    const fxTz = fxTarget ? fxTarget.z : m.z + Math.cos(m.yaw) * Math.min(4.2, reach);

    if (visible && !this.host.isFar()) {
      const rig = this.syncRigForCombatFx(m, v, isManual);
      emitCombatFx(
        this.getCombatFxCtx(),
        d,
        rig,
        m.x,
        this.surfaceY + jumpY,
        m.z,
        fxTx,
        this.surfaceY,
        fxTz,
        m.yaw,
        m.combo ?? Math.max(0, (m.comboStep || 1) - 1),
        col,
        null,
        true,
        airSwing
      );
    }

    if (candidates.length === 0) return 0;

    for (let idx = 0; idx < candidates.length; idx++) {
      const target = candidates[idx];
      const aoeMul = idx === 0 ? 1 : wProf.aoeRatio || 0.78;
      const bossMul = target.isBoss ? wProf.bossMul || 1 : 1;
      this.damageEnemy(
        target,
        atk * randRange(0.92, 1.1) * aoeMul * bossMul,
        v,
        false,
        visible,
        (wProf.critBonus || 0) + catPerk.critBonus
      );
    }

    const mhp = this.host.maxHpOf(d);
    if (wProf.selfHealPct && wProf.selfHealPct > 0) {
      const healAmt = Math.max(1, Math.round(mhp * wProf.selfHealPct * catPerk.healMul));
      d.hp = Math.min(mhp, d.hp + healAmt);
      if (d.cStats) d.cStats.heal += healAmt;
    }
    const teamHealRate = (wProf.teamHealPct || 0) + catPerk.teamHealOnHitPct;
    if (teamHealRate > 0) {
      const vs = this.host.getVillagers();
      let lowMem: VillagerEntity | null = null;
      let lowRatio = 1.01;
      for (const mem of this.squad.values()) {
        const mv = vs[mem.vsIdx];
        if (!mv?.sx) continue;
        const mmhp = this.host.maxHpOf(mv.sx);
        const ratio = mv.sx.hp / Math.max(1, mmhp);
        if (ratio < lowRatio) {
          lowRatio = ratio;
          lowMem = mv;
        }
      }
      if (lowMem?.sx && lowRatio < 0.995) {
        const tmhp = this.host.maxHpOf(lowMem.sx);
        const tHeal = Math.max(1, Math.round(tmhp * teamHealRate * catPerk.healMul));
        lowMem.sx.hp = Math.min(tmhp, lowMem.sx.hp + tHeal);
        if (d.cStats) d.cStats.heal += tHeal;
      }
    }

    return candidates.length;
  }

  private performChargedAttack(
    m: AbyssSquadMember,
    v: VillagerEntity,
    d: DiscipleData,
    reach: number,
    interval: number,
    visible: boolean,
    preserveTiming = false
  ): number {
    if (!preserveTiming) {
      const aiSwD = Math.max(0.38, Math.min(0.75, interval * 0.88));
      m.cd = interval;
      m.swingT = 1.0;
      m.swD = aiSwD;
      m.swt = aiSwD;
      m.combo = 2;
      m.pendingSkillIdx = -1;
      m.pendingSkillSlot = null;
      m.pendingCharge = true;
      m.sectCombatHoldT = COMBAT_BRAIN_TUNING.WEAPON_HOLD_SEC;
      m.readyT = 0;
    }
    const activeStep = m.chargeSeq ? m.chargeSeq[m.chargeStepIdx ?? 0] : undefined;
    const dmgRatio = activeStep ? activeStep.dmgRatio : 1;
    const isChargeFinisher = !m.chargeSeq || (m.chargeStepIdx ?? 0) >= m.chargeSeq.length - 1;
    m.chg = 0;
    const nearest = this.getNearestEnemyInto(m.x, m.z);
    if (!preserveTiming && nearest && nearest.dist <= reach + 2.4) {
      m.yaw = Math.atan2(nearest.enemy.x - m.x, nearest.enemy.z - m.z);
    }
    const wProf = getWeaponCombatProfile(d, this.host.st.skins);
    const catPerk = getWeaponCategoryPerk(getDiscipleWeaponCategory(d));
    const spec = wProf.specialAttack;
    const activeChoreo = activeStep ? activeStep.choreo : spec.choreo;

    const teamAtkMul = this.hasActiveTeamAtkBuff() ? 1.28 : 1;
    const atk =
      this.host.getCombatAtk(d) *
      (wProf.dmgMul || 1) *
      catPerk.basicDmgMul *
      teamAtkMul *
      Math.max(1.6, spec.mul || 1.75) *
      dmgRatio;
    const maxTargets = Math.max(3, (wProf.aoeTargets || 1) + 2 + catPerk.aoeExtraTargets);
    const candidates = this.collectNearestEnemies(m.x, m.z, reach, 1.35, 0.75, maxTargets);

    const mc = this.host.getManualControl();
    const isManual = mc.active && mc.vsIdx === m.vsIdx;
    const manualJumpY = isManual ? Math.max(0, mc.jumpY || 0) : 0;
    let aiJumpY = 0;
    if ((m.jumpT || 0) > 0) {
      const jU = Math.max(0, Math.min(1, 1 - (m.jumpT || 0) / (m.jumpDur || 0.96)));
      aiJumpY = evalQinggongJump(jU, m.jumpType === 'slam' ? 1.22 : 1.32).arc * (m.jumpH || 0.56);
    }
    const jumpY = Math.max(manualJumpY, aiJumpY);
    const airSwing = isManual && jumpY > 0.05 && candidates.length === 0;
    const fxTarget = candidates.length > 0 ? candidates[0] : nearest && nearest.dist <= reach + 2.8 ? nearest.enemy : null;
    const fxTx = fxTarget ? fxTarget.x : m.x + Math.sin(m.yaw) * Math.min(4.8, Math.max(1.35, reach));
    const fxTz = fxTarget ? fxTarget.z : m.z + Math.cos(m.yaw) * Math.min(4.8, Math.max(1.35, reach));

    if (visible && !this.host.isFar()) {
      const rig = this.syncRigForCombatFx(m, v, isManual);
      let fxSpec = spec;
      if (activeChoreo !== spec.choreo) {
        if (!this._chargeSpecScratch) {
          this._chargeSpecScratch = { ...spec, choreo: activeChoreo };
        } else {
          Object.assign(this._chargeSpecScratch, spec);
          this._chargeSpecScratch.choreo = activeChoreo;
        }
        fxSpec = this._chargeSpecScratch;
      }
      emitChargedWeaponFx(
        this.getCombatFxCtx(),
        d,
        rig,
        m.x,
        this.surfaceY + jumpY,
        m.z,
        fxTx,
        this.surfaceY,
        fxTz,
        m.yaw,
        fxSpec,
        true,
        airSwing
      );
      if (isChargeFinisher) {
        this.host.pop(m.x, m.z, `${spec.icon} ${spec.name}!`);
      }
    }

    const armorPen = isChargeFinisher ? Math.min(0.8, catPerk.armorPenPct + 0.25) : Math.min(0.6, catPerk.armorPenPct + 0.14);
    const critBonus = (isChargeFinisher ? 0.22 : 0.12) + (wProf.critBonus || 0) + catPerk.critBonus;
    for (let idx = 0; idx < candidates.length; idx++) {
      const target = candidates[idx];
      const aoeMul = idx === 0 ? 1 : Math.max(0.82, wProf.aoeRatio || 0.82);
      const bossMul = target.isBoss ? Math.max(1.1, wProf.bossMul || 1) : 1;
      this.damageEnemy(
        target,
        atk * randRange(0.95, 1.12) * aoeMul * bossMul,
        v,
        true,
        visible,
        critBonus,
        {
          guaranteeCrit: !!spec.guaranteeCrit && isChargeFinisher,
          armorPenPct: armorPen,
          critMulAdd: catPerk.critDmgAdd,
        }
      );
    }

    const mhp = this.host.maxHpOf(d);
    const sustainPct = Math.max(spec.selfHealPct || wProf.selfHealPct || 0, 0.04) * (isChargeFinisher ? 1 : 0.45);
    const healAmt = Math.max(1, Math.round(mhp * sustainPct * catPerk.healMul));
    d.hp = Math.min(mhp, d.hp + healAmt);
    if (d.cStats) d.cStats.heal += healAmt;

    if (isChargeFinisher) {
      if (spec.teamHealPct) {
        const vs = this.host.getVillagers();
        for (const mem of this.squad.values()) {
          const mv = vs[mem.vsIdx];
          if (!mv?.sx) continue;
          const tmhp = this.host.maxHpOf(mv.sx);
          const tHeal = Math.max(1, Math.round(tmhp * spec.teamHealPct * catPerk.healMul));
          mv.sx.hp = Math.min(tmhp, mv.sx.hp + tHeal);
          if (d.cStats) d.cStats.heal += tHeal;
        }
      }
      if (spec.shieldSec) {
        v.shieldT = Math.max(v.shieldT || 0, spec.shieldSec);
      }
      if (spec.teamAtkBuffSec) {
        const vs = this.host.getVillagers();
        for (const mem of this.squad.values()) {
          const mv = vs[mem.vsIdx];
          if (mv?.sx) mv.teamAtkBuffT = Math.max(mv.teamAtkBuffT || 0, spec.teamAtkBuffSec);
        }
      }
    }

    return candidates.length;
  }

  private pickAiAbyssSkillSlot(
    v: VillagerEntity,
    d: DiscipleData,
    selfMaxHp: number,
    skills: LineageSkillDef[],
    target: AbyssEnemyRuntime
  ): number {
    const cds = v.skCds;
    const sk0 = skills[1];
    const sk1 = skills[2];
    const sk2 = skills[3];
    const can0 = Boolean(sk0 && d.lv >= sk0.unlockLv && ((cds ? cds[0] : 0) || 0) <= 0.05);
    const can1 = Boolean(sk1 && d.lv >= sk1.unlockLv && ((cds ? cds[1] : 0) || 0) <= 0.05);
    const can2 = Boolean(sk2 && d.lv >= sk2.unlockLv && ((cds ? cds[2] : 0) || 0) <= 0.05);

    const selfHpPct = d.hp / Math.max(1, selfMaxHp);
    const vs = this.host.getVillagers();
    let minTeamHpPct = selfHpPct;
    for (const mem of this.squad.values()) {
      const mv = vs[mem.vsIdx];
      if (!mv?.sx) continue;
      const ratio = mv.sx.hp / Math.max(1, this.host.maxHpOf(mv.sx));
      if (ratio < minTeamHpPct) minTeamHpPct = ratio;
    }

    if (minTeamHpPct < 0.72 || selfHpPct < 0.65) {
      if (can2 && sk2) {
        if (
          (minTeamHpPct < 0.58 && ((sk2.teamHealPct || 0) > 0 || sk2.teamShield)) ||
          (selfHpPct < 0.45 && ((sk2.selfHealPct || 0) > 0 || (sk2.berserkImmuneSec || 0) > 0))
        ) {
          return 2;
        }
      }
      for (let pi = 0; pi < SKILL_PRIORITY_SLOTS.length; pi++) {
        const idx = SKILL_PRIORITY_SLOTS[pi];
        const isReady = idx === 1 ? can1 : can0;
        if (!isReady) continue;
        const sk = idx === 1 ? sk1 : sk0;
        if (!sk) continue;
        const healsAlly = minTeamHpPct < 0.78 && ((sk.teamHealPct || 0) > 0 || sk.teamRegen);
        const healsSelf =
          selfHpPct < 0.68 &&
          ((sk.selfHealPct || 0) > 0 ||
            ((sk.shieldSec || 0) > 0 && (v.shieldT || 0) <= 0) ||
            (sk.dodgeBonusPct || 0) > 0);
        if (healsAlly || healsSelf) return idx;
      }
    }

    if (!this.hasActiveTeamAtkBuff()) {
      for (let pi = 0; pi < SKILL_PRIORITY_SLOTS.length; pi++) {
        const idx = SKILL_PRIORITY_SLOTS[pi];
        const isReady = idx === 1 ? can1 : can0;
        if (!isReady) continue;
        const sk = idx === 1 ? sk1 : sk0;
        if (sk && ((sk.teamAtkBuffSec || 0) > 0 || (sk.teamHaste && (sk.hastePct || 0) > 0))) {
          return idx;
        }
      }
    }

    if (can2 && sk2) {
      const isMajorTeamHeal = (sk2.teamHealPct || 0) >= 0.2;
      if (!isMajorTeamHeal || minTeamHpPct < 0.86 || target.isBoss) {
        return 2;
      }
    }

    for (let pi = 0; pi < SKILL_PRIORITY_SLOTS.length; pi++) {
      const idx = SKILL_PRIORITY_SLOTS[pi];
      if (idx === 1 ? can1 : can0) return idx;
    }
    return -1;
  }

  private castDiscipleSkill(
    m: AbyssSquadMember,
    v: VillagerEntity,
    d: DiscipleData,
    slotIdx: number,
    visible: boolean,
    preserveTiming = false
  ): number {
    const sk = getLineageSkills(d.ln)[slotIdx + 1];
    if (!sk) return 0;
    const atkSpd = getDiscipleAttackSpeed(d);
    if (!v.skCds) v.skCds = [0, 0, 0];
    if ((v.skCds[slotIdx] || 0) <= 0.05) {
      v.skCds[slotIdx] = computeSkillCooldown(sk, atkSpd.skillCdScale);
    }
    if (!preserveTiming && (m.swt || 0) <= 0) {
      const moveId = sk.moveId ?? 2;
      const M = MV[moveId] || MV[2];
      const aiSwD = Math.max(0.32, M.d * atkSpd.animScale * getSkillDurationMul(d.ln, sk));
      m.swingT = 0.85;
      m.cd = aiSwD;
      m.swD = aiSwD;
      m.swt = aiSwD;
      m.combo = moveId;
      m.pendingSkillIdx = slotIdx;
      m.pendingSkillSlot = sk.slot;
      m.pendingCharge = false;
      m.sectCombatHoldT = COMBAT_BRAIN_TUNING.WEAPON_HOLD_SEC;
      m.readyT = 0;
    }

    const wProf = getWeaponCombatProfile(d, this.host.st.skins);
    const catPerk = getWeaponCategoryPerk(getDiscipleWeaponCategory(d));
    const vs = this.host.getVillagers();
    const col = LN[d.ln]?.c ?? 0x38bdf8;
    const teamAtkMul = this.hasActiveTeamAtkBuff() ? 1.28 : 1;
    const mhp = this.host.maxHpOf(d);
    const missingSelf = Math.max(0, Math.min(1, 1 - d.hp / Math.max(1, mhp)));
    const berserkScale =
      (d.ln === 6 ? 1 + 0.4 * missingSelf : 1) *
      (sk.berserkScalePct ? 1 + sk.berserkScalePct * missingSelf : 1);
    const power = this.host.getSkillPower(d) * Math.max(1.2, sk.mul || 1.6) * teamAtkMul * berserkScale;
    const aoeR = slotIdx === 2 ? 4.4 : 2.9;

    const mc = this.host.getManualControl();
    const isManual = mc.active && mc.vsIdx === m.vsIdx;
    const nearest = this.getNearestEnemyInto(m.x, m.z);
    if (!isManual && nearest && nearest.dist <= 6.5) {
      m.yaw = Math.atan2(nearest.enemy.x - m.x, nearest.enemy.z - m.z);
    }
    const aimEnemy =
      nearest && nearest.dist <= (isManual ? 4.6 : 5.5) ? nearest.enemy : null;
    const cx = aimEnemy ? aimEnemy.x : m.x + Math.sin(m.yaw) * 1.65;
    const cz = aimEnemy ? aimEnemy.z : m.z + Math.cos(m.yaw) * 1.65;

    if (visible) {
      if (!this.host.isFar()) {
        const manualJumpY = isManual ? Math.max(0, mc.jumpY || 0) : 0;
        let aiJumpY = 0;
        if ((m.jumpT || 0) > 0) {
          const jU = Math.max(0, Math.min(1, 1 - (m.jumpT || 0) / (m.jumpDur || 0.96)));
          aiJumpY = evalQinggongJump(jU, m.jumpType === 'slam' ? 1.22 : 1.32).arc * (m.jumpH || 0.56);
        }
        const jumpY = Math.max(manualJumpY, aiJumpY);
        const rig = this.syncRigForCombatFx(m, v, isManual);
        emitCombatFx(
          this.getCombatFxCtx(),
          d,
          rig,
          m.x,
          this.surfaceY + jumpY,
          m.z,
          cx,
          this.surfaceY,
          cz,
          m.yaw,
          sk.moveId ?? 2,
          col,
          sk,
          true,
          false
        );
      } else {
        this.host.fx.wave(cx, cz, col, aoeR, this.surfaceY + 0.14);
        this.host.sfx('lvl', cx, cz, { vol: slotIdx === 2 ? 0.45 : 0.28, pitch: 1.0 + slotIdx * 0.12 });
      }
      if (slotIdx === 2) {
        this.host.onShake(0.24);
      }
    }

    // Utility: Self Heal, Team Heal, Shield, ATK Buff, Regen, Haste, Dodge, Reflect, Immune, CD Refund, Transform
    const activeVs = this._activeVScratch;
    activeVs.length = 0;
    for (const mem of this.squad.values()) {
      const mv = vs[mem.vsIdx];
      if (mv?.sx) activeVs.push(mv);
    }
    if (sk.selfHealPct) {
      const healAmt = Math.max(1, Math.round(mhp * sk.selfHealPct * catPerk.healMul));
      const actualHeal = Math.min(Math.max(0, mhp - d.hp), healAmt);
      d.hp = Math.min(mhp, d.hp + healAmt);
      if (d.cStats && actualHeal > 0) d.cStats.heal += actualHeal;
      if (visible && !this.host.isFar()) this.host.pop(m.x, m.z, `💚+${healAmt}`);
    }
    if (sk.teamHealPct) {
      let totalHealed = 0;
      for (let ai = 0; ai < activeVs.length; ai++) {
        const mv = activeVs[ai];
        if (!mv.sx) continue;
        const mmhp = this.host.maxHpOf(mv.sx);
        const gain = mmhp * sk.teamHealPct * catPerk.healMul;
        const actual = Math.min(Math.max(0, mmhp - mv.sx.hp), gain);
        mv.sx.hp = Math.min(mmhp, mv.sx.hp + gain);
        totalHealed += actual;
      }
      if (d.cStats && totalHealed > 0) d.cStats.heal += Math.round(totalHealed);
      if (visible && !this.host.isFar()) {
        this.host.pop(m.x, m.z, `💚 ฮีลทีม +${Math.round(sk.teamHealPct * catPerk.healMul * 100)}%`);
      }
    }
    if (sk.shieldSec) {
      if (sk.teamShield) {
        for (let ai = 0; ai < activeVs.length; ai++) {
          activeVs[ai].shieldT = Math.max(activeVs[ai].shieldT || 0, sk.shieldSec);
        }
        v.shieldT = Math.max(v.shieldT || 0, sk.shieldSec);
        if (visible && !this.host.isFar()) this.host.pop(m.x, m.z, '🛡️ เกราะปราณทั้งทีม!');
      } else {
        v.shieldT = Math.max(v.shieldT || 0, sk.shieldSec);
        if (visible && !this.host.isFar()) this.host.pop(m.x, m.z, '🛡️ เกราะกายา');
      }
    }
    if (sk.teamAtkBuffSec) {
      for (let ai = 0; ai < activeVs.length; ai++) {
        activeVs[ai].teamAtkBuffT = Math.max(activeVs[ai].teamAtkBuffT || 0, sk.teamAtkBuffSec);
      }
      v.teamAtkBuffT = Math.max(v.teamAtkBuffT || 0, sk.teamAtkBuffSec);
      if (visible && !this.host.isFar()) this.host.pop(m.x, m.z, '🔥 บัฟทีม +28%');
    }
    if (sk.regenPct && sk.regenSec) {
      if (sk.teamRegen) {
        for (let ai = 0; ai < activeVs.length; ai++) {
          const rv = activeVs[ai];
          if (!rv.sx) continue;
          rv.regenT = Math.max(rv.regenT || 0, sk.regenSec);
          rv.regenPerSec = Math.max(rv.regenPerSec || 0, this.host.maxHpOf(rv.sx) * sk.regenPct * catPerk.healMul);
        }
      } else if (v.sx) {
        v.regenT = Math.max(v.regenT || 0, sk.regenSec);
        v.regenPerSec = Math.max(v.regenPerSec || 0, this.host.maxHpOf(v.sx) * sk.regenPct * catPerk.healMul);
      }
      if (visible && !this.host.isFar()) {
        this.host.pop(m.x, m.z, sk.teamRegen ? '🌿 ฟื้นฟูทีมต่อเนื่อง!' : '🌿 ฟื้นฟูต่อเนื่อง!');
      }
    }
    if (sk.hastePct && sk.hasteSec) {
      if (sk.teamHaste) {
        for (let ai = 0; ai < activeVs.length; ai++) {
          const hv = activeVs[ai];
          if (!hv.sx) continue;
          hv.hasteT = Math.max(hv.hasteT || 0, sk.hasteSec);
          hv.hastePct = Math.max(hv.hastePct || 0, sk.hastePct);
        }
      } else if (v.sx) {
        v.hasteT = Math.max(v.hasteT || 0, sk.hasteSec);
        v.hastePct = Math.max(v.hastePct || 0, sk.hastePct);
      }
      if (visible && !this.host.isFar()) {
        this.host.pop(m.x, m.z, sk.teamHaste ? `⚡ เร่งทีม +${Math.round(sk.hastePct * 100)}%` : `⚡ เร่งตี +${Math.round(sk.hastePct * 100)}%`);
      }
    }
    if (sk.dodgeBonusPct && sk.dodgeBonusSec) {
      v.dodgeBuffT = Math.max(v.dodgeBuffT || 0, sk.dodgeBonusSec);
      v.dodgeBuffPct = Math.max(v.dodgeBuffPct || 0, sk.dodgeBonusPct);
      if (visible && !this.host.isFar()) this.host.pop(m.x, m.z, `💨 เร้นเงาหลบ +${Math.round(sk.dodgeBonusPct * 100)}%`);
    }
    if (sk.stealthSec) {
      v.stealthT = Math.max(v.stealthT || 0, sk.stealthSec);
      if (visible && !this.host.isFar()) {
        this.host.fx.burst(m.x, this.surfaceY + 0.45, m.z, 0x4c1d95, 8, 1.25, 0.085);
        this.host.pop(m.x, m.z, `👻 เร้นเงาหายตัว ${sk.stealthSec.toFixed(1)} วิ`);
      }
    }
    if (sk.reflectPct && sk.reflectSec) {
      v.reflectT = Math.max(v.reflectT || 0, sk.reflectSec);
      v.reflectPct = Math.max(v.reflectPct || 0, sk.reflectPct);
      if (visible && !this.host.isFar()) this.host.pop(m.x, m.z, `🪞 สะท้อน ${Math.round(sk.reflectPct * 100)}%`);
    }
    if (sk.berserkImmuneSec) {
      v.berserkImmuneT = Math.max(v.berserkImmuneT || 0, sk.berserkImmuneSec);
      if (visible && !this.host.isFar()) {
        this.host.fx.wave(m.x, m.z, 0xff4d1c, 1.35, this.surfaceY + 0.1);
        this.host.fx.burst(m.x, this.surfaceY + 0.5, m.z, 0xff6b35, 10, 1.7, 0.08);
        this.host.pop(m.x, m.z, '🔥 อมตะคลั่ง!');
      }
    }
    if (sk.cdRefundAllPct) {
      for (let ai = 0; ai < activeVs.length; ai++) {
        const mv = activeVs[ai];
        if (!mv.skCds) continue;
        for (let si = 0; si < 3; si++) {
          if (mv.skCds[si] > 0) mv.skCds[si] = Math.max(0, mv.skCds[si] * (1 - sk.cdRefundAllPct));
        }
      }
      if (visible && !this.host.isFar()) {
        this.host.pop(m.x, m.z, `⏳ เร่ง CD ทีม -${Math.round(sk.cdRefundAllPct * 100)}%`);
      }
    }
    if (sk.transformSec) {
      v.hulkFormT = Math.max(v.hulkFormT || 0, sk.transformSec);
      v.hulkScale = sk.transformScale || 1.52;
      if (visible && !this.host.isFar()) {
        this.host.pop(m.x, m.z, '💚 แปลงร่างยักษ์มรกต!');
        this.host.fx.statusProcFx('hulkTransform', m.x, this.surfaceY + 0.5, m.z, 1.15);
        this.host.sfx('proc_hulk', m.x, m.z, { vol: 0.85 });
      }
    }
    if (sk.turretOverdriveSec) {
      v.turretOverdriveT = Math.max(v.turretOverdriveT || 0, sk.turretOverdriveSec);
      if (visible && !this.host.isFar()) {
        this.host.pop(m.x, m.z, '⚙️ ป้อมกลโอเวอร์ไดรฟ์!');
      }
    }

    const extraCrit = (sk.critBonus || 0) + (wProf.critBonus || 0) * 0.5 + catPerk.critBonus;
    const targets = this._skillTargetsScratch;
    targets.length = 0;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.hp > 0 && Math.hypot(e.x - cx, e.z - cz) <= aoeR + (e.isBoss ? 0.9 : 0.2)) {
        targets.push(e);
      }
    }
    if (sk.blinkBehind && targets.length > 0) {
      const blinkTarget = targets[0];
      const fromX = m.x;
      const fromZ = m.z;
      const bp = computeBlinkBehindPos(fromX, fromZ, blinkTarget.x, blinkTarget.z, blinkTarget.isBoss ? 1.55 : 1.05);
      this.clampToIslandInto(bp.x, bp.z, 0.45, this._clampOut);
      m.x = this._clampOut.x;
      m.z = this._clampOut.z;
      m.yaw = Math.atan2(blinkTarget.x - m.x, blinkTarget.z - m.z);
      v.m.position.set(m.x, this.surfaceY, m.z);
      v.m.rotation.y = m.yaw;
      if (v.av2) {
        v.av2.grp.position.set(m.x, this.surfaceY, m.z);
        v.av2.grp.rotation.y = m.yaw;
      }
      if (visible && !this.host.isFar()) {
        this.host.fx.wave(fromX, fromZ, 0x7c3aed, 0.9, this.surfaceY + 0.08);
        this.host.fx.burst(fromX, this.surfaceY + 0.45, fromZ, 0x3b0764, 7, 1.35, 0.08);
        this.host.fx.wave(m.x, m.z, 0xc084fc, 0.95, this.surfaceY + 0.08);
        this.host.fx.burst(m.x, this.surfaceY + 0.45, m.z, 0xa855f7, 7, 1.35, 0.075);
        this.host.sfx('warp', m.x, m.z, { vol: 0.48, pitch: 1.38 });
        this.host.pop(m.x, m.z, '🌑 วาปเงา!');
      }
    }
    if (sk.dashThrough && targets.length > 0) {
      const dashTgt = targets[0];
      const fromX = m.x;
      const fromZ = m.z;
      const dp = computeDashThroughPos(fromX, fromZ, dashTgt.x, dashTgt.z, dashTgt.isBoss ? 2.1 : 1.65);
      this.clampToIslandInto(dp.x, dp.z, 0.45, this._clampOut);
      m.x = this._clampOut.x;
      m.z = this._clampOut.z;
      m.yaw = Math.atan2(dashTgt.x - m.x, dashTgt.z - m.z);
      v.m.position.set(m.x, this.surfaceY, m.z);
      v.m.rotation.y = m.yaw;
      if (v.av2) {
        v.av2.grp.position.set(m.x, this.surfaceY, m.z);
        v.av2.grp.rotation.y = m.yaw;
      }
      const lineDmg = this.host.getSkillPower(d) * 0.65 * teamAtkMul;
      for (const eLine of this.enemies) {
        if (eLine.hp <= 0) continue;
        if (pointToSegmentDistSq(eLine.x, eLine.z, fromX, fromZ, m.x, m.z) <= (eLine.isBoss ? 1.55 : 1.0) ** 2) {
          this.damageEnemy(eLine, lineDmg, v, true, visible, 0.25);
        }
      }
      if (visible && !this.host.isFar()) {
        this.host.fx.lightningDashStreak(fromX, fromZ, m.x, m.z, this.surfaceY, 0x38bdf8);
        this.host.sfx('warp', m.x, m.z, { vol: 0.46, pitch: 1.58 });
        this.host.pop(m.x, m.z, '⚡ พุ่งทวนทะลวง!');
      }
    }
    if (sk.zoneKind && sk.zoneSec) {
      const zAnchor = sk.zoneKind === 'seal_bell' || sk.zoneKind === 'herb_mist' ? m : targets[0] || m;
      const zr = sk.zoneRadius || (sk.zoneKind === 'seal_bell' || sk.zoneKind === 'herb_mist' ? 2.5 : 2.0);
      const zId = `abyss:${sk.zoneKind}:${m.vsIdx}`;
      upsertGroundZone(this.activeZones, {
        id: zId,
        kind: sk.zoneKind,
        islandKey: 'abyss',
        ownerVsIdx: m.vsIdx,
        x: zAnchor.x,
        y: this.surfaceY,
        z: zAnchor.z,
        radius: zr,
        rem: sk.zoneSec,
        tickCd: 0.4,
        power: this.host.getSkillPower(d) * 0.42 * teamAtkMul,
      });
      if (visible && !this.host.isFar()) {
        this.host.fx.spawnGroundZone(zId, sk.zoneKind, zAnchor.x, this.surfaceY, zAnchor.z, zr, sk.zoneSec);
        this.host.pop(
          zAnchor.x,
          zAnchor.z,
          sk.zoneKind === 'fire_pool'
            ? '🔥 บ่อเพลิง!'
            : sk.zoneKind === 'storm_field'
            ? '⚡ วงพายุสายฟ้า!'
            : sk.zoneKind === 'herb_mist'
            ? '🌸 หมอกโอสถหยก!'
            : '🔔 โดมระฆังทอง!'
        );
      }
    }
    if (sk.summonKind && sk.summonSec) {
      const sx =
        sk.summonKind === 'swords'
          ? m.x
          : m.x + (sk.summonKind === 'turret' ? 0.9 : -0.8);
      const sz = sk.summonKind === 'swords' ? m.z : m.z + 0.55;
      const cId = `abyss-c:${sk.summonKind}:${m.vsIdx}`;
      upsertCompanion(this.activeCompanions, {
        id: cId,
        kind: sk.summonKind,
        islandKey: 'abyss',
        ownerVsIdx: m.vsIdx,
        x: sx,
        y: this.surfaceY,
        z: sz,
        rem: sk.summonSec,
        fireCd: 0.5,
        power: this.host.getSkillPower(d) * 0.48 * teamAtkMul,
      });
      if (visible && !this.host.isFar()) {
        this.host.fx.spawnCompanionUnit(cId, sk.summonKind, sx, this.surfaceY, sz, sk.summonSec);
        this.host.pop(
          sx,
          sz,
          sk.summonKind === 'turret'
            ? '⚙️ ป้อมกล!'
            : sk.summonKind === 'swords'
            ? '🗡️ กระบี่บิน!'
            : '🤖 โดรนซ่อม!'
        );
      }
    }
    if (sk.tauntPull) {
      for (const eP of this.enemies) {
        if (eP.hp <= 0 || eP.isBoss) continue;
        const dx = m.x - eP.x;
        const dz = m.z - eP.z;
        const dd = Math.hypot(dx, dz);
        if (dd > 1.3 && dd <= 5.2) {
          const pull = Math.min(dd - 1.05, 1.65);
          this.clampToIslandInto(eP.x + (dx / dd) * pull, eP.z + (dz / dd) * pull, 0.5, this._clampOut);
          eP.x = this._clampOut.x;
          eP.z = this._clampOut.z;
        }
      }
      if (visible && !this.host.isFar()) {
        this.host.fx.wave(m.x, m.z, 0xfbbf24, 2.75, this.surfaceY + 0.12);
        this.host.fx.burst(m.x, this.surfaceY + 0.55, m.z, 0xfde047, 8, 1.65, 0.075);
        this.host.pop(m.x, m.z, '🛡️ ดึงดูดยั่วยุ!');
      }
    }
    if (sk.backstepBarrage && targets.length > 0) {
      const bt = targets[0];
      const fromX = m.x;
      const fromZ = m.z;
      const bp = computeBackstepPos(fromX, fromZ, bt.x, bt.z, 1.45);
      this.clampToIslandInto(bp.x, bp.z, 0.45, this._clampOut);
      m.x = this._clampOut.x;
      m.z = this._clampOut.z;
      m.yaw = Math.atan2(bt.x - m.x, bt.z - m.z);
      v.m.position.set(m.x, this.surfaceY, m.z);
      v.m.rotation.y = m.yaw;
      if (v.av2) {
        v.av2.grp.position.set(m.x, this.surfaceY, m.z);
        v.av2.grp.rotation.y = m.yaw;
      }
      if (visible && !this.host.isFar()) {
        this.host.fx.burst(fromX, this.surfaceY + 0.35, fromZ, 0xf59e0b, 6, 1.5, 0.07);
        this.host.fx.wave(fromX, fromZ, 0xfb923c, 0.85, this.surfaceY + 0.08);
        this.host.pop(m.x, m.z, '🔫 ถอยฉากยิงรัว!');
      }
    }
    if (sk.counterShockwave) {
      for (const eK of this.enemies) {
        if (eK.hp <= 0 || eK.isBoss) continue;
        const dx = eK.x - m.x;
        const dz = eK.z - m.z;
        const dd = Math.hypot(dx, dz);
        if (dd > 0.05 && dd <= 2.8) {
          const push = 0.78 * (1 - dd / 3.2);
          this.clampToIslandInto(eK.x + (dx / dd) * push, eK.z + (dz / dd) * push, 0.5, this._clampOut);
          eK.x = this._clampOut.x;
          eK.z = this._clampOut.z;
        }
      }
      if (visible && !this.host.isFar()) {
        this.host.fx.wave(m.x, m.z, 0xfbbf24, 1.65, this.surfaceY + 0.1);
        this.host.fx.burst(m.x, this.surfaceY + 0.45, m.z, 0xfde68a, 7, 1.9, 0.07);
        this.host.pop(m.x, m.z, '💥 คลื่นหมัดกระแทก!');
      }
    }
    const soloBoost = sk.soloBossBoostPct && targets.length === 1 && targets[0].isBoss ? 1 + sk.soloBossBoostPct : 1;
    const armorPenPct = Math.min(0.8, catPerk.armorPenPct + (sk.armorPenPct || 0));
    const dotBasePower = this.host.getSkillPower(d) * teamAtkMul * berserkScale;

    let totalDealt = 0;
    let anyCrit = false;
    for (let ti = 0; ti < targets.length; ti++) {
      const t = targets[ti];
      const bossMul = t.isBoss ? (sk.bossMul || 1) * (wProf.bossMul ? 1 + (wProf.bossMul - 1) * 0.5 : 1) : 1;
      const res = this.damageEnemy(
        t,
        power * randRange(0.95, 1.12) * bossMul * soloBoost,
        v,
        true,
        visible,
        extraCrit,
        {
          guaranteeCrit: !!sk.guaranteeCrit,
          armorPenPct,
          critMulAdd: catPerk.critDmgAdd,
          sk,
          dotBasePower,
          popDebuffs: ti === 0,
        }
      );
      totalDealt += res.dealt;
      if (res.isCrit) anyCrit = true;
    }

    if (sk.lifestealPct && totalDealt > 0) {
      const lsHeal = Math.max(1, Math.round(totalDealt * sk.lifestealPct * catPerk.healMul));
      d.hp = Math.min(mhp, d.hp + lsHeal);
      if (d.cStats) d.cStats.heal += lsHeal;
    }
    if (sk.cdRefundOnCritPct && anyCrit && v.skCds && v.skCds[slotIdx] > 0) {
      v.skCds[slotIdx] = Math.max(0, v.skCds[slotIdx] * (1 - sk.cdRefundOnCritPct));
      if (visible && !this.host.isFar()) this.host.pop(m.x, m.z, '⚡ ลดคูลดาวน์คริ!');
    }

    // Brief sustain fallback on pure DPS ults that don't have built-in healing/shield/transform
    const hasUtilityDefense = Boolean(
      sk.selfHealPct || sk.teamHealPct || sk.regenPct || sk.lifestealPct || sk.shieldSec || sk.berserkImmuneSec || sk.transformSec
    );
    if (slotIdx === 2 && !hasUtilityDefense) {
      const healAmt = Math.round(mhp * 0.1);
      d.hp = Math.min(mhp, d.hp + healAmt);
      if (d.cStats) d.cStats.heal += healAmt;
    }
    return targets.length;
  }

  private stepEnemy(
    en: AbyssEnemyRuntime,
    dt: number,
    _time: number,
    visible: boolean,
    vs: VillagerEntity[]
  ): void {
    if (en.hp <= 0) return;
    if (en.atkCd > 0) en.atkCd = Math.max(0, en.atkCd - dt);
    if (en.specialCd > 0) en.specialCd = Math.max(0, en.specialCd - dt);
    if (en.shieldT > 0) en.shieldT = Math.max(0, en.shieldT - dt);
    if (en.swingT > 0) en.swingT = Math.max(0, en.swingT - dt * 3.0);
    if (en.hurtT > 0) en.hurtT = Math.max(0, en.hurtT - dt);
    if ((en.armorBreakT || 0) > 0) en.armorBreakT = Math.max(0, (en.armorBreakT || 0) - dt);
    if ((en.vulnT || 0) > 0) en.vulnT = Math.max(0, (en.vulnT || 0) - dt);
    if ((en.weakenT || 0) > 0) en.weakenT = Math.max(0, (en.weakenT || 0) - dt);
    if ((en.markT || 0) > 0) en.markT = Math.max(0, (en.markT || 0) - dt);

    // Tick DoTs (burn / bleed / poison) every 0.5s cleanly
    const hasDot = (en.burnT || 0) > 0 || (en.bleedT || 0) > 0 || (en.poisonT || 0) > 0;
    if (hasDot) {
      en.dotTickAcc = (en.dotTickAcc || 0) + dt;
      if ((en.burnT || 0) > 0) en.burnT = Math.max(0, (en.burnT || 0) - dt);
      if ((en.bleedT || 0) > 0) en.bleedT = Math.max(0, (en.bleedT || 0) - dt);
      if ((en.poisonT || 0) > 0) en.poisonT = Math.max(0, (en.poisonT || 0) - dt);
      if (en.dotTickAcc >= 0.5) {
        en.dotTickAcc -= 0.5;
        const ownerV = en.dotOwnerVsIdx != null && en.dotOwnerVsIdx >= 0 ? vs[en.dotOwnerVsIdx] : null;
        let dotDmg = 0;
        let dotIcon = '🔥';
        let dotKind: 'burn' | 'bleed' | 'poison' = 'burn';
        if ((en.burnT || 0) > 0 && (en.burnDps || 0) > 0) {
          dotDmg += en.burnDps! * 0.5;
          dotIcon = '🔥';
          dotKind = 'burn';
        }
        if ((en.bleedT || 0) > 0 && (en.bleedDps || 0) > 0) {
          dotDmg += en.bleedDps! * 0.5;
          if (!((en.burnT || 0) > 0)) {
            dotIcon = '🩸';
            dotKind = 'bleed';
          }
        }
        if ((en.poisonT || 0) > 0 && (en.poisonDps || 0) > 0) {
          dotDmg += en.poisonDps! * 0.5;
          if (!((en.burnT || 0) > 0) && !((en.bleedT || 0) > 0)) {
            dotIcon = '☠️';
            dotKind = 'poison';
          }
        }
        if (dotDmg >= 1) {
          const applied = Math.max(1, Math.round(dotDmg));
          en.hp = Math.max(0, en.hp - applied);
          if (ownerV?.sx) {
            const cs = (ownerV.sx.cStats ||= { dmg: 0, taken: 0, heal: 0, combatSec: 0 });
            cs.dmg += applied;
          }
          if (visible && !this.host.isFar()) {
            this.host.fx.statusProcFx(dotKind, en.x, this.surfaceY + (en.isBoss ? 0.95 : 0.5), en.z, en.isBoss ? 1.0 : 0.78);
            this.host.dmg(en.x, this.surfaceY + (en.isBoss ? 2.1 : 1.1), en.z, `${dotIcon}${applied.toLocaleString('en')}`, 'skill');
          }
          if (en.hp <= 0) {
            this.onEnemyKilled(en, ownerV ?? null, visible);
            return;
          }
        }
      }
    }

    if ((en.stunT || 0) > 0) {
      en.stunT = Math.max(0, (en.stunT || 0) - dt);
      en.windupT = 0;
      en.windupKind = undefined;
      en.vx = 0;
      en.vz = 0;
      return;
    }

    const def = ABYSS_MONSTERS[en.kind];
    const weakenMul = (en.weakenT || 0) > 0 ? Math.max(0.45, 1 - (en.weakenPct || 0)) : 1;

    // Resolve active telegraphed attack windup (readable strike window for manual dodge/guard & AI auto-guard)
    if ((en.windupT || 0) > 0) {
      en.windupT = Math.max(0, (en.windupT || 0) - dt);
      const dec = Math.exp(-14 * dt);
      en.vx *= dec;
      en.vz *= dec;
      if (Math.hypot(en.vx, en.vz) < 0.02) {
        en.vx = 0;
        en.vz = 0;
      }
      const wDur = Math.max(0.12, en.windupDur || 0.34);
      const wProg = 1 - en.windupT / wDur;
      en.swingT = 0.1 + 0.42 * wProg;
      const lockedMem =
        en.windupTargetVsIdx != null ? this.squad.get(en.windupTargetVsIdx) ?? null : null;
      if (lockedMem) {
        en.yaw += clampAngleDiff(en.yaw, Math.atan2(lockedMem.x - en.x, lockedMem.z - en.z)) * Math.min(1, dt * 8);
      }
      if (en.windupT <= 0) {
        const wKind = en.windupKind || 'basic';
        en.windupKind = undefined;
        en.swingT = 0.96;
        if (wKind === 'sovereign_slam') {
          if (visible) {
            this.host.fx.wave(en.x, en.z, 0xf43f5e, 5.2, this.surfaceY + 0.15);
            this.host.onShake(0.28);
          }
          for (const m of this.squad.values()) {
            if (Math.hypot(m.x - en.x, m.z - en.z) <= 5.2) {
              this.damageDisciple(m, vs[m.vsIdx], en.atk * 1.15 * weakenMul, visible, en);
            }
          }
        } else if (lockedMem) {
          const hitDist = Math.hypot(lockedMem.x - en.x, lockedMem.z - en.z);
          if (visible && !this.host.isFar()) {
            if (en.kind === 'lantern_wraith') {
              this.host.fx.bolt(
                en.x,
                this.surfaceY + 1.1,
                en.z,
                lockedMem.x,
                this.surfaceY + 0.45,
                lockedMem.z,
                en.accentHex,
                0.075,
                16,
                true,
                { kind: 'orb' }
              );
            } else {
              this.host.fx.arc(
                en.x + Math.sin(en.yaw) * 0.65,
                this.surfaceY + (en.isBoss ? 1.15 : 0.58),
                en.z + Math.cos(en.yaw) * 0.65,
                en.yaw,
                en.accentHex,
                en.isBoss,
                Math.min(2.2, def.atkRange * 0.72)
              );
            }
          }
          const maxHitDist = en.kind === 'lantern_wraith' ? def.atkRange + 2.4 : def.atkRange + 1.15;
          if (hitDist <= maxHitDist) {
            const isWyvernCrit = en.kind === 'ember_wyvern' && Math.random() < 0.25;
            this.damageDisciple(
              lockedMem,
              vs[lockedMem.vsIdx],
              en.atk * (isWyvernCrit ? 1.4 : 1.0) * weakenMul,
              visible,
              en
            );
          }
        }
      }
      return;
    }

    // Find closest living squad member (prefer non-stealthed allies while Shadow disciples vanish)
    let hasVisibleAlly = false;
    for (const m of this.squad.values()) {
      if ((vs[m.vsIdx]?.stealthT || 0) <= 0) {
        hasVisibleAlly = true;
        break;
      }
    }
    let target: AbyssSquadMember | null = null;
    let targetScore = Infinity;
    let targetD = Infinity;
    for (const m of this.squad.values()) {
      if (hasVisibleAlly && (vs[m.vsIdx]?.stealthT || 0) > 0) continue;
      const d = Math.hypot(m.x - en.x, m.z - en.z);
      const sc = d + (en.targetVsIdx === m.vsIdx ? -2.2 : 0);
      if (sc < targetScore) {
        targetScore = sc;
        targetD = d;
        target = m;
      }
    }
    en.targetVsIdx = target ? target.vsIdx : null;

    const aggroR = en.isBoss ? 22 : 9.5;
    if (target && targetD <= aggroR) {
      // Unique monster special abilities
      if (en.specialCd <= 0) {
        if (en.kind === 'runic_sentinel') {
          en.shieldT = 4.2;
          en.specialCd = 11;
          if (visible) this.host.fx.wave(en.x, en.z, 0x38bdf8, 1.5, this.surfaceY + 0.1);
        } else if (en.kind === 'lantern_wraith') {
          en.specialCd = 9.5;
          for (const ally of this.enemies) {
            if (ally.hp > 0 && ally.hp < ally.maxHp && Math.hypot(ally.x - en.x, ally.z - en.z) <= 5.2) {
              ally.hp = Math.min(ally.maxHp, ally.hp + ally.maxHp * 0.12);
            }
          }
          if (visible) this.host.fx.wave(en.x, en.z, 0x2dd4bf, 3.8, this.surfaceY + 0.1);
        } else if (en.kind === 'eclipse_sovereign' && targetD <= 6.2) {
          en.specialCd = 8.8;
          en.shieldT = 3.2;
          en.windupDur = 0.56;
          en.windupT = 0.56;
          en.windupKind = 'sovereign_slam';
          en.windupTargetVsIdx = target.vsIdx;
          en.swingT = 0.12;
          if (visible && !this.host.isFar()) {
            this.host.fx.wave(en.x, en.z, 0xf43f5e, 3.6, this.surfaceY + 0.08);
            this.host.sfx('charge_ready', en.x, en.z, { vol: 0.62, pitch: 0.72 });
          }
          return;
        }
      }

      if (targetD > def.atkRange) {
        const steered = this.steerPath(en.x, en.z, target.x, target.z, en.isBoss ? 1.15 : 0.7, en, dt, false, -1, en.id);
        const gap = Math.max(0, targetD - def.atkRange * 0.85);
        const approachRamp = Math.min(1, Math.max(0.35, gap / 0.8));
        const tgtSpd = def.moveSpeed * approachRamp;
        const kv = 1 - Math.exp(-8.5 * dt);
        en.vx += (steered.ux * tgtSpd - en.vx) * kv;
        en.vz += (steered.uz * tgtSpd - en.vz) * kv;
        this.clampToIslandInto(en.x + en.vx * dt, en.z + en.vz * dt, en.isBoss ? 1.15 : 0.7, this._clampOut);
        en.x = this._clampOut.x;
        en.z = this._clampOut.z;
        en.yaw += clampAngleDiff(en.yaw, Math.atan2(steered.ux, steered.uz)) * Math.min(1, dt * 8);
      } else {
        const dec = Math.exp(-12 * dt);
        en.vx *= dec;
        en.vz *= dec;
        if (Math.hypot(en.vx, en.vz) < 0.02) {
          en.vx = 0;
          en.vz = 0;
        }
        en.yaw += clampAngleDiff(en.yaw, Math.atan2(target.x - en.x, target.z - en.z)) * Math.min(1, dt * 10);
        if (en.atkCd <= 0) {
          const wDur = en.isBoss ? 0.42 : 0.32;
          en.windupDur = wDur;
          en.windupT = wDur;
          en.windupKind = 'basic';
          en.windupTargetVsIdx = target.vsIdx;
          en.atkCd = def.atkCd + wDur;
          en.swingT = 0.1;
        }
      }
      return;
    }

    // Idle patrol around home spot (steering cleanly around obstacles)
    en.wanderT -= dt;
    if (en.wanderT <= 0) {
      en.wanderAng = Math.random() * Math.PI * 2;
      en.wanderT = 2.6 + Math.random() * 2.8;
    }
    const patrolGoalX = en.homeX + Math.cos(en.wanderAng) * 2.6;
    const patrolGoalZ = en.homeZ + Math.sin(en.wanderAng) * 2.6;
    this.clampToIslandInto(patrolGoalX, patrolGoalZ, en.isBoss ? 1.15 : 0.85, this._clampGoalOut);
    const steered = this.steerPath(
      en.x,
      en.z,
      this._clampGoalOut.x,
      this._clampGoalOut.z,
      en.isBoss ? 1.15 : 0.72,
      en,
      dt,
      false,
      -1,
      en.id
    );
    const patrolSpd = def.moveSpeed * 0.4;
    const kv = 1 - Math.exp(-7 * dt);
    en.vx += (steered.ux * patrolSpd - en.vx) * kv;
    en.vz += (steered.uz * patrolSpd - en.vz) * kv;
    this.clampToIslandInto(en.x + en.vx * dt, en.z + en.vz * dt, en.isBoss ? 1.15 : 0.85, this._clampOut);
    en.x = this._clampOut.x;
    en.z = this._clampOut.z;
    if (Math.hypot(en.vx, en.vz) > 0.08) {
      en.yaw += clampAngleDiff(en.yaw, Math.atan2(en.vx, en.vz)) * Math.min(1, dt * 5);
    }
  }

  private resolveEntitySeparation(mc: ManualControlState): void {
    const squadArr = this._squadIterScratch;
    squadArr.length = 0;
    for (const m of this.squad.values()) {
      squadArr.push(m);
    }
    const manualIdx = mc.active ? mc.vsIdx : -1;

    for (let pass = 0; pass < 2; pass++) {
      // 1. Squad <-> Squad separation (keep clear personal space so avatars never merge)
      for (let i = 0; i < squadArr.length; i++) {
        const a = squadArr[i];
        const aManual = a.vsIdx === manualIdx;
        const aMoving = Math.hypot(a.vx, a.vz) > 0.14;
        for (let j = i + 1; j < squadArr.length; j++) {
          const b = squadArr[j];
          const bManual = b.vsIdx === manualIdx;
          const bMoving = Math.hypot(b.vx, b.vz) > 0.14;
          const dx = a.x - b.x;
          const dz = a.z - b.z;
          const d = Math.hypot(dx, dz);
          const minD = 0.94;
          if (d < minD) {
            const ang = (a.vsIdx * 1.9 + b.vsIdx * 2.7) % (Math.PI * 2);
            const nx = d > 1e-4 ? dx / d : Math.cos(ang);
            const nz = d > 1e-4 ? dz / d : Math.sin(ang);
            const push = Math.min(0.28, (minD - d) * 0.65);
            let wa = 0.5;
            let wb = 0.5;
            if (aManual && !bManual) {
              wa = 0;
              wb = 1;
            } else if (!aManual && bManual) {
              wa = 1;
              wb = 0;
            } else if (!aMoving && bMoving) {
              wa = 0.25;
              wb = 0.75;
            } else if (aMoving && !bMoving) {
              wa = 0.75;
              wb = 0.25;
            }
            a.x += nx * push * wa;
            a.z += nz * push * wa;
            b.x -= nx * push * wb;
            b.z -= nz * push * wb;
          }
        }
      }

      // 2. Enemy <-> Enemy separation
      for (let i = 0; i < this.enemies.length; i++) {
        const a = this.enemies[i];
        if (a.hp <= 0) continue;
        const ra = a.isBoss ? 1.35 : 0.56 * a.scale;
        for (let j = i + 1; j < this.enemies.length; j++) {
          const b = this.enemies[j];
          if (b.hp <= 0) continue;
          const rb = b.isBoss ? 1.35 : 0.56 * b.scale;
          const minD = ra + rb;
          const dx = a.x - b.x;
          const dz = a.z - b.z;
          const d = Math.hypot(dx, dz);
          if (d < minD) {
            const ang = (a.id * 1.7 + b.id * 2.3) % (Math.PI * 2);
            const nx = d > 1e-4 ? dx / d : Math.cos(ang);
            const nz = d > 1e-4 ? dz / d : Math.sin(ang);
            const push = Math.min(0.26, (minD - d) * 0.6);
            const wa = a.isBoss ? 0.2 : 0.5;
            const wb = b.isBoss ? 0.2 : 0.5;
            const sum = wa + wb || 1;
            a.x += nx * push * (wa / sum);
            a.z += nz * push * (wa / sum);
            b.x -= nx * push * (wb / sum);
            b.z -= nz * push * (wb / sum);
          }
        }
      }

      // 3. Squad <-> Enemy separation (prevent clipping inside enemy meshes)
      for (let i = 0; i < squadArr.length; i++) {
        const m = squadArr[i];
        const mManual = m.vsIdx === manualIdx;
        for (let j = 0; j < this.enemies.length; j++) {
          const en = this.enemies[j];
          if (en.hp <= 0) continue;
          const minD = 0.42 + (en.isBoss ? 1.25 : 0.52 * en.scale);
          const dx = m.x - en.x;
          const dz = m.z - en.z;
          const d = Math.hypot(dx, dz);
          if (d < minD) {
            const ang = (m.vsIdx * 1.3 + en.id * 2.1) % (Math.PI * 2);
            const nx = d > 1e-4 ? dx / d : Math.cos(ang);
            const nz = d > 1e-4 ? dz / d : Math.sin(ang);
            const push = Math.min(0.25, (minD - d) * 0.6);
            const wm = mManual ? 0.35 : en.isBoss ? 0.78 : 0.55;
            const we = 1 - wm;
            m.x += nx * push * wm;
            m.z += nz * push * wm;
            en.x -= nx * push * we;
            en.z -= nz * push * we;
          }
        }
      }

      // Re-clamp all entities so separation never pushes into obstacles or off cliff
      for (let i = 0; i < squadArr.length; i++) {
        const m = squadArr[i];
        this.clampToIslandInto(m.x, m.z, 0.58, this._clampOut);
        m.x = this._clampOut.x;
        m.z = this._clampOut.z;
      }
      for (let i = 0; i < this.enemies.length; i++) {
        const en = this.enemies[i];
        if (en.hp <= 0) continue;
        this.clampToIslandInto(en.x, en.z, en.isBoss ? 1.15 : 0.7, this._clampOut);
        en.x = this._clampOut.x;
        en.z = this._clampOut.z;
      }
    }
  }

  private damageDisciple(
    m: AbyssSquadMember,
    v: VillagerEntity | undefined,
    rawDmg: number,
    visible: boolean,
    attacker?: AbyssEnemyRuntime
  ): void {
    const d = v?.sx;
    if (!v || !d || d.ko || d.hp <= 0) return;
    if ((v.berserkImmuneT || 0) > 0) return;
    const mc = this.host.getManualControl();
    if (mc.active && mc.dashT > 0 && mc.vsIdx === m.vsIdx) {
      if (visible && !this.host.isFar()) {
        this.host.fx.jumpWind(m.x, this.surfaceY + 0.05, m.z, 0x9ef6ff, 0.56, 'takeoff');
        this.host.dmg(m.x, this.surfaceY + 0.96, m.z, '💨 พริ้วหลบ 0', 'skill');
      }
      return;
    }

    const defProf = this.host.getDefenseProfile(d);
    const isStealthed = (v.stealthT || 0) > 0;
    const dodgeChance = Math.min(
      isStealthed ? 0.9 : 0.75,
      defProf.dodgeChance + ((v.dodgeBuffT || 0) > 0 ? v.dodgeBuffPct || 0 : 0) + (isStealthed ? 0.55 : 0)
    );
    if (Math.random() < dodgeChance) {
      if (v.av2) {
        v.av2.dodgeDur = 0.38;
        v.av2.dodgeT = 0.38;
        v.av2.dodgeDir = Math.random() < 0.5 ? 1 : -1;
      }
      if (visible && !this.host.isFar()) {
        this.host.dmg(m.x, this.surfaceY + 0.96, m.z, '💨 หลบหลีก!', 'skill');
      }
      return;
    }

    let guardBrokenMul = 1.0;
    if ((v.guardT || 0) > 0) {
      v.guardT = 0;
      v.guardCd = defProf.guardCd;
      v.guardCdMax = defProf.guardCd;
      v.guardDur = defProf.guardDur;
      if (v.av2) {
        v.av2.guardT = 0;
        v.av2.guardCd = defProf.guardCd;
        v.av2.guardCdMax = defProf.guardCd;
        v.av2.guardDur = defProf.guardDur;
      }
      if (v.atkMove?.name === '🛡️ ตั้งท่าป้องกัน') v.atkMove = null;
      const gKey = `g:${m.vsIdx}`;
      const gCol = d.ln === 1 ? 0xffd24c : 0x6ce8ff;
      if (Math.random() < defProf.guardChance) {
        if (v.av2) v.av2.guardDeflectT = 0.28;
        if (visible && !this.host.isFar()) {
          this.host.fx.guardDeflectCross(m.x, this.surfaceY, m.z, gCol, m.yaw, gKey);
          this.host.fx.hitImpact(m.x, this.surfaceY + 0.48, m.z, gCol, 0.86, m.yaw);
          this.host.fx.flash(m.x, this.surfaceY + 0.5, m.z, 0xfff3b0, 0.55, 0.22);
          this.host.sfx('shield', m.x, m.z, { vol: 0.78, pitch: 1.24 });
          this.host.dmg(m.x, this.surfaceY + 1.05, m.z, '🛡️ ปัดป้อง 0', 'skill');
        } else {
          this.host.fx.cancelGuardBarrier(gKey);
        }
        if (attacker && attacker.hp > 0) {
          attacker.stunT = Math.max(attacker.stunT || 0, attacker.isBoss ? 1.4 : 1.2);
          if (visible && !this.host.isFar()) {
            this.host.dmg(attacker.x, this.surfaceY + (attacker.isBoss ? 2.1 : 1.25), attacker.z, '💫 มึนงง!', 'skill');
          }
          if (d.ln === 10) {
            const cAtk = this.host.getCombatAtk(d) * (this.hasActiveTeamAtkBuff() ? 1.28 : 1);
            this.damageEnemy(attacker, cAtk * 0.95, v, true, visible, 0.15);
            if (!attacker.isBoss) {
              const dxK = attacker.x - m.x;
              const dzK = attacker.z - m.z;
              const ddK = Math.hypot(dxK, dzK) || 1;
              this.clampToIslandInto(attacker.x + (dxK / ddK) * 0.72, attacker.z + (dzK / ddK) * 0.72, 0.5, this._clampOut);
              attacker.x = this._clampOut.x;
              attacker.z = this._clampOut.z;
            }
            if (visible && !this.host.isFar()) {
              this.host.fx.wave(m.x, m.z, 0xfbbf24, 1.45, this.surfaceY + 0.1);
              this.host.sfx('proc_counter', m.x, m.z, { vol: 0.72 });
              this.host.pop(m.x, m.z, '👊 สวนหมัดคลื่นกระแทก!');
            }
          }
        }
        return;
      }
      this.host.fx.cancelGuardBarrier(gKey);
      guardBrokenMul = 0.45;
    }

    const eff = this.host.getEffectiveStats(d);
    const mitigation = 100 / (100 + Math.max(0, eff[2] * 0.9));
    const shieldMul = (v.shieldT || 0) > 0 ? 0.6 : 1.0;
    const finalDmg = Math.max(1, Math.round(rawDmg * mitigation * guardBrokenMul * shieldMul * randRange(0.9, 1.1)));
    d.hp = Math.max(0, d.hp - finalDmg);
    const cs = (d.cStats ||= { dmg: 0, taken: 0, heal: 0, combatSec: 0 });
    cs.taken += finalDmg;
    if (v.av2) v.av2.hurtT = 0.16;

    if ((v.reflectT || 0) > 0 && (v.reflectPct || 0) > 0 && attacker && attacker.hp > 0) {
      const reflDmg = Math.max(1, Math.round(finalDmg * (v.reflectPct || 0)));
      this.damageEnemy(attacker, reflDmg, v, true, visible);
    }

    if (visible && !this.host.isFar()) {
      this.host.dmg(m.x, this.surfaceY + 1.05, m.z, `-${finalDmg}`, 'enemy');
    }
  }

  public getSnapshot(): AbyssHudSnapshot {
    const st = this.state;
    const ph = ABYSS_PHASES[this.phaseIdx] ?? ABYSS_PHASES[0];
    let boss: AbyssEnemyRuntime | null = null;
    let mobAlive = 0;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.hp <= 0) continue;
      if (e.isBoss) {
        if (!boss) boss = e;
      } else {
        mobAlive++;
      }
    }
    let sealsLit = 0;
    for (let i = 0; i < this.obeliskLit.length; i++) {
      if (this.obeliskLit[i]) sealsLit++;
    }
    return {
      depth: st.depth,
      maxDepth: st.maxDepth,
      autoDepth: st.autoDepth,
      autoPlay: st.autoPlay !== false,
      autoRelic: Boolean(st.autoRelic),
      upgradeableRelics: this.getUpgradeableRelicCount(),
      shards: st.shards,
      totalShards: st.totalShards,
      phaseId: ph.id,
      phaseName: ph.name,
      phaseIcon: ph.icon,
      phaseAccent: ph.accentCss,
      phaseRemSec: Math.max(0, Math.ceil(ph.durationSec - this.phaseElapsed)),
      phasePct: Math.max(0, Math.min(100, (this.phaseElapsed / Math.max(1, ph.durationSec)) * 100)),
      sealsLit,
      sealsTotal: ABYSS_OBELISK_COUNT,
      obeliskLit: [...this.obeliskLit],
      bossAlive: !!boss,
      bossName: boss?.name ?? ABYSS_MONSTERS.eclipse_sovereign.name,
      bossHp: boss ? Math.ceil(boss.hp) : 0,
      bossMaxHp: boss ? Math.max(1, Math.ceil(boss.maxHp)) : 1,
      bossCp: boss?.cp ?? 0,
      bossLv: boss?.lv ?? 1,
      bossCooldownSec: Math.max(0, Math.ceil(this.bossCooldown)),
      mobAlive,
      mobMax: ABYSS_MAX_MOBS,
      activeChests: this.activeChests.size,
      squadCount: this.squad.size,
      squadMax: ABYSS_MAX_SQUAD,
      bossKills: st.bossKills,
      mobKills: st.mobKills,
      chestsOpened: st.chestsOpened,
    };
  }

  public dispose(): void {
    const vs = this.host.getVillagers();
    for (const vsIdx of this.squad.keys()) {
      hideRigTurret(vs[vsIdx]?.av2);
    }
    this.clearEnemies();
    this.host.scene.remove(this.enemyGroup);
    this.isle.dispose();
  }
}
