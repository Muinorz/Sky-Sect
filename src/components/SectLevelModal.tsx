import { useEffect, useState } from 'react';
import appIconUrl from '../assets/images/sky_sect_app_icon_1797142729897.jpg';
import {
  LINEAGE_SCROLL_CRAFT_COST,
  RAW_RESOURCE_META,
  RECRUIT_COIN_COST,
  STORY,
  STORY_ORDER,
} from '../game/constants';
import type { ResourceAdjustKey, SkySectEngine } from '../game/engine';
import {
  getDailyAllClearBonus,
  getMonthlyAllClearBonus,
  getMsUntilNextDay,
  getMsUntilNextMonth,
  getMsUntilNextWeek,
  getWeeklyAllClearBonus,
  SECT_LEVEL_DEFS,
  SECT_MAX_LEVEL,
  type SectLevelDef,
} from '../game/sectLevel';
import type { RawResourceKey } from '../types/game';
import { toLightInk } from '../utils/hudHelpers';
import { CharacterPortrait } from './SectArtwork';

export type SectLevelTab = 'quests' | 'levels' | 'manage' | 'story';
export type SectQuestTab = 'daily' | 'weekly' | 'monthly' | 'commissions' | 'milestones';
export type SectLevelsView = 'roadmap' | 'villagers';
export type SectManageView = 'policy' | 'warehouse';

type FlatSectView = 'quests' | 'levels' | 'warehouse' | 'policy' | 'story';
type WarehouseSubTab = 'overview' | 'process' | 'merchant';

interface SectLevelModalProps {
  engine: SkySectEngine;
  initialTab?: SectLevelTab;
  initialQuestTab?: SectQuestTab;
  initialLevelsView?: SectLevelsView;
  initialManageView?: SectManageView;
  unreadStoryCount?: number;
  onClose: () => void;
  onRefresh: () => void;
}

const QUEST_PAGE_SIZE = 7;
const LEVEL_PAGE_SIZE = 6;

function mapInitialView(tab: SectLevelTab, manageView: SectManageView): FlatSectView {
  if (tab === 'manage') return manageView === 'warehouse' ? 'warehouse' : 'policy';
  return tab;
}

function fmtCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const hhmmss = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return d > 0 ? `${d}ว ${hhmmss}` : hhmmss;
}

interface LevelRewardToken {
  text: string;
  isKey?: boolean;
}

function getLevelRewardTokens(def: SectLevelDef): LevelRewardToken[] {
  const r = def.rewards;
  if (def.lv === 1) {
    return [
      { text: `👥 ศิษย์ ${r.maxDisciples}`, isKey: true },
      { text: `🪵 หุ่นฝึก ${r.trainingDummies}` },
    ];
  }
  const tokens: LevelRewardToken[] = [];
  if (r.islandExpandStage != null) tokens.push({ text: `🏝️ เกาะ ${r.islandExpandStage}/5`, isKey: true });
  if (r.discipleSlots > 0) tokens.push({ text: `👥 ศิษย์ ${r.maxDisciples}`, isKey: true });
  if (r.villagers > 0) tokens.push({ text: `🏡 ชาวบ้าน +${r.villagers}`, isKey: true });
  if (r.starStones > 0) tokens.push({ text: `🌟 +${r.starStones}` });
  if (r.gems > 0) tokens.push({ text: `🪙 +${r.gems.toLocaleString('en')}` });
  if (r.es > 0) tokens.push({ text: `🔮 +${r.es}` });
  const matTotal = r.wood + r.stone + r.dirt + r.water + r.food;
  if (matTotal > 0) tokens.push({ text: `📦 +${matTotal.toLocaleString('en')}` });
  return tokens;
}

function fmtLevelRewards(def: SectLevelDef): string {
  return getLevelRewardTokens(def)
    .map((t) => t.text)
    .join(' · ') || '—';
}

interface QuestRowProps {
  icon: string;
  title: string;
  desc: string;
  cur: number;
  target: number;
  rewardExp: number;
  rewardGems: number;
  rewardEs?: number;
  rewardTickets?: number;
  stepText?: string;
  isReady: boolean;
  isDone: boolean;
  actionLabel: string;
  actionDisabled: boolean;
  onAction: () => void;
}

function QuestRow({
  icon,
  title,
  desc,
  cur,
  target,
  rewardExp,
  rewardGems,
  rewardEs = 0,
  rewardTickets = 0,
  stepText,
  isReady,
  isDone,
  actionLabel,
  actionDisabled,
  onAction,
}: QuestRowProps) {
  const pct = Math.max(0, Math.min(100, Math.round((cur / Math.max(1, target)) * 100)));
  const tk = Math.max(0, Math.floor(rewardTickets));
  return (
    <div className={`smListItem${isDone ? ' isDone' : isReady ? ' isReady' : ''}`}>
      <div className="smListMain">
        <div className="smListTop">
          <span className="smListTitle">
            {icon} {title}
            {stepText && <span className="smMuted"> ({stepText})</span>}
          </span>
          <span className="smMuted">
            {cur.toLocaleString('en')}/{target.toLocaleString('en')}
          </span>
        </div>
        <div className="smListSub">{desc}</div>
        <div className="smBarGroup" style={{ marginTop: 1 }}>
          <div className="smProg">
            <i className={isReady || isDone ? 'isOk' : 'isWarn'} style={{ width: `${pct}%` }} />
          </div>
          <span className="smListSub" style={{ flexShrink: 0 }}>
            {tk > 0 ? `🎫+${tk} ` : ''}✨+{rewardExp.toLocaleString('en')} 🪙+
            {rewardGems.toLocaleString('en')}
            {rewardEs > 0 ? ` 🔮+${rewardEs}` : ''}
          </span>
        </div>
      </div>
      <div className="smListActs">
        <button
          type="button"
          className={`smBtn isXs${isReady ? ' isOk' : ''}`}
          disabled={actionDisabled}
          onClick={onAction}
        >
          {actionLabel}
        </button>
      </div>
    </div>
  );
}

function SectWarehouseView({
  engine,
  onRefresh,
}: {
  engine: SkySectEngine;
  onRefresh: () => void;
}) {
  const [whTab, setWhTab] = useState<WarehouseSubTab>('overview');
  const [selectedCatId, setSelectedCatId] = useState<string>('');
  const [sandboxOpen, setSandboxOpen] = useState(false);
  const [confirmCraftScrollOpen, setConfirmCraftScrollOpen] = useState(false);
  const [adjStep, setAdjStep] = useState<number>(100);

  const st = engine.sect.st;
  const ind = engine.getIndustryOverview();
  const cps = engine.sect.cps || 0;
  const stepLabel = adjStep >= 1000 ? `${adjStep / 1000}k` : `${adjStep}`;
  const activeCat =
    ind.categories.find((c) => c.id === selectedCatId) ?? ind.categories[0] ?? null;

  const basicRes: Array<{
    key: ResourceAdjustKey;
    icon: string;
    name: string;
    val: number;
    cap: number | null;
    readyText: string;
    barCls: string;
  }> = [
    ...ind.factories.map((f) => ({
      key: f.resourceKey as ResourceAdjustKey,
      icon: f.icon,
      name: f.resName,
      val: f.stock,
      cap: f.cap,
      readyText: `${f.readyCount}/${f.nodeCount}`,
      barCls: f.resourceKey === 'water' ? 'isSky' : f.resourceKey === 'wood' ? 'isOk' : 'isWarn',
    })),
    {
      key: 'food',
      icon: RAW_RESOURCE_META.food.icon,
      name: RAW_RESOURCE_META.food.name,
      val: ind.foodStock,
      cap: null,
      readyText: `${ind.farmCropReady}/${ind.farmCropTotal}`,
      barCls: 'isWarn',
    },
  ];

  const merchantStatus = ind.merchant.active
    ? ind.merchant.phase === 'browsing'
      ? `${ind.merchant.merchantName} เลือกซื้อ (${Math.max(1, Math.ceil(ind.merchant.phaseT))}วิ)`
      : ind.merchant.phase === 'leaving'
      ? `${ind.merchant.merchantName} กำลังกลับประตูมิติขอบเกาะ`
      : `${ind.merchant.merchantName} วาร์ปขอบเกาะกำลังเดินมาร้าน`
    : ind.totalStock > 0
    ? `พ่อค้ามาในอีก ${Math.max(1, Math.ceil(ind.merchant.nextVisitInSec))} วิ`
    : 'รอสินค้าวางแผง';

  const merchantBuyPct = ind.merchant.active
    ? ind.merchant.phase === 'browsing'
      ? Math.max(4, Math.min(100, Math.round(((6 - Math.max(0, ind.merchant.phaseT)) / 6) * 100)))
      : ind.merchant.phase === 'leaving'
      ? 100
      : 22
    : 0;

  return (
    <>
      <div className="smBar">
        <div className="smSeg" role="tablist" aria-label="หมวดคลัง">
          <button
            type="button"
            role="tab"
            aria-selected={whTab === 'overview'}
            className={whTab === 'overview' ? 'on' : ''}
            onClick={() => setWhTab('overview')}
          >
            สต็อก
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={whTab === 'process'}
            className={whTab === 'process' ? 'on' : ''}
            onClick={() => setWhTab('process')}
          >
            แปรรูป{ind.jobs.length > 0 ? ` (${ind.jobs.length})` : ''}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={whTab === 'merchant'}
            className={whTab === 'merchant' ? 'on' : ''}
            onClick={() => setWhTab('merchant')}
          >
            พ่อค้า
          </button>
        </div>
        <button type="button" className="smBtn isXs isInfoSoft" onClick={() => setSandboxOpen(true)}>
          ปรับ
        </button>
      </div>

      {whTab === 'overview' && (
        <>
          <div className="smTableWrap">
            <table className="smTable isTight" aria-label="สต็อกวัตถุดิบ">
              <colgroup>
                <col style={{ width: '32%' }} />
                <col style={{ width: '48%' }} />
                <col style={{ width: '20%' }} />
              </colgroup>
              <thead>
                <tr>
                  <th>วัตถุดิบ</th>
                  <th>จำนวน</th>
                  <th className="isR">พร้อมเก็บ</th>
                </tr>
              </thead>
              <tbody>
                {basicRes.map((r) => {
                  const pct = r.cap
                    ? Math.max(0, Math.min(100, Math.round((r.val / r.cap) * 100)))
                    : 0;
                  return (
                    <tr key={r.key}>
                      <td className="smListTitle">
                        {r.icon} {r.name}
                      </td>
                      <td>
                        <div className="smBarGroup">
                          <span style={{ minWidth: 58 }}>
                            {r.val.toLocaleString('en')}
                            {r.cap != null ? (
                              <span className="smMuted">/{r.cap.toLocaleString('en')}</span>
                            ) : null}
                          </span>
                          {r.cap != null && (
                            <div className="smProg">
                              <i className={r.barCls} style={{ width: `${pct}%` }} />
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="isR smMuted">{r.readyText}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="smStats is3">
            <div className="smStat">
              <span>🪙 เหรียญ</span>
              <b>{Math.floor(engine.gems).toLocaleString('en')}</b>
            </div>
            <div className="smStat">
              <span>🔮 แก่นอสูร</span>
              <b>{Math.floor(st.es).toLocaleString('en')}</b>
            </div>
            <div className="smStat">
              <span>📜 ยันต์เปลี่ยนสาย</span>
              <div className="smBarGroup" style={{ justifyContent: 'center' }}>
                <b>{engine.sect.getLineageScrolls().toLocaleString('en')}</b>
                <button
                  type="button"
                  className="smChipBtn isOk"
                  disabled={
                    engine.gems < LINEAGE_SCROLL_CRAFT_COST.gems ||
                    st.es < LINEAGE_SCROLL_CRAFT_COST.es
                  }
                  title={`แลก ${LINEAGE_SCROLL_CRAFT_COST.gems}🪙 + ${LINEAGE_SCROLL_CRAFT_COST.es}🔮`}
                  onClick={() => setConfirmCraftScrollOpen(true)}
                >
                  +1
                </button>
              </div>
            </div>
          </div>

          <div className="smNote">
            คลัง Lv.{ind.whLv} ({ind.maxSlots} ช่อง) · แปลงผัก +{cps.toFixed(1)}🪙/วิ · วางขาย{' '}
            {ind.totalStock} ชิ้น (+{ind.mktBonusPct}%)
          </div>
        </>
      )}

      {whTab === 'process' && (
        <>
          <div className="smBar">
            <span className="smMuted">
              ช่องงาน {ind.jobs.length}/{ind.maxSlots} · ชาวบ้าน {ind.activeWorkerCount}
            </span>
            <button
              type="button"
              className={`smBtn isXs${ind.autoProcess ? ' isOk' : ''}`}
              onClick={() => {
                engine.toggleIndustryAuto();
                onRefresh();
              }}
            >
              อัตโนมัติ: {ind.autoProcess ? 'เปิด' : 'ปิด'}
            </button>
          </div>

          {ind.jobs.length > 0 && (
            <div className="smSlotGrid">
              {ind.jobs.map((job) => (
                <div key={job.slotIdx} className="smSlotCard">
                  <div className="smListTop">
                    <span className="smListTitle">
                      {job.icon} {job.name}
                    </span>
                    <button
                      type="button"
                      className="smChipBtn isDanger"
                      title="ยกเลิกและคืนวัตถุดิบ"
                      onClick={() => {
                        engine.cancelProcessingJob(job.slotIdx);
                        onRefresh();
                      }}
                    >
                      {Math.max(1, Math.ceil(job.remSec))}วิ ✕
                    </button>
                  </div>
                  <div className="smProg">
                    <i className="isWarn" style={{ width: `${job.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {ind.manualQueue.length > 0 && (
            <div className="smChipRow">
              <span className="smMuted">คิว:</span>
              {ind.manualQueue.map((q) => (
                <button
                  key={`${q.recipeId}-${q.idx}`}
                  type="button"
                  className="smChipBtn"
                  onClick={() => {
                    engine.removeManualQueueAt(q.idx);
                    onRefresh();
                  }}
                >
                  {q.icon} {q.name} ✕
                </button>
              ))}
            </div>
          )}

          <div className="smSeg isFull" role="tablist" aria-label="หมวดสินค้า 5 หมวด">
            {ind.categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                title={cat.name}
                aria-label={cat.name}
                aria-selected={activeCat?.id === cat.id}
                className={activeCat?.id === cat.id ? 'on' : ''}
                onClick={() => setSelectedCatId(cat.id)}
              >
                {cat.icon} {cat.totalStock}
              </button>
            ))}
          </div>

          {activeCat && (
            <>
              <div className="smBar">
                <span className="smListTitle">
                  {activeCat.icon} {activeCat.name}{' '}
                  <span className="smMuted">
                    {activeCat.totalStock}/{activeCat.cap}
                  </span>
                </span>
                <button
                  type="button"
                  className={`smBtn isXs${activeCat.enabled ? ' isOk' : ''}`}
                  onClick={() => {
                    engine.toggleShopCategory(activeCat.id);
                    onRefresh();
                  }}
                >
                  {activeCat.enabled ? 'เติมอัตโนมัติ' : 'พักหมวด'}
                </button>
              </div>

              <div className="smTableWrap">
                <table className="smTable isTight" aria-label={`สินค้าหมวด${activeCat.name}`}>
                  <colgroup>
                    <col style={{ width: '34%' }} />
                    <col style={{ width: '26%' }} />
                    <col style={{ width: '13%' }} />
                    <col style={{ width: '10%' }} />
                    <col style={{ width: '17%' }} />
                  </colgroup>
                  <thead>
                    <tr>
                      <th>สินค้า</th>
                      <th>วัตถุดิบ</th>
                      <th className="isR">ราคา</th>
                      <th className="isC">คลัง</th>
                      <th className="isR">ผลิต</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeCat.recipes.map((rec) => (
                      <tr key={rec.id} className={rec.locked ? 'isDim' : ''}>
                        <td className="smListTitle" title={rec.name}>
                          {rec.icon} {rec.name}
                        </td>
                        <td className="smMuted">
                          {(Object.entries(rec.inputs) as [RawResourceKey, number][])
                            .map(([rk, amt]) => `${RAW_RESOURCE_META[rk].icon}${amt}`)
                            .join(' ')}
                        </td>
                        <td className="isR smAccent">🪙{rec.unitSellPrice}</td>
                        <td className="isC">{rec.stock}</td>
                        <td className="isR">
                          {rec.locked ? (
                            <span className="smMuted">Lv.{rec.minWarehouseLv}</span>
                          ) : (
                            <button
                              type="button"
                              className="smChipBtn isInfo"
                              onClick={() => {
                                engine.queueProcessingRecipe(rec.id);
                                onRefresh();
                              }}
                            >
                              +ทำ
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}

      {whTab === 'merchant' && (
        <>
          <div className="smBox">
            <div className="smRow">
              <span className="smListTitle">🧳 {merchantStatus}</span>
              <span className="smMeta">
                ขาย {ind.totalSoldItems.toLocaleString('en')} · 🪙
                {ind.totalSoldCoins.toLocaleString('en')}
              </span>
            </div>
            {ind.merchant.active && (
              <div className="smProg isMd">
                <div className="smProgFill isWarn" style={{ width: `${merchantBuyPct}%` }} />
              </div>
            )}
          </div>

          {ind.merchant.history.length === 0 ? (
            <div className="smEmpty">ยังไม่มีประวัติพ่อค้ามาซื้อสินค้า</div>
          ) : (
            <div className="smList">
              {ind.merchant.history.slice(0, 5).map((rec) => (
                <div key={rec.id} className="smListItem">
                  <div className="smListMain">
                    <div className="smListTop">
                      <span className="smListTitle">{rec.merchantName}</span>
                      <span className="smOk">
                        {rec.totalQty} ชิ้น · +🪙{rec.totalCoins.toLocaleString('en')}
                      </span>
                    </div>
                    <div className="smListSub">
                      {rec.items.map((it) => `${it.icon}${it.name}×${it.qty}`).join(' · ')}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {sandboxOpen && (
        <div className="smSheetBackdrop" onClick={() => setSandboxOpen(false)}>
          <div className="smSheet" onClick={(e) => e.stopPropagation()}>
            <div className="smHead">
              <div className="smHeadRow">
                <h3 className="smTitle">ปรับทรัพยากร</h3>
                <button
                  type="button"
                  className="smClose"
                  aria-label="ปิด"
                  onClick={() => setSandboxOpen(false)}
                >
                  ✕
                </button>
              </div>
            </div>
            <div className="smBody">
              <div className="smSeg isFull">
                {[10, 100, 1000, 10000].map((v) => (
                  <button
                    key={v}
                    type="button"
                    className={adjStep === v ? 'on' : ''}
                    onClick={() => setAdjStep(v)}
                  >
                    ±{v >= 1000 ? `${v / 1000}k` : v}
                  </button>
                ))}
              </div>
              <div className="smList">
                {[
                  ...basicRes.map((r) => ({ key: r.key, icon: r.icon, name: r.name, val: r.val })),
                  { key: 'gems' as ResourceAdjustKey, icon: '🪙', name: 'เหรียญ', val: Math.floor(engine.gems) },
                  { key: 'es' as ResourceAdjustKey, icon: '🔮', name: 'แก่นอสูร', val: Math.floor(st.es) },
                  { key: 'lineageScrolls' as ResourceAdjustKey, icon: '📜', name: 'ยันต์เปลี่ยนสาย', val: engine.sect.getLineageScrolls() },
                ].map((item) => (
                  <div key={item.key} className="smListItem">
                    <span className="smListTitle">
                      {item.icon} {item.name}
                    </span>
                    <div className="smListActs">
                      <span className="smMeta" style={{ minWidth: 48, textAlign: 'right' }}>
                        {item.val.toLocaleString('en')}
                      </span>
                      <button
                        type="button"
                        className="smBtn isXs isDanger"
                        disabled={item.val <= 0}
                        onClick={() => {
                          engine.adjustResource(item.key, -adjStep);
                          onRefresh();
                        }}
                      >
                        −{stepLabel}
                      </button>
                      <button
                        type="button"
                        className="smBtn isXs isOk"
                        onClick={() => {
                          engine.adjustResource(item.key, adjStep);
                          onRefresh();
                        }}
                      >
                        +{stepLabel}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="smFoot">
              <button
                type="button"
                className="smBtn isDanger"
                onClick={() => {
                  engine.adjustAllResources(-adjStep);
                  onRefresh();
                }}
              >
                −ทั้งหมด
              </button>
              <button
                type="button"
                className="smBtn isOk"
                onClick={() => {
                  engine.adjustAllResources(adjStep);
                  onRefresh();
                }}
              >
                +ทั้งหมด
              </button>
              <button type="button" className="smBtn" onClick={() => setSandboxOpen(false)}>
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmCraftScrollOpen && (() => {
        const curGems = Math.floor(engine.gems);
        const curEs = Math.floor(st.es);
        const curScrolls = engine.sect.getLineageScrolls();
        const canConfirm =
          curGems >= LINEAGE_SCROLL_CRAFT_COST.gems && curEs >= LINEAGE_SCROLL_CRAFT_COST.es;
        return (
          <div className="smSheetBackdrop" onClick={() => setConfirmCraftScrollOpen(false)}>
            <div className="smSheet" onClick={(e) => e.stopPropagation()}>
              <div className="smHead">
                <div className="smHeadRow">
                  <h3 className="smTitle">📜 ยืนยันแลกยันต์เปลี่ยนสาย</h3>
                  <button
                    type="button"
                    className="smClose"
                    aria-label="ปิด"
                    onClick={() => setConfirmCraftScrollOpen(false)}
                  >
                    ✕
                  </button>
                </div>
              </div>
              <div className="smBody">
                <div className="smBox isReady isRow">
                  <div className="smListMain">
                    <div className="smListTitle">📜 ยันต์เปลี่ยนสาย ×1</div>
                    <div className="smListSub">
                      มีอยู่ {curScrolls.toLocaleString('en')} → {(curScrolls + 1).toLocaleString('en')} ใบ (ใช้เปลี่ยนสายศิษย์ที่เคยเลือกสายแล้ว)
                    </div>
                  </div>
                </div>
                <div className="smStats is2">
                  <div className="smStat">
                    <span>🪙 ใช้เหรียญ</span>
                    <b className={curGems >= LINEAGE_SCROLL_CRAFT_COST.gems ? 'smOk' : 'smLack'}>
                      {LINEAGE_SCROLL_CRAFT_COST.gems.toLocaleString('en')} (เหลือ{' '}
                      {Math.max(0, curGems - LINEAGE_SCROLL_CRAFT_COST.gems).toLocaleString('en')})
                    </b>
                  </div>
                  <div className="smStat">
                    <span>🔮 ใช้แก่นอสูร</span>
                    <b className={curEs >= LINEAGE_SCROLL_CRAFT_COST.es ? 'smOk' : 'smLack'}>
                      {LINEAGE_SCROLL_CRAFT_COST.es.toLocaleString('en')} (เหลือ{' '}
                      {Math.max(0, curEs - LINEAGE_SCROLL_CRAFT_COST.es).toLocaleString('en')})
                    </b>
                  </div>
                </div>
              </div>
              <div className="smFoot">
                <button
                  type="button"
                  className="smBtn"
                  onClick={() => setConfirmCraftScrollOpen(false)}
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  className="smBtn isPri"
                  disabled={!canConfirm}
                  onClick={() => {
                    if (engine.craftLineageScroll()) onRefresh();
                    setConfirmCraftScrollOpen(false);
                  }}
                >
                  ✓ ยืนยันแลก
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
}

export function SectLevelModal({
  engine,
  initialTab = 'quests',
  initialQuestTab = 'daily',
  initialLevelsView = 'roadmap',
  initialManageView = 'policy',
  unreadStoryCount = 0,
  onClose,
  onRefresh,
}: SectLevelModalProps) {
  const [view, setView] = useState<FlatSectView>(() => mapInitialView(initialTab, initialManageView));
  const [questTab, setQuestTab] = useState<SectQuestTab>(initialQuestTab);
  const [questPage, setQuestPage] = useState(0);
  const [levelsView, setLevelsView] = useState<SectLevelsView>(initialLevelsView);
  const [levelPage, setLevelPage] = useState(() => {
    const sl0 = engine.sect.getSectLevelState();
    const curLv0 = engine.sect.getSectLevelBuffs().lv;
    const unclaimed0 = SECT_LEVEL_DEFS.find(
      (def) => def.lv >= 2 && def.lv <= curLv0 && !sl0.claimedLevels.includes(def.lv)
    )?.lv;
    return Math.floor(((unclaimed0 ?? curLv0) - 1) / LEVEL_PAGE_SIZE);
  });
  const [storyPage, setStoryPage] = useState(() =>
    Math.max(0, engine.getUnlockedStoryKeys().length - 1)
  );

  useEffect(() => {
    setView(mapInitialView(initialTab, initialManageView));
  }, [initialTab, initialManageView]);

  useEffect(() => {
    setQuestTab(initialQuestTab);
  }, [initialQuestTab]);

  useEffect(() => {
    setLevelsView(initialLevelsView);
  }, [initialLevelsView]);

  useEffect(() => {
    setQuestPage(0);
  }, [questTab]);

  useEffect(() => {
    if (view === 'story') {
      engine.markStoriesRead();
    }
  }, [view, engine]);

  const sl = engine.sect.getSectLevelState();
  const buffs = engine.sect.getSectLevelBuffs();
  const prosperity = engine.sect.getProsperityInfo();
  const daily = engine.sect.getSectDailyState();
  const weekly = engine.sect.getSectWeeklyState();
  const monthly = engine.sect.getSectMonthlyState();
  const milestones = engine.sect.getSectMilestones();
  const villagers = engine.sect.getSectVillagers();
  const sectCP = Math.round(engine.sect.sectCP());
  const st = engine.sect.st;

  const unlockedKeys = engine.getUnlockedStoryKeys();
  const totalChapters = unlockedKeys.length;
  const safeStoryPage = totalChapters > 0 ? Math.max(0, Math.min(storyPage, totalChapters - 1)) : 0;
  const currentStoryKey = unlockedKeys[safeStoryPage];
  const currentStoryEntry = currentStoryKey !== undefined ? STORY[currentStoryKey] : null;

  const expPct =
    buffs.lv >= SECT_MAX_LEVEL
      ? 100
      : Math.max(0, Math.min(100, Math.round((buffs.exp / Math.max(1, buffs.need)) * 100)));

  const getMetrics = (quests: typeof daily.quests, bonusClaimed: boolean) => {
    const readyCount = quests.filter((q) => !q.claimed && q.cur >= q.target).length;
    const doneCount = quests.filter((q) => q.cur >= q.target).length;
    const bonusReady = doneCount >= quests.length && !bonusClaimed;
    return { doneCount, bonusReady, badge: readyCount + (bonusReady ? 1 : 0) };
  };

  const dailyMeta = getMetrics(daily.quests, daily.bonusClaimed);
  const weeklyMeta = getMetrics(weekly.quests, weekly.bonusClaimed);
  const monthlyMeta = getMetrics(monthly.quests, monthly.bonusClaimed);
  const commReadyCount = sl.commissions.filter((c) => c.cur >= c.target).length;
  const milestoneReadyCount = milestones.filter((m) => m.ready).length;
  const totalMissionClaimable =
    dailyMeta.badge + weeklyMeta.badge + monthlyMeta.badge + commReadyCount + milestoneReadyCount;

  const firstUnclaimedLv = SECT_LEVEL_DEFS.find(
    (def) => def.lv >= 2 && def.lv <= buffs.lv && !sl.claimedLevels.includes(def.lv)
  )?.lv;
  const unclaimedLevelCount = SECT_LEVEL_DEFS.filter(
    (def) => def.lv >= 2 && def.lv <= buffs.lv && !sl.claimedLevels.includes(def.lv)
  ).length;
  const firstReadyQuestTab: SectQuestTab =
    dailyMeta.badge > 0
      ? 'daily'
      : weeklyMeta.badge > 0
      ? 'weekly'
      : monthlyMeta.badge > 0
      ? 'monthly'
      : commReadyCount > 0
      ? 'commissions'
      : milestoneReadyCount > 0
      ? 'milestones'
      : questTab;
  const activeQuestTabBadge =
    questTab === 'daily'
      ? dailyMeta.badge
      : questTab === 'weekly'
      ? weeklyMeta.badge
      : questTab === 'monthly'
      ? monthlyMeta.badge
      : questTab === 'commissions'
      ? commReadyCount
      : milestoneReadyCount;

  const isPeriodQuest = questTab === 'daily' || questTab === 'weekly' || questTab === 'monthly';
  const activePeriod =
    questTab === 'weekly'
      ? {
          title: 'หีบสัปดาห์',
          quests: weekly.quests,
          bonusClaimed: weekly.bonusClaimed,
          allBonus: getWeeklyAllClearBonus(weekly.questLv),
          countdown: fmtCountdown(getMsUntilNextWeek()),
          metrics: weeklyMeta,
          onClaimQuest: (id: string) => engine.claimWeeklyQuest(id),
          onClaimChest: () => engine.claimWeeklyAllBonus(),
        }
      : questTab === 'monthly'
      ? {
          title: 'หีบเดือน',
          quests: monthly.quests,
          bonusClaimed: monthly.bonusClaimed,
          allBonus: getMonthlyAllClearBonus(monthly.questLv),
          countdown: fmtCountdown(getMsUntilNextMonth()),
          metrics: monthlyMeta,
          onClaimQuest: (id: string) => engine.claimMonthlyQuest(id),
          onClaimChest: () => engine.claimMonthlyAllBonus(),
        }
      : {
          title: 'หีบวัน',
          quests: daily.quests,
          bonusClaimed: daily.bonusClaimed,
          allBonus: getDailyAllClearBonus(daily.dailyLv),
          countdown: fmtCountdown(getMsUntilNextDay()),
          metrics: dailyMeta,
          onClaimQuest: (id: string) => engine.claimDailyQuest(id),
          onClaimChest: () => engine.claimDailyAllBonus(),
        };

  const totalLvPages = Math.max(1, Math.ceil(SECT_LEVEL_DEFS.length / LEVEL_PAGE_SIZE));
  const safeLvPage = Math.max(0, Math.min(levelPage, totalLvPages - 1));
  const pagedLevels = SECT_LEVEL_DEFS.slice(
    safeLvPage * LEVEL_PAGE_SIZE,
    (safeLvPage + 1) * LEVEL_PAGE_SIZE
  );

  const eraSpan =
    prosperity.nextEraScore != null
      ? Math.max(1, prosperity.nextEraScore - prosperity.prevEraScore)
      : 1;
  const eraPct =
    prosperity.nextEraScore != null
      ? Math.max(
          0,
          Math.min(100, Math.round(((prosperity.score - prosperity.prevEraScore) / eraSpan) * 100))
        )
      : 100;

  const sortedCommissions = [...sl.commissions].sort(
    (a, b) => Number(b.cur >= b.target) - Number(a.cur >= a.target)
  );
  const sortedMilestones = [...milestones].sort((a, b) => {
    const rank = (m: (typeof milestones)[number]) => (m.ready ? 0 : m.allDone ? 2 : 1);
    return rank(a) - rank(b);
  });
  const commPages = Math.max(1, Math.ceil(sortedCommissions.length / QUEST_PAGE_SIZE));
  const safeCommPage = Math.min(questPage, commPages - 1);
  const milestonePages = Math.max(1, Math.ceil(sortedMilestones.length / QUEST_PAGE_SIZE));
  const safeMilestonePage = Math.min(questPage, milestonePages - 1);

  return (
    <div className="ov" onClick={onClose}>
      <div className="smCard isWide" onClick={(e) => e.stopPropagation()}>
        <div className="smHead">
          <div className="smHeadRow">
            <div className="smHeadLeft isCenter">
              <img src={appIconUrl} alt="ตราสำนัก" className="smSectEmblem" />
              <div className="smSectHeadText">
                <h2 className="smTitle">🏯 สำนัก Lv.{buffs.lv}</h2>
                <span className="smMeta">
                  {buffs.icon} {buffs.title}
                </span>
              </div>
            </div>
            <button type="button" className="smClose" aria-label="ปิดหน้าต่าง" onClick={onClose}>
              ✕
            </button>
          </div>

          <div className="smVital">
            <div className="smVitalLbl">
              <span>🏯 EXP เวลสำนัก</span>
              <b>
                {buffs.lv >= SECT_MAX_LEVEL
                  ? 'MAX'
                  : `${buffs.exp.toLocaleString('en')}/${buffs.need.toLocaleString('en')} (${expPct}%)`}
              </b>
            </div>
            <div className="smProg">
              <i style={{ width: `${expPct}%`, background: toLightInk(buffs.color, '#b45309') }} />
            </div>
          </div>

          <div className="smTabs" role="tablist" aria-label="หมวดสำนัก">
            <button
              type="button"
              role="tab"
              aria-selected={view === 'quests'}
              className={`smTab${view === 'quests' ? ' on' : ''}`}
              onClick={() => {
                if (view !== 'quests' && activeQuestTabBadge === 0 && totalMissionClaimable > 0) {
                  setQuestTab(firstReadyQuestTab);
                }
                setView('quests');
              }}
            >
              <span>ภารกิจ</span>
              {totalMissionClaimable > 0 && (
                <span className="smTabCount">{totalMissionClaimable}</span>
              )}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'levels'}
              className={`smTab${view === 'levels' ? ' on' : ''}`}
              onClick={() => {
                setLevelPage(Math.floor(((firstUnclaimedLv ?? buffs.lv) - 1) / LEVEL_PAGE_SIZE));
                setView('levels');
              }}
            >
              <span>เลเวล</span>
              {unclaimedLevelCount > 0 && (
                <span className="smTabCount">{unclaimedLevelCount}</span>
              )}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'warehouse'}
              className={`smTab${view === 'warehouse' ? ' on' : ''}`}
              onClick={() => setView('warehouse')}
            >
              <span>คลัง</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'policy'}
              className={`smTab${view === 'policy' ? ' on' : ''}`}
              onClick={() => setView('policy')}
            >
              <span>นโยบาย</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'story'}
              className={`smTab${view === 'story' ? ' on' : ''}`}
              onClick={() => {
                setStoryPage(Math.max(0, engine.getUnlockedStoryKeys().length - 1));
                engine.markStoriesRead();
                setView('story');
              }}
            >
              <span>ตำนาน</span>
              {unreadStoryCount > 0 && <span className="smTabCount">{unreadStoryCount}</span>}
            </button>
          </div>
        </div>

        <div className="smBody">
          {view === 'quests' && (
            <>
              <div className="smSeg isFull" role="tablist" aria-label="หมวดภารกิจ">
                {(
                  [
                    { id: 'daily', label: 'วัน', badge: dailyMeta.badge },
                    { id: 'weekly', label: 'สัปดาห์', badge: weeklyMeta.badge },
                    { id: 'monthly', label: 'เดือน', badge: monthlyMeta.badge },
                    { id: 'commissions', label: 'งาน', badge: commReadyCount },
                    { id: 'milestones', label: 'เป้า', badge: milestoneReadyCount },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={questTab === item.id}
                    className={`${questTab === item.id ? 'on' : ''}${item.badge > 0 ? ' hasReady' : ''}`.trim()}
                    onClick={() => setQuestTab(item.id)}
                  >
                    <span>{item.label}</span>
                    {item.badge > 0 && <span className="smSegBadge">{item.badge}</span>}
                  </button>
                ))}
              </div>

              {isPeriodQuest && (
                <>
                  <div className={`smBox isRow${activePeriod.metrics.bonusReady ? ' isReady' : ''}`}>
                    <div className="smListMain">
                      <div className="smListTop">
                        <span className="smListTitle">
                          🎁 {activePeriod.title} ({activePeriod.metrics.doneCount}/
                          {activePeriod.quests.length})
                        </span>
                        <span className="smMuted">⏳ {activePeriod.countdown}</span>
                      </div>
                      <div className="smListSub">
                        🎫+{activePeriod.allBonus.tickets} · 📜+{activePeriod.allBonus.scrolls} ·
                        🪙+{activePeriod.allBonus.gems.toLocaleString('en')} · ✨+
                        {activePeriod.allBonus.exp.toLocaleString('en')}
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`smBtn isXs${activePeriod.metrics.bonusReady ? ' isOk' : ''}`}
                      disabled={!activePeriod.metrics.bonusReady}
                      onClick={() => {
                        activePeriod.onClaimChest();
                        onRefresh();
                      }}
                    >
                      {activePeriod.bonusClaimed
                        ? '✓ แล้ว'
                        : activePeriod.metrics.bonusReady
                        ? 'รับหีบ'
                        : `${activePeriod.metrics.doneCount}/${activePeriod.quests.length}`}
                    </button>
                  </div>

                  <div className="smList">
                    {[...activePeriod.quests]
                      .sort((a, b) => {
                        const rank = (q: (typeof activePeriod.quests)[number]) =>
                          q.claimed ? 2 : q.cur >= q.target ? 0 : 1;
                        return rank(a) - rank(b);
                      })
                      .map((dq) => {
                        const pct = Math.max(0, Math.min(100, Math.round((dq.cur / Math.max(1, dq.target)) * 100)));
                        const isDone = dq.cur >= dq.target;
                        const isClaimed = Boolean(dq.claimed);
                        return (
                          <QuestRow
                            key={dq.id}
                            icon={dq.icon}
                            title={dq.title}
                            desc={dq.desc}
                            cur={dq.cur}
                            target={dq.target}
                            rewardExp={dq.rewardExp}
                            rewardGems={dq.rewardGems}
                            rewardEs={dq.rewardEs}
                            rewardTickets={dq.rewardTickets}
                            isReady={isDone && !isClaimed}
                            isDone={isClaimed}
                            actionLabel={isClaimed ? '✓' : isDone ? 'รับ' : `${pct}%`}
                            actionDisabled={!isDone || isClaimed}
                            onAction={() => {
                              activePeriod.onClaimQuest(dq.id);
                              onRefresh();
                            }}
                          />
                        );
                      })}
                  </div>
                </>
              )}

              {questTab === 'commissions' && (
                <>
                  <div className="smBar">
                    <span className="smMuted">
                      ส่งแล้ว {sl.completedCommissions.toLocaleString('en')} งาน
                    </span>
                    {commPages > 1 ? (
                      <div className="smPager">
                        <button
                          type="button"
                          className="smBtn isSq"
                          disabled={safeCommPage <= 0}
                          onClick={() => setQuestPage((p) => Math.max(0, p - 1))}
                        >
                          ◀
                        </button>
                        <span>
                          {safeCommPage + 1}/{commPages}
                        </span>
                        <button
                          type="button"
                          className="smBtn isSq"
                          disabled={safeCommPage >= commPages - 1}
                          onClick={() => setQuestPage((p) => Math.min(commPages - 1, p + 1))}
                        >
                          ▶
                        </button>
                      </div>
                    ) : (
                      <span className="smMuted">{sl.commissions.length} งานพร้อมทำ</span>
                    )}
                  </div>
                  <div className="smList">
                    {sortedCommissions
                      .slice(safeCommPage * QUEST_PAGE_SIZE, (safeCommPage + 1) * QUEST_PAGE_SIZE)
                      .map((comm) => {
                        const pct = Math.max(
                          0,
                          Math.min(100, Math.round((comm.cur / Math.max(1, comm.target)) * 100))
                        );
                        const isDone = comm.cur >= comm.target;
                        return (
                          <QuestRow
                            key={comm.id}
                            icon={comm.icon}
                            title={comm.title}
                            desc={comm.desc}
                            cur={comm.cur}
                            target={comm.target}
                            rewardExp={comm.rewardExp}
                            rewardGems={comm.rewardGems}
                            rewardEs={comm.rewardEs}
                            isReady={isDone}
                            isDone={false}
                            actionLabel={isDone ? 'ส่ง' : `${pct}%`}
                            actionDisabled={!isDone}
                            onAction={() => {
                              engine.claimSectCommission(comm.id);
                              onRefresh();
                            }}
                          />
                        );
                      })}
                  </div>
                </>
              )}

              {questTab === 'milestones' && (
                <>
                  {milestonePages > 1 && (
                    <div className="smBar">
                      <span className="smMuted">เป้าหมายสำนัก ({milestones.length})</span>
                      <div className="smPager">
                        <button
                          type="button"
                          className="smBtn isSq"
                          disabled={safeMilestonePage <= 0}
                          onClick={() => setQuestPage((p) => Math.max(0, p - 1))}
                        >
                          ◀
                        </button>
                        <span>
                          {safeMilestonePage + 1}/{milestonePages}
                        </span>
                        <button
                          type="button"
                          className="smBtn isSq"
                          disabled={safeMilestonePage >= milestonePages - 1}
                          onClick={() => setQuestPage((p) => Math.min(milestonePages - 1, p + 1))}
                        >
                          ▶
                        </button>
                      </div>
                    </div>
                  )}
                  <div className="smList">
                    {sortedMilestones
                      .slice(
                        safeMilestonePage * QUEST_PAGE_SIZE,
                        (safeMilestonePage + 1) * QUEST_PAGE_SIZE
                      )
                      .map((m) => {
                        const pct = Math.max(
                          0,
                          Math.min(100, Math.round((m.cur / Math.max(1, m.target)) * 100))
                        );
                        return (
                          <QuestRow
                            key={m.id}
                            icon={m.icon}
                            title={m.title}
                            desc={m.desc}
                            cur={m.cur}
                            target={m.target}
                            rewardExp={m.rewardExp}
                            rewardGems={m.rewardGems}
                            rewardEs={m.rewardEs}
                            stepText={`${Math.min(m.totalTiers, m.tierIdx + 1)}/${m.totalTiers}`}
                            isReady={m.ready}
                            isDone={m.allDone}
                            actionLabel={m.allDone ? '✓' : m.ready ? 'รับ' : `${pct}%`}
                            actionDisabled={!m.ready}
                            onAction={() => {
                              engine.claimSectMilestone(m.id);
                              onRefresh();
                            }}
                          />
                        );
                      })}
                  </div>
                </>
              )}
            </>
          )}

          {view === 'levels' && (
            <>
              <div className="smBar">
                <div className="smSeg" role="tablist" aria-label="มุมมองเลเวล">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={levelsView === 'roadmap'}
                    className={levelsView === 'roadmap' ? 'on' : ''}
                    onClick={() => setLevelsView('roadmap')}
                  >
                    เลเวล 1–{SECT_MAX_LEVEL}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={levelsView === 'villagers'}
                    className={levelsView === 'villagers' ? 'on' : ''}
                    onClick={() => setLevelsView('villagers')}
                  >
                    ชาวบ้าน ({villagers.length}/4)
                  </button>
                </div>

                {levelsView === 'roadmap' && (
                  <div className="smPager">
                    <button
                      type="button"
                      className="smBtn isSq"
                      disabled={safeLvPage <= 0}
                      onClick={() => setLevelPage((p) => Math.max(0, p - 1))}
                    >
                      ◀
                    </button>
                    <span title={`หน้า ${safeLvPage + 1}/${totalLvPages}`}>
                      Lv.{pagedLevels[0]?.lv ?? 1}–{pagedLevels[pagedLevels.length - 1]?.lv ?? LEVEL_PAGE_SIZE}
                    </span>
                    <button
                      type="button"
                      className="smBtn isSq"
                      disabled={safeLvPage >= totalLvPages - 1}
                      onClick={() => setLevelPage((p) => Math.min(totalLvPages - 1, p + 1))}
                    >
                      ▶
                    </button>
                  </div>
                )}
              </div>

              {levelsView === 'roadmap' ? (
                <>
                  <div className="smLvSummaryBar">
                    <span>⚔️ +{buffs.combatPct}%</span>
                    <span>⚒️ +{buffs.workSpdPct}%</span>
                    <span>🪙 +{buffs.coinPct}%</span>
                    <span>
                      👥 {engine.sect.el_().length}/{engine.world.eliteCap}
                    </span>
                    <span>🏝️ เกาะ {engine.world.stage + 1}/5</span>
                  </div>
                  <div className="smTableWrap isLvFit">
                    <table className="smTable isTight isLvTable" aria-label="ตารางเลเวลสำนัก">
                      <colgroup>
                        <col style={{ width: '24%' }} />
                        <col style={{ width: '61%' }} />
                        <col style={{ width: '15%' }} />
                      </colgroup>
                      <thead>
                        <tr>
                          <th>เลเวล</th>
                          <th>รางวัลทั้งหมด</th>
                          <th className="isR">สถานะ</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pagedLevels.map((def) => {
                          const reached = buffs.lv >= def.lv;
                          const claimed = def.lv === 1 || sl.claimedLevels.includes(def.lv);
                          const canClaim = def.lv >= 2 && reached && !claimed;
                          const isCur = def.lv === buffs.lv;
                          const rewardTokens = getLevelRewardTokens(def);
                          const rewardText = fmtLevelRewards(def);
                          const lvInk = toLightInk(def.color, '#111827');
                          return (
                            <tr
                              key={def.lv}
                              className={`${isCur ? 'isCur' : ''}${!reached ? ' isDim' : ''}`.trim()}
                            >
                              <td>
                                <div className="smLvCell">
                                  <b style={{ color: lvInk }}>
                                    {def.icon} Lv.{def.lv}
                                  </b>
                                  <span className="smLvCellTitle" style={{ color: lvInk }}>
                                    {def.title}
                                  </span>
                                </div>
                              </td>
                              <td title={rewardText}>
                                <div className="smLvRewards">
                                  {rewardTokens.length > 0 ? (
                                    rewardTokens.map((tok, idx) => (
                                      <span
                                        key={idx}
                                        className={`smLvTok${tok.isKey ? ' isKey' : ''}`}
                                      >
                                        {tok.text}
                                      </span>
                                    ))
                                  ) : (
                                    <span className="smMuted">—</span>
                                  )}
                                </div>
                              </td>
                              <td className="isR">
                                {def.lv === 1 ? (
                                  <span className="smLvStatusSlot smMuted">เริ่ม</span>
                                ) : canClaim ? (
                                  <button
                                    type="button"
                                    className="smBtn isXs isOk smLvClaimBtn"
                                    onClick={() => {
                                      engine.claimSectLevelReward(def.lv);
                                      onRefresh();
                                    }}
                                  >
                                    รับ
                                  </button>
                                ) : claimed ? (
                                  <span className="smLvStatusSlot smOk">✓</span>
                                ) : (
                                  <span className="smLvStatusSlot smMuted">🔒</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : villagers.length === 0 ? (
                <div className="smEmpty">
                  ยังไม่มีชาวบ้าน — อัปสำนักถึง Lv.2 เพื่อรับชาวบ้านคนแรก
                </div>
              ) : (
                <div className="smList">
                  {villagers.map((vil) => {
                    const stamPct = Math.max(
                      0,
                      Math.min(100, Math.round((vil.stamina / Math.max(1, vil.maxStamina)) * 100))
                    );
                    return (
                      <div key={vil.vsIdx} className="smListItem">
                        <CharacterPortrait
                          kind="villager"
                          villager={engine.world.vs[vil.vsIdx]}
                          villagerIdx={vil.vsIdx}
                          accentColor={vil.specialtyColor}
                          alt={vil.name}
                          className="smRowAvatar"
                        />
                        <div className="smListMain">
                          <div className="smListTop">
                            <span
                              className="smListTitle"
                              style={{ color: toLightInk(vil.specialtyColor, '#111827') }}
                            >
                              {vil.specialtyIcon} {vil.name}{' '}
                              <span className="smMuted">
                                Lv.{vil.rankLv} · {vil.specialtyName}
                              </span>
                            </span>
                            <span className="smMuted">
                              {vil.tired ? 'พัก' : '⚡'} {vil.stamina}/{vil.maxStamina}
                            </span>
                          </div>
                          <div className="smProg">
                            <i
                              className={vil.tired ? 'isWarn' : 'isOk'}
                              style={{ width: `${stamPct}%` }}
                            />
                          </div>
                          <div className="smListSub">{vil.activity}</div>
                        </div>
                        <button
                          type="button"
                          className="smBtn isXs isInfoSoft"
                          onClick={() => {
                            engine.followVillager(vil.vsIdx);
                            onClose();
                          }}
                        >
                          ดู
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {view === 'warehouse' && <SectWarehouseView engine={engine} onRefresh={onRefresh} />}

          {view === 'policy' && (
            <>
              <div className="smSectHero">
                <div className="smSectArtWrap">
                  <img src={appIconUrl} alt="สำนักเซียนลอยฟ้า" className="smSectArtImg" />
                  <CharacterPortrait
                    kind="master"
                    masterSeed={engine.sect.MA?.g ?? 0}
                    accentColor={buffs.color}
                    alt="เจ้าสำนัก"
                    className="smSectMasterBadge"
                  />
                </div>
                <div className="smSectHeroInfo">
                  <div className="smListTop">
                    <span className="smListTitle" style={{ color: '#2a1d0f' }}>
                      🏯 {prosperity.eraName}
                    </span>
                    <span className="smAccent">
                      ความรุ่งเรือง {prosperity.score}
                      {prosperity.nextEraScore != null ? `/${prosperity.nextEraScore}` : ' MAX'}
                    </span>
                  </div>
                  <div className="smProg isMd">
                    <i className="isWarn" style={{ width: `${eraPct}%` }} />
                  </div>
                  <div className="smListSub">
                    🏝️ เกาะขั้น {engine.world.stage + 1}/5
                    {prosperity.nextEraName ? ` · ถัดไป: ${prosperity.nextEraName}` : ' · ยุคสูงสุด'}
                  </div>
                  <div className="smSectChips">
                    <span className="smSectChip">
                      👥 ศิษย์ {engine.sect.el_().length}/{engine.world.eliteCap}
                    </span>
                    <span className="smSectChip">🏡 ชาวบ้าน {villagers.length}/4</span>
                    <span className="smSectChip">💥 CP {sectCP.toLocaleString('en')}</span>
                  </div>
                </div>
              </div>

              <div className="smSecHead">
                <span className="smSecTitle">🎯 ทิศทางบริหารสำนัก</span>
                <span className="smMuted">กำหนดแนวทางปฏิบัติงานหลักของศิษย์</span>
              </div>
              <div className="smSeg isFull" role="tablist" aria-label="ทิศทางสำนัก">
                {[
                  { i: 0, lbl: '🏛️ ก่อสร้าง' },
                  { i: 2, lbl: '⚖️ สมดุล' },
                  { i: 1, lbl: '⚔️ ออกรบ' },
                ].map((p) => (
                  <button
                    key={p.i}
                    type="button"
                    role="tab"
                    aria-selected={st.pol === p.i}
                    className={st.pol === p.i ? 'on' : ''}
                    onClick={() => {
                      engine.setPolicy(p.i);
                      onRefresh();
                    }}
                  >
                    {p.lbl}
                  </button>
                ))}
              </div>

              <div className="smSecHead">
                <span className="smSecTitle">⚙️ ระบบจัดการอัตโนมัติ</span>
                <span className="smMuted">ช่วยดูแลสำนักระหว่างเปิดเกม</span>
              </div>
              <div className="smList">
                {[
                  {
                    idx: 0,
                    title: 'สุ่มศิษย์อัตโนมัติ',
                    desc: `เมื่อมีที่ว่าง (${RECRUIT_COIN_COST}🪙 · คนแรกฟรี)`,
                  },
                  {
                    idx: 1,
                    title: 'ทะลวงขั้นอัตโนมัติ',
                    desc: 'ทะลวงทันทีเมื่อเหรียญพอหรือสะสมปราณครบ',
                  },
                ].map((a) => (
                  <div key={a.idx} className="smListItem">
                    <div className="smListMain">
                      <span className="smListTitle">{a.title}</span>
                      <span className="smListSub">{a.desc}</span>
                    </div>
                    <button
                      type="button"
                      className={`smBtn isXs${st.au[a.idx] ? ' isOk' : ''}`}
                      onClick={() => {
                        engine.toggleAuto(a.idx);
                        onRefresh();
                      }}
                    >
                      {st.au[a.idx] ? 'เปิด' : 'ปิด'}
                    </button>
                  </div>
                ))}
              </div>

              <div className="smSecHead">
                <span className="smSecTitle">✨ พลังสนับสนุนประจำสำนัก</span>
                <span className="smMuted">เพิ่มจากเลเวลสำนักปัจจุบัน</span>
              </div>
              <div className="smStats is4">
                <div className="smStat">
                  <span>⚔️ สู้</span>
                  <b>+{buffs.combatPct}%</b>
                </div>
                <div className="smStat">
                  <span>⚒️ งาน</span>
                  <b>+{buffs.workSpdPct}%</b>
                </div>
                <div className="smStat">
                  <span>🪙 เหรียญ</span>
                  <b>+{buffs.coinPct}%</b>
                </div>
                <div className="smStat">
                  <span>💥 CP รวม</span>
                  <b>{sectCP.toLocaleString('en')}</b>
                </div>
              </div>
            </>
          )}

          {view === 'story' && (
            <>
              <div className="smSeg isFull" role="tablist" aria-label="บทตำนาน">
                {STORY_ORDER.map((key, idx) => {
                  const unlockedIdx = unlockedKeys.indexOf(key);
                  const isUnlocked = unlockedIdx >= 0;
                  const isActive = isUnlocked && unlockedIdx === safeStoryPage;
                  const label = idx === 0 ? 'บทนำ' : `บท ${idx}`;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      disabled={!isUnlocked}
                      aria-selected={isActive}
                      className={isActive ? 'on' : ''}
                      onClick={() => {
                        if (isUnlocked) setStoryPage(unlockedIdx);
                      }}
                    >
                      {isUnlocked ? label : `🔒${idx}`}
                    </button>
                  );
                })}
              </div>

              {!currentStoryEntry ? (
                <div className="smEmpty">ยังไม่มีบันทึกตำนาน</div>
              ) : (
                <>
                  <div className="smSectStoryHero">
                    <div className="smSectArtWrap isSmall">
                      <img src={appIconUrl} alt={currentStoryEntry.title} className="smSectArtImg" />
                      <CharacterPortrait
                        kind="master"
                        masterSeed={engine.sect.MA?.g ?? 0}
                        accentColor={buffs.color}
                        alt="เจ้าสำนัก"
                        className="smSectMasterBadge"
                      />
                    </div>
                    <div className="smSectHeroInfo">
                      <span className="smSectChip">{currentStoryEntry.chapter}</span>
                      <div className="smListTitle" style={{ fontSize: 13.5, whiteSpace: 'normal' }}>
                        {currentStoryEntry.title}
                      </div>
                      {currentStoryEntry.objective && (
                        <div className="smListSub" style={{ whiteSpace: 'normal', color: '#4a351e' }}>
                          <b>🎯 เป้าหมาย:</b> {currentStoryEntry.objective}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="smBox">
                    <div className="smStoryText">
                      {currentStoryEntry.paragraphs.map((para, idx) => (
                        <p key={idx}>{para}</p>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </>
          )}
        </div>

        {totalMissionClaimable > 0 && view === 'quests' ? (
          <div className="smFoot">
            <button
              type="button"
              className="smBtn isOk"
              onClick={() => {
                engine.claimAllSectMissions();
                onRefresh();
              }}
            >
              รับทั้งหมด ({totalMissionClaimable})
            </button>
            <button type="button" className="smBtn isFit" onClick={onClose}>
              ปิด
            </button>
          </div>
        ) : unclaimedLevelCount > 0 && view === 'levels' ? (
          <div className="smFoot">
            <button
              type="button"
              className="smBtn isOk"
              onClick={() => {
                engine.claimAllSectLevelRewards();
                onRefresh();
              }}
            >
              รับรางวัลทั้งหมด ({unclaimedLevelCount})
            </button>
            <button type="button" className="smBtn isFit" onClick={onClose}>
              ปิด
            </button>
          </div>
        ) : view === 'story' && totalChapters > 1 ? (
          <div className="smFoot">
            <button
              type="button"
              className="smBtn isInfoSoft"
              disabled={safeStoryPage <= 0}
              onClick={() => setStoryPage(Math.max(0, safeStoryPage - 1))}
            >
              ◀ ก่อนหน้า
            </button>
            <span className="smMeta">
              {safeStoryPage + 1}/{totalChapters}
            </span>
            <button
              type="button"
              className="smBtn isInfoSoft"
              disabled={safeStoryPage >= totalChapters - 1}
              onClick={() => setStoryPage(Math.min(totalChapters - 1, safeStoryPage + 1))}
            >
              ถัดไป ▶
            </button>
            <button type="button" className="smBtn isFit" onClick={onClose}>
              ปิด
            </button>
          </div>
        ) : (
          <div className="smFoot isSpread">
            <span className="smMuted">
              สำนัก Lv.{buffs.lv} · {buffs.title}
            </span>
            <button type="button" className="smBtn isFit" onClick={onClose}>
              ปิด
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
