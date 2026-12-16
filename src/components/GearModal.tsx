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
  SKIN_BANNER_META,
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

type GachaRitualPhase = 'idle' | 'align' | 'omen1' | 'omen2' | 'omen3' | 'burst';

function getRitualOmenColor(
  phase: GachaRitualPhase,
  maxRarity: 1 | 2 | 3,
  fallback: string
): string {
  if (phase === 'align') return '#52d8b4';
  if (phase === 'omen1') return SKIN_RARITY_COLOR[1];
  if (phase === 'omen2') return SKIN_RARITY_COLOR[2];
  if (phase === 'omen3') return SKIN_RARITY_COLOR[3];
  if (phase === 'burst') return SKIN_RARITY_COLOR[maxRarity];
  return fallback;
}

function toRitualTier(rarity: number): 1 | 2 | 3 {
  return rarity >= 3 ? 3 : rarity === 2 ? 2 : 1;
}

export function GachaAstrolabeBackdropSvg({
  forgePhase = 'idle',
  forgeMode = null,
  pityReady = false,
  maxRarity = 1,
  accentColor,
}: {
  forgePhase?: GachaRitualPhase;
  forgeMode?: SkinPullMode | null;
  pityReady?: boolean;
  maxRarity?: 1 | 2 | 3;
  accentColor: string;
}) {
  const isTenPull = forgeMode === 'ticket10';
  const idleCol = pityReady ? '#ffe680' : isTenPull ? '#ffd060' : accentColor;
  const primaryCol = getRitualOmenColor(forgePhase, maxRarity, idleCol);
  const inkCol = toLightInk(primaryCol, '#b45309');
  const coreCol = '#fff6dc';
  const isForging = forgePhase !== 'idle';
  const isHighOmen = forgePhase === 'omen2' || forgePhase === 'omen3' || (forgePhase === 'burst' && maxRarity >= 2);
  const isImmortalOmen = forgePhase === 'omen3' || (forgePhase === 'burst' && maxRarity >= 3);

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

  const phaseClass =
    forgePhase === 'idle'
      ? ''
      : ` isForging is-${forgePhase}${forgePhase !== 'burst' ? ' isChannel' : ' isBurst'}`;

  return (
    <div
      className={`gachaAstrolabeWrap${phaseClass}${pityReady ? ' isPityReady' : ''}${
        isHighOmen ? ' isHighOmen' : ''
      }${isImmortalOmen ? ' isImmortalOmen' : ''}`}
      style={
        {
          '--astro-col': inkCol,
          '--astro-core': coreCol,
        } as CSSProperties
      }
      aria-hidden="true"
    >
      <svg viewBox="0 0 280 280" className="gachaAstrolabeSvg">
        <defs>
          <radialGradient id="gachaCelestialGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={primaryCol} stopOpacity={isForging ? '0.42' : '0.22'} />
            <stop offset="48%" stopColor={primaryCol} stopOpacity={isForging ? '0.18' : '0.08'} />
            <stop offset="100%" stopColor={primaryCol} stopOpacity="0" />
          </radialGradient>
          <radialGradient id="gachaBurstCore" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
            <stop offset="42%" stopColor={primaryCol} stopOpacity="0.62" />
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
            stroke={inkCol}
            strokeOpacity={isForging ? '0.58' : '0.28'}
            strokeWidth={isHighOmen ? '1.6' : '1.1'}
            strokeDasharray="3 5"
          />
          <circle
            cx="140"
            cy="140"
            r="112"
            fill="none"
            stroke={isHighOmen ? inkCol : 'rgba(148, 163, 184, 0.36)'}
            strokeOpacity={isHighOmen ? '0.45' : undefined}
            strokeWidth={isImmortalOmen ? '1.4' : '0.9'}
          />
          {baguaGlyphs.map((g) => (
            <g key={g.ch}>
              <circle
                cx={g.x}
                cy={g.y}
                r="9"
                fill="#ffffff"
                fillOpacity="0.92"
                stroke={inkCol}
                strokeOpacity={isForging ? '0.72' : '0.32'}
                strokeWidth={isHighOmen ? '1.2' : '0.8'}
              />
              <text
                x={g.x}
                y={g.y + 3.5}
                textAnchor="middle"
                fill={inkCol}
                fillOpacity={isForging ? '0.95' : '0.7'}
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
            stroke={inkCol}
            strokeOpacity={isForging ? '0.56' : '0.26'}
            strokeWidth={isHighOmen ? '1.5' : '1'}
          />
          <polygon
            points="140,56 198,82 224,140 198,198 140,224 82,198 56,140 82,82"
            fill="none"
            stroke={isHighOmen ? inkCol : 'rgba(148, 163, 184, 0.28)'}
            strokeOpacity={isHighOmen ? '0.46' : undefined}
            strokeWidth="0.9"
            transform="rotate(22.5 140 140)"
          />
          <circle
            cx="140"
            cy="140"
            r="72"
            fill="none"
            stroke={inkCol}
            strokeOpacity={isForging ? '0.62' : '0.32'}
            strokeWidth={isImmortalOmen ? '1.8' : '1.2'}
            strokeDasharray="12 6"
          />
          {isHighOmen && (
            <polygon
              points="140,78 184,140 140,202 96,140"
              fill="none"
              stroke={inkCol}
              strokeOpacity="0.6"
              strokeWidth="1.2"
            />
          )}
        </g>

        {/* Orbiting Starlight Beads */}
        <g className="gachaAstroOrbits">
          <circle cx="140" cy="44" r={isHighOmen ? '4.4' : '3.6'} fill={isHighOmen ? inkCol : '#d97706'} />
          <circle cx="236" cy="140" r={isHighOmen ? '3.8' : '3'} fill={inkCol} />
          <circle cx="140" cy="236" r={isHighOmen ? '4.4' : '3.6'} fill={isHighOmen ? inkCol : '#d97706'} />
          <circle cx="44" cy="140" r={isHighOmen ? '3.8' : '3'} fill={inkCol} />
        </g>

        {/* Fracture Pulse Ring when Rarity Escalates (omen2 / omen3) */}
        {(forgePhase === 'omen2' || forgePhase === 'omen3') && (
          <circle
            key={`frac-${forgePhase}`}
            cx="140"
            cy="140"
            r="52"
            fill="none"
            stroke={primaryCol}
            strokeWidth="3.2"
            className="gachaAstroFracture"
          />
        )}

        {/* Shockwave & Core Flash on Summon Burst */}
        <circle
          cx="140"
          cy="140"
          r={isImmortalOmen ? '74' : '56'}
          fill="url(#gachaBurstCore)"
          className="gachaAstroBurstCore"
        />
        <circle
          cx="140"
          cy="140"
          r="64"
          fill="none"
          stroke={isImmortalOmen ? '#fff9dc' : primaryCol}
          strokeWidth={isImmortalOmen ? '3.2' : '2.5'}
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
  const [showRates, setShowRates] = useState(false);
  const [skinDetailOpen, setSkinDetailOpen] = useState<boolean>(() => Boolean(initialFocusKey));
  const [gachaDetailOpen, setGachaDetailOpen] = useState(false);
  const [gachaSpotlightKey, setGachaSpotlightKey] = useState<string | null>(null);

  const [recentPull, setRecentPull] = useState<SkinPullResultItem[]>([]);
  const [showResultModal, setShowResultModal] = useState(false);
  const [focusedResultIdx, setFocusedResultIdx] = useState<number>(0);
  const [resultPage, setResultPage] = useState(0);
  const [isCompactViewport, setIsCompactViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 780 : false
  );
  const [forgePhase, setForgePhase] = useState<GachaRitualPhase>('idle');
  const [forgeMode, setForgeMode] = useState<SkinPullMode | null>(null);
  const [ritualMaxRarity, setRitualMaxRarity] = useState<1 | 2 | 3>(1);
  const [ritualStatus, setRitualStatus] = useState<string>('');
  const [revealSeq, setRevealSeq] = useState(0);
  const [holdWalletSnap, setHoldWalletSnap] = useState<{
    tickets: number;
    gems: number;
    luckTokens: number;
    shards: number;
    pity: number;
  } | null>(null);

  const ritualTimersRef = useRef<number[]>([]);
  const pendingPullRef = useRef<SkinPullResultItem[] | null>(null);
  const burstPlayedRef = useRef(false);
  const isPulling = forgePhase !== 'idle';

  useEffect(() => {
    const onResize = () => {
      setIsCompactViewport(window.innerWidth <= 780);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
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
  }, [mode]);

  const clearTimers = () => {
    for (const id of ritualTimersRef.current) {
      window.clearTimeout(id);
    }
    ritualTimersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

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
    if (isPulling || nextLn === focusLn) return;
    engine.setSkinBannerOptions({ focusLn: nextLn });
    setGachaSpotlightKey(null);
    onRefresh();
  };
  const handleChangeFocusStat = (nextStat: SkinStatFocus) => {
    if (isPulling || nextStat === focusStat) return;
    engine.setSkinBannerOptions({ focusStat: nextStat });
    setGachaSpotlightKey(null);
    onRefresh();
  };

  const gems = holdWalletSnap ? holdWalletSnap.gems : Math.floor(engine.gems);
  const tickets = holdWalletSnap ? holdWalletSnap.tickets : engine.sect.getSkinTickets();
  const luckTokens = holdWalletSnap ? holdWalletSnap.luckTokens : engine.sect.getEnhanceLuckTokens();
  const shards = holdWalletSnap ? holdWalletSnap.shards : Math.max(0, Math.floor(skins.shards || 0));
  const displayPity = holdWalletSnap ? holdWalletSnap.pity : skins.pity;
  const pityLeft = Math.max(1, SKIN_PITY_MAX - displayPity);
  const pityReady = pityLeft <= 1;
  const pityPct = Math.min(100, Math.round((displayPity / SKIN_PITY_MAX) * 100));

  const isSkinEquipped = (_kind: 'char' | 'weapon', ln: number, id: string) =>
    skins.equippedWeaponSkinByLineage[ln] === id;

  const finalizeReveal = (res: SkinPullResultItem[], fromSkip = false) => {
    clearTimers();
    pendingPullRef.current = null;
    setHoldWalletSnap(null);
    setForgePhase('idle');
    setForgeMode(null);
    setRitualStatus('');

    if (res && res.length > 0) {
      let bestIdx = 0;
      let bestRank = -1;
      let newCount = 0;
      let totalShards = 0;
      let gotImmortal = false;
      let maxRar: 1 | 2 | 3 = 1;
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
        const tier = toRitualTier(it.rarity);
        if (tier > maxRar) maxRar = tier;
        if (it.rarity >= 3) gotImmortal = true;
      }

      if (fromSkip || !burstPlayedRef.current) {
        engine.audio.sfx(gotImmortal ? 'awaken' : maxRar === 2 ? 'lvl' : 'forge');
      }
      burstPlayedRef.current = false;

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
      setResultPage(isCompactViewport ? Math.floor(bestIdx / 4) : 0);
      setShowResultModal(true);
      setRevealSeq((s) => s + 1);
      onRefresh();
    }
  };

  const handlePull = (pullMode: SkinPullMode) => {
    if (isPulling) return;
    const curState = engine.getSkinState();
    const snap = {
      tickets: engine.sect.getSkinTickets(),
      gems: Math.floor(engine.gems),
      luckTokens: engine.sect.getEnhanceLuckTokens(),
      shards: Math.max(0, Math.floor(curState.shards || 0)),
      pity: curState.pity,
    };
    const cost = pullMode === 'ticket10' ? SKIN_GACHA_COSTS.ticket10 : SKIN_GACHA_COSTS.ticket1;
    if (snap.tickets < cost) {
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

    const maxRar = res.reduce<1 | 2 | 3>((m, it) => {
      const t = toRitualTier(it.rarity);
      return t > m ? t : m;
    }, 1);

    setShowResultModal(false);
    clearTimers();
    pendingPullRef.current = res;
    burstPlayedRef.current = false;
    setHoldWalletSnap(snap);
    setForgeMode(pullMode);
    setRitualMaxRarity(maxRar);
    setForgePhase('align');
    setRitualStatus(
      pullMode === 'ticket10' ? '🌌 เปิดค่ายกลดาราสวรรค์ ×10...' : '✨ รวบรวมนิมิตดาราสวรรค์...'
    );
    engine.audio.sfx('charge_tick', { vol: 0.78, pitch: 0.9 });

    const schedule = (ms: number, fn: () => void) => {
      const id = window.setTimeout(fn, ms);
      ritualTimersRef.current.push(id);
    };

    // Stage 1 (260ms): Azure Rare omen lock
    schedule(260, () => {
      setForgePhase('omen1');
      setRitualStatus('💠 นิมิตสีครามส่องประกาย...');
      engine.audio.sfx('charge_tick', { vol: 0.86, pitch: 1.08 });
    });

    if (maxRar === 1) {
      schedule(640, () => {
        setForgePhase('burst');
        setRitualStatus('✨ เผยโฉมศาสตรา!');
        burstPlayedRef.current = true;
        engine.audio.sfx('forge', { vol: 0.92, pitch: 1.04 });
      });
      schedule(980, () => finalizeReveal(res));
      return;
    }

    // Stage 2 (560ms): Violet Fracture! Upgrade to Legend (Rarity 2)
    schedule(560, () => {
      setForgePhase('omen2');
      setRitualStatus('⚡ ดาราม่วงฉีกนภา · นิมิตระดับตำนาน!');
      engine.audio.sfx('skill_cast', { vol: 0.78, pitch: 1.14 });
    });

    if (maxRar === 2) {
      schedule(980, () => {
        setForgePhase('burst');
        setRitualStatus('⚡ ประทับตราตำนาน · เปิดนิมิต!');
        burstPlayedRef.current = true;
        engine.audio.sfx('lvl', { vol: 0.94, pitch: 1.05 });
      });
      schedule(1340, () => finalizeReveal(res));
      return;
    }

    // Stage 3 (920ms): Heavens Split Open! Escalation to Immortal Gold (Rarity 3)
    schedule(920, () => {
      setForgePhase('omen3');
      setRitualStatus('🌟 ดาราสวรรค์บรรจบ · จุติระดับเซียน!!');
      engine.audio.sfx('awaken', { vol: 0.92, pitch: 0.96 });
    });
    schedule(1360, () => {
      setForgePhase('burst');
      setRitualStatus('🌟 ฟ้าดินสะเทือน · จุติสกินระดับเซียน!');
      burstPlayedRef.current = true;
      engine.audio.sfx('awaken', { vol: 1.0, pitch: 1.08 });
    });
    schedule(1760, () => finalizeReveal(res));
  };

  const skipPullAnim = () => {
    if (!isPulling || !pendingPullRef.current) return;
    finalizeReveal(pendingPullRef.current, true);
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
    setShowResultModal(false);
    setShowRates(false);
    setSkinScope('native');
    setPreviewLn(item.ln);
    setPreviewWpnKey(`weapon_${item.id}`);
    setSkinDetailOpen(true);
    setGachaDetailOpen(false);
    onSwitchMode('skins', item.ln);
  };

  const renderUnifiedToolbar = () => (
    <div className="gachaTopToolbar">
      <div className="gachaToolbarLeft">
        <div className="gachaModeTabs" role="tablist" aria-label="มุมมองสกินและอัญเชิญ">
          <button
            type="button"
            role="tab"
            aria-selected={!showRates && mode === 'skins'}
            disabled={isPulling}
            className={!showRates && mode === 'skins' ? 'on' : ''}
            onClick={() => {
              setShowRates(false);
              setSkinDetailOpen(false);
              setGachaDetailOpen(false);
              if (mode !== 'skins') onSwitchMode('skins', previewLn);
            }}
          >
            🎨 คลังอาวุธ
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!showRates && mode === 'gacha'}
            disabled={isPulling}
            className={!showRates && mode === 'gacha' ? 'on' : ''}
            onClick={() => {
              setShowRates(false);
              setSkinDetailOpen(false);
              setGachaDetailOpen(false);
              if (mode !== 'gacha') onSwitchMode('gacha', previewLn);
            }}
          >
            🎲 อัญเชิญ
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={showRates}
            disabled={isPulling}
            className={showRates ? 'on' : ''}
            onClick={() => {
              setShowRates(true);
              setGachaDetailOpen(false);
            }}
          >
            📊 เรต &amp; ตั๋ว
          </button>
        </div>
        {recentPull.length > 0 && !showResultModal && !isPulling && (
          <button
            type="button"
            className="gachaLedgerLink isRecentLink"
            onClick={() => setShowResultModal(true)}
          >
            🃏 ล่าสุด ({recentPull.length})
          </button>
        )}
      </div>

      <div className="gachaLedgerRow" aria-label="ทรัพยากรสกินและอัญเชิญ">
        {!showRates && mode === 'skins' ? (
          <>
            <span>
              ปลดล็อค {visibleUnlockedCount}/{visibleSkinEntries.length}
            </span>
            <span aria-hidden="true">·</span>
            <span className="isShard">🧩 {shards.toLocaleString('en')}</span>
            <span aria-hidden="true">·</span>
            <span>👥 {memberCountByLn[previewLn] ?? 0} คน</span>
          </>
        ) : (
          <>
            <span className={pityReady ? 'isGold' : ''}>
              การันตี {displayPity}/{SKIN_PITY_MAX}
            </span>
            <span aria-hidden="true">·</span>
            <span className="isShard">🧩 {shards.toLocaleString('en')}</span>
            {onOpenQuests && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  className="gachaLedgerLink"
                  disabled={isPulling}
                  onClick={onOpenQuests}
                >
                  +หาตั๋ว 🎫
                </button>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );

  return (
    <>
      {!showRates && mode === 'skins' ? (
        <>
          <div className="cardBody gachaSanctuaryBody">
            {renderUnifiedToolbar()}

            {(() => {
              const previewLnInfo = LN[previewLn] ?? LN[0];
              const previewLnColor = `#${(previewLnInfo.c ?? 0xffd26a).toString(16).padStart(6, '0')}`;

              if (!skinDetailOpen || !selectedEntry) {
                return (
                  <div className="sanctuaryListPane">
                    <div className="gachaSectionHead">
                      <span>
                        {skinScope === 'shared'
                          ? `อาวุธใช้ร่วมสาย${previewLnInfo.n.replace('สาย', '')}`
                          : 'คลังอาวุธประจำสาย'}
                      </span>
                      <div className="sanctuaryLineageStepper">
                        <button
                          type="button"
                          className="sanctuaryStepBtn"
                          aria-label="สายก่อนหน้า"
                          onClick={() => {
                            const prevLn = (previewLn + TOTAL_LINEAGE_COUNT - 1) % TOTAL_LINEAGE_COUNT;
                            setPreviewLn(prevLn);
                            setPreviewWpnKey(null);
                            setSkinScope('native');
                          }}
                        >
                          ‹
                        </button>
                        <select
                          className="gachaFocusSelect"
                          aria-label="เลือกสายอาชีพที่ต้องการแต่งตัว"
                          value={String(previewLn)}
                          onChange={(e) => {
                            const lnIdx = Number(e.target.value);
                            setPreviewLn(lnIdx);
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
                          className="sanctuaryStepBtn"
                          aria-label="สายถัดไป"
                          onClick={() => {
                            const nextLn = (previewLn + 1) % TOTAL_LINEAGE_COUNT;
                            setPreviewLn(nextLn);
                            setPreviewWpnKey(null);
                            setSkinScope('native');
                          }}
                        >
                          ›
                        </button>
                      </div>
                    </div>

                    {sharedCompatEntries.length > 0 && (
                      <div className="gachaFocusStatChips isScopeToggle" role="group" aria-label="กรองรายการอาวุธ">
                        <button
                          type="button"
                          className={`gachaFocusStatChip${skinScope === 'native' ? ' on' : ''}`}
                          onClick={() => setSkinScope('native')}
                        >
                          {previewLnInfo.i} ประจำสาย ({nativeWpnEntries.length})
                        </button>
                        <button
                          type="button"
                          className={`gachaFocusStatChip${skinScope === 'shared' ? ' on' : ''}`}
                          onClick={() => setSkinScope('shared')}
                        >
                          🔗 ใช้ร่วมได้ ({sharedCompatEntries.length})
                        </button>
                      </div>
                    )}

                    <div className="sanctuaryTableWrap">
                      <table className="sanctuaryTable" aria-label="รายการสกินอาวุธ">
                        <colgroup>
                          <col style={{ width: '44%' }} />
                          <col style={{ width: '18%' }} />
                          <col style={{ width: '14%' }} />
                          <col style={{ width: '24%' }} />
                        </colgroup>
                        <thead>
                          <tr>
                            <th>อาวุธ</th>
                            <th className="isCenter">ระดับ</th>
                            <th className="isCenter">แนว</th>
                            <th className="isNum">สถานะ</th>
                          </tr>
                        </thead>
                        <tbody>
                          {visibleSkinEntries.length === 0 ? (
                            <tr>
                              <td colSpan={4} className="sanctuaryTableEmpty">
                                ไม่พบรายการอาวุธในหมวดนี้
                              </td>
                            </tr>
                          ) : (
                            visibleSkinEntries.map((entry) => {
                              const entryRc = SKIN_RARITY_COLOR[entry.rarity];
                              const entryRcInk = toLightInk(entryRc, '#374151');
                              const isActive = selectedEntry?.key === entry.key;
                              const fxHex =
                                entry.fxColor != null
                                  ? `#${entry.fxColor.toString(16).padStart(6, '0')}`
                                  : null;
                              const entryRole = SKIN_STAT_ROLE_META[entry.statRole];
                              const isCompat =
                                entry.category != null &&
                                canLineageUseWeaponCategory(previewLn, entry.category);
                              const catLabel = entry.category
                                ? WEAPON_CATEGORY_META[entry.category].shortLabel
                                : 'อาวุธ';
                              const openSkinDetail = () => {
                                selectGalleryEntry(entry);
                                setSkinDetailOpen(true);
                              };
                              return (
                                <tr
                                  key={entry.key}
                                  tabIndex={0}
                                  aria-selected={isActive}
                                  className={`${isActive ? 'isActive' : ''}${
                                    !entry.unlocked ? ' isLockedRow' : ''
                                  }`.trim()}
                                  style={{ '--rc': entryRcInk } as CSSProperties}
                                  onClick={openSkinDetail}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                      e.preventDefault();
                                      openSkinDetail();
                                    }
                                  }}
                                >
                                  <td>
                                    <div
                                      className="sanctuaryCellName"
                                      style={{ color: entryRcInk }}
                                      title={`${entry.name} (${catLabel})`}
                                    >
                                      {fxHex && (
                                        <span
                                          className="skinAuraDot"
                                          style={{ backgroundColor: fxHex }}
                                          aria-hidden="true"
                                        />
                                      )}
                                      <span className="sanctuaryCellIcon" aria-hidden="true">
                                        {entry.icon}
                                      </span>
                                      <span className="sanctuaryCellNameText">{entry.name}</span>
                                    </div>
                                  </td>
                                  <td className="isCenter" style={{ color: entryRcInk }}>
                                    {SKIN_RARITY_NAME[entry.rarity]}
                                  </td>
                                  <td
                                    className="isCenter"
                                    style={
                                      entry.rarity > 0
                                        ? { color: toLightInk(entryRole.color, '#475569') }
                                        : undefined
                                    }
                                    title={entry.rarity > 0 ? entryRole.label : 'พื้นฐาน'}
                                  >
                                    {entry.rarity > 0 ? entryRole.icon : '—'}
                                  </td>
                                  <td
                                    className={`isNum ${
                                      !isCompat
                                        ? 'sanctuaryCellWarn'
                                        : entry.equipped
                                        ? 'sanctuaryCellOk'
                                        : entry.unlocked
                                        ? 'sanctuaryCellMuted'
                                        : 'sanctuaryCellLock'
                                    }`}
                                  >
                                    <span>
                                      {!isCompat
                                        ? '⚠ ใช้ไม่ได้'
                                        : entry.equipped
                                        ? '✓ ใส่'
                                        : entry.unlocked
                                        ? 'พร้อม'
                                        : '🔒 ล็อค'}
                                    </span>
                                    <span className="sanctuaryRowChevron" aria-hidden="true">›</span>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              }

              const rc = SKIN_RARITY_COLOR[selectedEntry.rarity];
              const rcInk = toLightInk(rc, '#374151');
              const itemRates = getSkinBonusForItem(
                selectedEntry.kind,
                selectedEntry.rarity,
                selectedEntry.id
              );
              const roleMeta = SKIN_STAT_ROLE_META[selectedEntry.statRole];
              const memberCount = memberCountByLn[previewLn] ?? 0;
              const selectedWpnCat =
                selectedEntry.category ? WEAPON_CATEGORY_META[selectedEntry.category] : null;
              const isSelectedCompatible =
                selectedEntry.category != null &&
                canLineageUseWeaponCategory(previewLn, selectedEntry.category);

              return (
                <>
                  <div className="sanctuaryDetailBar">
                    <button
                      type="button"
                      className="sanctuaryBackBtn"
                      onClick={() => setSkinDetailOpen(false)}
                    >
                      ← คลังอาวุธ
                    </button>
                    <span className="sanctuaryDetailBarMeta">
                      {previewLnInfo.i} {previewLnInfo.n} · ระดับ{SKIN_RARITY_NAME[selectedEntry.rarity]}
                    </span>
                  </div>

                  <div className="sanctuaryDetailScroll">
                    <div
                      className="sanctuaryDetailHero"
                      style={
                        {
                          '--gacha-ln-col': previewLnColor,
                          '--gacha-rc': rcInk,
                          '--omen-col': previewLnColor,
                        } as CSSProperties
                      }
                    >
                      <div className="sanctuaryDetailMedia">
                        <GachaAstrolabeBackdropSvg accentColor={previewLnColor} />
                        <div className="gachaHeroStageWrap">
                          <HeroPreviewCenter
                            locked={!selectedEntry.unlocked}
                            gender={previewGender}
                            onToggleGender={() => setPreviewGender((g) => (g === 0 ? 1 : 0))}
                          >
                            <SkinArtwork
                              kind="char"
                              skinId={getActiveCharSkin(skins, previewLn)?.id ?? ''}
                              ln={previewLn}
                              partnerSkinId={previewWpnEntry?.id}
                              gender={previewGender}
                              fullBody
                              yawDeg={30}
                              className="gachaHero3dImg"
                            />
                          </HeroPreviewCenter>
                        </div>
                      </div>

                      <div className="sanctuaryDetailInfo">
                        <div className="gachaStageKicker">
                          <span>{previewLnInfo.i} {previewLnInfo.n}</span>
                          <span aria-hidden="true">·</span>
                          <span style={{ color: rcInk }}>ระดับ{SKIN_RARITY_NAME[selectedEntry.rarity]}</span>
                          {selectedEntry.rarity > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span style={{ color: toLightInk(roleMeta.color, '#475569') }}>
                                {roleMeta.icon} {roleMeta.label}
                              </span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span
                            style={{
                              color: !isSelectedCompatible
                                ? '#c2410c'
                                : selectedEntry.equipped
                                ? '#15803d'
                                : selectedEntry.unlocked
                                ? '#92400e'
                                : '#b91c1c',
                            }}
                          >
                            {!isSelectedCompatible
                              ? '⚠ ใช้กับสายนี้ไม่ได้'
                              : selectedEntry.equipped
                              ? `✓ ใส่อยู่ (${memberCount} คน)`
                              : selectedEntry.unlocked
                              ? 'พร้อมใส่'
                              : '🔒 ยังไม่ปลดล็อค'}
                          </span>
                        </div>

                        <div className="gachaStageTitleRow">
                          <h3 style={{ color: rcInk }}>{selectedEntry.name}</h3>
                        </div>

                        <div className="sanctuaryDetailDesc" title={selectedEntry.desc}>
                          {selectedWpnCat
                            ? `${selectedWpnCat.icon} ${selectedWpnCat.label} · ${selectedWpnCat.perkBadge} · ${selectedEntry.desc}`
                            : selectedEntry.desc}
                        </div>
                      </div>
                    </div>

                    <div className="gachaPitySection">
                      <div className="gachaSectionHead">
                        <span>โบนัสสกินอาวุธ (ทั้งสาย)</span>
                        <small>{selectedEntry.rarity === 0 ? 'อาวุธประจำสาย' : `ระดับ${SKIN_RARITY_NAME[selectedEntry.rarity]}`}</small>
                      </div>
                      <div className="sanctuaryStatStrip">
                        {SKIN_BONUS_ICON_META.map((m) => {
                          const pct = Math.round((itemRates[m.key] || 0) * 100);
                          return (
                            <div
                              key={m.key}
                              className={`sanctuaryStatCell${pct > 0 ? ' isHi' : ''}`}
                              title={m.desc}
                            >
                              <span>{m.icon} {m.label}</span>
                              <b style={pct > 0 ? { color: rcInk } : undefined}>
                                {pct > 0 ? `+${pct}%` : '—'}
                              </b>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="gachaRateSummary">
                      <div className="gachaRateLegend">
                        <span>
                          {selectedEntry.rarity === 0
                            ? `สุ่มสกินอาวุธเพิ่มเพื่อรับโบนัสทั้ง${previewLnInfo.n}`
                            : 'โบนัสมีผลกับศิษย์ทั้งสาย · ตีบวกและอัปดาวได้ที่แท็บ 🔨 ตีบวก (โรงหลอมศาสตราวุธ)'}
                        </span>
                      </div>
                    </div>
                  </div>
                </>
              );
            })()}
          </div>

          {skinDetailOpen && selectedEntry && (() => {
            const targetLnInfo = LN[previewLn] ?? LN[0];
            const isCompat =
              selectedEntry.category != null &&
              canLineageUseWeaponCategory(previewLn, selectedEntry.category);
            const allowedText = getAllowedWeaponCategories(previewLn)
              .map((c) => WEAPON_CATEGORY_META[c].label)
              .join('/');
            const paidRarity =
              selectedEntry.rarity > 0 ? (selectedEntry.rarity as 1 | 2 | 3) : null;
            const unlockCost = paidRarity ? SKIN_SHARD_UNLOCK_COST[paidRarity] : null;
            const memberCount = memberCountByLn[previewLn] ?? 0;

            return (
              <div className="cardFoot gachaPinnedFoot">
                {!selectedEntry.unlocked ? (
                  <>
                    <button
                      type="button"
                      className={`gachaPullBtn isSingle${
                        unlockCost != null && shards < unlockCost ? ' isLow' : ''
                      }`}
                      disabled={unlockCost == null || shards < unlockCost}
                      onClick={() => {
                        engine.upgradeSkinWithShards(selectedEntry.kind, selectedEntry.id);
                        onRefresh();
                      }}
                    >
                      <span className="gachaPullTitle">
                        {unlockCost != null ? `🧩 ปลดล็อค (${unlockCost}🧩)` : 'ปลดล็อคไม่ได้'}
                      </span>
                      <span className="gachaPullCost">
                        มีเศษสกิน {shards.toLocaleString('en')} 🧩
                      </span>
                    </button>

                    <button
                      type="button"
                      className="gachaPullBtn isMulti"
                      onClick={() => {
                        setSkinDetailOpen(false);
                        setGachaDetailOpen(false);
                        onSwitchMode('gacha', previewLn);
                      }}
                    >
                      <span className="gachaPullTitle">🎲 สุ่มอาวุธ</span>
                      <span className="gachaPullCost">ลุ้นอาวุธ &amp; สะสม 🧩 เพิ่ม</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="gachaPullBtn isSingle"
                      onClick={() => {
                        setSkinDetailOpen(false);
                        setGachaDetailOpen(false);
                        onSwitchMode('gacha', previewLn);
                      }}
                    >
                      <span className="gachaPullTitle">🎲 สุ่มอาวุธเพิ่ม</span>
                      <span className="gachaPullCost">ไปแท่นอัญเชิญสกิน</span>
                    </button>

                    {selectedEntry.equipped ? (
                      <button type="button" className="gachaPullBtn isMulti" disabled>
                        <span className="gachaPullTitle">✓ {targetLnInfo.n} สวมใส่อยู่</span>
                        <span className="gachaPullCost">
                          โบนัสทั้งสาย · {memberCount} คน
                        </span>
                      </button>
                    ) : !isCompat ? (
                      <button
                        type="button"
                        className="gachaPullBtn isMulti"
                        disabled
                        title={`${targetLnInfo.n} ใช้อาวุธประเภท ${allowedText}`}
                      >
                        <span className="gachaPullTitle">🔒 ใช้กับสายนี้ไม่ได้</span>
                        <span className="gachaPullCost">ใช้ได้เฉพาะ {allowedText}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="gachaPullBtn isMulti"
                        onClick={() => {
                          if (engine.setEquippedWeaponSkin(previewLn, selectedEntry.id)) {
                            onRefresh();
                          }
                        }}
                      >
                        <span className="gachaPullTitle">✨ ใส่ให้ {targetLnInfo.n}</span>
                        <span className="gachaPullCost">
                          มีผลกับศิษย์ทั้งสาย ({memberCount} คน)
                        </span>
                      </button>
                    )}
                  </>
                )}
              </div>
            );
          })()}
        </>
      ) : (
        <>
          <div
            className={`cardBody gachaSanctuaryBody${isPulling ? ' isRitualActive' : ''}`}
            style={
              isPulling
                ? ({
                    '--omen-col': getRitualOmenColor(forgePhase, ritualMaxRarity, '#d97706'),
                  } as CSSProperties)
                : undefined
            }
          >
            {renderUnifiedToolbar()}

            {!showRates ? (
              (() => {
                const bannerEntries = allGalleryEntries.filter(
                  (e) => e.rarity > 0 && e.kind === 'weapon'
                );
                const immortalPool = bannerEntries.filter((e) => e.rarity === 3);
                const matchesFocus = (e: (typeof allGalleryEntries)[number]) =>
                  (focusLn == null || e.ln === focusLn) &&
                  skinMatchesStatFocus(e.kind, e.rarity, e.id, focusStat);

                let featuredPicks: typeof allGalleryEntries = [];
                if (focusLn != null) {
                  const lnPool = bannerEntries
                    .filter((e) => e.ln === focusLn)
                    .sort((a, b) => {
                      const mA = skinMatchesStatFocus(a.kind, a.rarity, a.id, focusStat) ? 1 : 0;
                      const mB = skinMatchesStatFocus(b.kind, b.rarity, b.id, focusStat) ? 1 : 0;
                      if (mA !== mB) return mB - mA;
                      if (a.rarity !== b.rarity) return b.rarity - a.rarity;
                      return (a.unlocked ? 1 : 0) - (b.unlocked ? 1 : 0);
                    });
                  featuredPicks = lnPool.slice(0, 6);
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
                      if (poolForLn.length === 0) continue;
                      const pickEntry =
                        poolForLn.find((e) => !e.unlocked) ??
                        poolForLn[0];
                      if (pickEntry) {
                        featuredPicks.push(pickEntry);
                        seenKeys.add(pickEntry.key);
                        seenStyles.add(pickEntry.style);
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

                const spotLnInfo = spotlightEntry ? (LN[spotlightEntry.ln] ?? LN[0]) : LN[0];
                const spotLnColor = spotLnInfo
                  ? `#${(spotLnInfo.c ?? 0xffd26a).toString(16).padStart(6, '0')}`
                  : '#ffd26a';
                const spotRc = spotlightEntry
                  ? SKIN_RARITY_COLOR[spotlightEntry.rarity]
                  : '#ffd23a';

                const pairedPartnerId = spotlightEntry
                  ? getActiveCharSkin(skins, spotlightEntry.ln)?.id
                  : undefined;

                const spotRcInk = toLightInk(spotRc, '#92400e');
                const pityNodes = Array.from({ length: SKIN_PITY_MAX }, (_, idx) => idx);
                const ritualOmenColor = getRitualOmenColor(forgePhase, ritualMaxRarity, spotLnColor);

                const renderPityAndRates = () => (
                  <div className="sanctuaryGachaTop">
                    <div className="gachaPitySection">
                      <div className="gachaSectionHead">
                        <span className={pityReady ? 'isPityHot' : ''}>
                          {pityReady
                            ? '✨ ครั้งถัดไปการันตีระดับเซียน 100%'
                            : '🎯 พลังดาราการันตีระดับเซียน'}
                        </span>
                        <b className="gachaPityCounter">
                          {displayPity}/{SKIN_PITY_MAX}
                        </b>
                      </div>

                      <div
                        className="gachaStarTrack"
                        aria-label={`สะสมการันตี ${displayPity} จาก ${SKIN_PITY_MAX}`}
                      >
                        <div
                          className="gachaStarLineFill"
                          style={{ width: `${pityPct}%` }}
                          aria-hidden="true"
                        />
                        {pityNodes.map((idx) => {
                          const lit = idx < displayPity;
                          const isFinal = idx === SKIN_PITY_MAX - 1;
                          const isNextTarget = idx === displayPity;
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

                    <div className="gachaRateSummary">
                      <div className="gachaRateBar" aria-hidden="true">
                        {([1, 2, 3] as const).map((r) => (
                          <span
                            key={r}
                            style={{
                              width: `${Math.round(SKIN_RARITY_RATES[r] * 100)}%`,
                              backgroundColor: toLightInk(SKIN_RARITY_COLOR[r], '#b45309'),
                            }}
                          />
                        ))}
                      </div>
                      <div className="gachaRateLegend">
                        {([1, 2, 3] as const).map((r, idx) => (
                          <span key={r} className="gachaRateLegendItem">
                            {idx > 0 && <span className="gachaSep" aria-hidden="true">· </span>}
                            <span style={{ color: toLightInk(SKIN_RARITY_COLOR[r], '#374151') }}>
                              {SKIN_RARITY_NAME[r]}
                            </span>{' '}
                            <b>{Math.round(SKIN_RARITY_RATES[r] * 100)}%</b>
                          </span>
                        ))}
                        <span className="gachaSep" aria-hidden="true">·</span>
                        <span>ซ้ำ = 🪙 + 🧩</span>
                      </div>
                    </div>
                  </div>
                );

                return (
                  <>
                    {!gachaDetailOpen || !spotlightEntry ? (
                      <div className="sanctuaryListPane">
                        {renderPityAndRates()}

                        <div className="gachaSectionHead">
                          <span>
                            {focusLn != null
                              ? `สกินสาย${LN[focusLn]?.n.replace('สาย', '') ?? ''}`
                              : SKIN_BANNER_META[bannerMode].label}
                          </span>
                          <select
                            className="gachaFocusSelect"
                            aria-label="ปักหมุดสายอาชีพ"
                            disabled={isPulling}
                            value={focusLn == null ? 'all' : String(focusLn)}
                            onChange={(e) => {
                              const v = e.target.value;
                              handleChangeFocusLn(v === 'all' ? null : Number(v));
                            }}
                          >
                            <option value="all">🎯 ทุกสาย (ไม่ปักหมุด)</option>
                            {LN.map((lnDef, idx) => (
                              <option key={idx} value={String(idx)}>
                                {lnDef.i} {lnDef.n} (+50%)
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="gachaFocusStatChips" role="group" aria-label="ปักหมุดแนวค่าพลัง">
                          {SKIN_FOCUS_STAT_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={isPulling}
                              className={`gachaFocusStatChip${focusStat === opt.id ? ' on' : ''}`}
                              onClick={() => handleChangeFocusStat(opt.id)}
                            >
                              {opt.icon} {opt.label}
                            </button>
                          ))}
                        </div>

                        <div className="sanctuaryTableWrap">
                          <table className="sanctuaryTable" aria-label="รายการอาวุธเด่นในตู้อัญเชิญ">
                            <colgroup>
                              <col style={{ width: '42%' }} />
                              <col style={{ width: '22%' }} />
                              <col style={{ width: '12%' }} />
                              <col style={{ width: '24%' }} />
                            </colgroup>
                            <thead>
                              <tr>
                                <th>อาวุธ</th>
                                <th>สาย</th>
                                <th className="isCenter">แนว</th>
                                <th className="isNum">ระดับ</th>
                              </tr>
                            </thead>
                            <tbody>
                              {featuredPicks.length === 0 ? (
                                <tr>
                                  <td colSpan={4} className="sanctuaryTableEmpty">
                                    ไม่พบอาวุธที่ตรงกับตัวกรอง
                                  </td>
                                </tr>
                              ) : (
                                featuredPicks.map((entry) => {
                                  const rc = SKIN_RARITY_COLOR[entry.rarity];
                                  const rcInk = toLightInk(rc, '#374151');
                                  const lnInfo = LN[entry.ln] ?? LN[0];
                                  const isActive = spotlightEntry?.key === entry.key;
                                  const entryRole = SKIN_STAT_ROLE_META[entry.statRole];
                                  const fxHex =
                                    entry.fxColor != null
                                      ? `#${entry.fxColor.toString(16).padStart(6, '0')}`
                                      : null;
                                  const openGachaDetail = () => {
                                    setGachaSpotlightKey(entry.key);
                                    setGachaDetailOpen(true);
                                  };
                                  return (
                                    <tr
                                      key={entry.key}
                                      tabIndex={0}
                                      aria-selected={isActive}
                                      className={isActive ? 'isActive' : ''}
                                      style={{ '--rc': rcInk } as CSSProperties}
                                      onClick={openGachaDetail}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                          e.preventDefault();
                                          openGachaDetail();
                                        }
                                      }}
                                    >
                                      <td>
                                        <div
                                          className="sanctuaryCellName"
                                          style={{ color: rcInk }}
                                          title={entry.name}
                                        >
                                          {fxHex && (
                                            <span
                                              className="skinAuraDot"
                                              style={{ backgroundColor: fxHex }}
                                              aria-hidden="true"
                                            />
                                          )}
                                          <span className="sanctuaryCellNameText">{entry.name}</span>
                                        </div>
                                      </td>
                                      <td className="sanctuaryCellMuted" title={lnInfo.n}>
                                        {lnInfo.i} {lnInfo.n.replace('สาย', '')}
                                      </td>
                                      <td
                                        className="isCenter"
                                        style={{ color: toLightInk(entryRole.color, '#475569') }}
                                        title={entryRole.label}
                                      >
                                        {entryRole.icon}
                                      </td>
                                      <td
                                        className="isNum"
                                        style={{ color: rcInk }}
                                        title={entry.unlocked ? 'สะสมแล้ว' : `ระดับ${SKIN_RARITY_NAME[entry.rarity]}`}
                                      >
                                        <span>
                                          {entry.unlocked && (
                                            <span className="sanctuaryCellOk" aria-label="สะสมแล้ว">
                                              ✓{' '}
                                            </span>
                                          )}
                                          {SKIN_RARITY_NAME[entry.rarity]}
                                        </span>
                                        <span className="sanctuaryRowChevron" aria-hidden="true">›</span>
                                      </td>
                                    </tr>
                                  );
                                })
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="sanctuaryDetailBar">
                          <button
                            type="button"
                            className="sanctuaryBackBtn"
                            onClick={() => setGachaDetailOpen(false)}
                          >
                            ← แท่นอัญเชิญ
                          </button>
                          <button
                            type="button"
                            className="gachaInspectLink"
                            onClick={() => {
                              setPreviewLn(spotlightEntry.ln);
                              setPreviewWpnKey(spotlightEntry.key);
                              setSkinScope('native');
                              setSkinDetailOpen(true);
                              setGachaDetailOpen(false);
                              onSwitchMode('skins', spotlightEntry.ln);
                            }}
                          >
                            ดูในคลัง ↗
                          </button>
                        </div>

                        <div className="sanctuaryDetailScroll">
                          <div
                            className="sanctuaryDetailHero"
                            style={
                              {
                                '--gacha-ln-col': spotLnColor,
                                '--gacha-rc': spotRcInk,
                                '--omen-col': spotLnColor,
                              } as CSSProperties
                            }
                          >
                            <div className="sanctuaryDetailMedia">
                              <GachaAstrolabeBackdropSvg
                                forgePhase="idle"
                                pityReady={pityReady}
                                accentColor={spotLnColor}
                              />
                              <div className="gachaHeroStageWrap">
                                <HeroPreviewCenter
                                  gender={previewGender}
                                  onToggleGender={() => setPreviewGender((g) => (g === 0 ? 1 : 0))}
                                >
                                  <SkinArtwork
                                    kind={spotlightEntry.kind}
                                    skinId={spotlightEntry.id}
                                    partnerSkinId={pairedPartnerId}
                                    gender={previewGender}
                                    fullBody
                                    yawDeg={30}
                                    className="gachaHero3dImg"
                                  />
                                </HeroPreviewCenter>
                              </div>
                            </div>

                            <div className="sanctuaryDetailInfo">
                              <div className="gachaStageKicker">
                                <span>{spotLnInfo.i} {spotLnInfo.n}</span>
                                <span aria-hidden="true" className="gachaHideTiny">·</span>
                                <span className="gachaHideTiny">อาวุธ 3D</span>
                                <span aria-hidden="true">·</span>
                                <span
                                  className="skinRoleBadge"
                                  style={
                                    {
                                      '--role-col': toLightInk(
                                        SKIN_STAT_ROLE_META[spotlightEntry.statRole].color,
                                        '#475569'
                                      ),
                                    } as CSSProperties
                                  }
                                >
                                  {SKIN_STAT_ROLE_META[spotlightEntry.statRole].icon}{' '}
                                  {SKIN_STAT_ROLE_META[spotlightEntry.statRole].label}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span style={{ color: spotlightEntry.unlocked ? '#15803d' : '#92400e' }}>
                                  {spotlightEntry.unlocked
                                    ? '✓ สะสมแล้ว'
                                    : `ระดับ${SKIN_RARITY_NAME[spotlightEntry.rarity]}`}
                                </span>
                              </div>

                              <div className="gachaStageTitleRow">
                                <h3 style={{ color: spotRcInk }}>{spotlightEntry.name}</h3>
                              </div>

                              <div className="sanctuaryDetailDesc">
                                {formatSkinBonusSummary(
                                  spotlightEntry.kind,
                                  spotlightEntry.rarity,
                                  spotlightEntry.id
                                )}
                                {spotlightEntry.desc ? ` · ${spotlightEntry.desc}` : ''}
                              </div>
                            </div>
                          </div>

                          {renderPityAndRates()}
                        </div>
                      </>
                    )}

                    {isPulling && (
                      <button
                        type="button"
                        className={`gachaRitualOverlay is-${forgePhase}${
                          ritualMaxRarity >= 3 ? ' isImmortalPull' : ''
                        }`}
                        style={{ '--omen-col': ritualOmenColor } as CSSProperties}
                        onClick={skipPullAnim}
                      >
                        <GachaAstrolabeBackdropSvg
                          forgePhase={forgePhase}
                          forgeMode={forgeMode}
                          pityReady={pityReady}
                          maxRarity={ritualMaxRarity}
                          accentColor={spotLnColor}
                        />
                        <span className="gachaRitualCrest" aria-hidden="true">
                          <span className="gachaRitualGlyph">
                            {forgePhase === 'omen3' ||
                            (forgePhase === 'burst' && ritualMaxRarity >= 3)
                              ? '🌟'
                              : forgePhase === 'omen2' ||
                                (forgePhase === 'burst' && ritualMaxRarity === 2)
                              ? '⚡'
                              : forgePhase === 'omen1'
                              ? '💠'
                              : '✦'}
                          </span>
                        </span>
                        <b>{ritualStatus || 'กำลังเปิดนิมิตดาราสวรรค์...'}</b>
                        <small>แตะเพื่อข้ามแอนิเมชั่น</small>
                      </button>
                    )}
                  </>
                );
              })()
            ) : (
              (() => {
                const gachaWpns = WEAPON_SKIN_CATALOG.filter((d) => d.rarity > 0);
                const activePoolTotal = gachaWpns.length;
                const immortalRefund = getSkinDuplicateRefund(3);
                return (
                  <div className="gachaRatesLayout">
                    <div className="gachaRateSection">
                      <div className="gachaSectionHead">
                        <span>
                          อัตราการออก · {SKIN_BANNER_META[bannerMode].label} ({activePoolTotal} แบบ)
                        </span>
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
                          const wItems = gachaWpns.filter((d) => d.rarity === r);
                          const ownedCount = wItems.filter((d) => unlockedWpnSet.has(d.id)).length;
                          const tierTotal = wItems.length;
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
                                {wItems.length} อาวุธ · มี {ownedCount}/{tierTotal}
                              </div>
                              <div className="gachaRateTierMeta">
                                ซ้ำ: +{ref.coins}🪙 +{ref.shards}🧩
                                {ref.tickets > 0 ? ` +${immortalRefund.tickets}🎫` : ''}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <div className="gachaRatesNote">
                        ตู้สุ่มเฉพาะสกินอาวุธ 3D ({activePoolTotal} แบบ) · ปักหมุดเรต +50% · การันตีเซียนเน้นอาวุธใหม่ที่ยังไม่มี · ได้ +1🧩 เศษสกิน/ครั้ง
                      </div>
                    </div>

                    <div className="gachaRatesCols">
                      <div className="gachaRateSection">
                        <div className="gachaSectionHead">
                          <span>แหล่งรับตั๋ว</span>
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
                            <span>📅 รายวัน / 🗓️ สัปดาห์</span>
                            <b>
                              {QUEST_TICKET_SUMMARY.dailyTotal} / {QUEST_TICKET_SUMMARY.weeklyTotal} 🎫
                            </b>
                          </div>
                          <div className="gachaRuleItem">
                            <span>🌕 รายเดือน</span>
                            <b>สูงสุด {QUEST_TICKET_SUMMARY.monthlyTotal} 🎫/เดือน</b>
                          </div>
                          <div className="gachaRuleItem">
                            <span>🐉 บอสอสูร / 🏝️ นิรันดร์</span>
                            <b>
                              {SKIN_TICKET_BOSS_RATES.islandBase} 🎫 /{' '}
                              {Math.round(SKIN_TICKET_BOSS_RATES.towerBossChance * 100)}%
                            </b>
                          </div>
                          <div className="gachaRuleItem">
                            <span>🧩 แลกปลดล็อคสกินตรง</span>
                            <b>
                              {SKIN_SHARD_UNLOCK_COST[1]}/{SKIN_SHARD_UNLOCK_COST[2]}/
                              {SKIN_SHARD_UNLOCK_COST[3]} 🧩
                            </b>
                          </div>
                        </div>
                      </div>

                      <div className="gachaRateSection">
                        <div className="gachaSectionHead">
                          <span>แนวพลังสกิน 5 ค่า</span>
                        </div>
                        <div className="gachaBonusList">
                          {([1, 2, 3] as const).map((r) => {
                            const wpnPctRange = r === 1 ? '3%–10%' : r === 2 ? '6%–16%' : '10%–24%';
                            return (
                              <div
                                key={r}
                                className="gachaBonusTierLine"
                                style={{ '--rc': SKIN_RARITY_COLOR[r] } as CSSProperties}
                              >
                                <div className="gachaBonusTierTitle">
                                  {SKIN_RARITY_NAME[r]} (6 สายพลัง: จู่โจม/ยืนชน/ปราณ/พริ้วไว/โอสถ/สมดุล)
                                </div>
                                <div className="gachaBonusStatText">
                                  🗡️ อาวุธ 3D: +{wpnPctRange}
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
                  }${isPulling && forgeMode === 'ticket1' ? ' isSummoning' : ''}`}
                  disabled={isPulling}
                  onClick={() => handlePull('ticket1')}
                >
                  <span className="gachaPullTitle">
                    {isPulling && forgeMode === 'ticket1' ? '✨ กำลังอัญเชิญ...' : '🎫 สุ่ม 1 ครั้ง'}
                  </span>
                  <span className="gachaPullCost">{SKIN_GACHA_COSTS.ticket1} 🎫</span>
                </button>

                <button
                  type="button"
                  className={`gachaPullBtn isMulti${
                    tickets < SKIN_GACHA_COSTS.ticket10 ? ' isLow' : ''
                  }${isPulling && forgeMode === 'ticket10' ? ' isSummoning' : ''}`}
                  disabled={isPulling}
                  onClick={() => handlePull('ticket10')}
                >
                  <span className="gachaPullTitle">
                    {isPulling && forgeMode === 'ticket10' ? '🌟 กำลังเปิดนิมิต ×10...' : '✨ อัญเชิญ 10 ครั้ง'}
                  </span>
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
                  onClick={() => {
                    setShowRates(false);
                    onSwitchMode('gacha', previewLn);
                  }}
                >
                  <span className="gachaPullTitle">← กลับแท่นอัญเชิญ</span>
                  <span className="gachaPullCost">รายการอาวุธ &amp; สุ่มอาวุธ</span>
                </button>

                <button
                  type="button"
                  className={`gachaPullBtn isMulti${
                    tickets < SKIN_GACHA_COSTS.ticket10 ? ' isLow' : ''
                  }`}
                  disabled={isPulling}
                  onClick={() => {
                    setShowRates(false);
                    if (mode !== 'gacha') onSwitchMode('gacha', previewLn);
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
        const focusedDef = getWeaponSkinDef(focusedItem.id);
        const newCount = recentPull.filter((x) => x.isNew).length;
        const totalPullShards = recentPull.reduce((s, x) => s + (x.grantedShards || 0), 0);
        const dupCoins = recentPull.reduce((s, x) => s + (x.refundCoins || 0), 0);
        const dupTickets = recentPull.reduce((s, x) => s + (x.refundTickets || 0), 0);
        const dropLuckTokens = recentPull.reduce((s, x) => s + (x.bonusLuckTokens || 0), 0);
        const focusedRole = focusedItem.statRole ?? getSkinStatRole(focusedItem.kind, focusedItem.id);
        const focusedRoleMeta = SKIN_STAT_ROLE_META[focusedRole];
        const alreadyEq = isSkinEquipped(focusedItem.kind, focusedItem.ln, focusedItem.id);
        const revealMaxRarity = recentPull.reduce<1 | 2 | 3>((m, x) => {
          const t = toRitualTier(x.rarity);
          return t > m ? t : m;
        }, 1);
        const revealMaxCol = SKIN_RARITY_COLOR[revealMaxRarity];

        const resultPageSize = isCompactViewport ? 4 : recentPull.length;
        const totalResultPages = Math.max(1, Math.ceil(recentPull.length / Math.max(1, resultPageSize)));
        const safeResultPage = Math.min(resultPage, totalResultPages - 1);
        const visiblePullItems = isCompactViewport
          ? recentPull.slice(safeResultPage * resultPageSize, (safeResultPage + 1) * resultPageSize)
          : recentPull;

        return (
          <div
            className={`gachaRevealBackdrop max-rarity-${revealMaxRarity}`}
            style={{ '--reveal-col': revealMaxCol } as CSSProperties}
            onClick={(e) => {
              e.stopPropagation();
              setShowResultModal(false);
            }}
          >
            <div
              className={`gachaRevealModal max-rarity-${revealMaxRarity}`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="gachaRevealHead">
                <div className="gachaRevealHeadTop">
                  <div className="gachaRevealTitleWrap">
                    <div className="gachaRevealTitleRow">
                      <h3>✨ นิมิตอัญเชิญสกิน ({recentPull.length} ชิ้น)</h3>
                      <div className="gachaRevealBalances">
                        <span>🎫 {tickets.toLocaleString('en')}</span>
                        <span aria-hidden="true">·</span>
                        <span>🧩 {shards.toLocaleString('en')}</span>
                        <span aria-hidden="true">·</span>
                        <span>🪙 {gems.toLocaleString('en')}</span>
                        <span aria-hidden="true">·</span>
                        <span>🧿 {luckTokens.toLocaleString('en')}</span>
                      </div>
                    </div>
                    <div className="gachaRevealSummary">
                      <span style={{ color: '#15803d' }}>
                        <b>✨ ใหม่ {newCount} ชิ้น</b>
                      </span>
                      {totalPullShards > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span style={{ color: '#0369a1' }}>
                            <b>🧩 เศษสกิน +{totalPullShards}</b>
                          </span>
                        </>
                      )}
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
                          <span style={{ color: '#0369a1' }}>
                            <b>🧿 +{dropLuckTokens}</b>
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

                {(newCount > 0 || totalResultPages > 1) && (
                  <div className="gachaRevealHeadActs">
                    {newCount > 0 && (
                      <button
                        type="button"
                        className="btn sm"
                        onClick={equipAllNewFromPull}
                      >
                        ✨ สวมใส่ของใหม่ทั้งหมด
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
                            animationDelay: `${localIdx * 64}ms`,
                          } as CSSProperties
                        }
                        onClick={() => setFocusedResultIdx(idx)}
                      >
                        <div className="gachaDivCardInner">
                          <div className="gachaDivTop">
                            <span className="gachaDivLn">
                              {lnInfo ? `${lnInfo.i} ${lnInfo.n.replace('สาย', '')}` : '✨'}
                            </span>
                            <span className="gachaDivRar" style={{ color: toLightInk(rc, '#374151') }}>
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
                            <div className="gachaDivTitle" style={{ color: toLightInk(rc, '#111827') }}>
                              {it.name}
                            </div>
                            <div className="gachaDivType">
                              อาวุธ 3D ·{' '}
                              {formatSkinBonusSummary('weapon', it.rarity, it.id)}
                            </div>
                          </div>

                          <div className="gachaDivFoot">
                            <span className="gachaDivStatus">
                              {it.isNew ? '✨ ใหม่' : '♻️ ซ้ำ'}
                              {(it.grantedShards || 0) > 0 ? ` +${it.grantedShards}🧩` : ''}
                            </span>
                            <span
                              className={`gachaDivBadge${
                                it.isNew ? ' isNew' : ' isMax'
                              }`}
                            >
                              {it.isNew
                                ? 'NEW'
                                : `+${it.refundCoins}🪙`}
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
                        <b style={{ color: toLightInk(focusedRc, '#111827') }}>{focusedItem.name}</b>
                        <span style={{ color: toLightInk(focusedRc, '#374151') }}>
                          {SKIN_RARITY_NAME[focusedItem.rarity]} ·{' '}
                          {focusedItem.isNew
                            ? '✨ ปลดล็อคใหม่'
                            : `♻️ ซ้ำ +${focusedItem.refundCoins}🪙${
                                (focusedItem.refundTickets || 0) > 0
                                  ? ` +${focusedItem.refundTickets}🎫`
                                  : ''
                              }`}
                        </span>
                      </div>
                      <div className="gachaSpotlightMeta">
                        {`🗡️ อาวุธ 3D · ${focusedLn ? `${focusedLn.i} ${focusedLn.n}` : ''}`}
                        {' · '}
                        {focusedRoleMeta.icon} {focusedRoleMeta.label}
                        {(focusedItem.grantedShards || 0) > 0
                          ? ` · 🧩 +${focusedItem.grantedShards}`
                          : ''}
                        {(focusedItem.bonusLuckTokens || 0) > 0
                          ? ` · 🧿 +${focusedItem.bonusLuckTokens}`
                          : ''}
                      </div>
                      <div className="gachaSpotlightStats">
                        {formatSkinBonusSummary(
                          focusedItem.kind,
                          focusedItem.rarity,
                          focusedItem.id
                        )}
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
