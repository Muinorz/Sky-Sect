import { useEffect, useState, type CSSProperties } from 'react';
import {
  getLineageColorCss,
  getLineageSpec,
  hasLineage,
  LINEAGE_SPECS,
} from '../game/lineages';
import type { LineageCeremonySnapshot } from '../types/game';
import { CharacterPortrait } from './SectArtwork';

interface LineageAwakenModalProps {
  activeCeremony?: LineageCeremonySnapshot | null;
  queueCount?: number;
  topPx?: number;
  onWatch: () => void;
  onChooseLineage?: (vsIdx: number) => void;
  onExpandedChange?: (expanded: boolean) => void;
}

function formatSecThai(sec: number, showTenths = false): string {
  if (showTenths && sec > 0 && sec <= 3.5) {
    return `${sec.toFixed(1)} วิ`;
  }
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
  queueCount = 0,
  topPx = 56,
  onWatch,
  onChooseLineage,
  onExpandedChange,
}: LineageAwakenModalProps) {
  const [minimized, setMinimized] = useState(true);

  const isVisible = Boolean(activeCeremony);
  const isExpandedCard = isVisible && !minimized;
  useEffect(() => {
    onExpandedChange?.(isExpandedCard);
    return () => {
      onExpandedChange?.(false);
    };
  }, [isExpandedCard, onExpandedChange]);

  if (!activeCeremony) return null;

  // Non-blocking live 1-minute ceremony tracker at the front of the sect
  const c = activeCeremony;
  const isSwitch = c.mode === 'switch';
  const oldInfo = hasLineage(c.oldLn) ? getLineageSpec(c.oldLn) : null;
  const targetInfo = getLineageSpec(hasLineage(c.targetLn) ? c.targetLn : 0);
  const isSuspense = c.phase === 'ritual' && c.remSec <= 8;
  const isFinalLock = c.phase === 'ritual' && c.remSec <= 1.2;
  const reelStep = isSuspense
    ? Math.floor(Math.pow(Math.max(0, 8 - c.remSec), 0.68) * 3.8)
    : 0;
  const reelIdx = isFinalLock
    ? hasLineage(c.targetLn)
      ? c.targetLn
      : 0
    : reelStep % LINEAGE_SPECS.length;
  const reelInfo = LINEAGE_SPECS[reelIdx] ?? targetInfo;
  const lnColor = isSwitch
    ? getLineageColorCss(targetInfo.id)
    : isSuspense
    ? getLineageColorCss((isFinalLock ? targetInfo : reelInfo).id)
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
        <div className={`lineageDockPill${isSuspense ? ' isSuspense' : ''}`}>
          <button
            type="button"
            className="lineageDockPillOpen"
            onClick={() => setMinimized(false)}
            title="ขยายดูรายละเอียดพิธีเลือกสาย"
          >
            <span className="lineagePillAvatar">
              <CharacterPortrait
                kind="disciple"
                disciple={c.disciple}
                vsIdx={c.vsIdx}
                ln={c.oldLn}
                accentColor={lnColor}
                alt={c.name}
              />
            </span>
            <span>{isSuspense && !isSwitch ? reelInfo.i : '☯️'}</span>
            <b>{c.name}</b>
            <small>{c.phase === 'walk' ? 'เดินไป...' : formatSecThai(c.remSec, isSuspense)}</small>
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
              className={`lineageDockBarFill${c.phase === 'walk' ? ' isWalk' : ''}${isSuspense ? ' isSuspense' : ''}`}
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
      <div
        className={`lineageDockCard isRitual${c.phase === 'ritual' ? ' isActive' : ''}${
          isSuspense ? ' isSuspense' : ''
        }`}
      >
        <div className="lineageDockHead">
          <div className="lineageDockBadges">
            <span className="lineageDockBadge">
              {isSwitch
                ? '🔄 พิธีเปลี่ยนสายพลัง'
                : isSuspense
                ? '✨ ชะตาใกล้เปิดผนึก!'
                : '☯️ พิธีเลือกสาย Lv.5'}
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
              <span className={`lineageDockTimer${isSuspense ? ' isSuspense' : ''}`}>
                {c.phase === 'walk' ? 'กำลังเดิน...' : formatSecThai(c.remSec, isSuspense)}
              </span>
            </div>
            <div className="lineageDockSub">
              {c.phase === 'walk'
                ? 'เดินไปลานน้ำพุปราณวิญญาณให้อาจารย์ทำพิธี'
                : isSwitch && oldInfo
                ? (
                    <>
                      {`อาจารย์กำลังทำพิธี: ${oldInfo.i} → ${targetInfo.i} ${targetInfo.n}`}
                      {Boolean(targetInfo.isNew) && (
                        <>
                          {' '}
                          <span className="smNewBadge isInline">สายอาชีพใหม่</span>
                        </>
                      )}
                    </>
                  )
                : isFinalLock
                ? (
                    <>
                      {`ผนึกชะตาคลี่คลาย! ${targetInfo.i} ${targetInfo.n}`}
                      {Boolean(targetInfo.isNew) && (
                        <>
                          {' '}
                          <span className="smNewBadge isInline">สายอาชีพใหม่</span>
                        </>
                      )}
                    </>
                  )
                : isSuspense
                ? 'พลังชะตากำลังชะลอตัวลง... รอลุ้นสายพลังที่แท้จริง!'
                : 'อาจารย์กำลังทำพิธีเลือกสายที่ลานน้ำพุปราณวิญญาณ...'}
            </div>
          </div>
        </div>

        {isSuspense && !isSwitch && (
          <div className="lineageSuspenseReel" aria-hidden="true">
            {LINEAGE_SPECS.map((ln, idx) => {
              const active = idx === reelIdx;
              const col = getLineageColorCss(ln.id);
              return (
                <span
                  key={ln.n}
                  className={`lineageReelCell${active ? ' isActive' : ''}${
                    isFinalLock && active ? ' isLocked' : ''
                  }`}
                  style={{ '--cell-col': col } as CSSProperties}
                >
                  {ln.i}
                </span>
              );
            })}
          </div>
        )}

        <div className="lineageDockBarTrack" aria-hidden="true">
          <div
            className={`lineageDockBarFill${c.phase === 'walk' ? ' isWalk' : ''}${isSuspense ? ' isSuspense' : ''}`}
            style={{ width: `${c.phase === 'walk' ? 18 : pct.toFixed(1)}%` }}
          />
        </div>

        <div className="lineageDockActions">
          {onChooseLineage && (
            <button
              type="button"
              className="lineageDockWatchBtn isPrimary"
              onClick={() => onChooseLineage(c.vsIdx)}
              title="เลือกสายอาชีพเองทันทีโดยไม่ต้องรอ"
            >
              ⚡ เลือกสายเองทันที
            </button>
          )}
          <button
            type="button"
            className={`lineageDockWatchBtn${onChooseLineage ? '' : ' isPrimary'}`}
            onClick={onWatch}
            title="เลื่อนกล้องไปที่ลานน้ำพุปราณวิญญาณเพื่อชมอาจารย์ทำพิธี"
          >
            👁️ ดูพิธี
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
