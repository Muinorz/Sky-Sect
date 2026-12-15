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
const _vPole = new THREE.Vector3();
const _vPperp = new THREE.Vector3();
const _vElbow = new THREE.Vector3();
const _vDirU = new THREE.Vector3();
const _vDirF = new THREE.Vector3();
const _vX = new THREE.Vector3();
const _vY = new THREE.Vector3();
const _vZ = new THREE.Vector3();
const _mRot = new THREE.Matrix4();
const _eTmp = new THREE.Euler(0, 0, 0, 'XYZ');

const _mSh = new THREE.Matrix4();
const _mEl = new THREE.Matrix4();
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
 * Zero-allocation analytical 2-bone arm IK in torso/body local space.
 * Bones point along local -Y; elbow hinge bends forward around local -X (fx <= 0).
 */
export function solveTwoBoneArmIK(
  shoulderX: number,
  shoulderY: number,
  shoulderZ: number,
  targetX: number,
  targetY: number,
  targetZ: number,
  poleX: number,
  poleY: number,
  poleZ: number,
  lUpper: number,
  lFore: number,
  out?: TwoHandArmIKResult
): TwoHandArmIKResult {
  const res = out ?? { sx: 0, sy: 0, sz: 0, fx: 0 };

  _vS.set(shoulderX, shoulderY, shoulderZ);
  _vT.set(targetX, targetY, targetZ);
  _vD.subVectors(_vT, _vS);
  let dist = _vD.length();

  const minReach = Math.abs(lUpper - lFore) + 0.014;
  const maxReach = lUpper + lFore - 0.004;
  if (dist < 1e-5) {
    _vUd.set(0, -1, 0);
    dist = minReach;
  } else {
    _vUd.copy(_vD).divideScalar(dist);
    dist = clamp(dist, minReach, maxReach);
  }

  _vPole.set(poleX, poleY, poleZ);
  if (_vPole.lengthSq() < 1e-6) {
    _vPole.set(shoulderX < 0 ? -0.85 : 0.85, -0.45, -0.3);
  }
  _vPole.normalize();

  // Orthogonalize pole against shoulder->target chord
  const dotP = _vPole.dot(_vUd);
  _vPperp.copy(_vPole).addScaledVector(_vUd, -dotP);
  if (_vPperp.lengthSq() < 1e-5) {
    _vPole.set(shoulderX < 0 ? -1 : 1, 0, -0.25).normalize();
    _vPperp.copy(_vPole).addScaledVector(_vUd, -_vPole.dot(_vUd));
    if (_vPperp.lengthSq() < 1e-5) {
      _vPperp.set(0, 0, -1);
    }
  }
  _vPperp.normalize();

  const cosA = clamp((lUpper * lUpper + dist * dist - lFore * lFore) / (2 * lUpper * dist), -1, 1);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));

  _vElbow
    .copy(_vS)
    .addScaledVector(_vUd, lUpper * cosA)
    .addScaledVector(_vPperp, lUpper * sinA);

  _vDirU.subVectors(_vElbow, _vS).normalize();
  _vT.copy(_vS).addScaledVector(_vUd, dist);
  _vDirF.subVectors(_vT, _vElbow);
  if (_vDirF.lengthSq() < 1e-6) {
    _vDirF.copy(_vDirU);
  } else {
    _vDirF.normalize();
  }

  // Local +Y of upper arm points opposite to bone (-dirU)
  _vY.copy(_vDirU).negate();

  // Hinge bends around +X so local (-Y) rotates forward (+Z) -> X = Y x dirF
  _vX.crossVectors(_vY, _vDirF);
  if (_vX.lengthSq() < 1e-5) {
    _vX.crossVectors(_vUd, _vPperp);
    if (_vX.lengthSq() < 1e-5) {
      _vX.set(1, 0, 0);
    }
  }
  _vX.normalize();
  _vZ.crossVectors(_vX, _vY).normalize();

  _mRot.makeBasis(_vX, _vY, _vZ);
  _eTmp.setFromRotationMatrix(_mRot, 'XYZ');

  const dotUF = clamp(_vDirU.dot(_vDirF), -1, 1);
  const elbowTheta = Math.acos(dotUF);

  res.sx = _eTmp.x;
  res.sy = _eTmp.y;
  res.sz = _eTmp.z;
  res.fx = -elbowTheta;
  return res;
}

const _ikLeft: TwoHandArmIKResult = { sx: 0, sy: 0, sz: 0, fx: 0 };
const _ikRight: TwoHandArmIKResult = { sx: 0, sy: 0, sz: 0, fx: 0 };

/**
 * Villager & disciple two-handed work tool pose (axe, pick, mallet, hoe, shovel, sickle, dipper).
 * Keeps upper arms relaxed beside ribs while bending elbows forward/inward so both hands lock
 * cleanly onto the shaft without clipping the torso.
 */
export function computeTwoHandToolPose(
  a1: number,
  ay1 = -0.34,
  az1 = 0.16,
  gripZ = 0.11,
  ea1 = -0.78
): TwoHandToolPose {
  // Villager rig shoulder=(±0.174, 0.442, 0), L_upper=0.098, elbow=(0,-0.098,0), L_fore=0.114 (to hand center), tWrap at (0,-0.102,0)
  const shoulderX = 0.174;
  const shoulderY = 0.442;
  const lUpper = 0.098;
  const lForeHand = 0.114;

  // Normalize legacy callers that still pass negative cross-chest az1 (~ -0.84) into natural outward shoulder + bent elbow
  const naturalAz1 = az1 < -0.3 ? 0.16 : az1;
  const naturalAy1 = az1 < -0.3 ? clamp(ay1 - 0.14, -0.62, -0.18) : ay1;
  const naturalEa1 = ea1;

  // Right shoulder transform in body space
  _eTmp.set(a1, naturalAy1, naturalAz1, 'XYZ');
  _qTmp.setFromEuler(_eTmp);
  _vPos.set(shoulderX, shoulderY, 0);
  _mSh.compose(_vPos, _qTmp, _vScale);

  // Right elbow -> forearm transform
  _eTmp.set(naturalEa1, 0, 0, 'XYZ');
  _qTmp.setFromEuler(_eTmp);
  _vPos.set(0, -lUpper, 0);
  _mEl.compose(_vPos, _qTmp, _vScale);

  // Right hand / tool origin in body space + tool axis roll compensation
  _vPos.set(0, -0.102, 0);
  _qTmp.set(0, 0, 0, 1);
  _mSw.compose(_vPos, _qTmp, _vScale);

  _mTmp.multiplyMatrices(_mSh, _mEl).multiply(_mSw);

  // Compute roll around tool +Z axis so the tool's local +Y (blade back) stays aligned with
  // SwingUp = cross(toolZ, BodyX) cleanly across the full overhead-to-ground swing arc
  const e = _mTmp.elements;
  let toolRoll = Math.atan2(e[4], e[0]);
  const tx = -Math.sin(toolRoll) * e[0] + Math.cos(toolRoll) * e[4];
  const ty = -Math.sin(toolRoll) * e[1] + Math.cos(toolRoll) * e[5];
  const tz = -Math.sin(toolRoll) * e[2] + Math.cos(toolRoll) * e[6];
  // cross(toolZ, (1,0,0)) = (0, e[10], -e[9])
  const alignSwing = ty * e[10] - tz * e[9] + tx * 0;
  if (alignSwing < 0) toolRoll += Math.PI;
  while (toolRoll > Math.PI) toolRoll -= Math.PI * 2;
  while (toolRoll < -Math.PI) toolRoll += Math.PI * 2;

  // Target point on tool handle for left hand grip
  _vGrip.set(0, 0, gripZ).applyMatrix4(_mTmp);

  // Left elbow pole points outward (-X), downward (-Y), slightly back (-Z)
  const poleY = _vGrip.y > shoulderY + 0.05 ? -0.18 : -0.45;
  const poleZ = _vGrip.y > shoulderY + 0.05 ? 0.15 : -0.35;

  solveTwoBoneArmIK(
    -shoulderX,
    shoulderY,
    0,
    _vGrip.x,
    _vGrip.y,
    _vGrip.z,
    -0.92,
    poleY,
    poleZ,
    lUpper,
    lForeHand,
    _ikLeft
  );

  return {
    a0: _ikLeft.sx,
    ay0: _ikLeft.sy,
    az0: _ikLeft.sz,
    ea0: _ikLeft.fx,
    a1,
    ay1: naturalAy1,
    az1: naturalAz1,
    ea1: naturalEa1,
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
 * Solves both left & right articulated arms so a villager/disciple cups a carried crate/log/stone/bucket
 * cleanly at the front of the chest with bent elbows instead of stiff straight zombie arms.
 */
export function computeTwoHandCarryPose(bob = 0, spanX = 0.155): {
  a0: number;
  ay0: number;
  az0: number;
  ea0: number;
  a1: number;
  ay1: number;
  az1: number;
  ea1: number;
} {
  const sx = 0.174;
  const sy = 0.442;
  const lu = 0.098;
  const lf = 0.114;
  const ty = 0.315 + bob;
  const tz = 0.185;

  solveTwoBoneArmIK(-sx, sy, 0, -spanX, ty, tz, -0.85, -0.35, -0.48, lu, lf, _ikLeft);
  solveTwoBoneArmIK(sx, sy, 0, spanX, ty, tz, 0.85, -0.35, -0.48, lu, lf, _ikRight);

  return {
    a0: _ikLeft.sx,
    ay0: _ikLeft.sy,
    az0: _ikLeft.sz,
    ea0: _ikLeft.fx,
    a1: _ikRight.sx,
    ay1: _ikRight.sy,
    az1: _ikRight.sz,
    ea1: _ikRight.fx,
  };
}

/**
 * Locks a disciple's left arm & elbow onto a specific local point inside `sw` (right hand weapon space)
 * using exact forward kinematics of the right arm + elbow + weapon wrist rotation, followed by
 * analytical 2-bone IK for the left shoulder & elbow.
 */
export function solveDiscipleLeftHandOnWeapon(
  q: DiscipleArmPoseLike,
  shoulderXAbs: number,
  gripLocalX: number,
  gripLocalY: number,
  gripLocalZ: number,
  poleX = -0.88,
  poleY = -0.38,
  poleZ = -0.34
): void {
  const sy = 0.875;
  const lUpper = 0.155;
  const lFore = 0.193;

  // Right shoulder -> elbow -> sw mount -> sw rotation
  _eTmp.set(q.a1, q.ay1 || 0, q.az1, 'XYZ');
  _qTmp.setFromEuler(_eTmp);
  _vPos.set(shoulderXAbs, sy, 0);
  _mSh.compose(_vPos, _qTmp, _vScale);

  _eTmp.set(q.ea1 || 0, 0, 0, 'XYZ');
  _qTmp.setFromEuler(_eTmp);
  _vPos.set(0, -lUpper, 0);
  _mEl.compose(_vPos, _qTmp, _vScale);

  _eTmp.set(q.wr, q.swy || 0, q.swz || 0, 'XYZ');
  _qTmp.setFromEuler(_eTmp);
  _vPos.set(0, -lFore, 0.02);
  _mSw.compose(_vPos, _qTmp, _vScale);

  _mTmp.multiplyMatrices(_mSh, _mEl).multiply(_mSw);
  _vGrip.set(gripLocalX, gripLocalY, gripLocalZ).applyMatrix4(_mTmp);

  // Adaptive pole so overhead windups flare elbows out/forward cleanly instead of twisting backwards
  const isHigh = _vGrip.y > sy + 0.08;
  const py = isHigh ? -0.15 : poleY;
  const pz = isHigh ? 0.22 : poleZ;

  solveTwoBoneArmIK(
    -shoulderXAbs,
    sy,
    0,
    _vGrip.x,
    _vGrip.y,
    _vGrip.z,
    poleX,
    py,
    pz,
    lUpper,
    lFore,
    _ikLeft
  );

  q.a0 = _ikLeft.sx;
  q.ay0 = _ikLeft.sy;
  q.az0 = _ikLeft.sz;
  q.ea0 = _ikLeft.fx;
}

/**
 * Helper to determine the exact two-handed left-hand grip target in `sw` weapon local space
 * for any disciple weapon style, or null if single-handed / orb-channeling.
 */
export function getTwoHandWeaponGripPoint(
  weaponStyle: string | undefined,
  animGroup: string
): [number, number, number] | null {
  if (weaponStyle === 'greatsword_dragon') {
    // Lower dragon hilt right above pommel
    return [0, -0.115, 0];
  }
  if (weaponStyle === 'halberd_sky') {
    // Forward polearm brace along halberd shaft
    return [0, 0.25, 0];
  }
  if (weaponStyle === 'axe_titan') {
    // Wide two-handed volcanic battle-axe haft grip
    return [0, 0.22, 0];
  }
  if (
    weaponStyle === 'hammer_thor' ||
    weaponStyle === 'steward_mallet' ||
    weaponStyle === 'hammer_earth_anvil' ||
    weaponStyle === 'hammer_jade_chisel' ||
    (animGroup === 'hammer' && weaponStyle !== 'halberd_sky' && weaponStyle !== 'axe_titan')
  ) {
    // Heavy warhammer two-handed shaft grip
    return [0, 0.17, 0];
  }
  if (weaponStyle === 'bow_runic') {
    // Left hand pinches & draws the glowing bowstring behind the stave
    return [0, 0.34, -0.04];
  }
  if (weaponStyle === 'crossbow_dragon') {
    // Left hand supports forward repeating crossbow stock
    return [0, 0.21, 0.25];
  }
  if (animGroup === 'bow') {
    return [0, 0.32, -0.02];
  }
  if (
    weaponStyle === 'launcher_rust' ||
    weaponStyle === 'launcher_gatling' ||
    weaponStyle === 'launcher_mortar' ||
    animGroup === 'launcher'
  ) {
    // Left hand cradles front under-barrel / boiler ring
    return [0, 0.18, 0.26];
  }
  if (weaponStyle === 'trident_abyss' || weaponStyle === 'staff_lotus') {
    // Heroic two-handed staff/trident ready brace
    return [0, 0.24, 0];
  }
  return null;
}

/**
 * Convenience helper to apply a clean ready-guard elbow pose & left-hand grip for any two-handed weapon
 * on a Disciple Rig (used by both combat ready stances and full-body 3D showcase).
 */
export function applyTwoHandShowcaseStance(
  rig: AvatarRig,
  weaponStyle: string,
  animGroup: string
): boolean {
  const isF = !!rig.g;
  const chestScale = isF ? 0.94 : 1.04;
  const shoulderX = (isF ? 0.242 : 0.282) * chestScale;

  const q: DiscipleArmPoseLike = {
    a0: 0,
    a1: -0.45,
    az0: 0,
    az1: 0.2,
    ay0: 0,
    ay1: -0.25,
    ea0: 0,
    ea1: -0.78,
    wr: 1.1,
    swy: 0.2,
    swz: 0.25,
  };

  if (weaponStyle === 'bow_runic') {
    q.a1 = -1.38;
    q.ay1 = 0.08;
    q.az1 = 0.14;
    q.ea1 = -0.22;
    q.wr = 1.56;
    q.swy = 0.08;
    q.swz = -0.06;
    solveDiscipleLeftHandOnWeapon(q, shoulderX, 0, 0.34, -0.04, -0.96, -0.14, -0.3);
  } else if (weaponStyle === 'crossbow_dragon') {
    q.a1 = -0.52;
    q.ay1 = -0.28;
    q.az1 = 0.22;
    q.ea1 = -0.96;
    q.wr = 1.54;
    q.swy = 0.26;
    q.swz = 0;
    solveDiscipleLeftHandOnWeapon(q, shoulderX, 0, 0.21, 0.25, -0.75, -0.62, -0.24);
  } else if (animGroup === 'launcher') {
    q.a1 = -0.48;
    q.ay1 = -0.26;
    q.az1 = 0.24;
    q.ea1 = -1.04;
    q.wr = 1.52;
    q.swy = 0.28;
    q.swz = 0;
    solveDiscipleLeftHandOnWeapon(q, shoulderX, 0, 0.18, 0.26, -0.78, -0.58, -0.25);
  } else if (weaponStyle === 'greatsword_dragon') {
    // Heroic diagonal two-handed dragon greatsword stance across body
    q.a1 = -0.36;
    q.ay1 = -0.34;
    q.az1 = 0.22;
    q.ea1 = -0.86;
    q.wr = 1.12;
    q.swy = 0.36;
    q.swz = 0.56;
    solveDiscipleLeftHandOnWeapon(q, shoulderX, 0, -0.115, 0, -0.88, -0.44, -0.32);
  } else if (weaponStyle === 'halberd_sky' || weaponStyle === 'trident_abyss' || weaponStyle === 'staff_lotus') {
    // Low athletic diagonal polearm / sky halberd brace across front
    q.a1 = -0.4;
    q.ay1 = -0.28;
    q.az1 = 0.24;
    q.ea1 = -0.78;
    q.wr = 1.14;
    q.swy = 0.34;
    q.swz = 0.44;
    solveDiscipleLeftHandOnWeapon(q, shoulderX, 0, 0.24, 0, -0.88, -0.44, -0.3);
  } else if (
    weaponStyle === 'axe_titan' ||
    weaponStyle === 'hammer_thor' ||
    weaponStyle === 'steward_mallet' ||
    weaponStyle === 'hammer_earth_anvil' ||
    weaponStyle === 'hammer_jade_chisel' ||
    animGroup === 'hammer'
  ) {
    // Heavy frontline two-handed battle-axe / warhammer brace
    q.a1 = -0.38;
    q.ay1 = -0.32;
    q.az1 = 0.24;
    q.ea1 = -0.84;
    q.wr = 1.18;
    q.swy = 0.34;
    q.swz = 0.46;
    const gripY = weaponStyle === 'axe_titan' ? 0.22 : 0.17;
    solveDiscipleLeftHandOnWeapon(q, shoulderX, 0, gripY, 0, -0.88, -0.44, -0.3);
  } else {
    return false;
  }

  if (rig.arm[0]) rig.arm[0].rotation.set(q.a0, q.ay0, q.az0);
  if (rig.arm[1]) rig.arm[1].rotation.set(q.a1, q.ay1, q.az1);
  if (rig.forearm?.[0]) rig.forearm[0].rotation.set(q.ea0 || 0, 0, 0);
  if (rig.forearm?.[1]) rig.forearm[1].rotation.set(q.ea1 || 0, 0, 0);
  if (rig.sw) rig.sw.rotation.set(q.wr, q.swy, q.swz);
  return true;
}
