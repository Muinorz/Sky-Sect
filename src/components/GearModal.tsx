import { useEffect, useRef, useState } from 'react';
import { LN } from '../game/constants';
import {
  FORGE_ELEMENTS,
  FORGE_ELEMENT_MAP,
  FORGE_PITY_MAX,
  FORGE_RARITY_RATES,
  GEAR_RARITY_COLOR,
  GEAR_RARITY_NAME,
  GEAR_SLOTS,
  GEAR_SLOT_ICON,
  GEAR_SLOT_LABEL,
  GEAR_SLOT_SHORT,
  UNIVERSAL_TEMPLATES,
  WEAPON_CATALOG,
  canEquipGear,
  formatGearStats,
  gearSalvageValue,
  gearScore,
} from '../game/gear';
import type { SkySectEngine } from '../game/engine';
import type { ForgeElement, GearItem, GearSlot } from '../types/game';
import { GearArtwork } from './SectArtwork';

interface GearModalProps {
  engine: SkySectEngine;
  targetVsIdx: number | null;
  initialFilter: GearSlot | 'all';
  onClose: () => void;
  onRefresh: () => void;
}

type ModalTab = 'forge' | 'vault' | 'rates';

const VAULT_PAGE_SIZE = 10;

const STAT_SHORT_LABELS = ['HP', 'ATK', 'DEF', 'SPD', 'ปราณ', 'ค่ายกล'] as const;

function summarizeWeights(weights: number[]): string {
  return weights
    .map((w, idx) => ({ w, label: STAT_SHORT_LABELS[idx] }))
    .filter((x) => x.w > 0)
    .sort((a, b) => b.w - a.w)
    .slice(0, 3)
    .map((x) => x.label)
    .join(' · ');
}

function fmtRatePct(pct: number): string {
  if (pct <= 0) return '0%';
  if (pct < 0.1) return `${pct.toFixed(2)}%`;
  if (pct < 1) return `${pct.toFixed(2).replace(/0$/, '')}%`;
  return `${pct.toFixed(1).replace(/\.0$/, '')}%`;
}

function ForgeCauldronSvg({
  element,
  forgePhase,
  forgeMode,
  pityReady,
}: {
  element: ForgeElement;
  forgePhase: 'idle' | 'channel' | 'burst';
  forgeMode: 'coin1' | 'coin5' | 'ess1' | null;
  pityReady: boolean;
}) {
  const el = FORGE_ELEMENT_MAP[element];
  const isEss = forgeMode === 'ess1';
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
        } as React.CSSProperties
      }
      aria-hidden="true"
    >
      <svg viewBox="0 0 180 180" className="forgeCauldronSvg">
        <defs>
          <radialGradient id="forgeAuraGrad" cx="50%" cy="48%" r="50%">
            <stop offset="0%" stopColor={flameCore} stopOpacity="0.65" />
            <stop offset="44%" stopColor={flamePrimary} stopOpacity="0.3" />
            <stop offset="100%" stopColor={flamePrimary} stopOpacity="0" />
          </radialGradient>
          <linearGradient id="forgeBeamGrad" x1="50%" y1="100%" x2="50%" y2="0%">
            <stop offset="0%" stopColor={flameCore} stopOpacity="0.96" />
            <stop offset="55%" stopColor={flamePrimary} stopOpacity="0.62" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="bronzeBodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8d6833" />
            <stop offset="35%" stopColor="#583c1b" />
            <stop offset="75%" stopColor="#35210e" />
            <stop offset="100%" stopColor="#6e4d23" />
          </linearGradient>
          <linearGradient id="bronzeRimGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6b4a1f" />
            <stop offset="32%" stopColor="#e2bc6b" />
            <stop offset="55%" stopColor="#b08135" />
            <stop offset="80%" stopColor="#efd086" />
            <stop offset="100%" stopColor="#5f3f19" />
          </linearGradient>
          <linearGradient id="flameOuterGrad" x1="50%" y1="100%" x2="50%" y2="0%">
            <stop offset="0%" stopColor={flamePrimary} stopOpacity="0.96" />
            <stop offset="62%" stopColor={flameCore} stopOpacity="0.88" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.2" />
          </linearGradient>
          <linearGradient id="flameInnerGrad" x1="50%" y1="100%" x2="50%" y2="0%">
            <stop offset="0%" stopColor={flameCore} stopOpacity="0.98" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.88" />
          </linearGradient>
        </defs>

        <circle cx="90" cy="86" r="80" fill="url(#forgeAuraGrad)" className="forgeHalo" />

        {/* Outer Bagua Seal Ring */}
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

        {/* Counter-rotating Inner Star Octagram */}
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

        {/* 5 Elemental Spirit Orbs Orbiting & Converging on Forge */}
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

        {/* Breakthrough Vertical Spirit Beam + Shockwave Ring */}
        <rect x="64" y="-8" width="52" height="104" rx="22" fill="url(#forgeBeamGrad)" className="forgeBeam" />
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
            fill="url(#flameOuterGrad)"
          />
          <path
            d="M75 84 C72 70 81 58 90 44 C99 58 108 70 105 84 C100 90 80 90 75 84 Z"
            fill="url(#flameInnerGrad)"
          />
          <text x="90" y="74" textAnchor="middle" className="forgeFlameGlyph" fill="#2b1404">
            {el.glyph}
          </text>
        </g>

        <g className="forgeBronzeBody">
          <ellipse cx="90" cy="154" rx="52" ry="8" fill="rgba(12, 6, 2, 0.72)" />
          <path
            d="M60 124 L52 149 C51 152 56 154 60 151 L70 128 Z"
            fill="url(#bronzeBodyGrad)"
            stroke="#c99d4a"
            strokeWidth="1.1"
          />
          <path
            d="M120 124 L128 149 C129 152 124 154 120 151 L110 128 Z"
            fill="url(#bronzeBodyGrad)"
            stroke="#c99d4a"
            strokeWidth="1.1"
          />
          <path
            d="M84 128 L86 153 C87 156 93 156 94 153 L96 128 Z"
            fill="url(#bronzeBodyGrad)"
            stroke="#c99d4a"
            strokeWidth="1.1"
          />
          <path
            d="M50 86 C48 118 65 135 90 135 C115 135 132 118 130 86 Z"
            fill="url(#bronzeBodyGrad)"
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
            stroke="url(#bronzeRimGrad)"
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
  targetVsIdx,
  initialFilter,
  onClose,
  onRefresh,
}: GearModalProps) {
  const [tab, setTab] = useState<ModalTab>(
    targetVsIdx != null && initialFilter !== 'all' ? 'vault' : 'forge',
  );
  const [filter, setFilter] = useState<GearSlot | 'all'>(initialFilter);
  const [catalogFilter, setCatalogFilter] = useState<GearSlot | 'all'>('all');
  const [catalogRarity, setCatalogRarity] = useState<0 | 1 | 2 | 3>(3);
  const [lnFilter, setLnFilter] = useState<number | null>(null);
  const [selectedVsIdx, setSelectedVsIdx] = useState<number | null>(targetVsIdx);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [pickByItem, setPickByItem] = useState<Record<string, number>>({});
  const [recentPull, setRecentPull] = useState<GearItem[]>([]);
  const [handledIds, setHandledIds] = useState<Record<string, 'equipped' | 'salvaged'>>({});
  const [forgePhase, setForgePhase] = useState<'idle' | 'channel' | 'burst'>('idle');
  const [forgeMode, setForgeMode] = useState<'coin1' | 'coin5' | 'ess1' | null>(null);
  const [revealSeq, setRevealSeq] = useState(0);
  const [page, setPage] = useState(0);
  const forgeTimerRef = useRef<number | null>(null);
  const forgeBurstTimerRef = useRef<number | null>(null);
  const activeModeRef = useRef<'coin1' | 'coin5' | 'ess1' | null>(null);

  const isForging = forgePhase !== 'idle';

  useEffect(() => {
    setSelectedVsIdx(targetVsIdx);
  }, [targetVsIdx]);

  const clearForgeTimers = () => {
    if (forgeTimerRef.current != null) {
      window.clearTimeout(forgeTimerRef.current);
      forgeTimerRef.current = null;
    }
    if (forgeBurstTimerRef.current != null) {
      window.clearTimeout(forgeBurstTimerRef.current);
      forgeBurstTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearForgeTimers();
    };
  }, []);

  const st = engine.sect.st;
  const forge = engine.getForgeState();
  const displayEl =
    recentPull[0]?.element && FORGE_ELEMENT_MAP[recentPull[0].element]
      ? recentPull[0].element
      : FORGE_ELEMENTS[0].id;
  const activeEl = FORGE_ELEMENT_MAP[displayEl] ?? FORGE_ELEMENTS[0];
  const inv = st.eqInv || [];
  const invIdSet = new Set(inv.map((x) => x.id));

  const eliteList = engine.sect
    .el_()
    .map((v) => ({
      v,
      vsIdx: engine.world.vs.indexOf(v),
      eid: engine.sect.eid(v),
      d: v.sx!,
    }))
    .filter((x) => x.vsIdx >= 0 && !!x.d);

  const targetV = selectedVsIdx != null ? engine.world.vs[selectedVsIdx] : undefined;
  const targetD = targetV?.sx;
  const targetEid = targetV ? engine.sect.eid(targetV) : 0;

  const slotFiltered = filter === 'all' ? inv : inv.filter((it) => it.slot === filter);
  const filtered = (
    filter === 'weapon' && lnFilter != null
      ? slotFiltered.filter((it) => it.ln === lnFilter)
      : slotFiltered.slice()
  ).sort((a, b) => {
    if (targetD) {
      const aOk = canEquipGear(targetD, a).ok ? 1 : 0;
      const bOk = canEquipGear(targetD, b).ok ? 1 : 0;
      if (aOk !== bOk) return bOk - aOk;
    }
    return gearScore(b) - gearScore(a);
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / VAULT_PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pagedItems = filtered.slice(safePage * VAULT_PAGE_SIZE, (safePage + 1) * VAULT_PAGE_SIZE);
  const inspectedItem = pagedItems.find((it) => it.id === selectedItemId) ?? pagedItems[0] ?? null;

  const gems = Math.floor(engine.gems);
  const ess = Math.floor(st.es);
  const pityLeft = Math.max(1, FORGE_PITY_MAX - forge.pity);
  const pityReady = pityLeft <= 1;
  const pityPct = Math.min(100, Math.round((forge.pity / FORGE_PITY_MAX) * 100));
  const commonItems = inv.filter((x) => x.rarity === 0);
  const commonCount = commonItems.length;
  const commonValue = commonItems.reduce((sum, x) => sum + gearSalvageValue(x), 0);

  const finalizeForge = (mode: 'coin1' | 'coin5' | 'ess1') => {
    clearForgeTimers();
    activeModeRef.current = null;
    const res = engine.gachaPull(mode);
    setForgePhase('idle');
    setForgeMode(null);
    if (res && res.length) {
      setRecentPull(res);
      setHandledIds({});
      setRevealSeq((s) => s + 1);
      setPage(0);
      onRefresh();
    }
  };

  const handleForge = (mode: 'coin1' | 'coin5' | 'ess1') => {
    if (isForging) return;
    if (mode === 'coin1' && engine.gems < 80) {
      engine.gachaPull(mode);
      return;
    }
    if (mode === 'coin5' && engine.gems < 360) {
      engine.gachaPull(mode);
      return;
    }
    if (mode === 'ess1' && st.es < 5) {
      engine.gachaPull(mode);
      return;
    }

    clearForgeTimers();
    activeModeRef.current = mode;
    setForgeMode(mode);
    setForgePhase('channel');
    forgeBurstTimerRef.current = window.setTimeout(() => {
      setForgePhase('burst');
    }, 390);
    forgeTimerRef.current = window.setTimeout(() => {
      finalizeForge(mode);
    }, 670);
  };

  const skipForgeAnimation = () => {
    if (!isForging || !activeModeRef.current) return;
    finalizeForge(activeModeRef.current);
  };

  const handleEquip = (itemId: string, overrideVsIdx?: number) => {
    const destVsIdx = overrideVsIdx ?? selectedVsIdx;
    if (destVsIdx == null) return;
    if (engine.equipGear(destVsIdx, itemId)) {
      setHandledIds((prev) => ({ ...prev, [itemId]: 'equipped' }));
      onRefresh();
    }
  };

  const handleSalvage = (itemId: string) => {
    const got = engine.salvageGear(itemId);
    if (got > 0) {
      setHandledIds((prev) => ({ ...prev, [itemId]: 'salvaged' }));
      engine.toast(`🔥 ขายคืนได้ +${got} 🪙`);
      onRefresh();
    }
  };

  const getEligibleForCard = (it: GearItem) => {
    const score = gearScore(it);
    return eliteList
      .filter((x) => canEquipGear(x.d, it).ok)
      .sort((a, b) => {
        const aCur = a.d.eq?.[it.slot];
        const bCur = b.d.eq?.[it.slot];
        if (!aCur && bCur) return -1;
        if (aCur && !bCur) return 1;
        return (aCur ? gearScore(aCur) : 0) - (bCur ? gearScore(bCur) : 0);
      })
      .map((x) => {
        const cur = x.d.eq?.[it.slot];
        const diff = score - (cur ? gearScore(cur) : 0);
        return { ...x, cur, diff };
      });
  };

  const renderCardEquipBar = (it: GearItem, showHandledState: boolean) => {
    const inInv = invIdSet.has(it.id);
    const handled = showHandledState ? handledIds[it.id] : undefined;
    const score = gearScore(it);
    const salvageVal = gearSalvageValue(it);
    const reqLn = it.slot === 'weapon' && it.ln != null ? LN[it.ln] : null;

    if (handled === 'equipped') {
      return (
        <div className="cardEquipBar">
          <span className="forgeCmp isUp">✓ สวมใส่ให้ศิษย์แล้ว</span>
        </div>
      );
    }
    if (handled === 'salvaged') {
      return (
        <div className="cardEquipBar">
          <span className="forgeCmp isMuted">ขายคืนเป็นเหรียญแล้ว</span>
        </div>
      );
    }
    if (!inInv) {
      return (
        <div className="cardEquipBar">
          <span className="forgeCmp isMuted">ไม่อยู่ในคลัง</span>
        </div>
      );
    }

    if (targetD) {
      const check = canEquipGear(targetD, it);
      const curEq = targetD.eq?.[it.slot];
      const diff = score - (curEq ? gearScore(curEq) : 0);
      return (
        <div className="cardEquipBar">
          <div className="cardEquipMeta">
            {!check.ok ? (
              <span className="forgeCmp isBlocked">🔒 {check.reason}</span>
            ) : !curEq ? (
              <span className="forgeCmp isUp">✨ ช่องนี้ว่าง (+{score})</span>
            ) : diff > 0 ? (
              <span className="forgeCmp isUp">▲ แกร่งกว่าเดิม +{diff}</span>
            ) : diff < 0 ? (
              <span className="forgeCmp isDown">▼ เบากว่าเดิม {diff}</span>
            ) : (
              <span className="forgeCmp isMuted">═ เท่ากับที่ใส่อยู่</span>
            )}
          </div>
          <div className="forgeGearBtns">
            <button
              type="button"
              className="btn sm forgeMiniBtn"
              disabled={!check.ok}
              title={check.reason}
              onClick={() => handleEquip(it.id)}
            >
              {curEq ? 'สลับใส่' : 'สวมใส่'}
            </button>
            <button
              type="button"
              className="btn sec sm forgeMiniBtn"
              onClick={() => handleSalvage(it.id)}
            >
              ขาย +{salvageVal}🪙
            </button>
          </div>
        </div>
      );
    }

    const eligible = getEligibleForCard(it);
    const chosenVsIdx =
      pickByItem[it.id] != null && eligible.some((x) => x.vsIdx === pickByItem[it.id])
        ? pickByItem[it.id]
        : eligible[0]?.vsIdx;

    return (
      <div className="cardEquipBar">
        <div className="cardEquipMeta">
          {eligible.length === 0 ? (
            <span className="forgeCmp isBlocked">
              {reqLn
                ? `🔒 ยังไม่มีศิษย์${reqLn.n} (ปลุกสาย Lv.10)`
                : 'ยังไม่มีศิษย์เอกในสำนัก'}
            </span>
          ) : (
            <select
              className="cardDiscipleSelect"
              aria-label="เลือกศิษย์ที่จะสวมใส่"
              value={chosenVsIdx ?? ''}
              onChange={(e) => {
                const vIdx = Number(e.target.value);
                setPickByItem((prev) => ({ ...prev, [it.id]: vIdx }));
              }}
            >
              {eligible.map((x) => (
                <option key={x.vsIdx} value={x.vsIdx}>
                  {x.d.ln >= 0 ? LN[x.d.ln].i : '👤'} {x.d.name || `ศิษย์ #${x.eid}`} ·{' '}
                  {x.cur
                    ? `${x.diff >= 0 ? `+${x.diff}` : x.diff} พลัง`
                    : `ช่องว่าง +${score}`}
                </option>
              ))}
            </select>
          )}
        </div>
        <div className="forgeGearBtns">
          {eligible.length > 0 && chosenVsIdx != null && (
            <button
              type="button"
              className="btn sm forgeMiniBtn"
              onClick={() => handleEquip(it.id, chosenVsIdx)}
            >
              สวมใส่
            </button>
          )}
          <button
            type="button"
            className="btn sec sm forgeMiniBtn"
            onClick={() => handleSalvage(it.id)}
          >
            ขาย +{salvageVal}🪙
          </button>
        </div>
      </div>
    );
  };

  const renderRevealCard = (it: GearItem, idx: number) => {
    const rc = GEAR_RARITY_COLOR[it.rarity];
    const check = targetD ? canEquipGear(targetD, it) : { ok: true };
    const reqLn = it.slot === 'weapon' && it.ln != null ? LN[it.ln] : null;
    const itemEl = it.element ? FORGE_ELEMENT_MAP[it.element] : null;
    const inInv = invIdSet.has(it.id);
    const score = gearScore(it);

    const ruleText = reqLn
      ? `อาวุธเฉพาะ${reqLn.n}`
      : `${GEAR_SLOT_SHORT[it.slot]} · ใช้ได้ทุกสาย`;
    const subParts = [ruleText];
    if (itemEl) subParts.push(`ธาตุ${itemEl.name}`);
    subParts.push(`พลัง ${score.toLocaleString('en')}`);

    return (
      <div
        key={`${revealSeq}_${it.id}`}
        className={`forgeGearCard rarity-${it.rarity} isReveal${
          targetD && !check.ok && inInv ? ' isLocked' : ''
        }`}
        style={
          {
            '--rar-color': rc,
            animationDelay: `${idx * 90}ms`,
          } as React.CSSProperties
        }
      >
        <div className="forgeGearTop">
          <GearArtwork item={it} slot={it.slot} className="isRevealThumb" />
          <div className="forgeGearTitleCol">
            <div className="forgeGearNameRow">
              <b className="forgeGearName" style={{ color: rc }}>
                {it.name}
              </b>
              <span className="forgeGearRar" style={{ color: rc }}>
                {it.rarity === 3 ? '🌟 ' : it.rarity === 2 ? '✨ ' : ''}
                {GEAR_RARITY_NAME[it.rarity]}
              </span>
            </div>
            <div className="forgeGearMeta">{subParts.join(' · ')}</div>
          </div>
        </div>

        <div className="forgeGearStats">{formatGearStats(it.stats)}</div>

        {renderCardEquipBar(it, true)}
      </div>
    );
  };

  const renderVaultInspector = (it: GearItem) => {
    const rc = GEAR_RARITY_COLOR[it.rarity];
    const reqLn = it.slot === 'weapon' && it.ln != null ? LN[it.ln] : null;
    const itemEl = it.element ? FORGE_ELEMENT_MAP[it.element] : null;
    const score = gearScore(it);

    return (
      <div
        className="vaultInspector"
        style={{ '--rar-color': rc } as React.CSSProperties}
      >
        <div className="vaultInspectMain">
          <GearArtwork item={it} slot={it.slot} className="isVaultInspect" />
          <div className="vaultInspectBody">
            <div className="vaultInspectHead">
              <b style={{ color: rc }}>{it.name}</b>
              <span className="vaultInspectRar" style={{ color: rc }}>
                {GEAR_RARITY_NAME[it.rarity]} · พลัง {score.toLocaleString('en')}
              </span>
            </div>
            <div className="vaultInspectMeta">
              {reqLn ? `⚔️ อาวุธเฉพาะ${reqLn.n}` : `${GEAR_SLOT_ICON[it.slot]} ${GEAR_SLOT_SHORT[it.slot]} · ใช้ได้ทุกสาย`}
              {itemEl ? ` · ธาตุ${itemEl.name}` : ''}
              {` · Lv.${it.lv}`}
            </div>
            <div className="vaultInspectStats">{formatGearStats(it.stats)}</div>
          </div>
        </div>

        {renderCardEquipBar(it, false)}
      </div>
    );
  };

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady cardForge" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead forgeHead">
          <div className="forgeHeaderTop">
            <h2>หอหลอมศาสตรา</h2>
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
                คลัง <b>{inv.length}</b> ชิ้น
              </span>
            </div>
          </div>

          <div className="forgeNavTabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'forge'}
              className={tab === 'forge' ? 'on' : ''}
              onClick={() => setTab('forge')}
            >
              🎲 สุ่มศาสตรา
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'vault'}
              className={tab === 'vault' ? 'on' : ''}
              onClick={() => setTab('vault')}
            >
              🎒 คลังยุทธภัณฑ์ ({inv.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'rates'}
              className={tab === 'rates' ? 'on' : ''}
              onClick={() => setTab('rates')}
            >
              📖 ของในสุ่ม &amp; %
            </button>
          </div>
        </div>

        <div className="cardBody forgeBody">
          {tab === 'forge' ? (
            <div className="forgeSimpleWrap">
              <div
                className={`forgeBanner${
                  forgePhase === 'channel'
                    ? ' isChannel'
                    : forgePhase === 'burst'
                    ? ' isBurst'
                    : ''
                }`}
                onClick={isForging ? skipForgeAnimation : undefined}
                title={isForging ? 'แตะเพื่อข้ามแอนิเมชั่นหลอม' : undefined}
              >
                <ForgeCauldronSvg
                  element={displayEl}
                  forgePhase={forgePhase}
                  forgeMode={forgeMode}
                  pityReady={pityReady}
                />

                <div className="forgeBannerInfo">
                  <div className="forgeBannerTitle">
                    {forgePhase === 'channel'
                      ? '✨ รวบรวมปราณทั้ง 5 ธาตุ...'
                      : forgePhase === 'burst'
                      ? '🔥 ปลดปล่อยศาสตราศักดิ์สิทธิ์!'
                      : 'เตาหลอมค่ายกลแปดทิศ'}
                  </div>
                  <div className="forgeBannerDesc">
                    {isForging
                      ? 'แตะที่เตาหลอมเพื่อเปิดผลสุ่มทันที'
                      : 'สุ่มรวมอาวุธทุกสาย ชุดเกราะทุกชิ้น และธาตุเสริมพลังในครั้งเดียว'}
                  </div>

                  <div className="forgePityRow">
                    <span className="forgeLabel">
                      {pityReady
                        ? '✨ ครั้งถัดไปการันตีระดับเซียน!'
                        : `การันตีระดับเซียน (${forge.pity}/${FORGE_PITY_MAX})`}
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

              <div className="forgeRitualRow">
                <button
                  type="button"
                  className={`forgeRitualBtn${gems < 80 ? ' isLow' : ''}`}
                  disabled={isForging}
                  onClick={() => handleForge('coin1')}
                >
                  <span className="forgeRitualTitle">สุ่ม 1 ครั้ง</span>
                  <span className="forgeRitualCost">80 🪙</span>
                </button>

                <button
                  type="button"
                  className={`forgeRitualBtn isFeatured${gems < 360 ? ' isLow' : ''}`}
                  disabled={isForging}
                  onClick={() => handleForge('coin5')}
                >
                  <span className="forgeRitualTitle">สุ่ม 5 ครั้ง</span>
                  <span className="forgeRitualCost">360 🪙 · ประหยัด 40</span>
                </button>

                <button
                  type="button"
                  className={`forgeRitualBtn isImperial${ess < 5 ? ' isLow' : ''}`}
                  disabled={isForging}
                  onClick={() => handleForge('ess1')}
                >
                  <span className="forgeRitualTitle">สุ่มแก่นอสูร</span>
                  <span className="forgeRitualCost">5 🔮 · การันตีวิญญาณ+</span>
                </button>
              </div>

              <div className="forgeNoteLine">
                <span>
                  เรตเหรียญ: ธรรมดา 50% · วิญญาณ 32% · ล้ำค่า 14% · เซียน 4%{' '}
                </span>
                <button
                  type="button"
                  className="forgeNoteLink"
                  onClick={() => setTab('rates')}
                >
                  ดูของทั้งหมด &amp; % ▸
                </button>
              </div>

              {recentPull.length > 0 && (
                <div className={`forgeRevealSection${isForging ? ' isDimmed' : ''}`}>
                  <div className="forgeRevealHead">
                    <span>
                      ✨ ของที่ได้ ({recentPull.length} ชิ้น)
                      {targetD ? ` · เป้าหมาย: ${targetD.name || `#${targetEid}`}` : ''}
                    </span>
                    <div className="forgeRevealActions">
                      {eliteList.length > 0 && inv.length > 0 && (
                        <button
                          type="button"
                          className="forgeClearBtn isAccent"
                          title="ใส่อุปกรณ์ที่ดีที่สุดให้ศิษย์ทุกคนทันที"
                          onClick={() => {
                            if (targetV) {
                              engine.sect.autoEquipDisciple(targetV);
                            } else {
                              engine.autoEquipAll();
                            }
                            onRefresh();
                          }}
                        >
                          ⚡ ใส่ของดีทุกคน
                        </button>
                      )}
                      {commonCount > 0 && (
                        <button
                          type="button"
                          className="forgeClearBtn"
                          title={`ขายยุทธภัณฑ์ระดับธรรมดาทั้งหมด (${commonCount} ชิ้น)`}
                          onClick={() => {
                            engine.salvageLowGear(0);
                            onRefresh();
                          }}
                        >
                          🔥 ขายธรรมดา +{commonValue}🪙
                        </button>
                      )}
                      <button
                        type="button"
                        className="forgeClearBtn"
                        onClick={() => setRecentPull([])}
                      >
                        ปิดผลสุ่ม
                      </button>
                    </div>
                  </div>
                  <div className={`forgeRelicGrid${recentPull.length === 1 ? ' isSingle' : ''}`}>
                    {recentPull.map((it, idx) => renderRevealCard(it, idx))}
                  </div>
                </div>
              )}
            </div>
          ) : tab === 'vault' ? (
            <div className="forgeVault">
              {/* 1-row category tabs — zero wrap, zero scroll */}
              <div className="forgeVaultTabs" role="tablist" aria-label="หมวดหมู่ยุทธภัณฑ์">
                <button
                  type="button"
                  className={filter === 'all' ? 'on' : ''}
                  onClick={() => {
                    setFilter('all');
                    setLnFilter(null);
                    setPage(0);
                  }}
                >
                  <span className="vaultTabText">ทั้งหมด</span>
                  <span className="vaultTabCnt">({inv.length})</span>
                </button>
                {GEAR_SLOTS.map((sl) => (
                  <button
                    key={sl}
                    type="button"
                    className={filter === sl ? 'on' : ''}
                    onClick={() => {
                      setFilter(sl);
                      if (sl !== 'weapon') setLnFilter(null);
                      setPage(0);
                    }}
                  >
                    <span className="vaultTabText">
                      {GEAR_SLOT_ICON[sl]} {GEAR_SLOT_SHORT[sl]}
                    </span>
                    <span className="vaultTabCnt">
                      ({inv.filter((x) => x.slot === sl).length})
                    </span>
                  </button>
                ))}
              </div>

              {/* 1-row lineage sub-filter only when Weapons tab is active */}
              {filter === 'weapon' && (
                <div className="forgeLnGrid">
                  <button
                    type="button"
                    className={lnFilter == null ? 'on' : ''}
                    onClick={() => {
                      setLnFilter(null);
                      setPage(0);
                    }}
                  >
                    ทุกสาย ({slotFiltered.length})
                  </button>
                  {LN.map((ln, idx) => (
                    <button
                      key={ln.n}
                      type="button"
                      className={lnFilter === idx ? 'on' : ''}
                      onClick={() => {
                        setLnFilter(lnFilter === idx ? null : idx);
                        setPage(0);
                      }}
                    >
                      {ln.i} {ln.n.replace('สาย', '')}
                    </button>
                  ))}
                </div>
              )}

              {/* Compact 1-line utility bar */}
              <div className="forgeVaultUtilBar">
                <div className="forgeVaultTools">
                  <button
                    type="button"
                    className="btn sm forgeMiniBtn"
                    disabled={inv.length === 0 || eliteList.length === 0}
                    onClick={() => {
                      if (targetV) {
                        engine.sect.autoEquipDisciple(targetV);
                      } else {
                        engine.autoEquipAll();
                      }
                      setPage(0);
                      onRefresh();
                    }}
                  >
                    {targetD ? `⚡ ใส่ของดีให้ ${targetD.name || `#${targetEid}`}` : '⚡ จัดชุดทั้งสำนัก'}
                  </button>
                  <button
                    type="button"
                    className="btn sec sm forgeMiniBtn"
                    disabled={commonCount === 0}
                    onClick={() => {
                      engine.salvageLowGear(0);
                      setPage(0);
                      onRefresh();
                    }}
                  >
                    ขายธรรมดา ({commonCount}){commonCount > 0 ? ` +${commonValue}🪙` : ''}
                  </button>
                  {targetD && (
                    <button
                      type="button"
                      className="btn sec sm forgeMiniBtn"
                      onClick={() => {
                        setSelectedVsIdx(null);
                        setPage(0);
                      }}
                    >
                      ✕ เลิกเจาะจงศิษย์
                    </button>
                  )}
                </div>

                {totalPages > 1 && (
                  <div className="inlinePager">
                    <button
                      type="button"
                      className="btn sec sm"
                      disabled={safePage <= 0}
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                    >
                      ◀
                    </button>
                    <span>
                      {safePage + 1}/{totalPages}
                    </span>
                    <button
                      type="button"
                      className="btn sec sm"
                      disabled={safePage >= totalPages - 1}
                      onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                    >
                      ▶
                    </button>
                  </div>
                )}
              </div>

              {filtered.length === 0 ? (
                <div className="forgeVaultEmpty">
                  <p>ยังไม่มี{filter === 'all' ? 'ยุทธภัณฑ์ในคลัง' : GEAR_SLOT_LABEL[filter]}</p>
                  <button type="button" className="btn sm" onClick={() => setTab('forge')}>
                    ไปหน้าสุ่มศาสตรา
                  </button>
                </div>
              ) : (
                <>
                  <div className="vaultSlotGrid">
                    {Array.from({ length: VAULT_PAGE_SIZE }).map((_, slotIdx) => {
                      const it = pagedItems[slotIdx];
                      if (!it) {
                        return (
                          <div key={`empty_${slotIdx}`} className="vaultSlot isEmpty" aria-hidden="true">
                            <span className="vaultSlotEmptyDot" />
                          </div>
                        );
                      }
                      const rc = GEAR_RARITY_COLOR[it.rarity];
                      const isSel = inspectedItem?.id === it.id;
                      const score = gearScore(it);
                      const check = targetD ? canEquipGear(targetD, it) : { ok: true };
                      const curEq = targetD?.eq?.[it.slot];
                      const isUp =
                        targetD && check.ok && score > (curEq ? gearScore(curEq) : 0);
                      const itemEl = it.element ? FORGE_ELEMENT_MAP[it.element] : null;
                      const reqLn = it.slot === 'weapon' && it.ln != null ? LN[it.ln] : null;

                      return (
                        <button
                          key={it.id}
                          type="button"
                          className={`vaultSlot rarity-${it.rarity}${isSel ? ' isSelected' : ''}${
                            targetD && !check.ok ? ' isLocked' : ''
                          }`}
                          style={{ '--rar-color': rc } as React.CSSProperties}
                          title={`${it.name} · พลัง ${score}`}
                          onClick={() => setSelectedItemId(it.id)}
                        >
                          <div className="vaultSlotTop">
                            <span className="vaultSlotCorner">
                              {reqLn ? reqLn.i : itemEl ? itemEl.glyph : ''}
                            </span>
                            {targetD && !check.ok ? (
                              <span className="vaultSlotMark isLock">🔒</span>
                            ) : isUp ? (
                              <span className="vaultSlotMark isUp">▲</span>
                            ) : null}
                          </div>

                          <div className="vaultSlotIcon" aria-hidden="true">
                            <GearArtwork item={it} slot={it.slot} className="isVaultSlot" />
                          </div>

                          <div className="vaultSlotFoot">
                            <span className="vaultSlotName" style={{ color: rc }}>
                              {it.name}
                            </span>
                            <span className="vaultSlotPower">⚡{score}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {inspectedItem && renderVaultInspector(inspectedItem)}
                </>
              )}
            </div>
          ) : (() => {
            const weaponEntries = Object.entries(WEAPON_CATALOG).flatMap(([lnStr, list]) => {
              const lnIdx = Number(lnStr);
              const totalW = list.reduce((sum, w) => sum + (w.weight ?? 1), 0);
              return list.map((w) => {
                const inLineagePct = ((w.weight ?? 1) / Math.max(0.01, totalW)) * 100;
                const overallModelPct = 4 * ((w.weight ?? 1) / Math.max(0.01, totalW));
                const coinTierPct = overallModelPct * FORGE_RARITY_RATES.normal[catalogRarity];
                const essTierPct = overallModelPct * FORGE_RARITY_RATES.premium[catalogRarity];
                return { w, lnIdx, inLineagePct, overallModelPct, coinTierPct, essTierPct };
              });
            });

            const universalSlots = (['helm', 'armor', 'boots', 'bracelet'] as const);
            const universalEntries = universalSlots.flatMap((slot) => {
              const tpl = UNIVERSAL_TEMPLATES[slot];
              return ([0, 1, 2, 3] as const).map((rar) => ({
                slot,
                rar,
                name: tpl.names[rar],
                icon: tpl.icon,
                weights: tpl.weights,
                coinPct: 20 * FORGE_RARITY_RATES.normal[rar],
                essPct: 20 * FORGE_RARITY_RATES.premium[rar],
              }));
            });

            const showWeapons = catalogFilter === 'all' || catalogFilter === 'weapon';
            const visibleUniversal =
              catalogFilter === 'all'
                ? universalEntries
                : catalogFilter === 'weapon'
                ? []
                : universalEntries.filter((x) => x.slot === catalogFilter);

            return (
              <div className="forgeCatalogWrap">
                {/* Summary Drop Rates */}
                <div className="forgeRateBoard">
                  <div className="forgeRateCol">
                    <div className="forgeRateHead">🪙 สุ่มเหรียญ (80 🪙 / 360 🪙 ×5)</div>
                    <div className="forgeRateLine">
                      {([0, 1, 2, 3] as const).map((r) => (
                        <span key={r} className="forgeRateItem">
                          <b style={{ color: GEAR_RARITY_COLOR[r] }}>{GEAR_RARITY_NAME[r]}</b>{' '}
                          {Math.round(FORGE_RARITY_RATES.normal[r] * 100)}%
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="forgeRateCol">
                    <div className="forgeRateHead">🔮 สุ่มแก่นอสูร (5 🔮 · +2 การันตี)</div>
                    <div className="forgeRateLine">
                      {([0, 1, 2, 3] as const).map((r) => (
                        <span key={r} className="forgeRateItem">
                          <b style={{ color: GEAR_RARITY_COLOR[r] }}>{GEAR_RARITY_NAME[r]}</b>{' '}
                          {Math.round(FORGE_RARITY_RATES.premium[r] * 100)}%
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="forgeRateNote">
                    ช่องอุปกรณ์ทั้ง 5 ช่องออกเท่ากัน <b>20%</b> ต่อช่อง (อาวุธ 20% แบ่ง 5 สาย สายละ <b>4%</b>) · สุ่มธาตุ 5 ธาตุเท่ากัน <b>20%</b> · ครบ <b>10</b> การันตีระดับเซียน <b>100%</b>
                  </div>
                </div>

                {/* Category Filter Tabs */}
                <div className="forgeVaultTabs" role="tablist" aria-label="เลือกดูหมวดหมู่ของในสุ่ม">
                  <button
                    type="button"
                    className={catalogFilter === 'all' ? 'on' : ''}
                    onClick={() => setCatalogFilter('all')}
                  >
                    <span className="vaultTabText">ทั้งหมด</span>
                    <span className="vaultTabCnt">({weaponEntries.length + universalEntries.length})</span>
                  </button>
                  {GEAR_SLOTS.map((sl) => (
                    <button
                      key={sl}
                      type="button"
                      className={catalogFilter === sl ? 'on' : ''}
                      onClick={() => setCatalogFilter(sl)}
                    >
                      <span className="vaultTabText">
                        {GEAR_SLOT_ICON[sl]} {GEAR_SLOT_SHORT[sl]}
                      </span>
                      <span className="vaultTabCnt">
                        ({sl === 'weapon' ? weaponEntries.length : 4})
                      </span>
                    </button>
                  ))}
                </div>

                {/* Weapon Catalog */}
                {showWeapons && (
                  <div className="forgeCatalogSection">
                    <div className="forgeCatalogHead">
                      <div>
                        <b>⚔️ อาวุธประจำ 5 สาย ({weaponEntries.length} แบบ · โอกาสออกหมวดนี้ 20%)</b>
                        <span>แบ่งสายละ 4% เท่ากัน · อาวุธใส่ได้เฉพาะศิษย์สายเดียวกัน</span>
                      </div>
                      <div className="forgeTierSwitch" role="group" aria-label="ดูตัวอย่างระดับความหายาก">
                        {([0, 1, 2, 3] as const).map((r) => (
                          <button
                            key={r}
                            type="button"
                            className={catalogRarity === r ? 'on' : ''}
                            style={{ '--rc': GEAR_RARITY_COLOR[r] } as React.CSSProperties}
                            onClick={() => setCatalogRarity(r)}
                          >
                            {GEAR_RARITY_NAME[r]}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="forgeCatalogGrid">
                      {weaponEntries.map(({ w, lnIdx, inLineagePct, overallModelPct, coinTierPct, essTierPct }) => {
                        const rc = GEAR_RARITY_COLOR[catalogRarity];
                        const previewItem: GearItem = {
                          id: `cat_${w.style}_${catalogRarity}`,
                          slot: 'weapon',
                          name: w.names[catalogRarity],
                          rarity: catalogRarity,
                          ln: lnIdx,
                          lv: 1,
                          stats: w.weights,
                          icon: w.icon,
                          style: w.style,
                          fxColor: w.fxColor,
                        };
                        return (
                          <div
                            key={w.style}
                            className={`forgeCatalogCard rarity-${catalogRarity}`}
                            style={{ '--rar-color': rc } as React.CSSProperties}
                          >
                            <GearArtwork
                              item={previewItem}
                              slot="weapon"
                              ln={lnIdx}
                              className="isCatalogThumb"
                            />
                            <div className="forgeCatalogInfo">
                              <div className="forgeCatalogTitle">
                                <b style={{ color: rc }}>{w.names[catalogRarity]}</b>
                                <span className="forgeCatalogLn">
                                  {LN[lnIdx].i} {LN[lnIdx].n}
                                </span>
                              </div>
                              <div className="forgeCatalogRates">
                                <span>
                                  ในสาย <b>{inLineagePct.toFixed(1)}%</b>
                                </span>
                                <span>·</span>
                                <span>
                                  ทุกเรต <b>{fmtRatePct(overallModelPct)}</b>
                                </span>
                                <span>·</span>
                                <span>
                                  ระดับ{GEAR_RARITY_NAME[catalogRarity]}: 🪙 <b>{fmtRatePct(coinTierPct)}</b> / 🔮{' '}
                                  <b>{fmtRatePct(essTierPct)}</b>
                                </span>
                              </div>
                              <div className="forgeCatalogMeta">
                                ค่าหลัก: {summarizeWeights(w.weights)} · 4 ขั้น: {w.names.join(' → ')}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Universal Gear Catalog */}
                {visibleUniversal.length > 0 && (
                  <div className="forgeCatalogSection">
                    <div className="forgeCatalogHead">
                      <div>
                        <b>
                          🛡️ ยุทธภัณฑ์สวมใส่ทุกสาย ({visibleUniversal.length} ชิ้น · ช่องละ 20%)
                        </b>
                        <span>หมวก เกราะ รองเท้า และกำไล สลับให้ศิษย์คนไหนใส่ก็ได้</span>
                      </div>
                    </div>

                    <div className="forgeCatalogGrid">
                      {visibleUniversal.map((entry) => {
                        const rc = GEAR_RARITY_COLOR[entry.rar];
                        const previewItem: GearItem = {
                          id: `cat_${entry.slot}_${entry.rar}`,
                          slot: entry.slot,
                          name: entry.name,
                          rarity: entry.rar,
                          lv: 1,
                          stats: entry.weights,
                          icon: entry.icon,
                        };
                        return (
                          <div
                            key={`${entry.slot}_${entry.rar}`}
                            className={`forgeCatalogCard rarity-${entry.rar}`}
                            style={{ '--rar-color': rc } as React.CSSProperties}
                          >
                            <GearArtwork
                              item={previewItem}
                              slot={entry.slot}
                              className="isCatalogThumb"
                            />
                            <div className="forgeCatalogInfo">
                              <div className="forgeCatalogTitle">
                                <b style={{ color: rc }}>{entry.name}</b>
                                <span className="forgeCatalogLn" style={{ color: rc }}>
                                  {GEAR_SLOT_ICON[entry.slot]} {GEAR_SLOT_SHORT[entry.slot]} · {GEAR_RARITY_NAME[entry.rar]}
                                </span>
                              </div>
                              <div className="forgeCatalogRates">
                                <span>
                                  สุ่มเหรียญ 🪙 <b>{fmtRatePct(entry.coinPct)}</b>
                                </span>
                                <span>·</span>
                                <span>
                                  สุ่มแก่นอสูร 🔮 <b>{fmtRatePct(entry.essPct)}</b>
                                </span>
                              </div>
                              <div className="forgeCatalogMeta">
                                ค่าหลัก: {summarizeWeights(entry.weights)} · ใช้ได้ทุกสาย
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        <div className="cardFoot">
          <button type="button" className="btn sec sm" onClick={onClose}>
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
}
