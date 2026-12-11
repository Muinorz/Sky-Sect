import { useState } from 'react';
import { LR } from '../game/constants';
import type { SkySectEngine } from '../game/engine';

interface ManageModalProps {
  engine: SkySectEngine;
  onClose: () => void;
  onRefresh: () => void;
}

export function ManageModal({ engine, onClose, onRefresh }: ManageModalProps) {
  const [tab, setTab] = useState(0);
  const st = engine.sect.st;
  const el = engine.sect.el_();
  const dr = engine.sect.drm();
  const c = [
    [30, 20, 200],
    [60, 40, 500],
    [110, 80, 800],
    [160, 115, 1300],
  ][engine.world.stage];

  const ec = 3 * (engine.world.stage + 1);
  const canExpand =
    !!c &&
    engine.world.wood >= c[0] &&
    engine.world.stone >= c[1] &&
    engine.gems >= c[2] &&
    st.es >= ec;
  const tombCount = st.tomb || 0;
  const wt = st.wt || 0;
  const tombOk = st.es >= 10 && el.some((v) => v.sx && v.sx.t >= 2);
  const allBossDown = engine.sect.bossHP.every((a) => a.every((b) => b.hp <= 0));

  return (
    <div className="ov" onClick={onClose}>
      <div className="card" onClick={(e) => e.stopPropagation()}>
        <h2>⚙️ จัดการสำนัก</h2>
        <div className="tabs">
          {['⚙️ คำสั่ง', '🌟 ศิษย์', '🏝️ สำนัก', '🐉 อสูร'].map((lbl, idx) => (
            <button
              key={lbl}
              type="button"
              className={tab === idx ? 'on' : ''}
              onClick={() => setTab(idx)}
            >
              {lbl}
            </button>
          ))}
        </div>

        {tab === 0 && (
          <div>
            <div style={{ textAlign: 'left', fontSize: 12, color: '#ffe28a', marginBottom: 4 }}>
              📜 นโยบายสำนัก
            </div>
            <div className="pg">
              {[
                { i: 0, lbl: '🏛️ เร่งก่อสร้าง\nเน้นเศรษฐกิจ' },
                { i: 2, lbl: '⚖️ สมดุล\nพัฒนาควบคู่' },
                { i: 1, lbl: '⚔️ เน้นออกรบ\nส่งบุกเต็มกำลัง' },
              ].map((p) => (
                <button
                  key={p.i}
                  type="button"
                  className={st.pol === p.i ? 'on' : ''}
                  style={{ whiteSpace: 'pre-line' }}
                  onClick={() => {
                    engine.setPolicy(p.i);
                    onRefresh();
                  }}
                >
                  {p.lbl}
                </button>
              ))}
            </div>

            <div className="au">
              <div>
                <b>⚔️ กองกำลังออกรบ</b>
                <br />
                <small style={{ opacity: 0.85 }}>
                  {st.rest
                    ? '🩹 ศิษย์กำลังพักฟื้นหลังแพ้บอส'
                    : st.raid
                    ? 'กำลังรุกคืบบนเกาะอสูรอัตโนมัติ'
                    : 'เรียกศิษย์ทั้งหมดกลับมารักษาตัว'}
                </small>
              </div>
              <button
                type="button"
                className={st.raid ? 'on' : ''}
                onClick={() => {
                  engine.toggleRaid();
                  onRefresh();
                }}
              >
                {st.rest ? '⚔️ สั่งบุกทันที' : st.raid ? '⚔️ ออกรบอยู่' : '🏠 พักอยู่สำนัก'}
              </button>
            </div>

            <div style={{ textAlign: 'left', fontSize: 12, color: '#ffe28a', margin: '8px 0 4px' }}>
              🤖 ระบบอัตโนมัติ
            </div>
            {[
              { idx: 0, title: 'รับศิษย์อัตโนมัติ', desc: 'รับศิษย์เมื่อมีที่ว่างทันที' },
              { idx: 1, title: 'ทะลวงขั้นอัตโนมัติ', desc: 'ใช้เหรียญเมื่อศิษย์ EXP เต็ม' },
              { idx: 2, title: 'ก่อสร้างอัตโนมัติ', desc: 'ชาวบ้านสร้าง/อัปเกรดตึกเอง' },
            ].map((a) => (
              <div key={a.idx} className="au">
                <div>
                  <b>{a.title}</b>
                  <br />
                  <small style={{ opacity: 0.82 }}>{a.desc}</small>
                </div>
                <button
                  type="button"
                  className={st.au[a.idx] ? 'on' : ''}
                  onClick={() => {
                    engine.toggleAuto(a.idx);
                    onRefresh();
                  }}
                >
                  {st.au[a.idx] ? 'เปิด' : 'ปิด'}
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === 1 && (
          <div>
            <div className="au">
              <div>
                <b>🛏 เรือนพักศิษย์</b>
                <br />
                <small style={{ opacity: 0.85 }}>
                  ศิษย์เอก {el.length}/{dr} คน · LV.{engine.sect.BL(40)}
                </small>
              </div>
            </div>
            <div className="au">
              <div>
                <b>⛩️ จุติสุสานเซียน ({tombCount})</b>
                <br />
                <small style={{ opacity: 0.85 }}>
                  โบนัส EXP +{tombCount * 6}% · DMG +{tombCount * 4}% · ต้องการ 🔮 10 + ศิษย์ระดับยอดฝีมือขึ้นไป
                </small>
              </div>
              <button
                type="button"
                className={tombOk ? 'on' : 'off'}
                onClick={() => {
                  engine.ascendDisciple();
                  onRefresh();
                }}
              >
                ⛩️ จุติ
              </button>
            </div>
          </div>
        )}

        {tab === 2 && (
          <div>
            <div className="au">
              <div>
                <b>🏝️ ขยายเกาะลอยฟ้า (ขั้น {engine.world.stage + 1}/5)</b>
                <br />
                <small style={{ opacity: 0.85 }}>
                  {c
                    ? `🪵 ${engine.world.wood | 0}/${c[0]} · 🪨 ${engine.world.stone | 0}/${c[1]} · 🪙 ${engine.gems | 0}/${c[2]} · 🔮 ${st.es | 0}/${ec}`
                    : 'ขยายเกาะถึงขั้นสูงสุดแล้ว!'}
                </small>
              </div>
              {c && (
                <button
                  type="button"
                  className={canExpand ? 'on' : 'off'}
                  onClick={() => {
                    engine.expandIsland();
                    onRefresh();
                  }}
                >
                  🏝️ ขยายเกาะ
                </button>
              )}
            </div>
            <div className="au">
              <div>
                <b>🧬 วัตถุดิบอสูรในคลัง</b>
                <br />
                <small style={{ opacity: 0.9 }}>
                  🦴 กระดูก: {st.mat.b} · 🐺 หนังอสูร: {st.mat.h} · 💧 ดีอสูร: {st.mat.d} · 🔮 แก่นอสูร:{' '}
                  {Math.floor(st.es)}
                </small>
              </div>
            </div>
          </div>
        )}

        {tab === 3 && (
          <div>
            <div className="au">
              <div>
                <b>🌐 ระดับโลกอสูร +{wt}</b>
                <br />
                <small style={{ opacity: 0.85 }}>
                  มอนสเตอร์แกร่ง ×{Math.pow(2.5, wt).toFixed(1)} · ดรอปแพง ×{Math.pow(2, wt)}
                </small>
              </div>
              {allBossDown && (
                <button
                  type="button"
                  className="on"
                  onClick={() => {
                    engine.sect.tierUp();
                    onRefresh();
                  }}
                >
                  🌐 จุติโลกอสูร
                </button>
              )}
            </div>

            {engine.sect.IS.map((z, i) => {
              const hp = engine.sect.bossHP[i][0].hp;
              const full = z.hp * st.m[i];
              return (
                <div key={z.n} className="au">
                  <div>
                    <b>
                      {i + 1}. {z.n} ({LR[Math.min(i, 3)]})
                    </b>
                    <br />
                    <small style={{ opacity: 0.85 }}>
                      บอส HP: {Math.max(0, Math.ceil(hp)).toLocaleString('en')} /{' '}
                      {Math.ceil(full).toLocaleString('en')} · ฆ่าแล้ว: {st.k[i] || 0}
                    </small>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <button type="button" className="btn sec" style={{ marginTop: 10 }} onClick={onClose}>
          ปิด
        </button>
      </div>
    </div>
  );
}

interface SettingsModalProps {
  engine: SkySectEngine;
  lastSaveInfo: string;
  spd: number;
  xrOn: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onRefresh: () => void;
  onClose: () => void;
  onOpenHowToPlay: () => void;
}

export function SettingsModal({
  engine,
  lastSaveInfo,
  spd,
  xrOn,
  isFullscreen,
  onToggleFullscreen,
  onRefresh,
  onClose,
  onOpenHowToPlay,
}: SettingsModalProps) {
  const [mvol, setMvol] = useState(engine.audio.mvol);
  const [svol, setSvol] = useState(engine.audio.svol);
  const [mute, setMute] = useState(!!engine.audio.mute);
  const [saveIoOpen, setSaveIoOpen] = useState(false);
  const [saveCode, setSaveCode] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const syncAudio = (m: number, s: number, mu: boolean) => {
    setMvol(m);
    setSvol(s);
    setMute(mu);
    engine.setAudio(m, s, mu);
  };

  return (
    <div className="ov" onClick={onClose}>
      <div className="card" onClick={(e) => e.stopPropagation()}>
        <h2>⚙️ ตั้งค่า &amp; ระบบเกม</h2>

        <div className="row">
          <span>⏩ ความเร็วเกม</span>
          <button
            type="button"
            className={`btn sm${spd > 1 ? '' : ' sec'}`}
            onClick={() => {
              engine.toggleSpeed();
              onRefresh();
            }}
          >
            {spd > 1 ? 'x2 เร็ว' : 'x1 ปกติ'}
          </button>
        </div>
        <div className="row">
          <span>👁️ โปร่งแสงหลังตึก (X-Ray)</span>
          <button
            type="button"
            className={`btn sm${xrOn ? '' : ' sec'}`}
            onClick={() => {
              engine.toggleXr();
              onRefresh();
            }}
          >
            {xrOn ? 'เปิดอยู่' : 'ปิดอยู่'}
          </button>
        </div>
        <div className="row">
          <span>⛶ โหมดเต็มจอ</span>
          <button
            type="button"
            data-fs-toggle="1"
            className={`btn sm${isFullscreen ? '' : ' sec'}`}
            onClick={onToggleFullscreen}
          >
            {isFullscreen ? 'เต็มจออยู่' : 'ขยายเต็มจอ'}
          </button>
        </div>
        <div className="row">
          <span>🔍 มุมกล้องและซูม</span>
          <button
            type="button"
            className="btn sec sm"
            onClick={() => {
              engine.zoomReset();
              onClose();
            }}
          >
            รีเซ็ตมุมกล้อง
          </button>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid #9a702c', margin: '10px 0' }} />

        <div className="row">
          <span>🎵 เพลงประกอบ</span>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(mvol * 100)}
            onChange={(e) => syncAudio(Number(e.target.value) / 100, svol, mute)}
          />
        </div>
        <div className="row">
          <span>🔊 เสียงเอฟเฟกต์</span>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(svol * 100)}
            onChange={(e) => syncAudio(mvol, Number(e.target.value) / 100, mute)}
          />
        </div>
        <div className="row">
          <span>🔇 ปิดเสียงทั้งหมด</span>
          <button
            type="button"
            className="btn sec sm"
            onClick={() => syncAudio(mvol, svol, !mute)}
          >
            {mute ? 'ปิดอยู่' : 'เปิดอยู่'}
          </button>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid #9a702c', margin: '10px 0' }} />

        <div className="row">
          <span>💾 บันทึกล่าสุด</span>
          <span style={{ opacity: 0.88, fontSize: 12 }}>{lastSaveInfo}</span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center', marginTop: 8 }}>
          <button
            type="button"
            className="btn sec sm"
            onClick={() => {
              engine.saveGame(true);
            }}
          >
            💾 บันทึกทันที
          </button>
          <button
            type="button"
            className="btn sec sm"
            onClick={() => {
              const code = engine.exportSaveCode();
              setSaveCode(code);
              setSaveIoOpen((v) => !v);
            }}
          >
            📤 นำเข้า / ส่งออกเซฟ
          </button>
          <button type="button" className="btn sec sm" onClick={onOpenHowToPlay}>
            ❓ วิธีเล่น
          </button>
          <button
            type="button"
            className="btn sec sm"
            style={{ background: '#7c2b1e', borderColor: '#f08060' }}
            onClick={() => setConfirmReset(true)}
          >
            🗑 ล้างเซฟเริ่มใหม่
          </button>
        </div>

        {saveIoOpen && (
          <div style={{ marginTop: 10 }}>
            <textarea
              value={saveCode}
              onChange={(e) => setSaveCode(e.target.value)}
              rows={3}
              placeholder="วางรหัสเซฟที่นี่เพื่อนำเข้า หรือคัดลอกรหัสเพื่อสำรอง..."
              style={{
                width: '100%',
                borderRadius: 10,
                padding: 8,
                fontSize: 11,
                border: '1.5px solid #c79a44',
                background: '#2a1808',
                color: '#fff6dc',
              }}
            />
            <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 6 }}>
              <button
                type="button"
                className="btn sm"
                onClick={() => {
                  if (!engine.importSaveCode(saveCode)) {
                    engine.toast('รหัสเซฟไม่ถูกต้อง');
                  }
                }}
              >
                📥 นำเข้า &amp; โหลด
              </button>
              <button
                type="button"
                className="btn sec sm"
                onClick={() => setSaveIoOpen(false)}
              >
                ซ่อน
              </button>
            </div>
          </div>
        )}

        {confirmReset && (
          <div
            style={{
              marginTop: 10,
              padding: 10,
              borderRadius: 12,
              background: 'rgba(110,30,18,0.45)',
              border: '1.5px solid #f08060',
            }}
          >
            <p style={{ marginBottom: 6 }}>ลบความคืบหน้าทั้งหมดและเริ่มเกมใหม่ใช่หรือไม่?</p>
            <button
              type="button"
              className="btn sm"
              onClick={() => engine.resetSaveAndReload()}
            >
              ยืนยันล้างเซฟ
            </button>
            <button
              type="button"
              className="btn sec sm"
              onClick={() => setConfirmReset(false)}
            >
              ยกเลิก
            </button>
          </div>
        )}

        <button
          type="button"
          className="btn"
          style={{ marginTop: 12 }}
          onClick={onClose}
        >
          กลับสู่เกม
        </button>
      </div>
    </div>
  );
}
