import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  LN,
  TOTAL_LINEAGE_COUNT,
  WEAPON_CATEGORY_META,
  canLineageUseWeaponCategory,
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
  getActiveCharSkin,
  getSkinBonusForItem,
  getSkinDuplicateRefund,
  getSkinStatRole,
  getWeaponSkinCategory,
  getWeaponSkinDef,
  skinMatchesStatFocus,
  type SkinBonusRates,
} from '../game/skins';
import type { SkinPullResultItem, SkinStatFocus, WeaponCategory } from '../types/game';
import { HeroPreviewCenter, SkinArtwork } from './SectArtwork';
import { toLightInk } from '../utils/hudHelpers';

export type SkinModalTab = 'gallery' | 'gacha';

interface SkinWorkspaceProps {
  engine: SkySectEngine;
  mode: 'skins' | 'gacha';
  initialFocusLn?: number | null;
  initialFocusKey?: string | null;
  resetTick?: number;
  onSwitchMode: (mode: 'skins' | 'gacha', focusLn?: number | null) => void;
  onOpenQuests?: () => void;
  onRefresh: () => void;
}

type SkinPullMode = 'ticket1' | 'ticket10';

const SKIN_BONUS_ICON_META: {
  key: keyof SkinBonusRates;
  icon: string;
  label: string;
  desc: string;
}[] = [
  { key: 'atkPct', icon: '⚔️', label: 'โจมตี', desc: 'เพิ่มโจมตีพื้นฐานทั้งสาย' },
  { key: 'hpPct', icon: '❤️', label: 'ชีวิต', desc: 'เพิ่ม HP สูงสุดทั้งสาย' },
  { key: 'defPct', icon: '🛡️', label: 'ป้องกัน', desc: 'เพิ่มพลังป้องกันทั้งสาย' },
  { key: 'spdPct', icon: '⚡', label: 'ว่องไว', desc: 'เพิ่มความเร็วตี/เดิน หลบ และคริทั้งสาย' },
  { key: 'qiPct', icon: '💫', label: 'พลังปราณ', desc: 'เพิ่มสกิล ฮีล และลดคูลดาวน์ทั้งสาย' },
];

function formatCompactStatTags(rates: SkinBonusRates): string {
  const parts: string[] = [];
  for (const m of SKIN_BONUS_ICON_META) {
    const pct = Math.round((rates[m.key] || 0) * 100);
    if (pct > 0) parts.push(`${m.icon}+${pct}%`);
  }
  return parts.length > 0 ? parts.slice(0, 2).join(' ') : 'สกินพื้นฐาน';
}

export function SkinWorkspace({
  engine,
  mode,
  initialFocusLn = null,
  initialFocusKey = null,
  resetTick = 0,
  onSwitchMode,
  onOpenQuests,
  onRefresh,
}: SkinWorkspaceProps) {
  const safeInitLn =
    initialFocusLn != null && initialFocusLn >= 0 && initialFocusLn < TOTAL_LINEAGE_COUNT
      ? initialFocusLn
      : null;
  const resolveInitFocus = (key: string | null, lnHint: number | null) => {
    if (key?.startsWith('weapon_')) {
      const def = getWeaponSkinDef(key.slice(7));
      return {
        ln: def?.ln ?? lnHint ?? 0,
        wpnKey: key,
      };
    }
    return {
      ln: lnHint ?? 0,
      wpnKey: null as string | null,
    };
  };
  const initState = resolveInitFocus(initialFocusKey, safeInitLn);
  const [previewLn, setPreviewLn] = useState<number>(initState.ln);
  const [previewWpnKey, setPreviewWpnKey] = useState<string | null>(initState.wpnKey);
  const [skinScope, setSkinScope] = useState<'native' | 'shared'>('native');
  const [previewGender, setPreviewGender] = useState<0 | 1>(0);
  const [previewYaw, setPreviewYaw] = useState<number>(28);
  const [showRates, setShowRates] = useState(false);
  const [skinDetailOpen, setSkinDetailOpen] = useState<boolean>(() => Boolean(initialFocusKey));
  const [gachaSpotlightKey, setGachaSpotlightKey] = useState<string | null>(null);

  const [recentPull, setRecentPull] = useState<SkinPullResultItem[]>([]);
  const [showResultModal, setShowResultModal] = useState(false);
  const [focusedResultIdx, setFocusedResultIdx] = useState<number>(0);
  const [skinPage, setSkinPage] = useState(0);
  const [revealSeq, setRevealSeq] = useState(0);

  const skipModeResetRef = useRef(false);

  useEffect(() => {
    if (skipModeResetRef.current) return;
    if (initialFocusLn != null && initialFocusLn >= 0 && initialFocusLn < TOTAL_LINEAGE_COUNT) {
      if (!initialFocusKey) {
        setPreviewLn(initialFocusLn);
        setPreviewWpnKey(null);
      }
    }
  }, [initialFocusLn, initialFocusKey]);

  useEffect(() => {
    if (initialFocusKey) {
      const next = resolveInitFocus(initialFocusKey, safeInitLn);
      setPreviewLn(next.ln);
      setPreviewWpnKey(next.wpnKey);
      setSkinDetailOpen(true);
    }
  }, [initialFocusKey, safeInitLn]);

  useEffect(() => {
    setShowRates(false);
    if (skipModeResetRef.current) {
      skipModeResetRef.current = false;
      return;
    }
    setSkinDetailOpen(false);
  }, [mode, resetTick]);

  useEffect(() => {
    setSkinPage(0);
  }, [previewLn, skinScope]);

  const skins = engine.getSkinState();
  const unlockedWpnKeySig = skins.unlockedWeaponSkins.join('|');
  const unlockedWpnSet = useMemo(
    () => new Set(unlockedWpnKeySig ? unlockedWpnKeySig.split('|') : []),
    [unlockedWpnKeySig]
  );

  const bannerMode = 'weapon' as const;
  const focusLn: number | null = skins.focusLn ?? null;
  const focusStat: SkinStatFocus = skins.focusStat ?? 'any';
  const handleChangeFocusLn = (nextLn: number | null) => {
    if (nextLn === focusLn) return;
    engine.setSkinBannerOptions({ focusLn: nextLn });
    setGachaSpotlightKey(null);
    onRefresh();
  };
  const handleChangeFocusStat = (nextStat: SkinStatFocus) => {
    if (nextStat === focusStat) return;
    engine.setSkinBannerOptions({ focusStat: nextStat });
    setGachaSpotlightKey(null);
    onRefresh();
  };

  const tickets = engine.sect.getSkinTickets();
  const shards = Math.max(0, Math.floor(skins.shards || 0));
  const displayPity = skins.pity;
  const pityLeft = Math.max(1, SKIN_PITY_MAX - displayPity);
  const pityReady = pityLeft <= 1;
  const pityPct = Math.min(100, Math.round((displayPity / SKIN_PITY_MAX) * 100));

  const isSkinEquipped = (_kind: 'char' | 'weapon', ln: number, id: string) =>
    skins.equippedWeaponSkinByLineage[ln] === id;

  const finalizeReveal = (res: SkinPullResultItem[]) => {
    if (res && res.length > 0) {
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
          `🌟 ปลดล็อกสกินระดับ [เซียน] ใหม่! ตั้งค่าใช้งานได้ที่ 👥 ศิษย์ → 🎨 สกิน${extraStr}`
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
    }
  };

  const handlePull = (pullMode: SkinPullMode) => {
    const curTickets = engine.sect.getSkinTickets();
    const cost = pullMode === 'ticket10' ? SKIN_GACHA_COSTS.ticket10 : SKIN_GACHA_COSTS.ticket1;
    if (curTickets < cost) {
      engine.pullSkinGacha(pullMode);
      return;
    }

    const res = engine.pullSkinGacha(pullMode, {
      silentFeedback: true,
      bannerMode,
      focusLn,
      focusStat,
    });
    if (!res || res.length === 0) {
      onRefresh();
      return;
    }

    finalizeReveal(res);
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

  const equippedWpnId = skins.equippedWeaponSkinByLineage[previewLn] ?? '';

  const allGalleryEntries = useMemo(
    () =>
      WEAPON_SKIN_CATALOG.map((w) => ({
        key: `weapon_${w.id}`,
        kind: 'weapon' as const,
        id: w.id,
        style: w.style,
        fxColor: w.fxColor,
        ln: w.ln,
        category: getWeaponSkinCategory(w) as WeaponCategory | null,
        name: w.name,
        rarity: w.rarity,
        icon: w.icon,
        desc: w.desc,
        statRole: getSkinStatRole('weapon', w.id),
        unlocked: unlockedWpnSet.has(w.id),
        equipped: equippedWpnId === w.id,
      })).sort((a, b) => a.ln - b.ln || a.rarity - b.rarity),
    [unlockedWpnSet, equippedWpnId]
  );

  const disciplesSig = engine.sect
    .el_()
    .map((v) => v.sx?.ln ?? -1)
    .join(',');
  const memberCountByLn = useMemo(() => {
    const counts = new Array<number>(TOTAL_LINEAGE_COUNT).fill(0);
    if (!disciplesSig) return counts;
    for (const rawLn of disciplesSig.split(',')) {
      const ln = Number(rawLn);
      if (ln >= 0 && ln < TOTAL_LINEAGE_COUNT) counts[ln]++;
    }
    return counts;
  }, [disciplesSig]);

  const compatibleWpnEntries = useMemo(
    () =>
      allGalleryEntries.filter(
        (e) => e.category != null && canLineageUseWeaponCategory(previewLn, e.category)
      ),
    [allGalleryEntries, previewLn]
  );

  const nativeWpnEntries = useMemo(
    () => allGalleryEntries.filter((e) => e.ln === previewLn),
    [allGalleryEntries, previewLn]
  );

  const sharedCompatEntries = useMemo(
    () => compatibleWpnEntries.filter((e) => e.ln !== previewLn && e.rarity > 0),
    [compatibleWpnEntries, previewLn]
  );

  const previewWpnEntry =
    (previewWpnKey ? allGalleryEntries.find((e) => e.key === previewWpnKey) : undefined) ??
    compatibleWpnEntries.find((e) => e.equipped) ??
    nativeWpnEntries[0] ??
    compatibleWpnEntries[0] ??
    null;

  const selectedEntry = previewWpnEntry ?? allGalleryEntries[0] ?? null;

  const selectGalleryEntry = (entry: (typeof allGalleryEntries)[number]) => {
    setPreviewWpnKey(entry.key);
  };

  const visibleSkinEntries = skinScope === 'shared' ? sharedCompatEntries : nativeWpnEntries;
  const visibleUnlockedCount = visibleSkinEntries.filter((e) => e.unlocked).length;

  const inspectInGallery = (item: SkinPullResultItem) => {
    skipModeResetRef.current = true;
    setShowResultModal(false);
    setShowRates(false);
    setSkinScope('native');
    setPreviewLn(item.ln);
    setPreviewWpnKey(`weapon_${item.id}`);
    setSkinDetailOpen(true);
    onSwitchMode('skins', item.ln);
  };

  const SKIN_PAGE_SIZE = 12;
  const totalSkinPages = Math.max(1, Math.ceil(visibleSkinEntries.length / SKIN_PAGE_SIZE));
  const safeSkinPage = Math.min(skinPage, totalSkinPages - 1);
  const pagedSkinEntries = visibleSkinEntries.slice(
    safeSkinPage * SKIN_PAGE_SIZE,
    (safeSkinPage + 1) * SKIN_PAGE_SIZE
  );

  const renderPityBox = (withActions: boolean) => (
    <div className={`smBox${pityReady ? ' isWarn' : ''}`}>
      <div className="smListTop">
        <span className="smListTitle">
          {pityReady ? '✨ ครั้งหน้าการันตีเซียน 100%' : 'การันตีเซียน'}{' '}
          <span className={pityReady ? 'smAccent' : 'smMuted'}>
            {displayPity}/{SKIN_PITY_MAX}
          </span>
        </span>
        {withActions && (
          <div className="smBarGroup">
            {recentPull.length > 0 && (
              <button
                type="button"
                className="smBtn isXs isInfoSoft"
                onClick={() => setShowResultModal(true)}
              >
                ล่าสุด ({recentPull.length})
              </button>
            )}
            <button
              type="button"
              className="smBtn isXs isInfoSoft"
              onClick={() => setShowRates(true)}
            >
              เรต
            </button>
          </div>
        )}
      </div>
      <div className="smProg">
        <i className={pityReady ? 'isOk' : 'isWarn'} style={{ width: `${pityPct}%` }} />
      </div>
      <div className="smListSub">
        {([1, 2, 3] as const).map((r, idx) => (
          <span key={r}>
            {idx > 0 ? ' · ' : ''}
            <span style={{ color: toLightInk(SKIN_RARITY_COLOR[r], '#374151'), fontWeight: 600 }}>
              {SKIN_RARITY_NAME[r]}
            </span>{' '}
            {Math.round(SKIN_RARITY_RATES[r] * 100)}%
          </span>
        ))}
        {' · ซ้ำได้ 🪙+🧩'}
      </div>
    </div>
  );

  return (
    <>
      {mode === 'skins' ? (
        (() => {
          const previewLnInfo = LN[previewLn] ?? LN[0];
          const previewLnColor = `#${(previewLnInfo.c ?? 0xffd26a).toString(16).padStart(6, '0')}`;

          if (!skinDetailOpen || !selectedEntry) {
            return (
              <>
                <div className="smBody">
                  <div className="smBar">
                    <div className="smBarGroup">
                      <button
                        type="button"
                        className="smBtn isSq"
                        aria-label="สายก่อนหน้า"
                        onClick={() => {
                          setPreviewLn((previewLn + TOTAL_LINEAGE_COUNT - 1) % TOTAL_LINEAGE_COUNT);
                          setPreviewWpnKey(null);
                          setSkinScope('native');
                        }}
                      >
                        ‹
                      </button>
                      <select
                        className="smSelect"
                        aria-label="เลือกสายอาชีพ"
                        value={String(previewLn)}
                        onChange={(e) => {
                          setPreviewLn(Number(e.target.value));
                          setPreviewWpnKey(null);
                          setSkinScope('native');
                        }}
                      >
                        {LN.map((lnDef, lnIdx) => (
                          <option key={lnIdx} value={String(lnIdx)}>
                            {lnDef.i} {lnDef.n}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="smBtn isSq"
                        aria-label="สายถัดไป"
                        onClick={() => {
                          setPreviewLn((previewLn + 1) % TOTAL_LINEAGE_COUNT);
                          setPreviewWpnKey(null);
                          setSkinScope('native');
                        }}
                      >
                        ›
                      </button>
                    </div>

                    {sharedCompatEntries.length > 0 && (
                      <div className="smSeg" role="tablist" aria-label="หมวดสกิน">
                        <button
                          type="button"
                          role="tab"
                          aria-selected={skinScope === 'native'}
                          className={skinScope === 'native' ? 'on' : ''}
                          onClick={() => setSkinScope('native')}
                        >
                          ประจำสาย
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={skinScope === 'shared'}
                          className={skinScope === 'shared' ? 'on' : ''}
                          onClick={() => setSkinScope('shared')}
                        >
                          ใช้ร่วม ({sharedCompatEntries.length})
                        </button>
                      </div>
                    )}
                  </div>

                  {pagedSkinEntries.length === 0 ? (
                    <div className="smEmpty">ไม่พบอาวุธในหมวดนี้</div>
                  ) : (
                    <div className="smSkinGrid" role="list" aria-label="รายการสกินอาวุธ">
                      {pagedSkinEntries.map((entry) => {
                        const entryRcInk = toLightInk(SKIN_RARITY_COLOR[entry.rarity], '#111827');
                        const entryRates = getSkinBonusForItem(entry.kind, entry.rarity, entry.id);
                        const statSummary = formatCompactStatTags(entryRates);
                        const isCompat =
                          entry.category != null &&
                          canLineageUseWeaponCategory(previewLn, entry.category);
                        const unlockCost =
                          entry.rarity > 0
                            ? SKIN_SHARD_UNLOCK_COST[entry.rarity as 1 | 2 | 3]
                            : null;
                        const openDetail = () => {
                          selectGalleryEntry(entry);
                          setSkinDetailOpen(true);
                        };
                        return (
                          <div
                            key={entry.key}
                            role="listitem"
                            tabIndex={0}
                            className={`smSkinCard${entry.equipped ? ' isEq' : ''}${
                              !entry.unlocked ? ' isLocked' : ''
                            }${!isCompat ? ' isIncompat' : ''}${
                              selectedEntry?.key === entry.key ? ' isCur' : ''
                            }`}
                            style={{ '--rc': entryRcInk } as CSSProperties}
                            onClick={openDetail}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                openDetail();
                              }
                            }}
                          >
                            <div className="smSkinCardTop">
                              <span className="smSkinRarity" style={{ color: entryRcInk }}>
                                {SKIN_RARITY_NAME[entry.rarity]}
                              </span>
                              <span
                                className={`smSkinStatus ${
                                  !isCompat
                                    ? 'smLack'
                                    : entry.equipped
                                    ? 'smOk'
                                    : entry.unlocked
                                    ? 'smAccent'
                                    : 'smMuted'
                                }`}
                              >
                                {!isCompat
                                  ? 'ใช้ไม่ได้'
                                  : entry.equipped
                                  ? '✓ ใส่อยู่'
                                  : entry.unlocked
                                  ? 'พร้อมใส่'
                                  : unlockCost != null
                                  ? `🔒 ${unlockCost}🧩`
                                  : '🔒 ล็อค'}
                              </span>
                            </div>

                            <div className="smSkinCardArtStage">
                              <SkinArtwork
                                kind="weapon"
                                skinId={entry.id}
                                className="smSkinCardArt"
                              />
                            </div>

                            <div className="smSkinCardName" style={{ color: entryRcInk }} title={entry.name}>
                              {entry.name}
                            </div>

                            <div className="smSkinCardFoot">
                              <span className="smSkinCardStats">{statSummary}</span>
                              {entry.unlocked && isCompat && !entry.equipped && (
                                <button
                                  type="button"
                                  className="smBtn isXs isOk smSkinQuickBtn"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (engine.setEquippedWeaponSkin(previewLn, entry.id)) {
                                      onRefresh();
                                    }
                                  }}
                                >
                                  ใส่
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="smFoot isSpread">
                  {totalSkinPages > 1 ? (
                    <div className="smPager">
                      <button
                        type="button"
                        className="smBtn isSq"
                        aria-label="หน้าก่อนหน้า"
                        disabled={safeSkinPage <= 0}
                        onClick={() => setSkinPage((p) => Math.max(0, p - 1))}
                      >
                        ◀
                      </button>
                      <span>
                        {safeSkinPage + 1}/{totalSkinPages}
                      </span>
                      <button
                        type="button"
                        className="smBtn isSq"
                        aria-label="หน้าถัดไป"
                        disabled={safeSkinPage >= totalSkinPages - 1}
                        onClick={() => setSkinPage((p) => Math.min(totalSkinPages - 1, p + 1))}
                      >
                        ▶
                      </button>
                    </div>
                  ) : (
                    <span className="smMuted">
                      ปลดล็อค {visibleUnlockedCount}/{visibleSkinEntries.length} · แตะการ์ดดูโมเดล 3D
                    </span>
                  )}
                  <button
                    type="button"
                    className="smBtn isPri isFit"
                    onClick={() => onSwitchMode('gacha', previewLn)}
                  >
                    🎲 สุ่มอาวุธ
                  </button>
                </div>
              </>
            );
          }

          const rcInk = toLightInk(SKIN_RARITY_COLOR[selectedEntry.rarity], '#111827');
          const itemRates = getSkinBonusForItem(
            selectedEntry.kind,
            selectedEntry.rarity,
            selectedEntry.id
          );
          const roleMeta = SKIN_STAT_ROLE_META[selectedEntry.statRole];
          const memberCount = memberCountByLn[previewLn] ?? 0;
          const isCompat =
            selectedEntry.category != null &&
            canLineageUseWeaponCategory(previewLn, selectedEntry.category);
          const allowedText = getAllowedWeaponCategories(previewLn)
            .map((c) => WEAPON_CATEGORY_META[c].shortLabel)
            .join('/');
          const unlockCost =
            selectedEntry.rarity > 0
              ? SKIN_SHARD_UNLOCK_COST[selectedEntry.rarity as 1 | 2 | 3]
              : null;
          const curIdx = Math.max(
            0,
            visibleSkinEntries.findIndex((e) => e.key === selectedEntry.key)
          );
          const stepEntry = (delta: number) => {
            if (visibleSkinEntries.length <= 1) return;
            const nextIdx =
              (curIdx + delta + visibleSkinEntries.length) % visibleSkinEntries.length;
            selectGalleryEntry(visibleSkinEntries[nextIdx]);
          };

          return (
            <>
              <div className="smBody">
                <div className="smBar">
                  <button
                    type="button"
                    className="smBtn isXs"
                    onClick={() => setSkinDetailOpen(false)}
                  >
                    ← คลังสกิน
                  </button>
                  <div className="smBarGroup">
                    {visibleSkinEntries.length > 1 && (
                      <>
                        <button
                          type="button"
                          className="smBtn isSq"
                          aria-label="อาวุธก่อนหน้า"
                          onClick={() => stepEntry(-1)}
                        >
                          ‹
                        </button>
                        <span className="smMeta">
                          {curIdx + 1}/{visibleSkinEntries.length}
                        </span>
                        <button
                          type="button"
                          className="smBtn isSq"
                          aria-label="อาวุธถัดไป"
                          onClick={() => stepEntry(1)}
                        >
                          ›
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="smHero" style={{ '--sm-acc': previewLnColor } as CSSProperties}>
                  <div className="smHeroMedia">
                    <HeroPreviewCenter
                      locked={!selectedEntry.unlocked}
                      gender={previewGender}
                      onToggleGender={() => setPreviewGender((g) => (g === 0 ? 1 : 0))}
                      onRotateYaw={(d) => setPreviewYaw((y) => (y + d + 360) % 360)}
                    >
                      <SkinArtwork
                        kind="char"
                        skinId={getActiveCharSkin(skins, previewLn)?.id ?? ''}
                        ln={previewLn}
                        partnerSkinId={previewWpnEntry?.id}
                        gender={previewGender}
                        fullBody
                        yawDeg={previewYaw}
                      />
                    </HeroPreviewCenter>
                  </div>
                  <div className="smHeroInfo">
                    <div className="smListSub">
                      {previewLnInfo.i} {previewLnInfo.n.replace('สาย', '')} ·{' '}
                      <span style={{ color: rcInk, fontWeight: 700 }}>
                        {SKIN_RARITY_NAME[selectedEntry.rarity]}
                      </span>
                      {selectedEntry.rarity > 0 && ` · ${roleMeta.icon} ${roleMeta.label}`}
                      {' · '}
                      <span className={selectedEntry.equipped ? 'smOk' : !isCompat ? 'smLack' : 'smMuted'}>
                        {!isCompat
                          ? 'ใช้ไม่ได้'
                          : selectedEntry.equipped
                          ? `✓ ใส่อยู่ (${memberCount})`
                          : selectedEntry.unlocked
                          ? 'พร้อมใส่'
                          : '🔒 ล็อค'}
                      </span>
                    </div>
                    <h3 className="smHeroName" style={{ color: rcInk }}>
                      {selectedEntry.name}
                    </h3>
                    <div className="smHeroDesc">{selectedEntry.desc}</div>
                  </div>
                </div>

                <div className="smStats">
                  {SKIN_BONUS_ICON_META.map((m) => {
                    const pct = Math.round((itemRates[m.key] || 0) * 100);
                    return (
                      <div key={m.key} className="smStat" title={m.desc}>
                        <span>
                          {m.icon} {m.label}
                        </span>
                        <b style={pct > 0 ? { color: rcInk } : undefined}>
                          {pct > 0 ? `+${pct}%` : '—'}
                        </b>
                      </div>
                    );
                  })}
                </div>

                <div className="smNote">
                  โบนัสมีผลกับศิษย์ทั้ง{previewLnInfo.n} ({memberCount} คน) · กด ⟲/⟳ เพื่อหมุนดูโมเดล 3D
                </div>
              </div>

              <div className="smFoot">
                {!selectedEntry.unlocked ? (
                  <>
                    <button
                      type="button"
                      className="smBtn isOk"
                      disabled={unlockCost == null || shards < unlockCost}
                      onClick={() => {
                        engine.upgradeSkinWithShards(selectedEntry.kind, selectedEntry.id);
                        onRefresh();
                      }}
                    >
                      {unlockCost != null ? `ปลดล็อค (${unlockCost}🧩)` : 'ปลดล็อคไม่ได้'}
                    </button>
                    <button
                      type="button"
                      className="smBtn isPri"
                      onClick={() => onSwitchMode('gacha', previewLn)}
                    >
                      🎲 สุ่มอาวุธ
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="smBtn isInfoSoft"
                      onClick={() => onSwitchMode('gacha', previewLn)}
                    >
                      🎲 สุ่มเพิ่ม
                    </button>
                    <button
                      type="button"
                      className="smBtn isOk"
                      disabled={selectedEntry.equipped || !isCompat}
                      onClick={() => {
                        if (engine.setEquippedWeaponSkin(previewLn, selectedEntry.id)) {
                          onRefresh();
                        }
                      }}
                    >
                      {selectedEntry.equipped
                        ? '✓ ใส่อยู่แล้ว'
                        : !isCompat
                        ? `ใช้ได้เฉพาะ ${allowedText}`
                        : `ใส่ให้สายนี้`}
                    </button>
                  </>
                )}
              </div>
            </>
          );
        })()
      ) : (
        (() => {
          const bannerEntries = allGalleryEntries.filter((e) => e.rarity > 0 && e.kind === 'weapon');
          const immortalPool = bannerEntries.filter((e) => e.rarity === 3);
          const matchesFocus = (e: (typeof allGalleryEntries)[number]) =>
            (focusLn == null || e.ln === focusLn) &&
            skinMatchesStatFocus(e.kind, e.rarity, e.id, focusStat);

          let featuredPicks: typeof allGalleryEntries = [];
          if (focusLn != null) {
            featuredPicks = bannerEntries
              .filter((e) => e.ln === focusLn)
              .sort((a, b) => {
                const mA = skinMatchesStatFocus(a.kind, a.rarity, a.id, focusStat) ? 1 : 0;
                const mB = skinMatchesStatFocus(b.kind, b.rarity, b.id, focusStat) ? 1 : 0;
                if (mA !== mB) return mB - mA;
                if (a.rarity !== b.rarity) return b.rarity - a.rarity;
                return (a.unlocked ? 1 : 0) - (b.unlocked ? 1 : 0);
              })
              .slice(0, 6);
          } else {
            const statMatched = bannerEntries
              .filter(
                (e) => e.rarity === 3 && skinMatchesStatFocus(e.kind, e.rarity, e.id, focusStat)
              )
              .sort((a, b) => (a.unlocked ? 1 : 0) - (b.unlocked ? 1 : 0));
            const seenKeys = new Set<string>();
            const seenStyles = new Set<string>();
            for (const e of statMatched) {
              if (featuredPicks.length >= 6) break;
              if (seenStyles.has(e.style)) continue;
              featuredPicks.push(e);
              seenKeys.add(e.key);
              seenStyles.add(e.style);
            }
            if (featuredPicks.length < 6) {
              for (let lnIdx = 0; lnIdx < LN.length; lnIdx++) {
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
            }
          }

          const spotlightEntry =
            featuredPicks.find((p) => p.key === gachaSpotlightKey) ??
            featuredPicks.find((p) => matchesFocus(p) && !p.unlocked) ??
            featuredPicks.find((p) => !p.unlocked) ??
            featuredPicks[0] ??
            bannerEntries[0] ??
            allGalleryEntries[0];

          const spotLnInfo = spotlightEntry ? LN[spotlightEntry.ln] ?? LN[0] : LN[0];
          const spotLnColor = `#${(spotLnInfo.c ?? 0xffd26a).toString(16).padStart(6, '0')}`;
          const spotRcInk = spotlightEntry
            ? toLightInk(SKIN_RARITY_COLOR[spotlightEntry.rarity], '#92400e')
            : '#92400e';
          const pairedPartnerId = spotlightEntry
            ? getActiveCharSkin(skins, spotlightEntry.ln)?.id
            : undefined;

          return (
            <>
              <div className="smBody">
                {renderPityBox(true)}

                <div className="smGrid2">
                  <select
                    className="smSelect"
                    aria-label="ปักหมุดสายอาชีพ"
                    value={focusLn == null ? 'all' : String(focusLn)}
                    onChange={(e) => {
                      const v = e.target.value;
                      handleChangeFocusLn(v === 'all' ? null : Number(v));
                    }}
                  >
                    <option value="all">ทุกสาย (+50%)</option>
                    {LN.map((lnDef, idx) => (
                      <option key={idx} value={String(idx)}>
                        {lnDef.i} {lnDef.n.replace('สาย', '')} (+50%)
                      </option>
                    ))}
                  </select>
                  <select
                    className="smSelect"
                    aria-label="ปักหมุดแนวพลัง"
                    value={focusStat}
                    onChange={(e) => handleChangeFocusStat(e.target.value as SkinStatFocus)}
                  >
                    {SKIN_FOCUS_STAT_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.icon} {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {spotlightEntry && (
                  <div className="smHero" style={{ '--sm-acc': spotLnColor } as CSSProperties}>
                    <div className="smHeroMedia">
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
                    <div className="smHeroInfo">
                      <div className="smListSub">
                        {spotLnInfo.i} {spotLnInfo.n.replace('สาย', '')} ·{' '}
                        {SKIN_STAT_ROLE_META[spotlightEntry.statRole].icon}{' '}
                        {SKIN_STAT_ROLE_META[spotlightEntry.statRole].label} ·{' '}
                        <span className={spotlightEntry.unlocked ? 'smOk' : 'smAccent'}>
                          {spotlightEntry.unlocked
                            ? '✓ มีแล้ว'
                            : SKIN_RARITY_NAME[spotlightEntry.rarity]}
                        </span>
                      </div>
                      <h3 className="smHeroName" style={{ color: spotRcInk }}>
                        {spotlightEntry.name}
                      </h3>
                      <div className="smHeroDesc">
                        {formatSkinBonusSummary(
                          spotlightEntry.kind,
                          spotlightEntry.rarity,
                          spotlightEntry.id
                        )}
                      </div>
                      <div className="smBarGroup">
                        <button
                          type="button"
                          className="smBtn isXs isInfoSoft"
                          onClick={() => {
                            skipModeResetRef.current = true;
                            setPreviewLn(spotlightEntry.ln);
                            setPreviewWpnKey(spotlightEntry.key);
                            setSkinScope('native');
                            setSkinDetailOpen(true);
                            onSwitchMode('skins', spotlightEntry.ln);
                          }}
                        >
                          ดูในคลัง ↗
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {featuredPicks.length === 0 ? (
                  <div className="smEmpty">ไม่พบอาวุธที่ตรงตัวกรอง</div>
                ) : (
                  <div className="smFeaturedGrid" role="list" aria-label="อาวุธเด่นในตู้สุ่ม">
                    {featuredPicks.map((entry) => {
                      const rcInk = toLightInk(SKIN_RARITY_COLOR[entry.rarity], '#111827');
                      const lnInfo = LN[entry.ln] ?? LN[0];
                      const isCur = spotlightEntry?.key === entry.key;
                      return (
                        <button
                          key={entry.key}
                          type="button"
                          role="listitem"
                          className={`smFeatCard${isCur ? ' on' : ''}${entry.unlocked ? ' isOwned' : ''}`}
                          style={{ '--rc': rcInk } as CSSProperties}
                          onClick={() => setGachaSpotlightKey(entry.key)}
                        >
                          <div className="smFeatHead">
                            <span>{lnInfo.i}</span>
                            <span style={{ color: rcInk }}>
                              {entry.unlocked ? '✓' : SKIN_RARITY_NAME[entry.rarity]}
                            </span>
                          </div>
                          <SkinArtwork
                            kind="weapon"
                            skinId={entry.id}
                            className="smFeatArt"
                          />
                          <div className="smFeatName" style={{ color: rcInk }} title={entry.name}>
                            {entry.name}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="smFoot">
                <button
                  type="button"
                  className="smBtn isInfo"
                  onClick={() => handlePull('ticket1')}
                >
                  {`สุ่ม ×1 (${SKIN_GACHA_COSTS.ticket1}🎫)`}
                </button>
                <button
                  type="button"
                  className="smBtn isPri"
                  onClick={() => handlePull('ticket10')}
                >
                  {`สุ่ม ×10 (${SKIN_GACHA_COSTS.ticket10}🎫)`}
                </button>
              </div>
            </>
          );
        })()
      )}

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
                        <span style={{ color: toLightInk(SKIN_RARITY_COLOR[r], '#374151'), fontWeight: 700 }}>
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
                <div className="smNote">ปักหมุดสาย +50% · การันตีเซียนทุก {SKIN_PITY_MAX} ครั้ง · +1🧩/ครั้ง</div>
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

      {showResultModal && recentPull.length > 0 && (() => {
        const safeIdx = Math.min(focusedResultIdx, recentPull.length - 1);
        const focusedItem = recentPull[safeIdx] ?? recentPull[0];
        const focusedRcInk = toLightInk(SKIN_RARITY_COLOR[focusedItem.rarity], '#111827');
        const focusedLn = LN[focusedItem.ln];
        const newCount = recentPull.filter((x) => x.isNew).length;
        const alreadyEq = isSkinEquipped(focusedItem.kind, focusedItem.ln, focusedItem.id);
        const totalShards = recentPull.reduce((s, x) => s + (x.grantedShards || 0), 0);
        const dupCoins = recentPull.reduce((s, x) => s + (x.refundCoins || 0), 0);
        const dropLuck = recentPull.reduce((s, x) => s + (x.bonusLuckTokens || 0), 0);

        return (
          <div
            className="smSheetBackdrop"
            onClick={(e) => {
              e.stopPropagation();
              setShowResultModal(false);
            }}
          >
            <div className="smSheet isWide" onClick={(e) => e.stopPropagation()}>
              <div className="smHead">
                <div className="smHeadRow">
                  <div className="smHeadLeft">
                    <h3 className="smTitle">ผลสุ่ม ({recentPull.length})</h3>
                    <span className="smMeta">
                      ใหม่ {newCount} · 🎫 {tickets.toLocaleString('en')}
                      {totalShards > 0 ? ` · +${totalShards}🧩` : ''}
                      {dupCoins > 0 ? ` · +${dupCoins}🪙` : ''}
                      {dropLuck > 0 ? ` · +${dropLuck}🧿` : ''}
                    </span>
                  </div>
                  <div className="smHeadRight">
                    {newCount > 0 && (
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
                <div className={`smRevealGrid${recentPull.length === 1 ? ' isSingle' : ''}`}>
                  {recentPull.map((it, idx) => {
                    const rcInk = toLightInk(SKIN_RARITY_COLOR[it.rarity], '#111827');
                    const isFocused = idx === safeIdx;
                    return (
                      <button
                        key={`${revealSeq}_${idx}_${it.id}`}
                        type="button"
                        className={`smRevealCell${isFocused ? ' on' : ''}`}
                        style={{ '--rc': rcInk } as CSSProperties}
                        onClick={() => setFocusedResultIdx(idx)}
                      >
                        <SkinArtwork
                          kind={it.kind}
                          skinId={it.id}
                          gender={previewGender}
                          className="smRevealArt"
                        />
                        <div className="smListMain">
                          <b style={{ color: rcInk }}>{it.name}</b>
                          <small className={it.isNew ? 'smOk' : ''}>
                            {it.isNew ? 'NEW' : `+${it.refundCoins}🪙`}
                          </small>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="smSpotlight">
                  <SkinArtwork
                    kind={focusedItem.kind}
                    skinId={focusedItem.id}
                    gender={previewGender}
                    className="smSpotArt"
                  />
                  <div className="smListMain">
                    <div className="smListTop">
                      <span className="smListTitle" style={{ color: focusedRcInk }}>
                        {focusedItem.name}
                      </span>
                      <span className={focusedItem.isNew ? 'smOk' : 'smMuted'}>
                        {SKIN_RARITY_NAME[focusedItem.rarity]} ·{' '}
                        {focusedItem.isNew ? 'ใหม่' : `+${focusedItem.refundCoins}🪙`}
                      </span>
                    </div>
                    <div className="smListSub">
                      {focusedLn ? `${focusedLn.i} ${focusedLn.n.replace('สาย', '')} · ` : ''}
                      {formatSkinBonusSummary(focusedItem.kind, focusedItem.rarity, focusedItem.id)}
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
                    <button
                      type="button"
                      className="smBtn isXs isInfoSoft"
                      onClick={() => inspectInGallery(focusedItem)}
                    >
                      ดูในคลัง
                    </button>
                  </div>
                </div>
              </div>

              <div className="smFoot">
                <button
                  type="button"
                  className="smBtn isInfo"
                  onClick={() => handlePull('ticket1')}
                >
                  สุ่มอีก ×1 ({SKIN_GACHA_COSTS.ticket1}🎫)
                </button>
                <button
                  type="button"
                  className="smBtn isPri"
                  onClick={() => handlePull('ticket10')}
                >
                  สุ่มอีก ×10 ({SKIN_GACHA_COSTS.ticket10}🎫)
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
}
