import { useEffect, useState, type CSSProperties } from 'react';
import {
  WORKER_CRAFTS,
  WORKER_PROF_RANKS,
  WORKER_RANK_COSTS,
  WORKER_RANK_TIERS,
  WORKER_SPECIALTIES,
  WORKER_TRAIN_CRAFT,
  WORKER_TRAITS,
  WORKER_TRAIT_COST,
  getWorkerCraftNextThreshold,
  getWorkerCraftRank,
  getWorkerTraitIndexByName,
} from '../game/constants';
import type { SkySectEngine } from '../game/engine';
import type { VillagerEntity } from '../types/game';
import { CharacterPortrait } from './SectArtwork';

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
  const wRank = Math.max(0, Math.min(3, ws.rank ?? 0)) as 0 | 1 | 2 | 3;
  const wRankInfo = WORKER_RANK_TIERS[wRank];
  const activeTraitIdx = ws.traitIdx ?? getWorkerTraitIndexByName(ws.trait);
  const gems = Math.floor(engine.gems);
  const food = Math.floor(engine.world.food);
  const matEs = Math.floor(engine.sect.st.es);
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

  const restStatusText = fat.isManualRest
    ? 'กำลังพักตามคำสั่งเจ้าสำนัก เพื่อฟื้นฟูกำลังกายอย่างรวดเร็ว'
    : fat.isTired
    ? 'กำลังฟื้นแรงที่โรงน้ำชา และจะกลับไปทำงานอัตโนมัติเมื่อกำลังกายฟื้นถึง 92%'
    : 'ช่วยงานทุกอย่างในสำนักได้ไม่จำกัดสาย และจะเดินไปพักที่โรงน้ำชาอัตโนมัติเมื่อล้า 100%';

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardCompact cardDetail isProfile" onClick={(e) => e.stopPropagation()}>
        {/* Profile Header Banner */}
        <div className="cardHead profileHead">
          <div className="profileTopRow">
            <div className="profileIdentLeft">
              <div className="profileAvatar" style={{ '--rc': specInfo.color } as CSSProperties}>
                <CharacterPortrait
                  kind="villager"
                  villager={v}
                  villagerIdx={vsIdx}
                  accentColor={specInfo.color}
                  alt={meta.name}
                />
                <span className="profileAvatarLv">{specId === 'novice' ? 'ทั่วไป' : specRank.title}</span>
              </div>
              <div className="profileIdentMeta">
                <div className="profileNameRow">
                  <h2 style={{ margin: 0 }}>
                    {meta.name} <span className="profileIdNum">#{workerNumber}</span>
                  </h2>
                  <span className="detailRoleBadge isVillager">👷 ชาวบ้าน</span>
                  <span className={`workerStatePill profileStBadge ${fat.badgeClass}`}>{fat.stateLabel}</span>
                </div>
                <div className="profileSubBadges">
                  <span className="drb" style={{ color: wRankInfo.c }}>
                    {wRankInfo.i} {wRankInfo.n}
                  </span>
                  <span className="drb" style={{ color: specInfo.color }}>
                    {specInfo.icon} {specInfo.fullName}
                  </span>
                  <span className="drb" style={{ color: '#ffe28a' }}>
                    {ws.traitIcon} {ws.trait}
                  </span>
                  <span className="drb" style={{ color: '#e9d6b0' }}>
                    👷 กำลังคน {workerCount}/{engine.world.workCap}
                  </span>
                </div>
              </div>
            </div>

            <div className="profileCpBox">
              <span className="profileCpLbl">ส่งของ</span>
              <b className="profileCpVal">📦 {ws.trips} รอบ</b>
            </div>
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

          <div className="cardActivity">
            <span>📍 สถานะปัจจุบัน: {meta.activity}</span>
            {meta.progress && (
              <span className="cardActivityTimer" style={{ color: meta.progress.color }}>
                ⏱️ {meta.progress.label} {meta.progress.pct}%
                {meta.progress.remSec != null && meta.progress.remSec > 0
                  ? ` · เหลือ ${Math.max(1, Math.ceil(meta.progress.remSec))} วิ`
                  : ''}
              </span>
            )}
          </div>
        </div>

        {/* 2-Column Complete Villager Profile */}
        <div className="cardBody profileBody">
          <div className="profileGrid">
            {/* Left Column: Detailed Work Stats Table & Trait/Pack/Fatigue */}
            <div className="profileCol">
              <div className="cardSection isTight">
                <div className="cardSecHead">
                  <span>⚡ ค่าพลังทำงาน (ละเอียด)</span>
                  <span className="cardSecMeta">
                    {fat.isLowStamSlow ? '⚠️ อ่อนล้า -20%' : 'พื้นฐาน + ฝึกทำบ่อย'}
                  </span>
                </div>
                <div className="workerStatBreak">
                  <div className="wsbHead">
                    <span>ค่าพลัง</span>
                    <span>รวม</span>
                    <span>พื้นฐาน</span>
                    <span>ฝึกทำ</span>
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

              <div className="cardSection isTight profileGrow">
                <div className="cardSecHead">
                  <span>📜 เลื่อนขั้นระดับ, นิสัย &amp; พักฟื้น</span>
                  <span className="cardSecMeta" style={{ color: wRankInfo.c }}>
                    {wRankInfo.i} {wRankInfo.n}
                  </span>
                </div>
                <div className="profileTraitList">
                  {/* Villager Rank Promotion */}
                  <div className="profileTraitItem">
                    <div className="cultivHeadRow">
                      <div className="profileTraitTitle" style={{ color: wRankInfo.c }}>
                        ✨ ระดับชาวบ้าน: {wRankInfo.i} {wRankInfo.n}
                      </div>
                      {wRank < 3 ? (() => {
                        const nextRkIdx = (wRank + 1) as 1 | 2 | 3;
                        const nextRk = WORKER_RANK_TIERS[nextRkIdx];
                        const rCost = WORKER_RANK_COSTS[wRank];
                        const canUp = gems >= rCost.gems && food >= rCost.food && matEs >= rCost.es;
                        return (
                          <button
                            type="button"
                            className={`btn sm cultivActBtn${canUp ? '' : ' sec'}`}
                            disabled={!canUp}
                            onClick={() => {
                              engine.promoteVillagerRank(vsIdx);
                              onRefresh();
                            }}
                          >
                            ⬆️ {nextRk.i} {nextRk.n} ({rCost.gems}🪙·{rCost.food}🌾
                            {rCost.es > 0 ? `·${rCost.es}🔮` : ''})
                          </button>
                        );
                      })() : (
                        <span className="cultivMaxTag">✨ ระดับสูงสุด</span>
                      )}
                    </div>
                    <div className="profileTraitDesc">{wRankInfo.t}</div>
                  </div>

                  {/* Deterministic Trait Selector */}
                  <div className="profileTraitItem">
                    <div className="cultivHeadRow">
                      <div className="profileTraitTitle" style={{ color: '#ffe28a' }}>
                        {ws.traitIcon} นิสัยถนัด: {ws.trait}
                      </div>
                      <span className="cultivCostHint">เปลี่ยนนิสัย {WORKER_TRAIT_COST}🪙</span>
                    </div>
                    <div className="profileTraitDesc" style={{ marginBottom: 4 }}>
                      {ws.traitDesc}
                    </div>
                    <div className="cultivGrid is3">
                      {WORKER_TRAITS.map((tr, tIdx) => {
                        const isOn = activeTraitIdx === tIdx;
                        const canPay = gems >= WORKER_TRAIT_COST;
                        return (
                          <button
                            key={tr.trait}
                            type="button"
                            className={`cultivBtn${isOn ? ' on' : ''}`}
                            disabled={isOn || !canPay}
                            title={`${tr.icon} ${tr.trait}: ${tr.desc}`}
                            onClick={() => {
                              engine.setVillagerTrait(vsIdx, tIdx);
                              onRefresh();
                            }}
                          >
                            {tr.icon} {tr.trait}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="profileTraitItem">
                    <div className="profileTraitTitle" style={{ color: '#9be8ff' }}>
                      😮‍💨 พักฟื้น (ความล้า {fat.fatiguePct}%) · 🎒 {specInfo.packName}
                    </div>
                    <div className="profileTraitDesc">{restStatusText}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: All 4 Specialties & Carried/Warehouse */}
            <div className="profileCol">
              <div className="cardSection isTight">
                <div className="cardSecHead">
                  <span>🎒 ความชำนาญทั้ง 4 สาย</span>
                  <span className="cardSecMeta">
                    ทำจริง + กดฝึก ({WORKER_TRAIN_CRAFT.gems}🪙·{WORKER_TRAIN_CRAFT.food}🌾)
                  </span>
                </div>
                <div className="workerCraftGrid isProfileCrafts">
                  {WORKER_CRAFTS.map((c) => {
                    const exp = ws[c.expField] ?? 0;
                    const rank = getWorkerCraftRank(exp);
                    const nextMin = getWorkerCraftNextThreshold(exp);
                    const prevMin = rank.minExp;
                    const pct = nextMin
                      ? Math.max(4, Math.min(100, Math.round(((exp - prevMin) / (nextMin - prevMin)) * 100)))
                      : 100;
                    const isActiveSpec = specId === c.key;
                    const canTrain =
                      gems >= WORKER_TRAIN_CRAFT.gems && food >= WORKER_TRAIN_CRAFT.food;
                    return (
                      <div
                        key={c.key}
                        className={`workerCraftCard isProfileCraft${isActiveSpec ? ' isActive' : ''}`}
                      >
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
                          <span>{nextMin ? `แต้ม ${exp}/${nextMin}` : `${exp} (สูงสุด)`}</span>
                          <span style={{ color: rank.spdBonus > 0 ? '#82f09a' : undefined }}>
                            {rank.spdBonus > 0 ? `ไว +${Math.round(rank.spdBonus * 100)}%` : 'ไว 0%'}
                          </span>
                        </div>
                        <div className="craftTrainRow">
                          <span className="workerCraftHint">{c.hint}</span>
                          <button
                            type="button"
                            className={`btn sm craftTrainBtn${canTrain ? '' : ' sec'}`}
                            disabled={!canTrain}
                            title={`ฝึก${c.label} +${WORKER_TRAIN_CRAFT.expGain} แต้ม (${WORKER_TRAIN_CRAFT.gems}🪙 · ${WORKER_TRAIN_CRAFT.food}🌾)`}
                            onClick={() => {
                              engine.trainVillagerCraft(vsIdx, c.key);
                              onRefresh();
                            }}
                          >
                            📚 +{WORKER_TRAIN_CRAFT.expGain}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="cardSection isTight profileGrow">
                <div className="cardSecHead">
                  <span>📦 ของถือ &amp; คลังสำนัก</span>
                  <span className="cardSecMeta">
                    เก็บ {ws.gathered} · สร้าง {ws.built} · ส่ง {ws.trips}
                  </span>
                </div>
                <div className="profileCarryLine">
                  <span>ของที่ถืออยู่:</span>
                  <b>{carryLabel}</b>
                </div>
                <div className="whMiniGrid isCompact5">
                  {whItems.map((w) => (
                    <div
                      key={w.lbl}
                      className="whMiniChip isCompact"
                      title={`คลัง${w.lbl} ${w.val}${w.cap != null ? `/${w.cap}` : ''}`}
                    >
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
            </div>
          </div>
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
