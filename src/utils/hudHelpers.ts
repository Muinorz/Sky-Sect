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

export function checkIsLandscapeBlocked(): boolean {
  if (typeof window === 'undefined') return false;
  const isLandscape = window.matchMedia('(orientation: landscape)').matches;
  if (!isLandscape) return false;
  const isTouch = window.matchMedia('(pointer: coarse)').matches;
  const isShort = window.innerHeight <= 520;
  return isTouch || isShort;
}

export function enterAppFullscreen(): void {
  const el = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
    mozRequestFullScreen?: () => Promise<void> | void;
    msRequestFullscreen?: () => Promise<void> | void;
  };
  try {
    if (el.requestFullscreen) {
      Promise.resolve(el.requestFullscreen())
        .then(() => lockPortraitOrientation())
        .catch(() => {});
    } else if (el.webkitRequestFullscreen) {
      Promise.resolve(el.webkitRequestFullscreen())
        .then(() => lockPortraitOrientation())
        .catch(() => {});
    } else if (el.mozRequestFullScreen) {
      Promise.resolve(el.mozRequestFullScreen())
        .then(() => lockPortraitOrientation())
        .catch(() => {});
    } else if (el.msRequestFullscreen) {
      Promise.resolve(el.msRequestFullscreen())
        .then(() => lockPortraitOrientation())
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
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (v >= 100_000) return `${(v / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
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
