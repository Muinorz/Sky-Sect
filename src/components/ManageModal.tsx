import { useEffect, useState } from 'react';
import {
  COST,
  fmtMonsterRespawn,
  getIslandDiscipleCap,
  LN,
  RECRUIT_COIN_COST,
  zoneUnlockLv,
} from '../game/constants';
import { GEAR_RARITY_COLOR, GEAR_RARITY_NAME } from '../game/gear';
import type { ResourceAdjustKey, SectLabelMode, SkySectEngine } from '../game/engine';
import { PWAInstallButton, PWAUpdateButton } from './PWAInstallButton';

interface ManageModalProps {
  engine: SkySectEngine;
  initialTab?: number;
  onOpenBuildings?: () => void;
  onOpenRoster?: () => void;
  onOpenVault?: () => void;
  onClose: () => void;
  onRefresh: () => void;
}

const ZONE_PAGE_SIZE = 4;

export function ManageModal({
  engine,
  initialTab = 0,
  onOpenBuildings,
  onOpenRoster,
  onOpenVault,
  onClose,
  onRefresh,
}: ManageModalProps) {
  const [tab, setTab] = useState(initialTab);
  const [zonePage, setZonePage] = useState(0);
  const [sandboxOpen, setSandboxOpen] = useState(false);
  const [adjStep, setAdjStep] = useState<number>(100);
  const [, setLiveTick] = useState(0);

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

  const weaponInv = (st.eqInv || []).filter((it) => it.slot === 'weapon');
  const commonWeapons = weaponInv.filter((it) => it.rarity === 0);

  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady cardManage" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead manageHead">
          <div className="manageHeadTop">
            <h2>🏯 จัดการสำนัก</h2>
            <div className="manageHeadMeta">
              <span>{prosperity.eraName}</span>
              <span aria-hidden="true">·</span>
              <span>💥 {sectCP.toLocaleString('en')} CP</span>
              <span aria-hidden="true">·</span>
              <span>🪙 {Math.floor(engine.gems).toLocaleString('en')}</span>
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

        <div className="cardBody">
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
                    <small style={{ opacity: 0.82 }}>
                      สลับระหว่างส่งศิษย์ที่ปลุกสายแล้วออกล่าบอส กับเรียกกลับพักฝึกในสำนัก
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
                    desc: `ใช้สิทธิ์ฟรีหรือ ${RECRUIT_COIN_COST}🪙 รับศิษย์เข้าสำนักเมื่อมีที่ว่าง`,
                  },
                  {
                    idx: 1,
                    title: 'ทะลวงขั้นอัตโนมัติ',
                    desc: 'ใช้เหรียญเมื่อศิษย์ EXP เต็ม',
                  },
                  {
                    idx: 2,
                    title: 'ก่อสร้างอัตโนมัติ',
                    desc: 'ศิษย์ฝึกหัดและสายช่างช่วยสร้างและอัปเกรดตึกเอง',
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
              hint: string;
            }> = [
              {
                key: 'wood',
                icon: '🪵',
                name: 'ไม้ทิพย์',
                val: Math.floor(engine.world.wood),
                cap,
                color: '#78d968',
                nodeLabel: `🌳 พร้อม ${nWood.ready}/${nWood.total} ต้น`,
                hint: 'สร้างตึก & ขยายเกาะ',
              },
              {
                key: 'stone',
                icon: '🪨',
                name: 'ศิลาปราณ',
                val: Math.floor(engine.world.stone),
                cap,
                color: '#b4c6dc',
                nodeLabel: `🪨 พร้อม ${nStone.ready}/${nStone.total} ก้อน`,
                hint: 'สร้างตึก & ขยายเกาะ',
              },
              {
                key: 'dirt',
                icon: '🟤',
                name: 'ดินวิญญาณ',
                val: Math.floor(engine.world.dirt),
                cap,
                color: '#d49a62',
                nodeLabel: `🟤 พร้อม ${nDirt.ready}/${nDirt.total} กอง`,
                hint: 'สร้างตึก & ขยายเกาะ',
              },
              {
                key: 'water',
                icon: '💧',
                name: 'น้ำวิญญาณ',
                val: Math.floor(engine.world.water),
                cap,
                color: '#58d4ff',
                nodeLabel: `💧 พร้อม ${nWater.ready}/${nWater.total} บ่อ`,
                hint: 'สร้างตึก & ขยายเกาะ',
              },
              {
                key: 'food',
                icon: '🌾',
                name: 'เสบียงสำนัก',
                val: Math.floor(engine.world.food),
                cap: null,
                color: '#f2cb54',
                nodeLabel: `🌿 แปลงสมุนไพร Lv.${engine.sect.BL(35)}`,
                hint: 'หล่อเลี้ยงสำนัก',
              },
            ];

            const sellableDrops: Array<{
              key: 'b' | 'h' | 'd';
              icon: string;
              name: string;
              raw: number;
              unitPrice: number;
              hint: string;
            }> = [
              {
                key: 'b',
                icon: '🦴',
                name: 'กระดูกอสูร',
                raw: Math.floor(st.mat.b),
                unitPrice: engine.sect.getMatSellUnitPrice('b'),
                hint: 'อัปอาวุธ/หมวก · ปุ๋ยสมุนไพร',
              },
              {
                key: 'h',
                icon: '🐺',
                name: 'หนังอสูร',
                raw: Math.floor(st.mat.h),
                unitPrice: engine.sect.getMatSellUnitPrice('h'),
                hint: 'อัปเกราะ/รองเท้า · เรือนหมอ',
              },
              {
                key: 'd',
                icon: '🧪',
                name: 'ดีอสูร',
                raw: Math.floor(st.mat.d),
                unitPrice: engine.sect.getMatSellUnitPrice('d'),
                hint: 'อัปกำไล · เลื่อนขั้นชุดเซียน',
              },
            ];

            const rarCounts = [0, 1, 2, 3].map(
              (r) => weaponInv.filter((w) => w.rarity === r).length
            );

            return (
              <>
                <div className="whBanner">
                  <div className="whBannerStats">
                    <div className="whBannerStat">
                      <span className="whBannerK">📦 หอคลังโบราณ Lv.{engine.sect.BL(4)}</span>
                      <b className="whBannerV">ความจุ {cap.toLocaleString('en')} / ชนิด</b>
                    </div>
                    <div className="whBannerStat">
                      <span className="whBannerK">🌿 รายได้สมุนไพร</span>
                      <b className="whBannerV">+{cps.toFixed(1)} 🪙/วิ</b>
                    </div>
                    <div className="whBannerStat">
                      <span className="whBannerK">🦴 ตลาดค้าอสูรโบราณ Lv.{engine.sect.BL(36)}</span>
                      <b className="whBannerV">ราคาขาย +{marketBonusPct}%</b>
                    </div>
                  </div>
                  <div className="whBannerActs">
                    {onOpenBuildings && (
                      <button
                        type="button"
                        className="btn sm"
                        onClick={onOpenBuildings}
                      >
                        🏗 อัปเกรดหอคลัง
                      </button>
                    )}
                    <button
                      type="button"
                      className={`btn sec sm${sandboxOpen ? ' isActiveToggle' : ''}`}
                      title="เปิด/ปิดเครื่องมือปรับทรัพยากรโดยตรง"
                      onClick={() => setSandboxOpen((v) => !v)}
                    >
                      {sandboxOpen ? '🎛️ ซ่อนตัวปรับ' : '🎛️ ปรับทรัพยากร'}
                    </button>
                  </div>
                </div>

                {sandboxOpen && (
                  <div className="whStepBar">
                    <div className="whStepGroup">
                      <span className="whStepLabel">🎛️ ขั้นปรับ:</span>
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
                        title={`ลดทั้งหมดลง ${adjStep.toLocaleString('en')}`}
                        onClick={() => handleAdjAll(-adjStep)}
                      >
                        −ทั้งหมด
                      </button>
                      <button
                        type="button"
                        className="whAdjBtn isAdd"
                        title={`เพิ่มทั้งหมดขึ้น ${adjStep.toLocaleString('en')}`}
                        onClick={() => handleAdjAll(adjStep)}
                      >
                        +ทั้งหมด
                      </button>
                    </div>
                  </div>
                )}

                <div className="cardSection">
                  <div className="cardSecHead">
                    <span>🌲 คลังทรัพยากรพื้นฐานบนเกาะ</span>
                    <span className="cardSecMeta">
                      ความจุพื้นฐาน 90 + เกาะ {engine.world.stage * 30} + คลัง {engine.world.STO * 25}
                    </span>
                  </div>
                  <div className="whGrid">
                    {basicRes.map((r) => {
                      const pct = r.cap
                        ? Math.max(0, Math.min(100, Math.round((r.val / r.cap) * 100)))
                        : 100;
                      const isNearCap = r.cap != null && pct >= 90;
                      return (
                        <div
                          key={r.name}
                          className={`whCard${isNearCap ? ' isNearCap' : ''}`}
                        >
                          <div className="whCardTop">
                            <span>
                              {r.icon} <b>{r.name}</b>
                            </span>
                            <span className="whVal">
                              {r.val.toLocaleString('en')}
                              {r.cap != null && <small>/{r.cap}</small>}
                            </span>
                          </div>
                          {r.cap != null && (
                            <div className="whBar">
                              <div
                                className="whBarFill"
                                style={{
                                  width: `${pct}%`,
                                  background: isNearCap ? '#ffd24a' : r.color,
                                }}
                              />
                            </div>
                          )}
                          <div className="whMetaLine">
                            <span>{r.nodeLabel}</span>
                            {r.cap != null && (
                              <span className={isNearCap ? 'isWarnText' : ''}>
                                {isNearCap ? `เต็ม ${pct}%` : `${pct}%`}
                              </span>
                            )}
                          </div>
                          <div className="whCardFoot">
                            <div className="whSub">{r.hint}</div>
                            {sandboxOpen && (
                              <div className="whAdjRow">
                                <button
                                  type="button"
                                  className="whAdjBtn isSub"
                                  disabled={r.val <= 0}
                                  title={`ลด ${r.name} -${adjStep.toLocaleString('en')}`}
                                  onClick={() => handleAdj(r.key, -adjStep)}
                                >
                                  −{stepLabel}
                                </button>
                                <button
                                  type="button"
                                  className="whAdjBtn isAdd"
                                  title={`เพิ่ม ${r.name} +${adjStep.toLocaleString('en')}`}
                                  onClick={() => handleAdj(r.key, adjStep)}
                                >
                                  +{stepLabel}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="cardSection">
                  <div className="cardSecHead">
                    <span>💰 ท้องพระคลัง &amp; ตลาดแลกเปลี่ยนวัตถุดิบอสูร</span>
                    <span className="cardSecMeta">ขายวัตถุดิบส่วนเกินเป็นเหรียญได้ทันที</span>
                  </div>

                  <div className="whTreasuryRow">
                    <div className="whTreasuryCard">
                      <div className="whMatTop">
                        <span>🪙 เหรียญสำนัก</span>
                        <b>{Math.floor(engine.gems).toLocaleString('en')}</b>
                      </div>
                      <div className="whCardFoot">
                        <div className="whSub">ก่อสร้าง · อัปเกรดชุด · สุ่มอาวุธ · ทะลวงขั้น</div>
                        {sandboxOpen && (
                          <div className="whAdjRow">
                            <button
                              type="button"
                              className="whAdjBtn isSub"
                              disabled={engine.gems < 1}
                              onClick={() => handleAdj('gems', -adjStep)}
                            >
                              −{stepLabel}
                            </button>
                            <button
                              type="button"
                              className="whAdjBtn isAdd"
                              onClick={() => handleAdj('gems', adjStep)}
                            >
                              +{stepLabel}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="whTreasuryCard">
                      <div className="whMatTop">
                        <span>🔮 แก่นอสูร</span>
                        <b>{Math.floor(st.es).toLocaleString('en')}</b>
                      </div>
                      <div className="whCardFoot">
                        <div className="whSub">หลอมอาวุธระดับสูง · เลื่อนขั้นชุด · ขยายเกาะ</div>
                        {sandboxOpen && (
                          <div className="whAdjRow">
                            <button
                              type="button"
                              className="whAdjBtn isSub"
                              disabled={st.es < 1}
                              onClick={() => handleAdj('es', -adjStep)}
                            >
                              −{stepLabel}
                            </button>
                            <button
                              type="button"
                              className="whAdjBtn isAdd"
                              onClick={() => handleAdj('es', adjStep)}
                            >
                              +{stepLabel}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="whMarketGrid">
                    {sellableDrops.map((m) => (
                      <div key={m.key} className="whMatCard">
                        <div className="whMatTop">
                          <span>
                            {m.icon} {m.name}
                          </span>
                          <b>{m.raw.toLocaleString('en')}</b>
                        </div>
                        <div className="whMetaLine">
                          <span>{m.hint}</span>
                          <span className="whPriceTag">ราคา {m.unitPrice} 🪙/ชิ้น</span>
                        </div>
                        <div className="whMarketBtns">
                          <button
                            type="button"
                            className="whSellBtn"
                            disabled={m.raw < 1}
                            onClick={() => {
                              engine.sellMat(m.key, 1);
                              onRefresh();
                            }}
                          >
                            ขาย 1 (+{m.unitPrice}🪙)
                          </button>
                          <button
                            type="button"
                            className="whSellBtn"
                            disabled={m.raw < 10}
                            onClick={() => {
                              engine.sellMat(m.key, 10);
                              onRefresh();
                            }}
                          >
                            ×10
                          </button>
                          <button
                            type="button"
                            className="whSellBtn isAll"
                            disabled={m.raw < 1}
                            onClick={() => {
                              engine.sellMat(m.key, m.raw);
                              onRefresh();
                            }}
                          >
                            ทั้งหมด
                          </button>
                          {sandboxOpen && (
                            <>
                              <button
                                type="button"
                                className="whAdjBtn isSub"
                                disabled={m.raw <= 0}
                                onClick={() => handleAdj(m.key, -adjStep)}
                              >
                                −{stepLabel}
                              </button>
                              <button
                                type="button"
                                className="whAdjBtn isAdd"
                                onClick={() => handleAdj(m.key, adjStep)}
                              >
                                +{stepLabel}
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="cardSection">
                  <div className="cardSecHead">
                    <span>🗡️ คลังอาวุธในสำนัก ({weaponInv.length} ชิ้น)</span>
                    <span className="cardSecMeta">แยกตามระดับความหายาก</span>
                  </div>
                  <div className="whArmoryRow">
                    <div className="whArmoryCounts">
                      {[0, 1, 2, 3].map((r, i) => (
                        <span key={r} className="whArmoryTier">
                          {i > 0 && <span className="whSep">·</span>}
                          <span style={{ color: GEAR_RARITY_COLOR[r as 0 | 1 | 2 | 3] }}>
                            {GEAR_RARITY_NAME[r as 0 | 1 | 2 | 3]}
                          </span>{' '}
                          <b>{rarCounts[r]}</b>
                        </span>
                      ))}
                    </div>
                    <div className="whArmoryBtns">
                      {commonWeapons.length > 0 && (
                        <button
                          type="button"
                          className="btn sec sm"
                          onClick={() => {
                            engine.salvageLowGear(0);
                            onRefresh();
                          }}
                        >
                          ขายธรรมดา ({commonWeapons.length})
                        </button>
                      )}
                      {weaponInv.length > 0 && (
                        <button
                          type="button"
                          className="btn sec sm"
                          onClick={() => {
                            engine.autoEquipAll();
                            onRefresh();
                          }}
                        >
                          🎒 ใส่ดีสุด
                        </button>
                      )}
                      {onOpenVault && (
                        <button
                          type="button"
                          className="btn sm"
                          onClick={onOpenVault}
                        >
                          🗡️ เปิดคลังอาวุธ
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </>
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
                name: 'หอคลังโบราณ',
                lv: engine.sect.BL(4),
                bonus: `ความจุ +${engine.sect.BL(4) * 25}`,
              },
              {
                t: 35,
                icon: '🌿',
                name: 'แปลงสมุนไพรโบราณ',
                lv: engine.sect.BL(35),
                bonus: `+${cps.toFixed(1)} 🪙/วิ`,
              },
              {
                t: 36,
                icon: '🦴',
                name: 'ตลาดค้าอสูรโบราณ',
                lv: engine.sect.BL(36),
                bonus: `ราคาขาย +${mktPct}%`,
              },
              {
                t: 37,
                icon: '⚗️',
                name: 'หอปรุงโอสถโบราณ',
                lv: engine.sect.BL(37),
                bonus: `ลดค่ายา −${pillDiscPct}%`,
              },
              {
                t: 38,
                icon: '🔨',
                name: 'โรงหลอมอาวุธโบราณ',
                lv: engine.sect.BL(38),
                bonus: `ATK/DEF +${forgePct}%`,
              },
              {
                t: 39,
                icon: '🏥',
                name: 'เรือนหมอเทวดาโบราณ',
                lv: clinicLv,
                bonus: clinicLv ? `ฟื้น ${clinicPct}%/วิ` : 'ยังไม่สร้าง',
              },
              {
                t: 46,
                icon: '🏡',
                name: 'เรือนส่วนตัวศิษย์',
                lv: engine.sect.getPersonalHouseStats().totalLv,
                bonus: `${engine.sect.getPersonalHouseStats().count} หลัง · สร้าง/อัปเอง`,
              },
            ];

            return (
              <>
                {/* 1. Sect Identity & Era Progress */}
                <div className="sectHeroCard">
                  <div className="sectHeroTop">
                    <div className="sectHeroTitle">
                      <span className="sectHeroEra">{prosperity.eraName}</span>
                      <span className="sectHeroSub">
                        เกาะขั้น {stage + 1}/5 · 🌐 โลกอสูร +{wt} · ก่อสร้างไว ×
                        {(1 + engine.sect.crf()).toFixed(2)}
                      </span>
                    </div>
                    <button
                      type="button"
                      className={`btn sm${isRaiding ? '' : ' sec'}`}
                      onClick={() => {
                        engine.toggleRaid();
                        onRefresh();
                      }}
                    >
                      {isRaiding ? '⚔️ กำลังออกรบ' : '🏠 ประจำสำนัก'}
                    </button>
                  </div>

                  <div className="sectEraBarWrap">
                    <div className="sectEraBarHead">
                      <span>
                        ความเจริญสำนัก <b>{prosperity.score}</b> คะแนน
                      </span>
                      <span>
                        {prosperity.nextEraScore != null
                          ? `ยุคถัดไป: ${prosperity.nextEraName} (${prosperity.score}/${prosperity.nextEraScore})`
                          : '✨ ถึงยุคสูงสุดแห่งสำนักแล้ว'}
                      </span>
                    </div>
                    <div className="whBar">
                      <div
                        className="whBarFill"
                        style={{ width: `${eraPct}%`, background: '#ffd24a' }}
                      />
                    </div>
                  </div>

                  <div className="sectKpiGrid">
                    <div className="sectKpi">
                      <span>🌟 ศิษย์เอก</span>
                      <b>
                        {el.length}/{engine.world.eliteCap}
                      </b>
                      <small>ตามขนาดเกาะ (ขั้น {stage + 1}/5)</small>
                    </div>
                    <div className="sectKpi">
                      <span>💥 พลังรบรวม</span>
                      <b>{sectCP.toLocaleString('en')}</b>
                      <small>ทั้งสำนัก</small>
                    </div>
                    <div className="sectKpi">
                      <span>🗺️ พื้นที่เกาะ</span>
                      <b>{totalTiles} ช่อง</b>
                      <small>
                        ทรัพยากร {readyNodes}/{totalNodes}
                      </small>
                    </div>
                    <div className="sectKpi">
                      <span>🐉 ปราบบอส</span>
                      <b>{totalBossKills} ครั้ง</b>
                      <small>ปลดล็อค {st.un} เกาะ</small>
                    </div>
                  </div>
                </div>

                {/* 2. Sky Island Expansion */}
                <div className="cardSection">
                  <div className="cardSecHead">
                    <span>🏝️ ขยายเกาะลอยฟ้า (ขั้น {stage + 1}/5)</span>
                    <span className="cardSecMeta">
                      {c
                        ? `+${Math.max(0, getIslandDiscipleCap(stage + 1) - getIslandDiscipleCap(stage))} ศิษย์เอก · +พื้นที่เรือนส่วนตัว · +30 ความจุคลัง`
                        : 'ปลดล็อคขนาดเกาะสูงสุดแล้ว'}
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
                          <div className="whBar" style={{ marginTop: 5 }}>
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
                        <div style={{ fontSize: 11.5, color: '#9ff2af', fontWeight: 700 }}>
                          ✨ ขยายเกาะลอยฟ้าครบทุกขั้นสูงสุดแล้ว!
                        </div>
                      )}
                    </div>
                    {c && (
                      <button
                        type="button"
                        className={`btn sm${canExpand ? '' : ' sec'}`}
                        disabled={!canExpand}
                        onClick={() => {
                          engine.expandIsland();
                          onRefresh();
                        }}
                      >
                        🏝️ ขยายเกาะ ({expReadyPct}%)
                      </button>
                    )}
                  </div>
                </div>

                {/* 3. Lineages & Disciples Breakdown */}
                <div className="cardSection">
                  <div className="cardSecHead">
                    <span>👥 กำลังพล &amp; สายพลังในสำนัก</span>
                    {onOpenRoster && (
                      <button
                        type="button"
                        className="sectHeadLinkBtn"
                        onClick={onOpenRoster}
                      >
                        เปิดทำเนียบศิษย์ ▸
                      </button>
                    )}
                  </div>

                  <div className="sectLineageGrid">
                    {lineageRows.map((ln) => (
                      <div
                        key={ln.idx}
                        className={`sectLineageChip${ln.count === 0 ? ' isZero' : ''}`}
                      >
                        <div className="sectLineageTop">
                          <span>
                            {ln.icon} {ln.name}
                          </span>
                          <b>{ln.count}</b>
                        </div>
                        <div className="sectLineageSub">
                          {ln.count === 0
                            ? 'ยังไม่มีศิษย์สายนี้'
                            : ln.idx === 5
                            ? `บำรุง/สร้าง ${ln.count - ln.raiding} · รบ ${ln.raiding}`
                            : `ออกรบ ${ln.raiding} · พัก/ฝึก ${ln.count - ln.raiding}`}
                        </div>
                      </div>
                    ))}
                    <div
                      className={`sectLineageChip${apprentices.length === 0 ? ' isZero' : ''}`}
                    >
                      <div className="sectLineageTop">
                        <span>🥋 ศิษย์ฝึกหัด</span>
                        <b>{apprentices.length}</b>
                      </div>
                      <div className="sectLineageSub">
                        Lv.1–9 ช่วยเก็บของ &amp; สร้างตึก
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4. Buildings & Immortal Tomb Legacy */}
                <div className="cardSection">
                  <div className="cardSecHead">
                    <span>
                      🏗 สิ่งปลูกสร้างหลัก
                      {activeBuild
                        ? ` · 🔨 กำลังสร้าง ${activeBuild.title} (${activeBuild.pct}%)`
                        : ''}
                    </span>
                    {onOpenBuildings && (
                      <button
                        type="button"
                        className="sectHeadLinkBtn"
                        onClick={onOpenBuildings}
                      >
                        จัดการตึกสำนัก ▸
                      </button>
                    )}
                  </div>

                  <div className="sectBldGrid">
                    {bldSummary.map((b) => (
                      <div key={b.t} className="sectBldChip">
                        <div className="sectBldTop">
                          <span>
                            {b.icon} {b.name}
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
                        EXP +{tombCount * 8}% · บอส +{tombCount * 6}%🪙 · ดรอป +{tombCount * 4}%
                      </div>
                    </div>
                  </div>
                </div>
              </>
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
                  {allBossDown && (
                    <button
                      type="button"
                      className="on"
                      onClick={() => {
                        engine.sect.tierUp();
                        onRefresh();
                      }}
                    >
                      🌐 จุติโลกอสูร
                    </button>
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
      <div className="card cardCompact cardSettings" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead">
          <h2>⚙️ ตั้งค่า &amp; ระบบเกม</h2>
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

            <div className="setActionGrid">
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
                  if (!saveIoOpen) {
                    setSaveCode(engine.exportSaveCode());
                  }
                  setSaveIoOpen((v) => !v);
                }}
              >
                📤 นำเข้า / ส่งออกเซฟ
              </button>
              <button type="button" className="btn sec sm" onClick={onOpenHowToPlay}>
                ❓ วิธีเล่น
              </button>
              <button
                type="button"
                className="btn sec sm isDanger"
                onClick={() => {
                  setSaveIoOpen(false);
                  setConfirmReset((v) => !v);
                }}
              >
                🗑 ล้างเซฟ
              </button>
            </div>

            {saveIoOpen && (
              <div className="setSubPanel">
                <textarea
                  className="setSaveTextarea"
                  value={saveCode}
                  onChange={(e) => setSaveCode(e.target.value)}
                  rows={2}
                  placeholder="วางรหัสเซฟที่นี่เพื่อนำเข้า หรือคัดลอกรหัสเพื่อสำรอง..."
                />
                <div className="setSubActions">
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
                    ซ่อน
                  </button>
                </div>
              </div>
            )}

            {confirmReset && (
              <div className="setSubPanel isDanger">
                <p className="setWarnText">ลบความคืบหน้าทั้งหมดและเริ่มเกมใหม่ใช่หรือไม่?</p>
                <div className="setSubActions">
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
            )}
          </div>
        </div>

        <div className="cardFoot">
          <button type="button" className="btn sec sm" onClick={onReturnHome}>
            🏠 กลับหน้าแรก
          </button>
          <button type="button" className="btn sm" onClick={onClose}>
            ▶ กลับสู่เกม
          </button>
        </div>
      </div>
    </div>
  );
}
