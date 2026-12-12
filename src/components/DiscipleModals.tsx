import { useState } from 'react';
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
  getLineageSkills,
} from '../game/constants';
import {
  GEAR_RARITY_COLOR,
  GEAR_RARITY_NAME,
  GEAR_SLOTS,
  GEAR_SLOT_ICON,
  GEAR_SLOT_LABEL,
  canEquipGear,
  effStats,
  formatGearStats,
  gearBonus,
  gearScore,
} from '../game/gear';
import type { SkySectEngine } from '../game/engine';
import type { DiscipleData, GearSlot } from '../types/game';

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

type RosterGroupTab = 'overview' | 'stats' | 'gearPill';

const ROSTER_GROUPS: { id: RosterGroupTab; label: string; desc: string }[] = [
  { id: 'overview', label: '📋 ภาพรวม', desc: 'เกรด ขั้น เลเวล สายพลัง สถานะ และพลังรบ' },
  { id: 'stats', label: '⚔️ ค่าพลัง', desc: 'HP, ATK, DEF, SPD, ปราณ และค่ายกล' },
  { id: 'gearPill', label: '🎒 อุปกรณ์ & ทะลวง', desc: 'ยุทธภัณฑ์ที่สวมใส่ และปุ่มทะลวงขั้น' },
];

const ROSTER_PAGE_SIZE = 10;

interface RosterModalProps {
  engine: SkySectEngine;
  onSelectDisciple: (vsIdx: number) => void;
  onOpenRecruit: () => void;
  onClose: () => void;
  onRefresh: () => void;
}

export function RosterModal({
  engine,
  onSelectDisciple,
  onOpenRecruit,
  onClose,
  onRefresh,
}: RosterModalProps) {
  const [groupTab, setGroupTab] = useState<RosterGroupTab>('overview');
  const [sortKey, setSortKey] = useState<RosterSortKey>('cp');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(0);
  const el = engine.sect.el_();

  const toggleSort = (key: RosterSortKey, defaultDir: 'asc' | 'desc' = 'desc') => {
    setPage(0);
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir(defaultDir);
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

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / ROSTER_PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pagedRows = sortedRows.slice(safePage * ROSTER_PAGE_SIZE, (safePage + 1) * ROSTER_PAGE_SIZE);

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

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady cardRoster" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead">
          <div className="detailHeadTop">
            <h2 style={{ margin: 0 }}>
              📜 ทำเนียบศิษย์ ({el.length}/{engine.world.eliteCap})
            </h2>
            <span className="detailCpPill">⚔️ {engine.sect.sectCP().toLocaleString('en')}</span>
          </div>
          <div className="cardSubMeta">
            ทะลวงขั้น: <b>{engine.sect.tn}</b> · 🔮 <b>{Math.floor(engine.sect.st.es)}</b>
            {engine.sect.eqMul() > 1 && ` · ⚡ ×${engine.sect.eqMul().toFixed(1)}`}
            <span className="rosterSortHint"> · แตะหัวข้อเพื่อเรียง · แตะแถวเพื่อดูการ์ด</span>
          </div>
          <div className="tabs rosterTabs" role="tablist" aria-label="กลุ่มข้อมูลตารางศิษย์">
            {ROSTER_GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                role="tab"
                aria-selected={groupTab === g.id}
                className={groupTab === g.id ? 'on' : ''}
                title={g.desc}
                onClick={() => setGroupTab(g.id)}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>

        <div className="cardBody rosterCardBody">
          <div className="rosterTableWrap">
            {el.length === 0 ? (
              <div className="rosterEmpty">
                ยังไม่มีศิษย์เอกในสำนัก — กดปุ่มสุ่มรับศิษย์ด้านล่างได้เลย!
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
                  {pagedRows.map((row) => {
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
                    const lnText = d.ln < 0 ? '👤รอปลุก' : `${LN[d.ln].i}${LN[d.ln].n.replace('สาย', '')}`;
                    const phText = d.p != null ? `${PI[d.p]}` : '';
                    const phTitle = d.p != null ? `กายา${PH[d.p]}` : '';

                    return (
                      <tr key={vsIdx} className="rtRow" onClick={() => onSelectDisciple(vsIdx)}>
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
                                <b>Lv.{d.lv}</b> <span className="rtTierInline">{TN[d.t]}</span>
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
                                <b>Lv.{d.lv}</b> <span className="rtTierInline">{TN[d.t]}</span>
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
                                      title={it ? `${GEAR_SLOT_LABEL[sl]}: ${it.name}` : `${GEAR_SLOT_LABEL[sl]}: ว่าง`}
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
        </div>

        <div className="cardFoot">
          {totalPages > 1 && (
            <div className="inlinePager">
              <button
                type="button"
                className="btn sec sm"
                disabled={safePage <= 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                ◀
              </button>
              <span>
                {safePage + 1}/{totalPages}
              </span>
              <button
                type="button"
                className="btn sec sm"
                disabled={safePage >= totalPages - 1}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              >
                ▶
              </button>
            </div>
          )}
          <button type="button" className="btn sm" onClick={onOpenRecruit}>
            🎲 สุ่มรับศิษย์ ({engine.sect.q > 0 ? `ฟรี ${engine.sect.q}` : `${el.length}/${engine.world.eliteCap}`})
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
  onOpenRoster: () => void;
  onClose: () => void;
  onRefresh: () => void;
}

export function RecruitModal({
  engine,
  onSelectDisciple,
  onOpenRoster,
  onClose,
  onRefresh,
}: RecruitModalProps) {
  const [lastRoll, setLastRoll] = useState<{ vsIdx: number; d: DiscipleData } | null>(null);
  const elCount = engine.sect.el_().length;
  const cap = engine.world.eliteCap;
  const isFull = elCount >= cap;
  const qCount = engine.sect.q;

  const doRecruit = (mode: 'queue' | 'coin' | 'ess') => {
    const res = engine.recruitDisciple(mode);
    if (res) {
      setLastRoll(res);
      onRefresh();
    }
  };

  const rolled = lastRoll?.d;
  const rolledStats = rolled ? effStats(rolled) : null;
  const rolledR = rolled ? RT[rolled.r || 0] : null;
  const rolledRc = rolled ? RH[rolled.r || 0] : '#fff6dc';

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardCompact" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead">
          <h2>📜 แท่นสุ่มรับศิษย์เข้าสำนัก</h2>
          <div className="cardSubMeta">
            ศิษย์เอก <b>{elCount}/{cap}</b> · 🪙 <b>{Math.floor(engine.gems).toLocaleString('en')}</b> · 🔮{' '}
            <b>{Math.floor(engine.sect.st.es)}</b> · คิวฟรี <b>{qCount}</b>
          </div>
        </div>

        <div className="cardBody">
          <div className="cardSection">
            <div className="cardSecHead">
              <span>✨ วิธีสุ่มรับศิษย์</span>
              <span className="cardSecMeta">ความจุ {elCount}/{cap} คน</span>
            </div>
            <div className="gachaPullRow" style={{ marginBottom: 0 }}>
              <button
                type="button"
                className="gachaBtn"
                disabled={isFull || qCount <= 0}
                style={isFull || qCount <= 0 ? { opacity: 0.45, cursor: 'not-allowed' } : undefined}
                onClick={() => doRecruit('queue')}
              >
                <span>📜 รับจากคิว</span>
                <small>{qCount > 0 ? `ฟรี (${qCount} คนรอ)` : 'ไม่มีคิวฟรี'}</small>
              </button>
              <button
                type="button"
                className="gachaBtn"
                disabled={isFull || engine.gems < 80}
                style={isFull || engine.gems < 80 ? { opacity: 0.45, cursor: 'not-allowed' } : undefined}
                onClick={() => doRecruit('coin')}
              >
                <span>🎲 สุ่มเชิญศิษย์</span>
                <small>80 🪙</small>
              </button>
              <button
                type="button"
                className="gachaBtn prem"
                disabled={isFull || engine.sect.st.es < 4}
                style={isFull || engine.sect.st.es < 4 ? { opacity: 0.45, cursor: 'not-allowed' } : undefined}
                onClick={() => doRecruit('ess')}
              >
                <span>🔮 คัดเลือกชั้นยอด</span>
                <small>4 🔮 (การันตี 🟢+)</small>
              </button>
            </div>
            {isFull && (
              <div style={{ fontSize: 11, color: '#ffb399', marginTop: 5 }}>
                ⚠️ ศิษย์เอกเต็มความจุ ({elCount}/{cap}) — อัปเกรดเรือนพักศิษย์หรือจุติเพื่อรับเพิ่ม
              </div>
            )}
          </div>

          <div className="recruitResultBox" style={rolled ? { borderColor: rolledRc } : undefined}>
            {rolled && rolledStats && rolledR ? (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                  <b style={{ color: rolledRc, fontSize: 13.5 }}>
                    {rolledR.i} {rolled.name} · [{rolledR.n}]
                  </b>
                  <button
                    type="button"
                    className="btn sm"
                    style={{ margin: 0 }}
                    onClick={() => lastRoll && onSelectDisciple(lastRoll.vsIdx)}
                  >
                    🪪 ดูข้อมูล
                  </button>
                </div>
                <div style={{ fontSize: 11, color: '#ffe28a', marginBottom: 3 }}>
                  {rolled.ln >= 0 ? `${LN[rolled.ln].i} ${LN[rolled.ln].n} (ตื่นสายแล้ว!)` : '👤 รอปลุกสาย Lv.10'} ·{' '}
                  {rolled.p != null ? `${PI[rolled.p]} ${PH[rolled.p]}` : ''} · ⚔️ <b>{engine.sect.cp(rolled)}</b>
                </div>
                <div style={{ fontSize: 10.5, color: '#e9d9b8', marginBottom: 4 }}>
                  {rolledR.t ? `✨ ${rolledR.t} · ` : ''}
                  {rolled.p != null ? PHD[rolled.p] : ''}
                </div>
                <div style={{ fontSize: 10, color: '#a8f0b8', marginBottom: 4 }}>
                  {rolled.ln >= 0
                    ? `⚡ ทักษะติดตัว: ${LINEAGE_KITS[rolled.ln].passive.name} · ปลดล็อคทักษะ 1/2/3/อันติ ที่ Lv.10/20/35/50`
                    : '⚡ ปลุกสายพลัง Lv.10 เพื่อรับทักษะติดตัว · ทักษะ 1 (Lv.10) · 2 (Lv.20) · 3 (Lv.35) · อันติ (Lv.50)'}
                </div>
                <div className="sg">
                  <div>
                    <span>❤️ HP</span>
                    <b>{Math.round(rolledStats[0])}</b>
                  </div>
                  <div>
                    <span>⚔️ ATK</span>
                    <b>{Math.round(rolledStats[1])}</b>
                  </div>
                  <div>
                    <span>🛡️ DEF</span>
                    <b>{Math.round(rolledStats[2])}</b>
                  </div>
                  <div>
                    <span>⚡ SPD</span>
                    <b>{Math.round(rolledStats[3])}</b>
                  </div>
                  <div>
                    <span>🔮 ปราณ</span>
                    <b>{Math.round(rolledStats[4])}</b>
                  </div>
                  <div>
                    <span>🏹 ค่ายกล</span>
                    <b>{Math.round(rolledStats[5])}</b>
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ textAlign: 'center', opacity: 0.9 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: '#ffe28a', marginBottom: 3 }}>
                  ✨ สุ่มพรสวรรค์ กายาพิเศษ และโอกาสตื่นสายพลังทันที
                </div>
                <div style={{ fontSize: 11, color: '#e8d7b6' }}>
                  ⚪ ทั่วไป 48% · 🟢 มีแวว 30% · 🔵 อัจฉริยะ 16% · 🟡 เทพเซียน 6%
                </div>
                <div style={{ fontSize: 10.5, color: '#b8f5c8', marginTop: 3 }}>
                  กดปุ่มด้านบนเพื่อสุ่มศิษย์และดูค่าพลังทันที
                </div>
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

const BAG_PAGE_SIZE = 4;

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
    .sort((a, b) => gearScore(b) - gearScore(a));
  const bagTotalPages = Math.max(1, Math.ceil(bagForSlot.length / BAG_PAGE_SIZE));
  const safeBagPage = Math.min(bagPage, bagTotalPages - 1);
  const pagedBag = bagForSlot.slice(safeBagPage * BAG_PAGE_SIZE, (safeBagPage + 1) * BAG_PAGE_SIZE);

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
            <span className="detailCpPill">⚔️ CP {engine.sect.cp(d).toLocaleString('en')}</span>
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
              <div className="vitalTrack hp">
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
                    ยังไม่มี{GEAR_SLOT_LABEL[inspectSlot]}ในคลัง — กดปุ่ม &quot;🎲 หอสุ่ม&quot; เพื่อสุ่มยุทธภัณฑ์เพิ่ม
                  </div>
                ) : (
                  <div className="inlineBagGrid">
                    {pagedBag.map((it) => {
                      const check = canEquipGear(d, it);
                      const rc = GEAR_RARITY_COLOR[it.rarity];
                      return (
                        <div key={it.id} className={`inlineBagItem${!check.ok ? ' locked' : ''}`}>
                          <div style={{ minWidth: 0 }}>
                            <div
                              style={{
                                fontSize: 10.5,
                                fontWeight: 700,
                                color: rc,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {it.icon} {it.name}
                            </div>
                            <div
                              style={{
                                fontSize: 9.5,
                                color: '#ead8b6',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {formatGearStats(it.stats)}
                              {!check.ok && check.reason ? ` · 🔒` : ''}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="btn sm"
                            style={{ margin: 0, padding: '2px 8px', fontSize: 10, flexShrink: 0 }}
                            disabled={!check.ok}
                            title={check.reason}
                            onClick={() => {
                              engine.equipGear(vsIdx, it.id);
                              onRefresh();
                            }}
                          >
                            ใส่
                          </button>
                        </div>
                      );
                    })}
                  </div>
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

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardCompact" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead">
          <h2>🏗 ตึกสำนัก</h2>
          <div className="cardSubMeta">
            คลังวัตถุดิบ: 🪙 <b>{Math.floor(engine.gems).toLocaleString('en')}</b> · 🦴 {engine.sect.hv('b')} · 🐺{' '}
            {engine.sect.hv('h')} · 💧 {engine.sect.hv('d')} · 🔮 {Math.floor(engine.sect.hv('e'))}
          </div>
        </div>

        <div className="cardBody">
          <div className="bldTargetBanner">
            <div className="bldTargetTop">
              <div className="bldTargetText">
                {activeBuild ? (
                  <>
                    <b>
                      🔨 กำลัง{activeBuild.upgrade ? 'อัปเกรด' : 'สร้าง'}: {activeBuild.title}
                    </b>
                    <span>
                      👷 {activeBuild.builderName} · คืบหน้า {activeBuild.pct}%
                    </span>
                  </>
                ) : nextPlan ? (
                  <>
                    <b>
                      📐 เป้าหมายถัดไป: {nextPlan.b ? 'อัปเกรด' : 'สร้าง'} {nextTitle}
                      {nextPlan.pinned ? ' 📌' : ''}
                    </b>
                    <span>
                      {autoBuild
                        ? nextPlan.ready
                          ? '✅ ทรัพยากรครบแล้ว กำลังส่งช่างไปดำเนินการ...'
                          : `⏳ สะสมทรัพยากร ${Math.round(nextPlan.readiness * 100)}% (ครบแล้วสร้างทันที)`
                        : '⏸️ ปิดก่อสร้างอัตโนมัติอยู่'}
                    </span>
                  </>
                ) : (
                  <b>🌿 กำลังตรวจหาเป้าหมายพัฒนาสำนักถัดไป...</b>
                )}
              </div>
              <div className="bldTargetActions">
                {pinnedType != null && (
                  <button
                    type="button"
                    className="btn sec sm"
                    onClick={() => {
                      engine.setBuildGoal(null);
                      onRefresh();
                    }}
                  >
                    🔄 เลือกอัตโนมัติ
                  </button>
                )}
                <button
                  type="button"
                  className={`btn sm${autoBuild ? '' : ' sec'}`}
                  onClick={() => {
                    engine.toggleAuto(2);
                    onRefresh();
                  }}
                >
                  {autoBuild ? '🤖 สร้างอัตโนมัติ: เปิด' : '⏸️ สร้างอัตโนมัติ: ปิด'}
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

          <div className="cardSection">
            <div className="cardSecHead">
              <span>🏛️ อาคารพัฒนาสำนัก (ทำทีละ 1 เป้าหมายอัตโนมัติ)</span>
              <span className="cardSecMeta">เลือกปักหมุดเป้าหมายถัดไปได้</span>
            </div>
            <div className="bldGrid">
              {NB_ORDER.map((t) => {
                const lv = engine.sect.BL(t);
                const o = engine.sect.nbCost(t, lv + 1);
                const canUp = engine.sect.nbCan(o);
                const isBuildingThis = activeBuild?.t === t;
                const isNextTarget = !isBuildingThis && nextPlan?.t === t;
                const isPinned = pinnedType === t;
                const mstr = o.m.map(([k, q]) => `${NBIC[k]} ${Math.floor(engine.sect.hv(k))}/${q}`).join(' · ');
                const meta = NB_META[t];
                return (
                  <div
                    key={t}
                    className="dcCompact"
                    style={{
                      cursor: 'default',
                      borderColor: isBuildingThis
                        ? '#ffd26a'
                        : isNextTarget
                          ? '#7fe896'
                          : canUp
                            ? 'rgba(127,232,150,0.5)'
                            : undefined,
                      background: isBuildingThis
                        ? 'rgba(110, 68, 22, 0.42)'
                        : isNextTarget
                          ? 'rgba(42, 86, 48, 0.32)'
                          : undefined,
                    }}
                  >
                    <div className="dcCompactTop">
                      <span className="dcCompactName" style={{ color: '#ffe8a3' }}>
                        {meta.n}
                      </span>
                      <span className="dcCompactSt">
                        {isBuildingThis
                          ? `🔨 ${activeBuild!.pct}%`
                          : isNextTarget
                            ? `🎯 เป้าหมาย${isPinned ? ' 📌' : ''}`
                            : `Lv.${lv}`}
                      </span>
                    </div>
                    <div className="dcCompactMeta">{meta.d}</div>
                    <div className="dcCompactMeta" style={{ color: canUp ? '#9ff2af' : '#ffe28a' }}>
                      {lv === 0 ? 'สร้าง ' : `อัป Lv.${lv + 1}: `}🪙 {o.c} · {mstr}
                    </div>
                    <div className="bldCardActions">
                      {isBuildingThis ? (
                        <div className="qbProg" style={{ flex: 1 }}>
                          <div className="qbProgFill isBuilding" style={{ width: `${Math.max(4, activeBuild!.pct)}%` }} />
                        </div>
                      ) : isPinned ? (
                        <button
                          type="button"
                          className="btn sec sm"
                          style={{ padding: '2px 7px', fontSize: 10 }}
                          onClick={() => {
                            engine.setBuildGoal(null);
                            onRefresh();
                          }}
                        >
                          📌 ปักหมุดอยู่ (กดเพื่อยกเลิก)
                        </button>
                      ) : !activeBuild && canUp ? (
                        <button
                          type="button"
                          className="btn sm"
                          style={{ padding: '2px 8px', fontSize: 10 }}
                          onClick={() => {
                            engine.startBuildNow(t);
                            onRefresh();
                          }}
                        >
                          ⚡ {lv === 0 ? 'สร้างเลย' : 'อัปเกรดเลย'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn sec sm"
                          style={{ padding: '2px 7px', fontSize: 10 }}
                          onClick={() => {
                            engine.setBuildGoal(t);
                            onRefresh();
                          }}
                        >
                          🎯 ตั้งเป็นเป้าหมายถัดไป
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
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

interface VillagerDetailModalProps {
  engine: SkySectEngine;
  vsIdx: number;
  onOpenBuildings: () => void;
  onClose: () => void;
}

export function VillagerDetailModal({ engine, vsIdx, onOpenBuildings, onClose }: VillagerDetailModalProps) {
  const v = engine.world.vs[vsIdx];
  if (!v) return null;
  const meta = engine.sect.getActorMeta(v);
  const workerCount = engine.world.vs.filter((q) => q.wk).length;
  const roleLabel =
    v.role === 0 ? '🌾 ชาวบ้านสายเพาะปลูก' : v.role === 1 ? '🔨 ช่างก่อสร้างสำนัก' : '🧺 ชาวบ้านสายเก็บเกี่ยว';
  const roleDesc =
    v.role === 0
      ? 'ดูแลแปลงผักสมุนไพร โรยปุ๋ยกระดูกอสูร และผลิตเสบียงให้สำนัก'
      : v.role === 1
      ? 'ก่อสร้างและอัปเกรดอาคารต่างๆ บนเกาะสำนักโดยอัตโนมัติ'
      : 'ตัดไม้ ขุดหิน และขนส่งทรัพยากรเข้าคลังเก็บเสบียงของสำนัก';
  const carryLabel = v.carry
    ? v.carry.t === 2
      ? '🌾 พืชผักสมุนไพร'
      : v.carry.t === 1
      ? '🪨 ศิลาปราณ'
      : '🪵 ไม้ทิพย์'
    : 'มือเปล่า (ไม่มีของที่ถือ)';

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardCompact" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead">
          <h2>
            {meta.icon} {meta.name}
          </h2>
          <div className="dhd">
            <span className="drb" style={{ color: meta.color }}>
              {roleLabel}
            </span>
            <span className="drb" style={{ color: '#e9d6b0' }}>
              👷 กำลังคน {workerCount}/{engine.world.workCap}
            </span>
          </div>
          <div className="cardActivity">📍 {meta.activity}</div>
        </div>

        <div className="cardBody">
          <div className="cardSection">
            <div className="cardSecHead">
              <span>📋 ภารกิจและคลังสำนัก</span>
            </div>
            <div className="kvList">
              <div className="kvRow">
                <span className="kvKey">🎒 สิ่งของที่ถือ</span>
                <span className="kvVal">{carryLabel}</span>
              </div>
              <div className="kvRow">
                <span className="kvKey">📦 คลังปัจจุบัน</span>
                <span className="kvVal">
                  🪵 {Math.floor(engine.world.wood)}/{engine.world.capR} · 🪨 {Math.floor(engine.world.stone)}/
                  {engine.world.capR} · 🌾 {Math.floor(engine.world.food)}
                </span>
              </div>
            </div>
          </div>

          <div className="cardSection">
            <div className="cardSecHead">
              <span>📌 หน้าที่ประจำสำนัก</span>
            </div>
            <div style={{ fontSize: 11.5, color: '#f4e4c4', textAlign: 'left', lineHeight: 1.4 }}>
              {roleDesc}
            </div>
          </div>
        </div>

        <div className="cardFoot">
          <button
            type="button"
            className="btn sec sm"
            onClick={() => {
              engine.viewDiscipleInScene(vsIdx);
              onClose();
            }}
          >
            👁️ ดูบนเกาะ
          </button>
          <button type="button" className="btn sm" onClick={onOpenBuildings}>
            🏗️ ดูตึกสำนัก
          </button>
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
  onOpenRoster: () => void;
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
            <span className="detailCpPill">⚔️ CP {engine.sect.sectCP().toLocaleString('en')}</span>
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
                <span className="kvKey">🎋 นำพาศิษย์</span>
                <span className="kvVal">เดินตรวจสำนัก ต้อนรับศิษย์ใหม่ และสั่งการรบข้ามหมู่เกาะอสูร</span>
              </div>
            </div>
          </div>

          <div className="cardSection">
            <div className="cardSecHead">
              <span>🧭 บัญชาการด่วน</span>
            </div>
            <div className="cmdGrid">
              <button type="button" className="cmdBtn" onClick={onOpenRoster}>
                <span>📜 ทำเนียบศิษย์</span>
                <small>{eliteCount}/{engine.world.eliteCap} คน</small>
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
