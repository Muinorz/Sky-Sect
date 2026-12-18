import { ABYSS_ISLE_POS, ABYSS_ISLE_SURFACE_Y, ABYSS_PLAYABLE_RADIUS } from './abyss';
import { getSharedStrikeMaxReach } from './discipleCombatBrain';
import { getDiscipleAttackRange } from './gear';
import type { EternalArenaIslandHandle, IslandCollider } from './models/islands';
import type { WorldState } from './world';
import type { BuildingEntry, IslandZone, ResourceNode, SectSkinState, SectState } from '../types/game';

export interface ManualSectTarget {
  kind: 'dummy' | 'job' | 'farm' | 'node' | 'tend' | 'proc' | 'deliver';
  targetKey: string;
  x: number;
  z: number;
  dist: number;
  reach: number;
  inRange: boolean;
  tool: string;
  icon: string;
  actionLabel: string;
  fullLabel: string;
  color: string;
  nodeType: number;
  cur: number;
  max: number;
  pct: number;
  remSec: number;
  nodeHp?: number;
  node?: ResourceNode;
  farm?: BuildingEntry;
  job?: NonNullable<WorldState['job']>;
  warehouse?: BuildingEntry;
  dummy?: BuildingEntry;
  deliverIsDepot?: boolean;
}

export interface ManualEdgeJumpPoint {
  id: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  destKind: 'sect' | 'tower' | 'raid';
  destIslIdx: number;
  destX: number;
  destY: number;
  destZ: number;
  label: string;
  shortLabel: string;
  icon: string;
  locked: boolean;
  lockReason?: string;
}

export interface ManualSpatialContext {
  world: WorldState;
  st: SectState;
  IS: IslandZone[];
  towerPagoda: EternalArenaIslandHandle;
  colliders: IslandCollider[];
  getSkinState: () => SectSkinState;
  crf: () => number;
  getActiveWarehouseJobs: () => { recipeName: string; pct: number; remSec: number }[];
}

export function resolveManualSectTargetHelper(
  ctx: ManualSpatialContext,
  vsIdx: number
): ManualSectTarget | null {
  const v = ctx.world.vs[vsIdx];
  const d = v?.sx;
  if (!v || v.wk || !d) return null;
  const pm = v.m.position;
  const hx = pm.x;
  const hz = pm.z;
  const sectSkins = ctx.getSkinState();
  const rangeInfo = getDiscipleAttackRange(d, sectSkins);
  const dummyReach = getSharedStrikeMaxReach(rangeInfo, false, false);
  const workReach = 1.15;
  const jobReach = 1.45;
  const stickyKey = v.av2?.sectWorkActive ? v.av2.sectWorkTargetKey : undefined;

  // 0. If carrying gathered cargo (or mid-delivery animation), guide and deliver to Warehouse / Factory!
  if (v.carry || (v.av2?.sectWorkActive && v.av2.sectWorkKind === 'deliver')) {
    const ct = v.carry ? v.carry.t : (v.av2?.sectWorkNodeType ?? 0);
    const qty = v.carry ? (v.carry.t === 2 ? v.carry.q || 1 : v.carry.y || 1) : 1;
    const dep = ctx.world.depot(pm, v);
    const whB = dep
      ? ctx.world.bl.find((b) => b.t === 4 && !b.dead && Math.abs(b.x - dep.x) < 0.08 && Math.abs(b.z - dep.z) < 0.08)
      : undefined;
    const dropSpot = dep || ctx.world.campPileSpot(ct, pm);
    const dist = Math.hypot(dropSpot.x - hx, dropSpot.z - hz);
    const deliverReach = dep ? 1.65 : 1.35;
    const resLabel =
      ct === 2 ? 'ผลผลิต' : ct === 1 ? 'หินศิลา' : ct === 3 ? 'ดิน' : ct === 4 ? 'น้ำเซียน' : 'ไม้';
    const isDropping = !!v.av2?.sectWorkActive && v.av2.sectWorkKind === 'deliver';
    const pct = isDropping ? Math.max(0, Math.min(100, v.av2?.sectWorkPct || 0)) : 0;
    const remSec = isDropping ? Math.max(0, v.av2?.sectWorkRemSec ?? 0.65) : 0.65;
    return {
      kind: 'deliver',
      targetKey: 'deliver:cargo',
      x: dropSpot.x,
      z: dropSpot.z,
      dist,
      reach: deliverReach,
      inRange: dist <= deliverReach || isDropping,
      tool: '',
      icon: dep ? '🏭' : '📦',
      actionLabel: dep ? 'ส่งเข้าคลัง' : 'วางเสบียง',
      fullLabel: dep ? `ส่ง${resLabel}เข้าหอคลังแปรรูป` : `วาง${resLabel}ที่กองเสบียง`,
      color: '#fbbf24',
      nodeType: ct,
      cur: pct,
      max: 100,
      pct,
      remSec,
      nodeHp: qty,
      warehouse: whB,
      deliverIsDepot: !!dep,
    };
  }

  // 1. Training dummy within immediate combat reach keeps combat mode active
  let nearDummy: BuildingEntry | null = null;
  let dummyDist = Infinity;
  for (const b of ctx.world.bl) {
    if (b.t !== 3 || b.dead) continue;
    const dd = Math.hypot(b.x - hx, b.z - hz);
    if (dd < dummyDist) {
      dummyDist = dd;
      nearDummy = b;
    }
  }
  if (nearDummy && dummyDist <= dummyReach && !stickyKey) {
    return {
      kind: 'dummy',
      targetKey: `dummy:${nearDummy.i},${nearDummy.j}`,
      x: nearDummy.x,
      z: nearDummy.z,
      dist: dummyDist,
      reach: dummyReach,
      inRange: true,
      tool: '',
      icon: '⚔️',
      actionLabel: 'ฝึกโจมตี',
      fullLabel: 'หุ่นฝึกยุทธ์',
      color: '#38bdf8',
      nodeType: -1,
      cur: 0,
      max: 1,
      pct: 0,
      remSec: 0,
      dummy: nearDummy,
    };
  }

  const gatherSpd = ctx.world.getUnitGatherSpd(v);
  const buildSpd = ctx.world.getUnitBuildSpd(v);

  let stickyTarget: ManualSectTarget | null = null;
  let bestInRange: ManualSectTarget | null = null;
  let bestInRangePri = Infinity;
  let bestOutRange: ManualSectTarget | null = null;
  let bestOutRangeDist = Infinity;

  const consider = (cand: ManualSectTarget): void => {
    if (stickyKey && cand.targetKey === stickyKey && cand.dist <= cand.reach + 0.22) {
      stickyTarget = cand;
      return;
    }
    if (cand.inRange) {
      const pri = cand.kind === 'tend' ? cand.dist + 0.45 : cand.dist;
      if (pri < bestInRangePri) {
        bestInRangePri = pri;
        bestInRange = cand;
      }
    } else if (!bestInRange && cand.dist < bestOutRangeDist) {
      bestOutRangeDist = cand.dist;
      bestOutRange = cand;
    }
  };

  // 2. Active construction / upgrade / island expansion job
  const job = ctx.world.job;
  if (job) {
    const dj = Math.hypot(job.x - hx, job.z - hz);
    if (dj <= 3.2) {
      const key = `job:${job.t}:${Math.round(job.x * 10)},${Math.round(job.z * 10)}`;
      const inR = dj <= jobReach;
      const need =
        (stickyKey && key === stickyKey && dj <= jobReach + 0.22) ||
        (inR ? dj < bestInRangePri : !bestInRange && dj < bestOutRangeDist);
      if (need) {
        const htTotal = job.ht || 6;
        const curW = Math.max(0, job.savedW || 0);
        const buildRate = 0.68 * (1 + (ctx.st.rest ? 0.5 : 0) + ctx.crf()) * buildSpd;
        const pct = Math.max(0, Math.min(100, Math.round((curW / htTotal) * 100)));
        const remSec = Math.max(0, (htTotal - curW) / Math.max(0.1, buildRate));
        const actionLabel = job.t === -10 ? 'ขยายเกาะ' : job.upgrade ? 'อัปเกรด' : 'ก่อสร้าง';
        consider({
          kind: 'job',
          targetKey: key,
          x: job.x,
          z: job.z,
          dist: dj,
          reach: jobReach,
          inRange: inR,
          tool: 'h',
          icon: '🔨',
          actionLabel,
          fullLabel: `${actionLabel}: ${job.title || 'สิ่งปลูกสร้าง'}`,
          color: '#f5b840',
          nodeType: -1,
          cur: curW,
          max: htTotal,
          pct,
          remSec,
          job,
        });
      }
    }
  }

  // 3. Ripe farms (harvest with sickle) & unripe farms (tend with hoe)
  for (let bi = 0; bi < ctx.world.bl.length; bi++) {
    if (stickyTarget) break;
    const b = ctx.world.bl[bi];
    if ((b.t !== 35 && b.t !== 0) || b.dead) continue;
    const df = Math.hypot(b.x - hx, b.z - hz);
    if (df > 3.2) continue;
    const inR = df <= workReach;
    if (b.node && b.node.hp > 0) {
      const key = `farm:${b.i},${b.j}`;
      const need =
        (stickyKey && key === stickyKey && df <= workReach + 0.22) ||
        (inR ? df < bestInRangePri : !bestInRange && df < bestOutRangeDist);
      if (!need) continue;
      const workMax = 2.0;
      const curW = Math.max(0, b.node.workW || 0);
      const gatherRate = 0.72 * gatherSpd;
      const pct = Math.max(0, Math.min(100, Math.round((curW / workMax) * 100)));
      const remSec = Math.max(0, (workMax - curW) / Math.max(0.1, gatherRate));
      consider({
        kind: 'farm',
        targetKey: key,
        x: b.x,
        z: b.z,
        dist: df,
        reach: workReach,
        inRange: inR,
        tool: 'k',
        icon: '🌾',
        actionLabel: 'เก็บเกี่ยว',
        fullLabel: 'เก็บเกี่ยวแปลงผัก',
        color: '#f2c94c',
        nodeType: 2,
        cur: curW,
        max: workMax,
        pct,
        remSec,
        farm: b,
      });
    } else {
      const key = `tend:${b.i},${b.j}`;
      const pri = df + 0.45;
      const need =
        (stickyKey && key === stickyKey && df <= workReach + 0.22) ||
        (inR ? pri < bestInRangePri : !bestInRange && df < bestOutRangeDist);
      if (!need) continue;
      const workMax = 3.2;
      const curW = Math.max(0, b.tendW || 0);
      const tendRate = 1.0 * gatherSpd;
      const pct = Math.max(0, Math.min(100, Math.round((curW / workMax) * 100)));
      const remSec = Math.max(0, (workMax - curW) / Math.max(0.1, tendRate));
      consider({
        kind: 'tend',
        targetKey: key,
        x: b.x,
        z: b.z,
        dist: df,
        reach: workReach,
        inRange: inR,
        tool: 'w',
        icon: '🌿',
        actionLabel: 'พรวนดิน',
        fullLabel: 'ดูแลแปลงผัก',
        color: '#7cd96e',
        nodeType: 2,
        cur: curW,
        max: workMax,
        pct,
        remSec,
        farm: b,
      });
    }
  }

  // 4. Resource nodes (wood, stone, dirt, water)
  if (!stickyTarget) {
    for (let ni = 0; ni < ctx.world.nodes.length; ni++) {
      const n = ctx.world.nodes[ni];
      if (n.hp <= 0 || n.re > 0) continue;
      const dn = Math.hypot(n.x - hx, n.z - hz);
      if (dn > 3.2) continue;
      const inR = dn <= workReach;
      const isSticky = !!stickyKey && stickyKey === `node:${ni}:${n.t}` && dn <= workReach + 0.22;
      if (!isSticky && !(inR ? dn < bestInRangePri : !bestInRange && dn < bestOutRangeDist)) {
        continue;
      }
      const workMax = ctx.world.tools ? 2.0 : 3.5;
      const curW = Math.max(0, n.workW || 0);
      const gatherRate = 0.68 * gatherSpd;
      const pct = Math.max(0, Math.min(100, Math.round((curW / workMax) * 100)));
      const remSec = Math.max(0, (workMax - curW) / Math.max(0.1, gatherRate));
      const tool = n.t === 1 ? 'p' : n.t === 3 ? 's' : n.t === 4 ? 'u' : 'x';
      const icon = n.t === 1 ? '⛏️' : n.t === 3 ? '🪴' : n.t === 4 ? '💧' : '🪓';
      const actionLabel = n.t === 1 ? 'ขุดหิน' : n.t === 3 ? 'ขุดดิน' : n.t === 4 ? 'ตักน้ำ' : 'ตัดไม้';
      const fullLabel = n.t === 1 ? 'ขุดหินศิลา' : n.t === 3 ? 'ขุดดิน' : n.t === 4 ? 'ตักน้ำเซียน' : 'ตัดต้นไม้';
      const color = n.t === 1 ? '#78c8f0' : n.t === 3 ? '#c88c4e' : n.t === 4 ? '#4ad2ff' : '#72cf5a';
      consider({
        kind: 'node',
        targetKey: `node:${ni}:${n.t}`,
        x: n.x,
        z: n.z,
        dist: dn,
        reach: workReach,
        inRange: inR,
        tool,
        icon,
        actionLabel,
        fullLabel,
        color,
        nodeType: n.t,
        cur: curW,
        max: workMax,
        pct,
        remSec,
        nodeHp: n.hp,
        node: n,
      });
      if (stickyTarget) break;
    }
  }

  // 5. Warehouse with active crafting/processing jobs
  if (!stickyTarget) {
    const activeWhJobs = ctx.getActiveWarehouseJobs();
    if (activeWhJobs.length > 0) {
      const wh = ctx.world.bl.find((b) => b.t === 4 && !b.dead);
      if (wh) {
        const dw = Math.hypot(wh.x - hx, wh.z - hz);
        if (dw <= 3.2) {
          const j0 = activeWhJobs[0];
          consider({
            kind: 'proc',
            targetKey: `proc:${wh.i},${wh.j}`,
            x: wh.x,
            z: wh.z,
            dist: dw,
            reach: jobReach,
            inRange: dw <= jobReach,
            tool: 'h',
            icon: '🔨',
            actionLabel: 'แปรรูป',
            fullLabel: `แปรรูป: ${j0.recipeName}`,
            color: '#f5b840',
            nodeType: -1,
            cur: j0.pct,
            max: 100,
            pct: j0.pct,
            remSec: j0.remSec,
            warehouse: wh,
          });
        }
      }
    }
  }

  if (stickyTarget) return stickyTarget;
  if (bestInRange) return bestInRange;
  if (bestOutRange) return bestOutRange;

  if (nearDummy && dummyDist <= 7.5) {
    return {
      kind: 'dummy',
      targetKey: `dummy:${nearDummy.i},${nearDummy.j}`,
      x: nearDummy.x,
      z: nearDummy.z,
      dist: dummyDist,
      reach: dummyReach,
      inRange: false,
      tool: '',
      icon: '⚔️',
      actionLabel: 'ฝึกโจมตี',
      fullLabel: 'หุ่นฝึกยุทธ์',
      color: '#38bdf8',
      nodeType: -1,
      cur: 0,
      max: 1,
      pct: 0,
      remSec: 0,
      dummy: nearDummy,
    };
  }

  return null;
}

export function getManualEdgeJumpPointsHelper(
  ctx: ManualSpatialContext,
  curKind: 'sect' | 'tower' | 'raid',
  curIslIdx: number,
  onTrainYard: boolean
): ManualEdgeJumpPoint[] {
  const pts: ManualEdgeJumpPoint[] = [];
  const tp = ctx.towerPagoda?.position;

  const getSectNorthPad = (): { x: number; z: number; y: number } => {
    const rawZ = ctx.world.northRimZ + 0.14;
    const spot = ctx.world.isWalkable(0, rawZ, 0.14)
      ? { x: 0, z: rawZ }
      : ctx.world.nearestWalkable(0, rawZ, 0.14) || { x: 0, z: rawZ };
    return { x: spot.x, z: spot.z, y: ctx.world.jy(spot) };
  };

  const getSectEastPad = (): { x: number; z: number; y: number } => {
    const lx = ctx.world.qinggongLaunchX;
    const lz = ctx.world.qinggongLaunchZ;
    return { x: lx, z: lz, y: ctx.world.jy({ x: lx, z: lz }) };
  };

  const getRaidEdgePoint = (
    zi: number,
    targetX: number,
    targetZ: number,
    rad = 4.78
  ): { x: number; y: number; z: number } => {
    const cp = ctx.IS[zi].p;
    const dx = targetX - cp[0];
    const dz = targetZ - cp[2];
    const len = Math.hypot(dx, dz) || 1;
    let ex = cp[0] + (dx / len) * rad;
    let ez = cp[2] + (dz / len) * rad;
    for (const c of ctx.colliders) {
      const cdx = ex - c.x;
      const cdz = ez - c.z;
      const cd = Math.hypot(cdx, cdz);
      if (cd < c.r + 0.36 && cd > 1e-4) {
        ex = c.x + (cdx / cd) * (c.r + 0.36);
        ez = c.z + (cdz / cd) * (c.r + 0.36);
      }
    }
    const dC = Math.hypot(ex - cp[0], ez - cp[2]);
    if (dC > 5.25) {
      ex = cp[0] + ((ex - cp[0]) / dC) * 5.25;
      ez = cp[2] + ((ez - cp[2]) / dC) * 5.25;
    }
    return { x: ex, y: cp[1], z: ez };
  };

  if (curKind === 'sect' && !onTrainYard) {
    // 1. South edge -> South Training Yard
    const sZ = ctx.world.southLeapZ;
    const aZ = ctx.world.arenaPadZ;
    pts.push({
      id: 'sect_to_yard',
      x: 0,
      y: ctx.world.jy({ x: 0, z: sZ }),
      z: sZ,
      yaw: 0,
      destKind: 'sect',
      destIslIdx: -1,
      destX: 0,
      destY: ctx.world.jy({ x: 0, z: aZ }),
      destZ: aZ,
      label: 'ข้ามไปลานฝึกยุทธ์',
      shortLabel: 'ไปลานฝึก',
      icon: '🥋',
      locked: false,
    });

    // 2. East edge -> Eternal Tower Arena
    if (tp) {
      const east = getSectEastPad();
      const destX = tp[0] - 4.15;
      const destZ = tp[2] + 0.18;
      pts.push({
        id: 'sect_to_tower',
        x: east.x,
        y: east.y,
        z: east.z,
        yaw: Math.atan2(destX - east.x, destZ - east.z),
        destKind: 'tower',
        destIslIdx: -1,
        destX,
        destY: ctx.towerPagoda.getSurfaceY(),
        destZ,
        label: 'ข้ามไปเกาะนิรันดร์',
        shortLabel: 'ไปนิรันดร์',
        icon: '🏟️',
        locked: false,
      });
    }

    // 3. North edge -> Monster Island 1 (IS[0])
    if (ctx.IS[0]) {
      const north = getSectNorthPad();
      const dest = getRaidEdgePoint(0, 0, -9.2, 4.72);
      const locked = ctx.st.un < 1;
      pts.push({
        id: 'sect_to_raid_0',
        x: north.x,
        y: north.y,
        z: north.z,
        yaw: Math.atan2(dest.x - north.x, dest.z - north.z),
        destKind: 'raid',
        destIslIdx: 0,
        destX: dest.x,
        destY: dest.y,
        destZ: dest.z,
        label: locked ? 'เกาะอสูร 1 (ยังไม่ปลดล็อก)' : `ข้ามไป ${ctx.IS[0].n}`,
        shortLabel: locked ? 'ล็อกอยู่' : 'ไปเกาะ 1',
        icon: locked ? '🔒' : '🏝️',
        locked,
        lockReason: locked ? 'ยังไม่ปลดล็อกเกาะอสูร 1' : undefined,
      });
    }
    return pts;
  }

  if (curKind === 'sect' && onTrainYard) {
    // North edge of South Training Yard -> Sect Main Island
    const aZ = ctx.world.arenaPadZ;
    const sZ = ctx.world.southLeapZ;
    pts.push({
      id: 'yard_to_sect',
      x: 0,
      y: ctx.world.jy({ x: 0, z: aZ }),
      z: aZ,
      yaw: Math.PI,
      destKind: 'sect',
      destIslIdx: -1,
      destX: 0,
      destY: ctx.world.jy({ x: 0, z: sZ }),
      destZ: sZ,
      label: 'ข้ามกลับเกาะสำนัก',
      shortLabel: 'กลับสำนัก',
      icon: '⛩️',
      locked: false,
    });
    return pts;
  }

  if (curKind === 'tower' && tp) {
    // West edge of Eternal Tower Arena -> Sect Main Island East Pad
    const east = getSectEastPad();
    const landSpot = ctx.world.isWalkable(east.x, east.z, 0.14)
      ? east
      : { ...(ctx.world.nearestWalkable(east.x, east.z, 0.14) || east), y: east.y };
    const px = tp[0] - 4.22;
    const pz = tp[2] + 0.2;
    pts.push({
      id: 'tower_to_sect',
      x: px,
      y: ctx.towerPagoda.getSurfaceY(),
      z: pz,
      yaw: Math.atan2(landSpot.x - px, landSpot.z - pz),
      destKind: 'sect',
      destIslIdx: -1,
      destX: landSpot.x,
      destY: ctx.world.jy(landSpot),
      destZ: landSpot.z,
      label: 'ข้ามกลับเกาะสำนัก',
      shortLabel: 'กลับสำนัก',
      icon: '⛩️',
      locked: false,
    });
    return pts;
  }

  if (curKind === 'raid' && curIslIdx >= 0 && ctx.IS[curIslIdx]) {
    // Backward edge: zi === 0 -> Sect Island, zi > 0 -> Monster Island zi - 1
    if (curIslIdx === 0) {
      const edge = getRaidEdgePoint(0, 0, -9.2, 4.78);
      const north = getSectNorthPad();
      pts.push({
        id: 'raid_0_to_sect',
        x: edge.x,
        y: edge.y,
        z: edge.z,
        yaw: Math.atan2(north.x - edge.x, north.z - edge.z),
        destKind: 'sect',
        destIslIdx: -1,
        destX: north.x,
        destY: north.y,
        destZ: north.z,
        label: 'ข้ามกลับเกาะสำนัก',
        shortLabel: 'กลับสำนัก',
        icon: '⛩️',
        locked: false,
      });
    } else {
      const prevIsl = ctx.IS[curIslIdx - 1];
      const curIsl = ctx.IS[curIslIdx];
      const edge = getRaidEdgePoint(curIslIdx, prevIsl.p[0], prevIsl.p[2], 4.78);
      const dest = getRaidEdgePoint(curIslIdx - 1, curIsl.p[0], curIsl.p[2], 4.72);
      pts.push({
        id: `raid_${curIslIdx}_to_${curIslIdx - 1}`,
        x: edge.x,
        y: edge.y,
        z: edge.z,
        yaw: Math.atan2(dest.x - edge.x, dest.z - edge.z),
        destKind: 'raid',
        destIslIdx: curIslIdx - 1,
        destX: dest.x,
        destY: dest.y,
        destZ: dest.z,
        label: `กลับไปเกาะ ${curIslIdx} (${prevIsl.n})`,
        shortLabel: `ไปเกาะ ${curIslIdx}`,
        icon: '🏝️',
        locked: false,
      });
    }

    // Forward edge: zi -> zi + 1
    if (curIslIdx + 1 < ctx.IS.length) {
      const nextIsl = ctx.IS[curIslIdx + 1];
      const curIsl = ctx.IS[curIslIdx];
      const edge = getRaidEdgePoint(curIslIdx, nextIsl.p[0], nextIsl.p[2], 4.78);
      const dest = getRaidEdgePoint(curIslIdx + 1, curIsl.p[0], curIsl.p[2], 4.72);
      const locked = curIslIdx + 1 >= ctx.st.un;
      pts.push({
        id: `raid_${curIslIdx}_to_${curIslIdx + 1}`,
        x: edge.x,
        y: edge.y,
        z: edge.z,
        yaw: Math.atan2(dest.x - edge.x, dest.z - edge.z),
        destKind: 'raid',
        destIslIdx: curIslIdx + 1,
        destX: dest.x,
        destY: dest.y,
        destZ: dest.z,
        label: locked
          ? `เกาะ ${curIslIdx + 2} (ยังไม่ปลดล็อก)`
          : `ข้ามไปเกาะ ${curIslIdx + 2} (${nextIsl.n})`,
        shortLabel: locked ? 'ล็อกอยู่' : `ไปเกาะ ${curIslIdx + 2}`,
        icon: locked ? '🔒' : '🏝️',
        locked,
        lockReason: locked ? `🌫️ หมอกอสูรยังปิดกั้นเกาะ ${curIslIdx + 2} (ต้องพิชิตเกาะก่อนหน้า)` : undefined,
      });
    }
  }

  return pts;
}

export function resolveManualEdgeJumpHelper(
  ctx: ManualSpatialContext,
  hx: number,
  hz: number,
  curKind: 'sect' | 'tower' | 'raid',
  curIslIdx: number,
  onTrainYard: boolean,
  maxDist = 0.92
): { pt: ManualEdgeJumpPoint; dist: number } | null {
  const pts = getManualEdgeJumpPointsHelper(ctx, curKind, curIslIdx, onTrainYard);
  let best: ManualEdgeJumpPoint | null = null;
  let bestD = maxDist;
  for (let i = 0; i < pts.length; i++) {
    const pt = pts[i];
    const d = Math.hypot(hx - pt.x, hz - pt.z);
    if (d <= bestD) {
      bestD = d;
      best = pt;
    }
  }
  return best ? { pt: best, dist: bestD } : null;
}

export function clampManualFlightBoundsHelper(
  ctx: ManualSpatialContext,
  p: { x: number; z: number },
  vel?: { vx?: number; vz?: number }
): boolean {
  const mc = ctx.world.manualControl;
  if (mc.crossLeap) return false;

  const px = p.x;
  const pz = p.z;
  const edgeM = 0.14;

  const clampToCircle = (cx: number, cz: number, r: number): boolean => {
    const dx = px - cx;
    const dz = pz - cz;
    const dc = Math.hypot(dx, dz);
    if (dc <= r) return false;
    const inv = 1 / (dc || 1);
    const nx = dx * inv;
    const nz = dz * inv;
    p.x = cx + nx * r;
    p.z = cz + nz * r;
    if (vel) {
      const vx = vel.vx ?? 0;
      const vz = vel.vz ?? 0;
      const vn = vx * nx + vz * nz;
      if (vn > 0) {
        vel.vx = vx - nx * vn;
        vel.vz = vz - nz * vn;
      }
    }
    return true;
  };

  const clampToSquare = (cx: number, cz: number, halfW: number, halfD: number): boolean => {
    let clamped = false;
    if (p.x > cx + halfW) {
      p.x = cx + halfW;
      if (vel && (vel.vx ?? 0) > 0) vel.vx = 0;
      clamped = true;
    } else if (p.x < cx - halfW) {
      p.x = cx - halfW;
      if (vel && (vel.vx ?? 0) < 0) vel.vx = 0;
      clamped = true;
    }
    if (p.z > cz + halfD) {
      p.z = cz + halfD;
      if (vel && (vel.vz ?? 0) > 0) vel.vz = 0;
      clamped = true;
    } else if (p.z < cz - halfD) {
      p.z = cz - halfD;
      if (vel && (vel.vz ?? 0) < 0) vel.vz = 0;
      clamped = true;
    }
    return clamped;
  };

  // Strict single-island containment: normal jumping/gliding CANNOT cross island gaps
  if (mc.lastSafeSt === 'tower') {
    const tp = ctx.towerPagoda?.position;
    if (tp) return clampToSquare(tp[0], tp[2], 4.82, 4.82);
    return false;
  }

  if (mc.lastSafeSt === 'abyss') {
    return clampToCircle(ABYSS_ISLE_POS[0], ABYSS_ISLE_POS[2], ABYSS_PLAYABLE_RADIUS - 0.35);
  }

  if (mc.lastSafeSt === 'raid') {
    const zi = Math.max(0, Math.min(ctx.IS.length - 1, mc.lastSafeIsl));
    const cp = ctx.IS[zi]?.p;
    if (cp) return clampToCircle(cp[0], cp[2], 5.55);
    return false;
  }

  // Sect Main Island OR South Training Yard (strictly separated across the void gap)
  const voidMidZ = ctx.world.yardStartJ - 4.5;
  const onTrainYard = mc.lastSafeZ >= voidMidZ;

  // Fast O(1) interior check on the hero's current sect sub-island
  const ti0 = Math.round(px + 3.5);
  const tj0 = Math.round(pz + 3.5);
  const tile0 = ctx.world.land[`${ti0},${tj0}`];
  if (tile0 && Boolean(tile0.isTrainZone) === onTrainYard) {
    const cx = ti0 - 3.5;
    const cz = tj0 - 3.5;
    const nL = ctx.world.land[`${ti0 - 1},${tj0}`];
    const nR = ctx.world.land[`${ti0 + 1},${tj0}`];
    const nU = ctx.world.land[`${ti0},${tj0 - 1}`];
    const nD = ctx.world.land[`${ti0},${tj0 + 1}`];
    const minX = cx - (nL && Boolean(nL.isTrainZone) === onTrainYard ? 0.5 : 0.5 - edgeM);
    const maxX = cx + (nR && Boolean(nR.isTrainZone) === onTrainYard ? 0.5 : 0.5 - edgeM);
    const minZ = cz - (nU && Boolean(nU.isTrainZone) === onTrainYard ? 0.5 : 0.5 - edgeM);
    const maxZ = cz + (nD && Boolean(nD.isTrainZone) === onTrainYard ? 0.5 : 0.5 - edgeM);
    if (px >= minX && px <= maxX && pz >= minZ && pz <= maxZ) {
      return false;
    }
  }

  let bestD = Infinity;
  let bestX = px;
  let bestZ = pz;
  const tl = ctx.world.tl;
  for (let k = 0; k < tl.length; k++) {
    const t = tl[k];
    if (Boolean(t.isTrainZone) !== onTrainYard) continue;
    const cx = t.x;
    const cz = t.z;
    const nL = ctx.world.land[`${t.i - 1},${t.j}`];
    const nR = ctx.world.land[`${t.i + 1},${t.j}`];
    const nU = ctx.world.land[`${t.i},${t.j - 1}`];
    const nD = ctx.world.land[`${t.i},${t.j + 1}`];
    const minX = cx - (nL && Boolean(nL.isTrainZone) === onTrainYard ? 0.5 : 0.5 - edgeM);
    const maxX = cx + (nR && Boolean(nR.isTrainZone) === onTrainYard ? 0.5 : 0.5 - edgeM);
    const minZ = cz - (nU && Boolean(nU.isTrainZone) === onTrainYard ? 0.5 : 0.5 - edgeM);
    const maxZ = cz + (nD && Boolean(nD.isTrainZone) === onTrainYard ? 0.5 : 0.5 - edgeM);
    const qx = px < minX ? minX : px > maxX ? maxX : px;
    const qz = pz < minZ ? minZ : pz > maxZ ? maxZ : pz;
    const d = Math.hypot(px - qx, pz - qz);
    if (d <= 1e-6) {
      return false;
    }
    if (d < bestD) {
      bestD = d;
      bestX = qx;
      bestZ = qz;
    }
  }

  if (!Number.isFinite(bestD)) return false;

  p.x = bestX;
  p.z = bestZ;
  if (vel && bestD > 1e-5) {
    const nx = (px - bestX) / bestD;
    const nz = (pz - bestZ) / bestD;
    const vx = vel.vx ?? 0;
    const vz = vel.vz ?? 0;
    const vn = vx * nx + vz * nz;
    if (vn > 0) {
      vel.vx = vx - nx * vn;
      vel.vz = vz - nz * vn;
    }
  }
  return true;
}

export function resolveManualSurfaceAtHelper(
  ctx: ManualSpatialContext,
  x: number,
  z: number
): { kind: 'sect' | 'tower' | 'raid' | 'raid_locked' | 'abyss'; islIdx: number; y: number } | null {
  const tp = ctx.towerPagoda?.position;
  if (tp && Math.abs(x - tp[0]) <= 5.05 && Math.abs(z - tp[2]) <= 5.05) {
    return { kind: 'tower', islIdx: -1, y: ctx.towerPagoda.getSurfaceY() };
  }
  if (Math.hypot(x - ABYSS_ISLE_POS[0], z - ABYSS_ISLE_POS[2]) <= ABYSS_PLAYABLE_RADIUS + 0.35) {
    return { kind: 'abyss', islIdx: -1, y: ABYSS_ISLE_SURFACE_Y };
  }
  if (ctx.world.onLand(x, z)) {
    return { kind: 'sect', islIdx: -1, y: ctx.world.jy({ x, z }) };
  }
  for (let zi = 0; zi < ctx.IS.length; zi++) {
    const cp = ctx.IS[zi].p;
    if (Math.hypot(x - cp[0], z - cp[2]) <= 5.85) {
      return { kind: zi < ctx.st.un ? 'raid' : 'raid_locked', islIdx: zi, y: cp[1] };
    }
  }
  return null;
}
