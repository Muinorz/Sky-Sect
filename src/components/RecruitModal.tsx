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
import type { SkySectEngine } from '../game/engine';
import type { DiscipleData } from '../types/game';
import { toLightInk } from '../utils/hudHelpers';
import { CharacterPortrait } from './SectArtwork';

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
  const [pullSeq, setPullSeq] = useState(0);

  const pendingQ = engine.sect.getPendingRecruits();
  const pendingCount = pendingQ.length;

  const activeCount = engine.sect.el_().length;
  const elCap = Math.min(engine.world.eliteCap, engine.world.totalPopCap);
  const hasOpenSlot = activeCount + pendingCount < elCap;
  const hasFreeStarter = engine.sect.q > 0 && !engine.sect.st.freeRecruitUsed;
  const gems = Math.floor(engine.gems);
  const es = Math.floor(engine.sect.st.es);
  const pity = engine.getRecruitPity();
  const pityPct = Math.min(100, Math.round((pity / RECRUIT_PITY_IMMORTAL) * 100));
  const toRare = RECRUIT_PITY_RARE - (pity % RECRUIT_PITY_RARE) || RECRUIT_PITY_RARE;
  const toImmortal = Math.max(1, RECRUIT_PITY_IMMORTAL - pity);

  const canCoin = hasOpenSlot && gems >= RECRUIT_COIN_COST;
  const canEss = hasOpenSlot && gems >= RECRUIT_ESS_COST.gems && es >= RECRUIT_ESS_COST.es;

  const handleSummon = (mode: 'free' | 'coin' | 'ess') => {
    const res = engine.recruitDirectDisciple(mode);
    if (res) {
      setLastPull({
        disciple: res.disciple,
        grade: res.grade,
        hitPity: res.hitPity,
        waitSec: res.waitSec,
      });
      setPullSeq((s) => s + 1);
      onRefresh();
    }
  };

  return (
    <div className="ov" onClick={onClose}>
      <div className="smCard" onClick={(e) => e.stopPropagation()}>
        <div className="smHead">
          <div className="smHeadRow">
            <div className="smHeadLeft">
              <h2 className="smTitle">สุ่มศิษย์</h2>
              <span className="smMeta">
                {activeCount}
                {pendingCount > 0 ? `+${pendingCount}` : ''}/{elCap} คน · 🪙 {gems.toLocaleString('en')} · 🔮 {es.toLocaleString('en')}
              </span>
            </div>
            <button type="button" className="smClose" aria-label="ปิดหน้าต่าง" onClick={onClose}>
              ✕
            </button>
          </div>
        </div>

        <div className="smBody">
          <div className="smBox">
            <div className="smListTop">
              <span className="smListTitle">
                การันตี {pity}/{RECRUIT_PITY_IMMORTAL}
              </span>
              <span className="smMuted">
                ล้ำค่า+ อีก {toRare} · เซียน อีก {toImmortal}
              </span>
            </div>
            <div className="smProg isMd">
              <i style={{ width: `${Math.max(4, pityPct)}%` }} />
            </div>
          </div>

          <div className="smTableWrap">
            <table className="smTable" aria-label="อัตราการสุ่มระดับศิษย์">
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

          {lastPull && (() => {
            const gm = DISCIPLE_GRADE_META[lastPull.grade] ?? DISCIPLE_GRADE_META[0];
            const ink = toLightInk(gm.color, '#111827');
            return (
              <div
                key={pullSeq}
                className={`smBox isRow smSummonPop${lastPull.grade >= 2 ? ' isHighGrade' : ''}`}
                style={{ '--pop-acc': gm.color } as CSSProperties}
              >
                <div className="smSummonHalo" aria-hidden="true" />
                <div className="smSummonAvatar">
                  <CharacterPortrait
                    kind="disciple"
                    disciple={lastPull.disciple}
                    ln={-1}
                    accentColor={gm.color}
                    alt={lastPull.disciple.name || 'ศิษย์ใหม่'}
                  />
                </div>
                <div className="smListMain">
                  <div className="smListTop">
                    <span className="smListTitle" style={{ color: ink }}>
                      {gm.icon} {lastPull.disciple.name} · {gm.name}
                      {lastPull.hitPity ? ' (การันตี)' : ''}
                    </span>
                    <span className="smSummonTag">
                      ✨ ใหม่ · {pendingCount > 0 ? `คิว ${pendingCount}` : `~${lastPull.waitSec}วิ`}
                    </span>
                  </div>
                  <div className="smCosts">
                    {STAT_LABELS.map((ic, idx) => (
                      <span key={ic}>
                        {ic} {lastPull.disciple.s[idx] ?? 0}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            );
          })()}

          {!lastPull && pendingCount > 0 && (
            <div className="smNote">
              กำลังเดินทางมา +{pendingCount} คน (~{Math.max(1, Math.ceil(pendingQ[0].remSec))} วิ)
            </div>
          )}

          {!hasOpenSlot && (
            <div className="smNote smLack">
              ช่องศิษย์เต็ม ({activeCount + pendingCount}/{elCap}) — เพิ่มเลเวลสำนักเพื่อขยายช่อง
            </div>
          )}
        </div>

        <div className="smFoot">
          {hasFreeStarter ? (
            <button
              type="button"
              className="smBtn isOk"
              disabled={!hasOpenSlot}
              onClick={() => handleSummon('free')}
            >
              รับศิษย์คนแรก (ฟรี)
            </button>
          ) : (
            <>
              <button
                type="button"
                className="smBtn isInfo"
                disabled={!canCoin}
                onClick={() => handleSummon('coin')}
              >
                สุ่มเหรียญ · {RECRUIT_COIN_COST.toLocaleString('en')}🪙
              </button>
              <button
                type="button"
                className="smBtn isPri"
                disabled={!canEss}
                onClick={() => handleSummon('ess')}
              >
                สุ่มแก่น · {RECRUIT_ESS_COST.gems}🪙+{RECRUIT_ESS_COST.es}🔮
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
