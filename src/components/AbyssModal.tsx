import { useEffect, useState } from 'react';
import {
  ABYSS_EXCHANGES,
  ABYSS_MAX_SQUAD,
  ABYSS_MONSTERS,
  ABYSS_OBELISK_LOCAL,
  ABYSS_PHASES,
  ABYSS_RELICS,
  computeAbyssEnemyStats,
  getAbyssRelicCost,
  normalizeAbyssState,
} from '../game/abyss';
import { LN } from '../game/constants';
import type { SkySectEngine } from '../game/engine';
import type { AbyssMonsterKind } from '../types/game';
import { fmtCombatNum, fmtShortPower, toLightInk } from '../utils/hudHelpers';
import { CharacterPortrait } from './SectArtwork';

type AbyssTab = 'squad' | 'relics' | 'exchange';

interface AbyssModalProps {
  engine: SkySectEngine;
  onClose: () => void;
  onRefresh: () => void;
}

const BESTIARY_ORDER: readonly AbyssMonsterKind[] = [
  'eclipse_hound',
  'runic_sentinel',
  'lantern_wraith',
  'ember_wyvern',
  'eclipse_sovereign',
];

export function AbyssModal({ engine, onClose, onRefresh }: AbyssModalProps) {
  const [tab, setTab] = useState<AbyssTab>('squad');
  const [, setTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 350);
    return () => window.clearInterval(id);
  }, []);

  const st = engine.sect.st;
  const abyssState = normalizeAbyssState(st.abyss);
  const snap = engine.abyss.getSnapshot();
  const phaseDef = ABYSS_PHASES.find((p) => p.id === snap.phaseId) ?? ABYSS_PHASES[0];
  const phaseInk = toLightInk(phaseDef.accentCss, '#334155');
  const shards = abyssState.shards;

  const trigger = (fn: () => unknown) => {
    fn();
    setTick((t) => t + 1);
    onRefresh();
  };

  // Build candidate disciple list ordered by deployed first, then CP descending
  const disciples = engine.world.vs
    .map((v, vsIdx) => ({ v, vsIdx, d: v?.sx }))
    .filter((entry): entry is { v: NonNullable<typeof entry.v>; vsIdx: number; d: NonNullable<typeof entry.d> } =>
      Boolean(entry.v && entry.d)
    )
    .map((entry) => {
      const { v, vsIdx, d } = entry;
      const eff = engine.sect.getEffectiveStats(d);
      const maxHp = Math.max(1, eff[0]);
      const cp = engine.sect.cp(d);
      const inAbyss = d.st === 'abyss';
      const busyElsewhere = d.st === 'raid' || d.st === 'tower' || d.st === 'heal' || Boolean(d.ko) || Boolean(v.wk);
      const busyLabel = d.ko
        ? '🤕 บาดเจ็บ'
        : v.wk
        ? '⚒️ ทำงาน'
        : d.st === 'raid'
        ? `🐉 เกาะ ${d.isl + 1}`
        : d.st === 'tower'
        ? '🏟️ นิรันดร์'
        : d.st === 'heal'
        ? '🏥 พักฟื้น'
        : d.ln === 5
        ? '⚒️ ช่างสำนัก'
        : d.ln < 0
        ? '🧹 ศิษย์ใหม่'
        : '⛩️ สำนัก';
      return { v, vsIdx, d, maxHp, cp, inAbyss, busyElsewhere, busyLabel };
    })
    .sort((a, b) => {
      if (a.inAbyss !== b.inAbyss) return a.inAbyss ? -1 : 1;
      if (a.busyElsewhere !== b.busyElsewhere) return a.busyElsewhere ? 1 : -1;
      return b.cp - a.cp;
    });

  const upgradeableRelicCount = ABYSS_RELICS.filter(
    (r) => shards >= getAbyssRelicCost(r.id, abyssState.relics[r.id] || 0)
  ).length;
  const affordableExchangeCount = ABYSS_EXCHANGES.filter((e) => shards >= e.cost).length;
  const allSealsLit = snap.sealsLit >= snap.sealsTotal;

  return (
    <div className="ov" onClick={onClose}>
      <div className="smCard isWide isAbyssCard" onClick={(e) => e.stopPropagation()}>
        <div className="smHead abyssHead">
          <div className="smHeadRow">
            <div className="smHeadLeft">
              <h2 className="smTitle">🌑 เกาะสุริยคราส</h2>
              <span className="smMeta abyssMetaRow">
                <span className="abyssPhasePill" style={{ color: phaseInk, borderColor: phaseInk }}>
                  {phaseDef.icon} {phaseDef.name} ({Math.max(1, Math.ceil(snap.phaseRemSec))}วิ)
                </span>
                <span>
                  ชั้นลึก {snap.depth}/{snap.maxDepth} · 💎 {shards.toLocaleString('en')} · 👑 ล้ม {snap.bossKills}
                </span>
              </span>
            </div>
            <div className="smHeadRight">
              <button
                type="button"
                className="smBtn isXs isInfo"
                title="ย้ายกล้องไปส่องเกาะสุริยคราส"
                onClick={() => {
                  engine.focusAbyssIsland();
                  onClose();
                }}
              >
                👁️ ส่องเกาะ
              </button>
              <button type="button" className="smClose" aria-label="ปิดหน้าต่าง" onClick={onClose}>
                ✕
              </button>
            </div>
          </div>

          <div className="smTabs" role="tablist" aria-label="แท็บเกาะสุริยคราส">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'squad'}
              className={`smTab${tab === 'squad' ? ' on' : ''}`}
              onClick={() => setTab('squad')}
            >
              <span>⚔️ ทีม & แท่นคราส</span>
              <span className="smTabCount isSoft">
                {snap.squadCount}/{ABYSS_MAX_SQUAD}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'relics'}
              className={`smTab${tab === 'relics' ? ' on' : ''}`}
              onClick={() => setTab('relics')}
            >
              <span>🪨 ศิลาจารึก</span>
              {upgradeableRelicCount > 0 && <span className="smTabCount">{upgradeableRelicCount}</span>}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'exchange'}
              className={`smTab${tab === 'exchange' ? ' on' : ''}`}
              onClick={() => setTab('exchange')}
            >
              <span>💎 แลกสมบัติ & อสูร</span>
              {affordableExchangeCount > 0 && (
                <span className="smTabCount isSoft">{affordableExchangeCount}</span>
              )}
            </button>
          </div>
        </div>

        <div className="smBody">
          {tab === 'squad' && (
            <>
              {/* Eclipse Phase & Depth Bar */}
              <div className="abyssBannerCard">
                <div className="abyssBannerMain">
                  <div className="abyssBannerTitle" style={{ color: phaseInk }}>
                    {phaseDef.icon} ช่วงเวลา: {phaseDef.name}{' '}
                    <span className="abyssBannerSub">
                      (ดรอป ×{phaseDef.lootMul.toFixed(2).replace(/\.?0+$/, '')} · ผลึก ×
                      {phaseDef.shardMul.toFixed(1).replace(/\.0$/, '')} · EXP ×
                      {phaseDef.expMul.toFixed(1).replace(/\.0$/, '')})
                    </span>
                  </div>
                  <div className="abyssBannerDesc">{phaseDef.desc}</div>
                </div>
                <div className="abyssDepthCtrl">
                  <div className="abyssDepthRow">
                    <button
                      type="button"
                      className="smBtn isXs"
                      disabled={snap.depth <= 1}
                      aria-label="ลดชั้นความลึก"
                      onClick={() => trigger(() => engine.setAbyssDepth(snap.depth - 1))}
                    >
                      −
                    </button>
                    <span className="abyssDepthVal" title={`ปลดล็อกสูงสุดชั้น ${snap.maxDepth}`}>
                      ชั้น {snap.depth}/{snap.maxDepth}
                    </span>
                    <button
                      type="button"
                      className="smBtn isXs"
                      disabled={snap.depth >= snap.maxDepth}
                      aria-label="เพิ่มชั้นความลึก"
                      onClick={() => trigger(() => engine.setAbyssDepth(snap.depth + 1))}
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    className={`smBtn isXs${snap.autoDepth ? ' isOk' : ''}`}
                    title="เลื่อนชั้นถัดไปอัตโนมัติทันทีเมื่อโค่นจ้าวสุริยคราสสำเร็จ"
                    onClick={() => trigger(() => engine.toggleAbyssAutoDepth())}
                  >
                    {snap.autoDepth ? '🔁 ไต่ชั้นอัตโนมัติ' : '⏸️ ฟาร์มชั้นเดิม'}
                  </button>
                </div>
              </div>

              {/* 3 Obelisk Seals + Sovereign Boss Panel */}
              <div className="abyssRitualCard">
                <div className="abyssRitualHead">
                  <div>
                    <div className="abyssSectionTitle">
                      🕯️ เสาผนึกทั้ง 3 ({snap.sealsLit}/{snap.sealsTotal}) · อสูร {snap.mobAlive}/{snap.mobMax} · หีบคราส {snap.activeChests}
                    </div>
                    <div className="smMuted">
                      จุดเสาผนึกครบ 3 ต้นเพื่อปลุก 「จ้าวสุริยคราสบรรพกาล」 (ปราบบอสเพื่อปลดล็อกชั้นถัดไป & หีบจักรพรรดิ)
                    </div>
                  </div>
                  {snap.bossAlive ? (
                    <span className="abyssBossLiveTag">👑 บอสกำลังอาละวาด</span>
                  ) : snap.bossCooldownSec > 0.1 ? (
                    <span className="abyssBossCdTag">⏳ รีคูลดาวน์ {Math.ceil(snap.bossCooldownSec)}วิ</span>
                  ) : (
                    <button
                      type="button"
                      className="smBtn isXs isPri"
                      onClick={() => trigger(() => engine.summonAbyssBoss())}
                    >
                      {allSealsLit ? '👑 อัญเชิญบอส!' : '⚡ อัญเชิญทันที'}
                    </button>
                  )}
                </div>

                {snap.bossAlive ? (
                  <div className="abyssBossPanel">
                    <div className="abyssBossRow">
                      <span>
                        👑 <b>{snap.bossName}</b> · Lv.{snap.bossLv} · ⚡{fmtCombatNum(snap.bossCp)}
                      </span>
                      <span className="abyssTabular">
                        {fmtCombatNum(snap.bossHp)} / {fmtCombatNum(snap.bossMaxHp)}
                      </span>
                    </div>
                    <div className="smProg">
                      <i
                        className="isWarn"
                        style={{
                          width: `${Math.max(0, Math.min(100, (snap.bossHp / Math.max(1, snap.bossMaxHp)) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="abyssObeliskGrid">
                    {ABYSS_OBELISK_LOCAL.map((ob) => {
                      const lit = Boolean(snap.obeliskLit[ob.id]);
                      const busy = snap.bossCooldownSec > 0.1;
                      return (
                        <button
                          key={ob.id}
                          type="button"
                          className={`abyssObeliskBtn${lit ? ' isLit' : ''}`}
                          disabled={lit || busy}
                          onClick={() => trigger(() => engine.interactAbyssObelisk(ob.id))}
                        >
                          <span>{lit ? '🔥' : '🕯️'}</span>
                          <span>{ob.name}</span>
                          <span className="abyssObeliskState">{lit ? 'ติดไฟแล้ว' : busy ? 'พักแท่น' : 'แตะจุดไฟ'}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Squad Action Bar */}
              <div className="abyssSquadBar">
                <span className="abyssSectionTitle">
                  🛡️ ทีมสำรวจ ({snap.squadCount}/{ABYSS_MAX_SQUAD} คน)
                </span>
                <div className="abyssSquadBtns">
                  <button
                    type="button"
                    className="smBtn isXs isOk"
                    disabled={snap.squadCount >= ABYSS_MAX_SQUAD}
                    onClick={() => trigger(() => engine.deployBestAbyss())}
                  >
                    ⚡ ส่งยอดฝีมือ
                  </button>
                  <button
                    type="button"
                    className="smBtn isXs"
                    disabled={snap.squadCount === 0}
                    onClick={() => trigger(() => engine.recallAllAbyss())}
                  >
                    ⛩️ เรียกกลับหมด
                  </button>
                </div>
              </div>

              {/* Candidate Disciple Roster */}
              {disciples.length === 0 ? (
                <div className="smNote">ยังไม่มีศิษย์ในสำนัก รับศิษย์ก่อนส่งออกสำรวจเกาะสุริยคราส</div>
              ) : (
                <div className="abyssRosterGrid">
                  {disciples.map(({ v, vsIdx, d, maxHp, cp, inAbyss, busyElsewhere, busyLabel }) => {
                    const lnDef = d.ln >= 0 ? LN[d.ln] : null;
                    const accent = lnDef ? `#${(lnDef.c ?? 0x94a3b8).toString(16).padStart(6, '0')}` : '#64748b';
                    const nameInk = toLightInk(accent, '#1e293b');
                    const curHp = Math.max(0, Math.round(d.hp));
                    const hpPct = Math.max(0, Math.min(100, Math.round((curHp / maxHp) * 100)));
                    const cannotJoin = !inAbyss && (busyElsewhere || snap.squadCount >= ABYSS_MAX_SQUAD);

                    return (
                      <div key={vsIdx} className={`abyssMemberCard${inAbyss ? ' isDeployed' : ''}`}>
                        <div className="abyssMemberTop">
                          <span className="abyssAvatar" style={{ borderColor: nameInk }}>
                            <CharacterPortrait
                              kind="disciple"
                              disciple={v.sx}
                              vsIdx={vsIdx}
                              ln={d.ln}
                              accentColor={accent}
                              alt={d.name || `ศิษย์ #${vsIdx + 1}`}
                            />
                          </span>
                          <div className="abyssMemberMeta">
                            <div className="abyssMemberNameRow">
                              <span className="abyssMemberName" style={{ color: nameInk }}>
                                {lnDef?.i ?? '🥋'} {d.name || `ศิษย์ #${vsIdx + 1}`}
                              </span>
                              <span className="abyssMemberLv">Lv.{d.lv}</span>
                            </div>
                            <div className="abyssMemberSub">
                              <span>⚡{fmtShortPower(cp)}</span>
                              <span>·</span>
                              <span>{inAbyss ? '🌑 ประจำการ' : busyLabel}</span>
                            </div>
                            <div className="smProg" style={{ marginTop: 3 }}>
                              <i className={hpPct > 35 ? 'isOk' : 'isWarn'} style={{ width: `${hpPct}%` }} />
                            </div>
                          </div>
                        </div>
                        <div className="abyssMemberAct">
                          {inAbyss ? (
                            <button
                              type="button"
                              className="smBtn isXs isDanger"
                              onClick={() => trigger(() => engine.recallAbyssDisciple(vsIdx))}
                            >
                              ถอนตัว
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="smBtn isXs isPri"
                              disabled={cannotJoin}
                              title={
                                busyElsewhere
                                  ? `ติดสถานะ: ${busyLabel}`
                                  : snap.squadCount >= ABYSS_MAX_SQUAD
                                  ? 'ทีมเต็มแล้ว (สูงสุด 6 คน)'
                                  : 'ส่งศิษย์เข้าเกาะสุริยคราส'
                              }
                              onClick={() =>
                                trigger(() => {
                                  const res = engine.deployAbyssDisciple(vsIdx);
                                  if (!res.ok && res.msg) engine.toast(res.msg);
                                })
                              }
                            >
                              ส่งออกรบ
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {tab === 'relics' && (
            <>
              <div className="smNote">
                💎 ใช้ <b>ผลึกสุริยคราส</b> ปลุกศิลาจารึกถาวร — ศิลาที่มีป้าย 「ทั้งสำนัก」 จะเพิ่มพลังให้ศิษย์ทุกคนทุกเกาะ!
              </div>
              <div className="abyssRelicGrid">
                {ABYSS_RELICS.map((r) => {
                  const lv = abyssState.relics[r.id] || 0;
                  const cost = getAbyssRelicCost(r.id, lv);
                  const canAfford = shards >= cost;
                  const isGlobal = r.scope === 'ทั้งสำนัก';
                  return (
                    <div key={r.id} className={`abyssRelicCard${isGlobal ? ' isGlobal' : ''}`}>
                      <div className="abyssRelicHead">
                        <span className="abyssRelicTitle">
                          {r.icon} {r.name}
                        </span>
                        <span className={`abyssScopeTag${isGlobal ? ' isGlobal' : ''}`}>{r.scope}</span>
                      </div>
                      <div className="abyssRelicLvRow">
                        <span>ระดับปัจจุบัน: <b>Lv.{lv}</b></span>
                        <span className="abyssBonusTxt">{r.formatBonus(lv)}</span>
                      </div>
                      <div className="abyssRelicNext">ถัดไป Lv.{lv + 1}: {r.formatBonus(lv + 1)}</div>
                      <button
                        type="button"
                        className={`smBtn isXs${canAfford ? ' isOk' : ''}`}
                        disabled={!canAfford}
                        onClick={() => trigger(() => engine.upgradeAbyssRelic(r.id))}
                      >
                        อัปเกรด ({cost}💎)
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'exchange' && (
            <>
              <div className="abyssSectionTitle">💎 ร้านแลกผลึกคราส (คงเหลือ {shards.toLocaleString('en')}💎)</div>
              <div className="abyssExchangeList">
                {ABYSS_EXCHANGES.map((ex) => {
                  const canAfford = shards >= ex.cost;
                  return (
                    <div key={ex.id} className="smListItem">
                      <div className="smListMain">
                        <div className="smListTop">
                          <span className="smListTitle">
                            {ex.icon} {ex.name}
                          </span>
                          <span className="abyssCostPill">{ex.cost}💎</span>
                        </div>
                        <div className="smListSub">{ex.desc(snap.depth)}</div>
                      </div>
                      <div className="smListActs">
                        <button
                          type="button"
                          className={`smBtn isXs${canAfford ? ' isPri' : ''}`}
                          disabled={!canAfford}
                          onClick={() => trigger(() => engine.exchangeAbyssReward(ex.id))}
                        >
                          แลก
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="abyssSectionTitle" style={{ marginTop: 10 }}>
                📖 สารานุกรมอสูรคราส (คำนวณพลังที่ชั้น {snap.depth} · {phaseDef.name})
              </div>
              <div className="abyssBestiaryGrid">
                {BESTIARY_ORDER.map((kind) => {
                  const def = ABYSS_MONSTERS[kind];
                  const stats = computeAbyssEnemyStats(kind, 'normal', snap.depth, snap.phaseId);
                  const kills = abyssState.bestiary[kind] || 0;
                  const ink = toLightInk(`#${def.accentHex.toString(16).padStart(6, '0')}`, '#334155');
                  return (
                    <div key={kind} className={`abyssBeastCard${def.isBoss ? ' isBoss' : ''}`}>
                      <div className="abyssBeastHead">
                        <span className="abyssBeastName" style={{ color: ink }}>
                          {def.icon} {def.name}
                        </span>
                        <span className="abyssBeastKill">สังหาร {kills.toLocaleString('en')}</span>
                      </div>
                      <div className="abyssBeastTrait">{def.title} — {def.trait}</div>
                      <div className="abyssBeastStats">
                        <span>Lv.{stats.lv}</span>
                        <span>❤️ {fmtCombatNum(stats.maxHp)}</span>
                        <span>⚔️ {fmtCombatNum(stats.atk)}</span>
                        <span>🛡️ {fmtCombatNum(stats.def)}</span>
                        <span>💎 {stats.shardMin}-{stats.shardMax}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <div className="smFoot isSpread">
          <span className="smMuted abyssTabular">
            อสูรล้ม {abyssState.mobKills.toLocaleString('en')} · หีบเปิด {abyssState.chestsOpened.toLocaleString('en')} · เสาจุด {abyssState.sealsLit.toLocaleString('en')}
          </span>
          <button type="button" className="smBtn isFit" onClick={onClose}>
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
}
