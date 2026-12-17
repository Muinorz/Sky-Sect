import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  LN,
  TOTAL_LINEAGE_COUNT,
  WEAPON_CATEGORY_META,
  canLineageUseWeaponStyle,
  getAllowedWeaponCategories,
} from '../game/constants';
import type { SkySectEngine } from '../game/engine';
import { QUEST_TICKET_SUMMARY } from '../game/sectLevel';
import {
  SKIN_FOCUS_STAT_OPTIONS,
  SKIN_GACHA_COSTS,
  SKIN_PITY_MAX,
  SKIN_RARITY_COLOR,
  SKIN_RARITY_NAME,
  SKIN_RARITY_RATES,
  SKIN_SHARD_UNLOCK_COST,
  SKIN_STAT_ROLE_META,
  SKIN_TICKET_BOSS_RATES,
  WEAPON_SKIN_CATALOG,
  formatSkinBonusSummary,
  formatTotalSkinBonusSummary,
  getActiveCharSkin,
  getActiveWeaponSkin,
  getSkinBonusForItem,
  getSkinDuplicateRefund,
  getSkinStatRole,
  getWeaponSkinCategory,
  skinMatchesStatFocus,
  type SkinBonusRates,
} from '../game/skins';
import type { SkinPullResultItem, SkinStatFocus, WeaponCategory } from '../types/game';
import { toLightInk } from '../utils/hudHelpers';
import { HeroPreviewCenter, SkinArtwork } from './SectArtwork';

export type SkinModalTab = 'gallery' | 'gacha';
type SkinPullMode = 'ticket1' | 'ticket10';
type RitualPhase = 'charging' | 'omen' | 'rupture';

interface ActiveRitual {
  pullMode: SkinPullMode;
  results: SkinPullResultItem[];
  maxRarity: 1 | 2 | 3;
  hasNew: boolean;
  phase: RitualPhase;
  seq: number;
}

const SKIN_BONUS_ICON_META: {
  key: keyof SkinBonusRates;
  icon: string;
  label: string;
  desc: string;
}[] = [
  { key: 'atkPct', icon: '⚔️', label: 'โจมตี', desc: 'เพิ่มโจมตีพื้นฐานทั้งสาย' },
  { key: 'hpPct', icon: '❤️', label: 'ชีวิต', desc: 'เพิ่ม HP สูงสุดทั้งสาย' },
  { key: 'defPct', icon: '🛡️', label: 'ป้องกัน', desc: 'เพิ่มพลังป้องกันทั้งสาย' },
  { key: 'spdPct', icon: '⚡', label: 'ว่องไว', desc: 'เพิ่มหลบหลีก คริ และพลังสายว่องไวทั้งสาย' },
  { key: 'qiPct', icon: '💫', label: 'พลังปราณ', desc: 'เพิ่มสกิล ฮีล และลดคูลดาวน์ทั้งสาย' },
];

const DARK_RARITY_INK: Record<number, string> = {
  0: '#cbd5e1',
  1: '#5eead4',
  2: '#60c5ff',
  3: '#ffd54f',
};

function formatCompactStatTags(rates: SkinBonusRates): string {
  const parts: string[] = [];
  for (const m of SKIN_BONUS_ICON_META) {
    const pct = Math.round((rates[m.key] || 0) * 100);
    if (pct > 0) parts.push(`${m.icon}+${pct}%`);
  }
  return parts.length > 0 ? parts.slice(0, 2).join(' ') : 'สกินพื้นฐาน';
}

function getAllStatTags(rates: SkinBonusRates): { icon: string; label: string; pct: number }[] {
  return SKIN_BONUS_ICON_META.map((m) => ({
    icon: m.icon,
    label: m.label,
    pct: Math.round((rates[m.key] || 0) * 100),
  })).filter((x) => x.pct > 0);
}

/* ============================================================================
   1. Embedded Weapon Skin Gallery Panel (lives directly inside Character Page)
   ============================================================================ */

export interface SkinGalleryPanelProps {
  engine: SkySectEngine;
  lineageIdx: number; // -1 for unawakened apprentice, 0..11 for specific lineage
  previewSkinId?: string | null;
  onSelectPreviewSkin?: (skinId: string | null) => void;
  onOpenGacha: (focusLn?: number | null) => void;
  onRefresh: () => void;
  compact?: boolean;
}

export function SkinGalleryPanel({
  engine,
  lineageIdx,
  previewSkinId = null,
  onSelectPreviewSkin,
  onOpenGacha,
  onRefresh,
  compact = false,
}: SkinGalleryPanelProps) {
  const hasLineage = lineageIdx >= 0 && lineageIdx < TOTAL_LINEAGE_COUNT;
  const [scopeFilter, setScopeFilter] = useState<'compat' | 'all' | number>(
    hasLineage ? 'compat' : 'all'
  );
  const [ownedFilter, setOwnedFilter] = useState<'all' | 'owned' | 'locked'>('all');
  const [roleFilter, setRoleFilter] = useState<SkinStatFocus>('any');
  const [sortBy, setSortBy] = useState<'smart' | 'rarity_desc' | 'rarity_asc' | 'lineage'>('smart');
  const [skinPage, setSkinPage] = useState(0);

  // Sync default scope when switching characters/lineages
  useEffect(() => {
    setScopeFilter(lineageIdx >= 0 && lineageIdx < TOTAL_LINEAGE_COUNT ? 'compat' : 'all');
    setSkinPage(0);
  }, [lineageIdx]);

  useEffect(() => {
    setSkinPage(0);
  }, [scopeFilter, ownedFilter, roleFilter, sortBy]);

  const skins = engine.getSkinState();
  const shards = Math.max(0, Math.floor(skins.shards || 0));
  const unlockedWpnKeySig = skins.unlockedWeaponSkins.join('|');
  const unlockedWpnSet = useMemo(
    () => new Set(unlockedWpnKeySig ? unlockedWpnKeySig.split('|') : []),
    [unlockedWpnKeySig]
  );

  const equippedIdForLn = hasLineage
    ? getActiveWeaponSkin(skins, lineageIdx)?.id ?? null
    : null;

  const targetLn = hasLineage ? lineageIdx : null;
  const lnInfo = hasLineage ? LN[lineageIdx] : null;
  const lnShort = lnInfo ? lnInfo.n.replace('สาย', '') : '';
  const allowedText = hasLineage
    ? getAllowedWeaponCategories(lineageIdx)
        .map((c) => WEAPON_CATEGORY_META[c].shortLabel)
        .join('/')
    : '';

  const equippedByLnSig = LN.map((_, idx) => skins.equippedWeaponSkinByLineage[idx] ?? '').join('|');

  const allEntries = useMemo(
    () =>
      WEAPON_SKIN_CATALOG.map((w) => {
        const cat = getWeaponSkinCategory(w) as WeaponCategory | null;
        const effectiveLn = targetLn ?? w.ln;
        const isCompat =
          targetLn == null
            ? true
            : cat != null && canLineageUseWeaponStyle(targetLn, w.style, cat);
        const equipped =
          targetLn != null
            ? skins.equippedWeaponSkinByLineage[targetLn] === w.id
            : skins.equippedWeaponSkinByLineage[w.ln] === w.id;
        return {
          key: `weapon_${w.id}`,
          kind: 'weapon' as const,
          id: w.id,
          style: w.style,
          fxColor: w.fxColor,
          ln: w.ln,
          effectiveLn,
          category: cat,
          name: w.name,
          rarity: w.rarity,
          icon: w.icon,
          desc: w.desc,
          statRole: getSkinStatRole('weapon', w.id),
          unlocked: unlockedWpnSet.has(w.id),
          equipped,
          isCompat,
        };
      }),
    [unlockedWpnSet, equippedByLnSig, targetLn]
  );

  const scopeAndRoleEntries = useMemo(() => {
    return allEntries.filter((e) => {
      if (scopeFilter === 'compat' && hasLineage) {
        if (!e.isCompat) return false;
        if (e.ln !== lineageIdx && e.rarity === 0) return false;
      } else if (typeof scopeFilter === 'number') {
        const catOk = e.category != null && canLineageUseWeaponStyle(scopeFilter, e.style, e.category);
        if (!catOk) return false;
        if (e.ln !== scopeFilter && e.rarity === 0) return false;
      }
      if (roleFilter !== 'any' && !skinMatchesStatFocus(e.kind, e.rarity, e.id, roleFilter)) {
        return false;
      }
      return true;
    });
  }, [allEntries, scopeFilter, hasLineage, lineageIdx, roleFilter]);

  const ownedInScopeCount = useMemo(
    () => scopeAndRoleEntries.filter((e) => e.unlocked).length,
    [scopeAndRoleEntries]
  );
  const lockedInScopeCount = scopeAndRoleEntries.length - ownedInScopeCount;

  const visibleEntries = useMemo(() => {
    const filtered = scopeAndRoleEntries.filter((e) => {
      if (ownedFilter === 'owned') return e.unlocked;
      if (ownedFilter === 'locked') return !e.unlocked;
      return true;
    });
    return [...filtered].sort((a, b) => {
      if (sortBy === 'smart') {
        if (a.equipped !== b.equipped) return a.equipped ? -1 : 1;
        if (a.isCompat !== b.isCompat) return a.isCompat ? -1 : 1;
        if (a.unlocked !== b.unlocked) return a.unlocked ? -1 : 1;
        if (hasLineage && a.unlocked && b.unlocked) {
          const aNat = a.ln === lineageIdx ? 1 : 0;
          const bNat = b.ln === lineageIdx ? 1 : 0;
          if (aNat !== bNat && a.rarity === b.rarity) return bNat - aNat;
        }
        const aCost = a.rarity > 0 ? SKIN_SHARD_UNLOCK_COST[a.rarity as 1 | 2 | 3] : 999999;
        const bCost = b.rarity > 0 ? SKIN_SHARD_UNLOCK_COST[b.rarity as 1 | 2 | 3] : 999999;
        const aReady = !a.unlocked && shards >= aCost ? 1 : 0;
        const bReady = !b.unlocked && shards >= bCost ? 1 : 0;
        if (aReady !== bReady) return bReady - aReady;
        if (a.rarity !== b.rarity) return b.rarity - a.rarity;
        return a.ln - b.ln || a.name.localeCompare(b.name, 'th');
      }
      if (sortBy === 'rarity_desc') {
        if (a.rarity !== b.rarity) return b.rarity - a.rarity;
        if (a.unlocked !== b.unlocked) return a.unlocked ? -1 : 1;
        return a.ln - b.ln;
      }
      if (sortBy === 'rarity_asc') {
        if (a.rarity !== b.rarity) return a.rarity - b.rarity;
        if (a.unlocked !== b.unlocked) return a.unlocked ? -1 : 1;
        return a.ln - b.ln;
      }
      if (hasLineage) {
        const aNat = a.ln === lineageIdx ? 0 : 1;
        const bNat = b.ln === lineageIdx ? 0 : 1;
        if (aNat !== bNat) return aNat - bNat;
      }
      if (a.ln !== b.ln) return a.ln - b.ln;
      return b.rarity - a.rarity;
    });
  }, [scopeAndRoleEntries, ownedFilter, sortBy, hasLineage, lineageIdx, shards]);

  const SKIN_PAGE_SIZE = compact ? 6 : 12;
  const totalPages = Math.max(1, Math.ceil(visibleEntries.length / SKIN_PAGE_SIZE));
  const safePage = Math.min(skinPage, totalPages - 1);
  const pagedEntries = visibleEntries.slice(
    safePage * SKIN_PAGE_SIZE,
    (safePage + 1) * SKIN_PAGE_SIZE
  );

  const selectedEntry =
    (previewSkinId ? allEntries.find((e) => e.id === previewSkinId) : undefined) ??
    (equippedIdForLn ? allEntries.find((e) => e.id === equippedIdForLn) : undefined) ??
    visibleEntries[0] ??
    allEntries[0] ??
    null;

  const activeEquippedDef = hasLineage ? getActiveWeaponSkin(skins, lineageIdx) : null;
  const activeBonusRates = activeEquippedDef
    ? getSkinBonusForItem('weapon', activeEquippedDef.rarity, activeEquippedDef.id)
    : null;

  const equipEntry = (entry: (typeof allEntries)[number]) => {
    const equipTargetLn = hasLineage ? lineageIdx : entry.ln;
    if (engine.setEquippedWeaponSkin(equipTargetLn, entry.id)) {
      onSelectPreviewSkin?.(entry.id);
      onRefresh();
    }
  };

  return (
    <div className={`smCharSkinSection${compact ? ' isCompact' : ''}`}>
      {compact ? (
        <div className="smSkinCompactBar">
          <div className="smSeg smSkinCompactSeg" role="tablist" aria-label="กรองสถานะสกิน">
            <button
              type="button"
              role="tab"
              aria-selected={ownedFilter === 'all'}
              className={ownedFilter === 'all' ? 'on' : ''}
              onClick={() => setOwnedFilter('all')}
            >
              ทั้งหมด ({scopeAndRoleEntries.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={ownedFilter === 'owned'}
              className={ownedFilter === 'owned' ? 'on' : ''}
              onClick={() => setOwnedFilter('owned')}
            >
              มี ({ownedInScopeCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={ownedFilter === 'locked'}
              className={ownedFilter === 'locked' ? 'on' : ''}
              onClick={() => setOwnedFilter('locked')}
            >
              ล็อค ({lockedInScopeCount})
            </button>
          </div>
          {hasLineage && lnInfo && (
            <button
              type="button"
              className={`smChipBtn${scopeFilter === 'all' ? ' isInfo' : ''}`}
              title="สลับดูเฉพาะสกินที่สายนี้ใส่ได้ หรือทุกสาย"
              onClick={() => setScopeFilter((prev) => (prev === 'compat' ? 'all' : 'compat'))}
            >
              {scopeFilter === 'compat' ? `${lnInfo.i} สายนี้` : `🌐 ทุกสาย`}
            </button>
          )}
          <select
            className="smSelect smSkinCompactSelect"
            aria-label="กรองตามแนวพลัง"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as SkinStatFocus)}
          >
            <option value="any">✨ ทุกแนว</option>
            {SKIN_FOCUS_STAT_OPTIONS.filter((opt) => opt.id !== 'any').map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.icon} {opt.label.replace('เน้น', '')}
              </option>
            ))}
          </select>
          <select
            className="smSelect smSkinCompactSelect"
            aria-label="เรียงลำดับสกิน"
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as 'smart' | 'rarity_desc' | 'rarity_asc' | 'lineage')
            }
          >
            <option value="smart">เรียง: ใช้งาน</option>
            <option value="rarity_desc">เซียน → พื้นฐาน</option>
            <option value="rarity_asc">พื้นฐาน → เซียน</option>
            <option value="lineage">ตามสาย</option>
          </select>
          <div className="smSkinCompactRight">
            <span className="smMeta">🧩 {shards.toLocaleString('en')}</span>
            <button
              type="button"
              className="smBtn isXs isPri"
              onClick={() => onOpenGacha(hasLineage ? lineageIdx : null)}
            >
              🎲 สุ่ม
            </button>
          </div>
        </div>
      ) : hasLineage && lnInfo ? (
        <div className="smBox isRow">
          <div className="smListMain">
            <div className="smListTop">
              <span className="smListTitle">
                {lnInfo.i} อาวุธสาย{lnShort}:{' '}
                <span
                  style={{
                    color: activeEquippedDef
                      ? toLightInk(SKIN_RARITY_COLOR[activeEquippedDef.rarity], '#111827')
                      : undefined,
                  }}
                >
                  {activeEquippedDef?.name ?? 'ดั้งเดิม'}
                </span>
              </span>
              <span className="smMeta">🧩 {shards.toLocaleString('en')}</span>
            </div>
            <div className="smListSub">
              {activeBonusRates
                ? formatTotalSkinBonusSummary(activeBonusRates)
                : 'โบนัสสกินมีผลกับศิษย์ทุกคนในสาย'}
              {allowedText ? ` · ใช้อาวุธ ${allowedText}` : ''}
            </div>
          </div>
          <button
            type="button"
            className="smBtn isXs isPri"
            onClick={() => onOpenGacha(lineageIdx)}
          >
            🎲 สุ่ม
          </button>
        </div>
      ) : (
        <div className="smBox isRow isWarn">
          <div className="smListMain">
            <span className="smListTitle">🥋 ศิษย์ฝึกหัด (ยังไม่มีสายอาชีพ)</span>
            <span className="smListSub">
              ฝึกถึง Lv.5 เพื่อปลุกสายก่อนสวมใส่สกิน · แตะการ์ดด้านล่างเพื่อดูตัวอย่าง 3D หรือปลดล็อคด้วย 🧩 {shards}
            </span>
          </div>
          <button
            type="button"
            className="smBtn isXs isPri"
            onClick={() => onOpenGacha(null)}
          >
            🎲 สุ่ม
          </button>
        </div>
      )}

      {/* Selected Skin Live Inspector Card (updates 3D hero above) */}
      {selectedEntry && (() => {
        const selRcInk = toLightInk(SKIN_RARITY_COLOR[selectedEntry.rarity], '#111827');
        const selRates = getSkinBonusForItem('weapon', selectedEntry.rarity, selectedEntry.id);
        const selRole = SKIN_STAT_ROLE_META[selectedEntry.statRole];
        const selUnlockCost =
          selectedEntry.rarity > 0
            ? SKIN_SHARD_UNLOCK_COST[selectedEntry.rarity as 1 | 2 | 3]
            : null;
        const canUnlock =
          !selectedEntry.unlocked && selUnlockCost != null && shards >= selUnlockCost;
        const selLnInfo = LN[selectedEntry.ln] ?? LN[0];
        const isEquippedHere = hasLineage
          ? skins.equippedWeaponSkinByLineage[lineageIdx] === selectedEntry.id
          : skins.equippedWeaponSkinByLineage[selectedEntry.ln] === selectedEntry.id;

        return (
          <div
            className="smSkinInspector"
            style={{ '--rc': selRcInk } as CSSProperties}
          >
            <div className="smSkinInspectorHead">
              <SkinArtwork
                kind="weapon"
                skinId={selectedEntry.id}
                className="smSkinInspectorArt"
              />
              <div className="smListMain">
                <div className="smListTop">
                  <span className="smListTitle smSkinInspectorTitle" style={{ color: selRcInk }}>
                    {selectedEntry.name}
                  </span>
                  <span className="smSkillMeta">
                    <span style={{ color: selRcInk }}>
                      {SKIN_RARITY_NAME[selectedEntry.rarity]}
                    </span>
                    {selectedEntry.rarity > 0 && (
                      <span>
                        {selRole.icon} {selRole.label}
                      </span>
                    )}
                  </span>
                </div>
                <div className="smListSub smSkinInspectorDesc" title={selectedEntry.desc}>
                  {selLnInfo.i} {selLnInfo.n.replace('สาย', '')} · {selectedEntry.desc}
                </div>
                <div className="smSkinInspectorBonusRow">
                  {SKIN_BONUS_ICON_META.map((m) => {
                    const pct = Math.round((selRates[m.key] || 0) * 100);
                    if (pct <= 0) return null;
                    return (
                      <span key={m.key} className="smSkinBonusTag">
                        {m.icon} +{pct}%
                      </span>
                    );
                  })}
                  {selectedEntry.rarity === 0 && (
                    <span className="smMuted">สกินมาตรฐานประจำสาย</span>
                  )}
                </div>
              </div>
            </div>

            <div className="smSkinInspectorActs">
              {!selectedEntry.unlocked ? (
                <button
                  type="button"
                  className="smBtn isXs isInfo"
                  disabled={!canUnlock}
                  onClick={() => {
                    engine.upgradeSkinWithShards('weapon', selectedEntry.id);
                    onSelectPreviewSkin?.(selectedEntry.id);
                    onRefresh();
                  }}
                >
                  {selUnlockCost != null
                    ? `🧩 ปลดล็อค (${selUnlockCost}🧩)`
                    : 'ปลดล็อคไม่ได้'}
                </button>
              ) : !hasLineage ? (
                <button
                  type="button"
                  className="smBtn isXs isOk"
                  disabled={isEquippedHere}
                  onClick={() => equipEntry(selectedEntry)}
                >
                  {isEquippedHere
                    ? `✓ ใส่ให้สาย${selLnInfo.n.replace('สาย', '')}อยู่`
                    : `ใส่ให้สาย${selLnInfo.n.replace('สาย', '')}`}
                </button>
              ) : !selectedEntry.isCompat ? (
                <button type="button" className="smBtn isXs" disabled>
                  ใช้ได้เฉพาะ {allowedText}
                </button>
              ) : (
                <button
                  type="button"
                  className="smBtn isXs isOk"
                  disabled={isEquippedHere}
                  onClick={() => equipEntry(selectedEntry)}
                >
                  {isEquippedHere ? `✓ ใส่อยู่แล้ว` : `ใส่ให้สาย${lnShort}`}
                </button>
              )}
              {previewSkinId && previewSkinId !== equippedIdForLn && (
                <button
                  type="button"
                  className="smBtn isXs"
                  onClick={() => onSelectPreviewSkin?.(null)}
                >
                  กลับสกินที่ใส่
                </button>
              )}
            </div>
          </div>
        );
      })()}

      {/* Separate Button Filters (no cramped selects) */}
      {!compact && <div className="smSkinFilters">
        <div className="smBar smSkinToolbar">
          <div className="smSeg" role="tablist" aria-label="กรองสถานะสกิน">
            <button
              type="button"
              role="tab"
              aria-selected={ownedFilter === 'all'}
              className={ownedFilter === 'all' ? 'on' : ''}
              onClick={() => setOwnedFilter('all')}
            >
              ทั้งหมด ({scopeAndRoleEntries.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={ownedFilter === 'owned'}
              className={ownedFilter === 'owned' ? 'on' : ''}
              onClick={() => setOwnedFilter('owned')}
            >
              มีแล้ว ({ownedInScopeCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={ownedFilter === 'locked'}
              className={ownedFilter === 'locked' ? 'on' : ''}
              onClick={() => setOwnedFilter('locked')}
            >
              ยังไม่ปลด ({lockedInScopeCount})
            </button>
          </div>
        </div>

        <div className="smSkinFilterRow">
          <span className="smSkinFilterLabel">เรียง</span>
          <div className="smChipRow" role="group" aria-label="เรียงลำดับสกิน">
            {(
              [
                { id: 'smart', label: 'ใช้งาน/มีแล้ว' },
                { id: 'rarity_desc', label: 'เซียน→พื้นฐาน' },
                { id: 'rarity_asc', label: 'พื้นฐาน→เซียน' },
                { id: 'lineage', label: 'ตามสาย' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={sortBy === opt.id}
                className={`smChipBtn${sortBy === opt.id ? ' isInfo' : ''}`}
                onClick={() => setSortBy(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="smSkinFilterRow">
          <span className="smSkinFilterLabel">แนวพลัง</span>
          <div className="smChipRow" role="group" aria-label="กรองตามแนวพลัง">
            <button
              type="button"
              aria-pressed={roleFilter === 'any'}
              className={`smChipBtn${roleFilter === 'any' ? ' isInfo' : ''}`}
              onClick={() => setRoleFilter('any')}
            >
              ✨ ทุกแนว
            </button>
            {SKIN_FOCUS_STAT_OPTIONS.filter((opt) => opt.id !== 'any').map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={roleFilter === opt.id}
                className={`smChipBtn${roleFilter === opt.id ? ' isInfo' : ''}`}
                onClick={() => setRoleFilter(opt.id)}
              >
                {opt.icon} {opt.label.replace('เน้น', '')}
              </button>
            ))}
          </div>
        </div>

        <div className="smSkinFilterRow">
          <span className="smSkinFilterLabel">ขอบเขต</span>
          <div className="smChipRow" role="group" aria-label="กรองตามสายอาวุธ">
            {hasLineage && lnInfo && (
              <button
                type="button"
                aria-pressed={scopeFilter === 'compat'}
                className={`smChipBtn${scopeFilter === 'compat' ? ' isInfo' : ''}`}
                onClick={() => setScopeFilter('compat')}
              >
                {lnInfo.i} ที่สาย{lnShort}ใส่ได้
              </button>
            )}
            <button
              type="button"
              aria-pressed={scopeFilter === 'all'}
              className={`smChipBtn${scopeFilter === 'all' ? ' isInfo' : ''}`}
              onClick={() => setScopeFilter('all')}
            >
              🌐 ทุกสาย ({WEAPON_SKIN_CATALOG.length})
            </button>
            {!hasLineage &&
              LN.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-pressed={scopeFilter === idx}
                  className={`smChipBtn${scopeFilter === idx ? ' isInfo' : ''}`}
                  onClick={() => setScopeFilter(idx)}
                >
                  {item.i} {item.n.replace('สาย', '')}
                </button>
              ))}
          </div>
        </div>
      </div>}

      {/* Skin Grid */}
      {pagedEntries.length === 0 ? (
        <div className="smEmpty">ไม่พบสกินอาวุธที่ตรงตัวกรอง</div>
      ) : (
        <div className="smSkinGrid" role="list" aria-label="รายการสกินอาวุธ">
          {pagedEntries.map((entry) => {
            const entryRcInk = toLightInk(SKIN_RARITY_COLOR[entry.rarity], '#111827');
            const entryRates = getSkinBonusForItem(entry.kind, entry.rarity, entry.id);
            const statSummary = formatCompactStatTags(entryRates);
            const unlockCost =
              entry.rarity > 0 ? SKIN_SHARD_UNLOCK_COST[entry.rarity as 1 | 2 | 3] : null;
            const canQuickUnlock = !entry.unlocked && unlockCost != null && shards >= unlockCost;
            const entryLnInfo = LN[entry.ln] ?? LN[0];
            const showLnTag = scopeFilter === 'all' || (hasLineage && entry.ln !== lineageIdx);
            const isSelected = selectedEntry?.key === entry.key;

            return (
              <div
                key={entry.key}
                role="listitem"
                tabIndex={0}
                className={`smSkinCard${entry.equipped ? ' isEq' : ''}${
                  !entry.unlocked ? ' isLocked' : ''
                }${hasLineage && !entry.isCompat ? ' isIncompat' : ''}${
                  isSelected ? ' isCur' : ''
                }`}
                style={{ '--rc': entryRcInk } as CSSProperties}
                onClick={() => onSelectPreviewSkin?.(entry.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectPreviewSkin?.(entry.id);
                  }
                }}
              >
                <div className="smSkinCardTop">
                  <span className="smSkinRarity" style={{ color: entryRcInk }}>
                    {SKIN_RARITY_NAME[entry.rarity]}
                  </span>
                  <span
                    className={`smSkinStatus ${
                      hasLineage && !entry.isCompat
                        ? 'smLack'
                        : entry.equipped
                        ? 'smOk'
                        : entry.unlocked
                        ? 'smAccent'
                        : canQuickUnlock
                        ? 'smInfo'
                        : 'smMuted'
                    }`}
                  >
                    {hasLineage && !entry.isCompat
                      ? 'ข้ามสาย'
                      : entry.equipped
                      ? '✓ ใส่อยู่'
                      : entry.unlocked
                      ? 'พร้อมใส่'
                      : unlockCost != null
                      ? `${canQuickUnlock ? '🧩' : '🔒'} ${unlockCost}🧩`
                      : '🔒 ล็อค'}
                  </span>
                </div>

                <div className="smSkinCardArtStage">
                  <SkinArtwork kind="weapon" skinId={entry.id} className="smSkinCardArt" />
                </div>

                <div className="smSkinCardName" style={{ color: entryRcInk }} title={entry.name}>
                  {entry.name}
                </div>

                <div className="smSkinCardFoot">
                  <span className="smSkinCardStats">
                    {showLnTag ? `${entryLnInfo.i} ` : ''}
                    {statSummary}
                  </span>
                  {!compact && entry.unlocked && (!hasLineage || entry.isCompat) && !entry.equipped ? (
                    <button
                      type="button"
                      className="smBtn isXs isOk smSkinQuickBtn"
                      onClick={(e) => {
                        e.stopPropagation();
                        equipEntry(entry);
                      }}
                    >
                      ใส่
                    </button>
                  ) : !compact && canQuickUnlock ? (
                    <button
                      type="button"
                      className="smBtn isXs isInfo smSkinQuickBtn"
                      onClick={(e) => {
                        e.stopPropagation();
                        engine.upgradeSkinWithShards(entry.kind, entry.id);
                        onSelectPreviewSkin?.(entry.id);
                        onRefresh();
                      }}
                    >
                      ปลด
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {(compact || totalPages > 1) && (
        <div className={`smBar${compact ? ' smSkinCompactPager' : ''}`}>
          <span className="smMuted">
            หน้า {safePage + 1}/{totalPages} ({visibleEntries.length} แบบ)
          </span>
          <div className="smPager">
            <button
              type="button"
              className="smBtn isSq"
              aria-label="หน้าสกินก่อนหน้า"
              disabled={safePage <= 0}
              onClick={() => setSkinPage((p) => Math.max(0, p - 1))}
            >
              ◀
            </button>
            <span>
              {safePage + 1}/{totalPages}
            </span>
            <button
              type="button"
              className="smBtn isSq"
              aria-label="หน้าสกินถัดไป"
              disabled={safePage >= totalPages - 1}
              onClick={() => setSkinPage((p) => Math.min(totalPages - 1, p + 1))}
            >
              ▶
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   2. Fierce Dark Xianxia Weapon Gacha Altar + Suspenseful Pull Ritual & Reveal
   ============================================================================ */

interface GachaWorkspaceProps {
  engine: SkySectEngine;
  initialFocusLn?: number | null;
  resetTick?: number;
  onOpenQuests?: () => void;
  onRefresh: () => void;
}

export function GachaWorkspace({
  engine,
  initialFocusLn = null,
  resetTick = 0,
  onOpenQuests,
  onRefresh,
}: GachaWorkspaceProps) {
  const [previewGender, setPreviewGender] = useState<0 | 1>(0);
  const [previewYaw, setPreviewYaw] = useState<number>(28);
  const [showRates, setShowRates] = useState(false);
  const [gachaSpotlightKey, setGachaSpotlightKey] = useState<string | null>(null);

  const [recentPull, setRecentPull] = useState<SkinPullResultItem[]>([]);
  const [showResultModal, setShowResultModal] = useState(false);
  const [focusedResultIdx, setFocusedResultIdx] = useState<number>(0);
  const [revealSeq, setRevealSeq] = useState(0);
  const [ritual, setRitual] = useState<ActiveRitual | null>(null);

  const ritualTimersRef = useRef<number[]>([]);

  const clearRitualTimers = useCallback(() => {
    for (const id of ritualTimersRef.current) {
      window.clearTimeout(id);
    }
    ritualTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearRitualTimers();
  }, [clearRitualTimers]);

  useEffect(() => {
    setShowRates(false);
    if (
      initialFocusLn != null &&
      initialFocusLn >= 0 &&
      initialFocusLn < TOTAL_LINEAGE_COUNT
    ) {
      const match = WEAPON_SKIN_CATALOG.find(
        (w) => w.ln === initialFocusLn && w.rarity === 3
      );
      if (match) setGachaSpotlightKey(`weapon_${match.id}`);
    }
  }, [initialFocusLn, resetTick]);

  const skins = engine.getSkinState();
  const unlockedWpnKeySig = skins.unlockedWeaponSkins.join('|');
  const unlockedWpnSet = useMemo(
    () => new Set(unlockedWpnKeySig ? unlockedWpnKeySig.split('|') : []),
    [unlockedWpnKeySig]
  );

  const tickets = engine.sect.getSkinTickets();
  const displayPity = skins.pity;
  const pityLeft = Math.max(1, SKIN_PITY_MAX - displayPity);
  const pityReady = pityLeft <= 1;
  const pityPct = Math.min(100, Math.round((displayPity / SKIN_PITY_MAX) * 100));

  const finalizeReveal = useCallback(
    (res: SkinPullResultItem[]) => {
      clearRitualTimers();
      setRitual(null);
      if (!res || res.length === 0) return;

      let bestIdx = 0;
      let bestRank = -1;
      let newCount = 0;
      let totalShards = 0;
      let gotImmortal = false;
      let maxRar = 1;
      let totalRefundCoins = 0;
      let totalRefundTickets = 0;
      let totalLuckTokens = 0;
      for (let idx = 0; idx < res.length; idx++) {
        const it = res[idx];
        const rank = it.rarity * 20 + (it.isNew ? 10 : 0);
        if (rank > bestRank) {
          bestRank = rank;
          bestIdx = idx;
        }
        if (it.isNew) newCount++;
        else {
          totalRefundCoins += it.refundCoins || 0;
          totalRefundTickets += it.refundTickets || 0;
        }
        totalShards += it.grantedShards || 0;
        totalLuckTokens += it.bonusLuckTokens || 0;
        if (it.rarity > maxRar) maxRar = it.rarity;
        if (it.rarity >= 3) gotImmortal = true;
      }

      engine.audio.sfx(gotImmortal ? 'awaken' : maxRar === 2 ? 'lvl' : 'forge');

      const extras: string[] = [];
      if (totalShards > 0) extras.push(`+${totalShards}🧩`);
      if (totalRefundCoins > 0) extras.push(`+${totalRefundCoins}🪙`);
      if (totalRefundTickets > 0) extras.push(`+${totalRefundTickets}🎫`);
      if (totalLuckTokens > 0) extras.push(`+${totalLuckTokens}🧿`);
      const extraStr = extras.length > 0 ? ` (${extras.join(' · ')})` : '';
      if (newCount > 0 && gotImmortal) {
        engine.toast(
          `🌟 ปลดล็อกสกินระดับ [เซียน] ใหม่! สวมใส่ได้ที่หน้าข้อมูลศิษย์ → 🎨 สกินอาวุธ${extraStr}`
        );
      } else if (newCount > 0) {
        engine.toast(`✨ ปลดล็อกสกินใหม่ ${newCount} แบบ!${extraStr}`);
      } else if (extras.length > 0) {
        engine.toast(`♻️ สุ่มได้สกินซ้ำ แลกคืน${extraStr}`);
      }

      setRecentPull(res);
      setFocusedResultIdx(bestIdx);
      setShowResultModal(true);
      setRevealSeq((s) => s + 1);
      onRefresh();
    },
    [clearRitualTimers, engine, onRefresh]
  );

  const handlePull = (pullMode: SkinPullMode) => {
    if (ritual) return;
    const curTickets = engine.sect.getSkinTickets();
    const cost =
      pullMode === 'ticket10' ? SKIN_GACHA_COSTS.ticket10 : SKIN_GACHA_COSTS.ticket1;
    if (curTickets < cost) {
      engine.pullSkinGacha(pullMode);
      return;
    }

    const res = engine.pullSkinGacha(pullMode, {
      silentFeedback: true,
      bannerMode: 'weapon',
      focusLn: null,
      focusStat: 'any',
    });
    if (!res || res.length === 0) {
      onRefresh();
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      finalizeReveal(res);
      return;
    }

    const maxRarity = res.reduce<number>((m, it) => Math.max(m, it.rarity), 1) as 1 | 2 | 3;
    const hasNew = res.some((it) => it.isNew);
    const seq = Date.now();

    clearRitualTimers();
    setShowResultModal(false);
    setShowRates(false);
    setRitual({
      pullMode,
      results: res,
      maxRarity,
      hasNew,
      phase: 'charging',
      seq,
    });
    engine.audio.sfx('charge_tick');

    const tOmen = window.setTimeout(() => {
      setRitual((prev) => (prev && prev.seq === seq ? { ...prev, phase: 'omen' } : prev));
      engine.audio.sfx(maxRarity >= 3 ? 'boss_ult_charge' : 'charge_ready');
    }, 520);

    const tRupture = window.setTimeout(() => {
      setRitual((prev) => (prev && prev.seq === seq ? { ...prev, phase: 'rupture' } : prev));
      engine.audio.sfx(maxRarity >= 3 ? 'boss_ult' : 'slash');
    }, 1120);

    const tDone = window.setTimeout(() => {
      finalizeReveal(res);
    }, 1360);

    ritualTimersRef.current = [tOmen, tRupture, tDone];
  };

  const skipRitual = () => {
    if (!ritual) return;
    finalizeReveal(ritual.results);
  };

  const equipPulledSkin = (item: SkinPullResultItem) => {
    if (engine.setEquippedWeaponSkin(item.ln, item.id)) {
      onRefresh();
    }
  };

  const equipAllNewFromPull = () => {
    const bestByKey = new Map<string, SkinPullResultItem>();
    for (const it of recentPull) {
      if (!it.isNew) continue;
      const key = `${it.kind}_${it.ln}`;
      const prev = bestByKey.get(key);
      if (!prev || it.rarity >= prev.rarity) {
        bestByKey.set(key, it);
      }
    }
    let count = 0;
    for (const it of bestByKey.values()) {
      if (engine.setEquippedWeaponSkin(it.ln, it.id)) count++;
    }
    if (count > 0) {
      engine.toast(`✨ อัปเดตสกินอาวุธที่ได้รับ ${count} รายการให้ทั้งสายแล้ว!`);
      onRefresh();
    }
  };

  const allBannerEntries = useMemo(
    () =>
      WEAPON_SKIN_CATALOG.filter((w) => w.rarity > 0).map((w) => ({
        key: `weapon_${w.id}`,
        kind: 'weapon' as const,
        id: w.id,
        style: w.style,
        fxColor: w.fxColor,
        ln: w.ln,
        name: w.name,
        rarity: w.rarity,
        icon: w.icon,
        desc: w.desc,
        statRole: getSkinStatRole('weapon', w.id),
        unlocked: unlockedWpnSet.has(w.id),
      })),
    [unlockedWpnSet]
  );

  const immortalPool = allBannerEntries.filter((e) => e.rarity === 3);
  const featuredPicks: typeof allBannerEntries = [];
  const seenKeys = new Set<string>();
  const seenStyles = new Set<string>();
  const featuredOrder = [
    LN.length - 1,
    ...Array.from({ length: Math.max(0, LN.length - 1) }, (_, i) => i),
  ];
  for (const lnIdx of featuredOrder) {
    if (featuredPicks.length >= 6) break;
    const poolForLn = immortalPool.filter(
      (e) => e.ln === lnIdx && !seenKeys.has(e.key) && !seenStyles.has(e.style)
    );
    const pick = poolForLn.find((e) => !e.unlocked) ?? poolForLn[0];
    if (pick) {
      featuredPicks.push(pick);
      seenKeys.add(pick.key);
      seenStyles.add(pick.style);
    }
  }
  if (featuredPicks.length < 6) {
    for (const e of immortalPool) {
      if (featuredPicks.length >= 6) break;
      if (seenKeys.has(e.key) || seenStyles.has(e.style)) continue;
      featuredPicks.push(e);
      seenKeys.add(e.key);
      seenStyles.add(e.style);
    }
  }

  const spotlightEntry =
    featuredPicks.find((p) => p.key === gachaSpotlightKey) ??
    allBannerEntries.find((p) => p.key === gachaSpotlightKey) ??
    featuredPicks.find((p) => !p.unlocked) ??
    featuredPicks[0] ??
    allBannerEntries[0];

  const spotLnInfo = spotlightEntry ? LN[spotlightEntry.ln] ?? LN[0] : LN[0];
  const spotLnColor = `#${(spotLnInfo.c ?? 0xffd26a).toString(16).padStart(6, '0')}`;
  const spotDarkRc = spotlightEntry
    ? DARK_RARITY_INK[spotlightEntry.rarity] ?? '#ffd54f'
    : '#ffd54f';
  const pairedPartnerId = spotlightEntry
    ? getActiveCharSkin(skins, spotlightEntry.ln)?.id
    : undefined;
  const spotBonuses = spotlightEntry
    ? getAllStatTags(
        getSkinBonusForItem(spotlightEntry.kind, spotlightEntry.rarity, spotlightEntry.id)
      )
    : [];

  const immortalOwnedCount = immortalPool.filter((e) => e.unlocked).length;

  return (
    <>
      <div className="smBody isGachaAltar">
        {/* Dark Obsidian Pity & Rate Forging Gauge */}
        <div className={`gachaAltarPity${pityReady ? ' isPityHot' : ''}`}>
          <div className="gachaPityTop">
            <div className="gachaPityTitleWrap">
              <span className="gachaAltarEyebrow">หอหลอมศาสตราเซียน</span>
              <div className="gachaPityHeading">
                {pityReady
                  ? '⚡ ปราณเซียนเต็มเปี่ยม — ครั้งหน้าการันตี 100%'
                  : `การันตีระดับเซียน · อีก ${pityLeft} ครั้ง`}
              </div>
            </div>
            <div className="gachaPityRight">
              <span className={`gachaPityNum${pityReady ? ' isHot' : ''}`}>
                {displayPity}/{SKIN_PITY_MAX}
              </span>
              <div className="smBarGroup">
                {recentPull.length > 0 && (
                  <button
                    type="button"
                    className="gachaGhostBtn"
                    onClick={() => setShowResultModal(true)}
                  >
                    ล่าสุด ({recentPull.length})
                  </button>
                )}
                <button
                  type="button"
                  className="gachaGhostBtn"
                  onClick={() => setShowRates(true)}
                >
                  เรต
                </button>
              </div>
            </div>
          </div>

          <div className="gachaPityTrack" aria-label={`ความคืบหน้าการันตี ${displayPity} จาก ${SKIN_PITY_MAX}`}>
            <i className={pityReady ? 'isHot' : ''} style={{ width: `${Math.max(3, pityPct)}%` }} />
          </div>

          <div className="gachaPityRates">
            {([3, 2, 1] as const).map((r) => (
              <span key={r} className="gachaRateItem">
                <i style={{ background: DARK_RARITY_INK[r] }} />
                <b style={{ color: DARK_RARITY_INK[r] }}>{SKIN_RARITY_NAME[r]}</b>{' '}
                {Math.round(SKIN_RARITY_RATES[r] * 100)}%
              </span>
            ))}
            <span className="gachaRateOwned">
              · เซียน {immortalOwnedCount}/{immortalPool.length}
            </span>
          </div>
        </div>

        {/* Dramatic 3D Demon-Forge Hero Spotlight Stage */}
        {spotlightEntry && (
          <div
            className="gachaAltarStage"
            style={
              {
                '--sm-acc': spotLnColor,
                '--rc': spotDarkRc,
              } as CSSProperties
            }
          >
            {/* Geometric Runic Forge Seal SVG */}
            <svg className="gachaArrayRing" viewBox="0 0 200 200" aria-hidden="true">
              <circle cx="100" cy="100" r="88" stroke="currentColor" strokeWidth="1" strokeDasharray="6 6" fill="none" opacity="0.28" />
              <circle cx="100" cy="100" r="70" stroke="currentColor" strokeWidth="1.2" fill="none" opacity="0.2" />
              <polygon
                points="100,12 162,38 188,100 162,162 100,188 38,162 12,100 38,38"
                stroke="currentColor"
                strokeWidth="1"
                fill="none"
                opacity="0.24"
              />
            </svg>

            <div className="gachaStageMedia">
              <HeroPreviewCenter
                gender={previewGender}
                onToggleGender={() => setPreviewGender((g) => (g === 0 ? 1 : 0))}
                onRotateYaw={(d) => setPreviewYaw((y) => (y + d + 360) % 360)}
              >
                <SkinArtwork
                  kind={spotlightEntry.kind}
                  skinId={spotlightEntry.id}
                  partnerSkinId={pairedPartnerId}
                  gender={previewGender}
                  fullBody
                  yawDeg={previewYaw}
                />
              </HeroPreviewCenter>
            </div>

            <div className="gachaStageInfo">
              <div className="gachaStageMetaLine">
                <span className="gachaRarityBanner" style={{ color: spotDarkRc }}>
                  {SKIN_RARITY_NAME[spotlightEntry.rarity]}
                </span>
                <span>
                  {spotLnInfo.i} {spotLnInfo.n.replace('สาย', '')}
                </span>
                <span>
                  {SKIN_STAT_ROLE_META[spotlightEntry.statRole].icon}{' '}
                  {SKIN_STAT_ROLE_META[spotlightEntry.statRole].label}
                </span>
                {spotlightEntry.unlocked && <span className="gachaOwnedMark">✓ มีแล้ว</span>}
              </div>

              <h3 className="gachaStageWeaponName" style={{ color: spotDarkRc }} title={spotlightEntry.name}>
                {spotlightEntry.name}
              </h3>

              <p className="gachaStageDesc" title={spotlightEntry.desc}>
                {spotlightEntry.desc}
              </p>

              <div className="gachaBonusGrid" aria-label="โบนัสค่าพลังอาวุธ">
                {spotBonuses.map((b) => (
                  <div key={b.label} className="gachaBonusCell">
                    <span>{b.icon} {b.label}</span>
                    <b style={{ color: spotDarkRc }}>+{b.pct}%</b>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Featured Immortal Armory Selector */}
        <div className="gachaArmoryHead">
          <span>ศาสตราเซียนเด่นประจำตู้</span>
          <span>แตะเพื่อสวมแสดงบนแท่น 3D</span>
        </div>

        {featuredPicks.length === 0 ? (
          <div className="smEmpty">ไม่พบอาวุธเด่น</div>
        ) : (
          <div className="gachaArmoryGrid" role="list" aria-label="อาวุธเด่นในตู้สุ่ม">
            {featuredPicks.map((entry) => {
              const rc = DARK_RARITY_INK[entry.rarity] ?? '#ffd54f';
              const lnInfo = LN[entry.ln] ?? LN[0];
              const isCur = spotlightEntry?.key === entry.key;
              return (
                <button
                  key={entry.key}
                  type="button"
                  role="listitem"
                  className={`gachaArmoryCard${isCur ? ' on' : ''}${
                    entry.unlocked ? ' isOwned' : ''
                  }`}
                  style={{ '--rc': rc } as CSSProperties}
                  onClick={() => setGachaSpotlightKey(entry.key)}
                >
                  <div className="gachaArmoryCardTop">
                    <span>{lnInfo.i}</span>
                    <span style={{ color: entry.unlocked ? '#4ade80' : rc }}>
                      {entry.unlocked ? '✓ มีแล้ว' : SKIN_RARITY_NAME[entry.rarity]}
                    </span>
                  </div>
                  <SkinArtwork kind="weapon" skinId={entry.id} className="gachaArmoryArt" />
                  <div className="gachaArmoryName" style={{ color: rc }} title={entry.name}>
                    {entry.name}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Fierce Dark Summon Footer */}
      <div className="smFoot isGachaFoot">
        <button
          type="button"
          className="smBtn gachaPullBtn isSingle"
          disabled={Boolean(ritual)}
          onClick={() => handlePull('ticket1')}
        >
          {`⚔️ อัญเชิญ ×1 (${SKIN_GACHA_COSTS.ticket1}🎫)`}
        </button>
        <button
          type="button"
          className="smBtn gachaPullBtn isTen"
          disabled={Boolean(ritual)}
          onClick={() => handlePull('ticket10')}
        >
          {`⚡ อัญเชิญ ×10 (${SKIN_GACHA_COSTS.ticket10}🎫)`}
        </button>
      </div>

      {/* Suspenseful Multi-Stage Summoning Ritual Overlay */}
      {ritual && (
        <div
          className={`gachaRitualStage isPhase-${ritual.phase} isTier-${ritual.maxRarity}`}
          role="dialog"
          aria-modal="true"
          aria-label="กำลังสุ่มศาสตรา"
          style={
            {
              '--omen-col': DARK_RARITY_INK[ritual.maxRarity] ?? '#ffd54f',
            } as CSSProperties
          }
          onClick={skipRitual}
        >
          <div className="gachaRitualVortex" aria-hidden="true">
            <span className="gachaRitualRing isOuter" />
            <span className="gachaRitualRing isMid" />
            <span className="gachaRitualRing isInner" />
            <span className="gachaRitualCore" />
            <span className="gachaRitualFlare" />
          </div>

          <div className="gachaRitualText">
            <span className="gachaRitualModeTag">
              {ritual.pullMode === 'ticket10' ? 'อัญเชิญศาสตรา ×10' : 'อัญเชิญศาสตรา ×1'}
            </span>
            <h3 className="gachaRitualTitle">
              {ritual.phase === 'charging'
                ? 'กำลังรวบรวมปราณหลอมศาสตรา...'
                : ritual.phase === 'omen'
                ? ritual.maxRarity >= 3
                  ? '🔥 ปราณระดับเซียนปะทุ!!'
                  : ritual.maxRarity === 2
                  ? '⚡ ประกายล้ำค่าส่องสว่าง!'
                  : '✦ ปลุกศาสตราวิญญาณ'
                : '💥 เปิดผนึกศาสตรา!'}
            </h3>
            <p className="gachaRitualHint">แตะที่หน้าจอเพื่อเปิดผลทันที</p>
          </div>

          <button
            type="button"
            className="gachaSkipBtn"
            onClick={(e) => {
              e.stopPropagation();
              skipRitual();
            }}
          >
            ข้าม ⏭
          </button>
        </div>
      )}

      {/* Rates & Ticket Sources Sheet */}
      {showRates && (() => {
        const gachaWpns = WEAPON_SKIN_CATALOG.filter((d) => d.rarity > 0);
        const immortalRefund = getSkinDuplicateRefund(3);
        return (
          <div className="smSheetBackdrop" onClick={() => setShowRates(false)}>
            <div className="smSheet" onClick={(e) => e.stopPropagation()}>
              <div className="smHead">
                <div className="smHeadRow">
                  <div className="smHeadLeft">
                    <h3 className="smTitle">เรต &amp; แหล่งตั๋ว</h3>
                    <span className="smMeta">{gachaWpns.length} แบบ</span>
                  </div>
                  <button
                    type="button"
                    className="smClose"
                    aria-label="ปิด"
                    onClick={() => setShowRates(false)}
                  >
                    ✕
                  </button>
                </div>
              </div>
              <div className="smBody">
                <div className="smStats is3">
                  {([1, 2, 3] as const).map((r) => {
                    const items = gachaWpns.filter((d) => d.rarity === r);
                    const owned = items.filter((d) => unlockedWpnSet.has(d.id)).length;
                    const ref = getSkinDuplicateRefund(r);
                    return (
                      <div key={r} className="smStat">
                        <span
                          style={{
                            color: toLightInk(SKIN_RARITY_COLOR[r], '#374151'),
                            fontWeight: 700,
                          }}
                        >
                          {SKIN_RARITY_NAME[r]}
                        </span>
                        <b>{Math.round(SKIN_RARITY_RATES[r] * 100)}%</b>
                        <span>
                          มี {owned}/{items.length} · ซ้ำ +{ref.coins}🪙 +{ref.shards}🧩
                          {ref.tickets > 0 ? ` +${immortalRefund.tickets}🎫` : ''}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="smList">
                  <div className="smListItem">
                    <span className="smListTitle">📅 รายวัน / สัปดาห์</span>
                    <b>
                      {QUEST_TICKET_SUMMARY.dailyTotal} / {QUEST_TICKET_SUMMARY.weeklyTotal} 🎫
                    </b>
                  </div>
                  <div className="smListItem">
                    <span className="smListTitle">🌕 รายเดือน</span>
                    <b>{QUEST_TICKET_SUMMARY.monthlyTotal} 🎫</b>
                  </div>
                  <div className="smListItem">
                    <span className="smListTitle">🐉 บอสเกาะ / นิรันดร์</span>
                    <b>
                      {SKIN_TICKET_BOSS_RATES.islandBase}🎫 /{' '}
                      {Math.round(SKIN_TICKET_BOSS_RATES.towerBossChance * 100)}%
                    </b>
                  </div>
                  <div className="smListItem">
                    <span className="smListTitle">🧩 แลกปลดล็อคตรง</span>
                    <b>
                      {SKIN_SHARD_UNLOCK_COST[1]}/{SKIN_SHARD_UNLOCK_COST[2]}/
                      {SKIN_SHARD_UNLOCK_COST[3]} 🧩
                    </b>
                  </div>
                </div>
                <div className="smNote">
                  สุ่มรวมทุกสาย · การันตีเซียนทุก {SKIN_PITY_MAX} ครั้ง · +1🧩/ครั้ง
                </div>
              </div>
              {onOpenQuests && (
                <div className="smFoot">
                  <button
                    type="button"
                    className="smBtn isPri"
                    onClick={() => {
                      setShowRates(false);
                      onOpenQuests();
                    }}
                  >
                    เปิดหน้าภารกิจ
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Fierce Dark Gacha Reveal Sheet */}
      {showResultModal && recentPull.length > 0 && (() => {
        interface GroupedPullEntry {
          key: string;
          item: SkinPullResultItem;
          count: number;
          newCount: number;
          refundCoins: number;
          refundTickets: number;
          shards: number;
          luckTokens: number;
          firstIdx: number;
        }

        const groupedMap = new Map<string, GroupedPullEntry>();
        recentPull.forEach((it, idx) => {
          const key = `${it.kind}:${it.id}`;
          const prev = groupedMap.get(key);
          if (!prev) {
            groupedMap.set(key, {
              key,
              item: it,
              count: 1,
              newCount: it.isNew ? 1 : 0,
              refundCoins: it.refundCoins || 0,
              refundTickets: it.refundTickets || 0,
              shards: it.grantedShards || 0,
              luckTokens: it.bonusLuckTokens || 0,
              firstIdx: idx,
            });
          } else {
            prev.count += 1;
            if (it.isNew) {
              prev.newCount += 1;
              prev.item = it;
            }
            prev.refundCoins += it.refundCoins || 0;
            prev.refundTickets += it.refundTickets || 0;
            prev.shards += it.grantedShards || 0;
            prev.luckTokens += it.bonusLuckTokens || 0;
          }
        });

        const groupedPull = Array.from(groupedMap.values());
        const safeIdx = Math.min(focusedResultIdx, recentPull.length - 1);
        const targetRawItem = recentPull[safeIdx] ?? recentPull[0];
        const focusedGroup =
          groupedPull.find((g) => g.key === `${targetRawItem.kind}:${targetRawItem.id}`) ??
          groupedPull[0];
        const focusedItem = focusedGroup.item;
        const focusedDarkRc = DARK_RARITY_INK[focusedItem.rarity] ?? '#ffd54f';
        const focusedLn = LN[focusedItem.ln];
        const isSinglePull = recentPull.length === 1;
        const newCount = recentPull.filter((x) => x.isNew).length;
        const alreadyEq = skins.equippedWeaponSkinByLineage[focusedItem.ln] === focusedItem.id;
        const totalShards = recentPull.reduce((s, x) => s + (x.grantedShards || 0), 0);
        const dupCoins = recentPull.reduce((s, x) => s + (x.refundCoins || 0), 0);
        const dupTickets = recentPull.reduce((s, x) => s + (x.refundTickets || 0), 0);
        const dropLuck = recentPull.reduce((s, x) => s + (x.bonusLuckTokens || 0), 0);

        const hasImmortalPull = recentPull.some((x) => x.rarity >= 3);
        const bestPullRarity = recentPull.reduce((m, x) => Math.max(m, x.rarity), 1);

        const metaParts: string[] = [];
        if (newCount > 0) metaParts.push(`ใหม่ ${newCount}`);
        if (totalShards > 0) metaParts.push(`+${totalShards}🧩`);
        if (dupCoins > 0) metaParts.push(`+${dupCoins}🪙`);
        if (dupTickets > 0) metaParts.push(`+${dupTickets}🎫`);
        if (dropLuck > 0) metaParts.push(`+${dropLuck}🧿`);
        metaParts.push(`เหลือ ${tickets.toLocaleString('en')}🎫`);

        return (
          <div
            className="smSheetBackdrop smPopBackdrop"
            onClick={(e) => {
              e.stopPropagation();
              setShowResultModal(false);
            }}
          >
            <div
              key={revealSeq}
              className={`smSheet isWide isRevealPop isGachaRevealDark${
                hasImmortalPull
                  ? ' isMythicPop'
                  : bestPullRarity === 2
                  ? ' isRarePop'
                  : ' isSpiritPop'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="smRevealHalo" aria-hidden="true">
                <span className="smRevealRing" />
                <span className="smRevealRing isOuter" />
              </div>

              <div className="smHead">
                <div className="smHeadRow">
                  <div className="smHeadLeft">
                    <h3 className="smTitle">
                      {hasImmortalPull
                        ? '🔥 อัญเชิญระดับเซียนสำเร็จ!'
                        : isSinglePull
                        ? '⚔️ ผลอัญเชิญ'
                        : `⚔️ ผลอัญเชิญ (${recentPull.length})`}
                    </h3>
                    <span className="smMeta">{metaParts.join(' · ')}</span>
                  </div>
                  <div className="smHeadRight">
                    {!isSinglePull && newCount > 0 && (
                      <button
                        type="button"
                        className="smBtn isXs isOk"
                        onClick={equipAllNewFromPull}
                      >
                        ใส่ของใหม่ทั้งหมด
                      </button>
                    )}
                    <button
                      type="button"
                      className="smClose"
                      aria-label="ปิดผลสุ่ม"
                      onClick={() => setShowResultModal(false)}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              </div>

              <div className="smBody">
                {!isSinglePull && (
                  <div className="smRevealGrid">
                    {groupedPull.map((grp, idx) => {
                      const it = grp.item;
                      const rc = DARK_RARITY_INK[it.rarity] ?? '#e2e8f0';
                      const isFocused = grp.key === focusedGroup.key;
                      return (
                        <button
                          key={`${revealSeq}_${grp.key}`}
                          type="button"
                          className={`smRevealCell isRevealCard${
                            grp.newCount > 0 ? ' isNewPull' : ''
                          }${it.rarity >= 3 ? ' isMythic' : it.rarity === 2 ? ' isRare' : ''}${
                            isFocused ? ' on' : ''
                          }`}
                          style={{ '--rc': rc, '--reveal-idx': idx } as CSSProperties}
                          onClick={() => setFocusedResultIdx(grp.firstIdx)}
                        >
                          {grp.count > 1 && (
                            <span className="smRevealCountBadge">×{grp.count}</span>
                          )}
                          <SkinArtwork
                            kind={it.kind}
                            skinId={it.id}
                            gender={previewGender}
                            className="smRevealArt"
                          />
                          <div className="smListMain">
                            <b style={{ color: rc }}>{it.name}</b>
                            <small className={grp.newCount > 0 ? 'isNewTag' : ''}>
                              {grp.newCount > 0
                                ? grp.refundCoins > 0
                                  ? `NEW +${grp.refundCoins}🪙`
                                  : 'NEW'
                                : `+${grp.refundCoins}🪙`}
                            </small>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div
                  key={`spot_${revealSeq}`}
                  className="smSpotlight isSpotPop"
                  style={{ '--rc': focusedDarkRc } as CSSProperties}
                >
                  <SkinArtwork
                    kind={focusedItem.kind}
                    skinId={focusedItem.id}
                    gender={previewGender}
                    className="smSpotArt"
                  />
                  <div className="smListMain">
                    <div className="smListTop">
                      <span
                        className="smListTitle"
                        style={{ color: focusedDarkRc }}
                        title={`${focusedItem.name}${focusedGroup.count > 1 ? ` ×${focusedGroup.count}` : ''}`}
                      >
                        {focusedItem.name}
                        {focusedGroup.count > 1 ? ` ×${focusedGroup.count}` : ''}
                      </span>
                      <span className={focusedGroup.newCount > 0 ? 'gachaOwnedMark' : 'gachaDupTag'}>
                        {SKIN_RARITY_NAME[focusedItem.rarity]} ·{' '}
                        {focusedGroup.newCount > 0
                          ? 'ของใหม่'
                          : `+${focusedGroup.refundCoins}🪙`}
                      </span>
                    </div>
                    <div
                      className="smListSub"
                      title={formatSkinBonusSummary(
                        focusedItem.kind,
                        focusedItem.rarity,
                        focusedItem.id
                      )}
                    >
                      {focusedLn ? `${focusedLn.i} ${focusedLn.n.replace('สาย', '')} · ` : ''}
                      {formatSkinBonusSummary(
                        focusedItem.kind,
                        focusedItem.rarity,
                        focusedItem.id
                      )}
                    </div>
                  </div>
                  <div className="smListActs">
                    <button
                      type="button"
                      className="smBtn isXs isOk"
                      disabled={alreadyEq}
                      onClick={() => equipPulledSkin(focusedItem)}
                    >
                      {alreadyEq ? '✓ ใส่แล้ว' : 'ใส่ทันที'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="smFoot isGachaFoot">
                <button
                  type="button"
                  className="smBtn gachaPullBtn isSingle"
                  onClick={() => handlePull('ticket1')}
                >
                  ⚔️ สุ่ม ×1 ({SKIN_GACHA_COSTS.ticket1}🎫)
                </button>
                <button
                  type="button"
                  className="smBtn gachaPullBtn isTen"
                  onClick={() => handlePull('ticket10')}
                >
                  ⚡ สุ่ม ×10 ({SKIN_GACHA_COSTS.ticket10}🎫)
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
}
