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
import type { DiscipleData, GearSlot } from '../types/game';

interface RosterModalProps {
  engine: SkySectEngine;
  onSelectDisciple: (vsIdx: number) => void;
  onOpenRecruit: () => void;
  onClose: () => void;
  onRefresh: () => void;
}

export function RosterModal({
  engine,
  onSelectDisciple,
  onOpenRecruit,
  onClose,
  onRefresh,
}: RosterModalProps) {
  const el = engine.sect.el_();

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead">
          <h2>
            📜 ทำเนียบศิษย์เอก ({el.length}/{engine.world.eliteCap})
          </h2>
          <div className="cardSubMeta">
            ⚔️ พลังรบสำนัก: <b>{engine.sect.sectCP().toLocaleString('en')}</b> · ทะลวงขั้น: {engine.sect.tn} · 🔮{' '}
            {Math.floor(engine.sect.st.es)}
            {engine.sect.eqMul() > 1 && ` · ⚡ ×${engine.sect.eqMul().toFixed(1)}`}
          </div>
        </div>

        <div className="cardBody">
          {el.length === 0 ? (
            <div style={{ padding: '24px 12px', fontSize: 12.5, opacity: 0.85 }}>
              ยังไม่มีศิษย์เอกในสำนัก — กดปุ่มสุ่มรับศิษย์ด้านล่างได้เลย!
            </div>
          ) : (
            <div className="rosterGrid">
              {el.map((v) => {
                const vsIdx = engine.world.vs.indexOf(v);
                const id = engine.sect.eid(v);
                const d = v.sx!;
                const stats = effStats(d);
                const maxHp = stats[0];
                const c = engine.sect.pc(d);
                const lk = d.ln < 0 ? '👤 รอปลุกสาย' : `${LN[d.ln].i} ${LN[d.ln].n}`;
                const stt =
                  d.st === 'raid'
                    ? `⚔️ เกาะ${d.isl + 1}`
                    : d.st === 'heal'
                    ? '💚 พัก'
                    : '🏠 สำนัก';
                const r = RT[d.r || 0];
                const rc = RH[d.r || 0];
                const ph = d.p != null ? ` ${PI[d.p]}` : '';
                const eqCnt = GEAR_SLOTS.filter((sl) => !!d.eq?.[sl]).length;
                const hpPct = Math.min(100, (d.hp / Math.max(1, maxHp)) * 100);
                const xpPct = Math.min(100, (d.ex / Math.max(1, 20 * d.lv)) * 100);

                return (
                  <div key={vsIdx} className="dcCompact" onClick={() => onSelectDisciple(vsIdx)}>
                    <div className="dcCompactTop">
                      <span className="dcCompactName" style={{ color: rc }}>
                        {r.i} {d.name || `#${id}`} <span style={{ fontSize: 10, opacity: 0.72 }}>#{id}</span>
                      </span>
                      <span className="dcCompactSt">{stt}</span>
                    </div>
                    <div className="dcCompactMeta">
                      Lv.{d.lv} {TN[d.t]} · {lk}
                      {ph} · <span style={{ color: '#ffe28a' }}>⚔️ {engine.sect.cp(d)}</span>
                      {eqCnt > 0 ? ` · 🛡️${eqCnt}` : ''}
                    </div>
                    <div className="dcCompactFoot">
                      <div className="dcCompactBars">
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
                        💊 {c}🪙
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="cardFoot">
          <button type="button" className="btn sm" onClick={onOpenRecruit}>
            🎲 สุ่มรับศิษย์ ({engine.sect.q > 0 ? `ฟรี ${engine.sect.q}` : `${el.length}/${engine.world.eliteCap}`})
          </button>
          <button type="button" className="btn sec sm" onClick={onClose}>
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
}

interface RecruitModalProps {
  engine: SkySectEngine;
  onSelectDisciple: (vsIdx: number) => void;
  onOpenRoster: () => void;
  onClose: () => void;
  onRefresh: () => void;
}

export function RecruitModal({
  engine,
  onSelectDisciple,
  onOpenRoster,
  onClose,
  onRefresh,
}: RecruitModalProps) {
  const [lastRoll, setLastRoll] = useState<{ vsIdx: number; d: DiscipleData } | null>(null);
  const elCount = engine.sect.el_().length;
  const cap = engine.world.eliteCap;
  const isFull = elCount >= cap;
  const qCount = engine.sect.q;

  const doRecruit = (mode: 'queue' | 'coin' | 'ess') => {
    const res = engine.recruitDisciple(mode);
    if (res) {
      setLastRoll(res);
      onRefresh();
    }
  };

  const rolled = lastRoll?.d;
  const rolledStats = rolled ? effStats(rolled) : null;
  const rolledR = rolled ? RT[rolled.r || 0] : null;
  const rolledRc = rolled ? RH[rolled.r || 0] : '#fff6dc';

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead">
          <h2>📜 แท่นสุ่มรับศิษย์เข้าสำนัก</h2>
          <div className="cardSubMeta">
            ศิษย์เอก <b>{elCount}/{cap}</b> · 🪙 <b>{Math.floor(engine.gems).toLocaleString('en')}</b> · 🔮{' '}
            <b>{Math.floor(engine.sect.st.es)}</b> · คิวฟรี <b>{qCount}</b>
          </div>
        </div>

        <div className="cardBody">
          <div className="gachaPullRow">
            <button
              type="button"
              className="gachaBtn"
              disabled={isFull || qCount <= 0}
              style={isFull || qCount <= 0 ? { opacity: 0.45, cursor: 'not-allowed' } : undefined}
              onClick={() => doRecruit('queue')}
            >
              <span>📜 รับจากคิว</span>
              <small>{qCount > 0 ? `ฟรี (${qCount} คนรอ)` : 'ไม่มีคิวฟรี'}</small>
            </button>
            <button
              type="button"
              className="gachaBtn"
              disabled={isFull || engine.gems < 80}
              style={isFull || engine.gems < 80 ? { opacity: 0.45, cursor: 'not-allowed' } : undefined}
              onClick={() => doRecruit('coin')}
            >
              <span>🎲 สุ่มเชิญศิษย์</span>
              <small>80 🪙</small>
            </button>
            <button
              type="button"
              className="gachaBtn prem"
              disabled={isFull || engine.sect.st.es < 4}
              style={isFull || engine.sect.st.es < 4 ? { opacity: 0.45, cursor: 'not-allowed' } : undefined}
              onClick={() => doRecruit('ess')}
            >
              <span>🔮 คัดเลือกชั้นยอด</span>
              <small>4 🔮 (การันตี 🟢+)</small>
            </button>
          </div>

          {isFull && (
            <div style={{ fontSize: 11, color: '#ffb399', marginBottom: 4 }}>
              ⚠️ ศิษย์เอกเต็มความจุ ({elCount}/{cap}) — อัปเกรดเรือนพักศิษย์หรือจุติเพื่อรับเพิ่ม
            </div>
          )}

          <div className="recruitResultBox" style={rolled ? { borderColor: rolledRc } : undefined}>
            {rolled && rolledStats && rolledR ? (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                  <b style={{ color: rolledRc, fontSize: 13.5 }}>
                    {rolledR.i} {rolled.name} · [{rolledR.n}]
                  </b>
                  <button
                    type="button"
                    className="btn sm"
                    style={{ margin: 0 }}
                    onClick={() => lastRoll && onSelectDisciple(lastRoll.vsIdx)}
                  >
                    🪪 ดูข้อมูล
                  </button>
                </div>
                <div style={{ fontSize: 11, color: '#ffe28a', marginBottom: 3 }}>
                  {rolled.ln >= 0 ? `${LN[rolled.ln].i} ${LN[rolled.ln].n} (ตื่นสายแล้ว!)` : '👤 รอปลุกสาย Lv.10'} ·{' '}
                  {rolled.p != null ? `${PI[rolled.p]} ${PH[rolled.p]}` : ''} · ⚔️ <b>{engine.sect.cp(rolled)}</b>
                </div>
                <div style={{ fontSize: 10.5, color: '#e9d9b8', marginBottom: 4 }}>
                  {rolledR.t ? `✨ ${rolledR.t} · ` : ''}
                  {rolled.p != null ? PHD[rolled.p] : ''}
                </div>
                <div className="sg">
                  <div>
                    <span>❤️ HP</span>
                    <b>{Math.round(rolledStats[0])}</b>
                  </div>
                  <div>
                    <span>⚔️ ATK</span>
                    <b>{Math.round(rolledStats[1])}</b>
                  </div>
                  <div>
                    <span>🛡️ DEF</span>
                    <b>{Math.round(rolledStats[2])}</b>
                  </div>
                  <div>
                    <span>⚡ SPD</span>
                    <b>{Math.round(rolledStats[3])}</b>
                  </div>
                  <div>
                    <span>🔮 ปราณ</span>
                    <b>{Math.round(rolledStats[4])}</b>
                  </div>
                  <div>
                    <span>🏹 ค่ายกล</span>
                    <b>{Math.round(rolledStats[5])}</b>
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ textAlign: 'center', opacity: 0.9 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: '#ffe28a', marginBottom: 3 }}>
                  ✨ สุ่มพรสวรรค์ กายาพิเศษ และโอกาสตื่นสายพลังทันที
                </div>
                <div style={{ fontSize: 11, color: '#e8d7b6' }}>
                  ⚪ ทั่วไป 48% · 🟢 มีแวว 30% · 🔵 อัจฉริยะ 16% · 🟡 เทพเซียน 6%
                </div>
                <div style={{ fontSize: 10.5, color: '#b8f5c8', marginTop: 3 }}>
                  กดปุ่มด้านบนเพื่อสุ่มศิษย์และดูค่าพลังทันที
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="cardFoot">
          <button type="button" className="btn sm" onClick={onOpenRoster}>
            📜 ทำเนียบศิษย์ ({elCount}/{cap})
          </button>
          <button type="button" className="btn sec sm" onClick={onClose}>
            ปิด
          </button>
        </div>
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
  const lnInfo = d.ln < 0 ? '👤 ยังไม่ตื่นสาย (Lv.10)' : `${LN[d.ln].i} ${LN[d.ln].n}`;
  const cost = engine.sect.pc(d);
  const canAsc = engine.sect.st.es >= 10 && d.t >= 2;
  const statLabels = ['❤️ พลังชีวิต', '⚔️ โจมตี', '🛡️ ป้องกัน', '⚡ ความเร็ว', '🔮 ปราณ', '🏹 ค่ายกล'];

  const inspectedItem = inspectSlot ? d.eq?.[inspectSlot] : null;
  const actorMeta = engine.sect.getActorMeta(v);
  const hpCur = Math.max(0, Math.ceil(d.hp));
  const hpMax = Math.max(1, Math.round(stats[0]));

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead">
          <h2>
            🪪 {d.name || `ศิษย์ #${engine.sect.eid(v)}`}{' '}
            <span style={{ fontSize: 12, opacity: 0.78 }}>#{engine.sect.eid(v)}</span>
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
            <span style={{ color: '#ffe28a' }}>
              · {lnInfo} · ⚔️ <b>{engine.sect.cp(d)}</b> · ❤️ {hpCur}/{hpMax}
            </span>
          </div>
          <div className="cardActivity">📍 {actorMeta.activity}</div>
        </div>

        <div className="cardBody">
          <div className="ddesc">
            {(r.t || d.p != null) && (
              <div>
                {r.t ? (
                  <>
                    ✨ <b>พรสวรรค์:</b> {r.t}
                  </>
                ) : null}
                {r.t && d.p != null ? ' · ' : ''}
                {d.p != null ? (
                  <>
                    🌟 <b>กายา:</b> {PHD[d.p]}
                  </>
                ) : null}
              </div>
            )}
            <div>
              🔮 <b>สายพลัง:</b> {LND[d.ln]}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 2,
            }}
          >
            <b style={{ fontSize: 11.5, color: '#ffe28a' }}>🎒 ยุทธภัณฑ์ประจำตัว (5 ช่อง)</b>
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
              const isSel = inspectSlot === sl;
              return (
                <div
                  key={sl}
                  className={`eqSlot${isSel ? ' isSel' : ''}`}
                  style={{ borderColor: bc }}
                  onClick={() => {
                    if (it) setInspectSlot(isSel ? null : sl);
                    else onOpenGearPicker(sl);
                  }}
                >
                  <span className="eqIc">{it ? it.icon : GEAR_SLOT_ICON[sl]}</span>
                  <span className="eqNm" style={{ color: it ? bc : '#cbb68a' }}>
                    {it ? it.name : sl === 'weapon' ? 'อาวุธ' : GEAR_SLOT_LABEL[sl]}
                  </span>
                </div>
              );
            })}
          </div>

          <div
            className="eqInspectBox"
            style={inspectedItem ? { borderColor: GEAR_RARITY_COLOR[inspectedItem.rarity] } : undefined}
          >
            {inspectedItem && inspectSlot ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <b
                    style={{
                      color: GEAR_RARITY_COLOR[inspectedItem.rarity],
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {inspectedItem.icon} {inspectedItem.name} [{GEAR_RARITY_NAME[inspectedItem.rarity]}]
                  </b>
                  <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                    <button
                      type="button"
                      className="btn sm"
                      style={{ margin: 0, padding: '2px 8px', fontSize: 10.5 }}
                      onClick={() => onOpenGearPicker(inspectSlot)}
                    >
                      เปลี่ยน
                    </button>
                    <button
                      type="button"
                      className="btn sec sm"
                      style={{ margin: 0, padding: '2px 8px', fontSize: 10.5 }}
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
                <div style={{ color: '#fff3c4', marginTop: 2, fontSize: 10.5 }}>
                  {formatGearStats(inspectedItem.stats)}
                </div>
              </>
            ) : (
              <div style={{ textAlign: 'center', opacity: 0.72, fontSize: 10.5 }}>
                แตะช่องยุทธภัณฑ์ด้านบนเพื่อดูรายละเอียด สวมใส่ หรือเปลี่ยนอุปกรณ์
              </div>
            )}
          </div>

          <div className="sg">
            {statLabels.map((lbl, idx) => (
              <div key={lbl}>
                <span>{lbl}</span>
                <b>
                  {Math.round(stats[idx])}
                  {bonus[idx] > 0 && (
                    <small style={{ color: '#7ff08f', marginLeft: 2 }}>(+{bonus[idx]})</small>
                  )}
                </b>
              </div>
            ))}
          </div>
        </div>

        <div className="cardFoot">
          <button
            type="button"
            className="btn sm"
            onClick={() => {
              engine.pillDisciple(vsIdx);
              onRefresh();
            }}
          >
            💊 ทะลวง ({cost}🪙)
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
          <button
            type="button"
            className="btn sec sm"
            style={!canAsc ? { opacity: 0.45 } : undefined}
            onClick={() => {
              if (engine.ascendDisciple(vsIdx)) onBackToRoster();
            }}
          >
            ⛩️ จุติ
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
  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead">
          <h2>🏗 ตึกสำนัก (ก่อสร้างอัตโนมัติ)</h2>
          <div className="cardSubMeta">
            🪙 {Math.floor(engine.gems)} · 🦴 {engine.sect.hv('b')} · 🐺 {engine.sect.hv('h')} · 💧{' '}
            {engine.sect.hv('d')} · 🔮 {Math.floor(engine.sect.hv('e'))}
          </div>
        </div>

        <div className="cardBody">
          <div className="bldGrid">
            {NB_ORDER.map((t) => {
              const lv = engine.sect.BL(t);
              const o = engine.sect.nbCost(t, lv + 1);
              const mstr = o.m.map(([k, q]) => `${NBIC[k]} ${engine.sect.hv(k)}/${q}`).join(' · ');
              const meta = NB_META[t];
              return (
                <div key={t} className="dcCompact" style={{ cursor: 'default' }}>
                  <div className="dcCompactTop">
                    <span className="dcCompactName" style={{ color: '#ffe8a3' }}>
                      {meta.n}
                    </span>
                    <span className="dcCompactSt">Lv.{lv}</span>
                  </div>
                  <div className="dcCompactMeta">{meta.d}</div>
                  <div className="dcCompactMeta" style={{ color: '#ffe28a' }}>
                    อัป Lv.{lv + 1}: 🪙 {o.c} · {mstr}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="cardFoot">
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
  onClose: () => void;
}

export function VillagerDetailModal({ engine, vsIdx, onClose }: VillagerDetailModalProps) {
  const v = engine.world.vs[vsIdx];
  if (!v) return null;
  const meta = engine.sect.getActorMeta(v);
  const roleLabel =
    v.role === 0 ? '🌾 ชาวบ้านสายเพาะปลูก' : v.role === 1 ? '🔨 ช่างก่อสร้างสำนัก' : '🧺 ชาวบ้านสายเก็บเกี่ยว';
  const roleDesc =
    v.role === 0
      ? 'ดูแลแปลงผักสมุนไพร โรยปุ๋ยกระดูกอสูร และผลิตเสบียงให้สำนัก'
      : v.role === 1
      ? 'ก่อสร้างและอัปเกรดอาคารต่างๆ บนเกาะสำนักโดยอัตโนมัติ'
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
        <div className="cardHead">
          <h2>
            {meta.icon} {meta.name}
          </h2>
          <div className="dhd">
            <span className="drb" style={{ color: meta.color }}>
              {roleLabel}
            </span>
          </div>
          <div className="cardActivity">📍 {meta.activity}</div>
        </div>

        <div className="cardBody">
          <div className="ddesc">
            <div>
              🎒 <b>กำลังถือ:</b> {carryLabel}
            </div>
            <div>
              📌 <b>หน้าที่หลัก:</b> {roleDesc}
            </div>
          </div>
        </div>

        <div className="cardFoot">
          <button type="button" className="btn sec sm" onClick={onClose}>
            ปิด
          </button>
        </div>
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
        <div className="cardHead">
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
          <div className="cardActivity">📍 {mm.activity}</div>
        </div>

        <div className="cardBody">
          <div className="ddesc">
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
        </div>

        <div className="cardFoot">
          <button type="button" className="btn sec sm" onClick={onClose}>
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
}
