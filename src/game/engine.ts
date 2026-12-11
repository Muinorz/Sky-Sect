import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { AudioEngine } from './audio';
import { COST, ERA, FN } from './constants';
import { setMaxAnisotropy } from './materials';
import { FxSystem } from './models/fx';
import { SectSystem } from './sect';
import { WorldState } from './world';
import type { GearItem, GearSlot, SaveData } from '../types/game';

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
  food: number;
  tools: number;
  capR: number;
  popW: number;
  workCap: number;
  popE: number;
  eliteCap: number;
  spd: number;
  xrOn: boolean;
  uzDirty: boolean;
  viewIsl: number;
  zoneIdx: number;
  questText: string;
  questReward: number;
  questDone: boolean;
  savingFlash: boolean;
  saveExists: boolean;
  saveSummary: string;
  lastSaveInfo: string;
  versionTick: number;
}

export interface EngineCallbacks {
  onHud: (snap: HudSnapshot) => void;
  onToast: (msg: string) => void;
  onStory: (title: string, bodyHtml: string, isStart: boolean) => void;
  onVictory: () => void;
  onTicker: (msg: string, zoneIdx?: number) => void;
}

const STORY_MAP: Record<number, [string, string]> = {
  0: [
    'อาจารย์แห่งสำนักเซียนลอยฟ้า',
    'หมอกทมิฬกลืนแผ่นดินเบื้องล่างจนหมด เหลือเพียงเกาะที่ลอยอยู่ได้ด้วย “ผลึกปราณ” ที่นี่คือที่สุดท้ายที่วิชายุทธยังไม่สูญหาย<br><br>ท่านคืออาจารย์ผู้ก่อตั้ง “สำนักเซียนลอยฟ้า” ชาวบ้านผู้รอดชีวิตกำลังเดินมาขอเป็นศิษย์ จงคัดเลือก ปลุกสายพลัง แล้วให้ศิษย์ช่วยกันสร้างเมืองขึ้นใหม่<br><br>ศิษย์รุ่นบุกเบิก 2 คน (สายช่างและสายกระบี่) ติดตามท่านมาแล้ว<br><br>เหนือเมฆขึ้นไป อสูรผู้ครอบครองแก่นปราณกำลังรออยู่',
  ],
  5: [
    'แท่นปลุกพลัง',
    'ศิษย์รุ่นแรกเริ่มตื่นสายพลัง กระบี่ กายา ธาตุ โอสถ และช่าง ต่างมีวิถีของตน ส่งพวกเขาไปเกาะเมฆาขาวเพื่อชิงแก่นอสูรดวงแรก',
  ],
  10: [
    'เสียงคำรามจากวายุ',
    'อสูรบนเกาะวายุคลั่งรู้แล้วว่ามีสำนักใหม่ มันกักแก่นปราณไว้ ต้องรวมศิษย์ให้มากพอจึงจะบุกไปได้',
  ],
  15: [
    'เพลิงที่ไม่มีวันดับ',
    'ไฟจากเกาะเพลิงอัคคีส่องไปถึงฟากฟ้า ผู้เฒ่าเล่าว่านั่นคือแรงอาฆาตของเจ้าสำนักเก่า ที่ถูกอสูรกลืนไปพร้อมเกาะของเขา',
  ],
  20: [
    'ความจริงของหมอก',
    'หมอกทมิฬไม่ใช่ภัยธรรมชาติ มันมาจากมังกรบนบัลลังก์ที่ดูดแก่นปราณของแผ่นดินมานาน หากล้มมันได้ แสงจะกลับคืนสู่โลก',
  ],
  25: [
    'ศึกชี้ชะตา',
    'ปรมาจารย์ยืนเคียงยอดฝีมือ ศิษย์ทุกคนพร้อมแล้ว ถึงเวลาเหาะขึ้นสู่เกาะบัลลังก์มังกร',
  ],
};

function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      const r = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(r);
    }
  } catch {
    return true;
  }
  return false;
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

  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private cb: EngineCallbacks;

  public seed: number;
  public ld: SaveData | null = null;
  public run = false;
  public pz = false;
  public main = 0;
  public spd = 1;
  public gems = 150;
  public kills = 0;
  public qi = 0;
  public won = 0;
  public xrOn = true;

  // Camera state: expanded close zoom [0.12 .. 1.75] + smooth pan
  private uz = 1;
  private uzT = 1;
  private islB = 0;
  private shS = 0;
  private az = 0.25;
  private azT = 0.25;
  private panX = 0;
  private panZ = 0;
  private panXT = 0;
  private panZT = 0;
  private camTg = new THREE.Vector3(0, 0.6, 0);
  private camBase = new THREE.Vector3(0, 0.6, 0);
  private _fw = 0;
  private _fh = 0;

  private isSwGl: boolean;
  private rafId = 0;
  private secTimer = 0;
  private disposed = false;
  private lastTs = 0;
  private hudTimer = 0;
  private svT = 20;
  private noSv = false;
  private savingFlash = false;
  private versionTick = 0;
  private popCount = 0;
  private lastToastTime: Record<string, number> = {};
  private spHeight = 72;

  // Reusable projection vector for floating pops / tap rescue
  private _proj = new THREE.Vector3();

  private quests: [string, () => boolean, number][];

  constructor(container: HTMLElement, cb: EngineCallbacks) {
    this.container = container;
    this.cb = cb;
    this.audio = new AudioEngine();
    this.isSwGl = detectSoftwareGl();

    // Load saved state metadata
    let seed = (Math.random() * 4294967296) >>> 0;
    try {
      const q = JSON.parse(localStorage.getItem('skyisl_save') || 'null') as SaveData | null;
      if (q && q.v === 1) {
        this.ld = q;
        seed = q.seed >>> 0;
      }
      this.xrOn = localStorage.getItem('skyisl_xr') !== '0';
    } catch {
      // ignore
    }
    this.seed = seed;

    // Renderer setup for crisp PBR clarity
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSwGl,
      powerPreference: 'high-performance',
    });
    const dpr = this.isSwGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = this.isSwGl || window.innerWidth < 900 ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    setMaxAnisotropy(Math.min(8, this.renderer.capabilities.getMaxAnisotropy()));

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    this.container.appendChild(this.renderer.domElement);

    // Scene & Painted Shan Shui Sky Backdrop + Environment IBL
    this.scene = new THREE.Scene();
    const skyC = document.createElement('canvas');
    skyC.width = 4;
    skyC.height = 512;
    const sctx = skyC.getContext('2d')!;
    const sg = sctx.createLinearGradient(0, 0, 0, 512);
    sg.addColorStop(0.0, '#b5cfe0');
    sg.addColorStop(0.38, '#d4e2e6');
    sg.addColorStop(0.68, '#ebe2ce');
    sg.addColorStop(0.88, '#f0dec0');
    sg.addColorStop(1.0, '#d8c9b0');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 4, 512);
    const skyTex = new THREE.CanvasTexture(skyC);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    this.scene.background = skyTex;
    this.scene.fog = new THREE.FogExp2(0xdfe6e8, 0.0042);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.62;

    // Warm golden sunlight vs cool celestial sky fill
    this.scene.add(new THREE.HemisphereLight(0xd4ebff, 0x7c6445, 0.72));

    this.dirLight = new THREE.DirectionalLight(0xffe7c0, 1.28);
    this.dirLight.position.set(10, 16, 8);
    this.dirLight.castShadow = true;
    const smSize = this.isSwGl || window.innerWidth < 900 ? 1024 : 2048;
    this.dirLight.shadow.mapSize.set(smSize, smSize);
    this.dirLight.shadow.radius = 2.0;
    this.dirLight.shadow.bias = -0.0007;
    this.dirLight.shadow.normalBias = 0.014;
    Object.assign(this.dirLight.shadow.camera, {
      left: -9,
      right: 9,
      top: 9,
      bottom: -9,
      near: 4,
      far: 38,
    });
    this.scene.add(this.dirLight);

    const rim = new THREE.DirectionalLight(0x9ed0ff, 0.42);
    rim.position.set(-10, 8, -10);
    this.scene.add(rim);

    // Tight camera frustum [-12 .. 72] for high orthographic depth buffer precision
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -12, 72);

    // Initialize Fx, World, and Sect
    this.fx = new FxSystem(this.scene);
    this.world = new WorldState(this.scene, this.seed, this.fx, {
      toast: (s) => this.toast(s),
      pop: (x, z, t) => this.pop(x, z, t),
      sfxBuild: () => {
        if (this.run) this.audio.sfx('build');
      },
      getNbProposal: (canBuild) => this.sect.nbProposal(canBuild),
      getRestFlag: () => !!this.sect.st.rest,
      getBuildSpeedBonus: () => this.sect.crf(),
      onExpandShadowFit: () => this.shadowFit(),
      onDiscipleStep: (v, p, dt) => this.sect.vstep(v, p, dt),
      inRoutine: (v) => this.sect.inRt(v),
    });

    this.sect = new SectSystem(this.scene, this.world, this.ld?.sx || null, this.main, {
      getGems: () => this.gems,
      addGems: (d) => {
        this.gems += d;
      },
      getMain: () => this.main,
      getRun: () => this.run,
      getPaused: () => this.pz,
      getUz: () => this.uz,
      toast: (s) => this.toast(s),
      tk: (m, i) => this.cb.onTicker(m, i),
      pop: (x, z, t) => this.pop(x, z, t),
      story: (k) => this.triggerStory(k),
      onUiSync: () => this.emitHud(),
      onExpandFromSect: (cost) => {
        const w = this.world.wood;
        const s = this.world.stone;
        const g = this.gems;
        this.world.wood = cost[0];
        this.world.stone = cost[1];
        this.gems = cost[2];
        this.world.expand(this.gems, true, (cw, cs, cg) => {
          this.world.wood -= cw;
          this.world.stone -= cs;
          this.gems -= cg;
        });
        this.world.wood = w;
        this.world.stone = s;
        this.gems = g;
      },
      onShake: (v) => {
        this.world.shake = v;
      },
      sfxLvl: () => this.audio.sfx('lvl'),
    });

    this.quests = [
      ['รับศิษย์เอก 3 คน', () => this.world.vs.filter((v) => !v.wk).length >= 3, 40],
      ['ศิษย์ปลุกสายพลังคนแรก', () => this.world.vs.some((v) => v.sx && v.sx.ln >= 0), 50],
      ['สร้างตึกระดับ 3 สักหลัง', () => this.world.bl.some((b) => b.l >= 3), 60],
      ['ล้มบอสเกาะเมฆาขาว', () => this.sect.st.k[0] > 0, 80],
      ['เปิดเกาะวายุคลั่ง', () => this.sect.st.un >= 2, 100],
      ['มียอดฝีมือในสำนัก', () => this.world.vs.some((v) => v.sx && v.sx.t >= 2), 120],
      ['ล้มบอสเกาะวายุคลั่ง', () => this.sect.st.k[1] > 0, 150],
      ['สำนักถึงยุคมหานคร', () => this.world.era >= 2, 250],
      ['ล้มบอสเกาะเพลิงอัคคี', () => this.sect.st.k[2] > 0, 300],
      ['ล้มบอสเกาะบัลลังก์มังกร', () => this.sect.st.k[3] > 0, 0],
    ];

    this.fit(true);
    this.setupControls();
    this.secTimer = window.setInterval(() => this.sect.tick(), 1000);
    this.startLoop();
    this.emitHud();
  }

  public setBottomDockHeight(h: number): void {
    this.spHeight = h;
  }

  public fit(force = false): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const a = w / h || 1;
    const ik = a < 1 ? 1.15 : 0.92;
    // Stage-compensated close-up capability: even on large island stages, close zoom (0.12) lets user inspect faces & details sharply
    const baseScale = (a < 1 ? 8.4 : 10.5 * a) * (this.world.zoom + (ik - this.world.zoom) * this.islB);
    const closeBias = this.uz < 0.45 ? Math.max(0.55, this.uz / 0.45) : 1;
    const hw = baseScale * this.uz * (1 / Math.max(0.65, 1 + (this.world.zoom - 1) * (1 - closeBias)));
    if (force || w !== this._fw || h !== this._fh) {
      this._fw = w;
      this._fh = h;
      this.renderer.setSize(w, h, false);
    }
    this.cam.left = -hw;
    this.cam.right = hw;
    this.cam.top = hw / a;
    this.cam.bottom = -hw / a;
    this.cam.updateProjectionMatrix();
  }

  public shadowFit(): void {
    const r = 9 + this.world.stage * 1.8;
    Object.assign(this.dirLight.shadow.camera, { left: -r, right: r, top: r, bottom: -r });
    this.dirLight.shadow.camera.updateProjectionMatrix();
  }

  private setZoom(v: number): void {
    this.uzT = Math.max(0.12, Math.min(1.75, v));
  }

  public zoomReset(): void {
    this.setZoom(1);
    this.panXT = 0;
    this.panZT = 0;
  }

  private clampPan(): void {
    const lim = this.sect.v ? 9 : 6.5 + this.world.stage * 1.1;
    this.panXT = Math.max(-lim, Math.min(lim, this.panXT));
    this.panZT = Math.max(-lim, Math.min(lim, this.panZT));
  }

  private setupControls(): void {
    const dom = this.renderer.domElement;
    const pts = new Map<number, [number, number]>();
    let pd = 0;
    let midX = 0;
    let midY = 0;
    let drId: number | null = null;
    let drMode: 'orbit' | 'pan' = 'orbit';
    let drX = 0;
    let drY = 0;
    let tapDown: [number, number] | null = null;

    const onDown = (e: PointerEvent) => {
      this.audio.unlock();
      this.audio.startMusic();
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 1) {
        drId = e.pointerId;
        drMode = e.button === 2 || e.shiftKey ? 'pan' : 'orbit';
        drX = e.clientX;
        drY = e.clientY;
        tapDown = [e.clientX, e.clientY];
      } else {
        drId = null;
        tapDown = null;
        if (pts.size === 2) {
          const [a, b] = [...pts.values()];
          pd = Math.hypot(a[0] - b[0], a[1] - b[1]);
          midX = (a[0] + b[0]) / 2;
          midY = (a[1] + b[1]) / 2;
        }
      }
    };

    const onMove = (e: PointerEvent) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, [e.clientX, e.clientY]);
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
        if (drMode === 'pan') {
          this.applyScreenPan(e.clientX - drX, e.clientY - drY);
        } else {
          this.azT -= (e.clientX - drX) * 0.01;
        }
        drX = e.clientX;
        drY = e.clientY;
      }
    };

    const onUp = (e: PointerEvent) => {
      if (tapDown && e.target === dom && Math.hypot(e.clientX - tapDown[0], e.clientY - tapDown[1]) <= 10) {
        this.handleCanvasTap(e.clientX, e.clientY);
      }
      tapDown = null;
      pts.delete(e.pointerId);
      if (e.pointerId === drId) drId = null;
      if (pts.size < 2) pd = 0;
    };

    const onWheel = (e: WheelEvent) => {
      if (e.target !== dom) return;
      e.preventDefault();
      this.setZoom(this.uzT * Math.exp(e.deltaY * 0.0012));
    };

    const onContext = (e: MouseEvent) => e.preventDefault();
    const onResize = () => this.fit(true);
    const onVisibility = () => {
      if (document.hidden) this.saveGame(false);
    };
    const onPageHide = () => this.saveGame(false);

    dom.addEventListener('pointerdown', onDown);
    dom.addEventListener('contextmenu', onContext);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);

    this.cleanupListeners = () => {
      dom.removeEventListener('pointerdown', onDown);
      dom.removeEventListener('contextmenu', onContext);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
    };
  }

  private cleanupListeners: () => void = () => {};

  private applyScreenPan(dxPx: number, dyPx: number): void {
    const scale = (this.cam.right - this.cam.left) / (this._fw || window.innerWidth);
    const cos = Math.cos(this.az);
    const sin = Math.sin(this.az);
    const wx = (-dxPx * cos - dyPx * sin * 1.25) * scale;
    const wz = (dxPx * sin - dyPx * cos * 1.25) * scale;
    this.panXT += wx;
    this.panZT += wz;
    this.clampPan();
  }

  private handleCanvasTap(cx: number, cy: number): void {
    let best: typeof this.world.vs[0] | null = null;
    let bd = 48;
    const rect = this.renderer.domElement.getBoundingClientRect();
    for (const v of this.world.vs) {
      const d = v.sx;
      if (!d || !d.ko || typeof d.ko !== 'object' || d.ko.ph >= 2) continue;
      this._proj.set(v.m.position.x, v.m.position.y + 0.6, v.m.position.z).project(this.cam);
      if (this._proj.z > 1) continue;
      const sx = ((this._proj.x + 1) / 2) * rect.width + rect.left;
      const sy = ((1 - this._proj.y) / 2) * rect.height + rect.top;
      const dd = Math.hypot(sx - cx, sy - cy);
      if (dd < bd) {
        bd = dd;
        best = v;
      }
    }
    if (best && best.sx && typeof best.sx.ko === 'object' && best.sx.ko) {
      const d = best.sx;
      const ko = d.ko;
      d.hp = Math.max(d.hp, this.sect.maxHpOf(d) * 0.3);
      if (ko && typeof ko === 'object') ko.ph = 2;
      this.sect.masterHelp(best);
      this.toast(`✨ ส่งปราณช่วยศิษย์ #${this.sect.eid(best)} วาร์ปกลับเรือนหมอ · ฟื้น 30%`);
    }
  }

  public pop(x: number, z: number, text: string): void {
    if (this.popCount >= 5) return;
    this.popCount++;
    setTimeout(() => this.popCount--, 1000);
    this._proj.set(x, 1.5, z).project(this.cam);
    const d = document.createElement('div');
    d.textContent = text;
    d.style.cssText = `position:fixed;left:${((this._proj.x + 1) / 2) * window.innerWidth}px;top:${
      ((1 - this._proj.y) / 2) * window.innerHeight
    }px;font:700 ${text.length > 4 ? 11 : 15}px/1 "Noto Sans Thai",sans-serif;color:#fff6d8;text-shadow:0 1px 0 #000,0 2px 6px rgba(0,0,0,.75);white-space:nowrap;translate:-50% 0;pointer-events:none;transition:all 1s;z-index:5`;
    document.body.appendChild(d);
    requestAnimationFrame(() => {
      d.style.transform = 'translateY(-36px)';
      d.style.opacity = '0';
    });
    setTimeout(() => d.remove(), 1050);
  }

  public toast(msg: string): void {
    const n = Date.now();
    if (n - (this.lastToastTime[msg] || 0) < 9000) return;
    this.lastToastTime[msg] = n;
    this.cb.onToast(msg);
    if (this.run) this.audio.sfx('note');
  }

  public triggerStory(k: number): void {
    const entry = STORY_MAP[k];
    if (!entry) return;
    this.pz = true;
    this.cb.onStory(entry[0], entry[1], k === 0);
  }

  public resumeFromModal(): void {
    this.pz = false;
    this.emitHud();
  }

  /* ===== Game Lifecycle Actions ===== */
  public startNewGame(gender: number): void {
    this.audio.unlock();
    this.audio.startMusic();
    this.main = gender;
    this.run = true;
    this.world.ensureCamp();
    this.triggerStory(0);
    this.emitHud();
  }

  public continueSavedGame(): void {
    const d = this.ld;
    if (!d) return;
    this.audio.unlock();
    this.audio.startMusic();
    this.gems = d.gems ?? 150;
    this.world.wood = d.wood || 0;
    this.world.stone = d.stone || 0;
    this.world.food = d.food || 0;
    this.world.tools = d.tools || 0;
    this.world.wave = d.wave || 0;
    this.world.wt = Math.max(15, d.wt || 90);
    this.world.time = d.time || 0;
    this.kills = d.kills || 0;
    this.qi = d.qi || 0;
    this.main = d.main || 0;
    this.won = d.won || 0;

    for (let k = 0; k < (d.stage || 0); k++) {
      this.world.stage++;
      this.world.grow(false);
    }
    this.world.flow();
    this.shadowFit();

    for (const o of d.bl || []) {
      this.world.addB(o.i, o.j, o.t, 1, false);
      const b = this.world.grid[`${o.i},${o.j}`];
      if (typeof b === 'object' && b !== null && b.t === o.t && o.l > 1) {
        b.l = o.l;
        this.world.setB(b, false);
      }
    }

    const free = this.world.tl.filter((t) => !this.world.grid[`${t.i},${t.j}`] && !this.world.strm[`${t.i},${t.j}`]);
    let n = 0;
    for (let k = 1; k <= this.world.stage; k++) n += 2 + k * 2;
    for (let k = 0; k < n && free.length; k++) {
      const idx = this.world.pickNL(free);
      const t = free.splice(idx, 1)[0];
      this.world.mkNode(t.i, t.j, k & 1);
    }

    for (let k = 0; k < (d.pop || 0); k++) {
      const dd = d.sx && d.sx.dis;
      this.world.addV(dd && dd[k] === null ? 1 : 0);
    }

    this.world.ensureCamp();
    this.run = true;
    this.pz = false;
    this.emitHud();
    this.toast('📂 โหลดเกมที่บันทึกไว้แล้ว');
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
        bl: this.world.bl.map((b) => ({ t: b.t, i: b.i, j: b.j, l: b.l })),
      };
      localStorage.setItem('skyisl_save', JSON.stringify(payload));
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
      const raw = decodeURIComponent(escape(atob(code.trim())));
      const q = JSON.parse(raw) as SaveData;
      if (!q || q.v !== 1 || !Array.isArray(q.bl)) return false;
      this.noSv = true;
      localStorage.setItem('skyisl_save', raw);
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
  public toggleSpeed(): void {
    this.spd = this.spd === 1 ? 2 : 1;
    this.audio.sfx('ui');
    this.emitHud();
  }

  public setSpHeight(h: number): void {
    this.spHeight = h;
  }

  public toggleXr(): void {
    this.xrOn = !this.xrOn;
    try {
      localStorage.setItem('skyisl_xr', this.xrOn ? '1' : '0');
    } catch {
      // ignore
    }
    this.emitHud();
  }

  public setViewIsland(v: number): void {
    this.sect.v = v;
    if (v && this.sect.vi >= this.sect.st.un) this.sect.vi = 0;
    this.panXT = 0;
    this.panZT = 0;
    this.emitHud();
  }

  public setZoneIndex(vi: number): void {
    this.sect.vi = vi;
    this.panXT = 0;
    this.panZT = 0;
    this.emitHud();
  }

  public recruitDisciple(): void {
    if (this.sect.q && this.sect.el_().length < this.world.eliteCap) {
      this.sect.q--;
      this.world.newV(0);
      this.sect.mNext('greet');
      this.audio.sfx('ui');
      this.emitHud();
    }
  }

  public pillDisciple(vsIdx: number): void {
    const v = this.world.vs[vsIdx];
    if (!v) return;
    this.sect.pill(v);
    this.sect.mNext('raise');
    this.emitHud();
  }

  public ascendDisciple(vsIdx?: number): boolean {
    const v = vsIdx != null ? this.world.vs[vsIdx] : undefined;
    const ok = this.sect.asc(false, v) > 0;
    this.emitHud();
    return ok;
  }

  public viewDiscipleInScene(vsIdx: number): void {
    const v = this.world.vs[vsIdx];
    if (!v || !v.sx) return;
    const d = v.sx;
    this.sect.v = d.st === 'raid' && d.isl >= 0 ? 1 : 0;
    if (this.sect.v) {
      this.sect.vi = d.isl;
      this.panXT = 0;
      this.panZT = 0;
    } else {
      this.panXT = Math.max(-7, Math.min(7, v.m.position.x));
      this.panZT = Math.max(-7, Math.min(7, v.m.position.z));
      this.pop(v.m.position.x, v.m.position.z, `👁️ #${this.sect.eid(v)}`);
    }
    this.emitHud();
  }

  public setPolicy(pol: number): void {
    this.sect.st.pol = pol;
    if (pol === 1) {
      this.sect.st.raid = 1;
      this.sect.st.rest = 0;
    }
    this.emitHud();
  }

  public toggleAuto(idx: number): void {
    this.sect.st.au[idx] = this.sect.st.au[idx] ? 0 : 1;
    this.emitHud();
  }

  public toggleRaid(): void {
    if (this.sect.st.rest) {
      this.sect.st.rest = 0;
      this.sect.st.raid = 1;
      this.toast('⚔️ สั่งบุกทันที');
    } else {
      this.sect.st.raid = this.sect.st.raid ? 0 : 1;
      this.toast(this.sect.st.raid ? '⚔️ ออกรบอัตโนมัติ' : '🏠 เรียกศิษย์กลับสำนัก');
    }
    this.sect.tick();
    this.emitHud();
  }

  public expandIsland(): void {
    this.sect.expand();
    this.emitHud();
  }

  public gachaPull(mode: 'coin1' | 'coin5' | 'ess1'): GearItem[] | null {
    return this.sect.gachaPull(mode);
  }

  public equipGear(vsIdx: number, itemId: string): boolean {
    const v = this.world.vs[vsIdx];
    if (!v) return false;
    return this.sect.equipItem(v, itemId);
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
  private startLoop(): void {
    const step = (ts: number) => {
      if (this.disposed) return;
      const raw = Math.min((ts - (this.lastTs || ts)) / 1000, 0.05);
      this.lastTs = ts;
      this.tickFrame(raw);
      if (this.isSwGl) {
        setTimeout(() => {
          if (!this.disposed) this.rafId = requestAnimationFrame(step);
        }, 16);
      } else {
        this.rafId = requestAnimationFrame(step);
      }
    };
    this.rafId = requestAnimationFrame(step);
  }

  private tickFrame(raw: number): void {
    for (const c of this.world.clouds) {
      c.position.x += raw * 0.3;
      if (c.position.x > 16) c.position.x = -16;
    }

    if (!this.run) {
      this.azT += raw * 0.12;
      this.az = this.azT;
    } else {
      this.az += (this.azT - this.az) * Math.min(1, raw * 16);
    }

    const on = !!(this.sect.v && this.sect.tg);
    const tb = on ? 1 : 0;
    const prevZoom = this.world.zoom;

    if (Math.abs(this.uzT - this.uz) > 0.0005) {
      this.uz += (this.uzT - this.uz) * Math.min(1, raw * 14);
      this.fit();
    } else if (this.uz !== this.uzT) {
      this.uz = this.uzT;
      this.fit();
    }

    if (Math.abs(this.islB - tb) > 0.001) {
      this.islB += (tb - this.islB) * Math.min(1, raw * 4);
      this.fit();
    } else if (this.islB !== tb) {
      this.islB = tb;
      this.fit();
    }

    this.panX += (this.panXT - this.panX) * Math.min(1, raw * 10);
    this.panZ += (this.panZT - this.panZ) * Math.min(1, raw * 10);

    const sp = this.run ? this.spHeight || 72 : 0;
    const sh = ((sp / (window.innerHeight || 720)) * this.cam.top) / 0.62;
    this.shS += (sh - this.shS) * Math.min(1, raw * 8);

    let bx = this.panX;
    let by = 0.6;
    let bz = this.panZ;
    if (on) {
      const p = this.sect.tg();
      bx = p[0] + this.panX;
      by = p[1] + 0.8;
      bz = p[2] + this.panZ;
    }
    const k_ = Math.min(1, raw * 6);
    this.camBase.x += (bx - this.camBase.x) * k_;
    this.camBase.y += (by - this.camBase.y) * k_;
    this.camBase.z += (bz - this.camBase.z) * k_;

    this.camTg.set(
      this.camBase.x + Math.sin(this.az) * this.shS,
      this.camBase.y,
      this.camBase.z + Math.cos(this.az) * this.shS
    );
    this.cam.position.set(
      this.camTg.x + Math.sin(this.az) * 18,
      this.camTg.y + 14,
      this.camTg.z + Math.cos(this.az) * 18
    );
    this.cam.lookAt(this.camTg);

    if (this.run && !this.pz) {
      const dt = raw * this.spd * 0.36;
      const adt = raw * this.spd;
      this.world.time += dt;
      this.world.atime += adt;
      this.gems += dt * 0.5 * (0.3 + this.world.popN * 0.06 + this.world.MK * 0.12 + this.world.OBS * 0.14);

      let hl = 0;
      this.world.MK = this.world.SW = this.world.OBS = this.world.THL = this.world.BAK = this.world.STO = 0;
      let ci = 0;
      for (const b of this.world.bl) {
        ci += FN(b.t) ? (b.t >= 35 ? b.l : Math.min(b.l, 4)) : 0.5;
        if (b.t === 5) this.world.MK += b.l;
        if (b.t === 6) this.world.SW += b.l;
        if (b.t === 18) this.world.OBS += b.l;
        if (b.t === 19) this.world.THL += b.l;
        if (b.t === 20) this.world.BAK += b.l;
        if (b.t === 4) this.world.STO += b.l;
        if (b.t === 2) hl += b.l;

        const an_ = b.in && b.in.userData.an;
        if (an_) an_(adt, this.world.atime);
        const fn_ = b.in && b.in.userData.fan;
        if (fn_) fn_.rotation.z += adt * 1.6;
        if (b.pop < 1) {
          b.pop = Math.min(1, b.pop + adt * 2);
          const q = b.pop - 1;
          const e = 1 + 2.7 * q * q * q + 1.7 * q * q;
          b.m.scale.set(0.6 + 0.4 * e, Math.max(0.05, e), 0.6 + 0.4 * e);
        }
        b.hit = Math.max(0, (b.hit || 0) - adt);
        if (b.in) b.in.position.x = Math.sin(this.world.atime * 70) * b.hit * 0.25;
        if (b.bar) {
          b.bar.visible = b.hp < b.mh;
          b.bar.scale.x = Math.max(0.01, b.hp / b.mh);
        }
        b.hp = Math.min(b.mh, b.hp + b.mh * 0.05 * dt);
      }

      this.world.era = ci < 15 ? 0 : ci < 45 ? 1 : ci < 80 ? 2 : ci < 125 ? 3 : 4;
      const DRM_ = this.sect.drm();
      this.world.capP = Math.min(10, 4 + this.world.stage + this.world.THL);
      this.world.popN = Math.min(this.world.capP, Math.max(2, 1 + hl + this.world.THL));
      this.world.eliteCap = DRM_ || 3;
      this.world.workCap = Math.min(
        10,
        Math.max(
          5 + (this.world.popN >= 4 ? 1 : 0) + (this.world.popN >= 6 ? 1 : 0) + (this.world.popN >= 8 ? 1 : 0),
          3 + this.world.bl.reduce((a, b) => a + (b.t === 40 && !b.dead ? b.l : 0), 0)
        )
      );
      this.world.capR = 90 + 30 * this.world.stage + 25 * this.world.STO;

      this.world.spT -= dt;
      if (this.world.spT <= 0) {
        const nw = this.world.vs.filter((q) => q.wk).length;
        const ne = this.world.vs.length - nw;
        if (nw < this.world.workCap) {
          this.world.newV(1);
          this.world.spT = this.world.vs.length < 3 ? 1.2 : 65;
        } else if (ne < this.world.eliteCap && (ne < 2 || !!this.sect.st.au[0])) {
          this.world.newV(0);
          this.world.spT = this.world.vs.length < 3 ? 1.2 : 65;
        }
      }

      if (!this.world.tools && this.world.wood >= 3 && this.world.stone >= 2) {
        this.world.wood -= 3;
        this.world.stone -= 2;
        this.world.tools = 1;
        this.toast('🪓 ชาวบ้านทำขวานหินกับค้อนได้แล้ว! เก็บของไวขึ้น และเริ่มสร้างตึกได้');
        const d = this.world.depot() || { x: this.world.FX, z: this.world.FZ };
        this.fx.burst(d.x, 0.5, d.z, 0xffe08a, 12, 1.4, 0.08);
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

      this.world.stepVillagers(dt, adt);
      this.fx.update(dt);

      this.hudTimer -= raw;
      if (this.hudTimer <= 0) {
        this.hudTimer = 0.2;
        const q = this.quests[this.qi];
        if (q && q[1]()) {
          this.gems += q[2];
          this.toast(`🎯 ภารกิจสำเร็จ! +💎${q[2]}`);
          this.qi++;
          if (this.qi >= this.quests.length && !this.won) {
            this.won = 1;
            this.pz = true;
            this.cb.onVictory();
          }
        }
        this.emitHud();
      }
    }

    this.sect.frStep(raw);
    this.world.xray(this.cam, this.xrOn);
    this.renderer.render(this.scene, this.cam);
  }

  public emitHud(): void {
    this.versionTick++;
    const n = this.quests[this.qi];
    const dn = this.ld?.sx?.dis ? this.ld.sx.dis.filter(Boolean).length : this.ld?.pop || 0;
    this.cb.onHud({
      run: this.run,
      pz: this.pz,
      won: !!this.won,
      era: this.world.era,
      eraText: ERA[this.world.era] || '',
      stage: this.world.stage,
      gems: this.gems,
      wood: Math.floor(this.world.wood),
      stone: Math.floor(this.world.stone),
      food: Math.floor(this.world.food),
      tools: this.world.tools,
      capR: this.world.capR,
      popW: this.world.vs.filter((v) => v.wk).length,
      workCap: this.world.workCap,
      popE: this.world.vs.filter((v) => !v.wk).length,
      eliteCap: this.world.eliteCap,
      spd: this.spd,
      xrOn: this.xrOn,
      uzDirty: Math.abs(this.uzT - 1) > 0.03 || Math.abs(this.panXT) > 0.1 || Math.abs(this.panZT) > 0.1,
      viewIsl: this.sect.v,
      zoneIdx: this.sect.vi,
      questText: !this.world.tools
        ? '🪓 เก็บ 🪵3 + 🪨2 เพื่อทำขวานหิน'
        : n
        ? n[0]
        : 'เล่นต่ออย่างอิสระ',
      questReward: !this.world.tools ? 0 : n ? n[2] : 0,
      questDone: !n,
      savingFlash: this.savingFlash,
      saveExists: !!this.ld,
      saveSummary: this.ld ? `👥 ${dn} ศิษย์ · 🪙 ${Math.floor(this.ld.gems || 0).toLocaleString('en')}` : '',
      lastSaveInfo: this.saveInfo(),
      versionTick: this.versionTick,
    });
  }

  public dispose(): void {
    this.disposed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.secTimer) clearInterval(this.secTimer);
    this.cleanupListeners();
    this.audio.stop();
    this.scene.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.isMesh) {
        m.geometry?.dispose();
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        mats.forEach((mat) => mat?.dispose?.());
      }
    });
    this.envRT.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
