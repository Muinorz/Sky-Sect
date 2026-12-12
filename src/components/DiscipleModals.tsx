import { useEffect, useRef, useState, type CSSProperties } from 'react';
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
  canEquipGear,
  effStats,
  formatGearStats,
  gearBonus,
  gearSalvageValue,
  gearScore,
} from '../game/gear';
import { computeHpTickBg, type SkySectEngine } from '../game/engine';
import type { DiscipleData, GearSlot, RecruitFocus } from '../types/game';
import { CharacterPortrait, GearArtwork } from './SectArtwork';
import { getWorkerFatigueInfo } from './VillagerModals';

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
                  {el.length}/{engine.world.eliteCap} คน · ขั้น {engine.sect.tn}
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
                ยังไม่มีศิษย์เอกในสำนัก — กดปุ่มสุ่มรับศิษย์ด้านล่างได้เลย
              </div>
            ) : (
              sortedRows.map((row) => {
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
                  d.ln < 0 ? '👤รอปลุก' : `${LN[d.ln].i}${LN[d.ln].n.replace('สาย', '')}`;
                const phText = d.p != null ? `${PI[d.p]}` : '';
                const phTitle = d.p != null ? `กายา${PH[d.p]}` : '';

                return (
                  <div
                    key={`d-${vsIdx}`}
                    className="rosterRow isDisciple"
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
                    <div className="rrIdentity">
                      <div className="rrTop" title={`${rar.n} · ${d.name || `#${id}`}`}>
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
                        <span className="rrIdx">#{id}</span>
                        <span className="rrName" style={{ color: rc }}>
                          {d.name || `#${id}`}
                        </span>
                        <span className="rrTag">Lv.{d.lv}</span>
                      </div>
                      <div
                        className="rrSub"
                        title={`${TN[d.t]} · ${d.ln < 0 ? 'ยังไม่ตื่นสาย' : LN[d.ln].n}${
                          phTitle ? ` · ${phTitle}` : ''
                        }`}
                      >
                        <span className="rrTier">{TN[d.t]}</span>
                        <span className="rrSep">·</span>
                        <span className="rrLineage">
                          {lnText}
                          {phText ? ` ${phText}` : ''}
                        </span>
                      </div>
                    </div>

                    <div className="rrMain">
                      <div className="rrStatLine">
                        <span className="rrCp" title={`พลังรบ ${cp.toLocaleString('en')}`}>
                          ⚔️{cp.toLocaleString('en')}
                        </span>
                        <span className="rrStat" title={`พลังชีวิต ${curHp}/${maxHp}`}>
                          ❤️{fmtCompact(curHp)}/{fmtCompact(maxHp)}
                        </span>
                        <span className="rrStat" title={`โจมตี ${Math.round(stats[1])}`}>
                          ⚔️{fmtCompact(stats[1])}
                        </span>
                        <span className="rrStat" title={`ป้องกัน ${Math.round(stats[2])}`}>
                          🛡️{fmtCompact(stats[2])}
                        </span>
                      </div>
                      <div className="rrSubLine">
                        <span className="rrStat" title={`ความเร็ว ${Math.round(stats[3])}`}>
                          ⚡{fmtCompact(stats[3])}
                        </span>
                        <span className="rrStat" title={`พลังปราณ ${Math.round(stats[4])}`}>
                          🔮{fmtCompact(stats[4])}
                        </span>
                        <span className="rrStat" title={`ค่ายกล ${Math.round(stats[5])}`}>
                          🏹{fmtCompact(stats[5])}
                        </span>
                        <span className="rrGearStrip" title={`ยุทธภัณฑ์ ${eqCnt}/5 ชิ้น`}>
                          {GEAR_SLOTS.map((sl) => {
                            const it = d.eq?.[sl];
                            return (
                              <span
                                key={sl}
                                className={`rrEqSlot${it ? ' on' : ''}`}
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
                          <span className="rrEqCnt">{eqCnt}/5</span>
                        </span>
                        <span className="rrXpBar" title={`EXP ${Math.round(xpPct)}%`}>
                          <i style={{ width: `${xpPct}%` }} />
                        </span>
                      </div>
                    </div>

                    <div className="rrActions">
                      <span
                        className={`rtStBadge rrStatus${
                          d.ko ? ' isKo' : d.st === 'raid' ? ' isRaid' : d.st === 'heal' ? ' isHeal' : ''
                        }`}
                      >
                        {stLabel}
                        {hasBuff ? '✨' : ''}
                      </span>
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
                          onClick={(e) => {
                            e.stopPropagation();
                            engine.pillDisciple(vsIdx);
                            onRefresh();
                          }}
                        >
                          {lvReady ? `💊 ${cost}🪙` : `Lv.${needLv}`}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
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
              sortedWorkers.map((w) => {
                const energyColor =
                  w.fat.energyPct <= 25
                    ? '#ff7a68'
                    : w.fat.energyPct <= 55
                    ? '#ffd068'
                    : '#55d86a';

                return (
                  <div
                    key={`w-${w.vsIdx}`}
                    className="rosterRow isVillager"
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
                    <div className="rrIdentity">
                      <div
                        className="rrTop"
                        title={`${w.meta.name} · ${w.ws.traitIcon} ${w.ws.trait}`}
                      >
                        <span className="rrPortrait" style={{ borderColor: w.specInfo.color }}>
                          <CharacterPortrait
                            kind="villager"
                            villager={w.v}
                            villagerIdx={w.vsIdx}
                            accentColor={w.specInfo.color}
                            alt={w.meta.name}
                          />
                        </span>
                        <span className="rrIdx">#{w.id}</span>
                        <span className="rrName" style={{ color: w.specInfo.color }}>
                          {w.meta.name}
                        </span>
                        <span className="rrTag">
                          {w.specId === 'novice' ? 'ทั่วไป' : w.specRank.title}
                        </span>
                      </div>
                      <div
                        className="rrSub"
                        title={`${w.specInfo.fullName} · ${w.ws.traitIcon} ${w.ws.trait}`}
                      >
                        <span className="rrTier">
                          {w.specInfo.icon} {w.specId === 'novice' ? 'ทุกงาน' : w.specInfo.name}
                        </span>
                        <span className="rrSep">·</span>
                        <span className="rrLineage">
                          {w.ws.traitIcon} {w.ws.trait}
                        </span>
                      </div>
                    </div>

                    <div className="rrMain">
                      <div
                        className="rrStatLine"
                        title={`กำลังกาย ${Math.round(w.fat.stam)}/${Math.round(w.fat.maxSt)}`}
                      >
                        <span className="rrStamLbl">⚡ กำลังกาย</span>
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
                      <div className="rrSubLine" title={w.meta.activity}>
                        <span className="rrActivity">🔨 {w.meta.activity}</span>
                        <span className="rrProfBadge">
                          {w.specId === 'novice' ? 'ฝึกได้ทุกสาย' : `ชำนาญ Lv.${w.specLv + 1}`}
                        </span>
                      </div>
                    </div>

                    <div
                      className="rrActions"
                      onClick={(e) => e.stopPropagation()}
                    >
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
                    </div>
                  </div>
                );
              })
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
            🎲 สุ่มรับศิษย์ ({engine.sect.q > 0 ? `ฟรี ${engine.sect.q}` : `${el.length}/${engine.world.eliteCap}`})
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
  const [showRates, setShowRates] = useState(false);
  const [summonMode, setSummonMode] = useState<'free' | 'coin' | 'ess' | null>(null);
  const summonTimerRef = useRef<number | null>(null);
  const pendingModeRef = useRef<'free' | 'coin' | 'ess' | null>(null);

  useEffect(() => {
    return () => {
      if (summonTimerRef.current != null) {
        window.clearTimeout(summonTimerRef.current);
      }
    };
  }, []);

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
  const isSummoning = summonMode != null;

  const finalizeRefresh = (mode: 'free' | 'coin' | 'ess') => {
    if (summonTimerRef.current != null) {
      window.clearTimeout(summonTimerRef.current);
      summonTimerRef.current = null;
    }
    pendingModeRef.current = null;
    setSummonMode(null);
    const res = engine.refreshRecruitBoard(mode);
    if (res && res.rolled.length > 0) {
      setRollAnimKey((k) => k + 1);
      onRefresh();
    }
  };

  const handleRefresh = (mode: 'free' | 'coin' | 'ess') => {
    if (isSummoning || allLocked) return;
    if (mode === 'coin' && engine.gems < 40) return;
    if (mode === 'ess' && engine.sect.st.es < 4) return;
    pendingModeRef.current = mode;
    setSummonMode(mode);
    summonTimerRef.current = window.setTimeout(() => {
      finalizeRefresh(mode);
    }, 390);
  };

  const skipSummonAnimation = () => {
    if (!isSummoning || !pendingModeRef.current) return;
    finalizeRefresh(pendingModeRef.current);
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

          <div
            className={`recruitPoolGrid${isSummoning ? ' isSummoning' : ''}`}
            key={rollAnimKey}
            onClick={isSummoning ? skipSummonAnimation : undefined}
            title={isSummoning ? 'แตะเพื่อเปิดรายชื่อทันที' : undefined}
          >
            {board.pool.map((cand, candIdx) => {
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
              const willReroll = isSummoning && (!cand.locked || cand.hired);
              const didUnfurl = rollAnimKey > 0 && !cand.locked && !isSummoning;

              return (
                <div
                  key={cand.id}
                  className={`recruitCandCard r${rIdx}${cand.locked ? ' isLocked' : ''}${
                    cand.hired ? ' isHired' : ''
                  }${cand.premium ? ' isPrem' : ''}${didUnfurl ? ' isUnfurl' : ''}${
                    willReroll ? ' isChanneling' : isSummoning && cand.locked ? ' isLockedHold' : ''
                  }`}
                  style={
                    {
                      '--rc': rc,
                      animationDelay: didUnfurl ? `${candIdx * 105}ms` : undefined,
                    } as CSSProperties
                  }
                >
                  {willReroll && (
                    <div
                      className={`recruitSealOverlay${summonMode === 'ess' ? ' isEss' : ''}`}
                      aria-hidden="true"
                    >
                      <svg viewBox="0 0 100 100" className="recruitSealSvg">
                        <circle
                          cx="50"
                          cy="50"
                          r="40"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeDasharray="6 4"
                          className="recruitSealOuter"
                        />
                        <polygon
                          points="50,14 75,25 86,50 75,75 50,86 25,75 14,50 25,25"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.2"
                          className="recruitSealInner"
                        />
                        <circle cx="50" cy="50" r="14" fill="currentColor" fillOpacity="0.18" />
                        <text x="50" y="55" textAnchor="middle" fontSize="16" fill="currentColor">
                          {summonMode === 'ess' ? '🔮' : '📜'}
                        </text>
                      </svg>
                      <span>{summonMode === 'ess' ? 'เบิกฟ้าชั้นยอด...' : 'คลี่คัมภีร์ศิษย์...'}</span>
                    </div>
                  )}
                  <div className="recruitCandHead">
                    <div className="recruitCandTitle">
                      <span className="recruitCandThumb" style={{ borderColor: rc }}>
                        <CharacterPortrait
                          kind="disciple"
                          disciple={d}
                          vsIdx={hiredVsIdx}
                          ln={d.ln}
                          accentColor={rc}
                          alt={d.name || 'ศิษย์ใหม่'}
                        />
                      </span>
                      <span className="recruitCandName" style={{ color: rc }}>
                        {d.name}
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
              <div className="recruitHeadRight">
                <span className="cardSecMeta">
                  {allLocked
                    ? '🔒 ล็อกครบทั้ง 3 ช่องแล้ว'
                    : unlockedCount < 3
                    ? `จะสุ่มใหม่ ${unlockedCount} ช่อง (เก็บช่อง 🔒 ไว้)`
                    : 'สุ่มใหม่ทั้ง 3 ช่อง'}
                </span>
                <button
                  type="button"
                  className={`forgeClearBtn${showRates ? ' isAccent' : ''}`}
                  onClick={() => setShowRates((v) => !v)}
                >
                  {showRates ? 'ซ่อนเรตสุ่ม' : '📊 ดูเรต & สายศิษย์'}
                </button>
              </div>
            </div>
            {showRates && (
              <div className="recruitRatesPanel">
                <div className="recruitRatesText">
                  <div>
                    <b>สุ่มปกติ (40 🪙):</b> สามัญ <b>46%</b> (ตื่นสาย 12%) · ยอดเยี่ยม <b>31%</b> (24%) · อัจฉริยะ <b>17%</b> (48%) · เซียนจุติ <b>6%</b> (78%)
                  </div>
                  <div>
                    <b>คัดเลือกชั้นยอด (4 🔮):</b> ช่องเด่น <b>อัจฉริยะ 72% / เซียนจุติ 28%</b> · อีก 2 ช่อง <b>ยอดเยี่ยม 52% / อัจฉริยะ 34% / เซียนจุติ 14%</b> · ครบ 10 การันตี <b>เซียนจุติ 100%</b>
                  </div>
                </div>
                <div className="recruitLnStrip">
                  {LN.map((ln, idx) => (
                    <div key={ln.n} className="recruitLnMini">
                      <span className="recruitLnPortrait">
                        <CharacterPortrait
                          kind="disciple"
                          disciple={{
                            lv: 10,
                            ex: 0,
                            t: 2,
                            ln: idx,
                            s: [40, 4, 2, 3, 3, 2],
                            hp: 40,
                            st: 'home',
                            isl: -1,
                          }}
                          ln={idx}
                          alt={ln.n}
                        />
                      </span>
                      <b>
                        {ln.i} {ln.n.replace('สาย', '')}
                      </b>
                      <span>20% เมื่อตื่นสาย</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="gachaPullRow" style={{ marginBottom: 0 }}>
              {allHired && (
                <button
                  type="button"
                  className="gachaBtn isFreeRefill"
                  disabled={isSummoning}
                  onClick={() => handleRefresh('free')}
                >
                  <span>📜 เรียกชุดใหม่</span>
                  <small>ฟรี! (รับครบชุดแล้ว)</small>
                </button>
              )}
              <button
                type="button"
                className="gachaBtn"
                disabled={isSummoning || allLocked || engine.gems < 40}
                style={
                  isSummoning || allLocked || engine.gems < 40
                    ? { opacity: 0.45, cursor: 'not-allowed' }
                    : undefined
                }
                onClick={() => handleRefresh('coin')}
              >
                <span>🎲 สุ่มชุดใหม่</span>
                <small>40 🪙 · +1 การันตี</small>
              </button>
              <button
                type="button"
                className="gachaBtn prem"
                disabled={isSummoning || allLocked || engine.sect.st.es < 4}
                style={
                  isSummoning || allLocked || engine.sect.st.es < 4
                    ? { opacity: 0.45, cursor: 'not-allowed' }
                    : undefined
                }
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
  const [gearPickerSlot, setGearPickerSlot] = useState<GearSlot | null>(null);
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
  const canAsc = engine.sect.st.es >= 10 && d.t >= 2;
  const fullStatLabels = ['❤️ พลังชีวิต', '⚔️ โจมตี', '🛡️ ป้องกัน', '⚡ ความเร็ว', '🔮 ปราณ', '🏹 ค่ายกล'];

  const activeGearSlot: GearSlot = gearPickerSlot ?? 'weapon';
  const inspectedItem = d.eq?.[activeGearSlot] ?? null;
  const eqCount = GEAR_SLOTS.filter((sl) => !!d.eq?.[sl]).length;
  const totalGearScore = GEAR_SLOTS.reduce((sum, sl) => {
    const it = d.eq?.[sl];
    return sum + (it ? gearScore(it) : 0);
  }, 0);
  const invAll = engine.sect.st.eqInv || [];

  const bagForSlot = invAll
    .filter((it) => it.slot === activeGearSlot)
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
                  <span>📜 ข้อมูลเฉพาะตัว &amp; พรสวรรค์</span>
                  <span className="cardSecMeta" style={{ color: rc }}>
                    {r.i} {r.n}
                  </span>
                </div>
                <div className="profileTraitList">
                  <div className="profileTraitItem">
                    <div className="profileTraitTitle" style={{ color: rc }}>
                      ✨ พรสวรรค์ ({r.i} {r.n})
                    </div>
                    <div className="profileTraitDesc">
                      {r.t || 'ระดับทั่วไป — สามารถฝึกฝน เก็บเลเวล ทะลวงขั้น และสวมยุทธภัณฑ์เพิ่มพลังได้'}
                    </div>
                  </div>
                  <div className="profileTraitItem">
                    <div className="profileTraitTitle" style={{ color: d.p != null ? '#ffd26a' : '#cbb68a' }}>
                      {d.p != null ? `${PI[d.p]} กายา${PH[d.p]}` : '🧬 กายาปกติ'}
                    </div>
                    <div className="profileTraitDesc">
                      {d.p != null ? PHD[d.p] : 'ไม่มีกายาพิเศษเฉพาะตัว'}
                    </div>
                  </div>
                  <div className="profileTraitItem">
                    <div className="profileTraitTitle" style={{ color: d.ln >= 0 ? '#9be8ff' : '#d8c9a8' }}>
                      🔮 สายพลัง ({lnInfo})
                    </div>
                    <div className="profileTraitDesc">{LND[d.ln]}</div>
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
                    🎒 ยุทธภัณฑ์ ({eqCount}/5 · ⚡{totalGearScore})
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <button
                      type="button"
                      className="btn sm"
                      style={{ margin: 0, padding: '1px 7px', fontSize: 9.5 }}
                      onClick={() => {
                        engine.autoEquip(vsIdx);
                        onRefresh();
                      }}
                    >
                      ⚡ ใส่ดีสุด
                    </button>
                    <button
                      type="button"
                      className="btn sec sm"
                      style={{ margin: 0, padding: '1px 7px', fontSize: 9.5 }}
                      onClick={() => onOpenGearPicker(activeGearSlot)}
                    >
                      🎲 หอสุ่ม
                    </button>
                  </div>
                </div>

                <div className="profileGearList">
                  {GEAR_SLOTS.map((sl) => {
                    const it = d.eq?.[sl];
                    const bc = it ? GEAR_RARITY_COLOR[it.rarity] : '#7a5620';
                    const curScore = it ? gearScore(it) : 0;
                    const slotItems = invAll.filter((bagIt) => bagIt.slot === sl);
                    const hasUpgrade = slotItems.some(
                      (bagIt) => canEquipGear(d, bagIt).ok && gearScore(bagIt) > curScore
                    );

                    return (
                      <div key={sl} className="profileGearRow" style={{ borderColor: it ? bc : undefined }}>
                        <GearArtwork
                          item={it}
                          slot={sl}
                          ln={d.ln}
                          className="isProfileRow"
                          muted={!it}
                        />
                        <div className="profileGearInfo">
                          <div className="profileGearTop">
                            <span className="profileGearSlotLbl">{GEAR_SLOT_SHORT[sl]}:</span>
                            <b style={{ color: it ? bc : '#a8946e' }}>
                              {it ? it.name : `ว่าง (ในคลัง ${slotItems.length})`}
                            </b>
                            {it && (
                              <span className="profileGearRar" style={{ color: bc }}>
                                [{GEAR_RARITY_NAME[it.rarity]}]
                              </span>
                            )}
                          </div>
                          <div className="profileGearStats">
                            {it
                              ? formatGearStats(it.stats)
                              : sl === 'weapon'
                              ? `ใส่อาวุธตรงสาย${d.ln >= 0 ? LN[d.ln].n.replace('สาย', '') : 'พลัง'}`
                              : 'เกราะใส่ร่วมกันได้ทุกสาย'}
                          </div>
                        </div>
                        <button
                          type="button"
                          className={`btn sm profileGearBtn${hasUpgrade ? ' isUp' : it ? ' sec' : ''}`}
                          onClick={() => {
                            setBagPage(0);
                            setSelectedBagId(null);
                            setGearPickerSlot(sl);
                          }}
                        >
                          {hasUpgrade ? '▲ เปลี่ยน' : it ? 'เปลี่ยน' : 'สวมใส่'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Bag Picker Overlay when clicking สวมใส่ / เปลี่ยน on any gear row */}
          {gearPickerSlot && (
            <div className="detailInspectBackdrop" onClick={() => setGearPickerSlot(null)}>
              <div className="detailInspectSheet" onClick={(e) => e.stopPropagation()}>
                <div className="detailInspectHead">
                  <b>
                    {GEAR_SLOT_ICON[activeGearSlot]} เลือกสวม{GEAR_SLOT_LABEL[activeGearSlot]}
                  </b>
                  <button
                    type="button"
                    className="btn sec sm detailInspectClose"
                    onClick={() => setGearPickerSlot(null)}
                  >
                    ✕ ปิด
                  </button>
                </div>

                <div className="detailInspectTabs">
                  {GEAR_SLOTS.map((sl) => (
                    <button
                      key={sl}
                      type="button"
                      className={activeGearSlot === sl ? 'on' : ''}
                      onClick={() => {
                        setBagPage(0);
                        setSelectedBagId(null);
                        setGearPickerSlot(sl);
                      }}
                    >
                      {GEAR_SLOT_ICON[sl]} {GEAR_SLOT_SHORT[sl]}
                    </button>
                  ))}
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
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                          <GearArtwork item={inspectedItem} slot={activeGearSlot} ln={d.ln} className="isInspectSm" />
                          <b
                            style={{
                              color: GEAR_RARITY_COLOR[inspectedItem.rarity],
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {inspectedItem.name} [{GEAR_RARITY_NAME[inspectedItem.rarity]}]
                          </b>
                        </div>
                        <button
                          type="button"
                          className="btn sec sm"
                          style={{ margin: 0, padding: '2px 8px', fontSize: 10, flexShrink: 0 }}
                          onClick={() => {
                            engine.unequipGear(vsIdx, activeGearSlot);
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
                      ช่อง {GEAR_SLOT_ICON[activeGearSlot]} {GEAR_SLOT_LABEL[activeGearSlot]} ยังว่าง
                    </div>
                  )}
                </div>

                <div className="cardSecHead" style={{ marginBottom: 0, borderBottom: 0, paddingBottom: 0 }}>
                  <span>📦 ในคลัง ({bagForSlot.length})</span>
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
                      onClick={() => onOpenGearPicker(activeGearSlot)}
                    >
                      🎲 หอสุ่ม
                    </button>
                  </div>
                </div>

                {bagForSlot.length === 0 ? (
                  <div style={{ fontSize: 10.5, opacity: 0.78, textAlign: 'center', padding: '6px 4px' }}>
                    ยังไม่มี{GEAR_SLOT_SHORT[activeGearSlot]}ในคลัง — กดปุ่ม &quot;🎲 หอสุ่ม&quot; เพื่อสุ่มเพิ่ม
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
                        const rc2 = GEAR_RARITY_COLOR[it.rarity];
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
                            style={{ '--rar-color': rc2 } as CSSProperties}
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
                            <div className="vaultSlotIcon" aria-hidden="true">
                              <GearArtwork item={it} slot={it.slot} className="isMiniSlot" />
                            </div>
                            <div className="vaultSlotFoot">
                              <span className="vaultSlotName" style={{ color: rc2 }}>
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
                                {GEAR_RARITY_NAME[selectedBagItem.rarity]} · พลัง {selScore}
                              </span>
                            </div>
                            <div className="detailBagStats">{formatGearStats(selectedBagItem.stats)}</div>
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
