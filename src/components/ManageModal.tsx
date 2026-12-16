import { useRef, useState, type ChangeEvent } from 'react';
import { fmtMonsterRespawn, zoneUnlockLv } from '../game/constants';
import type { GraphicsQualityMode, SectLabelMode, SkySectEngine } from '../game/engine';
import { PWAInstallButton, PWAUpdateButton } from './PWAInstallButton';

interface DemonsModalProps {
  engine: SkySectEngine;
  onClose: () => void;
  onRefresh: () => void;
}

function fmtCompact(n: number): string {
  const v = Math.max(0, Math.ceil(n));
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 10_000) return `${Math.round(v / 1000)}k`;
  if (v >= 1_000) return `${(v / 1000).toFixed(1)}k`;
  return String(v);
}

export function DemonsModal({ engine, onClose, onRefresh }: DemonsModalProps) {
  const st = engine.sect.st;
  const el = engine.sect.el_();
  const wt = st.wt || 0;
  const allBossDown =
    st.un >= 4 &&
    engine.sect.bossHP.slice(0, st.un).every((a) => a.every((b) => b.hp <= 0));
  const maxLv = el.reduce((m, v) => Math.max(m, v.sx ? v.sx.lv : 1), 1);

  return (
    <div className="ov" onClick={onClose}>
      <div className="smCard isWide" onClick={(e) => e.stopPropagation()}>
        <div className="smHead">
          <div className="smHeadRow">
            <div className="smHeadLeft">
              <h2 className="smTitle">หมู่เกาะอสูร</h2>
              <span className="smMeta">
                โลก +{wt} · {st.un}/{engine.sect.IS.length} เกาะ · มอน ×{Math.pow(2.5, wt).toFixed(1)} · ดรอป ×{Math.pow(2, wt)}
              </span>
            </div>
            <button type="button" className="smClose" aria-label="ปิดหน้าต่าง" onClick={onClose}>
              ✕
            </button>
          </div>
        </div>

        <div className="smBody">
          <div className="smTableWrap">
            <table className="smTable" aria-label="รายชื่อเกาะอสูรทั้งหมด">
              <colgroup>
                <col style={{ width: '36%' }} />
                <col style={{ width: '38%' }} />
                <col style={{ width: '12%' }} />
                <col style={{ width: '14%' }} />
              </colgroup>
              <thead>
                <tr>
                  <th>เกาะ</th>
                  <th>สถานะบอส</th>
                  <th className="isC">ฆ่า</th>
                  <th className="isR">ไปยัง</th>
                </tr>
              </thead>
              <tbody>
                {engine.sect.IS.map((z, i) => {
                  const locked = i >= st.un;
                  const bossEntry = engine.sect.bossHP[i]?.[0];
                  const hp = bossEntry?.hp ?? 0;
                  const bossRs = bossEntry?.rs ?? 0;
                  const full = z.hp * (st.m[i] ?? 1);
                  const reqLv = zoneUnlockLv(i);
                  const prevOk = i === 0 || (st.k[i - 1] || 0) > 0;
                  return (
                    <tr key={`${i}-${z.n}`} className={locked ? 'isDim' : ''}>
                      <td
                        style={{ fontWeight: 700, color: locked ? '#4b5563' : '#111827' }}
                        title={`${i + 1}. ${z.n} (${z.lr})`}
                      >
                        {i + 1}. {z.n}
                      </td>
                      <td>
                        {locked ? (
                          <span className="smMuted">
                            {i > 0 && !prevOk ? `บอส ${i} · ` : ''}
                            ศิษย์ Lv.{maxLv}/{reqLv}
                          </span>
                        ) : hp > 0 ? (
                          <span className="smInfo">
                            HP {fmtCompact(hp)}/{fmtCompact(full)}
                          </span>
                        ) : (
                          <span className="smOk">เกิดใน {fmtMonsterRespawn(bossRs)}</span>
                        )}
                      </td>
                      <td className="isC smMuted">{locked ? '—' : st.k[i] || 0}</td>
                      <td className="isR">
                        <button
                          type="button"
                          className="smBtn isXs isInfo"
                          onClick={() => {
                            engine.focusZone(i);
                            onClose();
                          }}
                        >
                          {locked ? 'ส่อง' : 'ดู'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {!allBossDown && st.un >= 4 && (
            <div className="smNote">ปราบบอสครบทุกเกาะที่เปิดอยู่เพื่อจุติโลกอสูร +{wt + 1}</div>
          )}
        </div>

        {allBossDown ? (
          <div className="smFoot">
            <button
              type="button"
              className="smBtn isPri"
              onClick={() => {
                engine.sect.tierUp();
                onRefresh();
              }}
            >
              จุติโลกอสูร +{wt + 1}
            </button>
            <button type="button" className="smBtn isFit" onClick={onClose}>
              ปิด
            </button>
          </div>
        ) : (
          <div className="smFoot isSpread">
            <span className="smMuted">
              เปิดแล้ว {st.un}/{engine.sect.IS.length} เกาะ
            </span>
            <button type="button" className="smBtn isFit" onClick={onClose}>
              ปิด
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

const QUALITY_PRESETS: { id: GraphicsQualityMode; label: string }[] = [
  { id: 'auto', label: 'อัตโนมัติ' },
  { id: 'high', label: 'สูง' },
  { id: 'balanced', label: 'กลาง' },
  { id: 'low', label: 'ต่ำ' },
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
      engine.toast('ดาวน์โหลดไฟล์เซฟแล้ว');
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
    reader.onerror = () => engine.toast('ไม่สามารถอ่านไฟล์เซฟได้');
    reader.readAsText(file);
  };

  return (
    <div className="ov" onClick={onClose}>
      <div className="smCard" onClick={(e) => e.stopPropagation()}>
        <div className="smHead">
          <div className="smHeadRow">
            <h2 className="smTitle">ตั้งค่า</h2>
            <button type="button" className="smClose" aria-label="ปิดหน้าต่าง" onClick={onClose}>
              ✕
            </button>
          </div>
        </div>

        <div className="smBody">
          <div className="smList">
            <div className="smListItem">
              <span className="smListTitle">หน้าจอเต็ม</span>
              <button
                type="button"
                data-fs-toggle="1"
                className={`smBtn isXs${isFullscreen ? ' isOk' : ''}`}
                onClick={onToggleFullscreen}
              >
                {isFullscreen ? 'เปิดอยู่' : 'ปิดอยู่'}
              </button>
            </div>

            <div className="smListItem">
              <span className="smListTitle">ป้ายชื่อบนเกาะ</span>
              <button
                type="button"
                className="smBtn isXs isInfoSoft"
                onClick={() => {
                  engine.cycleLabelMode();
                  onRefresh();
                }}
              >
                {labelMode === 'clean' ? 'กระชับ' : labelMode === 'off' ? 'ซ่อน' : 'ทั้งหมด'}
              </button>
            </div>

            <div className="smListItem">
              <div className="smListMain">
                <div className="smListTop" style={{ marginBottom: 4 }}>
                  <span className="smListTitle">คุณภาพภาพ 3D</span>
                  {qualityMode === 'auto' && (
                    <span className="smMuted">
                      ตอนนี้: {perfTier === 0 ? 'สูง' : perfTier === 1 ? 'กลาง' : 'ต่ำ'}
                    </span>
                  )}
                </div>
                <div className="smSeg isFull" role="group" aria-label="คุณภาพภาพ 3D">
                  {QUALITY_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className={qualityMode === preset.id ? 'on' : ''}
                      aria-pressed={qualityMode === preset.id}
                      onClick={() => {
                        engine.setQualityMode(preset.id);
                        onRefresh();
                      }}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="smListItem">
              <div className="smListMain">
                <div className="smListTop">
                  <span className="smListTitle">เสียงเกม</span>
                  <button
                    type="button"
                    className={`smBtn isXs${mute ? '' : ' isOk'}`}
                    onClick={() => syncAudio(mvol, svol, !mute)}
                  >
                    {mute ? 'ปิดเสียง' : 'เปิดเสียง'}
                  </button>
                </div>
                <div className={`smSliderPair${mute ? ' isMuted' : ''}`}>
                  <label className="smRangeRow">
                    <span>เพลง</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(mvol * 100)}
                      onChange={(e) => syncAudio(Number(e.target.value) / 100, svol, mute)}
                    />
                    <span className="smMuted" style={{ textAlign: 'right' }}>
                      {Math.round(mvol * 100)}%
                    </span>
                  </label>
                  <label className="smRangeRow">
                    <span>เอฟเฟกต์</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(svol * 100)}
                      onChange={(e) => syncAudio(mvol, Number(e.target.value) / 100, mute)}
                    />
                    <span className="smMuted" style={{ textAlign: 'right' }}>
                      {Math.round(svol * 100)}%
                    </span>
                  </label>
                </div>
              </div>
            </div>

            <div className="smListItem">
              <div className="smListMain">
                <div className="smListTop" style={{ marginBottom: 5 }}>
                  <span className="smListTitle">ข้อมูลเซฟ</span>
                  <span className="smMuted">{lastSaveInfo}</span>
                </div>
                <div className="smGrid3">
                  <button type="button" className="smBtn isXs isOk" onClick={() => engine.saveGame(true)}>
                    บันทึก
                  </button>
                  <button
                    type="button"
                    className="smBtn isXs isInfoSoft"
                    onClick={() => {
                      setConfirmReset(false);
                      setSaveCode(engine.exportSaveCode());
                      setSaveIoOpen(true);
                    }}
                  >
                    ส่งออก/นำเข้า
                  </button>
                  <button
                    type="button"
                    className="smBtn isXs isDanger"
                    onClick={() => {
                      setSaveIoOpen(false);
                      setConfirmReset(true);
                    }}
                  >
                    ล้างเซฟ
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="smPwaRow">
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

        <div className="smFoot">
          <button type="button" className="smBtn isInfoSoft" onClick={onOpenHowToPlay}>
            วิธีเล่น
          </button>
          <button type="button" className="smBtn" onClick={onReturnHome}>
            หน้าแรก
          </button>
          <button type="button" className="smBtn isPri" onClick={onClose}>
            กลับเกม
          </button>
        </div>

        {saveIoOpen && (
          <div className="smSheetBackdrop" onClick={() => setSaveIoOpen(false)}>
            <div className="smSheet" onClick={(e) => e.stopPropagation()}>
              <div className="smHead">
                <div className="smHeadRow">
                  <h3 className="smTitle">ส่งออก / นำเข้าเซฟ</h3>
                  <button
                    type="button"
                    className="smClose"
                    aria-label="ปิด"
                    onClick={() => setSaveIoOpen(false)}
                  >
                    ✕
                  </button>
                </div>
              </div>
              <div className="smBody">
                <textarea
                  className="smTextarea"
                  value={saveCode}
                  onChange={(e) => setSaveCode(e.target.value)}
                  rows={4}
                  placeholder="วางรหัสเซฟหรือ JSON เพื่อนำเข้า..."
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,.txt,application/json,text/plain"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <div className="smGrid2">
                  <button type="button" className="smBtn isXs isInfoSoft" onClick={handleDownloadSaveFile}>
                    ดาวน์โหลด (.json)
                  </button>
                  <button
                    type="button"
                    className="smBtn isXs isInfoSoft"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    เลือกไฟล์
                  </button>
                </div>
              </div>
              <div className="smFoot">
                <button type="button" className="smBtn isInfo" onClick={handleCopySave}>
                  คัดลอก
                </button>
                <button
                  type="button"
                  className="smBtn isPri"
                  onClick={() => {
                    if (!engine.importSaveCode(saveCode)) {
                      engine.toast('รหัสเซฟไม่ถูกต้อง');
                    }
                  }}
                >
                  นำเข้า &amp; โหลด
                </button>
              </div>
            </div>
          </div>
        )}

        {confirmReset && (
          <div className="smSheetBackdrop" onClick={() => setConfirmReset(false)}>
            <div className="smSheet" onClick={(e) => e.stopPropagation()}>
              <div className="smHead">
                <div className="smHeadRow">
                  <h3 className="smTitle">ยืนยันล้างเซฟ</h3>
                  <button
                    type="button"
                    className="smClose"
                    aria-label="ปิด"
                    onClick={() => setConfirmReset(false)}
                  >
                    ✕
                  </button>
                </div>
              </div>
              <div className="smBody">
                <p className="smListWrap" style={{ margin: 0, fontSize: '12px' }}>
                  การล้างเซฟจะลบความคืบหน้า ศิษย์ และอุปกรณ์ทั้งหมดเพื่อเริ่มใหม่ ยืนยันหรือไม่?
                </p>
              </div>
              <div className="smFoot">
                <button type="button" className="smBtn" onClick={() => setConfirmReset(false)}>
                  ยกเลิก
                </button>
                <button
                  type="button"
                  className="smBtn isDangerSolid"
                  onClick={() => engine.resetSaveAndReload()}
                >
                  ยืนยันล้างเซฟ
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
