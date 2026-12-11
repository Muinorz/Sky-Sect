export type SfxKey =
  | 'ui'
  | 'hit'
  | 'kill'
  | 'hurt'
  | 'build'
  | 'lvl'
  | 'wave'
  | 'coin'
  | 'note';

export class AudioEngine {
  private ctx: AudioContext | null = null;
  public mvol = 0.5;
  public svol = 0.7;
  public mute = 0;
  private sq: Record<string, number> = {};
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
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AC) this.ctx = new AC();
      } catch {
        // ignore audio init error
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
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
    mus = false
  ): void {
    const a = this.unlock();
    if (!a || this.mute) return;
    const vol = v * (mus ? this.mvol : this.svol);
    if (vol < 0.002) return;
    const o = a.createOscillator();
    const g = a.createGain();
    const t = a.currentTime;
    o.type = ty;
    o.frequency.setValueAtTime(f, t);
    if (sl) o.frequency.exponentialRampToValueAtTime(sl, t + d);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g);
    g.connect(a.destination);
    o.start(t);
    o.stop(t + d + 0.02);
  }

  public sfx(k: SfxKey): void {
    const n = performance.now();
    if (n - (this.sq[k] || 0) < (k === 'hit' ? 70 : 120)) return;
    this.sq[k] = n;
    switch (k) {
      case 'ui':
        this.tone(660, 0.06, 'square', 0.08);
        break;
      case 'hit':
        this.tone(200, 0.08, 'square', 0.1, 90);
        break;
      case 'kill':
        this.tone(520, 0.1, 'triangle', 0.18, 1040);
        break;
      case 'hurt':
        this.tone(150, 0.15, 'sawtooth', 0.12, 60);
        break;
      case 'build':
        this.tone(330, 0.1, 'triangle', 0.2);
        setTimeout(() => this.tone(495, 0.15, 'triangle', 0.2), 90);
        break;
      case 'lvl':
        [523, 659, 784, 1047].forEach((f, i) =>
          setTimeout(() => this.tone(f, 0.18, 'triangle', 0.2), i * 90)
        );
        break;
      case 'wave':
        this.tone(110, 0.5, 'sawtooth', 0.15, 70);
        break;
      case 'coin':
        this.tone(880, 0.08, 'square', 0.1);
        setTimeout(() => this.tone(1320, 0.12, 'square', 0.1), 70);
        break;
      case 'note':
        this.tone(740, 0.1, 'sine', 0.1);
        break;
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
