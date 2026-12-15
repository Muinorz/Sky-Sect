import { useEffect, useRef, useState, type CSSProperties } from 'react';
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
  CHAR_SKIN_CATALOG,
  SKIN_BANNER_META,
  SKIN_FOCUS_STAT_OPTIONS,
  SKIN_GACHA_COSTS,
  SKIN_MAX_STARS,
  SKIN_PITY_MAX,
  SKIN_RARITY_COLOR,
  SKIN_RARITY_NAME,
  SKIN_RARITY_RATES,
  SKIN_SHARD_STAR_COST,
  SKIN_SHARD_UNLOCK_COST,
  SKIN_STAT_ROLE_META,
  SKIN_TICKET_BOSS_RATES,
  WEAPON_SKIN_CATALOG,
  formatSkinBonusSummary,
  getActiveCharSkin,
  getActiveWeaponSkin,
  getCharSkinDef,
  getSkinBonusForItem,
  getSkinCollectionStats,
  getSkinDuplicateRefund,
  getSkinStar,
  getSkinStatRole,
  getWeaponSkinCategory,
  getWeaponSkinDef,
  skinMatchesStatFocus,
  type SkinBonusRates,
} from '../game/skins';
import type { SkinBannerMode, SkinPullResultItem, SkinStatFocus, WeaponCategory } from '../types/game';
import { HeroPreviewCenter, SkinArtwork, useTurntableDrag } from './SectArtwork';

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

function GachaAstrolabeBackdropSvg({
  forgePhase,
  forgeMode,
  pityReady,
  maxRarity,
  accentColor,
}: {
  forgePhase: GachaRitualPhase;
  forgeMode: SkinPullMode | null;
  pityReady: boolean;
  maxRarity: 1 | 2 | 3;
  accentColor: string;
}) {
  const isTenPull = forgeMode === 'ticket10';
  const idleCol = pityReady ? '#ffe680' : isTenPull ? '#ffd060' : accentColor;
  const primaryCol = getRitualOmenColor(forgePhase, maxRarity, idleCol);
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
          '--astro-col': primaryCol,
          '--astro-core': coreCol,
        } as CSSProperties
      }
      aria-hidden="true"
    >
      <svg viewBox="0 0 280 280" className="gachaAstrolabeSvg">
        <defs>
          <radialGradient id="gachaCelestialGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={primaryCol} stopOpacity={isForging ? '0.62' : '0.42'} />
            <stop offset="48%" stopColor={primaryCol} stopOpacity={isForging ? '0.24' : '0.14'} />
            <stop offset="100%" stopColor={primaryCol} stopOpacity="0" />
          </radialGradient>
          <radialGradient id="gachaBurstCore" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
            <stop offset="42%" stopColor={primaryCol} stopOpacity="0.72" />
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
            strokeOpacity={isForging ? '0.68' : '0.34'}
            strokeWidth={isHighOmen ? '1.6' : '1.1'}
            strokeDasharray="3 5"
          />
          <circle
            cx="140"
            cy="140"
            r="112"
            fill="none"
            stroke={isHighOmen ? primaryCol : 'rgba(255, 232, 168, 0.24)'}
            strokeOpacity={isHighOmen ? '0.46' : undefined}
            strokeWidth={isImmortalOmen ? '1.4' : '0.9'}
          />
          {baguaGlyphs.map((g) => (
            <g key={g.ch}>
              <circle
                cx={g.x}
                cy={g.y}
                r="9"
                fill="rgba(16, 12, 22, 0.78)"
                stroke={primaryCol}
                strokeOpacity={isForging ? '0.82' : '0.35'}
                strokeWidth={isHighOmen ? '1.2' : '0.8'}
              />
              <text
                x={g.x}
                y={g.y + 3.5}
                textAnchor="middle"
                fill={isHighOmen ? '#fff8df' : '#f5dfb0'}
                fillOpacity={isForging ? '0.95' : '0.72'}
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
            strokeOpacity={isForging ? '0.66' : '0.32'}
            strokeWidth={isHighOmen ? '1.5' : '1'}
          />
          <polygon
            points="140,56 198,82 224,140 198,198 140,224 82,198 56,140 82,82"
            fill="none"
            stroke={isHighOmen ? primaryCol : 'rgba(255, 240, 198, 0.2)'}
            strokeOpacity={isHighOmen ? '0.52' : undefined}
            strokeWidth="0.9"
            transform="rotate(22.5 140 140)"
          />
          <circle
            cx="140"
            cy="140"
            r="72"
            fill="none"
            stroke={primaryCol}
            strokeOpacity={isForging ? '0.72' : '0.4'}
            strokeWidth={isImmortalOmen ? '1.8' : '1.2'}
            strokeDasharray="12 6"
          />
          {isHighOmen && (
            <polygon
              points="140,78 184,140 140,202 96,140"
              fill="none"
              stroke={primaryCol}
              strokeOpacity="0.65"
              strokeWidth="1.2"
            />
          )}
        </g>

        {/* Orbiting Starlight Beads */}
        <g className="gachaAstroOrbits">
          <circle cx="140" cy="44" r={isHighOmen ? '4.4' : '3.6'} fill="#ffe99c" />
          <circle cx="236" cy="140" r={isHighOmen ? '3.8' : '3'} fill={primaryCol} />
          <circle cx="140" cy="236" r={isHighOmen ? '4.4' : '3.6'} fill="#ffe99c" />
          <circle cx="44" cy="140" r={isHighOmen ? '3.8' : '3'} fill={primaryCol} />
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
    for (const id of ritualTimersRef.current) {
      window.clearTimeout(id);
    }
    ritualTimersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const skins = engine.getSkinState();
  const colStats = getSkinCollectionStats(skins);
  const unlockedCharSet = new Set(skins.unlockedCharSkins);
  const unlockedWpnSet = new Set(skins.unlockedWeaponSkins);

  const bannerMode: SkinBannerMode = skins.bannerMode ?? 'all';
  const focusLn: number | null = skins.focusLn ?? null;
  const focusStat: SkinStatFocus = skins.focusStat ?? 'any';

  const handleChangeBanner = (nextBanner: SkinBannerMode) => {
    if (isPulling || nextBanner === bannerMode) return;
    engine.setSkinBannerOptions({ bannerMode: nextBanner });
    setGachaSpotlightKey(null);
    onRefresh();
  };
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

  const isSkinEquipped = (kind: 'char' | 'weapon', ln: number, id: string) =>
    kind === 'char'
      ? skins.equippedCharSkinByLineage[ln] === id
      : skins.equippedWeaponSkinByLineage[ln] === id;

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
      let starUpCount = 0;
      let totalShards = 0;
      let gotImmortal = false;
      let maxRar: 1 | 2 | 3 = 1;
      let totalRefundCoins = 0;
      let totalRefundTickets = 0;
      let totalLuckTokens = 0;
      for (let idx = 0; idx < res.length; idx++) {
        const it = res[idx];
        const rank = it.rarity * 20 + (it.isNew ? 10 : it.isStarUp ? 6 : 0);
        if (rank > bestRank) {
          bestRank = rank;
          bestIdx = idx;
        }
        if (it.isNew) newCount++;
        else {
          totalRefundCoins += it.refundCoins || 0;
          totalRefundTickets += it.refundTickets || 0;
          if (it.isStarUp) starUpCount++;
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
      if (totalShards > 0) extras.push(`+${totalShards}💎`);
      if (totalRefundCoins > 0) extras.push(`+${totalRefundCoins}🪙`);
      if (totalRefundTickets > 0) extras.push(`+${totalRefundTickets}🎫`);
      if (totalLuckTokens > 0) extras.push(`+${totalLuckTokens}🧿`);
      const extraStr = extras.length > 0 ? ` (${extras.join(' · ')})` : '';
      if (newCount > 0 && gotImmortal) {
        engine.toast(
          `🌟 ปลดล็อกสกินระดับ [เซียน] ใหม่! ตั้งค่าใช้งานได้ที่ 👥 ศิษย์ → 🎨 สกิน${extraStr}`
        );
      } else if (newCount > 0 && starUpCount > 0) {
        engine.toast(`✨ ได้สกินใหม่ ${newCount} แบบ และอัปดาว ★ ${starUpCount} ชิ้น${extraStr}`);
      } else if (newCount > 0) {
        engine.toast(`✨ ปลดล็อกสกินใหม่ ${newCount} แบบ!${extraStr}`);
      } else if (starUpCount > 0) {
        engine.toast(`★ สกินซ้ำหลอมรวมอัปดาว ${starUpCount} ชิ้น!${extraStr}`);
      } else if (extras.length > 0) {
        engine.toast(`♻️ สุ่มได้สกินดาวเต็ม${extraStr}`);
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

    // Stage 1 (580ms): Azure Rare omen lock
    schedule(580, () => {
      setForgePhase('omen1');
      setRitualStatus('💠 นิมิตสีครามส่องประกาย...');
      engine.audio.sfx('charge_tick', { vol: 0.86, pitch: 1.08 });
    });

    if (maxRar === 1) {
      schedule(1120, () => {
        engine.audio.sfx('charge_tick', { vol: 0.9, pitch: 1.24 });
      });
      schedule(1560, () => {
        setForgePhase('burst');
        setRitualStatus('✨ เผยโฉมศาสตราและอาภรณ์!');
        burstPlayedRef.current = true;
        engine.audio.sfx('forge', { vol: 0.92, pitch: 1.04 });
      });
      schedule(2000, () => finalizeReveal(res));
      return;
    }

    // Stage 2 (1160ms): Violet Fracture! Fake-out upgrade to Legend (Rarity 2)
    schedule(1160, () => {
      setForgePhase('omen2');
      setRitualStatus('⚡ ดาราม่วงฉีกนภา · นิมิตระดับตำนาน!');
      engine.audio.sfx('skill_cast', { vol: 0.78, pitch: 1.14 });
    });
    schedule(1560, () => {
      engine.audio.sfx('charge_tick', { vol: 0.92, pitch: 1.32 });
    });

    if (maxRar === 2) {
      schedule(1920, () => {
        engine.audio.sfx('charge_tick', { vol: 0.96, pitch: 1.5 });
      });
      schedule(2280, () => {
        setForgePhase('burst');
        setRitualStatus('⚡ ประทับตราตำนาน · เปิดนิมิต!');
        burstPlayedRef.current = true;
        engine.audio.sfx('lvl', { vol: 0.94, pitch: 1.05 });
      });
      schedule(2760, () => finalizeReveal(res));
      return;
    }

    // Stage 3 (1980ms): Heavens Split Open! Escalation to Immortal Gold (Rarity 3)
    schedule(1980, () => {
      setForgePhase('omen3');
      setRitualStatus('🌟 ดาราสวรรค์บรรจบ · จุติระดับเซียน!!');
      engine.audio.sfx('awaken', { vol: 0.92, pitch: 0.96 });
    });
    schedule(2400, () => {
      engine.audio.sfx('charge_tick', { vol: 0.96, pitch: 1.48 });
    });
    schedule(2740, () => {
      engine.audio.sfx('charge_tick', { vol: 1.0, pitch: 1.68 });
    });
    schedule(3080, () => {
      setForgePhase('burst');
      setRitualStatus('🌟 ฟ้าดินสะเทือน · จุติสกินระดับเซียน!');
      burstPlayedRef.current = true;
      engine.audio.sfx('awaken', { vol: 1.0, pitch: 1.08 });
    });
    schedule(3580, () => finalizeReveal(res));
  };

  const skipPullAnim = () => {
    if (!isPulling || !pendingPullRef.current) return;
    finalizeReveal(pendingPullRef.current, true);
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
      if (!it.isNew && !it.isStarUp) continue;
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
      engine.toast(`✨ อัปเดตสกินที่ได้รับ ${count} รายการให้ทั้งสายแล้ว!`);
      onRefresh();
    }
  };

  const allGalleryEntries = [
    ...CHAR_SKIN_CATALOG.map((c) => ({
      key: `char_${c.id}`,
      kind: 'char' as const,
      id: c.id,
      ln: c.ln,
      category: null as WeaponCategory | null,
      name: c.name,
      rarity: c.rarity,
      icon: c.icon,
      desc: c.desc,
      statRole: getSkinStatRole('char', c.id),
      star: getSkinStar(skins, c.id),
      unlocked: unlockedCharSet.has(c.id),
      equipped: isSkinEquipped('char', previewLn, c.id),
    })),
    ...WEAPON_SKIN_CATALOG.map((w) => ({
      key: `weapon_${w.id}`,
      kind: 'weapon' as const,
      id: w.id,
      ln: w.ln,
      category: getWeaponSkinCategory(w) as WeaponCategory | null,
      name: w.name,
      rarity: w.rarity,
      icon: w.icon,
      desc: w.desc,
      statRole: getSkinStatRole('weapon', w.id),
      star: getSkinStar(skins, w.id),
      unlocked: unlockedWpnSet.has(w.id),
      equipped: isSkinEquipped('weapon', previewLn, w.id),
    })),
  ].sort(
    (a, b) =>
      a.ln - b.ln ||
      (a.kind === b.kind ? 0 : a.kind === 'char' ? -1 : 1) ||
      a.rarity - b.rarity
  );

  const allCharEntries = allGalleryEntries.filter((e) => e.kind === 'char');
  const compatibleWpnEntries = allGalleryEntries.filter(
    (e) => e.kind === 'weapon' && e.category != null && canLineageUseWeaponCategory(previewLn, e.category)
  );
  const previewCharEntry =
    (previewCharKey ? allCharEntries.find((e) => e.key === previewCharKey) : undefined) ??
    allCharEntries.find((e) => e.equipped) ??
    allCharEntries.find((e) => e.ln === previewLn) ??
    allCharEntries[0] ??
    null;
  const previewWpnEntry =
    (previewWpnKey ? allGalleryEntries.find((e) => e.kind === 'weapon' && e.key === previewWpnKey) : undefined) ??
    compatibleWpnEntries.find((e) => e.equipped) ??
    compatibleWpnEntries.find((e) => e.ln === previewLn) ??
    compatibleWpnEntries[0] ??
    null;

  const selectedEntry =
    (focusedKind === 'weapon'
      ? previewWpnEntry ?? previewCharEntry
      : previewCharEntry ?? previewWpnEntry) ??
    allGalleryEntries[0] ??
    null;

  const selectGalleryEntry = (entry: (typeof allGalleryEntries)[number]) => {
    if (entry.kind === 'char') {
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
            <div className="skinLnBar" role="tablist" aria-label="เลือกสายอาชีพที่ต้องการแต่งตัว">
              {LN.map((lnDef, lnIdx) => {
                const lnHex = `#${(lnDef.c ?? 0xffd26a).toString(16).padStart(6, '0')}`;
                return (
                  <button
                    key={lnIdx}
                    type="button"
                    role="tab"
                    aria-selected={previewLn === lnIdx}
                    className={`skinLnPill${previewLn === lnIdx ? ' on' : ''}`}
                    style={{ '--ln-col': lnHex } as CSSProperties}
                    onClick={() => {
                      setPreviewLn(lnIdx);
                      setPreviewCharKey(null);
                      setPreviewWpnKey(null);
                    }}
                  >
                    <span aria-hidden="true">{lnDef.i}</span>
                    <span>{lnDef.n.replace('สาย', '')}</span>
                  </button>
                );
              })}
            </div>

            {selectedEntry && (() => {
              const rc = SKIN_RARITY_COLOR[selectedEntry.rarity];
              const previewLnInfo = LN[previewLn] ?? LN[0];
              const itemRates = getSkinBonusForItem(
                selectedEntry.kind,
                selectedEntry.rarity,
                selectedEntry.id,
                selectedEntry.star
              );
              const roleMeta = SKIN_STAT_ROLE_META[selectedEntry.statRole];
              const memberCount = engine.sect.el_().filter((v) => v.sx && v.sx.ln === previewLn).length;
              const selectedWpnCat =
                selectedEntry.kind === 'weapon' && selectedEntry.category
                  ? WEAPON_CATEGORY_META[selectedEntry.category]
                  : null;
              const isSelectedCompatible =
                selectedEntry.kind === 'char' ||
                (selectedEntry.category != null &&
                  canLineageUseWeaponCategory(previewLn, selectedEntry.category));

              return (
                <>
                  <div className="rosterTopHalf" style={{ '--rc': rc } as CSSProperties}>
                    {/* Top 2-Row Equal-Height Info Strip (matches Disciple Roster) */}
                    <div className="rosterTopInfoRow isSkinStrip">
                      <div className="rosterTopInfoCell">
                        <div className="rosterHeroIdent">
                          <h3 style={{ color: rc }}>{selectedEntry.name}</h3>
                          {selectedEntry.rarity > 0 && (
                            <span
                              className="skinStarPill"
                              title={`ระดับดาว ${selectedEntry.star}/${SKIN_MAX_STARS} (+20% โบนัส/ดาว)`}
                            >
                              ★{selectedEntry.star}/{SKIN_MAX_STARS}
                            </span>
                          )}
                        </div>
                        <div className="rosterHeroMeta">
                          <span>{previewLnInfo.i} {previewLnInfo.n}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {selectedEntry.kind === 'char'
                              ? 'ชุดใช้ได้ทุกสาย'
                              : `${selectedWpnCat?.icon ?? '🗡️'} ${selectedWpnCat?.label ?? 'อาวุธ'}`}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span style={{ color: rc }}>
                            ระดับ{SKIN_RARITY_NAME[selectedEntry.rarity]}
                          </span>
                          {selectedEntry.rarity > 0 && (
                            <span
                              className="skinRoleBadge"
                              style={{ '--role-col': roleMeta.color } as CSSProperties}
                              title={roleMeta.desc}
                            >
                              {roleMeta.icon} {roleMeta.label}
                            </span>
                          )}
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
                              color: !isSelectedCompatible
                                ? '#ffb88c'
                                : selectedEntry.equipped
                                ? '#9ff2af'
                                : selectedEntry.unlocked
                                ? '#ffe28a'
                                : '#ffb4a8',
                            }}
                          >
                            {!isSelectedCompatible
                              ? '⚠ ไม่ตรงสายอาวุธ'
                              : selectedEntry.equipped
                              ? `✓ ใส่ให้${previewLnInfo.n.replace('สาย', '')}`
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
                          skinId={previewCharEntry?.id ?? getActiveCharSkin(skins, previewLn)?.id ?? ''}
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

                    {/* Inline Details & 5-Stat Bonuses */}
                    <div className="skinInlineInfoBox">
                      <div className="skinInlineDesc" title={selectedEntry.desc}>
                        <span aria-hidden="true">📖</span>
                        <span>{selectedEntry.desc}</span>
                      </div>
                      {selectedWpnCat && (
                        <div
                          className="weaponCatStatsBanner"
                          style={{ '--cat-col': selectedWpnCat.color } as CSSProperties}
                        >
                          <span>
                            {selectedWpnCat.icon} ประเภท{selectedWpnCat.label} ·{' '}
                            <b>{selectedWpnCat.perkBadge}</b>
                          </span>
                          <small>{selectedWpnCat.perkSummary}</small>
                        </div>
                      )}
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
                      {selectedEntry.rarity > 0 && selectedEntry.star < SKIN_MAX_STARS && (
                        <div className="skinNextStarHint">
                          ★ ดาวถัดไป (★{selectedEntry.star + 1}):{' '}
                          {formatSkinBonusSummary(
                            selectedEntry.kind,
                            selectedEntry.rarity,
                            selectedEntry.id,
                            selectedEntry.star + 1
                          )}
                        </div>
                      )}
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
                                <span aria-hidden="true">
                                  {entry.kind === 'char'
                                    ? entryLn.i
                                    : entry.category
                                    ? WEAPON_CATEGORY_META[entry.category].icon
                                    : entryLn.i}
                                </span>
                                <span>
                                  {entry.kind === 'char'
                                    ? 'ชุด·ทุกสาย'
                                    : entry.category
                                    ? WEAPON_CATEGORY_META[entry.category].label
                                    : 'อาวุธ'}
                                </span>
                                {entry.unlocked && entry.rarity > 0 && entry.star > 0 && (
                                  <span className="skinGridCardStarBadge">★{entry.star}</span>
                                )}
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

          {selectedEntry && (() => {
            const targetLnInfo = LN[previewLn] ?? LN[0];
            const isCompat =
              selectedEntry.kind === 'char' ||
              (selectedEntry.category != null &&
                canLineageUseWeaponCategory(previewLn, selectedEntry.category));
            const allowedText = getAllowedWeaponCategories(previewLn)
              .map((c) => WEAPON_CATEGORY_META[c].label)
              .join('/');
            const paidRarity =
              selectedEntry.rarity > 0 ? (selectedEntry.rarity as 1 | 2 | 3) : null;
            const unlockCost = paidRarity ? SKIN_SHARD_UNLOCK_COST[paidRarity] : null;
            const starCost =
              selectedEntry.unlocked &&
              paidRarity &&
              selectedEntry.star < SKIN_MAX_STARS
                ? SKIN_SHARD_STAR_COST[paidRarity]
                : null;
            return (
              <div className="cardFoot rosterFoot">
                <div className="skinShardWallet" title="เศษสกินใช้ปลดล็อคหรืออัปดาวสกินโดยตรง">
                  <span>💎 เศษสกิน</span>
                  <b>{shards.toLocaleString('en')}</b>
                </div>

                {!selectedEntry.unlocked ? (
                  <>
                    {unlockCost != null && (
                      <button
                        type="button"
                        className="btn sec sm"
                        disabled={shards < unlockCost}
                        onClick={() => {
                          engine.upgradeSkinWithShards(selectedEntry.kind, selectedEntry.id);
                          onRefresh();
                        }}
                      >
                        💎 ปลดล็อค ({unlockCost}💎)
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn sm"
                      onClick={() => onSwitchMode('gacha')}
                    >
                      🎲 สุ่มปลดล็อค
                    </button>
                  </>
                ) : (
                  <>
                    {starCost != null && (
                      <button
                        type="button"
                        className="btn sec sm"
                        disabled={shards < starCost}
                        onClick={() => {
                          engine.upgradeSkinWithShards(selectedEntry.kind, selectedEntry.id);
                          onRefresh();
                        }}
                      >
                        ★ อัปดาว ({selectedEntry.star}→{selectedEntry.star + 1} · {starCost}💎)
                      </button>
                    )}
                    {selectedEntry.equipped ? (
                      <button type="button" className="btn sec sm" disabled>
                        ✓ {targetLnInfo.n} สวมใส่อยู่
                      </button>
                    ) : !isCompat ? (
                      <button
                        type="button"
                        className="btn sec sm"
                        disabled
                        title={`${targetLnInfo.n} ใช้อาวุธประเภท ${allowedText}`}
                      >
                        🔒 {targetLnInfo.n} ใช้ได้เฉพาะ {allowedText}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn sm"
                        onClick={() => {
                          const ok =
                            selectedEntry.kind === 'char'
                              ? engine.setEquippedCharSkin(previewLn, selectedEntry.id)
                              : engine.setEquippedWeaponSkin(previewLn, selectedEntry.id);
                          if (ok) {
                            onRefresh();
                          }
                        }}
                      >
                        {selectedEntry.kind === 'char'
                          ? `✨ ใส่ชุดให้ ${targetLnInfo.n}`
                          : `✨ ใส่อาวุธให้ ${targetLnInfo.n}`}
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
                    disabled={isPulling}
                    className={showRates ? 'on' : ''}
                    onClick={() => setShowRates(true)}
                  >
                    📊 เรต &amp; แหล่งตั๋ว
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

              <div className="gachaLedgerRow" aria-label="ทรัพยากรเสริม">
                <span className="isShard" title="เศษสกินสำหรับปลดล็อค/อัปดาว">
                  💎 {shards.toLocaleString('en')}
                </span>
                <span aria-hidden="true">·</span>
                <span className="isAzure">🧿 {luckTokens.toLocaleString('en')}</span>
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
              </div>
            </div>

            {/* Banner Split & Focus Rate-Up Controls */}
            <div className="gachaControlStrip">
              <div className="gachaBannerTabs" role="tablist" aria-label="เลือกตู้สุ่มสกิน">
                {(['all', 'char', 'weapon'] as const).map((bKey) => {
                  const meta = SKIN_BANNER_META[bKey];
                  return (
                    <button
                      key={bKey}
                      type="button"
                      role="tab"
                      aria-selected={bannerMode === bKey}
                      disabled={isPulling}
                      className={bannerMode === bKey ? 'on' : ''}
                      onClick={() => handleChangeBanner(bKey)}
                    >
                      {meta.icon} {meta.label}
                    </button>
                  );
                })}
              </div>

              <div className="gachaFocusRow">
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
                  <option value="all">🎯 ทุกสายอาชีพ</option>
                  {LN.map((lnDef, idx) => (
                    <option key={idx} value={String(idx)}>
                      {lnDef.i} {lnDef.n}
                    </option>
                  ))}
                </select>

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
              </div>
            </div>

            {!showRates ? (
              (() => {
                const bannerEntries = allGalleryEntries.filter((e) => {
                  if (e.rarity <= 0) return false;
                  if (bannerMode === 'char' && e.kind !== 'char') return false;
                  if (bannerMode === 'weapon' && e.kind !== 'weapon') return false;
                  return true;
                });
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
                  for (const e of statMatched) {
                    if (featuredPicks.length >= 6) break;
                    featuredPicks.push(e);
                    seenKeys.add(e.key);
                  }
                  if (featuredPicks.length < 6) {
                    for (let lnIdx = 0; lnIdx < LN.length; lnIdx++) {
                      if (featuredPicks.length >= 6) break;
                      const poolForLn = immortalPool.filter(
                        (e) => e.ln === lnIdx && !seenKeys.has(e.key)
                      );
                      if (poolForLn.length === 0) continue;
                      const preferKind = lnIdx % 2 === 0 ? 'char' : 'weapon';
                      const pickEntry =
                        poolForLn.find((e) => !e.unlocked && e.kind === preferKind) ??
                        poolForLn.find((e) => !e.unlocked) ??
                        poolForLn.find((e) => e.kind === preferKind) ??
                        poolForLn[0];
                      if (pickEntry) {
                        featuredPicks.push(pickEntry);
                        seenKeys.add(pickEntry.key);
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
                    {spotlightEntry && (() => {
                      const omenColor = getRitualOmenColor(forgePhase, ritualMaxRarity, spotLnColor);
                      const stagePhaseCls =
                        forgePhase === 'idle'
                          ? ''
                          : ` is-${forgePhase}${forgePhase !== 'burst' ? ' isChannel' : ' isBurst'}`;
                      return (
                        <div
                          className={`gachaStagePane${stagePhaseCls}${
                            ritualMaxRarity >= 3 && isPulling ? ' isImmortalPull' : ''
                          }`}
                          style={
                            {
                              '--gacha-ln-col': spotLnColor,
                              '--gacha-rc': spotRc,
                              '--omen-col': omenColor,
                            } as CSSProperties
                          }
                        >
                          <div className="gachaPillarBeam" aria-hidden="true" />
                          {isPulling && (
                            <div className="gachaRitualMotes" aria-hidden="true">
                              <span />
                              <span />
                              <span />
                              <span />
                              <span />
                              <span />
                            </div>
                          )}
                          {(forgePhase === 'omen2' || forgePhase === 'omen3' || forgePhase === 'burst') && (
                            <div
                              key={`omen-flash-${forgePhase}`}
                              className="gachaOmenFractureFlash"
                              aria-hidden="true"
                            />
                          )}

                          <GachaAstrolabeBackdropSvg
                            forgePhase={forgePhase}
                            forgeMode={forgeMode}
                            pityReady={pityReady}
                            maxRarity={ritualMaxRarity}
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
                                {spotlightEntry.kind === 'char' ? 'ชุด' : 'อาวุธ 3D'}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span
                                className="skinRoleBadge"
                                style={
                                  {
                                    '--role-col': SKIN_STAT_ROLE_META[spotlightEntry.statRole].color,
                                  } as CSSProperties
                                }
                              >
                                {SKIN_STAT_ROLE_META[spotlightEntry.statRole].icon}{' '}
                                {SKIN_STAT_ROLE_META[spotlightEntry.statRole].label}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span style={{ color: spotlightEntry.unlocked ? '#8df2a8' : '#ffe07a' }}>
                                {spotlightEntry.unlocked
                                  ? spotlightEntry.star > 0
                                    ? `✓ ★${spotlightEntry.star}/${SKIN_MAX_STARS}`
                                    : '✓ สะสมแล้ว'
                                  : `ระดับ${SKIN_RARITY_NAME[spotlightEntry.rarity]}`}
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
                              {formatSkinBonusSummary(
                                spotlightEntry.kind,
                                spotlightEntry.rarity,
                                spotlightEntry.id,
                                spotlightEntry.star
                              )}
                            </div>
                          </div>

                          {isPulling && (
                            <button
                              type="button"
                              className={`gachaRitualOverlay is-${forgePhase}`}
                              onClick={skipPullAnim}
                            >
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
                        </div>
                      );
                    })()}

                    {/* Right/Middle Control Rail: Featured Picks + Pity Constellation + Rates */}
                    <div className="gachaControlPane">
                      <div className="gachaPickSection">
                        <div className="gachaSectionHead">
                          <span>
                            {focusLn != null
                              ? `สกินสาย${LN[focusLn]?.n.replace('สาย', '') ?? ''}`
                              : SKIN_BANNER_META[bannerMode].label}
                          </span>
                          <small>
                            {focusLn != null || focusStat !== 'any'
                              ? 'เรตอัพ +50% · แตะพรีวิว 3D'
                              : 'แตะเพื่อพรีวิว 3D'}
                          </small>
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
                                      {lnInfo.i}{' '}
                                      {SKIN_STAT_ROLE_META[entry.statRole].icon}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span className={entry.unlocked ? 'isOwnedTxt' : ''}>
                                      {entry.unlocked
                                        ? entry.star > 0
                                          ? `★${entry.star}`
                                          : '✓ มี'
                                        : SKIN_RARITY_NAME[entry.rarity]}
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
                          <span>ซ้ำ = อัปดาว★ + 💎</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()
            ) : (
              (() => {
                const gachaChars =
                  bannerMode === 'weapon' ? [] : CHAR_SKIN_CATALOG.filter((d) => d.rarity > 0);
                const gachaWpns =
                  bannerMode === 'char' ? [] : WEAPON_SKIN_CATALOG.filter((d) => d.rarity > 0);
                const activePoolTotal = gachaChars.length + gachaWpns.length;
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
                                ซ้ำอัป★ (+20%/★) · +{ref.coins}🪙
                                {ref.tickets > 0 ? ` +${immortalRefund.tickets}🎫` : ''}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <div className="gachaRatesNote">
                        เลือกตู้ (รวม/ชุด/อาวุธ) &amp; ปักหมุดเรต +50% · การันตีเซียนเน้นสกินใหม่ที่ยังไม่มี · ได้ +1💎 เศษสกิน/ครั้ง (รวม {colStats.gachaTotal} แบบ)
                      </div>
                    </div>

                    <div className="gachaRatesCols">
                      <div className="gachaRateSection">
                        <div className="gachaSectionHead">
                          <span>แหล่งรับตั๋ว &amp; เศษสกิน 💎</span>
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
                            <span>💎 แลกปลดล็อคสกินตรง</span>
                            <b>
                              {SKIN_SHARD_UNLOCK_COST[1]}/{SKIN_SHARD_UNLOCK_COST[2]}/
                              {SKIN_SHARD_UNLOCK_COST[3]} 💎
                            </b>
                          </div>
                          <div className="gachaRuleItem">
                            <span>★ อัปดาว (0→{SKIN_MAX_STARS}★)</span>
                            <b>
                              {SKIN_SHARD_STAR_COST[1]}/{SKIN_SHARD_STAR_COST[2]}/
                              {SKIN_SHARD_STAR_COST[3]} 💎 (+20%/★)
                            </b>
                          </div>
                        </div>
                      </div>

                      <div className="gachaRateSection">
                        <div className="gachaSectionHead">
                          <span>แนวพลังสกิน 5 ค่า (0★ → 5★ = ×2.0)</span>
                        </div>
                        <div className="gachaBonusList">
                          {([1, 2, 3] as const).map((r) => {
                            const charPctRange = r === 1 ? '2%–6%' : r === 2 ? '3%–10%' : '5%–16%';
                            const wpnPctRange = r === 1 ? '3%–10%' : r === 2 ? '6%–16%' : '10%–24%';
                            const charStar5Range = r === 1 ? '4%–12%' : r === 2 ? '6%–20%' : '10%–32%';
                            const wpnStar5Range = r === 1 ? '6%–20%' : r === 2 ? '12%–32%' : '20%–48%';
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
                                  👤 ชุด: +{charPctRange} (ที่ ★5: +{charStar5Range})
                                </div>
                                <div className="gachaBonusStatText">
                                  🗡️ อาวุธ 3D: +{wpnPctRange} (ที่ ★5: +{wpnStar5Range})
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
        const starUpCount = recentPull.filter((x) => x.isStarUp).length;
        const totalPullShards = recentPull.reduce((s, x) => s + (x.grantedShards || 0), 0);
        const dupCoins = recentPull.reduce((s, x) => s + (x.refundCoins || 0), 0);
        const dupTickets = recentPull.reduce((s, x) => s + (x.refundTickets || 0), 0);
        const dropLuckTokens = recentPull.reduce((s, x) => s + (x.bonusLuckTokens || 0), 0);
        const focusedStar = focusedItem.newStar ?? getSkinStar(skins, focusedItem.id);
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
                        <span>💎 {shards.toLocaleString('en')}</span>
                        <span aria-hidden="true">·</span>
                        <span>🪙 {gems.toLocaleString('en')}</span>
                        <span aria-hidden="true">·</span>
                        <span>🧿 {luckTokens.toLocaleString('en')}</span>
                      </div>
                    </div>
                    <div className="gachaRevealSummary">
                      <span style={{ color: '#9ff2af' }}>
                        <b>✨ ใหม่ {newCount} ชิ้น</b>
                      </span>
                      {starUpCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span style={{ color: '#ffe372' }}>
                            <b>★ อัปดาว {starUpCount} ชิ้น</b>
                          </span>
                        </>
                      )}
                      {totalPullShards > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span style={{ color: '#8eeeff' }}>
                            <b>💎 เศษสกิน +{totalPullShards}</b>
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
                          <span style={{ color: '#9edbff' }}>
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

                {(newCount > 0 || starUpCount > 0 || totalResultPages > 1) && (
                  <div className="gachaRevealHeadActs">
                    {(newCount > 0 || starUpCount > 0) && (
                      <button
                        type="button"
                        className="btn sm"
                        onClick={equipAllNewFromPull}
                      >
                        ✨ สวมใส่ใหม่/อัปดาวทั้งหมด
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
                    const cardStar = it.newStar ?? getSkinStar(skins, it.id);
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
                              {it.kind === 'char' ? 'ชุด' : 'อาวุธ 3D'} ·{' '}
                              {formatSkinBonusSummary(it.kind, it.rarity, it.id, cardStar)}
                            </div>
                          </div>

                          <div className="gachaDivFoot">
                            <span className="gachaDivStatus">
                              {it.isNew ? '✨ ใหม่' : it.isStarUp ? '★ อัปดาว' : '🌕 เต็ม★'}
                              {(it.grantedShards || 0) > 0 ? ` +${it.grantedShards}💎` : ''}
                            </span>
                            <span
                              className={`gachaDivBadge${
                                it.isNew ? ' isNew' : it.isStarUp ? ' isStarUp' : ' isMax'
                              }`}
                            >
                              {it.isNew
                                ? 'NEW'
                                : it.isStarUp
                                ? `↑ ★${cardStar}`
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
                        <b style={{ color: focusedRc }}>
                          {focusedItem.name}{' '}
                          {focusedStar > 0 ? `★${focusedStar}` : ''}
                        </b>
                        <span style={{ color: focusedRc }}>
                          {SKIN_RARITY_NAME[focusedItem.rarity]} ·{' '}
                          {focusedItem.isNew
                            ? '✨ ปลดล็อคใหม่'
                            : focusedItem.isStarUp
                            ? `★ อัปดาวเป็น ★${focusedStar} (+${focusedItem.refundCoins}🪙)`
                            : `🌕 ดาวเต็ม ♻️ +${focusedItem.refundCoins}🪙${
                                (focusedItem.refundTickets || 0) > 0
                                  ? ` +${focusedItem.refundTickets}🎫`
                                  : ''
                              }`}
                        </span>
                      </div>
                      <div className="gachaSpotlightMeta">
                        {focusedItem.kind === 'char'
                          ? '👤 สกินชุด · ใช้ได้ทุกสาย'
                          : `🗡️ อาวุธ 3D · ${focusedLn ? `${focusedLn.i} ${focusedLn.n}` : ''}`}
                        {' · '}
                        {focusedRoleMeta.icon} {focusedRoleMeta.label}
                        {(focusedItem.grantedShards || 0) > 0
                          ? ` · 💎 +${focusedItem.grantedShards}`
                          : ''}
                        {(focusedItem.bonusLuckTokens || 0) > 0
                          ? ` · 🧿 +${focusedItem.bonusLuckTokens}`
                          : ''}
                      </div>
                      <div className="gachaSpotlightStats">
                        {formatSkinBonusSummary(
                          focusedItem.kind,
                          focusedItem.rarity,
                          focusedItem.id,
                          focusedStar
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
