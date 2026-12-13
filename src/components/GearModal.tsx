import { useEffect, useRef, useState } from 'react';
import { LN } from '../game/constants';
import {
  FORGE_COSTS,
  FORGE_ELEMENTS,
  FORGE_ELEMENT_MAP,
  FORGE_PITY_MAX,
  FORGE_RARITY_RATES,
  GEAR_RARITY_COLOR,
  GEAR_RARITY_NAME,
  GEAR_SLOTS,
  GEAR_SLOT_ICON,
  GEAR_SLOT_SHORT,
  LINEAGE_ARMOR_ELEMENT,
  SEAL_TIER_COLOR,
  SEAL_TIER_LABEL,
  WEAPON_CATALOG,
  WEAPON_COMBAT_PROFILES,
  canEquipGear,
  formatGearStats,
  gearScore,
  getWeaponChargeThreshold,
} from '../game/gear';
import type { SkySectEngine } from '../game/engine';
import type { ForgeElement, GearItem, GearSlot } from '../types/game';
import { GearArtwork } from './SectArtwork';
import { WeaponAwakenModal, type AwakenRitualData } from './WeaponAwakenModal';

interface GearModalProps {
  engine: SkySectEngine;
  targetVsIdx: number | null;
  initialFilter: GearSlot | 'all';
  initialTab?: ModalTab;
  onClose: () => void;
  onRefresh: () => void;
}

type ModalTab = 'forge' | 'vault';

const VAULT_PAGE_SIZE = 10;

function fmtRatePct(pct: number): string {
  if (pct <= 0) return '0%';
  if (pct < 0.1) return `${pct.toFixed(2)}%`;
  if (pct < 1) return `${pct.toFixed(2).replace(/0$/, '')}%`;
  return `${pct.toFixed(1).replace(/\.0$/, '')}%`;
}

type ForgePullMode = 'coin1' | 'coin10' | 'ess1' | 'ess10';

function ForgeCauldronSvg({
  element,
  forgePhase,
  forgeMode,
  pityReady,
}: {
  element: ForgeElement;
  forgePhase: 'idle' | 'channel' | 'burst';
  forgeMode: ForgePullMode | null;
  pityReady: boolean;
}) {
  const el = FORGE_ELEMENT_MAP[element];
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
  initialTab,
  onClose,
  onRefresh,
}: GearModalProps) {
  const [tab, setTab] = useState<ModalTab>(
    initialTab ?? (targetVsIdx != null && initialFilter !== 'all' ? 'vault' : 'forge'),
  );
  const [showRates, setShowRates] = useState(false);
  const [catalogLnFilter, setCatalogLnFilter] = useState<number | null>(null);
  const [catalogRarity, setCatalogRarity] = useState<0 | 1 | 2 | 3>(3);
  const [slotFilter, setSlotFilter] = useState<GearSlot | 'all'>(initialFilter);
  const [lnFilter, setLnFilter] = useState<number | null>(null);
  const [selectedVsIdx, setSelectedVsIdx] = useState<number | null>(targetVsIdx);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [pickByItem, setPickByItem] = useState<Record<string, number>>({});
  const [recentPull, setRecentPull] = useState<GearItem[]>([]);
  const [showResultModal, setShowResultModal] = useState(false);
  const [focusedResultId, setFocusedResultId] = useState<string | null>(null);
  const [awakenData, setAwakenData] = useState<AwakenRitualData | null>(null);
  const [handledIds, setHandledIds] = useState<Record<string, 'equipped' | 'salvaged'>>({});
  const [forgePhase, setForgePhase] = useState<'idle' | 'channel' | 'burst'>('idle');
  const [forgeMode, setForgeMode] = useState<ForgePullMode | null>(null);
  const [revealSeq, setRevealSeq] = useState(0);
  const [page, setPage] = useState(0);
  const forgeTimerRef = useRef<number | null>(null);
  const forgeBurstTimerRef = useRef<number | null>(null);
  const activeModeRef = useRef<ForgePullMode | null>(null);

  const isForging = forgePhase !== 'idle';

  useEffect(() => {
    setSelectedVsIdx(targetVsIdx);
  }, [targetVsIdx]);

  useEffect(() => {
    setSlotFilter(initialFilter);
    if (initialTab) setTab(initialTab);
    if (initialFilter !== 'all' && initialFilter !== 'weapon') {
      setLnFilter(null);
    }
    setPage(0);
  }, [initialFilter, initialTab]);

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
  const gearInv = st.eqInv || [];
  const invIdSet = new Set(gearInv.map((x) => x.id));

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

  const showLnFilter = slotFilter === 'all' || slotFilter === 'weapon';
  const slotMatched =
    slotFilter === 'all' ? gearInv.slice() : gearInv.filter((it) => it.slot === slotFilter);
  const filtered = (
    showLnFilter && lnFilter != null
      ? slotMatched.filter((it) => it.slot === 'weapon' && it.ln === lnFilter)
      : slotMatched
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
  const commonItems = gearInv.filter((x) => x.rarity === 0 && !x.sealed);
  const commonCount = commonItems.length;
  const commonValue = commonItems.reduce((sum, x) => sum + engine.sect.getGearSellCoins(x), 0);
  const hasEquippableForTarget = targetD
    ? gearInv.some((it) => canEquipGear(targetD, it).ok)
    : gearInv.length > 0 && eliteList.length > 0;

  const finalizeForge = (mode: ForgePullMode) => {
    clearForgeTimers();
    activeModeRef.current = null;
    const res = engine.gachaPull(mode);
    setForgePhase('idle');
    setForgeMode(null);
    if (res && res.length) {
      const sealRank = (it: GearItem) =>
        it.sealed ? (it.sealTier === 'pity' ? 6 : it.sealTier === 'essence' ? 5 : 4) : it.rarity;
      const bestPulled = res
        .slice()
        .sort((a, b) => sealRank(b) - sealRank(a) || gearScore(b) - gearScore(a))[0];
      setRecentPull(res);
      setFocusedResultId(bestPulled?.id ?? res[0].id);
      setShowResultModal(true);
      setHandledIds({});
      setRevealSeq((s) => s + 1);
      setPage(0);
      onRefresh();
    }
  };

  const handleForge = (mode: ForgePullMode) => {
    if (isForging) return;
    if (mode === 'coin1' && engine.gems < FORGE_COSTS.coin1) {
      engine.gachaPull(mode);
      return;
    }
    if (mode === 'coin10' && engine.gems < FORGE_COSTS.coin10) {
      engine.gachaPull(mode);
      return;
    }
    if (mode === 'ess1' && st.es < FORGE_COSTS.ess1) {
      engine.gachaPull(mode);
      return;
    }
    if (mode === 'ess10' && st.es < FORGE_COSTS.ess10) {
      engine.gachaPull(mode);
      return;
    }

    setShowResultModal(false);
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
    const res = engine.equipGearWithAwaken(destVsIdx, itemId, false);
    if (res.ok) {
      setHandledIds((prev) => ({ ...prev, [itemId]: 'equipped' }));
      if (res.wasSealed && res.item) {
        const v = engine.world.vs[destVsIdx];
        if (v?.sx) {
          setAwakenData({
            vsIdx: destVsIdx,
            disciple: v.sx,
            eid: engine.sect.eid(v),
            item: res.item,
            sealTier: res.sealTier,
            resonated: res.resonated,
            prevScore: res.prevScore,
          });
        }
      }
      onRefresh();
    }
  };

  const handleSalvage = (itemId: string) => {
    const got = engine.salvageGear(itemId);
    if (got > 0) {
      setHandledIds((prev) => ({ ...prev, [itemId]: 'salvaged' }));
      engine.toast(`♻️ ขายคืนได้ +${got} 🪙`);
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
    const salvageVal = engine.sect.getGearSellCoins(it);
    const reqLn = it.slot === 'weapon' && it.ln != null && it.ln >= 0 ? LN[it.ln] : null;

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
      const isResonated = Boolean(
        it.sealed && it.element && targetD.ln >= 0 && LINEAGE_ARMOR_ELEMENT[targetD.ln] === it.element
      );
      return (
        <div className="cardEquipBar">
          <div className="cardEquipMeta">
            {!check.ok ? (
              <span className="forgeCmp isBlocked">🔒 {check.reason}</span>
            ) : it.sealed ? (
              <span className="forgeCmp isUp">
                ✨ พร้อมเลือกเจ้าของ{isResonated ? ' (พ้องธาตุ! โอกาสเลื่อนขั้นสูง)' : ' · ลุ้นระดับ วิญญาณ~เซียน'}
              </span>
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
              {it.sealed ? '🎴 ปลุก & สวมใส่' : curEq ? 'สลับใส่' : 'สวมใส่'}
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
            <label className="cardSelectField">
              <span className="cardSelectLbl">เลือกศิษย์:</span>
              <select
                className="cardDiscipleSelect"
                aria-label="เลือกศิษย์ที่จะสวมใส่"
                value={chosenVsIdx ?? ''}
                onChange={(e) => {
                  const vIdx = Number(e.target.value);
                  setPickByItem((prev) => ({ ...prev, [it.id]: vIdx }));
                }}
              >
                {eligible.map((x) => {
                  const matchEl = Boolean(
                    it.sealed && it.element && LINEAGE_ARMOR_ELEMENT[x.d.ln] === it.element
                  );
                  return (
                    <option key={x.vsIdx} value={x.vsIdx}>
                      {x.d.ln >= 0 ? LN[x.d.ln].i : '👤'} {x.d.name || `ศิษย์ #${x.eid}`} ·{' '}
                      {it.sealed
                        ? matchEl
                          ? '✨ พ้องธาตุ! รอลุ้นระดับ'
                          : '🎴 พร้อมปลุกผนึก'
                        : x.cur
                        ? `${x.diff >= 0 ? `+${x.diff}` : x.diff} พลัง`
                        : `ช่องว่าง +${score}`}
                    </option>
                  );
                })}
              </select>
            </label>
          )}
        </div>
        <div className="forgeGearBtns">
          {eligible.length > 0 && chosenVsIdx != null && (
            <button
              type="button"
              className="btn sm forgeMiniBtn isPrimaryEquip"
              onClick={() => handleEquip(it.id, chosenVsIdx)}
            >
              {it.sealed ? '🎴 ปลุก & สวมใส่' : '⚔️ สวมใส่'}
            </button>
          )}
          <button
            type="button"
            className="btn sec sm forgeMiniBtn"
            onClick={() => handleSalvage(it.id)}
          >
            ♻️ ขาย +{salvageVal}🪙
          </button>
        </div>
      </div>
    );
  };

  const renderTarotCard = (it: GearItem, idx: number, isFocused: boolean) => {
    const isSealed = Boolean(it.sealed);
    const sealTier = it.sealTier ?? 'normal';
    const rc = isSealed ? SEAL_TIER_COLOR[sealTier] : GEAR_RARITY_COLOR[it.rarity];
    const reqLn = it.ln != null ? LN[it.ln] : null;
    const itemEl = it.element ? FORGE_ELEMENT_MAP[it.element] : null;
    const atkStyle = it.style ? WEAPON_COMBAT_PROFILES[it.style] : null;
    const inInv = invIdSet.has(it.id);
    const handled = handledIds[it.id];
    const check = targetD ? canEquipGear(targetD, it) : { ok: true };
    const curEq = targetD?.eq?.weapon;
    const score = gearScore(it);
    const isUpgrade =
      !isSealed && targetD && check.ok && inInv && score > (curEq ? gearScore(curEq) : 0);

    const statusLabel =
      handled === 'equipped'
        ? `✓ ${GEAR_RARITY_NAME[it.rarity]}`
        : handled === 'salvaged' || (!inInv && handled !== 'equipped')
        ? 'ขายคืนแล้ว'
        : targetD && !check.ok
        ? '🔒 ต่างสาย'
        : isSealed
        ? '✨ ลุ้นตอนใส่'
        : isUpgrade
        ? '▲ แกร่งกว่าเดิม'
        : reqLn
        ? reqLn.n
        : 'อาวุธ';

    return (
      <button
        key={`${revealSeq}_${it.id}`}
        type="button"
        className={`relicCard rarity-${it.rarity}${isSealed ? ` isSealedCard seal-${sealTier}` : ''}${
          isFocused ? ' isFocused' : ''
        }${handled === 'salvaged' || (!inInv && handled !== 'equipped') ? ' isSpent' : ''}`}
        style={
          {
            '--rar-color': rc,
            '--el-color': itemEl?.primary ?? rc,
            '--el-glow': itemEl?.glow ?? 'rgba(214, 168, 79, 0.35)',
            animationDelay: `${idx * 52}ms`,
          } as React.CSSProperties
        }
        onClick={() => setFocusedResultId(it.id)}
      >
        <div className="relicCardInner">
          <div className="relicCardTop">
            <span className="relicCardLn">
              {reqLn ? `${reqLn.i} ${reqLn.n.replace('สาย', '')}` : '🗡️ ศาสตรา'}
              {itemEl ? ` · ${itemEl.glyph}` : ''}
            </span>
            <span className="relicCardRar" style={{ color: rc }}>
              {isSealed ? SEAL_TIER_LABEL[sealTier] : `Lv.${it.lv || 1} · ${GEAR_RARITY_NAME[it.rarity]}`}
            </span>
          </div>

          <div className="relicCardStage">
            <div className="relicCardHalo" aria-hidden="true" />
            <div className="relicCardSeal" aria-hidden="true" />
            <GearArtwork item={it} slot={it.slot} className="isTarotArt" />
          </div>

          <div className="relicCardBody">
            <div className="relicCardTitle" style={{ color: rc }}>
              {it.name}
            </div>
            <div className="relicCardStyle">
              {atkStyle
                ? `${atkStyle.label} · ${atkStyle.specialAttack.icon} ${atkStyle.specialAttack.name}`
                : 'อาวุธประจำสาย'}
            </div>
          </div>

          <div className="relicCardFoot">
            <span className="relicCardPow">
              {isSealed ? '🎴 รอลุ้นระดับ' : `💠 ${score.toLocaleString('en')}`}
            </span>
            <span
              className={`relicCardState${
                handled === 'equipped'
                  ? ' isOk'
                  : isUpgrade || isSealed
                  ? ' isUp'
                  : targetD && !check.ok
                  ? ' isLock'
                  : ''
              }`}
            >
              {statusLabel}
            </span>
          </div>
        </div>
      </button>
    );
  };

  const renderVaultInspector = (it: GearItem) => {
    const isSealed = Boolean(it.sealed);
    const sealTier = it.sealTier ?? 'normal';
    const rc = isSealed ? SEAL_TIER_COLOR[sealTier] : GEAR_RARITY_COLOR[it.rarity];
    const reqLn = it.slot === 'weapon' && it.ln != null && it.ln >= 0 ? LN[it.ln] : null;
    const itemEl = it.element ? FORGE_ELEMENT_MAP[it.element] : null;
    const atkStyle = it.slot === 'weapon' && it.style ? WEAPON_COMBAT_PROFILES[it.style] : null;
    const score = gearScore(it);
    const slotText =
      it.slot === 'weapon'
        ? reqLn
          ? `🗡️ อาวุธเฉพาะ${reqLn.n}`
          : '🗡️ อาวุธประจำสาย'
        : `${GEAR_SLOT_ICON[it.slot]} ${GEAR_SLOT_SHORT[it.slot]} (สวมได้ทุกสาย)`;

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
                {isSealed
                  ? `${SEAL_TIER_LABEL[sealTier]} · รอลุ้นระดับตอนสวมใส่`
                  : `${GEAR_RARITY_NAME[it.rarity]} · Lv.${it.lv || 1} (คงที่) · พลัง ${score.toLocaleString('en')}`}
              </span>
            </div>
            <div className="vaultInspectMeta">
              {slotText}
              {itemEl ? ` · ธาตุ${itemEl.name}` : ''}
              {atkStyle ? ` · ${atkStyle.label} (ชาร์จ ${getWeaponChargeThreshold(it.ln ?? -1)} ที)` : ''}
              {!isSealed ? ` · Lv.${it.lv || 1}` : ''}
            </div>
            <div className="vaultInspectStats">
              {isSealed
                ? '🎴 สวมใส่ให้ศิษย์เพื่อปลุกพลังระดับ [วิญญาณ / ล้ำค่า / เซียน] (ธาตุพ้องกันมีโอกาสเลื่อนขั้น!)'
                : formatGearStats(it.stats)}
              {atkStyle
                ? ` · ตีปกติ: ${atkStyle.normalDesc} · ${atkStyle.specialAttack.icon} ${atkStyle.specialAttack.name}: ${atkStyle.specialAttack.desc}`
                : ''}
            </div>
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
                คลังยุทธภัณฑ์ <b>{gearInv.length}</b> ชิ้น
              </span>
            </div>
          </div>

          <div className="forgeNavTabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'forge'}
              className={tab === 'forge' ? 'on' : ''}
              onClick={() => {
                setTab('forge');
                setShowRates(false);
              }}
            >
              🎲 สุ่มอาวุธ
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'vault'}
              className={tab === 'vault' ? 'on' : ''}
              onClick={() => {
                setTab('vault');
                setShowRates(false);
              }}
            >
              🎒 คลังยุทธภัณฑ์ ({gearInv.length})
            </button>
          </div>
        </div>

        <div className="cardBody forgeBody">
          {tab === 'forge' && !showRates ? (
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
                      ? '✨ รวบรวมปราณทั้ง 6 สาย...'
                      : forgePhase === 'burst'
                      ? '🔥 ปลดปล่อยศาสตราศักดิ์สิทธิ์!'
                      : 'เตาหลอมศาสตรา 6 สายพลัง'}
                  </div>
                  <div className="forgeBannerDesc">
                    {isForging
                      ? 'แตะที่เตาหลอมเพื่อเปิดผลสุ่มทันที'
                      : 'สุ่มอาวุธเฉพาะสายหลากสไตล์ หรือล่าดรอปจากมอนสเตอร์และบอส — อาวุธแต่ละชิ้นมีเลเวลและระดับคงที่ ใส่อาวุธดีสุดหรือขายชิ้นที่อ่อนกว่าได้ครบจบในหน้าเดียว'}
                  </div>

                  <div className="forgePityRow">
                    <span className="forgeLabel">
                      {pityReady
                        ? '✨ ครั้งถัดไปการันตีศาสตราระดับ [เซียน] 100%!'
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

              <div className="forgeRitualRow isFour">
                <button
                  type="button"
                  className={`forgeRitualBtn${gems < FORGE_COSTS.coin1 ? ' isLow' : ''}`}
                  disabled={isForging}
                  onClick={() => handleForge('coin1')}
                >
                  <span className="forgeRitualTitle">สุ่ม 1 กล่อง</span>
                  <span className="forgeRitualCost">{FORGE_COSTS.coin1.toLocaleString('en')} 🪙</span>
                </button>

                <button
                  type="button"
                  className={`forgeRitualBtn isFeatured${gems < FORGE_COSTS.coin10 ? ' isLow' : ''}`}
                  disabled={isForging}
                  onClick={() => handleForge('coin10')}
                >
                  <span className="forgeRitualTitle">สุ่ม 10 กล่อง</span>
                  <span className="forgeRitualCost">
                    {FORGE_COSTS.coin10.toLocaleString('en')} 🪙 · ประหยัด{' '}
                    {(FORGE_COSTS.coin1 * 10 - FORGE_COSTS.coin10).toLocaleString('en')}
                  </span>
                </button>

                <button
                  type="button"
                  className={`forgeRitualBtn isImperial${ess < FORGE_COSTS.ess1 ? ' isLow' : ''}`}
                  disabled={isForging}
                  onClick={() => handleForge('ess1')}
                >
                  <span className="forgeRitualTitle">หลอมแก่น ×1</span>
                  <span className="forgeRitualCost">{FORGE_COSTS.ess1} 🔮 · ล้ำค่า/เซียนสูง</span>
                </button>

                <button
                  type="button"
                  className={`forgeRitualBtn isImperial isFeatured${ess < FORGE_COSTS.ess10 ? ' isLow' : ''}`}
                  disabled={isForging}
                  onClick={() => handleForge('ess10')}
                >
                  <span className="forgeRitualTitle">หลอมแก่น ×10</span>
                  <span className="forgeRitualCost">{FORGE_COSTS.ess10} 🔮 · การันตีเซียน</span>
                </button>
              </div>

              <div className="forgeNoteLine">
                <span>
                  เรตสุ่มเหรียญ:{' '}
                  {([0, 1, 2, 3] as const)
                    .filter((r) => FORGE_RARITY_RATES.normal[r] > 0)
                    .map(
                      (r) =>
                        `${GEAR_RARITY_NAME[r]} ${Math.round(FORGE_RARITY_RATES.normal[r] * 100)}%`
                    )
                    .join(' · ')}{' '}
                  (ครบ {FORGE_PITY_MAX} การันตีเซียน)
                </span>
                <div className="forgeNoteActions">
                  {recentPull.length > 0 && !showResultModal && (
                    <button
                      type="button"
                      className="forgeNoteLink"
                      onClick={() => setShowResultModal(true)}
                    >
                      🃏 เปิดดูผลสุ่มล่าสุด ({recentPull.length} กล่อง)
                    </button>
                  )}
                  <button
                    type="button"
                    className="forgeNoteLink"
                    onClick={() => setShowRates(true)}
                  >
                    ดูอาวุธทั้งหมด &amp; % ▸
                  </button>
                </div>
              </div>
            </div>
          ) : tab === 'vault' ? (
            <div className="forgeVault">
              {/* Slot Filter Row: All + 5 gear slots */}
              <div className="forgeLnGrid" role="tablist" aria-label="กรองตามช่องยุทธภัณฑ์">
                <button
                  type="button"
                  className={slotFilter === 'all' ? 'on' : ''}
                  onClick={() => {
                    setSlotFilter('all');
                    setPage(0);
                  }}
                >
                  ทั้งหมด ({gearInv.length})
                </button>
                {GEAR_SLOTS.map((sl) => (
                  <button
                    key={sl}
                    type="button"
                    className={slotFilter === sl ? 'on' : ''}
                    onClick={() => {
                      setSlotFilter(sl);
                      if (sl !== 'weapon') setLnFilter(null);
                      setPage(0);
                    }}
                  >
                    {GEAR_SLOT_ICON[sl]} {GEAR_SLOT_SHORT[sl]} (
                    {gearInv.filter((x) => x.slot === sl).length})
                  </button>
                ))}
              </div>

              {/* 1-row lineage filter when viewing All or Weapons */}
              {showLnFilter && (
                <div className="forgeLnGrid" role="tablist" aria-label="กรองอาวุธตามสายพลัง">
                  <button
                    type="button"
                    className={lnFilter == null ? 'on' : ''}
                    onClick={() => {
                      setLnFilter(null);
                      setPage(0);
                    }}
                  >
                    ทุกสาย ({slotMatched.length})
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
                      {ln.i} {ln.n.replace('สาย', '')} (
                      {slotMatched.filter((x) => x.slot === 'weapon' && x.ln === idx).length})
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
                    disabled={!hasEquippableForTarget}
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
                    {targetD
                      ? `🎒 ใส่ชุดดีสุดให้ ${targetD.name || `#${targetEid}`}`
                      : '🎒 ใส่ชุดดีสุดทั้งสำนัก'}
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
                  <p>
                    {slotFilter !== 'all'
                      ? `ยังไม่มี${GEAR_SLOT_SHORT[slotFilter]}ในคลัง (ดรอปจากมอนสเตอร์และบอส)`
                      : showLnFilter && lnFilter != null
                      ? `ยังไม่มีอาวุธ${LN[lnFilter].n}ในคลัง`
                      : 'ยังมียุทธภัณฑ์สำรองในคลัง — ล่ามอนสเตอร์หรือสุ่มอาวุธเพื่อเก็บเข้าคลัง'}
                  </p>
                  <button type="button" className="btn sm" onClick={() => setTab('forge')}>
                    ไปหน้าสุ่มอาวุธ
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
                      const isSealed = Boolean(it.sealed);
                      const sealTier = it.sealTier ?? 'normal';
                      const rc = isSealed ? SEAL_TIER_COLOR[sealTier] : GEAR_RARITY_COLOR[it.rarity];
                      const isSel = inspectedItem?.id === it.id;
                      const score = gearScore(it);
                      const check = targetD ? canEquipGear(targetD, it) : { ok: true };
                      const curEq = targetD?.eq?.[it.slot];
                      const isUp =
                        !isSealed && targetD && check.ok && score > (curEq ? gearScore(curEq) : 0);
                      const itemEl = it.element ? FORGE_ELEMENT_MAP[it.element] : null;
                      const reqLn = it.slot === 'weapon' && it.ln != null && it.ln >= 0 ? LN[it.ln] : null;

                      return (
                        <button
                          key={it.id}
                          type="button"
                          className={`vaultSlot rarity-${it.rarity}${isSealed ? ' isSealedSlot' : ''}${
                            isSel ? ' isSelected' : ''
                          }${targetD && !check.ok ? ' isLocked' : ''}`}
                          style={{ '--rar-color': rc } as React.CSSProperties}
                          title={
                            isSealed
                              ? `${it.name} · รอเลือกเจ้าของ`
                              : `${it.name} · ${GEAR_SLOT_SHORT[it.slot]} · Lv.${it.lv || 1} · พลัง ${score}`
                          }
                          onClick={() => setSelectedItemId(it.id)}
                        >
                          <div className="vaultSlotTop">
                            <span className="vaultSlotCorner">
                              {reqLn ? reqLn.i : it.slot !== 'weapon' ? GEAR_SLOT_ICON[it.slot] : itemEl ? itemEl.glyph : ''}
                              {!isSealed ? ` Lv.${it.lv || 1}` : ''}
                            </span>
                            {targetD && !check.ok ? (
                              <span className="vaultSlotMark isLock">🔒</span>
                            ) : isSealed ? (
                              <span className="vaultSlotMark isSeal">🎴</span>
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
                            <span className="vaultSlotPower">
                              {isSealed ? 'ผนึก' : `💠${score}`}
                            </span>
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
            const allWeaponEntries = Object.entries(WEAPON_CATALOG).flatMap(([lnStr, list]) => {
              const lnIdx = Number(lnStr);
              const totalW = list.reduce((sum, w) => sum + (w.weight ?? 1), 0);
              return list.map((w) => {
                const inLineagePct = ((w.weight ?? 1) / Math.max(0.01, totalW)) * 100;
                const overallModelPct = (100 / 6) * ((w.weight ?? 1) / Math.max(0.01, totalW));
                const coinTierPct = overallModelPct * FORGE_RARITY_RATES.normal[catalogRarity];
                const essTierPct = overallModelPct * FORGE_RARITY_RATES.premium[catalogRarity];
                return { w, lnIdx, inLineagePct, overallModelPct, coinTierPct, essTierPct };
              });
            });

            const visibleWeapons =
              catalogLnFilter == null
                ? allWeaponEntries
                : allWeaponEntries.filter((x) => x.lnIdx === catalogLnFilter);

            return (
              <div className="forgeCatalogWrap">
                <div className="forgeCatalogTopBar">
                  <b>📖 อาวุธในสุ่ม &amp; อัตราออก (%)</b>
                  <button
                    type="button"
                    className="btn sec sm forgeMiniBtn"
                    onClick={() => setShowRates(false)}
                  >
                    ◀ กลับหน้าสุ่ม
                  </button>
                </div>
                {/* Summary Drop Rates */}
                <div className="forgeRateBoard">
                  <div className="forgeRateCol">
                    <div className="forgeRateHead">
                      🪙 ผนึกเหรียญ ({FORGE_COSTS.coin1.toLocaleString('en')} 🪙 /{' '}
                      {FORGE_COSTS.coin10.toLocaleString('en')} 🪙 ×10)
                    </div>
                    <div className="forgeRateLine">
                      {([0, 1, 2, 3] as const)
                        .filter((r) => FORGE_RARITY_RATES.normal[r] > 0)
                        .map((r) => (
                          <span key={r} className="forgeRateItem">
                            <b style={{ color: GEAR_RARITY_COLOR[r] }}>{GEAR_RARITY_NAME[r]}</b>{' '}
                            {Math.round(FORGE_RARITY_RATES.normal[r] * 100)}%
                          </span>
                        ))}
                    </div>
                  </div>
                  <div className="forgeRateCol">
                    <div className="forgeRateHead">
                      🔮 ผนึกแก่นอสูร ({FORGE_COSTS.ess1} 🔮 / {FORGE_COSTS.ess10} 🔮 ×10 · +2 การันตี)
                    </div>
                    <div className="forgeRateLine">
                      {([1, 2, 3] as const).map((r) => (
                        <span key={r} className="forgeRateItem">
                          <b style={{ color: GEAR_RARITY_COLOR[r] }}>{GEAR_RARITY_NAME[r]}</b>{' '}
                          {Math.round(FORGE_RARITY_RATES.premium[r] * 100)}%
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="forgeRateNote">
                    หอหลอมสุ่มเปิดเผยระดับ <b>ธรรมดา–เซียน</b> ทันทีตอนสุ่ม (ทั้ง 6 สายพลังเท่ากัน สายละ ~16.7% รวมหุ่นยนต์เก่าและเครื่องยิงสายช่าง) · สามารถกด <b>ปลุกและใส่อาวุธดีสุดอัตโนมัติ</b> หรือ <b>ขายชิ้นที่อ่อนกว่าในรอบนี้</b> ได้ทันที · ครบ <b>{FORGE_PITY_MAX}</b> การันตีระดับเซียน <b>100%</b>
                  </div>
                </div>

                {/* Lineage Filter Tabs */}
                <div className="forgeLnGrid" role="tablist" aria-label="เลือกดูอาวุธตามสาย">
                  <button
                    type="button"
                    className={catalogLnFilter == null ? 'on' : ''}
                    onClick={() => setCatalogLnFilter(null)}
                  >
                    ทุกสาย ({allWeaponEntries.length})
                  </button>
                  {LN.map((ln, idx) => (
                    <button
                      key={ln.n}
                      type="button"
                      className={catalogLnFilter === idx ? 'on' : ''}
                      onClick={() => setCatalogLnFilter(catalogLnFilter === idx ? null : idx)}
                    >
                      {ln.i} {ln.n.replace('สาย', '')}
                    </button>
                  ))}
                </div>

                {/* Weapon Catalog */}
                <div className="forgeCatalogSection">
                  <div className="forgeCatalogHead">
                    <div>
                      <b>🗡️ อาวุธประจำ 6 สายพลัง ({visibleWeapons.length} แบบ · เปลี่ยนท่าโจมตีพื้นฐานตามอาวุธ)</b>
                      <span>แต่ละสายมีโอกาสออก ~16.7% · อาวุธสวมได้เฉพาะศิษย์สายเดียวกัน</span>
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
                    {visibleWeapons.map(({ w, lnIdx, inLineagePct, overallModelPct, coinTierPct, essTierPct }) => {
                      const rc = GEAR_RARITY_COLOR[catalogRarity];
                      const atkProfile = WEAPON_COMBAT_PROFILES[w.style];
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
                                รวม <b>{fmtRatePct(overallModelPct)}</b>
                              </span>
                              <span>·</span>
                              <span>
                                ระดับ{GEAR_RARITY_NAME[catalogRarity]}: 🪙 <b>{fmtRatePct(coinTierPct)}</b> / 🔮{' '}
                                <b>{fmtRatePct(essTierPct)}</b>
                              </span>
                            </div>
                            <div className="forgeCatalogMeta">
                              {atkProfile
                                ? `ตีปกติ: ${atkProfile.label} (${atkProfile.normalDesc}) · ชาร์จ ${getWeaponChargeThreshold(w.ln)} ที: ${atkProfile.specialAttack.icon} ${atkProfile.specialAttack.name} (${atkProfile.specialAttack.desc}) · `
                                : ''}
                              4 ขั้น: {w.names.join(' → ')}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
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

      {showResultModal && recentPull.length > 0 && (() => {
        const focusedItem =
          recentPull.find((it) => it.id === focusedResultId) ?? recentPull[0];
        const focusedSealed = Boolean(focusedItem.sealed);
        const focusedSealTier = focusedItem.sealTier ?? 'normal';
        const focusedRc = focusedSealed
          ? SEAL_TIER_COLOR[focusedSealTier]
          : GEAR_RARITY_COLOR[focusedItem.rarity];
        const focusedLn = focusedItem.ln != null ? LN[focusedItem.ln] : null;
        const focusedEl = focusedItem.element ? FORGE_ELEMENT_MAP[focusedItem.element] : null;
        const focusedAtk = focusedItem.style ? WEAPON_COMBAT_PROFILES[focusedItem.style] : null;
        const focusedScore = gearScore(focusedItem);
        const pullIds = recentPull.map((x) => x.id);
        const weakerIds = engine.sect.getWeakerPullItemIds(pullIds);
        const weakerIdSet = new Set(weakerIds);
        const weakerVal = recentPull
          .filter((x) => weakerIdSet.has(x.id))
          .reduce((sum, x) => sum + engine.sect.getGearSellCoins(x), 0);
        const pityCount = recentPull.filter((x) => x.sealed && x.sealTier === 'pity').length;
        const essCount = recentPull.filter((x) => x.sealed && x.sealTier === 'essence').length;
        const normCount = recentPull.filter(
          (x) => x.sealed && (!x.sealTier || x.sealTier === 'normal'),
        ).length;
        const awakenedCounts = ([3, 2, 1, 0] as const)
          .map((rar) => ({
            rar,
            count: recentPull.filter((x) => !x.sealed && x.rarity === rar).length,
          }))
          .filter((x) => x.count > 0);
        const summaryBadges: Array<{ label: string; color: string }> = [
          ...(pityCount > 0
            ? [{ label: `ผนึกเซียน 100% ×${pityCount}`, color: SEAL_TIER_COLOR.pity }]
            : []),
          ...(essCount > 0
            ? [{ label: `ผนึกแก่นอสูร ×${essCount}`, color: SEAL_TIER_COLOR.essence }]
            : []),
          ...(normCount > 0
            ? [{ label: `ผนึกชะตา ×${normCount}`, color: SEAL_TIER_COLOR.normal }]
            : []),
          ...awakenedCounts.map((t) => ({
            label: `${GEAR_RARITY_NAME[t.rar]} ×${t.count}`,
            color: GEAR_RARITY_COLOR[t.rar],
          })),
        ];

        return (
          <div
            className="forgeResultBackdrop"
            onClick={(e) => {
              e.stopPropagation();
              setShowResultModal(false);
            }}
          >
            <div
              className="forgeResultModal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="forgeResultHead">
                <div className="forgeResultHeadTop">
                  <div className="forgeResultTitleWrap">
                    <div className="forgeResultTitleLine">
                      <h3>🃏 ผลสุ่มศาสตรา ({recentPull.length} ชิ้น)</h3>
                      <div className="forgeResultBalances">
                        <span>🪙 {gems.toLocaleString('en')}</span>
                        <span aria-hidden="true">·</span>
                        <span>🔮 {ess.toLocaleString('en')}</span>
                      </div>
                    </div>
                    <div className="forgeResultSummary">
                      {targetD && (
                        <>
                          <span>เป้าหมาย: {targetD.name || `#${targetEid}`}</span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      {summaryBadges.map((b, idx) => (
                        <span key={b.label}>
                          {idx > 0 && <span aria-hidden="true"> · </span>}
                          <b style={{ color: b.color }}>{b.label}</b>
                        </span>
                      ))}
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

                {((eliteList.length > 0 && gearInv.length > 0) || weakerIds.length > 0) && (
                  <div className="forgeResultHeadActs">
                    {eliteList.length > 0 && gearInv.length > 0 && (
                      <button
                        type="button"
                        className="forgeClearBtn isAccent"
                        title="สวมอาวุธที่ดีที่สุดจากคลังให้ศิษย์ที่เข้าคู่กันอัตโนมัติ"
                        onClick={() => {
                          engine.autoAwakenAndEquipPull(targetV ? selectedVsIdx : null);
                          const eqIds = new Set<string>();
                          for (const v of engine.sect.el_()) {
                            if (v.sx?.eq?.weapon) eqIds.add(v.sx.eq.weapon.id);
                          }
                          setHandledIds((prev) => {
                            const next = { ...prev };
                            for (const it of recentPull) {
                              if (eqIds.has(it.id)) next[it.id] = 'equipped';
                            }
                            return next;
                          });
                          onRefresh();
                        }}
                      >
                        🎒 ใส่อาวุธดีสุดอัตโนมัติ
                      </button>
                    )}
                    {weakerIds.length > 0 && (
                      <button
                        type="button"
                        className="forgeClearBtn isSalvage"
                        title="ขายอาวุธจากรอบนี้ที่อ่อนกว่าชิ้นที่ศิษย์ถืออยู่หรือซ้ำที่อ่อนกว่า"
                        onClick={() => {
                          const res = engine.salvageWeakerPull(pullIds);
                          if (res.count > 0) {
                            setHandledIds((prev) => {
                              const next = { ...prev };
                              for (const id of weakerIds) {
                                if (!next[id]) next[id] = 'salvaged';
                              }
                              return next;
                            });
                            onRefresh();
                          }
                        }}
                      >
                        ♻️ ขายชิ้นที่อ่อนกว่า ({weakerIds.length}) +{weakerVal}🪙
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="forgeResultBody">
                <div
                  className={`relicCardSpread${
                    recentPull.length === 1 ? ' isSingle' : ''
                  }`}
                >
                  {recentPull.map((it, idx) =>
                    renderTarotCard(it, idx, it.id === focusedItem.id),
                  )}
                </div>

                <div
                  className="relicSpotlight"
                  style={{ '--rar-color': focusedRc } as React.CSSProperties}
                >
                  <div className="relicSpotlightMain">
                    <GearArtwork
                      item={focusedItem}
                      slot={focusedItem.slot}
                      className="isSpotlightArt"
                    />
                    <div className="relicSpotlightInfo">
                      <div className="relicSpotlightTitleRow">
                        <b style={{ color: focusedRc }}>{focusedItem.name}</b>
                        <span style={{ color: focusedRc }}>
                          {focusedSealed
                            ? `${SEAL_TIER_LABEL[focusedSealTier]} · รอลุ้นระดับตอนสวมใส่`
                            : `${GEAR_RARITY_NAME[focusedItem.rarity]} · Lv.${focusedItem.lv || 1} · พลัง ${focusedScore.toLocaleString('en')}`}
                        </span>
                      </div>
                      <div className="relicSpotlightMeta">
                        {focusedLn ? `${focusedLn.i} เฉพาะ${focusedLn.n}` : '🗡️ อาวุธประจำสาย'}
                        {focusedEl ? ` · ธาตุ${focusedEl.name} (${focusedEl.bonusText})` : ''}
                        {focusedAtk ? ` · ${focusedAtk.label} (ชาร์จ ${getWeaponChargeThreshold(focusedItem.ln ?? -1)} ที)` : ''}
                      </div>
                      <div className="relicSpotlightStats">
                        {focusedSealed
                          ? '🎴 ยังผนึกอยู่ — กดสวมใส่ให้ศิษย์เพื่อทำพิธีอาวุธเลือกเจ้าของ & ลุ้นระดับ [วิญญาณ / ล้ำค่า / เซียน]'
                          : formatGearStats(focusedItem.stats)}
                        {focusedAtk
                          ? ` · ตีปกติ: ${focusedAtk.normalDesc} · ${focusedAtk.specialAttack.icon} ${focusedAtk.specialAttack.name}: ${focusedAtk.specialAttack.desc}`
                          : ''}
                      </div>
                    </div>
                  </div>

                  {renderCardEquipBar(focusedItem, true)}
                </div>
              </div>

              <div className="forgeResultFoot">
                <button
                  type="button"
                  className={`btn sm forgeFootBtn${gems < FORGE_COSTS.coin1 ? ' isLow' : ''}`}
                  disabled={isForging}
                  onClick={() => handleForge('coin1')}
                >
                  🎲 สุ่ม ×1 · {FORGE_COSTS.coin1.toLocaleString('en')}🪙
                </button>
                <button
                  type="button"
                  className={`btn sm forgeFootBtn isFeatured${gems < FORGE_COSTS.coin10 ? ' isLow' : ''}`}
                  disabled={isForging}
                  onClick={() => handleForge('coin10')}
                >
                  🎲 สุ่ม ×10 · {FORGE_COSTS.coin10.toLocaleString('en')}🪙
                </button>
                <button
                  type="button"
                  className={`btn sm forgeFootBtn isImperial${ess < FORGE_COSTS.ess10 ? ' isLow' : ''}`}
                  disabled={isForging}
                  onClick={() => handleForge('ess10')}
                >
                  🔮 หลอม ×10 · {FORGE_COSTS.ess10}🔮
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

      {awakenData && (
        <WeaponAwakenModal data={awakenData} onClose={() => setAwakenData(null)} />
      )}
    </div>
  );
}
