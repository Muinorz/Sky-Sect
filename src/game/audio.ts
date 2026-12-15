export type SfxKey =
  | 'ui'
  | 'hit'
  | 'crit'
  | 'kill'
  | 'boss_kill'
  | 'boss_atk'
  | 'boss_ult_charge'
  | 'boss_ult'
  | 'hurt'
  | 'ko'
  | 'slash'
  | 'heavy'
  | 'laser'
  | 'bow'
  | 'spell'
  | 'heal'
  | 'shield'
  | 'guard_cast'
  | 'guard_break'
  | 'skill_cast'
  | 'charge_tick'
  | 'charge_ready'
  | 'jump'
  | 'warp'
  | 'chop'
  | 'mine'
  | 'dig'
  | 'splash'
  | 'harvest'
  | 'build_tick'
  | 'build'
  | 'expand'
  | 'forge'
  | 'awaken'
  | 'lvl'
  | 'quest'
  | 'victory'
  | 'unlock'
  | 'wave'
  | 'coin'
  | 'note';

export interface SfxOptions {
  vol?: number;
  pitch?: number;
}

const SFX_COOLDOWN: Record<SfxKey, number> = {
  ui: 55,
  hit: 85,
  crit: 105,
  kill: 110,
  boss_kill: 450,
  boss_atk: 180,
  boss_ult_charge: 350,
  boss_ult: 350,
  hurt: 150,
  ko: 320,
  slash: 85,
  heavy: 115,
  laser: 95,
  bow: 95,
  spell: 105,
  heal: 150,
  shield: 110,
  guard_cast: 120,
  guard_break: 150,
  skill_cast: 130,
  charge_tick: 240,
  charge_ready: 180,
  jump: 200,
  warp: 240,
  chop: 150,
  mine: 150,
  dig: 160,
  splash: 170,
  harvest: 150,
  build_tick: 210,
  build: 240,
  expand: 450,
  forge: 180,
  awaken: 300,
  lvl: 220,
  quest: 350,
  victory: 600,
  unlock: 450,
  wave: 300,
  coin: 110,
  note: 180,
};

const HIGH_PRIORITY_SFX = new Set<SfxKey>([
  'ui',
  'boss_kill',
  'ko',
  'build',
  'expand',
  'forge',
  'awaken',
  'lvl',
  'quest',
  'victory',
  'unlock',
  'wave',
  'note',
]);

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: DynamicsCompressorNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  public mvol = 0.5;
  public svol = 0.7;
  public mute = 0;
  private sq: Record<string, number> = {};
  private recentVoices: number[] = [];
  private mst = 0;
  private musicTimer: number | null = null;

  constructor() {
    try {
      const q = JSON.parse(localStorage.getItem('skyisl') || '{}');
      if (q.m != null) this.mvol = q.m;
      if (q.s != null) this.svol = q.s;
      this.mute = q.u ? 1 : 0;
    } catch {
      // ignore storage access errors
    }
  }

  public unlock(): AudioContext | null {
    if (!this.ctx) {
      try {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AC) {
          this.ctx = new AC();
          this.initAudioGraph(this.ctx);
        }
      } catch {
        // ignore audio init error
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private initAudioGraph(ctx: AudioContext): void {
    try {
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-16, ctx.currentTime);
      comp.knee.setValueAtTime(14, ctx.currentTime);
      comp.ratio.setValueAtTime(6, ctx.currentTime);
      comp.attack.setValueAtTime(0.004, ctx.currentTime);
      comp.release.setValueAtTime(0.18, ctx.currentTime);
      comp.connect(ctx.destination);
      this.master = comp;

      // 1-second procedural white noise buffer for wind, impacts, blades, and water
      const len = Math.max(1, Math.floor(ctx.sampleRate * 1.0));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuf = buf;
    } catch {
      this.master = null;
      this.noiseBuf = null;
    }
  }

  private getDest(ctx: AudioContext): AudioNode {
    return this.master ?? ctx.destination;
  }

  public startMusic(): void {
    if (this.musicTimer !== null) return;
    const SC = [0, 2, 4, 7, 9, 12];
    const RT = [196, 175, 165, 147];
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || this.mute || document.hidden) return;
      const r = RT[(this.mst >> 3) & 3];
      const n = SC[(this.mst * 3 + (this.mst >> 2)) % 6];
      this.tone(r * Math.pow(2, n / 12) * 2, 0.5, 'triangle', 0.07, 0, true);
      if (this.mst % 4 === 0) this.tone(r, 1.1, 'sine', 0.1, 0, true);
      this.mst++;
    }, 330);
  }

  public stop(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.master = null;
    this.noiseBuf = null;
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }

  public tone(
    f: number,
    d: number,
    ty: OscillatorType = 'sine',
    v = 0.1,
    sl = 0,
    mus = false,
    delaySec = 0,
    atkSec = 0.004
  ): void {
    const a = this.unlock();
    if (!a || this.mute) return;
    const vol = v * (mus ? this.mvol : this.svol);
    if (vol < 0.002) return;
    const t = a.currentTime + Math.max(0, delaySec);
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = ty;
    const safeF = Math.max(24, Math.min(14000, f));
    o.frequency.setValueAtTime(safeF, t);
    if (sl > 0) {
      o.frequency.exponentialRampToValueAtTime(Math.max(24, Math.min(14000, sl)), t + Math.max(0.01, d));
    }
    const atk = Math.min(atkSec, d * 0.4);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.max(0.002, atk));
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.015, d));
    o.connect(g);
    g.connect(this.getDest(a));
    o.start(t);
    o.stop(t + d + 0.03);
  }

  private noise(
    d: number,
    filterType: BiquadFilterType,
    fStart: number,
    fEnd: number,
    v = 0.08,
    q = 1.2,
    delaySec = 0
  ): void {
    const a = this.unlock();
    if (!a || this.mute || !this.noiseBuf) return;
    const vol = v * this.svol;
    if (vol < 0.002) return;
    const t = a.currentTime + Math.max(0, delaySec);
    const src = a.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = d > 0.95;

    const flt = a.createBiquadFilter();
    flt.type = filterType;
    flt.Q.setValueAtTime(q, t);
    const sf0 = Math.max(40, Math.min(16000, fStart));
    const sf1 = Math.max(40, Math.min(16000, fEnd));
    flt.frequency.setValueAtTime(sf0, t);
    if (Math.abs(sf1 - sf0) > 1) {
      flt.frequency.exponentialRampToValueAtTime(sf1, t + Math.max(0.015, d));
    }

    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.012, d * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.02, d));

    src.connect(flt);
    flt.connect(g);
    g.connect(this.getDest(a));
    src.start(t);
    src.stop(t + d + 0.03);
  }

  public sfx(k: SfxKey, opts?: SfxOptions): void {
    if (this.mute || this.svol <= 0.01 || document.hidden) return;
    const now = performance.now();
    const cd = SFX_COOLDOWN[k] ?? 110;
    if (now - (this.sq[k] || 0) < cd) return;

    // Prevent audio saturation when many disciples strike at once
    while (this.recentVoices.length > 0 && now - this.recentVoices[0] > 260) {
      this.recentVoices.shift();
    }
    if (!HIGH_PRIORITY_SFX.has(k) && this.recentVoices.length >= 14) return;

    this.sq[k] = now;
    this.recentVoices.push(now);

    const gVol = Math.max(0.12, Math.min(1.25, opts?.vol ?? 1));
    const basePitch = Math.max(0.55, Math.min(1.75, opts?.pitch ?? 1));
    const jitter = () => 0.94 + Math.random() * 0.12;
    const p = (mult = 1) => basePitch * mult;

    switch (k) {
      case 'ui': {
        // Warm wooden-jade click tap
        const j = jitter();
        this.tone(720 * p(j), 0.045, 'triangle', 0.065 * gVol, 520 * p(j), false, 0, 0.002);
        this.tone(1180 * p(j), 0.032, 'sine', 0.03 * gVol, 880 * p(j), false, 0, 0.002);
        break;
      }
      case 'slash': {
        // Airy blade whoosh + crisp edge glint
        const j = jitter();
        this.noise(0.11, 'bandpass', 2400 * p(j), 820 * p(j), 0.085 * gVol, 1.4);
        this.tone(680 * p(j), 0.075, 'triangle', 0.055 * gVol, 210 * p(j), false, 0, 0.003);
        this.tone(1640 * p(j), 0.05, 'sine', 0.025 * gVol, 980 * p(j), false, 0.01, 0.002);
        break;
      }
      case 'heavy': {
        // Heavy cleave / hammer slam
        const j = jitter();
        this.tone(155 * p(j), 0.19, 'triangle', 0.14 * gVol, 44 * p(j), false, 0, 0.003);
        this.tone(95 * p(j), 0.22, 'sine', 0.13 * gVol, 36 * p(j), false, 0, 0.003);
        this.noise(0.17, 'lowpass', 1200 * p(j), 180, 0.11 * gVol, 0.9);
        break;
      }
      case 'laser': {
        // Repulsor / sci-fi arc pulse
        const j = jitter();
        this.tone(1320 * p(j), 0.11, 'sawtooth', 0.055 * gVol, 310 * p(j), false, 0, 0.002);
        this.tone(1980 * p(j), 0.09, 'sine', 0.05 * gVol, 520 * p(j), false, 0, 0.002);
        this.noise(0.07, 'highpass', 2200, 900, 0.04 * gVol, 1.1);
        break;
      }
      case 'bow': {
        // String twang + swift arrow zip
        const j = jitter();
        this.tone(360 * p(j), 0.09, 'triangle', 0.08 * gVol, 190 * p(j), false, 0, 0.002);
        this.noise(0.085, 'bandpass', 3200 * p(j), 1400 * p(j), 0.065 * gVol, 2.2, 0.01);
        break;
      }
      case 'spell': {
        // Elementalist mystical cast shimmer
        const j = jitter();
        this.noise(0.14, 'bandpass', 1600 * p(j), 3600 * p(j), 0.055 * gVol, 2.0);
        this.tone(587 * p(j), 0.14, 'sine', 0.06 * gVol, 880 * p(j), false, 0, 0.005);
        this.tone(880 * p(j), 0.16, 'triangle', 0.042 * gVol, 1320 * p(j), false, 0.02, 0.005);
        break;
      }
      case 'heal': {
        // Warm alchemy bell / lotus chime
        const j = jitter();
        this.tone(660 * p(j), 0.22, 'sine', 0.07 * gVol, 0, false, 0, 0.006);
        this.tone(990 * p(j), 0.24, 'sine', 0.055 * gVol, 0, false, 0.045, 0.006);
        this.tone(1320 * p(j), 0.26, 'triangle', 0.035 * gVol, 0, false, 0.09, 0.006);
        break;
      }
      case 'shield': {
        // Metallic guard clang + firm thud
        const j = jitter();
        this.tone(420 * p(j), 0.12, 'triangle', 0.09 * gVol, 240 * p(j), false, 0, 0.002);
        this.tone(1060 * p(j), 0.16, 'sine', 0.055 * gVol, 790 * p(j), false, 0, 0.002);
        this.noise(0.08, 'bandpass', 1800, 700, 0.055 * gVol, 1.5);
        break;
      }
      case 'guard_cast': {
        // Crystalline jade barrier draw + ascending metallic seal chime
        const j = jitter();
        this.noise(0.14, 'bandpass', 1100 * p(j), 3200 * p(j), 0.06 * gVol, 2.0);
        this.tone(330 * p(j), 0.14, 'triangle', 0.075 * gVol, 660 * p(j), false, 0, 0.004);
        this.tone(880 * p(j), 0.22, 'sine', 0.06 * gVol, 1320 * p(j), false, 0.025, 0.005);
        this.tone(1320 * p(j), 0.18, 'triangle', 0.032 * gVol, 1760 * p(j), false, 0.05, 0.004);
        break;
      }
      case 'guard_break': {
        // Dramatic shield shatter: glassy crack + descending chime + heavy impact
        const j = jitter();
        this.tone(210 * p(j), 0.2, 'sawtooth', 0.1 * gVol, 64 * p(j), false, 0, 0.002);
        this.tone(1480 * p(j), 0.11, 'triangle', 0.075 * gVol, 420 * p(j), false, 0, 0.002);
        this.tone(920 * p(j), 0.16, 'sine', 0.06 * gVol, 280 * p(j), false, 0.035, 0.002);
        this.noise(0.22, 'highpass', 3600 * p(j), 900, 0.1 * gVol, 1.2);
        this.noise(0.16, 'bandpass', 1500, 420, 0.07 * gVol, 0.9, 0.02);
        break;
      }
      case 'skill_cast': {
        // Rising xianxia technique surge: wind rush + resonant fifth chord
        const j = jitter();
        this.noise(0.22, 'bandpass', 900 * p(j), 4200 * p(j), 0.08 * gVol, 1.5);
        this.tone(392 * p(j), 0.18, 'triangle', 0.095 * gVol, 784 * p(j), false, 0, 0.005);
        this.tone(587 * p(j), 0.24, 'sine', 0.08 * gVol, 1175 * p(j), false, 0.025, 0.005);
        this.tone(1175 * p(j), 0.26, 'triangle', 0.045 * gVol, 1568 * p(j), false, 0.055, 0.004);
        break;
      }
      case 'charge_tick': {
        // Subtle crystalline qi resonance rising with charge progress
        this.tone(440 * basePitch, 0.12, 'sine', 0.045 * gVol, 540 * basePitch, false, 0, 0.012);
        this.tone(880 * basePitch, 0.1, 'triangle', 0.025 * gVol, 1080 * basePitch, false, 0.01, 0.01);
        break;
      }
      case 'charge_ready': {
        // Powerful charged special unleash
        this.tone(523 * basePitch, 0.16, 'triangle', 0.11 * gVol, 1046 * basePitch, false, 0, 0.004);
        this.tone(784 * basePitch, 0.22, 'sine', 0.09 * gVol, 1568 * basePitch, false, 0.03, 0.004);
        this.noise(0.18, 'bandpass', 1200, 3800, 0.08 * gVol, 1.3);
        break;
      }
      case 'hit': {
        const j = jitter();
        this.tone(190 * p(j), 0.075, 'triangle', 0.085 * gVol, 72 * p(j), false, 0, 0.002);
        this.noise(0.06, 'lowpass', 1400 * p(j), 320, 0.065 * gVol, 0.9);
        break;
      }
      case 'crit': {
        const j = jitter();
        this.tone(240 * p(j), 0.13, 'sawtooth', 0.075 * gVol, 62 * p(j), false, 0, 0.002);
        this.tone(1480 * p(j), 0.11, 'sine', 0.07 * gVol, 660 * p(j), false, 0, 0.002);
        this.noise(0.11, 'bandpass', 2800 * p(j), 700, 0.09 * gVol, 1.1);
        break;
      }
      case 'kill': {
        const j = jitter();
        this.tone(440 * p(j), 0.1, 'triangle', 0.09 * gVol, 880 * p(j), false, 0, 0.003);
        this.tone(660 * p(j), 0.13, 'sine', 0.07 * gVol, 1320 * p(j), false, 0.035, 0.003);
        break;
      }
      case 'boss_atk': {
        const j = jitter();
        this.tone(108 * p(j), 0.28, 'sawtooth', 0.09 * gVol, 38 * p(j), false, 0, 0.004);
        this.tone(72 * p(j), 0.3, 'sine', 0.14 * gVol, 32 * p(j), false, 0, 0.004);
        this.noise(0.24, 'lowpass', 950, 140, 0.11 * gVol, 0.8);
        break;
      }
      case 'boss_ult_charge': {
        this.tone(140, 0.42, 'sawtooth', 0.08 * gVol, 420, false, 0, 0.03);
        this.tone(280, 0.38, 'triangle', 0.09 * gVol, 660, false, 0.06, 0.02);
        this.noise(0.36, 'bandpass', 420, 1850, 0.085 * gVol, 1.8);
        break;
      }
      case 'boss_ult': {
        const j = jitter();
        this.tone(132 * p(j), 0.46, 'sawtooth', 0.13 * gVol, 28 * p(j), false, 0, 0.004);
        this.tone(86 * p(j), 0.52, 'sine', 0.18 * gVol, 24 * p(j), false, 0, 0.004);
        this.tone(780 * p(j), 0.22, 'triangle', 0.09 * gVol, 220 * p(j), false, 0.02, 0.003);
        this.noise(0.42, 'lowpass', 1900, 110, 0.16 * gVol, 0.9);
        break;
      }
      case 'boss_kill': {
        // Deep gong + triumphant pentatonic chord
        this.tone(110, 0.65, 'triangle', 0.16 * gVol, 82, false, 0, 0.005);
        this.noise(0.42, 'lowpass', 1600, 220, 0.12 * gVol, 0.7);
        [523, 659, 784, 1047, 1319].forEach((f, idx) => {
          this.tone(f, 0.32, 'triangle', 0.11 * gVol, 0, false, idx * 0.075, 0.005);
        });
        break;
      }
      case 'hurt': {
        const j = jitter();
        this.tone(165 * p(j), 0.12, 'sawtooth', 0.07 * gVol, 68 * p(j), false, 0, 0.003);
        this.noise(0.08, 'lowpass', 900, 220, 0.055 * gVol, 1.0);
        break;
      }
      case 'ko': {
        this.tone(330, 0.18, 'triangle', 0.11 * gVol, 140, false, 0, 0.004);
        this.tone(220, 0.28, 'sine', 0.11 * gVol, 92, false, 0.1, 0.005);
        break;
      }
      case 'jump': {
        // Qinggong light wind leap
        const j = jitter();
        this.noise(0.16, 'bandpass', 700 * p(j), 2200 * p(j), 0.065 * gVol, 1.6);
        this.tone(320 * p(j), 0.13, 'sine', 0.045 * gVol, 640 * p(j), false, 0, 0.006);
        break;
      }
      case 'warp': {
        // Ethereal dimensional rift shimmer
        this.noise(0.28, 'bandpass', 600, 2800, 0.065 * gVol, 2.2);
        this.tone(392, 0.22, 'sine', 0.075 * gVol, 784, false, 0, 0.01);
        this.tone(587, 0.24, 'triangle', 0.055 * gVol, 1175, false, 0.06, 0.01);
        break;
      }
      case 'chop': {
        const j = jitter();
        this.tone(175 * p(j), 0.065, 'triangle', 0.08 * gVol, 78 * p(j), false, 0, 0.002);
        this.noise(0.055, 'bandpass', 900 * p(j), 360, 0.06 * gVol, 1.3);
        break;
      }
      case 'mine': {
        const j = jitter();
        this.tone(1380 * p(j), 0.09, 'triangle', 0.055 * gVol, 920 * p(j), false, 0, 0.002);
        this.tone(2050 * p(j), 0.08, 'sine', 0.04 * gVol, 1450 * p(j), false, 0, 0.002);
        this.noise(0.06, 'highpass', 1800, 850, 0.04 * gVol, 1.0);
        break;
      }
      case 'dig': {
        const j = jitter();
        this.tone(130 * p(j), 0.08, 'sine', 0.07 * gVol, 65 * p(j), false, 0, 0.003);
        this.noise(0.09, 'lowpass', 720 * p(j), 220, 0.065 * gVol, 1.0);
        break;
      }
      case 'splash': {
        const j = jitter();
        this.noise(0.16, 'bandpass', 1100 * p(j), 2400 * p(j), 0.06 * gVol, 1.8);
        this.tone(480 * p(j), 0.08, 'sine', 0.045 * gVol, 760 * p(j), false, 0.03, 0.004);
        break;
      }
      case 'harvest': {
        const j = jitter();
        this.noise(0.09, 'highpass', 2200 * p(j), 1200 * p(j), 0.048 * gVol, 1.4);
        this.tone(540 * p(j), 0.06, 'sine', 0.035 * gVol, 720 * p(j), false, 0, 0.003);
        break;
      }
      case 'build_tick': {
        const j = jitter();
        this.tone(240 * p(j), 0.055, 'triangle', 0.065 * gVol, 115 * p(j), false, 0, 0.002);
        this.noise(0.04, 'bandpass', 1300, 500, 0.04 * gVol, 1.4);
        break;
      }
      case 'build': {
        this.tone(392, 0.12, 'triangle', 0.12 * gVol, 0, false, 0, 0.004);
        this.tone(523, 0.14, 'triangle', 0.12 * gVol, 0, false, 0.08, 0.004);
        this.tone(659, 0.22, 'sine', 0.1 * gVol, 0, false, 0.16, 0.004);
        break;
      }
      case 'expand': {
        this.tone(130, 0.45, 'triangle', 0.14 * gVol, 196, false, 0, 0.01);
        this.noise(0.35, 'bandpass', 300, 1400, 0.09 * gVol, 1.0);
        this.tone(523, 0.28, 'sine', 0.09 * gVol, 784, false, 0.12, 0.01);
        break;
      }
      case 'forge': {
        // Crisp anvil strike + quench hiss
        this.tone(920, 0.22, 'triangle', 0.11 * gVol, 760, false, 0, 0.002);
        this.tone(1840, 0.24, 'sine', 0.075 * gVol, 1620, false, 0, 0.002);
        this.noise(0.18, 'highpass', 2400, 900, 0.06 * gVol, 0.9, 0.04);
        break;
      }
      case 'awaken': {
        [440, 554, 659, 880, 1108].forEach((f, idx) => {
          this.tone(f, 0.24, idx % 2 === 0 ? 'triangle' : 'sine', 0.095 * gVol, 0, false, idx * 0.065, 0.004);
        });
        this.noise(0.24, 'bandpass', 1800, 4200, 0.045 * gVol, 1.8, 0.05);
        break;
      }
      case 'lvl': {
        [523, 659, 784, 1047].forEach((f, idx) => {
          this.tone(f, 0.19, 'triangle', 0.12 * gVol, 0, false, idx * 0.075, 0.004);
        });
        break;
      }
      case 'quest': {
        [587, 740, 880, 1175].forEach((f, idx) => {
          this.tone(f, 0.22, 'sine', 0.11 * gVol, 0, false, idx * 0.07, 0.004);
        });
        break;
      }
      case 'victory': {
        [523, 659, 784, 1047, 1319, 1568].forEach((f, idx) => {
          this.tone(f, 0.34, idx % 2 === 0 ? 'triangle' : 'sine', 0.12 * gVol, 0, false, idx * 0.09, 0.005);
        });
        break;
      }
      case 'unlock': {
        this.tone(220, 0.35, 'triangle', 0.12 * gVol, 330, false, 0, 0.008);
        [440, 587, 880].forEach((f, idx) => {
          this.tone(f, 0.26, 'sine', 0.095 * gVol, 0, false, 0.07 + idx * 0.08, 0.005);
        });
        break;
      }
      case 'wave': {
        this.tone(110, 0.48, 'sawtooth', 0.09 * gVol, 70, false, 0, 0.006);
        this.tone(165, 0.42, 'triangle', 0.08 * gVol, 95, false, 0.04, 0.006);
        break;
      }
      case 'coin': {
        const j = jitter();
        this.tone(988 * p(j), 0.08, 'sine', 0.075 * gVol, 0, false, 0, 0.002);
        this.tone(1480 * p(j), 0.14, 'triangle', 0.07 * gVol, 0, false, 0.055, 0.002);
        break;
      }
      case 'note': {
        this.tone(740, 0.11, 'sine', 0.065 * gVol, 0, false, 0, 0.004);
        break;
      }
    }
  }

  public persist(): void {
    try {
      localStorage.setItem(
        'skyisl',
        JSON.stringify({ m: this.mvol, s: this.svol, u: this.mute })
      );
    } catch {
      // ignore
    }
  }
}
