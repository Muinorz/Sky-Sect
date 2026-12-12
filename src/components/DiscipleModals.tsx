import { useEffect, useState, type CSSProperties } from 'react';
import {
  CP,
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
  WORKER_SPECIALTIES,
  WORKER_SPECIALTY_LIST,
  getLineageSkills,
  getVillagerFaceEmoji,
} from '../game/constants';
import {
  FORGE_ELEMENT_MAP,
  GEAR_RARITY_COLOR,
  GEAR_RARITY_NAME,
  GEAR_SLOTS,
  GEAR_SLOT_ICON,
  GEAR_SLOT_LABEL,
  GEAR_SLOT_SHORT,
  canEquipGear,
  effStats,
  formatGearStats,
  gearBonus,
  gearSalvageValue,
  gearScore,
} from '../game/gear';
import { computeHpTickBg, type SkySectEngine } from '../game/engine';
import type { DiscipleData, GearSlot, RecruitFocus, WorkerSpecialtyId } from '../types/game';
import { getWorkerFatigueInfo } from './VillagerModals';

type RosterSortKey =
  | 'id'
  | 'name'
  | 'r'
  | 'lv'
  | 't'
  | 'ln'
  | 'st'
  | 'cp'
  | 'hp'
  | 'atk'
  | 'def'
  | 'spd'
  | 'qi'
  | 'arr'
  | 'eq'
  | 'pill';

export type RosterCategory = 'all' | 'disciples' | 'villagers';
type RosterGroupTab = 'overview' | 'stats' | 'gearPill';
type VillagerSortKey = 'id' | 'name' | 'spec' | 'energy' | 'status';

const ROSTER_GROUPS: { id: RosterGroupTab; label: string; desc: string }[] = [
  { id: 'overview', label: '📋 ภาพรวม', desc: 'เกรด ขั้น เลเวล สายพลัง สถานะ และพลังรบ' },
  { id: 'stats', label: '⚔️ ค่าพลัง', desc: 'HP, ATK, DEF, SPD, ปราณ และค่ายกล' },
  { id: 'gearPill', label: '🎒 อุปกรณ์ & ทะลวง', desc: 'ยุทธภัณฑ์ที่สวมใส่ และปุ่มทะลวงขั้น' },
];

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

export function RosterModal({
  engine,
  initialCategory = 'all',
  onSelectDisciple,
  onSelectVillager,
  onOpenRecruit,
  onOpenBuildings,
  onClose,
  onRefresh,
}: RosterModalProps) {
  const [category, setCategory] = useState<RosterCategory>(initialCategory);
  const [groupTab, setGroupTab] = useState<RosterGroupTab>('overview');
  const [sortKey, setSortKey] = useState<RosterSortKey>('cp');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [specFilter, setSpecFilter] = useState<'all' | WorkerSpecialtyId>('all');
  const [vSortKey, setVSortKey] = useState<VillagerSortKey>('id');
  const [vSortDir, setVSortDir] = useState<'asc' | 'desc'>('asc');
  const [, setTick] = useState(0);

  useEffect(() => {
    setCategory(initialCategory);
  }, [initialCategory]);

  // Keep villager stamina & activity live while Roster is open
  useEffect(() => {
    if (category === 'disciples') return;
    const id = window.setInterval(() => setTick((t) => t + 1), 450);
    return () => window.clearInterval(id);
  }, [category]);

  const el = engine.sect.el_();

  const toggleSort = (key: RosterSortKey, defaultDir: 'asc' | 'desc' = 'desc') => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir(defaultDir);
    }
  };

  const toggleVSort = (key: VillagerSortKey, defaultDir: 'asc' | 'desc' = 'desc') => {
    if (vSortKey === key) {
      setVSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setVSortKey(key);
      setVSortDir(defaultDir);
    }
  };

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
    const hpPct = Math.min(100, (d.hp / maxHp) * 100);
    const needLv = CP[d.t] ?? 1e9;
    const isMaxTier = d.t >= 4;
    const lvReady = !isMaxTier && d.lv >= needLv;
    const canPill = lvReady && engine.gems >= cost;
    const xpMax = Math.max(1, d.lv * 14);
    const xpPct = d.lv >= needLv ? 100 : Math.min(100, (d.ex / xpMax) * 100);
    const stRank = d.ko ? 3 : d.st === 'raid' ? 0 : d.st === 'heal' ? 2 : 1;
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
      v,
      vsIdx,
      id,
      d,
      stats,
      maxHp,
      curHp,
      cost,
      cp,
      eqCnt,
      hpPct,
      xpPct,
      needLv,
      isMaxTier,
      lvReady,
      canPill,
      stRank,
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
      case 'r':
        cmp = (a.d.r || 0) - (b.d.r || 0) || a.cp - b.cp;
        break;
      case 'lv':
        cmp = a.d.lv - b.d.lv || a.d.ex - b.d.ex;
        break;
      case 't':
        cmp = a.d.t - b.d.t || a.d.lv - b.d.lv;
        break;
      case 'ln':
        cmp = a.d.ln - b.d.ln || (a.d.p ?? -1) - (b.d.p ?? -1);
        break;
      case 'st':
        cmp = a.stRank - b.stRank || (a.d.isl ?? -1) - (b.d.isl ?? -1);
        break;
      case 'cp':
        cmp = a.cp - b.cp;
        break;
      case 'hp':
        cmp = a.maxHp - b.maxHp || a.curHp - b.curHp;
        break;
      case 'atk':
        cmp = a.stats[1] - b.stats[1];
        break;
      case 'def':
        cmp = a.stats[2] - b.stats[2];
        break;
      case 'spd':
        cmp = a.stats[3] - b.stats[3];
        break;
      case 'qi':
        cmp = a.stats[4] - b.stats[4];
        break;
      case 'arr':
        cmp = a.stats[5] - b.stats[5];
        break;
      case 'eq':
        cmp = a.eqCnt - b.eqCnt || a.cp - b.cp;
        break;
      case 'pill':
        cmp = a.pillScore - b.pillScore;
        break;
    }
    if (cmp === 0) cmp = a.id - b.id;
    return sortDir === 'asc' ? cmp : -cmp;
  });

  // Villagers data (always placed below Disciples in 'all' view)
  const allWorkersRaw = engine.world.vs
    .map((v, vsIdx) => ({ v, vsIdx }))
    .filter(({ v }) => Boolean(v.wk));

  const specCounts: Record<WorkerSpecialtyId, number> = {
    novice: 0,
    farm: 0,
    build: 0,
    wood: 0,
    mine: 0,
  };
  const workerRows = allWorkersRaw.map(({ v, vsIdx }, idx) => {
    const ws = engine.world.ensureWorkerStats(v);
    const specId = ws.specialty || 'novice';
    specCounts[specId] = (specCounts[specId] || 0) + 1;
    const specInfo = WORKER_SPECIALTIES[specId];
    const specLv = ws.specialtyLv || 0;
    const specRank = WORKER_PROF_RANKS[specLv] || WORKER_PROF_RANKS[0];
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
      meta,
      fat,
      statusRank,
    };
  });

  const restingWorkers = workerRows.filter((w) => w.fat.isTired || w.fat.isResting).length;
  const workingWorkers = Math.max(0, workerRows.length - restingWorkers);
  const filteredWorkers = (
    specFilter === 'all' ? workerRows : workerRows.filter((w) => w.specId === specFilter)
  )
    .slice()
    .sort((a, b) => {
      let cmp = 0;
      switch (vSortKey) {
        case 'id':
          cmp = a.id - b.id;
          break;
        case 'name':
          cmp = a.meta.name.localeCompare(b.meta.name, 'th');
          break;
        case 'spec':
          cmp = a.specId.localeCompare(b.specId) || a.specLv - b.specLv;
          break;
        case 'energy':
          cmp = a.fat.energyPct - b.fat.energyPct;
          break;
        case 'status':
          cmp = a.statusRank - b.statusRank;
          break;
      }
      if (cmp === 0) cmp = a.id - b.id;
      return vSortDir === 'asc' ? cmp : -cmp;
    });

  const th = (
    key: RosterSortKey,
    label: string,
    title: string,
    defaultDir: 'asc' | 'desc' = 'desc',
    className = ''
  ) => {
    const active = sortKey === key;
    return (
      <th
        className={`${className}${active ? ' isSorted' : ''}`}
        title={title}
        onClick={() => toggleSort(key, defaultDir)}
      >
        <button type="button" className="rtSortBtn">
          <span>{label}</span>
          {active && <span className="rtArrow">{sortDir === 'desc' ? '▼' : '▲'}</span>}
        </button>
      </th>
    );
  };

  const vth = (
    key: VillagerSortKey,
    label: string,
    title: string,
    defaultDir: 'asc' | 'desc' = 'desc',
    className = ''
  ) => {
    const active = vSortKey === key;
    return (
      <th
        className={`${className}${active ? ' isSorted' : ''}`}
        title={title}
        onClick={() => toggleVSort(key, defaultDir)}
      >
        <button type="button" className="rtSortBtn">
          <span>{label}</span>
          {active && <span className="rtArrow">{vSortDir === 'desc' ? '▼' : '▲'}</span>}
        </button>
      </th>
    );
  };

  const showDisciples = category === 'all' || category === 'disciples';
  const showVillagers = category === 'all' || category === 'villagers';
  const totalPeople = el.length + workerRows.length;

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

          {/* 1-Row Category Switcher */}
          <div className="tabs rosterCatTabs" role="tablist" aria-label="หมวดหมู่รายชื่อในสำนัก">
            <button
              type="button"
              role="tab"
              aria-selected={category === 'all'}
              className={category === 'all' ? 'on' : ''}
              onClick={() => setCategory('all')}
            >
              👥 ทั้งหมด ({totalPeople})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={category === 'disciples'}
              className={category === 'disciples' ? 'on' : ''}
              onClick={() => setCategory('disciples')}
            >
              🌟 ศิษย์เอก ({el.length}/{engine.world.eliteCap})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={category === 'villagers'}
              className={category === 'villagers' ? 'on' : ''}
              onClick={() => setCategory('villagers')}
            >
              👷 ชาวบ้าน ({workerRows.length}/{engine.world.workCap})
            </button>
          </div>
        </div>

        <div className="cardBody rosterCardBody">
          {showDisciples && (
            <section className="rosterSection" aria-label="หมวดศิษย์เอก">
              <div className="rosterSecBar">
                <div className="rosterSecTitle">
                  <span>🌟 ศิษย์เอก</span>
                  <small>
                    {el.length}/{engine.world.eliteCap} คน · ขั้น {engine.sect.tn}
                  </small>
                </div>
                <div className="rosterSubTabs" role="tablist" aria-label="มุมมองตารางศิษย์">
                  {ROSTER_GROUPS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      className={groupTab === g.id ? 'on' : ''}
                      title={g.desc}
                      onClick={() => setGroupTab(g.id)}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rosterTableWrap">
                {el.length === 0 ? (
                  <div className="rosterEmpty">
                    ยังไม่มีศิษย์เอกในสำนัก — กดปุ่มสุ่มรับศิษย์ด้านล่างได้เลย
                  </div>
                ) : (
                  <table className={`rosterTable isTab_${groupTab}`}>
                    <thead>
                      <tr>
                        {th('id', '#', 'เรียงตามลำดับศิษย์', 'asc', 'rtNum rtColId')}
                        {th('name', 'ศิษย์', 'เรียงตามชื่อศิษย์', 'asc', 'rtName rtColName')}
                        {groupTab === 'overview' && (
                          <>
                            {th('lv', 'ขั้น/Lv', 'เรียงตามเลเวล', 'desc', 'rtLv rtColLvTier')}
                            {th('ln', 'สาย/กายา', 'เรียงตามสายพลังและกายา', 'asc', 'rtLn rtColLn')}
                            {th('st', 'สถานะ', 'เรียงตามภารกิจปัจจุบัน', 'asc', 'rtCenter rtColSt')}
                            {th('cp', 'CP', 'เรียงตามพลังรบ (CP)', 'desc', 'rtNum rtCp rtColCp')}
                          </>
                        )}
                        {groupTab === 'stats' && (
                          <>
                            {th('hp', 'HP', 'เรียงตามพลังชีวิตสูงสุด', 'desc', 'rtHp rtColHp')}
                            {th('atk', 'ATK', 'เรียงตามพลังโจมตี', 'desc', 'rtNum rtColStat')}
                            {th('def', 'DEF', 'เรียงตามพลังป้องกัน', 'desc', 'rtNum rtColStat')}
                            {th('spd', 'SPD', 'เรียงตามความเร็ว', 'desc', 'rtNum rtColStat')}
                            {th('qi', 'ปราณ', 'เรียงตามพลังปราณ', 'desc', 'rtNum rtColStat')}
                            {th('arr', 'ค่าย', 'เรียงตามพลังค่ายกล', 'desc', 'rtNum rtColStat')}
                          </>
                        )}
                        {groupTab === 'gearPill' && (
                          <>
                            {th('lv', 'ขั้น/Lv', 'เรียงตามเลเวล', 'desc', 'rtLv rtColLvTier')}
                            {th('eq', 'ยุทธภัณฑ์', 'เรียงตามจำนวนยุทธภัณฑ์ที่สวมใส่', 'desc', 'rtCenter rtColGear')}
                            {th('pill', 'ทะลวงขั้น', 'เรียงตามความพร้อมทะลวงขั้น', 'desc', 'rtPill rtColPill')}
                          </>
                        )}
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
                          hpPct,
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
                          d.ln < 0 ? '👤รอปลุก' : `${LN[d.ln].i}${LN[d.ln].n.replace('สาย', '')}`;
                        const phText = d.p != null ? `${PI[d.p]}` : '';
                        const phTitle = d.p != null ? `กายา${PH[d.p]}` : '';

                        return (
                          <tr
                            key={vsIdx}
                            className="rtRow"
                            onClick={() => onSelectDisciple(vsIdx, category)}
                          >
                            <td className="rtNum rtMuted rtColId">{id}</td>
                            <td className="rtName rtColName">
                              <span className="rtNameCell" title={`${rar.n} · ${d.name || `#${id}`}`}>
                                <span className="rtGradeDot">{rar.i}</span>
                                <span className="rtNameText" style={{ color: rc }}>
                                  {d.name || `#${id}`}
                                </span>
                              </span>
                            </td>

                            {groupTab === 'overview' && (
                              <>
                                <td className="rtLv rtColLvTier" title={`${TN[d.t]} Lv.${d.lv}`}>
                                  <div className="rtLvTop">
                                    <b>Lv.{d.lv}</b>{' '}
                                    <span className="rtTierInline">{TN[d.t]}</span>
                                  </div>
                                  <div className="rtMiniBar xp">
                                    <i style={{ width: `${xpPct}%` }} />
                                  </div>
                                </td>
                                <td
                                  className="rtLn rtColLn"
                                  title={`${d.ln < 0 ? 'ยังไม่ตื่นสาย' : LN[d.ln].n}${phTitle ? ` · ${phTitle}` : ''}`}
                                >
                                  <span>{lnText}</span>
                                  {phText && <span className="rtPh">{phText}</span>}
                                </td>
                                <td className="rtCenter rtColSt">
                                  <span
                                    className={`rtStBadge${d.ko ? ' isKo' : d.st === 'raid' ? ' isRaid' : d.st === 'heal' ? ' isHeal' : ''}`}
                                  >
                                    {stLabel}
                                    {hasBuff ? '✨' : ''}
                                  </span>
                                </td>
                                <td className="rtNum rtCp rtColCp">{cp.toLocaleString('en')}</td>
                              </>
                            )}

                            {groupTab === 'stats' && (
                              <>
                                <td className="rtHp rtColHp">
                                  <div className="rtHpTxt">
                                    {curHp}/{maxHp}
                                  </div>
                                  <div className="rtMiniBar hp">
                                    <i style={{ width: `${hpPct}%` }} />
                                  </div>
                                </td>
                                <td className="rtNum rtColStat">{Math.round(stats[1])}</td>
                                <td className="rtNum rtColStat">{Math.round(stats[2])}</td>
                                <td className="rtNum rtColStat">{Math.round(stats[3])}</td>
                                <td className="rtNum rtColStat">{Math.round(stats[4])}</td>
                                <td className="rtNum rtColStat">{Math.round(stats[5])}</td>
                              </>
                            )}

                            {groupTab === 'gearPill' && (
                              <>
                                <td className="rtLv rtColLvTier" title={`${TN[d.t]} Lv.${d.lv}`}>
                                  <div className="rtLvTop">
                                    <b>Lv.{d.lv}</b>{' '}
                                    <span className="rtTierInline">{TN[d.t]}</span>
                                  </div>
                                  <div className="rtMiniBar xp">
                                    <i style={{ width: `${xpPct}%` }} />
                                  </div>
                                </td>
                                <td className="rtCenter rtEq rtColGear" title={`สวมใส่ ${eqCnt}/5 ชิ้น`}>
                                  <span className="rtEqSlots">
                                    {GEAR_SLOTS.map((sl) => {
                                      const it = d.eq?.[sl];
                                      return (
                                        <span
                                          key={sl}
                                          className={`rtEqSlot${it ? ' on' : ''}`}
                                          style={it ? { borderColor: GEAR_RARITY_COLOR[it.rarity] } : undefined}
                                          title={
                                            it
                                              ? `${GEAR_SLOT_LABEL[sl]}: ${it.name}`
                                              : `${GEAR_SLOT_LABEL[sl]}: ว่าง`
                                          }
                                        >
                                          {GEAR_SLOT_ICON[sl]}
                                        </span>
                                      );
                                    })}
                                    <span className="rtEqCnt">{eqCnt}/5</span>
                                  </span>
                                </td>
                                <td className="rtPill rtColPill">
                                  {isMaxTier ? (
                                    <span className="rtMaxTier">✨สูงสุด</span>
                                  ) : (
                                    <button
                                      type="button"
                                      className={`pillBtn rtPillBtn${!canPill ? ' off' : ''}`}
                                      disabled={!lvReady}
                                      title={
                                        !lvReady
                                          ? `ต้องถึง Lv.${needLv} ก่อนจึงจะทะลวงขั้นได้`
                                          : canPill
                                          ? `ทะลวงขั้น (${cost}🪙)`
                                          : `ต้องใช้ ${cost}🪙 (เหรียญไม่พอ)`
                                      }
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        engine.pillDisciple(vsIdx);
                                        onRefresh();
                                      }}
                                    >
                                      {lvReady ? `💊${cost}🪙` : `Lv.${needLv}`}
                                    </button>
                                  )}
                                </td>
                              </>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </section>
          )}

          {showVillagers && (
            <section className="rosterSection isVillagerSection" aria-label="หมวดชาวบ้าน">
              <div className="rosterSecBar">
                <div className="rosterSecTitle">
                  <span>👷 ชาวบ้านสำนัก</span>
                  <small>
                    {workerRows.length}/{engine.world.workCap} คน · ⚡ {workingWorkers}
                    {restingWorkers > 0 ? ` · 💤 ${restingWorkers}` : ''}
                  </small>
                </div>
                <div className="rosterSubTabs isVillagerFilters" role="tablist" aria-label="กรองความชำนาญชาวบ้าน">
                  <button
                    type="button"
                    className={specFilter === 'all' ? 'on' : ''}
                    onClick={() => setSpecFilter('all')}
                  >
                    ทั้งหมด ({workerRows.length})
                  </button>
                  {WORKER_SPECIALTY_LIST.map((sp) => (
                    <button
                      key={sp.id}
                      type="button"
                      className={specFilter === sp.id ? 'on' : ''}
                      onClick={() => setSpecFilter(sp.id)}
                    >
                      {sp.icon} {sp.name} ({specCounts[sp.id]})
                    </button>
                  ))}
                </div>
              </div>

              <div className="rosterTableWrap">
                {filteredWorkers.length === 0 ? (
                  <div className="rosterEmpty">
                    ยังไม่มีชาวบ้านในความชำนาญนี้ — ทุกคนทำได้ทุกงาน และจะเก่งขึ้นตามงานที่ทำบ่อย
                  </div>
                ) : (
                  <table className="rosterTable isVillagerTable">
                    <thead>
                      <tr>
                        {vth('id', '#', 'เรียงตามลำดับชาวบ้าน', 'asc', 'rtNum rtColId')}
                        {vth('name', 'ชาวบ้าน', 'เรียงตามชื่อชาวบ้าน', 'asc', 'rtName rtColName')}
                        {vth('spec', 'ความชำนาญ', 'เรียงตามความชำนาญ', 'asc', 'rtLn rtColLn')}
                        {vth('energy', 'กำลังกาย', 'เรียงตามกำลังกายคงเหลือ', 'desc', 'rtHp rtColHp')}
                        {vth('status', 'สถานะ', 'เรียงตามสถานะงาน', 'asc', 'rtCenter rtColSt')}
                        <th className="rtCenter rtColAct" title="สั่งพักหรือกลับไปทำงาน">
                          <span className="rtSortBtn">สั่งงาน</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredWorkers.map((w) => {
                        const energyColor =
                          w.fat.energyPct <= 25
                            ? '#ff7a68'
                            : w.fat.energyPct <= 55
                            ? '#ffd068'
                            : '#55d86a';

                        return (
                          <tr
                            key={w.vsIdx}
                            className="rtRow"
                            onClick={() => onSelectVillager(w.vsIdx, category)}
                          >
                            <td className="rtNum rtMuted rtColId">{w.id}</td>
                            <td className="rtName rtColName">
                              <span
                                className="rtNameCell"
                                title={`${w.meta.name} · ${w.ws.traitIcon} ${w.ws.trait} · ${w.meta.activity}`}
                              >
                                <span className="rtGradeDot">
                                  {getVillagerFaceEmoji(w.v.profile, w.meta.name)}
                                </span>
                                <span className="rtNameText" style={{ color: w.specInfo.color }}>
                                  {w.meta.name}
                                </span>
                              </span>
                            </td>
                            <td
                              className="rtLn rtColLn"
                              title={`${w.specInfo.fullName} · ${w.ws.traitIcon} ${w.ws.trait}`}
                            >
                              <span>
                                {w.specInfo.icon}{' '}
                                {w.specId === 'novice' ? 'ทุกงาน' : `${w.specInfo.name} ${w.specRank.title}`}
                              </span>
                              <span className="rtPh">{w.ws.traitIcon}</span>
                            </td>
                            <td className="rtHp rtColHp" title={`กำลังกาย ${Math.round(w.fat.stam)}/${Math.round(w.fat.maxSt)}`}>
                              <div className="rtHpTxt">{w.fat.energyPct}%</div>
                              <div className="rtMiniBar hp">
                                <i style={{ width: `${w.fat.energyPct}%`, background: energyColor }} />
                              </div>
                            </td>
                            <td className="rtCenter rtColSt" title={w.meta.activity}>
                              <span
                                className={`rtStBadge${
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
                            <td
                              className="rtCenter rtColAct"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                className={`btn sm rtActBtn${w.fat.isManualRest ? '' : ' sec'}`}
                                title={w.fat.isManualRest ? 'สั่งกลับไปทำงาน' : 'สั่งพักผ่อน'}
                                onClick={() => {
                                  engine.toggleVillagerRest(w.vsIdx);
                                  onRefresh();
                                }}
                              >
                                {w.fat.isManualRest ? '▶️ ลุย' : '💤 พัก'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </section>
          )}
        </div>

        <div className="cardFoot">
          {category !== 'villagers' && (
            <>
              <button
                type="button"
                className="btn sec sm"
                disabled={el.length === 0}
                title="สวมใส่อาวุธและชุดที่ดีที่สุดจากคลังให้ศิษย์ทุกคนทันที"
                onClick={() => {
                  engine.autoEquipAll();
                  onRefresh();
                }}
              >
                ⚡ จัดชุดทั้งสำนัก
              </button>
              <button type="button" className="btn sm" onClick={onOpenRecruit}>
                🎲 สุ่มรับศิษย์ ({engine.sect.q > 0 ? `ฟรี ${engine.sect.q}` : `${el.length}/${engine.world.eliteCap}`})
              </button>
            </>
          )}
          {category !== 'disciples' && (
            <button type="button" className="btn sec sm" onClick={onOpenBuildings}>
              🏗️ ตึกสำนัก
            </button>
          )}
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
  onOpenRoster: () => void;
  onClose: () => void;
  onRefresh: () => void;
}

const RECRUIT_FOCUS_OPTIONS: { id: RecruitFocus; icon: string; label: string; hint: string }[] = [
  { id: 'any', icon: '✨', label: 'ทั่วไป', hint: 'สุ่มทุกสายเท่ากัน' },
  { id: 'atk', icon: '⚔️', label: 'สายโจมตี', hint: 'เน้น ATK · เพลิงสุริยัน · กระบี่/ธาตุ' },
  { id: 'tank', icon: '🛡️', label: 'สายอึด', hint: 'เน้น HP/DEF · ศิลาอมตะ · กายา/ค่ายกล' },
  { id: 'spd', icon: '⚡', label: 'คล่อง/ปราณ', hint: 'เน้น SPD/ปราณ · อัสนีบาต/โชคลาภ · โอสถ' },
];

export function RecruitModal({
  engine,
  onSelectDisciple,
  onOpenRoster,
  onClose,
  onRefresh,
}: RecruitModalProps) {
  const [hiredMap, setHiredMap] = useState<Record<string, number>>({});
  const [rollAnimKey, setRollAnimKey] = useState(0);

  const board = engine.getRecruitBoard();
  const elCount = engine.sect.el_().length;
  const cap = engine.world.eliteCap;
  const isFull = elCount >= cap;
  const qCount = engine.sect.q;
  const freePicks = board.freePicks || 0;
  const pity = Math.min(10, Math.max(0, board.pity || 0));
  const pityLeft = Math.max(1, 10 - pity);

  const allHired = board.pool.length > 0 && board.pool.every((c) => c.hired);
  const allLocked = board.pool.length > 0 && board.pool.every((c) => !c.hired && c.locked);
  const unlockedCount = board.pool.filter((c) => c.hired || !c.locked).length;
  const activeFocusMeta = RECRUIT_FOCUS_OPTIONS.find((f) => f.id === board.focus) || RECRUIT_FOCUS_OPTIONS[0];

  const handleRefresh = (mode: 'free' | 'coin' | 'ess') => {
    const res = engine.refreshRecruitBoard(mode);
    if (res && res.rolled.length > 0) {
      setRollAnimKey((k) => k + 1);
      onRefresh();
    }
  };

  const handleHire = (candidateId: string) => {
    const res = engine.hireRecruitCandidate(candidateId);
    if (res) {
      setHiredMap((prev) => ({ ...prev, [candidateId]: res.vsIdx }));
      onRefresh();
    }
  };

  const handleToggleLock = (candidateId: string) => {
    engine.toggleRecruitLock(candidateId);
    onRefresh();
  };

  const handleSetFocus = (focus: RecruitFocus) => {
    engine.setRecruitFocus(focus);
    onRefresh();
  };

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardCompact cardRecruit" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead">
          <h2>📜 ลานคัดเลือกศิษย์เข้าสำนัก</h2>
          <div className="cardSubMeta">
            ศิษย์เอก <b>{elCount}/{cap}</b> · 🪙 <b>{Math.floor(engine.gems).toLocaleString('en')}</b> · 🔮{' '}
            <b>{Math.floor(engine.sect.st.es)}</b> · คิวฟรี <b>{qCount}</b>
            {freePicks > 0 && (
              <span className="recruitFreeTag"> · 🎁 รับฟรี {freePicks} คน</span>
            )}
          </div>
        </div>

        <div className="cardBody">
          <div className="recruitTopBar">
            <div className="recruitFocusBlock">
              <div className="recruitMiniLabel">
                <span>🏷️ ป้ายประกาศเน้นสาย</span>
                <span className="recruitMiniHint">{activeFocusMeta.hint}</span>
              </div>
              <div className="recruitFocusRow">
                {RECRUIT_FOCUS_OPTIONS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`recruitFocusBtn${board.focus === f.id ? ' on' : ''}`}
                    onClick={() => handleSetFocus(f.id)}
                  >
                    {f.icon} {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="recruitPityBlock">
              <div className="recruitMiniLabel">
                <span>✨ การันตี 🟡 กายาเซียนจุติ</span>
                <b style={{ color: pity >= 8 ? '#ffd23a' : '#f3dfb8' }}>
                  {pity}/10 {pity >= 9 ? '(รอบหน้าการันตี!)' : `(อีก ${pityLeft})`}
                </b>
              </div>
              <div className="recruitPityTrack">
                <div className="recruitPityFill" style={{ width: `${(pity / 10) * 100}%` }} />
              </div>
            </div>
          </div>

          <div className="recruitPoolGrid" key={rollAnimKey}>
            {board.pool.map((cand) => {
              const d = cand.d;
              const stats = effStats(d);
              const rIdx = d.r || 0;
              const rMeta = RT[rIdx];
              const rc = RH[rIdx];
              const cpVal = engine.sect.cp(d);
              const payment = engine.getRecruitHireCost(cand);
              const canAfford =
                payment.type !== 'coin' || engine.gems >= payment.cost;
              const hiredVsIdx = hiredMap[cand.id];

              return (
                <div
                  key={cand.id}
                  className={`recruitCandCard r${rIdx}${cand.locked ? ' isLocked' : ''}${cand.hired ? ' isHired' : ''}${
                    cand.premium ? ' isPrem' : ''
                  }`}
                  style={{ '--rc': rc } as CSSProperties}
                >
                  <div className="recruitCandHead">
                    <div className="recruitCandTitle">
                      <span className="recruitCandName" style={{ color: rc }}>
                        {rMeta.i} {d.name}
                      </span>
                      <span className="recruitCandRank" style={{ color: rc }}>
                        [{rMeta.n}]
                      </span>
                    </div>
                    {!cand.hired && (
                      <button
                        type="button"
                        className={`recruitLockBtn${cand.locked ? ' on' : ''}`}
                        title={cand.locked ? 'ปลดล็อกผู้สมัคร' : 'ล็อกเก็บไว้ไม่ให้หายตอนสุ่มชุดใหม่'}
                        onClick={() => handleToggleLock(cand.id)}
                      >
                        {cand.locked ? '🔒' : '🔓'}
                      </button>
                    )}
                  </div>

                  <div className="recruitCandMeta">
                    <div className="recruitCandLineage">
                      {d.ln >= 0 ? (
                        <span style={{ color: '#ffe28a' }}>
                          {LN[d.ln].i} {LN[d.ln].n} (ตื่นสาย!)
                        </span>
                      ) : (
                        <span style={{ color: '#cfc4ae' }}>👤 รอปลุกสาย Lv.10</span>
                      )}
                      <span className="recruitCandCp">⚔️ {cpVal}</span>
                    </div>
                    <div className="recruitCandPhys">
                      {d.p != null ? `${PI[d.p]} ${PH[d.p]}` : ''}
                      {rMeta.t ? ` · ${rMeta.t}` : ''}
                    </div>
                    <div className="recruitCandDesc">
                      {d.ln >= 0
                        ? `⚡ ติดตัว: ${LINEAGE_KITS[d.ln].passive.name}`
                        : d.p != null
                        ? PHD[d.p]
                        : ''}
                    </div>
                  </div>

                  <div className="recruitStatGrid">
                    <div>
                      <span>❤️ HP</span>
                      <b>{Math.round(stats[0])}</b>
                    </div>
                    <div>
                      <span>⚔️ ATK</span>
                      <b>{Math.round(stats[1])}</b>
                    </div>
                    <div>
                      <span>🛡️ DEF</span>
                      <b>{Math.round(stats[2])}</b>
                    </div>
                    <div>
                      <span>⚡ SPD</span>
                      <b>{Math.round(stats[3])}</b>
                    </div>
                    <div>
                      <span>🔮 ปราณ</span>
                      <b>{Math.round(stats[4])}</b>
                    </div>
                    <div>
                      <span>🏹 ค่ายกล</span>
                      <b>{Math.round(stats[5])}</b>
                    </div>
                  </div>

                  <div className="recruitCandFoot">
                    {cand.hired ? (
                      <div className="recruitHiredRow">
                        <span className="recruitHiredBadge">✅ รับเข้าสำนักแล้ว</span>
                        {hiredVsIdx != null && (
                          <button
                            type="button"
                            className="btn sm"
                            style={{ margin: 0, padding: '3px 8px' }}
                            onClick={() => onSelectDisciple(hiredVsIdx)}
                          >
                            🪪 ดูข้อมูล
                          </button>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        className={`recruitHireBtn${
                          payment.type === 'freePick'
                            ? ' isFree'
                            : payment.type === 'queue'
                            ? ' isQueue'
                            : ''
                        }`}
                        disabled={isFull || !canAfford}
                        onClick={() => handleHire(cand.id)}
                      >
                        {isFull
                          ? `🏠 ศิษย์เต็ม (${elCount}/${cap})`
                          : payment.type === 'freePick'
                          ? '🎁 รับเข้าสำนัก (ฟรี!)'
                          : payment.type === 'queue'
                          ? '📜 รับเข้าสำนัก (1 คิวฟรี)'
                          : `🪙 รับเข้าสำนัก (${payment.cost} 🪙)`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="cardSection recruitRollSection">
            <div className="cardSecHead">
              <span>🎲 เรียกผู้สมัครชุดใหม่</span>
              <span className="cardSecMeta">
                {allLocked
                  ? '🔒 ล็อกครบทั้ง 3 ช่องแล้ว'
                  : unlockedCount < 3
                  ? `จะสุ่มใหม่ ${unlockedCount} ช่อง (เก็บช่อง 🔒 ไว้)`
                  : 'สุ่มใหม่ทั้ง 3 ช่อง'}
              </span>
            </div>
            <div className="gachaPullRow" style={{ marginBottom: 0 }}>
              {allHired && (
                <button
                  type="button"
                  className="gachaBtn isFreeRefill"
                  onClick={() => handleRefresh('free')}
                >
                  <span>📜 เรียกชุดใหม่</span>
                  <small>ฟรี! (รับครบชุดแล้ว)</small>
                </button>
              )}
              <button
                type="button"
                className="gachaBtn"
                disabled={allLocked || engine.gems < 40}
                style={allLocked || engine.gems < 40 ? { opacity: 0.45, cursor: 'not-allowed' } : undefined}
                onClick={() => handleRefresh('coin')}
              >
                <span>🎲 สุ่มชุดใหม่</span>
                <small>40 🪙 · +1 การันตี</small>
              </button>
              <button
                type="button"
                className="gachaBtn prem"
                disabled={allLocked || engine.sect.st.es < 4}
                style={allLocked || engine.sect.st.es < 4 ? { opacity: 0.45, cursor: 'not-allowed' } : undefined}
                onClick={() => handleRefresh('ess')}
              >
                <span>🔮 คัดเลือกชั้นยอด</span>
                <small>4 🔮 · การันตี 🔵+ · แถมรับฟรี 1 คน · +2 การันตี</small>
              </button>
            </div>
            {isFull && (
              <div style={{ fontSize: 11, color: '#ffb399', marginTop: 5 }}>
                ⚠️ ศิษย์เอกเต็มความจุ ({elCount}/{cap}) — กด 🔒 ล็อกผู้สมัครที่ถูกใจเก็บไว้ก่อน แล้วค่อยอัปเกรดเรือนพักศิษย์ได้ครับ
              </div>
            )}
          </div>
        </div>

        <div className="cardFoot">
          <button type="button" className="btn sm" onClick={onOpenRoster}>
            📜 ทำเนียบศิษย์ ({elCount}/{cap})
          </button>
          <button type="button" className="btn sec sm" onClick={onClose}>
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
}

type DiscipleCardTab = 'stats' | 'skills' | 'gear';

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
  const [tab, setTab] = useState<DiscipleCardTab>('stats');
  const [inspectSlot, setInspectSlot] = useState<GearSlot>('weapon');
  const [inspectSkillIdx, setInspectSkillIdx] = useState<number>(0);
  const [bagPage, setBagPage] = useState<number>(0);
  const [selectedBagId, setSelectedBagId] = useState<string | null>(null);

  const v = engine.world.vs[vsIdx];
  if (v && !v.wk && !v.sx) {
    engine.sect.ensureDiscipleInitialized(v, vsIdx);
  }
  const d = v?.sx;
  if (!v || !d) return null;

  const r = RT[d.r || 0];
  const rc = RH[d.r || 0];
  const stats = effStats(d);
  const bonus = gearBonus(d);
  const lnInfo = d.ln < 0 ? '👤 รอปลุก Lv.10' : `${LN[d.ln].i} ${LN[d.ln].n}`;
  const cost = engine.sect.pc(d);
  const needLv = CP[d.t] ?? 1e9;
  const isMaxTier = d.t >= 4;
  const lvReady = !isMaxTier && d.lv >= needLv;
  const canPill = lvReady && engine.gems >= cost;
  const canAsc = engine.sect.st.es >= 10 && d.t >= 2;
  const statLabels = ['❤️ พลังชีวิต', '⚔️ โจมตี', '🛡️ ป้องกัน', '⚡ ความเร็ว', '🔮 ปราณ', '🏹 ค่ายกล'];

  const inspectedItem = d.eq?.[inspectSlot] ?? null;
  const eqCount = GEAR_SLOTS.filter((sl) => !!d.eq?.[sl]).length;
  const bagForSlot = (engine.sect.st.eqInv || [])
    .filter((it) => it.slot === inspectSlot)
    .slice()
    .sort((a, b) => {
      const aOk = canEquipGear(d, a).ok ? 1 : 0;
      const bOk = canEquipGear(d, b).ok ? 1 : 0;
      if (aOk !== bOk) return bOk - aOk;
      return gearScore(b) - gearScore(a);
    });
  const bagTotalPages = Math.max(1, Math.ceil(bagForSlot.length / BAG_PAGE_SIZE));
  const safeBagPage = Math.min(bagPage, bagTotalPages - 1);
  const pagedBag = bagForSlot.slice(safeBagPage * BAG_PAGE_SIZE, (safeBagPage + 1) * BAG_PAGE_SIZE);
  const selectedBagItem = pagedBag.find((it) => it.id === selectedBagId) ?? pagedBag[0] ?? null;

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
  const selectedSkill = skills[inspectSkillIdx] || skills[0];
  const selectedUnlocked = isSkillUnlocked(inspectSkillIdx);

  const shortGrades = ['ทั่วไป', 'หัวไว', 'อัจฉริยะ', 'เซียนจุติ'];
  const shortGrade = shortGrades[d.r || 0] || r.n;

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady cardDetail" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead">
          <div className="detailHeadTop">
            <h2 style={{ margin: 0 }}>
              🪪 {d.name || `ศิษย์ #${engine.sect.eid(v)}`}{' '}
              <span style={{ fontSize: 11, opacity: 0.72 }}>#{engine.sect.eid(v)}</span>
            </h2>
            <div className="detailHeadBadges">
              <span className="detailRoleBadge isDisciple">🌟 ศิษย์เอก</span>
              <span className="detailCpPill">⚔️ CP {engine.sect.cp(d).toLocaleString('en')}</span>
            </div>
          </div>

          <div className="dhd">
            <span className="drb" style={{ color: rc }} title={r.n}>
              {r.i} {shortGrade}
            </span>
            <span className="drb" style={{ color: '#ffe8a3' }}>
              Lv.{d.lv} {TN[d.t]}
            </span>
            <span className="drb" style={{ color: d.ln < 0 ? '#d8c9a8' : '#9be8ff' }}>
              {lnInfo}
            </span>
            {d.p != null && (
              <span className="drb" style={{ color: '#ffd26a' }}>
                {PI[d.p]} {PH[d.p]}
              </span>
            )}
          </div>

          <div className="detailVitals">
            <div className="vitalBarBox">
              <div className="vitalBarTop">
                <span>❤️ HP</span>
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
                <span>📘 EXP</span>
                <b>
                  {isMaxTier
                    ? 'ขั้นสูงสุด'
                    : lvReady
                    ? `พร้อมทะลวง (${TN[d.t + 1] || 'ถัดไป'})`
                    : `${Math.floor(d.ex)}/${xpMax}`}
                </b>
              </div>
              <div className="vitalTrack xp">
                <i style={{ width: `${xpPct}%` }} />
              </div>
            </div>
          </div>

          <div className="cardActivity">📍 {actorMeta.activity}</div>

          {actorMeta.progress && (
            <div className="actTimerBox">
              <div className="actTimerHead">
                <span>⏱️ {actorMeta.progress.label}</span>
                <span>
                  {actorMeta.progress.pct}%
                  {actorMeta.progress.remSec != null && actorMeta.progress.remSec > 0
                    ? ` · เหลือ ${Math.max(1, Math.ceil(actorMeta.progress.remSec))} วิ`
                    : ''}
                </span>
              </div>
              <div className="actTimerTrack">
                <div
                  className="actTimerFill"
                  style={{
                    width: `${Math.max(3, Math.min(100, actorMeta.progress.pct))}%`,
                    background: actorMeta.progress.color,
                  }}
                />
              </div>
            </div>
          )}

          <div className="tabs detailTabs" role="tablist" aria-label="หมวดข้อมูลศิษย์">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'stats'}
              className={tab === 'stats' ? 'on' : ''}
              onClick={() => setTab('stats')}
            >
              📊 ค่าพลัง
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'skills'}
              className={tab === 'skills' ? 'on' : ''}
              onClick={() => setTab('skills')}
            >
              ⚡ ทักษะ ({unlockedSkillCount}/5)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'gear'}
              className={tab === 'gear' ? 'on' : ''}
              onClick={() => setTab('gear')}
            >
              🎒 ยุทธภัณฑ์ ({eqCount}/5)
            </button>
          </div>
        </div>

        <div className="cardBody detailCardBody">
          {tab === 'stats' && (
            <>
              <div className="cardSection">
                <div className="cardSecHead">
                  <span>⚔️ ค่าพลังต่อสู้</span>
                  <span className="cardSecMeta">รวมโบนัสจากยุทธภัณฑ์แล้ว</span>
                </div>
                <div className="sg" style={{ margin: 0 }}>
                  {statLabels.map((lbl, idx) => (
                    <div key={lbl}>
                      <span>{lbl}</span>
                      <b>
                        {Math.round(stats[idx]).toLocaleString('en')}
                        {bonus[idx] > 0 && (
                          <small style={{ color: '#7ff08f', marginLeft: 2 }}>(+{bonus[idx]})</small>
                        )}
                      </b>
                    </div>
                  ))}
                </div>
              </div>

              <div className="cardSection">
                <div className="cardSecHead">
                  <span>✨ คุณสมบัติประจำตัว</span>
                  <span className="cardSecMeta">{r.i} {r.n}</span>
                </div>
                <div className="traitPairGrid">
                  <div className="traitBox">
                    <span className="kvKey">✨ พรสวรรค์</span>
                    <span className="traitVal">{r.t || 'ไม่มีโบนัสพิเศษ'}</span>
                  </div>
                  <div className="traitBox">
                    <span className="kvKey">
                      {d.p != null ? `${PI[d.p]} กายา${PH[d.p]}` : '🧬 กายาพิเศษ'}
                    </span>
                    <span className="traitVal">{d.p != null ? PHD[d.p] : 'ไม่มีกายาพิเศษ'}</span>
                  </div>
                </div>
                <div className="kvRow" style={{ marginTop: 4 }}>
                  <span className="kvKey">🔮 สายพลัง</span>
                  <span className="kvVal">{LND[d.ln]}</span>
                </div>
                <button
                  type="button"
                  className="detailWeaponJump"
                  onClick={() => {
                    setInspectSlot('weapon');
                    setBagPage(0);
                    setTab('gear');
                  }}
                >
                  <span>
                    ⚔️ อาวุธที่สวม:{' '}
                    <b style={{ color: d.eq?.weapon ? GEAR_RARITY_COLOR[d.eq.weapon.rarity] : '#cbb68a' }}>
                      {d.eq?.weapon ? `${d.eq.weapon.icon} ${d.eq.weapon.name}` : 'ยังไม่สวม (ใช้ของพื้นฐาน)'}
                    </b>
                  </span>
                  <span className="detailWeaponJumpTag">เปลี่ยนอาวุธ ▸</span>
                </button>
              </div>
            </>
          )}

          {tab === 'skills' && (
            <>
              <div className="cardSection">
                <div className="cardSecHead">
                  <span>⚡ กระบวนท่าประจำสาย</span>
                  <span className="cardSecMeta" style={{ color: '#b8f5c8' }}>
                    ปลดล็อค {unlockedSkillCount}/5
                  </span>
                </div>
                <div className="skillGrid" style={{ margin: 0 }}>
                  {skills.map((sk, idx) => {
                    const unlocked = isSkillUnlocked(idx);
                    const activeCd = idx > 0 && v.skCds ? Math.ceil(v.skCds[idx - 1] || 0) : 0;
                    const isSel = inspectSkillIdx === idx;
                    const isUlt = sk.slot === 'ult';
                    return (
                      <button
                        key={sk.slot}
                        type="button"
                        className={`skillSlot${unlocked ? ' on' : ' locked'}${isSel ? ' isSel' : ''}${isUlt ? ' isUlt' : ''}`}
                        onClick={() => setInspectSkillIdx(idx)}
                      >
                        <span className="skTop">
                          <span>
                            {sk.slot === 'passive' ? 'ติดตัว' : sk.slot === 'ult' ? 'อันติ' : `สกิล ${sk.badge}`}
                          </span>
                          <span>
                            {!unlocked
                              ? `🔒Lv.${sk.unlockLv}`
                              : activeCd > 0
                              ? `⏳${activeCd}วิ`
                              : sk.cd > 0
                              ? `✓ ${sk.cd}วิ`
                              : '✓ ใช้ได้'}
                          </span>
                        </span>
                        <span className="skMid">
                          <span className="skIc">{sk.icon}</span>
                          <span className="skNm">{sk.name}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="cardSection">
                <div className="cardSecHead">
                  <span>
                    {selectedSkill.icon} {selectedSkill.name}
                  </span>
                  <span className="cardSecMeta">
                    {selectedSkill.slot === 'passive'
                      ? 'ทักษะติดตัว'
                      : selectedSkill.slot === 'ult'
                      ? `อัลติ · คูลดาวน์ ${selectedSkill.cd} วิ`
                      : `ทักษะ ${selectedSkill.badge} · คูลดาวน์ ${selectedSkill.cd} วิ`}
                  </span>
                </div>
                <div style={{ fontSize: 10.5, color: selectedUnlocked ? '#9ff2af' : '#f0b284', marginBottom: 3, textAlign: 'left' }}>
                  {selectedUnlocked
                    ? '✓ พร้อมใช้งานในการต่อสู้และฝึกฝน'
                    : d.ln < 0
                    ? `🔒 ตื่นสายพลัง Lv.10 + ถึง Lv.${selectedSkill.unlockLv} เพื่อปลดล็อค`
                    : `🔒 ปลดล็อคเมื่อศิษย์ถึง Lv.${selectedSkill.unlockLv}`}
                </div>
                <div className="skInspDesc" style={{ textAlign: 'left', fontSize: 11 }}>
                  {selectedSkill.desc}
                </div>
              </div>
            </>
          )}

          {tab === 'gear' && (
            <>
              <div className="cardSection">
                <div className="cardSecHead">
                  <span>🎒 ช่องสวมใส่ (5 ช่อง)</span>
                  <button
                    type="button"
                    className="btn sm"
                    style={{ margin: 0, padding: '2px 9px', fontSize: 10.5 }}
                    onClick={() => {
                      engine.autoEquip(vsIdx);
                      onRefresh();
                    }}
                  >
                    ⚡ ใส่ชุดที่ดีที่สุด
                  </button>
                </div>

                <div className="eqGrid" style={{ margin: '2px 0 5px' }}>
                  {GEAR_SLOTS.map((sl) => {
                    const it = d.eq?.[sl];
                    const bc = it ? GEAR_RARITY_COLOR[it.rarity] : '#7a5620';
                    const isSel = inspectSlot === sl;
                    return (
                      <div
                        key={sl}
                        className={`eqSlot${isSel ? ' isSel' : ''}`}
                        style={{ borderColor: bc }}
                        onClick={() => {
                          setInspectSlot(sl);
                          setBagPage(0);
                          setSelectedBagId(null);
                        }}
                      >
                        <span className="eqIc">{it ? it.icon : GEAR_SLOT_ICON[sl]}</span>
                        <span className="eqNm" style={{ color: it ? bc : '#cbb68a' }}>
                          {it ? it.name : sl === 'weapon' ? 'อาวุธ' : GEAR_SLOT_LABEL[sl]}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div
                  className="eqInspectBox"
                  style={{
                    marginBottom: 0,
                    borderColor: inspectedItem ? GEAR_RARITY_COLOR[inspectedItem.rarity] : undefined,
                  }}
                >
                  {inspectedItem ? (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <b
                          style={{
                            color: GEAR_RARITY_COLOR[inspectedItem.rarity],
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {inspectedItem.icon} {inspectedItem.name} [{GEAR_RARITY_NAME[inspectedItem.rarity]}]
                        </b>
                        <button
                          type="button"
                          className="btn sec sm"
                          style={{ margin: 0, padding: '2px 8px', fontSize: 10, flexShrink: 0 }}
                          onClick={() => {
                            engine.unequipGear(vsIdx, inspectSlot);
                            onRefresh();
                          }}
                        >
                          ถอดออก
                        </button>
                      </div>
                      <div style={{ color: '#fff3c4', marginTop: 1, fontSize: 10 }}>
                        {formatGearStats(inspectedItem.stats)}
                      </div>
                    </>
                  ) : (
                    <div style={{ textAlign: 'center', opacity: 0.78, fontSize: 10.5 }}>
                      ช่อง {GEAR_SLOT_ICON[inspectSlot]} {GEAR_SLOT_LABEL[inspectSlot]} ยังว่าง — เลือกใส่จากคลังด้านล่างได้เลย
                    </div>
                  )}
                </div>
              </div>

              <div className="cardSection">
                <div className="cardSecHead">
                  <span>
                    📦 คลัง{GEAR_SLOT_LABEL[inspectSlot]} ({bagForSlot.length})
                  </span>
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
                      onClick={() => onOpenGearPicker(inspectSlot)}
                    >
                      🎲 หอสุ่ม
                    </button>
                  </div>
                </div>
                {bagForSlot.length === 0 ? (
                  <div style={{ fontSize: 10.5, opacity: 0.78, textAlign: 'center', padding: '6px 4px' }}>
                    ยังไม่มี{GEAR_SLOT_SHORT[inspectSlot]}ในคลัง — กดปุ่ม &quot;🎲 หอสุ่ม&quot; เพื่อสุ่มยุทธภัณฑ์เพิ่ม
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
                        const rc = GEAR_RARITY_COLOR[it.rarity];
                        const score = gearScore(it);
                        const curScore = inspectedItem ? gearScore(inspectedItem) : 0;
                        const isUp = check.ok && score > curScore;
                        const isSel = selectedBagItem?.id === it.id;
                        const itemEl = it.element ? FORGE_ELEMENT_MAP[it.element] : null;
                        const reqLn = it.slot === 'weapon' && it.ln != null ? LN[it.ln] : null;

                        return (
                          <button
                            key={it.id}
                            type="button"
                            className={`vaultSlot isMini rarity-${it.rarity}${isSel ? ' isSelected' : ''}${
                              !check.ok ? ' isLocked' : ''
                            }`}
                            style={{ '--rar-color': rc } as CSSProperties}
                            title={`${it.name} · พลัง ${score}`}
                            onClick={() => setSelectedBagId(it.id)}
                          >
                            <div className="vaultSlotTop">
                              <span className="vaultSlotCorner">
                                {reqLn ? reqLn.i : itemEl ? itemEl.glyph : ''}
                              </span>
                              {!check.ok ? (
                                <span className="vaultSlotMark isLock">🔒</span>
                              ) : isUp ? (
                                <span className="vaultSlotMark isUp">▲</span>
                              ) : null}
                            </div>
                            <span className="vaultSlotIcon" aria-hidden="true">
                              {it.icon}
                            </span>
                            <div className="vaultSlotFoot">
                              <span className="vaultSlotName" style={{ color: rc }}>
                                {it.name}
                              </span>
                              <span className="vaultSlotPower">⚡{score}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {selectedBagItem &&
                      (() => {
                        const selCheck = canEquipGear(d, selectedBagItem);
                        const selRc = GEAR_RARITY_COLOR[selectedBagItem.rarity];
                        const selScore = gearScore(selectedBagItem);
                        const curScore = inspectedItem ? gearScore(inspectedItem) : 0;
                        const diff = selScore - curScore;
                        const salvageVal = gearSalvageValue(selectedBagItem);

                        return (
                          <div
                            className="detailBagInspect"
                            style={{ '--rar-color': selRc } as CSSProperties}
                          >
                            <div className="detailBagHead">
                              <span className="detailBagTitle" style={{ color: selRc }}>
                                {selectedBagItem.icon} {selectedBagItem.name}
                              </span>
                              <span className="vaultInspectRar" style={{ color: selRc }}>
                                {GEAR_RARITY_NAME[selectedBagItem.rarity]} · พลัง {selScore}
                              </span>
                            </div>
                            <div className="detailBagStats">
                              {formatGearStats(selectedBagItem.stats)}
                            </div>
                            <div className="detailBagFoot">
                              <span
                                className={`forgeCmp ${
                                  !selCheck.ok
                                    ? 'isBlocked'
                                    : !inspectedItem || diff > 0
                                    ? 'isUp'
                                    : diff < 0
                                    ? 'isDown'
                                    : 'isMuted'
                                }`}
                              >
                                {!selCheck.ok
                                  ? `🔒 ${selCheck.reason}`
                                  : !inspectedItem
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
                                    engine.equipGear(vsIdx, selectedBagItem.id);
                                    onRefresh();
                                  }}
                                >
                                  {inspectedItem ? 'สลับใส่' : 'สวมใส่'}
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
            </>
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
    </div>
  );
}

interface BuildingsModalProps {
  engine: SkySectEngine;
  onClose: () => void;
  onRefresh: () => void;
}

const NB_ORDER = [35, 36, 37, 38, 39, 40];
const NB_META: Record<number, { n: string; d: string }> = {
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
                <span>🎲 สุ่มรับศิษย์</span>
                <small>{engine.sect.q > 0 ? `คิวฟรี ${engine.sect.q}` : 'เชิญศิษย์ใหม่'}</small>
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
