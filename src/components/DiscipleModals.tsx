import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  CP,
  LN,
  LND,
  NBIC,
  RECRUIT_COIN_COST,
  TH,
  TN,
  ensureDiscipleQuest,
  getDiscipleExpNeed,
  getLineageSkills,
} from '../game/constants';
import {
  ARMOR_SLOTS,
  FORGE_ELEMENT_MAP,
  GEAR_RARITY_COLOR,
  GEAR_RARITY_NAME,
  GEAR_SLOTS,
  GEAR_SLOT_ICON,
  GEAR_SLOT_LABEL,
  GEAR_SLOT_SHORT,
  effStats,
  ensureDiscipleGear,
  gearBonus,
  gearScore,
  getDiscipleAttackSpeed,
  getDiscipleMoveSpeed,
  getWeaponCombatProfile,
  skinStatBonus,
} from '../game/gear';
import {
  getLineageEquippedSkinBonus,
} from '../game/skins';
import { computeHpTickBg, type SkySectEngine } from '../game/engine';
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
  onClose: () => void;
  onRefresh: () => void;
}

type RosterInspectorSelection =
  | { kind: 'lineage' }
  | { kind: 'stat'; idx: number }
  | { kind: 'gear'; slot: (typeof GEAR_SLOTS)[number] }
  | { kind: 'skill'; idx: number };

const PREVIEW_YAWS = [18, 88, 180, -72] as const;

const STAT_ICON_META = [
  { icon: '❤️', label: 'พลังชีวิต', desc: 'ความอึดและความจุ HP สูงสุดของศิษย์' },
  { icon: '⚔️', label: 'พลังโจมตี', desc: 'ความแรงของท่าโจมตีปกติและกระบวนท่า' },
  { icon: '🛡️', label: 'พลังป้องกัน', desc: 'ลดความเสียหายที่ได้รับจากมอนสเตอร์และบอส' },
  { icon: '💨', label: 'ความเร็ว', desc: 'ความเร็วเคลื่อนที่และเข้าประชิดเป้าหมาย' },
  { icon: '💫', label: 'พลังปราณ', desc: 'เสริมความแรงเวท ฟื้นฟู และการปล่อยสกิล' },
  { icon: '🏹', label: 'ค่ายกล', desc: 'เสริมความแม่นยำ คริติคอล และพลังยิงระยะไกล' },
] as const;

export function RosterModal({
  engine,
  onSelectDisciple,
  onClose,
  onRefresh,
}: RosterModalProps) {
  const [sortKey, setSortKey] = useState<RosterSortKey>('cp');
  const [lineageFilter, setLineageFilter] = useState<'all' | 'novice' | number>('all');
  const [selectedVsIdx, setSelectedVsIdx] = useState<number | null>(null);
  const [inspector, setInspector] = useState<RosterInspectorSelection | null>(null);
  const [yawStep, setYawStep] = useState(0);
  const [galleryPage, setGalleryPage] = useState(0);
  const [galleryPageSize, setGalleryPageSize] = useState(() =>
    typeof window !== 'undefined' ? (window.innerWidth <= 520 ? 4 : window.innerWidth <= 760 ? 6 : 8) : 8
  );
  const [, setTick] = useState(0);
  const lockedOrderRef = useRef<number[] | null>(null);
  const lastSortKeyRef = useRef<RosterSortKey>(sortKey);

  // Keep disciple status & activity live while Roster is open
  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 450);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onResize = () => {
      const next = window.innerWidth <= 520 ? 4 : window.innerWidth <= 760 ? 6 : 8;
      setGalleryPageSize(next);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const el = engine.sect.el_();
  const skins = engine.getSkinState();

  const rows = el.map((v) => {
    const vsIdx = engine.world.vs.indexOf(v);
    const id = engine.sect.eid(v);
    const d = v.sx!;
    ensureDiscipleGear(d);
    const stats = effStats(d, skins);
    const bonus = gearBonus(d);
    const sBonus = skinStatBonus(d, skins);
    const maxHp = Math.max(1, Math.round(stats[0]));
    const curHp = Math.max(0, Math.ceil(d.hp));
    const cost = engine.sect.pc(d);
    const cp = engine.sect.cp(d);
    const eqCnt = GEAR_SLOTS.filter((sl) => !!d.eq?.[sl]).length;
    const needLv = CP[d.t] ?? 1e9;
    const isMaxTier = d.t >= 4;
    const lvReady = !isMaxTier && d.lv >= needLv;
    const canPill = lvReady && engine.gems >= cost;
    const xpMax = Math.max(1, getDiscipleExpNeed(d.lv));
    const xpPct = isMaxTier ? 100 : d.lv >= needLv ? 100 : Math.min(100, (d.ex / xpMax) * 100);
    const stLabel = d.ko
      ? '🤕 คลาน'
      : d.st === 'raid'
      ? `⚔️ เกาะ ${d.isl + 1}`
      : d.st === 'heal'
      ? '💚 พักฟื้น'
      : d.ln === 5
      ? '⚒️ บำรุง'
      : d.ln < 0
      ? '🧹 ฝึกหัด'
      : '🏠 ฝึกในสำนัก';
    const hasBuff = !!(d.dao || d.bf || (d.jb && d.jb > 0));
    const pillScore = isMaxTier ? -2 : canPill ? 2e9 - cost : lvReady ? 1e9 - cost : d.lv / Math.max(1, needLv);
    const meta = engine.sect.getActorMeta(v);
    const atkSpd = getDiscipleAttackSpeed(d);
    const moveSpd = getDiscipleMoveSpeed(d);

    return {
      v,
      vsIdx,
      id,
      d,
      stats,
      bonus,
      sBonus,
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
      moveSpd,
    };
  });

  const compareRows = useCallback(
    (a: (typeof rows)[number], b: (typeof rows)[number], key: RosterSortKey) => {
      let cmp = 0;
      switch (key) {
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
    },
    []
  );

  // Lock row positions while modal stays open so cards never jump around during live ticks.
  if (lockedOrderRef.current === null || lastSortKeyRef.current !== sortKey) {
    lastSortKeyRef.current = sortKey;
    lockedOrderRef.current = rows
      .slice()
      .sort((a, b) => compareRows(a, b, sortKey))
      .map((r) => r.vsIdx);
  } else {
    const existingSet = new Set(rows.map((r) => r.vsIdx));
    const kept = lockedOrderRef.current.filter((idx) => existingSet.has(idx));
    const keptSet = new Set(kept);
    const added = rows
      .filter((r) => !keptSet.has(r.vsIdx))
      .sort((a, b) => compareRows(a, b, sortKey))
      .map((r) => r.vsIdx);
    lockedOrderRef.current = [...kept, ...added];
  }

  const orderRank = new Map<number, number>();
  lockedOrderRef.current.forEach((vsIdx, i) => orderRank.set(vsIdx, i));
  const sortedRows = rows
    .slice()
    .sort((a, b) => (orderRank.get(a.vsIdx) ?? 1e9) - (orderRank.get(b.vsIdx) ?? 1e9));

  const filteredRows =
    lineageFilter === 'all'
      ? sortedRows
      : lineageFilter === 'novice'
      ? sortedRows.filter((r) => r.d.ln < 0)
      : sortedRows.filter((r) => r.d.ln === lineageFilter);

  const activeRow =
    filteredRows.find((r) => r.vsIdx === selectedVsIdx) ??
    filteredRows[0] ??
    sortedRows.find((r) => r.vsIdx === selectedVsIdx) ??
    sortedRows[0] ??
    null;

  const totalGalleryPages = Math.max(1, Math.ceil(filteredRows.length / galleryPageSize));
  const safeGalleryPage = Math.min(galleryPage, totalGalleryPages - 1);
  const visibleGalleryRows = filteredRows.slice(
    safeGalleryPage * galleryPageSize,
    (safeGalleryPage + 1) * galleryPageSize
  );

  const requestResort = () => {
    lockedOrderRef.current = null;
  };

  const awakenedCount = rows.filter((r) => r.d.ln >= 0).length;
  const stewardCount = rows.filter((r) => r.d.ln === 5).length;
  const apprenticeCount = rows.filter((r) => r.d.ln < 0).length;
  const pillAffordableCount = rows.filter((r) => r.canPill).length;
  const pillLvReadyCount = rows.filter((r) => r.lvReady).length;

  const elCap = engine.world.eliteCap;
  const qCount = engine.sect.q;
  const pendingCount = engine.sect.getPendingRecruitCount();
  const nextWaitSec = Math.max(1, Math.ceil(engine.sect.getNextRecruitRemainingSec()));
  const bookedCount = el.length + pendingCount;
  const discipleCost = qCount > 0 ? 0 : RECRUIT_COIN_COST;
  const isElFull = bookedCount >= elCap || bookedCount >= engine.world.totalPopCap;
  const canAffordDisciple = engine.gems >= discipleCost;

  const toggleInspector = (next: RosterInspectorSelection) => {
    setInspector((prev) => {
      if (!prev || prev.kind !== next.kind) return next;
      if (prev.kind === 'lineage' && next.kind === 'lineage') return null;
      if (prev.kind === 'stat' && next.kind === 'stat' && prev.idx === next.idx) return null;
      if (prev.kind === 'gear' && next.kind === 'gear' && prev.slot === next.slot) return null;
      if (prev.kind === 'skill' && next.kind === 'skill' && prev.idx === next.idx) return null;
      return next;
    });
  };

  const renderSelectedInspectorBox = () => {
    if (!activeRow || !inspector) return null;
    const { d, stats, bonus, sBonus, atkSpd, moveSpd, v } = activeRow;
    const skills = getLineageSkills(d.ln);

    const closeBtn = (
      <button
        type="button"
        className="galleryInspectorClose"
        aria-label="ปิดคำอธิบาย"
        onClick={() => setInspector(null)}
      >
        ✕
      </button>
    );

    if (inspector.kind === 'stat') {
      const meta = STAT_ICON_META[inspector.idx] ?? STAT_ICON_META[0];
      const val = Math.round(stats[inspector.idx] || 0);
      const gearPart = Math.round(bonus[inspector.idx] || 0);
      const skinPart = Math.round(sBonus[inspector.idx] || 0);
      const extraNote =
        inspector.idx === 1
          ? ` · โจมตี ${atkSpd.hitsPerSec.toFixed(2)} ครั้ง/วิ`
          : inspector.idx === 3
          ? ` · วิ่งไว +${moveSpd.bonusPct}%`
          : '';
      return (
        <div className="galleryInspectorPop isFloatPop">
          <div className="galleryInspectorHead">
            <span className="galleryInspectorTitle">
              {meta.icon} {meta.label}
            </span>
            <div className="galleryInspectorRight">
              <span className="galleryInspectorVal">
                {val.toLocaleString('en')}
                {gearPart > 0 && <small className="isGear"> (ชุด +{fmtCompact(gearPart)})</small>}
                {skinPart > 0 && <small className="isSkin"> (สกิน +{fmtCompact(skinPart)})</small>}
              </span>
              {closeBtn}
            </div>
          </div>
          <div className="galleryInspectorDesc">
            {meta.desc}
            {extraNote}
          </div>
        </div>
      );
    }

    if (inspector.kind === 'gear') {
      const it = d.eq?.[inspector.slot];
      const slotLbl = GEAR_SLOT_LABEL[inspector.slot];
      if (!it) {
        return (
          <div className="galleryInspectorPop isFloatPop">
            <div className="galleryInspectorHead">
              <span className="galleryInspectorTitle">
                {GEAR_SLOT_ICON[inspector.slot]} {slotLbl}
              </span>
              <div className="galleryInspectorRight">
                <span className="galleryInspectorMeta">ยังว่างอยู่</span>
                {closeBtn}
              </div>
            </div>
            <div className="galleryInspectorDesc">
              ดรอปจากมอนสเตอร์และสวมใส่อัตโนมัติเมื่อออกรบ
            </div>
          </div>
        );
      }
      const rc = GEAR_RARITY_COLOR[it.rarity] || GEAR_RARITY_COLOR[0];
      const elDef = it.element ? FORGE_ELEMENT_MAP[it.element] : null;
      const statSummary = STAT_ICON_META.map((m, idx) => {
        const sv = Math.round(it.stats[idx] || 0);
        return sv > 0 ? `${m.icon}+${fmtCompact(sv)}` : null;
      })
        .filter(Boolean)
        .join(' · ');
      return (
        <div className="galleryInspectorPop isFloatPop" style={{ borderColor: rc }}>
          <div className="galleryInspectorHead">
            <span className="galleryInspectorTitle" style={{ color: rc }}>
              {GEAR_SLOT_ICON[inspector.slot]} {it.name}
            </span>
            <div className="galleryInspectorRight">
              <span className="galleryInspectorMeta" style={{ color: rc }}>
                Lv.{it.lv || 1} · {GEAR_RARITY_NAME[it.rarity]}
                {elDef ? ` · ${elDef.glyph}${elDef.name}` : ''}
              </span>
              {closeBtn}
            </div>
          </div>
          <div className="galleryInspectorDesc">
            {statSummary || slotLbl}
          </div>
        </div>
      );
    }

    if (inspector.kind === 'skill') {
      const sk = skills[inspector.idx] ?? skills[0];
      const unlocked = inspector.idx === 0 ? d.ln >= 0 : d.ln >= 0 && d.lv >= sk.unlockLv;
      const activeCd = inspector.idx > 0 && v.skCds ? Math.ceil(v.skCds[inspector.idx - 1] || 0) : 0;
      return (
        <div className="galleryInspectorPop isFloatPop">
          <div className="galleryInspectorHead">
            <span className="galleryInspectorTitle">
              {sk.icon} {sk.name}
            </span>
            <div className="galleryInspectorRight">
              <span className={`galleryInspectorMeta${unlocked ? ' isOk' : ''}`}>
                {!unlocked
                  ? `🔒 ปลดล็อค Lv.${sk.unlockLv}`
                  : activeCd > 0
                  ? `⏳ คูลดาวน์ ${activeCd}วิ`
                  : sk.cd > 0
                  ? `คูลดาวน์ ${sk.cd}วิ`
                  : 'ทักษะติดตัว'}
              </span>
              {closeBtn}
            </div>
          </div>
          <div className="galleryInspectorDesc">{sk.desc}</div>
        </div>
      );
    }

    const lnObj = d.ln >= 0 ? LN[d.ln] : null;
    const houseBld = engine.sect.getDiscipleHouse(d);
    const houseLv = Math.max(1, Math.min(5, houseBld?.l || d.house?.lv || 1));
    return (
      <div className="galleryInspectorPop isFloatPop">
        <div className="galleryInspectorHead">
          <span className="galleryInspectorTitle">
            {lnObj ? `${lnObj.i} ${lnObj.n}` : '🥋 ศิษย์ฝึกหัด'}
          </span>
          <div className="galleryInspectorRight">
            <span className="galleryInspectorMeta">
              {d.house?.built ? `🏡 เรือน Lv.${houseLv}` : '🏡 กำลังสร้างเรือน'} · {activeRow.activity}
            </span>
            {closeBtn}
          </div>
        </div>
        <div className="galleryInspectorDesc">{LND[d.ln] ?? LND[-1]}</div>
      </div>
    );
  };

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady cardRoster isGalleryLayout" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead rosterHead">
          <div className="rosterHeadRow">
            <div className="rosterHeadTitleWrap">
              <h2>👥 รายชื่อศิษย์</h2>
              <div className="rosterHeadStats">
                <span>
                  🌟 <b>{el.length}{pendingCount > 0 ? `+${pendingCount}` : ''}/{elCap}</b>
                </span>
                {pendingCount > 0 && (
                  <>
                    <span className="rosterHeadDot" aria-hidden="true">·</span>
                    <span className="rosterPendingWait">⏳ +{pendingCount} ({nextWaitSec}วิ)</span>
                  </>
                )}
                <span className="rosterHeadDot" aria-hidden="true">·</span>
                <span className="rosterHeadCp">💥 {engine.sect.sectCP().toLocaleString('en')}</span>
                <span className="rosterHeadDot" aria-hidden="true">·</span>
                <span>🪙 {Math.floor(engine.gems).toLocaleString('en')}</span>
              </div>
            </div>
            <button
              type="button"
              className={`btn sm rosterRecruitBtn${qCount > 0 ? ' isFree' : ''}`}
              disabled={isElFull || !canAffordDisciple}
              title="กดรับแล้วรอ ~30 วิ ศิษย์จะค่อยๆ เดินทางมาถึง"
              onClick={() => {
                const res = engine.recruitDirectDisciple();
                if (res) {
                  requestResort();
                  onRefresh();
                }
              }}
            >
              {isElFull
                ? pendingCount > 0
                  ? `⏳ กำลังมา (${el.length}+${pendingCount}/${elCap})`
                  : `🏠 เต็ม ${el.length}/${elCap}`
                : qCount > 0
                ? `🎁 รับฟรี (${qCount})`
                : `🌟 รับศิษย์ (${discipleCost}🪙)`}
            </button>
          </div>

          <div className="rosterToolbar">
            <div className="rosterSummaryLine">
              <span>⚔️ ปลุกสาย {awakenedCount}</span>
              <span>·</span>
              <span>🔧 ช่าง {stewardCount}</span>
              <span>·</span>
              <span>🥋 ฝึกหัด {apprenticeCount}</span>
            </div>
            <div className="rosterSortWrap">
              <select
                className="rosterSortSelect"
                aria-label="เรียงลำดับศิษย์เอก"
                value={sortKey}
                onChange={(e) => {
                  requestResort();
                  setSortKey(e.target.value as RosterSortKey);
                }}
              >
                <option value="cp">เรียง: พลังรบ</option>
                <option value="lv">เรียง: เลเวล</option>
                <option value="pill">เรียง: ทะลวงขั้น</option>
                <option value="name">เรียง: ชื่อ</option>
                <option value="id">เรียง: #</option>
              </select>
              <button
                type="button"
                className="rosterResortBtn"
                title="จัดเรียงใหม่"
                aria-label="จัดเรียงลำดับใหม่"
                onClick={() => {
                  requestResort();
                  setTick((t) => t + 1);
                }}
              >
                ↻
              </button>
            </div>
          </div>
        </div>

        <div className="cardBody rosterGalleryBody">
          {!activeRow ? (
            <div className="rosterEmpty">
              ยังไม่มีศิษย์เอกในสำนัก — กดปุ่มรับศิษย์ด้านบนได้เลย
            </div>
          ) : (
            <>
              {/* Hero Full-Body Showcase Stage + Floating Grouped Info Panels */}
              {(() => {
                const { vsIdx, id, d, stats, maxHp, curHp, xpPct, cost, cp, needLv, isMaxTier, lvReady, canPill, stLabel } = activeRow;
                const tierIdx = Math.min(4, d.t || 0);
                const tc = TH[tierIdx] || TH[0];
                const lnObj = d.ln >= 0 ? LN[d.ln] : null;
                const hpPct = Math.max(0, Math.min(100, (d.hp / maxHp) * 100));
                const skills = getLineageSkills(d.ln);

                return (
                  <div className="galleryShowcase isHeroFloatStage" style={{ '--rc': tc } as CSSProperties}>
                    {/* Full-Stage Centered 3D Appearance */}
                    <div className="fullBodyStageHero">
                      <div className="fullBodyCloudMist" aria-hidden="true" />
                      <div className="fullBodyAuraGlow" aria-hidden="true" />
                      <div className="fullBodyBaguaRing" aria-hidden="true" />
                      <div className="fullBodyPedestal" aria-hidden="true" />
                      <CharacterPortrait
                        kind="disciple"
                        disciple={d}
                        vsIdx={vsIdx}
                        ln={d.ln}
                        fullBody
                        yawDeg={PREVIEW_YAWS[yawStep % PREVIEW_YAWS.length]}
                        accentColor={tc}
                        alt={d.name || `#${id}`}
                        className="fullBodyRenderImg"
                      />
                    </div>

                    {/* Top Floating Groups: Identity (Left) + Combat Power & Vitals (Right) */}
                    <div className="floatGroupTop">
                      <div className="floatGroupCard isIdentity">
                        <div className="floatTitleLine">
                          <span className="floatLvBadge">Lv.{d.lv}</span>
                          <h3 style={{ color: tc }}>
                            {d.name || `ศิษย์ #${id}`} <small>#{id}</small>
                          </h3>
                        </div>
                        <div className="gallerySubText">
                          <span style={{ color: tc }}>{TN[d.t]}</span>
                          <span aria-hidden="true">·</span>
                          <span>{lnObj ? `${lnObj.i} ${lnObj.n}` : '🥋 รอ Lv.10'}</span>
                          <span aria-hidden="true">·</span>
                          <span className={`galleryStText${d.ko ? ' isKo' : d.st === 'raid' ? ' isRaid' : d.st === 'heal' ? ' isHeal' : ''}`}>
                            {stLabel}
                          </span>
                        </div>
                      </div>

                      <div className="floatGroupCard isVitalsCard">
                        <div className="floatCpTop">
                          <small>พลังรบ</small>
                          <b>💥 {fmtCompact(cp)}</b>
                        </div>
                        <div className="floatVitalsBars">
                          <div className="galleryVitalItem" title={`HP ${curHp}/${maxHp}`}>
                            <span>❤️ {fmtCompact(curHp)}/{fmtCompact(maxHp)}</span>
                            <div className="galleryBarTrack isHp">
                              <i style={{ width: `${hpPct}%` }} />
                            </div>
                          </div>
                          <div className="galleryVitalItem" title={`EXP ${Math.round(xpPct)}%`}>
                            <span>📘 {isMaxTier ? 'MAX' : `${Math.round(xpPct)}%`}</span>
                            <div className="galleryBarTrack isXp">
                              <i style={{ width: `${xpPct}%` }} />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Left Floating Group: Lineage & Stats */}
                    <div className="floatGroupSide isLeft">
                      <div className="floatGroupCard isDock">
                        <div className="floatGroupLabel">สาย &amp; ค่าพลัง</div>
                        <div className="floatIconGrid isTwoCol" role="group" aria-label="ไอค่อนสายพลังและค่าพลัง">
                          <button
                            type="button"
                            className={`galleryIconBtn isLineage isFullSpan${inspector?.kind === 'lineage' ? ' isActive' : ''}`}
                            title="แตะเพื่อดูคำอธิบายสายพลัง"
                            onClick={() => toggleInspector({ kind: 'lineage' })}
                          >
                            <span className="giIc">{lnObj ? lnObj.i : '🥋'}</span>
                            <span className="giVal">{lnObj ? lnObj.n.replace('สาย', '') : 'ฝึกหัด'}</span>
                          </button>
                          {STAT_ICON_META.map((m, idx) => {
                            const active = inspector?.kind === 'stat' && inspector.idx === idx;
                            return (
                              <button
                                key={m.label}
                                type="button"
                                className={`galleryIconBtn isCompactStat${active ? ' isActive' : ''}`}
                                title={`${m.label} · แตะเพื่อดูคำอธิบาย`}
                                onClick={() => toggleInspector({ kind: 'stat', idx })}
                              >
                                <span className="giIc">{m.icon}</span>
                                <span className="giVal">{fmtCompact(stats[idx])}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Right Floating Groups: Equipment & Skills */}
                    <div className="floatGroupSide isRight">
                      <div className="floatGroupCard isDock">
                        <div className="floatGroupLabel">ยุทธภัณฑ์</div>
                        <div className="floatIconGrid isSquareGrid" role="group" aria-label="ไอค่อนยุทธภัณฑ์">
                          {GEAR_SLOTS.map((sl) => {
                            const it = d.eq?.[sl];
                            const active = inspector?.kind === 'gear' && inspector.slot === sl;
                            const rc = it ? GEAR_RARITY_COLOR[it.rarity] : undefined;
                            return (
                              <button
                                key={sl}
                                type="button"
                                className={`galleryIconBtn isSquare${it ? ' hasItem' : ' isEmpty'}${active ? ' isActive' : ''}`}
                                style={rc ? ({ '--ic-rar': rc } as CSSProperties) : undefined}
                                title={`${GEAR_SLOT_LABEL[sl]} · แตะเพื่อดูรายละเอียด`}
                                onClick={() => toggleInspector({ kind: 'gear', slot: sl })}
                              >
                                <span className="giIc">{GEAR_SLOT_ICON[sl]}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="floatGroupCard isDock">
                        <div className="floatGroupLabel">กระบวนท่า</div>
                        <div className="floatIconGrid isSquareGrid" role="group" aria-label="ไอค่อนกระบวนท่า">
                          {skills.map((sk, idx) => {
                            const unlocked = idx === 0 ? d.ln >= 0 : d.ln >= 0 && d.lv >= sk.unlockLv;
                            const active = inspector?.kind === 'skill' && inspector.idx === idx;
                            return (
                              <button
                                key={sk.slot}
                                type="button"
                                className={`galleryIconBtn isSquare isSkill${unlocked ? '' : ' isLocked'}${active ? ' isActive' : ''}`}
                                title={`${sk.name} · แตะเพื่อดูคำอธิบาย`}
                                onClick={() => toggleInspector({ kind: 'skill', idx })}
                              >
                                <span className="giIc">{sk.icon}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Bottom Floating Popover & Action Dock */}
                    <div className="floatGroupBottom">
                      {renderSelectedInspectorBox()}
                      <div className="floatActionBar">
                        {!isMaxTier && (
                          <button
                            type="button"
                            className={`btn sm${canPill ? '' : ' sec'}`}
                            disabled={!lvReady}
                            title={
                              !lvReady
                                ? `ต้องถึง Lv.${needLv} ก่อน`
                                : canPill
                                ? `ทะลวงขั้น (${cost}🪙)`
                                : `ต้องใช้ ${cost}🪙`
                            }
                            onClick={() => {
                              engine.pillDisciple(vsIdx);
                              requestResort();
                              onRefresh();
                            }}
                          >
                            {lvReady ? `💊 ทะลวง ${cost}🪙` : `💊 Lv.${needLv}`}
                          </button>
                        )}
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
                          onClick={() => onSelectDisciple(vsIdx, 'all')}
                        >
                          📄 ข้อมูลเต็ม
                        </button>
                        <button
                          type="button"
                          className="fullBodyRotateBtn isInlineRot"
                          title="หมุนมุมมองตัวละคร"
                          aria-label="หมุนมุมมองตัวละคร"
                          onClick={() => setYawStep((s) => (s + 1) % PREVIEW_YAWS.length)}
                        >
                          ↻
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Bottom Compact Non-Scrolling Gallery Strip + Inline Lineage Filter */}
              <div className="bottomGalleryWrap">
                <div className="bottomGalleryHead">
                  <span className="bottomGalleryTitle">🖼️ ศิษย์ ({filteredRows.length})</span>
                  <div className="bottomLnFilterRow" role="tablist" aria-label="กรองศิษย์ตามสายพลัง">
                    <button
                      type="button"
                      className={`bottomLnBtn${lineageFilter === 'all' ? ' on' : ''}`}
                      onClick={() => {
                        setLineageFilter('all');
                        setGalleryPage(0);
                      }}
                    >
                      ทุกสาย
                    </button>
                    {LN.map((ln, idx) => (
                      <button
                        key={ln.n}
                        type="button"
                        className={`bottomLnBtn${lineageFilter === idx ? ' on' : ''}`}
                        onClick={() => {
                          setLineageFilter(lineageFilter === idx ? 'all' : idx);
                          setGalleryPage(0);
                        }}
                      >
                        {ln.i} {ln.n.replace('สาย', '')}
                      </button>
                    ))}
                    <button
                      type="button"
                      className={`bottomLnBtn${lineageFilter === 'novice' ? ' on' : ''}`}
                      onClick={() => {
                        setLineageFilter(lineageFilter === 'novice' ? 'all' : 'novice');
                        setGalleryPage(0);
                      }}
                    >
                      🥋 ฝึก
                    </button>
                  </div>
                  <div className="bottomGalleryArrows">
                    <button
                      type="button"
                      className="galleryArrowBtn"
                      aria-label="หน้าก่อนหน้า"
                      disabled={safeGalleryPage <= 0}
                      onClick={() => setGalleryPage((p) => Math.max(0, p - 1))}
                    >
                      ◀
                    </button>
                    <span className="galleryPageIndicator">
                      {safeGalleryPage + 1}/{totalGalleryPages}
                    </span>
                    <button
                      type="button"
                      className="galleryArrowBtn"
                      aria-label="หน้าถัดไป"
                      disabled={safeGalleryPage >= totalGalleryPages - 1}
                      onClick={() => setGalleryPage((p) => Math.min(totalGalleryPages - 1, p + 1))}
                    >
                      ▶
                    </button>
                  </div>
                </div>
                <div className="bottomGalleryRail isPaged">
                  {filteredRows.length === 0 ? (
                    <div className="bottomGalleryEmptyNote">ยังไม่มีศิษย์ในหมวดสายนี้</div>
                  ) : (
                    visibleGalleryRows.map((row) => {
                      const { vsIdx, id, d, cp, canPill } = row;
                      const tierIdx = Math.min(4, d.t || 0);
                      const tc = TH[tierIdx] || TH[0];
                      const isSel = activeRow?.vsIdx === vsIdx;
                      const lnIc = d.ln >= 0 ? LN[d.ln].i : '🥋';
                      const stIc = d.ko ? '🤕' : d.st === 'raid' ? '⚔️' : d.st === 'heal' ? '💚' : '';
                      return (
                        <button
                          key={`gal-${vsIdx}`}
                          type="button"
                          className={`galleryCard${isSel ? ' isSelected' : ''}${canPill ? ' isPillReady' : ''}`}
                          style={{ '--rc': tc } as CSSProperties}
                          onClick={() => setSelectedVsIdx(vsIdx)}
                        >
                          <div className="galleryCardThumb">
                            <CharacterPortrait
                              kind="disciple"
                              disciple={d}
                              vsIdx={vsIdx}
                              ln={d.ln}
                              accentColor={tc}
                              alt={d.name || `#${id}`}
                            />
                            <span className="galleryCardLv">Lv.{d.lv}</span>
                            {(canPill || stIc) && (
                              <span className="galleryCardFlag">{canPill ? '💊' : stIc}</span>
                            )}
                          </div>
                          <div className="galleryCardName" style={{ color: tc }}>
                            {d.name || `#${id}`}
                          </div>
                          <div className="galleryCardMeta">
                            <span>{lnIc}</span>
                            <span>{fmtCompact(cp)}</span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="cardFoot rosterFoot">
          <button
            type="button"
            className={`btn sm${pillAffordableCount === 0 ? ' sec' : ''}`}
            disabled={pillAffordableCount === 0}
            title={
              pillAffordableCount > 0
                ? `ทะลวงขั้นศิษย์ที่พร้อมทันที ${pillAffordableCount} คน`
                : pillLvReadyCount > 0
                ? 'มีศิษย์ถึงเลเวลแล้ว แต่เหรียญยังไม่พอ'
                : 'ยังไม่มีศิษย์ที่พร้อมทะลวงขั้น'
            }
            onClick={() => {
              engine.pillAllDisciples();
              requestResort();
              onRefresh();
            }}
          >
            💊 ทะลวงทั้งหมด ({pillAffordableCount})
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
  onOpenSkins?: (ln?: number) => void;
  onClose: () => void;
  onRefresh: () => void;
}

export function DiscipleDetailModal({
  engine,
  vsIdx,
  onBackToRoster,
  onOpenSkins,
  onClose,
  onRefresh,
}: DiscipleDetailModalProps) {
  const [switchOpen, setSwitchOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<'stats' | 'gear'>('stats');
  const v = engine.world.vs[vsIdx];
  if (v && !v.sx) {
    engine.sect.ensureDiscipleInitialized(v, vsIdx);
  }
  const d = v?.sx;
  const curLn = d?.ln ?? -1;
  const [targetLn, setTargetLn] = useState<number>(() => (curLn >= 0 ? (curLn + 1) % 6 : 0));

  useEffect(() => {
    setSwitchOpen(false);
    setMobileTab('stats');
    setTargetLn((prev) => {
      if (curLn >= 0 && prev === curLn) return (curLn + 1) % 6;
      return prev >= 0 && prev < 6 ? prev : 0;
    });
  }, [vsIdx, curLn]);

  if (!v || !d) return null;

  ensureDiscipleGear(d);

  const tc = TH[Math.min(4, d.t || 0)] || TH[0];
  const skins = engine.getSkinState();
  const stats = effStats(d, skins);
  const bonus = gearBonus(d);
  const sBonus = skinStatBonus(d, skins);
  const skinBonusInfo = getLineageEquippedSkinBonus(skins, d.ln);
  const safeLnObj = d.ln >= 0 ? LN[d.ln] : null;
  const lnInfo = !safeLnObj ? '👤 รอปลุก Lv.10' : `${safeLnObj.i} ${safeLnObj.n}`;
  const cost = engine.sect.pc(d);
  const needLv = CP[d.t] ?? 1e9;
  const isMaxTier = d.t >= 4;
  const lvReady = !isMaxTier && d.lv >= needLv;
  const canAsc = engine.sect.st.es >= 10 && d.t >= 2;
  const fullStatLabels = ['❤️ พลังชีวิต', '⚔️ โจมตี', '🛡️ ป้องกัน', '💨 ความเร็วเคลื่อนที่', '💫 ปราณ', '🏹 ค่ายกล'];

  const st = engine.sect.st;
  const gems = Math.floor(engine.gems);
  const matEs = Math.floor(st.es);

  const inspectedWeapon = d.eq!.weapon!;
  const weaponBc = GEAR_RARITY_COLOR[inspectedWeapon.rarity];
  const weaponEl = inspectedWeapon.element ? FORGE_ELEMENT_MAP[inspectedWeapon.element] : null;
  const weaponScore = gearScore(inspectedWeapon);
  const weaponProfile = getWeaponCombatProfile(d);
  const atkSpeed = getDiscipleAttackSpeed(d);
  const moveSpeed = getDiscipleMoveSpeed(d);
  const totalGearScore = GEAR_SLOTS.reduce((sum, sl) => {
    const it = d.eq?.[sl];
    return sum + (it ? gearScore(it) : 0);
  }, 0);
  const armorSlots = ARMOR_SLOTS;

  const hpCur = Math.max(0, Math.ceil(d.hp));
  const hpMax = Math.max(1, Math.round(stats[0]));
  const hpPct = Math.min(100, (d.hp / hpMax) * 100);
  const xpMax = Math.max(1, getDiscipleExpNeed(d.lv));
  const xpPct = isMaxTier ? 100 : lvReady ? 100 : Math.min(100, (d.ex / xpMax) * 100);
  const quest = ensureDiscipleQuest(d);
  const questPct = Math.min(100, Math.round((quest.cur / Math.max(1, quest.target)) * 100));

  const skills = getLineageSkills(d.ln);
  const isSkillUnlocked = (idx: number) =>
    idx === 0 ? d.ln >= 0 : d.ln >= 0 && d.lv >= skills[idx].unlockLv;
  const unlockedSkillCount = skills.filter((_, idx) => isSkillUnlocked(idx)).length;

  const stStatusLabel = d.ko
    ? '🤕 บาดเจ็บหนัก'
    : d.st === 'raid'
    ? `⚔️ ออกรบเกาะ ${d.isl + 1}`
    : d.st === 'heal'
    ? '💧 พักฟื้นบ่อน้ำพุปราณ'
    : d.ln === 5
    ? '⚒️ บำรุง & พร้อมรบ'
    : d.ln < 0
    ? '🧹 ช่วยงาน & ฝึกฝน'
    : '🏠 ฝึกในสำนัก';
  const stStatusClass = d.ko ? 'isKo' : d.st === 'raid' ? 'isRaid' : d.st === 'heal' ? 'isHeal' : '';
  const stewardTeamCount = engine.sect.el_().filter((q) => q.sx && q.sx.ln === 5).length;
  const sectBuildBonusPct = Math.max(0, Math.round(engine.sect.crf() * 100));

  const nextTierLabel = isMaxTier ? 'ขั้นสูงสุดแล้ว' : TN[d.t + 1] || 'ขั้นถัดไป';
  const weaponSlotLnLabel =
    inspectedWeapon.ln != null && inspectedWeapon.ln >= 0 && LN[inspectedWeapon.ln]
      ? `เฉพาะ${LN[inspectedWeapon.ln].n}`
      : 'อาวุธฝึกหัด';

  const statChipMeta = [
    { icon: '❤️', full: 'พลังชีวิต' },
    { icon: '⚔️', full: 'โจมตี' },
    { icon: '🛡️', full: 'ป้องกัน' },
    { icon: '💨', full: 'ความเร็วเคลื่อนที่' },
    { icon: '💫', full: 'ปราณ' },
    { icon: '🏹', full: 'ค่ายกล' },
  ] as const;

  const renderStatChips = (arr: number[], gridMode = false) => (
    <div className={gridMode ? 'patStatGrid' : 'profileWeaponStatRow'}>
      {statChipMeta.map((meta, idx) => {
        const val = Math.round(arr[idx] || 0);
        if (val <= 0) return null;
        return (
          <span
            key={meta.full}
            className="gearStatChip"
            title={`${meta.full} +${val.toLocaleString('en')}`}
          >
            <span className="gearStatLbl" aria-label={meta.full}>
              {meta.icon}
            </span>
            <b>+{fmtCompact(val)}</b>
          </span>
        );
      })}
    </div>
  );

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady cardDetail isProfile" onClick={(e) => e.stopPropagation()}>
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
                  <span className={`rtStBadge profileStBadge ${stStatusClass}`}>{stStatusLabel}</span>
                  {d.dao && <span className="profileBuffTag">🧘 เข้าฌาน</span>}
                  {d.bf && <span className="profileBuffTag">✨ บัฟสำนัก</span>}
                </div>
                <div className="profileSubMeta">
                  <span className="profileSubChip isRole">
                    {d.ln === 5 ? '🔧 ศิษย์สายช่าง' : d.ln < 0 ? '🥋 ศิษย์ฝึกหัด' : '🎖️ ศิษย์สายรบ'}
                  </span>
                  <span className="profileSubDot">·</span>
                  <span className="profileSubChip" style={{ color: tc }}>
                    ขั้น {TN[Math.min(4, Math.max(0, d.t || 0))]}
                  </span>
                  <span className="profileSubDot">·</span>
                  <span className="profileSubChip" style={{ color: d.ln < 0 ? '#d8c9a8' : '#9be8ff' }}>
                    {lnInfo}
                  </span>
                </div>
              </div>
            </div>

            <div className="profileCpBox">
              <span className="profileCpLbl">พลังรบรวม</span>
              <b className="profileCpVal">💥 {engine.sect.cp(d).toLocaleString('en')}</b>
            </div>
          </div>

          <div className="detailVitals">
            <div className="vitalBarBox">
              <div className="vitalBarTop">
                <span>❤️ พลังชีวิต (HP)</span>
                <b>
                  {hpCur.toLocaleString('en')} / {hpMax.toLocaleString('en')}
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
                    ? `พร้อมทะลวง → ${nextTierLabel}`
                    : `${Math.floor(d.ex)} / ${xpMax}`}
                </b>
              </div>
              <div className="vitalTrack xp">
                <i style={{ width: `${xpPct}%` }} />
              </div>
            </div>
          </div>

          <div className="profilePinnedActions">
            <div className="profilePinnedRes">
              <span>🪙 {fmtCompact(gems)}</span>
              <span>🔮 {fmtCompact(matEs)}</span>
            </div>
            <div className="profilePinnedBtns">
              {d.ln >= 0 && (
                <button
                  type="button"
                  className={`btn sm profileHeadActBtn${switchOpen ? '' : ' sec'}`}
                  title="เปลี่ยนสายพลังใหม่แบบสมดุล (คงเลเวลและขั้นเดิม)"
                  onClick={() => {
                    if (!switchOpen && targetLn === d.ln) {
                      setTargetLn((d.ln + 1) % 6);
                    }
                    setSwitchOpen((o) => !o);
                  }}
                >
                  {switchOpen ? '← กลับโปรไฟล์' : '🔄 เปลี่ยนสาย'}
                </button>
              )}
              {onOpenSkins && (
                <button
                  type="button"
                  className="btn sec sm profileHeadActBtn"
                  title="เปิดแกลลอรี่ & สุ่มสกินของสายนี้"
                  onClick={() => onOpenSkins(d.ln >= 0 ? d.ln : 0)}
                >
                  🎨 สกินสายนี้
                </button>
              )}
            </div>
          </div>

          {!switchOpen && (
            <div className="profileMobileTabs" role="tablist" aria-label="หมวดข้อมูลศิษย์">
              <button
                type="button"
                role="tab"
                aria-selected={mobileTab === 'stats'}
                className={mobileTab === 'stats' ? 'on' : ''}
                onClick={() => setMobileTab('stats')}
              >
                📊 พลัง &amp; กระบวนท่า ({unlockedSkillCount}/5)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobileTab === 'gear'}
                className={mobileTab === 'gear' ? 'on' : ''}
                onClick={() => setMobileTab('gear')}
              >
                ⚔️ อาวุธ &amp; เกราะ (5 ชิ้น)
              </button>
            </div>
          )}
        </div>

        {/* Body: Either Focused Lineage Switch Panel OR 2-Column Balanced Profile */}
        {(() => {
          const safeTarget =
            d.ln >= 0
              ? targetLn >= 0 && targetLn < 6 && targetLn !== d.ln
                ? targetLn
                : (d.ln + 1) % 6
              : 0;
          const switchCheck = d.ln >= 0 ? engine.sect.canChangeDiscipleLineage(v, safeTarget) : null;
          const switchCost = d.ln >= 0 ? engine.sect.getLineageSwitchCost(d) : null;
          const canAffordSwitch = switchCost
            ? gems >= switchCost.gems && matEs >= switchCost.es
            : false;
          const preview = d.ln >= 0 ? engine.sect.previewDiscipleLineageSwitch(v, safeTarget) : null;
          const curCp = engine.sect.cp(d);
          const cpDiff = preview ? preview.cp - curCp : 0;

          return (
            <>
              <div className="cardBody profileBody">
                {switchOpen && d.ln >= 0 && switchCost && switchCheck ? (
                  <div className="lineageSwitchPanel isFocusedModalView">
                    <div className="lineageSwitchTop">
                      <span className="lineageSwitchTitle">
                        🔄 เลือกสายพลังใหม่ (คง Lv.{d.lv} และขั้นเดิม)
                      </span>
                      <span className="profileGearCost">
                        <span className={gems >= switchCost.gems ? 'isOk' : 'isLack'}>
                          🪙{switchCost.gems.toLocaleString('en')}
                        </span>
                        <span className={matEs >= switchCost.es ? 'isOk' : 'isLack'}>
                          🔮{switchCost.es}
                        </span>
                      </span>
                    </div>

                    <div className="lineagePickGrid">
                      {LN.map((lnItem, idx) => {
                        const isCur = idx === d.ln;
                        const isSel = idx === safeTarget;
                        const lnHex = `#${lnItem.c.toString(16).padStart(6, '0')}`;
                        return (
                          <button
                            key={lnItem.n}
                            type="button"
                            disabled={isCur}
                            className={`lineagePickBtn${isSel ? ' isSel' : ''}${isCur ? ' isCur' : ''}`}
                            style={{ '--ln-col': lnHex } as CSSProperties}
                            onClick={() => setTargetLn(idx)}
                          >
                            <span>
                              {lnItem.i} {lnItem.n.replace('สาย', '')}
                            </span>
                            {isCur && <small>สายเดิม</small>}
                          </button>
                        );
                      })}
                    </div>

                    {preview && (
                      <div className="lineagePreviewBox">
                        <div className="lineagePreviewNote">{LND[safeTarget]}</div>
                        <div className="lineagePreviewCpRow">
                          <span>
                            💥 พลังรบ <b>{curCp.toLocaleString('en')}</b> →{' '}
                            <b className={cpDiff >= 0 ? 'isUp' : 'isDown'}>
                              {preview.cp.toLocaleString('en')}
                            </b>{' '}
                            <small className={cpDiff >= 0 ? 'isUp' : 'isDown'}>
                              ({cpDiff >= 0 ? `+${cpDiff.toLocaleString('en')}` : cpDiff.toLocaleString('en')})
                            </small>
                          </span>
                          <span className="lineageRuleTag">รีค่าพลังสมดุล · ไม่ลดเลเวล</span>
                        </div>
                        <div className="lineagePreviewStats">
                          {statChipMeta.map((meta, idx) => {
                            const oldVal = Math.round(stats[idx] || 0);
                            const newVal = Math.round(preview.stats[idx] || 0);
                            const diff = newVal - oldVal;
                            return (
                              <span key={meta.full} className="lineageStatPill" title={meta.full}>
                                <span>{meta.icon}</span>
                                <b>{fmtCompact(newVal)}</b>
                                {diff !== 0 && (
                                  <small className={diff > 0 ? 'isUp' : 'isDown'}>
                                    {diff > 0 ? `+${fmtCompact(diff)}` : fmtCompact(diff)}
                                  </small>
                                )}
                              </span>
                            );
                          })}
                        </div>
                        {preview.stashesWeapon && (
                          <div className="lineageStashHint">
                            🪙 อาวุธเดิม ({preview.stashesWeapon.name}) จะถูกขายเป็นเหรียญอัตโนมัติ
                          </div>
                        )}
                      </div>
                    )}

                    {!switchCheck.ok && (
                      <div className="lineageWarnMsg">⚠️ {switchCheck.reason}</div>
                    )}
                    {switchCheck.ok && !canAffordSwitch && (
                      <div className="lineageWarnMsg">
                        ⚠️ ต้องใช้ {switchCost.gems.toLocaleString('en')}🪙 และ {switchCost.es}🔮 เพื่อเปลี่ยนสาย
                      </div>
                    )}
                  </div>
                ) : (
                  <div className={`profileGrid mobileTab-${mobileTab}`}>
                    {/* Left Column: Combat Stats, Lineage Essence, 5 Lineage Skills */}
                    <div className="profileCol isStatsCol">
                      <div className="cardSection isTight">
                        <div className="cardSecHead">
                          <span>📊 ค่าพลังต่อสู้</span>
                          <span className="cardSecMeta">
                            ⏱️ {atkSpeed.hitsPerSec.toFixed(2)}/วิ · 💠 {totalGearScore.toLocaleString('en')}
                            {d.ln >= 0 && skinBonusInfo.hasBonus ? ' · 🎨 สกิน+' : ''}
                          </span>
                        </div>
                        <div className="sg isProfileStats isThreeCol" style={{ margin: 0 }}>
                          {fullStatLabels.map((lbl, idx) => (
                            <div
                              key={lbl}
                              title={
                                idx === 3
                                  ? `ความเร็วเคลื่อนที่ +${moveSpeed.bonusPct}% (รวมสายพลัง ×${moveSpeed.totalMul.toFixed(2)})`
                                  : sBonus[idx] > 0
                                  ? `อุปกรณ์ +${Math.round(bonus[idx]).toLocaleString('en')} · สกิน +${Math.round(sBonus[idx]).toLocaleString('en')}`
                                  : undefined
                              }
                            >
                              <span>{lbl.replace('ความเร็วเคลื่อนที่', 'ความเร็ว').replace('พลังชีวิต', 'HP')}</span>
                              <b>
                                {fmtCompact(stats[idx])}
                                {bonus[idx] > 0 && (
                                  <small className="statPlus">+{fmtCompact(bonus[idx])}</small>
                                )}
                                {sBonus[idx] > 0 && (
                                  <small className="statPlus isSkin" title="โบนัสจากสกินสายนี้">
                                    +{fmtCompact(sBonus[idx])}
                                  </small>
                                )}
                              </b>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="cardSection isTight">
                        <div className="cardSecHead">
                          <span>☯️ สายพลัง · เรือน · ภารกิจ Lv.{d.lv + 1}</span>
                          <span className="cardSecMeta" style={{ color: quest.cur >= quest.target ? '#8ef5ad' : '#ffd875' }}>
                            {d.ln < 0 ? `ปลุก Lv.10 (${Math.min(10, d.lv)}/10)` : quest.cur >= quest.target ? '✅ ภารกิจครบ' : `ภารกิจ ${questPct}%`}
                          </span>
                        </div>
                        <div className="profileInfoRows isCompact">
                          <div className="profileInfoItem isCompact">
                            <div className="profileInfoText isSingleLine" title={LND[d.ln] ?? LND[-1]}>
                              {LND[d.ln] ?? LND[-1]}
                              {d.ln === 5 ? ` · ช่าง ${stewardTeamCount} คน (+${sectBuildBonusPct}%)` : ''}
                            </div>
                          </div>

                          {(() => {
                            const houseBld = engine.sect.getDiscipleHouse(d);
                            const houseLv = Math.max(1, Math.min(5, houseBld?.l || d.house?.lv || 1));
                            return (
                              <div className="profileInfoItem isCompact">
                                <div className="profileInfoText isInlineQuest">
                                  <span>
                                    🏡 {d.house?.built ? `เรือน Lv.${houseLv}/5` : 'กำลังสร้างเรือน'} · {quest.icon} {quest.title} ({Math.floor(quest.cur)}/{quest.target})
                                  </span>
                                  <div className="profileMiniBarTrack">
                                    <div
                                      className={`profileMiniBarFill${quest.cur >= quest.target ? ' isDone' : ''}`}
                                      style={{ width: `${questPct}%` }}
                                    />
                                  </div>
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      </div>

                      <div className="cardSection isTight profileGrow">
                        <div className="cardSecHead">
                          <span>📜 กระบวนท่า ({unlockedSkillCount}/5)</span>
                          <span className="cardSecMeta">ปลดล็อคตามเลเวล</span>
                        </div>
                        <div className="profileSkillList isCompact">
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
                              ? `✓ ${sk.cd}วิ`
                              : '✓ อัตโนมัติ';

                            return (
                              <div
                                key={sk.slot}
                                title={sk.desc}
                                className={`profileSkillRow isCompact${unlocked ? ' on' : ' locked'}${
                                  sk.slot === 'ult' ? ' isUlt' : ''
                                }`}
                              >
                                <div className="profileSkillTop">
                                  <span className="profileSkillName">
                                    <span className="profileSkillIc">{sk.icon}</span>
                                    <b>{sk.name}</b>
                                    <small className="profileSkillTag">{slotLabel}</small>
                                  </span>
                                  <span className={`profileSkillState${unlocked ? ' on' : ''}`}>
                                    {stateTxt}
                                  </span>
                                </div>
                                <div className="profileSkillDesc isSingleLine">{sk.desc}</div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Right Column: Equipped Weapon + 4 Drop Armor Slots */}
                    <div className="profileCol isGearCol">
                      {/* Dedicated Weapon Slot Card */}
                      <div
                        className="cardSection isTight profileWeaponCard"
                        style={{ '--rar-color': weaponBc } as CSSProperties}
                      >
                        <div className="cardSecHead">
                          <span className="profileWeaponSecTitle">
                            🗡️ อาวุธประจำกาย
                            <small className="profileWeaponPow">💠 {weaponScore.toLocaleString('en')}</small>
                          </span>
                          <span className="cardSecMeta">ดรอป &amp; สวมอัตโนมัติ</span>
                        </div>

                        <div className="profileWeaponBox">
                          <div className="pacHead">
                            <GearArtwork
                              item={inspectedWeapon}
                              slot="weapon"
                              ln={d.ln}
                              className="isArmorCard"
                            />
                            <div className="pacTitleWrap">
                              <div className="pacNameLine">
                                <span className="profileGearSlotLbl">อาวุธ</span>
                                <b style={{ color: weaponBc }}>{inspectedWeapon.name}</b>
                              </div>
                              <div className="pacMetaLine">
                                <span className="profileGearLv">Lv.{inspectedWeapon.lv || 1}</span>
                                <span className="profileGearRar" style={{ color: weaponBc }}>
                                  [{GEAR_RARITY_NAME[inspectedWeapon.rarity]}]
                                </span>
                                <span className="profileWeaponChip">{weaponSlotLnLabel}</span>
                                {weaponEl && (
                                  <span
                                    className="profileWeaponChip isElement"
                                    style={{
                                      borderColor: weaponEl.primary,
                                      color: weaponEl.core,
                                    }}
                                  >
                                    {weaponEl.glyph} {weaponEl.name} · {weaponEl.bonusText}
                                  </span>
                                )}
                                {d.st === 'raid' && v.av2 && (
                                  <span className="profileWeaponChip isCharge">
                                    {v.av2.chargeHold
                                      ? `⏳ ชาร์จ ${Math.round(
                                          Math.max(
                                            0,
                                            Math.min(1, (v.av2.chargeT || 0) / Math.max(0.1, v.av2.chargeDur || 3.4))
                                          ) * 100
                                        )}%`
                                      : `⚡ ${v.av2.chg || 0}/${atkSpeed.chargeStacks}`}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div
                              className="pacFixedWeaponTag"
                              title="อาวุธดรอปจากมอนสเตอร์และสวมใส่อัตโนมัติเมื่อแกร่งกว่าเดิม"
                            >
                              <span>⚔️ อัตโนมัติ</span>
                              <small>ดรอปใช้เอง</small>
                            </div>
                          </div>

                          <div className="pacStats">{renderStatChips(inspectedWeapon.stats, true)}</div>
                        </div>

                        <div className="profileWeaponCombat">
                          <div className="profileWeaponMove">
                            <span className="profileWeaponMoveLbl">🗡️ {weaponProfile.label}</span>
                            <span className="profileWeaponMoveDesc">{weaponProfile.normalDesc}</span>
                          </div>
                          <div className="profileWeaponMove isSpecial">
                            <span className="profileWeaponMoveLbl">
                              {weaponProfile.specialAttack.icon} ชาร์จ {atkSpeed.chargeStacks} ที ·{' '}
                              {weaponProfile.specialAttack.name}
                            </span>
                            <span className="profileWeaponMoveDesc">
                              {weaponProfile.specialAttack.desc}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* 4 Drop Armor Slots */}
                      <div className="cardSection isTight profileGrow">
                        <div className="cardSecHead">
                          <span>🔰 ชุดเกราะดรอป (4 ช่อง)</span>
                          <span className="cardSecMeta">หาดรอป &amp; ใส่ดีสุดอัตโนมัติ</span>
                        </div>

                        <div className="profileArmorGrid">
                          {armorSlots.map((sl) => {
                            const it = d.eq![sl]!;
                            const bc = GEAR_RARITY_COLOR[it.rarity];
                            const armorEl = it.element ? FORGE_ELEMENT_MAP[it.element] : null;

                            return (
                              <div
                                key={sl}
                                className="profileArmorCard"
                                style={{ '--rar-color': bc } as CSSProperties}
                              >
                                <div className="pacHead">
                                  <GearArtwork
                                    item={it}
                                    slot={sl}
                                    ln={d.ln}
                                    className="isArmorCard"
                                  />
                                  <div className="pacTitleWrap">
                                    <div className="pacNameLine">
                                      <span className="profileGearSlotLbl">{GEAR_SLOT_SHORT[sl]}</span>
                                      <b style={{ color: bc }}>{it.name}</b>
                                    </div>
                                    <div className="pacMetaLine">
                                      <span className="profileGearLv">Lv.{it.lv || 1}</span>
                                      <span className="profileGearRar" style={{ color: bc }}>
                                        [{GEAR_RARITY_NAME[it.rarity]}]
                                      </span>
                                      {armorEl && (
                                        <span
                                          className="profileWeaponChip isElement"
                                          style={{
                                            borderColor: armorEl.primary,
                                            color: armorEl.core,
                                          }}
                                        >
                                          {armorEl.glyph} {armorEl.name}
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  <div className="pacArmorTop">
                                    <span
                                      className="pacFixedArmorHint"
                                      title="ชุดเกราะดรอปจากมอนสเตอร์และเปลี่ยนใส่ชิ้นที่แกร่งกว่าให้อัตโนมัติ"
                                    >
                                      ⚔️ อัตโนมัติ
                                    </span>
                                  </div>
                                </div>

                                <div className="pacStats">{renderStatChips(it.stats, true)}</div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="cardFoot profileFoot">
                {switchOpen && d.ln >= 0 && switchCost && switchCheck ? (
                  <>
                    <button
                      type="button"
                      className={`btn sm${switchCheck.ok && canAffordSwitch ? '' : ' sec'}`}
                      disabled={!switchCheck.ok || !canAffordSwitch}
                      onClick={() => {
                        if (engine.changeDiscipleLineage(vsIdx, safeTarget)) {
                          setSwitchOpen(false);
                          onRefresh();
                          onClose();
                        }
                      }}
                    >
                      ✅ ยืนยันเปลี่ยนเป็น {LN[safeTarget].i}{' '}
                      {LN[safeTarget].n.replace('สาย', '')} ({switchCost.gems}🪙+{switchCost.es}🔮)
                    </button>
                    <button
                      type="button"
                      className="btn sec sm"
                      onClick={() => setSwitchOpen(false)}
                    >
                      ยกเลิก
                    </button>
                  </>
                ) : (
                  <>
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
                      style={!canAsc ? { opacity: 0.48 } : undefined}
                      title={
                        canAsc
                          ? 'ส่งศิษย์จุติสู่สุสานเซียน เพื่อรับโบนัส EXP +6% และ DMG +4% ทั้งสำนัก'
                          : `ต้องถึงขั้น ${TN[2]} และใช้หินวิญญาณ 10 🔮 เพื่อจุติ`
                      }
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
                  </>
                )}
              </div>
            </>
          );
        })()}
      </div>
    </div>
  );
}

interface BuildingsModalProps {
  engine: SkySectEngine;
  onClose: () => void;
  onRefresh: () => void;
}

const NB_ORDER = [4, 35, 36, 37, 38, 39];
const NB_META: Record<number, { n: string; d: string }> = {
  4: { n: '📦 หอคลังโบราณ', d: 'ศาลาคลังเปิดโล่งเก็บเสบียงและทรัพยากรโบราณ & เพิ่มความจุ 🪵🪨🟤💧 +25/ขั้น' },
  35: { n: '🌿 แปลงสมุนไพรวิญญาณโบราณ', d: 'ผลิต 🪙 อัตโนมัติทุกวินาที' },
  36: { n: '🏪 ตลาดค้ายุทธภัณฑ์โบราณ', d: 'ขายอาวุธและชุดเกราะได้แพงขึ้น' },
  37: { n: '⚗️ หอปรุงโอสถโบราณ', d: 'ยาทะลวงขั้นถูกลง ศิษย์ได้ EXP เพิ่ม' },
  38: { n: '🔨 โรงหลอมศาสตราวุธโบราณ', d: 'เพิ่ม ATK / DEF ทั้งสำนัก' },
  39: { n: '🏥 เรือนหมอเทวดาโบราณ', d: 'ศิษย์บาดเจ็บฟื้น HP เร็วขึ้น' },
};

export function BuildingsModal({ engine, onClose, onRefresh }: BuildingsModalProps) {
  const autoBuild = !!engine.sect.st.au[2];
  const queue = engine.sect.getBuildQueue();
  const pinnedType = queue[0] ?? engine.sect.st.buildGoal ?? null;
  const activeBuild = engine.world.getActiveBuildProgress();
  const nextPlan = engine.sect.getBuildPlan(true, true);
  const nextTitle = nextPlan ? `${NB_META[nextPlan.t]?.n || 'อาคาร'} Lv.${nextPlan.L}` : '';
  const houseStats = engine.sect.getPersonalHouseStats();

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
      <div className="card cardSteady cardBuildings" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead bldModalHead">
          <div className="detailHeadTop">
            <h2 style={{ margin: 0 }}>🏗 ตึกสำนัก</h2>
            <span className="cardSecMeta">
              🏡 เรือนส่วนตัว {houseStats.count} หลัง (รวม Lv.{houseStats.totalLv}) · หอคลัง Lv.{engine.sect.BL(4)}
              {engine.sect.crf() > 0.005 ? ` · ⚒️ สร้างไว ×${(1 + engine.sect.crf()).toFixed(2)}` : ''}
            </span>
          </div>
          <div className="bldStatusBar isPinned">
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
                        : 'ก่อสร้างอัตโนมัติ: ปิด'}
                    </span>
                  </>
                ) : (
                  <b>🔍 กำลังตรวจหาเป้าหมายถัดไป</b>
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
                  {autoBuild ? '🤖 อัตโนมัติ: เปิด' : '🤖 อัตโนมัติ: ปิด'}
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
        </div>

        <div className="cardBody bldModalBody">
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
                    <div className="bldCardTitleWrap">
                      <span className="bldCardTitle" title={meta.n}>
                        {meta.n}
                      </span>
                      <div className="bldCardMetaLine">
                        <span className="bldCardLv">Lv.{lv}</span>
                        {(isBuildingThis || qPositions.length > 0 || isNextTarget) && (
                          <span
                            className={`bldCardState${
                              isBuildingThis ? ' isBuilding' : ' isNext'
                            }`}
                          >
                            {isBuildingThis
                              ? `· 🔨 ${activeBuild!.pct}% · ${Math.max(1, Math.ceil(activeBuild!.remSec))}วิ`
                              : qPositions.length > 0
                                ? `· 📋 คิว #${qPositions.join(', #')}`
                                : `· ${isPinned ? '📌 ' : '🎯 '}ถัดไป`}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="bldCardAct">
                      <div className="bldCardActGroup">
                        {!isBuildingThis && !activeBuild && canUp && (
                          <button
                            type="button"
                            className="btn sm bldActBtn"
                            onClick={() => {
                              engine.startBuildNow(t);
                              onRefresh();
                            }}
                          >
                            {lv === 0 ? '🏗️ สร้าง' : '🔨 อัป'}
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn sec sm bldActBtn"
                          title={
                            isBuildingThis
                              ? 'เพิ่มคิวอัปเกรดหลังนี้อีกขั้น'
                              : 'เพิ่มเข้าคิวก่อสร้างอัตโนมัติ (ตั้งคิวซ้ำหลายหลังได้)'
                          }
                          onClick={() => {
                            engine.enqueueBuildGoal(t);
                            onRefresh();
                          }}
                        >
                          ➕ คิว
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="bldCardDesc">{meta.d}</div>

                  {isBuildingThis && (
                    <div className="bldInlineProg">
                      <div className="qbProg">
                        <div
                          className="qbProgFill isBuilding"
                          style={{ width: `${Math.max(4, activeBuild!.pct)}%` }}
                        />
                      </div>
                    </div>
                  )}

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
  onOpenSkins?: () => void;
  onClose: () => void;
}

export function MasterDetailModal({
  engine,
  eraText,
  onOpenSkins,
  onClose,
}: MasterDetailModalProps) {
  const mm = engine.sect.getMasterMeta();
  const st = engine.sect.st;
  const elites = engine.sect.el_();
  const eliteCount = elites.length;
  const combatCount = elites.filter((v) => v.sx && v.sx.ln >= 0).length;
  const stewardCount = elites.filter((v) => v.sx && v.sx.ln === 5).length;
  const apprenticeCount = elites.filter((v) => v.sx && v.sx.ln < 0).length;
  const sectBuildBonusPct = Math.max(0, Math.round(engine.sect.crf() * 100));
  const totalBossKills = (st.k || []).reduce((sum, n) => sum + (n || 0), 0);
  const tombCount = st.tomb || 0;
  const polLabel = st.pol === 0 ? '🏛️ เร่งก่อสร้าง' : st.pol === 1 ? '⚔️ เน้นออกรบ' : '⚖️ สมดุล';
  const raidLabel = st.rest ? '🩹 พักฟื้นทัพ' : st.raid ? '⚔️ ออกรบอัตโนมัติ' : '🏠 พักอยู่สำนัก';

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady cardDetail isMasterProfile" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead profileHead">
          <div className="profileTopRow">
            <div className="profileIdentLeft">
              <div className="profileAvatar isMaster" style={{ '--rc': '#ffd26a' } as CSSProperties}>
                <span className="masterEmblem" aria-hidden="true">
                  {mm.icon}
                </span>
                <span className="profileAvatarLv">เจ้าสำนัก</span>
              </div>
              <div className="profileIdentMeta">
                <div className="profileNameRow">
                  <h2 style={{ margin: 0 }}>{mm.name}เจ้าสำนัก</h2>
                  <span className={`rtStBadge profileStBadge ${st.rest ? 'isHeal' : st.raid ? 'isRaid' : ''}`}>
                    {raidLabel}
                  </span>
                </div>
                <div className="profileSubMeta">
                  <span className="profileSubChip" style={{ color: '#ffd23a' }}>
                    🏯 {eraText}
                  </span>
                  <span className="profileSubDot">·</span>
                  <span className="profileSubChip" style={{ color: '#b8f5c8' }}>
                    {polLabel}
                  </span>
                </div>
              </div>
            </div>

            <div className="profileCpBox">
              <span className="profileCpLbl">พลังรบทั้งสำนัก</span>
              <b className="profileCpVal">💥 {engine.sect.sectCP().toLocaleString('en')}</b>
            </div>
          </div>

          <div className="cardActivity profileActivityStrip">
            <span>📍 {mm.activity}</span>
          </div>
        </div>

        <div className="cardBody profileBody">
          <div className="cardSection isTight">
            <div className="cardSecHead">
              <span>📊 ภาพรวมสำนักเซียนลอยฟ้า</span>
              <span className="cardSecMeta">ด่านปลดล็อค {st.un} ชั้น</span>
            </div>
            <div className="sg isProfileStats" style={{ margin: 0 }}>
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
                <span>🔮 หินวิญญาณ</span>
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

          <div className="cardSection isTight" style={{ marginTop: 6 }}>
            <div className="cardSecHead">
              <span>✨ บารมีและหน้าที่เจ้าสำนัก</span>
            </div>
            <div className="profileInfoRows">
              <div className="profileInfoItem">
                <div className="profileInfoLbl">🌀 รอยแยกมิติ</div>
                <div className="profileInfoText">
                  เมื่อศิษย์บาดเจ็บหนักบนเกาะอสูร จะคลานหลบภัยแล้วนั่งร่ายเปิดรอยแยกมิติวาร์ปกลับมารักษาตัวที่เรือนหมออัตโนมัติ
                </div>
              </div>
              <div className="profileInfoItem">
                <div className="profileInfoLbl">⚒️ กำลังคนสำนัก</div>
                <div className="profileInfoText">
                  ปลุกสาย 6 สาย {combatCount} คน (สายช่าง {stewardCount} คน) · ศิษย์ฝึกหัด Lv.1–9 {apprenticeCount} คน · เร่งก่อสร้าง +{sectBuildBonusPct}%
                </div>
              </div>
              <div className="profileInfoItem">
                <div className="profileInfoLbl">⛩️ สุสานเซียน ({tombCount} ดวงวิญญาณ)</div>
                <div className="profileInfoText">
                  โบนัสทั้งสำนัก EXP +{tombCount * 8}% · เหรียญบอส +{tombCount * 6}% · ดรอป +{tombCount * 4}% (ส่งศิษย์จุติได้จากหน้าโปรไฟล์ศิษย์)
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="cardFoot">
          {onOpenSkins && (
            <button type="button" className="btn sm" onClick={onOpenSkins}>
              🎨 แกลลอรี่สกิน
            </button>
          )}
          <button type="button" className="btn sec sm" onClick={onClose}>
            ปิดตำหนัก
          </button>
        </div>
      </div>
    </div>
  );
}
