import { useEffect, useState } from 'react';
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
  return (
    <svg
      className="smithyAnvilSvg"
      viewBox="-10 -12 200 174"
      width="174"
      height="152"
      aria-hidden="true"
    >
      <defs>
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
      </defs>

      <circle
        cx="90"
        cy="60"
        r="50"
        fill={color}
        fillOpacity="0.1"
        stroke={color}
        strokeOpacity="0.32"
        strokeWidth="1.2"
      />

      {target === 'weapon' ? (
        <g transform="translate(90 58) rotate(-20)">
          <polygon
            points="0,-49 6.5,-32 5,15 -5,15 -6.5,-32"
            fill="url(#smithyBlade)"
            stroke={color}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <line x1="0" y1="-38" x2="0" y2="12" stroke={color} strokeWidth="1.3" strokeOpacity="0.65" />
          <path
            d="M-19,12 L-7,15 L7,15 L19,12 L15,20 L-15,20 Z"
            fill={color}
            stroke="#fff4cf"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <circle cx="0" cy="17" r="2.8" fill="#fff8de" />
          <rect x="-3" y="20" width="6" height="15" rx="1.6" fill="#6f431d" stroke="#d8b068" strokeWidth="0.9" />
          <polygon points="0,35 5.5,40 0,46 -5.5,40" fill={color} stroke="#fff4cf" strokeWidth="1" />
        </g>
      ) : (
        <g transform="translate(90 58)">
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
          <path
            d="M0,-43 L25,-31 L22,4 C20,21 10,33 0,39 C-10,33 -20,21 -22,4 L-25,-31 Z"
            fill="url(#smithyArmorPlate)"
            stroke={color}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <polygon points="0,-16 8,-6 0,4 -8,-6" fill={color} stroke="#fff7db" strokeWidth="1.3" />
          <circle cx="0" cy="-6" r="2.6" fill="#ffffff" fillOpacity="0.88" />
        </g>
      )}

      <g transform="translate(0 4)">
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

  useEffect(() => {
    setTarget(initialTarget);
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
              onClick={() => setTarget('weapon')}
            >
              อาวุธ ({enh.weaponStars > 0 ? `${enh.weaponStars}★ ` : ''}+{enh.weaponLv})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={target === 'armor'}
              className={target === 'armor' ? 'on' : ''}
              onClick={() => setTarget('armor')}
            >
              ชุดเกราะ ({enh.armorStars > 0 ? `${enh.armorStars}★ ` : ''}+{enh.armorLv})
            </button>
          </div>
          <span className="smMuted">
            โรงหลอม Lv.{smithyLv} (+{smithyBonusPct}%) · CP {sectCp.toLocaleString('en')}
          </span>
        </div>

        <div className="smAnvilBanner">
          <div className="smAnvilWrap">
            <SmithyAnvilSvg target={target} color={tierMeta.color} />
          </div>
          <div className="smHeroInfo">
            <div className="smMuted">
              <span style={{ color: tierInk, fontWeight: 700 }}>{tierMeta.label}</span>
              {' · '}
              <SmithyStars stars={curStars} />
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

        <div className="smStats is2">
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

