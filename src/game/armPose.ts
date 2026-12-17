import * as THREE from 'three';
import type { AvatarRig } from '../types/game';

export interface TwoHandToolPose {
  a0: number;
  a1: number;
  az0: number;
  az1: number;
  ay0: number;
  ay1: number;
  ea0?: number;
  ea1?: number;
  toolRoll?: number;
}

export interface DiscipleArmPoseLike {
  a0: number;
  a1: number;
  az0: number;
  az1: number;
  ay0: number;
  ay1: number;
  ea0?: number;
  ea1?: number;
  wr: number;
  swy: number;
  swz: number;
}

export interface TwoHandArmIKResult {
  sx: number;
  sy: number;
  sz: number;
  fx: number;
}

// Module-level scratch objects (zero per-frame heap allocations)
const _vS = new THREE.Vector3();
const _vT = new THREE.Vector3();
const _vD = new THREE.Vector3();
const _vUd = new THREE.Vector3();
const _eTmp = new THREE.Euler(0, 0, 0, 'XYZ');

const _mSh = new THREE.Matrix4();
const _mSw = new THREE.Matrix4();
const _mTmp = new THREE.Matrix4();
const _qTmp = new THREE.Quaternion();
const _vScale = new THREE.Vector3(1, 1, 1);
const _vPos = new THREE.Vector3();
const _vGrip = new THREE.Vector3();

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Gimbal-lock-free, flicker-free analytical single-piece rigid arm aim solver.
 * Bones point along local -Y; using Euler XYZ with ay = 0:
 *   Rx(a) * Rz(az) * (0, -1, 0) = (sin(az), -cos(az)*cos(a), -cos(az)*sin(a))
 * Unwraps overhead pitch smoothly (a <= 1.2) so arms never snap across ±PI.
 */
export function aimRigidArmToPoint(
  shoulderX: number,
  shoulderY: number,
  shoulderZ: number,
  targetX: number,
  targetY: number,
  targetZ: number,
  out?: TwoHandArmIKResult
): TwoHandArmIKResult {
  const res = out ?? { sx: 0, sy: 0, sz: 0, fx: 0 };

  _vS.set(shoulderX, shoulderY, shoulderZ);
  _vT.set(targetX, targetY, targetZ);
  _vD.subVectors(_vT, _vS);
  const dist = _vD.length();

  if (dist < 1e-5) {
    res.sx = 0;
    res.sy = 0;
    res.sz = 0;
    res.fx = 0;
    return res;
  }

  _vUd.copy(_vD).divideScalar(dist);
  const sz = Math.asin(clamp(_vUd.x, -0.96, 0.96));
  let sx = Math.atan2(-_vUd.z, -_vUd.y);
  // Continuous overhead branch: keep -3.8..+1.2 continuous without ±PI flipping
  if (sx > 1.2) sx -= Math.PI * 2;

  res.sx = sx;
  res.sy = 0;
  res.sz = sz;
  res.fx = 0;
  return res;
}

/**
 * Backward-compatible alias that aims a single-piece rigid arm without elbow joints.
 */
export function solveTwoBoneArmIK(
  shoulderX: number,
  shoulderY: number,
  shoulderZ: number,
  targetX: number,
  targetY: number,
  targetZ: number,
  _poleX?: number,
  _poleY?: number,
  _poleZ?: number,
  _lUpper?: number,
  _lFore?: number,
  out?: TwoHandArmIKResult
): TwoHandArmIKResult {
  return aimRigidArmToPoint(shoulderX, shoulderY, shoulderZ, targetX, targetY, targetZ, out);
}

const _ikLeft: TwoHandArmIKResult = { sx: 0, sy: 0, sz: 0, fx: 0 };
const _ikRight: TwoHandArmIKResult = { sx: 0, sy: 0, sz: 0, fx: 0 };

/**
 * Villager & disciple two-handed work tool pose (axe, pick, mallet, hoe, shovel, sickle, dipper)
 * using clean single-piece rigid arms with zero elbow flicker.
 */
export function computeTwoHandToolPose(
  a1: number,
  ay1 = -0.32,
  az1 = -0.84,
  gripZ = 0.11,
  _ea1 = 0
): TwoHandToolPose {
  // Rigid villager rig: shoulder=(±0.158, 0.442, 0), tWrap=(0, -0.200, 0), hand=(0, -0.214, 0)
  const shoulderX = 0.158;
  const shoulderY = 0.442;
  const armLen = 0.2;

  const baseAz1 = az1 > 0 ? -0.94 : az1 - 0.08;
  const naturalAz1 = clamp(baseAz1, -1.06, -0.7);
  const naturalAy1 = clamp(ay1, -0.58, -0.14);

  // Right shoulder transform in body space
  _eTmp.set(a1, naturalAy1, naturalAz1, 'XYZ');
  _qTmp.setFromEuler(_eTmp);
  _vPos.set(shoulderX, shoulderY, 0);
  _mSh.compose(_vPos, _qTmp, _vScale);

  // Right hand / tool origin in body space
  _vPos.set(0, -armLen, 0);
  _qTmp.set(0, 0, 0, 1);
  _mSw.compose(_vPos, _qTmp, _vScale);

  _mTmp.multiplyMatrices(_mSh, _mSw);

  // Continuous roll around tool +Z axis so tool head (+Y/-Y) stays aligned with SwingUp = cross(toolZ, BodyX)
  const e = _mTmp.elements;
  const dotX = e[1] * e[10] - e[2] * e[9];
  const dotY = e[5] * e[10] - e[6] * e[9];
  let toolRoll =
    dotX * dotX + dotY * dotY > 1e-5 ? Math.atan2(-dotX, dotY) : Math.atan2(e[4], e[0]);
  while (toolRoll > Math.PI) toolRoll -= Math.PI * 2;
  while (toolRoll < -Math.PI) toolRoll += Math.PI * 2;

  // Target point along tool handle right in front of the right palm, locked within rigid arm reach
  const effGripZ = clamp(gripZ * 0.45, 0.04, 0.056);
  _vGrip.set(0, 0, effGripZ).applyMatrix4(_mTmp);

  aimRigidArmToPoint(-shoulderX, shoulderY, 0, _vGrip.x, _vGrip.y, _vGrip.z, _ikLeft);

  return {
    a0: _ikLeft.sx,
    ay0: _ikLeft.sy,
    az0: _ikLeft.sz,
    ea0: 0,
    a1,
    ay1: naturalAy1,
    az1: naturalAz1,
    ea1: 0,
    toolRoll,
  };
}

/**
 * Returns counter-roll around tool axis so tool head stays aligned in swing plane
 * (or sweeps horizontally for sickle harvesting).
 */
export function getTwoHandToolRoll(toolKey: string, az1OrPoseRoll: number, poseRoll?: number): number {
  if (!toolKey) return 0;
  const r = poseRoll !== undefined ? poseRoll : -az1OrPoseRoll;
  if (toolKey === 'k') return r + 1.18;
  return r;
}

/**
 * Aims both single-piece rigid arms so a villager/disciple cups a carried crate/log/stone/bucket
 * cleanly at chest height without flickering.
 */
export function computeTwoHandCarryPose(bob = 0, spanX = 0.14, reachZ = 0.185): {
  a0: number;
  ay0: number;
  az0: number;
  ea0: number;
  a1: number;
  ay1: number;
  az1: number;
  ea1: number;
} {
  const sx = 0.158;
  const sy = 0.442;
  const effSpan = clamp(spanX * 0.9, 0.11, 0.145);
  const ty = 0.33 + bob;
  const tz = reachZ;

  aimRigidArmToPoint(-sx, sy, 0, -effSpan, ty, tz, _ikLeft);
  aimRigidArmToPoint(sx, sy, 0, effSpan, ty, tz, _ikRight);

  return {
    a0: _ikLeft.sx,
    ay0: 0,
    az0: _ikLeft.sz,
    ea0: 0,
    a1: _ikRight.sx,
    ay1: 0,
    az1: _ikRight.sz,
    ea1: 0,
  };
}

/**
 * Locks a disciple's single-piece rigid left arm onto a specific local point inside `sw`
 * (right-hand weapon space) via exact FK + gimbal-free analytical aim.
 */
export function solveDiscipleLeftHandOnWeapon(
  q: DiscipleArmPoseLike,
  shoulderXAbs: number,
  gripLocalX: number,
  gripLocalY: number,
  gripLocalZ: number,
  _poleX = 0,
  _poleY = 0,
  _poleZ = 0
): void {
  const sy = 0.875;
  const lArm = 0.348;

  // Right shoulder -> sw mount -> sw rotation (rigid single-piece arm, no elbow offset)
  _eTmp.set(q.a1, q.ay1 || 0, q.az1, 'XYZ');
  _qTmp.setFromEuler(_eTmp);
  _vPos.set(shoulderXAbs, sy, 0);
  _mSh.compose(_vPos, _qTmp, _vScale);

  _eTmp.set(q.wr, q.swy || 0, q.swz || 0, 'XYZ');
  _qTmp.setFromEuler(_eTmp);
  _vPos.set(0, -lArm, 0.02);
  _mSw.compose(_vPos, _qTmp, _vScale);

  _mTmp.multiplyMatrices(_mSh, _mSw);
  _vGrip.set(gripLocalX, gripLocalY, gripLocalZ).applyMatrix4(_mTmp);

  aimRigidArmToPoint(-shoulderXAbs, sy, 0, _vGrip.x, _vGrip.y, _vGrip.z, _ikLeft);

  q.a0 = _ikLeft.sx;
  q.ay0 = 0;
  q.az0 = _ikLeft.sz;
  q.ea0 = 0;
  q.ea1 = 0;
}

/**
 * Helper to determine the exact two-handed left-hand grip target in `sw` weapon local space
 * for any disciple weapon style, or null if single-handed / orb-channeling.
 */
export function getTwoHandWeaponGripPoint(
  weaponStyle: string | undefined,
  animGroup: string
): [number, number, number] | null {
  if (
    weaponStyle === 'greatsword_dragon' ||
    weaponStyle === 'greatsword_colossus' ||
    weaponStyle === 'greatsword_abyss'
  ) {
    // Lower dragon hilt right above pommel
    return [0, -0.115, 0];
  }
  if (weaponStyle === 'halberd_sky' || weaponStyle === 'spear_azure') {
    // Forward polearm brace along halberd shaft
    return [0, 0.24, 0];
  }
  if (weaponStyle === 'axe_titan' || weaponStyle === 'axe_colossus_jade') {
    // Wide two-handed colossal battle-axe haft grip
    return [0, 0.22, 0];
  }
  if (weaponStyle === 'hammer_monolith') {
    return [0, 0.19, 0];
  }
  if (
    weaponStyle === 'hammer_thor' ||
    weaponStyle === 'steward_mallet' ||
    weaponStyle === 'hammer_earth_anvil' ||
    weaponStyle === 'hammer_jade_chisel' ||
    (animGroup === 'hammer' &&
      weaponStyle !== 'halberd_sky' &&
      weaponStyle !== 'spear_azure' &&
      weaponStyle !== 'axe_titan' &&
      weaponStyle !== 'axe_colossus_jade')
  ) {
    // Heavy warhammer two-handed shaft grip
    return [0, 0.17, 0];
  }
  if (weaponStyle === 'bow_runic') {
    // Left hand pinches & draws the glowing bowstring behind the centered recurve grip
    return [0, 0.03, -0.18];
  }
  if (weaponStyle === 'crossbow_dragon' || weaponStyle === 'cannon_repeater') {
    // Left hand supports forward repeating crossbow / spirit cannon stock
    return [0, 0.17, 0.17];
  }
  if (animGroup === 'bow') {
    return [0, 0.03, -0.18];
  }
  if (
    weaponStyle === 'launcher_rust' ||
    weaponStyle === 'launcher_gatling' ||
    weaponStyle === 'launcher_mortar' ||
    animGroup === 'launcher'
  ) {
    // Left hand cradles front under-barrel / brass reinforcing ring
    return [0, 0.16, 0.18];
  }
  if (weaponStyle === 'trident_abyss' || weaponStyle === 'staff_lotus') {
    // Heroic two-handed staff/trident ready brace
    return [0, 0.24, 0];
  }
  return null;
}

/**
 * Applies a clean, well-proportioned two-handed ready stance for any two-handed weapon
 * on a Disciple Rig (used by both combat ready stances and full-body 3D showcase).
 */
export function applyTwoHandShowcaseStance(
  rig: AvatarRig,
  weaponStyle: string,
  animGroup: string
): boolean {
  const isF = !!rig.g;
  const chestScale = isF ? 0.96 : 1.02;
  const shoulderX = (isF ? 0.222 : 0.244) * chestScale;

  const q: DiscipleArmPoseLike = {
    a0: 0,
    a1: -0.84,
    az0: 0,
    az1: -0.68,
    ay0: 0,
    ay1: -0.18,
    ea0: 0,
    ea1: 0,
    wr: 1.06,
    swy: 0.12,
    swz: 0.66,
  };

  if (weaponStyle === 'bow_runic') {
    // Clean upright bow hold in front-right clear of head/torso; arrow aims straight forward
    q.a1 = -1.26;
    q.ay1 = 0;
    q.az1 = -0.06;
    q.wr = 1.26;
    q.swy = 0;
    q.swz = -0.18;
    solveDiscipleLeftHandOnWeapon(q, shoulderX, 0, 0.03, -0.18);
  } else if (weaponStyle === 'crossbow_dragon' || weaponStyle === 'cannon_repeater') {
    // Braced repeating crossbow / cannon held cleanly forward-right
    q.a1 = -0.92;
    q.ay1 = -0.1;
    q.az1 = -0.4;
    q.wr = 0.94;
    q.swy = -0.06;
    q.swz = 0.24;
    solveDiscipleLeftHandOnWeapon(q, shoulderX, 0, 0.17, 0.17);
  } else if (animGroup === 'launcher') {
    // Braced artillery stance: barrel forward-right clear of chest & chin
    q.a1 = -0.92;
    q.ay1 = -0.1;
    q.az1 = -0.4;
    q.wr = 0.94;
    q.swy = -0.06;
    q.swz = 0.24;
    solveDiscipleLeftHandOnWeapon(q, shoulderX, 0, 0.16, 0.18);
  } else if (
    weaponStyle === 'greatsword_dragon' ||
    weaponStyle === 'greatsword_colossus' ||
    weaponStyle === 'greatsword_abyss'
  ) {
    // Heroic diagonal up-right dragon greatsword stance clear of head & shoulders
    q.a1 = -1.12;
    q.ay1 = -0.08;
    q.az1 = -0.46;
    q.wr = 1.2;
    q.swy = 0.04;
    q.swz = -0.38;
    solveDiscipleLeftHandOnWeapon(q, shoulderX, 0, -0.115, 0);
  } else if (
    weaponStyle === 'halberd_sky' ||
    weaponStyle === 'spear_azure' ||
    weaponStyle === 'trident_abyss' ||
    weaponStyle === 'staff_lotus'
  ) {
    // Clean forward-right diagonal polearm / lotus staff brace clear of face & head
    q.a1 = -0.96;
    q.ay1 = -0.06;
    q.az1 = -0.24;
    q.wr = 1.02;
    q.swy = 0.04;
    q.swz = 0.1;
    solveDiscipleLeftHandOnWeapon(q, shoulderX, 0, 0.24, 0);
  } else if (
    weaponStyle === 'axe_titan' ||
    weaponStyle === 'axe_colossus_jade' ||
    weaponStyle === 'hammer_thor' ||
    weaponStyle === 'hammer_monolith' ||
    weaponStyle === 'steward_mallet' ||
    weaponStyle === 'hammer_earth_anvil' ||
    weaponStyle === 'hammer_jade_chisel' ||
    animGroup === 'hammer'
  ) {
    // Heavy frontline two-handed battle-axe / warhammer brace clear of head & neck
    q.a1 = -0.92;
    q.ay1 = -0.08;
    q.az1 = -0.26;
    q.wr = 0.98;
    q.swy = 0.04;
    q.swz = 0.12;
    const gripY =
      weaponStyle === 'axe_titan' || weaponStyle === 'axe_colossus_jade'
        ? 0.22
        : weaponStyle === 'hammer_monolith'
        ? 0.19
        : 0.17;
    solveDiscipleLeftHandOnWeapon(q, shoulderX, 0, gripY, 0);
  } else {
    return false;
  }

  if (rig.arm[0]) rig.arm[0].rotation.set(q.a0, q.ay0, q.az0);
  if (rig.arm[1]) rig.arm[1].rotation.set(q.a1, q.ay1, q.az1);
  if (rig.forearm?.[0]) rig.forearm[0].rotation.set(0, 0, 0);
  if (rig.forearm?.[1]) rig.forearm[1].rotation.set(0, 0, 0);
  if (rig.sw) rig.sw.rotation.set(q.wr, q.swy, q.swz);
  return true;
}
