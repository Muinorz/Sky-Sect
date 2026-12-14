import { useEffect, useRef, useState } from 'react';
import { STORY, STORY_ORDER } from '../game/constants';
import type { SkySectEngine } from '../game/engine';
import {
  getDailyAllClearBonus,
  getDailyDifficultyMeta,
  getMsUntilNextDay,
  SECT_LEVEL_DEFS,
  SECT_MAX_LEVEL,
} from '../game/sectLevel';

export type SectLevelTab = 'daily' | 'missions' | 'levels' | 'story';

interface SectLevelModalProps {
  engine: SkySectEngine;
  initialTab?: SectLevelTab;
  unreadStoryCount?: number;
  onClose: () => void;
  onRefresh: () => void;
}

function fmtCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function SectLevelModal({
  engine,
  initialTab = 'daily',
  unreadStoryCount = 0,
  onClose,
  onRefresh,
}: SectLevelModalProps) {
  const [tab, setTab] = useState<SectLevelTab>(initialTab);
  const [storyPage, setStoryPage] = useState(() =>
    Math.max(0, engine.getUnlockedStoryKeys().length - 1)
  );
  const [, setLiveTick] = useState(0);
  const bodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }
    if (tab === 'story') {
      engine.markStoriesRead();
    }
  }, [tab, engine]);

  useEffect(() => {
    const id = window.setInterval(() => setLiveTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const sl = engine.sect.getSectLevelState();
  const buffs = engine.sect.getSectLevelBuffs();
  const daily = engine.sect.getSectDailyState();
  const milestones = engine.sect.getSectMilestones();
  const villagers = engine.sect.getSectVillagers();
  const diffMeta = getDailyDifficultyMeta(daily.dailyLv);
  const allBonus = getDailyAllClearBonus(daily.dailyLv);
  const resetCountdown = fmtCountdown(getMsUntilNextDay());

  const unlockedKeys = engine.getUnlockedStoryKeys();
  const totalChapters = unlockedKeys.length;
  const safeStoryPage = totalChapters > 0 ? Math.max(0, Math.min(storyPage, totalChapters - 1)) : 0;
  const currentStoryKey = unlockedKeys[safeStoryPage];
  const currentStoryEntry = currentStoryKey !== undefined ? STORY[currentStoryKey] : null;

  const expPct =
    buffs.lv >= SECT_MAX_LEVEL
      ? 100
      : Math.max(0, Math.min(100, Math.round((buffs.exp / Math.max(1, buffs.need)) * 100)));

  const dailyReadyCount = daily.quests.filter((q) => !q.claimed && q.cur >= q.target).length;
  const dailyDoneCount = daily.quests.filter((q) => q.cur >= q.target).length;
  const dailyAllDone = dailyDoneCount >= daily.quests.length;
  const dailyBonusReady = dailyAllDone && !daily.bonusClaimed;
  const dailyBadge = dailyReadyCount + (dailyBonusReady ? 1 : 0);

  const commReadyCount = sl.commissions.filter((c) => c.cur >= c.target).length;
  const milestoneReadyCount = milestones.filter((m) => m.ready).length;
  const missionsBadge = commReadyCount + milestoneReadyCount;

  const unclaimedLevelCount = SECT_LEVEL_DEFS.filter(
    (def) => def.lv >= 2 && def.lv <= buffs.lv && !sl.claimedLevels.includes(def.lv)
  ).length;

  const totalMissionClaimable = dailyBadge + missionsBadge;

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady cardSectLevel" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead sectLvHead">
          <div className="sectLvHeadTop">
            <div className="sectLvIdentity">
              <span className="sectLvBadgeIcon" aria-hidden="true">
                {buffs.icon}
              </span>
              <div className="sectLvTitleBlock">
                <div className="sectLvTitleRow">
                  <h2>เลเวลสำนัก</h2>
                  <span className="sectLvNumTag">Lv.{buffs.lv}</span>
                  <span
                    className="sectTitleChip"
                    style={{ borderColor: buffs.color, color: buffs.color }}
                  >
                    {buffs.icon} {buffs.title}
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
                      ? '✨ ระดับสูงสุด'
                      : `${buffs.exp.toLocaleString('en')} / ${buffs.need.toLocaleString('en')} EXP (${expPct}%)`}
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

          <div className="sectLvBuffRow">
            <span className="sectLvBuffChip">⚔️ พลังรบ +{buffs.combatPct}%</span>
            <span className="sectLvBuffChip">⚡ ทำงาน/สร้างไว +{buffs.workSpdPct}%</span>
            <span className="sectLvBuffChip">🪙 เหรียญรางวัล +{buffs.coinPct}%</span>
            <span className="sectLvBuffChip isVillager">
              🏡 ชาวบ้าน {villagers.length} คน
            </span>
          </div>

          <div className="tabs sectLvTabs" style={{ marginBottom: 0 }}>
            <button
              type="button"
              className={tab === 'daily' ? 'on' : ''}
              onClick={() => setTab('daily')}
            >
              <span>📅 รายวัน</span>
              {dailyBadge > 0 && <span className="sectTabDot">{dailyBadge}</span>}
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
              <span>🎁 เลเวล</span>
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
              <span>📖 เนื้อเรื่อง</span>
              {unreadStoryCount > 0 && (
                <span className="sectTabDot">{unreadStoryCount}</span>
              )}
            </button>
          </div>
        </div>

        <div ref={bodyRef} className="cardBody sectLvBody">
          {tab === 'daily' && (
            <div className="sectLvListWrap">
              <div className="sectDailyBanner">
                <div className="sectDailyBannerInfo">
                  <div className="sectDailyBannerTitle">
                    <span>🌟 โบนัสพิชิตรายวัน ({dailyDoneCount}/{daily.quests.length})</span>
                    <span className="sectDiffTag" style={{ color: diffMeta.color }}>
                      ความยาก Lv.{daily.dailyLv} · {diffMeta.label}
                    </span>
                  </div>
                  <div className="sectDailyBannerSub">
                    ทำภารกิจรายวันครบทั้ง 5 ช่องเพื่อรับหีบรางวัลใหญ่ · รีเซ็ตใน {resetCountdown}
                  </div>
                  <div className="sectRewardChips">
                    <span className="isExp">✨ +{allBonus.exp.toLocaleString('en')} EXP</span>
                    <span>🪙 +{allBonus.gems.toLocaleString('en')}</span>
                    <span>🔮 +{allBonus.es}</span>
                    {allBonus.recruits > 0 && (
                      <span className="isSpecial">🎟️ +{allBonus.recruits} ใบรับศิษย์</span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  className={`btn sm${dailyBonusReady ? '' : ' sec'}`}
                  disabled={!dailyBonusReady}
                  onClick={() => {
                    engine.claimDailyAllBonus();
                    onRefresh();
                  }}
                >
                  {daily.bonusClaimed
                    ? '✓ รับแล้ว'
                    : dailyBonusReady
                    ? '🎁 รับโบนัส'
                    : `${dailyDoneCount}/5`}
                </button>
              </div>

              {daily.quests.map((dq) => {
                const pct = Math.max(0, Math.min(100, Math.round((dq.cur / Math.max(1, dq.target)) * 100)));
                const isDone = dq.cur >= dq.target;
                const isClaimed = Boolean(dq.claimed);
                return (
                  <div
                    key={dq.id}
                    className={`sectQuestCard${isClaimed ? ' isDone' : isDone ? ' isReady' : ''}`}
                  >
                    <div className="sectQuestIcon">{dq.icon}</div>
                    <div className="sectQuestMain">
                      <div className="sectQuestHead">
                        <b>{dq.title}</b>
                        {dq.difficultyLabel && (
                          <span className="sectQuestDiff">{dq.difficultyLabel}</span>
                        )}
                      </div>
                      <div className="sectQuestDesc">{dq.desc}</div>
                      <div className="sectQuestProgRow">
                        <div className="whBar sectQuestBar">
                          <div
                            className="whBarFill"
                            style={{
                              width: `${pct}%`,
                              background: isDone ? '#6cf0a0' : '#f0b848',
                            }}
                          />
                        </div>
                        <span className="sectQuestCount">
                          {dq.cur.toLocaleString('en')}/{dq.target.toLocaleString('en')}
                        </span>
                      </div>
                      <div className="sectRewardChips">
                        <span className="isExp">✨ +{dq.rewardExp.toLocaleString('en')} EXP</span>
                        <span>🪙 +{dq.rewardGems.toLocaleString('en')}</span>
                        {dq.rewardEs ? <span>🔮 +{dq.rewardEs}</span> : null}
                      </div>
                    </div>
                    <div className="sectQuestAct">
                      <button
                        type="button"
                        className={`btn sm${isDone && !isClaimed ? '' : ' sec'}`}
                        disabled={!isDone || isClaimed}
                        onClick={() => {
                          engine.claimDailyQuest(dq.id);
                          onRefresh();
                        }}
                      >
                        {isClaimed ? '✓ รับแล้ว' : isDone ? 'รับรางวัล' : `${pct}%`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'missions' && (
            <div className="sectLvListWrap">
              <div className="cardSection">
                <div className="cardSecHead">
                  <span>📜 ภารกิจสำนัก (หมุนเวียนต่อเนื่อง · ทำเสร็จได้ทันที {sl.completedCommissions} งาน)</span>
                  {commReadyCount > 0 && (
                    <span className="cardSecMeta">พร้อมส่ง {commReadyCount} งาน</span>
                  )}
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
                        className={`sectQuestCard${isDone ? ' isReady' : ''}`}
                      >
                        <div className="sectQuestIcon">{comm.icon}</div>
                        <div className="sectQuestMain">
                          <div className="sectQuestHead">
                            <b>{comm.title}</b>
                          </div>
                          <div className="sectQuestDesc">{comm.desc}</div>
                          <div className="sectQuestProgRow">
                            <div className="whBar sectQuestBar">
                              <div
                                className="whBarFill"
                                style={{
                                  width: `${pct}%`,
                                  background: isDone ? '#6cf0a0' : '#f0b848',
                                }}
                              />
                            </div>
                            <span className="sectQuestCount">
                              {comm.cur.toLocaleString('en')}/{comm.target.toLocaleString('en')}
                            </span>
                          </div>
                          <div className="sectRewardChips">
                            <span className="isExp">✨ +{comm.rewardExp.toLocaleString('en')} EXP</span>
                            <span>🪙 +{comm.rewardGems.toLocaleString('en')}</span>
                            {comm.rewardEs ? <span>🔮 +{comm.rewardEs}</span> : null}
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

              <div className="cardSection">
                <div className="cardSecHead">
                  <span>🏆 ปณิธานสำนัก (โบนัส EXP ก้อนใหญ่)</span>
                  {milestoneReadyCount > 0 && (
                    <span className="cardSecMeta">พร้อมรับ {milestoneReadyCount} ขั้น</span>
                  )}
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
                        className={`sectQuestCard${m.allDone ? ' isDone' : m.ready ? ' isReady' : ''}`}
                      >
                        <div className="sectQuestIcon">{m.icon}</div>
                        <div className="sectQuestMain">
                          <div className="sectQuestHead">
                            <b>{m.title}</b>
                            <span className="sectQuestDiff">
                              ขั้น {Math.min(m.totalTiers, m.tierIdx + 1)}/{m.totalTiers}
                            </span>
                          </div>
                          <div className="sectQuestDesc">{m.desc}</div>
                          <div className="sectQuestProgRow">
                            <div className="whBar sectQuestBar">
                              <div
                                className="whBarFill"
                                style={{
                                  width: `${pct}%`,
                                  background: m.ready || m.allDone ? '#6cf0a0' : '#f0b848',
                                }}
                              />
                            </div>
                            <span className="sectQuestCount">
                              {m.cur.toLocaleString('en')}/{m.target.toLocaleString('en')}
                            </span>
                          </div>
                          <div className="sectRewardChips">
                            <span className="isExp">✨ +{m.rewardExp.toLocaleString('en')} EXP</span>
                            <span>🪙 +{m.rewardGems.toLocaleString('en')}</span>
                            {m.rewardEs ? <span>🔮 +{m.rewardEs}</span> : null}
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
                            {m.allDone ? '✓ ครบ' : m.ready ? 'รับรางวัล' : `${pct}%`}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'levels' && (
            <div className="sectLvListWrap">
              <div className="cardSection">
                <div className="cardSecHead">
                  <span>🏡 ชาวบ้านธรรมดาในสำนัก ({villagers.length} คน)</span>
                  <span className="cardSecMeta">ช่วยตัดไม้ ขุดหิน ทำไร่ สร้างตึก ไม่กินสล็อตศิษย์เอก</span>
                </div>
                {villagers.length === 0 ? (
                  <div className="sectEmptyHint">
                    ยังไม่มีชาวบ้านธรรมดา — ทำภารกิจสำนักและภารกิจรายวันเพื่อเลื่อนเป็น <b>Lv.2 「ก่อร่าง」</b> แล้วมารับชาวบ้านคนแรกได้เลย!
                  </div>
                ) : (
                  <div className="sectVillagerGrid">
                    {villagers.map((vil) => {
                      const stamPct = Math.max(
                        0,
                        Math.min(100, Math.round((vil.stamina / Math.max(1, vil.maxStamina)) * 100))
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
                            <span>
                              ({vil.rankNextExp !== null ? `EXP ${vil.rankExp}/${vil.rankNextExp}` : 'EXP MAX'})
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
                              {vil.tired ? '😮‍💨 พักฟื้น' : '⚡ แรง'} {vil.stamina}/{vil.maxStamina}
                            </span>
                          </div>
                          <div className="sectVillagerStats">
                            <span>เก็บ ×{vil.gatherSpd.toFixed(2)}</span>
                            <span>·</span>
                            <span>สร้าง ×{vil.buildSpd.toFixed(2)}</span>
                            <span>·</span>
                            <span>เดิน ×{vil.moveSpd.toFixed(2)}</span>
                            <span>·</span>
                            <span>อึด ×{vil.endurance.toFixed(2)}</span>
                          </div>
                          <div className="sectVillagerAct">{vil.activity}</div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="cardSection">
                <div className="cardSecHead">
                  <span>🏯 เส้นทางเลเวลสำนัก &amp; ฉายา (Lv.1–{SECT_MAX_LEVEL})</span>
                  {unclaimedLevelCount > 0 && (
                    <button
                      type="button"
                      className="btn sm"
                      onClick={() => {
                        engine.claimAllSectLevelRewards();
                        onRefresh();
                      }}
                    >
                      🎁 รับทั้งหมด ({unclaimedLevelCount})
                    </button>
                  )}
                </div>
                <div className="sectRoadmapStack">
                  {SECT_LEVEL_DEFS.map((def) => {
                    const reached = buffs.lv >= def.lv;
                    const claimed = def.lv === 1 || sl.claimedLevels.includes(def.lv);
                    const canClaim = def.lv >= 2 && reached && !claimed;
                    const r = def.rewards;
                    return (
                      <div
                        key={def.lv}
                        className={`sectRoadRow${
                          def.lv === buffs.lv ? ' isCurrent' : ''
                        }${canClaim ? ' isReady' : ''}${!reached ? ' isLocked' : ''}`}
                      >
                        <div className="sectRoadLv">
                          <b>Lv.{def.lv}</b>
                          <span
                            className="sectRoadTitle"
                            style={{ color: def.color }}
                          >
                            {def.icon} {def.title}
                          </span>
                        </div>
                        <div className="sectRoadRewards">
                          {def.lv === 1 ? (
                            <span className="sectRoadStart">จุดเริ่มต้นของสำนัก</span>
                          ) : (
                            <div className="sectRewardChips">
                              {r.villagers > 0 && (
                                <span className="isVillager">
                                  🏡 ชาวบ้านธรรมดา +{r.villagers}
                                </span>
                              )}
                              {r.recruits > 0 && (
                                <span className="isSpecial">
                                  🎟️ ใบรับศิษย์ +{r.recruits}
                                </span>
                              )}
                              {r.gems > 0 && <span>🪙 +{r.gems.toLocaleString('en')}</span>}
                              {r.es > 0 && <span>🔮 +{r.es}</span>}
                              {r.wood > 0 && <span>🪵 +{r.wood}</span>}
                              {r.stone > 0 && <span>🪨 +{r.stone}</span>}
                              {r.food > 0 && <span>🌾 +{r.food}</span>}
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
                              รับรางวัล
                            </button>
                          ) : claimed ? (
                            <span className="sectRoadState isDone">✓ รับแล้ว</span>
                          ) : (
                            <span className="sectRoadState isLock">🔒 Lv.{def.lv}</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'story' && (
            <div className="sectLvListWrap">
              <div className="cardSection">
                <div className="cardSecHead">
                  <span>📖 บันทึกเนื้อเรื่องสำนัก</span>
                  <span className="cardSecMeta">
                    ปลดล็อคแล้ว {totalChapters}/{STORY_ORDER.length} บท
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
            </div>
          )}
        </div>

        <div className={`cardFoot${tab === 'story' && totalChapters > 1 ? ' isSplit' : ''}`}>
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
              🎁 รับรางวัลเลเวลทั้งหมด ({unclaimedLevelCount})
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
          <button type="button" className="btn sec sm" onClick={onClose}>
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
}
