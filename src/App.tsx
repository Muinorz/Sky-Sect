import { useEffect, useRef, useState, type CSSProperties } from 'react';
import appIconUrl from './assets/images/sky_sect_app_icon_1797142729897.jpg';
import {
  BuildingsModal,
  MasterDetailModal,
  RosterModal,
  type RosterCategory,
} from './components/DiscipleModals';
import { GearModal, type SkinModalTab } from './components/GearModal';
import { LineageAwakenModal } from './components/LineageAwakenModal';
import { ManageModal, SettingsModal } from './components/ManageModal';
import {
  OfflineIndicator,
  PWAInstallButton,
} from './components/PWAInstallButton';
import { CharacterPortrait } from './components/SectArtwork';
import { TowerModal } from './components/TowerModal';
import { CP, fmtMonsterRespawn, RECRUIT_COIN_COST, RSB, STORY } from './game/constants';
import {
  SkySectEngine,
  computeChargeVisual,
  computeHpTickBg,
  type CombatHudRow,
  type HudSnapshot,
} from './game/engine';
import { getSkinCollectionStats } from './game/skins';
import { getTowerFloorConfig } from './game/tower';
import { usePWAInstall } from './hooks/usePWAInstall';
import type { LineageAwakenEvent } from './types/game';

type ActiveModal =
  | null
  | { type: 'roster'; category?: RosterCategory; focusVsIdx?: number }
  | { type: 'master' }
  | { type: 'buildings' }
  | {
      type: 'gear';
      initialFocusLn?: number | null;
      initialTab?: SkinModalTab;
      returnToDisciple?: number;
    }
  | { type: 'manage'; initialTab?: number }
  | { type: 'tower' }
  | { type: 'settings' }
  | { type: 'howToPlay' }
  | { type: 'story' }
  | { type: 'victory' };

function getFullscreenElement(): Element | null {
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

function lockPortraitOrientation(): void {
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

function checkIsLandscapeBlocked(): boolean {
  if (typeof window === 'undefined') return false;
  const isLandscape = window.matchMedia('(orientation: landscape)').matches;
  if (!isLandscape) return false;
  const isTouch = window.matchMedia('(pointer: coarse)').matches;
  const isShort = window.innerHeight <= 520;
  return isTouch || isShort;
}

function enterAppFullscreen(): void {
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

function exitAppFullscreen(): void {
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

function fmtCombatNum(n: number): string {
  const v = Math.max(0, Math.round(n));
  if (v >= 1_000_000_000) return `${(v / 1_000_000_000).toFixed(2).replace(/\.?0+$/, '')}B`;
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(2).replace(/\.?0+$/, '')}M`;
  if (v >= 10_000) return `${(v / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return v.toLocaleString('en');
}

function fmtShortPower(n: number): string {
  const v = Math.max(0, Math.round(n));
  if (v >= 1_000_000_000) return `${(v / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`;
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(v);
}

function fmtShortHealTime(sec: number): string {
  const t = Math.max(1, Math.ceil(sec));
  if (t < 60) return `${t}วิ`;
  const m = Math.floor(t / 60);
  const s = t % 60;
  if (m < 10 && s > 0) return `${m}น${s}`;
  if (m < 60) return `${m}น`;
  const h = Math.floor(m / 60);
  return `${h}ชม`;
}

type CombatSortCol = 'default' | 'name' | 'isl' | 'dmg' | 'taken' | 'heal';
type CombatSortState = { col: CombatSortCol; dir: 'asc' | 'desc' };

function getCombatIslandRank(row: CombatHudRow): number {
  if (row.st === 'raid' && row.isl >= 0) return row.isl * 2 + (row.ko ? 1 : 0);
  if (row.st === 'heal') return 100;
  return 200;
}

function sortCombatHudRows(rows: CombatHudRow[], sort: CombatSortState): CombatHudRow[] {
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

type ToastTone = 'gold' | 'success' | 'warn' | 'info';
interface ToastEntry {
  id: number;
  msg: string;
  tone: ToastTone;
}

function classifyToastTone(msg: string): ToastTone {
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

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const spRef = useRef<HTMLDivElement | null>(null);
  const topRef = useRef<HTMLDivElement | null>(null);
  const followBarRef = useRef<HTMLDivElement | null>(null);
  const zoneSwitchRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SkySectEngine | null>(null);
  const justExitedFsRef = useRef(0);

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const [modal, setModal] = useState<ActiveModal>(null);
  const [storyPage, setStoryPage] = useState(0);
  const [homeVisible, setHomeVisible] = useState(true);
  const [hudLTop, setHudLTop] = useState(64);
  const [spHeightPx, setSpHeightPx] = useState(72);
  const [svfBottomPx, setSvfBottomPx] = useState(90);
  const [isFullscreen, setIsFullscreen] = useState(() => !!getFullscreenElement());
  const { isInstalled } = usePWAInstall();
  const [isLandscapeBlocked, setIsLandscapeBlocked] = useState(() => checkIsLandscapeBlocked());
  const [combatOpen, setCombatOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth > 960 : true
  );
  const [lineageExpanded, setLineageExpanded] = useState(false);
  const [combatSort, setCombatSort] = useState<CombatSortState>({ col: 'default', dir: 'desc' });
  const [followSkillKey, setFollowSkillKey] = useState<string | null>(null);
  const [lineageQueue, setLineageQueue] = useState<LineageAwakenEvent[]>([]);
  const [engineSession, setEngineSession] = useState(0);
  const [engineError, setEngineError] = useState<string | null>(null);
  const [, setUiTick] = useState(0);

  const toastTimersRef = useRef<Map<number, number>>(new Map());
  const toastSeqRef = useRef(1);
  const lastFsAttemptRef = useRef(0);
  const prevTowerPhaseRef = useRef<HudSnapshot['towerPhase']>('idle');
  const prevLandscapeBlockedRef = useRef(false);

  const dismissToast = (id: number) => {
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  };

  const pushToast = (rawMsg: string) => {
    const msg = rawMsg.trim();
    if (!msg) return;
    const id = toastSeqRef.current++;
    const tone = classifyToastTone(msg);
    setToasts((prev) => {
      const deduped: ToastEntry[] = [];
      for (const item of prev) {
        if (item.msg === msg) {
          const oldTimer = toastTimersRef.current.get(item.id);
          if (oldTimer) {
            window.clearTimeout(oldTimer);
            toastTimersRef.current.delete(item.id);
          }
        } else {
          deduped.push(item);
        }
      }
      const next = [...deduped, { id, msg, tone }];
      if (next.length > 3) {
        const dropped = next.slice(0, next.length - 3);
        for (const oldItem of dropped) {
          const oldTimer = toastTimersRef.current.get(oldItem.id);
          if (oldTimer) {
            window.clearTimeout(oldTimer);
            toastTimersRef.current.delete(oldItem.id);
          }
        }
        return next.slice(-3);
      }
      return next;
    });
    const timer = window.setTimeout(() => {
      toastTimersRef.current.delete(id);
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3400);
    toastTimersRef.current.set(id, timer);
  };

  useEffect(() => {
    const syncOrientation = () => {
      setIsLandscapeBlocked(checkIsLandscapeBlocked());
      if (isInstalled || getFullscreenElement()) {
        lockPortraitOrientation();
      }
    };
    const syncFs = () => {
      const fs = !!getFullscreenElement();
      setIsFullscreen(fs);
      if (fs) lockPortraitOrientation();
    };
    syncOrientation();

    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
    document.addEventListener('mozfullscreenchange', syncFs);
    window.addEventListener('resize', syncOrientation);
    window.addEventListener('orientationchange', syncOrientation);

    const handleGestureAudioAndFullscreen = (ev: Event) => {
      const target = ev.target as HTMLElement | null;
      const eng = engineRef.current;
      if (eng) {
        eng.audio.unlock();
        if (target?.closest?.('button:not(:disabled), [role="button"]:not([aria-disabled="true"]), select')) {
          eng.audio.sfx('ui', { vol: 0.75 });
        }
      }
      if (isInstalled) {
        lockPortraitOrientation();
      }
      if (!getFullscreenElement()) {
        const now = Date.now();
        const skipFs = !!target?.closest?.('[data-fs-toggle="1"], [data-pwa-install="1"], input, textarea, select, option');
        if (!skipFs && now - justExitedFsRef.current > 600 && now - lastFsAttemptRef.current > 350) {
          lastFsAttemptRef.current = now;
          enterAppFullscreen();
        }
      }
    };

    window.addEventListener('click', handleGestureAudioAndFullscreen, true);

    return () => {
      document.removeEventListener('fullscreenchange', syncFs);
      document.removeEventListener('webkitfullscreenchange', syncFs);
      document.removeEventListener('mozfullscreenchange', syncFs);
      window.removeEventListener('resize', syncOrientation);
      window.removeEventListener('orientationchange', syncOrientation);
      window.removeEventListener('click', handleGestureAudioAndFullscreen, true);
    };
  }, [isInstalled]);

  useEffect(() => {
    const wasBlocked = prevLandscapeBlockedRef.current;
    prevLandscapeBlockedRef.current = isLandscapeBlocked;
    const eng = engineRef.current;
    if (!eng) return;
    if (isLandscapeBlocked) {
      eng.pz = true;
    } else if (wasBlocked && !modal && !homeVisible) {
      eng.resumeFromModal();
    }
  }, [isLandscapeBlocked, modal, homeVisible]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    setEngineError(null);

    let eng: SkySectEngine | null = null;
    try {
      eng = new SkySectEngine(el, {
        onHud: (snap) => {
          setHud(snap);
        },
        onToast: (msg) => {
          pushToast(msg);
        },
        onVictory: () => {
          setModal({ type: 'victory' });
        },
        onTicker: () => {},
        onSelectActor: (actor) => {
          if (actor.kind === 'disciple') {
            setModal({ type: 'roster', category: 'all', focusVsIdx: actor.vsIdx });
          } else {
            setModal({ type: 'master' });
          }
        },
        onLineageAwakened: (evt) => {
          setLineageQueue((prev) => [...prev, evt]);
        },
        onOpenTower: () => {
          setModal({ type: 'tower' });
        },
      });
      engineRef.current = eng;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ไม่สามารถเริ่มเกม 3D ได้';
      setHud((prev) => (prev ? { ...prev, run: false } : null));
      setEngineError(msg);
    }

    return () => {
      for (const timer of toastTimersRef.current.values()) {
        window.clearTimeout(timer);
      }
      toastTimersRef.current.clear();
      eng?.dispose();
      engineRef.current = null;
    };
  }, [engineSession]);

  const isRunning = !engineError && !homeVisible && !!hud?.run;
  const hasFollowedActorBar = Boolean(hud?.followedActor && !modal);
  useEffect(() => {
    if (!isRunning) return;
    const syncHeights = () => {
      const vh = window.innerHeight;
      let baseSpBottom = spHeightPx + 20;
      if (spRef.current) {
        const h = spRef.current.offsetHeight || 72;
        const rect = spRef.current.getBoundingClientRect();
        engineRef.current?.setSpHeight(h);
        setSpHeightPx(h);
        baseSpBottom = rect.top > 0 ? Math.max(h + 12, vh - rect.top) : h + 18;
      }
      if (topRef.current) {
        const rect = topRef.current.getBoundingClientRect();
        const topBottom =
          rect.bottom > 0 ? Math.ceil(rect.bottom) : (topRef.current.offsetHeight || 48) + 10;
        setHudLTop(topBottom + 8);
      }
      let nextSvfBottom = baseSpBottom + 10;
      if (window.innerWidth <= 620 && zoneSwitchRef.current) {
        const zRect = zoneSwitchRef.current.getBoundingClientRect();
        if (zRect.top > 0) {
          nextSvfBottom = Math.max(nextSvfBottom, Math.ceil(vh - zRect.top) + 8);
        }
      }
      if (followBarRef.current) {
        const fbRect = followBarRef.current.getBoundingClientRect();
        const popEl = followBarRef.current.querySelector('.followSkillPop');
        const popTop = popEl ? popEl.getBoundingClientRect().top : fbRect.top;
        const effectiveTop = fbRect.top > 0 ? Math.min(fbRect.top, popTop > 0 ? popTop : fbRect.top) : 0;
        if (effectiveTop > 0) {
          nextSvfBottom = Math.max(nextSvfBottom, Math.ceil(vh - effectiveTop) + 8);
        }
      }
      setSvfBottomPx(nextSvfBottom);
    };
    syncHeights();
    const ro = new ResizeObserver(syncHeights);
    if (spRef.current) ro.observe(spRef.current);
    if (topRef.current) ro.observe(topRef.current);
    if (zoneSwitchRef.current) ro.observe(zoneSwitchRef.current);
    if (followBarRef.current) ro.observe(followBarRef.current);
    window.addEventListener('resize', syncHeights);
    document.addEventListener('fullscreenchange', syncHeights);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', syncHeights);
      document.removeEventListener('fullscreenchange', syncHeights);
    };
  }, [isRunning, hasFollowedActorBar, followSkillKey, spHeightPx, hud?.pendingRecruits, hud?.eliteCap]);

  const engine = engineRef.current;

  useEffect(() => {
    engineRef.current?.setModalOpen(Boolean(modal));
    if (modal) setFollowSkillKey(null);
  }, [modal]);

  const followedActorId = hud?.followedActor
    ? `${hud.followedActor.kind}:${hud.followedActor.vsIdx ?? 'm'}`
    : '';
  useEffect(() => {
    setFollowSkillKey(null);
  }, [followedActorId]);

  useEffect(() => {
    if (!followSkillKey) return;
    const handleOutside = (ev: PointerEvent) => {
      const target = ev.target as HTMLElement | null;
      if (target?.closest?.('#followBar')) return;
      setFollowSkillKey(null);
    };
    window.addEventListener('pointerdown', handleOutside);
    return () => window.removeEventListener('pointerdown', handleOutside);
  }, [followSkillKey]);

  const curTowerPhase = hud?.towerPhase ?? 'idle';
  const curTowerAuto = !!hud?.towerAutoClimb;
  const curTowerEndReason = hud?.towerEndReason;
  useEffect(() => {
    const prev = prevTowerPhaseRef.current;
    prevTowerPhaseRef.current = curTowerPhase;
    if (!isRunning || homeVisible || modal) return;
    if (
      (prev === 'entering' || prev === 'fighting' || prev === 'clear_wait' || prev === 'blessing') &&
      curTowerPhase === 'summary' &&
      curTowerEndReason === 'retreat'
    ) {
      setModal({ type: 'tower' });
    } else if ((prev === 'fighting' || prev === 'clear_wait') && curTowerPhase === 'blessing' && !curTowerAuto) {
      setModal({ type: 'tower' });
    }
  }, [curTowerPhase, curTowerAuto, curTowerEndReason, isRunning, homeVisible, modal]);

  const forceRefresh = () => setUiTick((t) => t + 1);

  const closeModal = (resume = true) => {
    setModal(null);
    if (resume && engine) engine.resumeFromModal();
  };

  const openModal = (next: ActiveModal, pause = false) => {
    if (pause && engine) engine.pz = true;
    setModal(next);
  };

  const toggleFullscreen = () => {
    if (!getFullscreenElement()) {
      enterAppFullscreen();
    } else {
      justExitedFsRef.current = Date.now();
      exitAppFullscreen();
    }
  };

  const handleCombatSort = (col: Exclude<CombatSortCol, 'default'>) => {
    const primaryDir: 'asc' | 'desc' = col === 'name' || col === 'isl' ? 'asc' : 'desc';
    setCombatSort((prev) => {
      if (prev.col !== col) return { col, dir: primaryDir };
      if (prev.dir === primaryDir) return { col, dir: primaryDir === 'asc' ? 'desc' : 'asc' };
      return { col: 'default', dir: 'desc' };
    });
  };

  const sortedCombatRows = hud?.combatRows ? sortCombatHudRows(hud.combatRows, combatSort) : [];

  const skinStats = engine ? getSkinCollectionStats(engine.getSkinState()) : null;
  const recruitQueue = engine?.sect.q ?? 0;
  const pillReadyCount = engine
    ? engine.sect
        .el_()
        .filter(
          (v) =>
            v.sx &&
            v.sx.t < 4 &&
            v.sx.lv >= (CP[v.sx.t] ?? 1e9) &&
            engine.gems >= engine.sect.pc(v.sx)
        ).length
    : 0;
  const rosterBadgeCount = recruitQueue + pillReadyCount;
  const bossZone = engine && hud ? engine.sect.IS[hud.zoneIdx] : null;
  const bossEntry = engine && hud ? engine.sect.bossHP[hud.zoneIdx]?.[0] : null;
  const bossMax = bossZone && engine && hud ? bossZone.hp * engine.sect.st.m[hud.zoneIdx] : 1;
  const bossHp = bossEntry ? Math.max(0, Math.ceil(bossEntry.hp)) : 0;
  const bossPct = bossEntry ? Math.max(0, (bossEntry.hp / Math.max(1, bossMax)) * 100) : 0;
  const bossRespawnTotal = hud ? RSB[Math.min(hud.zoneIdx, 3)] || 45 : 45;
  const bossRespawnPct =
    bossEntry && bossEntry.hp <= 0
      ? Math.max(0, Math.min(100, ((bossRespawnTotal - bossEntry.rs) / bossRespawnTotal) * 100))
      : 0;

  const renderNotifStack = (inSubHud: boolean) => {
    const showSystemBanners = !modal;
    const hasToasts = toasts.length > 0;
    return (
      <div
        id="notifRail"
        className={inSubHud ? 'isSubHud' : modal ? 'isModalTop' : 'isHomeTop'}
        role="region"
        aria-label="การแจ้งเตือน"
      >
        {showSystemBanners && <OfflineIndicator />}
        {hasToasts && (
          <div className="notifToastList" role="status" aria-live="polite">
            {toasts.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`notifToast is-${item.tone}`}
                title="แตะเพื่อปิดการแจ้งเตือน"
                onClick={() => dismissToast(item.id)}
              >
                <span className="notifToastMsg">{item.msg}</span>
                <span className="notifToastDismiss" aria-hidden="true">
                  ✕
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <main className="fixed inset-0 overflow-hidden">
      {/* Dedicated WebGL Mount Container */}
      <div ref={mountRef} className="fixed inset-0" />

      {/* Engine Init Fallback Overlay */}
      {engineError && (
        <div id="home" className="isError">
          <div className="homeCrest">
            <img src={appIconUrl} alt="ตราสำนักเซียนลอยฟ้า" />
          </div>
          <h1>สำนักเซียนลอยฟ้า</h1>
          <div className="sub">ไม่สามารถเปิดระบบแสดงผล 3D ได้ในขณะนี้ ({engineError})</div>
          <div className="hb">
            <button
              type="button"
              className="go isPrimary"
              onClick={() => setEngineSession((s) => s + 1)}
            >
              <span className="goMain">
                <span className="goIc" aria-hidden="true">↻</span>
                <span>ลองใหม่อีกครั้ง</span>
              </span>
            </button>
            <button
              type="button"
              className="go sec isFull"
              onClick={() => {
                try {
                  localStorage.removeItem('skyisl_save');
                } catch {
                  // ignore
                }
                setEngineSession((s) => s + 1);
              }}
            >
              <span className="goIc" aria-hidden="true">🗑</span>
              <span>ล้างเซฟแล้วเริ่มใหม่</span>
            </button>
          </div>
        </div>
      )}

      {/* Home Overlay */}
      {!engineError && homeVisible && hud && (
        <div id="home">
          <div className="homeCrest">
            <img src={appIconUrl} alt="ตราสำนักเซียนลอยฟ้า" />
          </div>
          <h1>สำนักเซียนลอยฟ้า</h1>
          <p className="sub">สร้างสำนักเหนือเมฆ · ปลุกสายพลัง · พิชิตหมู่เกาะอสูร</p>

          <div className="hb">
            {hud.saveExists ? (
              <>
                <button
                  type="button"
                  className="go isPrimary"
                  onClick={() => {
                    setHomeVisible(false);
                    engine?.continueSavedGame();
                  }}
                >
                  <span className="goMain">
                    <span className="goIc" aria-hidden="true">▶</span>
                    <span>เล่นต่อ</span>
                  </span>
                  {hud.saveSummary && <span className="goMeta">{hud.saveSummary}</span>}
                </button>
                <div className="homeSubRow">
                  <button
                    type="button"
                    className="go sec"
                    onClick={() => {
                      setModal(null);
                      setLineageQueue([]);
                      setHomeVisible(false);
                      engine?.startNewGame();
                    }}
                  >
                    <span className="goIc" aria-hidden="true">↺</span>
                    <span>เริ่มใหม่</span>
                  </button>
                  <button
                    type="button"
                    className="go sec"
                    onClick={() => setModal({ type: 'howToPlay' })}
                  >
                    <span className="goIc" aria-hidden="true">?</span>
                    <span>วิธีเล่น</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="go isPrimary"
                  onClick={() => {
                    setModal(null);
                    setLineageQueue([]);
                    setHomeVisible(false);
                    engine?.startNewGame();
                  }}
                >
                  <span className="goMain">
                    <span className="goIc" aria-hidden="true">▶</span>
                    <span>เริ่มสร้างสำนัก</span>
                  </span>
                </button>
                <button
                  type="button"
                  className="go sec isFull"
                  onClick={() => setModal({ type: 'howToPlay' })}
                >
                  <span className="goIc" aria-hidden="true">?</span>
                  <span>วิธีเล่น</span>
                </button>
              </>
            )}
            <PWAInstallButton
              variant="home"
              onInstalled={() => engine?.toast('ติดตั้งแอปลงเครื่องแล้ว!')}
            />
          </div>
          {!isFullscreen && !isInstalled && (
            <div className="fsHint">แตะที่หน้าจอเพื่อเข้าสู่โหมดเต็มจอ</div>
          )}
        </div>
      )}

      {/* Active HUD */}
      {!engineError && !homeVisible && hud && hud.run && (
        <>
          <div id="top" ref={topRef}>
            <div
              className="pan bar isClickable"
              role="button"
              tabIndex={0}
              title={`ความจุคลัง ${hud.capR} · แตะเพื่อเปิดหอคลังโบราณ & จัดการทรัพยากร`}
              onClick={() => openModal({ type: 'manage', initialTab: 1 })}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  openModal({ type: 'manage', initialTab: 1 });
                }
              }}
            >
              <span className="era">{hud.eraText}</span>
              <span className="g" title="เหรียญสำนัก">
                🪙 <b>{Math.floor(hud.gems).toLocaleString('en')}</b>
              </span>
              <span className="r" title={`ไม้ ${hud.wood}/${hud.capR}`}>
                🪵 <b>{hud.wood}</b>
                <span className="cap">/{hud.capR}</span>
              </span>
              <span className="s" title={`หิน ${hud.stone}/${hud.capR}`}>
                🪨 <b>{hud.stone}</b>
                <span className="cap">/{hud.capR}</span>
              </span>
              <span className="d" title={`ดิน ${hud.dirt}/${hud.capR}`}>
                🟤 <b>{hud.dirt}</b>
                <span className="cap">/{hud.capR}</span>
              </span>
              <span className="w" title={`น้ำ ${hud.water}/${hud.capR}`}>
                💧 <b>{hud.water}</b>
                <span className="cap">/{hud.capR}</span>
              </span>
              <span className="f" title="เสบียงอาหาร">
                🌾 <b>{hud.food}</b>
              </span>
              <span className="e" title="แก่นอสูร">
                🔮 <b>{Math.floor(engine?.sect.st.es ?? 0)}</b>
              </span>
            </div>

            <div className="topActions">
              <button
                type="button"
                id="topStory"
                className={`pan topIconBtn topStoryBtn${hud.unreadStoryCount > 0 ? ' hasUnread' : ''}`}
                title="บันทึกเนื้อเรื่องสำนัก"
                aria-label="บันทึกเนื้อเรื่องสำนัก"
                onClick={() => {
                  engine?.markStoriesRead();
                  const count = engine?.getUnlockedStoryKeys().length ?? 0;
                  setStoryPage(Math.max(0, count - 1));
                  openModal({ type: 'story' });
                }}
              >
                <span>📜</span>
                {hud.unreadStoryCount > 0 && (
                  <span className="topStoryBadge">{hud.unreadStoryCount}</span>
                )}
              </button>
              <button
                type="button"
                id="topCfg"
                className="pan topIconBtn"
                title="ตั้งค่า & ระบบเกม"
                aria-label="ตั้งค่าและระบบเกม"
                onClick={() => openModal({ type: 'settings' }, true)}
              >
                ⚙️
              </button>
            </div>
          </div>

          {/* Sub-HUD Row: Left Combat Status Table + Center Live Arena/Boss & Notif Rail + Right Ceremony Dock */}
          <div
            id="subHud"
            className={combatOpen || lineageExpanded ? 'hasExpandedSide' : ''}
            style={{ top: `${hudLTop}px` }}
          >
            <div id="hudL" className={!combatOpen ? 'isCollapsed' : ''}>
              {hud.combatRows.length > 0 && (
                <div id="combatHud" className={`pan${!combatOpen ? ' isCollapsed' : ''}`}>
                  <div className="combatHudHead">
                    <button
                      type="button"
                      className="combatHudToggle"
                      title={combatOpen ? 'ย่อหน้าต่างสถานะต่อสู้' : 'ขยายหน้าต่างสถานะต่อสู้'}
                      onClick={() => setCombatOpen((v) => !v)}
                    >
                      <span>⚔️ สถานะต่อสู้</span>
                      <span className="combatHudCount">
                        {hud.combatRows.filter((r) => r.st === 'raid' || r.st === 'tower').length}/{hud.combatRows.length}
                      </span>
                      <span className="combatHudArrow">{combatOpen ? '▾' : '▸'}</span>
                    </button>
                    {combatOpen && (
                      <button
                        type="button"
                        className="combatHudReset"
                        title="รีเซ็ตตัวเลขดาเมจ / รับดาเมจ / รักษา"
                        onClick={() => engine?.resetCombatStats()}
                      >
                        ↺
                      </button>
                    )}
                  </div>

                  {combatOpen && (
                    <div className="combatHudBody">
                      <table className="combatHudTable">
                        <thead>
                          <tr>
                            <th
                              className="chColName"
                              aria-sort={
                                combatSort.col === 'name'
                                  ? combatSort.dir === 'asc'
                                    ? 'ascending'
                                    : 'descending'
                                  : 'none'
                              }
                            >
                              <button
                                type="button"
                                className={`chSortBtn${combatSort.col === 'name' ? ' isActive' : ''}`}
                                title="เรียงตามชื่อศิษย์"
                                onClick={() => handleCombatSort('name')}
                              >
                                <span>ศิษย์</span>
                                {combatSort.col === 'name' && (
                                  <span className="chSortArrow" aria-hidden="true">
                                    {combatSort.dir === 'asc' ? '▴' : '▾'}
                                  </span>
                                )}
                              </button>
                            </th>
                            <th
                              className="chColIsl"
                              aria-sort={
                                combatSort.col === 'isl'
                                  ? combatSort.dir === 'asc'
                                    ? 'ascending'
                                    : 'descending'
                                  : 'none'
                              }
                            >
                              <button
                                type="button"
                                className={`chSortBtn${combatSort.col === 'isl' ? ' isActive' : ''}`}
                                title="เรียงตามสถานะ / เกาะ"
                                onClick={() => handleCombatSort('isl')}
                              >
                                <span>เกาะ</span>
                                {combatSort.col === 'isl' && (
                                  <span className="chSortArrow" aria-hidden="true">
                                    {combatSort.dir === 'asc' ? '▴' : '▾'}
                                  </span>
                                )}
                              </button>
                            </th>
                            <th
                              className="chColNum"
                              aria-sort={
                                combatSort.col === 'dmg'
                                  ? combatSort.dir === 'asc'
                                    ? 'ascending'
                                    : 'descending'
                                  : 'none'
                              }
                            >
                              <button
                                type="button"
                                className={`chSortBtn${combatSort.col === 'dmg' ? ' isActive' : ''}`}
                                title="เรียงตามดาเมจรวม"
                                onClick={() => handleCombatSort('dmg')}
                              >
                                {combatSort.col === 'dmg' && (
                                  <span className="chSortArrow" aria-hidden="true">
                                    {combatSort.dir === 'asc' ? '▴' : '▾'}
                                  </span>
                                )}
                                <span>ดาเมจ</span>
                              </button>
                            </th>
                            <th
                              className="chColNum"
                              aria-sort={
                                combatSort.col === 'taken'
                                  ? combatSort.dir === 'asc'
                                    ? 'ascending'
                                    : 'descending'
                                  : 'none'
                              }
                            >
                              <button
                                type="button"
                                className={`chSortBtn${combatSort.col === 'taken' ? ' isActive' : ''}`}
                                title="เรียงตามดาเมจที่ได้รับ"
                                onClick={() => handleCombatSort('taken')}
                              >
                                {combatSort.col === 'taken' && (
                                  <span className="chSortArrow" aria-hidden="true">
                                    {combatSort.dir === 'asc' ? '▴' : '▾'}
                                  </span>
                                )}
                                <span>รับ</span>
                              </button>
                            </th>
                            <th
                              className="chColNum"
                              aria-sort={
                                combatSort.col === 'heal'
                                  ? combatSort.dir === 'asc'
                                    ? 'ascending'
                                    : 'descending'
                                  : 'none'
                              }
                            >
                              <button
                                type="button"
                                className={`chSortBtn${combatSort.col === 'heal' ? ' isActive' : ''}`}
                                title="เรียงตามการรักษา"
                                onClick={() => handleCombatSort('heal')}
                              >
                                {combatSort.col === 'heal' && (
                                  <span className="chSortArrow" aria-hidden="true">
                                    {combatSort.dir === 'asc' ? '▴' : '▾'}
                                  </span>
                                )}
                                <span>รักษา</span>
                              </button>
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {sortedCombatRows.map((r) => (
                            <tr
                              key={r.vsIdx}
                              role="button"
                              tabIndex={0}
                              className={`combatHudRow${r.isFollowed ? ' isFollowed' : ''}${
                                r.st === 'raid' || r.st === 'tower' ? ' isRaid' : ''
                              }${r.ko ? ' isKo' : ''}`}
                              title="แตะเพื่อติดตามกล้องศิษย์คนนี้"
                              onClick={() => engine?.toggleFollowDisciple(r.vsIdx)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  engine?.toggleFollowDisciple(r.vsIdx);
                                }
                              }}
                            >
                              <td className="chColName">
                                <div className="chPersonCell">
                                  <span className="chPortrait" style={{ borderColor: r.color }}>
                                    <CharacterPortrait
                                      kind="disciple"
                                      disciple={engine?.world.vs[r.vsIdx]?.sx}
                                      vsIdx={r.vsIdx}
                                      ln={r.ln}
                                      accentColor={r.color}
                                      alt={r.name}
                                    />
                                  </span>
                                  <div className="chNameWrap">
                                    <div
                                      className={`chHpBg${r.hpPct <= 30 ? ' isLow' : r.hpPct <= 60 ? ' isMid' : ''}`}
                                      style={{ width: `${r.hpPct}%` }}
                                    />
                                    <span className="chNameLine">
                                      <span className="chIcon">{r.icon}</span>
                                      <span className="chName" style={{ color: r.color }}>
                                        {r.name}
                                      </span>
                                      {r.isFollowed && (
                                        <span className="chFollowPin" title="กำลังติดตามกล้อง">
                                          👁️
                                        </span>
                                      )}
                                    </span>
                                    <span className="chMetaLine">
                                      <span className="chLvTag">Lv.{r.lv}</span>
                                      <span className="chCpTag">⚔️{fmtShortPower(r.cp)}</span>
                                      {r.st === 'heal' && r.healRemSec != null && r.healRemSec > 0 && (
                                        <span className="chHealTime">
                                          💚{fmtShortHealTime(r.healRemSec)}
                                        </span>
                                      )}
                                    </span>
                                  </div>
                                </div>
                              </td>
                              <td className="chColIsl" title={r.islandTitle}>
                                <span
                                  className={`chIslTag${
                                    r.st === 'raid' || r.st === 'tower'
                                      ? r.ko
                                        ? ' isKo'
                                        : ' isRaid'
                                      : r.st === 'heal'
                                      ? ' isHeal'
                                      : ''
                                  }`}
                                >
                                  {r.islandLabel}
                                </span>
                              </td>
                              <td className="chColNum isDmg" title={Math.round(r.dmg).toLocaleString('en')}>
                                {fmtCombatNum(r.dmg)}
                              </td>
                              <td className="chColNum isTaken" title={Math.round(r.taken).toLocaleString('en')}>
                                {fmtCombatNum(r.taken)}
                              </td>
                              <td className="chColNum isHeal" title={Math.round(r.heal).toLocaleString('en')}>
                                {fmtCombatNum(r.heal)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="subHudCenter">
              {hud.viewIsl === 2 && hud.towerActive && !modal && engine && (() => {
                const twRun = engine.sect.towerRun;
                const floorCfg = getTowerFloorConfig(twRun.currentFloor);
                const timeLeft = Math.max(0, twRun.floorDuration - twRun.floorElapsed);
                const timePct = Math.max(
                  0,
                  Math.min(100, (timeLeft / Math.max(1, twRun.floorDuration)) * 100)
                );
                const partyAlive = twRun.party.filter((p) => !p.ko).length;
                const enemiesAlive = twRun.enemies.filter((e) => e.hp > 0).length;
                const partyHpCur = twRun.party.reduce((s, p) => s + Math.max(0, p.hp), 0);
                const partyHpMax = Math.max(
                  1,
                  twRun.party.reduce((s, p) => s + Math.max(1, p.maxHp), 0)
                );
                const enemyHpCur = twRun.enemies.reduce((s, e) => s + Math.max(0, e.hp), 0);
                const enemyHpMax = Math.max(
                  1,
                  twRun.enemies.reduce((s, e) => s + Math.max(1, e.maxHp), 0)
                );
                const partyPct = Math.max(0, Math.min(100, (partyHpCur / partyHpMax) * 100));
                const enemyPct = Math.max(0, Math.min(100, (enemyHpCur / enemyHpMax) * 100));

                return (
                  <div id="towerLiveHud" className="pan">
                    <div className="tlhHead">
                      <div className="tlhTitle">
                        <span>🏝️ เกาะนิรันดร์</span>
                        <b>ด่าน {twRun.currentFloor}</b>
                        <span className="tlhRealm" style={{ color: floorCfg.realm.color }}>
                          {floorCfg.realm.icon} {floorCfg.realm.name}
                        </span>
                      </div>
                      <span className={`tlhTime${twRun.phase === 'fighting' && timeLeft <= 7 ? ' isLow' : ''}`}>
                        {twRun.phase === 'entering'
                          ? '🌀 รวมพลเข้าลาน...'
                          : twRun.phase === 'clear_wait'
                          ? `🧘 พัก ${twRun.clearWaitTimer.toFixed(1)}วิ`
                          : `⏱ ${timeLeft.toFixed(1)}วิ`}
                      </span>
                    </div>

                    <div className="tlhTimerTrack">
                      <div
                        className={`tlhTimerFill${twRun.phase === 'fighting' && timeLeft <= 7 ? ' isLow' : ''}`}
                        style={{
                          width: `${
                            twRun.phase === 'entering'
                              ? 100
                              : twRun.phase === 'clear_wait'
                              ? Math.max(0, Math.min(100, (twRun.clearWaitTimer / 3) * 100))
                              : timePct
                          }%`,
                        }}
                      />
                    </div>

                    <div className="tlhBars">
                      <div className="tlhBarCol">
                        <div className="tlhBarMeta">
                          <span>⚔️ ศิษย์ {partyAlive}/{twRun.party.length}</span>
                          <span>{Math.round(partyPct)}%</span>
                        </div>
                        <div className="tlhTrack">
                          <div className="tlhFill isParty" style={{ width: `${partyPct}%` }} />
                        </div>
                      </div>
                      <div className="tlhBarCol">
                        <div className="tlhBarMeta">
                          <span>👹 ศัตรู {enemiesAlive}/{twRun.enemies.length}</span>
                          <span>{Math.round(enemyPct)}%</span>
                        </div>
                        <div className="tlhTrack">
                          <div className="tlhFill isEnemy" style={{ width: `${enemyPct}%` }} />
                        </div>
                      </div>
                    </div>

                    <div className="tlhActions">
                      {twRun.phase === 'blessing' && (
                        <button
                          type="button"
                          className="tlhBtn isBlessing"
                          onClick={() => openModal({ type: 'tower' })}
                        >
                          🌟 เลือกพร!
                        </button>
                      )}
                      <button
                        type="button"
                        className="tlhBtn"
                        title="สลับมุมมองกลับสำนัก"
                        onClick={() => engine.setViewIsland(0)}
                      >
                        ⛩️ สำนัก
                      </button>
                      <button
                        type="button"
                        className="tlhBtn"
                        title="จัดกล้องกึ่งกลางลานประลอง"
                        onClick={() => engine.focusTowerIsland()}
                      >
                        🎯 กึ่งกลาง
                      </button>
                      <button
                        type="button"
                        className="tlhBtn"
                        title="เปิดดูสถิติดาเมจและรางวัล"
                        onClick={() => openModal({ type: 'tower' })}
                      >
                        📋 ทัพ &amp; รางวัล
                      </button>
                      <button
                        type="button"
                        className="tlhBtn isRetreat"
                        title="ถอนทัพและรับของรางวัลที่สะสมไว้"
                        onClick={() => {
                          engine.retreatTowerRun();
                          forceRefresh();
                        }}
                      >
                        🏁 ถอน
                      </button>
                    </div>
                  </div>
                );
              })()}

              {hud.viewIsl === 2 && !hud.towerActive && hud.towerPhase === 'idle' && !modal && engine && (
                <div id="towerLiveHud" className="pan">
                  <div className="tlhHead">
                    <div className="tlhTitle">
                      <span>🏝️ เกาะนิรันดร์</span>
                      <b>พร้อมเปิดด่าน {Math.max(1, hud.towerBestFloor + 1)}</b>
                    </div>
                  </div>
                  <div className="tlhActions">
                    <button
                      type="button"
                      className="tlhBtn isBlessing"
                      onClick={() => {
                        engine.startTowerRun(Math.max(1, hud.towerBestFloor + 1));
                        forceRefresh();
                      }}
                    >
                      ⚔️ รวมทัพท้าด่าน
                    </button>
                    <button
                      type="button"
                      className="tlhBtn"
                      onClick={() => openModal({ type: 'tower' })}
                    >
                      📋 จัดทัพ
                    </button>
                    <button
                      type="button"
                      className="tlhBtn"
                      onClick={() => engine.setViewIsland(0)}
                    >
                      ⛩️ สำนัก
                    </button>
                  </div>
                </div>
              )}

              {hud.viewIsl === 2 && !hud.towerActive && hud.towerPhase === 'summary' && hud.towerEndReason !== 'retreat' && !modal && engine && (
                <div id="towerLiveHud" className="pan">
                  <div className="tlhHead">
                    <div className="tlhTitle">
                      <span>🏝️ เกาะนิรันดร์</span>
                      <b>
                        {hud.towerEndReason === 'defeat'
                          ? 'ทัพพ่ายแพ้ · ศิษย์กลับสำนักพักฟื้น'
                          : 'กำลังรวมทัพเข้าท้าด่านใหม่อัตโนมัติ...'}
                      </b>
                    </div>
                  </div>
                  <div className="tlhActions">
                    <button
                      type="button"
                      className="tlhBtn isBlessing"
                      onClick={() => {
                        engine.startTowerRun(Math.max(1, hud.towerBestFloor + 1));
                        forceRefresh();
                      }}
                    >
                      ⚔️ ลุยด่านใหม่
                    </button>
                    <button
                      type="button"
                      className="tlhBtn"
                      onClick={() => engine.setViewIsland(0)}
                    >
                      ⛩️ สำนัก
                    </button>
                    <button
                      type="button"
                      className="tlhBtn"
                      onClick={() => openModal({ type: 'tower' })}
                    >
                      📋 ดูผล &amp; จัดทัพ
                    </button>
                  </div>
                </div>
              )}

              {hud.viewIsl === 1 && bossZone && bossEntry && (
                <div id="bh" className={hud.zoneLocked ? 'isLocked' : ''}>
                  <div className="bhTop">
                    <div className="zn" title={`${hud.zoneIdx + 1}. ${bossZone.n} (${bossZone.lr})`}>
                      {hud.zoneLocked ? '🌫️ ' : ''}
                      {hud.zoneIdx + 1}. {bossZone.n} <span className="znLv">({bossZone.lr})</span>
                      {engine && engine.sect.st.wt ? ` · 🌐+${engine.sect.st.wt}` : ''}
                    </div>
                    {engine && (
                      <button
                        type="button"
                        className="bhHomeBtn"
                        title="กลับมุมมองสำนัก"
                        onClick={() => engine.setViewIsland(0)}
                      >
                        ⛩️ สำนัก
                      </button>
                    )}
                  </div>

                  <div className="bhBot">
                    {engine && (
                      <button
                        type="button"
                        className={`bhNavBtn${hud.zoneIdx <= 0 ? ' lk' : ''}`}
                        disabled={hud.zoneIdx <= 0}
                        title="เกาะก่อนหน้า"
                        aria-label="เกาะก่อนหน้า"
                        onClick={() => engine.focusZone(hud.zoneIdx - 1)}
                      >
                        ◀
                      </button>
                    )}

                    {hud.zoneLocked ? (
                      <div className="mistCompact">
                        <span>🔒</span>
                        {hud.zoneIdx > 0 && (
                          <span>
                            บอส {hud.zoneIdx} {hud.zonePrevKilled ? '✅' : '⏳'}
                          </span>
                        )}
                        <span>
                          Lv.{hud.maxDiscipleLv}/{hud.zoneUnlockReqLv}{' '}
                          {hud.maxDiscipleLv >= hud.zoneUnlockReqLv ? '✅' : '⏳'}
                        </span>
                      </div>
                    ) : (
                      <div
                        className="hb"
                        style={
                          {
                            '--hp-ticks': bossEntry.hp > 0 ? computeHpTickBg(bossMax, 16) : 'none',
                          } as CSSProperties
                        }
                      >
                        {bossEntry.hp > 0 ? (
                          <div className="hf" style={{ width: `${bossPct}%` }} />
                        ) : (
                          <div className="hf isRespawn" style={{ width: `${bossRespawnPct}%` }} />
                        )}
                        <span className="ht">
                          {bossEntry.hp > 0
                            ? `HP ${fmtCombatNum(bossHp)} / ${fmtCombatNum(bossMax)}`
                            : `✨ เกิดใน ${fmtMonsterRespawn(bossEntry.rs)}`}
                        </span>
                      </div>
                    )}

                    {engine && (
                      <button
                        type="button"
                        className={`bhNavBtn${hud.zoneIdx + 1 >= engine.sect.IS.length ? ' lk' : ''}`}
                        disabled={hud.zoneIdx + 1 >= engine.sect.IS.length}
                        title="เกาะถัดไป"
                        aria-label="เกาะถัดไป"
                        onClick={() => engine.focusZone(hud.zoneIdx + 1)}
                      >
                        ▶
                      </button>
                    )}
                  </div>
                </div>
              )}

              {!modal && renderNotifStack(true)}
            </div>

            {!modal && engine && ((hud?.lineageCeremonies?.length ?? 0) > 0 || lineageQueue[0]) && (
              <LineageAwakenModal
                key={lineageQueue[0]?.key ?? hud?.lineageCeremonies?.[0]?.key ?? 'lineage'}
                activeCeremony={hud?.lineageCeremonies?.[0] ?? null}
                data={lineageQueue[0] ?? null}
                queueCount={hud?.lineageCeremonies?.length ?? 0}
                topPx={hudLTop}
                onExpandedChange={setLineageExpanded}
                onWatch={() => {
                  setModal(null);
                  engine.focusLineageCeremony();
                }}
                onWatchDisciple={(vsIdx) => {
                  setModal(null);
                  engine.followActor({ kind: 'disciple', vsIdx });
                }}
                onClose={() => setLineageQueue((prev) => prev.slice(1))}
              />
            )}
          </div>

          <div
            id="svf"
            className={hud.savingFlash ? 'on' : ''}
            style={{ bottom: `${svfBottomPx}px` }}
          >
            💾 บันทึกอัตโนมัติแล้ว
          </div>

          {/* Followed Actor Compact Floating HUD Bar */}
          {hud.followedActor && !modal && (() => {
            const fa = hud.followedActor;
            const chargeMax = fa.chargeMax ?? 0;
            const chargeCur = fa.chargeCur ?? 0;
            const isChargeUnleashing = !!fa.isChargeUnleashing;
            const isChargingHold = !!fa.isChargingHold && chargeCur >= chargeMax;
            const isRunningCharge = isChargingHold || isChargeUnleashing;
            const chargePct = isChargeUnleashing ? 1 : isChargingHold ? Math.max(0, Math.min(1, fa.chargePct ?? 0)) : 0;
            const chargeRemSec = fa.chargeRemSec ?? 0;
            const chargeVis = isRunningCharge ? computeChargeVisual(chargePct, isChargeUnleashing) : null;
            const chargeFull = isChargeUnleashing || (isChargingHold && chargePct >= 0.98);
            const chargeDeg = isRunningCharge
              ? `${Math.round(chargePct * 360)}deg`
              : chargeMax > 0
              ? `${Math.round((chargeCur / chargeMax) * 360)}deg`
              : '0deg';
            const hpTicks =
              fa.barKind === 'hp' && fa.hpMax ? computeHpTickBg(fa.hpMax, 10) : 'none';
            const basic = fa.basicAtk;
            const basicCooling = !!basic && !basic.isSwinging && basic.cdRem > 0.08;
            const basicPct =
              basic && basic.cdMax > 0
                ? Math.max(0, Math.min(100, (basic.cdRem / basic.cdMax) * 100))
                : 0;
            const basicDeg = `${Math.round((basicPct / 100) * 360)}deg`;

            let activeDetail: {
              icon: string;
              name: string;
              badge: string;
              chips: string[];
              desc: string;
              isLocked?: boolean;
            } | null = null;

            if (followSkillKey === 'basic' && basic) {
              const bChips = [
                `ความเร็วโจมตี ${basic.hitsPerSec.toFixed(2)} ครั้ง/วิ`,
                `พลัง ${Math.round(basic.dmgMul * 100)}%`,
                basic.aoeTargets > 1 ? `ตีหมู่ ${basic.aoeTargets} เป้า` : 'ตีเดี่ยว',
              ];
              if (basic.critBonus > 0) {
                bChips.push(`คริ +${Math.round(basic.critBonus * 100)}%`);
              }
              if (chargeMax > 0) {
                bChips.push(`+1 สแตก/ฮิต`);
              }
              activeDetail = {
                icon: basic.icon,
                name: `${basic.styleLabel || basic.label} (${basic.weaponName})`,
                badge: basic.isSwinging ? `ออกท่า: ${basic.moveName}` : 'ตีธรรมดา',
                chips: bChips,
                desc:
                  chargeMax > 0
                    ? `${basic.normalDesc} · ทุกครั้งที่โจมตีโดนจะเก็บสแตก +1 (ครบ ${chargeMax} จะร่ายชาร์จจนเต็มหลอดแล้วจึงปล่อยท่าชุดพิเศษ)`
                    : basic.normalDesc,
              };
            } else if (followSkillKey === 'special' && fa.specialAttack && chargeMax > 0) {
              activeDetail = {
                icon: fa.specialAttack.icon,
                name: fa.specialAttack.name,
                badge: isChargeUnleashing
                  ? '⚡ กำลังปลดปล่อย!'
                  : isChargingHold
                  ? `⏳ ชาร์จ ${Math.round(chargePct * 100)}%`
                  : `เก็บสแตก ${chargeCur}/${chargeMax}`,
                chips: [
                  `พลัง ${Math.round(fa.specialAttack.mul * 100)}%`,
                  fa.specialAttack.aoeTargets > 1
                    ? `ตีหมู่ ${fa.specialAttack.aoeTargets} เป้า`
                    : 'ตีเดี่ยว',
                  isChargeUnleashing
                    ? '⚡ กำลังปล่อยท่าชุดพิเศษ!'
                    : isChargingHold
                    ? `⏳ กำลังชาร์จพลัง (เหลือ ${chargeRemSec.toFixed(1)} วิ)`
                    : `สะสมสแตกครบ ${chargeMax} ทีแล้วชาร์จเต็มหลอด`,
                ],
                desc: fa.specialAttack.desc,
              };
            } else if (followSkillKey && fa.skills) {
              const sk = fa.skills.find((s) => s.slot === followSkillKey);
              if (sk) {
                const isCooling = sk.unlocked && sk.cdRem > 0.05;
                activeDetail = {
                  icon: sk.icon,
                  name: sk.name,
                  badge: sk.slot === 'ult' ? 'ท่าไม้ตาย' : `ทักษะ ${sk.badge}`,
                  isLocked: !sk.unlocked,
                  chips: [
                    `พลัง ${Math.round(sk.mul * 100)}%`,
                    `คูลดาวน์ ${Math.round(sk.cdMax)} วิ`,
                    !sk.unlocked
                      ? `ปลดล็อค Lv.${sk.unlockLv}`
                      : isCooling
                      ? `กำลังโหลด (เหลือ ${Math.ceil(sk.cdRem)} วิ)`
                      : 'พร้อมใช้งาน',
                  ],
                  desc: sk.desc,
                };
              }
            }

            const hasQuickRecruitVisible =
              (hud.popE + hud.pendingRecruits < hud.eliteCap &&
                hud.popE + hud.pendingRecruits < hud.totalPopCap) ||
              hud.pendingRecruits > 0;

            return (
              <div
                id="followBar"
                ref={followBarRef}
                className={`pan${hasQuickRecruitVisible ? ' hasQuickRecruit' : ''}`}
                style={{ bottom: `calc(var(--sp-bottom) + ${spHeightPx + 10}px)` }}
              >
                {activeDetail && (
                  <div className={`followSkillPop${activeDetail.isLocked ? ' isLocked' : ''}`}>
                    <div className="followSkillPopHead">
                      <span className="followSkillPopIcon">{activeDetail.icon}</span>
                      <div className="followSkillPopTitleWrap">
                        <span className="followSkillPopName">{activeDetail.name}</span>
                        <span className="followSkillPopBadge">{activeDetail.badge}</span>
                      </div>
                      <button
                        type="button"
                        className="followSkillPopClose"
                        aria-label="ปิดรายละเอียดทักษะ"
                        onClick={() => setFollowSkillKey(null)}
                      >
                        ✕
                      </button>
                    </div>
                    <div className="followSkillPopChips">
                      {activeDetail.chips.map((ch, idx) => (
                        <span key={idx} className="followSkillPopChip">
                          {ch}
                        </span>
                      ))}
                    </div>
                    <div className="followSkillPopDesc">{activeDetail.desc}</div>
                  </div>
                )}

                <div className="followHeadRow">
                  <div className="followHeadIdent">
                    <span className="followTag" title="กำลังติดตาม">
                      👁️
                    </span>
                    <span className="followName" style={{ color: fa.color }}>
                      {fa.icon} {fa.name}
                    </span>
                    <span className="followSub">{fa.sub}</span>
                  </div>
                  <div className="followBtns">
                    <button
                      type="button"
                      className="followInfoBtn"
                      title="เปิดข้อมูลตัวละคร"
                      onClick={() => engine?.openFollowedActorInfo()}
                    >
                      🪪 ข้อมูล
                    </button>
                    <button
                      type="button"
                      className="followStopBtn"
                      title="เลิกติดตาม"
                      aria-label="เลิกติดตาม"
                      onClick={() => engine?.stopFollowing()}
                    >
                      ✕
                    </button>
                  </div>
                </div>

                <div className="followVitals">
                  <div className="followActRow">
                    <span className="followAct">{fa.activity}</span>
                    {fa.barKind !== 'none' && (
                      <span className="followBarStat">
                        {fa.barLabel}
                        {fa.healRemSec != null && fa.healRemSec > 0 && (
                          <span className="followHealTime">
                            {' '}· ⏱{fmtShortHealTime(fa.healRemSec)}
                          </span>
                        )}
                      </span>
                    )}
                  </div>

                  {fa.barKind !== 'none' && (
                    <div className="followTrackRow">
                      <div
                        className={`followTrack ${fa.barKind}`}
                        style={{ '--hp-ticks': hpTicks } as CSSProperties}
                      >
                        <i style={{ width: `${fa.pct}%` }} />
                      </div>
                    </div>
                  )}

                  {fa.barKind === 'hp' && chargeMax > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setFollowSkillKey((cur) => (cur === 'special' ? null : 'special'))
                      }
                      className={`followStackRow${isRunningCharge ? ' isCharging' : ''}${
                        chargeFull ? ' isFull' : ''
                      }${followSkillKey === 'special' ? ' isSelected' : ''}`}
                      title={
                        fa.specialAttack
                          ? isChargingHold
                            ? `กำลังชาร์จพลัง ${Math.round(chargePct * 100)}% → ${fa.specialAttack.name}`
                            : `สแตกชาร์จอาวุธ ${chargeCur}/${chargeMax} → ${fa.specialAttack.name} (แตะเพื่อดูรายละเอียด)`
                          : `สแตกชาร์จ ${chargeCur}/${chargeMax}`
                      }
                    >
                      <div className="followStackPips">
                        {isRunningCharge && chargeVis && (
                          <span
                            className="followStackRunFill"
                            style={{
                              width: `${Math.round(chargePct * 100)}%`,
                              background: chargeVis.grad,
                              boxShadow: `0 0 8px ${chargeVis.glow}`,
                            }}
                          />
                        )}
                        {Array.from({ length: chargeMax }).map((_, idx) => (
                          <span
                            key={idx}
                            className={`followStackPip${!isRunningCharge && idx < chargeCur ? ' isOn' : ''}`}
                          />
                        ))}
                      </div>
                      <span
                        className="followStackTxt"
                        style={chargeVis ? { color: chargeVis.color } : undefined}
                      >
                        {isChargeUnleashing
                          ? '⚡ใช้ท่า!'
                          : isChargingHold
                          ? `⏳${Math.round(chargePct * 100)}%`
                          : `${chargeCur}/${chargeMax}`}
                      </span>
                    </button>
                  )}
                </div>

                {fa.kind === 'disciple' && (basic || (fa.skills && fa.skills.length > 0)) && (
                  <div className="followCdStrip">
                    {basic && (
                      <button
                        type="button"
                        onClick={() =>
                          setFollowSkillKey((cur) => (cur === 'basic' ? null : 'basic'))
                        }
                        className={`followCdTile${
                          basic.isSwinging
                            ? ' isActive'
                            : basicCooling
                            ? ' isCooling'
                            : ' isReady'
                        }${followSkillKey === 'basic' ? ' isSelected' : ''}`}
                        title={`${basic.styleLabel || basic.label} · แตะเพื่อดูรายละเอียด`}
                      >
                        <div
                          className="followCdIconBox"
                          style={{ '--cd-deg': basicCooling ? basicDeg : '0deg' } as CSSProperties}
                        >
                          <span className="followCdEmoji">{basic.icon}</span>
                          {basicCooling && <span className="followCdMask" />}
                        </div>
                        <span className="followCdLbl">{basic.isSwinging ? '⚡ตี' : 'ปกติ'}</span>
                      </button>
                    )}

                    {fa.specialAttack && chargeMax > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setFollowSkillKey((cur) => (cur === 'special' ? null : 'special'))
                        }
                        className={`followCdTile isSpecial${
                          chargeFull ? ' isFull' : isChargingHold || chargeCur > 0 ? ' isCharging' : ''
                        }${followSkillKey === 'special' ? ' isSelected' : ''}`}
                        style={
                          chargeVis
                            ? ({
                                '--chg-col': chargeVis.color,
                                '--chg-glow': chargeVis.glow,
                                borderColor: chargeVis.color,
                              } as CSSProperties)
                            : undefined
                        }
                        title={`${fa.specialAttack.name} · แตะเพื่อดูรายละเอียด`}
                      >
                        <div
                          className="followCdIconBox isChargeBox"
                          style={
                            {
                              '--chg-deg': chargeDeg,
                              '--chg-col': chargeVis?.color ?? '#ffffff',
                            } as CSSProperties
                          }
                        >
                          <span className="followCdEmoji">{fa.specialAttack.icon}</span>
                          {!chargeFull && <span className="followChargeMask" />}
                        </div>
                        <span
                          className="followCdLbl"
                          style={chargeVis ? { color: chargeVis.color } : undefined}
                        >
                          {isChargeUnleashing
                            ? '⚡ปล่อย'
                            : isChargingHold
                            ? `⏳${Math.round(chargePct * 100)}%`
                            : `${chargeCur}/${chargeMax}`}
                        </span>
                      </button>
                    )}

                    {fa.skills?.map((sk) => {
                      const isCooling = sk.unlocked && sk.cdRem > 0.05;
                      const isReady = sk.unlocked && !isCooling;
                      const cdPct =
                        sk.unlocked && sk.cdMax > 0
                          ? Math.max(0, Math.min(100, (sk.cdRem / sk.cdMax) * 100))
                          : 0;
                      const cdDeg = `${Math.round((cdPct / 100) * 360)}deg`;
                      const shortBadge = sk.slot === 'ult' ? 'อันติ' : sk.badge;

                      return (
                        <button
                          key={sk.slot}
                          type="button"
                          onClick={() =>
                            setFollowSkillKey((cur) => (cur === sk.slot ? null : sk.slot))
                          }
                          title={`${sk.name} · แตะเพื่อดูรายละเอียด`}
                          className={`followCdTile${isReady ? ' isReady' : ''}${
                            isCooling ? ' isCooling' : ''
                          }${!sk.unlocked ? ' isLocked' : ''}${
                            sk.slot === 'ult' ? ' isUlt' : ''
                          }${followSkillKey === sk.slot ? ' isSelected' : ''}`}
                        >
                          <div
                            className="followCdIconBox"
                            style={{ '--cd-deg': isCooling ? cdDeg : '0deg' } as CSSProperties}
                          >
                            <span className="followCdEmoji">{sk.icon}</span>
                            {isCooling && <span className="followCdMask" />}
                            {!sk.unlocked && <span className="followCdLock">🔒</span>}
                          </div>
                          <span className="followCdLbl">
                            {!sk.unlocked ? `Lv${sk.unlockLv}` : shortBadge}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Primary 3-Zone Switcher centered above bottom dock */}
          <div
            id="zoneSwitchDock"
            ref={zoneSwitchRef}
            style={{ bottom: `calc(var(--sp-bottom) + ${spHeightPx + 8}px)` }}
          >
            <div className="viewSwitchGroup" role="group" aria-label="สลับมุมมองเกาะ">
              <button
                type="button"
                className={`viewSwitchBtn${hud.viewIsl === 0 ? ' isCurrent' : ''}`}
                title="สลับมุมมองไปที่สำนัก"
                onClick={() => {
                  engine?.setViewIsland(0);
                  forceRefresh();
                }}
              >
                ⛩️ สำนัก
              </button>
              <button
                type="button"
                className={`viewSwitchBtn isMonster${hud.viewIsl === 1 ? ' isCurrent' : ''}`}
                title="สลับมุมมองไปที่หมู่เกาะอสูร"
                onClick={() => {
                  engine?.setViewIsland(1);
                  forceRefresh();
                }}
              >
                🐉 อสูร
              </button>
              <button
                type="button"
                className={`viewSwitchBtn isArena${hud.viewIsl === 2 ? ' isCurrent' : ''}${hud.towerActive ? ' isLive' : ''}`}
                title="สลับมุมมองไปที่ลานต่อสู้เก่าเกาะนิรันดร์"
                onClick={() => {
                  engine?.focusTowerIsland();
                  forceRefresh();
                }}
              >
                🏟️ ลานสู้
                {hud.towerActive && (
                  <span className="viewSwitchFloor">ด.{hud.towerCurrentFloor}</span>
                )}
              </button>
            </div>
          </div>

          {/* Secondary Utility Controls + Separated Full Quick-Recruit Button */}
          <div
            id="hudQuick"
            style={{ bottom: `calc(var(--sp-bottom) + ${spHeightPx + 8}px)` }}
          >
            {(() => {
              const bookedPop = hud.popE + hud.pendingRecruits;
              const hasOpenSlot = bookedPop < hud.eliteCap && bookedPop < hud.totalPopCap;
              const isFree = hud.qCount > 0;
              const canAfford = isFree || hud.gems >= RECRUIT_COIN_COST;
              const etaSec = Math.max(1, Math.ceil(hud.nextRecruitSec));
              if (hasOpenSlot) {
                return (
                  <button
                    type="button"
                    className={`quickHudBtn quickRecruitBtn${isFree ? ' isActive' : ' isRecruit'}`}
                    disabled={!canAfford}
                    title={
                      hud.pendingRecruits > 0
                        ? `รับศิษย์ด่วน (${isFree ? 'ฟรี' : `${RECRUIT_COIN_COST}🪙`}) · กำลังรอมา +${hud.pendingRecruits} (${etaSec}วิ)`
                        : `รับศิษย์ด่วนเข้าสำนัก (${isFree ? 'รับฟรี' : `ใช้ ${RECRUIT_COIN_COST}🪙`})`
                    }
                    aria-label={
                      isFree
                        ? `รับศิษย์ด่วนฟรี${hud.pendingRecruits > 0 ? ` กำลังรอ ${hud.pendingRecruits} คน` : ''}`
                        : `รับศิษย์ด่วน ${RECRUIT_COIN_COST} เหรียญ${hud.pendingRecruits > 0 ? ` กำลังรอ ${hud.pendingRecruits} คน` : ''}`
                    }
                    onClick={() => {
                      engine?.recruitDirectDisciple();
                      forceRefresh();
                    }}
                  >
                    <span aria-hidden="true">{isFree ? '🎁' : '🌟'}</span>
                    <span>รับด่วน</span>
                    <span className="quickRecruitCost">
                      {isFree ? (hud.qCount > 1 ? `ฟรี ×${hud.qCount}` : 'ฟรี') : `${RECRUIT_COIN_COST}🪙`}
                    </span>
                    {hud.pendingRecruits > 0 && (
                      <span className="quickRecruitPending">+{hud.pendingRecruits}</span>
                    )}
                  </button>
                );
              }
              if (hud.pendingRecruits > 0) {
                return (
                  <div
                    className="quickHudBtn quickRecruitBtn isWaiting"
                    title={`ศิษย์ที่รับกำลังค่อยๆ เดินทางมาถึง (+${hud.pendingRecruits} · ${etaSec}วิ)`}
                    aria-label={`ศิษย์กำลังเดินทางมา +${hud.pendingRecruits} คน (${etaSec} วินาที)`}
                  >
                    <span aria-hidden="true">⏳</span>
                    <span>รอศิษย์เข้า +{hud.pendingRecruits}</span>
                    <span className="quickRecruitCost">{etaSec}วิ</span>
                  </div>
                );
              }
              return null;
            })()}
            <div className="quickHudIconRow">
              {(() => {
                const isRaiding = Boolean(engine?.sect.st.raid && !engine?.sect.st.rest);
                const hasBattleReady = Boolean(engine?.sect.el_().some((v) => v.sx && v.sx.ln >= 0));
                const raidLabel = isRaiding
                  ? hasBattleReady
                    ? 'ออกรบอยู่ (แตะเพื่อเรียกกลับพักฟื้นในสำนัก)'
                    : 'เปิดโหมดออกรบแล้ว · รอศิษย์ Lv.10 ปลุกสายพลัง (แตะเพื่อเรียกกลับสำนัก)'
                  : 'พักสำนัก (แตะเพื่อสั่งศิษย์ออกบุกเกาะอสูร)';
                return (
                  <button
                    type="button"
                    className={`quickHudBtn isIconOnly${isRaiding ? ' isActive' : ''}`}
                    title={raidLabel}
                    aria-label={raidLabel}
                    onClick={() => {
                      engine?.toggleRaid();
                      forceRefresh();
                    }}
                  >
                    {isRaiding ? '⚔️' : '🏠'}
                  </button>
                );
              })()}
              <button
                type="button"
                id="camSwitch"
                className={`pan isIconOnly${hud.camMode === 'orbit' ? ' isOrbit' : ''}`}
                title="แตะเพื่อสลับโหมดลากหน้าจอ ย้าย / หมุน"
                aria-label={hud.camMode === 'pan' ? 'โหมดกล้อง: ย้าย (แตะเพื่อสลับเป็นหมุน)' : 'โหมดกล้อง: หมุน (แตะเพื่อสลับเป็นย้าย)'}
                onClick={() => engine?.toggleCamMode()}
              >
                {hud.camMode === 'pan' ? '✋' : '🔄'}
              </button>
            </div>
          </div>

          {/* Single-Row Bottom Dock */}
          <div id="sp" ref={spRef} className="pan">
            <button
              type="button"
              className={`bt pri${
                hud.popE + hud.pendingRecruits < hud.eliteCap && hud.popE + hud.pendingRecruits < hud.totalPopCap ? '' : ' off'
              }`}
              onClick={() => openModal({ type: 'roster', category: 'all' })}
            >
              <span className="ic">👥</span>
              <span>{hud.popE === 0 ? 'รับศิษย์' : 'ศิษย์'}</span>
              <span className="co">
                {hud.popE}
                {hud.pendingRecruits > 0 ? `+${hud.pendingRecruits}` : ''}/{hud.eliteCap}
              </span>
              {rosterBadgeCount > 0 && <span className="bdg">{rosterBadgeCount}</span>}
            </button>

            <button
              type="button"
              className="bt"
              onClick={() => openModal({ type: 'buildings' })}
            >
              <span className="ic">🏗</span>
              <span>ตึก</span>
              <span className="co">
                Lv.{[4, 35, 36, 37, 38, 39].reduce((sum, bt) => sum + (engine?.sect.BL(bt) ?? 0), 0)}
              </span>
            </button>

            <button
              type="button"
              className="bt gacha"
              onClick={() => openModal({ type: 'gear', initialTab: 'gallery', initialFocusLn: null })}
            >
              <span className="ic">🎨</span>
              <span>สกิน</span>
              <span className="co">
                {skinStats ? `${skinStats.unlockedTotal}/${skinStats.totalAll}` : ''}
              </span>
            </button>

            <button
              type="button"
              className="bt tower"
              onClick={() => openModal({ type: 'tower' })}
            >
              <span className="ic">🏝️</span>
              <span>นิรันดร์</span>
              <span className="co">
                {hud.towerActive
                  ? `ด.${hud.towerCurrentFloor}`
                  : hud.towerBestFloor > 0
                  ? `สูงสุด ${hud.towerBestFloor}`
                  : 'ด.1'}
              </span>
              {hud.towerPhase === 'blessing' ? (
                <span className="bdg">🌟</span>
              ) : hud.towerActive ? (
                <span className="bdg">⚔️</span>
              ) : null}
            </button>

            <button
              type="button"
              className="bt"
              onClick={() => openModal({ type: 'manage' })}
            >
              <span className="ic">⚙️</span>
              <span>จัดการ</span>
              <span className="co">เกาะ {(engine?.world.stage ?? 0) + 1}/5</span>
            </button>
          </div>
        </>
      )}

      {/* Portrait Orientation Lock Overlay for Mobile/Touch Landscape */}
      {isLandscapeBlocked && (
        <div id="portraitLock" role="dialog" aria-modal="true" aria-label="กรุณาหมุนเครื่องเป็นแนวตั้ง">
          <div className="portraitLockCard">
            <div className="portraitLockIcon" aria-hidden="true">📱</div>
            <h2>กรุณาหมุนหน้าจอเป็นแนวตั้ง</h2>
            <p>เกมสำนักเซียนลอยฟ้าล็อคการเล่นในแนวตั้งเพื่อการควบคุมที่ถนัดที่สุด</p>
          </div>
        </div>
      )}

      {/* Top Overlay Notification Rail (Home screen & active Modals) */}
      {(homeVisible || Boolean(modal) || engineError) && renderNotifStack(false)}

      {/* How to Play Modal */}
      {modal?.type === 'howToPlay' && (
        <div className="ov" onClick={() => closeModal(true)}>
          <div className="card cardSteady cardHowTo" onClick={(e) => e.stopPropagation()}>
            <div className="cardHead hasCloseBtn">
              <div className="cardHeadMain">
                <h2>คู่มือเล่นด่วน</h2>
                <div className="cardSubMeta">เข้าใจระบบหลักของสำนักเซียนภายใน 1 นาที</div>
              </div>
              <button type="button" className="modalCloseX" aria-label="ปิด" onClick={() => closeModal(true)}>
                ✕
              </button>
            </div>
            <div className="cardBody">
              <div className="howToGrid">
                <div className="howToItem">
                  <div className="howToTitle">1. ควบคุมกล้อง &amp; ติดตามศิษย์</div>
                  <p className="howToText">
                    ลากนิ้วเพื่อย้ายหรือหมุนกล้อง ถ่างนิ้ว/หมุนลูกกลิ้งเพื่อซูม และแตะตัวละครเพื่อติดตาม
                  </p>
                </div>
                <div className="howToItem">
                  <div className="howToTitle">2. รับศิษย์ &amp; ปลุก 6 สายพลัง</div>
                  <p className="howToText">
                    Lv.1–9 ช่วยเก็บทรัพยากรและสร้างตึก เมื่อถึง Lv.10 จะปลุกสายพลังเพื่อออกล่าบอส
                  </p>
                </div>
                <div className="howToItem">
                  <div className="howToTitle">3. อาวุธอัตโนมัติ &amp; สุ่มสกิน</div>
                  <p className="howToText">
                    ศิษย์สวมใส่อุปกรณ์ที่ดีกว่าให้อัตโนมัติ ส่วนเมนูสกินใช้เปลี่ยนชุดและรับบัฟทั้งสาย
                  </p>
                </div>
                <div className="howToItem">
                  <div className="howToTitle">4. หมู่เกาะอสูร &amp; เกาะนิรันดร์</div>
                  <p className="howToText">
                    ปราบบอสเพื่อเปิดเกาะใหม่ และจัดทัพ 5 ศิษย์ขึ้นประลองเกาะนิรันดร์รับบารมีถาวร
                  </p>
                </div>
              </div>
            </div>
            <div className="cardFoot">
              <button type="button" className="btn sm" onClick={() => closeModal(true)}>
                เข้าใจแล้ว
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Story Chronicle Modal — single paginated unlocked chapter, zero scroll */}
      {engine && modal?.type === 'story' && (() => {
        const unlockedKeys = engine.getUnlockedStoryKeys();
        const totalChapters = unlockedKeys.length;
        const safePage = totalChapters > 0 ? Math.max(0, Math.min(storyPage, totalChapters - 1)) : 0;
        const currentKey = unlockedKeys[safePage];
        const entry = currentKey ? STORY[currentKey] : null;
        return (
          <div className="ov" onClick={() => closeModal(false)}>
            <div className="card cardSteady cardStory" onClick={(e) => e.stopPropagation()}>
              <div className="cardHead storyHead hasCloseBtn">
                <div className="cardHeadMain">
                  <h2>บันทึกเนื้อเรื่องสำนัก</h2>
                  <div className="cardSubMeta">
                    {totalChapters > 0
                      ? `บทที่ ${safePage + 1} จาก ${totalChapters} · ปลดล็อคแล้ว ${totalChapters} บท`
                      : 'ยังไม่มีบันทึกเนื้อเรื่อง'}
                  </div>
                </div>
                <button type="button" className="modalCloseX" aria-label="ปิด" onClick={() => closeModal(false)}>
                  ✕
                </button>
              </div>
              <div className="cardBody storyBody">
                {!entry ? (
                  <div className="storyScrollPanel">
                    <div className="storyProse">
                      <p>ยังไม่มีบันทึกเนื้อเรื่องในตอนนี้</p>
                    </div>
                  </div>
                ) : (
                  <article key={currentKey} className="storyScrollPanel">
                    <div className="storyKicker">{entry.chapter}</div>
                    <h3 className="storyChapterTitle">{entry.title}</h3>
                    <div className="storyProse">
                      {entry.paragraphs.map((para, idx) => (
                        <p key={idx}>{para}</p>
                      ))}
                    </div>
                    {entry.objective && (
                      <div className="storyObjective">
                        <span className="storyObjectiveLabel">เป้าหมาย</span>
                        <span className="storyObjectiveText">{entry.objective}</span>
                      </div>
                    )}
                  </article>
                )}
              </div>
              <div className="cardFoot storyFoot">
                {totalChapters > 1 && (
                  <div className="storyPager">
                    <button
                      type="button"
                      className="btn sec sm storyPagerBtn"
                      disabled={safePage <= 0}
                      onClick={() => setStoryPage(Math.max(0, safePage - 1))}
                    >
                      ◀ ก่อนหน้า
                    </button>
                    <span className="storyPagerStat">
                      {safePage + 1}/{totalChapters}
                    </span>
                    <button
                      type="button"
                      className="btn sec sm storyPagerBtn"
                      disabled={safePage >= totalChapters - 1}
                      onClick={() => setStoryPage(Math.min(totalChapters - 1, safePage + 1))}
                    >
                      ถัดไป ▶
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  className="btn storyActionBtn"
                  onClick={() => closeModal(false)}
                >
                  ปิด
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Victory Modal */}
      {modal?.type === 'victory' && (
        <div className="ov">
          <div className="card cardSteady cardVictory" onClick={(e) => e.stopPropagation()}>
            <div className="cardHead hasCloseBtn">
              <div className="cardHeadMain">
                <h1>นครลอยฟ้าเกรียงไกร</h1>
              </div>
              <button type="button" className="modalCloseX" aria-label="ปิด" onClick={() => closeModal(true)}>
                ✕
              </button>
            </div>
            <div className="cardBody">
              <div className="storyScrollPanel">
                <div className="storyProse">
                  <p>
                    ท่านและศิษย์เอกได้พิชิตภารกิจหลักทั้งหมด และสร้างสำนักเซียนลอยฟ้าให้รุ่งเรืองเหนือหมู่เมฆแล้ว
                    สามารถเล่นต่อ จุติโลกอสูร และสะสมยุทธภัณฑ์ระดับเซียนต่อได้
                  </p>
                </div>
              </div>
            </div>
            <div className="cardFoot">
              <button type="button" className="btn sm" onClick={() => closeModal(true)}>
                เล่นต่ออย่างอิสระ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active In-Game Modals */}
      {engine && modal?.type === 'roster' && (
        <RosterModal
          engine={engine}
          initialVsIdx={modal.focusVsIdx ?? null}
          onClose={() => closeModal(false)}
        />
      )}

      {engine && modal?.type === 'master' && hud && (
        <MasterDetailModal
          engine={engine}
          eraText={hud.eraText}
          onOpenSkins={() => setModal({ type: 'gear', initialTab: 'gallery' })}
          onClose={() => closeModal(false)}
        />
      )}

      {engine && modal?.type === 'buildings' && (
        <BuildingsModal
          engine={engine}
          onClose={() => closeModal(false)}
          onRefresh={forceRefresh}
        />
      )}

      {engine && modal?.type === 'gear' && (
        <GearModal
          engine={engine}
          initialFocusLn={modal.initialFocusLn ?? null}
          initialTab={modal.initialTab ?? 'gallery'}
          onClose={() => {
            if (modal.returnToDisciple != null) {
              setModal({ type: 'roster', category: 'all', focusVsIdx: modal.returnToDisciple });
            } else {
              closeModal(false);
            }
          }}
          onRefresh={forceRefresh}
        />
      )}

      {engine && modal?.type === 'manage' && (
        <ManageModal
          engine={engine}
          initialTab={modal.initialTab}
          onClose={() => closeModal(false)}
          onRefresh={forceRefresh}
        />
      )}

      {engine && modal?.type === 'tower' && (
        <TowerModal
          engine={engine}
          onClose={() => {
            engine.setTowerManualHold(false);
            closeModal(false);
          }}
          onRefresh={forceRefresh}
        />
      )}

      {engine && modal?.type === 'settings' && hud && (
        <SettingsModal
          engine={engine}
          lastSaveInfo={hud.lastSaveInfo}
          labelMode={hud.labelMode}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onRefresh={forceRefresh}
          onClose={() => closeModal(true)}
          onOpenHowToPlay={() => setModal({ type: 'howToPlay' })}
          onReturnHome={() => {
            engine.saveGame(false);
            setModal(null);
            setLineageQueue([]);
            setFollowSkillKey(null);
            setHomeVisible(true);
            setHud((prev) => (prev ? { ...prev, run: false } : prev));
            setEngineSession((n) => n + 1);
          }}
        />
      )}
    </main>
  );
}
