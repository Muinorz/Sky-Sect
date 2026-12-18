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
  getAbyssPhaseDef,
  getAbyssRelicCost,
  normalizeAbyssState,
  rollAbyssMobGrade,
  type AbyssExchangeId,
  type AbyssHudSnapshot,
  type AbyssMobGrade,
} from './abyss';
import type { SfxKey, SfxOptions } from './audio';
import { getLineageSkills, getWeaponCategoryPerk, LN } from './constants';
import {
  ARMOR_SLOTS,
  evalManualDashSpeedMul,
  getDiscipleAttackRange,
  getDiscipleAttackSpeed,
  getDiscipleMoveSpeed,
  getDiscipleWeaponCategory,
  getManualWalkSpeed,
  getWeaponCombatProfile,
  MANUAL_AIR_SPEED_MUL,
  MANUAL_ATTACK_WALK_MUL,
  MANUAL_DASH_DURATION,
  MANUAL_GLIDE_MIN_SPEED_MUL,
  MANUAL_GLIDE_SPEED_MUL,
  MANUAL_GUARD_WALK_MUL,
  MANUAL_SKILL_WALK_MUL,
  rollGearItem,
} from './gear';
import {
  COMBAT_PHYSICS_CONFIG,
  clearManualBuffer,
  evalCombatPhaseFromProgress,
  resolveAttackPhaseSpec,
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
import { disposeNonSharedSubtree } from './materials';
import { computeAvatarMinBodyY } from './models/characters';
import type { FxSystem } from './models/fx';
import {
  evalManualAirPose,
  evalManualDashPose,
  stepManualGlideVelocity,
  type ManualControlState,
  type ManualMotionPoseTarget,
} from './world';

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
  atkCd: number;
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
  downT: number; // brief sanctuary recovery timer (keeps AFK farm smooth)
  roamX: number;
  roamZ: number;
  roamT: number;
  sealCd: number;
  targetEnemyId: number | null;
  swT?: number;
  swD?: number;
  swingHitDone?: boolean;
  lungeDone?: boolean;
  comboStep?: number;
  pendingSkillIdx?: number;
  pendingSkillSlot?: SkillSlotKey | null;
  phaseSpec?: AttackPhaseSpec | null;
  weaponHoldT?: number;
  chg?: number;
  pendingCharge?: boolean;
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
  isFar: () => boolean;
  getSectLevel: () => number;
  ensureAvatar: (v: VillagerEntity) => AvatarRig;
  detachFromOtherActivity: (vsIdx: number) => void;
  returnToSectHome: (vsIdx: number) => void;
  onDiscipleKoReturnToRest: (vsIdx: number) => void;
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
  private enemyGroup: THREE.Group;
  private dyingEnemies: AbyssDyingEnemy[] = [];
  private lastVisible = false;

  constructor(host: AbyssHost) {
    this.host = host;
    this.host.st.abyss = normalizeAbyssState(this.host.st.abyss);
    this.isle = createEclipseIsle(host.scene);
    this.enemyGroup = new THREE.Group();
    this.enemyGroup.name = 'eclipse_isle_enemies';
    this.enemyGroup.visible = false;
    host.scene.add(this.enemyGroup);

    // Seed initial pack of mysterious creatures & 1 starter Rift Chest to invite immediate discovery
    this.seedInitialEntities();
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
    this.state.squadIndices = Array.from(this.squad.keys()).slice(0, ABYSS_MAX_SQUAD);
  }

  public clampToIsland(x: number, z: number, pad = 0.58): { x: number; z: number } {
    let lx = x - this.cx;
    let lz = z - this.cz;
    const maxR = ABYSS_PLAYABLE_RADIUS - Math.max(0.78, pad);
    const minOb = ABYSS_OBELISK_RADIUS + pad * 0.35;
    const minAltar = ABYSS_ALTAR_RADIUS + pad * 0.35;
    const minChest = ABYSS_CHEST_RADIUS + pad * 0.25;

    for (let pass = 0; pass < 2; pass++) {
      const r = Math.hypot(lx, lz);
      if (r > maxR && r > 1e-4) {
        lx = (lx / r) * maxR;
        lz = (lz / r) * maxR;
      }
      // Push outside 3 obelisk plinths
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
      // Push outside the 8 Dragon-Fang gate pillars at the outer rim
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
      // Push outside active Rift Chests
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
      // Keep all actors outside the central Eclipse Altar dais & 4 iron spires
      const ar = Math.hypot(lx, lz);
      if (ar < minAltar) {
        const ang = ar > 1e-4 ? Math.atan2(lz, lx) : Math.PI / 2;
        lx = Math.cos(ang) * minAltar;
        lz = Math.sin(ang) * minAltar;
      }
      const rEnd = Math.hypot(lx, lz);
      if (rEnd > maxR && rEnd > 1e-4) {
        lx = (lx / rEnd) * maxR;
        lz = (lz / rEnd) * maxR;
      }
    }
    return { x: this.cx + lx, z: this.cz + lz };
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
    if (r < ABYSS_ALTAR_RADIUS + pad * 0.48) return true;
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
    minGap = Math.min(minGap, r - ABYSS_ALTAR_RADIUS);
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
    opts?: {
      isSquad?: boolean;
      selfVsIdx?: number;
      selfEnemyId?: number;
      ignoreObeliskId?: number | null;
      ignoreChestId?: number | null;
    }
  ): { ux: number; uz: number; yieldMul: number } {
    const dx = tx - x;
    const dz = tz - z;
    const dist = Math.hypot(dx, dz);
    if (dist < 1e-4) return { ux: 0, uz: 0, yieldMul: 1 };

    let ux = dx / dist;
    let uz = dz / dist;
    const baseUx = ux;
    const baseUz = uz;
    let yieldMul = 1;

    // 1. Peer-to-peer avoidance & natural queue yielding (prevent body stacking)
    let pax = 0;
    let paz = 0;
    if (opts?.isSquad) {
      for (const peer of this.squad.values()) {
        if (peer.vsIdx === opts.selfVsIdx || peer.downT > 0) continue;
        const pdx = x - peer.x;
        const pdz = z - peer.z;
        const pd = Math.hypot(pdx, pdz);
        const avoidR = 1.24;
        if (pd > 1e-4 && pd < avoidR) {
          const rx = pdx / pd;
          const rz = pdz / pd;
          const aheadDot = baseUx * -rx + baseUz * -rz; // +1 if peer is directly ahead of us
          const side = baseUx * -rz + baseUz * rx >= 0 ? 1 : -1;
          const w = ((avoidR - pd) / avoidR) * (aheadDot > 0.25 ? 1.25 : 0.72);
          pax += (rx * 0.62 - rz * side * 0.86) * w;
          paz += (rz * 0.62 + rx * side * 0.86) * w;
          if (aheadDot > 0.55 && pd < 1.08) {
            yieldMul = Math.min(yieldMul, 0.58 + 0.32 * (pd / 1.08));
          }
        }
      }
      // Also steer cleanly around non-target enemies so disciples don't ghost through mobs
      for (const en of this.enemies) {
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
    } else if (opts?.selfEnemyId != null) {
      for (const other of this.enemies) {
        if (other.id === opts.selfEnemyId || other.hp <= 0) continue;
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
    const isRayBlocked = (ang: number, lenScale = 1): boolean => {
      const sx = Math.sin(ang);
      const sz = Math.cos(ang);
      const L = lookLen * lenScale;
      for (const f of [0.32, 0.66, 1.0]) {
        const px = x + sx * L * f;
        const pz = z + sz * L * f;
        if (this.isWorldBlocked(px, pz, bodyPad, opts?.ignoreObeliskId, opts?.ignoreChestId)) {
          return true;
        }
      }
      return false;
    };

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
        // Pick the open detour angle that advances best without hitting obstacles
        let bestCand: number | null = null;
        let bestScore = -1e9;
        for (let k = 0; k < 12; k++) {
          const ca = (k / 12) * Math.PI * 2;
          if (!isRayBlocked(ca, 0.85)) {
            const align = Math.cos(clampAngleDiff(baseAim, ca));
            const sc = align + (actor.steerSide === (clampAngleDiff(baseAim, ca) >= 0 ? 1 : -1) ? 0.25 : 0);
            if (sc > bestScore) {
              bestScore = sc;
              bestCand = ca;
            }
          }
        }
        if (bestCand != null) {
          actor.detourYaw = bestCand;
          actor.detourT = 0.85;
          actor.steerSide = clampAngleDiff(baseAim, bestCand) >= 0 ? 1 : -1;
        }
      }
    }

    if ((actor.detourT || 0) > 0 && actor.detourYaw != null) {
      if (actor.detourT! < 0.4 && !isRayBlocked(baseAim, 1.0)) {
        actor.detourT = 0;
      } else if (!isRayBlocked(actor.detourYaw, 0.65)) {
        return {
          ux: Math.sin(actor.detourYaw),
          uz: Math.cos(actor.detourYaw),
          yieldMul,
        };
      } else {
        actor.detourT = 0;
      }
    }

    let chosenAng = baseAim;
    if (isRayBlocked(baseAim)) {
      let bestAng: number | null = null;
      let bestScore = -1e9;
      for (const m of [0.42, 0.82, 1.24, 1.66, 2.08, 2.5, 2.88]) {
        for (const sg of [actor.steerSide, -actor.steerSide] as (1 | -1)[]) {
          const candA = baseAim + sg * m;
          if (!isRayBlocked(candA)) {
            const sideBias = sg === actor.steerSide ? 0.22 : 0;
            const sc = Math.cos(m) + sideBias - m * 0.2;
            if (sc > bestScore) {
              bestScore = sc;
              bestAng = candA;
            }
          }
        }
        if (bestAng !== null && m <= 0.85) break;
      }
      if (bestAng !== null) {
        const diff = clampAngleDiff(baseAim, bestAng);
        if (Math.abs(diff) > 0.22) actor.steerSide = diff >= 0 ? 1 : -1;
        chosenAng = bestAng;
      } else {
        // Boxed in: probe 12 directions for maximum obstacle clearance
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

    return {
      ux: Math.sin(chosenAng),
      uz: Math.cos(chosenAng),
      yieldMul,
    };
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

    const activeWaiters = Array.from(this.squad.values()).filter((m) => (m.deployWaitT || 0) > 0).length;
    const waitSec = deployDelaySec ?? 0.22 + activeWaiters * 0.55;

    this.squad.set(vsIdx, {
      vsIdx,
      x: clamped.x,
      z: clamped.z,
      vx: 0,
      vz: 0,
      yaw,
      atkCd: 0.25,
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
      downT: 0,
      roamX: clamped.x,
      roamZ: clamped.z,
      roamT: 0.8 + Math.random() * 1.5,
      sealCd: 2 + Math.random() * 2,
      targetEnemyId: null,
      weaponHoldT: 0,
    });
    this.syncSavedSquadIndices();

    if (!silent) {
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

  public recallDisciple(vsIdx: number, silent = false): boolean {
    if (!this.squad.has(vsIdx)) return false;
    const mem = this.squad.get(vsIdx)!;
    this.squad.delete(vsIdx);
    this.syncSavedSquadIndices();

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
      this.syncSavedSquadIndices();
    }
  }

  public recallAll(): void {
    const ids = Array.from(this.squad.keys());
    for (const id of ids) {
      this.recallDisciple(id, true);
    }
    this.syncSavedSquadIndices();
    this.host.toast('⛩️ เรียกทีมสำรวจเกาะสุริยคราสกลับสำนักแล้ว');
    this.host.onUiSync();
    this.host.onSaveSoon();
  }

  public deployBest(): number {
    const vs = this.host.getVillagers();
    const candidates: { idx: number; score: number }[] = [];
    for (let i = 0; i < vs.length; i++) {
      const v = vs[i];
      const d = v?.sx;
      if (!v || v.wk || !d || d.ko || this.squad.has(i) || this.host.isRitualLocked(v)) continue;
      if (d.st === 'raid' || d.st === 'tower' || d.st === 'heal') continue;
      if (d.ln === 5) continue; // keep stewards tending the sect by default
      const eff = this.host.getEffectiveStats(d);
      const score = eff[0] * 0.25 + eff[1] * 2.2 + eff[2] * 1.4 + eff[4] * 1.3;
      candidates.push({ idx: i, score });
    }
    candidates.sort((a, b) => b.score - a.score);
    let added = 0;
    for (const c of candidates) {
      if (this.squad.size >= ABYSS_MAX_SQUAD) break;
      const res = this.deployDisciple(c.idx, undefined, undefined, true, 0.22 + added * 0.65);
      if (res.ok) added++;
    }
    if (added > 0) {
      this.host.toast(`🌑 ส่งยอดฝีมือ ${added} คนออกสำรวจเกาะสุริยคราส!`);
      this.host.onUiSync();
      this.host.onSaveSoon();
    } else if (this.squad.size >= ABYSS_MAX_SQUAD) {
      this.host.toast(`🌑 ทีมเต็มแล้ว (${ABYSS_MAX_SQUAD}/${ABYSS_MAX_SQUAD})`);
    } else {
      this.host.toast('ไม่มีศิษย์สายต่อสู้ว่างอยู่ในสำนัก');
    }
    return added;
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
      const candidates = Array.from(this.squad.keys()).filter((id) => id !== vsIdx);
      if (candidates.length > 0) {
        this.recallDisciple(candidates[candidates.length - 1], true);
      }
    }
    return this.deployDisciple(vsIdx, prefX, prefZ, true);
  }

  public getHeroPos(vsIdx: number): { x: number; y: number; z: number } | null {
    const m = this.squad.get(vsIdx);
    if (!m) return null;
    return { x: m.x, y: this.surfaceY, z: m.z };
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

  public setDepth(nextDepth: number): void {
    const clamped = Math.max(1, Math.min(this.state.maxDepth, Math.floor(nextDepth)));
    if (clamped === this.state.depth) return;
    this.state.depth = clamped;
    this.obeliskLit = [false, false, false];
    this.bossCooldown = 0;
    this.seedInitialEntities(true);
    if (this.host.isViewingAbyss()) {
      this.host.fx.wave(this.cx, this.cz, 0xc084fc, 6.5, this.surfaceY + 0.15);
      this.host.sfx('warp', this.cx, this.cz, { vol: 0.55 });
    }
    this.host.toast(`🌑 เปลี่ยนระดับความลึกเป็นชั้น ${clamped}`);
    this.host.onUiSync();
    this.host.onSaveSoon();
  }

  public toggleAutoDepth(): void {
    this.state.autoDepth = !this.state.autoDepth;
    this.host.onUiSync();
    this.host.onSaveSoon();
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
    const litCount = this.obeliskLit.filter(Boolean).length;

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
    const ang = Math.PI / 2;
    const bx = this.cx + Math.cos(ang) * 5.25;
    const bz = this.cz + Math.sin(ang) * 5.25;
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

  public openChest(slotIdx: number, preferredV?: VillagerEntity | null): boolean {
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

    const coins = Math.max(20, Math.round(65 * Math.pow(1.28, d - 1) * lootMul * tierMult));
    const essence = Math.max(40, Math.round(135 * Math.pow(1.28, d - 1) * lootMul * tierMult));
    const shards = Math.max(
      2,
      Math.round(randRange(4, 8) * (1 + (d - 1) * 0.16) * ph.shardMul * this.getShardMul() * tierMult)
    );
    const starStones = isTriumph || Math.random() < 0.45 ? (isTriumph ? 2 : 1) : 0;

    this.host.addGems(coins);
    this.host.st.es += essence;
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

    if (this.host.isViewingAbyss()) {
      this.host.fx.burst(wx, this.surfaceY + 0.6, wz, 0xfbbf24, 18, 2.8, 0.09);
      this.host.fx.wave(wx, wz, 0xfbbf24, 2.8, this.surfaceY + 0.1);
      this.host.sfx('lvl', wx, wz, { vol: 0.58, pitch: 1.15 });
      this.host.pop(wx, wz, `📦 +${shards}💎 +${coins}🪙${starStones ? ` +${starStones}⭐` : ''}`);
    }
    this.host.toast(
      `📦 เปิด${isTriumph ? 'หีบจักรพรรดิคราส' : 'หีบผนึกคราส'}: +${shards}💎 +${coins}🪙 +${essence}🔮${
        starStones ? ` +${starStones}⭐` : ''
      }${gearNote}`
    );
    this.host.onUiSync();
    this.host.onSaveSoon();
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
    if (!m || m.downT > 0) return false;
    const prompt = this.getNearbyInteract(m.x, m.z);
    if (!prompt) return false;
    const v = this.host.getVillagers()[vsIdx];
    if (prompt.kind === 'chest') {
      return this.openChest(prompt.id, v ?? null);
    }
    return this.interactObelisk(prompt.id, v ? this.host.getHeroName(v, vsIdx) : undefined);
  }

  public getNearestEnemy(x: number, z: number): { enemy: AbyssEnemyRuntime; dist: number } | null {
    let best: AbyssEnemyRuntime | null = null;
    let bestD = Infinity;
    for (const en of this.enemies) {
      if (en.hp <= 0) continue;
      const d = Math.hypot(en.x - x, en.z - z);
      if (d < bestD) {
        bestD = d;
        best = en;
      }
    }
    return best ? { enemy: best, dist: bestD } : null;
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
      const gain = Math.round(450 * Math.pow(1.22, Math.max(0, this.state.depth - 1)));
      this.host.st.es += gain;
      msg = `🔮 ได้รับ +${gain.toLocaleString('en')} ปราณวิญญาณ`;
    } else if (id === 'star_stones') {
      this.host.addStarStones(3);
      msg = '⭐ ได้รับ +3 ศิลาดารา';
    } else if (id === 'luck_tokens') {
      this.host.addLuckTokens(3);
      msg = '🧿 ได้รับ +3 ยันต์เสริมดวง';
    } else if (id === 'lineage_scroll') {
      this.host.addLineageScrolls(1);
      msg = '📜 ได้รับ +1 คัมภีร์เปลี่ยนสาย';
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
      if (mem.downT > 0) continue;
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
    const nonBossCount = this.enemies.filter((e) => !e.isBoss).length;
    if (nonBossCount >= ABYSS_MAX_MOBS) return;
    const kind = ABYSS_MOB_POOL[Math.floor(Math.random() * ABYSS_MOB_POOL.length)];
    const grade = rollAbyssMobGrade(this.state.depth, this.getPhaseId());
    let pos = this.clampToIsland(this.cx + 6.5, this.cz + 6.5, 0.9);
    for (let attempt = 0; attempt < 12; attempt++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = randRange(ABYSS_ALTAR_RADIUS + 2.1, ABYSS_PLAYABLE_RADIUS - 2.3);
      const cand = this.clampToIsland(this.cx + Math.cos(ang) * rad, this.cz + Math.sin(ang) * rad, 0.9);
      const crowded =
        this.enemies.some((e) => Math.hypot(e.x - cand.x, e.z - cand.z) < 2.2) ||
        Array.from(this.squad.values()).some((m) => Math.hypot(m.x - cand.x, m.z - cand.z) < 2.4);
      pos = cand;
      if (!crowded) break;
    }
    this.spawnEnemy(kind, grade, pos.x, pos.z, skipIntro);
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
    const essence = Math.max(1, Math.round(en.essence * lootMul));
    const shards = Math.max(1, Math.round(randRange(en.shardMin, en.shardMax) * shardMul));
    const totalExp = Math.max(1, Math.round(en.exp * expMul));

    this.host.addGems(coins);
    this.host.st.es += essence;
    this.grantShards(shards);

    // Share EXP across active squad members
    const aliveIds = Array.from(this.squad.values())
      .filter((m) => m.downT <= 0)
      .map((m) => m.vsIdx);
    const shareCount = Math.max(1, aliveIds.length);
    for (const sid of aliveIds) {
      const sv = vs[sid];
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
      this.obeliskLit = [false, false, false];
      this.bossCooldown = 14;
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

      // 3. Step Squad (Manual Hero + Auto-Farm Disciples)
      for (const [vsIdx, m] of Array.from(this.squad.entries())) {
        const v = vs[vsIdx];
        const d = v?.sx;
        if (!v || v.wk || !d || d.st !== 'abyss') {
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
      for (const en of this.enemies) {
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
          en.stunT || 0
        );
        if ((en.spawnIntroT || 0) > 0) {
          const dur = Math.max(0.1, en.spawnIntroDur || 0.52);
          const p = 1 - (en.spawnIntroT || 0) / dur;
          const ease = p * p * (3 - 2 * p);
          en.mesh.position.set(en.x, this.surfaceY - (1 - ease) * 0.14, en.z);
          en.mesh.scale.setScalar(en.scale * (0.24 + 0.76 * ease));
          en.mesh.rotation.set(0, en.yaw, 0);
          setAbyssMonsterVisualFade(en.rig, 0.16 + 0.84 * ease, en.accentHex, (1 - ease) * 0.45);
          en.fadeDirty = true;
        } else {
          en.mesh.position.set(en.x, this.surfaceY, en.z);
          en.mesh.scale.setScalar(en.scale);
          en.mesh.rotation.set(0, en.yaw, 0);
          if (en.fadeDirty) {
            setAbyssMonsterVisualFade(en.rig, 1, en.accentHex, 0);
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
        const rig = this.host.ensureAvatar(v);
        const isManual = mc.active && mc.vsIdx === vsIdx;
        if (isManual && mc.warpCast) continue;
        const jumpY = isManual ? Math.max(0, mc.jumpY || 0) : 0;
        const wy = this.surfaceY + jumpY;
        const scale = 0.37 * (v.hulkScale || 1);
        v.m.visible = false;
        v.m.position.set(m.x, wy, m.z);
        v.m.rotation.y = m.yaw;

        rig.grp.position.set(m.x, wy, m.z);
        rig.grp.rotation.set(0, m.yaw, 0);
        rig.grp.scale.setScalar(scale);
        rig.grp.visible = visible && !far;
        if (rig.lod) {
          rig.lod.position.set(m.x, wy, m.z);
          rig.lod.scale.setScalar(0.76);
          rig.lod.visible = visible && far;
        }
        if (visible && !far) {
          this.animateDiscipleRig(rig, m, time, jumpY, isManual, v, mc, safeDt);
        }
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
      const p = 1 - d.t / Math.max(0.1, d.dur);
      const ease = p * p * (3 - 2 * p);
      if (d.mode === 'vanish') {
        d.mesh.position.set(d.x, this.surfaceY + ease * 0.34, d.z);
        d.mesh.rotation.set(0, d.yaw + ease * 1.65, 0);
        d.mesh.scale.setScalar(d.baseScale * Math.max(0.18, 1 - ease * 0.82));
        setAbyssMonsterVisualFade(d.rig, 1 - ease, 0xc4b5fd, (1 - ease) * 0.35);
      } else {
        const flashPeak = Math.max(0, 1 - p * 3.8);
        const popS = p < 0.16 ? 1 + (p / 0.16) * 0.14 : Math.max(0.24, 1.14 - ((p - 0.16) / 0.84) * 0.9);
        const kb = Math.min(1, p * 2.4) * (d.isBoss ? 0.42 : 0.32);
        const hopY = p < 0.18 ? Math.sin((p / 0.18) * Math.PI) * 0.18 : -(p - 0.18) * 0.18;
        d.mesh.position.set(d.x + Math.sin(d.hitYaw) * kb, this.surfaceY + hopY, d.z + Math.cos(d.hitYaw) * kb);
        const collapse = Math.min(1, p * 1.55);
        d.mesh.rotation.set(-collapse * 0.68, d.yaw + Math.sin(p * 10) * 0.12 * (1 - p), collapse * 0.34);
        d.mesh.scale.set(
          d.baseScale * (1 + ease * 0.16) * popS,
          d.baseScale * Math.max(0.14, (1 - ease * 0.84) * popS),
          d.baseScale * (1 + ease * 0.16) * popS
        );
        const op = p < 0.12 ? 1 : Math.max(0, 1 - Math.pow((p - 0.12) / 0.88, 1.15));
        setAbyssMonsterVisualFade(
          d.rig,
          op,
          flashPeak > 0.05 ? 0xfff4d0 : d.accentHex,
          flashPeak > 0.05 ? 0.72 * flashPeak : (1 - ease) * 0.25
        );
      }
    }
  }

  public cancelManualAttack(vsIdx: number): void {
    const m = this.squad.get(vsIdx);
    if (!m) return;
    m.swT = 0;
    m.swingT = 0;
    m.atkCd = 0;
    m.phaseSpec = null;
    m.lungeDone = false;
    m.pendingSkillIdx = -1;
    m.pendingSkillSlot = null;
    m.pendingCharge = false;
  }

  private spawnRandomOuterChest(): void {
    const outerActive = [0, 1, 2, 3, 4].filter((i) => this.activeChests.has(i));
    if (outerActive.length >= 2) return;
    const free = [0, 1, 2, 3, 4].filter((i) => !this.activeChests.has(i));
    if (free.length === 0) return;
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

    if (m.atkCd > 0) m.atkCd = Math.max(0, m.atkCd - dt);
    if (m.swingT > 0) m.swingT = Math.max(0, m.swingT - dt * 3.4);
    if (m.sealCd > 0) m.sealCd = Math.max(0, m.sealCd - dt);

    // Auto-warp back to sect resting quarters whenever HP runs out on Abyss Isle
    if (m.downT > 0 || d.hp <= 0) {
      d.hp = 0;
      m.downT = 0;
      m.vx = 0;
      m.vz = 0;
      this.squad.delete(m.vsIdx);
      this.syncSavedSquadIndices();
      if (isManual) {
        mc.reqAtkT = 0;
        mc.reqSkillT = 0;
        mc.reqGuardT = 0;
        mc.dashT = 0;
        mc.crossLeap = null;
        mc.warpCast = null;
        mc.turnLagT = 0;
        mc.combatPhase = 'idle';
        mc.lateRecoveryCancel = false;
      }
      if (visible) {
        this.host.fx.wave(m.x, m.z, 0x7c3aed, 1.35, this.surfaceY + 0.1);
        this.host.sfx('ko', m.x, m.z, { vol: 0.65 });
      }
      this.host.onDiscipleKoReturnToRest(m.vsIdx);
      return;
    }

    // Gentle passive regen from active regen buff or out-of-combat
    if ((v.regenT || 0) > 0 && (v.regenPerSec || 0) > 0) {
      d.hp = Math.min(maxHp, d.hp + (v.regenPerSec || 0) * dt);
    }

    // Calibrated AI movement speed matching Sect/Raid/Tower pacing + subtle per-disciple stride variation
    const moveMul = Math.max(0.86, Math.min(1.24, getDiscipleMoveSpeed(d).totalMul));
    const aiMoveSpd = 1.66 * moveMul * (m.strideMul ?? 1);
    const atkSpd = getDiscipleAttackSpeed(d);
    const hasteBonus = (v.hasteT || 0) > 0 ? Math.max(0, v.hastePct || 0) : 0;
    const atkInterval = Math.max(0.36, 1 / Math.max(0.45, atkSpd.hitsPerSec * (1 + hasteBonus)));
    const rangeInfo = getDiscipleAttackRange(d, this.host.st.skins);
    const reach = Math.max(1.25, rangeInfo.effectiveRange + 0.35);

    if (isManual) {
      if (mc.warpCast) {
        m.vx = 0;
        m.vz = 0;
        mc.turnLagT = 0;
        mc.combatPhase = 'idle';
        mc.lateRecoveryCancel = false;
        return;
      }

      if (mc.dashT > 0 && mc.combatPhase !== 'startup' && mc.combatPhase !== 'active' && (m.swT || 0) > 0.005) {
        m.swT = 0;
        m.swingT = 0;
        m.phaseSpec = null;
        m.lungeDone = false;
        m.pendingSkillIdx = -1;
        m.pendingSkillSlot = undefined;
        m.pendingCharge = false;
      }
      if (!v.av2) {
        this.host.ensureAvatar(v);
      }
      const isSwinging = (m.swT || 0) > 0.005;
      if (!isSwinging && (v.guardT || 0) <= 0) {
        m.weaponHoldT = Math.max(0, (m.weaponHoldT || 0) - dt);
      }
      const inHitstop = mc.hitstopT > 0 && isSwinging;
      const heroDt = inHitstop ? 0 : dt;
      const isAirborne = mc.jumpY > 0.005 || mc.jumpT > 0;
      const dashActive = mc.dashT > 0 && !isSwinging;

      if (isSwinging) {
        m.swT = Math.max(0, (m.swT || 0) - heroDt);
        const pp = 1 - (m.swT || 0) / Math.max(0.08, m.swD || 0.4);
        const spec = m.phaseSpec;
        const hitAt = spec?.hitAt ?? 0.4;
        const activeEndAt = spec?.activeEndAt ?? 0.65;
        const phaseNow = evalCombatPhaseFromProgress(pp, hitAt, activeEndAt);
        mc.combatPhase = phaseNow;
        mc.lateRecoveryCancel =
          phaseNow === 'recovery' &&
          (pp - activeEndAt) / Math.max(0.01, 1 - activeEndAt) >=
            COMBAT_PHYSICS_CONFIG.LATE_RECOVERY_DASH_CANCEL_FRAC;
        m.swingT =
          phaseNow === 'startup'
            ? Math.max(0.08, (pp / Math.max(0.05, hitAt)) * 0.28)
            : Math.max(0, 1 - (pp - hitAt) / Math.max(0.05, 1 - hitAt));

        if (phaseNow === 'active' && !m.lungeDone) {
          m.lungeDone = true;
          const lungeSpd = (spec?.lungeSpeed ?? 2.35) * (isAirborne ? 0.6 : 1.15);
          m.vx = Math.sin(m.yaw) * lungeSpd;
          m.vz = Math.cos(m.yaw) * lungeSpd;
        }

        if (pp >= hitAt && !m.swingHitDone) {
          m.swingHitDone = true;
          if (m.pendingSkillIdx != null && m.pendingSkillIdx >= 0) {
            const hitCount = this.castDiscipleSkill(m, v, d, m.pendingSkillIdx, visible);
            if (hitCount > 0) {
              triggerManualHitstop(mc, spec?.hitstopFrames ?? COMBAT_PHYSICS_CONFIG.HITSTOP_HEAVY_FRAMES);
            }
            if (visible) {
              this.host.onShake(
                hitCount > 0 ? Math.max(0.055, spec?.shakeAmt ?? 0.08) : 0.03
              );
            }
          } else if (m.pendingCharge) {
            const hitCount = this.performChargedAttack(m, v, d, reach + 0.85, m.swD || atkInterval, visible, true);
            if (hitCount > 0) {
              triggerManualHitstop(mc, spec?.hitstopFrames ?? COMBAT_PHYSICS_CONFIG.HITSTOP_HEAVY_FRAMES);
            }
            if (visible) {
              this.host.onShake(hitCount > 0 ? Math.max(0.08, spec?.shakeAmt ?? 0.11) : 0.04);
            }
          } else {
            const isHeavyCombo = (m.comboStep || 1) >= 3;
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
        }

        if ((m.swT || 0) <= 0) {
          m.swT = 0;
          m.swingT = 0;
          m.phaseSpec = null;
          m.lungeDone = false;
          m.pendingSkillIdx = -1;
          m.pendingSkillSlot = null;
          m.pendingCharge = false;
          mc.combatPhase = 'idle';
          mc.lateRecoveryCancel = false;
        }
      } else {
        mc.combatPhase = 'idle';
        mc.lateRecoveryCancel = false;
      }

      if (v.av2) {
        v.av2.swt = m.swT || 0;
        v.av2.swD = m.swD || Math.max(0.28, atkInterval);
        v.av2.cd = Math.max(0, m.atkCd - (m.swT || 0));
        v.av2.chg = m.chg || 0;
        v.av2.pendingCharge = !!m.pendingCharge;
      }

      const isSkillCast = isSwinging && m.pendingSkillIdx != null && m.pendingSkillIdx >= 0;
      const swingSlow = !dashActive && isSwinging ? (isSkillCast ? MANUAL_SKILL_WALK_MUL : MANUAL_ATTACK_WALK_MUL) : 1;
      const guardSlow = !dashActive && (v.guardT || 0) > 0 ? MANUAL_GUARD_WALK_MUL : 1;
      const glideSpeedMul = mc.gliding ? MANUAL_GLIDE_SPEED_MUL : isAirborne ? MANUAL_AIR_SPEED_MUL : 1;
      const walkSpd = getManualWalkSpeed(d) * (isSwinging ? 1 : swingSlow) * guardSlow * glideSpeedMul;

      if (mc.gliding && !dashActive) {
        mc.turnLagT = 0;
        const baseAbyssSpd = getManualWalkSpeed(d) * swingSlow * guardSlow;
        const glideOut = { vx: m.vx, vz: m.vz, yaw: m.yaw };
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
          glideOut
        );
        m.vx = glideOut.vx;
        m.vz = glideOut.vz;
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
        const stillSwinging = (m.swT || 0) > 0.005;
        const inActiveLunge = stillSwinging && mc.combatPhase === 'active';
        const isCombatLocked = stillSwinging && mc.combatPhase !== 'active';
        const moved = stepWeightedIsometricMovement({
          vx: m.vx,
          vz: m.vz,
          inputX: inActiveLunge ? 0 : mc.moveX,
          inputZ: inActiveLunge ? 0 : mc.moveZ,
          maxSpeed: walkSpd,
          isAirborne,
          isCombatLocked,
          turnLagT: mc.turnLagT,
          dt: heroDt,
        });
        m.vx = moved.vx;
        m.vz = moved.vz;
        mc.turnLagT = moved.turnLagT;
      }

      if (!inHitstop) {
        const next = this.clampToIsland(m.x + m.vx * heroDt, m.z + m.vz * heroDt);
        m.x = next.x;
        m.z = next.z;
        const spd = Math.hypot(m.vx, m.vz);
        if ((m.swT || 0) > 0.005) {
          m.yaw += clampAngleDiff(m.yaw, mc.aimYaw ?? m.yaw) * Math.min(1, dt * 24);
        } else if (mc.turnLagT > 0 && Math.hypot(mc.moveX, mc.moveZ) > 0.04) {
          const ty = Math.atan2(mc.moveX, mc.moveZ);
          m.yaw += clampAngleDiff(m.yaw, ty) * Math.min(1, dt * 20);
        } else if (spd > 0.12) {
          const ty = Math.atan2(m.vx, m.vz);
          m.yaw += clampAngleDiff(m.yaw, ty) * Math.min(1, dt * 15);
          m.walkPhase += heroDt * (5.6 * Math.max(0.45, spd));
        }
      }

      // Guard request (executes once not locked in swing)
      if (mc.reqGuardT > 0 && (m.swT || 0) <= 0 && (v.guardCd || 0) <= 0.05 && (v.guardT || 0) <= 0) {
        clearManualBuffer(mc);
        const defProf = this.host.getDefenseProfile(d);
        m.weaponHoldT = 3.0;
        v.guardDur = defProf.guardDur;
        v.guardT = defProf.guardDur;
        v.guardCdMax = defProf.guardCd;
        v.guardCd = defProf.guardCd;
        v.atkMove = { name: '🛡️ ตั้งท่าป้องกัน', t: defProf.guardDur, hv: false };
        if (v.av2) {
          v.av2.guardDur = defProf.guardDur;
          v.av2.guardT = defProf.guardDur;
          v.av2.guardCdMax = defProf.guardCd;
          v.av2.guardCd = defProf.guardCd;
          v.av2.guardDeflectT = 0;
        }
        if (visible && !this.host.isFar()) {
          const gCol = d.ln === 1 ? 0xffd24c : 0x6ce8ff;
          this.host.fx.guardBarrier(m.x, this.surfaceY, m.z, gCol, m.yaw, defProf.guardDur, `g:${m.vsIdx}`);
          this.host.fx.flash(m.x, this.surfaceY + 0.48, m.z, gCol, 0.42, 0.16);
          this.host.sfx('guard_cast', m.x, m.z, { vol: 0.72, pitch: 1.05 });
          this.host.pop(m.x, m.z, '🛡️ ตั้งท่าป้องกัน!');
        }
      }

      if ((v.guardT || 0) > 0 && (m.swT || 0) <= 0) {
        v.atkMove = { name: '🛡️ ตั้งท่าป้องกัน', t: Math.max(0.25, v.guardT || 0.25), hv: false };
        if (visible && !this.host.isFar()) {
          this.host.fx.syncGuardBarrier(`g:${m.vsIdx}`, m.x, this.surfaceY, m.z);
        }
      }

      // Skill request (starts Startup phase)
      if (mc.reqSkillT > 0 && (m.swT || 0) <= 0 && d.ln >= 0) {
        const sIdx = mc.reqSkillIdx;
        if ((v.skCds?.[sIdx] || 0) <= 0.05) {
          clearManualBuffer(mc);
          const skills = getLineageSkills(d.ln).slice(1);
          const sk = skills[sIdx];
          if (sk) {
            if (!v.skCds) v.skCds = [0, 0, 0];
            v.skCds[sIdx] = Math.max(2.0, sk.cd * Math.max(0.52, Math.min(1.25, atkSpd.skillCdScale)));
            const spec = resolveAttackPhaseSpec(
              sk.moveId,
              sk.slot,
              false,
              sk.slot === 'ult',
              atkSpd.animScale
            );
            const nearest = this.getNearestEnemy(m.x, m.z);
            const hasIn = Math.hypot(mc.moveX, mc.moveZ) > 0.06;
            const aimY =
              nearest && nearest.dist <= reach + 3.2
                ? Math.atan2(nearest.enemy.x - m.x, nearest.enemy.z - m.z)
                : hasIn
                ? Math.atan2(mc.moveX, mc.moveZ)
                : m.yaw;
            m.yaw = aimY;
            mc.aimYaw = aimY;
            m.weaponHoldT = 3.0;
            m.swD = m.swT = spec.totalDur;
            m.atkCd = spec.totalDur;
            m.swingHitDone = false;
            m.lungeDone = false;
            m.pendingSkillIdx = sIdx;
            m.pendingSkillSlot = sk.slot;
            m.pendingCharge = false;
            m.phaseSpec = spec;
            v.atkMove = { name: `${sk.icon} ${sk.name}`, t: spec.totalDur, hv: sk.slot === 'ult' };
            mc.combatPhase = 'startup';
            mc.lateRecoveryCancel = false;
          }
        }
      }

      // Basic attack or Charged Strike request (starts Startup phase)
      if (mc.reqAtkT > 0 && (m.swT || 0) <= 0 && m.atkCd <= 0) {
        clearManualBuffer(mc);
        const wProf = getWeaponCombatProfile(d, this.host.st.skins);
        const useCharged = (m.chg || 0) >= atkSpd.chargeStacks && !!wProf.specialAttack;
        let spec: AttackPhaseSpec;
        if (useCharged) {
          m.pendingCharge = true;
          spec = resolveAttackPhaseSpec(
            2,
            undefined,
            true,
            true,
            atkSpd.animScale * 1.04
          );
          v.atkMove = {
            name: `${wProf.specialAttack.icon} ${wProf.specialAttack.name}`,
            t: spec.totalDur,
            hv: true,
            isCharged: true,
          };
          if (visible && !this.host.isFar()) {
            this.host.sfx('charge_ready', m.x, m.z, { vol: 0.72, pitch: 1.08 });
          }
        } else {
          m.pendingCharge = false;
          m.comboStep = ((m.comboStep || 0) % 3) + 1;
          const isHeavyCombo = m.comboStep === 3;
          spec = resolveAttackPhaseSpec(
            isHeavyCombo ? 2 : 0,
            undefined,
            false,
            isHeavyCombo,
            atkSpd.animScale * 0.92
          );
          v.atkMove = {
            name: isHeavyCombo ? '⚔️ ฟันหนัก' : wProf.label || '⚔️ โจมตีปกติ',
            t: spec.totalDur,
            hv: isHeavyCombo,
          };
        }
        const nearest = this.getNearestEnemy(m.x, m.z);
        const hasIn = Math.hypot(mc.moveX, mc.moveZ) > 0.06;
        const aimY =
          nearest && nearest.dist <= reach + 2.2
            ? Math.atan2(nearest.enemy.x - m.x, nearest.enemy.z - m.z)
            : hasIn
            ? Math.atan2(mc.moveX, mc.moveZ)
            : m.yaw;
        m.yaw = aimY;
        mc.aimYaw = aimY;
        m.weaponHoldT = 3.0;
        m.swD = m.swT = spec.totalDur;
        m.atkCd = spec.totalDur;
        m.swingHitDone = false;
        m.lungeDone = false;
        m.pendingSkillIdx = -1;
        m.pendingSkillSlot = null;
        m.phaseSpec = spec;
        mc.combatPhase = 'startup';
        mc.lateRecoveryCancel = false;
      }

      if (v.av2) {
        v.av2.swt = m.swT || 0;
        v.av2.swD = m.swD || Math.max(0.28, atkInterval);
        v.av2.cd = Math.max(0, m.atkCd - (m.swT || 0));
        v.av2.chg = m.chg || 0;
        v.av2.pendingCharge = !!m.pendingCharge;
      }
      return;
    }

    // --- AUTO-FARM AI ---
    // Track combat seconds when fighting
    const cs = (d.cStats ||= { dmg: 0, taken: 0, heal: 0, combatSec: 0 });
    const nearChest = this.getNearbyInteract(m.x, m.z);
    if (nearChest && nearChest.kind === 'chest' && nearChest.dist <= 2.2) {
      this.openChest(nearChest.id, v);
    }

    // Staggered deployment wait: let teammates step onto the island one by one instead of stampeding
    const nearestImmediate = this.getNearestEnemy(m.x, m.z);
    if ((m.deployWaitT || 0) > 0) {
      if (nearestImmediate && nearestImmediate.dist <= 2.65) {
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

    // Pick target: Sovereign Boss first when alive; otherwise spread squad across available mobs
    let target: AbyssEnemyRuntime | null = null;
    if (bossAlive) {
      target = this.enemies.find((e) => e.isBoss && e.hp > 0) ?? null;
    } else {
      let bestScore = Infinity;
      for (const en of this.enemies) {
        if (en.hp <= 0) continue;
        let crowd = 0;
        for (const peer of this.squad.values()) {
          if (peer.vsIdx !== m.vsIdx && peer.downT <= 0 && peer.targetEnemyId === en.id) {
            crowd++;
          }
        }
        const distToEn = Math.hypot(en.x - m.x, en.z - m.z);
        const stickyBonus = m.targetEnemyId === en.id ? -1.15 : 0;
        const sc = distToEn + crowd * 2.65 + stickyBonus;
        if (sc < bestScore) {
          bestScore = sc;
          target = en;
        }
      }
    }
    m.targetEnemyId = target ? target.id : null;

    // Assign at most 1 disciple per unlit obelisk when no enemy is aggressively close
    const targetDist = target ? Math.hypot(target.x - m.x, target.z - m.z) : Infinity;
    let assignedObelisk = -1;
    if (!bossAlive && this.bossCooldown <= 0.1 && targetDist > 4.2) {
      let bestObDist = Infinity;
      for (const spec of ABYSS_OBELISK_LOCAL) {
        if (this.obeliskLit[spec.id]) continue;
        const ox = this.cx + spec.x;
        const oz = this.cz + spec.z;
        const myDist = Math.hypot(ox - m.x, oz - m.z);
        const takenByCloserPeer = Array.from(this.squad.values()).some((peer) => {
          if (peer.vsIdx === m.vsIdx || peer.downT > 0) return false;
          if (peer.targetObeliskId === spec.id) return true;
          const pd = Math.hypot(ox - peer.x, oz - peer.z);
          return pd + 0.5 < myDist && (peer.deployWaitT || 0) <= 0;
        });
        if (!takenByCloserPeer && myDist < bestObDist) {
          bestObDist = myDist;
          assignedObelisk = spec.id;
        }
      }
    }
    m.targetObeliskId = assignedObelisk >= 0 ? assignedObelisk : null;

    if (assignedObelisk >= 0) {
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
          m.sealCd = 4.5;
        }
      } else {
        this.moveToward(m, ox, oz, aiMoveSpd, dt, {
          ignoreObeliskId: assignedObelisk,
        });
      }
      return;
    }

    if (target) {
      cs.combatSec = (cs.combatSec || 0) + dt;
      if (m.flankA == null) m.flankA = (m.vsIdx * 2.1) % (Math.PI * 2);
      if (!m.strafeDir) m.strafeDir = m.vsIdx % 2 === 0 ? 1 : -1;
      m.strafeT = (m.strafeT ?? 3.0) - dt;
      if (m.strafeT <= 0) {
        m.strafeDir = m.strafeDir === 1 ? -1 : 1;
        m.strafeT = randRange(2.6, 4.4);
      }

      const wProf = getWeaponCombatProfile(d, this.host.st.skins);
      const isRanged = wProf.isRanged;
      const desiredRange = reach + (target.isBoss ? 0.95 : 0.12);
      const flankRadius = Math.max(
        isRanged ? Math.max(1.85, reach * 0.85) : 1.05,
        Math.min(desiredRange - 0.1, isRanged ? reach * 0.9 : 1.55)
      ) + (target.isBoss ? 0.85 : 0);

      let goalX = target.x + Math.cos(m.flankA) * flankRadius;
      let goalZ = target.z + Math.sin(m.flankA) * flankRadius;
      const clampedGoal = this.clampToIsland(goalX, goalZ, 0.6);
      if (Math.hypot(clampedGoal.x - goalX, clampedGoal.z - goalZ) > 0.35) {
        // Rotate flank angle away from obstacle/rim if chosen spot is blocked
        m.flankA += m.strafeDir * dt * 1.45;
      }
      goalX = clampedGoal.x;
      goalZ = clampedGoal.z;

      const goalDist = Math.hypot(goalX - m.x, goalZ - m.z);
      if (targetDist > desiredRange || (goalDist > 0.55 && m.atkCd > 0.15)) {
        if (targetDist <= desiredRange + 0.65) {
          m.flankA += m.strafeDir * dt * (isRanged ? 0.22 : 0.16);
        }
        this.moveToward(m, goalX, goalZ, aiMoveSpd, dt);
      } else {
        const dec = Math.exp(-13 * dt);
        m.vx *= dec;
        m.vz *= dec;
        if (Math.hypot(m.vx, m.vz) < 0.02) {
          m.vx = 0;
          m.vz = 0;
        }
        m.yaw += clampAngleDiff(m.yaw, Math.atan2(target.x - m.x, target.z - m.z)) * Math.min(1, dt * 12);

        // AI Auto-Guard against imminent enemy strike / boss special
        const defProf = this.host.getDefenseProfile(d);
        if ((v.guardT || 0) <= 0 && (v.guardCd || 0) <= 0.05 && (m.swT || 0) <= 0) {
          const imminentThreat = this.enemies.some(
            (e) =>
              e.hp > 0 &&
              (e.stunT || 0) <= 0 &&
              Math.hypot(e.x - m.x, e.z - m.z) <= (e.isBoss ? 4.4 : 2.35) &&
              (e.atkCd <= 0.42 || (e.isBoss && e.specialCd <= 0.45))
          );
          if (imminentThreat && (d.hp < maxHp * 0.86 || target.isBoss || target.isElite)) {
            m.weaponHoldT = 3.0;
            v.guardDur = defProf.guardDur;
            v.guardT = defProf.guardDur;
            v.guardCdMax = defProf.guardCd;
            v.guardCd = defProf.guardCd;
            v.atkMove = { name: '🛡️ ตั้งท่าป้องกัน', t: defProf.guardDur, hv: false };
            if (v.av2) {
              v.av2.guardDur = defProf.guardDur;
              v.av2.guardT = defProf.guardDur;
              v.av2.guardCdMax = defProf.guardCd;
              v.av2.guardCd = defProf.guardCd;
              v.av2.guardDeflectT = 0;
            }
            if (visible && !this.host.isFar()) {
              const gCol = d.ln === 1 ? 0xffd24c : 0x6ce8ff;
              this.host.fx.guardBarrier(m.x, this.surfaceY, m.z, gCol, m.yaw, defProf.guardDur, `g:${m.vsIdx}`);
              this.host.sfx('guard_cast', m.x, m.z, { vol: 0.48, pitch: 1.05 });
            }
            return;
          }
        }
        if ((v.guardT || 0) > 0 && (m.swT || 0) <= 0) {
          v.atkMove = { name: '🛡️ ตั้งท่าป้องกัน', t: Math.max(0.25, v.guardT || 0.25), hv: false };
          if (visible && !this.host.isFar()) {
            this.host.fx.syncGuardBarrier(`g:${m.vsIdx}`, m.x, this.surfaceY, m.z);
          }
          return;
        }

        // Smart AI skill rotation (prioritizes emergency heal/shield & team buffs)
        if (d.ln >= 0) {
          const skills = getLineageSkills(d.ln).slice(1);
          const pickSi = this.pickAiAbyssSkillSlot(v, d, maxHp, skills, target);
          if (pickSi >= 0) {
            this.castDiscipleSkill(m, v, d, pickSi, visible);
            return;
          }
        }
        if (m.atkCd <= 0) {
          const wProfAi = getWeaponCombatProfile(d, this.host.st.skins);
          if ((m.chg || 0) >= atkSpd.chargeStacks && wProfAi.specialAttack) {
            this.performChargedAttack(m, v, d, desiredRange + 0.85, atkInterval * 1.15, visible);
          } else {
            const hitCount = this.performBasicAttack(m, v, d, desiredRange + 0.35, atkInterval, visible);
            if (hitCount > 0) {
              m.chg = Math.min(atkSpd.chargeStacks, (m.chg || 0) + 1);
            }
          }
        }
      }
      if (v.av2) {
        v.av2.swt = m.swT || 0;
        v.av2.swD = m.swD || Math.max(0.28, atkInterval);
        v.av2.cd = Math.max(0, m.atkCd - (m.swT || 0));
        v.av2.chg = m.chg || 0;
        v.av2.pendingCharge = !!m.pendingCharge;
      }
      return;
    }

    // Gentle out-of-combat roam + regen (pick well-spaced roam spots)
    d.hp = Math.min(maxHp, d.hp + maxHp * 0.03 * dt);
    m.roamT -= dt;
    const roamDist = Math.hypot(m.roamX - m.x, m.roamZ - m.z);
    if (m.roamT <= 0 || roamDist < 0.7) {
      let bestSpot = this.clampToIsland(m.x, m.z, 0.9);
      for (let attempt = 0; attempt < 8; attempt++) {
        const a = Math.random() * Math.PI * 2;
        const r = randRange(ABYSS_ALTAR_RADIUS + 1.4, ABYSS_PLAYABLE_RADIUS - 2.4);
        const cand = this.clampToIsland(this.cx + Math.cos(a) * r, this.cz + Math.sin(a) * r, 0.9);
        const crowded = Array.from(this.squad.values()).some(
          (peer) => peer.vsIdx !== m.vsIdx && Math.hypot(peer.roamX - cand.x, peer.roamZ - cand.z) < 2.4
        );
        bestSpot = cand;
        if (!crowded) break;
      }
      m.roamX = bestSpot.x;
      m.roamZ = bestSpot.z;
      m.roamT = 2.8 + Math.random() * 2.6;
    }
    this.moveToward(m, m.roamX, m.roamZ, aiMoveSpd * 0.68, dt);
  }

  private moveToward(
    m: AbyssSquadMember,
    tx: number,
    tz: number,
    speed: number,
    dt: number,
    opts?: { ignoreObeliskId?: number | null; ignoreChestId?: number | null }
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
    const steered = this.steerPath(m.x, m.z, tx, tz, 0.58, m, dt, {
      isSquad: true,
      selfVsIdx: m.vsIdx,
      ignoreObeliskId: opts?.ignoreObeliskId,
      ignoreChestId: opts?.ignoreChestId,
    });
    const approachRamp = Math.min(1, Math.max(0.32, d / 0.85));
    const targetSpd = speed * approachRamp * steered.yieldMul;
    const kv = 1 - Math.exp(-9.5 * dt);
    m.vx += (steered.ux * targetSpd - m.vx) * kv;
    m.vz += (steered.uz * targetSpd - m.vz) * kv;

    const prevX = m.x;
    const prevZ = m.z;
    const stepLen = Math.hypot(m.vx, m.vz) * dt;
    const rawX = stepLen > d && d > 1e-4 ? tx : m.x + m.vx * dt;
    const rawZ = stepLen > d && d > 1e-4 ? tz : m.z + m.vz * dt;
    const next = this.clampToIsland(rawX, rawZ, 0.58);
    m.x = next.x;
    m.z = next.z;
    const actualSpd = Math.hypot(m.x - prevX, m.z - prevZ) / Math.max(0.001, dt);
    const ty = Math.atan2(steered.ux, steered.uz);
    m.yaw += clampAngleDiff(m.yaw, ty) * Math.min(1, dt * 10);
    m.walkPhase += dt * (5.6 * Math.max(0.45, actualSpd));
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
      m.atkCd = interval;
      m.swingT = 1.0;
    }
    const nearest = this.getNearestEnemy(m.x, m.z);
    if (!preserveTiming && nearest && nearest.dist <= reach + 2.2) {
      m.yaw = Math.atan2(nearest.enemy.x - m.x, nearest.enemy.z - m.z);
    }
    const wProf = getWeaponCombatProfile(d, this.host.st.skins);
    const col =
      wProf.specialAttack.fxColor ||
      (d.ln >= 0 && LN[d.ln] ? LN[d.ln].c : 0xe2e8f0);
    if (visible && !this.host.isFar()) {
      this.host.fx.arc(
        m.x + Math.sin(m.yaw) * 0.55,
        this.surfaceY + 0.65,
        m.z + Math.cos(m.yaw) * 0.55,
        m.yaw,
        col,
        false,
        Math.min(1.6, reach * 0.72)
      );
      this.host.sfx('hit', m.x, m.z, { vol: 0.24, pitch: randRange(0.95, 1.15) });
    }

    const catPerk = getWeaponCategoryPerk(getDiscipleWeaponCategory(d));
    const teamAtkMul = this.hasActiveTeamAtkBuff() ? 1.28 : 1;
    const hulkBasicMul = (v.hulkFormT || 0) > 0 ? 1.25 : 1;
    const atk = this.host.getCombatAtk(d) * (wProf.dmgMul || 1) * catPerk.basicDmgMul * teamAtkMul * hulkBasicMul;
    const maxTargets = Math.max(catPerk.aoeMinTargets, (wProf.aoeTargets || 1) + catPerk.aoeExtraTargets);
    const candidates = this.enemies
      .filter((e) => e.hp > 0 && Math.hypot(e.x - m.x, e.z - m.z) <= reach + (e.isBoss ? 1.15 : 0.55))
      .sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z))
      .slice(0, maxTargets);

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
        (wProf.critBonus || 0) + catPerk.critBonus,
        { armorPenPct: catPerk.armorPenPct, critMulAdd: catPerk.critDmgAdd }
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
        if (mem.downT > 0) continue;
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
      m.atkCd = interval;
      m.swingT = 1.0;
    }
    m.chg = 0;
    m.pendingCharge = false;
    const nearest = this.getNearestEnemy(m.x, m.z);
    if (!preserveTiming && nearest && nearest.dist <= reach + 2.4) {
      m.yaw = Math.atan2(nearest.enemy.x - m.x, nearest.enemy.z - m.z);
    }
    const wProf = getWeaponCombatProfile(d, this.host.st.skins);
    const catPerk = getWeaponCategoryPerk(getDiscipleWeaponCategory(d));
    const spec = wProf.specialAttack;
    const col = spec.fxColor || (d.ln >= 0 && LN[d.ln] ? LN[d.ln].c : 0xfbbf24);
    const tx = m.x + Math.sin(m.yaw) * 1.15;
    const tz = m.z + Math.cos(m.yaw) * 1.15;

    if (visible && !this.host.isFar()) {
      this.host.fx.arc(
        m.x + Math.sin(m.yaw) * 0.65,
        this.surfaceY + 0.72,
        m.z + Math.cos(m.yaw) * 0.65,
        m.yaw,
        col,
        true,
        Math.min(2.35, reach * 0.88)
      );
      this.host.fx.wave(tx, tz, col, Math.min(3.4, reach * 0.92), this.surfaceY + 0.14);
      this.host.fx.burst(tx, this.surfaceY + 0.75, tz, col, 14, 2.5, 0.085);
      this.host.pop(m.x, m.z, `${spec.icon} ${spec.name}!`);
      this.host.sfx('lvl', m.x, m.z, { vol: 0.44, pitch: 1.14 });
    }

    const teamAtkMul = this.hasActiveTeamAtkBuff() ? 1.28 : 1;
    const atk =
      this.host.getCombatAtk(d) *
      (wProf.dmgMul || 1) *
      catPerk.basicDmgMul *
      teamAtkMul *
      Math.max(1.6, spec.mul || 1.75);
    const maxTargets = Math.max(3, (wProf.aoeTargets || 1) + 2 + catPerk.aoeExtraTargets);
    const candidates = this.enemies
      .filter((e) => e.hp > 0 && Math.hypot(e.x - m.x, e.z - m.z) <= reach + (e.isBoss ? 1.35 : 0.75))
      .sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z))
      .slice(0, maxTargets);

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
        0.22 + (wProf.critBonus || 0) + catPerk.critBonus,
        {
          guaranteeCrit: !!spec.guaranteeCrit,
          armorPenPct: Math.min(0.8, catPerk.armorPenPct + 0.25),
          critMulAdd: catPerk.critDmgAdd,
        }
      );
    }

    const mhp = this.host.maxHpOf(d);
    const sustainPct = Math.max(spec.selfHealPct || wProf.selfHealPct || 0, 0.04);
    const healAmt = Math.max(1, Math.round(mhp * sustainPct * catPerk.healMul));
    d.hp = Math.min(mhp, d.hp + healAmt);
    if (d.cStats) d.cStats.heal += healAmt;

    if (spec.teamHealPct) {
      const vs = this.host.getVillagers();
      for (const mem of this.squad.values()) {
        if (mem.downT > 0) continue;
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
        if (mem.downT > 0) continue;
        const mv = vs[mem.vsIdx];
        if (mv?.sx) mv.teamAtkBuffT = Math.max(mv.teamAtkBuffT || 0, spec.teamAtkBuffSec);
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
    const cds = v.skCds || [0, 0, 0];
    const canUse = (idx: number) => Boolean(skills[idx] && d.lv >= skills[idx].unlockLv && (cds[idx] || 0) <= 0.05);
    const selfHpPct = d.hp / Math.max(1, selfMaxHp);
    const vs = this.host.getVillagers();
    let minTeamHpPct = selfHpPct;
    for (const mem of this.squad.values()) {
      if (mem.downT > 0) continue;
      const mv = vs[mem.vsIdx];
      if (!mv?.sx) continue;
      const ratio = mv.sx.hp / Math.max(1, this.host.maxHpOf(mv.sx));
      if (ratio < minTeamHpPct) minTeamHpPct = ratio;
    }

    if (minTeamHpPct < 0.72 || selfHpPct < 0.65) {
      if (canUse(2)) {
        const ult = skills[2];
        if (
          (minTeamHpPct < 0.58 && ((ult.teamHealPct || 0) > 0 || ult.teamShield)) ||
          (selfHpPct < 0.45 && ((ult.selfHealPct || 0) > 0 || (ult.berserkImmuneSec || 0) > 0))
        ) {
          return 2;
        }
      }
      for (const idx of [1, 0]) {
        if (!canUse(idx)) continue;
        const sk = skills[idx];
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
      for (const idx of [1, 0]) {
        const sk = skills[idx];
        if (canUse(idx) && ((sk.teamAtkBuffSec || 0) > 0 || (sk.teamHaste && (sk.hastePct || 0) > 0))) {
          return idx;
        }
      }
    }

    if (canUse(2)) {
      const ult = skills[2];
      const isMajorTeamHeal = (ult.teamHealPct || 0) >= 0.2;
      if (!isMajorTeamHeal || minTeamHpPct < 0.86 || target.isBoss) {
        return 2;
      }
    }

    for (const idx of [1, 0]) {
      if (canUse(idx)) return idx;
    }
    return -1;
  }

  private castDiscipleSkill(
    m: AbyssSquadMember,
    v: VillagerEntity,
    d: DiscipleData,
    slotIdx: number,
    visible: boolean
  ): number {
    const skills = getLineageSkills(d.ln).slice(1);
    const sk = skills[slotIdx];
    if (!sk) return 0;
    const atkSpd = getDiscipleAttackSpeed(d);
    if (!v.skCds) v.skCds = [0, 0, 0];
    if ((v.skCds[slotIdx] || 0) <= 0.05) {
      v.skCds[slotIdx] = Math.max(2.0, sk.cd * Math.max(0.52, Math.min(1.25, atkSpd.skillCdScale)));
    }
    if ((m.swT || 0) <= 0) {
      m.swingT = 1.0;
      m.atkCd = Math.max(m.atkCd, 0.32);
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

    const nearest = this.getNearestEnemy(m.x, m.z);
    if (nearest) {
      m.yaw = Math.atan2(nearest.enemy.x - m.x, nearest.enemy.z - m.z);
    }
    const cx = nearest && nearest.dist <= 5.5 ? nearest.enemy.x : m.x + Math.sin(m.yaw) * 1.4;
    const cz = nearest && nearest.dist <= 5.5 ? nearest.enemy.z : m.z + Math.cos(m.yaw) * 1.4;

    if (visible) {
      this.host.fx.wave(cx, cz, col, aoeR, this.surfaceY + 0.14);
      if (slotIdx === 2) {
        this.host.fx.beam(cx, this.surfaceY, cz, col, 0.52, 10, 0.55);
        this.host.onShake(0.18);
      }
      this.host.sfx('lvl', cx, cz, { vol: slotIdx === 2 ? 0.45 : 0.28, pitch: 1.0 + slotIdx * 0.12 });
    }

    // Utility: Self Heal, Team Heal, Shield, ATK Buff, Regen, Haste, Dodge, Reflect, Immune, CD Refund, Transform
    const activeMembers = Array.from(this.squad.values()).filter((mem) => mem.downT <= 0 && vs[mem.vsIdx]?.sx);
    if (sk.selfHealPct) {
      const healAmt = Math.max(1, Math.round(mhp * sk.selfHealPct * catPerk.healMul));
      const actualHeal = Math.min(Math.max(0, mhp - d.hp), healAmt);
      d.hp = Math.min(mhp, d.hp + healAmt);
      if (d.cStats && actualHeal > 0) d.cStats.heal += actualHeal;
      if (visible && !this.host.isFar()) this.host.pop(m.x, m.z, `💚+${healAmt}`);
    }
    if (sk.teamHealPct) {
      let totalHealed = 0;
      for (const mem of activeMembers) {
        const mv = vs[mem.vsIdx];
        if (!mv?.sx) continue;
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
        for (const mem of activeMembers) {
          const mv = vs[mem.vsIdx];
          if (mv) mv.shieldT = Math.max(mv.shieldT || 0, sk.shieldSec);
        }
        v.shieldT = Math.max(v.shieldT || 0, sk.shieldSec);
        if (visible && !this.host.isFar()) this.host.pop(m.x, m.z, '🛡️ เกราะปราณทั้งทีม!');
      } else {
        v.shieldT = Math.max(v.shieldT || 0, sk.shieldSec);
        if (visible && !this.host.isFar()) this.host.pop(m.x, m.z, '🛡️ เกราะกายา');
      }
    }
    if (sk.teamAtkBuffSec) {
      for (const mem of activeMembers) {
        const mv = vs[mem.vsIdx];
        if (mv) mv.teamAtkBuffT = Math.max(mv.teamAtkBuffT || 0, sk.teamAtkBuffSec);
      }
      v.teamAtkBuffT = Math.max(v.teamAtkBuffT || 0, sk.teamAtkBuffSec);
      if (visible && !this.host.isFar()) this.host.pop(m.x, m.z, '🔥 บัฟทีม +28%');
    }
    if (sk.regenPct && sk.regenSec) {
      const regenTargets = sk.teamRegen ? activeMembers.map((mem) => vs[mem.vsIdx]).filter(Boolean) : [v];
      for (const rv of regenTargets) {
        if (!rv?.sx) continue;
        rv.regenT = Math.max(rv.regenT || 0, sk.regenSec);
        rv.regenPerSec = Math.max(rv.regenPerSec || 0, this.host.maxHpOf(rv.sx) * sk.regenPct * catPerk.healMul);
      }
      if (visible && !this.host.isFar()) {
        this.host.pop(m.x, m.z, sk.teamRegen ? '🌿 ฟื้นฟูทีมต่อเนื่อง!' : '🌿 ฟื้นฟูต่อเนื่อง!');
      }
    }
    if (sk.hastePct && sk.hasteSec) {
      const hasteTargets = sk.teamHaste ? activeMembers.map((mem) => vs[mem.vsIdx]).filter(Boolean) : [v];
      for (const hv of hasteTargets) {
        if (!hv?.sx) continue;
        hv.hasteT = Math.max(hv.hasteT || 0, sk.hasteSec);
        hv.hastePct = Math.max(hv.hastePct || 0, sk.hastePct);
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
    if (sk.reflectPct && sk.reflectSec) {
      v.reflectT = Math.max(v.reflectT || 0, sk.reflectSec);
      v.reflectPct = Math.max(v.reflectPct || 0, sk.reflectPct);
      if (visible && !this.host.isFar()) this.host.pop(m.x, m.z, `🪞 สะท้อน ${Math.round(sk.reflectPct * 100)}%`);
    }
    if (sk.berserkImmuneSec) {
      v.berserkImmuneT = Math.max(v.berserkImmuneT || 0, sk.berserkImmuneSec);
      if (visible && !this.host.isFar()) this.host.pop(m.x, m.z, '🔥 อมตะคลั่ง!');
    }
    if (sk.cdRefundAllPct) {
      for (const mem of activeMembers) {
        const mv = vs[mem.vsIdx];
        if (!mv?.skCds) continue;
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

    const extraCrit = (sk.critBonus || 0) + (wProf.critBonus || 0) * 0.5 + catPerk.critBonus;
    const targets = this.enemies.filter(
      (e) => e.hp > 0 && Math.hypot(e.x - cx, e.z - cz) <= aoeR + (e.isBoss ? 0.9 : 0.2)
    );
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
      en.vx = 0;
      en.vz = 0;
      return;
    }

    const def = ABYSS_MONSTERS[en.kind];
    const weakenMul = (en.weakenT || 0) > 0 ? Math.max(0.45, 1 - (en.weakenPct || 0)) : 1;

    // Find closest living squad member
    let target: AbyssSquadMember | null = null;
    let targetD = Infinity;
    for (const m of this.squad.values()) {
      if (m.downT > 0) continue;
      const d = Math.hypot(m.x - en.x, m.z - en.z);
      if (d < targetD) {
        targetD = d;
        target = m;
      }
    }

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
        } else if (en.kind === 'eclipse_sovereign') {
          en.specialCd = 8.5;
          en.shieldT = 3.2;
          en.swingT = 1.0;
          if (visible) {
            this.host.fx.wave(en.x, en.z, 0xf43f5e, 5.2, this.surfaceY + 0.15);
            this.host.onShake(0.28);
          }
          for (const m of this.squad.values()) {
            if (m.downT > 0) continue;
            if (Math.hypot(m.x - en.x, m.z - en.z) <= 5.2) {
              this.damageDisciple(m, vs[m.vsIdx], en.atk * 1.15 * weakenMul, visible, en);
            }
          }
        }
      }

      if (targetD > def.atkRange) {
        const steered = this.steerPath(en.x, en.z, target.x, target.z, en.isBoss ? 1.15 : 0.7, en, dt, {
          selfEnemyId: en.id,
        });
        const gap = Math.max(0, targetD - def.atkRange * 0.85);
        const approachRamp = Math.min(1, Math.max(0.35, gap / 0.8));
        const tgtSpd = def.moveSpeed * approachRamp;
        const kv = 1 - Math.exp(-8.5 * dt);
        en.vx += (steered.ux * tgtSpd - en.vx) * kv;
        en.vz += (steered.uz * tgtSpd - en.vz) * kv;
        const next = this.clampToIsland(
          en.x + en.vx * dt,
          en.z + en.vz * dt,
          en.isBoss ? 1.15 : 0.7
        );
        en.x = next.x;
        en.z = next.z;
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
          en.atkCd = def.atkCd;
          en.swingT = 1.0;
          if (visible && !this.host.isFar()) {
            if (en.kind === 'lantern_wraith') {
              this.host.fx.bolt(
                en.x,
                this.surfaceY + 1.1,
                en.z,
                target.x,
                this.surfaceY + 0.45,
                target.z,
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
          const isWyvernCrit = en.kind === 'ember_wyvern' && Math.random() < 0.25;
          this.damageDisciple(target, vs[target.vsIdx], en.atk * (isWyvernCrit ? 1.4 : 1.0) * weakenMul, visible, en);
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
    const clampedGoal = this.clampToIsland(patrolGoalX, patrolGoalZ, en.isBoss ? 1.15 : 0.85);
    const steered = this.steerPath(en.x, en.z, clampedGoal.x, clampedGoal.z, en.isBoss ? 1.15 : 0.72, en, dt, {
      selfEnemyId: en.id,
    });
    const patrolSpd = def.moveSpeed * 0.4;
    const kv = 1 - Math.exp(-7 * dt);
    en.vx += (steered.ux * patrolSpd - en.vx) * kv;
    en.vz += (steered.uz * patrolSpd - en.vz) * kv;
    const clamped = this.clampToIsland(
      en.x + en.vx * dt,
      en.z + en.vz * dt,
      en.isBoss ? 1.15 : 0.85
    );
    en.x = clamped.x;
    en.z = clamped.z;
    if (Math.hypot(en.vx, en.vz) > 0.08) {
      en.yaw += clampAngleDiff(en.yaw, Math.atan2(en.vx, en.vz)) * Math.min(1, dt * 5);
    }
  }

  private resolveEntitySeparation(mc: ManualControlState): void {
    const squadArr = Array.from(this.squad.values()).filter((m) => m.downT <= 0);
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
      for (const m of squadArr) {
        const c = this.clampToIsland(m.x, m.z, 0.58);
        m.x = c.x;
        m.z = c.z;
      }
      for (const en of this.enemies) {
        if (en.hp <= 0) continue;
        const c = this.clampToIsland(en.x, en.z, en.isBoss ? 1.15 : 0.7);
        en.x = c.x;
        en.z = c.z;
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
    if (!v || !d || m.downT > 0 || d.hp <= 0) return;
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
    const dodgeChance = Math.min(0.75, defProf.dodgeChance + ((v.dodgeBuffT || 0) > 0 ? v.dodgeBuffPct || 0 : 0));
    if (Math.random() < dodgeChance) {
      if (v.av2) v.av2.dodgeT = 0.24;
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

  private animateDiscipleRig(
    rig: AvatarRig,
    m: AbyssSquadMember,
    time: number,
    jumpY: number,
    isManual = false,
    v?: VillagerEntity,
    mc?: ManualControlState,
    dt = 0.016
  ): void {
    const spd = Math.hypot(m.vx, m.vz);
    const moving = spd > 0.12;
    const targetBlend = moving && jumpY <= 0.05 ? Math.min(1, spd / 0.65) : 0;
    m.walkBlend = (m.walkBlend || 0) + (targetBlend - (m.walkBlend || 0)) * (1 - Math.exp(-12 * Math.max(0.008, dt)));
    const wb = m.walkBlend || 0;
    const isGuard = (v?.guardT || 0) > 0;
    const showWeapon =
      m.downT <= 0 &&
      (!isManual || (m.swT || 0) > 0 || isGuard || (m.weaponHoldT || 0) > 0);
    if (rig.sw) rig.sw.visible = showWeapon;
    if (rig.swL) rig.swL.visible = showWeapon;

    if (m.downT > 0) {
      if (rig.body) {
        rig.body.position.y = -0.32;
        rig.body.rotation.set(0.52, 0, 0);
      }
      rig.grp.rotation.z = 0;
      rig.leg[0].rotation.set(-0.9, 0, 0);
      rig.leg[1].rotation.set(0.7, 0, 0);
      rig.arm[0].rotation.set(-0.3, 0, 0);
      rig.arm[1].rotation.set(-0.3, 0, 0);
      return;
    }

    const stride = jumpY <= 0.05 ? Math.sin(m.walkPhase) * 0.68 * wb : 0;
    const idleBreath = Math.sin(time * 2.1 + m.vsIdx * 1.3) * 0.02 * (1 - wb);
    const pose: ManualMotionPoseTarget & { swy: number; swz: number } = {
      lx: stride,
      rx: -stride,
      lz0: 0,
      lz1: 0,
      a0: -stride * 0.65,
      a1: stride * 0.65,
      az0: -0.08,
      az1: 0.08,
      ay0: 0,
      ay1: 0,
      ea0: moving ? -0.28 : -0.14,
      ea1: moving ? -0.28 : -0.14,
      ln: 0.12 * wb + (0.02 + idleBreath) * (1 - wb),
      tw: 0,
      y: Math.abs(stride) * 0.045 + Math.sin(time * 2.6 + m.vsIdx) * 0.014 * (1 - wb),
      wr: 1.08,
      swy: 0,
      swz: 0,
    };

    let capeFlare = moving ? 0.22 : 0.06;
    let airRollZ = 0;

    if (isManual && mc && mc.dashT > 0 && (m.swT || 0) <= 0.005) {
      const dashU = Math.min(
        1,
        Math.max(0, 1 - mc.dashT / Math.max(0.05, mc.dashDur || MANUAL_DASH_DURATION))
      );
      const dashRes = evalManualDashPose(dashU, pose);
      capeFlare = dashRes.capeFlare;
    } else if (isManual && mc && (jumpY > 0.005 || mc.jumpT > 0)) {
      const airRes = evalManualAirPose(
        {
          airTime: time,
          jumpCount: mc.jumpCount,
          jumpPhaseT: mc.jumpPhaseT,
          jumpVy: mc.jumpVy,
          gliding: mc.gliding,
          glideBlend: mc.glideBlend,
          mvI: moving || Math.hypot(mc.moveX, mc.moveZ) > 0.06,
          applyArms: (m.swT || 0) <= 0.005,
          glideBank: mc.glideBank,
          glideAirSpeed: mc.glideAirSpeed,
          glideOpenT: mc.glideOpenT,
        },
        pose
      );
      capeFlare = airRes.capeFlare;
      airRollZ = airRes.rz;
    }

    if (m.swingT > 0) {
      const swing = Math.sin(m.swingT * Math.PI);
      const isChargedOrSkill =
        !!m.pendingCharge || (m.pendingSkillIdx != null && m.pendingSkillIdx >= 0);
      const dir = (m.comboStep || 1) === 2 ? -1 : 1;
      const keepWalkLegs = isManual && moving && jumpY <= 0.005;
      const walkLx = pose.lx;
      const walkRx = pose.rx;
      pose.ln = Math.max(pose.ln, swing * (isChargedOrSkill ? 0.34 : 0.24));
      pose.tw = (isChargedOrSkill ? 0.56 : 0.38) * swing * dir;
      pose.a0 = -0.58 - swing * 0.48;
      pose.a1 = -0.45 - swing * (isChargedOrSkill ? 1.55 : 1.25);
      pose.az0 = 0.24 * swing;
      pose.az1 = -0.28 * swing * dir;
      pose.ea0 = -0.45 - swing * 0.32;
      pose.ea1 = -0.28 - swing * 0.25;
      pose.wr = 1.05 + swing * (isChargedOrSkill ? 0.72 : 0.48);
      pose.swy = 0.42 * swing * dir;
      pose.swz = -0.35 * swing * dir;
      capeFlare = Math.max(capeFlare, isChargedOrSkill ? 0.42 : 0.26);
      if (keepWalkLegs) {
        pose.lx = walkLx;
        pose.rx = walkRx;
      }
    } else if (isGuard) {
      const deflect = (v?.av2?.guardDeflectT || 0) > 0
        ? Math.sin(Math.min(1, (v?.av2?.guardDeflectT || 0) / 0.28) * Math.PI)
        : 0;
      const walkLx = pose.lx;
      const walkRx = pose.rx;
      pose.tw = 0.34 - deflect * 0.24;
      pose.ln = 0.12 - deflect * 0.18;
      pose.y = -0.07 - deflect * 0.03;
      pose.a0 = -0.88 - deflect * 0.14;
      pose.a1 = -1.12 - deflect * 0.2;
      pose.az0 = 0.38;
      pose.az1 = -0.52 + deflect * 0.25;
      pose.ay0 = 0.26;
      pose.ay1 = -0.24;
      pose.ea0 = -0.42;
      pose.ea1 = -0.32;
      pose.wr = 1.42;
      pose.swy = 0.58 - deflect * 0.2;
      pose.swz = 0.45 + deflect * 0.18;
      capeFlare = Math.max(capeFlare, 0.24 + deflect * 0.24);
      if (moving && jumpY <= 0.005) {
        pose.lx = walkLx;
        pose.rx = walkRx;
      }
    }

    rig.grp.rotation.z = airRollZ;
    rig.leg[0].rotation.set(pose.lx, 0, pose.lz0 || 0);
    rig.leg[1].rotation.set(pose.rx, 0, pose.lz1 || 0);
    rig.arm[0].rotation.set(pose.a0, pose.ay0 || 0, pose.az0 || 0);
    rig.arm[1].rotation.set(pose.a1, pose.ay1 || 0, pose.az1 || 0);
    if (rig.forearm?.[0]) rig.forearm[0].rotation.set(pose.ea0 || 0, 0, 0);
    if (rig.forearm?.[1]) rig.forearm[1].rotation.set(pose.ea1 || 0, 0, 0);
    if (rig.sw) rig.sw.rotation.set(pose.wr ?? 1.08, pose.swy || 0, pose.swz || 0);
    if (rig.swL) rig.swL.rotation.set(pose.wr ?? 1.08, -(pose.swy || 0), -(pose.swz || 0));
    if (rig.body) {
      rig.body.rotation.set(pose.ln, pose.tw || 0, 0);
      rig.body.position.y = Math.max(pose.y, computeAvatarMinBodyY(pose.ln, pose.lx, pose.rx, !!rig.master));
    }
    if (rig.cp) {
      rig.cpk = (rig.cpk || 0) + (capeFlare - (rig.cpk || 0)) * Math.min(1, Math.max(0.01, dt) * 7);
      rig.cp.rotation.x = 0.1 + rig.cpk + Math.sin(time * (moving ? 5.6 : 1.7) + m.vsIdx) * 0.04;
    }
    if (rig.blob) {
      rig.blob.visible = true;
      rig.blob.position.y = 0.014 - jumpY / 0.37;
      rig.blob.scale.setScalar(0.84 * Math.max(0.3, 1 - jumpY * 0.35));
    }
  }

  public getSnapshot(): AbyssHudSnapshot {
    const st = this.state;
    const ph = ABYSS_PHASES[this.phaseIdx] ?? ABYSS_PHASES[0];
    const boss = this.enemies.find((e) => e.isBoss && e.hp > 0);
    const mobAlive = this.enemies.filter((e) => !e.isBoss && e.hp > 0).length;
    const sealsLit = this.obeliskLit.filter(Boolean).length;
    return {
      depth: st.depth,
      maxDepth: st.maxDepth,
      autoDepth: st.autoDepth,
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
    this.clearEnemies();
    this.host.scene.remove(this.enemyGroup);
    this.isle.dispose();
  }
}
