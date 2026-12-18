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
  ensureDiscipleQuest,
  getAllowedWeaponCategories,
  getDiscipleExpNeed,
  getDiscipleQuestBonus,
  getLineageSkillScaling,
  getLineageSkills,
} from '../game/constants';
import {
  ARMOR_SLOTS,
  GEAR_RARITY_COLOR,
  GEAR_RARITY_NAME,
  GEAR_SLOT_SHORT,
  ensureDiscipleGear,
  gearScore,
  getDiscipleAttackRange,
  getDiscipleAttackSpeed,
  getDiscipleWeaponCategory,
  getGearWeaponCategory,
  getWeaponCombatProfile,
} from '../game/gear';
import {
  HAIR_COLOR_LABELS,
  SKIN_TONE_LABELS,
  ensureDiscipleLook,
  getBuildDescriptor,
  getBustDescriptor,
  getHairStyleLabel,
} from '../game/appearance';
import type { SkySectEngine } from '../game/engine';
import { resolveDiscipleGender } from '../game/portraitStudio';
import { getIslandExpandReqSectLv } from '../game/sectLevel';
import { getActiveCharSkin, getActiveWeaponSkin, getWeaponSkinDef } from '../game/skins';
import type { EnhanceTarget, GearSlot, LineageSkillDef } from '../types/game';
import { toLightInk } from '../utils/hudHelpers';
import { renderSkillNumbers } from '../utils/skillFormat';
import { BlacksmithWorkspace } from './BlacksmithModal';
import { GachaWorkspace, SkinGalleryPanel } from './GearModal';
import { CharacterPortrait, GearArtwork, HeroPreviewCenter, SkinArtwork } from './SectArtwork';

export type RosterCategory = 'all' | 'disciples';
export type RosterModalTab = 'roster' | 'classes' | 'skins' | 'gacha' | 'enhance';
type ActiveTopTab = 'roster' | 'gacha' | 'enhance';
type RosterSection = 'list' | 'classes';
type CodexRoleFilter = 'all' | 'melee' | 'vanguard' | 'support';
type RosterColSet = 'overview' | 'stats' | 'gear' | 'combat' | 'quest';

const CODEX_ROLE_FILTERS: { id: CodexRoleFilter; label: string }[] = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'melee', label: '⚔️ บุก/ประชิด' },
  { id: 'vanguard', label: '🛡️ แทงก์/ยักษ์' },
  { id: 'support', label: '🪄 เวท/ยิง/ช่วย' },
];

const CODEX_GROWTH_MAX = [75, 12, 8, 8, 9] as const;

function getCodexRoleCategory(ln: number): Exclude<CodexRoleFilter, 'all'> {
  if (ln === 1 || ln === 12) return 'vanguard';
  if (ln === 0 || ln === 6 || ln === 7 || ln === 10 || ln === 11) return 'melee';
  return 'support';
}
type RosterSortCol =
  | 'name'
  | 'ln'
  | 'lv'
  | 'cp'
  | 'hp'
  | 'atk'
  | 'def'
  | 'agi'
  | 'qi'
  | 'gear'
  | 'tier'
  | 'dmg'
  | 'taken'
  | 'heal';

const ROSTER_PAGE_SIZE = 12;

const ROSTER_COL_SETS: { id: RosterColSet; label: string }[] = [
  { id: 'overview', label: 'ภาพรวม' },
  { id: 'stats', label: 'ค่าพลัง' },
  { id: 'gear', label: 'อุปกรณ์' },
  { id: 'combat', label: 'สู้รบ' },
  { id: 'quest', label: 'ภารกิจ' },
];

function fmtCompact(n: number): string {
  const v = Math.round(n);
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 100000) return `${Math.round(v / 1000)}k`;
  if (v >= 10000) return `${(v / 1000).toFixed(1)}k`;
  return String(v);
}

function SkillLegendBar() {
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

function renderLineageSkillCard(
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
              <span className="smSkillChip isDmg">💥 ดาเมจ ~{fmtCompact(estDmg)}</span>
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

function resolveTab(t: RosterModalTab, sub?: null | 'stats' | 'skills' | 'lineage'): ActiveTopTab {
  if (sub === 'lineage' || t === 'classes' || t === 'skins') return 'roster';
  return t;
}

function resolveRosterSection(
  t: RosterModalTab,
  sub?: null | 'stats' | 'skills' | 'lineage'
): RosterSection {
  if (sub === 'lineage' || t === 'classes') return 'classes';
  return 'list';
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
  { icon: '❤️', label: 'ชีวิต' },
  { icon: '⚔️', label: 'โจมตี' },
  { icon: '🛡️', label: 'ป้องกัน' },
  { icon: '⚡', label: 'ว่องไว' },
  { icon: '💫', label: 'ปราณ' },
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
  const [tab, setTab] = useState<ActiveTopTab>(() => resolveTab(initialTab, initialSubPopup));
  const [rosterSection, setRosterSection] = useState<RosterSection>(() =>
    resolveRosterSection(initialTab, initialSubPopup)
  );
  const [skinFocusLn, setSkinFocusLn] = useState<number | null>(initialFocusLn);
  const [skinResetTick, setSkinResetTick] = useState(0);
  const [codexLn, setCodexLn] = useState<number>(
    initialFocusLn != null && initialFocusLn >= 0 && initialFocusLn < TOTAL_LINEAGE_COUNT
      ? initialFocusLn
      : 0
  );
  const [codexAssignVsIdx, setCodexAssignVsIdx] = useState<number | null>(initialVsIdx);
  const [codexView, setCodexView] = useState<'overview' | 'skills' | 'skins'>(() =>
    initialTab === 'skins' ? 'skins' : 'overview'
  );
  const [codexRoleFilter, setCodexRoleFilter] = useState<CodexRoleFilter>('all');
  const [codexGender, setCodexGender] = useState<0 | 1>(0);
  const [charDetailTab, setCharDetailTab] = useState<'overview' | 'skins'>(() =>
    initialTab === 'skins' ? 'skins' : 'overview'
  );
  const [heroYaw, setHeroYaw] = useState<number>(30);
  const [previewSkinId, setPreviewSkinId] = useState<string | null>(null);
  const [rosterDetailOpen, setRosterDetailOpen] = useState<boolean>(
    () =>
      ((initialVsIdx != null || initialTab === 'skins') &&
        initialTab !== 'classes' &&
        initialSubPopup !== 'lineage') ||
      initialSubPopup === 'stats' ||
      initialSubPopup === 'skills'
  );
  const [codexDetailOpen, setCodexDetailOpen] = useState<boolean>(
    () => initialFocusLn != null && initialFocusLn >= 0 && initialFocusLn < TOTAL_LINEAGE_COUNT
  );
  const [selectedVsIdx, setSelectedVsIdx] = useState<number | null>(initialVsIdx);
  const [inspectSlot, setInspectSlot] = useState<GearSlot | null>(null);
  const [rosterCols, setRosterCols] = useState<RosterColSet>('overview');
  const [rosterPage, setRosterPage] = useState(0);
  const [rosterSort, setRosterSort] = useState<{
    col: RosterSortCol;
    dir: 'asc' | 'desc';
  }>({ col: 'cp', dir: 'desc' });
  const [dismissMode, setDismissMode] = useState(false);
  const [confirmDismissVsIdx, setConfirmDismissVsIdx] = useState<number | null>(null);
  const [confirmCraftScrollOpen, setConfirmCraftScrollOpen] = useState(false);
  const [, setTick] = useState(0);

  const toggleRosterSort = (col: RosterSortCol) => {
    setRosterPage(0);
    setRosterSort((prev) =>
      prev.col === col
        ? { col, dir: prev.dir === 'desc' ? 'asc' : 'desc' }
        : { col, dir: col === 'name' || col === 'ln' ? 'asc' : 'desc' }
    );
  };

  useEffect(() => {
    setTab(resolveTab(initialTab, initialSubPopup));
    setRosterSection(resolveRosterSection(initialTab, initialSubPopup));
    setDismissMode(false);
    if (initialSubPopup === 'stats' || initialSubPopup === 'skills') {
      setCharDetailTab('overview');
      setRosterDetailOpen(true);
    } else if (initialTab === 'skins') {
      setCharDetailTab('skins');
      setRosterDetailOpen(true);
    } else if (initialTab === 'classes' || initialSubPopup === 'lineage') {
      setRosterDetailOpen(false);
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
      setPreviewSkinId(null);
      if (initialTab !== 'classes' && initialSubPopup !== 'lineage') {
        setRosterDetailOpen(true);
      }
    }
  }, [initialVsIdx, initialTab, initialSubPopup]);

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
      const effStats = engine.sect.getEffectiveStats(d, skins);
      const wpn = d.eq?.weapon ?? null;
      const armorCount = ARMOR_SLOTS.filter((s) => Boolean(d.eq?.[s])).length;
      const gearTotal =
        (wpn ? gearScore(wpn) : 0) +
        ARMOR_SLOTS.reduce((acc, s) => acc + (d.eq?.[s] ? gearScore(d.eq[s]!) : 0), 0);
      const dmg = Math.round(d.cStats?.dmg ?? 0);
      const taken = Math.round(d.cStats?.taken ?? 0);
      const heal = Math.round(d.cStats?.heal ?? 0);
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
        effStats,
        wpn,
        armorCount,
        gearTotal,
        dmg,
        taken,
        heal,
        needLv,
        isMaxTier,
        lvReady,
        canPill,
      };
    })
    .sort((a, b) => {
      const mul = rosterSort.dir === 'asc' ? 1 : -1;
      let diff = 0;
      switch (rosterSort.col) {
        case 'name':
          diff = (a.d.name || `ศิษย์ #${a.id}`).localeCompare(b.d.name || `ศิษย์ #${b.id}`, 'th');
          break;
        case 'ln':
          diff = (a.d.ln < 0 ? 99 : a.d.ln) - (b.d.ln < 0 ? 99 : b.d.ln);
          break;
        case 'lv':
          diff = a.d.lv - b.d.lv;
          break;
        case 'hp':
          diff = a.effStats[0] - b.effStats[0];
          break;
        case 'atk':
          diff = a.effStats[1] - b.effStats[1];
          break;
        case 'def':
          diff = a.effStats[2] - b.effStats[2];
          break;
        case 'agi':
          diff = a.effStats[3] - b.effStats[3];
          break;
        case 'qi':
          diff = a.effStats[4] - b.effStats[4];
          break;
        case 'gear':
          diff = a.gearTotal - b.gearTotal;
          break;
        case 'tier':
          diff = (a.d.t || 0) - (b.d.t || 0);
          break;
        case 'dmg':
          diff = a.dmg - b.dmg;
          break;
        case 'taken':
          diff = a.taken - b.taken;
          break;
        case 'heal':
          diff = a.heal - b.heal;
          break;
        default:
          diff = a.cp - b.cp;
      }
      if (diff !== 0) return diff * mul;
      return b.cp - a.cp || b.d.lv - a.d.lv || a.id - b.id;
    });

  const totalRosterPages = Math.max(1, Math.ceil(sortedRows.length / ROSTER_PAGE_SIZE));
  const safeRosterPage = Math.min(rosterPage, totalRosterPages - 1);
  const pagedRosterRows = sortedRows.slice(
    safeRosterPage * ROSTER_PAGE_SIZE,
    (safeRosterPage + 1) * ROSTER_PAGE_SIZE
  );

  const activeRow =
    sortedRows.find((r) => r.vsIdx === selectedVsIdx) ?? sortedRows[0] ?? null;

  const elCap = engine.world.eliteCap;
  const pendingCount = engine.sect.getPendingRecruitCount();
  const readyBreakCount = sortedRows.filter((r) => r.canPill).length;
  const tickets = engine.sect.getSkinTickets();
  const shards = Math.max(0, Math.floor(skins.shards || 0));
  const lineageScrolls = engine.sect.getLineageScrolls();

  const openClassesSection = (opts?: { vsIdx?: number; ln?: number; openDetail?: boolean }) => {
    setInspectSlot(null);
    setRosterDetailOpen(false);
    setDismissMode(false);
    if (opts?.vsIdx != null) {
      setCodexAssignVsIdx(opts.vsIdx);
    } else if (activeRow) {
      setCodexAssignVsIdx(activeRow.vsIdx);
    }
    if (opts?.ln != null && opts.ln >= 0 && opts.ln < TOTAL_LINEAGE_COUNT) {
      setCodexLn(opts.ln);
    } else if (opts?.ln == null && activeRow && activeRow.d.ln >= 0) {
      setCodexLn(activeRow.d.ln);
    }
    setCodexDetailOpen(Boolean(opts?.openDetail));
    setCodexView('overview');
    setPreviewSkinId(null);
    setRosterSection('classes');
    setTab('roster');
  };

  const jumpToClassesForDisciple = (rowVsIdx: number, rowLn: number) => {
    openClassesSection({
      vsIdx: rowVsIdx,
      ln: rowLn >= 0 ? rowLn : undefined,
      openDetail: rowLn >= 0 && rowLn < TOTAL_LINEAGE_COUNT,
    });
  };

  const headTitle =
    tab === 'roster'
      ? rosterSection === 'classes'
        ? 'ศิษย์ · สายอาชีพ'
        : 'ศิษย์สำนัก'
      : tab === 'gacha'
      ? 'อัญเชิญศาสตรา'
      : 'หลอมตีบวกศาสตรา';

  const headMeta =
    tab === 'roster'
      ? rosterSection === 'classes'
        ? `${TOTAL_LINEAGE_COUNT} สาย · 📜 ${lineageScrolls}`
        : `${el.length}${pendingCount > 0 ? `+${pendingCount}` : ''}/${elCap} คน${
            readyBreakCount > 0 ? ` · ทะลวง ${readyBreakCount}` : ''
          }`
      : tab === 'gacha'
      ? `🎫 ${tickets.toLocaleString('en')} · 🧩 ${shards.toLocaleString('en')}`
      : `🪙 ${Math.floor(engine.gems).toLocaleString('en')} · 🌟 ${(enh.starStones || 0).toLocaleString('en')} · 🧿 ${enh.luckTokens.toLocaleString('en')}`;

  const renderRosterSectionSwitch = () => (
    <div className="smBar">
      <div className="smSeg" role="tablist" aria-label="หมวดในศิษย์">
        <button
          type="button"
          role="tab"
          aria-selected={rosterSection === 'list'}
          className={rosterSection === 'list' ? 'on' : ''}
          onClick={() => {
            setInspectSlot(null);
            setRosterDetailOpen(false);
            setRosterSection('list');
          }}
        >
          รายชื่อ ({el.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={rosterSection === 'classes'}
          className={rosterSection === 'classes' ? 'on' : ''}
          onClick={() => openClassesSection()}
        >
          <span>ดูสาย ({TOTAL_LINEAGE_COUNT})</span>
          <span className="smSegNewTag">สายใหม่</span>
        </button>
      </div>
      <div className="smBarGroup">
        <span className="smMuted">📜 คัมภีร์ {lineageScrolls}</span>
        {rosterSection === 'list' && el.length > 0 && (
          <button
            type="button"
            className={`smBtn isXs${dismissMode ? ' isOk' : ' isDanger'}`}
            onClick={() => setDismissMode((v) => !v)}
          >
            {dismissMode ? '✓ เสร็จสิ้น' : '🚪 ปลดศิษย์'}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="ov" onClick={onClose}>
      <div
        className={`smCard isWide isRosterCard${tab === 'gacha' || tab === 'enhance' ? ' isGachaDark' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="smHead">
          <div className="smHeadRow">
            <div className="smHeadLeft">
              <h2 className="smTitle">{headTitle}</h2>
              <span className="smMeta">{headMeta}</span>
            </div>
            <button type="button" className="smClose" aria-label="ปิดหน้าต่าง" onClick={onClose}>
              ✕
            </button>
          </div>

          <div className="smTabs" role="tablist" aria-label="หมวดศิษย์ สุ่ม ตีบวก">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'roster'}
              className={`smTab${tab === 'roster' ? ' on' : ''}`}
              onClick={() => {
                setRosterDetailOpen(false);
                setInspectSlot(null);
                setPreviewSkinId(null);
                setRosterSection('list');
                setTab('roster');
              }}
            >
              <span>ศิษย์</span>
              {readyBreakCount > 0 && <span className="smTabCount">{readyBreakCount}</span>}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'gacha'}
              className={`smTab${tab === 'gacha' ? ' on' : ''}`}
              onClick={() => {
                setSkinResetTick((n) => n + 1);
                setTab('gacha');
              }}
            >
              <span>สุ่ม</span>
              {tickets > 0 && <span className="smTabCount isSoft">{tickets}</span>}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'enhance'}
              className={`smTab${tab === 'enhance' ? ' on' : ''}`}
              onClick={() => setTab('enhance')}
            >
              <span>ตีบวก</span>
              {enh.luckTokens > 0 && <span className="smTabCount isSoft">{enh.luckTokens}</span>}
            </button>
          </div>
        </div>

        {tab === 'roster' && rosterSection === 'list' ? (
          !activeRow ? (
            <>
              <div className="smBody">
                {renderRosterSectionSwitch()}
                <div className="smEmpty">
                  ยังไม่มีศิษย์ในสำนัก — กดปุ่ม &ldquo;รับศิษย์&rdquo; ที่หน้าจอหลักเพื่อเชิญศิษย์
                </div>
              </div>
              <div className="smFoot">
                <button
                  type="button"
                  className="smBtn isPri"
                  onClick={() => openClassesSection()}
                >
                  ดูสายอาชีพทั้งหมด
                </button>
                <button type="button" className="smBtn isFit" onClick={onClose}>
                  ปิด
                </button>
              </div>
            </>
          ) : !rosterDetailOpen ? (
            <>
              <div className="smBody">
                {renderRosterSectionSwitch()}
                {dismissMode && (
                  <div className="smNote smLack">
                    🚪 โหมดปลดศิษย์: กดปุ่ม &ldquo;ปลด&rdquo; หรือแตะที่รายชื่อเพื่อยืนยันการปลดศิษย์ออกจากสำนัก
                  </div>
                )}
                <div className="smSeg isFull" role="tablist" aria-label="ชุดข้อมูลรายชื่อศิษย์">
                  {ROSTER_COL_SETS.map((cs) => (
                    <button
                      key={cs.id}
                      type="button"
                      role="tab"
                      aria-selected={rosterCols === cs.id}
                      className={rosterCols === cs.id ? 'on' : ''}
                      onClick={() => setRosterCols(cs.id)}
                    >
                      {cs.label}
                    </button>
                  ))}
                </div>
                <div className="smTableWrap">
                  <table className="smTable isTight" aria-label="รายชื่อศิษย์สำนัก">
                    {rosterCols === 'overview' && (
                      <colgroup>
                        <col style={{ width: '34%' }} />
                        <col style={{ width: '21%' }} />
                        <col style={{ width: '11%' }} />
                        <col style={{ width: '16%' }} />
                        <col style={{ width: '18%' }} />
                      </colgroup>
                    )}
                    {rosterCols === 'stats' && (
                      <colgroup>
                        <col style={{ width: '30%' }} />
                        <col style={{ width: '14%' }} />
                        <col style={{ width: '14%' }} />
                        <col style={{ width: '14%' }} />
                        <col style={{ width: '14%' }} />
                        <col style={{ width: '14%' }} />
                      </colgroup>
                    )}
                    {rosterCols === 'gear' && (
                      <colgroup>
                        <col style={{ width: '30%' }} />
                        <col style={{ width: '26%' }} />
                        <col style={{ width: '12%' }} />
                        <col style={{ width: '14%' }} />
                        <col style={{ width: '18%' }} />
                      </colgroup>
                    )}
                    {rosterCols === 'combat' && (
                      <colgroup>
                        <col style={{ width: '30%' }} />
                        <col style={{ width: '19%' }} />
                        <col style={{ width: '17%' }} />
                        <col style={{ width: '17%' }} />
                        <col style={{ width: '17%' }} />
                      </colgroup>
                    )}
                    {rosterCols === 'quest' && (
                      <colgroup>
                        <col style={{ width: '28%' }} />
                        <col style={{ width: '10%' }} />
                        <col style={{ width: '44%' }} />
                        <col style={{ width: '18%' }} />
                      </colgroup>
                    )}
                    <thead>
                      <tr>
                        <th>
                          <button
                            type="button"
                            className={`smSort${rosterSort.col === 'name' ? ' on' : ''}`}
                            onClick={() => toggleRosterSort('name')}
                          >
                            ชื่อ{rosterSort.col === 'name' ? (rosterSort.dir === 'asc' ? ' ▴' : ' ▾') : ''}
                          </button>
                        </th>
                        {rosterCols === 'overview' && (
                          <>
                            <th>
                              <button
                                type="button"
                                className={`smSort${rosterSort.col === 'ln' ? ' on' : ''}`}
                                onClick={() => toggleRosterSort('ln')}
                              >
                                สาย{rosterSort.col === 'ln' ? (rosterSort.dir === 'asc' ? ' ▴' : ' ▾') : ''}
                              </button>
                            </th>
                            <th className="isC">
                              <button
                                type="button"
                                className={`smSort${rosterSort.col === 'lv' ? ' on' : ''}`}
                                onClick={() => toggleRosterSort('lv')}
                              >
                                Lv{rosterSort.col === 'lv' ? (rosterSort.dir === 'asc' ? ' ▴' : ' ▾') : ''}
                              </button>
                            </th>
                            <th className="isR">
                              <button
                                type="button"
                                className={`smSort${rosterSort.col === 'cp' ? ' on' : ''}`}
                                onClick={() => toggleRosterSort('cp')}
                              >
                                พลัง{rosterSort.col === 'cp' ? (rosterSort.dir === 'asc' ? ' ▴' : ' ▾') : ''}
                              </button>
                            </th>
                            <th className="isR">สถานะ</th>
                          </>
                        )}
                        {rosterCols === 'stats' && (
                          <>
                            {(
                              [
                                { col: 'hp', ic: '❤️', label: 'ชีวิต' },
                                { col: 'atk', ic: '⚔️', label: 'โจมตี' },
                                { col: 'def', ic: '🛡️', label: 'ป้องกัน' },
                                { col: 'agi', ic: '⚡', label: 'ว่องไว' },
                                { col: 'qi', ic: '💫', label: 'ปราณ' },
                              ] as const
                            ).map((sc) => (
                              <th key={sc.col} className="isR" title={sc.label}>
                                <button
                                  type="button"
                                  className={`smSort${rosterSort.col === sc.col ? ' on' : ''}`}
                                  aria-label={`เรียงตาม${sc.label}`}
                                  onClick={() => toggleRosterSort(sc.col)}
                                >
                                  {sc.ic}
                                  {rosterSort.col === sc.col
                                    ? rosterSort.dir === 'asc'
                                      ? '▴'
                                      : '▾'
                                    : ''}
                                </button>
                              </th>
                            ))}
                          </>
                        )}
                        {rosterCols === 'gear' && (
                          <>
                            <th>อาวุธ</th>
                            <th className="isC">เกราะ</th>
                            <th className="isR">
                              <button
                                type="button"
                                className={`smSort${rosterSort.col === 'gear' ? ' on' : ''}`}
                                onClick={() => toggleRosterSort('gear')}
                              >
                                คะแนน{rosterSort.col === 'gear' ? (rosterSort.dir === 'asc' ? '▴' : '▾') : ''}
                              </button>
                            </th>
                            <th className="isR">
                              <button
                                type="button"
                                className={`smSort${rosterSort.col === 'tier' ? ' on' : ''}`}
                                onClick={() => toggleRosterSort('tier')}
                              >
                                ขั้น{rosterSort.col === 'tier' ? (rosterSort.dir === 'asc' ? ' ▴' : ' ▾') : ''}
                              </button>
                            </th>
                          </>
                        )}
                        {rosterCols === 'combat' && (
                          <>
                            <th>สถานะ</th>
                            <th className="isR">
                              <button
                                type="button"
                                className={`smSort${rosterSort.col === 'dmg' ? ' on' : ''}`}
                                onClick={() => toggleRosterSort('dmg')}
                              >
                                ดาเมจ{rosterSort.col === 'dmg' ? (rosterSort.dir === 'asc' ? '▴' : '▾') : ''}
                              </button>
                            </th>
                            <th className="isR">
                              <button
                                type="button"
                                className={`smSort${rosterSort.col === 'taken' ? ' on' : ''}`}
                                onClick={() => toggleRosterSort('taken')}
                              >
                                รับ{rosterSort.col === 'taken' ? (rosterSort.dir === 'asc' ? '▴' : '▾') : ''}
                              </button>
                            </th>
                            <th className="isR">
                              <button
                                type="button"
                                className={`smSort${rosterSort.col === 'heal' ? ' on' : ''}`}
                                onClick={() => toggleRosterSort('heal')}
                              >
                                รักษา{rosterSort.col === 'heal' ? (rosterSort.dir === 'asc' ? '▴' : '▾') : ''}
                              </button>
                            </th>
                          </>
                        )}
                        {rosterCols === 'quest' && (
                          <>
                            <th className="isC">
                              <button
                                type="button"
                                className={`smSort${rosterSort.col === 'lv' ? ' on' : ''}`}
                                onClick={() => toggleRosterSort('lv')}
                              >
                                Lv{rosterSort.col === 'lv' ? (rosterSort.dir === 'asc' ? '▴' : '▾') : ''}
                              </button>
                            </th>
                            <th>ภารกิจประจำตัว</th>
                            <th className="isR">คืบหน้า</th>
                          </>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {pagedRosterRows.map((row) => {
                        const {
                          v: rV,
                          vsIdx: rVsIdx,
                          id: rId,
                          d: rD,
                          cp: rCp,
                          effStats: rStats,
                          wpn: rWpn,
                          armorCount: rArmor,
                          gearTotal: rGear,
                          dmg: rDmg,
                          taken: rTaken,
                          heal: rHeal,
                          isMaxTier: rIsMaxTier,
                          lvReady: rLvReady,
                          canPill: rCanPill,
                        } = row;
                        const rTcInk = toLightInk(TH[Math.min(4, rD.t || 0)] || TH[0], '#111827');
                        const rLn = rD.ln >= 0 ? LN[rD.ln] : null;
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
                          : rD.st === 'abyss'
                          ? '🌑 คราส'
                          : rD.st === 'heal'
                          ? '💚 พัก'
                          : rD.ln === 5
                          ? '⚒️ ช่าง'
                          : rD.ln < 0
                          ? '🧹 ฝึกหัด'
                          : '🏠 สำนัก';
                        const openRow = () => {
                          if (dismissMode) {
                            setConfirmDismissVsIdx(rVsIdx);
                            return;
                          }
                          setSelectedVsIdx(rVsIdx);
                          setInspectSlot(null);
                          setPreviewSkinId(null);
                          setCharDetailTab('overview');
                          setRosterDetailOpen(true);
                        };
                        return (
                          <tr
                            key={rVsIdx}
                            tabIndex={0}
                            className={`isClick${selectedVsIdx === rVsIdx ? ' isCur' : ''}`}
                            onClick={openRow}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                openRow();
                              }
                            }}
                          >
                            <td>
                              <div className="smNameCell" style={{ color: rTcInk }} title={rName}>
                                <CharacterPortrait
                                  kind="disciple"
                                  disciple={rD}
                                  vsIdx={rVsIdx}
                                  ln={rD.ln}
                                  accentColor={rTcInk}
                                  alt={rName}
                                  className="smNameAvatar"
                                />
                                {rGrade && (
                                  <span style={{ color: toLightInk(rGrade.color, '#475569') }}>
                                    {rGrade.icon}
                                  </span>
                                )}
                                <span className="isTxt">{rName}</span>
                              </div>
                            </td>
                            {rosterCols === 'overview' && (
                              <>
                                <td className="smMuted">
                                  {rLn ? `${rLn.i} ${rLn.n.replace('สาย', '')}` : '🥋 ฝึกหัด'}
                                </td>
                                <td className="isC">{rD.lv}</td>
                                <td className="isR" title={rCp.toLocaleString('en')}>
                                  {fmtCompact(rCp)}
                                </td>
                                <td className={`isR ${rCanPill ? 'smOk' : 'smMuted'}`}>
                                  {dismissMode ? (
                                    <button
                                      type="button"
                                      className="smChipBtn isDanger"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setConfirmDismissVsIdx(rVsIdx);
                                      }}
                                    >
                                      ปลด
                                    </button>
                                  ) : (
                                    <>
                                      {rStShort}
                                      <span className="smChev" aria-hidden="true">›</span>
                                    </>
                                  )}
                                </td>
                              </>
                            )}
                            {rosterCols === 'stats' && (
                              <>
                                {[0, 1, 2, 3, 4].map((idx) => (
                                  <td
                                    key={idx}
                                    className="isR"
                                    title={`${STAT_META[idx].label}: ${Math.round(rStats[idx] ?? 0).toLocaleString('en')}`}
                                  >
                                    {fmtCompact(rStats[idx] ?? 0)}
                                  </td>
                                ))}
                              </>
                            )}
                            {rosterCols === 'gear' && (
                              <>
                                <td
                                  style={{
                                    color: rWpn
                                      ? toLightInk(GEAR_RARITY_COLOR[rWpn.rarity], '#0f172a')
                                      : '#64748b',
                                  }}
                                  title={rWpn ? rWpn.name : 'ฝึกหัด'}
                                >
                                  {rWpn ? rWpn.name : 'ฝึกหัด'}
                                </td>
                                <td className={`isC ${rArmor >= 4 ? 'smOk' : 'smMuted'}`}>
                                  {rArmor}/4
                                </td>
                                <td className="isR" title={rGear.toLocaleString('en')}>
                                  {fmtCompact(rGear)}
                                </td>
                                <td className="isR" style={{ color: rTcInk }}>
                                  {dismissMode ? (
                                    <button
                                      type="button"
                                      className="smChipBtn isDanger"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setConfirmDismissVsIdx(rVsIdx);
                                      }}
                                    >
                                      ปลด
                                    </button>
                                  ) : (
                                    <>
                                      {TN[Math.min(4, rD.t || 0)]}
                                      <span className="smChev" aria-hidden="true">›</span>
                                    </>
                                  )}
                                </td>
                              </>
                            )}
                            {rosterCols === 'combat' && (
                              <>
                                <td className={rCanPill ? 'smOk' : 'smMuted'}>{rStShort}</td>
                                <td className="isR smAccent" title={rDmg.toLocaleString('en')}>
                                  {fmtCompact(rDmg)}
                                </td>
                                <td className="isR smLack" title={rTaken.toLocaleString('en')}>
                                  {fmtCompact(rTaken)}
                                </td>
                                <td className="isR smOk" title={rHeal.toLocaleString('en')}>
                                  {dismissMode ? (
                                    <button
                                      type="button"
                                      className="smChipBtn isDanger"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setConfirmDismissVsIdx(rVsIdx);
                                      }}
                                    >
                                      ปลด
                                    </button>
                                  ) : (
                                    <>
                                      {fmtCompact(rHeal)}
                                      <span className="smChev" aria-hidden="true">›</span>
                                    </>
                                  )}
                                </td>
                              </>
                            )}
                            {rosterCols === 'quest' &&
                              (() => {
                                const rHasFarm = engine.world.bl.some((b) => b.t === 35 && !b.dead);
                                const rQ =
                                  rIsMaxTier || rLvReady
                                    ? null
                                    : ensureDiscipleQuest(rD, Math.max(1, engine.sect.st.un || 1), {
                                        hasFarm: rHasFarm,
                                      });
                                const rQDone = !!rQ && rQ.cur >= rQ.target;
                                const rExpFull =
                                  !!rQ && (rD.ex || 0) >= Math.max(1, getDiscipleExpNeed(rD.lv)) * 0.999;
                                return (
                                  <>
                                    <td className="isC">{rD.lv}</td>
                                    <td
                                      className="smQuestColCell"
                                      title={
                                        rIsMaxTier
                                          ? 'บรรลุขั้นสูงสุดแล้ว'
                                          : rLvReady
                                          ? `พร้อมทะลวงขั้นเป็น ${TN[Math.min(4, rD.t + 1)]}`
                                          : rQ?.title
                                      }
                                    >
                                      {rIsMaxTier ? (
                                        <span className="smMuted">✨ ขั้นสูงสุด</span>
                                      ) : rLvReady ? (
                                        <span className="smOk">💊 พร้อมทะลวงขั้น</span>
                                      ) : rQ ? (
                                        <>
                                          {rQ.icon} {rQ.title}
                                        </>
                                      ) : (
                                        '—'
                                      )}
                                    </td>
                                    <td
                                      className={`isR ${
                                        rIsMaxTier
                                          ? 'smMuted'
                                          : rLvReady || rQDone
                                          ? 'smOk'
                                          : rExpFull
                                          ? 'smAccent'
                                          : 'smMuted'
                                      }`}
                                    >
                                      {dismissMode ? (
                                        <button
                                          type="button"
                                          className="smChipBtn isDanger"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setConfirmDismissVsIdx(rVsIdx);
                                          }}
                                        >
                                          ปลด
                                        </button>
                                      ) : rIsMaxTier ? (
                                        'MAX'
                                      ) : rLvReady ? (
                                        'ทะลวง'
                                      ) : rQ ? (
                                        <>
                                          {rQDone
                                            ? '✓ ครบ'
                                            : `${rExpFull ? '⚠️' : ''}${rQ.cur}/${rQ.target}`}
                                          <span className="smChev" aria-hidden="true">›</span>
                                        </>
                                      ) : (
                                        '—'
                                      )}
                                    </td>
                                  </>
                                );
                              })()}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="smFoot isSpread">
                {totalRosterPages > 1 ? (
                  <div className="smPager">
                    <button
                      type="button"
                      className="smBtn isSq"
                      aria-label="หน้าก่อนหน้า"
                      disabled={safeRosterPage <= 0}
                      onClick={() => setRosterPage((p) => Math.max(0, p - 1))}
                    >
                      ◀
                    </button>
                    <span>
                      {safeRosterPage + 1}/{totalRosterPages}
                    </span>
                    <button
                      type="button"
                      className="smBtn isSq"
                      aria-label="หน้าถัดไป"
                      disabled={safeRosterPage >= totalRosterPages - 1}
                      onClick={() => setRosterPage((p) => Math.min(totalRosterPages - 1, p + 1))}
                    >
                      ▶
                    </button>
                  </div>
                ) : (
                  <span className="smMuted">แตะรายชื่อเพื่อดูรายละเอียด</span>
                )}
                <button type="button" className="smBtn isFit" onClick={onClose}>
                  ปิด
                </button>
              </div>
            </>
          ) : (
            (() => {
              const { v, vsIdx, id, d, cp, needLv, isMaxTier, lvReady, canPill } = activeRow;
              const stats = engine.sect.getEffectiveStats(d, skins);
              const maxHp = Math.max(1, Math.round(stats[0]));
              const curHp = Math.min(maxHp, Math.max(0, Math.ceil(d.hp)));
              const hpPct = Math.max(0, Math.min(100, (curHp / maxHp) * 100));
              const selfBreakNeed = lvReady ? engine.sect.getSelfBreakthroughNeed(d) : 0;
              const selfBreakPct =
                lvReady && selfBreakNeed > 0 ? Math.min(100, ((d.ex || 0) / selfBreakNeed) * 100) : 0;
              const xpMax = Math.max(1, getDiscipleExpNeed(d.lv));
              const xpPct = isMaxTier ? 100 : lvReady ? selfBreakPct : Math.min(100, (d.ex / xpMax) * 100);
              const hasFarm = engine.world.bl.some((b) => b.t === 35 && !b.dead);
              const quest = ensureDiscipleQuest(d, Math.max(1, engine.sect.st.un || 1), { hasFarm });
              const questBonus = getDiscipleQuestBonus(d.lv);
              const questDone = quest.cur >= quest.target;
              const questPct = Math.max(0, Math.min(100, Math.round((quest.cur / Math.max(1, quest.target)) * 100)));
              const stLabel = d.ko
                ? 'คลาน'
                : d.st === 'raid'
                ? `เกาะ ${d.isl + 1}`
                : d.st === 'tower'
                ? v.towerOnSect
                  ? 'รวมพล'
                  : 'นิรันดร์'
                : d.st === 'abyss'
                ? 'สุริยคราส'
                : d.st === 'heal'
                ? 'พักฟื้น'
                : d.ln === 5
                ? 'ช่าง'
                : d.ln < 0
                ? 'ฝึกหัด'
                : 'สำนัก';

              const tc = TH[Math.min(4, d.t || 0)] || TH[0];
              const tcInk = toLightInk(tc, '#111827');
              const gradeMeta = DISCIPLE_GRADE_META[Math.max(0, Math.min(3, d.r ?? 0)) as DiscipleGrade];
              const gradeInk = toLightInk(gradeMeta.color, '#475569');
              const lnObj = d.ln >= 0 ? LN[d.ln] : null;
              const stageAccent = lnObj
                ? `#${(lnObj.c ?? 0xffd26a).toString(16).padStart(6, '0')}`
                : tc;
              const atkSpd = getDiscipleAttackSpeed(d);
              const skills = getLineageSkills(d.ln);
              const defProf = engine.sect.getDiscipleDefenseProfile(d);
              const guardDur = v.guardDur || defProf.guardDur;
              const guardCdMax = v.guardCdMax || defProf.guardCd;
              const scaling = getLineageSkillScaling(d.ln);
              const cdPct = Math.round((atkSpd.skillCdScale - 1) * 100);
              const cdModLabel = cdPct < 0 ? `${cdPct}%` : cdPct > 0 ? `+${cdPct}%` : 'ปกติ';
              const weaponProfile = getWeaponCombatProfile(d, skins);
              const rangeInfo = getDiscipleAttackRange(d, skins);
              const equippedWeaponCat = getDiscipleWeaponCategory(d);
              const equippedWeaponCatMeta = WEAPON_CATEGORY_META[equippedWeaponCat];
              const skillPower = engine.sect.getSkillPowerStat(d, stats);
              const dodgePct = Math.round(defProf.dodgeChance * 100);
              const guardPct = Math.round(defProf.guardChance * 100);
              const xpLabel = isMaxTier
                ? 'MAX'
                : lvReady
                ? engine.sect.st.au[1]
                  ? `ทะลวงเอง ${Math.round(selfBreakPct)}%`
                  : `ตัน Lv.${needLv}`
                : xpPct >= 99.9 && quest.cur < quest.target
                ? `รอ ${quest.cur}/${quest.target}`
                : `${Math.round(xpPct)}%`;

              const inspectedItem = inspectSlot ? d.eq?.[inspectSlot] ?? null : null;
              const inspectRarInk = inspectedItem
                ? toLightInk(GEAR_RARITY_COLOR[inspectedItem.rarity], '#111827')
                : '#4b5563';

              const renderDiscipleSkill = (sk: (typeof skills)[number], idx: number) => {
                const unlocked = idx === 0 ? d.lv >= sk.unlockLv : d.ln >= 0 && d.lv >= sk.unlockLv;
                const effectiveCd = sk.cd > 0 ? Math.max(1, Math.round(sk.cd * atkSpd.skillCdScale)) : 0;
                const estDmg =
                  unlocked && sk.slot !== 'passive' && d.ln >= 0
                    ? Math.round(skillPower * sk.mul)
                    : null;
                const lockLabel =
                  d.ln < 0 && idx > 0
                    ? 'ปลุกสาย Lv.5'
                    : `ปลดล็อก Lv.${d.ln < 0 && idx > 0 ? 5 : sk.unlockLv}`;
                return renderLineageSkillCard(sk, {
                  unlocked,
                  lockLabel,
                  effectiveCd,
                  estDmg,
                });
              };
              const passiveSkill = skills[0];
              const activeSkills = skills.slice(1).filter((sk) => sk.slot !== 'ult');
              const ultSkill = skills.find((sk) => sk.slot === 'ult');

              const activeWpnSkin = d.ln >= 0 ? getActiveWeaponSkin(skins, d.ln) : undefined;
              const previewWpnDef = previewSkinId ? getWeaponSkinDef(previewSkinId) : undefined;
              const activeRowIndex = sortedRows.findIndex((r) => r.vsIdx === vsIdx);
              const stepDisciple = (delta: number) => {
                if (sortedRows.length <= 1) return;
                const nextIdx =
                  (activeRowIndex + delta + sortedRows.length) % sortedRows.length;
                const nextRow = sortedRows[nextIdx];
                if (!nextRow) return;
                setSelectedVsIdx(nextRow.vsIdx);
                setInspectSlot(null);
                setPreviewSkinId(null);
              };

              return (
                <>
                  <div className="smBody">
                    <div className="smBar">
                      <div className="smBarGroup">
                        <button
                          type="button"
                          className="smBtn isXs"
                          onClick={() => {
                            setInspectSlot(null);
                            setPreviewSkinId(null);
                            setRosterDetailOpen(false);
                          }}
                        >
                          ← รายชื่อ
                        </button>
                        {sortedRows.length > 1 && (
                          <>
                            <button
                              type="button"
                              className="smBtn isSq"
                              aria-label="ศิษย์คนก่อน"
                              onClick={() => stepDisciple(-1)}
                            >
                              ‹
                            </button>
                            <span className="smMeta">
                              {activeRowIndex + 1}/{sortedRows.length}
                            </span>
                            <button
                              type="button"
                              className="smBtn isSq"
                              aria-label="ศิษย์คนถัดไป"
                              onClick={() => stepDisciple(1)}
                            >
                              ›
                            </button>
                          </>
                        )}
                      </div>
                      <div className="smBarGroup">
                        <span className="smMeta">💥 {cp.toLocaleString('en')}</span>
                        <button
                          type="button"
                          className="smBtn isXs isDanger"
                          onClick={() => setConfirmDismissVsIdx(vsIdx)}
                        >
                          🚪 ปลดศิษย์
                        </button>
                      </div>
                    </div>

                    <div className="smHero" style={{ '--sm-acc': stageAccent } as CSSProperties}>
                      <div className="smHeroMedia">
                        <HeroPreviewCenter
                          onRotateYaw={(delta) => setHeroYaw((y) => (y + delta + 360) % 360)}
                        >
                          {d.ln < 0 && previewWpnDef ? (
                            <CharacterPortrait
                              key={`hero-${vsIdx}-pre-${previewWpnDef.id}`}
                              kind="disciple"
                              disciple={{ ...d, ln: previewWpnDef.ln }}
                              vsIdx={vsIdx}
                              ln={previewWpnDef.ln}
                              weaponSkinId={previewWpnDef.id}
                              fullBody
                              yawDeg={heroYaw}
                              accentColor={tc}
                              alt={d.name || `#${id}`}
                            />
                          ) : (
                            <CharacterPortrait
                              key={`hero-${vsIdx}`}
                              kind="disciple"
                              disciple={d}
                              vsIdx={vsIdx}
                              ln={d.ln}
                              weaponSkinId={previewSkinId ?? undefined}
                              fullBody
                              yawDeg={heroYaw}
                              accentColor={tc}
                              alt={d.name || `#${id}`}
                            />
                          )}
                        </HeroPreviewCenter>
                      </div>
                      <div className="smHeroInfo">
                        <div className="smListSub">
                          <span style={{ color: gradeInk, fontWeight: 700 }}>
                            {gradeMeta.icon} {gradeMeta.name}
                          </span>
                          {' · '}
                          <span style={{ color: tcInk, fontWeight: 600 }}>{TN[d.t]}</span>
                          {' · '}
                          {lnObj ? `${lnObj.i} ${lnObj.n.replace('สาย', '')}` : 'ฝึกหัด'}
                          {d.ln === 12 && (
                            <>
                              {' '}
                              <span className="smNewBadge isInline">สายอาชีพใหม่</span>
                            </>
                          )}
                          {' · '}
                          {stLabel}
                        </div>
                        <h3 className="smHeroName" style={{ color: tcInk }}>
                          Lv.{d.lv} {d.name || `ศิษย์ #${id}`}
                        </h3>
                        <div className="smVital">
                          <div className="smVitalLbl">
                            <span>❤️ HP</span>
                            <b>
                              {fmtCompact(curHp)}/{fmtCompact(maxHp)}
                            </b>
                          </div>
                          <div className="smProg">
                            <i className="isOk" style={{ width: `${hpPct}%` }} />
                          </div>
                        </div>
                        <div className="smVital">
                          <div className="smVitalLbl">
                            <span>📘 EXP</span>
                            <b>{xpLabel}</b>
                          </div>
                          <div className="smProg">
                            <i className="isSky" style={{ width: `${xpPct}%` }} />
                          </div>
                        </div>
                        {(() => {
                          const heroGender = resolveDiscipleGender(d, vsIdx);
                          const heroLook = ensureDiscipleLook(d, vsIdx);
                          const activeCharSkin =
                            d.ln >= 0 ? getActiveCharSkin(skins, d.ln) : undefined;
                          const shownWpnSkin =
                            d.ln >= 0 &&
                            activeWpnSkin &&
                            (activeWpnSkin.rarity > 0 || !d.eq?.weapon?.style)
                              ? activeWpnSkin
                              : undefined;
                          const hairLabel = getHairStyleLabel(heroGender, heroLook.hairStyle);
                          const hairColorLabel =
                            HAIR_COLOR_LABELS[
                              Math.abs(heroLook.hairColorIdx | 0) % HAIR_COLOR_LABELS.length
                            ];
                          const skinToneLabel =
                            SKIN_TONE_LABELS[
                              Math.abs(heroLook.skinIdx | 0) % SKIN_TONE_LABELS.length
                            ];
                          const hairColorDesc =
                            activeCharSkin?.hairCol != null
                              ? `สีตามชุด ${activeCharSkin.name}`
                              : hairColorLabel;
                          return (
                            <>
                              <div className="smListSub">
                                {previewWpnDef ? (
                                  <>
                                    🎨 ลองสกิน:{' '}
                                    <b style={{ color: '#2a1d0f' }}>{previewWpnDef.name}</b>
                                  </>
                                ) : shownWpnSkin ? (
                                  <>
                                    🎨 สกินอาวุธ:{' '}
                                    <b style={{ color: '#2a1d0f' }}>{shownWpnSkin.name}</b>
                                  </>
                                ) : d.eq?.weapon ? (
                                  <>
                                    ⚔️ อาวุธที่ถือ:{' '}
                                    <b style={{ color: '#2a1d0f' }}>{d.eq.weapon.name}</b>
                                  </>
                                ) : (
                                  <>
                                    ⚔️ อาวุธ:{' '}
                                    <b style={{ color: '#2a1d0f' }}>
                                      {d.ln < 0 ? 'ยังไม่ปลุกสาย' : 'อาวุธประจำสาย'}
                                    </b>
                                  </>
                                )}
                              </div>
                              <div className="smListSub">
                                ✨ ลักษณะ:{' '}
                                <b style={{ color: '#2a1d0f' }}>
                                  {heroGender === 1
                                    ? `หญิง · ผิว${skinToneLabel} · ทรง${hairLabel} (${hairColorDesc}) · ${getBustDescriptor(heroLook.bustScale)}`
                                    : `ชาย · ผิว${skinToneLabel} · ทรง${hairLabel} (${hairColorDesc}) · ${getBuildDescriptor(heroLook.heightCm, heroLook.weightKg)}`}
                                </b>
                              </div>
                            </>
                          );
                        })()}
                      </div>
                    </div>

                    <div className="smSeg isFull" role="tablist" aria-label="มุมมองรายละเอียดศิษย์">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={charDetailTab === 'overview'}
                        className={charDetailTab === 'overview' ? 'on' : ''}
                        onClick={() => setCharDetailTab('overview')}
                      >
                        📋 ข้อมูล &amp; สกิล
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={charDetailTab === 'skins'}
                        className={charDetailTab === 'skins' ? 'on' : ''}
                        onClick={() => setCharDetailTab('skins')}
                      >
                        🎨 สกินอาวุธ{activeWpnSkin ? ` · ${activeWpnSkin.name}` : ''}
                      </button>
                    </div>

                    {charDetailTab === 'overview' ? (
                      <>
                        {isMaxTier || lvReady ? (
                          <div className="smNote">
                            {isMaxTier
                              ? `✨ บรรลุขั้นสูงสุดแล้ว (${TN[d.t]})`
                              : `💊 พร้อมทะลวงเป็น ${TN[Math.min(4, d.t + 1)]} (${engine.sect.pc(d).toLocaleString('en')}🪙)`}
                          </div>
                        ) : (
                          (() => {
                            const questWaitingExp = questDone && xpPct < 99.9;
                            const questBlockingLv = !questDone && xpPct >= 99.9;
                            const canReroll =
                              !questDone && !(d.lv >= 5 && d.lv < 8 && d.ln >= 0 && d.ln !== 5);
                            const rerollCost = quest.rerolled ? 5 : 0;
                            const canAffordReroll = rerollCost === 0 || engine.gems >= rerollCost;
                            return (
                              <div
                                className={`smBox${
                                  questDone ? ' isReady' : questBlockingLv ? ' isWarn' : ''
                                }`}
                              >
                                <div className="smListTop">
                                  <span className="smListTitle">
                                    {quest.icon} ภารกิจ Lv.{d.lv + 1}: {quest.title}
                                  </span>
                                  <span className="smQuestHeadRight">
                                    <span
                                      className={
                                        questDone
                                          ? 'smOk'
                                          : questBlockingLv
                                          ? 'smAccent'
                                          : 'smMuted'
                                      }
                                    >
                                      {questDone
                                        ? '✓ ครบแล้ว'
                                        : `${quest.cur.toLocaleString('en')}/${quest.target.toLocaleString('en')}`}
                                    </span>
                                    {canReroll && (
                                      <button
                                        type="button"
                                        className="smChipBtn smQuestRerollBtn"
                                        disabled={!canAffordReroll}
                                        title={
                                          rerollCost === 0
                                            ? 'เปลี่ยนภารกิจฟรี (1 ครั้งต่อเลเวล)'
                                            : `เปลี่ยนภารกิจใหม่ (${rerollCost} เหรียญ)`
                                        }
                                        onClick={() => {
                                          if (engine.rerollDiscipleQuest(vsIdx)) {
                                            onRefresh?.();
                                          }
                                        }}
                                      >
                                        {rerollCost === 0 ? '🔄 เปลี่ยน' : `🔄 ${rerollCost}🪙`}
                                      </button>
                                    )}
                                  </span>
                                </div>
                                <div className="smBarGroup smQuestBarRow">
                                  <div className="smProg">
                                    <i
                                      className={questDone ? 'isOk' : 'isWarn'}
                                      style={{ width: `${questPct}%` }}
                                    />
                                  </div>
                                  <span className="smListSub smQuestMeta">
                                    {questWaitingExp
                                      ? 'รอ EXP เต็มเพื่อเลื่อนขั้น'
                                      : questBlockingLv
                                      ? `⚠️ EXP เต็ม · 📘+${questBonus.exp} 🪙+${quest.rewardGems ?? questBonus.gems}`
                                      : `📘+${questBonus.exp} 🪙+${quest.rewardGems ?? questBonus.gems}`}
                                  </span>
                                </div>
                              </div>
                            );
                          })()
                        )}

                        <div className="smStats">
                          {STAT_META.map((m, idx) => (
                            <div key={m.label} className="smStat">
                              <span>
                                {m.icon} {m.label}
                              </span>
                              <b>{fmtCompact(stats[idx] || 0)}</b>
                            </div>
                          ))}
                        </div>

                        <div className="smGearRow" aria-label="อุปกรณ์ที่สวมใส่">
                          <button
                            type="button"
                            className="smGearBtn"
                            title={d.eq?.weapon?.name || 'อาวุธ'}
                            onClick={() => setInspectSlot('weapon')}
                          >
                            <GearArtwork
                              item={d.eq?.weapon}
                              slot="weapon"
                              ln={d.ln}
                              className="smGearArt"
                            />
                            <span>อาวุธ</span>
                          </button>
                          {ARMOR_SLOTS.map((sl) => {
                            const it = d.eq?.[sl];
                            return (
                              <button
                                key={sl}
                                type="button"
                                className="smGearBtn"
                                title={it?.name || GEAR_SLOT_SHORT[sl]}
                                onClick={() => setInspectSlot(sl)}
                              >
                                <GearArtwork
                                  item={it}
                                  slot={sl}
                                  ln={d.ln}
                                  muted={!it}
                                  className="smGearArt"
                                />
                                <span>{GEAR_SLOT_SHORT[sl]}</span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="smSecHead">
                          <span className="smSecTitle">⚡ ทักษะ &amp; การต่อสู้</span>
                          <span className="smMuted">
                            {equippedWeaponCatMeta.icon} {equippedWeaponCatMeta.shortLabel} · {scaling.shortBadge}
                          </span>
                        </div>

                        <div className="smStats is4">
                          <div className="smStat">
                            <span>⚡ โจมตีไว</span>
                            <b>
                              <span className="skNum isBuff">{atkSpd.hitsPerSec.toFixed(1)}</span>/วิ
                            </b>
                          </div>
                          <div className="smStat">
                            <span>⏱️ คูลดาวน์</span>
                            <b>
                              <span className="skNum isTime">{cdModLabel}</span>
                            </b>
                          </div>
                          <div className="smStat">
                            <span>💨 หลบ / 🛡️ กัน</span>
                            <b>
                              <span className="skNum isDef">{dodgePct}%</span> /{' '}
                              <span className="skNum isDef">{guardPct}%</span>
                            </b>
                          </div>
                          <div className="smStat">
                            <span>💥 พลังสกิล</span>
                            <b>
                              <span className="skNum isDmg">{fmtCompact(skillPower)}</span>
                            </b>
                          </div>
                        </div>

                        <SkillLegendBar />

                        <div className="smSkillSection">
                          <div className="smSkillGroup">
                            <div className="smSkillGroupHead">
                              <span className="smSkillGroupTitle">🌟 ติดตัว &amp; พื้นฐานต่อสู้</span>
                              <span className="smSkillGroupHint">ทำงานอัตโนมัติ</span>
                            </div>
                            <div className="smSkillGrid">
                              {passiveSkill && renderDiscipleSkill(passiveSkill, 0)}

                              <div className="smSkillCard isWeapon">
                                <div className="smSkillIcon" aria-hidden="true">
                                  {weaponProfile.specialAttack.icon}
                                </div>
                                <div className="smSkillBody">
                                  <div className="smSkillHeader">
                                    <span className="smSkillName">{weaponProfile.label}</span>
                                    <span className="smSkillBadge isWeapon">
                                      {weaponProfile.isRanged ? '🏹 ระยะไกล' : '⚔️ ระยะประชิด'}
                                    </span>
                                  </div>
                                  <div className="smSkillSubLine">
                                    โจมตีปกติ: {renderSkillNumbers(weaponProfile.normalDesc)}
                                  </div>
                                  <div className="smSkillDesc">
                                    ท่าชาร์จ <b>{weaponProfile.specialAttack.name}</b>:{' '}
                                    {renderSkillNumbers(weaponProfile.specialAttack.desc)}
                                  </div>
                                  <div className="smSkillChips">
                                    <span className="smSkillChip isTarget">
                                      🎯 ระยะ {rangeInfo.effectiveRange.toFixed(2)}m ({rangeInfo.tierLabel}) ·{' '}
                                      {rangeInfo.source === 'skin'
                                        ? '🎨'
                                        : rangeInfo.source === 'weapon'
                                        ? '⚔️'
                                        : '🧭'}{' '}
                                      {rangeInfo.sourceLabel}: {rangeInfo.sourceName}
                                    </span>
                                    <span className="smSkillChip isDmg">
                                      💥 คอมโบชาร์จ ~{Math.round(weaponProfile.specialAttack.mul * 1.68 * 1.45 * 100)}%
                                    </span>
                                    <span className="smSkillChip isBuff">✨ คริ +22% · เจาะเกราะ</span>
                                    {weaponProfile.specialAttack.aoeTargets &&
                                      weaponProfile.specialAttack.aoeTargets > 1 && (
                                        <span className="smSkillChip isTarget">
                                          👥 สูงสุด {weaponProfile.specialAttack.aoeTargets} เป้า
                                        </span>
                                      )}
                                    {weaponProfile.specialAttack.guaranteeCrit && (
                                      <span className="smSkillChip isBuff">🔥 การันตีคริ</span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="smSkillCard isGuard">
                                <div className="smSkillIcon" aria-hidden="true">
                                  🛡️
                                </div>
                                <div className="smSkillBody">
                                  <div className="smSkillHeader">
                                    <span className="smSkillName">ตั้งรับปราณคุ้มกาย</span>
                                    <span className="smSkillBadge isGuard">ป้องกัน · สวนมึนงง</span>
                                  </div>
                                  <div className="smSkillDesc">
                                    ตั้งท่าป้องกันอัตโนมัติเมื่อมอนสเตอร์กำลังโจมตี ปัดป้องดาเมจเป็น{' '}
                                    <span className="skNum isDef">0</span> และทำให้มอนสเตอร์ที่โจมตีมึนงง{' '}
                                    <span className="skNum isTime">2–2.8</span> วิ
                                  </div>
                                  <div className="smSkillChips">
                                    <span className="smSkillChip isDef">🛡️ กันดาเมจ {guardPct}%</span>
                                    <span className="smSkillChip isDef">💨 หลบหลีก {dodgePct}%</span>
                                    <span className="smSkillChip isBuff">💫 สวนมึนงง 2–2.8วิ</span>
                                    <span className="smSkillChip isTime">
                                      ⏳ นาน {guardDur.toFixed(1)}วิ
                                    </span>
                                    <span className="smSkillChip isTime">
                                      ⏱️ CD {Math.round(guardCdMax)}วิ
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="smSkillGroup">
                            <div className="smSkillGroupHead">
                              <span className="smSkillGroupTitle">⚔️ ทักษะประจำสาย</span>
                              <span className="smSkillGroupHint">
                                {d.ln < 0 ? 'ปลุกสายเมื่อ Lv.5' : 'สกิลใช้งานหลัก'}
                              </span>
                            </div>
                            <div className="smSkillGrid">
                              {activeSkills.map((sk, idx) => renderDiscipleSkill(sk, idx + 1))}
                            </div>
                          </div>

                          {ultSkill && (
                            <div className="smSkillGroup">
                              <div className="smSkillGroupHead">
                                <span className="smSkillGroupTitle">🔥 ท่าไม้ตาย</span>
                                <span className="smSkillGroupHint">พลังทำลายสูงสุด</span>
                              </div>
                              <div className="smSkillGrid">
                                {renderDiscipleSkill(ultSkill, skills.length - 1)}
                              </div>
                            </div>
                          )}
                        </div>
                      </>
                    ) : (
                      <SkinGalleryPanel
                        engine={engine}
                        lineageIdx={d.ln}
                        previewSkinId={previewSkinId}
                        onSelectPreviewSkin={setPreviewSkinId}
                        onOpenGacha={(ln) => {
                          if (ln !== undefined) setSkinFocusLn(ln);
                          setSkinResetTick((n) => n + 1);
                          setTab('gacha');
                        }}
                        onRefresh={() => {
                          setTick((t) => t + 1);
                          onRefresh?.();
                        }}
                      />
                    )}
                  </div>

                  <div className="smFoot">
                    <button
                      type="button"
                      className="smBtn isInfo"
                      onClick={() => {
                        engine.viewDiscipleInScene(vsIdx);
                        onClose();
                      }}
                    >
                      👁️ ติดตามในฉาก
                    </button>
                    {lvReady ? (
                      <button
                        type="button"
                        className="smBtn isOk"
                        disabled={!canPill}
                        onClick={() => {
                          engine.pillDisciple(vsIdx);
                          setTick((t) => t + 1);
                          onRefresh?.();
                        }}
                      >
                        💊 ทะลวงขั้น ({engine.sect.pc(d).toLocaleString('en')}🪙)
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="smBtn isPri"
                        onClick={() => jumpToClassesForDisciple(vsIdx, d.ln)}
                      >
                        {d.lv < 5 ? 'ดูสายอาชีพ' : d.ln < 0 ? '⚡ เลือกสาย' : '🔄 เปลี่ยนสาย'}
                      </button>
                    )}
                  </div>

                  {inspectSlot && (
                    <div className="smSheetBackdrop" onClick={() => setInspectSlot(null)}>
                      <div className="smSheet" onClick={(e) => e.stopPropagation()}>
                        <div className="smHead">
                          <div className="smHeadRow">
                            <div className="smBarGroup">
                              <GearArtwork
                                item={inspectedItem}
                                slot={inspectSlot}
                                ln={d.ln}
                                muted={!inspectedItem}
                                className="smGearArt"
                              />
                              <div className="smListMain">
                                <h3 className="smTitle" style={{ color: inspectRarInk }}>
                                  {inspectedItem ? inspectedItem.name : `${GEAR_SLOT_SHORT[inspectSlot]} (ว่าง)`}
                                </h3>
                                <span className="smMeta">
                                  {GEAR_SLOT_SHORT[inspectSlot]}
                                  {inspectedItem
                                    ? ` · ${GEAR_RARITY_NAME[inspectedItem.rarity]} · Lv.${inspectedItem.lv || 1}`
                                    : ''}
                                </span>
                              </div>
                            </div>
                            <button
                              type="button"
                              className="smClose"
                              aria-label="ปิด"
                              onClick={() => setInspectSlot(null)}
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                        <div className="smBody">
                          {inspectedItem ? (
                            <>
                              <div className="smBox isRow">
                                <span className="smListTitle">
                                  ⭐ คะแนน {gearScore(inspectedItem).toLocaleString('en')}
                                </span>
                              </div>
                              <div className="smList">
                                {STAT_META.map((m, idx) => {
                                  const val = Math.round(inspectedItem.stats?.[idx] || 0);
                                  if (val <= 0) return null;
                                  return (
                                    <div key={m.label} className="smListItem">
                                      <span className="smListTitle">
                                        {m.icon} {m.label}
                                      </span>
                                      <b className="smOk">+{val.toLocaleString('en')}</b>
                                    </div>
                                  );
                                })}
                              </div>
                              {inspectSlot === 'weapon' && (() => {
                                const inspCatMeta = WEAPON_CATEGORY_META[getGearWeaponCategory(inspectedItem)];
                                return (
                                  <div className="smNote">
                                    {inspCatMeta.icon} {inspCatMeta.label} ({renderSkillNumbers(inspCatMeta.perkBadge)}) ·{' '}
                                    {weaponProfile.isRanged ? 'ระยะไกล' : 'ประชิด'} · ชาร์จ:{' '}
                                    {weaponProfile.specialAttack.name} ({renderSkillNumbers(weaponProfile.specialAttack.desc)})
                                  </div>
                                );
                              })()}
                            </>
                          ) : (
                            <div className="smEmpty">ศิษย์จะสวมใส่อุปกรณ์ที่ดีกว่าให้อัตโนมัติ</div>
                          )}
                        </div>
                        <div className="smFoot">
                          <button
                            type="button"
                            className="smBtn isPri"
                            onClick={() => setInspectSlot(null)}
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
          )
        ) : tab === 'roster' && rosterSection === 'classes' ? (
          (() => {
            const safeLn = Math.max(0, Math.min(TOTAL_LINEAGE_COUNT - 1, codexLn));
            const lnDef = LN[safeLn];
            const lnHex = `#${(lnDef.c ?? 0xffd26a).toString(16).padStart(6, '0')}`;
            const lnInk = toLightInk(lnHex, '#111827');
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
              : { ok: false };
            const assignCost = assignRow
              ? engine.sect.getLineageSwitchCost(assignRow.d)
              : { scrolls: 0, gems: 0, es: 0 };
            const assignPreview =
              assignRow && !isSameAsCurrent
                ? engine.sect.previewDiscipleLineageSwitch(assignRow.v, safeLn)
                : null;
            const canAffordAssign = assignRow
              ? lineageScrolls >= assignCost.scrolls &&
                engine.gems >= assignCost.gems &&
                engine.sect.st.es >= assignCost.es
              : false;
            const needCraft =
              !!assignRow && !isSameAsCurrent && assignRow.d.ln >= 0 && lineageScrolls < assignCost.scrolls;
            const canCraftScroll =
              engine.gems >= LINEAGE_SCROLL_CRAFT_COST.gems &&
              engine.sect.st.es >= LINEAGE_SCROLL_CRAFT_COST.es;
            const growthWeights = [0.14, 1, 0.85, 0.9, 1];
            const topGrowthSet = new Set(
              lnDef.g
                .map((val, idx) => ({ idx, score: val * growthWeights[idx] }))
                .sort((a, b) => b.score - a.score)
                .slice(0, 2)
                .map((x) => x.idx)
            );
            const activeCharSkinId = getActiveCharSkin(skins, safeLn)?.id ?? '';
            const activeWpnSkinId = getActiveWeaponSkin(skins, safeLn)?.id;
            const assignName = assignRow ? assignRow.d.name || `ศิษย์ #${assignRow.id}` : '';
            const assignRowStats = assignRow ? engine.sect.getEffectiveStats(assignRow.d, skins) : null;

            const newLnDef = LN[12];
            const filteredLineages = LN.map((item, idx) => ({ item, idx })).filter(
              ({ idx }) => codexRoleFilter === 'all' || getCodexRoleCategory(idx) === codexRoleFilter
            );

            if (!codexDetailOpen) {
              return (
                <>
                  <div className="smBody isCodexListBody">
                  {renderRosterSectionSwitch()}

                  <div className="lnCodexToolbar">
                    <div className="smSeg" role="tablist" aria-label="กรองบทบาทสายอาชีพ">
                      {CODEX_ROLE_FILTERS.map((rf) => (
                        <button
                          key={rf.id}
                          type="button"
                          role="tab"
                          aria-selected={codexRoleFilter === rf.id}
                          className={codexRoleFilter === rf.id ? 'on' : ''}
                          onClick={() => setCodexRoleFilter(rf.id)}
                        >
                          {rf.label}
                        </button>
                      ))}
                    </div>
                    <div className="smBarGroup">
                      <button
                        type="button"
                        className="smBtn isXs"
                        title="สลับรูปลักษณ์ ชาย/หญิง บนการ์ดสายอาชีพ"
                        onClick={() => setCodexGender((g) => (g === 0 ? 1 : 0))}
                      >
                        {codexGender === 0 ? '👨 ชาย' : '👩 หญิง'}
                      </button>
                      {lv5Rows.length > 0 && (
                        <select
                          className="smSelect lnTargetSelect"
                          aria-label="เลือกศิษย์ที่ต้องการเปลี่ยนสาย"
                          value={assignRow?.vsIdx ?? ''}
                          onChange={(e) => setCodexAssignVsIdx(Number(e.target.value))}
                        >
                          {lv5Rows.map((r) => (
                            <option key={r.vsIdx} value={r.vsIdx}>
                              {r.d.name || `#${r.id}`} (Lv.{r.d.lv}·
                              {r.d.ln >= 0 ? LN[r.d.ln].n.replace('สาย', '') : 'ใหม่'})
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>

                  {newLnDef && (
                    <button
                      type="button"
                      className="lnNewBanner"
                      onClick={() => {
                        setCodexLn(12);
                        setCodexView('overview');
                        setCodexDetailOpen(true);
                      }}
                    >
                      <div className="lnNewBannerPortrait" aria-hidden="true">
                        <CharacterPortrait
                          kind="disciple"
                          ln={12}
                          gender={codexGender}
                          accentColor="#34e86a"
                          alt={newLnDef.n}
                        />
                      </div>
                      <div className="lnNewBannerBody">
                        <span className="smNewBadge">✨ ใหม่</span>
                        <span className="lnNewBannerTitle">
                          {newLnDef.i} {newLnDef.n}
                        </span>
                        <span className="lnNewBannerDesc">
                          · {newLnDef.role} · แปลงร่างยักษ์ 1.52× ทุบปฐพีสะเทือนสมรภูมิ
                        </span>
                      </div>
                      <span className="lnNewBannerCta">ดู ›</span>
                    </button>
                  )}

                  <div className="lnCodexGrid" role="list" aria-label="รายการสายอาชีพทั้งหมด">
                    {filteredLineages.map(({ item, idx }) => {
                      const itemHex = `#${(item.c ?? 0xffd26a).toString(16).padStart(6, '0')}`;
                      const itemInk = toLightInk(itemHex, '#111827');
                      const cnt = countByLn[idx] ?? 0;
                      const cats = getAllowedWeaponCategories(idx).map((c) => WEAPON_CATEGORY_META[c]);
                      const itemScaling = getLineageSkillScaling(idx);
                      const itemSkills = getLineageSkills(idx);
                      const ultSk = itemSkills.find((s) => s.slot === 'ult') ?? itemSkills[itemSkills.length - 1];
                      const top2 = item.g
                        .map((val, gIdx) => ({ gIdx, val, score: val * growthWeights[gIdx] }))
                        .sort((a, b) => b.score - a.score)
                        .slice(0, 2);
                      const isNewClass = idx === 12;
                      const openClass = () => {
                        setCodexLn(idx);
                        setCodexView('overview');
                        setCodexDetailOpen(true);
                      };
                      return (
                        <button
                          key={item.n}
                          type="button"
                          role="listitem"
                          className={`lnCodexCard${idx === safeLn ? ' isCur' : ''}${
                            isNewClass ? ' isNewClass' : ''
                          }`}
                          style={{ '--ln-col': itemHex, '--ln-ink': itemInk } as CSSProperties}
                          onClick={openClass}
                        >
                          <div className="lnCodexThumb" aria-hidden="true">
                            <CharacterPortrait
                              kind="disciple"
                              ln={idx}
                              gender={codexGender}
                              accentColor={itemHex}
                              alt={item.n}
                            />
                          </div>
                          <div className="lnCodexMain">
                            <div className="lnCodexHead">
                              <span className="lnCodexName">
                                <span aria-hidden="true">{item.i}</span> {item.n}
                              </span>
                              {isNewClass && <span className="smNewBadge isCompact">ใหม่</span>}
                              {cnt > 0 && <span className="lnCodexCount">×{cnt}</span>}
                            </div>
                            <div className="lnCodexMeta">
                              <span>{item.role}</span>
                              <span aria-hidden="true">·</span>
                              <span>{cats.map((m) => `${m.icon} ${m.shortLabel}`).join('/')}</span>
                              <span aria-hidden="true">·</span>
                              <span>{itemScaling.shortBadge}</span>
                            </div>
                            <div className="lnCodexFoot">
                              <span className="lnCodexUlt">
                                {ultSk ? `🔥 ${ultSk.name}` : ''}
                              </span>
                              <span className="lnCodexStats">
                                {top2.map((t) => `+${t.val}${STAT_META[t.gIdx].icon}`).join(' ')}
                                <span className="smChev" aria-hidden="true">›</span>
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="smFoot isSpread">
                  <span className="smMuted">📜 คัมภีร์ {lineageScrolls} · แตะการ์ดสายอาชีพเพื่อดู 3D และทักษะ</span>
                  <button type="button" className="smBtn isFit" onClick={onClose}>
                    ปิด
                  </button>
                </div>
                </>
              );
            }

            return (
              <>
                <div className={`smBody isCodexDetailBody isCodex-${codexView}`}>
                  <div className="smBar">
                    <div className="smBarGroup">
                      <button
                        type="button"
                        className="smBtn isXs"
                        onClick={() => {
                          setPreviewSkinId(null);
                          setCodexDetailOpen(false);
                        }}
                      >
                        ← สายอาชีพ
                      </button>
                      <div className="smSeg" role="tablist" aria-label="มุมมองสายอาชีพ">
                        <button
                          type="button"
                          role="tab"
                          aria-selected={codexView === 'overview'}
                          className={codexView === 'overview' ? 'on' : ''}
                          onClick={() => setCodexView('overview')}
                        >
                          ภาพรวม
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={codexView === 'skills'}
                          className={codexView === 'skills' ? 'on' : ''}
                          onClick={() => setCodexView('skills')}
                        >
                          ทักษะ
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={codexView === 'skins'}
                          className={codexView === 'skins' ? 'on' : ''}
                          onClick={() => setCodexView('skins')}
                        >
                          สกิน
                        </button>
                      </div>
                    </div>
                    <div className="smBarGroup">
                      <button
                        type="button"
                        className="smBtn isSq"
                        aria-label="สายก่อนหน้า"
                        onClick={() => {
                          setPreviewSkinId(null);
                          setCodexLn((safeLn + LN.length - 1) % LN.length);
                        }}
                      >
                        ‹
                      </button>
                      <button
                        type="button"
                        className="smBtn isSq"
                        aria-label="สายถัดไป"
                        onClick={() => {
                          setPreviewSkinId(null);
                          setCodexLn((safeLn + 1) % LN.length);
                        }}
                      >
                        ›
                      </button>
                    </div>
                  </div>

                  <div className="lnQuickStrip" role="tablist" aria-label="เลือกดูสายอาชีพด่วน">
                    {LN.map((item, idx) => {
                      const colHex = `#${(item.c ?? 0xffd26a).toString(16).padStart(6, '0')}`;
                      return (
                        <button
                          key={item.n}
                          type="button"
                          role="tab"
                          aria-selected={idx === safeLn}
                          className={`lnQuickBtn${idx === safeLn ? ' isCur' : ''}${idx === 12 ? ' isNew' : ''}`}
                          style={{ '--ln-col': colHex } as CSSProperties}
                          title={`${item.n}${idx === 12 ? ' (สายอาชีพใหม่)' : ''}`}
                          onClick={() => {
                            setPreviewSkinId(null);
                            setCodexLn(idx);
                          }}
                        >
                          <span aria-hidden="true">{item.i}</span>
                          {idx === 12 && <span className="lnQuickNew">ใหม่</span>}
                        </button>
                      );
                    })}
                  </div>

                  {(() => {
                    const rawDesc = LND[safeLn] ?? '';
                    const cleanDesc = rawDesc.replace(/^[^:：]+[:：]\s*/, '') || rawDesc;
                    const activeWpnDef = getActiveWeaponSkin(skins, safeLn);
                    const allowedLabelText = allowedCats
                      .map((c) => `${WEAPON_CATEGORY_META[c].icon} ${WEAPON_CATEGORY_META[c].label}`)
                      .join(' / ');
                    const allowedShortText = allowedCats
                      .map((c) => WEAPON_CATEGORY_META[c].shortLabel)
                      .join('/');

                    if (codexView === 'overview') {
                      return (
                        <>
                          <div
                            className={`lnHeroShowcase${safeLn === 12 ? ' isNewClass' : ''}`}
                            style={{ '--sm-acc': lnHex } as CSSProperties}
                          >
                            <div className="smHeroMedia lnHeroMedia">
                              <HeroPreviewCenter
                                gender={codexGender}
                                onToggleGender={() => setCodexGender((g) => (g === 0 ? 1 : 0))}
                                onRotateYaw={(delta) => setHeroYaw((y) => (y + delta + 360) % 360)}
                              >
                                <SkinArtwork
                                  kind="char"
                                  skinId={activeCharSkinId}
                                  ln={safeLn}
                                  partnerSkinId={activeWpnSkinId}
                                  gender={codexGender}
                                  fullBody
                                  yawDeg={heroYaw}
                                />
                              </HeroPreviewCenter>
                            </div>
                            <div className="lnHeroInfo">
                              <div className="lnHeroKicker">
                                <span>{lnDef.role}</span>
                                <span aria-hidden="true">·</span>
                                <span>{allowedShortText}</span>
                                <span aria-hidden="true">·</span>
                                <span>{scaling.badge}</span>
                              </div>
                              <h3 className="lnHeroTitle">
                                <span aria-hidden="true">{lnDef.i}</span>
                                <span className="lnHeroTitleText">{lnDef.n}</span>
                                {safeLn === 12 && <span className="smNewBadge isCompact">✨ ใหม่</span>}
                              </h3>
                              <div className="lnHeroDesc" title={rawDesc}>
                                {cleanDesc}
                              </div>
                              <div className="lnHeroSubRow">
                                <div className="lnHeroSubMeta" title={`อาวุธตรงสาย: ${allowedLabelText}`}>
                                  <span>อาวุธ: {allowedLabelText}</span>
                                  <span aria-hidden="true">·</span>
                                  <span>ศิษย์ {countByLn[safeLn] ?? 0} คน</span>
                                </div>
                                {lv5Rows.length > 0 && (
                                  <select
                                    className="smSelect lnHeroSelect"
                                    aria-label="เลือกศิษย์เป้าหมาย"
                                    value={assignRow?.vsIdx ?? ''}
                                    onChange={(e) => setCodexAssignVsIdx(Number(e.target.value))}
                                  >
                                    {lv5Rows.map((r) => (
                                      <option key={r.vsIdx} value={r.vsIdx}>
                                        {r.d.name || `#${r.id}`} (Lv.{r.d.lv}·
                                        {r.d.ln >= 0 ? LN[r.d.ln].n.replace('สาย', '') : 'ใหม่'})
                                      </option>
                                    ))}
                                  </select>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="lnGrowthPanel" style={{ '--ln-col': lnHex, '--ln-ink': lnInk } as CSSProperties}>
                            {STAT_META.map((m, idx) => {
                              const val = lnDef.g[idx] ?? 0;
                              const pctBar = Math.max(12, Math.min(100, Math.round((val / CODEX_GROWTH_MAX[idx]) * 100)));
                              const isTop = topGrowthSet.has(idx);
                              return (
                                <div key={m.label} className={`lnGrowthCell${isTop ? ' isTop' : ''}`}>
                                  <div className="lnGrowthHead">
                                    <span className="lnGrowthLbl">
                                      {m.icon} {m.label}
                                    </span>
                                    <b className="lnGrowthVal">+{val}</b>
                                  </div>
                                  <div className="lnGrowthTrack" aria-hidden="true">
                                    <i className="lnGrowthFill" style={{ width: `${pctBar}%` }} />
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          <div className="lnOverviewSkills" aria-label="สรุปทักษะประจำสาย">
                            {skills.map((sk) => {
                              const isPassive = sk.slot === 'passive';
                              const isUlt = sk.slot === 'ult';
                              const variantCls = isPassive ? ' isPassive' : isUlt ? ' isUlt' : '';
                              const shortSlot = isPassive ? 'ติดตัว' : isUlt ? 'ไม้ตาย' : `สกิล ${sk.badge}`;
                              return (
                                <button
                                  key={sk.slot}
                                  type="button"
                                  className={`lnOverviewSkillCard${variantCls}`}
                                  onClick={() => setCodexView('skills')}
                                  title={`${sk.name} — แตะเพื่อดูรายละเอียดทักษะทั้งหมด`}
                                >
                                  <div className="lnOverviewSkillTop">
                                    <span className="lnOverviewSkillIcon" aria-hidden="true">
                                      {sk.icon}
                                    </span>
                                    <span className={`smSkillBadge${variantCls}`}>{shortSlot}</span>
                                  </div>
                                  <div className="lnOverviewSkillName">{sk.name}</div>
                                  <div className="lnOverviewSkillDesc">{renderSkillNumbers(sk.desc)}</div>
                                  <div className="lnOverviewSkillMeta">
                                    {!isPassive && sk.mul > 0 && <span>⚔️ {Math.round(sk.mul * 100)}%</span>}
                                    {sk.cd > 0 ? <span>⏱️ {sk.cd}วิ</span> : isPassive ? <span>✦ ทำงานตลอด</span> : null}
                                  </div>
                                </button>
                              );
                            })}
                          </div>

                          <div className="smNote lnDetailNote">
                            {assignPreview ? (
                              <>
                                ➡️ {assignName}: CP{' '}
                                <span className="skNum isBuff">{fmtCompact(assignPreview.cp)}</span> · สกิล{' '}
                                <span className="skNum isDmg">{fmtCompact(assignPreview.skillPower)}</span>
                                {assignPreview.stashesWeapon ? ' · เปลี่ยนอาวุธตรงสาย' : ''}
                              </>
                            ) : (
                              <>
                                สูตรสกิล: {renderSkillNumbers(scaling.formulaText)} · มีศิษย์{' '}
                                <span className="skNum isTime">{countByLn[safeLn] ?? 0}</span> คน
                              </>
                            )}
                          </div>
                        </>
                      );
                    }

                    if (codexView === 'skills') {
                      const getCodexEstDmg = (sk: (typeof skills)[number]) =>
                        sk.slot !== 'passive' && assignPreview
                          ? Math.round(assignPreview.skillPower * sk.mul)
                          : sk.slot !== 'passive' && assignRow && isSameAsCurrent && assignRowStats
                          ? Math.round(
                              engine.sect.getSkillPowerStat(assignRow.d, assignRowStats) * sk.mul
                            )
                          : null;
                      return (
                        <>
                          <div
                            className="lnSkillClassBar"
                            style={{ '--ln-col': lnHex, '--ln-ink': lnInk } as CSSProperties}
                          >
                            <span className="lnSkillClassTitle">
                              <span aria-hidden="true">{lnDef.i}</span> {lnDef.n}
                              <span className="lnSkillClassRole">· {lnDef.role}</span>
                            </span>
                            <span className="lnSkillClassFormula">
                              {allowedShortText} · {renderSkillNumbers(scaling.formulaText)}
                            </span>
                          </div>
                          <SkillLegendBar />
                          <div
                            className={`lnCodexSkillGrid${skills.length > 4 ? ' hasOddTop' : ''}`}
                          >
                            {skills.map((sk) =>
                              renderLineageSkillCard(sk, {
                                unlocked: true,
                                estDmg: getCodexEstDmg(sk),
                              })
                            )}
                          </div>
                        </>
                      );
                    }

                    return (
                      <>
                        <div
                          className={`lnHeroShowcase${safeLn === 12 ? ' isNewClass' : ''}`}
                          style={{ '--sm-acc': lnHex } as CSSProperties}
                        >
                          <div className="smHeroMedia lnHeroMedia">
                            <HeroPreviewCenter
                              gender={codexGender}
                              onToggleGender={() => setCodexGender((g) => (g === 0 ? 1 : 0))}
                              onRotateYaw={(delta) => setHeroYaw((y) => (y + delta + 360) % 360)}
                            >
                              <SkinArtwork
                                kind="char"
                                skinId={activeCharSkinId}
                                ln={safeLn}
                                partnerSkinId={previewSkinId ?? activeWpnSkinId}
                                gender={codexGender}
                                fullBody
                                yawDeg={heroYaw}
                              />
                            </HeroPreviewCenter>
                          </div>
                          <div className="lnHeroInfo">
                            <div className="lnHeroKicker">
                              <span>{lnDef.role}</span>
                              <span aria-hidden="true">·</span>
                              <span>{allowedShortText}</span>
                              <span aria-hidden="true">·</span>
                              <span>สกินอาวุธประจำสาย</span>
                            </div>
                            <h3 className="lnHeroTitle">
                              <span aria-hidden="true">{lnDef.i}</span>
                              <span className="lnHeroTitleText">{lnDef.n}</span>
                              {safeLn === 12 && <span className="smNewBadge isCompact">✨ ใหม่</span>}
                            </h3>
                            <div className="lnHeroDesc">
                              สกินที่สวมใส่จะมีผลกับศิษย์ทั้ง{lnDef.n} ({countByLn[safeLn] ?? 0} คน) · แตะการ์ดด้านล่างเพื่อลองสวมบนโมเดล 3D
                            </div>
                            <div className="lnHeroSubRow">
                              <div className="lnHeroSubMeta">
                                <span>กำลังใส่: {activeWpnDef?.name ?? 'ดั้งเดิม'}</span>
                                <span aria-hidden="true">·</span>
                                <span>อาวุธ: {allowedShortText}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                        <SkinGalleryPanel
                          compact
                          engine={engine}
                          lineageIdx={safeLn}
                          previewSkinId={previewSkinId}
                          onSelectPreviewSkin={setPreviewSkinId}
                          onOpenGacha={(ln) => {
                            if (ln !== undefined) setSkinFocusLn(ln);
                            setSkinResetTick((n) => n + 1);
                            setTab('gacha');
                          }}
                          onRefresh={() => {
                            setTick((t) => t + 1);
                            onRefresh?.();
                          }}
                        />
                      </>
                    );
                  })()}
                </div>

                <div className="smFoot">
                  <button
                    type="button"
                    className="smBtn isInfoSoft"
                    onClick={() =>
                      setCodexView((prev) => (prev === 'skins' ? 'overview' : 'skins'))
                    }
                  >
                    {codexView === 'skins' ? '📋 ภาพรวมสาย' : '🎨 สกินสายนี้'}
                  </button>
                  {lv5Rows.length === 0 ? (
                    <button type="button" className="smBtn isPri" disabled>
                      ฝึกถึง Lv.5 ก่อน
                    </button>
                  ) : needCraft ? (
                    <button
                      type="button"
                      className="smBtn isPri"
                      disabled={!canCraftScroll}
                      onClick={() => setConfirmCraftScrollOpen(true)}
                    >
                      📜 แลกยันต์เปลี่ยนสาย ({LINEAGE_SCROLL_CRAFT_COST.gems}🪙+{LINEAGE_SCROLL_CRAFT_COST.es}🔮)
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="smBtn isPri"
                      disabled={!assignRow || isSameAsCurrent || !assignCheck.ok || !canAffordAssign}
                      onClick={() => {
                        if (!assignRow) return;
                        if (engine.changeDiscipleLineage(assignRow.vsIdx, safeLn)) {
                          setSelectedVsIdx(assignRow.vsIdx);
                          setTick((t) => t + 1);
                          onRefresh?.();
                        }
                      }}
                    >
                      {isSameAsCurrent
                        ? '✓ ใช้สายนี้อยู่แล้ว'
                        : assignRow && assignRow.d.ln < 0
                        ? `ใช้สายนี้ (ฟรี)`
                        : `เปลี่ยนสาย (${assignCost.scrolls}📜)`}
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
          <GachaWorkspace
            engine={engine}
            initialFocusLn={skinFocusLn}
            resetTick={skinResetTick}
            onOpenQuests={onOpenQuests}
            onRefresh={() => {
              setTick((t) => t + 1);
              onRefresh?.();
            }}
          />
        )}

        {confirmDismissVsIdx !== null && (() => {
          const targetRow = sortedRows.find((r) => r.vsIdx === confirmDismissVsIdx);
          if (!targetRow) return null;
          const td = targetRow.d;
          const tName = td.name || `ศิษย์ #${targetRow.id}`;
          const tGrade = DISCIPLE_GRADE_META[(td.r ?? 0) as DiscipleGrade] ?? DISCIPLE_GRADE_META[0];
          const tGradeInk = toLightInk(tGrade.color, '#475569');
          const tLn = td.ln >= 0 ? LN[td.ln] : null;
          const tTcInk = toLightInk(TH[Math.min(4, td.t || 0)] || TH[0], '#2a1d0f');
          return (
            <div className="smSheetBackdrop" onClick={() => setConfirmDismissVsIdx(null)}>
              <div className="smSheet" onClick={(e) => e.stopPropagation()}>
                <div className="smHead">
                  <div className="smHeadRow">
                    <h3 className="smTitle">🚪 ยืนยันปลดศิษย์</h3>
                    <button
                      type="button"
                      className="smClose"
                      aria-label="ปิด"
                      onClick={() => setConfirmDismissVsIdx(null)}
                    >
                      ✕
                    </button>
                  </div>
                </div>
                <div className="smBody">
                  <div className="smBox isRow">
                    <div className="smBarGroup">
                      <CharacterPortrait
                        kind="disciple"
                        disciple={td}
                        vsIdx={targetRow.vsIdx}
                        ln={td.ln}
                        accentColor={tTcInk}
                        alt={tName}
                        className="smRowAvatar"
                      />
                      <div className="smListMain">
                        <div className="smListTitle" style={{ color: tTcInk }}>
                          Lv.{td.lv} {tName}
                        </div>
                        <div className="smListSub">
                          <span style={{ color: tGradeInk, fontWeight: 700 }}>
                            {tGrade.icon} {tGrade.name}
                          </span>
                          {' · '}
                          {tLn ? `${tLn.i} ${tLn.n}` : '🥋 ศิษย์ฝึกหัด'}
                        </div>
                      </div>
                    </div>
                    <span className="smAccent">💥 {fmtCompact(targetRow.cp)}</span>
                  </div>
                  <div className="smNote smLack">
                    ⚠️ ศิษย์คนนี้จะออกจากสำนักถาวร และอุปกรณ์สวมใส่ที่ไม่ใช่ชุดเริ่มต้นจะถูกส่งคืนเข้าคลัง (หากคลังเต็มจะขายเป็นเหรียญอัตโนมัติ)
                  </div>
                </div>
                <div className="smFoot">
                  <button
                    type="button"
                    className="smBtn"
                    onClick={() => setConfirmDismissVsIdx(null)}
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="button"
                    className="smBtn isDangerSolid"
                    onClick={() => {
                      const dismissedIdx = targetRow.vsIdx;
                      if (engine.dismissDisciple(dismissedIdx)) {
                        if (selectedVsIdx === dismissedIdx) {
                          setRosterDetailOpen(false);
                          setSelectedVsIdx(null);
                        } else if (selectedVsIdx !== null && selectedVsIdx > dismissedIdx) {
                          setSelectedVsIdx(selectedVsIdx - 1);
                        }
                        setConfirmDismissVsIdx(null);
                        setTick((t) => t + 1);
                        onRefresh?.();
                      } else {
                        setConfirmDismissVsIdx(null);
                      }
                    }}
                  >
                    🚪 ยืนยันปลดศิษย์
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {confirmCraftScrollOpen && (() => {
          const curGems = Math.floor(engine.gems);
          const curEs = Math.floor(engine.sect.st.es);
          const curScrolls = engine.sect.getLineageScrolls();
          const canConfirm =
            curGems >= LINEAGE_SCROLL_CRAFT_COST.gems && curEs >= LINEAGE_SCROLL_CRAFT_COST.es;
          return (
            <div className="smSheetBackdrop" onClick={() => setConfirmCraftScrollOpen(false)}>
              <div className="smSheet" onClick={(e) => e.stopPropagation()}>
                <div className="smHead">
                  <div className="smHeadRow">
                    <h3 className="smTitle">📜 ยืนยันแลกยันต์เปลี่ยนสาย</h3>
                    <button
                      type="button"
                      className="smClose"
                      aria-label="ปิด"
                      onClick={() => setConfirmCraftScrollOpen(false)}
                    >
                      ✕
                    </button>
                  </div>
                </div>
                <div className="smBody">
                  <div className="smBox isReady isRow">
                    <div className="smListMain">
                      <div className="smListTitle">📜 ยันต์เปลี่ยนสาย ×1</div>
                      <div className="smListSub">
                        มีอยู่ {curScrolls.toLocaleString('en')} → {(curScrolls + 1).toLocaleString('en')} ใบ (ใช้เปลี่ยนสายศิษย์ที่เคยเลือกสายแล้ว)
                      </div>
                    </div>
                  </div>
                  <div className="smStats is2">
                    <div className="smStat">
                      <span>🪙 ใช้เหรียญ</span>
                      <b className={curGems >= LINEAGE_SCROLL_CRAFT_COST.gems ? 'smOk' : 'smLack'}>
                        {LINEAGE_SCROLL_CRAFT_COST.gems.toLocaleString('en')} (เหลือ{' '}
                        {Math.max(0, curGems - LINEAGE_SCROLL_CRAFT_COST.gems).toLocaleString('en')})
                      </b>
                    </div>
                    <div className="smStat">
                      <span>🔮 ใช้แก่นอสูร</span>
                      <b className={curEs >= LINEAGE_SCROLL_CRAFT_COST.es ? 'smOk' : 'smLack'}>
                        {LINEAGE_SCROLL_CRAFT_COST.es.toLocaleString('en')} (เหลือ{' '}
                        {Math.max(0, curEs - LINEAGE_SCROLL_CRAFT_COST.es).toLocaleString('en')})
                      </b>
                    </div>
                  </div>
                </div>
                <div className="smFoot">
                  <button
                    type="button"
                    className="smBtn"
                    onClick={() => setConfirmCraftScrollOpen(false)}
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="button"
                    className="smBtn isPri"
                    disabled={!canConfirm}
                    onClick={() => {
                      if (engine.craftLineageScroll()) {
                        setTick((t) => t + 1);
                        onRefresh?.();
                      }
                      setConfirmCraftScrollOpen(false);
                    }}
                  >
                    ✓ ยืนยันแลก
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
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
  4: { n: '📦 หอคลังแปรรูป', d: 'จุคลัง +25 · ช่องแปรรูป' },
  35: { n: '🌱 โรงปลูกผัก', d: 'ปลูกผัก & ผลิตเหรียญ' },
  36: { n: '🏪 ตลาดร้านค้า', d: 'ขายสินค้า +8% ราคา/ขั้น' },
  37: { n: '⚗️ หอปรุงโอสถ', d: 'ลดค่ายา & เพิ่ม EXP' },
  38: { n: '🔨 โรงหลอมอาวุธ', d: 'ATK/DEF & โอกาสตีบวก' },
  39: { n: '🏥 เรือนหมอเทวดา', d: 'ฟื้น HP บาดเจ็บไวขึ้น' },
};

export function BuildingsModal({ engine, onClose, onRefresh }: BuildingsModalProps) {
  const [queueSheetOpen, setQueueSheetOpen] = useState(false);
  const autoBuild = !!engine.sect.st.au[2];
  const queue = engine.sect.getBuildQueue();
  const activeBuild = engine.world.getActiveBuildProgress();
  const houseStats = engine.sect.getPersonalHouseStats();

  const gems = Math.floor(engine.gems);
  const stage = engine.world.stage;
  const sectLv = engine.sect.getSectLevelBuffs().lv;
  const reqSectLv = getIslandExpandReqSectLv(stage);
  const sectLvOk = reqSectLv === null || sectLv >= reqSectLv;
  const expandCost = COST[stage];
  const expandEsNeed = 3 * (stage + 1);
  const canExpand =
    !!expandCost &&
    sectLvOk &&
    engine.world.wood >= expandCost[0] &&
    engine.world.stone >= expandCost[1] &&
    engine.world.dirt >= expandCost[2] &&
    engine.world.water >= expandCost[3] &&
    engine.gems >= expandCost[4] &&
    engine.sect.st.es >= expandEsNeed;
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

  const runningOffset: Record<number, number> = {};
  const queueItems = queue.map((qt, idx) => {
    const baseLv = engine.sect.BL(qt) + (activeBuild?.t === qt ? 1 : 0);
    runningOffset[qt] = (runningOffset[qt] || 0) + 1;
    const fullName = NB_META[qt]?.n || 'อาคาร';
    return {
      t: qt,
      idx,
      targetLv: baseLv + runningOffset[qt],
      shortName: fullName.replace(/^[^\s]+\s+/, ''),
      icon: fullName.split(' ')[0] || '🏗',
    };
  });

  return (
    <div className="ov" onClick={onClose}>
      <div className="smCard isWide" onClick={(e) => e.stopPropagation()}>
        <div className="smHead">
          <div className="smHeadRow">
            <div className="smHeadLeft">
              <h2 className="smTitle">ตึกสำนัก</h2>
              <span className="smMeta">
                เรือนศิษย์ {houseStats.count}
                {engine.sect.crf() > 0.005 ? ` · ไว ×${(1 + engine.sect.crf()).toFixed(2)}` : ''}
              </span>
            </div>
            <div className="smHeadRight">
              <button
                type="button"
                className={`smBtn isXs${autoBuild ? ' isOk' : ''}`}
                onClick={() => {
                  engine.toggleAuto(2);
                  onRefresh();
                }}
              >
                อัตโนมัติ: {autoBuild ? 'เปิด' : 'ปิด'}
              </button>
              <button type="button" className="smClose" aria-label="ปิด" onClick={onClose}>
                ✕
              </button>
            </div>
          </div>
        </div>

        <div className="smBody">
          {(activeBuild || queueItems.length > 0) && (
            <div className="smBox">
              {activeBuild && (
                <>
                  <div className="smListTop">
                    <span className="smListTitle">
                      🔨 {activeBuild.upgrade ? 'อัป' : 'สร้าง'} {activeBuild.title}
                    </span>
                    <span className="smAccent">
                      {activeBuild.pct}% · {Math.max(1, Math.ceil(activeBuild.remSec))}วิ
                    </span>
                  </div>
                  <div className="smProg">
                    <i className="isOk" style={{ width: `${Math.max(4, activeBuild.pct)}%` }} />
                  </div>
                </>
              )}
              {queueItems.length > 0 && (
                <div className="smChipRow">
                  <span className="smMuted">คิว:</span>
                  {queueItems.slice(0, 4).map((q) => (
                    <button
                      key={`${q.t}_${q.idx}`}
                      type="button"
                      className="smChipBtn"
                      title="นำออกจากคิว"
                      onClick={() => {
                        engine.removeBuildQueueAt(q.idx);
                        onRefresh();
                      }}
                    >
                      {q.icon} {q.shortName} {q.targetLv} ✕
                    </button>
                  ))}
                  {queueItems.length > 4 && (
                    <button
                      type="button"
                      className="smChipBtn"
                      onClick={() => setQueueSheetOpen(true)}
                    >
                      +{queueItems.length - 4}
                    </button>
                  )}
                  <button
                    type="button"
                    className="smChipBtn isDanger"
                    onClick={() => {
                      engine.clearBuildQueue();
                      onRefresh();
                    }}
                  >
                    ล้าง
                  </button>
                </div>
              )}
            </div>
          )}

          <div className={`smBox isRow${canExpand ? ' isReady' : ''}`}>
            <div className="smListMain">
              <div className="smListTitle">🏝️ เกาะขั้น {stage + 1}/5</div>
              {expandCost ? (
                <div className="smCosts">
                  <span className={sectLvOk ? 'smOk' : 'smLack'}>
                    🏯 Lv.{sectLv}/{reqSectLv}
                  </span>
                  {expReqs.map((r) => (
                    <span key={r.ic} className={r.have >= r.need ? 'smOk' : 'smLack'}>
                      {r.ic}{r.have}/{r.need}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="smOk">ขยายเกาะครบทุกขั้นแล้ว</span>
              )}
            </div>
            {expandCost && (
              <button
                type="button"
                className={`smBtn isXs${canExpand ? ' isPri' : ''}`}
                disabled={!canExpand}
                onClick={() => {
                  engine.expandIsland();
                  onRefresh();
                }}
              >
                {!sectLvOk ? `🔒 Lv.${reqSectLv}` : 'ขยายเกาะ'}
              </button>
            )}
          </div>

          <div className="smList">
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
              const meta = NB_META[t];
              return (
                <div key={t} className={`smListItem${canUp && !isBuildingThis ? ' isReady' : ''}`}>
                  <div className="smListMain">
                    <div className="smListTop">
                      <span className="smListTitle">
                        {meta.n} <span className="smAccent">Lv.{lv}</span>{' '}
                        <span className="smMuted">· {meta.d}</span>
                      </span>
                      {isBuildingThis ? (
                        <span className="smAccent">{activeBuild!.pct}%</span>
                      ) : qPositions.length > 0 ? (
                        <span className="smInfo">คิว #{qPositions.join(',')}</span>
                      ) : null}
                    </div>
                    {isBuildingThis && (
                      <div className="smProg">
                        <i className="isOk" style={{ width: `${Math.max(4, activeBuild!.pct)}%` }} />
                      </div>
                    )}
                    <div className="smCosts">
                      {lockInfo.isMax ? (
                        <span className="smOk">สูงสุดแล้ว</span>
                      ) : (
                        <>
                          <span className={gems >= o.c ? 'smOk' : 'smLack'}>🪙{o.c}</span>
                          {o.m.map(([k, q]) => {
                            const have = Math.floor(engine.sect.hv(k));
                            return (
                              <span key={k} className={have >= q ? 'smOk' : 'smLack'}>
                                {NBIC[k]}{have}/{q}
                              </span>
                            );
                          })}
                        </>
                      )}
                    </div>
                  </div>
                  <div className="smListActs">
                    {lockInfo.isMax ? (
                      <span className="smOk">MAX</span>
                    ) : lockInfo.locked ? (
                      <span className="smMuted">🔒 Lv.{lockInfo.reqSectLv}</span>
                    ) : (
                      <>
                        {!isBuildingThis && !activeBuild && canUp && (
                          <button
                            type="button"
                            className="smBtn isXs isPri"
                            onClick={() => {
                              engine.startBuildNow(t);
                              onRefresh();
                            }}
                          >
                            {lv === 0 ? 'สร้าง' : 'อัป'}
                          </button>
                        )}
                        {!queueLockInfo.isMax && !queueLockInfo.locked && (
                          <button
                            type="button"
                            className="smBtn isXs isInfo"
                            onClick={() => {
                              engine.enqueueBuildGoal(t);
                              onRefresh();
                            }}
                          >
                            +คิว
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="smFoot isSpread">
          <span className="smMuted">
            อาคาร {NB_ORDER.length} หลัง · คิว {queueItems.length}
          </span>
          <button type="button" className="smBtn isFit" onClick={onClose}>
            ปิด
          </button>
        </div>

        {queueSheetOpen && queueItems.length > 0 && (
          <div className="smSheetBackdrop" onClick={() => setQueueSheetOpen(false)}>
            <div className="smSheet" onClick={(e) => e.stopPropagation()}>
              <div className="smHead">
                <div className="smHeadRow">
                  <h3 className="smTitle">คิวก่อสร้าง ({queueItems.length})</h3>
                  <button
                    type="button"
                    className="smClose"
                    aria-label="ปิด"
                    onClick={() => setQueueSheetOpen(false)}
                  >
                    ✕
                  </button>
                </div>
              </div>
              <div className="smBody">
                <div className="smList">
                  {queueItems.slice(0, 12).map((q) => (
                    <div key={`${q.t}_${q.idx}`} className="smListItem">
                      <span className="smListTitle">
                        #{q.idx + 1} · {q.icon} {q.shortName} Lv.{q.targetLv}
                      </span>
                      <button
                        type="button"
                        className="smBtn isSq isDanger"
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
              </div>
              <div className="smFoot">
                <button
                  type="button"
                  className="smBtn isDanger"
                  onClick={() => {
                    engine.clearBuildQueue();
                    setQueueSheetOpen(false);
                    onRefresh();
                  }}
                >
                  ล้างทั้งหมด
                </button>
                <button type="button" className="smBtn" onClick={() => setQueueSheetOpen(false)}>
                  ปิด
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

export function MasterDetailModal({ engine, eraText, onClose }: MasterDetailModalProps) {
  const mm = engine.sect.getMasterMeta();
  const st = engine.sect.st;
  const elites = engine.sect.el_();
  const combatCount = elites.filter((v) => v.sx && v.sx.ln >= 0).length;
  const stewardCount = elites.filter((v) => v.sx && v.sx.ln === 5).length;
  const apprenticeCount = elites.filter((v) => v.sx && v.sx.ln < 0).length;
  const sectBuildBonusPct = Math.max(0, Math.round(engine.sect.crf() * 100));
  const totalBossKills = (st.k || []).reduce((sum, n) => sum + (n || 0), 0);
  const tombCount = st.tomb || 0;
  const polLabel = st.pol === 0 ? 'ก่อสร้าง' : st.pol === 1 ? 'ออกรบ' : 'สมดุล';
  const raidLabel = st.rest ? 'พักฟื้น' : st.raid ? 'ออกรบ' : 'พักสำนัก';

  return (
    <div className="ov" onClick={onClose}>
      <div className="smCard" onClick={(e) => e.stopPropagation()}>
        <div className="smHead">
          <div className="smHeadRow">
            <div className="smBarGroup">
              <CharacterPortrait
                kind="master"
                masterSeed={engine.sect.MA?.g ?? 0}
                accentColor={mm.color}
                alt={`${mm.name}เจ้าสำนัก`}
                className="smMasterAvatar"
              />
              <div className="smHeadLeft">
                <h2 className="smTitle">
                  {mm.name}เจ้าสำนัก
                </h2>
                <span className="smMeta">
                  {eraText} · {raidLabel} · {polLabel}
                </span>
              </div>
            </div>
            <button type="button" className="smClose" aria-label="ปิด" onClick={onClose}>
              ✕
            </button>
          </div>
        </div>

        <div className="smBody">
          <div className="smBox isRow">
            <span className="smListSub" style={{ color: '#1f2937' }}>
              📍 {mm.activity}
            </span>
            <span className="smMuted">ด่าน {st.un}</span>
          </div>

          <div className="smStats isGrid3">
            <div className="smStat">
              <span>พลังรบ</span>
              <b>{engine.sect.sectCP().toLocaleString('en')}</b>
            </div>
            <div className="smStat">
              <span>ศิษย์</span>
              <b>
                {elites.length}/{engine.world.eliteCap}
              </b>
            </div>
            <div className="smStat">
              <span>ปลุกสาย</span>
              <b>
                {combatCount}/{elites.length}
              </b>
            </div>
            <div className="smStat">
              <span>เหรียญ</span>
              <b>{Math.floor(engine.gems).toLocaleString('en')}</b>
            </div>
            <div className="smStat">
              <span>แก่นอสูร</span>
              <b>{Math.floor(st.es).toLocaleString('en')}</b>
            </div>
            <div className="smStat">
              <span>บอส / โลก</span>
              <b>
                {totalBossKills} / +{st.wt || 0}
              </b>
            </div>
          </div>

          <div className="smNote">
            ⚒️ กำลังคน: ปลุกสาย {combatCount} คน (ช่าง {stewardCount}) · ฝึกหัด {apprenticeCount} คน ·
            สร้างไว +{sectBuildBonusPct}%
          </div>
          <div className="smNote">
            ⛩️ สุสานเซียน ({tombCount}): EXP +{tombCount * 8}% · เหรียญบอส +{tombCount * 6}% · ดรอป +
            {tombCount * 4}%
          </div>
        </div>

        <div className="smFoot">
          <button type="button" className="smBtn isPri" onClick={onClose}>
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
}
