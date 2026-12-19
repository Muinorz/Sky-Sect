import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import {
  ENHANCE_MAX_STARS,
  ENHANCE_STEP_MAX,
  ENHANCE_TOKEN_BONUS_PCT,
  canAscendEnhanceStar,
  computeEnhanceSuccessRates,
  getArmorEnhanceBonus,
  getAscendStarCost,
  getEnhanceCost,
  getEnhanceLevel,
  getEnhanceSmithyBonusPct,
  getEnhanceStars,
  getEnhanceTierMeta,
  getWeaponEnhanceBonus,
  isEnhanceAtMax,
} from '../game/enhance';
import type { SkySectEngine } from '../game/engine';
import type { EnhanceAttemptResult, EnhanceTarget } from '../types/game';

export interface BlacksmithWorkspaceProps {
  engine: SkySectEngine;
  initialTarget?: EnhanceTarget;
  onRefresh: () => void;
}

const RITUAL_DURATION_MS = 900;
const RITUAL_REDUCED_MS = 300;

function fmtPct(ratio: number): string {
  return `${Math.round(ratio * 100)}%`;
}

function fmtNum(n: number): string {
  return Math.max(0, Math.floor(n)).toLocaleString('en');
}

function fmtRank(stars: number, lv: number): string {
  return `${stars}★ +${lv}`;
}

function SmithyStars({
  stars,
  max = ENHANCE_MAX_STARS,
}: {
  stars: number;
  max?: number;
}) {
  return (
    <span className="smithyStarTrack" aria-label={`${stars} จาก ${max} ดาว`}>
      {Array.from({ length: max }).map((_, idx) => (
        <span key={idx} className={`smithyStarGlyph${idx < stars ? ' isLit' : ''}`}>
          {idx < stars ? '★' : '☆'}
        </span>
      ))}
    </span>
  );
}

function SmithyAnvilSvg({
  target,
  color,
}: {
  target: EnhanceTarget;
  color: string;
}) {
  const uid = useId().replace(/:/g, '');
  const auraId = `smAura_${uid}`;
  const goldId = `smGold_${uid}`;
  const bladeLightId = `smBladeL_${uid}`;
  const bladeDarkId = `smBladeD_${uid}`;
  const steelId = `smSteel_${uid}`;
  const robeId = `smRobe_${uid}`;
  const plateId = `smPlate_${uid}`;
  const pedestalId = `smPed_${uid}`;

  return (
    <svg
      className="smithyAnvilSvg forgeStaticIcon"
      viewBox="0 0 120 120"
      width="82"
      height="82"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={auraId} cx="50%" cy="46%" r="50%">
          <stop offset="0%" stopColor={color} stopOpacity="0.34" />
          <stop offset="68%" stopColor={color} stopOpacity="0.1" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={goldId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff6cf" />
          <stop offset="45%" stopColor="#e5b34f" />
          <stop offset="100%" stopColor="#8b5916" />
        </linearGradient>
        <linearGradient id={bladeLightId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#e7eff9" />
          <stop offset="100%" stopColor="#bdd0e6" />
        </linearGradient>
        <linearGradient id={bladeDarkId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#b8cce3" />
          <stop offset="100%" stopColor="#637b98" />
        </linearGradient>
        <linearGradient id={steelId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#58697c" />
          <stop offset="55%" stopColor="#354251" />
          <stop offset="100%" stopColor="#1e2733" />
        </linearGradient>
        <linearGradient id={robeId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#3a556e" />
          <stop offset="55%" stopColor="#26394c" />
          <stop offset="100%" stopColor="#192634" />
        </linearGradient>
        <linearGradient id={plateId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#d8e3ef" />
          <stop offset="50%" stopColor="#77899d" />
          <stop offset="100%" stopColor="#394654" />
        </linearGradient>
        <linearGradient id={pedestalId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#73614d" />
          <stop offset="50%" stopColor="#483b2e" />
          <stop offset="100%" stopColor="#271f17" />
        </linearGradient>
      </defs>

      <circle cx="60" cy="54" r="46" fill={`url(#${auraId})`} />
      <circle cx="60" cy="54" r="43" fill="none" stroke={color} strokeOpacity="0.4" strokeWidth="1.2" />

      <g>
        <ellipse cx="60" cy="109" rx="34" ry="3.2" fill="#020617" fillOpacity="0.52" />
        <path
          d="M32,100 L88,100 L83,107 L37,107 Z"
          fill={`url(#${pedestalId})`}
          stroke={`url(#${goldId})`}
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <line
          x1="41"
          y1="103.5"
          x2="79"
          y2="103.5"
          stroke={color}
          strokeOpacity="0.65"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </g>

      {target === 'weapon' ? (
        <g transform="translate(60 53) rotate(36)">
          <polygon points="0,-46 7.5,-29 7.2,13 -7.2,13 -7.5,-29" fill={color} fillOpacity="0.2" />
          <polygon points="0,-44 -5.4,-29 -5.6,12 0,12" fill={`url(#${bladeLightId})`} />
          <polygon points="0,-44 5.4,-29 5.6,12 0,12" fill={`url(#${bladeDarkId})`} />
          <polygon
            points="0,-44 5.4,-29 5.6,12 -5.6,12 -5.4,-29"
            fill="none"
            stroke="#f7fbff"
            strokeWidth="0.95"
            strokeLinejoin="round"
          />
          <line x1="0" y1="-39" x2="0" y2="11" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
          <line
            x1="0"
            y1="-34"
            x2="0"
            y2="9"
            stroke="#ffffff"
            strokeOpacity="0.82"
            strokeWidth="0.7"
            strokeLinecap="round"
          />
          <path
            d="M-17,9 Q-9,14 -4.5,12 L4.5,12 Q9,14 17,9 Q14,19 5.5,19 L-5.5,19 Q-14,19 -17,9 Z"
            fill={`url(#${goldId})`}
            stroke="#6e4411"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <polygon points="0,12.5 4,16 0,19.5 -4,16" fill={color} stroke="#fff7dc" strokeWidth="0.8" />
          <circle cx="-0.7" cy="15.2" r="0.9" fill="#ffffff" fillOpacity="0.9" />
          <rect x="-2.8" y="19" width="5.6" height="14.5" rx="1.5" fill="#5e2e18" stroke="#b48336" strokeWidth="0.85" />
          <line x1="-2.5" y1="22.5" x2="2.5" y2="24" stroke="#e5b864" strokeWidth="1" />
          <line x1="-2.5" y1="26.5" x2="2.5" y2="28" stroke="#e5b864" strokeWidth="1" />
          <line x1="-2.5" y1="30.5" x2="2.5" y2="32" stroke="#e5b864" strokeWidth="1" />
          <rect x="-4" y="33" width="8" height="2.6" rx="1" fill={`url(#${goldId})`} />
          <polygon
            points="0,35.5 5,40 0,44.5 -5,40"
            fill={`url(#${goldId})`}
            stroke="#6e4411"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <circle cx="0" cy="40" r="1.6" fill={color} />
        </g>
      ) : (
        <g transform="translate(60 54)">
          <path
            d="M-24,-25 C-32,-20 -37,-9 -35,4 L-21,6 L-18,-14 Z"
            fill={`url(#${robeId})`}
            stroke="#d9aa52"
            strokeWidth="1.15"
            strokeLinejoin="round"
          />
          <path
            d="M24,-25 C32,-20 37,-9 35,4 L21,6 L18,-14 Z"
            fill={`url(#${robeId})`}
            stroke="#d9aa52"
            strokeWidth="1.15"
            strokeLinejoin="round"
          />
          <path d="M-34,1 L-21,3" stroke={`url(#${goldId})`} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M34,1 L21,3" stroke={`url(#${goldId})`} strokeWidth="2.4" strokeLinecap="round" />
          <path
            d="M-12,-35 L0,-27 L12,-35 L25,-26 L21,3 L31,34 Q16,38 3,36 L0,25 L-3,36 Q-16,38 -31,34 L-21,3 L-25,-26 Z"
            fill={`url(#${robeId})`}
            stroke={`url(#${goldId})`}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M-11,-36 L0,-25 L11,-36 L7,-40 L0,-33 L-7,-40 Z"
            fill="#fbf2dc"
            stroke="#cfa04b"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          <path d="M-11,-33 L2,-15 L-2,-11 L-15,-29 Z" fill={`url(#${goldId})`} fillOpacity="0.88" />
          <path d="M11,-33 L-2,-15 L2,-11 L15,-29 Z" fill={`url(#${goldId})`} fillOpacity="0.88" />
          <path
            d="M-14,-33 C-25,-34 -34,-27 -35,-18 C-28,-15 -20,-15 -14,-19 Z"
            fill={`url(#${plateId})`}
            stroke={`url(#${goldId})`}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M14,-33 C25,-34 34,-27 35,-18 C28,-15 20,-15 14,-19 Z"
            fill={`url(#${plateId})`}
            stroke={`url(#${goldId})`}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M-31,-21 Q-24,-24 -17,-22" fill="none" stroke="#fff4cf" strokeOpacity="0.7" strokeWidth="1" strokeLinecap="round" />
          <path d="M31,-21 Q24,-24 17,-22" fill="none" stroke="#fff4cf" strokeOpacity="0.7" strokeWidth="1" strokeLinecap="round" />
          <path
            d="M0,-21 L14,-14 L12,3 L0,9 L-12,3 L-14,-14 Z"
            fill={`url(#${steelId})`}
            stroke={`url(#${goldId})`}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M0,-18 L10,-12 L8.5,1 L0,5.5 L-8.5,1 L-10,-12 Z"
            fill="none"
            stroke="#eef6ff"
            strokeOpacity="0.32"
            strokeWidth="0.9"
          />
          <polygon points="0,-13 6,-6 0,1 -6,-6" fill={color} stroke="#fff7db" strokeWidth="1.1" strokeLinejoin="round" />
          <circle cx="-1.1" cy="-7.2" r="1.3" fill="#ffffff" fillOpacity="0.9" />
          <path
            d="M-21,4 Q0,9 21,4 L22,10 Q0,15 -22,10 Z"
            fill={`url(#${goldId})`}
            stroke="#6e4411"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <rect x="-5.5" y="4.5" width="11" height="7.5" rx="2" fill="#2b2118" stroke="#fff0b8" strokeWidth="1.1" />
          <circle cx="0" cy="8.2" r="2.2" fill={color} />
          <path d="M-12,13 L-16,33" stroke="#d8ad58" strokeOpacity="0.55" strokeWidth="1.1" strokeLinecap="round" />
          <path d="M12,13 L16,33" stroke="#d8ad58" strokeOpacity="0.55" strokeWidth="1.1" strokeLinecap="round" />
          <path d="M-27,31 Q-15,35 -4,33" fill="none" stroke={`url(#${goldId})`} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M27,31 Q15,35 4,33" fill="none" stroke={`url(#${goldId})`} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

interface RitualSnapshot {
  seq: number;
  kind: 'enhance' | 'ascend';
  target: EnhanceTarget;
  preLv: number;
  preStars: number;
  preCoins: number;
  preStarStones: number;
  preLuckTokens: number;
  preWeaponLv: number;
  preWeaponStars: number;
  preArmorLv: number;
  preArmorStars: number;
  preCostCoins: number;
  preAscendCost: { stones: number; coins: number };
  preRates: ReturnType<typeof computeEnhanceSuccessRates>;
  durationMs: number;
  res: EnhanceAttemptResult;
}

export function BlacksmithWorkspace({
  engine,
  initialTarget = 'weapon',
  onRefresh,
}: BlacksmithWorkspaceProps) {
  const [target, setTarget] = useState<EnhanceTarget>(initialTarget);
  const [requestedTokens, setRequestedTokens] = useState(0);
  const [lastResult, setLastResult] = useState<EnhanceAttemptResult | null>(null);
  const [ritual, setRitual] = useState<RitualSnapshot | null>(null);
  const [confirmAscend, setConfirmAscend] = useState<EnhanceTarget | null>(null);

  const timerRef = useRef<number | null>(null);
  const ritualLockRef = useRef(false);
  const prevInitialTargetRef = useRef<EnhanceTarget>(initialTarget);

  const clearRitualTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearRitualTimer();
      ritualLockRef.current = false;
    };
  }, [clearRitualTimer]);

  // Only sync initialTarget when the prop actually changes and no ritual is running
  useEffect(() => {
    if (prevInitialTargetRef.current !== initialTarget) {
      prevInitialTargetRef.current = initialTarget;
      if (!ritualLockRef.current) {
        setTarget(initialTarget);
        setConfirmAscend(null);
      }
    }
  }, [initialTarget]);

  const enh = engine.getEnhanceState();
  const liveCoins = Math.floor(engine.gems);
  const liveStarStones = Math.max(0, Math.floor(enh.starStones || 0));
  const liveLuckTokens = Math.max(0, Math.floor(enh.luckTokens || 0));
  const smithyLv = engine.sect.BL(38);
  const smithyBonusPct = getEnhanceSmithyBonusPct(smithyLv);

  const isBusy = ritual !== null;

  // Snapshot all visible numbers during a ritual so tabs, stats, costs, and bars never jump ahead before the result lands
  const dispTarget = isBusy ? ritual.target : target;
  const dispWeaponLv = isBusy ? ritual.preWeaponLv : enh.weaponLv;
  const dispWeaponStars = isBusy ? ritual.preWeaponStars : enh.weaponStars;
  const dispArmorLv = isBusy ? ritual.preArmorLv : enh.armorLv;
  const dispArmorStars = isBusy ? ritual.preArmorStars : enh.armorStars;
  const dispCoins = isBusy ? ritual.preCoins : liveCoins;
  const dispStarStones = isBusy ? ritual.preStarStones : liveStarStones;
  const dispLuckTokens = isBusy ? ritual.preLuckTokens : liveLuckTokens;

  const liveCurLv = getEnhanceLevel(enh, target);
  const liveCurStars = getEnhanceStars(enh, target);
  const liveIsMax = isEnhanceAtMax(liveCurLv, liveCurStars);
  const liveCanAscend = canAscendEnhanceStar(liveCurLv, liveCurStars);
  const liveEnhanceCostCoins = liveIsMax || liveCanAscend ? 0 : getEnhanceCost(target, liveCurLv, liveCurStars);
  const liveAscendCost = liveCanAscend ? getAscendStarCost(target, liveCurStars) : { stones: 0, coins: 0 };
  const liveRates =
    liveIsMax || liveCanAscend
      ? {
          baseRate: 0,
          smithyBonusPct,
          usedTokens: 0,
          maxUsefulTokens: 0,
          tokenBonusPct: 0,
          totalRate: 0,
        }
      : computeEnhanceSuccessRates({
          currentLv: liveCurLv,
          currentStars: liveCurStars,
          smithyBuildingLv: smithyLv,
          requestedTokens,
          ownedTokens: liveLuckTokens,
        });

  useEffect(() => {
    if (isBusy) return;
    setRequestedTokens((prev) => {
      const clamped = Math.min(prev, liveRates.maxUsefulTokens);
      return clamped === prev ? prev : clamped;
    });
  }, [isBusy, liveRates.maxUsefulTokens]);

  const dispLv = isBusy ? ritual.preLv : liveCurLv;
  const dispStars = isBusy ? ritual.preStars : liveCurStars;
  const dispIsMax = !isBusy && liveIsMax;
  const dispCanAscend = isBusy ? ritual.kind === 'ascend' : liveCanAscend;
  const dispNextStars = dispCanAscend ? dispStars + 1 : dispStars;
  const dispNextLv = dispIsMax ? dispLv : dispCanAscend ? 1 : dispLv + 1;
  const dispRates = isBusy ? ritual.preRates : liveRates;
  const dispEnhanceCost = isBusy ? ritual.preCostCoins : liveEnhanceCostCoins;
  const dispAscendCost = isBusy ? ritual.preAscendCost : liveAscendCost;

  const canAffordEnhance = !dispIsMax && !dispCanAscend && dispCoins >= dispEnhanceCost;
  const canAffordAscend = dispCanAscend && dispStarStones >= dispAscendCost.stones && dispCoins >= dispAscendCost.coins;

  const dispTierMeta = getEnhanceTierMeta(dispLv, dispStars);
  const targetLabel = dispTarget === 'weapon' ? 'อาวุธ' : 'ชุดเกราะ';

  const curW = getWeaponEnhanceBonus(dispWeaponLv, dispWeaponStars);
  const wMax = isEnhanceAtMax(dispWeaponLv, dispWeaponStars);
  const wAsc = canAscendEnhanceStar(dispWeaponLv, dispWeaponStars);
  const nextW = getWeaponEnhanceBonus(
    wMax ? dispWeaponLv : wAsc ? 1 : dispWeaponLv + 1,
    wAsc ? dispWeaponStars + 1 : dispWeaponStars
  );

  const curA = getArmorEnhanceBonus(dispArmorLv, dispArmorStars);
  const aMax = isEnhanceAtMax(dispArmorLv, dispArmorStars);
  const aAsc = canAscendEnhanceStar(dispArmorLv, dispArmorStars);
  const nextA = getArmorEnhanceBonus(
    aMax ? dispArmorLv : aAsc ? 1 : dispArmorLv + 1,
    aAsc ? dispArmorStars + 1 : dispArmorStars
  );

  const showAscendConfirm = Boolean(
    confirmAscend === target && liveCanAscend && !isBusy && liveStarStones >= liveAscendCost.stones && liveCoins >= liveAscendCost.coins
  );

  useEffect(() => {
    if (!showAscendConfirm) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmAscend(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showAscendConfirm]);

  const finishRitual = useCallback(
    (res: EnhanceAttemptResult) => {
      clearRitualTimer();
      ritualLockRef.current = false;
      setRitual(null);
      setLastResult(res);

      const tLbl = res.target === 'weapon' ? 'อาวุธ' : 'ชุดเกราะ';
      if (res.isAscend) {
        engine.audio.sfx('awaken');
        engine.toast(`🌟 เลื่อนดาว${tLbl}เป็น ${res.newStars}★ +1 สำเร็จ`);
      } else if (res.success) {
        engine.audio.sfx(res.newLv >= ENHANCE_STEP_MAX ? 'awaken' : 'forge');
        engine.toast(`🔨 ตีบวก${tLbl}สำเร็จเป็น ${fmtRank(res.newStars, res.newLv)}`);
      } else {
        engine.audio.sfx('guard_break');
        engine.toast(`ตีบวก${tLbl}ไม่สำเร็จ (คงที่ ${fmtRank(res.prevStars, res.prevLv)})`);
      }
      onRefresh();
    },
    [clearRitualTimer, engine, onRefresh]
  );

  const startRitual = (kind: 'enhance' | 'ascend', res: EnhanceAttemptResult) => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const durationMs = prefersReduced ? RITUAL_REDUCED_MS : RITUAL_DURATION_MS;

    const snap: RitualSnapshot = {
      seq: Date.now(),
      kind,
      target: res.target,
      preLv: liveCurLv,
      preStars: liveCurStars,
      preCoins: liveCoins,
      preStarStones: liveStarStones,
      preLuckTokens: liveLuckTokens,
      preWeaponLv: enh.weaponLv,
      preWeaponStars: enh.weaponStars,
      preArmorLv: enh.armorLv,
      preArmorStars: enh.armorStars,
      preCostCoins: liveEnhanceCostCoins,
      preAscendCost: liveAscendCost,
      preRates: liveRates,
      durationMs,
      res,
    };

    clearRitualTimer();
    setLastResult(null);
    setRitual(snap);
    engine.audio.sfx(kind === 'ascend' ? 'spell' : res.target === 'armor' ? 'guard_cast' : 'charge_tick');

    timerRef.current = window.setTimeout(() => {
      finishRitual(res);
    }, durationMs);
  };

  const triggerForge = () => {
    if (ritualLockRef.current || isBusy || liveIsMax || liveCanAscend) return;
    if (liveCoins < liveEnhanceCostCoins) return;
    ritualLockRef.current = true;
    const res = engine.enhanceSectGear(target, liveRates.usedTokens, { silentFeedback: true });
    if (!res.ok) {
      ritualLockRef.current = false;
      onRefresh();
      return;
    }
    startRitual('enhance', res);
  };

  const triggerAscend = () => {
    if (ritualLockRef.current || isBusy || !liveCanAscend) return;
    if (liveStarStones < liveAscendCost.stones || liveCoins < liveAscendCost.coins) return;
    ritualLockRef.current = true;
    setConfirmAscend(null);
    const res = engine.ascendSectGear(target, { silentFeedback: true });
    if (!res.ok) {
      ritualLockRef.current = false;
      onRefresh();
      return;
    }
    startRitual('ascend', res);
  };

  const activeFeedback = !isBusy && lastResult && lastResult.target === dispTarget ? lastResult : null;

  const statusTone = isBusy
    ? 'isBusy'
    : activeFeedback
    ? activeFeedback.isAscend
      ? 'isAscend'
      : activeFeedback.success
      ? 'isSuccess'
      : 'isFail'
    : dispIsMax
    ? 'isMax'
    : dispCanAscend
    ? 'isAscendReady'
    : 'isReady';

  const statusLabel = isBusy
    ? ritual.kind === 'ascend'
      ? 'กำลังเลื่อนดาว'
      : dispTarget === 'armor'
      ? 'กำลังผนึก'
      : 'กำลังตีบวก'
    : activeFeedback
    ? activeFeedback.isAscend
      ? 'เลื่อนดาวสำเร็จ'
      : activeFeedback.success
      ? 'ตีบวกสำเร็จ'
      : 'ไม่สำเร็จ'
    : dispIsMax
    ? 'เต็มสูงสุด'
    : dispCanAscend
    ? 'พร้อมเลื่อนดาว'
    : 'พร้อมตีบวก';

  const feedbackMsg = isBusy
    ? ritual.kind === 'ascend'
      ? `กำลังเลื่อนดาวสู่ ${dispNextStars}★ · กรุณารอผลสักครู่`
      : `กำลัง${dispTarget === 'armor' ? 'ผนึกเกราะ' : 'ตีบวก'}สู่ +${dispNextLv} · กรุณารอผลสักครู่`
    : activeFeedback
    ? activeFeedback.isAscend
      ? `เลื่อนดาวเป็น ${fmtRank(activeFeedback.newStars, activeFeedback.newLv)} แล้ว`
      : activeFeedback.success
      ? activeFeedback.newLv >= ENHANCE_STEP_MAX
        ? `ถึง +${ENHANCE_STEP_MAX} แล้ว · กดเลื่อนดาวเพื่อเพิ่มขั้นถัดไป`
        : `เพิ่มระดับเป็น ${fmtRank(activeFeedback.newStars, activeFeedback.newLv)} แล้ว`
      : `ไม่สำเร็จ · ระดับคงที่ ${fmtRank(activeFeedback.prevStars, activeFeedback.prevLv)}`
    : dispIsMax
    ? 'โบนัสตีบวกทั้งสำนักเต็มขั้นสูงสุดแล้ว'
    : dispCanAscend
    ? `สำเร็จ 100% · โบนัสเดิมอยู่ครบ เริ่ม ${dispNextStars}★ ที่ +1`
    : 'ล้มเหลวไม่ลดระดับ · มีผลกับศิษย์ทุกคน';

  const stageModeClass = dispCanAscend
    ? 'isMode-ascend'
    : dispTarget === 'armor'
    ? 'isMode-armor'
    : 'isMode-weapon';

  const stageAccent = dispCanAscend ? '#fbbf24' : dispTarget === 'armor' ? '#2dd4bf' : dispTierMeta.color;

  const progressRatio = dispIsMax || dispCanAscend ? 1 : dispLv / ENHANCE_STEP_MAX;

  const baseBarPct = Math.min(100, dispRates.baseRate);
  const smithyBarPct = Math.min(100 - baseBarPct, dispRates.smithyBonusPct);
  const luckBarPct = Math.max(0, Math.min(100 - baseBarPct - smithyBarPct, dispRates.tokenBonusPct));

  const switchTarget = (next: EnhanceTarget) => {
    if (isBusy || next === target) return;
    setTarget(next);
    setConfirmAscend(null);
  };

  return (
    <>
      <div className={`smBody isForgeAltar ${stageModeClass}`}>
        {/* Row 1: Fixed 2-column Weapon / Armor Switcher */}
        <div className="forgeTopBar">
          <div className="forgeSeg" role="tablist" aria-label="เลือกประเภทการตีบวก">
            <button
              type="button"
              role="tab"
              aria-selected={dispTarget === 'weapon'}
              disabled={isBusy}
              className={dispTarget === 'weapon' ? 'on' : ''}
              onClick={() => switchTarget('weapon')}
            >
              <span className="forgeTabName">อาวุธ</span>
              <span className="forgeTabRank">{fmtRank(dispWeaponStars, dispWeaponLv)}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={dispTarget === 'armor'}
              disabled={isBusy}
              className={dispTarget === 'armor' ? 'on isArmorTab' : ''}
              onClick={() => switchTarget('armor')}
            >
              <span className="forgeTabName">ชุดเกราะ</span>
              <span className="forgeTabRank">{fmtRank(dispArmorStars, dispArmorLv)}</span>
            </button>
          </div>

          {/* Row 2: Fixed 4-column resource strip (never wraps or swaps items) */}
          <div className="forgeResourceBar" aria-label="ทรัพยากรสำหรับตีบวก">
            <div className="forgeResCell">
              <span>เหรียญ</span>
              <b>{fmtNum(dispCoins)}</b>
            </div>
            <div className="forgeResCell">
              <span>ศิลาดารา</span>
              <b>{fmtNum(dispStarStones)}</b>
            </div>
            <div className="forgeResCell">
              <span>ยันต์</span>
              <b>{fmtNum(dispLuckTokens)}</b>
            </div>
            <div className="forgeResCell">
              <span>เตาหลอม</span>
              <b>Lv.{smithyLv} (+{smithyBonusPct}%)</b>
            </div>
          </div>
        </div>

        {/* Stationary Hero Card (no spinning, shaking, or tap-to-skip) */}
        <div
          className={`forgeAltarStage ${stageModeClass} isStatus-${statusTone}`}
          style={{ '--sm-acc': stageAccent } as CSSProperties}
        >
          <div className={`forgeAnvilFrame ${stageModeClass}`}>
            <SmithyAnvilSvg target={dispTarget} color={stageAccent} />
          </div>

          <div className="forgeHeroInfo">
            <div className="forgeTierLine">
              <span className="forgeTierName" style={{ color: dispTierMeta.color }}>
                {dispTierMeta.label}
              </span>
              <SmithyStars stars={dispStars} />
              <span className={`forgeStatusText is-${statusTone}`}>{statusLabel}</span>
            </div>

            <h3 className="forgeStageHeading">
              <span>{targetLabel} {fmtRank(dispStars, dispLv)}</span>
              {dispIsMax ? (
                <span className="forgeHeadingNext isMax">สูงสุด</span>
              ) : (
                <span className={`forgeHeadingNext${dispCanAscend ? ' isAscend' : ''}`}>
                  → {fmtRank(dispNextStars, dispNextLv)}
                </span>
              )}
            </h3>

            <p className={`forgeFeedbackMsg is-${statusTone}`} role="status" aria-live="polite">
              {feedbackMsg}
            </p>

            {/* Single fixed-height progress bar: shows step progress when idle, smooth GPU fill when busy */}
            <div className="forgeMeterSlot" aria-hidden="true">
              <div className="forgeActionTrack">
                {isBusy ? (
                  <span
                    key={ritual.seq}
                    className={`forgeActionFill isFilling ${stageModeClass}`}
                    style={{ '--fill-ms': `${ritual.durationMs}ms` } as CSSProperties}
                  />
                ) : (
                  <span
                    className={`forgeActionFill isStatic is-${statusTone} ${stageModeClass}`}
                    style={{ transform: `scaleX(${Math.max(0.03, Math.min(1, progressRatio))})` }}
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Fixed 2-column Current -> Next bonus cards */}
        <div className="forgeStatGrid">
          {dispTarget === 'weapon' ? (
            <>
              <div className="forgeStatCard">
                <span className="forgeStatLabel">โจมตีทั้งสำนัก</span>
                <div className="forgeStatMain">
                  <b>+{fmtPct(curW.atkPct)}</b>
                  {!dispIsMax ? (
                    <span className="forgeDeltaUp">→ +{fmtPct(nextW.atkPct)}</span>
                  ) : (
                    <span className="forgeDeltaMax">สูงสุด</span>
                  )}
                </div>
                <span className="forgeStatSub">
                  โบนัสคงที่ +{fmtNum(curW.atkFlat)}
                  {!dispIsMax ? ` → +${fmtNum(nextW.atkFlat)}` : ''}
                </span>
              </div>
              <div className="forgeStatCard">
                <span className="forgeStatLabel">พลังปราณทั้งสำนัก</span>
                <div className="forgeStatMain">
                  <b>+{fmtPct(curW.qiPct)}</b>
                  {!dispIsMax ? (
                    <span className="forgeDeltaUp">→ +{fmtPct(nextW.qiPct)}</span>
                  ) : (
                    <span className="forgeDeltaMax">สูงสุด</span>
                  )}
                </div>
                <span className="forgeStatSub">
                  {dispIsMax ? 'เต็มระดับสูงสุดแล้ว' : `เพิ่มอีก +${Math.round((nextW.qiPct - curW.qiPct) * 100)}%`}
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="forgeStatCard">
                <span className="forgeStatLabel">ชีวิต &amp; ป้องกันทั้งสำนัก</span>
                <div className="forgeStatMain">
                  <b>+{fmtPct(curA.hpPct)}</b>
                  {!dispIsMax ? (
                    <span className="forgeDeltaUp">→ +{fmtPct(nextA.hpPct)}</span>
                  ) : (
                    <span className="forgeDeltaMax">สูงสุด</span>
                  )}
                </div>
                <span className="forgeStatSub">
                  HP +{fmtNum(curA.hpFlat)} · DEF +{fmtNum(curA.defFlat)}
                </span>
              </div>
              <div className="forgeStatCard">
                <span className="forgeStatLabel">ความว่องไวทั้งสำนัก</span>
                <div className="forgeStatMain">
                  <b>+{fmtPct(curA.spdPct)}</b>
                  {!dispIsMax ? (
                    <span className="forgeDeltaUp">→ +{fmtPct(nextA.spdPct)}</span>
                  ) : (
                    <span className="forgeDeltaMax">สูงสุด</span>
                  )}
                </div>
                <span className="forgeStatSub">
                  {dispIsMax
                    ? 'เต็มระดับสูงสุดแล้ว'
                    : nextA.spdPct > curA.spdPct
                    ? `เพิ่มอีก +${Math.round((nextA.spdPct - curA.spdPct) * 100)}%`
                    : 'เพิ่มเมื่อถึง +5 / +10 / เลื่อนดาว'}
                </span>
              </div>
            </>
          )}
        </div>

        {/* Fixed-height control panel across Enhance / Ascend / Max */}
        <div
          className={`forgeControlPanel${
            dispIsMax ? ' isMax' : dispCanAscend ? ' isAscend' : ''
          }`}
        >
          {dispIsMax ? (
            <>
              <div className="forgePanelHead">
                <span className="forgePanelTitle">ระดับสูงสุดของ{targetLabel}</span>
                <b className="forgeRateNum isMax">{ENHANCE_MAX_STARS}★ +{ENHANCE_STEP_MAX}</b>
              </div>
              <div className="forgeRateTrack" aria-hidden="true">
                <i className="isLuck" style={{ width: '100%' }} />
              </div>
              <div className="forgeLegendRow">
                <span>โบนัสทั้งหมดทำงานเต็มที่แล้วสำหรับศิษย์ทุกคน</span>
              </div>
              <div className="forgePanelFoot isCenter">
                <span>ไม่ต้องใช้วัตถุดิบเพิ่มเติม</span>
              </div>
            </>
          ) : dispCanAscend ? (
            <>
              <div className="forgePanelHead">
                <span className="forgePanelTitle">
                  เลื่อนดาว {dispStars}★ → {dispNextStars}★
                </span>
                <b className="forgeRateNum isHigh">100%</b>
              </div>
              <div className="forgeRateTrack" aria-hidden="true">
                <i className="isLuck" style={{ width: '100%' }} />
              </div>
              <div className="forgeLegendRow">
                <span>ศิลาดาราหาได้จากการเลื่อนเลเวลสำนัก · ไม่มีการล้มเหลว</span>
              </div>
              <div className="forgeCostGrid">
                <div className={`forgeCostCell${dispStarStones >= dispAscendCost.stones ? ' isReady' : ' isShort'}`}>
                  <span>ศิลาดารา</span>
                  <b>
                    {fmtNum(dispStarStones)}/{fmtNum(dispAscendCost.stones)}{' '}
                    <em>{dispStarStones >= dispAscendCost.stones ? 'พอ' : 'ขาด'}</em>
                  </b>
                </div>
                <div className={`forgeCostCell${dispCoins >= dispAscendCost.coins ? ' isReady' : ' isShort'}`}>
                  <span>เหรียญ</span>
                  <b>
                    {fmtNum(dispCoins)}/{fmtNum(dispAscendCost.coins)}{' '}
                    <em>{dispCoins >= dispAscendCost.coins ? 'พอ' : 'ขาด'}</em>
                  </b>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="forgePanelHead">
                <span className="forgePanelTitle">
                  โอกาสสำเร็จ ({dispTarget === 'armor' ? 'ผนึกเกราะ' : 'ตีบวก'})
                </span>
                <b
                  className={`forgeRateNum ${
                    dispRates.totalRate >= 75 ? 'isHigh' : dispRates.totalRate >= 45 ? 'isMid' : 'isLow'
                  }`}
                >
                  {dispRates.totalRate}%
                </b>
              </div>

              <div className="forgeRateTrack" aria-hidden="true">
                <i className="isBase" style={{ width: `${baseBarPct}%` }} />
                {smithyBarPct > 0 && <i className="isSmithy" style={{ width: `${smithyBarPct}%` }} />}
                {luckBarPct > 0 && <i className="isLuck" style={{ width: `${luckBarPct}%` }} />}
              </div>

              <div className="forgeLegendRow">
                <span className="forgeLegendItem">
                  <i className="isBase" />
                  ฐาน {dispRates.baseRate}%
                </span>
                <span className="forgeLegendItem">
                  <i className="isSmithy" />
                  เตา +{dispRates.smithyBonusPct}%
                </span>
                <span className="forgeLegendItem">
                  <i className="isLuck" />
                  ยันต์ +{dispRates.tokenBonusPct}%
                </span>
              </div>

              <div className="forgeTokenRow">
                <span className="forgeTokenLabel">
                  ยันต์เสริมดวง (+{ENHANCE_TOKEN_BONUS_PCT}%/ชิ้น)
                </span>
                <div className="forgeStepGroup">
                  <button
                    type="button"
                    className="forgeStepBtn"
                    disabled={isBusy || dispRates.usedTokens <= 0}
                    aria-label="ลดยันต์เสริมดวง"
                    onClick={() => setRequestedTokens((n) => Math.max(0, n - 1))}
                  >
                    −
                  </button>
                  <span className="forgeStepVal">
                    {dispRates.usedTokens}/{dispRates.maxUsefulTokens}
                  </span>
                  <button
                    type="button"
                    className="forgeStepBtn"
                    disabled={isBusy || dispRates.usedTokens >= dispRates.maxUsefulTokens}
                    aria-label="เพิ่มยันต์เสริมดวง"
                    onClick={() =>
                      setRequestedTokens((n) => Math.min(dispRates.maxUsefulTokens, n + 1))
                    }
                  >
                    +
                  </button>
                  <button
                    type="button"
                    className="forgeMaxTokenBtn"
                    disabled={
                      isBusy ||
                      dispRates.maxUsefulTokens <= 0 ||
                      dispRates.usedTokens >= dispRates.maxUsefulTokens
                    }
                    onClick={() => setRequestedTokens(dispRates.maxUsefulTokens)}
                  >
                    สูงสุด
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Stationary footer button — disabled while busy, no skip */}
      <div className="smFoot isGachaFoot">
        {isBusy ? (
          <button
            type="button"
            className={`smBtn gachaPullBtn ${dispCanAscend ? 'isAscend' : dispTarget === 'armor' ? 'isArmorEnhance' : 'isTen'}`}
            disabled
          >
            {ritual.kind === 'ascend'
              ? `กำลังเลื่อนดาวสู่ ${dispNextStars}★...`
              : dispTarget === 'armor'
              ? `กำลังผนึกเกราะสู่ +${dispNextLv}...`
              : `กำลังตีบวกสู่ +${dispNextLv}...`}
          </button>
        ) : dispIsMax ? (
          <button type="button" className="smBtn gachaPullBtn isTen" disabled>
            เต็มขั้นสูงสุดแล้ว ({ENHANCE_MAX_STARS}★ +{ENHANCE_STEP_MAX})
          </button>
        ) : dispCanAscend ? (
          <button
            type="button"
            className="smBtn gachaPullBtn isAscend"
            disabled={!canAffordAscend}
            onClick={() => setConfirmAscend(target)}
          >
            {canAffordAscend
              ? `เลื่อนดาว ${dispTarget === 'weapon' ? 'อาวุธ' : 'ชุดเกราะ'}เป็น ${dispNextStars}★`
              : dispStarStones < dispAscendCost.stones
              ? `ศิลาดาราไม่พอ (${fmtNum(dispStarStones)}/${fmtNum(dispAscendCost.stones)})`
              : `เหรียญไม่พอ (${fmtNum(dispCoins)}/${fmtNum(dispAscendCost.coins)})`}
          </button>
        ) : (
          <button
            type="button"
            className={`smBtn gachaPullBtn ${dispTarget === 'armor' ? 'isArmorEnhance' : 'isTen'}`}
            disabled={!canAffordEnhance}
            onClick={triggerForge}
          >
            {canAffordEnhance
              ? `${dispTarget === 'armor' ? 'ผนึกเกราะ' : 'ตีบวก'} +${dispNextLv} · ${fmtNum(dispEnhanceCost)} เหรียญ`
              : `เหรียญไม่พอ (${fmtNum(dispCoins)}/${fmtNum(dispEnhanceCost)})`}
          </button>
        )}
      </div>

      {showAscendConfirm && (
        <div
          className="forgeAscendConfirmBackdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`ยืนยันเลื่อนดาว${targetLabel}`}
          onClick={() => setConfirmAscend(null)}
        >
          <div className="forgeAscendConfirmCard" onClick={(e) => e.stopPropagation()}>
            <div className="forgeAscendConfirmHead">
              <span className="forgeAscendConfirmTitle">
                ยืนยันเลื่อนดาว{targetLabel}
              </span>
              <span className="forgeAscendConfirmRank">
                {fmtRank(dispStars, dispLv)} → {fmtRank(dispNextStars, 1)}
              </span>
            </div>

            <div className="forgeAscendConfirmStats">
              {dispTarget === 'weapon' ? (
                <>
                  <div className="forgeAscendConfirmStatRow">
                    <span>โจมตีทั้งสำนัก</span>
                    <b>
                      +{fmtPct(curW.atkPct)} → <em className="isUp">+{fmtPct(nextW.atkPct)}</em>
                    </b>
                  </div>
                  <div className="forgeAscendConfirmStatRow">
                    <span>พลังปราณทั้งสำนัก</span>
                    <b>
                      +{fmtPct(curW.qiPct)} → <em className="isUp">+{fmtPct(nextW.qiPct)}</em>
                    </b>
                  </div>
                </>
              ) : (
                <>
                  <div className="forgeAscendConfirmStatRow">
                    <span>ชีวิต &amp; ป้องกันทั้งสำนัก</span>
                    <b>
                      +{fmtPct(curA.hpPct)} → <em className="isUp">+{fmtPct(nextA.hpPct)}</em>
                    </b>
                  </div>
                  <div className="forgeAscendConfirmStatRow">
                    <span>ความว่องไวทั้งสำนัก</span>
                    <b>
                      +{fmtPct(curA.spdPct)} → <em className="isUp">+{fmtPct(nextA.spdPct)}</em>
                    </b>
                  </div>
                </>
              )}
            </div>

            <div className="forgeAscendConfirmCosts">
              <div className="forgeAscendConfirmCostItem">
                <span>ใช้ศิลาดารา</span>
                <b>
                  −{fmtNum(dispAscendCost.stones)}{' '}
                  <small>(เหลือ {fmtNum(dispStarStones - dispAscendCost.stones)})</small>
                </b>
              </div>
              <div className="forgeAscendConfirmCostItem">
                <span>ใช้เหรียญ</span>
                <b>
                  −{fmtNum(dispAscendCost.coins)}{' '}
                  <small>(เหลือ {fmtNum(dispCoins - dispAscendCost.coins)})</small>
                </b>
              </div>
            </div>

            <p className="forgeAscendConfirmNote">
              สำเร็จ 100% · โบนัสเดิมทั้งหมดอยู่ครบ และเริ่มตีบวก {dispNextStars}★ ที่ +1
            </p>

            <div className="forgeAscendConfirmActions">
              <button
                type="button"
                className="gachaGhostBtn forgeAscendCancelBtn"
                onClick={() => setConfirmAscend(null)}
              >
                ยกเลิก
              </button>
              <button
                type="button"
                className="smBtn gachaPullBtn isAscend forgeAscendOkBtn"
                onClick={triggerAscend}
              >
                ยืนยันเลื่อนดาว {dispNextStars}★
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
