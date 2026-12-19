import { useState, type CSSProperties } from 'react';
import {
  DISCIPLE_GRADE_META,
  DISCIPLE_GRADE_ORDER,
  RECRUIT_COIN_COST,
  RECRUIT_ESS_COST,
  RECRUIT_PITY_IMMORTAL,
  RECRUIT_PITY_RARE,
  type DiscipleGrade,
} from '../game/constants';
import {
  ensureDiscipleLook,
  getBustDescriptor,
  getHairStyleLabel,
} from '../game/appearance';
import { resolveDiscipleGender } from '../game/portraitStudio';
import type { SkySectEngine } from '../game/engine';
import type { RecruitCandidate } from '../types/game';
import { fmtCompactRes, toLightInk } from '../utils/hudHelpers';
import { CharacterPortrait } from './SectArtwork';

interface RecruitModalProps {
  engine: SkySectEngine;
  onRefresh: () => void;
  onClose: () => void;
}

const STAT_LABELS = [
  { icon: '❤️', label: 'ชีวิต' },
  { icon: '⚔️', label: 'โจมตี' },
  { icon: '🛡️', label: 'ป้องกัน' },
  { icon: '⚡', label: 'ว่องไว' },
  { icon: '💫', label: 'ปราณ' },
] as const;

export function RecruitModal({ engine, onRefresh, onClose }: RecruitModalProps) {
  const [rollSeq, setRollSeq] = useState(0);
  const [lastHireMsg, setLastHireMsg] = useState<string | null>(null);
  const [showRates, setShowRates] = useState(false);

  const board = engine.getRecruitBoard();
  const pendingQ = engine.sect.getPendingRecruits();
  const pendingCount = pendingQ.length;

  const activeCount = engine.sect.el_().length;
  const elCap = Math.min(engine.world.eliteCap, engine.world.totalPopCap);
  const hasOpenSlot = activeCount + pendingCount < elCap;
  const hasFreeStarter = engine.sect.q > 0 && !engine.sect.st.freeRecruitUsed;
  const freePicks = board.freePicks || 0;
  const gems = Math.floor(engine.gems);
  const es = Math.floor(engine.sect.st.es);
  const pity = engine.getRecruitPity();
  const pityPct = Math.min(100, Math.round((pity / RECRUIT_PITY_IMMORTAL) * 100));
  const toRare = RECRUIT_PITY_RARE - (pity % RECRUIT_PITY_RARE) || RECRUIT_PITY_RARE;
  const toImmortal = Math.max(1, RECRUIT_PITY_IMMORTAL - pity);

  const hasReplaceableSlot = board.pool.some((c) => !c || c.hired || !c.locked);
  const canCoinRoll = hasReplaceableSlot && gems >= RECRUIT_COIN_COST;
  const canEssRoll =
    hasReplaceableSlot && gems >= RECRUIT_ESS_COST.gems && es >= RECRUIT_ESS_COST.es;

  const handleRollPool = (mode: 'coin' | 'ess') => {
    const res = engine.refreshRecruitBoard(mode);
    if (res) {
      setRollSeq((s) => s + 1);
      setLastHireMsg(null);
      setShowRates(false);
      onRefresh();
    }
  };

  const handleToggleLock = (candidateId: string) => {
    engine.toggleRecruitLock(candidateId);
    onRefresh();
  };

  const handleHire = (cand: RecruitCandidate) => {
    const res = engine.hireRecruitCandidate(cand.id);
    if (res) {
      const gm = DISCIPLE_GRADE_META[res.grade] ?? DISCIPLE_GRADE_META[0];
      setLastHireMsg(
        `✅ รับ ${gm.icon} ${res.disciple.name} เข้าสำนัก (~${res.waitSec}วิ)`
      );
      onRefresh();
    }
  };

  const statusTone = !hasOpenSlot
    ? 'isWarn'
    : lastHireMsg
    ? 'isOk'
    : hasFreeStarter || freePicks > 0
    ? 'isReady'
    : '';

  const statusText = !hasOpenSlot
    ? `⚠️ ช่องเต็ม (${activeCount + pendingCount}/${elCap})`
    : lastHireMsg
    ? lastHireMsg
    : hasFreeStarter
    ? '🎁 เลือกศิษย์คนแรกเข้าสำนักฟรี 1 คน'
    : freePicks > 0
    ? '✨ สิทธิ์เลือกฟรี 1 คนในรอบนี้'
    : pendingCount > 0
    ? `⏳ กำลังเข้าสำนัก +${pendingCount} (~${Math.max(1, Math.ceil(pendingQ[0].remSec))}วิ)`
    : 'ล็อกเก็บได้สูงสุด 2 คนก่อนสุ่มใหม่';

  return (
    <div className="ov" onClick={onClose}>
      <div className="smCard isWide isRecruitCard" onClick={(e) => e.stopPropagation()}>
        <div className="smHead">
          <div className="smHeadRow">
            <div className="smHeadLeft">
              <h2 className="smTitle">ศาลาสุ่มศิษย์</h2>
              <span className="smMeta">
                {activeCount}
                {pendingCount > 0 ? `+${pendingCount}` : ''}/{elCap} คน · 🪙{' '}
                {fmtCompactRes(gems)} · 🔮 {fmtCompactRes(es)}
              </span>
            </div>
            <div className="smHeadRight">
              <button
                type="button"
                className={`smChipBtn isInfo${showRates ? ' on' : ''}`}
                onClick={() => setShowRates((v) => !v)}
              >
                {showRates ? '← กลับหน้าสุ่ม' : '📊 เรตสุ่ม'}
              </button>
              <button type="button" className="smClose" aria-label="ปิดหน้าต่าง" onClick={onClose}>
                ✕
              </button>
            </div>
          </div>
        </div>

        <div className="smBody isRecruitBody">
          {showRates ? (
            <div className="smRecruitRatesPanel">
              <div className="smRatesHero">
                <div className="smRatesHeroTop">
                  <div className="smRatesTitleCol">
                    <h3 className="smRatesHeading">โอกาสออกศิษย์แต่ละระดับ (เทียบ 2 ปุ่มสุ่ม)</h3>
                    <p className="smRatesSub">
                      สุ่มทีละ 3 คน · สุ่มแก่นอสูรตัดระดับสามัญทิ้ง ได้วิญญาณขึ้นไปแน่นอน
                    </p>
                  </div>
                  <div className="smRatesPityBox">
                    <span className="smRatesPityLabel">การันตีระดับเซียน</span>
                    <strong className="smRatesPityVal">
                      {pity} / {RECRUIT_PITY_IMMORTAL}
                    </strong>
                  </div>
                </div>

                <div className="smRatesHeroTrack" aria-label={`ความคืบหน้าการันตี ${pity} จาก ${RECRUIT_PITY_IMMORTAL}`}>
                  <i style={{ width: `${Math.max(4, pityPct)}%` }} />
                </div>

                <div className="smRatesSpectrumList">
                  <div className="smRatesSpecRow">
                    <span className="smRatesSpecLabel">
                      🎲 สุ่มธรรมดา <em>({RECRUIT_COIN_COST}🪙)</em>
                    </span>
                    <div className="smRatesSpecBar" role="img" aria-label="โอกาสออกเมื่อกดสุ่มธรรมดา">
                      {[...DISCIPLE_GRADE_ORDER].reverse().map((gradeKey) => {
                        const gm = DISCIPLE_GRADE_META[gradeKey];
                        const pct = Math.round(gm.coinRate * 100);
                        if (pct <= 0) return null;
                        return (
                          <span
                            key={gradeKey}
                            className="smRatesSpecSeg"
                            style={{
                              width: `${pct}%`,
                              background: gm.color,
                              color: '#1b140c',
                            }}
                            title={`${gm.name} ${pct}%`}
                          >
                            {pct >= 10 ? `${pct}%` : ''}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                  <div className="smRatesSpecRow">
                    <span className="smRatesSpecLabel">
                      🔮 สุ่มแก่นอสูร <em>({RECRUIT_ESS_COST.gems}🪙+{RECRUIT_ESS_COST.es}🔮)</em>
                    </span>
                    <div className="smRatesSpecBar" role="img" aria-label="โอกาสออกเมื่อกดสุ่มแก่นอสูร">
                      {[...DISCIPLE_GRADE_ORDER].reverse().map((gradeKey) => {
                        const gm = DISCIPLE_GRADE_META[gradeKey];
                        const pct = Math.round(gm.essRate * 100);
                        if (pct <= 0) return null;
                        return (
                          <span
                            key={gradeKey}
                            className="smRatesSpecSeg"
                            style={{
                              width: `${pct}%`,
                              background: gm.color,
                              color: '#1b140c',
                            }}
                            title={`${gm.name} ${pct}%`}
                          >
                            {pct >= 10 ? `${pct}%` : ''}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="smRatesTierGrid">
                {[...DISCIPLE_GRADE_ORDER].reverse().map((gradeKey) => {
                  const gm = DISCIPLE_GRADE_META[gradeKey];
                  const ink = toLightInk(gm.color, '#2a1d0f');
                  const coinPct = Math.round(gm.coinRate * 100);
                  const essPct = Math.round(gm.essRate * 100);
                  const basePct = Math.round((gm.baseMul - 1) * 100);
                  const growPct = Math.round((gm.growthMul - 1) * 100);
                  const rankTitles: Record<DiscipleGrade, string> = {
                    3: 'ตำนานสูงสุด',
                    2: 'อัจฉริยะหายาก',
                    1: 'พรสวรรค์เด่น',
                    0: 'ศิษย์พื้นฐาน',
                  };
                  const essRatio =
                    coinPct > 0 && essPct > coinPct
                      ? Math.round((essPct / coinPct) * 10) / 10
                      : 0;
                  return (
                    <div
                      key={gradeKey}
                      className={`smRatesTierCard${gradeKey >= 2 ? ' isRare' : ''}${
                        gradeKey === 3 ? ' isImmortal' : ''
                      }`}
                      style={{ '--tier-col': gm.color, '--tier-ink': ink } as CSSProperties}
                    >
                      <div className="smRatesTierHead">
                        <div className="smRatesTierIdentity">
                          <span className="smRatesTierEmblem" aria-hidden="true">
                            {gm.icon}
                          </span>
                          <div className="smRatesTierNameWrap">
                            <span className="smRatesTierName">{gm.name}</span>
                            <span className="smRatesTierSub">{rankTitles[gradeKey]}</span>
                          </div>
                        </div>
                        <div className="smRatesTierPower">
                          {basePct === 0 ? (
                            <span className="smRatesPowerStd">พลังมาตรฐาน</span>
                          ) : (
                            <>
                              <strong>+{basePct}% พลังตั้งต้น</strong>
                              <span>+{growPct}% เติบโต/Lv</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="smRatesTierOdds">
                        <div className="smRatesOddRow">
                          <span className="smRatesOddMode">🎲 สุ่มธรรมดา</span>
                          <div className="smRatesOddTrack">
                            <i style={{ width: `${coinPct}%` }} />
                          </div>
                          <strong className="smRatesOddPct">{coinPct}%</strong>
                        </div>
                        <div className="smRatesOddRow">
                          <span className="smRatesOddMode">🔮 สุ่มแก่นอสูร</span>
                          <div className="smRatesOddTrack">
                            <i style={{ width: `${essPct}%` }} />
                          </div>
                          <strong className={`smRatesOddPct${essPct > 0 ? '' : ' isZero'}`}>
                            {essPct > 0 ? `${essPct}%` : '0%'}
                            {essRatio >= 2 && <em> ×{essRatio}</em>}
                          </strong>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="smRatesRules">
                <span>
                  🔵 การันตี <b>ล้ำค่า+</b> ทุก {RECRUIT_PITY_RARE} ครั้ง (อีก {toRare})
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  🟡 การันตี <b>เซียน</b> ครบ {RECRUIT_PITY_IMMORTAL} ครั้ง (อีก {toImmortal})
                </span>
                <span aria-hidden="true">·</span>
                <span>🔒 ล็อกเก็บศิษย์ได้สูงสุด 2 คน</span>
              </div>
            </div>
          ) : (
            <>
              <div className={`smRecruitBar ${statusTone}`}>
                <div className="smRecruitPityBlock">
                  <div className="smRecruitPityTop">
                    <span className="smRecruitPityMain">
                      🎯 การันตีเซียน <b>{pity}/{RECRUIT_PITY_IMMORTAL}</b>
                    </span>
                    <span className="smRecruitPityHint">
                      ล้ำค่า+ อีก {toRare} · เซียน อีก {toImmortal}
                    </span>
                  </div>
                  <div className="smRecruitTrack">
                    <i style={{ width: `${Math.max(4, pityPct)}%` }} />
                  </div>
                </div>
                <div className={`smRecruitStatus ${statusTone}`}>{statusText}</div>
              </div>

              <div key={rollSeq} className="smRecruitGrid" aria-label="ศิษย์ที่สุ่มได้ 3 คน">
                {board.pool.slice(0, 3).map((cand) => {
                  const grade = Math.max(0, Math.min(3, cand.d.r ?? 0)) as DiscipleGrade;
                  const gm = DISCIPLE_GRADE_META[grade] ?? DISCIPLE_GRADE_META[0];
                  const gradeInk = toLightInk(gm.color, '#2a1d0f');
                  const bonusPct = Math.round((gm.baseMul - 1) * 100);
                  const costInfo = engine.getRecruitHireCost(cand);
                  const cp = Math.round(engine.sect.cp(cand.d));
                  const gender = resolveDiscipleGender(cand.d);
                  if (cand.d.g !== gender) cand.d.g = gender;
                  const look = ensureDiscipleLook(cand.d);
                  const isFemale = gender === 1;
                  const hairLabel = getHairStyleLabel(gender, look.hairStyle);
                  const lookDesc = isFemale
                    ? `หญิง · ${hairLabel} · ${getBustDescriptor(look.bustScale)}`
                    : `ชาย · ${hairLabel}`;
                  const maxStatVal = Math.max(...cand.d.s.slice(0, 5).map((v) => v ?? 0));
                  const canPick =
                    !cand.hired &&
                    hasOpenSlot &&
                    (costInfo.type !== 'coin' || gems >= costInfo.cost);
                  const pickLabel = cand.hired
                    ? '✓ รับแล้ว'
                    : costInfo.type === 'queue' || costInfo.type === 'freeGrade'
                    ? '🎁 รับฟรี'
                    : costInfo.type === 'freePick'
                    ? '✨ รับฟรี'
                    : `🪙 รับเพิ่ม (${costInfo.cost})`;

                  return (
                    <div
                      key={cand.id}
                      className={`smRecruitCard${cand.hired ? ' isHired' : ''}${
                        cand.locked ? ' isLocked' : ''
                      }${grade >= 2 ? ' isHighGrade' : ''}${grade === 3 ? ' isImmortal' : ''}`}
                      style={{ '--rec-acc': gm.color, '--rec-ink': gradeInk } as CSSProperties}
                    >
                      <div className="smRecruitCardHead">
                        <div className="smRecruitGradeGroup">
                          <span className="smRecruitGradeTag" style={{ color: gradeInk }}>
                            {gm.icon} {gm.name}
                          </span>
                          {bonusPct > 0 && (
                            <span className="smRecruitGradeBonus">+{bonusPct}%</span>
                          )}
                        </div>
                        <button
                          type="button"
                          className={`smRecruitLock${cand.locked ? ' on' : ''}`}
                          disabled={cand.hired}
                          title={cand.locked ? 'ปลดล็อกช่องนี้' : 'ล็อกเก็บไว้ไม่ให้ถูกรีใหม่'}
                          aria-label={cand.locked ? 'ปลดล็อกช่องนี้' : 'ล็อกเก็บไว้ไม่ให้ถูกรีใหม่'}
                          onClick={() => handleToggleLock(cand.id)}
                        >
                          {cand.hired ? '✓' : cand.locked ? '🔒 ล็อก' : '🔓'}
                        </button>
                      </div>

                      <div className="smRecruitPortrait">
                        <span className="smRecruitStagePedestal" aria-hidden="true" />
                        <CharacterPortrait
                          kind="disciple"
                          disciple={cand.d}
                          ln={-1}
                          fullBody
                          accentColor={gm.color}
                          alt={cand.d.name || 'ผู้สมัครศิษย์'}
                        />
                      </div>

                      <div className="smRecruitInfo">
                        <div className="smRecruitIdentity">
                          <div className="smRecruitNameRow">
                            <span className="smRecruitName" style={{ color: gradeInk }}>
                              {cand.d.name || 'ศิษย์ใหม่'}
                            </span>
                            <span className="smRecruitCp">
                              💥 <b>{fmtCompactRes(cp)}</b>
                            </span>
                          </div>
                          <div className="smRecruitLook" title={lookDesc}>
                            {lookDesc}
                          </div>
                        </div>

                        <div className="smRecruitStats">
                          {STAT_LABELS.map((stMeta, idx) => {
                            const val = cand.d.s[idx] ?? 0;
                            const isTop = val > 0 && val === maxStatVal;
                            return (
                              <div
                                key={stMeta.label}
                                className={`smRecruitStat${isTop ? ' isTop' : ''}`}
                                title={`${stMeta.label}: ${val}`}
                              >
                                <span>{stMeta.icon}</span>
                                <b>{val}</b>
                              </div>
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          className={`smBtn isXs smRecruitPickBtn ${
                            cand.hired
                              ? 'isInfoSoft'
                              : costInfo.type !== 'coin'
                              ? 'isOk'
                              : 'isPri'
                          }`}
                          disabled={!canPick}
                          onClick={() => handleHire(cand)}
                        >
                          {pickLabel}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <div className="smFoot">
          <button
            type="button"
            className="smBtn isInfo"
            disabled={!canCoinRoll}
            onClick={() => handleRollPool('coin')}
          >
            🎲 สุ่มธรรมดา · {RECRUIT_COIN_COST.toLocaleString('en')}🪙
          </button>
          <button
            type="button"
            className="smBtn isPri"
            disabled={!canEssRoll}
            onClick={() => handleRollPool('ess')}
          >
            🔮 สุ่มแก่นอสูร · {RECRUIT_ESS_COST.gems}🪙+{RECRUIT_ESS_COST.es}🔮
          </button>
          <button type="button" className="smBtn isFit" onClick={onClose}>
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
}
