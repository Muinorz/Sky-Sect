import { useEffect, useRef, useState } from 'react';
import { LN } from '../game/constants';
import {
  FORGE_ELEMENTS,
  FORGE_ELEMENT_MAP,
  FORGE_PITY_MAX,
  GEAR_RARITY_COLOR,
  GEAR_RARITY_NAME,
  GEAR_SLOTS,
  GEAR_SLOT_ICON,
  GEAR_SLOT_LABEL,
  GEAR_SLOT_SHORT,
  canEquipGear,
  formatGearStats,
  gearSalvageValue,
  gearScore,
} from '../game/gear';
import type { SkySectEngine } from '../game/engine';
import type { ForgeElement, GearItem, GearSlot } from '../types/game';

interface GearModalProps {
  engine: SkySectEngine;
  targetVsIdx: number | null;
  initialFilter: GearSlot | 'all';
  onClose: () => void;
  onRefresh: () => void;
}

type ModalTab = 'forge' | 'vault';

const VAULT_PAGE_SIZE = 10;

function ForgeCauldronSvg({
  element,
  isForging,
  pityReady,
}: {
  element: ForgeElement;
  isForging: boolean;
  pityReady: boolean;
}) {
  const el = FORGE_ELEMENT_MAP[element];
  const flamePrimary = pityReady ? '#ffe27a' : el.primary;
  const flameCore = pityReady ? '#fffbe0' : el.core;

  return (
    <div
      className={`forgeCauldronWrap${isForging ? ' isForging' : ''}${pityReady ? ' isPityReady' : ''}`}
      style={
        {
          '--el-primary': flamePrimary,
          '--el-core': flameCore,
          '--el-glow': pityReady ? 'rgba(255, 222, 108, 0.56)' : el.glow,
        } as React.CSSProperties
      }
      aria-hidden="true"
    >
      <svg viewBox="0 0 180 180" className="forgeCauldronSvg">
        <defs>
          <radialGradient id="forgeAuraGrad" cx="50%" cy="48%" r="50%">
            <stop offset="0%" stopColor={flameCore} stopOpacity="0.6" />
            <stop offset="42%" stopColor={flamePrimary} stopOpacity="0.28" />
            <stop offset="100%" stopColor={flamePrimary} stopOpacity="0" />
          </radialGradient>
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

        <circle cx="90" cy="86" r="78" fill="url(#forgeAuraGrad)" className="forgeHalo" />

        <g className="forgeSealRing">
          <circle
            cx="90"
            cy="90"
            r="74"
            fill="none"
            stroke="rgba(226, 188, 107, 0.34)"
            strokeWidth="1.2"
            strokeDasharray="6 4"
          />
          <circle
            cx="90"
            cy="90"
            r="65"
            fill="none"
            stroke={flamePrimary}
            strokeOpacity="0.32"
            strokeWidth="1"
          />
        </g>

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
  const [lnFilter, setLnFilter] = useState<number | null>(null);
  const [selectedVsIdx, setSelectedVsIdx] = useState<number | null>(targetVsIdx);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [pickByItem, setPickByItem] = useState<Record<string, number>>({});
  const [recentPull, setRecentPull] = useState<GearItem[]>([]);
  const [handledIds, setHandledIds] = useState<Record<string, 'equipped' | 'salvaged'>>({});
  const [isForging, setIsForging] = useState(false);
  const [page, setPage] = useState(0);
  const forgeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setSelectedVsIdx(targetVsIdx);
  }, [targetVsIdx]);

  useEffect(() => {
    return () => {
      if (forgeTimerRef.current != null) {
        window.clearTimeout(forgeTimerRef.current);
      }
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

    setIsForging(true);
    forgeTimerRef.current = window.setTimeout(() => {
      const res = engine.gachaPull(mode);
      setIsForging(false);
      if (res && res.length) {
        setRecentPull(res);
        setHandledIds({});
        setPage(0);
        onRefresh();
      }
    }, 240);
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

  const renderRevealCard = (it: GearItem) => {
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
        key={it.id}
        className={`forgeGearCard rarity-${it.rarity} isReveal${
          targetD && !check.ok && inInv ? ' isLocked' : ''
        }`}
        style={{ '--rar-color': rc } as React.CSSProperties}
      >
        <div className="forgeGearTop">
          <span className="forgeGearIcon" style={{ borderColor: rc }} aria-hidden="true">
            {it.icon}
          </span>
          <div className="forgeGearTitleCol">
            <div className="forgeGearNameRow">
              <b className="forgeGearName" style={{ color: rc }}>
                {it.name}
              </b>
              <span className="forgeGearRar" style={{ color: rc }}>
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
          <span className="vaultInspectIcon" style={{ borderColor: rc }} aria-hidden="true">
            {it.icon}
          </span>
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
          </div>
        </div>

        <div className="cardBody forgeBody">
          {tab === 'forge' ? (
            <div className="forgeSimpleWrap">
              <div className="forgeBanner">
                <ForgeCauldronSvg
                  element={displayEl}
                  isForging={isForging}
                  pityReady={pityReady}
                />

                <div className="forgeBannerInfo">
                  <div className="forgeBannerTitle">
                    {isForging ? 'กำลังหลอมสุ่มศาสตรา...' : 'เตาหลอมสุ่มรวมทุกชนิด'}
                  </div>
                  <div className="forgeBannerDesc">
                    สุ่มรวมอาวุธทุกสาย ชุดเกราะทุกชิ้น และธาตุเสริมพลังในครั้งเดียว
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
                เรตปกติ: ธรรมดา 50% · วิญญาณ 32% · ล้ำค่า 14% · เซียน 4% · เกราะใช้ได้ทุกสาย แต่อาวุธใช้เฉพาะสาย
              </div>

              {recentPull.length > 0 && (
                <div className="forgeRevealSection">
                  <div className="forgeRevealHead">
                    <span>
                      ของที่ได้ ({recentPull.length} ชิ้น)
                      {targetD ? ` · เป้าหมาย: ${targetD.name || `#${targetEid}`}` : ''}
                    </span>
                    <button
                      type="button"
                      className="forgeClearBtn"
                      onClick={() => setRecentPull([])}
                    >
                      ปิดผลสุ่ม
                    </button>
                  </div>
                  <div className={`forgeRelicGrid${recentPull.length === 1 ? ' isSingle' : ''}`}>
                    {recentPull.map((it) => renderRevealCard(it))}
                  </div>
                </div>
              )}
            </div>
          ) : (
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

                          <span className="vaultSlotIcon" aria-hidden="true">
                            {it.icon}
                          </span>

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
          )}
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
