import type { CombatHudRow } from '../game/engine';

export function getFullscreenElement(): Element | null {
  const doc = document as Document & {
    webkitFullscreenElement?: Element | null;
    mozFullScreenElement?: Element | null;
    msFullscreenElement?: Element | null;
  };
  return (
    document.fullscreenElement ||
    doc.webkitFullscreenElement ||
    doc.mozFullScreenElement ||
    doc.msFullscreenElement ||
    null
  );
}

export function lockLandscapeOrientation(): void {
  try {
    const ori = window.screen?.orientation as
      | (ScreenOrientation & { lock?: (orientation: string) => Promise<void> })
      | undefined;
    if (ori?.lock) {
      Promise.resolve(ori.lock('landscape')).catch(() => {});
    }
  } catch {
    // ignore browsers without screen orientation lock support
  }
}

export function lockPortraitOrientation(): void {
  try {
    const ori = window.screen?.orientation as
      | (ScreenOrientation & { lock?: (orientation: string) => Promise<void> })
      | undefined;
    if (ori?.lock) {
      Promise.resolve(ori.lock('portrait')).catch(() => {});
    }
  } catch {
    // ignore browsers without screen orientation lock support
  }
}

export function unlockScreenOrientation(): void {
  try {
    const ori = window.screen?.orientation as
      | (ScreenOrientation & { unlock?: () => void })
      | undefined;
    if (ori?.unlock) {
      ori.unlock();
    }
  } catch {
    // ignore
  }
}

export function checkIsLandscapeBlocked(): boolean {
  return false;
}

export function enterAppFullscreen(preferOrientation: 'landscape' | 'portrait' | 'any' = 'any'): void {
  const el = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
    mozRequestFullScreen?: () => Promise<void> | void;
    msRequestFullscreen?: () => Promise<void> | void;
  };
  const applyOrientation = () => {
    if (preferOrientation === 'landscape') lockLandscapeOrientation();
    else if (preferOrientation === 'portrait') lockPortraitOrientation();
  };
  try {
    if (el.requestFullscreen) {
      Promise.resolve(el.requestFullscreen())
        .then(applyOrientation)
        .catch(() => {});
    } else if (el.webkitRequestFullscreen) {
      Promise.resolve(el.webkitRequestFullscreen())
        .then(applyOrientation)
        .catch(() => {});
    } else if (el.mozRequestFullScreen) {
      Promise.resolve(el.mozRequestFullScreen())
        .then(applyOrientation)
        .catch(() => {});
    } else if (el.msRequestFullscreen) {
      Promise.resolve(el.msRequestFullscreen())
        .then(applyOrientation)
        .catch(() => {});
    }
  } catch {
    // ignore fullscreen restriction errors
  }
}

export function exitAppFullscreen(): void {
  const doc = document as Document & {
    webkitExitFullscreen?: () => Promise<void> | void;
    mozCancelFullScreen?: () => Promise<void> | void;
    msExitFullscreen?: () => Promise<void> | void;
  };
  try {
    if (document.exitFullscreen) {
      Promise.resolve(document.exitFullscreen()).catch(() => {});
    } else if (doc.webkitExitFullscreen) {
      Promise.resolve(doc.webkitExitFullscreen()).catch(() => {});
    } else if (doc.mozCancelFullScreen) {
      Promise.resolve(doc.mozCancelFullScreen()).catch(() => {});
    } else if (doc.msExitFullscreen) {
      Promise.resolve(doc.msExitFullscreen()).catch(() => {});
    }
  } catch {
    // ignore
  }
}

let preManualFullscreen: boolean | null = null;

export function enterManualLandscapeSession(): void {
  if (preManualFullscreen === null) {
    preManualFullscreen = Boolean(getFullscreenElement());
  }
  if (!getFullscreenElement()) {
    enterAppFullscreen('landscape');
  }
  lockLandscapeOrientation();
}

export function exitManualLandscapeSession(): void {
  const wasFsBeforeManual = preManualFullscreen;
  preManualFullscreen = null;
  unlockScreenOrientation();
  if (wasFsBeforeManual === false && getFullscreenElement()) {
    exitAppFullscreen();
  }
}

export function fmtCombatNum(n: number): string {
  const v = Math.max(0, Math.round(n));
  if (v >= 1_000_000_000) return `${(v / 1_000_000_000).toFixed(2).replace(/\.?0+$/, '')}B`;
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(2).replace(/\.?0+$/, '')}M`;
  if (v >= 10_000) return `${(v / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return v.toLocaleString('en');
}

export function fmtShortPower(n: number): string {
  const v = Math.max(0, Math.round(n));
  if (v >= 1_000_000_000) return `${(v / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`;
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(v);
}

export function fmtCompactRes(n: number): string {
  const v = Math.max(0, Math.floor(n));
  if (v >= 1_000_000_000) {
    return `${(Math.floor(v / 100_000_000) / 10).toFixed(1).replace(/\.0$/, '')}B`;
  }
  if (v >= 1_000_000) {
    return `${(Math.floor(v / 100_000) / 10).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (v >= 10_000) {
    return `${(Math.floor(v / 100) / 10).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return v.toLocaleString('en');
}

export function fmtShortHealTime(sec: number): string {
  const t = Math.max(1, Math.ceil(sec));
  if (t < 60) return `${t}วิ`;
  const m = Math.floor(t / 60);
  const s = t % 60;
  if (m < 10 && s > 0) return `${m}น${s}`;
  if (m < 60) return `${m}น`;
  const h = Math.floor(m / 60);
  return `${h}ชม`;
}

export type CombatSortCol = 'default' | 'name' | 'isl' | 'dmg' | 'taken' | 'heal';
export type CombatSortState = { col: CombatSortCol; dir: 'asc' | 'desc' };

function getCombatIslandRank(row: CombatHudRow): number {
  if (row.st === 'raid' && row.isl >= 0) return row.isl * 2 + (row.ko ? 1 : 0);
  if (row.st === 'tower') return 50 + (row.ko ? 1 : 0);
  if (row.st === 'abyss') return 60 + (row.ko ? 1 : 0);
  if (row.st === 'heal') return 100;
  return 200;
}

export function sortCombatHudRows(rows: CombatHudRow[], sort: CombatSortState): CombatHudRow[] {
  if (sort.col === 'default') return rows;
  const mul = sort.dir === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    let diff = 0;
    if (sort.col === 'name') {
      diff = a.name.localeCompare(b.name, 'th');
    } else if (sort.col === 'isl') {
      diff = getCombatIslandRank(a) - getCombatIslandRank(b);
    } else if (sort.col === 'dmg') {
      diff = a.dmg - b.dmg;
    } else if (sort.col === 'taken') {
      diff = a.taken - b.taken;
    } else if (sort.col === 'heal') {
      diff = a.heal - b.heal;
    }
    if (diff !== 0) return diff * mul;
    if (b.dmg !== a.dmg) return b.dmg - a.dmg;
    return a.vsIdx - b.vsIdx;
  });
}

export type ToastTone = 'gold' | 'success' | 'warn' | 'info';
export interface ToastEntry {
  id: number;
  msg: string;
  tone: ToastTone;
}

export function classifyToastTone(msg: string): ToastTone {
  if (/ไม่พอ|ไม่ได้|ยังไม่|ไม่ถูกต้อง|ใหญ่สุด|ถอยทัพ|ต้องมี|สูงสุด|ก่อนจึงจะ|⚠️/.test(msg)) {
    return 'warn';
  }
  if (
    /สำเร็จ|พร้อมแล้ว|ติดตั้งแอป|เวอร์ชั่นล่าสุด|พิชิต|ตาแจ้งเห็นธรรม|ล้มบอส|ร่วมแรงร่วมใจ|แผ่นดินใหม่|✅/.test(
      msg
    )
  ) {
    return 'success';
  }
  if (/คิว|อัปเดต|พบเวอร์ชั่น|บันทึกเนื้อเรื่อง|โหลดเกม|บันทึกเกมแล้ว|คัดลอก|ตรวจหา|เปิดประตูมิติ|🔄|ℹ️/.test(msg)) {
    return 'info';
  }
  return 'gold';
}

const lightInkCache = new Map<string, string>();
const LIGHT_SURFACE_LUM = 0.927; // relative luminance of #f6f7f9

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3 && /^[0-9a-fA-F]{3}$/.test(clean)) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if ((clean.length === 6 || clean.length === 8) && /^[0-9a-fA-F]+$/.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return null;
}

function relLuminance(r: number, g: number, b: number): number {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h / 6, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  ];
}

/**
 * Darkens a bright accent hex color (designed for dark HUDs/3D lights) just enough
 * to guarantee WCAG AA text contrast (>= 4.6:1) against white/off-white modal surfaces.
 */
export function toLightInk(hex?: string | null, fallback = '#374151'): string {
  if (!hex) return fallback;
  const key = hex.trim().toLowerCase();
  const cached = lightInkCache.get(key);
  if (cached) return cached;

  const rgb = parseHexRgb(key);
  if (!rgb) return fallback;

  const contrast = (r: number, g: number, b: number) =>
    (LIGHT_SURFACE_LUM + 0.05) / (relLuminance(r, g, b) + 0.05);

  if (contrast(rgb[0], rgb[1], rgb[2]) >= 4.6) {
    lightInkCache.set(key, hex);
    return hex;
  }

  let [h, s, l] = rgbToHsl(rgb[0], rgb[1], rgb[2]);
  // Slightly enrich warm yellows/golds so they settle into readable ochre instead of olive-gray
  const isYellow = h >= 0.11 && h <= 0.19 && s > 0.25;
  if (isYellow) h = Math.max(0.085, h - 0.035);

  let [r, g, b] = rgb;
  for (let step = 0; step < 32 && l > 0.14; step++) {
    l = Math.max(0.14, l - 0.028);
    if (s > 0.15) s = Math.min(0.88, s + 0.012);
    [r, g, b] = hslToRgb(h, s, l);
    if (contrast(r, g, b) >= 4.6) break;
  }

  const out = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b
    .toString(16)
    .padStart(2, '0')}`;
  lightInkCache.set(key, out);
  return out;
}
