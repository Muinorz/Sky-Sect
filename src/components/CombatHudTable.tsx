import { useState, type CSSProperties } from 'react';
import { fmtMonsterRespawn, getBossRespawnSec } from '../game/constants';
import { computeHpTickBg, SkySectEngine, type HudSnapshot } from '../game/engine';
import { getEternalEnemyCp } from '../game/tower';
import {
  fmtCombatNum,
  fmtShortHealTime,
  fmtShortPower,
  sortCombatHudRows,
  toLightInk,
  type CombatSortCol,
  type CombatSortState,
} from '../utils/hudHelpers';
import { CharacterPortrait } from './SectArtwork';

interface CombatHudTableProps {
  engine: SkySectEngine | null;
  combatRows: HudSnapshot['combatRows'];
  combatOpen: boolean;
  onToggleOpen: () => void;
  combatSort: CombatSortState;
  onSort: (col: Exclude<CombatSortCol, 'default'>) => void;
}

export function CombatHudTable({
  engine,
  combatRows,
  combatOpen,
  onToggleOpen,
  combatSort,
  onSort,
}: CombatHudTableProps) {
  if (combatRows.length === 0) return null;
  const sortedCombatRows = sortCombatHudRows(combatRows, combatSort);

  return (
    <div id="combatHud" className={`pan${!combatOpen ? ' isCollapsed' : ''}`}>
      <div className="combatHudHead">
        <button
          type="button"
          className="combatHudToggle"
          title={combatOpen ? 'ย่อหน้าต่างสถานะต่อสู้' : 'ขยายหน้าต่างสถานะต่อสู้'}
          onClick={onToggleOpen}
        >
          <span>⚔️ สถานะ</span>
          <span className="combatHudCount">
            {combatRows.filter((r) => r.st === 'raid' || r.st === 'tower').length}/
            {combatRows.length}
          </span>
          <span className="combatHudChev" aria-hidden="true">
            {combatOpen ? '▾' : '▸'}
          </span>
        </button>
      </div>

      {combatOpen && (
        <div className="combatHudBody">
          <table className="combatHudTable">
            <thead>
              <tr>
                <th
                  className="chColName"
                  aria-sort={
                    combatSort.col === 'name'
                      ? combatSort.dir === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                >
                  <button
                    type="button"
                    className={`chSortBtn${combatSort.col === 'name' ? ' isActive' : ''}`}
                    title="เรียงตามชื่อศิษย์"
                    onClick={() => onSort('name')}
                  >
                    <span>ศิษย์</span>
                    {combatSort.col === 'name' && (
                      <span className="chSortArrow" aria-hidden="true">
                        {combatSort.dir === 'asc' ? '▴' : '▾'}
                      </span>
                    )}
                  </button>
                </th>
                <th
                  className="chColIsl"
                  aria-sort={
                    combatSort.col === 'isl'
                      ? combatSort.dir === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                >
                  <button
                    type="button"
                    className={`chSortBtn${combatSort.col === 'isl' ? ' isActive' : ''}`}
                    title="เรียงตามสถานะ / เกาะ"
                    onClick={() => onSort('isl')}
                  >
                    <span>เกาะ</span>
                    {combatSort.col === 'isl' && (
                      <span className="chSortArrow" aria-hidden="true">
                        {combatSort.dir === 'asc' ? '▴' : '▾'}
                      </span>
                    )}
                  </button>
                </th>
                <th
                  className="chColNum"
                  aria-sort={
                    combatSort.col === 'dmg'
                      ? combatSort.dir === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                >
                  <button
                    type="button"
                    className={`chSortBtn${combatSort.col === 'dmg' ? ' isActive' : ''}`}
                    title="เรียงตามดาเมจรวม"
                    onClick={() => onSort('dmg')}
                  >
                    {combatSort.col === 'dmg' && (
                      <span className="chSortArrow" aria-hidden="true">
                        {combatSort.dir === 'asc' ? '▴' : '▾'}
                      </span>
                    )}
                    <span>ดาเมจ</span>
                  </button>
                </th>
                <th
                  className="chColNum"
                  aria-sort={
                    combatSort.col === 'taken'
                      ? combatSort.dir === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                >
                  <button
                    type="button"
                    className={`chSortBtn${combatSort.col === 'taken' ? ' isActive' : ''}`}
                    title="เรียงตามดาเมจที่ได้รับ"
                    onClick={() => onSort('taken')}
                  >
                    {combatSort.col === 'taken' && (
                      <span className="chSortArrow" aria-hidden="true">
                        {combatSort.dir === 'asc' ? '▴' : '▾'}
                      </span>
                    )}
                    <span>รับ</span>
                  </button>
                </th>
                <th
                  className="chColNum"
                  aria-sort={
                    combatSort.col === 'heal'
                      ? combatSort.dir === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                >
                  <button
                    type="button"
                    className={`chSortBtn${combatSort.col === 'heal' ? ' isActive' : ''}`}
                    title="เรียงตามการรักษา"
                    onClick={() => onSort('heal')}
                  >
                    {combatSort.col === 'heal' && (
                      <span className="chSortArrow" aria-hidden="true">
                        {combatSort.dir === 'asc' ? '▴' : '▾'}
                      </span>
                    )}
                    <span>รักษา</span>
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedCombatRows.map((r) => (
                <tr
                  key={r.vsIdx}
                  role="button"
                  tabIndex={0}
                  className={`combatHudRow${r.isFollowed ? ' isFollowed' : ''}${
                    r.st === 'raid' || r.st === 'tower' ? ' isRaid' : ''
                  }${r.ko ? ' isKo' : ''}`}
                  title="แตะเพื่อติดตามกล้องศิษย์คนนี้"
                  onClick={() => engine?.toggleFollowDisciple(r.vsIdx)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      engine?.toggleFollowDisciple(r.vsIdx);
                    }
                  }}
                >
                  <td className="chColName">
                    <div className="chPersonCell">
                      <span className="chPortrait" style={{ borderColor: toLightInk(r.color, '#94a3b8') }}>
                        <CharacterPortrait
                          kind="disciple"
                          disciple={engine?.world.vs[r.vsIdx]?.sx}
                          vsIdx={r.vsIdx}
                          ln={r.ln}
                          accentColor={r.color}
                          alt={r.name}
                        />
                      </span>
                      <div className="chNameWrap">
                        <div
                          className={`chHpBg${
                            r.hpPct <= 30 ? ' isLow' : r.hpPct <= 60 ? ' isMid' : ''
                          }`}
                          style={{ width: `${r.hpPct}%` }}
                        />
                        <span className="chNameLine">
                          <span className="chIcon">{r.icon}</span>
                          <span className="chName" style={{ color: toLightInk(r.color, '#0f172a') }}>
                            {r.name}
                          </span>
                          {r.isFollowed && (
                            <span className="chFollowPin" title="กำลังติดตามกล้อง">
                              👁️
                            </span>
                          )}
                        </span>
                        <span className="chMetaLine">
                          <span className="chLvTag">Lv.{r.lv}</span>
                          <span className="chCpTag">⚔️{fmtShortPower(r.cp)}</span>
                          {(r.hasGuard || r.hasShield || r.hasAtkBuff || r.ultReady) && (
                            <span className="chBuffRow">
                              {r.hasGuard && <span title="กำลังตั้งท่าป้องกัน">🛡️</span>}
                              {r.hasShield && <span title="เกราะกายาทำงาน">💠</span>}
                              {r.hasAtkBuff && <span title="บัฟพลังโจมตีทีม">🔥</span>}
                              {r.ultReady && <span title="ท่าไม้ตายพร้อมใช้">⚡</span>}
                            </span>
                          )}
                          {r.st === 'heal' && r.healRemSec != null && r.healRemSec > 0 && (
                            <span className="chHealTime">💚{fmtShortHealTime(r.healRemSec)}</span>
                          )}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="chColIsl" title={r.islandTitle}>
                    <div className="chIslCell">
                      <span
                        className={`chIslTag${
                          r.st === 'raid' || r.st === 'tower'
                            ? r.ko
                              ? ' isKo'
                              : ' isRaid'
                            : r.st === 'heal'
                            ? ' isHeal'
                            : ''
                        }`}
                      >
                        {r.islandLabel}
                      </span>
                      {r.targetKind && (
                        <span
                          className={`chTargetTag${
                            r.targetKind === 'boss' || r.targetKind === 'towerBoss' ? ' isBoss' : ' isMob'
                          }`}
                        >
                          {r.targetKind === 'boss'
                            ? '🐉 บอส'
                            : r.targetKind === 'minion'
                            ? '🐺 มอน'
                            : r.targetKind === 'towerBoss'
                            ? '👹 บอส'
                            : '⚔️ ดวล'}
                        </span>
                      )}
                    </div>
                  </td>
                  <td
                    className="chColNum isDmg"
                    title={`${Math.round(r.dmg).toLocaleString('en')}${
                      r.dps > 0 ? ` (${Math.round(r.dps).toLocaleString('en')}/วิ)` : ''
                    }`}
                  >
                    <div className="chDmgStack">
                      <span>{fmtCombatNum(r.dmg)}</span>
                      {r.dps > 0 && <span className="chDpsSub">{fmtCombatNum(r.dps)}/วิ</span>}
                    </div>
                  </td>
                  <td className="chColNum isTaken" title={Math.round(r.taken).toLocaleString('en')}>
                    {fmtCombatNum(r.taken)}
                  </td>
                  <td className="chColNum isHeal" title={Math.round(r.heal).toLocaleString('en')}>
                    {fmtCombatNum(r.heal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

interface IslandCenterHudProps {
  engine: SkySectEngine | null;
  hud: HudSnapshot;
}

export function IslandCenterHud({ engine, hud }: IslandCenterHudProps) {
  const [towerHudOpen, setTowerHudOpen] = useState(true);

  if (hud.viewIsl === 2 && engine) {
    const twRun = engine.sect.towerRun;
    const sortedParty = [...twRun.party].sort((a, b) => a.duelSlot - b.duelSlot);
    const enemiesAlive = twRun.enemies.filter((e) => e.hp > 0).length;

    return (
      <div id="towerLiveHud" className={`pan${!towerHudOpen ? ' isCollapsed' : ''}`}>
        <div className="tlhHead">
          <button
            type="button"
            className="tlhToggleBtn"
            title={towerHudOpen ? 'ย่อแถบดวล 1-1' : 'ขยายแถบดวล 1-1'}
            onClick={() => setTowerHudOpen((v) => !v)}
          >
            <span className="tlhTitle">🏝️ เกาะนิรันดร์</span>
            <span className="tlhCount">⚔️ {hud.towerFighterCount}/5</span>
            <span className="tlhChev" aria-hidden="true">
              {towerHudOpen ? '▾' : '▸'}
            </span>
          </button>
          <button
            type="button"
            className="tlhHomeBtn"
            title="สลับมุมมองกลับสำนัก"
            onClick={() => engine.setViewIsland(0)}
          >
            ⛩️ สำนัก
          </button>
        </div>

        {towerHudOpen &&
          (sortedParty.length > 0 ? (
            <div className="tlhDuelList">
              {sortedParty.map((p) => {
                const enemy =
                  twRun.enemies.find((e) => e.id === p.duelEnemyId) ??
                  twRun.enemies.find((e) => e.duelVsIdx === p.vsIdx) ??
                  twRun.enemies[p.duelSlot];
                const pCurHp = Math.max(0, Math.ceil(p.hp));
                const pMaxHp = Math.max(1, p.maxHp);
                const pPct = Math.max(0, Math.min(100, (pCurHp / pMaxHp) * 100));
                const eAlive = !!enemy && enemy.hp > 0;
                const eCurHp = enemy ? Math.max(0, Math.ceil(enemy.hp)) : 0;
                const eMaxHp = enemy ? Math.max(1, enemy.maxHp) : 1;
                const ePct = eAlive ? Math.max(0, Math.min(100, (eCurHp / eMaxHp) * 100)) : 0;
                const eCp = enemy ? getEternalEnemyCp(enemy) : 0;
                const respSec = enemy && !eAlive ? Math.max(1, Math.ceil(enemy.respawnT || 0)) : 0;

                return (
                  <div key={p.vsIdx} className="tlhDuelRow">
                    <div
                      className="tlhSide isParty"
                      title={`${p.name} · ⚡${fmtCombatNum(p.cp)} · ⚔️${fmtCombatNum(p.atk)} · ❤️${fmtCombatNum(pCurHp)}`}
                    >
                      <div className="tlhNameRow">
                        <span className="tlhAvatar" style={{ borderColor: toLightInk(p.color, '#047857') }}>
                          <CharacterPortrait
                            kind="disciple"
                            disciple={engine.world.vs[p.vsIdx]?.sx}
                            vsIdx={p.vsIdx}
                            ln={p.ln}
                            accentColor={p.color}
                            alt={p.name}
                          />
                        </span>
                        <span className="tlhName" style={{ color: toLightInk(p.color, '#047857') }}>
                          {p.name}
                        </span>
                        <span className="tlhHpMini">{fmtCombatNum(pCurHp)}</span>
                      </div>
                      <div className="tlhTrack">
                        <div className="tlhFill isParty" style={{ width: `${pPct}%` }} />
                      </div>
                    </div>

                    <div className="tlhVs" aria-hidden="true">
                      VS
                    </div>

                    <div
                      className={`tlhSide isEnemy${!eAlive ? ' isWaiting' : ''}`}
                      title={
                        enemy
                          ? `${enemy.name} · ⚡${fmtCombatNum(eCp)} · ⚔️${fmtCombatNum(enemy.atk)} · ❤️${fmtCombatNum(eCurHp)}`
                          : 'รอพบคู่ดวล'
                      }
                    >
                      {enemy ? (
                        <>
                          <div className="tlhNameRow">
                            <span className="tlhName" style={{ color: toLightInk(enemy.color, '#b91c1c') }}>
                              {enemy.icon} {enemy.name}
                            </span>
                            <span className="tlhHpMini isEnemy">
                              {eAlive ? fmtCombatNum(eCurHp) : `↻${respSec}วิ`}
                            </span>
                          </div>
                          <div className="tlhTrack">
                            <div className="tlhFill isEnemy" style={{ width: `${ePct}%` }} />
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="tlhNameRow">
                            <span className="tlhName">รอพบคู่ดวล...</span>
                          </div>
                          <div className="tlhTrack">
                            <div className="tlhFill isEnemy" style={{ width: '0%' }} />
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="tlhEmpty">
              <span>
                {twRun.enemies.length > 0
                  ? `👹 อสูร ${enemiesAlive}/${twRun.enemies.length}`
                  : '🏝️ ลานประลองว่าง'}
              </span>
              <span>
                {hud.towerFighterCount > 0 ? '💨 กำลังเข้าดวล 1-1' : '⏳ รอศิษย์เข้าดวล'}
              </span>
            </div>
          ))}
      </div>
    );
  }

  if (hud.viewIsl === 1 && engine) {
    const bossZone = engine.sect.IS[hud.zoneIdx];
    const bossEntry = engine.sect.bossHP[hud.zoneIdx]?.[0];
    if (!bossZone || !bossEntry) return null;
    const bossMax = bossZone.hp * engine.sect.st.m[hud.zoneIdx];
    const bossHp = Math.max(0, Math.ceil(bossEntry.hp));
    const bossPct = Math.max(0, (bossEntry.hp / Math.max(1, bossMax)) * 100);
    const bossRespawnTotal = getBossRespawnSec(hud.zoneIdx) || 30;
    const bossRespawnPct =
      bossEntry.hp <= 0
        ? Math.max(0, Math.min(100, ((bossRespawnTotal - bossEntry.rs) / bossRespawnTotal) * 100))
        : 0;

    return (
      <div id="bh" className={hud.zoneLocked ? 'isLocked' : ''}>
        <div className="bhTop">
          <div className="zn" title={`${hud.zoneIdx + 1}. ${bossZone.n} (${bossZone.lr})`}>
            {hud.zoneLocked ? '🌫️ ' : ''}
            {hud.zoneIdx + 1}. {bossZone.n} <span className="znLv">({bossZone.lr})</span>
            {!hud.zoneLocked && (
              <span className="znCp">
                {' '}
                · ⚡
                {fmtCombatNum(
                  getEternalEnemyCp({
                    maxHp: bossMax,
                    atk: bossZone.atk * (engine.sect.st.m[hud.zoneIdx] || 1),
                    def: Math.round((32 + hud.zoneIdx * 28) * (engine.sect.st.m[hud.zoneIdx] || 1)),
                  })
                )}
              </span>
            )}
            {engine.sect.st.wt ? ` · 🌐+${engine.sect.st.wt}` : ''}
          </div>
          <button
            type="button"
            className="bhHomeBtn"
            title="กลับมุมมองสำนัก"
            onClick={() => engine.setViewIsland(0)}
          >
            ⛩️ สำนัก
          </button>
        </div>

        <div className="bhBot">
          <button
            type="button"
            className={`bhNavBtn${hud.zoneIdx <= 0 ? ' lk' : ''}`}
            disabled={hud.zoneIdx <= 0}
            title="เกาะก่อนหน้า"
            aria-label="เกาะก่อนหน้า"
            onClick={() => engine.focusZone(hud.zoneIdx - 1)}
          >
            ◀
          </button>

          {hud.zoneLocked ? (
            <div className="mistCompact">
              <span>🔒</span>
              {hud.zoneIdx > 0 && (
                <span>
                  บอส {hud.zoneIdx} {hud.zonePrevKilled ? '✅' : '⏳'}
                </span>
              )}
              <span>
                Lv.{hud.maxDiscipleLv}/{hud.zoneUnlockReqLv}{' '}
                {hud.maxDiscipleLv >= hud.zoneUnlockReqLv ? '✅' : '⏳'}
              </span>
            </div>
          ) : (
            <div
              className="hb"
              style={
                {
                  '--hp-ticks': bossEntry.hp > 0 ? computeHpTickBg(bossMax, 16) : 'none',
                } as CSSProperties
              }
            >
              {bossEntry.hp > 0 ? (
                <div className="hf" style={{ width: `${bossPct}%` }} />
              ) : (
                <div className="hf isRespawn" style={{ width: `${bossRespawnPct}%` }} />
              )}
              <span className="ht">
                {bossEntry.hp > 0
                  ? `HP ${fmtCombatNum(bossHp)} / ${fmtCombatNum(bossMax)}`
                  : `✨ เกิดใน ${fmtMonsterRespawn(bossEntry.rs)}`}
              </span>
            </div>
          )}

          <button
            type="button"
            className={`bhNavBtn${hud.zoneIdx + 1 >= engine.sect.IS.length ? ' lk' : ''}`}
            disabled={hud.zoneIdx + 1 >= engine.sect.IS.length}
            title="เกาะถัดไป"
            aria-label="เกาะถัดไป"
            onClick={() => engine.focusZone(hud.zoneIdx + 1)}
          >
            ▶
          </button>
        </div>
      </div>
    );
  }

  return null;
}
