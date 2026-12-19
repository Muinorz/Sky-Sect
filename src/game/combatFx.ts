import * as THREE from 'three';
import type { AvatarRig, DiscipleData, LineageSkillDef, SectSkinState, SkillSlotKey } from '../types/game';
import type { SfxKey, SfxOptions } from './audio';
import { LN } from './constants';
import {
  getDiscipleAttackRange,
  getDiscipleAttackSpeed,
  getWeaponCombatProfile,
  getWeaponFxColor,
  type WeaponSpecialAttack,
} from './gear';
import { getWeaponEmitPoints } from './models/characters';
import type { FxSystem, ProjectileKind } from './models/fx';

export interface WeaponFxPoints {
  guard: THREE.Vector3;
  mid: THREE.Vector3;
  tip: THREE.Vector3;
  cast: THREE.Vector3;
  alt: THREE.Vector3;
  altL: THREE.Vector3;
  slash: THREE.Vector3;
  leftHand: THREE.Vector3;
  chest: THREE.Vector3;
  turret: THREE.Vector3;
  hasAlt: boolean;
  hasAltL: boolean;
  hasLeftHand: boolean;
  hasChest: boolean;
  hasTurret: boolean;
}

export interface CombatFxContext {
  fx: FxSystem;
  skins: SectSkinState | null | undefined;
  pts: WeaponFxPoints;
  sfx: (key: SfxKey, x?: number, z?: number, opts?: SfxOptions) => void;
}

export function createWeaponFxPoints(): WeaponFxPoints {
  return {
    guard: new THREE.Vector3(),
    mid: new THREE.Vector3(),
    tip: new THREE.Vector3(),
    cast: new THREE.Vector3(),
    alt: new THREE.Vector3(),
    altL: new THREE.Vector3(),
    slash: new THREE.Vector3(),
    leftHand: new THREE.Vector3(),
    chest: new THREE.Vector3(),
    turret: new THREE.Vector3(),
    hasAlt: false,
    hasAltL: false,
    hasLeftHand: false,
    hasChest: false,
    hasTurret: false,
  };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function getLineageSkillSfx(ln: number): SfxKey {
  switch (ln) {
    case 0:
      return 'sk_sword';
    case 1:
      return 'sk_shield';
    case 2:
      return 'sk_magic';
    case 3:
      return 'sk_alchemy';
    case 4:
      return 'sk_bow';
    case 5:
      return 'sk_mech';
    case 6:
      return 'sk_heavy';
    case 7:
      return 'sk_spear';
    case 8:
      return 'sk_gun';
    case 9:
      return 'sk_daoist';
    case 10:
      return 'sk_fist';
    case 11:
      return 'sk_shadow';
    case 12:
      return 'sk_hulk';
    default:
      return 'skill_cast';
  }
}

export function getLineageCuteStyle(ln: number): 'star' | 'heart' | 'petal' | 'spark' | 'bubble' | 'note' {
  switch (ln) {
    case 0:
      return 'star';
    case 1:
      return 'star';
    case 2:
      return 'spark';
    case 3:
      return 'heart';
    case 4:
      return 'note';
    case 5:
      return 'spark';
    case 6:
      return 'star';
    case 7:
      return 'spark';
    case 8:
      return 'note';
    case 9:
      return 'petal';
    case 10:
      return 'star';
    case 11:
      return 'petal';
    case 12:
      return 'bubble';
    default:
      return 'star';
  }
}

export function resolveWeaponFxPoints(
  pts: WeaponFxPoints,
  d: DiscipleData,
  a: AvatarRig,
  px: number,
  py: number,
  pz: number,
  tx: number,
  ty: number,
  tz: number,
  yaw: number
): WeaponFxPoints {
  const ep = getWeaponEmitPoints(a.wStyle ?? d.eq?.weapon?.style, d.ln);
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  const rx = Math.cos(yaw);
  const rz = -Math.sin(yaw);

  if (a.grp.visible && a.sw) {
    a.grp.position.set(px, py, pz);
    a.grp.updateMatrixWorld(true);
    a.sw.localToWorld(pts.guard.set(ep.guard[0], ep.guard[1], ep.guard[2]));
    a.sw.localToWorld(pts.mid.set(ep.mid[0], ep.mid[1], ep.mid[2]));
    a.sw.localToWorld(pts.tip.set(ep.tip[0], ep.tip[1], ep.tip[2]));
    a.sw.localToWorld(pts.cast.set(ep.cast[0], ep.cast[1], ep.cast[2]));

    if (ep.alt) {
      a.sw.localToWorld(pts.alt.set(ep.alt[0], ep.alt[1], ep.alt[2]));
      pts.hasAlt = true;
    } else {
      pts.alt.copy(pts.cast);
      pts.hasAlt = false;
    }

    if (ep.altL) {
      a.sw.localToWorld(pts.altL.set(ep.altL[0], ep.altL[1], ep.altL[2]));
      pts.hasAltL = true;
    } else {
      pts.altL.copy(pts.cast);
      pts.hasAltL = false;
    }

    pts.slash.set(lerp(px, pts.guard.x, 0.45), pts.mid.y, lerp(pz, pts.guard.z, 0.45));

    const leftHandMount = a.forearm?.[0] || a.arm[0];
    if (leftHandMount) {
      leftHandMount.localToWorld(pts.leftHand.set(0, a.forearm?.[0] ? -0.215 : -0.345, 0.02));
      pts.hasLeftHand = true;
    } else {
      pts.leftHand.set(px - rx * 0.12 + fx * 0.16, py + 0.31, pz - rz * 0.12 + fz * 0.16);
      pts.hasLeftHand = false;
    }

    if (a.body) {
      a.body.localToWorld(pts.chest.set(0, 0.82, 0.18));
      pts.hasChest = true;
    } else {
      pts.chest.set(px + fx * 0.08, py + 0.3, pz + fz * 0.08);
      pts.hasChest = false;
    }
  } else {
    pts.guard.set(px + fx * 0.15, py + 0.3, pz + fz * 0.15);
    pts.mid.set(px + fx * 0.24, py + 0.33, pz + fz * 0.24);
    pts.tip.set(px + fx * 0.36, py + 0.35, pz + fz * 0.36);
    pts.cast.set(px + fx * 0.28, py + 0.35, pz + fz * 0.28);
    pts.alt.set(px + fx * 0.26 + rx * 0.08, py + 0.35, pz + fz * 0.26 + rz * 0.08);
    pts.altL.set(px + fx * 0.26 - rx * 0.08, py + 0.35, pz + fz * 0.26 - rz * 0.08);
    pts.slash.set(px + fx * 0.08, py + 0.33, pz + fz * 0.08);
    pts.leftHand.set(px - rx * 0.12 + fx * 0.16, py + 0.31, pz - rz * 0.12 + fz * 0.16);
    pts.chest.set(px + fx * 0.08, py + 0.3, pz + fz * 0.08);
    pts.hasAlt = false;
    pts.hasAltL = false;
    pts.hasLeftHand = false;
    pts.hasChest = false;
  }

  if (a.tur && a.tur.visible) {
    const turOffX = a.tur.userData?.isTower ? 0.65 : 0.9;
    const turOffZ = a.tur.userData?.isTower ? 0.52 : 0.7;
    const turYaw = Math.atan2(tx - (px - turOffX), tz - (pz + turOffZ));
    const kick = (a.turRecoil || 0) * (a.tur.userData?.isTower ? 0.12 : 0.14);
    a.tur.position.set(px - turOffX - Math.sin(turYaw) * kick, ty, pz + turOffZ - Math.cos(turYaw) * kick);
    a.tur.rotation.y = turYaw;
    a.tur.updateMatrixWorld(true);
    a.tur.localToWorld(pts.turret.set(0, 0.3, 0.56));
    pts.hasTurret = true;
  } else {
    pts.hasTurret = false;
  }

  return pts;
}

export function emitLineageSkillFx(
  ctx: CombatFxContext,
  ln: number,
  slot: SkillSlotKey,
  px: number,
  py: number,
  pz: number,
  tx: number,
  ty: number,
  tz: number,
  yaw: number,
  col: number,
  isRaid: boolean,
  a?: AvatarRig,
  meleeRangeLimit?: number | null,
  airSwing = false
): void {
  const { fx, pts } = ctx;
  const sc = isRaid ? 0.92 : 0.74;
  const hitY = ty + (isRaid ? 0.58 : 0.44);
  const isMeleeCap = typeof meleeRangeLimit === 'number' && meleeRangeLimit > 0;
  const clampT = (len: number) =>
    isMeleeCap ? Math.min(len, Math.max(0.45, (meleeRangeLimit - 0.16) / (0.78 * 1.41))) : len;
  const waveR = (r: number) => (isMeleeCap ? Math.min(r, Math.max(0.4, meleeRangeLimit * 0.98)) : r);
  const ultWaveR = (r: number) => (isMeleeCap ? Math.min(r, Math.max(2.1, meleeRangeLimit * 1.45)) : r);
  const waveX = isMeleeCap ? lerp(px, tx, 0.45) : tx;
  const waveZ = isMeleeCap ? lerp(pz, tz, 0.45) : tz;
  const showMeleeHit = !(isMeleeCap && airSwing);

  let ux = tx;
  let uy = ty;
  let uz = tz;
  if (slot === 'ult') {
    ux = ln === 3 ? px : ln === 1 ? lerp(px, tx, 0.42) : ln === 8 ? lerp(px, tx, 0.36) : isMeleeCap && airSwing ? px : tx;
    uy = ln === 3 || ln === 8 || (isMeleeCap && airSwing) ? py : ty;
    uz = ln === 3 ? pz : ln === 1 ? lerp(pz, tz, 0.42) : ln === 8 ? lerp(pz, tz, 0.36) : isMeleeCap && airSwing ? pz : tz;
    const ultCol = col || (ln >= 0 && LN[ln] ? LN[ln].c : 0xffe07a);
    fx.summonedWeaponUlt(ln, ux, uy, uz, yaw, ultCol, isRaid ? 1.15 : 0.96);
  } else if ((slot === 's1' || slot === 's2') && ln >= 0 && ln <= 12) {
    const casterAnchored =
      (slot === 's1' && (ln === 0 || ln === 2 || ln === 3 || ln === 4 || ln === 5 || ln === 7 || ln === 8 || ln === 10 || ln === 12)) ||
      (slot === 's2' && (ln === 1 || ln === 3 || ln === 5));
    const useCaster = casterAnchored || (isMeleeCap && airSwing);
    const sigX = useCaster ? px : tx;
    const sigY = useCaster ? py : ty;
    const sigZ = useCaster ? pz : tz;
    const sigCol = col || (LN[ln] ? LN[ln].c : 0xffe07a);
    fx.lineageSkillSignature(ln, slot, sigX, sigY, sigZ, yaw, sigCol, isRaid ? 1.08 : 0.88);
  }
  const ultTx = showMeleeHit ? tx : ux;
  const ultTy = showMeleeHit ? ty : uy;
  const ultTz = showMeleeHit ? tz : uz;
  const ultHitY = showMeleeHit ? hitY : uy + 0.55;
  const ultWaveX = showMeleeHit ? waveX : ux;
  const ultWaveZ = showMeleeHit ? waveZ : uz;

  if (ln === 0) {
    const c = col || 0xff5a4a;
    if (slot === 's1') {
      fx.thrust(pts.guard.x, pts.guard.y, pts.guard.z, yaw, 0xffe490, clampT(1.2 * sc), 0.068);
      fx.thrust(pts.guard.x, pts.guard.y + 0.03, pts.guard.z, yaw - 0.08, c, clampT(1.0 * sc), 0.052);
      fx.cuteStarPop(tx, hitY, tz, 0xffe490, sc * 0.9, 4);
      if (showMeleeHit) fx.hitImpact(tx, hitY, tz, 0xffe490, isRaid ? 0.92 : 0.76, yaw);
    } else if (slot === 's2') {
      fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, c, 0.06, 1.04 * sc, Math.PI * 2);
      fx.slash(pts.slash.x, Math.max(pts.mid.y + 0.1, pts.tip.y), pts.slash.z, yaw + 0.7, 0xb8f4ff, -0.16, 0.88 * sc, Math.PI * 2);
      fx.cuteStarPop(waveX, hitY, waveZ, 0xb8f4ff, sc * 1.05, 5);
      if (showMeleeHit) {
        fx.wave(waveX, waveZ, c, waveR(1.36 * sc), ty + 0.09);
        fx.hitImpact(tx, hitY, tz, c, isRaid ? 0.98 : 0.82, yaw);
      }
    } else {
      fx.slash(pts.slash.x, pts.mid.y + 0.16, pts.slash.z, yaw, 0xffe07a, Math.PI * 0.42, 1.56 * sc, 2.75);
      fx.slash(pts.slash.x, pts.mid.y + 0.1, pts.slash.z, yaw + 0.35, c, -Math.PI * 0.42, 1.44 * sc, 2.75);
      fx.beam(ultTx, ultTy, ultTz, 0xffe07a, 0.32 * sc, 4.8, 0.34);
      fx.wave(ultWaveX, ultWaveZ, c, ultWaveR(2.38 * sc), ultTy + 0.12);
      fx.wave(ultWaveX, ultWaveZ, 0xfff3c4, ultWaveR(1.75 * sc), ultTy + 0.15);
      fx.cuteStarPop(ultTx, ultHitY + 0.18, ultTz, 0xffe07a, sc * 1.65, 8);
      if (showMeleeHit) fx.hitImpact(ultTx, ultHitY + 0.1, ultTz, 0xff8866, 1.45, yaw);
    }
    return;
  }

  if (ln === 1) {
    const c = col || 0x54e888;
    if (slot === 's1') {
      fx.thrust(pts.guard.x, pts.guard.y, pts.guard.z, yaw, 0xffd966, clampT(1.05 * sc), 0.085);
      fx.cuteStarPop(tx, hitY, tz, 0xffd966, sc * 0.9, 4);
      if (showMeleeHit) {
        fx.wave(waveX, waveZ, c, waveR(1.04 * sc), ty + 0.08);
        fx.hitImpact(tx, hitY, tz, c, isRaid ? 0.88 : 0.74, yaw);
      }
    } else if (slot === 's2') {
      fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, 0xffe07d, 0.06, 1.02 * sc, 3.3);
      fx.cuteStarPop(px, py + 0.55, pz, 0xffe07d, sc, 5);
      if (showMeleeHit) {
        fx.wave(waveX, waveZ, 0xffe07d, waveR(1.42 * sc), ty + 0.09);
        fx.hitImpact(tx, hitY, tz, 0xffe07d, isRaid ? 0.96 : 0.82, yaw);
      }
    } else {
      fx.beam(px, py, pz, 0x54e888, 0.34 * sc, 4.4, 0.36);
      fx.wave(px, pz, 0xffd23a, ultWaveR(2.35 * sc), py + 0.1);
      fx.wave(px, pz, c, ultWaveR(1.85 * sc), py + 0.14);
      fx.cuteStarPop(px, py + 0.88, pz, 0xffd23a, sc * 1.65, 8);
      if (showMeleeHit) {
        fx.wave(ultWaveX, ultWaveZ, 0xffd23a, ultWaveR(2.42 * sc), ultTy + 0.12);
        fx.hitImpact(ultTx, ultHitY + 0.1, ultTz, 0xffd23a, 1.44, yaw);
      }
    }
    return;
  }

  if (ln === 2) {
    if (slot === 's1') {
      fx.flash(pts.cast.x, pts.cast.y, pts.cast.z, 0xff9438, 0.28 * sc, 0.09);
      fx.bolt(pts.cast.x, pts.cast.y, pts.cast.z, tx, hitY, tz, 0xff6b2e, 0.072, 17, true, { kind: 'orb' });
      fx.bolt(pts.leftHand.x, pts.leftHand.y, pts.leftHand.z, tx, hitY, tz, 0xffbd38, 0.068, 17, false, { kind: 'orb' });
      fx.cuteStarPop(tx, hitY, tz, 0xffbd38, sc * 0.9, 4, 'spark');
    } else if (slot === 's2') {
      fx.flash(pts.cast.x, pts.cast.y, pts.cast.z, 0x58e8ff, 0.34 * sc, 0.1);
      fx.beam(tx, ty, tz, 0x58e8ff, 0.16 * sc, 3.2, 0.2);
      fx.wave(tx, tz, 0x58e8ff, 1.38 * sc, ty + 0.09);
      fx.cuteStarPop(tx, hitY, tz, 0x58e8ff, sc * 1.1, 5, 'spark');
      fx.hitImpact(tx, hitY, tz, 0x58e8ff, isRaid ? 0.96 : 0.82, yaw);
    } else {
      fx.flash(pts.cast.x, pts.cast.y, pts.cast.z, 0xffcf48, 0.65 * sc, 0.18);
      fx.beam(ultTx, ultTy, ultTz, 0xff6b2e, 0.36 * sc, 4.9, 0.36);
      fx.beam(ultTx, ultTy, ultTz, 0xfff0a0, 0.18 * sc, 5.2, 0.32);
      fx.wave(ultTx, ultTz, 0xffcf48, ultWaveR(2.48 * sc), ultTy + 0.11);
      fx.wave(ultTx, ultTz, 0xff5a2a, ultWaveR(1.88 * sc), ultTy + 0.15);
      fx.statusProcFx('burn', ultTx, ultHitY + 0.1, ultTz, sc * 1.35);
      fx.cuteStarPop(ultTx, ultHitY + 0.18, ultTz, 0xffcf48, sc * 1.68, 8, 'spark');
      if (showMeleeHit) fx.hitImpact(ultTx, ultHitY + 0.1, ultTz, 0xff9a3c, 1.46, yaw);
    }
    return;
  }

  if (ln === 3) {
    if (slot === 's1') {
      fx.wave(px, pz, 0x62f4a8, 1.14 * sc, py + 0.08);
      fx.burst(pts.cast.x, pts.cast.y, pts.cast.z, 0xff94d2, isRaid ? 4 : 3, 0.72, 0.042);
      fx.cuteStarPop(px, py + 0.55, pz, 0xff94d2, sc * 0.95, 5, 'heart');
    } else if (slot === 's2') {
      fx.wave(px, pz, 0xff94d2, 1.36 * sc, py + 0.09);
      fx.wave(tx, tz, 0x68ffb8, 1.18 * sc, ty + 0.09);
      fx.cuteStarPop(tx, hitY, tz, 0x68ffb8, sc * 1.05, 5, 'petal');
      fx.hitImpact(tx, hitY, tz, 0x68ffb8, isRaid ? 0.84 : 0.7, yaw);
    } else {
      fx.beam(px, py, pz, 0x7effbe, 0.34 * sc, 4.4, 0.36);
      fx.beam(ultTx, ultTy, ultTz, 0xff94d2, 0.24 * sc, 3.8, 0.32);
      fx.wave(px, pz, 0xff94d2, ultWaveR(2.35 * sc), py + 0.1);
      fx.wave(ultTx, ultTz, 0x7effbe, ultWaveR(2.15 * sc), ultTy + 0.12);
      fx.cuteStarPop(px, py + 0.95, pz, 0xff94d2, sc * 1.65, 8, 'heart');
      if (showMeleeHit) fx.hitImpact(ultTx, ultHitY + 0.08, ultTz, 0xffe488, 1.34, yaw);
    }
    return;
  }

  if (ln === 4) {
    const sx = pts.cast.x;
    const sy = pts.cast.y;
    const sz = pts.cast.z;
    const dDist = Math.max(0.9, Math.hypot(tx - sx, tz - sz));
    if (slot === 's1') {
      const s2Pos = pts.hasAltL ? pts.altL : pts.leftHand;
      fx.bolt(sx, sy, sz, tx, hitY, tz, 0xffcf48, 0.072, 19.5, true, { kind: 'arrow' });
      fx.bolt(s2Pos.x, s2Pos.y, s2Pos.z, tx, hitY - 0.05, tz, 0x6ceeff, 0.064, 19.5, false, { kind: 'arrow' });
      fx.cuteStarPop(tx, hitY, tz, 0xffcf48, sc * 0.9, 4, 'note');
    } else if (slot === 's2') {
      for (const off of [-0.18, 0, 0.18]) {
        const ang = yaw + off;
        fx.bolt(sx, sy, sz, sx + Math.sin(ang) * dDist, hitY, sz + Math.cos(ang) * dDist, off === 0 ? 0xffe066 : 0x6ceeff, 0.064, 19, off === 0, { kind: 'arrow' });
      }
      fx.wave(tx, tz, 0xffcf48, 1.38 * sc, ty + 0.09);
      fx.cuteStarPop(tx, hitY, tz, 0x6ceeff, sc * 1.1, 5, 'star');
    } else {
      fx.flash(sx, sy, sz, 0x70f4ff, 0.62 * sc, 0.16);
      fx.bolt(sx, sy, sz, ultTx, ultHitY, ultTz, 0x70f4ff, 0.13, 24, false, { kind: 'lance', muzzle: false });
      for (const off of [-0.26, -0.13, 0.13, 0.26]) {
        const ang = yaw + off;
        fx.bolt(
          sx,
          sy + 0.08,
          sz,
          sx + Math.sin(ang) * dDist,
          ultHitY,
          sz + Math.cos(ang) * dDist,
          0xffcf48,
          0.078,
          21,
          false,
          { kind: 'arrow' }
        );
      }
      fx.beam(ultTx, ultTy, ultTz, 0x70f4ff, 0.34 * sc, 4.8, 0.34);
      fx.wave(ultTx, ultTz, 0xffcf48, ultWaveR(2.42 * sc), ultTy + 0.11);
      fx.wave(ultTx, ultTz, 0x70f4ff, ultWaveR(1.78 * sc), ultTy + 0.14);
      fx.cuteStarPop(ultTx, ultHitY + 0.16, ultTz, 0x70f4ff, sc * 1.65, 8, 'star');
      if (showMeleeHit) fx.hitImpact(ultTx, ultHitY + 0.08, ultTz, 0x70f4ff, 1.45, yaw);
    }
    if (pts.hasTurret && a) {
      fx.bolt(pts.turret.x, pts.turret.y, pts.turret.z, tx, hitY - 0.04, tz, 0xf0a030, 0.06, 18.5, false, { kind: 'cannon' });
      a.turRecoil = 1;
    }
    return;
  }

  if (ln === 5) {
    const c = col || 0xd88838;
    const sx = pts.cast.x;
    const sy = pts.cast.y;
    const sz = pts.cast.z;
    if (slot === 's1') {
      fx.bolt(sx, sy, sz, tx, hitY, tz, c, 0.078, 17.5, true, { kind: 'cannon', arcH: 0.16 });
      fx.wave(tx, tz, c, 1.02 * sc, ty + 0.08);
      fx.cuteStarPop(tx, hitY, tz, c, sc * 0.9, 4, 'spark');
    } else if (slot === 's2') {
      const s2Pos = pts.hasAltL ? pts.altL : pts.leftHand;
      fx.bolt(sx, sy, sz, tx, hitY, tz, 0x58e2c4, 0.072, 18, true, { kind: 'orb' });
      fx.bolt(s2Pos.x, s2Pos.y, s2Pos.z, tx, hitY, tz, 0xffb444, 0.072, 18, false, { kind: 'cannon' });
      fx.wave(tx, tz, 0x58e2c4, 1.32 * sc, ty + 0.09);
      fx.cuteStarPop(tx, hitY, tz, 0x58e2c4, sc * 1.1, 5, 'spark');
    } else {
      fx.flash(sx, sy, sz, 0xffb444, 0.64 * sc, 0.16);
      fx.bolt(sx, sy, sz, ultTx, ultHitY, ultTz, 0xff6830, 0.14, 19.5, false, { kind: 'cannon', arcH: 0.28, muzzle: false });
      fx.beam(ultTx, ultTy, ultTz, 0xff9a38, 0.34 * sc, 4.7, 0.34);
      fx.beam(ultTx, ultTy, ultTz, 0x58e2c4, 0.16 * sc, 4.9, 0.3);
      fx.wave(ultTx, ultTz, 0xff6830, ultWaveR(2.42 * sc), ultTy + 0.11);
      fx.wave(ultTx, ultTz, 0x58e2c4, ultWaveR(1.82 * sc), ultTy + 0.15);
      fx.cuteStarPop(ultTx, ultHitY + 0.16, ultTz, 0xffb444, sc * 1.65, 8, 'spark');
      if (showMeleeHit) fx.hitImpact(ultTx, ultHitY + 0.08, ultTz, 0xffb444, 1.45, yaw);
    }
    return;
  }

  if (ln === 6) {
    const c = col || 0xd44030;
    if (slot === 's1') {
      fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, c, -0.38, 1.02 * sc, 2.5);
      fx.cuteStarPop(tx, hitY, tz, 0xffb848, sc * 0.95, 4, 'star');
      if (showMeleeHit) fx.wave(waveX, waveZ, c, waveR(1.18 * sc), ty + 0.08);
    } else if (slot === 's2') {
      fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, 0xffb848, 0.06, 1.14 * sc, Math.PI * 2);
      fx.cuteStarPop(waveX, hitY, waveZ, 0xffb848, sc * 1.1, 5, 'star');
      if (showMeleeHit) fx.wave(waveX, waveZ, 0xffb848, waveR(1.52 * sc), ty + 0.09);
    } else {
      fx.slash(pts.slash.x, pts.mid.y + 0.24, pts.slash.z, yaw, 0xffb848, -0.25, 1.65 * sc, 2.9);
      fx.slash(pts.slash.x, pts.mid.y + 0.12, pts.slash.z, yaw, c, 0.08, 1.56 * sc, Math.PI * 1.65);
      fx.beam(ultTx, ultTy, ultTz, 0xff7038, 0.36 * sc, 4.8, 0.36);
      fx.wave(ultWaveX, ultWaveZ, c, ultWaveR(2.48 * sc), ultTy + 0.11);
      fx.wave(ultWaveX, ultWaveZ, 0xffb848, ultWaveR(1.85 * sc), ultTy + 0.15);
      fx.cuteStarPop(ultTx, ultHitY + 0.18, ultTz, 0xffb848, sc * 1.68, 8, 'star');
      if (showMeleeHit) fx.hitImpact(ultTx, ultHitY + 0.1, ultTz, 0xffb848, 1.52, yaw);
      return;
    }
    if (showMeleeHit) fx.hitImpact(tx, hitY, tz, c, isRaid ? 0.96 : 0.82, yaw);
    return;
  }

  if (ln === 7) {
    const c = col || 0x40b8e8;
    if (slot === 's1') {
      fx.thrust(pts.guard.x, pts.guard.y, pts.guard.z, yaw, c, clampT(1.32 * sc), 0.072);
      fx.cuteStarPop(tx, hitY, tz, 0xa8e8ff, sc * 0.9, 4, 'spark');
      if (showMeleeHit) fx.wave(waveX, waveZ, 0xa8e8ff, waveR(1.16 * sc), ty + 0.08);
    } else if (slot === 's2') {
      fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, c, 0.05, 1.1 * sc, Math.PI * 2);
      fx.cuteStarPop(waveX, hitY, waveZ, 0x8ef2ff, sc * 1.1, 5, 'spark');
      if (showMeleeHit) fx.wave(waveX, waveZ, c, waveR(1.46 * sc), ty + 0.09);
    } else {
      fx.thrust(pts.guard.x, pts.guard.y + 0.06, pts.guard.z, yaw, 0xe8f8ff, clampT(1.88 * sc), 0.13);
      fx.thrust(pts.guard.x, pts.guard.y, pts.guard.z, yaw + 0.12, c, clampT(1.68 * sc), 0.1);
      fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, 0x8ef2ff, 0.06, 1.48 * sc, Math.PI * 2);
      fx.beam(ultTx, ultTy, ultTz, c, 0.34 * sc, 4.6, 0.34);
      fx.wave(ultWaveX, ultWaveZ, 0x8ef2ff, ultWaveR(2.38 * sc), ultTy + 0.11);
      fx.wave(ultWaveX, ultWaveZ, 0xffffff, ultWaveR(1.75 * sc), ultTy + 0.15);
      fx.cuteStarPop(ultTx, ultHitY + 0.16, ultTz, 0x8ef2ff, sc * 1.65, 8, 'spark');
      if (showMeleeHit) fx.hitImpact(ultTx, ultHitY + 0.08, ultTz, c, 1.48, yaw);
      return;
    }
    if (showMeleeHit) fx.hitImpact(tx, hitY, tz, c, isRaid ? 0.98 : 0.84, yaw);
    return;
  }

  if (ln === 8) {
    const c = col || 0x4ad0ff;
    const sx = pts.cast.x;
    const sy = pts.cast.y;
    const sz = pts.cast.z;
    const dDist = Math.max(0.9, Math.hypot(tx - sx, tz - sz));
    if (slot === 's1') {
      fx.bolt(sx, sy, sz, tx, hitY, tz, c, 0.068, 21, true, { kind: 'cannon' });
      fx.bolt(pts.leftHand.x, pts.leftHand.y, pts.leftHand.z, tx, hitY - 0.03, tz, 0xffe066, 0.058, 20, false, { kind: 'cannon' });
      fx.wave(tx, tz, c, 1.1 * sc, ty + 0.08);
      fx.cuteStarPop(tx, hitY, tz, c, sc * 0.9, 4, 'note');
    } else if (slot === 's2') {
      for (const off of [-0.18, 0, 0.18]) {
        const ang = yaw + off;
        fx.bolt(sx, sy, sz, sx + Math.sin(ang) * dDist, hitY, sz + Math.cos(ang) * dDist, off === 0 ? 0xffe066 : c, 0.064, 21, off === 0, { kind: 'cannon' });
      }
      fx.wave(tx, tz, c, 1.42 * sc, ty + 0.09);
      fx.cuteStarPop(tx, hitY, tz, 0xffe066, sc * 1.1, 5, 'note');
    } else {
      fx.flash(sx, sy, sz, 0x7cf0ff, 0.64 * sc, 0.16);
      for (const off of [-0.24, -0.12, 0, 0.12, 0.24]) {
        const ang = yaw + off;
        fx.bolt(
          sx,
          sy,
          sz,
          sx + Math.sin(ang) * dDist,
          ultHitY,
          sz + Math.cos(ang) * dDist,
          off === 0 ? 0x7cf0ff : 0xffe066,
          off === 0 ? 0.13 : 0.082,
          24,
          false,
          { kind: 'lance', muzzle: false }
        );
      }
      fx.beam(ultTx, ultTy, ultTz, c, 0.34 * sc, 4.7, 0.34);
      fx.wave(ultTx, ultTz, 0xffe066, ultWaveR(2.38 * sc), ultTy + 0.11);
      fx.wave(ultTx, ultTz, 0x7cf0ff, ultWaveR(1.8 * sc), ultTy + 0.15);
      fx.cuteStarPop(ultTx, ultHitY + 0.16, ultTz, 0x7cf0ff, sc * 1.65, 8, 'note');
      if (showMeleeHit) fx.hitImpact(ultTx, ultHitY + 0.08, ultTz, 0x7cf0ff, 1.45, yaw);
    }
    return;
  }

  if (ln === 9) {
    const c = col || 0xd8a8ff;
    if (slot === 's1') {
      fx.bolt(pts.cast.x, pts.cast.y, pts.cast.z, tx, hitY, tz, 0xffe07d, 0.07, 18, true, { kind: 'talisman', arcH: 0.06 });
      fx.wave(px, pz, c, 1.12 * sc, py + 0.08);
      fx.cuteStarPop(tx, hitY, tz, 0xffe07d, sc * 0.95, 4, 'petal');
    } else if (slot === 's2') {
      fx.wave(px, pz, 0xffe07d, 1.42 * sc, py + 0.09);
      fx.wave(tx, tz, c, 1.38 * sc, ty + 0.09);
      fx.cuteStarPop(px, py + 0.65, pz, 0xffe07d, sc * 1.1, 5, 'petal');
      fx.hitImpact(tx, hitY, tz, 0xffe07d, isRaid ? 0.92 : 0.78, yaw);
    } else {
      fx.beam(px, py, pz, 0xffe07d, 0.3 * sc, 4.4, 0.34);
      fx.beam(ultTx, ultTy, ultTz, c, 0.34 * sc, 4.8, 0.36);
      fx.wave(px, pz, 0xffe07d, ultWaveR(2.35 * sc), py + 0.1);
      fx.wave(ultTx, ultTz, c, ultWaveR(2.42 * sc), ultTy + 0.12);
      fx.cuteStarPop(ultTx, ultHitY + 0.18, ultTz, c, sc * 1.65, 8, 'petal');
      if (showMeleeHit) fx.hitImpact(ultTx, ultHitY + 0.08, ultTz, 0xffe07d, 1.44, yaw);
    }
    return;
  }

  if (ln === 10) {
    const c = col || 0xff9838;
    if (slot === 's1') {
      fx.thrust(pts.cast.x, pts.cast.y, pts.cast.z, yaw, c, clampT(1.14 * sc), 0.076);
      fx.cuteStarPop(tx, hitY, tz, 0xffe07d, sc * 0.95, 4, 'star');
      if (showMeleeHit) fx.wave(waveX, waveZ, c, waveR(1.18 * sc), ty + 0.08);
    } else if (slot === 's2') {
      fx.thrust(pts.cast.x, pts.cast.y, pts.cast.z, yaw, c, clampT(1.1 * sc), 0.07);
      fx.thrust(pts.leftHand.x, pts.leftHand.y, pts.leftHand.z, yaw, 0xffe07d, clampT(1.0 * sc), 0.065);
      fx.wave(px, pz, 0xffe07d, waveR(1.24 * sc), py + 0.08);
      fx.cuteStarPop(waveX, hitY, waveZ, c, sc * 1.1, 5, 'star');
      if (showMeleeHit) fx.wave(waveX, waveZ, c, waveR(1.48 * sc), ty + 0.09);
    } else {
      fx.slash(pts.slash.x, pts.mid.y + 0.16, pts.slash.z, yaw, c, 0.32, 1.48 * sc, 2.6);
      fx.slash(pts.slash.x, pts.mid.y + 0.12, pts.slash.z, yaw, 0xffe07d, -0.32, 1.42 * sc, 2.6);
      fx.thrust(pts.cast.x, pts.cast.y, pts.cast.z, yaw, 0xffe07d, clampT(1.65 * sc), 0.12);
      fx.beam(ultTx, ultTy, ultTz, c, 0.34 * sc, 4.6, 0.34);
      fx.wave(ultWaveX, ultWaveZ, 0xffe07d, ultWaveR(2.38 * sc), ultTy + 0.11);
      fx.wave(ultWaveX, ultWaveZ, c, ultWaveR(1.78 * sc), ultTy + 0.15);
      fx.cuteStarPop(ultTx, ultHitY + 0.16, ultTz, 0xffe07d, sc * 1.65, 8, 'star');
      if (showMeleeHit) fx.hitImpact(ultTx, ultHitY, ultTz, c, 1.48, yaw);
      return;
    }
    if (showMeleeHit) fx.hitImpact(tx, hitY, tz, c, isRaid ? 0.98 : 0.84, yaw);
    return;
  }

  if (ln === 11) {
    const c = col || 0xb058ff;
    if (slot === 's1') {
      fx.thrust(pts.guard.x, pts.guard.y, pts.guard.z, yaw, c, clampT(1.24 * sc), 0.062);
      fx.cuteStarPop(tx, hitY, tz, 0xff5ca8, sc * 0.95, 4, 'petal');
      if (showMeleeHit) fx.hitImpact(tx, hitY, tz, c, isRaid ? 0.92 : 0.78, yaw);
    } else if (slot === 's2') {
      fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, c, 0.08, 1.08 * sc, Math.PI * 2);
      fx.cuteStarPop(waveX, hitY, waveZ, 0xff5ca8, sc * 1.1, 5, 'petal');
      if (showMeleeHit) {
        fx.wave(waveX, waveZ, 0xff5ca8, waveR(1.42 * sc), ty + 0.09);
        fx.hitImpact(tx, hitY, tz, 0xff5ca8, isRaid ? 1.0 : 0.84, yaw);
      }
    } else {
      fx.slash(pts.slash.x, pts.mid.y + 0.14, pts.slash.z, yaw, c, 0.42, 1.54 * sc, Math.PI * 2);
      fx.slash(pts.slash.x, pts.mid.y + 0.18, pts.slash.z, yaw + 0.4, 0xff5ca8, -0.42, 1.46 * sc, Math.PI * 2);
      fx.beam(ultTx, ultTy, ultTz, c, 0.34 * sc, 4.7, 0.34);
      fx.statusProcFx('detonate', ultTx, ultHitY + 0.12, ultTz, sc * 1.38);
      fx.wave(ultWaveX, ultWaveZ, 0xff5ca8, ultWaveR(2.42 * sc), ultTy + 0.11);
      fx.wave(ultWaveX, ultWaveZ, c, ultWaveR(1.8 * sc), ultTy + 0.15);
      fx.cuteStarPop(ultTx, ultHitY + 0.18, ultTz, c, sc * 1.65, 8, 'petal');
      if (showMeleeHit) fx.hitImpact(ultTx, ultHitY + 0.1, ultTz, c, 1.5, yaw);
    }
    return;
  }

  if (ln === 12) {
    const c = col || 0x22d86e;
    if (slot === 's1') {
      fx.thrust(pts.cast.x, pts.cast.y, pts.cast.z, yaw, c, clampT(1.18 * sc), 0.092);
      fx.thrust(pts.leftHand.x, pts.leftHand.y, pts.leftHand.z, yaw, 0xffdf6a, clampT(1.1 * sc), 0.086);
      fx.cuteStarPop(tx, hitY, tz, 0x7effaa, sc * 1.05, 5, 'bubble');
      if (showMeleeHit) {
        fx.wave(waveX, waveZ, c, waveR(1.36 * sc), ty + 0.08);
        fx.hitImpact(tx, hitY, tz, c, isRaid ? 1.06 : 0.88, yaw);
      }
    } else if (slot === 's2') {
      fx.wave(px, pz, 0xffdf6a, waveR(1.42 * sc), py + 0.08);
      fx.cuteStarPop(waveX, hitY + 0.08, waveZ, 0x34e86a, sc * 1.25, 6, 'bubble');
      if (showMeleeHit) {
        fx.wave(waveX, waveZ, c, waveR(1.74 * sc), ty + 0.09);
        fx.hitImpact(tx, hitY, tz, 0xffdf6a, isRaid ? 1.12 : 0.94, yaw);
      }
    } else {
      fx.beam(px, py, pz, c, 0.38 * sc, 4.8, 0.38);
      fx.beam(ultTx, ultTy, ultTz, 0xffdf6a, 0.24 * sc, 4.0, 0.32);
      fx.wave(px, pz, c, ultWaveR(2.52 * sc), py + 0.11);
      fx.wave(px, pz, 0xffdf6a, ultWaveR(1.92 * sc), py + 0.15);
      fx.statusProcFx('hulkTransform', px, py + 0.72, pz, sc * 1.55);
      fx.cuteStarPop(px, py + 0.95, pz, 0x7effaa, sc * 1.75, 9, 'bubble');
      if (showMeleeHit) {
        fx.wave(ultWaveX, ultWaveZ, 0xffdf6a, ultWaveR(2.58 * sc), ultTy + 0.12);
        fx.hitImpact(ultTx, ultHitY + 0.12, ultTz, c, 1.58, yaw);
      }
    }
  }
}

export function emitCombatFx(
  ctx: CombatFxContext,
  d: DiscipleData,
  a: AvatarRig,
  px: number,
  py: number,
  pz: number,
  tx: number,
  ty: number,
  tz: number,
  yaw: number,
  moveId: number,
  col: number,
  sk: LineageSkillDef | null | undefined,
  isRaid: boolean,
  airSwing = false
): void {
  const { fx, skins, sfx } = ctx;
  const ln = d.ln;
  const wProf = getWeaponCombatProfile(d, skins);
  const wStyle = a.wStyle ?? wProf.style;
  const customCol = a.wFxColor ?? getWeaponFxColor(d);
  const rangeInfoFx = getDiscipleAttackRange(d, skins);
  const meleeRingR = !rangeInfoFx.isRanged ? (sk ? rangeInfoFx.chargedRange : rangeInfoFx.effectiveRange) : null;
  const clampMeleeThrust = (len: number) =>
    meleeRingR != null ? Math.min(len, Math.max(0.45, (meleeRingR - 0.16) / (0.78 * 1.41))) : len;
  const clampMeleeWave = (r: number) =>
    meleeRingR != null ? Math.min(r, Math.max(0.4, meleeRingR * 0.98)) : r;
  const meleeWaveX = meleeRingR != null ? lerp(px, tx, 0.45) : tx;
  const meleeWaveZ = meleeRingR != null ? lerp(pz, tz, 0.45) : tz;
  const showMeleeHit = !(meleeRingR != null && airSwing);
  const scaleR = isRaid ? 0.94 : 0.78;
  const hitY = ty + (isRaid ? 0.62 : 0.44);
  const hitPow = isRaid ? 0.84 : 0.68;
  const fxStyle =
    wStyle === 'cannon_repeater'
      ? 'bow'
      : wStyle === 'greatsword_colossus' ||
        wStyle === 'greatsword_abyss' ||
        wStyle === 'dagger_shadow' ||
        wStyle === 'claw_tiger'
      ? 'sword'
      : wStyle === 'spear_azure'
      ? 'trident_abyss'
      : wStyle === 'whisk_daoist'
      ? 'wand_arcane'
      : wProf.fxStyle;
  const pts = resolveWeaponFxPoints(ctx.pts, d, a, px, py, pz, tx, ty, tz, yaw);

  if (fxStyle === 'repulsor_iron' || fxStyle === 'repulsor_nano') {
    const isNano = fxStyle === 'repulsor_nano';
    const repCol = customCol ?? (isNano ? 0xff6a3d : 0xffc848);
    const isChestBeam = moveId === 5;
    const isLeftHandShot = moveId === 1;
    const orig = isChestBeam ? pts.chest : isLeftHandShot ? pts.leftHand : pts.cast;
    fx.flash(orig.x, orig.y, orig.z, repCol, 0.24 * scaleR, 0.08);
    fx.bolt(
      orig.x,
      orig.y,
      orig.z,
      tx,
      hitY,
      tz,
      repCol,
      sk?.slot === 'ult' || isChestBeam ? 0.088 : 0.066,
      isNano ? 19.5 : 18,
      true,
      { kind: isChestBeam || sk?.slot === 'ult' ? 'lance' : 'cannon' }
    );
    if (isNano || moveId === 1 || moveId === 4) {
      const altOrig = isLeftHandShot ? pts.cast : pts.leftHand;
      fx.bolt(altOrig.x, altOrig.y, altOrig.z, tx, hitY - 0.03, tz, isNano ? 0xffe07a : 0x5ae8ff, 0.056, 19, false, { kind: 'cannon' });
    }
    if (!sk && (moveId === 2 || moveId === 5)) {
      fx.wave(tx, tz, repCol, 1.18 * scaleR, ty + 0.08);
      fx.beam(tx, ty, tz, repCol, 0.12, 2.8, 0.2);
    }
    if (ln === 4 && pts.hasTurret) {
      fx.bolt(pts.turret.x, pts.turret.y, pts.turret.z, tx, hitY - 0.05, tz, 0xf0a030, 0.056, 18, false, { kind: 'cannon' });
      a.turRecoil = 1;
    }
  } else if (fxStyle === 'wand_arcane') {
    const isWhisk = wStyle === 'whisk_daoist';
    const spellCol = customCol ?? (isWhisk ? 0xd8a8ff : 0x8ae8ff);
    const sx = pts.cast.x;
    const sy = pts.cast.y;
    const sz = pts.cast.z;
    fx.flash(sx, sy, sz, spellCol, 0.24 * scaleR, 0.08);
    if (isWhisk) {
      fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, spellCol, moveId % 2 === 0 ? -0.32 : 0.32, 0.84 * scaleR, 2.2);
    }
    const wandKind: ProjectileKind = isWhisk ? 'talisman' : 'orb';
    fx.bolt(sx, sy, sz, tx, hitY, tz, spellCol, isRaid ? 0.072 : 0.06, 18.5, true, { kind: wandKind });
    if (moveId === 1) {
      fx.bolt(pts.leftHand.x, pts.leftHand.y, pts.leftHand.z, tx, hitY - 0.02, tz, isWhisk ? 0xffe07d : 0xd8f8ff, 0.052, 18, false, { kind: wandKind });
    } else if (moveId === 4 || moveId === 5) {
      const ang2 = yaw + (moveId === 4 ? 0.2 : -0.14);
      const dist = Math.max(0.8, Math.hypot(tx - sx, tz - sz));
      fx.bolt(sx, sy, sz, sx + Math.sin(ang2) * dist, hitY, sz + Math.cos(ang2) * dist, isWhisk ? 0xffe07d : 0xd8f8ff, 0.052, 18, false, { kind: wandKind });
    }
    if (!sk && (moveId === 2 || moveId === 5)) {
      fx.beam(tx, ty, tz, spellCol, 0.13, 2.8, 0.2);
      fx.wave(tx, tz, spellCol, 1.18 * scaleR, ty + 0.08);
    }
  } else if (fxStyle === 'fan_phoenix') {
    const flameCol = customCol ?? 0xff6b2e;
    fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, flameCol, moveId === 1 ? 0.35 : -0.35, 0.78 * scaleR, 2.2);
    const dist = Math.max(0.8, Math.hypot(tx - pts.cast.x, tz - pts.cast.z));
    const fanWings: [THREE.Vector3, number, boolean][] = [
      [pts.hasAltL ? pts.altL : pts.cast, -0.2, false],
      [pts.cast, 0, true],
      [pts.hasAlt ? pts.alt : pts.cast, 0.2, false],
    ];
    for (const [orig, angOff, isHit] of fanWings) {
      const aF = yaw + angOff;
      fx.bolt(
        orig.x,
        orig.y,
        orig.z,
        orig.x + Math.sin(aF) * dist,
        hitY,
        orig.z + Math.cos(aF) * dist,
        angOff === 0 ? flameCol : 0xffbd38,
        0.06,
        17,
        isHit,
        { kind: 'talisman', arcH: 0.08 }
      );
    }
    if (!sk && (moveId === 2 || moveId === 5)) {
      fx.beam(tx, ty, tz, 0xff5420, 0.13, 2.9, 0.2);
      fx.wave(tx, tz, 0xff922e, 1.2 * scaleR, ty + 0.08);
    }
  } else if (fxStyle === 'trident_abyss') {
    const isSpear = wStyle === 'spear_azure';
    const seaCol = customCol ?? (isSpear ? 0x48c8ff : 0x30c8ff);
    if (isSpear) {
      if (moveId === 2 || moveId === 4) {
        fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, seaCol, moveId === 4 ? 0.06 : 0.32, 0.94 * scaleR, moveId === 4 ? Math.PI * 2 : 2.5);
        if (showMeleeHit) fx.wave(meleeWaveX, meleeWaveZ, 0xa8f0ff, clampMeleeWave(1.16 * scaleR), ty + 0.08);
      } else {
        fx.thrust(pts.guard.x, pts.guard.y, pts.guard.z, yaw, seaCol, clampMeleeThrust(1.3 * scaleR), 0.072);
      }
      if (showMeleeHit) fx.hitImpact(tx, hitY, tz, seaCol, hitPow * 1.05, yaw);
    } else if (moveId === 3) {
      fx.thrust(pts.guard.x, pts.guard.y, pts.guard.z, yaw, seaCol, 1.15 * scaleR, 0.072);
      fx.hitImpact(tx, hitY, tz, 0x8ef2ff, hitPow, yaw);
    } else {
      fx.bolt(pts.tip.x, pts.tip.y, pts.tip.z, tx, hitY, tz, seaCol, 0.074, 17.5, true, { kind: 'lance' });
      if (moveId === 1 || moveId === 4 || moveId === 5) {
        if (pts.hasAltL) fx.bolt(pts.altL.x, pts.altL.y, pts.altL.z, tx, hitY, tz, 0x8ef2ff, 0.054, 17.5, false, { kind: 'lance' });
        if (pts.hasAlt) fx.bolt(pts.alt.x, pts.alt.y, pts.alt.z, tx, hitY, tz, 0x8ef2ff, 0.054, 17.5, false, { kind: 'lance' });
      }
    }
    if (!sk && (moveId === 2 || moveId === 5) && showMeleeHit) {
      fx.wave(meleeWaveX, meleeWaveZ, 0x8ef2ff, clampMeleeWave(1.14 * scaleR), ty + 0.08);
      fx.beam(tx, ty, tz, seaCol, 0.13, 2.9, 0.2);
    }
  } else if (fxStyle === 'hammer_thunder') {
    const isAxe = wStyle === 'axe_titan';
    const isColossusAxe = wStyle === 'axe_colossus_jade';
    const isMonolith = wStyle === 'hammer_monolith';
    const isEarthAnvil = wStyle === 'hammer_earth_anvil';
    const isJadeChisel = wStyle === 'hammer_jade_chisel';
    const isMallet = wStyle === 'steward_mallet';
    const isGammaFist = wStyle === 'gauntlet_gamma';
    const isDragonFist = wStyle === 'knuckle_dragon_titan';
    const isCragFist = wStyle === 'fist_jade_crag';
    const isTitanFist = wStyle === 'fist_titan' || isCragFist || isGammaFist || isDragonFist;
    const boltCol =
      customCol ??
      (isAxe
        ? 0xff6230
        : isColossusAxe
        ? 0x52ff98
        : isMonolith
        ? 0x38ff88
        : isDragonFist
        ? 0x70ffaa
        : isGammaFist
        ? 0x30ff82
        : isCragFist
        ? 0x52ff96
        : isTitanFist
        ? 0x34e86a
        : isEarthAnvil
        ? 0xffb848
        : isJadeChisel
        ? 0x60f4b8
        : isMallet
        ? 0xe8b454
        : 0x6ce8ff);
    const arcR = (isColossusAxe ? 1.06 : isMonolith || isAxe ? 0.96 : isEarthAnvil ? 0.9 : 0.86) * scaleR;
    if (isTitanFist) {
      const fistOrig = moveId === 1 || moveId === 4 ? pts.leftHand : pts.cast;
      fx.flash(fistOrig.x, fistOrig.y, fistOrig.z, boltCol, 0.24 * scaleR, 0.08);
      if (isGammaFist && (moveId === 2 || moveId === 5)) {
        fx.bolt(fistOrig.x, fistOrig.y, fistOrig.z, tx, hitY, tz, boltCol, 0.072, 19, true, { kind: 'orb' });
      }
    }
    if (moveId === 3) {
      fx.thrust(pts.guard.x, pts.guard.y, pts.guard.z, yaw, boltCol, clampMeleeThrust(1.08 * scaleR), 0.085);
    } else if (moveId === 4) {
      fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, boltCol, 0.08, arcR * 1.14, 3.2);
      if (isColossusAxe || isDragonFist) {
        fx.slash(pts.slash.x, pts.mid.y + 0.06, pts.slash.z, yaw, 0xffe484, -0.06, arcR * 0.96, 2.8);
      }
    } else {
      const tilt = moveId === 0 ? -0.35 : moveId === 1 ? 0.35 : Math.PI * 0.5;
      fx.slash(
        pts.slash.x,
        pts.mid.y,
        pts.slash.z,
        yaw,
        boltCol,
        tilt,
        arcR * (moveId === 2 ? 1.16 : 1),
        isColossusAxe ? 2.85 : isAxe || isMonolith ? 2.65 : 2.35
      );
      if (isColossusAxe && moveId === 2) {
        fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, 0xd8ffe8, Math.PI * 0.5, arcR * 0.98, 2.5);
      }
    }
    if (!sk && showMeleeHit && (moveId === 2 || moveId === 4 || moveId === 5)) {
      if (isAxe) {
        fx.wave(meleeWaveX, meleeWaveZ, 0xff8838, clampMeleeWave(1.32 * scaleR), ty + 0.08);
      } else if (isColossusAxe) {
        fx.wave(meleeWaveX, meleeWaveZ, boltCol, clampMeleeWave(1.38 * scaleR), ty + 0.08);
        fx.wave(meleeWaveX, meleeWaveZ, 0xffe484, clampMeleeWave(0.96 * scaleR), ty + 0.14);
        if (moveId === 2 || moveId === 5) fx.beam(tx, ty, tz, boltCol, 0.15, 3.1, 0.22);
      } else if (isMonolith) {
        fx.wave(meleeWaveX, meleeWaveZ, boltCol, clampMeleeWave(1.4 * scaleR), ty + 0.08);
        fx.wave(meleeWaveX, meleeWaveZ, 0xc4ffdc, clampMeleeWave(0.94 * scaleR), ty + 0.15);
        fx.beam(tx, ty, tz, boltCol, 0.14, 3.0, 0.22);
      } else if (isDragonFist) {
        fx.wave(meleeWaveX, meleeWaveZ, boltCol, clampMeleeWave(1.34 * scaleR), ty + 0.08);
        fx.wave(meleeWaveX, meleeWaveZ, 0xffe484, clampMeleeWave(0.9 * scaleR), ty + 0.14);
        if (moveId === 2 || moveId === 5) fx.beam(tx, ty, tz, boltCol, 0.14, 3.0, 0.2);
      } else if (isGammaFist) {
        fx.wave(meleeWaveX, meleeWaveZ, boltCol, clampMeleeWave(1.28 * scaleR), ty + 0.08);
        fx.beam(tx, ty, tz, 0xc8ffea, 0.12, 2.8, 0.18);
      } else if (isTitanFist) {
        fx.wave(meleeWaveX, meleeWaveZ, boltCol, clampMeleeWave((isCragFist ? 1.32 : 1.24) * scaleR), ty + 0.08);
      } else if (isEarthAnvil) {
        fx.wave(meleeWaveX, meleeWaveZ, boltCol, clampMeleeWave(1.28 * scaleR), ty + 0.08);
      } else if (isJadeChisel) {
        fx.wave(meleeWaveX, meleeWaveZ, boltCol, clampMeleeWave(1.12 * scaleR), ty + 0.08);
      } else if (!isMallet) {
        fx.beam(tx, ty, tz, boltCol, 0.13, 2.9, 0.2);
        fx.wave(meleeWaveX, meleeWaveZ, boltCol, clampMeleeWave(1.24 * scaleR), ty + 0.08);
      }
    }
    if (showMeleeHit) {
      const titanPowMul = isColossusAxe || isMonolith || isDragonFist ? 1.2 : 1.12;
      fx.hitImpact(tx, hitY, tz, boltCol, moveId === 2 || moveId === 4 || moveId === 5 ? hitPow * titanPowMul : hitPow, yaw);
    }
  } else if (fxStyle === 'shield_throw') {
    const shCol = customCol ?? 0x4aa8ff;
    if (moveId === 2 || moveId === 3) {
      fx.thrust(pts.cast.x, pts.cast.y, pts.cast.z, yaw, shCol, 1.04 * scaleR, 0.08);
      fx.wave(tx, tz, shCol, 1.1 * scaleR, ty + 0.08);
      fx.hitImpact(tx, hitY, tz, 0xffe07d, hitPow, yaw);
    } else {
      fx.bolt(pts.cast.x, pts.cast.y, pts.cast.z, tx, hitY, tz, shCol, 0.085, 17, true, { kind: 'disc', arcH: 0.1 });
      if (moveId === 1 || moveId === 4 || moveId === 5) {
        const ricYaw = yaw + (moveId === 1 ? 0.52 : -0.52);
        fx.bolt(tx, hitY, tz, tx + Math.sin(ricYaw) * 0.85, hitY, tz + Math.cos(ricYaw) * 0.85, 0xffe07d, 0.068, 16, false, { kind: 'disc', arcH: 0.08 });
      }
    }
  } else if (fxStyle === 'staff_orb' || fxStyle === 'scepter_mind') {
    const isMind = fxStyle === 'scepter_mind';
    const castCol =
      customCol ??
      (isMind
        ? 0x38d8ff
        : moveId === 2
        ? 0x58e8ff
        : moveId === 3
        ? 0xc0a0ff
        : moveId === 4
        ? 0x60ffa8
        : 0xff7a28);
    fx.flash(pts.cast.x, pts.cast.y, pts.cast.z, castCol, 0.24 * scaleR, 0.08);
    fx.bolt(pts.cast.x, pts.cast.y, pts.cast.z, tx, hitY, tz, castCol, isRaid ? 0.074 : 0.06, 16, true, { kind: 'orb' });
    if (isMind) {
      fx.bolt(pts.tip.x, pts.tip.y, pts.tip.z, tx, hitY - 0.04, tz, customCol ?? 0xa0f8ff, 0.056, 15, false, { kind: 'orb' });
    }
    if (!sk) {
      if (moveId === 2) {
        fx.beam(tx, ty, tz, customCol ?? 0x70e8ff, 0.13, 2.8, 0.2);
        fx.wave(tx, tz, customCol ?? 0x70e8ff, 1.15 * scaleR, ty + 0.08);
      } else if (moveId === 3) {
        fx.thrust(pts.guard.x, pts.guard.y, pts.guard.z, yaw, customCol ?? 0x9ad8ff, 1.02 * scaleR, 0.064);
      } else if (moveId === 4) {
        fx.wave(tx, tz, customCol ?? 0x60ffa8, 1.24 * scaleR, ty + 0.08);
      }
    }
  } else if (
    fxStyle === 'gourd' ||
    fxStyle === 'wand_life' ||
    fxStyle === 'alchemy_censer' ||
    fxStyle === 'alchemy_bell' ||
    fxStyle === 'alchemy_scroll'
  ) {
    const jadeCol = customCol ?? 0x56f2a8;
    const lotusCol = 0xff92d0;
    if (fxStyle === 'alchemy_bell') {
      fx.wave(px, pz, 0xffe474, (isRaid ? 1.45 : 1.08) * scaleR, py + 0.08);
      fx.hitImpact(tx, hitY, tz, 0xffe474, hitPow * 0.85, yaw);
    } else if (fxStyle === 'alchemy_censer') {
      fx.wave(px, pz, lotusCol, (isRaid ? 1.48 : 1.1) * scaleR, py + 0.08);
      fx.hitImpact(tx, hitY, tz, 0x68ffba, hitPow * 0.85, yaw);
    } else if (fxStyle === 'alchemy_scroll') {
      fx.wave(px, pz, 0x7eff9f, (isRaid ? 1.4 : 1.04) * scaleR, py + 0.08);
      fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, 0x80ffaa, 0.12, 0.72 * scaleR, 2.0);
      fx.hitImpact(tx, hitY, tz, 0xffdf70, hitPow * 0.85, yaw);
    } else if (fxStyle === 'wand_life') {
      fx.wave(px, pz, jadeCol, (isRaid ? 1.4 : 1.04) * scaleR, py + 0.08);
      fx.hitImpact(tx, hitY, tz, jadeCol, hitPow * 0.85, yaw);
    } else {
      fx.wave(px, pz, jadeCol, (isRaid ? 1.42 : 1.04) * scaleR, py + 0.07);
      fx.bolt(pts.cast.x, pts.cast.y, pts.cast.z, tx, hitY, tz, jadeCol, 0.056, 13, true, { kind: 'orb', arcH: 0.09 });
    }
    if (!sk && (moveId === 2 || moveId === 5)) {
      fx.beam(px, py, pz, 0xffe488, 0.13, 2.3, 0.22);
    }
  } else if (fxStyle === 'bow') {
    const isCrossbow = wStyle === 'crossbow_dragon' || wStyle === 'cannon_repeater';
    const isCannon = wStyle === 'cannon_repeater';
    const isBagua = wStyle === 'compass_bagua';
    const isChakram = wStyle === 'chakram_star';
    const bowKind: ProjectileKind = isCannon
      ? 'cannon'
      : isCrossbow
      ? 'lance'
      : isChakram
      ? 'disc'
      : isBagua
      ? 'talisman'
      : 'arrow';
    const bowArcH = isChakram ? 0.07 : isBagua ? 0.05 : 0;
    const boltCol =
      customCol ??
      (isCannon
        ? 0xff7048
        : isChakram
        ? 0xd48cff
        : isBagua
        ? 0xffe066
        : isCrossbow
        ? 0xff9438
        : sk?.slot === 'ult'
        ? 0x70f0ff
        : 0xffcf48);
    const sx = pts.cast.x;
    const sy = pts.cast.y;
    const sz = pts.cast.z;
    fx.bolt(sx, sy, sz, tx, hitY, tz, boltCol, sk?.slot === 'ult' || isCannon ? 0.08 : isBagua ? 0.068 : 0.06, isCrossbow ? 20 : 18.5, true, { kind: bowKind, arcH: bowArcH });
    if (isCrossbow) {
      const wingL = pts.hasAltL ? pts.altL : pts.cast;
      const wingR = pts.hasAlt ? pts.alt : pts.cast;
      const subCol = customCol ?? 0xffd058;
      fx.bolt(wingL.x, wingL.y, wingL.z, tx, hitY, tz, subCol, 0.054, 20, false, { kind: bowKind });
      fx.bolt(wingR.x, wingR.y, wingR.z, tx, hitY, tz, subCol, 0.054, 20, false, { kind: bowKind });
    } else if (isBagua && !sk) {
      fx.wave(tx, tz, customCol ?? 0xffcf48, 1.12 * scaleR, ty + 0.08);
    } else if (isChakram) {
      const ricAng = yaw + (moveId % 2 === 0 ? 0.3 : -0.3);
      const ricOrig = moveId % 2 === 0 ? pts.alt : pts.altL;
      const dDist = Math.max(0.8, Math.hypot(tx - ricOrig.x, tz - ricOrig.z));
      fx.bolt(ricOrig.x, ricOrig.y, ricOrig.z, ricOrig.x + Math.sin(ricAng) * dDist, hitY, ricOrig.z + Math.cos(ricAng) * dDist, customCol ?? 0xffe07d, 0.058, 18, false, { kind: 'disc', arcH: 0.07 });
    } else if (!sk && (moveId === 1 || moveId === 2 || moveId === 4)) {
      const angL = yaw - 0.2;
      const angR = yaw + 0.2;
      const dDist = Math.max(0.8, Math.hypot(tx - sx, tz - sz));
      fx.bolt(sx, sy, sz, sx + Math.sin(angL) * dDist, hitY, sz + Math.cos(angL) * dDist, customCol ?? 0xffb830, 0.052, 17.5, false, { kind: bowKind, arcH: bowArcH });
      fx.bolt(sx, sy, sz, sx + Math.sin(angR) * dDist, hitY, sz + Math.cos(angR) * dDist, customCol ?? 0xffb830, 0.052, 17.5, false, { kind: bowKind, arcH: bowArcH });
    }
    if (pts.hasTurret) {
      fx.bolt(pts.turret.x, pts.turret.y, pts.turret.z, tx, hitY - 0.04, tz, 0xf0a030, 0.056, 18, false, { kind: 'cannon' });
      a.turRecoil = 1;
    }
  } else if (
    fxStyle === 'launcher_rust' ||
    fxStyle === 'launcher_gatling' ||
    fxStyle === 'launcher_mortar' ||
    fxStyle === 'bot_clockwork' ||
    fxStyle === 'bot_scrap'
  ) {
    const isBotFx = fxStyle === 'bot_clockwork' || fxStyle === 'bot_scrap';
    const isGatling = fxStyle === 'launcher_gatling';
    const isMortar = fxStyle === 'launcher_mortar';
    const defCol =
      fxStyle === 'bot_clockwork'
        ? 0x58e2c4
        : fxStyle === 'bot_scrap'
        ? 0x68f09c
        : fxStyle === 'launcher_gatling'
        ? 0xffb444
        : fxStyle === 'launcher_mortar'
        ? 0xff6830
        : 0xd88838;
    const mechCol = customCol ?? defCol;
    const sx = pts.cast.x;
    const sy = pts.cast.y;
    const sz = pts.cast.z;
    fx.flash(sx, sy, sz, mechCol, 0.22 * scaleR, 0.075);
    const mechKind: ProjectileKind = isBotFx ? 'orb' : 'cannon';
    fx.bolt(
      sx,
      sy,
      sz,
      tx,
      hitY,
      tz,
      mechCol,
      isMortar ? 0.085 : 0.068,
      isGatling ? 20 : isMortar ? 16 : 18,
      true,
      { kind: mechKind, arcH: isMortar ? 0.24 : 0 }
    );
    if (isGatling || isBotFx || moveId === 1 || moveId === 4) {
      const subCol = fxStyle === 'bot_clockwork' ? 0xffb444 : fxStyle === 'bot_scrap' ? 0xd8a848 : 0xffe07d;
      const p2 = pts.hasAltL ? pts.altL : pts.cast;
      fx.bolt(p2.x, p2.y, p2.z, tx, hitY - 0.02, tz, subCol, 0.056, 18.5, false, { kind: mechKind, arcH: isMortar ? 0.18 : 0 });
      if (isGatling && (moveId === 1 || moveId === 4)) {
        const p3 = pts.hasAlt ? pts.alt : pts.cast;
        fx.bolt(p3.x, p3.y, p3.z, tx, hitY + 0.02, tz, mechCol, 0.052, 19, false, { kind: 'cannon' });
      }
    }
    if (!sk && (isMortar || moveId === 2 || moveId === 5)) {
      fx.wave(tx, tz, mechCol, (isMortar ? 1.26 : 1.12) * scaleR, ty + 0.08);
      if (moveId === 2 || moveId === 5) {
        fx.beam(tx, ty, tz, mechCol, 0.12, 2.7, 0.19);
      }
    }
  } else {
    const isShield = fxStyle === 'shield_bash';
    const isSaber = fxStyle === 'lightsaber';
    const isKatana = wStyle === 'katana_crimson' || wStyle === 'dagger_shadow';
    const isClaw = wStyle === 'claw_tiger';
    const isFrost = wStyle === 'sword_frost';
    const isDragon =
      wStyle === 'greatsword_dragon' ||
      wStyle === 'greatsword_colossus' ||
      wStyle === 'greatsword_abyss';
    const isLotusTwin = wStyle === 'sword_lotus_twin';
    const isHalberd = wStyle === 'halberd_sky' || wStyle === 'spear_azure';
    const slashCol =
      customCol ??
      (isShield
        ? 0x58e882
        : isSaber
        ? 0x3ee8ff
        : isClaw
        ? 0xff9a38
        : isKatana
        ? 0xff3b58
        : isFrost
        ? 0x70e8ff
        : isDragon
        ? 0xffa830
        : isLotusTwin
        ? 0xff80c8
        : isHalberd
        ? 0x58c4ff
        : ln === 0
        ? 0xff5a4a
        : ln < 0
        ? 0xd8e2f0
        : col);
    const arcR =
      (isShield
        ? 0.84
        : isDragon
        ? 0.96
        : isHalberd
        ? 0.94
        : isSaber
        ? 0.82
        : isClaw
        ? 0.8
        : ln < 0
        ? 0.62
        : 0.74) * scaleR;
    const heavyMul = moveId === 2 || moveId === 4 ? 1.12 : 1;
    if (moveId === 3) {
      fx.thrust(
        pts.guard.x,
        pts.guard.y,
        pts.guard.z,
        yaw,
        slashCol,
        clampMeleeThrust((isHalberd ? 1.28 : isShield ? 1.05 : isSaber ? 1.05 : isKatana ? 1.08 : 0.94) * scaleR),
        isShield ? 0.08 : isHalberd ? 0.072 : isSaber ? 0.068 : 0.062
      );
      if (!sk && showMeleeHit && (isFrost || isShield || isSaber || isHalberd)) {
        fx.wave(meleeWaveX, meleeWaveZ, customCol ?? (isFrost ? 0xa8f4ff : isSaber ? 0x70f4ff : isHalberd ? 0x90e0ff : 0xffe07d), clampMeleeWave(0.98 * scaleR), ty + 0.08);
      }
    } else if (!sk && moveId === 4 && (ln === 0 || isFrost || isLotusTwin || isHalberd)) {
      fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, slashCol, 0.08, arcR * 1.1, Math.PI * 2);
      if (isLotusTwin) {
        fx.slash(pts.slash.x, pts.leftHand.y, pts.slash.z, yaw + 0.7, customCol ?? 0x62f4b8, -0.14, arcR * 0.95, Math.PI * 1.6);
      }
    } else if (!sk) {
      const tilt =
        moveId === 0
          ? -0.36
          : moveId === 1
          ? 0.36
          : moveId === 2
          ? Math.PI * 0.48
          : -Math.PI * 0.44;
      fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, slashCol, tilt, arcR * heavyMul, ln < 0 ? 2.0 : isDragon ? 2.7 : 2.35);
      if (isSaber) {
        fx.slash(pts.slash.x, pts.mid.y + 0.02, pts.slash.z, yaw, 0xe8ffff, tilt * 0.8, arcR * heavyMul * 0.86, 2.1);
      } else if (isLotusTwin) {
        fx.slash(pts.slash.x, pts.leftHand.y, pts.slash.z, yaw, customCol ?? 0x68ffb8, -tilt, arcR * 0.88, 2.15);
      } else if (isClaw) {
        fx.slash(pts.slash.x, pts.leftHand.y + 0.03, pts.slash.z, yaw, customCol ?? 0xffe07d, -tilt * 0.9, arcR * 0.88, 2.05);
      } else if (isKatana) {
        fx.slash(pts.slash.x, pts.mid.y + 0.02, pts.slash.z, yaw, customCol ?? 0xffd270, tilt * 0.7, arcR * 0.86, 1.85);
      } else if (isDragon && moveId === 2 && showMeleeHit) {
        fx.wave(meleeWaveX, meleeWaveZ, customCol ?? 0xff7a28, clampMeleeWave(1.2 * scaleR), ty + 0.08);
      } else if (isFrost && moveId === 2 && showMeleeHit) {
        fx.wave(meleeWaveX, meleeWaveZ, customCol ?? 0x9beeff, clampMeleeWave(0.96 * scaleR), ty + 0.08);
      }
    }
    if (!sk && showMeleeHit && (isShield || isSaber || isDragon || isHalberd) && (moveId === 2 || moveId === 5)) {
      fx.wave(meleeWaveX, meleeWaveZ, slashCol, clampMeleeWave(1.12 * scaleR), ty + 0.08);
    }
    const hitCol =
      customCol ??
      (isShield
        ? 0xffee88
        : isSaber
        ? 0x6ceeff
        : isFrost
        ? 0xb8f8ff
        : isLotusTwin
        ? 0xff92d0
        : isDragon
        ? 0xffb848
        : ln < 0
        ? 0xe0e8f0
        : 0xff8888);
    if (showMeleeHit) {
      fx.hitImpact(tx, hitY, tz, hitCol, (moveId === 2 || moveId === 4 ? 1.12 : 0.94) * hitPow, yaw);
    }
  }

  if (sk) {
    emitLineageSkillFx(ctx, ln, sk.slot, px, py, pz, tx, ty, tz, yaw, customCol ?? col, isRaid, a, meleeRingR, airSwing);
  } else if (showMeleeHit && (moveId === 2 || moveId === 4 || moveId === 5)) {
    const comboTint = customCol ?? col ?? 0xffe490;
    fx.cuteStarPop(tx, hitY, tz, comboTint, (isRaid ? 0.92 : 0.76), moveId === 5 ? 5 : 4, getLineageCuteStyle(ln));
  }

  const sfxVol = isRaid ? 0.85 : 0.45;
  let atkSfx: SfxKey = 'slash';
  if (fxStyle === 'repulsor_iron' || fxStyle === 'repulsor_nano' || fxStyle === 'bot_clockwork' || fxStyle === 'bot_scrap' || fxStyle === 'launcher_gatling' || fxStyle === 'launcher_rust') {
    atkSfx = moveId === 2 ? 'heavy' : 'laser';
  } else if (fxStyle === 'launcher_mortar') {
    atkSfx = 'heavy';
  } else if (fxStyle === 'wand_arcane' || fxStyle === 'fan_phoenix' || fxStyle === 'trident_abyss' || fxStyle === 'staff_orb' || fxStyle === 'scepter_mind') {
    atkSfx = 'spell';
  } else if (fxStyle === 'gourd' || fxStyle === 'wand_life' || fxStyle === 'alchemy_censer' || fxStyle === 'alchemy_bell' || fxStyle === 'alchemy_scroll') {
    atkSfx = 'heal';
  } else if (fxStyle === 'bow') {
    atkSfx = 'bow';
  } else if (fxStyle === 'shield_throw' || fxStyle === 'shield_bash') {
    atkSfx = 'shield';
  } else if (
    fxStyle === 'hammer_thunder' ||
    wStyle === 'greatsword_dragon' ||
    wStyle === 'greatsword_colossus' ||
    wStyle === 'greatsword_abyss' ||
    moveId === 2
  ) {
    atkSfx = 'heavy';
  }
  sfx(atkSfx, px, pz, { vol: sfxVol });

  if (sk) {
    const skCol = customCol ?? col;
    const isUlt = sk.slot === 'ult';
    if (showMeleeHit || isUlt) {
      const bx = showMeleeHit ? tx : px;
      const by = showMeleeHit ? ty : py;
      const bz = showMeleeHit ? tz : pz;
      fx.skillBurst(bx, by, bz, skCol, isUlt ? (isRaid ? 1.72 : 1.45) : isRaid ? 0.92 : 0.74, yaw, isUlt);
    }
    sfx(getLineageSkillSfx(d.ln), px, pz, {
      vol: isRaid ? 0.96 : 0.56,
      pitch: isUlt ? 0.92 : 1.12,
    });
    if (isUlt && !sk.transformSec) {
      sfx('charge_ready', px, pz, {
        vol: isRaid ? 0.9 : 0.5,
        pitch: 0.95,
      });
    }
  }
}

export function emitChargedWeaponFx(
  ctx: CombatFxContext,
  d: DiscipleData,
  a: AvatarRig,
  px: number,
  py: number,
  pz: number,
  tx: number,
  ty: number,
  tz: number,
  yaw: number,
  spec: WeaponSpecialAttack,
  isRaid: boolean,
  airSwing = false
): void {
  const { fx, skins, sfx } = ctx;
  const wProf = getWeaponCombatProfile(d, skins);
  const customCol = a.wFxColor ?? getWeaponFxColor(d);
  const rangeInfoFx = getDiscipleAttackRange(d, skins);
  const meleeRingR = !rangeInfoFx.isRanged ? rangeInfoFx.chargedRange : null;
  const clampMeleeThrust = (len: number) =>
    meleeRingR != null ? Math.min(len, Math.max(0.45, (meleeRingR - 0.16) / (0.78 * 1.41))) : len;
  const showMeleeHit = !(meleeRingR != null && airSwing);
  const c = customCol ?? spec.fxColor;
  const sc = isRaid ? 0.94 : 0.76;
  const hitY = ty + (isRaid ? 0.62 : 0.46);
  const pts = resolveWeaponFxPoints(ctx.pts, d, a, px, py, pz, tx, ty, tz, yaw);
  const isUnibeam = wProf.fxStyle === 'repulsor_iron' || wProf.fxStyle === 'repulsor_nano';
  const castOrig = isUnibeam && spec.choreo === 'pierce' ? pts.chest : pts.cast;
  const sx = castOrig.x;
  const sy = castOrig.y;
  const sz = castOrig.z;
  const dDist = Math.max(0.9, Math.hypot(tx - sx, tz - sz));

  if (spec.choreo === 'flurry') {
    fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, c, -0.45, 0.92 * sc, 2.6);
    fx.slash(pts.slash.x, pts.mid.y + 0.04, pts.slash.z, yaw, 0xffe490, 0.48, 0.88 * sc, 2.6);
    fx.thrust(pts.guard.x, pts.guard.y, pts.guard.z, yaw, 0xffffff, clampMeleeThrust(1.18 * sc), 0.068);
    if (showMeleeHit) fx.hitImpact(tx, hitY, tz, c, isRaid ? 1.12 : 0.94, yaw);
  } else if (spec.choreo === 'cyclone') {
    fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, c, 0.06, 1.06 * sc, Math.PI * 2);
    fx.slash(pts.slash.x, Math.max(pts.mid.y + 0.1, pts.tip.y), pts.slash.z, yaw + 1.1, 0xe8ffff, -0.16, 0.92 * sc, Math.PI * 2);
    if (showMeleeHit) fx.skillBurst(tx, ty, tz, c, 1.05 * sc, yaw, true);
    if (wProf.style === 'chakram_star') {
      const origins = [pts.altL, pts.cast, pts.alt];
      const offs = [-0.36, 0, 0.36];
      for (let k = 0; k < 3; k++) {
        const orig = origins[k];
        const ang = yaw + offs[k];
        fx.bolt(orig.x, orig.y, orig.z, orig.x + Math.sin(ang) * dDist, hitY, orig.z + Math.cos(ang) * dDist, k === 1 ? 0xffe07d : c, 0.066, 20, false, { kind: 'disc', arcH: 0.07 });
      }
    }
    if (showMeleeHit) fx.hitImpact(tx, hitY, tz, c, isRaid ? 1.12 : 0.94, yaw);
  } else if (spec.choreo === 'cleave') {
    fx.slash(pts.slash.x, pts.mid.y, pts.slash.z, yaw, c, Math.PI * 0.48, 1.1 * sc, 2.7);
    if (showMeleeHit) {
      fx.beam(tx, ty, tz, c, 0.19 * sc, 3.3, 0.22);
      fx.skillBurst(tx, ty, tz, c, 1.18 * sc, yaw, true);
      fx.hitImpact(tx, hitY + 0.06, tz, c, isRaid ? 1.18 : 0.98, yaw);
    }
  } else if (spec.choreo === 'pierce') {
    const thOrig = wProf.isRanged ? castOrig : pts.guard;
    fx.thrust(thOrig.x, thOrig.y, thOrig.z, yaw, c, clampMeleeThrust(1.38 * sc), 0.088);
    fx.thrust(thOrig.x, thOrig.y + 0.02, thOrig.z, yaw - 0.1, 0xffe490, clampMeleeThrust(1.18 * sc), 0.062);
    if (wProf.isRanged) {
      fx.flash(sx, sy, sz, c, 0.32 * sc, 0.1);
      fx.bolt(sx, sy, sz, tx, hitY, tz, c, 0.092, 22.5, false, { kind: 'lance', muzzle: false });
    }
    if (showMeleeHit) {
      fx.beam(tx, ty, tz, c, 0.17 * sc, 3.1, 0.2);
      fx.skillBurst(tx, ty, tz, c, 1.02 * sc, yaw, false);
      fx.hitImpact(tx, hitY, tz, c, isRaid ? 1.15 : 0.96, yaw);
    }
  } else if (spec.choreo === 'barrage') {
    const angles = wProf.style === 'shield_captain' ? [-0.38, -0.13, 0.13, 0.38] : [-0.28, -0.14, 0, 0.14, 0.28];
    const barrageKind: ProjectileKind =
      wProf.style === 'shield_captain' || wProf.style === 'chakram_star'
        ? 'disc'
        : wProf.style === 'compass_bagua' || wProf.fxStyle === 'fan_phoenix' || wProf.style === 'whisk_daoist'
        ? 'talisman'
        : wProf.style === 'bow_jade' || wProf.style === 'bow_starfall'
        ? 'arrow'
        : wProf.style === 'crossbow_dragon'
        ? 'lance'
        : wProf.fxStyle === 'wand_arcane' ||
          wProf.fxStyle === 'staff_orb' ||
          wProf.fxStyle === 'scepter_mind' ||
          wProf.fxStyle === 'bot_clockwork' ||
          wProf.fxStyle === 'bot_scrap' ||
          wProf.fxStyle === 'gourd'
        ? 'orb'
        : 'cannon';
    const barrageArcH = barrageKind === 'disc' ? 0.08 : barrageKind === 'talisman' ? 0.05 : 0;
    fx.flash(sx, sy, sz, c, 0.3 * sc, 0.095);
    for (let idx = 0; idx < angles.length; idx++) {
      const ang = yaw + angles[idx];
      const bCol = idx % 2 === 0 ? c : 0xffe07d;
      const bOrig =
        idx % 3 === 1 && pts.hasAltL
          ? pts.altL
          : idx % 3 === 2 && pts.hasAlt
          ? pts.alt
          : wProf.fxStyle === 'repulsor_nano' && idx % 2 === 1
          ? pts.leftHand
          : castOrig;
      fx.bolt(
        bOrig.x,
        bOrig.y,
        bOrig.z,
        bOrig.x + Math.sin(ang) * dDist,
        hitY,
        bOrig.z + Math.cos(ang) * dDist,
        bCol,
        wProf.style === 'shield_captain' ? 0.082 : 0.068,
        21,
        idx === Math.floor(angles.length / 2),
        { kind: barrageKind, arcH: barrageArcH }
      );
    }
    if (pts.hasTurret) {
      fx.bolt(pts.turret.x, pts.turret.y, pts.turret.z, tx, hitY - 0.03, tz, 0xffcf48, 0.072, 20.5, false, { kind: 'cannon' });
      a.turRecoil = 1;
    }
    fx.skillBurst(tx, ty, tz, c, 1.05 * sc, yaw, true);
  } else if (spec.choreo === 'nova') {
    fx.flash(sx, sy, sz, c, 0.34 * sc, 0.1);
    fx.beam(tx, ty, tz, c, 0.21 * sc, 3.4, 0.24);
    fx.skillBurst(tx, ty, tz, c, 1.24 * sc, yaw, true);
    fx.hitImpact(tx, hitY + 0.06, tz, c, isRaid ? 1.18 : 1.0, yaw);
  } else {
    fx.beam(px, py, pz, c, 0.19 * sc, 3.0, 0.24);
    fx.skillBurst(px, py, pz, c, 1.08 * sc, yaw, true);
    fx.chargeStarPulse(tx, ty + 0.08, tz, c, 1.25 * sc, 0.36);
    fx.hitImpact(tx, hitY, tz, 0xffe488, isRaid ? 1.02 : 0.88, yaw);
  }

  const cuteChgStyle = getLineageCuteStyle(d.ln);
  if (showMeleeHit || spec.choreo === 'sanctuary') {
    const cxP = spec.choreo === 'sanctuary' ? px : tx;
    const cyP = spec.choreo === 'sanctuary' ? py + 0.52 : hitY;
    const czP = spec.choreo === 'sanctuary' ? pz : tz;
    fx.cuteStarPop(cxP, cyP, czP, c, isRaid ? 1.15 : 0.94, 6, cuteChgStyle);
  }

  const chgVol = isRaid ? 0.95 : 0.52;
  sfx(getLineageSkillSfx(d.ln), px, pz, { vol: chgVol, pitch: 1.08 });
  sfx('charge_ready', px, pz, { vol: chgVol * 0.95 });
  if (spec.choreo === 'cleave' || spec.choreo === 'nova') {
    sfx('heavy', tx, tz, { vol: chgVol });
  } else if (spec.choreo === 'barrage' || isUnibeam) {
    sfx('laser', px, pz, { vol: chgVol * 0.9 });
  } else if (spec.choreo === 'sanctuary') {
    sfx('heal', px, pz, { vol: chgVol });
  } else {
    sfx('slash', px, pz, { vol: chgVol * 0.9 });
  }
}

export function getChargeHoldDuration(d: DiscipleData): number {
  const atkSpd = getDiscipleAttackSpeed(d);
  return Math.max(1.25, Math.min(1.85, 1.45 * (0.85 + 0.15 * atkSpd.intervalScale)));
}

export function getChargeStageHex(p: number): number {
  if (p < 0.34) return 0x38d9ff;
  if (p < 0.68) return 0xffcf40;
  if (p < 0.94) return 0xff5a28;
  return 0xfff3b0;
}

export function emitChargeChannelFx(
  ctx: CombatFxContext,
  d: DiscipleData,
  a: AvatarRig,
  px: number,
  py: number,
  pz: number,
  p: number,
  isRaid: boolean,
  yawOverride?: number
): void {
  const { fx, pts, sfx } = ctx;
  const col = getChargeStageHex(p);
  const sc = isRaid ? 0.88 : 0.7;
  const baseCol = a.wFxColor ?? getWeaponFxColor(d) ?? col;
  const ringCol = p >= 0.34 ? col : baseCol;
  const yaw = yawOverride ?? a.grp.rotation.y;
  resolveWeaponFxPoints(pts, d, a, px, py, pz, px + Math.sin(yaw), py, pz + Math.cos(yaw), yaw);
  fx.chargeStarPulse(px, py + 0.06, pz, ringCol, (0.68 + p * 0.6) * sc, 0.28);
  fx.burst(
    pts.cast.x,
    pts.cast.y,
    pts.cast.z,
    col,
    isRaid ? 3 : 2,
    0.55 + p * 0.45,
    0.032 + p * 0.012
  );
  if (p >= 0.72) {
    fx.flash(pts.cast.x, pts.cast.y, pts.cast.z, col, (0.28 + p * 0.16) * sc, 0.09);
  }
  sfx('charge_tick', px, pz, { vol: isRaid ? 0.56 : 0.34, pitch: 0.85 + p * 0.65 });
}
