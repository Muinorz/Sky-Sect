import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { LN } from '../game/constants';
import { FORGE_ELEMENTS, FORGE_ELEMENT_MAP } from '../game/gear';
import type { SkySectEngine } from '../game/engine';
import {
  CHAR_SKIN_CATALOG,
  SKIN_GACHA_COSTS,
  SKIN_PITY_MAX,
  SKIN_RARITY_COLOR,
  SKIN_RARITY_NAME,
  SKIN_RARITY_RATES,
  WEAPON_SKIN_CATALOG,
  formatSkinBonusSummary,
  getCharSkinDef,
  getSkinCollectionStats,
  getWeaponSkinDef,
} from '../game/skins';
import type { ForgeElement, SkinPullResultItem } from '../types/game';
import { SkinArtwork } from './SectArtwork';

interface GearModalProps {
  engine: SkySectEngine;
  initialFocusLn?: number | null;
  initialTab?: 'gacha' | 'codex';
  onOpenWardrobe: (ln?: number) => void;
  onClose: () => void;
  onRefresh: () => void;
}

type ModalTab = 'gacha' | 'codex';
type SkinPullMode = 'coin1' | 'coin10' | 'ess1' | 'ess10';

const LINEAGE_FORGE_ELEMENT: ForgeElement[] = ['metal', 'earth', 'fire', 'wind', 'water', 'earth'];

function SkinCauldronSvg({
  element,
  forgePhase,
  forgeMode,
  pityReady,
}: {
  element: ForgeElement;
  forgePhase: 'idle' | 'channel' | 'burst';
  forgeMode: SkinPullMode | null;
  pityReady: boolean;
}) {
  const el = FORGE_ELEMENT_MAP[element] ?? FORGE_ELEMENTS[0];
  const isEss = forgeMode === 'ess1' || forgeMode === 'ess10';
  const flamePrimary = pityReady ? '#ffe27a' : isEss ? '#d682ff' : el.primary;
  const flameCore = pityReady ? '#fffbe0' : isEss ? '#f8dcff' : el.core;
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
      }${pityReady ? ' isPityReady' : ''}${isEss ? ' isEss' : ''}`}
      style={
        {
          '--el-primary': flamePrimary,
          '--el-core': flameCore,
          '--el-glow': pityReady
            ? 'rgba(255, 222, 108, 0.62)'
            : isEss
            ? 'rgba(214, 130, 255, 0.54)'
            : el.glow,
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

export function GearModal({
  engine,
  initialFocusLn = null,
  initialTab = 'gacha',
  onOpenWardrobe,
  onClose,
  onRefresh,
}: GearModalProps) {
  const [tab, setTab] = useState<ModalTab>(initialTab);
  const [focusLn, setFocusLn] = useState<number | null>(
    initialFocusLn != null && initialFocusLn >= 0 && initialFocusLn <= 5 ? initialFocusLn : null,
  );
  const [codexKind, setCodexKind] = useState<'all' | 'char' | 'weapon'>('all');
  const [codexLn, setCodexLn] = useState<number | null>(null);
  const [previewGender, setPreviewGender] = useState<0 | 1>(0);
  const [showRates, setShowRates] = useState(false);

  const [recentPull, setRecentPull] = useState<SkinPullResultItem[]>([]);
  const [showResultModal, setShowResultModal] = useState(false);
  const [focusedResultIdx, setFocusedResultIdx] = useState<number>(0);
  const [forgePhase, setForgePhase] = useState<'idle' | 'channel' | 'burst'>('idle');
  const [forgeMode, setForgeMode] = useState<SkinPullMode | null>(null);
  const [revealSeq, setRevealSeq] = useState(0);

  const forgeTimerRef = useRef<number | null>(null);
  const forgeBurstTimerRef = useRef<number | null>(null);
  const activeModeRef = useRef<SkinPullMode | null>(null);
  const isPulling = forgePhase !== 'idle';

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (initialFocusLn != null && initialFocusLn >= 0 && initialFocusLn <= 5) {
      setFocusLn(initialFocusLn);
    }
  }, [initialFocusLn]);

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

  const st = engine.sect.st;
  const skins = engine.getSkinState();
  const colStats = getSkinCollectionStats(skins);
  const unlockedCharSet = new Set(skins.unlockedCharSkins);
  const unlockedWpnSet = new Set(skins.unlockedWeaponSkins);

  const gems = Math.floor(engine.gems);
  const ess = Math.floor(st.es);
  const pityLeft = Math.max(1, SKIN_PITY_MAX - skins.pity);
  const pityReady = pityLeft <= 1;
  const pityPct = Math.min(100, Math.round((skins.pity / SKIN_PITY_MAX) * 100));
  const displayEl: ForgeElement =
    focusLn != null && LINEAGE_FORGE_ELEMENT[focusLn] ? LINEAGE_FORGE_ELEMENT[focusLn] : 'metal';
  const activeEl = FORGE_ELEMENT_MAP[displayEl] ?? FORGE_ELEMENTS[0];

  const finalizePull = (mode: SkinPullMode) => {
    clearTimers();
    activeModeRef.current = null;
    const res = engine.pullSkinGacha(mode, focusLn);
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
      setShowResultModal(true);
      setRevealSeq((s) => s + 1);
      onRefresh();
    }
  };

  const handlePull = (mode: SkinPullMode) => {
    if (isPulling) return;
    if (
      (mode === 'coin1' && engine.gems < SKIN_GACHA_COSTS.coin1) ||
      (mode === 'coin10' && engine.gems < SKIN_GACHA_COSTS.coin10) ||
      (mode === 'ess1' && st.es < SKIN_GACHA_COSTS.ess1) ||
      (mode === 'ess10' && st.es < SKIN_GACHA_COSTS.ess10)
    ) {
      engine.pullSkinGacha(mode, focusLn);
      return;
    }

    setShowResultModal(false);
    clearTimers();
    activeModeRef.current = mode;
    setForgeMode(mode);
    setForgePhase('channel');
    forgeBurstTimerRef.current = window.setTimeout(() => {
      setForgePhase('burst');
    }, 360);
    forgeTimerRef.current = window.setTimeout(() => {
      finalizePull(mode);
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

  const isSkinEquipped = (kind: 'char' | 'weapon', ln: number, id: string) =>
    kind === 'char'
      ? skins.equippedCharSkinByLineage[ln] === id
      : skins.equippedWeaponSkinByLineage[ln] === id;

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

  const allCodexEntries = [
    ...(codexKind !== 'weapon'
      ? CHAR_SKIN_CATALOG.map((c) => ({
          kind: 'char' as const,
          id: c.id,
          ln: c.ln,
          name: c.name,
          rarity: c.rarity,
          icon: c.icon,
          desc: c.desc,
          unlocked: unlockedCharSet.has(c.id),
          equipped: isSkinEquipped('char', c.ln, c.id),
        }))
      : []),
    ...(codexKind !== 'char'
      ? WEAPON_SKIN_CATALOG.map((w) => ({
          kind: 'weapon' as const,
          id: w.id,
          ln: w.ln,
          name: w.name,
          rarity: w.rarity,
          icon: w.icon,
          desc: w.desc,
          unlocked: unlockedWpnSet.has(w.id),
          equipped: isSkinEquipped('weapon', w.ln, w.id),
        }))
      : []),
  ]
    .filter((entry) => codexLn == null || entry.ln === codexLn)
    .sort((a, b) => a.ln - b.ln || b.rarity - a.rarity || (a.kind === b.kind ? 0 : a.kind === 'char' ? -1 : 1));

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady cardForge" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead forgeHead">
          <div className="forgeHeaderTop">
            <h2>🎲 หออัญเชิญสกิน</h2>
            <div className="forgeResBar">
              <span>
                🪙 <b>{gems.toLocaleString('en')}</b>
              </span>
              <span className="forgeDot">·</span>
              <span>
                🔮 <b>{ess.toLocaleString('en')}</b>
              </span>
              <span className="forgeDot">·</span>
              <span>
                🎨 สะสม <b>{colStats.unlockedTotal}/{colStats.totalAll}</b>
              </span>
            </div>
          </div>

          <div className="forgeNavTabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'gacha'}
              className={tab === 'gacha' ? 'on' : ''}
              onClick={() => {
                setTab('gacha');
                setShowRates(false);
              }}
            >
              🎲 สุ่มสกิน
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'codex'}
              className={tab === 'codex' ? 'on' : ''}
              onClick={() => {
                setTab('codex');
                setShowRates(false);
              }}
            >
              📖 คลังสกิน ({colStats.unlockedTotal}/{colStats.totalAll})
            </button>
          </div>
        </div>

        <div className={`cardBody forgeBody${tab === 'codex' ? ' isCodex' : ''}`}>
          {tab === 'gacha' && !showRates ? (
            <div className="forgeSimpleWrap">
              <div
                className={`forgeBanner${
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
                  element={displayEl}
                  forgePhase={forgePhase}
                  forgeMode={forgeMode}
                  pityReady={pityReady}
                />

                <div className="forgeBannerInfo">
                  <div className="forgeBannerTitle">
                    {forgePhase === 'channel'
                      ? '✨ รวบรวมนิมิตสกินทั้ง 6 สาย...'
                      : forgePhase === 'burst'
                      ? '🌟 เผยโฉมรูปลักษณ์ศักดิ์สิทธิ์!'
                      : 'สุ่มสกินตัวละคร & สกินอาวุธ (6 สายพลัง)'}
                  </div>
                  <div className="forgeBannerDesc">
                    {isPulling
                      ? 'แตะที่เตาอัญเชิญเพื่อเปิดผลสุ่มทันที'
                      : 'อุปกรณ์หลักดรอปและสวมใส่อัตโนมัติเมื่อต่อสู้ · สกินเพิ่มพลังตามระดับเมื่อตั้งค่าใช้ที่สำนัก (ซ้ำคืน 🪙/🔮)'}
                  </div>

                  <div className="forgePityRow">
                    <span className="forgeLabel">
                      {pityReady
                        ? '✨ ครั้งถัดไปการันตีระดับ [เซียน] 100%!'
                        : `การันตีระดับเซียน (${skins.pity}/${SKIN_PITY_MAX})`}
                    </span>
                    <span className="forgePitySub">
                      {pityReady ? 'พร้อมปลดปล่อย' : `อีก ${pityLeft} ครั้ง`}
                    </span>
                  </div>
                  <div className="forgePityBar" aria-hidden="true">
                    <span
                      className="forgePityFill"
                      style={{
                        width: `${pityPct}%`,
                        backgroundColor: pityReady ? '#ffe27a' : activeEl.primary,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Focus Lineage Selector (65% rate-up for selected lineage) */}
              <div className="skinFocusRow">
                <div className="skinFocusHead">
                  <span>🎯 โฟกัสสายพลังที่ต้องการ (เพิ่มโอกาสสายที่เลือก 65%)</span>
                  <span className="skinFocusSub">
                    👤 ชุด ({colStats.unlockedChar}/{colStats.totalChar}) · 🗡️ อาวุธ ({colStats.unlockedWeapon}/{colStats.totalWeapon})
                  </span>
                </div>
                <div className="forgeLnGrid isSeven" role="tablist" aria-label="โฟกัสสายพลัง">
                  <button
                    type="button"
                    className={focusLn == null ? 'on' : ''}
                    onClick={() => setFocusLn(null)}
                  >
                    ✨ ทุกสาย
                  </button>
                  {LN.map((ln, idx) => (
                    <button
                      key={ln.n}
                      type="button"
                      className={focusLn === idx ? 'on' : ''}
                      onClick={() => setFocusLn(focusLn === idx ? null : idx)}
                    >
                      {ln.i} {ln.n.replace('สาย', '')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="forgeNoteLine">
                <span>
                  เรตสุ่มเหรียญ:{' '}
                  {([1, 2, 3] as const)
                    .map((r) => `${SKIN_RARITY_NAME[r]} ${Math.round(SKIN_RARITY_RATES.coin[r] * 100)}%`)
                    .join(' · ')}{' '}
                  (ครบ {SKIN_PITY_MAX} การันตีเซียน)
                </span>
              </div>
            </div>
          ) : tab === 'gacha' && showRates ? (
            <div className="forgeCatalogWrap">
              <div className="forgeCatalogTopBar">
                <b>อัตราการออกสกิน &amp; กติกาการคืนทรัพยากรเมื่อซ้ำ</b>
              </div>

              <div className="forgeRateBoard">
                <div className="forgeRateCol">
                  <div className="forgeRateHead">🪙 สุ่มด้วยเหรียญ ({SKIN_GACHA_COSTS.coin1} / {SKIN_GACHA_COSTS.coin10})</div>
                  {([1, 2, 3] as const).map((r) => (
                    <div key={r} className="forgeRateLine">
                      <span style={{ color: SKIN_RARITY_COLOR[r], fontWeight: 700 }}>
                        {SKIN_RARITY_NAME[r]}
                      </span>
                      <b>{Math.round(SKIN_RARITY_RATES.coin[r] * 100)}%</b>
                    </div>
                  ))}
                </div>
                <div className="forgeRateCol">
                  <div className="forgeRateHead">🔮 สุ่มด้วยแก่นอสูร ({SKIN_GACHA_COSTS.ess1} / {SKIN_GACHA_COSTS.ess10})</div>
                  {([1, 2, 3] as const).map((r) => (
                    <div key={r} className="forgeRateLine">
                      <span style={{ color: SKIN_RARITY_COLOR[r], fontWeight: 700 }}>
                        {SKIN_RARITY_NAME[r]}
                      </span>
                      <b>{Math.round(SKIN_RARITY_RATES.ess[r] * 100)}%</b>
                    </div>
                  ))}
                </div>
              </div>

              <div className="cardSection">
                <div className="cardSecHead">
                  <span>⚡ โบนัสเพิ่มพลังของสกินตามระดับ</span>
                </div>
                <div className="skinRateTierBox">
                  {([1, 2, 3] as const).map((r) => (
                    <div key={r} className="skinRateTierRow">
                      <b style={{ color: SKIN_RARITY_COLOR[r] }}>[{SKIN_RARITY_NAME[r]}]</b>
                      <span>
                        👤 ตัวละคร: {formatSkinBonusSummary('char', r)} · 🗡️ อาวุธ:{' '}
                        {formatSkinBonusSummary('weapon', r)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="cardSection">
                <div className="cardSecHead">
                  <span>✨ วิธีทำงานของสกิน &amp; อุปกรณ์</span>
                </div>
                <div className="ddesc" style={{ margin: 0, gap: 5 }}>
                  <div>
                    <b>• อุปกรณ์ต่อสู้ (อาวุธ &amp; เกราะ 4 ช่อง):</b> ดรอปจากมอนสเตอร์ บอส และเกาะนิรันดร์ จะปลุกผนึกและสวมให้ศิษย์ที่แกร่งขึ้นอัตโนมัติ (ชิ้นส่วนที่อ่อนกว่าถูกขายเป็น 🪙 ทันที)
                  </div>
                  <div>
                    <b>• สกินตัวละคร (24 แบบ) &amp; สกินอาวุธ (34 แบบ):</b> ปลดล็อคถาวรทั้งสำนัก ตั้งค่าแยกได้ทุกสายที่แท็บ <b>🎨 สกิน</b> ในหน้า <b>จัดการสำนัก</b> และเพิ่มค่าพลังตามระดับสกินที่เลือกใช้
                  </div>
                  <div>
                    <b>• สกินซ้ำ:</b> เปลี่ยนเป็น 🪙 เหรียญ และ 🔮 แก่นอสูรคืนให้ทันที (ระดับเซียนคืนสูงสุด +480🪙 +2🔮)
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="forgeVault isCodexPane">
              <div className="skinCodexToolbar">
                <div className="skinCodexBar">
                  <div className="forgeLnGrid isThree" role="tablist" aria-label="หมวดสกิน">
                    <button
                      type="button"
                      className={codexKind === 'all' ? 'on' : ''}
                      onClick={() => setCodexKind('all')}
                    >
                      ทั้งหมด ({colStats.unlockedTotal}/{colStats.totalAll})
                    </button>
                    <button
                      type="button"
                      className={codexKind === 'char' ? 'on' : ''}
                      onClick={() => setCodexKind('char')}
                    >
                      👤 ตัวละคร ({colStats.unlockedChar}/{colStats.totalChar})
                    </button>
                    <button
                      type="button"
                      className={codexKind === 'weapon' ? 'on' : ''}
                      onClick={() => setCodexKind('weapon')}
                    >
                      🗡️ อาวุธ ({colStats.unlockedWeapon}/{colStats.totalWeapon})
                    </button>
                  </div>

                  <div className="skinGenderToggle">
                    <button
                      type="button"
                      className={`skinGenderBtn${previewGender === 0 ? ' on' : ''}`}
                      onClick={() => setPreviewGender(0)}
                    >
                      👨 ชาย
                    </button>
                    <button
                      type="button"
                      className={`skinGenderBtn${previewGender === 1 ? ' on' : ''}`}
                      onClick={() => setPreviewGender(1)}
                    >
                      👩 หญิง
                    </button>
                  </div>
                </div>

                <div className="forgeLnGrid isSeven" role="tablist" aria-label="กรองตามสายพลัง">
                  <button
                    type="button"
                    className={codexLn == null ? 'on' : ''}
                    onClick={() => setCodexLn(null)}
                  >
                    ทุกสาย
                  </button>
                  {LN.map((ln, idx) => (
                    <button
                      key={ln.n}
                      type="button"
                      className={codexLn === idx ? 'on' : ''}
                      onClick={() => setCodexLn(codexLn === idx ? null : idx)}
                    >
                      {ln.i} {ln.n.replace('สาย', '')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="skinCodexScroll">
                <div className="skinCodexGrid">
                  {allCodexEntries.map((entry) => {
                    const rc = SKIN_RARITY_COLOR[entry.rarity];
                    const lnInfo = LN[entry.ln];
                    return (
                      <div
                        key={`${entry.kind}_${entry.id}`}
                        className={`skinCard${entry.unlocked ? ' isUnlocked' : ' isLocked'}${
                          entry.equipped ? ' isEquipped' : ''
                        }`}
                        style={{ '--rar-color': rc } as CSSProperties}
                      >
                        <div className="skinCardTop">
                          <SkinArtwork
                            kind={entry.kind}
                            skinId={entry.id}
                            gender={previewGender}
                            className="isSkinThumb"
                          />
                          <div className="skinCardInfo">
                            <div className="skinCardTitle" style={{ color: rc }}>
                              {entry.name}
                            </div>
                            <div className="skinCardMeta">
                              <span>
                                {entry.kind === 'char' ? '👤 ชุด' : '🗡️ อาวุธ'} · {lnInfo?.i} {lnInfo?.n.replace('สาย', '')}
                              </span>
                              <span className="skinCardRar" style={{ color: rc }}>
                                [{SKIN_RARITY_NAME[entry.rarity]}]
                              </span>
                            </div>
                            <div className="skinCardDesc">{entry.desc}</div>
                            <div className={`skinBonusLine${entry.rarity > 0 ? ' hasBonus' : ''}`}>
                              ⚡ {formatSkinBonusSummary(entry.kind, entry.rarity)}
                            </div>
                          </div>
                        </div>

                        <div className="skinCardFoot">
                          {!entry.unlocked ? (
                            <span className="skinLockTag">🔒 ปลดล็อคจากการสุ่มสกิน</span>
                          ) : entry.equipped ? (
                            <span className="skinEquippedTag">✅ ใช้งานอยู่กับ{lnInfo?.n}</span>
                          ) : (
                            <button
                              type="button"
                              className="btn sm skinEquipBtn"
                              onClick={() => {
                                const ok =
                                  entry.kind === 'char'
                                    ? engine.setEquippedCharSkin(entry.ln, entry.id)
                                    : engine.setEquippedWeaponSkin(entry.ln, entry.id);
                                if (ok) {
                                  onRefresh();
                                }
                              }}
                            >
                              ✨ ใช้งานสกินนี้
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Pinned Non-Scrolling Summon Action Dock */}
        {tab === 'gacha' && !showRates && (
          <div className="forgePinnedSummonDock">
            <div className="forgeRitualRow isFour">
              <button
                type="button"
                className={`forgeRitualBtn${gems < SKIN_GACHA_COSTS.coin1 ? ' isLow' : ''}`}
                disabled={isPulling}
                onClick={() => handlePull('coin1')}
              >
                <span className="forgeRitualTitle">สุ่มสกิน ×1</span>
                <span className="forgeRitualCost">{SKIN_GACHA_COSTS.coin1.toLocaleString('en')} 🪙</span>
              </button>

              <button
                type="button"
                className={`forgeRitualBtn isFeatured${gems < SKIN_GACHA_COSTS.coin10 ? ' isLow' : ''}`}
                disabled={isPulling}
                onClick={() => handlePull('coin10')}
              >
                <span className="forgeRitualTitle">สุ่มสกิน ×10</span>
                <span className="forgeRitualCost">
                  {SKIN_GACHA_COSTS.coin10.toLocaleString('en')} 🪙 · ประหยัด{' '}
                  {(SKIN_GACHA_COSTS.coin1 * 10 - SKIN_GACHA_COSTS.coin10).toLocaleString('en')}
                </span>
              </button>

              <button
                type="button"
                className={`forgeRitualBtn isImperial${ess < SKIN_GACHA_COSTS.ess1 ? ' isLow' : ''}`}
                disabled={isPulling}
                onClick={() => handlePull('ess1')}
              >
                <span className="forgeRitualTitle">แก่นอัญเชิญ ×1</span>
                <span className="forgeRitualCost">{SKIN_GACHA_COSTS.ess1} 🔮 · เรตสูง</span>
              </button>

              <button
                type="button"
                className={`forgeRitualBtn isImperial isFeatured${ess < SKIN_GACHA_COSTS.ess10 ? ' isLow' : ''}`}
                disabled={isPulling}
                onClick={() => handlePull('ess10')}
              >
                <span className="forgeRitualTitle">แก่นอัญเชิญ ×10</span>
                <span className="forgeRitualCost">{SKIN_GACHA_COSTS.ess10} 🔮 · ลุ้นเซียน</span>
              </button>
            </div>
          </div>
        )}

        <div className="cardFoot">
          {tab === 'gacha' && (
            <button
              type="button"
              className="btn sec sm"
              onClick={() => setShowRates((v) => !v)}
            >
              {showRates ? '← กลับหน้าสุ่ม' : '📊 เรต & กติกา'}
            </button>
          )}
          {tab === 'gacha' && !showRates && recentPull.length > 0 && !showResultModal && (
            <button
              type="button"
              className="btn sec sm"
              onClick={() => setShowResultModal(true)}
            >
              🃏 ผลล่าสุด ({recentPull.length})
            </button>
          )}
          <button
            type="button"
            className="btn sm"
            onClick={() => onOpenWardrobe(focusLn ?? codexLn ?? undefined)}
          >
            🎨 ตั้งค่าสกินที่สำนัก
          </button>
          <button type="button" className="btn sec sm" onClick={onClose}>
            ปิด
          </button>
        </div>
      </div>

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
        const dupEs = recentPull.reduce((s, x) => s + (x.refundEs || 0), 0);
        const alreadyEq = isSkinEquipped(focusedItem.kind, focusedItem.ln, focusedItem.id);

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
                        <span>🪙 {gems.toLocaleString('en')}</span>
                        <span aria-hidden="true">·</span>
                        <span>🔮 {ess.toLocaleString('en')}</span>
                      </div>
                    </div>
                    <div className="forgeResultSummary">
                      <span style={{ color: '#9ff2af' }}>
                        <b>✨ ปลดล็อคใหม่ {newCount} ชิ้น</b>
                      </span>
                      {dupCoins > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            ♻️ คืนซ้ำ +{dupCoins.toLocaleString('en')}🪙
                            {dupEs > 0 ? ` +${dupEs}🔮` : ''}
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

                {newCount > 0 && (
                  <div className="forgeResultHeadActs">
                    <button
                      type="button"
                      className="forgeClearBtn isAccent"
                      onClick={equipAllNewFromPull}
                    >
                      ✨ สวมใส่สกินใหม่ทันที
                    </button>
                    <button
                      type="button"
                      className="forgeClearBtn"
                      onClick={() => {
                        setShowResultModal(false);
                        onOpenWardrobe(focusedItem.ln);
                      }}
                    >
                      🎨 ไปตั้งค่าสกินที่สำนัก
                    </button>
                  </div>
                )}
              </div>

              <div className="forgeResultBody">
                <div
                  className={`relicCardSpread${recentPull.length === 1 ? ' isSingle' : ''}`}
                >
                  {recentPull.map((it, idx) => {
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
                            animationDelay: `${idx * 48}ms`,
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
                              {it.kind === 'char' ? '👤 สกินตัวละคร' : '🗡️ สกินอาวุธ'}
                            </div>
                            <div className="skinCardTarotBonus">
                              {formatSkinBonusSummary(it.kind, it.rarity)}
                            </div>
                          </div>

                          <div className="relicCardFoot">
                            <span className="relicCardPow">
                              {it.isNew ? '✨ ปลดล็อคใหม่' : '♻️ ซ้ำ'}
                            </span>
                            <span className={`relicCardState${it.isNew ? ' isUp' : ''}`}>
                              {it.isNew
                                ? 'NEW!'
                                : `+${it.refundCoins}🪙${it.refundEs > 0 ? `+${it.refundEs}🔮` : ''}`}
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
                                focusedItem.refundEs > 0 ? ` +${focusedItem.refundEs}🔮` : ''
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
                        ? `✅ กำลังใช้งานกับ${focusedLn?.n ?? 'สายนี้'}อยู่`
                        : `พร้อมใช้งานให้ศิษย์${focusedLn?.n ?? 'สายนี้'}ทุกคน`}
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
                        onClick={() => {
                          setShowResultModal(false);
                          onOpenWardrobe(focusedItem.ln);
                        }}
                      >
                        🎨 ตั้งค่าในสำนัก
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="forgeResultFoot">
                <button
                  type="button"
                  className={`btn sm forgeFootBtn${gems < SKIN_GACHA_COSTS.coin1 ? ' isLow' : ''}`}
                  disabled={isPulling}
                  onClick={() => handlePull('coin1')}
                >
                  🎲 สุ่ม ×1 · {SKIN_GACHA_COSTS.coin1.toLocaleString('en')}🪙
                </button>
                <button
                  type="button"
                  className={`btn sm forgeFootBtn isFeatured${gems < SKIN_GACHA_COSTS.coin10 ? ' isLow' : ''}`}
                  disabled={isPulling}
                  onClick={() => handlePull('coin10')}
                >
                  🎲 สุ่ม ×10 · {SKIN_GACHA_COSTS.coin10.toLocaleString('en')}🪙
                </button>
                <button
                  type="button"
                  className={`btn sm forgeFootBtn isImperial${ess < SKIN_GACHA_COSTS.ess10 ? ' isLow' : ''}`}
                  disabled={isPulling}
                  onClick={() => handlePull('ess10')}
                >
                  🔮 แก่น ×10 · {SKIN_GACHA_COSTS.ess10}🔮
                </button>
                <button
                  type="button"
                  className="btn sec sm forgeFootBtn isClose"
                  onClick={() => setShowResultModal(false)}
                >
                  ปิดหน้าต่าง
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
