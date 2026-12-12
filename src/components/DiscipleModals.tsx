import { useEffect, useState, type CSSProperties } from 'react';
import {
  CP,
  LN,
  LND,
  NBIC,
  TH,
  TN,
  getLineageSkills,
} from '../game/constants';
import {
  GEAR_RARITY_COLOR,
  GEAR_RARITY_NAME,
  GEAR_SLOTS,
  GEAR_SLOT_ICON,
  GEAR_SLOT_LABEL,
  GEAR_SLOT_SHORT,
  canEquipGear,
  effStats,
  ensureDiscipleGear,
  formatGearStats,
  gearBonus,
  gearScore,
  getDiscipleAttackSpeed,
  getGearUpgradeCost,
  getWeaponCombatProfile,
} from '../game/gear';
import { computeHpTickBg, type SkySectEngine } from '../game/engine';
import type { GearSlot } from '../types/game';
import { CharacterPortrait, GearArtwork } from './SectArtwork';

type RosterSortKey = 'cp' | 'lv' | 'pill' | 'name' | 'id';

export type RosterCategory = 'all' | 'disciples';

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
  onOpenBuildings: () => void;
  onClose: () => void;
  onRefresh: () => void;
}

const DISCIPLE_TABLE_COLS = [
  { key: 'name', label: 'ศิษย์เอก', width: 112, align: 'left' },
  { key: 'lv', label: 'เลเวล', width: 56, align: 'center' },
  { key: 'tier', label: 'ขั้น', width: 88, align: 'center' },
  { key: 'ln', label: 'สายพลัง', width: 100, align: 'left' },
  { key: 'cp', label: 'พลังรบ (CP)', width: 96, align: 'right' },
  { key: 'hp', label: 'HP', width: 112, align: 'right' },
  { key: 'atk', label: 'ATK', width: 68, align: 'right' },
  { key: 'def', label: 'DEF', width: 68, align: 'right' },
  { key: 'spd', label: 'SPD', width: 64, align: 'right' },
  { key: 'qi', label: 'ปราณ', width: 68, align: 'right' },
  { key: 'arr', label: 'ค่ายกล', width: 68, align: 'right' },
  { key: 'gear', label: 'ชุด & อาวุธ', width: 140, align: 'center' },
  { key: 'xp', label: 'EXP', width: 90, align: 'center' },
  { key: 'status', label: 'สถานะ', width: 92, align: 'center' },
  { key: 'pill', label: 'ทะลวงขั้น', width: 100, align: 'center' },
] as const;

const DISCIPLE_TABLE_WIDTH = DISCIPLE_TABLE_COLS.reduce((sum, c) => sum + c.width, 0);

export function RosterModal({
  engine,
  onSelectDisciple,
  onOpenBuildings,
  onClose,
  onRefresh,
}: RosterModalProps) {
  const [sortKey, setSortKey] = useState<RosterSortKey>('cp');
  const [, setTick] = useState(0);

  // Keep disciple status & activity live while Roster is open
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
      : d.ln === 5
      ? '⚒️บำรุง'
      : d.ln < 0
      ? '🔨ช่วยงาน'
      : '🏠ฝึก';
    const hasBuff = !!(d.dao || d.bf || (d.jb && d.jb > 0));
    const pillScore = isMaxTier ? -2 : canPill ? 2e9 - cost : lvReady ? 1e9 - cost : d.lv / Math.max(1, needLv);
    const meta = engine.sect.getActorMeta(v);
    const atkSpd = getDiscipleAttackSpeed(d);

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
      activity: meta.activity,
      atkSpd,
    };
  });

  const awakenedCount = rows.filter((r) => r.d.ln >= 0).length;
  const stewardCount = rows.filter((r) => r.d.ln === 5).length;
  const apprenticeCount = rows.filter((r) => r.d.ln < 0).length;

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

  const pillAffordableCount = rows.filter((r) => r.canPill).length;
  const pillLvReadyCount = rows.filter((r) => r.lvReady).length;

  const elCap = engine.world.eliteCap;
  const qCount = engine.sect.q;
  const discipleCost = qCount > 0 ? 0 : 30;
  const isElFull = el.length >= elCap || el.length >= engine.world.totalPopCap;
  const canAffordDisciple = engine.gems >= discipleCost;

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady cardRoster" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead rosterHead">
          <div className="rosterHeadRow">
            <div className="rosterHeadTitleWrap">
              <h2>👥 ทำเนียบศิษย์</h2>
              <div className="rosterHeadStats">
                <span>
                  🌟 <b>{el.length}/{elCap}</b>
                </span>
                <span className="rosterHeadCp">⚔️ {engine.sect.sectCP().toLocaleString('en')}</span>
                <span>🪙 {Math.floor(engine.gems).toLocaleString('en')}</span>
                <span>🔮 {Math.floor(engine.sect.st.es)}</span>
              </div>
            </div>
            <button
              type="button"
              className={`btn sm rosterRecruitBtn${qCount > 0 ? ' isFree' : ''}`}
              disabled={isElFull || !canAffordDisciple}
              title="Lv.1–9 ช่วยงานสำนักควบคู่ฝึกวิชา · Lv.10 ปลุก 1 ใน 6 สาย"
              onClick={() => {
                const res = engine.recruitDirectDisciple();
                if (res) onRefresh();
              }}
            >
              {isElFull
                ? `🏠 เต็ม ${el.length}/${elCap}`
                : qCount > 0
                ? `🎁 รับศิษย์ฟรี (${qCount})`
                : `🌟 รับศิษย์ (${discipleCost}🪙)`}
            </button>
          </div>

          <div className="rosterToolbar">
            <div className="rosterSummaryLine" title="Lv.1–9 ช่วยงานสำนักควบคู่ฝึกวิชา · Lv.10 ปลุก 1 ใน 6 สาย (สายช่างช่วยสร้างไวขึ้น)">
              <span>⚔️ ปลุกสาย {awakenedCount}</span>
              <span>·</span>
              <span>🔧 ช่าง {stewardCount}</span>
              <span>·</span>
              <span>🔨 ฝึกหัด {apprenticeCount}</span>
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
        </div>

        <div className="cardBody rosterCardBody">
          {sortedRows.length === 0 ? (
            <div className="rosterEmpty">
              ยังไม่มีศิษย์เอกในสำนัก — กดปุ่มรับศิษย์ด้านบนได้เลย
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
                      <th
                        key={col.key}
                        className={`is-${col.align}${col.key === 'name' ? ' is-sticky-name' : ''}`}
                      >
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
                    const tc = TH[Math.min(4, d.t || 0)] || TH[0];
                    const lnText =
                      d.ln < 0
                        ? '👤 รอ Lv.10'
                        : `${LN[d.ln].i} ${LN[d.ln].n.replace('สาย', '')}`;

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
                        <td
                          className="is-left is-sticky-name"
                          title={`#${id} · ${TN[d.t] || 'ศิษย์ฝึกหัด'} · ${d.name || `#${id}`}`}
                        >
                          <div className="rtPersonCell">
                            <span className="rrPortrait" style={{ borderColor: tc }}>
                              <CharacterPortrait
                                kind="disciple"
                                disciple={d}
                                vsIdx={vsIdx}
                                ln={d.ln}
                                accentColor={tc}
                                alt={d.name || `#${id}`}
                              />
                            </span>
                            <span className="rrIdx">#{id}</span>
                            <span className="rrName" style={{ color: tc }}>
                              {d.name || `#${id}`}
                            </span>
                          </div>
                        </td>
                        <td className="is-center">
                          <span className="rrTag">Lv.{d.lv}</span>
                        </td>
                        <td className="is-center">
                          <span className="rrTier" style={{ color: tc }}>{TN[d.t]}</span>
                        </td>
                        <td
                          className="is-left"
                          title={d.ln < 0 ? 'ปลุกสายพลังอัตโนมัติเมื่อถึง Lv.10' : LN[d.ln].n}
                        >
                          <span className="rrCellText">{lnText}</span>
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
                        <td
                          className="is-right"
                          title={`ความเร็ว ${Math.round(stats[3])} · ความเร็วโจมตี ${row.atkSpd.hitsPerSec.toFixed(2)} ครั้ง/วิ (${row.atkSpd.tierLabel} ×${row.atkSpd.speedMul.toFixed(2)})`}
                        >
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
                        <td className="is-center" title={row.activity}>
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
            className="btn sm"
            disabled={el.length === 0}
            title="ใช้วัตถุดิบและเหรียญที่มีอัปเกรดชุดเกราะและอาวุธให้ศิษย์ทุกคนอัตโนมัติ"
            onClick={() => {
              engine.autoUpgradeAllGear();
              onRefresh();
            }}
          >
            🔨 อัปเกรดชุดทั้งสำนัก
          </button>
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

interface DiscipleDetailModalProps {
  engine: SkySectEngine;
  vsIdx: number;
  onBackToRoster: () => void;
  onOpenGearPicker: (slot: GearSlot) => void;
  onClose: () => void;
  onRefresh: () => void;
}

export function DiscipleDetailModal({
  engine,
  vsIdx,
  onBackToRoster,
  onOpenGearPicker,
  onClose,
  onRefresh,
}: DiscipleDetailModalProps) {

  const v = engine.world.vs[vsIdx];
  if (v && !v.sx) {
    engine.sect.ensureDiscipleInitialized(v, vsIdx);
  }
  const d = v?.sx;
  if (!v || !d) return null;

  ensureDiscipleGear(d);

  const tc = TH[Math.min(4, d.t || 0)] || TH[0];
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
  const atkSpeed = getDiscipleAttackSpeed(d);
  const totalGearScore = GEAR_SLOTS.reduce((sum, sl) => {
    const it = d.eq?.[sl];
    return sum + (it ? gearScore(it) : 0);
  }, 0);
  const invAll = st.eqInv || [];

  const bagWeapons = invAll.filter((it) => it.slot === 'weapon');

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
    : d.ln === 5
    ? '⚒️ บำรุง & พร้อมรบ'
    : d.ln < 0
    ? '🔨 ช่วยงาน & ฝึกฝน'
    : '🏠 ฝึกในสำนัก';
  const stStatusClass = d.ko ? 'isKo' : d.st === 'raid' ? 'isRaid' : d.st === 'heal' ? 'isHeal' : '';
  const totalBonusSum = bonus.reduce((s, x) => s + (x || 0), 0);
  const stewardTeamCount = engine.sect.el_().filter((q) => q.sx && q.sx.ln === 5).length;
  const sectBuildBonusPct = Math.max(0, Math.round((engine.sect.crf() - 1) * 100));

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardCompact cardDetail isProfile" onClick={(e) => e.stopPropagation()}>
        {/* Profile Header Banner */}
        <div className="cardHead profileHead">
          <div className="profileTopRow">
            <div className="profileIdentLeft">
              <div className="profileAvatar" style={{ '--rc': tc } as CSSProperties}>
                <CharacterPortrait
                  kind="disciple"
                  disciple={d}
                  vsIdx={vsIdx}
                  ln={d.ln}
                  accentColor={tc}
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
                  <span className="detailRoleBadge isDisciple">
                    {d.ln === 5 ? '🔧 ศิษย์สายช่าง' : d.ln < 0 ? '🔨 ศิษย์ฝึกหัด' : '⚔️ ศิษย์สายรบ'}
                  </span>
                  <span className={`rtStBadge profileStBadge ${stStatusClass}`}>{stStatusLabel}</span>
                  {d.dao && <span className="profileBuffTag">🧘 เข้าฌาน</span>}
                  {d.bf && <span className="profileBuffTag">✨ บัฟสำนัก</span>}
                </div>
                <div className="profileSubBadges">
                  <span className="drb" style={{ color: tc }}>
                    ขั้น {TN[d.t]}
                  </span>
                  <span className="drb" style={{ color: d.ln < 0 ? '#d8c9a8' : '#9be8ff' }}>
                    {lnInfo}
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
                    ⏱️ ตี {atkSpeed.hitsPerSec.toFixed(2)}/วิ ({atkSpeed.tierLabel}) · ⚡ ชาร์จ {atkSpeed.chargeStacks} ที
                    {totalBonusSum > 0 ? ' · +ชุด' : ''}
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
                  <span>🔮 สายพลังประจำตัว</span>
                  <span className="cardSecMeta" style={{ color: tc }}>
                    ขั้น {TN[d.t]}
                  </span>
                </div>
                <div className="profileTraitList">
                  {/* Innate Awakened Lineage (Read-Only) */}
                  <div className="profileTraitItem">
                    <div className="cultivHeadRow">
                      <div className="profileTraitTitle" style={{ color: d.ln >= 0 ? '#9be8ff' : '#ffd875' }}>
                        🔮 สายพลัง ({lnInfo})
                      </div>
                      <span className="cultivCostHint">
                        {d.ln < 0 ? `Lv.${Math.min(10, d.lv)}/10 · ปลุกอัตโนมัติ` : 'ปลุกอัตโนมัติแล้ว'}
                      </span>
                    </div>
                    <div className="profileTraitDesc">
                      {LND[d.ln]}
                      {d.ln === 5
                        ? ` · ท่าปกติ: ${weaponProfile.label} (${weaponProfile.normalDesc}) · ⏱️ ${atkSpeed.hitsPerSec.toFixed(2)} ครั้ง/วิ (${atkSpeed.tierLabel} ×${atkSpeed.speedMul.toFixed(2)}) · ⚡ ชาร์จ ${atkSpeed.chargeStacks} ทีใช้ ${weaponProfile.specialAttack.icon} ${weaponProfile.specialAttack.name} (${weaponProfile.specialAttack.desc}) · สายช่างในทีม ${stewardTeamCount} คน (+${sectBuildBonusPct}%)`
                        : d.ln < 0
                        ? ` · ท่าปกติ: ${weaponProfile.label} (${weaponProfile.normalDesc}) · ⏱️ ${atkSpeed.hitsPerSec.toFixed(2)} ครั้ง/วิ (${atkSpeed.tierLabel}) · ⚡ ชาร์จ ${atkSpeed.chargeStacks} ทีใช้ ${weaponProfile.specialAttack.icon} ${weaponProfile.specialAttack.name} (${weaponProfile.specialAttack.desc})`
                        : ` · ท่าปกติ: ${weaponProfile.label} (${weaponProfile.normalDesc}) · ⏱️ ${atkSpeed.hitsPerSec.toFixed(2)} ครั้ง/วิ (${atkSpeed.tierLabel} ×${atkSpeed.speedMul.toFixed(2)}) · ⚡ ชาร์จ ${atkSpeed.chargeStacks} ทีใช้ ${weaponProfile.specialAttack.icon} ${weaponProfile.specialAttack.name} (${weaponProfile.specialAttack.desc})`}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: All 5 Skills with Full Descriptions & All 5 Equipment Slots with Stats */}
            <div className="profileCol">
              <div className="cardSection isTight">
                <div className="cardSecHead">
                  <span>
                    ⚡ กระบวนท่าประจำสาย ({unlockedSkillCount}/5)
                  </span>
                  <span className="cardSecMeta">ปลดล็อคตามเลเวล</span>
                </div>
                <div className="profileSkillList">
                  {skills.map((sk, idx) => {
                    const unlocked = isSkillUnlocked(idx);
                    const activeCd = idx > 0 && v.skCds ? Math.ceil(v.skCds[idx - 1] || 0) : 0;
                    const slotLabel =
                      sk.slot === 'passive'
                        ? 'ติดตัว'
                        : sk.slot === 'ult'
                        ? 'อันติ'
                        : `สกิล ${sk.badge}`;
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
                              {isWeaponSlot
                                ? ` · ${weaponProfile.label} (${
                                    d.st === 'raid' && v.av2
                                      ? `⚡${v.av2.chg || 0}/${atkSpeed.chargeStacks}`
                                      : `ชาร์จ ${atkSpeed.chargeStacks} ที`
                                  })`
                                : ''}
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
                          {isWeaponSlot && (
                            <div
                              className="profileGearStats"
                              title={`${weaponProfile.normalDesc} · ${weaponProfile.specialAttack.icon} ${weaponProfile.specialAttack.name}: ${weaponProfile.specialAttack.desc}`}
                            >
                              {weaponProfile.specialAttack.icon} {weaponProfile.specialAttack.name}: {weaponProfile.specialAttack.desc}
                            </div>
                          )}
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
                              title={`เปิดคลังอาวุธเพื่อเลือกเปลี่ยน (${bagWeapons.length} ชิ้น)`}
                              onClick={() => onOpenGearPicker('weapon')}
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

const NB_ORDER = [4, 35, 36, 37, 38, 39, 40];
const NB_META: Record<number, { n: string; d: string }> = {
  4: { n: '📦 หอคลังโบราณ', d: 'ศาลาคลังเปิดโล่งเก็บเสบียงและทรัพยากรโบราณ & เพิ่มความจุ 🪵🪨🟤💧 +25/ขั้น' },
  35: { n: '🌿 แปลงสมุนไพรวิญญาณโบราณ', d: 'ผลิต 🪙 อัตโนมัติทุกวินาที' },
  36: { n: '🦴 ตลาดค้าชิ้นส่วนอสูรโบราณ', d: 'ขายกระดูก/หนัง/ดีอสูรได้แพงขึ้น' },
  37: { n: '⚗️ หอปรุงโอสถโบราณ', d: 'ยาทะลวงขั้นถูกลง ศิษย์ได้ EXP เพิ่ม' },
  38: { n: '🔨 โรงหลอมศาสตราวุธโบราณ', d: 'เพิ่ม ATK / DEF ทั้งสำนัก' },
  39: { n: '🏥 เรือนหมอเทวดาโบราณ', d: 'ศิษย์บาดเจ็บฟื้น HP เร็วขึ้น' },
  40: { n: '🛏 เรือนพักศิษย์โบราณ', d: 'เพิ่มสล็อตศิษย์เอก (สูงสุด 10 คน) + อัปเกรดพลังศิษย์' },
};

export function BuildingsModal({ engine, onClose, onRefresh }: BuildingsModalProps) {
  const autoBuild = !!engine.sect.st.au[2];
  const queue = engine.sect.getBuildQueue();
  const pinnedType = queue[0] ?? engine.sect.st.buildGoal ?? null;
  const activeBuild = engine.world.getActiveBuildProgress();
  const nextPlan = engine.sect.getBuildPlan(true, true);
  const nextTitle = nextPlan ? `${NB_META[nextPlan.t]?.n || 'อาคาร'} Lv.${nextPlan.L}` : '';

  const gems = Math.floor(engine.gems);

  // Compute projected target level for each queued entry
  const runningOffset: Record<number, number> = {};
  const queueItems = queue.map((qt, idx) => {
    const baseLv = engine.sect.BL(qt) + (activeBuild?.t === qt ? 1 : 0);
    runningOffset[qt] = (runningOffset[qt] || 0) + 1;
    const targetLv = baseLv + runningOffset[qt];
    const fullName = NB_META[qt]?.n || 'อาคาร';
    const shortName = fullName.replace(/^[^\s]+\s+/, '');
    const icon = fullName.split(' ')[0] || '🏗';
    return { t: qt, idx, targetLv, shortName, icon };
  });

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardCompact cardBuildings" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead bldModalHead">
          <div className="detailHeadTop">
            <h2 style={{ margin: 0 }}>🏗 ตึกสำนัก</h2>
            <span className="cardSecMeta">
              เรือนพักโบราณ Lv.{engine.sect.BL(40)} · หอคลังโบราณ Lv.{engine.sect.BL(4)}
              {engine.sect.crf() > 1.005 ? ` · ⚒️ สร้างไว ×${engine.sect.crf().toFixed(2)}` : ''}
            </span>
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
                        : 'ก่อสร้างอัตโนมัติ: ปิด (กดเปิดที่ปุ่มขวาได้ทันที)'}
                    </span>
                  </>
                ) : (
                  <b>🌿 กำลังตรวจหาเป้าหมายถัดไป</b>
                )}
              </div>
              <div className="bldStatusBtns">
                <button
                  type="button"
                  className={`btn sm bldHeadBtn${autoBuild ? ' isAutoOn' : ' sec'}`}
                  title="เปิด/ปิดระบบศิษย์สายช่างและศิษย์ฝึกหัดช่วยก่อสร้างและอัปเกรดอัตโนมัติ"
                  onClick={() => {
                    engine.toggleAuto(2);
                    onRefresh();
                  }}
                >
                  {autoBuild ? '🤖 สร้างอัตโนมัติ: เปิด' : '🤖 สร้างอัตโนมัติ: ปิด'}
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

            {queueItems.length > 0 && (
              <div className="bldQueueBar">
                <span className="bldQueueTitle">📋 คิว ({queueItems.length}):</span>
                <div className="bldQueueChips">
                  {queueItems.map((q) => (
                    <span key={`${q.t}_${q.idx}`} className="bldQueueChip">
                      <span>
                        {q.idx + 1}. {q.icon} {q.shortName} Lv.{q.targetLv}
                      </span>
                      <button
                        type="button"
                        className="bldQueueDel"
                        title="นำออกจากคิว"
                        onClick={() => {
                          engine.removeBuildQueueAt(q.idx);
                          onRefresh();
                        }}
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                  <button
                    type="button"
                    className="bldQueueClearBtn"
                    onClick={() => {
                      engine.clearBuildQueue();
                      onRefresh();
                    }}
                  >
                    ล้างคิว
                  </button>
                </div>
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
              const qPositions = queue
                .map((qt, idx) => (qt === t ? idx + 1 : -1))
                .filter((pos) => pos > 0);
              const meta = NB_META[t];
              const cardCls = [
                'bldCard',
                isBuildingThis ? 'isBuilding' : isNextTarget || qPositions.length > 0 ? 'isNext' : canUp ? 'isReady' : '',
              ]
                .filter(Boolean)
                .join(' ');

              return (
                <div key={t} className={cardCls}>
                  <div className="bldCardHead">
                    <span className="bldCardTitle">{meta.n}</span>
                    <span
                      className={`bldCardState${
                        isBuildingThis ? ' isBuilding' : isNextTarget || qPositions.length > 0 ? ' isNext' : ''
                      }`}
                    >
                      {isBuildingThis
                        ? `🔨 ${activeBuild!.pct}% · ${Math.max(1, Math.ceil(activeBuild!.remSec))}วิ`
                        : qPositions.length > 0
                          ? `📋 คิว #${qPositions.join(', #')}`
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
                        <div className="bldCardActGroup">
                          <div className="bldInlineProg">
                            <div className="qbProg">
                              <div
                                className="qbProgFill isBuilding"
                                style={{ width: `${Math.max(4, activeBuild!.pct)}%` }}
                              />
                            </div>
                          </div>
                          <button
                            type="button"
                            className="btn sec sm bldActBtn"
                            title="เพิ่มคิวอัปเกรดหลังนี้อีกขั้น"
                            onClick={() => {
                              engine.enqueueBuildGoal(t);
                              onRefresh();
                            }}
                          >
                            ➕ คิว
                          </button>
                        </div>
                      ) : (
                        <div className="bldCardActGroup">
                          {!activeBuild && canUp && (
                            <button
                              type="button"
                              className="btn sm bldActBtn"
                              onClick={() => {
                                engine.startBuildNow(t);
                                onRefresh();
                              }}
                            >
                              {lv === 0 ? '⚡ สร้าง' : '⚡ อัป'}
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn sec sm bldActBtn"
                            title="เพิ่มเข้าคิวก่อสร้างอัตโนมัติ (ตั้งคิวซ้ำหลายหลังได้)"
                            onClick={() => {
                              engine.enqueueBuildGoal(t);
                              onRefresh();
                            }}
                          >
                            ➕ เข้าคิว
                          </button>
                        </div>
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
  onClose: () => void;
}

export function MasterDetailModal({
  engine,
  eraText,
  onClose,
}: MasterDetailModalProps) {
  const mm = engine.sect.getMasterMeta();
  const st = engine.sect.st;
  const elites = engine.sect.el_();
  const eliteCount = elites.length;
  const combatCount = elites.filter((v) => v.sx && v.sx.ln >= 0).length;
  const stewardCount = elites.filter((v) => v.sx && v.sx.ln === 5).length;
  const apprenticeCount = elites.filter((v) => v.sx && v.sx.ln < 0).length;
  const sectBuildBonusPct = Math.max(0, Math.round((engine.sect.crf() - 1) * 100));
  const totalBossKills = (st.k || []).reduce((sum, n) => sum + (n || 0), 0);
  const tombCount = st.tomb || 0;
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
                <span>⚔️ ปลุกสายแล้ว</span>
                <b>
                  {combatCount}/{eliteCount}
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
                <span className="kvKey">🌀 รอยแยกมิติ</span>
                <span className="kvVal">
                  เมื่อศิษย์บาดเจ็บหนักบนเกาะอสูร จะคลานหลบภัยแล้วนั่งร่ายเปิดรอยแยกมิติวาร์ปกลับมารักษาตัวที่เรือนหมออัตโนมัติ
                </span>
              </div>
              <div className="kvRow">
                <span className="kvKey">⚒️ กำลังคนสำนัก</span>
                <span className="kvVal">
                  ⚔️ ปลุกสาย 6 สาย {combatCount} (⚒️ บำรุง {stewardCount}) · 🔨 ฝึกหัด Lv.1–9 {apprenticeCount} (เร่งสร้างสำนัก +{sectBuildBonusPct}%)
                </span>
              </div>
              <div className="kvRow">
                <span className="kvKey">⛩️ สุสานเซียน ({tombCount})</span>
                <span className="kvVal">
                  โบนัสทั้งสำนัก EXP +{tombCount * 6}% · DMG +{tombCount * 4}% (จุติได้จากหน้าข้อมูลศิษย์)
                </span>
              </div>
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
