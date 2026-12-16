import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { fmtMonsterRespawn, zoneUnlockLv } from '../game/constants';
import type { GraphicsQualityMode, SectLabelMode, SkySectEngine } from '../game/engine';
import { getEternalEnemyCp } from '../game/tower';
import { PWAInstallButton, PWAUpdateButton } from './PWAInstallButton';

const ZONE_PAGE_SIZE = 4;

interface DemonsModalProps {
  engine: SkySectEngine;
  onClose: () => void;
  onRefresh: () => void;
}

export function DemonsModal({ engine, onClose, onRefresh }: DemonsModalProps) {
  const [zonePage, setZonePage] = useState(0);
  const [, setLiveTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setLiveTick((t) => t + 1), 500);
    return () => window.clearInterval(id);
  }, []);

  const st = engine.sect.st;
  const el = engine.sect.el_();
  const wt = st.wt || 0;
  const allBossDown =
    st.un >= 4 &&
    engine.sect.bossHP.slice(0, st.un).every((a) => a.every((b) => b.hp <= 0));
  const maxLv = el.reduce((m, v) => Math.max(m, v.sx ? v.sx.lv : 1), 1);

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady cardManage" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead manageHead">
          <div className="manageHeadTop">
            <h2>🐉 หมู่เกาะอสูร</h2>
            <div className="manageHeadRight">
              <div className="manageHeadMeta">
                <span>🌐 โลกอสูร +{wt}</span>
                <span aria-hidden="true">·</span>
                <span>ปลดล็อค {st.un}/{engine.sect.IS.length} เกาะ</span>
              </div>
              <button type="button" className="modalCloseX" aria-label="ปิดหน้าต่าง" onClick={onClose}>
                ✕
              </button>
            </div>
          </div>
        </div>

        <div className="cardBody">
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
              {allBossDown ? (
                <span className="sectExpandPct isReady">✨ พร้อมจุติโลกอสูร +{wt + 1}</span>
              ) : (
                <span className="cardSecMeta">ปราบบอสครบทุกเกาะที่เปิดเพื่อจุติ</span>
              )}
            </div>
          </div>

          <div className="cardSection">
            <div className="cardSecHead">
              <span>🐉 เกาะและบอสประจำถิ่น ({engine.sect.IS.length} แห่ง)</span>
              {engine.sect.IS.length > ZONE_PAGE_SIZE && (() => {
                const totalZonePages = Math.max(
                  1,
                  Math.ceil(engine.sect.IS.length / ZONE_PAGE_SIZE)
                );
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
                const totalZonePages = Math.max(
                  1,
                  Math.ceil(engine.sect.IS.length / ZONE_PAGE_SIZE)
                );
                const safeZP = Math.min(zonePage, totalZonePages - 1);
                return engine.sect.IS.slice(
                  safeZP * ZONE_PAGE_SIZE,
                  (safeZP + 1) * ZONE_PAGE_SIZE
                ).map((z, idx) => {
                  const i = safeZP * ZONE_PAGE_SIZE + idx;
                  const locked = i >= st.un;
                  const bossEntry = engine.sect.bossHP[i]?.[0];
                  const hp = bossEntry?.hp ?? 0;
                  const bossRs = bossEntry?.rs ?? 0;
                  const full = z.hp * (st.m[i] ?? 1);
                  const bossCp = getEternalEnemyCp({
                    maxHp: full,
                    atk: z.atk * (st.m[i] ?? 1),
                    def: 0,
                  });
                  const reqLv = zoneUnlockLv(i);
                  const prevOk = i === 0 || (st.k[i - 1] || 0) > 0;
                  return (
                    <div
                      key={`${i}-${z.n}`}
                      className={`zoneCard${locked ? ' isLocked' : ''}`}
                    >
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
                          <div style={{ fontSize: 10.5, color: '#9df0ff', fontWeight: 700, marginTop: 2 }}>
                            ⚡ พลังรบบอส: {bossCp.toLocaleString('en')}
                          </div>
                          <div style={{ fontSize: 10.5, opacity: 0.88, marginTop: 1 }}>
                            {hp > 0
                              ? `บอส HP: ${Math.max(0, Math.ceil(hp)).toLocaleString('en')} / ${Math.ceil(full).toLocaleString('en')}`
                              : `✨ บอสเกิดใหม่ใน ${fmtMonsterRespawn(bossRs)}`}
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
        </div>

        {allBossDown && (
          <div className="cardFoot">
            <button
              type="button"
              className="btn sm"
              onClick={() => {
                engine.sect.tierUp();
                onRefresh();
              }}
            >
              🌐 จุติโลกอสูร +{wt + 1}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

interface SettingsModalProps {
  engine: SkySectEngine;
  lastSaveInfo: string;
  labelMode: SectLabelMode;
  qualityMode: GraphicsQualityMode;
  perfTier: 0 | 1 | 2;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onRefresh: () => void;
  onClose: () => void;
  onOpenHowToPlay: () => void;
  onReturnHome: () => void;
}

const QUALITY_PRESETS: { id: GraphicsQualityMode; label: string; desc: string }[] = [
  { id: 'auto', label: 'อัตโนมัติ', desc: 'ปรับความละเอียดตามความลื่นของเครื่อง' },
  { id: 'high', label: 'สวยคมชัด', desc: 'ความละเอียดสูงสุด · เงาครบ · ภาพคมชัด' },
  { id: 'balanced', label: 'สมดุล', desc: 'ความละเอียดกลาง · มีเงา · ลื่นไหล' },
  { id: 'low', label: 'ประหยัดแบต', desc: 'ลื่นสุด · ปิดเงา' },
];

export function SettingsModal({
  engine,
  lastSaveInfo,
  labelMode,
  qualityMode,
  perfTier,
  isFullscreen,
  onToggleFullscreen,
  onRefresh,
  onClose,
  onOpenHowToPlay,
  onReturnHome,
}: SettingsModalProps) {
  const [mvol, setMvol] = useState(engine.audio.mvol);
  const [svol, setSvol] = useState(engine.audio.svol);
  const [mute, setMute] = useState(!!engine.audio.mute);
  const [saveIoOpen, setSaveIoOpen] = useState(false);
  const [saveCode, setSaveCode] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const syncAudio = (m: number, s: number, mu: boolean) => {
    setMvol(m);
    setSvol(s);
    setMute(mu);
    engine.setAudio(m, s, mu);
  };

  const handleCopySave = () => {
    if (!saveCode.trim()) return;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(saveCode)
        .then(() => engine.toast('คัดลอกรหัสเซฟแล้ว'))
        .catch(() => engine.toast('กรุณาคัดลอกจากช่องข้อความด้วยตนเอง'));
    } else {
      engine.toast('กรุณาคัดลอกจากช่องข้อความด้วยตนเอง');
    }
  };

  const handleDownloadSaveFile = () => {
    const json = engine.exportSaveJson();
    if (!json) {
      engine.toast('ยังไม่มีข้อมูลเซฟสำหรับดาวน์โหลด');
      return;
    }
    try {
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const d = new Date();
      const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
      a.href = url;
      a.download = `sky-sect-save-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      engine.toast('💾 ดาวน์โหลดไฟล์เซฟแล้ว');
    } catch {
      engine.toast('ไม่สามารถดาวน์โหลดไฟล์เซฟได้');
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      if (!engine.importSaveCode(text)) {
        engine.toast('ไฟล์เซฟไม่ถูกต้อง หรือเสียหาย');
      }
    };
    reader.onerror = () => {
      engine.toast('ไม่สามารถอ่านไฟล์เซฟได้');
    };
    reader.readAsText(file);
  };

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady cardSettings" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead hasCloseBtn">
          <h2>⚙️ ตั้งค่า</h2>
          <button type="button" className="modalCloseX" aria-label="ปิดหน้าต่าง" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="cardBody setBody">
          <div className="cardSection">
            <div className="cardSecHead">
              <span>🖥️ หน้าจอ &amp; แอป</span>
            </div>
            <div className="setToggleGrid isTwo">
              <div className="setToggleItem">
                <span className="setToggleLabel">⛶ หน้าจอ</span>
                <button
                  type="button"
                  data-fs-toggle="1"
                  className={`btn sm${isFullscreen ? '' : ' sec'}`}
                  onClick={onToggleFullscreen}
                >
                  {isFullscreen ? 'เต็มจอ' : 'ขยายเต็มจอ'}
                </button>
              </div>
              <div className="setToggleItem">
                <span className="setToggleLabel">🏷️ ป้ายบนเกาะ</span>
                <button
                  type="button"
                  className={`btn sm${labelMode === 'off' ? ' sec' : ''}`}
                  title="สลับการแสดงป้ายชื่อบนเกาะ: กระชับ / ทั้งหมด / ซ่อน"
                  onClick={() => {
                    engine.cycleLabelMode();
                    onRefresh();
                  }}
                >
                  {labelMode === 'clean'
                    ? 'กระชับ'
                    : labelMode === 'off'
                      ? 'ซ่อน'
                      : 'ทั้งหมด'}
                </button>
              </div>
            </div>
            {(() => {
              const autoResolvedId: Exclude<GraphicsQualityMode, 'auto'> =
                perfTier === 0 ? 'high' : perfTier === 1 ? 'balanced' : 'low';
              const autoResolvedPreset =
                QUALITY_PRESETS.find((p) => p.id === autoResolvedId) ?? QUALITY_PRESETS[2];
              const activeDesc =
                qualityMode === 'auto'
                  ? `กำลังใช้: ${autoResolvedPreset.label} · ${autoResolvedPreset.desc}`
                  : QUALITY_PRESETS.find((p) => p.id === qualityMode)?.desc;

              return (
                <div className="setQualityBox">
                  <div className="setQualityHead">
                    <span className="setToggleLabel">✨ คุณภาพภาพ 3D</span>
                    <small className="setQualityHint">{activeDesc}</small>
                  </div>
                  <div className="setQualityBtns" role="group" aria-label="คุณภาพภาพ 3D">
                    {QUALITY_PRESETS.map((preset) => {
                      const isSelected = qualityMode === preset.id;
                      const isAutoPicked =
                        qualityMode === 'auto' && preset.id === autoResolvedId;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          className={`${isSelected ? 'on' : ''}${
                            isAutoPicked ? ' isAutoPicked' : ''
                          }`.trim()}
                          title={preset.desc}
                          aria-pressed={isSelected}
                          onClick={() => {
                            engine.setQualityMode(preset.id);
                            onRefresh();
                          }}
                        >
                          <span className="setQualityLabel">{preset.label}</span>
                          {preset.id === 'auto' ? (
                            <small className="setQualitySub">
                              {isSelected ? `ใช้: ${autoResolvedPreset.label}` : 'เลือกให้ตามเครื่อง'}
                            </small>
                          ) : isAutoPicked ? (
                            <small className="setQualitySub">ใช้อยู่</small>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
            <div className="setInstallRow">
              <PWAUpdateButton
                variant="settings"
                onBeforeUpdate={() => engine.saveGame(false)}
                onStatusMessage={(msg) => engine.toast(msg)}
              />
              <PWAInstallButton
                variant="settings"
                onInstalled={() => engine.toast('ติดตั้งแอปลงเครื่องแล้ว!')}
              />
            </div>
          </div>

          <div className="cardSection">
            <div className="cardSecHead">
              <span>{mute ? '🔇' : '🔊'} เสียงเกม</span>
              <button
                type="button"
                className={`btn sm setAudioMuteBtn${mute ? ' sec' : ''}`}
                onClick={() => syncAudio(mvol, svol, !mute)}
              >
                {mute ? '🔇 ปิดเสียงอยู่' : '🔊 เปิดเสียง'}
              </button>
            </div>
            <div className={`setSliderGrid${mute ? ' isMuted' : ''}`}>
              <div className="setSliderItem">
                <div className="setSliderHead">
                  <span>🎵 เพลงประกอบ</span>
                  <span className="setSliderVal">{Math.round(mvol * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  aria-label="ระดับเสียงเพลงประกอบ"
                  value={Math.round(mvol * 100)}
                  onChange={(e) => syncAudio(Number(e.target.value) / 100, svol, mute)}
                />
              </div>
              <div className="setSliderItem">
                <div className="setSliderHead">
                  <span>🔊 เอฟเฟกต์</span>
                  <span className="setSliderVal">{Math.round(svol * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  aria-label="ระดับเสียงเอฟเฟกต์"
                  value={Math.round(svol * 100)}
                  onChange={(e) => syncAudio(mvol, Number(e.target.value) / 100, mute)}
                />
              </div>
            </div>
          </div>

          <div className="cardSection">
            <div className="cardSecHead">
              <span>💾 ข้อมูลเซฟ</span>
              <span className="cardSecMeta">{lastSaveInfo}</span>
            </div>

            <div className="setActionGrid isThree">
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
                className={`btn sm${saveIoOpen ? '' : ' sec'}`}
                onClick={() => {
                  setConfirmReset(false);
                  setSaveCode(engine.exportSaveCode());
                  setSaveIoOpen(true);
                }}
              >
                📤 ส่งออก / นำเข้า
              </button>
              <button
                type="button"
                className="btn sec sm isDanger"
                onClick={() => {
                  setSaveIoOpen(false);
                  setConfirmReset(true);
                }}
              >
                🗑 ล้างเซฟ
              </button>
            </div>
          </div>
        </div>

        {saveIoOpen && (
          <div className="detailInspectBackdrop" onClick={() => setSaveIoOpen(false)}>
            <div className="detailInspectSheet isCompactSheet" onClick={(e) => e.stopPropagation()}>
              <div className="detailInspectHead">
                <b>📤 ส่งออก / นำเข้ารหัสเซฟ</b>
                <button
                  type="button"
                  className="detailInspectClose"
                  aria-label="ปิดหน้าต่างเซฟ"
                  onClick={() => setSaveIoOpen(false)}
                >
                  ✕
                </button>
              </div>
              <textarea
                className="setSaveTextarea"
                value={saveCode}
                onChange={(e) => setSaveCode(e.target.value)}
                rows={4}
                placeholder="วางรหัสเซฟหรือ JSON ที่นี่เพื่อนำเข้า หรือคัดลอกรหัสเพื่อสำรอง..."
              />
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,.txt,application/json,text/plain"
                className="hidden"
                onChange={handleFileChange}
              />
              <div className="setSaveFileRow">
                <button
                  type="button"
                  className="btn sec sm"
                  onClick={handleDownloadSaveFile}
                >
                  💾 ดาวน์โหลดไฟล์ (.json)
                </button>
                <button
                  type="button"
                  className="btn sec sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  📂 นำเข้าจากไฟล์
                </button>
              </div>
              <div className="detailInspectFoot">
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
                <button type="button" className="btn sec sm" onClick={handleCopySave}>
                  📋 คัดลอก
                </button>
                <button
                  type="button"
                  className="btn sec sm"
                  onClick={() => setSaveIoOpen(false)}
                >
                  ปิด
                </button>
              </div>
            </div>
          </div>
        )}

        {confirmReset && (
          <div className="detailInspectBackdrop" onClick={() => setConfirmReset(false)}>
            <div className="detailInspectSheet isCompactSheet isDangerSheet" onClick={(e) => e.stopPropagation()}>
              <div className="detailInspectHead">
                <b>⚠️ ยืนยันการล้างข้อมูลเซฟ</b>
                <button
                  type="button"
                  className="detailInspectClose"
                  aria-label="ปิดหน้าต่างยืนยัน"
                  onClick={() => setConfirmReset(false)}
                >
                  ✕
                </button>
              </div>
              <p className="setWarnText">
                การล้างเซฟจะลบความคืบหน้า ศิษย์ และยุทธภัณฑ์ทั้งหมดเพื่อเริ่มเกมใหม่ ยืนยันหรือไม่?
              </p>
              <div className="detailInspectFoot">
                <button
                  type="button"
                  className="btn sm isDangerSolid"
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
            </div>
          </div>
        )}

        <div className="cardFoot">
          <button type="button" className="btn sec sm" onClick={onOpenHowToPlay}>
            ❓ วิธีเล่น
          </button>
          <button type="button" className="btn sec sm" onClick={onReturnHome}>
            🏠 หน้าแรก
          </button>
          <button type="button" className="btn sm" onClick={onClose}>
            ▶ กลับสู่เกม
          </button>
        </div>
      </div>
    </div>
  );
}
