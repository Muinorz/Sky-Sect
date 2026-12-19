import { memo, useState, type CSSProperties } from 'react';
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

export const CombatHudTable = memo(function CombatHudTable({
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
            {combatRows.filter((r) => r.st === 'raid' || r.st === 'tower' || r.st === 'abyss').length}/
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
              {sortedCombatRows.map((r) => {
                const targetGlyph =
                  r.targetKind === 'boss'
                    ? '🐉'
                    : r.targetKind === 'minion'
                    ? '🐺'
                    : r.targetKind === 'towerBoss'
                    ? '👹'
                    : r.targetKind === 'towerMob'
                    ? '⚔️'
                    : r.targetKind === 'abyssBoss'
                    ? '👑'
                    : r.targetKind === 'abyssMob'
                    ? '🌑'
                    : '';
                let compactIslText = r.islandLabel;
                if (r.st === 'raid' && r.isl >= 0) {
                  compactIslText = `ก.${r.isl + 1}${r.ko ? '🤕' : targetGlyph}`;
                } else if (r.st === 'tower') {
                  if (r.islandLabel.includes('ข้าม')) compactIslText = '💨เหาะ';
                  else if (r.islandLabel.includes('แท่น')) compactIslText = '🚶แท่น';
                  else compactIslText = `นิรันดร์${r.ko ? '🤕' : targetGlyph}`;
                } else if (r.st === 'abyss') {
                  compactIslText = `คราส${r.ko ? '🤕' : targetGlyph}`;
                } else if (r.st === 'heal') {
                  compactIslText =
                    r.healRemSec != null && r.healRemSec > 0
                      ? `🏥${fmtShortHealTime(r.healRemSec)}`
                      : '🏥หมอ';
                }
                const isOffSectFight = r.st === 'raid' || r.st === 'tower' || r.st === 'abyss';
                const islToneClass = isOffSectFight
                  ? r.ko
                    ? ' isKo'
                    : r.st === 'abyss'
                    ? ' isAbyss'
                    : ' isRaid'
                  : r.st === 'heal'
                  ? ' isHeal'
                  : '';
                const rowTitle = `${r.icon} ${r.name} • Lv.${r.lv} • ⚔️${fmtShortPower(r.cp)} • HP ${r.hpPct}% (แตะเพื่อติดตามกล้อง)`;

                return (
                  <tr
                    key={r.vsIdx}
                    role="button"
                    tabIndex={0}
                    className={`combatHudRow${r.isFollowed ? ' isFollowed' : ''}${
                      isOffSectFight ? ' isRaid' : ''
                    }${r.ko ? ' isKo' : ''}`}
                    title={rowTitle}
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
                        <span
                          className="chPortrait"
                          style={{ borderColor: toLightInk(r.color, '#94a3b8') }}
                        >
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
                            <span
                              className="chName"
                              style={{ color: toLightInk(r.color, '#0f172a') }}
                            >
                              {r.name}
                            </span>
                            {r.skillCds && r.skillCds.length > 0 && (
                              <span className="chSkillRow">
                                {r.skillCds.map((sk) => {
                                  const onCd = sk.unlocked && sk.cdRem > 0.1;
                                  const stateCls = !sk.unlocked
                                    ? 'isLocked'
                                    : onCd
                                    ? 'isCd'
                                    : 'isReady';
                                  const titleText = !sk.unlocked
                                    ? `${sk.name} (ยังไม่ปลดล็อก)`
                                    : onCd
                                    ? `${sk.name}: คูลดาวน์ ${sk.cdRem.toFixed(1)} วิ`
                                    : `${sk.name}: พร้อมใช้`;
                                  return (
                                    <span
                                      key={sk.slot}
                                      className={`chSkPill ${stateCls}${
                                        sk.slot === 'ult' ? ' isUlt' : ''
                                      }`}
                                      title={titleText}
                                    >
                                      {!sk.unlocked
                                        ? '·'
                                        : onCd
                                        ? Math.ceil(sk.cdRem)
                                        : sk.icon}
                                    </span>
                                  );
                                })}
                              </span>
                            )}
                            {(r.hasGuard || r.hasShield || r.hasAtkBuff || r.ultReady) && (
                              <span className="chBuffRow">
                                {r.hasGuard && <span title="กำลังตั้งท่าป้องกัน">🛡️</span>}
                                {r.hasShield && <span title="เกราะกายาทำงาน">💠</span>}
                                {r.hasAtkBuff && <span title="บัฟพลังโจมตีทีม">🔥</span>}
                                {r.ultReady && <span title="ท่าไม้ตายพร้อมใช้">⚡</span>}
                              </span>
                            )}
                            {r.isFollowed && (
                              <span className="chFollowPin" title="กำลังติดตามกล้อง">
                                👁️
                              </span>
                            )}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="chColIsl" title={r.islandTitle}>
                      <span className={`chIslTag${islToneClass}`}>{compactIslText}</span>
                    </td>
                    <td
                      className="chColNum isDmg"
                      title={`${Math.round(r.dmg).toLocaleString('en')}${
                        r.dps > 0 ? ` (${Math.round(r.dps).toLocaleString('en')}/วิ)` : ''
                      }`}
                    >
                      {fmtCombatNum(r.dmg)}
                    </td>
                    <td
                      className="chColNum isTaken"
                      title={Math.round(r.taken).toLocaleString('en')}
                    >
                      {fmtCombatNum(r.taken)}
                    </td>
                    <td
                      className="chColNum isHeal"
                      title={Math.round(r.heal).toLocaleString('en')}
                    >
                      {fmtCombatNum(r.heal)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
});

interface IslandCenterHudProps {
  engine: SkySectEngine | null;
  hud: HudSnapshot;
  onOpenAbyss?: () => void;
}

export const IslandCenterHud = memo(function IslandCenterHud({
  engine,
  hud,
  onOpenAbyss,
}: IslandCenterHudProps) {
  const [towerHudOpen, setTowerHudOpen] = useState(true);
  const [abyssHudOpen, setAbyssHudOpen] = useState(true);

  if (hud.viewIsl === 3 && engine && hud.abyss) {
    const ab = hud.abyss;
    const bossPct = ab.bossAlive
      ? Math.max(0, Math.min(100, (ab.bossHp / Math.max(1, ab.bossMaxHp)) * 100))
      : 0;
    const allSealsReady = !ab.bossAlive && ab.bossCooldownSec <= 0.1 && ab.sealsLit >= ab.sealsTotal;

    return (
      <div
        id="abyssLiveHud"
        className={`pan${!abyssHudOpen ? ' isCollapsed' : ''}`}
        style={{ '--abyss-accent': ab.phaseAccent } as CSSProperties}
      >
        <div className="alhHead">
          <button
            type="button"
            className="alhToggleBtn"
            title={abyssHudOpen ? 'ย่อหน้าต่างเกาะคราส' : 'ขยายหน้าต่างเกาะคราส'}
            onClick={() => setAbyssHudOpen((v) => !v)}
          >
            <span className="alhTitle">
              🌑 เกาะคราส · ชั้น {ab.depth}
            </span>
            <span className="alhChev" aria-hidden="true">
              {abyssHudOpen ? '▾' : '▸'}
            </span>
          </button>
          <button
            type="button"
            className="alhHomeBtn"
            title="กลับมุมมองสำนัก"
            onClick={() => engine.setViewIsland(0)}
          >
            ⛩️ สำนัก
          </button>
        </div>

        {abyssHudOpen && (
          <div className="alhBody">
            <div className="alhMetaRow">
              <div className="alhDepthCtrl">
                <button
                  type="button"
                  className="alhMiniBtn"
                  disabled={ab.depth <= 1}
                  aria-label="ลดชั้น"
                  onClick={() => engine.setAbyssDepth(ab.depth - 1)}
                >
                  ◀
                </button>
                <span className="alhDepthTxt" title={`ปลดล็อกสูงสุดชั้น ${ab.maxDepth}`}>
                  ชั้น {ab.depth}/{ab.maxDepth}
                </span>
                <button
                  type="button"
                  className="alhMiniBtn"
                  disabled={ab.depth >= ab.maxDepth}
                  aria-label="เพิ่มชั้น"
                  onClick={() => engine.setAbyssDepth(ab.depth + 1)}
                >
                  ▶
                </button>
              </div>
              <span className="alhStatPill" title="ผลึกสุริยคราส">
                💎 {ab.shards.toLocaleString('en')}
              </span>
              <span className="alhStatPill" title="จำนวนทีมบนเกาะ">
                ทีม {ab.squadCount}/{ab.squadMax}
              </span>
            </div>

            {ab.bossAlive ? (
              <div className="alhBossCard">
                <div className="alhBossTop">
                  <span className="alhBossName" title={ab.bossName}>
                    <span className="alhBossCrown" aria-hidden="true">👑</span>
                    <span className="alhBossTitle">{ab.bossName}</span>
                    <span className="alhBossLv">Lv.{ab.bossLv}</span>
                  </span>
                  <span className="alhBossMeta">
                    {ab.bossCp > 0 && (
                      <span className="alhBossCp">⚡{fmtCombatNum(ab.bossCp)}</span>
                    )}
                    <span className="alhBossPct">{bossPct.toFixed(bossPct < 10 && bossPct > 0 ? 1 : 0)}%</span>
                  </span>
                </div>
                <div
                  className="hb isAbyssBoss"
                  style={
                    {
                      '--hp-ticks': computeHpTickBg(ab.bossMaxHp, 16),
                    } as CSSProperties
                  }
                >
                  <div className="hf isAbyssBoss" style={{ width: `${bossPct}%` }} />
                  <span className="ht">
                    HP {fmtCombatNum(ab.bossHp)} / {fmtCombatNum(ab.bossMaxHp)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="alhSealRow">
                {ab.bossCooldownSec > 0.1 ? (
                  <span className="alhCdTag">⏳ บอสเกิดใน {Math.ceil(ab.bossCooldownSec)} วิ</span>
                ) : (
                  <>
                    <span className="alhSealPips" title={`เสาผนึก ${ab.sealsLit}/${ab.sealsTotal}`}>
                      <span className="alhSealText">🕯️</span>
                      {ab.obeliskLit.map((lit, idx) => (
                        <span
                          key={idx}
                          className={`alhSealPip${lit ? ' isLit' : ''}`}
                          aria-label={`เสาผนึก ${idx + 1} ${lit ? 'จุดแล้ว' : 'ยังไม่จุด'}`}
                        />
                      ))}
                      <span className="alhSealText">
                        {ab.sealsLit}/{ab.sealsTotal}
                      </span>
                    </span>
                    <button
                      type="button"
                      className={`alhSummonBtn${allSealsReady ? ' isReady' : ''}`}
                      onClick={() => engine.summonAbyssBoss()}
                    >
                      {allSealsReady ? '👑 ปลุกบอส!' : '⚡ ปลุกบอส'}
                    </button>
                  </>
                )}
              </div>
            )}

            <div className="alhActRow">
              <button
                type="button"
                className="alhActBtn isPri"
                title={
                  ab.upgradeableRelics > 0
                    ? `จัดการเกาะคราส (มีรีลิคอัปเกรดได้ ${ab.upgradeableRelics} ชิ้น)`
                    : 'จัดการเกาะคราส'
                }
                onClick={() => onOpenAbyss?.()}
              >
                <span>⚙️ จัดการ</span>
                {ab.upgradeableRelics > 0 && (
                  <span
                    className="alhRelicBadge"
                    aria-label={`รีลิคอัปเกรดได้ ${ab.upgradeableRelics} ชิ้น`}
                  >
                    {ab.upgradeableRelics}
                  </span>
                )}
              </button>
              {ab.squadCount === 0 || !ab.autoPlay ? (
                <button
                  type="button"
                  className="alhActBtn isQuickAuto"
                  title="เปิดออโต้ + ขึ้นชั้น ส่งทีม เก็บหีบ และจุดผนึกให้ทันที"
                  onClick={() => engine.quickStartAbyssAuto()}
                >
                  🤖 ออโต้เต็ม
                </button>
              ) : (
                <button
                  type="button"
                  className="alhActBtn isAutoOn"
                  title="เติมทีม ถอยพักเลือดน้อย เปิดหีบ จุดผนึก และปลุกบอสอัตโนมัติ (แตะเพื่อพัก)"
                  onClick={() => engine.toggleAbyssAutoPlay()}
                >
                  🤖 ออโต้
                </button>
              )}
              <button
                type="button"
                className={`alhActBtn${ab.autoDepth ? ' isAutoOn' : ' isLockOn'}`}
                title={
                  ab.autoDepth
                    ? 'โหมดขึ้นชั้นอัตโนมัติเมื่อชนะบอส (ลดชั้นและล็อคเองถ้าทีมแตก)'
                    : 'ล็อคชั้นปัจจุบัน (ไม่ขึ้นชั้นถัดไปอัตโนมัติ)'
                }
                onClick={() => engine.toggleAbyssAutoDepth()}
              >
                {ab.autoDepth ? '🔁 ขึ้นชั้น' : '🔒 ล็อค'}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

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
              className={`hb${bossEntry.hp > 0 ? ' isMonsterBoss' : ' isRespawn'}`}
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
                  ? `HP ${fmtCombatNum(bossHp)} / ${fmtCombatNum(bossMax)} (${bossPct.toFixed(bossPct < 10 && bossPct > 0 ? 1 : 0)}%)`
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
});
