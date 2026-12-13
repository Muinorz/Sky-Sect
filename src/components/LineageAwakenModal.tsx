import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { LINEAGE_KITS, LN, LND, TH, TN } from '../game/constants';
import type { LineageAwakenEvent } from '../types/game';
import { CharacterPortrait } from './SectArtwork';

interface LineageAwakenModalProps {
  data: LineageAwakenEvent;
  queueCount?: number;
  onClose: () => void;
}

type LineagePhase = 'gathering' | 'climax' | 'revealed';

const AUTO_CLOSE_MS = 30_000;

const LINEAGE_GLYPHS = ['劍', '體', '法', '丹', '陣', '匠'];

const LINEAGE_ROLES: Record<number, string> = {
  0: 'โจมตีประชิด · คริติคอลสังหาร · คลื่นกระบี่ทะลวงศัตรู',
  1: 'แนวหน้าต้านทาน · โล่ฟื้นปราณ · เสริมรายได้สำนัก',
  2: 'จอมเวทปราณธาตุ · ถล่มเป็นวงกว้าง · อุกกาบาตเพลิงสุริยัน',
  3: 'โอสถสวรรค์ · ฟื้นฟูหมู่ต่อเนื่อง · บัฟพลังโจมตีทั้งทีม',
  4: 'ค่ายกลศรสังหาร · ยิงรัวระยะไกล · ช่วยผลิต 🪵 และ 🪨',
  5: 'ช่างกลโบราณ · สร้างและซ่อมไว · หุ่นกลและปืนใหญ่ระยะไกล',
};

export function LineageAwakenModal({ data, queueCount = 1, onClose }: LineageAwakenModalProps) {
  const [phase, setPhase] = useState<LineagePhase>('gathering');
  const [remainingMs, setRemainingMs] = useState(AUTO_CLOSE_MS);

  const climaxTimerRef = useRef<number | null>(null);
  const doneTimerRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const { vsIdx, disciple, eid, lineageIdx } = data;
  const lnInfo = LN[lineageIdx] ?? LN[0];
  const lnColor = `#${(lnInfo.c >>> 0).toString(16).padStart(6, '0')}`;
  const tierIdx = Math.max(0, Math.min(4, disciple.t | 0));
  const tierColor = TH[tierIdx] ?? '#ffd23a';
  const tierName = TN[tierIdx] ?? 'ศิษย์ฝึกหัด';
  const discipleName = disciple.name || `ศิษย์ #${eid}`;
  const kit = LINEAGE_KITS[lineageIdx] ?? LINEAGE_KITS[0];
  const glyph = LINEAGE_GLYPHS[lineageIdx] ?? '道';
  const secLeft = Math.max(0, Math.ceil(remainingMs / 1000));
  const progressRatio = Math.max(0, Math.min(1, remainingMs / AUTO_CLOSE_MS));

  useEffect(() => {
    setPhase('gathering');
    setRemainingMs(AUTO_CLOSE_MS);

    const startedAt = Date.now();
    climaxTimerRef.current = window.setTimeout(() => {
      setPhase('climax');
    }, 720);
    doneTimerRef.current = window.setTimeout(() => {
      setPhase('revealed');
    }, 1340);

    const tickId = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const left = Math.max(0, AUTO_CLOSE_MS - elapsed);
      setRemainingMs(left);
      if (left <= 0) {
        window.clearInterval(tickId);
        onCloseRef.current();
      }
    }, 100);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', handleKey);

    return () => {
      if (climaxTimerRef.current != null) window.clearTimeout(climaxTimerRef.current);
      if (doneTimerRef.current != null) window.clearTimeout(doneTimerRef.current);
      window.clearInterval(tickId);
      window.removeEventListener('keydown', handleKey);
    };
  }, [data.key]);

  const skipToRevealed = () => {
    if (phase === 'revealed') return;
    if (climaxTimerRef.current != null) window.clearTimeout(climaxTimerRef.current);
    if (doneTimerRef.current != null) window.clearTimeout(doneTimerRef.current);
    setPhase('revealed');
  };

  const titleText =
    phase === 'gathering'
      ? '✨ ปราณฟ้าดินรวมตัว · ลิขิตสายพลัง'
      : phase === 'climax'
      ? '🌟 ชะตาเปิดผนึก! จิตวิญญาณตื่นรู้!'
      : `${lnInfo.i} ปลุกพลัง${lnInfo.n}สำเร็จ!`;

  const omenText =
    phase === 'gathering'
      ? `ปราณทั้งหกสายกำลังหมุนวนทดสอบจิตวิญญาณของ ${discipleName}...`
      : phase === 'climax'
      ? 'สายโลหิตเซียนตอบรับเสียงเรียกร้องแห่งวิถีที่แท้จริง!'
      : LND[lineageIdx] || LINEAGE_ROLES[lineageIdx] || 'เส้นทางแห่งเซียนได้เริ่มต้นขึ้นแล้ว';

  return (
    <div
      className="lineageBackdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lineageAwakenTitle"
      onClick={(e) => {
        e.stopPropagation();
        if (phase === 'revealed') {
          onClose();
        } else {
          skipToRevealed();
        }
      }}
    >
      <div
        className={`lineageModal phase-${phase}`}
        style={
          {
            '--ln-color': lnColor,
            '--tier-color': tierColor,
          } as CSSProperties
        }
        onClick={(e) => {
          e.stopPropagation();
          if (phase !== 'revealed') skipToRevealed();
        }}
      >
        <div className="lineageHead">
          <div className="lineageSealRow">
            <span className="lineageSealTag">พิธีปลุกสายพลัง · บรรลุระดับ 10</span>
            {queueCount > 1 && <span className="lineageQueueTag">รอคิวอีก {queueCount - 1} คน</span>}
          </div>
          <h3 id="lineageAwakenTitle">{titleText}</h3>
          <p className="lineageOmen">{omenText}</p>
        </div>

        {/* Cosmic Six-Path Qi Altar */}
        <div className="lineageStage">
          <svg viewBox="0 0 280 280" className="lineageBaguaSvg" aria-hidden="true">
            <defs>
              <radialGradient id="lineageAuraGrad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={lnColor} stopOpacity={phase === 'revealed' ? '0.52' : '0.32'} />
                <stop offset="56%" stopColor={lnColor} stopOpacity="0.14" />
                <stop offset="100%" stopColor={lnColor} stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx="140" cy="140" r="128" fill="url(#lineageAuraGrad)" />
            <g className="lineageRingOuter">
              <circle
                cx="140"
                cy="140"
                r="116"
                fill="none"
                stroke={phase === 'revealed' ? lnColor : '#e6bf64'}
                strokeOpacity="0.56"
                strokeWidth="1.5"
                strokeDasharray="9 5"
              />
              <circle
                cx="140"
                cy="140"
                r="102"
                fill="none"
                stroke={lnColor}
                strokeOpacity="0.34"
                strokeWidth="1"
              />
            </g>
            <g className="lineageRingInner">
              <polygon
                points="140,38 212,68 242,140 212,212 140,242 68,212 38,140 68,68"
                fill="none"
                stroke={phase === 'revealed' ? lnColor : '#ffe28a'}
                strokeOpacity="0.42"
                strokeWidth="1.15"
              />
              <polygon
                points="140,54 201,79 226,140 201,201 140,226 79,201 54,140 79,79"
                fill="none"
                stroke={lnColor}
                strokeOpacity="0.28"
                strokeWidth="1"
                transform="rotate(22.5 140 140)"
              />
            </g>
            <circle
              cx="140"
              cy="140"
              r="58"
              fill="none"
              stroke={phase === 'revealed' ? lnColor : '#fff0b2'}
              strokeWidth="2.6"
              className="lineageShockRing"
            />
          </svg>

          {/* Six Orbiting Lineage Sigils */}
          <div className="lineageOrbitWheel" aria-hidden="true">
            {LN.map((item, idx) => {
              const ang = (idx / LN.length) * Math.PI * 2 - Math.PI / 2;
              const rad = phase === 'climax' ? 76 : 94;
              const ox = Math.cos(ang) * rad;
              const oy = Math.sin(ang) * rad;
              const itemHex = `#${(item.c >>> 0).toString(16).padStart(6, '0')}`;
              const isChosen = idx === lineageIdx;
              return (
                <div
                  key={item.n}
                  className={`lineageOrbitSigil${isChosen ? ' isChosen' : ''}`}
                  style={
                    {
                      '--sigil-color': itemHex,
                      '--ox': `${ox.toFixed(1)}px`,
                      '--oy': `${oy.toFixed(1)}px`,
                    } as CSSProperties
                  }
                >
                  <span>{item.i}</span>
                </div>
              );
            })}
          </div>

          {/* Center Hero Disciple + Chosen Lineage Crest */}
          <div className="lineageHeroCore">
            <div className="lineageHeroHalo" aria-hidden="true" />
            <div className="lineagePortraitWrap">
              <CharacterPortrait
                kind="disciple"
                disciple={disciple}
                vsIdx={vsIdx}
                alt={discipleName}
                className="lineageHeroPortrait"
              />
              <span className="lineageGlyphSeal" aria-hidden="true">
                {phase === 'gathering' ? '道' : glyph}
              </span>
            </div>
            <div className="lineageHeroIdentity">
              <b>{discipleName}</b>
              <span style={{ color: tierColor }}>
                {tierName} · Lv.{disciple.lv}
              </span>
            </div>
            {phase === 'revealed' && (
              <div className="lineageCrestStamp" style={{ color: lnColor, borderColor: lnColor }}>
                <span>{lnInfo.i}</span>
                <span>{lnInfo.n}</span>
              </div>
            )}
          </div>
        </div>

        {/* Revealed Lineage Kit & Path Roadmap */}
        {phase === 'revealed' ? (
          <div className="lineageResultBox">
            <div className="lineageRoleBanner">{LINEAGE_ROLES[lineageIdx]}</div>
            <div className="lineageUnlockGrid">
              <div className="lineageUnlockCard">
                <div className="lineageUnlockLabel">
                  <span>{kit.passive.icon}</span>
                  <b>ติดตัว: {kit.passive.name}</b>
                  <span className="lineageLvBadge">ปลดล็อกแล้ว</span>
                </div>
                <p>{kit.passive.desc}</p>
              </div>
              <div className="lineageUnlockCard">
                <div className="lineageUnlockLabel">
                  <span>{kit.actives[0].icon}</span>
                  <b>วิชาแรก: {kit.actives[0].name}</b>
                  <span className="lineageLvBadge">Lv.{kit.actives[0].unlockLv}</span>
                </div>
                <p>{kit.actives[0].desc}</p>
              </div>
            </div>
            <div className="lineageFutureStrip">
              <span className="lineageFutureTitle">เส้นทางขั้นสูง:</span>
              {kit.actives.slice(1).map((sk) => (
                <span key={sk.slot} className="lineageFutureStep">
                  {sk.icon} Lv.{sk.unlockLv} {sk.name}
                </span>
              ))}
            </div>
          </div>
        ) : (
          <div className="lineageChantBar">
            {phase === 'gathering'
              ? '⏳ กำลังเปิดชีพจรวิญญาณทั้งหกทิศ... (แตะเพื่อข้ามแอนิเมชั่น)'
              : '⚡ แสงสายพลังกำลังประทับลงบนจิตวิญญาณ!'}
          </div>
        )}

        <div className="lineageFoot">
          <div className="lineageTimerMeta" aria-live="polite">
            <span>ปิดอัตโนมัติใน</span>
            <b>{secLeft} วิ</b>
          </div>
          <button type="button" className="btn sm lineageCloseBtn" onClick={onClose}>
            ปิด ({secLeft}วิ)
          </button>
        </div>

        <div className="lineageAutoBarTrack" aria-hidden="true">
          <div
            className="lineageAutoBarFill"
            style={{ transform: `scaleX(${progressRatio.toFixed(4)})` }}
          />
        </div>
      </div>
    </div>
  );
}
