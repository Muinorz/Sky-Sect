import type { LineageSkillDef } from '../types/game';
import { renderSkillNumbers } from '../utils/skillFormat';

export function fmtCompactSkillVal(n: number): string {
  const v = Math.round(n);
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 100000) return `${Math.round(v / 1000)}k`;
  if (v >= 10000) return `${(v / 1000).toFixed(1)}k`;
  return String(v);
}

export function SkillLegendBar() {
  return (
    <div className="smLegend" aria-label="คำอธิบายสีตัวเลข">
      <span className="smLegendItem">
        <i className="smLegendDot isDmg" /> โจมตี
      </span>
      <span className="smLegendItem">
        <i className="smLegendDot isHeal" /> ฟื้นฟู
      </span>
      <span className="smLegendItem">
        <i className="smLegendDot isDef" /> ป้องกัน
      </span>
      <span className="smLegendItem">
        <i className="smLegendDot isBuff" /> บัฟ/คริ
      </span>
      <span className="smLegendItem">
        <i className="smLegendDot isTarget" /> เป้าหมาย
      </span>
      <span className="smLegendItem">
        <i className="smLegendDot isTime" /> เวลา/CD
      </span>
    </div>
  );
}

export function renderLineageSkillCard(
  sk: LineageSkillDef,
  options: {
    unlocked?: boolean;
    lockLabel?: string;
    effectiveCd?: number;
    estDmg?: number | null;
  } = {}
) {
  const unlocked = options.unlocked ?? true;
  const cdVal = options.effectiveCd ?? sk.cd;
  const estDmg = options.estDmg ?? null;
  const isPassive = sk.slot === 'passive';
  const isUlt = sk.slot === 'ult';
  const variantCls = isPassive ? ' isPassive' : isUlt ? ' isUlt' : '';
  const badgeText = isPassive ? 'ติดตัว' : isUlt ? 'ท่าไม้ตาย' : `ทักษะ ${sk.badge}`;

  return (
    <div key={sk.slot} className={`smSkillCard${variantCls}${unlocked ? '' : ' isLocked'}`}>
      <div className="smSkillIcon" aria-hidden="true">
        {sk.icon}
      </div>
      <div className="smSkillBody">
        <div className="smSkillHeader">
          <span className="smSkillName">{sk.name}</span>
          {!unlocked ? (
            <span className="smSkillBadge isLocked">
              🔒 {options.lockLabel ?? `ปลดล็อก Lv.${sk.unlockLv}`}
            </span>
          ) : (
            <span className={`smSkillBadge${variantCls}`}>{badgeText}</span>
          )}
        </div>
        <div className="smSkillDesc" title={sk.desc}>
          {renderSkillNumbers(sk.desc)}
        </div>
        {(unlocked || sk.slot === 'passive') && (
          <div className="smSkillChips">
            {!isPassive && sk.mul > 0 && (
              <span className="smSkillChip isDmg">⚔️ ความแรง {Math.round(sk.mul * 100)}%</span>
            )}
            {estDmg != null && estDmg > 0 && (
              <span className="smSkillChip isDmg">💥 ดาเมจ ~{fmtCompactSkillVal(estDmg)}</span>
            )}
            {cdVal > 0 && <span className="smSkillChip isTime">⏱️ CD {cdVal}วิ</span>}
            {sk.hits && sk.hits > 1 && (
              <span className="smSkillChip isDmg">🔁 {sk.hits} ฮิต</span>
            )}
            {sk.maxTargets && sk.maxTargets > 1 && (
              <span className="smSkillChip isTarget">🎯 สูงสุด {sk.maxTargets} เป้า</span>
            )}
            {sk.guaranteeCrit ? (
              <span className="smSkillChip isBuff">✨ การันตีคริ</span>
            ) : sk.critBonus && sk.critBonus > 0 ? (
              <span className="smSkillChip isBuff">✨ คริ +{Math.round(sk.critBonus * 100)}%</span>
            ) : null}
            {sk.bossMul && sk.bossMul > 1 && (
              <span className="smSkillChip isDmg">👹 บอส ×{sk.bossMul}</span>
            )}
            {sk.soloBossBoostPct && sk.soloBossBoostPct > 0 && (
              <span className="smSkillChip isDmg">🎯 เดี่ยวบอส +{sk.soloBossBoostPct}%</span>
            )}
            {sk.armorPenPct && sk.armorPenPct > 0 && (
              <span className="smSkillChip isDmg">🗡️ เจาะเกราะ {sk.armorPenPct}%</span>
            )}
            {sk.armorBreakPct && sk.armorBreakPct > 0 && (
              <span className="smSkillChip isDmg">💔 เกราะแตก -{sk.armorBreakPct}%</span>
            )}
            {sk.vulnPct && sk.vulnPct > 0 && (
              <span className="smSkillChip isDmg">⚡ เปราะบาง +{sk.vulnPct}%</span>
            )}
            {sk.weakenPct && sk.weakenPct > 0 && (
              <span className="smSkillChip isDef">🥀 อ่อนแรง -{sk.weakenPct}%</span>
            )}
            {sk.stunSec && sk.stunSec > 0 && (
              <span className="smSkillChip isTime">💫 มึนงง {sk.stunSec}วิ</span>
            )}
            {sk.dotKind && (
              <span className="smSkillChip isDmg">
                {sk.dotKind === 'burn'
                  ? '🔥 เผาไหม้'
                  : sk.dotKind === 'bleed'
                  ? '🩸 เลือดไหล'
                  : '☠️ พิษ'}{' '}
                {sk.dotSec || 4}วิ
              </span>
            )}
            {sk.lifestealPct && sk.lifestealPct > 0 && (
              <span className="smSkillChip isHeal">🩸 ดูดเลือด {sk.lifestealPct}%</span>
            )}
            {sk.teamHealPct && sk.teamHealPct > 0 ? (
              <span className="smSkillChip isHeal">💚 ฮีลทีม {sk.teamHealPct}%</span>
            ) : sk.selfHealPct && sk.selfHealPct > 0 ? (
              <span className="smSkillChip isHeal">💚 ฟื้นตน {sk.selfHealPct}%</span>
            ) : null}
            {sk.regenPct && sk.regenPct > 0 && (
              <span className="smSkillChip isHeal">
                🌿 ฟื้น{sk.teamRegen ? 'ทีม' : ''} {sk.regenPct}%/วิ
              </span>
            )}
            {sk.shieldSec && sk.shieldSec > 0 && (
              <span className="smSkillChip isDef">
                🛡️ เกราะ{sk.teamShield ? 'ทีม' : ''} {sk.shieldSec}วิ
              </span>
            )}
            {sk.reflectPct && sk.reflectPct > 0 && (
              <span className="smSkillChip isDef">🪞 สะท้อน {sk.reflectPct}%</span>
            )}
            {sk.dodgeBonusPct && sk.dodgeBonusPct > 0 && (
              <span className="smSkillChip isDef">💨 หลบ +{sk.dodgeBonusPct}%</span>
            )}
            {sk.hastePct && sk.hastePct > 0 && (
              <span className="smSkillChip isBuff">
                ⚡ ตีไว{sk.teamHaste ? 'ทีม' : ''} +{sk.hastePct}%
              </span>
            )}
            {sk.teamAtkBuffSec && sk.teamAtkBuffSec > 0 && (
              <span className="smSkillChip isBuff">🔥 บัฟทีม {sk.teamAtkBuffSec}วิ</span>
            )}
            {sk.executeBonusPct && sk.executeBonusPct > 0 && (
              <span className="smSkillChip isDmg">💀 ปิดฉาก +{sk.executeBonusPct}%</span>
            )}
            {sk.berserkScalePct && sk.berserkScalePct > 0 && (
              <span className="smSkillChip isDmg">💢 คลั่ง +{sk.berserkScalePct}%</span>
            )}
            {sk.berserkImmuneSec && sk.berserkImmuneSec > 0 && (
              <span className="smSkillChip isDef">🔥 อมตะ {sk.berserkImmuneSec}วิ</span>
            )}
            {sk.markKind && <span className="smSkillChip isBuff">🎯 ประทับตรา</span>}
            {sk.detonateMul && sk.detonateMul > 1 && (
              <span className="smSkillChip isDmg">💥 ระเบิดตรา ×{sk.detonateMul}</span>
            )}
            {sk.cdRefundAllPct && sk.cdRefundAllPct > 0 ? (
              <span className="smSkillChip isTime">⏳ ลด CD ทีม {sk.cdRefundAllPct}%</span>
            ) : sk.cdRefundOnCritPct && sk.cdRefundOnCritPct > 0 ? (
              <span className="smSkillChip isTime">⏳ คริลด CD {sk.cdRefundOnCritPct}%</span>
            ) : null}
            {sk.turretOverdriveSec && sk.turretOverdriveSec > 0 && (
              <span className="smSkillChip isBuff">⚙️ ป้อมยิงรัว {sk.turretOverdriveSec}วิ</span>
            )}
            {sk.transformSec && sk.transformSec > 0 && (
              <span className="smSkillChip isBuff">
                💚 แปลงร่างยักษ์ {sk.transformSec}วิ ×{(sk.transformScale || 1.52).toFixed(2)}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
