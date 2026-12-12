import { useEffect, useState, type CSSProperties } from 'react';
import {
  CP,
  DISCIPLE_LINEAGE_SWITCH_COST,
  DISCIPLE_PHYSIQUE_COST,
  DISCIPLE_RANK_COSTS,
  LINEAGE_KITS,
  LN,
  LND,
  NBIC,
  PH,
  PHD,
  PI,
  RH,
  RT,
  TN,
  WORKER_PROF_RANKS,
  WORKER_RANK_TIERS,
  WORKER_SPECIALTIES,
  getLineageSkills,
} from '../game/constants';
import {
  FORGE_ELEMENT_MAP,
  GEAR_RARITY_COLOR,
  GEAR_RARITY_NAME,
  GEAR_SLOTS,
  GEAR_SLOT_ICON,
  GEAR_SLOT_LABEL,
  GEAR_SLOT_SHORT,
  LINEAGE_ARMOR_ELEMENT,
  SEAL_TIER_COLOR,
  SEAL_TIER_LABEL,
  canEquipGear,
  effStats,
  ensureDiscipleGear,
  formatGearStats,
  gearBonus,
  gearSalvageValue,
  gearScore,
  getGearUpgradeCost,
  getWeaponCombatProfile,
} from '../game/gear';
import { computeHpTickBg, type SkySectEngine } from '../game/engine';
import type { GearSlot } from '../types/game';
import { CharacterPortrait, GearArtwork } from './SectArtwork';
import { getWorkerFatigueInfo } from './VillagerModals';
import { WeaponAwakenModal, type AwakenRitualData } from './WeaponAwakenModal';

type RosterSortKey = 'cp' | 'lv' | 'pill' | 'name' | 'id';
type VillagerSortKey = 'id' | 'energy' | 'status' | 'name';

export type RosterCategory = 'all' | 'disciples' | 'villagers';

function fmtCompact(n: number): string {
  const v = Math.round(n);
  if (v >= 100000) return `${Math.round(v / 1000)}k`;
  if (v >= 10000) return `${(v / 1000).toFixed(1)}k`;
  return String(v);
}

interface RosterModalProps {
  engine: SkySectEngine;
  initialCategory?: RosterCategory;
  onSelectDisciple: (vsIdx: number, fromCategory: RosterCategory) => void;
  onSelectVillager: (vsIdx: number, fromCategory: RosterCategory) => void;
  onOpenRecruit: () => void;
  onOpenBuildings: () => void;
  onClose: () => void;
  onRefresh: () => void;
}

const DISCIPLE_TABLE_COLS = [
  { key: 'id', label: '#', width: 44, align: 'center' },
  { key: 'name', label: 'ศิษย์เอก', width: 176, align: 'left' },
  { key: 'rar', label: 'พรสวรรค์', width: 78, align: 'center' },
  { key: 'lv', label: 'เลเวล', width: 58, align: 'center' },
  { key: 'tier', label: 'ขั้น', width: 88, align: 'center' },
  { key: 'ln', label: 'สายพลัง', width: 96, align: 'left' },
  { key: 'phys', label: 'กายา', width: 112, align: 'left' },
  { key: 'cp', label: 'พลังรบ (CP)', width: 98, align: 'right' },
  { key: 'hp', label: 'HP', width: 116, align: 'right' },
  { key: 'atk', label: 'ATK', width: 72, align: 'right' },
  { key: 'def', label: 'DEF', width: 72, align: 'right' },
  { key: 'spd', label: 'SPD', width: 68, align: 'right' },
  { key: 'qi', label: 'ปราณ', width: 72, align: 'right' },
  { key: 'arr', label: 'ค่ายกล', width: 72, align: 'right' },
  { key: 'gear', label: 'ชุด & อาวุธ', width: 144, align: 'center' },
  { key: 'xp', label: 'EXP', width: 94, align: 'center' },
  { key: 'status', label: 'สถานะ', width: 96, align: 'center' },
  { key: 'pill', label: 'ทะลวงขั้น', width: 104, align: 'center' },
] as const;

const DISCIPLE_TABLE_WIDTH = DISCIPLE_TABLE_COLS.reduce((sum, c) => sum + c.width, 0);

const VILLAGER_TABLE_COLS = [
  { key: 'id', label: '#', width: 44, align: 'center' },
  { key: 'name', label: 'ชาวบ้าน', width: 168, align: 'left' },
  { key: 'rank', label: 'ระดับ', width: 92, align: 'left' },
  { key: 'spec', label: 'ความถนัด', width: 128, align: 'left' },
  { key: 'trait', label: 'อุปนิสัย', width: 136, align: 'left' },
  { key: 'stam', label: 'กำลังกาย', width: 174, align: 'left' },
  { key: 'act', label: 'งานที่กำลังทำ', width: 210, align: 'left' },
  { key: 'status', label: 'สถานะ', width: 96, align: 'center' },
  { key: 'cmd', label: 'คำสั่ง', width: 98, align: 'center' },
] as const;

const VILLAGER_TABLE_WIDTH = VILLAGER_TABLE_COLS.reduce((sum, c) => sum + c.width, 0);

export function RosterModal({
  engine,
  onSelectDisciple,
  onSelectVillager,
  onOpenRecruit,
  onOpenBuildings,
  onClose,
  onRefresh,
}: RosterModalProps) {
  const [sortKey, setSortKey] = useState<RosterSortKey>('cp');
  const [vSortKey, setVSortKey] = useState<VillagerSortKey>('id');
  const [, setTick] = useState(0);

  // Keep villager stamina & activity live while Roster is open
  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 450);
    return () => window.clearInterval(id);
  }, []);

  const el = engine.sect.el_();

  const rows = el.map((v) => {
    const vsIdx = engine.world.vs.indexOf(v);
    const id = engine.sect.eid(v);
    const d = v.sx!;
    const stats = effStats(d);
    const maxHp = Math.max(1, Math.round(stats[0]));
    const curHp = Math.max(0, Math.ceil(d.hp));
    const cost = engine.sect.pc(d);
    const cp = engine.sect.cp(d);
    const eqCnt = GEAR_SLOTS.filter((sl) => !!d.eq?.[sl]).length;
    const needLv = CP[d.t] ?? 1e9;
    const isMaxTier = d.t >= 4;
    const lvReady = !isMaxTier && d.lv >= needLv;
    const canPill = lvReady && engine.gems >= cost;
    const xpMax = Math.max(1, d.lv * 14);
    const xpPct = d.lv >= needLv ? 100 : Math.min(100, (d.ex / xpMax) * 100);
    const stLabel = d.ko
      ? '🤕คลาน'
      : d.st === 'raid'
      ? `⚔️ก${d.isl + 1}`
      : d.st === 'heal'
      ? '💚พัก'
      : '🏠ฝึก';
    const hasBuff = !!(d.dao || d.bf || (d.jb && d.jb > 0));
    const pillScore = isMaxTier ? -2 : canPill ? 2e9 - cost : lvReady ? 1e9 - cost : d.lv / Math.max(1, needLv);

    return {
      vsIdx,
      id,
      d,
      stats,
      maxHp,
      curHp,
      cost,
      cp,
      eqCnt,
      xpPct,
      needLv,
      isMaxTier,
      lvReady,
      canPill,
      stLabel,
      hasBuff,
      pillScore,
    };
  });

  const sortedRows = rows.slice().sort((a, b) => {
    let cmp = 0;
    switch (sortKey) {
      case 'id':
        cmp = a.id - b.id;
        break;
      case 'name':
        cmp = (a.d.name || `#${a.id}`).localeCompare(b.d.name || `#${b.id}`, 'th');
        break;
      case 'lv':
        cmp = b.d.lv - a.d.lv || b.d.t - a.d.t || b.d.ex - a.d.ex;
        break;
      case 'pill':
        cmp = b.pillScore - a.pillScore || b.cp - a.cp;
        break;
      case 'cp':
      default:
        cmp = b.cp - a.cp;
        break;
    }
    return cmp !== 0 ? cmp : a.id - b.id;
  });

  const allWorkersRaw = engine.world.vs
    .map((v, vsIdx) => ({ v, vsIdx }))
    .filter(({ v }) => Boolean(v.wk));

  const workerRows = allWorkersRaw.map(({ v, vsIdx }, idx) => {
    const ws = engine.world.ensureWorkerStats(v);
    const specId = ws.specialty || 'novice';
    const specInfo = WORKER_SPECIALTIES[specId];
    const specLv = ws.specialtyLv || 0;
    const specRank = WORKER_PROF_RANKS[specLv] || WORKER_PROF_RANKS[0];
    const wRank = (ws.rank ?? 0) as 0 | 1 | 2 | 3;
    const wRankInfo = WORKER_RANK_TIERS[wRank];
    const meta = engine.sect.getActorMeta(v);
    const fat = getWorkerFatigueInfo(v);
    const statusRank = fat.isManualRest ? 3 : fat.isResting ? 2 : fat.isLowStamSlow ? 1 : 0;

    return {
      id: idx + 1,
      v,
      vsIdx,
      ws,
      specId,
      specInfo,
      specLv,
      specRank,
      wRank,
      wRankInfo,
      meta,
      fat,
      statusRank,
    };
  });

  const pillAffordableCount = rows.filter((r) => r.canPill).length;
  const pillLvReadyCount = rows.filter((r) => r.lvReady).length;
  const restingWorkers = workerRows.filter((w) => w.fat.isTired || w.fat.isResting).length;
  const workingWorkers = Math.max(0, workerRows.length - restingWorkers);

  const sortedWorkers = workerRows.slice().sort((a, b) => {
    let cmp = 0;
    switch (vSortKey) {
      case 'name':
        cmp = a.meta.name.localeCompare(b.meta.name, 'th');
        break;
      case 'energy':
        cmp = b.fat.energyPct - a.fat.energyPct;
        break;
      case 'status':
        cmp = a.statusRank - b.statusRank;
        break;
      case 'id':
      default:
        cmp = a.id - b.id;
        break;
    }
    return cmp !== 0 ? cmp : a.id - b.id;
  });

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady cardRoster" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead">
          <div className="detailHeadTop">
            <h2 style={{ margin: 0 }}>👥 ทำเนียบศิษย์ &amp; ชาวบ้าน</h2>
            <span className="detailCpPill">⚔️ {engine.sect.sectCP().toLocaleString('en')}</span>
          </div>
          <div className="cardSubMeta">
            🌟 ศิษย์ <b>{el.length}/{engine.world.eliteCap}</b> · 👷 ชาวบ้าน{' '}
            <b>{workerRows.length}/{engine.world.workCap}</b> (ทำงาน {workingWorkers}
            {restingWorkers > 0 ? ` · พัก ${restingWorkers}` : ''}) · 🔮{' '}
            <b>{Math.floor(engine.sect.st.es)}</b>
          </div>
        </div>

        <div className="cardBody rosterCardBody">
          <div className="rosterFeed">
            <div className="rosterGroupBar">
              <div className="rosterGroupTitle">
                <span>🌟 ศิษย์เอก</span>
                <small>
                  {el.length}/{engine.world.eliteCap} คน · ขั้น {engine.sect.tn} · เลื่อนซ้าย-ขวาเพื่อดูทุกค่าพลัง
                </small>
              </div>
              <select
                className="rosterSortSelect"
                aria-label="เรียงลำดับศิษย์เอก"
                value={sortKey}
                onChange={(e) => setSortKey(e.target.value as RosterSortKey)}
              >
                <option value="cp">เรียง: พลังรบ (CP)</option>
                <option value="lv">เรียง: เลเวลสูงสุด</option>
                <option value="pill">เรียง: พร้อมทะลวงขั้น</option>
                <option value="name">เรียง: ชื่อ (ก-ฮ)</option>
                <option value="id">เรียง: ลำดับ (#)</option>
              </select>
            </div>

            {sortedRows.length === 0 ? (
              <div className="rosterEmpty">
                ยังไม่มีศิษย์เอกในสำนัก — กดปุ่มรับศิษย์ด้านล่างได้เลย
              </div>
            ) : (
              <div className="rosterTableScroll">
                <table
                  className="rosterTable"
                  style={{ width: `${DISCIPLE_TABLE_WIDTH}px` }}
                >
                  <colgroup>
                    {DISCIPLE_TABLE_COLS.map((col) => (
                      <col key={col.key} style={{ width: `${col.width}px` }} />
                    ))}
                  </colgroup>
                  <thead>
                    <tr>
                      {DISCIPLE_TABLE_COLS.map((col) => (
                        <th key={col.key} className={`is-${col.align}`}>
                          {col.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sortedRows.map((row) => {
                      const {
                        vsIdx,
                        id,
                        d,
                        stats,
                        maxHp,
                        curHp,
                        cost,
                        cp,
                        eqCnt,
                        xpPct,
                        needLv,
                        isMaxTier,
                        lvReady,
                        canPill,
                        stLabel,
                        hasBuff,
                      } = row;
                      const rar = RT[d.r || 0];
                      const rc = RH[d.r || 0];
                      const lnText =
                        d.ln < 0
                          ? d.lv >= 10
                            ? '⚡ เลือกสาย!'
                            : '👤 รอ Lv.10'
                          : `${LN[d.ln].i} ${LN[d.ln].n.replace('สาย', '')}`;
                      const physText = d.p != null ? `${PI[d.p]} ${PH[d.p]}` : '— ปกติ';

                      return (
                        <tr
                          key={`d-${vsIdx}`}
                          className="rosterTr isDisciple"
                          role="button"
                          tabIndex={0}
                          onClick={() => onSelectDisciple(vsIdx, 'all')}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onSelectDisciple(vsIdx, 'all');
                            }
                          }}
                        >
                          <td className="is-center">
                            <span className="rrIdx">#{id}</span>
                          </td>
                          <td className="is-left" title={`${rar.n} · ${d.name || `#${id}`}`}>
                            <div className="rtPersonCell">
                              <span className="rrPortrait" style={{ borderColor: rc }}>
                                <CharacterPortrait
                                  kind="disciple"
                                  disciple={d}
                                  vsIdx={vsIdx}
                                  ln={d.ln}
                                  accentColor={rc}
                                  alt={d.name || `#${id}`}
                                />
                              </span>
                              <span className="rrName" style={{ color: rc }}>
                                {d.name || `#${id}`}
                              </span>
                            </div>
                          </td>
                          <td className="is-center">
                            <span className="rtRarText" style={{ color: rc }}>
                              {rar.i} {rar.n}
                            </span>
                          </td>
                          <td className="is-center">
                            <span className="rrTag">Lv.{d.lv}</span>
                          </td>
                          <td className="is-center">
                            <span className="rrTier">{TN[d.t]}</span>
                          </td>
                          <td className="is-left" title={d.ln < 0 ? 'ยังไม่ตื่นสาย' : LN[d.ln].n}>
                            <span className="rrCellText">{lnText}</span>
                          </td>
                          <td className="is-left" title={d.p != null ? `กายา${PH[d.p]}` : 'กายาปกติ'}>
                            <span className="rrCellText">{physText}</span>
                          </td>
                          <td className="is-right" title={`พลังรบ ${cp.toLocaleString('en')}`}>
                            <span className="rrCp">⚔️ {cp.toLocaleString('en')}</span>
                          </td>
                          <td className="is-right" title={`พลังชีวิต ${curHp}/${maxHp}`}>
                            <span className="rrStat">
                              ❤️ {fmtCompact(curHp)}/{fmtCompact(maxHp)}
                            </span>
                          </td>
                          <td className="is-right" title={`โจมตี ${Math.round(stats[1])}`}>
                            <span className="rrStat">{fmtCompact(stats[1])}</span>
                          </td>
                          <td className="is-right" title={`ป้องกัน ${Math.round(stats[2])}`}>
                            <span className="rrStat">{fmtCompact(stats[2])}</span>
                          </td>
                          <td className="is-right" title={`ความเร็ว ${Math.round(stats[3])}`}>
                            <span className="rrStat">{fmtCompact(stats[3])}</span>
                          </td>
                          <td className="is-right" title={`พลังปราณ ${Math.round(stats[4])}`}>
                            <span className="rrStat">{fmtCompact(stats[4])}</span>
                          </td>
                          <td className="is-right" title={`ค่ายกล ${Math.round(stats[5])}`}>
                            <span className="rrStat">{fmtCompact(stats[5])}</span>
                          </td>
                          <td className="is-center">
                            <span className="rrGearStrip" title={`อุปกรณ์ ${eqCnt}/5 ชิ้น`}>
                              {GEAR_SLOTS.map((sl) => {
                                const it = d.eq?.[sl];
                                return (
                                  <span
                                    key={sl}
                                    className={`rrEqSlot${it ? ' on' : ''}`}
                                    style={it ? { borderColor: GEAR_RARITY_COLOR[it.rarity] } : undefined}
                                    title={
                                      it
                                        ? `${GEAR_SLOT_LABEL[sl]}: ${it.name} Lv.${it.lv || 1}`
                                        : `${GEAR_SLOT_LABEL[sl]}: ว่าง`
                                    }
                                  >
                                    {GEAR_SLOT_ICON[sl]}
                                  </span>
                                );
                              })}
                              <span className="rrEqCnt">{eqCnt}/5</span>
                            </span>
                          </td>
                          <td className="is-center" title={`EXP ${Math.round(xpPct)}%`}>
                            <div className="rtXpCell">
                              <span className="rrXpBar">
                                <i style={{ width: `${xpPct}%` }} />
                              </span>
                              <span className="rtXpPct">{Math.round(xpPct)}%</span>
                            </div>
                          </td>
                          <td className="is-center">
                            <span
                              className={`rtStBadge rrStatus${
                                d.ko ? ' isKo' : d.st === 'raid' ? ' isRaid' : d.st === 'heal' ? ' isHeal' : ''
                              }`}
                            >
                              {stLabel}
                              {hasBuff ? '✨' : ''}
                            </span>
                          </td>
                          <td className="is-center" onClick={(e) => e.stopPropagation()}>
                            {isMaxTier ? (
                              <span className="rrMaxTier">✨ ขั้นสูงสุด</span>
                            ) : (
                              <button
                                type="button"
                                className={`pillBtn rtPillBtn rrActBtn${!canPill ? ' off' : ''}`}
                                disabled={!lvReady}
                                title={
                                  !lvReady
                                    ? `ต้องถึง Lv.${needLv} ก่อนจึงจะทะลวงขั้นได้`
                                    : canPill
                                    ? `ทะลวงขั้น (${cost}🪙)`
                                    : `ต้องใช้ ${cost}🪙 (เหรียญไม่พอ)`
                                }
                                onClick={() => {
                                  engine.pillDisciple(vsIdx);
                                  onRefresh();
                                }}
                              >
                                {lvReady ? `💊 ${cost}🪙` : `Lv.${needLv}`}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <div className="rosterGroupBar isVillager">
              <div className="rosterGroupTitle">
                <span>👷 ชาวบ้านสำนัก</span>
                <small>
                  {workerRows.length}/{engine.world.workCap} คน · ⚡ {workingWorkers}
                  {restingWorkers > 0 ? ` · 💤 ${restingWorkers}` : ''}
                </small>
              </div>
              <select
                className="rosterSortSelect"
                aria-label="เรียงลำดับชาวบ้าน"
                value={vSortKey}
                onChange={(e) => setVSortKey(e.target.value as VillagerSortKey)}
              >
                <option value="id">เรียง: ลำดับ (#)</option>
                <option value="energy">เรียง: กำลังกาย</option>
                <option value="status">เรียง: สถานะงาน</option>
                <option value="name">เรียง: ชื่อ (ก-ฮ)</option>
              </select>
            </div>

            {sortedWorkers.length === 0 ? (
              <div className="rosterEmpty">
                ยังไม่มีชาวบ้านในสำนัก — ก่อสร้างเรือนพักเพิ่มเพื่อรับชาวบ้าน
              </div>
            ) : (
              <div className="rosterTableScroll">
                <table
                  className="rosterTable"
                  style={{ width: `${VILLAGER_TABLE_WIDTH}px` }}
                >
                  <colgroup>
                    {VILLAGER_TABLE_COLS.map((col) => (
                      <col key={col.key} style={{ width: `${col.width}px` }} />
                    ))}
                  </colgroup>
                  <thead>
                    <tr>
                      {VILLAGER_TABLE_COLS.map((col) => (
                        <th key={col.key} className={`is-${col.align}`}>
                          {col.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sortedWorkers.map((w) => {
                      const energyColor =
                        w.fat.energyPct <= 25
                          ? '#ff7a68'
                          : w.fat.energyPct <= 55
                          ? '#ffd068'
                          : '#55d86a';

                      return (
                        <tr
                          key={`w-${w.vsIdx}`}
                          className="rosterTr isVillager"
                          role="button"
                          tabIndex={0}
                          onClick={() => onSelectVillager(w.vsIdx, 'all')}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onSelectVillager(w.vsIdx, 'all');
                            }
                          }}
                        >
                          <td className="is-center">
                            <span className="rrIdx">#{w.id}</span>
                          </td>
                          <td className="is-left" title={`${w.meta.name} · ${w.ws.traitIcon} ${w.ws.trait}`}>
                            <div className="rtPersonCell">
                              <span className="rrPortrait" style={{ borderColor: w.specInfo.color }}>
                                <CharacterPortrait
                                  kind="villager"
                                  villager={w.v}
                                  villagerIdx={w.vsIdx}
                                  accentColor={w.specInfo.color}
                                  alt={w.meta.name}
                                />
                              </span>
                              <span className="rrName" style={{ color: w.specInfo.color }}>
                                {w.meta.name}
                              </span>
                            </div>
                          </td>
                          <td className="is-left">
                            <span className="rrRarText" style={{ color: w.wRankInfo.c }}>
                              {w.wRankInfo.i} {w.wRankInfo.n.replace('ชาวบ้าน', '')}
                            </span>
                          </td>
                          <td className="is-left" title={w.specInfo.fullName}>
                            <span className="rrCellText">
                              {w.specInfo.icon} {w.specId === 'novice' ? 'ทุกงาน' : w.specInfo.name} · Lv.
                              {w.specLv + 1}
                            </span>
                          </td>
                          <td className="is-left" title={`${w.ws.traitIcon} ${w.ws.trait}`}>
                            <span className="rrCellText">
                              {w.ws.traitIcon} {w.ws.trait}
                            </span>
                          </td>
                          <td
                            className="is-left"
                            title={`กำลังกาย ${Math.round(w.fat.stam)}/${Math.round(w.fat.maxSt)}`}
                          >
                            <div className="rtStamCell">
                              <span className="rrStamBar">
                                <i style={{ width: `${w.fat.energyPct}%`, background: energyColor }} />
                              </span>
                              <b className="rrStamPct" style={{ color: energyColor }}>
                                {w.fat.energyPct}%
                              </b>
                              <span className="rrStamNum">
                                {Math.round(w.fat.stam)}/{Math.round(w.fat.maxSt)}
                              </span>
                            </div>
                          </td>
                          <td className="is-left" title={w.meta.activity}>
                            <span className="rrActivity">🔨 {w.meta.activity}</span>
                          </td>
                          <td className="is-center">
                            <span
                              className={`rtStBadge rrStatus${
                                w.fat.isManualRest || w.fat.isResting
                                  ? ' isHeal'
                                  : w.fat.isLowStamSlow || w.fat.isTired
                                  ? ' isKo'
                                  : ''
                              }`}
                            >
                              {w.fat.stateLabel}
                            </span>
                          </td>
                          <td className="is-center" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              className={`btn sm rtActBtn rrActBtn${w.fat.isManualRest ? '' : ' sec'}`}
                              title={w.fat.isManualRest ? 'สั่งกลับไปทำงาน' : 'สั่งพักผ่อน'}
                              onClick={() => {
                                engine.toggleVillagerRest(w.vsIdx);
                                onRefresh();
                              }}
                            >
                              {w.fat.isManualRest ? '▶️ กลับลุย' : '💤 สั่งพัก'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="cardFoot">
          {pillLvReadyCount > 0 && (
            <button
              type="button"
              className={`btn sm${pillAffordableCount === 0 ? ' sec' : ''}`}
              disabled={pillAffordableCount === 0}
              title={
                pillAffordableCount > 0
                  ? `ทะลวงขั้นศิษย์ที่พร้อมทันที ${pillAffordableCount} คน`
                  : 'มีศิษย์ถึงเลเวลแล้ว แต่เหรียญยังไม่พอ'
              }
              onClick={() => {
                engine.pillAllDisciples();
                onRefresh();
              }}
            >
              💊 ทะลวงทั้งหมด ({pillAffordableCount})
            </button>
          )}
          <button
            type="button"
            className="btn sec sm"
            disabled={el.length === 0}
            title="สวมใส่อุปกรณ์และชุดที่ดีที่สุดจากคลังให้ศิษย์ทุกคนทันที"
            onClick={() => {
              engine.autoEquipAll();
              onRefresh();
            }}
          >
            ⚡ จัดชุดทั้งสำนัก
          </button>
          <button type="button" className="btn sm" onClick={onOpenRecruit}>
            📜 รับศิษย์ &amp; ชาวบ้าน ({el.length}/{engine.world.eliteCap})
          </button>
          <button type="button" className="btn sec sm" onClick={onOpenBuildings}>
            🏗️ ตึกสำนัก
          </button>
          <button type="button" className="btn sec sm" onClick={onClose}>
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
}

interface RecruitModalProps {
  engine: SkySectEngine;
  onSelectDisciple: (vsIdx: number) => void;
  onSelectVillager?: (vsIdx: number) => void;
  onOpenRoster: () => void;
  onClose: () => void;
  onRefresh: () => void;
}

export function RecruitModal({
  engine,
  onSelectDisciple,
  onSelectVillager,
  onOpenRoster,
  onClose,
  onRefresh,
}: RecruitModalProps) {
  const [recentDiscipleIdx, setRecentDiscipleIdx] = useState<number | null>(null);
  const [recentVillagerIdx, setRecentVillagerIdx] = useState<number | null>(null);

  const elCount = engine.sect.el_().length;
  const elCap = engine.world.eliteCap;
  const isElFull = elCount >= elCap;

  const wkCount = engine.world.vs.filter((q) => q.wk).length;
  const wkCap = engine.world.workCap;
  const isWkFull = wkCount >= wkCap;

  const qCount = engine.sect.q;
  const discipleCost = qCount > 0 ? 0 : 30;
  const villagerCost = wkCount < 2 ? 0 : 20;
  const canAffordDisciple = engine.gems >= discipleCost;
  const canAffordVillager = engine.gems >= villagerCost;

  const handleHireDisciple = () => {
    const res = engine.recruitDirectDisciple();
    if (res) {
      setRecentDiscipleIdx(res.vsIdx);
      onRefresh();
    }
  };

  const handleHireVillager = () => {
    const res = engine.recruitDirectVillager();
    if (res) {
      setRecentVillagerIdx(res.vsIdx);
      onRefresh();
    }
  };

  const recentDisciple = recentDiscipleIdx != null ? engine.world.vs[recentDiscipleIdx] : null;
  const recentVillager = recentVillagerIdx != null ? engine.world.vs[recentVillagerIdx] : null;

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardCompact cardRecruit" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead">
          <h2>📜 ศาลาต้อนรับศิษย์ &amp; ชาวบ้าน</h2>
          <div className="cardSubMeta">
            🌟 ศิษย์เอก <b>{elCount}/{elCap}</b> · 👷 ชาวบ้าน <b>{wkCount}/{wkCap}</b> · 🪙{' '}
            <b>{Math.floor(engine.gems).toLocaleString('en')}</b>
            {qCount > 0 && <span className="recruitFreeTag"> · 🎁 คิวศิษย์ฟรี {qCount} คน</span>}
          </div>
        </div>

        <div className="cardBody">
          <div className="recruitDirectBanner">
            ✨ <b>ระบบปั้นคน 100% (ไม่สุ่มกาชา!)</b> — ทุกคนเริ่มต้นจากระดับ ⚪ ชาวบ้านธรรมดาเท่าเทียมกัน
            และสามารถเลือกอัปเกรดระดับ ⚪→🟡, กายา/นิสัย, และสายพลังได้เองทั้งหมดในหน้าโปรไฟล์
          </div>

          <div className="recruitDirectGrid">
            {/* Disciple Direct Recruitment */}
            <div className="recruitDirectCard isDisciple">
              <div className="recruitDirectHead">
                <span className="recruitDirectIcon">🌟</span>
                <div>
                  <h3>รับศิษย์เอกเข้าสำนัก</h3>
                  <small>
                    ความจุเรือนพักศิษย์: <b>{elCount}/{elCap}</b> คน
                  </small>
                </div>
              </div>

              <div className="recruitDirectList">
                <div>• เริ่มต้น: ⚪ ชาวบ้านธรรมดา (HP 40 · ATK 4 · DEF 2)</div>
                <div>• ปั้นต่อได้เอง: เลื่อนขั้น ⚪→🟢→🔵→🟡 ในหน้าศิษย์</div>
                <div>• เลือกได้เอง: ปลุก 1 ใน 4 กายา &amp; 1 ใน 5 สายพลัง (Lv.10+)</div>
                <div>• อัตโนมัติ: เข้าสำนักเองตามเวลาเมื่อเปิดระบบอัตโนมัติ</div>
              </div>

              {recentDisciple?.sx && recentDiscipleIdx != null && (
                <div className="recruitRecentBox">
                  <span>
                    ✅ รับ <b>{recentDisciple.sx.name}</b> เข้าสำนักแล้ว
                  </span>
                  <button
                    type="button"
                    className="btn sm"
                    style={{ margin: 0, padding: '2px 8px' }}
                    onClick={() => onSelectDisciple(recentDiscipleIdx)}
                  >
                    🪪 เปิดโปรไฟล์
                  </button>
                </div>
              )}

              <button
                type="button"
                className={`recruitHireBtn${qCount > 0 ? ' isFree' : ''}`}
                disabled={isElFull || !canAffordDisciple}
                onClick={handleHireDisciple}
              >
                {isElFull
                  ? `🏠 ศิษย์เต็มความจุ (${elCount}/${elCap})`
                  : qCount > 0
                  ? `🎁 รับศิษย์เอกทันที (ใช้คิวฟรี · เหลือ ${qCount})`
                  : `🌟 รับศิษย์เอกเข้าสำนัก (${discipleCost} 🪙)`}
              </button>
            </div>

            {/* Villager Direct Recruitment */}
            <div className="recruitDirectCard isVillager">
              <div className="recruitDirectHead">
                <span className="recruitDirectIcon">👷</span>
                <div>
                  <h3>รับชาวบ้านเข้าสำนัก</h3>
                  <small>
                    ความจุเรือนพำนัก: <b>{wkCount}/{wkCap}</b> คน
                  </small>
                </div>
              </div>

              <div className="recruitDirectList">
                <div>• เริ่มต้น: ⚪ ชาวบ้านธรรมดา (สมดุลรอบด้าน 100% เท่ากัน)</div>
                <div>• ปั้นต่อได้เอง: เลื่อนขั้น ⚪→🟢→🔵→🟡 เพิ่มความเร็ว &amp; แบกเพิ่ม</div>
                <div>• เลือกได้เอง: ปรับนิสัย 6 แบบ &amp; ฝึกทักษะงานทั้ง 4 สาย</div>
                <div>• อัตโนมัติ: เดินทางเข้าสำนักเองเมื่อมีที่พักว่าง</div>
              </div>

              {recentVillager && recentVillagerIdx != null && (
                <div className="recruitRecentBox">
                  <span>
                    ✅ รับ <b>{recentVillager.name || 'ชาวบ้านใหม่'}</b> เข้าสำนักแล้ว
                  </span>
                  {onSelectVillager && (
                    <button
                      type="button"
                      className="btn sm"
                      style={{ margin: 0, padding: '2px 8px' }}
                      onClick={() => onSelectVillager(recentVillagerIdx)}
                    >
                      🪪 เปิดข้อมูล
                    </button>
                  )}
                </div>
              )}

              <button
                type="button"
                className={`recruitHireBtn${wkCount < 2 ? ' isFree' : ''}`}
                disabled={isWkFull || !canAffordVillager}
                onClick={handleHireVillager}
              >
                {isWkFull
                  ? `🏠 ชาวบ้านเต็มความจุ (${wkCount}/${wkCap})`
                  : wkCount < 2
                  ? '🎁 รับชาวบ้านทันที (ฟรี! กำลังหลักตั้งต้น)'
                  : `👷 รับชาวบ้านเข้าสำนัก (${villagerCost} 🪙)`}
              </button>
            </div>
          </div>
        </div>

        <div className="cardFoot">
          <button type="button" className="btn sm" onClick={onOpenRoster}>
            👥 ทำเนียบศิษย์ &amp; ชาวบ้าน
          </button>
          <button type="button" className="btn sec sm" onClick={onClose}>
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
}

interface DiscipleDetailModalProps {
  engine: SkySectEngine;
  vsIdx: number;
  onBackToRoster: () => void;
  onOpenGearPicker: (slot: GearSlot) => void;
  onClose: () => void;
  onRefresh: () => void;
}

const BAG_PAGE_SIZE = 5;

export function DiscipleDetailModal({
  engine,
  vsIdx,
  onBackToRoster,
  onOpenGearPicker,
  onClose,
  onRefresh,
}: DiscipleDetailModalProps) {
  const [weaponPickerOpen, setWeaponPickerOpen] = useState(false);
  const [bagPage, setBagPage] = useState<number>(0);
  const [selectedBagId, setSelectedBagId] = useState<string | null>(null);
  const [awakenData, setAwakenData] = useState<AwakenRitualData | null>(null);

  const v = engine.world.vs[vsIdx];
  if (v && !v.wk && !v.sx) {
    engine.sect.ensureDiscipleInitialized(v, vsIdx);
  }
  const d = v?.sx;
  if (!v || !d) return null;

  ensureDiscipleGear(d);

  const r = RT[d.r || 0];
  const rc = RH[d.r || 0];
  const stats = effStats(d);
  const bonus = gearBonus(d);
  const lnInfo = d.ln < 0 ? '👤 รอปลุก Lv.10' : `${LN[d.ln].i} ${LN[d.ln].n}`;
  const cost = engine.sect.pc(d);
  const needLv = CP[d.t] ?? 1e9;
  const isMaxTier = d.t >= 4;
  const lvReady = !isMaxTier && d.lv >= needLv;
  const canAsc = engine.sect.st.es >= 10 && d.t >= 2;
  const fullStatLabels = ['❤️ พลังชีวิต', '⚔️ โจมตี', '🛡️ ป้องกัน', '⚡ ความเร็ว', '🔮 ปราณ', '🏹 ค่ายกล'];

  const st = engine.sect.st;
  const gems = Math.floor(engine.gems);
  const matB = Math.floor(st.mat.b);
  const matH = Math.floor(st.mat.h);
  const matD = Math.floor(st.mat.d);
  const matEs = Math.floor(st.es);

  const inspectedWeapon = d.eq?.weapon ?? null;
  const weaponProfile = getWeaponCombatProfile(d);
  const totalGearScore = GEAR_SLOTS.reduce((sum, sl) => {
    const it = d.eq?.[sl];
    return sum + (it ? gearScore(it) : 0);
  }, 0);
  const invAll = st.eqInv || [];

  const bagWeapons = invAll
    .filter((it) => it.slot === 'weapon')
    .slice()
    .sort((a, b) => {
      const aOk = canEquipGear(d, a).ok ? 1 : 0;
      const bOk = canEquipGear(d, b).ok ? 1 : 0;
      if (aOk !== bOk) return bOk - aOk;
      return gearScore(b) - gearScore(a);
    });
  const bagTotalPages = Math.max(1, Math.ceil(bagWeapons.length / BAG_PAGE_SIZE));
  const safeBagPage = Math.min(bagPage, bagTotalPages - 1);
  const pagedBag = bagWeapons.slice(safeBagPage * BAG_PAGE_SIZE, (safeBagPage + 1) * BAG_PAGE_SIZE);
  const selectedBagItem = pagedBag.find((it) => it.id === selectedBagId) ?? pagedBag[0] ?? null;

  const canAffordUpgrade = (up: ReturnType<typeof getGearUpgradeCost>) =>
    gems >= up.gems && matB >= up.b && matH >= up.h && matD >= up.d && matEs >= up.es;
  const hasAnyUpgradableSlot = GEAR_SLOTS.some((sl) => {
    const it = d.eq?.[sl];
    return !!it && canAffordUpgrade(getGearUpgradeCost(it, sl));
  });
  const hasBetterWeaponInBag =
    !!inspectedWeapon &&
    bagWeapons.some(
      (w) => canEquipGear(d, w).ok && (w.sealed || gearScore(w) > gearScore(inspectedWeapon))
    );
  const canUnequipCurWeapon =
    !!inspectedWeapon &&
    (!inspectedWeapon.personal || (inspectedWeapon.lv || 1) > 1 || inspectedWeapon.rarity > 0);

  const actorMeta = engine.sect.getActorMeta(v);
  const hpCur = Math.max(0, Math.ceil(d.hp));
  const hpMax = Math.max(1, Math.round(stats[0]));
  const hpPct = Math.min(100, (d.hp / hpMax) * 100);
  const xpMax = Math.max(1, d.lv * 14);
  const xpPct = isMaxTier ? 100 : lvReady ? 100 : Math.min(100, (d.ex / xpMax) * 100);

  const skills = getLineageSkills(d.ln);
  const isSkillUnlocked = (idx: number) =>
    idx === 0 ? d.ln >= 0 : d.ln >= 0 && d.lv >= skills[idx].unlockLv;
  const unlockedSkillCount = skills.filter((_, idx) => isSkillUnlocked(idx)).length;

  const stStatusLabel = d.ko
    ? '🤕 บาดเจ็บหนัก'
    : d.st === 'raid'
    ? `⚔️ ออกรบเกาะ ${d.isl + 1}`
    : d.st === 'heal'
    ? '💚 พักฟื้นเรือนหมอ'
    : '🏠 ฝึกในสำนัก';
  const stStatusClass = d.ko ? 'isKo' : d.st === 'raid' ? 'isRaid' : d.st === 'heal' ? 'isHeal' : '';
  const totalBonusSum = bonus.reduce((s, x) => s + (x || 0), 0);

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardCompact cardDetail isProfile" onClick={(e) => e.stopPropagation()}>
        {/* Profile Header Banner */}
        <div className="cardHead profileHead">
          <div className="profileTopRow">
            <div className="profileIdentLeft">
              <div className="profileAvatar" style={{ '--rc': rc } as CSSProperties}>
                <CharacterPortrait
                  kind="disciple"
                  disciple={d}
                  vsIdx={vsIdx}
                  ln={d.ln}
                  accentColor={rc}
                  alt={d.name || `ศิษย์ #${engine.sect.eid(v)}`}
                />
                <span className="profileAvatarLv">Lv.{d.lv}</span>
              </div>
              <div className="profileIdentMeta">
                <div className="profileNameRow">
                  <h2 style={{ margin: 0 }}>
                    {d.name || `ศิษย์ #${engine.sect.eid(v)}`}{' '}
                    <span className="profileIdNum">#{engine.sect.eid(v)}</span>
                  </h2>
                  <span className="detailRoleBadge isDisciple">🌟 ศิษย์เอก</span>
                  <span className={`rtStBadge profileStBadge ${stStatusClass}`}>{stStatusLabel}</span>
                  {d.dao && <span className="profileBuffTag">🧘 เข้าฌาน</span>}
                  {d.bf && <span className="profileBuffTag">✨ บัฟสำนัก</span>}
                </div>
                <div className="profileSubBadges">
                  <span className="drb" style={{ color: rc }}>
                    {r.i} {r.n}
                  </span>
                  <span className="drb" style={{ color: '#ffe8a3' }}>
                    ขั้น {TN[d.t]}
                  </span>
                  <span className="drb" style={{ color: d.ln < 0 ? '#d8c9a8' : '#9be8ff' }}>
                    {lnInfo}
                  </span>
                  <span className="drb" style={{ color: d.p != null ? '#ffd26a' : '#bba782' }}>
                    {d.p != null ? `${PI[d.p]} กายา${PH[d.p]}` : '🧬 กายาปกติ'}
                  </span>
                </div>
              </div>
            </div>

            <div className="profileCpBox">
              <span className="profileCpLbl">พลังรบ</span>
              <b className="profileCpVal">⚔️ {engine.sect.cp(d).toLocaleString('en')}</b>
            </div>
          </div>

          <div className="detailVitals">
            <div className="vitalBarBox">
              <div className="vitalBarTop">
                <span>❤️ พลังชีวิต (HP)</span>
                <b>
                  {hpCur.toLocaleString('en')}/{hpMax.toLocaleString('en')}
                </b>
              </div>
              <div className="vitalTrack hp" style={{ '--hp-ticks': computeHpTickBg(hpMax, 16) } as CSSProperties}>
                <i style={{ width: `${hpPct}%` }} />
              </div>
            </div>
            <div className="vitalBarBox">
              <div className="vitalBarTop">
                <span>📘 ประสบการณ์ (EXP)</span>
                <b>
                  {isMaxTier
                    ? 'ขั้นสูงสุดแล้ว'
                    : lvReady
                    ? `พร้อมทะลวง → ${TN[d.t + 1] || 'ขั้นถัดไป'}`
                    : `${Math.floor(d.ex)}/${xpMax}`}
                </b>
              </div>
              <div className="vitalTrack xp">
                <i style={{ width: `${xpPct}%` }} />
              </div>
            </div>
          </div>

          <div className="cardActivity">
            <span>📍 สถานะปัจจุบัน: {actorMeta.activity}</span>
            {actorMeta.progress && (
              <span className="cardActivityTimer" style={{ color: actorMeta.progress.color }}>
                ⏱️ {actorMeta.progress.label} {actorMeta.progress.pct}%
                {actorMeta.progress.remSec != null && actorMeta.progress.remSec > 0
                  ? ` · เหลือ ${Math.max(1, Math.ceil(actorMeta.progress.remSec))} วิ`
                  : ''}
              </span>
            )}
          </div>
        </div>

        {/* 2-Column Complete Profile Body */}
        <div className="cardBody profileBody">
          <div className="profileGrid">
            {/* Left Column: Stats & Complete Personal Traits */}
            <div className="profileCol">
              <div className="cardSection isTight">
                <div className="cardSecHead">
                  <span>⚔️ ค่าพลังต่อสู้ (ทั้งหมด)</span>
                  <span className="cardSecMeta">
                    {totalBonusSum > 0 ? 'ค่าหลัก (+โบนัสชุด)' : 'ค่าพลังพื้นฐาน'}
                  </span>
                </div>
                <div className="sg isProfileStats" style={{ margin: 0 }}>
                  {fullStatLabels.map((lbl, idx) => (
                    <div key={lbl}>
                      <span>{lbl}</span>
                      <b>
                        {Math.round(stats[idx]).toLocaleString('en')}
                        {bonus[idx] > 0 && <small className="statPlus">(+{bonus[idx]})</small>}
                      </b>
                    </div>
                  ))}
                </div>
              </div>

              <div className="cardSection isTight profileGrow">
                <div className="cardSecHead">
                  <span>📜 ฝึกฝนพรสวรรค์, กายา &amp; สายพลัง</span>
                  <span className="cardSecMeta" style={{ color: rc }}>
                    {r.i} {r.n} (×{r.m})
                  </span>
                </div>
                <div className="profileTraitList">
                  {/* Talent Rank Promotion */}
                  <div className="profileTraitItem">
                    <div className="cultivHeadRow">
                      <div className="profileTraitTitle" style={{ color: rc }}>
                        ✨ พรสวรรค์: {r.i} {r.n} (×{r.m})
                      </div>
                      {(d.r ?? 0) < 3 ? (() => {
                        const curR = Math.max(0, Math.min(2, d.r ?? 0));
                        const nextR = (curR + 1) as 1 | 2 | 3;
                        const rankCost = DISCIPLE_RANK_COSTS[curR];
                        const canRank = gems >= rankCost.gems && matEs >= rankCost.es;
                        return (
                          <button
                            type="button"
                            className={`btn sm cultivActBtn${canRank ? '' : ' sec'}`}
                            disabled={!canRank}
                            onClick={() => {
                              engine.promoteDiscipleRank(vsIdx);
                              onRefresh();
                            }}
                          >
                            ⬆️ {RT[nextR].i} {RT[nextR].n} ({rankCost.gems}🪙·{rankCost.es}🔮)
                          </button>
                        );
                      })() : (
                        <span className="cultivMaxTag">✨ ระดับสูงสุด</span>
                      )}
                    </div>
                    <div className="profileTraitDesc">
                      {r.t || 'ระดับเริ่มต้น — ใช้ 🪙 และ 🔮 เพื่อเลื่อนขั้นพรสวรรค์เพิ่มพลังพื้นฐานได้แน่นอน'}
                    </div>
                  </div>

                  {/* Deterministic Physique Selector */}
                  <div className="profileTraitItem">
                    <div className="cultivHeadRow">
                      <div className="profileTraitTitle" style={{ color: d.p != null ? '#ffd26a' : '#cbb68a' }}>
                        {d.p != null ? `${PI[d.p]} กายา${PH[d.p]}` : '🧬 กายาปกติ (เลือกปลุกได้)'}
                      </div>
                      <span className="cultivCostHint">หลอมกายา {DISCIPLE_PHYSIQUE_COST}🪙</span>
                    </div>
                    <div className="profileTraitDesc" style={{ marginBottom: 4 }}>
                      {d.p != null ? PHD[d.p] : 'เลือกหลอม 1 ใน 4 กายาพิเศษด้านล่างเพื่อรับบัฟถาวร'}
                    </div>
                    <div className="cultivGrid is4">
                      {([0, 1, 2, 3] as const).map((pIdx) => {
                        const isOn = d.p === pIdx;
                        const canPay = gems >= DISCIPLE_PHYSIQUE_COST;
                        return (
                          <button
                            key={pIdx}
                            type="button"
                            className={`cultivBtn${isOn ? ' on' : ''}`}
                            disabled={isOn || !canPay}
                            title={`${PI[pIdx]} กายา${PH[pIdx]}: ${PHD[pIdx]}`}
                            onClick={() => {
                              engine.setDisciplePhysique(vsIdx, pIdx);
                              onRefresh();
                            }}
                          >
                            {PI[pIdx]} {PH[pIdx]}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Deterministic Lineage Awakener / Switcher */}
                  <div className={`profileTraitItem${d.lv >= 10 && d.ln < 0 ? ' isPulseChoice' : ''}`}>
                    <div className="cultivHeadRow">
                      <div className="profileTraitTitle" style={{ color: d.ln >= 0 ? '#9be8ff' : '#ffd875' }}>
                        🔮 สายพลัง ({lnInfo})
                      </div>
                      <span className="cultivCostHint">
                        {d.lv < 10
                          ? `Lv.${d.lv}/10`
                          : d.ln < 0
                          ? '🎁 ปลุกสายแรก ฟรี!'
                          : `เปลี่ยนสาย ${DISCIPLE_LINEAGE_SWITCH_COST.gems}🪙·${DISCIPLE_LINEAGE_SWITCH_COST.es}🔮`}
                      </span>
                    </div>
                    <div className="profileTraitDesc" style={{ marginBottom: d.lv >= 10 ? 4 : 0 }}>
                      {LND[d.ln]} · ท่าพื้นฐาน: {weaponProfile.label}
                    </div>
                    {d.lv >= 10 && (
                      <div className="cultivGrid is5">
                        {([0, 1, 2, 3, 4] as const).map((lnIdx) => {
                          const isOn = d.ln === lnIdx;
                          const canPay =
                            d.ln < 0 ||
                            (gems >= DISCIPLE_LINEAGE_SWITCH_COST.gems &&
                              matEs >= DISCIPLE_LINEAGE_SWITCH_COST.es);
                          return (
                            <button
                              key={lnIdx}
                              type="button"
                              className={`cultivBtn${isOn ? ' on' : ''}`}
                              disabled={isOn || !canPay}
                              title={`${LN[lnIdx].i} ${LN[lnIdx].n}: ${LND[lnIdx]}`}
                              onClick={() => {
                                engine.chooseDiscipleLineage(vsIdx, lnIdx);
                                onRefresh();
                              }}
                            >
                              {LN[lnIdx].i} {LN[lnIdx].n.replace('สาย', '')}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: All 5 Skills with Full Descriptions & All 5 Equipment Slots with Stats */}
            <div className="profileCol">
              <div className="cardSection isTight">
                <div className="cardSecHead">
                  <span>⚡ กระบวนท่าประจำสาย ({unlockedSkillCount}/5)</span>
                  <span className="cardSecMeta">ปลดล็อคตามเลเวล</span>
                </div>
                <div className="profileSkillList">
                  {skills.map((sk, idx) => {
                    const unlocked = isSkillUnlocked(idx);
                    const activeCd = idx > 0 && v.skCds ? Math.ceil(v.skCds[idx - 1] || 0) : 0;
                    const slotLabel =
                      sk.slot === 'passive' ? 'ติดตัว' : sk.slot === 'ult' ? 'อันติ' : `สกิล ${sk.badge}`;
                    const stateTxt = !unlocked
                      ? `🔒 Lv.${sk.unlockLv}`
                      : activeCd > 0
                      ? `⏳ ${activeCd}วิ`
                      : sk.cd > 0
                      ? `✓ คูลดาวน์ ${sk.cd}วิ`
                      : '✓ ทำงานอัตโนมัติ';

                    return (
                      <div
                        key={sk.slot}
                        className={`profileSkillRow${unlocked ? ' on' : ' locked'}${
                          sk.slot === 'ult' ? ' isUlt' : ''
                        }`}
                      >
                        <div className="profileSkillTop">
                          <span className="profileSkillName">
                            <span className="profileSkillIc">{sk.icon}</span>
                            <b>{sk.name}</b>
                            <small className="profileSkillTag">{slotLabel}</small>
                          </span>
                          <span className={`profileSkillState${unlocked ? ' on' : ''}`}>{stateTxt}</span>
                        </div>
                        <div className="profileSkillDesc">{sk.desc}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="cardSection isTight profileGrow">
                <div className="cardSecHead">
                  <span>
                    🛡️ ชุด &amp; อาวุธประจำตัว (⚡{totalGearScore.toLocaleString('en')})
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <button
                      type="button"
                      className={`btn sm${hasAnyUpgradableSlot ? '' : ' sec'}`}
                      style={{ margin: 0, padding: '1px 7px', fontSize: 9.5 }}
                      disabled={!hasAnyUpgradableSlot}
                      title="ใช้วัตถุดิบและเหรียญอัปเกรดช่องที่เลเวลต่ำสุดอัตโนมัติ"
                      onClick={() => {
                        engine.autoUpgradeGear(vsIdx);
                        onRefresh();
                      }}
                    >
                      🔨 อัปเกรดอัตโนมัติ
                    </button>
                    <button
                      type="button"
                      className="btn sec sm"
                      style={{ margin: 0, padding: '1px 7px', fontSize: 9.5 }}
                      onClick={() => onOpenGearPicker('weapon')}
                    >
                      🎲 สุ่มอาวุธ
                    </button>
                  </div>
                </div>

                <div className="profileMatBar" title="วัตถุดิบที่มีสำหรับอัปเกรดชุดและอาวุธ">
                  <span>
                    🪙 <b>{fmtCompact(gems)}</b>
                  </span>
                  <span>
                    🦴 <b>{fmtCompact(matB)}</b>
                  </span>
                  <span>
                    🐺 <b>{fmtCompact(matH)}</b>
                  </span>
                  <span>
                    🧪 <b>{fmtCompact(matD)}</b>
                  </span>
                  <span>
                    🔮 <b>{fmtCompact(matEs)}</b>
                  </span>
                </div>

                <div className="profileGearList">
                  {GEAR_SLOTS.map((sl) => {
                    const it = d.eq![sl]!;
                    const bc = GEAR_RARITY_COLOR[it.rarity];
                    const upCost = getGearUpgradeCost(it, sl);
                    const affordable = canAffordUpgrade(upCost);
                    const isWeaponSlot = sl === 'weapon';
                    const nextLv = (it.lv || 1) + 1;
                    const promoteHint = upCost.willPromote
                      ? ` → เลื่อนขั้น [${GEAR_RARITY_NAME[Math.min(3, it.rarity + 1) as 0 | 1 | 2 | 3]}]`
                      : '';

                    return (
                      <div key={sl} className="profileGearRow" style={{ borderColor: bc }}>
                        <GearArtwork
                          item={it}
                          slot={sl}
                          ln={d.ln}
                          className="isProfileRow"
                        />
                        <div className="profileGearInfo">
                          <div className="profileGearTop">
                            <span className="profileGearSlotLbl">{GEAR_SLOT_SHORT[sl]}:</span>
                            <b style={{ color: bc }}>{it.name}</b>
                            <span className="profileGearLv">Lv.{it.lv || 1}</span>
                            <span className="profileGearRar" style={{ color: bc }}>
                              [{GEAR_RARITY_NAME[it.rarity]}]
                            </span>
                          </div>
                          <div className="profileGearSubLine">
                            <span className="profileGearStats">
                              {formatGearStats(it.stats)}
                              {isWeaponSlot ? ` · ${weaponProfile.label}` : ''}
                            </span>
                            <span className="profileGearCost">
                              {upCost.gems > 0 && (
                                <span className={gems >= upCost.gems ? 'isOk' : 'isLack'}>
                                  🪙{upCost.gems}
                                </span>
                              )}
                              {upCost.b > 0 && (
                                <span className={matB >= upCost.b ? 'isOk' : 'isLack'}>
                                  🦴{upCost.b}
                                </span>
                              )}
                              {upCost.h > 0 && (
                                <span className={matH >= upCost.h ? 'isOk' : 'isLack'}>
                                  🐺{upCost.h}
                                </span>
                              )}
                              {upCost.d > 0 && (
                                <span className={matD >= upCost.d ? 'isOk' : 'isLack'}>
                                  🧪{upCost.d}
                                </span>
                              )}
                              {upCost.es > 0 && (
                                <span className={matEs >= upCost.es ? 'isOk' : 'isLack'}>
                                  🔮{upCost.es}
                                </span>
                              )}
                            </span>
                          </div>
                        </div>

                        <div className="profileGearActs">
                          <button
                            type="button"
                            className={`btn sm profileGearBtn${
                              affordable ? (upCost.willPromote ? ' isPromote' : ' isUp') : ' sec'
                            }`}
                            disabled={!affordable}
                            title={`อัปเกรดเป็น Lv.${nextLv}${promoteHint}`}
                            onClick={() => {
                              engine.upgradeGearSlot(vsIdx, sl);
                              onRefresh();
                            }}
                          >
                            {upCost.willPromote ? '✨ เลื่อนขั้น' : '🔨 อัป'}
                          </button>

                          {isWeaponSlot && (
                            <button
                              type="button"
                              className={`btn sm profileGearBtn${hasBetterWeaponInBag ? ' isUp' : ' sec'}`}
                              title={`เลือกเปลี่ยนอาวุธในคลัง (${bagWeapons.length} ชิ้น)`}
                              onClick={() => {
                                setBagPage(0);
                                setSelectedBagId(null);
                                setWeaponPickerOpen(true);
                              }}
                            >
                              {hasBetterWeaponInBag ? '▲ เปลี่ยน' : 'เปลี่ยน'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Weapon Picker Overlay when clicking เปลี่ยน on Weapon row */}
          {weaponPickerOpen && (
            <div className="detailInspectBackdrop" onClick={() => setWeaponPickerOpen(false)}>
              <div className="detailInspectSheet" onClick={(e) => e.stopPropagation()}>
                <div className="detailInspectHead">
                  <b>
                    ⚔️ เลือกเปลี่ยนอาวุธ ({d.ln >= 0 ? LN[d.ln].n : 'ศิษย์ใหม่'})
                  </b>
                  <button
                    type="button"
                    className="btn sec sm detailInspectClose"
                    onClick={() => setWeaponPickerOpen(false)}
                  >
                    ✕ ปิด
                  </button>
                </div>

                <div
                  className="eqInspectBox"
                  style={{
                    marginBottom: 0,
                    borderColor: inspectedWeapon ? GEAR_RARITY_COLOR[inspectedWeapon.rarity] : undefined,
                  }}
                >
                  {inspectedWeapon ? (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                          <GearArtwork item={inspectedWeapon} slot="weapon" ln={d.ln} className="isInspectSm" />
                          <b
                            style={{
                              color: GEAR_RARITY_COLOR[inspectedWeapon.rarity],
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {inspectedWeapon.name} Lv.{inspectedWeapon.lv || 1} [{GEAR_RARITY_NAME[inspectedWeapon.rarity]}]
                          </b>
                        </div>
                        {canUnequipCurWeapon && (
                          <button
                            type="button"
                            className="btn sec sm"
                            style={{ margin: 0, padding: '2px 8px', fontSize: 10, flexShrink: 0 }}
                            onClick={() => {
                              engine.unequipGear(vsIdx, 'weapon');
                              onRefresh();
                            }}
                          >
                            ถอดเก็บคลัง
                          </button>
                        )}
                      </div>
                      <div style={{ color: '#fff3c4', marginTop: 1, fontSize: 10 }}>
                        {formatGearStats(inspectedWeapon.stats)} · ท่าพื้นฐาน: {weaponProfile.label}
                      </div>
                    </>
                  ) : (
                    <div style={{ textAlign: 'center', opacity: 0.78, fontSize: 10.5 }}>
                      ยังไม่มีอาวุธสวมใส่
                    </div>
                  )}
                </div>

                <div className="cardSecHead" style={{ marginBottom: 0, borderBottom: 0, paddingBottom: 0 }}>
                  <span>⚔️ อาวุธในคลัง ({bagWeapons.length})</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    {bagTotalPages > 1 && (
                      <div className="inlinePager">
                        <button
                          type="button"
                          className="btn sec sm"
                          disabled={safeBagPage <= 0}
                          onClick={() => setBagPage((p) => Math.max(0, p - 1))}
                        >
                          ◀
                        </button>
                        <span>
                          {safeBagPage + 1}/{bagTotalPages}
                        </span>
                        <button
                          type="button"
                          className="btn sec sm"
                          disabled={safeBagPage >= bagTotalPages - 1}
                          onClick={() => setBagPage((p) => Math.min(bagTotalPages - 1, p + 1))}
                        >
                          ▶
                        </button>
                      </div>
                    )}
                    <button
                      type="button"
                      className="btn sec sm"
                      style={{ margin: 0, padding: '2px 8px', fontSize: 10 }}
                      onClick={() => onOpenGearPicker('weapon')}
                    >
                      🎲 สุ่มอาวุธ
                    </button>
                  </div>
                </div>

                {bagWeapons.length === 0 ? (
                  <div style={{ fontSize: 10.5, opacity: 0.78, textAlign: 'center', padding: '6px 4px' }}>
                    ยังไม่มีอาวุธสำรองในคลัง — กดปุ่ม &quot;🎲 สุ่มอาวุธ&quot; เพื่อสุ่มเพิ่ม
                  </div>
                ) : (
                  <>
                    <div className="vaultSlotGrid isMini">
                      {Array.from({ length: BAG_PAGE_SIZE }).map((_, slotIdx) => {
                        const it = pagedBag[slotIdx];
                        if (!it) {
                          return (
                            <div
                              key={`bag_empty_${slotIdx}`}
                              className="vaultSlot isMini isEmpty"
                              aria-hidden="true"
                            >
                              <span className="vaultSlotEmptyDot" />
                            </div>
                          );
                        }
                        const check = canEquipGear(d, it);
                        const isSealed = Boolean(it.sealed);
                        const sealTier = it.sealTier ?? 'normal';
                        const rc2 = isSealed ? SEAL_TIER_COLOR[sealTier] : GEAR_RARITY_COLOR[it.rarity];
                        const score = gearScore(it);
                        const curScore = inspectedWeapon ? gearScore(inspectedWeapon) : 0;
                        const isUp = !isSealed && check.ok && score > curScore;
                        const isSel = selectedBagItem?.id === it.id;
                        const itemEl = it.element ? FORGE_ELEMENT_MAP[it.element] : null;
                        const reqLn = it.ln != null ? LN[it.ln] : null;

                        return (
                          <button
                            key={it.id}
                            type="button"
                            className={`vaultSlot isMini rarity-${it.rarity}${isSealed ? ' isSealedSlot' : ''}${
                              isSel ? ' isSelected' : ''
                            }${!check.ok ? ' isLocked' : ''}`}
                            style={{ '--rar-color': rc2 } as CSSProperties}
                            title={isSealed ? `${it.name} · รอเลือกเจ้าของ` : `${it.name} · พลัง ${score}`}
                            onClick={() => setSelectedBagId(it.id)}
                          >
                            <div className="vaultSlotTop">
                              <span className="vaultSlotCorner">
                                {reqLn ? reqLn.i : itemEl ? itemEl.glyph : ''}
                              </span>
                              {!check.ok ? (
                                <span className="vaultSlotMark isLock">🔒</span>
                              ) : isSealed ? (
                                <span className="vaultSlotMark isSeal">🔮</span>
                              ) : isUp ? (
                                <span className="vaultSlotMark isUp">▲</span>
                              ) : null}
                            </div>
                            <div className="vaultSlotIcon" aria-hidden="true">
                              <GearArtwork item={it} slot={it.slot} className="isMiniSlot" />
                            </div>
                            <div className="vaultSlotFoot">
                              <span className="vaultSlotName" style={{ color: rc2 }}>
                                {it.name}
                              </span>
                              <span className="vaultSlotPower">
                                {isSealed ? 'ผนึก' : `⚡${score}`}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {selectedBagItem &&
                      (() => {
                        const selCheck = canEquipGear(d, selectedBagItem);
                        const selSealed = Boolean(selectedBagItem.sealed);
                        const selSealTier = selectedBagItem.sealTier ?? 'normal';
                        const selRc = selSealed
                          ? SEAL_TIER_COLOR[selSealTier]
                          : GEAR_RARITY_COLOR[selectedBagItem.rarity];
                        const selScore = gearScore(selectedBagItem);
                        const curScore = inspectedWeapon ? gearScore(inspectedWeapon) : 0;
                        const diff = selScore - curScore;
                        const salvageVal = gearSalvageValue(selectedBagItem);
                        const selResonated = Boolean(
                          selSealed &&
                            selectedBagItem.element &&
                            d.ln >= 0 &&
                            LINEAGE_ARMOR_ELEMENT[d.ln] === selectedBagItem.element
                        );

                        return (
                          <div
                            className="detailBagInspect"
                            style={{ '--rar-color': selRc, marginTop: 0 } as CSSProperties}
                          >
                            <div className="detailBagHead">
                              <span
                                className="detailBagTitle"
                                style={{ color: selRc, display: 'flex', alignItems: 'center', gap: 6 }}
                              >
                                <GearArtwork
                                  item={selectedBagItem}
                                  slot={selectedBagItem.slot}
                                  className="isInspectSm"
                                />
                                {selectedBagItem.name}
                              </span>
                              <span className="vaultInspectRar" style={{ color: selRc }}>
                                {selSealed
                                  ? `${SEAL_TIER_LABEL[selSealTier]} · ลุ้นระดับตอนใส่`
                                  : `${GEAR_RARITY_NAME[selectedBagItem.rarity]} · พลัง ${selScore}`}
                              </span>
                            </div>
                            <div className="detailBagStats">
                              {selSealed
                                ? '🔮 ยังผนึกอยู่ — กดสวมใส่เพื่อทำพิธีอาวุธเลือกเจ้าของ & ลุ้นระดับ [วิญญาณ / ล้ำค่า / เซียน]'
                                : formatGearStats(selectedBagItem.stats)}
                            </div>
                            <div className="detailBagFoot">
                              <span
                                className={`forgeCmp ${
                                  !selCheck.ok
                                    ? 'isBlocked'
                                    : selSealed || !inspectedWeapon || diff > 0
                                    ? 'isUp'
                                    : diff < 0
                                    ? 'isDown'
                                    : 'isMuted'
                                }`}
                              >
                                {!selCheck.ok
                                  ? `🔒 ${selCheck.reason}`
                                  : selSealed
                                  ? selResonated
                                    ? '✨ พ้องธาตุ! โอกาสเลื่อนขั้นสูงตอนปลุกพลัง'
                                    : '✨ พร้อมเลือกเจ้าของ (ระดับ วิญญาณ~เซียน)'
                                  : !inspectedWeapon
                                  ? `✨ ช่องว่าง (+${selScore})`
                                  : diff > 0
                                  ? `▲ แกร่งกว่าเดิม +${diff}`
                                  : diff < 0
                                  ? `▼ เบากว่าเดิม ${diff}`
                                  : '═ เท่ากับที่ใส่อยู่'}
                              </span>
                              <div className="forgeGearBtns">
                                <button
                                  type="button"
                                  className="btn sm forgeMiniBtn"
                                  disabled={!selCheck.ok}
                                  title={selCheck.reason}
                                  onClick={() => {
                                    const res = engine.equipGearWithAwaken(
                                      vsIdx,
                                      selectedBagItem.id,
                                      false
                                    );
                                    if (res.ok && res.wasSealed && res.item) {
                                      setWeaponPickerOpen(false);
                                      setAwakenData({
                                        vsIdx,
                                        disciple: d,
                                        eid: engine.sect.eid(v),
                                        item: res.item,
                                        sealTier: res.sealTier,
                                        resonated: res.resonated,
                                        prevScore: res.prevScore,
                                      });
                                    }
                                    onRefresh();
                                  }}
                                >
                                  {selSealed
                                    ? '⚔️ ปลุก & สวมใส่'
                                    : inspectedWeapon
                                    ? 'สลับใส่'
                                    : 'สวมใส่'}
                                </button>
                                <button
                                  type="button"
                                  className="btn sec sm forgeMiniBtn"
                                  onClick={() => {
                                    const got = engine.salvageGear(selectedBagItem.id);
                                    if (got > 0) {
                                      engine.toast(`🔥 ขายคืนได้ +${got} 🪙`);
                                      onRefresh();
                                    }
                                  }}
                                >
                                  ขาย +{salvageVal}🪙
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="cardFoot">
          <button
            type="button"
            className="btn sm"
            disabled={isMaxTier || !lvReady}
            title={
              isMaxTier
                ? 'ทะลวงถึงขั้นสูงสุดแล้ว'
                : !lvReady
                ? `ต้องถึง Lv.${needLv} ก่อนจึงจะทะลวงขั้นได้`
                : `ทะลวงขั้น (${cost}🪙)`
            }
            onClick={() => {
              engine.pillDisciple(vsIdx);
              onRefresh();
            }}
          >
            {isMaxTier ? '✨ สูงสุด' : lvReady ? `💊 ทะลวง ${cost}🪙` : `💊 Lv.${needLv}`}
          </button>
          <button
            type="button"
            className="btn sec sm"
            onClick={() => {
              engine.viewDiscipleInScene(vsIdx);
              onClose();
            }}
          >
            👁️ ดู 3D
          </button>
          <button
            type="button"
            className="btn sec sm"
            style={!canAsc ? { opacity: 0.45 } : undefined}
            onClick={() => {
              if (engine.ascendDisciple(vsIdx)) onBackToRoster();
            }}
          >
            ⛩️ จุติ
          </button>
          <button type="button" className="btn sec sm" onClick={onBackToRoster}>
            ◀ ทำเนียบ
          </button>
          <button type="button" className="btn sec sm" onClick={onClose}>
            ปิด
          </button>
        </div>
      </div>

      {awakenData && (
        <WeaponAwakenModal data={awakenData} onClose={() => setAwakenData(null)} />
      )}
    </div>
  );
}

interface BuildingsModalProps {
  engine: SkySectEngine;
  onClose: () => void;
  onRefresh: () => void;
}

const NB_ORDER = [4, 35, 36, 37, 38, 39, 40];
const NB_META: Record<number, { n: string; d: string }> = {
  4: { n: '📦 คลังเก็บของสำนัก', d: 'เก็บทรัพยากรรวมที่เดียว & เพิ่มความจุ 🪵🪨🟤💧 +25/ขั้น' },
  35: { n: '🌿 แปลงสมุนไพรวิญญาณ', d: 'ผลิต 🪙 อัตโนมัติทุกวินาที' },
  36: { n: '🦴 ตลาดค้าชิ้นส่วนอสูร', d: 'ขายกระดูก/หนัง/ดีอสูรได้แพงขึ้น' },
  37: { n: '⚗️ โรงปรุงโอสถ', d: 'ยาทะลวงขั้นถูกลง ศิษย์ได้ EXP เพิ่ม' },
  38: { n: '🔨 โรงหลอมศาสตราวุธ', d: 'เพิ่ม ATK / DEF ทั้งสำนัก' },
  39: { n: '🏥 เรือนหมอเทวดา', d: 'ศิษย์บาดเจ็บฟื้น HP เร็วขึ้น' },
  40: { n: '🛏 เรือนพักศิษย์', d: 'รับศิษย์เอกได้สูงสุด 10 คน + อัปเกรดพลังศิษย์' },
};

export function BuildingsModal({ engine, onClose, onRefresh }: BuildingsModalProps) {
  const autoBuild = !!engine.sect.st.au[2];
  const pinnedType = engine.sect.st.buildGoal ?? null;
  const activeBuild = engine.world.getActiveBuildProgress();
  const nextPlan = engine.sect.getBuildPlan(true, true);
  const nextTitle = nextPlan ? `${NB_META[nextPlan.t]?.n || 'อาคาร'} Lv.${nextPlan.L}` : '';

  const gems = Math.floor(engine.gems);

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardCompact cardBuildings" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead bldModalHead">
          <div className="detailHeadTop">
            <h2 style={{ margin: 0 }}>🏗 ตึกสำนัก</h2>
            <div className="bldResStrip">
              <div className="bldResGroup">
                <span>🪵 {Math.floor(engine.world.wood)}</span>
                <span>🪨 {Math.floor(engine.world.stone)}</span>
                <span>🟤 {Math.floor(engine.world.dirt)}</span>
                <span>💧 {Math.floor(engine.world.water)}</span>
              </div>
              <div className="bldResGroup isDrop">
                <span>🪙 {gems.toLocaleString('en')}</span>
                <span>🦴 {Math.floor(engine.sect.hv('b'))}</span>
                <span>🐺 {Math.floor(engine.sect.hv('h'))}</span>
                <span>🧪 {Math.floor(engine.sect.hv('d'))}</span>
                <span>🔮 {Math.floor(engine.sect.hv('e'))}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="cardBody bldModalBody">
          <div className="bldStatusBar">
            <div className="bldStatusRow">
              <div className="bldStatusInfo">
                {activeBuild ? (
                  <>
                    <b>
                      🔨 {activeBuild.upgrade ? 'อัปเกรด' : 'สร้าง'} {activeBuild.title}
                    </b>
                    <span className="bldStatusSub">
                      {activeBuild.builderName} · {activeBuild.pct}%
                      {activeBuild.remSec > 0 ? ` · เหลือ ${Math.max(1, Math.ceil(activeBuild.remSec))} วิ` : ''}
                    </span>
                  </>
                ) : nextPlan ? (
                  <>
                    <b>
                      {nextPlan.pinned ? '📌 ' : '🎯 '}ถัดไป: {nextTitle}
                    </b>
                    <span className="bldStatusSub">
                      {autoBuild
                        ? nextPlan.ready
                          ? 'พร้อมสร้าง'
                          : `สะสม ${Math.round(nextPlan.readiness * 100)}%`
                        : 'หยุดอัตโนมัติ'}
                    </span>
                  </>
                ) : (
                  <b>🌿 กำลังตรวจหาเป้าหมายถัดไป</b>
                )}
              </div>
              <div className="bldStatusBtns">
                {pinnedType != null && (
                  <button
                    type="button"
                    className="btn sec sm bldHeadBtn"
                    onClick={() => {
                      engine.setBuildGoal(null);
                      onRefresh();
                    }}
                  >
                    🔄 อัตโนมัติ
                  </button>
                )}
                <button
                  type="button"
                  className={`btn sm bldHeadBtn${autoBuild ? '' : ' sec'}`}
                  onClick={() => {
                    engine.toggleAuto(2);
                    onRefresh();
                  }}
                >
                  {autoBuild ? '🤖 อัตโนมัติ: เปิด' : '⏸️ อัตโนมัติ: ปิด'}
                </button>
              </div>
            </div>
            {(activeBuild || nextPlan) && (
              <div className="qbProg" style={{ marginTop: 4 }}>
                <div
                  className={`qbProgFill${activeBuild ? ' isBuilding' : ''}`}
                  style={{
                    width: `${Math.max(4, activeBuild ? activeBuild.pct : Math.round((nextPlan?.readiness || 0) * 100))}%`,
                  }}
                />
              </div>
            )}
          </div>

          <div className="bldGrid">
            {NB_ORDER.map((t) => {
              const lv = engine.sect.BL(t);
              const o = engine.sect.nbCost(t, lv + 1);
              const canUp = engine.sect.nbCan(o);
              const isBuildingThis = activeBuild?.t === t;
              const isNextTarget = !isBuildingThis && nextPlan?.t === t;
              const isPinned = pinnedType === t;
              const meta = NB_META[t];
              const cardCls = [
                'bldCard',
                isBuildingThis ? 'isBuilding' : isNextTarget ? 'isNext' : canUp ? 'isReady' : '',
              ]
                .filter(Boolean)
                .join(' ');

              return (
                <div key={t} className={cardCls}>
                  <div className="bldCardHead">
                    <span className="bldCardTitle">{meta.n}</span>
                    <span
                      className={`bldCardState${
                        isBuildingThis ? ' isBuilding' : isNextTarget ? ' isNext' : ''
                      }`}
                    >
                      {isBuildingThis
                        ? `🔨 ${activeBuild!.pct}% · ${Math.max(1, Math.ceil(activeBuild!.remSec))}วิ`
                        : isNextTarget
                          ? `${isPinned ? '📌 ' : '🎯 '}ถัดไป`
                          : `Lv.${lv}`}
                    </span>
                  </div>

                  <div className="bldCardDesc">{meta.d}</div>

                  <div className="bldCardFoot">
                    <div className="bldCardCost">
                      <span className={gems >= o.c ? 'isOk' : 'isLack'}>🪙 {o.c}</span>
                      {o.m.map(([k, q]) => {
                        const have = Math.floor(engine.sect.hv(k));
                        return (
                          <span key={k} className={have >= q ? 'isOk' : 'isLack'}>
                            {NBIC[k]} {have}/{q}
                          </span>
                        );
                      })}
                    </div>

                    <div className="bldCardAct">
                      {isBuildingThis ? (
                        <div className="bldInlineProg">
                          <div className="qbProg">
                            <div
                              className="qbProgFill isBuilding"
                              style={{ width: `${Math.max(4, activeBuild!.pct)}%` }}
                            />
                          </div>
                        </div>
                      ) : isPinned ? (
                        <button
                          type="button"
                          className="btn sec sm bldActBtn"
                          onClick={() => {
                            engine.setBuildGoal(null);
                            onRefresh();
                          }}
                        >
                          📌 ยกเลิก
                        </button>
                      ) : !activeBuild && canUp ? (
                        <button
                          type="button"
                          className="btn sm bldActBtn"
                          onClick={() => {
                            engine.startBuildNow(t);
                            onRefresh();
                          }}
                        >
                          {lv === 0 ? '⚡ สร้าง' : '⚡ อัปเกรด'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn sec sm bldActBtn"
                          onClick={() => {
                            engine.setBuildGoal(t);
                            onRefresh();
                          }}
                        >
                          📌 ปักหมุด
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="cardFoot">
          <button type="button" className="btn sec sm" onClick={onClose}>
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
}

interface MasterDetailModalProps {
  engine: SkySectEngine;
  eraText: string;
  onOpenRoster: (category?: RosterCategory) => void;
  onOpenRecruit: () => void;
  onOpenManage: () => void;
  onOpenBuildings: () => void;
  onRefresh: () => void;
  onClose: () => void;
}

export function MasterDetailModal({
  engine,
  eraText,
  onOpenRoster,
  onOpenRecruit,
  onOpenManage,
  onOpenBuildings,
  onRefresh,
  onClose,
}: MasterDetailModalProps) {
  const mm = engine.sect.getMasterMeta();
  const st = engine.sect.st;
  const eliteCount = engine.sect.el_().length;
  const workerCount = engine.world.vs.filter((v) => v.wk).length;
  const restingWorkers = engine.world.vs.filter((v) => v.wk && (v.tired || v.manualRest)).length;
  const specWorkers = engine.world.vs.filter((v) => v.wk && v.wStats?.specialty && v.wStats.specialty !== 'novice').length;
  const totalBossKills = (st.k || []).reduce((sum, n) => sum + (n || 0), 0);
  const polLabel = st.pol === 0 ? '🏛️ เร่งก่อสร้าง' : st.pol === 1 ? '⚔️ เน้นออกรบ' : '⚖️ สมดุล';
  const raidLabel = st.rest ? '🩹 พักฟื้นทัพ' : st.raid ? '⚔️ ออกรบอัตโนมัติ' : '🏠 พักอยู่สำนัก';

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead">
          <div className="detailHeadTop">
            <h2 style={{ margin: 0 }}>
              {mm.icon} {mm.name}เจ้าสำนัก
            </h2>
          </div>
          <div className="dhd" style={{ marginTop: 4 }}>
            <span className="drb" style={{ color: '#ffd23a' }}>
              🏯 {eraText}
            </span>
            <span className="drb" style={{ color: '#b8f5c8' }}>
              {polLabel}
            </span>
            <span className="drb" style={{ color: st.raid ? '#ffb8a0' : '#d8c9a8' }}>
              {raidLabel}
            </span>
          </div>
          <div className="cardActivity">📍 {mm.activity}</div>
        </div>

        <div className="cardBody">
          <div className="cardSection">
            <div className="cardSecHead">
              <span>📊 ภาพรวมสำนักเซียนลอยฟ้า</span>
              <span className="cardSecMeta">ด่านปลดล็อค {st.un} ชั้น</span>
            </div>
            <div className="sg" style={{ margin: 0 }}>
              <div>
                <span>🌟 ศิษย์เอก</span>
                <b>
                  {eliteCount}/{engine.world.eliteCap}
                </b>
              </div>
              <div>
                <span>👷 ชาวบ้าน</span>
                <b>
                  {workerCount}/{engine.world.workCap}
                </b>
              </div>
              <div>
                <span>🪙 เหรียญ</span>
                <b>{Math.floor(engine.gems).toLocaleString('en')}</b>
              </div>
              <div>
                <span>🔮 แก่นอสูร</span>
                <b>{Math.floor(st.es).toLocaleString('en')}</b>
              </div>
              <div>
                <span>🐉 ปราบบอส</span>
                <b>{totalBossKills} ครั้ง</b>
              </div>
              <div>
                <span>🌐 โลกอสูร</span>
                <b>+{st.wt || 0}</b>
              </div>
            </div>
          </div>

          <div className="cardSection">
            <div className="cardSecHead">
              <span>✨ บารมีและหน้าที่เจ้าสำนัก</span>
            </div>
            <div className="kvList">
              <div className="kvRow">
                <span className="kvKey">🛡️ คุ้มครองศิษย์</span>
                <span className="kvVal">แตะศิษย์ที่ล้มบนเกาะอสูรเพื่อส่งปราณวาร์ปกลับเรือนหมอ (+30% HP)</span>
              </div>
              <div className="kvRow">
                <span className="kvKey">🎒 ชาวบ้านสำนัก</span>
                <span className="kvVal">
                  ทำได้ทุกงานโดยไม่จำกัดสาย · ชำนาญเฉพาะทางแล้ว {specWorkers}/{workerCount} คน
                </span>
              </div>
            </div>
          </div>

          <div className="cardSection">
            <div className="cardSecHead">
              <span>🧭 บัญชาการด่วน</span>
            </div>
            <div className="cmdGrid">
              <button type="button" className="cmdBtn" onClick={() => onOpenRoster('all')}>
                <span>👥 ทำเนียบสำนัก</span>
                <small>
                  🌟{eliteCount}/{engine.world.eliteCap} · 👷{workerCount}/{engine.world.workCap}
                  {restingWorkers > 0 ? ` (พัก ${restingWorkers})` : ''}
                </small>
              </button>
              <button type="button" className="cmdBtn" onClick={onOpenRecruit}>
                <span>📜 รับศิษย์ &amp; ชาวบ้าน</span>
                <small>{engine.sect.q > 0 ? `คิวฟรี ${engine.sect.q}` : 'ต้อนรับคนเข้าสำนัก'}</small>
              </button>
              <button
                type="button"
                className={`cmdBtn${st.raid && !st.rest ? ' isActive' : ''}`}
                onClick={() => {
                  engine.toggleRaid();
                  onRefresh();
                }}
              >
                <span>{st.rest ? '⚔️ สั่งบุกทันที' : st.raid ? '🏠 เรียกกลับสำนัก' : '⚔️ สั่งออกรบ'}</span>
                <small>{st.raid ? 'กำลังรุกเกาะอสูร' : 'พักฟื้นในสำนัก'}</small>
              </button>
              <button type="button" className="cmdBtn" onClick={onOpenManage}>
                <span>⚙️ นโยบาย &amp; อสูร</span>
                <small>จัดการระบบอัตโนมัติ</small>
              </button>
              <button type="button" className="cmdBtn" onClick={onOpenBuildings}>
                <span>🏗️ ตึกสำนัก</span>
                <small>เรือนพัก Lv.{engine.sect.BL(40)}</small>
              </button>
              <button
                type="button"
                className="cmdBtn"
                onClick={() => {
                  engine.setViewIsland(1);
                  onClose();
                }}
              >
                <span>🐉 ดูเกาะอสูร</span>
                <small>ส่องแนวรบอสูร</small>
              </button>
            </div>
          </div>
        </div>

        <div className="cardFoot">
          <button type="button" className="btn sec sm" onClick={onClose}>
            ปิดตำหนัก
          </button>
        </div>
      </div>
    </div>
  );
}
