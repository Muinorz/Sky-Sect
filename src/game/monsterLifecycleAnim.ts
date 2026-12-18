import * as THREE from 'three';

export interface MonsterFadeMatEntry {
  mat: THREE.Material;
  isShadow: boolean;
  isGlow?: boolean;
}

export interface MonsterSpawnIntroState {
  scaleMul: number;
  liftY: number;
}

export interface MonsterVanishAnimOpts {
  lift?: number;
  minScale?: number;
  spinSpeed?: number;
  totalYawSpin?: number;
  glowHex?: number;
  emBoost?: number;
  tiltXStart?: number;
  easePow?: number;
  fadePow?: number;
}

export interface MonsterSlainAnimOpts {
  kbDist?: number;
  tiltXStart?: number;
  tiltXEnd?: number;
  tiltZStart?: number;
  tiltZEnd?: number;
  hopPeak?: number;
  hopStyle?: 'raid' | 'tower' | 'abyss';
  towerHoverY?: number;
  useSxzSymmetry?: boolean;
  wobbleYaw?: boolean;
}

const _fadeCol = new THREE.Color();
const _introOut: MonsterSpawnIntroState = { scaleMul: 1, liftY: 0 };

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function recordMaterialBaseState(mat: THREE.Material): void {
  if (!mat.userData) mat.userData = {};
  mat.userData.baseOp = mat.opacity;
  mat.userData.baseTr = mat.transparent;
  mat.userData.baseDw = mat.depthWrite;
  if (mat instanceof THREE.MeshStandardMaterial) {
    mat.userData.baseEmHex = mat.emissive.getHex();
    mat.userData.baseEmInt = mat.emissiveIntensity;
  } else {
    mat.userData.baseEmHex = 0;
    mat.userData.baseEmInt = 0;
  }
}

export function prepareMonsterFadeMaterials(
  root: THREE.Object3D,
  isGlowMesh?: (mesh: THREE.Mesh, mat: THREE.Material) => boolean
): MonsterFadeMatEntry[] {
  const out: MonsterFadeMatEntry[] = [];
  root.traverse((ch) => {
    const mesh = ch as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const isShadow = Boolean(mesh.userData?.noHit);
    const cloneOne = (mat: THREE.Material): THREE.Material => {
      const cloned = mat.clone();
      recordMaterialBaseState(cloned);
      out.push({
        mat: cloned,
        isShadow,
        isGlow: isGlowMesh ? isGlowMesh(mesh, cloned) : false,
      });
      return cloned;
    };
    mesh.material = Array.isArray(mesh.material)
      ? mesh.material.map(cloneOne)
      : cloneOne(mesh.material);
  });
  return out;
}

function applySingleMaterialFade(
  mat: THREE.Material,
  isShadow: boolean,
  isGlow: boolean,
  op: number,
  emissiveHex: number | undefined,
  emMix: number
): void {
  const baseOp = typeof mat.userData?.baseOp === 'number' ? mat.userData.baseOp : 1;
  const baseTr = Boolean(mat.userData?.baseTr);
  const baseDw = typeof mat.userData?.baseDw === 'boolean' ? mat.userData.baseDw : !baseTr;

  if (op < 0.995) {
    mat.transparent = true;
    mat.opacity = baseOp * op;
    if (!isShadow) mat.depthWrite = false;
  } else {
    mat.transparent = baseTr;
    mat.opacity = baseOp;
    mat.depthWrite = baseDw;
  }

  if (!isShadow && mat instanceof THREE.MeshStandardMaterial) {
    const baseHex = typeof mat.userData?.baseEmHex === 'number' ? mat.userData.baseEmHex : 0;
    const baseInt = typeof mat.userData?.baseEmInt === 'number' ? mat.userData.baseEmInt : 0;
    if (emissiveHex != null && emMix > 0.005) {
      if (isGlow) {
        mat.emissive.setHex(baseHex).lerp(_fadeCol.setHex(emissiveHex), Math.min(1, emMix * 0.65));
        mat.emissiveIntensity = Math.max(baseInt, 1.5) + emMix * 1.45;
      } else {
        mat.emissive.setHex(baseHex).lerp(_fadeCol.setHex(emissiveHex), emMix);
        mat.emissiveIntensity = baseInt + emMix * 1.45;
      }
    } else {
      mat.emissive.setHex(baseHex);
      mat.emissiveIntensity = baseInt;
    }
  }
}

export function applyMonsterVisualFade(
  root: THREE.Object3D,
  opacityMul: number,
  emissiveHex?: number,
  emissiveBoost = 0,
  cachedMats?: MonsterFadeMatEntry[]
): void {
  const op = Math.max(0, Math.min(1, opacityMul));
  const emMix = Math.max(0, Math.min(1, emissiveBoost));

  if (cachedMats) {
    for (let i = 0; i < cachedMats.length; i++) {
      const e = cachedMats[i];
      applySingleMaterialFade(e.mat, e.isShadow, Boolean(e.isGlow), op, emissiveHex, emMix);
    }
    return;
  }

  root.traverse((ch) => {
    const mesh = ch as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const isShadow = Boolean(mesh.userData?.noHit);
    if (Array.isArray(mesh.material)) {
      for (let i = 0; i < mesh.material.length; i++) {
        applySingleMaterialFade(mesh.material[i], isShadow, false, op, emissiveHex, emMix);
      }
    } else {
      applySingleMaterialFade(mesh.material, isShadow, false, op, emissiveHex, emMix);
    }
  });
}

export function resetMonsterVisualFade(
  root: THREE.Object3D,
  cachedMats?: MonsterFadeMatEntry[]
): void {
  applyMonsterVisualFade(root, 1, undefined, 0, cachedMats);
}

/**
 * Shared spawn intro curve (scale 0.24 -> 1.0, rise -0.14 -> 0, glow opacity 0.16 -> 1.0).
 * Zero allocations; reuses module scratch return object.
 */
export function evalMonsterSpawnIntro(
  root: THREE.Object3D,
  accentHex: number,
  tRemaining: number,
  dur: number,
  cachedMats?: MonsterFadeMatEntry[]
): MonsterSpawnIntroState {
  const safeDur = Math.max(0.1, dur || 0.52);
  const u = Math.max(0, Math.min(1, 1 - tRemaining / safeDur));
  const ease = u * u * (3 - 2 * u);
  _introOut.scaleMul = lerp(0.24, 1.0, ease);
  _introOut.liftY = -0.14 * (1 - ease);
  applyMonsterVisualFade(
    root,
    lerp(0.16, 1.0, Math.min(1, u * 1.25)),
    accentHex,
    0.45 * (1 - ease),
    cachedMats
  );
  return _introOut;
}

/**
 * Shared monster vanish animation (float upward, spiral spin, arcane purple glow dissolve).
 */
export function applyMonsterVanishStep(
  mesh: THREE.Object3D,
  x: number,
  surfaceY: number,
  z: number,
  startYaw: number,
  baseScale: number,
  uRaw: number,
  cachedMats?: MonsterFadeMatEntry[],
  opts?: MonsterVanishAnimOpts
): void {
  const u = Math.max(0, Math.min(1, uRaw));
  const ease = u * u * (3 - 2 * u);
  const lift = opts?.lift ?? 0.34;
  const minScale = opts?.minScale ?? 0.18;
  const yawSpin = opts?.totalYawSpin ?? 1.65;
  const glowHex = opts?.glowHex ?? 0xc4b5fd;
  const emBoost = opts?.emBoost ?? 0.35;
  const fadePow = opts?.fadePow ?? 1.0;

  mesh.visible = u < 0.99;
  mesh.position.set(x, surfaceY + ease * lift, z);
  mesh.rotation.set(
    (opts?.tiltXStart ?? 0) * (1 - ease),
    startYaw + ease * yawSpin,
    0
  );
  mesh.scale.setScalar(baseScale * Math.max(minScale, 1 - ease * (1 - minScale)));

  const op = fadePow !== 1 ? Math.pow(Math.max(0, 1 - u), fadePow) : 1 - u;
  applyMonsterVisualFade(mesh, op, glowHex, (1 - ease) * emBoost, cachedMats);
}

/**
 * Shared monster slain collapse + flash peak + knockback + shatter dissolve animation.
 */
export function applyMonsterSlainStep(
  mesh: THREE.Object3D,
  x: number,
  surfaceY: number,
  z: number,
  startYaw: number,
  hitYaw: number,
  baseScale: number,
  accentHex: number,
  uRaw: number,
  cachedMats?: MonsterFadeMatEntry[],
  opts?: MonsterSlainAnimOpts
): void {
  const u = Math.max(0, Math.min(1, uRaw));
  const collapseEase = 1 - Math.pow(1 - u, 2.5);
  const dissolveFrac = u < 0.2 ? 0 : (u - 0.2) / 0.8;
  const flashPeak = u < 0.18 ? 1 - u / 0.18 : 0;
  const kbEase = 1 - Math.pow(1 - Math.min(1, u / 0.45), 2.2);
  const kbDist = opts?.kbDist ?? 0.24;

  const sxz =
    baseScale *
    (u < 0.14 ? 1 + 0.14 * (u / 0.14) : lerp(1.14, 0.35, dissolveFrac));
  const sy =
    baseScale *
    (u < 0.14 ? 1 + 0.08 * (u / 0.14) : lerp(1.08, 0.14, Math.pow(dissolveFrac, 0.8)));

  let yPos = surfaceY + Math.sin(u * Math.PI) * (opts?.hopPeak ?? 0.14) * (1 - u);
  if (opts?.hopStyle === 'tower') {
    const hover = opts.towerHoverY ?? 0;
    yPos = surfaceY + Math.max(0.02, hover * (1 - collapseEase * 0.85));
  } else if (opts?.hopStyle === 'abyss') {
    yPos = surfaceY + (u < 0.18 ? Math.sin((u / 0.18) * Math.PI) * 0.18 : -(u - 0.18) * 0.14);
  }

  const yawOut = opts?.wobbleYaw
    ? startYaw + Math.sin(u * 10) * 0.12 * (1 - u)
    : mesh.rotation.y;

  mesh.visible = u < 0.99;
  mesh.position.set(
    x + Math.sin(hitYaw) * kbDist * kbEase,
    yPos,
    z + Math.cos(hitYaw) * kbDist * kbEase
  );
  mesh.rotation.set(
    lerp(opts?.tiltXStart ?? 0, opts?.tiltXEnd ?? -0.68, collapseEase),
    yawOut,
    lerp(opts?.tiltZStart ?? 0, opts?.tiltZEnd ?? 0.34, collapseEase)
  );
  mesh.scale.set(sxz, sy, sxz);

  applyMonsterVisualFade(
    mesh,
    u < 0.16 ? 1 : Math.pow(Math.max(0, 1 - dissolveFrac), 1.4),
    flashPeak > 0.05 ? 0xfff4d0 : accentHex,
    flashPeak > 0.05 ? 0.85 * flashPeak : 0.42 * (1 - u),
    cachedMats
  );
}
