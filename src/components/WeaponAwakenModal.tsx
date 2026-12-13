import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { LN } from '../game/constants';
import {
  FORGE_ELEMENT_MAP,
  GEAR_RARITY_COLOR,
  GEAR_RARITY_NAME,
  SEAL_TIER_LABEL,
  WEAPON_COMBAT_PROFILES,
  formatGearStats,
  gearScore,
  getWeaponChargeThreshold,
} from '../game/gear';
import type { DiscipleData, GearItem, SealTier } from '../types/game';
import { CharacterPortrait, GearArtwork } from './SectArtwork';

export interface AwakenRitualData {
  vsIdx: number;
  disciple: DiscipleData;
  eid: number;
  item: GearItem;
  sealTier?: SealTier;
  resonated?: boolean;
  prevScore?: number;
}

interface WeaponAwakenModalProps {
  data: AwakenRitualData;
  onClose: () => void;
}

type AwakenPhase = 'resonating' | 'climax' | 'awakened';

export function WeaponAwakenModal({ data, onClose }: WeaponAwakenModalProps) {
  const [phase, setPhase] = useState<AwakenPhase>('resonating');
  const climaxTimerRef = useRef<number | null>(null);
  const doneTimerRef = useRef<number | null>(null);

  const { vsIdx, disciple, eid, item, sealTier, resonated, prevScore = 0 } = data;
  const rarColor = GEAR_RARITY_COLOR[item.rarity];
  const elDef = item.element ? FORGE_ELEMENT_MAP[item.element] : null;
  const atkProfile = item.style ? WEAPON_COMBAT_PROFILES[item.style] : null;
  const lnInfo = disciple.ln >= 0 ? LN[disciple.ln] : null;
  const discipleName = disciple.name || `ศิษย์ #${eid}`;
  const score = gearScore(item);
  const diff = score - prevScore;
  const coreColor = elDef?.primary ?? rarColor;

  useEffect(() => {
    setPhase('resonating');
    climaxTimerRef.current = window.setTimeout(() => {
      setPhase('climax');
    }, 760);
    doneTimerRef.current = window.setTimeout(() => {
      setPhase('awakened');
    }, 1340);

    return () => {
      if (climaxTimerRef.current != null) window.clearTimeout(climaxTimerRef.current);
      if (doneTimerRef.current != null) window.clearTimeout(doneTimerRef.current);
    };
  }, [item.id]);

  const skipToAwakened = () => {
    if (phase === 'awakened') return;
    if (climaxTimerRef.current != null) window.clearTimeout(climaxTimerRef.current);
    if (doneTimerRef.current != null) window.clearTimeout(doneTimerRef.current);
    setPhase('awakened');
  };

  const titleText =
    phase === 'resonating'
      ? '⚔️ ศาสตราสดับจิต · เลือกผู้เป็นนาย'
      : phase === 'climax'
      ? '🔥 ผนึกสวรรค์แตกสลาย!'
      : item.rarity === 3
      ? '👑 ศาสตราเซียนยอมรับนายเหนือหัว!'
      : item.rarity === 2
      ? '✨ ศาสตราล้ำค่าผูกพันธะจิต!'
      : '⚔️ ศาสตราวิญญาณตื่นรู้รับนาย!';

  const omenText =
    phase === 'resonating'
      ? sealTier === 'pity'
        ? `ปราณเซียนกำลังทดสอบจิตวิญญาณของ ${discipleName}...`
        : sealTier === 'essence'
        ? `แก่นอสูรกำลังหลอมประสานกับจิตของ ${discipleName}...`
        : `ศาสตรากำลังสดับฟังเสียงหัวใจของ ${discipleName}...`
      : phase === 'climax'
      ? resonated
        ? '🌟 ธาตุพ้องชะตา! จิตศาสตรากำลังเลื่อนระดับตอบรับนาย!'
        : '✨ มหาผนึกกำลังเปิดออก ชะตาศาสตรากำลังประจักษ์!'
      : item.rarity === 3
      ? 'ศาสตราสวรรค์สยบแสงยอมจำนน ตอบรับเป็นคู่กายแห่งยุค!'
      : item.rarity === 2
      ? 'ศาสตราล้ำค่าเปล่งประกาย ผูกพันธะเลือดกับผู้เป็นนาย!'
      : 'จิตศาสตราตื่นรู้พร้อมรบเคียงข้างศิษย์แล้ว!';

  return (
    <div
      className="awakenBackdrop"
      onClick={(e) => {
        e.stopPropagation();
        if (phase === 'awakened') {
          onClose();
        } else {
          skipToAwakened();
        }
      }}
    >
      <div
        className={`awakenModal phase-${phase} rarity-${item.rarity}${resonated ? ' isResonated' : ''}`}
        style={
          {
            '--rar-color': rarColor,
            '--el-color': coreColor,
          } as CSSProperties
        }
        onClick={(e) => {
          e.stopPropagation();
          if (phase !== 'awakened') skipToAwakened();
        }}
      >
        <div className="awakenHead">
          <div className="awakenSealTag">
            {sealTier ? SEAL_TIER_LABEL[sealTier] : 'พิธีผูกพันธะศาสตรา'}
            {resonated ? ' · ✨ พ้องธาตุ' : ''}
          </div>
          <h3>{titleText}</h3>
          <p className="awakenOmen">{omenText}</p>
        </div>

        {/* Sacred Altar Stage: Disciple ↔ Spirit Conduit ↔ Awakening Weapon */}
        <div className="awakenStage">
          {/* Sacred Rotating Bagua Array */}
          <svg viewBox="0 0 260 260" className="awakenBaguaSvg" aria-hidden="true">
            <defs>
              <radialGradient id="awakenAura" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={phase === 'awakened' ? rarColor : coreColor} stopOpacity="0.48" />
                <stop offset="60%" stopColor={coreColor} stopOpacity="0.14" />
                <stop offset="100%" stopColor={coreColor} stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx="130" cy="130" r="118" fill="url(#awakenAura)" className="awakenAuraGlow" />
            <g className="awakenRingOuter">
              <circle
                cx="130"
                cy="130"
                r="108"
                fill="none"
                stroke={phase === 'awakened' ? rarColor : '#e0b861'}
                strokeOpacity="0.52"
                strokeWidth="1.4"
                strokeDasharray="8 5"
              />
              <circle
                cx="130"
                cy="130"
                r="96"
                fill="none"
                stroke={coreColor}
                strokeOpacity="0.34"
                strokeWidth="1"
              />
            </g>
            <g className="awakenRingInner">
              <polygon
                points="130,36 196,64 224,130 196,196 130,224 64,196 36,130 64,64"
                fill="none"
                stroke={phase === 'awakened' ? rarColor : '#ffe28a'}
                strokeOpacity="0.38"
                strokeWidth="1.1"
              />
              <rect
                x="68"
                y="68"
                width="124"
                height="124"
                fill="none"
                stroke={coreColor}
                strokeOpacity="0.3"
                strokeWidth="1"
                transform="rotate(22.5 130 130)"
              />
            </g>
            <circle
              cx="130"
              cy="130"
              r="54"
              fill="none"
              stroke={phase === 'awakened' ? rarColor : '#fff2be'}
              strokeWidth="2.5"
              className="awakenShockRing"
            />
          </svg>

          <div className="awakenDuelRow">
            {/* Master / Disciple Node */}
            <div className="awakenMasterNode">
              <div className="awakenNodeHalo" aria-hidden="true" />
              <CharacterPortrait
                kind="disciple"
                disciple={disciple}
                vsIdx={vsIdx}
                alt={discipleName}
                className="awakenMasterPortrait"
              />
              <div className="awakenNodeLabel">
                <b>{discipleName}</b>
                <span>
                  {lnInfo ? `${lnInfo.i} ${lnInfo.n}` : 'ศิษย์'} · Lv.{disciple.lv}
                </span>
              </div>
            </div>

            {/* Spirit Conduit Beam */}
            <div className="awakenConduit" aria-hidden="true">
              <span className="awakenConduitLine" />
              <span className="awakenConduitOrb">
                {elDef ? elDef.glyph : '道'}
              </span>
            </div>

            {/* Weapon Node */}
            <div className="awakenWeaponNode">
              <div className="awakenWeaponAura" aria-hidden="true" />
              <div className="awakenWeaponFrame">
                <GearArtwork
                  item={
                    phase === 'awakened'
                      ? item
                      : { ...item, sealed: true, rarity: sealTier === 'pity' ? 3 : 2 }
                  }
                  slot="weapon"
                  className="isAwakenHero"
                />
              </div>
              {phase === 'awakened' && (
                <div className="awakenRankStamp" style={{ color: rarColor, borderColor: rarColor }}>
                  {GEAR_RARITY_NAME[item.rarity]}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Result Details (fixed-height slot prevents modal height shift on awaken) */}
        <div className="awakenResultSlot">
          {phase === 'awakened' ? (
            <div className="awakenResultBox">
              <div className="awakenResultTop">
                <b style={{ color: rarColor }}>{item.name}</b>
                <span className="awakenPowBadge" style={{ color: rarColor }}>
                  [{GEAR_RARITY_NAME[item.rarity]}] · 💠 {score.toLocaleString('en')}
                  {diff > 0 ? ` (▲ +${diff})` : ''}
                </span>
              </div>
              <div className="awakenResultMeta">
                {elDef ? `ธาตุ${elDef.name} (${elDef.bonusText})` : 'ศาสตราประจำสาย'}
                {atkProfile ? ` · ${atkProfile.label} (ชาร์จ ${getWeaponChargeThreshold(disciple.ln)} ที)` : ''}
                {` · Lv.${item.lv}`}
              </div>
              <div className="awakenResultStats">
                {formatGearStats(item.stats)}
                {atkProfile
                  ? ` · ตีปกติ: ${atkProfile.normalDesc} · ${atkProfile.specialAttack.icon} ${atkProfile.specialAttack.name}: ${atkProfile.specialAttack.desc}`
                  : ''}
              </div>
              <div className="awakenUpgradeHint">
                🔒 ศาสตรามีเลเวลคงที่ — สวมใส่ทันทีหรือล่ามอนสเตอร์/สุ่มหาชิ้นที่แกร่งกว่าได้ตลอดเวลา
              </div>
            </div>
          ) : (
            <div className="awakenChantBar">
              <span>แตะที่พิธีกรรมเพื่อปลดผนึกทันที</span>
            </div>
          )}
        </div>

        <div className="awakenFoot">
          {phase === 'awakened' ? (
            <button type="button" className="btn sm awakenConfirmBtn" onClick={onClose}>
              ⚔️ รับศาสตราเข้าประจำกาย
            </button>
          ) : (
            <button type="button" className="btn sec sm" onClick={skipToAwakened}>
              ข้ามพิธีปลุกพลัง ▸
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
