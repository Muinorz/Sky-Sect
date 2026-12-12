import { useState } from 'react';
import { zoneUnlockLv } from '../game/constants';
import type { SectLabelMode, SkySectEngine } from '../game/engine';

interface ManageModalProps {
  engine: SkySectEngine;
  onClose: () => void;
  onRefresh: () => void;
}

const ZONE_PAGE_SIZE = 4;

export function ManageModal({ engine, onClose, onRefresh }: ManageModalProps) {
  const [tab, setTab] = useState(0);
  const [zonePage, setZonePage] = useState(0);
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
  const allBossDown =
    st.un >= 4 &&
    engine.sect.bossHP.slice(0, st.un).every((a) => a.every((b) => b.hp <= 0));
  const maxLv = el.reduce((m, v) => Math.max(m, v.sx ? v.sx.lv : 1), 1);

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead">
          <h2>⚙️ จัดการสำนัก</h2>
          <div className="tabs" style={{ marginBottom: 0 }}>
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
        </div>

        <div className="cardBody">

        {tab === 0 && (
          <>
            <div className="cardSection">
              <div className="cardSecHead">
                <span>📜 นโยบายและคำสั่งรบ</span>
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

              <div className="au" style={{ marginBottom: 0 }}>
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
            </div>

            <div className="cardSection">
              <div className="cardSecHead">
                <span>🤖 ระบบอัตโนมัติ</span>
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
          </>
        )}

        {tab === 1 && (
          <div className="cardSection">
            <div className="cardSecHead">
              <span>🌟 จัดการศิษย์และสุสานเซียน</span>
            </div>
            <div className="au">
              <div>
                <b>🛏 เรือนพักศิษย์</b>
                <br />
                <small style={{ opacity: 0.85 }}>
                  ศิษย์เอก {el.length}/{dr} คน · LV.{engine.sect.BL(40)}
                </small>
              </div>
            </div>
            <div className="au" style={{ marginBottom: 0 }}>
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
          <div className="cardSection">
            <div className="cardSecHead">
              <span>🏝️ พัฒนาเกาะและคลังวัตถุดิบ</span>
            </div>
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
            <div className="au" style={{ marginBottom: 0 }}>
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
          <>
            <div className="cardSection">
              <div className="cardSecHead">
                <span>🌐 ระดับโลกอสูร +{wt}</span>
                <span className="cardSecMeta">ปลดล็อค {st.un} เกาะ</span>
              </div>
              <div className="au" style={{ marginBottom: 0 }}>
                <div>
                  <b>ความแกร่งและอัตราของดรอป</b>
                  <br />
                  <small style={{ opacity: 0.85 }}>
                    มอนแกร่ง ×{Math.pow(2.5, wt).toFixed(1)} · ดรอป ×{Math.pow(2, wt)}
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
            </div>

            <div className="cardSection">
              <div className="cardSecHead">
                <span>🐉 หมู่เกาะอสูร ({engine.sect.IS.length} แห่ง)</span>
                {engine.sect.IS.length > ZONE_PAGE_SIZE && (() => {
                  const totalZonePages = Math.max(1, Math.ceil(engine.sect.IS.length / ZONE_PAGE_SIZE));
                  const safeZP = Math.min(zonePage, totalZonePages - 1);
                  return (
                    <div className="inlinePager">
                      <button
                        type="button"
                        className="btn sec sm"
                        disabled={safeZP <= 0}
                        onClick={() => setZonePage((p) => Math.max(0, p - 1))}
                      >
                        ◀
                      </button>
                      <span>
                        {safeZP + 1}/{totalZonePages}
                      </span>
                      <button
                        type="button"
                        className="btn sec sm"
                        disabled={safeZP >= totalZonePages - 1}
                        onClick={() => setZonePage((p) => Math.min(totalZonePages - 1, p + 1))}
                      >
                        ▶
                      </button>
                    </div>
                  );
                })()}
              </div>
              <div className="zoneGrid" style={{ marginTop: 0 }}>
                {(() => {
                  const totalZonePages = Math.max(1, Math.ceil(engine.sect.IS.length / ZONE_PAGE_SIZE));
                  const safeZP = Math.min(zonePage, totalZonePages - 1);
                  return engine.sect.IS.slice(safeZP * ZONE_PAGE_SIZE, (safeZP + 1) * ZONE_PAGE_SIZE).map((z, idx) => {
                  const i = safeZP * ZONE_PAGE_SIZE + idx;
                  const locked = i >= st.un;
                  const hp = engine.sect.bossHP[i]?.[0]?.hp ?? 0;
                  const full = z.hp * (st.m[i] ?? 1);
                  const reqLv = zoneUnlockLv(i);
                  const prevOk = i === 0 || (st.k[i - 1] || 0) > 0;
                  return (
                    <div key={`${i}-${z.n}`} className={`zoneCard${locked ? ' isLocked' : ''}`}>
                      <div className="zoneCardHead">
                        <div style={{ fontWeight: 700, color: locked ? '#cfdcf0' : '#ffe8a3' }}>
                          {locked ? '🌫️ ' : ''}
                          {i + 1}. {z.n} ({z.lr})
                        </div>
                        <button
                          type="button"
                          className="zoneJumpBtn"
                          onClick={() => {
                            engine.focusZone(i);
                            onClose();
                          }}
                        >
                          {locked ? '🌫️ ส่องหมอก' : '👁️ ดู'}
                        </button>
                      </div>
                      {locked ? (
                        <>
                          <div style={{ fontSize: 10.5, color: '#b7cbe6', marginTop: 2 }}>
                            🔒 ปกคลุมด้วยหมอกทมิฬ
                          </div>
                          <div style={{ fontSize: 10, color: '#dce6f5', marginTop: 2 }}>
                            {i > 0 ? `ปราบบอสชั้น ${i} ${prevOk ? '✅' : '⏳'} · ` : ''}
                            ศิษย์ Lv.{maxLv}/{reqLv} {maxLv >= reqLv ? '✅' : '⏳'}
                          </div>
                        </>
                      ) : (
                        <>
                          <div style={{ fontSize: 10.5, opacity: 0.88, marginTop: 2 }}>
                            บอส HP: {Math.max(0, Math.ceil(hp)).toLocaleString('en')} /{' '}
                            {Math.ceil(full).toLocaleString('en')}
                          </div>
                          <div style={{ fontSize: 10, color: '#b8f5c8', marginTop: 1 }}>
                            ฆ่าแล้ว: {st.k[i] || 0} ครั้ง
                          </div>
                        </>
                      )}
                    </div>
                  );
                });
                })()}
              </div>
            </div>
          </>
        )}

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

interface SettingsModalProps {
  engine: SkySectEngine;
  lastSaveInfo: string;
  spd: number;
  xrOn: boolean;
  labelMode: SectLabelMode;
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
  labelMode,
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
      <div className="card cardSteady" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead">
          <h2>⚙️ ตั้งค่า &amp; ระบบเกม</h2>
        </div>

        <div className="cardBody">
          <div className="setToggleGrid">
            <div className="setToggleItem">
              <span>⏩ ความเร็ว</span>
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
            <div className="setToggleItem">
              <span>👁️ X-Ray หลังตึก</span>
              <button
                type="button"
                className={`btn sm${xrOn ? '' : ' sec'}`}
                onClick={() => {
                  engine.toggleXr();
                  onRefresh();
                }}
              >
                {xrOn ? 'เปิด' : 'ปิด'}
              </button>
            </div>
            <div className="setToggleItem">
              <span>⛶ เต็มจอ</span>
              <button
                type="button"
                data-fs-toggle="1"
                className={`btn sm${isFullscreen ? '' : ' sec'}`}
                onClick={onToggleFullscreen}
              >
                {isFullscreen ? 'เต็มจอ' : 'ขยาย'}
              </button>
            </div>
            <div className="setToggleItem">
              <span>🔇 เสียงเกม</span>
              <button
                type="button"
                className={`btn sm${mute ? ' sec' : ''}`}
                onClick={() => syncAudio(mvol, svol, !mute)}
              >
                {mute ? 'ปิดเสียง' : 'เปิดเสียง'}
              </button>
            </div>
            <div className="setToggleItem" style={{ gridColumn: 'span 2' }}>
              <span>🏷️ ป้ายบนเกาะ</span>
              <button
                type="button"
                className={`btn sm${labelMode === 'off' ? ' sec' : ''}`}
                onClick={() => {
                  engine.cycleLabelMode();
                  onRefresh();
                }}
              >
                {labelMode === 'clean'
                  ? 'กระชับ (แนะนำ)'
                  : labelMode === 'off'
                    ? 'ซ่อน'
                    : 'ทั้งหมด'}
              </button>
            </div>
          </div>

          <div className="setSliderGrid">
            <div className="setSliderItem">
              <span>🎵 เพลงประกอบ ({Math.round(mvol * 100)}%)</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(mvol * 100)}
                onChange={(e) => syncAudio(Number(e.target.value) / 100, svol, mute)}
              />
            </div>
            <div className="setSliderItem">
              <span>🔊 เสียงเอฟเฟกต์ ({Math.round(svol * 100)}%)</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(svol * 100)}
                onChange={(e) => syncAudio(mvol, Number(e.target.value) / 100, mute)}
              />
            </div>
          </div>

          <div className="row" style={{ marginTop: 6 }}>
            <span>💾 บันทึกล่าสุด</span>
            <span style={{ opacity: 0.88, fontSize: 11 }}>{lastSaveInfo}</span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, justifyContent: 'center', marginTop: 5 }}>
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
              📤 นำเข้า/ส่งออกเซฟ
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
              🗑 ล้างเซฟ
            </button>
          </div>

          {saveIoOpen && (
            <div style={{ marginTop: 6 }}>
              <textarea
                value={saveCode}
                onChange={(e) => setSaveCode(e.target.value)}
                rows={2}
                placeholder="วางรหัสเซฟที่นี่เพื่อนำเข้า หรือคัดลอกรหัสเพื่อสำรอง..."
                style={{
                  width: '100%',
                  borderRadius: 8,
                  padding: 6,
                  fontSize: 10.5,
                  border: '1.5px solid #c79a44',
                  background: '#2a1808',
                  color: '#fff6dc',
                }}
              />
              <div style={{ display: 'flex', gap: 5, justifyContent: 'center', marginTop: 4 }}>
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
                marginTop: 6,
                padding: 8,
                borderRadius: 10,
                background: 'rgba(110,30,18,0.45)',
                border: '1.5px solid #f08060',
              }}
            >
              <p style={{ marginBottom: 4 }}>ลบความคืบหน้าทั้งหมดและเริ่มเกมใหม่ใช่หรือไม่?</p>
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
        </div>

        <div className="cardFoot">
          <button type="button" className="btn sm" onClick={onClose}>
            กลับสู่เกม
          </button>
        </div>
      </div>
    </div>
  );
}
