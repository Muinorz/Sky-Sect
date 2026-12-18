import * as THREE from 'three';
import type {
  AbyssMonsterKind,
  AbyssPhaseId,
  AbyssRelicId,
  AbyssSaveState,
  AvatarRig,
  DiscipleData,
  GearItem,
  SectState,
  SkillSlotKey,
  VillagerEntity,
} from '../types/game';
import {
  ABYSS_ALTAR_RADIUS,
  ABYSS_CHEST_SLOTS,
  ABYSS_EXCHANGES,
  ABYSS_GRADES,
  ABYSS_ISLE_POS,
  ABYSS_ISLE_SURFACE_Y,
  ABYSS_MAX_MOBS,
  ABYSS_MAX_SQUAD,
  ABYSS_MOB_POOL,
  ABYSS_MONSTERS,
  ABYSS_OBELISK_COUNT,
  ABYSS_OBELISK_LOCAL,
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
import { getLineageSkills, LN } from './constants';
import {
  evalManualDashSpeedMul,
  getDiscipleAttackRange,
  getDiscipleAttackSpeed,
  getDiscipleMoveSpeed,
  getWeaponCombatProfile,
  MANUAL_DASH_DURATION,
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
  type AbyssMonsterRig,
  type EclipseIsleHandle,
} from './models/abyssIsle';
import { disposeNonSharedSubtree } from './materials';
import type { FxSystem } from './models/fx';
import type { ManualControlState } from './world';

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
  scale: number;
  seed: number;
  mesh: THREE.Group;
  rig: AbyssMonsterRig;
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

  private seedInitialEntities(): void {
    this.clearEnemies();
    for (let i = 0; i < 6; i++) {
      this.spawnMob();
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

  private clearEnemies(): void {
    for (const en of this.enemies) {
      this.enemyGroup.remove(en.mesh);
      disposeNonSharedSubtree(en.mesh);
    }
    this.enemies.length = 0;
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
      const ang = Math.PI / 2 + (i - (saved.length - 1) * 0.5) * 0.34;
      const r = 6.2 + (i % 2) * 1.1;
      const res = this.deployDisciple(idx, this.cx + Math.cos(ang) * r, this.cz + Math.sin(ang) * r, true);
      if (res.ok) valid.push(idx);
    }
    // Also attach any disciple whose saved d.st was already 'abyss'
    for (let idx = 0; idx < vs.length; idx++) {
      const v = vs[idx];
      if (!v || v.wk || !v.sx || v.sx.st !== 'abyss') continue;
      if (this.squad.has(idx)) continue;
      if (this.squad.size < ABYSS_MAX_SQUAD && !v.sx.ko && !this.host.isRitualLocked(v)) {
        const ang = Math.PI / 2 + randRange(-0.9, 0.9);
        const res = this.deployDisciple(idx, this.cx + Math.cos(ang) * 6.5, this.cz + Math.sin(ang) * 6.5, true);
        if (res.ok) valid.push(idx);
      } else {
        this.host.returnToSectHome(idx);
      }
    }
    this.state.squadIndices = Array.from(new Set(valid)).slice(0, ABYSS_MAX_SQUAD);
  }

  public syncSavedSquadIndices(): void {
    this.state.squadIndices = Array.from(this.squad.keys()).slice(0, ABYSS_MAX_SQUAD);
  }

  public clampToIsland(x: number, z: number, pad = 0.55): { x: number; z: number } {
    let lx = x - this.cx;
    let lz = z - this.cz;
    const maxR = ABYSS_PLAYABLE_RADIUS - pad;
    const r = Math.hypot(lx, lz);
    if (r > maxR && r > 1e-4) {
      lx = (lx / r) * maxR;
      lz = (lz / r) * maxR;
    }
    // Gentle push outside obelisk stone shafts
    for (let i = 0; i < ABYSS_OBELISK_LOCAL.length; i++) {
      const ob = ABYSS_OBELISK_LOCAL[i];
      const dx = lx - ob.x;
      const dz = lz - ob.z;
      const d = Math.hypot(dx, dz);
      const minD = 1.05 + pad * 0.4;
      if (d < minD) {
        const ang = d > 1e-4 ? Math.atan2(dz, dx) : i * 2.1;
        lx = ob.x + Math.cos(ang) * minD;
        lz = ob.z + Math.sin(ang) * minD;
      }
    }
    // Gentle push outside central altar inner core
    const ar = Math.hypot(lx, lz);
    const minAltar = 1.15;
    if (ar < minAltar) {
      const ang = ar > 1e-4 ? Math.atan2(lz, lx) : Math.PI / 2;
      lx = Math.cos(ang) * minAltar;
      lz = Math.sin(ang) * minAltar;
    }
    return { x: this.cx + lx, z: this.cz + lz };
  }

  public deployDisciple(
    vsIdx: number,
    prefX?: number,
    prefZ?: number,
    silent = false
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
    const ang = Math.PI / 2 + (slot - 2.5) * 0.28 + randRange(-0.1, 0.1);
    const dist = 6.2 + (slot % 2) * 1.15;
    const clamped = this.clampToIsland(
      prefX ?? this.cx + Math.cos(ang) * dist,
      prefZ ?? this.cz + Math.sin(ang) * dist
    );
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
      downT: 0,
      roamX: clamped.x,
      roamZ: clamped.z,
      roamT: 0.5 + Math.random() * 1.5,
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
      const res = this.deployDisciple(c.idx, undefined, undefined, true);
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
    this.seedInitialEntities();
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
    const bx = this.cx + Math.cos(ang) * 3.15;
    const bz = this.cz + Math.sin(ang) * 3.15;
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
      const forceSlot = Math.random() < 0.55 ? 'weapon' : 'armor';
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
      const forceSlot = Math.random() < 0.58 ? 'weapon' : 'armor';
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

  private spawnMob(): void {
    const nonBossCount = this.enemies.filter((e) => !e.isBoss).length;
    if (nonBossCount >= ABYSS_MAX_MOBS) return;
    const kind = ABYSS_MOB_POOL[Math.floor(Math.random() * ABYSS_MOB_POOL.length)];
    const grade = rollAbyssMobGrade(this.state.depth, this.getPhaseId());
    const ang = Math.random() * Math.PI * 2;
    const rad = randRange(ABYSS_ALTAR_RADIUS + 2.2, ABYSS_PLAYABLE_RADIUS - 2.1);
    const pos = this.clampToIsland(this.cx + Math.cos(ang) * rad, this.cz + Math.sin(ang) * rad, 0.9);
    this.spawnEnemy(kind, grade, pos.x, pos.z);
  }

  private spawnEnemy(kind: AbyssMonsterKind, grade: AbyssMobGrade, x: number, z: number): AbyssEnemyRuntime {
    const def = ABYSS_MONSTERS[kind];
    const gm = def.isBoss ? ABYSS_GRADES.normal : ABYSS_GRADES[grade];
    const stats = computeAbyssEnemyStats(kind, grade, this.state.depth, this.getPhaseId());
    const isElite = !def.isBoss && gm.isElite;
    const accent =
      grade === 'brutal' ? 0xf43f5e : grade === 'fierce' ? 0xf59e0b : def.accentHex;
    const { root, rig } = buildAbyssMonsterMesh(kind, accent, isElite || def.isBoss);
    const scale = def.baseScale * gm.scaleMul;
    root.scale.setScalar(scale);
    root.position.set(x, this.surfaceY, z);
    const yaw = Math.random() * Math.PI * 2;
    root.rotation.y = yaw;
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
    extraCritChance = 0
  ): void {
    if (en.hp <= 0) return;
    const critInfo = this.getCritBonus();
    const isCrit = Math.random() < Math.min(0.95, 0.1 + critInfo.chance + extraCritChance);
    const mitigation = 100 / (100 + Math.max(0, en.def * 0.72));
    const shieldMul = en.shieldT > 0 ? 0.55 : 1;
    const finalDmg = Math.max(1, Math.round(rawDmg * mitigation * shieldMul * (isCrit ? critInfo.dmgMul : 1)));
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
    }
  }

  private onEnemyKilled(en: AbyssEnemyRuntime, killerV: VillagerEntity | null, visible: boolean): void {
    const idx = this.enemies.indexOf(en);
    if (idx >= 0) this.enemies.splice(idx, 1);
    this.enemyGroup.remove(en.mesh);
    disposeNonSharedSubtree(en.mesh);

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
    const vs = this.host.getVillagers();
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
      this.host.fx.burst(
        en.x,
        this.surfaceY + (en.isBoss ? 1.8 : 0.8),
        en.z,
        ABYSS_MONSTERS[en.kind].accentHex,
        en.isBoss ? 26 : 10,
        en.isBoss ? 3.8 : 1.9,
        en.isBoss ? 0.11 : 0.065
      );
      this.host.pop(en.x, en.z, `+${shards}💎 +${coins}🪙`);
      this.host.sfx(en.isBoss ? 'lvl' : 'hit', en.x, en.z, { vol: en.isBoss ? 0.65 : 0.32 });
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
        forceSlot: Math.random() < 0.55 ? 'weapon' : 'armor',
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
          forceSlot: Math.random() < 0.5 ? 'weapon' : 'armor',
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
    }

    // 5. Update 3D Visuals when visible (or hide rigs cleanly when hidden)
    if (visible) {
      this.isle.update(safeDt, time, this.getPhaseId(), this.obeliskLit, this.activeChests, bossAlive, perfLow);
      for (const en of this.enemies) {
        en.mesh.visible = true;
        en.mesh.position.set(en.x, this.surfaceY, en.z);
        en.mesh.rotation.y = en.yaw;
        const spd = Math.hypot(en.vx, en.vz);
        animateAbyssMonster(en.rig, time, en.seed, spd, en.swingT, en.hurtT, en.shieldT > 0);
      }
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
          this.animateDiscipleRig(rig, m, time, jumpY, isManual, v);
        }
      }
    }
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

    const baseMoveSpd = 3.25 * getDiscipleMoveSpeed(d).totalMul;
    const atkSpd = getDiscipleAttackSpeed(d);
    const atkInterval = Math.max(0.42, 1 / Math.max(0.45, atkSpd.hitsPerSec));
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
          } else {
            const isHeavyCombo = (m.comboStep || 1) >= 3;
            const hitCount = this.performBasicAttack(m, v, d, reach, m.swD || atkInterval, visible, true);
            if (hitCount > 0) {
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
          mc.combatPhase = 'idle';
          mc.lateRecoveryCancel = false;
        }
      } else {
        mc.combatPhase = 'idle';
        mc.lateRecoveryCancel = false;
      }

      if (dashActive) {
        mc.turnLagT = 0;
        const dashU = Math.min(
          1,
          Math.max(0, 1 - mc.dashT / Math.max(0.05, mc.dashDur || MANUAL_DASH_DURATION))
        );
        const dashMul = evalManualDashSpeedMul(dashU);
        m.vx = mc.dashVx * dashMul;
        m.vz = mc.dashVz * dashMul;
      } else {
        const stillSwinging = (m.swT || 0) > 0.005;
        const inActiveLunge = stillSwinging && mc.combatPhase === 'active';
        const isCombatLocked = stillSwinging && mc.combatPhase !== 'active';
        const guardMul = (v.guardT || 0) > 0 ? 0.45 : 1;
        const moved = stepWeightedIsometricMovement({
          vx: m.vx,
          vz: m.vz,
          inputX: inActiveLunge ? 0 : mc.moveX,
          inputZ: inActiveLunge ? 0 : mc.moveZ,
          maxSpeed: baseMoveSpd * guardMul,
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
          m.walkPhase += heroDt * spd * 3.1;
        }
      }

      // Guard request (executes once not locked in swing)
      if (mc.reqGuardT > 0 && (m.swT || 0) <= 0 && (v.guardCd || 0) <= 0.05 && (v.guardT || 0) <= 0) {
        clearManualBuffer(mc);
        m.weaponHoldT = 3.0;
        v.guardT = 1.1;
        v.guardCd = 4.2;
        if (v.av2) {
          v.av2.guardT = 1.1;
          v.av2.guardCd = 4.2;
        }
        if (visible) this.host.fx.wave(m.x, m.z, 0x38bdf8, 1.0, this.surfaceY + 0.1);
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
            v.skCds[sIdx] = Math.max(2.5, sk.cd);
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
            m.phaseSpec = spec;
            mc.combatPhase = 'startup';
            mc.lateRecoveryCancel = false;
          }
        }
      }

      // Basic attack request (starts Startup phase)
      if (mc.reqAtkT > 0 && (m.swT || 0) <= 0 && m.atkCd <= 0) {
        clearManualBuffer(mc);
        m.comboStep = ((m.comboStep || 0) % 3) + 1;
        const isHeavyCombo = m.comboStep === 3;
        const spec = resolveAttackPhaseSpec(
          isHeavyCombo ? 2 : 0,
          undefined,
          false,
          isHeavyCombo,
          atkSpd.animScale * 0.92
        );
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
      return;
    }

    // --- AUTO-FARM AI ---
    // Track combat seconds when fighting
    const cs = (d.cStats ||= { dmg: 0, taken: 0, heal: 0, combatSec: 0 });
    const nearChest = this.getNearbyInteract(m.x, m.z);
    if (nearChest && nearChest.kind === 'chest' && nearChest.dist <= 2.2) {
      this.openChest(nearChest.id, v);
    }

    // Pick target: Sovereign Boss first when alive, else nearest enemy
    let target: AbyssEnemyRuntime | null = null;
    if (bossAlive) {
      target = this.enemies.find((e) => e.isBoss && e.hp > 0) ?? null;
    }
    if (!target) {
      const nearest = this.getNearestEnemy(m.x, m.z);
      target = nearest?.enemy ?? null;
    }

    // Occasionally prioritize lighting an unlit obelisk when no enemy is within 4.2 units
    const unlitIdx = !bossAlive && this.bossCooldown <= 0.1 ? this.obeliskLit.findIndex((b) => !b) : -1;
    const targetDist = target ? Math.hypot(target.x - m.x, target.z - m.z) : Infinity;

    if (unlitIdx >= 0 && targetDist > 4.8) {
      const spec = ABYSS_OBELISK_LOCAL[unlitIdx];
      const ox = this.cx + spec.x;
      const oz = this.cz + spec.z;
      const od = Math.hypot(ox - m.x, oz - m.z);
      if (od <= 2.55) {
        m.vx = 0;
        m.vz = 0;
        if (m.sealCd <= 0) {
          this.interactObelisk(unlitIdx, this.host.getHeroName(v, m.vsIdx));
          m.sealCd = 4.5;
        }
      } else {
        this.moveToward(m, ox, oz, baseMoveSpd, dt);
      }
      return;
    }

    if (target) {
      cs.combatSec = (cs.combatSec || 0) + dt;
      const desiredRange = reach + (target.isBoss ? 0.85 : 0.1);
      if (targetDist > desiredRange) {
        this.moveToward(m, target.x, target.z, baseMoveSpd, dt);
      } else {
        m.vx = 0;
        m.vz = 0;
        m.yaw += clampAngleDiff(m.yaw, Math.atan2(target.x - m.x, target.z - m.z)) * Math.min(1, dt * 12);
        // Auto-cast ready unlocked skill
        if (d.ln >= 0) {
          const skills = getLineageSkills(d.ln).slice(1);
          for (let si = skills.length - 1; si >= 0; si--) {
            if (d.lv >= skills[si].unlockLv && (v.skCds?.[si] || 0) <= 0.05) {
              this.castDiscipleSkill(m, v, d, si, visible);
              return;
            }
          }
        }
        if (m.atkCd <= 0) {
          this.performBasicAttack(m, v, d, desiredRange + 0.35, atkInterval, visible);
        }
      }
      return;
    }

    // Gentle out-of-combat roam + regen
    d.hp = Math.min(maxHp, d.hp + maxHp * 0.03 * dt);
    m.roamT -= dt;
    if (m.roamT <= 0 || Math.hypot(m.roamX - m.x, m.roamZ - m.z) < 0.7) {
      const a = Math.random() * Math.PI * 2;
      const r = randRange(3.8, 12.2);
      m.roamX = this.cx + Math.cos(a) * r;
      m.roamZ = this.cz + Math.sin(a) * r;
      m.roamT = 2.5 + Math.random() * 2.5;
    }
    this.moveToward(m, m.roamX, m.roamZ, baseMoveSpd * 0.72, dt);
  }

  private moveToward(m: AbyssSquadMember, tx: number, tz: number, speed: number, dt: number): void {
    const dx = tx - m.x;
    const dz = tz - m.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.05) {
      m.vx = 0;
      m.vz = 0;
      return;
    }
    const step = Math.min(d, speed * dt);
    const next = this.clampToIsland(m.x + (dx / d) * step, m.z + (dz / d) * step);
    m.vx = (next.x - m.x) / Math.max(0.001, dt);
    m.vz = (next.z - m.z) / Math.max(0.001, dt);
    m.x = next.x;
    m.z = next.z;
    const ty = Math.atan2(dx, dz);
    m.yaw += clampAngleDiff(m.yaw, ty) * Math.min(1, dt * 11);
    m.walkPhase += dt * Math.hypot(m.vx, m.vz) * 3.1;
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

    const atk = this.host.getCombatAtk(d) * (wProf.dmgMul || 1);
    const maxTargets = Math.max(1, wProf.aoeTargets || 1);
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
        wProf.critBonus || 0
      );
    }

    const mhp = this.host.maxHpOf(d);
    if (wProf.selfHealPct && wProf.selfHealPct > 0) {
      const healAmt = Math.max(1, Math.round(mhp * wProf.selfHealPct));
      d.hp = Math.min(mhp, d.hp + healAmt);
      if (d.cStats) d.cStats.heal += healAmt;
    }
    if (wProf.teamHealPct && wProf.teamHealPct > 0) {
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
      if (lowMem?.sx) {
        const tmhp = this.host.maxHpOf(lowMem.sx);
        const tHeal = Math.max(1, Math.round(tmhp * wProf.teamHealPct));
        lowMem.sx.hp = Math.min(tmhp, lowMem.sx.hp + tHeal);
        if (d.cStats) d.cStats.heal += tHeal;
      }
    }

    return candidates.length;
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
    if (!v.skCds) v.skCds = [0, 0, 0];
    if ((v.skCds[slotIdx] || 0) <= 0.05) {
      v.skCds[slotIdx] = Math.max(2.5, sk.cd);
    }
    if ((m.swT || 0) <= 0) {
      m.swingT = 1.0;
      m.atkCd = Math.max(m.atkCd, 0.32);
    }

    const wProf = getWeaponCombatProfile(d, this.host.st.skins);
    const col = LN[d.ln]?.c ?? 0x38bdf8;
    const power = this.host.getSkillPower(d) * Math.max(1.2, sk.mul || 1.6);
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

    const extraCrit = sk.guaranteeCrit ? 1 : (sk.critBonus || 0) + (wProf.critBonus || 0) * 0.5;
    // Snapshot targets because damageEnemy may remove slain enemies
    const targets = this.enemies.filter((e) => e.hp > 0 && Math.hypot(e.x - cx, e.z - cz) <= aoeR + (e.isBoss ? 0.9 : 0.2));
    for (const t of targets) {
      const bossMul = t.isBoss ? (sk.bossMul || 1) * (wProf.bossMul ? 1 + (wProf.bossMul - 1) * 0.5 : 1) : 1;
      this.damageEnemy(t, power * randRange(0.95, 1.12) * bossMul, v, true, visible, extraCrit);
    }
    // Utility: ultimates also grant a brief 14% heal to keep prolonged farming lively
    if (slotIdx === 2) {
      const mhp = this.host.maxHpOf(d);
      const healAmt = Math.round(mhp * 0.14);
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

    const def = ABYSS_MONSTERS[en.kind];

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
              this.damageDisciple(m, vs[m.vsIdx], en.atk * 1.15, visible);
            }
          }
        }
      }

      if (targetD > def.atkRange) {
        const dx = target.x - en.x;
        const dz = target.z - en.z;
        const step = Math.min(targetD - def.atkRange * 0.85, def.moveSpeed * dt);
        const next = this.clampToIsland(en.x + (dx / targetD) * step, en.z + (dz / targetD) * step, 0.7);
        en.vx = (next.x - en.x) / Math.max(0.001, dt);
        en.vz = (next.z - en.z) / Math.max(0.001, dt);
        en.x = next.x;
        en.z = next.z;
        en.yaw += clampAngleDiff(en.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 8);
      } else {
        en.vx = 0;
        en.vz = 0;
        en.yaw += clampAngleDiff(en.yaw, Math.atan2(target.x - en.x, target.z - en.z)) * Math.min(1, dt * 10);
        if (en.atkCd <= 0) {
          en.atkCd = def.atkCd;
          en.swingT = 1.0;
          const isWyvernCrit = en.kind === 'ember_wyvern' && Math.random() < 0.25;
          this.damageDisciple(target, vs[target.vsIdx], en.atk * (isWyvernCrit ? 1.4 : 1.0), visible);
        }
      }
      return;
    }

    // Idle patrol around home spot
    en.wanderT -= dt;
    if (en.wanderT <= 0) {
      en.wanderAng = Math.random() * Math.PI * 2;
      en.wanderT = 2.2 + Math.random() * 2.8;
    }
    const spd = def.moveSpeed * 0.34;
    const nx = en.x + Math.cos(en.wanderAng) * spd * dt;
    const nz = en.z + Math.sin(en.wanderAng) * spd * dt;
    if (Math.hypot(nx - en.homeX, nz - en.homeZ) > 3.8) {
      en.wanderAng = Math.atan2(en.homeZ - en.z, en.homeX - en.x);
    }
    const clamped = this.clampToIsland(nx, nz, 0.85);
    en.vx = (clamped.x - en.x) / Math.max(0.001, dt);
    en.vz = (clamped.z - en.z) / Math.max(0.001, dt);
    en.x = clamped.x;
    en.z = clamped.z;
    if (Math.hypot(en.vx, en.vz) > 0.08) {
      en.yaw += clampAngleDiff(en.yaw, Math.atan2(en.vx, en.vz)) * Math.min(1, dt * 5);
    }
  }

  private damageDisciple(
    m: AbyssSquadMember,
    v: VillagerEntity | undefined,
    rawDmg: number,
    visible: boolean
  ): void {
    const d = v?.sx;
    if (!v || !d || m.downT > 0 || d.hp <= 0) return;
    if ((v.berserkImmuneT || 0) > 0) return;
    const eff = this.host.getEffectiveStats(d);
    const mitigation = 100 / (100 + Math.max(0, eff[2] * 0.9));
    const guardMul = (v.guardT || 0) > 0 ? 0.35 : (v.shieldT || 0) > 0 ? 0.6 : 1.0;
    const finalDmg = Math.max(1, Math.round(rawDmg * mitigation * guardMul * randRange(0.9, 1.1)));
    d.hp = Math.max(0, d.hp - finalDmg);
    const cs = (d.cStats ||= { dmg: 0, taken: 0, heal: 0, combatSec: 0 });
    cs.taken += finalDmg;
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
    v?: VillagerEntity
  ): void {
    const spd = Math.hypot(m.vx, m.vz);
    const showWeapon =
      m.downT <= 0 &&
      (!isManual || (m.swT || 0) > 0 || (v?.guardT || 0) > 0 || (m.weaponHoldT || 0) > 0);
    if (rig.sw) rig.sw.visible = showWeapon;
    if (rig.swL) rig.swL.visible = showWeapon;
    if (m.downT > 0) {
      if (rig.body) {
        rig.body.position.y = -0.32;
        rig.body.rotation.x = 0.52;
      }
      rig.leg[0].rotation.x = -0.9;
      rig.leg[1].rotation.x = 0.7;
      rig.arm[0].rotation.x = -0.3;
      rig.arm[1].rotation.x = -0.3;
      return;
    }
    const stride = spd > 0.15 && jumpY <= 0.05 ? Math.sin(m.walkPhase) * 0.62 : 0;
    const swing = m.swingT > 0 ? Math.sin(m.swingT * Math.PI) : 0;
    if (rig.body) {
      rig.body.position.y = jumpY <= 0.05 ? Math.abs(stride) * 0.06 + Math.sin(time * 2.6) * 0.015 : 0.04;
      rig.body.rotation.x = swing * 0.24 + (spd > 0.2 ? 0.1 : 0);
    }
    rig.leg[0].rotation.x = jumpY > 0.05 ? -0.35 : stride;
    rig.leg[1].rotation.x = jumpY > 0.05 ? 0.25 : -stride;
    rig.arm[0].rotation.x = -stride * 0.65 - swing * 0.55;
    rig.arm[1].rotation.x = stride * 0.65 - swing * 1.45;
    if (rig.blob) {
      rig.blob.visible = true;
      rig.blob.position.y = 0.014 - jumpY / 0.37;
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
