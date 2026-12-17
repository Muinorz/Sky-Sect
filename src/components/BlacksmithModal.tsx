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
  onOpenSkinGacha?: () => void;
  onRefresh: () => void;
}

function fmtPct(ratio: number): string {
  return `${Math.round(ratio * 100)}%`;
}

function clampPct(n: number): number {
  return Math.max(0, Math.min(100, n));
}

function computeSuspenseStopPct(res: EnhanceAttemptResult, preRate: number, seq: number): number {
  const rate = Math.max(1, Math.min(99, Math.round(preRate)));
  const frac = ((seq * 9301 + 49297) % 233280) / 233280;
  if (res.success) {
    // Dramatic near-threshold or crisp center hit inside [0..rate]
    const minHit = Math.max(4, Math.round(rate * 0.25));
    const maxHit = Math.max(minHit, rate - 2);
    return Math.round(minHit + frac * (maxHit - minHit));
  }
  // Suspenseful near-miss just past the threshold or deeper in the fail zone
  const minMiss = Math.min(98, rate + 3);
  const maxMiss = Math.max(minMiss, Math.min(98, rate + 26));
  return Math.round(minMiss + frac * (maxMiss - minMiss));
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
      className="smithyAnvilSvg"
      viewBox="0 0 120 120"
      width="92"
      height="92"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={auraId} cx="50%" cy="46%" r="50%">
          <stop offset="0%" stopColor={color} stopOpacity="0.44" />
          <stop offset="65%" stopColor={color} stopOpacity="0.14" />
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
      <circle cx="60" cy="54" r="43" fill="none" stroke={color} strokeOpacity="0.45" strokeWidth="1.2" />
      <circle
        cx="60"
        cy="54"
        r="38"
        fill="none"
        stroke="#f59e0b"
        strokeOpacity="0.42"
        strokeWidth="0.9"
        strokeDasharray="3 4"
      />

      <g>
        <ellipse cx="60" cy="109" rx="34" ry="3.2" fill="#020617" fillOpacity="0.55" />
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
          strokeOpacity="0.72"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </g>

      {target === 'weapon' ? (
        <g transform="translate(60 53) rotate(36)">
          <polygon points="0,-46 7.5,-29 7.2,13 -7.2,13 -7.5,-29" fill={color} fillOpacity="0.22" />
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

function ForgeHammerSvg({ color }: { color: string }) {
  const uid = useId().replace(/:/g, '');
  const headId = `fhHead_${uid}`;
  const goldId = `fhGold_${uid}`;
  return (
    <svg className="forgeHammerSvg" viewBox="0 0 80 80" width="62" height="62" aria-hidden="true">
      <defs>
        <linearGradient id={headId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#94a3b8" />
          <stop offset="48%" stopColor="#334155" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id={goldId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="55%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
      </defs>
      <rect x="36" y="30" width="7.5" height="42" rx="3" fill="#5c2d16" stroke={`url(#${goldId})`} strokeWidth="1.2" />
      <rect x="14" y="12" width="52" height="22" rx="4" fill={`url(#${headId})`} stroke={`url(#${goldId})`} strokeWidth="1.8" />
      <polygon points="40,16 46,23 40,30 34,23" fill={color} stroke="#fffbeb" strokeWidth="1" />
      <line x1="20" y1="16" x2="20" y2="30" stroke="#fbbf24" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="60" y1="16" x2="60" y2="30" stroke="#fbbf24" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function ArmorPressWingSvg({ side }: { side: 'left' | 'right' }) {
  const uid = useId().replace(/:/g, '');
  const jadeId = `apJade_${uid}`;
  const steelId = `apSteel_${uid}`;
  return (
    <svg
      className={`forgePressWingSvg ${side === 'left' ? 'isLeft' : 'isRight'}`}
      viewBox="0 0 36 88"
      width="28"
      height="74"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={jadeId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#a7f3d0" />
          <stop offset="50%" stopColor="#2dd4bf" />
          <stop offset="100%" stopColor="#0f766e" />
        </linearGradient>
        <linearGradient id={steelId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
      </defs>
      {side === 'left' ? (
        <g>
          <path d="M2,12 L22,22 L28,44 L22,66 L2,76 L8,44 Z" fill={`url(#${steelId})`} stroke={`url(#${jadeId})`} strokeWidth="2" />
          <polygon points="15,34 25,44 15,54 10,44" fill={`url(#${jadeId})`} />
        </g>
      ) : (
        <g>
          <path d="M34,12 L14,22 L8,44 L14,66 L34,76 L28,44 Z" fill={`url(#${steelId})`} stroke={`url(#${jadeId})`} strokeWidth="2" />
          <polygon points="21,34 26,44 21,54 11,44" fill={`url(#${jadeId})`} />
        </g>
      )}
    </svg>
  );
}

function AstralGateSvg({ stars }: { stars: number }) {
  return (
    <svg className="ascendGateSvg" viewBox="0 0 120 120" width="112" height="112" aria-hidden="true">
      <circle
        cx="60"
        cy="60"
        r="52"
        fill="none"
        stroke="#fbbf24"
        strokeOpacity="0.45"
        strokeWidth="1.2"
        strokeDasharray="4 4"
      />
      <polygon
        points="60,8 73,42 109,44 81,66 90,101 60,81 30,101 39,66 11,44 47,42"
        fill="none"
        stroke="#fde68a"
        strokeOpacity="0.34"
        strokeWidth="1.1"
      />
      {[0, 1, 2, 3, 4].map((idx) => {
        const ang = ((-90 + idx * 72) * Math.PI) / 180;
        const cx = 60 + Math.cos(ang) * 47;
        const cy = 60 + Math.sin(ang) * 47;
        const lit = idx < stars;
        return (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r={lit ? 3.5 : 2.2}
            fill={lit ? '#fef08a' : '#475569'}
            stroke={lit ? '#f59e0b' : '#94a3b8'}
            strokeWidth="1"
          />
        );
      })}
    </svg>
  );
}

interface ForgeRitualState {
  seq: number;
  target: EnhanceTarget;
  phase: 'heating' | 'omen' | 'strike';
  preLv: number;
  preStars: number;
  preRate: number;
  stopPct: number;
  isHighStakes: boolean;
  res: EnhanceAttemptResult;
}

interface AscendRitualState {
  seq: number;
  target: EnhanceTarget;
  phase: 'aligning' | 'converge' | 'ascendBurst';
  preLv: number;
  preStars: number;
  res: EnhanceAttemptResult;
}

const FORGE_EMBER_ANGLES = [-74, -46, -18, 12, 42, 70];
const FORGE_SPARK_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

export function BlacksmithWorkspace({
  engine,
  initialTarget = 'weapon',
  onOpenSkinGacha,
  onRefresh,
}: BlacksmithWorkspaceProps) {
  const [target, setTarget] = useState<EnhanceTarget>(initialTarget);
  const [requestedTokens, setRequestedTokens] = useState(0);
  const [lastResult, setLastResult] = useState<EnhanceAttemptResult | null>(null);
  const [forging, setForging] = useState<ForgeRitualState | null>(null);
  const [ascending, setAscending] = useState<AscendRitualState | null>(null);
  const [confirmAscend, setConfirmAscend] = useState<EnhanceTarget | null>(null);
  const [animState, setAnimState] = useState<{
    seq: number;
    target: EnhanceTarget;
    mode: 'success' | 'ascend' | 'fail';
    isPeak: boolean;
    stopPct: number | null;
    preRate: number | null;
    label: string;
  } | null>(null);

  const timersRef = useRef<number[]>([]);

  const clearRitualTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearRitualTimers();
  }, [clearRitualTimers]);

  useEffect(() => {
    clearRitualTimers();
    setForging(null);
    setAscending(null);
    setConfirmAscend(null);
    setTarget(initialTarget);
    setAnimState(null);
  }, [initialTarget, clearRitualTimers]);

  const enh = engine.getEnhanceState();
  const coins = Math.floor(engine.gems);
  const sectCp = Math.round(engine.sect.sectCP());

  const starStones = Math.max(0, Math.floor(enh.starStones || 0));
  const smithyLv = engine.sect.BL(38);
  const smithyBonusPct = getEnhanceSmithyBonusPct(smithyLv);

  const curLv = getEnhanceLevel(enh, target);
  const curStars = getEnhanceStars(enh, target);
  const isMax = isEnhanceAtMax(curLv, curStars);
  const canAscend = canAscendEnhanceStar(curLv, curStars);

  const nextStars = canAscend ? curStars + 1 : curStars;
  const nextLv = isMax ? curLv : canAscend ? 1 : curLv + 1;

  const ascendCost = canAscend ? getAscendStarCost(target, curStars) : { stones: 0, coins: 0 };
  const enhanceCostCoins = isMax || canAscend ? 0 : getEnhanceCost(target, curLv, curStars);

  const canAffordEnhance = !isMax && !canAscend && coins >= enhanceCostCoins;
  const canAffordAscend = canAscend && starStones >= ascendCost.stones && coins >= ascendCost.coins;

  const rates =
    isMax || canAscend
      ? {
          baseRate: 0,
          smithyBonusPct,
          usedTokens: 0,
          maxUsefulTokens: 0,
          tokenBonusPct: 0,
          totalRate: 0,
        }
      : computeEnhanceSuccessRates({
          currentLv: curLv,
          currentStars: curStars,
          smithyBuildingLv: smithyLv,
          requestedTokens,
          ownedTokens: enh.luckTokens,
        });

  useEffect(() => {
    setRequestedTokens((prev) => {
      const clamped = Math.min(prev, rates.maxUsefulTokens);
      return clamped === prev ? prev : clamped;
    });
  }, [rates.maxUsefulTokens]);

  const tierMeta = getEnhanceTierMeta(curLv, curStars);
  const targetLabel = target === 'weapon' ? 'อาวุธ' : 'ชุดเกราะ';

  const curW = getWeaponEnhanceBonus(enh.weaponLv, enh.weaponStars);
  const wMax = isEnhanceAtMax(enh.weaponLv, enh.weaponStars);
  const wAsc = canAscendEnhanceStar(enh.weaponLv, enh.weaponStars);
  const nextW = getWeaponEnhanceBonus(
    wMax ? enh.weaponLv : wAsc ? 1 : enh.weaponLv + 1,
    wAsc ? enh.weaponStars + 1 : enh.weaponStars
  );

  const curA = getArmorEnhanceBonus(enh.armorLv, enh.armorStars);
  const aMax = isEnhanceAtMax(enh.armorLv, enh.armorStars);
  const aAsc = canAscendEnhanceStar(enh.armorLv, enh.armorStars);
  const nextA = getArmorEnhanceBonus(
    aMax ? enh.armorLv : aAsc ? 1 : enh.armorLv + 1,
    aAsc ? enh.armorStars + 1 : enh.armorStars
  );

  const applyOutcomeFeedback = useCallback(
    (res: EnhanceAttemptResult, stopPct: number | null, preRate: number | null) => {
      clearRitualTimers();
      setForging(null);
      setAscending(null);
      setLastResult(res);
      const isPeak = Boolean(!res.isAscend && res.success && res.newLv >= ENHANCE_STEP_MAX);
      setAnimState((prev) => ({
        seq: (prev?.seq ?? 0) + 1,
        target: res.target,
        mode: res.isAscend ? 'ascend' : res.success ? 'success' : 'fail',
        isPeak,
        stopPct,
        preRate,
        label: res.isAscend
          ? `🌟 เลื่อนขั้นดารา ${res.newStars}★!`
          : isPeak
          ? `👑 จุดสูงสุด +${res.newLv}!`
          : res.success
          ? res.target === 'weapon'
            ? `🔥 หลอมสำเร็จ +${res.newLv}!`
            : `🛡️ ผนึกสำเร็จ +${res.newLv}!`
          : `💨 ดับไฟ — คงที่ +${res.prevLv}`,
      }));
      const tLbl = res.target === 'weapon' ? 'อาวุธ' : 'ชุดเกราะ';
      if (res.isAscend) {
        engine.audio.sfx('awaken');
        engine.toast(`🌟 อัพเกรด${tLbl}ขึ้นระดับ ${res.newStars}★ สำเร็จ! เริ่มตีบวกใหม่ที่ +1`);
      } else if (res.success) {
        engine.audio.sfx(res.newLv >= ENHANCE_STEP_MAX ? 'awaken' : 'forge');
        const starBadge = res.prevStars > 0 ? `${res.prevStars}★ ` : '';
        engine.toast(`🔨 ตีบวก${tLbl}สำเร็จ! ศิษย์ทุกคนได้รับโบนัส ${starBadge}+${res.newLv}`);
      } else {
        engine.audio.sfx('guard_break');
        const starBadge = res.prevStars > 0 ? `${res.prevStars}★ ` : '';
        engine.toast(`💨 ตีบวก${tLbl}ล้มเหลว (ระดับยังคงที่ ${starBadge}+${res.prevLv})`);
      }
      onRefresh();
    },
    [clearRitualTimers, engine, onRefresh]
  );

  const startForgeRitual = (res: EnhanceAttemptResult, preLv: number, preStars: number, preRate: number) => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const seq = Date.now();
    const stopPct = computeSuspenseStopPct(res, preRate, seq);
    if (prefersReduced) {
      applyOutcomeFeedback(res, stopPct, preRate);
      return;
    }

    const isHighStakes = preLv >= 7 || preRate < 70;
    const isArmor = res.target === 'armor';
    clearRitualTimers();
    setAnimState(null);
    setAscending(null);
    setForging({
      seq,
      target: res.target,
      phase: 'heating',
      preLv,
      preStars,
      preRate,
      stopPct,
      isHighStakes,
      res,
    });
    engine.audio.sfx(isArmor ? 'guard_cast' : 'charge_tick');

    const tOmen = window.setTimeout(() => {
      setForging((prev) => (prev && prev.seq === seq ? { ...prev, phase: 'omen' } : prev));
      engine.audio.sfx(isHighStakes && !isArmor ? 'boss_ult_charge' : 'charge_tick');
    }, 440);

    const tStrike = window.setTimeout(() => {
      setForging((prev) => (prev && prev.seq === seq ? { ...prev, phase: 'strike' } : prev));
      engine.audio.sfx(isArmor ? 'shield' : 'heavy');
    }, 920);

    const tDone = window.setTimeout(() => {
      applyOutcomeFeedback(res, stopPct, preRate);
    }, 1360);

    timersRef.current = [tOmen, tStrike, tDone];
  };

  const startAscendRitual = (res: EnhanceAttemptResult, preLv: number, preStars: number) => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      applyOutcomeFeedback(res, null, null);
      return;
    }

    const seq = Date.now();
    clearRitualTimers();
    setAnimState(null);
    setForging(null);
    setAscending({
      seq,
      target: res.target,
      phase: 'aligning',
      preLv,
      preStars,
      res,
    });
    engine.audio.sfx('spell');

    const tConverge = window.setTimeout(() => {
      setAscending((prev) => (prev && prev.seq === seq ? { ...prev, phase: 'converge' } : prev));
      engine.audio.sfx('charge_ready');
    }, 420);

    const tBurst = window.setTimeout(() => {
      setAscending((prev) => (prev && prev.seq === seq ? { ...prev, phase: 'ascendBurst' } : prev));
      engine.audio.sfx('lvl');
    }, 860);

    const tDone = window.setTimeout(() => {
      applyOutcomeFeedback(res, null, null);
    }, 1320);

    timersRef.current = [tConverge, tBurst, tDone];
  };

  const skipActiveRitual = () => {
    if (forging) {
      applyOutcomeFeedback(forging.res, forging.stopPct, forging.preRate);
      return;
    }
    if (ascending) {
      applyOutcomeFeedback(ascending.res, null, null);
    }
  };

  const triggerForge = () => {
    if (forging || ascending || isMax || canAscend) return;
    const preLv = curLv;
    const preStars = curStars;
    const preRate = rates.totalRate;
    const res = engine.enhanceSectGear(target, rates.usedTokens, { silentFeedback: true });
    if (!res.ok) {
      onRefresh();
      return;
    }
    startForgeRitual(res, preLv, preStars, preRate);
  };

  const triggerAscend = () => {
    if (forging || ascending || !canAscend) return;
    setConfirmAscend(null);
    const preLv = curLv;
    const preStars = curStars;
    const res = engine.ascendSectGear(target, { silentFeedback: true });
    if (!res.ok) {
      onRefresh();
      return;
    }
    startAscendRitual(res, preLv, preStars);
  };

  const showAscendConfirm = Boolean(confirmAscend === target && canAscend && canAffordAscend && !forging && !ascending);

  const activeForging = forging && forging.target === target ? forging : null;
  const activeAscending = ascending && ascending.target === target ? ascending : null;
  const isBusy = Boolean(activeForging || activeAscending);
  const activeFeedback = !isBusy && lastResult && lastResult.target === target ? lastResult : null;
  const activeAnim = !isBusy && animState && animState.target === target ? animState : null;

  const dispLv = activeForging ? activeForging.preLv : activeAscending ? activeAscending.preLv : curLv;
  const dispStars = activeForging ? activeForging.preStars : activeAscending ? activeAscending.preStars : curStars;
  const dispTierMeta = activeForging || activeAscending ? getEnhanceTierMeta(dispLv, dispStars) : tierMeta;
  const tierInk = dispTierMeta.color;
  const dispIsMax = !isBusy && isMax;
  const dispCanAscend = Boolean(activeAscending) || (!activeForging && canAscend);
  const dispNextStars = dispCanAscend ? dispStars + 1 : dispStars;
  const dispNextLv = dispIsMax ? dispLv : dispCanAscend ? 1 : dispLv + 1;

  const dispW =
    isBusy && target === 'weapon' ? getWeaponEnhanceBonus(dispLv, dispStars) : curW;
  const dispA =
    isBusy && target === 'armor' ? getArmorEnhanceBonus(dispLv, dispStars) : curA;

  const isAscendMode = dispCanAscend;
  const stageModeClass = isAscendMode ? 'isMode-ascend' : target === 'armor' ? 'isMode-armor' : 'isMode-weapon';

  const gaugeRate = activeForging
    ? activeForging.preRate
    : activeAnim?.preRate != null && activeAnim.mode !== 'ascend'
    ? activeAnim.preRate
    : rates.totalRate;
  const needleStopPct = activeForging
    ? activeForging.stopPct
    : activeAnim?.stopPct != null
    ? activeAnim.stopPct
    : Math.min(92, Math.max(12, Math.round(gaugeRate * 0.5)));

  const heatGaugeMode = activeForging
    ? `isPhase-${activeForging.phase}`
    : activeAscending
    ? `isAscend-${activeAscending.phase}`
    : activeAnim
    ? `isResult-${activeAnim.mode}`
    : 'isIdle';

  return (
    <>
      <div className={`smBody isForgeAltar ${stageModeClass}`}>
        <div className="forgeTopBar">
          <div className="forgeSeg" role="tablist" aria-label="เลือกประเภทการตีบวก">
            <button
              type="button"
              role="tab"
              aria-selected={target === 'weapon'}
              disabled={isBusy}
              className={target === 'weapon' ? 'on' : ''}
              onClick={() => {
                setTarget('weapon');
                setConfirmAscend(null);
                setAnimState(null);
              }}
            >
              ⚔️ อาวุธ ({enh.weaponStars > 0 ? `${enh.weaponStars}★ ` : ''}+{enh.weaponLv})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={target === 'armor'}
              disabled={isBusy}
              className={target === 'armor' ? 'on isArmorTab' : ''}
              onClick={() => {
                setTarget('armor');
                setConfirmAscend(null);
                setAnimState(null);
              }}
            >
              🛡️ ชุดเกราะ ({enh.armorStars > 0 ? `${enh.armorStars}★ ` : ''}+{enh.armorLv})
            </button>
          </div>
          <span className="forgeInfoPill">
            {isAscendMode
              ? `🌟 ตำหนักดารา · ศิลาดารา ${starStones.toLocaleString('en')}`
              : `🔥 โรงหลอม Lv.${smithyLv} (+${smithyBonusPct}%) · CP ${sectCp.toLocaleString('en')}`}
          </span>
        </div>

        {/* Distinct Forge / Bastion / Astral Gate Stage */}
        <div
          className={`forgeAltarStage smAnvilBanner ${stageModeClass}${
            activeForging
              ? ` isRitual-${activeForging.phase}${activeForging.isHighStakes ? ' isHighStakes' : ''}`
              : activeAscending
              ? ` isAscendRitual-${activeAscending.phase}`
              : activeAnim
              ? ` isForge-${activeAnim.mode}${activeAnim.isPeak ? ' isPeakMasterwork' : ''}`
              : ''
          }`}
          style={
            {
              '--sm-acc': isAscendMode
                ? '#fbbf24'
                : target === 'armor'
                ? '#2dd4bf'
                : dispTierMeta.color,
              '--forge-rate': `${clampPct(gaugeRate)}%`,
              '--forge-stop': `${clampPct(needleStopPct)}%`,
            } as CSSProperties
          }
          onClick={isBusy ? skipActiveRitual : undefined}
          title={isBusy ? 'แตะเพื่อเปิดผลทันที' : undefined}
        >
          <svg
            className={`forgeArrayRing ${stageModeClass}${
              activeForging
                ? activeForging.phase === 'omen' || activeForging.phase === 'strike'
                  ? ' isHyper'
                  : ' isFast'
                : activeAscending
                ? activeAscending.phase === 'ascendBurst'
                  ? ' isHyper'
                  : ' isFast'
                : ''
            }`}
            viewBox="0 0 200 200"
            aria-hidden="true"
          >
            <circle cx="100" cy="100" r="88" stroke="currentColor" strokeWidth="1.2" strokeDasharray="6 6" fill="none" opacity="0.34" />
            <circle cx="100" cy="100" r="70" stroke="currentColor" strokeWidth="1.4" fill="none" opacity="0.26" />
            {isAscendMode ? (
              <polygon
                points="100,14 123,66 179,72 136,109 148,164 100,135 52,164 64,109 21,72 77,66"
                stroke="currentColor"
                strokeWidth="1.2"
                fill="none"
                opacity="0.4"
              />
            ) : target === 'armor' ? (
              <polygon
                points="100,16 173,58 173,142 100,184 27,142 27,58"
                stroke="currentColor"
                strokeWidth="1.3"
                fill="none"
                opacity="0.34"
              />
            ) : (
              <polygon
                points="100,12 162,38 188,100 162,162 100,188 38,162 12,100 38,38"
                stroke="currentColor"
                strokeWidth="1.1"
                fill="none"
                opacity="0.3"
              />
            )}
          </svg>

          {activeAnim && activeAnim.mode !== 'fail' && (
            <div key={`sheen_${activeAnim.seq}`} className="smAnvilSheenClip" aria-hidden="true">
              <span className="smAnvilSheen" />
            </div>
          )}

          {activeForging && (
            <div
              key={`heat_${activeForging.seq}`}
              className={`forgeHeatSweep ${stageModeClass} isPhase-${activeForging.phase}`}
              aria-hidden="true"
            />
          )}

          {activeAscending && (
            <div
              key={`beam_${activeAscending.seq}`}
              className={`ascendSkyBeam isPhase-${activeAscending.phase}`}
              aria-hidden="true"
            />
          )}

          <div
            className={`forgeAnvilFrame smAnvilWrap ${stageModeClass}${
              activeForging
                ? ` isRitual-${activeForging.phase}`
                : activeAscending
                ? ` isAscendRitual-${activeAscending.phase}`
                : activeAnim
                ? ` isForgeAnim isForge-${activeAnim.mode}${activeAnim.isPeak ? ' isPeakMasterwork' : ''}`
                : ''
            }`}
          >
            {/* Star Ascension Constellation Gate (strictly isolated from forge hammer/press) */}
            {isAscendMode && (
              <div className="ascendGateOverlay" aria-hidden="true">
                <AstralGateSvg stars={dispStars} />
              </div>
            )}

            {/* Weapon / Armor heating particles */}
            {activeForging && (activeForging.phase === 'heating' || activeForging.phase === 'omen') && (
              <div
                className={`forgeEmberLayer isPhase-${activeForging.phase}${
                  activeForging.target === 'armor' ? ' isArmorMotif' : ''
                }`}
                aria-hidden="true"
              >
                {FORGE_EMBER_ANGLES.map((deg, idx) => (
                  <span
                    key={idx}
                    className="forgeEmberDot"
                    style={
                      {
                        '--ex': `${Math.round(Math.sin((deg * Math.PI) / 180) * 34)}px`,
                        '--ed': `${idx * 75}ms`,
                      } as CSSProperties
                    }
                  />
                ))}
              </div>
            )}

            {/* Weapon Strike FX: Hammer + Diagonal Quench Slash */}
            {activeForging && activeForging.target === 'weapon' && activeForging.phase === 'strike' && (
              <>
                <span className="forgeImpactFlare" aria-hidden="true" />
                <span className="forgeShockwaveRing" aria-hidden="true" />
                <span className="forgeBladeSlash" aria-hidden="true" />
                <div className="forgeSparkBurst" aria-hidden="true">
                  {FORGE_SPARK_ANGLES.map((deg) => (
                    <span key={deg} className="forgeSparkRay" style={{ '--sa': `${deg}deg` } as CSSProperties} />
                  ))}
                </div>
              </>
            )}

            {/* Armor Seal Strike FX: Jade Shield Hex Rings */}
            {activeForging && activeForging.target === 'armor' && activeForging.phase === 'strike' && (
              <>
                <span className="forgeImpactFlare isArmorMotif" aria-hidden="true" />
                <span className="forgeHexShieldWave" aria-hidden="true" />
                <span className="forgeHexShieldWave isOuter" aria-hidden="true" />
              </>
            )}

            {/* Star Ascension Burst FX */}
            {activeAscending && activeAscending.phase === 'ascendBurst' && (
              <>
                <span className="ascendStarNova" aria-hidden="true" />
                <span className="forgeShockwaveRing isAscend" aria-hidden="true" />
                <div className="forgeSparkBurst isAscend" aria-hidden="true">
                  {FORGE_SPARK_ANGLES.map((deg) => (
                    <span key={deg} className="forgeSparkRay isAscend" style={{ '--sa': `${deg}deg` } as CSSProperties} />
                  ))}
                </div>
              </>
            )}

            {/* Post-result Outcome Burst / Fail Smoke Plumes */}
            {activeAnim && activeAnim.mode !== 'fail' && (
              <div
                className={`smForgeBurst is-${activeAnim.mode}${activeAnim.isPeak ? ' isPeak' : ''}`}
                aria-hidden="true"
              >
                <span className="smForgeRing" />
                <span className="smForgeSparks" />
              </div>
            )}
            {activeAnim && activeAnim.mode === 'fail' && (
              <div className="forgeFailPlumeLayer" aria-hidden="true">
                <span className="forgeFailSmoke isLeft" />
                <span className="forgeFailSmoke isRight" />
              </div>
            )}

            <SmithyAnvilSvg target={target} color={isAscendMode ? '#fbbf24' : dispTierMeta.color} />

            {/* Weapon Overlay: Twin-Rebound Forge Hammer */}
            {activeForging && activeForging.target === 'weapon' && (
              <div className={`forgeHammerOverlay isPhase-${activeForging.phase}`} aria-hidden="true">
                <ForgeHammerSvg color={dispTierMeta.color} />
              </div>
            )}

            {/* Armor Overlay: Twin Counter-Sliding Hexagonal Qi Press Wings */}
            {activeForging && activeForging.target === 'armor' && (
              <div className={`forgePressOverlay isPhase-${activeForging.phase}`} aria-hidden="true">
                <div className="forgePressWing isLeft">
                  <ArmorPressWingSvg side="left" />
                </div>
                <div className="forgePressWing isRight">
                  <ArmorPressWingSvg side="right" />
                </div>
              </div>
            )}
          </div>

          <div className="forgeHeroInfo">
            <div className="forgeTierLine">
              <span className="forgeTierTag" style={{ color: tierInk, borderColor: tierInk }}>
                {dispTierMeta.label}
              </span>
              <span className={`forgeStarsSlot${activeAnim?.mode === 'ascend' ? ' smithyStarBurst' : ''}`}>
                <SmithyStars stars={dispStars} />
              </span>
              {activeAscending ? (
                <span className={`forgeVerdictPill isAscendRitual isPhase-${activeAscending.phase}`}>
                  {activeAscending.phase === 'aligning'
                    ? '✨ รวมแสงศิลาดารา'
                    : activeAscending.phase === 'converge'
                    ? '🌟 เชื่อมค่ายกล 5 ดารา'
                    : '🌠 ทะลวงขั้นดารา!'}
                </span>
              ) : activeForging ? (
                <span
                  className={`forgeVerdictPill isForging isPhase-${activeForging.phase}${
                    activeForging.target === 'armor' ? ' isArmorMotif' : ''
                  }`}
                >
                  {activeForging.target === 'armor'
                    ? activeForging.phase === 'heating'
                      ? '💠 รีดปราณหยก'
                      : activeForging.phase === 'omen'
                      ? '🛡️ บีบผนึกอาคม!'
                      : '🔷 ประทับตราเกราะ!'
                    : activeForging.phase === 'heating'
                    ? '🔥 เร่งเพลิงเตา'
                    : activeForging.phase === 'omen'
                    ? '⚡ วัดจังหวะชี้ขาด!'
                    : '🔨 ฟาดค้อนเซียน!'}
                </span>
              ) : activeAnim ? (
                <span
                  className={`forgeVerdictPill is-${activeAnim.mode}${activeAnim.isPeak ? ' isPeak' : ''}`}
                >
                  {activeAnim.label}
                </span>
              ) : (
                <span className="forgeVerdictPill isStandby">
                  {dispIsMax
                    ? '👑 ขั้นสูงสุด'
                    : dispCanAscend
                    ? '🌟 พร้อมเลื่อนขั้น'
                    : target === 'armor'
                    ? '🛡️ พร้อมผนึกเกราะ'
                    : '⚔️ พร้อมหลอมศาสตรา'}
                </span>
              )}
            </div>

            <h3 className="forgeStageHeading">
              {targetLabel}ทั้งสำนัก +{dispLv}
              {dispIsMax ? (
                <span className="forgeDeltaMax"> MAX</span>
              ) : dispCanAscend ? (
                <span className="forgeDeltaAsc"> → {dispNextStars}★ +1</span>
              ) : (
                <span className="forgeDeltaUp"> → +{dispNextLv}</span>
              )}
            </h3>

            <div
              className={`forgeFeedbackMsg${
                isBusy
                  ? ' isForging'
                  : activeFeedback
                  ? activeFeedback.success
                    ? ' isSuccess'
                    : ' isFail'
                  : ''
              }`}
            >
              {activeAscending
                ? activeAscending.phase === 'aligning'
                  ? `ปลุกค่ายกลดารา เตรียมเลื่อน${targetLabel}สู่ ${dispStars + 1}★...`
                  : activeAscending.phase === 'converge'
                  ? 'ศิลาดาราหลอมรวมกับแก่นศาสตรา แสงดาราสว่างไสว!'
                  : `เปรี้ยง!! ปลดขีดจำกัด${targetLabel}ทะลวงขึ้น ${dispStars + 1}★!`
                : activeForging
                ? activeForging.target === 'armor'
                  ? activeForging.phase === 'heating'
                    ? `แผ่ปราณหยกคลุมชุดเกราะ โอกาสสำเร็จ ${activeForging.preRate}%...`
                    : activeForging.phase === 'omen'
                    ? 'เข็มปราณสั่นไหวใกล้ขีดชี้ขาด แท่นผนึกกำลังจะหนีบ!'
                    : 'ครืน!! ประทับตราผนึกเกราะเต็มกำลัง ลุ้นผลลัพธ์!'
                  : activeForging.phase === 'heating'
                  ? `เร่งไฟเตาหลอมเพลิงโลหิต โอกาสสำเร็จ ${activeForging.preRate}%...`
                  : activeForging.phase === 'omen'
                  ? 'เข็มชี้ชะตาวิ่งเข้าใกล้ขอบเส้น! ค้อนเซียนกำลังจะฟาด...'
                  : 'เปรี้ยง!! ค้อนเซียนฟาดสะท้านทั่ง ชี้ชะตาศาสตรา!'
                : activeFeedback
                ? activeFeedback.isAscend
                  ? `🌟 เลื่อนขั้น ${activeFeedback.newStars}★ สำเร็จ! เริ่มตีบวกต่อที่ +1`
                  : activeFeedback.success
                  ? activeFeedback.newLv >= ENHANCE_STEP_MAX
                    ? `👑 บรรลุจุดสูงสุด +${activeFeedback.newLv} แล้ว! พร้อมเลื่อนขั้นดารา`
                    : `🔥 ตีบวกสำเร็จเป็น ${activeFeedback.newStars > 0 ? `${activeFeedback.newStars}★ ` : ''}+${activeFeedback.newLv}`
                  : `💨 ดับไฟล้มเหลว — ระดับคงที่ ${activeFeedback.prevStars > 0 ? `${activeFeedback.prevStars}★ ` : ''}+${activeFeedback.prevLv}`
                : isAscendMode
                ? `บรรลุ +10 แล้ว · ใช้ศิลาดาราเปิดค่ายกลเลื่อนขั้นสู่ ${nextStars}★`
                : 'ล้มเหลวไม่ลดระดับ · แตะปุ่มตีบวกเพื่อลุ้นจังหวะหลอม'}
            </div>

            {/* Fixed-height gauge slot prevents layout bounce across enhance / ascend / max */}
            <div className="forgeMeterSlot" aria-hidden="true">
              {!isAscendMode && !dispIsMax ? (
                <div
                  className={`forgeSuspenseGauge ${target === 'armor' ? 'isArmor' : 'isWeapon'} ${heatGaugeMode}`}
                >
                  <div className="forgeGaugeZone isSuccess" style={{ width: `${clampPct(gaugeRate)}%` }} />
                  <div className="forgeGaugeThreshold" style={{ left: `${clampPct(gaugeRate)}%` }} />
                  <span className={`forgeGaugeNeedle ${heatGaugeMode}`} />
                </div>
              ) : (
                <div className="forgeCrucibleBar">
                  <span className={`forgeCrucibleFill ${heatGaugeMode}`} />
                </div>
              )}
            </div>
          </div>
        </div>

        <div
          className={`forgeStatGrid smStats is2${
            activeAnim && activeAnim.mode !== 'fail' ? ` isStatPop is-${activeAnim.mode}` : ''
          }`}
        >
          {target === 'weapon' ? (
            <>
              <div className="forgeStatCard smStat">
                <span>⚔️ โจมตีทั้งสำนัก</span>
                <b>
                  +{fmtPct(dispW.atkPct)} (+{dispW.atkFlat})
                  {!dispIsMax && <span className="forgeDeltaUp"> → +{fmtPct(nextW.atkPct)}</span>}
                </b>
              </div>
              <div className="forgeStatCard smStat">
                <span>💫 พลังปราณทั้งสำนัก</span>
                <b>
                  +{fmtPct(dispW.qiPct)}
                  {!dispIsMax && <span className="forgeDeltaUp"> → +{fmtPct(nextW.qiPct)}</span>}
                </b>
              </div>
            </>
          ) : (
            <>
              <div className="forgeStatCard smStat">
                <span>❤️ ชีวิต &amp; ป้องกันทั้งสำนัก</span>
                <b>
                  +{fmtPct(dispA.hpPct)}
                  {!dispIsMax && <span className="forgeDeltaUp"> → +{fmtPct(nextA.hpPct)}</span>}
                </b>
              </div>
              <div className="forgeStatCard smStat">
                <span>⚡ ความว่องไวทั้งสำนัก</span>
                <b>
                  +{fmtPct(dispA.spdPct)}
                  {!dispIsMax && <span className="forgeDeltaUp"> → +{fmtPct(nextA.spdPct)}</span>}
                </b>
              </div>
            </>
          )}
        </div>

        {isMax ? (
          <div className="forgeControlPanel isMax">
            <div className="forgePanelHead">
              <span className="forgeDeltaAsc">
                👑 {targetLabel}บรรลุขั้นสูงสุด {ENHANCE_MAX_STARS}★ +{ENHANCE_STEP_MAX} แล้ว
              </span>
              <span className="forgeRateNum isHigh">MAX</span>
            </div>
            <div className="forgeRateTrack" aria-hidden="true">
              <i className="isLuck" style={{ width: '100%' }} />
            </div>
            <div className="forgeTokenRow">
              <span className="forgeMuted">โบนัสหลอมศาสตราทั้งสำนักเต็มระดับสูงสุดแล้ว</span>
            </div>
          </div>
        ) : canAscend ? (
          <div className="forgeControlPanel isAscend">
            <div className="forgePanelHead">
              <span className="forgePanelTitle">🌠 พิธีเลื่อนขั้นดารา {curStars}★ → {nextStars}★</span>
              <span className="forgeRateNum isHigh">100%</span>
            </div>
            <div className="forgeRateTrack" aria-hidden="true">
              <i className="isLuck" style={{ width: '100%' }} />
            </div>
            <div className="forgeCostRow">
              <span className={starStones >= ascendCost.stones ? 'isReady' : 'isShort'}>
                🌟 {starStones.toLocaleString('en')}/{ascendCost.stones}
              </span>
              <span className={coins >= ascendCost.coins ? 'isReady' : 'isShort'}>
                🪙 {coins.toLocaleString('en')}/{ascendCost.coins.toLocaleString('en')}
              </span>
              <span className="forgeMuted">หา 🌟 ที่เลเวลสำนัก</span>
            </div>
          </div>
        ) : (
          <div className="forgeControlPanel">
            <div className="forgePanelHead">
              <span className="forgePanelTitle">
                {target === 'armor' ? '💠 โอกาสผนึกเกราะ' : '🔥 โอกาสหลอม'}{' '}
                <span className="forgeMuted">
                  (ฐาน {rates.baseRate}% · เตา +{rates.smithyBonusPct}%
                  {rates.tokenBonusPct > 0 ? ` · 🧿 +${rates.tokenBonusPct}%` : ''})
                </span>
              </span>
              <b
                className={`forgeRateNum ${
                  rates.totalRate >= 75 ? 'isHigh' : rates.totalRate >= 45 ? 'isMid' : 'isLow'
                }`}
              >
                {rates.totalRate}%
              </b>
            </div>

            <div className="forgeRateTrack" aria-hidden="true">
              <i className="isBase" style={{ width: `${Math.min(100, rates.baseRate)}%` }} />
              {rates.smithyBonusPct > 0 && (
                <i
                  className="isSmithy"
                  style={{ width: `${Math.min(100 - rates.baseRate, rates.smithyBonusPct)}%` }}
                />
              )}
              {rates.tokenBonusPct > 0 && (
                <i
                  className="isLuck"
                  style={{
                    width: `${Math.max(
                      0,
                      Math.min(100 - rates.baseRate - rates.smithyBonusPct, rates.tokenBonusPct)
                    )}%`,
                  }}
                />
              )}
            </div>

            <div className="forgeTokenRow">
              <span className="forgeTokenLabel">
                🧿 ยันต์ (+{ENHANCE_TOKEN_BONUS_PCT}%/ชิ้น) · มี{' '}
                <b>{enh.luckTokens.toLocaleString('en')}</b>
              </span>
              <div className="smBarGroup">
                <button
                  type="button"
                  className="forgeStepBtn"
                  disabled={isBusy || rates.usedTokens <= 0}
                  aria-label="ลดเหรียญเสริมดวง"
                  onClick={() => setRequestedTokens((n) => Math.max(0, n - 1))}
                >
                  −
                </button>
                <span className="forgeStepVal">
                  {rates.usedTokens}/{rates.maxUsefulTokens}
                </span>
                <button
                  type="button"
                  className="forgeStepBtn"
                  disabled={isBusy || rates.usedTokens >= rates.maxUsefulTokens}
                  aria-label="เพิ่มเหรียญเสริมดวง"
                  onClick={() =>
                    setRequestedTokens((n) => Math.min(rates.maxUsefulTokens, n + 1))
                  }
                >
                  +
                </button>
                <button
                  type="button"
                  className="gachaGhostBtn"
                  disabled={
                    isBusy ||
                    rates.maxUsefulTokens <= 0 ||
                    rates.usedTokens >= rates.maxUsefulTokens
                  }
                  onClick={() => setRequestedTokens(rates.maxUsefulTokens)}
                >
                  สูงสุด
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="smFoot isGachaFoot">
        {onOpenSkinGacha && (
          <button
            type="button"
            className="gachaGhostBtn isFooterBtn"
            disabled={isBusy}
            onClick={onOpenSkinGacha}
          >
            🎲 หา 🧿
          </button>
        )}

        {isBusy ? (
          <button
            type="button"
            className={`smBtn gachaPullBtn ${activeAscending ? 'isAscend' : 'isTen'}`}
            onClick={skipActiveRitual}
          >
            {activeAscending
              ? '⏩ กำลังเลื่อนขั้นดารา... (เปิดผล)'
              : activeForging?.target === 'armor'
              ? '⏩ กำลังผนึกเกราะ... (เปิดผล)'
              : '⏩ กำลังหลอม... (เปิดผล)'}
          </button>
        ) : isMax ? (
          <button type="button" className="smBtn gachaPullBtn isTen" disabled>
            👑 สูงสุดแล้ว ({ENHANCE_MAX_STARS}★ +{ENHANCE_STEP_MAX})
          </button>
        ) : canAscend ? (
          <button
            type="button"
            className="smBtn gachaPullBtn isAscend"
            disabled={!canAffordAscend}
            onClick={() => setConfirmAscend(target)}
          >
            {canAffordAscend
              ? `🌠 เลื่อนขั้น ${nextStars}★ · ${ascendCost.stones}🌟 ${ascendCost.coins.toLocaleString('en')}🪙`
              : starStones < ascendCost.stones
              ? `🌟 ศิลาดาราไม่พอ (${starStones}/${ascendCost.stones})`
              : `🪙 เหรียญไม่พอ (${coins.toLocaleString('en')}/${ascendCost.coins.toLocaleString('en')})`}
          </button>
        ) : (
          <button
            type="button"
            className={`smBtn gachaPullBtn ${target === 'armor' ? 'isArmorEnhance' : 'isTen'}`}
            disabled={!canAffordEnhance}
            onClick={triggerForge}
          >
            {canAffordEnhance
              ? target === 'armor'
                ? `🛡️ ผนึก +${nextLv} · ${enhanceCostCoins.toLocaleString('en')}🪙 (${rates.totalRate}%)`
                : `🔨 ตีบวก +${nextLv} · ${enhanceCostCoins.toLocaleString('en')}🪙 (${rates.totalRate}%)`
              : `🪙 เหรียญไม่พอ (${coins.toLocaleString('en')}/${enhanceCostCoins.toLocaleString('en')})`}
          </button>
        )}
      </div>

      {showAscendConfirm && (
        <div
          className="forgeAscendConfirmBackdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`ยืนยันเลื่อนขั้นดารา${targetLabel}`}
          onClick={() => setConfirmAscend(null)}
        >
          <div className="forgeAscendConfirmCard" onClick={(e) => e.stopPropagation()}>
            <div className="forgeAscendConfirmHead">
              <span className="forgeAscendConfirmTitle">
                🌠 ยืนยันเลื่อนขั้นดารา{targetLabel}
              </span>
              <span className="forgeAscendConfirmBadge">
                {curStars > 0 ? `${curStars}★ ` : ''}+{curLv} → {nextStars}★ +1
              </span>
            </div>

            <div className="forgeAscendConfirmStats">
              {target === 'weapon' ? (
                <>
                  <div className="forgeAscendConfirmStatRow">
                    <span>⚔️ โจมตีทั้งสำนัก</span>
                    <b>
                      +{fmtPct(curW.atkPct)} → <em className="isUp">+{fmtPct(nextW.atkPct)}</em>
                    </b>
                  </div>
                  <div className="forgeAscendConfirmStatRow">
                    <span>💫 พลังปราณทั้งสำนัก</span>
                    <b>
                      +{fmtPct(curW.qiPct)} → <em className="isUp">+{fmtPct(nextW.qiPct)}</em>
                    </b>
                  </div>
                </>
              ) : (
                <>
                  <div className="forgeAscendConfirmStatRow">
                    <span>❤️ ชีวิต &amp; ป้องกันทั้งสำนัก</span>
                    <b>
                      +{fmtPct(curA.hpPct)} → <em className="isUp">+{fmtPct(nextA.hpPct)}</em>
                    </b>
                  </div>
                  <div className="forgeAscendConfirmStatRow">
                    <span>⚡ ความว่องไวทั้งสำนัก</span>
                    <b>
                      +{fmtPct(curA.spdPct)} → <em className="isUp">+{fmtPct(nextA.spdPct)}</em>
                    </b>
                  </div>
                </>
              )}
            </div>

            <div className="forgeAscendConfirmCosts">
              <div className="forgeAscendConfirmCostItem">
                <span>🌟 ใช้ศิลาดารา</span>
                <b>
                  −{ascendCost.stones}{' '}
                  <small>(เหลือ {(starStones - ascendCost.stones).toLocaleString('en')})</small>
                </b>
              </div>
              <div className="forgeAscendConfirmCostItem">
                <span>🪙 ใช้เหรียญ</span>
                <b>
                  −{ascendCost.coins.toLocaleString('en')}{' '}
                  <small>(เหลือ {(coins - ascendCost.coins).toLocaleString('en')})</small>
                </b>
              </div>
            </div>

            <p className="forgeAscendConfirmNote">
              สำเร็จ 100% · โบนัสเดิมทั้งหมดยังคงอยู่ และจะเริ่มตีบวกระดับ {nextStars}★ ที่ +1
              (ศิลาดาราใช้ร่วมกันระหว่างอาวุธและชุดเกราะ)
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
                🌠 ยืนยันเลื่อนขั้น {nextStars}★
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
