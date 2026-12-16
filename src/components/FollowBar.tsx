import type { CSSProperties, Dispatch, RefObject, SetStateAction } from 'react';
import {
  SkySectEngine,
  computeChargeVisual,
  computeHpTickBg,
  type HudSnapshot,
} from '../game/engine';
import { fmtCombatNum, fmtShortHealTime, toLightInk } from '../utils/hudHelpers';
import { CharacterPortrait } from './SectArtwork';

interface FollowBarProps {
  engine: SkySectEngine | null;
  followedActor: NonNullable<HudSnapshot['followedActor']>;
  followBottomPx: number;
  followBarRef: RefObject<HTMLDivElement | null>;
  followSkillKey: string | null;
  setFollowSkillKey: Dispatch<SetStateAction<string | null>>;
}

export function FollowBar({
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
    chips: string[];
    desc: string;
    isLocked?: boolean;
  } | null = null;

  if (followSkillKey === 'basic' && basic) {
    const bChips = [
      `ความเร็วโจมตี ${basic.hitsPerSec.toFixed(2)} ครั้ง/วิ`,
      `พลัง ${Math.round(basic.dmgMul * 100)}%`,
      basic.aoeTargets > 1 ? `ตีหมู่ ${basic.aoeTargets} เป้า` : 'ตีเดี่ยว',
    ];
    if (basic.critBonus > 0) {
      bChips.push(`คริ +${Math.round(basic.critBonus * 100)}%`);
    }
    if (chargeMax > 0) {
      bChips.push(
        isChargeUnleashing
          ? '⚡ กำลังปลดปล่อยท่าพิเศษ!'
          : isChargingHold
          ? `⏳ ชาร์จ ${Math.round(chargePct * 100)}% (เหลือ ${Math.max(1, Math.ceil(chargeRemSec))} วิ)`
          : `สแตก ${chargeCur}/${chargeMax}`
      );
    }
    if (fa.specialAttack && chargeMax > 0) {
      bChips.push(
        `ท่าชาร์จ ${fa.specialAttack.icon} ${fa.specialAttack.name} (${Math.round(fa.specialAttack.mul * 100)}% · ${
          fa.specialAttack.aoeTargets > 1 ? `ตีหมู่ ${fa.specialAttack.aoeTargets} เป้า` : 'ตีเดี่ยว'
        })`
      );
    }
    activeDetail = {
      icon: isRunningCharge && fa.specialAttack ? fa.specialAttack.icon : basic.icon,
      name: `${basic.styleLabel || basic.label} (${basic.weaponName})`,
      badge: isChargeUnleashing
        ? '⚡ กำลังปล่อยท่าพิเศษ!'
        : isChargingHold
        ? `⏳ ชาร์จ ${Math.round(chargePct * 100)}%`
        : basic.isSwinging
        ? `ออกท่า: ${basic.moveName}`
        : chargeMax > 0 && chargeCur > 0
        ? `สแตก ${chargeCur}/${chargeMax}`
        : 'ตีธรรมดา',
      chips: bChips,
      desc:
        chargeMax > 0 && fa.specialAttack
          ? `${basic.normalDesc} · ทุกครั้งที่ตีโดนจะเก็บสแตก +1 (ครบ ${chargeMax} จะชาร์จปล่อย "${fa.specialAttack.name}": ${fa.specialAttack.desc})`
          : basic.normalDesc,
    };
  } else if (followSkillKey === 'guard' && fa.guardSkill) {
    const gs = fa.guardSkill;
    const guardActive = gs.activeRem > 0.05;
    const guardCooling = !guardActive && gs.cdRem > 0.05;
    activeDetail = {
      icon: gs.icon,
      name: gs.name,
      badge: guardActive
        ? `🛡️ กำลังป้องกัน (${Math.max(1, Math.ceil(gs.activeRem))} วิ)`
        : guardCooling
        ? `⏳ คูลดาวน์ ${Math.ceil(gs.cdRem)} วิ`
        : '🛡️ ท่าตั้งรับ',
      chips: [
        `โอกาส 80% กันดาเมจ 1 ครั้ง (ป้องกันค้าง ${gs.guardDur.toFixed(1)} วิ)`,
        `คูลดาวน์ ${Math.round(gs.cdMax)} วิ`,
        `หลบหลีกธรรมชาติ ${Math.round(gs.dodgeChance * 100)}%`,
      ],
      desc: gs.desc,
    };
  } else if (followSkillKey && fa.skills) {
    const sk = fa.skills.find((s) => s.slot === followSkillKey);
    if (sk) {
      const isCooling = sk.unlocked && sk.cdRem > 0.05;
      const chips = [
        `พลัง ${Math.round(sk.mul * 100)}%`,
        ...(sk.scalingBadge ? [sk.scalingBadge] : []),
        ...(sk.estDmg ? [`~${fmtCombatNum(sk.estDmg)} ดาเมจ`] : []),
        `คูลดาวน์ ${Math.round(sk.cdMax)} วิ`,
        !sk.unlocked
          ? sk.needsAwaken
            ? 'ปลดล็อคเมื่อปลุกสาย (Lv.5)'
            : `ปลดล็อค Lv.${sk.unlockLv}`
          : isCooling
          ? `กำลังโหลด (เหลือ ${Math.ceil(sk.cdRem)} วิ)`
          : 'พร้อมใช้งาน',
      ];
      activeDetail = {
        icon: sk.icon,
        name: sk.name,
        badge: sk.slot === 'ult' ? 'ท่าไม้ตาย' : `ทักษะ ${sk.badge}`,
        isLocked: !sk.unlocked,
        chips,
        desc: sk.scalingFormula ? `${sk.desc} (${sk.scalingFormula})` : sk.desc,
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
        <div className={`followSkillPop${activeDetail.isLocked ? ' isLocked' : ''}`}>
          <div className="followSkillPopHead">
            <span className="followSkillPopIcon">{activeDetail.icon}</span>
            <div className="followSkillPopTitleWrap">
              <span className="followSkillPopName">{activeDetail.name}</span>
              <span className="followSkillPopBadge">{activeDetail.badge}</span>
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
          {activeDetail.chips.length > 0 && (
            <div className="followSkillPopChips">
              {activeDetail.chips.map((ch, idx) => (
                <span key={idx} className="followSkillPopMeta">
                  {idx > 0 && (
                    <span className="followSkillPopSep" aria-hidden="true">
                      ·
                    </span>
                  )}
                  <span>{ch}</span>
                </span>
              ))}
            </div>
          )}
          <div className="followSkillPopDesc">{activeDetail.desc}</div>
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
}

