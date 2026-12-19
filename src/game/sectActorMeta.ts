import {
  CP,
  getDiscipleExpNeed,
  LN,
  WORKER_SPECIALTIES,
} from './constants';
import { isElderMasterFemale } from './models/characters';
import type { TowerRunState } from './tower';
import type { WorldState } from './world';
import type { BuildingEntry, DiscipleData, VillagerEntity } from '../types/game';

export const KO_CRAWL_SEC = 5.5;
export const KO_MEDITATE_SEC = 6.5;
export const KO_ENTER_SEC = 1.0;
export const KO_HP_THRESHOLD_RATIO = 0.1;

export interface ActorMetaResult {
  icon: string;
  name: string;
  activity: string;
  color: string;
  isAtk?: boolean;
  lv?: number;
  cp?: number;
  popKey?: string;
  progress?: { pct: number; remSec?: number; label: string; color: string };
}

export interface TowerPartyViewMeta {
  vsIdx: number;
  introPhase?: 'walk' | 'spawn_wait' | 'ready';
  dodgeT: number;
  guardT: number;
  jumpT: number;
  readyT: number;
}

export interface ActorMetaContext {
  world: WorldState;
  frTime: number;
  towerRun: TowerRunState;
  towerArenaParties: TowerPartyViewMeta[];
  eid: (v: VillagerEntity) => number;
  cp: (d: DiscipleData) => number;
  isDiscipleOnboarding: (d: DiscipleData) => boolean;
  getDiscipleHouse: (d: DiscipleData) => BuildingEntry | undefined;
}

const MASTER_ACTIVITY_MAP: Record<string, string> = {
  walk: 'กำลังเดินตรวจสำนัก',
  sit: 'กำลังโคจรลมปราณ',
  greet: 'กำลังต้อนรับศิษย์',
  salute: 'กำลังสำรวมจิต',
  raise: 'กำลังส่งปราณช่วยศิษย์',
  cheer: 'กำลังยินดีกับชัยชนะ',
  summon_portal: '🌀 กำลังร่ายประตูมิติอัญเชิญผู้มาใหม่',
  ceremony_walk: 'กำลังเดินไปลานน้ำพุปราณทำพิธี',
  ceremony: '☯️ กำลังทำพิธีเลือกสายพลัง',
  idle: 'กำลังยืนชมสำนัก',
};

const TRAINING_LINEAGE_ACTIVITY: Record<number, string> = {
  [-1]: 'กำลังฝึกพื้นฐานยุทธ',
  0: 'กำลังฝึกเพลงกระบี่',
  1: 'กำลังฝึกกายาเหล็ก',
  2: 'กำลังฝึกคาถาธาตุ',
  3: 'กำลังฝึกวิถีโอสถ',
  4: 'กำลังฝึกยิงค่ายกล',
  5: 'กำลังฝึกทดสอบกลไกช่าง',
  6: 'กำลังฝึกฟาดดาบยักษ์',
  7: 'กำลังฝึกแทงทวนมังกร',
  8: 'กำลังฝึกยิงปืนกลปราณ',
  9: 'กำลังฝึกยันต์ปลุกเสก',
  10: 'กำลังฝึกหมัดปราณ',
  11: 'กำลังฝึกวิชาเงาเร้น',
  12: 'กำลังฝึกทุบปฐพียักษ์มรกต',
};

function formatAtkMoveTag(atkMove: NonNullable<VillagerEntity['atkMove']>): string {
  if (atkMove.isCharging) return '⏳ กำลังชาร์จ';
  if (atkMove.isCharged) return '⚡ ชุดพิเศษอาวุธ';
  if (atkMove.skillSlot === 'ult') return '🔥 อันติ';
  if (atkMove.skillSlot === 's1') return '⚡ ทักษะ 1';
  if (atkMove.skillSlot === 's2') return '⚡ ทักษะ 2';
  return '⚡ ท่า';
}

export function computeMasterMeta(
  mainGender: number,
  masterState: string
): { icon: string; name: string; activity: string; color: string; popKey?: string } {
  const icon = isElderMasterFemale(mainGender) ? '👵' : '👴';
  return {
    icon,
    name: 'ท่านอาจารย์',
    activity: MASTER_ACTIVITY_MAP[masterState] || 'กำลังดูแลสำนัก',
    color: '#ffd23a',
    popKey: `m_${masterState}`,
  };
}

export function computeActorMeta(ctx: ActorMetaContext, v: VillagerEntity): ActorMetaResult {
  if (v.wk === 1) {
    const ws = v.wStats;
    const specMeta = WORKER_SPECIALTIES[ws?.specialty || 'novice'];
    const icon = specMeta.icon;
    const color = specMeta.color;
    const name = v.name || 'ชาวบ้าน';
    let activity = `ช่วยงาน${specMeta.name}`;
    if (v.job) {
      const jobAct = v.job.t === -10 ? 'ขยาย' : v.job.upgrade ? 'อัป' : 'สร้าง';
      const jobTarget = v.job.t === -10 ? 'เกาะลอยฟ้า' : v.job.title ? ` ${v.job.title}` : 'อาคาร';
      if ((v.look || 0) > 0) activity = `สำรวจจุด${jobAct}${jobTarget}`;
      else if (v._mv) activity = `ไป${jobAct}${jobTarget}`;
      else activity = `🔨 ${jobAct}${jobTarget}`;
    } else if (v.task?.drop && (v.task.dropT || 0) > 0) {
      const dropK = v.task.dropKind ?? v.carry?.t;
      activity =
        dropK === 2
          ? 'เก็บผักเข้าคลัง'
          : dropK === 1
          ? 'เก็บหินเข้าคลัง'
          : dropK === 3
          ? 'เก็บดินเข้าคลัง'
          : dropK === 4
          ? 'เก็บน้ำเข้าคลัง'
          : dropK === 0
          ? 'เก็บไม้เข้าคลัง'
          : 'เก็บของเข้าคลัง';
    } else if (v.carry) {
      activity =
        v.carry.t === 2
          ? 'ขนผักเข้าคลัง'
          : v.carry.t === 1
          ? 'ขนหินเข้าคลัง'
          : v.carry.t === 3
          ? 'ขนดินเข้าคลัง'
          : v.carry.t === 4
          ? 'ขนน้ำเข้าคลัง'
          : 'ขนไม้เข้าคลัง';
    } else if (v.fe) {
      activity = v.fe.ph === 0 ? 'ตักปุ๋ย' : v.fe.ph === 1 ? 'แบกปุ๋ยไปแปลง' : 'ใส่ปุ๋ยแปลงผัก';
    } else if (v.pk?.td) {
      activity = v._mv ? 'เดินไปดูแลแปลง' : 'ดูแลแปลงสมุนไพร';
    } else if (v.task && !v.task.drop) {
      const nType = v.task.n?.t;
      const distToTarget = Math.hypot(v.tx - v.m.position.x, v.tz - v.m.position.z);
      const atNode = !v._mv && (v.look || 0) <= 0 && (v.w || 0) > 0 && distToTarget <= 0.36;
      if (atNode) {
        activity =
          nType === 2
            ? '🌾 เก็บสมุนไพร'
            : nType === 1
            ? '⛏️ ขุดหิน'
            : nType === 3
            ? '⛏️ ขุดดิน'
            : nType === 4
            ? '🪣 ตักน้ำ'
            : '🪓 ตัดไม้';
      } else {
        activity =
          nType === 2
            ? 'เดินไปเก็บสมุนไพร'
            : nType === 1
            ? 'เดินไปขุดหิน'
            : nType === 3
            ? 'เดินไปขุดดิน'
            : nType === 4
            ? 'เดินไปตักน้ำ'
            : 'เดินไปตัดไม้';
      }
    } else if (v.br) {
      activity = v.tired ? '😮‍💨 พักฟื้นแรง' : 'เดินเล่นพักผ่อน';
    } else if (v.tired) {
      activity = '😮‍💨 เตรียมพักฟื้น';
    }
    const progress = ctx.world.getVillagerWorkProgress(v) ?? undefined;
    return {
      icon,
      name,
      activity,
      color,
      popKey: `wk_${v.job ? 'j' : v.task?.drop && (v.task.dropT || 0) > 0 ? 'd' : v.carry ? 'c' : v.task ? 't' : 'i'}`,
      progress,
    };
  }

  const d = v.sx;
  if (!d) {
    return { icon: '🥋', name: 'ศิษย์ใหม่', activity: 'กำลังเข้าสำนัก', color: '#fff0c4' };
  }
  const ln = d.ln;
  const icon = ln >= 0 && LN[ln] ? LN[ln].i : '🥋';
  const color = ln >= 0 && LN[ln] ? '#' + LN[ln].c.toString(16).padStart(6, '0') : '#f4e8d0';
  const name = d.name || `ศิษย์ #${ctx.eid(v)}`;
  let activity =
    d.ln < 0
      ? 'เป้าหมาย: ช่วยงานสำนัก & ฝึกปลุกพลัง'
      : d.ln === 5
      ? 'เป้าหมาย: บำรุงสำนัก & ปรับแต่งหุ่นกลโบราณ'
      : d.ex >= getDiscipleExpNeed(d.lv) && (!d.quest || d.quest.cur >= d.quest.target)
      ? 'เป้าหมาย: เตรียมทะลวงขั้นพลัง'
      : d.lv < (CP[d.t] || 10)
      ? 'เป้าหมาย: ฝึกฝนเพิ่มตบะ'
      : 'เป้าหมาย: บำเพ็ญเพียรในสำนัก';
  let isAtk = false;

  const mcMeta = ctx.world.manualControl;
  const isManualWarpingMeta =
    mcMeta.active && mcMeta.vsIdx != null && ctx.world.vs[mcMeta.vsIdx] === v && !!mcMeta.warpCast;
  if ((v.drop || 0) > 0) activity = 'กำลังลงสู่สำนัก';
  else if (isManualWarpingMeta && mcMeta.warpCast) {
    activity =
      mcMeta.warpCast.t < mcMeta.warpCast.du * 0.65
        ? `🌀 กำลังเปิดประตูมิติสู่ ${mcMeta.warpCast.label}`
        : `🌀 กำลังเข้าสู่ประตูมิติ (${mcMeta.warpCast.label})`;
  } else if (v.towerWalk && v.towerOnSect) activity = '🚶 กำลังเดินไปแท่นเหาะขอบเกาะนิรันดร์';
  else if (v.towerJumpIn) activity = '💨 กำลังใช้วิชาตัวเบาโดดไปสู้เกาะนิรันดร์';
  else if (v.towerJumpRet) activity = '💨 กำลังใช้วิชาตัวเบาข้ามเกาะกลับสำนัก';
  else if (v.riftExit) activity = '🌀 กำลังก้าวออกจากรอยแยกมิติ';
  else if (d.ko && typeof d.ko === 'object') {
    activity =
      d.ko.ph === 0
        ? 'กำลังคลานหลบภัย'
        : d.ko.ph === 1
        ? '🌀 กำลังนั่งร่ายเปิดรอยแยกมิติ'
        : '🌀 กำลังเข้าสู่รอยแยกมิติ';
  } else if (v.raidWarp) {
    activity =
      v.raidWarp.t < v.raidWarp.du * 0.66
        ? '🌀 กำลังเปิดรอยแยกสู่เกาะอสูร'
        : '🌀 กำลังก้าวเข้าสู่รอยแยกมิติ';
  } else if (v.retWarp) {
    activity =
      v.retWarp.t < v.retWarp.du * 0.68
        ? '🌀 กำลังนั่งร่ายเปิดรอยแยกมิติ'
        : '🌀 กำลังเข้าสู่รอยแยกมิติ';
  } else if (d.st === 'tower') {
    const vsIdx = ctx.world.vs.indexOf(v);
    const pv = ctx.towerArenaParties.find((x) => x.vsIdx === vsIdx);
    const pm = ctx.towerRun.party.find((m) => m.vsIdx === vsIdx);
    const duelOpp = pm?.duelEnemyId ? ctx.towerRun.enemies.find((e) => e.id === pm.duelEnemyId) : undefined;
    if (pv?.introPhase === 'walk') {
      activity = '🚶 กำลังเดินเข้าสู่จุดประลอง';
    } else if (pv?.introPhase === 'spawn_wait') {
      activity = '👀 กำลังประชันหน้าคู่ดวน';
    } else if (pv && pv.dodgeT > 0) {
      activity = '💨 หลบพริ้วหลีกการโจมตี!';
    } else if (pv && pv.guardT > 0) {
      activity = '🛡️ กำลังตั้งท่าป้องกันค้าง';
    } else if (pv && pv.jumpT > 0) {
      activity = 'กำลังใช้วิชาตัวเบา';
    } else if (duelOpp && duelOpp.hp <= 0) {
      activity = `⏳ ชนะแล้ว! รอสุ่มคู่ดวน (${Math.max(1, Math.ceil(duelOpp.respawnT || 0))}วิ)`;
    } else if (v.atkMove && v.atkMove.t > 0) {
      activity = `${formatAtkMoveTag(v.atkMove)}: ${v.atkMove.name}`;
      isAtk = true;
    } else if (v.av2?.towerWt || v.av2?.wt) {
      activity = 'กำลังโคจรลมปราณ';
    } else if (pv && pv.readyT > 0) {
      activity = 'กำลังตั้งท่าเตรียมดวน 1-1';
    } else if (duelOpp) {
      activity = `⚔️ ดวน 1-1 กับ ${duelOpp.name} (Lv.${duelOpp.lv})`;
    } else {
      activity = '⚔️ รอคู่ดวนเกาะนิรันดร์';
    }
  } else if (d.ceremony) {
    activity =
      d.ceremony.phase === 'walk'
        ? 'เป้าหมาย: เดินไปลานน้ำพุปราณทำพิธี'
        : `☯️ กำลังเข้าพิธีที่ลานน้ำพุ (${Math.max(1, Math.ceil(d.ceremony.remSec))}วิ)`;
  } else if (d.dao) activity = 'กำลังตรัสรู้เต๋า';
  else if (d.as) activity = d.as.ph === 0 ? 'กำลังเดินสู่สุสาน' : d.as.ph === 1 ? 'กำลังประสานมือจุติ' : 'กำลังขึ้นสู่สุสานเซียน';
  else if (d.st === 'abyss' && v.hold) {
    activity = d.hp <= 0 ? '💫 กำลังฟื้นพลังบนเกาะสุริยคราส' : '🌑 กำลังสำรวจและฟาร์มเกาะสุริยคราส';
  } else if (d.st === 'raid' && v.hold) {
    if (v.rsT && ctx.frTime - v.rsT.k < 0.35) activity = 'กำลังวิ่งช่วยสหาย';
    else if ((v.av2?.dodgeT || 0) > 0) activity = '💨 หลบพริ้วหลีกการโจมตี!';
    else if ((v.av2?.guardT || 0) > 0) activity = '🛡️ กำลังตั้งท่าป้องกันค้าง';
    else if (v.av2?.lp) activity = 'กำลังใช้วิชาตัวเบา';
    else if (v.atkMove && v.atkMove.t > 0) {
      activity = `${formatAtkMoveTag(v.atkMove)}: ${v.atkMove.name}`;
      isAtk = true;
    } else if (v.av2?.mvg) activity = d.fm ? 'เป้าหมาย: เข้าประชิดสมุนอสูร' : 'เป้าหมาย: เข้าประชิดบอส';
    else if ((v.av2?.readyT || 0) > 0) activity = 'กำลังตั้งท่าเตรียมโจมตี';
    else if (v.av2?.wt) activity = 'กำลังโคจรลมปราณ';
    else if (d.fm) activity = 'กำลังปราบสมุนอสูร';
    else activity = 'กำลังรุมตีบอส';
  } else if (ctx.isDiscipleOnboarding(d)) {
    const ob = d.onboard!;
    if (ob.step === 'greet') {
      activity = ob.sub === 1 ? '🙏 กำลังพูดคุยทักทายท่านอาจารย์' : 'เป้าหมาย: เดินไปทักทายท่านอาจารย์';
    } else if (ob.step === 'explore') {
      activity = ob.sub === 1 ? '👀 กำลังเดินชมสำนัก' : 'เป้าหมาย: เดินสำรวจสำนัก';
    } else if (ob.step === 'gather') {
      activity =
        ob.sub === 1
          ? '🪓 กำลังตัดไม้มาสร้างเรือนเอง'
          : ob.sub === 2
          ? '🪵 กำลังขนไม้ไปลานเรือน'
          : ob.sub === 3
          ? 'เป้าหมาย: เดินไปขุดหินสร้างเรือน'
          : ob.sub === 4
          ? '⛏️ กำลังขุดหินมาสร้างเรือนเอง'
          : 'เป้าหมาย: เดินไปตัดไม้สร้างเรือน';
    } else {
      activity =
        ob.sub === 1
          ? '🔨 กำลังสร้างเรือนพักส่วนตัว'
          : v.carry
          ? '🪨 กำลังขนหินไปสร้างเรือนส่วนตัว'
          : 'เป้าหมาย: เดินไปสร้างเรือนส่วนตัว';
    }
  } else if (d.houseUp) {
    const hu = d.houseUp;
    if (hu.step === 'gather') {
      activity =
        hu.sub === 1
          ? `🪓 กำลังตัดไม้อัปเรือน Lv.${hu.targetLv}`
          : hu.sub === 2
          ? `🪵 กำลังขนไม้ไปอัปเรือน Lv.${hu.targetLv}`
          : hu.sub === 3
          ? `เป้าหมาย: เดินไปขุดหินอัปเรือน Lv.${hu.targetLv}`
          : hu.sub === 4
          ? `⛏️ กำลังขุดหินอัปเรือน Lv.${hu.targetLv}`
          : `เป้าหมาย: เดินไปตัดไม้อัปเรือน Lv.${hu.targetLv}`;
    } else {
      activity =
        hu.sub === 1
          ? `🔨 กำลังอัปเกรดเรือนเป็น Lv.${hu.targetLv}`
          : v.carry
          ? `🪨 กำลังขนหินไปอัปเรือน Lv.${hu.targetLv}`
          : `เป้าหมาย: เดินไปอัปเรือน Lv.${hu.targetLv}`;
    }
  } else if (d.st === 'heal') {
    activity =
      v.br?.k === 'sleep'
        ? v.br.t > 0
          ? '🛌 นอนพักฟื้นบาดแผล'
          : 'เป้าหมาย: เดินไปนอนพักฟื้นบนเตียง'
        : v._mv
        ? 'เป้าหมาย: เดินไปเรือนหมอ'
        : 'กำลังพักรักษาตัว';
  } else if (v.job) {
    const jobAct = v.job.t === -10 ? 'ขยายเกาะ' : v.job.upgrade ? 'อัปเกรด' : 'ก่อสร้าง';
    const jobTarget = v.job.t === -10 ? ` ${v.job.title || 'เกาะลอยฟ้า'}` : v.job.title ? ` ${v.job.title}` : 'อาคาร';
    if ((v.look || 0) > 0) activity = `เป้าหมาย: สำรวจจุด${jobAct}${jobTarget}`;
    else if (v._mv) activity = `เป้าหมาย: ไป${jobAct}${jobTarget}`;
    else activity = `🔨 กำลัง${jobAct}${jobTarget}`;
  } else if (v.task?.drop && (v.task.dropT || 0) > 0) {
    const dropK = v.task.dropKind ?? v.carry?.t;
    activity =
      dropK === 2
        ? 'กำลังเก็บพืชผักเข้าคลัง'
        : dropK === 1
        ? 'กำลังเก็บหินเข้าคลัง'
        : dropK === 3
        ? 'กำลังเก็บดินเข้าคลัง'
        : dropK === 4
        ? 'กำลังเก็บน้ำเข้าคลัง'
        : dropK === 0
        ? 'กำลังเก็บไม้เข้าคลัง'
        : 'กำลังเก็บของเข้าคลัง';
  } else if (v.carry) {
    activity =
      v.carry.t === 2
        ? 'กำลังขนพืชผักเข้าคลัง'
        : v.carry.t === 1
        ? 'กำลังขนหินเข้าคลัง'
        : v.carry.t === 3
        ? 'กำลังขนดินเข้าคลัง'
        : v.carry.t === 4
        ? 'กำลังขนน้ำเข้าคลัง'
        : 'กำลังขนไม้เข้าคลัง';
  } else if (v.fe) {
    activity =
      v.fe.ph === 0
        ? v._mv
          ? 'เป้าหมาย: ไปเอาปุ๋ย'
          : 'กำลังตักปุ๋ย'
        : v.fe.ph === 1
        ? 'กำลังแบกปุ๋ยไปแปลงผัก'
        : 'กำลังใส่ปุ๋ยปลูกผัก';
  } else if (v.tr) {
    if (v.tr.t <= 0 && v._mv)
      activity = d.ln < 0 ? 'เป้าหมาย: เดินไปลานฝึกหัด' : 'เป้าหมาย: เดินไปลานฝึก';
    else if (v.atkMove && v.atkMove.t > 0) {
      activity = `${formatAtkMoveTag(v.atkMove)}: ${v.atkMove.name}`;
      isAtk = true;
    } else if ((v.tr.readyT || 0) > 0) activity = 'กำลังตั้งท่าเตรียมฝึก';
    else {
      activity = TRAINING_LINEAGE_ACTIVITY[d.ln] || 'กำลังฝึกวิชา';
    }
  } else if (v.pk?.td) activity = v._mv ? 'เป้าหมาย: เดินไปดูแลสมุนไพร' : 'กำลังปลูกผักสมุนไพร';
  else if (v.task && !v.task.drop) {
    const nType = v.task.n?.t;
    const distToTarget = Math.hypot(v.tx - v.m.position.x, v.tz - v.m.position.z);
    const atNode = !v._mv && (v.look || 0) <= 0 && (v.w || 0) > 0 && distToTarget <= 0.36;
    if (atNode) {
      activity =
        nType === 2
          ? '🌾 กำลังเก็บเกี่ยวผัก'
          : nType === 1
          ? '⛏️ กำลังขุดหิน'
          : nType === 3
          ? '⛏️ กำลังขุดดิน'
          : nType === 4
          ? '🪣 กำลังตักน้ำ'
          : '🪓 กำลังตัดไม้';
    } else if ((v.look || 0) > 0) {
      activity =
        nType === 2
          ? 'เป้าหมาย: มองหาสมุนไพร'
          : nType === 1
          ? 'เป้าหมาย: มองหาศิลาปราณ'
          : nType === 3
          ? 'เป้าหมาย: มองหากองดิน'
          : nType === 4
          ? 'เป้าหมาย: มองหาบ่อน้ำ'
          : 'เป้าหมาย: มองหาไม้ทิพย์';
    } else {
      activity =
        nType === 2
          ? 'เป้าหมาย: เดินไปเก็บสมุนไพร'
          : nType === 1
          ? 'เป้าหมาย: เดินไปขุดหิน'
          : nType === 3
          ? 'เป้าหมาย: เดินไปขุดดิน'
          : nType === 4
          ? 'เป้าหมาย: เดินไปตักน้ำ'
          : 'เป้าหมาย: เดินไปตัดไม้';
    }
  } else if (v.br) {
    const ownH = ctx.getDiscipleHouse(d);
    const atOwnHouse =
      ownH && v.br.hubX != null && v.br.hubZ != null && Math.hypot(v.br.hubX - ownH.x, v.br.hubZ - ownH.z) < 0.25;
    if (v.br.k === 'sleep') {
      activity = v.br.t > 0 ? '🛌 กำลังนอนหลับพักผ่อนบนเตียง' : 'เป้าหมาย: เดินไปนอนพักที่เรือน';
    } else if (v._mv && !v.br.t) {
      activity = atOwnHouse
        ? 'เป้าหมาย: กลับไปพักที่เรือนส่วนตัว'
        : d.rt?.ph === 2
        ? 'เป้าหมาย: เดินไปจิบชาพักผ่อน'
        : 'เป้าหมาย: เดินไปพักฝึกจิต';
    } else if (atOwnHouse) {
      activity = '🏡 กำลังพักผ่อนที่เรือนส่วนตัว';
    } else {
      const brMap: Record<string, string> = {
        sit: d.rt?.ph === 2 ? 'กำลังจิบชาสนทนา' : 'กำลังนั่งสมาธิ',
        drink: 'กำลังดื่มน้ำพุวิญญาณ',
        eat: 'กำลังทานอาหาร',
        chat: 'กำลังสนทนากับสหาย',
        stretch: 'กำลังโคจรลมปราณ',
        dance: 'กำลังรำกระบวนท่า',
        look: 'กำลังศึกษาคัมภีร์',
        teachat: 'กำลังจิบชาสนทนา',
        sleep: '🛌 กำลังนอนหลับพักผ่อน',
      };
      activity = brMap[v.br.k] || 'กำลังฝึกจิต';
    }
  } else if (v.pk) activity = v._mv ? 'เป้าหมาย: เดินไปชมวิวสำนัก' : 'กำลังชมวิวสำนัก';

  let popKey = 'idle';
  if ((v.drop || 0) > 0) popKey = 'drop';
  else if (v.towerWalk && v.towerOnSect) popKey = 'tower_walk_pad';
  else if (v.towerJumpIn) popKey = 'tower_jump_in';
  else if (v.towerJumpRet) popKey = 'tower_jump_ret';
  else if (v.riftExit) popKey = 'rift_exit';
  else if (d.ko && typeof d.ko === 'object') popKey = `ko_${d.ko.ph}`;
  else if (v.raidWarp) popKey = 'raid_warp';
  else if (v.retWarp) popKey = 'ret_warp';
  else if (d.ceremony) popKey = `ceremony_${d.ceremony.phase}`;
  else if (d.dao) popKey = 'dao';
  else if (d.as) popKey = `as_${d.as.ph}`;
  else if (ctx.isDiscipleOnboarding(d)) {
    const ob = d.onboard!;
    popKey =
      ob.step === 'greet'
        ? ob.sub === 1
          ? 'onb_greet_talk'
          : 'onb_greet_go'
        : ob.step === 'explore'
        ? ob.sub === 1
          ? 'onb_exp_look'
          : 'onb_exp_go'
        : ob.step === 'gather'
        ? ob.sub === 1
          ? 'onb_gath_wood'
          : ob.sub === 2
          ? 'onb_carry_wood'
          : ob.sub === 4
          ? 'onb_gath_stone'
          : 'onb_gath_go'
        : ob.sub === 1
        ? 'onb_house_work'
        : 'onb_house_go';
  } else if (d.houseUp) {
    const hu = d.houseUp;
    popKey =
      hu.step === 'gather'
        ? hu.sub === 1
          ? 'hu_gath_wood'
          : hu.sub === 2
          ? 'hu_carry_wood'
          : hu.sub === 4
          ? 'hu_gath_stone'
          : 'hu_gath_go'
        : hu.sub === 1
        ? 'hu_build_work'
        : 'hu_build_go';
  } else if (isAtk && v.atkMove?.isCharging) popKey = `chg_hold_${v.atkMove.name}`;
  else if (isAtk && v.atkMove?.isCharged) popKey = `chg_${v.atkMove.name}`;
  else if (isAtk && v.atkMove?.skillSlot && v.atkMove.skillSlot !== 'passive') popKey = `sk_${v.atkMove.name}`;
  else if (d.st === 'raid') {
    if (v.rsT && ctx.frTime - v.rsT.k < 0.35) popKey = 'raid_help';
    else if ((v.av2?.dodgeT || 0) > 0) popKey = 'raid_dodge';
    else if ((v.av2?.guardT || 0) > 0) popKey = 'raid_guard';
    else if (v.av2?.lp) popKey = 'raid_leap';
    else if (v.av2?.mvg) popKey = d.fm ? 'raid_go_m' : 'raid_go_b';
    else if (v.av2?.wt) popKey = 'raid_med';
    else popKey = d.fm ? 'raid_m' : 'raid_b';
  } else if (d.st === 'tower') {
    const vsIdx = ctx.world.vs.indexOf(v);
    const pv = ctx.towerArenaParties.find((x) => x.vsIdx === vsIdx);
    if (pv?.introPhase === 'walk') popKey = 'tower_walk_in';
    else if (pv?.introPhase === 'spawn_wait') popKey = 'tower_spawn_wait';
    else if (pv && pv.dodgeT > 0) popKey = 'tower_dodge';
    else if (pv && pv.guardT > 0) popKey = 'tower_guard';
    else if (pv && pv.jumpT > 0) popKey = 'tower_leap';
    else popKey = 'tower_fight';
  } else if (d.st === 'heal') popKey = v._mv ? 'heal_go' : 'heal_do';
  else if (v.job) popKey = v._mv ? 'job_go' : 'job_do';
  else if (v.task?.drop && (v.task.dropT || 0) > 0) popKey = 'store_drop';
  else if (v.carry) popKey = `carry_${v.carry.t}`;
  else if (v.fe) popKey = `fe_${v.fe.ph}`;
  else if (v.tr) popKey = v.tr.t <= 0 && v._mv ? 'train_go' : 'train_do';
  else if (v.pk?.td) popKey = v._mv ? 'farm_go' : 'farm_do';
  else if (v.task && !v.task.drop) popKey = v._mv ? `task_go_${v.task.n?.t ?? 0}` : `task_do_${v.task.n?.t ?? 0}`;
  else if (v.br) popKey = v._mv && !v.br.t ? 'br_go' : `br_${v.br.k}`;

  let progress: { pct: number; remSec?: number; label: string; color: string } | undefined;
  if (d.ko && typeof d.ko === 'object') {
    const rate = d.ko.rs ? 2 : 1;
    if (isManualWarpingMeta && mcMeta.warpCast) {
      const wcMeta = mcMeta.warpCast;
      const isEntering = wcMeta.t >= wcMeta.du * 0.65;
      progress = {
        pct: Math.round(Math.max(0, Math.min(1, wcMeta.t / Math.max(0.1, wcMeta.du))) * 100),
        remSec: Math.max(0, wcMeta.du - wcMeta.t),
        label: isEntering ? 'เข้าสู่ประตูมิติ' : `วาร์ปสู่ ${wcMeta.label}`,
        color: '#38bdf8',
      };
    } else if (d.ko.ph === 0) {
      progress = {
        pct: Math.round(Math.max(0, Math.min(1, d.ko.t / KO_CRAWL_SEC)) * 100),
        remSec: Math.max(0, (KO_CRAWL_SEC - d.ko.t) / rate),
        label: 'คลานหลบภัย',
        color: '#7ac8ff',
      };
    } else if (d.ko.ph === 1) {
      progress = {
        pct: Math.round(Math.max(0, Math.min(1, d.ko.t / KO_MEDITATE_SEC)) * 100),
        remSec: Math.max(0, (KO_MEDITATE_SEC - d.ko.t) / rate),
        label: 'เปิดรอยแยกมิติ',
        color: '#88e6ff',
      };
    } else {
      progress = {
        pct: Math.round(Math.max(0, Math.min(1, d.ko.t / KO_ENTER_SEC)) * 100),
        remSec: Math.max(0, (KO_ENTER_SEC - d.ko.t) / rate),
        label: 'เข้าสู่รอยแยกมิติ',
        color: '#b4f0ff',
      };
    }
  } else if (isManualWarpingMeta && mcMeta.warpCast) {
    const wcMeta = mcMeta.warpCast;
    const isEntering = wcMeta.t >= wcMeta.du * 0.65;
    progress = {
      pct: Math.round(Math.max(0, Math.min(1, wcMeta.t / Math.max(0.1, wcMeta.du))) * 100),
      remSec: Math.max(0, wcMeta.du - wcMeta.t),
      label: isEntering ? 'เข้าสู่ประตูมิติ' : `วาร์ปสู่ ${wcMeta.label}`,
      color: '#38bdf8',
    };
  } else if (v.raidWarp) {
    const isEntering = v.raidWarp.t >= v.raidWarp.du * 0.66;
    progress = {
      pct: Math.round(Math.max(0, Math.min(1, v.raidWarp.t / Math.max(0.1, v.raidWarp.du))) * 100),
      remSec: Math.max(0, v.raidWarp.du - v.raidWarp.t),
      label: isEntering ? 'เข้าสู่รอยแยกมิติ' : 'เปิดรอยแยกสู่เกาะอสูร',
      color: '#88e6ff',
    };
  } else if (v.retWarp) {
    const isEntering = v.retWarp.t >= v.retWarp.du * 0.68;
    progress = {
      pct: Math.round(Math.max(0, Math.min(1, v.retWarp.t / Math.max(0.1, v.retWarp.du))) * 100),
      remSec: Math.max(0, v.retWarp.du - v.retWarp.t),
      label: isEntering ? 'เข้าสู่รอยแยกมิติ' : 'เปิดรอยแยกมิติ',
      color: '#88e6ff',
    };
  } else if (v.towerJumpIn) {
    const ji = v.towerJumpIn;
    progress = {
      pct: Math.round(Math.max(0, Math.min(1, ji.t / Math.max(0.1, ji.du))) * 100),
      remSec: Math.max(0, ji.du - ji.t),
      label: 'โดดข้ามสู่เกาะนิรันดร์',
      color: '#7ce2ff',
    };
  } else if (v.towerJumpRet) {
    const jr = v.towerJumpRet;
    const total = jr.delay + jr.du;
    progress = {
      pct: Math.round(Math.max(0, Math.min(1, jr.t / Math.max(0.1, total))) * 100),
      remSec: Math.max(0, total - jr.t),
      label: 'กระโดดข้ามเกาะกลับสำนัก',
      color: '#7ce2ff',
    };
  } else if (d.st === 'raid' && (v.av2?.guardT || 0) > 0) {
    const dur = Math.max(0.1, v.av2?.guardDur || 1.0);
    const rem = Math.max(0, v.av2?.guardT || 0);
    progress = {
      pct: Math.round(Math.max(0, Math.min(1, rem / dur)) * 100),
      remSec: rem,
      label: '🛡️ ตั้งท่าป้องกัน',
      color: '#6ce8ff',
    };
  } else if (d.st === 'tower' && !v.towerOnSect && !v.towerJumpIn && !v.towerJumpRet && (v.guardT || 0) > 0) {
    const dur = Math.max(0.1, v.guardDur || 1.0);
    const rem = Math.max(0, v.guardT || 0);
    progress = {
      pct: Math.round(Math.max(0, Math.min(1, rem / dur)) * 100),
      remSec: rem,
      label: '🛡️ ตั้งท่าป้องกัน',
      color: '#6ce8ff',
    };
  } else if (d.ceremony && d.ceremony.phase === 'ritual') {
    const total = Math.max(1, d.ceremony.totalSec);
    progress = {
      pct: Math.round(Math.max(0, Math.min(1, (total - d.ceremony.remSec) / total)) * 100),
      remSec: Math.max(0, d.ceremony.remSec),
      label: 'พิธีเลือกสาย',
      color: '#ffe08a',
    };
  } else if (d.dao) {
    progress = {
      pct: Math.round(Math.max(0, Math.min(1, (15 - d.dao.t) / 15)) * 100),
      remSec: Math.max(0, d.dao.t / 0.36),
      label: 'ตรัสรู้เต๋า',
      color: '#ffd23a',
    };
  } else if (d.as && d.as.ph > 0) {
    const dur = d.as.ph === 1 ? 3.4 : 4.2;
    progress = {
      pct: Math.round(Math.max(0, Math.min(1, d.as.t / dur)) * 100),
      remSec: Math.max(0, (dur - d.as.t) / 0.36),
      label: d.as.ph === 1 ? 'ประสานมือจุติ' : 'ขึ้นสู่สุสานเซียน',
      color: '#ffe08a',
    };
  } else if (v.av2?.sectWorkActive && v.av2.sectWorkLabel) {
    progress = {
      pct: Math.round(Math.max(0, Math.min(100, v.av2.sectWorkPct || 0))),
      remSec: Math.max(0, v.av2.sectWorkRemSec || 0),
      label: v.av2.sectWorkLabel,
      color: v.av2.sectWorkColor || '#72cf5a',
    };
  } else if (
    (d.houseUp?.step === 'build' && d.houseUp.sub === 1) ||
    (d.houseUp?.step === 'gather' && (d.houseUp.sub === 1 || d.houseUp.sub === 4)) ||
    (d.onboard?.step === 'house' && d.onboard.sub === 1) ||
    (d.onboard?.step === 'gather' && (d.onboard.sub === 1 || d.onboard.sub === 4)) ||
    v.job ||
    (v.task && !v.task.drop) ||
    v.pk?.td
  ) {
    progress = ctx.world.getVillagerWorkProgress(v) ?? undefined;
  } else if (v.tr && v.tr.t > 0) {
    progress = {
      pct: Math.round(Math.max(0, Math.min(1, v.tr.t / 16)) * 100),
      remSec: Math.max(0, (16 - v.tr.t) / 0.36),
      label: 'ฝึกวิชา',
      color: '#6ec8ff',
    };
  } else if (d.st !== 'heal' && v.br && v.br.t > 0 && v.br.d > 0 && v.br.d < 100) {
    progress = {
      pct: Math.round(Math.max(0, Math.min(1, v.br.t / v.br.d)) * 100),
      remSec: Math.max(0, (v.br.d - v.br.t) / 0.36),
      label: v.br.k === 'sleep' ? '🛌 นอนพักผ่อน' : v.br.k === 'teachat' ? 'จิบชา' : 'พักฝึกจิต',
      color: '#c4b8e8',
    };
  }

  return { icon, name, activity, color, isAtk, lv: d.lv, cp: ctx.cp(d), popKey, progress };
}
