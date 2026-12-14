import { useEffect, useRef, useState } from 'react';
import { STORY, STORY_ORDER } from '../game/constants';
import type { SkySectEngine } from '../game/engine';
import {
  getDailyAllClearBonus,
  getDailyDifficultyMeta,
  getMonthlyAllClearBonus,
  getMsUntilNextDay,
  getMsUntilNextMonth,
  getMsUntilNextWeek,
  getWeeklyAllClearBonus,
  SECT_LEVEL_DEFS,
  SECT_MAX_LEVEL,
} from '../game/sectLevel';
import type { SectQuestPeriod } from '../types/game';

export type SectLevelTab = 'daily' | 'missions' | 'levels' | 'story';
export type SectLevelsView = 'roadmap' | 'villagers';
type SectMissionsView = 'commissions' | 'milestones';

interface SectLevelModalProps {
  engine: SkySectEngine;
  initialTab?: SectLevelTab;
  initialLevelsView?: SectLevelsView;
  unreadStoryCount?: number;
  onClose: () => void;
  onRefresh: () => void;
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
  initialTab = 'daily',
  initialLevelsView = 'roadmap',
  unreadStoryCount = 0,
  onClose,
  onRefresh,
}: SectLevelModalProps) {
  const [tab, setTab] = useState<SectLevelTab>(initialTab);
  const [missionsView, setMissionsView] = useState<SectMissionsView>('commissions');
  const [levelsView, setLevelsView] = useState<SectLevelsView>(initialLevelsView);
  const [questPeriod, setQuestPeriod] = useState<SectQuestPeriod>('daily');
  const [storyPage, setStoryPage] = useState(() =>
    Math.max(0, engine.getUnlockedStoryKeys().length - 1)
  );
  const [, setLiveTick] = useState(0);
  const bodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setLevelsView(initialLevelsView);
  }, [initialLevelsView]);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }
    if (tab === 'story') {
      engine.markStoriesRead();
    }
  }, [tab, questPeriod, missionsView, levelsView, engine]);

  useEffect(() => {
    const id = window.setInterval(() => setLiveTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const sl = engine.sect.getSectLevelState();
  const buffs = engine.sect.getSectLevelBuffs();
  const daily = engine.sect.getSectDailyState();
  const weekly = engine.sect.getSectWeeklyState();
  const monthly = engine.sect.getSectMonthlyState();
  const milestones = engine.sect.getSectMilestones();
  const villagers = engine.sect.getSectVillagers();
  const eliteCount = engine.sect.el_().length;

  const unlockedKeys = engine.getUnlockedStoryKeys();
  const totalChapters = unlockedKeys.length;
  const safeStoryPage = totalChapters > 0 ? Math.max(0, Math.min(storyPage, totalChapters - 1)) : 0;
  const currentStoryKey = unlockedKeys[safeStoryPage];
  const currentStoryEntry = currentStoryKey !== undefined ? STORY[currentStoryKey] : null;

  const expPct =
    buffs.lv >= SECT_MAX_LEVEL
      ? 100
      : Math.max(0, Math.min(100, Math.round((buffs.exp / Math.max(1, buffs.need)) * 100)));

  const getPeriodMetrics = (
    quests: typeof daily.quests,
    bonusClaimed: boolean
  ) => {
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

  const activePeriodData =
    questPeriod === 'daily'
      ? {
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
        }
      : questPeriod === 'weekly'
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
      : {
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
        };

  const diffMeta = getDailyDifficultyMeta(activePeriodData.lv);
  const nextLevelDef =
    buffs.lv < SECT_MAX_LEVEL
      ? SECT_LEVEL_DEFS.find((d) => d.lv === buffs.lv + 1) ?? null
      : null;
  const expRemaining = Math.max(0, buffs.need - buffs.exp);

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
                  <h2>เลเวลสำนัก</h2>
                  <span className="sectLvNumTag">Lv.{buffs.lv}</span>
                  <span className="sectTitleChip" style={{ color: buffs.color }}>
                    {buffs.title}
                  </span>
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

          <div className="sectLvStatsStrip" aria-label="โบนัสประจำเลเวลสำนัก">
            <span title="จำนวนศิษย์เอกในสำนัก">
              👥 ศิษย์ <b>{eliteCount}/{buffs.maxDisciples}</b>
            </span>
            <span title="ชาวบ้านช่วยงานประจำสำนัก">
              🏡 ชาวบ้าน <b>{villagers.length}</b>
            </span>
            <span title="โบนัสพลังต่อสู้ทั้งหมด">
              ⚔️ รบ <b>+{buffs.combatPct}%</b>
            </span>
            <span title="ความเร็วเก็บเกี่ยวและก่อสร้าง">
              ⚡ งาน <b>+{buffs.workSpdPct}%</b>
            </span>
            <span title="โบนัสเหรียญที่ได้เพิ่ม">
              🪙 เหรียญ <b>+{buffs.coinPct}%</b>
            </span>
          </div>

          <div className="tabs sectLvTabs" style={{ marginBottom: 0 }}>
            <button
              type="button"
              className={tab === 'daily' ? 'on' : ''}
              onClick={() => setTab('daily')}
            >
              <span>📅 รายรอบ</span>
              {periodTotalBadge > 0 && <span className="sectTabDot">{periodTotalBadge}</span>}
            </button>
            <button
              type="button"
              className={tab === 'missions' ? 'on' : ''}
              onClick={() => setTab('missions')}
            >
              <span>📜 ภารกิจ</span>
              {missionsBadge > 0 && <span className="sectTabDot">{missionsBadge}</span>}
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
          {tab === 'daily' && (
            <div className="sectLvListWrap">
              <div className="sectPeriodBar" role="tablist" aria-label="รอบภารกิจ">
                {(
                  [
                    { id: 'daily' as const, icon: '📅', label: 'รายวัน', badge: dailyMeta.badge },
                    { id: 'weekly' as const, icon: '🗓️', label: 'รายสัปดาห์', badge: weeklyMeta.badge },
                    { id: 'monthly' as const, icon: '🌕', label: 'รายเดือน', badge: monthlyMeta.badge },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    aria-selected={questPeriod === p.id}
                    className={`sectSubPill${questPeriod === p.id ? ' on' : ''}`}
                    onClick={() => setQuestPeriod(p.id)}
                  >
                    <span aria-hidden="true">{p.icon}</span>
                    <span>{p.label}</span>
                    {p.badge > 0 && <span className="sectTabDot">{p.badge}</span>}
                  </button>
                ))}
              </div>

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
                  const tk = Math.max(0, Math.floor(dq.rewardTickets || 0));
                  return (
                    <div
                      key={dq.id}
                      className={`sectQuestRow${isClaimed ? ' isDone' : isDone ? ' isReady' : ''}`}
                    >
                      <div className="sectQuestIcon">{dq.icon}</div>
                      <div className="sectQuestMain">
                        <div className="sectQuestHead">
                          <b>{dq.title}</b>
                          <span className="sectQuestCount">
                            {dq.cur.toLocaleString('en')}/{dq.target.toLocaleString('en')}
                          </span>
                        </div>
                        <div className="sectQuestDesc">{dq.desc}</div>
                        <div className="sectQuestFootRow">
                          <div className="whBar sectQuestBar">
                            <div
                              className="whBarFill"
                              style={{
                                width: `${pct}%`,
                                background: isDone ? '#6cf0a0' : '#f0b848',
                              }}
                            />
                          </div>
                          <div className="sectInlineRewards isCompact">
                            {tk > 0 && <span className="isTicket">🎫+{tk}</span>}
                            <span className="isExp">✨+{dq.rewardExp.toLocaleString('en')}</span>
                            <span>🪙+{dq.rewardGems.toLocaleString('en')}</span>
                            {dq.rewardEs ? <span>🔮+{dq.rewardEs}</span> : null}
                          </div>
                        </div>
                      </div>
                      <div className="sectQuestAct">
                        <button
                          type="button"
                          className={`btn sm${isDone && !isClaimed ? '' : ' sec'}`}
                          disabled={!isDone || isClaimed}
                          onClick={() => {
                            activePeriodData.onClaimQuest(dq.id);
                            onRefresh();
                          }}
                        >
                          {isClaimed ? '✓ แล้ว' : isDone ? 'รับ' : `${pct}%`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'missions' && (
            <div className="sectLvListWrap">
              <div className="sectSubBar" role="tablist" aria-label="หมวดภารกิจสำนัก">
                <button
                  type="button"
                  role="tab"
                  aria-selected={missionsView === 'commissions'}
                  className={`sectSubPill${missionsView === 'commissions' ? ' on' : ''}`}
                  onClick={() => setMissionsView('commissions')}
                >
                  <span>📜 งานสำนัก ({sl.commissions.length})</span>
                  {commReadyCount > 0 && <span className="sectTabDot">{commReadyCount}</span>}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={missionsView === 'milestones'}
                  className={`sectSubPill${missionsView === 'milestones' ? ' on' : ''}`}
                  onClick={() => setMissionsView('milestones')}
                >
                  <span>🏆 ปณิธาน ({milestones.length})</span>
                  {milestoneReadyCount > 0 && (
                    <span className="sectTabDot">{milestoneReadyCount}</span>
                  )}
                </button>
              </div>

              {missionsView === 'commissions' ? (
                <div className="sectGroupBlock">
                  <div className="sectSubMetaLine">
                    <span>หมุนเวียนรับได้ต่อเนื่อง</span>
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
                        <div
                          key={comm.id}
                          className={`sectQuestRow${isDone ? ' isReady' : ''}`}
                        >
                          <div className="sectQuestIcon">{comm.icon}</div>
                          <div className="sectQuestMain">
                            <div className="sectQuestHead">
                              <b>{comm.title}</b>
                              <span className="sectQuestCount">
                                {comm.cur.toLocaleString('en')}/{comm.target.toLocaleString('en')}
                              </span>
                            </div>
                            <div className="sectQuestDesc">{comm.desc}</div>
                            <div className="sectQuestFootRow">
                              <div className="whBar sectQuestBar">
                                <div
                                  className="whBarFill"
                                  style={{
                                    width: `${pct}%`,
                                    background: isDone ? '#6cf0a0' : '#f0b848',
                                  }}
                                />
                              </div>
                              <div className="sectInlineRewards isCompact">
                                <span className="isExp">
                                  ✨+{comm.rewardExp.toLocaleString('en')}
                                </span>
                                <span>🪙+{comm.rewardGems.toLocaleString('en')}</span>
                                {comm.rewardEs ? <span>🔮+{comm.rewardEs}</span> : null}
                              </div>
                            </div>
                          </div>
                          <div className="sectQuestAct">
                            <button
                              type="button"
                              className={`btn sm${isDone ? '' : ' sec'}`}
                              disabled={!isDone}
                              onClick={() => {
                                engine.claimSectCommission(comm.id);
                                onRefresh();
                              }}
                            >
                              {isDone ? 'ส่งงาน' : `${pct}%`}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="sectGroupBlock">
                  <div className="sectSubMetaLine">
                    <span>เป้าหมายความก้าวหน้าถาวรของสำนัก</span>
                    <span>
                      {milestoneReadyCount > 0 ? `พร้อมรับ ${milestoneReadyCount} ขั้น` : 'สะสมต่อเนื่อง'}
                    </span>
                  </div>
                  <div className="sectQuestStack">
                    {milestones.map((m) => {
                      const pct = Math.max(
                        0,
                        Math.min(100, Math.round((m.cur / Math.max(1, m.target)) * 100))
                      );
                      return (
                        <div
                          key={m.id}
                          className={`sectQuestRow${m.allDone ? ' isDone' : m.ready ? ' isReady' : ''}`}
                        >
                          <div className="sectQuestIcon">{m.icon}</div>
                          <div className="sectQuestMain">
                            <div className="sectQuestHead">
                              <span className="sectQuestTitlePair">
                                <b>{m.title}</b>
                                <span className="sectQuestStep">
                                  {Math.min(m.totalTiers, m.tierIdx + 1)}/{m.totalTiers}
                                </span>
                              </span>
                              <span className="sectQuestCount">
                                {m.cur.toLocaleString('en')}/{m.target.toLocaleString('en')}
                              </span>
                            </div>
                            <div className="sectQuestDesc">{m.desc}</div>
                            <div className="sectQuestFootRow">
                              <div className="whBar sectQuestBar">
                                <div
                                  className="whBarFill"
                                  style={{
                                    width: `${pct}%`,
                                    background: m.ready || m.allDone ? '#6cf0a0' : '#f0b848',
                                  }}
                                />
                              </div>
                              <div className="sectInlineRewards isCompact">
                                <span className="isExp">
                                  ✨+{m.rewardExp.toLocaleString('en')}
                                </span>
                                <span>🪙+{m.rewardGems.toLocaleString('en')}</span>
                                {m.rewardEs ? <span>🔮+{m.rewardEs}</span> : null}
                              </div>
                            </div>
                          </div>
                          <div className="sectQuestAct">
                            <button
                              type="button"
                              className={`btn sm${m.ready ? '' : ' sec'}`}
                              disabled={!m.ready}
                              onClick={() => {
                                engine.claimSectMilestone(m.id);
                                onRefresh();
                              }}
                            >
                              {m.allDone ? '✓ ครบ' : m.ready ? 'รับ' : `${pct}%`}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'levels' && (
            <div className="sectLvListWrap">
              <div className="sectSubBar" role="tablist" aria-label="มุมมองเลเวลสำนัก">
                <button
                  type="button"
                  role="tab"
                  aria-selected={levelsView === 'roadmap'}
                  className={`sectSubPill${levelsView === 'roadmap' ? ' on' : ''}`}
                  onClick={() => setLevelsView('roadmap')}
                >
                  <span>🏯 เส้นทาง Lv.1–{SECT_MAX_LEVEL}</span>
                  {unclaimedLevelCount > 0 && (
                    <span className="sectTabDot">{unclaimedLevelCount}</span>
                  )}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={levelsView === 'villagers'}
                  className={`sectSubPill${levelsView === 'villagers' ? ' on' : ''}`}
                  onClick={() => setLevelsView('villagers')}
                >
                  <span>🏡 ชาวบ้าน ({villagers.length})</span>
                </button>
              </div>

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
                        {nextLevelDef.rewards.islandExpandStage != null && (
                          <span className="isSpecial">
                            🏝️ ขยายเกาะ {nextLevelDef.rewards.islandExpandStage}/5
                          </span>
                        )}
                        {nextLevelDef.rewards.discipleSlots > 0 && (
                          <span className="isSpecial">
                            👥 จุศิษย์ {nextLevelDef.rewards.maxDisciples}
                          </span>
                        )}
                        {nextLevelDef.rewards.villagers > 0 && (
                          <span className="isVillager">
                            🏡 ชาวบ้าน +{nextLevelDef.rewards.villagers}
                          </span>
                        )}
                        {nextLevelDef.rewards.recruits > 0 && (
                          <span className="isSpecial">
                            🎟️ ใบรับศิษย์ +{nextLevelDef.rewards.recruits}
                          </span>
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
                                จุดเริ่มต้นสำนัก · จุศิษย์ {r.maxDisciples} คน
                              </span>
                            ) : (
                              <div className="sectRoadInfo">
                                {(r.islandExpandStage != null ||
                                  r.discipleSlots > 0 ||
                                  r.villagers > 0 ||
                                  r.recruits > 0) && (
                                  <div className="sectRoadUnlocks">
                                    {r.islandExpandStage != null && (
                                      <span className="isSpecial">
                                        🏝️ ขยายเกาะ {r.islandExpandStage}/5
                                      </span>
                                    )}
                                    {r.discipleSlots > 0 && (
                                      <span className="isSpecial">
                                        👥 จุศิษย์ {r.maxDisciples}
                                      </span>
                                    )}
                                    {r.villagers > 0 && (
                                      <span className="isVillager">
                                        🏡 ชาวบ้าน +{r.villagers}
                                      </span>
                                    )}
                                    {r.recruits > 0 && (
                                      <span className="isSpecial">
                                        🎟️ ใบรับศิษย์ +{r.recruits}
                                      </span>
                                    )}
                                  </div>
                                )}
                                <div className="sectRoadResLine">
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

        {((totalMissionClaimable > 0 && (tab === 'daily' || tab === 'missions')) ||
          (unclaimedLevelCount > 0 && tab === 'levels') ||
          (tab === 'story' && totalChapters > 1)) && (
          <div className="cardFoot">
            {totalMissionClaimable > 0 && (tab === 'daily' || tab === 'missions') && (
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
