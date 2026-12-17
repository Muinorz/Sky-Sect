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
  | 'breakthrough'
  | 'quest'
  | 'victory'
  | 'unlock'
  | 'wave'
  | 'coin'
  | 'note'
  | 'sk_sword'
  | 'sk_shield'
  | 'sk_magic'
  | 'sk_alchemy'
  | 'sk_bow'
  | 'sk_mech'
  | 'sk_heavy'
  | 'sk_spear'
  | 'sk_gun'
  | 'sk_daoist'
  | 'sk_fist'
  | 'sk_shadow'
  | 'sk_hulk'
  | 'proc_dot'
  | 'proc_debuff'
  | 'proc_counter'
  | 'proc_detonate'
  | 'proc_hulk';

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
  breakthrough: 280,
  quest: 350,
  victory: 600,
  unlock: 450,
  wave: 300,
  coin: 110,
  note: 180,
  sk_sword: 110,
  sk_shield: 120,
  sk_magic: 115,
  sk_alchemy: 125,
  sk_bow: 110,
  sk_mech: 120,
  sk_heavy: 125,
  sk_spear: 110,
  sk_gun: 105,
  sk_daoist: 120,
  sk_fist: 105,
  sk_shadow: 110,
  sk_hulk: 130,
  proc_dot: 220,
  proc_debuff: 180,
  proc_counter: 140,
  proc_detonate: 130,
  proc_hulk: 320,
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
  'breakthrough',
  'quest',
  'victory',
  'unlock',
  'wave',
  'note',
  'proc_hulk',
]);

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: AudioNode | null = null;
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
      // Soft warmth lowpass before compressor so cute chimes & pops never sound harsh
      const warmth = ctx.createBiquadFilter();
      warmth.type = 'lowpass';
      warmth.frequency.setValueAtTime(7600, ctx.currentTime);
      warmth.Q.setValueAtTime(0.55, ctx.currentTime);

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-15, ctx.currentTime);
      comp.knee.setValueAtTime(16, ctx.currentTime);
      comp.ratio.setValueAtTime(4.5, ctx.currentTime);
      comp.attack.setValueAtTime(0.005, ctx.currentTime);
      comp.release.setValueAtTime(0.18, ctx.currentTime);

      warmth.connect(comp);
      comp.connect(ctx.destination);
      this.master = warmth;

      // 1-second procedural white noise buffer for breeze, water, blades, and sparkles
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
    // Cozy pentatonic music-box / kalimba progression (gentle rests + warm bell overtone)
    const SC = [0, 2, 4, 7, 9, 12, 14, 16];
    const RT = [261.63, 220.0, 196.0, 220.0]; // C4 -> A3 -> G3 -> A3
    const PAT = [0, 2, 3, -1, 4, 3, 2, 5];
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || this.mute || document.hidden) return;
      const step = this.mst & 7;
      const bar = (this.mst >> 3) & 3;
      const root = RT[bar];
      const patIdx = PAT[step];
      if (patIdx >= 0) {
        const semi = SC[(patIdx + bar) % SC.length];
        const noteF = root * Math.pow(2, semi / 12) * 2;
        this.tone(noteF, 0.44, 'sine', 0.048, 0, true, 0, 0.01);
        this.tone(noteF * 2, 0.24, 'sine', 0.015, 0, true, 0.005, 0.008);
      }
      if (step === 0 || step === 4) {
        this.tone(root, 1.05, 'sine', 0.055, 0, true, 0, 0.025);
      }
      this.mst++;
    }, 360);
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
      o.frequency.exponentialRampToValueAtTime(
        Math.max(24, Math.min(14000, sl)),
        t + Math.max(0.01, d)
      );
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

  /** Soft music-box / celesta bell with gentle octave shimmer */
  private bell(f: number, d: number, v: number, delaySec = 0, shimmer = 0.28): void {
    this.tone(f, d, 'sine', v, 0, false, delaySec, 0.004);
    if (shimmer > 0) {
      this.tone(f * 2, d * 0.58, 'sine', v * shimmer, 0, false, delaySec + 0.003, 0.004);
    }
  }

  /** Immortal jade/spirit wind-bell ("กระดิ่งเซียน") with bell partials & twin shimmer */
  private immortalBell(f: number, d: number, v: number, delaySec = 0): void {
    this.tone(f, d, 'sine', v, 0, false, delaySec, 0.003);
    this.tone(f * 1.0045, d * 0.92, 'sine', v * 0.45, 0, false, delaySec + 0.002, 0.004);
    this.tone(f * 2, d * 0.68, 'sine', v * 0.34, 0, false, delaySec + 0.003, 0.003);
    // Classic crystalline bell partial (~2.756x) for authentic fairy/jade bell ring
    this.tone(f * 2.756, d * 0.42, 'sine', v * 0.2, 0, false, delaySec + 0.002, 0.002);
  }

  /** Ethereal heavenly choir / halo pad ("เสียงสวรรค์") with gentle detuned swell */
  private heavenlyPad(freqs: number[], d: number, v: number, delaySec = 0): void {
    for (let i = 0; i < freqs.length; i++) {
      const f = freqs[i];
      const atk = Math.min(0.14, d * 0.24);
      this.tone(f * 0.996, d, 'sine', v, 0, false, delaySec + i * 0.015, atk);
      this.tone(f * 1.004, d * 0.96, 'sine', v * 0.85, 0, false, delaySec + i * 0.015 + 0.006, atk);
    }
  }

  /** Cute rounded bubble / boing / waterdrop pitch glide */
  private bubble(
    f0: number,
    f1: number,
    d: number,
    v: number,
    delaySec = 0,
    ty: OscillatorType = 'sine'
  ): void {
    this.tone(f0, d, ty, v, f1, false, delaySec, 0.003);
  }

  /** Playful ascending chime arpeggio */
  private chimeSeq(
    freqs: number[],
    stepSec: number,
    durSec: number,
    vol: number,
    startDelay = 0,
    shimmer = 0.25
  ): void {
    for (let i = 0; i < freqs.length; i++) {
      this.bell(freqs[i], durSec, vol, startDelay + i * stepSec, shimmer);
    }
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
    const jitter = () => 0.95 + Math.random() * 0.1;
    const p = (mult = 1) => basePitch * mult;

    switch (k) {
      case 'ui': {
        // Cute wooden-bubble pop + tiny kalimba glint
        const j = jitter();
        this.bubble(660 * p(j), 1020 * p(j), 0.045, 0.065 * gVol);
        this.bell(1396 * p(j), 0.055, 0.032 * gVol, 0.008, 0.2);
        break;
      }
      case 'slash': {
        // Light crisp swish + cute blade glint
        const j = jitter();
        this.noise(0.095, 'bandpass', 2600 * p(j), 1100 * p(j), 0.065 * gVol, 1.6);
        this.bubble(780 * p(j), 360 * p(j), 0.065, 0.048 * gVol, 0, 'triangle');
        this.bell(1568 * p(j), 0.075, 0.026 * gVol, 0.012, 0.15);
        break;
      }
      case 'heavy': {
        // Bouncy chunky bonk-thump!
        const j = jitter();
        this.bubble(210 * p(j), 58 * p(j), 0.16, 0.14 * gVol, 0, 'sine');
        this.bubble(340 * p(j), 120 * p(j), 0.11, 0.08 * gVol, 0, 'triangle');
        this.noise(0.13, 'lowpass', 1100 * p(j), 220, 0.075 * gVol, 0.9);
        break;
      }
      case 'laser': {
        // Cute arcade pew-twinkle!
        const j = jitter();
        this.bubble(1520 * p(j), 480 * p(j), 0.095, 0.065 * gVol);
        this.bubble(1080 * p(j), 390 * p(j), 0.085, 0.04 * gVol, 0.008, 'triangle');
        this.bell(2093 * p(j), 0.08, 0.028 * gVol, 0.015, 0.12);
        break;
      }
      case 'bow': {
        // Playful plucked string twang + crisp arrow zip
        const j = jitter();
        this.bubble(480 * p(j), 290 * p(j), 0.075, 0.07 * gVol, 0, 'triangle');
        this.bubble(720 * p(j), 1040 * p(j), 0.045, 0.032 * gVol, 0.01);
        this.noise(0.075, 'bandpass', 3200 * p(j), 1600 * p(j), 0.05 * gVol, 2.2, 0.01);
        break;
      }
      case 'spell': {
        // Fairy stardust sparkle shimmer
        const j = jitter();
        this.noise(0.12, 'bandpass', 1800 * p(j), 3800 * p(j), 0.04 * gVol, 2.2);
        this.chimeSeq([659 * p(j), 988 * p(j), 1319 * p(j)], 0.028, 0.15, 0.048 * gVol, 0, 0.25);
        break;
      }
      case 'heal': {
        // Warm soothing lotus chimes
        const j = jitter();
        this.chimeSeq([587 * p(j), 880 * p(j), 1175 * p(j), 1568 * p(j)], 0.045, 0.25, 0.055 * gVol, 0, 0.3);
        break;
      }
      case 'shield': {
        // Cute jade bell clink-boing
        const j = jitter();
        this.bubble(460 * p(j), 620 * p(j), 0.085, 0.075 * gVol, 0, 'triangle');
        this.bell(1175 * p(j), 0.16, 0.052 * gVol, 0.005, 0.25);
        break;
      }
      case 'guard_cast': {
        // Shimmering jade bubble barrier
        const j = jitter();
        this.noise(0.12, 'bandpass', 1200 * p(j), 3400 * p(j), 0.042 * gVol, 2.0);
        this.chimeSeq([523 * p(j), 784 * p(j), 1047 * p(j), 1568 * p(j)], 0.03, 0.18, 0.05 * gVol, 0, 0.28);
        break;
      }
      case 'guard_break': {
        // Cute crystalline tinkle-pop shatter (gentle, not harsh)
        const j = jitter();
        this.bubble(340 * p(j), 115 * p(j), 0.15, 0.075 * gVol, 0, 'triangle');
        this.bubble(1568 * p(j), 720 * p(j), 0.11, 0.055 * gVol);
        this.bell(1175 * p(j), 0.13, 0.045 * gVol, 0.03, 0.22);
        this.noise(0.16, 'highpass', 3200 * p(j), 1200, 0.065 * gVol, 1.4);
        break;
      }
      case 'skill_cast': {
        // Heroic yet bright xianxia spirit sparkle surge
        const j = jitter();
        this.noise(0.18, 'bandpass', 1100 * p(j), 4000 * p(j), 0.055 * gVol, 1.7);
        this.bubble(440 * p(j), 880 * p(j), 0.14, 0.065 * gVol, 0, 'triangle');
        this.chimeSeq([587 * p(j), 880 * p(j), 1175 * p(j), 1568 * p(j)], 0.035, 0.2, 0.055 * gVol, 0.015, 0.3);
        break;
      }
      case 'charge_tick': {
        // Tiny rising crystal pip
        this.bubble(523 * basePitch, 680 * basePitch, 0.1, 0.045 * gVol);
        this.bell(1047 * basePitch, 0.11, 0.028 * gVol, 0.01, 0.22);
        break;
      }
      case 'charge_ready': {
        // Bright cheerful ta-da sparkle!
        this.noise(0.14, 'bandpass', 1400, 3800, 0.05 * gVol, 1.6);
        this.chimeSeq([587 * basePitch, 880 * basePitch, 1175 * basePitch, 1760 * basePitch], 0.032, 0.22, 0.07 * gVol, 0, 0.32);
        break;
      }
      case 'hit': {
        // Crisp cute rounded pop-bonk
        const j = jitter();
        this.bubble(250 * p(j), 96 * p(j), 0.065, 0.08 * gVol);
        this.bubble(440 * p(j), 180 * p(j), 0.04, 0.04 * gVol, 0, 'triangle');
        this.noise(0.05, 'lowpass', 1500 * p(j), 360, 0.048 * gVol, 0.9);
        break;
      }
      case 'crit': {
        // Snappy pow-sparkle!
        const j = jitter();
        this.bubble(320 * p(j), 92 * p(j), 0.1, 0.095 * gVol, 0, 'triangle');
        this.bell(1319 * p(j), 0.12, 0.06 * gVol, 0, 0.35);
        this.bell(1976 * p(j), 0.14, 0.045 * gVol, 0.025, 0.2);
        this.noise(0.09, 'bandpass', 2600 * p(j), 900, 0.06 * gVol, 1.2);
        break;
      }
      case 'kill': {
        // Cheerful poof-ding!
        const j = jitter();
        this.bubble(523 * p(j), 1047 * p(j), 0.085, 0.07 * gVol);
        this.chimeSeq([784 * p(j), 1175 * p(j), 1568 * p(j)], 0.032, 0.14, 0.06 * gVol, 0.025, 0.28);
        break;
      }
      case 'boss_atk': {
        // Deep cozy-dramatic boom-thud (rounded, zero harsh buzz)
        const j = jitter();
        this.bubble(135 * p(j), 38 * p(j), 0.26, 0.14 * gVol);
        this.bubble(185 * p(j), 54 * p(j), 0.2, 0.09 * gVol, 0, 'triangle');
        this.noise(0.2, 'lowpass', 880, 150, 0.095 * gVol, 0.85);
        break;
      }
      case 'boss_ult_charge': {
        this.bubble(190, 520, 0.38, 0.085 * gVol, 0, 'triangle');
        this.bubble(380, 780, 0.34, 0.065 * gVol, 0.04);
        this.noise(0.32, 'bandpass', 520, 2200, 0.065 * gVol, 1.8);
        break;
      }
      case 'boss_ult': {
        const j = jitter();
        this.bubble(145 * p(j), 30 * p(j), 0.44, 0.17 * gVol);
        this.bubble(210 * p(j), 48 * p(j), 0.36, 0.12 * gVol, 0, 'triangle');
        this.bell(880 * p(j), 0.24, 0.065 * gVol, 0.015, 0.25);
        this.noise(0.38, 'lowpass', 1650, 120, 0.13 * gVol, 0.9);
        break;
      }
      case 'boss_kill': {
        // Warm temple gong + triumphant sparkling music-box cascade
        this.bubble(130, 82, 0.55, 0.14 * gVol, 0, 'triangle');
        this.noise(0.32, 'lowpass', 1400, 240, 0.09 * gVol, 0.75);
        this.chimeSeq([523, 659, 784, 1047, 1319, 1568], 0.065, 0.32, 0.095 * gVol, 0.03, 0.35);
        break;
      }
      case 'hurt': {
        // Soft cartoon oops-pip (rounded, cute)
        const j = jitter();
        this.bubble(340 * p(j), 175 * p(j), 0.09, 0.065 * gVol, 0, 'triangle');
        this.noise(0.055, 'lowpass', 820, 260, 0.038 * gVol, 1.0);
        break;
      }
      case 'ko': {
        // Cute sleepy descending bloop-bloop
        this.bubble(440, 240, 0.15, 0.085 * gVol);
        this.bubble(310, 148, 0.22, 0.085 * gVol, 0.11);
        break;
      }
      case 'jump': {
        // Bouncy chibi boing-hop!
        const j = jitter();
        this.bubble(310 * p(j), 720 * p(j), 0.115, 0.065 * gVol);
        this.noise(0.11, 'bandpass', 900 * p(j), 2400 * p(j), 0.038 * gVol, 1.7);
        break;
      }
      case 'warp': {
        // Cute bubbly dimensional twinkle
        this.noise(0.22, 'bandpass', 750, 3000, 0.045 * gVol, 2.2);
        this.bubble(440, 988, 0.18, 0.065 * gVol);
        this.chimeSeq([880, 1175, 1568], 0.045, 0.2, 0.05 * gVol, 0.04, 0.3);
        break;
      }
      case 'chop': {
        // Cozy woodblock tok!
        const j = jitter();
        this.bubble(295 * p(j), 155 * p(j), 0.055, 0.075 * gVol, 0, 'triangle');
        this.bubble(560 * p(j), 320 * p(j), 0.035, 0.035 * gVol);
        this.noise(0.045, 'bandpass', 1000 * p(j), 420, 0.04 * gVol, 1.4);
        break;
      }
      case 'mine': {
        // Clear crystal-ore ting-plink!
        const j = jitter();
        this.bell(1245 * p(j), 0.12, 0.052 * gVol, 0, 0.32);
        this.bell(1865 * p(j), 0.11, 0.035 * gVol, 0.025, 0.22);
        this.noise(0.04, 'highpass', 2200, 1100, 0.025 * gVol, 1.1);
        break;
      }
      case 'dig': {
        // Soft earthy puf-pat
        const j = jitter();
        this.bubble(175 * p(j), 82 * p(j), 0.075, 0.062 * gVol);
        this.noise(0.08, 'lowpass', 680 * p(j), 220, 0.05 * gVol, 1.0);
        break;
      }
      case 'splash': {
        // Playful bubbly water bloop-splash!
        const j = jitter();
        this.bubble(380 * p(j), 780 * p(j), 0.075, 0.055 * gVol);
        this.bubble(540 * p(j), 1040 * p(j), 0.07, 0.045 * gVol, 0.04);
        this.noise(0.13, 'bandpass', 1200 * p(j), 2600 * p(j), 0.042 * gVol, 1.9);
        break;
      }
      case 'harvest': {
        // Cute fruit-pick pop-plink!
        const j = jitter();
        this.bubble(480 * p(j), 820 * p(j), 0.06, 0.055 * gVol);
        this.bell(1319 * p(j), 0.09, 0.032 * gVol, 0.025, 0.2);
        this.noise(0.065, 'highpass', 2400 * p(j), 1400 * p(j), 0.032 * gVol, 1.4);
        break;
      }
      case 'build_tick': {
        // Cute mini wooden hammer tap
        const j = jitter();
        this.bubble(340 * p(j), 185 * p(j), 0.05, 0.06 * gVol, 0, 'triangle');
        this.bell(740 * p(j), 0.045, 0.025 * gVol, 0, 0.15);
        break;
      }
      case 'build': {
        // Warm cozy marimba + celesta completion chime
        this.chimeSeq([392, 523, 659, 784, 1047], 0.058, 0.22, 0.09 * gVol, 0, 0.28);
        break;
      }
      case 'expand': {
        // Uplifting island expansion bloom
        this.bubble(196, 294, 0.38, 0.1 * gVol, 0, 'triangle');
        this.noise(0.28, 'bandpass', 420, 1800, 0.065 * gVol, 1.1);
        this.chimeSeq([523, 659, 784, 1047], 0.07, 0.28, 0.08 * gVol, 0.08, 0.32);
        break;
      }
      case 'forge': {
        // Musical blacksmith bell strike + crisp sparkle quench
        this.bell(1047, 0.24, 0.085 * gVol, 0, 0.4);
        this.bell(1568, 0.22, 0.05 * gVol, 0.04, 0.25);
        this.noise(0.14, 'highpass', 2600, 1100, 0.045 * gVol, 1.0, 0.045);
        break;
      }
      case 'awaken': {
        // Celestial realm awakening: heavenly choir halo + immortal jade wind-bells
        this.heavenlyPad([392, 587, 740, 988], 0.85, 0.036 * gVol, 0);
        this.noise(0.32, 'bandpass', 1600, 4800, 0.032 * gVol, 1.9, 0.04);
        [523, 659, 784, 988, 1175, 1568, 1976].forEach((f, idx) => {
          this.immortalBell(f, 0.38, 0.072 * gVol, idx * 0.055);
        });
        break;
      }
      case 'lvl': {
        // Immortal wind-bells + light celestial shimmer for disciple level-up
        const j = jitter();
        this.heavenlyPad([523 * p(j), 784 * p(j), 1175 * p(j)], 0.52, 0.026 * gVol, 0.02);
        this.noise(0.18, 'bandpass', 1800 * p(j), 4600 * p(j), 0.024 * gVol, 2.1, 0.01);
        [587, 784, 988, 1175, 1568].forEach((f, idx) => {
          this.immortalBell(f * p(j), 0.3 + idx * 0.03, 0.075 * gVol, idx * 0.052);
        });
        break;
      }
      case 'breakthrough': {
        // Grand realm breakthrough: deep jade temple bell + heavenly choir swell + cascading immortal bells
        this.immortalBell(261.6, 0.72, 0.085 * gVol, 0);
        this.heavenlyPad([523.25, 783.99, 1174.66, 1318.51], 1.05, 0.042 * gVol, 0.03);
        this.noise(0.45, 'bandpass', 1400, 5200, 0.034 * gVol, 2.0, 0.04);
        [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0].forEach((f, idx) => {
          this.immortalBell(f, 0.42 + idx * 0.04, 0.078 * gVol, 0.04 + idx * 0.058);
        });
        break;
      }
      case 'quest': {
        // Bright celebratory bell fanfare
        this.chimeSeq([587, 740, 880, 1175, 1480], 0.062, 0.24, 0.09 * gVol, 0, 0.32);
        break;
      }
      case 'victory': {
        // Heartwarming grand music-box fanfare
        this.chimeSeq([523, 659, 784, 1047, 1319, 1568, 2093], 0.078, 0.36, 0.095 * gVol, 0, 0.38);
        break;
      }
      case 'unlock': {
        // Bright welcoming chime bloom
        this.bubble(294, 440, 0.24, 0.085 * gVol, 0, 'triangle');
        this.chimeSeq([523, 659, 880, 1319], 0.068, 0.26, 0.085 * gVol, 0.05, 0.32);
        break;
      }
      case 'wave': {
        // Stylized soft warning horn chimes
        this.bubble(262, 196, 0.32, 0.08 * gVol, 0, 'triangle');
        this.bubble(392, 294, 0.3, 0.065 * gVol, 0.05);
        break;
      }
      case 'coin': {
        // Sparkling double-bling coin chime!
        const j = jitter();
        this.bell(1047 * p(j), 0.09, 0.068 * gVol, 0, 0.32);
        this.bell(1568 * p(j), 0.16, 0.068 * gVol, 0.05, 0.35);
        break;
      }
      case 'note': {
        // Sweet twin-bell notification chime
        this.bell(880, 0.12, 0.055 * gVol, 0, 0.25);
        this.bell(1175, 0.15, 0.048 * gVol, 0.055, 0.25);
        break;
      }
      case 'sk_sword': {
        // Cute wind-sword celesta trill + airy blade zip
        const j = jitter();
        this.noise(0.14, 'bandpass', 2400 * p(j), 4800 * p(j), 0.048 * gVol, 2.1);
        this.bubble(740 * p(j), 1480 * p(j), 0.08, 0.048 * gVol, 0, 'triangle');
        this.chimeSeq([1047 * p(j), 1319 * p(j), 1568 * p(j), 2093 * p(j)], 0.024, 0.15, 0.052 * gVol, 0.01, 0.3);
        break;
      }
      case 'sk_shield': {
        // Bouncy jade dome chime + warm temple guardian bell
        const j = jitter();
        this.bubble(320 * p(j), 640 * p(j), 0.11, 0.085 * gVol, 0, 'triangle');
        this.immortalBell(523 * p(j), 0.28, 0.068 * gVol, 0.01);
        this.bell(1047 * p(j), 0.2, 0.045 * gVol, 0.04, 0.25);
        break;
      }
      case 'sk_magic': {
        // Fairy stardust swirl + twinkling music-box cascade
        const j = jitter();
        this.noise(0.18, 'bandpass', 1500 * p(j), 4200 * p(j), 0.042 * gVol, 2.2);
        this.chimeSeq([659 * p(j), 880 * p(j), 1175 * p(j), 1480 * p(j), 1976 * p(j)], 0.028, 0.18, 0.048 * gVol, 0, 0.32);
        break;
      }
      case 'sk_alchemy': {
        // Cute potion cauldron bloop-bloop + lotus wind-bell sparkle
        const j = jitter();
        this.bubble(360 * p(j), 780 * p(j), 0.08, 0.062 * gVol, 0);
        this.bubble(520 * p(j), 1080 * p(j), 0.075, 0.054 * gVol, 0.045);
        this.chimeSeq([784 * p(j), 1175 * p(j), 1568 * p(j)], 0.036, 0.22, 0.05 * gVol, 0.06, 0.28);
        break;
      }
      case 'sk_bow': {
        // Playful harp-string twang + triple fluttering star-arrow zips
        const j = jitter();
        this.bubble(560 * p(j), 310 * p(j), 0.08, 0.072 * gVol, 0, 'triangle');
        this.noise(0.11, 'bandpass', 3400 * p(j), 1700 * p(j), 0.048 * gVol, 2.2, 0.01);
        this.bell(1397 * p(j), 0.1, 0.042 * gVol, 0.02, 0.2);
        this.bell(1760 * p(j), 0.11, 0.038 * gVol, 0.055, 0.2);
        break;
      }
      case 'sk_mech': {
        // Adorable clockwork gear-wind clicks + brass bell ping!
        const j = jitter();
        this.bubble(880 * p(j), 1240 * p(j), 0.035, 0.05 * gVol, 0, 'triangle');
        this.bubble(980 * p(j), 1380 * p(j), 0.035, 0.05 * gVol, 0.038, 'triangle');
        this.bubble(320 * p(j), 120 * p(j), 0.1, 0.07 * gVol, 0.07);
        this.bell(1568 * p(j), 0.18, 0.055 * gVol, 0.075, 0.3);
        break;
      }
      case 'sk_heavy': {
        // Chunky bouncy chibi slam-thump + bronze chime ring
        const j = jitter();
        this.bubble(240 * p(j), 54 * p(j), 0.19, 0.13 * gVol, 0, 'sine');
        this.bubble(380 * p(j), 110 * p(j), 0.12, 0.08 * gVol, 0, 'triangle');
        this.noise(0.14, 'lowpass', 1200 * p(j), 210, 0.072 * gVol, 0.9);
        this.immortalBell(392 * p(j), 0.24, 0.042 * gVol, 0.025);
        break;
      }
      case 'sk_spear': {
        // Snappy thunder-wind flutter + swift sky-lance chime
        const j = jitter();
        this.noise(0.13, 'bandpass', 2800 * p(j), 1200 * p(j), 0.055 * gVol, 1.9);
        this.bubble(980 * p(j), 420 * p(j), 0.085, 0.062 * gVol, 0, 'triangle');
        this.chimeSeq([880 * p(j), 1319 * p(j), 1760 * p(j)], 0.022, 0.14, 0.048 * gVol, 0.015, 0.24);
        break;
      }
      case 'sk_gun': {
        // Cheerful arcade pew-pew sparkle pop!
        const j = jitter();
        this.bubble(1480 * p(j), 440 * p(j), 0.075, 0.065 * gVol, 0);
        this.bubble(1680 * p(j), 520 * p(j), 0.075, 0.055 * gVol, 0.048);
        this.bell(1976 * p(j), 0.12, 0.042 * gVol, 0.06, 0.22);
        break;
      }
      case 'sk_daoist': {
        // Crisp talisman flick + ethereal Bagua jade wind-bell
        const j = jitter();
        this.noise(0.08, 'bandpass', 3000 * p(j), 1500 * p(j), 0.05 * gVol, 2.3);
        this.immortalBell(659 * p(j), 0.28, 0.06 * gVol, 0.015);
        this.immortalBell(988 * p(j), 0.26, 0.048 * gVol, 0.06);
        break;
      }
      case 'sk_fist': {
        // Snappy comic martial flurry *bop-bop-pow!*
        const j = jitter();
        this.bubble(340 * p(j), 120 * p(j), 0.055, 0.078 * gVol, 0, 'triangle');
        this.bubble(420 * p(j), 140 * p(j), 0.055, 0.072 * gVol, 0.045, 'triangle');
        this.bubble(560 * p(j), 170 * p(j), 0.085, 0.085 * gVol, 0.09);
        this.bell(1319 * p(j), 0.13, 0.042 * gVol, 0.09, 0.25);
        break;
      }
      case 'sk_shadow': {
        // Crisp stealth blade *shing-blink!* + sly high star-wink
        const j = jitter();
        this.noise(0.09, 'highpass', 3600 * p(j), 1800 * p(j), 0.045 * gVol, 1.8);
        this.bubble(1320 * p(j), 620 * p(j), 0.065, 0.048 * gVol, 0, 'triangle');
        this.bell(1760 * p(j), 0.11, 0.045 * gVol, 0.025, 0.2);
        this.bell(2349 * p(j), 0.13, 0.036 * gVol, 0.055, 0.18);
        break;
      }
      case 'sk_hulk': {
        // Giant cute emerald Hulk *BOING-STOMP!* + playful earth-roar chime
        const j = jitter();
        this.bubble(165 * p(j), 46 * p(j), 0.24, 0.15 * gVol, 0, 'sine');
        this.bubble(260 * p(j), 88 * p(j), 0.18, 0.095 * gVol, 0.015, 'triangle');
        this.noise(0.18, 'lowpass', 1050 * p(j), 180, 0.085 * gVol, 0.85);
        this.chimeSeq([392 * p(j), 523 * p(j), 784 * p(j)], 0.03, 0.2, 0.045 * gVol, 0.02, 0.25);
        break;
      }
      case 'proc_dot': {
        // Tiny cute poison/fire bubble pop
        const j = jitter();
        this.bubble(520 * p(j), 960 * p(j), 0.055, 0.038 * gVol, 0);
        break;
      }
      case 'proc_debuff': {
        // Playful downward crystal plink
        const j = jitter();
        this.bubble(780 * p(j), 360 * p(j), 0.08, 0.045 * gVol, 0, 'triangle');
        this.bell(659 * p(j), 0.09, 0.03 * gVol, 0.02, 0.18);
        break;
      }
      case 'proc_counter': {
        // Bouncy jade guard deflect *boing-ding!*
        const j = jitter();
        this.bubble(480 * p(j), 920 * p(j), 0.07, 0.065 * gVol, 0, 'triangle');
        this.bell(1319 * p(j), 0.14, 0.052 * gVol, 0.015, 0.28);
        break;
      }
      case 'proc_detonate': {
        // Sparkling mark detonation *pop-twinkle!*
        const j = jitter();
        this.bubble(640 * p(j), 190 * p(j), 0.1, 0.08 * gVol, 0, 'triangle');
        this.chimeSeq([1047 * p(j), 1568 * p(j), 2093 * p(j)], 0.022, 0.14, 0.055 * gVol, 0.01, 0.3);
        break;
      }
      case 'proc_hulk': {
        // Hulk-style emerald giant power-up! Warm bouncy rumble + dazzling emerald chord
        this.bubble(110, 330, 0.32, 0.13 * gVol, 0, 'triangle');
        this.bubble(165, 495, 0.28, 0.095 * gVol, 0.04, 'sine');
        this.noise(0.28, 'bandpass', 480, 2600, 0.068 * gVol, 1.4, 0.02);
        this.chimeSeq([392, 523, 659, 784, 1047, 1319], 0.04, 0.28, 0.072 * gVol, 0.06, 0.32);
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
