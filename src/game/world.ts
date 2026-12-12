import * as THREE from 'three';
import {
  BUILDING_INFO,
  COST,
  COSTB,
  DEC,
  FN,
  HTF,
  LEGACY_VILLAGER_NAMES,
  N4,
  NM,
  VILLAGER_PREFIXES,
  WORKER_CRAFTS,
  WORKER_RANK_TIERS,
  WORKER_SPECIALTIES,
  WORKER_TRAITS,
  ZN,
  computeWorkerBaseStats,
  computeWorkerSpecialty,
  getWorkerCraftRank,
  getWorkerTraitIndexByName,
  inferVillagerProfileFromName,
  rollVillagerIdentity,
  rollWorkerStats,
  type WorkerCraftKey,
} from './constants';
import { gBox, gCyl, gDodeca, gSph, grp, mkMesh, pbrMat } from './materials';
import { buildBuildingMesh, buildResourceNode, buildResourcePileMesh, buildTavern } from './models/buildings';
import { buildVillagerMesh, setVillagerBackpack } from './models/characters';
import { FxSystem } from './models/fx';
import { buildFountainAndRiver, buildIslandCore, buildTileMesh } from './models/islands';
import type {
  BuildingEntry,
  ResourceNode,
  TileCoord,
  VillagerEntity,
  VillagerProfile,
  WorkerSaveData,
  WorkerStats,
} from '../types/game';

export const lerp = (a: number, b: number, k: number) => a + (b - a) * Math.max(0, Math.min(1, k));
export const rnd = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T,>(a: T[]): T => a[(Math.random() * a.length) | 0];
export const turn = (o: THREE.Object3D, a: number, k: number) => {
  o.rotation.y += Math.atan2(Math.sin(a - o.rotation.y), Math.cos(a - o.rotation.y)) * Math.min(1, k);
};

interface GroundPile {
  t: number;
  x: number;
  z: number;
  n: number;
  m: THREE.Group;
}

interface ObstacleBox {
  0: number;
  1: number;
  2: number;
  3: number;
}

export interface WorldCallbacks {
  toast: (msg: string) => void;
  pop: (x: number, z: number, text: string) => void;
  sfxBuild: () => void;
  getNbProposal: (
    canBuild: boolean,
    requestedType?: number
  ) => { t: number; L: number; b?: BuildingEntry; pay: () => void } | null;
  isAutoBuildEnabled: () => boolean;
  onBuildComplete?: (t?: number) => void;
  getRestFlag: () => boolean;
  getBuildSpeedBonus: () => number;
  onExpandShadowFit: () => void;
  onDiscipleStep?: (v: VillagerEntity, p: THREE.Vector3, dt: number) => void;
  inRoutine?: (v: VillagerEntity) => boolean;
}

export class WorldState {
  public scene: THREE.Scene;
  public fx: FxSystem;
  public cb: WorldCallbacks;

  public tl: TileCoord[] = [];
  public land: Record<string, TileCoord> = {};
  public rising: THREE.Group[] = [];
  public stage = 0;
  public zoom = 1;

  public coneGroup: THREE.Group;
  public spire: THREE.Group;
  public clouds: THREE.Group[];

  public FT: [number, number];
  public FX: number;
  public FZ: number;
  public BT: [number, number];
  public BX: number;
  public BZ: number;
  public CP: [number, number];
  public TG0: [number, number];
  public TG1: [number, number];

  private strMesh: THREE.Mesh;
  private fallMesh: THREE.Mesh;
  private drops: THREE.Mesh[] = [];
  private crystalMesh: THREE.Mesh;
  private crystalRing: THREE.Mesh;

  public grid: Record<string, BuildingEntry | 1> = {};
  public bl: BuildingEntry[] = [];
  public rq: { i: number; j: number; t: number }[] = [];
  public strm: Record<string, number> = {};
  public nodes: ResourceNode[] = [];
  public gp: GroundPile[] = [];
  public vs: VillagerEntity[] = [];

  public era = 0;
  public popN = 1;
  public eliteCap = 3;
  public workCap = 5;
  public OBS = 0;
  public THL = 0;
  public BAK = 0;
  public STO = 0;
  public MK = 0;
  public SW = 0;
  public capR = 90;
  public capP = 6;

  public wood = 0;
  public stone = 0;
  public dirt = 0;
  public water = 0;
  public food = 0;
  public tools = 1;
  public wave = 0;
  public wt = 90;
  public time = 0;
  public atime = 0;
  public shake = 0;

  public job: {
    x: number;
    z: number;
    c: [number, number];
    ht?: number;
    t?: number;
    lv?: number;
    title?: string;
    upgrade?: boolean;
    savedW?: number;
    pay?: () => void;
    fn: () => void;
    rb?: { i: number; j: number; t: number };
  } | null = null;
  public pt = 1;
  public spT = 0;
  public masterPos: THREE.Vector3 | null = null;

  private TV: { x: number; z: number; g: THREE.Group } | false | null = null;
  private OBC: ObstacleBox[] = [];
  private OW: ObstacleBox[] = [];
  private SH: [number, number, number][];
  private _origRandom: () => number;

  // Preallocated scratch vectors for X-ray occlusion
  private _vBase = new THREE.Vector3();
  private _vTop = new THREE.Vector3();
  private _vUnit = new THREE.Vector3();

  constructor(scene: THREE.Scene, seed: number, fx: FxSystem, cb: WorldCallbacks) {
    this.scene = scene;
    this.fx = fx;
    this.cb = cb;
    this._origRandom = Math.random;

    // Seeded deterministic island layout
    let a = seed >>> 0;
    Math.random = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = t + Math.imul(t ^ (t >>> 7), 61 | t) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    const core = buildIslandCore(scene);
    this.coneGroup = core.coneGroup;
    this.spire = core.spire;
    this.clouds = core.clouds;

    this.SH = [
      [pick([2, 3, 4]), rnd(0.05, 0.1), rnd(0, 6.28)],
      [pick([5, 6, 7]), rnd(0.03, 0.06), rnd(0, 6.28)],
      [pick([8, 9, 10]), rnd(0, 0.03), rnd(0, 6.28)],
    ];

    const cand: [number, number][] = [];
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        if (Math.hypot(i - 3.5, j - 3.5) <= 3.5) cand.push([i, j]);
      }
    }
    const take = (f: (c: [number, number]) => boolean) => {
      const list = cand.filter(f);
      const c = pick(list.length ? list : cand);
      const idx = cand.indexOf(c);
      if (idx >= 0) cand.splice(idx, 1);
      return c;
    };
    const near1 = (p1: [number, number], p2: [number, number]) =>
      Math.abs(p1[0] - p2[0]) + Math.abs(p1[1] - p2[1]) <= 1;
    const mod3 = (n: number) => ((n % 3) + 3) % 3;
    const isSt = (i: number, j: number) => mod3(i) === 0 || mod3(j) === 0;
    const takeBest = (...preds: ((c: [number, number]) => boolean)[]) => {
      for (const p of preds) {
        const list = cand.filter(p);
        if (list.length) {
          const c = pick(list);
          const idx = cand.indexOf(c);
          if (idx >= 0) cand.splice(idx, 1);
          return c;
        }
      }
      return take(() => true);
    };

    this.FT = takeBest(
      (c) => c[0] === 1 && c[1] === 3,
      (c) => c[0] >= 1 && c[0] <= 2 && c[1] === 3,
      (c) => c[0] >= 1 && c[0] <= 2 && c[1] >= 1 && c[1] <= 6
    );
    this.FX = this.FT[0] - 3.5;
    this.FZ = this.FT[1] - 3.5;
    for (let k = cand.length - 1; k >= 0; k--) {
      if (cand[k][1] === this.FT[1] && cand[k][0] < this.FT[0]) cand.splice(k, 1);
    }

    this.BT = takeBest(
      (c) => !isSt(c[0], c[1]) && mod3(c[1]) === 2 && c[1] <= 2 && c[0] >= 4 && !near1(c, this.FT),
      (c) => !isSt(c[0], c[1]) && mod3(c[1]) === 2 && !near1(c, this.FT),
      (c) => !isSt(c[0], c[1]) && !near1(c, this.FT)
    );
    this.BX = this.BT[0] - 3.5;
    this.BZ = this.BT[1] - 3.5;

    const takeNode = () =>
      takeBest(
        (c) => !isSt(c[0], c[1]) && Math.hypot(c[0] - 3.5, c[1] - 3.5) >= 2.5 && !(c[0] >= 4 && c[1] >= 4),
        (c) => !isSt(c[0], c[1]) && Math.hypot(c[0] - 3.5, c[1] - 3.5) >= 2.0,
        (c) => !isSt(c[0], c[1]),
        (c) => c[0] !== 3 && c[1] !== 3
      );
    const TR = [0, 1].map(() => takeNode());
    const RK = [0, 1].map(() => takeNode());
    const DT = [0, 1].map(() => takeNode());
    const WT = [0, 1].map(() => takeNode());

    this.grow(false);
    for (const [i, j] of [this.FT, this.BT, ...TR, ...RK, ...DT, ...WT]) {
      this.tile(i, j, false);
    }

    this.grid[`${this.FT[0]},${this.FT[1]}`] = 1;
    this.grid[`${this.BT[0]},${this.BT[1]}`] = 1;

    const fr = buildFountainAndRiver(scene, this.FX, this.FZ);
    this.strMesh = fr.str;
    this.fallMesh = fr.fall;
    this.drops = fr.drops;
    this.crystalMesh = fr.crystal;
    this.crystalRing = fr.ring;

    for (const c of TR) this.mkNode(c[0], c[1], 0);
    for (const c of RK) this.mkNode(c[0], c[1], 1);
    for (const c of DT) this.mkNode(c[0], c[1], 3);
    for (const c of WT) this.mkNode(c[0], c[1], 4);

    const dc = (a1: [number, number], b1: [number, number]) => Math.hypot(a1[0] - b1[0], a1[1] - b1[1]);
    this.CP = takeBest(
      (c) => !isSt(c[0], c[1]) && c[0] >= 4 && c[1] >= 4 && !near1(c, this.FT) && !near1(c, this.BT),
      (c) => !isSt(c[0], c[1]) && dc(c, [3.5, 3.5]) >= 1.0 && !near1(c, this.FT) && !near1(c, this.BT)
    );
    this.TG0 = takeBest(
      (c) => !isSt(c[0], c[1]) && c[0] >= 4 && c[1] >= 4 && !near1(c, this.FT),
      (c) => !isSt(c[0], c[1]) && dc(c, this.CP) >= 1.0 && !near1(c, this.FT)
    );
    this.TG1 = takeBest(
      (c) => !isSt(c[0], c[1]) && c[0] >= 4 && c[1] >= 4 && !near1(c, this.FT),
      (c) => !isSt(c[0], c[1]) && dc(c, this.CP) >= 1.0 && dc(c, this.TG0) >= 1.0 && !near1(c, this.FT)
    );

    this.flow();
    Math.random = this._origRandom;
  }

  public rad(a: number): number {
    return [4.5, 5.6, 6.7, 7.9, 9.1][this.stage] * (1 + this.SH.reduce((s, q) => s + q[1] * Math.sin(q[0] * a + q[2]), 0));
  }

  public tile(i: number, j: number, up: boolean): void {
    const key = `${i},${j}`;
    if (this.land[key]) return;
    const tc = buildTileMesh(this.scene, i, j, up, this.rising);
    this.tl.push(tc);
    this.land[key] = tc;
  }

  public grow(up: boolean): void {
    for (let i = -8; i < 16; i++) {
      for (let j = -8; j < 16; j++) {
        const x = i - 3.5;
        const z = j - 3.5;
        if (Math.hypot(x, z) <= this.rad(Math.atan2(z, x))) {
          this.tile(i, j, up);
        }
      }
    }
  }

  public onLand(x: number, z: number): TileCoord | undefined {
    return this.land[`${Math.round(x + 3.5)},${Math.round(z + 3.5)}`];
  }

  public hasBr(i: number, j: number): boolean {
    const g = this.grid[`${i},${j}`];
    return typeof g === 'object' && g !== null && g.t === 26;
  }

  public onRiver(x: number, z: number, pad = 0): boolean {
    if (Math.hypot(x - this.FX, z - this.FZ) < 0.46 + pad) return true;
    if (x > this.FX + 0.1 + pad || Math.abs(z - this.FZ) > 0.27 + pad) return false;
    const i = Math.round(x + 3.5);
    if (!this.land[`${i},${this.FT[1]}`]) return false;
    if (this.hasBr(i, this.FT[1]) && Math.abs(x - (i - 3.5)) < 0.38 - pad) return false;
    return true;
  }

  public flow(): void {
    const row = this.tl.filter((t) => t.j === this.FT[1]);
    const ex = (row.length ? Math.min(...row.map((t) => t.x)) : this.FX - 1.5) - 0.5;
    this.strMesh.scale.x = Math.max(0.2, (this.FX - ex) / 1.75);
    this.strMesh.position.x = (ex + this.FX) / 2;
    this.fallMesh.position.x = ex - 0.02;
    for (const d of this.drops) d.position.x = ex - 0.08;
    for (const t of this.tl) {
      if (t.j === this.FT[1] && t.x <= this.FX) {
        this.strm[`${t.i},${t.j}`] = 1;
      }
    }
    this.syncTileProps();
  }

  public syncTileProps(): void {
    for (const t of this.tl) {
      if (!t.props) continue;
      const k = `${t.i},${t.j}`;
      const blocked =
        !!this.strm[k] ||
        !!this.grid[k] ||
        Math.hypot(t.x - this.FX, t.z - this.FZ) < 0.72 ||
        Math.hypot(t.x - this.BX, t.z - this.BZ) < 0.72;
      t.props.visible = !blocked;
    }
  }

  public keep(p: THREE.Vector3, m = 0.16, ignoreRiver = false): void {
    let ti = Math.round(p.x + 3.5);
    let tj = Math.round(p.z + 3.5);
    if (!this.land[`${ti},${tj}`]) {
      let b: TileCoord | null = null;
      let bd = 1e9;
      for (const q of this.tl) {
        const d = Math.hypot(q.x - p.x, q.z - p.z);
        if (d < bd) {
          bd = d;
          b = q;
        }
      }
      if (!b) return;
      p.x = b.x + Math.max(-0.49, Math.min(0.49, p.x - b.x));
      p.z = b.z + Math.max(-0.49, Math.min(0.49, p.z - b.z));
      ti = b.i;
      tj = b.j;
    }
    const cx = ti - 3.5;
    const cz = tj - 3.5;
    const L = 0.5 - m;
    const has = (a: number, c: number) => this.land[`${ti + a},${tj + c}`];
    let dx = p.x - cx;
    let dz = p.z - cz;
    if (dx > L && !has(1, 0)) dx = L;
    if (dx < -L && !has(-1, 0)) dx = -L;
    if (dz > L && !has(0, 1)) dz = L;
    if (dz < -L && !has(0, -1)) dz = -L;
    for (const [a, c] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      if (!has(a, c) && has(a, 0) && has(0, c) && dx * a > L && dz * c > L) {
        if (dx * a < dz * c) dx = a * L;
        else dz = c * L;
      }
    }
    p.x = cx + dx;
    p.z = cz + dz;
    if (!ignoreRiver && this.onRiver(p.x, p.z)) {
      const up = this.FZ - 0.34;
      const dn = this.FZ + 0.34;
      const uOk = !!this.onLand(p.x, up) && !this.onRiver(p.x, up);
      const dOk = !!this.onLand(p.x, dn) && !this.onRiver(p.x, dn);
      if (uOk && (!dOk || Math.abs(p.z - up) <= Math.abs(p.z - dn))) p.z = up;
      else if (dOk) p.z = dn;
      else if (this.onLand(this.FX + 0.65, this.FZ) && !this.onRiver(this.FX + 0.65, this.FZ)) {
        p.x = this.FX + 0.65;
        p.z = this.FZ;
      }
    }
  }

  public isWalkable(x: number, z: number, ra = 0.14, ignorePos?: { x: number; z: number }): boolean {
    const ti = Math.round(x + 3.5);
    const tj = Math.round(z + 3.5);
    if (!this.land[`${ti},${tj}`]) return false;
    const L = 0.34;
    const dx = x - (ti - 3.5);
    const dz = z - (tj - 3.5);
    if (dx > L && !this.land[`${ti + 1},${tj}`]) return false;
    if (dx < -L && !this.land[`${ti - 1},${tj}`]) return false;
    if (dz > L && !this.land[`${ti},${tj + 1}`]) return false;
    if (dz < -L && !this.land[`${ti},${tj - 1}`]) return false;
    for (const [a, c] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      if (!this.land[`${ti + a},${tj + c}`] && this.land[`${ti + a},${tj}`] && this.land[`${ti},${tj + c}`]) {
        if (dx * a > L && dz * c > L) return false;
      }
    }
    if (this.onRiver(x, z, ra + 0.03)) return false;
    const OB = this.OBC.length ? this.OBC : (this.OBC = this.obsList());
    for (const o of OB) {
      const pad =
        ignorePos && Math.hypot(o[0] - ignorePos.x, o[1] - ignorePos.z) < 0.2 ? 0.04 : ra + 0.02;
      if (Math.abs(x - o[0]) < o[2] + pad && Math.abs(z - o[1]) < o[3] + pad) {
        return false;
      }
    }
    return true;
  }

  public isBlockedAt(x: number, z: number, ra = 0.12): boolean {
    if (!this.onLand(x, z)) return true;
    if (this.onRiver(x, z, ra * 0.45)) return true;
    const OB = this.OBC.length ? this.OBC : (this.OBC = this.obsList());
    for (const o of OB) {
      if (Math.abs(x - o[0]) < o[2] + ra && Math.abs(z - o[1]) < o[3] + ra) {
        return true;
      }
    }
    return false;
  }

  public nearestWalkable(x: number, z: number, ra = 0.12): { x: number; z: number } | null {
    if (this.isWalkable(x, z, ra)) return { x, z };
    for (let ring = 1; ring <= 6; ring++) {
      const r = ring * 0.32;
      const steps = ring <= 2 ? 12 : 16;
      for (let k = 0; k < steps; k++) {
        const a = (k / steps) * Math.PI * 2;
        const cx = x + Math.sin(a) * r;
        const cz = z + Math.cos(a) * r;
        if (this.isWalkable(cx, cz, ra)) return { x: cx, z: cz };
      }
    }
    return null;
  }

  private isSpotOccupied(sx: number, sz: number, owner?: VillagerEntity, minDist = 0.36): boolean {
    if (this.masterPos && Math.hypot(sx - this.masterPos.x, sz - this.masterPos.z) < Math.max(0.36, minDist)) return true;
    for (const u of this.vs) {
      if (u === owner || u.hold) continue;
      if (Math.hypot(sx - u.m.position.x, sz - u.m.position.z) < minDist) return true;
      if ((u.tx || u.tz) && Math.hypot(sx - u.tx, sz - u.tz) < minDist) return true;
      if (u.task?.q && Math.hypot(sx - u.task.q.x, sz - u.task.q.z) < minDist) return true;
      if (u.br && Math.hypot(sx - u.br.x, sz - u.br.z) < minDist) return true;
      if (u.pk && Math.hypot(sx - u.pk.x, sz - u.pk.z) < minDist) return true;
      if (u.tr && Math.hypot(sx - u.tr.tx, sz - u.tr.tz) < minDist) return true;
      if (u.zt && Math.hypot(sx - u.zt.x, sz - u.zt.z) < minDist) return true;
      const dst = u.sx?.rt?.dst;
      if (dst && Math.hypot(sx - dst.x, sz - dst.z) < minDist) return true;
    }
    return false;
  }

  private nearestPeerDist(sx: number, sz: number, owner?: VillagerEntity): number {
    let minD = this.masterPos ? Math.hypot(sx - this.masterPos.x, sz - this.masterPos.z) : 1e9;
    for (const u of this.vs) {
      if (u === owner || u.hold) continue;
      minD = Math.min(minD, Math.hypot(sx - u.m.position.x, sz - u.m.position.z));
      if (u.tx || u.tz) minD = Math.min(minD, Math.hypot(sx - u.tx, sz - u.tz));
      if (u.task?.q) minD = Math.min(minD, Math.hypot(sx - u.task.q.x, sz - u.task.q.z));
      if (u.br) minD = Math.min(minD, Math.hypot(sx - u.br.x, sz - u.br.z));
      if (u.pk) minD = Math.min(minD, Math.hypot(sx - u.pk.x, sz - u.pk.z));
      if (u.tr) minD = Math.min(minD, Math.hypot(sx - u.tr.tx, sz - u.tr.tz));
      const dst = u.sx?.rt?.dst;
      if (dst) minD = Math.min(minD, Math.hypot(sx - dst.x, sz - dst.z));
    }
    return minD;
  }

  public spot(): { x: number; z: number } {
    const f = this.tl.filter((t) => !this.grid[`${t.i},${t.j}`] && !this.strm[`${t.i},${t.j}`]);
    const pool = f.length ? f : this.tl;
    let best = { x: pool[0].x, z: pool[0].z };
    let bestSpace = -1;
    for (let k = 0; k < 14; k++) {
      const t = pick(pool);
      const sx = t.x + rnd(-0.22, 0.22);
      const sz = t.z + rnd(-0.22, 0.22);
      if (!this.isWalkable(sx, sz, 0.14)) continue;
      if (!this.isSpotOccupied(sx, sz, undefined, 0.42)) return { x: sx, z: sz };
      const sp = this.nearestPeerDist(sx, sz);
      if (sp > bestSpace) {
        bestSpace = sp;
        best = { x: sx, z: sz };
      }
    }
    if (bestSpace >= 0) return best;
    for (const t of pool) {
      if (this.isWalkable(t.x, t.z, 0.14)) return { x: t.x, z: t.z };
    }
    return best;
  }

  public sideSpot(
    x: number,
    z: number,
    p: { x: number; z: number },
    off: number,
    owner?: VillagerEntity
  ): { x: number; z: number } {
    const isTaken = (sx: number, sz: number): boolean => this.isSpotOccupied(sx, sz, owner, 0.36);
    const OB = this.OBC.length ? this.OBC : (this.OBC = this.obsList());
    let minTargetR = off;
    for (const o of OB) {
      if (Math.hypot(o[0] - x, o[1] - z) < 0.2) {
        minTargetR = Math.max(minTargetR, Math.max(o[2], o[3]) + 0.18);
      }
    }

    let best: { x: number; z: number } | null = null;
    let bestClearance = -1;
    let bestFree: { x: number; z: number } | null = null;
    let bdFree = 1e9;
    const i0 = Math.round(x + 3.5);
    const j0 = Math.round(z + 3.5);
    const ownerIdx = owner ? Math.max(0, this.vs.indexOf(owner)) : 0;

    for (const [a, c] of N4) {
      const i = i0 + a;
      const j = j0 + c;
      const k = `${i},${j}`;
      if (!this.land[k] || this.grid[k] || this.strm[k]) continue;
      const sx = x + a * minTargetR;
      const sz = z + c * minTargetR;
      if (!this.isWalkable(sx, sz, 0.12, { x, z })) continue;
      const d = Math.hypot(sx - p.x, sz - p.z);
      if (!isTaken(sx, sz) && d < bdFree) {
        bdFree = d;
        bestFree = { x: sx, z: sz };
      }
      const clr = this.nearestPeerDist(sx, sz, owner);
      if (clr > bestClearance) {
        bestClearance = clr;
        best = { x: sx, z: sz };
      }
    }
    if (bestFree) return bestFree;

    // Try 3 radial rings around target so multiple workers/disciples stand side-by-side in genuinely walkable spots
    for (let ring = 0; ring < 3; ring++) {
      const rOff = minTargetR + ring * 0.24;
      const slots = ring === 0 ? 8 : 12;
      const angShift = (ownerIdx % slots) * ((Math.PI * 2) / slots);
      for (let k = 0; k < slots; k++) {
        const ang = (k / slots) * Math.PI * 2 + angShift + (ring % 2 ? Math.PI / slots : 0);
        const sx = x + Math.sin(ang) * rOff;
        const sz = z + Math.cos(ang) * rOff;
        if (!this.isWalkable(sx, sz, 0.12, { x, z })) continue;
        const d = Math.hypot(sx - p.x, sz - p.z);
        if (!isTaken(sx, sz) && d < bdFree) {
          bdFree = d;
          bestFree = { x: sx, z: sz };
        }
        const clr = this.nearestPeerDist(sx, sz, owner);
        if (clr > bestClearance) {
          bestClearance = clr;
          best = { x: sx, z: sz };
        }
      }
      if (bestFree) return bestFree;
    }

    if (best) return best;
    const fx = x + (x > 0 ? -minTargetR : minTargetR);
    const fz = z;
    return this.isWalkable(fx, fz, 0.12, { x, z }) ? { x: fx, z: fz } : this.spot();
  }

  public edgeSpot(): { x: number; z: number; a: number } | null {
    const c: { x: number; z: number; a: number }[] = [];
    for (const q of this.tl) {
      const k = `${q.i},${q.j}`;
      if (this.grid[k] || this.strm[k]) continue;
      for (const [a, b] of N4) {
        if (!this.land[`${q.i + a},${q.j + b}`]) {
          c.push({ x: q.x + a * 0.2, z: q.z + b * 0.2, a: Math.atan2(a, b) });
        }
      }
    }
    return c.length ? pick(c) : null;
  }

  public nearSpot(x: number, z: number): { x: number; z: number } {
    let b: { x: number; z: number } | null = null;
    let bd = 1e9;
    for (let k = 0; k < 6; k++) {
      const c = this.spot();
      const d = Math.hypot(c.x - x, c.z - z) + rnd(0, 1.2);
      if (d < bd) {
        bd = d;
        b = c;
      }
    }
    return b || { x, z };
  }

  public pickNL(a: TileCoord[]): number {
    const outer: number[] = [];
    const block: number[] = [];
    const nonAxis: number[] = [];
    a.forEach((t, k) => {
      if (!this.street(t.i, t.j)) {
        block.push(k);
        if (Math.hypot(t.x, t.z) >= 2.6) outer.push(k);
      } else if (t.i !== 3 && t.j !== 3) {
        nonAxis.push(k);
      }
    });
    const pool = outer.length ? outer : block.length ? block : nonAxis;
    return pool.length ? pool[(Math.random() * pool.length) | 0] : (Math.random() * a.length) | 0;
  }

  public mkNode(i: number, j: number, t: number): void {
    const x = i - 3.5;
    const z = j - 3.5;
    this.grid[`${i},${j}`] = 1;
    const g = buildResourceNode(t);
    g.position.set(x, 0, z);
    this.scene.add(g);
    this.nodes.push({ x, z, t, m: g, hp: 3, re: 0, hit: 0, fa: Math.random() * 6.28 });
    this.relocatePilesNear(x, z);
    this.syncTileProps();
  }

  private nodeVis(n: ResourceNode): void {
    const m = n.m;
    const k = Math.max(0, n.hp) / 3;
    const fa = n.fa || 0;
    const tree = m.userData?.tree as
      | { stump: THREE.Group; upper: THREE.Group; cutCap: THREE.Group; baseScale: [number, number, number] }
      | undefined;

    if (n.hp > 0) {
      if (n.t === 4) {
        m.scale.set(0.76 + 0.24 * k, 0.72 + 0.28 * k, 0.76 + 0.24 * k);
      } else if (n.t !== 0) {
        m.scale.set(0.55 + 0.45 * k, 0.35 + 0.65 * k, 0.55 + 0.45 * k);
      } else if (tree) {
        const [bx, by, bz] = tree.baseScale;
        m.scale.set(bx, by, bz);
        tree.stump.visible = true;
        tree.cutCap.visible = false;
        tree.upper.visible = true;
        tree.upper.rotation.set(0, 0, 0);
        tree.upper.scale.set(1, 1, 1);
      } else {
        m.scale.set(0.82 + 0.18 * k, 0.4 + 0.6 * k, 0.82 + 0.18 * k);
      }
      m.visible = true;
      m.rotation.set(0, fa, Math.sin(n.hit * 40) * n.hit * 0.42);
      return;
    }

    const rt = n.rt || 40;
    const el = Math.max(0, rt - n.re);
    if (n.t !== 0) {
      const rg = Math.max(0, Math.min(1, 1 - n.re / 14));
      const f = Math.min(1, el / 0.35);
      if (n.t === 4) {
        m.visible = true;
        const s = 0.7 + 0.25 * rg;
        m.scale.set(s, 0.72 + 0.22 * rg, s);
      } else if (f < 1) {
        const s = Math.max(0.001, 1 - f);
        m.visible = true;
        m.scale.set(0.55 * s, 0.35 * s, 0.55 * s);
      } else if (rg > 0) {
        const s = 0.2 + 0.35 * rg;
        m.visible = true;
        m.scale.set(s, s * 0.7, s);
      } else m.visible = false;
      m.rotation.set(0, fa, 0);
    } else if (tree) {
      const [bx, by, bz] = tree.baseScale;
      m.visible = true;
      m.scale.set(bx, by, bz);
      m.rotation.set(0, fa, 0);
      tree.stump.visible = true;

      const fallDur = 0.45;
      const sproutDelay = 3.0;
      if (el < fallDur) {
        const f = el / fallDur;
        const shrink = 1 - Math.max(0, (f - 0.65) / 0.35);
        tree.cutCap.visible = true;
        tree.upper.visible = shrink > 0.01;
        tree.upper.rotation.set(0, 0, f * f * 1.48);
        tree.upper.scale.set(shrink, shrink, shrink);
      } else if (el < sproutDelay) {
        tree.cutCap.visible = true;
        tree.upper.visible = false;
      } else {
        const grow = Math.min(1, (el - sproutDelay) / Math.max(1, rt - sproutDelay));
        const hScale = 0.08 + 0.92 * grow;
        const wScale = 0.22 + 0.78 * Math.pow(grow, 0.65);
        tree.cutCap.visible = grow < 0.75;
        tree.upper.visible = true;
        tree.upper.rotation.set(0, 0, 0);
        tree.upper.scale.set(wScale, hScale, wScale);
      }
    } else {
      const rg = Math.max(0, Math.min(1, 1 - n.re / 14));
      const f = Math.min(1, el / 0.9);
      if (f < 1) {
        const s = Math.max(0.001, 1 - Math.max(0, (f - 0.6) / 0.4));
        m.visible = true;
        m.rotation.set(0, fa, f * f * 1.5);
        m.scale.set(0.88 * s, 0.6 * s, 0.88 * s);
      } else if (rg > 0) {
        const s = 0.15 + 0.85 * rg;
        m.visible = true;
        m.rotation.set(0, fa, 0);
        m.scale.set(s, s, s);
      } else m.visible = false;
    }
  }

  public depot(from?: { x: number; z: number }, owner?: VillagerEntity): { x: number; z: number } | null {
    const depots = this.bl.filter((b) => b.t === 4 && !b.dead);
    if (!depots.length) return null;
    if (depots.length === 1 || !from) return { x: depots[0].x, z: depots[0].z };
    const busyAt = (b: BuildingEntry) =>
      this.vs.reduce((cnt, u) => {
        if (u === owner || u.hold) return cnt;
        if (u.task?.drop && u.task.q && Math.hypot(u.task.q.x - b.x, u.task.q.z - b.z) < 1.25) return cnt + 1;
        return cnt;
      }, 0);
    const chosen = depots.slice().sort((a, b) => {
      const scoreA = busyAt(a) * 3.5 + Math.hypot(a.x - from.x, a.z - from.z);
      const scoreB = busyAt(b) * 3.5 + Math.hypot(b.x - from.x, b.z - from.z);
      return scoreA - scoreB;
    })[0];
    return { x: chosen.x, z: chosen.z };
  }

  public clearPiles(): void {
    for (const o of this.gp) {
      this.fx.burst(o.x, 0.3, o.z, 0xffe08a, 4, 0.8, 0.05);
      this.scene.remove(o.m);
    }
    this.gp.length = 0;
    this.OBC = [];
  }

  public isCleanPileSpot(x: number, z: number, ignoreType?: number): boolean {
    if (this.onRiver(x, z, 0.24)) return false;
    const pad = 0.24;
    for (const [ox, oz] of [
      [0, 0],
      [-pad, -pad],
      [pad, -pad],
      [-pad, pad],
      [pad, pad],
    ]) {
      const ci = Math.round(x + ox + 3.5);
      const cj = Math.round(z + oz + 3.5);
      const ck = `${ci},${cj}`;
      if (!this.land[ck] || this.street(ci, cj) || this.strm[ck] || this.grid[ck]) return false;
    }
    if (Math.hypot(x - this.BX, z - this.BZ) < 0.72) return false;
    if (Math.hypot(x - this.FX, z - this.FZ) < 0.72) return false;
    if (this.TV && typeof this.TV === 'object' && Math.hypot(x - this.TV.x, z - this.TV.z) < 0.72) return false;
    if (this.job && Math.hypot(x - this.job.x, z - this.job.z) < 0.72) return false;
    for (const b of this.bl) {
      if (b.t !== 26 && !b.dead && Math.hypot(x - b.x, z - b.z) < 0.72) return false;
    }
    for (const n of this.nodes) {
      if (n.m.visible && Math.hypot(x - n.x, z - n.z) < 0.56) return false;
    }
    for (const o of this.gp) {
      if (o.t !== ignoreType && Math.hypot(x - o.x, z - o.z) < 0.48) return false;
    }
    return true;
  }

  private relocatePilesNear(x: number, z: number): void {
    let moved = false;
    for (const o of this.gp) {
      if (Math.hypot(o.x - x, o.z - z) < 0.68 || !this.isCleanPileSpot(o.x, o.z, o.t)) {
        const next = this.campPileSpot(o.t);
        o.x = next.x;
        o.z = next.z;
        o.m.position.set(next.x, 0, next.z);
        moved = true;
      }
    }
    if (moved) this.OBC = [];
  }

  public campPileSpot(t: number, from?: THREE.Vector3): { x: number; z: number } {
    const existing = this.gp.find((o) => o.t === t && this.isCleanPileSpot(o.x, o.z, t));
    if (existing) return { x: existing.x, z: existing.z };

    const grassTiles = this.tl
      .filter((tl) => !this.street(tl.i, tl.j) && !this.grid[`${tl.i},${tl.j}`] && !this.strm[`${tl.i},${tl.j}`])
      .sort((a, b) => Math.hypot(a.x - this.BX, a.z - this.BZ) - Math.hypot(b.x - this.BX, b.z - this.BZ));

    // Prefer dedicated clean non-street grass tiles first, then clean corners inside nearby grass tiles
    for (const tl of grassTiles) {
      if (this.isCleanPileSpot(tl.x, tl.z, t)) return { x: tl.x, z: tl.z };
    }
    const subOffsets: [number, number][] = [
      [-0.18, -0.16],
      [0.18, -0.16],
      [-0.18, 0.16],
      [0.18, 0.16],
    ];
    for (const tl of grassTiles) {
      for (const [ox, oz] of subOffsets) {
        const px = tl.x + ox;
        const pz = tl.z + oz;
        if (this.isCleanPileSpot(px, pz, t)) return { x: px, z: pz };
      }
    }
    return this.sideSpot(this.BX, this.BZ, from || { x: this.BX, z: this.BZ + 1 }, 0.92);
  }

  public groundPile(t: number, x: number, z: number): void {
    if (!this.isCleanPileSpot(x, z, t)) {
      const clean = this.campPileSpot(t);
      x = clean.x;
      z = clean.z;
    }
    let g = this.gp.find((o) => o.t === t && Math.hypot(o.x - x, o.z - z) < 0.85);
    if (!g) {
      if (this.gp.length >= 18) {
        const o = this.gp.shift();
        if (o) this.scene.remove(o.m);
      }
      const m = buildResourcePileMesh(t);
      m.position.set(x, 0, z);
      m.rotation.y = t === 0 ? 0.25 : rnd(0, Math.PI * 2);
      this.scene.add(m);
      g = { t, x, z, n: 0, m };
      this.gp.push(g);
      this.OBC = [];
    }
    g.n = Math.min(12, g.n + 1);
    const layers = (g.m.userData.layers as THREE.Object3D[] | undefined) || [];
    if (layers.length > 0) {
      const shownCount = Math.max(1, Math.min(layers.length, Math.ceil((g.n / 6) * layers.length)));
      for (let i = 0; i < layers.length; i++) {
        layers[i].visible = i < shownCount;
      }
    }
    const sc = 0.86 + Math.min(6, g.n) * 0.055;
    g.m.scale.setScalar(sc);
  }

  public setB(b: BuildingEntry, playSound = true): void {
    if (b.in) b.m.remove(b.in);
    if (b.bar) b.m.remove(b.bar);
    b.in = buildBuildingMesh(b.t, b.l);
    b.m.add(b.in);
    this.face(b);
    b.mh = b.hp = 120 * Math.min(b.l, 10) * (1 + this.wave * 0.08);
    b.bar = mkMesh(
      gBox(0.7, 0.07, 0.07),
      0x66ff66,
      0,
      b.t === 2 ? [0.85, 1.05, 1.25, 2.35][b.l - 1] : b.t >= 15 && b.t <= 20 ? 1.2 + 0.1 * b.l : 1,
      0,
      b.m,
      0x228822
    );
    b.bar.visible = false;
    b.pop = 0;
    if (playSound) this.cb.sfxBuild();
  }

  public addB(i: number, j: number, t: number, l: number, playSound = true): void {
    const key = `${i},${j}`;
    if (this.grid[key]) return;
    if (t === 4) this.clearPiles();
    const b: BuildingEntry = {
      i,
      j,
      t,
      l,
      x: i - 3.5,
      z: j - 3.5,
      m: new THREE.Group(),
      mh: 120,
      hp: 120,
      pop: 0,
    };
    b.m.position.set(b.x, 0, b.z);
    this.scene.add(b.m);
    this.setB(b, playSound);
    this.bl.push(b);
    this.grid[key] = b;
    if (t !== 4) this.relocatePilesNear(b.x, b.z);
    this.syncTileProps();
    for (const o of this.bl) {
      if (o !== b && Math.abs(o.i - i) + Math.abs(o.j - j) === 1) this.face(o);
    }
  }

  public ensureCamp(silent = false): void {
    let n = 0;
    const freePool = () =>
      this.tl
        .filter((q) => !this.grid[`${q.i},${q.j}`] && !this.strm[`${q.i},${q.j}`] && !this.street(q.i, q.j))
        .map((q) => [q.i, q.j] as [number, number]);
    for (const [c, t] of [
      [this.CP, 28],
      [this.TG0, 29],
      [this.TG1, 30],
    ] as [[number, number], number][]) {
      if (this.bl.some((b) => b.t === t)) continue;
      if (!this.grid[`${c[0]},${c[1]}`] && !this.street(c[0], c[1])) {
        this.addB(c[0], c[1], t, 1, false);
        n++;
      } else {
        const free = freePool();
        const fallback = this.tl.filter((q) => !this.grid[`${q.i},${q.j}`] && !this.strm[`${q.i},${q.j}`]).map((q) => [q.i, q.j] as [number, number]);
        const pt = this.placeTile(t, free.length ? free : fallback);
        if (pt) {
          this.addB(pt[0], pt[1], t, 1, false);
          n++;
        }
      }
    }
    for (const t of [41, 42, 43]) {
      if (this.bl.some((b) => b.t === t)) continue;
      const free = freePool();
      const fallback = this.tl.filter((q) => !this.grid[`${q.i},${q.j}`] && !this.strm[`${q.i},${q.j}`]).map((q) => [q.i, q.j] as [number, number]);
      const pt = this.placeTile(t, free.length ? free : fallback);
      if (pt) {
        this.addB(pt[0], pt[1], t, 1, false);
        n++;
      }
    }

    // Place multiple novice training arenas (44) spaced apart so trainees never pile onto a single spot
    const targetNoviceArenas = Math.min(3, 2 + Math.floor(this.stage / 2));
    while (this.bl.filter((b) => b.t === 44 && !b.dead).length < targetNoviceArenas) {
      const existing44 = this.bl.filter((b) => b.t === 44 && !b.dead);
      const rawFree = freePool();
      const fallback = this.tl
        .filter((q) => !this.grid[`${q.i},${q.j}`] && !this.strm[`${q.i},${q.j}`])
        .map((q) => [q.i, q.j] as [number, number]);
      const basePool = rawFree.length ? rawFree : fallback;
      const spreadPool = existing44.length
        ? basePool.filter(([i, j]) => existing44.every((b) => Math.hypot(i - b.i, j - b.j) >= 2.2))
        : basePool;
      const pt = this.placeTile(44, spreadPool.length ? spreadPool : basePool);
      if (!pt) break;
      this.addB(pt[0], pt[1], 44, 1, false);
      n++;
    }

    // Starter small warehouse (t = 4) placed close to Sect Hall so all gathered goods stay in one place without cluttering the island
    if (!this.bl.some((b) => b.t === 4 && !b.dead)) {
      const nearDepotPool = this.tl
        .filter((q) => !this.grid[`${q.i},${q.j}`] && !this.strm[`${q.i},${q.j}`] && !this.street(q.i, q.j))
        .sort((a, b) => Math.hypot(a.x - this.BX, a.z - this.BZ) - Math.hypot(b.x - this.BX, b.z - this.BZ))
        .map((q) => [q.i, q.j] as [number, number]);
      const fallbackDepot = this.tl
        .filter((q) => !this.grid[`${q.i},${q.j}`] && !this.strm[`${q.i},${q.j}`])
        .sort((a, b) => Math.hypot(a.x - this.BX, a.z - this.BZ) - Math.hypot(b.x - this.BX, b.z - this.BZ))
        .map((q) => [q.i, q.j] as [number, number]);
      const depotPool = nearDepotPool.length ? nearDepotPool : fallbackDepot;
      if (depotPool.length) {
        const pt = depotPool[0];
        this.addB(pt[0], pt[1], 4, 1, false);
        n++;
      }
    }

    if (n && !silent) this.cb.toast('⛺ ค่ายพักศิษย์ 📦 คลังเก็บของ และลานฝึกทั้ง 5 สาย พร้อมแล้ว!');
  }

  public tavern(): { x: number; z: number; g: THREE.Group } | null {
    if (this.TV !== null) return this.TV || null;
    let best: { i: number; j: number; x: number; z: number } | null = null;
    let bestScore = -1e9;
    for (let i = 0; i < 9; i++) {
      for (let j = 0; j < 9; j++) {
        const x = i - 3.5;
        const z = j - 3.5;
        const d = Math.hypot(x - this.BX, z - this.BZ);
        const k = `${i},${j}`;
        if (d < 1.0 || d > 4.5 || this.grid[k] || this.strm[k] || !this.onLand(x, z)) continue;
        if (this.street(i, j)) continue;
        const hasStreet = N4.some(([a, e]) => this.walk(i + a, j + e) && this.street(i + a, j + e));
        const sc =
          (hasStreet ? 2.5 : 0) +
          (this.mod3(j) === 2 ? 1.2 : 0) +
          (j <= 2 || i <= 2 ? 0.8 : -0.6) -
          d * 0.7;
        if (sc > bestScore) {
          bestScore = sc;
          best = { i, j, x, z };
        }
      }
    }
    if (!best) {
      this.TV = false;
      return null;
    }
    this.grid[`${best.i},${best.j}`] = 1;
    const g = buildTavern();
    g.position.set(best.x, 0, best.z);
    g.rotation.y = this.faceAngle(best.i, best.j);
    this.scene.add(g);
    this.TV = { x: best.x, z: best.z, g };
    this.relocatePilesNear(best.x, best.z);
    this.syncTileProps();
    for (const o of this.bl) {
      if (Math.abs(o.i - best.i) + Math.abs(o.j - best.j) === 1) this.face(o);
    }
    return this.TV;
  }

  public expand(
    gems: number,
    auto: boolean,
    onSpend: (w: number, s: number, dt: number, wa: number, g: number) => void
  ): boolean {
    const c = COST[this.stage];
    if (!c) {
      if (!auto) this.cb.toast('เกาะใหญ่สุดแล้ว');
      return false;
    }
    if (this.wood < c[0] || this.stone < c[1] || this.dirt < c[2] || this.water < c[3] || gems < c[4]) {
      if (!auto) this.cb.toast(`ขยายเกาะต้องใช้ 🪵${c[0]} 🪨${c[1]} 🟤${c[2]} 💧${c[3]} 🪙${c[4]}`);
      return false;
    }
    onSpend(c[0], c[1], c[2], c[3], c[4]);
    this.stage++;
    const n = this.tl.length;
    this.grow(true);
    this.flow();
    this.cb.onExpandShadowFit();
    const free = this.tl.slice(n).filter((t) => !this.grid[`${t.i},${t.j}`] && !this.strm[`${t.i},${t.j}`]);
    const nodeTypes = [0, 1, 3, 4];
    for (let k = 0; k < 2 + this.stage * 2; k++) {
      const idx = this.pickNL(free);
      const t = free.splice(idx, 1)[0];
      if (t) this.mkNode(t.i, t.j, nodeTypes[k % nodeTypes.length]);
    }
    this.ensureCamp(true);
    this.shake = 0.7;
    this.fx.wave(0, 0, 0x66e0ff, 6 + this.stage * 1.5);
    this.cb.toast('🏝 ผลึกหัวใจดึงแผ่นดินใหม่ลอยขึ้นมา!');
    return true;
  }

  private isValidPrefixedVillagerName(name?: string): boolean {
    if (!name || LEGACY_VILLAGER_NAMES.includes(name)) return false;
    return VILLAGER_PREFIXES.some((prefix) => name.startsWith(prefix));
  }

  private assignVillagerIdentity(fallbackIdx = 0): { name: string; profile: VillagerProfile } {
    const used = new Set(this.vs.filter((q) => q.wk && q.name).map((q) => q.name!));
    return rollVillagerIdentity(used, fallbackIdx);
  }

  private rebuildWorkerMesh(v: VillagerEntity, existingIdx = 0): void {
    if (!v.wk || !v.m) return;
    const pos = v.m.position.clone();
    const rotY = v.m.rotation.y;
    this.scene.remove(v.m);
    const { g, u } = buildVillagerMesh(1, existingIdx, v.wStats?.specialty || 'novice', v.profile);
    g.userData = u;
    g.position.copy(pos);
    g.rotation.y = rotY;
    this.scene.add(g);
    v.m = g;
  }

  public addV(wk = 0, savedWorker?: WorkerSaveData): VillagerEntity {
    const existingWk = this.vs.filter((q) => q.wk).length;
    let identity: { name: string; profile: VillagerProfile } | null = null;
    if (wk) {
      if (savedWorker && this.isValidPrefixedVillagerName(savedWorker.name)) {
        const name = savedWorker.name!;
        const profile =
          savedWorker.profile ||
          inferVillagerProfileFromName(name) ||
          this.assignVillagerIdentity(existingWk).profile;
        identity = { name, profile };
      } else {
        identity = this.assignVillagerIdentity(existingWk);
      }
    }
    const initSpec = savedWorker?.wStats?.specialty || 'novice';
    const { g, u } = buildVillagerMesh(wk, existingWk, initSpec, identity?.profile);
    const sp0 = this.spot();
    g.userData = u;
    g.position.set(sp0.x, 0, sp0.z);
    this.scene.add(g);
    const rolled = wk ? rollWorkerStats(existingWk) : null;
    const v: VillagerEntity = {
      m: g,
      tx: g.position.x,
      tz: g.position.z,
      job: null,
      w: 0,
      n: 0,
      ph: rnd(0, 6),
      wk: wk ? 1 : 0,
      name: identity?.name,
      profile: identity?.profile,
      stamina: rolled ? rolled.maxStamina : undefined,
      maxStamina: rolled ? rolled.maxStamina : undefined,
      tired: false,
      manualRest: false,
      wStats: rolled ? rolled.wStats : undefined,
    };
    this.vs.push(v);
    return v;
  }

  public getWorkerCraftProficiency(v: VillagerEntity, craft: WorkerCraftKey): {
    exp: number;
    lv: number;
    spdBonus: number;
    yieldBonus: number;
  } {
    const ws = v.wStats;
    const exp =
      !ws
        ? 0
        : craft === 'farm'
        ? ws.expFarm ?? 0
        : craft === 'build'
        ? ws.expBuild ?? 0
        : craft === 'wood'
        ? ws.expWood ?? 0
        : ws.expMine ?? 0;
    const r = getWorkerCraftRank(exp);
    return { exp, lv: r.lv, spdBonus: r.spdBonus, yieldBonus: r.yieldBonus };
  }

  public recomputeWorkerStats(v: VillagerEntity, preserveStamRatio = true): void {
    if (!v.wk || !v.wStats) return;
    const ws = v.wStats;
    if (ws.baseGatherSpd == null) ws.baseGatherSpd = +Math.max(0.85, ws.gatherSpd - (ws.trainGather ?? 0)).toFixed(2);
    if (ws.baseBuildSpd == null) ws.baseBuildSpd = +Math.max(0.85, ws.buildSpd - (ws.trainBuild ?? 0)).toFixed(2);
    if (ws.baseMoveSpd == null) ws.baseMoveSpd = +Math.max(0.85, ws.moveSpd - (ws.trainMove ?? 0)).toFixed(2);
    if (ws.baseEndurance == null) ws.baseEndurance = +Math.max(0.85, ws.endurance - (ws.trainEndurance ?? 0)).toFixed(2);
    if (ws.baseYield == null) ws.baseYield = Math.max(0, ws.yieldBonus - (ws.trainYield ?? 0));
    ws.trainGather = ws.trainGather ?? 0;
    ws.trainBuild = ws.trainBuild ?? 0;
    ws.trainMove = ws.trainMove ?? 0;
    ws.trainEndurance = ws.trainEndurance ?? 0;
    ws.expFarm = ws.expFarm ?? 0;
    ws.expBuild = ws.expBuild ?? 0;
    ws.expWood = ws.expWood ?? 0;
    ws.expMine = ws.expMine ?? 0;
    ws.rank = (ws.rank ?? 0) as 0 | 1 | 2 | 3;
    if (ws.traitIdx == null) ws.traitIdx = getWorkerTraitIndexByName(ws.trait);

    const spec = computeWorkerSpecialty(ws);
    ws.specialty = spec.specialty;
    ws.specialtyLv = spec.specialtyLv;
    ws.trainYield = spec.specialtyLv >= 3 ? 2 : spec.specialtyLv >= 2 ? 1 : 0;

    ws.gatherSpd = +Math.max(0.8, ws.baseGatherSpd + ws.trainGather).toFixed(2);
    ws.buildSpd = +Math.max(0.8, ws.baseBuildSpd + ws.trainBuild).toFixed(2);
    ws.moveSpd = +Math.max(0.85, ws.baseMoveSpd + ws.trainMove).toFixed(2);
    ws.endurance = +Math.max(0.85, ws.baseEndurance + ws.trainEndurance).toFixed(2);
    ws.yieldBonus = Math.max(0, ws.baseYield + ws.trainYield);

    const oldMax = v.maxStamina || 100;
    const ratio = preserveStamRatio && oldMax > 0 ? Math.max(0, Math.min(1, (v.stamina ?? oldMax) / oldMax)) : null;
    v.maxStamina = Math.round(100 * ws.endurance);
    if (ratio !== null) v.stamina = Math.round(v.maxStamina * ratio);
    else if (v.stamina == null) v.stamina = v.maxStamina;
    else v.stamina = Math.min(v.maxStamina, v.stamina);

    setVillagerBackpack(v.m?.userData as Record<string, any> | undefined, ws.specialty);
  }

  public getWorkerSpeedFactor(v: VillagerEntity): number {
    if (!v.wk) return 1;
    const maxSt = v.maxStamina || 100;
    const stam = v.stamina ?? maxSt;
    return stam <= maxSt * 0.25 ? 0.8 : 1;
  }

  public grantWorkerTraining(v: VillagerEntity, craft: WorkerCraftKey, expGain?: number, silentPop = false): void {
    if (!v.wk || !v.wStats) return;
    const ws = v.wStats;
    const p = v.m.position;
    const prevSpec = ws.specialty || 'novice';
    const prevCraftLv = this.getWorkerCraftProficiency(v, craft).lv;
    const gain = expGain ?? (craft === 'build' ? 22 : 12);

    if (craft === 'farm') {
      ws.expFarm = (ws.expFarm ?? 0) + gain;
      ws.trainGather = +Math.min(0.45, (ws.trainGather ?? 0) + gain * 0.0011).toFixed(3);
      ws.trainEndurance = +Math.min(0.36, (ws.trainEndurance ?? 0) + gain * 0.0007).toFixed(3);
      ws.trainMove = +Math.min(0.3, (ws.trainMove ?? 0) + gain * 0.0004).toFixed(3);
    } else if (craft === 'build') {
      ws.expBuild = (ws.expBuild ?? 0) + gain;
      ws.trainBuild = +Math.min(0.55, (ws.trainBuild ?? 0) + gain * 0.0014).toFixed(3);
      ws.trainEndurance = +Math.min(0.36, (ws.trainEndurance ?? 0) + gain * 0.0007).toFixed(3);
      ws.trainMove = +Math.min(0.3, (ws.trainMove ?? 0) + gain * 0.0003).toFixed(3);
    } else if (craft === 'wood') {
      ws.expWood = (ws.expWood ?? 0) + gain;
      ws.trainGather = +Math.min(0.45, (ws.trainGather ?? 0) + gain * 0.0011).toFixed(3);
      ws.trainMove = +Math.min(0.3, (ws.trainMove ?? 0) + gain * 0.0006).toFixed(3);
      ws.trainEndurance = +Math.min(0.36, (ws.trainEndurance ?? 0) + gain * 0.0007).toFixed(3);
    } else {
      ws.expMine = (ws.expMine ?? 0) + gain;
      ws.trainGather = +Math.min(0.45, (ws.trainGather ?? 0) + gain * 0.0011).toFixed(3);
      ws.trainEndurance = +Math.min(0.36, (ws.trainEndurance ?? 0) + gain * 0.001).toFixed(3);
      ws.trainMove = +Math.min(0.3, (ws.trainMove ?? 0) + gain * 0.0005).toFixed(3);
    }

    this.recomputeWorkerStats(v, true);

    const newSpec = ws.specialty || 'novice';
    const newRank = getWorkerCraftRank(this.getWorkerCraftProficiency(v, craft).exp);
    if (newSpec !== prevSpec) {
      const specMeta = WORKER_SPECIALTIES[newSpec];
      this.fx.burst(p.x, 0.72, p.z, 0xffe08a, 10, 1.35, 0.06);
      this.cb.pop(p.x, p.z, `🎒 ${specMeta.icon} ชำนาญ${specMeta.name}!`);
      this.cb.toast(`🎒 ${v.name || 'ชาวบ้าน'} ฝึกฝนจนชำนาญ${specMeta.name} ได้รับ${specMeta.packName}!`);
    } else if (newRank.lv > prevCraftLv) {
      const craftMeta = WORKER_CRAFTS.find((c) => c.key === craft);
      this.fx.burst(p.x, 0.65, p.z, 0x8ef078, 8, 1.1, 0.05);
      this.cb.pop(p.x, p.z, `🌟 ${newRank.title}${craftMeta?.shortLabel || ''}`);
    } else if (!silentPop && ((craft === 'build' && gain >= 15) || (ws.trips > 0 && ws.trips % 4 === 0))) {
      const craftMeta = WORKER_CRAFTS.find((c) => c.key === craft);
      this.cb.pop(p.x, p.z, `📈 ${craftMeta?.icon || ''} +ชำนาญ`);
    }
  }

  public applyWorkerRankAndTrait(
    v: VillagerEntity,
    nextRank?: 0 | 1 | 2 | 3,
    nextTraitIdx?: number
  ): void {
    if (!v.wk) return;
    const ws = this.ensureWorkerStats(v);
    const rank = (nextRank ?? ws.rank ?? 0) as 0 | 1 | 2 | 3;
    const traitIdx = Math.max(
      0,
      Math.min(WORKER_TRAITS.length - 1, nextTraitIdx ?? ws.traitIdx ?? getWorkerTraitIndexByName(ws.trait))
    );
    const tr = WORKER_TRAITS[traitIdx];
    const base = computeWorkerBaseStats(traitIdx, rank);
    ws.rank = rank;
    ws.traitIdx = traitIdx;
    ws.trait = tr.trait;
    ws.traitIcon = tr.icon;
    ws.traitDesc = tr.desc;
    ws.baseGatherSpd = base.baseGatherSpd;
    ws.baseBuildSpd = base.baseBuildSpd;
    ws.baseMoveSpd = base.baseMoveSpd;
    ws.baseEndurance = base.baseEndurance;
    ws.baseYield = base.baseYield;
    this.recomputeWorkerStats(v, true);
    v.stamina = v.maxStamina;
    v.tired = false;
    const p = v.m.position;
    const rk = WORKER_RANK_TIERS[rank];
    this.fx.burst(p.x, 0.7, p.z, rank >= 3 ? 0xffe066 : rank >= 2 ? 0x7be3ff : 0x7ff08f, 10, 1.3, 0.06);
    this.cb.pop(p.x, p.z, `${rk.i} ${tr.icon} ${tr.trait}`);
  }

  public ensureWorkerStats(v: VillagerEntity): WorkerStats {
    if (!v.wStats || !v.maxStamina) {
      const idx = Math.max(0, this.vs.indexOf(v));
      const rolled = rollWorkerStats(idx);
      v.wStats = v.wStats || rolled.wStats;
      v.maxStamina = v.maxStamina || rolled.maxStamina;
      if (v.stamina == null) v.stamina = v.maxStamina;
    }
    if (v.wk) {
      const wkIdx = Math.max(
        0,
        this.vs.filter((q) => q.wk).indexOf(v)
      );
      if (!this.isValidPrefixedVillagerName(v.name)) {
        const id = this.assignVillagerIdentity(wkIdx);
        v.name = id.name;
        v.profile = id.profile;
        this.rebuildWorkerMesh(v, wkIdx);
      } else if (!v.profile) {
        v.profile = inferVillagerProfileFromName(v.name!) || this.assignVillagerIdentity(wkIdx).profile;
        this.rebuildWorkerMesh(v, wkIdx);
      }
    }
    if (v.wk) this.recomputeWorkerStats(v, false);
    if (v.stamina == null) v.stamina = v.maxStamina;
    return v.wStats;
  }

  public applyWorkerSave(v: VillagerEntity, saved?: WorkerSaveData): void {
    if (!v.wk || !saved) return;
    const wkIdx = Math.max(
      0,
      this.vs.filter((q) => q.wk).indexOf(v)
    );
    let needRebuild = false;
    if (this.isValidPrefixedVillagerName(saved.name)) {
      const nextProfile = saved.profile || inferVillagerProfileFromName(saved.name!) || v.profile;
      if (v.name !== saved.name || (saved.profile && v.profile !== saved.profile)) {
        needRebuild = v.profile !== nextProfile;
      }
      v.name = saved.name;
      v.profile = nextProfile;
    } else {
      const id = this.assignVillagerIdentity(wkIdx);
      v.name = id.name;
      v.profile = id.profile;
      needRebuild = true;
    }
    if (saved.wStats) {
      v.wStats = { ...saved.wStats };
    }
    if (saved.maxStamina != null && saved.maxStamina > 0) {
      v.maxStamina = saved.maxStamina;
    }
    if (saved.stamina != null) {
      v.stamina = Math.max(0, Math.min(v.maxStamina || 100, saved.stamina));
    }
    if (needRebuild) this.rebuildWorkerMesh(v, wkIdx);
    this.recomputeWorkerStats(v, false);
    v.tired = !!saved.tired;
    v.manualRest = !!saved.manualRest;
  }

  public toggleWorkerRest(v: VillagerEntity): void {
    if (!v.wk) return;
    this.ensureWorkerStats(v);
    const maxSt = v.maxStamina || 100;
    const p = v.m.position;
    if (v.manualRest || v.tired) {
      if ((v.stamina || 0) < maxSt * 0.25) {
        v.manualRest = false;
        this.cb.toast(`😮‍💨 ${v.name || 'ชาวบ้าน'} ยังเหนื่อยมาก รอพักฟื้นอีกสักครู่`);
        return;
      }
      v.manualRest = false;
      v.tired = false;
      this.brEnd(v);
      this.cb.pop(p.x, p.z, '💪 พร้อมลุย!');
    } else {
      v.manualRest = true;
      if (this.job && v.job && this.job === v.job) {
        this.job.savedW = v.w;
        if (v.sc) {
          this.scene.remove(v.sc);
          v.sc = null;
        }
        v.job = null;
        v.w = v.n = 0;
      }
      if (!v.carry) {
        v.task = null;
        v.pk = null;
        v.fe = null;
        v.w = v.n = 0;
        this.brStart(v, p);
      }
      this.cb.pop(p.x, p.z, '💤 สั่งพักผ่อน');
    }
  }

  public newV(wk = 0): VillagerEntity {
    const v = this.addV(wk);
    const p = v.m.position;
    const hs = this.bl.filter((b) => b.t === 2);
    const okPt = (x: number, z: number) => !!this.onLand(x, z) && !this.onRiver(x, z, 0.12);
    if (hs.length) {
      const b = pick(hs);
      const q = okPt(b.x + 0.65, b.z) ? { x: b.x + 0.65, z: b.z } : this.sideSpot(b.x, b.z, { x: b.x + 0.65, z: b.z }, 0.65);
      p.set(q.x, 0, q.z);
      this.fx.wave(p.x, p.z, 0xffe08a, 0.9);
      this.fx.burst(p.x, 0.5, p.z, 0xffe08a, 8, 1.2, 0.07);
      this.cb.toast(wk ? `🏠 ชาวบ้าน "${v.name}" ย้ายเข้ามาช่วยงานสำนัก!` : '🏠 ศิษย์เอกคนใหม่ย้ายเข้ามา!');
    } else {
      const q = okPt(this.BX + 0.78, this.BZ + 0.4)
        ? { x: this.BX + 0.78, z: this.BZ + 0.4 }
        : this.sideSpot(this.BX, this.BZ, { x: this.BX + 0.78, z: this.BZ + 0.4 }, 0.78);
      p.set(q.x, 0, q.z);
      this.fx.wave(p.x, p.z, 0xffe08a, 0.9);
      this.fx.burst(p.x, 0.5, p.z, 0xffe08a, 8, 1.2, 0.07);
      this.cb.toast(wk ? `🧑‍🌾 ชาวบ้าน "${v.name}" เดินทางมาถึงสำนักแล้ว` : '🏯 ศิษย์เอกคนใหม่เดินออกจากสำนัก!');
    }
    v.tx = p.x;
    v.tz = p.z;
    return v;
  }

  public walk(i: number, j: number, ex?: [number, number] | null): boolean {
    const k = `${i},${j}`;
    if (!this.land[k] || (i === this.FT[0] && j === this.FT[1])) return false;
    if (ex && ex[0] === i && ex[1] === j) return false;
    const g = this.grid[k];
    if (this.strm[k]) return typeof g === 'object' && g !== null && g.t === 26;
    return !g || (typeof g === 'object' && (g.t === 26 || DEC.includes(g.t)));
  }

  public comps(ex: [number, number] | null): { n: number; id: Record<string, number> } {
    const id: Record<string, number> = {};
    let n = 0;
    for (const t of this.tl) {
      const k = `${t.i},${t.j}`;
      if (id[k] != null || !this.walk(t.i, t.j, ex)) continue;
      n++;
      const q: [number, number][] = [[t.i, t.j]];
      id[k] = n;
      while (q.length) {
        const [a, b] = q.pop()!;
        for (const [x, y] of N4) {
          const kk = `${a + x},${b + y}`;
          if (id[kk] == null && this.walk(a + x, b + y, ex)) {
            id[kk] = n;
            q.push([a + x, b + y]);
          }
        }
      }
    }
    return { n, id };
  }

  public access(i: number, j: number, id: Record<string, number>): boolean {
    return N4.some(([a, e]) => id[`${i + a},${j + e}`] != null);
  }

  private mod3 = (n: number) => ((n % 3) + 3) % 3;

  private street = (i: number, j: number) => this.mod3(i) === 0 || this.mod3(j) === 0;

  private placeOld(t: number, free: [number, number][]): [number, number] | null {
    free = free.filter((c) => !(c[0] === this.FT[0] && c[1] === this.FT[1]) && !(c[0] === this.BT[0] && c[1] === this.BT[1]));
    if (!free.length) return null;
    if (t === 26) {
      const onWay = free.filter((c) => this.mod3(c[0]) === 0);
      return pick(onWay.length ? onWay : free);
    }
    const base = this.comps(null);
    const must: [number, number][] = [];
    for (const b of this.bl) if (b.t !== 26 && this.access(b.i, b.j, base.id)) must.push([b.i, b.j]);
    for (const nd of this.nodes) {
      const i = Math.round(nd.x + 3.5);
      const j = Math.round(nd.z + 3.5);
      if (this.access(i, j, base.id)) must.push([i, j]);
    }
    const big = !DEC.includes(t);
    let best: [number, number] | null = null;
    let bs = -1e9;
    for (const c of free) {
      const d = Math.hypot(c[0] - 3.5, c[1] - 3.5);
      let nb = 0;
      let acc = 0;
      for (const [a, e] of N4) {
        const i = c[0] + a;
        const j = c[1] + e;
        const q = this.grid[`${i},${j}`];
        if (typeof q === 'object' && q !== null && q.t !== 26) nb++;
        if (this.walk(i, j, c) && this.street(i, j)) acc++;
      }
      let q = Math.random() * 0.15;
      if ([2, 3, 4, 5, 15, 19, 21, 24].includes(t)) q -= d * 0.3;
      else if (t === 7 || t === 17) q += d * 0.3;
      else if (t === 0 || t === 20) q += nb * 0.3;
      if (this.street(c[0], c[1])) q -= big ? 12 : 8;
      q += Math.min(nb, 2) * 0.8 + (acc ? 1.2 : 0);
      if (q <= bs) continue;
      const r = this.comps(c);
      if (r.n > base.n) continue;
      if (!this.access(c[0], c[1], r.id)) continue;
      if (must.some(([i, j]) => !this.access(i, j, r.id))) continue;
      bs = q;
      best = c;
    }
    return best;
  }

  public placeTile(t: number, free: [number, number][]): [number, number] | null {
    free = free.filter((c) => !(c[0] === this.FT[0] && c[1] === this.FT[1]) && !(c[0] === this.BT[0] && c[1] === this.BT[1]));
    if (!free.length) return null;
    if (t === 26) return this.placeOld(t, free);

    const nonStreet = free.filter((c) => !this.street(c[0], c[1]));
    const waySide = nonStreet.filter((c) =>
      N4.some(([a, e]) => this.walk(c[0] + a, c[1] + e, c) && this.street(c[0] + a, c[1] + e))
    );
    const pool = waySide.length ? waySide : nonStreet;
    if (!pool.length) return this.placeOld(t, free);

    const z = ZN.find((zz) => zz.t.includes(t)) || ZN[0];
    const isDecor = DEC.includes(t) && !z.t.includes(t);

    const scoreTile = (c: [number, number]): number => {
      const bx = Math.floor(c[0] / 3);
      const bz = Math.floor(c[1] / 3);
      let s = 0;
      for (const b of this.bl) {
        if (b.t === 26 || DEC.includes(b.t)) continue;
        const sameZone = z.t.includes(b.t);
        if (Math.floor(b.i / 3) === bx && Math.floor(b.j / 3) === bz) {
          s += isDecor ? 0.4 : sameZone ? 3.2 : -1.8;
        }
        if (Math.abs(b.i - c[0]) + Math.abs(b.j - c[1]) === 1) {
          s += isDecor ? 0.9 : sameZone ? 1.8 : 0.3;
        }
      }
      // Also cluster next to Sect Hall when placing plaza/civic structures
      if (Math.floor(this.BT[0] / 3) === bx && Math.floor(this.BT[1] / 3) === bz) {
        s += z.n === 'plaza' ? 3.0 : -1.4;
      }
      const dist = Math.hypot(c[0] - 3.5 - z.a[0], c[1] - 3.5 - z.a[1]);
      s -= (dist * 0.75) / z.w;
      if (this.mod3(c[1]) === 2) s += 0.35;
      s += Math.random() * 0.04;
      return s;
    };

    const scored = pool.map((c) => ({ c, s: scoreTile(c) })).sort((a, b) => b.s - a.s);

    const base = this.comps(null);
    const must: [number, number][] = [];
    for (const b of this.bl) if (b.t !== 26 && this.access(b.i, b.j, base.id)) must.push([b.i, b.j]);
    for (const nd of this.nodes) {
      const i = Math.round(nd.x + 3.5);
      const j = Math.round(nd.z + 3.5);
      if (this.access(i, j, base.id)) must.push([i, j]);
    }
    for (const { c } of scored) {
      const r = this.comps(c);
      if (r.n > base.n) continue;
      if (!this.access(c[0], c[1], r.id)) continue;
      if (must.some(([i, j]) => !this.access(i, j, r.id))) continue;
      return c;
    }
    return this.placeOld(t, free);
  }

  public faceAngle(i: number, j: number): number {
    let bd: [number, number] | null = null;
    let bs = -1e9;
    for (const [a, e] of N4) {
      const ni = i + a;
      const nj = j + e;
      if (!this.walk(ni, nj)) continue;
      const isWay = this.street(ni, nj) ? 10 : 0;
      const orderPref = e === 1 ? 3.0 : a === 1 ? 2.0 : a === -1 ? 1.2 : 0.2;
      const opp = this.grid[`${i - a},${j - e}`];
      const backRow = typeof opp === 'object' && opp !== null && opp.t !== 26 ? 0.5 : 0;
      const sc = isWay + orderPref + backRow;
      if (sc > bs) {
        bs = sc;
        bd = [a, e];
      }
    }
    return bd ? Math.atan2(bd[0], bd[1]) : 0;
  }

  public face(b: BuildingEntry): void {
    if (b.t === 26 || b.t === 12 || !b.in) return;
    b.in.rotation.y = this.faceAngle(b.i, b.j);
  }

  public getActiveBuildProgress(): {
    t?: number;
    lv?: number;
    title: string;
    upgrade: boolean;
    pct: number;
    remSec: number;
    totalSec: number;
    x: number;
    z: number;
    builderName: string;
  } | null {
    if (!this.job) return null;
    const builders = this.vs.filter((v) => v.job === this.job);
    const bv = builders[0];
    const ht = this.job.ht || 6;
    const activeBuilders = builders.filter((u) => !u._mv && (u.look || 0) <= 0);
    const builderEffort = activeBuilders.length
      ? activeBuilders.reduce((sum, u, idx) => sum + (u.wStats?.buildSpd ?? 1) * (idx === 0 ? 1 : 0.6), 0)
      : bv?.wStats?.buildSpd ?? 1;
    const speedMult = (1 + (this.cb.getRestFlag() ? 0.5 : 0) + this.cb.getBuildSpeedBonus()) * builderEffort;
    const rate = 0.36 * speedMult;
    const wCur = Math.max(0, this.job.savedW ?? bv?.w ?? 0);
    const pct = Math.max(0, Math.min(100, Math.round((wCur / ht) * 100)));
    const totalSec = Math.max(1, ht / rate);
    const remSec = Math.max(0, (ht - wCur) / rate);
    return {
      t: this.job.t,
      lv: this.job.lv,
      title: this.job.title || 'สิ่งปลูกสร้าง',
      upgrade: !!this.job.upgrade,
      pct,
      remSec,
      totalSec,
      x: this.job.x,
      z: this.job.z,
      builderName: bv
        ? `${bv.name || 'ช่างก่อสร้าง'}${builders.length > 1 ? ` (+${builders.length - 1} ช่วย)` : ''}`
        : 'รอช่างฟื้นพลัง',
    };
  }

  public getVillagerWorkProgress(v: VillagerEntity): {
    pct: number;
    remSec: number;
    label: string;
    color: string;
  } | null {
    if (v.job && !v._mv && (v.look || 0) <= 0) {
      const ht = v.job.ht || 6;
      const activeBuilders = this.vs.filter((u) => u.job === v.job && !u._mv && (u.look || 0) <= 0);
      const effort = activeBuilders.length
        ? activeBuilders.reduce(
            (sum, u, idx) => sum + (u.wStats?.buildSpd ?? 1) * this.getWorkerSpeedFactor(u) * (idx === 0 ? 1 : 0.6),
            0
          )
        : (v.wStats?.buildSpd ?? 1) * this.getWorkerSpeedFactor(v);
      const rate = 0.36 * (1 + (this.cb.getRestFlag() ? 0.5 : 0) + this.cb.getBuildSpeedBonus()) * effort;
      const curW = Math.max(0, v.job.savedW ?? v.w ?? 0);
      const ratio = Math.max(0, Math.min(1, curW / ht));
      return {
        pct: Math.round(ratio * 100),
        remSec: Math.max(0, (ht - curW) / rate),
        label: v.job.upgrade ? 'กำลังอัปเกรด' : 'กำลังสร้าง',
        color: '#f5b840',
      };
    }
    if (v.task && !v.task.drop && !v._mv && (v.look || 0) <= 0 && (v.w || 0) > 0) {
      const nType = v.task.n?.t ?? 0;
      const dur = nType === 2 || this.tools ? 2 : 3.5;
      const rate = 0.36 * (v.wStats?.gatherSpd ?? 1) * this.getWorkerSpeedFactor(v);
      const ratio = Math.max(0, Math.min(1, (v.w || 0) / dur));
      const labels: Record<number, [string, string]> = {
        0: ['ตัดไม้', '#72cf5a'],
        1: ['ขุดหิน', '#78c8f0'],
        2: ['เก็บเกี่ยว', '#f2c94c'],
        3: ['ขุดดิน', '#c88c4e'],
        4: ['ตักน้ำ', '#4ad2ff'],
      };
      const [label, color] = labels[nType] || ['เก็บของ', '#80c8ff'];
      return {
        pct: Math.round(ratio * 100),
        remSec: Math.max(0, (dur - (v.w || 0)) / rate),
        label,
        color,
      };
    }
    if (v.pk?.td && v.pk.t > 0) {
      const ratio = Math.max(0, Math.min(1, v.pk.t / 5));
      return {
        pct: Math.round(ratio * 100),
        remSec: Math.max(0, (5 - v.pk.t) / 0.36),
        label: 'ดูแลแปลง',
        color: '#7cd96e',
      };
    }
    if (v.br && v.br.t > 0 && v.br.d > 0 && v.br.d < 100) {
      const ratio = Math.max(0, Math.min(1, v.br.t / v.br.d));
      return {
        pct: Math.round(ratio * 100),
        remSec: Math.max(0, (v.br.d - v.br.t) / 0.36),
        label: v.tea || v.br.k === 'teachat' ? 'จิบชา' : 'พักผ่อน',
        color: '#c4b8e8',
      };
    }
    return null;
  }

  public plan(forceManual = false, requestedType?: number): boolean {
    if (this.job) return false;
    let j: WorldState['job'] = null;
    if (this.rq.length && requestedType == null) {
      const r = this.rq.shift()!;
      j = {
        x: r.i - 3.5,
        z: r.j - 3.5,
        t: r.t,
        lv: 1,
        title: BUILDING_INFO[r.t]?.n || 'สิ่งปลูกสร้าง',
        upgrade: false,
        fn: () => this.addB(r.i, r.j, r.t, 1),
        c: [3, 1],
        rb: r,
      };
    } else {
      if (!forceManual && !this.cb.isAutoBuildEnabled()) return false;
      const all = this.tl.filter((t) => !this.grid[`${t.i},${t.j}`]).map((t) => [t.i, t.j] as [number, number]);
      const free = all.filter((c) => !this.strm[`${c[0]},${c[1]}`]);
      const sfree = all.filter((c) => this.strm[`${c[0]},${c[1]}`]);
      const cnt = Array<number>(48).fill(0);
      for (const b of this.bl) cnt[b.t]++;
      const opts: { t: number; s: number; nb?: ReturnType<WorldCallbacks['getNbProposal']> }[] = [];
      const nb = this.cb.getNbProposal(free.length > 0, requestedType);
      if (nb) opts.push({ t: -2, s: 3.0, nb });
      if (requestedType == null && sfree.length && this.popN >= 3 && cnt[26] < 2 + (this.stage >> 1)) {
        opts.push({ t: 26, s: 1.3 / (1 + cnt[26]) });
      }
      opts.sort((a, b) => b.s - a.s);
      for (const o of opts) {
        let jj: WorldState['job'] = null;
        if (o.t === -2 && o.nb) {
          const n = o.nb;
          if (n.b) {
            const b = n.b;
            jj = {
              x: b.x,
              z: b.z,
              c: [0, 0],
              ht: HTF(n.t, n.L),
              t: n.t,
              lv: n.L,
              title: `${BUILDING_INFO[n.t]?.n || 'อาคารสำนัก'} Lv.${n.L}`,
              upgrade: true,
              pay: n.pay,
              fn: () => {
                if (!b.dead) {
                  b.l = n.L;
                  this.setB(b);
                  this.cb.pop(b.x, b.z, `⬆️Lv${n.L}`);
                }
              },
            };
          } else {
            const c = this.placeTile(n.t, free);
            if (!c) continue;
            jj = {
              x: c[0] - 3.5,
              z: c[1] - 3.5,
              c: [0, 0],
              ht: HTF(n.t, 1),
              t: n.t,
              lv: 1,
              title: `${BUILDING_INFO[n.t]?.n || 'อาคารสำนัก'} Lv.1`,
              upgrade: false,
              pay: n.pay,
              fn: () => {
                this.addB(c[0], c[1], n.t, 1);
                if (NM[n.t]) this.cb.toast(NM[n.t]);
              },
            };
          }
        } else {
          const c = this.placeTile(o.t, sfree);
          if (!c) continue;
          jj = {
            x: c[0] - 3.5,
            z: c[1] - 3.5,
            c: COSTB[o.t] || [4, 2],
            t: o.t,
            lv: 1,
            title: BUILDING_INFO[o.t]?.n || 'สิ่งปลูกสร้าง',
            upgrade: false,
            fn: () => {
              this.addB(c[0], c[1], o.t, 1);
              if (NM[o.t]) this.cb.toast(NM[o.t]);
            },
          };
        }
        if (jj && this.wood >= jj.c[0] && this.stone >= jj.c[1]) {
          j = jj;
          break;
        }
      }
    }
    if (!j) return false;
    if (this.wood < j.c[0] || this.stone < j.c[1]) {
      if (j.rb) this.rq.unshift(j.rb);
      return false;
    }
    this.job = j;
    let bv: VillagerEntity | null = null;
    let bd = 1e9;
    for (const v of this.vs) {
      if (v.wk && !v.job && !v.rest && !v.tired && !v.manualRest) {
        const buildAffinity = ((v.wStats?.buildSpd ?? 1) - 1) * 4 + (v.wStats?.specialty === 'build' ? 2.5 : 0);
        const d = Math.hypot(v.m.position.x - j.x, v.m.position.z - j.z) - buildAffinity;
        if (d < bd) {
          bd = d;
          bv = v;
        }
      }
    }
    if (bv) {
      this.wood -= j.c[0];
      this.stone -= j.c[1];
      if (j.pay) j.pay();
      bv.task = null;
      bv.w = bv.n = 0;
      bv.job = j;
      bv.look = rnd(0.5, 1.2);
      bv.lk = null;
      const q = this.sideSpot(j.x, j.z, bv.m.position, 0.64, bv);
      bv.tx = q.x;
      bv.tz = q.z;
      bv.jt = 0;
      return true;
    } else {
      this.job = null;
      if (j.rb) this.rq.unshift(j.rb);
      return false;
    }
  }

  public obsList(): ObstacleBox[] {
    const O: ObstacleBox[] = [];
    this.OW = [[this.FX, this.FZ, 0.58, 0.58]];
    for (const t of this.tl) {
      const k = `${t.i},${t.j}`;
      if (!this.strm[k] || (t.i === this.FT[0] && t.j === this.FT[1])) continue;
      if (!this.hasBr(t.i, t.j)) this.OW.push([t.x, t.z, 0.5, 0.28]);
      else {
        if (!this.hasBr(t.i - 1, t.j)) this.OW.push([t.x - 0.46, t.z, 0.04, 0.28]);
        if (!this.hasBr(t.i + 1, t.j)) this.OW.push([t.x + 0.46, t.z, 0.04, 0.28]);
      }
    }
    for (const o of this.OW) O.push(o);
    for (const b of this.bl) {
      if (b.t === 26 || b.dead) continue;
      if (b.t === 28 || b.t === 29 || b.t === 30 || (b.t >= 41 && b.t <= 44)) {
        O.push([b.x, b.z, 0.44, 0.44]);
        continue;
      }
      if (DEC.includes(b.t)) {
        const rad =
          b.t === 21 || b.t === 24
            ? 0.44
            : b.t === 25
            ? 0.38
            : b.t === 10 || b.t === 14 || b.t === 22 || b.t === 27
            ? 0.34
            : b.t === 12
            ? 0.28
            : 0.3;
        O.push([b.x, b.z, rad, rad]);
        continue;
      }
      O.push([b.x, b.z, 0.46, 0.46]);
    }
    if (this.TV && typeof this.TV === 'object') {
      O.push([this.TV.x, this.TV.z, 0.48, 0.48]);
    }
    for (const n of this.nodes) {
      if (n.m.visible && (n.hp > 0 || n.t === 0)) {
        const r = n.t === 0 ? 0.14 : 0.24;
        O.push([n.x, n.z, r, r]);
      }
    }
    for (const o of this.gp) {
      const sc = 0.86 + Math.min(6, o.n) * 0.055;
      const r = (o.t === 1 || o.t === 3 || o.t === 4 ? 0.27 : o.t === 0 ? 0.23 : 0.2) * sc;
      O.push([o.x, o.z, r, r]);
    }
    O.push([this.BX, this.BZ, 0.58, 0.58]);
    if (this.job) O.push([this.job.x, this.job.z, 0.46, 0.46]);
    return O;
  }

  private pushBox(a: THREE.Vector3, ra: number, o: ObstacleBox): void {
    const dx = a.x - o[0];
    const dz = a.z - o[1];
    const qx = Math.max(-o[2], Math.min(o[2], dx));
    const qz = Math.max(-o[3], Math.min(o[3], dz));
    const ex = dx - qx;
    const ez = dz - qz;
    const d = Math.hypot(ex, ez);
    if (d >= ra) return;
    if (d > 1e-4) {
      const k = (ra - d) / d;
      a.x += ex * k;
      a.z += ez * k;
    } else {
      const px = o[2] - Math.abs(dx);
      const pz = o[3] - Math.abs(dz);
      if (px < pz) a.x += (dx < 0 ? -1 : 1) * (px + ra);
      else a.z += (dz < 0 ? -1 : 1) * (pz + ra);
    }
  }

  private solid(p: THREE.Vector3, ra: number, OB: ObstacleBox[]): void {
    for (const o of OB) {
      const dx = p.x - o[0];
      const dz = p.z - o[1];
      const ex = o[2] + ra * 0.9;
      const ez = o[3] + ra * 0.9;
      if (Math.abs(dx) >= ex || Math.abs(dz) >= ez) continue;
      const rawCandidates: [number, number][] = [
        [o[0] + ex + 0.01, p.z],
        [o[0] - ex - 0.01, p.z],
        [p.x, o[1] + ez + 0.01],
        [p.x, o[1] - ez - 0.01],
      ];
      const c = rawCandidates.sort(
        (u, w) => Math.hypot(u[0] - p.x, u[1] - p.z) - Math.hypot(w[0] - p.x, w[1] - p.z)
      );
      let ok: [number, number] | null = null;
      for (const q of c) {
        if (!this.onLand(q[0], q[1]) || this.onRiver(q[0], q[1])) continue;
        if (OB.some((o2) => o2 !== o && Math.abs(q[0] - o2[0]) < o2[2] + ra * 0.9 && Math.abs(q[1] - o2[1]) < o2[3] + ra * 0.9)) {
          continue;
        }
        ok = q;
        break;
      }
      if (!ok) ok = c.find((q) => this.onLand(q[0], q[1]) && !this.onRiver(q[0], q[1])) || c.find((q) => this.onLand(q[0], q[1])) || c[0];
      p.x = ok[0];
      p.z = ok[1];
    }
  }

  public sepPoint(p: THREE.Vector3, ra = 0.14, avoidActors = false): void {
    const OB = this.OBC.length ? this.OBC : (this.OBC = this.obsList());
    if (avoidActors) {
      for (let i = 0; i < this.vs.length; i++) {
        const v = this.vs[i];
        if (v.hold || (v.drop || 0) > 0) continue;
        const u = v.m.position;
        const dx = p.x - u.x;
        const dz = p.z - u.z;
        const d = Math.hypot(dx, dz);
        const minD = 0.36;
        if (d < minD) {
          if (d < 1e-4) {
            const ang = i * 2.1;
            p.x += Math.sin(ang) * minD * 0.35;
            p.z += Math.cos(ang) * minD * 0.35;
          } else {
            const push = Math.min(0.06, (minD - d) * 0.35);
            p.x += (dx / d) * push;
            p.z += (dz / d) * push;
          }
        }
      }
    }
    for (const o of OB) this.pushBox(p, ra, o);
    this.keep(p, Math.max(0.14, ra));
    this.solid(p, ra, OB);
    if (this.onRiver(p.x, p.z)) this.keep(p, Math.max(0.14, ra));
  }

  public sepAll(): void {
    const OB = this.OBC.length ? this.OBC : (this.OBC = this.obsList());
    const Ls: [THREE.Vector3 & { ghost?: number }, number, boolean][] = [];
    for (const v of this.vs) {
      if (!v.hold && !((v.drop || 0) > 0)) {
        Ls.push([v.m.position as THREE.Vector3 & { ghost?: number }, 0.12, !v._mv]);
      }
    }

    // Gentle pairwise separation on Sect Island: stationary actors keep their seat, passersby glide around smoothly
    const minActorDist = 0.34;
    for (let i = 0; i < Ls.length; i++) {
      const [a, , aBusy] = Ls[i];
      if ((a.ghost || 0) > 0) continue;
      for (let j = i + 1; j < Ls.length; j++) {
        const [b, , bBusy] = Ls[j];
        if ((b.ghost || 0) > 0) continue;
        const dx = a.x - b.x;
        const dz = a.z - b.z;
        const d = Math.hypot(dx, dz);
        const reqD = aBusy && bBusy ? 0.24 : minActorDist;
        if (d < reqD) {
          let nx: number;
          let nz: number;
          if (d < 1e-4) {
            const ang = (i * 2.3 + j * 1.7) % (Math.PI * 2);
            nx = Math.sin(ang);
            nz = Math.cos(ang);
          } else {
            nx = dx / d;
            nz = dz / d;
          }
          const gap = Math.min(0.08, (reqD - d) * 0.55);
          if (aBusy && !bBusy) {
            b.x -= nx * gap;
            b.z -= nz * gap;
          } else if (!aBusy && bBusy) {
            a.x += nx * gap;
            a.z += nz * gap;
          } else {
            const push = gap * (aBusy && bBusy ? 0.3 : 0.5);
            a.x += nx * push;
            a.z += nz * push;
            b.x -= nx * push;
            b.z -= nz * push;
          }
        }
      }
      if (this.masterPos) {
        const dx = a.x - this.masterPos.x;
        const dz = a.z - this.masterPos.z;
        const d = Math.hypot(dx, dz);
        const minMasterDist = 0.36;
        if (d < minMasterDist) {
          if (d < 1e-4) {
            const ang = (i * 2.1) % (Math.PI * 2);
            a.x += Math.sin(ang) * 0.08;
            a.z += Math.cos(ang) * 0.08;
          } else {
            const push = Math.min(0.08, (minMasterDist - d) * 0.5);
            a.x += (dx / d) * push;
            a.z += (dz / d) * push;
          }
        }
      }
    }

    for (let i = 0; i < Ls.length; i++) {
      const [a, ra] = Ls[i];
      if ((a.ghost || 0) > 0) {
        // Airborne actors vault freely over buildings, trees, fountain & river; only clamp to island edge
        this.keep(a, 0.12, true);
        continue;
      }
      for (const o of OB) this.pushBox(a, ra, o);
      this.keep(a, 0.16, false);
      this.solid(a, ra, OB);
      if (this.onRiver(a.x, a.z)) this.keep(a, 0.16, false);
    }
  }

  private crossRiverX(p: THREE.Vector3, tx: number, tz: number, ra: number): number | null {
    const crossOpposite = (p.z - this.FZ) * (tz - this.FZ) < 0;
    const onApproach = Math.abs(p.z - this.FZ) < 0.45 && Math.abs(tz - this.FZ) > 0.25;
    if (!crossOpposite && !onApproach) return null;
    const denom = tz - p.z;
    const f = Math.abs(denom) > 1e-4 ? Math.max(0, Math.min(1, (this.FZ - p.z) / denom)) : 0.5;
    const xc = p.x + (tx - p.x) * f;
    if (!this.onRiver(xc, this.FZ, ra * 0.6)) return null;
    const cs: number[] = [];
    for (const b of this.bl) if (b.t === 26 && !b.dead) cs.push(b.x);
    for (let k = 1; k <= 4; k++) {
      const px = this.FX + k;
      if (this.onLand(px, this.FZ) && (!this.grid[`${this.FT[0] + k},${this.FT[1]}`] || this.hasBr(this.FT[0] + k, this.FT[1]))) {
        cs.push(px);
        break;
      }
    }
    if (!cs.length && this.onLand(this.FX + 0.85, this.FZ)) cs.push(this.FX + 0.85);
    let bx: number | null = null;
    let bd = 1e9;
    for (const x of cs) {
      const dd = Math.hypot(x - p.x, this.FZ - p.z) + Math.hypot(tx - x, tz - this.FZ);
      if (dd < bd) {
        bd = dd;
        bx = x;
      }
    }
    return bx;
  }

  public steer(
    p: any,
    ux: number,
    uz: number,
    ra: number,
    d: number,
    land: boolean,
    targetX?: number,
    targetZ?: number,
    dt = 0.016,
    actorSelf?: VillagerEntity
  ): [number, number] {
    const tx0 = targetX ?? p.x + ux * d;
    const tz0 = targetZ ?? p.z + uz * d;
    const cx = this.crossRiverX(p, tx0, tz0, ra);
    if (cx != null) {
      const exitZ = this.FZ + (tz0 >= this.FZ ? 0.44 : -0.44);
      const dx = cx - p.x;
      const dz = Math.abs(p.x - cx) < 0.28 ? exitZ - p.z : this.FZ - p.z;
      const l = Math.hypot(dx, dz) || 1;
      ux = dx / l;
      uz = dz / l;
    }

    // Gentle tangential + repulsive steering around neighboring actors on Sect Island
    if (d > 0.34) {
      let pax = 0;
      let paz = 0;
      const avoidR = 0.48;
      for (let i = 0; i < this.vs.length; i++) {
        const u = this.vs[i];
        if (u === actorSelf || u.hold || (u.drop || 0) > 0) continue;
        const up = u.m.position;
        if (Math.hypot(up.x - tx0, up.z - tz0) < 0.28) continue;
        const adx = p.x - up.x;
        const adz = p.z - up.z;
        const ad = Math.hypot(adx, adz);
        if (ad > 1e-4 && ad < avoidR) {
          const w = ((avoidR - ad) / avoidR) * (u._mv ? 0.55 : 0.9);
          const rx = adx / ad;
          const rz = adz / ad;
          // Push slightly outward + slide tangentially along the side matching current heading
          const side = ux * -rz + uz * rx >= 0 ? 1 : -1;
          pax += (rx * 0.65 - rz * side * 0.55) * w;
          paz += (rz * 0.65 + rx * side * 0.55) * w;
        }
      }
      if (actorSelf && this.masterPos && Math.hypot(this.masterPos.x - tx0, this.masterPos.z - tz0) >= 0.3) {
        const adx = p.x - this.masterPos.x;
        const adz = p.z - this.masterPos.z;
        const ad = Math.hypot(adx, adz);
        if (ad > 1e-4 && ad < 0.5) {
          const w = ((0.5 - ad) / 0.5) * 0.95;
          const rx = adx / ad;
          const rz = adz / ad;
          const side = ux * -rz + uz * rx >= 0 ? 1 : -1;
          pax += (rx * 0.65 - rz * side * 0.55) * w;
          paz += (rz * 0.65 + rx * side * 0.55) * w;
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
    }

    const a0 = Math.atan2(ux, uz);
    const L = Math.min(ra + 0.6, d < 1.0 ? Math.max(0.26, d * 0.88) : ra + 0.6);
    if (p.ss == null) p.ss = Math.random() < 0.5 ? -1 : 1;
    const checkBuildings = !(p.ghost > 0);
    const OB = this.OBC.length ? this.OBC : (this.OBC = this.obsList());
    const bk = (a: number) => {
      const sx = Math.sin(a);
      const sz = Math.cos(a);
      for (const distScale of [0.3, 0.64, 1]) {
        const x = p.x + sx * L * distScale;
        const z = p.z + sz * L * distScale;
        if (land && !this.onLand(x, z)) return true;
        if (this.onRiver(x, z, ra * 0.45)) return true;
        for (const o of this.OW) if (Math.abs(x - o[0]) < o[2] + ra && Math.abs(z - o[1]) < o[3] + ra) return true;
        if (checkBuildings) {
          for (const o of OB) {
            if (
              Math.abs(tx0 - o[0]) < o[2] + ra * 0.85 &&
              Math.abs(tz0 - o[1]) < o[3] + ra * 0.85 &&
              Math.hypot(p.x - tx0, p.z - tz0) <= Math.max(o[2], o[3]) + ra + 0.28
            ) {
              continue;
            }
            if (Math.abs(x - o[0]) < o[2] + ra && Math.abs(z - o[1]) < o[3] + ra) return true;
          }
        }
      }
      return false;
    };

    let a = a0;
    if (bk(a0)) {
      let bestAng: number | null = null;
      let bestScore = -1e9;
      // Score all candidate detour rays; prefer keeping p.ss side to prevent left-right corner oscillation
      for (const m of [0.38, 0.76, 1.16, 1.6, 2.08, 2.55, 2.95]) {
        for (const sg of [p.ss, -p.ss]) {
          const candA = a0 + sg * m;
          if (!bk(candA)) {
            const sideBias = sg === p.ss ? 0.55 : 0;
            const sc = Math.cos(m) + sideBias - m * 0.25;
            if (sc > bestScore) {
              bestScore = sc;
              bestAng = candA;
            }
          }
        }
        if (bestAng !== null && m <= 1.2) break;
      }
      if (bestAng !== null) {
        const diff = Math.atan2(Math.sin(bestAng - a0), Math.cos(bestAng - a0));
        if (Math.abs(diff) > 0.2) p.ss = diff >= 0 ? 1 : -1;
        a = bestAng;
      } else {
        // Boxed in: choose probe direction with maximum clearance from nearest obstacle
        let bestClear = -1e9;
        for (let k = 0; k < 12; k++) {
          const ca = (k / 12) * Math.PI * 2;
          const px = p.x + Math.sin(ca) * 0.35;
          const pz = p.z + Math.cos(ca) * 0.35;
          if (land && !this.onLand(px, pz)) continue;
          if (this.onRiver(px, pz, ra * 0.35)) continue;
          let minGap = 1e9;
          for (const o of OB) {
            minGap = Math.min(minGap, Math.hypot(px - o[0], pz - o[1]) - Math.max(o[2], o[3]));
          }
          if (minGap > bestClear) {
            bestClear = minGap;
            a = ca;
          }
        }
      }
    }

    const tx = Math.sin(a);
    const tz = Math.cos(a);
    const rate = d < 0.3 ? 22 : 13;
    const kSmooth = 1 - Math.exp(-rate * Math.max(0.008, dt));
    p.sdx = p.sdx == null ? tx : p.sdx + (tx - p.sdx) * kSmooth;
    p.sdz = p.sdz == null ? tz : p.sdz + (tz - p.sdz) * kSmooth;
    const n = Math.hypot(p.sdx, p.sdz) || 1;
    return [p.sdx / n, p.sdz / n];
  }

  public jy(p: THREE.Vector3): number {
    const d = Math.abs(p.z - this.FZ);
    if (d > 0.48) return 0;
    const ti = Math.round(p.x + 3.5);
    if (this.hasBr(ti, this.FT[1]) && Math.abs(p.x - (ti - 3.5)) < 0.38) {
      return d < 0.35 ? 0.115 : 0.115 * Math.max(0, (0.48 - d) / 0.13);
    }
    return 0;
  }

  public brEnd(v: VillagerEntity): void {
    v.br = null;
    v.w = v.n = 0;
  }

  public brStart(v: VillagerEntity, p: THREE.Vector3): void {
    const OB = this.OBC.length ? this.OBC : (this.OBC = this.obsList());
    const clearSpot = (X: number, Z: number) =>
      this.onLand(X, Z) &&
      !this.onRiver(X, Z, 0.12) &&
      !OB.some((o) => Math.abs(X - o[0]) < o[2] + 0.16 && Math.abs(Z - o[1]) < o[3] + 0.16);

    if (v.wk && v.tea) {
      v.tea = 0;
      const tv = this.tavern();
      if (tv) {
        const teaMate = this.vs.find(
          (u) =>
            u !== v &&
            !u.hold &&
            u.br &&
            u.br.k === 'teachat' &&
            !u.br.p &&
            Math.hypot(u.br.x - tv.x, u.br.z - tv.z) < 1.45
        );
        const spotFree = (qx: number, qz: number) =>
          clearSpot(qx, qz) && !this.isSpotOccupied(qx, qz, v, 0.44);
        let sx = tv.x;
        let sz = tv.z;
        if (teaMate) {
          for (let k = 0; k < 8; k++) {
            const ang = Math.atan2(tv.z - teaMate.br.z, tv.x - teaMate.br.x) + (k - 3.5) * 0.55;
            const qx = teaMate.br.x + Math.cos(ang) * 0.62;
            const qz = teaMate.br.z + Math.sin(ang) * 0.62;
            if (spotFree(qx, qz)) {
              sx = qx;
              sz = qz;
              break;
            }
          }
        }
        if (Math.hypot(sx - tv.x, sz - tv.z) < 0.55) {
          for (let ring = 0; ring < 2 && Math.hypot(sx - tv.x, sz - tv.z) < 0.55; ring++) {
            const dist = 0.7 + ring * 0.24;
            const offset = Math.random() * 6.283;
            for (let k = 0; k < 10; k++) {
              const a = offset + (k / 10) * Math.PI * 2;
              const qx = tv.x + Math.cos(a) * dist;
              const qz = tv.z + Math.sin(a) * dist;
              if (spotFree(qx, qz)) {
                sx = qx;
                sz = qz;
                break;
              }
            }
          }
        }
        if (Math.hypot(sx - tv.x, sz - tv.z) < 0.55) {
          const q = this.sideSpot(tv.x, tv.z, p, 0.72, v);
          sx = q.x;
          sz = q.z;
        }
        v.br = {
          k: 'teachat',
          x: sx,
          z: sz,
          t: 0,
          d: rnd(8, 12),
          to: 14,
          p: teaMate || undefined,
          hubX: tv.x,
          hubZ: tv.z,
          o: (Math.random() * 5) | 0,
        };
        if (teaMate && !teaMate.br.p) teaMate.br.p = v;
        v.task = null;
        v.w = v.n = 0;
        this.cb.pop(tv.x, tv.z, '🍵');
        return;
      }
    }
    const fr = this.vs.filter((u) => u !== v && !u.br && !u.pk && !u.job && !u.carry && !u.hold && !((u.drop || 0) > 0));
    const op: [string, number][] = [
      ['sit', 3],
      ['drink', 3],
      ['stretch', 3],
      ['look', 2.5],
    ];
    if (fr.length) op.push(['chat', 5]);
    if (this.food > 5) op.push(['eat', 2]);
    if (this.popN >= 3 && this.food > 15) op.push(['dance', 1.6]);
    let sm = 0;
    for (const q of op) sm += q[1];
    let r = Math.random() * sm;
    let k = 'sit';
    for (const q of op) {
      if ((r -= q[1]) <= 0) {
        k = q[0];
        break;
      }
    }
    if (k === 'chat') {
      const u = pick(fr);
      const a = u.m.position;
      const dx = a.x - p.x;
      const dz = a.z - p.z;
      const l = Math.hypot(dx, dz) || 1;
      const baseA = Math.atan2(dz / l, dx / l);
      const mx = (p.x + a.x) / 2;
      const mz = (p.z + a.z) / 2;
      const dd = rnd(7, 11);
      for (const off of [0, 0.78, -0.78, 1.57]) {
        const ux = Math.cos(baseA + off);
        const uz = Math.sin(baseA + off);
        const ax = mx - ux * 0.34;
        const az = mz - uz * 0.34;
        const bx = mx + ux * 0.34;
        const bz = mz + uz * 0.34;
        if (clearSpot(ax, az) && clearSpot(bx, bz)) {
          v.br = { k, x: ax, z: az, t: 0, d: dd, to: 12, p: u, o: 0 };
          u.br = { k, x: bx, z: bz, t: 0, d: dd, to: 12, p: v, o: 1 };
          u.task = null;
          u.w = u.n = 0;
          v.task = null;
          v.w = v.n = 0;
          return;
        }
      }
      k = 'look';
    }
    let x: number;
    let z: number;
    let d = rnd(3.5, 6);
    if (k === 'drink') {
      const q = this.sideSpot(this.FX, this.FZ, p, 0.74, v);
      if (this.grid[`${Math.round(q.x + 3.5)},${Math.round(q.z + 3.5)}`] || !this.onLand(q.x, q.z) || this.onRiver(q.x, q.z, 0.08)) {
        k = 'look';
        const w = this.spot();
        x = w.x;
        z = w.z;
      } else {
        x = q.x;
        z = q.z;
      }
    } else {
      const q = this.spot();
      x = q.x;
      z = q.z;
      if (k === 'sit' || k === 'eat') d = rnd(6, 10);
      if (k === 'dance') d = rnd(4, 6.5);
    }
    v.br = { k, x, z, t: 0, d, to: 12, o: (Math.random() * 5) | 0 };
    v.task = null;
    v.w = v.n = 0;
  }

  private brPose(v: VillagerEntity, p: THREE.Vector3, dt: number) {
    const b = v.br;
    const k = b.k;
    const adt = dt / 0.36;
    const o = { a0: 0, a1: 0, ln: 0, by: 0, rz: 0, hop: 0, sitL: 0, sw: 0 };
    const cl = (x: number) => Math.max(0, Math.min(1, x));
    const ss = (x: number) => {
      x = cl(x);
      return x * x * (3 - 2 * x);
    };
    if (!(b.t > 0)) {
      b.t = 0.001;
      b.at = 0;
      b.yaw = v.m.rotation.y;
      const ic: Record<string, string> = { sit: '😮‍💨', eat: '🍞', stretch: '🥱', look: '👀', dance: '🎵', drink: '💧', chat: '💬', teachat: '🍵' };
      if (ic[k]) this.cb.pop(p.x, p.z, ic[k]);
    }
    b.t += dt;
    b.at = (b.at || 0) + adt;
    const t = b.t;
    const e = Math.min(ss(t / 0.2), ss((b.d - t) / 0.2));
    const br = Math.sin(this.atime * 2.2) * 0.02;
    if (t >= b.d) {
      if (v.wk && (v.tired || v.manualRest)) {
        b.d = t + 4.5;
      } else {
        if (k === 'chat' || k === 'drink' || k === 'teachat') {
          this.cb.pop(p.x, p.z, k === 'drink' ? '😋' : '😄');
        }
        this.brEnd(v);
        return o;
      }
    }
    if (k === 'sit' || k === 'eat') {
      if (b.hubX != null && b.hubZ != null) {
        turn(v.m, Math.atan2(b.hubX - p.x, b.hubZ - p.z), adt * 7);
      }
      o.by = -0.2 * e;
      o.sitL = -1.45 * e;
      o.ln = 0.14 * e + br;
      o.a0 = o.a1 = -0.55 * e;
      if (k === 'sit') {
        const w = (b.at + b.o) % 5;
        if (w > 3 && w < 4.3 && e > 0.9) {
          const q = ss((w - 3) / 0.3) * ss((4.3 - w) / 0.3);
          o.a1 = -0.55 * (1 - q) - 2.7 * q + Math.sin(this.atime * 9) * 0.1 * q;
          o.ln = 0.1;
        }
      } else {
        const q = Math.sin(this.atime * 4.5) * 0.5 + 0.5;
        o.a1 = -0.6 - 1.7 * q * e;
        o.a0 = -0.5 * e;
      }
    } else if (k === 'teachat') {
      const peer = b.p as VillagerEntity | undefined;
      const peerAlive = !!(peer && peer.br && !peer.hold && !((peer.drop || 0) > 0));
      if (!peerAlive && b.p) {
        b.p = undefined;
      }
      if (peerAlive && peer) {
        const pp = peer.m.position;
        turn(v.m, Math.atan2(pp.x - p.x, pp.z - p.z), adt * 8);
      } else if (b.hubX != null && b.hubZ != null) {
        turn(v.m, Math.atan2(b.hubX - p.x, b.hubZ - p.z), adt * 7);
      }
      o.by = -0.2 * e;
      o.sitL = -1.45 * e;
      const slot = Math.floor(this.atime / 2.1 + b.o);
      const mode = ((slot % 3) + 3) % 3; // 0: talking/gesturing, 1: sipping tea, 2: nodding/listening
      if (mode === 0) {
        o.ln = (0.1 + Math.sin(this.atime * 7.5) * 0.05) * e;
        o.a0 = (-0.52 + Math.sin(this.atime * 7.2) * 0.34) * e;
        o.a1 = (-0.98 + Math.cos(this.atime * 6.6) * 0.42) * e;
        o.rz = Math.sin(this.atime * 4.2) * 0.05 * e;
      } else if (mode === 1) {
        const phase = ((this.atime / 2.1 + b.o) % 1);
        const sip = ss(phase / 0.28) * (1 - ss((phase - 0.68) / 0.32));
        o.ln = (0.14 - 0.05 * sip) * e + br;
        o.a0 = -0.62 * e;
        o.a1 = (-0.58 * (1 - sip) - 2.45 * sip + Math.sin(this.atime * 8) * 0.06 * sip) * e;
      } else {
        o.ln = (0.1 + Math.sin(this.atime * 5.2) * 0.08) * e;
        o.a0 = (-0.42 + Math.sin(this.atime * 3.2) * 0.14) * e;
        o.a1 = (-1.15 + Math.sin(this.atime * 3.8) * 0.18) * e;
      }
      if (b.ls !== slot) {
        b.ls = slot;
        if (Math.random() < 0.55) {
          this.cb.pop(p.x, p.z, mode === 1 ? '🍵' : peerAlive ? (mode === 0 ? '💬' : '😄') : pick(['🍵', '💬', '😊']));
        }
      }
    } else if (k === 'stretch') {
      const pr = t / b.d;
      const up = ss(pr / 0.2) * (1 - ss((pr - 0.45) / 0.12));
      const dn = ss((pr - 0.5) / 0.15) * (1 - ss((pr - 0.88) / 0.12));
      o.a0 = o.a1 = -3.0 * up - 0.15 * dn;
      o.ln = -0.28 * up + 1.0 * dn;
      o.rz = Math.sin(this.atime * 2.8) * 0.1 * up;
    } else if (k === 'look') {
      o.a1 = -2.2 * e;
      o.a0 = -0.12 * e;
      o.ln = 0.06 * e;
      turn(v.m, b.yaw + Math.sin(b.at * 1.4) * 1.2 * e, adt * 12);
    } else if (k === 'dance') {
      const sn = Math.sin(this.atime * 9) * e;
      o.hop = Math.abs(Math.sin(this.atime * 9)) * 0.13 * e;
      o.a0 = -1.5 * e - sn * 1.1;
      o.a1 = -1.5 * e + sn * 1.1;
      o.rz = sn * 0.16;
      o.sw = sn * 0.7;
      v.m.rotation.y += adt * 3.2 * e;
    } else if (k === 'drink') {
      turn(v.m, Math.atan2(this.FX - p.x, this.FZ - p.z), adt * 8);
      const q = ss((t - b.d * 0.45) / 0.28);
      o.ln = 0.85 * e * (1 - 0.7 * q);
      o.a0 = o.a1 = (-1.0 * (1 - q) - 2.2 * q) * e;
      o.a1 += Math.sin(this.atime * 6) * 0.12 * (1 - q) * e;
      o.by = -0.05 * e * (1 - q);
    } else if (k === 'chat') {
      const u = b.p as VillagerEntity;
      if (!u || !u.br || u.br.p !== v) {
        this.cb.pop(p.x, p.z, '👋');
        this.brEnd(v);
        return o;
      }
      const pp = u.m.position;
      turn(v.m, Math.atan2(pp.x - p.x, pp.z - p.z), adt * 8);
      const talk = ((Math.floor(this.atime / 1.6) + b.o) & 1) === 0;
      if (talk) {
        o.a0 = -0.5 + Math.sin(this.atime * 8) * 0.3;
        o.a1 = -1.0 + Math.cos(this.atime * 7) * 0.45;
        o.ln = 0.07 + Math.sin(this.atime * 9) * 0.03;
        if (!b.lt) {
          b.lt = 1;
          if (Math.random() < 0.6) this.cb.pop(p.x, p.z, '💬');
        }
      } else {
        b.lt = 0;
        o.ln = 0.04 + Math.sin(this.atime * 4.5) * 0.05;
        o.a0 = -0.15;
        o.a1 = -1.5 + Math.sin(this.atime * 1.8) * 0.08;
      }
      if (t > b.d - 1) o.hop = Math.abs(Math.sin(this.atime * 12)) * 0.07;
    }
    return o;
  }

  private gather(v: VillagerEntity, p: THREE.Vector3): void {
    if (!v.wk) {
      v.task = null;
      return;
    }
    v.st = 0;
    if (v.carry) {
      const d = this.depot(p, v);
      if (d) {
        const reuseQ =
          v.task?.drop && v.task.q && Math.hypot(v.task.q.x - d.x, v.task.q.z - d.z) < 1.35
            ? v.task.q
            : null;
        const q = reuseQ || this.sideSpot(d.x, d.z, p, 0.58, v);
        v.task = { drop: 1, q };
        v.tx = q.x;
        v.tz = q.z;
      } else {
        const prev =
          v.task &&
          v.task.drop &&
          v.task.px != null &&
          v.task.pz != null &&
          this.isCleanPileSpot(v.task.px, v.task.pz, v.carry.t)
            ? { x: v.task.px, z: v.task.pz }
            : null;
        const ps = prev || this.campPileSpot(v.carry.t, p);
        if (!v.task || !v.task.drop || v.task.px !== ps.x || v.task.pz !== ps.z || !v.task.q) {
          const q = this.sideSpot(ps.x, ps.z, p, 0.54, v);
          v.task = { drop: 1, px: ps.x, pz: ps.z, q };
        }
        v.tx = v.task.q.x;
        v.tz = v.task.q.z;
      }
      return;
    }
    if (v.tired || v.manualRest) {
      v.task = null;
      return;
    }
    if (!v.task || v.task.drop || v.task.n.hp <= 0 || (v.task.n.b && v.task.n.b.dead)) {
      const have = [this.wood, this.stone, this.food, this.dirt, this.water];
      const busyOnNode = (n: ResourceNode) =>
        this.vs.reduce((cnt, u) => {
          if (u === v || u.hold || !u.wk || !u.task || u.task.drop) return cnt;
          return u.task.n === n ? cnt + 1 : cnt;
        }, 0);
      const craftForNode = (nType: number): WorkerCraftKey =>
        nType === 2 ? 'farm' : nType === 0 ? 'wood' : 'mine';
      const affinityBias = (nType: number): number => {
        const spec = v.wStats?.specialty || 'novice';
        const nodeCraft = craftForNode(nType);
        // Very light preference toward practiced specialty so masters lean to their craft without blocking any resource
        return spec === nodeCraft ? -2.5 : 0;
      };
      const list = this.nodes
        .concat(this.bl.filter((b) => b.node).map((b) => b.node!))
        .filter((n) => n.hp > 0 && (n.t === 2 || have[n.t] < this.capR))
        .sort((a, b) => {
          const ba = busyOnNode(a);
          const bb = busyOnNode(b);
          const scoreA = have[a.t] + ba * 5 + affinityBias(a.t);
          const scoreB = have[b.t] + bb * 5 + affinityBias(b.t);
          if (scoreA !== scoreB) return scoreA - scoreB;
          return Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z);
        });
      v.task = list.length ? { n: list[0] } : null;
      if (!v.task) v.rest = 0;
      else {
        v.look = rnd(2, 4.5);
        v.lk = null;
      }
      v.w = v.n = 0;
    }
    if (v.task) {
      const off = v.task.n.b ? 0.62 : v.task.n.t === 0 ? 0.34 : 0.46;
      const q = v.task.q || (v.task.q = this.sideSpot(v.task.n.x, v.task.n.z, p, off, v));
      v.tx = q.x;
      v.tz = q.z;
    }
  }

  public freeDir(p: THREE.Vector3, gx: number, gz: number): number | null {
    const O = this.OBC.length ? this.OBC : (this.OBC = this.obsList());
    const base = Math.atan2(gx - p.x, gz - p.z);
    let best: number | null = null;
    let bs = 1e9;
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8;
      const x = p.x + Math.sin(a) * 0.72;
      const z = p.z + Math.cos(a) * 0.72;
      if (!this.onLand(x, z) || this.onRiver(x, z, 0.14)) continue;
      let ok = true;
      for (const o of O) {
        if (Math.abs(x - o[0]) < o[2] + 0.18 && Math.abs(z - o[1]) < o[3] + 0.18) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      let df = Math.abs(a - base) % (Math.PI * 2);
      df = Math.min(df, Math.PI * 2 - df);
      if (df < 0.25) continue;
      if (df < bs) {
        bs = df;
        best = a;
      }
    }
    return best;
  }

  public vaultHeightAt(x: number, z: number, tx?: number, tz?: number): number {
    let maxH = 0.85;
    const pts: [number, number][] = [[x, z]];
    if (tx !== undefined && tz !== undefined) {
      const dx = tx - x;
      const dz = tz - z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.2) {
        const s1 = Math.min(dist, 0.85);
        pts.push([x + (dx / dist) * s1, z + (dz / dist) * s1]);
        if (dist > 1.0) {
          const s2 = Math.min(dist, 1.7);
          pts.push([x + (dx / dist) * s2, z + (dz / dist) * s2]);
        }
      }
    }
    for (const [px, pz] of pts) {
      for (const b of this.bl) {
        if (b.dead || b.t === 26) continue;
        if (Math.hypot(b.x - px, b.z - pz) < 1.35) {
          maxH = Math.max(maxH, this.bHeight(b));
        }
      }
      if (Math.hypot(this.BX - px, this.BZ - pz) < 1.45) maxH = Math.max(maxH, 2.0);
      if (this.TV && typeof this.TV === 'object' && Math.hypot(this.TV.x - px, this.TV.z - pz) < 1.35) {
        maxH = Math.max(maxH, 1.1);
      }
      for (const n of this.nodes) {
        if (n.m.visible && Math.hypot(n.x - px, n.z - pz) < 1.1) {
          maxH = Math.max(maxH, n.t === 0 && n.hp > 0 ? 1.25 : 0.45);
        }
      }
    }
    return Math.min(3.8, maxH + 0.5);
  }

  public stuck(p: any, mv: boolean, sp: number, dt: number, tx?: number, tz?: number, windScale = 0.62): void {
    if ((p.ghost || 0) > 0) {
      p.ghost = Math.max(0, p.ghost - dt);
      // Extend vault glide smoothly if still directly above an obstacle or river so actor never snaps backward
      if (p.ghost <= 0.24 && this.isBlockedAt(p.x, p.z, 0.12) && (p.ghostExt || 0) < 2.4) {
        p.ghost = 0.24;
        p.ghostExt = (p.ghostExt || 0) + dt;
      }
      if (p.ghost <= 0) {
        p.ghostExt = 0;
        p.anc = { x: p.x, z: p.z };
        p.anT = 0;
        p.anDetour = 0;
        p.progT = 0;
        p.bestTargetD = null;
        p.lp = { x: p.x, z: p.z };
        p.st = 0;
        this.fx.jumpWind(p.x, this.jy(p), p.z, 0xeaf8ff, windScale * 0.9, 'land');
      }
      return;
    }

    if (mv) {
      p.idle = 0;
      if (!p.anc || Math.hypot(p.x - p.anc.x, p.z - p.anc.z) > 0.72) {
        p.anc = { x: p.x, z: p.z };
        p.anT = 0;
        p.anDetour = 0;
      } else {
        p.anT = (p.anT || 0) + dt;
      }

      if (tx !== undefined && tz !== undefined) {
        const curD = Math.hypot(tx - p.x, tz - p.z);
        if (p.bestTargetD == null || curD < p.bestTargetD - 0.3 || curD > p.bestTargetD + 2.5) {
          p.bestTargetD = curD;
          p.progT = 0;
        } else {
          p.progT = (p.progT || 0) + dt;
        }
      } else {
        p.progT = 0;
        p.bestTargetD = null;
      }

      const trappedT = Math.max(p.anT || 0, (p.progT || 0) * 0.85);
      if (trappedT > 0.85 && !p.anDetour) {
        p.anDetour = 1;
        p.stk = 1;
      } else if (trappedT > 1.7) {
        const vh = this.vaultHeightAt(p.x, p.z, tx, tz);
        const dur = Math.max(0.92, Math.min(1.5, 0.78 + vh * 0.2));
        p.ghostH = vh;
        p.ghostDur = dur;
        p.ghost = dur;
        p.ghostExt = 0;
        p.windT = 0.1;
        p.anc = null;
        p.anT = 0;
        p.progT = 0;
        p.bestTargetD = null;
        p.stk = 0;
        p.anDetour = 0;
        this.fx.jumpWind(p.x, this.jy(p), p.z, 0xeaf8ff, windScale, 'takeoff');
        return;
      }
    } else if ((p.idle = (p.idle || 0) + dt) > 1.2) {
      p.anc = null;
      p.anT = 0;
      p.anDetour = 0;
      p.progT = 0;
      p.bestTargetD = null;
    }
    if (!mv || !p.lp) {
      p.lp = { x: p.x, z: p.z };
      p.st = 0;
      return;
    }
    p.st += dt;
    if (p.st >= 0.5) {
      if (Math.hypot(p.x - p.lp.x, p.z - p.lp.z) < sp * 0.14) {
        p.stk = 1;
      }
      p.lp = { x: p.x, z: p.z };
      p.st = 0;
    }
  }

  public updWorld(dt: number): void {
    for (let i = this.rising.length - 1; i >= 0; i--) {
      const g = this.rising[i];
      g.position.y = Math.min(0, g.position.y + dt * (1 - g.position.y * 1.5));
      if (g.position.y >= 0) this.rising.splice(i, 1);
    }
    const zTarget = [1, 1.17, 1.36, 1.58, 1.8][this.stage];
    if (Math.abs(this.zoom - zTarget) > 0.003) {
      this.zoom += (zTarget - this.zoom) * Math.min(1, dt * 2);
      const cs = 1 + (this.zoom - 1) * 1.55;
      const hs = 1 + (this.zoom - 1) * 1.2;
      this.coneGroup.scale.set(cs, hs, cs);
      this.coneGroup.position.y = -0.45;
      this.spire.position.y = -(hs - 1) * 3.8;
      this.spire.scale.set(1 + (this.zoom - 1) * 0.9, 1, 1 + (this.zoom - 1) * 0.9);
    }

    // Gentle rotation of Spirit Crystal & ring
    this.crystalMesh.rotation.y += dt * 1.2;
    this.crystalMesh.position.y = 0.34 + Math.sin(this.time * 2.4) * 0.03;
    this.crystalRing.rotation.z -= dt * 0.8;

    for (const b of this.bl) {
      if (b.t === 0) {
        if (!b.node) {
          const m = mkMesh(gSph(0.13, 8, 6), 0xffd23a, 0, 1, 0, b.m, 0x886600);
          m.visible = false;
          b.node = { x: b.x, z: b.z, t: 2, hp: 0, re: 0, m, b, hit: 0 };
        }
        const bNode = b.node;
        b.ripe = (b.ripe || 0) + dt;
        const rT = Math.max(10, 22 - 3 * b.l);
        if (b.ripe > rT) {
          bNode.hp = 1;
          bNode.m.visible = true;
          bNode.m.scale.setScalar(1);
          bNode.m.position.y = 1 + Math.sin(this.time * 4) * 0.08;
        } else if (bNode.hp <= 0) {
          bNode.m.visible = b.ripe > 3;
          bNode.m.scale.setScalar(0.25 + 0.65 * Math.min(1, b.ripe / rT));
          bNode.m.position.y = 0.9;
        }
      }
    }
    for (const d of this.drops) {
      d.position.y -= dt * 2.2;
      if (d.position.y < -1.6) d.position.y = 0;
    }
    for (const n of this.nodes) {
      n.hit = Math.max(0, n.hit - dt);
      if (n.hp <= 0 && (n.re -= dt) <= 0) {
        n.hp = 3;
        n.m.visible = true;
        n.m.rotation.set(0, n.fa || 0, 0);
        this.fx.burst(n.x, 0.4, n.z, 0x9be06a, 6, 1, 0.07);
      }
      this.nodeVis(n);
    }
  }

  public stepVillagers(dt: number, adt: number): void {
    this.OBC = this.obsList();
    // Any available villager can build or co-assist active construction (up to 2 builders simultaneously)
    if (this.job) {
      const currentBuilders = this.vs.filter((u) => u.job === this.job);
      if (currentBuilders.length === 0) {
        let bv: VillagerEntity | null = null;
        let bd = 1e9;
        for (const u of this.vs) {
          if (u.wk && !u.job && !u.carry && !u.tired && !u.manualRest) {
            const buildAffinity = ((u.wStats?.buildSpd ?? 1) - 1) * 4 + (u.wStats?.specialty === 'build' ? 3 : 0);
            const d = Math.hypot(u.m.position.x - this.job.x, u.m.position.z - this.job.z) - buildAffinity;
            if (d < bd) {
              bd = d;
              bv = u;
            }
          }
        }
        if (bv) {
          if (bv.br) this.brEnd(bv);
          bv.task = null;
          bv.pk = null;
          bv.fe = null;
          bv.job = this.job;
          bv.w = this.job.savedW || 0;
          bv.n = 0;
          bv.look = 0;
          const q = this.sideSpot(this.job.x, this.job.z, bv.m.position, 0.64, bv);
          bv.tx = q.x;
          bv.tz = q.z;
          bv.jt = 0;
        }
      } else if (currentBuilders.length === 1) {
        const candidates = this.vs
          .filter((u) => u.wk && !u.job && !u.carry && !u.tired && !u.manualRest)
          .sort((a, b) => {
            const da =
              Math.hypot(a.m.position.x - this.job!.x, a.m.position.z - this.job!.z) -
              (a.wStats?.specialty === 'build' ? 3 : 0);
            const db =
              Math.hypot(b.m.position.x - this.job!.x, b.m.position.z - this.job!.z) -
              (b.wStats?.specialty === 'build' ? 3 : 0);
            return da - db;
          });
        const helper = candidates[0];
        if (helper) {
          if (helper.br) this.brEnd(helper);
          helper.task = null;
          helper.pk = null;
          helper.fe = null;
          helper.job = this.job;
          helper.w = this.job.savedW || 0;
          helper.n = 0;
          helper.look = 0;
          const q = this.sideSpot(this.job.x, this.job.z, helper.m.position, 0.72, helper);
          helper.tx = q.x;
          helper.tz = q.z;
          helper.jt = 0;
        }
      }
    }

    for (const v of this.vs) {
      const p: any = v.m.position;
      if (v.hold) continue;
      if (v.wk) this.ensureWorkerStats(v);
      if ((v.drop || 0) > 0) {
        v.drop = (v.drop || 0) - dt;
        p.y = (Math.max(0, v.drop) / 2.5) * 4;
        if (v.bal) v.bal.position.set(p.x, p.y + 1.4, p.z);
        if (v.drop <= 0) {
          this.fx.wave(p.x, p.z, 0xffffff, 0.9);
          this.fx.burst(p.x, 0.1, p.z, 0xcbb48a, 8, 1, 0.1);
        }
        continue;
      }
      if (v.bal) {
        v.bal.position.y += dt * 2.5;
        if (v.bal.position.y > 12) {
          this.scene.remove(v.bal);
          v.bal = null;
        }
      }
      if (v.job) v.pk = null;
      if (v.br && (v.job || v.carry)) this.brEnd(v);

      // Villager fatigue/stamina tick & automatic rest cycle (food boosts rest recovery +45%)
      if (v.wk) {
        const maxSt = v.maxStamina || 100;
        const end = v.wStats?.endurance ?? 1;
        let stam = v.stamina ?? maxSt;
        const isWorking = !!(v.job || v.carry || (v.task && !v.task.drop) || v.pk?.td || v.fe);
        if (v.br) {
          if (!v.br.fed && this.food >= 1 && stam < maxSt * 0.8) {
            this.food = Math.max(0, this.food - 1);
            v.br.fed = 1;
            this.cb.pop(p.x, p.z, '🍚');
          }
          const foodBoost = v.br.fed ? 1.45 : 1;
          const restRate =
            (v.br.k === 'teachat' ? 11.5 : v.br.k === 'eat' || v.br.k === 'drink' ? 9.5 : 7.2) * foodBoost;
          stam = Math.min(maxSt, stam + dt * restRate * (0.7 + 0.3 * end));
          if (v.tired && !v.manualRest && stam >= maxSt * 0.92) {
            v.tired = false;
            this.cb.pop(p.x, p.z, '💪 พร้อมลุย!');
            this.brEnd(v);
          }
        } else if (isWorking) {
          const workDrain = v.carry
            ? 2.8
            : v.job && !v._mv && (v.look || 0) <= 0
            ? 3.1
            : v.task && !v.task.drop && !v._mv && (v.look || 0) <= 0
            ? 3.4
            : v.pk?.td || v.fe
            ? 2.4
            : 1.2;
          stam = Math.max(0, stam - (dt * workDrain) / Math.max(0.75, end));
        } else {
          stam = Math.min(maxSt, stam + dt * 2.4 * (0.75 + 0.25 * end));
          if (v.tired && !v.manualRest && stam >= maxSt * 0.92) {
            v.tired = false;
            this.cb.pop(p.x, p.z, '💪 หายเหนื่อย');
          }
        }
        v.stamina = stam;

        if (stam <= 0 && !v.tired) {
          v.tired = true;
          this.cb.pop(p.x, p.z, '😮‍💨 เหนื่อยแล้ว');
        }
        if ((v.tired || v.manualRest) && !v.carry) {
          if (v.job) {
            const ht = v.job.ht || 6;
            const curW = v.job.savedW ?? v.w ?? 0;
            if (curW / ht < 0.85) {
              if (this.job && this.job === v.job) this.job.savedW = curW;
              if (v.sc) {
                this.scene.remove(v.sc);
                v.sc = null;
              }
              v.job = null;
              v.w = v.n = 0;
            }
          }
          if (!v.job) {
            v.task = null;
            v.pk = null;
            v.fe = null;
            v.w = v.n = 0;
            if (!v.br) {
              v.tea = this.tavern() ? 1 : v.tea;
              this.brStart(v, p);
            }
          }
        }
      }

      if (this.cb.onDiscipleStep) this.cb.onDiscipleStep(v, p, dt);
      const inRtNow = this.cb.inRoutine ? this.cb.inRoutine(v) : false;
      if (!v.br && !v.pk && !v.job && !v.carry && this.tools && !((v.drop || 0) > 0) && !inRtNow) {
        v.brT = (v.brT == null ? rnd(5, 16) : v.brT) - dt;
        if (v.brT <= 0) {
          v.brT = rnd(13, 30);
          this.brStart(v, p);
        }
      }
      if (!v.br && !v.pk && !v.job && !v.carry && !v.tired && !v.manualRest && this.tools && !((v.drop || 0) > 0) && !inRtNow) {
        v.pkT = (v.pkT == null ? rnd(8, 25) : v.pkT) - dt;
        if (v.pkT <= 0) {
          v.pkT = v.wk ? rnd(8, 18) : rnd(35, 80);
          const fp = v.wk ? this.bl.filter((b) => b.t === 35 && !b.dead) : null;
          if (fp && fp.length && Math.random() < (v.wStats?.specialty === 'farm' ? 0.75 : 0.45)) {
            const busyFarm = (b: BuildingEntry) =>
              this.vs.reduce((cnt, u) => {
                if (u === v || u.hold) return cnt;
                if (u.pk && Math.hypot(u.pk.x - b.x, u.pk.z - b.z) < 1.25) return cnt + 1;
                return cnt;
              }, 0);
            const b = fp.slice().sort((a, c) => busyFarm(a) - busyFarm(c) || Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(c.x - p.x, c.z - p.z))[0];
            const q = this.sideSpot(b.x, b.z, p, 0.62, v);
            v.pk = { x: q.x, z: q.z, a: Math.atan2(b.x - q.x, b.z - q.z), t: 0, to: 14, sl: 0, td: 1 };
            v.task = null;
            v.w = v.n = 0;
          } else {
            const es = this.edgeSpot();
            if (es) {
              v.pk = { x: es.x, z: es.z, a: es.a, t: 0, to: 14, sl: Math.random() < 0.3 ? 1 : 0 };
              v.task = null;
              v.w = v.n = 0;
            }
          }
        }
      }

      if (v.zt && !v.job) {
        v.tx = v.zt.x;
        v.tz = v.zt.z;
        v.st = 0;
      } else if (v.br && !v.job) {
        v.tx = v.br.x;
        v.tz = v.br.z;
        if (!(v.br.t > 0) && (v.br.to -= dt) <= 0) this.brEnd(v);
      } else if (v.pk && !v.job) {
        v.tx = v.pk.x;
        v.tz = v.pk.z;
        if ((v.pk.to -= dt) <= 0) v.pk = null;
      } else if ((v.look || 0) > 0 && !v.carry && (v.job || v.task)) {
        v.look = (v.look || 0) - dt;
        v.st = 0;
        const bx = v.job ? v.job.x : v.task.n.x;
        const bz = v.job ? v.job.z : v.task.n.z;
        if (!v.lk) {
          v.lk = this.nearSpot(bx, bz);
          v.lw = rnd(0.7, 1.6);
          if (Math.random() < 0.35) this.cb.pop(p.x, p.z, pick(['🤔', '👀', '🧐']));
        }
        if (Math.hypot(v.lk.x - p.x, v.lk.z - p.z) < 0.4 && (v.lw = (v.lw || 0) - dt) <= 0) v.lk = null;
        v.tx = v.lk ? v.lk.x : p.x;
        v.tz = v.lk ? v.lk.z : p.z;
        if ((v.look || 0) <= 0) {
          v.lk = null;
          if (v.job) {
            const q = this.sideSpot(v.job.x, v.job.z, p, 0.64, v);
            v.tx = q.x;
            v.tz = q.z;
            v.jt = 0;
          } else if (v.task && !v.task.drop) {
            v.task.q = null;
          }
        }
      } else if (!v.job) {
        this.gather(v, p);
      } else if ((v.jt = (v.jt || 0) + dt) > 16) {
        p.set(v.tx, 0, v.tz);
        this.sepPoint(p, 0.14, false);
        v.jt = 0;
      }

      if (v.wk) {
        if (!v.rp) {
          v.rp = 1;
          const spId = v.wStats?.specialty || 'novice';
          this.cb.pop(p.x, p.z, WORKER_SPECIALTIES[spId].icon || '🎒');
        }
        if (v._c && !v.carry) {
          v.rn = (v.rn || 0) + 1;
          this.cb.pop(p.x, p.z, '+🪙');
          if (v.rn >= (v.rq || (v.rq = 3 + ((Math.random() * 2) | 0)))) {
            v.rn = 0;
            v.rq = 0;
            v.brT = 0;
            v.tea = 1;
          }
        }
        v._c = !!v.carry;
        v.hb = (v.hb || 0) - dt;
        v.hc = (v.hc || 0) - dt;
        if ((v.hc || 0) <= 0) {
          v.hc = 0.6;
          if ((v.hb || 0) <= 0) {
            for (const o of this.vs) {
              const q = o.sx;
              if (q && q.rt && q.rt.ph === 1 && q.st !== 'raid' && Math.hypot(o.m.position.x - p.x, o.m.position.z - p.z) < 2.2) {
                v.hb = 10;
                v.hc = 14;
                this.cb.pop(p.x, p.z, pick(['😊', '💪']));
                break;
              }
            }
          }
        }
      }

      const dx = v.tx - p.x;
      const dz = v.tz - p.z;
      const d = Math.hypot(dx, dz);
      const isIdlingOnly = !v.job && !v.task && !v.br && !v.pk && !v.zt && !v.tr;
      if (isIdlingOnly) {
        v.st = (v.st || 0) + dt;
        if (v.st > 5) {
          v.st = 0;
          const s0 = this.spot();
          v.tx = s0.x;
          v.tz = s0.z;
        }
      } else {
        v.st = 0;
      }

      const u = v.m.userData;
      v.sh = Math.max(0, (v.sh || 0) - dt);
      const arR =
        (v.look || 0) > 0
          ? 0.24
          : v.job
          ? 0.16
          : v.task
          ? v.task.drop
            ? this.depot()
              ? 0.36
              : 0.24
            : 0.14
          : v.zt
          ? 0.16
          : v.br || v.pk
          ? 0.16
          : 0.22;
      const stopR = arR + 0.06;
      const stayStillInAction =
        !!(v.br && v.br.t > 0 && !v.job) ||
        !!(v.tr && v.tr.t > 0 && !v.job) ||
        !!(v.pk && v.pk.t > 0 && !v.job);
      if (stayStillInAction) {
        v._arrived = true;
      } else if (d <= stopR) {
        v._arrived = true;
      } else if (d > stopR + 0.24) {
        v._arrived = false;
      }
      const airborneBlocked = (p.ghost || 0) > 0 && this.isBlockedAt(p.x, p.z, 0.12);
      const mvI = (!stayStillInAction && !v._arrived && d > arR) || airborneBlocked;
      v._mv = mvI;
      const atWorkSpot = !mvI && !v.carry && !v.br && (v.look || 0) <= 0;
      const toolForNode = (t: number) => ['x', 'p', 'k', 's', 'u'][t] || '';
      const vTool = !atWorkSpot
        ? ''
        : v.job && d <= stopR + 0.24
        ? 'h'
        : v.task && !v.task.drop && d <= stopR + 0.24
        ? toolForNode(v.task.n.t)
        : v.pk?.td && d < 0.55
        ? 'w'
        : v.fe?.ph === 2
        ? 'w'
        : '';
      v._workTool = vTool;
      if (vTool === 'h' || vTool === 'x' || vTool === 'p' || vTool === 'k' || vTool === 'w' || vTool === 's' || vTool === 'u') {
        v._lastGatherTool = vTool;
      }
      const specMeta = WORKER_SPECIALTIES[v.wStats?.specialty || 'novice'];
      const backTool = vTool
        ? ''
        : v.job
        ? 'h'
        : v.task
        ? v.task.drop
          ? v.carry
            ? toolForNode(v.carry.t)
            : ''
          : toolForNode(v.task.n.t)
        : v.pk?.td || v.fe
        ? 'w'
        : v.wk
        ? (v.wStats?.specialty && v.wStats.specialty !== 'novice' ? specMeta.idleTool : v._lastGatherTool || 'x')
        : '';
      if (u.tools) {
        for (const tk in u.tools) {
          u.tools[tk].visible = tk === vTool;
        }
      } else if (u.hm) {
        u.hm.visible = !!vTool;
      }
      if (u.backTools) {
        for (const tk in u.backTools) {
          u.backTools[tk].visible = tk === backTool;
        }
      }
      if (u.backStrap) {
        u.backStrap.visible = !!backTool;
      }
      this.stuck(p, mvI, 1.3, dt, v.tx, v.tz);
      if (p.stk) {
        p.stk = 0;
        if (!this.isWalkable(v.tx, v.tz, 0.1)) {
          const safe = this.nearestWalkable(v.tx, v.tz, 0.12);
          if (safe) {
            v.tx = safe.x;
            v.tz = safe.z;
          }
        }
        v.fa = this.freeDir(p, v.tx, v.tz);
        v.sh = v.fa != null ? 0.95 : 0;
        if (v.job) {
          const q = this.sideSpot(v.job.x, v.job.z, p, 0.66, v);
          v.tx = q.x;
          v.tz = q.z;
        } else if (!v.zt && !v.tr) {
          if (v.task && !v.task.drop) v.task.q = null;
          else if (!v.task && !v.br) {
            const s0 = this.spot();
            v.tx = s0.x;
            v.tz = s0.z;
          }
        }
      }

      let sw = 0,
        a0 = 0,
        a1 = 0,
        ln = 0,
        by = 0,
        rz = 0,
        hop = 0,
        sitL = 0,
        wb = 0;
      if (!mvI || (d <= 1e-4 && !airborneBlocked)) {
        const decay = Math.exp(-16 * adt);
        v.vx = (v.vx || 0) * decay;
        v.vz = (v.vz || 0) * decay;
        v.wb = (v.wb || 0) * Math.exp(-14 * adt);
      }
      if (mvI && (d > 1e-4 || airborneBlocked)) {
        let curDx = dx;
        let curDz = dz;
        let curD = d;
        if (airborneBlocked && curD <= 0.25) {
          const safe = this.nearestWalkable(v.tx, v.tz, 0.14);
          if (safe) {
            v.tx = safe.x;
            v.tz = safe.z;
            curDx = v.tx - p.x;
            curDz = v.tz - p.z;
            curD = Math.hypot(curDx, curDz);
          }
        }
        const wkMv = v.wk ? (v.wStats?.moveSpd ?? 1) * this.getWorkerSpeedFactor(v) : 1;
        const baseSpd = (v.carry ? 1.15 : 1.3) * wkMv * (v.sx && v.sx.p === 1 ? 1.4 : 1) * ((v.hb || 0) > 0 ? 1.35 : 1);
        const isVaulting = (p.ghost || 0) > 0;
        const vs_ = isVaulting ? Math.max(baseSpd, 1.85) : baseSpd;
        v.vs_ = vs_;
        const useDetour = !isVaulting && (v.sh || 0) > 0 && v.fa != null && curD > 0.55;
        const dirX = useDetour ? Math.sin(v.fa!) : curD > 1e-4 ? curDx / curD : Math.sin(v.m.rotation.y);
        const dirZ = useDetour ? Math.cos(v.fa!) : curD > 1e-4 ? curDz / curD : Math.cos(v.m.rotation.y);
        let ux = dirX;
        let uz = dirZ;
        if (!isVaulting) {
          const steered = this.steer(p, dirX, dirZ, 0.12, curD, true, v.tx, v.tz, dt, v);
          ux = steered[0];
          uz = steered[1];
        } else {
          // Smooth flight straight toward destination while vaulting
          ux = dirX;
          uz = dirZ;
        }
        const kv = 1 - Math.exp(-(isVaulting ? 22 : 15) * adt);
        v.vx = (v.vx ?? ux * vs_) + (ux * vs_ - (v.vx ?? ux * vs_)) * kv;
        v.vz = (v.vz ?? uz * vs_) + (uz * vs_ - (v.vz ?? uz * vs_)) * kv;
        const stepX = v.vx * dt;
        const stepZ = v.vz * dt;
        const stepLen = Math.hypot(stepX, stepZ);
        if (stepLen > curD && curD > 1e-4 && !airborneBlocked) {
          p.x = v.tx;
          p.z = v.tz;
        } else {
          p.x += stepX;
          p.z += stepZ;
        }
        const moveSpd = Math.hypot(v.vx, v.vz);
        if (moveSpd > 0.12) {
          turn(v.m, Math.atan2(v.vx, v.vz), adt * 9);
        }
        v.wb = (v.wb || 0) + (Math.min(1, moveSpd / Math.max(0.4, vs_ * 0.72)) - (v.wb || 0)) * (1 - Math.exp(-14 * adt));
        v.wph = (v.wph == null ? v.ph : v.wph) + adt * (5.2 * Math.max(0.45, moveSpd)) * (0.4 + 0.6 * (v.wb || 0));
        const ws = Math.sin(v.wph);
        sw = ws * 0.68 * (v.wb || 0);
        a0 = -sw;
        a1 = sw;
        ln = 0.09 * (v.wb || 0);
        wb = ws * ws * 0.048 * (v.wb || 0);
        if (v.carry || v.zc) {
          a0 = -1.0;
          a1 = -1.0;
          ln = 0.2;
          sw *= 0.85;
        }
      } else if (v.zp && !v.job) {
        a0 = v.zp.a0;
        a1 = v.zp.a1;
        ln = v.zp.ln;
      } else if (v.br && !v.job) {
        const o = this.brPose(v, p, dt);
        a0 = o.a0;
        a1 = o.a1;
        ln = o.ln;
        by = o.by;
        rz = o.rz;
        hop = o.hop;
        sitL = o.sitL;
        sw = o.sw || 0;
      } else if (v.pk && v.pk.td && !v.job && d < 0.5) {
        const k = v.pk;
        if (k.t === 0) {
          k.t = 0.001;
          this.cb.pop(p.x, p.z, '🌿');
        }
        k.t += dt;
        turn(v.m, k.a, adt * 8);
        const hw = Math.sin(this.atime * 6.5);
        a0 = -0.5;
        a1 = -1.6 + hw * 0.9;
        ln = 0.45 + hw * 0.12;
        if (k.t > 5) {
          v.pk = null;
          v.w = v.n = 0;
          v.rest = 0;
          if (v.wStats) {
            v.wStats.gathered += 1;
            this.grantWorkerTraining(v, 'farm', 10);
          }
        }
      } else if (v.pk && !v.job && d < 0.5) {
        const k = v.pk;
        if (k.t === 0) {
          k.t = 0.001;
          this.cb.pop(p.x, p.z, '😮');
        }
        k.t += dt;
        turn(v.m, k.a, adt * 8);
        const lean = Math.min(1, k.t / 0.25) * (k.t > 3.2 ? Math.max(0, 1 - (k.t - 3.2) / 0.2) : 1);
        ln = 0.78 * lean + Math.sin(this.atime * 2.5) * 0.04 * lean;
        a0 = a1 = -0.78 * lean - 0.1 + Math.sin(this.atime * 3) * 0.05;
        if (k.sl && k.t > 1.6 && k.t < 2.7) {
          if (k.sl === 1) {
            k.sl = 2;
            this.cb.pop(p.x, p.z, '😱');
            this.fx.burst(p.x + Math.sin(k.a) * 0.4, 0, p.z + Math.cos(k.a) * 0.4, 0x8a6a4a, 6, 0.7, 0.08);
          }
          const w = Math.sin(this.atime * 26);
          a0 = w * 1.9;
          a1 = -w * 1.9;
          ln = 0.78 + Math.sin(this.atime * 15) * 0.3;
        }
        if (k.t > 3.6) {
          v.pk = null;
          v.w = v.n = 0;
          v.rest = 0;
        }
      } else if ((v.look || 0) > 0 && !v.carry && (v.job || v.task)) {
        rz = Math.sin(this.atime * 2.2 + v.ph) * 0.12;
        a0 = a1 = -0.25;
        ln = -0.05;
        turn(v.m, v.m.rotation.y + Math.sin(this.atime * 1.6 + v.ph) * 0.9, adt * 2.5);
      } else if ((v.job || v.task) && d > (v.task && v.task.drop ? (this.depot() ? 0.62 : 0.48) : stopR + 0.26)) {
        // approaching
      } else if (v.job) {
        const j = v.job;
        const HT = j.ht || 6;
        const jobBuilders = this.vs.filter((u) => u.job === j);
        const activeBuilders = jobBuilders.filter((u) => !u._mv && (u.look || 0) <= 0);
        const isLeadBuilder = (activeBuilders[0] || jobBuilders[0]) === v;
        turn(v.m, Math.atan2(j.x - p.x, j.z - p.z), adt * 12);
        if (!v.sc) v.sc = this.fx.scaffold(j.x, j.z);
        if (!v.w) v.swp = 0;
        v.swp = (v.swp || 0) + adt;
        const assistFactor = isLeadBuilder ? 1 : 0.6;
        const buildProf = this.getWorkerCraftProficiency(v, 'build');
        const workAdd =
          dt *
          (1 + (this.cb.getRestFlag() ? 0.5 : 0) + this.cb.getBuildSpeedBonus()) *
          (v.wStats?.buildSpd ?? 1) *
          (1 + buildProf.spdBonus) *
          this.getWorkerSpeedFactor(v) *
          assistFactor;
        j.savedW = (j.savedW ?? v.w ?? 0) + workAdd;
        v.w = j.savedW;
        const k = (v.swp * 1.8) % 1;
        const ss_ = (x: number) => {
          x = Math.max(0, Math.min(1, x));
          return x * x * (3 - 2 * x);
        };
        const u_ = ss_(k / 0.65);
        const s_ = ss_((k - 0.65) / 0.18);
        const r_ = ss_((k - 0.83) / 0.17);
        a1 = lerp(lerp(-0.55, -2.55, u_), -0.55, s_);
        a0 = -0.8;
        ln = lerp(lerp(0.05, 0.02, u_), lerp(0.35, 0.05, r_), s_);
        const n = Math.floor(v.swp * 1.8 + 0.18);
        if (n > v.n) {
          v.n = n;
          if (v.wk && n % 4 === 0) {
            this.grantWorkerTraining(v, 'build', 4, true);
          }
          const hx = lerp(p.x, j.x, 0.5);
          const hz = lerp(p.z, j.z, 0.5);
          this.fx.burst(hx, 0.35, hz, 0xffd23a, 5, 1.3, 0.05);
          this.fx.burst(hx, 0.1, hz, 0xcbb48a, 2, 0.6, 0.1);
        }
        const q = v.sc.userData.p as THREE.Mesh;
        const h = Math.min(1, v.w / HT);
        q.scale.y = Math.max(0.01, h * 0.7);
        q.position.y = h * 0.35;
        if (j.savedW > HT) {
          for (const bWorker of jobBuilders) {
            if (bWorker.sc) {
              this.scene.remove(bWorker.sc);
              bWorker.sc = null;
            }
            bWorker.job = null;
            bWorker.w = 0;
            bWorker.n = 0;
            bWorker.rest = 1;
            if (bWorker.wStats) {
              bWorker.wStats.built += 1;
              this.grantWorkerTraining(bWorker, 'build', 20);
            }
          }
          j.fn();
          this.fx.wave(j.x, j.z, 0xffe08a, 1.1);
          this.fx.burst(j.x, 0.8, j.z, 0xffe08a, 14, 1.6, 0.08);
          this.job = null;
          this.pt = Math.min(this.pt, 1.0);
          this.cb.onBuildComplete?.(j.t);
        }
      } else if (v.task) {
        if (v.task.drop) {
          const c = v.carry;
          const dropPx = v.task.px;
          const dropPz = v.task.pz;
          const qty = c.t === 2 ? c.q : c.y;
          if (c.t === 2) this.food += c.q;
          else if (c.t === 1) this.stone += c.y;
          else if (c.t === 3) this.dirt += c.y;
          else if (c.t === 4) this.water += c.y;
          else this.wood += c.y;
          if (v.wStats) {
            v.wStats.trips += 1;
            v.wStats.gathered += qty || 0;
            const craft: WorkerCraftKey = c.t === 2 ? 'farm' : c.t === 0 ? 'wood' : 'mine';
            this.grantWorkerTraining(v, craft, 12);
          }
          u.b.remove(c.m);
          v.carry = v.task = null;
          v.rest = 0;
          const d0 = this.depot();
          if (d0) this.fx.burst(d0.x, 0.4, d0.z, 0xffe08a, 5, 1, 0.06);
          else {
            const ps =
              dropPx != null && dropPz != null && this.isCleanPileSpot(dropPx, dropPz, c.t)
                ? { x: dropPx, z: dropPz }
                : this.campPileSpot(c.t, p);
            this.groundPile(c.t, ps.x, ps.z);
            this.fx.burst(ps.x, 0.25, ps.z, 0xffe08a, 4, 0.9, 0.05);
          }
        } else {
          const n = v.task.n as ResourceNode;
          turn(v.m, Math.atan2(n.x - p.x, n.z - p.z), adt * 12);
          if (!v.w) v.swp = 0;
          v.swp = (v.swp || 0) + adt;
          const nodeCraft: WorkerCraftKey = n.t === 2 ? 'farm' : n.t === 0 ? 'wood' : 'mine';
          const gatherProf = this.getWorkerCraftProficiency(v, nodeCraft);
          v.w += dt * (v.wStats?.gatherSpd ?? 1) * (1 + gatherProf.spdBonus) * this.getWorkerSpeedFactor(v);
          const k = (v.swp * 1.8) % 1;
          const ss_ = (x: number) => {
            x = Math.max(0, Math.min(1, x));
            return x * x * (3 - 2 * x);
          };
          const u_ = ss_(k / 0.65);
          const s_ = ss_((k - 0.65) / 0.18);
          const r_ = ss_((k - 0.83) / 0.17);
          const ty = n.t;
          if (ty === 2) {
            a0 = -0.95 + Math.sin(this.atime * 7.5) * 0.14;
            a1 = -1.55 + Math.cos(this.atime * 7.5) * 0.45;
            ln = 0.56 + Math.sin(Math.min(1, (v.swp % 2) / 2) * Math.PI) * 0.28;
            by = -0.03;
          } else if (ty === 0) {
            a1 = lerp(lerp(-0.5, -2.35, u_), -0.5, s_);
            a0 = lerp(lerp(-0.9, -1.3, u_), -0.9, s_);
            ln = lerp(lerp(0.02, -0.06, u_), lerp(0.3, 0.02, r_), s_);
            rz = lerp(lerp(0, -0.14, u_), lerp(0.18, 0, r_), s_);
          } else if (ty === 3) {
            // Shoveling dirt: push down into earth mound then scoop upward
            a1 = lerp(lerp(-0.6, -1.85, u_), -0.25, s_);
            a0 = lerp(lerp(-0.4, -1.1, u_), -0.35, s_);
            ln = lerp(lerp(0.15, 0.58, u_), lerp(0.08, 0.15, r_), s_);
            by = lerp(0, lerp(-0.06, 0, r_), s_);
          } else if (ty === 4) {
            // Scooping water from spirit well
            const scoop = Math.sin(this.atime * 5.2);
            a1 = -1.1 + scoop * 0.62;
            a0 = -0.75 + Math.cos(this.atime * 5.2) * 0.25;
            ln = 0.36 + scoop * 0.14;
            by = -0.04;
          } else {
            a1 = lerp(lerp(lerp(-0.4, -2.9, u_), 0.05, s_), -0.4, r_);
            a0 = a1 * 0.85 - 0.05;
            ln = lerp(lerp(0, -0.14, u_), lerp(0.52, 0, r_), s_);
            by = lerp(0, lerp(-0.05, 0, r_), s_);
            hop = u_ * (1 - s_) * 0.045;
          }
          const c = Math.floor(v.swp * 1.8 + 0.18);
          if (c > v.n) {
            v.n = c;
            n.hit = 0.2;
            const bx = n.t === 0 ? lerp(n.x, p.x, 0.28) : n.x + 0.2;
            const bz = n.t === 0 ? lerp(n.z, p.z, 0.28) : n.z;
            const burstCol = [0xc98a4a, 0xc0c4c8, 0xf2c94c, 0x9c6b3f, 0x4ad2ff][n.t] ?? 0xc0c4c8;
            this.fx.burst(bx, 0.35, bz, burstCol, 5, 1.2, 0.07);
          }
          if (v.w > (n.t === 2 || this.tools ? 2 : 3.5)) {
            if (n.t === 2 && n.b) {
              n.hp = 0;
              n.m.visible = false;
              n.b.ripe = 0;
              v.carry = {
                t: 2,
                q: Math.round(4 * n.b.l * (1 + 0.2 * this.BAK)) + (v.wStats?.yieldBonus ?? 0),
                m: mkMesh(gSph(0.15, 8, 6), 0xf2c94c, 0, 0.36, 0.19, u.b),
              };
            } else {
              if (--n.hp <= 0) {
                n.re = n.rt = n.t === 0 ? 40 : n.t === 4 ? 45 : 60;
                const endCol =
                  n.t === 0 ? 0x3fae4a : n.t === 3 ? 0x8a5c34 : n.t === 4 ? 0x4ad2ff : 0x9aa0a6;
                this.fx.burst(n.x, 0.4, n.z, endCol, 16, 1.8, 0.13);
              }
              const carryMesh = new THREE.Group();
              carryMesh.position.set(0, 0.36, 0.19);
              if (n.t === 1) {
                const rock = mkMesh(gDodeca(0.14, 0), 0x848b92, 0, 0, 0, carryMesh, 0, { roughness: 0.86, flatShading: true });
                rock.scale.set(1.1, 0.85, 0.95);
                mkMesh(gDodeca(0.055, 0), 0x7aeaff, 0.05, 0.07, 0.04, carryMesh, 0x1a82a6);
              } else if (n.t === 3) {
                const sack = mkMesh(gCyl(0.11, 0.14, 0.22, 6), 0xb89660, 0, 0, 0, carryMesh, 0, { roughness: 0.9 });
                sack.rotation.z = 0.08;
                mkMesh(gDodeca(0.09, 0), 0x8a5c34, 0, 0.1, 0, carryMesh, 0, { roughness: 0.92, flatShading: true });
              } else if (n.t === 4) {
                mkMesh(gCyl(0.13, 0.1, 0.21, 7), 0x9c6b38, 0, 0, 0, carryMesh, 0, { roughness: 0.82 });
                mkMesh(gCyl(0.134, 0.134, 0.024, 7), 0x4b535c, 0, 0.04, 0, carryMesh, 0, { roughness: 0.5 });
                mkMesh(gCyl(0.112, 0.112, 0.02, 7), 0x48d2ff, 0, 0.095, 0, carryMesh, 0x1896c8, { roughness: 0.14 });
              } else {
                const bark = mkMesh(gCyl(0.078, 0.082, 0.42, 6), 0x7a4c28, 0, 0, 0, carryMesh, 0, { roughness: 0.84 });
                bark.rotation.z = Math.PI / 2;
                const cut = mkMesh(gCyl(0.06, 0.06, 0.428, 6), 0xe6c38c, 0, 0, 0, carryMesh, 0, { roughness: 0.78 });
                cut.rotation.z = Math.PI / 2;
              }
              u.b.add(carryMesh);
              v.carry = {
                t: n.t,
                y: (this.tools ? 3 : 1) + Math.min(3, Math.ceil(this.SW / 2)) + (v.wStats?.yieldBonus ?? 0),
                m: carryMesh,
              };
            }
            v.task = null;
            v.w = v.n = 0;
          }
        }
      } else {
        const s0 = this.spot();
        v.tx = s0.x;
        v.tz = s0.z;
      }

      const sk =
        (mvI ? '1' : '0') +
        (v.br ? v.br.k : '') +
        (v.job ? 'j' : '') +
        (v.task ? (v.task.drop ? 'd' : 'g' + v.task.n.t) : '') +
        (v.carry ? 'c' : '') +
        (v.pk ? 'p' : '');
      if (sk !== v.sk) {
        v.sk = sk;
        v.bl = 0.3;
      }
      v.bl = Math.max(0, (v.bl || 0) - adt);
      const P_ =
        v.ps || (v.ps = { a0: 0, a1: 0, ln: 0, by: 0, rz: 0, hop: 0, sitL: 0, wb: 0, sw: 0 });
      const kk = 1 - Math.exp(-((v.bl || 0) > 0 ? 11 : 18) * adt);
      P_.sw = (P_.sw || 0) + (sw - (P_.sw || 0)) * kk;
      sw = P_.sw;
      P_.a0 += (a0 - P_.a0) * kk;
      P_.a1 += (a1 - P_.a1) * kk;
      P_.ln += (ln - P_.ln) * kk;
      P_.by += (by - P_.by) * kk;
      P_.rz += (rz - P_.rz) * kk;
      P_.hop += (hop - P_.hop) * kk;
      P_.sitL += (sitL - P_.sitL) * kk;
      P_.wb += (wb - P_.wb) * kk;
      a0 = P_.a0;
      a1 = P_.a1;
      ln = P_.ln;
      by = P_.by;
      rz = P_.rz;
      hop = P_.hop;
      sitL = P_.sitL;
      wb = P_.wb;

      const lg = Math.min(1, Math.abs(sitL) / 1.45);
      u.leg[0].rotation.x = sitL + sw * (1 - lg);
      u.leg[1].rotation.x = sitL - sw * (1 - lg);
      u.arm[0].rotation.x = a0;
      u.arm[1].rotation.x = a1;
      u.b.rotation.x = ln;
      u.b.rotation.z =
        rz + (v.pk && v.pk.sl === 2 && v.pk.t > 1.6 && v.pk.t < 2.7 ? Math.sin(this.atime * 30) * 0.2 : 0);
      u.b.position.y = by;
      const gDur = p.ghostDur || 0.9;
      const gH = p.ghostH || 1.2;
      if ((p.ghost || 0) > 0) {
        const uProg = 1 - Math.max(0, Math.min(1, p.ghost / gDur));
        const gf = Math.sin(uProg * Math.PI);
        const arc = uProg < 0.08 ? 0 : Math.sin(((uProg - 0.08) / 0.92) * Math.PI);
        const dip =
          uProg < 0.08
            ? Math.sin((uProg / 0.08) * Math.PI) * -0.045
            : uProg > 0.9
            ? Math.sin(((uProg - 0.9) / 0.1) * Math.PI) * -0.05
            : 0;
        if (v.carry || v.zc) {
          u.arm[0].rotation.set(lerp(a0, -1.0, gf), 0, 0);
          u.arm[1].rotation.set(lerp(a1, -1.0, gf), 0, 0);
        } else {
          u.arm[0].rotation.set(lerp(a0, -0.58, gf), 0, -0.22 * gf);
          u.arm[1].rotation.set(lerp(a1, 0.42, gf), 0, 0.22 * gf);
        }
        u.leg[0].rotation.x = lerp(u.leg[0].rotation.x, -0.48, gf);
        u.leg[1].rotation.x = lerp(u.leg[1].rotation.x, 0.36, gf);
        u.b.rotation.x = lerp(ln, 0.18, gf);
        u.b.position.y = by + dip;
        p.y = arc * gH + this.jy(p) + hop;
        if (arc * gH > 0.14) {
          p.windT = (p.windT || 0) - dt;
          if (p.windT <= 0) {
            p.windT = 0.16;
            this.fx.jumpWind(p.x, p.y, p.z, 0xe8f7ff, 0.56, 'glide', v.vx || 0, v.vz || 0);
          }
        }
      } else {
        u.arm[0].rotation.z = 0;
        u.arm[1].rotation.z = 0;
        p.y = wb + this.jy(p) + hop;
      }
    }

    this.wave = Math.floor(this.popN / 2) + this.stage;
    this.sepAll();
    this.sepAll();
  }

  private bHeight(b: BuildingEntry): number {
    if (b.t === 4) return [0.4, 0.5, 0.6, 0.9][Math.min(3, b.l - 1)];
    if (b.t === 2) return [0.9, 1.25, 1.3, 3.4][Math.min(3, b.l - 1)];
    if (b.t === 1) return [0.5, 0.6, 1.4, 1.6][Math.min(3, b.l - 1)];
    if (b.t >= 15 && b.t <= 20) return [0.7, 0.85, 1.05, 1.3][Math.min(3, b.l - 1)];
    if (DEC.includes(b.t)) {
      return ({ 9: 0.2, 10: 0.6, 11: 0.55, 12: 0.9, 13: 1, 14: 0.7, 21: 0.5, 22: 0.9, 23: 1, 24: 0.75, 25: 0.3, 27: 0.7 } as Record<number, number>)[b.t] || 0.5;
    }
    if (b.t >= 5 && b.t <= 8) return 0.55 + 0.12 * b.l;
    if (b.t === 3) return 0.45 + 0.12 * b.l;
    return 0.6 + 0.08 * Math.min(4, b.l);
  }

  public getBuildingTopY(b: BuildingEntry): number {
    if (b.t === 26) return 0.45;
    if (b.t === 34) return 1.12;
    if ((b.t >= 28 && b.t <= 30) || (b.t >= 41 && b.t <= 44)) return 0.78;
    return Math.max(0.62, this.bHeight(b) + 0.16);
  }

  public getTavernInfo(): { x: number; z: number; g: THREE.Group } | null {
    return this.TV || null;
  }

  public xray(cam: THREE.Camera, xrEnabled: boolean): void {
    cam.updateMatrixWorld();
    const M = cam.matrixWorldInverse;
    const us: [number, number, number][] = [];
    for (const v of this.vs) {
      if (!v.hold) {
        this._vUnit.set(v.m.position.x, 0.4, v.m.position.z).applyMatrix4(M);
        us.push([this._vUnit.x, this._vUnit.y, this._vUnit.z]);
      }
    }
    const occ: [any, THREE.Object3D, number, number, number][] = [];
    for (const b of this.bl) {
      const bh = this.bHeight(b);
      if (b.in && bh >= 0.45) occ.push([b, b.in, b.x, b.z, bh]);
    }
    for (const n of this.nodes) {
      if (n.t === 0 && (n.hp > 0 || (n.xo ?? 1) < 0.99)) occ.push([n, n.m, n.x, n.z, 1.3]);
    }
    for (const [o, g, x, z, h] of occ) {
      this._vBase.set(x, 0, z).applyMatrix4(M);
      this._vTop.set(x, h, z).applyMatrix4(M);
      let hit = false;
      const th = o._xhit ? 0.66 : 0.56;
      if (o.hp == null || o.hp > 0) {
        for (const u of us) {
          if (Math.abs(u[0] - this._vBase.x) < th && u[1] > this._vBase.y - 0.2 && u[1] < this._vTop.y + 0.2 && u[2] < this._vBase.z - 0.1) {
            hit = true;
            break;
          }
        }
      }
      o._xhit = hit;
      if (o.xg !== g) {
        o.xg = g;
        o.xo = 1;
      }
      const tg = hit && xrEnabled ? 0.3 : 1;
      if (o.xo !== tg) {
        o.xo = Math.abs(o.xo - tg) <= 0.015 ? tg : o.xo + (tg - o.xo) * 0.2;
        const op = o.xo;
        const isTrans = op < 0.99;
        g.traverse((m) => {
          const mesh = m as THREE.Mesh;
          if (mesh.isMesh && mesh.material) {
            const mat = mesh.material as THREE.MeshStandardMaterial;
            if (mat.transparent !== isTrans) {
              mat.transparent = isTrans;
              mat.depthWrite = !isTrans;
              mat.needsUpdate = true;
            } else {
              mat.depthWrite = !isTrans;
            }
            mat.opacity = op;
          }
        });
      }
    }
  }
}
