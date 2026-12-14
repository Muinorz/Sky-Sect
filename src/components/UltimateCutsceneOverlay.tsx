import { useEffect, useRef, type CSSProperties } from 'react';
import { LN } from '../game/constants';
import { CharacterPortrait } from './SectArtwork';
import type { UltimateCutsceneEvent } from '../types/game';

interface UltimateCutsceneOverlayProps {
  event: UltimateCutsceneEvent | null;
  onDone: (key: string) => void;
}

export function UltimateCutsceneOverlay({ event, onDone }: UltimateCutsceneOverlayProps) {
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    if (!event) return;
    const ms = Math.max(950, event.durationMs || 1850);
    const timer = window.setTimeout(() => {
      onDoneRef.current(event.key);
    }, ms);
    return () => {
      window.clearTimeout(timer);
    };
  }, [event?.key, event?.durationMs]);

  if (!event) return null;

  const lnDef =
    event.lineageIdx >= 0 && event.lineageIdx < LN.length
      ? LN[event.lineageIdx]
      : { n: 'ศิษย์สำนัก', i: '🥋' };
  const discipleName = event.disciple.name?.trim() || `ศิษย์ #${event.eid}`;
  const isUlt = event.skillSlot === 'ult';
  const tierLabel = isUlt
    ? 'ปลดปล่อยท่าไม้ตายขั้นสูง'
    : event.skillSlot === 's3'
    ? 'ปลดปล่อยทักษะขั้นสูง'
    : 'ปลดปล่อยท่าประสานอาวุธ';
  const durMs = Math.max(950, event.durationMs || 1850);

  return (
    <div
      key={event.key}
      className={`ultCutRoot${isUlt ? ' isUlt' : ' isAdv'}`}
      style={
        {
          '--ult-col': event.accentHex,
          '--ult-dur': `${durMs}ms`,
        } as CSSProperties
      }
      aria-hidden="true"
    >
      <div className="ultCutLetterbox isTop" />
      <div className="ultCutLetterbox isBot" />

      <div className="ultCutBanner">
        <div className="ultCutBgGlow" />
        <div className="ultCutSlashLine" />
        <div className="ultCutGleam" />
        <span className="ultCutSpark s1" />
        <span className="ultCutSpark s2" />
        <span className="ultCutSpark s3" />

        <div className="ultCutInner">
          <div className="ultCutPortraitWrap">
            <div className="ultCutPortraitRing" />
            <div className="ultCutPortraitFrame">
              <CharacterPortrait
                kind="disciple"
                disciple={event.disciple}
                vsIdx={event.vsIdx}
                ln={event.lineageIdx}
                accentColor={event.accentHex}
                alt={discipleName}
                className="ultCutPortraitImg"
              />
            </div>
            <span className="ultCutSkillGlyph">{event.skillIcon}</span>
          </div>

          <div className="ultCutText">
            <div className="ultCutEyebrow">
              <span className="ultCutTierTag">{tierLabel}</span>
              <span className="ultCutIslandTag">· {event.islandName}</span>
            </div>
            <div className="ultCutSkillTitle">{event.skillName}</div>
            <div className="ultCutMetaRow">
              <span className="ultCutDiscipleName">
                {lnDef.i} {discipleName}
              </span>
              <span className="ultCutSep">•</span>
              <span>Lv.{event.disciple.lv}</span>
              <span className="ultCutSep">•</span>
              <span>{lnDef.n}</span>
              {event.weaponName && (
                <>
                  <span className="ultCutSep">•</span>
                  <span className="ultCutWeapon">{event.weaponName}</span>
                </>
              )}
              <span className="ultCutPowTag">⚡ {event.powerMulPct}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
