import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { SkySectEngine, type HudSnapshot } from '../game/engine';
import {
  enterAppFullscreen,
  exitAppFullscreen,
  toLightInk,
} from '../utils/hudHelpers';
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

export function ManualControlHud({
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

  const joyZoneRef = useRef<HTMLDivElement | null>(null);
  const joyOriginRef = useRef<{ x: number; y: number } | null>(null);
  const joyPointerIdRef = useRef<number | null>(null);
  const heldKeysRef = useRef<Set<string>>(new Set());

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
        engine?.triggerManualAttack();
      } else if (code === 'Digit1' || code === 'KeyQ') {
        e.preventDefault();
        engine?.triggerManualSkill(0);
      } else if (code === 'Digit2' || code === 'KeyE') {
        e.preventDefault();
        engine?.triggerManualSkill(1);
      } else if (code === 'Digit3' || code === 'KeyR') {
        e.preventDefault();
        engine?.triggerManualSkill(2);
      } else if (code === 'Digit4' || code === 'KeyT') {
        e.preventDefault();
        engine?.triggerManualSkill(3);
      } else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyK') {
        e.preventDefault();
        engine?.triggerManualDash();
      } else if (code === 'KeyF' || code === 'KeyL') {
        e.preventDefault();
        engine?.triggerManualGuard();
      } else if (code === 'Escape') {
        e.preventDefault();
        engine?.exitManualControl();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (heldKeysRef.current.delete(e.code)) {
        syncKeysToJoystick();
      }
    };

    const onBlur = () => {
      heldKeysRef.current.clear();
      resetJoystick();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      heldKeysRef.current.clear();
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

  return (
    <div id="manualHud" className={modalOpen ? 'isPausedModal' : ''}>
      {/* Top RoV Bar: Hero Card + Nearby Enemy Bar + Quick Warp & Exit */}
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
            {chargeMax > 0 && (
              <div className="manualChargePips" aria-label={`สแตกชาร์จ ${chargeCur}/${chargeMax}`}>
                {Array.from({ length: Math.min(7, chargeMax) }, (_, idx) => (
                  <i
                    key={idx}
                    className={`manualChargePip${idx < chargeCur ? ' isOn' : ''}${
                      chargeReady ? ' isFull' : ''
                    }`}
                  />
                ))}
                <span className={`manualChargeLbl${chargeReady ? ' isFull' : ''}`}>
                  {chargeReady ? `⚡ ${fa?.specialAttack?.icon || ''} พร้อมชาร์จ!` : `${chargeCur}/${chargeMax}`}
                </span>
              </div>
            )}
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
        </div>

        {target && (
          <div className={`manualTargetCard${target.isBoss ? ' isBoss' : ''}`}>
            <div className="manualTargetHead">
              <span className="manualTargetName">
                {target.icon} {target.name}
                {target.lv ? ` Lv.${target.lv}` : ''}
              </span>
              <span className="manualTargetHpNum">
                {target.hp.toLocaleString('en')} / {target.maxHp.toLocaleString('en')}
              </span>
            </div>
            <div className="manualTargetBar">
              <i className="manualTargetFill" style={{ width: `${targetPct}%` }} />
            </div>
          </div>
        )}

        <div className="manualNavCluster">
          <div className="manualWarpStrip">
            <button
              type="button"
              className={`manualWarpBtn${manual.locKind === 'sect' ? ' isHere' : ''}`}
              onClick={() => engine?.manualTravelTo('sect')}
            >
              ⛩️ สำนัก
            </button>
            <button
              type="button"
              className={`manualWarpBtn${manual.locKind === 'tower' ? ' isHere' : ''}`}
              onClick={() => engine?.manualTravelTo('tower')}
            >
              🏟️ นิรันดร์
            </button>
            {Array.from({ length: manual.unlockedZones }, (_, zi) => (
              <button
                key={zi}
                type="button"
                className={`manualWarpBtn${
                  manual.locKind === 'raid' && manual.zoneIdx === zi ? ' isHere' : ''
                }`}
                onClick={() => engine?.manualTravelTo('raid', zi)}
              >
                🏝️{zi + 1}
              </button>
            ))}
          </div>
          <div className="manualTopBtns">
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
        {!joyOrigin && <span className="rovJoystickHint">แตะลากเดิน · WASD</span>}
      </div>

      {/* Bottom-Right RoV Action & Skill Wheel */}
      <div className="rovActionCluster">
        {/* Guard & Dash Utility Buttons */}
        <button
          type="button"
          className={`rovUtilBtn isGuard${guardActive ? ' isActive' : ''}${
            guardCooling ? ' isCooling' : ''
          }`}
          style={{ '--cd-deg': guardCooling ? guardDeg : '0deg' } as CSSProperties}
          onPointerDown={(e) => {
            e.stopPropagation();
            engine?.triggerManualGuard();
          }}
          title="ตั้งรับปราณ (F)"
        >
          <span className="rovBtnIcon">{gs?.icon || '🛡️'}</span>
          <span className="rovBtnLbl">
            {guardActive
              ? `${Math.max(1, Math.ceil(gs?.activeRem || 0))}วิ`
              : guardCooling
              ? `${Math.ceil(gs?.cdRem || 0)}วิ`
              : 'รับ'}
          </span>
          {guardCooling && <span className="rovCdMask" />}
          <span className="rovKeyTag">F</span>
        </button>

        <button
          type="button"
          className={`rovUtilBtn isDash${manual.dashActive ? ' isActive' : ''}${
            dashCooling ? ' isCooling' : ''
          }`}
          style={{ '--cd-deg': dashCooling ? dashDeg : '0deg' } as CSSProperties}
          onPointerDown={(e) => {
            e.stopPropagation();
            engine?.triggerManualDash();
          }}
          title="พุ่งหลบ (Shift / K)"
        >
          <span className="rovBtnIcon">💨</span>
          <span className="rovBtnLbl">
            {dashCooling ? `${manual.dashCd.toFixed(1)}` : 'พุ่ง'}
          </span>
          {dashCooling && <span className="rovCdMask" />}
          <span className="rovKeyTag">⇧</span>
        </button>

        {/* Arc Skills S1, S2, S3, Ult */}
        {[0, 1, 2, 3].map((slotIdx) => {
          const sk = skills[slotIdx];
          const unlocked = !!sk?.unlocked;
          const isCooling = unlocked && (sk?.cdRem ?? 0) > 0.05;
          const cdDeg =
            sk && sk.cdMax > 0
              ? `${Math.round(Math.min(1, sk.cdRem / sk.cdMax) * 360)}deg`
              : '0deg';
          const isUlt = slotIdx === 3;
          const keyHint = `${slotIdx + 1}`;
          return (
            <button
              key={slotIdx}
              type="button"
              className={`rovSkillBtn isSlot${slotIdx}${isUlt ? ' isUlt' : ''}${
                !unlocked ? ' isLocked' : isCooling ? ' isCooling' : ' isReady'
              }`}
              style={{ '--cd-deg': isCooling ? cdDeg : '0deg' } as CSSProperties}
              onPointerDown={(e) => {
                e.stopPropagation();
                engine?.triggerManualSkill(slotIdx);
              }}
              title={sk ? `${sk.name} (ปุ่ม ${keyHint})` : `ทักษะ ${slotIdx + 1}`}
            >
              <span className="rovBtnIcon">{sk?.icon || '✨'}</span>
              <span className="rovBtnLbl">
                {!sk
                  ? `S${slotIdx + 1}`
                  : !unlocked
                  ? sk.needsAwaken
                    ? 'ปลุกสาย'
                    : `Lv${sk.unlockLv}`
                  : isCooling
                  ? `${Math.ceil(sk.cdRem)}วิ`
                  : isUlt
                  ? 'อันติ'
                  : `S${sk.badge}`}
              </span>
              {isCooling && <span className="rovCdMask" />}
              {!unlocked && <span className="rovLockPin">🔒</span>}
              <span className="rovKeyTag">{keyHint}</span>
            </button>
          );
        })}

        {/* Primary Big Attack Button */}
        <button
          type="button"
          className={`rovAtkBtn${chargeReady ? ' isChargeReady' : ''}${
            basic?.isSwinging ? ' isSwinging' : ''
          }`}
          onPointerDown={(e) => {
            e.stopPropagation();
            engine?.triggerManualAttack();
          }}
          title="โจมตี / ปล่อยท่าชาร์จ (Space / J)"
        >
          <span className="rovAtkIcon">
            {chargeReady && fa?.specialAttack ? fa.specialAttack.icon : basic?.icon || '⚔️'}
          </span>
          <span className="rovAtkText">{chargeReady ? '⚡ชาร์จ!' : 'โจมตี'}</span>
          <span className="rovKeyTag isAtkKey">Space</span>
        </button>
      </div>
    </div>
  );
}
