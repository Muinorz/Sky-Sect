import { useEffect, useRef, useState, type CSSProperties } from 'react';
import appIconUrl from './assets/images/sky_sect_app_icon_1797142729897.jpg';
import {
  BuildingsModal,
  MasterDetailModal,
  RosterModal,
  type RosterCategory,
  type RosterModalTab,
} from './components/DiscipleModals';
import { LineageAwakenModal } from './components/LineageAwakenModal';
import { DemonsModal, SettingsModal } from './components/ManageModal';
import {
  OfflineIndicator,
  PWAInstallButton,
} from './components/PWAInstallButton';
import { CharacterPortrait, GearArtwork } from './components/SectArtwork';
import {
  SectLevelModal,
  type SectLevelTab,
  type SectManageView,
  type SectQuestTab,
} from './components/SectLevelModal';
import { UltimateCutsceneOverlay } from './components/UltimateCutsceneOverlay';
import {
  CP,
  fmtMonsterRespawn,
  RECRUIT_COIN_COST,
  RSB,
  WEAPON_CATEGORY_META,
} from './game/constants';
import {
  SkySectEngine,
  computeChargeVisual,
  computeHpTickBg,
  type CombatHudRow,
  type HudSnapshot,
} from './game/engine';
import {
  FORGE_ELEMENT_MAP,
  GEAR_RARITY_COLOR,
  GEAR_RARITY_NAME,
  GEAR_SLOT_ICON,
  GEAR_SLOT_SHORT,
  gearScore,
  getGearWeaponCategory,
} from './game/gear';
import { getEternalEnemyCp } from './game/tower';
import { usePWAInstall } from './hooks/usePWAInstall';
import type {
  EnhanceTarget,
  GearItem,
  GearSlot,
  LineageAwakenEvent,
  UltimateCutsceneEvent,
} from './types/game';

const FOLLOW_STAT_META = [
  { icon: '❤️', short: 'ชีวิต' },
  { icon: '⚔️', short: 'โจมตี' },
  { icon: '🛡️', short: 'ป้องกัน' },
  { icon: '⚡', short: 'ว่องไว' },
  { icon: '💫', short: 'ปราณ' },
] as const;

type ActiveModal =
  | null
  | {
      type: 'roster';
      category?: RosterCategory;
      focusVsIdx?: number;
      initialTab?: RosterModalTab;
      initialSubPopup?: null | 'stats' | 'skills' | 'lineage';
      initialFocusLn?: number | null;
      initialEnhanceTarget?: EnhanceTarget;
    }
  | { type: 'master' }
  | { type: 'buildings' }
  | { type: 'demons' }
  | {
      type: 'sectLevel';
      initialTab?: SectLevelTab;
      initialQuestTab?: SectQuestTab;
      initialLevelsView?: 'roadmap' | 'villagers';
      initialManageView?: SectManageView;
    }
  | { type: 'settings' }
  | { type: 'howToPlay' }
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

function fmtCompactRes(n: number): string {
  const v = Math.max(0, Math.floor(n));
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (v >= 100_000) return `${(v / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return v.toLocaleString('en');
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
  if (row.st === 'tower') return 50 + (row.ko ? 1 : 0);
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
  const utilityRowRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SkySectEngine | null>(null);
  const justExitedFsRef = useRef(0);

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const [modal, setModal] = useState<ActiveModal>(null);
  const [homeVisible, setHomeVisible] = useState(true);
  const [confirmHomeReset, setConfirmHomeReset] = useState(false);
  const [hudLTop, setHudLTop] = useState(64);
  const [spHeightPx, setSpHeightPx] = useState(72);
  const [followBottomPx, setFollowBottomPx] = useState(118);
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
  const [ultCutscene, setUltCutscene] = useState<UltimateCutsceneEvent | null>(null);
  const [engineSession, setEngineSession] = useState(0);
  const [engineError, setEngineError] = useState<string | null>(null);
  const [, setUiTick] = useState(0);

  const toastTimersRef = useRef<Map<number, number>>(new Map());
  const toastSeqRef = useRef(1);
  const lastFsAttemptRef = useRef(0);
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
          } else if (actor.kind === 'villager') {
            openSectHub({ tab: 'levels', levelsView: 'villagers' });
          } else {
            setModal({ type: 'master' });
          }
        },
        onLineageAwakened: (evt) => {
          setLineageQueue((prev) => [...prev, evt]);
        },
        onUltimateCutscene: (evt) => {
          setUltCutscene(evt);
        },
        onOpenSectLevel: (tab) => {
          if (tab === 'daily') {
            openSectHub({ tab: 'quests', questTab: 'daily' });
          } else if (tab === 'missions') {
            openSectHub({ tab: 'quests', questTab: 'commissions' });
          } else if (tab === 'story') {
            openSectHub({ tab: 'story' });
          } else {
            openSectHub({ tab: 'levels' });
          }
        },
        onOpenBlacksmith: () => {
          setModal({ type: 'roster', initialTab: 'enhance' });
        },
        onOpenWarehouse: () => {
          openSectHub({ tab: 'manage', manageView: 'warehouse' });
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
      setUltCutscene(null);
      eng?.dispose();
      engineRef.current = null;
    };
  }, [engineSession]);

  useEffect(() => {
    if (modal || homeVisible || !hud?.run || hud?.viewIsl !== 1) {
      setUltCutscene(null);
    }
  }, [modal, homeVisible, hud?.run, hud?.viewIsl]);

  const isRunning = !engineError && !homeVisible && !!hud?.run;
  const hasFollowedActorBar = Boolean(hud?.followedActor && !modal);
  useEffect(() => {
    if (!isRunning) return;
    const syncHeights = () => {
      const vh = window.innerHeight;
      const vw = window.innerWidth;
      let baseSpBottom = spHeightPx + 16;
      if (spRef.current) {
        const h = spRef.current.offsetHeight || 66;
        const rect = spRef.current.getBoundingClientRect();
        engineRef.current?.setSpHeight(h);
        setSpHeightPx(h);
        baseSpBottom = rect.top > 0 ? Math.max(h + 10, Math.ceil(vh - rect.top)) : h + 16;
      }
      if (topRef.current) {
        const rect = topRef.current.getBoundingClientRect();
        const topBottom =
          rect.bottom > 0 ? Math.ceil(rect.bottom) : (topRef.current.offsetHeight || 48) + 10;
        setHudLTop(topBottom + 8);
      }
      let baseUtilityBottom = baseSpBottom + 40;
      if (utilityRowRef.current) {
        const uRect = utilityRowRef.current.getBoundingClientRect();
        if (uRect.top > 0) {
          baseUtilityBottom = Math.max(baseSpBottom, Math.ceil(vh - uRect.top));
        }
      }
      setFollowBottomPx(vw >= 1200 ? Math.max(12, baseSpBottom - spHeightPx) : baseUtilityBottom + 8);
      let nextSvfBottom = baseUtilityBottom + 10;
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
    if (utilityRowRef.current) ro.observe(utilityRowRef.current);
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

  const forceRefresh = () => setUiTick((t) => t + 1);

  const closeModal = (resume = true) => {
    setModal(null);
    if (resume && engine) engine.resumeFromModal();
  };

  const openModal = (next: ActiveModal, pause = false) => {
    if (pause && engine) engine.pz = true;
    setModal(next);
  };

  const sectBadgeTotal = hud ? hud.sectClaimable + hud.unreadStoryCount : 0;
  const openSectHub = (opts?: {
    tab?: SectLevelTab;
    questTab?: SectQuestTab;
    levelsView?: 'roadmap' | 'villagers';
    manageView?: SectManageView;
  }) => {
    const autoTab: SectLevelTab =
      hud && hud.sectClaimable === 0 && hud.unreadStoryCount > 0 ? 'story' : 'quests';
    openModal({
      type: 'sectLevel',
      initialTab: opts?.tab ?? autoTab,
      initialQuestTab: opts?.questTab,
      initialLevelsView: opts?.levelsView,
      initialManageView: opts?.manageView,
    });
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
  const rosterBadgeCount = pillReadyCount;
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
              confirmHomeReset ? (
                <div className="homeConfirmBox" role="alertdialog" aria-label="ยืนยันเริ่มเกมใหม่">
                  <div className="homeConfirmTitle">⚠️ เริ่มสำนักใหม่ทั้งหมด?</div>
                  <div className="homeConfirmDesc">
                    ข้อมูลเซฟเดิม ({hud.saveSummary || 'ที่บันทึกไว้'}) จะถูกแทนที่ด้วยสำนักเริ่มต้น
                  </div>
                  <div className="homeSubRow">
                    <button
                      type="button"
                      className="go sec isDangerHome"
                      onClick={() => {
                        setConfirmHomeReset(false);
                        setModal(null);
                        setLineageQueue([]);
                        setUltCutscene(null);
                        setHomeVisible(false);
                        engine?.startNewGame();
                      }}
                    >
                      <span>ยืนยันเริ่มใหม่</span>
                    </button>
                    <button
                      type="button"
                      className="go sec"
                      onClick={() => setConfirmHomeReset(false)}
                    >
                      <span>ยกเลิก</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    className="go isPrimary"
                    onClick={() => {
                      setConfirmHomeReset(false);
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
                      onClick={() => setConfirmHomeReset(true)}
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
              )
            ) : (
              <>
                <button
                  type="button"
                  className="go isPrimary"
                  onClick={() => {
                    setConfirmHomeReset(false);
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
        </div>
      )}

      {/* Active HUD */}
      {!engineError && !homeVisible && hud && hud.run && (
        <>
          <div id="top" ref={topRef}>
            <div className="pan topUnifiedBar">
              <button
                type="button"
                id="topSectLv"
                className={`topSectLvBtn${sectBadgeTotal > 0 ? ' hasReady' : ''}`}
                title={`เลเวลสำนัก Lv.${hud.sectLv} 「${hud.sectTitle}」 · รายวัน ${hud.dailyDoneCount}/${hud.dailyTotalCount} · เนื้อเรื่อง · ชาวบ้าน ${hud.villagerCount} คน`}
                aria-label={`เลเวลสำนัก Lv.${hud.sectLv} ${hud.sectTitle}`}
                onClick={() => openSectHub()}
              >
                <span className="topSectLvMain">
                  <span className="topSectLvIcon" aria-hidden="true">
                    {hud.sectIcon}
                  </span>
                  <b>Lv.{hud.sectLv}</b>
                  <span className="topSectLvTitle" style={{ color: hud.sectColor }}>
                    {hud.sectTitle}
                  </span>
                </span>
                <span className="topSectLvTrack">
                  <i
                    style={{
                      width: `${Math.min(100, Math.max(4, Math.round((hud.sectExp / Math.max(1, hud.sectExpNeed)) * 100)))}%`,
                      background: hud.sectColor,
                    }}
                  />
                </span>
                {sectBadgeTotal > 0 && (
                  <span className="topStoryBadge">{sectBadgeTotal}</span>
                )}
              </button>

              <div
                className="bar isClickable"
                role="button"
                tabIndex={0}
                title={`ความจุคลัง ${hud.capR} · แตะเพื่อเปิดคลังทรัพยากรสำนัก`}
                onClick={() => openSectHub({ tab: 'manage', manageView: 'warehouse' })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openSectHub({ tab: 'manage', manageView: 'warehouse' });
                  }
                }}
              >
                <span className="era">{hud.eraText}</span>
                <span className="g" title={`เหรียญสำนัก ${Math.floor(hud.gems).toLocaleString('en')}`}>
                  🪙 <b>{fmtCompactRes(hud.gems)}</b>
                </span>
                <span className="r" title={`ไม้ ${hud.wood}/${hud.capR}`}>
                  🪵 <b>{fmtCompactRes(hud.wood)}</b>
                  <span className="cap">/{fmtCompactRes(hud.capR)}</span>
                </span>
                <span className="s" title={`หิน ${hud.stone}/${hud.capR}`}>
                  🪨 <b>{fmtCompactRes(hud.stone)}</b>
                  <span className="cap">/{fmtCompactRes(hud.capR)}</span>
                </span>
                <span className="d" title={`ดิน ${hud.dirt}/${hud.capR}`}>
                  🟤 <b>{fmtCompactRes(hud.dirt)}</b>
                  <span className="cap">/{fmtCompactRes(hud.capR)}</span>
                </span>
                <span className="w" title={`น้ำ ${hud.water}/${hud.capR}`}>
                  💧 <b>{fmtCompactRes(hud.water)}</b>
                  <span className="cap">/{fmtCompactRes(hud.capR)}</span>
                </span>
                <span className="f" title={`เสบียงอาหาร ${hud.food}`}>
                  🌾 <b>{fmtCompactRes(hud.food)}</b>
                </span>
                <span className="e" title={`แก่นอสูร ${Math.floor(engine?.sect.st.es ?? 0)}`}>
                  🔮 <b>{fmtCompactRes(engine?.sect.st.es ?? 0)}</b>
                </span>
              </div>

              <div className="topActions">
                <button
                  type="button"
                  className={`topIconBtn${engine?.audio.mute ? ' isMuted' : ''}`}
                  title={engine?.audio.mute ? 'เปิดเสียงเกม' : 'ปิดเสียงเกม'}
                  aria-label={engine?.audio.mute ? 'เปิดเสียงเกม' : 'ปิดเสียงเกม'}
                  onClick={() => {
                    if (!engine) return;
                    engine.setAudio(engine.audio.mvol, engine.audio.svol, !engine.audio.mute);
                    forceRefresh();
                  }}
                >
                  {engine?.audio.mute ? '🔇' : '🔊'}
                </button>
                <button
                  type="button"
                  id="topCfg"
                  className="topIconBtn"
                  title="ตั้งค่า & ระบบเกม"
                  aria-label="ตั้งค่าและระบบเกม"
                  onClick={() => openModal({ type: 'settings' }, true)}
                >
                  ⚙️
                </button>
              </div>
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
              {hud.viewIsl === 2 && !modal && engine && (() => {
                const twRun = engine.sect.towerRun;
                const sortedParty = [...twRun.party].sort((a, b) => a.duelSlot - b.duelSlot);
                const enemiesAlive = twRun.enemies.filter((e) => e.hp > 0).length;

                return (
                  <div id="towerLiveHud" className="pan">
                    <div className="tlhHead">
                      <div className="tlhTitle">🏝️ เกาะนิรันดร์ · ดวล 1-1</div>
                      <span className="tlhCount">⚔️ {hud.towerFighterCount}/5</span>
                      <button
                        type="button"
                        className="tlhHomeBtn"
                        title="สลับมุมมองกลับสำนัก"
                        onClick={() => engine.setViewIsland(0)}
                      >
                        ⛩️ สำนัก
                      </button>
                    </div>

                    {sortedParty.length > 0 ? (
                      <div className="tlhDuelList">
                        {sortedParty.map((p) => {
                          const enemy =
                            twRun.enemies.find((e) => e.id === p.duelEnemyId) ??
                            twRun.enemies.find((e) => e.duelVsIdx === p.vsIdx) ??
                            twRun.enemies[p.duelSlot];
                          const pCurHp = Math.max(0, Math.ceil(p.hp));
                          const pMaxHp = Math.max(1, p.maxHp);
                          const pPct = Math.max(0, Math.min(100, (pCurHp / pMaxHp) * 100));
                          const eAlive = !!enemy && enemy.hp > 0;
                          const eCurHp = enemy ? Math.max(0, Math.ceil(enemy.hp)) : 0;
                          const eMaxHp = enemy ? Math.max(1, enemy.maxHp) : 1;
                          const ePct = eAlive ? Math.max(0, Math.min(100, (eCurHp / eMaxHp) * 100)) : 0;
                          const eCp = enemy ? getEternalEnemyCp(enemy) : 0;
                          const respSec = enemy && !eAlive ? Math.max(1, Math.ceil(enemy.respawnT || 0)) : 0;

                          return (
                            <div key={p.vsIdx} className="tlhDuelRow">
                              <div className="tlhSide isParty">
                                <div className="tlhNameRow">
                                  <span className="tlhName" style={{ color: p.color }}>
                                    {p.icon} {p.name}
                                  </span>
                                </div>
                                <div className="tlhStats">
                                  <span className="tlhStat isCp" title="ค่าพลัง">
                                    ⚡{fmtCombatNum(p.cp)}
                                  </span>
                                  <span className="tlhStat isAtk" title="โจมตี">
                                    ⚔️{fmtCombatNum(p.atk)}
                                  </span>
                                  <span className="tlhStat isHp" title="เลือด">
                                    ❤️{fmtCombatNum(pCurHp)}
                                  </span>
                                </div>
                                <div className="tlhTrack">
                                  <div className="tlhFill isParty" style={{ width: `${pPct}%` }} />
                                </div>
                              </div>

                              <div className="tlhVs" aria-hidden="true">
                                VS
                              </div>

                              <div className={`tlhSide isEnemy${!eAlive ? ' isWaiting' : ''}`}>
                                {enemy ? (
                                  <>
                                    <div className="tlhNameRow">
                                      <span className="tlhName" style={{ color: enemy.color }}>
                                        {enemy.icon} {enemy.name}
                                      </span>
                                    </div>
                                    {eAlive ? (
                                      <div className="tlhStats">
                                        <span className="tlhStat isCp" title="ค่าพลัง">
                                          ⚡{fmtCombatNum(eCp)}
                                        </span>
                                        <span className="tlhStat isAtk" title="โจมตี">
                                          ⚔️{fmtCombatNum(enemy.atk)}
                                        </span>
                                        <span className="tlhStat isHp" title="เลือด">
                                          ❤️{fmtCombatNum(eCurHp)}
                                        </span>
                                      </div>
                                    ) : (
                                      <div className="tlhStats isRespawn">
                                        <span>↻ เกิดใน {respSec}วิ</span>
                                      </div>
                                    )}
                                    <div className="tlhTrack">
                                      <div className="tlhFill isEnemy" style={{ width: `${ePct}%` }} />
                                    </div>
                                  </>
                                ) : (
                                  <>
                                    <div className="tlhNameRow">
                                      <span className="tlhName">🚶 เดินเข้าลานประลอง</span>
                                    </div>
                                    <div className="tlhStats isRespawn">
                                      <span>รอพบคู่ดวล...</span>
                                    </div>
                                    <div className="tlhTrack">
                                      <div className="tlhFill isEnemy" style={{ width: '0%' }} />
                                    </div>
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="tlhEmpty">
                        <span>
                          {twRun.enemies.length > 0
                            ? `👹 อสูรนิรันดร์ ${enemiesAlive}/${twRun.enemies.length} ตัว`
                            : '🏝️ ลานประลองนิรันดร์ว่าง'}
                        </span>
                        <span>
                          {hud.towerFighterCount > 0
                            ? '💨 ศิษย์กำลังกระโดดเข้าลานดวล 1-1'
                            : '⏳ รอศิษย์กระโดดลงลานดวล 1-1'}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })()}

              {hud.viewIsl === 1 && bossZone && bossEntry && (
                <div id="bh" className={hud.zoneLocked ? 'isLocked' : ''}>
                  <div className="bhTop">
                    <div className="zn" title={`${hud.zoneIdx + 1}. ${bossZone.n} (${bossZone.lr})`}>
                      {hud.zoneLocked ? '🌫️ ' : ''}
                      {hud.zoneIdx + 1}. {bossZone.n} <span className="znLv">({bossZone.lr})</span>
                      {!hud.zoneLocked && engine && (
                        <span className="znCp">
                          {' '}· ⚡{fmtCombatNum(
                            getEternalEnemyCp({
                              maxHp: bossMax,
                              atk: bossZone.atk * (engine.sect.st.m[hud.zoneIdx] || 1),
                              def: 0,
                            })
                          )}
                        </span>
                      )}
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
                onChooseLineage={(vsIdx) => {
                  openModal({
                    type: 'roster',
                    focusVsIdx: vsIdx,
                    initialTab: 'classes',
                  });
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
              gearSlot?: GearSlot;
              gearItem?: GearItem | null;
              gearLn?: number;
              rarColor?: string;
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
                bChips.push(
                  isChargeUnleashing
                    ? '⚡ กำลังปลดปล่อยท่าพิเศษ!'
                    : isChargingHold
                    ? `⏳ ชาร์จ ${Math.round(chargePct * 100)}% (เหลือ ${Math.max(1, Math.ceil(chargeRemSec))} วิ)`
                    : `สแตก ${chargeCur}/${chargeMax}`
                );
              }
              if (fa.specialAttack && chargeMax > 0) {
                bChips.push(
                  `ท่าชาร์จ ${fa.specialAttack.icon} ${fa.specialAttack.name} (${Math.round(fa.specialAttack.mul * 100)}% · ${
                    fa.specialAttack.aoeTargets > 1 ? `ตีหมู่ ${fa.specialAttack.aoeTargets} เป้า` : 'ตีเดี่ยว'
                  })`
                );
              }
              activeDetail = {
                icon: isRunningCharge && fa.specialAttack ? fa.specialAttack.icon : basic.icon,
                name: `${basic.styleLabel || basic.label} (${basic.weaponName})`,
                badge: isChargeUnleashing
                  ? '⚡ กำลังปล่อยท่าพิเศษ!'
                  : isChargingHold
                  ? `⏳ ชาร์จ ${Math.round(chargePct * 100)}%`
                  : basic.isSwinging
                  ? `ออกท่า: ${basic.moveName}`
                  : chargeMax > 0
                  ? `สแตก ${chargeCur}/${chargeMax}`
                  : 'ตีธรรมดา',
                chips: bChips,
                desc:
                  chargeMax > 0 && fa.specialAttack
                    ? `${basic.normalDesc} · ทุกครั้งที่ตีโดนจะเก็บสแตก +1 (ครบ ${chargeMax} จะชาร์จปล่อย "${fa.specialAttack.name}": ${fa.specialAttack.desc})`
                    : basic.normalDesc,
              };
            } else if (followSkillKey === 'guard' && fa.guardSkill) {
              const gs = fa.guardSkill;
              const guardActive = gs.activeRem > 0.05;
              const guardCooling = !guardActive && gs.cdRem > 0.05;
              activeDetail = {
                icon: gs.icon,
                name: gs.name,
                badge: guardActive
                  ? `🛡️ กำลังป้องกัน (${Math.max(1, Math.ceil(gs.activeRem))} วิ)`
                  : guardCooling
                  ? `⏳ คูลดาวน์ ${Math.ceil(gs.cdRem)} วิ`
                  : '🛡️ ท่าตั้งรับ',
                chips: [
                  `โอกาส 80% กันดาเมจ 1 ครั้ง (ป้องกันค้าง ${gs.guardDur.toFixed(1)} วิ)`,
                  `คูลดาวน์ ${Math.round(gs.cdMax)} วิ`,
                  `หลบหลีกธรรมชาติ ${Math.round(gs.dodgeChance * 100)}%`,
                ],
                desc: gs.desc,
              };
            } else if (followSkillKey?.startsWith('gear:') && fa.gear) {
              const slotKey = followSkillKey.slice(5) as GearSlot;
              const slotEntry = fa.gear.slots.find((s) => s.slot === slotKey);
              if (slotEntry) {
                const it = slotEntry.item;
                const rarCol = it ? GEAR_RARITY_COLOR[it.rarity] : '#c9b389';
                const elDef = it?.element ? FORGE_ELEMENT_MAP[it.element] : undefined;
                const enhLbl =
                  slotKey === 'weapon' ? fa.gear.weaponEnhanceLabel : fa.gear.armorEnhanceLabel;
                const chips: string[] = [];
                if (it) {
                  chips.push(`⭐ คะแนน ${gearScore(it).toLocaleString('en')}`);
                  if (elDef) {
                    chips.push(`${elDef.glyph} ธาตุ${elDef.name} (${elDef.bonusText})`);
                  }
                  if (slotKey === 'weapon') {
                    const catMeta = WEAPON_CATEGORY_META[getGearWeaponCategory(it)];
                    chips.push(`${catMeta.icon} ${catMeta.label}`);
                  }
                  FOLLOW_STAT_META.forEach((sm, idx) => {
                    const val = Math.round(it.stats?.[idx] || 0);
                    if (val > 0) chips.push(`${sm.icon} +${val.toLocaleString('en')}`);
                  });
                }
                if (enhLbl) {
                  chips.push(`🔨 ตีบวก ${enhLbl}`);
                }
                if (slotKey === 'weapon' && fa.gear.weaponSkinName) {
                  chips.push(`✨ สกิน: ${fa.gear.weaponSkinName}`);
                }
                const descText = it
                  ? slotKey === 'weapon' && basic
                    ? `${basic.normalDesc}${
                        fa.specialAttack && chargeMax > 0
                          ? ` · ท่าชาร์จ ${fa.specialAttack.icon} ${fa.specialAttack.name}`
                          : ''
                      }`
                    : `${GEAR_SLOT_SHORT[slotKey]}ประจำตัวศิษย์ (สวมใส่ชุดเกราะร่วมกันได้ทุกสายอาชีพ)`
                  : `ยังไม่ได้สวมใส่${GEAR_SLOT_SHORT[slotKey]} · ศิษย์จะสวมใส่อุปกรณ์ที่ดีกว่าให้อัตโนมัติเมื่อเก็บได้`;
                activeDetail = {
                  icon: it?.icon || GEAR_SLOT_ICON[slotKey],
                  name: it ? it.name : `${GEAR_SLOT_SHORT[slotKey]} (ว่าง)`,
                  badge: it
                    ? `${GEAR_SLOT_SHORT[slotKey]} · ${GEAR_RARITY_NAME[it.rarity]} Lv.${it.lv || 1}`
                    : `${GEAR_SLOT_SHORT[slotKey]} · ยังไม่สวมใส่`,
                  chips,
                  desc: descText,
                  isLocked: !it,
                  gearSlot: slotKey,
                  gearItem: it,
                  gearLn: fa.gear.ln,
                  rarColor: rarCol,
                };
              }
            } else if (followSkillKey && fa.skills) {
              const sk = fa.skills.find((s) => s.slot === followSkillKey);
              if (sk) {
                const isCooling = sk.unlocked && sk.cdRem > 0.05;
                const chips = [
                  `พลัง ${Math.round(sk.mul * 100)}%`,
                  ...(sk.scalingBadge ? [sk.scalingBadge] : []),
                  ...(sk.estDmg ? [`~${fmtCombatNum(sk.estDmg)} ดาเมจ`] : []),
                  `คูลดาวน์ ${Math.round(sk.cdMax)} วิ`,
                  !sk.unlocked
                    ? sk.needsAwaken
                      ? 'ปลดล็อคเมื่อปลุกสาย (Lv.5)'
                      : `ปลดล็อค Lv.${sk.unlockLv}`
                    : isCooling
                    ? `กำลังโหลด (เหลือ ${Math.ceil(sk.cdRem)} วิ)`
                    : 'พร้อมใช้งาน',
                ];
                activeDetail = {
                  icon: sk.icon,
                  name: sk.name,
                  badge: sk.slot === 'ult' ? 'ท่าไม้ตาย' : `ทักษะ ${sk.badge}`,
                  isLocked: !sk.unlocked,
                  chips,
                  desc: sk.scalingFormula ? `${sk.desc} (${sk.scalingFormula})` : sk.desc,
                };
              }
            }

            return (
              <div
                id="followBar"
                ref={followBarRef}
                className="pan"
                style={{ bottom: `${followBottomPx}px` }}
              >
                {activeDetail && (
                  <div
                    className={`followSkillPop${activeDetail.isLocked ? ' isLocked' : ''}`}
                    style={
                      activeDetail.rarColor
                        ? ({ borderColor: activeDetail.rarColor } as CSSProperties)
                        : undefined
                    }
                  >
                    <div className="followSkillPopHead">
                      {activeDetail.gearSlot ? (
                        <span className="followSkillPopIcon isGear">
                          <GearArtwork
                            item={activeDetail.gearItem}
                            slot={activeDetail.gearSlot}
                            ln={activeDetail.gearLn}
                            muted={!activeDetail.gearItem}
                            className="isInspectSm"
                          />
                        </span>
                      ) : (
                        <span className="followSkillPopIcon">{activeDetail.icon}</span>
                      )}
                      <div className="followSkillPopTitleWrap">
                        <span
                          className="followSkillPopName"
                          style={
                            activeDetail.rarColor ? { color: activeDetail.rarColor } : undefined
                          }
                        >
                          {activeDetail.name}
                        </span>
                        <span className="followSkillPopBadge">{activeDetail.badge}</span>
                      </div>
                      <button
                        type="button"
                        className="followSkillPopClose"
                        aria-label="ปิดรายละเอียด"
                        onClick={() => setFollowSkillKey(null)}
                      >
                        ✕
                      </button>
                    </div>
                    {activeDetail.chips.length > 0 && (
                      <div className="followSkillPopChips">
                        {activeDetail.chips.map((ch, idx) => (
                          <span key={idx} className="followSkillPopMeta">
                            {idx > 0 && <span className="followSkillPopSep" aria-hidden="true">·</span>}
                            <span>{ch}</span>
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="followSkillPopDesc">{activeDetail.desc}</div>
                  </div>
                )}

                <div className="followHeadRow">
                  <div className="followHeadIdent">
                    <span className="followPortraitFrame" style={{ borderColor: fa.color }}>
                      {fa.kind === 'disciple' && fa.vsIdx != null ? (
                        <CharacterPortrait
                          kind="disciple"
                          disciple={engine?.world.vs[fa.vsIdx]?.sx}
                          vsIdx={fa.vsIdx}
                          ln={engine?.world.vs[fa.vsIdx]?.sx?.ln ?? -1}
                          accentColor={fa.color}
                          alt={fa.name}
                        />
                      ) : (
                        <span className="followMasterCrest" aria-hidden="true">
                          {fa.icon}
                        </span>
                      )}
                    </span>
                    <div className="followHeadText">
                      <span className="followName" style={{ color: fa.color }}>
                        {fa.icon} {fa.name}
                      </span>
                      {(fa.sub || fa.subMeta) && (
                        <div className="followMetaRow">
                          <span className="followSub">{fa.sub}</span>
                          {fa.subMeta && <span className="followSubMeta">{fa.subMeta}</span>}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="followBtns">
                    <button
                      type="button"
                      className="followInfoBtn"
                      title="เปิดข้อมูลตัวละคร"
                      onClick={() => engine?.openFollowedActorInfo()}
                    >
                      ข้อมูล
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
                </div>

                {fa.kind === 'disciple' && fa.gear && (() => {
                  const gear = fa.gear;
                  const weaponItem = gear.slots.find((s) => s.slot === 'weapon')?.item ?? null;
                  const armorEquippedCount = gear.slots.filter(
                    (s) => s.slot !== 'weapon' && s.item
                  ).length;
                  const weaponColor = weaponItem
                    ? GEAR_RARITY_COLOR[weaponItem.rarity]
                    : '#d6c198';
                  const weaponTitle = weaponItem?.name || basic?.weaponName || 'อาวุธฝึกหัด';
                  return (
                    <div className="followGearSection">
                      <div className="followGearSummary">
                        <span className="followGearWpnTxt" title={weaponTitle}>
                          <span>⚔️</span>
                          <b style={{ color: weaponColor }}>{weaponTitle}</b>
                          {gear.weaponEnhanceLabel && (
                            <span className="followGearEnhTag">{gear.weaponEnhanceLabel}</span>
                          )}
                          {gear.weaponSkinName && (
                            <span
                              className="followGearSkinTag"
                              style={{ color: gear.weaponSkinColor || '#ffe28a' }}
                              title={`สกินอาวุธ: ${gear.weaponSkinName}`}
                            >
                              ✨
                            </span>
                          )}
                        </span>
                        <span className="followGearArmTxt">
                          <span>🛡️ ชุด {armorEquippedCount}/4</span>
                          {gear.armorEnhanceLabel && (
                            <span className="followGearEnhTag">{gear.armorEnhanceLabel}</span>
                          )}
                        </span>
                      </div>
                      <div className="followGearStrip" role="group" aria-label="อาวุธและชุดเกราะ">
                        {gear.slots.map(({ slot, item }) => {
                          const key = `gear:${slot}`;
                          const rarColor = item
                            ? GEAR_RARITY_COLOR[item.rarity]
                            : 'rgba(255, 224, 150, 0.22)';
                          return (
                            <button
                              key={slot}
                              type="button"
                              onClick={() =>
                                setFollowSkillKey((cur) => (cur === key ? null : key))
                              }
                              title={
                                item
                                  ? `${GEAR_SLOT_SHORT[slot]}: ${item.name} (Lv.${item.lv || 1})`
                                  : `${GEAR_SLOT_SHORT[slot]} (ว่าง)`
                              }
                              className={`followGearTile${item ? ' isEquipped' : ' isEmpty'}${
                                followSkillKey === key ? ' isSelected' : ''
                              }`}
                              style={{ '--gear-col': rarColor } as CSSProperties}
                            >
                              <div className="followGearIconWrap">
                                <GearArtwork
                                  item={item}
                                  slot={slot}
                                  ln={gear.ln}
                                  muted={!item}
                                  className="isFollowSlot"
                                />
                                {item && (
                                  <span className="followGearLvTag">Lv.{item.lv || 1}</span>
                                )}
                              </div>
                              <span
                                className="followGearLbl"
                                style={item ? { color: rarColor } : undefined}
                              >
                                {GEAR_SLOT_SHORT[slot]}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {fa.kind === 'disciple' && (basic || fa.guardSkill || (fa.skills && fa.skills.length > 0)) && (
                  <div className="followCdStrip">
                    {basic && (
                      <button
                        type="button"
                        onClick={() =>
                          setFollowSkillKey((cur) => (cur === 'basic' ? null : 'basic'))
                        }
                        className={`followCdTile isBasic${
                          chargeFull
                            ? ' isFull'
                            : isChargingHold || chargeCur > 0
                            ? ' isCharging'
                            : basic.isSwinging
                            ? ' isActive'
                            : basicCooling
                            ? ' isCooling'
                            : ' isReady'
                        }${followSkillKey === 'basic' ? ' isSelected' : ''}`}
                        style={
                          chargeVis
                            ? ({
                                '--chg-col': chargeVis.color,
                                '--chg-glow': chargeVis.glow,
                                borderColor: chargeVis.color,
                              } as CSSProperties)
                            : undefined
                        }
                        title={`${basic.styleLabel || basic.label}${
                          chargeMax > 0 ? ` · สแตก ${chargeCur}/${chargeMax}` : ''
                        } · แตะเพื่อดูรายละเอียด`}
                      >
                        <div
                          className={`followCdIconBox${
                            chargeMax > 0 && (isRunningCharge || chargeCur > 0) ? ' isChargeBox' : ''
                          }`}
                          style={
                            {
                              '--cd-deg': basicCooling ? basicDeg : '0deg',
                              '--chg-deg': chargeDeg,
                              '--chg-col': chargeVis?.color ?? '#ffffff',
                            } as CSSProperties
                          }
                        >
                          <span className="followCdEmoji">
                            {isRunningCharge && fa.specialAttack ? fa.specialAttack.icon : basic.icon}
                          </span>
                          {basicCooling && <span className="followCdMask" />}
                        </div>
                        {chargeMax > 0 && (
                          <div className="followBasicPips" aria-hidden="true">
                            {isRunningCharge && chargeVis && (
                              <span
                                className="followStackRunFill"
                                style={{
                                  width: `${Math.round(chargePct * 100)}%`,
                                  background: chargeVis.grad,
                                  boxShadow: `0 0 6px ${chargeVis.glow}`,
                                }}
                              />
                            )}
                            {Array.from({ length: chargeMax }).map((_, idx) => (
                              <span
                                key={idx}
                                className={`followBasicPip${!isRunningCharge && idx < chargeCur ? ' isOn' : ''}`}
                              />
                            ))}
                          </div>
                        )}
                        <span
                          className="followCdLbl"
                          style={chargeVis ? { color: chargeVis.color } : undefined}
                        >
                          {isChargeUnleashing
                            ? '⚡ปล่อย'
                            : isChargingHold
                            ? `⏳${Math.round(chargePct * 100)}%`
                            : chargeMax > 0
                            ? `${chargeCur}/${chargeMax}`
                            : basic.isSwinging
                            ? '⚡ตี'
                            : 'ปกติ'}
                        </span>
                      </button>
                    )}

                    {fa.guardSkill && (() => {
                      const gs = fa.guardSkill;
                      const isActive = gs.activeRem > 0.05;
                      const isCooling = !isActive && gs.cdRem > 0.05;
                      const isReady = !isActive && !isCooling;
                      const cdPct =
                        gs.cdMax > 0
                          ? Math.max(0, Math.min(100, (gs.cdRem / gs.cdMax) * 100))
                          : 0;
                      const cdDeg = `${Math.round((cdPct / 100) * 360)}deg`;

                      return (
                        <button
                          type="button"
                          onClick={() =>
                            setFollowSkillKey((cur) => (cur === 'guard' ? null : 'guard'))
                          }
                          title={`${gs.name} · หลบหลีก ${Math.round(gs.dodgeChance * 100)}%`}
                          className={`followCdTile${isActive ? ' isActive' : ''}${
                            isReady ? ' isReady' : ''
                          }${isCooling ? ' isCooling' : ''}${
                            followSkillKey === 'guard' ? ' isSelected' : ''
                          }`}
                        >
                          <div
                            className="followCdIconBox"
                            style={{ '--cd-deg': isCooling ? cdDeg : '0deg' } as CSSProperties}
                          >
                            <span className="followCdEmoji">{gs.icon}</span>
                            {isCooling && <span className="followCdMask" />}
                          </div>
                          <span className="followCdLbl">
                            {isActive
                              ? `${Math.max(1, Math.ceil(gs.activeRem))}วิ`
                              : isCooling
                              ? `${Math.ceil(gs.cdRem)}วิ`
                              : 'ตั้งรับ'}
                          </span>
                        </button>
                      );
                    })()}

                    {fa.skills?.map((sk) => {
                      const isCooling = sk.unlocked && sk.cdRem > 0.05;
                      const isReady = sk.unlocked && !isCooling;
                      const cdPct =
                        sk.unlocked && sk.cdMax > 0
                          ? Math.max(0, Math.min(100, (sk.cdRem / sk.cdMax) * 100))
                          : 0;
                      const cdDeg = `${Math.round((cdPct / 100) * 360)}deg`;
                      const readyBadge = sk.slot === 'ult' ? 'อันติ' : `สกิล ${sk.badge}`;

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
                            {!sk.unlocked
                              ? sk.needsAwaken
                                ? 'สายLv5'
                                : `Lv${sk.unlockLv}`
                              : isCooling
                              ? `${Math.ceil(sk.cdRem)}วิ`
                              : readyBadge}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Unified Non-Overlapping Utility Row above Bottom Dock */}
          <div
            id="hudUtilityRow"
            ref={utilityRowRef}
            style={{ bottom: `calc(var(--sp-bottom) + ${spHeightPx + 8}px)` }}
          >
            <div id="zoneSwitchDock">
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
                  title="สลับมุมมองไปที่ลานต่อสู้เกาะนิรันดร์"
                  onClick={() => {
                    engine?.focusTowerIsland();
                    forceRefresh();
                  }}
                >
                  🏟️ ลานสู้
                </button>
              </div>
            </div>

            <div id="hudQuick">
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
                      <span>รับศิษย์</span>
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
                      <span>รอศิษย์ +{hud.pendingRecruits}</span>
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
                      : 'เปิดโหมดออกรบแล้ว · รอศิษย์ Lv.5 ปลุกสายพลัง (แตะเพื่อเรียกกลับสำนัก)'
                    : 'พักสำนัก (แตะเพื่อสั่งศิษย์ออกบุกเกาะอสูร)';
                  return (
                    <button
                      type="button"
                      className={`quickHudBtn isQuickToggle${isRaiding ? ' isActive' : ''}`}
                      title={raidLabel}
                      aria-label={raidLabel}
                      onClick={() => {
                        engine?.toggleRaid();
                        forceRefresh();
                      }}
                    >
                      <span aria-hidden="true">{isRaiding ? '⚔️' : '🏠'}</span>
                      <span className="quickToggleTxt">{isRaiding ? 'ออกรบ' : 'พักฟื้น'}</span>
                    </button>
                  );
                })()}
                <button
                  type="button"
                  id="camSwitch"
                  className={`pan isQuickToggle${hud.camMode === 'orbit' ? ' isOrbit' : ''}`}
                  title="แตะเพื่อสลับโหมดลากหน้าจอ ย้าย / หมุน"
                  aria-label={hud.camMode === 'pan' ? 'โหมดกล้อง: เลื่อนจอ (แตะเพื่อสลับเป็นหมุนจอ)' : 'โหมดกล้อง: หมุนจอ (แตะเพื่อสลับเป็นเลื่อนจอ)'}
                  onClick={() => engine?.toggleCamMode()}
                >
                  <span aria-hidden="true">{hud.camMode === 'pan' ? '✋' : '🔄'}</span>
                  <span className="quickToggleTxt">{hud.camMode === 'pan' ? 'เลื่อน' : 'หมุน'}</span>
                </button>
              </div>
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
              <span>ศิษย์</span>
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

            {(() => {
              const st = engine?.sect.st;
              const unlockedIslands = st?.un ?? 1;
              const totalIslands = engine?.sect.IS.length ?? 8;
              const wt = st?.wt ?? 0;
              const allBossDown = Boolean(
                engine &&
                  st &&
                  st.un >= 4 &&
                  engine.sect.bossHP.slice(0, st.un).every((a) => a.every((b) => b.hp <= 0))
              );
              return (
                <button
                  type="button"
                  className="bt islM"
                  onClick={() => openModal({ type: 'demons' })}
                >
                  <span className="ic">🐉</span>
                  <span>อสูร</span>
                  <span className="co">
                    {wt > 0 ? `+${wt} · ` : ''}
                    {unlockedIslands}/{totalIslands} เกาะ
                  </span>
                  {allBossDown && <span className="bdg">🌐</span>}
                </button>
              );
            })()}

            <button
              type="button"
              className="bt"
              onClick={() => openSectHub()}
            >
              <span className="ic">🏯</span>
              <span>สำนัก</span>
              <span className="co">
                Lv.{hud.sectLv} · เกาะ {(engine?.world.stage ?? 0) + 1}/5
              </span>
              {sectBadgeTotal > 0 && <span className="bdg">{sectBadgeTotal}</span>}
            </button>
          </div>
        </>
      )}

      {/* Non-blocking Mini-Cutscene Banner for Demon Island Ultimates */}
      {!homeVisible && !modal && isRunning && hud?.viewIsl === 1 && ultCutscene && (
        <UltimateCutsceneOverlay
          event={ultCutscene}
          onDone={(doneKey) =>
            setUltCutscene((cur) => (cur?.key === doneKey ? null : cur))
          }
        />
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
                  <div className="howToTitle">1. กล้อง &amp; สลับ 3 เกาะ</div>
                  <p className="howToText">
                    ลากนิ้วเพื่อย้าย/หมุนกล้อง แตะตัวละครเพื่อติดตาม และใช้ปุ่ม ⛩️ สำนัก | 🐉 อสูร | 🏟️ ลานสู้ ด้านล่างเพื่อสลับมุมมองทันที
                  </p>
                </div>
                <div className="howToItem">
                  <div className="howToTitle">2. ศิษย์ · สายอาชีพ · สกิน · ตีบวก</div>
                  <p className="howToText">
                    เปิด 👥 ศิษย์ เพื่อดู 📚 สายอาชีพ และทักษะทั้ง 12 สาย เลือก/เปลี่ยนสายใช้งานได้ทันทีที่ Lv.5 สวมใส่อุปกรณ์แกร่งสุดอัตโนมัติ สุ่มสกิน และ 🔨 ตีบวกทั้งสำนัก
                  </p>
                </div>
                <div className="howToItem">
                  <div className="howToTitle">3. ตึก &amp; หมู่เกาะอสูร</div>
                  <p className="howToText">
                    เปิด 🏗 ตึก เพื่อสร้าง/ต่อคิว/ขยายเกาะ และเปิด 🐉 อสูร เพื่อล่าบอสประจำเกาะและจุติโลกอสูรระดับสูงขึ้น
                  </p>
                </div>
                <div className="howToItem">
                  <div className="howToTitle">4. ศูนย์รวมสำนัก</div>
                  <p className="howToText">
                    เปิด 🏯 สำนัก เพื่อรับภารกิจรายวัน/สัปดาห์/เดือน ปลดล็อคเลเวลสำนัก จัดการนโยบาย คลังทรัพยากร และอ่านเรื่องราว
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
          initialTab={modal.initialTab ?? 'roster'}
          initialSubPopup={modal.initialSubPopup ?? null}
          initialFocusLn={modal.initialFocusLn ?? null}
          initialEnhanceTarget={modal.initialEnhanceTarget}
          onOpenQuests={() => openSectHub({ tab: 'quests', questTab: 'daily' })}
          onRefresh={forceRefresh}
          onClose={() => closeModal(false)}
        />
      )}

      {engine && modal?.type === 'master' && hud && (
        <MasterDetailModal
          engine={engine}
          eraText={hud.eraText}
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

      {engine && modal?.type === 'demons' && (
        <DemonsModal
          engine={engine}
          onClose={() => closeModal(false)}
          onRefresh={forceRefresh}
        />
      )}

      {engine && modal?.type === 'sectLevel' && (
        <SectLevelModal
          engine={engine}
          initialTab={modal.initialTab ?? 'quests'}
          initialQuestTab={modal.initialQuestTab ?? 'daily'}
          initialLevelsView={modal.initialLevelsView ?? 'roadmap'}
          initialManageView={modal.initialManageView ?? 'policy'}
          unreadStoryCount={hud?.unreadStoryCount ?? 0}
          onClose={() => closeModal(false)}
          onRefresh={forceRefresh}
        />
      )}

      {engine && modal?.type === 'settings' && hud && (
        <SettingsModal
          engine={engine}
          lastSaveInfo={hud.lastSaveInfo}
          labelMode={hud.labelMode}
          qualityMode={hud.qualityMode}
          perfTier={hud.perfTier}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onRefresh={forceRefresh}
          onClose={() => closeModal(true)}
          onOpenHowToPlay={() => setModal({ type: 'howToPlay' })}
          onReturnHome={() => {
            engine.saveGame(false);
            setModal(null);
            setLineageQueue([]);
            setUltCutscene(null);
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
