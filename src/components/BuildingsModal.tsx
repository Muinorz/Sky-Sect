import { useState } from 'react';
import { COST, NBIC } from '../game/constants';
import type { SkySectEngine } from '../game/engine';
import { getIslandExpandReqSectLv } from '../game/sectLevel';

export interface BuildingsModalProps {
  engine: SkySectEngine;
  onClose: () => void;
  onRefresh: () => void;
}

const NB_ORDER = [4, 35, 36, 37, 38, 39];
const NB_META: Record<number, { n: string; d: string }> = {
  4: { n: '📦 หอคลังแปรรูป', d: 'จุคลัง +25 · ช่องแปรรูป' },
  35: { n: '🌱 โรงปลูกผัก', d: 'ปลูกผัก & ผลิตเหรียญ' },
  36: { n: '🏪 ตลาดร้านค้า', d: 'ขายสินค้า +8% ราคา/ขั้น' },
  37: { n: '⚗️ หอปรุงโอสถ', d: 'ลดค่ายา & เพิ่ม EXP' },
  38: { n: '🔨 โรงหลอมอาวุธ', d: 'ATK/DEF & โอกาสตีบวก' },
  39: { n: '🏥 เรือนหมอเทวดา', d: 'ฟื้น HP บาดเจ็บไวขึ้น' },
};

export function BuildingsModal({ engine, onClose, onRefresh }: BuildingsModalProps) {
  const [queueSheetOpen, setQueueSheetOpen] = useState(false);
  const autoBuild = !!engine.sect.st.au[2];
  const queue = engine.sect.getBuildQueue();
  const activeBuild = engine.world.getActiveBuildProgress();
  const houseStats = engine.sect.getPersonalHouseStats();

  const gems = Math.floor(engine.gems);
  const stage = engine.world.stage;
  const sectLv = engine.sect.getSectLevelBuffs().lv;
  const reqSectLv = getIslandExpandReqSectLv(stage);
  const sectLvOk = reqSectLv === null || sectLv >= reqSectLv;
  const expandCost = COST[stage];
  const expandEsNeed = 3 * (stage + 1);
  const canExpand =
    !!expandCost &&
    sectLvOk &&
    engine.world.wood >= expandCost[0] &&
    engine.world.stone >= expandCost[1] &&
    engine.world.dirt >= expandCost[2] &&
    engine.world.water >= expandCost[3] &&
    engine.gems >= expandCost[4] &&
    engine.sect.st.es >= expandEsNeed;
  const expReqs = expandCost
    ? [
        { ic: '🪵', have: Math.floor(engine.world.wood), need: expandCost[0] },
        { ic: '🪨', have: Math.floor(engine.world.stone), need: expandCost[1] },
        { ic: '🟤', have: Math.floor(engine.world.dirt), need: expandCost[2] },
        { ic: '💧', have: Math.floor(engine.world.water), need: expandCost[3] },
        { ic: '🪙', have: gems, need: expandCost[4] },
        { ic: '🔮', have: Math.floor(engine.sect.st.es), need: expandEsNeed },
      ]
    : [];

  const runningOffset: Record<number, number> = {};
  const queueItems = queue.map((qt, idx) => {
    const baseLv = engine.sect.BL(qt) + (activeBuild?.t === qt ? 1 : 0);
    runningOffset[qt] = (runningOffset[qt] || 0) + 1;
    const fullName = NB_META[qt]?.n || 'อาคาร';
    return {
      t: qt,
      idx,
      targetLv: baseLv + runningOffset[qt],
      shortName: fullName.replace(/^[^\s]+\s+/, ''),
      icon: fullName.split(' ')[0] || '🏗',
    };
  });

  return (
    <div className="ov" onClick={onClose}>
      <div className="smCard isWide" onClick={(e) => e.stopPropagation()}>
        <div className="smHead">
          <div className="smHeadRow">
            <div className="smHeadLeft">
              <h2 className="smTitle">ตึกสำนัก</h2>
              <span className="smMeta">
                เรือนศิษย์ {houseStats.count}
                {engine.sect.crf() > 0.005 ? ` · ไว ×${(1 + engine.sect.crf()).toFixed(2)}` : ''}
              </span>
            </div>
            <div className="smHeadRight">
              <button
                type="button"
                className={`smBtn isXs${autoBuild ? ' isOk' : ''}`}
                onClick={() => {
                  engine.toggleAuto(2);
                  onRefresh();
                }}
              >
                อัตโนมัติ: {autoBuild ? 'เปิด' : 'ปิด'}
              </button>
              <button type="button" className="smClose" aria-label="ปิด" onClick={onClose}>
                ✕
              </button>
            </div>
          </div>
        </div>

        <div className="smBody">
          {(activeBuild || queueItems.length > 0) && (
            <div className="smBox">
              {activeBuild && (
                <>
                  <div className="smListTop">
                    <span className="smListTitle">
                      🔨 {activeBuild.upgrade ? 'อัป' : 'สร้าง'} {activeBuild.title}
                    </span>
                    <span className="smAccent">
                      {activeBuild.pct}% · {Math.max(1, Math.ceil(activeBuild.remSec))}วิ
                    </span>
                  </div>
                  <div className="smProg">
                    <i className="isOk" style={{ width: `${Math.max(4, activeBuild.pct)}%` }} />
                  </div>
                </>
              )}
              {queueItems.length > 0 && (
                <div className="smChipRow">
                  <span className="smMuted">คิว:</span>
                  {queueItems.slice(0, 4).map((q) => (
                    <button
                      key={`${q.t}_${q.idx}`}
                      type="button"
                      className="smChipBtn"
                      title="นำออกจากคิว"
                      onClick={() => {
                        engine.removeBuildQueueAt(q.idx);
                        onRefresh();
                      }}
                    >
                      {q.icon} {q.shortName} {q.targetLv} ✕
                    </button>
                  ))}
                  {queueItems.length > 4 && (
                    <button
                      type="button"
                      className="smChipBtn"
                      onClick={() => setQueueSheetOpen(true)}
                    >
                      +{queueItems.length - 4}
                    </button>
                  )}
                  <button
                    type="button"
                    className="smChipBtn isDanger"
                    onClick={() => {
                      engine.clearBuildQueue();
                      onRefresh();
                    }}
                  >
                    ล้าง
                  </button>
                </div>
              )}
            </div>
          )}

          <div className={`smBox isRow${canExpand ? ' isReady' : ''}`}>
            <div className="smListMain">
              <div className="smListTitle">🏝️ เกาะขั้น {stage + 1}/5</div>
              {expandCost ? (
                <div className="smCosts">
                  <span className={sectLvOk ? 'smOk' : 'smLack'}>
                    🏯 Lv.{sectLv}/{reqSectLv}
                  </span>
                  {expReqs.map((r) => (
                    <span key={r.ic} className={r.have >= r.need ? 'smOk' : 'smLack'}>
                      {r.ic}{r.have}/{r.need}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="smOk">ขยายเกาะครบทุกขั้นแล้ว</span>
              )}
            </div>
            {expandCost && (
              <button
                type="button"
                className={`smBtn isXs${canExpand ? ' isPri' : ''}`}
                disabled={!canExpand}
                onClick={() => {
                  engine.expandIsland();
                  onRefresh();
                }}
              >
                {!sectLvOk ? `🔒 Lv.${reqSectLv}` : 'ขยายเกาะ'}
              </button>
            )}
          </div>

          <div className="smList">
            {NB_ORDER.map((t) => {
              const lv = engine.sect.BL(t);
              const lockInfo = engine.sect.getBuildingLockInfo(t, lv + 1);
              const isBuildingThis = activeBuild?.t === t;
              const qPositions = queue
                .map((qt, idx) => (qt === t ? idx + 1 : -1))
                .filter((pos) => pos > 0);
              const nextQueuedLv = lv + (isBuildingThis ? 1 : 0) + qPositions.length + 1;
              const queueLockInfo = engine.sect.getBuildingLockInfo(t, nextQueuedLv);
              const o = engine.sect.nbCost(t, lv + 1);
              const canUp = !lockInfo.isMax && !lockInfo.locked && engine.sect.nbCan(o);
              const meta = NB_META[t];
              return (
                <div key={t} className={`smListItem${canUp && !isBuildingThis ? ' isReady' : ''}`}>
                  <div className="smListMain">
                    <div className="smListTop">
                      <span className="smListTitle">
                        {meta.n} <span className="smAccent">Lv.{lv}</span>{' '}
                        <span className="smMuted">· {meta.d}</span>
                      </span>
                      {isBuildingThis ? (
                        <span className="smAccent">{activeBuild!.pct}%</span>
                      ) : qPositions.length > 0 ? (
                        <span className="smInfo">คิว #{qPositions.join(',')}</span>
                      ) : null}
                    </div>
                    {isBuildingThis && (
                      <div className="smProg">
                        <i className="isOk" style={{ width: `${Math.max(4, activeBuild!.pct)}%` }} />
                      </div>
                    )}
                    <div className="smCosts">
                      {lockInfo.isMax ? (
                        <span className="smOk">สูงสุดแล้ว</span>
                      ) : (
                        <>
                          <span className={gems >= o.c ? 'smOk' : 'smLack'}>🪙{o.c}</span>
                          {o.m.map(([k, q]) => {
                            const have = Math.floor(engine.sect.hv(k));
                            return (
                              <span key={k} className={have >= q ? 'smOk' : 'smLack'}>
                                {NBIC[k]}{have}/{q}
                              </span>
                            );
                          })}
                        </>
                      )}
                    </div>
                  </div>
                  <div className="smListActs">
                    {lockInfo.isMax ? (
                      <span className="smOk">MAX</span>
                    ) : lockInfo.locked ? (
                      <span className="smMuted">🔒 Lv.{lockInfo.reqSectLv}</span>
                    ) : (
                      <>
                        {!isBuildingThis && !activeBuild && canUp && (
                          <button
                            type="button"
                            className="smBtn isXs isPri"
                            onClick={() => {
                              engine.startBuildNow(t);
                              onRefresh();
                            }}
                          >
                            {lv === 0 ? 'สร้าง' : 'อัป'}
                          </button>
                        )}
                        {!queueLockInfo.isMax && !queueLockInfo.locked && (
                          <button
                            type="button"
                            className="smBtn isXs isInfo"
                            onClick={() => {
                              engine.enqueueBuildGoal(t);
                              onRefresh();
                            }}
                          >
                            +คิว
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="smFoot isSpread">
          <span className="smMuted">
            อาคาร {NB_ORDER.length} หลัง · คิว {queueItems.length}
          </span>
          <button type="button" className="smBtn isFit" onClick={onClose}>
            ปิด
          </button>
        </div>

        {queueSheetOpen && queueItems.length > 0 && (
          <div className="smSheetBackdrop" onClick={() => setQueueSheetOpen(false)}>
            <div className="smSheet" onClick={(e) => e.stopPropagation()}>
              <div className="smHead">
                <div className="smHeadRow">
                  <h3 className="smTitle">คิวก่อสร้าง ({queueItems.length})</h3>
                  <button
                    type="button"
                    className="smClose"
                    aria-label="ปิด"
                    onClick={() => setQueueSheetOpen(false)}
                  >
                    ✕
                  </button>
                </div>
              </div>
              <div className="smBody">
                <div className="smList">
                  {queueItems.slice(0, 12).map((q) => (
                    <div key={`${q.t}_${q.idx}`} className="smListItem">
                      <span className="smListTitle">
                        #{q.idx + 1} · {q.icon} {q.shortName} Lv.{q.targetLv}
                      </span>
                      <button
                        type="button"
                        className="smBtn isSq isDanger"
                        onClick={() => {
                          engine.removeBuildQueueAt(q.idx);
                          if (queueItems.length <= 1) setQueueSheetOpen(false);
                          onRefresh();
                        }}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <div className="smFoot">
                <button
                  type="button"
                  className="smBtn isDanger"
                  onClick={() => {
                    engine.clearBuildQueue();
                    setQueueSheetOpen(false);
                    onRefresh();
                  }}
                >
                  ล้างทั้งหมด
                </button>
                <button type="button" className="smBtn" onClick={() => setQueueSheetOpen(false)}>
                  ปิด
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
