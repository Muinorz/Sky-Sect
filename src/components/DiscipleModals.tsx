import { useEffect, useState, type CSSProperties } from 'react';
import {
  COST,
  CP,
  LINEAGE_SCROLL_CRAFT_COST,
  LN,
  LND,
  NBIC,
  TH,
  TN,
  TOTAL_LINEAGE_COUNT,
  WEAPON_CATEGORY_META,
  WEAPON_CATEGORY_ORDER,
  ensureDiscipleQuest,
  getAllowedWeaponCategories,
  getDiscipleExpNeed,
  getLineageSkillScaling,
  getLineageSkills,
} from '../game/constants';
import {
  ensureDiscipleLook,
  getBuildDescriptor,
  getHairStyleLabel,
  HAIR_COLOR_LABELS,
  SKIN_TONE_LABELS,
} from '../game/appearance';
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
  getDiscipleWeaponCategory,
  getGearWeaponCategory,
  getWeaponCombatProfile,
  skinStatBonus,
} from '../game/gear';
import type { SkySectEngine } from '../game/engine';
import { getIslandExpandReqSectLv } from '../game/sectLevel';
import { getActiveCharSkin, getActiveWeaponSkin, getSkinCollectionStats } from '../game/skins';
import type { EnhanceTarget, GearSlot } from '../types/game';
import { BlacksmithWorkspace } from './BlacksmithModal';
import { GachaAstrolabeBackdropSvg, SkinWorkspace } from './GearModal';
import { CharacterPortrait, GearArtwork, HeroPreviewCenter, SkinArtwork, useTurntableDrag } from './SectArtwork';

export type RosterCategory = 'all' | 'disciples';
export type RosterModalTab = 'roster' | 'classes' | 'skins' | 'gacha' | 'enhance';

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
  initialSubPopup?: null | 'stats' | 'skills' | 'lineage';
  initialFocusLn?: number | null;
  initialEnhanceTarget?: EnhanceTarget;
  onOpenQuests?: () => void;
  onRefresh?: () => void;
  onClose: () => void;
}

const STAT_META = [
  { icon: '❤️', label: 'พลังชีวิต' },
  { icon: '⚔️', label: 'โจมตี' },
  { icon: '🛡️', label: 'ป้องกัน' },
  { icon: '⚡', label: 'ความว่องไว' },
  { icon: '💫', label: 'พลังปราณ' },
] as const;

export function RosterModal({
  engine,
  initialVsIdx = null,
  initialTab = 'roster',
  initialSubPopup = null,
  initialFocusLn = null,
  initialEnhanceTarget = 'weapon',
  onOpenQuests,
  onRefresh,
  onClose,
}: RosterModalProps) {
  const [tab, setTab] = useState<RosterModalTab>(initialTab);
  const [skinFocusLn, setSkinFocusLn] = useState<number | null>(initialFocusLn);
  const [codexLn, setCodexLn] = useState<number>(
    initialFocusLn != null && initialFocusLn >= 0 && initialFocusLn < TOTAL_LINEAGE_COUNT
      ? initialFocusLn
      : 0
  );
  const [codexAssignVsIdx, setCodexAssignVsIdx] = useState<number | null>(initialVsIdx);
  const [codexView, setCodexView] = useState<'overview' | 'skills'>('overview');
  const [codexGender, setCodexGender] = useState<0 | 1>(0);
  const [selectedVsIdx, setSelectedVsIdx] = useState<number | null>(initialVsIdx);
  const [inspectSlot, setInspectSlot] = useState<GearSlot | null>(null);
  const [subPopup, setSubPopup] = useState<null | 'stats' | 'skills' | 'lineage'>(initialSubPopup);
  const [switchTargetLn, setSwitchTargetLn] = useState<number>(0);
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
      if (initialFocusLn >= 0 && initialFocusLn < TOTAL_LINEAGE_COUNT) {
        setCodexLn(initialFocusLn);
      }
    }
  }, [initialFocusLn]);

  useEffect(() => {
    if (initialVsIdx != null) {
      setSelectedVsIdx(initialVsIdx);
      setCodexAssignVsIdx(initialVsIdx);
      setInspectSlot(null);
      setSubPopup(initialSubPopup ?? null);
    }
  }, [initialVsIdx, initialSubPopup]);

  // Keep disciple status live while Roster is open, but freeze updates when inspecting a sub-popup so text & layout never shift
  useEffect(() => {
    if (subPopup !== null || inspectSlot !== null) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 450);
    return () => window.clearInterval(id);
  }, [subPopup, inspectSlot]);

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
      const selfBreakNeed = lvReady ? engine.sect.getSelfBreakthroughNeed(d) : 0;
      const selfBreakPct =
        lvReady && selfBreakNeed > 0 ? Math.min(100, ((d.ex || 0) / selfBreakNeed) * 100) : 0;
      const xpMax = Math.max(1, getDiscipleExpNeed(d.lv));
      const xpPct = isMaxTier ? 100 : lvReady ? selfBreakPct : Math.min(100, (d.ex / xpMax) * 100);
      const quest = ensureDiscipleQuest(d, Math.max(1, engine.sect.st.un || 1));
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
        needLv,
        lvReady,
        selfBreakNeed,
        selfBreakPct,
        quest,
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
  const lineageScrolls = engine.sect.getLineageScrolls();

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady cardRoster isRosterShowcase" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead rosterHead">
          <div className="rosterHeadRow">
            <h2>
              {tab === 'roster'
                ? '👥 ศิษย์สำนัก'
                : tab === 'classes'
                ? '📚 สายอาชีพ & ทักษะ 12 สาย'
                : tab === 'skins'
                ? '🎨 สกินสำนัก'
                : tab === 'gacha'
                ? '🎲 อัญเชิญสกิน'
                : '🔨 ตีบวกทั้งสำนัก'}
            </h2>
            <div className="rosterHeadRightMeta">
              {tab === 'roster' ? (
                <span className="rosterHeadCount">
                  {el.length}{pendingCount > 0 ? `+${pendingCount}` : ''}/{elCap} คน
                </span>
              ) : tab === 'classes' ? (
                <span className="rosterHeadCount">12 สายอาชีพ · 60 ทักษะ</span>
              ) : tab === 'skins' ? (
                <span className="rosterHeadCount">
                  สะสม {skinColStats.unlockedTotal}/{skinColStats.totalAll}
                </span>
              ) : tab === 'gacha' ? (
                <span className="rosterHeadCount isTickets">
                  🎫 {tickets.toLocaleString('en')} ใบ · สะสม {skinColStats.gachaUnlocked}/{skinColStats.gachaTotal}
                </span>
              ) : (
                <span className="rosterHeadCount isTickets">
                  🪙 {Math.floor(engine.gems).toLocaleString('en')} · 🌟 {(enh.starStones || 0).toLocaleString('en')} · 🧿 {enh.luckTokens.toLocaleString('en')}
                </span>
              )}
              <button type="button" className="modalCloseX" aria-label="ปิดหน้าต่าง" onClick={onClose}>
                ✕
              </button>
            </div>
          </div>

          <div className="rosterNavTabs" role="tablist" aria-label="หมวดหมู่ศิษย์ สายอาชีพ สกิน และตีบวก">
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
              aria-selected={tab === 'classes'}
              className={tab === 'classes' ? 'on' : ''}
              onClick={() => {
                if (activeRow && activeRow.d.ln >= 0) {
                  setCodexLn(activeRow.d.ln);
                }
                if (activeRow) setCodexAssignVsIdx(activeRow.vsIdx);
                setTab('classes');
              }}
            >
              📚 อาชีพ (12)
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
              🎨 สกิน
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'gacha'}
              className={tab === 'gacha' ? 'on' : ''}
              onClick={() => setTab('gacha')}
            >
              <span>🎲 สุ่ม</span>
              {tickets > 0 && <span className="rosterTabTicket">{tickets}🎫</span>}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'enhance'}
              className={tab === 'enhance' ? 'on' : ''}
              onClick={() => setTab('enhance')}
            >
              <span>🔨 ตีบวก</span>
              {enh.luckTokens > 0 && (
                <span className="rosterTabTicket isAzure">{enh.luckTokens}🧿</span>
              )}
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
              const equippedWeaponCat = getDiscipleWeaponCategory(d);
              const equippedWeaponCatMeta = WEAPON_CATEGORY_META[equippedWeaponCat];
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
                          <div
                            className="galleryVitalItem"
                            title={
                              isMaxTier
                                ? 'ระดับสูงสุดแล้ว'
                                : activeRow.lvReady
                                ? engine.sect.st.au[1]
                                  ? `ถึงเพดานขั้น Lv.${activeRow.needLv} · กำลังบ่มเพาะปราณทะลวงขั้นเองอัตโนมัติ (${Math.round(activeRow.selfBreakPct)}%)`
                                  : `ถึงเพดานขั้น Lv.${activeRow.needLv} ต้องทะลวงขั้นก่อนจึงจะเลื่อนเลเวลต่อได้`
                                : `ภารกิจเลื่อนขั้น: ${activeRow.quest.title} (${activeRow.quest.cur}/${activeRow.quest.target})`
                            }
                          >
                            <span>
                              📘{' '}
                              {isMaxTier
                                ? 'MAX'
                                : activeRow.lvReady
                                ? engine.sect.st.au[1]
                                  ? `ทะลวงขั้นเอง ${Math.round(activeRow.selfBreakPct)}%`
                                  : `ตัน Lv.${activeRow.needLv} · รอทะลวง`
                                : xpPct >= 99.9 && activeRow.quest.cur < activeRow.quest.target
                                ? `เต็ม · รอ ${activeRow.quest.icon}${activeRow.quest.cur}/${activeRow.quest.target}`
                                : `${Math.round(xpPct)}%`}
                            </span>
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
                      {d.lv >= 5 ? (
                        <button
                          type="button"
                          className="btn sec sm"
                          onClick={() => {
                            setInspectSlot(null);
                            setSwitchTargetLn(d.ln >= 0 ? (d.ln + 1) % TOTAL_LINEAGE_COUNT : 0);
                            setSubPopup('lineage');
                          }}
                        >
                          {d.ln < 0 ? '⚡ เลือกสาย' : '🔄 เปลี่ยนสาย'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn sec sm"
                          onClick={() => setTab('classes')}
                        >
                          📚 ดู 12 อาชีพ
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

                              {inspectSlot === 'weapon' ? (() => {
                                const inspCat = getGearWeaponCategory(inspectedItem);
                                const inspCatMeta = WEAPON_CATEGORY_META[inspCat];
                                return (
                                  <div className="rosterGearPopWeaponBox">
                                    <div className="rosterGearPopWeaponHead">
                                      <span>
                                        ⚔️ {weaponProfile.label} · {inspCatMeta.icon} {inspCatMeta.label}
                                      </span>
                                      <small>{weaponProfile.isRanged ? 'โจมตีระยะไกล' : 'โจมตีระยะประชิด'}</small>
                                    </div>
                                    <div
                                      className="weaponCatPerkBox"
                                      style={{ '--cat-col': inspCatMeta.color } as CSSProperties}
                                    >
                                      <div className="weaponCatPerkHead">
                                        <b>
                                          {inspCatMeta.icon} จุดเด่นประเภท{inspCatMeta.label}
                                        </b>
                                        <span>{inspCatMeta.perkBadge}</span>
                                      </div>
                                      <ul className="weaponCatPerkList">
                                        {inspCatMeta.perks.map((line) => (
                                          <li key={line}>{line}</li>
                                        ))}
                                      </ul>
                                    </div>
                                    <div className="rosterGearPopNormal">{weaponProfile.normalDesc}</div>
                                    <div className="rosterGearPopSpecial">
                                      <b>{weaponProfile.specialAttack.icon} ท่าชาร์จ: {weaponProfile.specialAttack.name}</b>
                                      <span>{weaponProfile.specialAttack.desc}</span>
                                    </div>
                                    <div className="rosterWeaponCatStrip">
                                      <span style={{ fontSize: '10.6px', color: '#cab68c' }}>
                                        อาวุธที่ใช้ได้:
                                      </span>
                                      {getAllowedWeaponCategories(d.ln).map((cat) => {
                                        const meta = WEAPON_CATEGORY_META[cat];
                                        const isCur = cat === inspCat;
                                        return (
                                          <span
                                            key={cat}
                                            className={`rosterWeaponCatChip${isCur ? ' isMatch' : ''}`}
                                            title={meta.perkSummary}
                                          >
                                            {meta.icon} {meta.label} · {meta.perkBadge}
                                          </span>
                                        );
                                      })}
                                    </div>
                                  </div>
                                );
                              })() : (
                                <div className="rosterWeaponCatStrip">
                                  <span className="rosterWeaponCatChip isMatch">
                                    🛡️ ชุดเกราะสวมใส่ร่วมกันได้ทุกสายอาชีพ
                                  </span>
                                </div>
                              )}
                            </>
                          ) : (
                            <div className="rosterPopEmpty">
                              ยังไม่ได้สวมใส่ในช่องนี้ ศิษย์จะสวมใส่อุปกรณ์ที่ดีกว่าให้อัตโนมัติเมื่อเก็บได้
                              {inspectSlot !== 'weapon' ? ' (ชุดเกราะสวมได้ทุกสายอาชีพ)' : ''}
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
                        style={{ '--rc': tc } as CSSProperties}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="rosterSubHead">
                          <div className="rosterSubHeadRow">
                            <div className="rosterSubTitleBlock">
                              <h4>📊 ค่าพลัง · {d.name || `ศิษย์ #${id}`}</h4>
                              <span>
                                Lv.{d.lv} · {TN[d.t]} · {lnObj ? `${lnObj.i} ${lnObj.n}` : '🥋 ศิษย์ฝึกหัด'}
                              </span>
                              {(() => {
                                const look = ensureDiscipleLook(d, vsIdx);
                                return (
                                  <span style={{ opacity: 0.88 }}>
                                    สูง {look.heightCm} ซม. · หนัก {look.weightKg} กก. ({getBuildDescriptor(look.heightCm, look.weightKg)}) · ผิว{SKIN_TONE_LABELS[look.skinIdx] ?? SKIN_TONE_LABELS[0]} · ผม{getHairStyleLabel(d.g ?? 0, look.hairStyle)} ({HAIR_COLOR_LABELS[look.hairColorIdx] ?? HAIR_COLOR_LABELS[0]})
                                  </span>
                                );
                              })()}
                            </div>
                            <button
                              type="button"
                              className="modalCloseX"
                              aria-label="ปิด"
                              onClick={() => setSubPopup(null)}
                            >
                              ✕
                            </button>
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
                              <span>⏱️ คูลดาวน์</span>
                              <b className={cdPct < 0 ? 'isOk' : cdPct > 0 ? 'isSlow' : ''}>
                                {cdModLabel}
                              </b>
                              <small>×{atkSpd.skillCdScale.toFixed(2)}</small>
                            </div>
                            <div className="rosterStatsCombatCell">
                              <span>💨 หลบพริ้ว</span>
                              <b>{Math.round(defProf.dodgeChance * 100)}%</b>
                              <small>ตั้งรับกัน {Math.round(defProf.guardChance * 100)}%</small>
                            </div>
                          </div>

                          <div className="lineageScalingBanner">
                            <span>
                              📈 พลังสกิล: <b>{engine.sect.getSkillPowerStat(d, stats).toLocaleString('en')}</b>
                            </span>
                            <small>
                              {getLineageSkillScaling(d.ln).badge} ({getLineageSkillScaling(d.ln).formulaText})
                            </small>
                          </div>

                          <div
                            className="weaponCatStatsBanner"
                            style={{ '--cat-col': equippedWeaponCatMeta.color } as CSSProperties}
                          >
                            <span>
                              {equippedWeaponCatMeta.icon} ประเภท{equippedWeaponCatMeta.label} ·{' '}
                              <b>{equippedWeaponCatMeta.perkBadge}</b>
                            </span>
                            <small>{equippedWeaponCatMeta.perkSummary}</small>
                          </div>

                          {!isMaxTier && (
                            <div className="rosterQuestStatsBanner">
                              {activeRow.lvReady ? (
                                <>
                                  <span>
                                    💊 <b>ถึงเพดานขั้น {TN[d.t]} (Lv.{activeRow.needLv})</b> ·{' '}
                                    {engine.sect.st.au[1]
                                      ? `กำลังบ่มเพาะปราณทะลวงเอง ${Math.round(activeRow.selfBreakPct)}%`
                                      : 'รอทะลวงขั้นเพื่อเลื่อนเลเวลต่อ'}
                                  </span>
                                  <small>
                                    {engine.sect.st.au[1]
                                      ? `จะทะลวงอัตโนมัติเมื่อสะสมปราณครบ (${Math.floor(d.ex || 0).toLocaleString('en')}/${activeRow.selfBreakNeed.toLocaleString('en')}) หรือกดลัดด้วย ${engine.sect.pc(d).toLocaleString('en')} 🪙`
                                      : `ใช้ ${engine.sect.pc(d).toLocaleString('en')} 🪙 (กดปุ่มทะลวงขั้นด้านล่าง)`}
                                  </small>
                                </>
                              ) : (
                                <>
                                  <span>
                                    {activeRow.quest.icon} <b>ภารกิจเลื่อน Lv.{d.lv + 1}:</b> {activeRow.quest.title}
                                  </span>
                                  <small>
                                    คืบหน้า {activeRow.quest.cur.toLocaleString('en')}/{activeRow.quest.target.toLocaleString('en')}
                                    {xpPct >= 99.9 && activeRow.quest.cur < activeRow.quest.target
                                      ? ' · EXP เต็มแล้ว รอภารกิจครบเพื่อเลื่อนเลเวล'
                                      : activeRow.quest.cur >= activeRow.quest.target
                                      ? ' · ✅ ภารกิจครบแล้ว รอ EXP เต็มหลอด'
                                      : ''}
                                  </small>
                                </>
                              )}
                            </div>
                          )}

                          <div className="rosterStatsPopGrid">
                            {STAT_META.map((m, idx) => {
                              const totalVal = Math.round(stats[idx] || 0);
                              const rawVal = Math.round(rawStats[idx] || 0);
                              const gAdd = Math.round(bonus[idx] || 0);
                              const sAdd = Math.round(sBonus[idx] || 0);
                              const baseVal = Math.max(0, rawVal - gAdd - sAdd);
                              const sectAdd = Math.max(0, totalVal - rawVal);
                              const parts = [`ฐาน ${fmtCompact(baseVal)}`];
                              if (gAdd > 0) parts.push(`ชุด +${fmtCompact(gAdd)}`);
                              if (sAdd > 0) parts.push(`สกิน +${fmtCompact(sAdd)}`);
                              if (sectAdd > 0) parts.push(`สำนัก +${fmtCompact(sectAdd)}`);
                              if (idx === 3) {
                                parts.unshift(`เดิน ×${moveSpd.totalMul.toFixed(2)}`);
                              } else if (idx === 4) {
                                const qiCdPct = Math.round(((0.28 * totalVal) / (totalVal + 520)) * 100);
                                if (qiCdPct > 0) parts.unshift(`ลดคูลดาวน์ -${qiCdPct}%`);
                              }
                              return (
                                <div key={m.label} className="rosterStatsPopCard">
                                  <div className="rosterStatsCardTop">
                                    <span>{m.icon} {m.label}</span>
                                    <b>{totalVal.toLocaleString('en')}</b>
                                  </div>
                                  <small className="rosterStatsCardSub">{parts.join(' · ')}</small>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Popup 3: Disciple Individual Skills */}
                  {subPopup === 'skills' && (() => {
                    const skScaling = getLineageSkillScaling(d.ln);
                    const skillPower = engine.sect.getSkillPowerStat(d, stats);
                    return (
                      <div
                        className="rosterSubOv"
                        onClick={() => setSubPopup(null)}
                      >
                        <div
                          className="rosterSubCard isSkillsPop"
                          style={{ '--rc': tc } as CSSProperties}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="rosterSubHead">
                            <div className="rosterSubHeadRow">
                              <div className="rosterSubTitleBlock">
                                <h4>✨ ทักษะ · {d.name || `ศิษย์ #${id}`}</h4>
                                <span>
                                  {lnObj ? `${lnObj.i} ${lnObj.n}` : '🥋 ศิษย์ฝึกหัด'} · ปลดล็อค {unlockedSkillCount}/{totalSkillCount}
                                  {d.ln < 0 ? ' · เลือกสายได้เมื่อ Lv.5' : ''}
                                </span>
                              </div>
                              <button
                                type="button"
                                className="modalCloseX"
                                aria-label="ปิด"
                                onClick={() => setSubPopup(null)}
                              >
                                ✕
                              </button>
                            </div>
                          </div>

                          <div className="rosterSubBody">
                            <div className="lineageScalingBanner">
                              <span>
                                {skScaling.badge} · พลังสกิล <b>{skillPower.toLocaleString('en')}</b>
                              </span>
                              <small>สูตร: {skScaling.formulaText}</small>
                            </div>

                            <div className="rosterSkillsGrid">
                              <div className="rosterSkillsPopCard isGuard">
                                <div className="rosterSkillsCardTop">
                                  <span className="rosterSkillsCardName">
                                    🛡️ ตั้งรับปราณคุ้มกาย
                                  </span>
                                  <span className="rosterSkillsBadge isOk">
                                    ป้องกัน · CD {Math.round(guardCdMax)}วิ
                                  </span>
                                </div>
                                <p>
                                  ตั้งท่า {guardDur.toFixed(1)} วิ กันดาเมจ {Math.round(defProf.guardChance * 100)}% (1 ครั้ง) · หลบพริ้ว {Math.round(defProf.dodgeChance * 100)}%
                                </p>
                              </div>
                              {skills.map((sk, idx) => {
                                const unlocked =
                                  idx === 0
                                    ? d.lv >= sk.unlockLv
                                    : d.ln >= 0 && d.lv >= sk.unlockLv;
                                const effectiveCd =
                                  sk.cd > 0
                                    ? Math.max(1, Math.round(sk.cd * atkSpd.skillCdScale))
                                    : 0;
                                const slotLabel =
                                  sk.slot === 'passive'
                                    ? 'ติดตัว'
                                    : sk.slot === 'ult'
                                    ? 'อันติ'
                                    : `ทักษะ ${sk.badge}`;
                                const badgeLabel = !unlocked
                                  ? d.ln < 0 && idx > 0 && d.lv >= sk.unlockLv
                                    ? `${slotLabel} · 🔒 ปลุกสาย Lv.5`
                                    : `${slotLabel} · 🔒 Lv.${sk.unlockLv}`
                                  : effectiveCd > 0
                                  ? `${slotLabel} · CD ${effectiveCd}วิ`
                                  : `${slotLabel} · ตลอด`;
                                const estSkillDmg = sk.slot !== 'passive' ? Math.round(skillPower * sk.mul) : 0;

                                return (
                                  <div
                                    key={sk.slot}
                                    className={`rosterSkillsPopCard${unlocked ? '' : ' isLocked'}${
                                      sk.slot === 'ult' ? ' isUlt' : ''
                                    }`}
                                  >
                                    <div className="rosterSkillsCardTop">
                                      <span className="rosterSkillsCardName">
                                        {sk.icon} {sk.name}
                                      </span>
                                      <span
                                        className={`rosterSkillsBadge${
                                          unlocked ? (sk.slot === 'ult' ? ' isUlt' : ' isOk') : ''
                                        }`}
                                      >
                                        {badgeLabel}
                                      </span>
                                    </div>
                                    <p>
                                      {sk.desc}
                                      {estSkillDmg > 0 && d.ln >= 0 ? (
                                        <span className="skillEstDmgTag">
                                          {' '}· ดาเมจพื้นฐาน ~{estSkillDmg.toLocaleString('en')}
                                        </span>
                                      ) : null}
                                    </p>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                  {/* Popup 4: Choose / Switch Lineage (12 Professions — Instant Activation) */}
                  {subPopup === 'lineage' && d.lv >= 5 && (() => {
                    const targetLn =
                      d.ln >= 0 && switchTargetLn === d.ln
                        ? (d.ln + 1) % TOTAL_LINEAGE_COUNT
                        : Math.max(0, Math.min(TOTAL_LINEAGE_COUNT - 1, switchTargetLn));
                    const switchCheck = engine.sect.canChangeDiscipleLineage(v, targetLn);
                    const preview = engine.sect.previewDiscipleLineageSwitch(v, targetLn);
                    const targetScaling = getLineageSkillScaling(targetLn);
                    const targetSkills = getLineageSkills(targetLn);
                    const isFirstPick = d.ln < 0;
                    const canAfford = preview
                      ? lineageScrolls >= preview.cost.scrolls &&
                        engine.gems >= preview.cost.gems &&
                        engine.sect.st.es >= preview.cost.es
                      : false;
                    const canCraftScroll =
                      engine.gems >= LINEAGE_SCROLL_CRAFT_COST.gems &&
                      engine.sect.st.es >= LINEAGE_SCROLL_CRAFT_COST.es;
                    return (
                      <div className="rosterSubOv" onClick={() => setSubPopup(null)}>
                        <div
                          className="rosterSubCard isSkillsPop"
                          style={{ '--rc': tc } as CSSProperties}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="rosterSubHead">
                            <div className="rosterSubHeadRow">
                              <div className="rosterSubTitleBlock">
                                <h4>
                                  {isFirstPick
                                    ? `⚡ เลือกสายอาชีพ · ${d.name || `ศิษย์ #${id}`}`
                                    : `🔄 เปลี่ยนสายอาชีพ · ${d.name || `ศิษย์ #${id}`}`}
                                </h4>
                                <span>
                                  {isFirstPick
                                    ? 'เลือกแล้วเริ่มใช้งานได้ทันที (ฟรี!) · ชุดเกราะใช้ร่วมกันทุกสาย'
                                    : `ปัจจุบัน: ${lnObj ? `${lnObj.i} ${lnObj.n}` : 'ฝึกหัด'} · มี 📜 ยันต์เปลี่ยนสาย ${lineageScrolls} ใบ (ดรอปบอส/หอคอย/หีบ)`}
                                </span>
                              </div>
                              <button
                                type="button"
                                className="modalCloseX"
                                aria-label="ปิด"
                                onClick={() => setSubPopup(null)}
                              >
                                ✕
                              </button>
                            </div>
                          </div>

                          <div className="rosterSubBody">
                            <div className="lineageSwitchGrid">
                              {LN.map((lnDef, lnIdx) => {
                                const isCur = lnIdx === d.ln;
                                const isSel = !isCur && lnIdx === targetLn;
                                const cats = getAllowedWeaponCategories(lnIdx)
                                  .map((c) => `${WEAPON_CATEGORY_META[c].icon}${WEAPON_CATEGORY_META[c].shortLabel}`)
                                  .join(' · ');
                                const sc = getLineageSkillScaling(lnIdx);
                                const lnHex = `#${(lnDef.c ?? 0xffd26a).toString(16).padStart(6, '0')}`;
                                return (
                                  <button
                                    key={lnIdx}
                                    type="button"
                                    disabled={isCur}
                                    className={`lineageSwitchCard${isCur ? ' isCurrent' : ''}${
                                      isSel ? ' isSelected' : ''
                                    }`}
                                    style={{ '--ln-col': lnHex } as CSSProperties}
                                    onClick={() => setSwitchTargetLn(lnIdx)}
                                  >
                                    <div className="lineageSwitchHead">
                                      <span style={{ color: lnHex }}>
                                        {lnDef.i} {lnDef.n}
                                      </span>
                                      <small className="lineageSwitchTag">
                                        {isCur ? 'ใช้อยู่' : sc.shortBadge}
                                      </small>
                                    </div>
                                    <div className="lineageSwitchMeta">
                                      {lnDef.role} · {cats}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>

                            {preview && (
                              <div className="lineageSwitchPreviewBox">
                                <div className="lineageSwitchPreviewStats">
                                  <span>
                                    ➡️ {LN[targetLn].i} {LN[targetLn].n}
                                  </span>
                                  <span>CP {preview.cp.toLocaleString('en')}</span>
                                  <span>HP {preview.maxHp.toLocaleString('en')}</span>
                                  <span>สกิล {preview.skillPower.toLocaleString('en')}</span>
                                  <span>
                                    {isFirstPick
                                      ? '🎁 ฟรี'
                                      : `📜 ${preview.cost.scrolls} ยันต์ (มี ${lineageScrolls})`}
                                  </span>
                                </div>
                                <div className="lineageSwitchScaleLine">
                                  <span>{targetScaling.badge}:</span>
                                  <small>{targetScaling.formulaText}</small>
                                </div>
                                <div className="lineageSwitchSkillPreviewList">
                                  {targetSkills.map((sk) => (
                                    <div key={sk.slot} className="lineageSwitchSkillMini">
                                      <b>
                                        {sk.icon} {sk.name}
                                      </b>
                                      <span>
                                        {sk.slot === 'passive'
                                          ? `ติดตัว · Lv.${sk.unlockLv}`
                                          : `Lv.${sk.unlockLv} · ${Math.round(sk.mul * 100)}%`}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                                {preview.stashesWeapon && (
                                  <div className="lineageSwitchWarn">
                                    ⚠️ อาวุธเดิม ({preview.stashesWeapon.name}) ไม่ตรงสาย ระบบจะขายเป็นเหรียญและสวมอาวุธใหม่ให้ทันที
                                  </div>
                                )}
                                {!isFirstPick && lineageScrolls < preview.cost.scrolls && (
                                  <div className="lineageSwitchWarn">
                                    📜 ยันต์เปลี่ยนสายไม่พอ (ต้องการ {preview.cost.scrolls} ใบ · มี {lineageScrolls} ใบ) — หาได้จากบอสเกาะ หอคอยนิรันดร์ หีบภารกิจ หรือหลอมด้านล่าง
                                  </div>
                                )}
                                {!switchCheck.ok && switchCheck.reason && (
                                  <div className="lineageSwitchWarn">❌ {switchCheck.reason}</div>
                                )}
                              </div>
                            )}
                          </div>

                          <div className="rosterSubFoot">
                            <button
                              type="button"
                              className="btn sec sm"
                              onClick={() => setSubPopup(null)}
                            >
                              ปิด
                            </button>
                            {!isFirstPick && preview && lineageScrolls < preview.cost.scrolls && (
                              <button
                                type="button"
                                className="btn sec sm"
                                disabled={!canCraftScroll}
                                onClick={() => {
                                  if (engine.craftLineageScroll()) {
                                    setTick((t) => t + 1);
                                    onRefresh?.();
                                  }
                                }}
                              >
                                📜 หลอม 1 ยันต์ ({LINEAGE_SCROLL_CRAFT_COST.gems}🪙+{LINEAGE_SCROLL_CRAFT_COST.es}🔮)
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn sm"
                              disabled={!switchCheck.ok || !canAfford}
                              onClick={() => {
                                if (engine.changeDiscipleLineage(vsIdx, targetLn)) {
                                  setSubPopup(null);
                                  setTick((t) => t + 1);
                                  onRefresh?.();
                                }
                              }}
                            >
                              ⚡ เลือกใช้สายนี้ทันที
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </>
              );
            })()
          )}
        </div>

        {activeRow && (
          <div className="cardFoot rosterFoot">
            {!activeRow.isMaxTier && !activeRow.lvReady && (
              <div
                className={`rosterQuestFootChip${
                  activeRow.xpPct >= 99.9 && activeRow.quest.cur < activeRow.quest.target
                    ? ' isBlocking'
                    : ''
                }`}
                title={`${activeRow.quest.title} (${activeRow.quest.cur}/${activeRow.quest.target})`}
              >
                <span>
                  {activeRow.quest.icon} {activeRow.quest.title} ({activeRow.quest.cur}/{activeRow.quest.target})
                </span>
                {activeRow.xpPct >= 99.9 && activeRow.quest.cur < activeRow.quest.target && (
                  <small>· รอภารกิจครบเพื่อเลื่อน Lv</small>
                )}
              </div>
            )}
            {activeRow.lvReady && (
              <button
                type="button"
                className="btn sm"
                disabled={!activeRow.canPill}
                onClick={() => {
                  engine.pillDisciple(activeRow.vsIdx);
                  setTick((t) => t + 1);
                  onRefresh?.();
                }}
              >
                💊 ทะลวงขั้น ({engine.sect.pc(activeRow.d).toLocaleString('en')}🪙)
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
        ) : tab === 'classes' ? (
          (() => {
            const safeLn = Math.max(0, Math.min(TOTAL_LINEAGE_COUNT - 1, codexLn));
            const lnDef = LN[safeLn];
            const lnHex = `#${(lnDef.c ?? 0xffd26a).toString(16).padStart(6, '0')}`;
            const scaling = getLineageSkillScaling(safeLn);
            const skills = getLineageSkills(safeLn);
            const allowedCats = getAllowedWeaponCategories(safeLn);
            const countByLn = new Array<number>(TOTAL_LINEAGE_COUNT).fill(0);
            const lv5Rows: typeof sortedRows = [];
            for (const r of sortedRows) {
              if (r.d.ln >= 0 && r.d.ln < TOTAL_LINEAGE_COUNT) countByLn[r.d.ln]++;
              if (r.d.lv >= 5) lv5Rows.push(r);
            }
            const assignRow =
              lv5Rows.find((r) => r.vsIdx === codexAssignVsIdx) ??
              lv5Rows.find((r) => r.d.ln < 0) ??
              lv5Rows[0] ??
              null;
            const isSameAsCurrent = assignRow ? assignRow.d.ln === safeLn : false;
            const assignCheck = assignRow
              ? engine.sect.canChangeDiscipleLineage(assignRow.v, safeLn)
              : { ok: false, reason: 'ยังไม่มีศิษย์ Lv.5+ ในสำนัก' };
            const assignCost = assignRow ? engine.sect.getLineageSwitchCost(assignRow.d) : { scrolls: 0, gems: 0, es: 0 };
            const assignPreview =
              assignRow && !isSameAsCurrent
                ? engine.sect.previewDiscipleLineageSwitch(assignRow.v, safeLn)
                : null;
            const canAffordAssign = assignRow
              ? lineageScrolls >= assignCost.scrolls &&
                engine.gems >= assignCost.gems &&
                engine.sect.st.es >= assignCost.es
              : false;
            const needCraftCodex =
              !!assignRow && !isSameAsCurrent && assignRow.d.ln >= 0 && lineageScrolls < assignCost.scrolls;
            const canCraftCodexScroll =
              engine.gems >= LINEAGE_SCROLL_CRAFT_COST.gems &&
              engine.sect.st.es >= LINEAGE_SCROLL_CRAFT_COST.es;
            const growthWeights = [0.14, 1, 0.85, 0.9, 1];
            const growthScores = lnDef.g.map((val, idx) => ({ idx, score: val * growthWeights[idx] }));
            const topGrowthSet = new Set(
              [...growthScores]
                .sort((a, b) => b.score - a.score)
                .slice(0, 2)
                .map((x) => x.idx)
            );
            const growthLabels = [
              { icon: '❤️', lbl: 'ชีวิต', val: lnDef.g[0], isTop: topGrowthSet.has(0) },
              { icon: '⚔️', lbl: 'โจมตี', val: lnDef.g[1], isTop: topGrowthSet.has(1) },
              { icon: '🛡️', lbl: 'ป้องกัน', val: lnDef.g[2], isTop: topGrowthSet.has(2) },
              { icon: '⚡', lbl: 'ว่องไว', val: lnDef.g[3], isTop: topGrowthSet.has(3) },
              { icon: '💫', lbl: 'ปราณ', val: lnDef.g[4], isTop: topGrowthSet.has(4) },
            ];
            const otherWeaponCats = WEAPON_CATEGORY_ORDER.filter((c) => !allowedCats.includes(c));
            const curLnCount = countByLn[safeLn] ?? 0;
            const activeCharSkinId = getActiveCharSkin(skins, safeLn)?.id ?? '';
            const activeWpnSkinId = getActiveWeaponSkin(skins, safeLn)?.id;
            const assignDisplayName = assignRow ? assignRow.d.name || `ศิษย์ #${assignRow.id}` : '';

            return (
              <>
                <div className="cardBody gachaSanctuaryBody">
                  {/* Top Toolbar matching Gacha: Segmented Tabs + Unboxed Ledger */}
                  <div className="gachaTopToolbar">
                    <div className="gachaToolbarLeft">
                      <div className="gachaModeTabs" role="tablist" aria-label="มุมมองหน้าสายอาชีพ">
                        <button
                          type="button"
                          role="tab"
                          aria-selected={codexView === 'overview'}
                          className={codexView === 'overview' ? 'on' : ''}
                          onClick={() => setCodexView('overview')}
                        >
                          ✨ ภาพรวมสาย
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={codexView === 'skills'}
                          className={codexView === 'skills' ? 'on' : ''}
                          onClick={() => setCodexView('skills')}
                        >
                          ⚔️ ทักษะ &amp; อาวุธ
                        </button>
                      </div>
                    </div>

                    <div className="gachaLedgerRow" aria-label="ข้อมูลสายอาชีพ">
                      <span style={{ color: lnHex }}>
                        {lnDef.i} {curLnCount} คนในสาย
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{scaling.badge}</span>
                      <span aria-hidden="true">·</span>
                      <span>📜 {lineageScrolls} ยันต์</span>
                      <span aria-hidden="true">·</span>
                      <span>Lv.5+ {lv5Rows.length} คน</span>
                    </div>
                  </div>

                  {/* Compact Control Strip matching Gacha: Target Disciple & Lineage Select */}
                  <div className="gachaControlStrip">
                    <div className="gachaFocusRow isScrollRow">
                      <select
                        className="gachaFocusSelect"
                        aria-label="เลือกสายอาชีพ"
                        value={String(safeLn)}
                        onChange={(e) => setCodexLn(Number(e.target.value))}
                      >
                        {LN.map((item, idx) => (
                          <option key={item.n} value={String(idx)}>
                            {item.i} {item.n} · {item.role}
                          </option>
                        ))}
                      </select>

                      {lv5Rows.length > 0 ? (
                        <select
                          className="gachaFocusSelect isDiscipleTarget"
                          aria-label="เลือกศิษย์ที่ต้องการเปลี่ยนสาย"
                          value={assignRow?.vsIdx ?? ''}
                          onChange={(e) => setCodexAssignVsIdx(Number(e.target.value))}
                        >
                          {lv5Rows.map((r) => {
                            const curLnName = r.d.ln >= 0 ? LN[r.d.ln].n.replace('สาย', '') : 'ใหม่';
                            return (
                              <option key={r.vsIdx} value={r.vsIdx}>
                                ศิษย์: {r.d.name || `#${r.id}`} (Lv.{r.d.lv} · {curLnName})
                              </option>
                            );
                          })}
                        </select>
                      ) : (
                        <span className="codexStripHint">
                          ฝึกศิษย์ถึง Lv.5 เพื่อเปลี่ยนสายอาชีพได้ทันที
                        </span>
                      )}
                    </div>
                  </div>

                  {codexView === 'overview' ? (
                    <div className="gachaBannerGrid">
                      {/* Left Focal Anchor: Live 3D Celestial Astrolabe Showcase */}
                      <div
                        className="gachaStagePane"
                        style={
                          {
                            '--gacha-ln-col': lnHex,
                            '--gacha-rc': lnHex,
                            '--omen-col': lnHex,
                          } as CSSProperties
                        }
                      >
                        <GachaAstrolabeBackdropSvg accentColor={lnHex} />

                        <div className="gachaHeroStageWrap">
                          <HeroPreviewCenter
                            dragProps={bindDiscipleDrag}
                            title="ลากซ้าย-ขวาเพื่อหมุนดูชุดประจำอาชีพ 360°"
                            gender={codexGender}
                            onToggleGender={() => setCodexGender((g) => (g === 0 ? 1 : 0))}
                            onRotate={() => rotateDiscipleYaw(90)}
                          >
                            <SkinArtwork
                              kind="char"
                              skinId={activeCharSkinId}
                              ln={safeLn}
                              partnerSkinId={activeWpnSkinId}
                              gender={codexGender}
                              fullBody
                              yawDeg={discipleYaw}
                              className="gachaHero3dImg"
                            />
                          </HeroPreviewCenter>
                        </div>

                        <div className="gachaStageScrim">
                          <div className="gachaStageKicker">
                            <span>{lnDef.i} {lnDef.role}</span>
                            <span aria-hidden="true">·</span>
                            <span>{scaling.badge}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {allowedCats.map((c) => WEAPON_CATEGORY_META[c].icon).join(' ')}{' '}
                              {allowedCats.map((c) => WEAPON_CATEGORY_META[c].shortLabel).join('/')}
                            </span>
                          </div>

                          <div className="gachaStageTitleRow">
                            <h3 style={{ color: lnHex }}>
                              {lnDef.i} {lnDef.n}
                            </h3>
                            <button
                              type="button"
                              className="gachaInspectLink"
                              onClick={() => {
                                setSkinFocusLn(safeLn);
                                setTab('skins');
                              }}
                            >
                              🎨 ดูสกิน ↗
                            </button>
                          </div>

                          <div className="gachaStageStats" title={LND[safeLn]}>
                            {LND[safeLn]}
                          </div>
                        </div>
                      </div>

                      {/* Right Control Rail: 12-Class Pick Grid + Growth Strip + Formula */}
                      <div className="gachaControlPane">
                        <div className="gachaPickSection isFlexScroll">
                          <div className="gachaSectionHead">
                            <span>เลือกดู 12 สายอาชีพ</span>
                            <small>แตะเพื่อพรีวิว 3D</small>
                          </div>

                          <div className="gachaPickGrid isScrollable isClassPickGrid">
                            {LN.map((item, idx) => {
                              const itemHex = `#${(item.c ?? 0xffd26a).toString(16).padStart(6, '0')}`;
                              const countInSect = countByLn[idx] ?? 0;
                              const isActive = idx === safeLn;
                              const wpnIcons = getAllowedWeaponCategories(idx)
                                .map((c) => WEAPON_CATEGORY_META[c].icon)
                                .join('');
                              return (
                                <button
                                  key={item.n}
                                  type="button"
                                  className={`gachaPickBtn isClassBtn${isActive ? ' isActive' : ''}`}
                                  style={{ '--rc': itemHex } as CSSProperties}
                                  onClick={() => setCodexLn(idx)}
                                >
                                  <span className="codexPickEmblem" aria-hidden="true">
                                    {item.i}
                                  </span>
                                  <div className="gachaPickMeta">
                                    <div className="gachaPickName" style={{ color: itemHex }}>
                                      {item.n.replace('สาย', '')}
                                    </div>
                                    <div className="gachaPickSub">
                                      <span>{wpnIcons}</span>
                                      <span aria-hidden="true">·</span>
                                      <span className={countInSect > 0 ? 'isOwnedTxt' : ''}>
                                        {countInSect > 0 ? `×${countInSect}` : item.role}
                                      </span>
                                    </div>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* 5-Stat Growth Strip matching Gacha Pity Section */}
                        <div className="gachaPitySection">
                          <div className="gachaSectionHead">
                            <span>อัตราเติบโตต่อเลเวล</span>
                            <small>จุดเด่นเน้นสีสาย</small>
                          </div>
                          <div className="sanctuaryStatStrip">
                            {growthLabels.map((g) => (
                              <div
                                key={g.lbl}
                                className={`sanctuaryStatCell${g.isTop ? ' isHi' : ''}`}
                              >
                                <span>{g.icon} {g.lbl}</span>
                                <b style={g.isTop ? { color: lnHex } : undefined}>
                                  +{g.val}
                                </b>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Unboxed Skill Formula & Weapons Summary */}
                        <div className="gachaRateSummary">
                          <div className="gachaRateLegend">
                            <span>
                              📈 <b>{scaling.formulaText}</b>
                            </span>
                            <span className="gachaSep" aria-hidden="true">·</span>
                            <span>
                              อาวุธ:{' '}
                              {allowedCats
                                .map((c) => `${WEAPON_CATEGORY_META[c].icon} ${WEAPON_CATEGORY_META[c].label}`)
                                .join(' / ')}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Secondary View: Skills & Weapons Layout matching Gacha Rates View */
                    <div className="gachaRatesLayout isScrollableView">
                      <div className="gachaRateSection">
                        <div className="gachaSectionHead">
                          <span style={{ color: lnHex }}>
                            {lnDef.i} {lnDef.n} · {lnDef.role}
                          </span>
                          <b className="gachaPityCounter">{scaling.formulaText}</b>
                        </div>
                        <div className="codexRatesDesc">{LND[safeLn]}</div>
                        <div className="codexWeaponInlineList">
                          {allowedCats.map((cat) => {
                            const meta = WEAPON_CATEGORY_META[cat];
                            return (
                              <div
                                key={cat}
                                className="codexWeaponPerkItem isAllowed"
                                style={{ '--cat-col': meta.color } as CSSProperties}
                              >
                                <div className="codexWeaponPerkHead">
                                  <b>
                                    {meta.icon} {meta.label}
                                  </b>
                                  <span>{meta.perkBadge}</span>
                                </div>
                                <small>{meta.perkSummary}</small>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="gachaRateSection">
                        <div className="gachaSectionHead">
                          <span>ทักษะประจำสาย ({skills.length})</span>
                          <small>
                            {assignRow
                              ? `คำนวณจาก ${assignDisplayName}`
                              : 'ปลดล็อคครบทุกทักษะตั้งแต่ Lv.1'}
                          </small>
                        </div>
                        <div className="codexSkillsList">
                          {skills.map((sk) => {
                            const slotMeta =
                              sk.slot === 'passive'
                                ? `ติดตัว · Lv.${sk.unlockLv}`
                                : `${sk.slot === 'ult' ? 'อันติ' : `สกิล ${sk.badge}`} · Lv.${sk.unlockLv} · ${Math.round(sk.mul * 100)}% · ${sk.cd}วิ`;
                            const estDmg =
                              sk.slot !== 'passive' && assignPreview
                                ? Math.round(assignPreview.skillPower * sk.mul)
                                : sk.slot !== 'passive' && assignRow && isSameAsCurrent
                                ? Math.round(
                                    engine.sect.getSkillPowerStat(assignRow.d, assignRow.stats) *
                                      sk.mul
                                  )
                                : null;
                            return (
                              <div
                                key={sk.slot}
                                className={`codexSkillRow${sk.slot === 'ult' ? ' isUlt' : ''}${
                                  sk.slot === 'passive' ? ' isPassive' : ''
                                }`}
                              >
                                <div className="codexSkillRowTop">
                                  <span className="codexSkillName">
                                    {sk.icon} {sk.name}
                                  </span>
                                  <span className={`codexSkillMeta${sk.slot === 'ult' ? ' isUlt' : ''}`}>
                                    {slotMeta}
                                  </span>
                                </div>
                                <p className="codexSkillDesc">
                                  {sk.desc}
                                  {estDmg != null ? (
                                    <span className="skillEstDmgTag">
                                      {' '}· ~{estDmg.toLocaleString('en')}
                                    </span>
                                  ) : null}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {otherWeaponCats.length > 0 && (
                        <details className="codexWeaponGuideDetails">
                          <summary className="codexWeaponGuideSummary">
                            <span>⚔️ ดูเปรียบเทียบอาวุธประเภทอื่น ({otherWeaponCats.length})</span>
                            <small>แตะเพื่อเปิด/ปิด</small>
                          </summary>
                          <div className="codexWeaponGuideGrid">
                            {otherWeaponCats.map((cat) => {
                              const meta = WEAPON_CATEGORY_META[cat];
                              return (
                                <div
                                  key={cat}
                                  className="codexWeaponGuideTile"
                                  style={{ '--cat-col': meta.color } as CSSProperties}
                                >
                                  <div className="codexWeaponGuideTop">
                                    <b>
                                      {meta.icon} {meta.label}
                                    </b>
                                    <span>{meta.perkBadge}</span>
                                  </div>
                                  <p>{meta.perkSummary}</p>
                                </div>
                              );
                            })}
                          </div>
                        </details>
                      )}
                    </div>
                  )}
                </div>

                {/* Permanently Pinned Action Dock (Exact Gacha Footer Pattern) */}
                <div className="cardFoot gachaPinnedFoot">
                  <button
                    type="button"
                    className="gachaPullBtn isSingle"
                    onClick={() => setCodexView((v) => (v === 'overview' ? 'skills' : 'overview'))}
                  >
                    <span className="gachaPullTitle">
                      {codexView === 'overview' ? '⚔️ ดูทักษะ & อาวุธ' : '← กลับภาพรวม 3D'}
                    </span>
                    <span className="gachaPullCost">
                      {codexView === 'overview' ? '5 ทักษะ · สูตรพลังสกิล' : 'พรีวิวตัวละคร & 12 สาย'}
                    </span>
                  </button>

                  {lv5Rows.length === 0 ? (
                    <button type="button" className="gachaPullBtn isMulti" disabled>
                      <span className="gachaPullTitle">ฝึกศิษย์ถึง Lv.5 ก่อน</span>
                      <span className="gachaPullCost">เพื่อเลือกใช้ {lnDef.n}</span>
                    </button>
                  ) : needCraftCodex ? (
                    <button
                      type="button"
                      className={`gachaPullBtn isMulti${!canCraftCodexScroll ? ' isLow' : ''}`}
                      disabled={!canCraftCodexScroll}
                      onClick={() => {
                        if (engine.craftLineageScroll()) {
                          setTick((t) => t + 1);
                          onRefresh?.();
                        }
                      }}
                    >
                      <span className="gachaPullTitle">📜 หลอม 1 ยันต์เปลี่ยนสาย</span>
                      <span className="gachaPullCost">
                        ใช้ {LINEAGE_SCROLL_CRAFT_COST.gems}🪙 + {LINEAGE_SCROLL_CRAFT_COST.es}🔮 · มี {lineageScrolls} ใบ
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className={`gachaPullBtn isMulti${
                        !assignRow || isSameAsCurrent || !assignCheck.ok || !canAffordAssign
                          ? ' isLow'
                          : ''
                      }`}
                      disabled={
                        !assignRow ||
                        isSameAsCurrent ||
                        !assignCheck.ok ||
                        !canAffordAssign
                      }
                      onClick={() => {
                        if (!assignRow) return;
                        if (engine.changeDiscipleLineage(assignRow.vsIdx, safeLn)) {
                          setSelectedVsIdx(assignRow.vsIdx);
                          setTick((t) => t + 1);
                          onRefresh?.();
                        }
                      }}
                    >
                      <span className="gachaPullTitle">
                        {isSameAsCurrent
                          ? `✓ ใช้${lnDef.n}อยู่แล้ว`
                          : assignRow && assignRow.d.ln < 0
                          ? `⚡ ใช้ ${lnDef.n} ทันที`
                          : `⚡ เปลี่ยนเป็น ${lnDef.n}`}
                      </span>
                      <span className="gachaPullCost">
                        {isSameAsCurrent
                          ? assignDisplayName
                          : assignRow && assignRow.d.ln < 0
                          ? `ฟรี · ${assignDisplayName}`
                          : `${assignCost.scrolls}📜 ยันต์ (มี ${lineageScrolls}) · ${assignDisplayName}`}
                      </span>
                    </button>
                  )}
                </div>
              </>
            );
          })()
        ) : tab === 'enhance' ? (
          <BlacksmithWorkspace
            engine={engine}
            initialTarget={initialEnhanceTarget}
            onOpenSkinGacha={() => setTab('gacha')}
            onRefresh={() => {
              setTick((t) => t + 1);
              onRefresh?.();
            }}
          />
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
  onClose: () => void;
  onRefresh: () => void;
}

const NB_ORDER = [4, 35, 36, 37, 38, 39];
const NB_META: Record<number, { n: string; d: string }> = {
  4: { n: '📦 หอคลัง', d: 'เพิ่มความจุทรัพยากร +25 ต่อขั้น' },
  35: { n: '🌿 แปลงสมุนไพร', d: 'ผลิตเหรียญสำนักอัตโนมัติ' },
  36: { n: '🏪 ตลาดยุทธภัณฑ์', d: 'ขายอุปกรณ์ที่ดรอปได้ราคาสูงขึ้น' },
  37: { n: '⚗️ หอปรุงโอสถ', d: 'ลดค่ายาทะลวงขั้น & เพิ่ม EXP' },
  38: { n: '🔨 โรงหลอมอาวุธ', d: 'เพิ่ม ATK/DEF ศิษย์ & เพิ่มโอกาสตีบวกสำเร็จ (สูงสุด +25%)' },
  39: { n: '🏥 เรือนหมอเทวดา', d: 'ฟื้นพลังชีวิตศิษย์บาดเจ็บเร็วขึ้น' },
};

export function BuildingsModal({
  engine,
  onClose,
  onRefresh,
}: BuildingsModalProps) {
  const [queueSheetOpen, setQueueSheetOpen] = useState(false);
  const autoBuild = !!engine.sect.st.au[2];
  const queue = engine.sect.getBuildQueue();
  const pinnedType = queue[0] ?? engine.sect.st.buildGoal ?? null;
  const activeBuild = engine.world.getActiveBuildProgress();
  const nextPlan = engine.sect.getBuildPlan(true, true);
  const nextTitle = nextPlan ? `${NB_META[nextPlan.t]?.n || 'อาคาร'} Lv.${nextPlan.L}` : '';
  const houseStats = engine.sect.getPersonalHouseStats();

  const gems = Math.floor(engine.gems);
  const stage = engine.world.stage;
  const sectBuffs = engine.sect.getSectLevelBuffs();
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
                  <span className={sectLvOk ? 'isOk' : 'isLack'}>
                    🏯 สำนัก Lv.{sectLv}/{reqSectLv}
                  </span>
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
                  ปลุกสายอาชีพ 12 สาย {combatCount} คน (สายช่าง {stewardCount} คน) · ศิษย์ฝึกหัด Lv.1–4 {apprenticeCount} คน · เร่งก่อสร้าง +{sectBuildBonusPct}%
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
