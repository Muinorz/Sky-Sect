import { useEffect, useRef, useState } from 'react';
import {
  LINEAGE_SCROLL_CRAFT_COST,
  RAW_RESOURCE_META,
  RECRUIT_COIN_COST,
  STORY,
  STORY_ORDER,
} from '../game/constants';
import type { ResourceAdjustKey, SkySectEngine } from '../game/engine';
import type { RawResourceKey } from '../types/game';
import {
  getDailyAllClearBonus,
  getDailyDifficultyMeta,
  getMonthlyAllClearBonus,
  getMsUntilNextDay,
  getMsUntilNextMonth,
  getMsUntilNextWeek,
  getTrainingDummyCount,
  getWeeklyAllClearBonus,
  SECT_LEVEL_DEFS,
  SECT_MAX_LEVEL,
  type SectLevelDef,
} from '../game/sectLevel';

export type SectLevelTab = 'quests' | 'levels' | 'manage' | 'story';
export type SectQuestTab = 'daily' | 'weekly' | 'monthly' | 'commissions' | 'milestones';
export type SectLevelsView = 'roadmap' | 'villagers';
export type SectManageView = 'policy' | 'warehouse';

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
  badgeText?: string;
  isReady: boolean;
  isDone: boolean;
  actionLabel: string;
  actionDisabled: boolean;
  onAction: () => void;
}

function SectQuestRowItem({
  icon,
  title,
  desc,
  cur,
  target,
  rewardExp,
  rewardGems,
  rewardEs = 0,
  rewardTickets = 0,
  badgeText,
  isReady,
  isDone,
  actionLabel,
  actionDisabled,
  onAction,
}: QuestRowProps) {
  const pct = Math.max(0, Math.min(100, Math.round((cur / Math.max(1, target)) * 100)));
  const tk = Math.max(0, Math.floor(rewardTickets));
  return (
    <div className={`sectQuestRow${isDone ? ' isDone' : isReady ? ' isReady' : ''}`}>
      <div className="sectQuestIcon">{icon}</div>
      <div className="sectQuestMain">
        <div className="sectQuestHead">
          {badgeText ? (
            <span className="sectQuestTitlePair">
              <b>{title}</b>
              <span className="sectQuestStep">{badgeText}</span>
            </span>
          ) : (
            <b>{title}</b>
          )}
          <span className="sectQuestCount">
            {cur.toLocaleString('en')}/{target.toLocaleString('en')}
          </span>
        </div>
        <div className="sectQuestDesc">{desc}</div>
        <div className="sectQuestFootRow">
          <div className="whBar sectQuestBar">
            <div
              className="whBarFill"
              style={{
                width: `${pct}%`,
                background: isReady || isDone ? '#6cf0a0' : '#f0b848',
              }}
            />
          </div>
          <div className="sectInlineRewards isCompact">
            {tk > 0 && <span className="isTicket">🎫+{tk}</span>}
            <span className="isExp">✨+{rewardExp.toLocaleString('en')}</span>
            <span>🪙+{rewardGems.toLocaleString('en')}</span>
            {rewardEs > 0 ? <span>🔮+{rewardEs}</span> : null}
          </div>
        </div>
      </div>
      <div className="sectQuestAct">
        <button
          type="button"
          className={`btn sm${isReady ? '' : ' sec'}`}
          disabled={actionDisabled}
          onClick={onAction}
        >
          {actionLabel}
        </button>
      </div>
    </div>
  );
}

function SectUnlockChips({ rewards }: { rewards: SectLevelDef['rewards'] }) {
  return (
    <>
      {rewards.islandExpandStage != null && (
        <span className="isSpecial">🏝️ ขยายเกาะ {rewards.islandExpandStage}/5</span>
      )}
      {rewards.discipleSlots > 0 && (
        <>
          <span className="isSpecial">👥 จุศิษย์ {rewards.maxDisciples}</span>
          <span className="isSpecial">🎯 หุ่นฝึก {rewards.trainingDummies} ตัว</span>
        </>
      )}
      {rewards.villagers > 0 && (
        <span className="isVillager">🏡 ชาวบ้าน +{rewards.villagers}</span>
      )}
      {rewards.recruits > 0 && (
        <span className="isSpecial">🎟️ ใบรับศิษย์ +{rewards.recruits}</span>
      )}
    </>
  );
}

interface SubTabItem<T extends string> {
  id: T;
  label: string;
  icon?: string;
  badge?: number;
}

function SectSubTabBar<T extends string>({
  items,
  active,
  onChange,
  ariaLabel,
  className = 'sectSubBar',
}: {
  items: readonly SubTabItem<T>[];
  active: T;
  onChange: (id: T) => void;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <div className={className} role="tablist" aria-label={ariaLabel}>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={active === item.id}
          className={`sectSubPill${active === item.id ? ' on' : ''}`}
          onClick={() => onChange(item.id)}
        >
          {item.icon && <span aria-hidden="true">{item.icon}</span>}
          <span>{item.label}</span>
          {(item.badge ?? 0) > 0 && <span className="sectTabDot">{item.badge}</span>}
        </button>
      ))}
    </div>
  );
}

function SectPolicyContent({
  engine,
  onRefresh,
}: {
  engine: SkySectEngine;
  onRefresh: () => void;
}) {
  const st = engine.sect.st;
  const prosperity = engine.sect.getProsperityInfo();
  const eraSpan =
    prosperity.nextEraScore != null
      ? Math.max(1, prosperity.nextEraScore - prosperity.prevEraScore)
      : 1;
  const eraPct =
    prosperity.nextEraScore != null
      ? Math.max(
          0,
          Math.min(
            100,
            Math.round(((prosperity.score - prosperity.prevEraScore) / eraSpan) * 100)
          )
        )
      : 100;

  return (
    <>
      <div className="sectHeroCard">
        <div className="sectHeroTop">
          <div className="sectHeroTitle">
            <span className="sectHeroEra">{prosperity.eraName}</span>
            <span className="sectHeroSub">เกาะสำนักขั้น {engine.world.stage + 1}/5</span>
          </div>
          <div className="sectEraBarMeta">
            <span>
              คะแนนความรุ่งเรือง <b>{prosperity.score}</b>
            </span>
            <span>
              {prosperity.nextEraScore != null
                ? `ถัดไป ${prosperity.nextEraName} (${prosperity.score}/${prosperity.nextEraScore})`
                : '✨ ยุคสูงสุด'}
            </span>
          </div>
        </div>
        <div className="whBar">
          <div className="whBarFill" style={{ width: `${eraPct}%`, background: '#ffd24a' }} />
        </div>
      </div>

      <div className="cardSection">
        <div className="cardSecHead">
          <span>🧭 ทิศทางพัฒนาสำนัก</span>
          <span className="cardSecMeta">
            {st.pol === 0
              ? '🏛️ เน้นสร้างตึก & เศรษฐกิจ'
              : st.pol === 1
              ? '⚔️ เน้นออกรบเต็มกำลัง'
              : '⚖️ พัฒนาควบคู่สมดุล'}
          </span>
        </div>
        <div className="pg" style={{ marginBottom: 0 }}>
          {[
            { i: 0, lbl: '🏛️ เร่งก่อสร้าง\nเน้นเศรษฐกิจ' },
            { i: 2, lbl: '⚖️ สมดุล\nพัฒนาควบคู่' },
            { i: 1, lbl: '⚔️ เน้นออกรบ\nส่งบุกเต็มกำลัง' },
          ].map((p) => (
            <button
              key={p.i}
              type="button"
              className={st.pol === p.i ? 'on' : ''}
              style={{ whiteSpace: 'pre-line' }}
              onClick={() => {
                engine.setPolicy(p.i);
                onRefresh();
              }}
            >
              {p.lbl}
            </button>
          ))}
        </div>
      </div>

      <div className="cardSection">
        <div className="cardSecHead">
          <span>🤖 ระบบอัตโนมัติ</span>
        </div>
        {[
          {
            idx: 0,
            title: 'รับศิษย์เอกอัตโนมัติ',
            desc: `รับเมื่อมีที่ว่าง (ใช้สิทธิ์ฟรีหรือ ${RECRUIT_COIN_COST}🪙)`,
          },
          {
            idx: 1,
            title: 'ทะลวงขั้นอัตโนมัติ',
            desc: 'ทะลวงเองทันทีเมื่อเหรียญพอ หรือสะสมปราณทะลวงขั้นเอง',
          },
        ].map((a) => (
          <div key={a.idx} className="au">
            <div>
              <b>{a.title}</b>
              <br />
              <small style={{ opacity: 0.82 }}>{a.desc}</small>
            </div>
            <button
              type="button"
              className={st.au[a.idx] ? 'on' : ''}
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
    </>
  );
}

type WarehouseSubTab = 'overview' | 'process' | 'shops' | 'merchant';

function SectWarehouseContent({
  engine,
  onRefresh,
}: {
  engine: SkySectEngine;
  onRefresh: () => void;
}) {
  const [whTab, setWhTab] = useState<WarehouseSubTab>('overview');
  const [sandboxOpen, setSandboxOpen] = useState(false);
  const [adjStep, setAdjStep] = useState<number>(100);

  const st = engine.sect.st;
  const ind = engine.getIndustryOverview();
  const cps = engine.sect.cps || 0;
  const cap = engine.world.capR;
  const stepLabel = adjStep >= 1000 ? `${adjStep / 1000}k` : `${adjStep}`;

  const handleAdj = (key: ResourceAdjustKey, delta: number) => {
    engine.adjustResource(key, delta);
    onRefresh();
  };
  const handleAdjAll = (delta: number) => {
    engine.adjustAllResources(delta);
    onRefresh();
  };

  const basicRes: Array<{
    key: ResourceAdjustKey;
    icon: string;
    name: string;
    factoryName: string;
    val: number;
    cap: number | null;
    color: string;
    nodeLabel: string;
  }> = [
    ...ind.factories.map((f) => ({
      key: f.resourceKey as ResourceAdjustKey,
      icon: f.icon,
      name: f.resName,
      factoryName: f.name,
      val: f.stock,
      cap: f.cap,
      color:
        f.resourceKey === 'wood'
          ? '#78d968'
          : f.resourceKey === 'stone'
          ? '#b4c6dc'
          : f.resourceKey === 'dirt'
          ? '#d49a62'
          : '#58d4ff',
      nodeLabel: `${f.name} · พร้อม ${f.readyCount}/${f.nodeCount}`,
    })),
    {
      key: 'food',
      icon: RAW_RESOURCE_META.food.icon,
      name: RAW_RESOURCE_META.food.name,
      factoryName: RAW_RESOURCE_META.food.factoryName,
      val: ind.foodStock,
      cap: null,
      color: '#f2cb54',
      nodeLabel: `${RAW_RESOURCE_META.food.factoryName} · แปลงพร้อม ${ind.farmCropReady}/${ind.farmCropTotal}`,
    },
  ];

  const readyNodesCount =
    ind.factories.reduce((s, f) => s + f.readyCount, 0) + ind.farmCropReady;
  const totalNodesCount =
    ind.factories.reduce((s, f) => s + f.nodeCount, 0) + ind.farmCropTotal;

  const merchantBadgeLabel = ind.merchant.active
    ? ind.merchant.phase === 'browsing'
      ? `🛍️ กำลังเลือกซื้อ (${Math.max(1, Math.ceil(ind.merchant.phaseT))}วิ)`
      : ind.merchant.phase === 'leaving'
      ? `🚶 ${ind.merchant.merchantName} เดินกลับ`
      : `🚶 ${ind.merchant.merchantName} กำลังเดินมา`
    : ind.totalStock > 0
    ? `⏳ อีก ${Math.max(1, Math.ceil(ind.merchant.nextVisitInSec))}วิ`
    : '📦 รอสินค้าวางแผง';

  return (
    <div className="whClassicWrap">
      <div className="whBanner">
        <div className="whBannerStats">
          <div className="whBannerStat">
            <span className="whBannerK">📦 คลังแปรรูป Lv.{ind.whLv}</span>
            <b className="whBannerV">
              {ind.maxSlots} ช่อง · จุ {cap.toLocaleString('en')}
            </b>
          </div>
          <div className="whBannerStat">
            <span className="whBannerK">🌱 แปลงผัก Lv.{ind.farmLv}</span>
            <b className="whBannerV">
              +{cps.toFixed(1)} 🪙/วิ{ind.farmFertilized ? ' (เร่งโต)' : ''}
            </b>
          </div>
          <div className="whBannerStat">
            <span className="whBannerK">🏪 ร้านค้า 5 หมวด Lv.{ind.mktLv}</span>
            <b className="whBannerV">
              วางขาย {ind.totalStock} ชิ้น (+{ind.mktBonusPct}%)
            </b>
          </div>
          <div className="whBannerStat">
            <span className="whBannerK">🧳 พ่อค้าพเนจร</span>
            <b className="whBannerV">{merchantBadgeLabel}</b>
          </div>
        </div>
        <div className="whBannerActs">
          <button
            type="button"
            className={`btn sec sm${sandboxOpen ? ' isActiveToggle' : ''}`}
            title="ปรับจำนวนทรัพยากรสำนักโดยตรง"
            onClick={() => setSandboxOpen(true)}
          >
            🎛️ ปรับทรัพยากร
          </button>
        </div>
      </div>

      <SectSubTabBar
        items={[
          { id: 'overview', icon: '🏭', label: 'โรงผลิต & คลัง' },
          {
            id: 'process',
            icon: '⚙️',
            label: 'โรงแปรรูป',
            badge: ind.jobs.length,
          },
          {
            id: 'shops',
            icon: '🏪',
            label: 'ร้านค้า 5 หมวด',
            badge: ind.totalStock,
          },
          {
            id: 'merchant',
            icon: '🧳',
            label: 'พ่อค้าพเนจร',
            badge: ind.merchant.active ? 1 : 0,
          },
        ]}
        active={whTab}
        onChange={setWhTab}
        ariaLabel="หมวดคลังแปรรูปและร้านค้า"
      />

      {whTab === 'overview' && (
        <>
          <div className="cardSection">
            <div className="cardSecHead">
              <span>🏭 โรงผลิตทรัพยากรเก่า & แปลงผัก</span>
              <span className="cardSecMeta">
                พร้อมเก็บ {readyNodesCount}/{totalNodesCount} จุด
              </span>
            </div>
            <div className="whGrid isFive">
              {basicRes.map((r) => {
                const pct = r.cap
                  ? Math.max(0, Math.min(100, Math.round((r.val / r.cap) * 100)))
                  : 100;
                const isNearCap = r.cap != null && pct >= 90;
                return (
                  <div key={r.key} className={`whCard${isNearCap ? ' isNearCap' : ''}`}>
                    <div className="whCardTop">
                      <span>
                        {r.icon} {r.name}
                      </span>
                      <span className="whVal">
                        {r.val.toLocaleString('en')}
                        {r.cap != null && <small>/{r.cap.toLocaleString('en')}</small>}
                      </span>
                    </div>
                    {r.cap != null && (
                      <div className="whBar">
                        <div
                          className="whBarFill"
                          style={{
                            width: `${pct}%`,
                            background: isNearCap ? '#f4c654' : r.color,
                          }}
                        />
                      </div>
                    )}
                    <div className="whMetaLine">
                      <span>{r.nodeLabel}</span>
                      {r.cap != null ? (
                        <span className={isNearCap ? 'isWarnText' : ''}>
                          {isNearCap ? `เต็ม ${pct}%` : `${pct}%`}
                        </span>
                      ) : (
                        <span>ไม่จำกัด</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="cardSection">
            <div className="cardSecHead">
              <span>💰 ท้องพระคลัง & สถิติการค้า</span>
              <span className="cardSecMeta">
                แปรรูปแล้ว {ind.totalProcessed.toLocaleString('en')} · ขายรวม{' '}
                {ind.totalSoldCoins.toLocaleString('en')} 🪙
              </span>
            </div>
            <div className="whTreasuryRow">
              <div className="whTreasuryCard">
                <div className="whCardTop">
                  <span>🪙 เหรียญสำนัก</span>
                  <span className="whVal">{Math.floor(engine.gems).toLocaleString('en')}</span>
                </div>
                <div className="whSub">สร้างตึก · ทะลวงขั้น · รับศิษย์</div>
              </div>
              <div className="whTreasuryCard">
                <div className="whCardTop">
                  <span>🔮 แก่นอสูร</span>
                  <span className="whVal">{Math.floor(st.es).toLocaleString('en')}</span>
                </div>
                <div className="whSub">พัฒนาสำนัก · หลอมยันต์เปลี่ยนสาย</div>
              </div>
              <div className="whTreasuryCard">
                <div className="whCardTop">
                  <span>📜 ยันต์เปลี่ยนสาย</span>
                  <span className="whVal">{engine.sect.getLineageScrolls().toLocaleString('en')}</span>
                </div>
                <div className="whTreasuryFoot">
                  <div className="whSub">เปลี่ยนสาย (บอส/หอคอย/หีบ)</div>
                  <button
                    type="button"
                    className="whSellBtn"
                    disabled={
                      engine.gems < LINEAGE_SCROLL_CRAFT_COST.gems ||
                      st.es < LINEAGE_SCROLL_CRAFT_COST.es
                    }
                    onClick={() => {
                      if (engine.craftLineageScroll()) onRefresh();
                    }}
                  >
                    +1 ({LINEAGE_SCROLL_CRAFT_COST.gems}🪙+{LINEAGE_SCROLL_CRAFT_COST.es}🔮)
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="whAutoNote">
            🏡 ชาวบ้านเก็บไม้/หิน/ดิน/น้ำจากโรงผลิตเก่าและผักจากแปลง มาแปรรูปที่คลังแล้ววางขายอัตโนมัติ
          </div>
        </>
      )}

      {whTab === 'process' && (
        <>
          <div className="cardSection">
            <div className="whProcBar">
              <div className="whProcStats">
                <b>⚙️ โต๊ะแปรรูปคลัง ({ind.jobs.length}/{ind.maxSlots} ช่อง)</b>
                <span>
                  👷 ชาวบ้านประจำคลัง {ind.activeWorkerCount} คน · ความเร็ว ×
                  {ind.speedMult.toFixed(2)}
                </span>
              </div>
              <button
                type="button"
                className={`btn sm${ind.autoProcess ? '' : ' sec'}`}
                onClick={() => {
                  engine.toggleIndustryAuto();
                  onRefresh();
                }}
              >
                {ind.autoProcess ? '🤖 แปรรูปอัตโนมัติ: เปิด' : '⏸️ แปรรูปอัตโนมัติ: ปิด'}
              </button>
            </div>

            {ind.maxSlots <= 0 ? (
              <div className="whEmptyBox">ยังไม่มีหอคลังแปรรูป กรุณาสร้างหอคลังก่อน</div>
            ) : (
              <div className="whSlotGrid">
                {Array.from({ length: ind.maxSlots }).map((_, slotIdx) => {
                  const job = ind.jobs.find((j) => j.slotIdx === slotIdx);
                  if (!job) {
                    return (
                      <div key={slotIdx} className="whSlotCard isIdle">
                        <div className="whSlotHead">
                          <span>ช่องแปรรูป #{slotIdx + 1}</span>
                          <small>ว่าง</small>
                        </div>
                        <div className="whSlotIdleTxt">
                          {ind.autoProcess ? 'รอวัตถุดิบหรือคิวถัดไป...' : 'กดสั่งแปรรูปจากสูตรด้านล่าง'}
                        </div>
                      </div>
                    );
                  }
                  return (
                    <div key={slotIdx} className="whSlotCard isActive">
                      <div className="whSlotHead">
                        <span>
                          {job.icon} {job.name}
                        </span>
                        <button
                          type="button"
                          className="whCancelBtn"
                          title="ยกเลิกและคืนวัตถุดิบ"
                          onClick={() => {
                            engine.cancelProcessingJob(slotIdx);
                            onRefresh();
                          }}
                        >
                          ✕ คืนของ
                        </button>
                      </div>
                      <div className="whBar">
                        <div
                          className="whBarFill"
                          style={{ width: `${job.pct}%`, background: '#f2c357' }}
                        />
                      </div>
                      <div className="whMetaLine">
                        <span>กำลังแปรรูป {job.pct}%</span>
                        <span>เหลือ {Math.max(1, Math.ceil(job.remSec))} วิ</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {ind.manualQueue.length > 0 && (
              <div className="whQueueRow">
                <span className="whQueueLbl">📥 คิวสั่งทำ ({ind.manualQueue.length}/6):</span>
                {ind.manualQueue.map((q) => (
                  <button
                    key={`${q.recipeId}-${q.idx}`}
                    type="button"
                    className="whQueueChip"
                    title="คลิกเพื่อลบออกจากคิว"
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
          </div>

          <div className="cardSection">
            <div className="cardSecHead">
              <span>📜 ตำรับแปรรูป 5 หมวด (15 ชนิด)</span>
              <span className="cardSecMeta">อัปเกรดคลังปลดล็อกตำรับขั้นสูง & เพิ่มช่อง</span>
            </div>
            <div className="whRecipeCats">
              {ind.categories.map((cat) => (
                <div key={cat.id} className="whRecipeCatBlock">
                  <div className="whRecipeCatHead">
                    <span>
                      {cat.icon} {cat.name}
                    </span>
                    <small>วางแผง {cat.totalStock}/{cat.cap}</small>
                  </div>
                  <div className="whRecipeGrid">
                    {cat.recipes.map((rec) => (
                      <div
                        key={rec.id}
                        className={`whRecipeCard${rec.locked ? ' isLocked' : ''}`}
                      >
                        <div className="whRecipeTop">
                          <span className="whRecipeName">
                            {rec.icon} {rec.name}
                          </span>
                          <span className="whRecipePrice">🪙{rec.unitSellPrice}</span>
                        </div>
                        <div className="whRecipeInputs">
                          {(Object.entries(rec.inputs) as [RawResourceKey, number][]).map(
                            ([rk, amt]) => (
                              <span key={rk} className="whInputPill">
                                {RAW_RESOURCE_META[rk].icon}
                                {amt}
                              </span>
                            )
                          )}
                          <span className="whTimePill">⏱️ {rec.effectiveDurationSec}วิ</span>
                        </div>
                        <div className="whRecipeFoot">
                          <span className="whStockMini">ในร้าน: {rec.stock}</span>
                          {rec.locked ? (
                            <span className="whLockTxt">คลัง Lv.{rec.minWarehouseLv}</span>
                          ) : (
                            <button
                              type="button"
                              className="whSellBtn"
                              onClick={() => {
                                engine.queueProcessingRecipe(rec.id);
                                onRefresh();
                              }}
                            >
                              + แปรรูป
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {whTab === 'shops' && (
        <div className="cardSection">
          <div className="cardSecHead">
            <span>🏪 ตลาดร้านค้า 5 หมวด (Lv.{ind.mktLv})</span>
            <span className="cardSecMeta">
              โบนัสราคาขาย +{ind.mktBonusPct}% · เปิด/ปิดหมวดเพื่อคุมการผลิตอัตโนมัติ
            </span>
          </div>
          <div className="whShopGrid">
            {ind.categories.map((cat) => (
              <div key={cat.id} className={`whShopCard${cat.enabled ? '' : ' isPaused'}`}>
                <div className="whShopHead">
                  <div>
                    <b>
                      {cat.icon} {cat.name}
                    </b>
                    <div className="whShopDesc">{cat.desc}</div>
                  </div>
                  <div className="whShopHeadRight">
                    <span className="whShopCap">
                      {cat.totalStock}/{cat.cap} ชิ้น
                    </span>
                    <button
                      type="button"
                      className={`btn sm${cat.enabled ? '' : ' sec'}`}
                      onClick={() => {
                        engine.toggleShopCategory(cat.id);
                        onRefresh();
                      }}
                    >
                      {cat.enabled ? 'เติมอัตโนมัติ' : 'พักหมวด'}
                    </button>
                  </div>
                </div>
                <div className="whShopItems">
                  {cat.recipes.map((rec) => (
                    <div key={rec.id} className="whShopItemRow">
                      <span className="whShopItemName">
                        {rec.icon} {rec.name}
                      </span>
                      <span className="whShopItemPrice">🪙{rec.unitSellPrice}/ชิ้น</span>
                      <span className={`whShopItemQty${rec.stock > 0 ? ' hasStock' : ''}`}>
                        สต็อก {rec.stock}
                      </span>
                      <button
                        type="button"
                        className="whSellBtn"
                        disabled={rec.locked}
                        onClick={() => {
                          engine.queueProcessingRecipe(rec.id);
                          onRefresh();
                        }}
                      >
                        {rec.locked ? `Lv.${rec.minWarehouseLv}` : '+ ผลิต'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {whTab === 'merchant' && (
        <>
          <div className="cardSection">
            <div className="whMerchHero">
              <div className="whMerchAvatar" aria-hidden="true">
                🧳
              </div>
              <div className="whMerchInfo">
                <b>
                  {ind.merchant.active
                    ? `${ind.merchant.merchantName} — ${ind.merchant.merchantTitle}`
                    : 'รอพ่อค้าแม่ค้าพเนจรเดินทางมาแวะ'}
                </b>
                <p>
                  {ind.merchant.active
                    ? ind.merchant.phase === 'browsing'
                      ? `กำลังเลือกหยิบสินค้าแบบสุ่มจำนวนจากแผง (อีก ${Math.max(1, Math.ceil(ind.merchant.phaseT))} วิจะจ่ายเหรียญ)`
                      : ind.merchant.phase === 'leaving'
                      ? 'ซื้อสินค้าเรียบร้อยแล้ว กำลังเดินทางออกจากเกาะสำนัก'
                      : 'กำลังเดินเข้ามาที่ตลาดร้านค้า 5 หมวดบนเกาะสำนัก'
                    : ind.totalStock > 0
                    ? `มีสินค้าวางขายแล้ว ${ind.totalStock} ชิ้น พ่อค้าคนถัดไปจะแวะมาในอีก ${Math.max(1, Math.ceil(ind.merchant.nextVisitInSec))} วิ`
                    : 'ยังไม่มีสินค้าแปรรูปวางขาย — เมื่อผลิตสินค้าเข้าแผง พ่อค้าจะแวะมาซื้อเป็นระยะ'}
                </p>
              </div>
              <div className="whMerchKpis">
                <div>
                  <span>ขายแล้วทั้งหมด</span>
                  <b>{ind.totalSoldItems.toLocaleString('en')} ชิ้น</b>
                </div>
                <div>
                  <span>รายได้จากร้านค้า</span>
                  <b>🪙 {ind.totalSoldCoins.toLocaleString('en')}</b>
                </div>
              </div>
            </div>
          </div>

          <div className="cardSection">
            <div className="cardSecHead">
              <span>🧾 บันทึกการซื้อขายล่าสุด ({ind.merchant.history.length})</span>
              <span className="cardSecMeta">พ่อค้าแวะมาซื้อแบบสุ่มชนิดและจำนวน</span>
            </div>
            {ind.merchant.history.length === 0 ? (
              <div className="whEmptyBox">
                ยังไม่มีพ่อค้ามาซื้อสินค้า รอชาวบ้านแปรรูปสินค้าขึ้นแผงสักครู่
              </div>
            ) : (
              <div className="whMerchHistList">
                {ind.merchant.history.map((rec) => (
                  <div key={rec.id} className="whMerchHistCard">
                    <div className="whMerchHistTop">
                      <span>
                        🧳 <b>{rec.merchantName}</b> <small>({rec.merchantTitle})</small>
                      </span>
                      <b className="whMerchEarn">
                        เหมา {rec.totalQty} ชิ้น · +🪙{rec.totalCoins.toLocaleString('en')}
                      </b>
                    </div>
                    <div className="whMerchItems">
                      {rec.items.map((it) => (
                        <span key={`${rec.id}-${it.recipeId}`} className="whMerchPill">
                          {it.icon} {it.name} ×{it.qty} (+🪙{it.totalCoins})
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {sandboxOpen && (
        <div className="detailInspectBackdrop" onClick={() => setSandboxOpen(false)}>
          <div className="detailInspectSheet whSandboxSheet" onClick={(e) => e.stopPropagation()}>
            <div className="detailInspectHead">
              <b>🎛️ ปรับทรัพยากรสำนัก</b>
              <button
                type="button"
                className="detailInspectClose"
                aria-label="ปิดตัวปรับทรัพยากร"
                onClick={() => setSandboxOpen(false)}
              >
                ✕
              </button>
            </div>

            <div className="whStepBar">
              <div className="whStepGroup">
                <span className="whStepLabel">ขั้นปรับ:</span>
                {[10, 100, 1000, 10000].map((v) => (
                  <button
                    key={v}
                    type="button"
                    className={`whStepBtn${adjStep === v ? ' isOn' : ''}`}
                    onClick={() => setAdjStep(v)}
                  >
                    ±{v.toLocaleString('en')}
                  </button>
                ))}
              </div>
              <div className="whStepGroup">
                <button
                  type="button"
                  className="whAdjBtn isSub"
                  onClick={() => handleAdjAll(-adjStep)}
                >
                  −ทั้งหมด
                </button>
                <button
                  type="button"
                  className="whAdjBtn isAdd"
                  onClick={() => handleAdjAll(adjStep)}
                >
                  +ทั้งหมด
                </button>
              </div>
            </div>

            <div className="whSandboxGrid">
              {[
                ...basicRes.map((r) => ({
                  key: r.key,
                  icon: r.icon,
                  name: r.name,
                  val: r.val,
                })),
                {
                  key: 'gems' as ResourceAdjustKey,
                  icon: '🪙',
                  name: 'เหรียญสำนัก',
                  val: Math.floor(engine.gems),
                },
                {
                  key: 'es' as ResourceAdjustKey,
                  icon: '🔮',
                  name: 'แก่นอสูร',
                  val: Math.floor(st.es),
                },
                {
                  key: 'lineageScrolls' as ResourceAdjustKey,
                  icon: '📜',
                  name: 'ยันต์เปลี่ยนสาย',
                  val: engine.sect.getLineageScrolls(),
                },
              ].map((item) => (
                <div key={item.key} className="whSandboxRow">
                  <span className="whSandboxName">
                    {item.icon} {item.name}
                  </span>
                  <b className="whSandboxVal">{item.val.toLocaleString('en')}</b>
                  <div className="whAdjRow">
                    <button
                      type="button"
                      className="whAdjBtn isSub"
                      disabled={item.val <= 0}
                      onClick={() => handleAdj(item.key, -adjStep)}
                    >
                      −{stepLabel}
                    </button>
                    <button
                      type="button"
                      className="whAdjBtn isAdd"
                      onClick={() => handleAdj(item.key, adjStep)}
                    >
                      +{stepLabel}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="detailInspectFoot">
              <button
                type="button"
                className="btn sec sm"
                onClick={() => setSandboxOpen(false)}
              >
                เสร็จสิ้น
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function fmtCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const hhmmss = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return d > 0 ? `${d} วัน ${hhmmss}` : hhmmss;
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
  const [tab, setTab] = useState<SectLevelTab>(initialTab);
  const [questTab, setQuestTab] = useState<SectQuestTab>(initialQuestTab);
  const [levelsView, setLevelsView] = useState<SectLevelsView>(initialLevelsView);
  const [manageView, setManageView] = useState<SectManageView>(initialManageView);
  const [storyPage, setStoryPage] = useState(() =>
    Math.max(0, engine.getUnlockedStoryKeys().length - 1)
  );
  const [, setLiveTick] = useState(0);
  const bodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setQuestTab(initialQuestTab);
  }, [initialQuestTab]);

  useEffect(() => {
    setLevelsView(initialLevelsView);
  }, [initialLevelsView]);

  useEffect(() => {
    setManageView(initialManageView);
  }, [initialManageView]);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }
    if (tab === 'story') {
      engine.markStoriesRead();
    }
  }, [tab, questTab, levelsView, manageView, engine]);

  useEffect(() => {
    const id = window.setInterval(() => setLiveTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const sl = engine.sect.getSectLevelState();
  const buffs = engine.sect.getSectLevelBuffs();
  const prosperity = engine.sect.getProsperityInfo();
  const daily = engine.sect.getSectDailyState();
  const weekly = engine.sect.getSectWeeklyState();
  const monthly = engine.sect.getSectMonthlyState();
  const milestones = engine.sect.getSectMilestones();
  const villagers = engine.sect.getSectVillagers();
  const eliteCount = engine.sect.el_().length;
  const sectCP = Math.round(engine.sect.sectCP());

  const unlockedKeys = engine.getUnlockedStoryKeys();
  const totalChapters = unlockedKeys.length;
  const safeStoryPage =
    totalChapters > 0 ? Math.max(0, Math.min(storyPage, totalChapters - 1)) : 0;
  const currentStoryKey = unlockedKeys[safeStoryPage];
  const currentStoryEntry = currentStoryKey !== undefined ? STORY[currentStoryKey] : null;

  const expPct =
    buffs.lv >= SECT_MAX_LEVEL
      ? 100
      : Math.max(0, Math.min(100, Math.round((buffs.exp / Math.max(1, buffs.need)) * 100)));

  const getPeriodMetrics = (quests: typeof daily.quests, bonusClaimed: boolean) => {
    const readyCount = quests.filter((q) => !q.claimed && q.cur >= q.target).length;
    const doneCount = quests.filter((q) => q.cur >= q.target).length;
    const allDone = doneCount >= quests.length;
    const bonusReady = allDone && !bonusClaimed;
    return {
      readyCount,
      doneCount,
      allDone,
      bonusReady,
      badge: readyCount + (bonusReady ? 1 : 0),
    };
  };

  const dailyMeta = getPeriodMetrics(daily.quests, daily.bonusClaimed);
  const weeklyMeta = getPeriodMetrics(weekly.quests, weekly.bonusClaimed);
  const monthlyMeta = getPeriodMetrics(monthly.quests, monthly.bonusClaimed);
  const periodTotalBadge = dailyMeta.badge + weeklyMeta.badge + monthlyMeta.badge;

  const commReadyCount = sl.commissions.filter((c) => c.cur >= c.target).length;
  const milestoneReadyCount = milestones.filter((m) => m.ready).length;
  const missionsBadge = commReadyCount + milestoneReadyCount;

  const unclaimedLevelCount = SECT_LEVEL_DEFS.filter(
    (def) => def.lv >= 2 && def.lv <= buffs.lv && !sl.claimedLevels.includes(def.lv)
  ).length;

  const totalMissionClaimable = periodTotalBadge + missionsBadge;

  const isPeriodQuestTab =
    questTab === 'daily' || questTab === 'weekly' || questTab === 'monthly';

  const activePeriodData =
    questTab === 'weekly'
      ? {
          period: 'weekly' as const,
          chestTitle: '🗓️ หีบพิชิตรายสัปดาห์',
          lv: weekly.questLv,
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
          period: 'monthly' as const,
          chestTitle: '🌕 มหาหีบประจำเดือน',
          lv: monthly.questLv,
          quests: monthly.quests,
          bonusClaimed: monthly.bonusClaimed,
          allBonus: getMonthlyAllClearBonus(monthly.questLv),
          countdown: fmtCountdown(getMsUntilNextMonth()),
          metrics: monthlyMeta,
          onClaimQuest: (id: string) => engine.claimMonthlyQuest(id),
          onClaimChest: () => engine.claimMonthlyAllBonus(),
        }
      : {
          period: 'daily' as const,
          chestTitle: '🌟 หีบพิชิตรายวัน',
          lv: daily.dailyLv,
          quests: daily.quests,
          bonusClaimed: daily.bonusClaimed,
          allBonus: getDailyAllClearBonus(daily.dailyLv),
          countdown: fmtCountdown(getMsUntilNextDay()),
          metrics: dailyMeta,
          onClaimQuest: (id: string) => engine.claimDailyQuest(id),
          onClaimChest: () => engine.claimDailyAllBonus(),
        };

  const diffMeta = getDailyDifficultyMeta(activePeriodData.lv);
  const nextLevelDef =
    buffs.lv < SECT_MAX_LEVEL
      ? SECT_LEVEL_DEFS.find((d) => d.lv === buffs.lv + 1) ?? null
      : null;
  const expRemaining = Math.max(0, buffs.need - buffs.exp);
  const trainingDummyCount = getTrainingDummyCount(buffs.lv);

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady cardSectLevel" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead sectLvHead">
          <div className="sectLvHeadTop">
            <div className="sectLvIdentity">
              <span
                className="sectLvBadgeIcon"
                style={{ borderColor: buffs.color }}
                aria-hidden="true"
              >
                {buffs.icon}
              </span>
              <div className="sectLvTitleBlock">
                <div className="sectLvTitleRow">
                  <h2>สำนัก</h2>
                  <span className="sectLvNumTag">Lv.{buffs.lv}</span>
                  <span className="sectTitleChip" style={{ color: buffs.color }}>
                    {buffs.title}
                  </span>
                  <span className="sectEraTag">· {prosperity.eraName}</span>
                </div>
                <div className="sectLvExpRow">
                  <div className="whBar sectLvExpBar">
                    <div
                      className="whBarFill"
                      style={{ width: `${expPct}%`, background: buffs.color }}
                    />
                  </div>
                  <span className="sectLvExpTxt">
                    {buffs.lv >= SECT_MAX_LEVEL
                      ? '✨ สูงสุด'
                      : `${buffs.exp.toLocaleString('en')}/${buffs.need.toLocaleString('en')} (${expPct}%)`}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="modalCloseX"
              aria-label="ปิดหน้าต่าง"
              onClick={onClose}
            >
              ✕
            </button>
          </div>

          <div className="sectLvStatsStrip" aria-label="สถานะและโบนัสสำนัก">
            <span title="จำนวนศิษย์เอกในสำนัก">
              👥 ศิษย์ <b>{eliteCount}/{buffs.maxDisciples}</b>
            </span>
            <span title="ชาวบ้านช่วยงานประจำสำนัก">
              🏡 ชาวบ้าน <b>{villagers.length}</b>
            </span>
            <span title="จำนวนหุ่นเป้าฝึกบนลานฝึกใหญ่">
              🎯 หุ่นฝึก <b>{trainingDummyCount}</b>
            </span>
            <span title="ความเร็วเก็บเกี่ยวและก่อสร้าง">
              ⚡ งาน <b>+{buffs.workSpdPct}%</b>
            </span>
            <span title="โบนัสเหรียญที่ได้เพิ่ม">
              🪙 เหรียญ <b>+{buffs.coinPct}%</b>
            </span>
            <span title="พลังรบรวมทั้งสำนัก">
              💥 CP <b>{sectCP.toLocaleString('en')}</b>
            </span>
          </div>

          <div className="tabs sectLvTabs" style={{ marginBottom: 0 }}>
            <button
              type="button"
              className={tab === 'quests' ? 'on' : ''}
              onClick={() => setTab('quests')}
            >
              <span>📜 ภารกิจ</span>
              {totalMissionClaimable > 0 && (
                <span className="sectTabDot">{totalMissionClaimable}</span>
              )}
            </button>
            <button
              type="button"
              className={tab === 'levels' ? 'on' : ''}
              onClick={() => setTab('levels')}
            >
              <span>🏯 เลเวล</span>
              {unclaimedLevelCount > 0 && (
                <span className="sectTabDot">{unclaimedLevelCount}</span>
              )}
            </button>
            <button
              type="button"
              className={tab === 'manage' ? 'on' : ''}
              onClick={() => setTab('manage')}
            >
              <span>📋 นโยบาย &amp; คลัง</span>
            </button>
            <button
              type="button"
              className={tab === 'story' ? 'on' : ''}
              onClick={() => {
                setStoryPage(Math.max(0, engine.getUnlockedStoryKeys().length - 1));
                engine.markStoriesRead();
                setTab('story');
              }}
            >
              <span>📖 เรื่องราว</span>
              {unreadStoryCount > 0 && (
                <span className="sectTabDot">{unreadStoryCount}</span>
              )}
            </button>
          </div>
        </div>

        <div ref={bodyRef} className="cardBody sectLvBody">
          {tab === 'quests' && (
            <div className="sectLvListWrap">
              <SectSubTabBar
                className="sectQuestSubBar"
                ariaLabel="หมวดภารกิจสำนัก"
                active={questTab}
                onChange={setQuestTab}
                items={[
                  { id: 'daily', icon: '📅', label: 'รายวัน', badge: dailyMeta.badge },
                  { id: 'weekly', icon: '🗓️', label: 'รายสัปดาห์', badge: weeklyMeta.badge },
                  { id: 'monthly', icon: '🌕', label: 'รายเดือน', badge: monthlyMeta.badge },
                  { id: 'commissions', icon: '📜', label: 'งานสำนัก', badge: commReadyCount },
                  { id: 'milestones', icon: '🏆', label: 'ปณิธาน', badge: milestoneReadyCount },
                ]}
              />

              {isPeriodQuestTab && (
                <>
                  <div className={`sectChestCard isPeriod-${activePeriodData.period}`}>
                    <div className="sectChestMain">
                      <div className="sectChestTitleRow">
                        <b>
                          {activePeriodData.chestTitle} ({activePeriodData.metrics.doneCount}/
                          {activePeriodData.quests.length})
                        </b>
                        <span className="sectDiffTag" style={{ color: diffMeta.color }}>
                          Lv.{activePeriodData.lv} · {diffMeta.label}
                        </span>
                        <span className="sectCountdownWrap">
                          ⏳ <b className="sectCountdownNum">{activePeriodData.countdown}</b>
                        </span>
                      </div>
                      <div className="sectInlineRewards">
                        <span className="isTicket">
                          🎫 +{activePeriodData.allBonus.tickets}
                        </span>
                        <span className="isSpecial">
                          📜 +{activePeriodData.allBonus.scrolls}
                        </span>
                        <span className="isExp">
                          ✨ +{activePeriodData.allBonus.exp.toLocaleString('en')}
                        </span>
                        <span>🪙 +{activePeriodData.allBonus.gems.toLocaleString('en')}</span>
                        <span>🔮 +{activePeriodData.allBonus.es}</span>
                        {activePeriodData.allBonus.recruits > 0 && (
                          <span className="isSpecial">
                            🎟️ +{activePeriodData.allBonus.recruits}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`btn sm sectChestBtn${activePeriodData.metrics.bonusReady ? '' : ' sec'}`}
                      disabled={!activePeriodData.metrics.bonusReady}
                      onClick={() => {
                        activePeriodData.onClaimChest();
                        onRefresh();
                      }}
                    >
                      {activePeriodData.bonusClaimed
                        ? '✓ รับแล้ว'
                        : activePeriodData.metrics.bonusReady
                        ? '🎁 รับหีบ'
                        : `${activePeriodData.metrics.doneCount}/5`}
                    </button>
                  </div>

                  <div className="sectQuestStack">
                    {activePeriodData.quests.map((dq) => {
                      const pct = Math.max(
                        0,
                        Math.min(100, Math.round((dq.cur / Math.max(1, dq.target)) * 100))
                      );
                      const isDone = dq.cur >= dq.target;
                      const isClaimed = Boolean(dq.claimed);
                      return (
                        <SectQuestRowItem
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
                          actionLabel={isClaimed ? '✓ แล้ว' : isDone ? 'รับ' : `${pct}%`}
                          actionDisabled={!isDone || isClaimed}
                          onAction={() => {
                            activePeriodData.onClaimQuest(dq.id);
                            onRefresh();
                          }}
                        />
                      );
                    })}
                  </div>
                </>
              )}

              {questTab === 'commissions' && (
                <div className="sectGroupBlock">
                  <div className="sectSubMetaLine">
                    <span>หมุนเวียนรับได้ต่อเนื่อง ({sl.commissions.length} งาน)</span>
                    <span>
                      ส่งแล้ว <b>{sl.completedCommissions.toLocaleString('en')}</b> งาน
                    </span>
                  </div>
                  <div className="sectQuestStack">
                    {sl.commissions.map((comm) => {
                      const pct = Math.max(
                        0,
                        Math.min(100, Math.round((comm.cur / Math.max(1, comm.target)) * 100))
                      );
                      const isDone = comm.cur >= comm.target;
                      return (
                        <SectQuestRowItem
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
                          actionLabel={isDone ? 'ส่งงาน' : `${pct}%`}
                          actionDisabled={!isDone}
                          onAction={() => {
                            engine.claimSectCommission(comm.id);
                            onRefresh();
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              {questTab === 'milestones' && (
                <div className="sectGroupBlock">
                  <div className="sectSubMetaLine">
                    <span>เป้าหมายความก้าวหน้าถาวรของสำนัก ({milestones.length} สาย)</span>
                    <span>
                      {milestoneReadyCount > 0
                        ? `พร้อมรับ ${milestoneReadyCount} ขั้น`
                        : 'สะสมต่อเนื่อง'}
                    </span>
                  </div>
                  <div className="sectQuestStack">
                    {milestones.map((m) => {
                      const pct = Math.max(
                        0,
                        Math.min(100, Math.round((m.cur / Math.max(1, m.target)) * 100))
                      );
                      return (
                        <SectQuestRowItem
                          key={m.id}
                          icon={m.icon}
                          title={m.title}
                          desc={m.desc}
                          cur={m.cur}
                          target={m.target}
                          rewardExp={m.rewardExp}
                          rewardGems={m.rewardGems}
                          rewardEs={m.rewardEs}
                          badgeText={`${Math.min(m.totalTiers, m.tierIdx + 1)}/${m.totalTiers}`}
                          isReady={m.ready}
                          isDone={m.allDone}
                          actionLabel={m.allDone ? '✓ ครบ' : m.ready ? 'รับ' : `${pct}%`}
                          actionDisabled={!m.ready}
                          onAction={() => {
                            engine.claimSectMilestone(m.id);
                            onRefresh();
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'levels' && (
            <div className="sectLvListWrap">
              <SectSubTabBar
                ariaLabel="มุมมองเลเวลสำนัก"
                active={levelsView}
                onChange={setLevelsView}
                items={[
                  {
                    id: 'roadmap',
                    label: `🏯 เส้นทาง Lv.1–${SECT_MAX_LEVEL}`,
                    badge: unclaimedLevelCount,
                  },
                  { id: 'villagers', label: `🏡 ชาวบ้าน (${villagers.length})` },
                ]}
              />

              {levelsView === 'roadmap' ? (
                <>
                  {nextLevelDef && (
                    <div className="sectNextGoalCard">
                      <div className="sectNextGoalLeft">
                        <span className="sectNextGoalKicker">
                          ถัดไป · ขาดอีก {expRemaining.toLocaleString('en')} EXP
                        </span>
                        <div className="sectNextGoalTitle">
                          <b>Lv.{nextLevelDef.lv}</b>
                          <span style={{ color: nextLevelDef.color }}>
                            {nextLevelDef.icon} {nextLevelDef.title}
                          </span>
                        </div>
                      </div>
                      <div className="sectNextGoalUnlocks">
                        <SectUnlockChips rewards={nextLevelDef.rewards} />
                        {nextLevelDef.rewards.starStones > 0 && (
                          <span className="isSpecial">🌟 +{nextLevelDef.rewards.starStones} ศิลาดารา</span>
                        )}
                        {nextLevelDef.rewards.gems > 0 && (
                          <span>🪙 +{nextLevelDef.rewards.gems.toLocaleString('en')}</span>
                        )}
                        {nextLevelDef.rewards.es > 0 && (
                          <span>🔮 +{nextLevelDef.rewards.es}</span>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="sectRoadmapStack">
                    {SECT_LEVEL_DEFS.map((def) => {
                      const reached = buffs.lv >= def.lv;
                      const claimed = def.lv === 1 || sl.claimedLevels.includes(def.lv);
                      const canClaim = def.lv >= 2 && reached && !claimed;
                      const isCurrent = def.lv === buffs.lv;
                      const r = def.rewards;
                      const matTotal = r.wood + r.stone + r.dirt + r.water + r.food;

                      return (
                        <div
                          key={def.lv}
                          className={`sectRoadRow${isCurrent ? ' isCurrent' : ''}${
                            canClaim ? ' isReady' : ''
                          }${!reached ? ' isLocked' : ''}`}
                        >
                          <div className="sectRoadLv">
                            <span className="sectRoadLvLine">
                              <span className="sectRoadLvNum">Lv.{def.lv}</span>
                              {isCurrent && <span className="sectRoadHereTag">ปัจจุบัน</span>}
                            </span>
                            <span className="sectRoadTitle" style={{ color: def.color }}>
                              {def.icon} {def.title}
                            </span>
                          </div>

                          <div className="sectRoadRewards">
                            {def.lv === 1 ? (
                              <span className="sectRoadStart">
                                จุดเริ่มต้นสำนัก · จุศิษย์ {r.maxDisciples} คน · หุ่นฝึก {r.trainingDummies} ตัว
                              </span>
                            ) : (
                              <div className="sectRoadInfo">
                                {(r.islandExpandStage != null ||
                                  r.discipleSlots > 0 ||
                                  r.villagers > 0 ||
                                  r.recruits > 0) && (
                                  <div className="sectRoadUnlocks">
                                    <SectUnlockChips rewards={r} />
                                  </div>
                                )}
                                <div className="sectRoadResLine">
                                  {r.starStones > 0 && (
                                    <span title="ศิลาดารา — ใช้อัพเกรดดาวตีบวก">🌟 +{r.starStones}</span>
                                  )}
                                  {r.gems > 0 && <span>🪙 +{r.gems.toLocaleString('en')}</span>}
                                  {r.es > 0 && <span>🔮 +{r.es}</span>}
                                  {matTotal > 0 && (
                                    <span
                                      title={`ไม้ +${r.wood} · หิน +${r.stone} · ดิน +${r.dirt} · น้ำ +${r.water} · อาหาร +${r.food}`}
                                    >
                                      📦 เสบียง +{matTotal.toLocaleString('en')}
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="sectRoadAct">
                            {def.lv === 1 ? (
                              <span className="sectRoadState isDone">เริ่มต้น</span>
                            ) : canClaim ? (
                              <button
                                type="button"
                                className="btn sm"
                                onClick={() => {
                                  engine.claimSectLevelReward(def.lv);
                                  onRefresh();
                                }}
                              >
                                รับ
                              </button>
                            ) : claimed ? (
                              <span className="sectRoadState isDone">✓ แล้ว</span>
                            ) : (
                              <span className="sectRoadState isLock">🔒</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="sectGroupBlock">
                  <div className="sectSubMetaLine">
                    <span>ชาวบ้านประจำสำนัก ({villagers.length} คน)</span>
                    <span>ช่วยเก็บเสบียงและสร้างตึก ไม่กินช่องศิษย์เอก</span>
                  </div>
                  {villagers.length === 0 ? (
                    <div className="sectEmptyHint">
                      ยังไม่มีชาวบ้านธรรมดา — ทำภารกิจเพิ่มเลเวลสำนักเป็น <b>Lv.2 「ก่อร่าง」</b> เพื่อรับชาวบ้านคนแรก!
                    </div>
                  ) : (
                    <div className="sectVillagerGrid">
                      {villagers.map((vil) => {
                        const stamPct = Math.max(
                          0,
                          Math.min(
                            100,
                            Math.round((vil.stamina / Math.max(1, vil.maxStamina)) * 100)
                          )
                        );
                        return (
                          <div
                            key={vil.vsIdx}
                            className={`sectVillagerCard${vil.tired ? ' isTired' : ''}`}
                          >
                            <div className="sectVillagerTop">
                              <span className="sectVillagerName" style={{ color: vil.specialtyColor }}>
                                {vil.specialtyIcon} {vil.name}
                              </span>
                              <button
                                type="button"
                                className="zoneJumpBtn"
                                onClick={() => {
                                  engine.followVillager(vil.vsIdx);
                                  onClose();
                                }}
                              >
                                👁️ ดู
                              </button>
                            </div>
                            <div className="sectVillagerMeta">
                              <span style={{ color: vil.rankColor, fontWeight: 700 }}>
                                Lv.{vil.rankLv} {vil.rankName}
                              </span>
                              <span>·</span>
                              <span>{vil.specialtyName}</span>
                              <span>·</span>
                              <span>
                                {vil.traitIcon} {vil.trait}
                              </span>
                              <span>·</span>
                              <span>
                                {vil.heightCm} ซม. · {vil.weightKg} กก.
                              </span>
                            </div>
                            <div className="sectVillagerStamRow">
                              <div className="whBar sectVillagerStamBar">
                                <div
                                  className={`whBarFill sectVillagerStamFill${vil.tired ? ' isTired' : ''}`}
                                  style={{ width: `${stamPct}%` }}
                                />
                              </div>
                              <span className="sectVillagerStamTxt">
                                {vil.tired ? '😮‍💨 พัก' : '⚡'} {vil.stamina}/{vil.maxStamina}
                              </span>
                            </div>
                            <div className="sectVillagerFoot">
                              <span className="sectVillagerAct">{vil.activity}</span>
                              <span className="sectVillagerSpd">
                                เก็บ×{vil.gatherSpd.toFixed(1)} · สร้าง×{vil.buildSpd.toFixed(1)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === 'manage' && (
            <div className="sectLvListWrap">
              <SectSubTabBar
                ariaLabel="การจัดการและคลังสำนัก"
                active={manageView}
                onChange={setManageView}
                items={[
                  { id: 'policy', label: '📋 นโยบาย & อัตโนมัติ' },
                  { id: 'warehouse', label: '📦 คลังทรัพยากร' },
                ]}
              />

              {manageView === 'policy' ? (
                <div className="sectPolicyWrap">
                  <SectPolicyContent engine={engine} onRefresh={onRefresh} />
                </div>
              ) : (
                <SectWarehouseContent engine={engine} onRefresh={onRefresh} />
              )}
            </div>
          )}

          {tab === 'story' && (
            <div className="sectLvListWrap">
              <div className="sectSubMetaLine">
                <span>📖 บันทึกตำนานสำนัก</span>
                <span>
                  ปลดล็อคแล้ว <b>{totalChapters}/{STORY_ORDER.length}</b> บท
                </span>
              </div>

              {STORY_ORDER.length > 0 && (
                <div className="sectStoryChapters" role="tablist" aria-label="บทเนื้อเรื่อง">
                  {STORY_ORDER.map((key, idx) => {
                    const unlockedIdx = unlockedKeys.indexOf(key);
                    const isUnlocked = unlockedIdx >= 0;
                    const isActive = isUnlocked && unlockedIdx === safeStoryPage;
                    const chLabel = idx === 0 ? 'บทนำ' : `บทที่ ${idx}`;
                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={!isUnlocked}
                        className={`sectStoryChBtn${isActive ? ' on' : ''}`}
                        onClick={() => {
                          if (isUnlocked) setStoryPage(unlockedIdx);
                        }}
                      >
                        {isUnlocked ? chLabel : `🔒 ${chLabel}`}
                      </button>
                    );
                  })}
                </div>
              )}

              {!currentStoryEntry ? (
                <div className="storyScrollPanel">
                  <div className="storyProse">
                    <p>ยังไม่มีบันทึกเนื้อเรื่องในตอนนี้</p>
                  </div>
                </div>
              ) : (
                <article key={currentStoryKey} className="storyScrollPanel">
                  <div className="storyKicker">{currentStoryEntry.chapter}</div>
                  <h3 className="storyChapterTitle">{currentStoryEntry.title}</h3>
                  <div className="storyProse">
                    {currentStoryEntry.paragraphs.map((para, idx) => (
                      <p key={idx}>{para}</p>
                    ))}
                  </div>
                  {currentStoryEntry.objective && (
                    <div className="storyObjective">
                      <span className="storyObjectiveLabel">เป้าหมาย</span>
                      <span className="storyObjectiveText">{currentStoryEntry.objective}</span>
                    </div>
                  )}
                </article>
              )}
            </div>
          )}
        </div>

        {((totalMissionClaimable > 0 && tab === 'quests') ||
          (unclaimedLevelCount > 0 && tab === 'levels') ||
          (tab === 'story' && totalChapters > 1)) && (
          <div className="cardFoot">
            {totalMissionClaimable > 0 && tab === 'quests' && (
              <button
                type="button"
                className="btn sm"
                onClick={() => {
                  engine.claimAllSectMissions();
                  onRefresh();
                }}
              >
                🎁 รับภารกิจทั้งหมด ({totalMissionClaimable})
              </button>
            )}
            {unclaimedLevelCount > 0 && tab === 'levels' && (
              <button
                type="button"
                className="btn sm"
                onClick={() => {
                  engine.claimAllSectLevelRewards();
                  onRefresh();
                }}
              >
                🎁 รับรางวัลทั้งหมด ({unclaimedLevelCount})
              </button>
            )}
            {tab === 'story' && totalChapters > 1 && (
              <div className="storyPager">
                <button
                  type="button"
                  className="btn sec sm storyPagerBtn"
                  disabled={safeStoryPage <= 0}
                  onClick={() => setStoryPage(Math.max(0, safeStoryPage - 1))}
                >
                  ◀ ก่อนหน้า
                </button>
                <span className="storyPagerStat">
                  {safeStoryPage + 1}/{totalChapters}
                </span>
                <button
                  type="button"
                  className="btn sec sm storyPagerBtn"
                  disabled={safeStoryPage >= totalChapters - 1}
                  onClick={() => setStoryPage(Math.min(totalChapters - 1, safeStoryPage + 1))}
                >
                  ถัดไป ▶
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
