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

function SmithyAnvilSvg({
  target,
  level,
  stars,
  color,
  anim,
}: {
  target: EnhanceTarget;
  level: number;
  stars: number;
  color: string;
  anim: 'idle' | 'success' | 'fail';
}) {
  return (
    <svg
      className={`smithyAnvilSvg is-${anim}`}
      viewBox="0 0 120 88"
      width="108"
      height="78"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="smithyForgeGlow" cx="50%" cy="46%" r="52%">
          <stop offset="0%" stopColor={color} stopOpacity="0.42" />
          <stop offset="68%" stopColor={color} stopOpacity="0.1" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="smithySteel" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#6b645c" />
          <stop offset="45%" stopColor="#3c3631" />
          <stop offset="100%" stopColor="#211c18" />
        </linearGradient>
      </defs>

      <circle cx="60" cy="40" r="42" fill="url(#smithyForgeGlow)" />

      {/* Emblem floating above the anvil */}
      <g className="smithyFloatingGear">
        {target === 'weapon' ? (
          <g transform="translate(60 28) rotate(-26)">
            <rect x="-3" y="-22" width="6" height="30" rx="2" fill="#e8eef7" stroke={color} strokeWidth="1.3" />
            <polygon points="-3,-22 0,-30 3,-22" fill="#ffffff" />
            <rect x="-10" y="7" width="20" height="4" rx="1.8" fill={color} />
            <rect x="-2.2" y="11" width="4.4" height="9" rx="1.4" fill="#7c4f24" />
            <circle cx="0" cy="21" r="2.6" fill={color} />
          </g>
        ) : (
          <g transform="translate(60 28)">
            <path
              d="M0,-20 L16,-13 L14,4 C13,14 6,20 0,23 C-6,20 -13,14 -14,4 L-16,-13 Z"
              fill="#2e2a28"
              stroke={color}
              strokeWidth="2.2"
            />
            <path
              d="M0,-14 L10,-9 L9,3 C8,10 4,14 0,16 C-4,14 -8,10 -9,3 L-10,-9 Z"
              fill={color}
              fillOpacity="0.22"
            />
            <circle cx="0" cy="1" r="4" fill={color} />
          </g>
        )}
      </g>

      {/* Anvil silhouette */}
      <g transform="translate(0 8)">
        <path
          d="M22,52 L98,52 L92,60 L78,60 L82,70 L38,70 L42,60 L28,60 Z"
          fill="url(#smithySteel)"
          stroke="rgba(244, 212, 146, 0.32)"
          strokeWidth="1.2"
        />
        <path d="M16,52 L28,52 L28,58 L18,56 Z" fill="#463f38" />
        <path d="M92,52 L106,52 L96,58 L92,58 Z" fill="#463f38" />
        <rect x="31" y="70" width="58" height="6" rx="2" fill="#18130f" />
      </g>

      {/* Subtle spark stars on stars/high levels or success */}
      {(stars >= 1 || level >= 8 || anim === 'success') && (
        <g fill={color} className="smithySparks">
          <circle cx="29" cy="25" r="1.8" opacity="0.85" />
          <circle cx="91" cy="22" r="2.1" opacity="0.9" />
          <circle cx="84" cy="40" r="1.4" opacity="0.7" />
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
  { min: 9, max: 10, range: '+9–10' },
];

export function BlacksmithWorkspace({
  engine,
  initialTarget = 'weapon',
  onOpenSkinGacha,
  onRefresh,
}: BlacksmithWorkspaceProps) {
  const [target, setTarget] = useState<EnhanceTarget>(initialTarget);
  const [requestedTokens, setRequestedTokens] = useState(0);
  const [forgeAnim, setForgeAnim] = useState<'idle' | 'success' | 'fail'>('idle');
  const [lastResult, setLastResult] = useState<EnhanceAttemptResult | null>(null);
  const animTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setTarget(initialTarget);
  }, [initialTarget]);

  useEffect(() => {
    return () => {
      if (animTimerRef.current !== null) {
        window.clearTimeout(animTimerRef.current);
      }
    };
  }, []);

  const enh = engine.getEnhanceState();
  const coins = Math.floor(engine.gems);
  const starStones = Math.max(0, Math.floor(enh.starStones || 0));
  const smithyLv = engine.sect.BL(38);
  const smithyBonusPct = getEnhanceSmithyBonusPct(smithyLv);
  const sectCp = Math.round(engine.sect.sectCP());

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

  const playStageAnim = (kind: 'success' | 'fail') => {
    setForgeAnim(kind);
    if (animTimerRef.current !== null) {
      window.clearTimeout(animTimerRef.current);
    }
    animTimerRef.current = window.setTimeout(() => {
      setForgeAnim('idle');
      animTimerRef.current = null;
    }, 620);
  };

  const triggerForge = () => {
    if (isMax || canAscend) return;
    const res = engine.enhanceSectGear(target, rates.usedTokens);
    if (!res.ok) {
      onRefresh();
      return;
    }
    setLastResult(res);
    playStageAnim(res.success ? 'success' : 'fail');
    onRefresh();
  };

  const triggerAscend = () => {
    if (!canAscend) return;
    const res = engine.ascendSectGear(target);
    if (!res.ok) {
      onRefresh();
      return;
    }
    setLastResult(res);
    playStageAnim('success');
    onRefresh();
  };

  const activeFeedback = lastResult && lastResult.target === target ? lastResult : null;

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
      <div className="cardBody smithyBody">
        {/* Segmented Target Switcher */}
        <div className="smithyTabs" role="tablist" aria-label="เลือกประเภทการตีบวก">
          <button
            type="button"
            role="tab"
            aria-selected={target === 'weapon'}
            className={`smithyTabBtn${target === 'weapon' ? ' isOn' : ''}`}
            onClick={() => setTarget('weapon')}
          >
            <span className="smithyTabTitle">⚔️ อาวุธทั้งสำนัก</span>
            <span className="smithyTabLv">
              {enh.weaponStars > 0 ? `${enh.weaponStars}★ ` : ''}+{enh.weaponLv}/{ENHANCE_STEP_MAX}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={target === 'armor'}
            className={`smithyTabBtn${target === 'armor' ? ' isOn' : ''}`}
            onClick={() => setTarget('armor')}
          >
            <span className="smithyTabTitle">🛡️ ชุดเกราะทั้งสำนัก</span>
            <span className="smithyTabLv">
              {enh.armorStars > 0 ? `${enh.armorStars}★ ` : ''}+{enh.armorLv}/{ENHANCE_STEP_MAX}
            </span>
          </button>
        </div>

        <div className="smithyGrid">
          {/* Left Column: Forge Stage + Global Stats */}
          <div className="smithyLeftCol">
            <div className={`smithyStage is-${forgeAnim}`}>
              <SmithyAnvilSvg
                target={target}
                level={curLv}
                stars={curStars}
                color={tierMeta.color}
                anim={forgeAnim}
              />
              <div className="smithyStageInfo">
                <div className="smithyStageTopLine">
                  <span className="smithyStageTier">{tierMeta.label}</span>
                  <span className="smithyStageScopeBadge">
                    โรงหลอม Lv.{smithyLv} (+{smithyBonusPct}%)
                  </span>
                </div>

                <div className="smithyStarRow">
                  <SmithyStars stars={curStars} />
                  <span className="smithyStarCount">
                    {curStars}/{ENHANCE_MAX_STARS} ดาว
                  </span>
                </div>

                <div className="smithyStageLvRow">
                  <span className="smithyLvCur">+{curLv}</span>
                  {isMax ? (
                    <span className="smithyLvMaxTag">MAX</span>
                  ) : canAscend ? (
                    <>
                      <span className="smithyLvArrow" aria-hidden="true">→</span>
                      <span className="smithyLvAscendNext">{nextStars}★ +1</span>
                    </>
                  ) : (
                    <>
                      <span className="smithyLvArrow" aria-hidden="true">→</span>
                      <span className="smithyLvNext">+{nextLv}</span>
                    </>
                  )}
                </div>

                <div
                  className={`smithyFeedbackLine${
                    activeFeedback
                      ? activeFeedback.success
                        ? ' isSuccess'
                        : ' isFail'
                      : ' isNeutral'
                  }`}
                >
                  {activeFeedback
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

            <div className="smithyStatsBox">
              <div className="smithyStatsHead">
                <span>โบนัส{targetLabel} (ปัจจุบัน → ถัดไป)</span>
                <span className="smithySectCp">💥 พลังรบ {sectCp.toLocaleString('en')}</span>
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
                    <span>💫 ปราณ &amp; 🏹 ค่ายกล</span>
                    <b>
                      +{fmtPct(curW.qiMechPct)}
                      {!isMax && (
                        <em className="smithyStatNext"> → +{fmtPct(nextW.qiMechPct)}</em>
                      )}
                    </b>
                  </div>
                </div>
              ) : (
                <div className="smithyStatRows">
                  <div className="smithyStatRow">
                    <span>❤️ ชีวิต &amp; 🛡️ ป้องกัน</span>
                    <b>
                      +{fmtPct(curA.hpPct)} (+{curA.hpFlat}/+{curA.defFlat})
                      {!isMax && (
                        <em className="smithyStatNext"> → +{fmtPct(nextA.hpPct)}</em>
                      )}
                    </b>
                  </div>
                  <div className="smithyStatRow">
                    <span>💨 ความเร็ววิ่ง</span>
                    <b>
                      +{fmtPct(curA.spdPct)}
                      {!isMax && (
                        <em className="smithyStatNext"> → +{fmtPct(nextA.spdPct)}</em>
                      )}
                    </b>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Ascension Mode OR Success Rate + Luck Tokens + Step Table */}
          <div className="smithyRightCol">
            {isMax ? (
              <div className="smithyMaxPanel">
                ✨ {targetLabel}ทั้งสำนักบรรลุขีดสุด {ENHANCE_MAX_STARS}★ +{ENHANCE_STEP_MAX} แล้ว
                <small>ศิษย์ทุกคนได้รับโบนัสสูงสุดเต็มอัตรา</small>
              </div>
            ) : canAscend ? (
              <div className="smithyAscendPanel">
                <div className="smithyAscendHead">
                  <span>
                    ⭐ อัพเกรดเป็น {nextStars} ดาว
                  </span>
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
                  <span>โรงหลอม Lv.{smithyLv} (+{rates.smithyBonusPct}%)</span>
                  <span aria-hidden="true">·</span>
                  <span>🧿 เสริม +{rates.tokenBonusPct}%</span>
                </div>

                <div className="smithyTokenRow">
                  <div className="smithyTokenLabel">
                    <b>🧿 เหรียญเสริมดวง (+{ENHANCE_TOKEN_BONUS_PCT}%/เหรียญ)</b>
                    <small>
                      มี {enh.luckTokens.toLocaleString('en')} เหรียญ
                      {onOpenSkinGacha && (
                        <>
                          {' · '}
                          <button
                            type="button"
                            className="smithyInlineLink"
                            onClick={onOpenSkinGacha}
                          >
                            หาจากสุ่มสกิน 🎲
                          </button>
                        </>
                      )}
                    </small>
                  </div>

                  <div className="smithyTokenStepper">
                    <button
                      type="button"
                      className="btn sec sm"
                      disabled={rates.usedTokens <= 0}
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
                      className="btn sec sm"
                      disabled={
                        rates.maxUsefulTokens <= 0 || rates.usedTokens >= rates.maxUsefulTokens
                      }
                      onClick={() => setRequestedTokens(rates.maxUsefulTokens)}
                    >
                      สูงสุด
                    </button>
                    <button
                      type="button"
                      className="btn sec sm"
                      disabled={rates.usedTokens <= 0}
                      onClick={() => setRequestedTokens(0)}
                    >
                      0
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="smithyRateTableBox">
              <div className="smithyRateTableHead">
                <span>เรตพื้นฐาน {curStars}★ (+1 ถึง +{ENHANCE_STEP_MAX})</span>
                <span>อัปดาวทุก +{ENHANCE_STEP_MAX} (สูงสุด {ENHANCE_MAX_STARS}★)</span>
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

      <div className="cardFoot smithyFoot">
        {isMax ? (
          <button type="button" className="btn smithyForgeBtn" disabled>
            ✨ ตีบวก{targetLabel}ถึงขีดสุด {ENHANCE_MAX_STARS}★ +{ENHANCE_STEP_MAX} แล้ว
          </button>
        ) : canAscend ? (
          <button
            type="button"
            className={`btn smithyForgeBtn isAscend${canAffordAscend ? '' : ' isLack'}`}
            disabled={!canAffordAscend}
            onClick={triggerAscend}
          >
            {canAffordAscend
              ? `⭐ อัพเกรดเป็น ${nextStars} ดาว (เริ่ม +1 ใหม่) · 🌟 ${ascendCost.stones} + 🪙 ${ascendCost.coins.toLocaleString('en')}`
              : starStones < ascendCost.stones
              ? `🌟 ศิลาดาราไม่พอ (${starStones}/${ascendCost.stones}) · หาได้จากเลเวลสำนัก`
              : `🪙 เหรียญสำนักไม่พอ (${coins.toLocaleString('en')}/${ascendCost.coins.toLocaleString('en')})`}
          </button>
        ) : (
          <button
            type="button"
            className={`btn smithyForgeBtn${canAffordEnhance ? '' : ' isLack'}`}
            disabled={!canAffordEnhance}
            onClick={triggerForge}
          >
            {canAffordEnhance
              ? `🔨 ตีบวก${targetLabel}เป็น +${nextLv} · 🪙 ${enhanceCostCoins.toLocaleString('en')}`
              : `🪙 เหรียญสำนักไม่พอ (${coins.toLocaleString('en')}/${enhanceCostCoins.toLocaleString('en')})`}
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
