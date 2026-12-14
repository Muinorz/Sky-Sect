import { useEffect, useState, type CSSProperties } from 'react';
import {
  COST,
  CP,
  LN,
  NBIC,
  TH,
  TN,
  getDiscipleExpNeed,
  getLineageSkills,
} from '../game/constants';
import {
  ARMOR_SLOTS,
  FORGE_ELEMENT_MAP,
  GEAR_RARITY_COLOR,
  GEAR_RARITY_NAME,
  GEAR_SLOT_SHORT,
  effStats,
  ensureDiscipleGear,
  gearBonus,
  gearScore,
  getDiscipleAttackSpeed,
  getDiscipleMoveSpeed,
  getWeaponCombatProfile,
  skinStatBonus,
} from '../game/gear';
import type { SkySectEngine } from '../game/engine';
import { getEnhanceCapForSmithy } from '../game/enhance';
import { getIslandExpandReqSectLv } from '../game/sectLevel';
import { getSkinCollectionStats } from '../game/skins';
import type { EnhanceTarget, GearSlot } from '../types/game';
import { SkinWorkspace } from './GearModal';
import { CharacterPortrait, GearArtwork, HeroPreviewCenter, useTurntableDrag } from './SectArtwork';
import type { SectLevelTab } from './SectLevelModal';

export type RosterCategory = 'all' | 'disciples';
export type RosterModalTab = 'roster' | 'skins' | 'gacha';

function fmtCompact(n: number): string {
  const v = Math.round(n);
  if (v >= 100000) return `${Math.round(v / 1000)}k`;
  if (v >= 10000) return `${(v / 1000).toFixed(1)}k`;
  return String(v);
}

interface RosterModalProps {
  engine: SkySectEngine;
  initialVsIdx?: number | null;
  initialTab?: RosterModalTab;
  initialFocusLn?: number | null;
  onOpenQuests?: () => void;
  onOpenBlacksmith?: (initialTarget?: EnhanceTarget) => void;
  onRefresh?: () => void;
  onClose: () => void;
}

const STAT_META = [
  { icon: '❤️', label: 'พลังชีวิต' },
  { icon: '⚔️', label: 'โจมตี' },
  { icon: '🛡️', label: 'ป้องกัน' },
  { icon: '💨', label: 'ความเร็วเคลื่อนที่' },
  { icon: '💫', label: 'ปราณ' },
  { icon: '🏹', label: 'ค่ายกล' },
] as const;

export function RosterModal({
  engine,
  initialVsIdx = null,
  initialTab = 'roster',
  initialFocusLn = null,
  onOpenQuests,
  onOpenBlacksmith,
  onRefresh,
  onClose,
}: RosterModalProps) {
  const [tab, setTab] = useState<RosterModalTab>(initialTab);
  const [skinFocusLn, setSkinFocusLn] = useState<number | null>(initialFocusLn);
  const [selectedVsIdx, setSelectedVsIdx] = useState<number | null>(initialVsIdx);
  const [inspectSlot, setInspectSlot] = useState<GearSlot | null>(null);
  const [subPopup, setSubPopup] = useState<null | 'stats' | 'skills'>(null);
  const {
    yawDeg: discipleYaw,
    setYawDeg: setDiscipleYaw,
    rotateStep: rotateDiscipleYaw,
    bindDrag: bindDiscipleDrag,
  } = useTurntableDrag(15);
  const [, setTick] = useState(0);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setDiscipleYaw(15);
  }, [tab, setDiscipleYaw]);

  useEffect(() => {
    if (initialFocusLn != null) {
      setSkinFocusLn(initialFocusLn);
    }
  }, [initialFocusLn]);

  useEffect(() => {
    if (initialVsIdx != null) {
      setSelectedVsIdx(initialVsIdx);
      setInspectSlot(null);
      setSubPopup(null);
    }
  }, [initialVsIdx]);

  // Keep disciple status live while Roster is open
  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 450);
    return () => window.clearInterval(id);
  }, []);

  const el = engine.sect.el_();
  const skins = engine.getSkinState();
  const enh = engine.getEnhanceState();

  const sortedRows = el
    .map((v) => {
      const vsIdx = engine.world.vs.indexOf(v);
      const id = engine.sect.eid(v);
      const d = v.sx!;
      ensureDiscipleGear(d);
      const rawStats = effStats(d, skins);
      const stats = engine.sect.getEffectiveStats(d, skins);
      const bonus = gearBonus(d);
      const sBonus = skinStatBonus(d, skins);
      const maxHp = Math.max(1, Math.round(stats[0]));
      const curHp = Math.min(maxHp, Math.max(0, Math.ceil(d.hp)));
      const cp = engine.sect.cp(d);
      const needLv = CP[d.t] ?? 1e9;
      const isMaxTier = d.t >= 4;
      const lvReady = !isMaxTier && d.lv >= needLv;
      const canPill = lvReady && engine.gems >= engine.sect.pc(d);
      const xpMax = Math.max(1, getDiscipleExpNeed(d.lv));
      const xpPct = isMaxTier ? 100 : d.lv >= needLv ? 100 : Math.min(100, (d.ex / xpMax) * 100);
      const stLabel = d.ko
        ? '🤕 คลาน'
        : d.st === 'raid'
        ? `⚔️ เกาะ ${d.isl + 1}`
        : d.st === 'tower'
        ? v.towerOnSect
          ? '🌀 รวมพลนิรันดร์'
          : '🏝️ นิรันดร์'
        : d.st === 'heal'
        ? '💚 พักฟื้น'
        : d.ln === 5
        ? '⚒️ ช่าง'
        : d.ln < 0
        ? '🧹 ฝึกหัด'
        : '🏠 สำนัก';
      const atkSpd = getDiscipleAttackSpeed(d);
      const moveSpd = getDiscipleMoveSpeed(d);

      return {
        v,
        vsIdx,
        id,
        d,
        rawStats,
        stats,
        bonus,
        sBonus,
        maxHp,
        curHp,
        cp,
        xpPct,
        isMaxTier,
        canPill,
        stLabel,
        atkSpd,
        moveSpd,
      };
    })
    .sort((a, b) => b.cp - a.cp || b.d.lv - a.d.lv || a.id - b.id);

  const activeRow =
    sortedRows.find((r) => r.vsIdx === selectedVsIdx) ??
    sortedRows[0] ??
    null;

  const elCap = engine.world.eliteCap;
  const pendingCount = engine.sect.getPendingRecruitCount();
  const skinColStats = getSkinCollectionStats(skins);
  const tickets = engine.sect.getSkinTickets();

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady cardRoster isRosterShowcase" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead rosterHead">
          <div className="rosterHeadRow">
            <h2>
              {tab === 'roster' ? '👥 ศิษย์สำนัก' : tab === 'skins' ? '🎨 สกินสำนัก' : '🎲 อัญเชิญสกิน'}
            </h2>
            <div className="rosterHeadRightMeta">
              {tab === 'roster' ? (
                <span className="rosterHeadCount">
                  {el.length}{pendingCount > 0 ? `+${pendingCount}` : ''}/{elCap} คน
                </span>
              ) : tab === 'skins' ? (
                <span className="rosterHeadCount">
                  สะสม {skinColStats.unlockedTotal}/{skinColStats.totalAll}
                </span>
              ) : (
                <span className="rosterHeadCount isTickets">
                  🎫 {tickets.toLocaleString('en')} ใบ · สะสม {skinColStats.gachaUnlocked}/{skinColStats.gachaTotal}
                </span>
              )}
              <button type="button" className="modalCloseX" aria-label="ปิดหน้าต่าง" onClick={onClose}>
                ✕
              </button>
            </div>
          </div>

          <div className="rosterNavTabs" role="tablist" aria-label="หมวดหมู่ศิษย์และสกิน">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'roster'}
              className={tab === 'roster' ? 'on' : ''}
              onClick={() => setTab('roster')}
            >
              👥 ศิษย์ ({el.length}/{elCap})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'skins'}
              className={tab === 'skins' ? 'on' : ''}
              onClick={() => {
                if (activeRow && activeRow.d.ln >= 0 && skinFocusLn == null) {
                  setSkinFocusLn(activeRow.d.ln);
                }
                setTab('skins');
              }}
            >
              🎨 สกิน ({skinColStats.unlockedTotal}/{skinColStats.totalAll})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'gacha'}
              className={tab === 'gacha' ? 'on' : ''}
              onClick={() => setTab('gacha')}
            >
              <span>🎲 สุ่มสกิน</span>
              {tickets > 0 && <span className="rosterTabTicket">{tickets}🎫</span>}
            </button>
          </div>
        </div>

        {tab === 'roster' ? (
          <>
            <div className="cardBody rosterShowcaseBody">
          {!activeRow ? (
            <div className="rosterEmpty">
              ยังไม่มีศิษย์ในสำนัก — กดปุ่ม “รับศิษย์” ที่หน้าจอหลักเพื่อเชิญศิษย์เข้าสำนัก
            </div>
          ) : (
            (() => {
              const {
                v,
                vsIdx,
                id,
                d,
                rawStats,
                stats,
                bonus,
                sBonus,
                maxHp,
                curHp,
                xpPct,
                cp,
                isMaxTier,
                stLabel,
                atkSpd,
                moveSpd,
              } = activeRow;
              const tierIdx = Math.min(4, d.t || 0);
              const tc = TH[tierIdx] || TH[0];
              const lnObj = d.ln >= 0 ? LN[d.ln] : null;
              const hpPct = Math.max(0, Math.min(100, (curHp / maxHp) * 100));
              const skills = getLineageSkills(d.ln);
              const lineageUnlockedCount = skills.filter((sk, idx) =>
                idx === 0 ? d.lv >= sk.unlockLv : d.ln >= 0 && d.lv >= sk.unlockLv
              ).length;
              const unlockedSkillCount = lineageUnlockedCount + 1;
              const totalSkillCount = skills.length + 1;
              const defProf = engine.sect.getDiscipleDefenseProfile(d);
              const guardActive = Math.max(0, v.guardT || 0);
              const guardCd = Math.max(0, v.guardCd || 0);
              const guardDur = v.guardDur || defProf.guardDur;
              const guardCdMax = v.guardCdMax || defProf.guardCd;
              const cdPct = Math.round((atkSpd.skillCdScale - 1) * 100);
              const cdModLabel =
                cdPct < 0
                  ? `เร็วขึ้น ${Math.abs(cdPct)}%`
                  : cdPct > 0
                  ? `ช้าลง ${cdPct}%`
                  : 'ปกติ';
              const weaponProfile = getWeaponCombatProfile(d);
              const inspectedItem = inspectSlot ? d.eq?.[inspectSlot] ?? null : null;
              const inspectElDef = inspectedItem?.element
                ? FORGE_ELEMENT_MAP[inspectedItem.element]
                : null;
              const inspectRarColor = inspectedItem
                ? GEAR_RARITY_COLOR[inspectedItem.rarity]
                : '#b89b66';

              return (
                <>
                  <div className="rosterTopHalf" style={{ '--rc': tc } as CSSProperties}>
                    {/* Top 1-Row Header Info (Equal-Height Cells, No Activity/Goal) */}
                    <div className="rosterTopInfoRow">
                      <div className="rosterTopInfoCell">
                        <div className="rosterHeroIdent">
                          <span className="rosterHeroLv">Lv.{d.lv}</span>
                          <h3 style={{ color: tc }}>{d.name || `ศิษย์ #${id}`}</h3>
                        </div>
                        <div className="rosterHeroMeta">
                          <span style={{ color: tc }}>{TN[d.t]}</span>
                          <span aria-hidden="true">·</span>
                          <span>{lnObj ? `${lnObj.i} ${lnObj.n}` : '🥋 ศิษย์ฝึกหัด'}</span>
                          <span aria-hidden="true">·</span>
                          <span>{stLabel}</span>
                        </div>
                      </div>

                      <div className="rosterTopInfoCell isVitals">
                        <div className="rosterHeroCpLine">
                          <span>💥 พลังรบ</span>
                          <b>{cp.toLocaleString('en')}</b>
                        </div>
                        <div className="rosterHeroBars">
                          <div className="galleryVitalItem">
                            <span>❤️ {fmtCompact(curHp)}/{fmtCompact(maxHp)}</span>
                            <div className="galleryBarTrack isHp">
                              <i style={{ width: `${hpPct}%` }} />
                            </div>
                          </div>
                          <div className="galleryVitalItem">
                            <span>📘 {isMaxTier ? 'MAX' : `${Math.round(xpPct)}%`}</span>
                            <div className="galleryBarTrack isXp">
                              <i style={{ width: `${xpPct}%` }} />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Weapon (Left) | Unframed Full-Body Character (Center) | Armor Set (Right) */}
                    <div className="rosterGearStage">
                      <div className="rosterGearSide isWeapon">
                        <button
                          type="button"
                          className="rosterSlotBtn isWeaponSlot"
                          aria-label="ดูรายละเอียดอาวุธ"
                          title={d.eq?.weapon?.name || 'อาวุธ'}
                          onClick={() => {
                            setSubPopup(null);
                            setInspectSlot('weapon');
                          }}
                        >
                          <GearArtwork
                            item={d.eq?.weapon}
                            slot="weapon"
                            ln={d.ln}
                            className="rosterSlotArt"
                          />
                        </button>
                      </div>

                      <HeroPreviewCenter
                        dragProps={bindDiscipleDrag}
                        onRotate={() => rotateDiscipleYaw(90)}
                      >
                        <CharacterPortrait
                          key={`hero-${vsIdx}`}
                          kind="disciple"
                          disciple={d}
                          vsIdx={vsIdx}
                          ln={d.ln}
                          fullBody
                          yawDeg={discipleYaw}
                          accentColor={tc}
                          alt={d.name || `#${id}`}
                          className="rosterHeroFullImg"
                        />
                      </HeroPreviewCenter>

                      <div className="rosterGearSide isArmor">
                        {ARMOR_SLOTS.map((sl) => {
                          const it = d.eq?.[sl];
                          return (
                            <button
                              key={sl}
                              type="button"
                              className="rosterSlotBtn"
                              aria-label={`ดูรายละเอียด${GEAR_SLOT_SHORT[sl]}`}
                              title={it?.name || GEAR_SLOT_SHORT[sl]}
                              onClick={() => {
                                setSubPopup(null);
                                setInspectSlot(sl);
                              }}
                            >
                              <GearArtwork
                                item={it}
                                slot={sl}
                                ln={d.ln}
                                muted={!it}
                                className="rosterSlotArt"
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Buttons Below Character to Open Stats Popup & Skills Popup */}
                    <div className="rosterStageActionRow">
                      <button
                        type="button"
                        className="btn sec sm"
                        onClick={() => {
                          setInspectSlot(null);
                          setSubPopup('stats');
                        }}
                      >
                        📊 ค่าพลัง
                      </button>
                      <button
                        type="button"
                        className="btn sec sm"
                        onClick={() => {
                          setInspectSlot(null);
                          setSubPopup('skills');
                        }}
                      >
                        ✨ ทักษะ ({unlockedSkillCount}/{totalSkillCount})
                      </button>
                      {onOpenBlacksmith && (
                        <button
                          type="button"
                          className="btn sec sm"
                          onClick={() => onOpenBlacksmith('weapon')}
                        >
                          🔨 ตีเหล็ก (+{enh.weaponLv}/+{enh.armorLv})
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Bottom: Vertically Scrollable 4-Column Standing Full-Body Character Cards Sorted by Highest CP */}
                  <div className="rosterCardsSection">
                    <div className="rosterCardsGrid4 isSkinCardsGrid">
                      {sortedRows.map((row) => {
                        const { vsIdx: rVsIdx, id: rId, d: rD, canPill } = row;
                        const rTierIdx = Math.min(4, rD.t || 0);
                        const rTc = TH[rTierIdx] || TH[0];
                        const rLn = rD.ln >= 0 ? LN[rD.ln] : null;
                        const isSel = activeRow.vsIdx === rVsIdx;
                        return (
                          <button
                            key={`gal-${rVsIdx}`}
                            type="button"
                            className={`rosterFullCard isSkinGridCard isDiscipleGridCard${isSel ? ' isSelected' : ''}${canPill ? ' isPillReady' : ''}`}
                            style={{ '--rc': rTc } as CSSProperties}
                            onClick={() => {
                              setSelectedVsIdx(rVsIdx);
                              setInspectSlot(null);
                              setSubPopup(null);
                            }}
                          >
                            <div className="skinGridCardTop">
                              <span className="skinGridCardMeta">
                                <span aria-hidden="true">{rLn ? rLn.i : '🥋'}</span>
                                <span>{rLn ? rLn.n.replace('สาย', '') : 'ฝึกหัด'}</span>
                              </span>
                              <span
                                className={`skinGridCardStatus${canPill ? ' isEq' : ''}`}
                                style={!canPill ? { color: rTc } : undefined}
                              >
                                {canPill ? '✨ ทะลวง' : `Lv.${rD.lv}`}
                              </span>
                            </div>
                            <div className="rosterFullCardArt">
                              <CharacterPortrait
                                kind="disciple"
                                disciple={rD}
                                vsIdx={rVsIdx}
                                ln={rD.ln}
                                fullBody
                                yawDeg={18}
                                accentColor={rTc}
                                alt={rD.name || `#${rId}`}
                              />
                            </div>
                            <div className="rosterFullCardName" style={{ color: rTc }}>
                              {rD.name || `ศิษย์ #${rId}`}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Popup 1: Gear / Weapon Detail */}
                  {inspectSlot && (
                    <div
                      className="rosterSubOv"
                      onClick={() => setInspectSlot(null)}
                    >
                      <div
                        className="rosterSubCard isGearPop"
                        style={{ '--rar-color': inspectRarColor } as CSSProperties}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="rosterSubHead">
                          <div className="rosterGearPopTitleWrap">
                            <GearArtwork
                              item={inspectedItem}
                              slot={inspectSlot}
                              ln={d.ln}
                              muted={!inspectedItem}
                              className="rosterPopGearArt"
                            />
                            <div className="rosterGearPopMeta">
                              <h4 style={{ color: inspectedItem ? inspectRarColor : '#e6d3ad' }}>
                                {inspectedItem ? inspectedItem.name : `${GEAR_SLOT_SHORT[inspectSlot]} (ว่าง)`}
                              </h4>
                              <div className="rosterGearPopTags">
                                <span>{GEAR_SLOT_SHORT[inspectSlot]}</span>
                                {inspectedItem && (
                                  <>
                                    <span>·</span>
                                    <span style={{ color: inspectRarColor }}>
                                      ระดับ{GEAR_RARITY_NAME[inspectedItem.rarity]}
                                    </span>
                                    <span>·</span>
                                    <span>Lv.{inspectedItem.lv || 1}</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="rosterSubBody">
                          {inspectedItem ? (
                            <>
                              <div className="rosterGearPopSummary">
                                <span>⭐ คะแนนอุปกรณ์ <b>{gearScore(inspectedItem).toLocaleString('en')}</b></span>
                                {inspectElDef && (
                                  <span style={{ color: inspectElDef.primary }}>
                                    {inspectElDef.glyph} ธาตุ{inspectElDef.name} ({inspectElDef.bonusText})
                                  </span>
                                )}
                              </div>

                              <div className="rosterGearPopStats">
                                {STAT_META.map((m, idx) => {
                                  const val = Math.round(inspectedItem.stats?.[idx] || 0);
                                  if (val <= 0) return null;
                                  return (
                                    <div key={m.label} className="rosterGearPopStatRow">
                                      <span>{m.icon} {m.label}</span>
                                      <b>+{val.toLocaleString('en')}</b>
                                    </div>
                                  );
                                })}
                              </div>

                              {inspectSlot === 'weapon' && (
                                <div className="rosterGearPopWeaponBox">
                                  <div className="rosterGearPopWeaponHead">
                                    <span>⚔️ {weaponProfile.label}</span>
                                    <small>{weaponProfile.isRanged ? 'โจมตีระยะไกล' : 'โจมตีระยะประชิด'}</small>
                                  </div>
                                  <div className="rosterGearPopNormal">{weaponProfile.normalDesc}</div>
                                  <div className="rosterGearPopSpecial">
                                    <b>{weaponProfile.specialAttack.icon} ท่าชาร์จ: {weaponProfile.specialAttack.name}</b>
                                    <span>{weaponProfile.specialAttack.desc}</span>
                                  </div>
                                </div>
                              )}
                            </>
                          ) : (
                            <div className="rosterPopEmpty">
                              ยังไม่ได้สวมใส่ในช่องนี้ ศิษย์จะสวมใส่อุปกรณ์ที่ดีกว่าให้อัตโนมัติเมื่อเก็บได้
                            </div>
                          )}
                        </div>

                        <div className="rosterSubFoot">
                          <button
                            type="button"
                            className="btn sec sm"
                            onClick={() => setInspectSlot(null)}
                          >
                            ปิด
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Popup 2: Disciple Stats */}
                  {subPopup === 'stats' && (
                    <div
                      className="rosterSubOv"
                      onClick={() => setSubPopup(null)}
                    >
                      <div
                        className="rosterSubCard isStatsPop"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="rosterSubHead">
                          <div className="rosterSubTitleBlock">
                            <h4>📊 ค่าพลัง · {d.name || `ศิษย์ #${id}`}</h4>
                            <span>
                              Lv.{d.lv} · {TN[d.t]} · {lnObj ? `${lnObj.i} ${lnObj.n}` : '🥋 ศิษย์ฝึกหัด'}
                            </span>
                          </div>
                        </div>

                        <div className="rosterSubBody">
                          <div className="rosterStatsCombatGrid">
                            <div className="rosterStatsCombatCell">
                              <span>⚡ ความเร็วตี</span>
                              <b>{atkSpd.hitsPerSec.toFixed(1)}/วิ</b>
                              <small>{atkSpd.tierLabel}</small>
                            </div>
                            <div className="rosterStatsCombatCell">
                              <span>💨 ความเร็ววิ่ง</span>
                              <b>×{moveSpd.totalMul.toFixed(2)}</b>
                              <small>ค่าพลัง +{moveSpd.bonusPct}%</small>
                            </div>
                            <div className="rosterStatsCombatCell">
                              <span>⏱️ คูลดาวน์</span>
                              <b className={cdPct < 0 ? 'isOk' : cdPct > 0 ? 'isSlow' : ''}>
                                {cdModLabel}
                              </b>
                              <small>×{atkSpd.skillCdScale.toFixed(2)}</small>
                            </div>
                          </div>

                          <div className="rosterStatsPopList">
                            {STAT_META.map((m, idx) => {
                              const totalVal = Math.round(stats[idx] || 0);
                              const rawVal = Math.round(rawStats[idx] || 0);
                              const gAdd = Math.round(bonus[idx] || 0);
                              const sAdd = Math.round(sBonus[idx] || 0);
                              const baseVal = Math.max(0, rawVal - gAdd - sAdd);
                              const sectAdd = Math.max(0, totalVal - rawVal);
                              const hasExtra = gAdd > 0 || sAdd > 0 || sectAdd > 0;
                              return (
                                <div key={m.label} className="rosterStatsPopItem">
                                  <div className="rosterStatsPopLeft">
                                    <span>{m.icon} {m.label}</span>
                                    {hasExtra && (
                                      <small>
                                        พื้นฐาน {fmtCompact(baseVal)}
                                        {gAdd > 0 ? ` · ชุด +${fmtCompact(gAdd)}` : ''}
                                        {sAdd > 0 ? ` · สกิน +${fmtCompact(sAdd)}` : ''}
                                        {sectAdd > 0 ? ` · สำนัก +${fmtCompact(sectAdd)}` : ''}
                                      </small>
                                    )}
                                  </div>
                                  <b>{totalVal.toLocaleString('en')}</b>
                                </div>
                              );
                            })}
                            <div className="rosterStatsPopItem">
                              <div className="rosterStatsPopLeft">
                                <span>🛡️ ท่าตั้งรับ & หลบพริ้ว</span>
                                <small>
                                  โอกาส 80% กันดาเมจ 1 ครั้ง (ค้าง {guardDur.toFixed(1)}วิ · คูลดาวน์ {Math.round(guardCdMax)}วิ)
                                </small>
                              </div>
                              <b>หลบ {Math.round(defProf.dodgeChance * 100)}%</b>
                            </div>
                            <div className="rosterStatsPopItem">
                              <div className="rosterStatsPopLeft">
                                <span>🔨 ตีบวกทั้งสำนัก</span>
                                <small>รวมอยู่ในโบนัสสำนักด้านบน (มีผลกับศิษย์ทุกคนเท่ากัน)</small>
                              </div>
                              <b>⚔️ +{enh.weaponLv} · 🛡️ +{enh.armorLv}</b>
                            </div>
                          </div>
                        </div>

                        <div className="rosterSubFoot">
                          <button
                            type="button"
                            className="btn sec sm"
                            onClick={() => setSubPopup(null)}
                          >
                            ปิด
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Popup 3: Disciple Individual Skills */}
                  {subPopup === 'skills' && (
                    <div
                      className="rosterSubOv"
                      onClick={() => setSubPopup(null)}
                    >
                      <div
                        className="rosterSubCard isSkillsPop"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="rosterSubHead">
                          <div className="rosterSubTitleBlock">
                            <h4>✨ ทักษะ · {d.name || `ศิษย์ #${id}`}</h4>
                            <span>
                              {lnObj ? `${lnObj.i} ${lnObj.n}` : '🥋 ศิษย์ฝึกหัด'} · ปลดล็อค {unlockedSkillCount}/{totalSkillCount}
                            </span>
                          </div>
                        </div>

                        <div className="rosterSubBody">
                          {d.ln < 0 && (
                            <div className="rosterSkillsNotice">
                              ศิษย์ฝึกหัดจะปลุกสายพลังเมื่อถึง Lv.10 เพื่อปลดล็อคทักษะเฉพาะสาย (ท่าป้องกันใช้งานได้ทันที)
                            </div>
                          )}

                          <div className="rosterSkillsPopList">
                            <div className="rosterSkillsPopCard">
                              <div className="rosterSkillsCardTop">
                                <span className="rosterSkillsCardName">
                                  🛡️ ตั้งรับปราณคุ้มกาย & หลบพริ้ว
                                </span>
                                <span className="rosterSkillsMeta">
                                  <span>ท่าป้องกัน</span>
                                  <span aria-hidden="true">·</span>
                                  <b className={guardCd > 0.05 && guardActive <= 0.05 ? 'isCool' : 'isOk'}>
                                    {guardActive > 0.05
                                      ? `กำลังป้องกัน ${guardActive.toFixed(1)}วิ`
                                      : guardCd > 0.05
                                      ? `⏳ ${Math.ceil(guardCd)}วิ`
                                      : `คูลดาวน์ ${Math.round(guardCdMax)}วิ`}
                                  </b>
                                </span>
                              </div>
                              <p>
                                ตั้งท่าป้องกันค้าง {guardDur.toFixed(1)} วิ โอกาส 80% กันดาเมจจากการโจมตีได้ 1 ครั้งแล้วจบลงทันที
                                (คูลดาวน์ {Math.round(guardCdMax)} วิ) และมีโอกาสหลบพริ้วธรรมชาติ{' '}
                                {Math.round(defProf.dodgeChance * 100)}% ตามความเร็วและสาย
                              </p>
                            </div>
                            {skills.map((sk, idx) => {
                              const unlocked =
                                idx === 0
                                  ? d.lv >= sk.unlockLv
                                  : d.ln >= 0 && d.lv >= sk.unlockLv;
                              const activeCd = idx > 0 && v.skCds ? Math.ceil(v.skCds[idx - 1] || 0) : 0;
                              const effectiveCd =
                                sk.cd > 0
                                  ? Math.max(1, Math.round(sk.cd * atkSpd.skillCdScale))
                                  : 0;
                              const slotLabel =
                                sk.slot === 'passive'
                                  ? 'ติดตัว'
                                  : sk.slot === 'ult'
                                  ? 'ท่าไม้ตาย'
                                  : `ทักษะ ${sk.badge}`;
                              const statusText = !unlocked
                                ? `🔒 Lv.${sk.unlockLv}`
                                : activeCd > 0
                                ? `⏳ ${activeCd}วิ`
                                : effectiveCd > 0
                                ? `คูลดาวน์ ${effectiveCd}วิ`
                                : 'ทำงานตลอด';

                              return (
                                <div
                                  key={sk.slot}
                                  className={`rosterSkillsPopCard${unlocked ? '' : ' isLocked'}`}
                                >
                                  <div className="rosterSkillsCardTop">
                                    <span className="rosterSkillsCardName">
                                      {sk.icon} {sk.name}
                                    </span>
                                    <span className="rosterSkillsMeta">
                                      <span>{slotLabel}</span>
                                      <span aria-hidden="true">·</span>
                                      <b className={unlocked ? (activeCd > 0 ? 'isCool' : 'isOk') : ''}>
                                        {statusText}
                                      </b>
                                    </span>
                                  </div>
                                  <p>{sk.desc}</p>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div className="rosterSubFoot">
                          <button
                            type="button"
                            className="btn sec sm"
                            onClick={() => setSubPopup(null)}
                          >
                            ปิด
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              );
            })()
          )}
        </div>

        {activeRow && (
          <div className="cardFoot rosterFoot">
            {activeRow.canPill && (
              <button
                type="button"
                className="btn sm"
                onClick={() => {
                  engine.pillDisciple(activeRow.vsIdx);
                  setTick((t) => t + 1);
                  onRefresh?.();
                }}
              >
                💊 ทะลวงขั้น ({engine.sect.pc(activeRow.d)}🪙)
              </button>
            )}
            <button
              type="button"
              className="btn sec sm"
              onClick={() => {
                engine.viewDiscipleInScene(activeRow.vsIdx);
                onClose();
              }}
            >
              👁️ ติดตาม
            </button>
          </div>
        )}
          </>
        ) : (
          <SkinWorkspace
            engine={engine}
            mode={tab}
            initialFocusLn={skinFocusLn}
            onSwitchMode={(nextMode, nextLn) => {
              if (nextLn !== undefined) setSkinFocusLn(nextLn);
              setTab(nextMode);
            }}
            onOpenQuests={onOpenQuests}
            onOpenBlacksmith={onOpenBlacksmith ? () => onOpenBlacksmith('weapon') : undefined}
            onRefresh={() => {
              setTick((t) => t + 1);
              onRefresh?.();
            }}
          />
        )}
      </div>
    </div>
  );
}

interface BuildingsModalProps {
  engine: SkySectEngine;
  onOpenSectLevel?: (tab?: SectLevelTab) => void;
  onOpenBlacksmith?: (initialTarget?: EnhanceTarget) => void;
  onClose: () => void;
  onRefresh: () => void;
}

const NB_ORDER = [4, 35, 36, 37, 38, 39];
const NB_META: Record<number, { n: string; d: string }> = {
  4: { n: '📦 หอคลัง', d: 'เพิ่มความจุทรัพยากร +25 ต่อขั้น' },
  35: { n: '🌿 แปลงสมุนไพร', d: 'ผลิตเหรียญสำนักอัตโนมัติ' },
  36: { n: '🏪 ตลาดยุทธภัณฑ์', d: 'ขายอุปกรณ์ที่ดรอปได้ราคาสูงขึ้น' },
  37: { n: '⚗️ หอปรุงโอสถ', d: 'ลดค่ายาทะลวงขั้น & เพิ่ม EXP' },
  38: { n: '🔨 โรงหลอมอาวุธ', d: 'ตีบวกทั้งสำนัก & เพิ่มโอกาสสำเร็จ (+1%/3 Lv.)' },
  39: { n: '🏥 เรือนหมอเทวดา', d: 'ฟื้นพลังชีวิตศิษย์บาดเจ็บเร็วขึ้น' },
};

export function BuildingsModal({
  engine,
  onOpenSectLevel,
  onOpenBlacksmith,
  onClose,
  onRefresh,
}: BuildingsModalProps) {
  const [queueSheetOpen, setQueueSheetOpen] = useState(false);
  const autoBuild = !!engine.sect.st.au[2];
  const enh = engine.getEnhanceState();
  const queue = engine.sect.getBuildQueue();
  const pinnedType = queue[0] ?? engine.sect.st.buildGoal ?? null;
  const activeBuild = engine.world.getActiveBuildProgress();
  const nextPlan = engine.sect.getBuildPlan(true, true);
  const nextTitle = nextPlan ? `${NB_META[nextPlan.t]?.n || 'อาคาร'} Lv.${nextPlan.L}` : '';
  const houseStats = engine.sect.getPersonalHouseStats();

  const gems = Math.floor(engine.gems);
  const stage = engine.world.stage;
  const sectBuffs = engine.sect.getSectLevelBuffs();
  const sectClaimable = engine.sect.getSectClaimableCount();
  const sectLv = sectBuffs.lv;
  const reqSectLv = getIslandExpandReqSectLv(stage);
  const sectLvOk = reqSectLv === null || sectLv >= reqSectLv;
  const expandCost = COST[stage];
  const expandEsNeed = 3 * (stage + 1);
  const resReady =
    !!expandCost &&
    engine.world.wood >= expandCost[0] &&
    engine.world.stone >= expandCost[1] &&
    engine.world.dirt >= expandCost[2] &&
    engine.world.water >= expandCost[3] &&
    engine.gems >= expandCost[4] &&
    engine.sect.st.es >= expandEsNeed;
  const canExpand = resReady && sectLvOk;
  const stageNames = ['ฐานเริ่มต้น', 'ขั้น 2', 'ขั้น 3', 'ขั้น 4', 'ขั้น 5'];
  const stageReqLevels = [1, 4, 9, 16, 24];
  const expReqs = expandCost
    ? [
        { ic: '🪵', have: Math.floor(engine.world.wood), need: expandCost[0] },
        { ic: '🪨', have: Math.floor(engine.world.stone), need: expandCost[1] },
        { ic: '🟤', have: Math.floor(engine.world.dirt), need: expandCost[2] },
        { ic: '💧', have: Math.floor(engine.world.water), need: expandCost[3] },
        { ic: '🪙', have: gems, need: expandCost[4] },
        { ic: '🔮', have: Math.floor(engine.sect.st.es), need: expandEsNeed },
      ]
    : [];
  const expReadyPct = expReqs.length
    ? Math.round(
        (expReqs.reduce((s, r) => s + Math.min(1, r.have / Math.max(1, r.need)), 0) /
          expReqs.length) *
          100
      )
    : 100;

  const runningOffset: Record<number, number> = {};
  const queueItems = queue.map((qt, idx) => {
    const baseLv = engine.sect.BL(qt) + (activeBuild?.t === qt ? 1 : 0);
    runningOffset[qt] = (runningOffset[qt] || 0) + 1;
    const targetLv = baseLv + runningOffset[qt];
    const fullName = NB_META[qt]?.n || 'อาคาร';
    const shortName = fullName.replace(/^[^\s]+\s+/, '');
    const icon = fullName.split(' ')[0] || '🏗';
    return { t: qt, idx, targetLv, shortName, icon };
  });

  const visibleQueueItems = queueItems.slice(0, 2);
  const hiddenQueueCount = Math.max(0, queueItems.length - visibleQueueItems.length);

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady cardBuildings" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead bldModalHead">
          <div className="detailHeadTop">
            <div className="detailHeadTitleGroup">
              <h2 style={{ margin: 0 }}>ตึกสำนัก</h2>
              <span className="cardSecMeta">
                เรือนศิษย์ {houseStats.count} หลัง · คลัง Lv.{engine.sect.BL(4)}
                {engine.sect.crf() > 0.005 ? ` · สร้างไว ×${(1 + engine.sect.crf()).toFixed(2)}` : ''}
              </span>
            </div>
            <div className="bldHeadActions">
              {onOpenSectLevel && (
                <button
                  type="button"
                  className={`bldSectLvBtn${sectClaimable > 0 ? ' hasReady' : ''}`}
                  title={`เลเวลสำนัก Lv.${sectLv} (${sectBuffs.title}) · แตะเพื่อดูรายละเอียด`}
                  onClick={() => onOpenSectLevel(sectClaimable > 0 ? 'daily' : 'levels')}
                >
                  <span aria-hidden="true">{sectBuffs.icon}</span>
                  <span>เลเวลสำนัก Lv.{sectLv}</span>
                  {sectClaimable > 0 && (
                    <span className="bldSectLvBadge">{sectClaimable}</span>
                  )}
                </button>
              )}
              <button type="button" className="modalCloseX" aria-label="ปิด" onClick={onClose}>
                ✕
              </button>
            </div>
          </div>
          <div className="bldStatusBar isPinned">
            <div className="bldStatusRow">
              <div className="bldStatusInfo">
                {activeBuild ? (
                  <>
                    <b>
                      🔨 {activeBuild.upgrade ? 'อัปเกรด' : 'สร้าง'} {activeBuild.title}
                    </b>
                    <span className="bldStatusSub">
                      {activeBuild.builderName} · {activeBuild.pct}%
                      {activeBuild.remSec > 0 ? ` · ${Math.max(1, Math.ceil(activeBuild.remSec))}วิ` : ''}
                    </span>
                  </>
                ) : nextPlan ? (
                  <>
                    <b>
                      {nextPlan.pinned ? '📌 ' : '🎯 '}ถัดไป: {nextTitle}
                    </b>
                    <span className="bldStatusSub">
                      {autoBuild
                        ? nextPlan.ready
                          ? 'พร้อมสร้าง'
                          : `สะสม ${Math.round(nextPlan.readiness * 100)}%`
                        : 'สร้างอัตโนมัติ: ปิด'}
                    </span>
                  </>
                ) : (
                  <b>กำลังตรวจหาเป้าหมายถัดไป</b>
                )}
              </div>
              <div className="bldStatusBtns">
                <button
                  type="button"
                  className={`btn sm bldHeadBtn${autoBuild ? ' isAutoOn' : ' sec'}`}
                  title="เปิด/ปิดระบบศิษย์สายช่างและศิษย์ฝึกหัดช่วยก่อสร้างและอัปเกรดอัตโนมัติ"
                  onClick={() => {
                    engine.toggleAuto(2);
                    onRefresh();
                  }}
                >
                  {autoBuild ? '🤖 อัตโนมัติ: เปิด' : '🤖 อัตโนมัติ: ปิด'}
                </button>
              </div>
            </div>

            <div className="qbProg" style={{ marginTop: 4 }}>
              <div
                className={`qbProgFill${activeBuild ? ' isBuilding' : ''}`}
                style={{
                  width: `${
                    activeBuild
                      ? Math.max(4, activeBuild.pct)
                      : nextPlan
                      ? Math.max(4, Math.round(nextPlan.readiness * 100))
                      : 0
                  }%`,
                }}
              />
            </div>

            <div className={`bldQueueBar${queueItems.length === 0 ? ' isEmpty' : ''}`}>
              <span className="bldQueueTitle">📋 คิว ({queueItems.length}):</span>
              {queueItems.length === 0 ? (
                <span className="bldQueueEmptyHint">ยังไม่มีคิว — กด &ldquo;➕ คิว&rdquo; เพื่อจองลำดับสร้าง</span>
              ) : (
                <div className="bldQueueChips">
                  {visibleQueueItems.map((q) => (
                    <span key={`${q.t}_${q.idx}`} className="bldQueueChip">
                      <span>
                        {q.idx + 1}.{q.icon} {q.shortName} Lv.{q.targetLv}
                      </span>
                      <button
                        type="button"
                        className="bldQueueDel"
                        title="นำออกจากคิว"
                        onClick={() => {
                          engine.removeBuildQueueAt(q.idx);
                          onRefresh();
                        }}
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                  {hiddenQueueCount > 0 && (
                    <button
                      type="button"
                      className="bldQueueMoreBtn"
                      onClick={() => setQueueSheetOpen(true)}
                    >
                      +{hiddenQueueCount} ดูทั้งหมด
                    </button>
                  )}
                  <button
                    type="button"
                    className="bldQueueClearBtn"
                    onClick={() => {
                      engine.clearBuildQueue();
                      onRefresh();
                    }}
                  >
                    ล้างคิว
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="cardBody bldModalBody">
          <div className={`bldExpandCard${canExpand ? ' isReady' : ''}`}>
            <div className="bldExpandHead">
              <div className="bldExpandTitleWrap">
                <span className="bldExpandTitle">🏝️ ขยายเกาะลอยฟ้า (ขั้น {stage + 1}/5)</span>
                <span className="bldExpandSub">
                  {expandCost
                    ? `สำนัก Lv.${sectLv}/${reqSectLv} · +พื้นที่ & +30 จุคลัง · ${
                        !sectLvOk
                          ? `🔒 ต้องสำนัก Lv.${reqSectLv}`
                          : canExpand
                          ? '✅ พร้อมขยาย!'
                          : `${expReadyPct}%`
                      }`
                    : '✨ ขยายเกาะครบทุกขั้นสูงสุดแล้ว!'}
                </span>
              </div>
              {expandCost && (
                <button
                  type="button"
                  className={`btn sm bldActBtn${canExpand ? '' : ' sec'}`}
                  disabled={!canExpand}
                  onClick={() => {
                    engine.expandIsland();
                    onRefresh();
                  }}
                >
                  {!sectLvOk
                    ? `🔒 ต้องสำนัก Lv.${reqSectLv}`
                    : `🏝️ ขยายเกาะขั้น ${stage + 2}/5`}
                </button>
              )}
            </div>

            <div className="sectStageRail">
              {stageNames.map((nm, idx) => {
                const done = idx < stage;
                const current = idx === stage;
                const lvTag = stageReqLevels[idx];
                return (
                  <div
                    key={nm}
                    title={idx > 0 ? `ปลดล็อคที่สำนัก Lv.${lvTag}` : 'ฐานเริ่มต้น'}
                    className={`sectStageStep${done ? ' isDone' : ''}${current ? ' isCurrent' : ''}`}
                  >
                    <span className="sectStageDot">{done ? '✓' : idx + 1}</span>
                    <span className="sectStageLbl">
                      {idx > 0 ? `${nm} · Lv.${lvTag}` : nm}
                    </span>
                  </div>
                );
              })}
            </div>

            {expandCost && (
              <div className="bldExpandReqBlock">
                <div className="expReqChips" style={{ marginTop: 0 }}>
                  {onOpenSectLevel ? (
                    <button
                      type="button"
                      className={`expReqLink ${sectLvOk ? 'isOk' : 'isLack'}`}
                      title="กดเพื่อดูหน้าต่างเลเวลสำนัก"
                      onClick={() => onOpenSectLevel('levels')}
                    >
                      🏯 สำนัก Lv.{sectLv}/{reqSectLv} ▸
                    </button>
                  ) : (
                    <span className={sectLvOk ? 'isOk' : 'isLack'}>
                      🏯 สำนัก Lv.{sectLv}/{reqSectLv}
                    </span>
                  )}
                  {expReqs.map((r) => (
                    <span key={r.ic} className={r.have >= r.need ? 'isOk' : 'isLack'}>
                      {r.ic} {r.have.toLocaleString('en')}/{r.need.toLocaleString('en')}
                    </span>
                  ))}
                </div>
                <div className="whBar" style={{ marginTop: 4 }}>
                  <div
                    className="whBarFill"
                    style={{
                      width: `${expReadyPct}%`,
                      background: canExpand ? '#6cf0a0' : '#d89b38',
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="bldGrid">
            {NB_ORDER.map((t) => {
              const lv = engine.sect.BL(t);
              const lockInfo = engine.sect.getBuildingLockInfo(t, lv + 1);
              const isBuildingThis = activeBuild?.t === t;
              const qPositions = queue
                .map((qt, idx) => (qt === t ? idx + 1 : -1))
                .filter((pos) => pos > 0);
              const nextQueuedLv = lv + (isBuildingThis ? 1 : 0) + qPositions.length + 1;
              const queueLockInfo = engine.sect.getBuildingLockInfo(t, nextQueuedLv);
              const o = engine.sect.nbCost(t, lv + 1);
              const canUp = !lockInfo.isMax && !lockInfo.locked && engine.sect.nbCan(o);
              const isNextTarget = !isBuildingThis && nextPlan?.t === t;
              const isPinned = pinnedType === t;
              const meta = NB_META[t];
              const enhanceCap = t === 38 ? getEnhanceCapForSmithy(lv) : 0;
              const cardCls = [
                'bldCard',
                isBuildingThis ? 'isBuilding' : isNextTarget || qPositions.length > 0 ? 'isNext' : canUp ? 'isReady' : '',
              ]
                .filter(Boolean)
                .join(' ');

              return (
                <div key={t} className={cardCls}>
                  <div className="bldCardHead">
                    <div className="bldCardTitleWrap">
                      <span className="bldCardTitle" title={meta.n}>
                        {meta.n}
                      </span>
                      <div className="bldCardMetaLine">
                        <span className="bldCardLv">Lv.{lv}</span>
                        {(isBuildingThis || qPositions.length > 0 || isNextTarget) && (
                          <span
                            className={`bldCardState${
                              isBuildingThis ? ' isBuilding' : ' isNext'
                            }`}
                          >
                            {isBuildingThis
                              ? `· 🔨 ${activeBuild!.pct}% · ${Math.max(1, Math.ceil(activeBuild!.remSec))}วิ`
                              : qPositions.length > 0
                                ? `· 📋 คิว #${qPositions.join(', #')}`
                                : `· ${isPinned ? '📌 ' : '🎯 '}ถัดไป`}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="bldCardAct">
                      <div className="bldCardActGroup">
                        {lockInfo.isMax ? (
                          <button type="button" className="btn sec sm bldActBtn" disabled>
                            ✨ Lv.{lv} สูงสุด
                          </button>
                        ) : lockInfo.locked ? (
                          <button
                            type="button"
                            className="btn sec sm bldActBtn"
                            disabled
                            title={`ต้องให้เลเวลสำนักถึง Lv.${lockInfo.reqSectLv} ก่อน จึงจะอัปโรงตีเหล็ก Lv.${lv + 1} ได้`}
                          >
                            🔒 สำนัก Lv.{lockInfo.reqSectLv}
                          </button>
                        ) : (
                          <>
                            {!isBuildingThis && !activeBuild && canUp && (
                              <button
                                type="button"
                                className="btn sm bldActBtn"
                                onClick={() => {
                                  engine.startBuildNow(t);
                                  onRefresh();
                                }}
                              >
                                {lv === 0 ? '🏗️ สร้าง' : '🔨 อัป'}
                              </button>
                            )}
                            {!queueLockInfo.isMax && !queueLockInfo.locked && (
                              <button
                                type="button"
                                className="btn sec sm bldActBtn"
                                title={
                                  isBuildingThis
                                    ? 'เพิ่มคิวอัปเกรดหลังนี้อีกขั้น'
                                    : 'เพิ่มเข้าคิวก่อสร้างอัตโนมัติ (ตั้งคิวซ้ำหลายหลังได้)'
                                }
                                onClick={() => {
                                  engine.enqueueBuildGoal(t);
                                  onRefresh();
                                }}
                              >
                                ➕ คิว
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="bldCardDesc">{meta.d}</div>

                  {isBuildingThis && (
                    <div className="bldInlineProg">
                      <div className="qbProg">
                        <div
                          className="qbProgFill isBuilding"
                          style={{ width: `${Math.max(4, activeBuild!.pct)}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="bldCardFoot">
                    <div className="bldCardCost">
                      {lockInfo.isMax ? (
                        <span className="isOk">✨ ระดับสูงสุด</span>
                      ) : (
                        <>
                          <span className={gems >= o.c ? 'isOk' : 'isLack'}>🪙 {o.c}</span>
                          {o.m.map(([k, q]) => {
                            const have = Math.floor(engine.sect.hv(k));
                            return (
                              <span key={k} className={have >= q ? 'isOk' : 'isLack'}>
                                {NBIC[k]} {have}/{q}
                              </span>
                            );
                          })}
                        </>
                      )}
                    </div>
                    {t === 38 && onOpenBlacksmith && (
                      <button
                        type="button"
                        className="btn sec sm bldActBtn"
                        onClick={() => onOpenBlacksmith('weapon')}
                      >
                        🔨 ตีเหล็ก (+{enh.weaponLv}/+{enh.armorLv} · สูงสุด +{enhanceCap})
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {queueItems.length > 0 && (
          <div className="cardFoot">
            <button
              type="button"
              className="btn sec sm"
              onClick={() => setQueueSheetOpen((o) => !o)}
            >
              📋 จัดการคิว ({queueItems.length})
            </button>
          </div>
        )}

        {queueSheetOpen && queueItems.length > 0 && (
          <div className="detailInspectBackdrop" onClick={() => setQueueSheetOpen(false)}>
            <div className="detailInspectSheet isCompactSheet" onClick={(e) => e.stopPropagation()}>
              <div className="detailInspectHead">
                <b>📋 คิวก่อสร้างทั้งหมด ({queueItems.length})</b>
                <button
                  type="button"
                  className="detailInspectClose"
                  aria-label="ปิดหน้าต่างคิว"
                  onClick={() => setQueueSheetOpen(false)}
                >
                  ✕
                </button>
              </div>
              <div className="bldQueueSheetGrid">
                {queueItems.slice(0, 12).map((q) => (
                  <div key={`${q.t}_${q.idx}`} className="bldQueueSheetRow">
                    <span>
                      #{q.idx + 1} · {q.icon} {q.shortName} Lv.{q.targetLv}
                    </span>
                    <button
                      type="button"
                      className="bldQueueDel"
                      onClick={() => {
                        engine.removeBuildQueueAt(q.idx);
                        if (queueItems.length <= 1) setQueueSheetOpen(false);
                        onRefresh();
                      }}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
              <div className="detailInspectFoot">
                <button
                  type="button"
                  className="btn danger sm"
                  onClick={() => {
                    engine.clearBuildQueue();
                    setQueueSheetOpen(false);
                    onRefresh();
                  }}
                >
                  ล้างคิวทั้งหมด
                </button>
                <button
                  type="button"
                  className="btn sec sm"
                  onClick={() => setQueueSheetOpen(false)}
                >
                  เสร็จสิ้น
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface MasterDetailModalProps {
  engine: SkySectEngine;
  eraText: string;
  onClose: () => void;
}

export function MasterDetailModal({
  engine,
  eraText,
  onClose,
}: MasterDetailModalProps) {
  const mm = engine.sect.getMasterMeta();
  const st = engine.sect.st;
  const elites = engine.sect.el_();
  const eliteCount = elites.length;
  const combatCount = elites.filter((v) => v.sx && v.sx.ln >= 0).length;
  const stewardCount = elites.filter((v) => v.sx && v.sx.ln === 5).length;
  const apprenticeCount = elites.filter((v) => v.sx && v.sx.ln < 0).length;
  const sectBuildBonusPct = Math.max(0, Math.round(engine.sect.crf() * 100));
  const totalBossKills = (st.k || []).reduce((sum, n) => sum + (n || 0), 0);
  const tombCount = st.tomb || 0;
  const polLabel = st.pol === 0 ? '🏛️ เร่งก่อสร้าง' : st.pol === 1 ? '⚔️ เน้นออกรบ' : '⚖️ สมดุล';
  const raidLabel = st.rest ? '🩹 พักฟื้นทัพ' : st.raid ? '⚔️ ออกรบอัตโนมัติ' : '🏠 พักอยู่สำนัก';

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady cardDetail isMasterProfile" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead profileHead">
          <div className="profileTopRow">
            <div className="profileIdentLeft">
              <div className="profileAvatar isMaster" style={{ '--rc': '#ffd26a' } as CSSProperties}>
                <span className="masterEmblem" aria-hidden="true">
                  {mm.icon}
                </span>
                <span className="profileAvatarLv">เจ้าสำนัก</span>
              </div>
              <div className="profileIdentMeta">
                <div className="profileNameRow">
                  <h2 style={{ margin: 0 }}>{mm.name}เจ้าสำนัก</h2>
                  <span className={`rtStBadge profileStBadge ${st.rest ? 'isHeal' : st.raid ? 'isRaid' : ''}`}>
                    {raidLabel}
                  </span>
                </div>
                <div className="profileSubMeta">
                  <span className="profileSubChip" style={{ color: '#ffd23a' }}>
                    🏯 {eraText}
                  </span>
                  <span className="profileSubDot">·</span>
                  <span className="profileSubChip" style={{ color: '#b8f5c8' }}>
                    {polLabel}
                  </span>
                </div>
              </div>
            </div>

            <div className="profileHeadRightWrap">
              <div className="profileCpBox">
                <span className="profileCpLbl">พลังรบสำนัก</span>
                <b className="profileCpVal">💥 {engine.sect.sectCP().toLocaleString('en')}</b>
              </div>
              <button type="button" className="modalCloseX" aria-label="ปิด" onClick={onClose}>
                ✕
              </button>
            </div>
          </div>

          <div className="cardActivity profileActivityStrip">
            <span>📍 {mm.activity}</span>
          </div>
        </div>

        <div className="cardBody profileBody">
          <div className="cardSection isTight">
            <div className="cardSecHead">
              <span>📊 ภาพรวมสำนักเซียนลอยฟ้า</span>
              <span className="cardSecMeta">ด่านปลดล็อค {st.un} ชั้น</span>
            </div>
            <div className="sg isProfileStats" style={{ margin: 0 }}>
              <div>
                <span>🌟 ศิษย์เอก</span>
                <b>
                  {eliteCount}/{engine.world.eliteCap}
                </b>
              </div>
              <div>
                <span>⚔️ ปลุกสายแล้ว</span>
                <b>
                  {combatCount}/{eliteCount}
                </b>
              </div>
              <div>
                <span>🪙 เหรียญ</span>
                <b>{Math.floor(engine.gems).toLocaleString('en')}</b>
              </div>
              <div>
                <span>🔮 หินวิญญาณ</span>
                <b>{Math.floor(st.es).toLocaleString('en')}</b>
              </div>
              <div>
                <span>🐉 ปราบบอส</span>
                <b>{totalBossKills} ครั้ง</b>
              </div>
              <div>
                <span>🌐 โลกอสูร</span>
                <b>+{st.wt || 0}</b>
              </div>
            </div>
          </div>

          <div className="cardSection isTight" style={{ marginTop: 6 }}>
            <div className="cardSecHead">
              <span>✨ บารมีและหน้าที่เจ้าสำนัก</span>
            </div>
            <div className="profileInfoRows">
              <div className="profileInfoItem">
                <div className="profileInfoLbl">🌀 รอยแยกมิติ</div>
                <div className="profileInfoText">
                  เมื่อศิษย์บาดเจ็บหนักบนเกาะอสูร จะคลานหลบภัยแล้วนั่งร่ายเปิดรอยแยกมิติวาร์ปกลับมารักษาตัวที่เรือนหมออัตโนมัติ
                </div>
              </div>
              <div className="profileInfoItem">
                <div className="profileInfoLbl">⚒️ กำลังคนสำนัก</div>
                <div className="profileInfoText">
                  ปลุกสาย 6 สาย {combatCount} คน (สายช่าง {stewardCount} คน) · ศิษย์ฝึกหัด Lv.1–9 {apprenticeCount} คน · เร่งก่อสร้าง +{sectBuildBonusPct}%
                </div>
              </div>
              <div className="profileInfoItem">
                <div className="profileInfoLbl">⛩️ สุสานเซียน ({tombCount} ดวงวิญญาณ)</div>
                <div className="profileInfoText">
                  โบนัสทั้งสำนัก EXP +{tombCount * 8}% · เหรียญบอส +{tombCount * 6}% · ดรอป +{tombCount * 4}% (ส่งศิษย์จุติได้จากหน้าโปรไฟล์ศิษย์)
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
