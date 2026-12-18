import {
  memo,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { computeHpTickBg, SkySectEngine, type HudSnapshot } from '../game/engine';
import {
  enterAppFullscreen,
  exitAppFullscreen,
  fmtCompactRes,
  toLightInk,
} from '../utils/hudHelpers';
import { PWAUpdateButton } from './PWAInstallButton';
import { CharacterPortrait } from './SectArtwork';

interface ManualControlHudProps {
  engine: SkySectEngine | null;
  hud: HudSnapshot;
  isFullscreen: boolean;
  isVirtualLandscape: boolean;
  onOpenSettings: () => void;
  modalOpen: boolean;
}

const JOYSTICK_MAX_RADIUS = 44;

export const ManualControlHud = memo(function ManualControlHud({
  engine,
  hud,
  isFullscreen,
  isVirtualLandscape,
  onOpenSettings,
  modalOpen,
}: ManualControlHudProps) {
  const manual = hud.manualControl;
  const fa = hud.followedActor;
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joyActive, setJoyActive] = useState(false);
  const [joyOrigin, setJoyOrigin] = useState<{ x: number; y: number } | null>(null);
  const [burstMap, setBurstMap] = useState<Record<string, boolean>>({});

  const joyZoneRef = useRef<HTMLDivElement | null>(null);
  const joyOriginRef = useRef<{ x: number; y: number } | null>(null);
  const joyPointerIdRef = useRef<number | null>(null);
  const heldKeysRef = useRef<Set<string>>(new Set());
  const burstTimersRef = useRef<Record<string, number>>({});

  const triggerBurst = (key: string) => {
    const prevTimer = burstTimersRef.current[key];
    if (prevTimer) window.clearTimeout(prevTimer);
    setBurstMap((prev) => ({ ...prev, [key]: false }));
    window.requestAnimationFrame(() => {
      setBurstMap((prev) => ({ ...prev, [key]: true }));
      burstTimersRef.current[key] = window.setTimeout(() => {
        setBurstMap((prev) => {
          if (!prev[key]) return prev;
          const next = { ...prev };
          delete next[key];
          return next;
        });
        delete burstTimersRef.current[key];
      }, 260);
    });
  };

  useEffect(() => {
    const timers = burstTimersRef.current;
    return () => {
      for (const k in timers) {
        window.clearTimeout(timers[k]);
      }
    };
  }, []);

  const toLocalInZone = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const zone = joyZoneRef.current;
    if (!zone) return null;
    if (isVirtualLandscape) {
      const stageX = clientY;
      const stageY = (window.innerWidth || 1) - clientX;
      return {
        x: stageX - zone.offsetLeft,
        y: stageY - zone.offsetTop,
      };
    }
    const rect = zone.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const resetJoystick = () => {
    joyPointerIdRef.current = null;
    joyOriginRef.current = null;
    setJoyOrigin(null);
    setJoyActive(false);
    setKnob({ x: 0, y: 0 });
    engine?.setManualJoystick(0, 0);
  };

  const handleJoyPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== null) return;
    e.stopPropagation();
    const pt = toLocalInZone(e.clientX, e.clientY);
    if (!pt) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    joyPointerIdRef.current = e.pointerId;
    joyOriginRef.current = pt;
    setJoyOrigin(pt);
    setJoyActive(true);
    setKnob({ x: 0, y: 0 });
    engine?.setManualJoystick(0, 0);
  };

  const handleJoyPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    const origin = joyOriginRef.current;
    const pt = toLocalInZone(e.clientX, e.clientY);
    if (!origin || !pt) return;
    let dx = pt.x - origin.x;
    let dy = pt.y - origin.y;
    const dist = Math.hypot(dx, dy);
    if (dist > JOYSTICK_MAX_RADIUS) {
      dx = (dx / dist) * JOYSTICK_MAX_RADIUS;
      dy = (dy / dist) * JOYSTICK_MAX_RADIUS;
    }
    setKnob({ x: dx, y: dy });
    engine?.setManualJoystick(dx / JOYSTICK_MAX_RADIUS, dy / JOYSTICK_MAX_RADIUS);
  };

  const handleJoyPointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
    resetJoystick();
  };

  useEffect(() => {
    const syncKeysToJoystick = () => {
      if (joyPointerIdRef.current !== null) return;
      const keys = heldKeysRef.current;
      let jx = 0;
      let jy = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) jx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) jx += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) jy -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) jy += 1;
      const len = Math.hypot(jx, jy);
      if (len > 0) {
        jx /= len;
        jy /= len;
        setKnob({ x: jx * JOYSTICK_MAX_RADIUS, y: jy * JOYSTICK_MAX_RADIUS });
        setJoyActive(true);
        engine?.setManualJoystick(jx, jy);
      } else {
        setKnob({ x: 0, y: 0 });
        setJoyActive(false);
        engine?.setManualJoystick(0, 0);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (modalOpen) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      const code = e.code;
      if (
        code === 'KeyW' ||
        code === 'KeyA' ||
        code === 'KeyS' ||
        code === 'KeyD' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight'
      ) {
        e.preventDefault();
        if (!heldKeysRef.current.has(code)) {
          heldKeysRef.current.add(code);
          syncKeysToJoystick();
        }
        return;
      }
      if (e.repeat) return;
      if (code === 'Space' || code === 'KeyJ') {
        e.preventDefault();
        triggerBurst('atk');
        engine?.triggerManualAttack();
      } else if (code === 'Digit1' || code === 'KeyQ') {
        e.preventDefault();
        triggerBurst('s0');
        engine?.triggerManualSkill(0);
      } else if (code === 'Digit2' || code === 'KeyE') {
        e.preventDefault();
        triggerBurst('s1');
        engine?.triggerManualSkill(1);
      } else if (code === 'Digit3' || code === 'KeyR') {
        e.preventDefault();
        triggerBurst('s2');
        engine?.triggerManualSkill(2);
      } else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyK') {
        e.preventDefault();
        triggerBurst('dash');
        engine?.triggerManualDash();
      } else if (code === 'KeyC') {
        e.preventDefault();
        triggerBurst('jump');
        engine?.triggerManualJump();
        engine?.setManualGlideHeld(true);
      } else if (code === 'KeyF' || code === 'KeyL') {
        e.preventDefault();
        triggerBurst('guard');
        engine?.triggerManualGuard();
      } else if (code === 'KeyG') {
        e.preventDefault();
        engine?.triggerManualEdgeCross();
      } else if (code === 'Escape') {
        e.preventDefault();
        engine?.exitManualControl();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'KeyC') {
        engine?.setManualGlideHeld(false);
      }
      if (heldKeysRef.current.delete(e.code)) {
        syncKeysToJoystick();
      }
    };

    const onBlur = () => {
      heldKeysRef.current.clear();
      engine?.setManualGlideHeld(false);
      resetJoystick();
    };

    if (modalOpen) {
      engine?.setManualGlideHeld(false);
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      heldKeysRef.current.clear();
      engine?.setManualGlideHeld(false);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [engine, modalOpen]);

  const vsIdx = manual.vsIdx ?? fa?.vsIdx ?? 0;
  const vEntity = engine?.world.vs[vsIdx];
  const chargeCur = fa?.chargeCur ?? 0;
  const chargeMax = fa?.chargeMax ?? 0;
  const chargeReady = chargeMax > 0 && chargeCur >= chargeMax;
  const chargeUnleashing = !!fa?.isChargeUnleashing;
  const basic = fa?.basicAtk;
  const gs = fa?.guardSkill;
  const guardActive = (gs?.activeRem ?? 0) > 0.05;
  const guardCooling = !guardActive && (gs?.cdRem ?? 0) > 0.05;
  const guardDeg =
    gs && gs.cdMax > 0 ? `${Math.round(Math.min(1, gs.cdRem / gs.cdMax) * 360)}deg` : '0deg';
  const dashCooling = !manual.dashActive && manual.dashCd > 0.05;
  const dashDeg =
    manual.dashCdMax > 0
      ? `${Math.round(Math.min(1, manual.dashCd / manual.dashCdMax) * 360)}deg`
      : '0deg';
  const skills = fa?.skills ?? [];
  const target = manual.nearbyTarget;
  const targetPct = target ? Math.max(0, Math.min(100, Math.round((target.hp / target.maxHp) * 100))) : 0;
  const warpCast = manual.warpCast;
  const warpLocked = !!manual.ceremonyLocked;
  const edgeAct = !warpCast && !chargeUnleashing && !warpLocked ? manual.edgeJump : null;
  const edgeOnAtkBtn = !!edgeAct && manual.locKind === 'sect';
  const edgeDedicated = !!edgeAct && manual.locKind !== 'sect';
  const atkEdge = edgeOnAtkBtn ? edgeAct : null;
  const abyssDedicatedWork =
    !warpCast && !chargeUnleashing && !warpLocked && manual.locKind === 'abyss' && !!manual.workAction && !!target?.inRange
      ? manual.workAction
      : null;
  const workAct =
    !warpCast && !chargeUnleashing && !warpLocked && !atkEdge && !abyssDedicatedWork ? manual.workAction : null;
  const workDeg = workAct ? `${Math.round(Math.max(0, Math.min(100, workAct.pct)) * 3.6)}deg` : '0deg';
  const fmtWorkSec = (sec: number): string => {
    const s = Math.max(0.1, sec);
    return s >= 10 ? `${Math.ceil(s)}วิ` : `${s.toFixed(1)}วิ`;
  };

  const warpBusy = !!warpCast;
  const isSectHere = manual.locKind === 'sect';
  const isTowerHere = manual.locKind === 'tower';
  const isAbyssHere = manual.locKind === 'abyss';
  const isSectWarping = warpCast?.dest === 'sect';
  const isTowerWarping = warpCast?.dest === 'tower';
  const isAbyssWarping = warpCast?.dest === 'abyss';
  const targetToneClass = target?.tierTone
    ? ` isTone-${target.tierTone}`
    : target?.isBoss
    ? ' isBoss'
    : '';
  const targetTickBg =
    target && !target.isProgress ? computeHpTickBg(target.maxHp, 12) : 'none';

  return (
    <div
      id="manualHud"
      className={`${modalOpen ? 'isPausedModal' : ''}${
        manual.locKind !== 'sect' ? ' isCombatHud' : ''
      }`}
    >
      {/* Top-Center Flush Target HUD (independent of left/right flex rows so nothing shifts) */}
      {target && (
        <div
          className={`manualTargetCard${target.isBoss ? ' isBoss' : ''}${targetToneClass}${
            target.isProgress ? ' isWorkTarget' : ''
          }`}
          title={target.zoneName || undefined}
        >
          <div className="manualTargetBar">
            <i
              className="manualTargetFill"
              style={{ width: `${targetPct}%` }}
            />
            {targetTickBg !== 'none' && (
              <i
                className="manualTargetTicks"
                style={{ backgroundImage: targetTickBg }}
                aria-hidden="true"
              />
            )}
            <span className="manualTargetBarName">
              <span className="manualTargetBarIcon" aria-hidden="true">
                {target.icon}
              </span>
              <span className="manualTargetBarTitle">{target.name}</span>
              {target.lv ? (
                <span className="manualTargetBarLv">Lv.{target.lv}</span>
              ) : target.lvLabel ? (
                <span className="manualTargetBarLv">{target.lvLabel}</span>
              ) : null}
            </span>
            <span className="manualTargetBarHp">
              {target.isProgress
                ? `${targetPct}%${
                    target.remSec && target.remSec > 0.05 ? ` · ${fmtWorkSec(target.remSec)}` : ''
                  }`
                : `${fmtCompactRes(target.hp)}/${fmtCompactRes(target.maxHp)}`}
            </span>
          </div>
          {target.isProgress ? (
            target.subText && <div className="manualTargetMetaRow isWork">{target.subText}</div>
          ) : (
            <div className="manualTargetMetaRow">
              <div className="manualTargetMetaGroup">
                {target.rankLabel && (
                  <span className="manualTargetRankTag">{target.rankLabel}</span>
                )}
                {target.cp != null && (
                  <span className="manualTargetStat isCp" title="พลังรบ">
                    ⚡{fmtCompactRes(target.cp)}
                  </span>
                )}
              </div>
              <div className="manualTargetMetaGroup">
                {target.atk != null && (
                  <span className="manualTargetStat isAtk" title="พลังโจมตี">
                    ⚔️{fmtCompactRes(target.atk)}
                  </span>
                )}
                {target.def != null && (
                  <span className="manualTargetStat isDef" title="พลังป้องกัน">
                    🛡️{fmtCompactRes(target.def)}
                  </span>
                )}
                <span className="manualTargetPct">{targetPct}%</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Top RoV Bar: Hero Card + Quick Warp & Exit */}
      <div className="manualTopBar">
        <div className="manualHeroCard">
          <span
            className="manualHeroPortrait"
            style={{ borderColor: toLightInk(fa?.color || '#38bdf8', '#0284c7') }}
          >
            <CharacterPortrait
              kind="disciple"
              disciple={vEntity?.sx}
              vsIdx={vsIdx}
              ln={vEntity?.sx?.ln ?? -1}
              accentColor={fa?.color || '#38bdf8'}
              alt={fa?.name || 'ศิษย์'}
            />
          </span>
          <div className="manualHeroInfo">
            <div className="manualHeroHead">
              <span className="manualHeroName" style={{ color: toLightInk(fa?.color || '#0f172a', '#0f172a') }}>
                {fa?.icon || '🥋'} {fa?.name || 'ศิษย์'}
              </span>
              {fa?.sub && <span className="manualHeroSub">{fa.sub}</span>}
            </div>
            <div className="manualHeroHpWrap">
              <i className="manualHeroHpFill" style={{ width: `${fa?.pct ?? 100}%` }} />
              <span className="manualHeroHpText">{fa?.barLabel || 'HP 100%'}</span>
            </div>
          </div>
          {manual.canSwitchCount > 1 && (
            <button
              type="button"
              className="manualSwitchBtn"
              title="สลับตัวศิษย์"
              onClick={() => engine?.cycleManualDisciple(1)}
            >
              ⇄ สลับ
            </button>
          )}
          {(fa?.hulkFormT ?? 0) > 0.05 && (
            <span className="followHulkBadge isManualFloat" title="กำลังแปลงร่างยักษ์มรกต">
              💚 ยักษ์ {Math.max(1, Math.ceil(fa?.hulkFormT || 0))}วิ
            </span>
          )}
        </div>

        <div className="manualNavCluster">
          <div
            className="manualWarpStrip"
            title={
              warpLocked
                ? 'กำลังเข้าพิธีเปลี่ยนสาย ไม่สามารถวาร์ปได้'
                : warpBusy
                ? 'กำลังวาร์ปอยู่ กดยกเลิกหากต้องการเปลี่ยนจุดหมาย'
                : undefined
            }
          >
            <button
              type="button"
              className={`manualWarpBtn${isSectHere ? ' isHere' : ''}${
                isSectWarping ? ' isWarping' : ''
              }${warpLocked || (warpBusy && !isSectWarping) ? ' isLocked' : ''}`}
              aria-disabled={warpLocked || warpBusy || isSectHere}
              style={
                isSectWarping
                  ? ({ '--warp-pct': `${warpCast.pct}%` } as CSSProperties)
                  : undefined
              }
              title={
                warpLocked
                  ? 'กำลังเข้าพิธีเปลี่ยนสาย ไม่สามารถวาร์ปได้'
                  : isSectWarping
                  ? 'กำลังวาร์ปไปสำนัก (กดปุ่มยกเลิกเพื่อหยุด)'
                  : warpBusy
                  ? 'กำลังวาร์ปอยู่ รอให้เสร็จหรือกดยกเลิกก่อน'
                  : isSectHere
                  ? 'อยู่ที่สำนักแล้ว'
                  : 'วาร์ปกลับสำนัก'
              }
              onClick={() => {
                if (isSectHere && !warpBusy && !warpLocked) return;
                engine?.manualTravelTo('sect');
              }}
            >
              {isSectWarping
                ? `🌀 สำนัก ${Math.max(0.1, warpCast.remSec).toFixed(1)}วิ`
                : '⛩️ สำนัก'}
            </button>
            <button
              type="button"
              className={`manualWarpBtn${isTowerHere ? ' isHere' : ''}${
                isTowerWarping ? ' isWarping' : ''
              }${warpLocked || (warpBusy && !isTowerWarping) ? ' isLocked' : ''}`}
              aria-disabled={warpLocked || warpBusy || isTowerHere}
              style={
                isTowerWarping
                  ? ({ '--warp-pct': `${warpCast.pct}%` } as CSSProperties)
                  : undefined
              }
              title={
                warpLocked
                  ? 'กำลังเข้าพิธีเปลี่ยนสาย ไม่สามารถวาร์ปได้'
                  : isTowerWarping
                  ? 'กำลังวาร์ปไปลานนิรันดร์ (กดปุ่มยกเลิกเพื่อหยุด)'
                  : warpBusy
                  ? 'กำลังวาร์ปอยู่ รอให้เสร็จหรือกดยกเลิกก่อน'
                  : isTowerHere
                  ? 'อยู่ที่ลานนิรันดร์แล้ว'
                  : 'วาร์ปไปลานนิรันดร์'
              }
              onClick={() => {
                if (isTowerHere && !warpBusy && !warpLocked) return;
                engine?.manualTravelTo('tower');
              }}
            >
              {isTowerWarping
                ? `🌀 นิรันดร์ ${Math.max(0.1, warpCast.remSec).toFixed(1)}วิ`
                : '🏟️ นิรันดร์'}
            </button>
            <button
              type="button"
              className={`manualWarpBtn isAbyss${isAbyssHere ? ' isHere' : ''}${
                isAbyssWarping ? ' isWarping' : ''
              }${warpLocked || (warpBusy && !isAbyssWarping) ? ' isLocked' : ''}`}
              aria-disabled={warpLocked || warpBusy || isAbyssHere}
              style={
                isAbyssWarping
                  ? ({ '--warp-pct': `${warpCast.pct}%` } as CSSProperties)
                  : undefined
              }
              title={
                warpLocked
                  ? 'กำลังเข้าพิธีเปลี่ยนสาย ไม่สามารถวาร์ปได้'
                  : isAbyssWarping
                  ? 'กำลังวาร์ปไปเกาะสุริยคราส (กดปุ่มยกเลิกเพื่อหยุด)'
                  : warpBusy
                  ? 'กำลังวาร์ปอยู่ รอให้เสร็จหรือกดยกเลิกก่อน'
                  : isAbyssHere
                  ? 'อยู่ที่เกาะสุริยคราสแล้ว'
                  : 'วาร์ปไปเกาะสุริยคราส'
              }
              onClick={() => {
                if (isAbyssHere && !warpBusy && !warpLocked) return;
                engine?.manualTravelTo('abyss');
              }}
            >
              {isAbyssWarping
                ? `🌀 คราส ${Math.max(0.1, warpCast.remSec).toFixed(1)}วิ`
                : '🌑 คราส'}
            </button>
            {Array.from({ length: manual.unlockedZones }, (_, zi) => {
              const isZoneHere = manual.locKind === 'raid' && manual.zoneIdx === zi;
              const isZoneWarping = warpCast?.dest === 'raid' && warpCast.zoneIdx === zi;
              return (
                <button
                  key={zi}
                  type="button"
                  className={`manualWarpBtn${isZoneHere ? ' isHere' : ''}${
                    isZoneWarping ? ' isWarping' : ''
                  }${warpLocked || (warpBusy && !isZoneWarping) ? ' isLocked' : ''}`}
                  aria-disabled={warpLocked || warpBusy || isZoneHere}
                  style={
                    isZoneWarping
                      ? ({ '--warp-pct': `${warpCast.pct}%` } as CSSProperties)
                      : undefined
                  }
                  title={
                    warpLocked
                      ? 'กำลังเข้าพิธีเปลี่ยนสาย ไม่สามารถวาร์ปได้'
                      : isZoneWarping
                      ? `กำลังวาร์ปไปเกาะอสูร ${zi + 1} (กดปุ่มยกเลิกเพื่อหยุด)`
                      : warpBusy
                      ? 'กำลังวาร์ปอยู่ รอให้เสร็จหรือกดยกเลิกก่อน'
                      : isZoneHere
                      ? `อยู่ที่เกาะอสูร ${zi + 1} แล้ว`
                      : `วาร์ปไปเกาะอสูร ${zi + 1}`
                  }
                  onClick={() => {
                    if (isZoneHere && !warpBusy && !warpLocked) return;
                    engine?.manualTravelTo('raid', zi);
                  }}
                >
                  {isZoneWarping ? `🌀${zi + 1} ${Math.max(0.1, warpCast.remSec).toFixed(1)}วิ` : `🏝️${zi + 1}`}
                </button>
              );
            })}
          </div>
          {warpCast && (
            <div className="manualWarpCastBar" role="status" aria-live="polite">
              <div className="manualWarpCastMeta">
                <span className="manualWarpCastLabel">
                  🌀 กำลังเปิดประตูมิติไป {warpCast.icon} {warpCast.label}
                </span>
                <span className="manualWarpCastTime">{Math.max(0.1, warpCast.remSec).toFixed(1)}วิ</span>
                <button
                  type="button"
                  className="manualWarpCancelBtn"
                  onClick={() => engine?.cancelManualWarp()}
                >
                  ✕ ยกเลิก
                </button>
              </div>
              <div className="manualWarpCastTrack">
                <i className="manualWarpCastFill" style={{ width: `${warpCast.pct}%` }} />
              </div>
            </div>
          )}
          <div className="manualTopBtns">
            <PWAUpdateButton
              variant="manual"
              onBeforeUpdate={() => engine?.saveGame(false)}
            />
            <button
              type="button"
              className="manualTopActBtn"
              title={isFullscreen ? 'ออกจากเต็มจอ' : 'เต็มจอแนวนอน'}
              onClick={() => (isFullscreen ? exitAppFullscreen() : enterAppFullscreen('landscape'))}
            >
              {isFullscreen ? '⤢ ย่อ' : '⛶ แนวนอน'}
            </button>
            <button
              type="button"
              className="manualTopActBtn"
              title="ตั้งค่า"
              onClick={onOpenSettings}
            >
              ⚙️
            </button>
            <button
              type="button"
              className="manualExitBtn"
              title="กลับโหมดจัดการอัตโนมัติ (Esc)"
              onClick={() => engine?.exitManualControl()}
            >
              ✕ ออก
            </button>
          </div>
        </div>
      </div>

      {/* Bottom-Left Floating Finger-Following RoV Virtual Joystick */}
      <div
        ref={joyZoneRef}
        className={`rovJoystickZone${joyActive ? ' isActive' : ''}`}
        onPointerDown={handleJoyPointerDown}
        onPointerMove={handleJoyPointerMove}
        onPointerUp={handleJoyPointerEnd}
        onPointerCancel={handleJoyPointerEnd}
      >
        <div
          className={`rovJoystickBase${joyActive ? ' isActive' : ''}${joyOrigin ? ' isFloating' : ''}`}
          style={
            joyOrigin
              ? {
                  left: `${joyOrigin.x}px`,
                  top: `${joyOrigin.y}px`,
                  bottom: 'auto',
                  transform: 'translate(-50%, -50%)',
                }
              : undefined
          }
        >
          <span className="rovJoyArrow isUp">▲</span>
          <span className="rovJoyArrow isDown">▼</span>
          <span className="rovJoyArrow isLeft">◀</span>
          <span className="rovJoyArrow isRight">▶</span>
          <div
            className={`rovJoystickKnob${joyActive ? ' isActive' : ''}`}
            style={{
              transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
            }}
          />
        </div>
        {!joyOrigin && <span className="rovJoystickHint">แตะลากเดิน · WASD · Space ตี/ทำงาน · G ข้ามเกาะ</span>}
      </div>

      {/* Bottom-Right Compact RoV Action & Skill Wheel */}
      <div className="rovActionCluster">
        {/* Outer Utility Arc: Dash, Jump, Guard */}
        <button
          type="button"
          className={`rovUtilBtn isDash${manual.dashActive ? ' isActive' : ''}${
            dashCooling ? ' isCooling' : ' isReady'
          }${burstMap.dash ? ' isPressedBurst' : ''}`}
          style={{ '--cd-deg': dashCooling ? dashDeg : '0deg' } as CSSProperties}
          onPointerDown={(e) => {
            e.stopPropagation();
            triggerBurst('dash');
            engine?.triggerManualDash();
          }}
          title="พุ่งหลบ (Shift / K)"
        >
          <span className="rovBtnIcon">💨</span>
          <span className={`rovBtnLbl${dashCooling ? ' isSpent' : ''}`}>
            {dashCooling ? 'ใช้แล้ว' : 'พุ่ง'}
          </span>
          {dashCooling && (
            <>
              <span className="rovCdMask" />
              <span className="rovCdNum">{manual.dashCd.toFixed(1)}</span>
            </>
          )}
          <span className="rovKeyTag">⇧</span>
        </button>

        <button
          type="button"
          className={`rovUtilBtn isJump${manual.jumpActive ? ' isActive' : ' isReady'}${
            manual.gliding ? ' isGliding' : ''
          }${burstMap.jump ? ' isPressedBurst' : ''}`}
          onPointerDown={(e) => {
            e.stopPropagation();
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore if capture unavailable
            }
            triggerBurst('jump');
            engine?.triggerManualJump();
            engine?.setManualGlideHeld(true);
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            try {
              e.currentTarget.releasePointerCapture(e.pointerId);
            } catch {
              // ignore if already released
            }
            engine?.setManualGlideHeld(false);
          }}
          onPointerCancel={(e) => {
            e.stopPropagation();
            try {
              e.currentTarget.releasePointerCapture(e.pointerId);
            } catch {
              // ignore if already released
            }
            engine?.setManualGlideHeld(false);
          }}
          title="กระโดด 2 ชั้น / กดค้างร่อนสั้นๆ (C)"
        >
          <span className="rovBtnIcon">🪽</span>
          <span className="rovBtnLbl">
            {manual.gliding
              ? 'ร่อน!'
              : manual.jumpActive
              ? manual.jumpCount < 2
                ? 'โดด2!'
                : 'ลอย!'
              : 'โดด'}
          </span>
          <span className="rovKeyTag">C</span>
        </button>

        <button
          type="button"
          className={`rovUtilBtn isGuard${guardActive ? ' isActive' : ''}${
            guardCooling ? ' isCooling' : ' isReady'
          }${burstMap.guard ? ' isPressedBurst' : ''}`}
          style={{ '--cd-deg': guardCooling ? guardDeg : '0deg' } as CSSProperties}
          onPointerDown={(e) => {
            e.stopPropagation();
            triggerBurst('guard');
            engine?.triggerManualGuard();
          }}
          title="ตั้งรับปราณ (F / L)"
        >
          <span className="rovBtnIcon">{gs?.icon || '🛡️'}</span>
          <span className={`rovBtnLbl${guardCooling ? ' isSpent' : ''}`}>
            {guardActive ? 'กัน!' : guardCooling ? 'ใช้แล้ว' : 'รับ'}
          </span>
          {(guardCooling || guardActive) && (
            <>
              {guardCooling && <span className="rovCdMask" />}
              <span className="rovCdNum">
                {Math.max(1, Math.ceil(guardActive ? gs?.activeRem || 0 : gs?.cdRem || 0))}วิ
              </span>
            </>
          )}
          <span className="rovKeyTag">F</span>
        </button>

        {/* Inner Skill Arc: S1, S2, Ult */}
        {[0, 1, 2].map((slotIdx) => {
          const sk = skills[slotIdx];
          const unlocked = !!sk?.unlocked;
          const isCooling = unlocked && (sk?.cdRem ?? 0) > 0.05;
          const isReady = unlocked && !isCooling;
          const cdDeg =
            sk && sk.cdMax > 0
              ? `${Math.round(Math.min(1, sk.cdRem / sk.cdMax) * 360)}deg`
              : '0deg';
          const isUlt = slotIdx === 2;
          const keyHint = `${slotIdx + 1}`;
          const burstKey = `s${slotIdx}`;
          const cdText = sk
            ? sk.cdRem >= 10
              ? `${Math.ceil(sk.cdRem)}`
              : `${sk.cdRem.toFixed(1)}`
            : '';
          return (
            <button
              key={slotIdx}
              type="button"
              className={`rovSkillBtn isSlot${slotIdx}${isUlt ? ' isUlt' : ''}${
                !unlocked ? ' isLocked' : isCooling ? ' isCooling' : ' isReady'
              }${burstMap[burstKey] ? ' isPressedBurst' : ''}`}
              style={{ '--cd-deg': isCooling ? cdDeg : '0deg' } as CSSProperties}
              onPointerDown={(e) => {
                e.stopPropagation();
                triggerBurst(burstKey);
                engine?.triggerManualSkill(slotIdx);
              }}
              title={sk ? `${sk.name} (ปุ่ม ${keyHint})` : `ทักษะ ${slotIdx + 1}`}
            >
              {isReady && <span className="rovReadyDot" aria-hidden="true" />}
              <span className="rovBtnIcon">{sk?.icon || '✨'}</span>
              <span className={`rovBtnLbl${isCooling ? ' isSpent' : ''}`}>
                {!sk
                  ? `S${slotIdx + 1}`
                  : !unlocked
                  ? sk.needsAwaken
                    ? 'ปลุกสาย'
                    : `Lv${sk.unlockLv}`
                  : isCooling
                  ? 'ใช้แล้ว'
                  : isUlt
                  ? 'อันติ'
                  : `S${sk.badge}`}
              </span>
              {isCooling && (
                <>
                  <span className="rovCdMask" />
                  <span className="rovCdNum">{cdText}</span>
                </>
              )}
              {!unlocked && <span className="rovLockPin">🔒</span>}
              <span className="rovKeyTag">{keyHint}</span>
            </button>
          );
        })}

        {/* Dedicated Island-Edge Cross Button on Combat Islands or Abyss Chest/Obelisk Interact while fighting */}
        {edgeDedicated && edgeAct ? (
          <button
            type="button"
            className={`rovEdgeCrossBtn${
              edgeAct.locked ? ' isLocked' : edgeAct.crossing ? ' isCrossing' : ''
            }`}
            onPointerDown={(e) => {
              e.stopPropagation();
              engine?.triggerManualEdgeCross();
            }}
            title={
              edgeAct.locked ? edgeAct.lockReason || edgeAct.label : `${edgeAct.label} (กด G)`
            }
          >
            <span className="rovEdgeCrossIcon">{edgeAct.icon}</span>
            <span className="rovEdgeCrossLbl">
              {edgeAct.crossing ? 'กำลังข้าม...' : edgeAct.locked ? '🔒 ล็อก' : edgeAct.shortLabel}
            </span>
            <span className="rovKeyTag isEdgeKey">G</span>
          </button>
        ) : abyssDedicatedWork ? (
          <button
            type="button"
            className="rovEdgeCrossBtn"
            onPointerDown={(e) => {
              e.stopPropagation();
              engine?.triggerManualEdgeCross();
            }}
            title={`${abyssDedicatedWork.fullLabel} (กด G)`}
          >
            <span className="rovEdgeCrossIcon">{abyssDedicatedWork.icon}</span>
            <span className="rovEdgeCrossLbl">{abyssDedicatedWork.label}</span>
            <span className="rovKeyTag isEdgeKey">G</span>
          </button>
        ) : null}

        {/* Primary Attack / Contextual Work Tool / Island-Edge Cross Button (sect only) */}
        <button
          type="button"
          className={`rovAtkBtn${
            atkEdge
              ? ` isEdgeCrossMode${atkEdge.locked ? ' isLocked' : atkEdge.crossing ? ' isCrossing' : ''}`
              : workAct
              ? ` isWorkMode${workAct.active ? ' isWorking' : ''}`
              : `${chargeReady ? ' isChargeReady' : ''}${
                  chargeUnleashing ? ' isChargeUnleashing' : ''
                }${basic?.isSwinging ? ' isSwinging' : ''}`
          }${burstMap.atk ? ' isPressedBurst' : ''}`}
          style={
            workAct
              ? ({
                  '--work-deg': workDeg,
                  '--work-color': workAct.color,
                } as CSSProperties)
              : undefined
          }
          onPointerDown={(e) => {
            e.stopPropagation();
            triggerBurst('atk');
            engine?.triggerManualAttack();
          }}
          title={
            atkEdge
              ? atkEdge.locked
                ? atkEdge.lockReason || atkEdge.label
                : `${atkEdge.label} (Space / J)`
              : workAct
              ? `${workAct.fullLabel} (${fmtWorkSec(workAct.remSec)}) · Space / J`
              : 'โจมตีปกติ / กดปล่อยท่าชาร์จเมื่อสแตกเต็ม (Space / J)'
          }
        >
          {workAct && workAct.remSec > 0 && (workAct.active || workAct.pct > 0) && (
            <span className="rovWorkProgressRing" aria-hidden="true" />
          )}
          {atkEdge ? (
            <span
              className={`rovAtkStackBadge isEdgeBadge${
                atkEdge.locked ? ' isLocked' : atkEdge.crossing ? ' isCrossing' : ''
              }`}
            >
              {atkEdge.crossing ? '💨 ข้าม...' : atkEdge.locked ? '🔒 ล็อก' : 'ข้ามเกาะ'}
            </span>
          ) : workAct ? (
            workAct.remSec > 0 || workAct.active ? (
              <span className={`rovAtkStackBadge isWorkBadge${workAct.active ? ' isActiveWork' : ''}`}>
                {workAct.active
                  ? `${workAct.pct}% · ${fmtWorkSec(workAct.remSec)}`
                  : workAct.pct > 0
                  ? `${workAct.pct}% · ${fmtWorkSec(workAct.remSec)}`
                  : `~${fmtWorkSec(workAct.remSec)}`}
              </span>
            ) : (
              <span className="rovAtkStackBadge isWorkBadge">กดเปิด</span>
            )
          ) : null}
          <span className={`rovAtkIcon${workAct?.active && workAct.kind !== 'deliver' ? ' isToolSwing' : ''}`}>
            {atkEdge
              ? atkEdge.icon
              : workAct
              ? workAct.icon
              : chargeReady && fa?.specialAttack
              ? fa.specialAttack.icon
              : basic?.icon || '⚔️'}
          </span>
          <span className="rovAtkText">
            {atkEdge
              ? atkEdge.crossing
                ? 'ข้าม...'
                : atkEdge.shortLabel
              : workAct
              ? workAct.active
                ? `${workAct.label}...`
                : workAct.label
              : chargeUnleashing
              ? 'ปล่อย!'
              : chargeReady
              ? '⚡ชาร์จ!'
              : 'โจมตี'}
          </span>
          <span className="rovKeyTag isAtkKey">Space</span>
        </button>
      </div>
    </div>
  );
});
