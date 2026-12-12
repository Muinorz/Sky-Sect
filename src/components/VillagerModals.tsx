import { useEffect, useState } from 'react';
import {
  WORKER_CRAFTS,
  WORKER_PROF_RANKS,
  WORKER_SPECIALTIES,
  WORKER_SPECIALTY_LIST,
  getVillagerFaceEmoji,
  getWorkerCraftNextThreshold,
  getWorkerCraftRank,
} from '../game/constants';
import type { SkySectEngine } from '../game/engine';
import type { VillagerEntity, WorkerSpecialtyId } from '../types/game';

interface FatigueDisplayInfo {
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

function getWorkerFatigueInfo(v: VillagerEntity): FatigueDisplayInfo {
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

function getCarryLabel(v: VillagerEntity): string {
  if (!v.carry) return 'มือเปล่า';
  if (v.carry.t === 2) return '🌾 พืชผักสมุนไพร';
  if (v.carry.t === 1) return '🪨 ศิลาปราณ';
  if (v.carry.t === 3) return '🟤 ดินวิญญาณ';
  if (v.carry.t === 4) return '💧 น้ำวิญญาณ';
  return '🪵 ไม้ทิพย์';
}

interface VillagerRosterModalProps {
  engine: SkySectEngine;
  onSelectVillager: (vsIdx: number) => void;
  onOpenBuildings: () => void;
  onClose: () => void;
  onRefresh: () => void;
}

export function VillagerRosterModal({
  engine,
  onSelectVillager,
  onOpenBuildings,
  onClose,
  onRefresh,
}: VillagerRosterModalProps) {
  const [specFilter, setSpecFilter] = useState<'all' | WorkerSpecialtyId>('all');
  const [, setTick] = useState(0);

  // Live refresh every 400ms so fatigue bars, stamina recovery, proficiency, and work progress stay live
  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 400);
    return () => window.clearInterval(id);
  }, []);

  const allWorkers = engine.world.vs
    .map((v, vsIdx) => ({ v, vsIdx }))
    .filter(({ v }) => Boolean(v.wk));

  const specCounts: Record<WorkerSpecialtyId, number> = {
    novice: 0,
    farm: 0,
    build: 0,
    wood: 0,
    mine: 0,
  };
  for (const { v } of allWorkers) {
    const ws = engine.world.ensureWorkerStats(v);
    const sp = ws.specialty || 'novice';
    specCounts[sp] = (specCounts[sp] || 0) + 1;
  }

  const restingCount = allWorkers.filter(
    ({ v }) => v.tired || v.manualRest || Boolean(v.br && v.br.k >= 0),
  ).length;
  const workingCount = Math.max(0, allWorkers.length - restingCount);

  const avgFatigue = allWorkers.length
    ? Math.round(
        allWorkers.reduce((sum, { v }) => sum + getWorkerFatigueInfo(v).fatiguePct, 0) /
          allWorkers.length,
      )
    : 0;

  const totalTrips = allWorkers.reduce(
    (sum, { v }) => sum + (engine.world.ensureWorkerStats(v).trips || 0),
    0,
  );

  const filtered =
    specFilter === 'all'
      ? allWorkers
      : allWorkers.filter(({ v }) => (v.wStats?.specialty || 'novice') === specFilter);

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady cardRoster" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead">
          <div className="detailHeadTop">
            <h2 style={{ margin: 0 }}>👷 รายชื่อชาวบ้านเกาะสำนัก</h2>
            <div className="rosterHeadBadges">
              <span className="detailCpPill">
                👷 {allWorkers.length}/{engine.world.workCap} คน
              </span>
              {restingCount > 0 && (
                <span className="workerRestSummaryPill">💤 พัก {restingCount} คน</span>
              )}
            </div>
          </div>

          <div className="workerSummaryStrip">
            <span>⚡ ทำงาน {workingCount}</span>
            <span>💤 พักผ่อน {restingCount}</span>
            <span>😮‍💨 ล้าเฉลี่ย {avgFatigue}%</span>
            <span>📦 ส่งของรวม {totalTrips} รอบ</span>
          </div>

          <div className="gearTabs rosterTabs">
            <button
              type="button"
              className={specFilter === 'all' ? 'on' : ''}
              onClick={() => setSpecFilter('all')}
            >
              ทั้งหมด ({allWorkers.length})
            </button>
            {WORKER_SPECIALTY_LIST.map((sp) => (
              <button
                key={sp.id}
                type="button"
                className={specFilter === sp.id ? 'on' : ''}
                onClick={() => setSpecFilter(sp.id)}
              >
                {sp.icon} {sp.name} ({specCounts[sp.id]})
              </button>
            ))}
          </div>
        </div>

        <div className="cardBody">
          {filtered.length === 0 ? (
            <div className="rosterEmpty">ยังไม่มีชาวบ้านในความชำนาญนี้ — ทุกคนทำได้ทุกงาน และจะเชี่ยวชาญตามงานที่ทำบ่อยๆ</div>
          ) : (
            <div className="workerCardGrid">
              {filtered.map(({ v, vsIdx }) => {
                const ws = engine.world.ensureWorkerStats(v);
                const specId = ws.specialty || 'novice';
                const specInfo = WORKER_SPECIALTIES[specId];
                const specLv = ws.specialtyLv || 0;
                const specRank = WORKER_PROF_RANKS[specLv] || WORKER_PROF_RANKS[0];
                const meta = engine.sect.getActorMeta(v);
                const fat = getWorkerFatigueInfo(v);
                const spdMult = fat.isLowStamSlow ? 0.8 : 1;

                return (
                  <div
                    key={vsIdx}
                    className={`workerCard${fat.isTired || fat.isResting ? ' isResting' : ''}`}
                    onClick={() => onSelectVillager(vsIdx)}
                  >
                    <div className="workerCardHead">
                      <div className="workerCardNameWrap">
                        <span className="workerCardName">
                          {getVillagerFaceEmoji(v.profile, meta.name)} {meta.name}
                        </span>
                        <span className="workerRoleBadge" style={{ color: specInfo.color }}>
                          {specInfo.icon}{' '}
                          {specId === 'novice'
                            ? 'ทำได้ทุกงาน'
                            : `ชำนาญ${specInfo.name} · ${specRank.title}`}
                        </span>
                      </div>
                      <span className={`workerStatePill ${fat.badgeClass}`}>{fat.stateLabel}</span>
                    </div>

                    <div className="workerTraitRow">
                      <span className="workerTraitChip" title={ws.traitDesc}>
                        {ws.traitIcon} {ws.trait}
                      </span>
                      <span className="workerCarryMini" title={specInfo.packDesc}>
                        🎒 {specInfo.packName}
                      </span>
                    </div>

                    <div className="workerActivityLine" title={meta.activity}>
                      📍 {meta.activity}
                      {v.carry ? ` · ถือ${getCarryLabel(v)}` : ''}
                    </div>

                    {meta.progress && (
                      <div className="workerMiniProg">
                        <div className="workerMiniProgTop">
                          <span>⏱️ {meta.progress.label}</span>
                          <span>
                            {meta.progress.pct}%
                            {meta.progress.remSec != null && meta.progress.remSec > 0
                              ? ` · ${Math.max(1, Math.ceil(meta.progress.remSec))}วิ`
                              : ''}
                          </span>
                        </div>
                        <div className="workerMiniProgTrack">
                          <div
                            className="workerMiniProgFill"
                            style={{
                              width: `${Math.max(3, Math.min(100, meta.progress.pct))}%`,
                              background: meta.progress.color,
                            }}
                          />
                        </div>
                      </div>
                    )}

                    <div className="workerProfRow" title="ความชำนาญที่พัฒนาจากการทำบ่อยๆ">
                      {WORKER_CRAFTS.map((c) => {
                        const exp = ws[c.expField] ?? 0;
                        const rank = getWorkerCraftRank(exp);
                        return (
                          <div key={c.key} className={`workerProfChip${specId === c.key ? ' isTop' : ''}`}>
                            <span>
                              {c.icon} {c.shortLabel}
                            </span>
                            <b style={{ color: rank.color }}>
                              {rank.lv > 0 ? `Lv.${rank.lv}` : `${exp}`}
                            </b>
                          </div>
                        );
                      })}
                    </div>

                    <div className="fatigueBarBox">
                      <div className="fatigueBarHead">
                        <span>⚡ กำลังกาย {Math.round(fat.stam)}/{Math.round(fat.maxSt)}</span>
                        <span>เหนื่อย {fat.fatiguePct}%</span>
                      </div>
                      <div className="fatigueTrack">
                        <div
                          className={`fatigueFill${fat.barClass ? ` ${fat.barClass}` : ''}`}
                          style={{ width: `${Math.max(0, Math.min(100, fat.energyPct))}%` }}
                        />
                      </div>
                    </div>

                    <div className="workerStatGrid">
                      <div title="ความเร็วในการเก็บเกี่ยว ตัดไม้ ขุดหิน ขุดดิน ตักน้ำ">
                        <span>🧺 เก็บเร็ว</span>
                        <b>{Math.round(ws.gatherSpd * spdMult * 100)}%</b>
                      </div>
                      <div title="ความเร็วในการก่อสร้างและอัปเกรดอาคาร">
                        <span>🔨 สร้างเร็ว</span>
                        <b>{Math.round(ws.buildSpd * spdMult * 100)}%</b>
                      </div>
                      <div title="ความเร็วเดินขนส่งบนเกาะสำนัก">
                        <span>💨 เดินเร็ว</span>
                        <b>{Math.round(ws.moveSpd * spdMult * 100)}%</b>
                      </div>
                      <div title="ความทนทานต่อความเหนื่อยล้าและฟื้นพลัง">
                        <span>🪨 ความอึด</span>
                        <b>{Math.round(ws.endurance * 100)}%</b>
                      </div>
                      <div title="โบนัสจำนวนทรัพยากรที่เก็บได้ต่อรอบ">
                        <span>📦 แบกเพิ่ม</span>
                        <b>+{ws.yieldBonus}</b>
                      </div>
                    </div>

                    <div className="workerCardFoot" onClick={(e) => e.stopPropagation()}>
                      <span className="workerCounters">
                        ส่ง {ws.trips} · เก็บ {ws.gathered} · สร้าง {ws.built}
                      </span>
                      <div className="workerCardActions">
                        <button
                          type="button"
                          className="btn sec sm"
                          title="ดูชาวบ้านบนเกาะ"
                          onClick={() => {
                            engine.viewDiscipleInScene(vsIdx);
                            onClose();
                          }}
                        >
                          👁️
                        </button>
                        <button
                          type="button"
                          className={`btn sm${fat.isManualRest ? '' : ' sec'}`}
                          title={fat.isManualRest ? 'สั่งกลับไปทำงาน' : 'สั่งให้พักผ่อนฟื้นแรง'}
                          onClick={() => {
                            engine.toggleVillagerRest(vsIdx);
                            onRefresh();
                          }}
                        >
                          {fat.isManualRest ? '▶️ ลุย' : '💤 พัก'}
                        </button>
                        <button
                          type="button"
                          className="btn sm"
                          onClick={() => onSelectVillager(vsIdx)}
                        >
                          🪪 การ์ด
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="workerStatRuleNote">
            <b>🎒 ระบบความชำนาญ &amp; กระเป๋าเครื่องมือ:</b>
            <span>
              • <b>ทำได้ทุกอย่าง:</b> ชาวบ้านทุกคนช่วยกันได้ทั้งปลูกผัก ก่อสร้าง ตัดไม้ ขุดหินดินน้ำ และโรยปุ๋ย ·
              • <b>เก่งขึ้นจากการทำบ่อยๆ:</b> ทำสิ่งไหนซ้ำบ่อยๆ จะเพิ่มค่าพลังด้านนั้น (ความเร็วเก็บ/สร้าง/เดิน/ความอึด และจำนวนแบกเพิ่ม) ·
              • <b>กระเป๋าเครื่องมือหลัง:</b> เมื่อสะสมความชำนาญครบ 20 แต้ม จะเปลี่ยนกระเป๋าเครื่องมือข้างหลังตามสิ่งที่ชำนาญที่สุด (เปลี่ยนได้ตลอดตามงานที่ทำมากสุด)
            </span>
          </div>
        </div>

        <div className="cardFoot">
          <button type="button" className="btn sm" onClick={onOpenBuildings}>
            🏗️ ดูตึกสำนัก
          </button>
          <button type="button" className="btn sec sm" onClick={onClose}>
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
}

interface VillagerDetailModalProps {
  engine: SkySectEngine;
  vsIdx: number;
  onBackToRoster?: () => void;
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
  const fat = getWorkerFatigueInfo(v);
  const spdMult = fat.isLowStamSlow ? 0.8 : 1;
  const workerCount = engine.world.vs.filter((q) => q.wk).length;
  const carryLabel = v.carry ? getCarryLabel(v) : 'มือเปล่า (ไม่มีของที่ถือ)';
  const capR = engine.world.capR;
  const whItems = [
    { icon: '🪵', lbl: 'ไม้', val: Math.floor(engine.world.wood), cap: capR },
    { icon: '🪨', lbl: 'หิน', val: Math.floor(engine.world.stone), cap: capR },
    { icon: '🟤', lbl: 'ดิน', val: Math.floor(engine.world.dirt), cap: capR },
    { icon: '💧', lbl: 'น้ำ', val: Math.floor(engine.world.water), cap: capR },
    { icon: '🌾', lbl: 'เสบียง', val: Math.floor(engine.world.food), cap: null as number | null },
  ];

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

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady cardDetail" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead">
          <div className="detailHeadTop">
            <h2 style={{ margin: 0 }}>
              {getVillagerFaceEmoji(v.profile, meta.name)} {meta.name}
            </h2>
            <span className={`workerStatePill ${fat.badgeClass}`}>{fat.stateLabel}</span>
          </div>

          <div className="dhd" style={{ marginTop: 4 }}>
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
        </div>

        <div className="cardBody">
          <div className="cardSection">
            <div className="cardSecHead">
              <span>😮‍💨 หลอดความเหนื่อยล้า &amp; พักผ่อน</span>
              <span className="cardSecMeta">
                กำลังกาย {Math.round(fat.stam)}/{Math.round(fat.maxSt)} ({fat.energyPct}%)
              </span>
            </div>

            <div className="fatigueDetailRow">
              <div className="fatigueBarBox" style={{ flex: 1 }}>
                <div className="fatigueBarHead">
                  <span>ระดับความเหนื่อยล้า: {fat.fatiguePct}%</span>
                  <span>
                    {fat.isManualRest
                      ? 'พักตามคำสั่งเจ้าสำนัก'
                      : fat.isTired
                        ? 'กำลังพักฟื้นที่โรงน้ำชา (ฟื้นถึง 92% จึงกลับมาทำงาน)'
                        : fat.isLowStamSlow
                          ? '⚠️ แรง ≤25%: ความเร็วทำงาน & เดินลด -20%'
                          : 'เมื่อครบ 100% จะหยุดพักอัตโนมัติ'}
                  </span>
                </div>
                <div className="fatigueTrack isLg">
                  <div
                    className={`fatigueFill${fat.barClass ? ` ${fat.barClass}` : ''}`}
                    style={{ width: `${Math.max(0, Math.min(100, fat.energyPct))}%` }}
                  />
                </div>
              </div>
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
            </div>
          </div>

          <div className="cardSection">
            <div className="cardSecHead">
              <span>🎒 กระเป๋าเครื่องมือหลัง &amp; ความชำนาญจากการทำบ่อย</span>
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
                      <span>
                        {nextMin ? `${exp}/${nextMin} แต้ม` : `${exp} แต้ม (สูงสุด)`}
                      </span>
                      <span>
                        {rank.spdBonus > 0 ? `ไว +${Math.round(rank.spdBonus * 100)}%` : c.hint}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="cardSection">
            <div className="cardSecHead">
              <span>📊 ค่าพลัง &amp; การเติบโตจากการทำงาน</span>
              <span className="cardSecMeta">
                ส่ง {ws.trips} รอบ · เก็บ {ws.gathered} · สร้าง {ws.built}
              </span>
            </div>

            <div className="workerTraitBanner">
              <b>
                {ws.traitIcon} พรสวรรค์: {ws.trait}
              </b>
              <span>{ws.traitDesc}</span>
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

          <div className="cardSection">
            <div className="cardSecHead">
              <span>📋 สิ่งของที่ถือ &amp; คลังสำนัก</span>
              <span className="cardSecMeta">ความจุคลัง {capR}</span>
            </div>
            <div className="kvList">
              <div className="kvRow">
                <span className="kvKey">🎒 สิ่งของที่ถือ</span>
                <span className="kvVal">{carryLabel}</span>
              </div>
            </div>
            <div className="whMiniGrid" style={{ marginTop: 5 }}>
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
        </div>

        <div className="cardFoot">
          {onBackToRoster && (
            <button type="button" className="btn sec sm" onClick={onBackToRoster}>
              ◀ รายชื่อชาวบ้าน
            </button>
          )}
          <button
            type="button"
            className="btn sec sm"
            onClick={() => {
              engine.viewDiscipleInScene(vsIdx);
              onClose();
            }}
          >
            👁️ ดูบนเกาะ
          </button>
          <button type="button" className="btn sm" onClick={onOpenBuildings}>
            🏗️ ตึกสำนัก
          </button>
          <button type="button" className="btn sec sm" onClick={onClose}>
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
}
