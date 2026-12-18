import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties } from 'react';
import appIconUrl from './assets/images/sky_sect_app_icon_1797142729897.jpg';
import { CombatHudTable, IslandCenterHud } from './components/CombatHudTable';
import type { RosterCategory, RosterModalTab } from './components/DiscipleModals';
import { FollowBar } from './components/FollowBar';
import { ManualControlHud } from './components/ManualControlHud';
import {
  OfflineIndicator,
  PWAInstallButton,
  PWAUpdateBanner,
  PWAUpdateButton,
} from './components/PWAInstallButton';
import type {
  SectLevelTab,
  SectManageView,
  SectQuestTab,
} from './components/SectLevelModal';
import { CP, RECRUIT_COIN_COST } from './game/constants';
import { SkySectEngine, type HudSnapshot } from './game/engine';
import { usePWAInstall } from './hooks/usePWAInstall';
import type { EnhanceTarget } from './types/game';
import {
  classifyToastTone,
  enterAppFullscreen,
  enterManualLandscapeSession,
  exitAppFullscreen,
  exitManualLandscapeSession,
  fmtCompactRes,
  getFullscreenElement,
  toLightInk,
  type CombatSortCol,
  type CombatSortState,
  type ToastEntry,
} from './utils/hudHelpers';

const RosterModal = lazy(() =>
  import('./components/DiscipleModals').then((m) => ({ default: m.RosterModal }))
);
const BuildingsModal = lazy(() =>
  import('./components/DiscipleModals').then((m) => ({ default: m.BuildingsModal }))
);
const MasterDetailModal = lazy(() =>
  import('./components/DiscipleModals').then((m) => ({ default: m.MasterDetailModal }))
);
const DemonsModal = lazy(() =>
  import('./components/ManageModal').then((m) => ({ default: m.DemonsModal }))
);
const SettingsModal = lazy(() =>
  import('./components/ManageModal').then((m) => ({ default: m.SettingsModal }))
);
const SectLevelModal = lazy(() =>
  import('./components/SectLevelModal').then((m) => ({ default: m.SectLevelModal }))
);
const LineageAwakenModal = lazy(() =>
  import('./components/LineageAwakenModal').then((m) => ({ default: m.LineageAwakenModal }))
);
const HowToPlayModal = lazy(() =>
  import('./components/HowToVictoryModals').then((m) => ({ default: m.HowToPlayModal }))
);
const VictoryModal = lazy(() =>
  import('./components/HowToVictoryModals').then((m) => ({ default: m.VictoryModal }))
);
const RecruitModal = lazy(() =>
  import('./components/RecruitModal').then((m) => ({ default: m.RecruitModal }))
);
const AbyssModal = lazy(() =>
  import('./components/AbyssModal').then((m) => ({ default: m.AbyssModal }))
);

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
  | { type: 'recruit' }
  | { type: 'howToPlay' }
  | { type: 'victory' }
  | { type: 'abyss' };

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const spRef = useRef<HTMLDivElement | null>(null);
  const topRef = useRef<HTMLDivElement | null>(null);
  const followBarRef = useRef<HTMLDivElement | null>(null);
  const utilityRowRef = useRef<HTMLDivElement | null>(null);
  const hudLRef = useRef<HTMLDivElement | null>(null);
  const subHudCenterRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SkySectEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const [modal, setModal] = useState<ActiveModal>(null);
  const [homeVisible, setHomeVisible] = useState(true);
  const [confirmHomeReset, setConfirmHomeReset] = useState(false);
  const [hudLTop, setHudLTop] = useState(64);
  const [combatBodyMaxH, setCombatBodyMaxH] = useState(150);
  const [spHeightPx, setSpHeightPx] = useState(72);
  const [followBottomPx, setFollowBottomPx] = useState(118);
  const [svfBottomPx, setSvfBottomPx] = useState(90);
  const [isFullscreen, setIsFullscreen] = useState(() => !!getFullscreenElement());
  const [viewportSize, setViewportSize] = useState(() => ({
    w: window.innerWidth,
    h: window.innerHeight,
  }));
  usePWAInstall();
  const [combatOpen, setCombatOpen] = useState(false);
  const [hudClean, setHudClean] = useState(() => {
    try {
      return localStorage.getItem('skyisl_hud_clean') === '1';
    } catch {
      return false;
    }
  });
  const [lineageExpanded, setLineageExpanded] = useState(false);
  const [combatSort, setCombatSort] = useState<CombatSortState>({ col: 'default', dir: 'desc' });
  const [followSkillKey, setFollowSkillKey] = useState<string | null>(null);
  const [engineSession, setEngineSession] = useState(0);
  const [engineError, setEngineError] = useState<string | null>(null);
  const [, setUiTick] = useState(0);

  const toastTimersRef = useRef<Map<number, number>>(new Map());
  const toastSeqRef = useRef(1);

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
      if (next.length > 2) {
        const dropped = next.slice(0, next.length - 2);
        for (const oldItem of dropped) {
          const oldTimer = toastTimersRef.current.get(oldItem.id);
          if (oldTimer) {
            window.clearTimeout(oldTimer);
            toastTimersRef.current.delete(oldItem.id);
          }
        }
        return next.slice(-2);
      }
      return next;
    });
    const timer = window.setTimeout(() => {
      toastTimersRef.current.delete(id);
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 2500);
    toastTimersRef.current.set(id, timer);
  };

  useEffect(() => {
    const syncFsAndViewport = () => {
      const fs = !!getFullscreenElement();
      setIsFullscreen(fs);
      setViewportSize({ w: window.innerWidth, h: window.innerHeight });
    };
    syncFsAndViewport();

    document.addEventListener('fullscreenchange', syncFsAndViewport);
    document.addEventListener('webkitfullscreenchange', syncFsAndViewport);
    document.addEventListener('mozfullscreenchange', syncFsAndViewport);
    window.addEventListener('resize', syncFsAndViewport);
    window.addEventListener('orientationchange', syncFsAndViewport);

    const handleGestureAudioAndFullscreen = (ev: Event) => {
      const target = ev.target as HTMLElement | null;
      const eng = engineRef.current;
      if (eng) {
        eng.audio.unlock();
        if (
          target?.closest?.('button:not(:disabled), [role="button"]:not([aria-disabled="true"]), select')
        ) {
          eng.audio.sfx('ui', { vol: 0.75 });
        }
      }
    };

    window.addEventListener('click', handleGestureAudioAndFullscreen, true);

    return () => {
      document.removeEventListener('fullscreenchange', syncFsAndViewport);
      document.removeEventListener('webkitfullscreenchange', syncFsAndViewport);
      document.removeEventListener('mozfullscreenchange', syncFsAndViewport);
      window.removeEventListener('resize', syncFsAndViewport);
      window.removeEventListener('orientationchange', syncFsAndViewport);
      window.removeEventListener('click', handleGestureAudioAndFullscreen, true);
    };
  }, []);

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
        onOpenAbyss: () => {
          openModal({ type: 'abyss' });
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
  const isManualMode = Boolean(hud?.manualControl?.active && isRunning);
  const isPortraitViewport = viewportSize.h > viewportSize.w;
  const isVirtualLandscape = isManualMode && isPortraitViewport;
  const hasFollowedActorBar = Boolean(hud?.followedActor && !modal && !hudClean && !isManualMode);

  const prevManualModeRef = useRef(false);
  useEffect(() => {
    if (prevManualModeRef.current && !isManualMode) {
      exitManualLandscapeSession();
    }
    prevManualModeRef.current = isManualMode;
  }, [isManualMode]);

  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.setVirtualLandscape(isVirtualLandscape);
    const raf = window.requestAnimationFrame(() => eng.fit(true));
    return () => window.cancelAnimationFrame(raf);
  }, [isVirtualLandscape, isManualMode]);
  useEffect(() => {
    if (!isRunning || isManualMode) return;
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
      let baseUtilityBottom = baseSpBottom + (hudClean ? 8 : 40);
      if (utilityRowRef.current) {
        const uRect = utilityRowRef.current.getBoundingClientRect();
        if (uRect.top > 0) {
          baseUtilityBottom = Math.max(baseSpBottom, Math.ceil(vh - uRect.top));
        }
      }
      const nextFollowBottom =
        vw >= 1200 ? Math.max(12, baseSpBottom - spHeightPx) : baseUtilityBottom + 5;
      setFollowBottomPx(nextFollowBottom);
      let nextSvfBottom = baseUtilityBottom + 10;
      let nextFollowClearance = 0;
      let bottomBarrierTop = vh - baseUtilityBottom;
      if (followBarRef.current) {
        const fbRect = followBarRef.current.getBoundingClientRect();
        const popEl = followBarRef.current.querySelector('.followSkillPop');
        const popTop = popEl ? popEl.getBoundingClientRect().top : fbRect.top;
        const effectiveTop =
          fbRect.top > 0 ? Math.min(fbRect.top, popTop > 0 ? popTop : fbRect.top) : 0;
        if (effectiveTop > 0) {
          nextSvfBottom = Math.max(nextSvfBottom, Math.ceil(vh - effectiveTop) + 8);
          bottomBarrierTop = Math.min(bottomBarrierTop, effectiveTop);
        }
        if (hasFollowedActorBar && vw < 1200 && fbRect.top > 0) {
          nextFollowClearance = Math.max(0, Math.ceil(vh - fbRect.top) - baseSpBottom + 12);
        }
      }
      const lineageEl = document.querySelector('#subHud .lineageDockWrap') as HTMLElement | null;
      const lineageStackedH =
        vw <= 760 && combatOpen && lineageEl ? Math.ceil(lineageEl.getBoundingClientRect().height) + 6 : 0;
      const hudLRectTop = hudLRef.current
        ? hudLRef.current.getBoundingClientRect().top
        : (topRef.current?.getBoundingClientRect().bottom || 52) + 8;
      const availCombatBodyH = Math.max(
        68,
        Math.min(210, Math.floor(bottomBarrierTop - lineageStackedH - hudLRectTop - 44))
      );
      setCombatBodyMaxH(availCombatBodyH);
      engineRef.current?.setFollowClearance(nextFollowClearance);
      setSvfBottomPx(nextSvfBottom);
    };
    syncHeights();
    const rafId = window.requestAnimationFrame(syncHeights);
    const ro = new ResizeObserver(syncHeights);
    if (spRef.current) ro.observe(spRef.current);
    if (topRef.current) ro.observe(topRef.current);
    if (utilityRowRef.current) ro.observe(utilityRowRef.current);
    if (followBarRef.current) ro.observe(followBarRef.current);
    if (hudLRef.current) ro.observe(hudLRef.current);
    if (subHudCenterRef.current) ro.observe(subHudCenterRef.current);
    window.addEventListener('resize', syncHeights);
    document.addEventListener('fullscreenchange', syncHeights);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', syncHeights);
      document.removeEventListener('fullscreenchange', syncHeights);
    };
  }, [
    isRunning,
    isManualMode,
    hasFollowedActorBar,
    followSkillKey,
    spHeightPx,
    hudClean,
    combatOpen,
    lineageExpanded,
    hud?.viewIsl,
    hud?.towerActive,
    hud?.pendingRecruits,
    hud?.eliteCap,
  ]);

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
    engineRef.current?.setModalOpen(false);
    setModal(null);
    if (resume && engine) engine.resumeFromModal();
  };

  const openModal = (next: ActiveModal, pause = false) => {
    engineRef.current?.setModalOpen(Boolean(next));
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
    let autoTab: SectLevelTab = 'quests';
    let autoQuestTab: SectQuestTab = 'daily';
    if (engine) {
      const sl = engine.sect.getSectLevelState();
      const hasPeriodReady = (
        quests: { cur: number; target: number; claimed?: boolean }[] | undefined,
        bonusClaimed?: boolean
      ) =>
        Boolean(
          quests &&
            (quests.some((q) => !q.claimed && q.cur >= q.target) ||
              (!bonusClaimed && quests.length > 0 && quests.every((q) => q.cur >= q.target)))
        );

      const dailyReady = hasPeriodReady(sl.daily?.quests, sl.daily?.bonusClaimed);
      const weeklyReady = hasPeriodReady(sl.weekly?.quests, sl.weekly?.bonusClaimed);
      const monthlyReady = hasPeriodReady(sl.monthly?.quests, sl.monthly?.bonusClaimed);
      const commReady = sl.commissions.some((c) => c.cur >= c.target);
      const milestoneReady = engine.sect.getSectMilestones().some((m) => m.ready);

      let unclaimedLevels = 0;
      for (let lv = 2; lv <= sl.lv; lv++) {
        if (!sl.claimedLevels.includes(lv)) unclaimedLevels++;
      }

      if (dailyReady) {
        autoQuestTab = 'daily';
      } else if (weeklyReady) {
        autoQuestTab = 'weekly';
      } else if (monthlyReady) {
        autoQuestTab = 'monthly';
      } else if (commReady) {
        autoQuestTab = 'commissions';
      } else if (milestoneReady) {
        autoQuestTab = 'milestones';
      } else if (!opts?.tab) {
        if (unclaimedLevels > 0) {
          autoTab = 'levels';
        } else if (hud && hud.unreadStoryCount > 0) {
          autoTab = 'story';
        }
      }
    } else if (hud && hud.sectClaimable === 0 && hud.unreadStoryCount > 0) {
      autoTab = 'story';
    }

    openModal({
      type: 'sectLevel',
      initialTab: opts?.tab ?? autoTab,
      initialQuestTab: opts?.questTab ?? autoQuestTab,
      initialLevelsView: opts?.levelsView,
      initialManageView: opts?.manageView,
    });
  };

  const toggleFullscreen = () => {
    if (!getFullscreenElement()) {
      enterAppFullscreen();
    } else {
      exitAppFullscreen();
    }
  };

  const toggleHudClean = () => {
    setHudClean((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('skyisl_hud_clean', next ? '1' : '0');
      } catch {
        // ignore
      }
      engine?.toast(next ? '👁️ ย่อหน้าต่างเสริมเพื่อชมฉาก 3D' : '👁️ แสดงหน้าต่าง HUD ทั้งหมด');
      return next;
    });
  };

  const handleCombatSort = (col: Exclude<CombatSortCol, 'default'>) => {
    const primaryDir: 'asc' | 'desc' = col === 'name' || col === 'isl' ? 'asc' : 'desc';
    setCombatSort((prev) => {
      if (prev.col !== col) return { col, dir: primaryDir };
      if (prev.dir === primaryDir) return { col, dir: primaryDir === 'asc' ? 'desc' : 'asc' };
      return { col: 'default', dir: 'desc' };
    });
  };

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
        {showSystemBanners && !homeVisible && (
          <PWAUpdateBanner onBeforeUpdate={() => engine?.saveGame(false)} />
        )}
        {hasToasts && (
          <div className="notifToastList" role="status" aria-live="polite">
            {toasts.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`notifToast is-${item.tone}`}
                title={`${item.msg} · แตะเพื่อปิด`}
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
    <main className={`fixed inset-0 overflow-hidden${isVirtualLandscape ? ' isVirtualLandscape' : ''}`}>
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
                <span className="goIc" aria-hidden="true">
                  ↻
                </span>
                <span>ลองใหม่อีกครั้ง</span>
              </span>
            </button>
            <button
              type="button"
              className="go sec isFull"
              onClick={() => {
                try {
                  localStorage.removeItem('skyisl_save');
                  localStorage.removeItem('skyisl_save_bak');
                } catch {
                  // ignore
                }
                setEngineSession((s) => s + 1);
              }}
            >
              <span className="goIc" aria-hidden="true">
                🗑
              </span>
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
                      <span className="goIc" aria-hidden="true">
                        ▶
                      </span>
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
                      <span className="goIc" aria-hidden="true">
                        ↺
                      </span>
                      <span>เริ่มใหม่</span>
                    </button>
                    <button
                      type="button"
                      className="go sec"
                      onClick={() => setModal({ type: 'howToPlay' })}
                    >
                      <span className="goIc" aria-hidden="true">
                        ?
                      </span>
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
                    setHomeVisible(false);
                    engine?.startNewGame();
                  }}
                >
                  <span className="goMain">
                    <span className="goIc" aria-hidden="true">
                      ▶
                    </span>
                    <span>เริ่มสร้างสำนัก</span>
                  </span>
                </button>
                <button
                  type="button"
                  className="go sec isFull"
                  onClick={() => setModal({ type: 'howToPlay' })}
                >
                  <span className="goIc" aria-hidden="true">
                    ?
                  </span>
                  <span>วิธีเล่น</span>
                </button>
              </>
            )}
            <PWAUpdateButton
              variant="home"
              onBeforeUpdate={() => engine?.saveGame(false)}
            />
            <PWAInstallButton
              variant="home"
              onInstalled={() => engine?.toast('ติดตั้งแอปลงเครื่องแล้ว!')}
            />
          </div>
        </div>
      )}

      {/* Manual Control Landscape HUD (RoV Mode) */}
      {isManualMode && hud && (
        <ManualControlHud
          engine={engine}
          hud={hud}
          isFullscreen={isFullscreen}
          isVirtualLandscape={isVirtualLandscape}
          onOpenSettings={() => openModal({ type: 'settings' }, true)}
          modalOpen={Boolean(modal)}
        />
      )}

      {/* Active Normal Management HUD */}
      {!engineError && !homeVisible && hud && hud.run && !isManualMode && (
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
                    🏯
                  </span>
                  <b>Lv.{hud.sectLv}</b>
                  <span className="topSectLvTitle" style={{ color: toLightInk(hud.sectColor, '#5a3d1c') }}>
                    {hud.sectIcon} {hud.sectTitle}
                  </span>
                  {sectBadgeTotal > 0 && <span className="topStoryBadge">{sectBadgeTotal}</span>}
                </span>
                <span className="topSectLvTrack">
                  <i
                    style={{
                      width: `${Math.min(100, Math.max(4, Math.round((hud.sectExp / Math.max(1, hud.sectExpNeed)) * 100)))}%`,
                      background: toLightInk(hud.sectColor, '#9c5612'),
                    }}
                  />
                </span>
              </button>

              <div
                className="bar isClickable"
                role="button"
                tabIndex={0}
                title="เหรียญ แก่นอสูร ตั๋วสุ่ม และยันต์ · แตะเพื่อเปิดคลังทรัพยากรทั้งหมด"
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
                <span className="es" title={`แก่นอสูร ${Math.floor(engine?.sect.st.es ?? 0).toLocaleString('en')}`}>
                  🔮 <b>{fmtCompactRes(engine?.sect.st.es ?? 0)}</b>
                </span>
                <span className="tk" title={`ตั๋วสุ่มสกิน ${Math.floor(hud.skinTickets).toLocaleString('en')}`}>
                  🎫 <b>{fmtCompactRes(hud.skinTickets)}</b>
                </span>
                <span className="sc" title={`ยันต์เปลี่ยนสาย ${Math.floor(hud.lineageScrolls).toLocaleString('en')}`}>
                  📜 <b>{fmtCompactRes(hud.lineageScrolls)}</b>
                </span>
              </div>
            </div>

            <div className="topActions">
              <PWAUpdateButton
                variant="top"
                onBeforeUpdate={() => engine?.saveGame(false)}
              />
              <button
                type="button"
                className={`topIconBtn${hudClean ? ' isHudClean' : ''}`}
                title={hudClean ? 'แสดงหน้าต่าง HUD ทั้งหมด' : 'ย่อหน้าต่างเสริมเพื่อชมฉาก 3D'}
                aria-label={hudClean ? 'แสดงหน้าต่าง HUD ทั้งหมด' : 'ย่อหน้าต่างเสริมเพื่อชมฉาก 3D'}
                aria-pressed={hudClean}
                onClick={toggleHudClean}
              >
                👁️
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

          {/* Sub-HUD Row: Left Combat Status Table + Center Live Arena/Boss & Notif Rail + Right Ceremony Dock */}
          <div
            id="subHud"
            className={
              [
                combatOpen && !hudClean && !modal ? 'hasCombatOpen' : '',
                lineageExpanded &&
                !hudClean &&
                !modal &&
                (hud?.lineageCeremonies?.length ?? 0) > 0
                  ? 'hasLineageOpen'
                  : '',
                ((combatOpen && !hudClean && !modal) ||
                  (lineageExpanded &&
                    !hudClean &&
                    !modal &&
                    (hud?.lineageCeremonies?.length ?? 0) > 0))
                  ? 'hasExpandedSide'
                  : '',
              ]
                .filter(Boolean)
                .join(' ') || undefined
            }
            style={{ top: `${hudLTop}px`, '--svf-bottom': `${svfBottomPx}px` } as CSSProperties}
          >
            {!hudClean && !modal && (
              <div
                id="hudL"
                ref={hudLRef}
                className={!combatOpen ? 'isCollapsed' : ''}
                style={{ '--combat-body-max-h': `${combatBodyMaxH}px` } as CSSProperties}
              >
                <CombatHudTable
                  engine={engine}
                  combatRows={hud.combatRows}
                  combatOpen={combatOpen}
                  onToggleOpen={() => setCombatOpen((v) => !v)}
                  combatSort={combatSort}
                  onSort={handleCombatSort}
                />
              </div>
            )}

            <div ref={subHudCenterRef} className="subHudCenter">
              {!modal && (
                <IslandCenterHud
                  engine={engine}
                  hud={hud}
                  onOpenAbyss={() => openModal({ type: 'abyss' })}
                />
              )}
              {!modal && renderNotifStack(true)}
            </div>

            {!modal &&
              !hudClean &&
              engine &&
              (hud?.lineageCeremonies?.length ?? 0) > 0 && (
                <Suspense fallback={null}>
                  <LineageAwakenModal
                    key={hud?.lineageCeremonies?.[0]?.key ?? 'lineage'}
                    activeCeremony={hud?.lineageCeremonies?.[0] ?? null}
                    queueCount={hud?.lineageCeremonies?.length ?? 0}
                    topPx={hudLTop}
                    onExpandedChange={setLineageExpanded}
                    onWatch={() => {
                      setModal(null);
                      engine.focusLineageCeremony();
                    }}
                    onChooseLineage={(vsIdx) => {
                      openModal({
                        type: 'roster',
                        focusVsIdx: vsIdx,
                        initialTab: 'classes',
                      });
                    }}
                  />
                </Suspense>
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
          {hud.followedActor && !modal && !hudClean && (
            <FollowBar
              engine={engine}
              followedActor={hud.followedActor}
              followBottomPx={followBottomPx}
              followBarRef={followBarRef}
              followSkillKey={followSkillKey}
              setFollowSkillKey={setFollowSkillKey}
            />
          )}

          {/* Unified Non-Overlapping Utility Row above Bottom Dock */}
          {!hudClean && (
            <div
              id="hudUtilityRow"
              ref={utilityRowRef}
              style={{ bottom: `calc(var(--sp-bottom) + ${spHeightPx + 6}px)` }}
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
                  <button
                    type="button"
                    className={`viewSwitchBtn isAbyss${hud.viewIsl === 3 ? ' isCurrent' : ''}${
                      (hud.abyss?.squadCount ?? 0) > 0 || hud.abyss?.bossAlive ? ' isLive' : ''
                    }`}
                    title="สลับมุมมองไปที่เกาะสุริยคราส (ฟาร์มผลึกคราส · เสาผนึก · บอสบรรพกาล)"
                    onClick={() => {
                      engine?.focusAbyssIsland();
                      forceRefresh();
                    }}
                  >
                    <span>🌑 คราส</span>
                    {hud.abyss && (hud.abyss.squadCount > 0 || hud.abyss.bossAlive || hud.abyss.depth > 1) && (
                      <span className="viewSwitchFloor">
                        {hud.abyss.bossAlive ? '👑' : `ช.${hud.abyss.depth}`}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              <div id="hudQuick">
                {!hasFollowedActorBar &&
                  (() => {
                  const bookedPop = hud.popE + hud.pendingRecruits;
                  const hasOpenSlot = bookedPop < hud.eliteCap && bookedPop < hud.totalPopCap;
                  const isFree = hud.qCount > 0;
                  const canAfford = isFree || hud.gems >= RECRUIT_COIN_COST;
                  const etaSec = Math.max(1, Math.ceil(hud.nextRecruitSec));
                  if (hasOpenSlot) {
                    return (
                      <button
                        type="button"
                        className={`quickHudBtn quickRecruitBtn${isFree ? ' isActive' : ' isRecruit'}${canAfford ? ' hasNotif' : ''}`}
                        title={
                          isFree
                            ? 'รับศิษย์คนแรกเข้าสำนัก (ฟรี!)'
                            : `เปิดแท่นสุ่มศิษย์ 4 ระดับ (เริ่มที่ ${RECRUIT_COIN_COST}🪙)${
                                hud.pendingRecruits > 0
                                  ? ` · กำลังรอมา +${hud.pendingRecruits} (${etaSec}วิ)`
                                  : ''
                              }`
                        }
                        aria-label={
                          isFree
                            ? 'รับศิษย์คนแรกฟรี'
                            : `สุ่มรับศิษย์ ${RECRUIT_COIN_COST} เหรียญ${
                                hud.pendingRecruits > 0 ? ` กำลังรอ ${hud.pendingRecruits} คน` : ''
                              }`
                        }
                        onClick={() => {
                          openModal({ type: 'recruit' });
                        }}
                      >
                        <span aria-hidden="true">{isFree ? '🎁' : '🎲'}</span>
                        <span>{isFree ? 'รับศิษย์' : 'สุ่มศิษย์'}</span>
                        <span className="quickRecruitCost">
                          {isFree ? 'ฟรี' : `${RECRUIT_COIN_COST}🪙`}
                        </span>
                        {hud.pendingRecruits > 0 && (
                          <span className="quickRecruitPending">+{hud.pendingRecruits}</span>
                        )}
                        {canAfford && <span className="quickRecruitNotifDot" aria-hidden="true" />}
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
                    aria-label={
                      hud.camMode === 'pan'
                        ? 'โหมดกล้อง: เลื่อนจอ (แตะเพื่อสลับเป็นหมุนจอ)'
                        : 'โหมดกล้อง: หมุนจอ (แตะเพื่อสลับเป็นเลื่อนจอ)'
                    }
                    onClick={() => engine?.toggleCamMode()}
                  >
                    <span aria-hidden="true">{hud.camMode === 'pan' ? '✋' : '🔄'}</span>
                    <span className="quickToggleTxt">{hud.camMode === 'pan' ? 'เลื่อน' : 'หมุน'}</span>
                  </button>
                  {!(hasFollowedActorBar && hud?.followedActor?.kind === 'disciple' && hud.followedActor.barKind === 'hp') && (
                    <button
                      type="button"
                      className="quickHudBtn isQuickToggle isManualPlayBtn"
                      title="เข้าไปควบคุมศิษย์เล่นเองในแนวนอน (สไตล์ RoV)"
                      aria-label="เข้าไปควบคุมศิษย์เล่นเองในแนวนอน"
                      onClick={() => {
                        if (engine?.enterManualControl()) {
                          enterManualLandscapeSession();
                          forceRefresh();
                        }
                      }}
                    >
                      <span aria-hidden="true">🎮</span>
                      <span className="quickToggleTxt">เล่นเอง</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Single-Row Bottom Dock */}
          <div id="sp" ref={spRef} className="pan">
            <button
              type="button"
              className="bt pri"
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

            <button type="button" className="bt isBld" onClick={() => openModal({ type: 'buildings' })}>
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

            <button type="button" className="bt isSect" onClick={() => openSectHub()}>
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

      {/* Top Overlay Notification Rail (Home screen, Manual Control & active Modals) */}
      {(homeVisible || Boolean(modal) || engineError || isManualMode) && renderNotifStack(false)}

      {/* Lazy-Loaded Modals */}
      <Suspense fallback={null}>
        {modal?.type === 'howToPlay' && <HowToPlayModal onClose={() => closeModal(true)} />}

        {modal?.type === 'victory' && <VictoryModal onClose={() => closeModal(true)} />}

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

        {engine && modal?.type === 'recruit' && (
          <RecruitModal
            engine={engine}
            onClose={() => closeModal(false)}
            onRefresh={forceRefresh}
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

        {engine && modal?.type === 'abyss' && (
          <AbyssModal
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
              setFollowSkillKey(null);
              setHomeVisible(true);
              setHud((prev) => (prev ? { ...prev, run: false } : prev));
              setEngineSession((n) => n + 1);
            }}
          />
        )}
      </Suspense>
    </main>
  );
}
