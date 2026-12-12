import { useState } from 'react';
import { LN } from '../game/constants';
import {
  GEAR_RARITY_COLOR,
  GEAR_RARITY_NAME,
  GEAR_SLOTS,
  GEAR_SLOT_ICON,
  GEAR_SLOT_LABEL,
  canEquipGear,
  formatGearStats,
  gearSalvageValue,
  gearScore,
} from '../game/gear';
import type { SkySectEngine } from '../game/engine';
import type { GearItem, GearSlot } from '../types/game';

interface GearModalProps {
  engine: SkySectEngine;
  targetVsIdx: number | null;
  initialFilter: GearSlot | 'all';
  onClose: () => void;
  onRefresh: () => void;
}

const PAGE_SIZE = 4;

export function GearModal({
  engine,
  targetVsIdx,
  initialFilter,
  onClose,
  onRefresh,
}: GearModalProps) {
  const [filter, setFilter] = useState<GearSlot | 'all'>(initialFilter);
  const [recentPull, setRecentPull] = useState<GearItem[]>([]);
  const [page, setPage] = useState(0);

  const st = engine.sect.st;
  const inv = (st.eqInv || []).slice().sort((a, b) => gearScore(b) - gearScore(a));
  const filtered = filter === 'all' ? inv : inv.filter((it) => it.slot === filter);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pagedItems = filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);

  const targetV = targetVsIdx != null ? engine.world.vs[targetVsIdx] : undefined;
  const targetD = targetV?.sx;
  const targetEid = targetV ? engine.sect.eid(targetV) : 0;

  const handlePull = (mode: 'coin1' | 'coin5' | 'ess1') => {
    const res = engine.gachaPull(mode);
    if (res && res.length) {
      setRecentPull(res);
      setPage(0);
      onRefresh();
    }
  };

  const handleEquip = (itemId: string) => {
    if (targetVsIdx == null) return;
    if (engine.equipGear(targetVsIdx, itemId)) {
      onRefresh();
    }
  };

  const handleSalvage = (itemId: string) => {
    const got = engine.salvageGear(itemId);
    if (got > 0) {
      engine.toast(`♻️ ย่อยยุทธภัณฑ์ได้ +${got} 🪙`);
      onRefresh();
    }
  };

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead">
          <h2>🎲 หอสุ่มยุทธภัณฑ์</h2>
          <div className="cardSubMeta">
            🪙 <b>{Math.floor(engine.gems).toLocaleString('en')}</b> · 🔮 แก่นอสูร <b>{Math.floor(st.es)}</b> ·{' '}
            <span style={{ color: '#fff3c4' }}>⚔️ อาวุธเฉพาะสาย · อื่นๆ ใช้ได้ทุกสาย</span>
          </div>
          {targetD && (
            <div style={{ fontSize: 11, color: '#ffe28a', marginTop: 2 }}>
              🎯 สวมใส่ให้ <b>ศิษย์ #{targetEid}</b>{' '}
              {targetD.ln >= 0
                ? `(${LN[targetD.ln].i} ${LN[targetD.ln].n})`
                : '(ยังไม่ปลุกสาย — ใส่ได้เฉพาะหมวก/เกราะ/รองเท้า/กำไล)'}
            </div>
          )}
        </div>

        <div className="cardBody">
          <div className="cardSection">
            <div className="cardSecHead">
              <span>🎲 สุ่มยุทธภัณฑ์</span>
              <span className="cardSecMeta">เลือกจำนวนและระดับที่ต้องการ</span>
            </div>
            <div className="gachaPullRow" style={{ margin: 0 }}>
              <button type="button" className="gachaBtn" onClick={() => handlePull('coin1')}>
                <span>🎲 สุ่ม ×1</span>
                <small>80 🪙</small>
              </button>
              <button type="button" className="gachaBtn" onClick={() => handlePull('coin5')}>
                <span>✨ สุ่ม ×5</span>
                <small>360 🪙 (ประหยัด!)</small>
              </button>
              <button type="button" className="gachaBtn prem" onClick={() => handlePull('ess1')}>
                <span>🔮 สุ่มระดับเซียน</span>
                <small>5 🔮 (การันตี 🟢+)</small>
              </button>
            </div>
          </div>

          {recentPull.length > 0 && (
            <div
              style={{
                background: 'rgba(20,10,4,0.72)',
                border: '1px solid #ffd26a',
                borderRadius: 9,
                padding: '5px 8px',
                marginBottom: 5,
                textAlign: 'left',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: 10.5,
                  fontWeight: 700,
                  color: '#ffe28a',
                  marginBottom: 3,
                }}
              >
                <span>🎁 สุ่มล่าสุด ({recentPull.length} ชิ้น)</span>
                <button
                  type="button"
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#e8d7b6',
                    cursor: 'pointer',
                    fontSize: 11,
                    padding: 0,
                  }}
                  onClick={() => setRecentPull([])}
                >
                  ✕ ซ่อน
                </button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {recentPull.map((it) => {
                  const rc = GEAR_RARITY_COLOR[it.rarity];
                  const check = targetD ? canEquipGear(targetD, it) : { ok: true };
                  return (
                    <div
                      key={it.id}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        padding: '2px 6px',
                        borderRadius: 6,
                        border: `1px solid ${rc}`,
                        background: 'rgba(54,34,16,0.6)',
                        fontSize: 10.5,
                      }}
                    >
                      <b style={{ color: rc }}>
                        {it.icon} {it.name}
                      </b>
                      <span style={{ opacity: 0.85, fontSize: 9.5 }}>
                        [{GEAR_RARITY_NAME[it.rarity]}]
                      </span>
                      {targetD && (
                        <button
                          type="button"
                          className="btn sm"
                          style={{ margin: 0, padding: '1px 6px', fontSize: 9.5 }}
                          disabled={!check.ok}
                          title={check.reason}
                          onClick={() => handleEquip(it.id)}
                        >
                          ใส่
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="cardSection">
            <div className="cardSecHead">
              <span>🎒 คลังยุทธภัณฑ์ ({inv.length} ชิ้น)</span>
              <button
                type="button"
                className="btn sec sm"
                style={{ margin: 0, padding: '2px 8px', fontSize: 10.5 }}
                onClick={() => {
                  engine.salvageLowGear(0);
                  setPage(0);
                  onRefresh();
                }}
              >
                ♻️ ย่อยธรรมดา
              </button>
            </div>

            <div className="gearToolbar" style={{ marginTop: 0 }}>
              <div className="gearTabs">
                <button
                  type="button"
                  className={filter === 'all' ? 'on' : ''}
                  onClick={() => {
                    setFilter('all');
                    setPage(0);
                  }}
                >
                  ทั้งหมด ({inv.length})
                </button>
                {GEAR_SLOTS.map((sl) => (
                  <button
                    key={sl}
                    type="button"
                    className={filter === sl ? 'on' : ''}
                    onClick={() => {
                      setFilter(sl);
                      setPage(0);
                    }}
                  >
                    {GEAR_SLOT_ICON[sl]} {sl === 'weapon' ? 'อาวุธ' : GEAR_SLOT_LABEL[sl]} (
                    {inv.filter((x) => x.slot === sl).length})
                  </button>
                ))}
              </div>
            </div>

            {filtered.length === 0 ? (
              <div style={{ opacity: 0.78, fontSize: 11.5, padding: '18px 10px', textAlign: 'center' }}>
                ยังไม่มีไอเทมในหมวดนี้ — กดปุ่มสุ่มด้านบนเพื่อหายุทธภัณฑ์เสริมพลังให้ศิษย์!
              </div>
            ) : (
            <div className="gearGrid">
              {pagedItems.map((it) => {
                const rc = GEAR_RARITY_COLOR[it.rarity];
                const check = targetD ? canEquipGear(targetD, it) : { ok: true };
                const reqLn = it.slot === 'weapon' && it.ln != null ? LN[it.ln] : null;
                return (
                  <div
                    key={it.id}
                    className={`gearCard${targetD && !check.ok ? ' locked' : ''}`}
                    style={{ borderColor: rc }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 5 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
                        <span style={{ fontSize: 17, lineHeight: 1 }}>{it.icon}</span>
                        <b
                          style={{
                            color: rc,
                            fontSize: 11.5,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {it.name}
                        </b>
                      </div>
                      <span style={{ fontSize: 9.5, color: rc, fontWeight: 700, flexShrink: 0 }}>
                        [{GEAR_RARITY_NAME[it.rarity]}]
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: 10,
                        color: reqLn ? '#ffd890' : '#bde8b0',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {reqLn ? `🔒 เฉพาะ${reqLn.i} ${reqLn.n}` : `✅ ${GEAR_SLOT_LABEL[it.slot]} · ทุกสาย`}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                      <span style={{ fontSize: 10.5, color: '#fff3c4', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {formatGearStats(it.stats)}
                      </span>
                      <div style={{ display: 'flex', gap: 3, flexShrink: 0 }}>
                        {targetD && (
                          <button
                            type="button"
                            className="btn sm"
                            style={{ margin: 0, padding: '2px 7px', fontSize: 10 }}
                            disabled={!check.ok}
                            title={check.reason}
                            onClick={() => handleEquip(it.id)}
                          >
                            ใส่
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn sec sm"
                          style={{ margin: 0, padding: '2px 7px', fontSize: 10 }}
                          onClick={() => handleSalvage(it.id)}
                        >
                          ♻️+{gearSalvageValue(it)}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {totalPages > 1 && (
            <div className="gearPager">
              <button
                type="button"
                className="btn sec sm"
                disabled={safePage <= 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                ◀ ก่อนหน้า
              </button>
              <span>
                หน้า {safePage + 1} / {totalPages} ({filtered.length} ชิ้น)
              </span>
              <button
                type="button"
                className="btn sec sm"
                disabled={safePage >= totalPages - 1}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              >
                ถัดไป ▶
              </button>
            </div>
          )}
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
