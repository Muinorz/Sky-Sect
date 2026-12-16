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
              <div className="smListTop">
                <span className="smListTitle">📊 อัตราการสุ่ม &amp; โบนัสพลังศิษย์</span>
                <span className="smMeta">การันตี {pity}/{RECRUIT_PITY_IMMORTAL}</span>
              </div>
              <div className="smTableWrap">
                <table className="smTable isTight" aria-label="อัตราการสุ่มระดับศิษย์">
                  <colgroup>
                    <col style={{ width: '28%' }} />
                    <col style={{ width: '16%' }} />
                    <col style={{ width: '16%' }} />
                    <col style={{ width: '40%' }} />
                  </colgroup>
                  <thead>
                    <tr>
                      <th>ระดับ</th>
                      <th className="isC">🪙 เหรียญ</th>
                      <th className="isC">🔮 แก่น</th>
                      <th className="isR">โบนัสพลัง</th>
                    </tr>
                  </thead>
                  <tbody>
                    {DISCIPLE_GRADE_ORDER.map((gradeKey) => {
                      const gm = DISCIPLE_GRADE_META[gradeKey];
                      const coinPct = Math.round(gm.coinRate * 100);
                      const essPct = Math.round(gm.essRate * 100);
                      const basePct = Math.round((gm.baseMul - 1) * 100);
                      const growPct = Math.round((gm.growthMul - 1) * 100);
                      return (
                        <tr key={gradeKey}>
                          <td style={{ fontWeight: 700, color: toLightInk(gm.color, '#374151') }}>
                            {gm.icon} {gm.name}
                          </td>
                          <td className="isC smMuted">{coinPct > 0 ? `${coinPct}%` : '—'}</td>
                          <td className="isC smMuted">{essPct > 0 ? `${essPct}%` : '—'}</td>
                          <td className="isR smMuted">
                            {basePct === 0 ? 'มาตรฐาน' : `ต้น +${basePct}% · โต +${growPct}%`}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="smNote">
                🎯 การันตีระดับ <b>ล้ำค่า+</b> ทุก {RECRUIT_PITY_RARE} ครั้ง (อีก {toRare} ครั้ง) และระดับ{' '}
                <b>เซียน</b> เมื่อครบ {RECRUIT_PITY_IMMORTAL} ครั้ง (อีก {toImmortal} ครั้ง)
              </div>
            </div>
          ) : (
            <>
              <div className={`smRecruitBar ${statusTone}`}>
                <div className="smRecruitPityBlock">
                  <div className="smRecruitPityTop">
                    <span>
                      🎯 การันตี <b>{pity}/{RECRUIT_PITY_IMMORTAL}</b>
                    </span>
                    <span className="smMuted">
                      ล้ำค่า+ อีก {toRare} · เซียน อีก {toImmortal}
                    </span>
                  </div>
                  <div className="smProg">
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
                  const costInfo = engine.getRecruitHireCost(cand);
                  const cp = Math.round(engine.sect.cp(cand.d));
                  const look = ensureDiscipleLook(cand.d);
                  const isFemale = Boolean(cand.d.g);
                  const hairLabel = getHairStyleLabel(isFemale ? 1 : 0, look.hairStyle);
                  const lookDesc = isFemale
                    ? `หญิง · ${hairLabel} · ${getBustDescriptor(look.bustScale)}`
                    : `ชาย · ${hairLabel}`;
                  const canPick =
                    !cand.hired &&
                    hasOpenSlot &&
                    (costInfo.type !== 'coin' || gems >= costInfo.cost);
                  const pickLabel = cand.hired
                    ? '✓ รับแล้ว'
                    : costInfo.type === 'queue'
                    ? '🎁 รับฟรี'
                    : costInfo.type === 'freePick'
                    ? '✨ รับฟรี'
                    : `🪙 รับเพิ่ม (${costInfo.cost})`;

                  return (
                    <div
                      key={cand.id}
                      className={`smRecruitCard${cand.hired ? ' isHired' : ''}${
                        cand.locked ? ' isLocked' : ''
                      }${grade >= 2 ? ' isHighGrade' : ''}`}
                      style={{ '--rec-acc': gm.color } as CSSProperties}
                    >
                      <div className="smRecruitPortrait">
                        <CharacterPortrait
                          kind="disciple"
                          disciple={cand.d}
                          ln={-1}
                          fullBody
                          accentColor={gm.color}
                          alt={cand.d.name || 'ผู้สมัครศิษย์'}
                        />
                        <span className="smRecruitGradeTag" style={{ color: gradeInk }}>
                          {gm.icon} {gm.name}
                        </span>
                        <button
                          type="button"
                          className={`smRecruitLock${cand.locked ? ' on' : ''}`}
                          disabled={cand.hired}
                          title={cand.locked ? 'ปลดล็อกช่องนี้' : 'ล็อกเก็บไว้ไม่ให้ถูกรีใหม่'}
                          onClick={() => handleToggleLock(cand.id)}
                        >
                          {cand.hired ? '✓' : cand.locked ? '🔒' : '🔓'}
                        </button>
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
                          {STAT_LABELS.map((stMeta, idx) => (
                            <div key={stMeta.label} className="smRecruitStat" title={stMeta.label}>
                              <span>{stMeta.icon}</span>
                              <b>{cand.d.s[idx] ?? 0}</b>
                            </div>
                          ))}
                        </div>

                        <button
                          type="button"
                          className={`smBtn isXs smRecruitPickBtn ${
                            cand.hired
                              ? 'isInfoSoft'
                              : costInfo.type !== 'coin'
                              ? 'isOk'
                              : 'isInfo'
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
            🎲 สุ่มใหม่ · {RECRUIT_COIN_COST.toLocaleString('en')}🪙
          </button>
          <button
            type="button"
            className="smBtn isPri"
            disabled={!canEssRoll}
            onClick={() => handleRollPool('ess')}
          >
            🔮 ปราณสูง · {RECRUIT_ESS_COST.gems}🪙+{RECRUIT_ESS_COST.es}🔮
          </button>
          <button type="button" className="smBtn isFit" onClick={onClose}>
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
}
