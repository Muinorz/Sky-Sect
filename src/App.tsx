import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  BuildingsModal,
  DiscipleDetailModal,
  MasterDetailModal,
  RosterModal,
  type RosterCategory,
} from './components/DiscipleModals';
import { GearModal } from './components/GearModal';
import { ManageModal, SettingsModal } from './components/ManageModal';
import { VillagerDetailModal } from './components/VillagerModals';
import { CP, RSB, STORY } from './game/constants';
import { SkySectEngine, computeHpTickBg, type HudSnapshot } from './game/engine';
import type { GearSlot } from './types/game';

type ActiveModal =
  | null
  | { type: 'roster'; category?: RosterCategory }
  | { type: 'disciple'; vsIdx: number; returnCategory?: RosterCategory }
  | { type: 'villager'; vsIdx: number; returnCategory?: RosterCategory }
  | { type: 'master' }
  | { type: 'buildings' }
  | { type: 'gear'; targetVsIdx: number | null; slotFilter: GearSlot | 'all'; returnToDisciple?: number }
  | { type: 'manage'; initialTab?: number }
  | { type: 'settings' }
  | { type: 'howToPlay' }
  | { type: 'story' }
  | { type: 'victory' };

function getFullscreenElement(): Element | null {
  const doc = document as Document & { webkitFullscreenElement?: Element | null };
  return document.fullscreenElement || doc.webkitFullscreenElement || null;
}

function enterAppFullscreen(): void {
  const el = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
  };
  try {
    if (el.requestFullscreen) {
      Promise.resolve(el.requestFullscreen()).catch(() => {});
    } else if (el.webkitRequestFullscreen) {
      Promise.resolve(el.webkitRequestFullscreen()).catch(() => {});
    }
  } catch {
    // ignore fullscreen restriction errors
  }
}

function exitAppFullscreen(): void {
  const doc = document as Document & {
    webkitExitFullscreen?: () => Promise<void> | void;
  };
  try {
    if (document.exitFullscreen) {
      Promise.resolve(document.exitFullscreen()).catch(() => {});
    } else if (doc.webkitExitFullscreen) {
      Promise.resolve(doc.webkitExitFullscreen()).catch(() => {});
    }
  } catch {
    // ignore
  }
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const spRef = useRef<HTMLDivElement | null>(null);
  const topRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SkySectEngine | null>(null);
  const justExitedFsRef = useRef(0);

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [toastMsg, setToastMsg] = useState('');
  const [toastShow, setToastShow] = useState(false);
  const [ticker, setTicker] = useState<{ msg: string; zoneIdx?: number }>({
    msg: '⚔️ แตะรับศิษย์ หรือดูศิษย์กำลังฝึกวิชาบนเกาะ',
  });
  const [modal, setModal] = useState<ActiveModal>(null);
  const [homeVisible, setHomeVisible] = useState(true);
  const [hudLTop, setHudLTop] = useState(64);
  const [spHeightPx, setSpHeightPx] = useState(72);
  const [isFullscreen, setIsFullscreen] = useState(() => !!getFullscreenElement());
  const [engineSession, setEngineSession] = useState(0);
  const [, setUiTick] = useState(0);

  const toastTimerRef = useRef<number>(0);
  const lastFsAttemptRef = useRef(0);

  useEffect(() => {
    const syncFs = () => setIsFullscreen(!!getFullscreenElement());
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);

    const handleGestureFullscreen = (ev: Event) => {
      if (getFullscreenElement()) return;
      const now = Date.now();
      if (now - justExitedFsRef.current < 400 || now - lastFsAttemptRef.current < 3000) return;
      const target = ev.target as HTMLElement | null;
      if (target?.closest?.('[data-fs-toggle="1"]')) return;
      lastFsAttemptRef.current = now;
      enterAppFullscreen();
    };

    window.addEventListener('click', handleGestureFullscreen, true);

    return () => {
      document.removeEventListener('fullscreenchange', syncFs);
      document.removeEventListener('webkitfullscreenchange', syncFs);
      window.removeEventListener('click', handleGestureFullscreen, true);
    };
  }, []);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const eng = new SkySectEngine(el, {
      onHud: (snap) => {
        setHud(snap);
      },
      onToast: (msg) => {
        setToastMsg(msg);
        setToastShow(true);
        if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = window.setTimeout(() => setToastShow(false), 2900);
      },
      onVictory: () => {
        setModal({ type: 'victory' });
      },
      onTicker: (msg, zoneIdx) => {
        setTicker({ msg, zoneIdx });
      },
      onSelectActor: (actor) => {
        if (actor.kind === 'disciple') {
          setModal({ type: 'disciple', vsIdx: actor.vsIdx });
        } else if (actor.kind === 'villager') {
          setModal({ type: 'villager', vsIdx: actor.vsIdx });
        } else {
          setModal({ type: 'master' });
        }
      },
    });
    engineRef.current = eng;

    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      eng.dispose();
      engineRef.current = null;
    };
  }, [engineSession]);

  const isRunning = !!hud?.run;
  useEffect(() => {
    if (!isRunning) return;
    const syncHeights = () => {
      if (spRef.current) {
        const h = spRef.current.offsetHeight || 72;
        engineRef.current?.setSpHeight(h);
        setSpHeightPx(h);
      }
      if (topRef.current) {
        const rect = topRef.current.getBoundingClientRect();
        const topBottom = rect.bottom > 0 ? Math.ceil(rect.bottom) : (topRef.current.offsetHeight || 48) + 10;
        setHudLTop(topBottom + 8);
      }
    };
    syncHeights();
    const ro = new ResizeObserver(syncHeights);
    if (spRef.current) ro.observe(spRef.current);
    if (topRef.current) ro.observe(topRef.current);
    window.addEventListener('resize', syncHeights);
    document.addEventListener('fullscreenchange', syncHeights);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', syncHeights);
      document.removeEventListener('fullscreenchange', syncHeights);
    };
  }, [isRunning]);

  const engine = engineRef.current;

  useEffect(() => {
    engineRef.current?.setModalOpen(Boolean(modal));
  }, [modal]);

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

  const eqInvCount = engine?.sect.st.eqInv?.filter((x) => x.slot === 'weapon').length ?? 0;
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
  const rosterBadgeCount =
    recruitQueue + pillReadyCount + (hud?.tiredWorkersCount ?? 0);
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

  return (
    <main className="fixed inset-0 h-full w-full overflow-hidden">
      {/* Dedicated WebGL Mount Container */}
      <div ref={mountRef} className="fixed inset-0 h-full w-full" />

      {/* Home Overlay */}
      {homeVisible && hud && (
        <div id="home">
          <h1>⛩ สำนักเซียนลอยฟ้า</h1>
          <div className="sub">รับศิษย์ ปลุกสายพลัง สุ่มยุทธภัณฑ์ พัฒนาสำนัก และรุมล่าบอสบนหมู่เกาะอสูร</div>
          <div className="hb">
            {hud.saveExists && (
              <button
                type="button"
                className="go"
                onClick={() => {
                  setHomeVisible(false);
                  engine?.continueSavedGame();
                }}
              >
                ▶ เล่นต่อ ({hud.saveSummary})
              </button>
            )}
            <button
              type="button"
              className={hud.saveExists ? 'go sec' : 'go'}
              onClick={() => {
                setModal(null);
                setHomeVisible(false);
                engine?.startNewGame();
              }}
            >
              {hud.saveExists ? '✨ เริ่มใหม่' : '▶ เริ่มสร้างสำนัก'}
            </button>
            <button
              type="button"
              className="go sec"
              onClick={() => setModal({ type: 'howToPlay' })}
            >
              ❓ วิธีเล่น
            </button>
          </div>
          {!isFullscreen && (
            <div className="fsHint">⛶ แตะที่ใดก็ได้บนหน้าจอเพื่อเข้าสู่โหมดเต็มจอ</div>
          )}
        </div>
      )}

      {/* Active HUD */}
      {hud && hud.run && (
        <>
          <div id="top" ref={topRef}>
            <div
              className="pan bar isClickable"
              role="button"
              tabIndex={0}
              title="แตะเพื่อเปิดคลัง & เพิ่ม/ลดเงินและทรัพยากร"
              onClick={() => openModal({ type: 'manage', initialTab: 1 })}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  openModal({ type: 'manage', initialTab: 1 });
                }
              }}
            >
              <span className="era">{hud.eraText}</span>
              <span className="g">
                🪙 <b>{Math.floor(hud.gems).toLocaleString('en')}</b>
              </span>
              <span className="r">
                🪵 <b>{hud.wood}</b>
                <span className="cap">/{hud.capR}</span>
              </span>
              <span className="s">
                🪨 <b>{hud.stone}</b>
                <span className="cap">/{hud.capR}</span>
              </span>
              <span className="d">
                🟤 <b>{hud.dirt}</b>
                <span className="cap">/{hud.capR}</span>
              </span>
              <span className="w">
                💧 <b>{hud.water}</b>
                <span className="cap">/{hud.capR}</span>
              </span>
              <span className="f">
                🌾 <b>{hud.food}</b>
              </span>
              <span title="ประชากรรวมในสำนัก (ชาวบ้าน + ศิษย์ ไม่เกิน 10 คน)">
                👥 <b>{hud.popW + hud.popE}</b>
                <span className="cap">/{hud.totalPopCap}</span>
              </span>
              <span>
                👷 <b>{hud.popW}</b>
                <span className="cap">/{hud.workCap}</span>
              </span>
              <span>
                🌟 <b>{hud.popE}</b>/{hud.eliteCap}
              </span>
              <span className="e">
                🔮 <b>{Math.floor(engine?.sect.st.es ?? 0)}</b>
              </span>
            </div>

            <div className="topActions">
              <button
                type="button"
                id="topStory"
                className={`pan topStoryBtn${hud.unreadStoryCount > 0 ? ' hasUnread' : ''}`}
                title="บันทึกเนื้อเรื่องสำนัก"
                onClick={() => {
                  engine?.markStoriesRead();
                  openModal({ type: 'story' });
                }}
              >
                <span>📜 เนื้อเรื่อง</span>
                {hud.unreadStoryCount > 0 && (
                  <span className="topStoryBadge">{hud.unreadStoryCount}</span>
                )}
              </button>
              <button
                type="button"
                id="topWh"
                className="pan topIconBtn"
                title="คลังเก็บของสำนัก"
                onClick={() => openModal({ type: 'manage', initialTab: 1 })}
              >
                📦
              </button>
              <button
                type="button"
                id="topCfg"
                className="pan topIconBtn"
                title="ตั้งค่า & ระบบเกม"
                onClick={() => openModal({ type: 'settings' }, true)}
              >
                ⚙️
              </button>
            </div>
          </div>

          {/* Sub-HUD Row: Left Quest/Ticker + Center/Right Monster Boss Bar */}
          <div id="subHud" style={{ top: `${hudLTop}px` }}>
            <div id="hudL">
              <div id="qb" className="pan">
                <div className="qbMain">
                  <span>🎯 {hud.questText}</span>
                  {!hud.questDone && hud.questReward > 0 && (
                    <span id="qrew">(รางวัล +💎{hud.questReward})</span>
                  )}
                </div>
                {hud.buildStatus ? (
                  hud.buildStatus.mode === 'building' ? (
                    <button
                      type="button"
                      className="qbGoalBox isActive isOneRow"
                      title="แตะเพื่อดูหรือเปลี่ยนเป้าหมายก่อสร้าง"
                      onClick={() => openModal({ type: 'buildings' })}
                    >
                      <div
                        className="qbOneRowFill"
                        style={{ width: `${Math.max(4, hud.buildStatus.pct)}%` }}
                      />
                      <div className="qbGoalHead">
                        <span className="qbGoalTitle">
                          {`🔨 ${hud.buildStatus.upgrade ? 'อัปเกรด' : 'สร้าง'}: ${hud.buildStatus.title}`}
                        </span>
                        <span className="qbGoalPct">
                          {hud.buildStatus.remSec != null && hud.buildStatus.remSec > 0
                            ? `${hud.buildStatus.pct}% · ${Math.max(1, Math.ceil(hud.buildStatus.remSec))}วิ`
                            : `${hud.buildStatus.pct}%`}
                        </span>
                      </div>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="qbGoalBox"
                      title="แตะเพื่อดูหรือเปลี่ยนเป้าหมายก่อสร้าง"
                      onClick={() => openModal({ type: 'buildings' })}
                    >
                      <div className="qbGoalHead">
                        <span className="qbGoalTitle">
                          {`📐 เป้าหมาย${hud.buildStatus.upgrade ? 'อัปเกรด' : 'สร้าง'}: ${hud.buildStatus.title}${
                            hud.buildStatus.pinned ? ' 📌' : ''
                          }`}
                        </span>
                        <span className="qbGoalPct">
                          {hud.buildStatus.mode === 'paused' ? '⏸️ หยุด' : `${hud.buildStatus.pct}%`}
                        </span>
                      </div>
                      {hud.buildStatus.reqs && hud.buildStatus.reqs.length > 0 && (
                        <div className="qbReqs">
                          {hud.buildStatus.reqs.map((r, idx) => (
                            <span key={idx} className={r.ok ? 'ok' : ''}>
                              {r.icon} {r.have}/{r.need}
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="qbProg">
                        <div
                          className="qbProgFill"
                          style={{ width: `${Math.max(4, hud.buildStatus.pct)}%` }}
                        />
                      </div>
                    </button>
                  )
                ) : (
                  hud.subGoalText &&
                  hud.subGoalText !== hud.questText && (
                    <div className="qbGoal">{hud.subGoalText}</div>
                  )
                )}
              </div>
              {hud.nextLockedZone && (
                <button
                  type="button"
                  id="nextIslHud"
                  className="pan"
                  title="แตะเพื่อส่องดูเกาะอสูรถัดไปและเงื่อนไขสลายหมอก"
                  onClick={() => {
                    engine?.focusZone(hud.nextLockedZone!.idx);
                    forceRefresh();
                  }}
                >
                  <span className="nextIslTitle">
                    🌫️ เกาะ {hud.nextLockedZone.idx + 1}: {hud.nextLockedZone.name}
                  </span>
                  <span className="nextIslReqs">
                    {hud.nextLockedZone.idx > 0 && (
                      <span className={hud.nextLockedZone.prevKilled ? 'ok' : ''}>
                        บอส {hud.nextLockedZone.idx} {hud.nextLockedZone.prevKilled ? '✅' : '⏳'}
                      </span>
                    )}
                    <span className={hud.nextLockedZone.maxLv >= hud.nextLockedZone.reqLv ? 'ok' : ''}>
                      Lv.{hud.nextLockedZone.maxLv}/{hud.nextLockedZone.reqLv}{' '}
                      {hud.nextLockedZone.maxLv >= hud.nextLockedZone.reqLv ? '✅' : '⏳'}
                    </span>
                  </span>
                </button>
              )}
              <div
                id="tick"
                onClick={() => {
                  if (ticker.zoneIdx != null && engine) {
                    engine.setViewIsland(1);
                    engine.setZoneIndex(ticker.zoneIdx);
                  }
                }}
              >
                {ticker.msg}
              </div>
            </div>

            {hud.viewIsl === 1 && bossZone && bossEntry && (
              <div id="bh" className={hud.zoneLocked ? 'isLocked' : ''}>
                <div className="zn">
                  {hud.zoneLocked ? '🌫️ ' : ''}
                  {hud.zoneIdx + 1}. {bossZone.n} ({bossZone.lr})
                  {engine && engine.sect.st.wt ? ` · 🌐+${engine.sect.st.wt}` : ''}
                </div>
                {hud.zoneLocked ? (
                  <>
                    <div className="mistTag">🔒 ปกคลุมด้วยหมอกทมิฬ</div>
                    <div className="mistReq">
                      {hud.zoneIdx > 0 && (
                        <span>
                          ปราบบอสชั้น {hud.zoneIdx} {hud.zonePrevKilled ? '✅' : '⏳'}
                        </span>
                      )}
                      <span>
                        ศิษย์ Lv.{hud.maxDiscipleLv}/{hud.zoneUnlockReqLv}{' '}
                        {hud.maxDiscipleLv >= hud.zoneUnlockReqLv ? '✅' : '⏳'}
                      </span>
                    </div>
                  </>
                ) : (
                  <>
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
                    </div>
                    <div className="ht">
                      {bossEntry.hp > 0
                        ? `บอส HP ${bossHp.toLocaleString('en')} / ${Math.ceil(bossMax).toLocaleString('en')}`
                        : `✨ บอสเกิดใหม่ใน ${Math.ceil(bossEntry.rs)} วิ`}
                    </div>
                  </>
                )}
                {engine && (
                  <div className="zb">
                    <button
                      type="button"
                      className={hud.zoneIdx <= 0 ? 'lk' : ''}
                      disabled={hud.zoneIdx <= 0}
                      onClick={() => engine.focusZone(hud.zoneIdx - 1)}
                    >
                      ◀ ก่อนหน้า
                    </button>
                    <button type="button" onClick={() => engine.setViewIsland(0)}>
                      ⛩️ สำนัก
                    </button>
                    <button
                      type="button"
                      className={hud.zoneIdx + 1 >= engine.sect.IS.length ? 'lk' : ''}
                      disabled={hud.zoneIdx + 1 >= engine.sect.IS.length}
                      onClick={() => engine.focusZone(hud.zoneIdx + 1)}
                    >
                      ถัดไป ▶
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <div
            id="svf"
            className={hud.savingFlash ? 'on' : ''}
            style={{ bottom: `calc(max(10px, env(safe-area-inset-bottom)) + ${spHeightPx + 10}px)` }}
          >
            💾 บันทึกอัตโนมัติแล้ว
          </div>

          {/* Followed Actor Floating Choice Bar */}
          {hud.followedActor && !modal && (
            <div
              id="followBar"
              className="pan"
              style={{ bottom: `calc(max(10px, env(safe-area-inset-bottom)) + ${spHeightPx + 10}px)` }}
            >
              <div className="followMeta">
                <div className="followHead">
                  <span className="followTag">👁️ กำลังติดตาม</span>
                  <span className="followName" style={{ color: hud.followedActor.color }}>
                    {hud.followedActor.icon} {hud.followedActor.name}
                  </span>
                  <span className="followSub">{hud.followedActor.sub}</span>
                </div>
                <div className="followActRow">
                  <span className="followAct">{hud.followedActor.activity}</span>
                  {hud.followedActor.barKind !== 'none' && (
                    <span className="followBarStat">{hud.followedActor.barLabel}</span>
                  )}
                </div>
                {hud.followedActor.barKind !== 'none' && (
                  <div className={`followTrack ${hud.followedActor.barKind}`}>
                    <i style={{ width: `${hud.followedActor.pct}%` }} />
                  </div>
                )}
              </div>
              <div className="followBtns">
                <button
                  type="button"
                  className="followInfoBtn"
                  onClick={() => engine?.openFollowedActorInfo()}
                >
                  🪪 ดูข้อมูล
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
          )}

          {/* Compact Quick Controls + Camera Toggle above bottom dock */}
          <div
            id="hudQuick"
            style={{ bottom: `calc(max(10px, env(safe-area-inset-bottom)) + ${spHeightPx + 10}px)` }}
          >
            <button
              type="button"
              className={`quickHudBtn${hud.viewIsl === 1 ? ' isWarn' : ''}`}
              title={hud.viewIsl === 1 ? 'สลับมุมมองกลับสำนัก' : 'ส่องดูหมู่เกาะอสูร'}
              onClick={() => {
                engine?.setViewIsland(hud.viewIsl === 1 ? 0 : 1);
                forceRefresh();
              }}
            >
              {hud.viewIsl === 1 ? '⛩️ สำนัก' : '🐉 เกาะอสูร'}
            </button>
            <button
              type="button"
              className={`quickHudBtn${engine?.sect.st.raid && !engine?.sect.st.rest ? ' isActive' : ''}`}
              title="สั่งศิษย์ออกบุกเกาะอสูร หรือเรียกกลับพักฟื้นในสำนัก"
              onClick={() => {
                engine?.toggleRaid();
                forceRefresh();
              }}
            >
              {engine?.sect.st.raid && !engine?.sect.st.rest ? '⚔️ กำลังบุก' : '🏠 พักสำนัก'}
            </button>
            <button
              type="button"
              id="camSwitch"
              className={`pan${hud.camMode === 'orbit' ? ' isOrbit' : ''}`}
              title="แตะเพื่อสลับโหมดลากหน้าจอ ย้าย / หมุน"
              aria-label={hud.camMode === 'pan' ? 'โหมดกล้อง: ย้าย (แตะเพื่อสลับเป็นหมุน)' : 'โหมดกล้อง: หมุน (แตะเพื่อสลับเป็นย้าย)'}
              onClick={() => engine?.toggleCamMode()}
            >
              {hud.camMode === 'pan' ? '✋ ย้าย' : '🔄 หมุน'}
            </button>
          </div>

          {/* Single-Row Bottom Dock */}
          <div id="sp" ref={spRef} className="pan">
            <button
              type="button"
              className={`bt pri${
                hud.popW + hud.popE < hud.totalPopCap && (hud.popE < hud.eliteCap || hud.popW < hud.workCap) ? '' : ' off'
              }`}
              onClick={() => openModal({ type: 'roster', category: 'all' })}
            >
              <span className="ic">👥</span>
              <span>ศิษย์ &amp; ชาวบ้าน</span>
              <span className="co">
                {hud.popW + hud.popE}/{hud.totalPopCap} (🌟{hud.popE} · 👷{hud.popW})
              </span>
              {rosterBadgeCount > 0 && <span className="bdg">{rosterBadgeCount}</span>}
            </button>

            <button
              type="button"
              className="bt"
              onClick={() => openModal({ type: 'buildings' })}
            >
              <span className="ic">🏗</span>
              <span>ตึกสำนัก</span>
              <span className="co">Lv.{engine?.sect.BL(40) ?? 0}</span>
            </button>

            <button
              type="button"
              className="bt gacha"
              onClick={() => openModal({ type: 'gear', targetVsIdx: null, slotFilter: 'weapon' })}
            >
              <span className="ic">🎲</span>
              <span>สุ่มอาวุธ</span>
              <span className="co">คลัง {eqInvCount}</span>
              {eqInvCount > 0 && <span className="bdg">{eqInvCount}</span>}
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

      {/* Toast */}
      <div
        id="toast"
        className={toastShow ? 'show' : ''}
        style={{ bottom: `calc(max(10px, env(safe-area-inset-bottom)) + ${hud?.run ? spHeightPx + 48 : 24}px)` }}
      >
        {toastMsg}
      </div>

      {/* How to Play Modal */}
      {modal?.type === 'howToPlay' && (
        <div className="ov" onClick={() => closeModal(true)}>
          <div className="card cardCompact" onClick={(e) => e.stopPropagation()}>
            <div className="cardHead">
              <h2>❓ คู่มือเจ้าสำนัก</h2>
            </div>
            <div className="cardBody">
              <div className="ddesc" style={{ gap: 5, padding: '7px 10px' }}>
                <div>
                  <b>1. บังคับกล้อง 3D &amp; ติดตาม:</b> กดปุ่ม <b>✋ ย้าย / 🔄 หมุน</b> มุมขวาล่างเพื่อสลับโหมดลาก (หรือคลิกขวา/Shift+ลาก) · ถ่างนิ้ว/ลูกกลิ้งเพื่อซูม · แตะคน 1 ครั้งเพื่อ<b>ติดตาม</b>และเลือกเปิดดูข้อมูลได้ทันที
                </div>
                <div>
                  <b>2. ศิษย์ ชาวบ้าน &amp; สายพลัง:</b> กด <b>👥 ศิษย์ &amp; ชาวบ้าน</b> เพื่อรับศิษย์เอกและชาวบ้านเข้าสำนัก ชาวบ้านมีนิสัยติดตัวตามธรรมชาติและฝึกความชำนาญเพิ่มได้ ส่วนศิษย์เอกทุกคนเริ่ม Lv.1 เท่ากันและจะสุ่มปลุก 1 ใน 5 สายพลัง (กระบี่, กายา, ธาตุ, โอสถ, ค่ายกล) อัตโนมัติเมื่อถึง Lv.10
                </div>
                <div>
                  <b>3. อาวุธและชุดประจำสาย:</b> ใช้ 🪙 หรือ 🔮 <b>สุ่มอาวุธ</b> หลากสไตล์ที่หอหลอมศาสตรา (เปลี่ยนท่าโจมตีพื้นฐานตามอาวุธ) และฟาร์มวัตถุดิบจากเกาะอสูรมาอัปเกรด <b>อาวุธ/หมวก/เกราะ/รองเท้า/กำไล</b> ประจำตัวศิษย์ทั้ง 5 ช่องในหน้าข้อมูลศิษย์
                </div>
                <div>
                  <b>4. หมู่เกาะอสูรและหมอกนิรันดร์:</b> ปราบบอสแต่ละเกาะและพัฒนาศิษย์ถึงเลเวลที่กำหนด เพื่อสลายหมอกทมิฬเปิดเกาะอสูรชั้นถัดไปได้ไม่มีที่สิ้นสุด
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

      {/* Story Chronicle Modal — renders only unlocked chapters reached so far */}
      {engine && modal?.type === 'story' && (() => {
        const unlockedKeys = engine.getUnlockedStoryKeys();
        return (
          <div className="ov" onClick={() => closeModal(false)}>
            <div className="card cardCompact cardStory" onClick={(e) => e.stopPropagation()}>
              <div className="cardHead storyHead">
                <h2>📜 บันทึกเนื้อเรื่องสำนัก</h2>
                <div className="cardSubMeta">
                  บันทึกเรื่องราวที่เดินทางมาถึงแล้ว {unlockedKeys.length} บท
                </div>
              </div>
              <div className="cardBody storyBody">
                {unlockedKeys.length === 0 ? (
                  <div className="storyScrollPanel">
                    <div className="storyProse">
                      <p>ยังไม่มีบันทึกเนื้อเรื่องในตอนนี้</p>
                    </div>
                  </div>
                ) : (
                  <div className="storyChronicleList">
                    {unlockedKeys.map((key) => {
                      const entry = STORY[key];
                      if (!entry) return null;
                      return (
                        <article key={key} className="storyScrollPanel">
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
                      );
                    })}
                  </div>
                )}
              </div>
              <div className="cardFoot storyFoot">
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
          <div className="card cardCompact" onClick={(e) => e.stopPropagation()}>
            <div className="cardHead">
              <h1>🌟 นครลอยฟ้าเกรียงไกร!</h1>
            </div>
            <div className="cardBody">
              <div className="storyScrollPanel">
                <div className="storyProse">
                  <p>
                    ท่านและศิษย์เอกได้พิชิตภารกิจหลักทั้งหมด และสร้างสำนักเซียนลอยฟ้าให้รุ่งเรืองเหนือหมู่เมฆแล้ว
                    (ยังสามารถเล่นต่อ จุติโลกอสูร และสะสมยุทธภัณฑ์ระดับเซียนต่อได้!)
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
          initialCategory={modal.category ?? 'all'}
          onSelectDisciple={(vsIdx, fromCategory) =>
            setModal({ type: 'disciple', vsIdx, returnCategory: fromCategory })
          }
          onSelectVillager={(vsIdx, fromCategory) =>
            setModal({ type: 'villager', vsIdx, returnCategory: fromCategory })
          }
          onOpenBuildings={() => setModal({ type: 'buildings' })}
          onClose={() => closeModal(false)}
          onRefresh={forceRefresh}
        />
      )}

      {engine && modal?.type === 'disciple' && (
        <DiscipleDetailModal
          engine={engine}
          vsIdx={modal.vsIdx}
          onBackToRoster={() =>
            setModal({ type: 'roster', category: modal.returnCategory ?? 'all' })
          }
          onOpenGearPicker={(slot) =>
            setModal({
              type: 'gear',
              targetVsIdx: modal.vsIdx,
              slotFilter: slot,
              returnToDisciple: modal.vsIdx,
            })
          }
          onClose={() => closeModal(false)}
          onRefresh={forceRefresh}
        />
      )}

      {engine && modal?.type === 'villager' && (
        <VillagerDetailModal
          engine={engine}
          vsIdx={modal.vsIdx}
          onBackToRoster={() =>
            setModal({ type: 'roster', category: modal.returnCategory ?? 'all' })
          }
          onOpenBuildings={() => setModal({ type: 'buildings' })}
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

      {engine && modal?.type === 'gear' && (
        <GearModal
          engine={engine}
          targetVsIdx={modal.targetVsIdx}
          initialFilter={modal.slotFilter}
          onClose={() => {
            if (modal.returnToDisciple != null) {
              setModal({ type: 'disciple', vsIdx: modal.returnToDisciple });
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

      {engine && modal?.type === 'settings' && hud && (
        <SettingsModal
          engine={engine}
          lastSaveInfo={hud.lastSaveInfo}
          xrOn={hud.xrOn}
          labelMode={hud.labelMode}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onRefresh={forceRefresh}
          onClose={() => closeModal(true)}
          onOpenHowToPlay={() => setModal({ type: 'howToPlay' })}
          onReturnHome={() => {
            engine.saveGame(false);
            setModal(null);
            setHomeVisible(true);
            setEngineSession((n) => n + 1);
          }}
        />
      )}
    </main>
  );
}
