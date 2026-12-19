import { useEffect, useState } from 'react';
import {
  ABYSS_EXCHANGES,
  ABYSS_MAX_SQUAD,
  ABYSS_MONSTERS,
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
  const [showBestiary, setShowBestiary] = useState(false);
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

  const preferredSet = new Set(abyssState.preferredSquadIndices || []);

  // Build candidate disciple list ordered by deployed first, then remembered team, then CP descending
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
      const isRemembered = preferredSet.has(vsIdx);
      const busyElsewhere =
        d.st === 'raid' ||
        d.st === 'tower' ||
        d.st === 'heal' ||
        Boolean(d.ko) ||
        Boolean(d.dao) ||
        Boolean(d.as) ||
        Boolean(v.wk);
      const busyLabel = d.ko
        ? '🤕 บาดเจ็บ'
        : d.dao || d.as
        ? '✨ พิธีจุติ'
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
      return { v, vsIdx, d, maxHp, cp, inAbyss, isRemembered, busyElsewhere, busyLabel };
    })
    .sort((a, b) => {
      if (a.inAbyss !== b.inAbyss) return a.inAbyss ? -1 : 1;
      if (a.isRemembered !== b.isRemembered) return a.isRemembered ? -1 : 1;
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
              <h2 className="smTitle">🌑 เกาะคราส</h2>
              <span className="smMeta abyssMetaRow">
                <span className="abyssPhasePill" style={{ color: phaseInk, borderColor: phaseInk }}>
                  {phaseDef.icon} {phaseDef.name}
                </span>
                <span>
                  ชั้น {snap.depth}/{snap.maxDepth} · 💎 {shards.toLocaleString('en')}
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

          <div className="smTabs" role="tablist" aria-label="แท็บเกาะคราส">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'squad'}
              className={`smTab${tab === 'squad' ? ' on' : ''}`}
              onClick={() => setTab('squad')}
            >
              <span>⚔️ ทีม</span>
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
              <span>🪨 อัปเกรด</span>
              {upgradeableRelicCount > 0 && <span className="smTabCount">{upgradeableRelicCount}</span>}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'exchange'}
              className={`smTab${tab === 'exchange' ? ' on' : ''}`}
              onClick={() => setTab('exchange')}
            >
              <span>💎 แลกของ</span>
              {affordableExchangeCount > 0 && (
                <span className="smTabCount isSoft">{affordableExchangeCount}</span>
              )}
            </button>
          </div>
        </div>

        <div className="smBody">
          {tab === 'squad' && (
            <>
              {/* Compact Depth & Auto Controls */}
              <div className="abyssBannerCard">
                <div className="abyssBannerMain">
                  <div className="abyssBannerTitle">
                    ชั้น {snap.depth}/{snap.maxDepth}
                  </div>
                  <div className="abyssBannerDesc">
                    ออโต้ถอยพักเลือดต่ำกว่า 25% จำทีมเดิม ลดชั้นและล็อคเองถ้าทีมแตก และเก็บหีบที่รอให้เมื่อเปลี่ยนชั้น
                  </div>
                </div>
                <div className="abyssSimpleCtrl">
                  <div className="abyssDepthRow">
                    <button
                      type="button"
                      className="smBtn isXs"
                      disabled={snap.depth <= 1}
                      aria-label="ลดชั้น"
                      onClick={() => trigger(() => engine.setAbyssDepth(snap.depth - 1))}
                    >
                      −
                    </button>
                    <span className="abyssDepthVal">ชั้น {snap.depth}</span>
                    <button
                      type="button"
                      className="smBtn isXs"
                      disabled={snap.depth >= snap.maxDepth}
                      aria-label="เพิ่มชั้น"
                      onClick={() => trigger(() => engine.setAbyssDepth(snap.depth + 1))}
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    className={`smBtn isXs${snap.autoPlay ? ' isOk' : ''}`}
                    title="เติมทีม (จำทีมเดิม) ถอยพักเลือดน้อย เปิดหีบ จุดผนึก และปลุกบอสอัตโนมัติ"
                    onClick={() => trigger(() => engine.toggleAbyssAutoPlay())}
                  >
                    {snap.autoPlay ? '🤖 ออโต้: เปิด' : '⏸️ ออโต้: ปิด'}
                  </button>
                  <button
                    type="button"
                    className={`smBtn isXs${snap.autoDepth ? ' isOk' : ''}`}
                    title="ขึ้นชั้นถัดไปเองเมื่อชนะบอส (ถ้าทีมแตกหรือล้มติด 3 ครั้งจะลดชั้นและล็อคให้อัตโนมัติ)"
                    onClick={() => trigger(() => engine.toggleAbyssAutoDepth())}
                  >
                    {snap.autoDepth ? '🔁 ขึ้นชั้นเอง' : '🔒 ล็อคชั้น'}
                  </button>
                  <button
                    type="button"
                    className={`smBtn isXs${snap.autoRelic ? ' isOk' : ''}`}
                    title="อัปเกรดรีลิคที่ราคาถูกที่สุดให้อัตโนมัติเมื่อผลึกพอ"
                    onClick={() => trigger(() => engine.toggleAbyssAutoRelic())}
                  >
                    {snap.autoRelic ? '🪨 อัปรีลิค: เปิด' : '🪨 อัปรีลิค: ปิด'}
                  </button>
                </div>
              </div>

              {/* Simple Boss Status */}
              <div className="abyssRitualCard">
                <div className="abyssRitualHead">
                  <div className="abyssSectionTitle">
                    {snap.bossAlive
                      ? `👑 ${snap.bossName} · Lv.${snap.bossLv}`
                      : snap.bossCooldownSec > 0.1
                      ? `⏳ บอสกำลังเกิดใหม่ (${Math.ceil(snap.bossCooldownSec)} วิ)`
                      : `🕯️ ผนึก ${snap.sealsLit}/${snap.sealsTotal} · ชนะบอสเพื่อปลดชั้นถัดไป`}
                  </div>
                  {!snap.bossAlive && snap.bossCooldownSec <= 0.1 && (
                    <button
                      type="button"
                      className="smBtn isXs isPri"
                      onClick={() => trigger(() => engine.summonAbyssBoss())}
                    >
                      {allSealsLit ? '👑 ปลุกบอส!' : '⚡ ปลุกบอสเลย'}
                    </button>
                  )}
                </div>

                {snap.bossAlive && (
                  <div className="abyssBossPanel">
                    <div className="abyssBossRow">
                      <span>พลัง {fmtCombatNum(snap.bossCp)}</span>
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
                )}
              </div>

              {/* Squad Action Bar */}
              <div className="abyssSquadBar">
                <span className="abyssSectionTitle">
                  ทีม ({snap.squadCount}/{ABYSS_MAX_SQUAD})
                </span>
                <div className="abyssSquadBtns">
                  <button
                    type="button"
                    className="smBtn isXs isOk"
                    disabled={snap.squadCount >= ABYSS_MAX_SQUAD}
                    onClick={() => trigger(() => engine.deployBestAbyss())}
                  >
                    ⚡ ส่งทีม
                  </button>
                  <button
                    type="button"
                    className="smBtn isXs"
                    disabled={snap.squadCount === 0}
                    onClick={() => trigger(() => engine.recallAllAbyss())}
                  >
                    เรียกกลับหมด
                  </button>
                </div>
              </div>

              {/* Candidate Disciple Roster */}
              {disciples.length === 0 ? (
                <div className="smNote">ยังไม่มีศิษย์ในสำนัก รับศิษย์ก่อนส่งออกสำรวจเกาะสุริยคราส</div>
              ) : (
                <div className="abyssRosterGrid">
                  {disciples.map(({ v, vsIdx, d, maxHp, cp, inAbyss, isRemembered, busyElsewhere, busyLabel }) => {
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
                              {isRemembered && (
                                <span
                                  className="abyssPrefTag"
                                  title={
                                    inAbyss
                                      ? 'บันทึกอยู่ในทีมเดิม (ถอยพักแล้วจะกลับมาเอง)'
                                      : 'ระบบจำทีมไว้ เมื่อเลือดฟื้น >= 70% จะกลับเข้าทีมอัตโนมัติ'
                                  }
                                >
                                  💾 ทีมเดิม
                                </span>
                              )}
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
              <div className="abyssRelicTopBar">
                <div className="smNote">
                  ใช้ผลึก 💎 อัปเกรดพลังถาวร (ป้าย 「ทั้งสำนัก」 มีผลทุกเกาะ)
                </div>
                <button
                  type="button"
                  className={`smBtn isXs${snap.autoRelic ? ' isOk' : ''}`}
                  title="อัปเกรดรีลิคที่ราคาถูกที่สุดให้อัตโนมัติเมื่อผลึกพอ"
                  onClick={() => trigger(() => engine.toggleAbyssAutoRelic())}
                >
                  {snap.autoRelic ? '🪨 อัปรีลิคออโต้: เปิด' : '🪨 อัปรีลิคออโต้: ปิด'}
                </button>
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

              <div className="abyssBestiaryToggleRow">
                <button
                  type="button"
                  className="smBtn isXs"
                  onClick={() => setShowBestiary((v) => !v)}
                >
                  {showBestiary ? '▾ ซ่อนข้อมูลอสูร' : '▸ ดูข้อมูลอสูร'}
                </button>
              </div>
              {showBestiary && (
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
                          <span className="abyssBeastKill">ล้ม {kills.toLocaleString('en')}</span>
                        </div>
                        <div className="abyssBeastStats">
                          <span>Lv.{stats.lv}</span>
                          <span>❤️ {fmtCombatNum(stats.maxHp)}</span>
                          <span>⚔️ {fmtCombatNum(stats.atk)}</span>
                          <span>💎 {stats.shardMin}-{stats.shardMax}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        <div className="smFoot isSpread">
          <span className="smMuted abyssTabular">
            บอสล้ม {snap.bossKills.toLocaleString('en')} · อสูรล้ม {abyssState.mobKills.toLocaleString('en')}
          </span>
          <button type="button" className="smBtn isFit" onClick={onClose}>
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
}
