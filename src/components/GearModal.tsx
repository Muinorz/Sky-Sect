import { useEffect, useRef, useState } from 'react';
import { LN } from '../game/constants';
import {
  FORGE_ELEMENTS,
  FORGE_ELEMENT_MAP,
  FORGE_PITY_MAX,
  GEAR_RARITY_COLOR,
  GEAR_RARITY_NAME,
  GEAR_RARITY_SEAL,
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
import type { ForgeElement, ForgeMold, GearItem, GearSlot } from '../types/game';

interface GearModalProps {
  engine: SkySectEngine;
  targetVsIdx: number | null;
  initialFilter: GearSlot | 'all';
  onClose: () => void;
  onRefresh: () => void;
}

type ModalTab = 'forge' | 'vault';

const VAULT_PAGE_SIZE = 6;
const FORGE_MOLDS: ForgeMold[] = ['all', ...GEAR_SLOTS];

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

        {/* Ambient elemental halo */}
        <circle cx="90" cy="86" r="78" fill="url(#forgeAuraGrad)" className="forgeHalo" />

        {/* Rotating ancient Bagua / Celestial seal ring */}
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
          {/* Eight Bagua trigram ticks */}
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <g key={deg} transform={`rotate(${deg} 90 90)`}>
              <line x1="85" y1="19" x2="95" y2="19" stroke="#e4bf6f" strokeOpacity="0.65" strokeWidth="1.4" />
              <line x1="86" y1="22.5" x2="89" y2="22.5" stroke="#e4bf6f" strokeOpacity="0.45" strokeWidth="1.2" />
              <line x1="91" y1="22.5" x2="94" y2="22.5" stroke="#e4bf6f" strokeOpacity="0.45" strokeWidth="1.2" />
            </g>
          ))}
        </g>

        {/* Rising spirit embers */}
        <g className="forgeEmbers">
          <circle cx="67" cy="60" r="2.2" fill={flameCore} className="forgeEmber e1" />
          <circle cx="112" cy="54" r="1.9" fill={flamePrimary} className="forgeEmber e2" />
          <circle cx="80" cy="40" r="1.6" fill="#fff7d6" className="forgeEmber e3" />
          <circle cx="103" cy="44" r="2.1" fill={flameCore} className="forgeEmber e4" />
        </g>

        {/* Spirit Flame Crown */}
        <g className="forgeFlameGroup">
          <path
            d="M64 84 C58 64 72 48 90 28 C108 48 122 64 116 84 C109 94 71 94 64 84 Z"
            fill="url(#flameOuterGrad)"
          />
          <path
            d="M75 84 C72 70 81 58 90 44 C99 58 108 70 105 84 C100 90 80 90 75 84 Z"
            fill="url(#flameInnerGrad)"
          />
          {/* Floating elemental character inside the flame */}
          <text
            x="90"
            y="74"
            textAnchor="middle"
            className="forgeFlameGlyph"
            fill="#2b1404"
          >
            {el.glyph}
          </text>
        </g>

        {/* Stone Altar Shadow Base */}
        <ellipse cx="90" cy="154" rx="52" ry="8" fill="rgba(12, 6, 2, 0.72)" />
        <ellipse
          cx="90"
          cy="152"
          rx="45"
          ry="5.5"
          fill="none"
          stroke={flamePrimary}
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />

        {/* Tripod Bronze Legs (สามขาเตาสำริด) */}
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

        {/* Twin Ritual Ears (หูเตาโบราณ) */}
        <path
          d="M52 88 C36 86 35 66 50 67 C56 67 57 74 55 81"
          fill="none"
          stroke="url(#bronzeRimGrad)"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M128 88 C144 86 145 66 130 67 C124 67 123 74 125 81"
          fill="none"
          stroke="url(#bronzeRimGrad)"
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Main Bronze Ding Crucible Body */}
        <path
          d="M50 86 C48 118 65 135 90 135 C115 135 132 118 130 86 Z"
          fill="url(#bronzeBodyGrad)"
          stroke="#d7ae5a"
          strokeWidth="1.6"
        />

        {/* Engraved Ancient Cloud-Scroll Band */}
        <path
          d="M54 102 Q90 111 126 102"
          fill="none"
          stroke="#e4be6d"
          strokeOpacity="0.65"
          strokeWidth="1.2"
        />
        <path
          d="M56 112 Q90 121 124 112"
          fill="none"
          stroke="#e4be6d"
          strokeOpacity="0.45"
          strokeWidth="1.1"
        />
        {/* Glowing Elemental Core Medallion on Cauldron Belly */}
        <circle
          cx="90"
          cy="112"
          r="9"
          fill="#241307"
          stroke="#e4be6d"
          strokeWidth="1.4"
        />
        <circle
          cx="90"
          cy="112"
          r="5"
          fill={flamePrimary}
          className="forgeBellyGem"
        />

        {/* Crucible Lip Rim */}
        <ellipse
          cx="90"
          cy="86"
          rx="42"
          ry="7.5"
          fill="#201005"
          stroke="url(#bronzeRimGrad)"
          strokeWidth="3.2"
        />
        <ellipse
          cx="90"
          cy="86"
          rx="34"
          ry="4.2"
          fill={flamePrimary}
          fillOpacity="0.45"
        />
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
  const [selectedVsIdx, setSelectedVsIdx] = useState<number | null>(targetVsIdx);
  const [assignCardId, setAssignCardId] = useState<string | null>(null);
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
  const activeEl = FORGE_ELEMENT_MAP[forge.element] ?? FORGE_ELEMENTS[0];
  const inv = (st.eqInv || []).slice().sort((a, b) => gearScore(b) - gearScore(a));
  const invIdSet = new Set(inv.map((x) => x.id));
  const filtered = filter === 'all' ? inv : inv.filter((it) => it.slot === filter);
  const totalPages = Math.max(1, Math.ceil(filtered.length / VAULT_PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pagedItems = filtered.slice(safePage * VAULT_PAGE_SIZE, (safePage + 1) * VAULT_PAGE_SIZE);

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

  const gems = Math.floor(engine.gems);
  const ess = Math.floor(st.es);
  const pityLeft = Math.max(1, FORGE_PITY_MAX - forge.pity);
  const pityReady = pityLeft <= 1;
  const commonCount = inv.filter((x) => x.rarity === 0).length;

  const handleForge = (mode: 'coin1' | 'coin5' | 'ess1') => {
    if (isForging) return;
    // Quick pre-check so insufficient currency gives immediate toast without fake animation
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
    }, 310);
  };

  const handleSelectElement = (el: ForgeElement) => {
    engine.setForgeElement(el);
    onRefresh();
  };

  const handleSelectMold = (mold: ForgeMold) => {
    engine.setForgeMold(mold);
    onRefresh();
  };

  const handleSelectLineage = (ln: number | null) => {
    engine.setForgeLineage(ln);
    onRefresh();
  };

  const handleAlignTargetDisciple = () => {
    if (!targetD || targetD.ln < 0) return;
    engine.setForgeMold('weapon');
    engine.setForgeLineage(targetD.ln);
    setTab('forge');
    onRefresh();
  };

  const handleEquip = (itemId: string, overrideVsIdx?: number) => {
    const destVsIdx = overrideVsIdx ?? selectedVsIdx;
    if (destVsIdx == null) return;
    if (engine.equipGear(destVsIdx, itemId)) {
      setHandledIds((prev) => ({ ...prev, [itemId]: 'equipped' }));
      setAssignCardId((cur) => (cur === itemId ? null : cur));
      onRefresh();
    }
  };

  const handleSalvage = (itemId: string) => {
    const got = engine.salvageGear(itemId);
    if (got > 0) {
      setHandledIds((prev) => ({ ...prev, [itemId]: 'salvaged' }));
      engine.toast(`🔥 หลอมคืนศาสตราได้ +${got} 🪙`);
      onRefresh();
    }
  };

  const renderRelicCard = (it: GearItem, isReveal = false) => {
    const rc = GEAR_RARITY_COLOR[it.rarity];
    const check = targetD ? canEquipGear(targetD, it) : { ok: true };
    const reqLn = it.slot === 'weapon' && it.ln != null ? LN[it.ln] : null;
    const itemEl = it.element ? FORGE_ELEMENT_MAP[it.element] : null;
    const inInv = invIdSet.has(it.id);
    const handled = handledIds[it.id];

    const metaParts: string[] = [];
    if (reqLn) {
      metaParts.push(`เฉพาะ${reqLn.n}`);
    } else {
      metaParts.push(`${GEAR_SLOT_SHORT[it.slot]} · ทุกสาย`);
    }
    if (itemEl) {
      metaParts.push(`ธาตุ${itemEl.name}`);
    }

    return (
      <div
        key={it.id}
        className={`forgeRelicCard rarity-${it.rarity}${isReveal ? ' isReveal' : ''}${
          targetD && !check.ok && inInv ? ' isLocked' : ''
        }`}
        style={{ '--rar-color': rc } as React.CSSProperties}
      >
        <div className="forgeRelicTop">
          <div className="forgeRelicTitleWrap">
            <span className="forgeRelicIcon" aria-hidden="true">
              {it.icon}
              {itemEl && (
                <i
                  className="forgeRelicElMark"
                  style={{ color: itemEl.core, borderColor: itemEl.primary }}
                >
                  {itemEl.glyph}
                </i>
              )}
            </span>
            <div className="forgeRelicNameBlock">
              <b className="forgeRelicName" style={{ color: rc }}>
                {it.name}
              </b>
              <div className="forgeRelicMeta">{metaParts.join(' · ')}</div>
            </div>
          </div>
          <span className="forgeWaxSeal" style={{ color: rc, borderColor: rc }}>
            {GEAR_RARITY_SEAL[it.rarity]}
          </span>
        </div>

        <div className="forgeRelicBottom">
          <span className="forgeRelicStats">{formatGearStats(it.stats)}</span>
          <div className="forgeRelicBtns">
            {handled === 'equipped' ? (
              <span className="forgeRelicDone">สวมใส่แล้ว</span>
            ) : handled === 'salvaged' ? (
              <span className="forgeRelicDone isMuted">หลอมคืนแล้ว</span>
            ) : inInv ? (
              <>
                {targetD ? (
                  <button
                    type="button"
                    className="btn sm forgeMiniBtn"
                    disabled={!check.ok}
                    title={check.reason}
                    onClick={() => handleEquip(it.id)}
                  >
                    สวมใส่
                  </button>
                ) : (
                  <button
                    type="button"
                    className={`btn sm forgeMiniBtn${assignCardId === it.id ? ' sec' : ''}`}
                    onClick={() =>
                      setAssignCardId((cur) => (cur === it.id ? null : it.id))
                    }
                  >
                    {assignCardId === it.id ? 'ซ่อน' : '⚔️ ใส่ให้...'}
                  </button>
                )}
                <button
                  type="button"
                  className="btn sec sm forgeMiniBtn"
                  onClick={() => handleSalvage(it.id)}
                >
                  คืน +{gearSalvageValue(it)}🪙
                </button>
              </>
            ) : (
              <span className="forgeRelicDone isMuted">ไม่อยู่ในคลัง</span>
            )}
          </div>
        </div>

        {!targetD && inInv && assignCardId === it.id && (() => {
          const itemScore = gearScore(it);
          const eligible = eliteList
            .filter((x) => canEquipGear(x.d, it).ok)
            .sort((a, b) => {
              const aCur = a.d.eq?.[it.slot];
              const bCur = b.d.eq?.[it.slot];
              if (!aCur && bCur) return -1;
              if (aCur && !bCur) return 1;
              return (aCur ? gearScore(aCur) : 0) - (bCur ? gearScore(bCur) : 0);
            });
          return (
            <div className="forgeCardDrawer">
              {eligible.length === 0 ? (
                <div className="forgeCardDrawerEmpty">
                  {reqLn
                    ? `ยังไม่มีศิษย์${reqLn.n} (ต้องปลุกสาย Lv.10 ก่อน)`
                    : 'ยังไม่มีศิษย์เอกในสำนัก'}
                </div>
              ) : (
                eligible.map((x) => {
                  const cur = x.d.eq?.[it.slot];
                  const diff = itemScore - (cur ? gearScore(cur) : 0);
                  return (
                    <div key={x.vsIdx} className="forgeCardDrawerRow">
                      <span className="forgeDrawerWho">
                        {x.d.ln >= 0 ? LN[x.d.ln].i : '👤'}{' '}
                        <b>{x.d.name || `ศิษย์ #${x.eid}`}</b>
                      </span>
                      <span className="forgeDrawerCur">
                        {cur ? `${cur.icon} ${cur.name}` : 'ว่างอยู่'}
                        <em className={diff >= 0 ? 'forgeDiffPos' : 'forgeDiffNeg'}>
                          {' '}
                          ({diff >= 0 ? `+${diff}` : diff})
                        </em>
                      </span>
                      <button
                        type="button"
                        className="btn sm forgeMiniBtn"
                        onClick={() => handleEquip(it.id, x.vsIdx)}
                      >
                        ใส่เลย
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          );
        })()}
      </div>
    );
  };

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady cardForge" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead forgeHead">
          <div className="forgeTitleRow">
            <span className="forgeTitleRule" aria-hidden="true" />
            <h2>หอเตาหลอมศาสตรา</h2>
            <span className="forgeTitleRule" aria-hidden="true" />
          </div>

          <div className="forgeResBar">
            <span>
              🪙 <b>{gems.toLocaleString('en')}</b>
            </span>
            <span className="forgeDot">·</span>
            <span>
              🔮 แก่นอสูร <b>{ess.toLocaleString('en')}</b>
            </span>
            <span className="forgeDot">·</span>
            <span>
              คลัง <b>{inv.length}</b> ชิ้น
            </span>
          </div>

          {eliteList.length > 0 && (
            <div className="forgeAssignStrip">
              <div className="forgeAssignHead">
                <span>
                  🎯 ศิษย์เป้าหมาย:{' '}
                  {targetD ? (
                    <b>
                      {targetD.name || `#${targetEid}`} (
                      {targetD.ln >= 0 ? `${LN[targetD.ln].i} ${LN[targetD.ln].n}` : 'รอปลุกสาย'})
                    </b>
                  ) : (
                    <span className="forgeMutedNote">เลือกศิษย์เพื่อสวมใส่ทันที หรือกด &quot;ใส่ให้...&quot; บนอาวุธ</span>
                  )}
                </span>
                {targetD && targetD.ln >= 0 && (
                  <button
                    type="button"
                    className="forgeAlignBtn"
                    onClick={handleAlignTargetDisciple}
                  >
                    ตั้งแม่พิมพ์สายศิษย์
                  </button>
                )}
              </div>
              <div className="forgeAssignChips">
                <button
                  type="button"
                  className={`forgeAssignChip${selectedVsIdx == null ? ' on' : ''}`}
                  onClick={() => setSelectedVsIdx(null)}
                >
                  เลือกทีหลัง
                </button>
                {eliteList.map((x) => {
                  const isSel = selectedVsIdx === x.vsIdx;
                  const curW = x.d.eq?.weapon;
                  return (
                    <button
                      key={x.vsIdx}
                      type="button"
                      className={`forgeAssignChip${isSel ? ' on' : ''}`}
                      title={curW ? `อาวุธปัจจุบัน: ${curW.name}` : 'ยังไม่สวมอาวุธ'}
                      onClick={() => setSelectedVsIdx(isSel ? null : x.vsIdx)}
                    >
                      {x.d.ln >= 0 ? LN[x.d.ln].i : '👤'} {x.d.name || `#${x.eid}`}
                      {curW ? ` · ${curW.icon}` : ' · ว่าง'}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="forgeNavTabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'forge'}
              className={tab === 'forge' ? 'on' : ''}
              onClick={() => setTab('forge')}
            >
              🔥 เตาหลอมเบญจธาตุ
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'vault'}
              className={tab === 'vault' ? 'on' : ''}
              onClick={() => setTab('vault')}
            >
              ⚔️ คลังยุทธภัณฑ์ ({inv.length})
            </button>
          </div>
        </div>

        <div className="cardBody forgeBody">
          {tab === 'forge' ? (
            <div className="forgeWorkspace">
              {/* Hero Altar: Bronze Ding Cauldron + Heat Pity + Five-Element Fire + Clay Mold */}
              <div className="forgeAltarPanel">
                <div className="forgeCauldronCol">
                  <ForgeCauldronSvg
                    element={forge.element}
                    isForging={isForging}
                    pityReady={pityReady}
                  />
                  <div className="forgeCauldronCaption">
                    <b style={{ color: activeEl.core }}>
                      {isForging ? 'กำลังหลอมศาสตรา...' : activeEl.title}
                    </b>
                    <span>
                      เสริม {activeEl.bonusText}
                      {forge.mold !== 'all'
                        ? ` · แม่พิมพ์${GEAR_SLOT_SHORT[forge.mold]}`
                        : ' · หลอมทุกชนิด'}
                    </span>
                  </div>
                </div>

                <div className="forgeControlsCol">
                  {/* Furnace Heat / Pity Gauge */}
                  <div className={`forgeHeatBox${pityReady ? ' isReady' : ''}`}>
                    <div className="forgeHeatTop">
                      <span className="forgeLabel">ความร้อนเตาหลอม</span>
                      <span className="forgeHeatVal">
                        <b>{forge.pity}</b>/{FORGE_PITY_MAX} ·{' '}
                        {pityReady
                          ? 'ครั้งถัดไปการันตีระดับเซียน!'
                          : `อีก ${pityLeft} ครั้ง การันตีเซียน`}
                      </span>
                    </div>
                    <div className="forgeHeatPips" aria-label={`ความร้อนเตาหลอม ${forge.pity} จาก ${FORGE_PITY_MAX}`}>
                      {Array.from({ length: FORGE_PITY_MAX }).map((_, idx) => (
                        <span
                          key={idx}
                          className={`forgeHeatPip${idx < forge.pity ? ' on' : ''}`}
                          style={
                            idx < forge.pity
                              ? {
                                  backgroundColor: pityReady ? '#ffe27a' : activeEl.primary,
                                  boxShadow: `0 0 6px ${activeEl.glow}`,
                                }
                              : undefined
                          }
                        />
                      ))}
                    </div>
                  </div>

                  {/* Five-Element Spirit Fire Temper */}
                  <div className="forgeControlGroup">
                    <div className="forgeGroupHead">
                      <span className="forgeLabel">ปรุงไฟเบญจธาตุ</span>
                      <span className="forgeGroupHint">หล่อหลอมโบนัสเฉพาะธาตุ</span>
                    </div>
                    <div className="forgeElGrid">
                      {FORGE_ELEMENTS.map((el) => {
                        const selected = forge.element === el.id;
                        return (
                          <button
                            key={el.id}
                            type="button"
                            className={`forgeElBtn${selected ? ' on' : ''}`}
                            style={
                              {
                                '--el-primary': el.primary,
                                '--el-core': el.core,
                                '--el-glow': el.glow,
                              } as React.CSSProperties
                            }
                            onClick={() => handleSelectElement(el.id)}
                          >
                            <span className="forgeElGlyph">{el.glyph}</span>
                            <span className="forgeElName">{el.name}</span>
                            <span className="forgeElBonus">{el.bonusText}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Ancient Clay Mold (Slot Focus) */}
                  <div className="forgeControlGroup">
                    <div className="forgeGroupHead">
                      <span className="forgeLabel">แม่พิมพ์ดินเผา</span>
                      <span className="forgeGroupHint">
                        {forge.mold === 'all' ? 'โอกาสเท่ากันทุกชนิด' : 'เพิ่มโอกาสออกชนิดนี้ 72%'}
                      </span>
                    </div>
                    <div className="forgeMoldRow">
                      {FORGE_MOLDS.map((m) => (
                        <button
                          key={m}
                          type="button"
                          className={`forgeMoldBtn${forge.mold === m ? ' on' : ''}`}
                          onClick={() => handleSelectMold(m)}
                        >
                          {m === 'all' ? 'ทั้งหมด' : `${GEAR_SLOT_ICON[m]} ${GEAR_SLOT_SHORT[m]}`}
                        </button>
                      ))}
                    </div>

                    {forge.mold === 'weapon' && (
                      <div className="forgeLineageRow">
                        <button
                          type="button"
                          className={`forgeLnBtn${forge.lineageFocus == null ? ' on' : ''}`}
                          onClick={() => handleSelectLineage(null)}
                        >
                          ทุกสาย
                        </button>
                        {LN.map((ln, idx) => (
                          <button
                            key={ln.n}
                            type="button"
                            className={`forgeLnBtn${forge.lineageFocus === idx ? ' on' : ''}`}
                            onClick={() => handleSelectLineage(idx)}
                          >
                            {ln.i} {ln.n.replace('สาย', '')}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* 3 Ritual Forging Actions */}
              <div className="forgeRitualRow">
                <button
                  type="button"
                  className={`forgeRitualBtn${gems < 80 ? ' isLow' : ''}`}
                  disabled={isForging}
                  onClick={() => handleForge('coin1')}
                >
                  <span className="forgeRitualTitle">หลอมเดี่ยว ×1</span>
                  <span className="forgeRitualCost">80 🪙 · +1 ความร้อน</span>
                </button>

                <button
                  type="button"
                  className={`forgeRitualBtn isFeatured${gems < 360 ? ' isLow' : ''}`}
                  disabled={isForging}
                  onClick={() => handleForge('coin5')}
                >
                  <span className="forgeRitualTitle">หลอมต่อเนื่อง ×5</span>
                  <span className="forgeRitualCost">360 🪙 · +5 ความร้อน · ประหยัด 40</span>
                </button>

                <button
                  type="button"
                  className={`forgeRitualBtn isImperial${ess < 5 ? ' isLow' : ''}`}
                  disabled={isForging}
                  onClick={() => handleForge('ess1')}
                >
                  <span className="forgeRitualTitle">หลอมแก่นอสูร ×1</span>
                  <span className="forgeRitualCost">5 🔮 · +2 ความร้อน · วิญญาณ+</span>
                </button>
              </div>

              {/* Unveiled Relic Deck */}
              {recentPull.length > 0 && (
                <div className="forgeRevealSection">
                  <div className="forgeRevealHead">
                    <span>ศาสตราที่เพิ่งหลอมสำเร็จ ({recentPull.length} ชิ้น)</span>
                    <button
                      type="button"
                      className="forgeClearBtn"
                      onClick={() => setRecentPull([])}
                    >
                      เก็บเข้าคลัง
                    </button>
                  </div>
                  <div className={`forgeRelicGrid${recentPull.length === 1 ? ' isSingle' : ''}`}>
                    {recentPull.map((it) => renderRelicCard(it, true))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Tab 2: Armory Vault */
            <div className="forgeVault">
              <div className="forgeVaultBar">
                <div className="forgeVaultTabs">
                  <button
                    type="button"
                    className={filter === 'all' ? 'on' : ''}
                    onClick={() => {
                      setFilter('all');
                      setPage(0);
                    }}
                  >
                    ทั้งหมด ({inv.length})
                  </button>
                  {GEAR_SLOTS.map((sl) => (
                    <button
                      key={sl}
                      type="button"
                      className={filter === sl ? 'on' : ''}
                      onClick={() => {
                        setFilter(sl);
                        setPage(0);
                      }}
                    >
                      {GEAR_SLOT_ICON[sl]} {GEAR_SLOT_SHORT[sl]} (
                      {inv.filter((x) => x.slot === sl).length})
                    </button>
                  ))}
                </div>

                <div className="forgeVaultTools">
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
                  <button
                    type="button"
                    className="btn sm forgeMiniBtn"
                    disabled={inv.length === 0 || eliteList.length === 0}
                    onClick={() => {
                      engine.autoEquipAll();
                      setPage(0);
                      onRefresh();
                    }}
                  >
                    ⚡ จัดชุดทั้งสำนัก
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
                    หลอมคืนธรรมดา ({commonCount})
                  </button>
                </div>
              </div>

              {filtered.length === 0 ? (
                <div className="forgeVaultEmpty">
                  <p>ยังไม่มี{filter === 'all' ? 'ยุทธภัณฑ์ในคลัง' : GEAR_SLOT_LABEL[filter]}</p>
                  <button
                    type="button"
                    className="btn sm"
                    onClick={() => setTab('forge')}
                  >
                    ไปยังเตาหลอมเบญจธาตุ
                  </button>
                </div>
              ) : (
                <div className="forgeRelicGrid">
                  {pagedItems.map((it) => renderRelicCard(it, false))}
                </div>
              )}

              <div className="forgeRarityLegend">
                {GEAR_RARITY_NAME.map((name, idx) => (
                  <span key={name} style={{ color: GEAR_RARITY_COLOR[idx] }}>
                    {name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="cardFoot">
          <button type="button" className="btn sec sm" onClick={onClose}>
            ปิดหอเตาหลอม
          </button>
        </div>
      </div>
    </div>
  );
}
