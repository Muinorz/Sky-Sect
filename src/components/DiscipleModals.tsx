import { useEffect, useState, type CSSProperties } from 'react';
import {
  COST,
  CP,
  DISCIPLE_GRADE_META,
  type DiscipleGrade,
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
import { CharacterPortrait, GearArtwork, HeroPreviewCenter, SkinArtwork } from './SectArtwork';
import { toLightInk } from '../utils/hudHelpers';

export type RosterCategory = 'all' | 'disciples';
export type RosterModalTab = 'roster' | 'classes' | 'skins' | 'gacha' | 'enhance';
type UnifiedRosterTab = 'roster' | 'classes' | 'skins' | 'enhance';

function fmtCompact(n: number): string {
  const v = Math.round(n);
  if (v >= 100000) return `${Math.round(v / 1000)}k`;
  if (v >= 10000) return `${(v / 1000).toFixed(1)}k`;
  return String(v);
}

function normalizeTab(t: RosterModalTab, sub?: null | 'stats' | 'skills' | 'lineage'): UnifiedRosterTab {
  if (sub === 'lineage') return 'classes';
  if (t === 'gacha') return 'skins';
  return t;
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
  { icon: '❤️', label: 'พลังชีวิต', short: 'ชีวิต' },
  { icon: '⚔️', label: 'โจมตี', short: 'โจมตี' },
  { icon: '🛡️', label: 'ป้องกัน', short: 'ป้องกัน' },
  { icon: '⚡', label: 'ความว่องไว', short: 'ว่องไว' },
  { icon: '💫', label: 'พลังปราณ', short: 'ปราณ' },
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
  const [tab, setTab] = useState<UnifiedRosterTab>(() => normalizeTab(initialTab, initialSubPopup));
  const [skinSubMode, setSkinSubMode] = useState<'skins' | 'gacha'>(() =>
    initialTab === 'gacha' ? 'gacha' : 'skins'
  );
  const [skinFocusLn, setSkinFocusLn] = useState<number | null>(initialFocusLn);
  const [codexLn, setCodexLn] = useState<number>(
    initialFocusLn != null && initialFocusLn >= 0 && initialFocusLn < TOTAL_LINEAGE_COUNT
      ? initialFocusLn
      : 0
  );
  const [codexAssignVsIdx, setCodexAssignVsIdx] = useState<number | null>(initialVsIdx);
  const [codexView, setCodexView] = useState<'overview' | 'skills'>('overview');
  const [codexGender, setCodexGender] = useState<0 | 1>(0);
  const [rosterView, setRosterView] = useState<'overview' | 'details'>(() =>
    initialSubPopup === 'stats' || initialSubPopup === 'skills' ? 'details' : 'overview'
  );
  const [rosterDetailOpen, setRosterDetailOpen] = useState<boolean>(
    () => initialVsIdx != null || initialSubPopup === 'stats' || initialSubPopup === 'skills'
  );
  const [codexDetailOpen, setCodexDetailOpen] = useState<boolean>(
    () => initialFocusLn != null && initialFocusLn >= 0 && initialFocusLn < TOTAL_LINEAGE_COUNT
  );
  const [selectedVsIdx, setSelectedVsIdx] = useState<number | null>(initialVsIdx);
  const [inspectSlot, setInspectSlot] = useState<GearSlot | null>(null);
  const [rosterSort, setRosterSort] = useState<{
    col: 'name' | 'ln' | 'lv' | 'cp';
    dir: 'asc' | 'desc';
  }>({ col: 'cp', dir: 'desc' });
  const toggleRosterSort = (col: 'name' | 'ln' | 'lv' | 'cp') =>
    setRosterSort((prev) =>
      prev.col === col
        ? { col, dir: prev.dir === 'desc' ? 'asc' : 'desc' }
        : { col, dir: col === 'name' || col === 'ln' ? 'asc' : 'desc' }
    );
  const [, setTick] = useState(0);

  useEffect(() => {
    setTab(normalizeTab(initialTab, initialSubPopup));
    if (initialTab === 'gacha') {
      setSkinSubMode('gacha');
    } else if (initialTab === 'skins') {
      setSkinSubMode('skins');
    }
    if (initialSubPopup === 'stats' || initialSubPopup === 'skills') {
      setRosterView('details');
      setRosterDetailOpen(true);
    } else {
      setRosterView('overview');
    }
  }, [initialTab, initialSubPopup]);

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
      setRosterDetailOpen(true);
    }
  }, [initialVsIdx]);

  // Only refresh live disciple HP/EXP while viewing the Roster overview (paused on other tabs or popups)
  useEffect(() => {
    if (tab !== 'roster' || inspectSlot !== null) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 900);
    return () => window.clearInterval(id);
  }, [tab, inspectSlot]);

  const el = engine.sect.el_();
  const skins = engine.getSkinState();
  const enh = engine.getEnhanceState();

  const sortedRows = el
    .map((v) => {
      const vsIdx = engine.world.vs.indexOf(v);
      const id = engine.sect.eid(v);
      const d = v.sx!;
      ensureDiscipleGear(d);
      const cp = engine.sect.cp(d);
      const needLv = CP[d.t] ?? 1e9;
      const isMaxTier = d.t >= 4;
      const lvReady = !isMaxTier && d.lv >= needLv;
      const canPill = lvReady && engine.gems >= engine.sect.pc(d);
      return {
        v,
        vsIdx,
        id,
        d,
        cp,
        needLv,
        isMaxTier,
        lvReady,
        canPill,
      };
    })
    .sort((a, b) => {
      const mul = rosterSort.dir === 'asc' ? 1 : -1;
      let diff = 0;
      if (rosterSort.col === 'name') {
        const na = a.d.name || `ศิษย์ #${a.id}`;
        const nb = b.d.name || `ศิษย์ #${b.id}`;
        diff = na.localeCompare(nb, 'th');
      } else if (rosterSort.col === 'ln') {
        diff = (a.d.ln < 0 ? 99 : a.d.ln) - (b.d.ln < 0 ? 99 : b.d.ln);
      } else if (rosterSort.col === 'lv') {
        diff = a.d.lv - b.d.lv;
      } else {
        diff = a.cp - b.cp;
      }
      if (diff !== 0) return diff * mul;
      return b.cp - a.cp || b.d.lv - a.d.lv || a.id - b.id;
    });

  const activeRow =
    sortedRows.find((r) => r.vsIdx === selectedVsIdx) ??
    sortedRows[0] ??
    null;

  const elCap = engine.world.eliteCap;
  const pendingCount = engine.sect.getPendingRecruitCount();
  const skinColStats = getSkinCollectionStats(skins);
  const tickets = engine.sect.getSkinTickets();
  const lineageScrolls = engine.sect.getLineageScrolls();

  const jumpToClassesForDisciple = (rowVsIdx: number, rowLn: number) => {
    setInspectSlot(null);
    setCodexAssignVsIdx(rowVsIdx);
    if (rowLn >= 0 && rowLn < TOTAL_LINEAGE_COUNT) {
      setCodexLn(rowLn);
      setCodexDetailOpen(true);
    } else {
      setCodexDetailOpen(false);
    }
    setCodexView('overview');
    setTab('classes');
  };

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady cardRoster isRosterShowcase" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead rosterHead">
          <div className="rosterHeadRow">
            <h2>
              {tab === 'roster'
                ? '👥 ศิษย์สำนัก'
                : tab === 'classes'
                ? '📚 สายอาชีพ 12 สาย'
                : tab === 'skins'
                ? '🎨 สกิน & อัญเชิญอาวุธ'
                : '🔨 ตีบวกทั้งสำนัก'}
            </h2>
            <div className="rosterHeadRightMeta">
              {tab === 'roster' ? (
                <span className="rosterHeadCount">
                  {el.length}{pendingCount > 0 ? `+${pendingCount}` : ''}/{elCap} คน
                </span>
              ) : tab === 'classes' ? (
                <span className="rosterHeadCount isTickets">
                  12 สาย · 📜 {lineageScrolls} ยันต์
                </span>
              ) : tab === 'skins' ? (
                <span className="rosterHeadCount isTickets">
                  🎫 {tickets.toLocaleString('en')} · สะสม {skinColStats.unlockedTotal}/{skinColStats.totalAll}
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
              onClick={() => {
                setRosterDetailOpen(false);
                setInspectSlot(null);
                setTab('roster');
              }}
            >
              <span>👥 ศิษย์ ({el.length}/{elCap})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'classes'}
              className={tab === 'classes' ? 'on' : ''}
              onClick={() => {
                if (activeRow) {
                  setCodexAssignVsIdx(activeRow.vsIdx);
                  if (activeRow.d.ln >= 0) setCodexLn(activeRow.d.ln);
                }
                setCodexDetailOpen(false);
                setTab('classes');
              }}
            >
              <span>📚 สายอาชีพ</span>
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
              <span>🎨 สกิน &amp; สุ่ม</span>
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
          !activeRow ? (
            <>
              <div className="cardBody gachaSanctuaryBody">
                <div className="rosterEmpty">
                  ยังไม่มีศิษย์ในสำนัก — กดปุ่ม “รับศิษย์” ที่หน้าจอหลักเพื่อเชิญศิษย์เข้าสำนัก
                </div>
              </div>
              <div className="cardFoot gachaPinnedFoot">
                <button type="button" className="gachaPullBtn isSingle" onClick={onClose}>
                  <span className="gachaPullTitle">← ปิดหน้าต่าง</span>
                  <span className="gachaPullCost">กลับสู่หน้าหลัก</span>
                </button>
                <button
                  type="button"
                  className="gachaPullBtn isMulti"
                  onClick={() => setTab('classes')}
                >
                  <span className="gachaPullTitle">📚 ดู 12 สายอาชีพ</span>
                  <span className="gachaPullCost">สำรวจสายพลัง &amp; ทักษะ</span>
                </button>
              </div>
            </>
          ) : (
            (() => {
              const { v, vsIdx, id, d, cp, needLv, isMaxTier, lvReady, canPill } = activeRow;
              const rawStats = effStats(d, skins);
              const stats = engine.sect.getEffectiveStats(d, skins);
              const bonus = gearBonus(d);
              const sBonus = skinStatBonus(d, skins);
              const maxHp = Math.max(1, Math.round(stats[0]));
              const curHp = Math.min(maxHp, Math.max(0, Math.ceil(d.hp)));
              const hpPct = Math.max(0, Math.min(100, (curHp / maxHp) * 100));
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

              const tierIdx = Math.min(4, d.t || 0);
              const tc = TH[tierIdx] || TH[0];
              const gradeIdx = (Math.max(0, Math.min(3, d.r ?? 0)) as DiscipleGrade);
              const gradeMeta = DISCIPLE_GRADE_META[gradeIdx];
              const lnObj = d.ln >= 0 ? LN[d.ln] : null;
              const stageAccent = lnObj
                ? `#${(lnObj.c ?? 0xffd26a).toString(16).padStart(6, '0')}`
                : tc;
              const atkSpd = getDiscipleAttackSpeed(d);
              const moveSpd = getDiscipleMoveSpeed(d);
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
              const skScaling = getLineageSkillScaling(d.ln);
              const skillPower = engine.sect.getSkillPowerStat(d, stats);
              const inspectedItem = inspectSlot ? d.eq?.[inspectSlot] ?? null : null;
              const inspectElDef = inspectedItem?.element
                ? FORGE_ELEMENT_MAP[inspectedItem.element]
                : null;
              const inspectRarColor = inspectedItem
                ? GEAR_RARITY_COLOR[inspectedItem.rarity]
                : '#b89b66';

              const xpLabel = isMaxTier
                ? 'MAX'
                : lvReady
                ? engine.sect.st.au[1]
                  ? `ทะลวงเอง ${Math.round(selfBreakPct)}%`
                  : `ตัน Lv.${needLv}`
                : xpPct >= 99.9 && quest.cur < quest.target
                ? `รอ ${quest.icon}${quest.cur}/${quest.target}`
                : `${Math.round(xpPct)}%`;

              const readyBreakCount = sortedRows.filter((r) => r.canPill).length;
              const tcInk = toLightInk(tc, '#374151');
              const gradeInk = toLightInk(gradeMeta.color, '#475569');

              if (!rosterDetailOpen) {
                return (
                  <div className="cardBody gachaSanctuaryBody">
                    <div className="sanctuaryListPane">
                      <div className="gachaSectionHead">
                        <span>
                          ศิษย์สำนัก ({sortedRows.length}/{elCap})
                          {readyBreakCount > 0 ? ` · ✨ พร้อมทะลวง ${readyBreakCount}` : ''}
                        </span>
                        <small>แตะหัวตารางเพื่อเรียง · แตะแถวเพื่อดูรายละเอียด</small>
                      </div>

                      <div className="sanctuaryTableWrap">
                        <table className="sanctuaryTable" aria-label="รายชื่อศิษย์สำนัก">
                          <colgroup>
                            <col style={{ width: '35%' }} />
                            <col style={{ width: '21%' }} />
                            <col style={{ width: '11%' }} />
                            <col style={{ width: '17%' }} />
                            <col style={{ width: '16%' }} />
                          </colgroup>
                          <thead>
                            <tr>
                              <th>
                                <button
                                  type="button"
                                  className={`sanctuarySortBtn${rosterSort.col === 'name' ? ' on' : ''}`}
                                  onClick={() => toggleRosterSort('name')}
                                >
                                  ศิษย์{rosterSort.col === 'name' ? (rosterSort.dir === 'asc' ? ' ▴' : ' ▾') : ''}
                                </button>
                              </th>
                              <th>
                                <button
                                  type="button"
                                  className={`sanctuarySortBtn${rosterSort.col === 'ln' ? ' on' : ''}`}
                                  onClick={() => toggleRosterSort('ln')}
                                >
                                  สาย{rosterSort.col === 'ln' ? (rosterSort.dir === 'asc' ? ' ▴' : ' ▾') : ''}
                                </button>
                              </th>
                              <th className="isCenter">
                                <button
                                  type="button"
                                  className={`sanctuarySortBtn${rosterSort.col === 'lv' ? ' on' : ''}`}
                                  onClick={() => toggleRosterSort('lv')}
                                >
                                  Lv.{rosterSort.col === 'lv' ? (rosterSort.dir === 'asc' ? ' ▴' : ' ▾') : ''}
                                </button>
                              </th>
                              <th className="isNum">
                                <button
                                  type="button"
                                  className={`sanctuarySortBtn${rosterSort.col === 'cp' ? ' on' : ''}`}
                                  onClick={() => toggleRosterSort('cp')}
                                >
                                  พลังรบ{rosterSort.col === 'cp' ? (rosterSort.dir === 'asc' ? ' ▴' : ' ▾') : ''}
                                </button>
                              </th>
                              <th className="isNum">สถานะ</th>
                            </tr>
                          </thead>
                          <tbody>
                            {sortedRows.map((row) => {
                              const { v: rV, vsIdx: rVsIdx, id: rId, d: rD, cp: rCp, canPill: rCanPill } = row;
                              const rTierIdx = Math.min(4, rD.t || 0);
                              const rTc = TH[rTierIdx] || TH[0];
                              const rTcInk = toLightInk(rTc, '#374151');
                              const rLn = rD.ln >= 0 ? LN[rD.ln] : null;
                              const isSel = selectedVsIdx === rVsIdx;
                              const rName = rD.name || `ศิษย์ #${rId}`;
                              const rGrade = (rD.r ?? 0) > 0 ? DISCIPLE_GRADE_META[(rD.r ?? 0) as DiscipleGrade] : null;
                              const rStShort = rCanPill
                                ? '✨ ทะลวง'
                                : rD.ko
                                ? '🤕 คลาน'
                                : rD.st === 'raid'
                                ? `⚔️ ก.${rD.isl + 1}`
                                : rD.st === 'tower'
                                ? rV.towerOnSect
                                  ? '🌀 รวมพล'
                                  : '🏝️ นิรันดร์'
                                : rD.st === 'heal'
                                ? '💚 พัก'
                                : rD.ln === 5
                                ? '⚒️ ช่าง'
                                : rD.ln < 0
                                ? '🧹 ฝึกหัด'
                                : '🏠 สำนัก';
                              const openRowDetail = () => {
                                setSelectedVsIdx(rVsIdx);
                                setInspectSlot(null);
                                setRosterView('overview');
                                setRosterDetailOpen(true);
                              };
                              return (
                                <tr
                                  key={`pick-${rVsIdx}`}
                                  tabIndex={0}
                                  aria-selected={isSel}
                                  className={isSel ? 'isActive' : ''}
                                  style={{ '--rc': rTcInk } as CSSProperties}
                                  onClick={openRowDetail}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                      e.preventDefault();
                                      openRowDetail();
                                    }
                                  }}
                                >
                                  <td>
                                    <div className="sanctuaryCellName" style={{ color: rTcInk }} title={rName}>
                                      {rGrade && (
                                        <span
                                          className="sanctuaryCellIcon"
                                          style={{ color: toLightInk(rGrade.color, '#475569') }}
                                          title={`พรสวรรค์ระดับ${rGrade.name}`}
                                        >
                                          {rGrade.icon}
                                        </span>
                                      )}
                                      <span className="sanctuaryCellNameText">{rName}</span>
                                    </div>
                                  </td>
                                  <td className="sanctuaryCellMuted" title={rLn ? rLn.n : 'ศิษย์ฝึกหัด'}>
                                    {rLn ? `${rLn.i} ${rLn.n.replace('สาย', '')}` : '🥋 ฝึกหัด'}
                                  </td>
                                  <td className="isCenter">{rD.lv}</td>
                                  <td className="isNum" title={`พลังรบ ${rCp.toLocaleString('en')}`}>
                                    {fmtCompact(rCp)}
                                  </td>
                                  <td className={`isNum ${rCanPill ? 'sanctuaryCellOk' : 'sanctuaryCellMuted'}`}>
                                    <span>{rStShort}</span>
                                    <span className="sanctuaryRowChevron" aria-hidden="true">›</span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <>
                  <div className="cardBody gachaSanctuaryBody">
                    <div className="gachaTopToolbar hasBackBtn">
                      <div className="gachaToolbarLeft">
                        <button
                          type="button"
                          className="sanctuaryBackBtn"
                          onClick={() => {
                            setInspectSlot(null);
                            setRosterDetailOpen(false);
                          }}
                        >
                          ← รายชื่อ
                        </button>
                        <div className="gachaModeTabs" role="tablist" aria-label="มุมมองศิษย์สำนัก">
                          <button
                            type="button"
                            role="tab"
                            aria-selected={rosterView === 'overview'}
                            className={rosterView === 'overview' ? 'on' : ''}
                            onClick={() => setRosterView('overview')}
                          >
                            👤 ข้อมูล &amp; สวมใส่
                          </button>
                          <button
                            type="button"
                            role="tab"
                            aria-selected={rosterView === 'details'}
                            className={rosterView === 'details' ? 'on' : ''}
                            onClick={() => setRosterView('details')}
                          >
                            📊 ค่าพลัง &amp; ทักษะ ({unlockedSkillCount}/{totalSkillCount})
                          </button>
                        </div>
                      </div>

                      <div className="gachaLedgerRow" aria-label="สถานะศิษย์ที่เลือก">
                        <span style={{ color: tcInk }}>Lv.{d.lv} {TN[d.t]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="isGold">💥 {cp.toLocaleString('en')}</span>
                        <span aria-hidden="true">·</span>
                        <span>{stLabel}</span>
                      </div>
                    </div>

                    {rosterView === 'overview' ? (
                      <div className="sanctuaryDetailScroll">
                        <div
                          className="sanctuaryDetailHero"
                          style={
                            {
                              '--gacha-ln-col': stageAccent,
                              '--gacha-rc': tcInk,
                              '--omen-col': stageAccent,
                            } as CSSProperties
                          }
                        >
                          <div className="sanctuaryDetailMedia">
                            <GachaAstrolabeBackdropSvg accentColor={stageAccent} />
                            <div className="gachaHeroStageWrap">
                              <HeroPreviewCenter>
                                <CharacterPortrait
                                  key={`hero-${vsIdx}`}
                                  kind="disciple"
                                  disciple={d}
                                  vsIdx={vsIdx}
                                  ln={d.ln}
                                  fullBody
                                  yawDeg={30}
                                  accentColor={tc}
                                  alt={d.name || `#${id}`}
                                  className="gachaHero3dImg"
                                />
                              </HeroPreviewCenter>
                            </div>
                          </div>

                          <div className="sanctuaryDetailInfo">
                            <div className="gachaStageKicker">
                              <span style={{ color: gradeInk }}>
                                {gradeMeta.icon} {gradeMeta.name}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span style={{ color: tcInk }}>{TN[d.t]}</span>
                              <span aria-hidden="true">·</span>
                              <span>{lnObj ? `${lnObj.i} ${lnObj.n}` : '🥋 ศิษย์ฝึกหัด'}</span>
                              <span aria-hidden="true">·</span>
                              <span>{stLabel}</span>
                            </div>

                            <div className="gachaStageTitleRow">
                              <h3 style={{ color: tcInk }}>
                                Lv.{d.lv} {d.name || `ศิษย์ #${id}`}
                              </h3>
                              {d.lv >= 5 && (
                                <button
                                  type="button"
                                  className="gachaInspectLink"
                                  onClick={() => jumpToClassesForDisciple(vsIdx, d.ln)}
                                >
                                  {d.ln < 0 ? '⚡ เลือกสาย ↗' : '🔄 เปลี่ยนสาย ↗'}
                                </button>
                              )}
                            </div>

                            <div className="rosterHeroBarsMini">
                              <div className="galleryVitalItem">
                                <span>❤️ {fmtCompact(curHp)}/{fmtCompact(maxHp)}</span>
                                <div className="galleryBarTrack isHp">
                                  <i style={{ width: `${hpPct}%` }} />
                                </div>
                              </div>
                              <div className="galleryVitalItem">
                                <span>📘 {xpLabel}</span>
                                <div className="galleryBarTrack isXp">
                                  <i style={{ width: `${xpPct}%` }} />
                                </div>
                              </div>
                            </div>

                            <div className="sanctuaryDetailGearRow" aria-label="อุปกรณ์ที่สวมใส่">
                              <button
                                type="button"
                                className="rosterSlotBtn isWeaponSlot sanctuaryGearTile"
                                aria-label="ดูรายละเอียดอาวุธ"
                                title={d.eq?.weapon?.name || 'อาวุธ'}
                                onClick={() => setInspectSlot('weapon')}
                              >
                                <GearArtwork
                                  item={d.eq?.weapon}
                                  slot="weapon"
                                  ln={d.ln}
                                  className="rosterSlotArt"
                                />
                                <span className="sanctuaryGearLabel">อาวุธ</span>
                              </button>
                              {ARMOR_SLOTS.map((sl) => {
                                const it = d.eq?.[sl];
                                return (
                                  <button
                                    key={sl}
                                    type="button"
                                    className="rosterSlotBtn sanctuaryGearTile"
                                    aria-label={`ดูรายละเอียด${GEAR_SLOT_SHORT[sl]}`}
                                    title={it?.name || GEAR_SLOT_SHORT[sl]}
                                    onClick={() => setInspectSlot(sl)}
                                  >
                                    <GearArtwork
                                      item={it}
                                      slot={sl}
                                      ln={d.ln}
                                      muted={!it}
                                      className="rosterSlotArt"
                                    />
                                    <span className="sanctuaryGearLabel">{GEAR_SLOT_SHORT[sl]}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        <div className="gachaPitySection">
                          <div className="gachaSectionHead">
                            <span>ค่าพลังรวม</span>
                            <small>{equippedWeaponCatMeta.icon} {equippedWeaponCatMeta.label} · {atkSpd.hitsPerSec.toFixed(1)}/วิ</small>
                          </div>
                          <div className="sanctuaryStatStrip">
                            {STAT_META.map((m, idx) => (
                              <div key={m.label} className="sanctuaryStatCell isHi">
                                <span>{m.icon} {m.short}</span>
                                <b>{fmtCompact(stats[idx] || 0)}</b>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="gachaRateSummary">
                          <div className="gachaRateLegend">
                            {isMaxTier ? (
                              <span>✨ บรรลุขั้นสูงสุดแล้ว ({TN[d.t]} Lv.{d.lv})</span>
                            ) : lvReady ? (
                              <span className="isGold">
                                💊 ถึงเพดานขั้น Lv.{needLv} ·{' '}
                                {engine.sect.st.au[1]
                                  ? `ทะลวงขั้นเอง ${Math.round(selfBreakPct)}% หรือใช้ ${engine.sect.pc(d).toLocaleString('en')}🪙`
                                  : `พร้อมทะลวงขั้น (${engine.sect.pc(d).toLocaleString('en')}🪙)`}
                              </span>
                            ) : (
                              <span>
                                {quest.icon} <b>ภารกิจ Lv.{d.lv + 1}:</b> {quest.title} ({quest.cur.toLocaleString('en')}/{quest.target.toLocaleString('en')})
                                {xpPct >= 99.9 && quest.cur < quest.target ? ' · EXP เต็ม รอภารกิจครบ' : ''}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* Secondary View: Detailed Combat Stats, Stat Sources & 5 Skills (No Modal Overlay) */
                      <div className="gachaRatesLayout isScrollableView">
                        <div className="gachaRateSection">
                          <div className="gachaSectionHead">
                            <span style={{ color: tcInk }}>
                              {d.name || `ศิษย์ #${id}`} ·{' '}
                              <span style={{ color: gradeInk }}>
                                {gradeMeta.icon} ระดับ{gradeMeta.name}
                              </span>{' '}
                              · {lnObj ? `${lnObj.i} ${lnObj.n}` : '🥋 ศิษย์ฝึกหัด'}
                            </span>
                            <small>
                              {(() => {
                                const look = ensureDiscipleLook(d, vsIdx);
                                return `สูง ${look.heightCm} ซม. · ${getBuildDescriptor(look.heightCm, look.weightKg)} · ผิว${SKIN_TONE_LABELS[look.skinIdx] ?? SKIN_TONE_LABELS[0]} · ผม${getHairStyleLabel(d.g ?? 0, look.hairStyle)} (${HAIR_COLOR_LABELS[look.hairColorIdx] ?? HAIR_COLOR_LABELS[0]})`;
                              })()}
                            </small>
                          </div>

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
                              📈 พลังสกิล: <b>{skillPower.toLocaleString('en')}</b> · {equippedWeaponCatMeta.icon} {equippedWeaponCatMeta.label} ({equippedWeaponCatMeta.perkBadge})
                            </span>
                            <small>{skScaling.badge} ({skScaling.formulaText})</small>
                          </div>
                        </div>

                        <div className="gachaRateSection">
                          <div className="gachaSectionHead">
                            <span>แหล่งที่มาค่าพลังทั้ง 5</span>
                            <small>เดิน ×{moveSpd.totalMul.toFixed(2)}</small>
                          </div>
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

                        <div className="gachaRateSection">
                          <div className="gachaSectionHead">
                            <span>✨ ทักษะ &amp; ลำดับออกท่า ({unlockedSkillCount}/{totalSkillCount})</span>
                            <small>{d.ln < 0 ? 'เลือกสายอาชีพได้ที่ Lv.5' : lnObj?.n}</small>
                          </div>
                          <div className="rosterSkillsGrid">
                            <div className="rosterSkillsPopCard isBasicSpan">
                              <div className="rosterSkillsCardTop">
                                <span className="rosterSkillsCardName">
                                  ⚔️ {weaponProfile.label} · {weaponProfile.specialAttack.icon}{' '}
                                  {weaponProfile.specialAttack.name}
                                </span>
                                <span className="rosterSkillsBadge">
                                  ปกติ · ชาร์จ {atkSpd.chargeStacks} สแตก
                                </span>
                              </div>
                              <p>
                                {weaponProfile.normalDesc} · <b>จังหวะต่อสู้:</b> 🛡️ ตั้งรับเมื่อศัตรูง้างมือ/HP ลด → ⚡ ปล่อยชาร์จเมื่อครบสแตก → 💚 ฮีล/บัฟทีมเมื่อจำเป็น → 🔥 อันติใส่บอสหรือฝูงมอน → สกิล 1→2→3
                              </p>
                            </div>
                            {(() => {
                              const renderSkillCard = (sk: (typeof skills)[number], idx: number) => {
                                const unlocked =
                                  idx === 0 ? d.lv >= sk.unlockLv : d.ln >= 0 && d.lv >= sk.unlockLv;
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
                                const estSkillDmg =
                                  sk.slot !== 'passive' ? Math.round(skillPower * sk.mul) : 0;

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
                                          {' '}
                                          · ~{estSkillDmg.toLocaleString('en')}
                                        </span>
                                      ) : null}
                                    </p>
                                  </div>
                                );
                              };

                              return (
                                <>
                                  {skills[0] && renderSkillCard(skills[0], 0)}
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
                                      ตั้งท่า {guardDur.toFixed(1)} วิ กันดาเมจ{' '}
                                      {Math.round(defProf.guardChance * 100)}% (1 ครั้ง) · หลบพริ้ว{' '}
                                      {Math.round(defProf.dodgeChance * 100)}%
                                    </p>
                                  </div>
                                  {skills.slice(1).map((sk, idx) => renderSkillCard(sk, idx + 1))}
                                </>
                              );
                            })()}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Gear / Weapon Detail Inspection Modal */}
                    {inspectSlot && (
                      <div className="rosterSubOv" onClick={() => setInspectSlot(null)}>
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
                                <h4 style={{ color: inspectedItem ? toLightInk(inspectRarColor, '#374151') : '#64748b' }}>
                                  {inspectedItem ? inspectedItem.name : `${GEAR_SLOT_SHORT[inspectSlot]} (ว่าง)`}
                                </h4>
                                <div className="rosterGearPopTags">
                                  <span>{GEAR_SLOT_SHORT[inspectSlot]}</span>
                                  {inspectedItem && (
                                    <>
                                      <span>·</span>
                                      <span style={{ color: toLightInk(inspectRarColor, '#374151') }}>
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
                                    <span style={{ color: toLightInk(inspectElDef.primary, '#0369a1') }}>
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
                                          <b>{inspCatMeta.icon} จุดเด่นประเภท{inspCatMeta.label}</b>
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
                                        <span style={{ fontSize: '10.6px', color: '#64748b' }}>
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
                  </div>

                  {/* Unified Pinned 2-Column Action Dock matching Classes / Skins / Enhance */}
                  <div className="cardFoot gachaPinnedFoot">
                    {rosterView === 'overview' ? (
                      <button
                        type="button"
                        className="gachaPullBtn isSingle"
                        onClick={() => {
                          engine.viewDiscipleInScene(vsIdx);
                          onClose();
                        }}
                      >
                        <span className="gachaPullTitle">👁️ ติดตามในฉาก</span>
                        <span className="gachaPullCost">โฟกัสกล้องที่ {d.name || `ศิษย์ #${id}`}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="gachaPullBtn isSingle"
                        onClick={() => setRosterView('overview')}
                      >
                        <span className="gachaPullTitle">← กลับภาพรวม</span>
                        <span className="gachaPullCost">ตัวละคร &amp; อุปกรณ์สวมใส่</span>
                      </button>
                    )}

                    {lvReady ? (
                      <button
                        type="button"
                        className={`gachaPullBtn isMulti${!canPill ? ' isLow' : ''}`}
                        disabled={!canPill}
                        onClick={() => {
                          engine.pillDisciple(vsIdx);
                          setTick((t) => t + 1);
                          onRefresh?.();
                        }}
                      >
                        <span className="gachaPullTitle">💊 ทะลวงขั้นเป็น {TN[Math.min(4, d.t + 1)]}</span>
                        <span className="gachaPullCost">
                          ใช้ {engine.sect.pc(d).toLocaleString('en')} 🪙
                        </span>
                      </button>
                    ) : d.lv >= 5 ? (
                      <button
                        type="button"
                        className="gachaPullBtn isMulti"
                        onClick={() => jumpToClassesForDisciple(vsIdx, d.ln)}
                      >
                        <span className="gachaPullTitle">
                          {d.ln < 0 ? '⚡ เลือกสายอาชีพ' : '🔄 เปลี่ยนสายอาชีพ'}
                        </span>
                        <span className="gachaPullCost">
                          {d.ln < 0
                            ? 'ปลดล็อคสายพลัง & 5 ทักษะ (ฟรี!)'
                            : `ปัจจุบัน: ${lnObj?.n ?? ''} · มี ${lineageScrolls}📜`}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="gachaPullBtn isMulti"
                        onClick={() => jumpToClassesForDisciple(vsIdx, d.ln)}
                      >
                        <span className="gachaPullTitle">📚 ดู 12 สายอาชีพ</span>
                        <span className="gachaPullCost">
                          เลือกสายได้เมื่อ Lv.5 (อีก {Math.max(1, 5 - d.lv)} Lv)
                        </span>
                      </button>
                    )}
                  </div>
                </>
              );
            })()
          )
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
            const assignRowStats = assignRow ? engine.sect.getEffectiveStats(assignRow.d, skins) : null;

            const lnInk = toLightInk(lnHex, '#374151');

            if (!codexDetailOpen) {
              return (
                <div className="cardBody gachaSanctuaryBody">
                  <div className="sanctuaryListPane">
                    <div className="gachaSectionHead">
                      <span>สายอาชีพทั้งหมด ({LN.length})</span>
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
                                ศิษย์: {r.d.name || `#${r.id}`} (Lv.{r.d.lv}·{curLnName})
                              </option>
                            );
                          })}
                        </select>
                      ) : (
                        <small>แตะแถวเพื่อดูรายละเอียด · ฝึกถึง Lv.5 เพื่อใช้สาย</small>
                      )}
                    </div>

                    <div className="sanctuaryTableWrap">
                      <table className="sanctuaryTable" aria-label="ตารางสายอาชีพทั้งหมด">
                        <colgroup>
                          <col style={{ width: '32%' }} />
                          <col style={{ width: '30%' }} />
                          <col style={{ width: '22%' }} />
                          <col style={{ width: '16%' }} />
                        </colgroup>
                        <thead>
                          <tr>
                            <th>สายอาชีพ</th>
                            <th>บทบาท</th>
                            <th className="isCenter">อาวุธ</th>
                            <th className="isNum">ศิษย์</th>
                          </tr>
                        </thead>
                        <tbody>
                          {LN.map((item, idx) => {
                            const itemHex = `#${(item.c ?? 0xffd26a).toString(16).padStart(6, '0')}`;
                            const itemInk = toLightInk(itemHex, '#374151');
                            const countInSect = countByLn[idx] ?? 0;
                            const isActive = idx === safeLn;
                            const allowedMeta = getAllowedWeaponCategories(idx).map(
                              (c) => WEAPON_CATEGORY_META[c]
                            );
                            const wpnIcons = allowedMeta.map((m) => m.icon).join(' ');
                            const wpnTitle = allowedMeta.map((m) => m.shortLabel).join(' / ');
                            const openClassDetail = () => {
                              setCodexLn(idx);
                              setCodexView('overview');
                              setCodexDetailOpen(true);
                            };
                            return (
                              <tr
                                key={item.n}
                                tabIndex={0}
                                aria-selected={isActive}
                                className={isActive ? 'isActive' : ''}
                                style={{ '--rc': itemInk } as CSSProperties}
                                onClick={openClassDetail}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    openClassDetail();
                                  }
                                }}
                              >
                                <td>
                                  <div className="sanctuaryCellName" style={{ color: itemInk }} title={item.n}>
                                    <span className="sanctuaryCellIcon" aria-hidden="true">
                                      {item.i}
                                    </span>
                                    <span className="sanctuaryCellNameText">
                                      {item.n.replace('สาย', '')}
                                    </span>
                                  </div>
                                </td>
                                <td className="sanctuaryCellMuted" title={item.role}>
                                  {item.role}
                                </td>
                                <td className="isCenter" title={wpnTitle}>
                                  {wpnIcons}
                                </td>
                                <td className={`isNum${countInSect > 0 ? ' sanctuaryCellOk' : ' sanctuaryCellMuted'}`}>
                                  <span>{countInSect > 0 ? `×${countInSect}` : '—'}</span>
                                  <span className="sanctuaryRowChevron" aria-hidden="true">›</span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <>
                <div className="cardBody gachaSanctuaryBody">
                  <div className="gachaTopToolbar hasBackBtn">
                    <div className="gachaToolbarLeft">
                      <button
                        type="button"
                        className="sanctuaryBackBtn"
                        onClick={() => setCodexDetailOpen(false)}
                      >
                        ← สายอาชีพ
                      </button>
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

                    <div className="sanctuaryLineageStepper codexQuickStepper">
                      <button
                        type="button"
                        className="sanctuaryStepBtn"
                        aria-label="ดูสายอาชีพก่อนหน้า"
                        onClick={() => setCodexLn((safeLn + LN.length - 1) % LN.length)}
                      >
                        ‹
                      </button>
                      <select
                        className="gachaFocusSelect"
                        aria-label="เลือกดูสายอาชีพ"
                        value={String(safeLn)}
                        onChange={(e) => setCodexLn(Number(e.target.value))}
                      >
                        {LN.map((item, idx) => {
                          const cnt = countByLn[idx] ?? 0;
                          return (
                            <option key={item.n} value={String(idx)}>
                              {item.i} {item.n}
                              {cnt > 0 ? ` (×${cnt})` : ''}
                            </option>
                          );
                        })}
                      </select>
                      <button
                        type="button"
                        className="sanctuaryStepBtn"
                        aria-label="ดูสายอาชีพถัดไป"
                        onClick={() => setCodexLn((safeLn + 1) % LN.length)}
                      >
                        ›
                      </button>
                    </div>

                    <div className="gachaLedgerRow" aria-label="ข้อมูลสายอาชีพ">
                      <span style={{ color: lnInk }}>
                        {lnDef.i} {curLnCount} คน
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{scaling.badge}</span>
                      <span aria-hidden="true">·</span>
                      <span>📜 {lineageScrolls} ยันต์</span>
                      <span aria-hidden="true">·</span>
                      <span>Lv.5+ {lv5Rows.length} คน</span>
                    </div>
                  </div>

                  {codexView === 'overview' ? (
                    <div className="sanctuaryDetailScroll">
                      <div
                        className="sanctuaryDetailHero"
                        style={
                          {
                            '--gacha-ln-col': lnHex,
                            '--gacha-rc': lnInk,
                            '--omen-col': lnHex,
                          } as CSSProperties
                        }
                      >
                        <div className="sanctuaryDetailMedia">
                          <GachaAstrolabeBackdropSvg accentColor={lnHex} />
                          <div className="gachaHeroStageWrap">
                            <HeroPreviewCenter
                              gender={codexGender}
                              onToggleGender={() => setCodexGender((g) => (g === 0 ? 1 : 0))}
                            >
                              <SkinArtwork
                                kind="char"
                                skinId={activeCharSkinId}
                                ln={safeLn}
                                partnerSkinId={activeWpnSkinId}
                                gender={codexGender}
                                fullBody
                                yawDeg={30}
                                className="gachaHero3dImg"
                              />
                            </HeroPreviewCenter>
                          </div>
                        </div>

                        <div className="sanctuaryDetailInfo">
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
                            <h3 style={{ color: lnInk }}>
                              {lnDef.i} {lnDef.n}
                            </h3>
                            <button
                              type="button"
                              className="gachaInspectLink"
                              onClick={() => {
                                setSkinFocusLn(safeLn);
                                setSkinSubMode('skins');
                                setTab('skins');
                              }}
                            >
                              🎨 ดูสกิน ↗
                            </button>
                          </div>

                          <div className="sanctuaryDetailDesc" title={LND[safeLn]}>
                            {LND[safeLn]}
                          </div>

                          {lv5Rows.length > 0 && (
                            <div className="sanctuaryDetailTargetRow">
                              <span>ศิษย์เป้าหมาย</span>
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
                                      {r.d.name || `#${r.id}`} (Lv.{r.d.lv} · {curLnName})
                                    </option>
                                  );
                                })}
                              </select>
                            </div>
                          )}
                        </div>
                      </div>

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
                              <b style={g.isTop ? { color: lnInk } : undefined}>
                                +{g.val}
                              </b>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="gachaRateSummary">
                        <div className="gachaRateLegend">
                          {assignPreview ? (
                            <span>
                              ➡️ {assignDisplayName}: <b>CP {assignPreview.cp.toLocaleString('en')}</b> · สกิล <b>{assignPreview.skillPower.toLocaleString('en')}</b>
                              {assignPreview.stashesWeapon ? ' · ♻️ เปลี่ยนอาวุธตรงสาย' : ''}
                            </span>
                          ) : (
                            <>
                              <span>📈 <b>{scaling.formulaText}</b></span>
                              <span className="gachaSep" aria-hidden="true">·</span>
                              <span>
                                {allowedCats
                                  .map((c) => `${WEAPON_CATEGORY_META[c].icon} ${WEAPON_CATEGORY_META[c].label}`)
                                  .join(' / ')}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Secondary View: Skills & Weapons Layout */
                    <div className="gachaRatesLayout isScrollableView">
                      <div className="gachaRateSection">
                        <div className="gachaSectionHead">
                          <span style={{ color: lnInk }}>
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
                                  <b>{meta.icon} {meta.label}</b>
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
                                : sk.slot !== 'passive' && assignRow && isSameAsCurrent && assignRowStats
                                ? Math.round(
                                    engine.sect.getSkillPowerStat(assignRow.d, assignRowStats) *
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
                                    <b>{meta.icon} {meta.label}</b>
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

                {/* Permanently Pinned Action Dock */}
                <div className="cardFoot gachaPinnedFoot">
                  <button
                    type="button"
                    className="gachaPullBtn isSingle"
                    onClick={() => setCodexView((v) => (v === 'overview' ? 'skills' : 'overview'))}
                  >
                    <span className="gachaPullTitle">
                      {codexView === 'overview' ? '⚔️ ดูทักษะ & อาวุธ' : '← กลับภาพรวม'}
                    </span>
                    <span className="gachaPullCost">
                      {codexView === 'overview' ? '5 ทักษะ · สูตรพลังสกิล' : 'รายละเอียด & อัตราเติบโต'}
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
            onOpenSkinGacha={() => {
              setSkinSubMode('gacha');
              setTab('skins');
            }}
            onRefresh={() => {
              setTick((t) => t + 1);
              onRefresh?.();
            }}
          />
        ) : (
          <SkinWorkspace
            engine={engine}
            mode={skinSubMode}
            initialFocusLn={skinFocusLn}
            onSwitchMode={(nextMode, nextLn) => {
              if (nextLn !== undefined) setSkinFocusLn(nextLn);
              setSkinSubMode(nextMode);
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
  4: { n: '📦 หอคลังแปรรูป', d: 'เพิ่มความจุทรัพยากร +25 & เปิดช่องแปรรูปสินค้าอัตโนมัติ (สูงสุด 4 ช่อง)' },
  35: { n: '🌱 โรงปลูกผักสมุนไพร', d: 'ปลูกผักเสบียงให้คลังแปรรูป & ผลิตเหรียญอัตโนมัติ' },
  36: { n: '🏪 ตลาดร้านค้า 5 หมวด', d: 'วางขายสินค้าแปรรูป 5 หมวดให้พ่อค้าพเนจรซื้อ (+8% ราคาขาย/ขั้น)' },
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
                    ? `สำนัก Lv.${sectLv}/${reqSectLv} · +พื้นที่ & +35 จุคลัง · ${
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
                            title={`ต้องให้เลเวลสำนักถึง Lv.${lockInfo.reqSectLv} ก่อน จึงจะอัป ${meta.n} Lv.${lv + 1} ได้`}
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
                  <span className="profileSubChip" style={{ color: '#92400e' }}>
                    🏯 {eraText}
                  </span>
                  <span className="profileSubDot">·</span>
                  <span className="profileSubChip" style={{ color: '#15803d' }}>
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
