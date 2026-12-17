import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { applyTwoHandShowcaseStance } from './armPose';
import { discipleLookKey, ensureDiscipleLook } from './appearance';
import {
  GEAR_RARITY_COLOR,
  getDefaultWeaponAnimGroup,
  getDefaultWeaponStyle,
  getWeaponDef,
} from './gear';
import {
  dimColor,
  disposeNonSharedSubtree,
  gCone,
  gCyl,
  gIco,
  gLowPolyHead,
  gOcta,
  gTaperedBox,
  gTorus,
  grp,
  mkMesh,
} from './materials';
import {
  GEAR_VISUAL_PALETTE,
  buildVillagerMesh,
  buildWeaponPreviewGroup,
  dressAvatar,
  getLineageOutfitTheme,
} from './models/characters';
import {
  getActiveCharSkin,
  getActiveWeaponSkin,
  getCharSkinDef,
  getWeaponSkinDef,
} from './skins';
import type {
  AvatarRig,
  DiscipleData,
  DiscipleLook,
  EquippedSlotVisual,
  GearItem,
  GearSlot,
  SectSkinState,
  VillagerEntity,
} from '../types/game';

const STUDIO_SIZE = 128;
const FULL_BODY_W = 280;
const FULL_BODY_H = 272;
const MAX_CACHE_ENTRIES = 900;
const FRAME_BUDGET_MS = 10;

interface StudioContext {
  canvas: HTMLCanvasElement;
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  subjectSlot: THREE.Group;
  rimLight: THREE.DirectionalLight;
  envRT: THREE.WebGLRenderTarget | null;
}

export interface PortraitRenderTask {
  key: string;
  cached: string | null;
  render: () => string | null;
}

interface QueuedRenderItem {
  task: PortraitRenderTask;
  priority: number;
}

let studioCtx: StudioContext | null = null;
let studioFailed = false;
let isSoftwareGl = false;
let cachedMimeType: 'image/webp' | 'image/png' | null = null;
const renderCache = new Map<string, string>();
let activePortraitSkins: SectSkinState | null = null;

const pendingListeners = new Map<string, Set<(url: string | null) => void>>();
const queuedKeys = new Set<string>();
const renderQueue: QueuedRenderItem[] = [];
let queueRafId = 0;
let queueTimerId = 0;

function getSnapshotMimeType(): 'image/webp' | 'image/png' {
  if (cachedMimeType) return cachedMimeType;
  if (typeof document !== 'undefined') {
    try {
      const test = document.createElement('canvas');
      test.width = 2;
      test.height = 2;
      const url = test.toDataURL('image/webp', 0.9);
      if (url.startsWith('data:image/webp')) {
        cachedMimeType = 'image/webp';
        return cachedMimeType;
      }
    } catch {
      // Fallback to PNG
    }
  }
  cachedMimeType = 'image/png';
  return cachedMimeType;
}

function clearSubjectSlot(slot: THREE.Group): void {
  disposeNonSharedSubtree(slot);
  slot.clear();
}

function disposeStudioContext(ctx: StudioContext | null): void {
  if (!ctx) return;
  try {
    clearSubjectSlot(ctx.subjectSlot);
  } catch {
    // ignore
  }
  try {
    ctx.envRT?.dispose();
  } catch {
    // ignore
  }
  try {
    ctx.renderer.dispose();
  } catch {
    // ignore
  }
}

export function setActivePortraitSkins(skins?: SectSkinState | null): void {
  activePortraitSkins = skins ?? null;
}

export function getActivePortraitSkins(): SectSkinState | null {
  return activePortraitSkins;
}

const TMP_BOX = new THREE.Box3();
const TMP_CENTER = new THREE.Vector3();
const TMP_SIZE = new THREE.Vector3();

function rememberCache(key: string, url: string): string {
  if (renderCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = renderCache.keys().next().value;
    if (oldestKey !== undefined) renderCache.delete(oldestKey);
  }
  renderCache.set(key, url);
  return url;
}

function scheduleQueueFlush(): void {
  if (queueRafId || queueTimerId) return;
  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function' && !document.hidden) {
    queueRafId = window.requestAnimationFrame(() => {
      queueRafId = 0;
      flushRenderQueue();
    });
  } else {
    queueTimerId = setTimeout(() => {
      queueTimerId = 0;
      flushRenderQueue();
    }, 16) as unknown as number;
  }
}

function flushRenderQueue(): void {
  if (renderQueue.length === 0) return;

  if (studioFailed) {
    while (renderQueue.length > 0) {
      const item = renderQueue.shift()!;
      queuedKeys.delete(item.task.key);
      const listeners = pendingListeners.get(item.task.key);
      if (listeners) {
        listeners.forEach((cb) => cb(null));
        pendingListeners.delete(item.task.key);
      }
    }
    return;
  }

  const startMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const maxPerFrame = isSoftwareGl ? 1 : 3;
  let rendered = 0;

  while (renderQueue.length > 0 && rendered < maxPerFrame) {
    if (rendered > 0) {
      const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startMs;
      if (elapsed >= FRAME_BUDGET_MS) break;
    }

    const item = renderQueue.shift()!;
    const key = item.task.key;
    queuedKeys.delete(key);

    const listeners = pendingListeners.get(key);
    if (!listeners || listeners.size === 0) {
      pendingListeners.delete(key);
      continue;
    }

    let url = renderCache.get(key) ?? null;
    if (!url) {
      url = item.task.render();
      if (url) rendered++;
    }

    pendingListeners.delete(key);
    listeners.forEach((cb) => cb(url));

    // High-priority fullBody hero renders take most of a frame, yield immediately
    if (item.priority >= 8 && rendered >= 1) break;
  }

  if (renderQueue.length > 0) {
    scheduleQueueFlush();
  }
}

export function enqueuePortraitTask(
  task: PortraitRenderTask,
  onReady: (url: string | null) => void,
  priority = 1
): () => void {
  const hit = renderCache.get(task.key);
  if (hit) {
    onReady(hit);
    return () => {};
  }

  let set = pendingListeners.get(task.key);
  if (!set) {
    set = new Set();
    pendingListeners.set(task.key, set);
  }
  set.add(onReady);

  if (!queuedKeys.has(task.key)) {
    queuedKeys.add(task.key);
    const entry: QueuedRenderItem = { task, priority };
    const idx = renderQueue.findIndex((it) => it.priority < priority);
    if (idx === -1) renderQueue.push(entry);
    else renderQueue.splice(idx, 0, entry);
    scheduleQueueFlush();
  }

  return () => {
    const cur = pendingListeners.get(task.key);
    if (!cur) return;
    cur.delete(onReady);
    if (cur.size === 0) {
      pendingListeners.delete(task.key);
    }
  };
}

export function setupStudioLighting(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer
): {
  rimLight: THREE.DirectionalLight;
  envTexture: THREE.Texture | null;
  envRT: THREE.WebGLRenderTarget | null;
} {
  let envRT: THREE.WebGLRenderTarget | null = null;
  let envTexture: THREE.Texture | null = null;
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    envTexture = envRT.texture;
    scene.environment = envTexture;
    pmrem.dispose();
  } catch {
    // Fallback to direct 3-point lights if PMREM fails in restricted software WebGL
  }

  const hemi = new THREE.HemisphereLight(0xffffff, 0x62a092, 1.24);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.85);
  keyLight.position.set(1.55, 2.35, 2.75);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xc4f7ee, 0.98);
  fillLight.position.set(-2.0, 1.15, 1.8);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0x7af5dc, 1.08);
  rimLight.position.set(0.25, 1.85, -2.45);
  scene.add(rimLight);

  return { rimLight, envTexture, envRT };
}

function getStudio(): StudioContext | null {
  if (studioFailed) return null;
  if (studioCtx) {
    if (!studioCtx.renderer.getContext().isContextLost()) {
      return studioCtx;
    }
    disposeStudioContext(studioCtx);
    studioCtx = null;
  }
  if (typeof document === 'undefined') return null;

  try {
    const canvas = document.createElement('canvas');
    canvas.width = STUDIO_SIZE;
    canvas.height = STUDIO_SIZE;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      disposeStudioContext(studioCtx);
      studioCtx = null;
    });

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'default',
    });
    renderer.setPixelRatio(1);
    renderer.setSize(STUDIO_SIZE, STUDIO_SIZE, false);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;

    try {
      const gl = renderer.getContext();
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        const str = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
        if (/swiftshader|llvmpipe|software/i.test(str)) {
          isSoftwareGl = true;
        }
      }
    } catch {
      // ignore
    }

    const scene = new THREE.Scene();
    const { rimLight, envRT } = setupStudioLighting(scene, renderer);

    const subjectSlot = new THREE.Group();
    scene.add(subjectSlot);

    const camera = new THREE.PerspectiveCamera(30, 1, 0.04, 30);

    studioCtx = { canvas, renderer, scene, camera, subjectSlot, rimLight, envRT };
    return studioCtx;
  } catch {
    studioFailed = true;
    return null;
  }
}

function captureSnapshot(
  rimHex = 0xffcf70,
  camPos: [number, number, number],
  lookAt: [number, number, number],
  width = STUDIO_SIZE,
  height = STUDIO_SIZE
): string | null {
  const studio = getStudio();
  if (!studio) return null;

  try {
    if (studio.canvas.width !== width || studio.canvas.height !== height) {
      studio.canvas.width = width;
      studio.canvas.height = height;
      studio.renderer.setSize(width, height, false);
      studio.camera.aspect = width / height;
      studio.camera.updateProjectionMatrix();
    }
    studio.rimLight.color.setHex(rimHex);
    studio.camera.position.set(camPos[0], camPos[1], camPos[2]);
    studio.camera.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    studio.camera.updateMatrixWorld(true);
    studio.renderer.clear(true, true, true);
    studio.renderer.render(studio.scene, studio.camera);
    if (studio.renderer.getContext().isContextLost()) {
      disposeStudioContext(studioCtx);
      studioCtx = null;
      return null;
    }
    const mime = getSnapshotMimeType();
    const dataUrl =
      mime === 'image/webp'
        ? studio.canvas.toDataURL('image/webp', 0.92)
        : studio.canvas.toDataURL('image/png');
    clearSubjectSlot(studio.subjectSlot);
    return dataUrl;
  } catch {
    clearSubjectSlot(studio.subjectSlot);
    return null;
  }
}

function deterministicGender(name?: string): number {
  if (!name) return 0;
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % 2;
}

export function resolveDiscipleGender(d: DiscipleData, vsIdx?: number): 0 | 1 {
  const raw = d.g ?? (vsIdx != null && vsIdx >= 0 ? vsIdx % 2 : deterministicGender(d.name));
  return raw ? 1 : 0;
}

function hexStringToNumber(hex: string | undefined, fallback: number): number {
  if (!hex || !hex.startsWith('#')) return fallback;
  const parsed = Number.parseInt(hex.slice(1), 16);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function slotVisKey(it?: GearItem | null): string {
  return it ? `${it.rarity}:${it.fxColor ?? ''}:${it.style ?? ''}` : '-';
}

function toSlotVisual(it?: GearItem | null): EquippedSlotVisual | undefined {
  return it ? { rarity: it.rarity, fxColor: it.fxColor } : undefined;
}

export function resolveDisciplePortrait(
  d: DiscipleData,
  vsIdx?: number,
  skinOverride?: { charSkinId?: string; weaponSkinId?: string }
): PortraitRenderTask {
  const gender = d.g ?? (vsIdx != null && vsIdx >= 0 ? vsIdx % 2 : deterministicGender(d.name));
  const tier = Math.min(4, Math.max(0, d.t || 0));
  const charSkin =
    d.ln >= 0
      ? skinOverride?.charSkinId
        ? getCharSkinDef(skinOverride.charSkinId)
        : getActiveCharSkin(activePortraitSkins, d.ln)
      : undefined;
  const rawWpnSkin =
    d.ln >= 0
      ? skinOverride?.weaponSkinId
        ? getWeaponSkinDef(skinOverride.weaponSkinId)
        : getActiveWeaponSkin(activePortraitSkins, d.ln)
      : undefined;
  const wpnSkin =
    rawWpnSkin && (skinOverride?.weaponSkinId || rawWpnSkin.rarity > 0 || !d.eq?.weapon?.style)
      ? rawWpnSkin
      : undefined;

  const wStyle = wpnSkin?.style ?? d.eq?.weapon?.style ?? '';
  const wPlus = wpnSkin
    ? Math.max(d.eq?.weapon?.rarity ?? 0, wpnSkin.rarity)
    : d.eq?.weapon
    ? d.eq.weapon.rarity
    : 0;
  const wFx = wpnSkin ? wpnSkin.fxColor ?? d.eq?.weapon?.fxColor : d.eq?.weapon?.fxColor;
  const eqSig = [
    slotVisKey(d.eq?.weapon),
    slotVisKey(d.eq?.helm),
    slotVisKey(d.eq?.armor),
    slotVisKey(d.eq?.boots),
    slotVisKey(d.eq?.bracelet),
  ].join('|');
  const look = ensureDiscipleLook(d, vsIdx ?? 0);
  const lkSig = discipleLookKey(look);
  const key = `d11|g=${gender}|t=${tier}|ln=${d.ln}|lk=${lkSig}|cs=${charSkin?.id ?? ''}|ws=${wpnSkin?.id ?? ''}|eq=${eqSig}`;

  return {
    key,
    cached: renderCache.get(key) ?? null,
    render: () => {
      const hit = renderCache.get(key);
      if (hit) return hit;

      const studio = getStudio();
      if (!studio) return null;

      const rig: AvatarRig = {
        g: gender,
        w: tier,
        a: tier,
        ln: d.ln,
        look,
        charSkinId: charSkin?.id,
        wStyle: wStyle || undefined,
        wFxColor: wFx,
        plus: wPlus,
        eqHelm: toSlotVisual(d.eq?.helm),
        eqArmor: toSlotVisual(d.eq?.armor),
        eqBoots: toSlotVisual(d.eq?.boots),
        eqBracelet: toSlotVisual(d.eq?.bracelet),
        grp: new THREE.Group(),
        leg: [],
        arm: [],
        hp: 1,
      };

      dressAvatar(rig);
      if (rig.blob) rig.blob.visible = false;
      if (rig.ring) rig.ring.visible = false;
      if (rig.arm[1]) rig.arm[1].rotation.set(-0.58, 0, 0.24);
      if (rig.arm[0]) rig.arm[0].rotation.set(-0.16, 0, -0.16);

      clearSubjectSlot(studio.subjectSlot);
      studio.subjectSlot.add(rig.grp);
      rig.grp.updateMatrixWorld(true);

      const rimHex =
        charSkin?.haloCol ??
        (d.ln >= 0
          ? [0x60d8ff, 0xffaa44, 0xc878ff, 0x60f0a0, 0xffe066, 0xf59e0b, 0xff7838, 0x38c8ff, 0xffb444, 0xb682ff, 0xffa040, 0xc864ff, 0x34e86a][d.ln] ?? 0xffcf70
          : [0xd8c8a8, 0x5ae07a, 0x4ab0ff, 0xc97aff, 0xffd23a][tier] ?? 0xffcf70);

      const isAscended = tier >= 4 || (charSkin?.rarity ?? 0) >= 3;
      const hScale = look.heightScale || 1;
      const bScale = Math.max(1, look.buildScale);
      const targetY = (isAscended ? 1.2 : 1.16) * hScale;
      const camPos: [number, number, number] = isAscended
        ? [0.34, 1.28 * hScale, 1.22 * bScale]
        : [0.31, 1.22 * hScale, 1.04 * bScale];

      const url = captureSnapshot(rimHex, camPos, [0, targetY, 0]);
      return url ? rememberCache(key, url) : null;
    },
  };
}

export function getDisciplePortraitUrl(
  d: DiscipleData,
  vsIdx?: number,
  skinOverride?: { charSkinId?: string; weaponSkinId?: string }
): string | null {
  return resolveDisciplePortrait(d, vsIdx, skinOverride).render();
}

const NEUTRAL_PREVIEW_LOOK: DiscipleLook = {
  skinIdx: 1,
  hairStyle: 0,
  hairColorIdx: 0,
  eyeColorIdx: 0,
  browStyle: 0,
  faceStyle: 0,
  faceMark: 0,
  heightCm: 170,
  weightKg: 62,
  heightScale: 1,
  buildScale: 1,
};

export function makeSkinSynthDisciple(opts: {
  ln: number;
  gender?: number;
  tier?: number;
}): DiscipleData {
  return {
    name: `ln_${opts.ln}`,
    lv: 20,
    ex: 0,
    t: opts.tier ?? 2,
    ln: opts.ln,
    s: [100, 10, 10, 10, 10, 10],
    hp: 100,
    st: 'home',
    isl: 0,
    g: opts.gender ?? 0,
    look: NEUTRAL_PREVIEW_LOOK,
  };
}

export function resolveSkinPreviewPortrait(opts: {
  ln: number;
  charSkinId?: string;
  weaponSkinId?: string;
  gender?: number;
  tier?: number;
}): PortraitRenderTask {
  return resolveDisciplePortrait(makeSkinSynthDisciple(opts), undefined, {
    charSkinId: opts.charSkinId,
    weaponSkinId: opts.weaponSkinId,
  });
}

export function getSkinPreviewPortraitUrl(opts: {
  ln: number;
  charSkinId?: string;
  weaponSkinId?: string;
  gender?: number;
  tier?: number;
}): string | null {
  return resolveSkinPreviewPortrait(opts).render();
}

export interface FullBodyBounds {
  minY: number;
  heightY: number;
  maxHalfX: number;
  maxHalfZ: number;
}

export interface FullBodyRigBundle {
  rig: AvatarRig;
  rimHex: number;
  bounds: FullBodyBounds;
}

export function createFullBodyPreviewRig(
  d: DiscipleData,
  vsIdx?: number,
  skinOverride?: { charSkinId?: string; weaponSkinId?: string }
): FullBodyRigBundle {
  const gender = d.g ?? (vsIdx != null && vsIdx >= 0 ? vsIdx % 2 : deterministicGender(d.name));
  const tier = Math.min(4, Math.max(0, d.t || 0));
  const charSkin =
    d.ln >= 0
      ? skinOverride?.charSkinId
        ? getCharSkinDef(skinOverride.charSkinId)
        : getActiveCharSkin(activePortraitSkins, d.ln)
      : undefined;
  const rawWpnSkin =
    d.ln >= 0
      ? skinOverride?.weaponSkinId
        ? getWeaponSkinDef(skinOverride.weaponSkinId)
        : getActiveWeaponSkin(activePortraitSkins, d.ln)
      : undefined;
  const wpnSkin =
    rawWpnSkin && (skinOverride?.weaponSkinId || rawWpnSkin.rarity > 0 || !d.eq?.weapon?.style)
      ? rawWpnSkin
      : undefined;

  const wStyle = wpnSkin?.style ?? d.eq?.weapon?.style ?? '';
  const wPlus = wpnSkin
    ? Math.max(d.eq?.weapon?.rarity ?? 0, wpnSkin.rarity)
    : d.eq?.weapon
    ? d.eq.weapon.rarity
    : 0;
  const wFx = wpnSkin ? wpnSkin.fxColor ?? d.eq?.weapon?.fxColor : d.eq?.weapon?.fxColor;

  const look = ensureDiscipleLook(d, vsIdx ?? 0);
  const rig: AvatarRig = {
    g: gender,
    w: tier,
    a: tier,
    ln: d.ln,
    look,
    charSkinId: charSkin?.id,
    wStyle: wStyle || undefined,
    wFxColor: wFx,
    plus: wPlus,
    eqHelm: toSlotVisual(d.eq?.helm),
    eqArmor: toSlotVisual(d.eq?.armor),
    eqBoots: toSlotVisual(d.eq?.boots),
    eqBracelet: toSlotVisual(d.eq?.bracelet),
    grp: new THREE.Group(),
    leg: [],
    arm: [],
    hp: 1,
  };

  dressAvatar(rig);

  if (rig.blob) rig.blob.visible = false;
  if (rig.ring) rig.ring.visible = false;

  const resolvedStyle = wStyle || getDefaultWeaponStyle(d.ln);
  const animGroup = getWeaponDef(resolvedStyle)?.animGroup ?? getDefaultWeaponAnimGroup(d.ln);

  if (!applyTwoHandShowcaseStance(rig, resolvedStyle, animGroup)) {
    if (rig.arm[0]) {
      rig.arm[0].rotation.set(rig.swL ? -0.48 : -0.08, rig.swL ? 0.08 : 0, rig.swL ? -0.22 : -0.18);
      if (rig.swL) rig.swL.rotation.set(0, 0, 0);
    }
    if (rig.arm[1]) {
      rig.arm[1].rotation.set(
        animGroup === 'gauntlet' ? -0.62 : animGroup === 'shield' ? -0.52 : -0.48,
        0,
        0.22
      );
      if (rig.sw) {
        if (
          resolvedStyle === 'gauntlet_iron' ||
          resolvedStyle === 'gauntlet_nano' ||
          resolvedStyle === 'fist_titan' ||
          resolvedStyle === 'fist_jade_crag' ||
          resolvedStyle === 'gauntlet_gamma' ||
          resolvedStyle === 'knuckle_dragon_titan' ||
          resolvedStyle === 'claw_tiger' ||
          resolvedStyle === 'chakram_star'
        ) {
          rig.sw.rotation.set(0, 0, 0);
        } else if (resolvedStyle === 'shield_xianxia' || resolvedStyle === 'shield_captain') {
          rig.sw.rotation.set(0.34, 0.26, -0.32);
        } else if (
          resolvedStyle === 'bow_runic' ||
          resolvedStyle === 'crossbow_dragon' ||
          resolvedStyle === 'cannon_repeater'
        ) {
          rig.sw.rotation.set(0.36, 0.04, -0.24);
        } else if (
          resolvedStyle === 'launcher_rust' ||
          resolvedStyle === 'launcher_gatling' ||
          resolvedStyle === 'launcher_mortar'
        ) {
          rig.sw.rotation.set(0.36, 0.22, -0.32);
        } else if (resolvedStyle === 'bot_clockwork' || resolvedStyle === 'bot_scrap') {
          rig.sw.rotation.set(0.58, 0.16, -0.4);
        } else if (
          resolvedStyle === 'halberd_sky' ||
          resolvedStyle === 'spear_azure' ||
          resolvedStyle === 'staff_lotus' ||
          resolvedStyle === 'scepter_loki' ||
          resolvedStyle === 'trident_abyss'
        ) {
          rig.sw.rotation.set(0.84, 0.16, -0.46);
        } else if (
          resolvedStyle === 'hammer_thor' ||
          resolvedStyle === 'hammer_monolith' ||
          resolvedStyle === 'axe_titan' ||
          resolvedStyle === 'axe_colossus_jade' ||
          resolvedStyle === 'steward_mallet' ||
          resolvedStyle === 'hammer_earth_anvil' ||
          resolvedStyle === 'hammer_jade_chisel'
        ) {
          rig.sw.rotation.set(0.86, 0.18, -0.46);
        } else if (resolvedStyle === 'gourd_jade' || resolvedStyle === 'censer_lotus') {
          rig.sw.rotation.set(0.7, 0.14, -0.42);
        } else if (
          resolvedStyle === 'fan_phoenix' ||
          resolvedStyle === 'scroll_alchemy' ||
          resolvedStyle === 'compass_bagua' ||
          resolvedStyle === 'bell_spirit' ||
          resolvedStyle === 'whisk_daoist' ||
          resolvedStyle === 'wand_elder' ||
          resolvedStyle === 'wand_life'
        ) {
          rig.sw.rotation.set(0.84, 0.18, -0.5);
        } else {
          rig.sw.rotation.set(0.86, 0.16, -0.5);
        }
      }
    }
  }

  let minY = Infinity;
  let maxY = -Infinity;
  let maxHalfX = 0.3;
  let maxHalfZ = 0.3;
  for (const sampleDeg of [0, 90]) {
    rig.grp.rotation.y = THREE.MathUtils.degToRad(sampleDeg);
    rig.grp.updateMatrixWorld(true);
    TMP_BOX.setFromObject(rig.grp);
    if (TMP_BOX.min.y < minY) minY = TMP_BOX.min.y;
    if (TMP_BOX.max.y > maxY) maxY = TMP_BOX.max.y;
    maxHalfX = Math.max(maxHalfX, Math.abs(TMP_BOX.min.x), Math.abs(TMP_BOX.max.x));
    maxHalfZ = Math.max(maxHalfZ, Math.abs(TMP_BOX.min.z), Math.abs(TMP_BOX.max.z));
  }
  rig.grp.rotation.y = 0;

  if (!Number.isFinite(minY) || !Number.isFinite(maxY)) {
    minY = 0;
    maxY = 1.6;
  }
  const heightY = Math.max(0.4, maxY - minY);

  const rimHex =
    charSkin?.haloCol ??
    (d.ln >= 0
      ? [0x60d8ff, 0xffaa44, 0xc878ff, 0x60f0a0, 0xffe066, 0xf59e0b, 0xff7838, 0x38c8ff, 0xffb444, 0xb682ff, 0xffa040, 0xc864ff, 0x34e86a][d.ln] ?? 0xffcf70
      : [0xd8c8a8, 0x5ae07a, 0x4ab0ff, 0xc97aff, 0xffd23a][tier] ?? 0xffcf70);

  return {
    rig,
    rimHex,
    bounds: { minY, heightY, maxHalfX, maxHalfZ },
  };
}

export function computeBottomAnchoredFraming(
  bounds: FullBodyBounds,
  aspect: number
): { dist: number; lookY: number; tanHalfFov: number } {
  const safeAspect = Math.max(0.35, aspect);
  const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(15));
  const BASE_MIN_Y = -0.22;
  const BASE_V_CENTER = 1.12;
  const maxY = bounds.minY + bounds.heightY;
  const neededSpan = maxY - BASE_MIN_Y + 0.14;
  const vByHeight = neededSpan > BASE_V_CENTER * 2 ? neededSpan * 0.5 : BASE_V_CENTER;
  const vByWidth = bounds.maxHalfX > safeAspect * 1.04 ? (bounds.maxHalfX * 0.94) / safeAspect : BASE_V_CENTER;
  const vNeeded = Math.max(BASE_V_CENTER, vByHeight, vByWidth);
  const dist = vNeeded / tanHalfFov;
  const lookY = BASE_MIN_Y + vNeeded;
  return { dist, lookY, tanHalfFov };
}

export function resolveDiscipleFullBody(
  d: DiscipleData,
  vsIdx?: number,
  skinOverride?: { charSkinId?: string; weaponSkinId?: string; yawDeg?: number }
): PortraitRenderTask {
  const gender = d.g ?? (vsIdx != null && vsIdx >= 0 ? vsIdx % 2 : deterministicGender(d.name));
  const tier = Math.min(4, Math.max(0, d.t || 0));
  const rawYaw = skinOverride?.yawDeg ?? 18;
  const yawDeg = ((Math.round(rawYaw) % 360) + 360) % 360;
  const charSkin =
    d.ln >= 0
      ? skinOverride?.charSkinId
        ? getCharSkinDef(skinOverride.charSkinId)
        : getActiveCharSkin(activePortraitSkins, d.ln)
      : undefined;
  const rawWpnSkin =
    d.ln >= 0
      ? skinOverride?.weaponSkinId
        ? getWeaponSkinDef(skinOverride.weaponSkinId)
        : getActiveWeaponSkin(activePortraitSkins, d.ln)
      : undefined;
  const wpnSkin =
    rawWpnSkin && (skinOverride?.weaponSkinId || rawWpnSkin.rarity > 0 || !d.eq?.weapon?.style)
      ? rawWpnSkin
      : undefined;

  const eqSig = [
    slotVisKey(d.eq?.weapon),
    slotVisKey(d.eq?.helm),
    slotVisKey(d.eq?.armor),
    slotVisKey(d.eq?.boots),
    slotVisKey(d.eq?.bracelet),
  ].join('|');
  const lkSig = discipleLookKey(ensureDiscipleLook(d, vsIdx ?? 0));
  const key = `fb22|g=${gender}|t=${tier}|ln=${d.ln}|lk=${lkSig}|cs=${charSkin?.id ?? ''}|ws=${wpnSkin?.id ?? ''}|eq=${eqSig}|y=${yawDeg}`;

  return {
    key,
    cached: renderCache.get(key) ?? null,
    render: () => {
      const hit = renderCache.get(key);
      if (hit) return hit;

      const studio = getStudio();
      if (!studio) return null;

      const { rig, rimHex, bounds } = createFullBodyPreviewRig(d, vsIdx, skinOverride);
      rig.grp.rotation.y = THREE.MathUtils.degToRad(yawDeg);

      clearSubjectSlot(studio.subjectSlot);
      studio.subjectSlot.add(rig.grp);
      rig.grp.updateMatrixWorld(true);

      const { dist, lookY } = computeBottomAnchoredFraming(bounds, FULL_BODY_W / FULL_BODY_H);
      const camPos: [number, number, number] = [0, lookY, dist];

      const url = captureSnapshot(rimHex, camPos, [0, lookY, 0], FULL_BODY_W, FULL_BODY_H);
      return url ? rememberCache(key, url) : null;
    },
  };
}

export function getDiscipleFullBodyUrl(
  d: DiscipleData,
  vsIdx?: number,
  skinOverride?: { charSkinId?: string; weaponSkinId?: string; yawDeg?: number }
): string | null {
  return resolveDiscipleFullBody(d, vsIdx, skinOverride).render();
}

export function resolveSkinFullBodyPreview(opts: {
  ln: number;
  charSkinId?: string;
  weaponSkinId?: string;
  gender?: number;
  tier?: number;
  yawDeg?: number;
}): PortraitRenderTask {
  return resolveDiscipleFullBody(makeSkinSynthDisciple(opts), undefined, {
    charSkinId: opts.charSkinId,
    weaponSkinId: opts.weaponSkinId,
    yawDeg: opts.yawDeg,
  });
}

export function getSkinFullBodyPreviewUrl(opts: {
  ln: number;
  charSkinId?: string;
  weaponSkinId?: string;
  gender?: number;
  tier?: number;
  yawDeg?: number;
}): string | null {
  return resolveSkinFullBodyPreview(opts).render();
}

export function resolveVillagerPortrait(v: VillagerEntity, villagerIdx = 0): PortraitRenderTask {
  const p = v.profile;
  const spec = v.wStats?.specialty || 'novice';
  const key = p
    ? `v8|wk=${v.wk}|sp=${spec}|g=${p.gender}|a=${p.age}|hs=${p.hairStyle}|hc=${p.hairColorIdx}|sk=${p.skinIdx}|ec=${p.eyeColorIdx ?? 0}|hc2=${p.heightCm ?? 0}|wk2=${p.weightKg ?? 0}|bs=${Math.round((p.bustScale ?? 1) * 100)}|cl=${p.clothIdx}|pa=${p.pantsIdx}|ha=${p.hatColorIdx}|ap=${p.hasApron ? 1 : 0}|bd=${p.hasBeard ? 1 : 0}|skt=${p.hasSkirt ? 1 : 0}`
    : `v8|wk=${v.wk}|sp=${spec}|idx=${villagerIdx}`;

  return {
    key,
    cached: renderCache.get(key) ?? null,
    render: () => {
      const hit = renderCache.get(key);
      if (hit) return hit;

      const studio = getStudio();
      if (!studio) return null;

      const { g } = buildVillagerMesh(v.wk, villagerIdx, spec, v.profile);
      g.traverse((obj) => {
        if (obj.userData?.noHit) obj.visible = false;
      });

      clearSubjectSlot(studio.subjectSlot);
      studio.subjectSlot.add(g);
      g.updateMatrixWorld(true);

      TMP_BOX.setFromObject(g);
      TMP_BOX.getCenter(TMP_CENTER);
      TMP_BOX.getSize(TMP_SIZE);

      const targetY = TMP_BOX.min.y + TMP_SIZE.y * 0.72;
      const halfSpan = Math.max(TMP_SIZE.y * 0.31, TMP_SIZE.x * 0.5, 0.14);
      const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(15));
      const dist = halfSpan / tanHalfFov + TMP_SIZE.z * 0.35;

      const camPos: [number, number, number] = [
        TMP_CENTER.x + dist * 0.28,
        targetY + TMP_SIZE.y * 0.06,
        TMP_CENTER.z + dist * 0.96,
      ];

      const url = captureSnapshot(0xffd088, camPos, [TMP_CENTER.x, targetY, TMP_CENTER.z]);
      return url ? rememberCache(key, url) : null;
    },
  };
}

export function getVillagerPortraitUrl(v: VillagerEntity, villagerIdx = 0): string | null {
  return resolveVillagerPortrait(v, villagerIdx).render();
}

export function resolveMasterPortrait(masterSeed = 0): PortraitRenderTask {
  const seed = masterSeed | 0;
  const key = `m1|s=${seed}`;

  return {
    key,
    cached: renderCache.get(key) ?? null,
    render: () => {
      const hit = renderCache.get(key);
      if (hit) return hit;

      const studio = getStudio();
      if (!studio) return null;

      const rig: AvatarRig = {
        g: seed,
        w: 4,
        a: 4,
        ln: -1,
        plus: 0,
        master: 1,
        grp: new THREE.Group(),
        leg: [],
        arm: [],
        hp: 1,
      };
      dressAvatar(rig);
      if (rig.blob) rig.blob.visible = false;
      if (rig.ring) rig.ring.visible = false;
      if (rig.arm[1]) rig.arm[1].rotation.set(-0.32, 0, 0.22);

      // Temporarily exclude tall walking staff when measuring head & shoulder bounds
      if (rig.sw) rig.sw.visible = false;
      clearSubjectSlot(studio.subjectSlot);
      studio.subjectSlot.add(rig.grp);
      rig.grp.updateMatrixWorld(true);

      TMP_BOX.setFromObject(rig.grp);
      TMP_BOX.getCenter(TMP_CENTER);
      TMP_BOX.getSize(TMP_SIZE);
      if (rig.sw) rig.sw.visible = true;

      const targetY = TMP_BOX.min.y + TMP_SIZE.y * 0.74;
      const halfSpan = Math.max(TMP_SIZE.y * 0.27, TMP_SIZE.x * 0.46, 0.18);
      const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(15));
      const dist = halfSpan / tanHalfFov + TMP_SIZE.z * 0.38;

      const camPos: [number, number, number] = [
        TMP_CENTER.x + dist * 0.25,
        targetY + TMP_SIZE.y * 0.04,
        TMP_CENTER.z + dist * 0.96,
      ];

      const url = captureSnapshot(0xffcf70, camPos, [TMP_CENTER.x, targetY, TMP_CENTER.z]);
      return url ? rememberCache(key, url) : null;
    },
  };
}

export function getMasterPortraitUrl(masterSeed = 0): string | null {
  return resolveMasterPortrait(masterSeed).render();
}

function buildArmorSlotPreview(
  slot: Exclude<GearSlot, 'weapon'>,
  rarity: number,
  coreColorHex: number,
  ln = -1
): THREE.Group {
  const g = new THREE.Group();
  const metalOpts = { tex: 'none' as const, roughness: 0.24, metalness: 0.84 };
  const clothOpts = { tex: 'none' as const, roughness: 0.68, metalness: 0.06 };
  const gemOpts = { tex: 'none' as const, roughness: 0.14, metalness: 0.3 };

  const pal = GEAR_VISUAL_PALETTE[Math.max(0, Math.min(3, rarity))] ?? GEAR_VISUAL_PALETTE[0];
  const theme = ln >= 0 ? getLineageOutfitTheme(ln) : null;
  const primaryCol = theme ? theme.primary : pal.primary;
  const trimCol = theme && rarity < 2 ? theme.trim : pal.trim;
  const innerCol = theme ? theme.inner : 0xf6efe0;
  const sashCol = theme ? theme.sash : 0x3b2416;
  const trimEm = pal.trimEm;
  const gemEm = dimColor(coreColorHex);

  if (slot === 'helm') {
    if (rarity === 0) {
      mkMesh(gLowPolyHead(0.38, 0.14, 0.38, 0.92), primaryCol, 0, 0.02, 0, g, 0, clothOpts);
      mkMesh(gCyl(0.205, 0.212, 0.06, 8), trimCol, 0, -0.02, 0, g, 0, clothOpts);
      mkMesh(gOcta(0.036, 0), coreColorHex, 0, -0.02, 0.2, g, gemEm, gemOpts);
      const tail = mkMesh(
        gTaperedBox(0.05, 0.016, 0.075, 0.014, 0.18),
        trimCol,
        -0.09,
        -0.08,
        -0.19,
        g,
        0,
        clothOpts
      );
      tail.rotation.x = 0.25;
      tail.rotation.z = -0.2;
    } else {
      mkMesh(
        gLowPolyHead(0.4, 0.24, 0.4, 0.92),
        primaryCol,
        0,
        0.04,
        0,
        g,
        0,
        rarity >= 2 ? metalOpts : clothOpts
      );
      mkMesh(gCyl(0.21, 0.22, 0.058, 8), trimCol, 0, -0.035, 0, g, trimEm, metalOpts);
      mkMesh(gCyl(0.082, 0.1, 0.11, 6), trimCol, 0, 0.18, -0.02, g, trimEm, metalOpts);
      mkMesh(gOcta(0.048, 0), coreColorHex, 0, -0.03, 0.21, g, gemEm, gemOpts);
      for (const s of [-1, 1]) {
        const wing = mkMesh(
          gTaperedBox(0.045, 0.02, 0.08, 0.024, rarity >= 2 ? 0.22 : 0.15),
          trimCol,
          s * 0.22,
          0.07,
          -0.02,
          g,
          trimEm,
          metalOpts
        );
        wing.rotation.z = -s * 0.38;
        wing.rotation.y = s * 0.25;
      }
      if (rarity >= 3) {
        mkMesh(gCyl(0.012, 0.012, 0.36, 4), 0xffd23a, 0, 0.22, -0.02, g, 0x664400, metalOpts).rotation.z =
          Math.PI / 2;
      }
    }
    g.rotation.set(0.24, -0.45, 0);
    return g;
  }

  if (slot === 'armor') {
    mkMesh(
      gTaperedBox(0.46, 0.26, 0.32, 0.2, 0.34),
      primaryCol,
      0,
      0.04,
      0,
      g,
      0,
      rarity >= 2 ? metalOpts : clothOpts
    );
    mkMesh(gTaperedBox(0.22, 0.22, 0.13, 0.18, 0.3), innerCol, 0, 0.07, 0.03, g, 0, clothOpts);
    for (const s of [-1, 1]) {
      const lapel = mkMesh(
        gTaperedBox(0.048, 0.024, 0.032, 0.024, 0.28),
        trimCol,
        s * 0.068,
        0.07,
        0.14,
        g,
        trimEm,
        metalOpts
      );
      lapel.rotation.z = s * 0.44;
      lapel.rotation.x = -0.15;

      const pauldron = mkMesh(
        gTaperedBox(0.16, 0.19, 0.23, 0.24, 0.09),
        theme ? theme.secondary : trimCol,
        s * 0.27,
        0.16,
        0,
        g,
        trimEm,
        theme && (ln === 2 || ln === 3) ? clothOpts : metalOpts
      );
      pauldron.rotation.z = -s * 0.32;
      if (rarity >= 2) {
        mkMesh(gCone(0.036, 0.1, 4), trimCol, s * 0.34, 0.22, 0, g, trimEm, metalOpts).rotation.z =
          -s * 0.5;
      }
    }
    mkMesh(gTaperedBox(0.36, 0.23, 0.4, 0.26, 0.085), sashCol, 0, -0.15, 0, g, 0, clothOpts);
    mkMesh(gOcta(0.056, 0), coreColorHex, 0, 0.06, 0.165, g, gemEm, gemOpts);
    g.rotation.set(0.18, -0.38, 0);
    return g;
  }

  if (slot === 'boots') {
    for (const s of [-1, 1]) {
      const b = grp(g, s * 0.13, 0, s * -0.03);
      mkMesh(gCyl(0.085, 0.068, 0.3, 6), primaryCol, 0, 0.08, 0, b, 0, clothOpts);
      mkMesh(gCyl(0.095, 0.088, 0.05, 6), trimCol, 0, 0.21, 0, b, trimEm, metalOpts);
      mkMesh(gTaperedBox(0.125, 0.15, 0.15, 0.23, 0.11, 0, 0.028), 0x362014, 0, -0.09, 0.03, b, 0, clothOpts);
      mkMesh(gCone(0.048, 0.095, 4), trimCol, 0, -0.095, 0.165, b, trimEm, metalOpts).rotation.x =
        Math.PI * 0.42;
      if (rarity >= 1) {
        mkMesh(gOcta(0.028, 0), coreColorHex, s * 0.04, 0.17, 0.068, b, gemEm, gemOpts);
      }
      if (rarity >= 2) {
        const wing = mkMesh(
          gTaperedBox(0.022, 0.11, 0.016, 0.06, 0.12),
          trimCol,
          s * 0.095,
          0.14,
          -0.03,
          b,
          trimEm,
          metalOpts
        );
        wing.rotation.x = -0.35;
        wing.rotation.z = -s * 0.3;
      }
    }
    g.rotation.set(0.22, -0.46, 0);
    return g;
  }

  const band = mkMesh(gTorus(0.22, 0.052, 6, 12), trimCol, 0, 0, 0, g, trimEm, metalOpts);
  band.rotation.x = Math.PI * 0.35;
  const inner = mkMesh(gTorus(0.195, 0.034, 6, 12), primaryCol, 0, 0, 0, g, 0, clothOpts);
  inner.rotation.x = Math.PI * 0.35;
  mkMesh(gOcta(0.075, 0), coreColorHex, 0, 0.105, 0.185, g, gemEm, gemOpts);
  for (const s of [-1, 1]) {
    mkMesh(gIco(0.036, 0), coreColorHex, s * 0.165, 0.06, 0.125, g, gemEm, gemOpts);
  }
  g.rotation.set(0.25, -0.32, 0.18);
  return g;
}

export function resolveGearRender(opts: {
  slot: GearSlot;
  style?: string;
  ln?: number;
  rarity?: number;
  fxColor?: number;
}): PortraitRenderTask {
  const rarity = Math.max(0, Math.min(3, opts.rarity ?? 0));
  const ln = opts.ln ?? -1;
  const style = opts.style ?? '';
  const fx = opts.fxColor ?? -1;
  const key = `g3|s=${opts.slot}|st=${style}|ln=${ln}|r=${rarity}|fx=${fx}`;

  return {
    key,
    cached: renderCache.get(key) ?? null,
    render: () => {
      const hit = renderCache.get(key);
      if (hit) return hit;

      const studio = getStudio();
      if (!studio) return null;

      const rarityHex = hexStringToNumber(GEAR_RARITY_COLOR[rarity], 0xffd23a);
      const coreColorHex = opts.fxColor ?? rarityHex;

      const pivot = new THREE.Group();
      let model: THREE.Group;

      if (opts.slot === 'weapon') {
        model = buildWeaponPreviewGroup({
          style: style || undefined,
          ln,
          plus: rarity,
          fxColor: opts.fxColor,
        });

        if (style === 'shield_xianxia' || style === 'shield_captain') {
          model.rotation.set(-0.12, 0.38, 0.04);
        } else if (style === 'bow_runic') {
          model.rotation.set(0.1, -0.82, 0.24);
        } else if (style === 'crossbow_dragon' || style === 'cannon_repeater') {
          model.rotation.set(0.32, -0.68, 0.2);
        } else if (
          style === 'launcher_rust' ||
          style === 'launcher_gatling' ||
          style === 'launcher_mortar' ||
          (!style && ln === 5)
        ) {
          model.rotation.set(0.24, -0.78, 0.14);
        } else if (style === 'bot_clockwork' || style === 'bot_scrap') {
          model.rotation.set(0.16, -0.44, 0.04);
        } else if (
          style === 'gauntlet_iron' ||
          style === 'gauntlet_nano' ||
          style === 'fist_titan' ||
          style === 'fist_jade_crag' ||
          style === 'gauntlet_gamma' ||
          style === 'knuckle_dragon_titan' ||
          style === 'claw_tiger' ||
          (!style && ln === 12)
        ) {
          model.rotation.set(0.48, -0.46, -0.28);
        } else if (style === 'chakram_star') {
          model.rotation.set(0.38, 0.36, -0.18);
        } else if (
          style === 'hammer_thor' ||
          style === 'hammer_monolith' ||
          style === 'axe_titan' ||
          style === 'axe_colossus_jade' ||
          style === 'halberd_sky' ||
          style === 'spear_azure'
        ) {
          model.rotation.set(0.18, 0.44, -0.52);
        } else if (
          style === 'compass_bagua' ||
          style === 'fan_phoenix' ||
          style === 'scroll_alchemy' ||
          style === 'whisk_daoist'
        ) {
          model.rotation.set(0.16, -0.26, -0.28);
        } else if (
          style === 'gourd_jade' ||
          style === 'censer_lotus' ||
          style === 'bell_spirit' ||
          (!style && ln === 3)
        ) {
          model.rotation.set(0.14, 0.24, -0.18);
        } else {
          model.rotation.set(0.14, 0.38, -0.62);
        }
      } else {
        model = buildArmorSlotPreview(opts.slot, rarity, coreColorHex, ln);
      }

      pivot.add(model);
      clearSubjectSlot(studio.subjectSlot);
      studio.subjectSlot.add(pivot);
      pivot.updateMatrixWorld(true);

      TMP_BOX.setFromObject(pivot);
      TMP_BOX.getCenter(TMP_CENTER);
      TMP_BOX.getSize(TMP_SIZE);

      pivot.position.sub(TMP_CENTER);
      pivot.updateMatrixWorld(true);

      const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(15));
      const halfExtent = Math.max(TMP_SIZE.x, TMP_SIZE.y) * 0.56;
      const dist = Math.max(0.42, halfExtent / tanHalfFov + TMP_SIZE.z * 0.52);

      const url = captureSnapshot(coreColorHex, [0, dist * 0.08, dist], [0, 0, 0]);
      return url ? rememberCache(key, url) : null;
    },
  };
}

export function getGearRenderUrl(opts: {
  slot: GearSlot;
  style?: string;
  ln?: number;
  rarity?: number;
  fxColor?: number;
}): string | null {
  return resolveGearRender(opts).render();
}
