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
  onOpenBlacksmith?: () => void;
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

function GachaAstrolabeBackdropSvg({
  forgePhase,
  forgeMode,
  pityReady,
  accentColor,
}: {
  forgePhase: 'idle' | 'channel' | 'burst';
  forgeMode: SkinPullMode | null;
  pityReady: boolean;
  accentColor: string;
}) {
  const isTenPull = forgeMode === 'ticket10';
  const primaryCol = pityReady ? '#ffe680' : isTenPull ? '#ffd060' : accentColor;
  const coreCol = '#fff6dc';
  const isForging = forgePhase !== 'idle';

  const baguaGlyphs = [
    { x: 140, y: 20, ch: '乾' },
    { x: 224, y: 56, ch: '兌' },
    { x: 260, y: 140, ch: '離' },
    { x: 224, y: 224, ch: '震' },
    { x: 140, y: 260, ch: '巽' },
    { x: 56, y: 224, ch: '坎' },
    { x: 20, y: 140, ch: '艮' },
    { x: 56, y: 56, ch: '坤' },
  ];

  return (
    <div
      className={`gachaAstrolabeWrap${isForging ? ' isForging' : ''}${
        forgePhase === 'channel' ? ' isChannel' : forgePhase === 'burst' ? ' isBurst' : ''
      }${pityReady ? ' isPityReady' : ''}`}
      style={
        {
          '--astro-col': primaryCol,
          '--astro-core': coreCol,
        } as CSSProperties
      }
      aria-hidden="true"
    >
      <svg viewBox="0 0 280 280" className="gachaAstrolabeSvg">
        <defs>
          <radialGradient id="gachaCelestialGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={primaryCol} stopOpacity="0.42" />
            <stop offset="48%" stopColor={primaryCol} stopOpacity="0.14" />
            <stop offset="100%" stopColor={primaryCol} stopOpacity="0" />
          </radialGradient>
          <radialGradient id="gachaBurstCore" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="45%" stopColor={primaryCol} stopOpacity="0.6" />
            <stop offset="100%" stopColor={primaryCol} stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="140" cy="140" r="134" fill="url(#gachaCelestialGlow)" className="gachaAstroHalo" />

        {/* Outer Constellation Ring */}
        <g className="gachaAstroRingOuter">
          <circle
            cx="140"
            cy="140"
            r="124"
            fill="none"
            stroke={primaryCol}
            strokeOpacity="0.34"
            strokeWidth="1.1"
            strokeDasharray="3 5"
          />
          <circle
            cx="140"
            cy="140"
            r="112"
            fill="none"
            stroke="rgba(255, 232, 168, 0.24)"
            strokeWidth="0.9"
          />
          {baguaGlyphs.map((g) => (
            <g key={g.ch}>
              <circle cx={g.x} cy={g.y} r="9" fill="rgba(16, 12, 22, 0.72)" stroke={primaryCol} strokeOpacity="0.35" strokeWidth="0.8" />
              <text
                x={g.x}
                y={g.y + 3.5}
                textAnchor="middle"
                fill="#f5dfb0"
                fillOpacity="0.72"
                fontSize="9"
                fontWeight="700"
              >
                {g.ch}
              </text>
            </g>
          ))}
        </g>

        {/* Middle Star-Octagon Geometry */}
        <g className="gachaAstroRingInner">
          <polygon
            points="140,44 208,72 236,140 208,208 140,236 72,208 44,140 72,72"
            fill="none"
            stroke={primaryCol}
            strokeOpacity="0.32"
            strokeWidth="1"
          />
          <polygon
            points="140,56 198,82 224,140 198,198 140,224 82,198 56,140 82,82"
            fill="none"
            stroke="rgba(255, 240, 198, 0.2)"
            strokeWidth="0.8"
            transform="rotate(22.5 140 140)"
          />
          <circle
            cx="140"
            cy="140"
            r="72"
            fill="none"
            stroke={primaryCol}
            strokeOpacity="0.4"
            strokeWidth="1.2"
            strokeDasharray="12 6"
          />
        </g>

        {/* Orbiting Starlight Beads */}
        <g className="gachaAstroOrbits">
          <circle cx="140" cy="44" r="3.6" fill="#ffe99c" />
          <circle cx="236" cy="140" r="3" fill={primaryCol} />
          <circle cx="140" cy="236" r="3.6" fill="#ffe99c" />
          <circle cx="44" cy="140" r="3" fill={primaryCol} />
        </g>

        {/* Shockwave & Core Flash on Summon Burst */}
        <circle
          cx="140"
          cy="140"
          r="54"
          fill="url(#gachaBurstCore)"
          className="gachaAstroBurstCore"
        />
        <circle
          cx="140"
          cy="140"
          r="62"
          fill="none"
          stroke="#fff6d6"
          strokeWidth="2.5"
          className="gachaAstroShock"
        />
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
  onOpenBlacksmith,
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
  const [gachaSpotlightKey, setGachaSpotlightKey] = useState<string | null>(null);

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
  const luckTokens = engine.sect.getEnhanceLuckTokens();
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

          {selectedEntry && (
            <div className="cardFoot rosterFoot">
              {!selectedEntry.unlocked ? (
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
              )}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="cardBody gachaSanctuaryBody">
            {/* Clean Top Bar: Segmented View Switch + Unboxed Telemetry Ledger */}
            <div className="gachaTopToolbar">
              <div className="gachaToolbarLeft">
                <div className="gachaModeTabs" role="tablist" aria-label="มุมมองหน้าอัญเชิญสกิน">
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
                {recentPull.length > 0 && !showResultModal && (
                  <button
                    type="button"
                    className="gachaLedgerLink isRecentLink"
                    onClick={() => setShowResultModal(true)}
                  >
                    🃏 ล่าสุด ({recentPull.length})
                  </button>
                )}
              </div>

              <div className="gachaLedgerRow" aria-label="ทรัพยากรอัญเชิญ">
                <span className={tickets <= 0 ? 'isEmpty' : 'isGold'}>
                  🎫 {tickets.toLocaleString('en')}
                </span>
                {onOpenQuests && (
                  <button
                    type="button"
                    className="gachaLedgerLink"
                    onClick={onOpenQuests}
                  >
                    +หาตั๋ว
                  </button>
                )}
                <span aria-hidden="true">·</span>
                <span>
                  🎨 {colStats.gachaUnlocked}/{colStats.gachaTotal}
                </span>
                <span aria-hidden="true">·</span>
                <span className="isAzure">🧿 {luckTokens.toLocaleString('en')}</span>
                {onOpenBlacksmith && (
                  <button
                    type="button"
                    className="gachaLedgerLink"
                    onClick={onOpenBlacksmith}
                  >
                    ตีเหล็ก
                  </button>
                )}
              </div>
            </div>

            {!showRates ? (
              (() => {
                const immortalPool = allGalleryEntries.filter((e) => e.rarity === 3);
                const featuredPicks: typeof allGalleryEntries = [];
                for (let lnIdx = 0; lnIdx < LN.length; lnIdx++) {
                  const poolForLn = immortalPool.filter((e) => e.ln === lnIdx);
                  if (poolForLn.length === 0) continue;
                  const preferKind = lnIdx % 2 === 0 ? 'char' : 'weapon';
                  const pickEntry =
                    poolForLn.find((e) => !e.unlocked && e.kind === preferKind) ??
                    poolForLn.find((e) => !e.unlocked) ??
                    poolForLn.find((e) => e.kind === preferKind) ??
                    poolForLn[0];
                  if (pickEntry) featuredPicks.push(pickEntry);
                }

                const spotlightEntry =
                  featuredPicks.find((p) => p.key === gachaSpotlightKey) ??
                  featuredPicks.find((p) => !p.unlocked) ??
                  featuredPicks[0] ??
                  allGalleryEntries[0];

                const spotLnInfo = spotlightEntry ? (LN[spotlightEntry.ln] ?? LN[0]) : LN[0];
                const spotLnColor = spotLnInfo
                  ? `#${(spotLnInfo.c ?? 0xffd26a).toString(16).padStart(6, '0')}`
                  : '#ffd26a';
                const spotRc = spotlightEntry
                  ? SKIN_RARITY_COLOR[spotlightEntry.rarity]
                  : '#ffd23a';

                const pairedPartnerId = spotlightEntry
                  ? spotlightEntry.kind === 'char'
                    ? (
                        allGalleryEntries.find(
                          (e) =>
                            e.ln === spotlightEntry.ln &&
                            e.kind === 'weapon' &&
                            e.rarity === 3
                        )?.id ??
                        getActiveWeaponSkin(skins, spotlightEntry.ln)?.id
                      )
                    : (
                        allGalleryEntries.find(
                          (e) =>
                            e.ln === spotlightEntry.ln &&
                            e.kind === 'char' &&
                            e.rarity === 3
                        )?.id ??
                        getActiveCharSkin(skins, spotlightEntry.ln)?.id
                      )
                  : undefined;

                const pityNodes = Array.from({ length: SKIN_PITY_MAX }, (_, idx) => idx);

                return (
                  <div className="gachaBannerGrid">
                    {/* Left/Top Focal Anchor: Live 3D Celestial Astrolabe Showcase */}
                    {spotlightEntry && (
                      <div
                        className={`gachaStagePane${
                          forgePhase === 'channel'
                            ? ' isChannel'
                            : forgePhase === 'burst'
                            ? ' isBurst'
                            : ''
                        }`}
                        style={
                          {
                            '--gacha-ln-col': spotLnColor,
                            '--gacha-rc': spotRc,
                          } as CSSProperties
                        }
                      >
                        <GachaAstrolabeBackdropSvg
                          forgePhase={forgePhase}
                          forgeMode={forgeMode}
                          pityReady={pityReady}
                          accentColor={spotLnColor}
                        />

                        <div className="gachaHeroStageWrap">
                          <HeroPreviewCenter
                            dragProps={bindDrag}
                            title="ลากซ้าย-ขวาเพื่อหมุนดูสกิน 3D รอบตัว"
                            gender={previewGender}
                            onToggleGender={() => setPreviewGender((g) => (g === 0 ? 1 : 0))}
                            onRotate={() => rotateStep(90)}
                          >
                            <SkinArtwork
                              key={`gacha-hero-${spotlightEntry.key}-${previewGender}`}
                              kind={spotlightEntry.kind}
                              skinId={spotlightEntry.id}
                              partnerSkinId={pairedPartnerId}
                              gender={previewGender}
                              fullBody
                              yawDeg={yawDeg}
                              className="gachaHero3dImg"
                            />
                          </HeroPreviewCenter>
                        </div>

                        <div className="gachaStageScrim">
                          <div className="gachaStageKicker">
                            <span>{spotLnInfo.i} {spotLnInfo.n}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {spotlightEntry.kind === 'char' ? 'ชุดเซียน' : 'ศาสตราวุธ 3D'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span style={{ color: spotlightEntry.unlocked ? '#8df2a8' : '#ffe07a' }}>
                              {spotlightEntry.unlocked ? '✓ สะสมแล้ว' : 'ระดับเซียน'}
                            </span>
                          </div>

                          <div className="gachaStageTitleRow">
                            <h3 style={{ color: spotRc }}>{spotlightEntry.name}</h3>
                            <button
                              type="button"
                              className="gachaInspectLink"
                              onClick={() => {
                                setPreviewLn(spotlightEntry.ln);
                                setPreviewCharKey(
                                  spotlightEntry.kind === 'char' ? spotlightEntry.key : null
                                );
                                setPreviewWpnKey(
                                  spotlightEntry.kind === 'weapon' ? spotlightEntry.key : null
                                );
                                setFocusedKind(spotlightEntry.kind);
                                onSwitchMode('skins', spotlightEntry.ln);
                              }}
                            >
                              ดูในคลัง ↗
                            </button>
                          </div>

                          <div className="gachaStageStats">
                            {formatSkinBonusSummary(spotlightEntry.kind, spotlightEntry.rarity)}
                            {spotlightEntry.desc ? ` · ${spotlightEntry.desc}` : ''}
                          </div>
                        </div>

                        {isPulling && (
                          <button
                            type="button"
                            className="gachaRitualOverlay"
                            onClick={skipPullAnim}
                          >
                            <span className="gachaRitualGlyph">
                              {forgePhase === 'burst' ? '🌟' : '✦'}
                            </span>
                            <b>
                              {forgePhase === 'channel'
                                ? 'กำลังเปิดนิมิตดาราสวรรค์...'
                                : 'เผยโฉมศาสตราและอาภรณ์เซียน!'}
                            </b>
                            <small>แตะเพื่อข้ามแอนิเมชั่น</small>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Right/Middle Control Rail: Featured Picks + 8-Star Pity Constellation + Rates */}
                    <div className="gachaControlPane">
                      <div className="gachaPickSection">
                        <div className="gachaSectionHead">
                          <span>สกินระดับเซียนเด่น (6 สาย)</span>
                          <small>แตะเพื่อพรีวิว 3D</small>
                        </div>

                        <div className="gachaPickGrid">
                          {featuredPicks.map((entry) => {
                            const rc = SKIN_RARITY_COLOR[entry.rarity];
                            const lnInfo = LN[entry.ln] ?? LN[0];
                            const isActive = spotlightEntry?.key === entry.key;
                            return (
                              <button
                                key={entry.key}
                                type="button"
                                className={`gachaPickBtn${isActive ? ' isActive' : ''}${
                                  entry.unlocked ? ' isOwned' : ''
                                }`}
                                style={{ '--rc': rc } as CSSProperties}
                                onClick={() => setGachaSpotlightKey(entry.key)}
                              >
                                <div className="gachaPickThumb">
                                  <SkinArtwork
                                    kind={entry.kind}
                                    skinId={entry.id}
                                    gender={previewGender}
                                  />
                                </div>
                                <div className="gachaPickMeta">
                                  <div className="gachaPickName" style={{ color: rc }}>
                                    {entry.name}
                                  </div>
                                  <div className="gachaPickSub">
                                    <span>
                                      {lnInfo.i} {entry.kind === 'char' ? 'ชุด' : 'อาวุธ'}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span className={entry.unlocked ? 'isOwnedTxt' : ''}>
                                      {entry.unlocked ? '✓ มี' : 'เซียน'}
                                    </span>
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* 8-Star Celestial Pity Constellation */}
                      <div className="gachaPitySection">
                        <div className="gachaSectionHead">
                          <span className={pityReady ? 'isPityHot' : ''}>
                            {pityReady
                              ? '✨ ครั้งถัดไปการันตีระดับเซียน 100%'
                              : '🎯 พลังดาราการันตีระดับเซียน'}
                          </span>
                          <b className="gachaPityCounter">
                            {skins.pity}/{SKIN_PITY_MAX}
                          </b>
                        </div>

                        <div
                          className="gachaStarTrack"
                          aria-label={`สะสมการันตี ${skins.pity} จาก ${SKIN_PITY_MAX}`}
                        >
                          <div
                            className="gachaStarLineFill"
                            style={{ width: `${pityPct}%` }}
                            aria-hidden="true"
                          />
                          {pityNodes.map((idx) => {
                            const lit = idx < skins.pity;
                            const isFinal = idx === SKIN_PITY_MAX - 1;
                            const isNextTarget = idx === skins.pity;
                            return (
                              <span
                                key={idx}
                                className={`gachaStarNode${lit ? ' isLit' : ''}${
                                  isFinal ? ' isFinal' : ''
                                }${isNextTarget && pityReady ? ' isReadyPulse' : ''}`}
                                aria-hidden="true"
                              >
                                {isFinal ? '✦' : '◆'}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      {/* Proportional Rate Bar + Unboxed Summary */}
                      <div className="gachaRateSummary">
                        <div className="gachaRateBar" aria-hidden="true">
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
                        <div className="gachaRateLegend">
                          {([1, 2, 3] as const).map((r, idx) => (
                            <span key={r} className="gachaRateLegendItem">
                              {idx > 0 && <span className="gachaSep" aria-hidden="true">· </span>}
                              <span style={{ color: SKIN_RARITY_COLOR[r] }}>
                                {SKIN_RARITY_NAME[r]}
                              </span>{' '}
                              <b>{Math.round(SKIN_RARITY_RATES[r] * 100)}%</b>
                            </span>
                          ))}
                          <span className="gachaSep" aria-hidden="true">·</span>
                          <span>55% เน้นของใหม่ · ดรอป 🧿 ทุกครั้ง</span>
                        </div>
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
                  <div className="gachaRatesLayout">
                    <div className="gachaRateSection">
                      <div className="gachaSectionHead">
                        <span>อัตราการออกตามระดับ (ตู้รวม {colStats.gachaTotal} แบบ)</span>
                        <b className="gachaPityCounter">
                          การันตีเซียน {skins.pity}/{SKIN_PITY_MAX}
                        </b>
                      </div>
                      <div className="gachaRateBar isTall" aria-hidden="true">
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
                      <div className="gachaRateTierSplit">
                        {([1, 2, 3] as const).map((r) => {
                          const cItems = gachaChars.filter((d) => d.rarity === r);
                          const wItems = gachaWpns.filter((d) => d.rarity === r);
                          const ownedCount =
                            cItems.filter((d) => unlockedCharSet.has(d.id)).length +
                            wItems.filter((d) => unlockedWpnSet.has(d.id)).length;
                          const tierTotal = cItems.length + wItems.length;
                          const ref = getSkinDuplicateRefund(r);
                          return (
                            <div
                              key={r}
                              className="gachaRateTierCol"
                              style={{ '--rc': SKIN_RARITY_COLOR[r] } as CSSProperties}
                            >
                              <div className="gachaRateTierTop">
                                <span>{SKIN_RARITY_NAME[r]}</span>
                                <b>{Math.round(SKIN_RARITY_RATES[r] * 100)}%</b>
                              </div>
                              <div className="gachaRateTierMeta">
                                {cItems.length} ชุด · {wItems.length} อาวุธ · มี {ownedCount}/{tierTotal}
                              </div>
                              <div className="gachaRateTierMeta">
                                ซ้ำคืน +{ref.coins}🪙
                                {ref.tickets > 0 ? ` +${immortalRefund.tickets}🎫` : ''}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <div className="gachaRatesNote">
                        สุ่มรวมทั้ง 6 สาย (55% เน้นสกินที่ยังไม่มี · ครบ {SKIN_PITY_MAX} ครั้งการันตีระดับเซียน 100%)
                        และดรอปโบนัส 🧿 เหรียญเสริมดวง (+5%/เหรียญ) ทุกครั้งที่สุ่ม
                      </div>
                    </div>

                    <div className="gachaRatesCols">
                      <div className="gachaRateSection">
                        <div className="gachaSectionHead">
                          <span>แหล่งรับตั๋วสุ่มสกิน 🎫</span>
                          {onOpenQuests && (
                            <button
                              type="button"
                              className="gachaLedgerLink"
                              onClick={onOpenQuests}
                            >
                              เปิดหน้าภารกิจ ↗
                            </button>
                          )}
                        </div>
                        <div className="gachaRuleTable">
                          <div className="gachaRuleItem">
                            <span>📅 รายวัน</span>
                            <b>สูงสุด {QUEST_TICKET_SUMMARY.dailyTotal} 🎫/วัน</b>
                          </div>
                          <div className="gachaRuleItem">
                            <span>🗓️ รายสัปดาห์</span>
                            <b>สูงสุด {QUEST_TICKET_SUMMARY.weeklyTotal} 🎫/สัปดาห์</b>
                          </div>
                          <div className="gachaRuleItem">
                            <span>🌕 รายเดือน</span>
                            <b>สูงสุด {QUEST_TICKET_SUMMARY.monthlyTotal} 🎫/เดือน</b>
                          </div>
                          <div className="gachaRuleItem">
                            <span>🐉 บอสเกาะอสูร</span>
                            <b>การันตี {SKIN_TICKET_BOSS_RATES.islandBase} 🎫/ตัว</b>
                          </div>
                          <div className="gachaRuleItem">
                            <span>🏝️ บอสเกาะนิรันดร์</span>
                            <b>โอกาส {Math.round(SKIN_TICKET_BOSS_RATES.towerBossChance * 100)}% ได้ 1 🎫</b>
                          </div>
                        </div>
                      </div>

                      <div className="gachaRateSection">
                        <div className="gachaSectionHead">
                          <span>โบนัสพลังสกิน (มีผลทั้งสายเมื่อสวมใส่)</span>
                        </div>
                        <div className="gachaBonusList">
                          {([1, 2, 3] as const).map((r) => {
                            const charChips = formatSkinBonusChips(getSkinBonusForItem('char', r));
                            const wpnChips = formatSkinBonusChips(getSkinBonusForItem('weapon', r));
                            return (
                              <div
                                key={r}
                                className="gachaBonusTierLine"
                                style={{ '--rc': SKIN_RARITY_COLOR[r] } as CSSProperties}
                              >
                                <div className="gachaBonusTierTitle">{SKIN_RARITY_NAME[r]}</div>
                                <div className="gachaBonusStatText">
                                  👤 ชุด: {charChips.map((c) => `${c.label} +${c.pct}%`).join(' · ')}
                                </div>
                                <div className="gachaBonusStatText">
                                  🗡️ อาวุธ: {wpnChips.map((c) => `${c.label} +${c.pct}%`).join(' · ')}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()
            )}
          </div>

          {/* Permanently Pinned Summon Action Dock (No Scrolling Needed to Press) */}
          <div className="cardFoot gachaPinnedFoot">
            {!showRates ? (
              <>
                <button
                  type="button"
                  className={`gachaPullBtn isSingle${
                    tickets < SKIN_GACHA_COSTS.ticket1 ? ' isLow' : ''
                  }`}
                  disabled={isPulling}
                  onClick={() => handlePull('ticket1')}
                >
                  <span className="gachaPullTitle">🎫 สุ่ม 1 ครั้ง</span>
                  <span className="gachaPullCost">{SKIN_GACHA_COSTS.ticket1} 🎫</span>
                </button>

                <button
                  type="button"
                  className={`gachaPullBtn isMulti${
                    tickets < SKIN_GACHA_COSTS.ticket10 ? ' isLow' : ''
                  }`}
                  disabled={isPulling}
                  onClick={() => handlePull('ticket10')}
                >
                  <span className="gachaPullTitle">✨ อัญเชิญ 10 ครั้ง</span>
                  <span className="gachaPullCost">
                    {SKIN_GACHA_COSTS.ticket10} 🎫 · ลุ้นเซียน + รับ 🧿
                  </span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="gachaPullBtn isSingle"
                  onClick={() => setShowRates(false)}
                >
                  <span className="gachaPullTitle">← กลับแท่นอัญเชิญ</span>
                  <span className="gachaPullCost">พรีวิว 3D &amp; สุ่มสกิน</span>
                </button>

                <button
                  type="button"
                  className={`gachaPullBtn isMulti${
                    tickets < SKIN_GACHA_COSTS.ticket10 ? ' isLow' : ''
                  }`}
                  disabled={isPulling}
                  onClick={() => {
                    setShowRates(false);
                    handlePull('ticket10');
                  }}
                >
                  <span className="gachaPullTitle">✨ อัญเชิญ 10 ครั้ง</span>
                  <span className="gachaPullCost">
                    {SKIN_GACHA_COSTS.ticket10} 🎫 · ลุ้นเซียน + รับ 🧿
                  </span>
                </button>
              </>
            )}
          </div>
        </>
      )}

      {/* Summon Results Celestial Spread Modal */}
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
        const dropLuckTokens = recentPull.reduce((s, x) => s + (x.bonusLuckTokens || 0), 0);
        const alreadyEq = isSkinEquipped(focusedItem.kind, focusedItem.ln, focusedItem.id);

        const resultPageSize = isCompactViewport ? 4 : recentPull.length;
        const totalResultPages = Math.max(1, Math.ceil(recentPull.length / Math.max(1, resultPageSize)));
        const safeResultPage = Math.min(resultPage, totalResultPages - 1);
        const visiblePullItems = isCompactViewport
          ? recentPull.slice(safeResultPage * resultPageSize, (safeResultPage + 1) * resultPageSize)
          : recentPull;

        return (
          <div
            className="gachaRevealBackdrop"
            onClick={(e) => {
              e.stopPropagation();
              setShowResultModal(false);
            }}
          >
            <div className="gachaRevealModal" onClick={(e) => e.stopPropagation()}>
              <div className="gachaRevealHead">
                <div className="gachaRevealHeadTop">
                  <div className="gachaRevealTitleWrap">
                    <div className="gachaRevealTitleRow">
                      <h3>✨ นิมิตอัญเชิญสกิน ({recentPull.length} ชิ้น)</h3>
                      <div className="gachaRevealBalances">
                        <span>🎫 {tickets.toLocaleString('en')}</span>
                        <span aria-hidden="true">·</span>
                        <span>🪙 {gems.toLocaleString('en')}</span>
                        <span aria-hidden="true">·</span>
                        <span>🧿 {luckTokens.toLocaleString('en')}</span>
                      </div>
                    </div>
                    <div className="gachaRevealSummary">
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
                      {dropLuckTokens > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span style={{ color: '#9edbff' }}>
                            <b>🧿 เหรียญเสริมดวง +{dropLuckTokens}</b>
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="modalCloseX"
                    aria-label="ปิดหน้าต่างผลสุ่ม"
                    onClick={() => setShowResultModal(false)}
                  >
                    ✕
                  </button>
                </div>

                {(newCount > 0 || (dropLuckTokens > 0 && !!onOpenBlacksmith) || totalResultPages > 1) && (
                  <div className="gachaRevealHeadActs">
                    {newCount > 0 && (
                      <button
                        type="button"
                        className="btn sm"
                        onClick={equipAllNewFromPull}
                      >
                        ✨ สวมใส่ใหม่ทั้งหมด
                      </button>
                    )}
                    {dropLuckTokens > 0 && onOpenBlacksmith && (
                      <button
                        type="button"
                        className="btn sec sm"
                        onClick={() => {
                          setShowResultModal(false);
                          onOpenBlacksmith();
                        }}
                      >
                        🔨 ไปตีบวก ({luckTokens}🧿)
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

              <div className="gachaRevealBody">
                <div
                  className={`gachaDivSpread${recentPull.length === 1 ? ' isSingle' : ''}${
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
                        className={`gachaDivCard rarity-${it.rarity}${isFocused ? ' isFocused' : ''}`}
                        style={
                          {
                            '--rar-color': rc,
                            animationDelay: `${localIdx * 42}ms`,
                          } as CSSProperties
                        }
                        onClick={() => setFocusedResultIdx(idx)}
                      >
                        <div className="gachaDivCardInner">
                          <div className="gachaDivTop">
                            <span className="gachaDivLn">
                              {lnInfo ? `${lnInfo.i} ${lnInfo.n.replace('สาย', '')}` : '✨'}
                            </span>
                            <span className="gachaDivRar" style={{ color: rc }}>
                              {SKIN_RARITY_NAME[it.rarity]}
                            </span>
                          </div>

                          <div className="gachaDivStage">
                            <div className="gachaDivHalo" aria-hidden="true" />
                            <div className="gachaDivSeal" aria-hidden="true" />
                            <SkinArtwork
                              kind={it.kind}
                              skinId={it.id}
                              gender={previewGender}
                              className="isTarotArt"
                            />
                          </div>

                          <div className="gachaDivBody">
                            <div className="gachaDivTitle" style={{ color: rc }}>
                              {it.name}
                            </div>
                            <div className="gachaDivType">
                              {it.kind === 'char' ? 'ชุดตัวละคร' : 'อาวุธ 3D'} ·{' '}
                              {formatSkinBonusSummary(it.kind, it.rarity)}
                            </div>
                          </div>

                          <div className="gachaDivFoot">
                            <span className="gachaDivStatus">
                              {it.isNew ? '✨ ใหม่' : '♻️ ซ้ำ'}
                              {(it.bonusLuckTokens || 0) > 0 ? ` · +${it.bonusLuckTokens}🧿` : ''}
                            </span>
                            <span className={`gachaDivBadge${it.isNew ? ' isNew' : ''}`}>
                              {it.isNew
                                ? 'NEW'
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

              {/* Pinned Interactive Spotlight Inspector */}
              <div className="gachaSpotlightBar">
                <div
                  className="gachaSpotlightCard"
                  style={{ '--rar-color': focusedRc } as CSSProperties}
                >
                  <div className="gachaSpotlightMain">
                    <SkinArtwork
                      kind={focusedItem.kind}
                      skinId={focusedItem.id}
                      gender={previewGender}
                      className="isSpotlightArt"
                    />
                    <div className="gachaSpotlightInfo">
                      <div className="gachaSpotlightTitleRow">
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
                      <div className="gachaSpotlightMeta">
                        {focusedItem.kind === 'char' ? '👤 สกินชุดตัวละคร' : '🗡️ สกินอาวุธ 3D'} ·{' '}
                        {focusedLn ? `${focusedLn.i} เฉพาะ${focusedLn.n}` : ''}
                        {(focusedItem.bonusLuckTokens || 0) > 0
                          ? ` · 🧿 เหรียญเสริมดวง +${focusedItem.bonusLuckTokens}`
                          : ''}
                      </div>
                      <div className="gachaSpotlightStats">
                        {formatSkinBonusSummary(focusedItem.kind, focusedItem.rarity)}
                        {focusedDef?.desc ? ` · ${focusedDef.desc}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="gachaSpotlightActs">
                    <span className="gachaSpotlightState">
                      {alreadyEq
                        ? '✓ กำลังสวมใส่ทั้งสาย'
                        : `พร้อมใช้กับ${focusedLn?.n ?? 'สายนี้'}`}
                    </span>
                    <div className="gachaSpotlightBtns">
                      <button
                        type="button"
                        className="btn sm"
                        disabled={alreadyEq}
                        onClick={() => equipPulledSkin(focusedItem)}
                      >
                        {alreadyEq ? '✓ ใช้งานอยู่แล้ว' : '✨ ใช้งานทันที'}
                      </button>
                      <button
                        type="button"
                        className="btn sec sm"
                        onClick={() => inspectInGallery(focusedItem)}
                      >
                        🎨 ดูในคลังสกิน
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="gachaRevealFoot">
                <button
                  type="button"
                  className={`gachaPullBtn isSingle${
                    tickets < SKIN_GACHA_COSTS.ticket1 ? ' isLow' : ''
                  }`}
                  disabled={isPulling}
                  onClick={() => handlePull('ticket1')}
                >
                  <span className="gachaPullTitle">🎫 สุ่มอีก ×1</span>
                  <span className="gachaPullCost">{SKIN_GACHA_COSTS.ticket1} 🎫</span>
                </button>
                <button
                  type="button"
                  className={`gachaPullBtn isMulti${
                    tickets < SKIN_GACHA_COSTS.ticket10 ? ' isLow' : ''
                  }`}
                  disabled={isPulling}
                  onClick={() => handlePull('ticket10')}
                >
                  <span className="gachaPullTitle">✨ อัญเชิญต่อ ×10</span>
                  <span className="gachaPullCost">{SKIN_GACHA_COSTS.ticket10} 🎫</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
}
