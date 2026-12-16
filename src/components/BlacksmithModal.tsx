import { useEffect, useId, useState, type CSSProperties } from 'react';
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
import { toLightInk } from '../utils/hudHelpers';

export interface BlacksmithWorkspaceProps {
  engine: SkySectEngine;
  initialTarget?: EnhanceTarget;
  onOpenSkinGacha?: () => void;
  onRefresh: () => void;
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
      width="88"
      height="88"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={auraId} cx="50%" cy="46%" r="50%">
          <stop offset="0%" stopColor={color} stopOpacity="0.32" />
          <stop offset="65%" stopColor={color} stopOpacity="0.1" />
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

      {/* Celestial forge seal halo */}
      <circle cx="60" cy="54" r="46" fill={`url(#${auraId})`} />
      <circle
        cx="60"
        cy="54"
        r="43"
        fill="none"
        stroke={color}
        strokeOpacity="0.28"
        strokeWidth="1.1"
      />
      <circle
        cx="60"
        cy="54"
        r="38"
        fill="none"
        stroke="#c69d53"
        strokeOpacity="0.35"
        strokeWidth="0.9"
        strokeDasharray="3 4"
      />

      {/* Sleek forged base plinth */}
      <g>
        <ellipse cx="60" cy="109" rx="34" ry="3.2" fill="#4f371b" fillOpacity="0.18" />
        <path
          d="M32,100 L88,100 L83,107 L37,107 Z"
          fill={`url(#${pedestalId})`}
          stroke={`url(#${goldId})`}
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <line x1="41" y1="103.5" x2="79" y2="103.5" stroke={color} strokeOpacity="0.6" strokeWidth="1.1" strokeLinecap="round" />
      </g>

      {target === 'weapon' ? (
        /* Refined Celestial Jian Sword */
        <g transform="translate(60 53) rotate(36)">
          {/* Soft blade glow */}
          <polygon
            points="0,-46 7.5,-29 7.2,13 -7.2,13 -7.5,-29"
            fill={color}
            fillOpacity="0.16"
          />
          {/* Blade left & right bevels */}
          <polygon
            points="0,-44 -5.4,-29 -5.6,12 0,12"
            fill={`url(#${bladeLightId})`}
          />
          <polygon
            points="0,-44 5.4,-29 5.6,12 0,12"
            fill={`url(#${bladeDarkId})`}
          />
          {/* Crisp outer edge */}
          <polygon
            points="0,-44 5.4,-29 5.6,12 -5.6,12 -5.4,-29"
            fill="none"
            stroke="#f7fbff"
            strokeWidth="0.95"
            strokeLinejoin="round"
          />
          {/* Central ridge & spirit fuller */}
          <line x1="0" y1="-39" x2="0" y2="11" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
          <line x1="0" y1="-34" x2="0" y2="9" stroke="#ffffff" strokeOpacity="0.82" strokeWidth="0.7" strokeLinecap="round" />

          {/* Lotus-wing crossguard */}
          <path
            d="M-17,9 Q-9,14 -4.5,12 L4.5,12 Q9,14 17,9 Q14,19 5.5,19 L-5.5,19 Q-14,19 -17,9 Z"
            fill={`url(#${goldId})`}
            stroke="#6e4411"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <polygon
            points="0,12.5 4,16 0,19.5 -4,16"
            fill={color}
            stroke="#fff7dc"
            strokeWidth="0.8"
          />
          <circle cx="-0.7" cy="15.2" r="0.9" fill="#ffffff" fillOpacity="0.9" />

          {/* Bound hilt */}
          <rect
            x="-2.8"
            y="19"
            width="5.6"
            height="14.5"
            rx="1.5"
            fill="#5e2e18"
            stroke="#b48336"
            strokeWidth="0.85"
          />
          <line x1="-2.5" y1="22.5" x2="2.5" y2="24" stroke="#e5b864" strokeWidth="1" />
          <line x1="-2.5" y1="26.5" x2="2.5" y2="28" stroke="#e5b864" strokeWidth="1" />
          <line x1="-2.5" y1="30.5" x2="2.5" y2="32" stroke="#e5b864" strokeWidth="1" />

          {/* Pommel & spirit ring */}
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
        /* Refined Celestial Martial Robe & Breastplate */
        <g transform="translate(60 54)">
          {/* Sleeves / lower arm guards */}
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
          {/* Sleeve cuff gold trim */}
          <path d="M-34,1 L-21,3" stroke={`url(#${goldId})`} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M34,1 L21,3" stroke={`url(#${goldId})`} strokeWidth="2.4" strokeLinecap="round" />

          {/* Main tailored surcoat & flared skirt */}
          <path
            d="M-12,-35 L0,-27 L12,-35 L25,-26 L21,3 L31,34 Q16,38 3,36 L0,25 L-3,36 Q-16,38 -31,34 L-21,3 L-25,-26 Z"
            fill={`url(#${robeId})`}
            stroke={`url(#${goldId})`}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />

          {/* Inner silk mandarin collar */}
          <path
            d="M-11,-36 L0,-25 L11,-36 L7,-40 L0,-33 L-7,-40 Z"
            fill="#fbf2dc"
            stroke="#cfa04b"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          {/* Crossed V-lapel brocade */}
          <path
            d="M-11,-33 L2,-15 L-2,-11 L-15,-29 Z"
            fill={`url(#${goldId})`}
            fillOpacity="0.88"
          />
          <path
            d="M11,-33 L-2,-15 L2,-11 L15,-29 Z"
            fill={`url(#${goldId})`}
            fillOpacity="0.88"
          />

          {/* Layered shoulder pauldrons */}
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

          {/* Sculpted chest breastplate */}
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

          {/* Spirit core crest */}
          <polygon
            points="0,-13 6,-6 0,1 -6,-6"
            fill={color}
            stroke="#fff7db"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          <circle cx="-1.1" cy="-7.2" r="1.3" fill="#ffffff" fillOpacity="0.9" />

          {/* Golden waist sash & jade buckle */}
          <path
            d="M-21,4 Q0,9 21,4 L22,10 Q0,15 -22,10 Z"
            fill={`url(#${goldId})`}
            stroke="#6e4411"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <rect
            x="-5.5"
            y="4.5"
            width="11"
            height="7.5"
            rx="2"
            fill="#2b2118"
            stroke="#fff0b8"
            strokeWidth="1.1"
          />
          <circle cx="0" cy="8.2" r="2.2" fill={color} />

          {/* Lower robe skirt drape & gold hem */}
          <path d="M-12,13 L-16,33" stroke="#d8ad58" strokeOpacity="0.55" strokeWidth="1.1" strokeLinecap="round" />
          <path d="M12,13 L16,33" stroke="#d8ad58" strokeOpacity="0.55" strokeWidth="1.1" strokeLinecap="round" />
          <path d="M-27,31 Q-15,35 -4,33" fill="none" stroke={`url(#${goldId})`} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M27,31 Q15,35 4,33" fill="none" stroke={`url(#${goldId})`} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

export function BlacksmithWorkspace({
  engine,
  initialTarget = 'weapon',
  onOpenSkinGacha,
  onRefresh,
}: BlacksmithWorkspaceProps) {
  const [target, setTarget] = useState<EnhanceTarget>(initialTarget);
  const [requestedTokens, setRequestedTokens] = useState(0);
  const [lastResult, setLastResult] = useState<EnhanceAttemptResult | null>(null);
  const [animState, setAnimState] = useState<{
    seq: number;
    target: EnhanceTarget;
    mode: 'success' | 'ascend' | 'fail';
    label: string;
  } | null>(null);

  useEffect(() => {
    setTarget(initialTarget);
    setAnimState(null);
  }, [initialTarget]);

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

  const applyForgeFeedback = (res: EnhanceAttemptResult) => {
    setLastResult(res);
    setAnimState((prev) => ({
      seq: (prev?.seq ?? 0) + 1,
      target: res.target,
      mode: res.isAscend ? 'ascend' : res.success ? 'success' : 'fail',
      label: res.isAscend
        ? `🌟 ${res.newStars}★ เลื่อนขั้น!`
        : res.success
        ? `✨ +${res.newLv} สำเร็จ!`
        : `💨 คงที่ +${res.prevLv}`,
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
  };

  const triggerForge = () => {
    if (isMax || canAscend) return;
    const res = engine.enhanceSectGear(target, rates.usedTokens, { silentFeedback: true });
    if (!res.ok) {
      onRefresh();
      return;
    }
    applyForgeFeedback(res);
  };

  const triggerAscend = () => {
    if (!canAscend) return;
    const res = engine.ascendSectGear(target, { silentFeedback: true });
    if (!res.ok) {
      onRefresh();
      return;
    }
    applyForgeFeedback(res);
  };

  const activeFeedback = lastResult && lastResult.target === target ? lastResult : null;
  const activeAnim = animState && animState.target === target ? animState : null;
  const tierInk = toLightInk(tierMeta.color, '#92400e');

  return (
    <>
      <div className="smBody">
        <div className="smBar">
          <div className="smSeg" role="tablist" aria-label="เลือกประเภทการตีบวก">
            <button
              type="button"
              role="tab"
              aria-selected={target === 'weapon'}
              className={target === 'weapon' ? 'on' : ''}
              onClick={() => {
                setTarget('weapon');
                setAnimState(null);
              }}
            >
              อาวุธ ({enh.weaponStars > 0 ? `${enh.weaponStars}★ ` : ''}+{enh.weaponLv})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={target === 'armor'}
              className={target === 'armor' ? 'on' : ''}
              onClick={() => {
                setTarget('armor');
                setAnimState(null);
              }}
            >
              ชุดเกราะ ({enh.armorStars > 0 ? `${enh.armorStars}★ ` : ''}+{enh.armorLv})
            </button>
          </div>
          <span className="smMuted">
            โรงหลอม Lv.{smithyLv} (+{smithyBonusPct}%) · CP {sectCp.toLocaleString('en')}
          </span>
        </div>

        <div
          className={`smAnvilBanner${activeAnim ? ` isForge-${activeAnim.mode}` : ''}`}
          style={{ '--sm-acc': tierMeta.color } as CSSProperties}
        >
          {activeAnim && activeAnim.mode !== 'fail' && (
            <div key={`sheen_${activeAnim.seq}`} className="smAnvilSheenClip" aria-hidden="true">
              <span className="smAnvilSheen" />
            </div>
          )}
          {activeAnim && (
            <div key={`badge_${activeAnim.seq}`} className={`smithyPopBadge is-${activeAnim.mode}`}>
              {activeAnim.label}
            </div>
          )}
          <div
            key={activeAnim ? `wrap_${activeAnim.seq}` : 'wrap_idle'}
            className={`smAnvilWrap${activeAnim ? ` isForgeAnim isForge-${activeAnim.mode}` : ''}`}
          >
            {activeAnim && activeAnim.mode !== 'fail' && (
              <div className={`smForgeBurst is-${activeAnim.mode}`} aria-hidden="true">
                <span className="smForgeRing" />
                <span className="smForgeSparks" />
              </div>
            )}
            <SmithyAnvilSvg target={target} color={tierMeta.color} />
          </div>
          <div className="smHeroInfo">
            <div className="smMuted">
              <span style={{ color: tierInk, fontWeight: 700 }}>{tierMeta.label}</span>
              {' · '}
              <span
                key={activeAnim?.mode === 'ascend' ? `stars_${activeAnim.seq}` : 'stars_idle'}
                className={activeAnim?.mode === 'ascend' ? 'smithyStarBurst' : undefined}
              >
                <SmithyStars stars={curStars} />
              </span>
            </div>
            <h3 className="smHeroName">
              {targetLabel}ทั้งสำนัก +{curLv}
              {isMax ? (
                <span className="smAccent"> MAX</span>
              ) : canAscend ? (
                <span className="smOk"> → {nextStars}★ +1</span>
              ) : (
                <span className="smOk"> → +{nextLv}</span>
              )}
            </h3>
            <div
              className={`smListSub ${
                activeFeedback ? (activeFeedback.success ? 'smOk' : 'smLack') : ''
              }`}
            >
              {activeFeedback
                ? activeFeedback.isAscend
                  ? `เลื่อนขั้น ${activeFeedback.newStars}★ สำเร็จ! เริ่มที่ +1`
                  : activeFeedback.success
                  ? `ตีบวกสำเร็จเป็น ${activeFeedback.newStars > 0 ? `${activeFeedback.newStars}★ ` : ''}+${activeFeedback.newLv}`
                  : `ล้มเหลว — ระดับคงที่ ${activeFeedback.prevStars > 0 ? `${activeFeedback.prevStars}★ ` : ''}+${activeFeedback.prevLv}`
                : 'ล้มเหลวไม่ลดระดับ · ครบ +10 อัปดาวได้ถึง 5★'}
            </div>
          </div>
        </div>

        <div
          key={activeAnim && activeAnim.mode !== 'fail' ? `stats_${activeAnim.seq}` : 'stats_idle'}
          className={`smStats is2${
            activeAnim && activeAnim.mode !== 'fail' ? ` isStatPop is-${activeAnim.mode}` : ''
          }`}
        >
          {target === 'weapon' ? (
            <>
              <div className="smStat">
                <span>โจมตี</span>
                <b>
                  +{fmtPct(curW.atkPct)} (+{curW.atkFlat})
                  {!isMax && <span className="smOk"> → +{fmtPct(nextW.atkPct)}</span>}
                </b>
              </div>
              <div className="smStat">
                <span>พลังปราณ</span>
                <b>
                  +{fmtPct(curW.qiPct)}
                  {!isMax && <span className="smOk"> → +{fmtPct(nextW.qiPct)}</span>}
                </b>
              </div>
            </>
          ) : (
            <>
              <div className="smStat">
                <span>ชีวิต &amp; ป้องกัน</span>
                <b>
                  +{fmtPct(curA.hpPct)}
                  {!isMax && <span className="smOk"> → +{fmtPct(nextA.hpPct)}</span>}
                </b>
              </div>
              <div className="smStat">
                <span>ความว่องไว</span>
                <b>
                  +{fmtPct(curA.spdPct)}
                  {!isMax && <span className="smOk"> → +{fmtPct(nextA.spdPct)}</span>}
                </b>
              </div>
            </>
          )}
        </div>

        {isMax ? (
          <div className="smBox isReady">
            <div className="smListTitle smOk">
              {targetLabel}บรรลุขั้นสูงสุด {ENHANCE_MAX_STARS}★ +{ENHANCE_STEP_MAX} แล้ว
            </div>
          </div>
        ) : canAscend ? (
          <div className="smBox isWarn">
            <div className="smListTop">
              <span className="smListTitle">อัปเกรดเป็น {nextStars}★</span>
              <span className="smOk">สำเร็จ 100%</span>
            </div>
            <div className="smCosts">
              <span className={starStones >= ascendCost.stones ? 'smOk' : 'smLack'}>
                🌟 ศิลาดารา {starStones.toLocaleString('en')}/{ascendCost.stones}
              </span>
              <span className={coins >= ascendCost.coins ? 'smOk' : 'smLack'}>
                🪙 {coins.toLocaleString('en')}/{ascendCost.coins.toLocaleString('en')}
              </span>
              <span className="smMuted">หา 🌟 จากเลเวลสำนัก</span>
            </div>
          </div>
        ) : (
          <div className="smBox">
            <div className="smListTop">
              <span className="smListTitle">
                โอกาสสำเร็จ{' '}
                <span className="smMuted">
                  (ฐาน {rates.baseRate}% · โรงหลอม +{rates.smithyBonusPct}%
                  {rates.tokenBonusPct > 0 ? ` · 🧿 +${rates.tokenBonusPct}%` : ''})
                </span>
              </span>
              <b
                className={
                  rates.totalRate >= 75 ? 'smOk' : rates.totalRate >= 45 ? 'smAccent' : 'smLack'
                }
              >
                {rates.totalRate}%
              </b>
            </div>

            <div className="smProg isMd" aria-hidden="true">
              <i className="isOk" style={{ width: `${Math.min(100, rates.baseRate)}%` }} />
              {rates.smithyBonusPct > 0 && (
                <i
                  className="isSky"
                  style={{ width: `${Math.min(100 - rates.baseRate, rates.smithyBonusPct)}%` }}
                />
              )}
              {rates.tokenBonusPct > 0 && (
                <i
                  className="isViolet"
                  style={{
                    width: `${Math.max(
                      0,
                      Math.min(100 - rates.baseRate - rates.smithyBonusPct, rates.tokenBonusPct)
                    )}%`,
                  }}
                />
              )}
            </div>

            <div className="smBar" style={{ marginTop: 2 }}>
              <span className="smListSub" style={{ color: '#111827', fontWeight: 600 }}>
                🧿 เสริมดวง (+{ENHANCE_TOKEN_BONUS_PCT}%/ชิ้น) · มี {enh.luckTokens.toLocaleString('en')}
              </span>
              <div className="smBarGroup">
                <button
                  type="button"
                  className="smBtn isSq"
                  disabled={rates.usedTokens <= 0}
                  aria-label="ลดเหรียญเสริมดวง"
                  onClick={() => setRequestedTokens((n) => Math.max(0, n - 1))}
                >
                  −
                </button>
                <span className="smMeta" style={{ minWidth: 32, textAlign: 'center' }}>
                  {rates.usedTokens}/{rates.maxUsefulTokens}
                </span>
                <button
                  type="button"
                  className="smBtn isSq"
                  disabled={rates.usedTokens >= rates.maxUsefulTokens}
                  aria-label="เพิ่มเหรียญเสริมดวง"
                  onClick={() =>
                    setRequestedTokens((n) => Math.min(rates.maxUsefulTokens, n + 1))
                  }
                >
                  +
                </button>
                <button
                  type="button"
                  className="smBtn isXs isInfoSoft"
                  disabled={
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

      <div className="smFoot">
        {onOpenSkinGacha && (
          <button type="button" className="smBtn isInfoSoft" onClick={onOpenSkinGacha}>
            หา 🧿 เพิ่ม
          </button>
        )}

        {isMax ? (
          <button type="button" className="smBtn isPri" disabled>
            สูงสุดแล้ว ({ENHANCE_MAX_STARS}★ +{ENHANCE_STEP_MAX})
          </button>
        ) : canAscend ? (
          <button
            type="button"
            className="smBtn isOk"
            disabled={!canAffordAscend}
            onClick={triggerAscend}
          >
            {canAffordAscend
              ? `อัปเป็น ${nextStars}★ · ${ascendCost.stones}🌟 ${ascendCost.coins.toLocaleString('en')}🪙`
              : starStones < ascendCost.stones
              ? `🌟 ไม่พอ (${starStones}/${ascendCost.stones})`
              : `🪙 ไม่พอ (${coins.toLocaleString('en')}/${ascendCost.coins.toLocaleString('en')})`}
          </button>
        ) : (
          <button
            type="button"
            className="smBtn isPri"
            disabled={!canAffordEnhance}
            onClick={triggerForge}
          >
            {canAffordEnhance
              ? `ตีบวก +${nextLv} · ${enhanceCostCoins.toLocaleString('en')}🪙 (${rates.totalRate}%)`
              : `🪙 ไม่พอ (${coins.toLocaleString('en')}/${enhanceCostCoins.toLocaleString('en')})`}
          </button>
        )}
      </div>
    </>
  );
}

