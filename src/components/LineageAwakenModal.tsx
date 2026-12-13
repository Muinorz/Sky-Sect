import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { LINEAGE_KITS, LN } from '../game/constants';
import type { LineageAwakenEvent, LineageCeremonySnapshot } from '../types/game';
import { CharacterPortrait } from './SectArtwork';

interface LineageAwakenModalProps {
  activeCeremony?: LineageCeremonySnapshot | null;
  data?: LineageAwakenEvent | null;
  queueCount?: number;
  topPx?: number;
  onWatch: () => void;
  onWatchDisciple?: (vsIdx: number) => void;
  onClose: () => void;
}

const COMPLETED_AUTO_CLOSE_MS = 5_000;

function formatSecThai(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  if (s >= 60) {
    const m = Math.floor(s / 60);
    const r = s % 60;
    return r > 0 ? `${m}น ${r}วิ` : `${m} นาที`;
  }
  return `${s} วิ`;
}

export function LineageAwakenModal({
  activeCeremony = null,
  data = null,
  queueCount = 0,
  topPx = 56,
  onWatch,
  onWatchDisciple,
  onClose,
}: LineageAwakenModalProps) {
  const [minimized, setMinimized] = useState(true);
  const [doneRemMs, setDoneRemMs] = useState(COMPLETED_AUTO_CLOSE_MS);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Auto-close the non-blocking completion banner after 5 seconds
  useEffect(() => {
    if (!data) return;
    setDoneRemMs(COMPLETED_AUTO_CLOSE_MS);
    const started = Date.now();
    const id = window.setInterval(() => {
      const left = Math.max(0, COMPLETED_AUTO_CLOSE_MS - (Date.now() - started));
      setDoneRemMs(left);
      if (left <= 0) {
        window.clearInterval(id);
        onCloseRef.current();
      }
    }, 120);
    return () => window.clearInterval(id);
  }, [data?.key]);

  if (!activeCeremony && !data) return null;

  // Priority 1: Non-blocking completion card when a ceremony finishes
  if (data) {
    const lnInfo = LN[data.lineageIdx] ?? LN[0];
    const lnColor = `#${(lnInfo.c >>> 0).toString(16).padStart(6, '0')}`;
    const discipleName = data.disciple.name || `ศิษย์ #${data.eid}`;
    const kit = LINEAGE_KITS[data.lineageIdx] ?? LINEAGE_KITS[0];
    const doneRatio = Math.max(0, Math.min(1, doneRemMs / COMPLETED_AUTO_CLOSE_MS));
    const doneSec = Math.max(0, Math.ceil(doneRemMs / 1000));
    const isSwitch = data.mode === 'switch';

    return (
      <aside
        className="lineageDockWrap"
        aria-live="polite"
        style={{ '--ln-color': lnColor, '--lineage-dock-top': `${topPx}px` } as CSSProperties}
      >
        <div className="lineageDockCard isDone">
          <div className="lineageDockHead">
            <span className="lineageDockBadge">
              {isSwitch ? '🔄 เปลี่ยนสายเสร็จสิ้น' : '✨ ปลุกสายพลังสำเร็จ'}
            </span>
            <button
              type="button"
              className="lineageDockMinBtn"
              title="ปิด"
              onClick={onClose}
            >
              ✕
            </button>
          </div>

          <div className="lineageDockMain">
            <div className="lineageDockAvatar">
              <CharacterPortrait
                kind="disciple"
                disciple={data.disciple}
                vsIdx={data.vsIdx}
                ln={data.lineageIdx}
                accentColor={lnColor}
                alt={discipleName}
              />
            </div>
            <div className="lineageDockInfo">
              <div className="lineageDockTitle">
                <b>{discipleName}</b>
                <span className="lineageDockLn" style={{ color: lnColor }}>
                  {lnInfo.i} {lnInfo.n}
                </span>
              </div>
              <div className="lineageDockSub">
                {kit.passive.icon} {kit.passive.name} · {kit.actives[0].icon} {kit.actives[0].name}
              </div>
              {data.stashedWeaponName && (
                <div className="lineageDockNote">📦 เก็บ {data.stashedWeaponName} เข้าคลังแล้ว</div>
              )}
            </div>
          </div>

          <div className="lineageDockActions">
            <button
              type="button"
              className="lineageDockWatchBtn"
              onClick={() => (onWatchDisciple ? onWatchDisciple(data.vsIdx) : onWatch())}
            >
              👁️ ดูศิษย์
            </button>
            <button type="button" className="lineageDockCloseBtn" onClick={onClose}>
              ปิด ({doneSec}วิ)
            </button>
          </div>

          <div className="lineageDockBarTrack" aria-hidden="true">
            <div
              className="lineageDockBarFill"
              style={{ transform: `scaleX(${doneRatio.toFixed(4)})` }}
            />
          </div>
        </div>
      </aside>
    );
  }

  // Priority 2: Non-blocking live 1-minute ceremony tracker at the front of the sect
  const c = activeCeremony!;
  const isSwitch = c.mode === 'switch';
  const oldInfo = c.oldLn >= 0 ? LN[c.oldLn] : null;
  const targetInfo = LN[c.targetLn] ?? LN[0];
  const lnColor = isSwitch
    ? `#${(targetInfo.c >>> 0).toString(16).padStart(6, '0')}`
    : c.remSec <= 10
    ? `#${(targetInfo.c >>> 0).toString(16).padStart(6, '0')}`
    : '#ffd23a';
  const pct =
    c.phase === 'walk'
      ? 0
      : Math.max(0, Math.min(100, ((c.totalSec - c.remSec) / Math.max(1, c.totalSec)) * 100));
  const totalQ = Math.max(queueCount, c.queueCount);

  if (minimized) {
    return (
      <aside
        className="lineageDockWrap"
        aria-live="polite"
        style={{ '--ln-color': lnColor, '--lineage-dock-top': `${topPx}px` } as CSSProperties}
      >
        <div className="lineageDockPill">
          <button
            type="button"
            className="lineageDockPillOpen"
            onClick={() => setMinimized(false)}
            title="ขยายดูรายละเอียดพิธีเลือกสาย"
          >
            <span>☯️</span>
            <b>{c.name}</b>
            <small>{c.phase === 'walk' ? 'เดินไป...' : formatSecThai(c.remSec)}</small>
            {totalQ > 1 && <span className="lineageQueueTag">+{totalQ - 1}</span>}
          </button>
          <button
            type="button"
            className="lineageDockWatchBtn isTiny"
            onClick={onWatch}
            title="เลื่อนกล้องไปชมพิธีที่ลานน้ำพุปราณวิญญาณ"
          >
            👁️
          </button>
          <div className="lineageDockPillTrack" aria-hidden="true">
            <div
              className={`lineageDockBarFill${c.phase === 'walk' ? ' isWalk' : ''}`}
              style={{ width: `${c.phase === 'walk' ? 18 : pct.toFixed(1)}%` }}
            />
          </div>
        </div>
      </aside>
    );
  }

  return (
    <aside
      className="lineageDockWrap"
      aria-live="polite"
      style={{ '--ln-color': lnColor, '--lineage-dock-top': `${topPx}px` } as CSSProperties}
    >
      <div className={`lineageDockCard isRitual${c.phase === 'ritual' ? ' isActive' : ''}`}>
        <div className="lineageDockHead">
          <div className="lineageDockBadges">
            <span className="lineageDockBadge">
              {isSwitch ? '🔄 พิธีเปลี่ยนสายพลัง' : '☯️ พิธีเลือกสาย Lv.10'}
            </span>
            {totalQ > 1 && <span className="lineageQueueTag">คิว +{totalQ - 1}</span>}
          </div>
          <button
            type="button"
            className="lineageDockMinBtn"
            title="ย่อหน้าต่าง"
            onClick={() => setMinimized(true)}
          >
            —
          </button>
        </div>

        <div className="lineageDockMain">
          <div className="lineageDockAvatar">
            <CharacterPortrait
              kind="disciple"
              disciple={c.disciple}
              vsIdx={c.vsIdx}
              ln={c.oldLn}
              accentColor={lnColor}
              alt={c.name}
            />
          </div>
          <div className="lineageDockInfo">
            <div className="lineageDockTitle">
              <b>{c.name}</b>
              <span className="lineageDockTimer">
                {c.phase === 'walk' ? 'กำลังเดิน...' : formatSecThai(c.remSec)}
              </span>
            </div>
            <div className="lineageDockSub">
              {c.phase === 'walk'
                ? 'เดินไปลานน้ำพุปราณวิญญาณให้อาจารย์ทำพิธี'
                : isSwitch && oldInfo
                ? `อาจารย์กำลังทำพิธี: ${oldInfo.i} → ${targetInfo.i} ${targetInfo.n}`
                : c.remSec <= 10
                ? `ชะตาเปิดผนึก! ${targetInfo.i} ${targetInfo.n}`
                : 'อาจารย์กำลังทำพิธีเลือกสายที่ลานน้ำพุปราณวิญญาณ...'}
            </div>
          </div>
        </div>

        <div className="lineageDockBarTrack" aria-hidden="true">
          <div
            className={`lineageDockBarFill${c.phase === 'walk' ? ' isWalk' : ''}`}
            style={{ width: `${c.phase === 'walk' ? 18 : pct.toFixed(1)}%` }}
          />
        </div>

        <div className="lineageDockActions">
          <button
            type="button"
            className="lineageDockWatchBtn isPrimary"
            onClick={onWatch}
            title="เลื่อนกล้องไปที่ลานน้ำพุปราณวิญญาณเพื่อชมอาจารย์ทำพิธี"
          >
            👁️ ดูพิธีลานน้ำพุปราณวิญญาณ
          </button>
          <button
            type="button"
            className="lineageDockCloseBtn"
            onClick={() => setMinimized(true)}
          >
            ย่อ
          </button>
        </div>
      </div>
    </aside>
  );
}
