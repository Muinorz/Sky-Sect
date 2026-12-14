import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { LN } from '../game/constants';
import type { SkySectEngine } from '../game/engine';
import { QUEST_TICKET_SUMMARY } from '../game/sectLevel';
import {
  CHAR_SKIN_CATALOG,
  SKIN_GACHA_COSTS,
  SKIN_PITY_MAX,
  SKIN_RARITY_COLOR,
  SKIN_RARITY_NAME,
  SKIN_RARITY_RATES,
  SKIN_TICKET_BOSS_RATES,
  WEAPON_SKIN_CATALOG,
  formatSkinBonusChips,
  formatSkinBonusSummary,
  getActiveCharSkin,
  getActiveWeaponSkin,
  getCharSkinDef,
  getSkinBonusForItem,
  getSkinCollectionStats,
  getSkinDuplicateRefund,
  getWeaponSkinDef,
  type SkinBonusRates,
} from '../game/skins';
import type { SkinPullResultItem } from '../types/game';
import { HeroPreviewCenter, SkinArtwork, useTurntableDrag } from './SectArtwork';

export type SkinModalTab = 'gallery' | 'gacha';

interface SkinWorkspaceProps {
  engine: SkySectEngine;
  mode: 'skins' | 'gacha';
  initialFocusLn?: number | null;
  initialFocusKey?: string | null;
  onSwitchMode: (mode: 'skins' | 'gacha', focusLn?: number | null) => void;
  onOpenQuests?: () => void;
  onClose: () => void;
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
  { key: 'qiPct', icon: '💫', label: 'ปราณ', desc: 'เพิ่มปราณและสกิลทั้งสาย' },
  { key: 'mechPct', icon: '🏹', label: 'ค่ายกล', desc: 'เพิ่มค่ายกลและยิงไกล' },
  { key: 'spdPct', icon: '💨', label: 'เร็ว', desc: 'เพิ่มความเร็ววิ่งทั้งสาย' },
];

function SkinCauldronSvg({
  forgePhase,
  forgeMode,
  pityReady,
}: {
  forgePhase: 'idle' | 'channel' | 'burst';
  forgeMode: SkinPullMode | null;
  pityReady: boolean;
}) {
  const isTenPull = forgeMode === 'ticket10';
  const flamePrimary = pityReady ? '#ffe57f' : isTenPull ? '#ffd058' : '#e8b84b';
  const flameCore = pityReady ? '#fffce0' : isTenPull ? '#fff5cc' : '#fff0b8';
  const isForging = forgePhase !== 'idle';

  const orbCoords = [
    { x: 90, y: 18, color: '#ff7a3c', glyph: '火' },
    { x: 158, y: 68, color: '#dfa94c', glyph: '土' },
    { x: 132, y: 148, color: '#5cd4a6', glyph: '風' },
    { x: 48, y: 148, color: '#5db8ff', glyph: '水' },
    { x: 22, y: 68, color: '#ffe28a', glyph: '金' },
  ];

  return (
    <div
      className={`forgeCauldronWrap${isForging ? ' isForging' : ''}${
        forgePhase === 'channel' ? ' isChannel' : forgePhase === 'burst' ? ' isBurst' : ''
      }${pityReady ? ' isPityReady' : ''}`}
      style={
        {
          '--el-primary': flamePrimary,
          '--el-core': flameCore,
          '--el-glow': pityReady
            ? 'rgba(255, 224, 112, 0.64)'
            : isTenPull
            ? 'rgba(255, 206, 94, 0.52)'
            : 'rgba(232, 184, 75, 0.42)',
        } as CSSProperties
      }
      aria-hidden="true"
    >
      <svg viewBox="0 0 180 180" className="forgeCauldronSvg">
        <defs>
          <radialGradient id="skinAuraGrad" cx="50%" cy="48%" r="50%">
            <stop offset="0%" stopColor={flameCore} stopOpacity="0.65" />
            <stop offset="44%" stopColor={flamePrimary} stopOpacity="0.3" />
            <stop offset="100%" stopColor={flamePrimary} stopOpacity="0" />
          </radialGradient>
          <linearGradient id="skinBeamGrad" x1="50%" y1="100%" x2="50%" y2="0%">
            <stop offset="0%" stopColor={flameCore} stopOpacity="0.96" />
            <stop offset="55%" stopColor={flamePrimary} stopOpacity="0.62" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="skinBronzeBodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8d6833" />
            <stop offset="35%" stopColor="#583c1b" />
            <stop offset="75%" stopColor="#35210e" />
            <stop offset="100%" stopColor="#6e4d23" />
          </linearGradient>
          <linearGradient id="skinBronzeRimGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6b4a1f" />
            <stop offset="32%" stopColor="#e2bc6b" />
            <stop offset="55%" stopColor="#b08135" />
            <stop offset="80%" stopColor="#efd086" />
            <stop offset="100%" stopColor="#5f3f19" />
          </linearGradient>
          <linearGradient id="skinFlameOuterGrad" x1="50%" y1="100%" x2="50%" y2="0%">
            <stop offset="0%" stopColor={flamePrimary} stopOpacity="0.96" />
            <stop offset="62%" stopColor={flameCore} stopOpacity="0.88" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.2" />
          </linearGradient>
          <linearGradient id="skinFlameInnerGrad" x1="50%" y1="100%" x2="50%" y2="0%">
            <stop offset="0%" stopColor={flameCore} stopOpacity="0.98" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.88" />
          </linearGradient>
        </defs>

        <circle cx="90" cy="86" r="80" fill="url(#skinAuraGrad)" className="forgeHalo" />

        <g className="forgeSealRing">
          <circle
            cx="90"
            cy="90"
            r="75"
            fill="none"
            stroke="rgba(226, 188, 107, 0.36)"
            strokeWidth="1.2"
            strokeDasharray="6 4"
          />
          <circle
            cx="90"
            cy="90"
            r="66"
            fill="none"
            stroke={flamePrimary}
            strokeOpacity="0.34"
            strokeWidth="1"
          />
        </g>

        <g className="forgeInnerArray">
          <polygon
            points="90,26 135,45 154,90 135,135 90,154 45,135 26,90 45,45"
            fill="none"
            stroke="rgba(255, 224, 134, 0.28)"
            strokeWidth="1"
          />
          <rect
            x="48"
            y="48"
            width="84"
            height="84"
            fill="none"
            stroke={flamePrimary}
            strokeOpacity="0.22"
            strokeWidth="0.9"
            transform="rotate(22.5 90 90)"
          />
        </g>

        <g className="forgeOrbitGroup">
          {orbCoords.map((o) => (
            <g key={o.glyph} className="forgeOrbitNode">
              <circle cx={o.x} cy={o.y} r="7.5" fill={o.color} fillOpacity="0.22" />
              <circle
                cx={o.x}
                cy={o.y}
                r="4.2"
                fill={o.color}
                stroke="#fff6dc"
                strokeWidth="0.7"
              />
            </g>
          ))}
        </g>

        <rect x="64" y="-8" width="52" height="104" rx="22" fill="url(#skinBeamGrad)" className="forgeBeam" />
        <circle
          cx="90"
          cy="86"
          r="26"
          fill="none"
          stroke={flameCore}
          strokeWidth="2.5"
          className="forgeShockRing"
        />

        <g className="forgeEmbers">
          <circle cx="67" cy="60" r="2.2" fill={flameCore} className="forgeEmber e1" />
          <circle cx="112" cy="54" r="1.9" fill={flamePrimary} className="forgeEmber e2" />
          <circle cx="80" cy="40" r="1.6" fill="#fff7d6" className="forgeEmber e3" />
          <circle cx="103" cy="44" r="2.1" fill={flameCore} className="forgeEmber e4" />
        </g>

        <g className="forgeFlameGroup">
          <path
            d="M64 84 C58 64 72 48 90 28 C108 48 122 64 116 84 C109 94 71 94 64 84 Z"
            fill="url(#skinFlameOuterGrad)"
          />
          <path
            d="M75 84 C72 70 81 58 90 44 C99 58 108 70 105 84 C100 90 80 90 75 84 Z"
            fill="url(#skinFlameInnerGrad)"
          />
          <text x="90" y="74" textAnchor="middle" className="forgeFlameGlyph" fill="#2b1404">
            幻
          </text>
        </g>

        <g className="forgeBronzeBody">
          <ellipse cx="90" cy="154" rx="52" ry="8" fill="rgba(12, 6, 2, 0.72)" />
          <path
            d="M60 124 L52 149 C51 152 56 154 60 151 L70 128 Z"
            fill="url(#skinBronzeBodyGrad)"
            stroke="#c99d4a"
            strokeWidth="1.1"
          />
          <path
            d="M120 124 L128 149 C129 152 124 154 120 151 L110 128 Z"
            fill="url(#skinBronzeBodyGrad)"
            stroke="#c99d4a"
            strokeWidth="1.1"
          />
          <path
            d="M84 128 L86 153 C87 156 93 156 94 153 L96 128 Z"
            fill="url(#skinBronzeBodyGrad)"
            stroke="#c99d4a"
            strokeWidth="1.1"
          />
          <path
            d="M50 86 C48 118 65 135 90 135 C115 135 132 118 130 86 Z"
            fill="url(#skinBronzeBodyGrad)"
            stroke="#d7ae5a"
            strokeWidth="1.6"
          />
          <circle cx="90" cy="112" r="9" fill="#241307" stroke="#e4be6d" strokeWidth="1.4" />
          <circle cx="90" cy="112" r="5" fill={flamePrimary} className="forgeBellyGem" />
          <ellipse
            cx="90"
            cy="86"
            rx="42"
            ry="7.5"
            fill="#201005"
            stroke="url(#skinBronzeRimGrad)"
            strokeWidth="3.2"
          />
          <ellipse cx="90" cy="86" rx="34" ry="4.2" fill={flamePrimary} fillOpacity="0.45" />
        </g>
      </svg>
    </div>
  );
}

export function SkinWorkspace({
  engine,
  mode,
  initialFocusLn = null,
  initialFocusKey = null,
  onSwitchMode,
  onOpenQuests,
  onClose,
  onRefresh,
}: SkinWorkspaceProps) {
  const safeInitLn =
    initialFocusLn != null && initialFocusLn >= 0 && initialFocusLn <= 5 ? initialFocusLn : null;
  const resolveInitFocus = (key: string | null, lnHint: number | null) => {
    if (key?.startsWith('char_')) {
      const def = getCharSkinDef(key.slice(5));
      return {
        ln: def?.ln ?? lnHint ?? 0,
        charKey: key,
        wpnKey: null as string | null,
        kind: 'char' as const,
      };
    }
    if (key?.startsWith('weapon_')) {
      const def = getWeaponSkinDef(key.slice(7));
      return {
        ln: def?.ln ?? lnHint ?? 0,
        charKey: null as string | null,
        wpnKey: key,
        kind: 'weapon' as const,
      };
    }
    return {
      ln: lnHint ?? 0,
      charKey: null as string | null,
      wpnKey: null as string | null,
      kind: 'char' as const,
    };
  };
  const initState = resolveInitFocus(initialFocusKey, safeInitLn);
  const [previewLn, setPreviewLn] = useState<number>(initState.ln);
  const [previewCharKey, setPreviewCharKey] = useState<string | null>(initState.charKey);
  const [previewWpnKey, setPreviewWpnKey] = useState<string | null>(initState.wpnKey);
  const [focusedKind, setFocusedKind] = useState<'char' | 'weapon'>(initState.kind);
  const [previewGender, setPreviewGender] = useState<0 | 1>(0);
  const { yawDeg, setYawDeg, rotateStep, bindDrag } = useTurntableDrag(15);
  const [showRates, setShowRates] = useState(false);

  const [recentPull, setRecentPull] = useState<SkinPullResultItem[]>([]);
  const [showResultModal, setShowResultModal] = useState(false);
  const [focusedResultIdx, setFocusedResultIdx] = useState<number>(0);
  const [resultPage, setResultPage] = useState(0);
  const [isCompactViewport, setIsCompactViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 780 : false
  );
  const [forgePhase, setForgePhase] = useState<'idle' | 'channel' | 'burst'>('idle');
  const [forgeMode, setForgeMode] = useState<SkinPullMode | null>(null);
  const [revealSeq, setRevealSeq] = useState(0);

  const forgeTimerRef = useRef<number | null>(null);
  const forgeBurstTimerRef = useRef<number | null>(null);
  const activeModeRef = useRef<SkinPullMode | null>(null);
  const isPulling = forgePhase !== 'idle';

  useEffect(() => {
    const onResize = () => {
      setIsCompactViewport(window.innerWidth <= 780);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (initialFocusLn != null && initialFocusLn >= 0 && initialFocusLn <= 5) {
      if (!initialFocusKey) {
        setPreviewLn(initialFocusLn);
        setPreviewCharKey(null);
        setPreviewWpnKey(null);
      }
    }
  }, [initialFocusLn, initialFocusKey]);

  useEffect(() => {
    if (initialFocusKey) {
      const next = resolveInitFocus(initialFocusKey, safeInitLn);
      setPreviewLn(next.ln);
      setPreviewCharKey(next.charKey);
      setPreviewWpnKey(next.wpnKey);
      setFocusedKind(next.kind);
    }
  }, [initialFocusKey, safeInitLn]);

  useEffect(() => {
    setShowRates(false);
    setYawDeg(15);
  }, [mode, setYawDeg]);

  const clearTimers = () => {
    if (forgeTimerRef.current != null) {
      window.clearTimeout(forgeTimerRef.current);
      forgeTimerRef.current = null;
    }
    if (forgeBurstTimerRef.current != null) {
      window.clearTimeout(forgeBurstTimerRef.current);
      forgeBurstTimerRef.current = null;
    }
  };

  useEffect(() => () => clearTimers(), []);

  const skins = engine.getSkinState();
  const colStats = getSkinCollectionStats(skins);
  const unlockedCharSet = new Set(skins.unlockedCharSkins);
  const unlockedWpnSet = new Set(skins.unlockedWeaponSkins);

  const gems = Math.floor(engine.gems);
  const tickets = engine.sect.getSkinTickets();
  const pityLeft = Math.max(1, SKIN_PITY_MAX - skins.pity);
  const pityReady = pityLeft <= 1;
  const pityPct = Math.min(100, Math.round((skins.pity / SKIN_PITY_MAX) * 100));

  const isSkinEquipped = (kind: 'char' | 'weapon', ln: number, id: string) =>
    kind === 'char'
      ? skins.equippedCharSkinByLineage[ln] === id
      : skins.equippedWeaponSkinByLineage[ln] === id;

  const finalizePull = (pullMode: SkinPullMode) => {
    clearTimers();
    activeModeRef.current = null;
    const res = engine.pullSkinGacha(pullMode);
    setForgePhase('idle');
    setForgeMode(null);
    if (res && res.length > 0) {
      let bestIdx = 0;
      let bestRank = -1;
      res.forEach((it, idx) => {
        const rank = it.rarity * 10 + (it.isNew ? 5 : 0);
        if (rank > bestRank) {
          bestRank = rank;
          bestIdx = idx;
        }
      });
      setRecentPull(res);
      setFocusedResultIdx(bestIdx);
      setResultPage(isCompactViewport ? Math.floor(bestIdx / 4) : 0);
      setShowResultModal(true);
      setRevealSeq((s) => s + 1);
      onRefresh();
    }
  };

  const handlePull = (pullMode: SkinPullMode) => {
    if (isPulling) return;
    const cost = pullMode === 'ticket10' ? SKIN_GACHA_COSTS.ticket10 : SKIN_GACHA_COSTS.ticket1;
    if (tickets < cost) {
      engine.pullSkinGacha(pullMode);
      return;
    }

    setShowResultModal(false);
    clearTimers();
    activeModeRef.current = pullMode;
    setForgeMode(pullMode);
    setForgePhase('channel');
    forgeBurstTimerRef.current = window.setTimeout(() => {
      setForgePhase('burst');
    }, 360);
    forgeTimerRef.current = window.setTimeout(() => {
      finalizePull(pullMode);
    }, 620);
  };

  const skipPullAnim = () => {
    if (!isPulling || !activeModeRef.current) return;
    finalizePull(activeModeRef.current);
  };

  const equipPulledSkin = (item: SkinPullResultItem) => {
    const ok =
      item.kind === 'char'
        ? engine.setEquippedCharSkin(item.ln, item.id)
        : engine.setEquippedWeaponSkin(item.ln, item.id);
    if (ok) {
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
      const ok =
        it.kind === 'char'
          ? engine.setEquippedCharSkin(it.ln, it.id)
          : engine.setEquippedWeaponSkin(it.ln, it.id);
      if (ok) count++;
    }
    if (count > 0) {
      engine.toast(`✨ อัปเดตสกินใหม่ ${count} รายการให้ทั้งสายแล้ว!`);
      onRefresh();
    }
  };

  const allGalleryEntries = [
    ...CHAR_SKIN_CATALOG.map((c) => ({
      key: `char_${c.id}`,
      kind: 'char' as const,
      id: c.id,
      ln: c.ln,
      name: c.name,
      rarity: c.rarity,
      icon: c.icon,
      desc: c.desc,
      unlocked: unlockedCharSet.has(c.id),
      equipped: isSkinEquipped('char', c.ln, c.id),
    })),
    ...WEAPON_SKIN_CATALOG.map((w) => ({
      key: `weapon_${w.id}`,
      kind: 'weapon' as const,
      id: w.id,
      ln: w.ln,
      name: w.name,
      rarity: w.rarity,
      icon: w.icon,
      desc: w.desc,
      unlocked: unlockedWpnSet.has(w.id),
      equipped: isSkinEquipped('weapon', w.ln, w.id),
    })),
  ].sort(
    (a, b) =>
      a.ln - b.ln ||
      (a.kind === b.kind ? 0 : a.kind === 'char' ? -1 : 1) ||
      a.rarity - b.rarity
  );

  const lineageCharEntries = allGalleryEntries.filter(
    (e) => e.ln === previewLn && e.kind === 'char'
  );
  const lineageWpnEntries = allGalleryEntries.filter(
    (e) => e.ln === previewLn && e.kind === 'weapon'
  );
  const previewCharEntry =
    lineageCharEntries.find((e) => e.key === previewCharKey) ??
    lineageCharEntries.find((e) => e.equipped) ??
    lineageCharEntries[0] ??
    null;
  const previewWpnEntry =
    lineageWpnEntries.find((e) => e.key === previewWpnKey) ??
    lineageWpnEntries.find((e) => e.equipped) ??
    lineageWpnEntries[0] ??
    null;

  const selectedEntry =
    (focusedKind === 'weapon'
      ? previewWpnEntry ?? previewCharEntry
      : previewCharEntry ?? previewWpnEntry) ??
    allGalleryEntries[0] ??
    null;

  const selectGalleryEntry = (entry: (typeof allGalleryEntries)[number]) => {
    if (entry.ln !== previewLn) {
      setPreviewLn(entry.ln);
      setPreviewCharKey(entry.kind === 'char' ? entry.key : null);
      setPreviewWpnKey(entry.kind === 'weapon' ? entry.key : null);
    } else if (entry.kind === 'char') {
      setPreviewCharKey(entry.key);
    } else {
      setPreviewWpnKey(entry.key);
    }
    setFocusedKind(entry.kind);
  };

  const gallerySections = LN.map((lnDef, lnIdx) => {
    const items = allGalleryEntries.filter((e) => e.ln === lnIdx);
    if (items.length === 0) return null;
    const unlockedCount = items.filter((e) => e.unlocked).length;
    return {
      lnIdx,
      lnDef,
      items,
      unlockedCount,
    };
  }).filter((s): s is NonNullable<typeof s> => s !== null);

  const inspectInGallery = (item: SkinPullResultItem) => {
    setShowResultModal(false);
    setShowRates(false);
    setPreviewLn(item.ln);
    setPreviewCharKey(item.kind === 'char' ? `char_${item.id}` : null);
    setPreviewWpnKey(item.kind === 'weapon' ? `weapon_${item.id}` : null);
    setFocusedKind(item.kind);
    onSwitchMode('skins', item.ln);
  };

  return (
    <>
      {mode === 'skins' ? (
        <>
          <div className="cardBody rosterShowcaseBody">
            {selectedEntry && (() => {
              const rc = SKIN_RARITY_COLOR[selectedEntry.rarity];
              const lnInfo = LN[selectedEntry.ln] ?? LN[0];
              const itemRates = getSkinBonusForItem(selectedEntry.kind, selectedEntry.rarity);
              const memberCount = engine.sect.el_().filter((v) => v.sx && v.sx.ln === selectedEntry.ln).length;

              return (
                <>
                  <div className="rosterTopHalf" style={{ '--rc': rc } as CSSProperties}>
                    {/* Top 2-Row Equal-Height Info Strip (matches Disciple Roster) */}
                    <div className="rosterTopInfoRow isSkinStrip">
                      <div className="rosterTopInfoCell">
                        <div className="rosterHeroIdent">
                          <h3 style={{ color: rc }}>{selectedEntry.name}</h3>
                        </div>
                        <div className="rosterHeroMeta">
                          <span>{lnInfo.i} {lnInfo.n}</span>
                          <span aria-hidden="true">·</span>
                          <span>{selectedEntry.kind === 'char' ? 'ชุด' : 'อาวุธ'}</span>
                          <span aria-hidden="true">·</span>
                          <span style={{ color: rc }}>
                            ระดับ{SKIN_RARITY_NAME[selectedEntry.rarity]}
                          </span>
                        </div>
                      </div>

                      <div className="rosterTopInfoCell isVitals">
                        <div className="rosterHeroCpLine" title="จำนวนศิษย์ในสายนี้ที่ได้รับโบนัส">
                          <span>👥 ในสาย</span>
                          <b>{memberCount} คน</b>
                        </div>
                        <div className="skinVitalsSub">
                          <span
                            style={{
                              color: selectedEntry.equipped
                                ? '#9ff2af'
                                : selectedEntry.unlocked
                                ? '#ffe28a'
                                : '#ffb4a8',
                            }}
                          >
                            {selectedEntry.equipped
                              ? '✓ สวมใส่อยู่'
                              : selectedEntry.unlocked
                              ? '🔓 ปลดล็อคแล้ว'
                              : '🔒 ยังไม่ปลดล็อค'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Weapon Slot (Left) | Unframed 3D Skin Hero (Center) | Outfit Slot (Right) */}
                    <div className="rosterGearStage isSkinStage">
                      <div className="rosterGearSide isSkinLeft">
                        <button
                          type="button"
                          className={`rosterSlotBtn isWeaponSlot${
                            focusedKind === 'weapon' ? ' isActiveSkinSlot' : ''
                          }`}
                          style={
                            previewWpnEntry
                              ? ({ '--rar-color': SKIN_RARITY_COLOR[previewWpnEntry.rarity] } as CSSProperties)
                              : undefined
                          }
                          aria-label={
                            previewWpnEntry
                              ? `สกินอาวุธในพรีวิว: ${previewWpnEntry.name}`
                              : 'สกินอาวุธ'
                          }
                          title={
                            previewWpnEntry
                              ? `อาวุธที่แสดง: ${previewWpnEntry.name} (คลิกเพื่อดูรายละเอียด)`
                              : 'สกินอาวุธ'
                          }
                          disabled={!previewWpnEntry}
                          onClick={() => setFocusedKind('weapon')}
                        >
                          {previewWpnEntry ? (
                            <SkinArtwork
                              kind="weapon"
                              skinId={previewWpnEntry.id}
                              gender={previewGender}
                              className="rosterSlotArt"
                            />
                          ) : (
                            <span className="skinPartnerEmpty">🗡️</span>
                          )}
                        </button>
                        <span
                          className={`skinSideCaption${focusedKind === 'weapon' ? ' isActive' : ''}`}
                        >
                          🗡️ อาวุธ
                        </span>
                      </div>

                      <HeroPreviewCenter
                        dragProps={bindDrag}
                        locked={!selectedEntry.unlocked}
                        title="ลากซ้าย-ขวาเพื่อหมุนดูสกิน 360°"
                        gender={previewGender}
                        onToggleGender={() => setPreviewGender((g) => (g === 0 ? 1 : 0))}
                        onRotate={() => rotateStep(90)}
                      >
                        <SkinArtwork
                          kind="char"
                          skinId={previewCharEntry?.id ?? getActiveCharSkin(skins, selectedEntry.ln)?.id ?? ''}
                          partnerSkinId={previewWpnEntry?.id}
                          gender={previewGender}
                          fullBody
                          yawDeg={yawDeg}
                          className="rosterHeroFullImg"
                        />
                      </HeroPreviewCenter>

                      <div className="rosterGearSide isSkinRight">
                        <button
                          type="button"
                          className={`rosterSlotBtn isWeaponSlot${
                            focusedKind === 'char' ? ' isActiveSkinSlot' : ''
                          }`}
                          style={
                            previewCharEntry
                              ? ({ '--rar-color': SKIN_RARITY_COLOR[previewCharEntry.rarity] } as CSSProperties)
                              : undefined
                          }
                          aria-label={
                            previewCharEntry
                              ? `สกินชุดในพรีวิว: ${previewCharEntry.name}`
                              : 'สกินชุด'
                          }
                          title={
                            previewCharEntry
                              ? `ชุดที่แสดง: ${previewCharEntry.name} (คลิกเพื่อดูรายละเอียด)`
                              : 'สกินชุด'
                          }
                          disabled={!previewCharEntry}
                          onClick={() => setFocusedKind('char')}
                        >
                          {previewCharEntry ? (
                            <SkinArtwork
                              kind="char"
                              skinId={previewCharEntry.id}
                              gender={previewGender}
                              className="rosterSlotArt"
                            />
                          ) : (
                            <span className="skinPartnerEmpty">👤</span>
                          )}
                        </button>
                        <span
                          className={`skinSideCaption${focusedKind === 'char' ? ' isActive' : ''}`}
                        >
                          👤 ชุด
                        </span>
                      </div>
                    </div>

                    {/* Inline Details & 6-Stat Bonuses */}
                    <div className="skinInlineInfoBox">
                      <div className="skinInlineDesc" title={selectedEntry.desc}>
                        <span aria-hidden="true">📖</span>
                        <span>{selectedEntry.desc}</span>
                      </div>
                      <div className="skinInlineBonusGrid">
                        {SKIN_BONUS_ICON_META.map((m) => {
                          const pct = Math.round((itemRates[m.key] || 0) * 100);
                          return (
                            <div
                              key={m.key}
                              className={`skinInlineBonusCell${pct > 0 ? '' : ' isZero'}`}
                              title={m.desc}
                            >
                              <span>{m.icon} {m.label}</span>
                              <b style={pct > 0 ? { color: rc } : undefined}>
                                {pct > 0 ? `+${pct}%` : '0%'}
                              </b>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </>
              );
            })()}

            {/* Bottom Scrollable Lineage-Separated Skin Sections (No Filter Strip) */}
            <div className="rosterCardsSection">
              <div className="skinSectionsScroll">
                {gallerySections.map((sec) => (
                  <div key={sec.lnIdx} className="skinLineageSection">
                    <div className="skinLineageSectionHead">
                      <span className="skinLineageSectionTitle">
                        <span aria-hidden="true">{sec.lnDef.i}</span>
                        <span>{sec.lnDef.n}</span>
                      </span>
                      <span className="skinLineageSectionCount">
                        ปลดล็อค {sec.unlockedCount}/{sec.items.length}
                      </span>
                    </div>

                    <div className="rosterCardsGrid4 isSkinCardsGrid">
                      {sec.items.map((entry) => {
                        const entryRc = SKIN_RARITY_COLOR[entry.rarity];
                        const isSel = selectedEntry?.key === entry.key;
                        const isPairPreview =
                          !isSel &&
                          (entry.key === previewCharEntry?.key ||
                            entry.key === previewWpnEntry?.key);
                        const entryLn = LN[entry.ln] ?? LN[0];
                        return (
                          <button
                            key={entry.key}
                            type="button"
                            className={`rosterFullCard isSkinGridCard${isSel ? ' isSelected' : ''}${
                              isPairPreview ? ' isInPreview' : ''
                            }${entry.equipped ? ' isEquipped' : ''}${
                              entry.unlocked ? '' : ' isLocked'
                            }`}
                            style={{ '--rc': entryRc } as CSSProperties}
                            onClick={() => selectGalleryEntry(entry)}
                          >
                            <div className="skinGridCardTop">
                              <span className="skinGridCardMeta">
                                <span aria-hidden="true">{entryLn.i}</span>
                                <span>{entry.kind === 'char' ? 'ชุด' : 'อาวุธ'}</span>
                              </span>
                              <span
                                className={`skinGridCardStatus${
                                  entry.equipped ? ' isEq' : !entry.unlocked ? ' isLock' : ''
                                }`}
                                style={
                                  entry.unlocked && !entry.equipped ? { color: entryRc } : undefined
                                }
                              >
                                {entry.equipped
                                  ? '✓ ใส่'
                                  : !entry.unlocked
                                  ? '🔒'
                                  : SKIN_RARITY_NAME[entry.rarity]}
                              </span>
                            </div>
                            <div className="rosterFullCardArt">
                              <SkinArtwork
                                kind={entry.kind}
                                skinId={entry.id}
                                gender={previewGender}
                              />
                            </div>
                            <div className="rosterFullCardName" style={{ color: entryRc }}>
                              {entry.name}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="cardFoot rosterFoot">
            {selectedEntry &&
              (!selectedEntry.unlocked ? (
                <button
                  type="button"
                  className="btn sm"
                  onClick={() => onSwitchMode('gacha')}
                >
                  🎲 สุ่มปลดล็อค
                </button>
              ) : selectedEntry.equipped ? (
                <button type="button" className="btn sec sm" disabled>
                  ✓ สวมใส่อยู่
                </button>
              ) : (
                <button
                  type="button"
                  className="btn sm"
                  onClick={() => {
                    const ok =
                      selectedEntry.kind === 'char'
                        ? engine.setEquippedCharSkin(selectedEntry.ln, selectedEntry.id)
                        : engine.setEquippedWeaponSkin(selectedEntry.ln, selectedEntry.id);
                    if (ok) {
                      onRefresh();
                    }
                  }}
                >
                  {selectedEntry.kind === 'char' ? '✨ สวมใส่ชุดนี้' : '✨ สวมใส่อาวุธนี้'}
                </button>
              ))}
            <button type="button" className="btn sec sm" onClick={onClose}>
              ปิด
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="cardBody forgeBody">
            <div className="skinSubModeBar" role="tablist" aria-label="มุมมองหน้าอัญเชิญสกิน">
              <button
                type="button"
                role="tab"
                aria-selected={!showRates}
                className={!showRates ? 'on' : ''}
                onClick={() => setShowRates(false)}
              >
                ✨ แท่นอัญเชิญ
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={showRates}
                className={showRates ? 'on' : ''}
                onClick={() => setShowRates(true)}
              >
                📊 เรต &amp; แหล่งตั๋ว
              </button>
            </div>

            {!showRates ? (
              (() => {
                const immortalPool = allGalleryEntries.filter((e) => e.rarity === 3);
                const featuredPicks: typeof allGalleryEntries = [];
                const seenLn = new Set<number>();
                for (const item of [
                  ...immortalPool.filter((e) => !e.unlocked),
                  ...immortalPool,
                ]) {
                  if (featuredPicks.length >= 4) break;
                  if (featuredPicks.some((p) => p.key === item.key)) continue;
                  if (seenLn.has(item.ln) && featuredPicks.length < 3) continue;
                  seenLn.add(item.ln);
                  featuredPicks.push(item);
                }

                return (
                  <div className="forgeSimpleWrap">
                    <div
                      className={`forgeBanner skinSummonHeroCard${
                        forgePhase === 'channel'
                          ? ' isChannel'
                          : forgePhase === 'burst'
                          ? ' isBurst'
                          : ''
                      }`}
                      onClick={isPulling ? skipPullAnim : undefined}
                      title={isPulling ? 'แตะเพื่อข้ามแอนิเมชั่นอัญเชิญ' : undefined}
                    >
                      <SkinCauldronSvg
                        forgePhase={forgePhase}
                        forgeMode={forgeMode}
                        pityReady={pityReady}
                      />

                      <div className="forgeBannerInfo">
                        <div className="forgeBannerTitle">
                          {forgePhase === 'channel'
                            ? '✨ กำลังรวบรวมนิมิตเซียน...'
                            : forgePhase === 'burst'
                            ? '🌟 เผยโฉมสกินใหม่!'
                            : 'อัญเชิญสกินรวมทุกสาย (ชุด & อาวุธ)'}
                        </div>
                        <div className="forgeBannerDesc">
                          {isPulling
                            ? 'แตะที่เตาอัญเชิญเพื่อข้ามแอนิเมชั่น'
                            : `ตู้รวม ${colStats.gachaTotal} แบบ ครบทั้ง 6 สาย · สุ่มทันทีไม่ต้องเลือกสาย`}
                        </div>

                        <div className="skinSummonMetrics">
                          <div className={`skinSummonMetricBox${tickets <= 0 ? ' isEmpty' : ''}`}>
                            <div className="skinSummonMetricLbl">🎫 ตั๋วสุ่มคงเหลือ</div>
                            <div className="skinSummonMetricValRow">
                              <b>{tickets.toLocaleString('en')} ใบ</b>
                              {onOpenQuests && (
                                <button
                                  type="button"
                                  className="skinQuestJumpBtn"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenQuests();
                                  }}
                                >
                                  📋 หาตั๋ว
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="skinSummonMetricBox">
                            <div className="skinSummonMetricLbl">🎨 สะสมตู้สุ่ม</div>
                            <div className="skinSummonMetricValRow">
                              <b>
                                {colStats.gachaUnlocked}/{colStats.gachaTotal} แบบ
                              </b>
                              <span className="skinSummonMetricSub">
                                👤 {colStats.unlockedChar}/{colStats.totalChar} · 🗡️{' '}
                                {colStats.unlockedWeapon}/{colStats.totalWeapon}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="forgePityRow">
                          <span className="forgeLabel">
                            {pityReady
                              ? '✨ ครั้งถัดไปการันตีระดับเซียน 100%'
                              : `🎯 การันตีระดับเซียน (${skins.pity}/${SKIN_PITY_MAX})`}
                          </span>
                          <span className="forgePitySub">
                            {pityReady ? 'พร้อมออกเซียน!' : `อีก ${pityLeft} ครั้ง`}
                          </span>
                        </div>
                        <div className="forgePityBar" aria-hidden="true">
                          <span
                            className="forgePityFill"
                            style={{
                              width: `${pityPct}%`,
                              backgroundColor: pityReady ? '#ffe27a' : '#e8b84b',
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="skinFeaturedCard">
                      <div className="skinRateCardHead">
                        <span>🌟 สกินระดับเซียนเด่นในตู้รวม</span>
                        <span className="skinFocusSub">แตะการ์ดเพื่อดูพรีวิว 3D</span>
                      </div>
                      <div className="skinFeaturedGrid">
                        {featuredPicks.map((entry) => {
                          const rc = SKIN_RARITY_COLOR[entry.rarity];
                          const lnInfo = LN[entry.ln] ?? LN[0];
                          return (
                            <button
                              key={entry.key}
                              type="button"
                              className={`skinFeaturedItem${entry.unlocked ? ' isOwned' : ''}`}
                              style={{ '--rc': rc } as CSSProperties}
                              onClick={() => {
                                setPreviewLn(entry.ln);
                                setPreviewCharKey(entry.kind === 'char' ? entry.key : null);
                                setPreviewWpnKey(entry.kind === 'weapon' ? entry.key : null);
                                setFocusedKind(entry.kind);
                                onSwitchMode('skins', entry.ln);
                              }}
                            >
                              <div className="skinFeaturedTop">
                                <span>
                                  {lnInfo.i} {entry.kind === 'char' ? 'ชุด' : 'อาวุธ'}
                                </span>
                                <span className={entry.unlocked ? 'isOwnedTag' : 'isNewTag'}>
                                  {entry.unlocked ? '✓ มี' : 'เซียน'}
                                </span>
                              </div>
                              <div className="skinFeaturedArt">
                                <SkinArtwork
                                  kind={entry.kind}
                                  skinId={entry.id}
                                  gender={previewGender}
                                />
                              </div>
                              <div className="skinFeaturedName" style={{ color: rc }}>
                                {entry.name}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="skinGachaSummaryCard">
                      <div className="skinGachaRateStrip">
                        {([1, 2, 3] as const).map((r) => (
                          <div
                            key={r}
                            className="skinGachaRatePill"
                            style={{ '--rc': SKIN_RARITY_COLOR[r] } as CSSProperties}
                          >
                            <span>{SKIN_RARITY_NAME[r]}</span>
                            <b>{Math.round(SKIN_RARITY_RATES[r] * 100)}%</b>
                          </div>
                        ))}
                      </div>
                      <div className="skinGachaSourceHint">
                        <span>📅 รายวัน +{QUEST_TICKET_SUMMARY.dailyTotal}🎫</span>
                        <span aria-hidden="true">·</span>
                        <span>🗓️ สัปดาห์ +{QUEST_TICKET_SUMMARY.weeklyTotal}🎫</span>
                        <span aria-hidden="true">·</span>
                        <span>🌕 เดือน +{QUEST_TICKET_SUMMARY.monthlyTotal}🎫</span>
                        <span aria-hidden="true">·</span>
                        <span>🐉 บอสเกาะ / 🏝️ นิรันดร์</span>
                      </div>
                    </div>
                  </div>
                );
              })()
            ) : (
              (() => {
                const gachaChars = CHAR_SKIN_CATALOG.filter((d) => d.rarity > 0);
                const gachaWpns = WEAPON_SKIN_CATALOG.filter((d) => d.rarity > 0);
                const immortalRefund = getSkinDuplicateRefund(3);
                return (
                  <div className="forgeCatalogWrap skinRatesScreen">
                    <div className="skinRateCard">
                      <div className="skinRateCardHead">
                        <span>🎲 อัตราการออกตามระดับ (ตู้รวมทุกสาย)</span>
                        <span className="skinRatePityTag">
                          🎯 การันตีเซียน {skins.pity}/{SKIN_PITY_MAX}
                        </span>
                      </div>
                      <div className="skinRateBarTrack" aria-hidden="true">
                        {([1, 2, 3] as const).map((r) => (
                          <span
                            key={r}
                            style={{
                              width: `${Math.round(SKIN_RARITY_RATES[r] * 100)}%`,
                              backgroundColor: SKIN_RARITY_COLOR[r],
                            }}
                          />
                        ))}
                      </div>
                      <div className="skinRateGrid3">
                        {([1, 2, 3] as const).map((r) => {
                          const cItems = gachaChars.filter((d) => d.rarity === r);
                          const wItems = gachaWpns.filter((d) => d.rarity === r);
                          const ownedCount =
                            cItems.filter((d) => unlockedCharSet.has(d.id)).length +
                            wItems.filter((d) => unlockedWpnSet.has(d.id)).length;
                          const tierTotal = cItems.length + wItems.length;
                          return (
                            <div
                              key={r}
                              className="skinRateTierCell"
                              style={{ '--rc': SKIN_RARITY_COLOR[r] } as CSSProperties}
                            >
                              <div className="skinRateTierName">{SKIN_RARITY_NAME[r]}</div>
                              <div className="skinRateTierPct">
                                {Math.round(SKIN_RARITY_RATES[r] * 100)}%
                              </div>
                              <div className="skinRateTierPool">
                                {cItems.length} ชุด · {wItems.length} อาวุธ
                              </div>
                              <div className="skinRateTierOwned">
                                สะสม {ownedCount}/{tierTotal}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <div className="forgeRateNote">
                        สุ่มรวมทั้ง {colStats.gachaTotal} แบบ (6 สาย × ชุดและอาวุธ) ไม่ต้องเลือกสาย ·
                        โอกาส 55% เน้นสกินที่ยังไม่มี · ครบ {SKIN_PITY_MAX} ครั้งการันตีระดับเซียน 100%
                      </div>
                    </div>

                    <div className="skinRateCard">
                      <div className="skinRateCardHead">
                        <span>🎫 แหล่งหาตั๋วสุ่มสกิน (สมดุลตามรอบ &amp; ล่าบอส)</span>
                        {onOpenQuests && (
                          <button
                            type="button"
                            className="skinQuestJumpBtn"
                            onClick={onOpenQuests}
                          >
                            📋 เปิดหน้าภารกิจ
                          </button>
                        )}
                      </div>
                      <div className="skinRuleList">
                        <div className="skinRuleRow">
                          <b>📅 ภารกิจรายวัน</b>
                          <span>
                            สูงสุด <b>{QUEST_TICKET_SUMMARY.dailyTotal} 🎫/วัน</b> (ภารกิจ +
                            {QUEST_TICKET_SUMMARY.dailyQuests}🎫 · หีบครบ 5/5 +
                            {QUEST_TICKET_SUMMARY.dailyChest}🎫)
                          </span>
                        </div>
                        <div className="skinRuleRow">
                          <b>🗓️ ภารกิจรายสัปดาห์</b>
                          <span>
                            สูงสุด <b>{QUEST_TICKET_SUMMARY.weeklyTotal} 🎫/สัปดาห์</b> (ภารกิจ +
                            {QUEST_TICKET_SUMMARY.weeklyQuests}🎫 · หีบครบ 5/5 +
                            {QUEST_TICKET_SUMMARY.weeklyChest}🎫)
                          </span>
                        </div>
                        <div className="skinRuleRow">
                          <b>🌕 ภารกิจรายเดือน</b>
                          <span>
                            สูงสุด <b>{QUEST_TICKET_SUMMARY.monthlyTotal} 🎫/เดือน</b> (ภารกิจ +
                            {QUEST_TICKET_SUMMARY.monthlyQuests}🎫 · มหาหีบ +
                            {QUEST_TICKET_SUMMARY.monthlyChest}🎫)
                          </span>
                        </div>
                        <div className="skinRuleRow">
                          <b>🐉 บอสเกาะอสูร</b>
                          <span>
                            ดรอปแน่นอน {SKIN_TICKET_BOSS_RATES.islandBase} 🎫 ทุกตัว (เกาะสูง/โลกใหม่มีโอกาสได้เพิ่มรวม 2 🎫)
                          </span>
                        </div>
                        <div className="skinRuleRow">
                          <b>🏝️ เกาะนิรันดร์</b>
                          <span>
                            ด่านบอสทุก 5 ด่าน โอกาส{' '}
                            {Math.round(SKIN_TICKET_BOSS_RATES.towerBossChance * 100)}% ได้ 1 🎫 · มหาบอสทุก 10 ด่าน การันตี 1 🎫
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="skinRateCard">
                      <div className="skinRateCardHead">
                        <span>♻️ ค่าสุ่ม &amp; คืนทุนเมื่อได้สกินซ้ำ</span>
                        <span className="skinFocusSub">
                          ×1 = {SKIN_GACHA_COSTS.ticket1}🎫 · ×10 = {SKIN_GACHA_COSTS.ticket10}🎫
                        </span>
                      </div>
                      <div className="skinRateGrid3">
                        {([1, 2, 3] as const).map((r) => {
                          const ref = getSkinDuplicateRefund(r);
                          return (
                            <div
                              key={r}
                              className="skinRateTierCell"
                              style={{ '--rc': SKIN_RARITY_COLOR[r] } as CSSProperties}
                            >
                              <div className="skinRateTierName">ซ้ำ{SKIN_RARITY_NAME[r]}</div>
                              <div className="skinRateRefundVal">
                                +{ref.coins}🪙
                                {ref.tickets > 0 ? ` +${immortalRefund.tickets}🎫` : ''}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="skinRateCard">
                      <div className="skinRateCardHead">
                        <span>⚡ โบนัสพลังสกินตามระดับ (มีผลทั้งสายเมื่อสวมใส่)</span>
                      </div>
                      <div className="skinRateTierBox">
                        {([1, 2, 3] as const).map((r) => {
                          const charChips = formatSkinBonusChips(getSkinBonusForItem('char', r));
                          const wpnChips = formatSkinBonusChips(getSkinBonusForItem('weapon', r));
                          return (
                            <div
                              key={r}
                              className="skinRateBonusGroup"
                              style={{ '--rc': SKIN_RARITY_COLOR[r] } as CSSProperties}
                            >
                              <div className="skinRateBonusTier">{SKIN_RARITY_NAME[r]}</div>
                              <div className="skinRateBonusLines">
                                <div className="skinRateBonusLine">
                                  <span className="skinRateBonusKind">👤 ชุด</span>
                                  <span className="skinRateBonusChips">
                                    {charChips.map((c) => (
                                      <span key={c.key} className="skinRateChip">
                                        {c.icon} {c.label} +{c.pct}%
                                      </span>
                                    ))}
                                  </span>
                                </div>
                                <div className="skinRateBonusLine">
                                  <span className="skinRateBonusKind">🗡️ อาวุธ</span>
                                  <span className="skinRateBonusChips">
                                    {wpnChips.map((c) => (
                                      <span key={c.key} className="skinRateChip">
                                        {c.icon} {c.label} +{c.pct}%
                                      </span>
                                    ))}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })()
            )}
          </div>

          {!showRates && (
            <div className="forgePinnedSummonDock">
              <div className="forgeRitualRow isTwo">
                <button
                  type="button"
                  className={`forgeRitualBtn${tickets < SKIN_GACHA_COSTS.ticket1 ? ' isLow' : ''}`}
                  disabled={isPulling}
                  onClick={() => handlePull('ticket1')}
                >
                  <span className="forgeRitualTitle">🎫 สุ่มสกิน ×1</span>
                  <span className="forgeRitualCost">{SKIN_GACHA_COSTS.ticket1} 🎫</span>
                </button>

                <button
                  type="button"
                  className={`forgeRitualBtn isFeatured${tickets < SKIN_GACHA_COSTS.ticket10 ? ' isLow' : ''}`}
                  disabled={isPulling}
                  onClick={() => handlePull('ticket10')}
                >
                  <span className="forgeRitualTitle">✨ สุ่มสกิน ×10</span>
                  <span className="forgeRitualCost">
                    {SKIN_GACHA_COSTS.ticket10} 🎫 · สุ่มต่อเนื่อง 10 ครั้ง
                  </span>
                </button>
              </div>
            </div>
          )}

          <div className="cardFoot rosterFoot">
            <button
              type="button"
              className="btn sec sm"
              onClick={() => setShowRates((v) => !v)}
            >
              {showRates ? '← กลับแท่นอัญเชิญ' : '📊 เรต & แหล่งตั๋ว'}
            </button>
            {!showRates && recentPull.length > 0 && !showResultModal && (
              <button
                type="button"
                className="btn sec sm"
                onClick={() => setShowResultModal(true)}
              >
                🃏 ผลล่าสุด ({recentPull.length})
              </button>
            )}
            <button type="button" className="btn sec sm" onClick={onClose}>
              ปิด
            </button>
          </div>
        </>
      )}

      {/* Summon Results Spread Modal */}
      {showResultModal && recentPull.length > 0 && (() => {
        const safeIdx = Math.min(focusedResultIdx, recentPull.length - 1);
        const focusedItem = recentPull[safeIdx] ?? recentPull[0];
        const focusedRc = SKIN_RARITY_COLOR[focusedItem.rarity];
        const focusedLn = LN[focusedItem.ln];
        const focusedDef =
          focusedItem.kind === 'char'
            ? getCharSkinDef(focusedItem.id)
            : getWeaponSkinDef(focusedItem.id);
        const newCount = recentPull.filter((x) => x.isNew).length;
        const dupCoins = recentPull.reduce((s, x) => s + (x.refundCoins || 0), 0);
        const dupTickets = recentPull.reduce((s, x) => s + (x.refundTickets || 0), 0);
        const alreadyEq = isSkinEquipped(focusedItem.kind, focusedItem.ln, focusedItem.id);

        const resultPageSize = isCompactViewport ? 4 : recentPull.length;
        const totalResultPages = Math.max(1, Math.ceil(recentPull.length / Math.max(1, resultPageSize)));
        const safeResultPage = Math.min(resultPage, totalResultPages - 1);
        const visiblePullItems = isCompactViewport
          ? recentPull.slice(safeResultPage * resultPageSize, (safeResultPage + 1) * resultPageSize)
          : recentPull;

        return (
          <div
            className="forgeResultBackdrop"
            onClick={(e) => {
              e.stopPropagation();
              setShowResultModal(false);
            }}
          >
            <div className="forgeResultModal" onClick={(e) => e.stopPropagation()}>
              <div className="forgeResultHead">
                <div className="forgeResultHeadTop">
                  <div className="forgeResultTitleWrap">
                    <div className="forgeResultTitleLine">
                      <h3>✨ ผลอัญเชิญสกิน ({recentPull.length} ชิ้น)</h3>
                      <div className="forgeResultBalances">
                        <span>🎫 {tickets.toLocaleString('en')}</span>
                        <span aria-hidden="true">·</span>
                        <span>🪙 {gems.toLocaleString('en')}</span>
                      </div>
                    </div>
                    <div className="forgeResultSummary">
                      <span style={{ color: '#9ff2af' }}>
                        <b>✨ ปลดล็อคใหม่ {newCount} ชิ้น</b>
                      </span>
                      {(dupCoins > 0 || dupTickets > 0) && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            ♻️ คืนซ้ำ {dupCoins > 0 ? `+${dupCoins.toLocaleString('en')}🪙` : ''}
                            {dupTickets > 0 ? ` +${dupTickets}🎫` : ''}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="forgeResultCloseBtn"
                    aria-label="ปิดหน้าต่างผลสุ่ม"
                    onClick={() => setShowResultModal(false)}
                  >
                    ✕
                  </button>
                </div>

                {(newCount > 0 || totalResultPages > 1) && (
                  <div className="forgeResultHeadActs">
                    {newCount > 0 && (
                      <button
                        type="button"
                        className="forgeClearBtn isAccent"
                        onClick={equipAllNewFromPull}
                      >
                        ✨ สวมใส่ใหม่ทั้งหมด
                      </button>
                    )}
                    {totalResultPages > 1 && (
                      <div className="inlinePager isResultPager">
                        <button
                          type="button"
                          className="btn sec sm"
                          disabled={safeResultPage <= 0}
                          onClick={() => setResultPage((p) => Math.max(0, p - 1))}
                        >
                          ◀
                        </button>
                        <span>
                          {safeResultPage + 1}/{totalResultPages}
                        </span>
                        <button
                          type="button"
                          className="btn sec sm"
                          disabled={safeResultPage >= totalResultPages - 1}
                          onClick={() => setResultPage((p) => Math.min(totalResultPages - 1, p + 1))}
                        >
                          ▶
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="forgeResultBody">
                <div
                  className={`relicCardSpread${recentPull.length === 1 ? ' isSingle' : ''}${
                    isCompactViewport && visiblePullItems.length > 1 ? ' isMobilePaged' : ''
                  }`}
                >
                  {visiblePullItems.map((it, localIdx) => {
                    const idx = isCompactViewport ? safeResultPage * resultPageSize + localIdx : localIdx;
                    const rc = SKIN_RARITY_COLOR[it.rarity];
                    const lnInfo = LN[it.ln];
                    const isFocused = idx === safeIdx;
                    return (
                      <button
                        key={`${revealSeq}_${idx}_${it.id}`}
                        type="button"
                        className={`relicCard rarity-${it.rarity}${isFocused ? ' isFocused' : ''}`}
                        style={
                          {
                            '--rar-color': rc,
                            '--el-color': rc,
                            '--el-glow': 'rgba(214, 168, 79, 0.35)',
                            animationDelay: `${localIdx * 40}ms`,
                          } as CSSProperties
                        }
                        onClick={() => setFocusedResultIdx(idx)}
                      >
                        <div className="relicCardInner">
                          <div className="relicCardTop">
                            <span className="relicCardLn">
                              {lnInfo ? `${lnInfo.i} ${lnInfo.n.replace('สาย', '')}` : '✨'}
                            </span>
                            <span className="relicCardRar" style={{ color: rc }}>
                              {SKIN_RARITY_NAME[it.rarity]}
                            </span>
                          </div>

                          <div className="relicCardStage">
                            <div className="relicCardHalo" aria-hidden="true" />
                            <div className="relicCardSeal" aria-hidden="true" />
                            <SkinArtwork
                              kind={it.kind}
                              skinId={it.id}
                              gender={previewGender}
                              className="isTarotArt"
                            />
                          </div>

                          <div className="relicCardBody">
                            <div className="relicCardTitle" style={{ color: rc }}>
                              {it.name}
                            </div>
                            <div className="relicCardStyle">
                              {it.kind === 'char' ? '👤 สกินชุด' : '🗡️ สกินอาวุธ'}
                            </div>
                            <div className="skinCardTarotBonus">
                              {formatSkinBonusSummary(it.kind, it.rarity)}
                            </div>
                          </div>

                          <div className="relicCardFoot">
                            <span className="relicCardPow">
                              {it.isNew ? '✨ ใหม่' : '♻️ ซ้ำ'}
                            </span>
                            <span className={`relicCardState${it.isNew ? ' isUp' : ''}`}>
                              {it.isNew
                                ? 'NEW!'
                                : `+${it.refundCoins}🪙${
                                    (it.refundTickets || 0) > 0 ? `+${it.refundTickets}🎫` : ''
                                  }`}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pinned Non-Scrolling Spotlight Inspector + Action Bar */}
              <div className="relicSpotlightPinned">
                <div
                  className="relicSpotlight"
                  style={{ '--rar-color': focusedRc } as CSSProperties}
                >
                  <div className="relicSpotlightMain">
                    <SkinArtwork
                      kind={focusedItem.kind}
                      skinId={focusedItem.id}
                      gender={previewGender}
                      className="isSpotlightArt"
                    />
                    <div className="relicSpotlightInfo">
                      <div className="relicSpotlightTitleRow">
                        <b style={{ color: focusedRc }}>{focusedItem.name}</b>
                        <span style={{ color: focusedRc }}>
                          {SKIN_RARITY_NAME[focusedItem.rarity]} ·{' '}
                          {focusedItem.isNew
                            ? '✨ ปลดล็อคใหม่'
                            : `♻️ ซ้ำคืน +${focusedItem.refundCoins}🪙${
                                (focusedItem.refundTickets || 0) > 0
                                  ? ` +${focusedItem.refundTickets}🎫`
                                  : ''
                              }`}
                        </span>
                      </div>
                      <div className="relicSpotlightMeta">
                        {focusedItem.kind === 'char' ? '👤 สกินชุดตัวละคร' : '🗡️ สกินอาวุธ 3D'} ·{' '}
                        {focusedLn ? `${focusedLn.i} เฉพาะ${focusedLn.n}` : ''}
                      </div>
                      <div className="relicSpotlightStats">
                        ⚡ {formatSkinBonusSummary(focusedItem.kind, focusedItem.rarity)}
                        {focusedDef?.desc ? ` · ${focusedDef.desc}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="cardEquipBar">
                    <span className="forgeCmp isUp">
                      {alreadyEq
                        ? '✓ กำลังสวมใส่ทั้งสาย'
                        : `พร้อมใช้กับ${focusedLn?.n ?? 'สายนี้'}`}
                    </span>
                    <div className="forgeGearBtns">
                      <button
                        type="button"
                        className="btn sm forgeMiniBtn isPrimaryEquip"
                        disabled={alreadyEq}
                        onClick={() => equipPulledSkin(focusedItem)}
                      >
                        {alreadyEq ? '✓ ใช้งานอยู่แล้ว' : '✨ ใช้งานทันที'}
                      </button>
                      <button
                        type="button"
                        className="btn sec sm forgeMiniBtn"
                        onClick={() => inspectInGallery(focusedItem)}
                      >
                        🎨 ดูในคลังสกิน
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="forgeResultFoot isTwo">
                <button
                  type="button"
                  className={`btn sm forgeFootBtn${tickets < SKIN_GACHA_COSTS.ticket1 ? ' isLow' : ''}`}
                  disabled={isPulling}
                  onClick={() => handlePull('ticket1')}
                >
                  🎫 สุ่ม ×1 · {SKIN_GACHA_COSTS.ticket1}🎫
                </button>
                <button
                  type="button"
                  className={`btn sm forgeFootBtn isFeatured${tickets < SKIN_GACHA_COSTS.ticket10 ? ' isLow' : ''}`}
                  disabled={isPulling}
                  onClick={() => handlePull('ticket10')}
                >
                  🎫 สุ่ม ×10 · {SKIN_GACHA_COSTS.ticket10}🎫
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
}
