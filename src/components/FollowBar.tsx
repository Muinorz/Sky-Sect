import { memo, type CSSProperties, type Dispatch, type ReactNode, type RefObject, type SetStateAction } from 'react';
import {
  SkySectEngine,
  computeChargeVisual,
  computeHpTickBg,
  type HudSnapshot,
} from '../game/engine';
import {
  enterManualLandscapeSession,
  fmtCombatNum,
  fmtShortHealTime,
  toLightInk,
} from '../utils/hudHelpers';
import { renderSkillNumbers, type SkillNumKind } from '../utils/skillFormat';
import { CharacterPortrait } from './SectArtwork';

interface FollowBarProps {
  engine: SkySectEngine | null;
  followedActor: NonNullable<HudSnapshot['followedActor']>;
  followBottomPx: number;
  followBarRef: RefObject<HTMLDivElement | null>;
  followSkillKey: string | null;
  setFollowSkillKey: Dispatch<SetStateAction<string | null>>;
}

export const FollowBar = memo(function FollowBar({
  engine,
  followedActor: fa,
  followBottomPx,
  followBarRef,
  followSkillKey,
  setFollowSkillKey,
}: FollowBarProps) {
  const chargeMax = fa.chargeMax ?? 0;
  const chargeCur = fa.chargeCur ?? 0;
  const isChargeUnleashing = !!fa.isChargeUnleashing;
  const isChargingHold = !!fa.isChargingHold && chargeCur >= chargeMax;
  const isRunningCharge = isChargingHold || isChargeUnleashing;
  const chargePct = isChargeUnleashing
    ? 1
    : isChargingHold
    ? Math.max(0, Math.min(1, fa.chargePct ?? 0))
    : 0;
  const chargeRemSec = fa.chargeRemSec ?? 0;
  const chargeVis = isRunningCharge ? computeChargeVisual(chargePct, isChargeUnleashing) : null;
  const chargeColInk = isChargeUnleashing
    ? '#b45309'
    : chargeVis
    ? toLightInk(chargeVis.color, '#b45309')
    : '#b45309';
  const chargeFull = isChargeUnleashing || (isChargingHold && chargePct >= 0.98);
  const chargeDeg = isRunningCharge
    ? `${Math.round(chargePct * 360)}deg`
    : chargeMax > 0 && chargeCur > 0
    ? `${Math.round((chargeCur / chargeMax) * 360)}deg`
    : '0deg';
  const hpTicks = fa.barKind === 'hp' && fa.hpMax ? computeHpTickBg(fa.hpMax, 10) : 'none';
  const basic = fa.basicAtk;
  const basicCooling = !!basic && !basic.isSwinging && basic.cdRem > 0.08;
  const basicPct =
    basic && basic.cdMax > 0 ? Math.max(0, Math.min(100, (basic.cdRem / basic.cdMax) * 100)) : 0;
  const basicDeg = `${Math.round((basicPct / 100) * 360)}deg`;

  let activeDetail: {
    icon: string;
    name: string;
    badge: string;
    badgeTone?: 'isWeapon' | 'isGuard' | 'isUlt' | 'isLocked' | 'isCooling';
    variant?: 'isWeapon' | 'isGuard' | 'isUlt';
    subLine?: ReactNode;
    desc: ReactNode;
    chips: { text: string; tone?: SkillNumKind }[];
    isLocked?: boolean;
  } | null = null;

  if (followSkillKey === 'basic' && basic) {
    const sp = fa.specialAttack;
    const hasCharge = chargeMax > 0 && !!sp;
    const chips: { text: string; tone?: SkillNumKind }[] = [
      { text: `⚡ ${basic.hitsPerSec.toFixed(1)}/วิ`, tone: 'isBuff' },
      { text: `⚔️ ความแรง ${Math.round(basic.dmgMul * 100)}%`, tone: 'isDmg' },
    ];
    if (basic.aoeTargets > 1) {
      chips.push({ text: `🎯 ${basic.aoeTargets} เป้า`, tone: 'isTarget' });
    }
    if (basic.critBonus > 0) {
      chips.push({ text: `✨ คริ +${Math.round(basic.critBonus * 100)}%`, tone: 'isBuff' });
    }
    if (hasCharge && sp) {
      chips.push({
        text: `💥 ชาร์จ ~${Math.round(sp.mul * 1.68 * 1.45 * 100)}%`,
        tone: 'isDmg',
      });
      if (sp.aoeTargets > 1) {
        chips.push({ text: `🎯 ชาร์จ ${sp.aoeTargets} เป้า`, tone: 'isTarget' });
      }
      if (sp.guaranteeCrit) {
        chips.push({ text: '🔥 การันตีคริ', tone: 'isBuff' });
      }
    }
    activeDetail = {
      icon: isRunningCharge && sp ? sp.icon : basic.icon,
      name: basic.styleLabel || basic.label,
      variant: 'isWeapon',
      badge: isChargeUnleashing
        ? '⚡ ปล่อยท่าชาร์จ'
        : isChargingHold
        ? `⏳ ชาร์จ ${Math.round(chargePct * 100)}% · ${Math.max(1, Math.ceil(chargeRemSec))}วิ`
        : chargeMax > 0 && chargeCur > 0
        ? `⚡ สแตก ${chargeCur}/${chargeMax}`
        : basic.isRanged
        ? '🏹 ระยะไกล'
        : '⚔️ ระยะประชิด',
      badgeTone: isChargingHold ? 'isCooling' : 'isWeapon',
      subLine: hasCharge ? <>โจมตีปกติ: {renderSkillNumbers(basic.normalDesc)}</> : undefined,
      desc:
        hasCharge && sp ? (
          <>
            ท่าชาร์จ <b>{sp.name}</b> ({chargeCur}/{chargeMax}): {renderSkillNumbers(sp.desc)}
          </>
        ) : (
          renderSkillNumbers(basic.normalDesc)
        ),
      chips,
    };
  } else if (followSkillKey === 'guard' && fa.guardSkill) {
    const gs = fa.guardSkill;
    const guardActive = gs.activeRem > 0.05;
    const guardCooling = !guardActive && gs.cdRem > 0.05;
    const guardPct = Math.round(gs.guardChance * 100);
    const dodgePct = Math.round(gs.dodgeChance * 100);
    activeDetail = {
      icon: gs.icon,
      name: gs.name,
      variant: 'isGuard',
      badge: guardActive
        ? `🛡️ กันอยู่ ${Math.max(1, Math.ceil(gs.activeRem))}วิ`
        : guardCooling
        ? `⏱️ CD ${Math.ceil(gs.cdRem)}วิ`
        : 'ป้องกัน · สวนมึนงง',
      badgeTone: guardCooling ? 'isCooling' : 'isGuard',
      desc: (
        <>
          ตั้งท่าป้องกันอัตโนมัติเมื่อมอนสเตอร์กำลังโจมตี ปัดป้องดาเมจเป็น{' '}
          <span className="skNum isDef">0</span> และทำให้มอนสเตอร์ที่โจมตีมึนงง{' '}
          <span className="skNum isTime">2–2.8</span> วิ
        </>
      ),
      chips: [
        { text: `🛡️ กันดาเมจ ${guardPct}%`, tone: 'isDef' },
        { text: `💨 หลบหลีก ${dodgePct}%`, tone: 'isDef' },
        { text: '💫 สวนมึนงง 2–2.8วิ', tone: 'isBuff' },
        { text: `⏳ นาน ${gs.guardDur.toFixed(1)}วิ`, tone: 'isTime' },
        { text: `⏱️ CD ${Math.round(gs.cdMax)}วิ`, tone: 'isTime' },
      ],
    };
  } else if (followSkillKey && fa.skills) {
    const sk = fa.skills.find((s) => s.slot === followSkillKey);
    if (sk) {
      const isCooling = sk.unlocked && sk.cdRem > 0.05;
      const isUlt = sk.slot === 'ult';
      const cdVal = Math.max(1, Math.round(sk.cdMax));
      const chips: { text: string; tone?: SkillNumKind }[] = [];
      if (sk.unlocked) {
        if (sk.mul > 0) {
          chips.push({ text: `⚔️ ความแรง ${Math.round(sk.mul * 100)}%`, tone: 'isDmg' });
        }
        if (sk.estDmg != null && sk.estDmg > 0) {
          chips.push({ text: `💥 ดาเมจ ~${fmtCombatNum(sk.estDmg)}`, tone: 'isDmg' });
        }
        chips.push({ text: `⏱️ CD ${cdVal}วิ`, tone: 'isTime' });
        if (sk.hits && sk.hits > 1) {
          chips.push({ text: `🔁 ${sk.hits} ฮิต`, tone: 'isDmg' });
        }
        if (sk.maxTargets && sk.maxTargets > 1) {
          chips.push({ text: `🎯 สูงสุด ${sk.maxTargets} เป้า`, tone: 'isTarget' });
        }
        if (sk.guaranteeCrit) {
          chips.push({ text: '✨ การันตีคริ', tone: 'isBuff' });
        } else if (sk.critBonus && sk.critBonus > 0) {
          chips.push({ text: `✨ คริ +${Math.round(sk.critBonus * 100)}%`, tone: 'isBuff' });
        }
        if (sk.bossMul && sk.bossMul > 1) {
          chips.push({ text: `👹 บอส ×${sk.bossMul}`, tone: 'isDmg' });
        }
        if (sk.soloBossBoostPct && sk.soloBossBoostPct > 0) {
          chips.push({ text: `🎯 เดี่ยวบอส +${sk.soloBossBoostPct}%`, tone: 'isDmg' });
        }
        if (sk.armorPenPct && sk.armorPenPct > 0) {
          chips.push({ text: `🗡️ เจาะเกราะ ${sk.armorPenPct}%`, tone: 'isDmg' });
        }
        if (sk.armorBreakPct && sk.armorBreakPct > 0) {
          chips.push({ text: `💔 เกราะแตก -${sk.armorBreakPct}%`, tone: 'isDmg' });
        }
        if (sk.vulnPct && sk.vulnPct > 0) {
          chips.push({ text: `⚡ เปราะบาง +${sk.vulnPct}%`, tone: 'isDmg' });
        }
        if (sk.weakenPct && sk.weakenPct > 0) {
          chips.push({ text: `🥀 อ่อนแรง -${sk.weakenPct}%`, tone: 'isDef' });
        }
        if (sk.stunSec && sk.stunSec > 0) {
          chips.push({ text: `💫 มึนงง ${sk.stunSec}วิ`, tone: 'isTime' });
        }
        if (sk.dotKind) {
          const dotLbl =
            sk.dotKind === 'burn' ? '🔥 เผาไหม้' : sk.dotKind === 'bleed' ? '🩸 เลือดไหล' : '☠️ พิษ';
          chips.push({ text: `${dotLbl} ${sk.dotSec || 4}วิ`, tone: 'isDmg' });
        }
        if (sk.lifestealPct && sk.lifestealPct > 0) {
          chips.push({ text: `🩸 ดูดเลือด ${sk.lifestealPct}%`, tone: 'isHeal' });
        }
        if (sk.teamHealPct && sk.teamHealPct > 0) {
          chips.push({ text: `💚 ฮีลทีม ${sk.teamHealPct}%`, tone: 'isHeal' });
        } else if (sk.selfHealPct && sk.selfHealPct > 0) {
          chips.push({ text: `💚 ฟื้นตน ${sk.selfHealPct}%`, tone: 'isHeal' });
        }
        if (sk.regenPct && sk.regenPct > 0) {
          chips.push({
            text: `🌿 ฟื้น${sk.teamRegen ? 'ทีม' : ''} ${sk.regenPct}%/วิ`,
            tone: 'isHeal',
          });
        }
        if (sk.shieldSec && sk.shieldSec > 0) {
          chips.push({
            text: `🛡️ เกราะ${sk.teamShield ? 'ทีม' : ''} ${sk.shieldSec}วิ`,
            tone: 'isDef',
          });
        }
        if (sk.reflectPct && sk.reflectPct > 0) {
          chips.push({ text: `🪞 สะท้อน ${sk.reflectPct}%`, tone: 'isDef' });
        }
        if (sk.dodgeBonusPct && sk.dodgeBonusPct > 0) {
          chips.push({ text: `💨 หลบ +${sk.dodgeBonusPct}%`, tone: 'isDef' });
        }
        if (sk.hastePct && sk.hastePct > 0) {
          chips.push({
            text: `⚡ ตีไว${sk.teamHaste ? 'ทีม' : ''} +${sk.hastePct}%`,
            tone: 'isBuff',
          });
        }
        if (sk.teamAtkBuffSec && sk.teamAtkBuffSec > 0) {
          chips.push({ text: `🔥 บัฟทีม ${sk.teamAtkBuffSec}วิ`, tone: 'isBuff' });
        }
        if (sk.executeBonusPct && sk.executeBonusPct > 0) {
          chips.push({ text: `💀 ปิดฉาก +${sk.executeBonusPct}%`, tone: 'isDmg' });
        }
        if (sk.berserkScalePct && sk.berserkScalePct > 0) {
          chips.push({ text: `💢 คลั่ง +${sk.berserkScalePct}%`, tone: 'isDmg' });
        }
        if (sk.berserkImmuneSec && sk.berserkImmuneSec > 0) {
          chips.push({ text: `🔥 อมตะ ${sk.berserkImmuneSec}วิ`, tone: 'isDef' });
        }
        if (sk.markKind) {
          chips.push({ text: '🎯 ประทับตรา', tone: 'isBuff' });
        }
        if (sk.detonateMul && sk.detonateMul > 1) {
          chips.push({ text: `💥 ระเบิดตรา ×${sk.detonateMul}`, tone: 'isDmg' });
        }
        if (sk.cdRefundAllPct && sk.cdRefundAllPct > 0) {
          chips.push({ text: `⏳ ลด CD ทีม ${sk.cdRefundAllPct}%`, tone: 'isTime' });
        } else if (sk.cdRefundOnCritPct && sk.cdRefundOnCritPct > 0) {
          chips.push({ text: `⏳ คริลด CD ${sk.cdRefundOnCritPct}%`, tone: 'isTime' });
        }
        if (sk.turretOverdriveSec && sk.turretOverdriveSec > 0) {
          chips.push({ text: `⚙️ ป้อมยิงรัว ${sk.turretOverdriveSec}วิ`, tone: 'isBuff' });
        }
        if (sk.transformSec && sk.transformSec > 0) {
          chips.push({
            text: `💚 แปลงร่างยักษ์ ${sk.transformSec}วิ ×${(sk.transformScale || 1.52).toFixed(2)}`,
            tone: 'isBuff',
          });
        }
      }
      activeDetail = {
        icon: sk.icon,
        name: sk.name,
        variant: isUlt ? 'isUlt' : undefined,
        badge: !sk.unlocked
          ? `🔒 ${sk.needsAwaken ? 'ปลุกสาย Lv.5' : `ปลดล็อก Lv.${sk.unlockLv}`}`
          : isCooling
          ? `⏱️ เหลือ ${Math.ceil(sk.cdRem)}วิ`
          : isUlt
          ? 'ท่าไม้ตาย'
          : `ทักษะ ${sk.badge}`,
        badgeTone: !sk.unlocked
          ? 'isLocked'
          : isCooling
          ? 'isCooling'
          : isUlt
          ? 'isUlt'
          : undefined,
        isLocked: !sk.unlocked,
        desc: renderSkillNumbers(sk.desc),
        chips,
      };
    }
  }

  return (
    <div
      id="followBar"
      ref={followBarRef}
      className="pan"
      style={{ bottom: `${followBottomPx}px` }}
    >
      {activeDetail && (
        <div
          className={`followSkillPop${activeDetail.variant ? ` ${activeDetail.variant}` : ''}${
            activeDetail.isLocked ? ' isLocked' : ''
          }`}
        >
          <div className="followSkillPopIcon" aria-hidden="true">
            {activeDetail.icon}
          </div>
          <div className="followSkillPopBody">
            <div className="followSkillPopHead">
              <div className="followSkillPopTitleWrap">
                <span className="followSkillPopName">{activeDetail.name}</span>
                <span
                  className={`followSkillPopBadge${
                    activeDetail.badgeTone ? ` ${activeDetail.badgeTone}` : ''
                  }`}
                >
                  {activeDetail.badge}
                </span>
              </div>
              <button
                type="button"
                className="followSkillPopClose"
                aria-label="ปิดรายละเอียด"
                onClick={() => setFollowSkillKey(null)}
              >
                ✕
              </button>
            </div>
            {activeDetail.subLine && (
              <div className="followSkillPopSub">{activeDetail.subLine}</div>
            )}
            <div className="followSkillPopDesc">{activeDetail.desc}</div>
            {activeDetail.chips.length > 0 && (
              <div className="followSkillPopChips">
                {activeDetail.chips.map((ch, idx) => (
                  <span
                    key={idx}
                    className={`followSkillPopChip${ch.tone ? ` ${ch.tone}` : ''}`}
                  >
                    {ch.text}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="followHeadRow">
        <div className="followHeadIdent">
          <span className="followPortraitFrame" style={{ borderColor: toLightInk(fa.color, '#94a3b8') }}>
            {fa.kind === 'master' ? (
              <CharacterPortrait
                kind="master"
                masterSeed={engine?.sect.MA?.g ?? 0}
                accentColor={fa.color}
                alt={fa.name}
              />
            ) : fa.vsIdx != null && engine?.world.vs[fa.vsIdx]?.wk === 1 ? (
              <CharacterPortrait
                kind="villager"
                villager={engine.world.vs[fa.vsIdx]}
                villagerIdx={fa.vsIdx}
                accentColor={fa.color}
                alt={fa.name}
              />
            ) : (
              <CharacterPortrait
                kind="disciple"
                disciple={fa.vsIdx != null ? engine?.world.vs[fa.vsIdx]?.sx : undefined}
                vsIdx={fa.vsIdx ?? 0}
                ln={fa.vsIdx != null ? engine?.world.vs[fa.vsIdx]?.sx?.ln ?? -1 : -1}
                accentColor={fa.color}
                alt={fa.name}
              />
            )}
          </span>
          <div className="followHeadText">
            <div className="followTitleRow">
              <span className="followName" style={{ color: toLightInk(fa.color, '#0f172a') }}>
                {fa.icon} {fa.name}
              </span>
              {fa.sub && (
                <span className={`followSub${fa.subMeta ? ' isFluid' : ''}`}>{fa.sub}</span>
              )}
              {(fa.hulkFormT ?? 0) > 0.05 && (
                <span className="followHulkBadge" title="กำลังแปลงร่างยักษ์มรกต">
                  💚 ยักษ์ {Math.max(1, Math.ceil(fa.hulkFormT || 0))}วิ
                </span>
              )}
            </div>
            {fa.subMeta && <span className="followSubMeta">{fa.subMeta}</span>}
          </div>
        </div>
        <div className="followBtns">
          <button
            type="button"
            className="followInfoBtn"
            title="เปิดข้อมูลตัวละคร"
            onClick={() => engine?.openFollowedActorInfo()}
          >
            ข้อมูล
          </button>
          <button
            type="button"
            className="followStopBtn"
            title="เลิกติดตาม"
            aria-label="เลิกติดตาม"
            onClick={() => engine?.stopFollowing()}
          >
            ✕
          </button>
        </div>
      </div>

      <div
        className={`followVitalBar ${fa.barKind}`}
        style={fa.barKind === 'hp' ? ({ '--hp-ticks': hpTicks } as CSSProperties) : undefined}
      >
        {fa.barKind !== 'none' && <i className="followVitalFill" style={{ width: `${fa.pct}%` }} />}
        <span className="followAct">{fa.activity}</span>
        {fa.barKind !== 'none' && (
          <span className="followBarStat">
            {fa.barLabel}
            {fa.healRemSec != null && fa.healRemSec > 0 && (
              <span className="followHealTime"> · ⏱{fmtShortHealTime(fa.healRemSec)}</span>
            )}
          </span>
        )}
      </div>

      {fa.kind === 'disciple' && fa.quest && (
        <button
          type="button"
          className={`followQuestBar${fa.quest.done ? ' isDone' : fa.quest.expFull ? ' isWarn' : ''}`}
          title={`ภารกิจประจำตัว: ${fa.quest.title} (${fa.quest.cur.toLocaleString('en')}/${fa.quest.target.toLocaleString('en')}) · แตะเพื่อดูรายละเอียด`}
          onClick={() => engine?.openFollowedActorInfo()}
        >
          <i
            className="followQuestFill"
            style={{
              width: `${Math.max(0, Math.min(100, Math.round((fa.quest.cur / Math.max(1, fa.quest.target)) * 100)))}%`,
            }}
          />
          <span className="followQuestTxt">
            {fa.quest.icon} {fa.quest.title}
          </span>
          <span className="followQuestStat">
            {fa.quest.done
              ? '✓ ครบ'
              : `${fa.quest.expFull ? '⚠️ ' : ''}${fa.quest.cur.toLocaleString('en')}/${fa.quest.target.toLocaleString('en')}`}
          </span>
        </button>
      )}

      {fa.kind === 'disciple' &&
        (basic || fa.guardSkill || (fa.skills && fa.skills.length > 0)) && (
          <div className="followCdStrip">
            {fa.barKind === 'hp' && fa.vsIdx != null && (
              <button
                type="button"
                className="followCdTile isPlayTile"
                title="เข้าควบคุมศิษย์คนนี้เล่นเองสไตล์ RoV"
                aria-label="เข้าควบคุมศิษย์เล่นเอง"
                onClick={() => {
                  if (engine?.enterManualControl(fa.vsIdx)) {
                    enterManualLandscapeSession();
                  }
                }}
              >
                <div className="followCdIconBox">
                  <span className="followCdEmoji">🎮</span>
                </div>
                <span className="followCdLbl">เล่นเอง</span>
              </button>
            )}
            {basic && (
              <button
                type="button"
                onClick={() => setFollowSkillKey((cur) => (cur === 'basic' ? null : 'basic'))}
                className={`followCdTile isBasic${
                  chargeFull
                    ? ' isFull'
                    : isChargingHold || chargeCur > 0
                    ? ' isCharging'
                    : basic.isSwinging
                    ? ' isActive'
                    : basicCooling
                    ? ' isCooling'
                    : ' isReady'
                }${followSkillKey === 'basic' ? ' isSelected' : ''}`}
                style={
                  chargeVis
                    ? ({
                        '--chg-col': chargeColInk,
                        '--chg-glow': chargeVis.glow,
                        borderColor: followSkillKey === 'basic' ? undefined : chargeColInk,
                      } as CSSProperties)
                    : undefined
                }
                title={`${basic.styleLabel || basic.label}${
                  chargeMax > 0 ? ` · สแตก ${chargeCur}/${chargeMax}` : ''
                } · แตะเพื่อดูรายละเอียด`}
              >
                {chargeMax > 0 && chargeCur > 0 && (
                  <span className={`followStackTag${chargeFull || isRunningCharge ? ' isFull' : ''}`}>
                    {chargeCur}/{chargeMax}
                  </span>
                )}
                <div
                  className={`followCdIconBox${
                    chargeMax > 0 && (isRunningCharge || chargeCur > 0) ? ' isChargeBox' : ''
                  }`}
                  style={
                    {
                      '--cd-deg': basicCooling ? basicDeg : '0deg',
                      '--chg-deg': chargeDeg,
                      '--chg-col': chargeColInk,
                    } as CSSProperties
                  }
                >
                  <span className="followCdEmoji">
                    {isRunningCharge && fa.specialAttack ? fa.specialAttack.icon : basic.icon}
                  </span>
                  {basicCooling && <span className="followCdMask" />}
                </div>
                {chargeMax > 0 ? (
                  <div className="followBasicPips" aria-hidden="true">
                    {isRunningCharge && (
                      <span
                        className="followStackRunFill"
                        style={{
                          width: `${Math.round(chargePct * 100)}%`,
                          background: chargeColInk,
                        }}
                      />
                    )}
                    {Array.from({ length: Math.min(7, chargeMax) }, (_, idx) => (
                      <i
                        key={idx}
                        className={`followBasicPip${idx < chargeCur ? ' isOn' : ''}`}
                        style={
                          isRunningCharge && idx < chargeCur && chargeVis
                            ? { background: chargeColInk, borderColor: '#78350f' }
                            : undefined
                        }
                      />
                    ))}
                  </div>
                ) : (
                  <span className="followCdLbl">
                    {basic.isSwinging ? '⚡ตี' : 'ปกติ'}
                  </span>
                )}
              </button>
            )}

            {fa.guardSkill &&
              (() => {
                const gs = fa.guardSkill;
                const isActive = gs.activeRem > 0.05;
                const isCooling = !isActive && gs.cdRem > 0.05;
                const isReady = !isActive && !isCooling;
                const cdPct =
                  gs.cdMax > 0 ? Math.max(0, Math.min(100, (gs.cdRem / gs.cdMax) * 100)) : 0;
                const cdDeg = `${Math.round((cdPct / 100) * 360)}deg`;
                const guardActivePct =
                  gs.guardDur > 0 ? Math.max(0, Math.min(100, (gs.activeRem / gs.guardDur) * 100)) : 0;
                const guardDeg = `${Math.round((guardActivePct / 100) * 360)}deg`;

                return (
                  <button
                    type="button"
                    onClick={() => setFollowSkillKey((cur) => (cur === 'guard' ? null : 'guard'))}
                    title={`${gs.name} · หลบหลีก ${Math.round(gs.dodgeChance * 100)}%`}
                    className={`followCdTile${isActive ? ' isActive' : ''}${
                      isReady ? ' isReady' : ''
                    }${isCooling ? ' isCooling' : ''}${
                      followSkillKey === 'guard' ? ' isSelected' : ''
                    }`}
                  >
                    <div
                      className={`followCdIconBox${isActive ? ' isGuardActiveBox' : ''}`}
                      style={
                        {
                          '--cd-deg': isCooling ? cdDeg : '0deg',
                          '--guard-deg': isActive ? guardDeg : '0deg',
                        } as CSSProperties
                      }
                    >
                      <span className="followCdEmoji">{gs.icon}</span>
                      {isCooling && <span className="followCdMask" />}
                    </div>
                    <span className="followCdLbl">
                      {isActive
                        ? `${Math.max(1, Math.ceil(gs.activeRem))}วิ`
                        : isCooling
                        ? `${Math.ceil(gs.cdRem)}วิ`
                        : 'ตั้งรับ'}
                    </span>
                  </button>
                );
              })()}

            {fa.skills?.map((sk) => {
              const isCooling = sk.unlocked && sk.cdRem > 0.05;
              const isReady = sk.unlocked && !isCooling;
              const cdPct =
                sk.unlocked && sk.cdMax > 0
                  ? Math.max(0, Math.min(100, (sk.cdRem / sk.cdMax) * 100))
                  : 0;
              const cdDeg = `${Math.round((cdPct / 100) * 360)}deg`;
              const readyBadge = sk.slot === 'ult' ? 'อันติ' : `S${sk.badge}`;

              return (
                <button
                  key={sk.slot}
                  type="button"
                  onClick={() =>
                    setFollowSkillKey((cur) => (cur === sk.slot ? null : sk.slot))
                  }
                  title={`${sk.name} · แตะเพื่อดูรายละเอียด`}
                  className={`followCdTile${isReady ? ' isReady' : ''}${
                    isCooling ? ' isCooling' : ''
                  }${!sk.unlocked ? ' isLocked' : ''}${sk.slot === 'ult' ? ' isUlt' : ''}${
                    followSkillKey === sk.slot ? ' isSelected' : ''
                  }`}
                >
                  <div
                    className="followCdIconBox"
                    style={{ '--cd-deg': isCooling ? cdDeg : '0deg' } as CSSProperties}
                  >
                    <span className="followCdEmoji">{sk.icon}</span>
                    {isCooling && <span className="followCdMask" />}
                    {!sk.unlocked && <span className="followCdLock">🔒</span>}
                  </div>
                  <span className="followCdLbl">
                    {!sk.unlocked
                      ? sk.needsAwaken
                        ? 'สายLv5'
                        : `Lv${sk.unlockLv}`
                      : isCooling
                      ? `${Math.ceil(sk.cdRem)}วิ`
                      : readyBadge}
                  </span>
                </button>
              );
            })}
          </div>
        )}
    </div>
  );
});

