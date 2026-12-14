import { useEffect, useRef, useState } from 'react';
import {
  COST,
  fmtMonsterRespawn,
  getIslandDiscipleCap,
  LN,
  RECRUIT_COIN_COST,
  zoneUnlockLv,
} from '../game/constants';
import type { ResourceAdjustKey, SectLabelMode, SkySectEngine } from '../game/engine';
import { PWAInstallButton, PWAUpdateButton } from './PWAInstallButton';

interface ManageModalProps {
  engine: SkySectEngine;
  initialTab?: number;
  onClose: () => void;
  onRefresh: () => void;
  onOpenSectLevel?: () => void;
}

const ZONE_PAGE_SIZE = 4;

export function ManageModal({
  engine,
  initialTab = 0,
  onClose,
  onRefresh,
  onOpenSectLevel,
}: ManageModalProps) {
  const [tab, setTab] = useState(Math.min(3, Math.max(0, initialTab)));
  const [sectSubTab, setSectSubTab] = useState<'overview' | 'forces'>('overview');
  const [zonePage, setZonePage] = useState(0);
  const [sandboxOpen, setSandboxOpen] = useState(false);
  const [adjStep, setAdjStep] = useState<number>(100);
  const [, setLiveTick] = useState(0);
  const bodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setTab(Math.min(3, Math.max(0, initialTab)));
  }, [initialTab]);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }
  }, [tab]);

  // Live refresh while modal is open so storage, node respawns, and sect activity stay current
  useEffect(() => {
    const id = window.setInterval(() => setLiveTick((t) => t + 1), 500);
    return () => window.clearInterval(id);
  }, []);

  const st = engine.sect.st;
  const el = engine.sect.el_();
  const c = COST[engine.world.stage];

  const ec = 3 * (engine.world.stage + 1);
  const canExpand =
    !!c &&
    engine.world.wood >= c[0] &&
    engine.world.stone >= c[1] &&
    engine.world.dirt >= c[2] &&
    engine.world.water >= c[3] &&
    engine.gems >= c[4] &&
    st.es >= ec;
  const wt = st.wt || 0;
  const allBossDown =
    st.un >= 4 &&
    engine.sect.bossHP.slice(0, st.un).every((a) => a.every((b) => b.hp <= 0));
  const maxLv = el.reduce((m, v) => Math.max(m, v.sx ? v.sx.lv : 1), 1);

  const prosperity = engine.sect.getProsperityInfo();
  const sectCP = engine.sect.sectCP();
  const isRaiding = !!(st.raid && !st.rest);
  const marketBonus = engine.sect.getMarketBonus();
  const marketBonusPct = Math.max(0, Math.round((marketBonus - 1) * 100));
  const cps = engine.sect.cps || 0;

  // Node counts by type on Sect Island (0=wood, 1=stone, 3=dirt, 4=water)
  const countNodes = (t: number) => {
    const list = engine.world.nodes.filter((n) => n.t === t);
    const ready = list.filter((n) => n.hp > 0).length;
    return { total: list.length, ready };
  };

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady cardManage" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead manageHead">
          <div className="manageHeadTop">
            <h2>🏯 จัดการสำนัก</h2>
            <div className="manageHeadRight">
              <div className="manageHeadMeta">
                <span>{prosperity.eraName}</span>
                <span aria-hidden="true">·</span>
                <span>💥 {sectCP.toLocaleString('en')} CP</span>
                <span aria-hidden="true">·</span>
                <span>🪙 {Math.floor(engine.gems).toLocaleString('en')}</span>
              </div>
              <button type="button" className="modalCloseX" aria-label="ปิดหน้าต่าง" onClick={onClose}>
                ✕
              </button>
            </div>
          </div>

          <div className="tabs manageTabs" style={{ marginBottom: 0 }}>
            {['⚙️ คำสั่ง', '📦 คลัง', '🏝️ สำนัก', '🐉 อสูร'].map((lbl, idx) => (
              <button
                key={lbl}
                type="button"
                className={tab === idx ? 'on' : ''}
                onClick={() => setTab(idx)}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div ref={bodyRef} className="cardBody">
          {tab === 0 && (
            <>
              <div className="cardSection">
                <div className="cardSecHead">
                  <span>⚔️ คำสั่งทัพ &amp; ทิศทางสำนัก</span>
                  <span className="cardSecMeta">
                    {st.rest
                      ? '🩹 กำลังพักฟื้นทัพ'
                      : st.raid
                      ? '⚔️ ส่งสายรบออกเกาะอสูรอัตโนมัติ'
                      : '🏠 ประจำการดูแลสำนัก'}
                  </span>
                </div>
                <div className="au" style={{ marginBottom: 6 }}>
                  <div>
                    <b>คำสั่งออกรบเกาะอสูร</b>
                    <br />
                    <small style={{ opacity: 0.8 }}>
                      ส่งศิษย์ที่ปลุกสายแล้วออกล่าบอส หรือพักฝึกในสำนัก
                    </small>
                  </div>
                  <button
                    type="button"
                    className={isRaiding ? 'on' : ''}
                    onClick={() => {
                      engine.toggleRaid();
                      onRefresh();
                    }}
                  >
                    {isRaiding ? '⚔️ กำลังออกรบ' : '🏠 พักสำนัก'}
                  </button>
                </div>

                <div className="pg" style={{ marginBottom: 0 }}>
                  {[
                    { i: 0, lbl: '🏛️ เร่งก่อสร้าง\nเน้นเศรษฐกิจ' },
                    { i: 2, lbl: '⚖️ สมดุล\nพัฒนาควบคู่' },
                    { i: 1, lbl: '⚔️ เน้นออกรบ\nส่งบุกเต็มกำลัง' },
                  ].map((p) => (
                    <button
                      key={p.i}
                      type="button"
                      className={st.pol === p.i ? 'on' : ''}
                      style={{ whiteSpace: 'pre-line' }}
                      onClick={() => {
                        engine.setPolicy(p.i);
                        onRefresh();
                      }}
                    >
                      {p.lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="cardSection">
                <div className="cardSecHead">
                  <span>🤖 ระบบอัตโนมัติ</span>
                </div>
                {[
                  {
                    idx: 0,
                    title: 'รับศิษย์เอกอัตโนมัติ',
                    desc: `รับเมื่อมีที่ว่าง (ใช้สิทธิ์ฟรีหรือ ${RECRUIT_COIN_COST}🪙)`,
                  },
                  {
                    idx: 1,
                    title: 'ทะลวงขั้นอัตโนมัติ',
                    desc: 'ทะลวงทันทีเมื่อศิษย์ EXP เต็ม',
                  },
                  {
                    idx: 2,
                    title: 'ก่อสร้างอัตโนมัติ',
                    desc: 'สร้างและอัปเกรดตึกในสำนักอัตโนมัติ',
                  },
                ].map((a) => (
                  <div key={a.idx} className="au">
                    <div>
                      <b>{a.title}</b>
                      <br />
                      <small style={{ opacity: 0.82 }}>{a.desc}</small>
                    </div>
                    <button
                      type="button"
                      className={st.au[a.idx] ? 'on' : ''}
                      onClick={() => {
                        engine.toggleAuto(a.idx);
                        onRefresh();
                      }}
                    >
                      {st.au[a.idx] ? 'เปิด' : 'ปิด'}
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 1 && (() => {
            const cap = engine.world.capR;
            const stepLabel = adjStep >= 1000 ? `${adjStep / 1000}k` : `${adjStep}`;
            const handleAdj = (key: ResourceAdjustKey, delta: number) => {
              engine.adjustResource(key, delta);
              onRefresh();
            };
            const handleAdjAll = (delta: number) => {
              engine.adjustAllResources(delta);
              onRefresh();
            };

            const nWood = countNodes(0);
            const nStone = countNodes(1);
            const nDirt = countNodes(3);
            const nWater = countNodes(4);

            const basicRes: Array<{
              key: ResourceAdjustKey;
              icon: string;
              name: string;
              val: number;
              cap: number | null;
              color: string;
              nodeLabel: string;
            }> = [
              {
                key: 'wood',
                icon: '🪵',
                name: 'ไม้ทิพย์',
                val: Math.floor(engine.world.wood),
                cap,
                color: '#78d968',
                nodeLabel: `🌳 พร้อม ${nWood.ready}/${nWood.total} ต้น`,
              },
              {
                key: 'stone',
                icon: '🪨',
                name: 'ศิลาปราณ',
                val: Math.floor(engine.world.stone),
                cap,
                color: '#b4c6dc',
                nodeLabel: `🪨 พร้อม ${nStone.ready}/${nStone.total} ก้อน`,
              },
              {
                key: 'dirt',
                icon: '🟤',
                name: 'ดินวิญญาณ',
                val: Math.floor(engine.world.dirt),
                cap,
                color: '#d49a62',
                nodeLabel: `🟤 พร้อม ${nDirt.ready}/${nDirt.total} กอง`,
              },
              {
                key: 'water',
                icon: '💧',
                name: 'น้ำวิญญาณ',
                val: Math.floor(engine.world.water),
                cap,
                color: '#58d4ff',
                nodeLabel: `💧 พร้อม ${nWater.ready}/${nWater.total} บ่อ`,
              },
              {
                key: 'food',
                icon: '🌾',
                name: 'เสบียงสำนัก',
                val: Math.floor(engine.world.food),
                cap: null,
                color: '#f2cb54',
                nodeLabel: '🌾 หล่อเลี้ยงทั้งสำนัก',
              },
            ];

            const readyNodesCount = nWood.ready + nStone.ready + nDirt.ready + nWater.ready;
            const totalNodesCount = nWood.total + nStone.total + nDirt.total + nWater.total;

            return (
              <div className="whClassicWrap">
                <div className="whBanner">
                  <div className="whBannerStats">
                    <div className="whBannerStat">
                      <span className="whBannerK">📦 หอคลัง Lv.{engine.sect.BL(4)}</span>
                      <b className="whBannerV">สูงสุด {cap.toLocaleString('en')}/ชนิด</b>
                    </div>
                    <div className="whBannerStat">
                      <span className="whBannerK">🌿 สมุนไพร Lv.{engine.sect.BL(35)}</span>
                      <b className="whBannerV">+{cps.toFixed(1)} 🪙/วิ</b>
                    </div>
                    <div className="whBannerStat">
                      <span className="whBannerK">🏪 ตลาด Lv.{engine.sect.BL(36)}</span>
                      <b className="whBannerV">ขายยุทธภัณฑ์ +{marketBonusPct}%</b>
                    </div>
                  </div>
                  <div className="whBannerActs">
                    <button
                      type="button"
                      className={`btn sec sm${sandboxOpen ? ' isActiveToggle' : ''}`}
                      title="ปรับจำนวนทรัพยากรสำนักโดยตรง"
                      onClick={() => setSandboxOpen(true)}
                    >
                      🎛️ ปรับทรัพยากร
                    </button>
                  </div>
                </div>

                <div className="cardSection">
                  <div className="cardSecHead">
                    <span>🪵 ทรัพยากรพื้นฐาน</span>
                    <span className="cardSecMeta">
                      จุดเก็บพร้อมใช้ {readyNodesCount}/{totalNodesCount} จุด
                    </span>
                  </div>
                  <div className="whGrid isFive">
                    {basicRes.map((r) => {
                      const pct = r.cap
                        ? Math.max(0, Math.min(100, Math.round((r.val / r.cap) * 100)))
                        : 100;
                      const isNearCap = r.cap != null && pct >= 90;
                      return (
                        <div key={r.name} className={`whCard${isNearCap ? ' isNearCap' : ''}`}>
                          <div className="whCardTop">
                            <span>
                              {r.icon} {r.name}
                            </span>
                            <span className="whVal">
                              {r.val.toLocaleString('en')}
                              {r.cap != null && <small>/{r.cap.toLocaleString('en')}</small>}
                            </span>
                          </div>
                          {r.cap != null && (
                            <div className="whBar">
                              <div
                                className="whBarFill"
                                style={{
                                  width: `${pct}%`,
                                  background: isNearCap ? '#f4c654' : r.color,
                                }}
                              />
                            </div>
                          )}
                          <div className="whMetaLine">
                            <span>{r.nodeLabel}</span>
                            {r.cap != null ? (
                              <span className={isNearCap ? 'isWarnText' : ''}>
                                {isNearCap ? `เต็ม ${pct}%` : `${pct}%`}
                              </span>
                            ) : (
                              <span>ไม่จำกัด</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="cardSection">
                  <div className="cardSecHead">
                    <span>💰 ท้องพระคลัง</span>
                  </div>
                  <div className="whTreasuryRow">
                    <div className="whTreasuryCard">
                      <div className="whCardTop">
                        <span>🪙 เหรียญสำนัก</span>
                        <span className="whVal">
                          {Math.floor(engine.gems).toLocaleString('en')}
                        </span>
                      </div>
                      <div className="whSub">สร้างตึก · ทะลวงขั้น · รับศิษย์</div>
                    </div>
                    <div className="whTreasuryCard">
                      <div className="whCardTop">
                        <span>🔮 แก่นอสูร</span>
                        <span className="whVal">
                          {Math.floor(st.es).toLocaleString('en')}
                        </span>
                      </div>
                      <div className="whSub">ขยายเกาะ · เปลี่ยนสาย · พัฒนาสำนัก</div>
                    </div>
                  </div>
                </div>

                <div className="whAutoNote">
                  ⚔️ ยุทธภัณฑ์อัตโนมัติ: สวมชิ้นแกร่งสุดทันที · ขายชิ้นส่วนเกินเข้าคลังอัตโนมัติ
                </div>

                {sandboxOpen && (
                  <div className="detailInspectBackdrop" onClick={() => setSandboxOpen(false)}>
                    <div className="detailInspectSheet whSandboxSheet" onClick={(e) => e.stopPropagation()}>
                      <div className="detailInspectHead">
                        <b>🎛️ ปรับทรัพยากรสำนัก</b>
                        <button
                          type="button"
                          className="detailInspectClose"
                          aria-label="ปิดตัวปรับทรัพยากร"
                          onClick={() => setSandboxOpen(false)}
                        >
                          ✕
                        </button>
                      </div>

                      <div className="whStepBar">
                        <div className="whStepGroup">
                          <span className="whStepLabel">ขั้นปรับ:</span>
                          {[10, 100, 1000, 10000].map((v) => (
                            <button
                              key={v}
                              type="button"
                              className={`whStepBtn${adjStep === v ? ' isOn' : ''}`}
                              onClick={() => setAdjStep(v)}
                            >
                              ±{v.toLocaleString('en')}
                            </button>
                          ))}
                        </div>
                        <div className="whStepGroup">
                          <button
                            type="button"
                            className="whAdjBtn isSub"
                            onClick={() => handleAdjAll(-adjStep)}
                          >
                            −ทั้งหมด
                          </button>
                          <button
                            type="button"
                            className="whAdjBtn isAdd"
                            onClick={() => handleAdjAll(adjStep)}
                          >
                            +ทั้งหมด
                          </button>
                        </div>
                      </div>

                      <div className="whSandboxGrid">
                        {[
                          ...basicRes.map((r) => ({
                            key: r.key,
                            icon: r.icon,
                            name: r.name,
                            val: r.val,
                          })),
                          {
                            key: 'gems' as ResourceAdjustKey,
                            icon: '🪙',
                            name: 'เหรียญสำนัก',
                            val: Math.floor(engine.gems),
                          },
                          {
                            key: 'es' as ResourceAdjustKey,
                            icon: '🔮',
                            name: 'แก่นอสูร',
                            val: Math.floor(st.es),
                          },
                        ].map((item) => (
                          <div key={item.key} className="whSandboxRow">
                            <span className="whSandboxName">
                              {item.icon} {item.name}
                            </span>
                            <b className="whSandboxVal">{item.val.toLocaleString('en')}</b>
                            <div className="whAdjRow">
                              <button
                                type="button"
                                className="whAdjBtn isSub"
                                disabled={item.val <= 0}
                                onClick={() => handleAdj(item.key, -adjStep)}
                              >
                                −{stepLabel}
                              </button>
                              <button
                                type="button"
                                className="whAdjBtn isAdd"
                                onClick={() => handleAdj(item.key, adjStep)}
                              >
                                +{stepLabel}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="detailInspectFoot">
                        <button
                          type="button"
                          className="btn sec sm"
                          onClick={() => setSandboxOpen(false)}
                        >
                          เสร็จสิ้น
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {tab === 2 && (() => {
            const stage = engine.world.stage;
            const stageNames = ['ฐานเริ่มต้น', 'ขยายรอบ 1', 'ขยายรอบ 2', 'ขยายรอบ 3', 'เกาะสมบูรณ์'];
            const totalTiles = engine.world.tl.length;
            const readyNodes = engine.world.nodes.filter((n) => n.hp > 0).length;
            const totalNodes = engine.world.nodes.length;
            const totalBossKills = (st.k || []).reduce((sum, n) => sum + (n || 0), 0);
            const tombCount = st.tomb || 0;
            const activeBuild = engine.world.getActiveBuildProgress();

            const eraSpan =
              prosperity.nextEraScore != null
                ? Math.max(1, prosperity.nextEraScore - prosperity.prevEraScore)
                : 1;
            const eraPct =
              prosperity.nextEraScore != null
                ? Math.max(
                    0,
                    Math.min(
                      100,
                      Math.round(((prosperity.score - prosperity.prevEraScore) / eraSpan) * 100)
                    )
                  )
                : 100;

            const expReqs = c
              ? [
                  { ic: '🪵', have: Math.floor(engine.world.wood), need: c[0] },
                  { ic: '🪨', have: Math.floor(engine.world.stone), need: c[1] },
                  { ic: '🟤', have: Math.floor(engine.world.dirt), need: c[2] },
                  { ic: '💧', have: Math.floor(engine.world.water), need: c[3] },
                  { ic: '🪙', have: Math.floor(engine.gems), need: c[4] },
                  { ic: '🔮', have: Math.floor(st.es), need: ec },
                ]
              : [];
            const expReadyPct = expReqs.length
              ? Math.round(
                  (expReqs.reduce((s, r) => s + Math.min(1, r.have / Math.max(1, r.need)), 0) /
                    expReqs.length) *
                    100
                )
              : 100;

            const apprentices = el.filter((v) => v.sx && v.sx.ln < 0);
            const lineageRows = LN.map((ln, idx) => {
              const members = el.filter((v) => v.sx && v.sx.ln === idx);
              const raiding = members.filter((v) => v.sx?.st === 'raid').length;
              return { idx, name: ln.n, icon: ln.i, count: members.length, raiding };
            });

            const mktPct = Math.max(0, Math.round((marketBonus - 1) * 100));
            const pillDiscPct = Math.round(engine.sect.pdisc() * 100);
            const forgePct = Math.max(0, Math.round((engine.sect.fgm() - 1) * 100));
            const clinicLv = engine.sect.BL(39);
            const clinicPct = clinicLv
              ? (0.5 + 0.5 * Math.min(1, clinicLv / 30)).toFixed(1)
              : '0';

            const bldSummary = [
              {
                t: 4,
                icon: '📦',
                name: 'หอคลัง',
                lv: engine.sect.BL(4),
                bonus: `จุ +${engine.sect.BL(4) * 25}`,
              },
              {
                t: 35,
                icon: '🌿',
                name: 'แปลงสมุนไพร',
                lv: engine.sect.BL(35),
                bonus: `+${cps.toFixed(1)} 🪙/วิ`,
              },
              {
                t: 36,
                icon: '🏪',
                name: 'ตลาดยุทธภัณฑ์',
                lv: engine.sect.BL(36),
                bonus: `ขาย +${mktPct}%`,
              },
              {
                t: 37,
                icon: '⚗️',
                name: 'หอปรุงโอสถ',
                lv: engine.sect.BL(37),
                bonus: `ลด −${pillDiscPct}%`,
              },
              {
                t: 38,
                icon: '🔨',
                name: 'โรงหลอมอาวุธ',
                lv: engine.sect.BL(38),
                bonus: `พลัง +${forgePct}%`,
              },
              {
                t: 39,
                icon: '🏥',
                name: 'เรือนหมอเทวดา',
                lv: clinicLv,
                bonus: clinicLv ? `ฟื้น ${clinicPct}%/วิ` : 'ยังไม่สร้าง',
              },
              {
                t: 46,
                icon: '🏡',
                name: 'เรือนศิษย์',
                lv: engine.sect.getPersonalHouseStats().totalLv,
                bonus: `${engine.sect.getPersonalHouseStats().count} หลัง`,
              },
            ];

            return (
              <div className={`sectLayoutWrap mobileSect-${sectSubTab}`}>
                <div className="sectMobileSubTabs" role="tablist" aria-label="หมวดข้อมูลสำนัก">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={sectSubTab === 'overview'}
                    className={sectSubTab === 'overview' ? 'on' : ''}
                    onClick={() => setSectSubTab('overview')}
                  >
                    🏝️ ภาพรวม &amp; ขยายเกาะ
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={sectSubTab === 'forces'}
                    className={sectSubTab === 'forces' ? 'on' : ''}
                    onClick={() => setSectSubTab('forces')}
                  >
                    👥 กำลังพล &amp; ตึก
                  </button>
                </div>

                {/* 1. Sect Identity & Era Progress */}
                <div className="sectHeroCard sectViewOverview">
                  <div className="sectHeroTop">
                    <div className="sectHeroTitle">
                      <span className="sectHeroEra">{prosperity.eraName}</span>
                      <span className="sectHeroSub">
                        เกาะ {stage + 1}/5 ({totalTiles} ช่อง · จุดเก็บ {readyNodes}/{totalNodes}) · 🌐 +{wt} · สร้างไว ×
                        {(1 + engine.sect.crf()).toFixed(2)}
                      </span>
                    </div>
                    <div className="sectEraBarMeta">
                      <span>
                        คะแนน <b>{prosperity.score}</b>
                      </span>
                      <span>
                        {prosperity.nextEraScore != null
                          ? `ถัดไป ${prosperity.nextEraName} (${prosperity.score}/${prosperity.nextEraScore})`
                          : '✨ ยุคสูงสุด'}
                      </span>
                    </div>
                  </div>

                  <div className="whBar">
                    <div
                      className="whBarFill"
                      style={{ width: `${eraPct}%`, background: '#ffd24a' }}
                    />
                  </div>

                  <div className="sectKpiGrid">
                    <div className="sectKpi">
                      <span>🌟 ศิษย์เอก</span>
                      <b>
                        {el.length}/{engine.world.eliteCap}
                      </b>
                    </div>
                    <div className="sectKpi">
                      <span>🏡 ชาวบ้านธรรมดา</span>
                      <b>{engine.sect.getSectVillagers().length} คน</b>
                    </div>
                    <div className="sectKpi">
                      <span>💥 พลังรบรวม</span>
                      <b>{sectCP.toLocaleString('en')}</b>
                    </div>
                    <div className="sectKpi">
                      <span>🐉 ปราบบอส</span>
                      <b>
                        {totalBossKills} ({st.un} เกาะ)
                      </b>
                    </div>
                  </div>
                  {(() => {
                    const sb = engine.sect.getSectLevelBuffs();
                    const claimable = engine.sect.getSectClaimableCount();
                    return (
                      <div className="sectManageLvBar">
                        <span>
                          {sb.icon} สำนัก Lv.{sb.lv} <b>「{sb.title}」</b> · รบ +{sb.combatPct}% · ทำงาน +{sb.workSpdPct}%
                        </span>
                        {onOpenSectLevel && (
                          <button
                            type="button"
                            className={`btn sm${claimable > 0 ? '' : ' sec'}`}
                            onClick={onOpenSectLevel}
                          >
                            {claimable > 0 ? `🎁 รับรางวัล (${claimable})` : '📋 เลเวล & ภารกิจ'}
                          </button>
                        )}
                      </div>
                    );
                  })()}
                </div>

                <div className="sectBentoGrid">
                  {/* 2. Sky Island Expansion */}
                  <div className="cardSection isCompactSec sectViewOverview">
                    <div className="cardSecHead">
                      <span>🏝️ ขยายเกาะ (ขั้น {stage + 1}/5)</span>
                      <span className="cardSecMeta">
                        {c
                          ? `+${Math.max(0, getIslandDiscipleCap(stage + 1) - getIslandDiscipleCap(stage))} ศิษย์ · +30 จุ`
                          : 'สูงสุดแล้ว'}
                      </span>
                    </div>

                    <div className="sectStageRail">
                      {stageNames.map((nm, idx) => {
                        const done = idx < stage;
                        const current = idx === stage;
                        return (
                          <div
                            key={nm}
                            className={`sectStageStep${done ? ' isDone' : ''}${
                              current ? ' isCurrent' : ''
                            }`}
                          >
                            <span className="sectStageDot">{done ? '✓' : idx + 1}</span>
                            <span className="sectStageLbl">{nm}</span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="sectExpandRow">
                      <div style={{ minWidth: 0, flex: 1 }}>
                        {c ? (
                          <>
                            <div className="expReqChips" style={{ marginTop: 0 }}>
                              {expReqs.map((r) => (
                                <span
                                  key={r.ic}
                                  className={r.have >= r.need ? 'isOk' : 'isLack'}
                                >
                                  {r.ic} {r.have.toLocaleString('en')}/{r.need.toLocaleString('en')}
                                </span>
                              ))}
                            </div>
                            <div className="whBar" style={{ marginTop: 4 }}>
                              <div
                                className="whBarFill"
                                style={{
                                  width: `${expReadyPct}%`,
                                  background: canExpand ? '#6cf0a0' : '#d89b38',
                                }}
                              />
                            </div>
                          </>
                        ) : (
                          <div style={{ fontSize: 11, color: '#9ff2af', fontWeight: 700 }}>
                            ✨ ขยายเกาะลอยฟ้าครบทุกขั้นสูงสุดแล้ว!
                          </div>
                        )}
                      </div>
                      {c && (
                        <span className={`sectExpandPct${canExpand ? ' isReady' : ''}`}>
                          {canExpand ? '✅ พร้อม!' : `${expReadyPct}%`}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 3. Lineages & Disciples Breakdown */}
                  <div className="cardSection isCompactSec sectViewForces">
                    <div className="cardSecHead">
                      <span>👥 กำลังพล 6 สายพลัง</span>
                      <span className="cardSecMeta">ศิษย์เอก {el.length}/{engine.world.eliteCap}</span>
                    </div>

                    <div className="sectLineageGrid">
                      {lineageRows.map((ln) => (
                        <div
                          key={ln.idx}
                          className={`sectLineageChip${ln.count === 0 ? ' isZero' : ''}`}
                        >
                          <div className="sectLineageTop">
                            <span>
                              {ln.icon} {ln.name.replace('สาย', '')}
                            </span>
                            <b>{ln.count}</b>
                          </div>
                          <div className="sectLineageSub">
                            {ln.count === 0
                              ? 'ว่าง'
                              : ln.idx === 5
                              ? `ช่าง ${ln.count - ln.raiding} · รบ ${ln.raiding}`
                              : `รบ ${ln.raiding} · พัก ${ln.count - ln.raiding}`}
                          </div>
                        </div>
                      ))}
                      <div
                        className={`sectLineageChip isApprenticeSpan${apprentices.length === 0 ? ' isZero' : ''}`}
                      >
                        <div className="sectLineageTop">
                          <span>🥋 ศิษย์ฝึกหัด Lv.1–9</span>
                          <b>{apprentices.length}</b>
                        </div>
                        <div className="sectLineageSub">ช่วยตัดไม้ ขุดหิน ตักน้ำ และสร้างตึก</div>
                      </div>
                    </div>
                  </div>

                  {/* 4. Buildings & Immortal Tomb Legacy */}
                  <div className="cardSection isCompactSec sectViewForces sectBentoFullRight">
                    <div className="cardSecHead">
                      <span>
                        🏗 สิ่งปลูกสร้างหลัก
                        {activeBuild ? ` · 🔨 ${activeBuild.title} (${activeBuild.pct}%)` : ''}
                      </span>
                      <span className="cardSecMeta">สุสานเซียน {tombCount} แผ่น</span>
                    </div>

                    <div className="sectBldGrid">
                      {bldSummary.map((b) => (
                        <div key={b.t} className="sectBldChip">
                          <div className="sectBldTop">
                            <span>
                              {b.icon} {b.name.replace('โบราณ', '')}
                            </span>
                            <b>Lv.{b.lv}</b>
                          </div>
                          <div className="sectBldSub">{b.bonus}</div>
                        </div>
                      ))}
                      <div className="sectBldChip isTomb">
                        <div className="sectBldTop">
                          <span>⛩️ สุสานเซียน</span>
                          <b>{tombCount} แผ่น</b>
                        </div>
                        <div className="sectBldSub">
                          EXP +{tombCount * 8}% · บอส +{tombCount * 6}% · ดรอป +{tombCount * 4}%
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {tab === 3 && (
            <>
              <div className="cardSection">
                <div className="cardSecHead">
                  <span>🌐 ระดับโลกอสูร +{wt}</span>
                  <span className="cardSecMeta">ปลดล็อค {st.un} เกาะ</span>
                </div>
                <div className="au" style={{ marginBottom: 0 }}>
                  <div>
                    <b>ความแกร่งและอัตราของดรอป</b>
                    <br />
                    <small style={{ opacity: 0.85 }}>
                      มอนแกร่ง ×{Math.pow(2.5, wt).toFixed(1)} · ดรอป ×{Math.pow(2, wt)}
                    </small>
                  </div>
                  {allBossDown ? (
                    <span className="sectExpandPct isReady">✨ พร้อมจุติโลกอสูร +{wt + 1}</span>
                  ) : (
                    <span className="cardSecMeta">ปราบบอสครบทุกเกาะที่เปิดเพื่อจุติ</span>
                  )}
                </div>
              </div>

              <div className="cardSection">
                <div className="cardSecHead">
                  <span>🐉 หมู่เกาะอสูร ({engine.sect.IS.length} แห่ง)</span>
                  {engine.sect.IS.length > ZONE_PAGE_SIZE && (() => {
                    const totalZonePages = Math.max(
                      1,
                      Math.ceil(engine.sect.IS.length / ZONE_PAGE_SIZE)
                    );
                    const safeZP = Math.min(zonePage, totalZonePages - 1);
                    return (
                      <div className="inlinePager">
                        <button
                          type="button"
                          className="btn sec sm"
                          disabled={safeZP <= 0}
                          onClick={() => setZonePage((p) => Math.max(0, p - 1))}
                        >
                          ◀
                        </button>
                        <span>
                          {safeZP + 1}/{totalZonePages}
                        </span>
                        <button
                          type="button"
                          className="btn sec sm"
                          disabled={safeZP >= totalZonePages - 1}
                          onClick={() => setZonePage((p) => Math.min(totalZonePages - 1, p + 1))}
                        >
                          ▶
                        </button>
                      </div>
                    );
                  })()}
                </div>
                <div className="zoneGrid" style={{ marginTop: 0 }}>
                  {(() => {
                    const totalZonePages = Math.max(
                      1,
                      Math.ceil(engine.sect.IS.length / ZONE_PAGE_SIZE)
                    );
                    const safeZP = Math.min(zonePage, totalZonePages - 1);
                    return engine.sect.IS.slice(
                      safeZP * ZONE_PAGE_SIZE,
                      (safeZP + 1) * ZONE_PAGE_SIZE
                    ).map((z, idx) => {
                      const i = safeZP * ZONE_PAGE_SIZE + idx;
                      const locked = i >= st.un;
                      const bossEntry = engine.sect.bossHP[i]?.[0];
                      const hp = bossEntry?.hp ?? 0;
                      const bossRs = bossEntry?.rs ?? 0;
                      const full = z.hp * (st.m[i] ?? 1);
                      const reqLv = zoneUnlockLv(i);
                      const prevOk = i === 0 || (st.k[i - 1] || 0) > 0;
                      return (
                        <div
                          key={`${i}-${z.n}`}
                          className={`zoneCard${locked ? ' isLocked' : ''}`}
                        >
                          <div className="zoneCardHead">
                            <div style={{ fontWeight: 700, color: locked ? '#cfdcf0' : '#ffe8a3' }}>
                              {locked ? '🌫️ ' : ''}
                              {i + 1}. {z.n} ({z.lr})
                            </div>
                            <button
                              type="button"
                              className="zoneJumpBtn"
                              onClick={() => {
                                engine.focusZone(i);
                                onClose();
                              }}
                            >
                              {locked ? '🌫️ ส่องหมอก' : '👁️ ดู'}
                            </button>
                          </div>
                          {locked ? (
                            <>
                              <div style={{ fontSize: 10.5, color: '#b7cbe6', marginTop: 2 }}>
                                🔒 ปกคลุมด้วยหมอกทมิฬ
                              </div>
                              <div style={{ fontSize: 10, color: '#dce6f5', marginTop: 2 }}>
                                {i > 0 ? `ปราบบอสชั้น ${i} ${prevOk ? '✅' : '⏳'} · ` : ''}
                                ศิษย์ Lv.{maxLv}/{reqLv} {maxLv >= reqLv ? '✅' : '⏳'}
                              </div>
                            </>
                          ) : (
                            <>
                              <div style={{ fontSize: 10.5, opacity: 0.88, marginTop: 2 }}>
                                {hp > 0
                                  ? `บอส HP: ${Math.max(0, Math.ceil(hp)).toLocaleString('en')} / ${Math.ceil(full).toLocaleString('en')}`
                                  : `✨ บอสเกิดใหม่ใน ${fmtMonsterRespawn(bossRs)}`}
                              </div>
                              <div style={{ fontSize: 10, color: '#b8f5c8', marginTop: 1 }}>
                                ฆ่าแล้ว: {st.k[i] || 0} ครั้ง
                              </div>
                            </>
                          )}
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="cardFoot">
          {tab === 2 && c && (
            <button
              type="button"
              className={`btn sm${canExpand ? '' : ' sec'}`}
              disabled={!canExpand}
              onClick={() => {
                engine.expandIsland();
                onRefresh();
              }}
            >
              🏝️ ขยายเกาะขั้น {engine.world.stage + 2}/5
            </button>
          )}

          {tab === 3 && allBossDown && (
            <button
              type="button"
              className="btn sm"
              onClick={() => {
                engine.sect.tierUp();
                onRefresh();
              }}
            >
              🌐 จุติโลกอสูร +{wt + 1}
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

interface SettingsModalProps {
  engine: SkySectEngine;
  lastSaveInfo: string;
  labelMode: SectLabelMode;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onRefresh: () => void;
  onClose: () => void;
  onOpenHowToPlay: () => void;
  onReturnHome: () => void;
}

export function SettingsModal({
  engine,
  lastSaveInfo,
  labelMode,
  isFullscreen,
  onToggleFullscreen,
  onRefresh,
  onClose,
  onOpenHowToPlay,
  onReturnHome,
}: SettingsModalProps) {
  const [mvol, setMvol] = useState(engine.audio.mvol);
  const [svol, setSvol] = useState(engine.audio.svol);
  const [mute, setMute] = useState(!!engine.audio.mute);
  const [saveIoOpen, setSaveIoOpen] = useState(false);
  const [saveCode, setSaveCode] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const syncAudio = (m: number, s: number, mu: boolean) => {
    setMvol(m);
    setSvol(s);
    setMute(mu);
    engine.setAudio(m, s, mu);
  };

  const handleCopySave = () => {
    if (!saveCode.trim()) return;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(saveCode)
        .then(() => engine.toast('คัดลอกรหัสเซฟแล้ว'))
        .catch(() => engine.toast('กรุณาคัดลอกจากช่องข้อความด้วยตนเอง'));
    } else {
      engine.toast('กรุณาคัดลอกจากช่องข้อความด้วยตนเอง');
    }
  };

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady cardSettings" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead hasCloseBtn">
          <h2>⚙️ ตั้งค่า</h2>
          <button type="button" className="modalCloseX" aria-label="ปิดหน้าต่าง" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="cardBody setBody">
          <div className="cardSection">
            <div className="cardSecHead">
              <span>🖥️ การแสดงผล &amp; เสียงเกม</span>
            </div>
            <div className="setToggleGrid">
              <div className="setToggleItem">
                <span className="setToggleLabel">⛶ หน้าจอ</span>
                <button
                  type="button"
                  data-fs-toggle="1"
                  className={`btn sm${isFullscreen ? '' : ' sec'}`}
                  onClick={onToggleFullscreen}
                >
                  {isFullscreen ? 'เต็มจอ' : 'ขยายเต็มจอ'}
                </button>
              </div>
              <div className="setToggleItem">
                <span className="setToggleLabel">{mute ? '🔇' : '🔊'} เสียงเกม</span>
                <button
                  type="button"
                  className={`btn sm${mute ? ' sec' : ''}`}
                  onClick={() => syncAudio(mvol, svol, !mute)}
                >
                  {mute ? 'ปิดอยู่' : 'เปิดอยู่'}
                </button>
              </div>
              <div className="setToggleItem">
                <span className="setToggleLabel">🏷️ ป้ายบนเกาะ</span>
                <button
                  type="button"
                  className={`btn sm${labelMode === 'off' ? ' sec' : ''}`}
                  title="สลับการแสดงป้ายชื่อบนเกาะ: กระชับ / ทั้งหมด / ซ่อน"
                  onClick={() => {
                    engine.cycleLabelMode();
                    onRefresh();
                  }}
                >
                  {labelMode === 'clean'
                    ? 'กระชับ'
                    : labelMode === 'off'
                      ? 'ซ่อน'
                      : 'ทั้งหมด'}
                </button>
              </div>
            </div>
            <div className="setInstallRow">
              <PWAUpdateButton
                variant="settings"
                onBeforeUpdate={() => engine.saveGame(false)}
                onStatusMessage={(msg) => engine.toast(msg)}
              />
              <PWAInstallButton
                variant="settings"
                onInstalled={() => engine.toast('ติดตั้งแอปลงเครื่องแล้ว!')}
              />
            </div>
          </div>

          <div className="cardSection">
            <div className="cardSecHead">
              <span>🎚️ ระดับเสียง</span>
              <span className="cardSecMeta">{mute ? 'ปิดเสียงทั้งหมดอยู่' : 'เปิดเสียง'}</span>
            </div>
            <div className={`setSliderGrid${mute ? ' isMuted' : ''}`}>
              <div className="setSliderItem">
                <div className="setSliderHead">
                  <span>🎵 เพลงประกอบ</span>
                  <span className="setSliderVal">{Math.round(mvol * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  aria-label="ระดับเสียงเพลงประกอบ"
                  value={Math.round(mvol * 100)}
                  onChange={(e) => syncAudio(Number(e.target.value) / 100, svol, mute)}
                />
              </div>
              <div className="setSliderItem">
                <div className="setSliderHead">
                  <span>🔊 เอฟเฟกต์</span>
                  <span className="setSliderVal">{Math.round(svol * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  aria-label="ระดับเสียงเอฟเฟกต์"
                  value={Math.round(svol * 100)}
                  onChange={(e) => syncAudio(mvol, Number(e.target.value) / 100, mute)}
                />
              </div>
            </div>
          </div>

          <div className="cardSection">
            <div className="cardSecHead">
              <span>💾 ข้อมูลเซฟ &amp; ช่วยเหลือ</span>
              <span className="cardSecMeta">{lastSaveInfo}</span>
            </div>

            <div className="setActionGrid isThree">
              <button
                type="button"
                className="btn sec sm"
                onClick={() => {
                  engine.saveGame(true);
                }}
              >
                💾 บันทึกทันที
              </button>
              <button
                type="button"
                className={`btn sm${saveIoOpen ? '' : ' sec'}`}
                onClick={() => {
                  setConfirmReset(false);
                  setSaveCode(engine.exportSaveCode());
                  setSaveIoOpen(true);
                }}
              >
                📤 ส่งออก / นำเข้า
              </button>
              <button
                type="button"
                className="btn sec sm isDanger"
                onClick={() => {
                  setSaveIoOpen(false);
                  setConfirmReset(true);
                }}
              >
                🗑 ล้างเซฟ
              </button>
            </div>
          </div>
        </div>

        {saveIoOpen && (
          <div className="detailInspectBackdrop" onClick={() => setSaveIoOpen(false)}>
            <div className="detailInspectSheet isCompactSheet" onClick={(e) => e.stopPropagation()}>
              <div className="detailInspectHead">
                <b>📤 ส่งออก / นำเข้ารหัสเซฟ</b>
                <button
                  type="button"
                  className="detailInspectClose"
                  aria-label="ปิดหน้าต่างเซฟ"
                  onClick={() => setSaveIoOpen(false)}
                >
                  ✕
                </button>
              </div>
              <textarea
                className="setSaveTextarea"
                value={saveCode}
                onChange={(e) => setSaveCode(e.target.value)}
                rows={4}
                placeholder="วางรหัสเซฟที่นี่เพื่อนำเข้า หรือคัดลอกรหัสเพื่อสำรอง..."
              />
              <div className="detailInspectFoot">
                <button
                  type="button"
                  className="btn sm"
                  onClick={() => {
                    if (!engine.importSaveCode(saveCode)) {
                      engine.toast('รหัสเซฟไม่ถูกต้อง');
                    }
                  }}
                >
                  📥 นำเข้า &amp; โหลด
                </button>
                <button type="button" className="btn sec sm" onClick={handleCopySave}>
                  📋 คัดลอก
                </button>
                <button
                  type="button"
                  className="btn sec sm"
                  onClick={() => setSaveIoOpen(false)}
                >
                  ปิด
                </button>
              </div>
            </div>
          </div>
        )}

        {confirmReset && (
          <div className="detailInspectBackdrop" onClick={() => setConfirmReset(false)}>
            <div className="detailInspectSheet isCompactSheet isDangerSheet" onClick={(e) => e.stopPropagation()}>
              <div className="detailInspectHead">
                <b>⚠️ ยืนยันการล้างข้อมูลเซฟ</b>
                <button
                  type="button"
                  className="detailInspectClose"
                  aria-label="ปิดหน้าต่างยืนยัน"
                  onClick={() => setConfirmReset(false)}
                >
                  ✕
                </button>
              </div>
              <p className="setWarnText">
                การล้างเซฟจะลบความคืบหน้า ศิษย์ และยุทธภัณฑ์ทั้งหมดเพื่อเริ่มเกมใหม่ ยืนยันหรือไม่?
              </p>
              <div className="detailInspectFoot">
                <button
                  type="button"
                  className="btn sm isDangerSolid"
                  onClick={() => engine.resetSaveAndReload()}
                >
                  ยืนยันล้างเซฟ
                </button>
                <button
                  type="button"
                  className="btn sec sm"
                  onClick={() => setConfirmReset(false)}
                >
                  ยกเลิก
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="cardFoot">
          <button type="button" className="btn sec sm" onClick={onOpenHowToPlay}>
            ❓ วิธีเล่น
          </button>
          <button type="button" className="btn sec sm" onClick={onReturnHome}>
            🏠 หน้าแรก
          </button>
          <button type="button" className="btn sm" onClick={onClose}>
            ▶ กลับสู่เกม
          </button>
        </div>
      </div>
    </div>
  );
}
