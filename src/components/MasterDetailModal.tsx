import type { SkySectEngine } from '../game/engine';
import { CharacterPortrait } from './SectArtwork';

export interface MasterDetailModalProps {
  engine: SkySectEngine;
  eraText: string;
  onClose: () => void;
}

export function MasterDetailModal({ engine, eraText, onClose }: MasterDetailModalProps) {
  const mm = engine.sect.getMasterMeta();
  const st = engine.sect.st;
  const elites = engine.sect.el_();
  const combatCount = elites.filter((v) => v.sx && v.sx.ln >= 0).length;
  const stewardCount = elites.filter((v) => v.sx && v.sx.ln === 5).length;
  const apprenticeCount = elites.filter((v) => v.sx && v.sx.ln < 0).length;
  const sectBuildBonusPct = Math.max(0, Math.round(engine.sect.crf() * 100));
  const totalBossKills = (st.k || []).reduce((sum, n) => sum + (n || 0), 0);
  const tombCount = st.tomb || 0;
  const polLabel = st.pol === 0 ? 'ก่อสร้าง' : st.pol === 1 ? 'ออกรบ' : 'สมดุล';
  const raidLabel = st.rest ? 'พักฟื้น' : st.raid ? 'ออกรบ' : 'พักสำนัก';

  return (
    <div className="ov" onClick={onClose}>
      <div className="smCard" onClick={(e) => e.stopPropagation()}>
        <div className="smHead">
          <div className="smHeadRow">
            <div className="smBarGroup">
              <CharacterPortrait
                kind="master"
                masterSeed={engine.sect.MA?.g ?? 0}
                accentColor={mm.color}
                alt={`${mm.name}เจ้าสำนัก`}
                className="smMasterAvatar"
              />
              <div className="smHeadLeft">
                <h2 className="smTitle">
                  {mm.name}เจ้าสำนัก
                </h2>
                <span className="smMeta">
                  {eraText} · {raidLabel} · {polLabel}
                </span>
              </div>
            </div>
            <button type="button" className="smClose" aria-label="ปิด" onClick={onClose}>
              ✕
            </button>
          </div>
        </div>

        <div className="smBody">
          <div className="smBox isRow">
            <span className="smListSub" style={{ color: '#1f2937' }}>
              📍 {mm.activity}
            </span>
            <span className="smMuted">ด่าน {st.un}</span>
          </div>

          <div className="smStats isGrid3">
            <div className="smStat">
              <span>พลังรบ</span>
              <b>{engine.sect.sectCP().toLocaleString('en')}</b>
            </div>
            <div className="smStat">
              <span>ศิษย์</span>
              <b>
                {elites.length}/{engine.world.eliteCap}
              </b>
            </div>
            <div className="smStat">
              <span>ปลุกสาย</span>
              <b>
                {combatCount}/{elites.length}
              </b>
            </div>
            <div className="smStat">
              <span>เหรียญ</span>
              <b>{Math.floor(engine.gems).toLocaleString('en')}</b>
            </div>
            <div className="smStat">
              <span>แก่นอสูร</span>
              <b>{Math.floor(st.es).toLocaleString('en')}</b>
            </div>
            <div className="smStat">
              <span>บอส / โลก</span>
              <b>
                {totalBossKills} / +{st.wt || 0}
              </b>
            </div>
          </div>

          <div className="smNote">
            ⚒️ กำลังคน: ปลุกสาย {combatCount} คน (ช่าง {stewardCount}) · ฝึกหัด {apprenticeCount} คน ·
            สร้างไว +{sectBuildBonusPct}%
          </div>
          <div className="smNote">
            ⛩️ สุสานเซียน ({tombCount}): EXP +{tombCount * 8}% · เหรียญบอส +{tombCount * 6}% · ดรอป +
            {tombCount * 4}%
          </div>
        </div>

        <div className="smFoot">
          <button type="button" className="smBtn isPri" onClick={onClose}>
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
}
