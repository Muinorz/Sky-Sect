import { useEffect, useState, type CSSProperties } from 'react';
import {
  DISCIPLE_GRADE_META,
  DISCIPLE_GRADE_ORDER,
  RECRUIT_COIN_COST,
  RECRUIT_ESS_COST,
  RECRUIT_PITY_IMMORTAL,
  RECRUIT_PITY_RARE,
  type DiscipleGrade,
} from '../game/constants';
import type { SkySectEngine } from '../game/engine';
import type { DiscipleData } from '../types/game';
import { CharacterPortrait } from './SectArtwork';
import { toLightInk } from '../utils/hudHelpers';

interface RecruitModalProps {
  engine: SkySectEngine;
  onRefresh: () => void;
  onClose: () => void;
}

interface LastPullPreview {
  disciple: DiscipleData;
  grade: DiscipleGrade;
  hitPity: 'immortal' | 'rare' | null;
  waitSec: number;
}

const STAT_LABELS = ['❤️', '⚔️', '🛡️', '⚡', '💫'] as const;

export function RecruitModal({ engine, onRefresh, onClose }: RecruitModalProps) {
  const [lastPull, setLastPull] = useState<LastPullPreview | null>(null);
  const [, setTick] = useState(0);

  const pendingQ = engine.sect.getPendingRecruits();
  const pendingCount = pendingQ.length;

  useEffect(() => {
    if (pendingCount === 0) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 500);
    return () => window.clearInterval(id);
  }, [pendingCount]);

  const activeCount = engine.sect.el_().length;
  const elCap = Math.min(engine.world.eliteCap, engine.world.totalPopCap);
  const bookedCount = activeCount + pendingCount;
  const hasOpenSlot = bookedCount < elCap;
  const hasFreeStarter = engine.sect.q > 0 && !engine.sect.st.freeRecruitUsed;
  const gems = Math.floor(engine.gems);
  const es = Math.floor(engine.sect.st.es);
  const pity = engine.getRecruitPity();
  const pityPct = Math.min(100, Math.round((pity / RECRUIT_PITY_IMMORTAL) * 100));
  const toRare =
    RECRUIT_PITY_RARE - (pity % RECRUIT_PITY_RARE) || RECRUIT_PITY_RARE;
  const toImmortal = Math.max(1, RECRUIT_PITY_IMMORTAL - pity);

  const canCoin = hasOpenSlot && gems >= RECRUIT_COIN_COST;
  const canEss =
    hasOpenSlot && gems >= RECRUIT_ESS_COST.gems && es >= RECRUIT_ESS_COST.es;

  const handleSummon = (mode: 'free' | 'coin' | 'ess') => {
    const res = engine.recruitDirectDisciple(mode);
    if (res) {
      setLastPull({
        disciple: res.disciple,
        grade: res.grade,
        hitPity: res.hitPity,
        waitSec: res.waitSec,
      });
      onRefresh();
    }
  };

  return (
    <div className="ov" onClick={onClose}>
      <div
        className="card cardSteady recruitModalCard"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cardHead rosterHead">
          <div className="rosterHeadRow">
            <h2>🎲 แท่นสุ่มศิษย์เข้าสำนัก</h2>
            <div className="rosterHeadRightMeta">
              <span className="rosterHeadCount">
                👥 {activeCount}
                {pendingCount > 0 ? `+${pendingCount}` : ''}/{elCap}
              </span>
              <span className="rosterHeadCount isTickets">
                🪙 {gems.toLocaleString('en')} · 🔮 {es.toLocaleString('en')}
              </span>
              <button
                type="button"
                className="modalCloseX"
                aria-label="ปิดหน้าต่าง"
                onClick={onClose}
              >
                ✕
              </button>
            </div>
          </div>
          <div className="recruitRuleStrip">
            <span>
              {hasFreeStarter
                ? '🎁 ศิษย์คนแรกของสำนักรับฟรี! (คนต่อไปจ่ายเหรียญ/แก่นอสูรเพื่อสุ่ม)'
                : '✨ ฟรีเฉพาะศิษย์คนแรก · คนต่อไปจ่ายเพื่อสุ่มตามระดับพรสวรรค์ 4 ระดับ'}
            </span>
          </div>
        </div>

        <div className="cardBody recruitModalBody">
          <div className="recruitPityCard">
            <div className="recruitPityTop">
              <span>
                🎯 สะสมการันตี: <b>{pity}/{RECRUIT_PITY_IMMORTAL}</b>
              </span>
              <small>
                อีก {toRare} ครั้ง การันตี 🔵 ล้ำค่า+ · อีก {toImmortal} ครั้ง การันตี 🟡 เซียน
              </small>
            </div>
            <div className="whBar">
              <div
                className="whBarFill"
                style={{ width: `${Math.max(4, pityPct)}%`, background: '#d97706' }}
              />
            </div>
          </div>

          <div className="recruitGradeSection">
            <div className="gachaSectionHead">
              <span>ระดับพรสวรรค์ศิษย์ (4 ระดับ)</span>
              <small>ส่งผลทั้งพลังเริ่มต้นและการเติบโตทุกเลเวล</small>
            </div>

            <div className="recruitGradeGrid">
              {DISCIPLE_GRADE_ORDER.map((gradeKey) => {
                const gm = DISCIPLE_GRADE_META[gradeKey];
                const coinPct = Math.round(gm.coinRate * 100);
                const essPct = Math.round(gm.essRate * 100);
                const basePct = Math.round((gm.baseMul - 1) * 100);
                const growPct = Math.round((gm.growthMul - 1) * 100);
                return (
                  <div
                    key={gradeKey}
                    className={`recruitGradeCard r${gradeKey}`}
                    style={{ '--rc': gm.color } as CSSProperties}
                  >
                    <div className="recruitGradeHead">
                      <b style={{ color: toLightInk(gm.color, '#374151') }}>
                        {gm.icon} ระดับ{gm.name}
                      </b>
                      <span className="recruitGradeRate">
                        {coinPct > 0 ? `🪙 ${coinPct}%` : 'ตัดออก'}
                        {' · '}
                        {essPct > 0 ? `🔮 ${essPct}%` : '—'}
                      </span>
                    </div>
                    <div className="recruitGradeMulti">
                      {basePct === 0
                        ? 'พลังตั้งต้นมาตรฐาน · เติบโต ×1.00'
                        : `ตั้งต้น +${basePct}% · เติบโต/Lv +${growPct}%`}
                    </div>
                    <small className="recruitGradeDesc">{gm.desc}</small>
                  </div>
                );
              })}
            </div>
          </div>

          {lastPull && (() => {
            const gm = DISCIPLE_GRADE_META[lastPull.grade] ?? DISCIPLE_GRADE_META[0];
            return (
              <div
                className={`recruitRevealCard r${lastPull.grade}`}
                style={{ '--rc': gm.color } as CSSProperties}
              >
                <div className="recruitRevealPortrait">
                  <CharacterPortrait
                    kind="disciple"
                    disciple={lastPull.disciple}
                    ln={-1}
                    accentColor={gm.color}
                    alt={lastPull.disciple.name || 'ศิษย์ใหม่'}
                  />
                </div>
                <div className="recruitRevealBody">
                  <div className="recruitRevealTop">
                    <span
                      className="discipleGradeBadge"
                      style={{
                        color: toLightInk(gm.color, '#374151'),
                        borderColor: toLightInk(gm.color, '#94a3b8'),
                      }}
                    >
                      {gm.icon} ระดับ{gm.name}
                    </span>
                    {lastPull.hitPity && (
                      <span className="recruitPityTag">
                        {lastPull.hitPity === 'immortal' ? '✨ การันตีเซียน!' : '✨ การันตีล้ำค่า+!'}
                      </span>
                    )}
                  </div>
                  <div className="recruitRevealName" style={{ color: toLightInk(gm.color, '#111827') }}>
                    {lastPull.disciple.name}
                  </div>
                  <div className="recruitRevealStats">
                    {STAT_LABELS.map((ic, idx) => (
                      <span key={ic}>
                        {ic} {lastPull.disciple.s[idx] ?? 0}
                      </span>
                    ))}
                  </div>
                  <small className="recruitRevealEta">
                    🌀 กำลังเดินออกจากประตูมิติ ({pendingCount > 0 ? `คิวรอ ${pendingCount} คน` : `~${lastPull.waitSec}วิ`})
                  </small>
                </div>
              </div>
            );
          })()}

          {!lastPull && pendingCount > 0 && (
            <div className="recruitPendingBanner">
              ⏳ ศิษย์กำลังทยอยเดินออกจากประตูมิติ +{pendingCount} คน (~{Math.max(1, Math.ceil(pendingQ[0].remSec))} วิ)
            </div>
          )}

          {!hasOpenSlot && (
            <div className="recruitFullBanner">
              🏠 ศิษย์เต็มจำนวนสูงสุดของสำนักแล้ว ({activeCount}{pendingCount > 0 ? `+${pendingCount}` : ''}/{elCap}) — พัฒนาเลเวลสำนักเพื่อปลดล็อคช่องศิษย์เพิ่ม
            </div>
          )}
        </div>

        <div className="cardFoot gachaPinnedFoot">
          {hasFreeStarter ? (
            <button
              type="button"
              className="gachaPullBtn isMulti"
              disabled={!hasOpenSlot}
              onClick={() => handleSummon('free')}
            >
              <span className="gachaPullTitle">🎁 รับศิษย์คนแรก</span>
              <span className="gachaPullCost">ฟรี! (เฉพาะคนแรกเท่านั้น)</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                className="gachaPullBtn isSingle"
                disabled={!canCoin}
                onClick={() => handleSummon('coin')}
              >
                <span className="gachaPullTitle">🎲 สุ่มศิษย์มาตรฐาน</span>
                <span className="gachaPullCost">
                  ใช้ {RECRUIT_COIN_COST.toLocaleString('en')} 🪙 · +1 การันตี
                </span>
              </button>
              <button
                type="button"
                className="gachaPullBtn isMulti"
                disabled={!canEss}
                onClick={() => handleSummon('ess')}
              >
                <span className="gachaPullTitle">🔮 สุ่มศิษย์ปราณสูง</span>
                <span className="gachaPullCost">
                  {RECRUIT_ESS_COST.gems}🪙 + {RECRUIT_ESS_COST.es}🔮 · การันตี 🟢+ · +2 การันตี
                </span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
