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

export function GearModal({
  engine,
  targetVsIdx,
  initialFilter,
  onClose,
  onRefresh,
}: GearModalProps) {
  const [filter, setFilter] = useState<GearSlot | 'all'>(initialFilter);
  const [recentPull, setRecentPull] = useState<GearItem[]>([]);

  const st = engine.sect.st;
  const inv = (st.eqInv || []).slice().sort((a, b) => gearScore(b) - gearScore(a));
  const filtered = filter === 'all' ? inv : inv.filter((it) => it.slot === filter);

  const targetV = targetVsIdx != null ? engine.world.vs[targetVsIdx] : undefined;
  const targetD = targetV?.sx;
  const targetEid = targetV ? engine.sect.eid(targetV) : 0;

  const handlePull = (mode: 'coin1' | 'coin5' | 'ess1') => {
    const res = engine.gachaPull(mode);
    if (res && res.length) {
      setRecentPull(res);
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
      <div className="card" onClick={(e) => e.stopPropagation()}>
        <h2>🎲 หอสุ่มยุทธภัณฑ์</h2>
        <p style={{ fontSize: 12, marginBottom: 6 }}>
          🪙 <b>{Math.floor(engine.gems).toLocaleString('en')}</b> · 🔮 แก่นอสูร <b>{Math.floor(st.es)}</b>
          <br />
          <span style={{ color: '#ffe28a' }}>⚔️ อาวุธล็อกเฉพาะสายพลัง (ใช้ข้ามสายไม่ได้)</span> · หมวก/เกราะ/รองเท้า/กำไล ใช้ได้ทุกสาย
        </p>

        {targetD && (
          <div
            style={{
              background: 'rgba(199,154,68,0.18)',
              border: '1.5px solid #ffd26a',
              borderRadius: 10,
              padding: '6px 10px',
              marginBottom: 8,
              fontSize: 12,
              textAlign: 'left',
            }}
          >
            🎯 โหมดสวมใส่ให้ <b>ศิษย์ #{targetEid}</b>{' '}
            {targetD.ln >= 0 ? (
              <span style={{ color: '#ffe28a' }}>
                ({LN[targetD.ln].i} {LN[targetD.ln].n})
              </span>
            ) : (
              <span style={{ color: '#ffaaaa' }}>(ยังไม่ปลุกสาย — ใส่ได้เฉพาะหมวก/เกราะ/รองเท้า/กำไล)</span>
            )}
          </div>
        )}

        <div className="gachaPullRow">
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

        {recentPull.length > 0 && (
          <div
            style={{
              background: 'rgba(20,10,4,0.72)',
              border: '1.5px solid #ffd26a',
              borderRadius: 12,
              padding: 8,
              marginBottom: 8,
              textAlign: 'left',
            }}
          >
            <div style={{ fontSize: 11.5, fontWeight: 700, color: '#ffe28a', marginBottom: 4 }}>
              🎁 ผลการสุ่มล่าสุด
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {recentPull.map((it) => {
                const rc = GEAR_RARITY_COLOR[it.rarity];
                const check = targetD ? canEquipGear(targetD, it) : { ok: true };
                return (
                  <div
                    key={it.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 6,
                      padding: '4px 7px',
                      borderRadius: 8,
                      border: `1px solid ${rc}`,
                      background: 'rgba(54,34,16,0.55)',
                      fontSize: 11.5,
                    }}
                  >
                    <div>
                      <b style={{ color: rc }}>
                        {it.icon} {it.name}
                      </b>{' '}
                      <span style={{ fontSize: 10, opacity: 0.9 }}>
                        [{GEAR_RARITY_NAME[it.rarity]}]
                        {it.slot === 'weapon' && it.ln != null ? ` · 🔒 ${LN[it.ln].n}` : ' · ใช้ได้ทุกสาย'}
                      </span>
                      <div style={{ fontSize: 10.5, color: '#fff3c4' }}>{formatGearStats(it.stats)}</div>
                    </div>
                    {targetD && (
                      <button
                        type="button"
                        className="btn sm"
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

        <div className="gearTabs">
          <button
            type="button"
            className={filter === 'all' ? 'on' : ''}
            onClick={() => setFilter('all')}
          >
            ทั้งหมด ({inv.length})
          </button>
          {GEAR_SLOTS.map((sl) => (
            <button
              key={sl}
              type="button"
              className={filter === sl ? 'on' : ''}
              onClick={() => setFilter(sl)}
            >
              {GEAR_SLOT_ICON[sl]} {sl === 'weapon' ? 'อาวุธ' : GEAR_SLOT_LABEL[sl]} (
              {inv.filter((x) => x.slot === sl).length})
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, marginBottom: 6 }}>
          <button
            type="button"
            className="btn sec sm"
            onClick={() => {
              engine.salvageLowGear(0);
              onRefresh();
            }}
          >
            ♻️ ย่อยระดับธรรมดาทั้งหมด
          </button>
        </div>

        <div className="dl" style={{ maxHeight: '34vh', overflowY: 'auto' }}>
          {filtered.length === 0 ? (
            <div style={{ opacity: 0.78, fontSize: 12, padding: 14, textAlign: 'center' }}>
              ยังไม่มีไอเทมในหมวดนี้ — กดปุ่มสุ่มด้านบนเพื่อหายทธภัณฑ์เสริมพลังให้ศิษย์!
            </div>
          ) : (
            filtered.map((it) => {
              const rc = GEAR_RARITY_COLOR[it.rarity];
              const check = targetD ? canEquipGear(targetD, it) : { ok: true };
              const reqLn = it.slot === 'weapon' && it.ln != null ? LN[it.ln] : null;
              return (
                <div
                  key={it.id}
                  className={`gearCard${targetD && !check.ok ? ' locked' : ''}`}
                  style={{ borderColor: rc }}
                >
                  <div style={{ fontSize: 22 }}>{it.icon}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <b style={{ color: rc, fontSize: 12.5 }}>
                      {it.name} <small>[{GEAR_RARITY_NAME[it.rarity]}]</small>
                    </b>
                    <div style={{ fontSize: 10.5, color: reqLn ? '#ffd890' : '#bde8b0' }}>
                      {reqLn ? `🔒 เฉพาะ${reqLn.i} ${reqLn.n} (ห้ามข้ามสาย)` : `✅ ${GEAR_SLOT_LABEL[it.slot]} · ใช้ได้ทุกสาย`}
                    </div>
                    <div style={{ fontSize: 11, color: '#fff3c4', marginTop: 1 }}>
                      {formatGearStats(it.stats)}
                    </div>
                    {targetD && !check.ok && (
                      <div style={{ fontSize: 10, color: '#ff9c9c', marginTop: 2 }}>{check.reason}</div>
                    )}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    {targetD && (
                      <button
                        type="button"
                        className="btn sm"
                        style={{ margin: 0 }}
                        disabled={!check.ok}
                        title={check.reason}
                        onClick={() => handleEquip(it.id)}
                      >
                        สวมใส่
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn sec sm"
                      style={{ margin: 0, fontSize: 10.5 }}
                      onClick={() => handleSalvage(it.id)}
                    >
                      ♻️ +{gearSalvageValue(it)}🪙
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <button type="button" className="btn sec" style={{ marginTop: 10 }} onClick={onClose}>
          ปิด
        </button>
      </div>
    </div>
  );
}
