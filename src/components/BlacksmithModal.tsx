import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  ENHANCE_MAX_STARS,
  ENHANCE_STEP_MAX,
  ENHANCE_TOKEN_BONUS_PCT,
  canAscendEnhanceStar,
  computeEnhanceSuccessRates,
  getArmorEnhanceBonus,
  getAscendStarCost,
  getEnhanceBaseRate,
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

interface BlacksmithModalProps extends BlacksmithWorkspaceProps {
  onClose: () => void;
}

function fmtPct(ratio: number): string {
  return `${Math.round(ratio * 100)}%`;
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

type ForgePhase = 'idle' | 'heat' | 'strike' | 'suspense' | 'success' | 'ascend' | 'fail';

function SmithyAnvilSvg({
  target,
  level,
  stars,
  color,
  phase,
  strikeTick,
  isAscendRun,
}: {
  target: EnhanceTarget;
  level: number;
  stars: number;
  color: string;
  phase: ForgePhase;
  strikeTick: number;
  isAscendRun: boolean;
}) {
  const tierPower = Math.min(5, stars + (level >= 8 ? 1 : 0));
  const isSpinningFast = phase === 'heat' || phase === 'strike' || phase === 'suspense';
  const isHammering = phase === 'strike' && strikeTick > 0;
  const showBurst =
    (phase === 'strike' && strikeTick > 0) || phase === 'success' || phase === 'ascend';

  return (
    <svg
      className={`smithyAnvilSvg is-${phase} tier-${tierPower}${isAscendRun ? ' is-ascend-run' : ''}`}
      viewBox="-10 -12 200 174"
      width="174"
      height="152"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="smithyForgeGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={color} stopOpacity="0.5" />
          <stop offset="56%" stopColor={color} stopOpacity="0.16" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="smithySteel" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#756d64" />
          <stop offset="48%" stopColor="#403a34" />
          <stop offset="100%" stopColor="#1f1a16" />
        </linearGradient>
        <linearGradient id="smithyBlade" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="50%" stopColor="#dce7f5" />
          <stop offset="100%" stopColor="#9ab0cc" />
        </linearGradient>
        <linearGradient id="smithyArmorPlate" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#4d4642" />
          <stop offset="55%" stopColor="#2b2624" />
          <stop offset="100%" stopColor="#191514" />
        </linearGradient>
        <linearGradient id="smithyHammerHead" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff4cf" />
          <stop offset="45%" stopColor="#e8b856" />
          <stop offset="100%" stopColor="#7a4c16" />
        </linearGradient>
      </defs>

      {/* Halo & Dual Rotating Celestial Rune Rings */}
      <circle cx="90" cy="60" r="64" fill="url(#smithyForgeGlow)" className="smithyHaloGlow" />
      <g className={`smithyRuneOuter${isSpinningFast ? ' isActive' : ''}`}>
        <circle
          cx="90"
          cy="60"
          r="54"
          fill="none"
          stroke={color}
          strokeOpacity={stars >= 2 || isSpinningFast ? 0.36 : 0.16}
          strokeWidth="1.2"
          strokeDasharray="6 5"
        />
        {(stars >= 2 || isSpinningFast) && (
          <>
            <circle cx="90" cy="6" r="2.1" fill={color} opacity="0.85" />
            <circle cx="144" cy="60" r="2.1" fill={color} opacity="0.85" />
            <circle cx="90" cy="114" r="2.1" fill={color} opacity="0.85" />
            <circle cx="36" cy="60" r="2.1" fill={color} opacity="0.85" />
          </>
        )}
      </g>
      <g className={`smithyRuneInner${isSpinningFast ? ' isActive' : ''}`}>
        <circle
          cx="90"
          cy="60"
          r="43"
          fill="none"
          stroke={color}
          strokeOpacity={isSpinningFast ? 0.52 : 0.24}
          strokeWidth="1.25"
          strokeDasharray="3 4"
        />
        {stars >= 3 && (
          <polygon
            points="90,22 123,41 123,79 90,98 57,79 57,41"
            fill="none"
            stroke={color}
            strokeOpacity="0.28"
            strokeWidth="1"
          />
        )}
      </g>

      {/* Tall Emblem floating above the anvil */}
      <g className="smithyFloatingGear">
        {target === 'weapon' ? (
          <g transform="translate(90 58) rotate(-20)">
            {/* Blade glow */}
            <polygon
              points="0,-52 9,-34 7,16 -7,16 -9,-34"
              fill={color}
              fillOpacity="0.18"
            />
            {/* Sword blade */}
            <polygon
              points="0,-49 6.5,-32 5,15 -5,15 -6.5,-32"
              fill="url(#smithyBlade)"
              stroke={color}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Central fuller groove */}
            <line x1="0" y1="-38" x2="0" y2="12" stroke={color} strokeWidth="1.3" strokeOpacity="0.65" />
            {/* Winged crossguard */}
            <path
              d="M-19,12 L-7,15 L7,15 L19,12 L15,20 L-15,20 Z"
              fill={color}
              stroke="#fff4cf"
              strokeWidth="1"
              strokeLinejoin="round"
            />
            <circle cx="0" cy="17" r="2.8" fill="#fff8de" />
            {/* Grip */}
            <rect x="-3" y="20" width="6" height="15" rx="1.6" fill="#6f431d" stroke="#d8b068" strokeWidth="0.9" />
            <line x1="-3" y1="25" x2="3" y2="25" stroke="#d8b068" strokeWidth="0.9" />
            <line x1="-3" y1="30" x2="3" y2="30" stroke="#d8b068" strokeWidth="0.9" />
            {/* Pommel */}
            <polygon points="0,35 5.5,40 0,46 -5.5,40" fill={color} stroke="#fff4cf" strokeWidth="1" />
          </g>
        ) : (
          <g transform="translate(90 58)">
            {/* Shoulder Pauldrons */}
            <path
              d="M-36,-24 C-32,-37 -18,-40 -10,-32 L-13,-14 L-32,-11 Z"
              fill="url(#smithyArmorPlate)"
              stroke={color}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M36,-24 C32,-37 18,-40 10,-32 L13,-14 L32,-11 Z"
              fill="url(#smithyArmorPlate)"
              stroke={color}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {/* Tall Breastplate / Aegis Shield Core */}
            <path
              d="M0,-43 L25,-31 L22,4 C20,21 10,33 0,39 C-10,33 -20,21 -22,4 L-25,-31 Z"
              fill="url(#smithyArmorPlate)"
              stroke={color}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            {/* Inner Plate Bevel */}
            <path
              d="M0,-34 L17,-25 L15,3 C13,16 6,25 0,30 C-6,25 -13,16 -15,3 L-17,-25 Z"
              fill={color}
              fillOpacity="0.18"
              stroke={color}
              strokeOpacity="0.58"
              strokeWidth="1.1"
            />
            {/* Chest Collar & Belt Ribbons */}
            <path d="M-12,-28 Q0,-20 12,-28" fill="none" stroke="#fff2c8" strokeWidth="1.4" strokeOpacity="0.8" />
            <path d="M-13,8 L0,14 L13,8" fill="none" stroke={color} strokeWidth="1.4" strokeOpacity="0.8" />
            {/* Spirit Gem Core */}
            <polygon points="0,-16 8,-6 0,4 -8,-6" fill={color} stroke="#fff7db" strokeWidth="1.3" />
            <circle cx="0" cy="-6" r="2.6" fill="#ffffff" fillOpacity="0.88" />
          </g>
        )}
      </g>

      {/* Anvil Base */}
      <g transform="translate(0 4)" className="smithyAnvilBase">
        <ellipse cx="90" cy="144" rx="52" ry="5.5" fill={color} fillOpacity="0.2" />
        <path
          d="M40,114 L140,114 L132,124 L114,124 L119,138 L61,138 L66,124 L48,124 Z"
          fill="url(#smithySteel)"
          stroke="rgba(244, 212, 146, 0.36)"
          strokeWidth="1.4"
        />
        <path d="M28,114 L48,114 L48,122 L32,119 Z" fill="#4f4740" />
        <path d="M132,114 L154,114 L140,122 L132,122 Z" fill="#4f4740" />
        <rect x="52" y="138" width="76" height="7" rx="2.5" fill="#17120e" stroke="rgba(218, 178, 98, 0.2)" strokeWidth="0.9" />
      </g>

      {/* Animated Celestial Forge Hammer (strikes on each blow) */}
      {isHammering && (
        <g key={`ham-${strikeTick}`} className="smithyHammerSwing">
          <rect
            x="104"
            y="42"
            width="44"
            height="5.5"
            rx="2.6"
            transform="rotate(-28 104 44)"
            fill="#6c3d18"
            stroke="#e0b25c"
            strokeWidth="0.9"
          />
          <rect
            x="86"
            y="34"
            width="24"
            height="16"
            rx="3.2"
            transform="rotate(-28 98 42)"
            fill="url(#smithyHammerHead)"
            stroke="#fff7da"
            strokeWidth="1.1"
          />
        </g>
      )}

      {/* Impact Shockwave Ring & Radial Sparks */}
      {showBurst && (
        <g key={`burst-${phase}-${strikeTick}`}>
          <circle
            cx="90"
            cy="72"
            r="14"
            fill="none"
            stroke={phase === 'ascend' ? '#ffe88a' : color}
            strokeWidth={phase === 'success' || phase === 'ascend' ? '3' : '2'}
            className={`smithyImpactRing${phase === 'success' || phase === 'ascend' ? ' isVerdict' : ''}`}
          />
          <g className="smithyBurstSparks" fill={phase === 'ascend' ? '#fff4b0' : color}>
            <line x1="90" y1="62" x2="90" y2="38" stroke={color} strokeWidth="2" strokeLinecap="round" />
            <line x1="100" y1="68" x2="128" y2="52" stroke="#ffe794" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="80" y1="68" x2="52" y2="52" stroke="#ffe794" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="104" y1="78" x2="132" y2="86" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
            <line x1="76" y1="78" x2="48" y2="86" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="58" cy="40" r="2.2" />
            <circle cx="122" cy="40" r="2.2" />
            <circle cx="136" cy="70" r="2" />
            <circle cx="44" cy="70" r="2" />
          </g>
        </g>
      )}

      {/* Ambient Tier Sparks */}
      {(stars >= 1 || level >= 6 || phase === 'success' || phase === 'ascend') && (
        <g fill={color} className="smithySparks">
          <circle cx="38" cy="36" r="2.2" opacity="0.85" />
          <circle cx="142" cy="30" r="2.5" opacity="0.9" />
          <circle cx="136" cy="76" r="1.8" opacity="0.72" />
          <circle cx="44" cy="82" r="1.6" opacity="0.68" />
        </g>
      )}
    </svg>
  );
}

const STEP_RATE_GROUPS: { min: number; max: number; range: string }[] = [
  { min: 1, max: 2, range: '+1–2' },
  { min: 3, max: 4, range: '+3–4' },
  { min: 5, max: 6, range: '+5–6' },
  { min: 7, max: 8, range: '+7–8' },
  { min: 9, max: 9, range: '+9' },
  { min: 10, max: 10, range: '+10' },
];

export function BlacksmithWorkspace({
  engine,
  initialTarget = 'weapon',
  onOpenSkinGacha,
  onRefresh,
}: BlacksmithWorkspaceProps) {
  const [target, setTarget] = useState<EnhanceTarget>(initialTarget);
  const [requestedTokens, setRequestedTokens] = useState(0);
  const [forgePhase, setForgePhase] = useState<ForgePhase>('idle');
  const [forgeStatusText, setForgeStatusText] = useState<string>('');
  const [strikeTick, setStrikeTick] = useState(0);
  const [pendingAscendRun, setPendingAscendRun] = useState(false);
  const [pendingHighStakes, setPendingHighStakes] = useState(false);
  const [lastResult, setLastResult] = useState<EnhanceAttemptResult | null>(null);
  const [holdSnapshot, setHoldSnapshot] = useState<{
    enh: ReturnType<SkySectEngine['getEnhanceState']>;
    coins: number;
    sectCp: number;
  } | null>(null);

  const timersRef = useRef<number[]>([]);
  const pendingVerdictRef = useRef<(() => void) | null>(null);

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    setTarget(initialTarget);
  }, [initialTarget]);

  useEffect(() => {
    return () => {
      clearTimers();
      pendingVerdictRef.current = null;
    };
  }, []);

  const isForging = forgePhase === 'heat' || forgePhase === 'strike' || forgePhase === 'suspense';

  const liveEnh = engine.getEnhanceState();
  const enh = holdSnapshot ? holdSnapshot.enh : liveEnh;
  const coins = holdSnapshot ? holdSnapshot.coins : Math.floor(engine.gems);
  const sectCp = holdSnapshot ? holdSnapshot.sectCp : Math.round(engine.sect.sectCP());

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
    if (isForging) return;
    setRequestedTokens((prev) => {
      const clamped = Math.min(prev, rates.maxUsefulTokens);
      return clamped === prev ? prev : clamped;
    });
  }, [rates.maxUsefulTokens, isForging]);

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

  const runForgingSequence = (
    res: EnhanceAttemptResult,
    snap: { enh: ReturnType<SkySectEngine['getEnhanceState']>; coins: number; sectCp: number }
  ) => {
    clearTimers();
    setHoldSnapshot(snap);
    const isAsc = !!res.isAscend;
    const stepTargetLv = res.prevLv + 1;
    const isHighStakes = isAsc || res.prevStars >= 3 || stepTargetLv >= 8;
    const isMidStakes = !isHighStakes && (res.prevStars >= 2 || stepTargetLv >= 5);
    setPendingAscendRun(isAsc);
    setPendingHighStakes(isHighStakes);

    const finishVerdict = () => {
      clearTimers();
      pendingVerdictRef.current = null;
      setHoldSnapshot(null);
      setLastResult(res);
      setForgeStatusText('');
      setPendingAscendRun(false);
      setPendingHighStakes(false);

      const finalPhase: ForgePhase = isAsc ? 'ascend' : res.success ? 'success' : 'fail';
      setForgePhase(finalPhase);

      const tLbl = res.target === 'weapon' ? 'อาวุธ' : 'ชุดเกราะ';
      if (isAsc) {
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

      const settleId = window.setTimeout(() => {
        setForgePhase('idle');
      }, isAsc ? 1050 : 780);
      timersRef.current.push(settleId);
    };

    pendingVerdictRef.current = finishVerdict;

    const schedule = (ms: number, fn: () => void) => {
      const id = window.setTimeout(fn, ms);
      timersRef.current.push(id);
    };

    // Stage 1: Ignite the celestial furnace
    setForgePhase('heat');
    setStrikeTick(0);
    setForgeStatusText(isAsc ? `🌟 จุดประกายศิลาดารา ${res.prevStars + 1}★...` : '🔥 จุดเตาหลอมวิญญาณ...');
    engine.audio.sfx('charge_tick', { vol: 0.75, pitch: 0.92 });

    if (!isMidStakes && !isHighStakes) {
      // Low tier (+1..+4 at 0★-1★): ~1.35s crisp sequence
      schedule(280, () => {
        setForgePhase('strike');
        setStrikeTick(1);
        setForgeStatusText('⚒️ ตีขึ้นรูปปราณ (1/2)...');
        engine.audio.sfx('mine', { vol: 0.85, pitch: 0.96 });
      });
      schedule(640, () => {
        setForgePhase('strike');
        setStrikeTick(2);
        setForgeStatusText('⚒️ ตีผนึกอักขระ (2/2)...');
        engine.audio.sfx('forge', { vol: 0.75, pitch: 1.05 });
      });
      schedule(950, () => {
        setForgePhase('suspense');
        setForgeStatusText('✨ รวมพลังปราณ...');
        engine.audio.sfx('charge_tick', { vol: 0.8, pitch: 1.2 });
      });
      schedule(1350, finishVerdict);
    } else if (isMidStakes) {
      // Mid tier (+5..+7 or 2★): ~2.1s rhythmic forge + tension hold
      schedule(320, () => {
        setForgePhase('strike');
        setStrikeTick(1);
        setForgeStatusText('⚒️ ตีหลอมแก่นวิญญาณ (1/3)...');
        engine.audio.sfx('build_tick', { vol: 0.95, pitch: 0.95 });
      });
      schedule(680, () => {
        setForgePhase('strike');
        setStrikeTick(2);
        setForgeStatusText('⚒️ ขับเคลื่อนวงแหวนอักขระ (2/3)...');
        engine.audio.sfx('mine', { vol: 0.9, pitch: 1.1 });
      });
      schedule(1060, () => {
        setForgePhase('strike');
        setStrikeTick(3);
        setForgeStatusText('🔥 อัดแน่นพลังขั้นสูง (3/3)...');
        engine.audio.sfx('forge', { vol: 0.85, pitch: 1.16 });
      });
      schedule(1380, () => {
        setForgePhase('suspense');
        setForgeStatusText('⚡ ชั่งใจชะตาศาสตรา...');
        engine.audio.sfx('charge_tick', { vol: 0.88, pitch: 1.25 });
      });
      schedule(1740, () => {
        engine.audio.sfx('charge_tick', { vol: 0.95, pitch: 1.42 });
      });
      schedule(2100, finishVerdict);
    } else {
      // High stakes (+8..+10, 3★-5★, or Star Ascension): ~2.75s - 3.15s heart-pounding ritual
      const suspenseMs = isAsc ? 1250 + res.prevStars * 100 : 1120;
      schedule(340, () => {
        setForgePhase('strike');
        setStrikeTick(1);
        setForgeStatusText(isAsc ? '🌌 ผสานศิลาดารา (1/3)...' : '⚒️ ทุบหลอมปราณบรรพกาล (1/3)...');
        engine.audio.sfx('heavy', { vol: 0.55, pitch: 1.05 });
      });
      schedule(740, () => {
        setForgePhase('strike');
        setStrikeTick(2);
        setForgeStatusText(isAsc ? '⚡ ปลุกกลุ่มดาวประจำสำนัก (2/3)...' : '🔥 เร่งพลังเตาสวรรค์ (2/3)...');
        engine.audio.sfx('mine', { vol: 0.95, pitch: 1.18 });
      });
      schedule(1140, () => {
        setForgePhase('strike');
        setStrikeTick(3);
        setForgeStatusText(isAsc ? '🌟 ลงทัณฑ์อักขระดารา (3/3)...' : '💥 ตีผนึกขั้นสูงสุด (3/3)...');
        engine.audio.sfx('skill_cast', { vol: 0.72, pitch: 1.08 });
      });
      schedule(1520, () => {
        setForgePhase('suspense');
        setForgeStatusText(
          isAsc
            ? `🌠 ดารากำลังจุติเป็น ${res.prevStars + 1}★...`
            : `⚡ ลุ้นชี้ชะตา ${res.prevStars > 0 ? `${res.prevStars}★ ` : ''}+${stepTargetLv}!`
        );
        engine.audio.sfx('charge_tick', { vol: 0.9, pitch: 1.25 });
      });
      schedule(1880, () => {
        engine.audio.sfx('charge_tick', { vol: 0.95, pitch: 1.45 });
      });
      schedule(2240, () => {
        engine.audio.sfx('charge_tick', { vol: 1.0, pitch: 1.66 });
      });
      schedule(1520 + suspenseMs, finishVerdict);
    }
  };

  const skipForge = () => {
    if (isForging && pendingVerdictRef.current) {
      pendingVerdictRef.current();
    }
  };

  const triggerForge = () => {
    if (isForging || isMax || canAscend) return;
    const snap = {
      enh: { ...engine.getEnhanceState() },
      coins: Math.floor(engine.gems),
      sectCp: Math.round(engine.sect.sectCP()),
    };
    const res = engine.enhanceSectGear(target, rates.usedTokens, { silentFeedback: true });
    if (!res.ok) {
      onRefresh();
      return;
    }
    runForgingSequence(res, snap);
  };

  const triggerAscend = () => {
    if (isForging || !canAscend) return;
    const snap = {
      enh: { ...engine.getEnhanceState() },
      coins: Math.floor(engine.gems),
      sectCp: Math.round(engine.sect.sectCP()),
    };
    const res = engine.ascendSectGear(target, { silentFeedback: true });
    if (!res.ok) {
      onRefresh();
      return;
    }
    runForgingSequence(res, snap);
  };

  const activeFeedback = !isForging && lastResult && lastResult.target === target ? lastResult : null;

  return (
    <div
      className="smithyWorkspace"
      style={
        {
          '--smithy-col': tierMeta.color,
          '--smithy-glow': tierMeta.glow,
        } as CSSProperties
      }
    >
      <div className="cardBody gachaSanctuaryBody">
        {/* Top Toolbar matching all Roster tabs */}
        <div className="gachaTopToolbar">
          <div className="gachaToolbarLeft">
            <div className="gachaModeTabs" role="tablist" aria-label="เลือกประเภทการตีบวก">
              <button
                type="button"
                role="tab"
                aria-selected={target === 'weapon'}
                disabled={isForging}
                className={target === 'weapon' ? 'on' : ''}
                onClick={() => setTarget('weapon')}
              >
                ⚔️ อาวุธ ({enh.weaponStars > 0 ? `${enh.weaponStars}★ ` : ''}+{enh.weaponLv})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={target === 'armor'}
                disabled={isForging}
                className={target === 'armor' ? 'on' : ''}
                onClick={() => setTarget('armor')}
              >
                🛡️ ชุดเกราะ ({enh.armorStars > 0 ? `${enh.armorStars}★ ` : ''}+{enh.armorLv})
              </button>
            </div>
          </div>

          <div className="gachaLedgerRow" aria-label="สถานะโรงหลอม">
            <span>
              โรงหลอม Lv.{smithyLv} (+{smithyBonusPct}%)
            </span>
            <span aria-hidden="true">·</span>
            <span className="isGold">💥 พลังรบ {sectCp.toLocaleString('en')}</span>
          </div>
        </div>

        {/* Main 2-Column Sanctuary Grid */}
        <div className="gachaBannerGrid">
          {/* Left Focal Anchor: Celestial Forge Stage */}
          <div
            className={`gachaStagePane isSmithyStagePane is-${forgePhase}${
              pendingHighStakes ? ' isHighStakes' : ''
            }${pendingAscendRun ? ' isAscendRun' : ''}`}
            style={
              {
                '--gacha-ln-col': pendingAscendRun ? '#ffe878' : tierMeta.color,
                '--gacha-rc': pendingAscendRun ? '#ffe878' : tierMeta.color,
              } as CSSProperties
            }
            onClick={isForging ? skipForge : undefined}
            title={isForging ? 'แตะเพื่อข้ามแอนิเมชั่น' : undefined}
          >
            <div className="smithyPillarBeam" aria-hidden="true" />
            {isForging && (
              <div className="smithyHeatMotes" aria-hidden="true">
                <span />
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>
            )}
            {(forgePhase === 'success' || forgePhase === 'ascend' || forgePhase === 'fail') && (
              <div className="smithyVerdictFlash" aria-hidden="true" />
            )}

            <div className="smithyHeroStageWrap">
              <SmithyAnvilSvg
                target={target}
                level={curLv}
                stars={curStars}
                color={pendingAscendRun ? '#ffe878' : tierMeta.color}
                phase={forgePhase}
                strikeTick={strikeTick}
                isAscendRun={pendingAscendRun}
              />
            </div>

            <div className="gachaStageScrim isSmithyScrim">
              <div className="gachaStageKicker">
                <span style={{ color: tierMeta.color }}>{tierMeta.label}</span>
                <span aria-hidden="true">·</span>
                <SmithyStars stars={curStars} />
                <span>
                  {curStars}/{ENHANCE_MAX_STARS} ดาว
                </span>
              </div>

              <div className="gachaStageTitleRow">
                <h3>
                  <span>
                    {targetLabel}ทั้งสำนัก +{curLv}
                  </span>
                  {isMax ? (
                    <span className="smithyLvMaxTag"> MAX</span>
                  ) : canAscend ? (
                    <span className="smithyLvAscendNext"> → {nextStars}★ +1</span>
                  ) : (
                    <span className="smithyLvNext"> → +{nextLv}</span>
                  )}
                </h3>
              </div>

              <div
                className={`gachaStageStats smithyFeedbackLine${
                  isForging
                    ? ' isForging'
                    : activeFeedback
                    ? activeFeedback.success
                      ? ' isSuccess'
                      : ' isFail'
                    : ' isNeutral'
                }`}
              >
                {isForging
                  ? `${forgeStatusText} · แตะเพื่อข้าม`
                  : activeFeedback
                  ? activeFeedback.isAscend
                    ? `🌟 เลื่อนขั้น ${activeFeedback.newStars}★ สำเร็จ! เริ่มตีบวกใหม่ที่ +1`
                    : activeFeedback.success
                    ? `✨ ตีบวกสำเร็จ! เลื่อนเป็น ${
                        activeFeedback.newStars > 0 ? `${activeFeedback.newStars}★ ` : ''
                      }+${activeFeedback.newLv}`
                    : `💨 ล้มเหลว — คงที่ ${
                        activeFeedback.prevStars > 0 ? `${activeFeedback.prevStars}★ ` : ''
                      }+${activeFeedback.prevLv} (ไม่ลดระดับ)`
                  : 'ล้มเหลวระดับไม่ลดลง · ครบ +10 อัพเกรดดาวได้ถึง 5★'}
              </div>
            </div>
          </div>

          {/* Right Control Rail: Enhance/Ascend Controls + Bonus Strip + Base Rate Grid */}
          <div className="gachaControlPane">
            <div className="gachaPickSection isFlexScroll">
              {isMax ? (
                <div className="smithyMaxPanel">
                  ✨ {targetLabel}ทั้งสำนักบรรลุขีดสุด {ENHANCE_MAX_STARS}★ +{ENHANCE_STEP_MAX} แล้ว
                  <small>ศิษย์ทุกคนได้รับโบนัสสูงสุดเต็มอัตรา</small>
                </div>
              ) : canAscend ? (
                <div className="smithyAscendPanel">
                  <div className="smithyAscendHead">
                    <span>⭐ อัพเกรดเป็น {nextStars} ดาว</span>
                    <strong className="smithyAscendGuarantee">สำเร็จ 100%</strong>
                  </div>
                  <p className="smithyAscendDesc">
                    ครบ +{ENHANCE_STEP_MAX} แล้ว! ใช้ศิลาดาราเพื่อเลื่อนขั้นเป็น{' '}
                    <b>{nextStars}★</b> แล้วเริ่มตีบวก <b>+1</b> ใหม่พร้อมพลังรบที่สูงกว่าเดิม
                  </p>
                  <div className="smithyAscendCosts">
                    <span className={starStones >= ascendCost.stones ? 'isOk' : 'isLack'}>
                      🌟 ศิลาดารา {starStones.toLocaleString('en')}/{ascendCost.stones}
                    </span>
                    <span className={coins >= ascendCost.coins ? 'isOk' : 'isLack'}>
                      🪙 เหรียญ {coins.toLocaleString('en')}/{ascendCost.coins.toLocaleString('en')}
                    </span>
                  </div>
                  <div className="smithyAscendHint">
                    💡 หา 🌟 ศิลาดารา ได้จากการเลื่อนเลเวลสำนัก (🏯 สำนัก → เลเวล)
                  </div>
                </div>
              ) : (
                <div className="smithyRateBox">
                  <div className="smithyRateTop">
                    <span>
                      โอกาสสำเร็จ ({curStars > 0 ? `${curStars}★ ` : ''}+{curLv} → +{nextLv})
                    </span>
                    <strong
                      className={
                        rates.totalRate >= 75
                          ? 'isHigh'
                          : rates.totalRate >= 45
                          ? 'isMid'
                          : 'isLow'
                      }
                    >
                      {rates.totalRate}%
                    </strong>
                  </div>

                  <div className="smithyRateTrack" aria-hidden="true">
                    <div
                      className="smithyRateSeg isBase"
                      style={{ width: `${Math.min(100, rates.baseRate)}%` }}
                    />
                    {rates.smithyBonusPct > 0 && (
                      <div
                        className="smithyRateSeg isSmithy"
                        style={{
                          width: `${Math.min(100 - rates.baseRate, rates.smithyBonusPct)}%`,
                        }}
                      />
                    )}
                    {rates.tokenBonusPct > 0 && (
                      <div
                        className="smithyRateSeg isToken"
                        style={{
                          width: `${Math.max(
                            0,
                            Math.min(
                              100 - rates.baseRate - rates.smithyBonusPct,
                              rates.tokenBonusPct
                            )
                          )}%`,
                        }}
                      />
                    )}
                  </div>

                  <div className="smithyRateMeta">
                    <span>ฐาน {rates.baseRate}%</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      โรงหลอม Lv.{smithyLv} (+{rates.smithyBonusPct}%)
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>🧿 เสริม +{rates.tokenBonusPct}%</span>
                  </div>

                  <div className="smithyTokenRow">
                    <div className="smithyTokenLabel">
                      <b>🧿 เหรียญเสริมดวง (+{ENHANCE_TOKEN_BONUS_PCT}%/เหรียญ)</b>
                      <small>มี {enh.luckTokens.toLocaleString('en')} เหรียญ</small>
                    </div>

                    <div className="smithyTokenStepper">
                      <button
                        type="button"
                        className="btn sec sm"
                        disabled={isForging || rates.usedTokens <= 0}
                        aria-label="ลดเหรียญเสริมดวง"
                        onClick={() => setRequestedTokens((n) => Math.max(0, n - 1))}
                      >
                        −
                      </button>
                      <span className="smithyTokenVal">
                        {rates.usedTokens}/{rates.maxUsefulTokens}
                      </span>
                      <button
                        type="button"
                        className="btn sec sm"
                        disabled={isForging || rates.usedTokens >= rates.maxUsefulTokens}
                        aria-label="เพิ่มเหรียญเสริมดวง"
                        onClick={() =>
                          setRequestedTokens((n) => Math.min(rates.maxUsefulTokens, n + 1))
                        }
                      >
                        +
                      </button>
                      <button
                        type="button"
                        className="btn sec sm"
                        disabled={
                          isForging ||
                          rates.maxUsefulTokens <= 0 ||
                          rates.usedTokens >= rates.maxUsefulTokens
                        }
                        onClick={() => setRequestedTokens(rates.maxUsefulTokens)}
                      >
                        สูงสุด
                      </button>
                      <button
                        type="button"
                        className="btn sec sm"
                        disabled={isForging || rates.usedTokens <= 0}
                        onClick={() => setRequestedTokens(0)}
                      >
                        0
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Middle Bonus Strip matching Gacha Pity Section Divider */}
            <div className="gachaPitySection">
              <div className="gachaSectionHead">
                <span>โบนัส{targetLabel}ทั้งสำนัก</span>
                <small>ปัจจุบัน → ถัดไป</small>
              </div>
              {target === 'weapon' ? (
                <div className="smithyStatRows">
                  <div className="smithyStatRow">
                    <span>⚔️ โจมตี + คงที่</span>
                    <b>
                      +{fmtPct(curW.atkPct)} (+{curW.atkFlat})
                      {!isMax && (
                        <em className="smithyStatNext">
                          {' '}→ +{fmtPct(nextW.atkPct)} (+{nextW.atkFlat})
                        </em>
                      )}
                    </b>
                  </div>
                  <div className="smithyStatRow">
                    <span>💫 พลังปราณ</span>
                    <b>
                      +{fmtPct(curW.qiPct)}
                      {!isMax && <em className="smithyStatNext"> → +{fmtPct(nextW.qiPct)}</em>}
                    </b>
                  </div>
                </div>
              ) : (
                <div className="smithyStatRows">
                  <div className="smithyStatRow">
                    <span>❤️ ชีวิต &amp; 🛡️ ป้องกัน</span>
                    <b>
                      +{fmtPct(curA.hpPct)} (+{curA.hpFlat}/+{curA.defFlat})
                      {!isMax && <em className="smithyStatNext"> → +{fmtPct(nextA.hpPct)}</em>}
                    </b>
                  </div>
                  <div className="smithyStatRow">
                    <span>⚡ ความว่องไว</span>
                    <b>
                      +{fmtPct(curA.spdPct)}
                      {!isMax && <em className="smithyStatNext"> → +{fmtPct(nextA.spdPct)}</em>}
                    </b>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Rate Summary matching Gacha Rate Summary */}
            <div className="gachaRateSummary">
              <div className="gachaSectionHead">
                <span>เรตพื้นฐาน {curStars}★ (+1 ถึง +{ENHANCE_STEP_MAX})</span>
                <small>อัปดาวทุก +{ENHANCE_STEP_MAX}</small>
              </div>
              <div className="smithyRateGrid">
                {STEP_RATE_GROUPS.map((row) => {
                  const rMin = getEnhanceBaseRate(row.min - 1, curStars);
                  const rMax = getEnhanceBaseRate(row.max - 1, curStars);
                  const rateTxt = rMin === rMax ? `${rMin}%` : `${rMax}–${rMin}%`;
                  const isCurRange = !isMax && !canAscend && nextLv >= row.min && nextLv <= row.max;
                  return (
                    <div
                      key={row.range}
                      className={`smithyRateGridRow${isCurRange ? ' isCurrent' : ''}`}
                    >
                      <span>{row.range}</span>
                      <b>{rateTxt}</b>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Permanently Pinned 2-Column Action Dock matching all Roster tabs */}
      <div className="cardFoot gachaPinnedFoot">
        {onOpenSkinGacha ? (
          <button
            type="button"
            className="gachaPullBtn isSingle"
            disabled={isForging}
            onClick={onOpenSkinGacha}
          >
            <span className="gachaPullTitle">🎲 หา 🧿 เพิ่ม</span>
            <span className="gachaPullCost">ไปแท่นอัญเชิญสกิน</span>
          </button>
        ) : (
          <button
            type="button"
            className="gachaPullBtn isSingle"
            disabled={isForging}
            onClick={() => setTarget((prev) => (prev === 'weapon' ? 'armor' : 'weapon'))}
          >
            <span className="gachaPullTitle">
              {target === 'weapon' ? '🛡️ สลับไปชุดเกราะ' : '⚔️ สลับไปอาวุธ'}
            </span>
            <span className="gachaPullCost">เลือกตีบวกอีกประเภท</span>
          </button>
        )}

        {isMax ? (
          <button type="button" className="gachaPullBtn isMulti" disabled>
            <span className="gachaPullTitle">
              ✨ ตีบวก{targetLabel}ถึงขีดสุดแล้ว
            </span>
            <span className="gachaPullCost">
              {ENHANCE_MAX_STARS}★ +{ENHANCE_STEP_MAX} สูงสุด
            </span>
          </button>
        ) : canAscend ? (
          <button
            type="button"
            className={`gachaPullBtn isMulti${canAffordAscend ? '' : ' isLow'}`}
            disabled={isForging || !canAffordAscend}
            onClick={triggerAscend}
          >
            <span className="gachaPullTitle">
              {isForging
                ? `🌟 กำลังปลุกศิลาดารา ${nextStars}★...`
                : `⭐ อัพเกรดเป็น ${nextStars} ดาว`}
            </span>
            <span className="gachaPullCost">
              {canAffordAscend
                ? `🌟 ${ascendCost.stones} + 🪙 ${ascendCost.coins.toLocaleString('en')} · เริ่ม +1 ใหม่`
                : starStones < ascendCost.stones
                ? `🌟 ศิลาดาราไม่พอ (${starStones}/${ascendCost.stones})`
                : `🪙 เหรียญไม่พอ (${coins.toLocaleString('en')}/${ascendCost.coins.toLocaleString('en')})`}
            </span>
          </button>
        ) : (
          <button
            type="button"
            className={`gachaPullBtn isMulti${canAffordEnhance ? '' : ' isLow'}`}
            disabled={isForging || !canAffordEnhance}
            onClick={triggerForge}
          >
            <span className="gachaPullTitle">
              {isForging
                ? `⚒️ กำลังตีหลอม${targetLabel} +${nextLv}...`
                : `🔨 ตีบวก${targetLabel}เป็น +${nextLv}`}
            </span>
            <span className="gachaPullCost">
              {canAffordEnhance
                ? `🪙 ${enhanceCostCoins.toLocaleString('en')} · โอกาส ${rates.totalRate}%`
                : `🪙 เหรียญไม่พอ (${coins.toLocaleString('en')}/${enhanceCostCoins.toLocaleString('en')})`}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}

export function BlacksmithModal({
  onClose,
  ...workspaceProps
}: BlacksmithModalProps) {
  const enh = workspaceProps.engine.getEnhanceState();
  const coins = Math.floor(workspaceProps.engine.gems);
  const starStones = Math.max(0, Math.floor(enh.starStones || 0));
  const discipleCount = workspaceProps.engine.sect.el_().length;
  const focusTarget = workspaceProps.initialTarget ?? 'weapon';
  const curLv = getEnhanceLevel(enh, focusTarget);
  const curStars = getEnhanceStars(enh, focusTarget);
  const tierMeta = getEnhanceTierMeta(curLv, curStars);

  return (
    <div className="ov" onClick={onClose}>
      <div
        className="card cardSteady cardSmithy"
        style={
          {
            '--smithy-col': tierMeta.color,
            '--smithy-glow': tierMeta.glow,
          } as CSSProperties
        }
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cardHead hasCloseBtn smithyHead">
          <div className="cardHeadMain">
            <h2>🔨 ร้านตีเหล็กสำนัก</h2>
            <div className="cardSubMeta">
              ตีบวกทั้งสำนัก · ศิษย์ทุกคนรับผลเท่ากัน ({discipleCount} คน) · 0★–{ENHANCE_MAX_STARS}★ (+1–{ENHANCE_STEP_MAX})
            </div>
          </div>
          <div className="smithyHeadRight">
            <div className="smithyWalletMeta" aria-label="ทรัพยากรตีเหล็ก">
              <span>🪙 {coins.toLocaleString('en')}</span>
              <span aria-hidden="true">·</span>
              <span className={starStones > 0 ? 'hasStones' : ''} title="ศิลาดารา (จากเลเวลสำนัก)">
                🌟 {starStones.toLocaleString('en')}
              </span>
              <span aria-hidden="true">·</span>
              <span className={enh.luckTokens > 0 ? 'hasTokens' : ''} title="เหรียญเสริมดวง">
                🧿 {enh.luckTokens.toLocaleString('en')}
              </span>
            </div>
            <button
              type="button"
              className="modalCloseX"
              aria-label="ปิดร้านตีเหล็ก"
              onClick={onClose}
            >
              ✕
            </button>
          </div>
        </div>
        <BlacksmithWorkspace {...workspaceProps} />
      </div>
    </div>
  );
}
