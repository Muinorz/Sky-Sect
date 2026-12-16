import type { CSSProperties, Dispatch, RefObject, SetStateAction } from 'react';
import { WEAPON_CATEGORY_META } from '../game/constants';
import {
  SkySectEngine,
  computeChargeVisual,
  computeHpTickBg,
  type HudSnapshot,
} from '../game/engine';
import {
  FORGE_ELEMENT_MAP,
  GEAR_RARITY_COLOR,
  GEAR_RARITY_NAME,
  GEAR_SLOT_ICON,
  GEAR_SLOT_SHORT,
  gearScore,
  getGearWeaponCategory,
} from '../game/gear';
import type { GearItem, GearSlot } from '../types/game';
import { fmtCombatNum, fmtShortHealTime, toLightInk } from '../utils/hudHelpers';
import { CharacterPortrait, GearArtwork } from './SectArtwork';

const FOLLOW_STAT_META = [
  { icon: '❤️', short: 'ชีวิต' },
  { icon: '⚔️', short: 'โจมตี' },
  { icon: '🛡️', short: 'ป้องกัน' },
  { icon: '⚡', short: 'ว่องไว' },
  { icon: '💫', short: 'ปราณ' },
] as const;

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
  const chargeFull = isChargeUnleashing || (isChargingHold && chargePct >= 0.98);
  const chargeDeg = isRunningCharge
    ? `${Math.round(chargePct * 360)}deg`
    : chargeMax > 0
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
    gearSlot?: GearSlot;
    gearItem?: GearItem | null;
    gearLn?: number;
    rarColor?: string;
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
        : chargeMax > 0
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
  } else if (followSkillKey?.startsWith('gear:') && fa.gear) {
    const slotKey = followSkillKey.slice(5) as GearSlot;
    const slotEntry = fa.gear.slots.find((s) => s.slot === slotKey);
    if (slotEntry) {
      const it = slotEntry.item;
      const rarCol = it ? GEAR_RARITY_COLOR[it.rarity] : '#c9b389';
      const elDef = it?.element ? FORGE_ELEMENT_MAP[it.element] : undefined;
      const enhLbl =
        slotKey === 'weapon' ? fa.gear.weaponEnhanceLabel : fa.gear.armorEnhanceLabel;
      const chips: string[] = [];
      if (it) {
        chips.push(`⭐ คะแนน ${gearScore(it).toLocaleString('en')}`);
        if (elDef) {
          chips.push(`${elDef.glyph} ธาตุ${elDef.name} (${elDef.bonusText})`);
        }
        if (slotKey === 'weapon') {
          const catMeta = WEAPON_CATEGORY_META[getGearWeaponCategory(it)];
          chips.push(`${catMeta.icon} ${catMeta.label}`);
        }
        FOLLOW_STAT_META.forEach((sm, idx) => {
          const val = Math.round(it.stats?.[idx] || 0);
          if (val > 0) chips.push(`${sm.icon} +${val.toLocaleString('en')}`);
        });
      }
      if (enhLbl) {
        chips.push(`🔨 ตีบวก ${enhLbl}`);
      }
      if (slotKey === 'weapon' && fa.gear.weaponSkinName) {
        chips.push(`✨ สกิน: ${fa.gear.weaponSkinName}`);
      }
      const descText = it
        ? slotKey === 'weapon' && basic
          ? `${basic.normalDesc}${
              fa.specialAttack && chargeMax > 0
                ? ` · ท่าชาร์จ ${fa.specialAttack.icon} ${fa.specialAttack.name}`
                : ''
            }`
          : `${GEAR_SLOT_SHORT[slotKey]}ประจำตัวศิษย์ (สวมใส่ชุดเกราะร่วมกันได้ทุกสายอาชีพ)`
        : `ยังไม่ได้สวมใส่${GEAR_SLOT_SHORT[slotKey]} · ศิษย์จะสวมใส่อุปกรณ์ที่ดีกว่าให้อัตโนมัติเมื่อเก็บได้`;
      activeDetail = {
        icon: it?.icon || GEAR_SLOT_ICON[slotKey],
        name: it ? it.name : `${GEAR_SLOT_SHORT[slotKey]} (ว่าง)`,
        badge: it
          ? `${GEAR_SLOT_SHORT[slotKey]} · ${GEAR_RARITY_NAME[it.rarity]} Lv.${it.lv || 1}`
          : `${GEAR_SLOT_SHORT[slotKey]} · ยังไม่สวมใส่`,
        chips,
        desc: descText,
        isLocked: !it,
        gearSlot: slotKey,
        gearItem: it,
        gearLn: fa.gear.ln,
        rarColor: rarCol,
      };
    }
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
        <div
          className={`followSkillPop${activeDetail.isLocked ? ' isLocked' : ''}`}
          style={
            activeDetail.rarColor
              ? ({ borderColor: toLightInk(activeDetail.rarColor, '#cbd5e1') } as CSSProperties)
              : undefined
          }
        >
          <div className="followSkillPopHead">
            {activeDetail.gearSlot ? (
              <span className="followSkillPopIcon isGear">
                <GearArtwork
                  item={activeDetail.gearItem}
                  slot={activeDetail.gearSlot}
                  ln={activeDetail.gearLn}
                  muted={!activeDetail.gearItem}
                  className="isInspectSm"
                />
              </span>
            ) : (
              <span className="followSkillPopIcon">{activeDetail.icon}</span>
            )}
            <div className="followSkillPopTitleWrap">
              <span
                className="followSkillPopName"
                style={
                  activeDetail.rarColor
                    ? { color: toLightInk(activeDetail.rarColor, '#0f172a') }
                    : undefined
                }
              >
                {activeDetail.name}
              </span>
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
            <span className="followName" style={{ color: toLightInk(fa.color, '#0f172a') }}>
              {fa.icon} {fa.name}
            </span>
            {(fa.sub || fa.subMeta) && (
              <div className="followMetaRow">
                <span className="followSub">{fa.sub}</span>
                {fa.subMeta && <span className="followSubMeta">{fa.subMeta}</span>}
              </div>
            )}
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

      <div className="followVitals">
        <div className="followActRow">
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

        {fa.barKind !== 'none' && (
          <div className="followTrackRow">
            <div
              className={`followTrack ${fa.barKind}`}
              style={{ '--hp-ticks': hpTicks } as CSSProperties}
            >
              <i style={{ width: `${fa.pct}%` }} />
            </div>
          </div>
        )}
      </div>

      {fa.kind === 'disciple' &&
        fa.gear &&
        (() => {
          const gear = fa.gear;
          const weaponItem = gear.slots.find((s) => s.slot === 'weapon')?.item ?? null;
          const armorEquippedCount = gear.slots.filter(
            (s) => s.slot !== 'weapon' && s.item
          ).length;
          const weaponColor = weaponItem
            ? toLightInk(GEAR_RARITY_COLOR[weaponItem.rarity], '#0f172a')
            : '#475569';
          const weaponTitle = weaponItem?.name || basic?.weaponName || 'อาวุธฝึกหัด';
          return (
            <div className="followGearSection">
              <div className="followGearSummary">
                <span className="followGearWpnTxt" title={weaponTitle}>
                  <span>⚔️</span>
                  <b style={{ color: weaponColor }}>{weaponTitle}</b>
                  {gear.weaponEnhanceLabel && (
                    <span className="followGearEnhTag">{gear.weaponEnhanceLabel}</span>
                  )}
                  {gear.weaponSkinName && (
                    <span
                      className="followGearSkinTag"
                      style={{ color: toLightInk(gear.weaponSkinColor || '#b45309', '#b45309') }}
                      title={`สกินอาวุธ: ${gear.weaponSkinName}`}
                    >
                      ✨
                    </span>
                  )}
                </span>
                <span className="followGearArmTxt">
                  <span>🛡️ ชุด {armorEquippedCount}/4</span>
                  {gear.armorEnhanceLabel && (
                    <span className="followGearEnhTag">{gear.armorEnhanceLabel}</span>
                  )}
                </span>
              </div>
              <div className="followGearStrip" role="group" aria-label="อาวุธและชุดเกราะ">
                {gear.slots.map(({ slot, item }) => {
                  const key = `gear:${slot}`;
                  const rarColor = item
                    ? toLightInk(GEAR_RARITY_COLOR[item.rarity], '#0f172a')
                    : '#94a3b8';
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setFollowSkillKey((cur) => (cur === key ? null : key))}
                      title={
                        item
                          ? `${GEAR_SLOT_SHORT[slot]}: ${item.name} (Lv.${item.lv || 1})`
                          : `${GEAR_SLOT_SHORT[slot]} (ว่าง)`
                      }
                      className={`followGearTile${item ? ' isEquipped' : ' isEmpty'}${
                        followSkillKey === key ? ' isSelected' : ''
                      }`}
                      style={{ '--gear-col': rarColor } as CSSProperties}
                    >
                      <div className="followGearIconWrap">
                        <GearArtwork
                          item={item}
                          slot={slot}
                          ln={gear.ln}
                          muted={!item}
                          className="isFollowSlot"
                        />
                      </div>
                      <span
                        className="followGearLbl"
                        style={item ? { color: rarColor } : undefined}
                      >
                        {item ? `${GEAR_SLOT_SHORT[slot]}·${item.lv || 1}` : GEAR_SLOT_SHORT[slot]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}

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
                        '--chg-col': chargeVis.color,
                        '--chg-glow': chargeVis.glow,
                        borderColor:
                          followSkillKey === 'basic'
                            ? undefined
                            : toLightInk(chargeVis.color, '#b45309'),
                      } as CSSProperties)
                    : undefined
                }
                title={`${basic.styleLabel || basic.label}${
                  chargeMax > 0 ? ` · สแตก ${chargeCur}/${chargeMax}` : ''
                } · แตะเพื่อดูรายละเอียด`}
              >
                <div
                  className={`followCdIconBox${
                    chargeMax > 0 && (isRunningCharge || chargeCur > 0) ? ' isChargeBox' : ''
                  }`}
                  style={
                    {
                      '--cd-deg': basicCooling ? basicDeg : '0deg',
                      '--chg-deg': chargeDeg,
                      '--chg-col': chargeVis?.color ?? '#ffffff',
                    } as CSSProperties
                  }
                >
                  <span className="followCdEmoji">
                    {isRunningCharge && fa.specialAttack ? fa.specialAttack.icon : basic.icon}
                  </span>
                  {basicCooling && <span className="followCdMask" />}
                </div>
                {chargeMax > 0 && (
                  <div className="followBasicPips" aria-hidden="true">
                    {isRunningCharge && chargeVis && (
                      <span
                        className="followStackRunFill"
                        style={{
                          width: `${Math.round(chargePct * 100)}%`,
                          background: chargeVis.grad,
                          boxShadow: `0 0 6px ${chargeVis.glow}`,
                        }}
                      />
                    )}
                    {Array.from({ length: chargeMax }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`followBasicPip${!isRunningCharge && idx < chargeCur ? ' isOn' : ''}`}
                      />
                    ))}
                  </div>
                )}
                <span
                  className="followCdLbl"
                  style={chargeVis ? { color: toLightInk(chargeVis.color, '#92400e') } : undefined}
                >
                  {isChargeUnleashing
                    ? '⚡ปล่อย'
                    : isChargingHold
                    ? `⏳${Math.round(chargePct * 100)}%`
                    : chargeMax > 0
                    ? `${chargeCur}/${chargeMax}`
                    : basic.isSwinging
                    ? '⚡ตี'
                    : 'ปกติ'}
                </span>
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
                      className="followCdIconBox"
                      style={{ '--cd-deg': isCooling ? cdDeg : '0deg' } as CSSProperties}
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
              const readyBadge = sk.slot === 'ult' ? 'อันติ' : `สกิล ${sk.badge}`;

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
