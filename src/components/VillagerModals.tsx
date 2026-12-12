import { useEffect, useState } from 'react';
import {
  WORKER_CRAFTS,
  WORKER_PROF_RANKS,
  WORKER_SPECIALTIES,
  getVillagerFaceEmoji,
  getWorkerCraftNextThreshold,
  getWorkerCraftRank,
} from '../game/constants';
import type { SkySectEngine } from '../game/engine';
import type { VillagerEntity } from '../types/game';

export interface FatigueDisplayInfo {
  stam: number;
  maxSt: number;
  energyPct: number;
  fatiguePct: number;
  isResting: boolean;
  isTired: boolean;
  isManualRest: boolean;
  isLowStamSlow: boolean;
  stateLabel: string;
  badgeClass: string;
  barClass: string;
}

export function getWorkerFatigueInfo(v: VillagerEntity): FatigueDisplayInfo {
  const maxSt = Math.max(40, v.maxStamina || 100);
  const stam = Math.max(0, Math.min(maxSt, v.stamina ?? maxSt));
  const energyPct = Math.round((stam / maxSt) * 100);
  const fatiguePct = Math.max(0, Math.min(100, 100 - energyPct));
  const isResting = Boolean(v.br && v.br.k >= 0);
  const isManualRest = Boolean(v.manualRest);
  const isTired = Boolean(v.tired || isManualRest);
  const isLowStamSlow = energyPct <= 25 && !isTired;

  let stateLabel = '⚡ พร้อมทำงาน';
  let badgeClass = 'isWork';
  let barClass = '';

  if (isManualRest) {
    stateLabel = '⏸️ สั่งพัก';
    badgeClass = 'isRest';
    barClass = 'isRest';
  } else if (isResting && v.tired) {
    stateLabel = '💤 พักฟื้น';
    badgeClass = 'isRest';
    barClass = 'isRest';
  } else if (v.tired) {
    stateLabel = '😮‍💨 เหนื่อยล้า';
    badgeClass = 'isHigh';
    barClass = 'isHigh';
  } else if (isResting) {
    stateLabel = '🍵 จิบชาพัก';
    badgeClass = 'isRest';
    barClass = 'isRest';
  } else if (energyPct <= 25) {
    stateLabel = '💦 อ่อนล้า -20%';
    badgeClass = 'isHigh';
    barClass = 'isHigh';
  } else if (energyPct <= 55) {
    stateLabel = '🔨 กำลังลุย';
    badgeClass = 'isMid';
    barClass = 'isMid';
  } else if (v.job || v.carry || v.task) {
    stateLabel = '⚡ ขยันขันแข็ง';
    badgeClass = 'isWork';
  }

  return {
    stam,
    maxSt,
    energyPct,
    fatiguePct,
    isResting,
    isTired,
    isManualRest,
    isLowStamSlow,
    stateLabel,
    badgeClass,
    barClass,
  };
}

export function getCarryLabel(v: VillagerEntity): string {
  if (!v.carry) return 'มือเปล่า (ไม่มีของที่ถือ)';
  if (v.carry.t === 2) return '🌾 พืชผักสมุนไพร';
  if (v.carry.t === 1) return '🪨 ศิลาปราณ';
  if (v.carry.t === 3) return '🟤 ดินวิญญาณ';
  if (v.carry.t === 4) return '💧 น้ำวิญญาณ';
  return '🪵 ไม้ทิพย์';
}

type VillagerCardTab = 'stats' | 'crafts' | 'storage';

interface VillagerDetailModalProps {
  engine: SkySectEngine;
  vsIdx: number;
  onBackToRoster: () => void;
  onOpenBuildings: () => void;
  onRefresh: () => void;
  onClose: () => void;
}

export function VillagerDetailModal({
  engine,
  vsIdx,
  onBackToRoster,
  onOpenBuildings,
  onRefresh,
  onClose,
}: VillagerDetailModalProps) {
  const [tab, setTab] = useState<VillagerCardTab>('stats');
  const [, setTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 350);
    return () => window.clearInterval(id);
  }, []);

  const v = engine.world.vs[vsIdx];
  if (!v) return null;

  const ws = engine.world.ensureWorkerStats(v);
  const meta = engine.sect.getActorMeta(v);
  const specId = ws.specialty || 'novice';
  const specInfo = WORKER_SPECIALTIES[specId];
  const specRank = WORKER_PROF_RANKS[ws.specialtyLv || 0] || WORKER_PROF_RANKS[0];
  const fat = getWorkerFatigueInfo(v);
  const spdMult = fat.isLowStamSlow ? 0.8 : 1;
  const workerCount = engine.world.vs.filter((q) => q.wk).length;
  const workerNumber =
    engine.world.vs.slice(0, vsIdx + 1).filter((q) => q.wk).length || 1;
  const carryLabel = getCarryLabel(v);
  const capR = engine.world.capR;
  const whItems = [
    { icon: '🪵', lbl: 'ไม้', val: Math.floor(engine.world.wood), cap: capR },
    { icon: '🪨', lbl: 'หิน', val: Math.floor(engine.world.stone), cap: capR },
    { icon: '🟤', lbl: 'ดิน', val: Math.floor(engine.world.dirt), cap: capR },
    { icon: '💧', lbl: 'น้ำ', val: Math.floor(engine.world.water), cap: capR },
    { icon: '🌾', lbl: 'เสบียง', val: Math.floor(engine.world.food), cap: null as number | null },
  ];

  // Top craft progress for the second vital bar (matches EXP bar on Disciple card)
  const topCraft =
    WORKER_CRAFTS.find((c) => c.key === specId) ||
    WORKER_CRAFTS.slice().sort((a, b) => (ws[b.expField] ?? 0) - (ws[a.expField] ?? 0))[0];
  const topExp = ws[topCraft.expField] ?? 0;
  const topRank = getWorkerCraftRank(topExp);
  const topNextMin = getWorkerCraftNextThreshold(topExp);
  const topPct = topNextMin
    ? Math.max(4, Math.min(100, Math.round(((topExp - topRank.minExp) / (topNextMin - topRank.minExp)) * 100)))
    : 100;

  const energyFillColor =
    fat.energyPct <= 25
      ? 'linear-gradient(90deg, #d9534f, #ff8f7a)'
      : fat.energyPct <= 55
      ? 'linear-gradient(90deg, #d99b26, #ffd46a)'
      : 'linear-gradient(90deg, #2ecc71, #6bf5a5)';

  const fmtSign = (val: number, unit = '%') => {
    const num = unit === '%' ? Math.round(val * 100) : Math.round(val);
    if (num > 0) return `+${num}${unit}`;
    if (num < 0) return `${num}${unit}`;
    return `0${unit}`;
  };

  const statRows = [
    {
      label: '🧺 เก็บเร็ว',
      total: `${Math.round(ws.gatherSpd * spdMult * 100)}%`,
      base: `${Math.round((ws.baseGatherSpd ?? 1) * 100)}%`,
      train: fmtSign(ws.trainGather ?? 0),
      fatigue: fat.isLowStamSlow ? '-20%' : '—',
    },
    {
      label: '🔨 สร้างเร็ว',
      total: `${Math.round(ws.buildSpd * spdMult * 100)}%`,
      base: `${Math.round((ws.baseBuildSpd ?? 1) * 100)}%`,
      train: fmtSign(ws.trainBuild ?? 0),
      fatigue: fat.isLowStamSlow ? '-20%' : '—',
    },
    {
      label: '💨 เดินเร็ว',
      total: `${Math.round(ws.moveSpd * spdMult * 100)}%`,
      base: `${Math.round((ws.baseMoveSpd ?? 1) * 100)}%`,
      train: fmtSign(ws.trainMove ?? 0),
      fatigue: fat.isLowStamSlow ? '-20%' : '—',
    },
    {
      label: '🪨 ความอึด',
      total: `${Math.round(ws.endurance * 100)}%`,
      base: `${Math.round((ws.baseEndurance ?? 1) * 100)}%`,
      train: fmtSign(ws.trainEndurance ?? 0),
      fatigue: '—',
    },
    {
      label: '📦 แบกเพิ่ม',
      total: `+${ws.yieldBonus}`,
      base: `+${ws.baseYield ?? 0}`,
      train: (ws.trainYield ?? 0) > 0 ? `+${ws.trainYield}` : '0',
      fatigue: '—',
    },
  ];

  const cardStats = [
    { label: '🧺 เก็บเร็ว', val: `${Math.round(ws.gatherSpd * spdMult * 100)}%` },
    { label: '🔨 สร้างเร็ว', val: `${Math.round(ws.buildSpd * spdMult * 100)}%` },
    { label: '💨 เดินเร็ว', val: `${Math.round(ws.moveSpd * spdMult * 100)}%` },
    { label: '🪨 ความอึด', val: `${Math.round(ws.endurance * 100)}%` },
    { label: '📦 แบกเพิ่ม', val: `+${ws.yieldBonus}` },
    { label: '🚚 ส่งของ', val: `${ws.trips} รอบ` },
  ];

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady cardDetail" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead">
          <div className="detailHeadTop">
            <h2 style={{ margin: 0 }}>
              {getVillagerFaceEmoji(v.profile, meta.name)} {meta.name}{' '}
              <span style={{ fontSize: 11, opacity: 0.72 }}>#{workerNumber}</span>
            </h2>
            <div className="detailHeadBadges">
              <span className="detailRoleBadge isVillager">👷 ชาวบ้าน</span>
              <span className={`workerStatePill ${fat.badgeClass}`}>{fat.stateLabel}</span>
            </div>
          </div>

          <div className="dhd">
            <span className="drb" style={{ color: specInfo.color }}>
              {specInfo.icon} {specInfo.fullName}
              {specId !== 'novice' ? ` (${specRank.title})` : ''}
            </span>
            <span className="drb" style={{ color: '#ffe28a' }}>
              {ws.traitIcon} {ws.trait}
            </span>
            <span className="drb" style={{ color: '#e9d6b0' }}>
              👷 กำลังคน {workerCount}/{engine.world.workCap}
            </span>
          </div>

          <div className="detailVitals">
            <div className="vitalBarBox">
              <div className="vitalBarTop">
                <span>⚡ กำลังกาย</span>
                <b>
                  {Math.round(fat.stam)}/{Math.round(fat.maxSt)} ({fat.energyPct}%)
                </b>
              </div>
              <div className="vitalTrack hp">
                <i style={{ width: `${fat.energyPct}%`, background: energyFillColor }} />
              </div>
            </div>
            <div className="vitalBarBox">
              <div className="vitalBarTop">
                <span>
                  {topCraft.icon} {topCraft.shortLabel}
                </span>
                <b>
                  {topNextMin ? `${topRank.title} · ${topExp}/${topNextMin}` : `${topRank.title} (สูงสุด)`}
                </b>
              </div>
              <div className="vitalTrack xp">
                <i style={{ width: `${topPct}%` }} />
              </div>
            </div>
          </div>

          <div className="cardActivity">📍 {meta.activity}</div>

          {meta.progress && (
            <div className="actTimerBox">
              <div className="actTimerHead">
                <span>⏱️ {meta.progress.label}</span>
                <span>
                  {meta.progress.pct}%
                  {meta.progress.remSec != null && meta.progress.remSec > 0
                    ? ` · เหลือ ${Math.max(1, Math.ceil(meta.progress.remSec))} วิ`
                    : ''}
                </span>
              </div>
              <div className="actTimerTrack">
                <div
                  className="actTimerFill"
                  style={{
                    width: `${Math.max(3, Math.min(100, meta.progress.pct))}%`,
                    background: meta.progress.color,
                  }}
                />
              </div>
            </div>
          )}

          <div className="tabs detailTabs" role="tablist" aria-label="หมวดข้อมูลชาวบ้าน">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'stats'}
              className={tab === 'stats' ? 'on' : ''}
              onClick={() => setTab('stats')}
            >
              📊 ค่าพลัง
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'crafts'}
              className={tab === 'crafts' ? 'on' : ''}
              onClick={() => setTab('crafts')}
            >
              🎒 ความชำนาญ (4)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'storage'}
              className={tab === 'storage' ? 'on' : ''}
              onClick={() => setTab('storage')}
            >
              📦 ของถือ &amp; คลัง
            </button>
          </div>
        </div>

        <div className="cardBody detailCardBody">
          {tab === 'stats' && (
            <>
              <div className="cardSection">
                <div className="cardSecHead">
                  <span>⚡ ค่าพลังทำงาน</span>
                  <span className="cardSecMeta">
                    {fat.isLowStamSlow
                      ? '⚠️ เหนื่อยจัด (-20% ความเร็ว)'
                      : `ส่ง ${ws.trips} · เก็บ ${ws.gathered} · สร้าง ${ws.built}`}
                  </span>
                </div>
                <div className="sg" style={{ margin: 0 }}>
                  {cardStats.map((st) => (
                    <div key={st.label}>
                      <span>{st.label}</span>
                      <b>{st.val}</b>
                    </div>
                  ))}
                </div>
              </div>

              <div className="cardSection">
                <div className="cardSecHead">
                  <span>✨ คุณสมบัติประจำตัว</span>
                  <span className="cardSecMeta" style={{ color: specInfo.color }}>
                    {specInfo.icon} {specInfo.name}
                  </span>
                </div>
                <div className="traitPairGrid">
                  <div className="traitBox">
                    <span className="kvKey">
                      {ws.traitIcon} {ws.trait}
                    </span>
                    <span className="traitVal">{ws.traitDesc}</span>
                  </div>
                  <div className="traitBox">
                    <span className="kvKey">🎒 {specInfo.packName}</span>
                    <span className="traitVal">{specInfo.packDesc}</span>
                  </div>
                </div>
                <div className="kvRow" style={{ marginTop: 4 }}>
                  <span className="kvKey">😮‍💨 พักฟื้น ({fat.fatiguePct}% ล้า)</span>
                  <span className="kvVal">
                    {fat.isManualRest
                      ? 'กำลังพักตามคำสั่งเจ้าสำนัก'
                      : fat.isTired
                      ? 'กำลังฟื้นแรงที่โรงน้ำชา (กลับลุยเมื่อถึง 92%)'
                      : 'ช่วยงานทุกอย่างในสำนัก และพักอัตโนมัติเมื่อล้า 100%'}
                  </span>
                </div>
              </div>
            </>
          )}

          {tab === 'crafts' && (
            <>
              <div className="cardSection">
                <div className="cardSecHead">
                  <span>🎒 กระเป๋าเครื่องมือหลัง &amp; ความชำนาญ</span>
                  <span className="cardSecMeta" style={{ color: specRank.color }}>
                    {specId === 'novice' ? 'ฝึกหัด' : `ขั้น ${specRank.lv} · ${specRank.title}`}
                  </span>
                </div>

                <div className="workerPackBanner">
                  <div className="workerPackTop">
                    <b>
                      {specInfo.icon} {specInfo.packName}
                    </b>
                    <span>{specInfo.packDesc}</span>
                  </div>
                  <small>{specInfo.desc}</small>
                </div>

                <div className="workerCraftGrid">
                  {WORKER_CRAFTS.map((c) => {
                    const exp = ws[c.expField] ?? 0;
                    const rank = getWorkerCraftRank(exp);
                    const nextMin = getWorkerCraftNextThreshold(exp);
                    const prevMin = rank.minExp;
                    const pct = nextMin
                      ? Math.max(4, Math.min(100, Math.round(((exp - prevMin) / (nextMin - prevMin)) * 100)))
                      : 100;
                    const isActiveSpec = specId === c.key;
                    return (
                      <div key={c.key} className={`workerCraftCard${isActiveSpec ? ' isActive' : ''}`}>
                        <div className="workerCraftHead">
                          <span>
                            {c.icon} {c.label}
                          </span>
                          <b style={{ color: rank.color }}>{rank.title}</b>
                        </div>
                        <div className="workerCraftBarTrack">
                          <div
                            className="workerCraftBarFill"
                            style={{ width: `${pct}%`, background: c.color }}
                          />
                        </div>
                        <div className="workerCraftFoot">
                          <span>{nextMin ? `${exp}/${nextMin} แต้ม` : `${exp} แต้ม (สูงสุด)`}</span>
                          <span>{rank.spdBonus > 0 ? `ไว +${Math.round(rank.spdBonus * 100)}%` : c.hint}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="cardSection">
                <div className="cardSecHead">
                  <span>📈 รายละเอียดโบนัสค่าพลัง</span>
                  <span className="cardSecMeta">พื้นฐาน + ฝึกทำบ่อย</span>
                </div>
                <div className="workerStatBreak">
                  <div className="wsbHead">
                    <span>ค่าพลัง</span>
                    <span>รวม</span>
                    <span>พื้นฐาน</span>
                    <span>ฝึกทำบ่อย</span>
                    <span>ล้า</span>
                  </div>
                  {statRows.map((row) => (
                    <div key={row.label} className="wsbRow">
                      <span>{row.label}</span>
                      <b>{row.total}</b>
                      <span>{row.base}</span>
                      <span className={row.train.startsWith('+') ? 'isPos' : ''}>{row.train}</span>
                      <span className={row.fatigue !== '—' ? 'isNeg' : ''}>{row.fatigue}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === 'storage' && (
            <>
              <div className="cardSection">
                <div className="cardSecHead">
                  <span>🎒 สิ่งของที่ถือ &amp; ผลงาน</span>
                  <span className="cardSecMeta">ส่งแล้ว {ws.trips} รอบ</span>
                </div>
                <div className="kvList">
                  <div className="kvRow">
                    <span className="kvKey">🎒 สิ่งของที่ถือ</span>
                    <span className="kvVal">{carryLabel}</span>
                  </div>
                  <div className="kvRow">
                    <span className="kvKey">🏅 สถิติการทำงาน</span>
                    <span className="kvVal">
                      เก็บ {ws.gathered} ครั้ง · ก่อสร้าง {ws.built} ครั้ง · ส่ง {ws.trips} รอบ
                    </span>
                  </div>
                </div>
              </div>

              <div className="cardSection">
                <div className="cardSecHead">
                  <span>📦 คลังทรัพยากรสำนัก</span>
                  <span className="cardSecMeta">ความจุ {capR}</span>
                </div>
                <div className="whMiniGrid">
                  {whItems.map((w) => (
                    <div key={w.lbl} className="whMiniChip">
                      <span>
                        {w.icon} {w.lbl}
                      </span>
                      <b>
                        {w.val}
                        {w.cap != null && <small>/{w.cap}</small>}
                      </b>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="cardFoot">
          <button
            type="button"
            className={`btn sm${fat.isManualRest ? '' : ' sec'}`}
            onClick={() => {
              engine.toggleVillagerRest(vsIdx);
              onRefresh();
            }}
          >
            {fat.isManualRest ? '▶️ กลับไปทำงาน' : '💤 สั่งพักผ่อน'}
          </button>
          <button
            type="button"
            className="btn sec sm"
            onClick={() => {
              engine.viewDiscipleInScene(vsIdx);
              onClose();
            }}
          >
            👁️ ดู 3D
          </button>
          <button type="button" className="btn sec sm" onClick={onOpenBuildings}>
            🏗️ ตึกสำนัก
          </button>
          <button type="button" className="btn sec sm" onClick={onBackToRoster}>
            ◀ ทำเนียบ
          </button>
          <button type="button" className="btn sec sm" onClick={onClose}>
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
}
