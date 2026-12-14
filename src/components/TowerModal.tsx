import { useEffect, useState } from 'react';
import { CharacterPortrait } from './SectArtwork';
import { LN } from '../game/constants';
import type { SkySectEngine } from '../game/engine';
import {
  ALL_TOWER_BLESSING_IDS,
  getTowerCheckpoints,
  getTowerFloorConfig,
  TOWER_BLESSINGS,
  TOWER_MAX_SQUAD,
} from '../game/tower';
import type { EndlessTowerBlessingId } from '../types/game';

interface TowerModalProps {
  engine: SkySectEngine;
  onClose: () => void;
  onRefresh: () => void;
}

function fmtNum(n: number): string {
  const v = Math.max(0, Math.round(n));
  if (v >= 1_000_000_000) return `${(v / 1_000_000_000).toFixed(2).replace(/\.?0+$/, '')}B`;
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(2).replace(/\.?0+$/, '')}M`;
  if (v >= 10_000) return `${(v / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return v.toLocaleString('en');
}

export function TowerModal({ engine, onClose, onRefresh }: TowerModalProps) {
  const [, setTick] = useState(0);
  const tw = engine.sect.getTowerState();
  const maxFrontier = Math.max(1, tw.bestFloor + 1);
  const checkpoints = getTowerCheckpoints(tw.bestFloor);
  const [selectedStartFloor, setSelectedStartFloor] = useState<number>(maxFrontier);
  const [squadPage, setSquadPage] = useState(0);
  const [squadPageSize, setSquadPageSize] = useState(() =>
    typeof window !== 'undefined' ? (window.innerWidth <= 640 ? 6 : 8) : 8
  );

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 150);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onResize = () => {
      setSquadPageSize(window.innerWidth <= 640 ? 6 : 8);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!checkpoints.includes(selectedStartFloor)) {
      setSelectedStartFloor(maxFrontier);
    }
  }, [maxFrontier, checkpoints, selectedStartFloor]);

  const run = engine.sect.towerRun;
  const bonus = engine.sect.getTowerBonus();
  const squadIndices = engine.sect.getTowerSquadIndices();
  const squadCp = engine.sect.getTowerSquadCp();
  const disciples = engine.world.vs
    .map((v, vsIdx) => ({ v, vsIdx }))
    .filter((item) => !item.v.wk && item.v.sx);

  const previewFloor = run.phase === 'idle' ? selectedStartFloor : run.currentFloor;
  const floorCfg = getTowerFloorConfig(previewFloor);
  const cpRatio = squadCp / Math.max(1, floorCfg.recommendedCp);
  const cpReadiness =
    cpRatio >= 1.15
      ? { label: 'ได้เปรียบ', tone: 'good' }
      : cpRatio >= 0.85
      ? { label: 'สูสี', tone: 'even' }
      : { label: 'ท้าทายสูง', tone: 'hard' };

  const activeBlessings = ALL_TOWER_BLESSING_IDS.filter((id) => (run.blessings[id] || 0) > 0);
  const timeLeft = Math.max(0, run.floorDuration - run.floorElapsed);
  const timePct = Math.max(0, Math.min(100, (timeLeft / Math.max(1, run.floorDuration)) * 100));
  const isNewRecordFloor = previewFloor > tw.bestFloor;

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady cardTower" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead towerHead">
          <div className="towerHeadTop">
            <div className="towerTitleGroup">
              <h2>🏝️ เกาะนิรันดร์</h2>
              <span className="towerRecordText">
                สถิติสูงสุด <b>ด่าน {tw.bestFloor}</b> · บารมีสำนัก{' '}
                <b>+{bonus.statPct}% พลัง</b>
                {bonus.lootPct > 0 ? ` · +${bonus.lootPct}% รางวัล` : ''}
              </span>
            </div>
            <div className="towerHeadActions">
              <button
                type="button"
                className={`towerToggleBtn${tw.autoClimb ? ' isOn' : ''}`}
                title="ท้าด่านถัดไปต่อเนื่องอัตโนมัติหลังชนะแต่ละด่าน"
                onClick={() => {
                  engine.setTowerAutoClimb(!tw.autoClimb);
                  onRefresh();
                }}
              >
                {tw.autoClimb ? '🔄 ต่อเนื่อง: เปิด' : '⏸️ ทีละด่าน'}
              </button>
              <button
                type="button"
                className="towerToggleBtn"
                title="ชมลานประลอง 3D"
                onClick={() => {
                  engine.focusTowerIsland();
                  onClose();
                }}
              >
                👁️ ลาน 3D
              </button>
              <button
                type="button"
                className="modalCloseX"
                aria-label="ปิดหน้าต่าง"
                onClick={() => {
                  if (run.phase === 'idle') {
                    engine.setTowerManualHold(false);
                  } else if (run.phase === 'summary') {
                    engine.setTowerManualHold(false);
                    engine.resetTowerRunToIdle();
                  }
                  onClose();
                }}
              >
                ✕
              </button>
            </div>
          </div>
        </div>

        <div className="cardBody towerBody">
          {run.phase === 'idle' && (
            <>
              {/* Floor Preview + Checkpoint Picker */}
              <div className="cardSection towerFloorCard">
                <div className="towerFloorTop">
                  <div>
                    <div className="towerRealmTag" style={{ color: floorCfg.realm.color }}>
                      {floorCfg.realm.icon} {floorCfg.realm.name}
                    </div>
                    <div className="towerFloorTitle">
                      ด่านที่ {floorCfg.floor}{' '}
                      {floorCfg.isGrandBoss ? (
                        <span className="towerBossMark isGrand">👑 มหาบอส</span>
                      ) : floorCfg.isBoss ? (
                        <span className="towerBossMark">🐉 ด่านบอส</span>
                      ) : null}
                      {isNewRecordFloor && <span className="towerNewMark">✨ ด่านใหม่</span>}
                    </div>
                  </div>
                  <div className={`towerCpBox is-${cpReadiness.tone}`}>
                    <span>พลังแนะนำ {fmtNum(floorCfg.recommendedCp)}</span>
                    <b>
                      ทัพเรา {fmtNum(squadCp)} · {cpReadiness.label}
                    </b>
                  </div>
                </div>

                <div className="towerAffixRow">
                  <span>
                    <b>กฎลานประลอง:</b> {floorCfg.affix.icon} {floorCfg.affix.name}
                  </span>
                  <span className="towerAffixDesc">{floorCfg.affix.desc}</span>
                </div>

                {checkpoints.length > 1 && (
                  <div className="towerCheckpointRow">
                    <span className="towerCpLabel">จุดเริ่มต้น:</span>
                    <div className="towerCheckpointBtns">
                      {checkpoints.slice(-4).map((cpFloor) => (
                        <button
                          key={cpFloor}
                          type="button"
                          className={`towerCpBtn${selectedStartFloor === cpFloor ? ' isActive' : ''}`}
                          onClick={() => setSelectedStartFloor(cpFloor)}
                        >
                          {cpFloor === maxFrontier ? `ด่าน ${cpFloor} (ล่าสุด)` : `ด่าน ${cpFloor}`}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="towerLootPreview">
                  <span>
                    <b>รางวัลผ่านด่าน:</b> +{fmtNum(floorCfg.baseRewards.gems)}🪙
                    {floorCfg.baseRewards.es > 0 ? ` +${floorCfg.baseRewards.es}🔮` : ''} · +
                    {fmtNum(floorCfg.baseRewards.exp)} EXP
                  </span>
                  {isNewRecordFloor && (
                    <span className="towerFirstBonus">
                      🎁 โบนัสสถิติใหม่: +{fmtNum(floorCfg.firstClearBonus.gems)}🪙 +
                      {floorCfg.firstClearBonus.es}🔮
                      {floorCfg.firstClearBonus.sealedRarity
                        ? ` + อาวุธพิเศษ${floorCfg.firstClearBonus.sealedRarity >= 3 ? 'ระดับเซียน' : 'หายาก'}`
                        : ''}
                    </span>
                  )}
                </div>
              </div>

              {/* Squad Picker */}
              {(() => {
                const totalSquadPages = Math.max(1, Math.ceil(disciples.length / squadPageSize));
                const safeSquadPage = Math.min(squadPage, totalSquadPages - 1);
                const visibleDisciples = disciples.slice(
                  safeSquadPage * squadPageSize,
                  (safeSquadPage + 1) * squadPageSize
                );
                return (
                  <div className="cardSection">
                    <div className="cardSecHead">
                      <span>
                        ⚔️ จัดทัพประลองเกาะนิรันดร์ ({squadIndices.length}/{TOWER_MAX_SQUAD} คน)
                      </span>
                      <div className="inlinePager">
                        {totalSquadPages > 1 ? (
                          <>
                            <button
                              type="button"
                              className="btn sec sm"
                              disabled={safeSquadPage <= 0}
                              onClick={() => setSquadPage((p) => Math.max(0, p - 1))}
                            >
                              ◀
                            </button>
                            <span>
                              {safeSquadPage + 1}/{totalSquadPages}
                            </span>
                            <button
                              type="button"
                              className="btn sec sm"
                              disabled={safeSquadPage >= totalSquadPages - 1}
                              onClick={() => setSquadPage((p) => Math.min(totalSquadPages - 1, p + 1))}
                            >
                              ▶
                            </button>
                          </>
                        ) : (
                          <span className="cardSecMeta">แตะเพื่อเลือก/ถอด</span>
                        )}
                      </div>
                    </div>

                    {disciples.length === 0 ? (
                      <div className="towerEmptyNotice">
                        ยังไม่มีศิษย์ในสำนัก — รับศิษย์เข้าสำนักเพื่อจัดทีมลงประลอง
                      </div>
                    ) : (
                      <div className="towerSquadGrid isFour">
                        {visibleDisciples.map(({ v, vsIdx }) => {
                          const d = v.sx!;
                          const selected = squadIndices.includes(vsIdx);
                          const lnInfo = d.ln >= 0 ? LN[d.ln] : null;
                          const color = lnInfo ? `#${lnInfo.c.toString(16).padStart(6, '0')}` : '#f4e8d0';
                          const icon = lnInfo?.i || '🥋';
                          const cp = engine.sect.cp(d);
                          return (
                            <button
                              key={vsIdx}
                              type="button"
                              className={`towerPickCard${selected ? ' isSelected' : ''}`}
                              onClick={() => {
                                engine.toggleTowerSquadMember(vsIdx);
                                onRefresh();
                              }}
                            >
                              <span className="towerPickPortrait" style={{ borderColor: color }}>
                                <CharacterPortrait
                                  kind="disciple"
                                  disciple={d}
                                  vsIdx={vsIdx}
                                  ln={d.ln}
                                  accentColor={color}
                                  alt={d.name || 'ศิษย์'}
                                />
                              </span>
                              <span className="towerPickInfo">
                                <span className="towerPickName" style={{ color }}>
                                  {icon} {d.name || `ศิษย์ #${engine.sect.eid(v)}`}
                                </span>
                                <span className="towerPickMeta">
                                  Lv.{d.lv} · 💥 {fmtNum(cp)}
                                </span>
                              </span>
                              <span className="towerPickCheck">{selected ? '✓' : '+'}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}
            </>
          )}

          {(run.phase === 'entering' ||
            run.phase === 'fighting' ||
            run.phase === 'clear_wait' ||
            run.phase === 'blessing') && (
            <>
              {/* Live Battle Header */}
              <div className="cardSection towerBattleTop">
                <div className="towerBattleHeadRow">
                  <div>
                    <span className="towerRealmTag" style={{ color: floorCfg.realm.color }}>
                      {floorCfg.realm.icon} {floorCfg.realm.name}
                    </span>
                    <div className="towerFloorTitle">
                      ด่านที่ {run.currentFloor}{' '}
                      {floorCfg.isGrandBoss ? (
                        <span className="towerBossMark isGrand">👑 มหาบอส</span>
                      ) : floorCfg.isBoss ? (
                        <span className="towerBossMark">🐉 ด่านบอส</span>
                      ) : null}
                      {run.currentFloor > tw.bestFloor && (
                        <span className="towerNewMark">✨ สถิติใหม่</span>
                      )}
                    </div>
                  </div>
                  <div className="towerTimerBox">
                    <span>{run.affix.icon} {run.affix.name}</span>
                    <b>
                      {run.phase === 'entering'
                        ? '🌀 รวมพลเข้าลาน'
                        : run.phase === 'clear_wait'
                        ? `🧘 พัก ${run.clearWaitTimer.toFixed(1)} วิ`
                        : `⏱ ${timeLeft.toFixed(1)} วิ`}
                    </b>
                  </div>
                </div>
                <div className="towerTimerTrack">
                  <div
                    className={`towerTimerFill${run.phase === 'fighting' && timeLeft <= 7 ? ' isLow' : ''}`}
                    style={{
                      width: `${
                        run.phase === 'entering'
                          ? 100
                          : run.phase === 'clear_wait'
                          ? Math.max(0, Math.min(100, (run.clearWaitTimer / 3) * 100))
                          : timePct
                      }%`,
                    }}
                  />
                </div>

                <div className="towerBlessingBar">
                  {activeBlessings.length > 0 ? (
                    activeBlessings.map((bid) => {
                      const def = TOWER_BLESSINGS[bid];
                      return (
                        <span key={bid} className="towerBlessingTag" title={def.desc}>
                          {def.icon} {def.name} ×{run.blessings[bid]}
                        </span>
                      );
                    })
                  ) : (
                    <span className="towerBlessingEmpty">✨ ชนะด่านเพื่อสุ่มรับพรเกาะนิรันดร์</span>
                  )}
                </div>
              </div>

              {/* Enemies & Party Split */}
              <div className="towerArenaSplit">
                <div className="cardSection towerSidePanel">
                  <div className="cardSecHead">
                    <span>👹 ศัตรู ({run.enemies.filter((e) => e.hp > 0).length}/{run.enemies.length})</span>
                  </div>
                  <div className="towerUnitList">
                    {run.enemies.map((e) => {
                      const hpPct = Math.max(0, Math.min(100, (e.hp / Math.max(1, e.maxHp)) * 100));
                      return (
                        <div
                          key={e.id}
                          className={`towerUnitRow${e.isBoss ? ' isBoss' : ''}${e.hp <= 0 ? ' isDead' : ''}`}
                        >
                          <div className="towerUnitTop">
                            <span className="towerUnitName" style={{ color: e.color }}>
                              {e.icon} {e.name}
                            </span>
                            <span className="towerUnitHp">
                              {e.hp > 0 ? `${fmtNum(e.hp)}/${fmtNum(e.maxHp)}` : 'พ่าย'}
                            </span>
                          </div>
                          <div className="towerHpTrack isEnemy">
                            <div className="towerHpFill isEnemy" style={{ width: `${hpPct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="cardSection towerSidePanel">
                  <div className="cardSecHead">
                    <span>⚔️ ทัพเรา ({run.party.filter((p) => !p.ko).length}/{run.party.length})</span>
                    <span className="cardSecMeta">🪙 +{fmtNum(run.loot.gems)}</span>
                  </div>
                  <div className="towerUnitList">
                    {run.party.map((p) => {
                      const hpPct = Math.max(0, Math.min(100, (p.hp / Math.max(1, p.maxHp)) * 100));
                      return (
                        <div key={p.vsIdx} className={`towerUnitRow${p.ko ? ' isDead' : ''}`}>
                          <div className="towerUnitTop">
                            <span className="towerUnitName" style={{ color: p.color }}>
                              {p.icon} {p.name}
                              {p.shieldT > 0 ? ' 🛡️' : ''}
                              {p.teamAtkBuffT > 0 ? ' 🔥' : ''}
                            </span>
                            <span className="towerUnitHp">
                              {p.ko ? 'KO' : `${fmtNum(p.hp)}/${fmtNum(p.maxHp)}`}
                            </span>
                          </div>
                          <div className="towerHpTrack">
                            <div
                              className={`towerHpFill${hpPct <= 30 ? ' isLow' : hpPct <= 60 ? ' isMid' : ''}`}
                              style={{ width: `${hpPct}%` }}
                            />
                          </div>
                          <div className="towerUnitMetrics">
                            <span>⚔️{fmtNum(p.dmgDealt)}</span>
                            {p.healDone > 0 && <span>💚{fmtNum(p.healDone)}</span>}
                            <span>⚡{p.chargeCur}/{p.chargeMax}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Combat Feed (fixed height slot so logs never shift layout) */}
              <div className="towerLogBox">
                {run.logs.length > 0 ? (
                  run.logs.slice(0, 2).map((entry) => (
                    <div key={entry.id} className={`towerLogLine is-${entry.tone}`}>
                      {entry.text}
                    </div>
                  ))
                ) : (
                  <div className="towerLogLine">⚔️ กำลังเปิดฉากประลองบนลานสี่เหลี่ยม...</div>
                )}
              </div>

              {/* Roguelite Blessing Choice Overlay (floats over battle without shifting) */}
              {run.phase === 'blessing' && (
                <div className="detailInspectBackdrop">
                  <div className="detailInspectSheet towerBlessingSheet" onClick={(e) => e.stopPropagation()}>
                    <div className="detailInspectHead">
                      <b>🌟 เลือกพรเกาะนิรันดร์</b>
                      {tw.autoClimb && (
                        <span className="cardSecMeta">
                          อัตโนมัติใน {Math.max(1, Math.ceil(run.autoPickTimer))} วิ
                        </span>
                      )}
                    </div>
                    <div className="towerBlessingGrid">
                      {run.blessingChoices.map((bid: EndlessTowerBlessingId) => {
                        const def = TOWER_BLESSINGS[bid];
                        const curLv = run.blessings[bid] || 0;
                        return (
                          <button
                            key={bid}
                            type="button"
                            className="towerBlessingCard"
                            onClick={() => {
                              engine.chooseTowerBlessing(bid);
                              onRefresh();
                            }}
                          >
                            <div className="towerBlessingIc">{def.icon}</div>
                            <div className="towerBlessingName">
                              {def.name} <small>Lv.{curLv + 1}</small>
                            </div>
                            <div className="towerBlessingDesc">{def.desc}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {run.phase === 'summary' && (
            <div className="cardSection towerSummaryBox">
              <div className="towerSummaryIcon">
                {run.endReason === 'retreat' ? '🏆' : run.endReason === 'timeout' ? '⏱️' : '💥'}
              </div>
              <h3 className="towerSummaryTitle">
                {run.endReason === 'retreat'
                  ? 'ถอนทัพจากเกาะนิรันดร์สำเร็จ!'
                  : run.endReason === 'timeout'
                  ? `หมดเวลาที่ด่าน ${run.currentFloor}`
                  : `พ่ายแพ้ที่ด่าน ${run.currentFloor}`}
              </h3>
              <p className="towerSummarySub">
                พิชิตได้ <b>{run.floorsClearedInRun}</b> ด่านในรอบนี้
                {run.newRecordsInRun > 0 ? ` · สร้างสถิติใหม่ +${run.newRecordsInRun} ด่าน!` : ''} ·
                สถิติสูงสุด <b>ด่าน {tw.bestFloor}</b>
                {run.endReason === 'defeat' ? ' · ศิษย์กลับสำนักเพื่อพักฟื้น' : ''}
              </p>

              <div className="towerLootSummaryGrid">
                <div className="towerLootCell">
                  <span>🪙 เหรียญ</span>
                  <b>+{fmtNum(run.loot.gems)}</b>
                </div>
                <div className="towerLootCell">
                  <span>🔮 แก่นอสูร</span>
                  <b>+{fmtNum(run.loot.es)}</b>
                </div>
                <div className="towerLootCell">
                  <span>✨ EXP/คน</span>
                  <b>+{fmtNum(run.loot.exp)}</b>
                </div>
              </div>

              {run.loot.weapons.length > 0 && (
                <div className="towerWeaponDropBox">
                  <b>🎁 ยุทธภัณฑ์ที่ได้รับ (สวมใส่อัตโนมัติ/ขายเป็นเหรียญ):</b> {run.loot.weapons.join(' · ')}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="cardFoot">
          {run.phase === 'idle' && (
            <>
              {disciples.length > 0 && (
                <button
                  type="button"
                  className="btn sec sm"
                  onClick={() => {
                    engine.autoPickTowerSquad();
                    onRefresh();
                  }}
                >
                  ✨ จัดทีมแกร่งสุด
                </button>
              )}
              <button
                type="button"
                className="btn sm"
                disabled={squadIndices.length === 0}
                onClick={() => {
                  const ok = engine.startTowerRun(selectedStartFloor);
                  if (ok) {
                    engine.focusTowerIsland();
                    onClose();
                  } else {
                    onRefresh();
                  }
                }}
              >
                ⚔️ เริ่มท้าด่าน {selectedStartFloor}
              </button>
              <button
                type="button"
                className="btn sec sm"
                onClick={() => {
                  engine.setTowerManualHold(false);
                  onClose();
                }}
              >
                ปิด
              </button>
            </>
          )}

          {(run.phase === 'entering' ||
            run.phase === 'fighting' ||
            run.phase === 'clear_wait' ||
            run.phase === 'blessing') && (
            <>
              <button
                type="button"
                className="btn sec sm"
                onClick={() => {
                  engine.retreatTowerRun();
                  onRefresh();
                }}
              >
                🏁 ถอนทัพเก็บของรางวัล
              </button>
              <button
                type="button"
                className="btn sm"
                onClick={() => {
                  engine.focusTowerIsland();
                  onClose();
                }}
              >
                👁️ ชมศึกบนลาน 3D
              </button>
            </>
          )}

          {run.phase === 'summary' && (
            <>
              <button
                type="button"
                className="btn sm"
                onClick={() => {
                  const ok = engine.startTowerRun(Math.max(1, tw.bestFloor + 1));
                  if (ok) {
                    engine.focusTowerIsland();
                    onClose();
                  } else {
                    onRefresh();
                  }
                }}
              >
                ⚔️ ลุยต่อด่าน {Math.max(1, tw.bestFloor + 1)}
              </button>
              <button
                type="button"
                className="btn sec sm"
                onClick={() => {
                  engine.setTowerManualHold(true);
                  engine.resetTowerRunToIdle();
                  onRefresh();
                }}
              >
                🛠️ จัดทัพใหม่
              </button>
              <button
                type="button"
                className="btn sec sm"
                onClick={() => {
                  engine.setTowerManualHold(false);
                  engine.resetTowerRunToIdle();
                  onClose();
                }}
              >
                ปิด
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
