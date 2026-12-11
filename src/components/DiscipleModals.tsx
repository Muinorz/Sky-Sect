import { useState } from 'react';
import {
  LN,
  LND,
  NBIC,
  PH,
  PHD,
  PI,
  RH,
  RT,
  TN,
} from '../game/constants';
import {
  GEAR_RARITY_COLOR,
  GEAR_RARITY_NAME,
  GEAR_SLOTS,
  GEAR_SLOT_ICON,
  GEAR_SLOT_LABEL,
  effStats,
  formatGearStats,
  gearBonus,
} from '../game/gear';
import type { SkySectEngine } from '../game/engine';
import type { GearSlot } from '../types/game';

interface RosterModalProps {
  engine: SkySectEngine;
  onSelectDisciple: (vsIdx: number) => void;
  onClose: () => void;
  onRefresh: () => void;
}

export function RosterModal({
  engine,
  onSelectDisciple,
  onClose,
  onRefresh,
}: RosterModalProps) {
  const [page, setPage] = useState(0);
  const el = engine.sect.el_();
  const per = 5;
  const tp = Math.max(1, Math.ceil(el.length / per));
  const safePage = Math.min(page, tp - 1);
  const slice = el.slice(safePage * per, (safePage + 1) * per);

  return (
    <div className="ov" onClick={onClose}>
      <div className="card" onClick={(e) => e.stopPropagation()}>
        <h2>
          📜 ทำเนียบศิษย์เอก ({el.length}/{engine.world.eliteCap})
        </h2>
        <div style={{ fontSize: 12, color: '#ffe28a', marginBottom: 6 }}>
          ⚔️ พลังรบสำนัก: {engine.sect.sectCP().toLocaleString('en')} · ทะลวงขั้น: {engine.sect.tn} · 🔮{' '}
          {Math.floor(engine.sect.st.es)}
          {engine.sect.eqMul() > 1 && ` · ⚡ เทียบเท่า×${engine.sect.eqMul().toFixed(1)}`}
        </div>

        <div className="dl">
          {slice.map((v) => {
            const vsIdx = engine.world.vs.indexOf(v);
            const id = engine.sect.eid(v);
            const d = v.sx!;
            const stats = effStats(d);
            const maxHp = stats[0];
            const c = engine.sect.pc(d);
            const lk = d.ln < 0 ? '👤 ยังไม่ตื่นสาย' : LN[d.ln].i + ' ' + LN[d.ln].n;
            const stt =
              d.st === 'raid'
                ? `⚔️ เกาะ ${d.isl + 1}`
                : d.st === 'heal'
                ? '💚 พักฟื้น'
                : '🏠 สำนัก';
            const r = RT[d.r || 0];
            const rc = RH[d.r || 0];
            const ph = d.p != null ? ' ' + PI[d.p] : '';
            const eqCnt = GEAR_SLOTS.filter((sl) => !!d.eq?.[sl]).length;
            const hpPct = Math.min(100, (d.hp / Math.max(1, maxHp)) * 100);
            const xpPct = Math.min(100, (d.ex / Math.max(1, 20 * d.lv)) * 100);

            return (
              <div key={vsIdx} className="dc" onClick={() => onSelectDisciple(vsIdx)}>
                <div className="dn">
                  <b style={{ color: rc }}>
                    {r.i} {d.name || `#${id}`} <span style={{ fontSize: 10.5, opacity: 0.75 }}>#{id}</span> Lv.{d.lv} {TN[d.t]}
                    {ph}
                    {eqCnt > 0 && <span style={{ fontSize: 10.5, color: '#ffd870' }}> · 🛡️{eqCnt}/5</span>}
                  </b>
                  <small>
                    {lk} · {stt} · ⚔️ {engine.sect.cp(d)}
                  </small>
                  <div className="hp">
                    <i style={{ width: `${hpPct}%` }} />
                  </div>
                  <div className="xp">
                    <i style={{ width: `${xpPct}%` }} />
                  </div>
                </div>
                <button
                  type="button"
                  className={`pillBtn${engine.gems < c ? ' off' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    engine.pillDisciple(vsIdx);
                    onRefresh();
                  }}
                >
                  💊 ทะลวง ({c} 🪙)
                </button>
              </div>
            );
          })}
        </div>

        <div className="rnav">
          <button type="button" disabled={safePage <= 0} onClick={() => setPage((p) => p - 1)}>
            ◀ ก่อน
          </button>
          <span>
            หน้า {safePage + 1}/{tp}
          </span>
          <button type="button" disabled={safePage >= tp - 1} onClick={() => setPage((p) => p + 1)}>
            ถัดไป ▶
          </button>
        </div>

        <button type="button" className="btn sec" style={{ marginTop: 10 }} onClick={onClose}>
          ปิด
        </button>
      </div>
    </div>
  );
}

interface DiscipleDetailModalProps {
  engine: SkySectEngine;
  vsIdx: number;
  onBackToRoster: () => void;
  onOpenGearPicker: (slot: GearSlot) => void;
  onClose: () => void;
  onRefresh: () => void;
}

export function DiscipleDetailModal({
  engine,
  vsIdx,
  onBackToRoster,
  onOpenGearPicker,
  onClose,
  onRefresh,
}: DiscipleDetailModalProps) {
  const [inspectSlot, setInspectSlot] = useState<GearSlot | null>(null);
  const v = engine.world.vs[vsIdx];
  const d = v?.sx;
  if (!v || !d) return null;

  const r = RT[d.r || 0];
  const rc = RH[d.r || 0];
  const stats = effStats(d);
  const bonus = gearBonus(d);
  const lnInfo = d.ln < 0 ? '👤 ยังไม่ตื่นสาย (Lv.10 จะปลุกพลัง)' : `${LN[d.ln].i} ${LN[d.ln].n}`;
  const cost = engine.sect.pc(d);
  const canAsc = engine.sect.st.es >= 10 && d.t >= 2;
  const statLabels = ['❤️ พลังชีวิต', '⚔️ โจมตี', '🛡️ ป้องกัน', '⚡ ความเร็ว', '🔮 ปราณ', '🏹 ค่ายกล'];

  const inspectedItem = inspectSlot && d.eq?.[inspectSlot];

  const actorMeta = engine.sect.getActorMeta(v);
  const hpCur = Math.max(0, Math.ceil(d.hp));
  const hpMax = Math.max(1, Math.round(stats[0]));

  return (
    <div className="ov" onClick={onClose}>
      <div className="card" onClick={(e) => e.stopPropagation()}>
        <h2>
          🪪 {d.name || `ศิษย์ #${engine.sect.eid(v)}`} <span style={{ fontSize: 14, opacity: 0.8 }}>#{engine.sect.eid(v)}</span>
        </h2>
        <div className="dhd">
          <span className="drb" style={{ color: rc }}>
            {r.i} {r.n}
          </span>
          <span>
            Lv.{d.lv} {TN[d.t]}
          </span>
          {d.p != null && (
            <span className="drb" style={{ color: '#ffd26a' }}>
              {PI[d.p]} {PH[d.p]}
            </span>
          )}
        </div>
        <div style={{ fontSize: 12, color: '#ffe28a', marginBottom: 4 }}>
          {lnInfo} · ⚔️ พลังรบ <b>{engine.sect.cp(d)}</b> · ❤️ {hpCur}/{hpMax}
        </div>
        <div style={{ fontSize: 11.5, color: '#a8f0b8', marginBottom: 6 }}>
          📍 {actorMeta.activity}
        </div>

        <div className="ddesc">
          {r.t && (
            <div>
              ✨ <b>พรสวรรค์:</b> {r.t}
            </div>
          )}
          <div>
            🔮 <b>สายพลัง:</b> {LND[d.ln]}
          </div>
          {d.p != null && (
            <div>
              🌟 <b>กายาพิเศษ:</b> {PHD[d.p]}
            </div>
          )}
        </div>

        {/* 5 Equipment Slots */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: 8,
            marginBottom: 2,
          }}
        >
          <b style={{ fontSize: 12, color: '#ffe28a' }}>🎒 ยุทธภัณฑ์ประจำตัว (5 ช่อง)</b>
          <button
            type="button"
            className="btn sm"
            style={{ margin: 0, padding: '3px 9px', fontSize: 11 }}
            onClick={() => {
              engine.autoEquip(vsIdx);
              onRefresh();
            }}
          >
            ⚡ ใส่ชุดที่ดีที่สุด
          </button>
        </div>

        <div className="eqGrid">
          {GEAR_SLOTS.map((sl) => {
            const it = d.eq?.[sl];
            const bc = it ? GEAR_RARITY_COLOR[it.rarity] : '#7a5620';
            return (
              <div
                key={sl}
                className="eqSlot"
                style={{ borderColor: bc }}
                onClick={() => {
                  if (it) setInspectSlot(sl);
                  else onOpenGearPicker(sl);
                }}
              >
                <span className="eqIc">{it ? it.icon : GEAR_SLOT_ICON[sl]}</span>
                <span className="eqNm" style={{ color: it ? bc : '#cbb68a' }}>
                  {it ? it.name : sl === 'weapon' ? 'อาวุธ (เฉพาะสาย)' : GEAR_SLOT_LABEL[sl]}
                </span>
              </div>
            );
          })}
        </div>

        {inspectedItem && inspectSlot && (
          <div
            style={{
              background: 'rgba(20,10,4,0.75)',
              border: `1.5px solid ${GEAR_RARITY_COLOR[inspectedItem.rarity]}`,
              borderRadius: 10,
              padding: '7px 10px',
              marginBottom: 6,
              fontSize: 11.5,
              textAlign: 'left',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
              <b style={{ color: GEAR_RARITY_COLOR[inspectedItem.rarity] }}>
                {inspectedItem.icon} {inspectedItem.name} [{GEAR_RARITY_NAME[inspectedItem.rarity]}]
              </b>
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  type="button"
                  className="btn sm"
                  style={{ margin: 0, padding: '3px 8px', fontSize: 10.5 }}
                  onClick={() => onOpenGearPicker(inspectSlot)}
                >
                  เปลี่ยน
                </button>
                <button
                  type="button"
                  className="btn sec sm"
                  style={{ margin: 0, padding: '3px 8px', fontSize: 10.5 }}
                  onClick={() => {
                    engine.unequipGear(vsIdx, inspectSlot);
                    setInspectSlot(null);
                    onRefresh();
                  }}
                >
                  ถอด
                </button>
              </div>
            </div>
            <div style={{ color: '#fff3c4', marginTop: 2 }}>{formatGearStats(inspectedItem.stats)}</div>
          </div>
        )}

        <div className="sg">
          {statLabels.map((lbl, idx) => (
            <div key={lbl}>
              <span>{lbl}</span>
              <b>
                {Math.round(stats[idx])}
                {bonus[idx] > 0 && (
                  <small style={{ color: '#7ff08f', marginLeft: 3 }}>(+{bonus[idx]})</small>
                )}
              </b>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', marginTop: 6 }}>
          <button
            type="button"
            className="btn sm"
            onClick={() => {
              engine.pillDisciple(vsIdx);
              onRefresh();
            }}
          >
            💊 ทะลวงขั้น ({cost} 🪙)
          </button>
          <button
            type="button"
            className="btn sec sm"
            onClick={() => {
              engine.viewDiscipleInScene(vsIdx);
              onClose();
            }}
          >
            👁️ ดูตัวละคร 3D
          </button>
          <button
            type="button"
            className="btn sec sm"
            style={!canAsc ? { opacity: 0.45 } : undefined}
            onClick={() => {
              if (engine.ascendDisciple(vsIdx)) onBackToRoster();
            }}
          >
            ⛩️ จุติ (+1 สุสาน)
          </button>
          <button type="button" className="btn sec sm" onClick={onBackToRoster}>
            ◀ กลับ
          </button>
        </div>
      </div>
    </div>
  );
}

interface BuildingsModalProps {
  engine: SkySectEngine;
  onClose: () => void;
}

const NB_ORDER = [35, 36, 37, 38, 39, 40];
const NB_META: Record<number, { n: string; d: string }> = {
  35: { n: '🌿 แปลงสมุนไพรวิญญาณ', d: 'ผลิต 🪙 อัตโนมัติทุกวินาที' },
  36: { n: '🦴 ตลาดค้าชิ้นส่วนอสูร', d: 'ขายกระดูก/หนัง/ดีอสูรได้แพงขึ้น' },
  37: { n: '⚗️ โรงปรุงโอสถ', d: 'ยาทะลวงขั้นถูกลง ศิษย์ได้ EXP เพิ่ม' },
  38: { n: '🔨 โรงหลอมศาสตราวุธ', d: 'เพิ่ม ATK / DEF ทั้งสำนัก' },
  39: { n: '🏥 เรือนหมอเทวดา', d: 'ศิษย์บาดเจ็บฟื้น HP เร็วขึ้น' },
  40: { n: '🛏 เรือนพักศิษย์', d: 'รับศิษย์เอกได้สูงสุด 10 คน + อัปเกรดพลังศิษย์' },
};

export function BuildingsModal({ engine, onClose }: BuildingsModalProps) {
  const [page, setPage] = useState(0);
  const per = 3;
  const tp = Math.ceil(NB_ORDER.length / per);
  const safePage = Math.min(page, tp - 1);
  const slice = NB_ORDER.slice(safePage * per, (safePage + 1) * per);

  return (
    <div className="ov" onClick={onClose}>
      <div className="card" onClick={(e) => e.stopPropagation()}>
        <h2>🏗 ตึกสำนัก (ก่อสร้างอัตโนมัติ)</h2>
        <div style={{ fontSize: 12, color: '#ffe28a', marginBottom: 6 }}>
          🪙 {Math.floor(engine.gems)} · 🦴 {engine.sect.hv('b')} · 🐺 {engine.sect.hv('h')} · 💧{' '}
          {engine.sect.hv('d')} · 🔮 {Math.floor(engine.sect.hv('e'))}
        </div>

        <div className="dl">
          {slice.map((t) => {
            const lv = engine.sect.BL(t);
            const o = engine.sect.nbCost(t, lv + 1);
            const mstr = o.m.map(([k, q]) => `${NBIC[k]} ${engine.sect.hv(k)}/${q}`).join(' · ');
            const meta = NB_META[t];
            return (
              <div key={t} className="dc" style={{ cursor: 'default' }}>
                <div className="dn">
                  <b>
                    {meta.n} <small>Lv.{lv}</small>
                  </b>
                  <small>{meta.d}</small>
                  <small style={{ color: '#ffe28a' }}>
                    อัป Lv.{lv + 1}: 🪙 {o.c} · {mstr}
                  </small>
                </div>
              </div>
            );
          })}
        </div>

        <div className="rnav">
          <button type="button" disabled={safePage <= 0} onClick={() => setPage((p) => p - 1)}>
            ◀ ก่อน
          </button>
          <span>
            หน้า {safePage + 1}/{tp}
          </span>
          <button type="button" disabled={safePage >= tp - 1} onClick={() => setPage((p) => p + 1)}>
            ถัดไป ▶
          </button>
        </div>

        <button type="button" className="btn sec" style={{ marginTop: 10 }} onClick={onClose}>
          ปิด
        </button>
      </div>
    </div>
  );
}

interface VillagerDetailModalProps {
  engine: SkySectEngine;
  vsIdx: number;
  onClose: () => void;
}

export function VillagerDetailModal({ engine, vsIdx, onClose }: VillagerDetailModalProps) {
  const v = engine.world.vs[vsIdx];
  if (!v) return null;
  const meta = engine.sect.getActorMeta(v);
  const roleLabel =
    v.role === 0 ? '🌾 ชาวบ้านสายเพาะปลูกและดูแลสมุนไพร' : v.role === 1 ? '🔨 ช่างก่อสร้างและต่อเติมสำนัก' : '🧺 ชาวบ้านสายเก็บเกี่ยวและขนส่ง';
  const roleDesc =
    v.role === 0
      ? 'คอยดูแลแปลงผักสมุนไพร โรยปุ๋ยกระดูกอสูร และผลิตเสบียงให้สำนัก'
      : v.role === 1
      ? 'รับหน้าที่ก่อสร้างและอัปเกรดอาคารต่างๆ บนเกาะสำนักโดยอัตโนมัติ'
      : 'ตัดไม้ ขุดหิน และขนส่งทรัพยากรเข้าคลังเก็บเสบียงของสำนัก';
  const carryLabel = v.carry
    ? v.carry.t === 2
      ? '🌾 พืชผักสมุนไพร'
      : v.carry.t === 1
      ? '🪨 ศิลาปราณ'
      : '🪵 ไม้ทิพย์'
    : 'ไม่มีของที่ถืออยู่';

  return (
    <div className="ov" onClick={onClose}>
      <div className="card" onClick={(e) => e.stopPropagation()}>
        <h2>
          {meta.icon} {meta.name}
        </h2>
        <div className="dhd">
          <span className="drb" style={{ color: meta.color }}>
            {roleLabel}
          </span>
        </div>
        <div className="ddesc">
          <div>
            📍 <b>สถานะตอนนี้:</b> {meta.activity}
          </div>
          <div>
            🎒 <b>กำลังถือ:</b> {carryLabel}
          </div>
          <div>
            📌 <b>หน้าที่หลัก:</b> {roleDesc}
          </div>
        </div>
        <button type="button" className="btn sec" style={{ marginTop: 8 }} onClick={onClose}>
          ปิด
        </button>
      </div>
    </div>
  );
}

interface MasterDetailModalProps {
  engine: SkySectEngine;
  eraText: string;
  onClose: () => void;
}

export function MasterDetailModal({ engine, eraText, onClose }: MasterDetailModalProps) {
  const mm = engine.sect.getMasterMeta();
  const eliteCount = engine.sect.el_().length;
  const workerCount = engine.world.vs.filter((v) => v.wk).length;

  return (
    <div className="ov" onClick={onClose}>
      <div className="card" onClick={(e) => e.stopPropagation()}>
        <h2>
          {mm.icon} {mm.name}เจ้าสำนัก
        </h2>
        <div className="dhd">
          <span className="drb" style={{ color: '#ffd23a' }}>
            {eraText}
          </span>
          <span>🌟 ศิษย์เอก {eliteCount}/{engine.world.eliteCap}</span>
          <span>👷 ชาวบ้าน {workerCount}/{engine.world.workCap}</span>
        </div>
        <div className="ddesc">
          <div>
            📍 <b>อิริยาบถ:</b> {mm.activity}
          </div>
          <div>
            ⚔️ <b>พลังรบสำนักรวม:</b> {engine.sect.sectCP().toLocaleString('en')}
          </div>
          <div>
            🔮 <b>แก่นอสูรสะสม:</b> {Math.floor(engine.sect.st.es).toLocaleString('en')}
          </div>
          <div>
            🏯 <b>บทบาท:</b> คอยเดินตรวจตราสำนัก ต้อนรับศิษย์ และส่งปราณช่วยชีวิตศิษย์ยามคับขัน
          </div>
        </div>
        <button type="button" className="btn sec" style={{ marginTop: 8 }} onClick={onClose}>
          ปิด
        </button>
      </div>
    </div>
  );
}

