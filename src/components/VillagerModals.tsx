import { useEffect, useState } from 'react';
import { WORKER_ROLES, getWorkerRoleModifier } from '../game/constants';
import type { SkySectEngine } from '../game/engine';
import type { VillagerEntity, WorkerRolePolicy } from '../types/game';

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

  if (v.roleReq?.ph === 1) {
    stateLabel = '🙋 รออาจารย์';
    badgeClass = 'isAsk';
  } else if (v.roleReq?.ph === 0) {
    stateLabel = '🙏 ไปหาอาจารย์';
    badgeClass = 'isAsk';
  } else if (isManualRest) {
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

const POLICY_OPTIONS: { id: WorkerRolePolicy; label: string; hint: string }[] = [
  { id: 'auto', label: '🤖 เลือกให้อัตโนมัติ', hint: 'เดินมาหาอาจารย์แล้วเปลี่ยนเป็นสายที่สำนักขาดทันที' },
  { id: 'ask', label: '🗣️ ถามอาจารย์ก่อน', hint: 'เดินมายืนรออาจารย์กดเลือกสายหรือปฏิเสธ' },
  { id: 'locked', label: '🔒 ห้ามเปลี่ยนเอง', hint: 'ชาวบ้านทำงานสายเดิมตลอด (ปรับได้เฉพาะเจ้าสำนัก)' },
];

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
  const [roleFilter, setRoleFilter] = useState<'all' | 0 | 1 | 2>('all');
  const [, setTick] = useState(0);

  // Live refresh every 400ms so fatigue bars, stamina recovery, role requests, and work progress stay live
  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 400);
    return () => window.clearInterval(id);
  }, []);

  const allWorkers = engine.world.vs
    .map((v, vsIdx) => ({ v, vsIdx }))
    .filter(({ v }) => Boolean(v.wk));

  const roleCounts = {
    0: allWorkers.filter(({ v }) => v.role === 0).length,
    1: allWorkers.filter(({ v }) => v.role === 1).length,
    2: allWorkers.filter(({ v }) => v.role === 2).length,
  };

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

  const policy = engine.world.workerRolePolicy;
  const policyInfo = POLICY_OPTIONS.find((p) => p.id === policy) || POLICY_OPTIONS[0];
  const pendingReqs = allWorkers.filter(({ v }) => v.roleReq?.ph === 1);

  const filtered =
    roleFilter === 'all' ? allWorkers : allWorkers.filter(({ v }) => v.role === roleFilter);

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
              className={roleFilter === 'all' ? 'on' : ''}
              onClick={() => setRoleFilter('all')}
            >
              ทั้งหมด ({allWorkers.length})
            </button>
            {WORKER_ROLES.map((r) => (
              <button
                key={r.role}
                type="button"
                className={roleFilter === r.role ? 'on' : ''}
                onClick={() => setRoleFilter(r.role as 0 | 1 | 2)}
              >
                {r.icon} {r.name} ({roleCounts[r.role as 0 | 1 | 2]})
              </button>
            ))}
          </div>
        </div>

        <div className="cardBody">
          <div className="workerPolicyBar">
            <div className="workerPolicyHead">
              <span>🧙 นโยบายเดินมาขออาจารย์เปลี่ยนสาย</span>
              <small>{policyInfo.hint}</small>
            </div>
            <div className="workerPolicyBtns">
              {POLICY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={policy === opt.id ? 'on' : ''}
                  onClick={() => {
                    engine.setWorkerRolePolicy(opt.id);
                    onRefresh();
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {pendingReqs.length > 0 && (
            <div className="workerReqBanner">
              <div className="workerReqTitle">
                🙋 มีชาวบ้านเดินมารออาจารย์เลือกสายงาน ({pendingReqs.length} คน)
              </div>
              {pendingReqs.map(({ v, vsIdx }) => {
                const curRole = WORKER_ROLES[v.role] || WORKER_ROLES[2];
                const reqRole = WORKER_ROLES[v.roleReq?.targetRole ?? v.role] || WORKER_ROLES[2];
                return (
                  <div key={vsIdx} className="workerReqItem">
                    <div className="workerReqInfo">
                      <b>
                        {curRole.icon} {v.name || 'ชาวบ้าน'}
                      </b>{' '}
                      <span>
                        ขอเปลี่ยนเป็น{' '}
                        <b style={{ color: reqRole.color }}>
                          {reqRole.icon} {reqRole.name}
                        </b>{' '}
                        ({v.roleReq?.reason})
                      </span>
                    </div>
                    <div className="workerReqActions">
                      {WORKER_ROLES.map((r) => (
                        <button
                          key={r.role}
                          type="button"
                          className={`btn sm${v.roleReq?.targetRole === r.role ? '' : ' sec'}`}
                          onClick={() => {
                            engine.approveVillagerRoleReq(vsIdx, r.role);
                            onRefresh();
                          }}
                        >
                          {r.icon} {r.name}
                        </button>
                      ))}
                      <button
                        type="button"
                        className="btn sec sm"
                        onClick={() => {
                          engine.declineVillagerRoleReq(vsIdx);
                          onRefresh();
                        }}
                      >
                        ❌ ไม่เปลี่ยน
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="rosterEmpty">ยังไม่มีชาวบ้านในหมวดนี้ — อัปเกรดเรือนพักคนงานเพื่อเพิ่มจำนวนชาวบ้าน</div>
          ) : (
            <div className="workerCardGrid">
              {filtered.map(({ v, vsIdx }) => {
                const ws = engine.world.ensureWorkerStats(v);
                const roleInfo = WORKER_ROLES[v.role] || WORKER_ROLES[2];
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
                          {roleInfo.icon} {meta.name}
                        </span>
                        <span className="workerRoleBadge" style={{ color: roleInfo.color }}>
                          สาย{roleInfo.name}
                          {v.roleLocked ? ' 🔒' : ''}
                        </span>
                      </div>
                      <span className={`workerStatePill ${fat.badgeClass}`}>{fat.stateLabel}</span>
                    </div>

                    <div className="workerTraitRow">
                      <span className="workerTraitChip" title={ws.traitDesc}>
                        {ws.traitIcon} {ws.trait}
                      </span>
                      <span className="workerCarryMini">
                        {v.carry ? `ถือ ${getCarryLabel(v)}` : `กำลังกาย ${fat.energyPct}%`}
                      </span>
                    </div>

                    <div className="workerActivityLine" title={meta.activity}>
                      📍 {meta.activity}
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
                          className={`btn sm${v.roleLocked ? '' : ' sec'}`}
                          title={v.roleLocked ? 'ปลดล็อกให้ขอเปลี่ยนสายเองได้' : 'ล็อกไม่ให้เดินขอเปลี่ยนสายเอง'}
                          onClick={() => {
                            engine.toggleVillagerLock(vsIdx);
                            onRefresh();
                          }}
                        >
                          {v.roleLocked ? '🔒' : '🔓'}
                        </button>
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
            <b>📈 ค่าพลังแต่ละคนเพิ่ม-ลดยังไง:</b>
            <span>
              • <b>เพิ่มขึ้น (+):</b> เก็บส่งของเข้าคลังจะฝึกความเร็วเก็บ/เดิน/ความอึดสะสมเรื่อยๆ (สูงสุด +25%) และสร้างตึกเสร็จจะเพิ่มความเร็วสร้าง +3%/หลัง ·
              • <b>เปลี่ยนแปลงตามสาย:</b> เปลี่ยนสายจะรับโบนัสสายใหม่และถอดโบนัสสายเก่า (เช่น ออกจากสายเก็บเกี่ยว แบกเพิ่มลด -1) ·
              • <b>ลดชั่วคราว (-):</b> เมื่อกำลังกาย ≤ 25% ความเร็วทำงานและเดินลดลง -20% จนกว่าจะพักฟื้น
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
  const roleInfo = WORKER_ROLES[v.role] || WORKER_ROLES[2];
  const rm = getWorkerRoleModifier(v.role);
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
      roleMod: fmtSign(rm.gather),
      train: fmtSign(ws.trainGather ?? 0),
      fatigue: fat.isLowStamSlow ? '-20%' : '—',
    },
    {
      label: '🔨 สร้างเร็ว',
      total: `${Math.round(ws.buildSpd * spdMult * 100)}%`,
      base: `${Math.round((ws.baseBuildSpd ?? 1) * 100)}%`,
      roleMod: fmtSign(rm.build),
      train: fmtSign(ws.trainBuild ?? 0),
      fatigue: fat.isLowStamSlow ? '-20%' : '—',
    },
    {
      label: '💨 เดินเร็ว',
      total: `${Math.round(ws.moveSpd * spdMult * 100)}%`,
      base: `${Math.round((ws.baseMoveSpd ?? 1) * 100)}%`,
      roleMod: fmtSign(rm.move),
      train: fmtSign(ws.trainMove ?? 0),
      fatigue: fat.isLowStamSlow ? '-20%' : '—',
    },
    {
      label: '🪨 ความอึด',
      total: `${Math.round(ws.endurance * 100)}%`,
      base: `${Math.round((ws.baseEndurance ?? 1) * 100)}%`,
      roleMod: fmtSign(rm.end),
      train: fmtSign(ws.trainEndurance ?? 0),
      fatigue: '—',
    },
    {
      label: '📦 แบกเพิ่ม',
      total: `+${ws.yieldBonus}`,
      base: `+${ws.baseYield ?? 0}`,
      roleMod: fmtSign(rm.yieldB, ''),
      train: '—',
      fatigue: '—',
    },
  ];

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady cardDetail" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead">
          <div className="detailHeadTop">
            <h2 style={{ margin: 0 }}>
              {roleInfo.icon} {meta.name}
            </h2>
            <span className={`workerStatePill ${fat.badgeClass}`}>{fat.stateLabel}</span>
          </div>

          <div className="dhd" style={{ marginTop: 4 }}>
            <span className="drb" style={{ color: roleInfo.color }}>
              {roleInfo.fullName}
              {v.roleLocked ? ' 🔒' : ''}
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
          {v.roleReq?.ph === 1 && (
            <div className="workerReqBanner">
              <div className="workerReqTitle">
                🙋 {meta.name} เดินมาขออาจารย์อนุมัติเปลี่ยนสาย
              </div>
              <div className="workerReqInfo" style={{ marginBottom: 4 }}>
                เหตุผล: {v.roleReq.reason} · (เหลือเวลารอ {Math.max(1, Math.ceil(v.roleReq.waitT))} วิ)
              </div>
              <div className="workerReqActions">
                {WORKER_ROLES.map((r) => (
                  <button
                    key={r.role}
                    type="button"
                    className={`btn sm${v.roleReq?.targetRole === r.role ? '' : ' sec'}`}
                    onClick={() => {
                      engine.approveVillagerRoleReq(vsIdx, r.role);
                      onRefresh();
                    }}
                  >
                    {r.icon} เปลี่ยนเป็น{r.name}
                  </button>
                ))}
                <button
                  type="button"
                  className="btn sec sm"
                  onClick={() => {
                    engine.declineVillagerRoleReq(vsIdx);
                    onRefresh();
                  }}
                >
                  ❌ ไม่ให้เปลี่ยน
                </button>
              </div>
            </div>
          )}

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
              <span>🔄 สายงาน &amp; กระเป๋าเครื่องมือหลัง</span>
              <button
                type="button"
                className={`btn sm workerLockBtn${v.roleLocked ? '' : ' sec'}`}
                onClick={() => {
                  engine.toggleVillagerLock(vsIdx);
                  onRefresh();
                }}
              >
                {v.roleLocked ? '🔒 ล็อกสายไว้' : '🔓 ขอเปลี่ยนสายเองได้'}
              </button>
            </div>
            <div className="workerRoleRow">
              {WORKER_ROLES.map((r) => {
                const isCur = v.role === r.role;
                return (
                  <button
                    key={r.role}
                    type="button"
                    className={`workerRoleBtn${isCur ? ' isOn' : ''}`}
                    onClick={() => {
                      if (!isCur) {
                        engine.setVillagerRole(vsIdx, r.role);
                        onRefresh();
                      }
                    }}
                  >
                    <span>
                      {r.icon} {r.name}
                    </span>
                    <small>{isCur ? 'กำลังทำสายนี้' : 'สลับสาย'}</small>
                  </button>
                );
              })}
            </div>
            <div className="workerRoleDesc">{roleInfo.desc}</div>
          </div>

          <div className="cardSection">
            <div className="cardSecHead">
              <span>📊 ค่าพลัง &amp; ที่มาของการเพิ่ม-ลด</span>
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
                <span>โบนัสสาย</span>
                <span>ฝึกงาน</span>
                <span>ล้า</span>
              </div>
              {statRows.map((row) => (
                <div key={row.label} className="wsbRow">
                  <span>{row.label}</span>
                  <b>{row.total}</b>
                  <span>{row.base}</span>
                  <span className={row.roleMod.startsWith('+') ? 'isPos' : row.roleMod.startsWith('-') ? 'isNeg' : ''}>
                    {row.roleMod}
                  </span>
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

