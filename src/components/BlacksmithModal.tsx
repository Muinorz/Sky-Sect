import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  ENHANCE_BASE_RATES,
  ENHANCE_MAX_LV,
  ENHANCE_TOKEN_BONUS_PCT,
  SMITHY_MAX_LV,
  computeEnhanceSuccessRates,
  getArmorEnhanceBonus,
  getEnhanceCapForSmithy,
  getEnhanceCost,
  getEnhanceLevel,
  getEnhanceTierMeta,
  getSmithyReqSectLv,
  getWeaponEnhanceBonus,
} from '../game/enhance';
import type { SkySectEngine } from '../game/engine';
import type { EnhanceAttemptResult, EnhanceTarget } from '../types/game';

interface BlacksmithModalProps {
  engine: SkySectEngine;
  initialTarget?: EnhanceTarget;
  onOpenSkinGacha?: () => void;
  onRefresh: () => void;
  onClose: () => void;
}

function fmtPct(ratio: number): string {
  const pct = ratio * 100;
  if (Math.abs(pct - Math.round(pct)) < 0.05) return `${Math.round(pct)}%`;
  return `${pct.toFixed(1)}%`;
}

function SmithyAnvilSvg({
  target,
  level,
  color,
  anim,
}: {
  target: EnhanceTarget;
  level: number;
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

      {/* Subtle spark stars on high levels or success */}
      {(level >= 10 || anim === 'success') && (
        <g fill={color} className="smithySparks">
          <circle cx="29" cy="25" r="1.8" opacity="0.85" />
          <circle cx="91" cy="22" r="2.1" opacity="0.9" />
          <circle cx="84" cy="40" r="1.4" opacity="0.7" />
        </g>
      )}
    </svg>
  );
}

const RATE_MILESTONES: { range: string; rates: string }[] = [
  { range: '+1 ถึง +3', rates: '100%' },
  { range: '+4 ถึง +6', rates: '90% · 85% · 80%' },
  { range: '+7 ถึง +10', rates: '74% · 68% · 62% · 55%' },
  { range: '+11 ถึง +15', rates: '50% · 46% · 42% · 38% · 34%' },
  { range: '+16 ถึง +20', rates: '30% · 27% · 24% · 21% · 18%' },
  { range: '+21 ถึง +25', rates: '16% · 14% · 12% · 10% · 9%' },
  { range: '+26 ถึง +30', rates: '8% · 7% · 6% · 5% · 4%' },
];

export function BlacksmithModal({
  engine,
  initialTarget = 'weapon',
  onOpenSkinGacha,
  onRefresh,
  onClose,
}: BlacksmithModalProps) {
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
  const coins = engine.gems;
  const smithyLv = engine.sect.BL(38);
  const sectLv = engine.sect.getSectLevelBuffs().lv;
  const discipleCount = engine.sect.el_().length;
  const sectCp = engine.sect.sectCP();

  const curLv = getEnhanceLevel(enh, target);
  const enhanceCap = getEnhanceCapForSmithy(smithyLv);
  const isMax = curLv >= ENHANCE_MAX_LV;
  const isCappedBySmithy = !isMax && curLv >= enhanceCap;
  const isBlocked = isMax || isCappedBySmithy;
  const nextLv = Math.min(ENHANCE_MAX_LV, curLv + 1);
  const nextSmithyLv = Math.min(SMITHY_MAX_LV, smithyLv + 1);
  const reqSectLv = getSmithyReqSectLv(nextSmithyLv);
  const nextCapAfterUp = getEnhanceCapForSmithy(nextSmithyLv);
  const costCoins = isBlocked ? 0 : getEnhanceCost(target, curLv);
  const canAfford = !isBlocked && coins >= costCoins;

  const rates = isBlocked
    ? {
        baseRate: 0,
        smithyBonusPct: 0,
        usedTokens: 0,
        maxUsefulTokens: 0,
        tokenBonusPct: 0,
        totalRate: 0,
      }
    : computeEnhanceSuccessRates({
        currentLv: curLv,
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

  const tierMeta = getEnhanceTierMeta(curLv);
  const targetLabel = target === 'weapon' ? 'อาวุธ' : 'ชุดเกราะ';

  const curW = getWeaponEnhanceBonus(enh.weaponLv);
  const nextW = getWeaponEnhanceBonus(Math.min(ENHANCE_MAX_LV, enh.weaponLv + 1));
  const curA = getArmorEnhanceBonus(enh.armorLv);
  const nextA = getArmorEnhanceBonus(Math.min(ENHANCE_MAX_LV, enh.armorLv + 1));

  const triggerForge = () => {
    if (isBlocked) return;
    const res = engine.enhanceSectGear(target, rates.usedTokens);
    if (!res.ok) {
      onRefresh();
      return;
    }
    setLastResult(res);
    setForgeAnim(res.success ? 'success' : 'fail');
    if (animTimerRef.current !== null) {
      window.clearTimeout(animTimerRef.current);
    }
    animTimerRef.current = window.setTimeout(() => {
      setForgeAnim('idle');
      animTimerRef.current = null;
    }, 620);
    onRefresh();
  };

  const activeFeedback = lastResult && lastResult.target === target ? lastResult : null;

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
              ตีบวกทั้งสำนัก · ศิษย์ทุกคนรับผลเท่ากัน ({discipleCount} คน) · สูงสุด +{enhanceCap}/{ENHANCE_MAX_LV}
            </div>
          </div>
          <div className="smithyHeadRight">
            <div className="smithyWalletMeta" aria-label="ทรัพยากรตีเหล็ก">
              <span>🪙 {coins.toLocaleString('en')}</span>
              <span aria-hidden="true">·</span>
              <span className={enh.luckTokens > 0 ? 'hasTokens' : ''}>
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
              <span className="smithyTabLv">+{enh.weaponLv}/{enhanceCap}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={target === 'armor'}
              className={`smithyTabBtn${target === 'armor' ? ' isOn' : ''}`}
              onClick={() => setTarget('armor')}
            >
              <span className="smithyTabTitle">🛡️ ชุดเกราะทั้งสำนัก</span>
              <span className="smithyTabLv">+{enh.armorLv}/{enhanceCap}</span>
            </button>
          </div>

          <div className="smithyGrid">
            {/* Left Column: Forge Stage + Global Stats */}
            <div className="smithyLeftCol">
              <div className={`smithyStage is-${forgeAnim}`}>
                <SmithyAnvilSvg
                  target={target}
                  level={curLv}
                  color={tierMeta.color}
                  anim={forgeAnim}
                />
                <div className="smithyStageInfo">
                  <div className="smithyStageTopLine">
                    <span className="smithyStageTier">{tierMeta.label}</span>
                    <span className="smithyStageScopeBadge">ทั้งสำนัก · ปัจจุบัน+ใหม่</span>
                  </div>
                  <div className="smithyStageLvRow">
                    <span className="smithyLvCur">+{curLv}</span>
                    {!isBlocked ? (
                      <>
                        <span className="smithyLvArrow" aria-hidden="true">→</span>
                        <span className="smithyLvNext">+{nextLv}</span>
                      </>
                    ) : (
                      <span className="smithyLvMaxTag">{isMax ? 'MAX' : `ตัน +${enhanceCap}`}</span>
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
                      ? activeFeedback.success
                        ? `✨ ตีบวกสำเร็จ! เลื่อนเป็น +${activeFeedback.newLv}`
                        : `💨 ล้มเหลว — คงที่ +${activeFeedback.prevLv} (ไม่ลดระดับ)`
                      : 'ล้มเหลวไม่ลดระดับ · เสริมดวงด้วย 🧿 ได้'}
                  </div>
                </div>
              </div>

              <div className="smithyStatsBox">
                <div className="smithyStatsHead">
                  <span>โบนัส{targetLabel}ที่ศิษย์ทุกคนได้รับ</span>
                  <span className="smithySectCp">💥 พลังรบ {sectCp.toLocaleString('en')}</span>
                </div>

                {target === 'weapon' ? (
                  <div className="smithyStatRows">
                    <div className="smithyStatRow">
                      <span>⚔️ โจมตี + คงที่</span>
                      <b>
                        +{fmtPct(curW.atkPct)} (+{curW.atkFlat})
                        {!isBlocked && (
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
                        {!isBlocked && (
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
                        {!isBlocked && (
                          <em className="smithyStatNext"> → +{fmtPct(nextA.hpPct)}</em>
                        )}
                      </b>
                    </div>
                    <div className="smithyStatRow">
                      <span>💨 ความเร็ววิ่ง</span>
                      <b>
                        +{fmtPct(curA.spdPct)}
                        {!isBlocked && (
                          <em className="smithyStatNext"> → +{fmtPct(nextA.spdPct)}</em>
                        )}
                      </b>
                    </div>
                  </div>
                )}

                <div className="smithySafeNote">
                  ล้มเหลวระดับไม่ลดลง (ใช้เฉพาะเหรียญสำนักและ 🧿 ที่เลือกในรอบนี้)
                </div>
              </div>
            </div>

            {/* Right Column: Success Rate + Luck Tokens + Always-Visible Rate Table */}
            <div className="smithyRightCol">
              {!isBlocked ? (
                <div className="smithyRateBox">
                  <div className="smithyRateTop">
                    <span>โอกาสสำเร็จ (+{curLv} → +{nextLv})</span>
                    <strong
                      className={
                        rates.totalRate >= 75
                          ? 'isHigh'
                          : rates.totalRate >= 35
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
              ) : isCappedBySmithy ? (
                <div className="smithyMaxPanel">
                  🔨 ตีบวก{targetLabel}ถึงขีดจำกัดของโรงตีเหล็ก Lv.{smithyLv} (+{enhanceCap}) แล้ว
                </div>
              ) : (
                <div className="smithyMaxPanel">
                  ✨ {targetLabel}ทั้งสำนักบรรลุระดับสูงสุด +{ENHANCE_MAX_LV} แล้ว
                  ศิษย์ทุกคนได้รับโบนัสสูงสุดเต็มอัตรา
                </div>
              )}

              <div className="smithyRateTableBox">
                <div className="smithyRateTableHead">
                  <span>ตารางโอกาสพื้นฐาน (+1 ถึง +{ENHANCE_BASE_RATES.length})</span>
                  <span>ล้มเหลวไม่ลดระดับ</span>
                </div>
                <div className="smithyRateGrid">
                  {RATE_MILESTONES.map((row) => (
                    <div key={row.range} className="smithyRateGridRow">
                      <span>{row.range}</span>
                      <b>{row.rates}</b>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="cardFoot smithyFoot">
          {isMax ? (
            <button type="button" className="btn smithyForgeBtn" disabled>
              ✨ ตีบวก{targetLabel}ถึงขีดสุด +{ENHANCE_MAX_LV} แล้ว
            </button>
          ) : isCappedBySmithy ? (
            <button type="button" className="btn smithyForgeBtn isLack" disabled>
              {sectLv < reqSectLv
                ? `🔒 ตัน +${enhanceCap} · อัปโรงตีเหล็ก Lv.${nextSmithyLv} (สำนัก Lv.${reqSectLv})`
                : `🔨 ตัน +${enhanceCap} · อัปโรงตีเหล็ก Lv.${nextSmithyLv} เพื่อปลด +${nextCapAfterUp}`}
            </button>
          ) : (
            <button
              type="button"
              className={`btn smithyForgeBtn${canAfford ? '' : ' isLack'}`}
              disabled={!canAfford}
              onClick={triggerForge}
            >
              {canAfford
                ? `🔨 ตีบวก${targetLabel}เป็น +${nextLv} · 🪙 ${costCoins.toLocaleString('en')}`
                : `🪙 เหรียญสำนักไม่พอ (${coins.toLocaleString('en')}/${costCoins.toLocaleString('en')})`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
